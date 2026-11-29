// procedimiento.js — El procedimiento de cada método, en tres formas:
//   · lista completa (todo a la vista; las iteraciones en bloques plegables)
//   · paso a paso (Anterior / Siguiente / Reproducir; cada iteración es un paso)
//   · texto plano (para "Copiar procedimiento")
//
// Cada paso se describe UNA sola vez como { titulo, nota, contenido(), texto() }
// y las tres formas salen de esa misma descripción: así siempre coinciden.
// Un grupo de iteraciones es { titulo, nota, iteraciones: [pasos…] }.

// ---------- Texto plano ----------

function txt(valor, d) { return d === null ? numeroParaMensaje(valor) : numeroCorto(valor, d); }
function txtFactor(valor, d) { var t = txt(valor, d); return valor < 0 ? '(' + t + ')' : t; }
function txtVector(v, d) { return '(' + v.map(function (x) { return txt(x, d); }).join(', ') + ')'; }

// Matriz con columnas alineadas: [  1   2 ]
function txtMatriz(M, d) {
  var celdas = M.map(function (fila) { return fila.map(function (v) { return txt(v, d); }); });
  var ancho = 0;
  celdas.forEach(function (fila) { fila.forEach(function (c) { ancho = Math.max(ancho, c.length); }); });
  return celdas.map(function (fila) {
    return '[ ' + fila.map(function (c) { return (new Array(ancho - c.length + 1)).join(' ') + c; }).join('  ') + ' ]';
  }).join('\n');
}

function txtTabla(iteraciones, variables, d) {
  var filas = [['k'].concat(variables).concat(['Error'])].concat(iteraciones.map(function (it) {
    return [String(it.k)].concat(it.x.map(function (v) { return formatearNumero(v, d); }))
      .concat([it.error === null ? '—' : formatearCientifico(it.error) + (it.k > 0 ? (it.cumple ? '  ✓' : '') : '')]);
  }));
  var anchos = filas[0].map(function (_, j) {
    return Math.max.apply(null, filas.map(function (f) { return f[j].length; }));
  });
  return filas.map(function (f) {
    return f.map(function (c, j) { return (new Array(anchos[j] - c.length + 1)).join(' ') + c; }).join('   ');
  }).join('\n');
}

// ---------- Descripciones de los pasos ----------

function pasosDelProcedimiento(contexto, d) {
  if (contexto.metodo === 'lu') { return pasosLU(contexto, d); }
  if (contexto.metodo === 'newton') { return pasosNewton(contexto, d); }
  return pasosIterativos(contexto, d);
}

