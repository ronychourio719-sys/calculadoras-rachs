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

def fecha(id, label, val):
    return dict(k="fecha", id=id, label=label, val=val)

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
 dict(slug="calculadora-finiquito-chile", calc="finiquito", grupo="Chile", nombre="Finiquito Chile", h1="Calculadora de finiquito en Chile",
  corto="Indemnización por años, aviso previo y vacaciones pendientes.",
  desc="Calcula tu finiquito en Chile: indemnización por años de servicio, mes de aviso previo y vacaciones pendientes, con el tope de 90 UF.",
  inputs=[num("sueldo", "Última remuneración mensual", 900000, "CLP"), num("anos", "Años trabajados", 3), num("meses", "Meses adicionales", 7),
          sel("causal", "Motivo del término", [("con", "Necesidades de la empresa, con aviso de 30 días"), ("sin", "Necesidades de la empresa, sin aviso"),
                                               ("renuncia", "Renuncia voluntaria")], "sin"),
          num("vac", "Días de vacaciones a pagar (corridos)", 10), num("uf", "Valor UF", 41500, "CLP"), num("tope", "Tope de remuneración", 90, "UF")],
  intro="Cuando termina un contrato de trabajo, el finiquito puede incluir la indemnización por años de servicio, el mes de aviso previo y las vacaciones que no tomaste. Lo que te corresponde depende del motivo del despido. Aquí lo estimas en segundos.",
  como=["Indemnización por años: 1 remuneración mensual por cada año trabajado; si la fracción final es de 6 meses o más, cuenta como un año más. Máximo 11 años.",
        "La remuneración usada tiene un tope de 90 UF.",
        "Aviso previo: 1 remuneración mensual si te despiden por necesidades de la empresa sin avisarte con 30 días.",
        "Vacaciones pendientes: sueldo ÷ 30 × días corridos a pagar."],
  ejemplo="Con un sueldo de $900.000, 3 años y 7 meses trabajados y despido por necesidades de la empresa sin aviso: 4 años de indemnización ($3.600.000), mes de aviso ($900.000) y 10 días de vacaciones ($300.000). Total aproximado: $4.800.000.",
  faq=[("¿Me pagan indemnización si renuncio?", "No. Al renunciar solo se pagan las vacaciones pendientes y lo que se te deba del último mes."),
       ("¿Qué pasa si trabajé menos de un año?", "No corresponde indemnización por años de servicio, pero sí el aviso previo (si aplica) y las vacaciones proporcionales."),
       ("¿El finiquito paga impuestos?", "La indemnización legal por años de servicio no paga impuesto. Las vacaciones y otros pagos pueden tener descuentos."),
       ("¿Es un cálculo oficial?", "No. Es una estimación. Revisa tu caso con la Dirección del Trabajo o un abogado laboral.")]),
 dict(slug="vacaciones-proporcionales-chile", calc="vacaciones", grupo="Chile", nombre="Vacaciones proporcionales Chile", h1="Calculadora de vacaciones proporcionales en Chile",
  corto="Cuántos días de vacaciones llevas acumulados y cuánto valen.",
  desc="Calcula tus vacaciones proporcionales en Chile: días hábiles acumulados (1,25 por mes), días corridos y el valor aproximado a pagar.",
  inputs=[num("meses", "Meses trabajados desde tus últimas vacaciones", 8, "meses"), num("tomados", "Días hábiles ya tomados", 0),
          num("sueldo", "Sueldo mensual", 800000, "CLP")],
  intro="En Chile tienes derecho a 15 días hábiles de vacaciones por cada año trabajado, que se acumulan mes a mes. Si te vas de la empresa antes de tomarlas, te las tienen que pagar. Esta calculadora te dice cuántos días llevas y cuánto valen.",
  como=["Días hábiles ganados = meses trabajados × 1,25 (15 días ÷ 12 meses).", "Días pendientes = ganados − tomados.",
        "Para pagarlas se convierten a días corridos (aprox. × 7 ÷ 5) y se multiplican por el sueldo ÷ 30."],
  ejemplo="Con 8 meses trabajados acumulas 10 días hábiles, unos 14 días corridos. Con un sueldo de $800.000, valen aproximadamente $373.000.",
  faq=[("¿Por qué se convierten a días corridos?", "Porque al pagar las vacaciones en un finiquito se cuentan también los sábados, domingos y festivos que caerían en ese período."),
       ("¿Tengo más días con más años?", "Sí. Con 10 años trabajados (con hasta 3 de otros empleadores) se suma 1 día por cada 3 años nuevos con el mismo empleador: es el feriado progresivo."),
       ("¿Es exacto?", "Es una aproximación. El cálculo exacto depende del calendario real de días hábiles y festivos.")]),
 dict(slug="gratificacion-legal-chile", calc="gratificacion", grupo="Chile", nombre="Gratificación legal Chile", h1="Calculadora de gratificación legal en Chile",
  corto="El 25 % de tu sueldo con el tope de 4,75 ingresos mínimos.",
  desc="Calcula la gratificación legal mensual en Chile (artículo 50): 25 % del sueldo con tope anual de 4,75 ingresos mínimos mensuales.",
  inputs=[num("sueldo", "Sueldo base mensual", 700000, "CLP"), num("imm", "Ingreso mínimo mensual vigente", 539000, "CLP")],
  intro="Muchas empresas en Chile pagan la gratificación legal cada mes junto al sueldo, usando el artículo 50 del Código del Trabajo: el 25 % de lo que ganas, con un tope. Aquí ves cuánto te toca y si llegas al tope.",
  como=["Gratificación = 25 % del sueldo del mes.", "Tope anual = 4,75 ingresos mínimos mensuales; tope mensual = ese valor ÷ 12.",
        "Se paga el menor entre el 25 % y el tope mensual."],
  ejemplo="Con un sueldo de $700.000, el 25 % es $175.000. Con un ingreso mínimo de $539.000, el tope mensual es de unos $213.000, así que recibes los $175.000 completos.",
  faq=[("¿Todas las empresas pagan gratificación?", "La deben pagar las empresas que tienen utilidades y llevan contabilidad. Muchas la pagan cada mes con el sistema del artículo 50."),
       ("¿El ingreso mínimo está actualizado?", "Trae un valor de referencia. Cambia cada año: revisa el valor vigente en la Dirección del Trabajo y cámbialo si es distinto."),
       ("¿La gratificación es imponible?", "Sí. Se le descuentan AFP, salud y seguro de cesantía como al sueldo.")]),
 dict(slug="ganancia-perdida-futuros", calc="pyl", grupo="Trading", nombre="Ganancia o pérdida en futuros", h1="Calculadora de ganancia y pérdida en futuros",
  corto="Cuánto ganaste o perdiste en una operación, con comisiones.",
  desc="Calcula la ganancia o pérdida de una operación en futuros (MGC, GC, MES, ES, MNQ, NQ, CL) según la entrada, la salida, los contratos y las comisiones.",
  inputs=[sel("dir", "Dirección", [("compra", "Compra"), ("venta", "Venta")]), num("ent", "Precio de entrada", 3740), num("sal", "Precio de salida", 3752),
          num("cts", "Contratos", 2), sel("vpt", "Contrato", CONTRATOS), num("com", "Comisión ida y vuelta por contrato", 1.5, "USD")],
  intro="En futuros cada punto vale una cantidad fija de dólares que depende del contrato. Esta calculadora te dice cuánto ganaste o perdiste de verdad en una operación, ya restadas las comisiones.",
  como=["Puntos a favor = salida − entrada (en una venta, entrada − salida).", "Resultado bruto = puntos × valor del punto × contratos.",
        "Resultado neto = bruto − comisión × contratos."],
  ejemplo="Compras 2 MGC en 3.740 y sales en 3.752: son 12 puntos × US$10 × 2 = US$240 brutos. Con US$1,50 de comisión por contrato, ganas US$237 netos.",
  faq=[("¿Cuánto vale un punto del oro?", "En MGC (micro oro) US$10 por punto y en GC (oro) US$100 por punto."),
       ("¿Qué comisión pongo?", "La que cobra tu bróker por contrato, ida y vuelta. Si no la sabes, revisa el detalle de una operación en tu plataforma."),
       ("¿Incluye el deslizamiento?", "No. Si te llenaron a otro precio, usa el precio real de entrada y salida.")]),
 dict(slug="racha-de-perdidas-trading", calc="racha", grupo="Trading", nombre="Racha de pérdidas en trading", h1="Calculadora de racha de pérdidas en trading",
  corto="Cuántas pérdidas seguidas esperar según tu % de acierto.",
  desc="Calcula la racha de pérdidas seguidas que puedes esperar según tu porcentaje de acierto y el número de operaciones, y cuánto te quitaría de la cuenta.",
  inputs=[num("wr", "Porcentaje de acierto", 45, "%"), num("ops", "Número de operaciones", 200), num("rp", "Riesgo por operación", 1, "%")],
  intro="Incluso un buen sistema tiene rachas de varias pérdidas seguidas. Si no las esperas, te asustas, cambias de sistema o subes el riesgo justo en el peor momento. Esta calculadora te dice qué racha es normal para tu porcentaje de acierto.",
  como=["Probabilidad de perder una operación = 1 − % de acierto.",
        "Se calcula la probabilidad exacta de tener al menos una racha de k pérdidas seguidas en N operaciones.",
        "Racha esperada = la racha más larga promedio en esas N operaciones.", "Pérdida de la racha = 1 − (1 − riesgo)^racha."],
  ejemplo="Con 45 % de acierto y 200 operaciones, lo esperable es una racha de unas 8 pérdidas seguidas. Arriesgando 1 % por operación, esa racha te quita cerca del 8 % de la cuenta.",
  faq=[("¿Por qué tantas pérdidas seguidas si mi sistema gana?", "Porque con muchas operaciones el azar produce rachas largas. No significa que el sistema dejó de funcionar."),
       ("¿Cómo me protejo?", "Arriesgando poco por operación. Con 1 % una racha de 10 pérdidas te quita cerca de 10 %; con 5 % te quitaría 40 %."),
       ("¿Las operaciones son independientes?", "El cálculo supone que sí. Si tu sistema tiene rachas por cambios del mercado, la realidad puede ser peor.")]),
 dict(slug="calculadora-porcentaje", calc="porcentaje", grupo="Finanzas", nombre="Porcentajes", h1="Calculadora de porcentajes",
  corto="Cuánto es X % de Y, qué % es X de Y y la variación porcentual.",
  desc="Calculadora de porcentajes: cuánto es un porcentaje de un número, qué porcentaje es un número de otro y la variación porcentual entre dos valores.",
  inputs=[sel("modo", "¿Qué quieres calcular?", [("de", "¿Cuánto es X % de Y?"), ("que", "¿Qué porcentaje es X de Y?"), ("var", "Variación % de X a Y")]),
          num("a", "X", 15), num("b", "Y", 80000)],
  intro="Descuentos, aumentos de sueldo, rentabilidades, propinas: los porcentajes están en todas partes. Elige qué quieres calcular, escribe los dos números y listo.",
  como=["X % de Y = X ÷ 100 × Y.", "Qué % es X de Y = X ÷ Y × 100.", "Variación % = (Y − X) ÷ X × 100."],
  ejemplo="El 15 % de $80.000 es $12.000: con un descuento del 15 % pagas $68.000. Si tu sueldo sube de $800.000 a $860.000, la variación es +7,5 %.",
  faq=[("¿Cómo calculo un descuento?", "Elige «¿Cuánto es X % de Y?»: el resultado muestra también el precio con el descuento aplicado."),
       ("¿Por qué subir 10 % y bajar 10 % no me deja igual?", "Porque el segundo porcentaje se calcula sobre otro número. 100 + 10 % = 110, y 110 − 10 % = 99.")]), dict(slug="apv-regimen-a-o-b", calc="apv", grupo="Chile", nombre="APV régimen A o B", h1="Calculadora APV: ¿régimen A o régimen B?",
  corto="Compara la bonificación del 15 % (A) con la rebaja de impuesto (B) según tu sueldo.",
  desc="Calculadora de APV en Chile: compara cuánto ganas al año con el régimen A (bonificación fiscal del 15 %) y con el régimen B (rebaja del impuesto único).",
  inputs=[num("bruto", "Sueldo bruto imponible mensual", 1500000, "CLP"), num("aporte", "Aporte mensual a APV", 100000, "CLP"),
          sel("afp", "AFP (comisión)", AFPS, "1.27"), num("utm", "Valor UTM del mes", 72802, "CLP"),
          num("uf", "Valor UF", 41500, "CLP"), num("tope", "Tope imponible AFP y salud", 90, "UF")],
  intro="El Ahorro Previsional Voluntario (APV) tiene dos regímenes con beneficios distintos. En el A el Estado te deposita un 15 % de lo que ahorras; en el B pagas menos impuesto único. Cuál te conviene depende de tu sueldo: esta calculadora los compara en pesos.",
  como=["Base del impuesto = sueldo bruto − AFP (10 % + comisión) − salud 7 % − seguro de cesantía 0,6 % (contrato indefinido).",
        "Régimen A: bonificación = 15 % del aporte del año, con tope de 6 UTM al año.",
        "Régimen B: el aporte (hasta 50 UF al mes) se resta de la base y se recalcula el impuesto único con la tabla del SII.",
        "Ahorro del régimen B en el año = (impuesto sin APV − impuesto con APV) × 12."],
  ejemplo="Con $1.500.000 brutos en AFP Habitat y $100.000 al mes de APV: en el régimen A el Estado te bonifica el 15 % de $1.200.000, o sea $180.000 al año. En el régimen B estás en el tramo del 4 %, así que pagas $4.000 menos de impuesto al mes: $48.000 al año. Te conviene el régimen A.",
  faq=[("¿A quién le conviene el régimen B?", "A quien paga impuesto único en un tramo alto. Mientras tu tramo sea menor al 15 %, el régimen A suele darte más; desde tramos más altos el B empieza a ganar, siempre que tu aporte no sea muy grande."),
       ("¿Puedo tener los dos regímenes?", "Sí. Puedes repartir tu ahorro: por ejemplo, el monto que alcanza el tope de 6 UTM en el A y el resto en el B. Pregunta a tu AFP o institución cómo hacerlo."),
       ("¿Qué pasa si retiro el APV antes de jubilar?", "En el régimen A pierdes la bonificación del Estado. En el régimen B el retiro paga impuesto con un recargo. En ambos casos el ahorro está pensado para la pensión."),
       ("¿Los valores están actualizados?", "Trae la UTM de diciembre de 2026 y una UF aproximada. Los topes y la tabla del impuesto pueden cambiar: revísalos en el SII y en la Superintendencia de Pensiones antes de decidir. Si estás en duda sobre un caso particular, consulta en tu AFP.")]),

 dict(slug="calculadora-horas-extra-chile", calc="horasextra", grupo="Chile", nombre="Horas extra Chile", h1="Calculadora de horas extra en Chile",
  corto="Cuánto te deben pagar por tus horas extra, con el recargo del 50 %.",
  desc="Calcula el valor de la hora extra en Chile con el recargo legal del 50 %: según tu sueldo base y tu jornada semanal (45, 44 o 42 horas). Gratis y al instante.",
  inputs=[num("sueldo", "Sueldo base mensual", 700000, "CLP"), num("jornada", "Jornada semanal pactada", 42, "horas"),
          num("horas", "Horas extra trabajadas en el mes", 10, "horas"), num("recargo", "Recargo de la hora extra", 50, "%")],
  intro="Cada hora que trabajas después de tu jornada pactada es una hora extra, y la ley dice que se paga con un recargo de al menos 50 % sobre la hora normal. Con tu sueldo base y tu jornada semanal sabes cuánto vale cada hora y cuánto debería decir tu liquidación.",
  como=["Hora normal = sueldo base mensual × 7 ÷ (30 × horas de la jornada semanal). Es lo mismo que el sueldo de 28 días (4 semanas) dividido por las horas de esas 4 semanas.",
        "Hora extra = hora normal × 1,5 (recargo del 50 %).", "Total = hora extra × horas extra del mes.",
        "Factor: con 45 horas es 0,0077778; con 44 horas, 0,0079545; con 42 horas, 0,0083333. Sueldo base × factor = valor de la hora extra."],
  ejemplo="Con un sueldo base de $700.000 y jornada de 42 horas, la hora normal vale $700.000 × 7 ÷ 1.260 = $3.889 y la hora extra $5.833. Si trabajaste 10 horas extra en el mes, te corresponden $58.333, y el sueldo base más las horas extra suma $758.333.",
  faq=[("¿Qué jornada pongo?", "La que dice tu contrato. Con la ley de 40 horas la jornada máxima bajó a 44 horas en abril de 2024 y a 42 horas en abril de 2026, y llegará a 40 horas en abril de 2028. Revisa tu contrato y la Dirección del Trabajo si tienes dudas."),
       ("¿Cuántas horas extra se pueden hacer?", "Como máximo 2 por día, solo para necesidades temporales de la empresa y pactadas por escrito. El pacto dura hasta 3 meses y se puede renovar."),
       ("¿Se calcula sobre el sueldo líquido?", "No. Se calcula sobre el sueldo base. Si tu sueldo base es menor que el ingreso mínimo vigente, se usa el ingreso mínimo. Las horas extra son imponibles: se les descuenta AFP, salud y cesantía."),
       ("¿El recargo siempre es 50 %?", "El 50 % es el mínimo legal. Tu contrato o un convenio puede dar un recargo mayor: cámbialo en el campo de recargo.")]),

 dict(slug="valor-del-pip-forex-oro-indices", calc="pip", grupo="Trading", nombre="Valor del pip y del punto",
  h1="Calculadora del valor del pip y del punto: forex, oro, índices y futuros",
  corto="Cuántos dólares ganas o pierdes por cada pip o punto según el instrumento y tu lotaje.",
  desc="Calcula cuánto vale un pip o un punto en dólares en EUR/USD, USD/JPY, oro XAU/USD, índices y futuros (GC, MGC, ES, NQ, CL) según tus lotes o contratos.",
  inputs=[sel("inst", "Instrumento", [("eurusd", "EUR/USD, GBP/USD, AUD/USD, NZD/USD"), ("jpy", "USD/JPY, EUR/JPY, GBP/JPY (yen al final)"),
              ("usdq", "USD/CAD, USD/CHF (dólar primero)"), ("xau", "Oro XAU/USD (CFD)"), ("indice", "Índice CFD (US30, NAS100, US500)"),
              ("gc", "Futuro GC · Oro"), ("mgc", "Futuro MGC · Micro Oro"), ("es", "Futuro ES · S&P 500"), ("mes", "Futuro MES · Micro S&P 500"),
              ("nq", "Futuro NQ · Nasdaq"), ("mnq", "Futuro MNQ · Micro Nasdaq"), ("cl", "Futuro CL · Petróleo")]),
          num("lotes", "Lotes o contratos", 0.5), num("mov", "Movimiento del precio", 20, "pips o puntos"),
          num("precio", "Precio actual (solo pares con yen, USD/CAD o USD/CHF)", 150)],
  intro="Saber cuánto vale cada pip o cada punto es lo primero para poner un stop con sentido: te dice cuántos dólares se mueven en tu cuenta cuando el precio se mueve. Elige el instrumento, escribe tus lotes o contratos y ve el valor al instante, también para un movimiento completo.",
  como=["Pares con USD al final: 1 pip = 0,0001 y vale US$10 por lote estándar (100.000 unidades).",
        "Pares con yen al final: 1 pip = 0,01; vale 1.000 yenes por lote, o sea US$ = 1.000 ÷ precio de USD/JPY.",
        "USD/CAD y USD/CHF: 1 pip = 0,0001; vale US$ = 10 ÷ precio del par.",
        "Oro XAU/USD (CFD de 100 onzas): 1 pip = US$0,10 de movimiento y vale US$10 por lote; un movimiento de US$1 son 10 pips.",
        "Futuros: valor fijo por punto según el contrato (GC US$100, MGC US$10, ES US$50, MES US$5, NQ US$20, MNQ US$2, CL US$1.000).",
        "Valor total = valor por lote o contrato × lotes; resultado de un movimiento = valor total × pips o puntos."],
  ejemplo="Con 0,5 lotes de EUR/USD cada pip vale US$5 (US$10 × 0,5), así que un movimiento de 20 pips son US$100 a favor o en contra. En USD/JPY a 150, un lote estándar vale 1.000 ÷ 150 = US$6,67 por pip. En el oro con 0,10 lotes cada pip vale US$1 y un movimiento de US$1 en el precio vale US$10. Un contrato de MGC gana o pierde US$10 por punto.",
  faq=[("¿Qué diferencia hay entre pip y punto?", "Pip es la unidad que se usa en forex (0,0001 en la mayoría de los pares y 0,01 en los pares con yen). En índices y futuros se habla de puntos: un movimiento de 1,00 en el precio."),
       ("¿Por qué mi bróker muestra otro valor para el oro o los índices?", "Porque en los CFD cada bróker define el tamaño del contrato. En el oro lo común es 100 onzas por lote, pero hay excepciones, y en los índices varía mucho. Revisa siempre las especificaciones del símbolo en tu plataforma."),
       ("¿Y los pares cruzados como EUR/GBP?", "El pip vale 10 unidades de la segunda moneda por lote (10 libras en EUR/GBP) y luego se pasa a dólares con el precio de GBP/USD. Esta calculadora no incluye esos pares: usa el valor que muestra tu plataforma."),
       ("¿Cómo uso esto para mi stop?", "Multiplica el valor del pip por la distancia a tu stop: eso es lo que pierdes si te sacan. Para elegir el lotaje según tu riesgo usa la calculadora de lotaje en Forex o la de tamaño de posición en futuros.")]),
 dict(slug="objetivo-cuenta-de-fondeo", calc="fondeo", grupo="Trading", nombre="Objetivo de cuenta de fondeo",
  h1="Calculadora del objetivo de tu cuenta de fondeo: cuánto ganar por día",
  corto="Cuánto te falta para el objetivo de tu evaluación y cuánto necesitas ganar por día, en dólares, en % y en R.",
  desc="Calcula cuánto te falta para pasar tu cuenta de fondeo y cuánto ganar por día según tus días de trading, tu riesgo por operación y el límite de pérdida diaria.",
  inputs=[num("cuenta", "Tamaño de la cuenta", 50000, "USD"), num("obj", "Objetivo de ganancia de la evaluación", 6, "%"),
          num("actual", "Ganancia que ya llevas (negativo si vas perdiendo)", 1000, "USD"), num("dias", "Días de trading que quieres usar", 10, "días", "1"),
          num("limite", "Límite de pérdida diaria", 2, "%"), num("riesgo", "Riesgo por operación", 0.5, "%")],
  intro="En una evaluación de fondeo la presión por llegar al objetivo lleva a muchos traders a arriesgar de más y perder la cuenta. Esta calculadora pone la meta en tamaño diario: cuánto te falta, cuánto tendrías que ganar cada día y qué tan exigente es eso comparado con tu riesgo y con el límite de pérdida diaria.",
  como=["Meta en dólares = tamaño de la cuenta × objetivo %.", "Te falta = meta − ganancia que ya llevas.",
        "Ganancia diaria necesaria = lo que falta ÷ días de trading que quieres usar.",
        "En R = ganancia diaria ÷ riesgo por operación en dólares (cuenta × riesgo %).",
        "Meta diaria vs. límite = ganancia diaria ÷ límite de pérdida diaria en dólares. Si pasa del 50 %, la meta es muy exigente."],
  ejemplo="Con una cuenta de US$50.000 y un objetivo de 6 %, la meta es US$3.000. Si ya llevas US$1.000, te faltan US$2.000; repartidos en 10 días son US$200 por día, el 0,4 % de la cuenta. Con un riesgo de 0,5 % (US$250) por operación eso es 0,8 R al día, y equivale al 20 % de tu límite de pérdida diaria de US$1.000.",
  faq=[("¿Qué objetivo y qué límites pongo?", "Los de tu evaluación. Cambian según la empresa y el tipo de cuenta (por ejemplo, objetivos de 6 % a 10 % y límites diarios de 2 % a 5 %), y a veces se calculan sobre el saldo del inicio del día o sobre el máximo alcanzado. Revisa las reglas en la página de tu empresa de fondeo."),
       ("¿Cuántos días conviene ponerme?", "Los suficientes para que la meta diaria sea menos de 1 R y una parte pequeña de tu límite diario. Si tu evaluación no tiene plazo, no hay apuro: muchos días con poco riesgo es más seguro que pocos días con mucho riesgo."),
       ("¿Qué es R?", "R es lo que arriesgas en una operación (la distancia a tu stop × tu tamaño). Si arriesgas US$250 y ganas US$500, ganaste 2 R. Pensar en R te ayuda a ver si la meta diaria es realista para tu sistema."),
       ("¿Esto asegura que voy a pasar la evaluación?", "No. Solo ordena los números. El resultado depende de tu sistema y de tu disciplina; el trading tiene riesgo y ningún día de ganancia está garantizado.")]),

 dict(slug="conversor-dolar-a-pesos-chilenos", calc="dolar", grupo="Chile", nombre="Conversor dólar a pesos chilenos",
  h1="Conversor de dólar a pesos chilenos (y de pesos a dólares)",
  corto="Pasa de dólares a pesos chilenos y de pesos a dólares con el valor del día, y mira cuánto te cobra la casa de cambio.",
  desc="Convierte dólares a pesos chilenos y pesos a dólares con el valor del dólar que tú eliges, y calcula cuánto pierdes por la comisión de la casa de cambio.",
  inputs=[num("cant", "Cantidad a convertir", 100), sel("modo", "Convertir", [("usd", "Dólares a pesos chilenos"), ("pesos", "Pesos chilenos a dólares")]),
          num("dolar", "Valor del dólar (pesos por 1 US$)", 950, "CLP"), num("com", "Comisión o diferencia de la casa de cambio (opcional)", 0, "%")],
  intro="Sirve para saber cuánto son en pesos tus ganancias en una cuenta en dólares, una compra en una tienda extranjera o el dinero para un viaje. El valor del dólar cambia cada día, por eso aquí lo escribes tú: pon el del día o el que te ofrece tu banco o casa de cambio. Si te cobran una comisión, agrégala y ves cuánto recibes de verdad.",
  como=["Dólares a pesos: pesos = dólares × valor del dólar.", "Pesos a dólares: dólares = pesos ÷ valor del dólar.",
        "Con comisión o diferencia: lo que recibes = resultado × (1 − comisión %).",
        "Tipo de cambio que te queda en la práctica = lo que recibes comparado con lo que entregaste."],
  ejemplo="Con un dólar a $950, US$100 son $95.000. Si la casa de cambio te cobra o te paga un 2 % menos, recibes $93.100: en la práctica te pagan $931 por dólar y pierdes $1.900. Al revés, $500.000 sin comisión son US$526,32.",
  faq=[("¿Qué valor del dólar pongo?", "Para una idea general, el dólar observado del día que publica el Banco Central de Chile. Para cambiar dinero de verdad, el valor de compra o de venta que te ofrece tu banco o casa de cambio, que casi siempre es peor que el observado. El valor que trae la calculadora es solo un ejemplo: cámbialo."),
       ("¿Por qué el banco me da menos pesos que el dólar observado?", "Porque compra dólares más barato de lo que los vende: esa diferencia es su ganancia. Escríbela como comisión para ver cuánto pierdes en el cambio."),
       ("¿Sirve para compras con tarjeta en el extranjero?", "Sí, como estimación. La tarjeta usa el tipo de cambio de su emisor del día en que se factura la compra y puede sumar comisiones; revisa el valor en tu estado de cuenta."),
       ("¿Sirve para mis ganancias en una cuenta de trading en dólares?", "Sí: escribe el monto en dólares y el valor al que te cambian al retirar. Recuerda que al retirar suele haber comisiones del bróker o del banco.")]),
 dict(slug="calculadora-de-descuentos-precio-final", calc="descuento", grupo="Finanzas", nombre="Descuento y precio final",
  h1="Calculadora de descuentos: precio final y cuánto ahorras",
  corto="Calcula el precio final con uno o dos descuentos (por ejemplo 30 % + 10 % extra con tarjeta), cuánto ahorras y el precio original.",
  desc="Calcula el precio final con uno o dos descuentos, como 30 % + 10 % extra, cuánto ahorras y el descuento total real. También saca el precio antes de la rebaja.",
  inputs=[num("precio", "Precio (el normal, o el que pagaste si buscas el precio original)", 49990, "CLP"),
          num("d1", "Descuento", 30, "%"), num("d2", "Descuento adicional (opcional, ej.: tarjeta o cupón)", 10, "%"),
          num("cant", "Unidades", 1, "", "1"),
          sel("modo", "Qué quieres saber", [("final", "El precio final con descuento"), ("original", "El precio original (antes del descuento)")])],
  intro="En liquidaciones, Cyber y ofertas con tarjeta es fácil enredarse: ¿cuánto queda algo con 30 % más 10 % extra? Escribe el precio y los descuentos y ves al tiro el precio final, cuánto ahorras y el descuento total real. Si ya sabes lo que pagaste, también te dice cuál era el precio antes de la rebaja.",
  como=["Precio con descuento = precio × (1 − descuento %).",
        "Descuento adicional: se aplica sobre el precio ya rebajado, no sobre el precio normal. Precio final = precio × (1 − descuento 1) × (1 − descuento 2).",
        "Descuento total equivalente = 1 − (1 − descuento 1) × (1 − descuento 2). Por eso 30 % + 10 % da 37 %, no 40 %.",
        "Ahorro = precio normal − precio final. Con varias unidades se multiplica por la cantidad.",
        "Precio original = precio pagado ÷ ((1 − descuento 1) × (1 − descuento 2))."],
  ejemplo="Unas zapatillas cuestan $49.990 y tienen 30 % de descuento: quedan en $34.993. Si además pagas con una tarjeta que da 10 % extra, ese 10 % se calcula sobre $34.993, o sea $3.499 menos, y pagas $31.494. Ahorras $18.496, un descuento total de 37 %. Al revés: si pagaste $31.494 con esos dos descuentos, el precio original era $49.990.",
  faq=[("¿Por qué 30 % + 10 % no es 40 %?", "Porque el segundo descuento se calcula sobre el precio que ya bajó con el primero. Pagas el 70 % y luego el 90 % de eso: 0,7 × 0,9 = 0,63, o sea el 63 % del precio. El descuento total es 37 %."),
       ("¿El descuento adicional siempre se aplica después?", "Casi siempre, pero depende de cada tienda: algunas suman los porcentajes o ponen un tope en pesos al descuento con tarjeta. Revisa las condiciones de la promoción o pregunta en caja."),
       ("¿Cómo sé si una oferta es real?", "Compara con el precio que tenía el producto unas semanas antes, en la misma tienda y en otras. Si el precio normal subió justo antes de la oferta, el descuento real es menor que el anunciado."),
       ("¿Los precios incluyen IVA?", "En Chile los precios que se muestran al público ya incluyen el IVA, así que el resultado es lo que pagas. Si compras con factura, tu precio neto es el precio final dividido por 1,19.")]),
 dict(slug="ahorro-para-una-meta", calc="ahorro", grupo="Finanzas", nombre="Ahorro para una meta",
  h1="Ahorro para una meta: cuánto ahorrar al mes para juntar lo que quieres",
  corto="Calcula cuánto ahorrar cada mes (y por semana) para juntar el dinero de un viaje, un pie, un auto o un fondo de emergencia en el plazo que elijas.",
  desc="Calcula cuánto debes ahorrar al mes para juntar tu meta en el plazo que elijas, con lo que ya tienes, la rentabilidad de tu ahorro y la inflación si quieres.",
  inputs=[num("meta", "¿Cuánto quieres juntar? (meta)", 3000000, "CLP"), num("ini", "Lo que ya tienes ahorrado", 200000, "CLP"),
          num("meses", "¿En cuántos meses?", 24, "meses", "1"), num("tasa", "Rentabilidad anual estimada del ahorro", 4, "%"),
          num("inf", "Inflación anual estimada (opcional)", 0, "%")],
  intro="Un viaje, el pie de un departamento, un auto, la matrícula o un fondo de emergencia: cualquier meta se hace más fácil cuando sabes cuánto apartar cada mes. Escribe cuánto quieres juntar, lo que ya tienes y en cuánto tiempo, y la calculadora te dice el aporte mensual, semanal y diario, cuánto pones tú y cuánto aporta la rentabilidad.",
  como=["Tasa mensual = rentabilidad anual ÷ 12.",
        "Lo que ya tienes crece: ahorro inicial × (1 + tasa mensual)^meses.",
        "Aporte mensual = (meta − ahorro inicial crecido) × tasa mensual ÷ ((1 + tasa mensual)^meses − 1). Se supone que depositas al final de cada mes.",
        "Sin rentabilidad (0 %): aporte mensual = (meta − ahorro inicial) ÷ meses.",
        "Con inflación: la meta se ajusta a pesos del futuro = meta × (1 + inflación)^(meses ÷ 12).",
        "Por semana = aporte mensual × 12 ÷ 52. Por día = aporte mensual × 12 ÷ 365."],
  ejemplo="Quieres juntar $3.000.000 en 24 meses y ya tienes $200.000. Con una rentabilidad de 4 % anual necesitas ahorrar $111.590 al mes (unos $25.751 por semana). En total aportas $2.878.155 y la rentabilidad pone $121.845. Si guardaras la plata sin rentabilidad, tendrías que ahorrar $116.667 al mes.",
  faq=[("¿Qué rentabilidad pongo?", "La de donde vas a guardar el dinero: una cuenta de ahorro, un depósito a plazo o un fondo mutuo. Las tasas cambian, así que revisa la tasa vigente en tu banco o en la ficha del fondo. Si no sabes, pon 0 %: así el resultado es seguro y cualquier rentabilidad será un extra."),
       ("¿Para qué sirve la inflación?", "Si tu meta es comprar algo, es probable que en dos años cueste más. Al poner una inflación estimada, la calculadora sube la meta a pesos del futuro. Puedes mirar la inflación de los últimos 12 meses que publica el INE como referencia; no es un valor fijo."),
       ("¿Y si me sale un aporte muy alto?", "Prueba con más meses, empieza con una meta más chica o busca gastos que puedas recortar. Un ahorro pequeño que cumples todos los meses rinde más que uno grande que abandonas."),
       ("¿Sirve para ahorrar en UF o en dólares?", "Sí, siempre que todos los montos estén en la misma moneda. El resultado se muestra con signo $, pero el cálculo es el mismo; la rentabilidad debe ser la de esa moneda.")]),
 dict(slug="inflacion-poder-de-compra", calc="inflacion", grupo="Finanzas", nombre="Inflación y poder de compra",
  h1="Inflación: cuánto valdrá tu dinero y cuánto poder de compra pierdes",
  corto="Calcula cuánto vale tu dinero en el futuro con la inflación, cuánto necesitarás para comprar lo mismo y si tu ahorro le gana a la inflación.",
  desc="Calcula cuánto poder de compra pierde tu dinero con la inflación, cuánto necesitarás en el futuro y si tu ahorro le gana al alza de precios. Gratis y simple.",
  inputs=[num("monto", "Dinero que tienes hoy", 1000000, "CLP"), num("inf", "Inflación anual estimada (IPC)", 4, "%"),
          num("anos", "¿Cuántos años quieres mirar?", 10, "años"), num("tasa", "Rentabilidad anual de tu ahorro (opcional)", 0, "%")],
  intro="Con el tiempo los precios suben y la misma plata alcanza para menos. Escribe un monto, la inflación que esperas y los años, y ves al tiro cuánto valdrá ese dinero en pesos de hoy, cuánto necesitarás para comprar lo mismo y cuántos años tardan los precios en duplicarse. Si pones la rentabilidad de tu ahorro, sabrás si le gana o no a la inflación.",
  como=["Factor de inflación = (1 + inflación anual)^años.",
        "Poder de compra futuro (en pesos de hoy) = dinero de hoy ÷ factor de inflación.",
        "Para comprar lo mismo necesitarás = dinero de hoy × factor de inflación.",
        "Pérdida de poder de compra = 1 − 1 ÷ factor de inflación.",
        "Años para que los precios se dupliquen = ln(2) ÷ ln(1 + inflación anual).",
        "Con rentabilidad: tu ahorro llega a dinero × (1 + rentabilidad)^años. Rentabilidad real anual = (1 + rentabilidad) ÷ (1 + inflación) − 1."],
  ejemplo="Tienes $1.000.000 guardado sin rentabilidad y la inflación promedio es 4 % al año. En 10 años los precios suben 48 %: para comprar lo mismo vas a necesitar $1.480.244, y tu millón solo comprará lo que hoy compran $675.564 (pierde 32,4 % de poder de compra). Si en cambio lo ahorras al 5 % anual, llegas a $1.628.895, que en pesos de hoy son $1.100.423: una rentabilidad real de 0,96 % al año.",
  faq=[("¿Qué inflación pongo?", "La inflación cambia todos los años, así que el valor es una estimación. Como referencia puedes mirar la variación del IPC de los últimos 12 meses que publica el INE y la meta de inflación del Banco Central de Chile. Prueba con varios valores para ver un escenario bueno y uno malo."),
       ("¿Qué es la rentabilidad real?", "Es lo que realmente crece tu dinero después de descontar el alza de los precios. Si tu ahorro gana 5 % y la inflación es 4 %, la rentabilidad real es cerca de 1 %: tienes más pesos y también puedes comprar un poco más."),
       ("¿Por qué una cuenta sin intereses pierde plata?", "Porque los pesos que tienes no cambian, pero las cosas suben de precio. No pierdes pesos, pierdes lo que puedes comprar con ellos. Por eso los ahorros de largo plazo suelen ir a instrumentos que se reajustan o que tienen rentabilidad, siempre revisando su riesgo."),
       ("¿Qué tiene que ver la UF con esto?", "La UF se reajusta cada día según la inflación (IPC) del mes anterior. Un ahorro o una deuda en UF mantiene su poder de compra: por eso muchos créditos, arriendos y depósitos en Chile se expresan en UF.")]),
 dict(slug="boleta-de-honorarios-chile", calc="honorarios", grupo="Chile", nombre="Boleta de honorarios Chile",
  h1="Calculadora de boleta de honorarios en Chile: bruto, retención y líquido",
  corto="Calcula cuánto te retienen y cuánto recibes por tu boleta de honorarios, o qué bruto debes cobrar para que te llegue el líquido que quieres.",
  desc="Calcula tu boleta de honorarios en Chile: cuánto te retienen, cuánto recibes líquido o qué monto bruto cobrar para llegar al líquido que quieres. Es gratis.",
  inputs=[sel("modo", "¿Qué quieres calcular?", [("bruto", "Tengo el bruto → cuánto recibo"), ("liquido", "Quiero un líquido → cuánto cobro")]),
          num("monto", "Monto (bruto o líquido, según lo que elegiste)", 500000, "CLP"), num("tasa", "Retención vigente (2026: 15,25 · 2027: 16)", 15.25, "%"),
          num("num", "¿Cuántas boletas iguales harás?", 12, "boletas", "1")],
  intro="Cuando haces una boleta de honorarios no te llega todo lo que cobras: una parte queda retenida y va al SII. Escribe el monto y ves al tiro cuánto te retienen y cuánto recibes. Y si ya acordaste un líquido con tu cliente, cambia la primera opción y sabrás qué bruto tienes que poner en la boleta para que no te falte plata.",
  como=["Retención = total honorarios (bruto) × % de retención.",
        "Líquido = bruto − retención.",
        "Para llegar a un líquido: bruto = líquido ÷ (1 − % de retención).",
        "Retención según el año en que se emite la boleta (alza gradual de la Ley 21.133): 15,25 % en 2026, 16 % en 2027 y 17 % desde 2028.",
        "Todo se redondea al peso. Confirma siempre el porcentaje vigente en sii.cl antes de emitir."],
  ejemplo="Haces una boleta por $500.000 brutos con la retención de 2026 (15,25 %): te retienen $76.250 y recibes $423.750. Con 12 boletas iguales recibes $5.085.000 y quedan retenidos $915.000. Si en cambio quieres que te lleguen $500.000 líquidos, la boleta debe ser por $589.971: te retienen $89.971. Esa misma boleta de $500.000 brutos emitida en 2027, con 16 %, deja $420.000 líquidos.",
  faq=[("¿Por qué no basta con sumarle el 15,25 % al líquido?", "Porque la retención se calcula sobre el bruto, que es un número más grande. Si a $500.000 le sumas 15,25 % haces una boleta por $576.250 y, después de la retención, te llegan solo $488.372. Hay que dividir por (1 − 0,1525), que da $589.971."),
       ("¿Quién paga la retención, yo o mi cliente?", "Si tu cliente es una empresa u otro contribuyente obligado a retener, descuenta la retención y la paga al SII por ti. Si le haces la boleta a una persona que no está obligada a retener, recibes el total y te toca a ti pagar ese porcentaje como pago provisional (PPM). Al emitir la boleta en sii.cl eliges cuál de los dos casos es."),
       ("¿La plata retenida se pierde?", "No. Queda a tu nombre y se usa en la declaración de renta de abril: ahí se cubren tus cotizaciones previsionales, si te corresponde pagarlas, y tu impuesto. Si sobra, te la devuelven; si falta, pagas la diferencia. Quién está obligado a cotizar depende de tus honorarios del año, de tu edad y de otras condiciones: revisa tu caso en sii.cl."),
       ("¿Qué porcentaje uso si trabajo en diciembre y hago la boleta en enero?", "Manda la fecha de emisión de la boleta. Un trabajo de diciembre de 2026 con boleta emitida en enero de 2027 lleva la retención de 2027. Si acordaste un líquido, recalcula el bruto con el porcentaje nuevo.")]),
 dict(slug="credito-hipotecario-uf-dividendo", calc="hipotecario", grupo="Chile", nombre="Crédito hipotecario en UF: dividendo",
  h1="Simulador de crédito hipotecario en UF: calcula tu dividendo",
  corto="Calcula el dividendo mensual de tu crédito hipotecario en UF y en pesos, el pie que necesitas, los intereses y el ingreso recomendado.",
  desc="Simula tu crédito hipotecario en UF: calcula el dividendo mensual en pesos, el pie, los intereses totales y el ingreso recomendado para comprar casa en Chile.",
  inputs=[num("precio", "Precio de la vivienda", 3000, "UF"), num("pie", "Pie (lo que pagas tú)", 20, "%"),
          num("tasa", "Tasa de interés anual", 4.1, "%"), num("anos", "Plazo", 25, "años"),
          num("seg", "Seguros al mes (pon los de tu cotización)", 0.5, "UF"), num("uf", "Valor de la UF del día", 41606, "CLP")],
  intro="Antes de enamorarte de una casa o un departamento, conviene saber cuánto pagarías todos los meses. Escribe el precio en UF, el pie, la tasa y el plazo, y ves al tiro el dividendo en pesos y en UF, cuánta plata necesitas para el pie, cuánto se va en intereses y qué ingreso se recomienda para pagarlo con holgura.",
  como=["Monto del crédito = precio × (1 − % de pie).",
        "Tasa mensual (i) = tasa anual ÷ 12. Meses = años × 12.",
        "Cuota sin seguros = monto × i ÷ (1 − (1 + i)^−meses), todo en UF.",
        "Dividendo = cuota + seguros. En pesos: dividendo en UF × valor de la UF del día.",
        "Ingreso líquido de referencia = dividendo ÷ 25 %.",
        "La tasa inicial (4,1 %) es el promedio de los créditos para vivienda que informó el Banco Central para noviembre de 2026 y la UF es la del 22 de diciembre de 2026, aproximada. Cámbialas por las de tu cotización y la del día (sii.cl). Los seguros (0,5 UF) son solo un ejemplo."],
  ejemplo="Un departamento de 3.000 UF con 20 % de pie, a 25 años y con una tasa de 4,1 % anual. Pones 600 UF de pie ($24.963.600 con la UF a $41.606) y pides 2.400 UF. La cuota es de 12,8 UF y, con 0,5 UF de seguros, el dividendo queda en 13,3 UF: $553.400 al mes. En los 25 años pagas 1.440,29 UF de intereses. Para que el dividendo sea el 25 % del ingreso, se necesitan $2.213.602 líquidos al mes. A 20 años el dividendo sube a $631.176, pero los intereses bajan a 1.120,87 UF.",
  faq=[("¿Por qué el dividendo en pesos sube todos los meses?", "Porque el crédito está en UF y la UF se reajusta con la inflación. Con una tasa fija, pagas siempre la misma cantidad de UF, pero cada UF vale más pesos. Si tu sueldo no se reajusta igual, el dividendo te va a pesar un poco más cada año: déjate un margen."),
       ("¿Qué ingreso necesito?", "La CMF explica que varias instituciones recomiendan que el dividendo no pase del 25 % del ingreso. Es una referencia, no una ley: cada banco mira además tus otras deudas, tu antigüedad laboral y tu historial, y puede pedir más o menos."),
       ("¿Qué seguros tiene un crédito hipotecario?", "Los obligatorios son el de desgravamen, que paga la deuda si la persona asegurada fallece, y el de incendio. También es común agregar sismo. Su precio cambia según tu edad, la propiedad y la compañía, así que usa el valor de tu cotización."),
       ("¿Por qué el banco me da otro número?", "Puede usar otra forma de pasar la tasa anual a mensual, otros seguros o una tasa distinta para tu perfil. Además hay gastos iniciales que aquí no se suman: tasación, estudio de títulos, notaría, impuesto de timbres e inscripción en el Conservador. Para comparar entre bancos mira la CAE, que junta todos los costos.")]),
 dict(slug="rentabilidad-anualizada-cagr", calc="cagr", grupo="Finanzas", nombre="Rentabilidad anualizada (CAGR)",
  h1="Calculadora de rentabilidad anualizada (CAGR)",
  corto="Pasa la ganancia total de una inversión a un porcentaje por año, para comparar inversiones de distinto plazo y ver si le ganaste a la inflación.",
  desc="Calcula gratis la rentabilidad anualizada (CAGR) de una inversión con su valor inicial, valor final y plazo. Compara alternativas y descuenta la inflación.",
  inputs=[num("ini", "Valor inicial", 2000000), num("fin", "Valor final", 3100000), num("plazo", "Tiempo que pasó", 5),
          sel("uni", "Medido en", [("anos", "Años"), ("meses", "Meses"), ("dias", "Días")]),
          num("inf", "Inflación anual del período (opcional)", 4, "%"), sel("mon", "Moneda", [("CLP", "Pesos chilenos"), ("USD", "Dólares")])],
  intro="«Gané un 55 %» suena bien, pero ¿en cuánto tiempo? No es lo mismo lograrlo en 2 años que en 10. La rentabilidad anualizada, o CAGR por su sigla en inglés, convierte el resultado total en un porcentaje por año. Así puedes comparar un depósito a plazo, un fondo, una propiedad o un negocio con la misma vara.",
  como=["Años = tiempo que pasó (meses ÷ 12 o días ÷ 365).",
        "Rentabilidad total = valor final ÷ valor inicial − 1.",
        "CAGR = (valor final ÷ valor inicial)^(1 ÷ años) − 1.",
        "Rentabilidad real = (1 + CAGR) ÷ (1 + inflación) − 1.",
        "Años para duplicar = ln(2) ÷ ln(1 + CAGR), si se mantuviera el mismo ritmo.",
        "La inflación inicial (4 %) es solo un ejemplo, no un dato oficial: cámbiala por el promedio anual de tu período, que puedes revisar con el IPC del INE (ine.gob.cl). Si no la quieres usar, pon 0."],
  ejemplo="Invertiste $2.000.000 y después de 5 años tienes $3.100.000. Ganaste $1.100.000, un 55 % en total. La rentabilidad anualizada es 9,16 %, que equivale a 0,73 % cada mes. Si la inflación promedio fue de 4 % al año, tu ganancia real fue de 4,96 % anual. Ahora compara: si esos mismos $3.100.000 hubieran tardado 8 años en juntarse, la rentabilidad anualizada sería de solo 5,63 %, aunque el total siga siendo 55 %.",
  faq=[("¿Por qué no basta con dividir la ganancia por los años?", "Porque cada año se gana también sobre lo ganado antes. Un 55 % en 5 años dividido por 5 da 11 %, pero si de verdad ganaras 11 % cada año terminarías con 68,5 % y no con 55 %. El CAGR sí llega justo al valor final."),
       ("¿Sirve si fui agregando o sacando plata?", "No directamente. Esta fórmula supone una sola inversión al principio y ningún movimiento después. Si hiciste aportes, parte del valor final es plata tuya y el resultado saldría inflado. En ese caso se usa la tasa interna de retorno (TIR), que considera la fecha de cada movimiento."),
       ("¿Tengo que descontar comisiones e impuestos?", "Sí, si quieres ver lo que de verdad ganaste. En valor final pon lo que recibirías en tu cuenta después de comisiones e impuestos, y en valor inicial todo lo que pagaste para entrar."),
       ("¿Un buen CAGR pasado asegura el futuro?", "No. Resume lo que ya ocurrió y además esconde los altibajos: dos inversiones con el mismo CAGR pueden haber tenido caídas muy distintas en el camino. Úsalo para comparar, no para predecir.")]),
 dict(slug="margen-y-apalancamiento-futuros", calc="margen", grupo="Trading", nombre="Margen y apalancamiento en futuros",
  h1="Calculadora de margen y apalancamiento en futuros",
  corto="Cuánto margen te retienen, cuánto dinero controlas de verdad y qué le pasa a tu cuenta si el precio se mueve en contra.",
  desc="Calcula el margen y el apalancamiento real de tus contratos de futuros (MGC, GC, MES, MNQ, CL): valor nominal, margen libre y pérdida si el precio va en contra.",
  inputs=[sel("vpt", "Contrato", CONTRATOS), num("precio", "Precio actual", 4200), num("cts", "Contratos", 2, "", "1"),
          num("margen", "Margen por contrato (pregunta a tu bróker)", 2100, "USD"), num("cap", "Capital de la cuenta", 10000, "USD")],
  intro="En futuros no pagas el valor completo del contrato: dejas una garantía, llamada margen, y con ella mueves una cantidad mucho mayor. Eso es el apalancamiento, y agranda por igual las ganancias y las pérdidas. Esta calculadora te muestra cuánto dinero controlas de verdad, cuántas veces tu capital representa y cuánto espacio te queda antes de tener problemas de margen.",
  como=["Valor nominal = precio × valor del punto × contratos.",
        "Margen retenido = margen por contrato × contratos.",
        "Apalancamiento real = valor nominal ÷ capital de la cuenta.",
        "Margen libre = capital − margen retenido.",
        "Movimiento que agota el margen libre = margen libre ÷ (valor del punto × contratos).",
        "Pérdida por movimiento = valor nominal × % en contra ÷ capital.",
        "El precio (4.200) y el margen (US$2.100) son solo ejemplos, no datos oficiales. La bolsa y tu bróker cambian los márgenes varias veces al año, y más cuando hay volatilidad: revisa el valor vigente en tu plataforma o en cmegroup.com."],
  ejemplo="Tienes US$10.000 y quieres operar 2 contratos MGC con el oro en 4.200. Controlas 4.200 × US$10 × 2 = US$84.000 en oro, o sea 8,4 veces tu capital. Si el margen es de US$2.100 por contrato, te retienen US$4.200 (42 % de la cuenta) y quedan libres US$5.800. Como cada punto te mueve US$20, ese margen libre se agota con 290 puntos en contra, un 6,9 % de caída del oro. Y con apenas 1 % en contra (42 puntos) ya pierdes US$840, el 8,4 % de tu cuenta.",
  faq=[("¿Cuál es la diferencia entre margen intradía y margen nocturno?", "El intradía (day margin) lo fija tu bróker y suele ser mucho más bajo, pero solo vale mientras cierres dentro del horario que él indica. Si mantienes la posición de un día para otro necesitas el margen completo que exige la bolsa. Pon en la calculadora el que corresponda a tu forma de operar."),
       ("¿Qué es el margen de mantención y la llamada de margen?", "Es el mínimo que debe quedar en tu cuenta para seguir con la posición abierta. Si bajas de ahí, el bróker te pide depositar más o cierra la posición por ti, a veces sin avisar. Aquí el margen libre se calcula con el margen que escribes, así que si pones el inicial tendrás una estimación prudente."),
       ("¿Cuántos contratos debería operar?", "No los que permite el margen, sino los que permite tu riesgo. Define tu stop y qué porcentaje de la cuenta aceptas perder, y usa la calculadora de tamaño de posición en futuros. Casi siempre da menos contratos que el máximo por margen."),
       ("¿Puedo perder más que el margen?", "Sí. El margen es una garantía, no un tope de pérdida. Si el precio salta con fuerza, por ejemplo en la apertura o con una noticia, el stop puede ejecutarse peor de lo previsto e incluso podrías quedar debiendo dinero al bróker.")]),
 dict(slug="precio-promedio-de-entrada", calc="promedio", grupo="Trading", nombre="Precio promedio de entrada",
  h1="Calculadora de precio promedio de entrada",
  corto="Junta hasta 3 entradas: tu precio promedio, cuánto pierdes si toca el stop y cómo crece el riesgo con cada entrada.",
  desc="Calcula gratis el precio promedio de varias entradas en futuros, acciones o cripto, la pérdida si toca el stop y cómo crece tu riesgo con cada compra o venta.",
  inputs=[sel("dir", "Dirección", [("compra", "Compra (largo)"), ("venta", "Venta (corto)")]), sel("vpt", "Instrumento", CONTRATOS + [("1", "Acciones o cripto (por unidad)")]),
          num("p1", "Entrada 1: precio", 4200), num("c1", "Entrada 1: cantidad", 1), num("p2", "Entrada 2: precio", 4190), num("c2", "Entrada 2: cantidad (0 = no usar)", 1),
          num("p3", "Entrada 3: precio", 4180), num("c3", "Entrada 3: cantidad (0 = no usar)", 2),
          num("stp", "Stop para toda la posición", 4170), num("tp", "Objetivo (0 = sin objetivo)", 4220), num("cap", "Capital de la cuenta (opcional)", 50000, "USD")],
  intro="Cuando entras por partes, tu precio real ya no es el de la primera entrada, sino un promedio que depende de cuánto pusiste en cada una. Esta calculadora junta hasta tres entradas y te muestra lo que muchos olvidan mirar: cuánto pierdes en total si el precio llega al stop, y cómo ese monto crece cada vez que agregas.",
  como=["Precio promedio = suma de (precio × cantidad) ÷ cantidad total.",
        "Valor por punto = cantidad total × valor del punto del instrumento (US$1 por unidad en acciones o cripto cotizadas en dólares).",
        "Resultado en el stop = (stop − promedio) × valor por punto. En una venta se invierte el signo.",
        "Resultado en el objetivo = (objetivo − promedio) × valor por punto, también invertido en una venta.",
        "Riesgo-beneficio = ganancia en el objetivo ÷ pérdida en el stop.",
        "Los precios que vienen puestos son solo un ejemplo. No se incluyen comisiones ni deslizamiento."],
  ejemplo="Compras MGC (US$10 por punto) en tres partes: 1 contrato en 4.200, 1 en 4.190 y 2 en 4.180. El promedio es (4.200 + 4.190 + 2 × 4.180) ÷ 4 = 4.187,5. Con el stop en 4.170 quedan 17,5 puntos, y como cada punto mueve US$40, la pérdida sería de US$700: el 1,4 % de una cuenta de US$50.000. Si hubieras hecho solo la primera entrada, el mismo stop costaba US$300. Si el precio llega a 4.220 ganas US$1.300, un riesgo-beneficio de 1 : 1,86.",
  faq=[("¿Es malo promediar a la baja?", "Depende de si estaba en el plan. Entrar por partes en una zona, con cantidades y stop decididos antes, es una forma ordenada de operar. Agregar contratos solo porque vas perdiendo, corriendo el stop para «aguantar», hace crecer la pérdida justo cuando el mercado te está diciendo que no."),
       ("¿Cómo reparto mi riesgo entre varias entradas?", "Fija primero cuánto aceptas perder en la idea completa, por ejemplo 1 % de la cuenta. Después prueba cantidades aquí, con todas las entradas y el stop puestos, hasta que la pérdida total no pase de ese monto. Si se llenan solo algunas entradas, arriesgarás menos."),
       ("¿Qué hago si tengo más de 3 entradas?", "Calcula las tres primeras y anota el promedio y la cantidad total. Luego pon ese promedio y esa cantidad como entrada 1, y usa las otras dos casillas para las entradas que faltan. El promedio final es el mismo; las barras partirán desde el grupo ya sumado."),
       ("¿El promedio es mi punto de equilibrio?", "Casi. Si cierras todo en el precio promedio quedas en cero antes de comisiones. Para no perder de verdad, el precio tiene que avanzar un poco más, lo suficiente para pagar las comisiones de todos los contratos.")]),
 dict(slug="punto-de-equilibrio-negocio", calc="equilibrio", grupo="Finanzas", nombre="Punto de equilibrio de un negocio",
  h1="Calculadora de punto de equilibrio de un negocio",
  corto="Cuántas ventas necesitas al mes para no perder, cuántas por día y cuánto te queda de cada venta después del IVA.",
  desc="Calcula gratis el punto de equilibrio de tu negocio en Chile: cuántas ventas necesitas al mes y por día para no perder, con IVA, comisión y ganancia deseada.",
  inputs=[num("fijos", "Gastos fijos del mes", 900000, "$"), num("pv", "Precio que paga el cliente", 5000, "$"),
          num("cv", "Costo de cada venta (sin IVA)", 1800, "$"), num("iva", "IVA incluido en el precio (0 = no cobras IVA)", 19, "%"),
          num("com", "Comisión por venta: tarjeta o app", 3, "%"), num("dias", "Días que abres al mes", 24, "días"),
          num("act", "Ventas que haces hoy al mes (opcional)", 450), num("meta", "Ganancia que quieres al mes (opcional)", 500000, "$")],
  intro="Un negocio puede vender harto y aun así perder plata. El punto de equilibrio es la cantidad de ventas con la que justo pagas todos tus gastos: bajo ese número pones de tu bolsillo, sobre él empiezas a ganar. Aquí lo calculas al mes y por día, descontando el IVA y la comisión de la tarjeta, que muchos olvidan.",
  como=["Precio sin IVA = precio ÷ (1 + IVA).",
        "Lo que te queda por venta = precio sin IVA − comisión − costo de cada venta. La comisión se calcula sobre el precio completo que paga el cliente.",
        "Punto de equilibrio = gastos fijos ÷ lo que te queda por venta, redondeado hacia arriba.",
        "Para una ganancia = (gastos fijos + ganancia deseada) ÷ lo que te queda por venta.",
        "Precio mínimo = precio con el que quedas en cero si sigues vendiendo la misma cantidad que hoy.",
        "No incluye impuesto a la renta, PPM ni cuotas de créditos. Si pagas una cuota todos los meses, súmala a los gastos fijos.",
        "El IVA y la comisión son editables: revisa la tasa vigente en sii.cl y la comisión en tu contrato. El 3 % es solo un ejemplo."],
  ejemplo="Un local paga $900.000 al mes en gastos fijos y vende colaciones a $5.000 con IVA. Cada una cuesta $1.800 en ingredientes y envase, y la comisión es de 3 %. De los $5.000 se van $798 de IVA, $150 de comisión y $1.800 de costo: quedan $2.252. El punto de equilibrio es 400 ventas al mes, unas 17 por día en 24 días. Hoy vende 450, así que le quedan $113.256 y sus ventas podrían bajar 11,1 % antes de perder. Para que le queden $500.000 necesita 622 ventas.",
  faq=[("¿Qué es gasto fijo y qué es costo de cada venta?", "Es fijo lo que pagas aunque no entre nadie: arriendo, sueldos, internet, contador, patente. Es costo de cada venta lo que solo gastas cuando vendes: ingredientes, mercadería, envase, despacho. Si una cuenta tiene de las dos cosas, como la luz, pon en fijos lo que pagas en un mes flojo."),
       ("¿Tengo que incluir mi propio sueldo?", "Sí, conviene. Si no te pones un sueldo en los gastos fijos, el punto de equilibrio te dirá que el negocio funciona cuando en realidad estás trabajando gratis. Suma lo que tendrías que pagarle a otra persona por hacer tu trabajo."),
       ("¿Qué hago si vendo muchos productos distintos?", "Usa promedios. Divide lo que cobraste en el mes por la cantidad de ventas y tendrás tu venta promedio. Haz lo mismo con el costo de la mercadería. Si tus productos dejan márgenes muy distintos, calcula cada grupo por separado."),
       ("¿Pongo los costos con IVA o sin IVA?", "Si cobras IVA y compras con factura, ponlos sin IVA, porque ese IVA normalmente lo descuentas en tu declaración mensual. Si no cobras IVA, o compras con boleta, pon lo que pagaste en total, porque no lo recuperas. Ante la duda, pregúntale a tu contador.")]),
 dict(slug="regla-del-4-vivir-de-inversiones", calc="regla4", grupo="Finanzas", nombre="Regla del 4 %: vivir de inversiones",
  h1="Regla del 4 %: ¿cuánto necesito para vivir de mis inversiones?",
  corto="Cuánto capital necesitas para pagar tus gastos con inversiones, cuánto llevas y en cuántos años podrías llegar.",
  desc="Calcula gratis con la regla del 4 % cuánto capital necesitas para vivir de tus inversiones, cuánto te falta y en cuántos años llegarías ahorrando cada mes.",
  inputs=[num("gasto", "Gasto mensual que quieres cubrir", 900000, "CLP"), num("otros", "Otros ingresos al mes (pensión, arriendo)", 200000, "CLP"),
          num("ret", "Retiro anual (la regla clásica es 4)", 4, "%"), num("ini", "Lo que ya tienes invertido", 15000000, "CLP"),
          num("ap", "Lo que puedes invertir cada mes", 300000, "CLP"), num("rent", "Rentabilidad anual sobre la inflación (supuesto)", 4, "%")],
  intro="¿Cuánta plata hay que juntar para que las inversiones paguen tus cuentas? La regla del 4 % da una primera idea: si el primer año sacas el 4 % de tu capital, necesitas unas 25 veces tu gasto anual. Escribe tu gasto, lo que ya tienes y lo que inviertes al mes para ver qué tan lejos estás. Es una referencia para planificar, no una promesa.",
  como=["Lo que deben pagar tus inversiones = gasto mensual − otros ingresos.",
        "Capital necesario = ese monto × 12 ÷ retiro anual. Con 4 % es lo mismo que multiplicar el gasto anual por 25.",
        "Tiempo para llegar: cada mes tu inversión crece con la rentabilidad y se suma tu aporte, hasta alcanzar el capital necesario.",
        "Tasa mensual = (1 + rentabilidad anual)^(1 ÷ 12) − 1.",
        "Todo está en pesos de hoy. Por eso la rentabilidad va sin la inflación, y se supone que subes tu aporte cada año junto con los precios.",
        "No descuenta impuestos ni comisiones. La rentabilidad de 4 % es solo un supuesto: puede ser menor o negativa, así que prueba también con 2 % y 0 %."],
  ejemplo="Gastas $900.000 al mes y recibes $200.000 de un arriendo: tus inversiones deben pagar $700.000 al mes, o $8.400.000 al año. Con un retiro de 4 % necesitas $210.000.000; con 3 %, más prudente, serían $280.000.000. Ya tienes $15.000.000, un 7,1 % de la meta. Si inviertes $300.000 al mes y supones 4 % anual sobre la inflación, llegarías en 26 años y 7 meses. Bajar tu gasto en $10.000 al mes reduce la meta en $3.000.000.",
  faq=[("¿De dónde sale el 4 %?", "De estudios hechos con datos históricos de acciones y bonos de Estados Unidos. Mostraron que sacar cerca de 4 % el primer año, y después ese mismo monto ajustado por inflación, casi siempre alcanzó para 30 años. Es el resultado de un país y una época, no una ley."),
       ("¿Sirve la regla del 4 % en Chile?", "Como primera estimación, sí; como garantía, no. Al repetir el cálculo con otros países, muchas veces el retiro que aguantó fue menor. Además influyen los impuestos, las comisiones, el dólar y dónde inviertes. Para ser más prudente, prueba con 3 % o 3,5 %."),
       ("¿Qué pasa si quiero dejar de trabajar muy joven?", "La regla se pensó para unos 30 años. Si tu dinero debe durar 40 o 50, conviene usar un retiro más bajo y poder gastar menos en los años malos. Perder mucho justo al comienzo, mientras además estás sacando plata, es lo que más daña el plan."),
       ("¿Puedo contar mi AFP o mi casa?", "Tu pensión futura va en «otros ingresos», pero solo desde que la empieces a recibir. La casa donde vives no paga tus cuentas, así que no la sumes al capital; sí te ayuda a gastar menos porque no pagas arriendo.")]),
 dict(slug="dias-entre-fechas", calc="dias", grupo="Chile", nombre="Días entre fechas", h1="Calculadora de días entre fechas",
  corto="Días corridos y hábiles entre dos fechas, y qué fecha cae al sumar días.",
  desc="Calcula gratis cuántos días hay entre dos fechas: días corridos, hábiles, semanas y meses. También suma días a una fecha para saber cuándo vence un plazo.",
  inputs=[fecha("desde", "Primera fecha", "2027-04-01"), fecha("hasta", "Segunda fecha", "2027-05-31"),
          sel("contar", "¿Contar también el primer día?", [("no", "No (lo usual en plazos)"), ("si", "Sí, contar los dos")]),
          sel("hab", "Días hábiles", [("lv", "Lunes a viernes"), ("ls", "Lunes a sábado")]),
          num("fer", "Feriados que caen en día hábil", 1, "", "1"), num("sumar", "Sumar días a la primera fecha", 30, "días", "1")],
  intro="Cuánto falta para una entrega, cuántos días duró un trabajo o cuándo vence un plazo: contar en el calendario con el dedo es lento y es fácil equivocarse por uno. Elige dos fechas y verás los días corridos, los hábiles, las semanas y los meses. También puedes sumar días para saber en qué fecha caes.",
  como=["Días corridos = segunda fecha − primera fecha. El primer día no se cuenta; si eliges contar los dos, se suma 1.",
        "Días hábiles = días de lunes a viernes (o de lunes a sábado) − feriados que caen en esos días.",
        "Años, meses y días: se avanza mes a mes desde la primera fecha y lo que sobra son los días. Si el mes no tiene ese día (por ejemplo, 31), se usa el último del mes.",
        "Sumar días = primera fecha + esa cantidad de días corridos. Con un número negativo, retrocede.",
        "Los años bisiestos están considerados. Los feriados los escribes tú, porque algunos cambian de fecha cada año: revísalos en un calendario oficial de feriados de Chile."],
  ejemplo="Entre el jueves 1 de abril y el lunes 31 de mayo de 2027 hay 60 días corridos: 8 semanas y 4 días, o 1 mes y 30 días. De esos 60 días, 42 caen de lunes a viernes. El 21 de mayo es feriado y cae viernes, así que quedan 41 días hábiles (el 1 de mayo cae sábado y no hay que restarlo). Si un plazo dura 30 días corridos desde el 1 de abril, vence el sábado 1 de mayo de 2027. Contando también el primer día serían 61 días corridos.",
  faq=[("¿Qué diferencia hay entre días corridos y días hábiles?", "Los corridos son todos los del calendario, con fines de semana y feriados. Los hábiles dejan fuera los domingos, los feriados y, en muchos casos, los sábados."),
       ("¿El sábado es día hábil en Chile?", "Depende del trámite. En los plazos de los servicios públicos y en las vacaciones se cuenta de lunes a viernes. En varios plazos judiciales el sábado sí cuenta. Por eso puedes elegir: si se trata de un plazo legal, confirma la regla con la institución o con un abogado."),
       ("¿Se cuenta el primer día?", "En los plazos lo habitual es empezar al día siguiente, y así viene la calculadora. Si quieres saber cuántos días duró algo, como un viaje o un arriendo por día, normalmente se cuentan el primero y el último: elige «Sí, contar los dos»."),
       ("¿Por qué no descuenta los feriados sola?", "Porque algunos se mueven de fecha, otros son regionales y a veces se agregan nuevos por ley. Es más seguro que revises el calendario oficial del año y escribas cuántos caen en día hábil dentro de tu período.")]),
 dict(slug="calculadora-edad-exacta", calc="edad", grupo="Chile", nombre="Edad exacta", h1="Calculadora de edad exacta",
  corto="Tu edad en años, meses y días, hoy o en la fecha que elijas, y cuánto falta para el cumpleaños.",
  desc="Calcula gratis tu edad exacta en años, meses y días, hoy o en otra fecha. Mira qué día naciste, tu próximo cumpleaños y la edad al 31 de marzo para el colegio.",
  inputs=[fecha("nac", "Fecha de nacimiento", "2020-08-14"), sel("modo", "¿Qué edad quieres saber?", [("fecha", "En la fecha que elijo abajo"), ("hoy", "Hoy")]),
          fecha("al", "Edad en esta fecha", "2027-03-31"), num("meta", "¿Cuándo cumple esta edad?", 18, "años", "1")],
  intro="Hay trámites donde no basta con restar los años: un colegio pide la edad al 31 de marzo, un formulario la pide en meses o necesitas saber qué día exacto alguien cumple 18. Escribe la fecha de nacimiento y elige si quieres la edad de hoy o la de otra fecha.",
  como=["Años cumplidos = cumpleaños que ya pasaron hasta la fecha elegida. Si el de ese año todavía no llega, no se cuenta.",
        "Edad exacta: desde el último cumpleaños se cuentan los meses completos y lo que sobra son los días.",
        "Días de vida = fecha elegida − fecha de nacimiento. El día en que nació es el día 0.",
        "Los años bisiestos están considerados. Para quien nació un 29 de febrero, en los años normales se usa el 28 de febrero.",
        "Con «Hoy» se usa la fecha de tu celular o computador, y el campo de fecha de abajo no se toma en cuenta."],
  ejemplo="Una niña nació el viernes 14 de agosto de 2020 y sus papás quieren saber su edad al 31 de marzo de 2027. Tendrá 6 años cumplidos: 6 años, 7 meses y 17 días, o 2.420 días de vida. Es la edad de referencia para entrar a 1º básico. Su próximo cumpleaños, el 7, será el sábado 14 de agosto de 2027, 136 días después. Y cumplirá 18 años el sábado 14 de agosto de 2038.",
  faq=[("¿Qué edad se necesita para entrar al colegio en Chile?", "La referencia general es tener cumplidos al 31 de marzo del año escolar 4 años para prekínder, 5 para kínder y 6 para 1º básico. Puede haber excepciones y las reglas pueden cambiar: confírmalo con el establecimiento o en el sitio del Ministerio de Educación."),
       ("¿Por qué restar los años a veces da mal?", "Porque falta mirar si el cumpleaños ya pasó. Quien nació en agosto de 2020 no tiene 7 años durante todo 2027: hasta el 13 de agosto todavía tiene 6."),
       ("¿Qué pasa si nací un 29 de febrero?", "En los años que no son bisiestos esta calculadora cuenta el cumpleaños el 28 de febrero. Hay quienes lo celebran el 1 de marzo; si es para un trámite, pregunta qué fecha usan."),
       ("¿Para qué sirve la edad en meses?", "Las salas cuna y jardines suelen ordenar los niveles por meses, y muchas tallas de ropa de guagua también. La calculadora muestra los meses completos.")]),
 dict(slug="propina-y-dividir-la-cuenta", calc="propina", grupo="Finanzas", nombre="Propina y dividir la cuenta",
  h1="Calculadora de propina y para dividir la cuenta",
  corto="Suma la propina, divide la cuenta entre todos y mira cuánto pagar si solo quieres poner lo tuyo.",
  desc="Calcula gratis la propina del 10 % o la que elijas, divide la cuenta entre todos, redondea la parte de cada uno y mira cuánto pagar si pones solo lo tuyo.",
  inputs=[num("cuenta", "Total de la cuenta", 48600, "CLP"), sel("modo", "Ese total...", [("sin", "No incluye la propina"), ("con", "Ya incluye la propina")]),
          num("prop", "Propina", 10, "%"), num("pers", "Personas que pagan", 4, "", "1"),
          sel("red", "Redondear la parte de cada uno", [("1", "Sin redondear"), ("100", "Subir a los $100"), ("500", "Subir a los $500"), ("1000", "Subir a los $1.000")], "100"),
          num("mio", "Lo que pediste tú, sin propina (opcional)", 9900, "CLP")],
  intro="Llega la cuenta, alguien saca el celular y empieza la discusión. Escribe el total, la propina y cuántos son: ves al tiro cuánto pone cada uno. Y si tú pediste solo una ensalada, anota lo tuyo y mira cuánto te corresponde con propina incluida.",
  como=["Propina = consumo × % de propina. Total = consumo + propina.",
        "Si el total ya trae la propina: consumo = total ÷ (1 + % de propina). La propina es la diferencia.",
        "Cada persona = total ÷ personas, redondeado hacia arriba para que la plata alcance.",
        "Si pagas solo lo tuyo = lo que pediste + su parte de propina. Lo que falta se divide entre los demás."],
  ejemplo="Cuatro amigos comen por $48.600 y dejan 10 % de propina, o sea $4.860. El total es $53.460: a cada uno le tocan $13.365, que redondeado a los $100 son $13.400. Juntan $53.600 y sobran $140. Si uno pidió solo $9.900 y quiere pagar lo suyo, con propina son $10.890, que redondeado queda en $10.900; cada uno de los otros tres pone $14.200.",
  faq=[("¿Es obligatorio dejar propina en Chile?", "No. Los restaurantes, bares y locales parecidos con garzones deben sugerir en la cuenta una propina de al menos 10 % del consumo, pero pagarla es decisión del cliente. Puedes dejar otro monto o no dejar. Si quieres revisar la norma, está en el artículo 64 del Código del Trabajo."),
       ("¿Cómo sé si la cuenta ya trae la propina?", "Busca una línea que diga «propina sugerida» o dos totales: uno sin propina y otro con ella. Si escribes el total más alto, elige «Ya incluye la propina» para no pagarla dos veces."),
       ("¿Puedo pagar la propina con tarjeta?", "Si el local acepta pagos electrónicos, también debe permitir que la propina se pague por ese medio. Fíjate en el monto que aparece en la máquina antes de poner tu clave."),
       ("¿Por qué en efectivo me cobran unos pesos distintos?", "Porque al pagar en efectivo el total se ajusta a la decena: si termina de 1 a 5 baja y si termina de 6 a 9 sube. Por ejemplo, $53.465 se paga $53.460. Con tarjeta o transferencia se paga el monto exacto.")]),
 dict(slug="costo-trabajador-empleador-chile", calc="costoempleador", grupo="Chile", nombre="Costo de un trabajador para el empleador",
  h1="Calculadora del costo de un trabajador para el empleador en Chile",
  corto="Cuánto pagas de verdad al mes por contratar: sueldo, gratificación, colación y las cotizaciones del empleador.",
  desc="Calcula gratis cuánto cuesta contratar a un trabajador en Chile: sueldo base, gratificación, colación, movilización y las cotizaciones que paga el empleador.",
  inputs=[num("base", "Sueldo base mensual", 700000, "CLP"),
          sel("grat", "Gratificación", [("si", "Mensual: 25 % con tope"), ("no", "No sumar cada mes")]),
          num("noimp", "Colación y movilización (no imponible)", 60000, "CLP"),
          sel("ces", "Contrato (seguro de cesantía)", [("2.4", "Indefinido (2,4 %)"), ("3", "Plazo fijo o por obra (3 %)"), ("0.8", "Indefinido, más de 11 años (0,8 %)")]),
          num("prev", "Cotización previsional del empleador", 3.5, "%"), num("mut", "Accidentes del trabajo y SANNA", 0.93, "%"),
          num("imm", "Ingreso mínimo mensual", 553553, "CLP"), num("uf", "Valor UF", 41679, "CLP"),
          num("tope", "Tope imponible previsional", 90, "UF"), num("topec", "Tope seguro de cesantía", 135.2, "UF")],
  intro="Si vas a contratar a alguien, el sueldo base es solo una parte. También están la gratificación, la colación, la movilización y las cotizaciones que pagas tú, sin descontárselas al trabajador. Escribe el sueldo y mira el costo completo antes de hacer la oferta.",
  como=["Total imponible = sueldo base + gratificación (25 % del sueldo base, con tope de 4,75 ingresos mínimos al año ÷ 12).",
        "Cotización previsional = imponible con tope × 3,5 %. Es la tasa desde las remuneraciones de agosto de 2026 e incluye el seguro de invalidez y sobrevivencia (SIS), así que no lo sumes aparte.",
        "Seguro de cesantía del empleador = imponible con su propio tope × 2,4 %, 3 % o 0,8 %, según el contrato.",
        "Accidentes del trabajo = imponible con tope × (0,90 % básico + 0,03 % SANNA + la tasa adicional de tu actividad, si tienes).",
        "Costo mensual = total imponible + colación y movilización + cotizaciones del empleador."],
  ejemplo="Ofreces un sueldo base de $700.000, con gratificación mensual, contrato indefinido y $60.000 de colación y movilización. La gratificación es de $175.000 (no llega al tope), así que el imponible queda en $875.000. Pagas $30.625 de cotización previsional, $21.000 de seguro de cesantía y unos $8.138 de accidentes del trabajo: $59.763 en total. El trabajador te cuesta $994.763 al mes, o sea $294.763 más que el sueldo base.",
  faq=[("¿Los valores están actualizados?", "Son referencias de diciembre de 2026. El ingreso mínimo es el que rige desde mayo de 2026 y tiene un reajuste previsto para enero de 2027: como el nuevo monto no está confirmado aquí, revísalo en la Dirección del Trabajo. Las tasas, los topes y la UF puedes revisarlos en Previred y en la Superintendencia de Pensiones."),
       ("¿La cotización del 3,5 % va a cambiar?", "Sí. La reforma de pensiones la sube por etapas, normalmente en agosto de cada año. Cuando cambie, escribe la tasa nueva en el campo y el resto se recalcula solo."),
       ("¿Qué tasa de accidentes del trabajo pongo?", "0,93 % es el mínimo. Las actividades con más riesgo pagan una tasa adicional. La tuya aparece en la información que te entrega tu mutualidad o el Instituto de Seguridad Laboral: súmala al 0,93 %."),
       ("¿Esto es lo que recibe el trabajador?", "No. Al trabajador se le descuentan de su parte la AFP, la salud y, si su contrato es indefinido, el seguro de cesantía. Para ver cuánto le llega, usa la calculadora de sueldo líquido con el total imponible. Esta calculadora tampoco sirve para trabajadoras de casa particular, que tienen reglas propias.")]),
 dict(slug="seguro-de-cesantia-chile", calc="cesantia", grupo="Chile", nombre="Seguro de cesantía Chile",
  h1="Calculadora del seguro de cesantía en Chile",
  corto="Cuánto te pagaría la AFC cada mes si quedas sin trabajo, con tu cuenta individual y con el fondo solidario.",
  desc="Calcula gratis tu seguro de cesantía en Chile: cuánto recibirías cada mes, cuántos pagos serían y qué cambia si puedes usar el Fondo de Cesantía Solidario.",
  inputs=[sel("cont", "Tipo de contrato", [("ind", "Indefinido o casa particular"), ("fijo", "Plazo fijo, obra o servicio")]),
          num("prom", "Sueldo imponible promedio", 800000, "CLP"), num("saldo", "Saldo de tu cuenta individual (AFC)", 900000, "CLP"),
          num("cot", "Cotizaciones en el seguro", 24, "meses", "1"),
          sel("fcs", "Fondo solidario", [("si", "Cumplo los requisitos"), ("no", "No cumplo o no lo quiero usar")]),
          num("inf", "Mínimo solidario (pago de 70 %)", 301201, "CLP"), num("sup", "Máximo solidario (pago de 70 %)", 1004003, "CLP")],
  intro="Si te quedas sin trabajo, el seguro de cesantía te paga un poco cada mes y el monto va bajando. Una parte sale de tu cuenta individual en la AFC y, si cumples los requisitos, el fondo solidario completa el resto. Escribe tus datos y mira los pagos mes a mes para organizarte mientras buscas trabajo.",
  como=["Pagos con tu cuenta individual = sueldo imponible promedio × 70 %, 60 %, 45 %, 40 %, 35 % y 30 % desde el sexto, hasta que se acaba el saldo.",
        "El promedio es de los últimos 10 meses cotizados con contrato indefinido, o de los últimos 5 con plazo fijo, obra o servicio.",
        "Con fondo solidario son 5 pagos. Indefinido: 70 %, 60 %, 45 %, 40 % y 35 %. Plazo fijo, obra o servicio: 60 %, 40 %, 35 %, 30 % y 30 %.",
        "Cada pago solidario tiene un mínimo y un máximo. Aquí se sacan en proporción a los del pago de 70 %, así que pueden diferir en unos pocos pesos de la tabla oficial.",
        "Aporte del fondo solidario = total de los 5 pagos − saldo de tu cuenta individual. Si tu saldo alcanza para todo, el fondo no aporta."],
  ejemplo="Tenías contrato indefinido, un sueldo imponible promedio de $800.000 y $900.000 en tu cuenta individual. Si cumples los requisitos del fondo solidario, recibes $560.000 el primer mes y después $480.000, $360.000, $320.000 y $280.000: $2.000.000 en 5 pagos. De ese total, $900.000 salen de tu cuenta y $1.100.000 del fondo. Si usas solo tu cuenta, recibes $560.000 y luego los $340.000 que quedan.",
  faq=[("¿Cuándo puedo usar el fondo solidario?", "En general se pide que tu cuenta individual no alcance, tener 10 cotizaciones en el fondo en los últimos 24 meses, con las 3 últimas seguidas y con el mismo empleador, estar sin trabajo e inscribirte en la Bolsa Nacional de Empleo. Además, el contrato debe terminar por ciertas causas, como necesidades de la empresa, fin del plazo o de la obra, o fuerza mayor. Si renunciaste, normalmente solo usas tu cuenta individual."),
       ("¿Los valores están actualizados?", "El mínimo y el máximo son los informados hasta el 28 de febrero de 2027 y los tomamos de publicaciones que citan la tabla de la AFC. Cambian cada marzo. Antes de tomar decisiones, revisa la tabla en el sitio de la AFC o de la Superintendencia de Pensiones y escribe los valores nuevos en los campos."),
       ("¿Dónde veo mi saldo y mi sueldo promedio?", "El saldo aparece en la sucursal virtual de la AFC. Para el promedio, suma el total imponible de tus últimas liquidaciones y divide por la cantidad de meses. Si tienes plazo fijo y usas el fondo solidario, ese promedio puede tomar más meses que el de tu cuenta: la AFC te da el cálculo exacto."),
       ("¿Puede haber más pagos?", "Sí. Cuando el desempleo del país sube sobre cierto nivel, el fondo solidario puede entregar pagos adicionales. Esta calculadora no los suma: pregunta en la AFC si están activos cuando hagas el trámite. Tampoco incluye el finiquito, que se calcula aparte.")]),
]

