# Guía de sustentación — Convergia

Explicaciones en palabras simples de cada parte del código, para defenderlo oralmente.

## Idea general del motor

Cada método es una función que **recibe datos y devuelve** `{ resultado, pasos, iteraciones, avisos }` **sin tocar la pantalla**. La interfaz solo dibuja lo que devuelve. Por eso la matemática se puede probar sola en `tests/pruebas.html`.

- `resultado`: la respuesta (o `null` si no se pudo calcular).
- `pasos`: cada operación hecha, con los números **sin redondear** (la interfaz los muestra con 2, 4, 6 u 8 decimales).
- `iteraciones`: la tabla de iteraciones (vacía en métodos directos como L·U).
- `avisos`: mensajes para el usuario (`error`, `advertencia` o `info`).

---

## L·U — `js/metodos/lu.js`

Son 4 funciones que se encadenan:

1. **`factorizarLU(A)`**: el procedimiento de clase (Doolittle, `L` con unos en la diagonal).
   - `U` empieza como una copia de `A` y `L` como la identidad.
   - Para cada pivote de la diagonal y cada fila de abajo, se calcula `λ = −a_qp / pivote` (el número que vuelve cero ese elemento) y se hace `f_q ← f_q + λ·f_p`.
   - En `L` se guarda ese número con el signo cambiado: `L[q][p] = −λ`.
   - Al final `U` queda triangular superior.
2. **Pivote 0 (pivoteo parcial)**: si un pivote es 0 no se puede dividir. Entonces se busca debajo una fila con valor distinto de 0, se **intercambian** y se anota en `P`, de modo que `P·A = L·U`. También se intercambian los multiplicadores ya guardados en `L`. Si no hay ninguna fila útil, la matriz es **singular** y se devuelve un mensaje amable en lugar de un error técnico.
3. **Determinante**: `det(A) = (−1)^s · (producto de la diagonal de U)`, donde `s` es el número de intercambios de filas. Sale de `|P|·|A| = |L|·|U|`, con `|L| = 1` porque su diagonal son unos, y `|P| = (−1)^s` porque cada intercambio cambia el signo.
4. **`sustitucionAdelante(L, b)`**: resuelve `L·y = b` de arriba hacia abajo: `yᵢ = bᵢ − Σ_{j<i} Lᵢⱼ·yⱼ`. No se divide porque `Lᵢᵢ = 1`.
5. **`sustitucionAtras(U, y)`**: resuelve `U·x = y` de abajo hacia arriba: `xᵢ = (yᵢ − Σ_{j>i} Uᵢⱼ·xⱼ) / Uᵢᵢ`.
6. **`resolverLU(A, b)`**: une todo. Si hubo intercambios, reordena `b` igual (`L·y = P·b`). Al final hace la **comprobación `A·x = b`** con la matriz original y calcula el residuo (la mayor diferencia), que debe ser ≈ 0.

**Detalles que se pueden preguntar:**
- *¿Por qué se copia `A`?* Para no modificar los datos que escribió el usuario.
- *¿Por qué `esCasiCero` y no `=== 0`?* En la computadora `0.1 + 0.2 − 0.3` no da exactamente 0. Por debajo de `1e-12` se considera cero.
- *¿Por qué se pone `U[q][p] = 0` a mano?* Para que no quede un residuo como `1e-17` donde debe haber un cero exacto.

---

## Métodos iterativos — lo que comparten (`js/utilidades.js`)

Jacobi y Gauss-Seidel/SOR comparten casi todo. Lo común está en `utilidades.js` y cada archivo de método solo tiene **su fórmula**.

