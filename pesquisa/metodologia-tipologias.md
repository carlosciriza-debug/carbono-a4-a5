# CarbonRoute | F14 — Quantitativos próximos da realidade

**Nota metodológica para Carlos · R01 · 28/11/2026**  
Entrega 02 · D3 · SPEC R04 §§ 1.1, 7, 8, 10, 14.8 e 14.13

## 1. Entrega e contrato de importação

- `pesquisa/tipologias.csv`, junto com esta nota, no ramo `dados-tipologias`.
- CSV UTF-8, vírgula como separador, ponto decimal, cabeçalho exato: `item,valor,unidade,fonte,url,ano,pagina,observacao`. Cada identificador é único. `s.d.` indica ano de publicação não confirmado; não inventar ano. Fontes múltiplas são separadas por ` | `; as referências de página correspondem às fontes ou às células do arquivo original.
- `valor` vazio significa pendente, nunca zero. A coluna `observacao` tem prefixo de estado, papel do registro e `verificado=false`. Os identificadores são uma proposta de contrato de dados, não código de aplicação.
- `REFERENCIA`: dado de fonte publicado, sem garantia de representatividade ou de escopo completo. `CENARIO_CALCULADO`: cálculo reproduzível, inclusive hipóteses de densidade e intensidade por área; não é medição. `RECONFERIR`: inconsistência, ambiguidade ou dado a reconferir; não habilitar automaticamente. `PENDENTE`: sem valor utilizável.
- Papéis: `origem` (valor absoluto ou parâmetro da publicação), `derivado` (conversão intermediária), `intensidade` (candidato por m²), `intensidade_alternativa` (unidade/hipótese alternativa), `intensidade_condicional` (média Zenodo somente com área compatível), `resumo` (total não aditivo), `parametro`, `metadado`, `amostra` (dados individuais Zenodo), `estatistica`, `literatura_nao_importar` e `pendencia`. Nenhum papel significa aprovação automática. Usar a lista de candidatos da seção 4, não importar todas as linhas como materiais.
- Todo fator permanece `verificado=false` até conferência formal registrada em `pesquisa/conferencia.csv` com `confere=sim`. A revisão bibliográfica e a validação aritmética não substituem essa conferência. Esta entrega não modifica `sistemas.json`, `fatores.json` ou o código.

## 2. Tipologias, sistemas, escopo e área

Tipologias SPEC: `casa_terrea` (uma habitação unifamiliar de um pavimento), `sobrado` (unifamiliar de dois pavimentos) e `multifamiliar` (edificação com múltiplas unidades habitacionais). Registrar pavimentos totais, pavimentos-tipo e uso efetivo; multifamiliar não é uma faixa de altura única. Sistemas: `concreto` (estrutura de concreto armado, distinguindo pórticos e paredes), `aco` (perfis estruturais, LSF, sistemas mistos), `madeira` (LWF, madeira serrada, MLC, CLT, quando documentados). Classificar pelo sistema resistente predominante, não pela massa. Alvenaria estrutural não é automaticamente concreto armado.

Escopo acordado nas etapas 1–6 (classificação própria, não normativa):

| Escopo | Componentes |
|---|---|
| S1 | Estrutura completa: fundações, pilares, vigas, lajes, paredes estruturais, escadas e estrutura da cobertura |
| S2 | S1 + envoltória e vedações, isolamento, esquadrias e telhamento |
| S3 | S2 + acabamentos, instalações e equipamentos fixos |
| S1_parcial / S2_parcial / S1_S2_parcial | Somente os componentes explicitamente identificados; não equivale ao escopo completo |
| fora_edificio | Elementos externos, não somar à estrutura do edifício |

Prioridade S1. Não há nenhuma combinação com inventário S1 completo demonstrado e harmonizado com as demais. Não exibir total do edifício nem comparação completa de sistemas com base em totais parciais. Valores ausentes não são zero; mostrar `Quantitativo parcial` e listar componentes pendentes.

Área primária proposta: `area_construida`, soma das áreas geométricas dos pavimentos abrangidos, não área do terreno, útil ou equivalente de custo. Quando a fonte só informa `area_declarada_estudo`, manter esse rótulo até confirmação da definição. `area_privativa_somada` (UTFPR) e `area_estruturada_pavimentos_tipo` (Zenodo) são denominadores diferentes e não devem ser aplicados automaticamente à área construída total. Não criar um coeficiente de conversão sem planta/área comprovada. As referências de área construída de Medeiros, Caldas, Marques e Silva seguem a documentação consolidada nas etapas anteriores; verificar a definição no aceite formal.

