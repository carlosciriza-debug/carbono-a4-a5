import earcut from 'earcut'
import type { Position } from 'geojson'
import { areaAnel, projecaoLocal, type XY } from './recorteTerreno'
import type { montarExportacao } from './exportarTerreno'

type Exportacao = ReturnType<typeof montarExportacao>
const tolerancia = 1e-7
function limpar(anel: XY[]): XY[] {
  const p: XY[] = []
  for (const a of anel) {
    if (!a.every(Number.isFinite)) throw new Error('Coordenada inválida.')
    const b = p[p.length - 1]
    if (!b || Math.hypot(a[0]-b[0], a[1]-b[1]) > tolerancia) p.push(a)
  }
  if (p.length > 1 && Math.hypot(p[0][0]-p[p.length-1][0], p[0][1]-p[p.length-1][1]) <= tolerancia) p.pop()
  if (p.length < 3 || areaAnel(p) <= 1e-8) throw new Error('Anel degenerado.')
  return p
}
const cruz = (a: XY,b: XY,c: XY) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
function ccw(a: XY[]): boolean {
  return a.reduce((s,p,i)=>{const q=a[(i+1)%a.length];return s+p[0]*q[1]-q[0]*p[1]},0)>0
}
export function triangular(aneis: XY[][]) {
  const rings=aneis.map((a,i)=>{
    const r=limpar(a)
    return ccw(r)===(i===0)?r:r.reverse()
  })
  const vertices=rings.flat()
  const holes:number[]=[]
  let n=0
  rings.forEach((r,i)=>{if(i)holes.push(n);n+=r.length})
  const indices=earcut(vertices.flat(),holes,2)
  const tris:number[][]=[]
  let area=0
  for(let i=0;i<indices.length;i+=3){
    const [a,b,c]=indices.slice(i,i+3)
    const z=cruz(vertices[a],vertices[b],vertices[c])
    if(Math.abs(z)<1e-12)continue
    area+=Math.abs(z)/2
    tris.push(z>0?[a,b,c]:[a,c,b])
  }
  const esperado=areaAnel(rings[0])-rings.slice(1).reduce((s,r)=>s+areaAnel(r),0)
  if(esperado<=0 || !tris.length || Math.abs(area-esperado)>Math.max(1e-7,esperado*0.00001)) throw new Error('Triangulação inconsistente.')
  return {rings,vertices,tris,area}
}
const materiais:Record<string,[number,number,number]> = {
  LOTE:[0.91,0.73,0.14], ALTURA_INFORMADA:[0.63,0.64,0.62],
  ALTURA_ESTIMADA:[0.85,0.85,0.82], ALTURA_PADRAO:[0.91,0.91,0.88],
  VIAS:[0.52,0.52,0.52], ROTAS:[0.12,0.48,0.35],
}