def field(f):
    if f["k"] == "num":
        suf = f'<span>{E(f["suf"])}</span>' if f["suf"] else ""
        return (f'<div class="f"><label for="{f["id"]}">{E(f["label"])}</label><div class="in">'
                f'<input id="{f["id"]}" name="{f["id"]}" type="number" inputmode="decimal" step="{f["step"]}" value="{f["val"]}">{suf}</div></div>')
    if f["k"] == "fecha":
        return (f'<div class="f"><label for="{f["id"]}">{E(f["label"])}</label><div class="in">'
                f'<input id="{f["id"]}" name="{f["id"]}" type="date" min="1900-01-01" max="2200-12-31" value="{f["val"]}"></div></div>')
    opts = "".join(f'<option value="{E(v)}"{" selected" if v == f["val"] else ""}>{E(t)}</option>' for v, t in f["opts"])
    return f'<div class="f"><label for="{f["id"]}">{E(f["label"])}</label><div class="in"><select id="{f["id"]}" name="{f["id"]}">{opts}</select></div></div>'

def widget(c):
    return (f'<div class="calc"><form data-calc="{c["calc"]}" autocomplete="off">{"".join(field(f) for f in c["inputs"])}</form>'
            '<div class="tools"><button type="button" id="reset">Restablecer</button><button type="button" id="copy">Copiar resultado</button></div>'
            '<div class="res" id="out" aria-live="polite"></div></div>')

