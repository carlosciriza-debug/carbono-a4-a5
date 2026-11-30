import type { PontoComDistancia } from './fornecedores'
import type { DistanciaEstrada } from './rotas'
import type { Rota } from '../compartilhado/terreno'
import {apto} from './elegibilidade'
export function selecionarProduto(pontos:PontoComDistancia[],distancias:Map<string,DistanciaEstrada>,raio:number,produto:string|null,regra:'proximo'|'distante',tortuosidade:number|null):Rota|null{
 if(!produto)return null
 const candidatos=pontos.filter(p=>apto(p,produto)&&p.distanciaRetaKm<=raio)
 const rs=candidatos.flatMap(p=>{const d=distancias.get(p.id);if(d?.km===null)return [];const km=d?.km??(tortuosidade===null?null:p.distanciaRetaKm*tortuosidade);return km!==null&&Number.isFinite(km)&&km>=0?[{pontoId:p.id,distanciaKm:km,estimada:!d,geometria:null}]:[]})
 return rs.sort((a,b)=>(regra==='proximo'?a.distanciaKm-b.distanciaKm:b.distanciaKm-a.distanciaKm)||a.pontoId.localeCompare(b.pontoId))[0]??null
}
