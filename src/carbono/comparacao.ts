import type {Edificio,Transportes,Lote,ResultadoSistema,IdSistema,ConfigTransporte} from '../compartilhado/terreno'
import type {PontoComDistancia} from '../dados/fornecedores'
import type {DistanciaEstrada} from '../dados/rotas'
import {calcularSistema} from './calculo'
import {sistemasTipologia} from './tipologias'
import {FATORES} from '../compartilhado/fatores'
import {selecionarProduto} from '../dados/selecionarProduto'
import {indicadoresSistema,type AceiteD6} from './indicadores'
import {cenariosProntos} from './cenarios'
export type TerrenoSalvo={id:string;nome:string;regiao:string;lote:Lote;raio:number;pontos:PontoComDistancia[];distancias:[string,DistanciaEstrada][];data:string;fonteBase:string}
export type Hipoteses={edificio:Edificio;transportes:Transportes;aceite:AceiteD6;alternativas:Record<string,ConfigTransporte[]>;raio:number}
export const CHAVE='carbonroute-comparacao-f15-v1'
export function avaliarTerreno(t:TerrenoSalvo,h:Hipoteses,sistema:IdSistema){
 if(t.raio!==h.raio)return null
 const s=sistemasTipologia(h.edificio).find(s=>s.id===sistema);if(!s)return null
 const ids=[...s.materiais.flatMap(m=>[m.id,'residuo:'+m.id]),'solo']
 const cenarios=cenariosProntos(ids,h.transportes,h.alternativas).filter(c=>c.id!=='melhor')
 const distancias=new Map(t.distancias)
 return cenarios.map(c=>{const r=calcularSistema(s,h.edificio,{},FATORES,c.transportes,{pontos:t.pontos,rota:p=>selecionarProduto(t.pontos,distancias,h.raio,p,c.regra,FATORES.tortuosidade.valor)});return {id:c.id,resultado:{...r,indicadores:indicadoresSistema(r,s,c.transportes,h.aceite)},premissa:c.premissa}})
}
export function assinatura(r:ResultadoSistema,modulo:'A4'|'A5',unidade:'kgCO2'|'kgCO2e'){return r.detalhamento.filter(d=>modulo==='A4'?d.modulo==='A4':d.modulo!=='A4').map(d=>[d.material,d.modulo,d.massaT,d.unidadeEmissao===unidade&&d.kgCO2e!==null]).filter(d=>d[3]).map(d=>JSON.stringify(d)).sort().join('|')}
export function distanciaMedia(r:ResultadoSistema,modulo:'A4'|'A5'){const linhas=r.detalhamento.filter(d=>d.modulo!=='A5 escavação'&&(modulo==='A4'?d.modulo==='A4':d.modulo!=='A4'));const validas=linhas.filter(d=>d.massaT!==null&&d.massaT>0&&d.distanciaKm!==null&&d.pontoId&&d.kgCO2e!==null);const massa=validas.reduce((a,d)=>a+d.massaT!,0);return {valor:massa?validas.reduce((a,d)=>a+d.massaT!*d.distanciaKm!,0)/massa:null,pendentes:linhas.filter(d=>d.massaT!==0&&!validas.includes(d)).length,parcelas:validas.map(d=>JSON.stringify([d.material,d.modulo,d.massaT])).sort().join('|')}}
export function lerTerrenos(raw:string|null):TerrenoSalvo[]{try{const a=JSON.parse(raw??'[]');if(!Array.isArray(a))return [];return a.filter(t=>t&&typeof t.id==='string'&&typeof t.nome==='string'&&typeof t.regiao==='string'&&Array.isArray(t.lote?.centro)&&t.lote.centro.length===2&&t.lote.centro.every(Number.isFinite)&&Number.isFinite(t.raio)&&t.raio>0&&Array.isArray(t.pontos)&&Array.isArray(t.distancias)&&typeof t.data==='string').slice(0,4)}catch{return []}}
