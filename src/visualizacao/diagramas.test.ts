import {describe,it,expect} from 'vitest'
import {valor,largura,unidadeRotas,colunas,composicao} from './diagramas'
import type {DetalheMaterial} from '../compartilhado/terreno'
import type {RotaNoMapa} from '../geometria/Mapa'
describe('F9',()=>{it('separa unidades e mantém pendências',()=>{const d={massaT:5,kgCO2e:10,unidadeEmissao:'kgCO2'} as DetalheMaterial;expect(valor(d,'kgCO2e')).toBeNull();expect(valor(d,'kgCO2')).toBe(10);expect(valor(d,'massa')).toBe(5);expect(largura(5,10)).toBe(6)});it('bloqueia colunas mistas',()=>{const r=[{carbono:10,unidadeCarbono:'kgCO2'},{carbono:20,unidadeCarbono:'kgCO2e'}] as RotaNoMapa[];expect(unidadeRotas(r)).toBeNull();expect(colunas(r,[],1).features).toEqual([])})})

it('C12 proportional column heights and shared mass widths',()=>{const r=[{pontoId:'a',carbono:10,unidadeCarbono:'kgCO2e',cor:'#333333',nomePonto:'A'},{pontoId:'b',carbono:20,unidadeCarbono:'kgCO2e',cor:'#333333',nomePonto:'B'}] as RotaNoMapa[];const p=[{id:'a',coordenadas:[-43,-22]},{id:'b',coordenadas:[-43.1,-22]}] as import('../compartilhado/terreno').Ponto[];const f=colunas(r,p,1).features;expect(f[1].properties!.altura).toBe(2*f[0].properties!.altura);expect(largura(2,10)).toBe(2*largura(1,10))})
it('C12 missing mass is distinct from zero',()=>{const r={detalhamento:[{modulo:'A4',massaT:null},{modulo:'A4',massaT:0},{modulo:'A4',massaT:10}]} as import('../compartilhado/terreno').ResultadoSistema;const c=composicao(r,'massa','A4');expect(c.total).toBe(10);expect(c.pendentes).toBe(1)})
