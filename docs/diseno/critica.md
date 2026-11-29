# Crítica de diseño de Convergia: diagnóstico pantalla por pantalla

**Fecha:** viernes 27 de noviembre de 2026 · **Versión revisada:** commit `1b4af1b` (Fase 3)
**Método:** skill Impeccable `critique`, con dos evaluaciones separadas que no vieron el trabajo de la otra:

- **A. Revisión de diseño.** Lectura de todo el código de la interfaz y de las capturas.
- **B. Detector automático.** `impeccable detect` sobre `index.html`, `css/estilos.css` y el DOM ya renderizado, más el cálculo de contrastes WCAG.

**Qué se revisó:** inicio, formulario (texto, cuadrícula, Newton y error), resultado (L·U, Jacobi, Newton y Muebles), paso a paso y gráficas. Cada pantalla en **celular (390 px)** y **escritorio (1280 px)**, en **modo claro y oscuro**: 44 capturas de Chrome sin interfaz.

**Límites:** no se pudo superponer el detector en vivo sobre la página (no hay navegador automatizable con inyección de scripts). Las capturas se tomaron con "movimiento reducido", así que no se evaluaron las animaciones.

> Este documento solo diagnostica. **No se cambió código.** El domingo se decide qué aplicar.

---

## 1. Puntaje (heurísticas de Nielsen, 0–4)

| # | Heurística | Puntaje | Hallazgo clave |
|---|---|---|---|
| 1 | Visibilidad del estado | 3 | La vista previa en vivo y el estado "Convergió en N" funcionan muy bien. Falla en dos puntos: el selector de ejemplos vuelve a "Elige un ejemplo…" y no recuerda cuál se cargó, y los parámetros que cambió el ejemplo (ω = 1.25) quedan ocultos. |
| 2 | Relación con el mundo real | 3 | La notación coincide con la de clase. Fallan dos textos: "cantidades **reales**" (los reales incluyen negativos) y "Solución **exacta**" (es punto flotante). |
| 3 | Control y libertad | 2 | En el resultado no hay salida arriba. "Resolver otro problema" borra todo sin confirmar y además es el botón principal. Cargar un ejemplo reemplaza el texto del usuario sin poder deshacer. |
| 4 | Consistencia | 2 | "12.0000" en la respuesta y "12" en los pasos. "-" frente a "−". "1.00e-6" en la gráfica y "1.00 × 10⁻⁶" en los datos. La cuadrícula renombra m, s, e como x, y, z. El ámbar de advertencia se usa como color de una curva. |
| 5 | Prevención de errores | 3 | La vista previa y la validación son buenas, pero "Resolver" se ve igual de activo aunque la vista previa ya muestre un error. |
| 6 | Reconocer en vez de recordar | 3 | La fórmula del método y los ejemplos están a la vista. Los parámetros plegados obligan a recordar qué hay adentro. |
| 7 | Flexibilidad y eficiencia | 2 | Las flechas ← → del paso a paso existen, pero el visor no se alcanza con Tab y nada las anuncia. No hay atajos al procedimiento ni a las acciones. |
| 8 | Estética y minimalismo | 3 | La interfaz es tranquila y sin ruido. Sobra la doble marca "Convergia" (barra + h1), y el muro de errores en rojo de Jacobi satura. |
| 9 | Recuperación de errores | 2 | El texto del error es claro, pero en la vista previa sale en gris, sin aspecto de error y sin salida. En "no convergió" los valores se ven tan grandes como una solución. |
| 10 | Ayuda y documentación | 3 | Las notas al margen y las ayudas son de lo mejor de la app. Falta explicar el código de colores de la tabla antes de que aparezca. |
| | **Total** | **26/40** | **Aceptable.** La base es sólida; los problemas son de jerarquía y consistencia, no de concepto. |

---

## 2. Especificidad del diseño

**Revisión de diseño:** la app **está hecha para esto y no es intercambiable**. Donde más se nota es en el **inicio** y el **formulario**:
- el papel milimetrado;
- los títulos en Computer Modern;
- la escalera de la portada, calculada con `gaussSeidel.js`;
- la vista previa "Así lo entendí", con la matriz aumentada y la Jacobiana derivada sola;
- las notas al margen.