// --- L·U ---
function pasosLU(contexto, d) {
  var salida = contexto.salida, v = contexto.sistema.variables, pasos = [];
  var adelante = [], atras = [];

  salida.pasos.forEach(function (p) {
    if (p.tipo === 'inicio') {
      pasos.push({
        titulo: 'Matriz original',
        nota: 'Se trabaja sobre una copia de A, que se irá convirtiendo en U. L empieza como la matriz identidad.',
        contenido: function () { return [formula('A = ' + texMatriz(p.matriz, d), true)]; },
        texto: function () { return 'A =\n' + txtMatriz(p.matriz, d); }
      });
    } else if (p.tipo === 'intercambio') {
      pasos.push({
        titulo: 'Intercambio de filas f' + (p.filaA + 1) + ' ↔ f' + (p.filaB + 1),
        nota: 'El pivote era 0 y no se puede dividir entre 0. Se intercambian filas (pivoteo parcial): ahora P·A = L·U.',
        contenido: function () { return [formula(texMatriz(p.matriz, d), true)]; },
        texto: function () { return txtMatriz(p.matriz, d); }
      });
    } else if (p.tipo === 'operacion') {
      var q = p.filaDestino + 1, f = p.filaPivote + 1;
      var elemento = -p.lambda * p.pivote;      // el valor que había debajo del pivote
      pasos.push({
        titulo: 'Hacer cero el elemento (' + q + ', ' + f + ')',
        nota: 'λ se elige para que el elemento debajo del pivote se vuelva 0. En L se guarda −λ = ' +
          numeroCorto(-p.lambda, d) + ' en la fila ' + q + ', columna ' + f + '.',
        contenido: function () {
          return [
            formula('\\lambda = -\\dfrac{a_{' + q + f + '}}{a_{' + f + f + '}} = -\\dfrac{' + texNumero(elemento, d) + '}{' +
              texNumero(p.pivote, d) + '} = ' + texNumero(p.lambda, d), true),
            formula('f_{' + q + '} \\leftarrow f_{' + q + '} + (' + texNumero(p.lambda, d) + ')\\, f_{' + f + '}', true),
            formula(texMatriz(p.matriz, d, { fila: p.filaDestino, pivote: [p.filaPivote, p.filaPivote] }), true)
          ];
        },
        texto: function () {
          return 'λ = −a' + q + f + '/a' + f + f + ' = −' + txtFactor(elemento, d) + '/' + txtFactor(p.pivote, d) + ' = ' + txt(p.lambda, d) +
            '\nf' + q + ' ← f' + q + ' + (' + txt(p.lambda, d) + ')·f' + f + '\n' + txtMatriz(p.matriz, d);
        }
      });
    } else if (p.tipo === 'factores') {
      pasos.push({
        titulo: 'Matrices L y U',
        nota: 'L tiene unos en la diagonal y guarda los multiplicadores. U es la matriz que quedó triangular superior.',
        contenido: function () { return [formula('L = ' + texMatriz(p.L, d), true), formula('U = ' + texMatriz(p.U, d), true)]; },
        texto: function () { return 'L =\n' + txtMatriz(p.L, d) + '\nU =\n' + txtMatriz(p.U, d); }
      });
    } else if (p.tipo === 'adelante') {
      adelante.push(p);
    } else if (p.tipo === 'atras') {
      atras.push(p);
    } else if (p.tipo === 'comprobacion') {
      pasos.push({
        titulo: 'Sustitución hacia adelante: L·y = b',
        nota: 'Se resuelve de arriba hacia abajo. Como L tiene unos en la diagonal, no hay que dividir.',
        contenido: function () {
          return adelante.map(function (a) {
            return formula('y_{' + (a.indice + 1) + '} = ' + texNumero(a.b, d) + a.terminos.map(function (t) {
              return ' - ' + texFactor(t.coeficiente, d) + '\\cdot' + texFactor(t.valor, d);
            }).join('') + ' = ' + texNumero(a.valor, d), true);
          });
        },
        texto: function () {
          return adelante.map(function (a) {
            return 'y' + (a.indice + 1) + ' = ' + txt(a.b, d) + a.terminos.map(function (t) {
              return ' − ' + txtFactor(t.coeficiente, d) + '·' + txtFactor(t.valor, d);
            }).join('') + ' = ' + txt(a.valor, d);
          }).join('\n');
        }
      });
      pasos.push({
        titulo: 'Sustitución hacia atrás: U·x = y',
        nota: 'Se resuelve de abajo hacia arriba: la última incógnita solo depende de sí misma, y cada una usa las ya halladas.',
        contenido: function () {
          return atras.map(function (a) {
            var numerador = texNumero(a.y, d) + a.terminos.map(function (t) {
              return ' - ' + texFactor(t.coeficiente, d) + '\\cdot' + texFactor(t.valor, d);
            }).join('');
            return formula(texVariable(v[a.indice]) + ' = \\dfrac{' + numerador + '}{' + texNumero(a.divisor, d) + '} = ' +
              texNumero(a.valor, d), true);
          });
        },
        texto: function () {
          return atras.map(function (a) {
            return v[a.indice] + ' = (' + txt(a.y, d) + a.terminos.map(function (t) {
              return ' − ' + txtFactor(t.coeficiente, d) + '·' + txtFactor(t.valor, d);
            }).join('') + ') / ' + txtFactor(a.divisor, d) + ' = ' + txt(a.valor, d);
          }).join('\n');
        }
      });
      pasos.push({
        titulo: 'Comprobación A·x = b',
        nota: 'Se multiplica la matriz original por la solución. Si da b (diferencia ≈ 0), la solución es correcta.',
        contenido: function () { return [formula('A\\,x = ' + texVector(p.Ax, d) + ' \\qquad b = ' + texVector(p.b, d), true)]; },
        texto: function () { return 'A·x = ' + txtVector(p.Ax, d) + '    b = ' + txtVector(p.b, d); }
      });
    }
  });
  return pasos;
}

