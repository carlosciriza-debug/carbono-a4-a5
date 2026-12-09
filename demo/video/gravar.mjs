// Grava a versão preview-3d da ferramenta para a cena 2 do vídeo (DEMO_VIDEO_R03, seções 2 a 4).
// Saída em ../data/cache/gravacao/: ferramenta.mp4, marcas.json (tempos e valores lidos da tela)
// e a prancha PNG exportada pela própria ferramenta.
//
// A interface é usada como uma pessoa usaria: abrir seções, buscar o endereço, escolher o raio,
// desenhar o lote, alternar 2D/3D e exportar. Só a câmera do mapa é conduzida pelo script, para os
// dois terrenos terem o mesmo enquadramento, a mesma ordem de passos e a mesma duração.
//
// Uso: node gravar.mjs            (Rio, Nova Friburgo, 3D e exportação)
//      SO=rio node gravar.mjs     (gravação de teste de um terreno)

import { execFileSync } from 'node:child_process'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { chromium } from 'playwright-core'

const URL_FERRAMENTA = 'https://carlosciriza-debug.github.io/carbono-a4-a5/preview-3d/'
const CHROMIUM = `${homedir()}/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`
// PARTE=exportar grava só a exportação (com um terreno), numa pasta própria, sem apagar a gravação principal.
const PARTE = process.env.PARTE
const PASTA = new URL(PARTE ? `../data/cache/gravacao-${PARTE}/` : '../data/cache/gravacao/', import.meta.url)
const TELA = { width: 1920, height: 1080 }
// O cenário ilustrativo (DEMO_VIDEO_R04, seção 4.1) usa o lote do Rio com raio de 100 km.
const RAIO_KM = process.env.PARTE === 'cenario' ? '100' : '200'
const VIAGEM_MS = 6500 // mesma duração de voo nos dois terrenos
const SO = process.env.SO

const dados = JSON.parse(await readFile(new URL('../data/demo-data.json', import.meta.url), 'utf8'))
const CASOS = [
  { id: 'rio', busca: 'Rua do Senado, Rio de Janeiro' },
  { id: 'friburgo', busca: 'Avenida Alberto Braune, Nova Friburgo' },
].filter((c) => (PARTE === 'exportar' ? c.id === 'friburgo' : PARTE === 'cenario' ? c.id === 'rio' : !SO || c.id === SO))

await rm(PASTA, { recursive: true, force: true })
await mkdir(new URL('quadros/', PASTA), { recursive: true })

const navegador = await chromium.launch({ executablePath: CHROMIUM, headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] })
const contexto = await navegador.newContext({ viewport: TELA, deviceScaleFactor: 1, locale: 'pt-BR', acceptDownloads: true })
const pagina = await contexto.newPage()
const esperar = (ms) => pagina.waitForTimeout(ms)

// Falhas de rede e respostas de erro dos serviços externos ficam registradas em marcas.json.
const falhasDeRede = []
pagina.on('requestfailed', (r) => falhasDeRede.push({ url: r.url().slice(0, 120), erro: r.failure()?.errorText }))
pagina.on('response', (r) => { if (r.status() >= 400) falhasDeRede.push({ url: r.url().slice(0, 120), status: r.status() }) })

// Gravação: quadros do próprio navegador (CDP screencast), com o horário de cada um.
const quadros = []
const cdp = await contexto.newCDPSession(pagina)
cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
  const nome = `q${String(quadros.length).padStart(6, '0')}.jpg`
  quadros.push({ nome, t: metadata.timestamp })
  writeFile(new URL(`quadros/${nome}`, PASTA), Buffer.from(data, 'base64'))
  await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
})

let t0 = 0
const marcas = {}
const marcar = (nome) => {
  marcas[nome] = (Date.now() - t0) / 1000
  console.log(nome.padEnd(26), marcas[nome].toFixed(1), 's')
}

