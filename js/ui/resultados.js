// resultados.js — Pantalla "Resultado": respuesta destacada, avisos y procedimiento.
// Solo DIBUJA lo que devolvió el método ({ resultado, pasos, iteraciones, avisos }).
// Cada paso lleva una nota al margen que explica el porqué.

// Texto del estado final, para que quede claro si hay solución o no.
function describirEstado(metodo, resultado) {
  if (metodo === 'lu') { return { clase: 'estado-directo', texto: 'Solución exacta (método directo)', titulo: 'Solución' }; }
  var n = resultado.iteracionesRealizadas;
  switch (resultado.estado) {
    case 'convergio':
      return { clase: 'estado-convergio', texto: 'Convergió en ' + n + (n === 1 ? ' iteración' : ' iteraciones'), titulo: 'Solución aproximada' };
    case 'tope':
      return { clase: 'estado-problema', texto: 'No convergió en ' + n + ' iteraciones', titulo: 'Última aproximación (no es la solución)' };
    case 'diverge':
      return { clase: 'estado-problema', texto: 'El método diverge', titulo: 'Último valor calculado (no es la solución)' };
    case 'jacobiano-singular':
      return { clase: 'estado-problema', texto: 'Se detuvo: el jacobiano es singular', titulo: 'Último punto válido' };
    default:
      return { clase: 'estado-problema', texto: 'Se detuvo: las ecuaciones no se pueden evaluar', titulo: 'Último punto válido' };
  }
}

function dibujarAvisos(avisos) {
  return crear('div', {}, avisos.map(function (a) {
    var titulo = a.tipo === 'error' ? 'No se pudo resolver' : (a.tipo === 'advertencia' ? 'Atención' : 'Nota');
    return crear('div', { class: 'aviso aviso-' + a.tipo }, [crear('strong', {}, titulo), crear('p', {}, a.mensaje)]);
  }));
}

// Problemas de contexto: una cantidad negativa no tiene sentido físico.
function avisoNegativos(variables, x, decimales) {
  var negativas = [];
  x.forEach(function (v, i) { if (v < -1e-9) { negativas.push(variables[i] + ' = ' + formatearNumero(v, decimales)); } });
  if (negativas.length === 0) { return null; }
  return { tipo: 'advertencia', mensaje: 'La solución tiene cantidades negativas (' + negativas.join(', ') + '). ' +
    'Matemáticamente es correcta, pero no es una solución físicamente válida para este problema.' };
}

// ---------- Pantalla ----------

// contexto: { metodo, sistema, salida, sinNegativos, decimales }
function dibujarResultado(contenedor, contexto, acciones) {
  vaciar(contenedor);
  var metodo = METODOS[contexto.metodo];
  var salida = contexto.salida;
  var d = contexto.decimales;

  contenedor.appendChild(crear('div', { class: 'encabezado-pantalla' }, [
    crear('h2', { id: 'titulo-resultado', tabindex: '-1' }, 'Resultado con ' + metodo.nombre)
  ]));

  if (!salida.resultado) {
    // El método no pudo calcular: mensaje amable y vuelta al formulario.
    contenedor.appendChild(crear('div', { class: 'hoja respuesta estado-problema' }, [dibujarAvisos(salida.avisos)]));
    contenedor.appendChild(dibujarAcciones(contexto, acciones));
    return;
  }

  var r = salida.resultado;
  var variables = contexto.sistema.variables;
  var estado = describirEstado(contexto.metodo, r);

  // Respuesta destacada
  var respuesta = crear('div', { class: 'hoja respuesta ' + estado.clase }, [
    crear('p', { class: 'estado' }, estado.texto),
    crear('h3', {}, estado.titulo),
    crear('div', { class: 'valores' }, r.x.map(function (v, i) {
      return crear('div', { class: 'valor' }, [crear('span', { class: 'nombre-variable' }, variables[i]), ' = ', formatearNumero(v, d)]);
    })),
    dibujarDatos(contexto.metodo, r, d)
  ]);
  contenedor.appendChild(respuesta);

  var avisos = salida.avisos.slice();
  if (contexto.sinNegativos) {
    var negativo = avisoNegativos(variables, r.x, d);
    if (negativo) { avisos.unshift(negativo); }
  }
  if (avisos.length > 0) { contenedor.appendChild(dibujarAvisos(avisos)); }

  // Procedimiento
  var hoja = crear('div', { class: 'hoja' }, [crear('h3', {}, 'Procedimiento')]);
  hoja.appendChild(dibujarProcedimiento(contexto, d));
  contenedor.appendChild(hoja);

  contenedor.appendChild(dibujarAcciones(contexto, acciones));
}

