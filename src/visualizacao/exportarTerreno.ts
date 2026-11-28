import type { Feature, FeatureCollection, Geometry, LineString, Position } from 'geojson'
import type { Lote } from '../compartilhado/terreno'
import type { RotaNoMapa } from '../geometria/Mapa'
import type { ContextoOSM } from './osmContexto'
import { areaAnel, poligonoNoRaio, projecaoLocal, recortarLinha, type XY } from './recorteTerreno'
import { criarZip } from './zipTerreno'

export const CAMADAS = ['LOTE', 'EDIFICACOES', 'VIAS', 'ROTAS'] as const
export type Camada = typeof CAMADAS[number]
type Feicoes = Record<Camada, Feature<Geometry>[]>

function dxf(feicoes: Feicoes, projetar: (p: Position) => XY): string {
  const pares: string[] = []
  const p = (codigo: number, valor: string | number) => pares.push(String(codigo), String(valor))
  p(0, 'SECTION'); p(2, 'HEADER'); p(9, '$ACADVER'); p(1, 'AC1015')
  p(9, '$INSUNITS'); p(70, 6); p(9, '$MEASUREMENT'); p(70, 1); p(0, 'ENDSEC')
  p(0, 'SECTION'); p(2, 'TABLES')
  p(0, 'TABLE'); p(2, 'LTYPE'); p(70, 1)
  p(0, 'LTYPE'); p(100, 'AcDbSymbolTableRecord'); p(100, 'AcDbLinetypeTableRecord'); p(2, 'CONTINUOUS'); p(70, 0); p(3, 'Solid line'); p(72, 65); p(73, 0); p(40, 0)
  p(0, 'ENDTAB')
  p(0, 'TABLE'); p(2, 'LAYER'); p(70, 5)
  for (const [nome, cor] of [['0', 7], ['LOTE', 2], ['EDIFICACOES', 8], ['VIAS', 9], ['ROTAS', 1]] as const) {
    p(0, 'LAYER'); p(100, 'AcDbSymbolTableRecord'); p(100, 'AcDbLayerTableRecord'); p(2, nome); p(70, 0); p(62, cor); p(6, 'CONTINUOUS')
  }
  p(0, 'ENDTAB'); p(0, 'ENDSEC'); p(0, 'SECTION'); p(2, 'ENTITIES')
  let handle = 256
  function linha(camada: Camada, ps: Position[], fechar: boolean) {
    const xy = ps.map(projetar)
    if (fechar && xy.length > 1 && Math.hypot(xy[0][0] - xy[xy.length - 1][0], xy[0][1] - xy[xy.length - 1][1]) < 1e-6) xy.pop()
    if (xy.length < (fechar ? 3 : 2)) return
    p(0, 'LWPOLYLINE'); p(5, (handle++).toString(16).toUpperCase()); p(100, 'AcDbEntity'); p(8, camada)
    p(100, 'AcDbPolyline'); p(90, xy.length); p(70, fechar ? 1 : 0)
    for (const [x, y] of xy) { p(10, x.toFixed(6)); p(20, y.toFixed(6)) }
  }
  for (const camada of CAMADAS) for (const f of feicoes[camada]) {
    const g = f.geometry
    if (g.type === 'Polygon') g.coordinates.forEach(a => linha(camada, a, true))
    else if (g.type === 'MultiPolygon') g.coordinates.forEach(pol => pol.forEach(a => linha(camada, a, true)))
    else if (g.type === 'LineString') linha(camada, g.coordinates, false)
    else if (g.type === 'MultiLineString') g.coordinates.forEach(a => linha(camada, a, false))
  }
  p(0, 'ENDSEC'); p(0, 'EOF')
  return pares.join('\r\n') + '\r\n'
}

