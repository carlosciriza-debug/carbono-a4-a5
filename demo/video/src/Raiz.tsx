import { AbsoluteFill, Composition, Img, Sequence, staticFile, useCurrentFrame, interpolate } from 'remotion'
import { CENARIO_CARBONO, CENARIO_KM, CENAS, FPS, KM, M, MC, ME, NARRACAO } from './dados'
import { CenaFerramenta, COR, Distancias, Etiqueta, FONTE, Gravacao, Legendas, MARGEM, Surgir, type Trecho } from './pecas'

const q = (s: number) => Math.round(s * FPS)
const titulo = { fontFamily: FONTE, fontWeight: 700, lineHeight: 1.08, margin: 0 } as const

// ---------- Cena 1: abertura (slides 1 e 3) ----------
const REDE = [
  'M90 40L330 120L560 60', 'M330 120L300 330L60 300L90 40', 'M300 330L520 360L560 60', 'M60 300L20 560L260 600L300 330',
  'M260 600L500 640L520 360', 'M560 60L700 200L520 360', 'M700 200L690 520L500 640', 'M20 560L240 720L500 640',
]
const Abertura = () => {
  const f = useCurrentFrame()
  const traco = (de: number) => ({ strokeDasharray: 1600, strokeDashoffset: interpolate(f, [de, de + 70], [1600, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }) })
  return (
    <>
      <Sequence durationInFrames={q(7)}>
        <AbsoluteFill style={{ background: COR.escuro, color: '#fff', padding: MARGEM }}>
          <Etiqueta cor="#bbb">[FAU UFRJ / LABORATÓRIO AVANÇADO DE IA]&nbsp;&nbsp;&nbsp;[2026.2]</Etiqueta>
          <h1 style={{ ...titulo, fontSize: 104, marginTop: 110, width: 900 }}>O carbono tem um endereço.</h1>
          <Surgir de={25} style={{ marginTop: 60, fontFamily: FONTE }}>
            <div style={{ fontSize: 44, fontWeight: 700 }}>CarbonRoute</div>
            <div style={{ fontSize: 34, color: '#bbb', width: 760, marginTop: 10 }}>O custo de carbono de levar uma edificação ao seu terreno.</div>
          </Surgir>
          <svg viewBox="0 0 760 760" style={{ position: 'absolute', right: 90, top: 80, width: 800, height: 800 }} fill="none" strokeLinejoin="round" strokeLinecap="round">
            {REDE.map((d) => <path key={d} d={d} stroke="#555" strokeWidth={1.5} />)}
            <path d="M90 40L330 120L400 250L520 330L640 330L760 0" stroke={COR.magenta} strokeWidth={5} {...traco(10)} />
            <path d="M520 330L470 420L520 540L640 580L760 690" stroke={COR.ouro} strokeWidth={5} {...traco(45)} />
            <circle cx={520} cy={330} r={15} fill={COR.ouro} />
          </svg>
        </AbsoluteFill>
      </Sequence>
      <Sequence from={q(7)} durationInFrames={q(11)}>
        <AbsoluteFill style={{ background: '#fff', padding: MARGEM }}>
          <Etiqueta>[O PROBLEMA]</Etiqueta>
          <h1 style={{ ...titulo, fontSize: 72, marginTop: 24, width: 1560 }}>No primeiro esboço, as distâncias de transporte muitas vezes são desconhecidas.</h1>
          <svg viewBox="0 0 1500 300" style={{ width: 1500, marginTop: 70, marginLeft: 100 }} fontFamily={FONTE}>
            <path d="M150 130H620" stroke={COR.magenta} strokeWidth={5} fill="none" />
            <path d="M720 130H840V50H990V190H1120V140H1250" stroke={COR.magenta} strokeWidth={5} fill="none" />
            {[90, 1250].map((x) => <path key={x} d={`M${x} 150V105h14V85h10v20h12V95h10v10h14v45Z`} fill={COR.escuro} />)}
            <rect x={620} y={60} width={100} height={110} fill={COR.escuro} />
            {[0, 1, 2].flatMap((l) => [0, 1, 2].map((c) => <rect key={`${l}${c}`} x={636 + c * 26} y={74 + l * 30} width={16} height={18} fill="#fff" />))}
            <text x={330} y={105} fontSize={44} fontWeight={700} fill={COR.magenta}>? km</text>
            <text x={900} y={250} fontSize={44} fontWeight={700} fill={COR.magenta}>? km</text>
            <text x={40} y={205} fontSize={30} fill={COR.cinza}>FORNECEDOR A</text>
            <text x={540} y={220} fontSize={30} fill={COR.cinza}>CANTEIRO DE OBRAS</text>
            <text x={1190} y={205} fontSize={30} fill={COR.cinza}>FORNECEDOR B</text>
          </svg>
        </AbsoluteFill>
      </Sequence>
      <Sequence from={q(18)}>
        <CenaFerramenta rotulo="[A FERRAMENTA]" lugar="CarbonRoute" trechos={[{ arquivo: 'principal.mp4', de: M.inicio, ate: M['rio-chegada'] + 0.3, quadros: q(12) }]} />
      </Sequence>
    </>
  )
}

