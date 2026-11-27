// newton.js — Newton-Raphson para sistemas no lineales (2×2 y 3×3).
//
// Fórmula (diapositivas):  X^(k) = X^(k−1) − J(X^(k−1))⁻¹ · F(X^(k−1))
//
// Este archivo NO lee texto ni deriva: recibe un 'sistema' ya preparado
// por parser.js, con dos funciones F(x) y J(x) que devuelven números.
// Toda la iteración de Newton está hecha a mano aquí.
//
//   · 2×2: la inversa se calcula con la fórmula de clase
//          J⁻¹ = 1/(ad − bc) · [[d, −b], [−c, a]]
//   · 3×3: en vez de invertir, se resuelve J·Δ = F con nuestra propia
//          factorización L·U (lu.js) y luego X^(k) = X^(k−1) − Δ.

// Inversa 2×2 por fórmula. Devuelve { det, inversa } (inversa = null si det ≈ 0).
function inversa2x2(J) {
  var a = J[0][0], b = J[0][1], c = J[1][0], d = J[1][1];
  var det = a * d - b * c;
  if (esCasiCero(det)) { return { det: det, inversa: null }; }
  return {
    det: det,
    inversa: [[d / det, -b / det], [-c / det, a / det]]
  };
}

function todosFinitos(valores) {
  return valores.every(function (v) {
    return Array.isArray(v) ? todosFinitos(v) : esNumeroValido(v);
  });
}

// Texto "(1.5, 3.5)" para los mensajes.
function puntoParaMensaje(x) {
  return '(' + x.map(numeroParaMensaje).join(', ') + ')';
}

// Una iteración de Newton desde X^(k−1). Devuelve
// { x, detalle } o { problema: 'evaluacion' | 'singular', detalle }.
function iteracionNewton(sistema, xAnterior) {
  var Fx = sistema.F(xAnterior);
  var Jx = sistema.J(xAnterior);
  if (!todosFinitos(Fx) || !todosFinitos(Jx)) {
    return { problema: 'evaluacion', detalle: { F: Fx, J: Jx } };
  }

  var n = xAnterior.length;
  var det, inversa = null, delta;

  if (n === 2) {
    var inv = inversa2x2(Jx);
    det = inv.det;
    if (!inv.inversa) { return { problema: 'singular', detalle: { F: Fx, J: Jx, det: det } }; }
    inversa = inv.inversa;
    delta = multiplicarMatrizVector(inversa, Fx);      // Δ = J⁻¹ · F
  } else {
    var lu = resolverLU(Jx, Fx);                         // J · Δ = F
    if (!lu.resultado) { return { problema: 'singular', detalle: { F: Fx, J: Jx, det: 0 } }; }
    det = lu.resultado.determinante;
    delta = lu.resultado.x;
  }

  var xNuevo = xAnterior.map(function (valor, i) { return valor - delta[i]; });
  return {
    x: xNuevo,
    detalle: { F: Fx, J: Jx, det: det, inversa: inversa, delta: delta }
  };
}

