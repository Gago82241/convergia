// menu.js — Pantalla de inicio: portada con la escalera de convergencia y lista de métodos.

// Catálogo de métodos: lo que se muestra de cada uno en la interfaz.
var METODOS = {
  lu: {
    nombre: 'Factorización L·U', tipo: 'Directo', lineal: true,
    frase: 'Descompone A en L·U y resuelve dos sistemas triangulares.',
    tex: 'A = L\\,U,\\quad L\\,y = b,\\quad U\\,x = y'
  },
  jacobi: {
    nombre: 'Jacobi', tipo: 'Iterativo', lineal: true,
    frase: 'Despeja cada incógnita con los valores de la iteración anterior.',
    tex: 'x_i^{(k+1)} = \\dfrac{b_i - \\sum_{j \\ne i} a_{ij}\\, x_j^{(k)}}{a_{ii}}'
  },
  gaussSeidel: {
    nombre: 'Gauss-Seidel / SOR', tipo: 'Iterativo', lineal: true,
    frase: 'Como Jacobi, pero usa cada valor nuevo apenas lo calcula. Con ω acelera o frena.',
    tex: 'x_i^{(k)} = (1-\\omega)\\, x_i^{(k-1)} + \\omega\\, x_i^{GS}'
  },
  newton: {
    nombre: 'Newton-Raphson', tipo: 'No lineal', lineal: false,
    frase: 'Para ecuaciones no lineales: corrige el punto con la matriz Jacobiana.',
    tex: 'X^{(k)} = X^{(k-1)} - J^{-1}\\, F\\big(X^{(k-1)}\\big)'
  }
};
var ORDEN_METODOS = ['lu', 'jacobi', 'gaussSeidel', 'newton'];

// ---------- Escalera de convergencia (calculada, no dibujada a mano) ----------

// Sistema 2×2 de la portada: 4x + y = 11 ; x + 3y = 11 → solución (2, 3).
var SISTEMA_PORTADA = { A: [[4, 1], [1, 3]], b: [11, 11], x0: [0, 0] };
var TAMANO_PORTADA = 3.4;     // se dibuja el cuadrado [0, 3.4] × [0, 3.4]

// Convierte coordenadas matemáticas (x, y) a píxeles del SVG (y crece hacia abajo).
function aPantalla(x, y) {
  var margen = 34, lado = 260;
  return [margen + x / TAMANO_PORTADA * lado, margen + lado - y / TAMANO_PORTADA * lado];
}

// Puntos de la escalera: Gauss-Seidel actualiza primero x (paso horizontal,
// cae sobre la recta 1) y luego y (paso vertical, cae sobre la recta 2).
function puntosEscalera(iteraciones) {
  var puntos = [iteraciones[0].x.slice()];
  for (var k = 1; k < iteraciones.length; k++) {
    var anterior = iteraciones[k - 1].x;
    var actual = iteraciones[k].x;
    puntos.push([actual[0], anterior[1]]);   // ya cambió x, y todavía es la anterior
    puntos.push([actual[0], actual[1]]);     // ahora cambió y
  }
  return puntos;
}

// Tramo visible de la recta a·x + b·y = c dentro del cuadrado de la portada.
function tramoDeRecta(a, b, c) {
  var M = TAMANO_PORTADA, candidatos = [];
  if (b !== 0) { candidatos.push([0, c / b], [M, (c - a * M) / b]); }
  if (a !== 0) { candidatos.push([c / a, 0], [(c - b * M) / a, M]); }
  var dentro = candidatos.filter(function (p) {
    return p[0] >= -1e-9 && p[0] <= M + 1e-9 && p[1] >= -1e-9 && p[1] <= M + 1e-9;
  });
  dentro.sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; });
  return [dentro[0], dentro[dentro.length - 1]];
}

function crearSvg(etiqueta, atributos) {
  var elemento = document.createElementNS('http://www.w3.org/2000/svg', etiqueta);
  Object.keys(atributos || {}).forEach(function (nombre) { elemento.setAttribute(nombre, atributos[nombre]); });
  return elemento;
}