// Acesso ao mapa pela árvore do React (o componente do mapa guarda a instância num useRef).
async function camera(corpo, args) {
  return pagina.evaluate(
    ([c, a]) => {
      if (!window.__mapa) {
        const el = document.querySelector('.mapa')
        let fibra = el[Object.keys(el).find((k) => k.startsWith('__reactFiber$'))]
        for (let n = 0; n < 8 && fibra && !window.__mapa; n++, fibra = fibra.return) {
          for (let h = fibra.memoizedState; h; h = h.next) {
            if (typeof h.memoizedState?.current?.flyTo === 'function') window.__mapa = h.memoizedState.current
          }
        }
      }
      return new Function('mapa', 'a', c)(window.__mapa, a)
    },
    [corpo, args],
  )
}
const PARADO = 'return new Promise((ok) => { const t0 = Date.now(); const f = () => ((mapa.isMoving() || !mapa.areTilesLoaded()) && Date.now() - t0 < 20000 ? setTimeout(f, 100) : setTimeout(ok, 300)); f() })'

// Abre uma seção do painel clicando no título, como uma pessoa faria.
async function abrirSecao(titulo) {
  const resumo = pagina.locator('details > summary', { hasText: new RegExp(`^\\s*${titulo}`) }).first()
  const aberta = await resumo.evaluate((s) => s.parentElement.open)
  if (!aberta) await resumo.click()
  await resumo.scrollIntoViewIfNeeded()
  await esperar(400)
}

async function digitar(seletor, texto) {
  await pagina.click(seletor)
  await pagina.fill(seletor, '')
  await pagina.type(seletor, texto, { delay: 70 })
}

// Valores lidos da tela: a linha "Rota exploratória" de cada categoria da seção Fornecedores.
const lerRotas = () =>
  pagina.evaluate(() => {
    const secao = [...document.querySelectorAll('details')].find((d) => /^Fornecedores/.test(d.querySelector(':scope > summary')?.innerText.trim() ?? ''))
    const linhas = secao.innerText.split('\n')
    const saida = []
    linhas.forEach((l, i) => {
      const m = l.match(/^Rota (exploratória|estimada|calculada)?:?\s*(.*) · (≈\s*)?([\d.,]+) km/)
      if (m) saida.push({ categoria: linhas[i - 3]?.trim() || linhas[i - 2]?.trim(), linha: l.trim() })
    })
    return saida
  })

await pagina.goto(URL_FERRAMENTA)
await pagina.evaluate(() => localStorage.clear())
await pagina.reload()
await pagina.waitForSelector('.maplibregl-canvas', { timeout: 60_000 })
await esperar(3000)
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: TELA.width, maxHeight: TELA.height, everyNthFrame: 1 })
t0 = Date.now()
await esperar(1500)
marcar('inicio')

// Raio igual nos dois terrenos, escolhido uma vez no começo.
await abrirSecao('Fornecedores')
await pagina.selectOption('#raio', RAIO_KM)
await esperar(800)

