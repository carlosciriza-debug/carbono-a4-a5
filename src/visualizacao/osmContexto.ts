import type { Feature, LineString, MultiPolygon, Polygon, Position } from 'geojson'
import { FATORES } from '../compartilhado/fatores'
import { pontoNoAnel, projecaoLocal } from './recorteTerreno'

type P = { lon: number; lat: number }
type Tags = Record<string, string>
type Membro = { type: string; ref: number; role: string; geometry?: P[] }
type Elemento = { type: string; id: number; tags?: Tags; geometry?: P[]; members?: Membro[] }
export type ContextoOSM = {
  edificios: Feature<Polygon | MultiPolygon>[]
  vias: Feature<LineString>[]
  avisos: string[]
  dataOSM: string | null
}
const ENDPOINT = 'https://overpass-api.de/api/interpreter'
const valido = (p: P) => Number.isFinite(p.lon) && Number.isFinite(p.lat) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180
const coords = (ps?: P[]): Position[] => ps && ps.every(valido) ? ps.map(p => [p.lon, p.lat]) : []
const igual = (a: Position, b: Position) => a[0] === b[0] && a[1] === b[1]
const fechado = (ps: Position[]) => ps.length >= 4 && igual(ps[0], ps[ps.length - 1])
function numero(s?: string): number | null {
  if (!s || !/^\s*\d+(?:\.\d+)?\s*(?:m)?\s*$/i.test(s)) return null
  const n = parseFloat(s)
  return Number.isFinite(n) && n > 0 ? n : null
}
export function alturaOSM(tags: Tags, padrao: number | null = FATORES.alturaPorPavimento.valor) {
  const h = numero(tags.height)
  if (h !== null) return { altura_m: h, altura_tipo: 'informada' }
  const niveis = numero(tags['building:levels'])
  if (padrao !== null && padrao > 0 && niveis !== null) return { altura_m: niveis * padrao, altura_tipo: 'estimada_pavimentos' }
  return { altura_m: padrao !== null && padrao > 0 ? padrao : null, altura_tipo: padrao !== null && padrao > 0 ? 'padrao' : 'pendente' }
}

/** Junta segmentos de multipolígonos pelas coordenadas dos extremos. */
function juntar(segmentos: Position[][]): Position[][] | null {
  const restantes = segmentos.map(s => [...s])
  const aneis: Position[][] = []
  while (restantes.length) {
    const anel = restantes.shift()!
    if (anel.length < 2) return null
    while (!fechado(anel)) {
      const fim = anel[anel.length - 1]
      const i = restantes.findIndex(s => s.length > 1 && (igual(s[0], fim) || igual(s[s.length - 1], fim)))
      if (i < 0) return null
      const s = restantes.splice(i, 1)[0]
      if (!igual(s[0], fim)) s.reverse()
      anel.push(...s.slice(1))
    }
    aneis.push(anel)
  }
  return aneis
}

export function interpretarOSM(elementos: Elemento[], centro: Position, dataOSM: string | null): ContextoOSM {
  const edificios: ContextoOSM['edificios'] = []
  const vias: ContextoOSM['vias'] = []
  const avisos: string[] = []
  const usados = new Set<number>()
  const vistos = new Set<string>()
  let omitidos = 0
  const { projetar } = projecaoLocal(centro)
  const props = (e: Elemento) => ({ osm_id: e.type + '/' + e.id, fonte: 'OpenStreetMap', nome: e.tags?.name ?? null })
  for (const e of elementos) {
    if (e.type !== 'relation' || !e.tags?.building || e.tags.building === 'no') continue
    const membros = (e.members ?? []).filter(m => m.type === 'way')
    const externos = juntar(membros.filter(m => m.role === 'outer' || m.role === '').map(m => coords(m.geometry)))
    const internos = juntar(membros.filter(m => m.role === 'inner').map(m => coords(m.geometry)))
    if (!externos?.length || internos === null) { omitidos++; continue }
    const poligonos = externos.map(a => [a])
    let ok = true
    for (const anel of internos) {
      const i = externos.findIndex(a => pontoNoAnel(projetar(anel[0]), a.map(projetar)))
      if (i < 0) { ok = false; break }
      poligonos[i].push(anel)
    }
    if (!ok) { omitidos++; continue }
    const id = 'relation/' + e.id
    if (vistos.has(id)) continue
    vistos.add(id)
    membros.forEach(m => usados.add(m.ref))
    edificios.push({ type: 'Feature', geometry: { type: 'MultiPolygon', coordinates: poligonos }, properties: { ...props(e), ...alturaOSM(e.tags) } })
  }
  for (const e of elementos) {
    if (e.type !== 'way') continue
    const id = 'way/' + e.id
    if (vistos.has(id)) continue
    vistos.add(id)
    const p = coords(e.geometry)
    if (e.tags?.building && e.tags.building !== 'no' && !usados.has(e.id)) {
      if (!fechado(p)) omitidos++
      else edificios.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [p] }, properties: { ...props(e), ...alturaOSM(e.tags) } })
    }
    if (e.tags?.highway && e.tags.highway !== 'proposed' && e.tags.highway !== 'construction') {
      if (p.length < 2) omitidos++
      else vias.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: p }, properties: { ...props(e), classe: e.tags.highway } })
    }
  }
  if (omitidos) avisos.push(omitidos + ' geometrias OSM incompletas foram omitidas; a cobertura não é integral.')
  return { edificios, vias, avisos, dataOSM }
}

export async function buscarContextoOSM(centro: Position, raio: number): Promise<ContextoOSM> {
  const [lon, lat] = centro
  if (![100, 250, 500].includes(raio) || !Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 85) {
    throw new Error('Centro ou raio inválido para consulta.')
  }
  // Margem de busca para geometria no limite; o recorte final é calculado em metros.
  const area = '(around:' + (raio + 30) + ',' + lat + ',' + lon + ')'
  const consulta = '[out:json][timeout:35];(way["building"]' + area + ';relation["building"]["type"="multipolygon"]' + area + ';way["highway"]' + area + ';);out geom;'
  const resposta = await fetch(ENDPOINT, {
    method: 'POST', body: new URLSearchParams({ data: consulta }), signal: AbortSignal.timeout(50000),
  })
  if (!resposta.ok) throw new Error('Serviço OpenStreetMap indisponível (HTTP ' + resposta.status + '). Tente novamente mais tarde.')
  const dados = await resposta.json() as { elements?: Elemento[]; remark?: string; osm3s?: { timestamp_osm_base?: string } }
  if (!Array.isArray(dados.elements) || dados.remark) throw new Error('Consulta OSM incompleta. Tente um raio menor ou repita mais tarde.')
  return interpretarOSM(dados.elements, centro, dados.osm3s?.timestamp_osm_base ?? null)
}
