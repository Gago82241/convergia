// utilidades.js
// Funciones pequeñas que comparten todos los métodos: copiar matrices,
// multiplicar, validar datos de entrada. No tocan la pantalla.

// Por debajo de este valor consideramos que un número "es cero".
// Se necesita porque en punto flotante 0.1 + 0.2 - 0.3 no da exactamente 0.
var TOLERANCIA_CERO = 1e-12;

function esCasiCero(valor) {
  return Math.abs(valor) < TOLERANCIA_CERO;
}

// Copia profunda de una matriz: así los métodos nunca modifican
// los datos originales que escribió el usuario.
function copiarMatriz(matriz) {
  return matriz.map(function (fila) { return fila.slice(); });
}

// Matriz identidad n×n (unos en la diagonal, ceros fuera).
function matrizIdentidad(n) {
  var I = [];
  for (var i = 0; i < n; i++) {
    I.push([]);
    for (var j = 0; j < n; j++) {
      I[i].push(i === j ? 1 : 0);
    }
  }
  return I;
}

// Producto matriz·vector: (A·x)ᵢ = Σⱼ aᵢⱼ·xⱼ. Se usa para comprobar A·x = b.
function multiplicarMatrizVector(A, x) {
  return A.map(function (fila) {
    var suma = 0;
    for (var j = 0; j < fila.length; j++) {
      suma += fila[j] * x[j];
    }
    return suma;
  });
}

// Norma infinito de un vector: el mayor valor absoluto de sus componentes.
// Es la misma idea del criterio de parada max |xᵢ^(k) − xᵢ^(k−1)|.
function normaInfinito(vector) {
  var maximo = 0;
  for (var i = 0; i < vector.length; i++) {
    maximo = Math.max(maximo, Math.abs(vector[i]));
  }
  return maximo;
}

// Salida estándar cuando un método no puede calcular: sin resultado y con
// un aviso de tipo 'error' que la interfaz muestra tal cual. El 'codigo'
// (opcional) le permite a la interfaz reaccionar según el tipo de error.
function salidaError(mensaje, pasos, codigo) {
  return {
    resultado: null,
    pasos: pasos || [],
    iteraciones: [],
    avisos: [{ tipo: 'error', mensaje: mensaje, codigo: codigo || null }]
  };
}

function esNumeroValido(valor) {
  return typeof valor === 'number' && isFinite(valor);
}

// Revisa que A sea cuadrada n×n con 2 ≤ n ≤ 6, que b tenga n componentes
// y que todo sean números. Devuelve null si todo está bien, o un mensaje
// amable que explica qué falló y cómo arreglarlo.
function validarSistemaLineal(A, b) {
  if (!Array.isArray(A) || A.length === 0) {
    return 'No hay matriz de coeficientes. Escribe al menos 2 ecuaciones.';
  }
  var n = A.length;
  if (n < 2 || n > 6) {
    return 'El sistema debe tener entre 2 y 6 ecuaciones (tiene ' + n + ').';
  }
  for (var i = 0; i < n; i++) {
    if (!Array.isArray(A[i]) || A[i].length !== n) {
      return 'La matriz debe ser cuadrada: la fila ' + (i + 1) +
        ' debería tener ' + n + ' coeficientes.';
    }
    for (var j = 0; j < n; j++) {
      if (!esNumeroValido(A[i][j])) {
        return 'El coeficiente de la fila ' + (i + 1) + ', columna ' + (j + 1) +
          ' no es un número válido.';
      }
    }
  }
  if (b !== undefined) {
    if (!Array.isArray(b) || b.length !== n) {
      return 'El vector de términos independientes debe tener ' + n + ' valores.';
    }
    for (var k = 0; k < n; k++) {
      if (!esNumeroValido(b[k])) {
        return 'El término independiente de la ecuación ' + (k + 1) +
          ' no es un número válido.';
      }
    }
  }
  return null;
}

// =====================================================================
// Herramientas compartidas por los métodos iterativos (Jacobi, Gauss-Seidel/SOR)
// =====================================================================

// Si algún valor supera esto en valor absoluto, consideramos que diverge.
var LIMITE_DIVERGENCIA = 1e12;

