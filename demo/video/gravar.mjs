// Grava a ferramenta publicada fazendo os dois casos, com os mesmos passos e tempos
// (DEMO_VIDEO.md, seções 5 e 7). Saída: ../data/cache/gravacao/*.webm e marcas.json.
//
// A interface é usada como um usuário usaria: busca de endereço, raio, desenho do lote.
// Só a câmera do mapa é conduzida pelo script, para os dois casos terem o mesmo enquadramento.

import { execFileSync } from 'node:child_process'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { chromium } from 'playwright-core'

const URL_FERRAMENTA = 'https://obrunoheringer1.github.io/carbono-a4-a5/'
const CHROMIUM = `${homedir()}/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`
const PASTA = new URL('../data/cache/gravacao/', import.meta.url)
const L = { width: 1920, height: 1080 }

const dados = JSON.parse(await readFile(new URL('../data/demo-data.json', import.meta.url), 'utf8'))
const SO = process.env.SO
const CASOS = [
  { id: 'rio', busca: 'Rua do Senado, Rio de Janeiro' },
  { id: 'friburgo', busca: 'Avenida Alberto Braune, Nova Friburgo' },
]

await rm(PASTA, { recursive: true, force: true })
await mkdir(PASTA, { recursive: true })

const navegador = await chromium.launch({ executablePath: CHROMIUM, headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] })
const contexto = await navegador.newContext({ viewport: L, deviceScaleFactor: 1, locale: 'pt-BR' })
const pagina = await contexto.newPage()

// Gravação: quadros do próprio navegador (CDP screencast), com o horário de cada um.
await mkdir(new URL('quadros/', PASTA), { recursive: true })
const quadros = []
const cdp = await contexto.newCDPSession(pagina)
cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
  const nome = `q${String(quadros.length).padStart(6, '0')}.jpg`
  quadros.push({ nome, t: metadata.timestamp })
  writeFile(new URL(`quadros/${nome}`, PASTA), Buffer.from(data, 'base64'))
  await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
})
const t0 = Date.now()
const marcas = {}
const marcar = (nome) => {
  marcas[nome] = (Date.now() - t0) / 1000
  console.log(nome.padEnd(24), marcas[nome].toFixed(1), 's')
}
const esperar = (ms) => pagina.waitForTimeout(ms)
const parado = `return new Promise((ok) => { const f = () => (mapa.isMoving() ? setTimeout(f, 100) : setTimeout(ok, 300)); f() })`

// Acesso ao mapa da página pela árvore do React (o componente Mapa guarda a instância num useRef).
async function camera(funcao, args) {
  return pagina.evaluate(
    ([corpo, a]) => {
      const el = document.querySelector('.mapa')
      const chave = Object.keys(el).find((k) => k.startsWith('__reactFiber$'))
      let hook = el[chave].return.memoizedState
      let mapa = null
      while (hook && !mapa) {
        const v = hook.memoizedState?.current
        if (v && typeof v.flyTo === 'function') mapa = v
        hook = hook.next
      }
      return new Function('mapa', 'a', corpo)(mapa, a)
    },
    [funcao, args],
  )
}

async function digitar(seletor, texto) {
  await pagina.click(seletor)
  await pagina.fill(seletor, '')
  await pagina.type(seletor, texto, { delay: 70 })
}

await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: L.width, maxHeight: L.height, everyNthFrame: 1 })
await pagina.goto(URL_FERRAMENTA)
await pagina.evaluate(() => localStorage.clear())
await pagina.reload()
await pagina.waitForSelector('.maplibregl-canvas')
await esperar(4000)
await pagina.selectOption('#raio', '200')
marcar('inicio')