def page(title, desc, body, slug="", jsonld=None, search=None, js="", ninos=False):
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
{"<!-- Página para niños: NUNCA poner anuncios aquí -->" if ninos else "<!-- Google AdSense: cuando te aprueben, pega aquí el código que te da Google -->"}
{ld}
</head>
<body>
<header class="top band" style="padding-block:14px"><div class="wrap">
<a class="logo" href="index.html">{LOGO}<span>Calculadoras <b>RACHS</b></span></a>
<nav class="menu" aria-label="Principal"><a href="index.html#trading">Trading</a><a href="index.html#finanzas">Finanzas y Chile</a><a href="index.html#apps">Apps</a><a href="sobre.html">Sobre nosotros</a></nav>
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
{f'<script src="{js}"></script>' if js else ""}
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
{PROD if c["grupo"] == "Trading" else ""}{ACAD}"""
    return page(f'{c["nombre"]} | Calculadora gratis', c["desc"], body, c["slug"], faq_ld,
                f'Calculadora web de {c["nombre"].lower()}. {c["desc"]} Tiene un formulario, el resultado al instante en un panel oscuro con dorado y una explicación con ejemplo y preguntas frecuentes.')

HOTMART = "https://pay.hotmart.com/J108931428R"

PROD = f"""<section class="band prod" id="bitacora"><div class="wrap">
<img src="img/bitacora-rachs.jpg" width="280" height="280" alt="Bitácora de Trading RACHS: plantilla Excel y guía PDF" loading="lazy">
<div><p class="kick">Producto RACHS</p>
<h2>Bitácora de Trading: mide tu trading como un profesional</h2>
<p>Plantilla de Excel y Google Sheets con más de 2.000 fórmulas: anota cada operación y obtén al instante tu R, % de acierto, expectativa, profit factor, drawdown, racha de pérdidas y curva de capital. Incluye una guía PDF paso a paso.</p>
<p><a class="cta" href="{HOTMART}" target="_blank" rel="noopener">Obtener la bitácora por $7.990</a></p>
<p class="note">Pago seguro con Hotmart. Garantía de 7 días. Herramienta educativa: el trading tiene riesgo.</p></div>
</div></section>"""

ACAD = """<section class="band acad"><div class="wrap">
<div><h2>Aprende a usar estos números en el mercado real</h2>
<p>En RACHS Trading Academy enseñamos a operar oro y futuros con un plan: niveles, gestión del riesgo en R y disciplina. Sin promesas de ganancias fáciles.</p></div>
<div><a class="cta" href="https://www.youtube.com/@RACHSTradingAcademy" target="_blank" rel="noopener">Ver clases en YouTube</a></div>
</div></section>"""

# ---------- Fábrica de apps ----------
# Cada app: el contenido va en _build/apps/<slug>.html y su código en js/apps/<slug>.js (ver FABRICA.md).
APPS = [
 dict(slug="simulador-montecarlo-trading", grupo="Trading", nombre="Simulador Montecarlo de trading",
  h1="Simulador Montecarlo: 500 futuros posibles de tu cuenta",
  corto="Simula 500 caminos de tu cuenta con tu % de acierto y tu R: drawdown, rachas y riesgo de ruina.",
  desc="Simulador Montecarlo gratis para traders: con tu % de acierto, tu ganancia en R y tu riesgo por operación ve 500 caminos posibles de tu cuenta y su drawdown.",
  intro="Tu historial es solo uno de los caminos que pudo tomar tu cuenta. Este simulador juega tu mismo sistema 500 veces, con las operaciones en un orden al azar, y te muestra lo bueno, lo normal y lo malo que puede pasar.",
  como=["Cada operación se gana con probabilidad igual a tu % de acierto.", "Si se gana, la cuenta sube el riesgo × tu ganancia promedio en R; si se pierde, baja el riesgo (1R).", "El riesgo es un % del capital del momento, así que crece y se achica con la cuenta.", "Se repite 500 veces y se ordenan los resultados: el caso mediano, el 5 % peor y el 5 % mejor."],
  ejemplo="Con 45 % de acierto, ganancias de 2R y 1 % de riesgo, la expectativa es 0,45 × 2 − 0,55 = +0,35R por operación. En 200 operaciones la mayoría de los caminos termina en ganancia, pero muchos pasan por caídas de 10 % o más y por rachas de 8 o más pérdidas seguidas.",
  faq=[("¿Qué es una simulación Montecarlo?", "Es repetir muchas veces un experimento al azar para ver todos los resultados posibles y qué tan probable es cada uno."),
       ("¿Por qué cada vez que simulo cambia un poco?", "Porque cada simulación usa operaciones al azar. Los porcentajes cambian poco; si cambian mucho, sube el número de operaciones."),
       ("¿Esto predice mi resultado?", "No. Muestra lo que podría pasar si tu % de acierto y tu R se mantienen. Si tu sistema cambia, los resultados también.")]),
 dict(slug="matematicas-para-ninos", grupo="Niños", nombre="Matemáticas y dinero para niños",
  h1="Juego de matemáticas para niños: sumar, restar, multiplicar, dividir y dinero",
  corto="Juego gratis para niños: sumas, restas, tablas, divisiones y monedas, con estrellas, diploma y hojas para imprimir.",
  desc="Juego de matemáticas gratis para niños: sumar, restar, tablas de multiplicar, dividir y aprender a usar el dinero. Con estrellas, diploma y hojas para imprimir.",
  intro="Elige qué practicar y el nivel. Son 10 preguntas con 4 respuestas grandes: cada acierto es una estrella. En el modo Dinero los niños cuentan monedas, calculan el vuelto, ahorran en su alcancía y venden limonada. Sin anuncios, sin registro y sin datos personales.",
  como=["Fácil: números hasta 10 (con dibujos), tablas del 2 al 5.", "Medio: números hasta 20, tablas del 2 al 7.", "Difícil: números hasta 100, tablas del 2 al 10.", "Dinero: contar monedas de $10, $50, $100 y $500, vuelto, ahorro semanal, ganancia de un negocio y cuántas semanas ahorrar para una meta.", "Al terminar: trofeo según las estrellas y un diploma con el nombre del niño para imprimir."],
  ejemplo="En el modo Dinero, nivel medio: «Haces limonada: cada vaso te cuesta $300 y lo vendes a $450. ¿Cuánto ganas por vaso?». Respuesta: $150. Así aprenden que ganar es vender a un precio mayor que lo que cuesta, la misma idea que usan los negocios.",
  faq=[("¿Para qué edad es?", "Fácil es para niños de 5 a 7 años, Medio de 7 a 9 y Difícil de 9 a 12. Cada niño puede subir de nivel cuando gane 9 o 10 estrellas."),
       ("¿Lo pueden usar los colegios?", "Sí, es gratis. Funciona en el computador, la tablet o el proyector de la sala, y la hoja de ejercicios trae las respuestas para el profesor."),
       ("¿Pide datos o tiene anuncios?", "No. No hay registro ni anuncios, y el nombre del diploma no se guarda ni se envía a ninguna parte."),
       ("¿Por qué enseñar dinero a los niños?", "Porque ahorrar, comparar precios y entender una ganancia son hábitos que se aprenden de pequeño y sirven toda la vida.")]), dict(slug="calculadora-notas-chile", grupo="Matemáticas", nombre="Calculadora de notas Chile",
  h1="Calculadora de notas: promedio de 1,0 a 7,0 y la nota que necesitas",
  corto="Saca tu promedio (simple o con porcentajes), cuánto necesitas para el 4,0 y la escala de notas para profes.",
  desc="Calculadora de notas Chile: saca tu promedio de 1,0 a 7,0, con o sin porcentajes, y qué nota necesitas para aprobar. Incluye escala de notas para profesores.",
  intro="Escribe las notas que ya tienes y deja en blanco las que te faltan: la app te dice tu promedio y qué nota necesitas para aprobar con 4,0 o llegar a la nota que quieras. Los profesores tienen además una escala de notas para imprimir.",
  como=["Promedio simple = suma de las notas ÷ cantidad de notas.",
        "Promedio con porcentajes = suma de (nota × su %) ÷ suma de los %.",
        "Nota que necesitas: se prueba de 1,0 a 7,0, de décima en décima, la nota más baja que en todo lo que falta te deja con la meta, usando el redondeo que elijas.",
        "Escala de notas: bajo el puntaje de exigencia, nota = 1 + 3 × puntaje ÷ puntaje de exigencia; desde ahí, nota = 4 + 3 × (puntaje − exigencia) ÷ (máximo − exigencia)."],
  ejemplo="Tienes 5,2, 3,8 y 4,5 y te falta una nota. Tu promedio va en 4,5. Para terminar con 4,0 te basta un 2,3 en la última nota: (5,2 + 3,8 + 4,5 + 2,3) ÷ 4 = 3,95, que se aproxima a 4,0 (si tu colegio trunca, necesitas un 2,5). En la escala, una prueba de 60 puntos con 60 % de exigencia da el 4,0 con 36 puntos, y 45 puntos son un 5,1.",
  faq=[("¿El 3,95 sube a 4,0?", "Depende del reglamento de tu colegio, instituto o universidad. Muchos aproximan a un decimal (3,95 queda en 4,0) y otros truncan (3,99 queda en 3,9). Elige la opción que usa tu establecimiento."),
       ("¿Cómo pongo las notas con porcentajes?", "Marca «Las notas tienen porcentajes distintos» y escribe cuánto vale cada nota, por ejemplo 30 % y 20 %. Lo que falte para llegar al 100 % se toma como lo que te queda por rendir."),
       ("¿Qué es la exigencia de la escala?", "Es el porcentaje del puntaje que se necesita para el 4,0. Lo más común en Chile es 60 %, pero cada profesor o establecimiento puede usar otro."),
       ("¿Guarda mis notas?", "Solo en tu navegador, para que no las pierdas si cierras la página. No se envían a ninguna parte.")]),

 dict(slug="juego-limonada-ninos", grupo="Niños", nombre="Mi primer negocio: puesto de limonada",
  h1="Mi primer negocio: juego del puesto de limonada para niños",
  corto="Juego para niños: elige cuántos vasos preparar y a qué precio vender según el clima, y aprende qué es costo, ingreso y ganancia.",
  desc="Juego gratis para niños: maneja un puesto de limonada por 7 días, elige vasos, precio y cartel según el clima, y aprende costo, ingreso y ganancia. Sin avisos.",
  intro="Tienes $5.000 y un puesto de limonada por una semana. Cada mañana miras el pronóstico, decides cuántos vasos preparar, a qué precio venderlos y si haces un cartel. Al cerrar ves cuánto vendiste, cuánto gastaste y cuánto ganaste. Sin anuncios, sin registro y sin datos personales.",
  como=["Gasto del día = vasos preparados × costo de cada vaso (+ $500 si haces cartel).",
        "Cuánta gente quiere comprar depende del clima (más con calor, menos con lluvia), del precio (más barato, más gente) y del cartel, con un poco de azar.",
        "Vendes lo que la gente pide, pero nunca más de lo que preparaste. Lo que sobra no se guarda para el día siguiente.",
        "Ganancia = ingresos (vasos vendidos × precio) − gastos. Al final de los 7 días ves tu ganancia total, tu mejor día y tu récord."],
  ejemplo="Un día soleado cada vaso cuesta $150. Preparas 20 vasos ($3.000) y los vendes a $400. Si llegan 26 personas vendes los 20 vasos: ingresas 20 × $400 = $8.000 y ganas $8.000 − $3.000 = $5.000. Si hubiera llovido y solo hubieras vendido 8 vasos, ingresarías $3.200 y ganarías apenas $200: por eso conviene mirar el pronóstico.",
  faq=[("¿Para qué edad es?", "Para niños de 7 a 12 años. Los más pequeños pueden jugar con ayuda de un adulto y conversar cada decisión."),
       ("¿Qué aprenden los niños?", "Que el precio debe ser mayor que el costo, que ganancia es ingresos menos gastos, que preparar de más hace perder dinero y que un precio muy alto espanta a los clientes."),
       ("¿Sirve para la sala de clases?", "Sí. Se puede jugar en el proyector decidiendo entre todo el curso, y el libro de cuentas para imprimir trae una tabla y preguntas para conversar."),
       ("¿Pide datos o tiene anuncios?", "No. No hay anuncios ni registro. Solo se guarda tu récord en este navegador.")]),

 dict(slug="pivotes-fibonacci-trading", grupo="Trading", nombre="Pivotes y retrocesos de Fibonacci",
  h1="Pivotes y retrocesos de Fibonacci: niveles para tu gráfico",
  corto="Calcula los puntos pivote del día (clásicos, Fibonacci, Camarilla, Woodie) y los retrocesos de Fibonacci, con dibujo y para copiar.",
  desc="Calcula pivotes del día (clásicos, Fibonacci, Camarilla y Woodie) y retrocesos y extensiones de Fibonacci para oro, índices o forex, y cópialos al gráfico.",
  intro="Antes de abrir el gráfico conviene tener marcados los niveles donde el precio suele reaccionar. Con el máximo, el mínimo y el cierre de ayer obtienes los pivotes del día; con el inicio y el fin de un movimiento, sus retrocesos de Fibonacci. Si escribes el precio actual, la app te dice entre qué niveles está.",
  como=["Pivote clásico: P = (máximo + mínimo + cierre) ÷ 3. R1 = 2P − mínimo; S1 = 2P − máximo; R2 = P + rango; S2 = P − rango; R3 = máximo + 2 × (P − mínimo); S3 = mínimo − 2 × (máximo − P). Rango = máximo − mínimo.",
        "Pivotes Fibonacci: el mismo P, y los niveles a 38,2 %, 61,8 % y 100 % del rango por encima (R1 a R3) y por debajo (S1 a S3).",
        "Camarilla: los niveles salen del cierre: cierre ± rango × 1,1 ÷ 12, ÷ 6, ÷ 4 y ÷ 2 (R1 a R4 y S1 a S4).",
        "Woodie: igual que el clásico, pero el pivote le da doble peso al cierre: P = (máximo + mínimo + 2 × cierre) ÷ 4.",
        "Retroceso de Fibonacci: nivel = B − (B − A) × porcentaje, con 23,6 %, 38,2 %, 50 %, 61,8 % y 78,6 %. Extensiones: A + (B − A) × 1,272 y × 1,618."],
  ejemplo="Si ayer el oro hizo máximo 4.250, mínimo 4.180 y cerró en 4.230, el pivote clásico es (4.250 + 4.180 + 4.230) ÷ 3 = 4.220. Las resistencias quedan en 4.260, 4.290 y 4.330, y los soportes en 4.190, 4.150 y 4.120. Si el precio subió de 4.100 (A) a 4.300 (B), los retrocesos son 4.252,80 (23,6 %), 4.223,60 (38,2 %), 4.200 (50 %), 4.176,40 (61,8 %) y 4.142,80 (78,6 %), y las extensiones 4.354,40 y 4.423,60.",
  faq=[("¿Qué máximo, mínimo y cierre uso?", "Los del día anterior completo según el horario de tu gráfico. En futuros muchos usan la sesión completa; en forex, el cierre de Nueva York. Lo importante es usar siempre el mismo criterio."),
       ("¿Cuál tipo de pivote es mejor?", "Ninguno es mejor en todos los casos. El clásico es el más usado; Camarilla da niveles más cercanos al precio, pensados para el día. Prueba uno, anótalo en tu bitácora y mide cómo reacciona el precio."),
       ("¿Cómo elijo A y B en Fibonacci?", "A es donde empezó el movimiento (un mínimo claro si sube, un máximo claro si baja) y B donde terminó. Si el precio supera A en sentido contrario, el movimiento se anuló y hay que medir otro."),
       ("¿Los niveles aseguran que el precio rebote?", "No. Son zonas donde muchos traders miran el precio, no señales seguras. Úsalos para planificar entradas, stops y objetivos, siempre con un riesgo definido.")]),
 dict(slug="presupuesto-50-30-20", grupo="Finanzas", nombre="Presupuesto mensual 50/30/20",
  h1="Presupuesto mensual 50/30/20: reparte tu sueldo con un gráfico",
  corto="Anota tu ingreso y tus gastos, sepáralos en necesidades, gustos y ahorro, y mira con un gráfico si cumples la regla 50/30/20.",
  desc="Arma gratis tu presupuesto con la regla 50/30/20: anota tu sueldo y tus gastos, sepáralos en necesidades, gustos y ahorro, y mira en un gráfico dónde ajustar.",
  intro="La regla 50/30/20 es una forma simple de ordenar el sueldo: la mitad para lo necesario, un 30 % para gustos y un 20 % para ahorrar o pagar deudas. Escribe lo que te llega cada mes y tus gastos, elige a qué grupo pertenece cada uno y la app te muestra cuánto llevas en cada parte, cuánto te queda sin asignar y dónde conviene ajustar.",
  como=["Ingreso líquido = lo que te llega al mes después de descuentos (sueldo líquido, boletas, otros ingresos).",
        "Necesidades: lo que no puedes dejar de pagar (arriendo o dividendo, comida, cuentas, transporte, salud, colegio).",
        "Gustos: lo que podrías recortar si hace falta (salidas, suscripciones, ropa que no es urgente, viajes).",
        "Ahorro y deudas: ahorro, fondo de emergencia, inversión y pagos de deudas por sobre el mínimo.",
        "Meta de cada grupo = ingreso × su porcentaje (50 %, 30 % y 20 % en la regla clásica). Sin asignar = ingreso − todos los gastos."],
  ejemplo="Con $1.000.000 líquidos, la regla 50/30/20 da $500.000 para necesidades, $300.000 para gustos y $200.000 para ahorro. Si tus necesidades suman $650.000 (65 %), tus gustos $115.000 (11,5 %) y ahorras $80.000 (8 %), te quedan $155.000 sin asignar. Tus necesidades se pasan por $150.000; si mandas los $155.000 sin asignar al ahorro, llegas a 23,5 %.",
  faq=[("¿Qué pasa si mi arriendo se lleva más de la mitad?", "Es muy común en Chile. Usa la regla 60/20/20 o 70/20/10 mientras tanto y trata de ahorrar aunque sea un poco cada mes. Lo importante es que el total no supere tu ingreso."),
       ("¿Las deudas van en necesidades o en ahorro?", "La cuota mínima que estás obligado a pagar puedes ponerla en necesidades. Lo que pagas de más para salir antes de la deuda va en ahorro y deudas, porque mejora tu futuro igual que ahorrar."),
       ("¿Y si mi ingreso cambia cada mes?", "Arma el presupuesto con un mes bajo, no con el mejor. Lo que entre de más en los meses buenos mándalo a ahorro o a un fondo de emergencia."),
       ("¿Dónde se guardan mis datos?", "Solo en tu navegador, para que no los pierdas al cerrar la página. No se envían a ninguna parte. Usa «Empezar en blanco» para borrar el ejemplo.")]),
 dict(slug="tablas-de-multiplicar-cronometro", grupo="Niños", nombre="Tablas de multiplicar con cronómetro",
  h1="Tablas de multiplicar contra el reloj: practica y bate tu récord",
  corto="Juego para niños: elige las tablas, responde con un teclado grande contra el reloj, bate tu récord y mira tu mapa de las tablas.",
  desc="Juego gratis para practicar las tablas de multiplicar del 1 al 10: contra reloj, 20 preguntas o sin apuro, con récord, mapa de avance y hojas para imprimir.",
  intro="Elige las tablas que quieres practicar y el modo de juego. Responde con el teclado grande de la pantalla (o el del computador) y mira cuántas aciertas. Las multiplicaciones que fallas vuelven a aparecer para que las aprendas, y el mapa de las tablas te muestra cuáles ya dominas. Sin anuncios, sin registro y sin datos personales.",
  como=["Contra reloj: tienes 1 minuto para acertar todas las que puedas. El récord es la mayor cantidad de aciertos.",
        "20 preguntas: responde 20 multiplicaciones lo más rápido posible. Cada error suma 5 segundos a tu tiempo; el récord es el menor tiempo.",
        "Práctica tranquila: sin reloj ni apuro. Terminas cuando quieras.",
        "Cuando escribes tantas cifras como tiene la respuesta, se revisa sola. Si fallas, ves la respuesta correcta y esa multiplicación vuelve a salir 3 preguntas después.",
        "Mapa de las tablas: verde si la respondiste bien siempre, amarillo si a veces te equivocas, rojo si la última vez la fallaste.",
        "Los récords se guardan por modo y por grupo de tablas, solo en este equipo. Si terminas antes de tiempo, esa partida no cuenta para el récord."],
  ejemplo="Una niña elige las tablas del 6, 7 y 8 en el modo 20 preguntas y termina en 52,4 segundos con 2 errores, así que su tiempo final es 52,4 + 2 × 5 = 62,4 segundos. Falló 7 × 8 y 6 × 9: la app se las vuelve a preguntar en la misma partida, las anota en «Para repasar» y las pinta de rojo en su mapa. La próxima vez que las responda bien se ponen amarillas.",
  faq=[("¿Para qué edad es?", "Para niños de 7 a 11 años, desde que empiezan a aprender las tablas en 2º o 3º básico. Los más pequeños pueden empezar con las tablas del 1, 2, 5 y 10 en la práctica tranquila."),
       ("¿Cómo lo uso en la sala de clases?", "Proyéctalo en pantalla completa y deja que el curso responda en voz alta, o haz una competencia por filas en el modo contra reloj. También puedes imprimir una hoja de 30 ejercicios con las respuestas al final, o las tablas para pegar en el cuaderno."),
       ("¿Conviene practicar todas las tablas juntas?", "Al comienzo es mejor practicar 2 o 3 tablas a la vez. Cuando se vean verdes en el mapa, agrega otra. Practicar un poco cada día rinde más que mucho rato una sola vez."),
       ("¿Pide datos o tiene anuncios?", "No. No hay anuncios ni registro. El récord y el mapa se guardan solo en este navegador y se borran con el botón «Borrar mi progreso».")]),
 dict(slug="estadistica-promedio-mediana-moda", grupo="Matemáticas", nombre="Estadística fácil: promedio, mediana y moda",
  h1="Estadística fácil: promedio, mediana, moda y desviación estándar",
  corto="Pega una lista de números y obtén promedio, mediana, moda, rango, desviación y cuartiles, con gráfico, paso a paso y un desafío para practicar.",
  desc="Pega tus números y calcula gratis promedio, mediana, moda, rango, desviación estándar y cuartiles, con gráfico, cálculo paso a paso y un desafío para practicar.",
  intro="Escribe o pega una lista de números (notas, goles, ventas, resultados de tus operaciones) y al tiro ves sus medidas principales, un gráfico de puntos con su diagrama de caja y el cálculo explicado paso a paso, ideal para revisar tareas. En la pestaña Desafío puedes practicar calculando tú el promedio, la mediana, la moda o el rango.",
  como=["Promedio (media) = suma de todos los datos ÷ cantidad de datos.",
        "Mediana = el dato del centro cuando los ordenas de menor a mayor. Si la cantidad es par, es el promedio de los dos del centro.",
        "Moda = el dato que más se repite. Puede haber más de una; si todos se repiten igual, no hay moda.",
        "Rango = máximo − mínimo.",
        "Desviación estándar = raíz de la suma de (dato − promedio)² dividida por n (todos los casos) o por n − 1 (una muestra). Varianza = desviación al cuadrado.",
        "Cuartiles: Q1 es la mediana de la mitad de abajo y Q3 la de la mitad de arriba (si n es impar, sin contar el dato del centro).",
        "Dato atípico: el que queda bajo Q1 − 1,5 × (Q3 − Q1) o sobre Q3 + 1,5 × (Q3 − Q1). Se revisa desde 4 datos."],
  ejemplo="Las notas de un grupo son 5,5 · 6,2 · 4,8 · 6,2 · 3,9 · 7,0 · 5,1 · 6,2 · 4,5 · 5,8. Suman 55,2, así que el promedio es 55,2 ÷ 10 = 5,52. Ordenadas, los dos datos del centro son 5,5 y 5,8: la mediana es 5,65. La moda es 6,2 (aparece 3 veces) y el rango es 7,0 − 3,9 = 3,1. Tomando las 10 notas como todos los casos, la desviación estándar es 0,8953, y los cuartiles son Q1 = 4,8 y Q3 = 6,2.",
  faq=[("¿Cuándo uso el promedio y cuándo la mediana?", "El promedio usa todos los datos, pero un valor muy alto o muy bajo lo mueve mucho. La mediana no se deja llevar por esos extremos. Por ejemplo, para sueldos o precios de casas la mediana suele representar mejor a la mayoría."),
       ("¿Elijo población o muestra?", "Población (÷ n) si tienes todos los casos que te interesan, como las notas de todo tu curso. Muestra (÷ n − 1) si tus datos son solo una parte de un grupo más grande y quieres estimar cómo es el grupo completo. Si es una tarea del colegio y no dice nada, pregunta a tu profesor: en básica y media lo más común es población."),
       ("¿Cómo escribo los decimales?", "Elige arriba si usas coma (5,5) o punto (5.5). Con coma, separa los números con espacios, punto y coma o en líneas distintas. Si un dato no se entiende, la app te avisa cuál es y no lo cuenta."),
       ("¿Sirve para analizar mis operaciones de trading?", "Sí, como orden de números: pega tus resultados en R o en dinero y verás el promedio, la mediana y qué tanto varían. Eso no predice resultados futuros; el trading siempre tiene riesgo.")]),
 dict(slug="juego-riesgo-beneficio-trading", grupo="Trading", nombre="¿Vale la pena esta operación? (juego)",
  h1="¿Vale la pena esta operación? Juego para entrenar el riesgo-beneficio",
  corto="Juego de 10 operaciones: mira el stop, el objetivo y el % de acierto, decide si la tomas o la dejas pasar y aprende a pensar en expectativa y en R.",
  desc="Juego gratis de trading: decide si cada operación vale la pena según su riesgo-beneficio, su % de acierto y tu plan de riesgo. Entrena en R, sin dinero real.",
  intro="Cada ronda te muestra una operación de futuros con su entrada, su stop, su objetivo y cuántas veces acierta ese tipo de entrada según tu bitácora. Tú decides: la tomas o la dejas pasar. Después ves si la decisión era buena, el cálculo explicado y cómo habría salido esta vez, para que aprendas a separar una buena decisión de un resultado con suerte. Es un juego educativo, sin dinero real.",
  como=["Riesgo-beneficio (RR) = distancia de la entrada al objetivo ÷ distancia de la entrada al stop.",
        "Acierto mínimo para no perder = 1 ÷ (1 + RR).",
        "Expectativa por operación = % de acierto × RR − % de fallo × 1R. Vale la pena si es mayor que 0.",
        "Nivel experto: riesgo en dinero = puntos de stop × valor del punto × contratos. Si supera el 1 % de la cuenta, la respuesta correcta es dejarla pasar aunque la expectativa sea buena.",
        "Cada partida tiene 10 operaciones, más o menos la mitad buenas y la mitad malas. Se cuenta un punto por cada decisión correcta y se guarda tu récord por nivel en este equipo.",
        "El resultado de cada operación se sortea con su % de acierto: por eso a veces una buena decisión pierde y una mala gana."],
  ejemplo="Una compra en Micro Oro entra en 4.200,0 con stop en 4.192,0 (8 puntos) y objetivo en 4.220,0 (20 puntos): el RR es 1 : 2,5 y para no perder basta acertar más de 28,6 %. Si ese tipo de entrada acierta 40 %, la expectativa es 0,4 × 2,5 − 0,6 × 1 = +0,40 R: vale la pena. En el nivel experto, con 3 contratos (US$10 por punto) el riesgo es 8 × 10 × 3 = US$240; en una cuenta de US$25.000 es el 0,96 %, dentro del plan. Con 4 contratos serían US$320, el 1,28 %, y habría que dejarla pasar o bajar a 3.",
  faq=[("¿De dónde sale el % de acierto en la vida real?", "De tu bitácora: anotas cada operación de un mismo tipo de entrada y cuentas cuántas llegaron al objetivo. Necesitas muchas operaciones (idealmente más de 100) para que el número sea confiable, y aun así puede cambiar con el mercado. En el juego el % es un dato inventado para practicar."),
       ("¿Por qué perdí si mi decisión era buena?", "Porque una operación con expectativa positiva igual pierde muchas veces. Lo que se cumple es el promedio de muchas operaciones. El juego te muestra las dos cosas para que no cambies una buena regla por una mala racha."),
       ("¿Por qué dejar pasar una operación buena en el nivel experto?", "Porque si arriesgas más de lo que dice tu plan, una racha normal de pérdidas puede hacer mucho daño a la cuenta. Una buena operación con un tamaño demasiado grande deja de ser una buena operación; la alternativa es bajar la cantidad de contratos."),
       ("¿Esto me asegura ganar en el trading?", "No. El juego entrena una forma de pensar: riesgo definido, riesgo-beneficio y expectativa. El trading real tiene riesgo, comisiones y deslizamiento, y ningún resultado está garantizado.")]),
 dict(slug="aprender-la-hora-reloj-ninos", grupo="Niños", nombre="Aprender a leer la hora (reloj para niños)",
  h1="Aprender a leer la hora: reloj interactivo para niños",
  corto="Reloj de agujas para niños: mueve las manecillas, adivina qué hora es y pon la hora tú, con pistas, estrellas y hojas para imprimir.",
  desc="Juego gratis: aprende a leer la hora en un reloj de agujas. Explora el reloj, adivina qué hora es y pon la hora tú. Con pistas, estrellas y hojas imprimibles.",
  intro="Un reloj grande y colorido para aprender la hora jugando. En Explorar los niños mueven la manecilla larga con el dedo y ven al tiro la hora en números y en palabras, con una explicación de dónde está cada manecilla. Después pueden jugar a adivinar qué hora marca el reloj o a ponerlo en la hora que se pide. Sin anuncios, sin registro y sin datos personales.",
  como=["La manecilla corta (roja) marca la hora y la larga (azul) marca los minutos.",
        "Cada número del reloj vale 5 minutos para la manecilla larga: si apunta al 3 son 3 × 5 = 15 minutos. Las rayitas chicas son de 1 minuto.",
        "Cuando ya pasó la hora pero no llega la siguiente, la corta queda entre dos números: la hora es el número más chico (entre el 3 y el 4 son «las tres y algo»).",
        "Fácil: solo en punto y y media. Medio: y cuarto, menos cuarto y de 5 en 5 minutos. Difícil: cualquier minuto.",
        "¿Qué hora es?: 10 relojes con 4 respuestas. Pon la hora: 10 horas para marcar con los botones o arrastrando la manecilla larga. Cada acierto es una estrella y se guarda el récord por nivel en este equipo.",
        "Las respuestas equivocadas se parecen a los errores más comunes, como confundir la corta con la larga o leer la hora siguiente."],
  ejemplo="El reloj marca la manecilla larga en el 9 y la corta casi llegando al 4. La larga en el 9 son 9 × 5 = 45 minutos, y como la corta todavía no llega al 4, la hora es 3. Son las 3:45: «las tres y cuarenta y cinco», que en Chile también decimos «un cuarto para las cuatro». Un error típico es responder 4:45 por ver la corta tan cerca del 4; la pista de la app explica justo eso. En la tarde, en un reloj digital de 24 horas, esa misma hora se escribe 15:45.",
  faq=[("¿Para qué edad es?", "Para niños de 6 a 9 años, desde 1º básico. El nivel Fácil sirve para empezar con las horas en punto y las medias; el Difícil, para cuando ya cuentan de 5 en 5 y quieren leer cualquier minuto."),
       ("¿Cómo lo uso en la sala de clases?", "Proyecta el modo Explorar en pantalla completa, mueve las manecillas y pide al curso que diga la hora en voz alta. También puedes imprimir una hoja con 9 relojes para escribir la hora y 3 para dibujar las manecillas, con las respuestas en la segunda página."),
       ("¿Por qué muestra los minutos alrededor del reloj?", "Para que los niños vean que cada número vale 5 minutos para la manecilla larga. Cuando ya lo dominen, desmarca «Ver los minutos alrededor del reloj» para practicar como en un reloj de verdad."),
       ("¿Pide datos o tiene anuncios?", "No. No hay anuncios ni registro. Las estrellas y los récords se guardan solo en este navegador.")]),
 dict(slug="plan-para-salir-de-deudas", grupo="Finanzas", nombre="Plan para salir de deudas",
  h1="Plan para salir de deudas: ¿bola de nieve o avalancha?",
  corto="Anota tus deudas, compara el método bola de nieve con el avalancha y obtén un plan mes a mes: cuál pagar primero, cuándo terminas y cuánto interés te ahorras.",
  desc="Arma gratis tu plan para salir de deudas: compara bola de nieve y avalancha, mira qué deuda pagar primero, en cuántos meses terminas y cuánto interés ahorras.",
  intro="Cuando debes en varias partes, lo difícil es saber por dónde empezar. Anota cada deuda y cuánto puedes poner al mes además de las cuotas mínimas. La app prueba los dos métodos más conocidos, te dice cuántos meses y cuántos intereses te cuesta cada uno y te deja un plan simple: qué pagar cada mes, en qué orden y cuándo quedas libre.",
  como=["Cada mes: saldo nuevo = saldo × (1 + tasa mensual) − lo que pagas.",
        "Presupuesto mensual = suma de las cuotas mínimas + tu pago extra. Se mantiene igual hasta terminar.",
        "Primero se paga la cuota mínima de todas las deudas. Lo que sobra va completo a una sola: la deuda en la mira.",
        "Bola de nieve: la mira va a la deuda con el saldo más chico, para eliminar una rápido y motivarte.",
        "Avalancha: la mira va a la deuda con la tasa más alta, para pagar menos intereses.",
        "Cuando una deuda muere, su cuota se suma al ataque de la siguiente. «Solo cuotas mínimas» es pagar siempre la misma cuota de cada deuda, sin extra y sin pasar esa plata a otra."],
  ejemplo="Debes $4.650.000 en cuatro partes: tarjeta de crédito $1.200.000 al 2,9 % mensual, tienda comercial $350.000 al 2,4 %, línea de crédito $600.000 al 2 % y crédito de consumo $2.500.000 al 1,5 %. Las cuotas mínimas suman $215.000 y puedes poner $80.000 más: $295.000 al mes. Con avalancha terminas en 19 meses y pagas $882.039 en intereses; con bola de nieve también son 19 meses, pero pagas $922.056. La diferencia es $40.017 a favor de avalancha, aunque con bola de nieve la primera deuda queda lista en el mes 4 y no en el 10. Pagando solo las cuotas mínimas tardarías 34 meses y pagarías $1.548.585 en intereses.",
  faq=[("¿Cuál de los dos métodos es mejor?", "Con los números, avalancha: ataca la tasa más cara y normalmente pagas menos intereses. Bola de nieve suele terminar antes con la primera deuda, y eso ayuda a no abandonar. Si la diferencia en pesos es chica, elige el que de verdad vas a cumplir."),
       ("¿Dónde encuentro la tasa mensual y la cuota mínima?", "En el estado de cuenta de tu tarjeta o en el detalle de tu crédito. Si solo aparece la tasa anual, divídela por 12 para tener una mensual aproximada. En una tarjeta el pago mínimo cambia cada mes: anota el de este mes y trata de mantener ese monto aunque baje."),
       ("¿Por qué el resultado puede ser distinto al del banco?", "Porque es una estimación: no incluye comisiones, seguros, intereses por mora ni compras nuevas. Si vas a prepagar un crédito, pide primero el certificado de liquidación o de prepago, donde sale el monto exacto."),
       ("¿Y si no me alcanza ni para las cuotas mínimas?", "No tomes otro crédito para tapar el hoyo sin comparar el costo total. Habla con cada institución antes de atrasarte y pide opciones por escrito. En Chile también existe un procedimiento de renegociación de deudas para personas en la Superintendencia de Insolvencia y Reemprendimiento: revisa los requisitos en su sitio oficial.")]),
 dict(slug="simulador-probabilidad-dados-monedas", grupo="Matemáticas", nombre="Probabilidades con dados y monedas",
  h1="Probabilidades: lanza dados y monedas miles de veces",
  corto="Lanza monedas y dados hasta un millón de veces, mira cómo el porcentaje se acerca a la probabilidad y juega a adivinar qué es más probable.",
  desc="Lanza dados y monedas miles de veces y mira la ley de los grandes números en acción, con gráficos y un juego para adivinar qué es más probable. App gratis.",
  intro="¿Sale cara la mitad de las veces? Lanza 10 monedas y quizás no. Lanza 10.000 y verás algo sorprendente. Elige una moneda, un dado, dos dados o tres monedas, toca cuántas veces lanzar y compara lo que salió con lo que dice la teoría. En la otra pestaña, pon a prueba tu intuición con 10 preguntas. Sirve para tareas de probabilidad y para proyectar en la sala.",
  como=["Probabilidad teórica = casos que sirven ÷ todos los casos posibles (si todos son igual de probables).",
        "Frecuencia relativa = veces que salió ÷ cantidad de lanzamientos. Es el porcentaje que ves en grande.",
        "Ley de los grandes números: mientras más lanzas, más se acerca la frecuencia relativa a la probabilidad teórica.",
        "Variación normal (zona azul del gráfico) = p ± 1,96 × √(p × (1 − p) ÷ n). En un momento dado, cerca del 95 % de los experimentos queda ahí. Es una aproximación que funciona mejor con muchos lanzamientos.",
        "El gráfico avanza de 1 a 10, de 10 a 100, de 100 a 1.000…, para que se vea bien el comienzo, donde el porcentaje más salta.",
        "Los lanzamientos usan números al azar de tu navegador, con dados y monedas justos. Máximo: 1.000.000 por experimento."],
  ejemplo="Al lanzar dos dados hay 6 × 6 = 36 combinaciones. La suma 7 sale con 6 de ellas (1+6, 2+5, 3+4, 4+3, 5+2 y 6+1): su probabilidad es 6 ÷ 36 = 16,67 %. La suma 12 sale solo con 6+6: 1 ÷ 36 = 2,78 %. Si lanzas 36 veces esperas unos seis 7, pero es normal que salgan 3 o 9. Si lanzas 10.000 veces esperas unos 1.667, y lo normal es quedar entre 15,9 % y 17,4 %. Pruébalo: elige «Suma de dos dados», toca la fila del 7 y lanza.",
  faq=[("Si salieron 5 caras seguidas, ¿ahora toca sello?", "No. La moneda no tiene memoria: en el próximo lanzamiento la probabilidad de cara sigue siendo 50 %. El porcentaje se acerca a la mitad porque los lanzamientos nuevos son muchísimos más, no porque la moneda «compense» lo que ya salió."),
       ("¿Por qué el porcentaje se acerca, pero la diferencia en veces no llega a cero?", "Porque son dos cosas distintas. En 100 lanzamientos puedes tener 5 caras de más (5 puntos de diferencia) y en 10.000 puedes tener 50 de más, que son solo 0,5 puntos. La diferencia en veces puede crecer mientras el porcentaje se hace más exacto."),
       ("¿Cómo lo uso en clases?", "Pide a cada estudiante que lance una moneda real 10 veces y anote sus caras. Junten los resultados del curso y compárenlos con la app en 10, 100 y 10.000 lanzamientos. Después jueguen «¿Qué es más probable?» votando a mano alzada antes de tocar la respuesta."),
       ("¿Qué tiene que ver esto con las rachas?", "Las rachas son normales en el azar: mira el dato «Racha más larga» después de lanzar 1.000 monedas. Por eso, en cualquier cosa con azar, pocos resultados dicen muy poco y una racha no permite predecir lo que viene.")]),
 dict(slug="fracciones-con-pizzas-ninos", grupo="Niños", nombre="Fracciones con pizzas (niños)",
  h1="Fracciones con pizzas: juego para aprender fracciones",
  corto="Corta la pizza, saca trozos y aprende fracciones: cuánta queda, cuánto servir y cuál es más grande. Con pistas, estrellas y hojas para imprimir.",
  desc="Juego gratis de fracciones para niños: corta la pizza, descubre qué fracción queda, sirve la porción justa y compara fracciones. Con pistas y hojas imprimibles.",
  intro="Las fracciones se entienden mejor cuando se pueden comer. En Explorar los niños cortan una pizza en 2 a 12 trozos, los sacan con el dedo y ven al tiro la fracción en números, en palabras y sus equivalentes. Después hay tres juegos: decir cuánta pizza queda, servir la porción que se pide y descubrir dónde hay más. Sin anuncios, sin registro y sin datos personales.",
  como=["El número de abajo (denominador) dice en cuántos trozos iguales se cortó la pizza.",
        "El número de arriba (numerador) dice cuántos de esos trozos hay.",
        "Fracciones equivalentes: 1/2, 2/4 y 4/8 son la misma cantidad de pizza, solo cambia el número de cortes.",
        "Si dos pizzas iguales tienen el mismo número de trozos servidos, hay más donde los trozos son más grandes, o sea, donde el número de abajo es más chico: 1/3 es más que 1/4.",
        "Fácil: pizzas de 2, 3, 4 y 6 trozos. Medio: hasta 10 trozos. Difícil: fracciones equivalentes y comparaciones con denominadores distintos, con pizzas de hasta 12 trozos.",
        "Cada juego tiene 10 preguntas. Cada acierto es una estrella y el récord por nivel se guarda en este equipo."],
  ejemplo="Una pizza se cortó en 8 trozos y quedan 6. La fracción es 6/8: abajo va el 8, porque se cuentan todos los trozos, también los que ya se comieron, y arriba va el 6. Un error típico es responder 6/2, comparando los que quedan con los que faltan. Además, 6 y 8 se pueden dividir por 2, así que 6/8 es lo mismo que 3/4: si la pizza se hubiera cortado en 4 trozos grandes, quedarían 3. Compruébalo en Explorar: la app parte justo con esa pizza y te muestra sus equivalentes, 3/4 y 9/12.",
  faq=[("¿Para qué edad es?", "Para niños de 8 a 11 años, más o menos de 3º a 5º básico. El nivel Fácil sirve para empezar con medios, tercios y cuartos; el Difícil, para quienes ya están viendo fracciones equivalentes."),
       ("¿Cómo lo uso en la sala de clases?", "Proyecta el modo Explorar en pantalla completa, corta la pizza y pide que digan la fracción en voz alta. Después jueguen «¿Cuál es más?» votando a mano alzada antes de tocar la respuesta. También puedes imprimir una hoja de ejercicios con sus respuestas en la segunda página."),
       ("¿Por qué en «¿Cuál es más?» a veces no se ven las pizzas?", "En Medio y Difícil primero hay que pensar solo con los números. Si el niño toca «Pista», aparecen las dos pizzas para comparar mirando, y al responder se muestran siempre."),
       ("¿Pide datos o tiene anuncios?", "No. No hay anuncios ni registro. Las estrellas y los récords se guardan solo en este navegador.")]),
 dict(slug="planificador-cuenta-de-fondeo", grupo="Trading", nombre="Planificador de cuenta de fondeo día a día",
  h1="Planificador de cuenta de fondeo: tu plan día a día",
  corto="Anota cómo cerró cada día y mira tu colchón, tu tope de pérdida para hoy, cuánto falta para la meta y si cumples la regla de consistencia.",
  desc="Planifica gratis tu cuenta de fondeo día a día: colchón antes del límite, tope de pérdida para hoy, meta diaria, drawdown fijo o móvil y regla de consistencia.",
  intro="Muchas evaluaciones de fondeo no se pierden por un mal sistema, sino por no saber cuánto espacio queda. Anota el resultado de cada día y el planificador te dice qué hacer mañana: cuánto puedes perder sin romper una regla, cuántas operaciones perdedoras aguantas y qué ritmo necesitas. Escribe las reglas de tu propia empresa; las que vienen puestas son solo un ejemplo.",
  como=["Piso = saldo que no puedes tocar. Fijo: cuenta − pérdida máxima. Móvil: saldo de cierre más alto − pérdida máxima (según la empresa, deja de subir al llegar al saldo inicial).",
        "Colchón = saldo actual − piso.",
        "Tope para hoy = riesgo por operación × pérdidas que te permites en el día. Si ese monto toca el límite diario o el piso, la app baja el número de operaciones.",
        "Ritmo necesario = lo que falta para la meta ÷ días que quedan en tu plan.",
        "Consistencia: si tu mejor día no puede pasar de un % de la ganancia total, la meta efectiva es la mayor entre el objetivo y mejor día ÷ ese %.",
        "Semáforo rojo: aguantas menos de 5 pérdidas seguidas, necesitas más de 3 R por día o una sola pérdida rompe una regla. Amarillo: menos de 8 pérdidas, más de 1,5 R por día o hay que bajar las operaciones de hoy. Verde: el resto.",
        "Se calcula con el resultado de cierre de cada día. No ve lo que pasó dentro del día."],
  ejemplo="Cuenta de US$50.000, objetivo US$3.000, pérdida máxima US$2.000 móvil al cierre y riesgo de US$150 por operación. En cinco días cerraste +320, −150, +450, −300 y +280: llevas US$600 y el saldo es US$50.600. Tu cierre más alto fue US$50.620, así que el piso subió a US$48.620 y el colchón es US$1.980: aguantas 13 pérdidas seguidas de US$150. Faltan US$2.400 y te quedan 15 de los 20 días del plan: US$160 por día, cerca de 1,07 R. Con 2 pérdidas permitidas, tu tope para hoy es US$300.",
  faq=[("¿Qué tipo de pérdida máxima tengo que elegir?", "El que diga el reglamento de tu cuenta. «Fija» no se mueve nunca. «Móvil al cierre» sube cuando cierras un día con un nuevo saldo máximo y nunca baja. Si tu empresa usa pérdida móvil en tiempo real, que cuenta también la ganancia abierta que no cerraste, el piso verdadero puede estar más arriba que el de esta app: confía siempre en el panel de tu empresa."),
       ("¿Qué es la regla de consistencia?", "Algunas empresas no aceptan que casi toda la ganancia venga de un solo día. Si el máximo es 50 % y tu mejor día fue de US$2.000, necesitas al menos US$4.000 en total aunque el objetivo sea US$3.000. La app recalcula la meta sola. Si tu cuenta no tiene esa regla, pon 0."),
       ("¿Tengo que llegar al ritmo diario todos los días?", "No. Es un promedio para saber si el plan es realista, no una cuota. Habrá días sin entradas y días perdedores. Si el ritmo sube mucho, lo sano es darse más días cuando la evaluación lo permite, no aumentar el riesgo."),
       ("¿Usar el planificador asegura pasar la evaluación?", "No. Solo ordena los números. El resultado depende de tu sistema, tu disciplina y el mercado. Operar tiene riesgo, y también puedes perder lo que pagaste por la evaluación.")]),
 dict(slug="fondo-de-emergencia-cuantos-meses", grupo="Finanzas", nombre="Fondo de emergencia: cuántos meses tengo cubiertos",
  h1="Fondo de emergencia: ¿cuántos meses tienes cubiertos?",
  corto="Descubre cuánto te dura tu ahorro si te quedas sin sueldo, qué gastos podrías recortar y cuánto guardar al mes para llegar a tu meta.",
  desc="Calcula gratis cuántos meses te dura tu fondo de emergencia si te quedas sin sueldo, qué gastos recortar, cuánto te falta para tu meta y cuándo llegarías.",
  intro="Si mañana dejara de llegar tu sueldo, ¿cuánto tiempo podrías pagar tus cuentas? Anota tu ahorro y tus gastos, decide qué recortarías en una emergencia y mira tus meses cubiertos. Después prueba qué pasa si además se echa a perder el auto o el refrigerador, y elige tu próxima meta.",
  como=["Gasto de emergencia = gastos marcados «Igual» + la mitad de los marcados «Mitad». Los marcados «Corto» no suman.",
        "Lo que tu ahorro paga cada mes = gasto de emergencia − ingresos que seguirían llegando.",
        "Meses cubiertos = (ahorro total − imprevisto) ÷ lo que tu ahorro paga cada mes. Los días se cuentan con meses de 30 días y se redondea hacia abajo.",
        "Meta = meses que quieres cubrir × lo que tu ahorro paga cada mes.",
        "Tiempo para llegar = lo que falta ÷ lo que guardas al mes, redondeado hacia arriba.",
        "El imprevisto se paga primero con el dinero que puedes sacar hoy mismo. No se suman intereses ni se ajusta por inflación."],
  ejemplo="Tienes $900.000 a mano y $600.000 en un depósito a plazo: $1.500.000 en total. Hoy gastas $825.000 al mes, pero en una emergencia cortarías salidas y suscripciones y bajarías el transporte a la mitad, así que quedarías en $685.000. Tu fondo dura 2 meses y 5 días; sin recortar nada, 1 mes y 24 días. Para cubrir 3 meses necesitas $2.055.000: te faltan $555.000 y, guardando $80.000 al mes, llegas en 7 meses. Si además se rompe el auto ($300.000), el fondo baja a 1 mes y 22 días.",
  faq=[("¿Cuántos meses debería tener?", "Una referencia muy usada es entre 3 y 6 meses de gastos básicos. Si trabajas a honorarios, tienes ingresos que cambian mucho o de ti dependen otras personas, conviene acercarse a 6 o más. Si recién partes, apunta primero a 1 mes: es la parte que más se nota."),
       ("¿Dónde guardo el fondo de emergencia?", "En un lugar seguro y fácil de sacar, separado de la cuenta con la que pagas el día a día. Una idea es dejar al menos 1 mes disponible al instante y el resto donde gane algo de interés, sabiendo cuántos días demora el rescate. No es dinero para trading ni para inversiones que puedan caer justo cuando lo necesitas."),
       ("¿Qué pongo en «ingresos que seguirían llegando»?", "Lo que entraría igual a la casa aunque pierdas tu trabajo: el sueldo de tu pareja, un arriendo o una pensión. Si tienes contrato, el seguro de cesantía puede ayudar por algunos meses: revisa tu saldo y los requisitos en afc.cl. Si no estás seguro de un monto, déjalo en 0 y tendrás un cálculo más prudente."),
       ("¿Ahorro primero o pago mis deudas?", "Muchas personas juntan primero un colchón pequeño, cercano a 1 mes, para no volver a usar la tarjeta con cada imprevisto. Después ponen más fuerza en las deudas caras y luego completan el fondo. En la app «Plan para salir de deudas» puedes ordenar esa parte.")]),
 dict(slug="tienda-monedas-y-vuelto-ninos", grupo="Niños", nombre="La tienda: comprar y dar vuelto (niños)",
  h1="La tienda: juego para aprender a pagar y dar el vuelto",
  corto="Compra, paga con monedas y billetes chilenos y calcula el vuelto. Tres juegos, pistas, hojas y dinero de juguete para imprimir.",
  desc="Juego gratis para niños: compra en la tienda, paga con monedas y billetes chilenos y aprende a dar el vuelto. Con pistas, hojas y dinero para imprimir.",
  intro="Pagar, contar monedas y revisar el vuelto son matemáticas que se usan todos los días. En esta tienda los niños llenan la canasta, pagan tocando monedas y billetes, y también se ponen detrás de la caja para dar el vuelto. Si se equivocan, la app les muestra cómo contar paso a paso. Sin anuncios, sin registro y sin datos personales.",
  como=["Ir de compras: eliges productos, pagas y descubres el vuelto. Es libre, sin puntaje.",
        "Paga justo: arma el total exacto con monedas y billetes.",
        "¿Cuánto vuelto?: elige la respuesta correcta entre cuatro.",
        "Da el vuelto: atiendes la caja y entregas el vuelto con dinero.",
        "Vuelto = lo que pagan − el total de la compra.",
        "Fácil: precios de $100 en $100 y pagos de hasta $1.000. Medio: hasta $5.000, con monedas de $50. Difícil: hasta $20.000, con monedas de $10; hay que sumar los productos y el dinero de la mesa sin ayuda.",
        "Cada juego tiene 8 compras. Al armar dinero hay dos intentos por compra. Cada acierto es una estrella y el récord se guarda en este equipo.",
        "Los precios son inventados para practicar."],
  ejemplo="En nivel Medio compras un jugo de $650 y un chocolate de $1.200: el total es $1.850. Pagas con un billete de $5.000. En vez de restar, cuenta hacia adelante: de $1.850 a $1.900 hay $50, a $2.000 hay $100 más y a $5.000 hay $3.000 más. Suma los saltos: $50 + $100 + $3.000 = $3.150. Ese es el vuelto, y se puede entregar con 4 piezas: un billete de $2.000, uno de $1.000, una moneda de $100 y una de $50. Pruébalo en Ir de compras.",
  faq=[("¿Para qué edad es?", "Para niños de 6 a 11 años, más o menos de 1º a 5º básico. En Fácil basta con contar de 100 en 100. En Difícil hay que sumar dos o tres precios y calcular el vuelto de un billete grande."),
       ("¿Por qué enseña a contar hacia adelante?", "Porque es más fácil que restar con muchas reservas. Se parte del precio y se va saltando a números redondos hasta llegar a lo que pagaron. El vuelto es la suma de los saltos, y sirve para hacerlo mentalmente en un negocio de verdad."),
       ("¿Cómo lo uso en la sala de clases?", "Proyecta Ir de compras en pantalla completa, arma una compra con el curso y pide el vuelto antes de tocar «Ver el vuelto». Después imprime el dinero de juguete, recórtenlo y armen una tienda por grupos: unos compran y otros atienden la caja."),
       ("¿Por qué no hay monedas de $1 y $5?", "Porque en Chile dejaron de fabricarse y ya casi no se usan. Por eso todos los precios de la app terminan en cero."),
       ("¿Pide datos o tiene anuncios?", "No. No hay anuncios ni registro. Las estrellas y los récords se guardan solo en este navegador.")]),
 dict(slug="riesgo-fijo-vs-martingala", grupo="Trading", nombre="Riesgo fijo vs. martingala",
  h1="Riesgo fijo vs. martingala: por qué doblar después de perder quiebra cuentas",
  corto="Dos cuentas con la misma suerte: una arriesga siempre igual y la otra dobla al perder. Juega y mira cuál aguanta.",
  desc="Simulador gratis de martingala: compara doblar después de perder con arriesgar siempre lo mismo y mira cuántas cuentas se quedan sin plata en 1.000 intentos.",
  intro="Doblar después de cada pérdida parece infalible: basta una ganada para recuperar todo. El problema es la racha mala. Aquí dos cuentas viven exactamente la misma suerte, una con riesgo fijo y otra con martingala. Juega operación por operación, fuerza pérdidas para ver cómo crece la apuesta y revisa qué pasa cuando lo intentan 1.000 cuentas.",
  como=["Riesgo fijo: cada operación arriesga lo mismo, el porcentaje que elegiste del capital inicial.",
        "Martingala: parte con ese mismo monto, lo multiplica después de cada pérdida y vuelve al inicio cuando gana.",
        "Si aciertas, ganas el monto arriesgado × la ganancia elegida. Si fallas, pierdes el monto arriesgado.",
        "«Sin plata para seguir» = el saldo ya no alcanza para el riesgo que pide el plan. Ahí la cuenta deja de operar.",
        "Pérdida acumulada al doblar = monto inicial × (2^pérdidas − 1).",
        "La probabilidad de la racha se calcula de forma exacta. Las 1.000 cuentas son azar: el resultado cambia un poco cada vez.",
        "Es un modelo simple: no incluye comisiones, deslizamiento ni margen, que en la vida real empeoran la martingala."],
  ejemplo="Con US$10.000, un riesgo inicial de 1 % y doblando al perder, las apuestas son US$100, 200, 400, 800, 1.600 y 3.200. Después de 6 pérdidas seguidas la martingala perdió US$6.300 (63 % de la cuenta), le quedan US$3.700 y la siguiente pide US$6.400: no alcanza. La cuenta de riesgo fijo, con las mismas 6 pérdidas, tiene US$9.400. Con 50 % de acierto, la probabilidad de ver una racha así en 200 operaciones es 80,1 %.",
  faq=[("¿Qué es la martingala en trading?", "Es aumentar el tamaño después de cada pérdida, normalmente al doble, para recuperar todo con una sola ganada. Viene de los juegos de azar. También aparece disfrazada: abrir más contratos «para recuperar» o seguir agregando a una posición perdedora sin stop."),
       ("¿Por qué a algunos les funciona por un tiempo?", "Porque casi todas las rachas son cortas. La cuenta sube de a poco y parece un sistema ganador, hasta que una racha larga se lleva la ganancia de meses y buena parte del capital. En el paso 3 verás cuentas que terminan ganando: el problema es cuántas no llegan."),
       ("¿Y si empiezo con un riesgo muy pequeño?", "Aguantas más pérdidas seguidas, pero no eliminas el problema. Cada vez que divides el riesgo inicial por dos, soportas más o menos una pérdida extra. Pruébalo: baja de 1 % a 0,5 % y mira la escalera."),
       ("¿El riesgo fijo asegura ganar?", "No. Si tu sistema pierde a la larga, también pierde con riesgo fijo, solo que más lento y con tiempo para darte cuenta. Lo que hace es evitar que una sola racha acabe con la cuenta. Operar siempre tiene riesgo.")]),
 dict(slug="regla-de-tres-y-porcentajes", grupo="Niños", nombre="Regla de tres y porcentajes (colegio)",
  h1="Regla de tres y porcentajes: resuelve, entiende y practica",
  corto="Resuelve regla de tres directa, inversa y porcentajes con dibujo y paso a paso. Trae tres juegos y hojas para imprimir.",
  desc="Regla de tres directa e inversa y porcentajes para el colegio: paso a paso con dibujos, tres juegos para practicar y hojas con respuestas para imprimir.",
  intro="¿Cuánto cuestan 8 cuadernos si 3 valen $4.500? ¿Cuánto pagas con 20 % de descuento? Escribe los números de tu tarea y mira el resultado con un dibujo y la explicación paso a paso. Después practica con problemas nuevos: hay pistas, dos intentos y estrellas. Sin anuncios, sin registro y sin datos personales.",
  como=["Regla de tres directa: si una cantidad sube, la otra también. x = C × B ÷ A.",
        "Regla de tres inversa: si una cantidad sube, la otra baja. x = A × B ÷ C.",
        "P % de un número = número × P ÷ 100.",
        "Qué porcentaje es una parte del total = parte × 100 ÷ total.",
        "El total, si conoces una parte = parte × 100 ÷ P.",
        "Aumento: número × (100 + P) ÷ 100. Descuento: número × (100 − P) ÷ 100.",
        "Si el resultado tiene muchos decimales, se redondea a 4 y se muestra con el signo ≈.",
        "Cada juego tiene 10 preguntas y tres niveles. En los de calcular hay dos intentos por pregunta. El récord se guarda solo en este equipo."],
  ejemplo="Si 3 cuadernos cuestan $4.500, ¿cuánto cuestan 8? Más cuadernos es más dinero, así que es directa: 8 × 4.500 = 36.000 y 36.000 ÷ 3 = 12.000. Los 8 cuadernos cuestan $12.000. En cambio, si 4 pintores demoran 6 días, 8 pintores demoran menos, así que es inversa: 4 × 6 = 24 y 24 ÷ 8 = 3 días. Y si una mochila de $25.000 tiene 20 % de descuento, te rebajan $5.000 y pagas $20.000.",
  faq=[("¿Cómo sé si es directa o inversa?", "Pregúntate: si la primera cantidad sube, ¿qué pasa con la otra? Si también sube, es directa (más pan, más dinero). Si baja, es inversa (más pintores, menos días). Practica solo eso en el juego «¿Directa o inversa?»."),
       ("¿Siempre se puede usar la regla de tres?", "No. Solo sirve si al duplicar una cantidad la otra se duplica o queda en la mitad. La edad y la estatura, por ejemplo, no funcionan así: a los 20 años nadie mide el doble que a los 10. En el nivel Difícil aparecen estos casos."),
       ("¿Para qué cursos sirve?", "Más o menos desde 6º básico, cuando se ven razones y porcentajes, hasta la enseñanza media. El nivel Fácil también sirve para partir antes con 10 %, 25 % y 50 %."),
       ("¿Cómo lo uso en la sala de clases?", "Proyecta Resolver en pantalla completa, escribe un problema del curso y pregunta si es directa o inversa antes de elegir. Después imprime una hoja: trae ejercicios distintos cada vez y una página con las respuestas."),
       ("¿Cómo escribo los decimales?", "Con coma, como en el cuaderno: 2,5. El punto sirve para los miles: 4.500. Si escribes 2.5, la app también lo entiende como dos y medio.")]),
 dict(slug="mayor-menor-igual-pares-impares-ninos", grupo="Niños", nombre="Mayor, menor e igual, par e impar (niños)",
  h1="Mayor, menor e igual, par e impar: juego para niños",
  corto="Compara grupos, ayuda al pelícano a elegir el signo y arma parejas para saber si es par o impar. Con voz, pistas y hojas para imprimir.",
  desc="Juego gratis para preescolar y 1º básico: dónde hay más, signos mayor, menor e igual, y números pares e impares. Con dibujos, pistas y hojas para imprimir.",
  intro="Antes de escribir un signo, los niños necesitan ver quién tiene más. Aquí ponen las cosas una al lado de otra y descubren cuáles sobran, ayudan a un pelícano que siempre abre el pico hacia donde hay más y arman parejas de baile para saber si un número es par o impar. Sin anuncios, sin registro y sin datos personales.",
  como=["Mayor, menor o igual: se juntan uno con uno. Donde sobran, hay más; si no sobra ninguno, hay lo mismo.",
        "El signo: el pico abierto apunta al número mayor. 7 > 4 se lee «7 es mayor que 4» y 4 < 7 se lee «4 es menor que 7».",
        "Par: todos tienen pareja. Impar: uno queda solo.",
        "Fácil: hasta 5 (hasta 6 en par o impar), con dibujos. Medio: hasta 10. Difícil: números hasta 20, sin dibujos; la pista los muestra.",
        "Cada juego tiene 8 preguntas. Cada acierto es una estrella y el récord por nivel se guarda en este equipo."],
  ejemplo="En Explorar la app parte con 7 manzanas arriba y 4 abajo. Al juntarlas una con una, 4 encuentran compañera y sobran 3 arriba, que quedan en amarillo: 7 es mayor que 4, y el pelícano abre el pico hacia el 7. Más abajo se arman las parejas: con 7 se hacen 3 parejas y una queda sola, así que 7 es impar; con 4 se hacen 2 parejas justas, así que 4 es par.",
  faq=[("¿Para qué edad es?", "Para niños de 4 a 7 años, más o menos: prekínder, kínder y 1º básico. Los más chicos pueden partir con «¿Dónde hay más?» en Fácil, que se juega tocando los dibujos."),
       ("¿Sirve si todavía no sabe leer?", "Sí, con un poco de compañía al principio. Si tu celular o computador tiene instalada una voz en español, la app lee las preguntas en voz alta y aparece el botón «Escuchar» para repetirlas. Si no la tiene, léelas tú en voz alta."),
       ("¿Cómo lo uso en la sala de clases?", "Proyecta Explorar en pantalla completa y pide que voten con la mano antes de mostrar la respuesta. También funciona con el cuerpo: que el curso forme parejas de verdad y vean si alguien queda solo. Después imprime una hoja; trae las respuestas en la segunda página."),
       ("¿Por qué confunden los signos > y <?", "Porque se parecen y solo cambia hacia dónde miran. Ayuda preguntar siempre lo mismo: «¿dónde hay más?», y recién ahí abrir el pico para ese lado. El nombre del signo viene después."),
       ("¿Pide datos o tiene anuncios?", "No. No hay anuncios ni registro. Las estrellas y los récords se guardan solo en este navegador.")]),
 dict(slug="generador-plan-de-trading", grupo="Trading", nombre="Generador de plan de trading",
  h1="Generador de plan de trading para imprimir",
  corto="Arma tu plan en 4 pasos, descubre si tus reglas se contradicen, imprímelo en una hoja y úsalo como lista antes de cada operación.",
  desc="Crea gratis tu plan de trading en 4 pasos: horario, riesgo, reglas de entrada y disciplina. Revisa si es coherente, imprímelo y úsalo antes de cada operación.",
  intro="Un plan sirve si es corto, tiene números y lo miras antes de entrar. Responde 4 pasos y la app escribe el tuyo, calcula tus límites en dólares y te avisa si alguna regla choca con otra. Después imprímelo o usa la pestaña «Hoy opero» para marcar tu lista y saber cuándo tu propio plan dice que pares. Los valores que vienen puestos son solo un ejemplo.",
  como=["1R = cuenta × riesgo por operación. Es lo máximo que aceptas perder en una operación.",
        "Contratos = 1R ÷ (stop en puntos × valor del punto), redondeado hacia abajo.",
        "Tope del día y de la semana en dólares = tope en R × 1R.",
        "Acierto mínimo para no perder = 1 ÷ (1 + objetivo en R), sin contar comisiones.",
        "10 pérdidas seguidas = 1 − (1 − riesgo)^10, porque el riesgo se calcula sobre lo que va quedando.",
        "«Hoy opero» dice que pares al llegar al máximo de operaciones, al tope del día, al tope de la semana o a tus pérdidas seguidas. Usa la hora de tu equipo."],
  ejemplo="Cuenta de US$10.000 en MGC (micro oro, US$10 por punto) con riesgo de 0,5 %: 1R son US$50. Con un stop de 5 puntos, cada contrato arriesga US$50, así que el plan permite 1 contrato. Con un tope de 2R al día y 5R a la semana, dejas de operar si pierdes US$100 en el día o US$250 en la semana. Buscando 2R, necesitas acertar más de 33,3 % de las veces para no perder, antes de comisiones. Y una racha de 10 pérdidas seguidas bajaría la cuenta 4,9 %.",
  faq=[("¿Qué debe tener un plan de trading?", "Lo mínimo es qué operas, en qué horario, cuánto arriesgas, qué tiene que pasar para entrar, dónde sales y cuándo dejas de operar. Si una regla no se puede responder con sí o no, escríbela de nuevo más concreta."),
       ("¿Qué riesgo por operación pongo?", "Depende de tu cuenta y de cuánto aguantas perder. Muchos traders usan 1 % o menos. La app te avisa cuando pasas de 1 % y con más fuerza sobre 2 %, porque las rachas malas pegan mucho más rápido."),
       ("¿A qué hora abre Nueva York en Chile?", "La bolsa abre a las 9:30 de Nueva York. En Chile continental suele ser a las 11:30 en pleno verano, a las 9:30 en pleno invierno y a las 10:30 en los meses en que solo uno de los dos países cambió la hora. Confírmalo antes de escribir tu horario."),
       ("¿Tener un plan asegura ganar?", "No. El plan ordena tus decisiones y limita cuánto puedes perder en un mal día, pero el resultado depende de tu sistema y del mercado. Operar tiene riesgo de pérdida. Si estás partiendo, prueba tu plan primero en una cuenta demo.")]),
 dict(slug="graficador-de-funciones-recta-parabola", grupo="Matemáticas", nombre="Graficador de funciones: recta y parábola",
  h1="Graficador de funciones: recta y parábola",
  corto="Mueve los números y mira cómo cambia el gráfico. Con vértice, cortes, tabla, un desafío para adivinar la función y hojas para imprimir.",
  desc="Grafica gratis rectas y parábolas para el colegio: pendiente, cortes con los ejes, vértice, tabla de valores y pasos. Con desafíos y hojas para imprimir.",
  intro="Una función se entiende mejor cuando la ves moverse. Desliza los controles y mira cómo la recta se inclina o la parábola se abre. La app marca los puntos importantes, muestra los pasos y arma la tabla de valores. Cuando te sientas listo, prueba el desafío: ves el gráfico y tienes que descubrir la función.",
  como=["Recta: y = mx + n. La m es la pendiente (cuánto sube por cada paso a la derecha) y la n es donde corta al eje Y.",
        "Corte de la recta con el eje X = −n ÷ m. Si m = 0, la recta es horizontal.",
        "Parábola: y = ax² + bx + c. Si a es positiva se abre hacia arriba; si es negativa, hacia abajo. Corta al eje Y en c.",
        "Vértice: x = −b ÷ (2a). La y se obtiene reemplazando esa x en la función.",
        "Cortes de la parábola con el eje X: x = (−b ± √(b² − 4ac)) ÷ (2a). Si b² − 4ac es negativo, no hay cortes.",
        "Desafío: 5 gráficos. Ganas 3 estrellas si aciertas al primer intento, 2 al segundo y 1 al tercero."],
  ejemplo="Con y = 2x − 4, la recta corta al eje Y en (0, −4) y sube 2 por cada paso a la derecha, así que corta al eje X en (2, 0). Con la parábola y = x² − 4x + 3, el vértice está en (2, −1): es el punto más bajo. Como b² − 4ac = 16 − 12 = 4, hay dos cortes con el eje X: (1, 0) y (3, 0). Al eje Y lo corta en (0, 3).",
  faq=[("¿Para qué cursos sirve?", "La recta se ve más o menos desde 8º básico y la parábola en 2º medio. También sirve para repasar antes de una prueba o de la PAES."),
       ("¿Cómo escribo decimales, fracciones y negativos?", "Los decimales con coma, como 0,5. También puedes escribir una fracción, como 1/2 o −3/4. Si tu teclado no muestra el signo menos, usa el botón − o la barra."),
       ("¿Qué pasa si a vale 0 en la parábola?", "Desaparece el x² y queda una recta. La app te avisa y la muestra igual, para que veas el cambio."),
       ("¿Cómo lo uso en la sala de clases?", "Proyecta el gráfico en pantalla completa y pregunta qué va a pasar antes de mover un número. Con «Dejar marcada» puedes comparar dos funciones. Después imprime una hoja: trae 4 funciones para graficar y las respuestas en la segunda página.")]),
 dict(slug="mi-alcancia-meta-de-ahorro-ninos", grupo="Niños", nombre="Mi alcancía: meta de ahorro (niños)",
  h1="Mi alcancía: aprende a ahorrar para una meta",
  corto="Elige tu meta, llena el chanchito y descubre el dibujo escondido. Con desafíos de ahorro y hojas para colorear.",
  desc="App gratis para niños: elige una meta, llena la alcancía y descubre un dibujo mientras ahorras. Con desafíos de matemáticas y hojas para imprimir y colorear.",
  intro="Ahorrar es más fácil cuando se ve cómo avanza. Los niños eligen una meta, anotan el dinero que guardan en su alcancía de verdad y el chanchito se va llenando. Cada parte ahorrada destapa un pedacito del dibujo escondido. También hay desafíos para calcular cuánto falta y cuántas semanas tomará. Sin anuncios, sin registro y sin datos personales.",
  como=["Elige tu meta: escoges un dibujo, escribes cuánto cuesta y cuánto puedes guardar cada semana.",
        "Mi alcancía: toca una moneda o un billete cada vez que guardes dinero de verdad. Si te equivocas, toca Deshacer.",
        "El dibujo tiene 20 piezas. Cada pieza se destapa al juntar una veinteava parte de la meta (5 %).",
        "Lo que falta = precio de la meta − dinero guardado.",
        "Semanas = lo que falta ÷ lo que guardas cada semana. Si no da justo, se cuenta una semana más.",
        "Desafíos: 8 preguntas en tres niveles. Cada acierto es una estrella y el récord se guarda en este equipo.",
        "Los precios son inventados: cámbialos por los de verdad."],
  ejemplo="Quieres una pelota de $10.000 y guardas $1.000 cada semana. Como 10.000 ÷ 1.000 = 10, la compras en 10 semanas. Si guardas la mitad, $500, demoras 20 semanas; si guardas el doble, $2.000, solo 5. Cuando ya tienes $2.500 en la alcancía, el dibujo muestra 5 de sus 20 piezas, te faltan $7.500 y quedan 8 semanas: en 7 semanas más juntas $7.000, que todavía no alcanza.",
  faq=[("¿Para qué edad es?", "Para niños de 5 a 11 años. Los más chicos pueden llenar el chanchito y destapar el dibujo con un adulto. Los desafíos en Fácil usan números hasta $1.000 y en Difícil hay que pensar en dos pasos."),
       ("¿La app guarda dinero de verdad?", "No. Es un registro para acompañar la alcancía de la casa: el niño guarda la moneda de verdad y después la anota aquí."),
       ("¿Cómo lo uso en la sala de clases?", "Inventen una meta del curso, con dinero imaginario, y proyecten la alcancía en pantalla completa. Cada semana alguien pasa a poner la moneda y todos calculan cuánto falta. También puedes imprimir la hoja para colorear y la hoja de desafíos, que trae las respuestas aparte."),
       ("¿Se pierde lo que anoté si cierro la página?", "No, queda guardado en este navegador. Si borras los datos del navegador o usas otro equipo, parte de cero. Para no depender del equipo, usa también la hoja para colorear."),
       ("¿Pide datos o tiene anuncios?", "No. No hay anuncios ni registro, y no se pide el nombre del niño.")]),
]

def app_page(a):
    frag = open(os.path.join(ROOT, "_build", "apps", a["slug"] + ".html"), encoding="utf-8").read()
    otras = [x for x in APPS if x["slug"] != a["slug"]][:5]
    faq_ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": r}} for q, r in a["faq"]]}
    body = f"""<section class="band"><div class="wrap">
