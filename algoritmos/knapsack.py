"""
Knapsack iterativo 

aqui ta só o algoritmo, Quem usa ele de verdade
é o planejador (planejador.py), que transforma os conteúdos da prova
em itens da 'mochila'
"""


def knapsack(pesos, valores, capacidade):
    """
    Monta a tabela dp onde dp[i][c] é o maior valor possível
    usando só os i primeiros itens com capacidade c.
    """
    n = len(pesos)
    dp = [[0] * (capacidade + 1) for _ in range(n + 1)]

    for i in range(1, n + 1):
        peso = pesos[i - 1]
        valor = valores[i - 1]
        for c in range(capacidade + 1):
            # opção 1: deixa o item i de fora
            dp[i][c] = dp[i - 1][c]
            # opção 2: leva o item i, se couber
            if peso <= c:
                dp[i][c] = max(dp[i][c], valor + dp[i - 1][c - peso])

    return dp


def reconstruir(dp, pesos):
    """
    vai voltar na tabela de baixo pra cima descobrindo quais itens entraram
    Se o valor mudou de uma linha pra outra, é porque o item foi usado

    Também devolve as células visitadas 
    """
    escolhidos = []
    caminho = []
    c = len(dp[0]) - 1

    for i in range(len(pesos), 0, -1):
        caminho.append([i, c])
        if dp[i][c] != dp[i - 1][c]:
            escolhidos.append(i - 1)
            c -= pesos[i - 1]

    caminho.append([0, c])
    escolhidos.reverse()
    return escolhidos, caminho