// --- Jacobi y Gauss-Seidel/SOR ---
function pasosIterativos(contexto, d) {
  var salida = contexto.salida, v = contexto.sistema.variables, pasos = [];
  var esGS = contexto.metodo === 'gaussSeidel';

  salida.pasos.forEach(function (p) {
    if (p.tipo === 'dominancia') {
      pasos.push({
        titulo: 'Revisión de diagonal dominante',
        nota: 'En cada fila, |aᵢᵢ| debe ser mayor que la suma de los demás |aᵢⱼ|. Es condición suficiente, no necesaria, para que el método converja.',
        contenido: function () {
          return p.revision.filas.map(function (f) {
            var i = f.fila + 1;
            return formula('|a_{' + i + i + '}| = ' + texNumero(f.diagonal, null) + (f.cumple ? ' > ' : ' \\le ') +
              texNumero(f.sumaResto, null) + '\\quad \\text{' + (f.cumple ? 'cumple' : 'no cumple') + '}', true);
          });
        },
        texto: function () {
          return p.revision.filas.map(function (f) {
            var i = f.fila + 1;
            return '|a' + i + i + '| = ' + numeroParaMensaje(f.diagonal) + (f.cumple ? ' > ' : ' ≤ ') +
              numeroParaMensaje(f.sumaResto) + '  ' + (f.cumple ? 'cumple' : 'no cumple');
          }).join('\n');
        }
      });
    } else if (p.tipo === 'permutacion') {
      var orden = 'Nuevo orden: ' + p.orden.map(function (fila) { return 'ecuación ' + (fila + 1); }).join(', ') + '.';
      pasos.push({
        titulo: 'Reordenar las ecuaciones',
        nota: 'Cambiar el orden de las ecuaciones no cambia la solución, pero deja los números grandes en la diagonal.',
        contenido: function () { return [crear('p', {}, orden), formula(texAumentada(p.matriz, p.b, null), true)]; },
        texto: function () {
          return orden + '\n' + txtMatriz(p.matriz.map(function (fila, i) { return fila.concat([p.b[i]]); }), null) + '   (última columna: b)';
        }
      });
    }
  });

  pasos.push({
    titulo: 'Tabla de iteraciones',
    nota: 'Cada fila es una iteración. Verde: el error max |xᵢ⁽ᵏ⁾ − xᵢ⁽ᵏ⁻¹⁾| ya es ≤ ε y el método se detiene.',
    contenido: function () { return tablaIteraciones(salida.iteraciones, v, d, convergioLaSalida(salida)); },
    texto: function () { return txtTabla(salida.iteraciones, v, d); }
  });

  var nota = esGS
    ? 'Gauss-Seidel usa cada valor nuevo apenas lo calcula: en la fórmula, los términos con (k) ya son de esta iteración.'
    : 'Jacobi calcula todas las incógnitas con los valores de la iteración anterior (k − 1).';
  pasos.push({
    titulo: 'Cálculo de cada iteración',
    nota: nota,
    iteraciones: salida.pasos.filter(function (p) { return p.tipo === 'iteracion'; }).map(function (p) {
      return {
        titulo: 'Iteración ' + p.k,
        nota: nota,
        contenido: function () { return detalleIterativo(p, v, d, esGS); },
        texto: function () { return textoIterativo(p, v, d, esGS); }
      };
    })
  });
  return pasos;
}