function dibujarConvergencia() {
  var s = SISTEMA_PORTADA;
  var salida = resolverGaussSeidel(s.A, s.b, { x0: s.x0, tolerancia: 1e-3 });
  var figura = crear('figure', { class: 'convergencia' });
  if (!salida.resultado) { return figura; }   // nunca debería pasar, pero no rompe la portada

  var svg = crearSvg('svg', { viewBox: '0 0 328 328', role: 'img',
    'aria-label': 'Gauss-Seidel acercándose en escalera a la solución del sistema' });

  // Ejes con marcas 1, 2, 3
  var origen = aPantalla(0, 0), finX = aPantalla(TAMANO_PORTADA, 0), finY = aPantalla(0, TAMANO_PORTADA);
  svg.appendChild(crearSvg('line', { class: 'eje', x1: origen[0], y1: origen[1], x2: finX[0], y2: finX[1] }));
  svg.appendChild(crearSvg('line', { class: 'eje', x1: origen[0], y1: origen[1], x2: finY[0], y2: finY[1] }));
  [1, 2, 3].forEach(function (n) {
    var px = aPantalla(n, 0), py = aPantalla(0, n);
    var tx = crearSvg('text', { x: px[0] - 4, y: px[1] + 18 }); tx.textContent = n; svg.appendChild(tx);
    var ty = crearSvg('text', { x: py[0] - 18, y: py[1] + 4 }); ty.textContent = n; svg.appendChild(ty);
  });

  // Las dos rectas del sistema
  s.A.forEach(function (fila, i) {
    var tramo = tramoDeRecta(fila[0], fila[1], s.b[i]);
    var p = aPantalla(tramo[0][0], tramo[0][1]), q = aPantalla(tramo[1][0], tramo[1][1]);
    svg.appendChild(crearSvg('line', { class: 'recta', x1: p[0], y1: p[1], x2: q[0], y2: q[1] }));
  });

  // La escalera, con los puntos que devolvió gaussSeidel.js
  var puntos = puntosEscalera(salida.iteraciones);
  var d = puntos.map(function (p, i) {
    var c = aPantalla(p[0], p[1]);
    return (i === 0 ? 'M' : 'L') + c[0].toFixed(1) + ' ' + c[1].toFixed(1);
  }).join(' ');
  svg.appendChild(crearSvg('path', { class: 'escalera', d: d, pathLength: 1 }));
  salida.iteraciones.slice(1, -1).forEach(function (it) {
    var c = aPantalla(it.x[0], it.x[1]);
    svg.appendChild(crearSvg('circle', { class: 'punto', cx: c[0], cy: c[1], r: 3.5 }));
  });

  var x = salida.resultado.x;
  var final = aPantalla(x[0], x[1]);
  svg.appendChild(crearSvg('circle', { class: 'solucion', cx: final[0], cy: final[1], r: 6 }));
  var etiqueta = crearSvg('text', { class: 'etiqueta-solucion', x: final[0] + 10, y: final[1] - 10 });
  etiqueta.textContent = '(' + formatearNumero(x[0], 2) + ', ' + formatearNumero(x[1], 2) + ')';
  svg.appendChild(etiqueta);

  figura.appendChild(svg);
  // "(0, 0)" va en span.numero (Computer Modern): el cero de Atkinson va barrado.
  figura.appendChild(crear('figcaption', {}, [
    'Gauss-Seidel en 4x + y = 11 y x + 3y = 11, desde ',
    crear('span', { class: 'numero' }, '(0, 0)'),
    '. Cada escalón es una iteración real: llega a la solución en ' +
    salida.resultado.iteracionesRealizadas + ' iteraciones.'
  ]));
  return figura;
}

// ---------- Pantalla de inicio ----------

function dibujarInicio(contenedor, acciones) {
  vaciar(contenedor);

  var portada = crear('div', { class: 'inicio-portada' }, [
    crear('div', {}, [
      crear('h1', { id: 'titulo-inicio' }, 'Convergia'),
      crear('p', {}, 'Resuelve sistemas de ecuaciones con métodos numéricos y mira cada paso del procedimiento, con los números sustituidos.'),
      crear('div', { class: 'acciones' }, [
        crear('button', { type: 'button', class: 'boton boton-principal', onclick: acciones.verEjemplo }, 'Cargar un ejemplo de clase')
      ])
    ]),
    dibujarConvergencia()
  ]);

  var lista = crear('ul', { class: 'lista-metodos' }, ORDEN_METODOS.map(function (clave) {
    var m = METODOS[clave];
    return crear('li', {}, crear('button', {
      type: 'button', class: 'metodo-fila', onclick: function () { acciones.elegirMetodo(clave); }
    }, [
      crear('span', { class: 'metodo-nombre' }, m.nombre),
      crear('span', { class: 'metodo-tipo' }, m.tipo),
      crear('span', { class: 'metodo-frase' }, m.frase)
    ]));
  }));

  contenedor.appendChild(portada);
  contenedor.appendChild(crear('h2', {}, 'Elige un método'));
  contenedor.appendChild(lista);
}
