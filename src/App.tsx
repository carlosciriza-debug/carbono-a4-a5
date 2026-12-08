import type { Position } from 'geojson'
import { useEffect, useMemo, useRef, useState } from 'react'
import { calcularSistema, fatoresNaoVerificados } from './carbono/calculo'
import { PainelEdificio } from './carbono/PainelEdificio'
import {indicadoresSistema,SEM_ACEITE} from './carbono/indicadores'
import {PainelIndicadores} from './carbono/PainelIndicadores'
import {PainelExportacoes} from './painel/PainelExportacoes'
import {PainelDiagramas} from './visualizacao/PainelDiagramas'
import { PainelResultado } from './carbono/PainelResultado'
import { montarPremissas } from './carbono/resultado'
import { sistemasTipologia } from './carbono/tipologias'
import { PainelTipologias } from './carbono/PainelTipologias'
import {avaliarTerreno,lerTerrenos,CHAVE,valoresComparacao,type TerrenoSalvo} from './carbono/comparacao'
import {PainelComparacao} from './carbono/PainelComparacao'
import { PainelCenarios } from './carbono/PainelCenarios'
import { INSTRUCAO_INICIAL, NOME_APP } from './compartilhado/app'
import { CATEGORIA_POR_ID } from './compartilhado/categorias'
import { type Fator, FATORES } from './compartilhado/fatores'
import type { Edificio, IdCategoria, IdSistema, Transportes } from './compartilhado/terreno'
import {
  type BaseFornecedores,
  carregarBase,
  combinarPontos,
  ErroBase,
  pontosNoRaio,
  RAIO_INICIAL_KM,
} from './dados/fornecedores'
import { type EstadoAdicao, type EstadoBase, PainelFornecedores } from './dados/PainelFornecedores'
import {
  alternarDesligado,
  editarFornecedor,removerFornecedor,aplicarClassificacao,
  carregarPreferencias,
  ErroArquivo,
  exportarPreferencias,
  importarPreferencias,
  novoFornecedor,
  type Preferencias,
  salvarPreferencias,
} from './dados/preferencias'
import {cadastrado} from './dados/elegibilidade'
import {PainelRegistroD5} from './dados/PainelRegistroD5'
import {REFERENCIAS,chaveReferencia,rotaReferencia} from './dados/referenciaD5'
import {selecionarProduto} from './dados/selecionarProduto'
import { useRotas } from './dados/useRotas'
import { type ControleMapa, Mapa, type RotaNoMapa } from './geometria/Mapa'
import {completarRotas} from './geometria/rotasExploratorias'
import {SecaoPainel} from './geometria/SecaoPainel'
import {LegendaMapa} from './geometria/LegendaMapa'
import {FILTROS,visivel,intervalo,corQuantitativa,type ModoCor,type FiltroVisual} from './geometria/estiloMapa'
import { PainelTerreno } from './geometria/PainelTerreno'
import type { Lote } from './geometria/lote'
import { PainelExportarTerreno } from './visualizacao/PainelExportarTerreno'

function baixarArquivo(nome: string, conteudo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  link.click()
  URL.revokeObjectURL(url)
}

