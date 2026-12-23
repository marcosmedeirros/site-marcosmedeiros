// Controle Vida — widgets para o Scriptable.
// Cole no Scriptable e salve. Um script só faz todos os widgets:
// ao adicionar na tela, segure o widget, toque em "Editar Widget" e escreva em "Parameter":
//   dia  ·  tarefas  ·  habitos  ·  semana  ·  metas
// Sem nada escrito, mostra o dia. Serve nos tamanhos pequeno, médio, grande e na tela de bloqueio.
// O endereço abaixo é pessoal: vale como senha, não compartilhe.
const ENDERECO = "__ENDERECO__";

const TIPOS = ["dia", "tarefas", "habitos", "semana", "metas"];
const NOMES = { dia: "HOJE", tarefas: "TAREFAS", habitos: "HÁBITOS", semana: "SEMANA", metas: "METAS" };
const C = {
  fundo: new Color("#000000"), trilho: new Color("#22262d"), tinta: new Color("#f5f7fa"),
  fraco: new Color("#aab2be"), apagado: new Color("#6f7785"), azul: new Color("#36b6ff"),
  verde: new Color("#3df08c"), laranja: new Color("#ff9d42"), vermelho: new Color("#ff6b6b"),
};
const AREAS = { corpo: "#ff7e8a", mente: "#b59cff", pessoal: "#5fd0e6", casa: "#e8c170", dinheiro: "#9bd35a", trabalho: "#8fa3ff" };