function detalleIterativo(p, v, d, esGS) {
  var k = p.k;
  return p.detalle.map(function (det) {
    var xi = texVariable(v[det.i]);
    var simbolos = det.terminos.map(function (t) {
      var sup = t.actualizado ? '(' + k + ')' : '(' + (k - 1) + ')';
      return ' - ' + texFactor(t.coeficiente, d) + '\\, ' + texVariable(v[t.j]) + '^{' + sup + '}';
    }).join('');
    var numeros = det.terminos.map(function (t) {
      return ' - ' + texFactor(t.coeficiente, d) + '\\cdot' + texFactor(t.valor, d);
    }).join('');
    var relaja = esGS && det.omega !== 1;
    var lineas = [
      formula((relaja ? xi + '^{GS}' : xi + '^{(' + k + ')}') + ' = \\dfrac{' + texNumero(det.b, d) + simbolos + '}{' + texNumero(det.diagonal, d) + '}', true),
      formula('\\phantom{' + xi + '} = \\dfrac{' + texNumero(det.b, d) + numeros + '}{' + texNumero(det.diagonal, d) + '} = ' +
        texNumero(esGS ? det.valorGaussSeidel : det.valor, d), true)
    ];
    if (relaja) {
      lineas.push(formula(xi + '^{(' + k + ')} = (1 - ' + texNumero(det.omega, null) + ')\\cdot' + texFactor(det.anterior, d) +
        ' + ' + texNumero(det.omega, null) + '\\cdot' + texFactor(det.valorGaussSeidel, d) + ' = ' + texNumero(det.valor, d), true));
    }
    return crear('div', { class: 'calculo-variable' }, lineas);
  }).concat([lineaError(p)]);
}

function textoIterativo(p, v, d, esGS) {
  var k = p.k;
  return p.detalle.map(function (det) {
    var relaja = esGS && det.omega !== 1;
    var linea = v[det.i] + (relaja ? '(GS)' : '(' + k + ')') + ' = (' + txt(det.b, d) + det.terminos.map(function (t) {
      return ' − ' + txtFactor(t.coeficiente, d) + '·' + txtFactor(t.valor, d);
    }).join('') + ') / ' + txtFactor(det.diagonal, d) + ' = ' + txt(esGS ? det.valorGaussSeidel : det.valor, d);
    if (relaja) {
      linea += '\n' + v[det.i] + '(' + k + ') = (1 − ' + numeroParaMensaje(det.omega) + ')·' + txtFactor(det.anterior, d) +
        ' + ' + numeroParaMensaje(det.omega) + '·' + txtFactor(det.valorGaussSeidel, d) + ' = ' + txt(det.valor, d);
    }
    return linea;
  }).join('\n') + '\nError: ' + formatearCientifico(p.error) + (p.cumple ? ' ≤ ε, se detiene.' : ' > ε, se sigue iterando.');
}