export function montarModelo3D(resultado: Exportacao, centro: Position, areaOriginal: number) {
  const {projetar}=projecaoLocal(centro)
  const obj=['# CarbonRoute F16 C3; metros; X leste, Y norte, Z cima','# OpenStreetMap contributors / ODbL','mtllib terreno.mtl']
  let n=0,faces=0,volumes=0,omitidos=0,areaLote=0
  const avisos:string[]=[]
  function v(p:XY,z:number) {obj.push('v '+p[0].toFixed(6)+' '+p[1].toFixed(6)+' '+z.toFixed(6));return ++n}
  function f(ids:number[]) {obj.push('f '+ids.join(' '));faces++}
  function poligono(aneis:Position[][],altura:number,material:string,nome:string) {
    const t=triangular(aneis.map(r=>r.map(projetar)))
    obj.push('o '+nome,'usemtl '+material,'s off')
    const base=t.vertices.map(p=>v(p,0))
    if(altura===0){
      t.tris.forEach(a=>f(a.map(i=>base[i])))
      return t.area
    }
    const topo=t.vertices.map(p=>v(p,altura))
    for(const a of t.tris){f([...a].reverse().map(i=>base[i]));f(a.map(i=>topo[i]))}
    let offset=0
    for(const ring of t.rings){
      for(let i=0;i<ring.length;i++){
        const a=offset+i,b=offset+(i+1)%ring.length
        f([base[a],base[b],topo[b]]);f([base[a],topo[b],topo[a]])
      }
      offset+=ring.length
    }
    volumes++
    return t.area
  }
  for(const [i,feature] of resultado.feicoes.LOTE.entries()){
    const g=feature.geometry
    if(g.type!=='Polygon')throw new Error('Lote inválido.')
    areaLote+=poligono(g.coordinates,0,'LOTE','LOTE_'+(i+1))
  }
  const erro=Math.abs(areaLote-areaOriginal)/areaOriginal*100
  if(!Number.isFinite(erro)||erro>=1)throw new Error('Área do modelo 3D fora da tolerância de 1%.')
  for(const [i,feature] of resultado.feicoes.EDIFICACOES.entries()){
    const g=feature.geometry,h=feature.properties?.altura_m
    const tipo=feature.properties?.altura_tipo
    const material=tipo==='informada'?'ALTURA_INFORMADA':tipo==='padrao'?'ALTURA_PADRAO':'ALTURA_ESTIMADA'
    const polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[]
    for(const [j,poly] of polys.entries()){
      if(typeof h!=='number'||!Number.isFinite(h)||h<=0){omitidos++;continue}
      try{poligono(poly,h,material,'EDIFICACAO_'+(i+1)+'_'+(j+1))}
      catch{omitidos++}
    }
  }
  for(const camada of ['VIAS','ROTAS'] as const)for(const [i,feature] of resultado.feicoes[camada].entries()){
    const g=feature.geometry
    if(g.type!=='LineString')continue
    obj.push('o '+camada+'_'+(i+1),'usemtl '+camada)
    const ids=g.coordinates.map(p=>v(projetar(p),0))
    if(ids.length>=2)obj.push('l '+ids.join(' '))
  }
  if(omitidos)avisos.push(omitidos+' partes de edificações omitidas por altura pendente ou geometria inválida.')
  const mtl=Object.entries(materiais).map(([nome,c])=>['newmtl '+nome,'Ka '+c.join(' '),'Kd '+c.join(' '),'Ks 0 0 0','d 1','illum 1'].join('\n')).join('\n\n')+'\n'
  const leia=resultado.arquivos['LEIA-ME.txt'].replace('F16 / C2 — Exportação do terreno 2D','F16 / C2 + C3 — Exportação do terreno 2D e 3D').replace('O modelo 3D será entregue em C3.','O modelo OBJ acompanha este pacote.')
  const arquivos={...resultado.arquivos,'terreno.obj':obj.join('\n')+'\n','terreno.mtl':mtl,'LEIA-ME.txt':leia+[
    '', 'MODELO OBJ 3D',
    'Importar em metros: OBJ não registra unidade nativamente. Eixos X leste, Y norte, Z cima; origem igual ao DXF.',
    'Manter terreno.mtl na mesma pasta do OBJ. Importar Z como eixo vertical, sem alterar escala.',
    'Lote: superfície triangulada em Z=0, sem espessura. Edificações: prismas fechados com topo plano e base Z=0.',
    'Sem relevo, fundações, telhados detalhados ou levantamento topográfico. Vias e rotas são linhas sem espessura; alguns importadores ignoram linhas OBJ.',
    'Volumes exportados (partes de polígonos): '+volumes+'; partes omitidas: '+omitidos+'.',
    'Vértices: '+n+'; faces triangulares: '+faces+'.',
    'Área triangulada do lote: '+areaLote.toFixed(6)+' m²; diferença: '+erro.toFixed(8)+'%.',
    'Materiais separam altura informada, estimada e padrão. As alturas não são verificadas em campo.',
    ...avisos,
  ].join('\n')+'\n'}
  return {arquivos,areaLote,erro,volumes,omitidos,faces,avisos}
}
