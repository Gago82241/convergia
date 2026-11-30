# Guion de sustentación — Convergia

Demostración de 5 a 7 minutos, en orden, seguida de las preguntas probables del profesor con una respuesta corta.
Todos los números de este guion salen de la app (se recalcularon con el código actual, ε = 10⁻⁶).

**Antes de empezar**
- Abrir la app (Vercel o `index.html`) y `tests/pruebas.html` en otra pestaña.
- Decimales en 4. Modo claro si el proyector es pálido.
- Si no hay wifi, la app funciona igual: todo está en `vendor/`.

---

## Demostración (≈ 6 min 30 s)

### 1. Inicio — 30 s
**Mostrar:** la pantalla de inicio con la "escalera" y las cuatro tarjetas de métodos.

**Decir:**
> "Convergia resuelve sistemas de ecuaciones con los cuatro métodos del curso y muestra el procedimiento con los números sustituidos. La escalera de la portada no está dibujada a mano: es Gauss-Seidel aplicado de verdad al sistema 4x + y = 11, x + 3y = 11, que converge a (2, 3). Sale de nuestro `gaussSeidel.js`."

### 2. L·U con Robótica — 1 min 20 s
**Hacer:** L·U → selector "¿Sin datos? Carga un ejemplo de clase" → *Robótica* → mostrar "Así lo entendí" → **Resolver**.

**Decir:**
> "Escribo las ecuaciones como texto y la app arma la matriz A y el vector b; aquí lo puedo verificar antes de resolver. La respuesta es x = 12, y = 8, z = 5, con la comprobación A·x = b y el determinante |A| = |L|·|U| = −5190."

**Hacer:** Procedimiento → **Paso a paso** → Siguiente dos veces (paso 3, "Hacer cero el elemento (3, 1)").

> "En cada operación f₃ ← f₃ + λ·f₁, la fila que cambió se pinta en azul y el pivote va enmarcado. λ = −a₃₁/a₁₁ se elige para que quede un cero debajo del pivote, y en L se guarda −λ. Al final se resuelven L·y = b hacia adelante y U·x = y hacia atrás."

**Rápido (15 s):** cargar *Muebles* → Resolver.
> "Aquí la solución es matemáticamente exacta, pero s = −15 muebles no tiene sentido, así que la app lo marca como advertencia y no como una solución válida."

### 3. Jacobi y Gauss-Seidel — 1 min 15 s
**Hacer:** Jacobi → ejemplo *Hay que reordenar las ecuaciones* → Resolver.

**Decir:**
> "Esta matriz no es diagonal dominante tal como está escrita, pero la app encuentra un orden de las ecuaciones que sí lo es y lo avisa. Converge a (0.9, 2.1, 3.4) en 17 iteraciones."

**Mostrar:** la gráfica de error en escala logarítmica y la tabla.
> "En escala log el error baja casi en línea recta: es convergencia lineal. La fila verde es la primera en la que el error es menor o igual a ε. Las anteriores van en gris porque todavía no cumplen, pero el método va bien."

**Hacer:** **Probar con otro método** → Gauss-Seidel → Resolver.
> "Con los mismos datos, Gauss-Seidel lo hace en 9 iteraciones, porque usa cada valor nuevo apenas lo calcula."

### 4. SOR con ω = 1.25 — 1 min
**Hacer:** Gauss-Seidel / SOR → ejemplo *SOR con ω = 1.25* (x₀ = (1, 1, 1)) → Resolver.

**Decir:**
> "Aquí la app avisa que la matriz no es diagonal dominante estricta: en la fila 2, |4| no es mayor que 3 + 1 = 4. Aun así converge a (3, 4, −5) en 13 iteraciones, porque la dominancia es condición suficiente, no necesaria. Con ω = 1, Gauss-Seidel, tarda 27 iteraciones, y Jacobi 68: la sobrerrelajación acelera."

### 5. Newton-Raphson — 1 min 30 s
**Hacer:** Newton → ejemplo *x² + xy − 10 = 0 (diapositivas)*, x₀ = (1.5, 3.5) → Resolver.

**Decir:**
> "Las ecuaciones son no lineales. La app deriva la Jacobiana de forma simbólica y la muestra; en cada iteración la evalúa, invierte J con la fórmula 1/(ad − bc)·[[d, −b], [−c, a]], como en clase, y hace xᵏ = xᵏ⁻¹ − J⁻¹·F. La primera iteración da (2.036, 2.8439), como en las diapositivas, y en 4 iteraciones llega a (2, 3)."

**Mostrar:** la gráfica de curvas.
> "Se ven las dos curvas, el camino de las iteraciones y el punto de corte."

