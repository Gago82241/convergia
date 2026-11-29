// dom.js — Ayudas pequeñas para construir la interfaz sin repetir código.
// Solo crean elementos y dibujan fórmulas; no saben nada de matemática.

// crear('p', { class: 'nota' }, ['Hola']) → <p class="nota">Hola</p>
// Los hijos pueden ser textos o elementos. Los atributos on… son eventos.
function crear(etiqueta, atributos, hijos) {
  var elemento = document.createElement(etiqueta);
  var attrs = atributos || {};
  Object.keys(attrs).forEach(function (nombre) {
    var valor = attrs[nombre];
    if (valor === null || valor === undefined || valor === false) { return; }
    if (nombre.indexOf('on') === 0 && typeof valor === 'function') {
      elemento.addEventListener(nombre.slice(2), valor);
    } else if (nombre === 'texto') {
      elemento.textContent = valor;
    } else if (valor === true) {
      elemento.setAttribute(nombre, '');
    } else {
      elemento.setAttribute(nombre, valor);
    }
  });
  agregarHijos(elemento, hijos);
  return elemento;
}

function agregarHijos(elemento, hijos) {
  (Array.isArray(hijos) ? hijos : (hijos === undefined ? [] : [hijos])).forEach(function (hijo) {
    if (hijo === null || hijo === undefined || hijo === false) { return; }
    elemento.appendChild(typeof hijo === 'string' || typeof hijo === 'number'
      ? document.createTextNode(String(hijo)) : hijo);
  });
}

function vaciar(elemento) {
  while (elemento.firstChild) { elemento.removeChild(elemento.firstChild); }
  return elemento;
}

// Fórmula con KaTeX. Si KaTeX no cargó o la fórmula falla, muestra el texto
// tal cual: nunca una pantalla en blanco.
function formula(tex, enBloque) {
  var contenedor = crear(enBloque ? 'div' : 'span', { class: enBloque ? 'formula formula-bloque' : 'formula' });
  if (typeof katex !== 'undefined') {
    try {
      // trust: solo se permite \htmlClass (para pintar con CSS la fila operada de L·U).
      katex.render(tex, contenedor, { displayMode: !!enBloque, throwOnError: false, strict: false,
        trust: function (contexto) { return contexto.command === '\\htmlClass'; } });
      return contenedor;
    } catch (e) { /* cae al texto plano */ }
  }
  contenedor.textContent = tex;
  return contenedor;
}

// Notación científica con superíndice de verdad: "1.23 × 10^-7" → 1.23 × 10⁻⁷
function nodoCientifico(valor) {
  var partes = /^(.*) × 10\^(-?\d+)$/.exec(formatearCientifico(valor));
  if (!partes) { return crear('span', {}, formatearCientifico(valor)); }
  return crear('span', { class: 'cientifico' }, [partes[1] + ' × 10', crear('sup', {}, partes[2].replace('-', '−'))]);
}

// ---------- Números en LaTeX ----------

// Número para las fórmulas del procedimiento: redondeado a los decimales
// elegidos pero sin ceros sobrantes (9 y no 9.0000; 0.3333 sigue igual).
// decimales = null → el número tal cual (para la vista previa).
// KaTeX recibe el guion normal "-" y él mismo lo dibuja como signo menos.
function texNumero(valor, decimales) {
  var texto = (decimales === null ? numeroParaMensaje(valor) : numeroCorto(valor, decimales)).replace(/−/g, '-');
  var cientifico = /^(.*) × 10\^(-?\d+)$/.exec(texto);       // "1.23 × 10^9"
  if (cientifico) { return cientifico[1] + ' \\times 10^{' + cientifico[2] + '}'; }
  return texto.replace('∞', '\\infty');
}

// Matriz como LaTeX: [[1,2],[3,4]] → \begin{bmatrix}1&2\\3&4\end{bmatrix}
// resaltar (opcional): { fila: q, pivote: [i, j] } → la fila q va en tinta azul
// (clase CSS .fila-operada) y el pivote enmarcado, para ver qué cambió en L·U.
function texMatriz(M, decimales, resaltar) {
  var r = resaltar || {};
  return '\\begin{bmatrix}' + M.map(function (fila, i) {
    return fila.map(function (v, j) {
      var celda = texNumero(v, decimales);
      if (r.pivote && r.pivote[0] === i && r.pivote[1] === j) { celda = '\\boxed{' + celda + '}'; }
      if (r.fila === i) { celda = '\\htmlClass{fila-operada}{' + celda + '}'; }
      return celda;
    }).join(' & ');
  }).join(' \\\\ ') + '\\end{bmatrix}';
}

// Vector columna
function texVector(v, decimales) {
  return texMatriz(v.map(function (x) { return [x]; }), decimales);
}

// Matriz aumentada [A | b]
function texAumentada(A, b, decimales) {
  var columnas = A[0].map(function () { return 'r'; }).join('') + '|r';
  return '\\left[\\begin{array}{' + columnas + '}' + A.map(function (fila, i) {
    return fila.map(function (v) { return texNumero(v, decimales); }).join(' & ') + ' & ' + texNumero(b[i], decimales);
  }).join(' \\\\ ') + '\\end{array}\\right]';
}

// Nombre de variable en LaTeX: x1 → x_{1}
function texVariable(nombre) {
  var m = /^([a-zA-Z])_?(\d+)$/.exec(nombre);
  return m ? m[1] + '_{' + m[2] + '}' : nombre;
}

// Número dentro de una suma: los negativos van entre paréntesis → 2·(−3)
function texFactor(valor, decimales) {
  var t = texNumero(valor, decimales);
  return valor < 0 ? '(' + t + ')' : t;
}
