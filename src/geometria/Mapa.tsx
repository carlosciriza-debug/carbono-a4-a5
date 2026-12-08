import 'maplibre-gl/dist/maplibre-gl.css'
import {
  type GeoJSONSource,
  Map as MapaMapLibre,
  NavigationControl,
  Popup,
  ScaleControl,
  setWorkerUrl,
} from 'maplibre-gl'
import urlWorkerMapLibre from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { type Ref, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { TerraDraw, TerraDrawPolygonMode, TerraDrawSelectMode, type GeoJSONStoreFeatures } from 'terra-draw'
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter'
import type { Feature, FeatureCollection, LineString, Point, Polygon, Position } from 'geojson'
import { CATEGORIA_POR_ID } from '../compartilhado/categorias'
import type { Ponto } from '../compartilhado/terreno'
import { calcularLote, type Lote } from './lote'
import type { ResultadoBusca } from './busca'
import { instalarContexto3D } from '../visualizacao/contexto3d'
import {colunas,unidadeRotas} from '../visualizacao/diagramas'
import { cadastrado } from '../dados/elegibilidade'

// Mapa base aberto, sem chave. A atribuição ao OpenStreetMap é adicionada pelo MapLibre.
const ESTILO_MAPA = 'https://tiles.openfreemap.org/styles/positron'
const CENTRO_BRASIL: [number, number] = [-51.9, -14.2]

const PRETO = '#000000'

// O MapLibre monta o endereço do worker em tempo de execução, e o Vite não o inclui no build.
// Importar com ?url faz o Vite copiar o arquivo e devolver o endereço final.
setWorkerUrl(urlWorkerMapLibre)

export type ControleMapa = {
  capturar2D: (ajustar?:boolean) => Promise<import('../painel/exportacoes').CapturaMapa>
  irPara: (resultado: ResultadoBusca) => void
  desenharLote: () => void
  apagarLote: () => void
}

/** Rota pronta para desenhar, com o que aparece ao passar o cursor. */
export type RotaNoMapa = {
  categoria: string
  cor: string
  nomePonto: string
  distanciaKm: number
  estimada: boolean
  /** Peso da rota no total A4 + A5 de cada sistema, já em texto. */
  peso: string
  categoriaId?: Ponto['categoria']
  massaT?: number|null
  carbono?: number|null
  unidadeCarbono?: string
  pontoId?:string
  esquematica?:boolean
  rotulo?:string
  geometria: Feature<LineString>
}

type Props = {
  ref?: Ref<ControleMapa>
  pontos: Ponto[]
  rotas: RotaNoMapa[]
  /** Quando verdadeiro, o próximo clique no mapa escolhe o local de um fornecedor próprio. */
  escolhendoLocal: boolean
  aoEscolherLocal: (coordenadas: Position) => void
  aoAlternarPonto: (id: string) => void
  aoMudarLote: (lote: Lote | null) => void
  aoMudarDesenho: (desenhando: boolean) => void
}

function colecaoDePontos(pontos: Ponto[]): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: pontos.map((p) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: p.coordenadas },
      properties: {
        id: p.id,
        nome: p.nome ?? 'Sem nome',
        cor: CATEGORIA_POR_ID[p.categoria].cor,
        letra: CATEGORIA_POR_ID[p.categoria].letra,
        categoria: CATEGORIA_POR_ID[p.categoria].nome,
        ativo: p.ativo,
        proprio: p.origem === 'usuario',
        tipo:p.tipo??'nao_classificado',
        cadastrado:cadastrado(p),
        icone:p.categoria,
      },
    })),
  }
}

function colecaoDeRotas(rotas: RotaNoMapa[]): FeatureCollection<LineString> {
  return {
    type: 'FeatureCollection',
    features: rotas.map((r) => ({
      ...r.geometria,
      properties: {
        categoria: r.categoria,
        cor: r.cor, corMaterial:r.categoriaId?CATEGORIA_POR_ID[r.categoriaId].cor:r.cor,
        nomePonto: r.nomePonto,
        distanciaKm: r.distanciaKm,
        estimada: r.estimada||!!r.esquematica,
        rotulo:r.rotulo??((r.estimada?'≈ ':'')+r.distanciaKm.toLocaleString('pt-BR',{maximumFractionDigits:1})+' km'),
        massa:r.massaT??null, carbono:r.carbono??null, unidade:r.unidadeCarbono??'',
        peso: r.peso,
      },
    })),
  }
}