// --- Newton-Raphson ---
function pasosNewton(contexto, d) {
  var salida = contexto.salida, v = contexto.sistema.variables, pasos = [];
  salida.pasos.forEach(function (p) {
    if (p.tipo === 'jacobiana') {
      pasos.push({
        titulo: 'Sistema y matriz Jacobiana',
        nota: 'La Jacobiana tiene las derivadas parciales Jᵢⱼ = ∂Fᵢ/∂xⱼ. Se deriva automáticamente a partir de las ecuaciones.',
        contenido: function () {
          var J = p.jacobiana.map(function (fila) { return fila.map(function (c) { return c.tex; }).join(' & '); }).join(' \\\\ ');
          return p.ecuaciones.map(function (e, i) { return formula('F_{' + (i + 1) + '} = ' + e.tex, true); })
            .concat([formula('J = \\begin{bmatrix}' + J + '\\end{bmatrix}', true)]);
        },
        texto: function () {
          return p.ecuaciones.map(function (e, i) { return 'F' + (i + 1) + ' = ' + e.texto; }).join('\n') + '\nJ = ' +
            p.jacobiana.map(function (fila) { return '[ ' + fila.map(function (c) { return c.texto; }).join(' ,  ') + ' ]'; }).join('\n    ');
        }
      });
    }
  });

  pasos.push({
    titulo: 'Tabla de iteraciones',
    nota: 'Cada fila es una iteración. Verde: el error max |xᵢ⁽ᵏ⁾ − xᵢ⁽ᵏ⁻¹⁾| ya es ≤ ε. Cerca de la solución, Newton duplica los decimales correctos en cada paso.',
    contenido: function () { return tablaIteraciones(salida.iteraciones, v, d, convergioLaSalida(salida)); },
    texto: function () { return txtTabla(salida.iteraciones, v, d); }
  });

  var nota = v.length === 2
    ? 'En 2×2 la inversa se calcula con la fórmula de clase: J⁻¹ = 1/(ad − bc)·[[d, −b], [−c, a]].'
    : 'En 3×3, en vez de invertir J, se resuelve J·Δ = F con factorización L·U, que da lo mismo que J⁻¹·F.';
  pasos.push({
    titulo: 'Cálculo de cada iteración',
    nota: nota,
    iteraciones: salida.pasos.filter(function (p) { return p.tipo === 'iteracion' || p.tipo === 'singular'; }).map(function (p) {
      return {
        titulo: 'Iteración ' + p.k,
        nota: nota,
        contenido: function () { return detalleNewton(p, d); },
        texto: function () { return textoNewton(p, d); }
      };
    })
  });
  return pasos;
}

function detalleNewton(p, d) {
  var k = p.k, det = p.detalle, anterior = 'X^{(' + (k - 1) + ')}';
  var lineas = [
    formula('F\\big(' + anterior + '\\big) = ' + texVector(det.F, d), true),
    formula('J\\big(' + anterior + '\\big) = ' + texMatriz(det.J, d), true)
  ];
  if (p.tipo === 'singular') {
    lineas.push(formula('\\det J = ' + texNumero(det.det, d) + ' \\approx 0', true));
    lineas.push(crear('p', {}, 'El jacobiano no tiene inversa en este punto: Newton no puede continuar.'));
    return lineas;
  }
  if (det.inversa) {
    var J = det.J;
    lineas.push(formula('\\det J = ad - bc', true));
    lineas.push(formula('\\det J = ' + texFactor(J[0][0], d) + '\\cdot' + texFactor(J[1][1], d) + ' - ' +
      texFactor(J[0][1], d) + '\\cdot' + texFactor(J[1][0], d) + ' = ' + texNumero(det.det, d), true));
    lineas.push(formula('J^{-1} = \\dfrac{1}{' + texNumero(det.det, d) + '}\\begin{bmatrix}' + texNumero(J[1][1], d) + ' & ' +
      texNumero(-J[0][1], d) + ' \\\\ ' + texNumero(-J[1][0], d) + ' & ' + texNumero(J[0][0], d) + '\\end{bmatrix}', true));
    lineas.push(formula('J^{-1} = ' + texMatriz(det.inversa, d), true));
    lineas.push(formula('J^{-1}F = ' + texVector(det.delta, d), true));
    lineas.push(formula('X^{(' + k + ')} = ' + anterior + ' - J^{-1}F', true));
  } else {
    lineas.push(formula('\\det J = ' + texNumero(det.det, d), true));
    lineas.push(formula('J\\,\\Delta = F \\;\\Rightarrow\\; \\Delta = ' + texVector(det.delta, d), true));
    lineas.push(formula('X^{(' + k + ')} = ' + anterior + ' - \\Delta', true));
  }
  lineas.push(formula('X^{(' + k + ')} = ' + texVector(p.anterior, d) + ' - ' + texVector(det.delta, d) + ' = ' + texVector(p.x, d), true));
  lineas.push(lineaError(p));
  return lineas;
}

