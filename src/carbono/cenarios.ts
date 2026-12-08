import type { ConfigTransporte,Edificio,IdCategoria,Rota,Transportes } from '../compartilhado/terreno'
import type { PontoComDistancia } from '../dados/fornecedores'
import type { DistanciaEstrada } from '../dados/rotas'
import { calcularSistema,type Sistema } from './calculo'
import { FATORES } from '../compartilhado/fatores'
import { PADRAO,fatorTransporte } from './transporte'
export type Regra='proximo'|'distante'
export type Cenario={id:string;nome:string;regra:Regra;transportes:Transportes;premissa:string}
export type Rotas=Partial<Record<IdCategoria,Rota>>
export function rotasCenario(pontos:PontoComDistancia[],distancias:Map<string,DistanciaEstrada>,raio:number,regra:Regra,tortuosidade:number|null):Rotas{
 const r:Rotas={}
 for(const p of pontos){
  if(!p.ativo||!Number.isFinite(p.distanciaRetaKm)||p.distanciaRetaKm<0||p.distanciaRetaKm>raio)continue
  const d=distancias.get(p.id)
  if(d?.km===null)continue
  const km=d?.km??(tortuosidade===null?null:p.distanciaRetaKm*tortuosidade)
  if(km===null||!Number.isFinite(km)||km<0)continue
  const a=r[p.categoria]
  if(!a||(regra==='proximo'?km<a.distanciaKm:km>a.distanciaKm)||(km===a.distanciaKm&&p.id<a.pontoId))r[p.categoria]={pontoId:p.id,distanciaKm:km,geometria:null,estimada:d===undefined}
 }
 return r
}
export function escolherFator(opcoes:ConfigTransporte[],tipo:'melhor'|'pior'):ConfigTransporte|null{
 const validas=opcoes.filter(c=>c.modo==='rodoviario'&&c.aceitarCenario&&(tipo!=='pior'||c.retorno==='100')).map(c=>({c,f:fatorTransporte(c).ef})).filter(x=>x.f!==null&&Number.isFinite(x.f)&&x.f!>=0)
 validas.sort((a,b)=>tipo==='melhor'?a.f!-b.f!:b.f!-a.f!)
 return validas[0]?.c??null
}
export function cenariosProntos(ids:string[],base:Transportes,opcoes:Record<string,ConfigTransporte[]>):Cenario[]{
 const montar=(tipo:'melhor'|'pior'):Transportes=>Object.fromEntries(ids.map(id=>[id,escolherFator(opcoes[id]??[],tipo)??{...PADRAO,modo:'rodoviario' as const,aceitarCenario:false}]))
 return [{id:'base',nome:'Base',regra:'proximo',transportes:base,premissa:'Fornecedor ativo mais próximo no raio; configuração F10 atual (legado se ausente).'},
 {id:'melhor',nome:'Melhor caso',regra:'proximo',transportes:montar('melhor'),premissa:'Menor fator rodoviário dentre alternativas explicitamente aceitas por material; não é otimização de viagens nem garantia de viabilidade.'},
 {id:'pior',nome:'Pior caso',regra:'distante',transportes:montar('pior'),premissa:'Fornecedor ativo mais distante no raio; maior fator dentre alternativas aceitas com retorno vazio integral. Sem alternativa válida: pendente.'}]
}
export function avaliarCenario(c:Cenario,sistemas:Sistema[],e:Edificio,rotas:Rotas,selecao?:Parameters<typeof calcularSistema>[5]){return sistemas.map(s=>({id:s.id,nome:s.nome,resultado:calcularSistema(s,e,rotas,FATORES,c.transportes,selecao)}))}
export function faixaComparavel(a:(number|null)[],mesmasParcelas:boolean){return mesmasParcelas&&a.length===3&&a.every(v=>v!==null&&Number.isFinite(v))?{min:Math.min(...a as number[]),max:Math.max(...a as number[])}:null}
