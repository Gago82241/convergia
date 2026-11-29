// formularios.js — Pantalla "Problema": escribir o cargar el sistema y sus parámetros.
//
// Todo lo que escribe el usuario vive en estado.problema y estado.parametros
// (como texto, tal cual lo escribió). Así se conserva al cambiar de método.
// Esta pantalla solo lee los datos, llama al método y entrega la salida a app.js.

// Valores por defecto de los parámetros (como texto, igual que en los campos).
function parametrosPorDefecto() {
  return { tolerancia: '0.000001', maxIteraciones: '100', criterio: 'absoluto', omega: '1', x0: [] };
}

// Problema vacío: 3 ecuaciones en la cuadrícula, texto vacío.
function problemaVacio() {
  return { texto: '', modo: 'texto', n: 3, celdasA: celdasVacias(3), celdasB: ['', '', ''], sinNegativos: false, variables: null };
}

// Nombres de las incógnitas de la cuadrícula: los del texto si los hay
// (muebles: m, s, e) y, si no, los de siempre (x, y, z o x1 … xn).
function nombresDeLaCuadricula(problema) {
  var propios = problema.variables;
  return propios && propios.length === problema.n ? propios : nombresDeVariables(problema.n);
}

function celdasVacias(n) {
  var filas = [];
  for (var i = 0; i < n; i++) {
    var fila = [];
    for (var j = 0; j < n; j++) { fila.push(''); }
    filas.push(fila);
  }
  return filas;
}

// ---------- Leer el sistema que escribió el usuario ----------

// Lee la cuadrícula. Devuelve { sistema } o { error, celdasMalas }.
function leerCuadricula(problema) {
  var n = problema.n, A = [], b = [], malas = [];
  for (var i = 0; i < n; i++) {
    var fila = [];
    for (var j = 0; j < n; j++) {
      var v = leerNumero(problema.celdasA[i][j]);
      if (isNaN(v)) { malas.push('A' + i + '-' + j); }
      fila.push(v);
    }
    var bi = leerNumero(problema.celdasB[i]);
    if (isNaN(bi)) { malas.push('b' + i); }
    A.push(fila);
    b.push(bi);
  }
  if (malas.length > 0) {
    return { error: 'Hay ' + malas.length + (malas.length === 1 ? ' casilla vacía o que no es un número' :
      ' casillas vacías o que no son números') + ' (marcadas en rojo). Usa coma o punto decimal, por ejemplo 2,5.',
      celdasMalas: malas };
  }
  return { sistema: { A: A, b: b, variables: nombresDeLaCuadricula(problema) } };
}

// Sistema actual según el método y el modo. Devuelve { sistema } o { error }.
function obtenerSistema(estado) {
  if (estado.metodo === 'newton') { return analizarSistemaNoLineal(estado.problema.texto); }
  if (estado.problema.modo === 'cuadricula') { return leerCuadricula(estado.problema); }
  return analizarSistemaLineal(estado.problema.texto);
}

// Pasa el texto a la cuadrícula (si el texto es válido) y viceversa.
function textoACuadricula(problema) {
  var r = analizarSistemaLineal(problema.texto);
  if (r.error) { return false; }
  problema.n = r.sistema.A.length;
  problema.variables = r.sistema.variables.slice();   // se conservan m, s, e (no se cambian por x, y, z)
  problema.celdasA = r.sistema.A.map(function (fila) { return fila.map(numeroParaMensaje); });
  problema.celdasB = r.sistema.b.map(numeroParaMensaje);
  return true;
}

function cuadriculaATexto(problema) {
  var r = leerCuadricula(problema);
  if (r.error) { return false; }
  problema.texto = sistemaLinealATexto(r.sistema.A, r.sistema.b, r.sistema.variables);
  return true;
}

// ¿El usuario ya escribió algo (texto o casillas)?
function tieneDatosPropios(problema) {
  if (problema.modo === 'cuadricula') {
    return problema.celdasA.some(function (fila) { return fila.some(function (c) { return String(c).trim() !== ''; }); }) ||
      problema.celdasB.some(function (c) { return String(c).trim() !== ''; });
  }
  return String(problema.texto || '').trim() !== '';
}

