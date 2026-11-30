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
// D6.7, metodologia §4; cenários agregados, sem retorno adicional.
export const ENERGIA_MODAL={ferroviario:{cg:.20853438,gsna:.10233306,gsa:.228579,gl:.3200106},hidroviario:{cg:{baixa:.09433284,media:.10114776,alta:.13737444},gsna:{baixa:.0322812,media:.0466284,alta:.07568148},gsa:{baixa:.0322812,media:.0466284,alta:.07568148},gl:{baixa:.06348636,media:.06922524,alta:.09433284}},cabotagem:{cg:.118141896,gsna:.057712812,gsa:.057712812,gl:.06295302}} as const
export const FRETE_A={ '2c':[4.0738,451.84],'3c':[5.2177,541.86],'2s3':[6.8284,657.56],'3s3':[7.5347,671.93]} as const
export function energiaModal(c:ConfigTransporte,m:number,k:number):number|null{
 if(c.retorno!=='agregado'||c.energia!=='diesel')return null
 const f=c.modo==='ferroviario'?ENERGIA_MODAL.ferroviario[c.grupo]:c.modo==='hidroviario'?ENERGIA_MODAL.hidroviario[c.grupo]?.[c.restricao]:c.modo==='cabotagem'?ENERGIA_MODAL.cabotagem[c.grupo]:null
 return f==null?null:m*k*f
}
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
 if(c.modo==='ferroviario'||c.modo==='hidroviario'||c.modo==='cabotagem'){
 if(a.energia){r.energia=energiaModal(c,m,k);r.avisos.push('D6.7 §4: cenário agregado histórico ANTT/EPL-IEMA; B15 hipotético / MDO-HFO proxy; cabotagem total principal + auxiliar, sem transbordo ou retorno extra.')}
 r.avisos.push('Frete e poluentes modais pendentes de enquadramento específico; não misturar teto, frete médio e preço contratado.')
 return r
 }
 if(c.modo!=='rodoviario'||c.energia!=='diesel'||!valido(c.cargaT)||c.cargaT===0){r.avisos.push('D6: combinação não implementada ou sem fator compatível.');return r}
 const q=c.cargaT,santos=c.veiculo==='santos'
 const km=atividade(m,q,k,santos)
 const rendimento=fator(santos?'retorno_santos_rendimento_carregado':'diesel_'+c.veiculo+'_rendimento_antt')?.valor
 const razao=fator('retorno_santos_razao_consumo_vazio_carregado')?.valor
 if(a.energia&&valido(rendimento)&&rendimento>0&&(!santos||valido(razao))){r.energia=km/rendimento*D6.pci.valor*(santos?1+Number(c.retorno)/100*razao!:1);r.avisos.push('Energia final B15; mesma atividade F10; fator não verificado.')}
 if(c.veiculo in FRETE_A&&c.grupo==='cg'&&c.retorno==='agregado'&&d.categoria!=='concreto'&&d.categoria!=='residuos'&&a.frete){const [ccd,cc]=FRETE_A[c.veiculo as keyof typeof FRETE_A];r.frete=Math.ceil(m/q)*(k*ccd+cc);r.avisos.push('Piso histórico ANTT tabela A, eixos do veículo, carga geral, contratação exclusiva; viagens inteiras, sem pedágio ou retorno obrigatório; não é cotação vigente. Não somar combustível.')}
 if(c.veiculo==='2c'&&c.retorno==='agregado'&&a.poluentes){r.nox=km*D6.nox.valor/1000;r.mpComb=km*D6.mp.valor/1000;r.avisos.push('Proxy semipesado modelo 2024, escapamento; correspondência DNIT provisória. Desgaste e ressuspensão excluídos.')}
 return r
}
export function subtotalIndicadores(linhas:Indicadores[],chave:typeof CHAVES[number]){const v=linhas.map(l=>l[chave]);const ok=v.filter((n):n is number=>n!==null);return {valor:ok.length?ok.reduce((a,b)=>a+b,0):null,pendentes:v.length-ok.length}}

export function indicadoresSistema(r:import('../compartilhado/terreno').ResultadoSistema,s:import('./calculo').Sistema,configs:Record<string,ConfigTransporte>,aceite:AceiteD6){
 const linhas=r.detalhamento.map(d=>{const mat=s.materiais.find(m=>m.nome===d.material);const id=d.modulo==='A5 terra'?'solo':mat?(d.modulo==='A4'?mat.id:'residuo:'+mat.id):'';return calcularIndicadores(d,configs[id],aceite)})
 return {linhas,subtotais:(['A4','A5'] as const).flatMap(modulo=>CHAVES.map(indicador=>({modulo,indicador,...subtotalIndicadores(linhas.filter((_,j)=>modulo==='A4'?r.detalhamento[j].modulo==='A4':r.detalhamento[j].modulo!=='A4'),indicador)})))}
}
