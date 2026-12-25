"""Robô da FAO: a posição do Brasil no mundo na produção agropecuária.

Fonte: FAO, FAOSTAT, "Crops and livestock products" (QCL), o arquivo inteiro de todos os países e anos (~34 MB em zip,
545 MB aberto; lido aos poucos, sem guardar). A lista dos arquivos, com a data de cada um, vem de
bulks-faostat.fao.org/production/datasets_E.json; o arquivo só é baixado quando a data muda (a FAO atualiza uma vez por ano,
no fim de dezembro). Licença CC BY 4.0, com a citação pedida pela FAO (campo "citacao").

Cálculo (feito pelo projeto, explicado no site):
- ano: o mais recente com número do Brasil em todos os produtos da lista;
- posição: 1 + países com valor maior. Ficam de fora as linhas de grupos (continentes, "World", União Europeia…, código da
  FAO a partir de 5000) e a "China" que soma as partes (351): entram a China continental, Taiwan, Hong Kong e Macau à parte;
- parte do mundo: o Brasil dividido pela linha "World" da própria FAO.
A marca de cada número diz se ele é oficial (A) ou estimado (E, I, X): vai no arquivo, porque a posição depende dos dois.

Grava site/data/mundo/fao.json e site/data/mundo/robo.json. Se a FAO falhar, o arquivo antigo fica.
    python scripts/atualizar_fao.py
    python scripts/atualizar_fao.py --arquivo qcl.zip   (arquivo já baixado)
    python scripts/atualizar_fao.py --refazer           (mesmo sem data nova)
Só usa a biblioteca padrão.
"""
import argparse
import csv
import io
import json
import sys
import tempfile
import time
import urllib.parse
import urllib.request
import zipfile
from datetime import date, datetime, timezone
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / "site" / "data" / "mundo"
LISTA = "https://bulks-faostat.fao.org/production/datasets_E.json"
CATALOGO = "https://www.fao.org/faostat/en/#data/QCL"
AGENTE = {"User-Agent": "Mozilla/5.0 (compatible; brasil-em-camadas; dados abertos)"}
MESES_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
BRASIL, MUNDO, CHINA_SOMA, GRUPOS = 21, 5000, 351, 5000
# id no site, código do produto na FAO, medida (produção ou rebanho), nome no site, grupo
PRODUTOS = [
    ("soja", 236, "Production", "Soja", "lavouras"),
    ("cana", 156, "Production", "Cana-de-açúcar", "lavouras"),
    ("cafe", 656, "Production", "Café", "lavouras"),
    ("laranja", 490, "Production", "Laranja", "lavouras"),
    ("milho", 56, "Production", "Milho", "lavouras"),
    ("algodao", 328, "Production", "Algodão em caroço", "lavouras"),
    ("feijao", 176, "Production", "Feijão", "lavouras"),
    ("fumo", 826, "Production", "Fumo", "lavouras"),
    ("mandioca", 125, "Production", "Mandioca", "lavouras"),
    ("banana", 486, "Production", "Banana", "lavouras"),
    ("cacau", 661, "Production", "Cacau", "lavouras"),
    ("sisal", 789, "Production", "Sisal", "lavouras"),
    ("pimenta", 687, "Production", "Pimenta-do-reino", "lavouras"),
    ("mate", 671, "Production", "Erva-mate", "lavouras"),
    ("castanha", 216, "Production", "Castanha-do-pará", "lavouras"),
    ("arroz", 27, "Production", "Arroz", "lavouras"),
    ("trigo", 15, "Production", "Trigo", "lavouras"),
    ("bovinos", 866, "Stocks", "Bois e vacas (rebanho)", "criacao"),
    ("suinos", 1034, "Stocks", "Porcos (rebanho)", "criacao"),
    ("carne_bovina", 867, "Production", "Carne bovina", "criacao"),
    ("carne_frango", 1058, "Production", "Carne de frango", "criacao"),
    ("carne_suina", 1035, "Production", "Carne de porco", "criacao"),
    ("leite", 882, "Production", "Leite de vaca", "criacao"),
    ("ovos", 1062, "Production", "Ovos de galinha", "criacao"),
]
UNIDADE = {"Production": "t", "Stocks": "An"}


