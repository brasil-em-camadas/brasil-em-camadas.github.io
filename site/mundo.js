/* Brasil em Camadas — mundo.js
   A posição do Brasil no mundo na produção agropecuária (FAO, data/mundo/fao.json), para o globo e a versão leve:
   a seção "O Brasil no mundo" na ficha do Brasil e uma linha embaixo das pinturas de lavouras e do rebanho.
   Só na versão de teste desde 25/12/2026 (os apps só chamam o iniciar() com ?teste). */
"use strict";
const BRMUNDO = (() => {
  let M = null, U = null;
  /* pintura do mapa → produto da FAO */
  const DA_PINTURA = { soja: "soja", milho: "milho", cana: "cana", cafe: "cafe", reb: "bovinos" };
  const n1 = x => x.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
  const quanto = (q, un) => {
    const u = un === "t" ? "t" : un, de = u === "t" ? " de t" : ` de ${u}`;
    return q >= 1e6 ? `${n1(q / 1e6)} ${q < 1.95e6 ? "milhão" : "milhões"}${de}` : q >= 1e3 ? `${n1(q / 1e3)} mil ${u}` : `${n1(q)} ${u}`;
  };
  const e = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " e " + l[l.length - 1];
  /* quem está em volta: 1º lugar, quem vem depois; até o 4º, quem está na frente; daí em diante, só o líder */
  function volta(p) {
    const nomes = p.maiores.map(x => x[0]), i = nomes.indexOf("Brasil");
    if (p.posicao === 1) return `depois: ${U.esc(nomes[1])} (${quanto(p.maiores[1][1], p.unidade)})`;
    if (i > 0) return `na frente: ${U.esc(e(nomes.slice(0, i)))}`;
    return `1º: ${U.esc(nomes[0])} (${quanto(p.maiores[0][1], p.unidade)})`;
  }
  const linhaDe = p => `<div class="mu"><b class="mu-p">${p.posicao}º</b><span class="mu-n">${U.esc(p.nome)}</span><span class="mu-v">${n1(p.pct_mundo)}%</span>
      <span class="mu-b" aria-hidden="true"><i style="width:${Math.max(0.6, p.pct_mundo)}%"></i></span>
      <span class="mu-d">${quanto(p.valor, p.unidade)} · ${volta(p)}${p.incerta ? `. Posição incerta: ${U.esc(e(p.incerta))} está a menos de 5% do Brasil, com número estimado` : ""}</span></div>`;
  return {
    async iniciar({ base, pill, esc, aoCarregar }) {
      U = { pill, esc };
      try { const r = await fetch(base + "mundo/fao.json"); M = r.ok ? await r.json() : null; } catch (x) { M = null; }
      if (M) aoCarregar();
    },
    /* seção da ficha do Brasil: os 1º e 2º lugares à vista, o resto recolhido */
    ficha() {
      if (!M) return "";
      const ps = [...M.produtos].sort((a, b) => a.posicao - b.posicao || !!a.incerta - !!b.incerta || b.pct_mundo - a.pct_mundo);
      const vista = ps.filter(p => p.posicao <= 2), resto = ps.filter(p => p.posicao > 2);
      return `<div class="sec mundo"><h3>O Brasil no mundo</h3>
        <div class="list">Posição entre os países em ${U.esc(M.referencia)} e a parte do Brasil no total do mundo:</div>
        ${vista.map(linhaDe).join("")}
        ${resto.length ? `<details><summary>Ver os outros ${resto.length} produtos</summary>${resto.map(linhaDe).join("")}</details>` : ""}
        ${U.pill(M.nivel)} <span class="note">${U.esc(M.fonte)}, ano de ${U.esc(M.referencia)} · atualizado em ${U.esc(M.atualizado_em)}. É o ano mais recente com todos os países; o mapa pode mostrar um ano mais novo, do IBGE. Alguns países não informam, e a FAO estima. A posição é conta do site. Licença ${U.esc(M.licenca)}.</span></div>`;
    },
    /* linha embaixo da pintura escolhida ("" quando a pintura não tem par na FAO) */
    linha(id) {
      const p = M && M.produtos.find(x => x.id === DA_PINTURA[id]);
      if (!p) return "";
      const oque = p.unidade === "t" ? "da produção mundial" : "do rebanho mundial";
      return `<b>No mundo:</b> o Brasil é o ${p.posicao}º, com ${n1(p.pct_mundo)}% ${oque} (FAO, ${U.esc(M.referencia)}). A lista completa está na Ficha do Brasil.`;
    }
  };
})();
