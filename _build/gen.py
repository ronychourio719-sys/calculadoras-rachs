#!/usr/bin/env python3
"""Genera las páginas del sitio Calculadoras RACHS. Uso: python3 _build/gen.py"""
import html, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "Calculadoras RACHS"
DOMINIO = "https://ronychourio719-sys.github.io/calculadoras-rachs"  # Cuando compres el dominio, ponlo aquí, ej: "https://calculadorasrachs.com"
E = html.escape

LOGO = ('<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect width="30" height="30" rx="7" fill="#e3b24f"/>'
        '<path d="M8 21V9h6.5a4 4 0 0 1 0 8H8m6-0 5 4" fill="none" stroke="#111214" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>')

def num(id, label, val, suf="", step="any"):
    return dict(k="num", id=id, label=label, val=val, suf=suf, step=step)

def sel(id, label, opts, val=None):
    return dict(k="sel", id=id, label=label, opts=opts, val=val if val is not None else opts[0][0])

CONTRATOS = [("10", "MGC · Micro Oro ($10/punto)"), ("100", "GC · Oro ($100/punto)"), ("5", "MES · Micro S&P 500 ($5/punto)"),
             ("50", "ES · S&P 500 ($50/punto)"), ("2", "MNQ · Micro Nasdaq ($2/punto)"), ("20", "NQ · Nasdaq ($20/punto)"),
             ("0.5", "MYM · Micro Dow ($0,50/punto)"), ("5.0", "YM · Dow ($5/punto)"), ("100.0", "MCL · Micro Petróleo ($100/punto)"),
             ("1000", "CL · Petróleo ($1.000/punto)")]

AFPS = [("0.46", "Uno (≈0,46 %)"), ("0.58", "Modelo (≈0,58 %)"), ("1.16", "PlanVital (≈1,16 %)"), ("1.27", "Habitat (≈1,27 %)"),
        ("1.44", "Capital (≈1,44 %)"), ("1.44 ", "Cuprum (≈1,44 %)"), ("1.45", "Provida (≈1,45 %)")]

