# Convergia — herramienta didáctica de Análisis Numérico

Proyecto final de la materia **Análisis Numérico** (ING0836, Politécnico Colombiano Jaime Isaza Cadavid, prof. Rober López).
El nombre **Convergia** es propio y obligatorio: no reutilizar nombres, textos ni código de otros proyectos de compañeros (p. ej. "NumeriX").
Lo desarrolla **una sola persona (Diego)**, que debe **sustentarlo oralmente** y explicar cada función. **Entrega: lunes 30 de noviembre.** No hay rúbrica: la meta es que funcione sin fallar, explique el procedimiento con claridad y se vea cuidado.

## Cómo trabajar con Diego (importante)

- Ve **paso a paso y a su ritmo**. No avances al siguiente paso sin que Diego haya visto y confirmado el resultado del anterior.
- Antes de decisiones de diseño grandes, propón 2 opciones y pregunta.
- Código **simple y legible**, funciones pequeñas, comentarios en español que expliquen el *porqué*. Diego tiene que poder defender cada línea: nada de trucos opacos ni librerías que oculten la matemática (los métodos se implementan a mano; las librerías solo sirven para dibujar, interpretar texto y verificar).
- Haz un **commit de git** al cerrar cada hito, con mensaje claro en español.
- Cada vez que haya que probar algo, indica el **comando exacto de PowerShell** para verlo.
- Responde en español.

## Git y ramas (trabajo individual)

- Repo: `Gago82241/convergia`. Ramas: **`main`** = producción (Vercel publica desde aquí) y **`develop`** = trabajo diario.
- Se trabaja y se hace commit **en `develop`**. Al cerrar un hito probado: merge de `develop` a `main` y push (eso publica). Sin Pull Requests ni aprobaciones.
- Nunca subir carpetas pesadas o generadas (`node_modules/`, entornos, `.DS_Store`). Mantener `.gitignore`.
- Mensajes de commit en español, en presente y concretos (`feat: método de Jacobi con pruebas`, `fix: ...`, `style: ...`).

## Skills de diseño (las mismas de SyncFund)

Usarlas con roles distintos, en este orden:
1. **frontend-design** (Anthropic): definir la dirección visual y la identidad de Convergia al construir la interfaz.
2. **Impeccable** (pbakaus): diagnóstico y crítica de cada pantalla (jerarquía, espaciado, tipografía, contraste) y documentarlo en `docs/diseno/`.
3. **Skills de Emil Kowalski**: pulido final de interacciones y animaciones (transiciones del paso a paso, estados de botones), siempre sutiles.
La identidad debe ser **distinta de SyncFund** (no reutilizar su paleta "libro mayor" ni sus tipografías): Convergia es una herramienta académica, clara y tranquila, que transmite precisión. Las fuentes también van en `vendor/` (sin Google Fonts por CDN).

## Qué es

Una **página web estática** (HTML + CSS + JavaScript, sin servidor ni build) donde el usuario:

1. Elige un método.
2. Escribe o carga su problema.
3. Ve el **procedimiento paso a paso** (con los números sustituidos) y la **respuesta**.
4. Puede **volver al menú** y resolver otro problema con el mismo u otro método (la app nunca "termina").

Debe verse agradable y simple, sin saturación visual, pero con las opciones necesarias.

### Métodos (alcance cerrado — solo sistemas de ecuaciones)

| Método | Tipo | Qué resuelve |
|---|---|---|
| Factorización **L·U** | Directo | Sistema lineal n×n (2 ≤ n ≤ 6) |
| **Jacobi** | Iterativo | Sistema lineal n×n |
| **Gauss-Seidel / SOR** (ω) | Iterativo | Sistema lineal n×n; ω=1 es Gauss-Seidel |
| **Newton-Raphson para sistemas** | Iterativo | Sistema no lineal 2×2 (opcional 3×3) |

## Restricciones técnicas

- **Sin servidor.** Todo corre en el navegador. Se publica gratis en **Vercel** desde la rama `main` y debe poder abrirse también **haciendo doble clic en `index.html`** o con `py -m http.server 8000` → http://localhost:8000.
- **Sin depender de internet en tiempo de ejecución:** guarda las librerías externas **dentro del repo** (carpeta `vendor/`), no por CDN. Si el salón no tiene wifi, la app debe verse y funcionar igual.
- Usa **scripts clásicos** (`<script src>`), **no módulos ES** (los módulos fallan al abrir con doble clic).
- Librerías permitidas (todas en `vendor/`): **math.js** (leer ecuaciones escritas como texto y derivar), **Chart.js** (gráficas), **KaTeX** (fórmulas bonitas). Nada de frameworks (React, etc.).
- Interfaz en **español**. Acepta coma o punto decimal. Selector de decimales (2, 4, 6, 8).
- Responsive (se usa desde celular) y **modo claro/oscuro**. Contraste accesible, navegable con teclado.

