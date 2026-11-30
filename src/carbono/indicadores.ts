import type {ConfigTransporte,DetalheMaterial} from '../compartilhado/terreno'
import {fatorTransporte,fator} from './transporte'
export const D6={
 pci:{valor:35.166,unidade:'MJ/L',id:'energia_diesel_b15_pci',fonte:'EPE NT EPE/DPG/SDB/2025/03 rev.1; ANP; CNPE 9/2025',ano:2025,verificado:false},
 bev:{valor:0.723981900452,unidade:'MJ/tkm',id:'energia_eletrico_2c_edelivery11_tomada_perda_10_mj_tkm',fonte:'Goes et al., Energies 19(23), 5666; perda hipotética 10%',ano:2026,verificado:false},
 ccd:{valor:4.0738,unidade:'BRL/km',id:'frete_antt_a_carga_geral_2e_ccd',fonte:'ANTT Portaria SUROC 22/2026; vigência inicial 30/09/2026',ano:2026,verificado:false},
 cc:{valor:451.84,unidade:'BRL/viagem',id:'frete_antt_a_carga_geral_2e_cc',fonte:'ANTT Portaria SUROC 22/2026',ano:2026,verificado:false},
 nox:{valor:0.083,unidade:'g/km',id:'pol_ineavar_semipesado_2024_nox_g_km',fonte:'MMA/MT INEAVAR 2025; CETESB 2025; modelo 2024',ano:2025,verificado:false},
 mp:{valor:0.003,unidade:'g/km',id:'pol_ineavar_semipesado_2024_mp_comb_g_km',fonte:'MMA/MT INEAVAR 2025; CETESB 2025; modelo 2024',ano:2025,verificado:false}
} as const
export type AceiteD6={energia:boolean;frete:boolean;poluentes:boolean}
export const SEM_ACEITE:AceiteD6={energia:false,frete:false,poluentes:false}
export type Indicadores={energia:number|null;frete:number|null;nox:number|null;mpComb:number|null;avisos:string[]}
export const CHAVES=['energia','frete','nox','mpComb'] as const
const valido=(v:number|null|undefined):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0
export function atividade(m:number,q:number,d:number,inteira=false){return (inteira?Math.ceil(m/q):m/q)*d}
export function calcularIndicadores(d:DetalheMaterial,c:ConfigTransporte|undefined,a:AceiteD6):Indicadores{
 const r:Indicadores={energia:null,frete:null,nox:null,mpComb:null,avisos:[]}
 if(d.modulo==='A5 escavação'){r.avisos.push('Escavação: indicadores de canteiro pendentes.');return r}
 const m=d.massaT,k=d.distanciaKm
 if(!valido(m)){r.avisos.push('Massa pendente.');return r}
 if(m===0)return {energia:0,frete:0,nox:0,mpComb:0,avisos:[]}
 if(!valido(k)||!c||c.modo==='legado'||!c.aceitarCenario||d.kgCO2e===null||fatorTransporte(c).ef===null){r.avisos.push('Rota ou configuração F10 compatível pendente.');return r}
 if(c.modo==='rodoviario'&&c.energia==='eletrico'&&c.veiculo==='edelivery'&&c.retorno==='agregado'){
 if(a.energia){r.energia=m*k*D6.bev.valor;r.avisos.push('Energia na tomada, perda 10%; frota alimentos/bebidas; cenário não representativo de construção.')}
 return r
 }
 if(c.modo!=='rodoviario'||c.energia!=='diesel'||!valido(c.cargaT)||c.cargaT===0){r.avisos.push('D6: combinação não implementada ou sem fator compatível.');return r}
 const q=c.cargaT,santos=c.veiculo==='santos'
 const km=atividade(m,q,k,santos)
 const rendimento=fator(santos?'retorno_santos_rendimento_carregado':'diesel_'+c.veiculo+'_rendimento_antt')?.valor
 const razao=fator('retorno_santos_razao_consumo_vazio_carregado')?.valor
 if(a.energia&&valido(rendimento)&&rendimento>0&&(!santos||valido(razao))){r.energia=km/rendimento*D6.pci.valor*(santos?1+Number(c.retorno)/100*razao!:1);r.avisos.push('Energia final B15; mesma atividade F10; fator não verificado.')}
 if(c.veiculo==='2c'&&c.grupo==='cg'&&c.retorno==='agregado'&&d.categoria!=='concreto'&&d.categoria!=='residuos'&&a.frete){r.frete=Math.ceil(m/q)*(k*D6.ccd.valor+D6.cc.valor);r.avisos.push('Piso histórico ANTT tabela A, 2 eixos, carga geral, contratação exclusiva; viagens inteiras, sem pedágio ou retorno obrigatório; não é cotação vigente. Não somar combustível.')}
 if(c.veiculo==='2c'&&c.retorno==='agregado'&&a.poluentes){r.nox=km*D6.nox.valor/1000;r.mpComb=km*D6.mp.valor/1000;r.avisos.push('Proxy semipesado modelo 2024, escapamento; correspondência DNIT provisória. Desgaste e ressuspensão excluídos.')}
 return r
}
export function subtotalIndicadores(linhas:Indicadores[],chave:typeof CHAVES[number]){const v=linhas.map(l=>l[chave]);const ok=v.filter((n):n is number=>n!==null);return {valor:ok.length?ok.reduce((a,b)=>a+b,0):null,pendentes:v.length-ok.length}}
