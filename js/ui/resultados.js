// resultados.js — Pantalla "Resultado": respuesta destacada, avisos, gráficas,
// procedimiento (procedimiento.js) y acciones finales.
// Solo DIBUJA lo que devolvió el método ({ resultado, pasos, iteraciones, avisos }).

// Avisos que explican por qué NO hay solución: se muestran dentro de la tarjeta.
var CODIGOS_SIN_SOLUCION = ['sin-convergencia', 'divergencia', 'jacobiano-singular', 'error-evaluacion'];

// Estado final en palabras, para que quede claro si hay solución o no.
//   clase:        color de la tarjeta (verde, ámbar o rojo)
//   sinSolucion:  true si el método no llegó a una solución (no se muestra como respuesta)
//   etiqueta:     cómo se llaman los valores (también en el texto copiado)
function describirEstado(metodo, resultado, hayNegativos) {
  var n = resultado.iteracionesRealizadas;
  var iteraciones = n + (n === 1 ? ' iteración' : ' iteraciones');
  if (metodo === 'lu' || resultado.estado === 'convergio') {
    var base = metodo === 'lu' ? 'Solución por método directo (sin iteraciones)' : 'Convergió en ' + iteraciones;
    if (hayNegativos) {
      // La solución es correcta matemáticamente, pero no sirve en el problema real.
      return { clase: 'estado-advertencia', texto: metodo === 'lu'
        ? 'Solución matemáticamente exacta, pero no válida en este problema'
        : 'Convergió en ' + iteraciones + ', pero la solución no es válida en este problema',
        titulo: 'Solución', etiqueta: 'Solución (no válida en el contexto)' };
    }
    return { clase: metodo === 'lu' ? 'estado-directo' : 'estado-convergio', texto: base,
      titulo: metodo === 'lu' ? 'Solución' : 'Solución aproximada',
      etiqueta: metodo === 'lu' ? 'Solución' : 'Solución aproximada' };
  }
  var sinSolucion = { clase: 'estado-problema', sinSolucion: true, etiqueta: 'Última aproximación (no es la solución)' };
  if (resultado.estado === 'tope') {
    sinSolucion.texto = 'No convergió en ' + iteraciones;
    sinSolucion.titulo = 'El método no llegó a la solución';
  } else if (resultado.estado === 'diverge') {
    sinSolucion.texto = 'El método diverge';
    sinSolucion.titulo = 'El método se alejó de la solución';
  } else {
    sinSolucion.texto = resultado.estado === 'jacobiano-singular' ? 'Jacobiano singular' : 'Las ecuaciones no se pueden evaluar';
    sinSolucion.titulo = 'Newton no pudo continuar';
  }
  return sinSolucion;
}

function tituloAviso(tipo) {
  return tipo === 'error' ? 'No se pudo resolver' : (tipo === 'advertencia' ? 'Atención' : 'Nota');
}

function nodoAviso(a) {
  return crear('div', { class: 'aviso aviso-' + a.tipo }, [crear('strong', {}, tituloAviso(a.tipo)), crear('p', {}, a.mensaje)]);
}

function dibujarAvisos(avisos) {
  return crear('div', {}, avisos.map(nodoAviso));
}

// Problemas de contexto: una cantidad negativa no tiene sentido físico.
function avisoNegativos(variables, x, decimales) {
  var negativas = [];
  x.forEach(function (v, i) { if (v < -1e-9) { negativas.push(variables[i] + ' = ' + numeroCorto(v, decimales)); } });
  if (negativas.length === 0) { return null; }
  return { tipo: 'advertencia', codigo: 'negativos', mensaje: 'La solución tiene cantidades negativas (' + negativas.join(', ') + '). ' +
    'Matemáticamente es exacta, pero no es válida en este problema: las incógnitas son cantidades no negativas.' };
}

function avisoNegativosDe(contexto) {
  if (!contexto.sinNegativos || !contexto.salida.resultado) { return null; }
  return avisoNegativos(contexto.sistema.variables, contexto.salida.resultado.x, contexto.decimales);
}

