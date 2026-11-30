// Cálculo de A4 e A5 (SPEC, seção 8). Funções puras, sem rede, para serem testáveis.

import type { Fator } from '../compartilhado/fatores'
import type { DetalheMaterial, Edificio, IdCategoria, IdSistema, ResultadoSistema, Rota } from '../compartilhado/terreno'

import { avisoOrigem,produtoMaterial,produtoResiduo } from '../dados/elegibilidade'
import type { Ponto } from '../compartilhado/terreno'
import { calcularTransporte } from './transporte'
import type { Transportes } from '../compartilhado/terreno'

export type Material = {
  id: string
  nome: string
  categoria: Extract<IdCategoria, 'concreto' | 'aco' | 'madeira' | 'agregados'>
  intensidade: Fator // kg por m² de área construída
  perda: Fator // fração
  basePerda?: 'liquida' | 'entregue' | 'ja_incluida' | 'desconhecida'
  excedenteResiduo?: boolean
  massaPropriaKg?: number
  areaReferenciaM2?: number | null
  origemQuantidade?: string
}

export type Sistema = {
  id: IdSistema
  nome: string
  materiais: Material[]
  areaReferenciaA1A3M2?: number | null
  avisoInventario?: string
  referenciaA1A3: Fator // kgCO2e por m²
}

export type FatoresCalculo = {
  caminhao: Fator
  retornoVazio: Fator
  escavacao: Fator
  densidadeSolo: Fator
}

type Rotas = Partial<Record<IdCategoria, Rota>>

// Categorias que podem usar a de "material de construção em geral" como reserva (SPEC, seção 6).
const ACEITAM_RESERVA = new Set<IdCategoria>(['concreto', 'aco', 'madeira'])

export function rotaDoMaterial(categoria: IdCategoria, rotas: Rotas): { rota: Rota; substituicao: boolean } | null {
  const propria = rotas[categoria]
  if (propria) return { rota: propria, substituicao: false }
  if (ACEITAM_RESERVA.has(categoria) && rotas.geral) return { rota: rotas.geral, substituicao: true }
  return null
}

/** massa (t) = área (m²) × intensidade (kg/m²) ÷ 1000 */
export function massaMaterialT(areaM2: number, intensidadeKgM2: number): number {
  return (areaM2 * intensidadeKgM2) / 1000
}

/** kgCO2e = massa (t) × distância (km) × fator do caminhão × fator de retorno vazio */
export function emissaoTransporte(massaT: number, distanciaKm: number, caminhao: number, retornoVazio: number): number {
  return massaT * distanciaKm * caminhao * retornoVazio
}

function soma(valores: (number | null)[]): number | null {
  const calculados = valores.filter((v): v is number => v !== null)
  return calculados.length === 0 ? null : calculados.reduce((a, b) => a + b, 0)
}

export function balancoMassas(massa:number|null, perda:number|null, base:Material['basePerda']='liquida', excedenteResiduo=true){
  if(massa===null||!Number.isFinite(massa)||massa<0)return {liquida:null,entregue:null,residuo:null}
  if(base==='ja_incluida')return {liquida:null,entregue:massa,residuo:null}
  if(massa===0)return {liquida:0,entregue:0,residuo:0}
  if(base==='desconhecida'||perda===null||!Number.isFinite(perda)||perda<0||perda>=1)return {liquida:massa,entregue:null,residuo:null}
  const entregue=base==='entregue'?massa/(1-perda):massa*(1+perda)
  return {liquida:massa,entregue,residuo:excedenteResiduo?entregue-massa:null}
}