## 3. Fórmulas e fronteiras

`massa_kg = volume_m3 × densidade_kg_m3`; `massa_kg = comprimento_m × massa_linear_kg_m`; `massa_kg = area_chapa_m2 × massa_superficial_kg_m2_chapa`; `massa_kg = unidades × massa_unitaria_kg`.

`intensidade_kg_m2 = massa_kg / area_referencia_m2`.

`massa_projeto_kg = intensidade_kg_m2 × area_projeto_compativel_m2`; `massa_projeto_t = massa_projeto_kg / 1000`.

A extrapolação linear serve à fase preliminar. Não é dimensionamento estrutural e não garante comportamento linear com área, altura, vão, solo ou carga. Calcular com valores não arredondados do CSV; arredondar apenas apresentação. As massas publicadas têm preferência sobre reconversões. Densidade de 2400 kg/m³ é cenário para concreto simples, 2500 kg/m³ é referência de compósito armado. Se volume bruto de concreto armado incluir o deslocamento da armadura, a multiplicação por 2400 ainda é aproximação; não usar 2500 e adicionar toda a armadura. Usar densidades da espécie/produto e umidade comprovada. Não confundir densidade básica da madeira, densidade aparente e massa de transporte. As opções Pinus 480/560/640 kg/m³ são cenários mutuamente exclusivos, não intervalo estatístico ou média nacional. OSB LP e compensado FVA são referências de produto, não identificação do produto realmente utilizado no caso UTFPR. Brita e areia soltas e compactadas não são intercambiáveis. Blocos vazados: usar massa unitária, não volume externo × densidade de sólido.

Não somar volumes e massas alternativas, total e parcelas, estatísticas e dados individuais, ou cenários concorrentes. Separar perfis, armaduras e fixadores; não tratar esquadrias como ligações. Concreto pronto é um único produto entregue: não somar cimento/agregados contidos nele como outras entregas A4. Caso dosado em obra, contabilizar os insumos efetivamente transportados em vez do concreto pronto. Separar escoramentos, fôrmas, embalagens e insumos temporários. Mapear material para categoria de fornecedor sem perder identidade e forma de fornecimento.

A4 utiliza massa efetivamente entregue; A5 utiliza massa efetivamente descartada, além das parcelas de movimento de terra conforme SPEC. Não confundir massa incorporada, entregue e resíduo. Se `p` for acréscimo sobre massa incorporada: `entregue = incorporada × (1+p)`; se `p` for fração da massa entregue: `entregue = incorporada/(1-p)`; em ambos os casos `residuo = entregue − incorporada` somente se todo excedente for resíduo de obra e não houver outro fluxo. Quando a quantidade já contém perdas (Moraga), não acrescentá-las outra vez. Caldas: acréscimos específicos do estudo, não fatores gerais. Barbosa: acréscimo de 10% e tabela inconsistente, não aplicar automaticamente. Marques: base de perdas a conferir por material. Zenodo: quantidades de projeto, não comprovação de entregas. UTFPR: usar inventário original, excluir reposições durante vida útil. Sem base de perdas documentada, A4/A5 completo fica pendente ou mostra subtotal com premissa explícita. Ajustes à fórmula atual da SPEC precisam de aprovação do grupo, não estão implementados por esta entrega. Integrar com F10 sem duplicar viagens de retorno. A1–A3 Zenodo só CO2 e só pavimentos-tipo; manter separado de kgCO2e WTW.

## 4. Mapa de candidatos para F14

As linhas a seguir são as preferidas para a fase preliminar, sempre com aviso e escopo. As demais linhas preservam proveniência, alternativas e cálculos. Não habilitar referência condicional com denominador incompatível; opção de quantitativo próprio conforme §14.8 deve permitir completar/ substituír material por material, com unidade e fonte de entrada do usuário. Não misturar estudos distintos para preencher lacuna sem declarar novo cenário e obter aprovação.

