import type {ResultadoSistema,DetalheMaterial,Ponto} from '../compartilhado/terreno'
import type {RotaNoMapa} from '../geometria/Mapa'
import type {FeatureCollection,Polygon} from 'geojson'
import {CATEGORIA_POR_ID} from '../compartilhado/categorias'
export type Medida='massa'|'kgCO2'|'kgCO2e'
export function valor(d:DetalheMaterial,m:Medida){const v=m==='massa'?d.massaT:d.unidadeEmissao===m?d.kgCO2e:null;return typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null}
export function parcelas(r:ResultadoSistema,m:Medida,fluxo=false){return r.detalhamento.filter(d=>!fluxo||d.modulo!=='A5 escavação').map(d=>({...d,valor:valor(d,m)}))}
export function largura(v:number|null,max:number){return v!==null&&Number.isFinite(v)&&v>=0&&max>0?12*v/max:0}
export function unidadeRotas(r: RotaNoMapa[]){const u=new Set(r.filter(d=>d.carbono!=null&&d.carbono>0).map(d=>d.unidadeCarbono));return u.size===1&&(['kgCO2','kgCO2e'] as unknown[]).includes([...u][0])?[...u][0]:null}
export function colunas(rotas:RotaNoMapa[],pontos:Ponto[],metrosPorPixel:number):FeatureCollection<Polygon>{
 const unidade=unidadeRotas(rotas);if(!unidade||!Number.isFinite(metrosPorPixel)||metrosPorPixel<=0)return {type:'FeatureCollection',features:[]}
 const grupos=new Map<string,{v:number;coord:number[];cor:string;nome:string}>()
 for(const r of rotas){if(!r.pontoId||r.carbono==null||!Number.isFinite(r.carbono)||r.carbono<=0||r.unidadeCarbono!==unidade)continue;const coord=pontos.find(p=>p.id===r.pontoId)?.coordenadas;if(!coord)continue;const a=grupos.get(r.pontoId);if(a)a.v+=r.carbono;else grupos.set(r.pontoId,{v:r.carbono,coord,cor:r.categoriaId?CATEGORIA_POR_ID[r.categoriaId].cor:r.cor,nome:r.nomePonto})}
 const max=Math.max(0,...[...grupos.values()].map(g=>g.v));return {type:'FeatureCollection',features:[...grupos.values()].map(g=>{const [x,y]=g.coord;const dy=metrosPorPixel*5/111320,dx=dy/Math.max(.1,Math.cos(y*Math.PI/180));return {type:'Feature',geometry:{type:'Polygon',coordinates:[[[x-dx,y-dy],[x+dx,y-dy],[x+dx,y+dy],[x-dx,y+dy],[x-dx,y-dy]]]},properties:{altura:g.v/max*metrosPorPixel*90,cor:g.cor,rotulo:g.nome+' · '+g.v.toLocaleString('pt-BR',{maximumFractionDigits:2})+' '+unidade}}})}
}

export function composicao(r:ResultadoSistema,m:Medida,modulo:'A4'|'A5'){const ps=parcelas(r,m).filter(d=>modulo==='A4'?d.modulo==='A4':d.modulo!=='A4');const aplicaveis=ps.filter(d=>m==='massa'||d.unidadeEmissao===m||(!d.unidadeEmissao||d.unidadeEmissao==='mista'));return {linhas:aplicaveis,total:aplicaveis.reduce((a,d)=>a+(d.valor??0),0),pendentes:aplicaveis.filter(d=>d.valor===null&&d.massaT!==0).length}}