<div class="crumbs"><a href="index.html">Inicio</a> › <a href="index.html#apps">Apps</a></div>
<h1>{E(a["h1"])}</h1>
<p class="lead">{E(a["intro"])}</p>
<div class="calc app" data-app="{a["slug"]}">{frag}</div>
<p class="note">Todo se calcula en tu navegador. Tus datos no salen de tu equipo.</p></div></section>
<section class="band alt"><div class="wrap text">
<h2>Cómo funciona</h2>
<div class="formula">{"<br>".join(E(x) for x in a["como"])}</div>
<h2>Ejemplo</h2>
<p>{E(a["ejemplo"])}</p>
<h2>Preguntas frecuentes</h2>
{"".join(f"<details><summary>{E(q)}</summary><p>{E(r)}</p></details>" for q, r in a["faq"])}
<h2>Más apps</h2>
<div class="related"><a href="app/">RACHS Trader (bitácora en tu celular)</a>{"".join(f'<a href="{x["slug"]}.html">{E(x["nombre"])}</a>' for x in otras)}</div>
</div></section>
{ESCUELAS if a["grupo"] == "Niños" else (PROD if a["grupo"] == "Trading" else "") + ACAD}"""
    return page(f'{a["nombre"]} | App gratis', a["desc"], body, a["slug"], faq_ld,
                f'App web gratis: {a["nombre"].lower()}. {a["desc"]}', js=f'js/apps/{a["slug"]}.js', ninos=a["grupo"] == "Niños")

ESCUELAS = """<section class="band acad"><div class="wrap">
<div><h2>Gratis para colegios, escuelas y familias</h2>
<p>Úsalo en la sala con el proyector o en las tablets, e imprime hojas de ejercicios con respuestas. Sin anuncios ni registro. ¿Eres profesor y quieres un tema nuevo? Escríbenos.</p></div>
<div><a class="cta" href="sobre.html#contacto">Contactar</a></div>
</div></section>"""

def card(c):
    return f'<a class="card" href="{c["slug"]}.html"><b>{E(c["nombre"])}</b><span>{E(c["corto"])}</span></a>'

def index():
    feat = CALCS[0]
    tr = [c for c in CALCS if c["grupo"] == "Trading"]
    fi = [c for c in CALCS if c["grupo"] != "Trading"]
    body = f"""<section class="band"><div class="wrap hero">
