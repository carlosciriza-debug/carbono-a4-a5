import type { ConfigTransporte, Transportes } from '../compartilhado/terreno'
import { PADRAO, VEICULOS, fatorTransporte, teto, fator } from './transporte'
type Props={materiais:{id:string;nome:string}[]; configs:Transportes; mudar:(id:string,c:ConfigTransporte)=>void}
export function PainelTransporte({materiais,configs,mudar}:Props){
 return <section className="secao"><h2>Transporte — F10</h2><p className="dica">Cenários WTW não verificados. O legado conserva a base anterior (CO₂); não comparar diretamente fronteiras diferentes.</p>
 {materiais.map(m=>{
 const c=configs[m.id]??PADRAO,info=fatorTransporte(c)
 const set=(p:Partial<ConfigTransporte>)=>mudar(m.id,{...c,...p})
 return <details key={m.id}><summary>{m.nome} — {c.modo}</summary>
 <label>Modo <select value={c.modo} onChange={e=>set({modo:e.target.value as ConfigTransporte['modo'],retorno:'agregado',aceitarCenario:false})}><option value="legado">Rodoviário legado</option><option value="rodoviario">Rodoviário WTW</option><option value="ferroviario">Ferroviário</option><option value="hidroviario">Hidroviário</option><option value="cabotagem">Cabotagem</option></select></label>
 {c.modo==='rodoviario'&&<>
 <label>Energia <select value={c.energia} onChange={e=>set({energia:e.target.value as ConfigTransporte['energia'],veiculo:e.target.value==='eletrico'?'edelivery':'2c',retorno:'agregado'})}><option value="diesel">Diesel B15</option><option value="eletrico">Elétrico — cenário</option><option value="gnv" disabled>GNV — sem fonte compatível</option><option value="biometano" disabled>Biometano — sem fonte compatível</option></select></label>
 <label>Veículo <select value={c.veiculo} onChange={e=>set({veiculo:e.target.value,cargaT:null,volumeUtilM3:null,densidadeCargaTM3:null,retorno:'agregado'})}>{VEICULOS.filter(v=>c.energia==='eletrico'?v.id==='edelivery':v.id!=='edelivery').map(v=><option key={v.id} value={v.id}>{v.nome}</option>)}</select></label>
 {c.energia==='diesel'&&<label>Carga efetiva (t) <input type="number" min="0" step="any" max={teto(c.veiculo)??undefined} value={c.cargaT??''} onChange={e=>set({cargaT:e.target.value===''?null:Number(e.target.value)})}/>{teto(c.veiculo)!==null&&<small> Teto teórico: {teto(c.veiculo)} t (não é carga efetiva).</small>}</label>}
 {c.energia==='diesel'&&<><label>Volume útil do implemento (m³, opcional) <input type="number" min="0" step="any" value={c.volumeUtilM3??''} onChange={e=>set({volumeUtilM3:e.target.value===''?null:Number(e.target.value)})}/></label><label>Densidade da carga (t/m³, opcional) <input type="number" min="0" step="any" value={c.densidadeCargaTM3??''} onChange={e=>set({densidadeCargaTM3:e.target.value===''?null:Number(e.target.value)})}/></label><p className="dica">Sem ambos os dados, limite volumétrico não conferido. Confirme capacidade e operação reais.</p></>}
 {c.energia==='eletrico'&&<p className="dica">Carga média 4,42 t na frota estudada; capacidade útil de materiais pendente.</p>}
 <label>Retorno vazio <select value={c.retorno} onChange={e=>set({retorno:e.target.value as ConfigTransporte['retorno']})}><option value="agregado">Sem ajuste adicional (regime agregado/desconhecido)</option>{['0','33','100'].map(x=><option key={x} value={x} disabled={c.veiculo!=='santos'}>{x}% {c.veiculo!=='santos'?'— sem fonte compatível':''}</option>)}</select></label>
 </>}
 {c.modo!=='legado'&&c.modo!=='rodoviario'&&<>
 <label>Distância informada (km) <input type="number" min="0" step="any" value={c.distanciaKm??''} onChange={e=>set({distanciaKm:e.target.value===''?null:Number(e.target.value)})}/></label>
 <label>Grupo de carga <select value={c.grupo} onChange={e=>set({grupo:e.target.value as ConfigTransporte['grupo']})}><option value="cg">Carga geral</option><option value="gsna">Granel sólido não agrícola</option><option value="gsa">Granel sólido agrícola</option><option value="gl">Granel líquido</option></select></label>
 {c.modo==='hidroviario'&&<label>Restrição <select value={c.restricao} onChange={e=>set({restricao:e.target.value as ConfigTransporte['restricao']})}><option value="baixa">Baixa</option><option value="media">Média</option><option value="alta">Alta</option></select></label>}
 <p className="dica">Energia: {c.modo==='ferroviario'?'B15 (cenário)':c.modo==='cabotagem'?'HFO + MDO (proxy)':'MDO (proxy)'}. Sem rota automática; sem retorno adicional.</p>
 </>}
 {c.modo!=='legado'&&<><label><input type="checkbox" checked={c.aceitarCenario} onChange={e=>set({aceitarCenario:e.target.checked})}/> Usar cenário ilustrativo não verificado</label><p className="dica">{info.ef===null?'Pendente':info.ef.toPrecision(6)+' kgCO₂e/t·km'} — {info.motivo}</p>{info.ids.map(id=>{const f=fator(id);return f&&<p key={id} className="fonte">{f.fonte} ({f.ano??'s.d.'}), {f.pagina} — {f.url}</p>})}</>}
 </details>})}</section>
}
