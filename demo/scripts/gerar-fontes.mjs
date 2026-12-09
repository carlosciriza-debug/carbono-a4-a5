// Gera demo/data/SOURCES.md: cada número do vídeo R04, com a fonte e a data da gravação.
// Os valores vêm dos arquivos marcas*.json, lidos da tela da ferramenta por demo/video/gravar.mjs.
import { readFile, writeFile } from 'node:fs/promises'

const ler = async (n) => JSON.parse(await readFile(new URL(`../data/${n}`, import.meta.url), 'utf8'))
const principal = await ler('marcas.json')
const exportar = await ler('marcas-exportar.json')
const cenario = await ler('marcas-cenario.json')
const { casos } = await ler('demo-data.json')
const narracao = JSON.parse(await readFile(new URL('../video/src/narracao.json', import.meta.url), 'utf8'))

const km = (linha) => linha.match(/(≈ )?([\d.,]+) km/).slice(1).join('')
const naTela = (linha) => `${Math.round(Number(linha.match(/([\d.,]+) km/)[1].replace('.', '').replace(',', '.')))} km`
const L = ['# Fontes dos números do vídeo (DEMO_VIDEO_R04)', '']
L.push(`Ferramenta gravada: ${principal.url} · gravação de ${principal.gravadoEm} · edifício de 1.000 m², raio de ${principal.raioKm} km nos dois terrenos.`, '')
L.push('Todos os valores foram lidos da tela da ferramenta durante a gravação (`demo/data/marcas.json`). A ferramenta mostra as rotas como "Rota exploratória" e o carbono como "pendente / não calculado".', '')
for (const [id, nome] of [['rio', 'Centro, Rio de Janeiro'], ['friburgo', 'Nova Friburgo']]) {
  const c = casos[id]
  L.push(`## ${nome}`, '', `- Lote: [${c.osm}](${c.url}), ${c.areaLoteM2} m² no OpenStreetMap; desenhado na ferramenta com ${principal.marcas[`${id}-area`]}.`, '')
  L.push('| Categoria | Linha lida da tela | No vídeo |', '|---|---|---|')
  for (const r of principal.marcas[`${id}-rotas`]) {
    const noVideo = ['Concreto e cimento', 'Aço', 'Madeira'].includes(r.categoria) ? naTela(r.linha) : 'não aparece'
    L.push(`| ${r.categoria} | ${r.linha} | ${noVideo} |`)
  }
  L.push('')
}
const linhaCenario = (cenario.marcas['cenario-valores-Resultados'] ?? []).find((l) => l.includes('Gerdau')) ?? ''
L.push('## Cenário ilustrativo (cena 4)', '')
L.push(`- Gravação de ${cenario.gravadoEm}: lote do Rio, raio de ${cenario.raioKm} km, referência "Gerdau — Usina Cosigua — aco_armadura" aceita na seção D5.`)
L.push(`- Linha lida da tela: \`${linhaCenario.replace(/\t/g, ' | ')}\``)
L.push(`- No vídeo: ${km(linhaCenario)} (distância estimada) e carbono "pendente", com o rótulo "cenário ilustrativo, fatores não verificados". O slide 11 do Pitch R04 mostra outro teste (71,6 km, 17,0 t, 139,8 kg CO₂e), não reproduzido aqui.`, '')
L.push('## Exportação (cena 2c)', '')
L.push(`- Gravação de ${exportar.gravadoEm}: "Baixar ZIP 3D (OBJ)" com o lote de Nova Friburgo; arquivo \`${exportar.marcas.exportado}\`.`)
L.push(`- A primeira tentativa recebeu "${exportar.marcas['exportar-aviso-1']}" do serviço público Overpass; a segunda funcionou. O vídeo usa a segunda.`, '')
L.push('## Outros elementos', '')
L.push('- Comando da cena 3: `METODOLOGIA_VIBE_CODING_2026.2_R00.pdf`, seção "Prompts que moveram o projeto" (DEMO_VIDEO_R04, seção 5).')
L.push('- "[ANTES]" da cena 3: captura de https://obrunoheringer1.github.io/carbono-a4-a5/ em 09/12/2026, com o mesmo lote do Rio (`demo/video/gravar-antes.mjs`).')
L.push(`- Narração: gerada por IA com ${narracao.modelo} (voz ${narracao.voz}), licença Apache-2.0, por \`demo/voz/gerar.py\`.`)
L.push('- Slide final: texto e logos de `CarbonRoute_Atividade2_Video_R00.docx`, última página.')
L.push('- Dados de mapa © colaboradores do OpenStreetMap (ODbL). Mapa base: OpenFreeMap. Rotas: OSRM, servidor de demonstração da FOSSGIS.', '')
L.push('`demo-data.json` guarda os lotes. As distâncias e o carbono que ele traz são da versão de novembro da ferramenta e não são usados no vídeo R04.', '')
await writeFile(new URL('../data/SOURCES.md', import.meta.url), L.join('\n'))
console.log(L.join('\n'))