Esa identidad **se diluye en el resultado y el procedimiento**:
- son tarjetas blancas apiladas;
- el selector segmentado es genérico;
- la franja lateral de color se repite en dos funciones distintas (avisos y notas al margen);
- las matrices de L·U no marcan qué fila cambió ni cuál es el pivote, justo lo que haría un cuaderno de ingeniería.

**Identidad: 7/10.** El "momento cuaderno" se queda en la portada y no llega a la pantalla donde el estudiante pasa más tiempo.

**Detector automático:**

| Regla | Dónde | Veredicto |
|---|---|---|
| `side-tab` (franja lateral de 4 px) | `.aviso`, `estilos.css:276` | **Coincide con la revisión de diseño.** Es un recurso de plantilla (ver problema 17). |
| `border-accent-on-rounded` (borde superior de 4 px en caja redondeada) | `.respuesta`, `estilos.css:288` | Hallazgo de estilo válido; se trata junto con el problema 3. |
| `tight-leading` (40 casos, interlineado 1.2) | `h1, h2, h3 { line-height: 1.2 }`, `estilos.css:75`, y el CSS de KaTeX | **Casi todo es falso positivo.** 1.2 es normal en títulos serif grandes, y el CSS de KaTeX no se toca. Solo importa en los `h3` de 1.2rem que se parten en varias líneas en celular (ver menores). |
| `codex-grid-background` (fondo cuadriculado) | `body`, `estilos.css:55` | **Falso positivo intencional.** Es la dirección "papel milimetrado" aprobada, y la propia regla exime las superficies de medición. Solo es aviso. |

**Contrastes (WCAG):** todos los textos pasan AA en los dos temas:
- grafito/papel: 13.4:1;
- texto suave/papel: 6.7:1 en claro y 8.0:1 en oscuro;
- tinta/blanco: 6.2:1;
- el verde de la celda de error sobre su fondo, el par más justo: 4.9:1.

El **único fallo es el borde de los controles** (ver problema 2).

**Verificaciones mecánicas que pasan:**
- Fuente de 16 px en los campos, así que el celular no hace zoom.
- Objetivos táctiles de 44 px.
- `prefers-reduced-motion` respetado.
- Un solo `!important`, legítimo.
- Los `outline: none` solo están en elementos que reciben el foco por código (`tabindex="-1"`), así que son aceptables.

---

## 3. Impresión general

Convergia tiene una idea propia y una portada que la cuenta bien, y la matemática se ve con claridad.

El problema es la **pantalla de resultado**, que concentra casi todos los fallos:
- todo compite al mismo nivel: respuesta, avisos, dos gráficas, procedimiento y cuatro botones;
- los estados malos ("no convergió", "solución negativa") no se distinguen lo suficiente de los buenos;
- las acciones quedan al final de una página muy larga.

**La mayor oportunidad:** que el resultado se sienta como el cuaderno de la portada. Fila operada resaltada en tinta azul, decisión de cada iteración visible y salidas claras cuando algo falla.

## 4. Lo que funciona

1. **La escalera de la portada es honesta.** Sale de `gaussSeidel.js`, el texto dice "llega en 5 iteraciones" y la gráfica del resultado de Gauss-Seidel reutiliza la misma escalera. Es muy defendible en la sustentación.
2. **"Así lo entendí".** La matriz aumentada, las incógnitas en orden y la Jacobiana simbólica, junto con el mensaje "no es lineal" que explica por qué y sugiere el método correcto. Es el pico de confianza de la app.
3. **Una sola descripción, tres vistas.** La lista completa, el paso a paso y el texto copiado nunca se contradicen. Las notas al margen explican el porqué. Los contrastes de texto son sólidos en los dos temas.

---

## 5. Problemas ordenados por impacto

Severidad: **P0** bloquea la tarea · **P1** dificultad seria · **P2** molestia con alternativa · **P3** pulido.

No se encontró ningún P0: todas las tareas se pueden completar.

### P1: dificultad seria (8)

> **Aplicados el viernes 27 (noche):** los 8 P1. Ajustes de Diego: en el #8 el texto dice "cantidades no negativas"; en el #3 Muebles se muestra como advertencia ("matemáticamente exacta, pero no válida en este problema"); en el #4 un resultado sin solución ya no muestra valores grandes, sino qué pasó y qué intentar ("Resolver con L·U" resuelve de una vez), con la última aproximación plegada. Los P2, la identidad y las animaciones quedan para el domingo.