CALCS = [
 dict(slug="tamano-de-posicion-futuros", calc="posicion", grupo="Trading", nombre="Tamaño de posición en futuros",
  corto="Cuántos contratos operar según tu capital, tu riesgo y tu stop.",
  desc="Calcula cuántos contratos de futuros (MGC, GC, MES, ES, MNQ, NQ, CL) puedes operar según tu capital, el % de riesgo y la distancia al stop.",
  inputs=[num("cap", "Capital de la cuenta", 25000, "USD"), num("rp", "Riesgo por operación", 1, "%"),
          num("ent", "Precio de entrada", 3740), num("stp", "Precio del stop", 3733), sel("vpt", "Contrato", CONTRATOS)],
  intro="Antes de entrar al mercado, la pregunta no es cuánto vas a ganar, sino cuánto puedes perder. Esta calculadora te dice cuántos contratos de futuros puedes operar para que, si el precio toca tu stop, pierdas solo el porcentaje de la cuenta que tú decidiste.",
  como=["Riesgo máximo = capital × % de riesgo.", "Riesgo por contrato = distancia al stop (en puntos) × valor del punto del contrato.",
        "Contratos = riesgo máximo ÷ riesgo por contrato, redondeado hacia abajo."],
  ejemplo="Con una cuenta de US$25.000 y 1 % de riesgo puedes perder US$250. Si operas MGC (US$10 por punto) con un stop de 7 puntos, cada contrato arriesga US$70: puedes operar 3 contratos (riesgo real US$210).",
  faq=[("¿Qué porcentaje de riesgo debo usar?", "Muchos traders usan entre 0,5 % y 1 % por operación. Con menos riesgo, una racha de pérdidas no destruye la cuenta."),
       ("¿Por qué redondea hacia abajo?", "Porque no se puede operar medio contrato. Redondear hacia arriba significaría arriesgar más de lo que decidiste."),
       ("¿Sirve para cuentas de fondeo?", "Sí. Usa el tamaño de la cuenta y el riesgo que permita tu regla de pérdida diaria y de drawdown.")]),
 dict(slug="lotaje-forex", calc="forex", grupo="Trading", nombre="Lotaje en Forex",
  corto="El tamaño de lote correcto según tu riesgo y tu stop en pips.",
  desc="Calculadora de lotaje Forex: cuántos lotes operar según tu capital, el porcentaje de riesgo y el stop loss en pips.",
  inputs=[num("cap", "Capital de la cuenta", 1000, "USD"), num("rp", "Riesgo por operación", 1, "%"),
          num("pips", "Stop loss", 20, "pips"), num("pipv", "Valor del pip por lote estándar", 10, "USD")],
  intro="El lotaje es lo que decide cuánto dinero ganas o pierdes por cada pip. Si lo eliges al azar, una sola operación puede quitarte una parte grande de la cuenta. Aquí lo calculas en segundos.",
  como=["Riesgo en dinero = capital × % de riesgo.", "Lotes = riesgo en dinero ÷ (stop en pips × valor del pip por lote).",
        "Se redondea hacia abajo a 0,01 lotes (un microlote)."],
  ejemplo="Con US$1.000 y 1 % de riesgo puedes perder US$10. Con un stop de 20 pips en EUR/USD (US$10 por pip en un lote estándar), el lotaje es 0,05 lotes.",
  faq=[("¿Cuánto vale el pip?", "En pares donde el dólar es la segunda moneda (EUR/USD, GBP/USD, AUD/USD) el pip vale US$10 por lote estándar. En otros pares cambia: revisa el valor en tu plataforma."),
       ("¿Qué es un minilote y un microlote?", "Un minilote es 0,1 lotes y un microlote 0,01 lotes."),
       ("¿Sirve para el oro (XAU/USD)?", "Sí, si pones el valor correcto del pip o punto que muestra tu bróker para el oro.")]),
 dict(slug="riesgo-beneficio", calc="rr", grupo="Trading", nombre="Riesgo-beneficio (RR) y breakeven",
  corto="La relación R de tu operación y el % de acierto que necesitas.",
  desc="Calcula el riesgo-beneficio (RR) de una operación desde la entrada, el stop y el objetivo, y el porcentaje de acierto mínimo (breakeven).",
  inputs=[sel("dir", "Dirección", [("compra", "Compra"), ("venta", "Venta")]), num("ent", "Entrada", 3740), num("stp", "Stop", 3733),
          num("tp", "Objetivo", 3758), num("vpt", "Valor del punto", 10, "USD")],
  intro="El riesgo-beneficio compara lo que arriesgas con lo que puedes ganar. Una operación 1:2 arriesga 1 para ganar 2. Saber esto antes de entrar te dice cuántas veces necesitas acertar para no perder dinero.",
  como=["Riesgo = distancia entre entrada y stop.", "Beneficio = distancia entre entrada y objetivo.", "RR = beneficio ÷ riesgo.",
        "Acierto mínimo (breakeven) = riesgo ÷ (riesgo + beneficio) = 1 ÷ (1 + RR)."],
  ejemplo="Compra en 3.740 con stop en 3.733 (7 puntos) y objetivo en 3.758 (18 puntos): RR de 1 : 2,57. Con ese RR basta acertar un 28 % de las veces para no perder.",
  faq=[("¿Qué es 1R?", "1R es lo que arriesgas en una operación. Si tu stop te hace perder US$70, entonces 1R = US$70 y ganar 2R es ganar US$140."),
       ("¿Un RR alto siempre es mejor?", "No. Un objetivo muy lejano se alcanza menos veces. Lo importante es la combinación de RR y porcentaje de acierto."),
       ("¿Incluye comisiones?", "No. Las comisiones y el deslizamiento reducen un poco el resultado real.")]),
 dict(slug="expectativa-matematica-trading", calc="expect", grupo="Trading", nombre="Expectativa matemática de un sistema",
  corto="Si tu sistema gana o pierde a la larga, en R y en dinero.",
  desc="Calcula la expectativa matemática de tu sistema de trading con el porcentaje de acierto y el RR promedio, en R y en dólares.",
  inputs=[num("wr", "Porcentaje de acierto", 45, "%"), num("rr", "Ganancia promedio cuando aciertas", 2, "R"),
          num("risk", "Riesgo por operación", 100, "USD"), num("ops", "Número de operaciones", 100)],
  intro="Un sistema puede perder muchas operaciones y aun así ganar dinero, o acertar casi siempre y perder. La expectativa matemática te dice cuánto ganas o pierdes en promedio por operación.",
  como=["Expectativa = (% acierto × ganancia en R) − (% fallo × 1R).", "Si es mayor que cero, el sistema gana a la larga; si es menor, pierde."],
  ejemplo="Con 45 % de acierto y ganancias de 2R: 0,45 × 2 − 0,55 × 1 = +0,35R por operación. Arriesgando US$100, son unos US$35 por operación en promedio.",
  faq=[("¿De dónde saco mi porcentaje de acierto?", "De tu historial real o de un backtest con suficientes operaciones (idealmente más de 100)."),
       ("¿Por qué pierdo dinero con expectativa positiva?", "Porque en pocas operaciones manda la suerte. La expectativa se cumple con muchas operaciones y siempre que la estadística sea real.")]),
 dict(slug="recuperacion-drawdown", calc="drawdown", grupo="Trading", nombre="Recuperación de drawdown",
  corto="Cuánto tienes que ganar para recuperar una pérdida.",
  desc="Calcula el porcentaje de ganancia que necesitas para recuperar una pérdida (drawdown) de tu cuenta de trading o inversión.",
  inputs=[num("cap", "Capital antes de la pérdida", 10000, "USD"), num("dd", "Pérdida", 20, "%")],
  intro="Perder un 50 % no se recupera ganando un 50 %: hay que ganar un 100 %. Esta calculadora muestra por qué cuidar el riesgo es lo más importante en trading.",
  como=["Ganancia necesaria = 1 ÷ (1 − pérdida) − 1."],
  ejemplo="Si pierdes un 20 %, tu cuenta queda en 80 %. Para volver al 100 % necesitas ganar 20 ÷ 80 = 25 %.",
  faq=[("¿Por qué cuesta más recuperar que perder?", "Porque la ganancia se calcula sobre un capital más chico que el inicial."),
       ("¿Cómo evito un drawdown grande?", "Arriesgando poco por operación (0,5 % a 1 %) y poniendo un límite de pérdida diaria.")]),
 dict(slug="interes-compuesto", calc="interes", grupo="Finanzas", nombre="Interés compuesto",
  corto="Cuánto crece tu dinero con aportes mensuales y una tasa anual.",
  desc="Calculadora de interés compuesto con aporte mensual: calcula cuánto dinero tendrás según el monto inicial, la tasa anual y los años.",
  inputs=[num("ini", "Monto inicial", 1000000), num("ap", "Aporte mensual", 100000), num("tasa", "Tasa anual", 7, "%"),
          num("anos", "Años", 10), sel("mon", "Moneda", [("CLP", "Pesos chilenos"), ("USD", "Dólares")])],
  intro="El interés compuesto hace que tus ganancias también generen ganancias. Mientras más tiempo y más constancia, más crece tu dinero. Prueba cambiar los años y mira la diferencia.",
  como=["Se capitaliza cada mes con la tasa anual ÷ 12.", "Monto final = inicial × (1 + r)^meses + aporte × ((1 + r)^meses − 1) ÷ r."],
  ejemplo="Con $1.000.000 iniciales, $100.000 al mes y 7 % anual, en 10 años reúnes unos $19,3 millones, de los cuales $13 millones son tus aportes.",
  faq=[("¿La tasa es real o nominal?", "Es la tasa que tú ingreses. Si quieres ver el poder de compra futuro, usa una tasa real (descontando la inflación)."),
       ("¿Una tasa de 7 % está garantizada?", "No. Ninguna inversión con riesgo garantiza una rentabilidad. Usa la calculadora para comparar escenarios.")]),
 dict(slug="calculadora-iva-chile", calc="iva", grupo="Chile", nombre="IVA Chile (19 %)", h1="Calculadora de IVA en Chile (19 %)",
  corto="Agrega o saca el IVA de cualquier monto en segundos.",
  desc="Calculadora de IVA en Chile (19 %): calcula el total con IVA desde el neto, o saca el IVA de un precio bruto.",
  inputs=[num("monto", "Monto", 100000, "CLP"), sel("modo", "¿Qué quieres hacer?", [("agregar", "Agregar IVA al neto"), ("sacar", "Sacar el IVA del total")]),
          num("tasa", "Tasa de IVA", 19, "%")],
  intro="En Chile el IVA es de 19 %. Si tienes un precio neto y necesitas el total, o tienes un total con IVA y quieres saber el neto, esta calculadora lo hace al instante.",
  como=["Agregar IVA: total = neto × 1,19.", "Sacar IVA: neto = total ÷ 1,19; IVA = total − neto."],
  ejemplo="Un neto de $100.000 tiene un IVA de $19.000 y un total de $119.000. Un total de $119.000 tiene un neto de $100.000.",
  faq=[("¿Por qué no se saca el IVA restando 19 %?", "Porque el 19 % se calcula sobre el neto, no sobre el total. Restar 19 % al total da un neto más bajo que el real."),
       ("¿Todos los productos pagan IVA?", "La mayoría de las ventas y servicios sí, pero hay exenciones. Consulta al SII si tienes dudas.")]),
 dict(slug="conversor-uf-pesos", calc="uf", grupo="Chile", nombre="Conversor UF a pesos", h1="Conversor de UF a pesos chilenos",
  corto="Pasa de UF a pesos chilenos y de pesos a UF.",
  desc="Convierte UF a pesos chilenos y pesos a UF. Ingresa el valor de la UF del día para un cálculo exacto.",
  inputs=[num("cant", "Cantidad", 15), sel("modo", "Convertir", [("uf", "UF a pesos"), ("pesos", "Pesos a UF")]),
          num("uf", "Valor de la UF del día", 41500, "CLP")],
  intro="La UF se usa en Chile para arriendos, dividendos, seguros y créditos. Su valor cambia cada día con la inflación. Ingresa el valor del día y convierte en ambos sentidos.",
  como=["UF a pesos: pesos = UF × valor UF.", "Pesos a UF: UF = pesos ÷ valor UF."],
  ejemplo="Con una UF de $41.500, un dividendo de 15 UF son $622.500.",
  faq=[("¿Dónde veo el valor de la UF de hoy?", "En el sitio del SII o del Banco Central de Chile. Este conversor trae un valor aproximado que puedes cambiar."),
       ("¿Por qué cambia la UF?", "Porque se reajusta cada día según la inflación (IPC) del mes anterior.")]),
 dict(slug="simulador-credito-cuota", calc="credito", grupo="Chile", nombre="Simulador de crédito y cuota", h1="Simulador de crédito: calcula tu cuota",
  corto="La cuota mensual, el total a pagar y los intereses de un crédito.",
  desc="Simula un crédito de consumo: calcula la cuota mensual, el total a pagar y los intereses según el monto, la tasa mensual y el plazo.",
  inputs=[num("monto", "Monto del crédito", 3000000, "CLP"), num("tasa", "Tasa de interés mensual", 1.5, "%"), num("meses", "Plazo", 24, "meses")],
  intro="Antes de pedir un crédito conviene saber cuánto vas a pagar en total. Esta calculadora usa el sistema de cuota fija (francés), el más usado en créditos de consumo en Chile.",
  como=["Cuota = monto × i ÷ (1 − (1 + i)^−meses), con i = tasa mensual."],
  ejemplo="Un crédito de $3.000.000 a 24 meses con 1,5 % mensual tiene una cuota de unos $149.800 y un total a pagar de unos $3,59 millones.",
  faq=[("¿Qué es la CAE?", "La Carga Anual Equivalente incluye intereses, seguros y gastos. Es el mejor número para comparar créditos entre bancos."),
       ("¿Por qué mi banco me da otra cuota?", "Porque suma seguros, impuesto de timbres y otros gastos que esta simulación no incluye.")]),
 dict(slug="sueldo-liquido-chile", calc="sueldo", grupo="Chile", nombre="Sueldo líquido Chile",
  corto="De sueldo bruto a líquido: AFP, salud, cesantía e impuesto.",
  desc="Calcula tu sueldo líquido en Chile desde el sueldo bruto: descuentos de AFP, salud 7 %, seguro de cesantía e impuesto único.",
  inputs=[num("bruto", "Sueldo bruto imponible", 1000000, "CLP"), sel("afp", "AFP (comisión)", AFPS, "1.27"),
          sel("ces", "Tipo de contrato", [("0.6", "Indefinido (0,6 % cesantía)"), ("0", "Plazo fijo (0 % trabajador)")]),
          num("uf", "Valor UF", 41500, "CLP"), num("utm", "Valor UTM del mes", 72802, "CLP"),
          num("tope", "Tope imponible AFP y salud", 90, "UF"), num("topec", "Tope seguro de cesantía", 135.2, "UF")],
  intro="El sueldo bruto no es lo que llega a tu cuenta. Se descuentan la AFP, la salud, el seguro de cesantía y, si corresponde, el impuesto único. Esta calculadora te da una estimación del líquido.",
  como=["AFP: 10 % + comisión de tu AFP, sobre el sueldo imponible con tope.", "Salud: 7 % del imponible con tope (Fonasa o mínimo de Isapre).",
        "Seguro de cesantía: 0,6 % si tu contrato es indefinido.",
        "Impuesto único: se aplica la tabla mensual del SII en UTM sobre el sueldo menos esos descuentos."],
  ejemplo="Con $1.000.000 brutos en AFP Habitat y contrato indefinido, el líquido estimado ronda los $810.000 (los descuentos e impuestos dependen de los valores del mes).",
  faq=[("¿Los valores están actualizados?", "Trae la UTM de diciembre de 2026, una UF aproximada, los topes de 2026 y comisiones aproximadas de las AFP. Puedes cambiar todos los valores; revísalos en el SII y la Superintendencia de Pensiones."),
       ("¿Sirve para boletas de honorarios?", "No. Las boletas de honorarios tienen otra retención. Esta calculadora es para trabajadores con contrato."),
       ("¿Es una liquidación oficial?", "No. Es una estimación. Tu liquidación puede variar por bonos, horas extra, APV o plan de Isapre.")]),
]

