# Fábrica de calculadoras RACHS

Cómo se agrega una calculadora nueva al sitio. La sigue Claude cada vez que la fábrica trabaja.

## Receta (4 pasos)

1. **Fórmula:** en `js/calc.js`, dentro del objeto `C`, agrega una función nueva, por ejemplo `apv(v) { ... }`.
   - `v` trae los valores del formulario. Los números llegan como número y los textos de un `select` como texto.
   - Debe devolver `{big: [resultado, etiqueta], rows: [[texto, valor], ...], bars: [[texto, 0..1, valor], ...], msg: [texto, 'good'|'bad'|'']}`.
   - Usa los formatos `clp()`, `usd()`, `pct()` y `n()`. Si faltan datos, devuelve `big: ['—', '']` y un `msg` que explique qué falta.
2. **Página:** en `_build/gen.py`, agrega un `dict(...)` al final de la lista `CALCS`. Tiene que llevar todos estos campos:
   - `slug` (el nombre de la página, con las palabras que la gente busca en Google);
   - `calc` (el nombre de la función);
   - `grupo` (`Trading`, `Finanzas` o `Chile`);
   - `nombre`, `h1`, `corto` y `desc` (de 150 a 160 caracteres);
   - `inputs`;
   - `intro`, `como`, `ejemplo` (con números que den exactamente lo mismo que la calculadora) y `faq` (2 a 4 preguntas).
3. **Generar y probar:**
   ```bash
   python3 _build/gen.py
   ```
   ```bash
   node _build/probar.js
   ```
   La prueba revisa todas las calculadoras con sus valores por defecto. Todas deben decir **OK**.
4. **Marcar en la cola** (abajo) la calculadora como hecha `[x]`, hacer commit y push a `main`. GitHub Pages publica solo en unos minutos.

## Reglas

- Todo el texto va en español de Chile, simple y claro.
- Nada de promesas de ganancias. El trading siempre se presenta con su riesgo.
- Los valores que cambian (UF, UTM, ingreso mínimo, tasas) van como campo editable, con una nota que diga dónde revisarlos.
- No tocar los datos de contacto, la sección de la Bitácora (PROD, enlace de Hotmart), la etiqueta de Google, `sitemap.xml` a mano ni el archivo `google8951fd7ede5c2797.html` (**nunca borrarlo**).
- No tocar la carpeta `app/` (la app RACHS Trader) ni la carpeta `panel/` (panel privado de Rony): no son generadas por `gen.py` y no van en el sitemap.
- No mencionar a terceras personas ni a otras academias.
- No copiar textos de otros sitios: cada página lleva texto propio y útil.

## Cola de calculadoras

Se hacen en orden, 2 por vez.

- [x] Finiquito Chile
- [x] Vacaciones proporcionales Chile
- [x] Gratificación legal Chile
- [x] Ganancia o pérdida en futuros
- [x] Racha de pérdidas en trading
- [x] Porcentajes
- [x] APV régimen A y B (bonificación fiscal 15 % vs. rebaja de impuesto)
- [x] Horas extra Chile (recargo 50 %)
- [x] Valor del pip / punto por instrumento (forex, oro, índices)
- [x] Objetivo de cuenta de fondeo (días y ganancia diaria necesaria)
- [x] Conversor dólar a pesos chilenos (valor editable)
- [x] Descuento y precio final
- [x] Ahorro para una meta (cuánto ahorrar al mes)
- [x] Inflación: poder de compra del dinero
- [x] Boleta de honorarios Chile (retención vigente)
- [x] Crédito hipotecario en UF (dividendo)
- [x] Rentabilidad anualizada (CAGR)
- [x] Margen y apalancamiento en futuros
- [x] Promedio de entrada (varias entradas)
- [x] Punto de equilibrio de un negocio
- [x] Regla del 4 %: cuánto necesito para vivir de inversiones
- [x] Días entre fechas
- [x] Edad exacta
- [x] Propina y dividir la cuenta
- [x] Costo de un trabajador para el empleador (sueldo + cotizaciones del empleador)
- [x] Seguro de cesantía: cuánto me corresponde
- [ ] Asignación familiar por tramo (valores editables)
- [ ] Indemnización por años de servicio
- [ ] Liquidación de sueldo con horas extra y bonos
- [ ] Costo real de una operación de futuros (comisiones, spread y deslizamiento)
- [ ] Valor de un gramo de oro según la onza y el dólar (precios editables)
- [ ] Costo de un crédito: comparar dos ofertas por costo total
- [ ] Gasto de bencina de un viaje (rendimiento, precio y pasajeros)
- [ ] Cuenta de la luz: cuánto gasta un artefacto al mes (kWh editable)
- [ ] Reajuste de arriendo por IPC (variación editable)

---

# Fábrica de apps RACHS

Apps web interactivas (juegos, simuladores, herramientas) que se publican como páginas del sitio, en la sección **Apps**.

## Receta (5 pasos)

