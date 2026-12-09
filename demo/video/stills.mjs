// Etapa 3: um quadro parado por cena em ../stills/ (DEMO_VIDEO_R04, seção 9).
import { execFileSync } from 'node:child_process'
import { homedir } from 'node:os'

const NAVEGADOR = `${homedir()}/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell`
const QUADROS = [
  ['01-abertura-titulo', 4], ['02-abertura-problema', 13], ['03-abertura-ferramenta', 26],
  ['04-caso-a-rio', 57], ['05-caso-b-friburgo', 83], ['06-3d', 91], ['07-exportacao', 99.5],
  ['08-comando-real', 108], ['09-antes-agora', 128], ['10-dois-terrenos', 152], ['11-cenario-ilustrativo', 166],
  ['12-creditos', 172], ['13-slide-final', 177],
]
for (const [nome, s] of QUADROS) {
  execFileSync('npx', ['remotion', 'still', 'src/index.ts', 'Demo', `../stills/${nome}.png`, `--frame=${Math.round(s * 30)}`, `--browser-executable=${NAVEGADOR}`, '--log=error'], { stdio: 'inherit' })
  console.log(nome)
}