import { PainelTransporte } from './carbono/PainelTransporte'
function App() {
  const [aceiteIndicadores,setAceiteIndicadores]=useState(SEM_ACEITE)
  const [modoCor,setModoCor]=useState<ModoCor>('material')
  const [filtrosVisuais,setFiltrosVisuais]=useState<FiltroVisual>(FILTROS)
  const [terrenosComparacao,setTerrenosComparacao]=useState<TerrenoSalvo[]>(()=>{try{return lerTerrenos(localStorage.getItem(CHAVE))}catch{return []}})
  const [sistemaMapa,setSistemaMapa]=useState<IdSistema>('concreto')
  const [aceitesD5,setAceitesD5]=useState<Record<string,string>>({})
  const [soCadastrados,setSoCadastrados]=useState(false)
  const [transportes,setTransportes]=useState<Transportes>({})
  const mapa = useRef<ControleMapa>(null)
  const [endereco,setEndereco]=useState('')
  const [lote, setLote] = useState<Lote | null>(null)
  const [desenhando, setDesenhando] = useState(false)
  const [raioKm, setRaioKm] = useState(RAIO_INICIAL_KM)
  const [base, setBase] = useState<BaseFornecedores | null>(null)
  const [estadoBase, setEstadoBase] = useState<EstadoBase>({ tipo: 'carregando' })
  const [tentativa, setTentativa] = useState(0)

  const [preferencias, setPreferencias] = useState(() => carregarPreferencias())
  const [salvouNoNavegador, setSalvouNoNavegador] = useState(true)
  const [adicao, setAdicao] = useState<EstadoAdicao>(null)
  const [localNovo, setLocalNovo] = useState<Position | null>(null)
  const [edificio, setEdificio] = useState<Edificio>({ areaConstruidaM2: 1000, volumeTerraM3: 0 })
  const [destaque, setDestaque] = useState<IdSistema | null>(null)
  const [mensagemArquivo, setMensagemArquivo] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null)

  useEffect(() => {
    let cancelado = false
    carregarBase()
      .then((b) => {
        if (cancelado) return
        setBase(b)
        setEstadoBase({ tipo: 'pronta', extraidoEm: b.extraidoEm })
      })
      .catch((e) => {
        if (cancelado) return
        setEstadoBase({ tipo: 'erro', mensagem: e instanceof ErroBase ? e.message : 'Erro inesperado ao carregar a base.' })
      })
    return () => {
      cancelado = true
    }
  }, [tentativa])

  // Toda mudança é salva no navegador na hora, a partir de uma ação do usuário.
  function mudarPreferencias(mudar: (p: Preferencias) => Preferencias) {
    const novas = mudar(preferencias)
    setPreferencias(novas)
    setSalvouNoNavegador(salvarPreferencias(novas))
  }

  const todosPontos = useMemo(
    () =>
      base && lote
        ? combinarPontos(pontosNoRaio(base, lote.centro, raioKm), preferencias.proprios, preferencias.desligados, lote.centro).map(p=>aplicarClassificacao(p,preferencias))
        : [],
    [base, lote, raioKm, preferencias],
  )

  const pontos=useMemo(()=>soCadastrados?todosPontos.filter(cadastrado):todosPontos,[todosPontos,soCadastrados])
  const { rotas, estado: estadoRotas, tentarDeNovo: tentarRotasDeNovo,distanciasCenario } = useRotas(lote?.centro ?? null, pontos)

  // F5: recalcula quando mudam lote, área, volume de terra, raio, pontos ativos ou fornecedores próprios
  // (tudo isso chega aqui pelas rotas e pelo edifício).
  const chaveLote=lote?JSON.stringify([lote.centro,raioKm,edificio,transportes]):''
  const rotaProduto=(produto:string|null)=>{const normal=selecionarProduto(pontos,distanciasCenario,raioKm,produto,'proximo',FATORES.tortuosidade.valor);if(soCadastrados||!lote||!produto)return normal;const chave=aceitesD5[chaveLote+'|'+produto];return chave?rotaReferencia(lote.centro,raioKm,produto,chave,FATORES.tortuosidade.valor):normal}
  const sistemas=useMemo(()=>sistemasTipologia(edificio),[edificio])
  const materiaisTransporte=[...new Map(sistemas.flatMap(s=>s.materiais).map(m=>[m.id,{id:m.id,nome:m.nome}])).values()]
  const configuracoesTransporte=[...materiaisTransporte,...materiaisTransporte.map(m=>({id:'residuo:'+m.id,nome:'Resíduo — '+m.nome})),{id:'solo',nome:'Solo escavado'}]
  const resultados = useMemo(
    () => (lote ? sistemas.map((s) => {const r=calcularSistema(s, edificio, rotas, FATORES, transportes,{pontos,rota:rotaProduto});return {...r,indicadores:indicadoresSistema(r,s,transportes,aceiteIndicadores)}}) : []),
    [lote, edificio, rotas, transportes,sistemas,pontos,distanciasCenario,raioKm,aceitesD5,soCadastrados,chaveLote,aceiteIndicadores],
  )
  const premissas = useMemo(
    () => (lote ? montarPremissas(sistemas, resultados, FATORES, rotas, edificio.volumeTerraM3) : []),
    [lote, resultados, rotas, edificio.volumeTerraM3,sistemas],
  )
  const haNaoVerificados =
    fatoresNaoVerificados(Object.fromEntries(Object.entries(FATORES).filter(([k])=>k!=='veiculos')) as Record<string,Fator>, sistemas).length > 0

  const rotasNoMapa = useMemo(() => {
    if(!lote)return []
    const vistos=new Set<string>()
    const calculadas=resultados.flatMap((r,i)=>sistemas[i]?.id!==sistemaMapa?[]:r.detalhamento.flatMap(d=>{
      if(!d.pontoId||d.distanciaKm===null||d.kgCO2e===null||d.massaT===0)return []
      const chave=d.pontoId+'|'+d.categoria+'|'+d.modulo+'|'+d.material
      if(vistos.has(chave))return []
      vistos.add(chave)
      const p=pontos.find(p=>p.id===d.pontoId)
      const ref=REFERENCIAS.find(r=>'d5/'+chaveReferencia(r)===d.pontoId)
      const coords=p?.coordenadas??ref?.coords
      if(!coords)return []
      const rota=Object.values(rotas).find(r=>r.pontoId===d.pontoId&&r.distanciaKm===d.distanciaKm)
      const geometria=rota?.geometria??{type:'Feature' as const,properties:{},geometry:{type:'LineString' as const,coordinates:d.modulo==='A4'?[coords,lote.centro]:[lote.centro,coords]}}
      return [{categoriaId:d.categoria,pontoId:d.pontoId,massaT:d.massaT,carbono:d.kgCO2e,unidadeCarbono:d.unidadeEmissao,esquematica:!rota?.geometria,categoria:CATEGORIA_POR_ID[d.categoria].nome,cor:CATEGORIA_POR_ID[d.categoria].cor,nomePonto:p?.nome??ref?.nome??'Sem nome',distanciaKm:d.distanciaKm,estimada:d.estimada,peso:rota?.geometria?'parcela calculada':'traçado esquemático — parcela calculada',geometria} satisfies RotaNoMapa]
    }))
    return completarRotas(lote,pontos,rotas,calculadas)
  },[lote,rotas,pontos,resultados,sistemas,sistemaMapa])
  const unidades=new Set(rotasNoMapa.filter(r=>r.carbono!=null).map(r=>r.unidadeCarbono))
  const carbonoComparavel=unidades.size===1&&!unidades.has(undefined)&&!unidades.has('mista')
  const valorRota=(r:RotaNoMapa)=>modoCor==='distancia'?r.distanciaKm:modoCor==='massa'?r.massaT:modoCor==='carbono'&&carbonoComparavel?r.carbono:null
  const resultadosComparacao=useMemo(()=>terrenosComparacao.flatMap(t=>avaliarTerreno(t,{edificio,transportes,aceite:aceiteIndicadores,alternativas:{},raio:raioKm},sistemaMapa)?.filter(c=>c.id==='base').map(c=>c.resultado)??[]),[terrenosComparacao,edificio,transportes,aceiteIndicadores,raioKm,sistemaMapa])
  const dominio=intervalo([...rotasNoMapa.map(valorRota),...valoresComparacao(resultadosComparacao,modoCor,carbonoComparavel?[...unidades][0]:undefined)])
  const unidadeMapa=modoCor==='distancia'?'km':modoCor==='massa'?'t':carbonoComparavel?[...unidades][0]??'':'CO₂ / CO₂e incompatíveis'
  const pontosVisiveis=pontos.filter(p=>visivel(p,filtrosVisuais))
  const rotasVisiveis=rotasNoMapa.filter(r=>r.categoriaId&&filtrosVisuais.materiais.includes(r.categoriaId)&&(r.pontoId?.startsWith('d5/')?filtrosVisuais.estados.includes('mapeado'):pontosVisiveis.some(p=>p.id===r.pontoId))).map(r=>({...r,cor:modoCor==='material'?r.cor:corQuantitativa(r.categoriaId!,valorRota(r),dominio),rotulo:(r.estimada?'≈ ':'')+(modoCor==='material'?r.distanciaKm.toLocaleString('pt-BR',{maximumFractionDigits:1})+' km':valorRota(r)==null?'pendente':valorRota(r)!.toLocaleString('pt-BR',{maximumFractionDigits:2})+' '+unidadeMapa)}))

  function editarProprio(id: string, nome: string, categoria: IdCategoria) {
    mudarPreferencias(p=>editarFornecedor(p,id,nome,categoria))
  }
  function removerProprio(id:string){mudarPreferencias(p=>removerFornecedor(p,id))}

  function salvarNovo(nome: string, categoria: IdCategoria) {
    if (!localNovo) return
    mudarPreferencias((p) => ({ ...p, proprios: [...p.proprios, novoFornecedor(nome, categoria, localNovo)] }))
    setAdicao(null)
    setLocalNovo(null)
  }

  function importar(texto: string) {
    try {
      const novas = importarPreferencias(texto, preferencias)
      const adicionados = novas.proprios.length - preferencias.proprios.length
      mudarPreferencias(() => novas)
      setMensagemArquivo({
        tipo: 'ok',
        texto: `Arquivo importado: ${novas.proprios.length} fornecedores próprios (${Math.max(adicionados, 0)} novos) e ${novas.desligados.length} pontos desligados.`,
      })
    } catch (e) {
      setMensagemArquivo({ tipo: 'erro', texto: e instanceof ErroArquivo ? e.message : 'Não foi possível ler o arquivo.' })
    }
  }

  return (
    <div className="aplicacao">
      <div style={{position:'relative',minWidth:0,flex:1}}>
      <Mapa
        ref={mapa}
        pontos={pontosVisiveis}
        rotas={rotasVisiveis}
        escolhendoLocal={adicao?.etapa === 'local'}
        aoEscolherLocal={(c) => {
          setLocalNovo(c)
          setAdicao({ etapa: 'dados' })
        }}
        aoAlternarPonto={(id) => mudarPreferencias((p) => alternarDesligado(p, id))}
        aoMudarLote={setLote}
        aoMudarDesenho={setDesenhando}
      />

      <LegendaMapa modo={modoCor} mudarModo={setModoCor} filtros={filtrosVisuais} mudarFiltros={setFiltrosVisuais} dom={dominio} unidade={unidadeMapa} sistema={sistemaMapa} mudarSistema={v=>setSistemaMapa(v as IdSistema)} sistemas={sistemas}/>
      </div>
      <aside className="painel">
        <header>
          <h1>{NOME_APP}</h1>
          {!lote && !desenhando && <p className="instrucao">{INSTRUCAO_INICIAL}</p>}
        </header>

        <SecaoPainel titulo="Terreno"><PainelTerreno
          lote={lote}
          desenhando={desenhando}
          aoEscolherEndereco={(r) => {setEndereco(r.nome);mapa.current?.irPara(r)}}
          aoDesenhar={() => {
            setAdicao(null)
            mapa.current?.desenharLote()
          }}
          aoApagar={() => mapa.current?.apagarLote()}
        >
        </PainelTerreno></SecaoPainel>
        <SecaoPainel titulo="Edifício"><PainelEdificio edificio={edificio} aoMudar={setEdificio} destaque={destaque} aoDestacar={setDestaque}/><PainelTipologias edificio={edificio} aoMudar={setEdificio}/></SecaoPainel>
        <SecaoPainel titulo="Fornecedores"><PainelFornecedores
          soCadastrados={soCadastrados} aoFiltrar={setSoCadastrados} aoClassificar={(id,tipo,c)=>mudarPreferencias(p=>({...p,classificacoes:{...p.classificacoes,[id]:{tipo,situacao:c?'cadastrado':'mapeado',conferencia:c}}}))}
          temLote={lote !== null}
          raioKm={raioKm}
          aoMudarRaio={setRaioKm}
          estado={estadoBase}
          aoTentarDeNovo={() => {
            setEstadoBase({ tipo: 'carregando' })
            setTentativa((t) => t + 1)
          }}
          pontos={pontos}
          rotas={rotas}
          estadoRotas={estadoRotas}
          aoTentarRotasDeNovo={tentarRotasDeNovo}
          aoAlternar={(id) => mudarPreferencias((p) => alternarDesligado(p, id))}
          aoEditar={editarProprio}
          aoRemover={removerProprio}
          adicao={adicao}
          aoIniciarAdicao={() => setAdicao({ etapa: 'local' })}
          aoCancelarAdicao={() => {
            setAdicao(null)
            setLocalNovo(null)
          }}
          aoSalvarNovo={salvarNovo}
          aoExportar={() => baixarArquivo('fornecedores-carbono-a4-a5.json', exportarPreferencias(preferencias))}
          aoImportar={importar}
          mensagemArquivo={mensagemArquivo}
          salvouNoNavegador={salvouNoNavegador}
        />

        <section className="secao"><h2>D5 — Cenários ilustrativos</h2><PainelRegistroD5/><p>68 registros pesquisados; 0 autorizados automaticamente; 5 referências elegíveis. Não são fornecedores verificados. Capacidade desconhecida. Aceite por lote, material e configuração; não aplicado aos extremos F11.</p>{REFERENCIAS.map(r=>{const k=chaveReferencia(r),ativo=aceitesD5[chaveLote+'|'+r.produto]===k;return <details key={k}><summary>{r.nome} — {r.produto}</summary><p>{r.limite}</p><p>{r.fonte}</p><label><input type="checkbox" checked={ativo} disabled={soCadastrados||!lote||!rotaReferencia(lote.centro,raioKm,r.produto,k,FATORES.tortuosidade.valor)} onChange={e=>setAceitesD5(a=>({...a,[chaveLote+'|'+r.produto]:e.target.checked?k:''}))}/> Aceito cenário ilustrativo — fornecedor não verificado; distância estimada, não rota real.</label></details>})}</section></SecaoPainel>
        <SecaoPainel titulo="Transporte"><PainelTransporte materiais={configuracoesTransporte} configs={transportes} mudar={(id,c)=>setTransportes(t=>({...t,[id]:c}))}/>
        <PainelCenarios sistemas={sistemas} edificio={edificio} transportes={transportes} pontos={pontos} raio={raioKm} distancias={distanciasCenario} temLote={lote!==null}/></SecaoPainel>
        <SecaoPainel titulo="Indicadores"><PainelIndicadores resultados={resultados} sistemas={sistemas} aceite={aceiteIndicadores} setAceite={setAceiteIndicadores}/></SecaoPainel>
        <SecaoPainel titulo="Comparação de terrenos"><PainelComparacao salvos={terrenosComparacao} setSalvos={setTerrenosComparacao} lote={lote} pontos={todosPontos} distancias={distanciasCenario} hipoteses={{edificio,transportes,aceite:aceiteIndicadores,alternativas:{},raio:raioKm}} pronto={!!lote&&estadoBase.tipo==='pronta'&&!estadoRotas.calculando} fonteBase={estadoBase.tipo==='pronta'?estadoBase.extraidoEm:'pendente'} ids={configuracoesTransporte.map(c=>c.id)}/></SecaoPainel>
        <SecaoPainel titulo="Exportações"><PainelExportarTerreno lote={lote} desenhando={desenhando} rotas={rotasNoMapa} calculandoRotas={estadoRotas.calculando} erroRotas={estadoRotas.erro}/><PainelExportacoes pronto={!!lote&&!desenhando&&!estadoRotas.calculando&&estadoBase.tipo==='pronta'} capturar={async(ajustar)=>{if(!mapa.current)throw new Error('Mapa indisponível.');return mapa.current.capturar2D(ajustar)}} dados={lote?{lote,endereco,edificio,pontos,sistemas,resultados,transportes,aceite:aceiteIndicadores,rotas:rotasVisiveis,raio:raioKm,fonteBase:estadoBase.tipo==='pronta'?estadoBase.extraidoEm:'pendente',premissas,sistemaMapa,modoCor,dominio,unidadeMapa,filtros:filtrosVisuais}:null}/></SecaoPainel>
        <SecaoPainel titulo="Diagramas"><PainelDiagramas sistemas={sistemas} resultados={resultados} pontos={pontos}/></SecaoPainel>
        <SecaoPainel titulo="Resultados"><PainelResultado
          temLote={lote !== null}
          sistemas={sistemas}
          resultados={resultados}
          edificio={edificio}
          destaque={destaque}
          pontos={pontos}
          premissas={premissas}
          haNaoVerificados={haNaoVerificados}
        /></SecaoPainel>
      </aside>
    </div>
  )
}

export default App
