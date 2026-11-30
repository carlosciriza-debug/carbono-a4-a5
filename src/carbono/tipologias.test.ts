import {describe,it,expect} from 'vitest'
import {sistemasTipologia,massaPrevista,CASOS,REGISTROS} from './tipologias'
import {calcularSistema} from './calculo'
import {FATORES} from '../compartilhado/fatores'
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

describe('C5.5 — substituição inválida nunca recupera referência',()=>{
 const z:Edificio={...e,tipologia:'multifamiliar',pavimentosTotais:12,areaConstruidaM2:2000,areaPavimentosTipoM2:1000,casosTipologia:{concreto:'zenodo-9_19'}}
 const q={kg:800,fonte:'projeto',escopo:'S1 parcial',base:'liquida' as const,perda:.05,residuoConfirmado:true}
 const rota={pontoId:'teste',distanciaKm:10,geometria:null,estimada:false}
 const rotas={concreto:rota,aco:rota,residuos:rota}
 const withQ=(p:Partial<typeof q>):Edificio=>({...z,quantidadesProprias:{'concreto:concreto':{...q,...p}}})
 it.each([{kg:-100},{kg:NaN},{kg:Infinity},{fonte:''},{fonte:'   '},{escopo:''},{escopo:'   '}])('bloqueia entrada %j em massa e A4/A5',p=>{
  const ed=withQ(p),sys=sistemasTipologia(ed)[0],m=sys.materiais[0]
  expect(massaPrevista(m,ed)).toBeNull()
  expect(m.origemQuantidade).toContain('pendente')
  expect(massaPrevista(sys.materiais[1],ed)).toBeCloseTo(18329.7900791,5)
  const r=calcularSistema(sys,ed,rotas,FATORES)
  for(const d of r.detalhamento.filter(d=>d.material===m.nome)){expect(d.massaT).toBeNull();expect(d.kgCO2e).toBeNull()}
 })
 it('zero explícito válido e sem emissões',()=>{const ed=withQ({kg:0});const sys=sistemasTipologia(ed)[0];expect(massaPrevista(sys.materiais[0],ed)).toBe(0);const r=calcularSistema(sys,ed,rotas,FATORES);expect(r.detalhamento[0].kgCO2e).toBe(0);expect(r.detalhamento[1].kgCO2e).toBe(0)})
 it('restaura referência somente após desativar substituição',()=>{const ed=withQ({kg:-100});expect(massaPrevista(sistemasTipologia(ed)[0].materiais[0],ed)).toBeNull();const restored={...ed,quantidadesProprias:{}};expect(massaPrevista(sistemasTipologia(restored)[0].materiais[0],restored)).toBeCloseTo(466538.376283,5)})
 it('corrigir entrada recupera quantidade própria',()=>{const ed=withQ({kg:1000});const sys=sistemasTipologia(ed)[0];expect(massaPrevista(sys.materiais[0],ed)).toBe(1000);const r=calcularSistema(sys,ed,rotas,FATORES);expect(r.detalhamento[0].massaT).toBeCloseTo(1.05);expect(r.detalhamento[1].massaT).toBeCloseTo(.05)})
})