**1. Los desplegables no muestran que se pueden abrir.**
- *Dónde:* formulario ("Parámetros") y procedimiento ("Iteración 2…n"). Todos los dispositivos y temas.
- *Por qué importa:* `details.parametros > summary` y `details.detalle-iteracion > summary` tienen `display: flex`, y en Chrome eso **elimina el triángulo**. "Parámetros" parece un título sin contenido y "Iteración 2" un enlace suelto. Un estudiante nuevo nunca descubrirá ε, el máximo de iteraciones ni ω, y SOR sin ω visible pierde su sentido.
- *Propuesta:* un marcador propio que gire al abrir:
  `summary { list-style: none } summary::before { content: ''; width: .5rem; height: .5rem; border-right: 2px solid currentColor; border-bottom: 2px solid currentColor; transform: rotate(-45deg); margin-right: .6rem } details[open] > summary::before { transform: rotate(45deg) }`.
  Además, que el título resuma los valores actuales: **"Parámetros: ε = 10⁻⁶, máx. 100, ω = 1.25"**.

**2. Los bordes de los controles casi no se ven (WCAG 1.4.11).**
- *Dónde:* campos de texto, casillas de la cuadrícula, botones secundarios y opción no elegida del selector segmentado. Los dos temas.
- *Por qué importa:* `--borde` da 1.55:1 sobre blanco (claro) y 1.57:1 (oscuro); el mínimo para componentes es 3:1. Proyectado en clase, los campos desaparecen. *Lo confirmaron las dos evaluaciones.*
- *Propuesta:* un token nuevo `--borde-control`, usado en `select, input, textarea, .boton, .selector-modo`: claro `#7D9099` (≈3.4:1) y oscuro `#5F7A90` (≈3.3:1). `--borde` queda solo para separadores decorativos.

**3. La tarjeta de respuesta contradice los avisos.**
- *Dónde:* resultado de Muebles y cualquier resultado con advertencia. Todos los dispositivos.
- *Por qué importa:* muestra borde verde y "Solución exacta" en verde, y justo debajo dice "no es una solución físicamente válida". La señal es contradictoria.
- *Propuesta:* si hay negativos, aplicar la clase `estado-advertencia` a `.respuesta` (borde `--aviso`) y cambiar el texto a **"Solución matemática, no válida físicamente"**. Marcar el valor negativo dentro de la tarjeta con `.valor.negativo { color: var(--aviso) }` y ⚠, y mover el aviso adentro de la tarjeta.

**4. "No convergió" y "diverge" se ven tan importantes como una solución.**
- *Dónde:* resultado de Jacobi, Gauss-Seidel y Newton cuando fallan. Todos los dispositivos.
- *Por qué importa:* hay riesgo de que copien un valor falso. En una divergencia se verían números enormes a 2 rem.
- *Propuesta:* `.estado-problema .valor { font-size: 1.1rem; color: var(--texto-suave) }`. Debajo, un bloque **"Qué puedes intentar"** con salidas concretas según el caso: reordenar ecuaciones, ω < 1, otro x₀, y el botón "Resolver con L·U".

**5. En el resultado no hay salida arriba y las acciones quedan al fondo.**
- *Dónde:* resultado, sobre todo en celular.
- *Por qué importa:* con 17 iteraciones, o con Newton y sus gráficas, "Editar los datos" queda a miles de píxeles.
- *Propuesta:* encima del título del resultado, la misma fila del formulario: **"Editar los datos"** + nombre del método. Dentro de la tarjeta de respuesta, una fila compacta: *Editar datos · Otro método · Copiar*.

**6. "Resolver otro problema" es el botón principal y borra sin confirmar.**
- *Dónde:* acciones finales.
- *Por qué importa:* la acción más destructiva tiene el mayor peso visual. Lo más probable después de resolver es comparar métodos o corregir datos.
- *Propuesta:* el principal pasa a ser **"Probar con otro método"**, que muestra los métodos directamente, sin submenú. "Resolver otro problema" queda como secundario, con confirmación o con un aviso "Deshacer". "Editar los datos" pasa a botón normal.