**Rápido:** ejemplo *Circunferencia y exponencial* → Resolver → gráfica.
> "La circunferencia x² + y² = 4 se ve redonda porque los ejes tienen la misma escala. Converge a (1.00417, 1.72964) en 5 iteraciones."

### 6. Cuando algo falla — 45 s
**Hacer:** Jacobi → cargar *Robótica* → Resolver.

**Decir:**
> "Robótica no es diagonal dominante ni reordenándola, así que Jacobi diverge: en la iteración 21 los valores ya crecen sin control. La app no muestra esos números como si fueran una respuesta: explica qué pasó y ofrece qué intentar."

**Hacer:** **Resolver con L·U** → aparece (12, 8, 5).

**Opcional (15 s):** en Jacobi escribir `x^2 + y = 3` → la vista previa dice que no es lineal y ofrece **Usar Newton-Raphson**.

### 7. Cierre — 20 s
**Mostrar:** la pestaña de `tests/pruebas.html`, con 77 pruebas en verde.

> "Cada método se probó con casos de respuesta conocida antes de construir la interfaz. Es una página estática: funciona sin internet y se publica gratis en Vercel."

---

## Preguntas probables y respuestas cortas

### ¿Por qué cada método? ¿Cuándo conviene uno u otro?
- **L·U:** método directo. Da la solución exacta (salvo redondeo) en un número fijo de operaciones, unas n³/3. Conviene cuando el sistema es pequeño o hay que resolver varios b con la misma A: se factoriza una vez y solo se repiten las dos sustituciones. Además da el determinante.
- **Jacobi:** el iterativo más simple. Cada valor nuevo depende solo de la iteración anterior, así que todos se pueden calcular a la vez (en paralelo). Sirve para matrices grandes y dispersas, pero converge lento.
- **Gauss-Seidel / SOR:** igual que Jacobi, pero usa cada valor nuevo apenas lo calcula, y casi siempre converge más rápido. SOR mezcla el valor anterior con el de Gauss-Seidel mediante ω: 0 < ω < 1 frena (subrelajación) y 1 < ω < 2 acelera (sobrerrelajación).
- **Newton-Raphson:** el único de los cuatro para sistemas **no lineales**. Linealiza F con la Jacobiana en cada punto. Cerca de la raíz converge cuadráticamente (los dígitos correctos se duplican en cada iteración), pero necesita un buen x₀ y que J no sea singular.

### ¿Qué significa que la diagonal dominante sea condición "suficiente, pero no necesaria"?
Si |aᵢᵢ| > Σ_{j≠i} |aᵢⱼ| en todas las filas, Jacobi y Gauss-Seidel **seguro** convergen, desde cualquier x₀. Pero si no se cumple, no se puede concluir que diverjan: pueden converger igual, como el ejemplo SOR. Por eso la app no bloquea el cálculo: primero intenta reordenar las ecuaciones para lograr la dominancia y, si no se puede, resuelve igual y avisa qué filas fallan y por qué (por ejemplo, "fila 2: |4| no es mayor que 3 + 1 = 4"). La condición necesaria y suficiente es que el radio espectral de la matriz de iteración sea menor que 1.

### ¿Por qué el ejemplo SOR converge si no es diagonal dominante estricto?

La matriz es

```
[ 4   3   0 ]
[ 3   4  −1 ]
[ 0  −1   4 ]
```

**Respuesta:**
> "La dominancia diagonal es condición suficiente, no necesaria. Esta matriz no la cumple estrictamente, porque en la fila 2 hay un empate (4 = 3 + 1). Pero converge igual, porque es simétrica y definida positiva, y para esas matrices SOR converge con cualquier ω entre 0 y 2."

En la app: con ω = 1.25 converge en 13 iteraciones, con Gauss-Seidel (ω = 1) en 27 y con Jacobi en 68.

**Seguimiento 1: "¿Cómo sabe que es definida positiva?"**
Por el criterio de Sylvester: la matriz es simétrica y todos sus menores principales son positivos.
- Menor 1×1: 4
- Menor 2×2: 4·4 − 3·3 = 7
- Determinante completo: 4·(16 − 1) − 3·(12 − 0) = 24

Los tres son positivos, así que la matriz es definida positiva.

**Seguimiento 2: "¿Y por qué converge también Jacobi?"**
Por otra razón: lo de "simétrica y definida positiva" garantiza Gauss-Seidel y SOR, pero no Jacobi. La matriz es **irreduciblemente diagonal dominante**: las filas 1 y 3 cumplen la desigualdad estricta, la fila 2 empata, y la matriz es "conexa" (no se puede separar en bloques independientes). Eso garantiza que converjan tanto Jacobi como Gauss-Seidel.
> "Jacobi converge porque la dominancia solo es débil en la fila 2 y la matriz es irreducible; SOR converge porque es simétrica y definida positiva."