// Revisa fila por fila la diagonal dominante estricta: |aᵢᵢ| > Σ_{j≠i} |aᵢⱼ|.
// Es condición SUFICIENTE (no necesaria) para que Jacobi y Gauss-Seidel converjan.
function revisarDominanciaDiagonal(A) {
  var filas = A.map(function (fila, i) {
    var sumaResto = 0;
    for (var j = 0; j < fila.length; j++) {
      if (j !== i) { sumaResto += Math.abs(fila[j]); }
    }
    var diagonal = Math.abs(fila[i]);
    return { fila: i, diagonal: diagonal, sumaResto: sumaResto, cumple: diagonal > sumaResto };
  });
  var cumple = filas.every(function (f) { return f.cumple; });
  return { cumple: cumple, filas: filas };
}

// Número "limpio" para mensajes: quita basura de punto flotante
// (0.1 + 0.2 → 0.3) sin fijar decimales. El formato con 2/4/6/8
// decimales elegido por el usuario lo aplica la interfaz.
function numeroParaMensaje(valor) {
  return String(Number(valor.toPrecision(10)));
}

// Explica, por cada fila que falla, por qué no es dominante.
// Ej.: "fila 2: |4| no es mayor que 3 + 1 = 4"
function describirFilasNoDominantes(A, revision) {
  return revision.filas
    .filter(function (f) { return !f.cumple; })
    .map(function (f) {
      var resto = [];
      for (var j = 0; j < A.length; j++) {
        if (j !== f.fila) { resto.push(numeroParaMensaje(Math.abs(A[f.fila][j]))); }
      }
      var suma = resto.length > 1 ? resto.join(' + ') + ' = ' + numeroParaMensaje(f.sumaResto) : resto[0];
      return 'fila ' + (f.fila + 1) + ': |' + numeroParaMensaje(A[f.fila][f.fila]) +
        '| no es mayor que ' + suma;
    });
}

// En una fila, ¿qué columna podría ir en la diagonal y ser dominante?
// Solo puede haber UNA: si |aⱼ| > (suma de los demás), aⱼ es más de la
// mitad de toda la fila, y no caben dos así. Devuelve -1 si ninguna sirve.
function columnaDominante(fila) {
  var total = 0;
  for (var j = 0; j < fila.length; j++) { total += Math.abs(fila[j]); }
  for (var k = 0; k < fila.length; k++) {
    if (Math.abs(fila[k]) > total - Math.abs(fila[k])) { return k; }
  }
  return -1;
}

// Busca un orden de las ecuaciones que deje la matriz diagonal dominante.
// Cada fila tiene como mucho una columna posible, así que basta con
// ponerla en esa posición y verificar que no choquen dos filas.
// Devuelve 'orden' (orden[i] = fila original que pasa a la posición i) o null.
function buscarPermutacionDominante(A) {
  var n = A.length;
  var orden = [];
  for (var i = 0; i < n; i++) { orden.push(-1); }
  for (var fila = 0; fila < n; fila++) {
    var columna = columnaDominante(A[fila]);
    if (columna === -1) { return null; }        // esta fila no puede ser dominante en ningún lugar
    if (orden[columna] !== -1) { return null; } // dos filas quieren la misma posición
    orden[columna] = fila;
  }
  return orden;
}

// Reordena las filas de una matriz o de un vector según 'orden'.
// Cambiar el orden de las ecuaciones NO cambia la solución x.
function reordenarFilas(datos, orden) {
  return orden.map(function (filaOriginal) {
    var elemento = datos[filaOriginal];
    return Array.isArray(elemento) ? elemento.slice() : elemento;
  });
}