| Tipologia / sistema | Identificadores prefixados no CSV | Seleção proposta e condição |
|---|---|---|
| Térrea / concreto | `casa_terrea_concreto_medeiros` | `concreto_total_kg_m2` 366; `aco_identificado_total_kg_m2` 8,281638; aço identificado, não armadura completa; demais componentes pendentes |
| Térrea / aço | `casa_terrea_aco_caldas` | `perfis_kg_m2` 14,95; `madeira_cobertura_kg_m2` 17,20; `osb_kg_m2` 71,24 só no escopo compatível; radier, armadura, ligações pendentes |
| Térrea / madeira | `casa_terrea_madeira_monich` | `pinus_kg_m2`, `concreto_kg_m2`, `osb_kg_m2`; 42 m² declarados; confirmar área construída antes de uso automático; massas publicadas mantidas, esquadrias atípicas não são ligações |
| Sobrado / concreto | `sobrado_concreto_marques` | `concreto_kg_m2` e `armadura_kg_m2`; 312,09 m²; concreto convertido com 2400; escopo parcial |
| Sobrado / aço | `sobrado_aco_marques` | `perfis_zar230_kg_m2` e, se cenário aceito, `concreto_radier_kg_m2`, `armadura_radier_kg_m2`; radier estimado, não dimensionado integralmente |
| Sobrado / madeira | `sobrado_madeira_barbosa` | Quadros 13 e 14 alternativos; preferência de pesquisa quadro 14, não liberação automática; área/espécies e divergências a conferir; fundações, cobertura e ligações pendentes |
| Multifamiliar / concreto | `multifamiliar_concreto_zenodo_todos` e classes `9_19`, `20_29`, `30_37` | `concreto_intensidade_media`, `armadura_intensidade_media`; apenas área estruturada de pavimentos-tipo; classe pelo total de pavimentos, não número de pavimentos-tipo |
| Multifamiliar / aço | `multifamiliar_aco_silva_multipla_alphametal`, `..._alusa_brastubo`, `..._bouganville` | `aco_estrutural_kg_m2`; 5, 7 e 10+3 pavimentos respectivamente; última contagem divergente; não fazer média nem interpolação; concreto e outras armaduras pendentes |
| Multifamiliar / madeira | `multifamiliar_madeira_paludo` | Volumes absolutos; cenários por área privativa; espécie e área construída pendentes; não habilitar como intensidade por área construída |

Complementares: Moraga (paredes de concreto, quantidades com perdas, não somar novamente acréscimo), Barbosa concreto (alternativa sem fundações e cobertura, aço inconsistente), Paludo/Gallera concreto (área privativa, quatro pavimentos, paredes de concreto); Machado escritório de 20 pavimentos apenas literatura histórica, não residencial. Não aplicar 52,97 kg/m² de escritório a moradias. Nenhuma das nove linhas representa um S1 completo. S2/S3 complementares não devem ser somados a S1 sem checar sobreposição; o CSV contém os dados selecionados nas etapas 2–6, não transcrição integral das teses. 

## 5. Zenodo — reprodução estatística