<div><h1>Calculadoras para traders y para tu dinero en Chile</h1>
<p class="lead">Tamaño de posición, riesgo en R, interés compuesto, IVA, UF, créditos, sueldo líquido, finiquito y más. Gratis, rápidas y explicadas en simple.</p>
<p class="note">Prueba aquí mismo la más usada: cuántos contratos de futuros operar según tu riesgo.</p>
<p><a href="{feat["slug"]}.html">Ver la explicación completa →</a></p></div>
{widget(feat)}</div></section>
<section class="band alt" id="trading"><div class="wrap"><h2>Trading</h2><div class="grid">{"".join(card(c) for c in tr)}</div></div></section>
{PROD}
<section class="band" id="finanzas"><div class="wrap"><h2>Finanzas y Chile</h2><div class="grid">{"".join(card(c) for c in fi)}</div></div></section>
<section class="band alt" id="apps"><div class="wrap"><h2>Apps</h2><div class="grid"><a class="card" href="app/"><b>RACHS Trader</b><span>Bitácora de trading, calculadoras, noticias y sesiones del mercado. Se instala en tu celular.</span></a>{"".join(card(a) for a in APPS)}</div></div></section>
{ACAD}"""
    return page(f"{SITE}: calculadoras de trading y finanzas en Chile",
                "Calculadoras gratis de trading (tamaño de posición, lotaje, riesgo-beneficio, drawdown) y de finanzas en Chile (IVA, UF, crédito, sueldo líquido, finiquito, vacaciones).",
                body, "", {"@context": "https://schema.org", "@type": "WebSite", "name": SITE},
                "Sitio de calculadoras gratis en español para traders y para finanzas personales en Chile, con una calculadora de contratos de futuros en la portada y tarjetas hacia las demás. Diseño gris aluminio con negro y dorado.")

def sobre():
    body = """<section class="band"><div class="wrap text">