// ---------- Ejemplos ----------

function cargarEjemplo(estado, id) {
  var ejemplo = buscarEjemplo(id);
  if (!ejemplo) { return; }
  estado.problema = problemaVacio();
  estado.problema.texto = ejemplo.texto;
  estado.problema.sinNegativos = !!ejemplo.sinNegativos;
  estado.problema.ejemplo = id;   // el selector lo muestra como elegido
  estado.parametros = parametrosPorDefecto();
  var extra = ejemplo.parametros || {};
  Object.keys(extra).forEach(function (clave) {
    estado.parametros[clave] = Array.isArray(extra[clave]) ? extra[clave].slice() : extra[clave];
  });
  textoACuadricula(estado.problema);   // la cuadrícula también queda lista
}

// ---------- Pantalla ----------

function dibujarFormulario(contenedor, estado, acciones) {
  vaciar(contenedor);
  var metodo = METODOS[estado.metodo];
  var esNewton = estado.metodo === 'newton';
  var esIterativo = estado.metodo !== 'lu';

  // Referencias a las partes que se actualizan mientras el usuario escribe.
  var partes = {};

  contenedor.appendChild(crear('div', { class: 'encabezado-pantalla' }, [
    crear('button', { type: 'button', class: 'boton boton-texto', onclick: acciones.volverAlInicio }, 'Volver a los métodos'),
    crear('h2', { id: 'titulo-problema', tabindex: '-1' }, metodo.nombre),
    formula(metodo.tex, true)
  ]));

  var hoja = crear('div', { class: 'hoja' });
  contenedor.appendChild(hoja);

  // Selector de ejemplos de clase: recuerda cuál se cargó y, si iba a borrar
  // ecuaciones escritas por el usuario, ofrece deshacer.
  var selectorEjemplo = crear('select', {
    id: 'selector-ejemplo',
    onchange: function () {
      if (!this.value) { return; }
      var teniaDatosPropios = tieneDatosPropios(estado.problema) && !estado.problema.ejemplo;
      var copia = { problema: estado.problema, parametros: estado.parametros };
      cargarEjemplo(estado, this.value);
      dibujarFormulario(contenedor, estado, acciones);
      if (teniaDatosPropios && typeof mostrarAvisoDeshacer === 'function') {
        mostrarAvisoDeshacer('Se reemplazaron tus ecuaciones por el ejemplo.', function () {
          estado.problema = copia.problema;
          estado.parametros = copia.parametros;
          dibujarFormulario(contenedor, estado, acciones);
        });
      }
    }
  }, [crear('option', { value: '' }, 'Elige un ejemplo…')].concat(
    ejemplosDelMetodo(estado.metodo).map(function (e) {
      return crear('option', { value: e.id, selected: e.id === estado.problema.ejemplo }, e.titulo);
    })
  ));
  hoja.appendChild(crear('label', { class: 'campo' }, [crear('span', {}, '¿Sin datos? Carga un ejemplo de clase'), selectorEjemplo]));

  // Selector "Escribir ecuaciones / Llenar cuadrícula" (solo lineales)
  if (!esNewton) {
    hoja.appendChild(crear('div', { class: 'selector-modo', role: 'group', 'aria-label': 'Forma de escribir el sistema' }, [
      botonModo('texto', 'Escribir ecuaciones'),
      botonModo('cuadricula', 'Llenar cuadrícula')
    ]));
  }

  function botonModo(modo, texto) {
    return crear('button', {
      type: 'button', 'aria-pressed': estado.problema.modo === modo ? 'true' : 'false',
      onclick: function () {
        if (estado.problema.modo === modo) { return; }
        // Al cambiar de modo se pasan los datos al otro formato (si son válidos).
        if (modo === 'cuadricula') { textoACuadricula(estado.problema); } else { cuadriculaATexto(estado.problema); }
        estado.problema.modo = modo;
        dibujarFormulario(contenedor, estado, acciones);
      }
    }, texto);
  }

  // Editor (izquierda) y vista previa "Así lo entendí" (derecha)
  var editor = crear('div', { class: 'editor' });
  hoja.appendChild(editor);
  var zonaEntrada = crear('div');
  editor.appendChild(zonaEntrada);
  partes.vistaPrevia = crear('div', { class: 'vista-previa', id: 'vista-previa' });
  editor.appendChild(partes.vistaPrevia);

  if (esNewton || estado.problema.modo === 'texto') {
    var ayuda = esNewton
      ? 'Una ecuación por línea. Puedes escribir como en clase: x^2 + xy - 10 = 0, x sen(x), e^x, ln(x).'
      : 'Una ecuación por línea, por ejemplo 2x - 3y + z = 3. Acepta coma o punto decimal.';
    var area = crear('textarea', {
      id: 'ecuaciones', rows: '5', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off',
      'aria-describedby': 'ayuda-ecuaciones vista-previa',
      placeholder: esNewton ? 'x^2 + xy - 10 = 0\ny + 3xy^2 - 57 = 0' : '2x - 3y + z = 3\n-4x + 9y + 2z = 4\n6x - 12y - 2z = -2',
      oninput: function () { estado.problema.texto = this.value; estado.problema.ejemplo = null; actualizar(); }
    });
    area.value = estado.problema.texto;
    partes.area = area;
    zonaEntrada.appendChild(crear('label', { class: 'campo', for: 'ecuaciones' }, [crear('span', {}, 'Ecuaciones')]));
    zonaEntrada.appendChild(area);
    zonaEntrada.appendChild(crear('p', { id: 'ayuda-ecuaciones', class: 'ayuda' }, ayuda));
  } else {
    zonaEntrada.appendChild(dibujarCuadricula(estado, function () { estado.problema.ejemplo = null; actualizar(); }, function () {
      dibujarFormulario(contenedor, estado, acciones);
    }));
  }

  // Valor inicial de Newton: obligatorio y siempre visible.
  if (esNewton) {
    partes.x0 = crear('fieldset', { class: 'campo' });
    hoja.appendChild(partes.x0);
  }

  // Parámetros plegables (solo iterativos)
  if (esIterativo) {
    var rejilla = crear('div', { class: 'rejilla-parametros' });
    rejilla.appendChild(campoTexto('tolerancia', 'Tolerancia ε', 'Se detiene cuando max |xᵢ⁽ᵏ⁾ − xᵢ⁽ᵏ⁻¹⁾| ≤ ε.'));
    rejilla.appendChild(campoTexto('maxIteraciones', 'Máximo de iteraciones', 'Tope por si el método no converge.'));
    if (estado.metodo === 'gaussSeidel') {
      rejilla.appendChild(campoTexto('omega', 'Factor de relajación ω', 'Entre 0 y 2. Con ω = 1 es Gauss-Seidel.'));
    }
    rejilla.appendChild(crear('fieldset', {}, [
      crear('legend', {}, 'Criterio de error'),
      crear('div', { class: 'opciones-radio' }, [
        radioCriterio('absoluto', 'Absoluto: max |Δx|'),
        radioCriterio('relativo', 'Relativo (%)')
      ])
    ]));
    // El título del plegable resume los valores actuales: así se ven sin abrirlo
    // (por ejemplo, el ω = 1.25 que trae el ejemplo de SOR).
    partes.resumen = crear('span', { class: 'resumen-parametros' });
    var detalles = crear('details', { class: 'parametros' }, [crear('summary', {}, ['Parámetros', partes.resumen]), rejilla]);
    if (!esNewton) {
      partes.x0 = crear('fieldset', { class: 'campo' });
      detalles.appendChild(partes.x0);
    }
    hoja.appendChild(detalles);
  }

  if (!esNewton) {
    var casilla = crear('input', { type: 'checkbox', id: 'sin-negativos',
      onchange: function () { estado.problema.sinNegativos = this.checked; } });
    casilla.checked = !!estado.problema.sinNegativos;
    hoja.appendChild(crear('label', { class: 'casilla', for: 'sin-negativos' }, [casilla,
      'Las incógnitas son cantidades no negativas (piezas, horas, dinero): avisar si sale alguna negativa']));
  }

  // Lectores de pantalla: un resumen corto cuando el usuario deja de escribir,
  // en vez de leer la matriz completa en cada tecla.
  partes.anuncio = crear('p', { class: 'visualmente-oculto', 'aria-live': 'polite' });
  hoja.appendChild(partes.anuncio);
  var temporizadorAnuncio = null;
  function anunciar(lectura, vacio) {
    clearTimeout(temporizadorAnuncio);
    temporizadorAnuncio = setTimeout(function () {
      if (vacio) { partes.anuncio.textContent = ''; return; }
      partes.anuncio.textContent = lectura.error ? 'Todavía no puedo leer el sistema: ' + lectura.error
        : 'Sistema leído: ' + lectura.sistema.variables.length + ' ecuaciones, incógnitas ' + lectura.sistema.variables.join(', ') + '.';
    }, 700);
  }

  partes.error = crear('div', { role: 'alert' });
  hoja.appendChild(partes.error);
  hoja.appendChild(crear('div', { class: 'acciones' }, [
    crear('button', { type: 'button', class: 'boton boton-principal', onclick: resolver }, 'Resolver')
  ]));

  function campoTexto(clave, etiqueta, ayudaTexto) {
    var id = 'parametro-' + clave;
    var input = crear('input', { type: 'text', id: id, inputmode: 'decimal', autocomplete: 'off',
      oninput: function () { estado.parametros[clave] = this.value; actualizarResumen(); } });
    input.value = estado.parametros[clave];
    return crear('label', { class: 'campo', for: id }, [crear('span', {}, etiqueta), input,
      crear('span', { class: 'ayuda' }, ayudaTexto)]);
  }

  function actualizarResumen() {
    if (partes.resumen) { partes.resumen.textContent = resumenParametros(estado); }
  }

  function radioCriterio(valor, texto) {
    var radio = crear('input', { type: 'radio', name: 'criterio', value: valor,
      onchange: function () { estado.parametros.criterio = valor; actualizarResumen(); } });
    radio.checked = estado.parametros.criterio === valor;
    return crear('label', {}, [radio, texto]);
  }

  // Se llama en cada tecla: actualiza la vista previa y los campos de x₀.
  function actualizar() {
    var lectura = obtenerSistema(estado);
    var vacio = !tieneDatosPropios(estado.problema);
    dibujarVistaPrevia(partes.vistaPrevia, lectura, esNewton, vacio, function () { acciones.usarMetodo('newton'); });
    if (partes.area) { partes.area.setAttribute('aria-invalid', lectura.error && !vacio ? 'true' : 'false'); }
    anunciar(lectura, vacio);
    if (partes.x0) {
      var variables = lectura.sistema ? lectura.sistema.variables : null;
      dibujarCamposX0(partes.x0, estado, variables, esNewton);
    }
    marcarCeldasMalas(contenedor, lectura.celdasMalas || []);
  }

  function resolver() {
    vaciar(partes.error);
    var lectura = obtenerSistema(estado);
    if (lectura.error) {
      mostrarErrorFormulario(partes.error, lectura.error);
      return;
    }
    var datos = leerParametros(estado, lectura.sistema.variables, esNewton);
    if (datos.error) {
      mostrarErrorFormulario(partes.error, datos.error);
      return;
    }
    var salida = ejecutarMetodo(estado.metodo, lectura.sistema, datos.opciones);
    acciones.mostrarResultado(salida, lectura.sistema);
  }

  actualizar();
  actualizarResumen();
}