def baixar(url, destino=None, tentativas=4):
    """Lê a resposta (ou grava em destino) e confere o tamanho anunciado, para não aceitar arquivo pela metade."""
    for i in range(tentativas):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENTE), timeout=180) as r:
                esperado, lido, partes = int(r.headers.get("Content-Length") or 0), 0, []
                saida = open(destino, "wb") if destino else None
                try:
                    while bloco := r.read(1 << 20):
                        lido += len(bloco)
                        saida.write(bloco) if saida else partes.append(bloco)
                finally:
                    if saida:
                        saida.close()
            if not lido or (esperado and lido != esperado):
                raise ValueError(f"vieram {lido} de {esperado} bytes")
            return b"".join(partes)
        except Exception:
            if i == tentativas - 1:
                raise
            time.sleep(15 * (i + 1))


def gravar(nome, d):
    SAIDA.mkdir(parents=True, exist_ok=True)
    tmp = SAIDA / (nome + ".tmp")
    tmp.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    tmp.replace(SAIDA / nome)


def ler(arquivo, desde):
    """{(produto, elemento): {ano: {código da FAO: (valor, marca, m49)}}}, só dos produtos da lista."""
    quero = {(str(cod), el): (cod, el) for _, cod, el, *_ in PRODUTOS}
    d = {k: {} for k in quero.values()}
    with zipfile.ZipFile(arquivo) as z:
        nome = next(n for n in z.namelist() if n.endswith("(Normalized).csv"))
        with z.open(nome) as f:
            linhas = csv.reader(io.TextIOWrapper(f, encoding="utf-8", errors="replace", newline=""))
            cab = next(linhas)
            i = {c: cab.index(c) for c in ("Area Code", "Area Code (M49)", "Item Code", "Element", "Year", "Unit", "Value", "Flag")}
            for r in linhas:
                k = quero.get((r[i["Item Code"]], r[i["Element"]]))
                if not k or not r[i["Value"]] or int(r[i["Year"]]) < desde or r[i["Unit"]] != UNIDADE[k[1]]:
                    continue
                d[k].setdefault(int(r[i["Year"]]), {})[int(r[i["Area Code"]])] = (
                    float(r[i["Value"]]), r[i["Flag"]], r[i["Area Code (M49)"]].strip("'"))
    return d