<h1>Sobre nosotros</h1>
<p class="lead">Calculadoras RACHS es un proyecto de RACHS Trading Academy, desde Puerto Montt, Chile.</p>
<p>Creamos calculadoras simples y explicadas para que cualquier persona pueda tomar decisiones con números claros: cuánto arriesgar en una operación, cuánto crece un ahorro o cuánto cuesta de verdad un crédito.</p>
<h2 id="academia">RACHS Trading Academy</h2>
<p>Enseñamos trading de oro y futuros con un método basado en niveles de precio, gestión del riesgo en R y disciplina. El trading tiene riesgo: nunca garantizamos ganancias.</p>
<p>Para registrar y medir tus operaciones creamos la <a href="https://pay.hotmart.com/J108931428R" target="_blank" rel="noopener"><b>Bitácora de Trading RACHS</b></a> (plantilla Excel + guía PDF).</p>
<p>Mira nuestras clases gratis en el canal de YouTube <a href="https://www.youtube.com/@RACHSTradingAcademy" target="_blank" rel="noopener"><b>RACHS Trading Academy</b></a>.</p>
<h2 id="contacto">Contacto</h2>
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
for a in APPS:
    files[a["slug"] + ".html"] = app_page(a)
for name, content in files.items():
    with open(os.path.join(ROOT, name), "w", encoding="utf-8") as fh:
        fh.write(content)
if DOMINIO:
    urls = "".join(f"<url><loc>{DOMINIO}/{'' if n == 'index.html' else n}</loc></url>" for n in files) + f"<url><loc>{DOMINIO}/app/</loc></url>"
    with open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8") as fh:
        fh.write('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls + '</urlset>')
print("Páginas generadas:", len(files))