// Datos de comprobación debajo de la respuesta.
function dibujarDatos(metodo, r, d) {
  var filas = [];
  if (metodo === 'lu') {
    filas.push(['Determinante |A| = |L|·|U|', formatearNumero(r.determinante, d)]);
    filas.push(['Comprobación A·x = b, mayor diferencia', nodoCientifico(r.residuo)]);
  } else {
    if (r.error !== null) { filas.push(['Error de la última iteración', [nodoCientifico(r.error), r.criterio === 'relativo' ? ' %' : '']]); }
    filas.push(['Tolerancia ε', [nodoCientifico(r.tolerancia), r.criterio === 'relativo' ? ' %' : '']]);
    filas.push([metodo === 'newton' ? 'Comprobación F(x) ≈ 0, mayor valor' : 'Comprobación A·x ≈ b, mayor diferencia',
      nodoCientifico(r.residuo)]);
  }
  return crear('dl', { class: 'datos-resultado' }, filas.map(function (f) {
    return crear('div', {}, [crear('dt', {}, f[0] + ':'), crear('dd', {}, f[1])]);
  }));
}

// Botones del final: la app nunca "termina".
function dibujarAcciones(contexto, acciones) {
  var zonaOtros = crear('div', { class: 'otros-metodos' });
  zonaOtros.hidden = true;
  var otros = acciones.metodosCompatibles();

  var botones = crear('div', { class: 'acciones' }, [
    crear('button', { type: 'button', class: 'boton boton-principal', onclick: acciones.resolverOtro }, 'Resolver otro problema'),
    crear('button', { type: 'button', class: 'boton', 'aria-expanded': 'false', onclick: function () {
      zonaOtros.hidden = !zonaOtros.hidden;
      this.setAttribute('aria-expanded', zonaOtros.hidden ? 'false' : 'true');
    } }, 'Probar otro método con este problema'),
    crear('button', { type: 'button', class: 'boton boton-texto', onclick: acciones.editar }, 'Editar los datos')
  ]);

  if (otros.length === 0) {
    zonaOtros.appendChild(crear('p', { class: 'ayuda' }, 'Este sistema no es lineal: Newton-Raphson es el único método de Convergia que lo resuelve.'));
  } else {
    otros.forEach(function (clave) {
      zonaOtros.appendChild(crear('button', { type: 'button', class: 'boton', onclick: function () { acciones.cambiarMetodo(clave); } },
        METODOS[clave].nombre));
    });
  }
  return crear('div', {}, [botones, zonaOtros]);
}

// ---------- Procedimiento ----------

// Un paso del procedimiento: contenido a la izquierda y nota al margen a la derecha.
function paso(titulo, contenido, nota) {
  return crear('li', { class: 'paso' }, [
    crear('div', { class: 'paso-cuerpo' }, [crear('h3', {}, titulo)].concat(contenido)),
    nota ? crear('aside', { class: 'nota-margen' }, nota) : null
  ]);
}

function dibujarProcedimiento(contexto, d) {
  var lista = crear('ol', { class: 'procedimiento' });
  var pasos = contexto.metodo === 'lu' ? pasosLU(contexto, d)
    : (contexto.metodo === 'newton' ? pasosNewton(contexto, d) : pasosIterativos(contexto, d));
  pasos.forEach(function (p) { lista.appendChild(p); });
  return lista;
}

