import {useState} from 'react'
import dados from '../dados-fixos/d5-registro.json'
export function PainelRegistroD5(){
 const [busca,setBusca]=useState('')
 const lista=dados.filter(r=>[r.nome,r.material,r.unidade_id].join(' ').toLocaleLowerCase('pt-BR').includes(busca.toLocaleLowerCase('pt-BR')))
 return <details><summary>Registro de pesquisa D5.7 — {dados.length} registros</summary><p>Índice de elegibilidade da entrega R01. Nenhum registro autorizado para seleção automática. Não é cadastro operacional nem confirmação de licença. Evidências completas permanecem no pacote D5 original.</p><label>Buscar por nome, ID ou material <input value={busca} onChange={e=>setBusca(e.target.value)}/></label><p>{lista.length} registros</p><div style={{maxHeight:300,overflow:'auto'}}>{lista.map(r=><p key={r.unidade_id+':'+r.material}><strong>{r.nome}</strong> · {r.material} · {r.status_original} · cenário: {r.cenario_referencia} · seleção automática: {r.selecao_automatica}</p>)}</div></details>
}