## Estructura de carpetas

```
index.html
css/estilos.css
js/
  metodos/        lu.js  jacobi.js  gaussSeidel.js  newton.js   <- matemática pura, sin tocar el DOM
  utilidades.js   formato de números, validaciones, normas, dominancia diagonal
  parser.js       texto -> matriz A y vector b / texto -> funciones f(x,y)
  ui/             menu.js  formularios.js  resultados.js  graficas.js
  app.js          arranque y navegación entre pantallas
vendor/           mathjs, chartjs, katex
tests/            pruebas.html (abre en el navegador) + pruebas.js
README.md
```

**Regla de oro:** cada método es una función que recibe datos y devuelve `{ resultado, pasos, iteraciones, avisos }` **sin tocar la pantalla**. La interfaz solo dibuja lo que esa función devuelve. Así la matemática se prueba sola.

## Matemática (debe coincidir con las diapositivas del profesor)

**Criterio de parada de los métodos iterativos** (diapositivas): `max_i |xᵢ^(k) − xᵢ^(k−1)| ≤ ε`. Ofrece además, como opción, el error relativo `|x_nuevo − x_anterior| / |x_nuevo| × 100 %`. Siempre con tope de iteraciones (por defecto 100) y detección de divergencia (valores no finitos o gigantes).

**L·U** (Doolittle, `L` con 1 en la diagonal): operaciones `f_q += λ·f_p` (q>p) construyen `U`; en `L` se guarda `L[q][p] = −λ`. Luego `L·y = b` (sustitución hacia adelante) y `U·x = y` (hacia atrás). Mostrar cada operación fila a fila, `L`, `U`, `y`, `x` y la **comprobación `A·x = b`**. Extra: pivoteo parcial `P·A = L·U` cuando haya pivote 0 (explicar el intercambio de filas); `|A| = |L||U|`.

**Jacobi:** `D·X^(k+1) = (D−A)·X^(k) + B`, es decir `xᵢ^(k+1) = (bᵢ − Σ_{j≠i} aᵢⱼ xⱼ^(k)) / aᵢᵢ`. Valor inicial por defecto `(0,…,0)`.

**Gauss-Seidel / SOR:** `xᵢ^(k) = (1−ω)·xᵢ^(k−1) + (ω/aᵢᵢ)·[bᵢ − Σ_{j<i} aᵢⱼ xⱼ^(k) − Σ_{j>i} aᵢⱼ xⱼ^(k−1)]`. `0<ω<1` subrelajación, `ω=1` Gauss-Seidel, `1<ω<2` sobrerrelajación. Validar `0<ω<2`.

**Convergencia iterativos:** diagonal dominante estricta `|aᵢᵢ| > Σ_{j≠i}|aᵢⱼ|` (condición *suficiente, no necesaria*). Si no se cumple, intentar una **permutación de filas** que la logre y mostrarla; si es imposible, calcular igual con un aviso claro de qué filas fallan y por qué (decisión de Diego: no se bloquea ni se pide "forzar"). Extra: radio espectral de la matriz de iteración.

**Newton-Raphson para sistemas:** `xᵏ = xᵏ⁻¹ − J(xᵏ⁻¹)⁻¹ · F(xᵏ⁻¹)`. Para 2×2 mostrar la inversa por fórmula `1/(ad−bc)·[[d,−b],[−c,a]]`, como en clase. El usuario escribe las ecuaciones como texto (`x^2 + x*y - 10 = 0`); la **Jacobiana se deriva automáticamente** y se muestra simbólicamente. Si `det J ≈ 0` avisar (jacobiano singular).

## Pantallas y experiencia

1. **Inicio:** tarjetas de los 4 métodos con una frase corta cada una. Un botón claro "Cargar un ejemplo de clase" (abre el formulario con el ejemplo; decisión de Diego, dom 29: no resuelve directo).
2. **Problema:** según el método —
   - Lineales: escribir las ecuaciones como texto (`2x - 3y + z = 3`, una por línea) **o** rellenar una cuadrícula n×n; vista previa de la matriz. Parámetros (ε, iteraciones, ω, valores iniciales) en una sección plegable con valores por defecto sensatos.
   - Newton: cuadro de texto de ecuaciones, detección automática de variables, valores iniciales.