// --- L·U ---
function pasosLU(contexto, d) {
  var salida = contexto.salida, v = contexto.sistema.variables, lista = [];
  var adelante = [], atras = [];

  salida.pasos.forEach(function (p) {
    if (p.tipo === 'inicio') {
      lista.push(paso('Matriz original', [formula('A = ' + texMatriz(p.matriz, d), true)],
        'Se trabaja sobre una copia de A, que se irá convirtiendo en U. L empieza como la matriz identidad.'));
    } else if (p.tipo === 'intercambio') {
      lista.push(paso('Intercambio de filas f' + (p.filaA + 1) + ' ↔ f' + (p.filaB + 1), [formula(texMatriz(p.matriz, d), true)],
        'El pivote era 0 y no se puede dividir entre 0. Se intercambian filas (pivoteo parcial): ahora P·A = L·U.'));
    } else if (p.tipo === 'operacion') {
      var q = p.filaDestino + 1, f = p.filaPivote + 1;
      var elemento = -p.lambda * p.pivote;      // el valor que había debajo del pivote
      lista.push(paso('Operación f' + q + ' ← f' + q + ' + λ·f' + f, [
        formula('\\lambda = -\\dfrac{a_{' + q + f + '}}{a_{' + f + f + '}} = -\\dfrac{' + texNumero(elemento, d) + '}{' +
          texNumero(p.pivote, d) + '} = ' + texNumero(p.lambda, d), true),
        formula('f_{' + q + '} \\leftarrow f_{' + q + '} + (' + texNumero(p.lambda, d) + ')\\, f_{' + f + '}', true),
        formula(texMatriz(p.matriz, d), true)
      ], 'λ se elige para que el elemento debajo del pivote se vuelva 0. En L se guarda −λ = ' +
        numeroCorto(-p.lambda, d) + ' en la fila ' + q + ', columna ' + f + '.'));
    } else if (p.tipo === 'factores') {
      lista.push(paso('Matrices L y U', [formula('L = ' + texMatriz(p.L, d), true), formula('U = ' + texMatriz(p.U, d), true)],
        'L tiene unos en la diagonal y guarda los multiplicadores. U es la matriz que quedó triangular superior.'));
    } else if (p.tipo === 'adelante') {
      adelante.push(formula('y_{' + (p.indice + 1) + '} = ' + texNumero(p.b, d) + p.terminos.map(function (t, j) {
        return ' - ' + texFactor(t.coeficiente, d) + '\\cdot' + texFactor(t.valor, d);
      }).join('') + ' = ' + texNumero(p.valor, d), true));
    } else if (p.tipo === 'atras') {
      var numerador = texNumero(p.y, d) + p.terminos.map(function (t) {
        return ' - ' + texFactor(t.coeficiente, d) + '\\cdot' + texFactor(t.valor, d);
      }).join('');
      atras.push(formula(texVariable(v[p.indice]) + ' = \\dfrac{' + numerador + '}{' + texNumero(p.divisor, d) + '} = ' +
        texNumero(p.valor, d), true));
    } else if (p.tipo === 'comprobacion') {
      lista.push(paso('Sustitución hacia adelante: L·y = b', adelante,
        'Se resuelve de arriba hacia abajo. Como L tiene unos en la diagonal, no hay que dividir.'));
      lista.push(paso('Sustitución hacia atrás: U·x = y', atras,
        'Se resuelve de abajo hacia arriba: la última incógnita solo depende de sí misma, y cada una usa las ya halladas.'));
      lista.push(paso('Comprobación A·x = b', [formula('A\\,x = ' + texVector(p.Ax, d) + ' \\qquad b = ' + texVector(p.b, d), true)],
        'Se multiplica la matriz original por la solución. Si da b (diferencia ≈ 0), la solución es correcta.'));
    }
  });
  return lista;
}

