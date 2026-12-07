import {describe,it,expect} from 'vitest'
import {apto} from './elegibilidade'
import {selecionarProduto} from './selecionarProduto'
import {aplicarClassificacao,editarFornecedor,removerFornecedor,exportarPreferencias,importarPreferencias,salvarPreferencias,carregarPreferencias,type Preferencias} from './preferencias'
import {normalizarBase,type PontoComDistancia} from './fornecedores'
import {avisoDistancia} from './auditoriaRotas'
const a:PontoComDistancia={id:'usuario/teste',nome:'Fixture sintética',categoria:'aco',origem:'usuario',ativo:true,coordenadas:[-43,-22],distanciaRetaKm:5}
const c={por:'TESTE — não real',data:'2026-12-07',produto:'aco_armadura',fonte1:'fixture A',fonte2:'fixture B',revisao:true}
const pref:Preferencias={desligados:[],proprios:[a],classificacoes:{[a.id]:{tipo:'fabrica',situacao:'cadastrado',conferencia:c}}}
describe('C7 evidência sintética — não é fornecedor verificado real',()=>{
 it('persiste conferência e seleciona produto exato após recarga e exportação',()=>{const m=new Map<string,string>();const storage={getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},removeItem:(k:string)=>{m.delete(k)},clear:()=>m.clear(),key:(i:number)=>[...m.keys()][i]??null,get length(){return m.size}} satisfies Storage;expect(salvarPreferencias(pref,storage)).toBe(true);const p=importarPreferencias(exportarPreferencias(carregarPreferencias(storage)),{desligados:[],proprios:[]});const q=aplicarClassificacao(a,p) as PontoComDistancia;expect(selecionarProduto([q],new Map([[q.id,{km:8}]]),50,'aco_armadura','proximo',1.23)?.distanciaKm).toBe(8);expect(apto(q,'aco_estrutural')).toBe(false)})
 it('invalida ao editar e conserva outras conferências ao remover',()=>{const p=editarFornecedor(pref,a.id,'Nome alterado','aco');expect(apto(aplicarClassificacao(p.proprios[0],p),'aco_armadura')).toBe(false);expect(removerFornecedor(pref,a.id).classificacoes?.[a.id]).toBeUndefined()})
 it('RCC exige categoria e licença',()=>{const q={...a,categoria:'residuos' as const,situacao:'cadastrado' as const,conferencia:{...c,produto:'rcc_metal',licenca:'fixture licença'}};expect(apto(q,'rcc_metal')).toBe(true);expect(apto({...q,conferencia:{...q.conferencia,licenca:''}},'rcc_metal')).toBe(false);expect(apto({...q,categoria:'aco'},'rcc_metal')).toBe(false)})
 it('conflito OSM não duplica nem presume produto',()=>{const p={id:'node/1',nome:'Ambíguo',categoria:'aco' as const,lon:0,lat:0};expect(normalizarBase([p,{...p,categoria:'residuos'}])).toMatchObject([{id:p.id,categoria:'geral'}])})
 it('desvios são alertas, não alterações',()=>{expect(avisoDistancia(2,20,false)).toContain('Desvio');expect(avisoDistancia(10,11,false)).toBeNull();expect(avisoDistancia(2,20,true)).toBeNull()})
})