def field(f):
    if f["k"] == "num":
        suf = f'<span>{E(f["suf"])}</span>' if f["suf"] else ""
        return (f'<div class="f"><label for="{f["id"]}">{E(f["label"])}</label><div class="in">'
                f'<input id="{f["id"]}" name="{f["id"]}" type="number" inputmode="decimal" step="{f["step"]}" value="{f["val"]}">{suf}</div></div>')
    opts = "".join(f'<option value="{E(v)}"{" selected" if v == f["val"] else ""}>{E(t)}</option>' for v, t in f["opts"])
    return f'<div class="f"><label for="{f["id"]}">{E(f["label"])}</label><div class="in"><select id="{f["id"]}" name="{f["id"]}">{opts}</select></div></div>'

def widget(c):
    return (f'<div class="calc"><form data-calc="{c["calc"]}" autocomplete="off">{"".join(field(f) for f in c["inputs"])}</form>'
            '<div class="tools"><button type="button" id="reset">Restablecer</button><button type="button" id="copy">Copiar resultado</button></div>'
            '<div class="res" id="out" aria-live="polite"></div></div>')

def page(title, desc, body, slug="", jsonld=None, search=None):
    canon = f'<link rel="canonical" href="{DOMINIO}/{slug + ".html" if slug else ""}">' if DOMINIO else ""
    ld = f'<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>' if jsonld else ""
    return f"""<!DOCTYPE html>
<html lang="es">
<head>
<!-- Etiqueta de Google (Google Analytics) -->
<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-TSM89D48"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){{dataLayer.push(arguments);}}
  gtag('js', new Date());
</script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="claude:search" content="{E(search or desc)}">
<meta name="description" content="{E(desc)}">
{canon}
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&display=swap">
<link rel="stylesheet" href="css/estilo.css">
<!-- Google AdSense: cuando te aprueben, pega aquí el código que te da Google -->
{ld}
</head>
<body>
<header class="top band" style="padding-block:14px"><div class="wrap">
<a class="logo" href="index.html">{LOGO}<span>Calculadoras <b>RACHS</b></span></a>
<nav class="menu" aria-label="Principal"><a href="index.html#trading">Trading</a><a href="index.html#finanzas">Finanzas y Chile</a><a href="sobre.html">Sobre nosotros</a></nav>
</div></header>
<main>
{body}
</main>
<footer class="band"><div class="wrap">
<div><p><b style="color:#f3f3f3">{SITE}</b></p><p>Calculadoras gratis para traders y para el día a día en Chile.</p>
<p>Los resultados son estimaciones educativas y no constituyen asesoría financiera, tributaria ni de inversión.</p></div>
<div><p><a href="index.html">Inicio</a></p><p><a href="sobre.html">Sobre nosotros y contacto</a></p><p><a href="privacidad.html">Política de privacidad</a></p></div>
</div></footer>
<script src="js/calc.js"></script>
</body>
</html>
"""

