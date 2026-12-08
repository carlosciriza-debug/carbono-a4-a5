import type {Lote,Edificio,Ponto,ResultadoSistema,Transportes} from '../compartilhado/terreno'
import type {Sistema} from '../carbono/calculo'
import type {Premissa} from '../carbono/resultado'
import type {RotaNoMapa} from '../geometria/Mapa'
import {CATEGORIAS} from '../compartilhado/categorias'
import {FATORES} from '../compartilhado/fatores'
import {D6,ENERGIA_MODAL,FRETE_A,type AceiteD6} from '../carbono/indicadores'
import {REFERENCIAS,chaveReferencia} from '../dados/referenciaD5'
import {RAMPAS} from '../geometria/estiloMapa'
export type DadosExportacao={lote:Lote;endereco:string;edificio:Edificio;pontos:Ponto[];sistemas:Sistema[];resultados:ResultadoSistema[];transportes:Transportes;aceite:AceiteD6;rotas:RotaNoMapa[];raio:number;fonteBase:string;premissas:Premissa[];sistemaMapa:string;modoCor:string;dominio:[number,number]|null;unidadeMapa:string;filtros:unknown}
export const AVISO='Fatores não verificados; inventário parcial. CO₂ e CO₂e não são somados. Cenário ilustrativo não é cotação nem validação ambiental.'
const nomePonto=(d:DadosExportacao,id:string|null)=>id?d.pontos.find(p=>p.id===id)?.nome??REFERENCIAS.find(r=>'d5/'+chaveReferencia(r)===id)?.nome??id:''
const celula=(v:unknown)=>v==null?'Pendente':String(v).replace(/[\t\r\n]+/g,' ').replace(/^[=+@-](?=\D)/,"'$&")
export function tabelaDistancias(d:DadosExportacao,indicadores=false){
 const extras=['Energia final (MJ)','Piso histórico de frete (R$)','NOx (kg)','MP combustão (kg)','Ressalvas D6'];
 return [['Sistema','Módulo','Material','Origem/destino','ID','km','Distância','Massa (t)','Emissão','Unidade',...(indicadores?extras:[])],...d.resultados.flatMap((r,i)=>r.detalhamento.flatMap((l,j)=>{if(l.modulo==='A5 escavação')return [];const v=r.indicadores?.linhas[j];return [[d.sistemas[i]?.nome,l.modulo,l.material,nomePonto(d,l.pontoId),l.pontoId,l.distanciaKm,l.distanciaInformada?'Informada':l.estimada?'Estimada':l.distanciaKm===null?'Pendente':'OSRM',l.massaT,l.kgCO2e,l.unidadeEmissao,...(indicadores?[v?.energia,v?.frete,v?.nox,v?.mpComb,v?.avisos.join('; ')]:[])]]}))].map(l=>l.map(celula).join('\t')).join('\n')
}
export function enderecoLegivel(raw:string){if(!raw)return '';try{const r=JSON.parse(raw);return typeof r?.nome==='string'?r.nome:''}catch{return raw.trim().startsWith('{')?'':raw}}
export function objetoResultado(d:DadosExportacao,data:string){
 const ids=new Set(d.resultados.flatMap(r=>r.detalhamento.map(l=>l.pontoId)).filter(Boolean))
 return {schema:'carbonroute-f08-v1',data,endereco:enderecoLegivel(d.endereco),cenario:'Base — configuração F10 atual',aviso:AVISO,lote:d.lote,edificio:d.edificio,raioKm:d.raio,fonteBase:d.fonteBase,pontosUsados:d.pontos.filter(p=>ids.has(p.id)),referenciasIlustrativas:REFERENCIAS.filter(r=>ids.has('d5/'+chaveReferencia(r))),transporte:d.transportes,aceiteD6:d.aceite,fatores:FATORES,fatoresD6:{D6,ENERGIA_MODAL,FRETE_A},sistemas:d.sistemas,resultados:Object.fromEntries(d.sistemas.map((s,i)=>[s.id,d.resultados[i]])),rotasMapa:d.rotas,visualizacao:{sistema:d.sistemaMapa,modo:d.modoCor,dominio:d.dominio,unidade:d.unidadeMapa,filtros:d.filtros},premissas:d.premissas,nota:'Rotas no mapa limitadas ao sistema e filtros exibidos. Distâncias calculadas por material no detalhamento. Geometria esquemática não é trajeto rodoviário.'}
}
export function baixar(blob:Blob,nome:string){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
export function escalaLegivel(mPorPx:number,maxPx=200){if(!Number.isFinite(mPorPx)||mPorPx<=0)return null;const max=mPorPx*maxPx;const pot=10**Math.floor(Math.log10(max));const metros=[5,2,1].map(n=>n*pot).find(n=>n<=max)??pot;return {metros,pixels:metros/mPorPx,rotulo:metros>=1000?metros/1000+' km':metros+' m'}}
export type CapturaMapa={imagem:HTMLCanvasElement;mPorPx:number;larguraCss:number}
export const fmt=(v:number|null|undefined)=>v==null||!Number.isFinite(v)?'Pendente':v!==0&&Math.abs(v)<0.000001?v.toExponential(4).replace('.',','):v.toLocaleString('pt-BR',{maximumFractionDigits:6})
export function linhasResumo(d:DadosExportacao){
 return d.resultados.flatMap((r,i)=>[d.sistemas[i]?.nome??'Sistema',...(r.subtotais??[]).map(t=>t.modulo+' '+t.unidade+': '+fmt(t.valor)+' (parcial)'),...(r.indicadores?.subtotais??[]).map(t=>t.modulo+' '+({energia:'MJ',frete:'R$ piso frete',nox:'kg NOx',mpComb:'kg MP combustão'}[t.indicador])+': '+fmt(t.valor)+(t.pendentes?' · '+t.pendentes+' pend.':'')),r.pendencias.length+' pendências de carbono'])
}
export function montarPrancha(d:DadosExportacao,c:CapturaMapa,data:string,altaResolucao=false){
 const canvas=document.createElement('canvas');const escalaImagem=altaResolucao?2:1;canvas.width=1800*escalaImagem;canvas.height=1273*escalaImagem
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas indisponível.')
 ctx.scale(escalaImagem,escalaImagem);ctx.fillStyle='#fff';ctx.fillRect(0,0,1800,1273);ctx.fillStyle='#242424';ctx.font='600 32px Arial';ctx.fillText('CarbonRoute | A4 + A5',48,60);ctx.font='18px Arial'
 const texto=(t:string,x:number,y:number,w:number,step=24,max=3)=>{const palavras=t.split(/\s+/);let l='',n=0;for(const p of palavras){if(ctx.measureText(l+' '+p).width>w&&l){ctx.fillText(l,x,y+n*step);n++;l=p;if(n===max){ctx.fillText('…',x,y+(max-1)*step);return y+max*step}}else l+=(l?' ':'')+p}if(l&&n<max)ctx.fillText(l,x,y+n*step);return y+(n+1)*step}
 texto(enderecoLegivel(d.endereco)||'Centro do lote: '+d.lote.centro.join(', '),48,93,1660,22,1)
 ctx.fillText(data.slice(0,10)+' | Cenário base | '+fmt(d.edificio.areaConstruidaM2)+' m² construídos | raio '+d.raio+' km',48,120)
 const mw=1120,mh=770,ratio=Math.min(mw/c.imagem.width,mh/c.imagem.height),w=c.imagem.width*ratio,h=c.imagem.height*ratio,x=48+(mw-w)/2,y=150+(mh-h)/2
 ctx.fillStyle='#f3f3f3';ctx.fillRect(48,150,mw,mh);ctx.drawImage(c.imagem,x,y,w,h);ctx.fillStyle='#242424';ctx.font='bold 24px Arial';ctx.fillText('↑ N',x+16,y+32);ctx.font='16px Arial'
 const escala=escalaLegivel(c.mPorPx*c.larguraCss/w,180);if(escala){ctx.fillStyle='#fff';ctx.fillRect(x+12,y+h-58,escala.pixels+28,48);ctx.fillStyle='#242424';ctx.fillRect(x+24,y+h-22,escala.pixels,5);ctx.fillText(escala.rotulo,x+24,y+h-30)}
 ctx.fillStyle='#242424';ctx.font='16px Arial';ctx.fillText('© OpenStreetMap contributors | OpenFreeMap | escala local aproximada no centro',48,946)
 let ly=165;ctx.font='bold 23px Arial';ctx.fillText('Legenda do mapa',1200,ly);ly+=34;ctx.font='17px Arial'
 for(const cat of CATEGORIAS){ctx.fillStyle=cat.cor;ctx.beginPath();ctx.arc(1211,ly-6,10,0,Math.PI*2);ctx.fill();ctx.fillStyle='#242424';ly=texto(cat.nome,1233,ly,505,20,2)+8}
 ly=texto('○ Mapeado · ✓ Cadastrado · contorno próprio · / Inativo',1200,ly+10,550,22,2)+8
 ly=texto('Fabricante / distribuidor / revenda / não identificado',1200,ly,550,22,2)+8
 ly=texto('Linha contínua: estrada. Tracejada: estimada ou esquemática. Amarelo: lote.',1200,ly,550,22,3)+8
 ly=texto('Sistema: '+d.sistemaMapa+' | Colorir por: '+d.modoCor,1200,ly,550,22,2)+8
 if(d.modoCor!=='material'&&d.dominio){for(const cat of CATEGORIAS){const g=ctx.createLinearGradient(1200,0,1430,0);RAMPAS[cat.id].forEach((c,i)=>g.addColorStop(i/4,c));ctx.fillStyle=g;ctx.fillRect(1200,ly,230,8);ly+=12}ctx.fillStyle='#242424';ly=texto(fmt(d.dominio[0])+' – '+fmt(d.dominio[1])+' '+d.unidadeMapa+' | cinza: pendente',1200,ly+14,550,22,2)+8}
 ctx.fillStyle='#242424';ctx.font='bold 19px Arial';ctx.fillText('Resultados parciais — sistema exibido',1200,ly);ly+=27;ctx.font='16px Arial'
 const i=d.sistemas.findIndex(s=>s.id===d.sistemaMapa);const r=d.resultados[i];if(r){for(const t of r.subtotais??[]){ctx.fillText(t.modulo+' '+t.unidade+': '+fmt(t.valor)+' (parcial)',1200,ly);ly+=22}for(const t of r.indicadores?.subtotais??[]){if(ly>920){ctx.fillText('Demais indicadores: JSON / TSV',1200,ly);break;}ctx.fillText(t.modulo+' '+({energia:'MJ',frete:'R$ frete',nox:'kg NOx',mpComb:'kg MP'}[t.indicador])+': '+fmt(t.valor)+(t.pendentes?' (parcial)':''),1200,ly);ly+=22}}
 ctx.strokeStyle='#ddd';ctx.beginPath();ctx.moveTo(48,970);ctx.lineTo(1752,970);ctx.stroke();ctx.font='bold 20px Arial';ctx.fillText('Premissas e limites',48,1002);ctx.font='17px Arial';let py=1032;for(const t of [AVISO,'Mapa: extensão e filtros atuais; parcelas não visíveis não são excluídas do cálculo. Fatores completos e pendências no JSON acompanhante.','A4: massa entregue. A5 parcial: resíduos, terra e escavação. Referências D5 não verificadas; distâncias manuais ou estimadas identificadas no JSON.', 'Fonte base: '+d.fonteBase])py=texto(t,48,py,1700,22,2)+8
 return canvas
}