1. **Contenido:** crea `_build/apps/<slug>.html` con el HTML de la app (formulario, botones, resultado). Puedes reutilizar las clases del sitio: `.f`, `.in`, `.res`, `.big`, `.rows`, `.msg`, `.tools`. Estilos nuevos van al final de `css/estilo.css`, con prefijo propio de la app.
2. **Código:** crea `js/apps/<slug>.js`, envuelto en `(() => { ... })();`.
   - Busca su caja con `document.querySelector('[data-app="<slug>"]')`.
   - Al terminar de dibujar debe poner `box.dataset.ok = '1'`.
   - Nunca debe mostrar `NaN`, `undefined` ni `Infinity`. Con datos vacíos o malos, muestra un mensaje claro.
   - Sin librerías externas y sin pedir datos a internet. Lo que guarde va en `localStorage` con clave `rachs-...`.
3. **Página:** en `_build/gen.py`, agrega un `dict(...)` al final de la lista `APPS` con `slug`, `grupo` (`Trading`, `Finanzas`, `Matemáticas` o `Niños`), `nombre`, `h1`, `corto`, `desc` (150 a 160 caracteres), `intro`, `como`, `ejemplo` y `faq` (2 a 4).
4. **Generar y probar:**
   ```bash
   python3 _build/gen.py
   ```
   ```bash
   node _build/probar.js
   ```
   ```bash
   node _build/probar_apps.js
   ```
   La segunda prueba abre cada app en un navegador real, en celular (400 px) y en computador (1280 px). Todo debe decir **OK**. Además, juega la app tú mismo con Playwright (haz clic en botones, revisa que los resultados sean correctos) y mira una captura.
5. **Marcar en la cola** (abajo) la app como hecha `[x]`, commit y push a `main`.

## Reglas de las apps

- Mismas reglas que las calculadoras (español de Chile, nada de promesas de ganancias, no tocar contacto, Bitácora, Google, `app/`).
- Calidad antes que cantidad: si una app no queda bien probada, no se publica; se deja para la próxima vez.
- Ideas originales: se pueden usar funciones comunes de las buenas apps, pero nunca copiar el nombre, diseño, textos o personajes de una app o juego existente.
- **Apps para niños (`grupo="Niños"`):** sin anuncios (nunca poner AdSense en esas páginas), sin registro, sin pedir ni enviar datos personales, sin la sección de la Bitácora ni nada de trading real. Lenguaje alegre y simple, botones grandes, colores vivos. Deben servir en la sala de clases: modo para imprimir o para proyector cuando se pueda.
- Nada médico ni de salud.

## Cola de apps

Se hace 1 app por vez, alternando temas.

- [x] Simulador Montecarlo de trading
- [x] Matemáticas y dinero para niños (sumar, restar, multiplicar, dividir, monedas)
- [x] Calculadora de notas Chile (promedio de notas 1 a 7 y nota necesaria para aprobar)
- [x] Mi primer negocio: juego de la limonada para niños (precio, costos, clima, ganancia)
- [x] Pivotes y retrocesos de Fibonacci (niveles para el gráfico)
- [x] Presupuesto mensual 50/30/20 con gráfico
- [x] Entrenador de tablas de multiplicar con cronómetro y récord
- [x] Estadística fácil: promedio, mediana, moda y desviación de una lista de números
- [x] ¿Vale la pena esta operación? Juego para entrenar el riesgo-beneficio
- [x] Aprender a leer la hora (reloj para niños)
- [x] Plan para salir de deudas: bola de nieve vs. avalancha
- [x] Probabilidades: lanzar dados y monedas miles de veces (ley de los grandes números)
- [x] Fracciones con pizzas (niños)
- [x] Planificador de cuenta de fondeo día a día
- [x] Fondo de emergencia: cuántos meses tengo cubiertos
- [x] La tienda: comprar con monedas y calcular el vuelto (niños)
- [x] Riesgo fijo vs. martingala: por qué doblar después de perder quiebra cuentas
- [x] Regla de tres y porcentajes para el colegio
- [x] Mayor, menor e igual / pares e impares (preescolar)
- [x] Generador de plan de trading para imprimir
- [x] Graficador de funciones (recta y parábola) para el colegio
- [x] Mi alcancía: meta de ahorro con dibujos (niños)
- [ ] Juego de las 4 operaciones para llegar a un número (2º ciclo básico)
- [ ] Presupuesto familiar del mes (ingresos, gastos fijos, ahorro) con gráfico
- [ ] Diario de sesiones de trading: niveles de apertura y máximo/mínimo del día anterior
- [ ] Sopa de números: encontrar sumas escondidas (niños)
- [ ] Gráficos para el colegio: barras, circular y líneas desde una tabla
- [ ] Simulador de una racha: distribución de ganadas y perdidas según el acierto
- [ ] Comparador de precios por kilo o litro para el supermercado
- [ ] Calendario y días de la semana: juego para aprender fechas (niños)
- [ ] Áreas y perímetros con cuadrícula (colegio)
