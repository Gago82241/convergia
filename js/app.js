// app.js — Arranque y navegación entre las tres pantallas:
//   #inicio  → elegir método
//   #problema → escribir el sistema
//   #resultado → respuesta y procedimiento
// Se usa el "#" de la dirección para que el botón Atrás del navegador (y del
// celular) funcione, y para que todo siga sirviendo al abrir con doble clic.

var estado = {
  metodo: null,                     // 'lu' | 'jacobi' | 'gaussSeidel' | 'newton'
  problema: problemaVacio(),        // lo que escribió el usuario (se conserva entre métodos)
  parametros: parametrosPorDefecto(),
  decimales: 4,
  ultimo: null                      // { metodo, sistema, salida } del último cálculo
};

var pantallas = {
  inicio: document.getElementById('pantalla-inicio'),
  problema: document.getElementById('pantalla-problema'),
  resultado: document.getElementById('pantalla-resultado')
};

// ---------- Navegación ----------

function irA(nombre) {
  if (location.hash !== '#' + nombre) {
    location.hash = nombre;         // dispara 'hashchange' → mostrarPantalla
  } else {
    mostrarPantalla();
  }
}

function mostrarPantalla() {
  var nombre = (location.hash || '#inicio').slice(1);
  // Si se recarga en una pantalla que necesita datos que ya no existen, vuelve al inicio.
  if (nombre === 'problema' && !estado.metodo) { nombre = 'inicio'; }
  if (nombre === 'resultado' && !estado.ultimo) { nombre = estado.metodo ? 'problema' : 'inicio'; }
  if (!pantallas[nombre]) { nombre = 'inicio'; }

  detenerReproduccion();   // si el paso a paso estaba reproduciendo, se detiene al cambiar de pantalla
  Object.keys(pantallas).forEach(function (clave) { pantallas[clave].hidden = clave !== nombre; });
  if (nombre === 'inicio') { dibujarInicio(pantallas.inicio, accionesInicio); }
  if (nombre === 'problema') { dibujarFormulario(pantallas.problema, estado, accionesFormulario); }
  if (nombre === 'resultado') { dibujarResultadoActual(); }

  window.scrollTo(0, 0);
  // Mueve el foco al título de la pantalla (útil con teclado y lector de pantalla).
  var titulo = pantallas[nombre].querySelector('h1, h2');
  if (titulo && nombre !== 'inicio') { titulo.focus({ preventScroll: true }); }
}

function abrirMetodo(metodo) {
  estado.metodo = metodo;
  irA('problema');
}

// ---------- Acciones de cada pantalla ----------

var accionesInicio = {
  elegirMetodo: abrirMetodo,
  verEjemplo: function () {
    // Ejemplo de clase de la portada: el problema de robótica con L·U.
    cargarEjemplo(estado, 'robotica');
    abrirMetodo('lu');
  }
};

var accionesFormulario = {
  volverAlInicio: function () { irA('inicio'); },
  // Desde la vista previa ("no es lineal"): abre el mismo sistema en otro método.
  usarMetodo: function (metodo) { prepararDatosPara(metodo); abrirMetodo(metodo); },
  mostrarResultado: function (salida, sistema) {
    estado.ultimo = { metodo: estado.metodo, sistema: sistema, salida: salida };
    irA('resultado');
  }
};

var accionesResultado = {
  resolverOtro: function () {
    // Se guarda una copia antes de borrar, para poder deshacer.
    var copia = { metodo: estado.metodo, problema: estado.problema, parametros: estado.parametros, ultimo: estado.ultimo };
    estado.problema = problemaVacio();
    estado.parametros = parametrosPorDefecto();
    estado.ultimo = null;
    irA('inicio');
    mostrarAvisoDeshacer('Se borró el problema anterior.', function () {
      estado.metodo = copia.metodo;
      estado.problema = copia.problema;
      estado.parametros = copia.parametros;
      estado.ultimo = copia.ultimo;
      irA('resultado');
    });
  },
  editar: function () { irA('problema'); },
  cambiarMetodo: function (metodo) {
    prepararDatosPara(metodo);
    abrirMetodo(metodo);
  },
  // Resuelve de una vez con otro método y los mismos datos (desde "Qué puedes intentar").
  // Si algo falta (p. ej. x₀ de Newton), abre el formulario para completarlo.
  resolverCon: function (metodo) {
    prepararDatosPara(metodo);
    estado.metodo = metodo;
    var lectura = obtenerSistema(estado);
    var datos = lectura.sistema ? leerParametros(estado, lectura.sistema.variables, metodo === 'newton') : null;
    if (!datos || datos.error) { abrirMetodo(metodo); return; }
    estado.ultimo = { metodo: metodo, sistema: lectura.sistema, salida: ejecutarMetodo(metodo, lectura.sistema, datos.opciones) };
    irA('resultado');
  },
  metodosCompatibles: function () { return metodosCompatibles(); }
};

