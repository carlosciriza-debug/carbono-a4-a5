# Fontes dos números do vídeo (DEMO_VIDEO_R04)

Ferramenta gravada: https://carlosciriza-debug.github.io/carbono-a4-a5/preview-3d/ · gravação de 2026-12-09T10:34:31.163Z · edifício de 1.000 m², raio de 200 km nos dois terrenos.

Todos os valores foram lidos da tela da ferramenta durante a gravação (`demo/data/marcas.json`). A ferramenta mostra as rotas como "Rota exploratória" e o carbono como "pendente / não calculado".

## Centro, Rio de Janeiro

- Lote: [way/320725829](https://www.openstreetmap.org/way/320725829), 1016 m² no OpenStreetMap; desenhado na ferramenta com 1.014 m².

| Categoria | Linha lida da tela | No vídeo |
|---|---|---|
| Concreto e cimento | Rota exploratória: CSN Cimento · 134,1 km por estrada | 134 km |
| Aço | Rota exploratória: CSN Aços Longos · 132 km por estrada | 132 km |
| Madeira | Rota exploratória: Sem nome · 11,1 km por estrada | 11 km |
| Agregados | Rota exploratória: Sem nome · 13 km por estrada | não aparece |
| Material de construção em geral | Rota exploratória: Irmãos Unidos · 0,5 km por estrada | não aparece |
| Destino de resíduos | Rota exploratória: Sem nome · 6,5 km por estrada | não aparece |

## Nova Friburgo

- Lote: [way/1566504403](https://www.openstreetmap.org/way/1566504403), 1575 m² no OpenStreetMap; desenhado na ferramenta com 1.536 m².

| Categoria | Linha lida da tela | No vídeo |
|---|---|---|
| Concreto e cimento | Rota exploratória: CSN Cimento · 238,3 km por estrada | 238 km |
| Aço | Rota exploratória: CSN Aços Longos · 236,2 km por estrada | 236 km |
| Madeira | Rota exploratória: Vm Madeiras · 78,5 km por estrada | 79 km |
| Agregados | Rota exploratória: Sem nome · 27,5 km por estrada | não aparece |
| Material de construção em geral | Rota exploratória: Estrelar · 75,9 km por estrada | não aparece |
| Destino de resíduos | Rota exploratória: Sem nome · 70,9 km por estrada | não aparece |

## Cenário ilustrativo (cena 4)

- Gravação de 2026-12-09T11:18:29.214Z: lote do Rio, raio de 100 km, referência "Gerdau — Usina Cosigua — aco_armadura" aceita na seção D5.
- Linha lida da tela: `A4 | Aço (armadura) · legado | — · líquida — · resíduo — | Gerdau — Usina Cosigua — cenário ilustrativo, não verificado Trecho anterior não comprovado; proxy. | ≈ 71,1 km | pendente`
- No vídeo: ≈ 71,1 (distância estimada) e carbono "pendente", com o rótulo "cenário ilustrativo, fatores não verificados". O slide 11 do Pitch R04 mostra outro teste (71,6 km, 17,0 t, 139,8 kg CO₂e), não reproduzido aqui.

## Exportação (cena 2c)

- Gravação de 2026-12-09T10:44:45.849Z: "Baixar ZIP 3D (OBJ)" com o lote de Nova Friburgo; arquivo `carbonroute-terreno-3d.zip`.
- A primeira tentativa recebeu "Serviço OpenStreetMap indisponível (HTTP 502). Tente novamente mais tarde." do serviço público Overpass; a segunda funcionou. O vídeo usa a segunda.

## Outros elementos

- Comando da cena 3: `METODOLOGIA_VIBE_CODING_2026.2_R00.pdf`, seção "Prompts que moveram o projeto" (DEMO_VIDEO_R04, seção 5).
- "[ANTES]" da cena 3: captura de https://obrunoheringer1.github.io/carbono-a4-a5/ em 09/12/2026, com o mesmo lote do Rio (`demo/video/gravar-antes.mjs`).
- Narração: gerada por IA com Kokoro-82M (voz pm_alex), licença Apache-2.0, por `demo/voz/gerar.py`.
- Slide final: texto e logos de `CarbonRoute_Atividade2_Video_R00.docx`, última página.
- Dados de mapa © colaboradores do OpenStreetMap (ODbL). Mapa base: OpenFreeMap. Rotas: OSRM, servidor de demonstração da FOSSGIS.

`demo-data.json` guarda os lotes. As distâncias e o carbono que ele traz são da versão de novembro da ferramenta e não são usados no vídeo R04.
