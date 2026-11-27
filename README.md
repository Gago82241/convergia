# Convergia

Herramienta didáctica de **Análisis Numérico** (ING0836, Politécnico Colombiano Jaime Isaza Cadavid) para resolver sistemas de ecuaciones paso a paso con:

- Factorización **L·U** (Doolittle, con pivoteo parcial si hay un pivote 0)
- **Jacobi**
- **Gauss-Seidel / SOR** (factor de relajación ω)
- **Newton-Raphson** para sistemas no lineales de 2 o 3 ecuaciones

Muestra la respuesta, el procedimiento con los números sustituidos y una nota que explica el porqué de cada paso.

## Cómo abrirla

- Doble clic en `index.html`, o
- `py -m http.server 8000` y abrir http://localhost:8000

No necesita internet: las librerías (math.js, KaTeX) y las fuentes están en `vendor/`.

## Pruebas del motor matemático

Abrir `tests/pruebas.html` en el navegador.

## Estructura

```
index.html            página única (3 pantallas)
css/estilos.css       estilos, modo claro/oscuro, responsive
js/metodos/           lu.js, jacobi.js, gaussSeidel.js, newton.js (matemática pura)
js/utilidades.js      validaciones, dominancia diagonal, criterio de parada, formato de números
js/parser.js          texto → matriz A y vector b / texto → F(x) y Jacobiana
js/ejemplos.js        ejemplos de clase
js/ui/                dom.js, menu.js, formularios.js, resultados.js, procedimiento.js, graficas.js
js/app.js             estado y navegación
vendor/               mathjs, katex, chartjs, fuentes (con sus licencias)
tests/                pruebas.html + pruebas.js
docs/sustentacion.md  explicación de cada parte del código
```

## Licencias de terceros

math.js (Apache-2.0), KaTeX (MIT), Chart.js (MIT), CMU Serif y Atkinson Hyperlegible Next (SIL OFL 1.1). Cada licencia está junto a su archivo en `vendor/`.