for (const caso of CASOS) {
  const d = dados.casos[caso.id]
  const [lon, lat] = d.centro

  // Busca o endereço e a câmera viaja até o lote (mesma duração nos dois terrenos).
  marcar(`${caso.id}-chegada`)
  await abrirSecao('Terreno')
  await digitar('#endereco', caso.busca)
  await pagina.keyboard.press('Enter')
  // A busca da ferramenta move a câmera quando o resultado chega; só depois disso o script assume.
  await pagina.locator('button', { hasText: /^Buscar$/ }).first().waitFor({ state: 'visible', timeout: 20_000 }).catch(() => {})
  await esperar(1200)
  await camera(PARADO)
  await camera(`mapa.flyTo({ center: a.c, zoom: 19, pitch: 0, bearing: 0, duration: ${VIAGEM_MS}, curve: 1.6, essential: true })`, { c: [lon, lat] })
  await esperar(VIAGEM_MS + 300)
  await camera(PARADO)

  // Desenho do lote nos vértices reais, simplificados como uma pessoa desenharia:
  // a ferramenta lê um clique a menos de ~40 px do anterior como "terminar o desenho".
  marcar(`${caso.id}-desenho`)
  await pagina.locator('button', { hasText: /esenhar lote/ }).first().click()
  const pixels = await camera('return a.anel.map((p) => { const q = mapa.project(p); return [q.x, q.y] })', { anel: d.poligono.geometry.coordinates[0] })
  const vertices = []
  for (const v of pixels.slice(0, -1)) {
    const u = vertices.at(-1)
    if (!u || Math.hypot(v[0] - u[0], v[1] - u[1]) >= 45) vertices.push(v)
  }
  while (vertices.length > 3 && Math.hypot(vertices.at(-1)[0] - vertices[0][0], vertices.at(-1)[1] - vertices[0][1]) < 45) vertices.pop()
  for (const [x, y] of [...vertices, vertices[0]]) {
    await pagina.mouse.move(x, y, { steps: 6 })
    await pagina.mouse.click(x, y)
    await esperar(110)
  }
  marcar(`${caso.id}-lote`)
  await esperar(400)
  marcas[`${caso.id}-area`] = await pagina.evaluate(() => document.querySelector('.medidas dd')?.textContent)
  if (!marcas[`${caso.id}-area`]) throw new Error(`O lote de ${caso.id} não foi desenhado; gravação interrompida.`)
  console.log('  área desenhada', marcas[`${caso.id}-area`], '| área no OSM', d.areaLoteM2, 'm²')

  // A câmera abre para o bairro enquanto as rotas aparecem (DEMO_VIDEO_R04, seção 6).
  marcar(`${caso.id}-bairro`)
  await camera('mapa.easeTo({ center: a.c, zoom: 14.5, duration: 3500, essential: true })', { c: [lon, lat] })
  await esperar(3700)
  await camera(PARADO) // segura a câmera até o mapa base carregar

  // Espera as rotas por estrada: todas com traçado (antes dele, a rota é uma linha reta).
  let estaveis = 0
  let anterior = -1
  for (let k = 0; k < 120 && estaveis < 4; k++) {
    await esperar(500)
    const n = await camera(
      "const f = mapa.getSource('rotas')?.serialize().data.features ?? []; return f.length && f.every((x) => x.geometry.coordinates.length > 2) ? f.length : 0",
    )
    estaveis = n && n === anterior ? estaveis + 1 : 0
    anterior = n
  }
  marcar(`${caso.id}-rotas-prontas`)

  // A câmera abre para mostrar todas as rotas (mesmo procedimento nos dois terrenos).
  const geometrias = await camera("return mapa.getSource('rotas').serialize().data.features.flatMap((f) => f.geometry.coordinates)")
  const lons = geometrias.map((p) => p[0]).concat(lon)
  const lats = geometrias.map((p) => p[1]).concat(lat)
  marcar(`${caso.id}-fornecedores`)
  await camera('mapa.fitBounds(a.b, { padding: 110, duration: 4000, essential: true })', {
    b: [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]],
  })
  await esperar(4300)
  await camera(PARADO)

  // Painel com as distâncias por estrada.
  marcar(`${caso.id}-distancias`)
  await abrirSecao('Fornecedores')
  await esperar(3500)
  marcas[`${caso.id}-rotas`] = await lerRotas()
  for (const r of marcas[`${caso.id}-rotas`]) console.log('   ', r.categoria, '|', r.linha)
  await abrirSecao('Terreno')
  await esperar(1200)
  marcar(`${caso.id}-fim`)
}

if (PARTE === 'cenario') try {
  // Aceita a referência ilustrativa de aço e lê o que a ferramenta calcula.
  marcar('cenario-inicio')
  await abrirSecao('Fornecedores')
  const referencia = pagina.locator('details > summary', { hasText: 'Gerdau' }).first()
  await referencia.scrollIntoViewIfNeeded()
  await esperar(800)
  await referencia.click()
  await esperar(1200)
  const aceite = pagina.locator('details', { has: pagina.locator(':scope > summary', { hasText: 'Gerdau' }) }).locator('input[type=checkbox]').last()
  await aceite.scrollIntoViewIfNeeded()
  await esperar(600)
  await aceite.click()
  marcar('cenario-aceito')
  await esperar(6000)
  for (const secao of ['Indicadores', 'Resultados']) {
    await abrirSecao(secao)
    await esperar(3500)
    marcas[`cenario-valores-${secao}`] = await pagina.evaluate((t) => {
      const d = [...document.querySelectorAll('details')].find((x) => new RegExp(`^\\s*${t}`).test(x.querySelector(':scope > summary')?.innerText ?? ''))
      return d.innerText.split('\n').map((l) => l.trim()).filter((l) => /\d/.test(l) && /(km|\bt\b|kg|CO|MJ|R\$)/.test(l)).slice(0, 60)
    }, secao)
    marcar(`cenario-${secao}`)
  }
  await esperar(1500)
  marcar('cenario-fim')
} catch (erro) {
  marcas.erroCenario = String(erro).split('\n')[0]
  console.error('cenário falhou:', marcas.erroCenario)
}