for (const [i, caso] of CASOS.entries()) {
  if (SO && caso.id !== SO) continue
  const d = dados.casos[caso.id]
  const [lon, lat] = d.centro

  // Cena "chegada": busca o endereço e a câmera vai até o lote.
  marcar(`${caso.id}-chegada`)
  await digitar('#endereco', caso.busca)
  await pagina.keyboard.press('Enter')
  await esperar(900)
  // A câmera viaja até o lote com a mesma duração nos dois casos (cenas 3 e 6).
  await camera(`mapa.flyTo({ center: a.c, zoom: 19, duration: 6500, curve: 1.6, essential: true })`, { c: [lon, lat] })
  await esperar(6800)
  await camera(parado) // projetar os vértices só com a câmera parada

  // Desenho do lote, clicando nos vértices reais.
  marcar(`${caso.id}-desenho`)
  await pagina.click('button:has-text("esenhar lote")')
  const anel = d.poligono.geometry.coordinates[0]
  const pixels = await camera(`return a.anel.map((p) => { const q = mapa.project(p); return [q.x, q.y] })`, { anel })
  // Contorno simplificado, como uma pessoa desenharia: vértices a menos de 45 px do último
  // seriam lidos pela ferramenta como "terminar o desenho" (o lote de Nova Friburgo tem 31 vértices).
  const vertices = []
  for (const v of pixels.slice(0, -1)) {
    const ultimo = vertices.at(-1)
    if (!ultimo || Math.hypot(v[0] - ultimo[0], v[1] - ultimo[1]) >= 45) vertices.push(v)
  }
  while (vertices.length > 3 && Math.hypot(vertices.at(-1)[0] - vertices[0][0], vertices.at(-1)[1] - vertices[0][1]) < 45) vertices.pop()
  for (const [x, y] of [...vertices, vertices[0]]) {
    await pagina.mouse.move(x, y, { steps: 6 })
    await pagina.mouse.click(x, y)
    await esperar(110)
  }
  marcar(`${caso.id}-lote`)
  const areaDesenhada = await pagina.$eval('.medidas dd', (e) => e.textContent)
  marcas[`${caso.id}-area`] = areaDesenhada
  console.log('  área desenhada', areaDesenhada, '| área do lote no OSM', d.areaLoteM2, 'm²')

  // Espera as rotas por estrada da ferramenta.
  await pagina.waitForFunction(() => document.querySelectorAll('.rota').length >= 6 && !document.body.innerText.includes('Calculando rota'), null, { timeout: 90_000 })
  // ...e o traçado por estrada de todas as rotas (antes dele, a rota aparece como linha reta).
  for (let k = 0; k < 60; k++) {
    const prontas = await camera(`const d = mapa.getSource('rotas').serialize().data; return d.features.length >= 6 && d.features.every((f) => f.geometry.coordinates.length > 2)`)
    if (prontas) break
    await esperar(500)
  }
  marcar(`${caso.id}-rotas-prontas`)

  // Cena "fornecedores": a câmera abre para mostrar todas as rotas.
  const geometrias = Object.values(d.categorias).flatMap((c) => c.geometria?.coordinates ?? [])
  const lons = geometrias.map((p) => p[0]).concat(lon)
  const lats = geometrias.map((p) => p[1]).concat(lat)
  marcar(`${caso.id}-fornecedores`)
  await camera(`mapa.fitBounds(a.b, { padding: { top: 90, bottom: 90, left: 90, right: 90 }, duration: 4000, essential: true })`, {
    b: [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]],
  })
  await esperar(4300)
  await camera(parado)
  await esperar(1500)

  // Cena "distâncias": o painel mostra as rotas e os km.
  marcar(`${caso.id}-distancias`)
  await pagina.evaluate(() => document.querySelector('#raio').scrollIntoView({ behavior: 'smooth', block: 'start' }))
  await esperar(5000)
  const lidas = await pagina.$$eval('.categoria', (cs) => cs.map((c) => c.querySelector('h3').innerText.replace(/\n/g, ' ') + ' => ' + (c.querySelector('.rota')?.innerText ?? '-')))
  marcas[`${caso.id}-painel`] = lidas
  await pagina.evaluate(() => document.querySelector('.painel').scrollTo({ top: 0, behavior: 'smooth' }))
  await esperar(1500)
  marcar(`${caso.id}-fim`)
}

await cdp.send('Page.stopScreencast')
await esperar(500)
await contexto.close()
await navegador.close()

// Monta o vídeo a 30 qps: cada quadro dura até a chegada do seguinte. O tempo 0 do vídeo é t0.
const lista = []
const inicio = t0 / 1000
quadros.forEach((q, i) => {
  const fim = quadros[i + 1]?.t ?? q.t + 0.5
  const t = Math.max(q.t, inicio)
  if (fim > t) lista.push(`file 'quadros/${q.nome}'`, `duration ${(fim - t).toFixed(4)}`)
})
// Preenche o começo, antes do primeiro quadro, com o primeiro quadro.
const atraso = Math.max(0, quadros[0].t - inicio)
lista.unshift(`file 'quadros/${quadros[0].nome}'`, `duration ${atraso.toFixed(4)}`)
await writeFile(new URL('quadros.txt', PASTA), lista.join('\n') + '\n')
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', new URL('quadros.txt', PASTA).pathname,
  '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', new URL('ferramenta.mp4', PASTA).pathname])
console.log(quadros.length, 'quadros gravados')
await writeFile(new URL('marcas.json', PASTA), JSON.stringify({ gravadoEm: new Date(t0).toISOString(), url: URL_FERRAMENTA, marcas }, null, 2))
console.log(JSON.stringify(marcas, null, 1))