// Todos los avisos (los del método más el de negativos), para el texto copiado.
function avisosCompletos(contexto) {
  var avisos = contexto.salida.avisos.slice();
  var negativo = avisoNegativosDe(contexto);
  if (negativo) { avisos.unshift(negativo); }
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

  // Salida arriba: no hay que bajar hasta el final para corregir los datos.
  contenedor.appendChild(crear('div', { class: 'encabezado-pantalla' }, [
    crear('button', { type: 'button', class: 'boton boton-texto', onclick: acciones.editar }, 'Editar los datos'),
    crear('h2', { id: 'titulo-resultado', tabindex: '-1' }, 'Resultado con ' + metodo.nombre)
  ]));

  if (!salida.resultado) {
    // El método no pudo calcular: mensaje amable y vuelta al formulario.
    contenedor.appendChild(crear('div', { class: 'hoja respuesta estado-problema' }, [dibujarAvisos(salida.avisos)]));
    contenedor.appendChild(dibujarAcciones(contexto, acciones, null));
    return;
  }

  var r = salida.resultado;
  var negativo = avisoNegativosDe(contexto);
  var estado = describirEstado(contexto.metodo, r, !!negativo);
  var obtenerTexto = function () { return textoParaCopiar(contexto); };

  var tarjeta = estado.sinSolucion
    ? dibujarSinSolucion(contexto, estado, acciones, d)
    : dibujarRespuesta(contexto, estado, negativo, obtenerTexto, d);
  contenedor.appendChild(tarjeta);

  // Los demás avisos, debajo (los que ya se explican dentro de la tarjeta no se repiten).
  var avisos = salida.avisos.filter(function (a) { return CODIGOS_SIN_SOLUCION.indexOf(a.codigo) === -1; });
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

  contenedor.appendChild(dibujarAcciones(contexto, acciones, obtenerTexto));
}

// Tarjeta de una solución (verde, o ámbar si no es válida en el contexto).
function dibujarRespuesta(contexto, estado, negativo, obtenerTexto, d) {
  var r = contexto.salida.resultado;
  var variables = contexto.sistema.variables;
  var mensaje = crear('p', { class: 'ayuda', role: 'status' });
  return crear('div', { class: 'hoja respuesta ' + estado.clase }, [
    crear('p', { class: 'estado' }, estado.texto),
    crear('h3', {}, estado.titulo),
    crear('div', { class: 'valores' }, r.x.map(function (v, i) {
      var esNegativo = negativo && v < -1e-9;
      return crear('div', { class: 'valor' + (esNegativo ? ' negativo' : '') }, [
        crear('span', { class: 'nombre-variable' }, variables[i]), ' = ', crear('span', { class: 'numero' }, numeroCorto(v, d)),
        esNegativo ? crear('span', { class: 'marca-negativa' }, 'negativa') : null
      ]);
    })),
    dibujarDatos(contexto.metodo, r, d),
    negativo ? nodoAviso(negativo) : null,
    crear('div', { class: 'acciones-tarjeta' }, [
      crearBotonCopiar(obtenerTexto, mensaje),
      crear('button', { type: 'button', class: 'boton boton-texto', onclick: irAAcciones }, 'Probar con otro método')
    ]),
    mensaje
  ]);
}

// Tarjeta cuando NO hay solución: explica qué pasó y qué intentar. La última
// aproximación queda plegada y en gris, para que no parezca una respuesta.
function dibujarSinSolucion(contexto, estado, acciones, d) {
  var r = contexto.salida.resultado;
  var variables = contexto.sistema.variables;
  var principal = contexto.salida.avisos.filter(function (a) { return CODIGOS_SIN_SOLUCION.indexOf(a.codigo) !== -1; })[0];

  var lista = crear('ul', { class: 'que-intentar' }, sugerencias(contexto, acciones).map(function (s) {
    return crear('li', {}, [crear('span', {}, s.texto),
      crear('button', { type: 'button', class: 'boton', onclick: s.accion }, s.boton)]);
  }));

  var ultima = crear('details', { class: 'ultima-aproximacion' }, [
    crear('summary', {}, 'Ver la última aproximación (no es la solución)'),
    crear('p', { class: 'valores-ultima' }, variables.map(function (v, i) {
      return v + ' ≈ ' + numeroCorto(r.x[i], d);
    }).join('    ')),
    dibujarDatos(contexto.metodo, r, d)
  ]);

  return crear('div', { class: 'hoja respuesta sin-solucion ' + estado.clase }, [
    crear('p', { class: 'estado' }, estado.texto),
    crear('h3', {}, estado.titulo),
    principal ? crear('p', { class: 'explicacion' }, principal.mensaje) : null,
    crear('h4', {}, 'Qué puedes intentar'),
    lista,
    ultima
  ]);
}

