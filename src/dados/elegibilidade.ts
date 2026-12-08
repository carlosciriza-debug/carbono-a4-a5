import type { Ponto } from '../compartilhado/terreno'
export const TIPOS=['fabrica','distribuidor','revenda','nao_classificado'] as const
export const PRODUTOS=['concreto_usinado','cimento','concreto_pre_moldado','aco_armadura','aco_estrutural','aco_ligacoes','madeira_serrada_estrutural','mlc','clt','areia','brita','cascalho','agregado_reciclado','material_geral','rcc_concreto','rcc_solo_limpo','rcc_metal','rcc_madeira_limpa','rcc_misto'] as const
export type Conferencia=NonNullable<Ponto['conferencia']>
export function registroValido(c:Ponto['conferencia']):boolean{
 return !!c&&typeof c==='object'&&c.revisao===true&&[c.por,c.data,c.produto,c.fonte1,c.fonte2].every(x=>typeof x==='string'&&x.trim()!=='')&&/^\d{4}-\d{2}-\d{2}$/.test(c.data)&&!Number.isNaN(Date.parse(c.data))&&PRODUTOS.some(p=>p===c.produto)&&c.fonte1.trim()!==c.fonte2.trim()
}
export function categoriaProduto(produto:string):Ponto['categoria']|null{
 if(produto.startsWith('rcc_'))return 'residuos'
 if(produto.startsWith('aco_'))return 'aco'
 if(produto.startsWith('concreto_')||produto==='cimento')return 'concreto'
 if(['madeira_serrada_estrutural','mlc','clt'].includes(produto))return 'madeira'
 if(['areia','brita','cascalho','agregado_reciclado'].includes(produto))return 'agregados'
 return produto==='material_geral'?'geral':null
}
export function conferenciaCompativel(p:Ponto,c:Ponto['conferencia']):boolean{return registroValido(c)&&!!c&&categoriaProduto(c.produto)===p.categoria&&(!c.produto.startsWith('rcc_')||!!c.licenca?.trim())}
export function cadastrado(p:Ponto){return p.situacao==='cadastrado'&&conferenciaCompativel(p,p.conferencia)}
export function apto(p:Ponto,produto:string){return p.ativo&&cadastrado(p)&&p.conferencia?.produto===produto&&(!produto.startsWith('rcc_')||typeof p.conferencia.licenca==='string'&&!!p.conferencia.licenca.trim())}
export function tipoOSM(tags:Record<string,string>|undefined):NonNullable<Ponto['tipo']>{return tags?.man_made==='works'?'fabrica':tags?.shop?'revenda':'nao_classificado'}
export function produtoMaterial(id:string):string|null{
 const m:Record<string,string>={'concreto':'concreto_usinado','concreto-lajes':'concreto_usinado','concreto-fundacao':'concreto_usinado','aco-armadura':'aco_armadura','armadura-fundacao':'aco_armadura','aco-estrutural':'aco_estrutural','aco-ligacoes':'aco_ligacoes','madeira-estrutural':'madeira_serrada_estrutural','madeira-cobertura':'madeira_serrada_estrutural'}
 return m[id]??null
}
export function produtoResiduo(id:string):string|null{const p=produtoMaterial(id);return p?.startsWith('concreto')?'rcc_concreto':p?.startsWith('aco')?'rcc_metal':p?.startsWith('madeira')?'rcc_madeira_limpa':null}
export function avisoOrigem(p:Ponto|undefined){return p&&p.tipo!=='fabrica'?'A4 parcial: trecho fábrica → fornecedor não comprovado/incluído.':null}