def calc_page(c):
    related = [x for x in CALCS if x["slug"] != c["slug"] and (x["grupo"] == c["grupo"] or (c["grupo"] != "Trading" and x["grupo"] != "Trading"))][:5]
    faq_ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in c["faq"]]}
    grupo = "Trading" if c["grupo"] == "Trading" else "Finanzas y Chile"
    anchor = "trading" if c["grupo"] == "Trading" else "finanzas"
    body = f"""<section class="band"><div class="wrap">
<div class="crumbs"><a href="index.html">Inicio</a> › <a href="index.html#{anchor}">{grupo}</a></div>
<div class="hero"><div><h1>{E(c.get("h1") or "Calculadora de " + c["nombre"][0].lower() + c["nombre"][1:])}</h1>
<p class="lead">{E(c["intro"])}</p>
<p class="note">Cambia los valores y el resultado se actualiza solo. Tus datos se guardan solo en este navegador.</p></div>
{widget(c)}</div></div></section>
<section class="band alt"><div class="wrap text">
<h2>Cómo se calcula</h2>
<div class="formula">{"<br>".join(E(x) for x in c["como"])}</div>
<h2>Ejemplo</h2>
<p>{E(c["ejemplo"])}</p>
<h2>Preguntas frecuentes</h2>
{"".join(f"<details><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in c["faq"])}
<h2>Otras calculadoras</h2>
<div class="related">{"".join(f'<a href="{x["slug"]}.html">{E(x["nombre"])}</a>' for x in related)}</div>
</div></section>
{ACAD}"""
    return page(f'{c["nombre"]} | Calculadora gratis', c["desc"], body, c["slug"], faq_ld,
                f'Calculadora web de {c["nombre"].lower()}. {c["desc"]} Tiene un formulario, el resultado al instante en un panel oscuro con dorado y una explicación con ejemplo y preguntas frecuentes.')

