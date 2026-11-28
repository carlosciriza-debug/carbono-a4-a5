import { useEffect, useRef, useState } from 'react'
import type { Lote } from '../compartilhado/terreno'
import type { RotaNoMapa } from '../geometria/Mapa'
import { buscarContextoOSM } from './osmContexto'
import { baixarExportacao, montarExportacao } from './exportarTerreno'
import { montarModelo3D } from './exportarModelo3D'

type Props = { lote: Lote | null; desenhando: boolean; rotas: RotaNoMapa[]; calculandoRotas: boolean; erroRotas: string | null }
export function PainelExportarTerreno({ lote, desenhando, rotas, calculandoRotas, erroRotas }: Props) {
  const [raio, setRaio] = useState(250)
  const [ocupado, setOcupado] = useState(false)
  const [mensagem, setMensagem] = useState<{ erro: boolean; texto: string } | null>(null)
  const atual = useRef(lote)
  useEffect(() => { atual.current = lote; setMensagem(null) }, [lote])
  async function exportar(modelo3d: boolean) {
    if (!lote || desenhando || ocupado) return
    setOcupado(true); setMensagem(null)
    try {
      const contexto = await buscarContextoOSM(lote.centro, raio)
      if (atual.current !== lote) throw new Error('O lote mudou durante a consulta. Exporte novamente.')
      const resultado = montarExportacao(lote, raio, contexto, rotas, erroRotas ? 'Serviço de rotas com aviso: ' + erroRotas : undefined)
      const modelo = modelo3d ? montarModelo3D(resultado, lote.centro, lote.areaM2) : null
      baixarExportacao(modelo?.arquivos ?? resultado.arquivos, modelo3d ? 'carbonroute-terreno-3d.zip' : 'carbonroute-terreno-2d.zip')
      setMensagem({ erro: false, texto: 'Pacote ZIP gerado. Diferença de área: ' + resultado.erroArea.toFixed(4) + '%. ' + [...resultado.avisos, ...(modelo?.avisos ?? [])].join(' ') })
    } catch (e) {
      setMensagem({ erro: true, texto: e instanceof Error ? e.message : 'Não foi possível exportar. Tente novamente.' })
    } finally { setOcupado(false) }
  }
  return (
    <div className="exportar-terreno" style={{ marginTop: 16 }}>
      <h3>Exportar terreno</h3>
      <label htmlFor="raio-exportar">Raio do entorno</label>
      <div className="linha">
        <select id="raio-exportar" value={raio} disabled={ocupado || !lote} onChange={e => setRaio(Number(e.target.value))}>
          {[100, 250, 500].map(r => <option key={r} value={r}>{r} m</option>)}
        </select>
        <button type="button" disabled={!lote || desenhando || ocupado || calculandoRotas} onClick={() => exportar(false)}>
          {ocupado ? 'Consultando OSM…' : 'Baixar ZIP 2D'}
        </button>
      </div>
      <button type="button" disabled={!lote || desenhando || ocupado || calculandoRotas} onClick={() => exportar(true)}>
        Baixar ZIP 3D (OBJ)
      </button>
      <p className="dica">OBJ em metros, Z para cima; inclui volumes, lote, DXF, GeoJSON e materiais. Sem relevo.
      </p>
      <p className="dica">DXF em metros, quatro camadas GeoJSON e LEIA-ME. A consulta envia o centro e o raio do lote ao serviço público OpenStreetMap (Overpass).</p>
      {calculandoRotas && <p className="dica">Aguarde o cálculo das rotas.</p>}
      {mensagem && <p className={mensagem.erro ? 'erro' : 'dica'} role="status">{mensagem.texto}</p>}
    </div>
  )
}