// ---------- Cenas 2a e 2b: os dois casos, com os mesmos passos e a mesma duração por passo ----------
const PASSOS = ['chegada', 'desenho', 'bairro', 'fornecedores', 'distancias', 'fim']
const PESOS = [0.26, 0.08, 0.26, 0.24, 0.16] // fração da cena para cada passo, igual nos dois casos
const trechosDoCaso = (caso: 'rio' | 'friburgo', quadros: number): Trecho[] =>
  PESOS.map((p, i) => ({ arquivo: 'principal.mp4', de: M[`${caso}-${PASSOS[i]}`], ate: M[`${caso}-${PASSOS[i + 1]}`], quadros: Math.round(quadros * p) }))

// ---------- Cena 2c: 3D e exportação ----------
const Arquiteto = ({ quadros }: { quadros: number }) => (
  <CenaFerramenta
    rotulo="[VISTA 3D E EXPORTAÇÃO]"
    lugar="Do mapa para o projeto"
    trechos={[
      { arquivo: 'principal.mp4', de: M['3d-inicio'] + 2.5, ate: M['3d-fim'], quadros: Math.round(quadros * 0.6) },
      { arquivo: 'exportar.mp4', de: ME['exportar-tentativa-2'] - 1.5, ate: ME['exportar-tentativa-2'] + 2, quadros: Math.round(quadros * 0.2) },
      { arquivo: 'exportar.mp4', de: ME['exportar-fim'] - 3, ate: ME['exportar-fim'], quadros: quadros - Math.round(quadros * 0.6) - Math.round(quadros * 0.2) },
    ]}
  >
    <Surgir de={Math.round(quadros * 0.8)} style={{ position: 'absolute', right: MARGEM, top: 850, fontFamily: FONTE, fontSize: 34, textAlign: 'right' }}>
      <Etiqueta>[ARQUIVO BAIXADO]</Etiqueta>
      <div style={{ fontWeight: 700 }}>terreno.obj · terreno.dxf · GeoJSON</div>
    </Surgir>
  </CenaFerramenta>
)

// ---------- Cena 3: vibe coding (slides 10 e 8) ----------
const VibeCoding = ({ quadros }: { quadros: number }) => (
  <>
    <Sequence durationInFrames={q(12)}>
      <AbsoluteFill style={{ background: '#fff', padding: MARGEM }}>
        <Etiqueta>[COMO FOI DESENVOLVIDO]</Etiqueta>
        <h1 style={{ ...titulo, fontSize: 72, marginTop: 24, width: 1600 }}>A IA escreve o código. As pessoas respondem pelo que é publicado.</h1>
        <Surgir de={15} style={{ background: COR.lilas, padding: '48px 56px', marginTop: 70, width: 1300, fontFamily: FONTE }}>
          <Etiqueta>[COMANDO REAL · 25/11/2026]</Etiqueta>
          <div style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.2, marginTop: 18 }}>“Precisamos adicionar e alterar isso em nossa ferramenta, segundo feedback do professor.”</div>
        </Surgir>
      </AbsoluteFill>
    </Sequence>
    <Sequence from={q(12)}>
      <AbsoluteFill style={{ background: '#fff', padding: MARGEM, paddingTop: 80 }}>
        <Etiqueta>[O QUE MUDOU DESDE A ÚLTIMA ENTREGA]</Etiqueta>
        <h1 style={{ ...titulo, fontSize: 68, marginTop: 20 }}>Do mapa plano ao terreno com contexto.</h1>
        <div style={{ display: 'flex', gap: 48, marginTop: 44 }}>
          <div>
            <Etiqueta>[ANTES · PROTÓTIPO DE NOVEMBRO]</Etiqueta>
            <Img src={staticFile('antes-slide8.jpg')} style={{ width: 824, height: 516, display: 'block', marginTop: 12 }} />
          </div>
          <Surgir de={q(4)}>
            <Etiqueta>[AGORA · VISTA 3D DE CONTEXTO]</Etiqueta>
            <div style={{ width: 824, height: 516, overflow: 'hidden', position: 'relative', marginTop: 12 }}>
              <Gravacao trechos={[{ arquivo: 'principal.mp4', de: M['3d-inicio'] + 4, ate: M['3d-fim'], quadros: quadros - q(16) }]} style={{ position: 'absolute', height: 516, left: -60 }} />
            </div>
          </Surgir>
        </div>
        <div style={{ fontFamily: FONTE, fontSize: 22, color: COR.cinza, marginTop: 10 }}>Dados © colaboradores do OpenStreetMap</div>
      </AbsoluteFill>
    </Sequence>
  </>
)

