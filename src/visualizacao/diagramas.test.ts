import {describe,it,expect} from 'vitest'
import {valor,largura,unidadeRotas,colunas} from './diagramas'
import type {DetalheMaterial} from '../compartilhado/terreno'
import type {RotaNoMapa} from '../geometria/Mapa'
describe('F9',()=>{it('separa unidades e mantém pendências',()=>{const d={massaT:5,kgCO2e:10,unidadeEmissao:'kgCO2'} as DetalheMaterial;expect(valor(d,'kgCO2e')).toBeNull();expect(valor(d,'kgCO2')).toBe(10);expect(valor(d,'massa')).toBe(5);expect(largura(5,10)).toBe(6)});it('bloqueia colunas mistas',()=>{const r=[{carbono:10,unidadeCarbono:'kgCO2'},{carbono:20,unidadeCarbono:'kgCO2e'}] as RotaNoMapa[];expect(unidadeRotas(r)).toBeNull();expect(colunas(r,[],1).features).toEqual([])})})