Fonte: [ESM_rev01.xlsx, revisão 01](https://doi.org/10.5281/zenodo.10030361), arquivo fornecido pelo Stan, planilha `Data`, linhas 8–60. Dados de projeto de 53 edifícios residenciais de São Paulo; publicação científica [Belizario-Silva et al. (2024)](https://doi.org/10.1016/j.jobe.2023.108234). A extração utilizou os valores numéricos armazenados no XLSX, sem alterar o arquivo.

Colunas: B ano de projeto, C pavimentos totais, D pavimentos-tipo, E altura de pavimento, F altura edifício, J área estruturada do pavimento-tipo, U:W volumes por elemento, X volume total, Z:AB aço por elemento, AC aço total, AJ intensidade de volume, AQ taxa de armadura, AR concreto kg/m², AS aço kg/m², BB estrutura kg/m², BG CO2 de fabricação kg/m². Linhas individuais têm referências exatas de célula; as ausências por elemento nos edifícios 18, 19 e 24 são preservadas. Não imputar dados. Cálculos conferidos 53/53: AR = X×2400/J; AS = AC/J; BB = AR+AS (diferença máxima de arredondamento < 1e-9).

Médias aritméticas por edifício (não ponderadas):

| Pavimentos totais | n | Concreto kg/m² | Armadura kg/m² | Total kg/m² |
|---|---:|---:|---:|---:|
| 9–19 | 14 | 466,538376 | 18,329790 | 484,868166 |
| 20–29 | 34 | 546,757919 | 21,525056 | 568,282976 |
| 30–37 | 5 | 571,600001 | 25,676117 | 597,276118 |
| Todos | 53 | 527,911444 | 21,072633 | 548,984077 |

A média de AS substitui, nesta referência parcial, a multiplicação de duas médias 0,22 × 95 = 20,9. As classes são decisão do grupo, não norma; n=5 na última classe, não extrapolar para fora de 9–37. O CSV inclui mínimo, mediana, máximo, desvio-padrão amostral e média para parâmetros principais, correlações de Pearson e médias ponderadas alternativas. Média ponderada por pavimento-tipo usa J; média ponderada por área total de pavimentos-tipo usa J×D. Não misturar com a média por edifício. CO2 A1–A3 mediano = 81,021350 kgCO2/m² (BG), não CO2e nem edifício completo.

## 6. Testes mínimos para Carlos

Tolerância sugerida de 0,01 kg/m² para exibição; cálculo interno com valores do CSV. Não ativar cenários condicionais sem premissa aceita.

| Caso | Entrada / operação | Resultado esperado |
|---|---|---|
| 1 — concreto térrea | 17,69 m³ × 2400 / 116 m² | 366 kg/m² |
| 2 — aço identificado térrea | (314 + 623,67 + 23) / 116 | 8,281638 kg/m² |
| 3 — casa exemplo 120 m² | 120 × 366 e 120 × 960,67/116 | 43.920 kg concreto; 993,7966 kg aço identificado; subtotal, não total |
| 4 — sobrado concreto | 60 × 2400 / 312,09 | 461,405364 kg/m² |
| 5 — sobrado LSF | 11301,18 / 312,09 | 36,211285 kg/m² perfis; fundação estimada separada |
| 6 — Barbosa quadro 14 | (18,0107 × 1090 + 7,913 × 960) / 341,97 | 79,621438 kg/m²; não liberar como padrão, quadro 13 alternativo |
| 7 — Zenodo edifício 1 | 59,1 × 2400 / 346; 4750 / 346 | 409,942197 e 13,728324 kg/m² |
| 8 — Zenodo classe 9–19 | 1000 m² estruturados × médias da classe | 466,538376 t concreto; 18,329790 t aço; apenas pavimentos-tipo |
| 9 — UTFPR pinus cenário | 60,28 × 560 / 683,2 | 49,409836 kg/m² privativa; bloquear aplicação em área construída |
| 10 — UTFPR fixadores | (62,06 + 0,50)/683,2 | 0,091569 kg/m² privativa; fixadores estrutura/cobertura, não armadura |
| 11 — perdas | 1000 kg incorporados; p=0,10 | 1100 kg se acréscimo; 1111,111 kg se fração entregue; não repetir em Moraga |
| 12 — pendência | falta área compatível ou material | mostrar pendente; não zero, não resultado completo |
| 13 — total não aditivo | importar concreto total Medeiros OU quatro parcelas | 17,69 m³, não 35,38 m³ |
| 14 — quantitativo próprio | usuário troca aço por 800 kg | usar 800 kg uma vez, com origem usuário; preservar demais campos e aviso |

## 7. Controle de qualidade e limites da revisão

A entrega consolida as decisões das etapas 1–6, não uma nova auditoria integral de todas as publicações. Nesta etapa, a planilha Zenodo foi relida diretamente, com recálculo de 53 linhas e estatísticas. Os textos de Caldas (tabela 4.4/apêndice D) e Paludo/Gallera (anexo 2/apêndice 1) foram reabertos; a página de repositório UFT foi consultada. A tentativa de reabrir Marques excedeu o limite de tamanho, Silva retornou erro de servidor; a captura visual dos PDFs Caldas e UTFPR não ficou disponível. As demais fontes e parâmetros foram preservados conforme a pesquisa aprovada anterior, sem nova conferência integral. As páginas de Medeiros são indicadas pelas seções/tabelas, pois a paginação não foi confirmada. Ano não confirmado indicado `s.d.`. As referências não são fatores nacionais. Os valores recalculados a partir das quantidades originais podem diferir ligeiramente dos arredondamentos das etapas anteriores; usar a precisão da CSV. A área privativa UTFPR, a base de área Monich/Barbosa, o radier LSF Marques, as somas inconsistentes Barbosa, a divergência Caldas entre publicações, as esquadrias Monich, a atribuição dos 39 m³ de concretagem UTFPR e a umidade/espécie do Pinus continuam pendentes. Os registros de densidade e materiais complementares não foram todos reconferidos nesta rodada. Nenhuma mudança no Drive ou GitHub nesta etapa. A revisão formal de fatores é D4.