1. **`revisarDominanciaDiagonal(A)`**: revisa fila por fila si `|aᵢᵢ| > Σ_{j≠i}|aᵢⱼ|` (estricta) y anota la diagonal, la suma del resto y si cumple.
2. **`buscarPermutacionDominante(A)`**: intenta reordenar las ecuaciones. En una fila **solo un número** puede ser mayor que la suma de los demás (tendría que ser más de la mitad de toda la fila, y no caben dos así). Entonces cada fila "pide" su posición en la diagonal. Si dos filas piden la misma, o una no sirve en ninguna, no hay permutación posible. No hace falta probar todas las combinaciones.
3. **`prepararSistemaIterativo`** decide qué hacer:
   - Si es dominante, sigue.
   - Si no, pero hay un orden que lo logra, **reordena** y avisa. Cambiar el orden de las ecuaciones no cambia la solución.
   - Si ningún orden lo logra, **calcula igual** y avisa qué filas fallan y por qué, por ejemplo *"fila 2: |4| no es mayor que 3 + 1 = 4"*. La dominancia es condición **suficiente, no necesaria**: el método puede converger sin ella (el ejemplo SOR con ω = 1.25 converge), pero no está garantizado.
   - Solo se detiene si hay un **0 en la diagonal**, porque la fórmula divide entre `aᵢᵢ`.
4. **`iterarHastaConverger`**: el bucle común. Repite la fórmula del método y en cada vuelta:
   - calcula el error `max|xᵢ^(k) − xᵢ^(k−1)|` (criterio de las diapositivas) o, si se elige, el relativo `|Δx|/|x_nuevo| × 100 %`;
   - guarda la fila de la tabla: verde si error ≤ ε, rojo si no;
   - para cuando el **error ≤ ε** (estado `convergio`), cuando **diverge** (valores no finitos o mayores que 10¹², estado `diverge`) o al llegar al **tope** de iteraciones (100 por defecto, estado `tope`). Si llega al tope con un error mayor que el de la primera iteración, avisa que probablemente diverge.
   - Al final comprueba `A·x ≈ b` con el sistema original (residuo).

## Jacobi — `js/metodos/jacobi.js`

`D·X^(k+1) = (D − A)·X^(k) + B`, por componentes `xᵢ^(k+1) = (bᵢ − Σ_{j≠i} aᵢⱼ·xⱼ^(k)) / aᵢᵢ`.

La clave: **todas** las variables nuevas se calculan con los valores de la iteración **anterior**. Por eso `iteracionJacobi` lee siempre `xAnterior` y escribe en un vector nuevo. Valor inicial por defecto `(0, …, 0)`.

## Gauss-Seidel / SOR — `js/metodos/gaussSeidel.js`

`xᵢ^(k) = (1−ω)·xᵢ^(k−1) + (ω/aᵢᵢ)·[bᵢ − Σ_{j<i} aᵢⱼ·xⱼ^(k) − Σ_{j>i} aᵢⱼ·xⱼ^(k−1)]`

- La diferencia con Jacobi es una sola idea: se trabaja sobre **un solo vector que se va sobrescribiendo**, así que al calcular `x₃` ya se usan `x₁` y `x₂` **nuevos** de esta misma iteración. Por eso suele necesitar menos iteraciones que Jacobi (hay una prueba que lo verifica).
- Primero se calcula el valor de Gauss-Seidel y luego se **relaja**: `xᵢ = (1−ω)·x_anterior + ω·valor_GS`.
- `ω = 1`: el primer término desaparece y queda Gauss-Seidel. `0 < ω < 1`: subrelajación. `1 < ω < 2`: sobrerrelajación. Fuera de `(0, 2)` se rechaza con un mensaje.
- Con `ω ≠ 1` se avisa que la dominancia diagonal ya no garantiza la convergencia: depende de ω.

**Preguntas probables:**
- *¿Por qué no se bloquea si no es dominante?* Porque es condición suficiente, no necesaria. Bloquear impediría resolver sistemas que sí convergen.
- *¿Cómo se detecta la divergencia?* Si algún valor deja de ser finito o supera 10¹² en valor absoluto.

---

## Newton-Raphson para sistemas — `js/parser.js` + `js/metodos/newton.js`

Se divide en dos archivos con responsabilidades separadas:

### 1. `parser.js`: del texto a funciones (aquí sí se usa math.js)

`analizarSistemaNoLineal(texto)` recibe las ecuaciones, una por línea, y:

1. **Acepta la escritura de las diapositivas** (`normalizarTextoEcuacion`):
   - Cambia símbolos: `·` → `*`, `²` → `^2`, coma decimal `1,5` → `1.5`.
   - Divide el texto en piezas (números, palabras y símbolos). Cada palabra que **no** es una función conocida (`sin`, `sen`, `cos`, `tan`, `tg`, `ln`, `log`, `exp`, `sqrt`) ni una constante (`pi`, `e`) se separa en **letras multiplicadas**: `xy` → `x*y`, `3xy^2` → `3*x*y^2`, `ln(xy)` → `log(x*y)`. Una letra seguida de número (`x1`) cuenta como una sola variable.
   - Pone el `*` que falta cuando una pieza termina un factor (número, variable o `)`) y la siguiente empieza otro (variable, función o `(`): `x^2y^2` → `x^2*y^2`, `x sen(x)` → `x*sin(x)`, `2(x+1)` → `2*(x+1)`.
   - Traduce los nombres en español: `sen` → `sin`, `tg` → `tan`, `ln` → `log` (en math.js, `log` es el logaritmo natural).
   - Una función debe llevar paréntesis: `sen x` se rechaza pidiendo `sen(x)`.
2. **Pasa todo a la forma `F(x) = 0`**: `x^2 + y^2 = 4` se convierte en `(x^2 + y^2) - (4)`. Si no hay `=`, se entiende `= 0`.
3. **Lee el texto con `math.parse`**, que lo convierte en un árbol. Si está mal escrito, devuelve un mensaje que dice qué ecuación falla y cómo escribirla.
4. **Detecta las variables** recorriendo el árbol. Separa los nombres de función (`sin`, `cos`) y las constantes (`e`, `pi`). Las variables se ordenan alfabéticamente (`x, y, z`). Debe haber tantas variables como ecuaciones (2 o 3).
5. **Deriva simbólicamente** con `math.derivative`: `J[i][j] = ∂Fᵢ/∂xⱼ`. Guarda el texto y la versión en LaTeX para mostrar la Jacobiana en pantalla.
6. Devuelve dos funciones numéricas: `F(x)` y `J(x)`. Si en algún punto el resultado no es un número real (por ejemplo `sqrt` de un negativo), devuelven `NaN` para que Newton lo detecte.

**math.js solo lee y deriva. La iteración de Newton está hecha a mano.**

### 2. `newton.js`: la iteración de Newton (a mano)

Fórmula de clase: `X^(k) = X^(k−1) − J(X^(k−1))⁻¹ · F(X^(k−1))`

En cada iteración, `iteracionNewton`:

1. Evalúa `F` y `J` en el punto anterior.
2. **Si es 2×2**: calcula la inversa con la fórmula de clase, `J⁻¹ = 1/(ad − bc) · [[d, −b], [−c, a]]` (función `inversa2x2`). Luego `Δ = J⁻¹ · F`.
3. **Si es 3×3**: en vez de invertir, resuelve `J · Δ = F` con **nuestra propia factorización L·U** (`resolverLU`). Es lo mismo que multiplicar por la inversa, pero sin calcularla.
4. Actualiza: `X^(k) = X^(k−1) − Δ`.

`resolverNewton` exige un **valor inicial x₀**: a diferencia de Jacobi y Gauss-Seidel, no usa `(0, …, 0)` por defecto, porque Newton depende mucho del punto de partida. Luego repite hasta que:
- **error ≤ ε** (mismo criterio que los iterativos: `max|xᵢ^(k) − xᵢ^(k−1)|` o el relativo): estado `convergio`;
- **det J ≈ 0**: la inversa no existe, estado `jacobiano-singular`, con aviso para probar otro valor inicial;
- **no se puede evaluar** (raíz o logaritmo de un negativo): estado `error-evaluacion`;
- **diverge** (valores no finitos o mayores que 10¹²): estado `diverge`;
- se llega al **tope** de iteraciones: estado `tope`.

