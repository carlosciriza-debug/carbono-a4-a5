import type { Position } from 'geojson'

export type XY = [number, number]
const R = 6371008.8
const rad = Math.PI / 180
const deg = 180 / Math.PI
const normalizar = (x: number) => ((x + 540) % 360) - 180

/** Projeção azimutal equidistante esférica, centrada no lote (metros, norte +Y). */
export function projecaoLocal(centro: Position) {
  const lon0 = centro[0], lat0 = centro[1] * rad
  const s0 = Math.sin(lat0), c0 = Math.cos(lat0)
  function projetar(p: Position): XY {
    const lat = p[1] * rad, dl = normalizar(p[0] - lon0) * rad
    const s = Math.sin(lat), c = Math.cos(lat)
    const x = c * Math.sin(dl), y = c0 * s - s0 * c * Math.cos(dl)
    const h = Math.hypot(x, y)
    const ang = Math.atan2(h, s0 * s + c0 * c * Math.cos(dl))
    if (h < 1e-15) {
      if (ang > 1) throw new Error('Ponto antípoda fora da projeção local.')
      return [0, 0]
    }
    return [R * ang * x / h, R * ang * y / h]
  }
  function geografica([x, y]: XY): Position {
    const d = Math.hypot(x, y)
    if (d < 1e-9) return [lon0, centro[1]]
    const a = d / R, sa = Math.sin(a), ca = Math.cos(a)
    const lat = Math.asin(Math.max(-1, Math.min(1, ca * s0 + y * sa * c0 / d)))
    const lon = Math.atan2(x * sa, d * c0 * ca - y * s0 * sa)
    return [normalizar(lon0 + lon * deg), lat * deg]
  }
  return { projetar, geografica }
}

export function areaAnel(anel: XY[]): number {
  let soma = 0
  for (let i = 0; i < anel.length; i++) {
    const a = anel[i], b = anel[(i + 1) % anel.length]
    soma += a[0] * b[1] - b[0] * a[1]
  }
  return Math.abs(soma) / 2
}

const iguais = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-7

/** Recorta todos os segmentos ao círculo, inclusive cruzamentos com dois extremos fora. */
export function recortarLinha(linha: XY[], raio: number): XY[][] {
  const partes: XY[][] = []
  let atual: XY[] = []
  const fechar = () => {
    if (atual.length > 1) partes.push(atual)
    atual = []
  }
  for (let i = 1; i < linha.length; i++) {
    const a = linha[i - 1], b = linha[i]
    const dx = b[0] - a[0], dy = b[1] - a[1]
    const A = dx * dx + dy * dy
    if (A === 0) continue
    const B = 2 * (a[0] * dx + a[1] * dy)
    const C = a[0] * a[0] + a[1] * a[1] - raio * raio
    const disc = B * B - 4 * A * C
    if (disc <= 0) { fechar(); continue }
    const raiz = Math.sqrt(disc)
    const t0 = Math.max(0, (-B - raiz) / (2 * A))
    const t1 = Math.min(1, (-B + raiz) / (2 * A))
    if (t1 <= t0) { fechar(); continue }
    const p: XY = [a[0] + t0 * dx, a[1] + t0 * dy]
    const q: XY = [a[0] + t1 * dx, a[1] + t1 * dy]
    if (!atual.length || !iguais(atual[atual.length - 1], p)) { fechar(); atual.push(p) }
    atual.push(q)
    if (t1 < 1 - 1e-10) fechar()
  }
  fechar()
  return partes
}

export function pontoNoAnel(p: XY, anel: XY[]): boolean {
  let dentro = false
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const [xi, yi] = anel[i], [xj, yj] = anel[j]
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) dentro = !dentro
  }
  return dentro
}

/** Seleciona a edificação inteira quando a planta toca o recorte. */
export function poligonoNoRaio(aneis: XY[][], raio: number): boolean {
  return aneis.some(a => recortarLinha(a, raio).length > 0) ||
    (pontoNoAnel([0, 0], aneis[0]) && !aneis.slice(1).some(a => pontoNoAnel([0, 0], a)))
}
