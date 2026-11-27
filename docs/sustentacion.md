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
