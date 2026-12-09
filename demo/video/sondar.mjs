// Sonda a versão preview-3d (DEMO_VIDEO_R03, seção 2) antes de adaptar gravar.mjs: lista seções,
// botões, campos e o que aparece depois de desenhar o lote. Não grava nada.
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { chromium } from 'playwright-core'

const URL_FERRAMENTA = process.env.URL ?? 'https://carlosciriza-debug.github.io/carbono-a4-a5/preview-3d/'
const CHROMIUM = `${homedir()}/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`
const SAIDA = process.env.SAIDA ?? 'sonda.png'
const dados = JSON.parse(await readFile(new URL('../data/demo-data.json', import.meta.url), 'utf8'))

const navegador = await chromium.launch({ executablePath: CHROMIUM, headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] })
const pagina = await (await navegador.newContext({ viewport: { width: 1920, height: 1080 }, locale: 'pt-BR' })).newPage()
const erros = []
pagina.on('pageerror', (e) => erros.push(String(e)))
await pagina.goto(URL_FERRAMENTA)
await pagina.waitForSelector('.maplibregl-canvas', { timeout: 60_000 })
await pagina.waitForTimeout(4000)

const estrutura = () =>
  pagina.evaluate(() => ({
    details: [...document.querySelectorAll('details')].map((d) => `${d.open ? 'aberto' : 'fechado'} | ${d.querySelector('summary')?.innerText.trim()}`),
    botoes: [...document.querySelectorAll('button')]
      .map((x) => (x.innerText.trim() || x.getAttribute('aria-label') || x.title || '').replace(/\s+/g, ' '))
      .filter(Boolean),
    campos: [...document.querySelectorAll('input, select')].map((x) => `${x.tagName.toLowerCase()}#${x.id || '-'} ${x.type || ''}`.trim()),
  }))
console.log('ANTES', JSON.stringify(await estrutura(), null, 1))

// Acesso ao mapa pela árvore do React, como em gravar.mjs.
const acesso = await pagina.evaluate(() => {
  const el = document.querySelector('.mapa') ?? document.querySelector('.maplibregl-map')
  const chave = Object.keys(el).find((x) => x.startsWith('__reactFiber$'))
  let fibra = el[chave]
  for (let nivel = 0; nivel < 8 && fibra; nivel++, fibra = fibra.return) {
    let hook = fibra.memoizedState
    while (hook) {
      if (typeof hook.memoizedState?.current?.flyTo === 'function') {
        window.__m = hook.memoizedState.current
        return { classe: el.className, nivel }
      }
      hook = hook.next
    }
  }
  return null
})
console.log('mapa via React:', JSON.stringify(acesso))

// Desenha o lote do Rio e espera, para ver rotas e textos.
const lote = dados.casos.rio
await pagina.evaluate((c) => window.__m.jumpTo({ center: c, zoom: 19 }), lote.centro)
await pagina.waitForTimeout(2500)
for (const resumo of await pagina.$$('details:not([open]) > summary')) {
  if (/terreno/i.test(await resumo.innerText())) await resumo.click()
}
const desenhar = await pagina.$('button:has-text("esenhar")')
console.log('botão desenhar:', desenhar ? await desenhar.isVisible() : 'não achado')
if (desenhar) {
  await desenhar.click()
  const pixels = await pagina.evaluate(
    (anel) => anel.map((q) => { const r = window.__m.project(q); return [r.x, r.y] }),
    lote.poligono.geometry.coordinates[0],
  )
  for (const [x, y] of [...pixels.slice(0, -1), pixels[0]]) {
    await pagina.mouse.click(x, y)
    await pagina.waitForTimeout(150)
  }
}
await pagina.waitForTimeout(3000)
// O raio fica dentro da seção Fornecedores, que começa fechada.
await pagina.evaluate(() => {
  for (const d of document.querySelectorAll('details')) {
    if (/^Fornecedores/.test(d.querySelector(':scope > summary')?.innerText.trim() ?? '')) d.open = true
  }
})
await pagina.waitForTimeout(800)
await pagina.selectOption('#raio', '200').catch((e) => console.log('raio:', e.message.split('\n')[0]))
await pagina.waitForTimeout(30_000)

console.log(
  'seção Fornecedores (início):',
  await pagina.evaluate(() => {
    for (const d of document.querySelectorAll('details')) {
      if (/^Fornecedores/.test(d.querySelector(':scope > summary')?.innerText.trim() ?? '')) return d.innerText.slice(0, 2500)
    }
    return 'não achada'
  }),
)
console.log(
  'rotas no mapa:',
  JSON.stringify(
    await pagina.evaluate(() =>
      window.__m.getSource('rotas').serialize().data.features.map((f) => ({ ...f.properties, pontos: f.geometry.coordinates.length })),
    ),
    null,
    1,
  ),
)
console.log('fontes do mapa:', JSON.stringify(await pagina.evaluate(() => Object.keys(window.__m.getStyle().sources))))
console.log('medidas:', JSON.stringify(await pagina.evaluate(() => document.querySelector('.medidas')?.innerText.replace(/\n/g, ' '))))
await pagina.screenshot({ path: SAIDA })
console.log('erros da página:', erros.slice(0, 5))
await navegador.close()