// --- Jacobi y Gauss-Seidel/SOR ---
function pasosIterativos(contexto, d) {
  var salida = contexto.salida, v = contexto.sistema.variables, lista = [];
  var esGS = contexto.metodo === 'gaussSeidel';

  salida.pasos.forEach(function (p) {
    if (p.tipo === 'dominancia') {
      lista.push(paso('Revisión de diagonal dominante', p.revision.filas.map(function (f) {
        var i = f.fila + 1;
        return formula('|a_{' + i + i + '}| = ' + texNumero(f.diagonal, null) + (f.cumple ? ' > ' : ' \\le ') +
          texNumero(f.sumaResto, null) + '\\quad \\text{' + (f.cumple ? 'cumple' : 'no cumple') + '}', true);
      }), 'En cada fila, |aᵢᵢ| debe ser mayor que la suma de los demás |aᵢⱼ|. Es condición suficiente, no necesaria, para que el método converja.'));
    } else if (p.tipo === 'permutacion') {
      lista.push(paso('Reordenar las ecuaciones', [
        crear('p', {}, 'Nuevo orden: ' + p.orden.map(function (fila) { return 'ecuación ' + (fila + 1); }).join(', ') + '.'),
        formula(texAumentada(p.matriz, p.b, null), true)
      ], 'Cambiar el orden de las ecuaciones no cambia la solución, pero deja los números grandes en la diagonal.'));
    }
  });

  lista.push(paso('Tabla de iteraciones', [tablaIteraciones(salida.iteraciones, v, d)],
    'Cada fila es una iteración. Verde: el error max |xᵢ⁽ᵏ⁾ − xᵢ⁽ᵏ⁻¹⁾| ya es ≤ ε y el método se detiene.'));

  var iteraciones = salida.pasos.filter(function (p) { return p.tipo === 'iteracion'; });
  lista.push(paso('Cálculo de cada iteración', iteraciones.map(function (p, indice) {
    return detallePlegable('Iteración ' + p.k, indice === 0, function () { return detalleIterativo(p, v, d, esGS); });
  }), esGS
    ? 'Gauss-Seidel usa cada valor nuevo apenas lo calcula: en la fórmula, los términos con (k) ya son de esta iteración.'
    : 'Jacobi calcula todas las incógnitas con los valores de la iteración anterior (k − 1).'));
  return lista;
}

function detalleIterativo(p, v, d, esGS) {
  var k = p.k;
  return p.detalle.map(function (det) {
    var i = det.i, xi = texVariable(v[i]);
    var simbolos = det.terminos.map(function (t) {
      var sup = t.actualizado ? '(' + k + ')' : '(' + (k - 1) + ')';
      return ' - ' + texFactor(t.coeficiente, d) + '\\, ' + texVariable(v[t.j]) + '^{' + sup + '}';
    }).join('');
    var numeros = det.terminos.map(function (t) {
      return ' - ' + texFactor(t.coeficiente, d) + '\\cdot' + texFactor(t.valor, d);
    }).join('');
    var nombreGS = esGS && det.omega !== 1 ? xi + '^{GS}' : xi + '^{(' + k + ')}';
    var lineas = [formula(nombreGS + ' = \\dfrac{' + texNumero(det.b, d) + simbolos + '}{' + texNumero(det.diagonal, d) + '} = \\dfrac{' +
      texNumero(det.b, d) + numeros + '}{' + texNumero(det.diagonal, d) + '} = ' +
      texNumero(esGS ? det.valorGaussSeidel : det.valor, d), true)];
    if (esGS && det.omega !== 1) {
      lineas.push(formula(xi + '^{(' + k + ')} = (1 - ' + texNumero(det.omega, null) + ')\\cdot' + texFactor(det.anterior, d) +
        ' + ' + texNumero(det.omega, null) + '\\cdot' + texFactor(det.valorGaussSeidel, d) + ' = ' + texNumero(det.valor, d), true));
    }
    return crear('div', {}, lineas);
  }).concat([crear('p', { class: 'ayuda' }, ['Error: ', nodoCientifico(p.error), p.cumple ? ' ≤ ε, se detiene.' : ' > ε, se sigue iterando.'])]);
}

