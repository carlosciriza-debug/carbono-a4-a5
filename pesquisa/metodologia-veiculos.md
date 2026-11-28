# CarbonRoute | F10 — Transporte configurável

**Nota metodológica para Carlos · R01 · 28/11/2026**  
Entrega 02 · Pesquisa de veículos, energias e modos · SPEC R04 §§ 1.1, 7, 10 e 14.4

## 1. Importação e estado dos dados

Entregar `pesquisa/veiculos.csv` junto com esta nota em `pesquisa/metodologia-veiculos.md`, no ramo `dados-veiculos`. CSV em UTF-8, vírgula como separador, ponto decimal e oito colunas: `item,valor,unidade,fonte,url,ano,pagina,observacao`. Os identificadores de item são únicos. Fontes múltiplas são separadas por ` | ` nas colunas de proveniência; o ano é o de publicação, não necessariamente o ano-base. A coluna valor pode conter código de classe ou número; não converter todos os itens em números. Célula vazia = pendente, nunca zero.

- `REFERENCIA`: valor publicado; a aplicabilidade ao veículo e à rota continua condicionada.
- `CENARIO_CALCULADO` / `CENARIO`: resultado derivado ou hipótese explicitada; não é medição nem fator operacional homologado.
- `RECONFERIR`: referência anterior ainda não integralmente reconfirmada nesta revisão.
- `PENDENTE`: dado indisponível; desabilitar a combinação correspondente (`sem fonte` ou `pendente`).

Não confundir revisão bibliográfica com aceite formal. Importar fatores inicialmente com `verificado=false`, conforme SPEC. A aprovação de Stan deve ser registrada em `pesquisa/conferencia.csv` antes da remoção do aviso. Não importar automaticamente os itens `RECONFERIR` nem promover os fatores de cenário a fatores operacionais. A nomenclatura dos itens é uma proposta de contrato de dados, não uma alteração do código.

## 2. Fronteira e unidades

Adotar poço-à-roda (WTW) e, para embarcações, poço-à-esteira (Well-to-Wake). Incluir produção e distribuição da energia e emissões de uso; excluir fabricação e descarte dos veículos. Resultado de transporte em **kgCO2e/tkm**, onde t é tonelada de material e km é distância efetiva. Não somar TTW ao WTW. CO2 fóssil e biogênico de combustão são indicadores separados. As referências não têm todas o mesmo método de GWP ou tratamento da mudança de uso do solo; comparação é indicativa, não ACV harmonizada de precisão. Energia em MJ/tkm corresponde ao consumo de energia do combustível (PCI), não à energia primária do ciclo de vida.

## 3. Veículos rodoviários

Separar classe DNIT (2C, 3C, 4CD, 2S3, 3S3), modelo/configuração e implemento. E9687 é caminhão urbano de referência, não VUC homologado. Os seis equipamentos SICRO têm massas de chassi e implemento identificadas individualmente. A classe de uma combinação depende dos eixos, não apenas do nome comercial. O manual IPR 723 recebeu errata em agosto de 2026; a versão corrigida não pôde ser reaberta nesta revisão. Confirmar os códigos antes da publicação.

`tara = massa_chassi + massa_implemento` (ou trator + semirreboque).

`limite_lotacao_teorica = min(PBT/PBTC legal, técnico e demais limites aplicáveis) - tara`.

Não incorporar tolerâncias de pesagem do SICRO ao limite de operação. A diferença é teto de lotação, não carga útil de material: descontar ocupantes e equipamentos quando não incluídos na tara; respeitar capacidade do implemento, volume e densidade do material, distribuição dos eixos e restrições locais. Nas carretas, confirmar comprimento, compatibilidade e homologação. Para betoneira, respeitar também volume útil e considerar energia adicional de mistura quando houver fonte. A carga efetiva fica pendente ou é informada pelo usuário como premissa; não atribuir 100% de ocupação à frota real.

## 4. Diesel e demais energias

