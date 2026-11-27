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