const limpa = s => String(s || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const acha = s => TIPOS.find(t => limpa(s).startsWith(t.slice(0, 4))) || "dia";

let tipo = acha(args.widgetParameter);
let familia = config.runsInWidget ? config.widgetFamily : "medium";
let mostrar = true;

// Aberto dentro do Scriptable: escolhe o que ver, para conferir antes de pôr na tela.
if (!config.runsInWidget) {
  const qual = new Alert();
  qual.title = "Qual widget?";
  for (const t of TIPOS) qual.addAction(NOMES[t]);
  qual.addCancelAction("Fechar");
  const i = await qual.presentSheet();
  if (i < 0) mostrar = false;
  else {
    tipo = TIPOS[i];
    const tam = new Alert();
    tam.title = "Tamanho";
    for (const n of ["Pequeno", "Médio", "Grande"]) tam.addAction(n);
    tam.addCancelAction("Fechar");
    const j = await tam.presentSheet();
    if (j < 0) mostrar = false; else familia = ["small", "medium", "large"][j];
  }
}

const pequeno = familia === "small";
const grande = familia === "large" || familia === "extraLarge";
const bloqueio = String(familia).startsWith("accessory");
const largura = Math.floor(Device.screenSize().width * (pequeno ? 0.4 : 0.84)) - 28;

let dados = null;
if (mostrar) {
  try {
    const pedido = new Request(ENDERECO);
    pedido.timeoutInterval = 15;
    dados = await pedido.loadJSON();
  } catch (erro) {
    dados = null;
  }
}

// ---------- peças ----------
const texto = (pai, valor, cor, fonte, linhas) => {
  const t = pai.addText(String(valor));
  if (!bloqueio) t.textColor = cor;
  t.font = fonte;
  t.lineLimit = linhas || 1;
  return t;
};
const simbolo = (pai, nome, cor, lado) => {
  const s = SFSymbol.named(nome);
  s.applyFont(Font.systemFont(lado));
  const im = pai.addImage(s.image);
  im.imageSize = new Size(lado, lado);
  if (!bloqueio) im.tintColor = cor;
  return im;
};
const plural = (n, um, varios) => n + " " + (n === 1 ? um : varios);

function arco(ctx, cx, cy, raio, de, ate, cor, grossura) {
  const p = new Path();
  const passos = Math.max(2, Math.ceil((ate - de) / 4));
  for (let i = 0; i <= passos; i++) {
    const g = (de + (ate - de) * i / passos - 90) * Math.PI / 180;
    const ponto = new Point(cx + raio * Math.cos(g), cy + raio * Math.sin(g));
    if (i === 0) p.move(ponto); else p.addLine(ponto);
  }
  ctx.addPath(p);
  ctx.setStrokeColor(cor);
  ctx.setLineWidth(grossura);
  ctx.strokePath();
}

// O anel do app: um pedaço por coisa do dia; feito acende.
function anel(lado, itens, numero, legenda, mono) {
  const ctx = new DrawContext();
  ctx.size = new Size(lado, lado);
  ctx.opaque = false;
  ctx.respectScreenScale = true;
  const grossura = lado * 0.105, raio = lado / 2 - grossura / 2 - 1, meio = lado / 2;
  const n = itens.length;
  if (n === 0 || n > 28) {
    const parte = n ? itens.filter(i => i.feito).length / n : 0;
    arco(ctx, meio, meio, raio, 0, 360, mono ? new Color("#ffffff", 0.25) : C.trilho, grossura);
    if (parte > 0) arco(ctx, meio, meio, raio, 0, 360 * parte, mono ? Color.white() : C.verde, grossura);
  } else {
    const vao = n === 1 ? 0 : Math.min(7, 120 / n), passo = 360 / n;
    // Feitos juntos no começo do anel, para ler como progresso.
    const ordem = [...itens].sort((a, b) => (b.feito ? 1 : 0) - (a.feito ? 1 : 0));
    ordem.forEach((item, i) => {
      const cor = mono ? (item.feito ? Color.white() : new Color("#ffffff", 0.25)) : item.feito ? C.verde : item.nao_fez ? new Color("#ff6b6b", 0.55) : C.trilho;
      arco(ctx, meio, meio, raio, i * passo + vao / 2, (i + 1) * passo - vao / 2, cor, grossura);
    });
  }
  ctx.setTextAlignedCenter();
  ctx.setTextColor(mono ? Color.white() : C.tinta);
  if (legenda) {
    ctx.setFont(Font.boldSystemFont(lado * 0.27));
    ctx.drawTextInRect(String(numero), new Rect(0, lado * 0.27, lado, lado * 0.34));
    ctx.setFont(Font.systemFont(lado * 0.1));
    ctx.setTextColor(mono ? Color.white() : C.fraco);
    ctx.drawTextInRect(legenda, new Rect(0, lado * 0.6, lado, lado * 0.16));
  } else {
    ctx.setFont(Font.boldSystemFont(lado * 0.24));
    ctx.drawTextInRect(String(numero), new Rect(0, lado * 0.35, lado, lado * 0.32));
  }
  return ctx.getImage();
}

// Sete barras, de segunda a domingo.
function barras(w, h, dias) {
  const ctx = new DrawContext();
  ctx.size = new Size(w, h);
  ctx.opaque = false;
  ctx.respectScreenScale = true;
  const letras = ["S", "T", "Q", "Q", "S", "S", "D"], pe = 15, alto = h - pe;
  const cada = w / 7, gordo = Math.min(14, cada * 0.42);
  dias.forEach((d, i) => {
    const x = i * cada + (cada - gordo) / 2;
    const fundo = new Path();
    fundo.addRoundedRect(new Rect(x, 0, gordo, alto), gordo / 2, gordo / 2);
    ctx.addPath(fundo); ctx.setFillColor(C.trilho); ctx.fillPath();
    const parte = d.total ? Math.min(1, d.feitos / d.total) : 0;
    if (parte > 0) {
      const cheio = Math.max(gordo, alto * parte), barra = new Path();
      barra.addRoundedRect(new Rect(x, alto - cheio, gordo, cheio), gordo / 2, gordo / 2);
      ctx.addPath(barra); ctx.setFillColor(parte >= 1 ? C.verde : C.azul); ctx.fillPath();
    }
    ctx.setFont(d.hoje ? Font.boldSystemFont(10) : Font.systemFont(10));
    ctx.setTextColor(d.hoje ? C.tinta : C.apagado);
    ctx.setTextAlignedCenter();
    ctx.drawTextInRect(letras[i], new Rect(i * cada, alto + 2, cada, pe));
  });
  return ctx.getImage();
}

function trilho(w, parte, cor) {
  const ctx = new DrawContext(), h = 5;
  ctx.size = new Size(w, h);
  ctx.opaque = false;
  ctx.respectScreenScale = true;
  const fundo = new Path();
  fundo.addRoundedRect(new Rect(0, 0, w, h), h / 2, h / 2);
  ctx.addPath(fundo); ctx.setFillColor(C.trilho); ctx.fillPath();
  if (parte > 0) {
    const cheio = new Path();
    cheio.addRoundedRect(new Rect(0, 0, Math.max(h, w * Math.min(1, parte)), h), h / 2, h / 2);
    ctx.addPath(cheio); ctx.setFillColor(cor); ctx.fillPath();
  }
  return ctx.getImage();
}

function cabecalho(w, rotulo, direita, cor) {
  const s = w.addStack();
  s.centerAlignContent();
  texto(s, rotulo, C.fraco, Font.semiboldSystemFont(10));
  s.addSpacer();
  if (direita) texto(s, direita, cor || C.azul, Font.semiboldSystemFont(10));
}

// Uma linha: bolinha, nome e, se couber, sequência, hora ou pontos.
function linha(pai, item, extra, fonte) {
  const s = pai.addStack();
  s.centerAlignContent();
  simbolo(s, item.feito ? "checkmark.circle.fill" : item.nao_fez ? "xmark.circle" : "circle", item.feito ? C.verde : item.nao_fez ? C.vermelho : C.apagado, fonte + 1.5);
  s.addSpacer(6);
  const t = texto(s, item.titulo, item.feito || item.nao_fez ? C.apagado : C.tinta, Font.systemFont(fonte));
  t.minimumScaleFactor = 0.85;
  if (!extra) return;
  s.addSpacer();
  if (item.sequencia > 1) {
    simbolo(s, "flame.fill", C.laranja, fonte - 2);
    s.addSpacer(2);
    texto(s, item.sequencia, C.laranja, Font.semiboldSystemFont(fonte - 1.5));
  } else if (item.hora && !item.feito) texto(s, item.hora, C.fraco, Font.systemFont(fonte - 1.5));
  else if (item.pontos && !item.feito && !item.nao_fez) texto(s, "+" + item.pontos, C.apagado, Font.systemFont(fonte - 1.5));
}

function linhas(pai, itens, quantas, extra, fonte, vao) {
  itens.slice(0, quantas).forEach((item, i) => {
    if (i) pai.addSpacer(vao);
    linha(pai, item, extra, fonte);
  });
}

function vazio(w, frase) {
  w.addSpacer();
  const t = texto(w, frase, C.fraco, Font.systemFont(12), 2);
  t.centerAlignText();
  w.addSpacer();
}

// ---------- os widgets ----------
function widgetLista(w, rotulo, itens, semNada) {
  const feitos = itens.filter(i => i.feito).length;
  cabecalho(w, rotulo, itens.length ? feitos + "/" + itens.length : "", feitos === itens.length ? C.verde : C.azul);
  if (!itens.length) return vazio(w, dados.ferias ? "De férias até " + dados.ferias.ate : semNada);
  w.addSpacer(pequeno ? 7 : 8);
  if (pequeno) {
    linhas(w, itens, 5, false, 11.5, 5);
    if (itens.length > 5) { w.addSpacer(4); texto(w, "+" + (itens.length - 5), C.apagado, Font.systemFont(10)); }
  } else if (grande) {
    linhas(w, itens, 11, true, 13, 7);
    if (itens.length > 11) { w.addSpacer(6); texto(w, "+" + (itens.length - 11) + " na lista", C.apagado, Font.systemFont(10.5)); }
  } else if (itens.length > 5) {
    // Médio com muita coisa: duas colunas.
    const par = w.addStack(), meia = Math.floor((largura - 12) / 2);
    for (const k of [0, 1]) {
      if (k) par.addSpacer(12);
      const col = par.addStack();
      col.layoutVertically();
      col.size = new Size(meia, 0);
      linhas(col, itens.slice(k * 5, k * 5 + 5), 5, false, 12, 5.5);
    }
    if (itens.length > 10) { w.addSpacer(3); texto(w, "+" + (itens.length - 10), C.apagado, Font.systemFont(10)); }
  } else linhas(w, itens, 5, true, 12.5, 6);
  w.addSpacer();
}

function widgetDia(w) {
  const itens = dados.hoje.itens, p = dados.pontos, faltam = dados.hoje.total - dados.hoje.feitos;
  const resumo = !itens.length ? (dados.ferias ? "de férias" : "dia livre") : faltam === 0 ? "dia fechado" : plural(faltam, "pendente", "pendentes");
  const abertos = itens.filter(i => !i.feito && !i.nao_fez);
  if (pequeno) {
    cabecalho(w, "HOJE", dados.dia_curto, C.fraco);
    w.addSpacer(4);
    const meio = w.addStack();
    meio.addSpacer();
    meio.addImage(anel(92, itens, p.hoje.feitos, "de " + p.hoje.total)).imageSize = new Size(92, 92);
    meio.addSpacer();
    w.addSpacer(5);
    const pe = w.addStack();
    pe.addSpacer();
    texto(pe, resumo, faltam === 0 && itens.length ? C.verde : C.fraco, Font.mediumSystemFont(11));
    pe.addSpacer();
    return;
  }
  const lado = grande ? 118 : 112, topo = w.addStack();
  topo.centerAlignContent();
  topo.addImage(anel(lado, itens, p.hoje.feitos, "de " + p.hoje.total)).imageSize = new Size(lado, lado);
  topo.addSpacer(16);
  const dir = topo.addStack();
  dir.layoutVertically();
  texto(dir, "HOJE · " + dados.dia_curto.toUpperCase(), C.fraco, Font.semiboldSystemFont(10));
  dir.addSpacer(3);
  texto(dir, resumo, faltam === 0 && itens.length ? C.verde : C.tinta, Font.boldSystemFont(17));
  dir.addSpacer(7);
  if (grande) {
    dir.addImage(barras(largura - lado - 16, 62, p.dias)).imageSize = new Size(largura - lado - 16, 62);
    dir.addSpacer(4);
    texto(dir, "Semana " + p.semana.feitos + " de " + p.semana.meta, C.fraco, Font.systemFont(11));
  } else {
    if (abertos.length) linhas(dir, abertos, 3, false, 12, 5);
    else texto(dir, dados.ferias ? "Até " + dados.ferias.ate : "Nada pendente", C.fraco, Font.systemFont(12));
    dir.addSpacer(6);
    texto(dir, "Semana " + p.semana.feitos + "/" + p.semana.meta, C.apagado, Font.systemFont(10.5));
  }
  if (!grande) return;
  w.addSpacer(14);
  if (itens.length) linhas(w, itens, 7, true, 13, 7);
  else texto(w, dados.ferias ? "De férias até " + dados.ferias.ate : "Nada marcado para hoje.", C.fraco, Font.systemFont(12.5));
  w.addSpacer();
  if (dados.proximo) {
    const pe = w.addStack();
    pe.centerAlignContent();
    simbolo(pe, "calendar", C.azul, 11);
    pe.addSpacer(5);
    texto(pe, dados.proximo.titulo + (dados.proximo.dias === 0 ? " · hoje" : dados.proximo.dias === 1 ? " · amanhã" : " · em " + dados.proximo.dias + " dias"), C.fraco, Font.systemFont(11));
  }
}

function widgetSemana(w) {
  const s = dados.pontos.semana, falta = Math.max(0, s.meta - s.feitos), batida = s.meta > 0 && falta === 0;
  const frase = batida ? "meta batida" : "faltam " + falta;
  if (pequeno) {
    cabecalho(w, "SEMANA", frase, batida ? C.verde : C.fraco);
    w.addSpacer(5);
    const n = w.addStack();
    n.bottomAlignContent();
    texto(n, s.feitos, batida ? C.verde : C.tinta, Font.boldSystemFont(28));
    n.addSpacer(5);
    texto(n, "de " + s.meta, C.fraco, Font.systemFont(11));
    w.addSpacer(8);
    w.addImage(barras(largura, 58, dados.pontos.dias)).imageSize = new Size(largura, 58);
    return;
  }
  cabecalho(w, "SEMANA", dados.semana.total ? "Treinos " + dados.semana.feitos + "/" + dados.semana.total : "", C.fraco);
  w.addSpacer(8);
  const topo = w.addStack();
  topo.bottomAlignContent();
  const esq = topo.addStack();
  esq.layoutVertically();
  texto(esq, s.feitos, batida ? C.verde : C.tinta, Font.boldSystemFont(38));
  texto(esq, "de " + s.meta + " pontos", C.fraco, Font.systemFont(11.5));
  esq.addSpacer(3);
  texto(esq, frase, batida ? C.verde : C.azul, Font.semiboldSystemFont(11.5));
  topo.addSpacer();
  const lw = Math.floor(largura * 0.56);
  topo.addImage(barras(lw, 96, dados.pontos.dias)).imageSize = new Size(lw, 96);
  if (!grande) return;
  w.addSpacer(16);
  texto(w, "SEQUÊNCIAS", C.fraco, Font.semiboldSystemFont(10));
  w.addSpacer(8);
  if (!dados.sequencias.length) texto(w, "As sequências aparecem aqui.", C.fraco, Font.systemFont(12));
  dados.sequencias.slice(0, 6).forEach((h, i) => {
    if (i) w.addSpacer(7);
    const l = w.addStack();
    l.centerAlignContent();
    simbolo(l, "flame.fill", C.laranja, 12);
    l.addSpacer(6);
    texto(l, h.titulo, C.tinta, Font.systemFont(13));
    l.addSpacer();
    texto(l, plural(h.dias, "dia", "dias"), C.laranja, Font.semiboldSystemFont(12));
  });
  w.addSpacer();
}

function widgetMetas(w) {
  const metas = dados.metas, ritmos = { adiantado: ["Adiantado", C.verde], no_caminho: ["No caminho", C.azul], atrasado: ["Atrasado", C.vermelho] };
  cabecalho(w, "METAS", metas.length ? String(metas.length) : "", C.fraco);
  if (!metas.length) return vazio(w, "Crie suas metas em Você › Metas.");
  w.addSpacer(8);
  const quantas = pequeno ? 3 : grande ? 8 : 3;
  metas.slice(0, quantas).forEach((m, i) => {
    if (i) w.addSpacer(pequeno ? 7 : 9);
    const topo = w.addStack();
    topo.centerAlignContent();
    texto(topo, m.titulo, C.tinta, Font.semiboldSystemFont(pequeno ? 11.5 : 13));
    if (pequeno) {
      if (m.total) { w.addSpacer(3); w.addImage(trilho(largura, m.feito / m.total, m.feito >= m.total ? C.verde : C.azul)).imageSize = new Size(largura, 5); }
      return;
    }
    topo.addSpacer();
    const r = m.ritmo && ritmos[m.ritmo];
    if (m.total) texto(topo, m.feito + " de " + m.total + (m.unidade ? " " + m.unidade : ""), C.fraco, Font.systemFont(11));
    else if (m.comeca) texto(topo, "começa em " + plural(m.comeca, "dia", "dias"), C.apagado, Font.systemFont(11));
    else if (r) texto(topo, r[0], r[1], Font.semiboldSystemFont(11));
    else if (m.marco) texto(topo, m.marco, C.fraco, Font.systemFont(11));
    else if (m.dias !== null && m.dias >= 0) texto(topo, plural(m.dias, "dia", "dias"), C.apagado, Font.systemFont(11));
    if (m.total) { w.addSpacer(4); w.addImage(trilho(largura, m.feito / m.total, m.feito >= m.total ? C.verde : C.azul)).imageSize = new Size(largura, 5); }
  });
  if (metas.length > quantas) { w.addSpacer(6); texto(w, "+" + (metas.length - quantas), C.apagado, Font.systemFont(10)); }
  w.addSpacer();
}

// Tela de bloqueio: sem cor, o sistema pinta.
function widgetBloqueio(w, itens, rotulo) {
  const feitos = itens.filter(i => i.feito).length, proximo = itens.find(i => !i.feito && !i.nao_fez);
  const s = dados.pontos.semana;
  if (familia === "accessoryCircular") {
    w.addAccessoryWidgetBackground = true;
    const img = tipo === "semana" ? anel(60, [], s.feitos, "", true) : anel(60, itens, feitos + "/" + itens.length, "", true);
    w.addImage(img).imageSize = new Size(58, 58);
  } else if (familia === "accessoryInline") {
    texto(w, tipo === "semana" ? "Semana " + s.feitos + "/" + s.meta : rotulo + " " + feitos + "/" + itens.length + (proximo ? " · " + proximo.titulo : ""), C.tinta, Font.systemFont(12));
  } else if (tipo === "semana") {
    texto(w, "Semana " + s.feitos + " de " + s.meta, C.tinta, Font.semiboldSystemFont(13));
    texto(w, s.feitos >= s.meta && s.meta ? "meta batida" : "faltam " + Math.max(0, s.meta - s.feitos) + " pontos", C.fraco, Font.systemFont(12));
  } else if (tipo === "metas") {
    texto(w, "Metas", C.tinta, Font.semiboldSystemFont(13));
    for (const m of dados.metas.slice(0, 2)) texto(w, m.titulo + (m.total ? " " + m.feito + "/" + m.total : ""), C.fraco, Font.systemFont(12));
  } else {
    texto(w, rotulo + " " + feitos + "/" + itens.length, C.tinta, Font.semiboldSystemFont(13));
    const abertos = itens.filter(i => !i.feito && !i.nao_fez).slice(0, 2);
    if (!abertos.length) texto(w, itens.length ? "tudo feito" : "nada para hoje", C.fraco, Font.systemFont(12));
    for (const item of abertos) texto(w, item.titulo, C.fraco, Font.systemFont(12));
  }
}

// ---------- montagem ----------
if (mostrar) {
  const w = new ListWidget();
  const casa = ENDERECO.replace(/widget\.php.*$/, "");
  w.url = casa + ({ dia: "#today", tarefas: "#today", habitos: "#habits", semana: "#today", metas: "#you" })[tipo];
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);
  if (!bloqueio) { w.backgroundColor = C.fundo; w.setPadding(13, 14, 12, 14); }

  if (!dados || !dados.hoje) {
    texto(w, "Controle Vida", C.tinta, Font.semiboldSystemFont(13));
    w.addSpacer(4);
    texto(w, "Sem conexão com o site.", C.fraco, Font.systemFont(11), 2);
  } else {
    const todos = dados.hoje.itens;
    const tarefas = todos.filter(i => i.tipo !== "habit"), habitos = todos.filter(i => i.tipo === "habit");
    if (bloqueio) widgetBloqueio(w, tipo === "tarefas" ? tarefas : tipo === "habitos" ? habitos : todos, tipo === "tarefas" ? "Tarefas" : tipo === "habitos" ? "Hábitos" : "Hoje");
    else if (tipo === "tarefas") widgetLista(w, "TAREFAS", tarefas, "Nenhuma tarefa para hoje.");
    else if (tipo === "habitos") widgetLista(w, "HÁBITOS", habitos, "Nenhum hábito para hoje.");
    else if (tipo === "semana") widgetSemana(w);
    else if (tipo === "metas") widgetMetas(w);
    else widgetDia(w);
  }

  if (config.runsInWidget) Script.setWidget(w);
  else if (pequeno) await w.presentSmall();
  else if (grande) await w.presentLarge();
  else await w.presentMedium();
}
Script.complete();
