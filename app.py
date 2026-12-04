from datetime import date

from flask import Flask, jsonify, render_template, request

from algoritmos.planejador import BLOCO, FALTA_APRENDER, IMPORTANCIA, montar_plano

app = Flask(__name__)

MAX_DIAS_ATE_PROVA = 90
MAX_MINUTOS_POR_DIA = 8 * 60
MAX_MINUTOS_CONTEUDO = 10 * 60
MAX_CONTEUDOS = 25


class DadosInvalidos(Exception):
    pass


def minutos_validos(valor, maximo):
    return isinstance(valor, int) and not isinstance(valor, bool) and BLOCO <= valor <= maximo and valor % BLOCO == 0


def ler_pedido(dados, hoje):

    if not isinstance(dados, dict):
        raise DadosInvalidos("Não foi possível ler os dados enviados.")

    try:
        data_prova = date.fromisoformat(str(dados.get("data_prova")))
    except ValueError:
        raise DadosInvalidos("Escolha a data da prova.")
    if data_prova <= hoje:
        raise DadosInvalidos("A data da prova precisa ser depois de hoje.")
    if (data_prova - hoje).days > MAX_DIAS_ATE_PROVA:
        raise DadosInvalidos(f"Dá pra planejar até {MAX_DIAS_ATE_PROVA} dias antes da prova.")

    minutos_por_dia = dados.get("minutos_por_dia")
    if not minutos_validos(minutos_por_dia, MAX_MINUTOS_POR_DIA):
        raise DadosInvalidos("O tempo de estudo por dia precisa ser entre 30 min e 8h.")

    dias_semana = dados.get("dias_semana")
    if (
        not isinstance(dias_semana, list)
        or not dias_semana
        or not all(isinstance(d, int) and 0 <= d <= 6 for d in dias_semana)
    ):
        raise DadosInvalidos("Escolha pelo menos um dia da semana para estudar.")

    conteudos = dados.get("conteudos")
    if not isinstance(conteudos, list) or not conteudos:
        raise DadosInvalidos("Adicione os conteúdos que caem na prova.")
    if len(conteudos) > MAX_CONTEUDOS:
        raise DadosInvalidos(f"O limite é de {MAX_CONTEUDOS} conteúdos.")

    limpos = []
    for c in conteudos:
        if not isinstance(c, dict):
            raise DadosInvalidos("Conteúdo inválido.")
        nome = str(c.get("nome", "")).strip()[:80]
        if not nome:
            raise DadosInvalidos("Todo conteúdo precisa de um nome.")
        if c.get("importancia") not in IMPORTANCIA:
            raise DadosInvalidos(f"Diga o quanto '{nome}' cai na prova.")
        if c.get("dominio") not in FALTA_APRENDER:
            raise DadosInvalidos(f"Diga o quanto você já sabe de '{nome}'.")
        if not minutos_validos(c.get("minutos"), MAX_MINUTOS_CONTEUDO):
            raise DadosInvalidos(f"Tempo de revisão inválido em '{nome}'.")
        limpos.append({
            "nome": nome,
            "importancia": c["importancia"],
            "dominio": c["dominio"],
            "minutos": c["minutos"],
        })

    return limpos, data_prova, minutos_por_dia, sorted(set(dias_semana))


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/plano", methods=["POST"])
def gerar_plano():
    hoje = date.today()
    try:
        conteudos, data_prova, minutos_por_dia, dias_semana = ler_pedido(
            request.get_json(silent=True), hoje
        )
        plano = montar_plano(conteudos, data_prova, minutos_por_dia, dias_semana, hoje)
    except (DadosInvalidos, ValueError) as erro:
        return jsonify({"erro": str(erro)}), 400

    plano["hoje"] = hoje.isoformat()
    return jsonify(plano)


if __name__ == "__main__":
    app.run(debug=True)
