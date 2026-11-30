import {describe,it,expect} from 'vitest'
import {apto,cadastrado,tipoOSM,produtoMaterial,produtoResiduo} from './elegibilidade'
import {selecionarProduto} from './selecionarProduto'
import type {PontoComDistancia} from './fornecedores'
const p:PontoComDistancia={id:'x',nome:'X',categoria:'aco',coordenadas:[0,0],origem:'usuario',ativo:true,distanciaRetaKm:5,situacao:'cadastrado',conferencia:{por:'Teste',data:'2026-11-30',produto:'aco_armadura',fonte1:'a',fonte2:'b',revisao:true}}
describe('F13',()=>{
it('não promove OSM sem conferência',()=>expect(cadastrado({...p,conferencia:undefined})).toBe(false))
it('produto específico e estado ativo',()=>{expect(apto(p,'aco_armadura')).toBe(true);expect(apto(p,'aco_estrutural')).toBe(false);expect(apto({...p,ativo:false},'aco_armadura')).toBe(false)})
it('RCC sem licença bloqueado',()=>expect(apto({...p,conferencia:{...p.conferencia!,produto:'rcc_metal'}},'rcc_metal')).toBe(false))
it('compatibilidade antes da distância',()=>expect(selecionarProduto([{...p,id:'errado',distanciaRetaKm:1,conferencia:{...p.conferencia!,produto:'aco_estrutural'}},p],new Map(),50,'aco_armadura','proximo',1.23)?.pontoId).toBe('x'))
it('ausência e produto desconhecido ficam pendentes',()=>{expect(selecionarProduto([p],new Map(),1,'aco_armadura','proximo',1.23)).toBeNull();expect(produtoMaterial('osb')).toBeNull();expect(produtoResiduo('aco-armadura')).toBe('rcc_metal')})
it('tags OSM não conferem fornecedor',()=>{expect(tipoOSM({man_made:'works'})).toBe('fabrica');expect(tipoOSM({shop:'hardware'})).toBe('revenda')})
})
