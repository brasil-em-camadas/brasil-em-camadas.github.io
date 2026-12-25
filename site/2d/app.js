/* Brasil em Camadas — app.js
   Lê o registro data/fontes.json e os arquivos de cada camada. Nada de dado escrito aqui dentro. */
"use strict";

/* níveis de confiança: [classe do selo, nome, explicação], lidos do data/fontes.json ("niveis"), o mesmo texto da página
   "Metodologia e fontes" (desde 09/11/2026; antes, escritos aqui e no app3d.js) */
const NIVEL = {};
/* versão deste arquivo (o ?v= do endereço): o fontes.json vem com a mesma, para nunca chegar um registro antigo do cache */
const VERSAO = new URL(document.currentScript.src).searchParams.get("v") || "0";
const RAMP = ["--q1", "--q2", "--q3", "--q4", "--q5"];
/* versão de teste (endereço com ?teste): visual novo em avaliação, sem mudar o site normal (selo "Teste" no título).
   Em 25 e 26/10/2026 tudo o que estava em teste foi para o site normal, a pedido do Edu; hoje o teste não tem nada a mais */
const TESTE = new URLSearchParams(location.search).has("teste");
/* ?uf=RS abre o mapa já no estado (link das páginas "<estado> em números") */
const UF_INICIAL = (new URLSearchParams(location.search).get("uf") || "").trim().toUpperCase();
if (TESTE) document.documentElement.classList.add("teste");
/* fundo inteiro com profundidade (icones.js, fundoSite): na versão leve, a imagem do chão de hexágonos (fundo B), que
   aparece no rodapé; no site normal desde 26/10/2026 */
fundoSite("../");
/* aviãozinho (desenho em 24 × 24), usado nos aeroportos */
const AVIAO = "M2 13l9-2V4c0-1 2-1 2 0v7l9 2v2l-9-1v5l3 2v1l-4-1-4 1v-1l3-2v-5l-9 1z";
/* ícones por município só dentro do estado escolhido (como no globo); boi em 24 × 24 */
/* desde 25/10/2026 (diretriz God's Eye View, aprovada pelo Edu): usinas, poços, celular, 5G e pedágios também (círculos no
   Brasil, medalhões no estado escolhido); portos e refinarias, medalhão no mapa todo (desenhos e cores em icones.js) */
const NO_ESTADO = new Set(["boi", "lav", "usinas", "oil", "celm", "g5", "pedagio", "velm", "g5c", "blm"]);
/* escolher um estado com a pintura ligada a estas camadas liga os ícones sozinho (só boi e lavouras, como antes) */
const AUTO_ESTADO = new Set(["boi", "lav"]);
/* camadas que começam desligadas e ligam sozinhas ao escolher um estado, desligando de novo ao voltar ao Brasil (pedido do
   Edu em 26/10/2026); se a pessoa mexer nelas, vale o que ela escolheu */
const COM_ESTADO = new Set(["passa", "rodest"]);
const autoEstado = (camadas, sel) => camadas.filter(l => COM_ESTADO.has(l.id) && l.nivel !== "pendente").forEach(l => {
  if (sel && !l.on && !l.mexeu) { l.on = true; l.auto = true; }
  if (!sel && l.auto) { l.on = false; l.auto = false; }
});
const BOI = "M2.6 10.4Q3.4 8.4 5.2 8.1L4.3 5.9 5.7 7.8 6.6 7.7 7.3 5.9 7.4 8.1Q8.2 8.5 9.4 8.5L18.2 8.4Q20.6 8.4 20.9 10.6L21.5 14 20.8 14.1 20.4 11.8Q20.2 13.2 19.6 14L19.7 19.6 18.1 19.6 17.8 15.2 10.4 15.2 10 19.6 8.4 19.6 8.1 14.6Q7.1 13.7 6.8 12.7 5.6 12.9 4.3 12.6 3 12.3 2.6 11.6Z";
/* foguete de Alcântara (desenho em 24 × 34, igual ao do globo; a base fica no ponto) */
const FOGUETE = `<path class="chama" d="M10 27.2Q12 34 14 27.2z" fill="#ffc45a"/>
  <path d="M7.6 17.5L3.4 24.4v2.6l4.2-3.4zM16.4 17.5l4.2 6.9v2.6l-4.2-3.4z" fill="#ff7a6b" stroke="#1a1206" stroke-width="1"/>
  <path d="M9.6 23h4.8l.8 4.2H8.8z" fill="#7a7064" stroke="#1a1206" stroke-width="1"/>
  <path d="M12 2c4 4 5.2 9.4 4.6 21H7.4C6.8 11.4 8 6 12 2z" fill="#f3efe6" stroke="#1a1206" stroke-width="1.2"/>
  <path d="M12 2.6c2.4 2.4 3.6 5 4.1 7.6H7.9c.5-2.6 1.7-5.2 4.1-7.6z" fill="#e6b450"/>
  <circle cx="12" cy="14.2" r="2.1" fill="#2b3c4d" stroke="#1a1206" stroke-width=".9"/><circle cx="11.3" cy="13.5" r=".6" fill="#cfe6ff"/>`;
/* faixas da pintura (escolha do Edu em 23/10/2026), iguais às do globo: cinza forte = sem número; cinza fraco = nenhum (ex.:
   "sem produção") ou, nas pinturas de total, menos de 0,1% do Brasil (soma dos estados). Esses estados saem da escala,
   e as 5 faixas (quintis, a mesma conta do globo) são feitas só com os outros. Em taxas e porcentagens, só o zero é "nenhum". */
function quintis(vals) {
  const s = [...vals].sort((a, b) => a - b), q = [0.2, 0.4, 0.6, 0.8].map(p => s[Math.floor(p * (s.length - 1))]);
  return v => q.filter(t => v > t).length;
}
function classesEscala(P, ufs) {
  const v = {}; ufs.forEach(s => { v[s] = P.val(s); });
  const total = P.por === "total" ? ufs.reduce((a, s) => a + (v[s] > 0 ? v[s] : 0), 0) : 0;
  const nada = s => (v[s] == null && !!P.vazio) || v[s] === 0;
  const pouco = s => !nada(s) && v[s] != null && P.por === "total" && v[s] < total * 0.001;
  const escala = ufs.filter(s => v[s] != null && !nada(s) && !pouco(s)).map(s => v[s]);
  const q = quintis(escala), c = {};
  ufs.forEach(s => { c[s] = v[s] == null && !P.vazio ? "forte" : nada(s) || pouco(s) ? "fraco" : q(v[s]); });
  return { c, escala, forte: ufs.some(s => c[s] === "forte"),
    fraco: [ufs.some(nada) ? (P.vazio || "zero") : "", ufs.some(pouco) ? "menos de 0,1% do Brasil" : ""].filter(Boolean).join(" ou ") };
}
/* contorno do Brasil: os trechos de divisa que aparecem num estado só (a costa e a fronteira com os vizinhos);
   os que aparecem em dois estados são divisa entre estados */
function contornoBrasil(geo) {
  const chave = (a, b) => (a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])) ? a + ";" + b : b + ";" + a;
  const aneis = [], usos = new Map(), linhas = [];
  geo.features.forEach(f => { const g = f.geometry; (g.type === "Polygon" ? [g.coordinates] : g.coordinates).forEach(pl => pl.forEach(r => aneis.push(r))); });
  for (const r of aneis) for (let i = 0; i < r.length - 1; i++) { const k = chave(r[i], r[i + 1]); usos.set(k, (usos.get(k) || 0) + 1); }
  for (const r of aneis) {
    let atual = null;
    for (let i = 0; i < r.length - 1; i++) {
      if (usos.get(chave(r[i], r[i + 1])) === 1) { if (!atual) { atual = [r[i]]; linhas.push(atual); } atual.push(r[i + 1]); }
      else atual = null;
    }
  }
  return { type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: linhas } };
}
const fmt = n => n.toLocaleString("pt-BR");
const fmt1 = n => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
/* dólares em palavras (comércio exterior): US$ 61,2 bilhões, US$ 850 milhões, US$ 12 mil */
const fmtUSD = n => { if (n == null) return "—"; const a = Math.abs(n), s = n < 0 ? "−" : "";
  const p = (x, um, v) => `${s}US$ ${fmt1(x)} ${x < 2 ? um : v}`;
  return a >= 1e9 ? p(a / 1e9, "bilhão", "bilhões") : a >= 1e6 ? p(a / 1e6, "milhão", "milhões") : a >= 1e3 ? `${s}US$ ${fmt(Math.round(a / 1e3))} mil` : `${s}US$ ${fmt(Math.round(a))}`; };
/* velocidade em Mbps: inteiro a partir de 100; abaixo de 1, "menos de 1" */
const mbps = x => x == null ? "—" : x < 0.95 ? "menos de 1" : x >= 100 ? fmt(Math.round(x)) : fmt1(x);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
/* valores em mil R$ (padrão do IBGE) viram "R$ 71,3 bi" ou "R$ 251 mi" */
const kmTxt = a => a >= 1e6 ? `${(a / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} milhão de km²` : `${fmt(Math.round(a / 1e3))} mil km²`;
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const reais = mil => mil >= 1e6 ? `R$ ${fmt1(mil / 1e6)} bi` : mil >= 1e3 ? `R$ ${fmt(Math.round(mil / 1e3))} mi` : `R$ ${fmt(Math.round(mil))} mil`;
const pill = n => { const v = NIVEL[n] || NIVEL.pendente || ["", n]; return `<span class="pill ${v[0]}">${v[1]}</span>`; };

async function getJSON(p) {
  try { const r = await fetch(p); if (!r.ok) return null; return await r.json(); } catch { return null; }
}

function rewind(f) {
  const g = f.geometry || f;
  if ((g.type === "Polygon" || g.type === "MultiPolygon") && d3.geoArea(g) > 2 * Math.PI) {
    if (g.type === "Polygon") g.coordinates.forEach(r => r.reverse());
    else g.coordinates.forEach(p => p.forEach(r => r.reverse()));
  }
  return f;
}