// ---------- Cena 4: fechamento (slides 14 e 11) ----------
const Terreno = ({ rotulo, lugar, tempo, km }: { rotulo: string; lugar: string; tempo: number; km: number[] }) => (
  <div>
    <Etiqueta cor="#bbb">{rotulo}</Etiqueta>
    <span style={{ fontFamily: FONTE, fontSize: 32, fontWeight: 700, color: '#fff', marginLeft: 18 }}>{lugar.toUpperCase()}</span>
    <div style={{ width: 800, height: 440, overflow: 'hidden', position: 'relative', margin: '12px 0 20px' }}>
      <Gravacao trechos={[{ arquivo: 'principal.mp4', de: tempo, ate: tempo + 0.05, quadros: 9999 }]} style={{ position: 'absolute', height: 590, left: -40, top: -70 }} />
    </div>
    <Distancias km={km} escuro tamanho={36} />
  </div>
)
const Fechamento = () => (
  <>
    <Sequence durationInFrames={q(18)}>
      <AbsoluteFill style={{ background: COR.escuro, padding: MARGEM, paddingTop: 64 }}>
        <Etiqueta cor="#bbb">[DEMONSTRAÇÃO]</Etiqueta>
        <h1 style={{ ...titulo, fontSize: 68, color: '#fff', margin: '14px 0 26px' }}>Mesmo edifício, dois terrenos.</h1>
        <div style={{ display: 'flex', gap: 80 }}>
          <Terreno rotulo="[TERRENO A]" lugar="Rio de Janeiro" tempo={M['rio-distancias'] - 0.5} km={KM.rio} />
          <Surgir de={30}><Terreno rotulo="[TERRENO B]" lugar="Nova Friburgo" tempo={M['friburgo-distancias'] - 0.5} km={KM.friburgo} /></Surgir>
        </div>
        <div style={{ fontFamily: FONTE, fontSize: 22, color: '#bbb', position: 'absolute', right: MARGEM, top: 76 }}>Dados © colaboradores do OpenStreetMap</div>
      </AbsoluteFill>
    </Sequence>
    <Sequence from={q(18)}>
      <AbsoluteFill style={{ background: '#fff', padding: MARGEM }}>
        <Etiqueta>[QUALIDADE DOS DADOS]</Etiqueta>
        <h1 style={{ ...titulo, fontSize: 72, marginTop: 24, width: 1500 }}>A IA escreve o código. A ciência fornece os números.</h1>
        <Surgir de={20} style={{ background: '#F3F3F3', padding: '40px 48px', marginTop: 64, width: 1250, fontFamily: FONTE }}>
          <Etiqueta>[CENÁRIO ILUSTRATIVO · RIO DE JANEIRO · FATORES NÃO VERIFICADOS]</Etiqueta>
          <div style={{ display: 'flex', gap: 110, marginTop: 22, alignItems: 'flex-end' }}>
            <div><div style={{ fontSize: 84, fontWeight: 700 }}>≈ {CENARIO_KM}</div><div style={{ fontSize: 32, color: COR.cinza }}>km, distância estimada</div></div>
            <div><div style={{ fontSize: 84, fontWeight: 700, color: COR.roxo }}>{CENARIO_CARBONO}</div><div style={{ fontSize: 32, color: COR.cinza }}>kg CO₂e em A4, como na ferramenta</div></div>
          </div>
          <div style={{ fontSize: 32, color: COR.cinza, marginTop: 22 }}>Referência ilustrativa de aço aceita, raio de 100 km. O carbono só é calculado com fornecedores conferidos.</div>
        </Surgir>
      </AbsoluteFill>
    </Sequence>
  </>
)

