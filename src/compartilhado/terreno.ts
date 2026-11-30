// Formato comum do "terreno" (SPEC, seção 5.1). Os três módulos —
// geometria, dados e carbono — só conversam entre si por este objeto.

import type { Feature, LineString, Polygon, Position } from 'geojson'

export type IdCategoria = 'concreto' | 'aco' | 'madeira' | 'agregados' | 'geral' | 'residuos'
export type IdSistema = 'concreto' | 'aco' | 'madeira'

export type Lote = {
  poligono: Feature<Polygon>
  areaM2: number
  centro: Position // [longitude, latitude]
}

export type ModoTransporte = 'legado' | 'rodoviario' | 'ferroviario' | 'hidroviario' | 'cabotagem'
export type ConfigTransporte = {
  modo: ModoTransporte
  veiculo: string
  energia: 'diesel' | 'eletrico' | 'gnv' | 'biometano'
  cargaT: number | null
  volumeUtilM3?: number | null
  densidadeCargaTM3?: number | null
  distanciaKm: number | null
  grupo: 'cg' | 'gsna' | 'gsa' | 'gl'
  restricao: 'baixa' | 'media' | 'alta'
  retorno: 'agregado' | '0' | '33' | '100'
  aceitarCenario: boolean
}
export type Transportes = Record<string, ConfigTransporte>

export type Edificio = {
  areaConstruidaM2: number
  volumeTerraM3: number
  tipologia?: 'casa_terrea' | 'sobrado' | 'multifamiliar'
  quantitativos?: Record<string, number>
  pavimentosTotais?: number | null
  areaPavimentosTipoM2?: number | null
  casosTipologia?: Partial<Record<IdSistema,string>>
  aceitarQuantitativos?: boolean
  escopoTipologia?: 'S1' | 'S2' | 'S3'
  aceitarRadier?: boolean
  quantidadesProprias?: Record<string,{kg:number;fonte:string;escopo:string;base:'liquida'|'entregue';perda:number|null;residuoConfirmado:boolean}>
}

export type Ponto = {
  id: string // "node/123" para o OpenStreetMap; "usuario/…" para fornecedor próprio
  nome: string | null
  categoria: IdCategoria
  coordenadas: Position // [longitude, latitude]
  tipo?: 'fabrica' | 'distribuidor' | 'revenda' | 'nao_classificado'
  situacao?: 'mapeado' | 'cadastrado'
  conferencia?: { por:string; data:string; produto:string; fonte1:string; fonte2:string; licenca?:string; revisao:boolean }
  origem: 'osm' | 'usuario'
  ativo: boolean
}

export type Rota = {
  pontoId: string
  distanciaKm: number
  geometria: Feature<LineString> | null
  estimada: boolean
}

export type DetalheMaterial = {
  modulo: 'A4' | 'A5 resíduos' | 'A5 terra' | 'A5 escavação'
  material: string
  categoria: IdCategoria // cor da barra: categoria do material (A4) ou destino de resíduos (A5)
  massaT: number | null
  massaLiquidaT?: number | null
  massaEntregueT?: number | null
  massaResiduoT?: number | null
  pontoId: string | null
  distanciaKm: number | null
  estimada: boolean
  substituicao: boolean // usou a categoria geral no lugar da específica
  transporte?: string
  viagens?: number | null
  unidadeEmissao?: 'kgCO2' | 'kgCO2e' | 'mista'
  distanciaInformada?: boolean
  kgCO2e: number | null // null: pendente
}

export type ResultadoSistema = {
  indicadores?: ReturnType<typeof import('../carbono/indicadores').indicadoresSistema>
  subtotais?: { modulo: 'A4' | 'A5'; unidade: 'kgCO2' | 'kgCO2e'; valor: number | null }[]
  referenciaA1A3KgCO2?: number | null
  a4KgCO2e: number | null // soma das parcelas calculadas; null se nenhuma pôde ser calculada
  a5KgCO2e: number | null
  a5ResiduosKgCO2e: number | null
  a5TerraKgCO2e: number | null
  referenciaA1A3KgCO2e: number | null
  detalhamento: DetalheMaterial[]
  pendencias: string[] // o que não entrou na soma, e por quê
  avisos: string[] // o que entrou, mas com ressalva (estimado, substituição)
}

export type Terreno = {
  lote: Lote | null
  edificio: Edificio
  pontos: Ponto[]
  rotas: Partial<Record<IdCategoria, Rota>>
  transporte?: Transportes
  cenarios?: Record<string, Transportes>
  resultados: Partial<Record<IdSistema, ResultadoSistema>>
}