function textoNewton(p, d) {
  var k = p.k, det = p.detalle;
  var t = 'F(X' + (k - 1) + ') = ' + txtVector(det.F, d) + '\nJ(X' + (k - 1) + ') =\n' + txtMatriz(det.J, d);
  if (p.tipo === 'singular') { return t + '\ndet J = ' + txt(det.det, d) + ' ≈ 0: el jacobiano no tiene inversa, Newton se detiene.'; }
  if (det.inversa) {
    t += '\ndet J = ad − bc = ' + txt(det.det, d) + '\nJ⁻¹ =\n' + txtMatriz(det.inversa, d) + '\nJ⁻¹·F = ' + txtVector(det.delta, d);
  } else {
    t += '\ndet J = ' + txt(det.det, d) + '\nJ·Δ = F  →  Δ = ' + txtVector(det.delta, d);
  }
  return t + '\nX' + k + ' = ' + txtVector(p.anterior, d) + ' − ' + txtVector(det.delta, d) + ' = ' + txtVector(p.x, d) +
    '\nError: ' + formatearCientifico(p.error) + (p.cumple ? ' ≤ ε, se detiene.' : ' > ε, se sigue iterando.');
}

// ---------- Piezas visuales comunes ----------

// La decisión de cada iteración, como etiqueta visible (es el desenlace del paso).
function lineaError(p) {
  return crear('p', { class: 'etiqueta-decision ' + (p.cumple ? 'etiqueta-cumple' : 'etiqueta-sigue') },
    ['Error: ', nodoCientifico(p.error), p.cumple ? ' ≤ ε: se detiene' : ' > ε: se sigue iterando']);
}

function convergioLaSalida(salida) {
  return !!salida.resultado && salida.resultado.estado === 'convergio';
}

// convergio: si el método llegó a la solución, "todavía no cumple" se muestra en
// gris (no es un error); si no convergió, en rojo.
function tablaIteraciones(iteraciones, variables, d, convergio) {
  var encabezado = crear('tr', {}, [crear('th', { scope: 'col' }, 'k')]
    .concat(variables.map(function (v) { return crear('th', { scope: 'col' }, v); }))
    .concat([crear('th', { scope: 'col' }, 'Error')]));
  var filas = iteraciones.map(function (it, i) {
    var clase = it.k === 0 ? '' : (it.cumple ? 'cumple' : 'no-cumple');
    // --orden: las filas aparecen una tras otra (CSS); desde la 12 entran juntas
    // para que la animación nunca pase de medio segundo.
    return crear('tr', { class: clase, style: '--orden: ' + Math.min(i, 12) }, [crear('td', {}, String(it.k))]
      .concat(it.x.map(function (valor) { return crear('td', {}, formatearNumero(valor, d)); }))
      .concat([crear('td', { class: 'celda-error' }, it.error === null ? '—' : nodoCientifico(it.error))]));
  });
  var leyenda = crear('p', { class: 'leyenda-tabla' }, convergio
    ? [crear('span', { class: 'muestra', 'aria-hidden': 'true' }), 'Verde: el error ya es ≤ ε y el método se detiene.']
    : [crear('span', { class: 'muestra muestra-falla', 'aria-hidden': 'true' }), 'Rojo: el error nunca llegó a ser ≤ ε.']);
  return [leyenda, crear('div', { class: 'tabla-iteraciones' + (convergio ? '' : ' sin-convergencia') },
    crear('table', {}, [crear('thead', {}, encabezado), crear('tbody', {}, filas)]))];
}