// Error entre dos iteraciones según el criterio elegido:
//  - 'absoluto' (diapositivas): max_i |xᵢ^(k) − xᵢ^(k−1)|
//  - 'relativo': max_i |xᵢ^(k) − xᵢ^(k−1)| / |xᵢ^(k)| × 100 %
function calcularErrorIteracion(xNuevo, xAnterior, criterio) {
  var maximo = 0;
  for (var i = 0; i < xNuevo.length; i++) {
    var diferencia = Math.abs(xNuevo[i] - xAnterior[i]);
    var error = diferencia;
    if (criterio === 'relativo') {
      if (esCasiCero(xNuevo[i])) {
        // No se puede dividir entre 0: si tampoco cambió, el error es 0;
        // si cambió, no podemos medirlo y no damos por convergido.
        error = esCasiCero(diferencia) ? 0 : Infinity;
      } else {
        error = diferencia / Math.abs(xNuevo[i]) * 100;
      }
    }
    maximo = Math.max(maximo, error);
  }
  return maximo;
}

// Diverge si algún valor ya no es un número finito o se volvió gigante.
function esDivergente(x) {
  return x.some(function (valor) {
    return !isFinite(valor) || Math.abs(valor) > LIMITE_DIVERGENCIA;
  });
}

// Revisa y completa las opciones de un método iterativo con valores por defecto.
// Devuelve { opciones } o { error: 'mensaje amable' }.
function leerOpcionesIterativas(opciones, n) {
  var o = opciones || {};
  var leidas = {
    tolerancia: o.tolerancia === undefined ? 1e-6 : o.tolerancia,
    maxIteraciones: o.maxIteraciones === undefined ? 100 : o.maxIteraciones,
    criterio: o.criterio || 'absoluto',
    x0: o.x0 === undefined ? null : o.x0,
    permitirPermutar: o.permitirPermutar !== false
  };
  if (!esNumeroValido(leidas.tolerancia) || leidas.tolerancia <= 0) {
    return { error: 'La tolerancia ε debe ser un número mayor que 0 (por ejemplo 0.0001).' };
  }
  if (!Number.isInteger(leidas.maxIteraciones) || leidas.maxIteraciones < 1 || leidas.maxIteraciones > 10000) {
    return { error: 'El máximo de iteraciones debe ser un entero entre 1 y 10000.' };
  }
  if (leidas.criterio !== 'absoluto' && leidas.criterio !== 'relativo') {
    return { error: 'El criterio de parada debe ser "absoluto" o "relativo".' };
  }
  if (leidas.x0 === null) {
    // Valor inicial por defecto: (0, …, 0)
    leidas.x0 = [];
    for (var i = 0; i < n; i++) { leidas.x0.push(0); }
  } else if (!Array.isArray(leidas.x0) || leidas.x0.length !== n || !leidas.x0.every(esNumeroValido)) {
    return { error: 'El valor inicial debe tener ' + n + ' números (uno por variable).' };
  }
  return { opciones: leidas };
}