function atualizarExtensoes(m:MapaMapLibre|null,modo:'2d'|'contexto'|'rotas'|'rotas-carbono'|'carbono',rotas:RotaNoMapa[],pontos:Ponto[]){
 if(!m?.getLayer('rotas-estrada')||!m.getLayer('carbono3d-volumes'))return
 const carbono=modo==='rotas-carbono'&&!!unidadeRotas(rotas);const proporcional=modo==='rotas'||carbono;const campo=carbono?'carbono':'massa';const max=Math.max(0,...rotas.map(r=>(carbono?r.carbono:r.massaT)??0));for(const [id,w] of [['rotas-estrada',2.5],['rotas-estimadas',1.25]] as const){m.setPaintProperty(id,'line-width',proporcional&&max>0?['case',['>', ['to-number',['get',campo],0],0],['*',12/max,['to-number',['get',campo],0]],w]:w);m.setPaintProperty(id,'line-color',['get',proporcional?'corMaterial':'cor'])}
 const fonte=m.getSource('carbono3d') as GeoJSONSource;fonte.setData(modo==='carbono'&&unidadeRotas(rotas)?colunas(rotas,pontos,40075016.686*Math.cos(m.getCenter().lat*Math.PI/180)/(512*2**m.getZoom())):{type:'FeatureCollection',features:[]});for(const id of ['carbono3d-volumes','carbono3d-rotulos'])m.setLayoutProperty(id,'visibility',modo==='carbono'?'visible':'none')
}
function textoRota(p: Record<string, unknown>): HTMLElement {
  const caixa = document.createElement('div')
  caixa.className = 'popup-ponto'
  const titulo = document.createElement('strong')
  titulo.textContent = String(p.categoria)
  const linhas = [
    String(p.nomePonto),
    `${Number(p.distanciaKm).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km${p.estimada ? ' (estimado)' : ' por estrada'}`,
    String(p.peso),
    p.massa==null?'Massa pendente':String(p.massa)+' t',
    p.carbono==null?'Carbono pendente':String(p.carbono)+' '+String(p.unidade),
  ].map((t) => {
    const linha = document.createElement('p')
    linha.textContent = t
    return linha
  })
  caixa.append(titulo, ...linhas)
  return caixa
}

function conteudoPopup(propriedades: Record<string, unknown>, aoAlternar: () => void): HTMLElement {
  const caixa = document.createElement('div')
  caixa.className = 'popup-ponto'
  const nome = document.createElement('strong')
  nome.textContent = String(propriedades.categoria)
  const detalhe = document.createElement('p')
  detalhe.textContent = `${propriedades.nome}${propriedades.proprio ? ' · fornecedor próprio' : ' · OpenStreetMap'}`
  detalhe.textContent += ' · '+String(propriedades.tipo)+' · '+(propriedades.cadastrado?'cadastrado':'não conferido')
  const botao = document.createElement('button')
  botao.type = 'button'
  botao.textContent = propriedades.ativo ? 'Desligar' : 'Ligar'
  botao.addEventListener('click', aoAlternar)
  const simbolo=document.createElement('img');simbolo.width=34;simbolo.height=34;simbolo.alt=String(propriedades.tipo);simbolo.src=import.meta.env.BASE_URL+'simbolos/'+String(propriedades.tipo)+'.svg';caixa.append(simbolo,nome, detalhe, botao)
  return caixa
}