export function montarExportacao(lote: Lote, raio: number, contexto: ContextoOSM, rotas: RotaNoMapa[], avisoRotas?: string) {
  if (![100, 250, 500].includes(raio)) throw new Error('Raio inválido.')
  const { projetar, geografica } = projecaoLocal(lote.centro)
  const aneis = lote.poligono.geometry.coordinates.map(a => a.map(projetar))
  const areaCAD = areaAnel(aneis[0]) - aneis.slice(1).reduce((s, a) => s + areaAnel(a), 0)
  const erroArea = Math.abs(areaCAD - lote.areaM2) / lote.areaM2 * 100
  if (!Number.isFinite(erroArea) || lote.areaM2 <= 0 || erroArea >= 1) throw new Error('O lote não atende à tolerância de área de 1%. Confira a geometria.')
  const feicoes: Feicoes = {
    LOTE: [{ ...lote.poligono, properties: { camada: 'LOTE', area_m2: lote.areaM2, fonte: 'Desenho do usuário' } }],
    EDIFICACOES: [], VIAS: [], ROTAS: [],
  }
  for (const f of contexto.edificios) {
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
    if (polys.some(pol => poligonoNoRaio(pol.map(a => a.map(projetar)), raio))) {
      feicoes.EDIFICACOES.push({ ...f, properties: { ...f.properties, camada: 'EDIFICACOES' } })
    }
  }
  function incluirLinha(camada: 'VIAS' | 'ROTAS', f: Feature<LineString>) {
    const partes = recortarLinha(f.geometry.coordinates.map(projetar), raio)
    for (const parte of partes) feicoes[camada].push({
      type: 'Feature', geometry: { type: 'LineString', coordinates: parte.map(geografica) },
      properties: { ...f.properties, camada },
    })
  }
  contexto.vias.forEach(f => incluirLinha('VIAS', f))
  for (const r of rotas) incluirLinha('ROTAS', {
    ...r.geometria, properties: {
      categoria: r.categoria, fornecedor: r.nomePonto, distancia_total_km: r.distanciaKm,
      distancia_estimada: r.estimada, geometria_possivelmente_reta: r.geometria.geometry.coordinates.length <= 2,
      fonte: 'Rotas do CarbonRoute',
    },
  })
  const contagem = { informada: 0, estimada_pavimentos: 0, padrao: 0, pendente: 0 }
  for (const f of feicoes.EDIFICACOES) {
    const k = f.properties?.altura_tipo as keyof typeof contagem
    if (k in contagem) contagem[k]++
    else contagem.pendente++
  }
  const avisos = [...contexto.avisos]
  if (!feicoes.EDIFICACOES.length) avisos.push('Nenhuma edificação encontrada neste recorte; isso não prova ausência de edificações.')
  if (!feicoes.VIAS.length) avisos.push('Nenhuma via encontrada no recorte.')
  if (!rotas.length) avisos.push('Nenhuma rota disponível no momento da exportação.')
  if (avisoRotas) avisos.push(avisoRotas)
  const arquivos: Record<string, string> = {}
  for (const camada of CAMADAS) {
    const fc: FeatureCollection = { type: 'FeatureCollection', features: feicoes[camada] }
    arquivos[camada + '.geojson'] = JSON.stringify(fc, null, 2)
  }
  arquivos['terreno.dxf'] = dxf(feicoes, projetar)
  arquivos['LEIA-ME.txt'] = [
    'CarbonRoute — F16 / C2 — Exportação do terreno 2D',
    'Exportado em UTC: ' + new Date().toISOString(),
    'Data da base OSM: ' + (contexto.dataOSM ?? 'não informada'),
    'Raio do entorno: ' + raio + ' m (centro do lote).',
    'Origem WGS84 (longitude, latitude): ' + lote.centro.join(', '),
    'GeoJSON: RFC 7946, longitude/latitude em graus, WGS84; quatro camadas separadas.',
    'DXF: projeção azimutal equidistante esférica local, R=6371008,8 m; origem (0,0), norte +Y, leste +X, unidade metro (INSUNITS=6).',
    'O lote e as edificações que tocam o círculo são mantidos inteiros; vias e rotas são recortadas ao círculo.',
    'Área do lote na ferramenta: ' + lote.areaM2.toFixed(4) + ' m².',
    'Área plana calculada para o DXF: ' + areaCAD.toFixed(4) + ' m²; diferença: ' + erroArea.toFixed(6) + '%.',
    'Camadas DXF: ' + CAMADAS.join(', ') + '. Contornos fechados; anéis interiores como contornos separados.',
    'Edificações: ' + feicoes.EDIFICACOES.length + '; alturas informadas no OSM (não medidas/verificadas): ' + contagem.informada +
      '; estimadas por pavimentos: ' + contagem.estimada_pavimentos + '; padrão: ' + contagem.padrao + '; pendentes: ' + contagem.pendente + '.',
    'Alturas constam nos atributos GeoJSON; DXF 2D não inclui volumes. O modelo 3D será entregue em C3.',
    'Fontes: lote desenhado pelo usuário; edificações e vias — © colaboradores do OpenStreetMap, ODbL, https://www.openstreetmap.org/copyright (consulta Overpass); rotas — estado do CarbonRoute no momento da exportação (OSRM ou estimativa).',
    'Uma rota pode ter distância de estrada e geometria provisória em linha reta; consulte seus atributos.',
    'Dados cartográficos aproximados, não levantamento topográfico. Não são garantia de cobertura nem precisão cadastral.',
    'Avisos: ' + (avisos.length ? avisos.join('\n- ') : 'nenhum aviso adicional'),
  ].join('\n') + '\n'
  return { arquivos, areaCAD, erroArea, contagem, avisos, feicoes }
}

export function baixarExportacao(arquivos: Record<string, string>, nome = 'carbonroute-terreno-2d.zip') {
  const bytes = criarZip(arquivos)
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}