**7. El modo cuadrícula cambia los nombres de las incógnitas.**
- *Dónde:* formulario en modo cuadrícula, con Muebles (m, s, e) y Electrónica (t, r, c).
- *Por qué importa:* los encabezados, la vista previa y el resultado muestran x, y, z. "s = −15" (sillas) pierde su significado en el problema de contexto.
- *Propuesta:* en `textoACuadricula` (`js/ui/formularios.js`), guardar `problema.variables = r.sistema.variables`. En `leerCuadricula` y `dibujarCuadricula`, usar esos nombres si coinciden con `n`; si no, `nombresDeVariables(n)`.

**8. La casilla de negativos usa mal la palabra "reales".**
- *Dónde:* formulario de los métodos lineales.
- *Por qué importa:* "Las incógnitas son cantidades **reales** (no pueden ser negativas)" es incorrecto, porque los números reales incluyen negativos. En una sustentación de Análisis Numérico, el profesor lo va a señalar.
- *Propuesta:* **"Son cantidades físicas (piezas, horas, dinero): avísame si sale alguna negativa"**.

### P2: molestia con alternativa (13)

> **Aplicados el viernes 27 (noche):** 21 (escala 1:1, segunda curva gris punteada, leyendas con formato), 10 (signo − tipográfico, formato corto en respuesta y pasos, ε = 1 × 10⁻⁶), 11 (números en CMU Serif: Atkinson no trae cero sin barra), 12 (azul mientras avanza, verde al cumplir, rojo solo si no converge; leyenda sobre la tabla), 14 (fila operada en tinta y pivote enmarcado), 15 (botones del paso a paso fijos abajo), 13 (etiqueta de decisión), 16 (aviso en la vista previa con "Usar Newton-Raphson"), 18 (anuncio corto con pausa), 19 (selector dentro de la hoja, recuerda el ejemplo y ofrece Deshacer), 9 ("Solución por método directo").
> **20:** se cambió el texto a "Cargar un ejemplo de clase" (se mantiene la decisión de abrir el formulario); queda para el domingo decidir si resuelve directo.
> **17 aplicado el domingo 29:** notas al margen en cursiva de Computer Modern con "¿por qué?" en tinta; avisos con caja completa, borde fino y sello (i, !, ×).
> **20, decisión de Diego:** el botón abre el formulario con el ejemplo (no resuelve directo).

**9. "Solución exacta (método directo)" no es exacta.**
- *Dónde:* resultado de L·U.
- *Por qué importa:* es aritmética de punto flotante redondeada.
- *Propuesta:* "Solución por método directo (sin iteraciones)".

**10. Los números se escriben de formas distintas.**
- *Dónde:* resultado, tabla, gráficas y pasos.
- *Por qué importa:* "12.0000" en la tarjeta y "12" en los pasos; "-15" frente a "−15" de KaTeX; "1.00e-6" en la leyenda de la gráfica.
- *Propuesta:*
  - mostrar el signo menos tipográfico "−" (U+2212) en `formatearNumero` para la vista;
  - leyenda de tolerancia con superíndices: "ε = 1 × 10⁻⁶";
  - decidir si la tarjeta usa `numeroCorto` para los enteros.

**11. El cero barrado de Atkinson parece "∅".**
- *Dónde:* tarjeta de respuesta, tabla, datos y gráficas. Todos los dispositivos.
- *Por qué importa:* en una app de matemáticas, "0.9000" parece escrito con símbolos de conjunto vacío, y no coincide con los números de las fórmulas.
- *Propuesta:* mostrar los números en la letra de las fórmulas:
  `.valor, .datos-resultado dd, .tabla-iteraciones td { font-family: var(--letra-titulo); font-variant-numeric: lining-nums tabular-nums }`.
  Alternativa: verificar si el archivo de Atkinson trae un cero sin barra activable con `font-feature-settings`.

**12. El rojo dice "falló" en una convergencia normal.**
- *Dónde:* gráfica de error (puntos) y tabla, sobre todo en Jacobi.
- *Por qué importa:* 16 puntos rojos en un caso exitoso alarman a quien está empezando.
- *Propuesta:*
  - En la gráfica, los puntos intermedios en tinta azul y solo el último en verde. Rojo únicamente si el método no convergió.
  - En la tabla, el CLAUDE.md pide rojo para "no cumple": se mantiene, pero solo en el número y con peso normal.
  - Encima de la tabla, una leyenda: "■ cumple ε · ■ todavía no".