### ¿Cómo se calcula el Jacobiano?
De forma **simbólica**, no con diferencias finitas.
1. `parser.js` convierte cada ecuación en una expresión de math.js. Si es `f(x, y) = g(x, y)`, se usa `f − g`.
2. Para cada fila i y cada variable j se llama a `math.derivative(Fᵢ, xⱼ)`. Así se obtiene J como un conjunto de expresiones, que se muestran en pantalla con KaTeX.
3. Esas expresiones se compilan una vez y en cada iteración se evalúan en xᵏ⁻¹.

En 2×2 se invierte J con la fórmula de clase; en 3×3 se resuelve J·Δ = F con nuestra propia L·U. Si |det J| ≈ 0, la app se detiene con el aviso "jacobiano singular". math.js solo lee y deriva; el método de Newton está escrito a mano en `newton.js`.

### ¿Cómo se dibujan las curvas? ¿Qué es marching squares?
Una ecuación como x² + y² − 4 = 0 no se puede despejar como y = f(x) en una sola función, así que se dibuja la curva **implícita** f(x, y) = 0. El procedimiento (`segmentosCurvaImplicita` en `graficas.js`):
1. Se cubre la zona visible con una rejilla de 140 × 140 celdas y se evalúa f en cada nodo.
2. En cada celda, si f cambia de signo entre dos esquinas vecinas, la curva pasa por ese borde. El punto exacto se estima por **interpolación lineal**: t = v₁ / (v₁ − v₂).
3. Los puntos de cruce de una celda se unen con un segmento. Todos los segmentos juntos forman la curva.
4. Las celdas con valores infinitos o enormes (cerca de una asíntota) se saltan, para no dibujar líneas falsas.

Además, los ejes se ajustan a escala 1:1, para que una unidad mida lo mismo en x y en y y la circunferencia no se vea como elipse.

### ¿Por qué no hay servidor?
- Todo el cálculo cabe en el navegador; no hay datos que guardar ni usuarios que autenticar.
- Era un requisito que se pudiera abrir **con doble clic** en `index.html` y que funcionara **sin internet** en el salón. Por eso las librerías y las fuentes están en `vendor/` (nada por CDN) y se usan scripts clásicos (`<script src>`): los módulos ES fallan al abrir un archivo local.
- Se publica gratis en Vercel como sitio estático, sin mantenimiento.

### ¿Cómo se probó todo?
- **Regla de oro:** cada método es una función que recibe datos y devuelve `{ resultado, pasos, iteraciones, avisos }` sin tocar la pantalla. Así la matemática se prueba sin la interfaz.
- **77 pruebas automáticas** en `tests/pruebas.html`, con respuestas conocidas: los ejercicios de las diapositivas (L·U, Jacobi, Gauss-Seidel, SOR, Newton), valores calculados con NumPy y los problemas de contexto (Robótica, Muebles, Electrónica). También cubren casos límite:
  - matriz singular y pivote 0 (intercambio de filas y det = −1 para [[0, 1], [1, 1]]);
  - divergencia y ω fuera de (0, 2);
  - entradas vacías o con letras y ecuaciones mal escritas;
  - jacobiano singular.
- Las pruebas se escribieron **antes** de la interfaz, y cada método pasó las suyas antes de seguir.
- **Revisión manual** en Chrome a 390 px (celular) y 1280 px (escritorio), en modo claro y oscuro, sin errores en la consola, recorriendo cada método con los ejemplos de clase.

### Otras que pueden salir
- **¿Qué criterio de parada usan?** El de las diapositivas: `max |xᵢ^(k) − xᵢ^(k−1)| ≤ ε`, con el error relativo porcentual como opción. Además hay un tope de 100 iteraciones y se considera que diverge si un valor deja de ser finito o pasa de 10¹².
- **¿Qué pasa si hay un pivote 0 en L·U?** Se intercambia con la fila de mayor |valor| debajo (pivoteo parcial, P·A = L·U). Cada intercambio cambia el signo del determinante: det A = (−1)ˢ·∏ diag U.
- **¿Las librerías no hacen la matemática por ustedes?** No. math.js solo convierte el texto en expresiones y las deriva; KaTeX escribe las fórmulas; Chart.js dibuja. L·U, Jacobi, Gauss-Seidel/SOR, Newton, la dominancia diagonal y el criterio de parada están escritos a mano en `js/metodos/` y `js/utilidades.js`.
- **¿Cómo interpreta "3xy^2"?** Si una palabra no es una función ni una constante conocida (sin, sen, cos, tan, tg, ln, log, exp, sqrt, pi, e), se separa en letras multiplicadas: `3xy^2` se lee como `3·x·y²`, como se escribe en clase.
