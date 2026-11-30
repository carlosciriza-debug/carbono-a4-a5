import type {Lote,Ponto,IdCategoria,Rota} from '../compartilhado/terreno'
import type {RotaNoMapa} from './Mapa'
import {CATEGORIA_POR_ID} from '../compartilhado/categorias'
import {linhaReta} from '../dados/rotas'
export function completarRotas(lote:Lote,pontos:Ponto[],rotas:Partial<Record<IdCategoria,Rota>>,calculadas:RotaNoMapa[]):RotaNoMapa[]{
 const resultado=[...calculadas]
 for(const [id,r] of Object.entries(rotas) as [IdCategoria,Rota][]){
 const p=pontos.find(p=>p.id===r.pontoId&&p.ativo);if(!p||resultado.some(a=>a.categoriaId===id&&a.pontoId===p.id))continue
 const c=CATEGORIA_POR_ID[id]
 resultado.push({categoriaId:id,pontoId:p.id,categoria:c.nome,cor:c.cor,nomePonto:p.nome??'Sem nome',distanciaKm:r.distanciaKm,estimada:r.estimada,esquematica:!r.geometria,massaT:null,carbono:null,peso:'Rota exploratória — não representa seleção para inventário de carbono',geometria:r.geometria??linhaReta(id==='residuos'?lote.centro:p.coordenadas,id==='residuos'?p.coordenadas:lote.centro)})
 }return resultado
}
