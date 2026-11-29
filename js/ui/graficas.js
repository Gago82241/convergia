// graficas.js — Gráficas del resultado (Chart.js solo dibuja; los datos salen de los métodos).
//
//   1. Error por iteración en escala logarítmica, con la línea de la tolerancia ε.
//   2. En sistemas de 2 incógnitas: las dos curvas (o rectas) del sistema, el camino
//      de las iteraciones y el punto hallado, con la MISMA escala en x y en y.

var graficasActivas = [];   // instancias de Chart.js, para destruirlas al redibujar

function destruirGraficas() {
  graficasActivas.forEach(function (g) { g.destroy(); });
  graficasActivas = [];
}

// Colores tomados del CSS, para que las gráficas respeten el modo claro/oscuro.
function coloresDelTema() {
  var css = getComputedStyle(document.documentElement);
  function v(nombre) { return css.getPropertyValue(nombre).trim(); }
  return {
    texto: v('--texto-suave'), rejilla: v('--cuadricula'), borde: v('--borde'),
    tinta: v('--tinta'), converge: v('--converge'), falla: v('--falla'),
    grafito: v('--grafito')
  };
}

// Los números de los ejes van en la letra de las fórmulas (el cero de Atkinson va barrado).
function letraNumeros() {
  return getComputedStyle(document.documentElement).getPropertyValue('--letra-titulo').trim();
}

function configurarChart(colores) {
  Chart.defaults.color = colores.texto;
  Chart.defaults.borderColor = colores.rejilla;
  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  Chart.defaults.font.size = 13;
}

// Notación científica con superíndices Unicode, para textos dentro del lienzo:
// 1e-6 → "1 × 10⁻⁶" (igual que en el resto de la app).
var SUPERINDICES = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
function exponenteUnicode(exponente) {
  return String(exponente).split('').map(function (c) { return SUPERINDICES[c]; }).join('');
}
function cientificoUnicode(valor) {
  var partes = /^(.*) × 10\^(-?\d+)$/.exec(formatearCientifico(valor));
  return partes ? partes[1] + ' × 10' + exponenteUnicode(partes[2]) : formatearCientifico(valor);
}