**13. La decisión de cada iteración está en gris pequeño.**
- *Dónde:* paso a paso y lista de iteraciones.
- *Por qué importa:* "Error: 9.24 × 10⁻¹ > ε, se sigue iterando" es el desenlace del paso y hoy usa el estilo `.ayuda`.
- *Propuesta:* convertirlo en una etiqueta de color: `.etiqueta-cumple` (verde) / `.etiqueta-sigue` (rojo), con `font-size: .95rem; padding: .2rem .6rem; border-radius: 999px`. Aquí el verde y el rojo sí significan lo que deben.

**14. Las matrices de L·U no resaltan la fila operada ni el pivote.**
- *Dónde:* procedimiento de L·U.
- *Por qué importa:* el estudiante tiene que comparar a ojo qué cambió entre una matriz y la siguiente. Además, es la mayor oportunidad de identidad "cuaderno".
- *Propuesta:*
  - `texMatriz` acepta `{ filaCambiada, pivote }`, pinta la fila q con `\textcolor` en tinta azul y encierra el pivote con `\boxed{}`;
  - título del paso: "Anular a₂₁";
  - la operación queda solo en la fórmula, sin repetirse en el título.

**15. Los botones del paso a paso cambian de lugar.**
- *Dónde:* paso a paso, sobre todo en celular.
- *Por qué importa:* cada paso tiene una altura distinta, así que "Siguiente" sube o baja, y en los pasos largos queda fuera de la pantalla.
- *Propuesta:* barra fija abajo:
  `.controles-pasos { position: sticky; bottom: 0; background: var(--superficie); padding: .75rem 0 calc(.75rem + env(safe-area-inset-bottom)); border-top: 1px solid var(--borde) }`.

**16. El error de la vista previa no parece un error y no da salida.**
- *Dónde:* formulario con error. Todos los dispositivos.
- *Por qué importa:* el texto sale en gris y "Resolver" sigue en azul pleno.
- *Propuesta:*
  - mostrar el error como `.aviso.aviso-error` dentro de la vista previa;
  - si dice "no es lineal", agregar el botón **"Resolver con Newton-Raphson"**;
  - en el textarea, `aria-invalid="true"` y `aria-describedby`.

**17. La franja lateral de color se usa en avisos y en notas.**
- *Dónde:* `.aviso` (4 px) y `.nota-margen` (2 px).
- *Por qué importa:* es un recurso de plantilla que señalaron el detector y la revisión de diseño, y hace que dos cosas distintas se vean igual.
- *Propuesta:*
  - avisos: caja completa con fondo suave, borde fino de 1 px del color semántico y un ícono de 1 rem a la izquierda del título;
  - notas al margen: sin franja, como **anotación de cuaderno**, en cursiva de la letra de títulos, con un "¿por qué?" pequeño como etiqueta.

**18. La vista previa se anuncia completa en cada tecla (lector de pantalla).**
- *Dónde:* formulario. Es P1 para quien usa lector de pantalla.
- *Por qué importa:* `aria-live="polite"` en `.vista-previa` hace que se lea la matriz entera en cada pulsación.
- *Propuesta:* quitar `aria-live` de la vista previa y anunciar solo un resumen, 600 ms después de dejar de escribir, en un párrafo oculto: "Sistema 3×3 leído: incógnitas x, y, z" o el texto del error.

**19. Elegir un ejemplo reemplaza el texto sin avisar y el selector no recuerda cuál se cargó.**
- *Dónde:* formulario.
- *Propuesta:*
  - guardar `estado.problema.ejemplo = id` y dejar esa opción seleccionada;
  - si había texto propio, mostrar "Ejemplo cargado · Deshacer";
  - mover el selector adentro de la hoja, encima del editor: "¿Sin datos? Carga un ejemplo de clase".

**20. "Ver ejemplo de clase" lleva a un formulario, no a un ejemplo resuelto.**
- *Dónde:* inicio.
- *Por qué importa:* el botón promete "ver" y obliga a adivinar que hay que pulsar "Resolver".
- *Propuesta:* que resuelva directamente y abra el resultado de Robótica con el **paso a paso** activo. Si no, cambiar el texto a "Cargar un ejemplo de clase".