// "ε = 0.000001, máx. 100, ω = 1.25" (con lo que escribió el usuario, tal cual).
function resumenParametros(estado) {
  var p = estado.parametros;
  var partes = ['ε = ' + p.tolerancia, 'máx. ' + p.maxIteraciones];
  if (estado.metodo === 'gaussSeidel') { partes.push('ω = ' + p.omega); }
  if (p.criterio === 'relativo') { partes.push('error relativo'); }
  return partes.join(', ');
}

function mostrarErrorFormulario(zona, mensaje) {
  vaciar(zona);
  zona.appendChild(crear('div', { class: 'aviso aviso-error' }, [crear('strong', {}, 'Revisa los datos'), crear('p', {}, mensaje)]));
}

// Llama a la función del método (motor matemático) con los datos ya leídos.
function ejecutarMetodo(metodo, sistema, opciones) {
  if (metodo === 'lu') { return resolverLU(sistema.A, sistema.b); }
  if (metodo === 'jacobi') { return resolverJacobi(sistema.A, sistema.b, opciones); }
  if (metodo === 'gaussSeidel') { return resolverGaussSeidel(sistema.A, sistema.b, opciones); }
  return resolverNewton(sistema, opciones);
}

// Convierte los textos de los parámetros en números. Devuelve { opciones } o { error }.
function leerParametros(estado, variables, esNewton) {
  var p = estado.parametros;
  var opciones = {
    tolerancia: leerNumero(p.tolerancia),
    maxIteraciones: leerNumero(p.maxIteraciones),
    criterio: p.criterio
  };
  if (isNaN(opciones.tolerancia)) { return { error: 'La tolerancia ε no es un número. Ejemplo: 0.0001 o 1e-6.' }; }
  if (isNaN(opciones.maxIteraciones)) { return { error: 'El máximo de iteraciones no es un número. Ejemplo: 100.' }; }
  if (estado.metodo === 'gaussSeidel') {
    opciones.omega = leerNumero(p.omega);
    if (isNaN(opciones.omega)) { return { error: 'El factor ω no es un número. Usa 1 para Gauss-Seidel.' }; }
  }
  var x0 = [];
  for (var i = 0; i < variables.length; i++) {
    var texto = (p.x0[i] || '').trim();
    if (texto === '') {
      if (esNewton) {
        return { error: 'Falta el valor inicial de ' + variables[i] + '. Newton-Raphson necesita un punto de partida cercano a la solución.' };
      }
      x0.push(0);                       // Jacobi y Gauss-Seidel: (0, …, 0) por defecto
      continue;
    }
    var valor = leerNumero(texto);
    if (isNaN(valor)) { return { error: 'El valor inicial de ' + variables[i] + ' no es un número.' }; }
    x0.push(valor);
  }
  opciones.x0 = x0;
  return { opciones: opciones };
}