// Salidas concretas según el método y lo que pasó (máximo 3, para decidir rápido).
function sugerencias(contexto, acciones) {
  var r = contexto.salida.resultado;
  var editar = acciones.editar;
  if (contexto.metodo === 'newton') {
    return [{ texto: 'Newton depende mucho del punto de partida: prueba un valor inicial x₀ más cercano a la solución' +
      (r.estado === 'tope' ? ', o aumenta el máximo de iteraciones.' : '.'), boton: 'Editar los datos', accion: editar }];
  }
  var lista = [{
    texto: 'Resolver con L·U: es un método directo y no depende de que haya convergencia.',
    boton: 'Resolver con L·U', accion: function () { acciones.resolverCon('lu'); }
  }];
  if (contexto.metodo === 'jacobi') {
    lista.push({ texto: 'Probar Gauss-Seidel, que usa cada valor nuevo apenas lo calcula.',
      boton: 'Resolver con Gauss-Seidel', accion: function () { acciones.resolverCon('gaussSeidel'); } });
  } else {
    lista.push({ texto: 'Probar con ω menor que 1 (subrelajación), que frena las oscilaciones.', boton: 'Cambiar ω', accion: editar });
  }
  var iteraciones = contexto.salida.iteraciones;
  var errorBajaba = r.estado === 'tope' && iteraciones.length > 2 && r.error < iteraciones[1].error;
  lista.push(errorBajaba
    ? { texto: 'El error sí estaba bajando: aumenta el máximo de iteraciones.', boton: 'Editar los datos', accion: editar }
    : { texto: 'Reordena las ecuaciones a mano para que en cada fila |aᵢᵢ| sea el mayor valor.', boton: 'Editar los datos', accion: editar });
  return lista;
}

function irAAcciones() {
  var destino = document.getElementById('acciones-resultado');
  if (destino) { destino.scrollIntoView({ block: 'start' }); destino.focus({ preventScroll: true }); }
}

// Datos de comprobación debajo de la respuesta.
function filasDeDatos(metodo, r, d) {
  var porcentaje = r.criterio === 'relativo' ? ' %' : '';
  var filas = [];
  if (metodo === 'lu') {
    filas.push(['Determinante |A| = |L|·|U|', numeroCorto(r.determinante, d)]);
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
      crear('figcaption', {}, 'Error en cada iteración (escala logarítmica). Cuando la línea azul baja de la línea verde punteada (ε), el método se detiene.')
    ]));
    dibujarGraficaError(lienzoError, contexto.salida.iteraciones, r.tolerancia, r.criterio, r.estado === 'convergio');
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
  var estado = describirEstado(contexto.metodo, r, !!avisoNegativosDe(contexto));
  var partes = [
    'Convergia: ' + metodo.nombre,
    '',
    'Sistema:',
    sistemaTexto,
    '',
    estado.texto + '. ' + estado.etiqueta + ':',
    s.variables.map(function (v, i) { return v + ' = ' + numeroCorto(r.x[i], d); }).join('   '),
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

function crearBotonCopiar(obtenerTexto, mensaje) {
  return crear('button', { type: 'button', class: 'boton', onclick: function () {
    var boton = this;
    copiarTexto(obtenerTexto()).then(function () {
      boton.textContent = 'Procedimiento copiado';
      mensaje.textContent = 'Se copió el procedimiento completo. Puedes pegarlo en un documento o mensaje.';
    }, function () {
      mensaje.textContent = 'El navegador no permitió copiar. Selecciona el procedimiento y cópialo con Ctrl + C.';
    });
    setTimeout(function () { boton.textContent = 'Copiar procedimiento'; }, 2500);
  } }, 'Copiar procedimiento');
}

// ---------- Acciones finales: la app nunca "termina" ----------
// Lo más común después de resolver es comparar con otro método: va primero y a la vista.
// "Resolver otro problema" borra los datos, así que es secundario (y se puede deshacer).

function dibujarAcciones(contexto, acciones, obtenerTexto) {
  var mensaje = crear('p', { class: 'ayuda', role: 'status' });
  var otros = acciones.metodosCompatibles();

  var grupoMetodos = crear('div', { class: 'grupo-metodos', role: 'group', 'aria-labelledby': 'etiqueta-otros-metodos' }, [
    crear('p', { class: 'etiqueta-grupo', id: 'etiqueta-otros-metodos' }, 'Probar con otro método'),
    otros.length === 0
      ? crear('p', { class: 'ayuda' }, 'Este sistema no es lineal: Newton-Raphson es el único método de Convergia que lo resuelve.')
      : crear('p', { class: 'ayuda' }, 'Se abre el formulario con los mismos datos.'),
    otros.length === 0 ? null : crear('div', { class: 'otros-metodos' }, otros.map(function (clave) {
      return crear('button', { type: 'button', class: 'boton boton-metodo', onclick: function () { acciones.cambiarMetodo(clave); } },
        METODOS[clave].nombre);
    }))
  ]);

  var botones = crear('div', { class: 'acciones' }, [
    crear('button', { type: 'button', class: 'boton', onclick: acciones.editar }, 'Editar los datos'),
    obtenerTexto ? crearBotonCopiar(obtenerTexto, mensaje) : null,
    crear('button', { type: 'button', class: 'boton', onclick: acciones.resolverOtro }, 'Resolver otro problema')
  ]);

  return crear('div', { id: 'acciones-resultado', tabindex: '-1' }, [grupoMetodos, botones, mensaje]);
}