3. **Resultado:** respuesta destacada arriba (valores, número de iteraciones, comprobación/residuo), y debajo el procedimiento.
4. **Procedimiento paso a paso:** modo "lista completa" y modo **"paso a paso"** con botones Anterior / Siguiente / Reproducir, mostrando la fórmula con los números sustituidos. Tabla de iteraciones (verde = cumple tolerancia, rojo = no). *Decisión de Diego (dom 29): si el método converge, las filas que aún no cumplen van en gris; el rojo se reserva para cuando no converge.*
5. **Gráficas:** error por iteración en escala logarítmica; en sistemas 2×2, gráfica de las rectas/curvas y su intersección con el punto hallado.
6. **Acciones al final:** "Resolver otro problema", "Probar otro método con este mismo problema" (conserva los datos), "Copiar procedimiento".

**Mensajes de error amables y específicos** (qué falló y cómo arreglarlo). Nunca pantalla en blanco ni errores técnicos crudos. Avisar si la solución es físicamente absurda en un problema de contexto (p. ej. cantidades negativas).

## Prioridades

- **P0 (imprescindible):** los 4 métodos correctos y probados, entrada de datos, paso a paso, resultado, menú que permite repetir, publicación con link.
- **P1 (muy recomendable):** ecuaciones como texto, gráfica de error, diagnóstico de convergencia/permutación de filas, ejemplos de clase, modo oscuro, responsive.
- **P2 (si alcanza):** modo comparar métodos sobre el mismo problema, exportar a PDF, pivoteo parcial en LU, historial en `localStorage`.

## Pruebas (casos con respuesta conocida)

Todo método debe pasar estas pruebas **antes** de tocar la interfaz. Valores de referencia calculados con NumPy/SciPy o tomados de las diapositivas.

**L·U**
- `A=[[2,-3,1],[-4,9,2],[6,-12,-2]]`, `b=[3,4,-2]` → `L=[[1,0,0],[-2,1,0],[3,-1,1]]`, `U=[[2,-3,1],[0,3,4],[0,0,-1]]`, `y=[3,10,-1]`, `x=[4,2,1]`.
- `A=[[-2,4,-1],[4,-5,4],[-6,-3,-14]]` → `U=[[-2,4,-1],[0,3,2],[0,0,-1]]`, `L=[[1,0,0],[-2,1,0],[3,-5,1]]`.
- `[[-3,2,1],[-6,7,0],[6,-7,-1]]·x=[-8,-3,5]` → `x=[4,3,-2]`.
- `[[3,-1,3],[-6,6,-7],[9,13,3]]·x=[1,-3,5]` → `x=[3,-1,-3]`.

**Jacobi / Gauss-Seidel**
- `[[6,-2,1],[1,0,4],[-2,5,0]]·x=[4.6,14.5,8.7]` → `x=[0.9,2.1,3.4]` (requiere permutar filas).
- `[[10,1,2],[4,6,-1],[-2,3,8]]·x=[3,9,51]` → `x=[-1,3,5]`.
- `[[2,5,-2],[1,-1,-3],[3,-1,1]]·x=[-6,6,4]` → `x=[1,-2,-1]`.

**SOR**
- `4x₁+3x₂=24; 3x₁+4x₂−x₃=30; −x₂+4x₃=−24`, ω=1.25, x₀=(1,1,1) → `x=(3,4,−5)`.
- `4x₁+x₂−x₃=12; −x₁+3x₂+x₃=−8; 2x₁+2x₂+5x₃=14`, ω=1.2 → `x=(4,−2,2)`.

**Newton-Raphson**
- `x²+xy−10=0; y+3xy²−57=0`, x₀=(1.5,3.5) → `x₁=(2.036, 2.8439)`, `x₂≈(1.999, 3.0022)`, converge a `(2, 3)`.
- `x²+y²=4; eˣ−y=1`, x₀=(1,1) → `≈(1.00417, 1.72964)`.
- `x²+y³=5; x·sen(x)−y·cos(x)−1=0`, x₀=(1,1) → `≈(1.35170, 1.46944)`.

**Problemas de contexto** (usar como "ejemplos de clase")
- Robótica: `x+y+z=25; 9x+14y+38z=410; 15x+200y+50z=2030` → `(12, 8, 5)`.
- Muebles: `5m+2s+4e=300; 3m+2s+4e=240; 2m+s+3e=180` → `(30, −15, 45)` ⚠️ sale una cantidad negativa: la app debe avisar que no es una solución físicamente válida.
- Electrónica: `8t+2r+c=960; 2t+6r+c=510; t+2r+5c=610` → `≈(99.80, 37.21, 87.16)`.

Casos límite que también se prueban: matriz singular, pivote 0, sistema no diagonal dominante, divergencia, ω fuera de (0,2), entradas vacías o con letras, ecuación mal escrita, jacobiano singular.

## Plan por días (actualizado el vie 27)

