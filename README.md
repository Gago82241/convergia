# Convergia

**Sistemas de ecuaciones, paso a paso.**

Convergia es una herramienta didáctica para el curso de **Análisis Numérico** (ING0836, Politécnico Colombiano Jaime Isaza Cadavid). Resuelve sistemas de ecuaciones lineales y no lineales con cuatro métodos numéricos y muestra el procedimiento completo: cada operación con los números sustituidos, una nota al margen que explica por qué se hace ese paso, la tabla de iteraciones y las gráficas de convergencia.

**Abrir la app:** [convergia-virid.vercel.app](https://convergia-virid.vercel.app/)

Funciona en celular y en escritorio, en modo claro y oscuro. Sin internet también funciona: basta con abrir `index.html` del proyecto en el computador (ver [Correrlo en local](#correrlo-en-local)).

---

## Cómo se usa

1. **Elige un método** en la pantalla de inicio.
2. **Escribe el sistema**, una ecuación por línea (`2x - 3y + z = 3`), o llena la cuadrícula de coeficientes. Debajo aparece "Así lo entendí", con la matriz o las funciones que leyó la app, para comprobar que se interpretó bien. Si no tienes datos, carga un ejemplo de clase.
3. **Ajusta los parámetros** si hace falta (tolerancia ε, máximo de iteraciones, ω, valores iniciales). Todos tienen valores por defecto.
4. **Pulsa Resolver.** Arriba aparece la respuesta con la comprobación `A·x = b`; debajo, las gráficas y el procedimiento, en **lista completa** o **paso a paso** (Anterior / Siguiente / Reproducir, o las flechas del teclado).
5. **Sigue trabajando:** "Probar con otro método" resuelve el mismo sistema con otro método, "Copiar procedimiento" copia todo como texto y "Resolver otro problema" vuelve a empezar.

Acepta coma o punto decimal y la escritura de las diapositivas: `xy` se lee como `x·y`, `3xy^2` como `3·x·y²`, y se reconocen `sen`, `tg` y `ln`.

## Los cuatro métodos

| Método | Tipo | Resuelve | Qué muestra |
|---|---|---|---|
| **Factorización L·U** (Doolittle) | Directo | Sistema lineal n×n (2 ≤ n ≤ 6) | Cada operación `f_q ← f_q + λ·f_p` con la fila que cambió resaltada, `L`, `U`, `L·y = b`, `U·x = y` y el determinante. Si aparece un pivote 0, intercambia filas (`P·A = L·U`). |
| **Jacobi** | Iterativo | Sistema lineal n×n | `xᵢ^(k+1) = (bᵢ − Σ_{j≠i} aᵢⱼ xⱼ^(k)) / aᵢᵢ`, revisión de la diagonal dominante y, si hace falta, reordenamiento de las ecuaciones. |
| **Gauss-Seidel / SOR** | Iterativo | Sistema lineal n×n | Usa cada valor nuevo apenas lo calcula. Con ω = 1 es Gauss-Seidel; con 0 < ω < 2, SOR (sub o sobrerrelajación). |
| **Newton-Raphson para sistemas** | Iterativo | Sistema no lineal 2×2 o 3×3 | La Jacobiana derivada de forma simbólica, `J⁻¹` por la fórmula `1/(ad − bc)·[[d, −b], [−c, a]]` en 2×2 y la actualización `xᵏ = xᵏ⁻¹ − J⁻¹·F`. |

**Criterio de parada** (el de las diapositivas): `max |xᵢ^(k) − xᵢ^(k−1)| ≤ ε`, con el error relativo porcentual como opción. Los métodos iterativos tienen un tope de iteraciones (100 por defecto) y detectan la divergencia: un valor no finito o mayor que 10¹².

Cuando algo falla (diverge, no converge, el jacobiano es singular, hay letras donde van números…), la app explica qué pasó y qué se puede intentar, en lugar de mostrar un error técnico. En los problemas de contexto avisa si una solución matemáticamente correcta no tiene sentido físico, por ejemplo una cantidad negativa de muebles.

## Correrlo en local

No hay servidor ni paso de compilación. Hay dos formas:

- **Doble clic en `index.html`.**
- **Con un servidor local** (desde la carpeta del proyecto, en PowerShell):

  ```powershell
  py -m http.server 8000
  ```

  y abrir <http://localhost:8000>.

Todas las librerías y fuentes están dentro de `vendor/`, así que funciona sin internet.

## Pruebas

El motor matemático se prueba con casos de respuesta conocida: los de las diapositivas, valores calculados con NumPy y los problemas de contexto. También se prueban los casos límite: matriz singular, pivote 0, divergencia, ω fuera de (0, 2), entradas vacías o con letras, ecuación mal escrita y jacobiano singular.

Para verlas, abre `tests/pruebas.html` en el navegador:

```powershell
start "tests\pruebas.html"
```

Son 77 pruebas (L·U, Jacobi, Gauss-Seidel, SOR, Newton, parser, dominancia diagonal, formato de números, gráficas e interfaz). Cada una aparece en verde o rojo con su mensaje.

## Estructura del proyecto

```
index.html              página única: inicio, problema y resultado
css/estilos.css         estilos, modo claro/oscuro, responsive y animaciones
js/
  metodos/              matemática pura, sin tocar la pantalla
    lu.js               factorización L·U con pivoteo parcial
    jacobi.js           método de Jacobi
    gaussSeidel.js      Gauss-Seidel y SOR
    newton.js           Newton-Raphson para sistemas 2×2 y 3×3
  utilidades.js         validaciones, dominancia diagonal, criterio de parada, formato de números
  parser.js             texto → matriz A y vector b; texto → F(x) y Jacobiana
  ejemplos.js           ejemplos de clase
  ui/                   interfaz: dom, menu, formularios, resultados, procedimiento, graficas
  app.js                estado de la app y navegación entre pantallas
vendor/                 math.js, KaTeX, Chart.js y fuentes, con sus licencias
tests/                  pruebas.html + pruebas.js
docs/
  sustentacion.md       explicación de cada archivo del código
  guion-sustentacion.md demostración y preguntas probables
  diseno/critica.md     crítica de diseño pantalla por pantalla
```

**Regla de oro:** cada método es una función que recibe datos y devuelve `{ resultado, pasos, iteraciones, avisos }` sin tocar la pantalla. La interfaz solo dibuja lo que esa función devuelve. Por eso la matemática se puede probar sola.

Los métodos están implementados a mano. Las librerías solo sirven para **leer** las ecuaciones escritas como texto y derivarlas (math.js), **escribir** fórmulas (KaTeX) y **dibujar** gráficas (Chart.js).

## Licencias de terceros

| Componente | Uso en Convergia | Licencia | Archivo |
|---|---|---|---|
| [math.js](https://mathjs.org) 15.3.0 | Leer ecuaciones escritas como texto y derivarlas | Apache 2.0 | `vendor/mathjs/LICENSE` |
| [KaTeX](https://katex.org) 0.19.1 | Escribir las fórmulas y matrices | MIT | `vendor/katex/LICENSE` |
| [Chart.js](https://www.chartjs.org) 4.6.2 | Gráfica del error y de las curvas | MIT | `vendor/chartjs/LICENSE.md` |
| CMU Serif (Computer Modern) | Títulos y números | SIL Open Font License 1.1 | `vendor/fuentes/OFL-cmu-serif.txt` |
| Atkinson Hyperlegible Next (Braille Institute) | Texto | SIL Open Font License 1.1 | `vendor/fuentes/OFL-atkinson-hyperlegible-next.txt` |

---

Proyecto final de Análisis Numérico · Politécnico Colombiano Jaime Isaza Cadavid · Prof. Rober López.
