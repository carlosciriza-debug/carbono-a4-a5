import {describe,it,expect} from 'vitest'
import {sistemasTipologia,massaPrevista,CASOS,REGISTROS} from './tipologias'
import type {Edificio} from '../compartilhado/terreno'
const e:Edificio={areaConstruidaM2:120,volumeTerraM3:0,tipologia:'casa_terrea',casosTipologia:{concreto:'medeiros'},aceitarQuantitativos:true}
describe('F14',()=>{
 it('Medeiros 120 m², sem dupla contagem',()=>{const s=sistemasTipologia(e)[0];expect(massaPrevista(s.materiais[0],e)).toBe(43920);expect(massaPrevista(s.materiais[1],e)).toBeCloseTo(993.79655,4);expect(s.avisoInventario).toContain('parcial')})
 it('sem aceite e área incompatível pendentes',()=>{expect(massaPrevista(sistemasTipologia({...e,aceitarQuantitativos:false})[0].materiais[0],e)).toBeNull();const z:Edificio={...e,tipologia:'multifamiliar',pavimentosTotais:15,casosTipologia:{concreto:'zenodo-9_19'},areaConstruidaM2:3000};expect(massaPrevista(sistemasTipologia(z)[0].materiais[0],z)).toBeNull()})
 it('Zenodo área estruturada 1000 e altura compatível',()=>{const z:Edificio={...e,tipologia:'multifamiliar',pavimentosTotais:15,casosTipologia:{concreto:'zenodo-9_19'},areaConstruidaM2:3000,areaPavimentosTipoM2:1000};const s=sistemasTipologia(z)[0];expect(massaPrevista(s.materiais[0],z)).toBeCloseTo(466538.376283,5);expect(massaPrevista(s.materiais[1],z)).toBeCloseTo(18329.7900791,5);expect(massaPrevista(sistemasTipologia({...z,pavimentosTotais:40})[0].materiais[0],z)).toBeNull()})
 it('quantitativo próprio substitui, não soma',()=>{const z:Edificio={...e,quantidadesProprias:{'concreto:aco-armadura':{kg:800,fonte:'projeto',escopo:'S1 parcial',base:'liquida',perda:.01,residuoConfirmado:true}}};expect(massaPrevista(sistemasTipologia(z)[0].materiais[1],z)).toBe(800)})
 it('nove combinações, nenhuma fonte verificada',()=>{expect(new Set(CASOS.map(c=>c.tipologia+':'+c.sistema)).size).toBe(9);expect(Object.values(REGISTROS).every(f=>!f.verificado)).toBe(true)})
 it('bloqueia Monich, Barbosa, Paludo e escritório histórico',()=>{const s=sistemasTipologia({...e,tipologia:'casa_terrea',casosTipologia:{madeira:'monich'}})[2];expect(s.materiais.every(m=>m.intensidade.valor===null)).toBe(true);expect(sistemasTipologia(e)[1].materiais.every(m=>m.intensidade.valor===null)).toBe(true)})
})