// ---------- Cena 5: créditos ----------
const Creditos = () => (
  <AbsoluteFill style={{ background: COR.escuro, color: '#fff', padding: MARGEM, fontFamily: FONTE }}>
    <Etiqueta cor="#bbb">[CRÉDITOS]</Etiqueta>
    <h1 style={{ ...titulo, fontSize: 96, marginTop: 40 }}>CarbonRoute</h1>
    <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', rowGap: 22, marginTop: 64, fontSize: 38 }}>
      <Etiqueta cor="#bbb">[EQUIPE]</Etiqueta><div>Bruno Heringer · Carlos Shiba · Stan Specht</div>
      <Etiqueta cor="#bbb">[PROFESSOR]</Etiqueta><div>Prof. Dr. Lucas Rosse Caldas</div>
      <Etiqueta cor="#bbb">[DISCIPLINA]</Etiqueta><div>Laboratório Avançado de Inteligência Artificial · FAU UFRJ · 2026.2</div>
      <Etiqueta cor="#bbb">[NARRAÇÃO]</Etiqueta><div>Narração gerada por IA · [FALTA: nome da ferramenta de voz]</div>
    </div>
    <div style={{ position: 'absolute', left: MARGEM, bottom: 70, fontSize: 30, color: '#bbb', width: 1600 }}>
      © 2026 Bruno Heringer, Carlos Shiba e Stan Specht. Todos os direitos reservados. Dados de mapa © colaboradores do OpenStreetMap.
    </div>
  </AbsoluteFill>
)

// ---------- Cena 6: slide final padrão da disciplina (texto e logos do modelo) ----------
const LOGOS = ['image5.png', 'image2.png', 'image3.jpeg', 'image7.png', 'image6.png', 'image4.png']
const SlideFinal = () => (
  <AbsoluteFill style={{ background: '#fff', padding: MARGEM, fontFamily: FONTE, justifyContent: 'center' }}>
    <div style={{ fontSize: 42, lineHeight: 1.35, width: 1640 }}>
      Esta disciplina está vinculada ao projeto de pesquisa do Prof. Dr. Lucas Rosse Caldas intitulado “Digitalização do ambiente construído sustentável: avaliação de metodologias e ferramentas para a mitigação da mudança climática e incentivo de uma economia circular no setor de Arquitetura, Engenharia, Construção e Operação”, que recebe financiamento da FAPERJ e do CNPq.
    </div>
    <div style={{ display: 'flex', gap: 64, alignItems: 'center', marginTop: 80 }}>
      {LOGOS.map((l) => <Img key={l} src={staticFile(l)} style={{ height: 130, objectFit: 'contain' }} />)}
    </div>
  </AbsoluteFill>
)

const Cena = ({ id, quadros }: { id: string; quadros: number }) => {
  const legendas = NARRACAO[id] ? <Legendas linhas={NARRACAO[id]} quadros={quadros} escuro={false} /> : null
  switch (id) {
    case '1-abertura': return <><Abertura />{legendas}</>
    case '2a-rio': return <CenaFerramenta rotulo="[TERRENO A]" lugar="Rio de Janeiro" trechos={trechosDoCaso('rio', quadros)} km={KM.rio} kmDe={Math.round(quadros * 0.8)}>{legendas}</CenaFerramenta>
    case '2b-friburgo': return <CenaFerramenta rotulo="[TERRENO B]" lugar="Nova Friburgo" trechos={trechosDoCaso('friburgo', quadros)} km={KM.friburgo} kmDe={Math.round(quadros * 0.8)}>{legendas}</CenaFerramenta>
    case '2c-arquiteto': return <><Arquiteto quadros={quadros} />{legendas}</>
    case '3-vibe-coding': return <><VibeCoding quadros={quadros} />{legendas}</>
    case '4-fechamento': return <><Fechamento />{legendas}</>
    case '5-creditos': return <Creditos />
    default: return <SlideFinal />
  }
}

const Demo = () => {
  let inicio = 0
  return (
    <AbsoluteFill style={{ background: '#fff' }}>
      {CENAS.map((c) => {
        const de = inicio
        inicio += q(c.s)
        return <Sequence key={c.id} from={de} durationInFrames={q(c.s)}><Cena id={c.id} quadros={q(c.s)} /></Sequence>
      })}
    </AbsoluteFill>
  )
}

export const Raiz = () => (
  <Composition id="Demo" component={Demo} width={1920} height={1080} fps={FPS} durationInFrames={CENAS.reduce((s, c) => s + q(c.s), 0)} />
)