// Un paso: contenido a la izquierda y nota al margen a la derecha.
function elementoPaso(titulo, contenido, nota) {
  return crear('li', { class: 'paso' }, [
    crear('div', { class: 'paso-cuerpo' }, [crear('h3', {}, titulo)].concat(contenido)),
    nota ? crear('aside', { class: 'nota-margen' }, nota) : null
  ]);
}

// Bloque plegable que dibuja su contenido solo al abrirse: con 100 iteraciones
// no se generan cientos de fórmulas de golpe (importante en celular).
function detallePlegable(titulo, abierto, dibujarContenido) {
  var cuerpo = crear('div');
  var dibujado = false;
  var detalles = crear('details', { class: 'detalle-iteracion' }, [crear('summary', {}, titulo), cuerpo]);
  function asegurar() {
    if (dibujado || !detalles.open) { return; }
    agregarHijos(cuerpo, dibujarContenido());
    dibujado = true;
  }
  detalles.addEventListener('toggle', asegurar);
  if (abierto) { detalles.open = true; asegurar(); }
  return detalles;
}

// En paso a paso, cada iteración del grupo se vuelve un paso propio.
function aplanarPasos(pasos) {
  var planos = [];
  pasos.forEach(function (p) {
    if (p.iteraciones) { planos = planos.concat(p.iteraciones); } else { planos.push(p); }
  });
  return planos;
}

// Todo el procedimiento en texto (para copiar).
function textoDePasos(pasos) {
  return aplanarPasos(pasos).map(function (p, i) {
    return (i + 1) + '. ' + p.titulo + '\n' + p.texto() + (p.nota ? '\n   Por qué: ' + p.nota : '');
  }).join('\n\n');
}

// ---------- Vistas: lista completa y paso a paso ----------

var vistaProcedimiento = { modo: 'lista', indice: 0, salida: null, temporizador: null, alDetener: null };
var PAUSA_REPRODUCIR = 2500;   // milisegundos entre pasos al reproducir

function detenerReproduccion() {
  if (vistaProcedimiento.temporizador) {
    clearInterval(vistaProcedimiento.temporizador);
    vistaProcedimiento.temporizador = null;
  }
  if (vistaProcedimiento.alDetener) { vistaProcedimiento.alDetener(); }
}

function dibujarListaCompleta(pasos) {
  var lista = crear('ol', { class: 'procedimiento' });
  pasos.forEach(function (p) {
    var contenido = p.iteraciones
      ? p.iteraciones.map(function (it, i) { return detallePlegable(it.titulo, i === 0, it.contenido); })
      : p.contenido();
    lista.appendChild(elementoPaso(p.titulo, contenido, p.nota));
  });
  return lista;
}