Al final comprueba que `F(x) ≈ 0` (residuo).

**Preguntas probables:**
- *¿Por qué Newton necesita un buen valor inicial?* Porque usa la recta tangente (la derivada) en el punto actual. Si el punto está lejos, la tangente puede mandar el siguiente punto a cualquier lado. Por ejemplo, en `x² + y² = 4, eˣ − y = 1` con `x₀ = (0, 0)` el jacobiano es singular y no se puede ni empezar.
- *¿Por qué converge tan rápido (4 o 5 iteraciones)?* Newton tiene convergencia **cuadrática** cerca de la solución: los decimales correctos se duplican más o menos en cada iteración.
- *¿Qué hace math.js exactamente?* Solo convierte el texto en un árbol, deriva y evalúa las expresiones. La fórmula de Newton, la inversa 2×2, el L·U del caso 3×3 y el criterio de parada son código propio.

---

## Interfaz — `js/app.js`, `js/ui/`, `js/ejemplos.js`

**Regla de oro:** la interfaz nunca calcula. Llama a `resolverLU`, `resolverJacobi`, `resolverGaussSeidel` o `resolverNewton` y **dibuja** lo que devuelven (`resultado`, `pasos`, `iteraciones`, `avisos`).

- **`app.js`**: guarda el **estado** (método elegido, lo que escribió el usuario, parámetros, decimales y el último resultado) y cambia entre las 3 pantallas: inicio, problema y resultado. Usa el `#` de la dirección (`#inicio`, `#problema`, `#resultado`) para que el botón Atrás del celular funcione, también al abrir con doble clic.
- **`menu.js`**: la portada. La **escalera de convergencia no está dibujada a mano**: llama a `resolverGaussSeidel` sobre `4x + y = 11, x + 3y = 11` (solución (2, 3)) y une los puntos de cada iteración. Como Gauss-Seidel cambia primero x y luego y, cada iteración es un paso horizontal (cae sobre la recta 1) y uno vertical (cae sobre la recta 2).
- **`formularios.js`**: el usuario escribe las ecuaciones como texto o llena la cuadrícula. La vista previa **"Así lo entendí"** muestra la matriz aumentada `[A | b]`, o las ecuaciones y la Jacobiana en Newton, para que el usuario confirme que se leyó bien antes de resolver. Al cambiar entre texto y cuadrícula, los datos pasan de un formato al otro.
- **`resultados.js`**: arriba, la respuesta destacada y el estado (convergió, no convergió, diverge…). Debajo, el procedimiento: cada paso con su **nota al margen** que explica el porqué. Las iteraciones se dibujan solo al abrirlas, para no generar cientos de fórmulas de golpe en el celular.
- **`ejemplos.js`**: los ejemplos de clase como datos. Los problemas de contexto activan "las incógnitas son cantidades", y así la app avisa si sale una cantidad negativa (muebles: s = −15).
- **Lectura de lineales (`analizarSistemaLineal`)**: si la ecuación es lineal, la derivada respecto de cada incógnita es un número fijo, y ese número es el coeficiente. `b = −F(0, …, 0)`. Si una derivada todavía tiene incógnitas (`xy`, `x²`), la ecuación no es lineal.
- **Fuentes locales** (`vendor/fuentes/`): CMU Serif (Computer Modern, la letra de LaTeX) para títulos y Atkinson Hyperlegible para el texto. Ambas tienen licencia OFL y tildes verificadas. Sin internet la app se ve igual.

---

## Paso a paso, gráficas y copiar — `js/ui/procedimiento.js`, `js/ui/graficas.js`

