

const CHAVE_DADOS = "plano-revisao:dados";
const CHAVE_FEITOS = "plano-revisao:feitos";

const DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]; // mesma ordem do weekday() do Python
const OPCOES_TEMPO = [30, 60, 90, 120, 150, 180, 240, 300, 360, 480, 600];

function estadoInicial() {
  return {
    materia: "",
    dataProva: "",
    minutosPorDia: 120,
    diasSemana: [0, 1, 2, 3, 4],
    conteudos: [novoConteudo()],
  };
}

function novoConteudo(dados = {}) {
  return {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Math.random()),
    nome: "",
    importancia: "medio",
    dominio: "pouco",
    minutos: 120,
    ...dados,
  };
}

function lerArmazenado(chave, padrao) {
  try {
    const bruto = localStorage.getItem(chave);
    return bruto ? JSON.parse(bruto) : padrao;
  } catch {
    return padrao;
  }
}

function salvar(chave, valor) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
  }
}

let estado = lerArmazenado(CHAVE_DADOS, null) || estadoInicial();
let feitos = new Set(lerArmazenado(CHAVE_FEITOS, []));
let ultimoPlano = null;

// ---------- utilidades ----------

function hojeISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function somarDias(iso, n) {
  const [a, m, d] = iso.split("-").map(Number);
  const data = new Date(a, m - 1, d + n);
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(data.getDate()).padStart(2, "0")}`;
}

function paraData(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a, m - 1, d);
}

function formatarTempo(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

function formatarDataLonga(iso) {
  return paraData(iso).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
}

function plural(n, singular, pluralTexto) {
  return `${n} ${n === 1 ? singular : pluralTexto}`;
}

function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

// ---------- formulário ----------

const campoMateria = document.getElementById("materia");
const campoData = document.getElementById("data-prova");
const campoMinutos = document.getElementById("minutos-dia");
const textoMinutos = document.getElementById("minutos-dia-texto");
const caixaDias = document.getElementById("dias-semana");
const listaConteudos = document.getElementById("lista-conteudos");
const modeloConteudo = document.getElementById("modelo-conteudo");

function preencherFormulario() {
  campoMateria.value = estado.materia;
  campoData.value = estado.dataProva;
  campoData.min = somarDias(hojeISO(), 1);
  campoMinutos.value = estado.minutosPorDia;
  textoMinutos.textContent = formatarTempo(estado.minutosPorDia);

  caixaDias.innerHTML = "";
  DIAS.forEach((nome, i) => {
    const botao = el("button", "", nome);
    botao.type = "button";
    botao.setAttribute("aria-pressed", estado.diasSemana.includes(i));
    botao.addEventListener("click", () => {
      const marcado = estado.diasSemana.includes(i);
      estado.diasSemana = marcado ? estado.diasSemana.filter((d) => d !== i) : [...estado.diasSemana, i];
      botao.setAttribute("aria-pressed", !marcado);
      mudou();
    });
    caixaDias.appendChild(botao);
  });

  listaConteudos.innerHTML = "";
  estado.conteudos.forEach(desenharConteudo);
  atualizarContador();
}

function desenharConteudo(conteudo) {
  const card = modeloConteudo.content.firstElementChild.cloneNode(true);

  const nome = card.querySelector(".c-nome");
  nome.value = conteudo.nome;
  nome.addEventListener("input", () => {
    conteudo.nome = nome.value;
    atualizarContador();
    mudou();
  });

  card.querySelectorAll(".segmentado").forEach((grupo) => {
    const campo = grupo.dataset.campo;
    const botoes = grupo.querySelectorAll("button");
    const marcar = () =>
      botoes.forEach((b) => b.setAttribute("aria-pressed", b.dataset.valor === conteudo[campo]));
    botoes.forEach((b) =>
      b.addEventListener("click", () => {
        conteudo[campo] = b.dataset.valor;
        marcar();
        mudou();
      })
    );
    marcar();
  });

  const tempo = card.querySelector(".c-minutos");
  OPCOES_TEMPO.forEach((min) => {
    const opcao = el("option", "", formatarTempo(min));
    opcao.value = min;
    tempo.appendChild(opcao);
  });
  tempo.value = conteudo.minutos;
  tempo.addEventListener("change", () => {
    conteudo.minutos = Number(tempo.value);
    mudou();
  });

  card.querySelector(".btn-remover").addEventListener("click", () => {
    estado.conteudos = estado.conteudos.filter((c) => c.id !== conteudo.id);
    card.remove();
    atualizarContador();
    mudou();
  });

  listaConteudos.appendChild(card);
  return card;
}

function atualizarContador() {
  const preenchidos = estado.conteudos.filter((c) => c.nome.trim()).length;
  document.getElementById("contador").textContent = preenchidos ? plural(preenchidos, "conteúdo", "conteúdos") : "";
}

campoMateria.addEventListener("input", () => {
  estado.materia = campoMateria.value;
  mudou();
});

campoData.addEventListener("change", () => {
  estado.dataProva = campoData.value;
  mudou();
});

campoMinutos.addEventListener("input", () => {
  estado.minutosPorDia = Number(campoMinutos.value);
  textoMinutos.textContent = formatarTempo(estado.minutosPorDia);
  mudou();
});

document.getElementById("btn-adicionar").addEventListener("click", () => {
  const conteudo = novoConteudo();
  estado.conteudos.push(conteudo);
  desenharConteudo(conteudo).querySelector(".c-nome").focus();
});

document.getElementById("btn-exemplo").addEventListener("click", carregarExemplo);

document.getElementById("btn-limpar").addEventListener("click", () => {
  if (!confirm("Apagar a prova, os conteúdos e o progresso marcados?")) return;
  estado = estadoInicial();
  feitos = new Set();
  salvar(CHAVE_FEITOS, []);
  preencherFormulario();
  mudou();
});

function carregarExemplo() {
  estado = {
    materia: "Projeto de Algoritmos",
    dataProva: somarDias(hojeISO(), 10),
    minutosPorDia: 120,
    diasSemana: [0, 1, 2, 3, 4, 5],
    conteudos: [
      novoConteudo({ nome: "Programação Dinâmica", importancia: "muito", dominio: "nada", minutos: 360 }),
      novoConteudo({ nome: "Grafos (BFS, DFS, Dijkstra)", importancia: "muito", dominio: "pouco", minutos: 240 }),
      novoConteudo({ nome: "Algoritmos Gulosos", importancia: "medio", dominio: "pouco", minutos: 120 }),
      novoConteudo({ nome: "Divisão e Conquista", importancia: "medio", dominio: "bem", minutos: 120 }),
      novoConteudo({ nome: "Fluxo em Redes", importancia: "medio", dominio: "nada", minutos: 240 }),
      novoConteudo({ nome: "Análise de Complexidade", importancia: "pouco", dominio: "pouco", minutos: 90 }),
      novoConteudo({ nome: "NP-Completude", importancia: "pouco", dominio: "nada", minutos: 180 }),
    ],
  };
  preencherFormulario();
  mudou();
}


let espera = null;
let pedidoAtual = 0;

function mudou() {
  salvar(CHAVE_DADOS, estado);
  clearTimeout(espera);
  espera = setTimeout(calcular, 250);
}

function pedidoProServidor() {
  return {
    data_prova: estado.dataProva,
    minutos_por_dia: estado.minutosPorDia,
    dias_semana: estado.diasSemana,
    conteudos: estado.conteudos
      .filter((c) => c.nome.trim())
      .map(({ nome, importancia, dominio, minutos }) => ({ nome, importancia, dominio, minutos })),
  };
}

async function calcular() {
  const pedido = pedidoProServidor();

  if (!pedido.data_prova || !pedido.conteudos.length) {
    mostrar({ vazio: true });
    return;
  }

  const numero = ++pedidoAtual;
  try {
    const resposta = await fetch("/api/plano", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pedido),
    });
    const dados = await resposta.json();
    if (numero !== pedidoAtual) return; 

    if (!resposta.ok) {
      mostrar({ erro: dados.erro || "Não foi possível montar o plano." });
      return;
    }
    ultimoPlano = dados;
    mostrar({ plano: dados });
  } catch {
    if (numero === pedidoAtual) mostrar({ erro: "Não foi possível falar com o servidor." });
  }
}

// ---------- plano ----------

const telaVazia = document.getElementById("vazio");
const caixaErro = document.getElementById("erro");
const telaResultado = document.getElementById("resultado");

function mostrar({ vazio, erro, plano }) {
  telaVazia.hidden = !vazio;
  caixaErro.hidden = !erro;
  caixaErro.textContent = erro || "";
  if (plano) {
    telaResultado.hidden = false;
    desenharPlano(plano);
  } else if (vazio) {
    telaResultado.hidden = true;
  }
}

function desenharPlano(p) {
  const nomeMateria = estado.materia.trim();
  document.getElementById("sobretitulo").textContent = nomeMateria || "Seu plano";
  document.getElementById("titulo-plano").textContent =
    p.dias_ate_prova === 1 ? "A prova é amanhã" : `Faltam ${p.dias_ate_prova} dias para a prova`;
  document.getElementById("subtitulo-plano").textContent =
    `${plural(p.dias_de_estudo, "dia", "dias")} de estudo até ${formatarDataLonga(estado.dataProva)}, ` +
    `${formatarTempo(p.minutos_disponiveis)} no total.`;

  document.getElementById("m-cobertura").textContent = `${p.cobertura}%`;
  document.getElementById("m-barra").style.width = `${p.cobertura}%`;
  document.getElementById("m-conteudos").textContent = `${p.no_plano.length} de ${p.conteudos.length}`;
  document.getElementById("m-tempo").textContent = formatarTempo(p.minutos_planejados);

  desenharAlerta(p);
  desenharCronograma(p);
  atualizarProgresso();
  desenharCalculo(p);
}

function desenharAlerta(p) {
  const alerta = document.getElementById("alerta");
  const botao = document.getElementById("btn-mais-tempo");
  alerta.hidden = p.fora.length === 0;
  if (alerta.hidden) return;

  const nomes = p.fora.map((i) => p.conteudos[i].nome);
  const lista = nomes.length > 1 ? `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}` : nomes[0];
  const novoTempo = estado.minutosPorDia + p.minutos_extra_por_dia;

  let texto = `Ficou de fora: ${lista}. O plano priorizou o que mais pesa na nota para o tempo que cada conteúdo exige.`;
  if (novoTempo <= 480) {
    texto += ` Estudando ${formatarTempo(novoTempo)} por dia, dá pra incluir tudo.`;
    botao.hidden = false;
    botao.textContent = `Usar ${formatarTempo(novoTempo)} por dia`;
    botao.onclick = () => {
      estado.minutosPorDia = novoTempo;
      campoMinutos.value = novoTempo;
      textoMinutos.textContent = formatarTempo(novoTempo);
      mudou();
    };
  } else {
    botao.hidden = true;
  }
  document.getElementById("alerta-texto").textContent = texto;
}

function chaveFeito(data, item, p) {
  return `${data}|${p.conteudos[item.conteudo].nome}|${item.parte}`;
}

function desenharCronograma(p) {
  const lista = document.getElementById("cronograma");
  lista.innerHTML = "";
  const hoje = p.hoje;

  p.cronograma.forEach((dia) => {
    const li = el("li", "dia");
    if (dia.data === hoje) li.classList.add("hoje");
    li.appendChild(caixaData(dia.data));

    const itens = el("div", "dia-itens");
    if (dia.data === hoje) itens.appendChild(el("span", "dia-legenda", "Hoje"));

    dia.itens.forEach((item) => {
      if (item.conteudo === null) {
        const livre = el("div", "item livre");
        const marcador = el("span", "marcador", "+");
        const texto = el("span", "item-texto");
        texto.appendChild(el("span", "item-nome", "Tempo livre: exercícios e revisão geral"));
        livre.append(marcador, texto, el("span", "item-tempo", formatarTempo(item.minutos)));
        itens.appendChild(livre);
        return;
      }

      const c = p.conteudos[item.conteudo];
      const chave = chaveFeito(dia.data, item, p);
      const label = el("label", "item");
      const check = document.createElement("input");
      check.type = "checkbox";
      check.checked = feitos.has(chave);
      label.classList.toggle("feito", check.checked);
      check.addEventListener("change", () => {
        check.checked ? feitos.add(chave) : feitos.delete(chave);
        label.classList.toggle("feito", check.checked);
        salvar(CHAVE_FEITOS, [...feitos]);
        atualizarProgresso();
      });

      const texto = el("span", "item-texto");
      texto.appendChild(el("span", "item-nome", c.nome));
      if (item.partes > 1) texto.appendChild(el("span", "item-parte", `parte ${item.parte} de ${item.partes}`));
      const nomesPrioridade = { alta: "prioridade alta", media: "prioridade média", baixa: "prioridade baixa" };
      texto.appendChild(el("span", `tag tag-${c.prioridade}`, nomesPrioridade[c.prioridade]));

      label.append(check, texto, el("span", "item-tempo", formatarTempo(item.minutos)));
      itens.appendChild(label);
    });

    li.appendChild(itens);
    lista.appendChild(li);
  });

  // fecha o cronograma com o dia da prova
  const prova = el("li", "dia prova");
  prova.appendChild(caixaData(estado.dataProva));
  const texto = el("div", "dia-itens");
  texto.appendChild(el("strong", "", "Dia da prova"));
  texto.appendChild(el("span", "dia-legenda", "Descanse, revise só os resumos e boa prova!"));
  prova.appendChild(texto);
  lista.appendChild(prova);
}

function caixaData(iso) {
  const data = paraData(iso);
  const caixa = el("div", "dia-data");
  caixa.appendChild(el("span", "dia-semana-nome", DIAS[(data.getDay() + 6) % 7]));
  caixa.appendChild(el("span", "dia-numero", data.getDate()));
  caixa.appendChild(el("span", "dia-mes", data.toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")));
  return caixa;
}

function atualizarProgresso() {
  if (!ultimoPlano) return;
  let total = 0;
  let feito = 0;
  ultimoPlano.cronograma.forEach((dia) =>
    dia.itens.forEach((item) => {
      if (item.conteudo === null) return;
      total += item.minutos;
      if (feitos.has(chaveFeito(dia.data, item, ultimoPlano))) feito += item.minutos;
    })
  );
  document.getElementById("m-progresso").textContent = total ? `${Math.round((100 * feito) / total)}%` : "0%";
}

// ---------- explicação do cálculo ----------

function desenharCalculo(p) {
  const nomesImportancia = { pouco: "Pouco", medio: "Médio", muito: "Muito" };
  const nomesDominio = { nada: "Nada", pouco: "Um pouco", bem: "Bem" };
  const escolhidos = new Set(p.no_plano);

  const tabela = document.getElementById("tabela-valores");
  tabela.innerHTML = "";
  const cab = tabela.insertRow();
  ["Conteúdo", "Quanto cai", "Já sabe", "Valor", "Peso (blocos)", "No plano?"].forEach((t, i) => {
    const th = el("th", i >= 3 && i <= 4 ? "num" : "", t);
    cab.appendChild(th);
  });
  p.conteudos.forEach((c, i) => {
    const tr = tabela.insertRow();
    [
      [c.nome, ""],
      [nomesImportancia[c.importancia], ""],
      [nomesDominio[c.dominio], ""],
      [c.valor, "num"],
      [p.calculo.pesos[i], "num"],
      [escolhidos.has(i) ? "Sim" : "Não", ""],
    ].forEach(([v, classe]) => tr.appendChild(el("td", classe, v)));
  });

  const blocosTotais = p.calculo.capacidade;
  document.getElementById("calculo-resumo").textContent =
    `Capacidade da mochila: ${blocosTotais} blocos de 30 min (${formatarTempo(p.minutos_disponiveis)}). ` +
    `Melhor valor possível: ${p.calculo.melhor_valor}. ` +
    (p.calculo.tabela
      ? "Abaixo, a tabela da programação dinâmica: cada célula é o maior valor usando os conteúdos até aquela linha com aquela quantidade de tempo. As células destacadas são o caminho percorrido para descobrir quais conteúdos entraram."
      : `A tabela da programação dinâmica tem ${blocosTotais + 1} colunas, grande demais para mostrar aqui.`);

  const caixaDp = document.getElementById("tabela-dp-caixa");
  caixaDp.hidden = !p.calculo.tabela;
  if (p.calculo.tabela) desenharTabelaDp(p);
}

function desenharTabelaDp(p) {
  const { tabela: dp, caminho } = p.calculo;
  const tabela = document.getElementById("tabela-dp");
  tabela.innerHTML = "";

  const noCaminho = new Set(caminho.map(([i, c]) => `${i}-${c}`));
  const ultimaLinha = dp.length - 1;
  const ultimaColuna = dp[0].length - 1;

  const cab = tabela.insertRow();
  cab.appendChild(el("th", "nome-linha", "conteúdo \\ tempo"));
  dp[0].forEach((_, c) => cab.appendChild(el("th", "", formatarTempo(c * 30).replace(" min", "m"))));

  dp.forEach((linha, i) => {
    const tr = tabela.insertRow();
    const th = el("th", "nome-linha", i === 0 ? "(nenhum)" : p.conteudos[i - 1].nome);
    th.title = th.textContent;
    tr.appendChild(th);
    linha.forEach((valor, c) => {
      const td = el("td", "", valor);
      if (noCaminho.has(`${i}-${c}`)) td.classList.add("caminho");
      if (i === ultimaLinha && c === ultimaColuna) td.classList.add("resposta");
      tr.appendChild(td);
    });
  });
}

// ---------- início ----------

preencherFormulario();
calcular();
