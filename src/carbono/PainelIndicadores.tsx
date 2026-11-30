import {useState} from 'react'
import type {ResultadoSistema,ConfigTransporte} from '../compartilhado/terreno'
import type {Sistema} from './calculo'
import {D6,CHAVES,SEM_ACEITE,calcularIndicadores,subtotalIndicadores,type AceiteD6} from './indicadores'
const NOMES={energia:'Energia final (MJ)',frete:'Piso de frete (R$)',nox:'NOx (kg)',mpComb:'MP combustão (kg)'}
const fmt=(v:number|null)=>v===null?'Pendente':v.toLocaleString('pt-BR',{maximumFractionDigits:4})
export function PainelIndicadores({resultados,sistemas,configs}:{resultados:ResultadoSistema[];sistemas:Sistema[];configs:Record<string,ConfigTransporte>}){
 const [aceite,setAceite]=useState<AceiteD6>(SEM_ACEITE)
 if(!resultados.length)return null
 return <section className="secao"><h2>F12 · Energia, frete e poluentes</h2><p className="aviso-forte">D6 R00 — cenários não verificados. Sem seleção automática. Resultados parciais não são totais completos.</p>
 <label><input type="checkbox" checked={aceite.energia} onChange={e=>setAceite(a=>({...a,energia:e.target.checked}))}/> Aceito energia final B15 / cenário elétrico com perda 10% nas configurações compatíveis.</label>
 <label><input type="checkbox" checked={aceite.frete} onChange={e=>setAceite(a=>({...a,frete:e.target.checked}))}/> Confirmo enquadramento de carga geral, tabela A, 2 eixos, contratação exclusiva; piso histórico SUROC 22/2026, sem pedágio ou retorno obrigatório. Não é preço atual.</label>
 <label><input type="checkbox" checked={aceite.poluentes} onChange={e=>setAceite(a=>({...a,poluentes:e.target.checked}))}/> Aceito proxy provisória 2C / semipesado ano-modelo 2024, somente escapamento.</label>
 {resultados.map((r,i)=>{const s=sistemas[i];if(!s)return null;const linhas=r.detalhamento.map(d=>{const mat=s.materiais.find(m=>m.nome===d.material);const id=d.modulo==='A5 terra'?'solo':mat?(d.modulo==='A4'?mat.id:'residuo:'+mat.id):'';return calcularIndicadores(d,configs[id],aceite)});return <details key={s.id}><summary>{s.nome}</summary>{(['A4','A5'] as const).map(mod=>{const subset=linhas.filter((_,j)=>mod==='A4'?r.detalhamento[j].modulo==='A4':r.detalhamento[j].modulo!=='A4');return <div key={mod}><strong>{mod} — transporte</strong>{CHAVES.map(k=>{const t=subtotalIndicadores(subset,k);return <p key={k}>{NOMES[k]}: {fmt(t.valor)} {t.pendentes>0?' · subtotal parcial / '+t.pendentes+' pendências':''}</p>})}</div>})}<div className="tabela-rolagem"><table className="detalhamento"><thead><tr><th>Material / módulo / rota</th>{CHAVES.map(k=><th key={k}>{NOMES[k]}</th>)}</tr></thead><tbody>{linhas.map((l,j)=><tr key={j}><td>{r.detalhamento[j].material} · {r.detalhamento[j].modulo} · {r.detalhamento[j].pontoId??'sem ID'}<br/>{l.avisos.join(' ')}</td>{CHAVES.map(k=><td key={k}>{fmt(l[k])}</td>)}</tr>)}</tbody></table></div></details>})}
 <details><summary>Fontes e premissas D6</summary>{Object.values(D6).map(f=><p key={f.id}>{f.id}: {f.valor} {f.unidade} — {f.fonte} ({f.ano}); não verificado.</p>)}<p>Outras tecnologias, tarifas, desgaste, energia primária e canteiro permanecem pendentes. Não somar espécies de poluentes.</p></details></section>
}
