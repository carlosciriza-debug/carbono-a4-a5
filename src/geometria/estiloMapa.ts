import type {IdCategoria,Ponto} from '../compartilhado/terreno'
import {cadastrado} from '../dados/elegibilidade'
export const RAMPAS:Record<IdCategoria,string[]>={"concreto":["#292D31","#454A50","#62686E","#969BA0","#C8CBCD"],"aco":["#102F42","#1C4C69","#286B91","#72A5C2","#BCD5E3"],"madeira":["#4D2916","#784021","#A45C32","#C69273","#E4C7B5"],"agregados":["#59491C","#8C742F","#B99A42","#D1BC7F","#E8DDBB"],"geral":["#19392F","#285A4B","#397C68","#79AC9C","#BED9D1"],"residuos":["#402438","#603B55","#875477","#B58FA8","#DCC7D6"]}
export type ModoCor='material'|'distancia'|'massa'|'carbono'
export type FiltroVisual={materiais:string[];tipos:string[];estados:string[]}
export const FILTROS:FiltroVisual={materiais:Object.keys(RAMPAS),tipos:['fabrica','distribuidor','revenda','nao_classificado'],estados:['mapeado','cadastrado','proprio','inativo']}
export function estadoPonto(p:Ponto){return !p.ativo?'inativo':cadastrado(p)?'cadastrado':p.origem==='usuario'?'proprio':'mapeado'}
export function visivel(p:Ponto,f:FiltroVisual){return f.materiais.includes(p.categoria)&&f.tipos.includes(p.tipo??'nao_classificado')&&f.estados.includes(estadoPonto(p))}
export function intervalo(v:(number|null|undefined)[]):[number,number]|null{const a=v.filter((x):x is number=>typeof x==='number'&&Number.isFinite(x)&&x>=0);return a.length?[Math.min(...a),Math.max(...a)]:null}
export function corQuantitativa(id:IdCategoria,v:number|null|undefined,dom:[number,number]|null){if(v==null||!Number.isFinite(v)||v<0||!dom)return '#696969';const t=dom[0]===dom[1]?2:Math.max(0,Math.min(4,(v-dom[0])/(dom[1]-dom[0])*4));const i=Math.floor(t),a=RAMPAS[id][i],b=RAMPAS[id][Math.min(4,i+1)];return '#'+[1,3,5].map(j=>Math.round(parseInt(a.slice(j,j+2),16)*(1-t+i)+parseInt(b.slice(j,j+2),16)*(t-i)).toString(16).padStart(2,'0')).join('')}
export function alternarFiltro(f:FiltroVisual,g:keyof FiltroVisual,id:string,isolar=false):FiltroVisual{return {...f,[g]:isolar?(f[g].length===1&&f[g][0]===id?[...FILTROS[g]]:[id]):f[g].includes(id)?f[g].filter(x=>x!==id):[...f[g],id]}}
