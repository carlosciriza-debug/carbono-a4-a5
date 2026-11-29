import { FATORES, type Fator } from '../compartilhado/fatores'
import type { ConfigTransporte, Rota } from '../compartilhado/terreno'
export const PADRAO: ConfigTransporte = {modo:'legado',veiculo:'2c',energia:'diesel',cargaT:null,distanciaKm:null,grupo:'cg',restricao:'media',retorno:'agregado',aceitarCenario:false}
export const VEICULOS = [
  {id:'2c',nome:'2C — carroceria E9508',limite:'rodoviario_2c_carroceria_e9508_limite_lotacao_teorica'},
  {id:'3c',nome:'3C — carroceria E9592',limite:'rodoviario_3c_carroceria_e9592_limite_lotacao_teorica'},
  {id:'4cd',nome:'4CD — betoneira E9600',limite:'rodoviario_4cd_betoneira_e9600_limite_lotacao_teorica'},
  {id:'2s3',nome:'2S3 — carreta',limite:'rodoviario_2s3_carreta_limite_lotacao_teorica'},
  {id:'3s3',nome:'3S3 — carreta',limite:'rodoviario_3s3_carreta_limite_lotacao_teorica'},
  {id:'edelivery',nome:'e-Delivery 11 — frota de referência',limite:''},
  {id:'santos',nome:'Pesado — cenário Santos (classe não confirmada)',limite:''},
]
export const fator = (id:string):Fator|undefined => FATORES.veiculos[id]
const valor=(id:string)=>fator(id)?.valor??null
export function teto(id:string){return valor(VEICULOS.find(v=>v.id===id)?.limite??'')}
export function multiplicadorRetorno(p:number,razao:number){return 1+p*razao}
export function fatorTransporte(c:ConfigTransporte) {
  const ids:string[]=[]
  const ler=(id:string)=>{ids.push(id);return valor(id)}
  const falta=(motivo:string)=>({ef:null as number|null,ids,motivo})
  if(c.modo==='legado')return falta('Fator legado')
  if(!c.aceitarCenario)return falta('Aceite a premissa de cenário não verificado.')
  if(c.modo==='rodoviario'){
    if(c.energia==='eletrico'){
      if(c.veiculo!=='edelivery'||c.retorno!=='agregado')return falta('Combinação sem fonte compatível.')
      return {ef:ler('eletrico_2c_edelivery11_perda_10_ef_wtw'),ids,motivo:'Frota de alimentos/bebidas; retorno já incluído; não é carga útil de construção.'}
    }
    if(c.energia!=='diesel')return falta('Energia sem fonte operacional compatível.')
    const ef=ler('diesel_b15_ef_wtw')
    const limiteId=VEICULOS.find(v=>v.id===c.veiculo)?.limite
    const limite=limiteId?ler(limiteId):null
    if(c.veiculo!=='santos'&&limite===null)return falta('Veículo sem fonte.')
    if(c.volumeUtilM3!=null||c.densidadeCargaTM3!=null){if(c.volumeUtilM3==null||c.densidadeCargaTM3==null||!Number.isFinite(c.volumeUtilM3)||!Number.isFinite(c.densidadeCargaTM3)||c.volumeUtilM3<=0||c.densidadeCargaTM3<=0)return falta('Informe volume útil e densidade positivos.');if(c.cargaT!==null&&c.cargaT>c.volumeUtilM3*c.densidadeCargaTM3)return falta('Carga excede capacidade volumétrica informada.')}
    if(c.cargaT===null||!Number.isFinite(c.cargaT)||c.cargaT<=0||(limite!==null&&c.cargaT>limite))return falta('Informe carga efetiva positiva dentro do teto teórico.')
    if(c.veiculo==='santos'){
      if(c.retorno==='agregado')return falta('Escolha a premissa de retorno do cenário Santos.')
      const kmL=ler('retorno_santos_rendimento_carregado'), razao=ler('retorno_santos_razao_consumo_vazio_carregado')
      return {ef:ef!==null&&kmL!==null&&razao!==null?ef/kmL/c.cargaT*multiplicadorRetorno(Number(c.retorno)/100,razao):null,ids,motivo:'Cenário pesado Santos; viagens inteiras, consumo constante inclusive última viagem; ida e volta com mesma distância; carga informada pelo usuário.'}
    }
    if(c.retorno!=='agregado')return falta('Consumo ANTT de regime desconhecido: retorno extra indisponível.')
    const kmL=ler('diesel_'+c.veiculo+'_rendimento_antt')
    return {ef:ef!==null&&kmL!==null?ef/kmL/c.cargaT:null,ids,motivo:'Cenário ANTT, classe a reconferir; consumo médio, carga informada, sem retorno adicional; cálculo por t·km.'}
  }
  if(c.retorno!=='agregado')return falta('Fator agregado: retorno extra indisponível.')
  const id=c.modo==='ferroviario'?'ferroviario_'+c.grupo+'_ef_b15_wtw_cenario':c.modo==='hidroviario'?'hidroviario_'+c.grupo+'_'+c.restricao+'_ef_wtw_cenario':'cabotagem_'+c.grupo+'_ef_wtw_cenario'
  return {ef:ler(id),ids,motivo:'Cenário WTW/Well-to-Wake; distância informada; transbordo e trechos complementares não incluídos.'}
}
export function numeroViagens(massa:number,carga:number){return Math.ceil(massa/carga)}
export function calcularTransporte(c:ConfigTransporte|undefined,massa:number|null,rota:Rota|null,legado:number|null,retorno:number|null){
  const config=c??PADRAO
  const manual=config.modo!=='legado'&&config.modo!=='rodoviario'
  const distancia=manual?config.distanciaKm:rota?.distanciaKm??null
  const info=config.modo==='legado'?{ef:legado!==null&&retorno!==null?legado*retorno:null,ids:[],motivo:'Legado (CO₂, não WTW)'}:fatorTransporte(config)
  const valido=distancia!==null&&Number.isFinite(distancia)&&distancia>=0
  const massaValida=massa!==null&&Number.isFinite(massa)&&massa>=0
  const porViagem=config.modo==='rodoviario'&&config.energia==='diesel'&&config.veiculo==='santos'&&info.ef!==null&&config.cargaT!==null&&config.cargaT>0
  const viagens=porViagem&&massaValida?numeroViagens(massa!,config.cargaT!):null
  const massaEquivalente=viagens!==null?viagens*config.cargaT!:massa
  const kg=massaValida&&massa===0?0:massaValida&&valido&&info.ef!==null?massaEquivalente!*distancia!*info.ef:null
  return {kg,distancia,manual,info,modo:config.modo,viagens,unidade:config.modo==='legado'?'kgCO2' as const:'kgCO2e' as const}
}
