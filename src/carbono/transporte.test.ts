import {describe,it,expect} from 'vitest'
import {PADRAO,fatorTransporte,calcularTransporte,multiplicadorRetorno,teto} from './transporte'
describe('F10',()=>{
 const c={...PADRAO,modo:'rodoviario' as const,aceitarCenario:true,cargaT:9.289}
 it('teto teórico e B15 por tkm',()=>{expect(teto('2c')).toBeCloseTo(9.289);expect(fatorTransporte(c).ef).toBeCloseTo(.0740729852,8)})
 it('trocar veículo altera fator',()=>{expect(fatorTransporte({...c,veiculo:'3c'}).ef).not.toBe(fatorTransporte(c).ef)})
 it('bloqueia carga desconhecida e retorno incompatível',()=>{expect(fatorTransporte({...c,cargaT:null}).ef).toBeNull();expect(fatorTransporte({...c,retorno:'33'}).ef).toBeNull()})
 it('eletricidade agregado',()=>{expect(fatorTransporte({...c,energia:'eletrico',veiculo:'edelivery'}).ef).toBeCloseTo(.01509502262,8)})
 it('retorno Santos',()=>{expect(multiplicadorRetorno(.33,2/3)).toBeCloseTo(1.22)})
 it('ferrovia e hidrovia usam distância manual',()=>{expect(fatorTransporte({...c,modo:'ferroviario'}).ef).toBeCloseTo(.01611686616,8);expect(fatorTransporte({...c,modo:'hidroviario'}).ef).toBeCloseTo(.009500996232,8);expect(calcularTransporte({...c,modo:'ferroviario',distanciaKm:100},10,null,null,null).kg).toBeCloseTo(16.11686616)})
 it('viagens inteiras Santos sem dupla contagem',()=>{const cfg={...c,veiculo:'santos',cargaT:10,retorno:'33' as const};const rota={pontoId:'x',distanciaKm:100,geometria:null,estimada:false};const r=calcularTransporte(cfg,21,rota,null,null);expect(r.viagens).toBe(3);expect(r.kg).toBeCloseTo(30*100*fatorTransporte(cfg).ef!,8)})
 it('restrição volumétrica e zero físico',()=>{expect(fatorTransporte({...c,volumeUtilM3:2,densidadeCargaTM3:2}).ef).toBeNull();expect(calcularTransporte(c,0,null,null,null).kg).toBe(0)})
 it('sem fonte e sem aceite',()=>{expect(fatorTransporte({...c,energia:'gnv'}).ef).toBeNull();expect(fatorTransporte({...c,aceitarCenario:false}).ef).toBeNull()})
})