**Diesel B15:** 15% de biodiesel em volume. Manter o método aprovado da etapa 3 (RenovaCalc), usando agora os PCI publicados pela EPE, tabela 2, p. 13: 35,52 MJ/L (diesel A) e 33,16 MJ/L (biodiesel). Intensidades de Pereira et al., tabela 3: 86,50 e 21,36 gCO2e/MJ. Assim:

- PCI B15 = 0,85 × 35,52 + 0,15 × 33,16 = **35,166 MJ/L**.
- EF B15 = (0,85 × 35,52 × 86,50 + 0,15 × 33,16 × 21,36)/1000 = **2,71785264 kgCO2e/L** (aprox. 2,718). Revisão de arredondamento em relação a 2,717 da etapa 3. Não é uma média nacional medida de B15.
- Alternativa EPE 2026: 78,26 gCO2e/MJ × 35,166/1000 = **2,75209116 kgCO2e/L**, projeção, não substituir o fator principal sem decisão do grupo.
- `consumo_L_km = 1/rendimento_km_L`; `EF_km = consumo_L_km × EF_B15`; `EF_tkm = EF_km / carga_t`.

A ANTT SUROC 20/2026, Anexo XIX, fornece rendimento médio por eixos para cálculo de piso de frete; não garante consumo exclusivo de ida carregada. Para o caminhão urbano há referência INEAVAR, mas a equivalência de categoria deve ser confirmada. Os fatores por tkm calculados com teto de lotação são cenários ilustrativos; não usar como fatores de operação real. Se a carga por viagem e o consumo de ida forem conhecidos, `N = teto(massa_total/carga_planejada)` e `E_ida = N × distância_ida × consumo_ida × EF`. Ajustar a última viagem quando houver curva de consumo por carga; sem ela, explicitar consumo constante. Não combinar esse método com `massa × distância × EF_tkm` para a mesma viagem.

**Elétrico:** e-Delivery 11, 0,8 kWh/km na bateria, 4,42 t de carga média de frota de alimentos/bebidas. O fator de carga do estudo já representa viagens vazias. Cenário de perda de recarga de 10%: 0,8/(0,9 × 4,42) = 0,201106 kWh/tkm. Rede EPE, ano-base 2024: 20,85 × 3,6/1000 = 0,07506 kgCO2e/kWh; EF = 0,015095 kgCO2e/tkm. Perdas de rede já incluídas; não aplicar novamente. Capacidade de 6,72 t inclui carroceria. Não usar 4,42 t como capacidade máxima nem somar retorno vazio.

**GNV/biometano:** CNPE 4/2026 (76,85 e 8,55 gCO2e/MJ) × PCI EPE (36,84 e 36,67 MJ/m3)/1000 = 2,831154 e 0,3135285 kgCO2e/m3. Caso JOMED: 2,86 km/m3 e 7 t médias, apenas cenário; trecho indexado consultado, relatório integral indisponível; classe DNIT e capacidade não comprovadas. Não habilitar como classe específica. Demais combinações sem dados ficam pendentes.

## 5. Retorno vazio

CNT 2021, p. 68: 33% das viagens de retorno, média das empresas entrevistadas, não percentual dos km totais. Opções propostas: 0%, 33%, 100%, como premissas, não fatos de um fornecedor. Para fator de ida que exclui retorno, com consumo de ida e volta compatíveis, `E = N × (d_ida × c_ida + p × d_volta × c_vazio) × EF_energia`, com p em fração. Quando as distâncias são iguais, `M = 1 + p × (c_vazio/c_ida)`. Soliani et al. 2019: Santos 1,92/2,88 = 0,666667; Paranaguá 1,95/2,89 = 0,674740. Apenas cenários do transporte pesado estudado; artigo original não abriu, cópia consultada. SIDAC multiplicador 2 para retorno integral é referência histórica a reconferir, não padrão universal.