ACAD = """<section class="band acad"><div class="wrap">
<div><h2>Aprende a usar estos números en el mercado real</h2>
<p>En RACHS Trading Academy enseñamos a operar oro y futuros con un plan: niveles, gestión del riesgo en R y disciplina. Sin promesas de ganancias fáciles.</p></div>
<div><a class="cta" href="https://www.youtube.com/@RACHSTradingAcademy" target="_blank" rel="noopener">Ver clases en YouTube</a></div>
</div></section>"""

def card(c):
    return f'<a class="card" href="{c["slug"]}.html"><b>{E(c["nombre"])}</b><span>{E(c["corto"])}</span></a>'

def index():
    feat = CALCS[0]
    tr = [c for c in CALCS if c["grupo"] == "Trading"]
    fi = [c for c in CALCS if c["grupo"] != "Trading"]
    body = f"""<section class="band"><div class="wrap hero">
<div><h1>Calculadoras para traders y para tu dinero en Chile</h1>
<p class="lead">Tamaño de posición, riesgo en R, interés compuesto, IVA, UF, créditos y sueldo líquido. Gratis, rápidas y explicadas en simple.</p>
<p class="note">Prueba aquí mismo la más usada: cuántos contratos de futuros operar según tu riesgo.</p>
<p><a href="{feat["slug"]}.html">Ver la explicación completa →</a></p></div>
{widget(feat)}</div></section>
<section class="band alt" id="trading"><div class="wrap"><h2>Trading</h2><div class="grid">{"".join(card(c) for c in tr)}</div></div></section>
<section class="band" id="finanzas"><div class="wrap"><h2>Finanzas y Chile</h2><div class="grid">{"".join(card(c) for c in fi)}</div></div></section>
{ACAD}"""
    return page(f"{SITE}: calculadoras de trading y finanzas en Chile",
                "Calculadoras gratis de trading (tamaño de posición, lotaje, riesgo-beneficio, drawdown) y de finanzas en Chile (IVA, UF, crédito, sueldo líquido).",
                body, "", {"@context": "https://schema.org", "@type": "WebSite", "name": SITE},
                "Sitio de calculadoras gratis en español para traders y para finanzas personales en Chile, con una calculadora de contratos de futuros en la portada y tarjetas hacia las demás. Diseño gris aluminio con negro y dorado.")

