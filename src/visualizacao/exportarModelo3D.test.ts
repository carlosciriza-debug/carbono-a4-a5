import { describe, expect, it } from 'vitest'
import type { Feature, Polygon } from 'geojson'
import { calcularLote } from '../geometria/lote'
import { projecaoLocal } from './recorteTerreno'
import { montarExportacao } from './exportarTerreno'
import { montarModelo3D, triangular } from './exportarModelo3D'

describe('F16 C3 — OBJ',()=>{
  it('triangula polígono côncavo e preserva buracos',()=>{
    const a=triangular([[[0,0],[10,0],[10,10],[0,10]],[[2,2],[2,4],[4,4],[4,2]]])
    expect(a.area).toBeCloseTo(96)
    const b=triangular([[[0,0],[4,0],[4,2],[2,2],[2,4],[0,4]]])
    expect(b.area).toBeCloseTo(12)
  })
  it('exporta lote em metros e edifício fechado com altura e material',()=>{
    const centro=[-43.18,-22.9]
    const {geografica}=projecaoLocal(centro)
    const anel=([[0,0],[10,0],[10,10],[0,10],[0,0]] as [number,number][]).map(geografica)
    const feature:Feature<Polygon>={type:'Feature',geometry:{type:'Polygon',coordinates:[anel]},properties:{}}
    const lote=calcularLote(feature)
    const r=montarExportacao(lote,100,{edificios:[{...feature,properties:{altura_m:12,altura_tipo:'informada'}}],vias:[],avisos:[],dataOSM:null},[])
    const m=montarModelo3D(r,lote.centro,lote.areaM2)
    expect(m.areaLote).toBeCloseTo(100,3)
    expect(m.erro).toBeLessThan(1)
    expect(m.volumes).toBe(1)
    expect(m.faces).toBe(14)
    expect(m.arquivos['terreno.obj']).toContain('12.000000')
    expect(m.arquivos['terreno.obj']).toContain('usemtl ALTURA_INFORMADA')
    expect(m.arquivos['terreno.mtl']).toContain('newmtl ALTURA_PADRAO')
    expect(m.arquivos['LEIA-ME.txt']).toContain('Z cima')
  })
})