**21. La gráfica de curvas deforma y mezcla colores.**
- *Dónde:* gráficas de Newton y de sistemas lineales 2×2.
- *Por qué importa:*
  - el área de la gráfica no es cuadrada (la leyenda y los ejes ocupan espacio), así que x² + y² = 4 sale como una **elipse**;
  - la segunda curva usa `--aviso`, un color reservado para advertencias;
  - la leyenda muestra "x^2 + xy - 10 = 0" sin formato;
  - las iteraciones quedan amontonadas junto al punto final.
- *Propuesta:*
  - escala 1:1 real: calcular el rango con el mismo Δ en x y en y según el tamaño del área de la gráfica, no del lienzo;
  - segunda curva en `--texto-suave` con línea punteada;
  - leyenda "x² + xy − 10 = 0";
  - ampliar el rango alrededor del camino de iteraciones.

### P3: pulido (6)

> **Aplicados el domingo 29:** 23 (tabla a su ancho con filas alternas), 25 (marca y "Volver" alineados) y la columna vacía de 22. Quedan 22 (orden de secciones), 24, 26 y 27.

**22. Las gráficas van antes del procedimiento.**
- *Por qué importa:* en celular son 600–700 px antes del contenido principal.
- *Propuesta:*
  - orden *Respuesta → Avisos → Procedimiento → Gráficas → Acciones*, o gráficas en un desplegable cerrado en celular;
  - en escritorio, con una sola gráfica queda una columna vacía: `.rejilla-graficas:has(> :only-child) { grid-template-columns: 1fr }`.

**23. La tabla de iteraciones se estira a todo el ancho en escritorio.**
- *Por qué importa:* las columnas quedan a unos 150 px entre sí y cuesta seguir una fila.
- *Propuesta:* `.tabla-iteraciones table { min-width: 0; width: auto }`, padding horizontal de 1rem y filas alternas muy suaves.

**24. La lista de métodos del inicio no parece clicable.**
- *Dónde:* inicio, en escritorio.
- *Por qué importa:* parece una tabla informativa. Además, "No lineal" frente a "Iterativo" mezcla criterios, porque Newton también es iterativo.
- *Propuesta:*
  - flecha en la columna final;
  - tipo "Iterativo, no lineal";
  - **mostrar la fórmula KaTeX de cada método**: el estilo `.metodo-formula` ya existe pero nunca se usa, y daría mucha identidad.

**25. Alineaciones rotas.**
- *Dónde:* la barra superior en escritorio y "Volver a los métodos".
- *Por qué importa:* en escritorio la marca queda en x = 16 px y el contenido empieza en x = 112 px. "Volver a los métodos" queda 4 px corrido respecto al título.
- *Propuesta:*
  - `.barra { padding-inline: max(1rem, calc((100% - var(--ancho)) / 2 + 1rem)) }`;
  - `.encabezado-pantalla .boton-texto { margin-left: -.25rem }`.

**26. El primer tramo de la escalera de la portada tapa el eje x.**
- *Por qué importa:* sale de (0, 0) y corre sobre el eje, que se lee como un eje grueso azul.
- *Propuesta:* separar los ejes unos 6 px del área del dibujo. Es mejor que cambiar x₀, porque la escalera desde (0, 0) es la de clase.

**27. Doble "Convergia" al inicio (marca de la barra + h1).**
- *Propuesta:* en el inicio, que el h1 sea la frase ("Sistemas de ecuaciones, paso a paso") y que la marca quede solo en la barra.

---

## 6. Índice por pantalla

| Pantalla | Celular | Escritorio | Claro / oscuro | Problemas |
|---|---|---|---|---|
| **Inicio** | Bien compuesto; la escalera tapa el eje | La lista de métodos no parece clicable; barra desalineada | Igual en ambos | 20, 24, 25, 26, 27 |
| **Formulario** | Bien; la cuadrícula 6×6 necesita desplazarse de lado | Bien; el selector de ejemplos queda fuera de la hoja | Bordes de campos casi invisibles en ambos | 1, 2, 7, 8, 16, 18, 19 |
| **Resultado** | Página muy larga; acciones al fondo | Tabla estirada; columna vacía con una sola gráfica | En oscuro, buena jerarquía de color | 3, 4, 5, 6, 9, 10, 11, 12, 17, 22, 23 |
| **Paso a paso** | Los botones cambian de lugar; la decisión se ve poco | Bien; notas al margen a la derecha | Igual en ambos | 13, 14, 15 |
| **Gráficas** | Empujan el procedimiento hacia abajo | Elipse en lugar de circunferencia; color ámbar en la curva | Los colores siguen bien al tema | 12, 21, 22 |