// Prepara un sistema para Jacobi o Gauss-Seidel:
//  1. valida A, b y las opciones;
//  2. revisa la diagonal dominante;
//  3. si no la cumple, intenta reordenar las ecuaciones;
//  4. si es imposible, calcula igual pero avisa qué filas fallan y por qué.
// Solo se detiene si hay datos inválidos o un 0 en la diagonal (no se puede dividir).
// Devuelve { error: salida } o { sistema } listo para iterar.
function prepararSistemaIterativo(A, b, opciones) {
  var mensaje = validarSistemaLineal(A, b);
  if (mensaje) { return { error: salidaError(mensaje) }; }

  var n = A.length;
  var lectura = leerOpcionesIterativas(opciones, n);
  if (lectura.error) { return { error: salidaError(lectura.error) }; }
  var o = lectura.opciones;

  var M = copiarMatriz(A);
  var v = b.slice();
  var orden = null;
  var pasos = [];
  var avisos = [];

  var revision = revisarDominanciaDiagonal(M);
  pasos.push({ tipo: 'dominancia', titulo: 'Revisión de diagonal dominante', revision: revision, matriz: copiarMatriz(M) });

  if (!revision.cumple) {
    var permutacion = o.permitirPermutar ? buscarPermutacionDominante(M) : null;
    if (permutacion) {
      orden = permutacion;
      M = reordenarFilas(M, orden);
      v = reordenarFilas(v, orden);
      avisos.push({
        tipo: 'info',
        mensaje: 'La matriz no era diagonal dominante, pero reordenando las ecuaciones sí lo es. ' +
          'Nuevo orden: ' + orden.map(function (f) { return 'ec. ' + (f + 1); }).join(', ') +
          '. Cambiar el orden de las ecuaciones no cambia la solución.'
      });
      pasos.push({
        tipo: 'permutacion',
        titulo: 'Reordenamiento de ecuaciones',
        orden: orden.slice(),
        matriz: copiarMatriz(M),
        b: v.slice(),
        revision: revisarDominanciaDiagonal(M)
      });
    } else {
      // No se bloquea: la dominancia es condición SUFICIENTE, no necesaria.
      // Se calcula igual y se explica qué filas fallan y por qué.
      var detalles = describirFilasNoDominantes(M, revision);
      avisos.push({
        tipo: 'advertencia',
        codigo: 'no-dominante',
        filas: detalles,
        mensaje: 'La matriz no es diagonal dominante' +
          (o.permitirPermutar ? ', ni siquiera reordenando las ecuaciones' : '') + ' (' +
          detalles.join('; ') + '). La diagonal dominante es condición suficiente, no necesaria: ' +
          'el método puede converger igual, pero no está garantizado.'
      });
    }
  }

  // Se divide entre aᵢᵢ en cada iteración: no puede haber ceros en la diagonal.
  for (var i = 0; i < n; i++) {
    if (esCasiCero(M[i][i])) {
      return {
        error: salidaError('El elemento a' + (i + 1) + (i + 1) + ' de la diagonal es 0 y el método ' +
          'divide entre él. Reordena las ecuaciones o usa L·U.', pasos, 'diagonal-cero')
      };
    }
  }

  return {
    sistema: {
      A: M, b: v, Aoriginal: A, boriginal: b, orden: orden,
      opciones: o, pasos: pasos, avisos: avisos
    }
  };
}

// Bucle común de los métodos iterativos. 'calcularSiguiente' es la fórmula
// propia de cada método: recibe X^(k−1) y devuelve { x: X^(k), detalle }.
// Se detiene cuando el error ≤ ε, cuando diverge o al llegar al tope.
function iterarHastaConverger(sistema, calcularSiguiente) {
  var o = sistema.opciones;
  var x = o.x0.slice();
  var pasos = sistema.pasos;
  var avisos = sistema.avisos;
  var iteraciones = [{ k: 0, x: x.slice(), error: null, cumple: false }];
  var convergio = false;
  var diverge = false;
  var error = null;

  for (var k = 1; k <= o.maxIteraciones; k++) {
    var calculo = calcularSiguiente(x);
    error = calcularErrorIteracion(calculo.x, x, o.criterio);
    var cumple = error <= o.tolerancia;

    iteraciones.push({ k: k, x: calculo.x.slice(), error: error, cumple: cumple });
    pasos.push({
      tipo: 'iteracion', titulo: 'Iteración ' + k, k: k,
      anterior: x.slice(), detalle: calculo.detalle, x: calculo.x.slice(),
      error: error, cumple: cumple
    });
    x = calculo.x;

    if (esDivergente(x)) { diverge = true; break; }
    if (cumple) { convergio = true; break; }
  }

  // Estado final en una sola palabra, para que la interfaz lo diga claro:
  // 'convergio' | 'diverge' | 'tope'
  var estado = convergio ? 'convergio' : (diverge ? 'diverge' : 'tope');

  if (estado === 'diverge') {
    avisos.push({
      tipo: 'advertencia', codigo: 'divergencia',
      mensaje: 'El método DIVERGE: en la iteración ' + (iteraciones.length - 1) +
        ' los valores ya crecen sin control, así que no hay solución aproximada. ' +
        'Prueba otro valor inicial o resuelve el sistema con L·U.'
    });
  } else if (estado === 'tope') {
    // Si el error terminó más grande que al principio, más iteraciones no
    // ayudan: los valores se están alejando (probablemente diverge).
    var errorCrece = iteraciones.length > 2 && error > iteraciones[1].error;
    avisos.push({
      tipo: 'advertencia', codigo: 'sin-convergencia',
      mensaje: 'NO CONVERGIÓ: se alcanzó el máximo de ' + o.maxIteraciones +
        ' iteraciones sin cumplir la tolerancia ε = ' + o.tolerancia + ' (último error: ' +
        numeroParaMensaje(error) + '). El valor mostrado es solo la última aproximación. ' +
        (errorCrece
          ? 'El error está creciendo, así que probablemente el método diverge: prueba otro valor inicial o L·U.'
          : 'Aumenta el máximo de iteraciones o la tolerancia.')
    });
  }

  // Comprobación con el sistema ORIGINAL del usuario: A·x ≈ b.
  var Ax = multiplicarMatrizVector(sistema.Aoriginal, x);
  var residuo = normaInfinito(Ax.map(function (valor, i) { return valor - sistema.boriginal[i]; }));

  return {
    resultado: {
      x: x, estado: estado, convergio: convergio, diverge: diverge,
      iteracionesRealizadas: iteraciones.length - 1, error: error,
      tolerancia: o.tolerancia, criterio: o.criterio,
      orden: sistema.orden, Ax: Ax, residuo: residuo
    },
    pasos: pasos,
    iteraciones: iteraciones,
    avisos: avisos
  };
}

