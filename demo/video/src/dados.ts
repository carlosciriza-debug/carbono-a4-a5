// Tempos e valores lidos da tela nas gravações (demo/data/marcas*.json). Nenhum número é digitado à mão.
import cenario from './marcas-cenario.json'
import exportar from './marcas-exportar.json'
import principal from './marcas.json'

export const FPS = 30
export const M = principal.marcas as unknown as Record<string, number>
export const ME = exportar.marcas as unknown as Record<string, number>
export const MC = cenario.marcas as unknown as Record<string, number>

type LinhaRota = { categoria: string; linha: string }
function km(caso: 'rio' | 'friburgo', categoria: string): number {
  const rotas = (principal.marcas as unknown as Record<string, LinhaRota[]>)[`${caso}-rotas`]
  const linha = rotas.find((r) => r.categoria === categoria)!.linha
  const valor = linha.match(/([\d.,]+) km/)![1]
  return Math.round(Number(valor.replace('.', '').replace(',', '.')))
}

export const MATERIAIS = [
  { id: 'concreto', nome: 'Concreto e cimento', categoria: 'Concreto e cimento', cor: '#62686E' },
  { id: 'aco', nome: 'Aço', categoria: 'Aço', cor: '#286B91' },
  { id: 'madeira', nome: 'Madeira', categoria: 'Madeira', cor: '#A45C32' },
] as const

export const KM = {
  rio: MATERIAIS.map((m) => km('rio', m.categoria)),
  friburgo: MATERIAIS.map((m) => km('friburgo', m.categoria)),
}

// Cenário ilustrativo: a linha do detalhamento como a ferramenta mostrou.
const linhaCenario = ((cenario.marcas as unknown as Record<string, string[]>)['cenario-valores-Resultados'] ?? []).find((l) => l.includes('Gerdau')) ?? ''
export const CENARIO_KM = linhaCenario.match(/≈ ([\d.,]+) km/)?.[1] ?? null
export const CENARIO_CARBONO = /pendent/.test(linhaCenario) ? 'pendente' : null

// Cenas (DEMO_VIDEO_R04, seção 4). As durações seguem o áudio na etapa 4; por ora, os limites da tabela.
export const CENAS = [
  { id: '1-abertura', s: 30 },
  { id: '2a-rio', s: 30 },
  { id: '2b-friburgo', s: 25 },
  { id: '2c-arquiteto', s: 15 },
  { id: '3-vibe-coding', s: 40 },
  { id: '4-fechamento', s: 30 },
  { id: '5-creditos', s: 5 },
  { id: '6-slide-final', s: 5 },
] as const

export const NARRACAO: Record<string, string[]> = {
  '1-abertura': [
    'Quem projeta um edifício costuma escolher o terreno sem saber de onde vêm os materiais,',
    'nem quanto carbono o transporte deles emite.',
    'Na disciplina de Laboratório Avançado de Inteligência Artificial da FAU UFRJ, em 2026.2,',
    'desenvolvemos o CarbonRoute para ajudar arquitetos a enxergar essa distância ainda no estudo preliminar.',
    'Vamos mostrar como ele funciona com o mesmo edifício em dois terrenos.',
  ],
  '2a-rio': [
    'Neste exemplo, queremos saber se o lugar muda a pegada de um edifício de mil metros quadrados.',
    'Começamos buscando o endereço no Centro do Rio e desenhando o lote.',
    'A ferramenta localiza os fornecedores mapeados e traça a rota por estrada de cada material.',
    `Observem: o cimento vem de ${KM.rio[0]} quilômetros.`,
  ],
  '2b-friburgo': ['Agora, o mesmo edifício em Nova Friburgo.', `A mesma fábrica fica a ${KM.friburgo[0]} quilômetros: a estrada quase dobra.`],
  '2c-arquiteto': ['Com isso, o arquiteto compara terrenos e sistemas construtivos antes de decidir,', 'vê o entorno em 3D e exporta o terreno para o projeto.'],
  '3-vibe-coding': [
    'Desenvolvemos a ferramenta com vibe coding: descrevemos em linguagem natural o que ela deveria fazer',
    'e usamos a IA para gerar e modificar o código.',
    'No primeiro teste, percebemos que o mapa era plano e não mostrava o entorno do lote.',
    'Pedimos à IA a visualização em 3D e a exportação do terreno com contexto, e repetimos o teste com o mesmo lote.',
    'Na tela, vocês veem o entorno em volumes e os arquivos prontos para o CAD.',
  ],
  '4-fechamento': [
    'No caso apresentado, a ferramenta mostrou que o endereço muda a estrada dos materiais.',
    'Uma limitação é que o carbono só é calculado com fornecedores conferidos por uma pessoa;',
    'na próxima versão, queremos ampliar essa base conferida.',
    'O processo realizado pela nossa ferramenta leva poucos minutos,',
    'enquanto pelo método tradicional levaria horas de pesquisa e medição no mapa.',
    'Aprendemos vibe coding, o uso de add-ons, programação colaborativa e, acima de tudo,',
    'pensamento crítico e analítico diante do que a IA entrega.',
  ],
}