// ---------- Partes del formulario ----------

function dibujarCuadricula(estado, alCambiar, alCambiarTamano) {
  var problema = estado.problema;
  var nombres = nombresDeLaCuadricula(problema);
  var contenedor = crear('div', { class: 'cuadricula' });

  var selectorN = crear('select', { id: 'tamano-sistema', onchange: function () {
    var n = Number(this.value);
    // Conserva lo ya escrito al crecer o achicar la cuadrícula.
    var nuevaA = celdasVacias(n), nuevaB = [];
    for (var i = 0; i < n; i++) {
      for (var j = 0; j < n; j++) { nuevaA[i][j] = (problema.celdasA[i] && problema.celdasA[i][j]) || ''; }
      nuevaB.push(problema.celdasB[i] || '');
    }
    problema.n = n; problema.celdasA = nuevaA; problema.celdasB = nuevaB;
    alCambiarTamano();
  } }, [2, 3, 4, 5, 6].map(function (n) {
    return crear('option', { value: String(n), selected: n === problema.n }, n + ' × ' + n);
  }));
  contenedor.appendChild(crear('label', { class: 'campo', for: 'tamano-sistema' }, [crear('span', {}, 'Tamaño del sistema'), selectorN]));

  var encabezado = crear('tr', {}, nombres.map(function (v) { return crear('th', { scope: 'col' }, v); })
    .concat([crear('th', { scope: 'col' }, 'b')]));
  var filas = problema.celdasA.map(function (fila, i) {
    var celdas = fila.map(function (valor, j) {
      return crear('td', {}, celda('A' + i + '-' + j, valor, 'Coeficiente de ' + nombres[j] + ' en la ecuación ' + (i + 1),
        function (v) { problema.celdasA[i][j] = v; }));
    });
    celdas.push(crear('td', { class: 'separador-b' }, celda('b' + i, problema.celdasB[i], 'Término independiente de la ecuación ' + (i + 1),
      function (v) { problema.celdasB[i] = v; })));
    return crear('tr', {}, celdas);
  });
  contenedor.appendChild(crear('table', {}, [crear('thead', {}, encabezado), crear('tbody', {}, filas)]));

  function celda(id, valor, etiqueta, guardar) {
    var input = crear('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', 'data-celda': id,
      'aria-label': etiqueta, oninput: function () { guardar(this.value); alCambiar(); } });
    input.value = valor;
    return input;
  }
  return contenedor;
}