def principal(arquivo, refazer):
    passos, hoje = {}, date.today()
    fonte = next(x for x in json.loads(baixar(LISTA).decode("utf-8", "replace"))["Datasets"]["Dataset"] if x["DatasetCode"] == "QCL")
    versao = fonte["DateUpdate"][:10]
    passos["lista"] = "ok"
    antigo = SAIDA / "fao.json"
    if antigo.exists() and not refazer and not arquivo:
        meta = json.loads(antigo.read_text(encoding="utf-8"))
        if meta.get("versao_da_fonte") == versao and len(meta["produtos"]) == len(PRODUTOS):
            passos["producao"] = f"sem novidade (a FAO não atualizou desde {versao})"
            return passos
    with tempfile.TemporaryDirectory() as t:
        if not arquivo:
            arquivo = Path(t) / "qcl.zip"
            baixar(urllib.parse.quote(fonte["FileLocation"], safe=":/()"), arquivo)
        dados = ler(arquivo, hoje.year - 5)
    anos = [a for a in range(hoje.year, hoje.year - 6, -1) if all(BRASIL in dados[(c, e)].get(a, {}) and MUNDO in dados[(c, e)].get(a, {})
                                                                 for _, c, e, *_ in PRODUTOS)]
    if not anos:
        raise ValueError("nenhum ano tem o Brasil em todos os produtos (mudou o código de algum?)")
    ano = anos[0]
    nomes = {r["m49"]: r["nome"] for r in csv.DictReader(open(RAIZ / "scripts" / "dados" / "paises_m49.csv", encoding="utf-8"))}
    produtos = []
    for id_, cod, el, nome, grupo in PRODUTOS:
        v = dados[(cod, el)][ano]
        paises = {a: x for a, x in v.items() if a < GRUPOS and a != CHINA_SOMA and x[0] > 0}
        br, mundo = v[BRASIL], v[MUNDO][0]
        soma = sum(x[0] for x in paises.values())
        if not 0.75 <= mundo / soma <= 1.35:
            raise ValueError(f"{nome}: a soma dos países ({soma:.0f}) não fecha com o total da FAO ({mundo:.0f})")
        ordem = sorted(paises.items(), key=lambda x: -x[1][0])
        for a, x in ordem[:4]:
            if x[2] not in nomes:
                raise ValueError(f"país sem nome em paises_m49.csv: {x[2]}")
        # posição apertada: um país a menos de 5% do Brasil, com número estimado (ou o do Brasil é estimado) — a ordem pode mudar
        incerta = [nomes.get(x[2], "") for a, x in ordem if a != BRASIL and abs(x[0] / br[0] - 1) < 0.05 and "A" != x[1]]
        produtos.append({
            "id": id_, "nome": nome, "grupo": grupo, "unidade": "t" if el == "Production" else "cabeças", "codigo_fao": cod,
            "posicao": 1 + sum(x[0] > br[0] for x in paises.values()), "paises": len(paises), "valor": round(br[0]),
            "mundo": round(mundo), "pct_mundo": round(br[0] / mundo * 100, 2), "marca": br[1],
            **({"incerta": incerta} if incerta else {}),
            "maiores": [[nomes[x[2]], round(x[0]), x[1]] for _, x in ordem[:4]]})
    gravar("fao.json", {
        "titulo": "O Brasil no mundo: produção agropecuária", "referencia": str(ano), "versao_da_fonte": versao,
        "fonte": "FAO, FAOSTAT (Crops and livestock products)", "nivel": "mundial", "atualizado_em": hoje.isoformat(),
        "licenca": "CC BY 4.0", "consulta": fonte["FileLocation"], "catalogo": CATALOGO,
        "citacao": f"FAO. {versao[:4]}. FAOSTAT: Crops and livestock products. [Accessed on {hoje.day} {MESES_EN[hoje.month - 1]} {hoje.year}]. {CATALOGO} Licence: CC-BY-4.0.",
        "marcas": {"A": "número oficial do país", "E": "estimado pela FAO", "I": "calculado pela FAO", "X": "de outro organismo internacional"},
        "metodo": ("posição = 1 + países com valor maior; parte do mundo = Brasil ÷ total mundial da FAO; China continental, "
                   "Taiwan, Hong Kong e Macau contados à parte; os números de outros países podem ser estimativas da FAO"),
        "campos": {"maiores": "[país, valor, marca] dos 4 maiores",
                   "incerta": "países a menos de 5% do Brasil com número estimado: a posição pode ser outra"}, "produtos": produtos})
    passos["producao"] = f"ok, {len(produtos)} produtos de {ano} (versão da FAO de {versao})"
    print(f"[fao] {ano}: " + "; ".join(f"{p['nome']} {p['posicao']}º ({p['pct_mundo']}%)" for p in produtos))
    return passos


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--arquivo", help="zip da FAO já baixado")
    ap.add_argument("--refazer", action="store_true", help="refaz mesmo sem versão nova na fonte")
    a = ap.parse_args()
    try:
        passos, ok = principal(a.arquivo, a.refazer), True
    except Exception as e:
        print(f"[fao] falhou, mantendo o arquivo anterior: {e}")
        passos, ok = {"producao": f"falhou (ficou o arquivo anterior): {str(e)[:160]}"}, False
    gravar("robo.json", {"rodou_em": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), "passos": passos})
    sys.exit(0 if ok else 1)
