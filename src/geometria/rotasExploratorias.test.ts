import {describe,it,expect} from 'vitest'
import {completarRotas} from './rotasExploratorias'
import type {Lote,Ponto} from '../compartilhado/terreno'
const lote={centro:[-43,-22]} as Lote
const p:Ponto={id:'osm/1',nome:'Fornecedor',categoria:'concreto',coordenadas:[-43.1,-22],ativo:true,origem:'osm'}
const r={pontoId:p.id,distanciaKm:12,geometria:null,estimada:false}
describe('regressão mapa',()=>{it('desenha rota sem fornecedor cadastrado ou emissões calculadas',()=>{const a=completarRotas(lote,[p],{concreto:r},[]);expect(a).toHaveLength(1);expect(a[0]).toMatchObject({carbono:null,massaT:null,esquematica:true,distanciaKm:12});expect(a[0].peso).toContain('exploratória')});it('não desenha ponto inativo',()=>expect(completarRotas(lote,[{...p,ativo:false}],{concreto:r},[])).toEqual([]));it('não duplica rota calculada',()=>{const a=completarRotas(lote,[p],{concreto:r},[]);expect(completarRotas(lote,[p],{concreto:r},a)).toEqual(a)})})