Se consumo médio já inclui vazio, não adicionar; se regime desconhecido (ANTT e fator agregado EPL/IEMA), não liberar ajuste extra. Em A4/A5, alocar viagens combinadas uma única vez entre os módulos. Evitar zero artificial quando o retorno é desconhecido. O pior caso da SPEC exige retorno integral; se não houver parâmetro compatível, apresentar pendente ou cenário explicitamente aprovado, não fabricar um fator.

## 6. Ferroviário, hidroviário e cabotagem

A rota automática fica restrita ao modo rodoviário. Para os demais, distância informada pelo usuário, com indicação visível de que não é rota calculada. EPL/IEMA 2021 pp. 21, 22 e 25 fornece consumo por grupo de mercadoria em L/1000 tkm. GSNA = granel sólido não agrícola; CG = carga geral; GSA = granel sólido agrícola; GL = granel líquido. Não classificar automaticamente toda madeira, aço ou concreto como um único grupo sem considerar forma de transporte. Hidrovia: restrição baixa/média/alta informada pelo usuário.

`energia_MJ_tkm = consumo_L_1000tkm × PCI_MJ_L / 1000`; `EF_tkm = consumo_L_1000tkm × EF_kg_L / 1000`. Ferrovia: B15 é cenário, mistura efetiva não confirmada. Navegação: parâmetros internacionais IMO MEPC.391(81) (AR5) e densidades genéricas BEN 2022, tabela 47, são proxies; MDO/MGO ULSFO = 3,3691476 kgCO2e/L e HFO VLSFO = 3,83846 kgCO2e/L. `EF = densidade × (CO2 + CH4 × 28 + N2O × 265 + WTT_g_MJ × PCI_MJ_kg/1000)`. Na cabotagem, calcular e somar motor principal HFO e auxiliares MDO, não aplicar B15 automaticamente. Não aplicar multiplicador adicional de retorno sobre fatores agregados.

Transbordo, portos, armazenagem, disponibilidade e trechos rodoviários complementares ainda não quantificados. Em uma cadeia multimodal, somar somente trechos distintos; indicar resultado parcial quando transbordo não tem fonte. Multimodal é sugestão futura, não requisito obrigatório de F10.

## 7. Testes mínimos antes da integração

| Caso | Resultado esperado |
|---|---|
| 2C carroceria E9508: 16 − 5,361 − 1,350 | 9,289 t (teto teórico, não carga material) |
| B15, 2C, 3,95 km/L | 0,688064 kgCO2e/km; cenário |
| Mesmo 2C, teto 9,289 t | 0,074073 kgCO2e/tkm; cenário |
| Eletricidade, perda 10% | 0,015095 kgCO2e/tkm; não somar retorno |
| Retorno Santos, p = 33% | Multiplicador 1,22, somente em caso compatível |
| Ferrovia CG, 5,93 L/1000 tkm, B15 | 0,0161169 kgCO2e/tkm; cenário |
| Hidrovia CG média, 2,82 L/1000 tkm | 0,0095010 kgCO2e/tkm; cenário MDO |
| Combinação sem fonte, ou carga efetiva desconhecida | Pendente, não zero |

## 8. Pendências de conferência

A fonte e a página de cada valor constam no CSV. Foram reabertos os documentos centrais da ANTT, CONTRAN, SICRO, EPE, RenovaCalc, CNPE, INEAVAR, CNT, IMO, BEN, EPL/IEMA e as fichas dos tratores/semirreboque; algumas páginas SICRO e VW 19.380 estavam disponíveis só como texto. O relatório ANTT em Números, a versão corrigida do manual IPR 723, a versão integral JOMED e SIDAC e duas fichas antigas (Atego 1719 e Delivery 9.180) não puderam ser reabertos integralmente; os itens dependentes foram marcados para reconferência ou pendentes. As referências de 35% EPL e CNTA 2025 não são usadas como padrão; denominadores e/ou dados inconsistentes. Não retirar avisos sem revisão humana. O arquivo não modifica código nem confirma os fatores existentes em `fatores.json`.
