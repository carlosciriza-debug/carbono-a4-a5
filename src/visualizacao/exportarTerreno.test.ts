/// <reference types="node" />
import { writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Feature, Polygon } from 'geojson'
import { calcularLote } from '../geometria/lote'
import { montarExportacao, CAMADAS } from './exportarTerreno'
import { alturaOSM, interpretarOSM } from './osmContexto'
import { projecaoLocal, recortarLinha } from './recorteTerreno'
import { crc32, criarZip } from './zipTerreno'

describe('F16 — exportação 2D', () => {
  const centro = [-43.18, -22.90]
  const proj = projecaoLocal(centro)
  const anel = [[-10,-10],[10,-10],[10,10],[-10,10],[-10,-10]].map(p => proj.geografica([p[0],p[1]]))
  const lote = calcularLote({type:'Feature', geometry:{type:'Polygon',coordinates:[anel]},properties:{}} as Feature<Polygon>)
  it('projeta em metros, norte +Y e preserva coordenadas', () => {
    const p = proj.projetar(proj.geografica([120, 90]))
    expect(p[0]).toBeCloseTo(120, 5); expect(p[1]).toBeCloseTo(90, 5)
    expect(proj.projetar(centro)).toEqual([0,0])
  })
  it('recorta segmento com os dois extremos fora e múltiplos trechos', () => {
    expect(recortarLinha([[-200,0],[200,0]],100)).toEqual([[[-100,0],[100,0]]])
    expect(recortarLinha([[-200,200],[200,200]],100)).toEqual([])
    expect(recortarLinha([[0,0],[200,0],[0,0]],100)).toHaveLength(2)
  })
  it('distingue altura informada, estimada e padrão', () => {
    expect(alturaOSM({height:'12 m'},3)).toEqual({altura_m:12,altura_tipo:'informada'})
    expect(alturaOSM({'building:levels':'4'},3)).toEqual({altura_m:12,altura_tipo:'estimada_pavimentos'})
    expect(alturaOSM({},3)).toEqual({altura_m:3,altura_tipo:'padrao'})
    expect(alturaOSM({},null).altura_m).toBeNull()
  })
  it('exporta quatro camadas, DXF métrico e área dentro de 1%', () => {
    const r = montarExportacao(lote,100,{edificios:[],vias:[],avisos:[],dataOSM:null},[])
    if (process.env.DXF_TEST_FILE) writeFileSync(process.env.DXF_TEST_FILE, r.arquivos['terreno.dxf'])
    expect(r.erroArea).toBeLessThan(1)
    expect(r.areaCAD).toBeCloseTo(400, 3)
    expect(r.arquivos['terreno.dxf']).toContain('$INSUNITS\r\n70\r\n6')
    for (const c of CAMADAS) expect(JSON.parse(r.arquivos[c+'.geojson']).type).toBe('FeatureCollection')
    expect(r.arquivos['LEIA-ME.txt']).toContain('OpenStreetMap')
  })
  it('deduplica membro de relação e mantém altura e vias', () => {
    const ps = anel.map(p => ({lon:p[0],lat:p[1]}))
    const r = interpretarOSM([
      {type:'way',id:1,tags:{building:'yes'},geometry:ps},
      {type:'relation',id:2,tags:{building:'yes',height:'15'},members:[{type:'way',ref:1,role:'outer',geometry:ps}]},
      {type:'way',id:3,tags:{highway:'residential'},geometry:ps.slice(0,2)},
    ], centro,null)
    expect(r.edificios).toHaveLength(1)
    expect(r.edificios[0].properties?.altura_m).toBe(15)
    expect(r.vias).toHaveLength(1)
  })
  it('ZIP tem CRC32 e diretório central corretos', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
    const z = criarZip({'LEIA-ME.txt':'Olá','LOTE.geojson':'{}'})
    const v = new DataView(z.buffer)
    expect(v.getUint32(0,true)).toBe(0x04034b50)
    expect(v.getUint32(z.length-22,true)).toBe(0x06054b50)
    expect(v.getUint16(z.length-12,true)).toBe(2)
    expect(v.getUint32(v.getUint32(z.length-6,true),true)).toBe(0x02014b50)
  })
})
