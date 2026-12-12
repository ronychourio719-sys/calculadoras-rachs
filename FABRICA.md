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
- No tocar la carpeta `app/` (la app RACHS Trader): no es generada por `gen.py`.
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
- [ ] APV régimen A y B (bonificación fiscal 15 % vs. rebaja de impuesto)
- [ ] Horas extra Chile (recargo 50 %)
- [ ] Valor del pip / punto por instrumento (forex, oro, índices)
- [ ] Objetivo de cuenta de fondeo (días y ganancia diaria necesaria)
- [ ] Conversor dólar a pesos chilenos (valor editable)
- [ ] Descuento y precio final
- [ ] Ahorro para una meta (cuánto ahorrar al mes)
- [ ] Inflación: poder de compra del dinero
- [ ] Boleta de honorarios Chile (retención vigente)
- [ ] Crédito hipotecario en UF (dividendo)
- [ ] Rentabilidad anualizada (CAGR)
- [ ] Margen y apalancamiento en futuros
- [ ] Promedio de entrada (varias entradas)
- [ ] Punto de equilibrio de un negocio
- [ ] Regla del 4 %: cuánto necesito para vivir de inversiones
- [ ] Días entre fechas
- [ ] Edad exacta
- [ ] Propina y dividir la cuenta
