// Sonda o cenário ilustrativo (DEMO_VIDEO_R04, seção 4.1): lote do Rio, raio de 100 km,
// referência ilustrativa de aço. Lista o que a interface oferece; não grava vídeo.
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { chromium } from 'playwright-core'

const CHROMIUM = `${homedir()}/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`
const dados = JSON.parse(await readFile(new URL('../data/demo-data.json', import.meta.url), 'utf8'))
const nav = await chromium.launch({ executablePath: CHROMIUM, headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] })
const p = await (await nav.newContext({ viewport: { width: 1920, height: 1080 }, locale: 'pt-BR' })).newPage()
await p.goto('https://carlosciriza-debug.github.io/carbono-a4-a5/preview-3d/')
await p.waitForSelector('.maplibregl-canvas')
await p.waitForTimeout(3000)
const abrir = (re) => p.evaluate((fonte) => { for (const d of document.querySelectorAll('details')) if (new RegExp(fonte).test(d.querySelector(':scope > summary')?.innerText.trim() ?? '')) d.open = true }, re)
await p.evaluate(() => {
  const el = document.querySelector('.mapa'); let f = el[Object.keys(el).find((k) => k.startsWith('__reactFiber$'))]
  for (let n = 0; n < 8 && f && !window.__m; n++, f = f.return) for (let h = f.memoizedState; h; h = h.next) if (typeof h.memoizedState?.current?.flyTo === 'function') window.__m = h.memoizedState.current
})
const lote = dados.casos.rio
await p.evaluate((c) => window.__m.jumpTo({ center: c, zoom: 19 }), lote.centro)
await p.waitForTimeout(2500)
await abrir('^Terreno')
await p.locator('button', { hasText: /esenhar lote/ }).first().click()
const px = await p.evaluate((anel) => anel.map((q) => { const r = window.__m.project(q); return [r.x, r.y] }), lote.poligono.geometry.coordinates[0])
for (const [x, y] of [...px.slice(0, -1), px[0]]) { await p.mouse.click(x, y); await p.waitForTimeout(150) }
await abrir('^Fornecedores')
await p.waitForTimeout(500)
await p.selectOption('#raio', '100')
await p.waitForTimeout(15000)
await abrir('Gerdau')
await p.waitForTimeout(800)
console.log(await p.evaluate(() => {
  const d = [...document.querySelectorAll('details')].find((x) => /Gerdau/.test(x.querySelector(':scope > summary')?.innerText ?? ''))
  return JSON.stringify({ texto: d.innerText, botoes: [...d.querySelectorAll('button')].map((b) => b.innerText + (b.disabled ? ' [desativado]' : '')), campos: [...d.querySelectorAll('input,select')].map((c) => `${c.tagName} ${c.type} ${c.closest('label')?.innerText ?? ''} = ${c.type === 'checkbox' ? c.checked : c.value}`) }, null, 1)
}))
console.log('ANTES DO BLOCO D5:', await p.evaluate(() => { const t = document.querySelector('.painel').innerText; const i = t.indexOf('D5'); return t.slice(i, i + 700) }))
await nav.close()