function marcarCeldasMalas(contenedor, malas) {
  var celdas = contenedor.querySelectorAll('[data-celda]');
  for (var i = 0; i < celdas.length; i++) {
    var mala = malas.indexOf(celdas[i].getAttribute('data-celda')) !== -1 && celdas[i].value.trim() !== '';
    celdas[i].setAttribute('aria-invalid', mala ? 'true' : 'false');
  }
}

// "Así lo entendí": muestra cómo se interpretó lo que escribió el usuario.
// vacio: el usuario todavía no escribió nada (no se muestra como error).
// alUsarNewton: salida cuando el sistema no es lineal.
function dibujarVistaPrevia(zona, lectura, esNewton, vacio, alUsarNewton) {
  vaciar(zona);
  zona.appendChild(crear('h3', {}, 'Así lo entendí'));
  if (lectura.error && vacio) {
    zona.appendChild(crear('p', { class: 'texto-suave' }, 'Escribe las ecuaciones y aquí verás cómo las leí.'));
    return;
  }
  if (lectura.error) {
    var aviso = crear('div', { class: 'aviso aviso-advertencia' }, [
      crear('strong', {}, 'Todavía no puedo leer el sistema'), crear('p', {}, lectura.error)]);
    if (!esNewton && /no es lineal/.test(lectura.error)) {
      aviso.appendChild(crear('button', { type: 'button', class: 'boton boton-aviso', onclick: alUsarNewton }, 'Usar Newton-Raphson'));
    }
    zona.appendChild(aviso);
    return;
  }
  var s = lectura.sistema;
  var incognitas = s.variables.map(texVariable).join(',\\ ');
  if (esNewton) {
    s.ecuaciones.forEach(function (e, i) {
      zona.appendChild(formula('F_{' + (i + 1) + '} = ' + e.tex + ' = 0', true));
    });
    var tamano = s.variables.length;
    var J = s.jacobiana.map(function (fila) { return fila.map(function (c) { return c.tex; }).join(' & '); }).join(' \\\\ ');
    zona.appendChild(crear('p', { class: 'ayuda' }, 'Jacobiana derivada automáticamente (' + tamano + ' × ' + tamano + '):'));
    zona.appendChild(formula('J = \\begin{bmatrix}' + J + '\\end{bmatrix}', true));
  } else {
    zona.appendChild(formula('[A \\mid b] = ' + texAumentada(s.A, s.b, null), true));
  }
  zona.appendChild(crear('p', { class: 'ayuda' }, [ 'Incógnitas, en este orden: ', formula(incognitas) ]));
}

// Campos del valor inicial x₀: uno por variable detectada.
function dibujarCamposX0(zona, estado, variables, esNewton) {
  vaciar(zona);
  zona.appendChild(crear('legend', {}, esNewton ? 'Valor inicial x₀ (obligatorio)' : 'Valor inicial x₀'));
  if (!variables) {
    zona.appendChild(crear('p', { class: 'ayuda' }, 'Cuando el sistema esté bien escrito aparecerá un campo por cada incógnita.'));
    return;
  }
  var fila = crear('div', { class: 'fila-x0' });
  variables.forEach(function (v, i) {
    var id = 'x0-' + i;
    var input = crear('input', { type: 'text', id: id, inputmode: 'decimal', autocomplete: 'off',
      placeholder: esNewton ? '' : '0',
      oninput: function () { estado.parametros.x0[i] = this.value; } });
    input.value = estado.parametros.x0[i] || '';
    fila.appendChild(crear('label', { for: id }, [formula(texVariable(v) + '^{(0)} ='), input]));
  });
  zona.appendChild(fila);
  if (!esNewton) { zona.appendChild(crear('p', { class: 'ayuda' }, 'Si lo dejas vacío se usa 0.')); }
}