// Newton solo lee texto: si el sistema estaba en la cuadrícula, se pasa a texto.
function prepararDatosPara(metodo) {
  if (estado.problema.modo === 'cuadricula') { cuadriculaATexto(estado.problema); }
  if (metodo === 'newton') { estado.problema.modo = 'texto'; }
}

// Aviso flotante con botón "Deshacer" que desaparece solo a los 8 segundos.
var avisoDeshacer = null;
function mostrarAvisoDeshacer(texto, alDeshacer) {
  if (avisoDeshacer) { avisoDeshacer.remove(); }
  var aviso = crear('div', { class: 'aviso-deshacer', role: 'status' }, [
    crear('span', {}, texto),
    crear('button', { type: 'button', class: 'boton', onclick: function () { aviso.remove(); alDeshacer(); } }, 'Deshacer')
  ]);
  document.body.appendChild(aviso);
  avisoDeshacer = aviso;
  setTimeout(function () { if (aviso.parentNode) { aviso.remove(); } }, 8000);
}

// Métodos que pueden resolver el mismo problema (sin contar el actual).
function metodosCompatibles() {
  var actual = estado.metodo;
  var esLineal = actual !== 'newton' || !analizarSistemaLineal(estado.problema.texto).error;
  var lista = [];
  ORDEN_METODOS.forEach(function (clave) {
    if (clave === actual) { return; }
    if (clave === 'newton') {
      // Newton sirve para un lineal de 2 o 3 ecuaciones (converge en 1 iteración).
      var tamano = estado.ultimo && estado.ultimo.sistema ? estado.ultimo.sistema.variables.length : 0;
      if (tamano >= 2 && tamano <= 3) { lista.push(clave); }
    } else if (esLineal) {
      lista.push(clave);
    }
  });
  return lista;
}

function dibujarResultadoActual() {
  dibujarResultado(pantallas.resultado, {
    metodo: estado.ultimo.metodo,
    sistema: estado.ultimo.sistema,
    salida: estado.ultimo.salida,
    sinNegativos: estado.problema.sinNegativos,
    decimales: estado.decimales
  }, accionesResultado);
}

// ---------- Decimales ----------

var selectorDecimales = document.getElementById('selector-decimales');
try { estado.decimales = Number(localStorage.getItem('convergia-decimales')) || 4; } catch (e) {}
selectorDecimales.value = String(estado.decimales);
selectorDecimales.addEventListener('change', function () {
  estado.decimales = Number(this.value);
  try { localStorage.setItem('convergia-decimales', this.value); } catch (e) {}
  if (!pantallas.resultado.hidden) { dibujarResultadoActual(); }
});

// ---------- Modo claro / oscuro ----------

var ICONO_LUNA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
var ICONO_SOL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
var botonTema = document.getElementById('boton-tema');

function pintarBotonTema() {
  var oscuro = document.documentElement.getAttribute('data-tema') === 'oscuro';
  botonTema.innerHTML = oscuro ? ICONO_SOL : ICONO_LUNA;
  botonTema.setAttribute('aria-label', oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) { meta.setAttribute('content', oscuro ? '#16212B' : '#F2F6F5'); }
}
botonTema.addEventListener('click', function () {
  var nuevo = document.documentElement.getAttribute('data-tema') === 'oscuro' ? 'claro' : 'oscuro';
  document.documentElement.setAttribute('data-tema', nuevo);
  try { localStorage.setItem('convergia-tema', nuevo); } catch (e) {}
  pintarBotonTema();
  // Las gráficas toman sus colores del tema: se redibujan con los nuevos.
  if (!pantallas.resultado.hidden) { dibujarResultadoActual(); }
});

// ---------- Arranque ----------

window.addEventListener('hashchange', mostrarPantalla);
pintarBotonTema();
mostrarPantalla();