**Una sola descripción, tres vistas.** Cada paso del procedimiento se describe una vez como `{ titulo, nota, contenido(), texto() }`. De esa misma lista salen:
- la **lista completa** (las iteraciones van en bloques plegables que se dibujan al abrirlos);
- el **paso a paso**, donde cada iteración se vuelve un paso propio (`aplanarPasos`);
- el texto de **"Copiar procedimiento"** (`textoDePasos`).

Por eso las tres siempre dicen lo mismo.

**Paso a paso:** guarda en qué paso va (`vistaProcedimiento.indice`). "Anterior" y "Siguiente" cambian ese número y redibujan solo ese paso. "Reproducir" usa `setInterval` para avanzar cada 2.5 s y se detiene al final, al tocar cualquier control o al salir de la pantalla. También funcionan las flechas del teclado y la barra para saltar a un paso.

**Gráfica de error:** usa los errores de la tabla de iteraciones. El eje vertical es **logarítmico** porque el error baja de 10⁰ a 10⁻⁷: en escala normal todo se vería pegado al cero. La línea punteada verde es ε, y el método se detiene cuando el error queda por debajo.

**Curvas del sistema 2×2 (marching squares):** una ecuación como `x² + y² = 4` no se puede despejar como una sola función y = f(x). Por eso se evalúa F(x, y) en una cuadrícula de 140 × 140 celdas. Si en dos esquinas vecinas F tiene signos distintos, la curva F = 0 pasa entre ellas, y el punto exacto se estima con interpolación lineal. Uniendo esos trocitos se dibuja la curva. Se saltan las celdas con valores enormes (asíntotas) para no dibujar líneas falsas. En Gauss-Seidel, el camino de las iteraciones es la misma escalera de la portada.

**Copiar:** usa `navigator.clipboard`. Si el navegador no lo permite, usa el método antiguo: un cuadro de texto oculto con `document.execCommand('copy')`.

---

## Detalles de presentación (pulido del viernes)

- **Formato de números:** la respuesta y los pasos usan `numeroCorto` (redondea a los decimales elegidos y quita ceros sobrantes: `12` y no `12.0000`); la tabla usa decimales fijos para que las columnas queden alineadas. Los negativos llevan el signo menos tipográfico "−", el mismo de las fórmulas.
- **Cifras en Computer Modern:** el cero de Atkinson va barrado y parece "∅"; los números se muestran en CMU Serif, cuyas cifras miden todas lo mismo (columnas alineadas).
- **Escala 1:1 en las curvas:** el área de la gráfica casi nunca es cuadrada, así que `rangoUnoAUno` agranda el eje que lo necesite para que una unidad mida igual en x y en y; si no, la circunferencia x² + y² = 4 se vería como elipse.
- **Colores de la convergencia:** mientras el método avanza bien, las iteraciones que aún no cumplen ε van en azul o gris (no es un error); verde cuando cumple; rojo solo si el método no converge.
- **L·U:** en cada operación, la fila que cambió se pinta en azul y el pivote va enmarcado, para ver de un vistazo qué hizo la operación.

## Animaciones (domingo)

Solo hay movimiento donde ayuda a entender, todo en CSS (`css/estilos.css`, sección "Movimiento"):
- **Paso a paso:** Siguiente entra desde la derecha y Anterior desde la izquierda (220 ms). `ir()` en `procedimiento.js` calcula si el salto fue +1 o −1 y pone la clase `desde-derecha` o `desde-izquierda`. Con las flechas del teclado no anima, para que recorrer rápido no se sienta lento.
- **L·U:** la fila que cambió aparece con un marcador azul que se desvanece; así se ve qué hizo la operación.
- **Tabla de iteraciones:** las filas aparecen en orden (35 ms entre una y otra, máximo 12), para ver cómo baja el error.
- **Desplegables, aviso "Deshacer" y botones:** aparición suave y una pequeña respuesta al pulsar.
- **Movimiento reducido** (`prefers-reduced-motion`): nada se desplaza, solo hay fundidos. Las gráficas no se animan porque son datos para leer.