function dibujarPasoAPaso(planos) {
  var vista = vistaProcedimiento;
  var total = planos.length;
  vista.indice = Math.min(vista.indice, total - 1);

  var contador = crear('p', { class: 'contador-pasos', 'aria-live': 'polite' });
  var barra = crear('input', { type: 'range', min: '1', max: String(total), step: '1', class: 'barra-pasos',
    'aria-label': 'Ir al paso', oninput: function () { detenerReproduccion(); ir(Number(this.value) - 1); } });
  var marco = crear('div', { class: 'marco-paso' });
  var anterior = crear('button', { type: 'button', class: 'boton', onclick: function () { detenerReproduccion(); ir(vista.indice - 1); } }, 'Anterior');
  var reproducir = crear('button', { type: 'button', class: 'boton', onclick: alternarReproduccion }, 'Reproducir');
  var siguiente = crear('button', { type: 'button', class: 'boton boton-principal', onclick: function () { detenerReproduccion(); ir(vista.indice + 1); } }, 'Siguiente');

  var visor = crear('div', { class: 'visor-pasos', tabindex: '-1', onkeydown: function (e) {
    if (e.target === barra) { return; }   // la barra ya maneja sus flechas
    // Con el teclado se recorre rápido: el paso cambia sin animación.
    if (e.key === 'ArrowRight') { detenerReproduccion(); ir(vista.indice + 1, true); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { detenerReproduccion(); ir(vista.indice - 1, true); e.preventDefault(); }
  } }, [
    crear('div', { class: 'cabecera-pasos' }, [contador, barra]),
    marco,
    crear('div', { class: 'controles-pasos' }, [anterior, reproducir, siguiente])
  ]);

  vista.alDetener = function () { reproducir.textContent = 'Reproducir'; };

  function ir(indice, sinAnimacion) {
    var antes = vista.indice;
    vista.indice = Math.max(0, Math.min(total - 1, indice));
    // Un paso adelante entra desde la derecha y uno atrás desde la izquierda;
    // un salto con la barra solo aparece (no hay una dirección clara).
    var salto = vista.indice - antes;
    if (sinAnimacion) { mostrar('sin-animacion'); return; }
    mostrar(salto === 1 ? 'desde-derecha' : (salto === -1 ? 'desde-izquierda' : ''));
  }

  function mostrar(direccion) {
    var p = planos[vista.indice];
    vaciar(marco);
    // La numeración sigue la del procedimiento completo (paso 3 dice "3.").
    var lista = crear('ol', { class: 'procedimiento', style: 'counter-reset: paso ' + vista.indice });
    var elemento = elementoPaso(p.titulo, p.contenido(), p.nota);
    elemento.classList.add('paso-actual');
    if (direccion) { elemento.classList.add(direccion); }
    lista.appendChild(elemento);
    marco.appendChild(lista);
    contador.textContent = 'Paso ' + (vista.indice + 1) + ' de ' + total;
    barra.value = String(vista.indice + 1);
    anterior.disabled = vista.indice === 0;
    siguiente.disabled = vista.indice === total - 1;
  }

  function alternarReproduccion() {
    if (vista.temporizador) { detenerReproduccion(); return; }
    if (vista.indice === total - 1) { ir(0); }      // si estaba al final, empieza de nuevo
    reproducir.textContent = 'Pausar';
    vista.temporizador = setInterval(function () {
      if (vista.indice >= total - 1) { detenerReproduccion(); return; }
      ir(vista.indice + 1);
    }, PAUSA_REPRODUCIR);
  }

  mostrar();
  return visor;
}

// Procedimiento con el selector "Lista completa / Paso a paso".
function dibujarProcedimiento(contexto, d) {
  var vista = vistaProcedimiento;
  detenerReproduccion();
  if (vista.salida !== contexto.salida) {      // un resultado nuevo empieza en el paso 1
    vista.salida = contexto.salida;
    vista.indice = 0;
  }
  var pasos = pasosDelProcedimiento(contexto, d);
  var zona = crear('div');
  var botones = {
    lista: crear('button', { type: 'button', onclick: function () { cambiar('lista'); } }, 'Lista completa'),
    pasos: crear('button', { type: 'button', onclick: function () { cambiar('pasos'); } }, 'Paso a paso')
  };

  function cambiar(modo) {
    detenerReproduccion();
    vista.modo = modo;
    dibujar();
  }

  function dibujar() {
    vaciar(zona);
    botones.lista.setAttribute('aria-pressed', vista.modo === 'lista' ? 'true' : 'false');
    botones.pasos.setAttribute('aria-pressed', vista.modo === 'pasos' ? 'true' : 'false');
    zona.appendChild(vista.modo === 'lista' ? dibujarListaCompleta(pasos) : dibujarPasoAPaso(aplanarPasos(pasos)));
  }

  dibujar();
  return crear('div', {}, [
    crear('div', { class: 'selector-modo', role: 'group', 'aria-label': 'Forma de ver el procedimiento' }, [botones.lista, botones.pasos]),
    zona
  ]);
}
