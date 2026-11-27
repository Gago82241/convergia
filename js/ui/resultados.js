// resultados.js — Pantalla "Resultado": respuesta destacada, avisos, gráficas,
// procedimiento (procedimiento.js) y acciones finales.
// Solo DIBUJA lo que devolvió el método ({ resultado, pasos, iteraciones, avisos }).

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

function tituloAviso(tipo) {
  return tipo === 'error' ? 'No se pudo resolver' : (tipo === 'advertencia' ? 'Atención' : 'Nota');
}

function dibujarAvisos(avisos) {
  return crear('div', {}, avisos.map(function (a) {
    return crear('div', { class: 'aviso aviso-' + a.tipo }, [crear('strong', {}, tituloAviso(a.tipo)), crear('p', {}, a.mensaje)]);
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

function avisosCompletos(contexto) {
  var avisos = contexto.salida.avisos.slice();
  if (contexto.sinNegativos && contexto.salida.resultado) {
    var negativo = avisoNegativos(contexto.sistema.variables, contexto.salida.resultado.x, contexto.decimales);
    if (negativo) { avisos.unshift(negativo); }
  }
  return avisos;
}

// ---------- Pantalla ----------

// contexto: { metodo, sistema, salida, sinNegativos, decimales }
function dibujarResultado(contenedor, contexto, acciones) {
  destruirGraficas();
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
    contenedor.appendChild(dibujarAcciones(contexto, acciones, null));
    return;
  }

  var r = salida.resultado;
  var variables = contexto.sistema.variables;
  var estado = describirEstado(contexto.metodo, r);

  // Respuesta destacada
  contenedor.appendChild(crear('div', { class: 'hoja respuesta ' + estado.clase }, [
    crear('p', { class: 'estado' }, estado.texto),
    crear('h3', {}, estado.titulo),
    crear('div', { class: 'valores' }, r.x.map(function (v, i) {
      return crear('div', { class: 'valor' }, [crear('span', { class: 'nombre-variable' }, variables[i]), ' = ', formatearNumero(v, d)]);
    })),
    dibujarDatos(contexto.metodo, r, d)
  ]));

  var avisos = avisosCompletos(contexto);
  if (avisos.length > 0) { contenedor.appendChild(dibujarAvisos(avisos)); }

  // Gráficas (se crean después de estar en la página: Chart.js necesita medir el espacio)
  var zonaGraficas = crear('div', { class: 'hoja' });
  contenedor.appendChild(zonaGraficas);
  if (!dibujarGraficas(zonaGraficas, contexto)) { contenedor.removeChild(zonaGraficas); }

  // Procedimiento
  contenedor.appendChild(crear('div', { class: 'hoja' }, [
    crear('h3', {}, 'Procedimiento'),
    dibujarProcedimiento(contexto, d)
  ]));

  contenedor.appendChild(dibujarAcciones(contexto, acciones, function () { return textoParaCopiar(contexto); }));
}

// Datos de comprobación debajo de la respuesta.
function filasDeDatos(metodo, r, d) {
  var porcentaje = r.criterio === 'relativo' ? ' %' : '';
  var filas = [];
  if (metodo === 'lu') {
    filas.push(['Determinante |A| = |L|·|U|', formatearNumero(r.determinante, d)]);
    filas.push(['Comprobación A·x = b, mayor diferencia', r.residuo]);
  } else {
    if (r.error !== null) { filas.push(['Error de la última iteración', r.error, porcentaje]); }
    filas.push(['Tolerancia ε', r.tolerancia, porcentaje]);
    filas.push([metodo === 'newton' ? 'Comprobación F(x) ≈ 0, mayor valor' : 'Comprobación A·x ≈ b, mayor diferencia', r.residuo]);
  }
  return filas;
}

function dibujarDatos(metodo, r, d) {
  return crear('dl', { class: 'datos-resultado' }, filasDeDatos(metodo, r, d).map(function (f) {
    var valor = typeof f[1] === 'number' ? [nodoCientifico(f[1]), f[2] || ''] : f[1];
    return crear('div', {}, [crear('dt', {}, f[0] + ':'), crear('dd', {}, valor)]);
  }));
}

// ---------- Gráficas ----------

// Devuelve false si este resultado no tiene gráficas (p. ej. L·U de 3×3).
function dibujarGraficas(zona, contexto) {
  var r = contexto.salida.resultado;
  var iterativo = contexto.metodo !== 'lu';
  var dosIncognitas = contexto.sistema.variables.length === 2;
  if (!iterativo && !dosIncognitas) { return false; }

  zona.appendChild(crear('h3', {}, 'Gráficas'));
  if (typeof Chart === 'undefined') {
    zona.appendChild(crear('p', { class: 'texto-suave' }, 'No se pudo cargar la librería de gráficas (vendor/chartjs).'));
    return true;
  }
  var rejilla = crear('div', { class: 'rejilla-graficas' });
  zona.appendChild(rejilla);

  if (iterativo && contexto.salida.iteraciones.length > 1) {
    var lienzoError = crear('canvas', { role: 'img', 'aria-label': 'Error en cada iteración, en escala logarítmica' });
    rejilla.appendChild(crear('figure', { class: 'grafica' }, [
      crear('div', { class: 'lienzo lienzo-error' }, lienzoError),
      crear('figcaption', {}, 'Error en cada iteración (escala logarítmica). Cuando la línea azul baja de la línea verde (ε), el método se detiene.')
    ]));
    dibujarGraficaError(lienzoError, contexto.salida.iteraciones, r.tolerancia, r.criterio);
  }

  if (dosIncognitas) {
    var datos = datosCurvas(contexto);
    var lienzoCurvas = crear('canvas', { role: 'img', 'aria-label': 'Las dos ecuaciones del sistema y el punto donde se cortan' });
    rejilla.appendChild(crear('figure', { class: 'grafica' }, [
      crear('div', { class: 'lienzo lienzo-curvas' }, lienzoCurvas),
      crear('figcaption', {}, datos.leyenda)
    ]));
    dibujarGraficaCurvas(lienzoCurvas, datos);
  }
  return true;
}

// Prepara las dos funciones f(x, y), el camino de las iteraciones y el punto final.
function datosCurvas(contexto) {
  var s = contexto.sistema, r = contexto.salida.resultado, funciones, etiquetas;
  if (contexto.metodo === 'newton') {
    funciones = [0, 1].map(function (i) { return function (x, y) { return s.F([x, y])[i]; }; });
    etiquetas = s.ecuaciones.map(function (e) { return e.original; });
  } else {
    // Recta aᵢ₁·x + aᵢ₂·y − bᵢ = 0
    funciones = [0, 1].map(function (i) { return function (x, y) { return s.A[i][0] * x + s.A[i][1] * y - s.b[i]; }; });
    etiquetas = sistemaLinealATexto(s.A, s.b, s.variables).split('\n');
  }
  var camino = [];
  if (contexto.metodo === 'gaussSeidel') {
    camino = puntosEscalera(contexto.salida.iteraciones);   // la misma escalera de la portada
  } else if (contexto.metodo !== 'lu') {
    camino = contexto.salida.iteraciones.map(function (it) { return it.x; });
  }
  var convergio = contexto.metodo === 'lu' || r.estado === 'convergio';
  var leyenda = contexto.metodo === 'lu'
    ? 'Cada ecuación es una recta; la solución es el punto donde se cortan.'
    : 'Cada ecuación es una curva (o recta); la solución es donde se cortan. Los puntos azules son las iteraciones desde x₀.';
  return {
    funciones: funciones, etiquetas: etiquetas, camino: camino, final: r.x,
    variables: s.variables, convergio: convergio, leyenda: leyenda
  };
}

// ---------- Copiar procedimiento ----------

function textoParaCopiar(contexto) {
  var r = contexto.salida.resultado, d = contexto.decimales, s = contexto.sistema;
  var metodo = METODOS[contexto.metodo];
  var sistemaTexto = contexto.metodo === 'newton'
    ? s.ecuaciones.map(function (e) { return e.original; }).join('\n')
    : sistemaLinealATexto(s.A, s.b, s.variables);
  var estado = describirEstado(contexto.metodo, r);
  var partes = [
    'Convergia: ' + metodo.nombre,
    '',
    'Sistema:',
    sistemaTexto,
    '',
    estado.texto + '. ' + estado.titulo + ':',
    s.variables.map(function (v, i) { return v + ' = ' + formatearNumero(r.x[i], d); }).join('   '),
    filasDeDatos(contexto.metodo, r, d).map(function (f) {
      return f[0] + ': ' + (typeof f[1] === 'number' ? formatearCientifico(f[1]) + (f[2] || '') : f[1]);
    }).join('\n')
  ];
  var avisos = avisosCompletos(contexto);
  if (avisos.length > 0) {
    partes.push('', avisos.map(function (a) { return tituloAviso(a.tipo) + ': ' + a.mensaje; }).join('\n'));
  }
  partes.push('', 'Procedimiento', '', textoDePasos(pasosDelProcedimiento(contexto, d)));
  return partes.join('\n');
}

// Copia al portapapeles. Si el navegador no deja (p. ej. sin permisos),
// usa el método antiguo con un cuadro de texto oculto.
function copiarTexto(texto) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(texto);
  }
  return new Promise(function (resolver, rechazar) {
    var area = crear('textarea', { readonly: true, style: 'position:fixed;left:-9999px;top:0' });
    area.value = texto;
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(area);
    if (ok) { resolver(); } else { rechazar(new Error('copiar')); }
  });
}

// ---------- Acciones finales: la app nunca "termina" ----------

function dibujarAcciones(contexto, acciones, obtenerTexto) {
  var zonaOtros = crear('div', { class: 'otros-metodos' });
  zonaOtros.hidden = true;
  var mensaje = crear('p', { class: 'ayuda', role: 'status' });
  var otros = acciones.metodosCompatibles();

  var botonCopiar = obtenerTexto ? crear('button', { type: 'button', class: 'boton', onclick: function () {
    var boton = this;
    copiarTexto(obtenerTexto()).then(function () {
      boton.textContent = 'Procedimiento copiado';
      mensaje.textContent = 'Se copió el procedimiento completo. Puedes pegarlo en un documento o mensaje.';
    }, function () {
      mensaje.textContent = 'El navegador no permitió copiar. Selecciona el procedimiento y cópialo con Ctrl + C.';
    });
    setTimeout(function () { boton.textContent = 'Copiar procedimiento'; }, 2500);
  } }, 'Copiar procedimiento') : null;

  var botones = crear('div', { class: 'acciones' }, [
    crear('button', { type: 'button', class: 'boton boton-principal', onclick: acciones.resolverOtro }, 'Resolver otro problema'),
    crear('button', { type: 'button', class: 'boton', 'aria-expanded': 'false', onclick: function () {
      zonaOtros.hidden = !zonaOtros.hidden;
      this.setAttribute('aria-expanded', zonaOtros.hidden ? 'false' : 'true');
    } }, 'Probar otro método con este problema'),
    botonCopiar,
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
  return crear('div', {}, [botones, zonaOtros, mensaje]);
}