def sobre():
    body = """<section class="band"><div class="wrap text">
<h1>Sobre nosotros</h1>
<p class="lead">Calculadoras RACHS es un proyecto de RACHS Trading Academy, desde Puerto Montt, Chile.</p>
<p>Creamos calculadoras simples y explicadas para que cualquier persona pueda tomar decisiones con números claros: cuánto arriesgar en una operación, cuánto crece un ahorro o cuánto cuesta de verdad un crédito.</p>
<h2 id="academia">RACHS Trading Academy</h2>
<p>Enseñamos trading de oro y futuros con un método basado en niveles de precio, gestión del riesgo en R y disciplina. El trading tiene riesgo: nunca garantizamos ganancias.</p>
<p>Mira nuestras clases gratis en el canal de YouTube <a href="https://www.youtube.com/@RACHSTradingAcademy" target="_blank" rel="noopener"><b>RACHS Trading Academy</b></a>.</p>
<h2>Contacto</h2>
<p>Correo de contacto: <a href="mailto:ronychourio719@gmail.com"><b>ronychourio719@gmail.com</b></a></p>
<p>WhatsApp: <a href="https://wa.me/56958686119" target="_blank" rel="noopener"><b>+56 9 5868 6119</b></a></p>
<p>Instagram: <a href="https://www.instagram.com/ronychourioserrano/" target="_blank" rel="noopener"><b>@ronychourioserrano</b></a></p>
<p>Facebook: <b>RACHS Trading Academy</b></p>
<p>TikTok: <a href="https://www.tiktok.com/@rony50181" target="_blank" rel="noopener"><b>@rony50181</b></a> (Rachs Trading)</p>
<p>YouTube: <a href="https://www.youtube.com/@RACHSTradingAcademy" target="_blank" rel="noopener"><b>@RACHSTradingAcademy</b></a></p>
<h2>Aviso</h2>
<p>Los resultados de las calculadoras son estimaciones con fines educativos. No son asesoría financiera, tributaria ni de inversión. Revisa siempre los valores oficiales (SII, Banco Central, Superintendencia de Pensiones) antes de tomar decisiones.</p>
</div></section>"""
    return page(f"Sobre nosotros | {SITE}", "Quiénes somos, contacto y aviso legal de Calculadoras RACHS.", body, "sobre")