// Ecuación como se escribe a mano: "x^2 + x*y - 10 = 0" → "x² + x·y − 10 = 0",
// "e^x" → "eˣ". Solo exponentes de un carácter; los demás quedan como están.
var EXPONENTES_LETRA = { x: 'ˣ', y: 'ʸ', z: 'ᶻ', n: 'ⁿ' };
function ecuacionBonita(texto) {
  return texto
    .replace(/\^([0-9xyzn])(?![0-9a-zA-Z(])/g, function (_, c) { return SUPERINDICES[c] || EXPONENTES_LETRA[c]; })
    .replace(/\s*\*\s*/g, '·').replace(/-/g, '−');
}

// ---------- 1. Error por iteración ----------

// En el eje logarítmico solo se rotulan las potencias de 10: 10⁻⁶, 10⁻³, 10⁰…
function etiquetaPotenciaDeDiez(valor) {
  var exponente = Math.log10(valor);
  if (Math.abs(exponente - Math.round(exponente)) > 1e-9) { return ''; }
  return '10' + exponenteUnicode(Math.round(exponente));
}

// convergio: si el método llegó a la solución, los puntos intermedios van en azul
// (avanza bien, no es un error) y solo el último en verde. Si no convergió, en rojo.
function dibujarGraficaError(canvas, iteraciones, tolerancia, criterio, convergio) {
  var colores = coloresDelTema();
  configurarChart(colores);
  var datos = iteraciones.slice(1);   // la iteración 0 no tiene error
  // En escala logarítmica no existe log(0): un error exactamente 0 no se dibuja.
  var errores = datos.map(function (it) { return it.error > 0 && isFinite(it.error) ? it.error : null; });
  var unidad = criterio === 'relativo' ? ' (%)' : '';
  var colorPunto = datos.map(function (it) {
    if (it.cumple) { return colores.converge; }
    return convergio ? colores.tinta : colores.falla;
  });

  var grafica = new Chart(canvas, {
    type: 'line',
    data: {
      labels: datos.map(function (it) { return it.k; }),
      datasets: [
        {
          label: 'Error en cada iteración' + unidad,
          data: errores,
          borderColor: colores.tinta,
          pointBackgroundColor: colorPunto,
          pointBorderColor: colorPunto,
          pointRadius: 4,
          borderWidth: 2,
          tension: 0
        },
        {
          label: 'Tolerancia ε = ' + cientificoUnicode(tolerancia),
          data: datos.map(function () { return tolerancia; }),
          borderColor: colores.converge,
          borderDash: [6, 4],
          borderWidth: 1.5,
          pointRadius: 0
        }
      ]
    },
    options: {
      animation: false,
      maintainAspectRatio: false,
      scales: {
        x: { title: { display: true, text: 'Iteración k' }, grid: { color: colores.rejilla },
             ticks: { font: { family: letraNumeros() } } },
        y: { type: 'logarithmic', title: { display: true, text: 'Error' + unidad + ' (escala logarítmica)' },
             grid: { color: colores.rejilla },
             ticks: { callback: etiquetaPotenciaDeDiez, font: { family: letraNumeros() } } }
      },
      plugins: { legend: { labels: { usePointStyle: true, pointStyle: 'line', boxWidth: 24 } } }
    }
  });
  graficasActivas.push(grafica);
  return grafica;
}

// ---------- 2. Curvas del sistema 2×2 ----------

// Marching squares: trozos de la curva f(x, y) = 0 dentro del rectángulo.
// Se evalúa f en una cuadrícula de n×n celdas; si f cambia de signo entre dos
// esquinas vecinas, la curva cruza ese borde, y el punto exacto se estima con
// interpolación lineal. Cada celda aporta 0, 1 o 2 segmentos.
function segmentosCurvaImplicita(f, rango, n) {
  var segmentos = [];
  var dx = (rango.xmax - rango.xmin) / n, dy = (rango.ymax - rango.ymin) / n;
  var valores = [];
  for (var i = 0; i <= n; i++) {
    valores.push([]);
    for (var j = 0; j <= n; j++) {
      var v = f(rango.xmin + i * dx, rango.ymin + j * dy);
      valores[i].push(v === 0 ? 1e-300 : v);   // un 0 exacto se trata como "positivo"
    }
  }
  // Punto donde la recta entre (x1,y1,v1) y (x2,y2,v2) vale 0.
  function cruce(x1, y1, v1, x2, y2, v2) {
    var t = v1 / (v1 - v2);
    return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)];
  }
  for (var a = 0; a < n; a++) {
    for (var b = 0; b < n; b++) {
      var x0 = rango.xmin + a * dx, y0 = rango.ymin + b * dy, x1 = x0 + dx, y1 = y0 + dy;
      var v00 = valores[a][b], v10 = valores[a + 1][b], v11 = valores[a + 1][b + 1], v01 = valores[a][b + 1];
      // Celdas con valores no finitos o enormes (cerca de una asíntota) se saltan:
      // ahí f cambia de signo "por el infinito", no porque pase la curva.
      var celda = [v00, v10, v11, v01];
      if (celda.some(function (v) { return !isFinite(v) || Math.abs(v) > 1e6; })) { continue; }
      var puntos = [];
      if (v00 * v10 < 0) { puntos.push(cruce(x0, y0, v00, x1, y0, v10)); }   // borde de abajo
      if (v10 * v11 < 0) { puntos.push(cruce(x1, y0, v10, x1, y1, v11)); }   // derecha
      if (v01 * v11 < 0) { puntos.push(cruce(x0, y1, v01, x1, y1, v11)); }   // arriba
      if (v00 * v01 < 0) { puntos.push(cruce(x0, y0, v00, x0, y1, v01)); }   // izquierda
      if (puntos.length >= 2) { segmentos.push([puntos[0], puntos[1]]); }
      if (puntos.length === 4) { segmentos.push([puntos[2], puntos[3]]); }
    }
  }
  return segmentos;
}

// Rango cuadrado que contiene los puntos (con margen). Ignora puntos absurdos
// de una divergencia.
function rangoParaPuntos(puntos) {
  var validos = puntos.filter(function (p) {
    return isFinite(p[0]) && isFinite(p[1]) && Math.abs(p[0]) < 1e3 && Math.abs(p[1]) < 1e3;
  });
  if (validos.length === 0) { return { xmin: -5, xmax: 5, ymin: -5, ymax: 5 }; }
  var xs = validos.map(function (p) { return p[0]; }), ys = validos.map(function (p) { return p[1]; });
  var cx = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
  var cy = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
  var lado = Math.max(Math.max.apply(null, xs) - Math.min.apply(null, xs), Math.max.apply(null, ys) - Math.min.apply(null, ys));
  var mitad = Math.max(lado * 0.65, 2);
  // Bordes redondeados a medios (−1.5 en vez de −1.37) para que los ejes se lean fácil.
  function abajo(v) { return Math.floor(v * 2) / 2; }
  function arriba(v) { return Math.ceil(v * 2) / 2; }
  return { xmin: abajo(cx - mitad), xmax: arriba(cx + mitad), ymin: abajo(cy - mitad), ymax: arriba(cy + mitad) };
}

// Escala 1:1: el área de dibujo casi nunca es cuadrada (la leyenda y los ejes
// ocupan espacio), así que se agranda el eje que lo necesite para que 1 unidad
// mida lo mismo en x y en y. Así una circunferencia se ve redonda, no como elipse.
function rangoUnoAUno(base, ancho, alto) {
  var spanX = base.xmax - base.xmin, spanY = base.ymax - base.ymin;
  var porPixel = Math.max(spanX / ancho, spanY / alto);   // unidades por píxel en común
  var nuevoX = porPixel * ancho, nuevoY = porPixel * alto;
  var cx = (base.xmin + base.xmax) / 2, cy = (base.ymin + base.ymax) / 2;
  return { xmin: cx - nuevoX / 2, xmax: cx + nuevoX / 2, ymin: cy - nuevoY / 2, ymax: cy + nuevoY / 2 };
}