// Método completo.
// sistema: lo que devuelve analizarSistemaNoLineal (parser.js).
// opciones: { x0 (OBLIGATORIO), tolerancia, maxIteraciones, criterio: 'absoluto'|'relativo' }
function resolverNewton(sistema, opciones) {
  if (!sistema || !sistema.variables || typeof sistema.F !== 'function' || typeof sistema.J !== 'function') {
    return salidaError('No hay un sistema de ecuaciones válido para resolver.');
  }
  var n = sistema.variables.length;
  // A diferencia de Jacobi y Gauss-Seidel, aquí no hay x₀ por defecto:
  // Newton depende mucho del punto de partida (con (0,0) puede fallar).
  if (!opciones || opciones.x0 === undefined || opciones.x0 === null) {
    return salidaError('Newton-Raphson necesita un valor inicial x₀ cercano a la solución (uno por variable: ' +
      sistema.variables.join(', ') + ').', [], 'falta-x0');
  }
  var lectura = leerOpcionesIterativas(opciones, n);
  if (lectura.error) { return salidaError(lectura.error); }
  var o = lectura.opciones;

  var pasos = [{
    tipo: 'jacobiana',
    titulo: 'Sistema y matriz Jacobiana',
    variables: sistema.variables.slice(),
    ecuaciones: sistema.ecuaciones,
    jacobiana: sistema.jacobiana
  }];
  var avisos = [];
  var x = o.x0.slice();
  var iteraciones = [{ k: 0, x: x.slice(), error: null, cumple: false }];
  var estado = 'tope';
  var error = null;

  for (var k = 1; k <= o.maxIteraciones; k++) {
    var calculo = iteracionNewton(sistema, x);

    if (calculo.problema === 'evaluacion') {
      estado = 'error-evaluacion';
      avisos.push({
        tipo: 'advertencia', codigo: 'error-evaluacion',
        mensaje: 'En la iteración ' + k + ' las ecuaciones no se pueden evaluar en ' + puntoParaMensaje(x) +
          ' (por ejemplo, raíz o logaritmo de un número negativo). Prueba con otro valor inicial.'
      });
      break;
    }
    if (calculo.problema === 'singular') {
      estado = 'jacobiano-singular';
      avisos.push({
        tipo: 'advertencia', codigo: 'jacobiano-singular',
        mensaje: 'En la iteración ' + k + ' el jacobiano es singular (det J ≈ 0 en ' + puntoParaMensaje(x) +
          '): J no tiene inversa y la fórmula de Newton no se puede aplicar. Prueba con otro valor inicial.'
      });
      pasos.push({ tipo: 'singular', titulo: 'Iteración ' + k + ': jacobiano singular', k: k,
        anterior: x.slice(), detalle: calculo.detalle });
      break;
    }

    error = calcularErrorIteracion(calculo.x, x, o.criterio);
    var cumple = error <= o.tolerancia;
    iteraciones.push({ k: k, x: calculo.x.slice(), error: error, cumple: cumple });
    pasos.push({
      tipo: 'iteracion', titulo: 'Iteración ' + k, k: k,
      anterior: x.slice(), detalle: calculo.detalle, x: calculo.x.slice(),
      error: error, cumple: cumple
    });
    x = calculo.x;

    if (esDivergente(x)) { estado = 'diverge'; break; }
    if (cumple) { estado = 'convergio'; break; }
  }

  if (estado === 'diverge') {
    avisos.push({
      tipo: 'advertencia', codigo: 'divergencia',
      mensaje: 'Newton DIVERGE: en la iteración ' + (iteraciones.length - 1) +
        ' los valores crecen sin control. Newton depende mucho del valor inicial: prueba uno más cercano a la solución.'
    });
  } else if (estado === 'tope') {
    avisos.push({
      tipo: 'advertencia', codigo: 'sin-convergencia',
      mensaje: 'NO CONVERGIÓ: se alcanzó el máximo de ' + o.maxIteraciones + ' iteraciones sin cumplir ε = ' +
        o.tolerancia + '. El valor mostrado es solo la última aproximación; prueba otro valor inicial.'
    });
  }

  // Comprobación: en la solución, F(x) debe ser ≈ 0.
  var Fx = sistema.F(x);
  return {
    resultado: {
      metodo: 'Newton-Raphson',
      variables: sistema.variables.slice(),
      x: x, estado: estado, convergio: estado === 'convergio', diverge: estado === 'diverge',
      iteracionesRealizadas: iteraciones.length - 1, error: error,
      tolerancia: o.tolerancia, criterio: o.criterio,
      Fx: Fx, residuo: todosFinitos(Fx) ? normaInfinito(Fx) : NaN
    },
    pasos: pasos,
    iteraciones: iteraciones,
    avisos: avisos
  };
}