(async function main() {
  const F = await getJSON("../data/fontes.json?v=" + VERSAO);
  const estados = await getJSON("../data/geo/estados.json");
  if (!F || !estados) {
    document.getElementById("ficha").innerHTML = `<p class="note">Não foi possível carregar os dados do mapa. Recarregue a página.</p>`;
    return;
  }
  Object.entries(F.niveis || {}).filter(([, n]) => TESTE || !n.teste).forEach(([k, n]) => { NIVEL[k] = ["n-" + k, n.nome, n.explica]; });
  estados.features.forEach(rewind);
  const viz = await getJSON("../data/geo/mundo.json");
  if (viz) viz.features.forEach(rewind);
  const NAME = {}; estados.features.forEach(f => NAME[f.properties.sigla] = f.properties.name);

  /* carrega cada camada; arquivo ausente vira "em apuração" */
  const DATA = {}, UNICO = {};
  /* camadas "sob_demanda" (arquivos grandes que começam desligados) só são baixadas quando alguém liga a camada */
  /* camadas marcadas "teste" no fontes.json só existem na versão de teste */
  /* "so_globo": camadas que só existem no globo (ex.: comércio com o mundo, que pinta os países) */
  F.camadas = F.camadas.filter(l => (TESTE || !l.teste) && !l.so_globo);
  F.pintura = F.pintura.filter(p => TESTE || !p.teste);
  await Promise.all([...F.pintura, ...F.camadas].filter(l => l.arquivo && !l.sob_demanda).map(async l => {
    DATA[l.id] = await (UNICO[l.arquivo] || (UNICO[l.arquivo] = getJSON("../data/" + l.arquivo)));
    if (!DATA[l.id] && l.nivel) l.nivel = "pendente";
  }));
  /* camadas do mar: cada arquivo traz a área ("area"), as linhas de limite ("limite", "base") e os rótulos */
  const parte = (id, p) => DATA[id] && DATA[id].features ? DATA[id].features.filter(f => f.properties.parte === p) : [];
  ["zee", "mt", "presal"].forEach(id => parte(id, "area").forEach(rewind));   /* as camadas sob demanda acertam o sentido ao chegar */
  const POP = DATA.pop ? DATA.pop.valores : {};
  const popTot = Object.values(POP).reduce((a, b) => a + b, 0);

  const PAINT = [{ id: "none", nome: "Sem cor" }, ...F.pintura.map(p => ({
    ...p, ok: !!DATA[p.id],
    nivel: DATA[p.id] ? DATA[p.id].nivel : "pendente",
    val: !DATA[p.id] ? null
      : p.por === "per_capita" ? s => (DATA[p.id].valores[s] && POP[s]) ? DATA[p.id].valores[s].valor / POP[s] * 1e5 : null
      : s => { const v = DATA[p.id].valores[s]; return v == null ? null : (typeof v === "object" ? (v[p.campo || "valor"] ?? null) : v); },
    fmt: p.formato === "dolar" ? fmtUSD : p.por === "per_capita" || p.por === "percentual" || p.por === "taxa" ? fmt1 : fmt,
    unidade: p.unidade || (DATA[p.id] && DATA[p.id].unidade) || ""
  }))];
  /* versão de teste: período e comparação nas pinturas que têm acervo (periodos.js); ao mudar, refaz o mapa e a ficha */
  if (TESTE && typeof PERIODOS !== "undefined") PERIODOS.iniciar({ NIVEL, aoMudar: () => { render(); ficha(); } });
  const PER = TESTE && typeof PERIODOS !== "undefined";
  /* versão de teste: a posição do Brasil no mundo (FAO, mundo.js), na ficha do Brasil e embaixo das pinturas */
  const MUN = TESTE && typeof BRMUNDO !== "undefined";
  const LAYERS = F.camadas.map(l => ({ ...l, on: !!l.ligada && l.nivel !== "pendente" }));
  /* camadas ligadas a uma pintura (ex.: Rebanho bovino → rebanho por município): clicar de novo na pintura liga e desliga */
  const camadasDa = id => { const P = PAINT.find(p => p.id === id);
    return ((P && P.camadas) || []).map(c => LAYERS.find(l => l.id === c)).filter(l => l && l.nivel !== "pendente"); };
  /* o que o ministério escolhido liga sozinho (em "Todos", as camadas que começam ligadas) */
  const padrao = l => minF === "todos" ? !!l.ligada : l.ministerio === minF && l.no_filtro !== false;
  let proxima = "ligar";   /* botão das camadas: ligar todas → desligar todas → padrão */

  let paint = "pop", sel = null, minF = "todos";

  /* ---------- mapa ---------- */
  const stage = document.getElementById("stage");
  const svg = d3.select("#map");
  const root = svg.append("g");
  /* textura de solo para os outros países, gerada na hora */
  const defs = svg.append("defs");
  /* um padrão por medalhão (o desenho acompanha o tamanho de cada círculo, como o das lavouras) */
  Object.entries(IMG_ICO).forEach(([nome, [ic, cv]]) => {
    const pd = defs.append("pattern").attr("id", "pad-ico-" + nome).attr("patternContentUnits", "objectBoundingBox").attr("width", 1).attr("height", 1);
    pd.append("circle").attr("cx", 0.5).attr("cy", 0.5).attr("r", 0.5).attr("fill", MEDALHAO);
    pd.append("g").attr("transform", "translate(.1625,.1625) scale(.028125)").style("color", `var(${cv})`).html(iconeSVG(ICONES[ic]));
  });
  /* clicar num ponto abre o estado dele; dentro do estado escolhido, o clique não fecha o estado (como no boi) */
  const abrir = u => { if (u && sel !== u) select(u); };
  (function terra() {
    const c = document.createElement("canvas"); c.width = c.height = 160;
    const x = c.getContext("2d"); x.fillStyle = "#2c2a1d"; x.fillRect(0, 0, 160, 160);
    for (let i = 0; i < 2600; i++) {
      const v = Math.random();
      x.fillStyle = v < .5 ? `rgba(70,64,40,${.25 + v * .4})` : v < .85 ? `rgba(28,30,20,${.3 + v * .3})` : `rgba(120,104,70,${.18})`;
      x.fillRect(Math.random() * 160, Math.random() * 160, 1 + Math.random() * 2.4, 1 + Math.random() * 2.4);
    }
    defs.append("pattern").attr("id", "terra").attr("patternUnits", "userSpaceOnUse").attr("width", 160).attr("height", 160)
      .append("image").attr("href", c.toDataURL()).attr("width", 160).attr("height", 160);
  })();
  /* hachura (listras diagonais) da plataforma continental ainda em análise na ONU */
  defs.append("pattern").attr("id", "hachura").attr("patternUnits", "userSpaceOnUse").attr("width", 5).attr("height", 5)
    .attr("patternTransform", "rotate(45)").append("line").attr("class", "hach-l").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 5);
  const flowP = root.append("path").attr("class", "flow");
  const gGrat = root.append("path").attr("class", "grat");
  const vizP = root.append("g").selectAll("path").data(viz ? viz.features : []).join("path").attr("class", "viz");
  /* relevo: imagem colorida da região (oceano transparente) e sombra detalhada só no Brasil */
  const REL = await getJSON("../data/relevo/relevo.json");
  const imgMundo = REL && REL.mundo ? root.append("image").attr("class", "relevo-cor").attr("href", "../data/relevo/" + REL.mundo.arquivo).attr("preserveAspectRatio", "none") : null;
  const imgCor = REL && REL.cor ? root.append("image").attr("class", "relevo-cor").attr("href", "../data/relevo/" + REL.cor.arquivo).attr("preserveAspectRatio", "none") : null;
  const vizB = root.append("g").selectAll("path").data(viz ? viz.features : []).join("path").attr("class", "viz-borda");
  const ROTULOS = ["Argentina", "Uruguai", "Paraguai", "Bolívia", "Peru", "Colômbia", "Venezuela", "Chile", "Equador"];
  /* países pequenos do norte com posição ajustada à mão (a Guiana Francesa faz parte da França na base mundial); oceanos */
  const EXTRAS = [{ n: "Guiana", c: [-58.9, 5.7], peq: true }, { n: "Suriname", c: [-55.8, 4.4], peq: true }, { n: "Guiana\nFrancesa", c: [-53.1, 4.3], peq: true },
    { n: "Oceano Atlântico", c: [-26, -30], mar: true }, { n: "Oceano Pacífico", c: [-92, -12], mar: true }];
  const lbls = root.append("g").selectAll("text")
    .data([...(viz ? viz.features.filter(f => ROTULOS.includes(f.properties.NAME_PT)).map(f => ({ n: f.properties.NAME_PT, c: d3.geoCentroid(f) })) : []), ...EXTRAS])
    .join("text").attr("class", d => "viz-lbl" + (d.mar ? " mar" : "") + (d.peq ? " peq" : ""))
    .each(function (d) { const p = d.n.split("\n"); d3.select(this).selectAll("tspan").data(p).join("tspan").attr("x", 0).attr("dy", (_, i) => i ? "1.15em" : (p.length > 1 ? "-0.3em" : 0)).text(s => s); });
  const ROT = await getJSON("../data/geo/rotulos.json") || { capitais: [], estados: [], ilhas: [] };
  /* capitais dos países vizinhos (Natural Earth) */
  const CAPVIZ = await getJSON("../data/geo/capitais_vizinhos.json");
  const gPce = root.append("g");
  /* camadas sob demanda (zona contígua, plataforma estendida, poços, plataformas, campos, rebanho): começam vazias
     e são desenhadas quando o arquivo chega (ver baixarSobDemanda e DESENHA, mais abaixo) */
  let pceA = gPce.selectAll("path.pce-area"), pceL = gPce.selectAll("path.pce-lim"), pceT = gPce.selectAll("text");
  function desenharPce() {
    parte("pce", "area").forEach(rewind);
    pceA = gPce.selectAll("path.pce-area").data(parte("pce", "area")).join("path").attr("class", d => "pce-area " + d.properties.status);
    pceA.append("title").text(d => `Plataforma continental estendida · ${d.properties.nome}: ${d.properties.situacao}. ` +
      `Área no desenho ≈ ${kmTxt(d.properties.area_km2)}; Marinha: ${d.properties.area_marinha}. ${d.properties.fonte_curta}. Sem valor legal.`);
    pceL = gPce.selectAll("path.pce-lim").data(parte("pce", "limite")).join("path").attr("class", d => "pce-lim " + d.properties.status);
    pceT = gPce.selectAll("text").data(parte("pce", "rotulo")).join("text").attr("class", "pce-lbl")
      .each(function (d) { const p = d.properties.texto.split("\n"); d3.select(this).selectAll("tspan").data(p).join("tspan").attr("x", 0).attr("dy", (_, i) => i ? "1.25em" : "-0.3em").text(t => t); });
  }
  const gZee = root.append("g");
  const zeeA = gZee.selectAll("path.zee-area").data(parte("zee", "area")).join("path").attr("class", "zee-area");
  const zeeL = gZee.selectAll("path.zee-lim").data(parte("zee", "limite")).join("path").attr("class", "zee-lim");
  const zeeTxt = gZee.append("text").attr("class", "zee-lbl").text("Zona Econômica Exclusiva · 200 milhas");
  const ilhas = gZee.append("g").selectAll("g").data(ROT.ilhas || []).join("g").attr("class", "ilha");
  ilhas.append("circle").attr("r", 2.4);
  ilhas.append("text").attr("x", d => d.dx).attr("y", d => d.dy).attr("text-anchor", d => d.a).text(d => d.n);
  ilhas.append("title").text(d => d.nome_completo);
  const gZc = root.append("g");
  let zcA = gZc.selectAll("path.zc-area"), zcL = gZc.selectAll("path.zc-lim");
  function desenharZc() {
    parte("zc", "area").forEach(rewind);
    zcA = gZc.selectAll("path.zc-area").data(parte("zc", "area")).join("path").attr("class", "zc-area");
    zcL = gZc.selectAll("path.zc-lim").data(parte("zc", "limite")).join("path").attr("class", "zc-lim");
  }
  const gMt = root.append("g");
  const mtA = gMt.selectAll("path.mt-area").data(parte("mt", "area")).join("path").attr("class", "mt-area");
  const mtL = gMt.selectAll("path.mt-lim").data([...parte("mt", "limite"), ...parte("mt", "base")]).join("path")
    .attr("class", d => d.properties.parte === "base" ? "mt-base" : "mt-lim");
  const MAR = () => [pceA, pceL, zeeA, zeeL, zcA, zcL, mtA, mtL];
  const states = root.append("g").selectAll("path").data(estados.features).join("path")
    .attr("class", "st").attr("tabindex", 0).attr("aria-label", d => d.properties.name)
    .on("click", (e, d) => { e.stopPropagation(); select(d.properties.sigla); })
    .on("keydown", (e, d) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(d.properties.sigla); } });
  const clipBr = defs.append("clipPath").attr("id", "clip-br").attr("clipPathUnits", "userSpaceOnUse").append("path");
  const imgSombra = REL && REL.sombra ? root.append("image").attr("class", "relevo-sombra").attr("href", "../data/relevo/" + REL.sombra.arquivo)
    .attr("preserveAspectRatio", "none").attr("clip-path", "url(#clip-br)") : null;
  states.append("title").text(d => d.properties.name);
  /* o estado sob o mouse vai para cima dos vizinhos, para o contorno realçado aparecer inteiro */
  states.on("mouseenter.realce", function () { if (this.nextElementSibling) this.parentNode.appendChild(this); });
  /* contorno do Brasil em destaque (brilho dourado por baixo de uma linha cheia) */
  const contornoBr = contornoBrasil(estados);
  const gBr = root.append("g");
  if (contornoBr) { gBr.append("path").attr("class", "contorno-br-brilho"); gBr.append("path").attr("class", "contorno-br"); }
  /* fronteira terrestre na cor do tipo (em rio ou lagoa, seca, seca na mata), por cima do contorno dourado */
  const COM_PAIS = { URU: "o Uruguai", ARG: "a Argentina", PAR: "o Paraguai", BOL: "a Bolívia", PER: "o Peru", COL: "a Colômbia", VEN: "a Venezuela",
    GUY: "a Guiana", SUR: "o Suriname", GUF: "a Guiana Francesa (França)" };
  const gFront = root.append("g");
  const FT = DATA.fronttipo ? DATA.fronttipo.features : [];
  const frontB = gFront.selectAll("path.front-borda").data(FT).join("path").attr("class", "front-borda");
  const frontL = gFront.selectAll("path.front").data(FT).join("path").attr("class", d => "front t-" + d.properties.t);
  frontL.append("title").text(d => { const p = d.properties, M = DATA.fronttipo.meta;
    const tipo = p.t === "rio" ? "em rio" : p.t === "lagoa" ? "em lagoa" : p.t === "mata" ? "seca, na mata" : "seca";
    return `Fronteira com ${COM_PAIS[p.p] || M.paises[p.p]}${p.n ? " · " + p.n : ""}: fronteira ${tipo}. Extensão oficial: ${fmt(M.km_oficial[p.p])} km (${M.km_oficial_fonte}). `
      + "Tipo: classificação do projeto com a BC250 e a cobertura da terra do IBGE (2020), aproximada."; });
  const gCampos = root.append("g");
  let camposP = gCampos.selectAll("path");
  function desenharCampos() {
    DATA.campos.features.forEach(rewind);
    camposP = gCampos.selectAll("path").data(DATA.campos.features).join("path").attr("class", "campo");
    camposP.append("title").text(d => { const p = d.properties;
      return `Campo ${p.nome} · ${p.etapa}${p.fluido ? " · " + p.fluido : ""}${p.operador ? ". Operador: " + p.operador : ""}${p.bacia ? ". Bacia " + p.bacia : ""}${p.inicio ? ", produção desde " + p.inicio : ""}. Fonte: ANP.`; });
  }
  const gPresal = root.append("g");
  const presalP = gPresal.selectAll("path").data(parte("presal", "area")).join("path").attr("class", "presal");
  const presalT = gPresal.selectAll("text").data(parte("presal", "rotulo")).join("text").attr("class", "presal-lbl").text(d => d.properties.texto);
  /* rodovias (IBGE, BC250): estaduais pavimentadas sob demanda, por baixo; federais com traço cheio (pavimentadas,
     ou tracejado (sem pavimento) */
  const gRodEst = root.append("g");
  let rodEstP = gRodEst.selectAll("path");
  /* cada estadual com uma borda escura por baixo (o mesmo desenho duas vezes), para aparecer sobre a pintura dourada */
  function desenharRodEst() {
    gRodEst.selectAll("path.est-borda").data(DATA.rodest.features).join("path").attr("class", "road est-borda");
    gRodEst.selectAll("path.est").data(DATA.rodest.features).join("path").attr("class", "road est");
    rodEstP = gRodEst.selectAll("path");
  }
  const gRod = root.append("g");
  const roads = gRod.selectAll("path").data(DATA.rod ? DATA.rod.features : []).join("path")
    .attr("class", d => "road" + (d.properties.p ? "" : " terra") + (d.properties.e ? " est-adm" : ""));
  /* pista dupla (DNIT, SNV de out/2026): borda escura, faixa clara e um traço escuro no meio (o canteiro) = duas pistas */
  const gDup = root.append("g");
  const DUP = DATA.dup ? DATA.dup.features : [];
  const dupB = gDup.selectAll("path.dup-borda").data(DUP).join("path").attr("class", "dup-borda");
  const dupL = gDup.selectAll("path.dup").data(DUP).join("path").attr("class", d => "dup" + (d.properties.d === 2 ? " obra" : ""));
  const dupM = gDup.selectAll("path.dup-meio").data(DUP).join("path").attr("class", "dup-meio");
  dupL.append("title").text(d => `${d.properties.br}${d.properties.u ? " (" + d.properties.u + ")" : ""}: ${d.properties.d === 1 ? "pista dupla" : "em obra de duplicação"} (${DATA.dup.meta.fonte}).`);
  /* fluxo nas rodovias federais (DNIT, VMDa 2025), sob demanda: largura pelos veículos por dia, cor pela
     parte de ônibus e caminhões */
  const gVmda = root.append("g");
  let vmdaP = gVmda.selectAll("path");
  const FX_VM = p => p < 0 ? 0 : p >= 55 ? 4 : p >= 40 ? 3 : p >= 25 ? 2 : 1;
  function desenharVmda() {
    const M = DATA.vmda.meta;
    vmdaP = gVmda.selectAll("path").data(DATA.vmda.features).join("path").attr("class", d => "vmda f" + FX_VM(d.properties.p))
      .style("stroke-width", d => (0.5 + 0.011 * Math.sqrt(d.properties.v)).toFixed(2) + "px");
    vmdaP.append("title").text(d => { const p = d.properties;
      return `${p.br ? "BR-" + p.br : "Rodovia federal"}${p.u ? " (" + p.u + ")" : ""}: ≈ ${fmt(p.v)} veículos por dia, nos dois sentidos`
        + `${p.p >= 0 ? "; ônibus e caminhões: " + p.p + "%" : ""}. ${M.fonte}; ${M.nota}.`; });
    if (path) vmdaP.attr("d", path);
  }
  const RAIL = DATA.rail ? DATA.rail.trechos : [];
  const gRail = root.append("g");
  /* ferrovia no símbolo clássico (24/10/2026): faixa escura por baixo, miolo claro com "dormentes" */
  const railsB = gRail.append("g").selectAll("path").data(RAIL).join("path").attr("class", d => "rail-borda" + (d.obra ? " obra" : ""));
  const rails = gRail.append("g").selectAll("path").data(RAIL).join("path").attr("class", d => "rail" + (d.obra ? " obra" : ""));
  rails.append("title").text(d => `Ferrovia${d.obra ? " em obras" : ""} · ${d.op}${d.b ? " · bitola " + d.b.toLowerCase() : ""}${d.si ? " · a base não informa se está em operação" : ""} (IBGE, BC250 2025)`);
  /* linhas de transmissão (EPE), sob demanda: mais grossas quanto maior a tensão */
  const gLt = root.append("g");
  let ltP = gLt.selectAll("path");
  function desenharLt() {
    ltP = gLt.selectAll("path").data(DATA.lt.features).join("path").attr("class", "lt")
      .style("stroke-width", d => (0.5 + Math.max(0, d.properties.kv - 230) / 570 * 1.5).toFixed(2));
  }
  /* subestações (EPE), sob demanda: losango, maior quanto mais alta a tensão */
  const gSe = root.append("g");
  let seP = gSe.selectAll("path");
  function desenharSe() {
    seP = gSe.selectAll("path").data(DATA.se.features.map(f => ({ ...f.properties, c: f.geometry.coordinates }))).join("path").attr("class", "se")
      .attr("d", d => d3.symbol(d3.symbolDiamond, d.kv >= 700 ? 46 : d.kv >= 440 ? 30 : 18)());
    seP.append("title").text(d => `${d.n} · subestação ${d.t} kV${d.ano ? ", em operação desde " + d.ano : ""}${d.c ? ". " + d.c : ""} (EPE).`);
  }
  /* gasodutos e oleodutos (ANP), sob demanda */
  const gDutos = root.append("g");
  let dutosP = gDutos.selectAll("path");
  function desenharDutos() {
    dutosP = gDutos.selectAll("path").data(DATA.dutos.features).join("path")
      .attr("class", d => "duto " + d.properties.f + (d.properties.t === "transporte" ? "" : " fino"));
  }
  /* poços em produção: [lon, lat, boe/dia, barris/dia, mil m³ de gás/dia, poço, campo, UF, mar/terra] */
  /* rebanho bovino por município: desenhado quando o arquivo chega (camada sob demanda) */
  const gBoi = root.append("g");
  let boiC = gBoi.selectAll("circle");
  const posBoi = () => boiC.attr("cx", d => proj(d.c)[0]).attr("cy", d => proj(d.c)[1]);
  function desenharBoi() {
    const M = DATA.boi;
    /* no estado escolhido, o círculo vira medalhão com o boi (padrão que acompanha o tamanho de cada círculo) */
    if (!document.getElementById("pad-boi")) {
      const pd = defs.append("pattern").attr("id", "pad-boi").attr("patternContentUnits", "objectBoundingBox").attr("width", 1).attr("height", 1);
      pd.append("circle").attr("cx", 0.5).attr("cy", 0.5).attr("r", 0.5).attr("fill", "rgba(16,10,4,.88)");
      pd.append("path").attr("d", BOI).attr("fill", "#f3dfae").attr("transform", "translate(.15,.12) scale(.0292)");
    }
    /* r0 = raio do círculo; ri = raio do medalhão (no estado escolhido) */
    boiC = gBoi.selectAll("circle").data(M.municipios.map(m => ({ c: [m[0], m[1]], b: m[2], n: m[3], u: m[4],
      r0: Math.max(0.6, Math.min(8, 0.6 + Math.sqrt(m[2]) * 0.0045)), ri: Math.min(10, 2.4 + Math.sqrt(m[2]) * 0.005) })))
      .join("circle").attr("class", "boi");
    /* clicar num ponto abre o estado dele; dentro do estado escolhido, o clique não fecha o estado */
    boiC.on("click", (e, d) => { e.stopPropagation(); if (sel !== d.u) select(d.u); });
    iconesNoEstado();
    boiC.append("title").text(d => `${d.n} · ${d.u}: ${fmt(d.b)} cabeças de gado bovino (IBGE, Pesquisa da Pecuária Municipal ${M.meta.referencia}). O ponto fica na sede do município.`);
  }
  /* principal lavoura de cada município (IBGE, PAM), sob demanda: cor pela lavoura, tamanho pelo valor de todas as lavouras */
  const gLav = root.append("g");
  let lavC = gLav.selectAll("circle");
  function desenharLav() {
    const M = DATA.lav;
    /* no estado escolhido, um medalhão por lavoura (desenho em icones.js), com o mesmo encaixe do boi */
    if (!document.getElementById("pad-lav-soja")) Object.keys(ICONES).forEach(g => {
      const pd = defs.append("pattern").attr("id", "pad-lav-" + g).attr("patternContentUnits", "objectBoundingBox").attr("width", 1).attr("height", 1);
      pd.append("circle").attr("cx", 0.5).attr("cy", 0.5).attr("r", 0.5).attr("fill", MEDALHAO);
      pd.append("g").attr("transform", "translate(.1625,.1625) scale(.028125)").style("color", `var(--lav-${g})`).html(iconeSVG(ICONES[g]));
    });
    lavC = gLav.selectAll("circle").data(M.municipios.map(m => ({ c: [m[0], m[1]], v: m[2], g: m[3], p: m[4], pv: m[5], n: m[6], u: m[7],
      r0: Math.max(0.6, Math.min(9, 0.6 + Math.sqrt(m[2]) * 0.0028)), ri: Math.min(10, 2.4 + Math.sqrt(m[2]) * 0.0028) }))).join("circle").attr("class", d => "lav g-" + d.g);
    lavC.on("click", (e, d) => { e.stopPropagation(); if (sel !== d.u) select(d.u); });
    iconesNoEstado();
    lavC.append("title").text(d => `${d.n} · ${d.u}: principal lavoura ${d.p} (${reais(d.pv)}, ${fmt(Math.round(d.pv / d.v * 100))}% do valor); todas as lavouras ${reais(d.v)} (IBGE, Produção Agrícola Municipal ${M.meta.referencia}). O ponto fica na sede do município.`);
  }
  /* usinas de energia (ANEEL, SIGA; 1 MW ou mais), sob demanda: cor pela fonte, tamanho pela potência; clicar abre o estado */
  const gUsinas = root.append("g");
  let usinasC = gUsinas.selectAll("circle");
  function desenharUsinas() {
    const M = DATA.usinas.meta;
    usinasC = gUsinas.selectAll("circle").data(DATA.usinas.usinas.map(u => ({ c: [u[0], u[1]], kw: u[2], t: u[3], n: u[4], uf: u[5], a: u[6], d: u[7], x: u[8],
      r0: Math.max(0.8, Math.min(11, 0.8 + Math.sqrt(u[2]) * 0.0028)),
      u: u[5], ri: Math.min(10, 2.2 + Math.sqrt(u[2]) * 0.0024), im: "us-" + (["uhe", "pch", "cgh"].includes(u[3]) ? "hid" : u[3]) }))).join("circle").attr("class", d => "usina t-" + d.t);
    usinasC.on("click", (e, d) => { e.stopPropagation(); abrir(d.uf); });
    iconesNoEstado();
    usinasC.append("title").text(d => `${d.n} · ${M.tipos[d.t]} · ${fmt1(d.kw / 1000)} MW${d.uf ? " · " + d.uf : ""}${d.a ? ". Em operação desde " + d.a : ""}`
      + `${(M.observacoes || {})[d.n] ? ". " + M.observacoes[d.n] : ""} (${M.fonte}; ${M.referencia}).`);
  }
  /* telefonia celular (Anatel), sob demanda: sinal 4G/5G por município (cor pela faixa) e anel nos municípios com 5G;
     clicar num ponto abre o estado dele */
  const FAIXA = s => s >= 95 ? 4 : s >= 80 ? 3 : s >= 50 ? 2 : 1;
  const gCelm = root.append("g");
  let celmC = gCelm.selectAll("circle");
  function desenharCelm() {
    const M = DATA.celm;
    celmC = gCelm.selectAll("circle").data(M.municipios.map(m => ({ c: [m[0], m[1]], s: m[2], n: m[3], u: m[4], r0: 1.5,
      ri: 3.4, im: "cel-" + FAIXA(m[2]) }))).join("circle")
      .attr("class", d => "celm f" + FAIXA(d.s));
    celmC.on("click", (e, d) => { e.stopPropagation(); abrir(d.u); });
    iconesNoEstado();
    celmC.append("title").text(d => `${d.n} · ${d.u}: sinal 4G ou 5G para ${fmt1(d.s)}% da população (estimativa da Anatel, IBC ${M.meta.referencia}). O ponto fica na sede do município.`);
  }
  const gG5 = root.append("g");
  let g5C = gG5.selectAll("circle");
  function desenharG5() {
    const M = DATA.g5;
    /* dentro do estado escolhido, o anel fica em volta do medalhão da antena */
    g5C = gG5.selectAll("circle").data(M.municipios.map(m => ({ c: [m[0], m[1]], n: m[2], u: m[3], o: m[4], r0: 2.3, ri: 4.3 }))).join("circle").attr("class", "g5");
    g5C.on("click", (e, d) => { e.stopPropagation(); abrir(d.u); });
    iconesNoEstado();
    g5C.append("title").text(d => `${d.n} · ${d.u}: 5G de ${d.o} (Anatel, ${M.meta.referencia}). Não quer dizer sinal 5G em todo o município.`);
  }
  /* desde 05/11/2026: velocidade medida do celular, moradores com sinal 5G e banda larga fixa, por município
     (Anatel), sob demanda; cor pela faixa, medalhão no estado escolhido; clicar num ponto abre o estado dele */
  const FX_VEL = v => v >= 50 ? 5 : v >= 35 ? 4 : v >= 25 ? 3 : v >= 15 ? 2 : 1;
  const FX_5G = p => p >= 80 ? 4 : p >= 50 ? 3 : p >= 25 ? 2 : p > 0 ? 1 : 0;
  const FX_BL = d => d >= 30 ? 5 : d >= 20 ? 4 : d >= 10 ? 3 : d >= 5 ? 2 : 1;
  const pct = v => v == null ? "—" : fmt1(v) + "%";
  const gVelm = root.append("g"), gG5c = root.append("g"), gBlm = root.append("g");
  let velmC = gVelm.selectAll("circle"), g5cC = gG5c.selectAll("circle"), blmC = gBlm.selectAll("circle");
  function desenharVelm() {
    const M = DATA.velm.meta;
    velmC = gVelm.selectAll("circle").data(DATA.velm.municipios.map(m => ({ c: [m[0], m[1]], v: m[2], t: m[3], p5: m[4], d4: m[5], d5: m[6], up: m[7], ops: m[8],
      n: m[9], u: m[10], r0: 1.5, ri: 3.4, im: "vel-" + FX_VEL(m[2]) }))).join("circle")
      .attr("class", d => "velm f" + FX_VEL(d.v) + (d.t < M.poucos_testes ? " poucos" : ""));
    velmC.on("click", (e, d) => { e.stopPropagation(); abrir(d.u); });
    iconesNoEstado();
    velmC.append("title").text(d => `${d.n} · ${d.u}: velocidade medida no celular ${mbps(d.v)} Mbps (mediana de ${fmt(d.t)} testes, ${M.referencia})`
      + `${d.t < M.poucos_testes ? "; poucos testes, número pouco firme" : ""}. ${[d.d4 != null ? "4G " + mbps(d.d4) : "", d.d5 != null ? "5G " + mbps(d.d5) : ""].filter(Boolean).join(" · ")} Mbps; `
      + `${d.p5 > 0 ? pct(d.p5) + " dos testes no 5G" : "nenhum teste no 5G"}${d.up != null ? "; upload " + mbps(d.up) + " Mbps" : ""}. `
      + M.operadoras.map((o, i) => d.ops[i] ? `${o} ${mbps(d.ops[i][1])}${d.ops[i][0] < 30 ? " (poucos testes)" : ""}` : "").filter(Boolean).join(" · ") + " Mbps. "
      + `Anatel, testes nos celulares de quem tem o programa de medição. O ponto fica na sede do município.`);
  }
  function desenharG5c() {
    const M = DATA.g5c.meta;
    g5cC = gG5c.selectAll("circle").data(DATA.g5c.municipios.map(m => ({ c: [m[0], m[1]], p: m[2], ops: m[5], se: m[6], n: m[7], u: m[8],
      r0: m[2] > 0 ? 1.6 : 0.8, ri: m[2] > 0 ? 3.4 : 2.5, im: "s5g-" + FX_5G(m[2]) }))).join("circle").attr("class", d => "g5c f" + FX_5G(d.p));
    g5cC.on("click", (e, d) => { e.stopPropagation(); abrir(d.u); });
    iconesNoEstado();
    g5cC.append("title").text(d => `${d.n} · ${d.u}: ${d.p > 0 ? `sinal 5G para ${pct(d.p)} dos moradores` : "sem sinal 5G previsto"} (previsão da Anatel, ${M.referencia})`
      + `${d.ops.length ? ": " + d.ops.map(([o, v]) => `${o} ${pct(v)}`).join(", ") : ""}.`
      + `${d.se.slice(0, -1).some(v => v) ? " Antes: " + M.anos.slice(0, -1).map((a, i) => `${a}, ${pct(d.se[i])}`).join("; ") + "." : ""} O ponto fica na sede do município.`);
  }
  function desenharBlm() {
    const M = DATA.blm.meta;
    blmC = gBlm.selectAll("circle").data(DATA.blm.municipios.map(m => ({ c: [m[0], m[1]], d: m[2], a: m[3], fi: m[4], sf: m[5], vc: m[6], em: m[7], n: m[9], u: m[10],
      r0: 1.5, ri: 3.4, im: "bl-" + FX_BL(m[2]) }))).join("circle").attr("class", d => "blm f" + FX_BL(d.d));
    blmC.on("click", (e, d) => { e.stopPropagation(); abrir(d.u); });
    iconesNoEstado();
    blmC.append("title").text(d => `${d.n} · ${d.u}: banda larga fixa, ${fmt1(d.d)} acessos por 100 habitantes (${fmt(d.a)} ${d.a === 1 ? "acesso" : "acessos"}, ${M.referencia}). `
      + [d.fi != null ? pct(d.fi) + " por fibra óptica" : "", d.sf ? pct(d.sf) + " por rádio ou satélite" : "", d.vc != null ? "velocidade contratada " + mbps(d.vc) + " Mbps (mediana)" : "",
         d.em ? fmt(d.em) + (d.em > 1 ? " empresas" : " empresa") : ""].filter(Boolean).join(" · ") + "."
      + (d.d > 60 ? " Bem acima do comum: pode ser cidade de veraneio (casas de quem mora em outro lugar) ou acessos de uma empresa registrados no município da sede dela."
        : d.d < 2 ? " Bem abaixo do comum: pode haver empresas que não informaram os acessos à Anatel." : "")
      + " Anatel. O ponto fica na sede do município.");
  }
  /* indústria de defesa (Ministério da Defesa), sob demanda: escudo na sede do município, maior = mais empresas credenciadas;
     clicar abre o estado */
  const ESCUDO = { draw(c, size) { const r = Math.sqrt(size) / 2;
    c.moveTo(-r, -r); c.lineTo(r, -r); c.lineTo(r, r * 0.2); c.quadraticCurveTo(r * 0.9, r * 0.95, 0, r * 1.3); c.quadraticCurveTo(-r * 0.9, r * 0.95, -r, r * 0.2); c.closePath(); } };
  const gDef = root.append("g");
  let defP = gDef.selectAll("path");
  function desenharDef() {
    const M = DATA.empdef;
    /* os de mais empresas vêm primeiro no arquivo e ficam por baixo */
    defP = gDef.selectAll("path").data(M.municipios.map(m => ({ c: [m[0], m[1]], n: m[2], u: m[3], es: m[5] }))).join("path").attr("class", "edef")
      .attr("d", d => d3.symbol(ESCUDO, Math.pow(2.6 + 1.9 * Math.sqrt(d.es.length), 2))());
    defP.on("click", (e, d) => { e.stopPropagation(); select(d.u); });
    defP.append("title").text(d => { const eed = d.es.filter(x => x[1] === "EED").length, ed = d.es.length - eed;
      return `${d.n} · ${d.u}: ${d.es.length} ${d.es.length > 1 ? "empresas credenciadas" : "empresa credenciada"} pelo Ministério da Defesa (${eed} EED, ${ed} ED): `
        + d.es.slice(0, 8).map(x => x[0]).join("; ") + (d.es.length > 8 ? `; e mais ${d.es.length - 8}` : "")
        + `. ${M.meta.referencia}. O ponto fica na sede do município, não no endereço da empresa.`; });
  }
  const gPocos = root.append("g");
  let pocosC = gPocos.selectAll("circle");
  function desenharPocos() {
    const POCOS = DATA.oil.pocos.map(p => ({ c: [p[0], p[1]], b: p[2], o: p[3], g: p[4], n: p[5], campo: p[6], u: p[7], a: p[8],
      r0: Math.max(0.9, Math.min(9, 0.9 + Math.sqrt(p[2]) * 0.034)), ri: Math.min(9, 2 + Math.sqrt(p[2]) * 0.025), im: "poco" }));
    pocosC = gPocos.selectAll("circle").data(POCOS).join("circle").attr("class", "poco");
    iconesNoEstado();
    pocosC.append("title").text(d => `Poço ${d.n} · campo ${d.campo} · ${d.a === "M" ? "mar" : "terra"}${d.u ? " · " + d.u : ""}. Petróleo: ${fmt(Math.round(d.o))} barris/dia; gás: ${fmt1(d.g)} mil m³/dia; total ${fmt(Math.round(d.b))} boe/dia (ANP, média de ${DATA.oil.meta.referencia}).`);
  }
  const gUep = root.append("g");
  let uepR = gUep.selectAll("rect");
  function desenharUep() {
    uepR = gUep.selectAll("rect").data(DATA.uep.features).join("rect").attr("class", d => d.properties.prevista ? "uep prev" : "uep");
    uepR.append("title").text(d => { const p = d.properties;
      return `${p.nome} · ${p.tipo}${p.operador ? " · " + p.operador : ""}${p.prevista ? " · prevista" : ""}${p.atende ? ". Atende: " + p.atende : ""}${p.capacidade_bbl_dia ? ". Capacidade: " + fmt(p.capacidade_bbl_dia) + " barris de petróleo/dia" : ""}. Fonte: ANP.`; });
  }
  const DESENHA = { boi: desenharBoi, oil: desenharPocos, uep: desenharUep, campos: desenharCampos, zc: desenharZc, pce: desenharPce, rodest: desenharRodEst, usinas: desenharUsinas, lt: desenharLt,
    celm: desenharCelm, g5: desenharG5, velm: desenharVelm, g5c: desenharG5c, blm: desenharBlm, lav: desenharLav, dutos: desenharDutos, se: desenharSe, empdef: desenharDef, vmda: desenharVmda };
  /* refinarias (tamanho pela capacidade), unidades de gás natural e terminais de GNL (ANP); clicar abre o estado */
  const gRefin = root.append("g");
  const INST = { refinaria: "Refinaria", upgn: "Unidade de processamento de gás natural", gnl: "Terminal de GNL" };
  const refinC = gRefin.selectAll("circle").data(DATA.refin ? DATA.refin.features.map(f => ({ ...f.properties, c: f.geometry.coordinates,
      r0: f.properties.k === "refinaria" ? 3.2 + Math.sqrt(f.properties.bbl || 0) * 0.008 : 2.6,
      /* medalhão no mapa todo (refinaria, chama do gás natural, navio do GNL) */
      ri: f.properties.k === "refinaria" ? 4.2 + Math.sqrt(f.properties.bbl || 0) * 0.009 : 4 })) : []).join("circle").attr("class", d => "inst k-" + d.k);
  refinC.classed("ico", true).style("fill", d => `url(#pad-ico-ref-${d.k})`).style("stroke", d => `var(${IMG_ICO["ref-" + d.k][1]})`);
  refinC.on("click", (e, d) => { e.stopPropagation(); abrir(d.uf); });
  refinC.append("title").text(d => `${d.n}${d.s ? " (" + d.s + ")" : ""} · ${INST[d.k]} · ${d.m}/${d.uf}${d.bbl ? ". Capacidade: " + fmt(d.bbl) + " barris de petróleo por dia" : ""}${d.mi_m3 ? ". Capacidade: " + fmt(d.mi_m3) + " milhões de m³ de gás por dia" : ""} (ANP).`);
  /* pedágios federais (ANTT): tamanho pela raiz dos veículos por dia, cor pela parte de caminhões e ônibus;
     praça sem número confiável fica só com o contorno; clicar abre o estado */
  const gPed = root.append("g");
  const FX_PED = c => c >= 55 ? 4 : c >= 40 ? 3 : c >= 25 ? 2 : 1;
  const pedC = gPed.selectAll("circle").data(DATA.pedagio ? DATA.pedagio.pracas.map(p => ({ c: [p[0], p[1]], p,
      r0: p[12] ? 2.2 : 1.2 + Math.sqrt(p[8]) * 0.03,
      u: p[7] || "", ri: p[12] ? 2.8 : Math.min(9, 2.4 + Math.sqrt(p[8]) * 0.022), im: p[12] ? "ped-0" : "ped-" + FX_PED(p[9]) })) : []).join("circle").attr("class", d => d.p[12] ? "ped sem" : "ped f" + FX_PED(d.p[9]));
  pedC.on("click", (e, d) => { e.stopPropagation(); abrir(d.p[7]); });
  pedC.append("title").text(d => { const p = d.p, M = DATA.pedagio.meta;
    return `${p[13] ? "Validador do pedágio" : "Praça de pedágio"} ${p[2]} · ${p[3]} · ${p[4]}, km ${p[5]} · ${p[6]}${p[7] ? "/" + p[7] : ""}: `
      + (p[12] === 1 ? `sem volume informado à ANTT em ${M.referencia}.` : p[12] === 2 ? "o volume informado à ANTT não fecha (mais de 40% aparece como motos); o número não é mostrado."
        : `≈ ${fmt(p[8])} veículos por dia, ${fmt1(p[9])}% caminhões e ônibus (média de ${p[10]} ${p[10] > 1 ? "meses" : "mês"}, ${p[11]}).`) + " Fonte: ANTT."; });
  /* passagens de fronteira (cidades gêmeas) e as estradas do outro lado (tracejadas, esmaecendo) */
  const gPassa = root.append("g");
  const PA = DATA.passa ? DATA.passa.features : [];
  const passaE = gPassa.selectAll("path").data(PA.filter(f => f.properties.k === "estrada")).join("path").attr("class", "passa-estrada");
  const passaC = gPassa.selectAll("circle").data(PA.filter(f => f.properties.k === "passagem").map(f => ({ ...f.properties, c: f.geometry.coordinates })))
    .join("circle").attr("class", "passa ico").style("fill", "url(#pad-ico-passagem)").style("stroke", "var(--fronteira)");
  passaC.append("title").text(d => { const FC = (DATA.passa.meta.fontes_curtas || {});
    const tipo = d.t === "rio" || d.t === "lagoa" ? (d.rio || "em " + d.t) : d.t === "mata" ? "fronteira seca, na mata" : "fronteira seca";
    return `Passagem de fronteira: ${d.br} ↔ ${d.viz}.${d.lig ? " Ligação: " + d.lig + "." : " A fronteira ali: " + tipo + "."}${d.rod ? " Rodovia que chega à fronteira: " + d.rod + "." : ""}${d.nota ? " " + d.nota + "." : ""}`
      + ` Cidade gêmea (Portaria MDR nº 2.507/2021). Fontes: IBGE; ${String(d.f).split(",").map(k => FC[k] || k).join("; ")}${d.estradas > 0 ? "; estrada do outro lado: Natural Earth, desenho aproximado" : ""}.`; });
  passaC.on("click", (e, d) => { e.stopPropagation(); const u = (d.br.match(/\(([A-Z]{2})\)/) || [])[1]; abrir(u); });
  const gPorts = root.append("g");
  const ports = gPorts.selectAll("circle").data(DATA.ports || []).join("circle").attr("class", "port");
  /* âncora em medalhão no mapa todo; porto organizado um pouco maior, em obras mais apagado */
  ports.classed("ico", true).style("fill", "url(#pad-ico-porto)").style("stroke", "var(--port)").style("opacity", d => d.obra ? 0.6 : null);
  ports.append("title").text(d => d.n + (d.org ? " · porto organizado" : "") + (d.obra ? " · em obras" : "") + " (IBGE, BC250 2025)");
  const gAir = root.append("g");
  /* aeroportos (ANAC): aviãozinho maior quanto mais passageiros; os sem voos de passageiros ficam pequenos e mais claros */
  const AERO = DATA.air && DATA.air.aeroportos ? DATA.air.aeroportos : [];
  const paxTxt = n => n >= 1e6 ? `${fmt1(n / 1e6)} ${n < 1.95e6 ? "milhão" : "milhões"} de passageiros` : `${fmt(Math.round(n / 1e3))} mil passageiros`;
  const airs = gAir.selectAll("path").data(AERO.map(a => ({ c: [a[0], a[1]], a, f: 0.38 + Math.sqrt(a[6]) / 6600 * 0.85 }))).join("path").attr("class", d => "air" + (d.a[6] < 1000 ? " sem" : ""))
    .attr("d", AVIAO);
  airs.on("click", (e, d) => { e.stopPropagation(); select(d.a[5]); });
  airs.append("title").text(d => `${d.a[3]} (${d.a[2]}) · aeródromo público · ${d.a[4]}/${d.a[5]}: ` + (d.a[6] >= 1000
    ? `${paxTxt(d.a[6])} em 12 meses (${DATA.air.meta.referencia}), embarcados e desembarcados.` : `sem voos de passageiros nos dados estatísticos (${DATA.air.meta.referencia}).`) + " Fonte: ANAC.");
  const CLA = F.camadas.find(l => l.id === "cla");
  const gCla = root.append("g");
  /* Alcântara: foguete em pé, com vapor saindo para os lados na base */
  gCla.attr("class", "foguete");
  ["v1", "v2", "v3", "v4"].forEach(v => gCla.append("circle").attr("class", "vapor " + v).attr("r", 4.5));
  gCla.append("g").attr("transform", "translate(-12.5,-35) scale(1.04)").html(FOGUETE);
  gCla.append("title").text(CLA ? CLA.nome : "");
  /* nomes: sigla dos estados (nome completo com zoom) e capitais (nome com zoom) */
  const gNomes = root.append("g").attr("class", "nomes");
  const ufLbl = gNomes.selectAll("text.uf").data(ROT.estados).join("text").attr("class", d => "uf uf-" + d.s);
  ufLbl.append("tspan").attr("class", "s").text(d => d.s);
  ufLbl.append("tspan").attr("class", "n").text(d => d.n);
  const caps = gNomes.selectAll("g.cap").data([...ROT.capitais, ...(CAPVIZ ? CAPVIZ.capitais.map(c => ({ ...c, viz: true })) : [])]).join("g")
    .attr("class", d => d.viz ? "cap viz" : d.pais ? "cap pais" : "cap");
  caps.append("circle").attr("r", d => d.pais ? 3.6 : d.viz ? 3.2 : 2.6);
  caps.append("text").attr("x", 6).attr("y", 4).text(d => d.n);
  caps.filter(d => d.viz).append("title").text(d => `${d.n}: ${d.d}. Fonte: Natural Earth (base aberta).`);
  const G = { zee: gZee, mt: gMt, zc: gZc, pce: gPce, rod: gRod, rail: gRail, ports: gPorts, air: gAir, cla: gCla, fronttipo: gFront, passa: gPassa, dup: gDup, vmda: gVmda,
    oil: gPocos, uep: gUep, campos: gCampos, presal: gPresal, boi: gBoi, rodest: gRodEst, usinas: gUsinas, lt: gLt, celm: gCelm, g5: gG5, velm: gVelm, g5c: gG5c, blm: gBlm, lav: gLav, dutos: gDutos, refin: gRefin, se: gSe, empdef: gDef, pedagio: gPed };

  let proj, path, W, H, head = 0, k = 1;
  const zoom = d3.zoom().scaleExtent([0.8, 12]).on("zoom", e => {
    root.attr("transform", e.transform); k = e.transform.k; place();
    /* base mundial simplificada: de perto, as divisas entre os vizinhos somem (como no globo, zoom 4,8 a 6) */
    vizB.style("opacity", Math.max(0, Math.min(1, (5.7 - k) / 3.2)));
  }).on("end", raioPocos);   /* são milhares de poços: o tamanho deles só é refeito quando o zoom termina */
  svg.call(zoom).on("dblclick.zoom", null);

  /* painel lateral: pode ser recolhido no computador para ver só o mapa */
  const dock = document.querySelector(".dock"), unfold = document.getElementById("unfold");
  const espacoPainel = () => innerWidth > 900 && !dock.hidden ? dock.offsetWidth + 40 : 0;
  function mostrarPainel(abrir, refazer = true) {
    dock.hidden = !abrir; unfold.hidden = abrir;
    try { localStorage.setItem("bec-painel", abrir ? "aberto" : "recolhido"); } catch (e) {}
    if (refazer) layout();
    (abrir ? document.getElementById("fold") : unfold).focus({ preventScroll: true });
  }
  document.getElementById("fold").onclick = () => mostrarPainel(false);
  unfold.onclick = () => mostrarPainel(true);
  /* painel em duas abas, "Mapa" (pinturas e camadas) e "Ficha" (o Brasil ou o estado escolhido) */
  const abas = document.createElement("div"); abas.className = "abas"; abas.setAttribute("role", "tablist"); abas.setAttribute("aria-label", "Painel");
  abas.innerHTML = `<button role="tab" data-aba="mapa">Mapa</button><button role="tab" data-aba="ficha">Ficha · Brasil</button>`;
  document.getElementById("ficha").before(abas);
  abas.querySelectorAll("button[data-aba]").forEach(b => b.onclick = () => aba(b.dataset.aba));
  aba("mapa");
  /* botão de fixar a aba "Mapa" (pedido do Edu em 05/12/2026): fixado, escolher um estado não troca o painel para a Ficha;
     a aba da Ficha pisca para avisar que mudou. Guardado no navegador (bec-fixar) */
  let fixarMapa = false;
  try { fixarMapa = localStorage.getItem("bec-fixar") === "1"; } catch (e) {}
  abas.insertAdjacentHTML("beforeend", `<button class="fixar" type="button" aria-pressed="${fixarMapa}" title="Fixar a aba Mapa: ao escolher um estado, o painel continua no Mapa"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l-1 6 4 4v2h-5v6l-1 1-1-1v-6H5v-2l4-4z"/></svg><span class="sr">Fixar a aba Mapa</span></button>`);
  const pino = abas.querySelector(".fixar");
  pino.onclick = () => { fixarMapa = !fixarMapa; pino.setAttribute("aria-pressed", fixarMapa);
    try { localStorage.setItem("bec-fixar", fixarMapa ? "1" : "0"); } catch (e) {} };
  function abaEstado() {
    if (!fixarMapa) { aba("ficha"); return; }
    const b = abas.querySelector('[data-aba="ficha"]'); b.classList.remove("piscar"); void b.offsetWidth; b.classList.add("piscar");
  }
  if (TESTE) document.querySelector(".brand").insertAdjacentHTML("beforeend",
    `<a class="selo-teste" href="${location.pathname}" title="Versão de teste. Clique para abrir o site normal, sem as mudanças">Teste</a>`);
  /* selo com a data da última atualização dos robôs (icones.js; diretriz God's Eye View) */
  seloDados("../data/");
  function aba(nome) {
    dock.dataset.aba = nome;
    abas.querySelectorAll("button[data-aba]").forEach(b => b.setAttribute("aria-selected", b.dataset.aba === nome));
    dock.scrollTop = 0;
  }
  try { if (innerWidth > 900 && localStorage.getItem("bec-painel") === "recolhido") { dock.hidden = true; unfold.hidden = false; } } catch (e) {}

  function layout() {
    const r = svg.node().getBoundingClientRect();
    W = Math.max(320, r.width); H = Math.max(320, r.height);
    svg.attr("viewBox", `0 0 ${W} ${H}`);
    const wide = innerWidth > 900;
    if (!wide && dock.hidden) mostrarPainel(true, false);
    const dockW = espacoPainel();
    const pad = wide ? 30 : 12;
    head = wide ? document.getElementById("top").offsetHeight : 0;
    stage.style.setProperty("--head", (head + 4) + "px");
    const fc = { type: "FeatureCollection", features: [...estados.features, ...parte("zee", "area")] };
    proj = d3.geoMercator().fitExtent([[pad + (wide ? 40 : 0), head + (wide ? 44 : 24)], [W - dockW - pad, H - (wide ? 50 : 12)]], fc);
    path = d3.geoPath(proj);
    gGrat.datum(d3.geoGraticule().step([5, 5])()).attr("d", path);
    MAR().forEach(sel => sel.attr("d", path));
    camposP.attr("d", path); presalP.attr("d", path); dutosP.attr("d", path);
    pocosC.attr("cx", d => proj(d.c)[0]).attr("cy", d => proj(d.c)[1]);
    posBoi(); ltP.attr("d", path); usinasC.attr("cx", d => proj(d.c)[0]).attr("cy", d => proj(d.c)[1]);
    posCel(); raioPocos();
    roads.attr("d", path); rodEstP.attr("d", path); frontB.attr("d", path); frontL.attr("d", path); passaE.attr("d", path);
    dupB.attr("d", path); dupL.attr("d", path); dupM.attr("d", path); vmdaP.attr("d", path);
    states.attr("d", path);
    if (contornoBr) gBr.selectAll("path").attr("d", path(contornoBr));
    vizP.attr("d", path); vizB.attr("d", path);
    clipBr.attr("d", path(estados));
    const encaixa = (img, r) => { if (!img) return; const [x0, y0] = proj([r.oeste, r.norte]), [x1, y1] = proj([r.leste, r.sul]);
      img.attr("x", x0).attr("y", y0).attr("width", x1 - x0).attr("height", y1 - y0); };
    if (REL) { encaixa(imgMundo, REL.mundo); encaixa(imgCor, REL.cor); encaixa(imgSombra, REL.sombra); }
    /* trava: não dá para arrastar além do mapa-múndi */
    const [[wx0, wy0], [wx1, wy1]] = path.bounds({ type: "FeatureCollection", features: [...(viz ? viz.features : []), ...estados.features] });
    zoom.translateExtent([[wx0 - 60, wy0 - 60], [wx1 + 60, wy1 + 60]]).extent([[0, 0], [W, H]]);
    flowP.attr("d", correntes());
    rails.attr("d", d => path({ type: "LineString", coordinates: d.l }));
    if (railsB) railsB.attr("d", d => path({ type: "LineString", coordinates: d.l }));
    if (CLA) gCla.attr("data-x", proj(CLA.ponto)[0]).attr("data-y", proj(CLA.ponto)[1]);
    place();
    svg.call(zoom.transform, d3.zoomIdentity);
    if (sel) zoomTo(estados.features.find(f => f.properties.sigla === sel), 0);
  }
  /* correntes oceânicas decorativas: linhas que seguem um campo de ondas, só na região do Atlântico Sul */
  function correntes() {
    const a = proj([-105, 32]), b = proj([25, -62]);
    const ang = (x, y) => 1.9 * Math.sin(x * .0042 + Math.cos(y * .0061) * 1.7) + 1.1 * Math.cos(y * .0037 - x * .0021);
    let d = "", step = 7, gap = 46, rnd = d3.randomLcg(42);
    for (let y0 = a[1]; y0 < b[1]; y0 += gap) for (let x0 = a[0]; x0 < b[0]; x0 += gap) {
      let x = x0 + rnd() * gap, y = y0 + rnd() * gap; d += `M${x.toFixed(1)},${y.toFixed(1)}`;
      for (let i = 0; i < 26; i++) { const t = ang(x, y); x += Math.cos(t) * step; y += Math.sin(t) * step; d += `L${x.toFixed(1)},${y.toFixed(1)}`; }
    }
    return d;
  }
  /* geometria das camadas sob demanda, depois que o arquivo chega (sem mexer no zoom atual) */
  function geoSobDemanda() {
    if (!path) return;
    MAR().forEach(sel => sel.attr("d", path));
    camposP.attr("d", path); rodEstP.attr("d", path); ltP.attr("d", path); dutosP.attr("d", path); vmdaP.attr("d", path);
    usinasC.attr("cx", d => proj(d.c)[0]).attr("cy", d => proj(d.c)[1]);
    pocosC.attr("cx", d => proj(d.c)[0]).attr("cy", d => proj(d.c)[1]);
    posBoi(); posCel(); raioPocos(); place();
  }
  /* no estado escolhido, os municípios dele viram medalhões (boi, lavoura); sem estado, círculos no Brasil todo */
  const raio = d => d.ri && sel && d.u === sel ? d.ri : d.r0;
  function iconesNoEstado() {
    const no = d => !!sel && d.u === sel;
    for (const c of [boiC, lavC]) c.attr("display", d => !sel || d.u === sel ? null : "none").classed("ico", no);
    lavC.style("fill", d => no(d) ? `url(#pad-lav-${d.g})` : null).style("stroke", d => no(d) ? `var(--lav-${d.g})` : null);
    /* as outras camadas de pontos do mesmo jeito (o anel do 5G só cresce em volta da antena) */
    for (const c of [usinasC, pocosC, celmC, g5C, pedC, velmC, g5cC, blmC]) {
      c.attr("display", d => !sel || d.u === sel ? null : "none").classed("ico", no);
      if (c !== g5C) c.style("fill", d => no(d) ? `url(#pad-ico-${d.im})` : null).style("stroke", d => no(d) ? `var(${IMG_ICO[d.im][1]})` : null);
    }
    raioPocos();
  }
  function posCel() { for (const c of [celmC, g5C, lavC, velmC, g5cC, blmC]) c.attr("cx", d => proj(d.c)[0]).attr("cy", d => proj(d.c)[1]); }
  function raioPocos() {
    const s = 1 / Math.sqrt(k);
    for (const c of [pocosC, boiC, usinasC, celmC, g5C, lavC, pedC, velmC, g5cC, blmC]) c.attr("r", d => raio(d) * s);
  }
  /* pontos mantêm tamanho legível em qualquer zoom */
  /* com pintura, o estado escolhido "levanta" (borda escura e sombra curta), sem apagar os outros (pedido do Edu em
     24/10/2026); os números do filtro vão divididos pelo zoom, para a sombra ficar do mesmo tamanho na tela */
  function levantar() {
    states.style("filter", d => d.properties.sigla === sel && svg.classed("pinta")
      ? `drop-shadow(0 0 ${(1.6 / k).toFixed(3)}px rgba(10,6,2,.95)) drop-shadow(${(6 / k).toFixed(3)}px ${(8 / k).toFixed(3)}px 0 rgba(6,3,0,.5))` : null);
  }
  function place() {
    const s = 1 / Math.sqrt(k);
    levantar();
    lbls.attr("transform", d => `translate(${proj(d.c)}) scale(${1 / k})`);
    const z = `scale(${1 / k})`;
    zeeTxt.attr("transform", `translate(${proj([-31.2, -15.5])}) rotate(-62) ${z}`);
    ilhas.attr("transform", d => `translate(${proj(d.c)}) ${z}`);
    pceT.attr("transform", d => `translate(${proj(d.geometry.coordinates)}) ${z}`);
    presalT.attr("transform", d => `translate(${proj(d.geometry.coordinates)}) ${z}`);
    const lu = 7 / Math.sqrt(k);
    uepR.attr("x", d => proj(d.geometry.coordinates)[0] - lu / 2).attr("y", d => proj(d.geometry.coordinates)[1] - lu / 2).attr("width", lu).attr("height", lu);
    ufLbl.attr("transform", d => `translate(${proj(d.c)}) ${z}`);
    caps.attr("transform", d => `translate(${proj(d.c)}) ${z}`);
    gNomes.classed("z-cap", k >= 1.9).classed("z-nome", k >= 3.2);
    ports.attr("r", d => (d.org ? 5.2 : 4.3) * s).attr("cx", d => proj(d.c)[0]).attr("cy", d => proj(d.c)[1]);
    passaC.attr("r", 4.6 * s).attr("cx", d => proj(d.c)[0]).attr("cy", d => proj(d.c)[1]);
    refinC.attr("r", d => (d.ri || d.r0) * s).attr("cx", d => proj(d.c)[0]).attr("cy", d => proj(d.c)[1]);
    pedC.attr("r", d => raio(d) * s).attr("cx", d => proj(d.c)[0]).attr("cy", d => proj(d.c)[1]);
    seP.attr("transform", d => `translate(${proj(d.c)}) scale(${s})`);
    defP.attr("transform", d => `translate(${proj(d.c)}) scale(${s})`);
    airs.attr("transform", d => `translate(${proj(d.c)}) scale(${s * d.f}) translate(-12,-12)`);
    if (CLA) { const p = proj(CLA.ponto); gCla.selectAll(":scope > circle").attr("cx", 0).attr("cy", 0); gCla.attr("transform", `translate(${p}) scale(${s})`); }
  }
  /* enquadramento pelo continente: a "caixa" de cada estado não inclui as ilhas oceânicas (ver gerar_contorno_estados.py) */
  const limites = f => { const c = f.properties && f.properties.caixa; if (!c) return path.bounds(f);
    return [proj([c[0][0], c[1][1]]), proj([c[1][0], c[0][1]])]; };
  function zoomTo(feature, dur = 1100) {
    const [[x0, y0], [x1, y1]] = limites(feature);
    const usableW = W - espacoPainel();
    const s = Math.min(10, 0.8 / Math.max((x1 - x0) / usableW, (y1 - y0) / (H - head)));
    const t = d3.zoomIdentity.translate(usableW / 2, (H + head) / 2).scale(s).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
    svg.transition().duration(reduce ? 0 : dur).ease(d3.easeCubicInOut).call(zoom.transform, t);
  }
  function reset() {
    sel = null; autoEstado(LAYERS, sel);
    svg.transition().duration(reduce ? 0 : 900).ease(d3.easeCubicInOut).call(zoom.transform, d3.zoomIdentity);
    render(); ficha();
  }
  function select(s) {
    if (sel === s) { reset(); return; }
    sel = s; abaEstado();
    /* escolher um estado com a pintura Rebanho (ou uma das lavouras) liga os ícones dos municípios dele */
    camadasDa(paint).filter(l => AUTO_ESTADO.has(l.id)).forEach(l => { if (!l.on) { l.on = true; l.dono = paint; } });
    autoEstado(LAYERS, sel);
    zoomTo(estados.features.find(f => f.properties.sigla === s)); render(); ficha();
  }
  document.getElementById("back").onclick = reset;
  document.getElementById("center").onclick = () => {
    if (sel) zoomTo(estados.features.find(f => f.properties.sigla === sel), 800);
    else svg.transition().duration(reduce ? 0 : 800).ease(d3.easeCubicInOut).call(zoom.transform, d3.zoomIdentity);
  };
  svg.on("click", e => { if (e.target === svg.node() && sel) reset(); });

  const ICON = {
    zee: "M2 8c3-3 5 3 8 0s5 3 8 0M2 13c3-3 5 3 8 0s5 3 8 0M2 18c3-3 5 3 8 0s5 3 8 0",
    mt: "M3 3v18M7 9c2-2 4 2 6 0s4 2 6 0M7 15c2-2 4 2 6 0s4 2 6 0",
    zc: "M2 8c3-3 5 3 8 0s5 3 8 0M2 15h3M8 15h3M14 15h3M20 15h2",
    pce: "M2 6h7l3 7 3 3h7M2 20h20",
    cla: "M12 2c3 3 4 7 3 12h-6C8 9 9 5 12 2zM9 14l-3 4h3M15 14l3 4h-3M11 18h2v3h-2z",
    rail: "M7 3h10v12H7zM7 9h10M9 15l-3 6M15 15l3 6M7 19h10",
    ports: "M12 3v12M8 7h8M4 13c0 4 4 7 8 7s8-3 8-7M4 13h3M17 13h3",
    air: "M2 13l9-2V4c0-1 2-1 2 0v7l9 2v2l-9-1v5l3 2v1l-4-1-4 1v-1l3-2v-5l-9 1z",
    "p-oil": "M6 21L12 3l6 18M8 15h8M9 10h6M4 21h16",
    oil: "M6 21L12 3l6 18M8 15h8M9 10h6M4 21h16",
    uep: "M3 20h18M6 20v-8h12v8M8 12V8h8v4M12 8V3M10 3h4",
    campos: "M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3zM9 4v13M15 7v13",
    presal: "M4 9l7-5 9 4-2 10-11 2z",
    "p-def": "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z",
    "p-cel": "M12 10v11M8 21h8M9 7a4 4 0 016 0M6 4a8 8 0 0112 0",
    "p-pec": "M4 10h14l2 3v4h-2M4 10v7h2M8 17h8M4 10l-1-3M16 10l1-3",
    boi: "M4 10h14l2 3v4h-2M4 10v7h2M8 17h8M4 10l-1-3M16 10l1-3",
    lav: "M12 21V9M12 9c0-3.5 2.5-6 6-6 0 3.5-2.5 6-6 6zM12 14c0-3-2-5-5-5 0 3 2 5 5 5zM8 21h8",
    "p-rod": "M8 21L10 3M16 21L14 3M12 6v2M12 11v2M12 16v2",
    rod: "M8 21L10 3M16 21L14 3M12 6v2M12 11v2M12 16v2",
    rodest: "M8 21L10 3M16 21L14 3M12 8v1M12 14v1",
    "p-ene": "M13 2L5 14h6l-1 8 8-12h-6z",
    usinas: "M13 2L5 14h6l-1 8 8-12h-6z",
    lt: "M12 2l-5 20M12 2l5 20M8 9h8M7 14h10M5 20h14",
    dutos: "M2 9h13a4 4 0 014 4v9M2 14h12M15 22h7M19 13h3",
    se: "M12 2l9 10-9 10-9-10zM12 7v10M8 12h8",
    refin: "M3 21V12l5 3v-3l5 3V8h3V4h3v17zM3 21h18",
    celm: "M12 10v11M8 21h8M9 7a4 4 0 016 0M6 4a8 8 0 0112 0",
    g5: "M12 10v11M8 21h8M9 7a4 4 0 016 0M6 4a8 8 0 0112 0",
    velm: "M4.5 18a7.5 7.5 0 1115 0M12 18l4-5",
    g5c: "M5 20v-3M10 20v-7M15 20v-11M20 20V5",
    blm: "M3 11l9-7 9 7M5 9.5V20h14V9.5M9 15.5a4.2 4.2 0 016 0M12 18.5h.01",
    empdef: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z",
    pedagio: "M5 21V8h3v13M8 11h12v3H8zM4 21h5"
  };
  const quando = id => { const m = DATA[id] && DATA[id].meta; return m && m.atualizado_em ? ` · ${m.referencia ? "ref. " + esc(m.referencia) + ", " : ""}atualizado em ${m.atualizado_em}` : ""; };
  const icon = id => ICON[id] ? `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[id]}"/></svg>` : `<span class="ico"></span>`;

  /* ---------- filtro por ministério ---------- */
  const mins = document.getElementById("mins");
  mins.insertAdjacentHTML("beforeend", [["todos", "Todos"], ...Object.entries(F.ministerios)
    .filter(([k]) => [...F.pintura, ...F.camadas, ...(F.luzes || [])].some(x => x.ministerio === k))]
    .map(([k, v]) => `<button class="tab" data-m="${k}" aria-pressed="${k === "todos"}">${v}</button>`).join(""));
  mins.querySelectorAll(".tab").forEach(b => b.onclick = () => {
    minF = b.dataset.m;
    mins.querySelectorAll(".tab").forEach(x => x.setAttribute("aria-pressed", x === b));
    /* o filtro liga as camadas do ministério, menos as marcadas com "no_filtro": false (ficam na lista, desligadas) */
    LAYERS.forEach(l => { if (l.nivel !== "pendente") { l.on = padrao(l); l.auto = l.mexeu = false; } });
    proxima = "ligar";
    const p = PAINT.find(p => p.ministerio === minF && p.ok);
    paint = minF === "todos" ? "pop" : (p ? p.id : "none");
    render();
  });

  function controls() {
    /* pinturas marcadas "so_no_ministerio" (as lavouras) só aparecem com o filtro do ministério, para não lotar "Todos" */
    const pv = PAINT.filter(p => p.id === "none" || (minF === "todos" ? !p.so_no_ministerio : p.ministerio === minF));
    /* bolinha "camada ligada" no botão da pintura dona da camada, mesmo com outra pintura escolhida (pedido do Edu em
       25/10/2026). Quando várias pinturas têm a mesma camada (as lavouras), a bolinha fica na que ligou a camada; se essa
       não está na lista, na pintura escolhida ou na primeira da lista */
    const dono = l => { const ps = pv.filter(p => camadasDa(p.id).includes(l)).map(p => p.id);
      return ps.includes(l.dono) ? l.dono : ps.includes(paint) ? paint : ps[0]; };
    const comCamada = p => camadasDa(p.id).some(l => l.on && dono(l) === p.id);
    document.getElementById("paint").innerHTML = pv.map(p =>
      `<button class="chip" data-p="${p.id}" aria-pressed="${paint === p.id}"${comCamada(p) ? ' data-cam="1"' : ""} ${p.id !== "none" && !p.ok ? "disabled title=\"Em apuração\"" : ""}>${p.nome}</button>`).join("");
    /* dica: clicar de novo na pintura escolhida liga ou desliga as camadas dela */
    let dica = document.getElementById("paint-dica");
    if (!dica) { dica = document.createElement("p"); dica.id = "paint-dica"; dica.className = "note dica"; document.getElementById("paint").after(dica); }
    const Pa = PAINT.find(p => p.id === paint), cs = camadasDa(paint);
    dica.hidden = !cs.length;
    dica.textContent = cs.length ? `Clique de novo em “${Pa.nome}” para ${cs.every(l => l.on) ? "desligar" : "ligar também"} ${cs.length > 1 ? "as camadas" : "a camada"} ${cs.map(l => "“" + l.nome + "”").join(" e ")}.` : "";
    if (cs.some(l => NO_ESTADO.has(l.id))) dica.textContent += " Escolha um estado no mapa para ver os ícones dentro dele.";
    /* versão de teste: período e comparação, embaixo da dica (só nas pinturas que têm acervo) */
    if (PER) {
      let per = document.getElementById("periodo");
      if (!per) { per = document.createElement("div"); per.id = "periodo"; per.className = "periodo"; dica.after(per); }
      PERIODOS.painel(per, Pa, DATA[paint]);
    }
    if (MUN) {
      let mu = document.getElementById("paint-mundo");
      if (!mu) { mu = document.createElement("p"); mu.id = "paint-mundo"; mu.className = "note dica"; dica.after(mu); }
      mu.innerHTML = BRMUNDO.linha(paint); mu.hidden = !mu.innerHTML;
    }
    /* 1º clique pinta os estados; os seguintes, na mesma pintura, ligam e desligam as camadas dela */
    document.querySelectorAll("#paint .chip:not([disabled])").forEach(b => b.onclick = () => {
      const id = b.dataset.p, cs = camadasDa(id);
      if (paint !== id) paint = id;
      else if (cs.length) { const tudo = cs.every(l => l.on); cs.forEach(l => { l.on = !tudo; l.dono = id; }); }
      render();
    });
    const lv = LAYERS.filter(l => minF === "todos" || l.ministerio === minF);
    document.getElementById("layers").innerHTML = lv.length ? lv.map(l => `
      <label class="layer ${l.nivel === "pendente" ? "pend" : ""}${l.on ? " on" : ""}" style="--cor:var(${l.cor || "--accent"})">
        <input type="checkbox" id="ly-${l.id}" ${l.on ? "checked" : ""} ${l.nivel === "pendente" ? "disabled" : ""}>${icon(l.id)}
        <span><span class="nm">${l.id === "rail" ? '<i class="key trilho"></i>' : l.cor ? `<i class="key" style="background:var(${l.cor})"></i>` : ""}${l.nome} ${pill(l.nivel)}</span>
        <span class="src">${l.fonte}${quando(l.id)} · ${F.ministerios[l.ministerio]}${l.baixando ? " · <b>carregando…</b>" : ""}${l.falhou ? " · <b>não foi possível carregar agora; tente de novo</b>" : ""}${NO_ESTADO.has(l.id) ? " · <b>ícones ao escolher um estado</b>" : ""}</span></span>
      </label>`).join("") : `<p class="note">Este ministério ainda não tem camadas de mapa.</p>`;
    if (typeof aplicarTextos === "function") aplicarTextos();
    lv.filter(l => l.nivel !== "pendente").forEach(l => document.getElementById("ly-" + l.id).onchange = e => { l.on = e.target.checked; l.mexeu = true; l.auto = false; render(); });
    /* ligar ou desligar de uma vez todas as camadas da lista (respeita o ministério escolhido) */
    const lig = lv.filter(l => l.nivel !== "pendente"), todas = document.getElementById("todas");
    if (todas) {
      const tudo = lig.length > 0 && lig.every(l => l.on);
      todas.hidden = !lig.length;
      if (proxima === "ligar" && tudo) proxima = "desligar";
      todas.textContent = { ligar: "Ligar todas", desligar: "Desligar todas", padrao: "Padrão" }[proxima];
      todas.title = proxima === "padrao" ? "Volta às camadas que começam ligadas" : "";
      /* ligar todas → desligar todas → padrão, nessa ordem */
      todas.onclick = () => {
        if (proxima === "ligar") { lig.forEach(l => { l.on = true; l.auto = false; }); proxima = "desligar"; }
        else if (proxima === "desligar") { lig.forEach(l => { l.on = false; l.auto = false; }); proxima = "padrao"; }
        else { lig.forEach(l => { l.on = padrao(l); l.auto = l.mexeu = false; }); proxima = "ligar"; }
        render();
      };
    }
  }

  /* "Textos curtos" (pedido do Edu em 06/12/2026): cada camada mostra só as 2 primeiras linhas do texto; clicar no texto de
     uma camada abre o texto inteiro só dela. Começa com os textos completos; a escolha fica guardada (bec-textos). Na
     primeira visita, o botão pisca duas vezes depois que o mapa abre, para avisar que existe (bec-textos-visto) */
  let textosCurtos = false; const abertos = new Set();
  try { textosCurtos = localStorage.getItem("bec-textos") === "curtos"; } catch (e) {}
  const btCurtos = document.getElementById("textos-curtos");
  if (btCurtos) {
    btCurtos.onclick = () => { textosCurtos = !textosCurtos; abertos.clear();
      try { localStorage.setItem("bec-textos", textosCurtos ? "curtos" : "completos"); localStorage.setItem("bec-textos-visto", "1"); } catch (e) {}
      render(); };
    let visto = true;
    try { visto = !!localStorage.getItem("bec-textos-visto") || !!localStorage.getItem("bec-textos"); } catch (e) {}
    if (!visto && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      setTimeout(() => { btCurtos.classList.add("piscar-2"); try { localStorage.setItem("bec-textos-visto", "1"); } catch (e) {} }, 3500);
  }
  function aplicarTextos() {
    const box = document.getElementById("layers");
    if (!box) return;
    box.classList.toggle("curtos", textosCurtos);
    if (btCurtos) btCurtos.setAttribute("aria-pressed", textosCurtos);
    box.querySelectorAll(".layer").forEach(lb => {
      const id = (lb.querySelector("input") || {}).id, src = lb.querySelector(".src");
      if (!id || !src) return;
      lb.classList.toggle("aberto", abertos.has(id));
      src.onclick = ev => { if (!textosCurtos) return; ev.preventDefault(); ev.stopPropagation();
        abertos.has(id) ? abertos.delete(id) : abertos.add(id); lb.classList.toggle("aberto", abertos.has(id)); };
    });
  }
  /* "Legenda no mapa": mostra ou esconde tudo o que fica sobre o mapa (escala de cores e símbolos das camadas).
     Começa ligada; a escolha fica guardada neste navegador. A legenda completa fica sempre no rodapé. */
  let legMapa = true;
  try { legMapa = localStorage.getItem("bec-legenda") !== "rodape"; } catch (e) {}
  document.getElementById("legenda-mapa").onclick = () => {
    legMapa = !legMapa;
    try { localStorage.setItem("bec-legenda", legMapa ? "mapa" : "rodape"); } catch (e) {}
    render();
  };
  /* ---------- desenho ---------- */
  /* camadas sob demanda: o arquivo é baixado na primeira vez que a camada é ligada */
  function baixarSobDemanda() {
    LAYERS.filter(l => l.on && l.sob_demanda && !DATA[l.id] && !l.baixando).forEach(async l => {
      l.baixando = true; l.falhou = false;
      const d = await getJSON("../data/" + l.arquivo);
      l.baixando = false;
      if (!d) { l.on = false; l.falhou = true; render(); return; }
      DATA[l.id] = d;
      if (DESENHA[l.id]) { DESENHA[l.id](); geoSobDemanda(); }
      render();
    });
  }
  function render() {
    baixarSobDemanda();
    controls();
    LAYERS.filter(l => G[l.id]).forEach(l => G[l.id].attr("display", l.on ? null : "none"));
    const P = PAINT.find(p => p.id === paint);
    let leg = "";
    if (P && P.val) {
      /* escala de luz (do bege fosco ao ouro) e os dois cinzas. Versão de teste: o período escolhido (a mesma escala, com
         os números do período) ou a comparação de dois (azul = caiu, ouro = subiu; periodos.js) */
      const ufs = Object.keys(NAME), Kc = PER ? PERIODOS.comparacao(P, DATA[P.id], ufs) : null;
      const R = Kc ? { P, ...(Kc.ok ? {} : Kc) } : PER ? PERIODOS.pintura(P, DATA[P.id], ufs) : { P };
      if (Kc && Kc.ok) {
        states.style("fill", d => { const c = Kc.c[d.properties.sigla]; return typeof c === "number" ? `var(${PERIODOS.CORES[c]})` : c === "forte" ? "var(--sem-forte)" : "var(--sem-fraco)"; });
        leg = PERIODOS.legenda(P, Kc);
      } else {
        const K = R.A ? PERIODOS.escala(R, ufs, classesEscala) : classesEscala(R.P, ufs), vals = K.escala;
        states.style("fill", d => { const c = K.c[d.properties.sigla]; return c === "forte" ? "var(--sem-forte)" : c === "fraco" ? "var(--sem-fraco)" : `var(${RAMP[c]})`; });
        leg = `<span>${P.nome}${P.unidade ? " (" + P.unidade + ")" : ""}${PER ? PERIODOS.sufixo(R) : ""}</span>${vals.length ? `<span class="faixa"><span>${P.fmt(d3.min(vals))}</span>
          <span class="ramp">${RAMP.map(c => `<i style="background:var(${c})"></i>`).join("")}</span><span>${P.fmt(d3.max(vals))}</span></span>` : ""}
          ${K.forte ? `<span><i class="key sq" style="background:var(--sem-forte)"></i>sem número</span>` : ""}
          ${K.fraco ? `<span><i class="key sq" style="background:var(--sem-fraco)"></i>${K.fraco}</span>` : ""}${PER ? PERIODOS.aviso(R) : ""}`;
      }
    } else states.style("fill", null);
    /* com pintura (classe "pinta"), o estado escolhido levanta e o planeta fica escuro (classe "ouro") */
    svg.classed("pinta", !!(P && P.val));
    svg.classed("ouro", !!(P && P.val));
    /* legenda completa (escala de cores + símbolos das camadas ligadas): sempre no rodapé, ao lado dos níveis de confiança;
       sobre o mapa só quando o botão "Legenda no mapa" está ligado (bom para tela cheia) */
    const itens = LAYERS.filter(l => l.on && l.cor).map(l => `<span class="item">${(l.legenda || [{ nome: l.nome }]).map(k => {
      /* as lavouras com o medalhão do mapa */
      /* as camadas de pontos com o medalhão do mapa (icones.js, ICO_LEG) */
      const ic = ICO_LEG[l.id] && ICO_LEG[l.id](k.cor || l.cor);
      if (ic && ICONES[ic]) return `<span>${chaveIcone(ic, k.cor || l.cor)}${k.nome}</span>`;
      const forma = l.id === "rail" ? (k.forma === "tr" ? "trilho-obra" : "trilho") : l.id === "air" ? "aviao" : l.id === "cla" ? "foguete" : l.id === "boi" ? "boi" : k.forma || (k.hachura ? "hach" : ""), contorno = ["hach", "sqv", "tr", "anel", "dup"].includes(forma);
      return `<span><i class="key ${forma}" style="${contorno ? "color" : "background"}:var(${k.cor || l.cor})"></i>${k.nome}</span>`;
    }).join("")}</span>`).join("");
    document.getElementById("legend").innerHTML = legMapa ? leg + itens : "";
    const bl = document.getElementById("legenda-mapa");
    if (bl) bl.setAttribute("aria-pressed", legMapa);
    const lr = document.getElementById("legenda");
    if (lr) lr.innerHTML = (leg ? `<span class="item escala">${leg}</span>` : "") + (itens || `<span class="note">Nenhuma camada ligada. Escolha as camadas no painel.</span>`);
    states.classed("sel", d => d.properties.sigla === sel).classed("fade", d => sel && d.properties.sigla !== sel);
    iconesNoEstado();
    states.filter(".sel").raise();
    levantar();
    rails.classed("hi", d => sel && d.uf === sel).classed("off", d => sel && d.uf !== sel);
    railsB.classed("hi", d => sel && d.uf === sel).classed("off", d => sel && d.uf !== sel);
    document.getElementById("back").hidden = !sel;
    document.getElementById("where").textContent = sel ? `${NAME[sel]} · ${sel}` : "Brasil · 27 UFs";
    abas.querySelector('[data-aba="ficha"]').textContent = sel ? `Ficha · ${sel}` : "Ficha · Brasil";
    fichaPeriodo();
  }

  function fichaOleo(s) {
    const O = DATA.oleo;
    if (!O) return "";
    const v = O.valores[s], rk = Object.entries(O.valores).sort((a, b) => b[1].valor - a[1].valor).findIndex(e => e[0] === s) + 1;
    return `<div class="sec"><h3>Petróleo e gás</h3>${v ? `
      <div class="kv"><span>Produção total</span><span class="v">${fmt(v.valor)} boe/dia</span></div>
      <div class="kv"><span>Petróleo</span><span class="v">${fmt(v.petroleo_bbl_dia)} barris/dia</span></div>
      <div class="kv"><span>Gás natural</span><span class="v">${fmt(v.gas_mil_m3_dia)} mil m³/dia</span></div>
      <div class="kv"><span>Poços produzindo</span><span class="v">${fmt(v.pocos)}</span></div>
      <div class="kv"><span>Posição no país</span><span class="v">${rk}º · ${fmt1(v.valor / O.total_boe_dia * 100)}%</span></div>`
      : `<div class="list">Nenhuma produção registrada na ANP neste mês.</div>`}
      ${pill(O.nivel)} <span class="note">${esc(O.fonte)}; média de ${esc(O.referencia)} · atualizado em ${O.atualizado_em}</span>${fichaInstalacoes(s)}</div>`;
  }
  /* refinarias, unidades de gás natural e terminais de GNL do estado (ANP, servidor de mapas) */
  function fichaInstalacoes(s) {
    const I = DATA.refin;
    if (!I) return "";
    const inst = I.features.map(f => f.properties).filter(p => p.uf === s);
    if (!inst.length) return "";
    const ref = inst.filter(p => p.k === "refinaria"), ug = inst.filter(p => p.k === "upgn"), gn = inst.filter(p => p.k === "gnl");
    return `${ref.length ? `<div class="kv" style="margin-top:8px"><span>Refinarias</span><span class="v">${ref.length}</span></div>
        <div class="list">${ref.map(p => esc(p.s || p.n) + (p.bbl ? ` (${fmt(Math.round(p.bbl / 1000))} mil barris/dia)` : "")).join(", ")}.</div>` : ""}
      ${ug.length ? `<div class="kv"><span>Unidades de processamento de gás natural</span><span class="v">${ug.length}</span></div>` : ""}
      ${gn.length ? `<div class="kv"><span>Terminais de GNL</span><span class="v">${gn.length}</span></div>` : ""}
      ${pill(I.meta.nivel)} <span class="note">ANP, servidor de mapas · atualizado em ${I.meta.atualizado_em}</span>`;
  }

  /* energia elétrica do estado (ANEEL, SIGA): potência instalada por fonte */
  function fichaEnergia(s) {
    const E = DATA.ene;
    if (!E) return "";
    const v = E.valores[s], fonte = `${pill(E.nivel)} <span class="note">${esc(E.fonte)}; ${esc(E.referencia)} · atualizado em ${E.atualizado_em}</span>`;
    if (!v) return `<div class="sec"><h3>Energia elétrica</h3><div class="list">Nenhuma usina deste estado no cadastro da ANEEL (geração centralizada).</div>${fonte}</div>`;
    const NOM = { hid: "Hidrelétricas", eol: "Eólicas", sol: "Solares", bio: "Térmicas a biomassa", fos: "Térmicas fósseis", nuc: "Nucleares" };
    const partes = [["hid", (v.uhe || 0) + (v.pch || 0) + (v.cgh || 0)], ["eol", v.eol], ["sol", v.sol], ["bio", v.bio], ["fos", v.fos], ["nuc", v.nuc]]
      .filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
    const rk = Object.entries(E.valores).sort((a, b) => b[1].valor - a[1].valor).findIndex(e => e[0] === s) + 1;
    return `<div class="sec"><h3>Energia elétrica</h3>
      <div class="kv"><span>Potência instalada</span><span class="v">${fmt(Math.round(v.valor))} MW</span></div>
      <div class="kv"><span>Posição no país</span><span class="v">${rk}º · ${fmt1(v.valor / E.total_mw * 100)}%</span></div>
      ${partes.map(([k, mw]) => `<div class="kv"><span>${NOM[k]}</span><span class="v">${fmt(Math.round(mw))} MW · ${mw / v.valor < 0.001 ? "menos de 0,1" : fmt1(mw / v.valor * 100)}%</span></div>`).join("")}
      <div class="list">${fmt(v.usinas)} usinas no cadastro da ANEEL (no mapa, só as de 1 MW ou mais). Só a geração centralizada: os painéis solares de telhado e a micro e minigeração distribuída não entram.</div>
      ${(v.obs || []).map(o => `<div class="list"><i>${esc(o)}</i></div>`).join("")}
      ${fonte}</div>`;
  }

  /* principais lavouras do estado (IBGE, PAM): as 5 de maior valor da produção, com a quantidade */
  const milhoes = x => `${fmt1(x)} ${x < 1.95 ? "milhão" : "milhões"}`;   /* 1,6 milhão; 2 milhões */
  const quant = (q, un) => q == null ? "" : un === "mil frutos" ? (q >= 1e3 ? `${milhoes(q / 1e3)} de frutos` : `${fmt(q)} mil frutos`)
    : q >= 1e6 ? `${milhoes(q / 1e6)} de t` : q >= 1e3 ? `${fmt1(q / 1e3)} mil t` : `${fmt(q)} t`;
  function fichaLavouras(s) {
    const L = DATA.soja || DATA.milho || DATA.cana || DATA.cafe, v = L && L.valores[s];
    if (!v || !v.principais || !v.principais.length) return "";
    return `<div class="list" style="margin-top:8px">Principais lavouras, pelo valor da produção:</div>
      ${v.principais.map(([n, mil, q, un]) => `<div class="kv"><span>${esc(n)}</span><span class="v">${reais(mil)}${q != null ? " · " + quant(q, un) : ""}</span></div>`).join("")}
      ${pill(L.nivel)} <span class="note">${esc(L.fonte)}, ref. ${esc(L.referencia)} · atualizado em ${L.atualizado_em}</span>`;
  }

  /* telefonia celular do estado (Anatel): sinal 4G/5G, 5G nos municípios, fibra, antenas e o índice de conectividade;
     desde 05/11/2026, os moradores com sinal 5G, a velocidade medida e a banda larga fixa */
  function fichaCelular(s) {
    const C = DATA.cel, V = DATA.vel, G = DATA.g5m, B = DATA.blf;
    const v = C && C.valores[s], x = V && V.valores[s], g = G && G.valores[s], b = B && B.valores[s];
    if (!v && !x && !g && !b) return "";
    const pos = (D, k = "valor") => Object.entries(D.valores).filter(e => e[1][k] != null).sort((a, b) => b[1][k] - a[1][k]).findIndex(e => e[0] === s) + 1;
    const G5 = C && C.cinco_g;
    let h = `<div class="sec"><h3>Telefonia celular</h3>`;
    if (v) h += `
      <div class="kv"><span>Moradores com sinal 4G ou 5G</span><span class="v">${fmt1(v.valor)}% · ${pos(C)}º</span></div>
      ${v.g5 ? `<div class="kv"><span>Municípios com 5G</span><span class="v">${fmt(v.g5[0])} de ${fmt(v.g5[1])}</span></div>` : ""}
      ${v.fibra != null ? `<div class="kv"><span>Municípios com fibra óptica</span><span class="v">${fmt(v.fibra)}%</span></div>` : ""}
      ${v.erb_10mil != null ? `<div class="kv"><span>Antenas por 10 mil habitantes</span><span class="v">${fmt1(v.erb_10mil)}</span></div>` : ""}
      ${v.ibc != null ? `<div class="kv"><span>Índice Brasileiro de Conectividade</span><span class="v">${fmt1(v.ibc)} · ${pos(C, "ibc")}º</span></div>` : ""}
      <div class="list">O sinal é estimado pela Anatel a partir das antenas licenciadas, não medido no local. Fibra óptica: a rede que leva a internet até a cidade (backhaul). O índice vai de 0 a 100 e junta sinal, acessos, antenas, fibra e concorrência.</div>
      ${pill(C.nivel)} <span class="note">${esc(C.fonte)} · atualizado em ${C.atualizado_em}</span>
      ${G5 ? `<br>${pill(C.nivel)} <span class="note">5G: Anatel, presença da telefonia móvel (RQUAL), ${esc(G5.referencia)} · atualizado em ${G5.atualizado_em}</span>` : ""}`;
    if (g) h += `
      <div class="kv" style="margin-top:8px"><span>Moradores com sinal 5G</span><span class="v">${fmt1(g.valor)}% · ${pos(G)}º</span></div>
      <div class="list">${fmt(g.municipios_com_5g)} de ${fmt(g.municipios)} municípios com algum sinal 5G previsto (conta também o sinal que chega das antenas de cidades vizinhas).${G.anos.length > 1 ? " Antes: " + G.anos.slice(0, -1).map((a, i) => `${a}, ${g.serie[i] == null ? "—" : fmt1(g.serie[i]) + "%"}`).join("; ") + "." : ""}
        É previsão da Anatel, não medição; no estado, a média dos municípios pela população do Censo 2022.</div>
      ${pill(G.nivel)} <span class="note">${esc(G.fonte)}, ${esc(G.referencia)} · atualizado em ${G.atualizado_em}</span>`;
    if (x) h += `
      <div class="kv" style="margin-top:8px"><span>Velocidade medida (mediana)</span><span class="v">${mbps(x.valor)} Mbps · ${pos(V)}º</span></div>
      <div class="kv"><span>No 4G · no 5G</span><span class="v">${mbps(x.d4g)} · ${mbps(x.d5g)} Mbps</span></div>
      <div class="kv"><span>Testes feitos no 5G</span><span class="v">${fmt1(x.pct_5g)}%</span></div>
      <div class="kv"><span>Upload (mediana)</span><span class="v">${mbps(x.sub)} Mbps</span></div>
      <div class="list">Por operadora: ${Object.entries(x.op).map(([o, [, m]]) => `${esc(o)} ${mbps(m)}`).join(" · ")} Mbps. ${fmt(x.testes)} testes nos celulares de quem tem o programa de medição da Anatel; mediana: metade dos testes deu mais que isso, metade deu menos.</div>
      ${pill(V.nivel)} <span class="note">${esc(V.fonte)}, ${esc(V.referencia)} · atualizado em ${V.atualizado_em}</span>`;
    h += `</div>`;
    if (b) h += `<div class="sec"><h3>Internet fixa (banda larga)</h3>
      <div class="kv"><span>Acessos por 100 habitantes</span><span class="v">${fmt1(b.valor)} · ${pos(B)}º</span></div>
      <div class="kv"><span>Acessos</span><span class="v">${fmt(b.acessos)}</span></div>
      <div class="kv"><span>Por fibra óptica</span><span class="v">${fmt1(b.fibra)}%</span></div>
      <div class="kv"><span>Velocidade contratada (mediana)</span><span class="v">${mbps(b.vel)} Mbps</span></div>
      <div class="kv"><span>Empresas com acessos</span><span class="v">${fmt(b.empresas)}</span></div>
      <div class="list">${fmt1(b.pequenas)}% dos acessos são de empresas de pequeno porte, como os provedores regionais; ${fmt1(b.semfio)}% chegam por rádio ou satélite. Acesso: cada contrato de internet fixa em cada endereço, de casa ou de empresa.</div>
      ${pill(B.nivel)} <span class="note">${esc(B.fonte)}, ${esc(B.referencia)} · atualizado em ${B.atualizado_em}</span></div>`;
    return h;
  }

  /* aeroportos do estado (ANAC): aeródromos públicos, quantos têm voos de passageiros e os mais movimentados */
  const passageiros = n => n >= 1e6 ? `${milhoes(n / 1e6)} de passageiros` : `${fmt(Math.round(n / 1e3))} mil passageiros`;
  /* pista dupla do estado (DNIT, SNV) */
  function fichaDupla(s) {
    if (!DATA.dup) return "";
    const M = DATA.dup.meta, k = M.km_por_uf[s];
    return `<div class="kv"><span>Pista dupla (rodovias federais)</span><span class="v">${k && k[0] ? "≈ " + fmt(k[0]) + " km" : "nenhuma"}</span></div>
      ${k && k[1] ? `<div class="list">Mais ≈ ${fmt(k[1])} km em obra de duplicação.</div>` : ""}
      ${pill("manual")} <span class="note">${esc(M.fonte)}.</span>`;
  }
  /* passagens de fronteira do estado (cidades gêmeas) */
  function fichaPassagens(s) {
    if (!DATA.passa) return "";
    const ps = DATA.passa.features.filter(f => f.properties.k === "passagem" && f.properties.br.includes("(" + s + ")"));
    if (!ps.length) return "";
    return `<div class="kv"><span>Passagens de fronteira</span><span class="v">${ps.length}</span></div>
      <div class="list">${ps.map(f => { const p = f.properties;
        return `${esc(p.br.replace(/ \([A-Z]{2}\)/g, ""))} ↔ ${esc(p.viz)}${p.lig ? ": " + esc(p.lig) : ""}`; }).join("<br>")}</div>
      ${pill("manual")} <span class="note">Cidades gêmeas: IBGE e Portaria MDR nº 2.507/2021; cidade do outro lado e ligação: artigos e reportagens (detalhes ao passar o mouse, no mapa).</span>`;
  }
  function fichaAeroportos(s) {
    const A = DATA.air, v = A && A.meta && A.meta.por_uf[s];
    if (!v) return "";
    return `<div class="kv" style="margin-top:8px"><span>Aeródromos públicos</span><span class="v">${fmt(v.aerodromos)}</span></div>
      <div class="list">${v.com_passageiros ? `${fmt(v.com_passageiros)} com voos de passageiros: ${passageiros(v.passageiros)} em 12 meses. Os mais movimentados: ${v.maiores.map(m => `${esc(m[0])} (${esc(m[1])}), ${passageiros(m[2])}`).join("; ")}.` : "Nenhum com voos de passageiros nos dados estatísticos da ANAC."}</div>
      ${pill(A.meta.nivel)} <span class="note">ANAC, aeródromos públicos e dados estatísticos do transporte aéreo, ${esc(A.meta.referencia)} · atualizado em ${A.meta.atualizado_em}. Embarcados e desembarcados.</span>`;
  }

  /* pedágios federais do estado (ANTT): quantas praças e a mais movimentada */
  function fichaPedagio(s) {
    const P = DATA.pedagio, v = P && P.meta.por_uf[s];
    if (!v) return "";
    const m = v.maior;
    return `<div class="kv" style="margin-top:8px"><span>Praças de pedágio federais</span><span class="v">${fmt(v.pracas)}</span></div>
      ${m ? `<div class="list">A mais movimentada: ${esc(m[0])} (${esc(m[2])}, km ${esc(m[3])}, ${esc(m[4])}), com ≈ ${fmt(m[1])} veículos por dia.</div>` : ""}
      ${pill(P.meta.nivel)} <span class="note">ANTT, média de ${esc(P.meta.referencia)} · atualizado em ${P.meta.atualizado_em}. Só as concessões federais.</span>`;
  }

  /* eletropostos do estado (ABVE e Tupi): o número do estado quando foi divulgado; se não, o total da região */
  function fichaEletropostos(s) {
    const E = DATA.evpc;
    if (!E) return "";
    const v = E.valores[s], R = Object.entries(E.regioes || {}).find(([, r]) => r.ufs.includes(s));
    const corpo = v
      ? `<div class="kv"><span>Pontos de recarga</span><span class="v">${fmt(v.valor)}</span></div>
        ${POP[s] ? `<div class="kv"><span>Por 100 mil habitantes</span><span class="v">${fmt1(v.valor / POP[s] * 1e5)}</span></div>` : ""}
        ${pill(E.nivel)} <span class="note">${esc(v.fonte)}, ${esc(v.referencia)}${v.via ? ` · via ${esc(v.via)}` : ""}. Pontos públicos e semipúblicos.</span>`
      : `<div class="kv"><span>Pontos de recarga</span><span class="v">—</span></div>
        <div class="list">A ABVE não divulgou o número deste estado.${R ? ` A região ${R[0]} inteira soma ${fmt(R[1].valor)} pontos (${esc(E.referencia)}).` : ""}</div>
        ${pill("pendente")} <span class="note">${R && E.regioes_fonte ? esc(E.regioes_fonte) : "Nenhum número publicado encontrado."}</span>`;
    return `<div class="sec"><h3>Mobilidade elétrica</h3>${corpo}</div>`;
  }

  /* defesa do estado: empresas credenciadas pelo Ministério da Defesa (EED e ED) e, no Maranhão, o Centro de Alcântara */
  /* comércio exterior (Comex Stat): exportações, importações, saldo e os maiores destinos e origens, do estado ou do
     Brasil (s = null), nos 12 meses mais recentes */
  function fichaComex(s) {
    const X = DATA.exp;
    if (!X) return "";
    const v = s ? X.valores[s] : X.brasil;
    if (!v) return "";
    const nomeP = c => X.paises[c] ? X.paises[c][0] : c;
    const lista = (ps, tot) => ps.map(([c, x]) => `${esc(nomeP(c))} (${fmtUSD(x)}${tot ? ", " + fmt1(x / tot * 100) + "%" : ""})`).join(", ");
    const pos = s ? 1 + Object.values(X.valores).filter(o => o.valor > v.valor).length : 0;
    const se = !s && v.sem_estado ? v.sem_estado : null;
    return `<div class="sec"><h3>Comércio exterior</h3>
      <div class="kv"><span>Exportações</span><span class="v">${fmtUSD(v.valor)}${s ? ` · ${pos}º` : ""}</span></div>
      <div class="kv"><span>Importações</span><span class="v">${fmtUSD(v.imp)}</span></div>
      <div class="kv"><span>Saldo (exportações menos importações)</span><span class="v">${fmtUSD(v.saldo)}</span></div>
      ${v.destinos.length ? `<div class="list">Maiores destinos das exportações: ${lista(v.destinos, v.valor)}.${v.n_destinos ? ` Ao todo, ${fmt(v.n_destinos)} países e territórios compraram ${s ? "do estado" : "do Brasil"}.` : ""}</div>` : ""}
      ${v.origens.length ? `<div class="list">Maiores origens das importações: ${lista(v.origens, v.imp)}.</div>` : ""}
      ${s ? `<div class="list">Exportação pelo estado de origem da mercadoria e importação pelo estado de destino (não pelo endereço da empresa).</div>`
        : se ? `<div class="list">Do total do Brasil, ${fmtUSD(se.exp)} das exportações e ${fmtUSD(se.imp)} das importações não têm estado na fonte (não declarado, consumo de bordo, café de estados diversos e outros).</div>` : ""}
      ${pill(X.nivel)} <span class="note">${esc(X.fonte)}, valor FOB em dólares (só bens), ${esc(X.referencia)} · atualizado em ${X.atualizado_em}</span></div>`;
  }

  function fichaDefesa(s) {
    const D = DATA.defesa, v = D && D.valores[s], cla = CLA && s === CLA.uf;
    if (!D && !cla) return "";
    let ind = "";
    if (D && v) {
      const pos = 1 + Object.values(D.valores).filter(x => x.valor > v.valor).length;   /* empate: mesma posição */
      const nos = v.municipios.reduce((a, b) => a + b[1], 0), resto = v.valor - v.sem_municipio - nos;
      ind = `<div class="kv"><span>Empresas credenciadas pelo Ministério da Defesa</span><span class="v">${fmt(v.valor)} · ${pos}º</span></div>
        <div class="kv"><span>Estratégicas de defesa (EED)</span><span class="v">${fmt(v.eed)}</span></div>
        <div class="kv"><span>De defesa (ED)</span><span class="v">${fmt(v.ed)}</span></div>
        ${v.municipios.length ? `<div class="list">Municípios com mais empresas: ${v.municipios.map(([n, q]) => `${esc(n)} (${q})`).join(", ")}${resto > 0 ? `; mais ${fmt(resto)} em outros municípios` : ""}.</div>` : ""}
        ${v.sem_municipio ? `<div class="list">${v.sem_municipio > 1 ? `${v.sem_municipio} empresas vêm` : "1 empresa vem"} na lista sem um município que dê para localizar (só o estado, um bairro comum a várias cidades ou cidade de outro estado) e ${v.sem_municipio > 1 ? "ficam" : "fica"} fora do mapa.</div>` : ""}
        <div class="list">EED: sede, produção e controle no Brasil, com tecnologia própria; pode usar o regime tributário especial da defesa (Lei 12.598/2012). ED: fabrica produtos de defesa ou faz parte da cadeia que os produz.</div>`;
    } else if (D) ind = `<div class="list">Nenhuma empresa deste estado na lista das credenciadas pelo Ministério da Defesa.</div>`;
    return `<div class="sec"><h3>Defesa</h3>${ind}
      ${D ? `${pill(D.nivel)} <span class="note">${esc(D.fonte)}, ${esc(D.referencia)} · atualizado em ${D.atualizado_em}</span>` : ""}
      ${cla ? `<div class="list" style="margin-top:8px">${CLA.nome}, base de lançamento de foguetes da Força Aérea.</div>${pill("calculado")} <span class="note">posição aproximada</span>` : ""}</div>`;
  }

  /* pecuária e aquicultura do estado (IBGE, PPM) */
  function fichaPecuaria(s) {
    const R = DATA.reb;
    if (!R) return "";
    const v = R.valores[s];
    if (!v) return "";
    const rk = Object.entries(R.valores).sort((a, b) => (b[1].bovino || 0) - (a[1].bovino || 0)).findIndex(e => e[0] === s) + 1;
    const n = x => x == null ? "—" : fmt(x);
    return `<div class="sec"><h3>Pecuária e aquicultura</h3>
      <div class="kv"><span>Bois e vacas</span><span class="v">${n(v.bovino)}</span></div>
      <div class="kv"><span>Posição no país (bovinos)</span><span class="v">${rk}º · ${fmt1(v.bovino / R.total_bovino * 100)}%</span></div>
      <div class="kv"><span>Porcos</span><span class="v">${n(v.suino)}</span></div>
      <div class="kv"><span>Galinhas e frangos</span><span class="v">${n(v.galinaceos)}</span></div>
      <div class="kv"><span>Ovelhas</span><span class="v">${n(v.ovino)}</span></div>
      <div class="kv"><span>Cabras</span><span class="v">${n(v.caprino)}</span></div>
      ${v.aquicultura_mil_rs != null ? `<div class="kv"><span>Aquicultura (valor da produção)</span><span class="v">${reais(v.aquicultura_mil_rs)}</span></div>
        ${v.aquicultura_principal ? `<div class="list">Principal produto: ${esc(v.aquicultura_principal)} (${reais(v.aquicultura_principal_mil_rs)}).</div>` : ""}` : ""}
      <div class="list">Animais contados pelo IBGE em 31 de dezembro.</div>
      ${pill(R.nivel)} <span class="note">${esc(R.fonte)}, ref. ${esc(R.referencia)} · atualizado em ${R.atualizado_em}</span></div>`;
  }

  function ficha() {
    const el = document.getElementById("ficha");
    const popInfo = DATA.pop ? `${pill(DATA.pop.nivel)} <span class="note">${DATA.pop.fonte} · atualizado em ${DATA.pop.atualizado_em}</span>` : pill("pendente");
    if (!sel) {
      el.innerHTML = `<h2>Visão nacional</h2><div class="fname">Brasil</div>${PER ? '<div id="per-ficha"></div>' : ""}
        <div class="kv"><span>População</span><span class="v">${fmt(popTot)}</span></div>${popInfo}
        ${DATA.agro ? `<div class="kv" style="margin-top:8px"><span>Produção agrícola</span><span class="v">${reais(Object.values(DATA.agro.valores).reduce((a, b) => a + b, 0))}</span></div>
          ${pill(DATA.agro.nivel)} <span class="note">IBGE, valor da produção das lavouras, ref. ${esc(DATA.agro.referencia)} · atualizado em ${DATA.agro.atualizado_em}</span>` : ""}
        ${DATA.oleo ? `<div class="kv" style="margin-top:8px"><span>Petróleo e gás</span><span class="v">${fmt1(DATA.oleo.total_boe_dia / 1e6)} milhões de boe/dia</span></div>
          ${pill(DATA.oleo.nivel)} <span class="note">ANP, média de ${esc(DATA.oleo.referencia)} · atualizado em ${DATA.oleo.atualizado_em}. boe = barril de óleo equivalente.</span>` : ""}
        ${DATA.ene ? `<div class="kv" style="margin-top:8px"><span>Energia elétrica</span><span class="v">${fmt(Math.round(DATA.ene.total_mw / 1000))} mil MW</span></div>
          ${pill(DATA.ene.nivel)} <span class="note">${esc(DATA.ene.fonte)}, potência instalada (${esc(DATA.ene.referencia)}) · atualizado em ${DATA.ene.atualizado_em}. Sem os painéis solares de telhado.</span>` : ""}
        ${DATA.cel && DATA.cel.cinco_g ? `<div class="kv" style="margin-top:8px"><span>Municípios com 5G</span><span class="v">${fmt(DATA.cel.cinco_g.municipios)} de ${fmt(DATA.cel.cinco_g.total)}</span></div>
          ${pill(DATA.cel.nivel)} <span class="note">Anatel, presença da telefonia móvel (RQUAL), ${esc(DATA.cel.cinco_g.referencia)} · atualizado em ${DATA.cel.cinco_g.atualizado_em}. Pelo menos uma operadora com 5G no município.</span>` : ""}
        ${DATA.g5m && DATA.g5m.brasil ? `<div class="kv" style="margin-top:8px"><span>Moradores com sinal 5G</span><span class="v">${fmt1(DATA.g5m.brasil.valor)}%</span></div>
          ${pill(DATA.g5m.nivel)} <span class="note">${esc(DATA.g5m.fonte)}, ${esc(DATA.g5m.referencia)} · atualizado em ${DATA.g5m.atualizado_em}. Previsão da Anatel, não medição.</span>` : ""}
        ${DATA.vel && DATA.vel.brasil ? `<div class="kv" style="margin-top:8px"><span>Velocidade do celular (mediana)</span><span class="v">${mbps(DATA.vel.brasil.valor)} Mbps</span></div>
          ${pill(DATA.vel.nivel)} <span class="note">${esc(DATA.vel.fonte)}, ${esc(DATA.vel.referencia)} · atualizado em ${DATA.vel.atualizado_em}. No 4G, ${mbps(DATA.vel.brasil.d4g)} Mbps; no 5G, ${mbps(DATA.vel.brasil.d5g)} Mbps.</span>` : ""}
        ${DATA.blf && DATA.blf.brasil ? `<div class="kv" style="margin-top:8px"><span>Banda larga fixa</span><span class="v">${fmt1(DATA.blf.brasil.valor)} acessos por 100 hab.</span></div>
          ${pill(DATA.blf.nivel)} <span class="note">${esc(DATA.blf.fonte)}, ${esc(DATA.blf.referencia)} · atualizado em ${DATA.blf.atualizado_em}. ${milhoes(DATA.blf.brasil.acessos / 1e6)} de acessos, ${fmt1(DATA.blf.brasil.fibra)}% por fibra óptica.</span>` : ""}
        ${DATA.defesa ? `<div class="kv" style="margin-top:8px"><span>Indústria de defesa</span><span class="v">${fmt(DATA.defesa.total)} empresas</span></div>
          ${pill(DATA.defesa.nivel)} <span class="note">Ministério da Defesa, empresas credenciadas: ${fmt(DATA.defesa.eed)} estratégicas de defesa (EED) e ${fmt(DATA.defesa.ed)} de defesa (ED); ${esc(DATA.defesa.referencia)} · atualizado em ${DATA.defesa.atualizado_em}</span>` : ""}
        ${DATA.evpc && DATA.evpc.brasil ? `<div class="kv" style="margin-top:8px"><span>Eletropostos</span><span class="v">≈ ${fmt1(DATA.evpc.brasil.valor / 1000)} mil</span></div>
          ${pill(DATA.evpc.nivel)} <span class="note">${esc(DATA.evpc.fonte)}, pontos públicos e semipúblicos, ${esc(DATA.evpc.referencia)}; ${esc(DATA.evpc.brasil.nota)} · atualizado em ${DATA.evpc.atualizado_em}</span>` : ""}
        ${MUN ? BRMUNDO.ficha() : ""}
        ${fichaComex(null)}
        <p class="lede">Clique num estado para aproximar. Cada camada mostra de onde veio o dado e seu nível de confiança. Arraste para mover e role para aproximar.</p>`;
      fichaPeriodo();
      return;
    }
    const s = sel;
    const rk = Object.entries(POP).sort((a, b) => b[1] - a[1]).findIndex(e => e[0] === s) + 1;
    const Pt = (DATA.ports || []).filter(p => p.uf === s);
    /* ferrovias por estado: [existentes, em operação segundo o IBGE] (arquivo antigo: um número só) */
    const fv = DATA.rail ? DATA.rail.km_por_uf[s] || 0 : 0, fr = typeof fv === "number" ? [fv, fv] : fv;
    const kr = DATA.rod && DATA.rod.meta && DATA.rod.meta.km_por_uf ? DATA.rod.meta.km_por_uf[s] : null;
    const ag = DATA.agro && DATA.agro.valores[s];
    el.innerHTML = `
      <h2>${s} · ficha do estado</h2><div class="fname">${NAME[s]}</div>${PER ? '<div id="per-ficha"></div>' : ""}
      <div class="sec"><h3>População</h3>
        <div class="kv"><span>Habitantes</span><span class="v">${POP[s] ? fmt(POP[s]) : "—"}</span></div>
        <div class="kv"><span>Posição no país</span><span class="v">${rk}º · ${fmt1(POP[s] / popTot * 100)}%</span></div>${popInfo}</div>
      <div class="sec"><h3>Agricultura</h3>
        ${ag != null ? `<div class="kv"><span>${DATA.agro.titulo}</span><span class="v">${reais(ag)}</span></div>
          ${pill(DATA.agro.nivel)} <span class="note">${DATA.agro.fonte}, ref. ${DATA.agro.referencia} · atualizado em ${DATA.agro.atualizado_em}</span>`
        : `${pill("pendente")} <span class="note">O robô de atualização ainda não rodou.</span>`}
      ${fichaLavouras(s)}</div>
      ${fichaPecuaria(s)}
      <div class="sec"><h3>Logística</h3>
        ${kr ? `<div class="kv"><span>Rodovias federais</span><span class="v">≈ ${fmt(kr[0])} km</span></div>
          <div class="list">${fmt(kr[1])} km pavimentados, sob administração federal (inclusive concessões).${kr[2] ? ` Mais ≈ ${fmt(kr[2])} km com sigla BR administrados pelo estado (rodovias estaduais coincidentes ou trechos delegados), em outra cor no mapa.` : ""}</div>` : ""}
        <div class="kv"><span>Ferrovias</span><span class="v">${fr[0] ? "≈ " + fmt(fr[0]) + " km" : "nenhuma na base"}</span></div>
        ${fr[0] ? `<div class="list">${fr[1] ? `≈ ${fmt(fr[1])} km em operação segundo o IBGE${fr[1] < fr[0] ? `; nos outros ≈ ${fmt(fr[0] - fr[1])} km a base não informa` : ""}` : "A base do IBGE não informa se estão em operação"}.</div>` : ""}
        <div class="kv"><span>Portos e terminais</span><span class="v">${Pt.length}</span></div>
        ${Pt.length ? `<div class="list">${Pt.map(p => esc(p.n)).join(", ")}</div>` : ""}
        ${pill("manual")} <span class="note">IBGE, base cartográfica 1:250.000 (BC250, 2025); medidas no desenho do mapa.</span>
        ${fichaAeroportos(s)}
        ${fichaPedagio(s)}
        ${fichaDupla(s)}
        ${fichaPassagens(s)}</div>
      ${fichaOleo(s)}
      ${fichaEnergia(s)}
      ${fichaCelular(s)}
      ${fichaDefesa(s)}
      ${fichaEletropostos(s)}
      ${fichaComex(s)}`;
    fichaPeriodo();
  }
  /* versão de teste: o período escolhido (ou a comparação) da pintura, no alto da ficha; refeito a cada render() */
  function fichaPeriodo() {
    const el = document.getElementById("per-ficha");
    if (!el || !PER) return;
    const P = PAINT.find(p => p.id === paint), h = P ? PERIODOS.ficha(P, DATA[P.id], sel, Object.keys(NAME)) : "";
    if (el.innerHTML !== h) el.innerHTML = h;
  }

  /* botão de apoio no rodapé: só aparece quando há link em fontes.json */
  const AP = F.apoio, apoio = document.getElementById("apoio");
  if (AP && AP.link && apoio) {
    /* botão retangular com moedas de ouro caindo e um segundo botão no fim da página (como no globo) */
    const html = `<a class="apoiar" href="${esc(AP.link)}" target="_blank" rel="noopener"><span>${esc(AP.texto)}</span>${MOEDAS}</a>
      ${AP.nota ? `<span class="note">${esc(AP.nota)}</span>` : ""}`;
    apoio.innerHTML = html; apoio.hidden = false;
    const fim = document.getElementById("apoio-fim");
    if (fim) { fim.innerHTML = html; fim.hidden = false; }
  }
  document.getElementById("tiers").innerHTML = Object.values(NIVEL)
    .map(([c, t, d]) => `<div><span><span class="pill ${c}">${t}</span></span><span>${d}</span></div>`).join("");

  /* ---------- abertura ---------- */
  layout(); render(); ficha();
  /* depois da abertura: o mundo.js refaz o painel e a ficha quando o arquivo chega */
  if (MUN) BRMUNDO.iniciar({ base: "../data/", pill, esc, aoCarregar: () => { render(); ficha(); } });
  if (NAME[UF_INICIAL]) select(UF_INICIAL);
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(layout, 150); });
  addEventListener("bec-painel-largura", layout); // largura do painel mudada pela alça (icones.js)
  if (!reduce) {
    states.style("opacity", 0).transition().delay(d => 150 + path.centroid(d)[0] * 1.1).duration(700).style("opacity", 1)
      .on("end", function () { d3.select(this).style("opacity", null); });
    zeeL.each(function () {
      const el = d3.select(this), L = this.getTotalLength();
      el.style("stroke-dasharray", `${L} ${L}`).style("stroke-dashoffset", L)
        .transition().delay(500).duration(2200).ease(d3.easeCubicOut).style("stroke-dashoffset", 0)
        .on("end", () => el.style("stroke-dasharray", null).style("stroke-dashoffset", null));
    });
    for (const r of [rails, railsB]) if (r) r.style("opacity", 0).transition().delay(1400).duration(900).style("opacity", 0.85)
      .on("end", function () { d3.select(this).style("opacity", null); });
  }
})();
