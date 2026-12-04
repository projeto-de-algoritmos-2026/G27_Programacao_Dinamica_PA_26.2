"""
Monta o plano de revisão até a prova

 a prova está numa data X, a pessoa estuda Y minutos
por dia em alguns dias da seman e normalmente não dá tempo de
revisar tudo. então:

  1. o knapsack escolhe QUAIS conteúdos entram no plano
     (mochila = tempo total até a prova, peso = tempo de revisão,
      valor = o quanto aquele conteúdo pode render na nota)
    
  2. os conteúdos escolhidos são distribuídos nos dias de estudo,
     do mais importante pro menos importante.
"""

from datetime import timedelta
from math import ceil

from algoritmos.knapsack import knapsack, reconstruir

# é o peso
BLOCO = 30

# o quanto o conteúdo cai na prova
IMPORTANCIA = {"pouco": 1, "medio": 2, "muito": 3}

# a chave é o quanto a pessoa já sabe, o número é o quanto ainda falta aprender
FALTA_APRENDER = {"nada": 3, "pouco": 2, "bem": 1}

MAX_COLUNAS_TABELA = 64


def valor_do_conteudo(conteudo):
    return IMPORTANCIA[conteudo["importancia"]] * FALTA_APRENDER[conteudo["dominio"]]


def prioridade(valor):
    if valor >= 6:
        return "alta"
    if valor >= 3:
        return "media"
    return "baixa"


def dias_de_estudo(hoje, data_prova, dias_semana):
    dias = []
    dia = hoje
    while dia < data_prova:
        if dia.weekday() in dias_semana:
            dias.append(dia)
        dia += timedelta(days=1)
    return dias


def distribuir(ordem, pesos, dias, blocos_por_dia):
  
    cronograma = [{"data": d.isoformat(), "itens": []} for d in dias]
    dia = 0
    livre = blocos_por_dia

    for i in ordem:
        restante = pesos[i]
        partes = []
        while restante > 0:
            if livre == 0:
                dia += 1
                livre = blocos_por_dia
            usa = min(restante, livre)
            item = {"conteudo": i, "minutos": usa * BLOCO}
            cronograma[dia]["itens"].append(item)
            partes.append(item)
            restante -= usa
            livre -= usa

        for n, item in enumerate(partes, start=1):
            item["parte"] = n
            item["partes"] = len(partes)

    #  aq o que sobrar de tempo vira revisão  / exercícios
    for d in cronograma:
        usado = sum(item["minutos"] for item in d["itens"])
        sobra = blocos_por_dia * BLOCO - usado
        if sobra > 0:
            d["itens"].append({"conteudo": None, "minutos": sobra})

    return cronograma


def montar_plano(conteudos, data_prova, minutos_por_dia, dias_semana, hoje):
    dias = dias_de_estudo(hoje, data_prova, dias_semana)
    if not dias:
        raise ValueError("Não sobrou nenhum dia de estudo antes da prova.")

    blocos_por_dia = minutos_por_dia // BLOCO
    capacidade = len(dias) * blocos_por_dia

    pesos = [c["minutos"] // BLOCO for c in conteudos]
    valores = [valor_do_conteudo(c) for c in conteudos]

    dp = knapsack(pesos, valores, capacidade)
    escolhidos, caminho = reconstruir(dp, pesos)
    fora = [i for i in range(len(conteudos)) if i not in escolhidos]

    ordem = sorted(escolhidos, key=lambda i: (-valores[i], pesos[i]))
    cronograma = distribuir(ordem, pesos, dias, blocos_por_dia)

    # quanto tempo a mais por dia seria preciso pra caber tudo
    falta = sum(pesos) - capacidade
    extra_por_dia = ceil(falta / len(dias)) * BLOCO if fora and falta > 0 else 0

    valor_total = sum(valores)
    mostrar_tabela = capacidade + 1 <= MAX_COLUNAS_TABELA

    return {
        "dias_ate_prova": (data_prova - hoje).days,
        "dias_de_estudo": len(dias),
        "minutos_disponiveis": capacidade * BLOCO,
        "minutos_planejados": sum(pesos[i] for i in escolhidos) * BLOCO,
        "cobertura": round(100 * dp[-1][-1] / valor_total) if valor_total else 100,
        "no_plano": ordem,
        "fora": fora,
        "minutos_extra_por_dia": extra_por_dia,
        "conteudos": [
            {**c, "valor": valores[i], "prioridade": prioridade(valores[i])}
            for i, c in enumerate(conteudos)
        ],
        "cronograma": cronograma,
        "calculo": {
            "pesos": pesos,
            "valores": valores,
            "capacidade": capacidade,
            "melhor_valor": dp[-1][-1],
            "tabela": dp if mostrar_tabela else None,
            "caminho": caminho if mostrar_tabela else None,
        },
    }