def privacidad():
    body = """<section class="band"><div class="wrap text">
<h1>Política de privacidad</h1>
<p class="lead">Última actualización: diciembre de 2026.</p>
<h2>Datos que ingresas en las calculadoras</h2>
<p>Los números que escribes en las calculadoras se procesan en tu propio navegador. No los enviamos a ningún servidor. Para tu comodidad, se guardan en el almacenamiento local de tu navegador y puedes borrarlos con el botón Restablecer.</p>
<h2>Publicidad y cookies</h2>
<p>Este sitio puede mostrar anuncios de Google AdSense. Google y sus socios usan cookies para mostrar anuncios según tus visitas a este y otros sitios. Puedes desactivar la publicidad personalizada en la configuración de anuncios de Google (adssettings.google.com).</p>
<h2>Estadísticas</h2>
<p>Podemos usar herramientas como Google Analytics o Google Search Console para saber cuántas personas visitan el sitio, de forma agregada.</p>
<h2>Contacto</h2>
<p>Si tienes preguntas sobre esta política, escríbenos a ronychourio719@gmail.com.</p>
</div></section>"""
    return page(f"Política de privacidad | {SITE}", "Política de privacidad y uso de cookies de Calculadoras RACHS.", body, "privacidad")

files = {"index.html": index(), "sobre.html": sobre(), "privacidad.html": privacidad()}
for c in CALCS:
    files[c["slug"] + ".html"] = calc_page(c)
for name, content in files.items():
    with open(os.path.join(ROOT, name), "w", encoding="utf-8") as fh:
        fh.write(content)
if DOMINIO:
    urls = "".join(f"<url><loc>{DOMINIO}/{'' if n == 'index.html' else n}</loc></url>" for n in files)
    with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8") as fh:
        fh.write('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls + '</urlset>')
print("Páginas generadas:", len(files))
