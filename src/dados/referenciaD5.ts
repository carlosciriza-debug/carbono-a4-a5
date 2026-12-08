import dados from '../dados-fixos/d5-referencia.json'
import type {Position} from 'geojson'
import type {Rota} from '../compartilhado/terreno'
import {distanciaRetaKm} from './fornecedores'
export const REFERENCIAS=dados
export const chaveReferencia=(r:typeof dados[number])=>r.id+':'+r.produto
export function rotaReferencia(centro:Position,raio:number,produto:string|null,chave:string,tortuosidade:number|null):Rota|null{
 const r=dados.find(r=>chaveReferencia(r)===chave&&r.produto===produto)
 if(!r||!produto||produto.startsWith('rcc_')||tortuosidade===null||!Number.isFinite(tortuosidade)||tortuosidade<=0)return null
 const d=distanciaRetaKm(centro,r.coords)
 if(d>raio||(r.localNF&&distanciaRetaKm(centro,[-42.5317,-22.2819])>10))return null
 return {pontoId:'d5/'+chave,distanciaKm:d*tortuosidade,geometria:null,estimada:true}
}