// Segmentos → datos de Chart.js: cada segmento son 2 puntos y un punto NaN
// que corta la línea (así no se unen trozos que no son vecinos).
function segmentosADatos(segmentos) {
  var datos = [];
  segmentos.forEach(function (s) {
    datos.push({ x: s[0][0], y: s[0][1] }, { x: s[1][0], y: s[1][1] }, { x: NaN, y: NaN });
  });
  return datos;
}

// datos: { funciones: [f1(x,y), f2(x,y)], etiquetas, camino: [[x,y]…], final: [x,y], variables, convergio }
function dibujarGraficaCurvas(canvas, datos) {
  var colores = coloresDelTema();
  configurarChart(colores);
  var base = rangoParaPuntos(datos.camino.concat([datos.final]));
  // Ecuación 1: línea continua oscura. Ecuación 2: gris punteada (sin usar el
  // ámbar, que en la app significa "advertencia").
  var estilos = [{ color: colores.grafito, guiones: [] }, { color: colores.texto, guiones: [7, 4] }];

  var conjuntos = datos.funciones.map(function (f, i) {
    return {
      label: ecuacionBonita(datos.etiquetas[i]),
      data: [],                                 // se calcula al conocer el tamaño del área
      showLine: true, spanGaps: false, pointRadius: 0, borderWidth: 2,
      borderColor: estilos[i].color, backgroundColor: estilos[i].color, borderDash: estilos[i].guiones
    };
  });
  if (datos.camino.length > 1) {
    conjuntos.push({
      label: 'Iteraciones',
      data: datos.camino.map(function (p) { return { x: p[0], y: p[1] }; }),
      showLine: true, borderColor: colores.tinta, backgroundColor: colores.tinta,
      pointRadius: 3, borderWidth: 1.5
    });
  }
  conjuntos.push({
    label: datos.convergio ? 'Solución hallada' : 'Último valor calculado',
    data: [{ x: datos.final[0], y: datos.final[1] }],
    pointRadius: 7, pointHoverRadius: 8,
    backgroundColor: datos.convergio ? colores.converge : colores.falla,
    borderColor: datos.convergio ? colores.converge : colores.falla
  });

  // Plugin: cuando Chart.js ya sabe el tamaño del área de dibujo, ajusta la escala
  // a 1:1 y calcula las curvas en ese rango. Se repite solo si cambia el tamaño.
  var escalaUnoAUno = {
    id: 'escalaUnoAUno',
    afterLayout: function (grafica) {
      var area = grafica.chartArea;
      var clave = Math.round(area.width) + 'x' + Math.round(area.height);
      if (grafica.$tamanoAjustado === clave || area.width <= 0 || area.height <= 0) { return; }
      grafica.$tamanoAjustado = clave;
      var rango = rangoUnoAUno(base, area.width, area.height);
      grafica.options.scales.x.min = rango.xmin; grafica.options.scales.x.max = rango.xmax;
      grafica.options.scales.y.min = rango.ymin; grafica.options.scales.y.max = rango.ymax;
      datos.funciones.forEach(function (f, i) {
        grafica.data.datasets[i].data = segmentosADatos(segmentosCurvaImplicita(f, rango, 140));
      });
      grafica.update('none');
    }
  };

  // Marcas de los ejes: mismo formato que el resto (signo −) y sin rótulos en los
  // bordes, que tras el ajuste 1:1 quedan en valores raros como −1.37.
  var marcas = { font: { family: letraNumeros() }, includeBounds: false,
    callback: function (valor) { return numeroCorto(valor, 2); } };
  var grafica = new Chart(canvas, {
    type: 'scatter',
    data: { datasets: conjuntos },
    plugins: [escalaUnoAUno],
    options: {
      animation: false,
      aspectRatio: 1,
      scales: {
        x: { min: base.xmin, max: base.xmax, title: { display: true, text: datos.variables[0] },
             grid: { color: colores.rejilla }, ticks: marcas },
        y: { min: base.ymin, max: base.ymax, title: { display: true, text: datos.variables[1] },
             grid: { color: colores.rejilla }, ticks: marcas }
      },
      plugins: {
        legend: { labels: { usePointStyle: true, boxWidth: 24, filter: function (item) { return item.text; } } },
        tooltip: { callbacks: { label: function (c) {
          return '(' + numeroCorto(c.parsed.x, 4) + ', ' + numeroCorto(c.parsed.y, 4) + ')';
        } } }
      }
    }
  });
  graficasActivas.push(grafica);
  return grafica;
}
