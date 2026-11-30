import dados from '../dados-fixos/tipologias.json'
import type { Edificio,IdSistema } from '../compartilhado/terreno'
import type { Fator } from '../compartilhado/fatores'
import type { Material,Sistema } from './calculo'
import { SISTEMAS } from './sistemas'
export type Caso={id:string;tipologia:NonNullable<Edificio['tipologia']>;sistema:IdSistema;nome:string;baseArea:string;materiais:{id:string;nome:string;registro:string;cond:string|null}[];pendencias:string;min?:number;max?:number;bloqueado?:boolean;referencia?:string}
export const CASOS=dados.casos as Caso[]
export const REGISTROS=dados.registros as unknown as Record<string,Fator & {status_evidencia:string;escopo?:string;denominador?:string}>
const pendente=(nota:string):Fator=>({valor:null,unidade:'kg/m²',fonte:'Pendente: '+nota,url:'',ano:null,verificado:false})
export function areaCompativel(e:Edificio,c:Caso):number|null{
 if(c.bloqueado||!e.aceitarQuantitativos||e.tipologia!==c.tipologia)return null
 if(c.min!==undefined&&(!Number.isInteger(e.pavimentosTotais)||e.pavimentosTotais!<c.min||e.pavimentosTotais!>c.max!))return null
 const a=c.baseArea==='area_construida'?e.areaConstruidaM2:c.baseArea==='area_estruturada_pavimentos_tipo'?e.areaPavimentosTipoM2:null
 return a!=null&&Number.isFinite(a)&&a>0&&a<=e.areaConstruidaM2?a:null
}
export function casoEscolhido(e:Edificio,id:IdSistema){return CASOS.find(c=>c.id===e.casosTipologia?.[id]&&c.tipologia===e.tipologia&&c.sistema===id)}
const categorias:Record<string,Material['categoria']>={'concreto':'concreto','concreto-lajes':'concreto','concreto-fundacao':'concreto','aco-armadura':'aco','armadura-fundacao':'aco','aco-estrutural':'aco','aco-ligacoes':'aco','madeira-estrutural':'madeira','madeira-cobertura':'madeira','osb':'madeira'}
const perdas=new Map(SISTEMAS.flatMap(s=>s.materiais).map(m=>[m.id,m]))
type QuantidadePropria=NonNullable<Edificio['quantidadesProprias']>[string]
export function errosQuantidadePropria(q:QuantidadePropria):string[]{
 const erros:string[]=[]
 if(!Number.isFinite(q.kg)||q.kg<0)erros.push('Informe uma massa finita maior ou igual a zero.')
 if(typeof q.fonte!=='string'||!q.fonte.trim())erros.push('Informe a origem do quantitativo.')
 if(typeof q.escopo!=='string'||!q.escopo.trim())erros.push('Informe o escopo do quantitativo.')
 return erros
}
export function sistemasTipologia(e:Edificio):Sistema[]{
 return SISTEMAS.map(s=>{
 const c=casoEscolhido(e,s.id),area=c?areaCompativel(e,c):null
 const materiais=new Map<string,Material>()
 const inserir=(id:string,nome:string,f:Fator)=>{const p=perdas.get(id);materiais.set(id,{id,nome,categoria:categorias[id]??'concreto',intensidade:f,perda:p?.perda??pendente('perda específica não documentada'),basePerda:p?.basePerda??'desconhecida',excedenteResiduo:p?.excedenteResiduo??false,areaReferenciaM2:area,origemQuantidade:f.fonte})}
 for(const m of s.materiais)inserir(m.id,m.nome,pendente('quantitativo compatível não selecionado'))
 if(c)for(const m of c.materiais){const f=REGISTROS[m.registro];const permitido=area!==null&&['REFERENCIA','CENARIO_CALCULADO'].includes(f.status_evidencia)&&(!m.cond||(m.cond==='radier'&&e.aceitarRadier)||(m.cond==='envoltoria'&&e.escopoTipologia!=='S1'&&e.escopoTipologia!==undefined));inserir(m.id,m.nome,permitido?f:{...f,valor:null,nota:'Bloqueado: área, altura, escopo ou premissa incompatível. '+f.nota})}
 for(const [key,q] of Object.entries(e.quantidadesProprias??{})){const [sid,id]=key.split(':');if(sid!==s.id||!Object.prototype.hasOwnProperty.call(categorias,id))continue
 if(!materiais.has(id))inserir(id,id,pendente('entrada própria'))
 const m=materiais.get(id)!;const erros=errosQuantidadePropria(q)
 if(erros.length){materiais.set(id,{...m,massaPropriaKg:undefined,intensidade:pendente('quantitativo próprio inválido: '+erros.join(' ')),origemQuantidade:'Usuário — pendente: '+erros.join(' '),perda:pendente('quantitativo próprio inválido'),basePerda:'desconhecida',excedenteResiduo:false,areaReferenciaM2:null});continue}
 materiais.set(id,{...m,massaPropriaKg:q.kg,origemQuantidade:'Usuário: '+q.fonte+' · '+q.escopo,intensidade:pendente('massa absoluta própria'),basePerda:q.base==='entregue'?'ja_incluida':'liquida',perda:{valor:q.perda,unidade:'fração',fonte:'Usuário: '+q.fonte,url:'',ano:null,verificado:false},excedenteResiduo:q.residuoConfirmado})
 }
 return {...s,materiais:[...materiais.values()],avisoInventario:'Quantitativo parcial — '+(c?.pendencias??'Selecione caso e área compatíveis.'),referenciaA1A3:c?.referencia&&area!==null?REGISTROS[c.referencia]:pendente('referência compatível indisponível'),areaReferenciaA1A3M2:area}
 })
}
export function massaPrevista(m:Material,_e:Edificio){return m.massaPropriaKg??(m.intensidade.valor!==null&&m.areaReferenciaM2!=null?m.intensidade.valor*m.areaReferenciaM2:null)}
