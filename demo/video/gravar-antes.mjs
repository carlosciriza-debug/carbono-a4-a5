// Captura a versão anterior da ferramenta (protótipo de novembro) com o mesmo lote do Rio,
// para o "[ANTES]" da cena 3 (DEMO_VIDEO_R04, seção 4). Saída: public/antes.png.
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { chromium } from 'playwright-core'

const CHROMIUM = `${homedir()}/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`
const lote = JSON.parse(await readFile(new URL('../data/demo-data.json', import.meta.url), 'utf8')).casos.rio
const nav = await chromium.launch({ executablePath: CHROMIUM, headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] })
const p = await (await nav.newContext({ viewport: { width: 1920, height: 1080 }, locale: 'pt-BR' })).newPage()
await p.goto('https://obrunoheringer1.github.io/carbono-a4-a5/')
await p.waitForSelector('.maplibregl-canvas')
await p.waitForTimeout(3000)
const mapa = (corpo, a) => p.evaluate(([c, x]) => {
  if (!window.__m) { const el = document.querySelector('.mapa'); let h = el[Object.keys(el).find((k) => k.startsWith('__reactFiber$'))].return.memoizedState; while (h && !window.__m) { if (typeof h.memoizedState?.current?.flyTo === 'function') window.__m = h.memoizedState.current; h = h.next } }
  return new Function('mapa', 'a', c)(window.__m, x)
}, [corpo, a])
await mapa('mapa.jumpTo({ center: a, zoom: 19 })', lote.centro)
await p.waitForTimeout(2500)
await p.click('button:has-text("esenhar lote")')
const px = await mapa('return a.map((q) => { const r = mapa.project(q); return [r.x, r.y] })', lote.poligono.geometry.coordinates[0])
for (const [x, y] of [...px.slice(0, -1), px[0]]) { await p.mouse.click(x, y); await p.waitForTimeout(150) }
await p.waitForTimeout(15000)
await mapa('mapa.jumpTo({ center: a, zoom: 13.2 })', lote.centro)
await p.waitForTimeout(6000)
console.log('área:', await p.evaluate(() => document.querySelector('.medidas dd')?.textContent))
await p.screenshot({ path: new URL('public/antes.png', import.meta.url).pathname })
await nav.close()
