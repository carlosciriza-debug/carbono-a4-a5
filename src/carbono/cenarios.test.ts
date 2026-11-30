import {describe,it,expect} from 'vitest'
import {rotasCenario,escolherFator,cenariosProntos,faixaComparavel} from './cenarios'
import {PADRAO} from './transporte'
import type {PontoComDistancia} from '../dados/fornecedores'
import type {ConfigTransporte} from '../compartilhado/terreno'
const p=(id:string,d:number,ativo=true):PontoComDistancia=>({id,nome:id,categoria:'concreto',coordenadas:[0,0],origem:'osm',ativo,distanciaRetaKm:d})
const c:ConfigTransporte={...PADRAO,modo:'rodoviario',veiculo:'santos',cargaT:20,retorno:'0',aceitarCenario:true}
describe('F11',()=>{
 it('extremos ativos no raio, sem incluir desligado ou fora',()=>{const ps=[p('a',1),p('b',9),p('c',10,false),p('d',20)];expect(rotasCenario(ps,new Map(),10,'proximo',1.23).concreto?.pontoId).toBe('a');expect(rotasCenario(ps,new Map(),10,'distante',1.23).concreto?.pontoId).toBe('b')})
 it('sem rota confirmada exclui, estimativa marcada',()=>{const r=rotasCenario([p('a',1),p('b',9)],new Map([['a',{km:null}]]),10,'proximo',1.23);expect(r.concreto?.pontoId).toBe('b');expect(r.concreto?.estimada).toBe(true)})
 it('menor fator e retorno integral apenas com aceite',()=>{const v={...c,retorno:'100' as const};expect(escolherFator([v,c],'melhor')).toEqual(c);expect(escolherFator([c,v],'pior')).toEqual(v);expect(escolherFator([c],'pior')).toBeNull();expect(escolherFator([{...v,aceitarCenario:false}],'pior')).toBeNull()})
 it('alternativas ausentes pendentes, base intacta',()=>{const r=cenariosProntos(['x'],{x:c},{});expect(r[0].transportes.x).toEqual(c);expect(r[1].transportes.x.aceitarCenario).toBe(false);expect(r[2].regra).toBe('distante')})
 it('faixa só para mesmas parcelas calculadas',()=>{expect(faixaComparavel([2,1,3],true)).toEqual({min:1,max:3});expect(faixaComparavel([2,null,3],true)).toBeNull();expect(faixaComparavel([2,1,3],false)).toBeNull()})
})