// --- Newton-Raphson ---
function pasosNewton(contexto, d) {
  var salida = contexto.salida, v = contexto.sistema.variables, lista = [];
  salida.pasos.forEach(function (p) {
    if (p.tipo === 'jacobiana') {
      var J = p.jacobiana.map(function (fila) { return fila.map(function (c) { return c.tex; }).join(' & '); }).join(' \\\\ ');
      lista.push(paso('Sistema y matriz Jacobiana', p.ecuaciones.map(function (e, i) {
        return formula('F_{' + (i + 1) + '} = ' + e.tex, true);
      }).concat([formula('J = \\begin{bmatrix}' + J + '\\end{bmatrix}', true)]),
        'La Jacobiana tiene las derivadas parciales Jᵢⱼ = ∂Fᵢ/∂xⱼ. Se deriva automáticamente a partir de las ecuaciones.'));
    }
  });

  lista.push(paso('Tabla de iteraciones', [tablaIteraciones(salida.iteraciones, v, d)],
    'Cada fila es una iteración. Verde: el error max |xᵢ⁽ᵏ⁾ − xᵢ⁽ᵏ⁻¹⁾| ya es ≤ ε. Cerca de la solución, Newton duplica los decimales correctos en cada paso.'));

  var calculos = salida.pasos.filter(function (p) { return p.tipo === 'iteracion' || p.tipo === 'singular'; });
  lista.push(paso('Cálculo de cada iteración', calculos.map(function (p, indice) {
    return detallePlegable('Iteración ' + p.k, indice === 0, function () { return detalleNewton(p, d); });
  }), v.length === 2
    ? 'En 2×2 la inversa se calcula con la fórmula de clase: J⁻¹ = 1/(ad − bc)·[[d, −b], [−c, a]].'
    : 'En 3×3, en vez de invertir J, se resuelve J·Δ = F con factorización L·U, que da lo mismo que J⁻¹·F.'));
  return lista;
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
    lineas.push(formula('\\det J = ad - bc = ' + texFactor(J[0][0], d) + '\\cdot' + texFactor(J[1][1], d) + ' - ' +
      texFactor(J[0][1], d) + '\\cdot' + texFactor(J[1][0], d) + ' = ' + texNumero(det.det, d), true));
    lineas.push(formula('J^{-1} = \\dfrac{1}{' + texNumero(det.det, d) + '}\\begin{bmatrix}' + texNumero(J[1][1], d) + ' & ' +
      texNumero(-J[0][1], d) + ' \\\\ ' + texNumero(-J[1][0], d) + ' & ' + texNumero(J[0][0], d) + '\\end{bmatrix}', true));
    lineas.push(formula('J^{-1} = ' + texMatriz(det.inversa, d) + ',\\qquad J^{-1}F = ' + texVector(det.delta, d), true));
    lineas.push(formula('X^{(' + k + ')} = ' + anterior + ' - J^{-1}F', true));
    lineas.push(formula('X^{(' + k + ')} = ' + texVector(p.anterior, d) + ' - ' + texVector(det.delta, d) + ' = ' + texVector(p.x, d), true));
  } else {
    lineas.push(formula('\\det J = ' + texNumero(det.det, d), true));
    lineas.push(formula('J\\,\\Delta = F \\;\\Rightarrow\\; \\Delta = ' + texVector(det.delta, d), true));
    lineas.push(formula('X^{(' + k + ')} = ' + anterior + ' - \\Delta', true));
    lineas.push(formula('X^{(' + k + ')} = ' + texVector(p.anterior, d) + ' - ' + texVector(det.delta, d) + ' = ' + texVector(p.x, d), true));
  }
  lineas.push(crear('p', { class: 'ayuda' }, ['Error: ', nodoCientifico(p.error), p.cumple ? ' ≤ ε, se detiene.' : ' > ε, se sigue iterando.']));
  return lineas;
}

// --- Piezas comunes ---

function tablaIteraciones(iteraciones, variables, d) {
  var encabezado = crear('tr', {}, [crear('th', { scope: 'col' }, 'k')]
    .concat(variables.map(function (v) { return crear('th', { scope: 'col' }, v); }))
    .concat([crear('th', { scope: 'col' }, 'Error')]));
  var filas = iteraciones.map(function (it) {
    var clase = it.k === 0 ? '' : (it.cumple ? 'cumple' : 'no-cumple');
    return crear('tr', { class: clase }, [crear('td', {}, String(it.k))]
      .concat(it.x.map(function (valor) { return crear('td', {}, formatearNumero(valor, d)); }))
      .concat([crear('td', { class: 'celda-error' }, it.error === null ? '—' : nodoCientifico(it.error))]));
  });
  return crear('div', { class: 'tabla-iteraciones' }, crear('table', {}, [crear('thead', {}, encabezado), crear('tbody', {}, filas)]));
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
