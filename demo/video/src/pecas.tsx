import type { CSSProperties, ReactNode } from 'react'
import { AbsoluteFill, Audio, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from 'remotion'
import { FPS, MATERIAIS } from './dados'

export const COR = { escuro: '#242424', cinza: '#696969', roxo: '#8B4F9E', magenta: '#B54FA8', ouro: '#E8B923', lilas: '#F1E6F3' }
export const FONTE = 'Helvetica, Arial, sans-serif'
export const MARGEM = 112

export const Surgir = ({ de = 0, children, style }: { de?: number; children: ReactNode; style?: CSSProperties }) => {
  const f = useCurrentFrame()
  return <div style={{ opacity: interpolate(f, [de, de + 15], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }), ...style }}>{children}</div>
}

export const Etiqueta = ({ children, cor = COR.cinza, tamanho = 30 }: { children: ReactNode; cor?: string; tamanho?: number }) => (
  <span style={{ fontFamily: FONTE, fontSize: tamanho, letterSpacing: 1, color: cor, textTransform: 'uppercase' }}>{children}</span>
)

// Legenda da narração, sincronizada com o áudio. A linha fica na tela até a próxima começar.
export const Legendas = ({ linhas, escuro = false }: { linhas: { texto: string; de: number; ate: number }[]; escuro?: boolean }) => {
  const t = useCurrentFrame() / FPS
  const atual = [...linhas].reverse().find((l) => t >= l.de)
  if (!atual) return null
  return (
    <div style={{ position: 'absolute', left: MARGEM, right: MARGEM, bottom: 40, fontFamily: FONTE, fontSize: 40, lineHeight: 1.2, color: escuro ? '#fff' : '#000' }}>
      <span style={{ background: escuro ? COR.escuro : '#fff', padding: '6px 14px' }}>{atual.texto}</span>
    </div>
  )
}

export const Narracao = ({ arquivo, blocos }: { arquivo: string; blocos: { de: number; ate: number; em: number }[] }) => (
  <>
    {blocos.map((b, i) => (
      <Sequence key={i} from={Math.round(b.em * FPS)} durationInFrames={Math.ceil((b.ate - b.de) * FPS)} layout="none">
        <Audio src={staticFile(`${arquivo}.wav`)} startFrom={Math.round(b.de * FPS)} endAt={Math.round(b.ate * FPS)} />
      </Sequence>
    ))}
  </>
)

export const Distancias = ({ km, escuro = false, tamanho = 44 }: { km: number[]; escuro?: boolean; tamanho?: number }) => (
  <div style={{ display: 'flex', gap: escuro ? 28 : 56, alignItems: 'center', fontFamily: FONTE }}>
    {MATERIAIS.map((m, i) => (
      <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <Img src={staticFile(`${m.id}.svg`)} style={{ width: tamanho * 1.3, height: tamanho * 1.3 }} />
        <div>
          <div style={{ fontSize: tamanho, fontWeight: 700, color: escuro ? '#fff' : '#000', whiteSpace: 'nowrap' }}>{km[i]} km</div>
          <div style={{ fontSize: 32, color: escuro ? '#bbb' : COR.cinza, whiteSpace: 'nowrap' }}>{m.nome}</div>
        </div>
      </div>
    ))}
  </div>
)

export type Trecho = { arquivo: string; de: number; ate: number; quadros: number }

// Toca trechos de uma gravação em sequência, cada um na duração pedida (a velocidade se ajusta).
export const Gravacao = ({ trechos, style }: { trechos: Trecho[]; style?: CSSProperties }) => {
  let inicio = 0
  return (
    <>
      {trechos.map((t, i) => {
        const de = inicio
        inicio += t.quadros
        const velocidade = ((t.ate - t.de) * FPS) / t.quadros
        return (
          <Sequence key={i} from={de} durationInFrames={t.quadros} layout="none">
            <OffthreadVideo src={staticFile(t.arquivo)} startFrom={Math.round(t.de * FPS)} playbackRate={velocidade} muted style={style} />
          </Sequence>
        )
      })}
    </>
  )
}

// Moldura das cenas com a ferramenta: gravação em cima, faixa com o rótulo e as distâncias embaixo.
export const CenaFerramenta = ({ trechos, rotulo, lugar, km, kmDe, children }: { trechos: Trecho[]; rotulo: string; lugar: string; km?: number[]; kmDe?: number; children?: ReactNode }) => (
  <AbsoluteFill style={{ background: '#fff' }}>
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 810, overflow: 'hidden' }}>
      <Gravacao trechos={trechos} style={{ width: 1440, height: 810, position: 'absolute', left: 240 }} />
    </div>
    <div style={{ position: 'absolute', left: 240, top: 772, fontFamily: FONTE, fontSize: 22, color: COR.cinza, background: '#fff', padding: '4px 10px' }}>Dados © colaboradores do OpenStreetMap</div>
    <div style={{ position: 'absolute', left: MARGEM, right: MARGEM, top: 836, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ fontFamily: FONTE }}>
        <Etiqueta>{rotulo}</Etiqueta>
        <div style={{ fontSize: 48, fontWeight: 700 }}>{lugar}</div>
      </div>
      {km && <Surgir de={kmDe}>{<Distancias km={km} />}</Surgir>}
    </div>
    {children}
  </AbsoluteFill>
)