## 7. Señales de alerta por tipo de usuario

**Estudiante que usa la app por primera vez:**
- "Parámetros" no parece desplegable (1).
- "Ver ejemplo de clase" no muestra nada resuelto (20).
- En el paso a paso, "3. Iteración 1" mezcla dos numeraciones. Mejor "Paso 3 de 7: Iteración 1".
- La tabla aparece antes de los cálculos.
- El muro rojo de Jacobi parece un fallo (12).
- En Muebles, verde y "exacta", y luego "no válida" (3).
- "Cantidades reales" lo confunde con los números reales (8).

**Usuario de teclado o lector de pantalla:**
- La vista previa se anuncia en cada tecla (18).
- La barra "Ir al paso" no tiene `aria-valuetext` ("Paso 3 de 7: Iteración 1").
- El visor no se alcanza con Tab, así que las flechas solo funcionan después de hacer clic.
- "Probar otro método" no tiene `aria-controls`.
- Las gráficas tienen una descripción genérica. Deberían decir el punto: "Se cortan en (2, 3)".
- Los bordes de los campos están a 1.5:1 (2).
- "Reproducir" cambia el contenido cada 2.5 s y no se pausa al recibir el foco.

**Celular con una mano:**
- Las acciones quedan al final de una página larga y no hay salida arriba (5).
- "Siguiente" se mueve en cada paso (15).
- El selector de decimales solo está en la barra superior, que no queda fija.
- Las gráficas se interponen antes del procedimiento (22).
- La cuadrícula 6×6 no cabe en 358 px; necesita aviso "desliza →" o `scroll-snap`.

## 8. Observaciones menores

- "Sustitución hacia adelante: L·y = **b**": la "b" queda sola en otra línea en celular. Usar `&nbsp;` o un título más corto.
- "y₁ = 25 = 25": omitir la segunda igualdad cuando no hay términos.
- La nota de Newton escribe "J⁻¹ = 1/(ad − bc)·[[d, −b], [−c, a]]" en texto plano. Podría usar KaTeX.
- "Valor inicial x₀" en la leyenda frente a x^(0) en los campos: unificar.
- La leyenda de Chart.js usa cuadros huecos para las líneas: `usePointStyle: true, pointStyle: 'line'`.
- `.valores` deja huecos irregulares al partirse en celular: `display: grid; grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr))`.
- "Reproducir" usa una pausa fija de 2.5 s: corta para un paso de Newton con 10 fórmulas y larga para uno trivial. Conviene una pausa proporcional a las líneas del paso o un selector de velocidad.
- Títulos `h3` de 1.2rem con interlineado 1.2: subir a 1.3 si se parten en varias líneas en celular. Es la única parte válida del hallazgo `tight-leading` del detector.
- El resumen "Iteración n" mide 40 px de alto; el resto de controles, 44 px.

## 9. Preguntas para el domingo

1. Si el profesor mira solo 30 segundos, ¿qué pantalla demuestra que Convergia "explica el procedimiento"? Hoy es la portada. ¿Debería ser el paso a paso, con la fila operada resaltada como en un cuaderno (14)?
2. Cuando Jacobi **no** converge, ¿qué debe sentir el estudiante: alarma (rojo y números grandes) o guía (por qué no converge y qué probar) (4)?
3. Si el verde y el rojo solo significan cumple / no cumple, ¿por qué la gráfica pinta de rojo 16 iteraciones de un caso exitoso y la segunda curva usa el ámbar de advertencia (12, 21)?
4. El formulario habla en primera persona ("Así lo entendí"). ¿Debería el resultado seguir esa voz ("Lo resolví en 17 iteraciones; reordené las ecuaciones porque…") para sentirse como un tutor y no como un reporte?

## 10. Sugerencia de orden para el domingo

Con el tiempo disponible (tarde-noche del domingo, congelando funcionalidades esa noche), propongo:

1. **Correcciones rápidas de alto impacto** (unos 30 min): 1, 2, 3, 7, 8, 9, 16.
2. **Jerarquía del resultado** (unos 45 min): 4, 5, 6, 13, 15, 22.
3. **Identidad cuaderno** (si alcanza): 14, 17, 11, 24.
4. **Pulido final con las skills de Emil:** transiciones del paso a paso y estados de los botones.