if ((!SO && !PARTE) || PARTE === 'exportar') try {
  // Vista 3D do entorno do último terreno.
  const [lon, lat] = dados.casos.friburgo.centro
  marcar('3d-inicio')
  await camera('mapa.flyTo({ center: a.c, zoom: 17.2, pitch: 0, bearing: 0, duration: 2500, essential: true })', { c: [lon, lat] })
  await esperar(2800)
  await pagina.locator('button', { hasText: '2D / 3D' }).first().click({ timeout: 10_000 })
  await esperar(1500)
  await camera('mapa.easeTo({ center: a.c, zoom: 17.4, pitch: 60, bearing: -35, duration: 3500, essential: true })', { c: [lon, lat] })
  await esperar(3800)
  await camera('mapa.easeTo({ bearing: 25, duration: 6000, easing: (t) => t, essential: true })')
  await esperar(6300)
  marcar('3d-fim')

  // Exportação do terreno em 3D (OBJ) pela própria ferramenta. A prancha PNG tem um defeito
  // conhecido de captura (revisão R02), então a cena usa o ZIP 3D (DEMO_VIDEO_R04, seção 3).
  marcar('exportar-inicio')
  await abrirSecao('Exportações')
  const botao = pagina.locator('button', { hasText: 'Baixar ZIP 3D' }).first()
  await botao.scrollIntoViewIfNeeded()
  await esperar(800)
  // O contexto do terreno vem de um serviço público que às vezes responde 502: tenta até 4 vezes, com pausa.
  let baixado = null
  for (let tentativa = 1; tentativa <= 4 && !baixado; tentativa++) {
    marcar(`exportar-tentativa-${tentativa}`)
    ;[baixado] = await Promise.all([pagina.waitForEvent('download', { timeout: 75_000 }).catch(() => null), botao.click()])
    if (!baixado) {
      const aviso = await pagina.evaluate(() => [...document.querySelectorAll('.erro, [role=alert], p')].map((e) => e.innerText).find((t) => /indispon|erro|falh/i.test(t)) ?? null)
      console.log('  sem download:', aviso)
      marcas[`exportar-aviso-${tentativa}`] = aviso
      await esperar(30_000)
    }
  }
  if (baixado) {
    await baixado.saveAs(new URL(baixado.suggestedFilename(), PASTA).pathname)
    marcas.exportado = baixado.suggestedFilename()
  }
  await esperar(2500)
  marcar('exportar-fim')
} catch (erro) {
  // Uma falha aqui não pode custar a gravação dos dois terrenos.
  marcas.erro3d = String(erro).split('\n')[0]
  console.error('3D/exportação falhou:', marcas.erro3d)
}

const fim = Date.now() / 1000
await cdp.send('Page.stopScreencast')
await esperar(500)
await contexto.close()
await navegador.close()

// Monta o vídeo a 30 qps: cada quadro dura até a chegada do seguinte. O tempo 0 do vídeo é t0.
const inicio = t0 / 1000
const usados = quadros.filter((q, i) => (quadros[i + 1]?.t ?? Infinity) > inicio)
const lista = []
usados.forEach((q, i) => {
  const de = Math.max(q.t, inicio)
  const ate = usados[i + 1]?.t ?? Math.max(q.t + 0.5, fim) // o último quadro vale até o fim da gravação
  if (ate > de) lista.push(`file 'quadros/${q.nome}'`, `duration ${(ate - de).toFixed(4)}`)
})
// O concat do ffmpeg só respeita a duração do último quadro se ele for repetido.
lista.push(`file 'quadros/${usados.at(-1).nome}'`)
await writeFile(new URL('quadros.txt', PASTA), lista.join('\n') + '\n')
execFileSync('ffmpeg', [
  '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', new URL('quadros.txt', PASTA).pathname,
  '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '16', '-preset', 'slow', new URL('ferramenta.mp4', PASTA).pathname,
])
marcas.falhasDeRede = falhasDeRede
await writeFile(new URL('marcas.json', PASTA), JSON.stringify({ gravadoEm: new Date(t0).toISOString(), url: URL_FERRAMENTA, raioKm: Number(RAIO_KM), marcas }, null, 2))
console.log(quadros.length, 'quadros gravados')