export function Mapa({ ref, pontos, rotas, escolhendoLocal, aoEscolherLocal, aoAlternarPonto, aoMudarLote, aoMudarDesenho }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const mapa = useRef<MapaMapLibre | null>(null)
  const desenho = useRef<TerraDraw | null>(null)
  const loteId = useRef<string | number | null>(null)

  // Guarda os callbacks atuais sem recriar o mapa.
  const callbacks = useRef({ aoMudarLote, aoMudarDesenho, aoEscolherLocal, aoAlternarPonto })
  const escolhendo = useRef(escolhendoLocal)
  useLayoutEffect(() => {
    callbacks.current = { aoMudarLote, aoMudarDesenho, aoEscolherLocal, aoAlternarPonto }
    escolhendo.current = escolhendoLocal
  })

  useEffect(() => {
    const tela = mapa.current?.getCanvas()
    if (tela) tela.style.cursor = escolhendoLocal ? 'crosshair' : ''
  }, [escolhendoLocal])

  const modo3d=useRef<'2d'|'contexto'|'rotas'|'rotas-carbono'|'carbono'>('2d')
  const rotasAtuais = useRef(rotas)
  useEffect(() => {
    rotasAtuais.current = rotas
    const fonte = mapa.current?.getSource('rotas') as GeoJSONSource | undefined
    fonte?.setData(colecaoDeRotas(rotas));atualizarExtensoes(mapa.current,modo3d.current,rotas,pontos)
  }, [rotas,pontos])

  const pontosAtuais = useRef(pontos)
  useEffect(() => {
    pontosAtuais.current = pontos
    const fonte = mapa.current?.getSource('pontos') as GeoJSONSource | undefined
    fonte?.setData(colecaoDePontos(pontos))
  }, [pontos])

  useEffect(() => {
    const m = new MapaMapLibre({
      container: container.current!,
      style: ESTILO_MAPA,
      center: CENTRO_BRASIL,
      zoom: 3.5,
    })
    m.addControl(new NavigationControl({ visualizePitch: true }), 'top-right')
    m.addControl(new ScaleControl({ unit: 'metric' }), 'bottom-left')
    mapa.current = m

    m.on('load', () => {
      instalarContexto3D(m,modo=>{modo3d.current=modo;atualizarExtensoes(m,modo,rotasAtuais.current,pontosAtuais.current)})
      // Rotas abaixo dos pontos; linha tracejada quando a distância é estimada.
      m.addSource('rotas', { type: 'geojson', data: colecaoDeRotas(rotasAtuais.current) })
      for (const [id, estimada] of [
        ['rotas-estrada', false],
        ['rotas-estimadas', true],
      ] as const) {
        m.addLayer({
          id,
          type: 'line',
          source: 'rotas',
          filter: ['==', ['get', 'estimada'], estimada],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ['get', 'cor'],
            'line-width': estimada?1.25:2.5,
            'line-opacity': 0.85,
            ...(estimada ? { 'line-dasharray': [4, 3] } : {}),
          },
        })
      }
      m.addLayer({id:'rotas-rotulos',type:'symbol',source:'rotas',layout:{'symbol-placement':'line-center','text-keep-upright':true,'text-field':['get','rotulo'],'text-font':['Noto Sans Bold'],'text-size':12},paint:{'text-color':'#000000','text-halo-color':'#ffffff','text-halo-width':2}})
      m.addSource('carbono3d',{type:'geojson',data:{type:'FeatureCollection',features:[]}});m.addLayer({id:'carbono3d-volumes',type:'fill-extrusion',source:'carbono3d',layout:{visibility:'none'},paint:{'fill-extrusion-height':['get','altura'],'fill-extrusion-color':['get','cor'],'fill-extrusion-opacity':0.8}});m.addLayer({id:'carbono3d-rotulos',type:'symbol',source:'carbono3d',layout:{visibility:'none','text-field':['get','rotulo'],'text-size':12,'text-font':['Noto Sans Bold']},paint:{'text-color':'#222','text-halo-color':'#fff','text-halo-width':2}});m.on('zoomend',()=>atualizarExtensoes(m,modo3d.current,rotasAtuais.current,pontosAtuais.current));
      const dicaRota = new Popup({ closeButton: false, closeOnClick: false, offset: 8 })
      for (const camada of ['rotas-estrada', 'rotas-estimadas']) {
        m.on('mousemove', camada, (e) => {
          const [rota] = e.features ?? []
          if (!rota) return
          m.getCanvas().style.cursor = escolhendo.current ? 'crosshair' : 'pointer'
          dicaRota.setLngLat(e.lngLat).setDOMContent(textoRota(rota.properties)).addTo(m)
        })
        m.on('mouseleave', camada, () => {
          m.getCanvas().style.cursor = escolhendo.current ? 'crosshair' : ''
          dicaRota.remove()
        })
      }

      // Pontos de fornecedores, abaixo do lote (as camadas do Terra Draw entram depois).
      m.addSource('pontos', { type: 'geojson', data: colecaoDePontos(pontosAtuais.current) })
      m.addLayer({
        id: 'pontos-circulo',
        type: 'circle',
        source: 'pontos',
        paint: {
          'circle-radius': 17,
          'circle-color': ['get', 'cor'],
          'circle-opacity': ['case', ['get', 'ativo'], 1, 0.27],
          // Fornecedor próprio ganha contorno preto para se distinguir dos pontos do OpenStreetMap.
          'circle-stroke-color': ['case', ['get', 'proprio'], PRETO, '#ffffff'],
          'circle-stroke-width': ['case', ['get', 'cadastrado'], 4, ['get', 'proprio'], 2.5, 1.5],
          'circle-stroke-opacity': ['case', ['get', 'ativo'], 1, 0.4],
        },
      })
      m.addLayer({
        id: 'pontos-letra',
        type: 'symbol',
        source: 'pontos',
        layout: {
          'text-field': ['case',['get','cadastrado'],'✓',['get','ativo'],'','/'],
          'text-offset': [0.9,0.9],
          'text-font': ['Noto Sans Bold'],
          'text-size': 13,
          'text-allow-overlap': false,
          'text-ignore-placement': false,
        },
        paint: { 'text-color': '#ffffff', 'text-opacity': ['case', ['get', 'ativo'], 1, 0.6] },
      })

      // SVGs fornecidos por Stan; fallback para letras se o navegador não carregar.
      for(const id of Object.keys(CATEGORIA_POR_ID)){
        const img=new Image();img.onload=()=>{if(mapa.current!==m)return;const cv=document.createElement('canvas');cv.width=68;cv.height=68;const ctx=cv.getContext('2d');if(!ctx)return;ctx.drawImage(img,0,0,68,68);if(!m.hasImage('material-'+id))m.addImage('material-'+id,ctx.getImageData(0,0,68,68),{pixelRatio:2});};img.src=import.meta.env.BASE_URL+'simbolos/'+id+'.svg'
      }
      m.addLayer({id:'pontos-svg',type:'symbol',source:'pontos',layout:{'icon-image':['concat','material-',['get','icone']],'icon-allow-overlap':false,'icon-ignore-placement':false},paint:{'icon-opacity':['case',['get','ativo'],1,0.27]}})
      const popup = new Popup({ closeButton: true, closeOnClick: true, offset: 12 })

      m.on('click', (e) => {
        if (escolhendo.current) {
          callbacks.current.aoEscolherLocal([e.lngLat.lng, e.lngLat.lat])
          return
        }
        const [ponto] = m.queryRenderedFeatures(e.point, { layers: ['pontos-circulo'] })
        if (!ponto) return
        const propriedades = ponto.properties
        popup
          .setLngLat((ponto.geometry as Point).coordinates as [number, number])
          .setDOMContent(
            conteudoPopup(propriedades, () => {
              callbacks.current.aoAlternarPonto(String(propriedades.id))
              popup.remove()
            }),
          )
          .addTo(m)
      })
      m.on('mouseenter', 'pontos-circulo', () => {
        if (!escolhendo.current) m.getCanvas().style.cursor = 'pointer'
      })
      m.on('mouseleave', 'pontos-circulo', () => {
        if (!escolhendo.current) m.getCanvas().style.cursor = ''
      })

      const td = new TerraDraw({
        adapter: new TerraDrawMapLibreGLAdapter({ map: m }),
        modes: [
          new TerraDrawPolygonMode({
            styles: {
              fillColor: '#E8B923',
              fillOpacity: 0.24,
              outlineColor: '#E8B923',
              outlineWidth: 1,
              closingPointColor: PRETO,
              closingPointOutlineColor: '#ffffff',
            },
          }),
          new TerraDrawSelectMode({
            flags: {
              polygon: {
                feature: {
                  draggable: true,
                  coordinates: { draggable: true, midpoints: true, deletable: true },
                },
              },
            },
            styles: {
              selectedPolygonColor: '#E8B923',
              selectedPolygonFillOpacity: 0.24,
              selectedPolygonOutlineColor: '#E8B923',
              selectedPolygonOutlineWidth: 2,
              selectionPointColor: '#ffffff',
              selectionPointOutlineColor: PRETO,
              selectionPointWidth: 5,
              midPointColor: PRETO,
              midPointOutlineColor: '#ffffff',
            },
          }),
        ],
      })
      td.start()
      td.setMode('select')
      desenho.current = td

      const informarLote = () => {
        const id = loteId.current
        const feicao = id === null ? undefined : td.getSnapshotFeature(id)
        if (feicao?.geometry.type === 'Polygon') {
          callbacks.current.aoMudarLote(calcularLote(feicao as GeoJSONStoreFeatures as Feature<Polygon>))
        } else {
          loteId.current = null
          callbacks.current.aoMudarLote(null)
        }
      }

      td.on('finish', (id, contexto) => {
        if (contexto.action === 'draw') {
          // Apenas um lote por vez: o novo substitui o anterior.
          const outros = td.getSnapshot().filter((f) => f.id !== id).map((f) => f.id!)
          if (outros.length) td.removeFeatures(outros)
          loteId.current = id
          td.setMode('select')
          td.selectFeature(id)
          callbacks.current.aoMudarDesenho(false)
        }
        informarLote()
      })

      td.on('change', (ids, tipo) => {
        if (tipo === 'delete' && loteId.current !== null && ids.includes(loteId.current)) {
          informarLote()
        }
      })
    })

    return () => {
      desenho.current?.stop()
      desenho.current = null
      m.remove()
      mapa.current = null
    }
  }, [])

  useImperativeHandle(ref, () => ({
    async capturar2D(ajustar=false){
      const m=mapa.current;if(!m||!m.isStyleLoaded())throw new Error('Mapa ainda não carregado.')
      const anterior={pitch:m.getPitch(),bearing:m.getBearing(),center:m.getCenter(),zoom:m.getZoom()};const td=desenho.current;const id=loteId.current;const feicao=id===null?undefined:td?.getSnapshotFeature(id);const camadas=['contexto-edificacoes-3d','carbono3d-volumes','carbono3d-rotulos'];const vis=camadas.filter(id=>m.getLayer(id)).map(id=>({id,valor:m.getLayoutProperty(id,'visibility')??'visible'}))
      try{for(const {id} of vis)m.setLayoutProperty(id,'visibility','none');for(const [id,w] of [['rotas-estrada',2.5],['rotas-estimadas',1.25]] as const){if(m.getLayer(id)){m.setPaintProperty(id,'line-width',w);m.setPaintProperty(id,'line-color',['get','cor'])}}if(id!==null)td?.deselectFeature(id);m.jumpTo({pitch:0,bearing:0});if(ajustar){const coords=[...rotasAtuais.current.flatMap(r=>r.geometria.geometry.coordinates),...(feicao?.geometry.type==='Polygon'?feicao.geometry.coordinates.flat():[])];if(coords.length){const xs=coords.map(c=>c[0]),ys=coords.map(c=>c[1]);m.fitBounds([[Math.min(...xs),Math.min(...ys)],[Math.max(...xs),Math.max(...ys)]],{padding:Math.min(80,Math.floor(Math.min(m.getCanvas().clientWidth,m.getCanvas().clientHeight)/4)),maxZoom:18,duration:0})}}return await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{m.off('render',render);reject(new Error('Mapa não respondeu à captura.'))},5000);function render(){clearTimeout(timer);try{const origem=m!.getCanvas(),imagem=document.createElement('canvas');imagem.width=origem.width;imagem.height=origem.height;const ctx=imagem.getContext('2d');if(!ctx)throw new Error('Canvas indisponível.');ctx.drawImage(origem,0,0);const larguraCss=origem.clientWidth;const lat=m!.getCenter().lat;const mPorPx=40075016.686*Math.cos(lat*Math.PI/180)/(512*2**m!.getZoom());resolve({imagem,mPorPx,larguraCss})}catch(e){reject(e)}}m.once('render',render);m.triggerRepaint()})}finally{for(const {id,valor} of vis)if(m.getLayer(id))m.setLayoutProperty(id,'visibility',valor);m.jumpTo(anterior);if(id!==null)td?.selectFeature(id);atualizarExtensoes(m,modo3d.current,rotasAtuais.current,pontosAtuais.current)}
    },
    irPara(resultado) {
      const [oeste, sul, leste, norte] = resultado.caixa
      mapa.current?.fitBounds([oeste, sul, leste, norte], { padding: 40, maxZoom: 18 })
    },
    desenharLote() {
      const td = desenho.current
      if (!td) return
      td.clear()
      loteId.current = null
      callbacks.current.aoMudarLote(null)
      td.setMode('polygon')
      callbacks.current.aoMudarDesenho(true)
    },
    apagarLote() {
      const td = desenho.current
      if (!td) return
      td.clear()
      td.setMode('select')
      loteId.current = null
      callbacks.current.aoMudarLote(null)
      callbacks.current.aoMudarDesenho(false)
    },
  }))

  return <div ref={container} className="mapa" />
}
