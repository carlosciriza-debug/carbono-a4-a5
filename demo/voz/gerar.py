"""Gera a narração por cena com o Kokoro (modelo hexgrad/Kokoro-82M, licença Apache-2.0).

Uso: .venv/bin/python gerar.py VOZ
Cada frase é gerada separadamente (pausas naturais entre frases) e o horário de cada linha de
legenda fica em ../video/src/narracao.json. O texto é o da coluna Narração do DEMO_VIDEO_R04.md;
"voz" traz siglas e números por extenso, "tela" é o que aparece na legenda.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro import KPipeline

TAXA = 24000
PAUSA = 0.35  # entre frases
MARGEM = 0.3  # silêncio no começo e no fim de cada cena

CENAS = {
    "cena1": [
        ("Quem projeta um edifício costuma escolher o terreno sem saber de onde vêm os materiais, nem quanto carbono o transporte deles emite.",
         ["Quem projeta um edifício costuma escolher o terreno sem saber de onde vêm os materiais,", "nem quanto carbono o transporte deles emite."]),
        ("Na disciplina de Laboratório Avançado de Inteligência Artificial da FAU U F R J, em dois mil e vinte e seis ponto dois, desenvolvemos o CarbonRoute para ajudar arquitetos a enxergar essa distância ainda no estudo preliminar.",
         ["Na disciplina de Laboratório Avançado de Inteligência Artificial da FAU UFRJ, em 2026.2,", "desenvolvemos o CarbonRoute para ajudar arquitetos", "a enxergar essa distância ainda no estudo preliminar."]),
        ("Vamos mostrar como ele funciona com o mesmo edifício em dois terrenos.", ["Vamos mostrar como ele funciona com o mesmo edifício em dois terrenos."]),
    ],
    "cena2a": [
        ("Neste exemplo, queremos saber se o lugar muda a pegada de um edifício de mil metros quadrados.", ["Neste exemplo, queremos saber se o lugar muda a pegada de um edifício de 1.000 m²."]),
        ("Começamos buscando o endereço no Centro do Rio e desenhando o lote.", ["Começamos buscando o endereço no Centro do Rio e desenhando o lote."]),
        ("A ferramenta localiza os fornecedores mapeados e traça a rota por estrada de cada material.", ["A ferramenta localiza os fornecedores mapeados", "e traça a rota por estrada de cada material."]),
        ("Observem: o cimento vem de cento e trinta e quatro quilômetros.", ["Observem: o cimento vem de 134 quilômetros."]),
    ],
    "cena2b": [
        ("Agora, o mesmo edifício em Nova Friburgo.", ["Agora, o mesmo edifício em Nova Friburgo."]),
        ("A mesma fábrica fica a duzentos e trinta e oito quilômetros: a estrada quase dobra.", ["A mesma fábrica fica a 238 quilômetros: a estrada quase dobra."]),
    ],
    "cena2c": [
        ("Com isso, o arquiteto compara terrenos e sistemas construtivos antes de decidir, vê o entorno em três D e exporta o terreno para o projeto.",
         ["Com isso, o arquiteto compara terrenos e sistemas construtivos antes de decidir,", "vê o entorno em 3D e exporta o terreno para o projeto."]),
    ],
    "cena3": [
        ("Desenvolvemos a ferramenta com vibe coding: descrevemos em linguagem natural o que ela deveria fazer e usamos a I A para gerar e modificar o código.",
         ["Desenvolvemos a ferramenta com vibe coding:", "descrevemos em linguagem natural o que ela deveria fazer", "e usamos a IA para gerar e modificar o código."]),
        ("No primeiro teste, percebemos que o mapa era plano e não mostrava o entorno do lote.", ["No primeiro teste, percebemos que o mapa era plano", "e não mostrava o entorno do lote."]),
        ("Pedimos à I A a visualização em três D e a exportação do terreno com contexto, e repetimos o teste com o mesmo lote.",
         ["Pedimos à IA a visualização em 3D e a exportação do terreno com contexto,", "e repetimos o teste com o mesmo lote."]),
        ("Na tela, vocês veem o entorno em volumes e os arquivos prontos para o CAD.", ["Na tela, vocês veem o entorno em volumes e os arquivos prontos para o CAD."]),
    ],
    "cena4": [
        ("No caso apresentado, a ferramenta mostrou que o endereço muda a estrada dos materiais.", ["No caso apresentado, a ferramenta mostrou", "que o endereço muda a estrada dos materiais."]),
        ("Uma limitação é que o carbono só é calculado com fornecedores conferidos por uma pessoa; na próxima versão, queremos ampliar essa base conferida.",
         ["Uma limitação é que o carbono só é calculado com fornecedores conferidos por uma pessoa;", "na próxima versão, queremos ampliar essa base conferida."]),
        ("O processo realizado pela nossa ferramenta leva poucos minutos, enquanto pelo método tradicional levaria horas de pesquisa e medição no mapa.",
         ["O processo realizado pela nossa ferramenta leva poucos minutos,", "enquanto pelo método tradicional levaria horas de pesquisa e medição no mapa."]),
        ("Aprendemos vibe coding, o uso de add-ons, programação colaborativa e, acima de tudo, pensamento crítico e analítico diante do que a I A entrega.",
         ["Aprendemos vibe coding, o uso de add-ons, programação colaborativa", "e, acima de tudo, pensamento crítico e analítico diante do que a IA entrega."]),
    ],
}

voz = sys.argv[1]
pipeline = KPipeline(lang_code="p", repo_id="hexgrad/Kokoro-82M")
raiz = Path(__file__).parent.parent
publico = raiz / "video" / "public"
resumo = {"voz": voz, "modelo": "Kokoro-82M", "cenas": {}}

for cena, frases in CENAS.items():
    pedacos = [np.zeros(int(TAXA * MARGEM), dtype=np.float32)]
    linhas = []
    t = MARGEM
    for fala, tela in frases:
        onda = np.concatenate([np.asarray(a) for _, _, a in pipeline(fala, voice=voz, speed=1.0)])
        dura = len(onda) / TAXA
        total = sum(len(x) for x in tela)
        de = t
        for x in tela:  # divide o tempo da frase entre as linhas da legenda, pelo tamanho
            ate = de + dura * len(x) / total
            linhas.append({"texto": x, "de": round(de, 2), "ate": round(ate, 2)})
            de = ate
        pedacos += [onda, np.zeros(int(TAXA * PAUSA), dtype=np.float32)]
        t += dura + PAUSA
    pedacos[-1] = np.zeros(int(TAXA * MARGEM), dtype=np.float32)
    onda = np.concatenate(pedacos)
    bruto = raiz / "audio" / f"{cena}.wav"
    sf.write(bruto, onda, TAXA)
    # Volume igual entre as cenas (EBU R128, -16 LUFS), sem alterar a duração.
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(bruto), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", str(publico / f"{cena}.wav")], check=True)
    resumo["cenas"][cena] = {"duracao": round(len(onda) / TAXA, 2), "linhas": linhas}
    print(cena, resumo["cenas"][cena]["duracao"], "s")

(raiz / "video" / "src" / "narracao.json").write_text(json.dumps(resumo, ensure_ascii=False, indent=1) + "\n")
print("total narrado:", round(sum(c["duracao"] for c in resumo["cenas"].values()), 1), "s")