- **Jue 26 – vie 27 (tarde):** motor matemático de los 4 métodos con pruebas, interfaz base y publicación en Vercel. ✅
- **Vie 27 (noche):** Fase 3: paso a paso, gráficas, "Copiar procedimiento". ✅ (pendiente de que Diego lo pruebe)
- **Sáb 28:** **Diego no trabaja.**
- **Dom 29 (tarde-noche):** pulido visual con Impeccable (críticas en `docs/diseno/`) y Emil, revisión en celular real, probar en otro dispositivo, guion de sustentación. **Congelar funcionalidades el domingo por la noche.**
- **Lun 30:** colchón y entrega.

## Estado actual (vie 27, noche)

**Hecho y probado** (`tests/pruebas.html`: 71 pruebas en verde; escenarios revisados en Chrome a 390 px y 1280 px, modo claro y oscuro, sin errores de consola):
- Motor: L·U (Doolittle, pivoteo parcial si hay pivote 0, `det = (−1)^s·∏diag U`), Jacobi, Gauss-Seidel/SOR, Newton-Raphson 2×2 (inversa por fórmula) y 3×3 (J·Δ = F con L·U propio).
- Iterativos: diagonal dominante y permutación automática de filas. Si ninguna permutación la logra, **se calcula igual** con un aviso que dice qué filas fallan (ya no existe "forzar"). Solo bloquea un 0 en la diagonal. Estados `convergio` / `diverge` / `tope`.
- Newton: x₀ **obligatorio** (o el del ejemplo); acepta la escritura de las diapositivas (`xy`, `3xy^2`, `x sen(x)`, `ln`, `tg`); avisa jacobiano singular y puntos donde no se puede evaluar.
- Parser lineal: texto ↔ A, b (en lineales `e` es incógnita; orden x, y, z alfabético o, si no, por aparición).
- Interfaz: inicio con la escalera calculada por `gaussSeidel.js`; formulario con texto o cuadrícula y vista previa "Así lo entendí"; resultado destacado con avisos (incluye cantidades negativas en problemas de contexto); procedimiento con notas al margen en **lista completa** o **paso a paso** (Anterior / Siguiente / Reproducir, barra para saltar, flechas del teclado); gráfica de error logarítmica con la línea de ε; curvas/rectas 2×2 con el camino de las iteraciones (marching squares para curvas implícitas); "Copiar procedimiento"; "Resolver otro problema"; "Probar otro método con este problema"; selector de decimales; modo claro/oscuro.
- `vendor/`: math.js 15.3.0, KaTeX 0.19.1, Chart.js 4.6.2, fuentes CMU Serif y Atkinson Hyperlegible Next (licencias incluidas).
- Archivos extra respecto a la estructura original: `js/ejemplos.js`, `js/ui/dom.js`, `js/ui/procedimiento.js`.
- Publicado en Vercel desde `main`.

**Diseño:** crítica con Impeccable en `docs/diseno/critica.md` (26/40). **Los 8 problemas P1 ya están aplicados** (vie 27, noche): marcadores de desplegables y resumen de parámetros, bordes de controles ≥3:1, Muebles como advertencia, resultados sin solución con "Qué puedes intentar", "Editar los datos" arriba, "Probar con otro método" como acción principal y "Resolver otro problema" con Deshacer, nombres propios en la cuadrícula (m, s, e), "cantidades no negativas".

**P2 aplicados** (vie 27, noche): escala 1:1 en curvas, signo − y formato corto uniforme, números en CMU Serif, rojo solo cuando el método no converge (en una convergencia normal los errores que aún no cumplen se ven en gris; regla aprobada por Diego el dom 29), fila operada resaltada en L·U, botones del paso a paso fijos, etiqueta de decisión por iteración, aviso con salida a Newton en la vista previa, anuncio para lectores de pantalla, ejemplo recordado con Deshacer, "Solución por método directo", botón "Cargar un ejemplo de clase".

**Domingo 29:** identidad cuaderno en el resultado (#17: notas al margen como anotación a lápiz, avisos con sello i / ! / ×); animaciones revisadas con las skills de Emil (paso a paso con dirección, marcador en la fila operada de L·U, filas de la tabla en orden, desplegables, aviso Deshacer, botones al pulsar; con movimiento reducido solo fundidos; sin animación al usar el teclado ni en las gráficas); P3 #23, #25 y columna vacía de #22. **Funcionalidades congeladas.**

**Pendiente:**
- Que Diego pruebe la Fase 3 y hacer merge `develop` → `main` para publicarla.
- P3 restantes (22 orden de secciones, 24, 26, 27) solo si sobra tiempo; revisión en celular real; guion de sustentación (`docs/sustentacion.md` ya explica cada archivo).
- P2 opcionales si sobra tiempo: comparar métodos, exportar a PDF, historial en `localStorage`, radio espectral.

## Definición de "terminado" para cada hito

Pruebas en verde, probado a mano con al menos un ejemplo de clase, sin errores en la consola del navegador, commit hecho y Diego capaz de explicar el código que se añadió.