// =====================================================================
// Números que escribe el usuario y números que se muestran
// =====================================================================

// Lee un número escrito por el usuario. Acepta coma o punto decimal
// ("1,5" o "1.5"), signo, notación científica (1e-6) y fracciones (1/3).
// Devuelve NaN si no es un número (la interfaz explica el error).
function leerNumero(texto) {
  var limpio = String(texto === undefined || texto === null ? '' : texto)
    .trim().replace(/\s+/g, '').replace(/−/g, '-').replace(',', '.');
  var numero = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;
  if (numero.test(limpio)) { return Number(limpio); }
  var fraccion = /^([+-]?(?:\d+\.?\d*|\.\d+))\/((?:\d+\.?\d*|\.\d+))$/.exec(limpio);
  if (fraccion && Number(fraccion[2]) !== 0) { return Number(fraccion[1]) / Number(fraccion[2]); }
  return NaN;
}

// Signo menos tipográfico (−, U+2212): el mismo que usan las fórmulas de KaTeX,
// así "-15" en la respuesta y "−15" en los pasos no se ven distintos.
var MENOS = '−';

// Muestra un número con los decimales elegidos (2, 4, 6 u 8), con columnas
// parejas (se usa en las tablas). Punto decimal: la coma separa componentes, (2.5, 3).
function formatearNumero(valor, decimales) {
  if (typeof valor !== 'number' || isNaN(valor)) { return '—'; }
  if (!isFinite(valor)) { return valor > 0 ? '∞' : MENOS + '∞'; }
  var d = decimales === undefined ? 4 : decimales;
  if (Math.abs(valor) >= 1e9) { return formatearCientifico(valor); }
  var texto = valor.toFixed(d);
  if (Number(texto) === 0) { texto = (0).toFixed(d); }   // "-0.0000" → "0.0000"
  return texto.replace('-', MENOS);
}

// Redondea a los decimales elegidos y quita los ceros sobrantes: 9.0000 → 9,
// 0.30000 → 0.3. Es el formato de la respuesta y del procedimiento.
function numeroCorto(valor, decimales) {
  var texto = formatearNumero(valor, decimales);
  if (/^−?\d+\.\d+$/.test(texto)) { texto = texto.replace(/\.?0+$/, ''); }
  return texto === MENOS + '0' ? '0' : texto;
}

// Errores y residuos suelen ser diminutos (1e-12): en notación científica
// se ve cuánto valen de verdad, en vez de un "0.0000" engañoso.
function formatearCientifico(valor) {
  if (typeof valor !== 'number' || isNaN(valor)) { return '—'; }
  if (!isFinite(valor)) { return valor > 0 ? '∞' : '−∞'; }
  if (valor === 0) { return '0'; }
  var partes = valor.toExponential(2).split('e');       // "1.23e-7" → ["1.23", "-7"]
  var mantisa = partes[0].replace(/\.?0+$/, '').replace('-', MENOS);   // "1.00" → "1"
  if (Number(partes[1]) === 0) { return mantisa; }        // 7.65 × 10^0 → 7.65
  return mantisa + ' × 10^' + Number(partes[1]);
}