export function calcularSistema(
  sistema: Sistema,
  edificio: Edificio,
  rotas: Rotas,
  fatores: FatoresCalculo,
  transportes: Transportes = {},
  selecao?: {rota:(produto:string|null)=>Rota|null; pontos:Ponto[]},
): ResultadoSistema {
  const detalhamento: DetalheMaterial[] = []
  const pendencias: string[] = []
  const avisos: string[] = []
  const area = edificio.areaConstruidaM2
  if(sistema.avisoInventario)pendencias.push(sistema.avisoInventario)

  const caminhao = fatores.caminhao.valor
  const retorno = fatores.retornoVazio.valor
  const transporteDefinido = caminhao !== null && retorno !== null
  if (!transporteDefinido) {
    pendencias.push('Fator do caminhão ou de retorno vazio sem fonte: A4 e o transporte do A5 ficam pendentes.')
  }

  const destino = selecao ? selecao.rota('rcc_solo_limpo') : rotas.residuos ?? null
  if (!destino) pendencias.push('Nenhum destino de resíduos ativo: o transporte do A5 fica pendente.')
  else if (destino.estimada) avisos.push('Distância até o destino de resíduos estimada (linha reta × tortuosidade).')

  // ---------- A4 e resíduos do A5, material por material ----------
  for (const m of sistema.materiais) {
    const intensidade = m.intensidade.valor
    const areaMaterial=m.areaReferenciaM2===undefined?area:m.areaReferenciaM2
    const massa = m.massaPropriaKg!==undefined?m.massaPropriaKg/1000:intensidade===null||areaMaterial===null?null:massaMaterialT(areaMaterial,intensidade)
    if (massa === null) pendencias.push(`${m.nome}: massa por m² sem fonte.`)

    const balanco=balancoMassas(massa,m.perda.valor,m.basePerda,m.excedenteResiduo??true)
    if(balanco.entregue===null&&massa!==null)pendencias.push(m.nome+': massa entregue pendente; base de perda desconhecida.')
    // A4 inclui toda a entrega; A5 só transporte do resíduo ao destino.
    const selecionada=selecao?.rota(produtoMaterial(m.id))
    const origem = selecao ? (selecionada?{rota:selecionada,substituicao:false}:null) : rotaDoMaterial(m.categoria, rotas)
    const aviso=selecao&&origem?avisoOrigem(selecao.pontos.find(p=>p.id===origem.rota.pontoId)):null
    if(aviso)avisos.push(m.nome+': '+aviso)
    if(origem?.rota.pontoId.startsWith('d5/'))avisos.push(m.nome+': cenário ilustrativo — fornecedor não verificado; distância proxy estimada; trecho anterior não comprovado.')
    const a4t = calcularTransporte(transportes[m.id], balanco.entregue, origem?.rota ?? null, caminhao, retorno)
    if(selecao&&!origem&&balanco.entregue!==0)a4t.kg=null
    if (a4t.kg === null && massa !== null) pendencias.push(m.nome + ': transporte A4 pendente — ' + a4t.info.motivo)
    if (a4t.modo !== 'legado') avisos.push(m.nome + ': ' + a4t.info.motivo)
    if (!origem && !a4t.manual) pendencias.push(`${m.nome}: nenhum fornecedor ativo no raio.`)
    else if (origem && !a4t.manual && massa !== null) {
      // Só avisa sobre o que de fato entrou na soma.
      if (origem.substituicao) avisos.push(`${m.nome}: usado o fornecedor geral mais próximo, por falta de um específico.`)
      if (origem.rota.estimada) avisos.push(`${m.nome}: distância estimada (linha reta × tortuosidade).`)
    }
    detalhamento.push({
      modulo: 'A4',
      material: m.nome,
      categoria: m.categoria,
      massaT: balanco.entregue, massaLiquidaT:balanco.liquida,massaEntregueT:balanco.entregue,massaResiduoT:balanco.residuo,
      pontoId: a4t.manual ? null : origem?.rota.pontoId ?? null,
      distanciaKm: a4t.distancia,
      estimada: !a4t.manual && (origem?.rota.estimada ?? false),
      substituicao: !a4t.manual && (origem?.substituicao ?? false),
      distanciaInformada: a4t.manual, transporte: a4t.modo,
      kgCO2e: a4t.kg, unidadeEmissao:a4t.unidade, viagens:a4t.viagens,
    })

    // A5 resíduos
    const perda = m.perda.valor
    if (perda === null) pendencias.push(`${m.nome}: percentual de perda sem fonte.`)
    const massaResiduo = balanco.residuo
    if(massa!==null&&massaResiduo===null)pendencias.push(m.nome+': resíduo efetivo pendente.')
    const destinoMaterial=selecao?selecao.rota(produtoResiduo(m.id)):destino
    const a5t = calcularTransporte(transportes['residuo:'+m.id], massaResiduo, destinoMaterial, caminhao, retorno)
    if(selecao&&!destinoMaterial&&massaResiduo!==0)a5t.kg=null
    if(a5t.kg===null && massaResiduo!==null) pendencias.push(m.nome + ': transporte A5 pendente — ' + a5t.info.motivo)
    if(a5t.modo!=='legado') avisos.push('Resíduo '+m.nome+': '+a5t.info.motivo)
    detalhamento.push({
      modulo: 'A5 resíduos',
      material: m.nome,
      categoria: 'residuos',
      massaT: massaResiduo,
      pontoId: a5t.manual ? null : destinoMaterial?.pontoId ?? null,
      distanciaKm: a5t.distancia,
      estimada: !a5t.manual && (destinoMaterial?.estimada ?? false),
      substituicao: false, distanciaInformada: a5t.manual, transporte: a5t.modo,
      kgCO2e: a5t.kg, unidadeEmissao:a5t.unidade, viagens:a5t.viagens,
    })
  }

  // ---------- A5 movimento de terra ----------
  const volume = edificio.volumeTerraM3
  let a5Terra: number | null = 0
  if (volume > 0) {
    const escavacao = fatores.escavacao.valor
    const densidade = fatores.densidadeSolo.valor
    if (escavacao === null) pendencias.push('Movimento de terra: fator de escavação sem fonte.')
    if (densidade === null) pendencias.push('Movimento de terra: densidade do solo sem fonte.')
    const parcelaEscavacao = escavacao === null ? null : volume * escavacao
    const massaSolo = densidade === null ? null : volume * densidade
    const terraT = calcularTransporte(transportes.solo, massaSolo, destino, caminhao, retorno)
    if(selecao&&!destino&&massaSolo!==0)terraT.kg=null
    const parcelaTransporte = terraT.kg
    if(terraT.modo!=='legado') avisos.push('Solo: '+terraT.info.motivo)
    a5Terra = parcelaEscavacao !== null && parcelaTransporte !== null && terraT.unidade==='kgCO2e' ? parcelaEscavacao + parcelaTransporte : null
    if (a5Terra === null) pendencias.push('Movimento de terra: parcela pendente.')
    detalhamento.push({
      modulo: 'A5 terra',
      material: 'Solo escavado',
      categoria: 'residuos',
      massaT: massaSolo,
      pontoId: terraT.manual ? null : destino?.pontoId ?? null,
      distanciaKm: terraT.distancia,
      estimada: !terraT.manual && (destino?.estimada ?? false),
      substituicao: false, distanciaInformada: terraT.manual, transporte: terraT.modo,
      kgCO2e: parcelaTransporte, unidadeEmissao:terraT.unidade, viagens:terraT.viagens,
    })
    detalhamento.push({modulo:'A5 escavação',material:'Operação de escavadeira (cenário)',categoria:'residuos',massaT:null,pontoId:null,distanciaKm:null,estimada:false,substituicao:false,kgCO2e:parcelaEscavacao,unidadeEmissao:'kgCO2e'})
  }

  // Nunca somar CO2 histórico e CO2e WTW. Campos históricos agora só CO2e.
  const subtotal=(modulo:'A4'|'A5',unidade:'kgCO2'|'kgCO2e')=>soma(detalhamento.filter(d=>(modulo==='A4'?d.modulo==='A4':d.modulo!=='A4')&&d.unidadeEmissao===unidade).map(d=>d.kgCO2e))
  const subtotais=(['A4','A5'] as const).flatMap(modulo=>(['kgCO2','kgCO2e'] as const).map(unidade=>({modulo,unidade,valor:subtotal(modulo,unidade)})))
  const a4=subtotal('A4','kgCO2e')
  const a5Residuos=soma(detalhamento.filter(d=>d.modulo==='A5 resíduos'&&d.unidadeEmissao==='kgCO2e').map(d=>d.kgCO2e))
  const a5=subtotal('A5','kgCO2e')
  const refArea=sistema.areaReferenciaA1A3M2===undefined?area:sistema.areaReferenciaA1A3M2
  const referencia = refArea===null?null:sistema.referenciaA1A3.valor

  return {
    subtotais,
    referenciaA1A3KgCO2: sistema.referenciaA1A3.unidade.includes('CO2/')&&referencia!==null?referencia*refArea!:null,
    a4KgCO2e: a4,
    a5KgCO2e: a5,
    a5ResiduosKgCO2e: a5Residuos,
    a5TerraKgCO2e: a5Terra,
    referenciaA1A3KgCO2e: referencia === null || sistema.referenciaA1A3.unidade.includes('CO2/') ? null : referencia * refArea!,
    detalhamento,
    pendencias: [...new Set(pendencias)],
    avisos: [...new Set(avisos)],
  }
}

/** Fatores em uso que ainda não foram conferidos por alguém do grupo. */
export function fatoresNaoVerificados(fatores: Record<string, Fator>, sistemas: Sistema[]): string[] {
  const lista: string[] = []
  for (const [nome, f] of Object.entries(fatores)) if (f.valor !== null && !f.verificado) lista.push(nome)
  for (const s of sistemas) {
    if (s.referenciaA1A3.valor !== null && !s.referenciaA1A3.verificado) lista.push(`${s.nome}: referência A1–A3`)
    for (const m of s.materiais) {
      if (m.intensidade.valor !== null && !m.intensidade.verificado) lista.push(`${s.nome}: ${m.nome} (kg/m²)`)
      if (m.perda.valor !== null && !m.perda.verificado) lista.push(`${s.nome}: ${m.nome} (perda)`)
    }
  }
  return lista
}
