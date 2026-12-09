// Tempos e valores lidos da tela nas gravações (demo/data/marcas*.json). Nenhum número é digitado à mão.
import cenario from './marcas-cenario.json'
import narracao from './narracao.json'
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

// Cenas (DEMO_VIDEO_R04, seção 4). As durações seguem o áudio de cada cena, dentro do total de 2:50 a 3:00.
// As cenas 2a e 2b têm a mesma duração, para os dois terrenos terem a mesma duração por passo.
export const CENAS = [
  { id: '1-abertura', audio: 'cena1', s: 30 },
  { id: '2a-rio', audio: 'cena2a', s: 25 },
  { id: '2b-friburgo', audio: 'cena2b', s: 25 },
  { id: '2c-arquiteto', audio: 'cena2c', s: 14 },
  { id: '3-vibe-coding', audio: 'cena3', s: 33 },
  { id: '4-fechamento', audio: 'cena4', s: 36 },
  { id: '5-creditos', audio: null, s: 5 },
  { id: '6-slide-final', audio: null, s: 5 },
] as const

export const VOZ = `${narracao.modelo} (voz ${narracao.voz})`

type Linha = { texto: string; de: number; ate: number }
export type Bloco = { de: number; ate: number; em: number } // trecho do áudio [de, ate] tocado a partir de "em" na cena
const cenasDeAudio = narracao.cenas as Record<string, { duracao: number; linhas: Linha[] }>

/** Blocos de áudio de cada cena. Na 2b, a segunda frase espera as rotas aparecerem. */
export function blocos(audio: string, segundosDaCena: number): Bloco[] {
  const c = cenasDeAudio[audio]
  if (audio === 'cena2b') {
    const corte = c.linhas[1].de - 0.15
    return [
      { de: 0, ate: corte, em: 0.6 },
      { de: corte, ate: c.duracao, em: segundosDaCena * 0.62 },
    ]
  }
  return [{ de: 0, ate: c.duracao, em: 0.6 }]
}

/** Linhas de legenda com o horário já convertido para o tempo da cena. */
export function legendas(audio: string, segundosDaCena: number): Linha[] {
  const bs = blocos(audio, segundosDaCena)
  return cenasDeAudio[audio].linhas.map((l) => {
    const b = bs.find((x) => l.de >= x.de - 0.01 && l.de < x.ate) ?? bs[0]
    return { texto: l.texto, de: b.em + l.de - b.de, ate: b.em + l.ate - b.de }
  })
}

export const duracaoDoAudio = (audio: string) => cenasDeAudio[audio].duracao
