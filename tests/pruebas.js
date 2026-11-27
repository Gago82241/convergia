// pruebas.js — Casos con respuesta conocida (CLAUDE.md, diapositivas, NumPy).
// Mini-sistema de pruebas hecho a mano: cada prueba es una función que
// lanza un error si algo no coincide. pruebas.html las ejecuta y pinta
// verde (pasa) o rojo (falla).

var LISTA_PRUEBAS = [];

function prueba(grupo, nombre, funcion) {
  LISTA_PRUEBAS.push({ grupo: grupo, nombre: nombre, funcion: funcion });
}

// ---------- Comprobaciones ----------

var TOLERANCIA_PRUEBA = 1e-9;

function comprobar(condicion, mensaje) {
  if (!condicion) { throw new Error(mensaje); }
}

function numerosCerca(actual, esperado, tolerancia, etiqueta) {
  var tol = tolerancia === undefined ? TOLERANCIA_PRUEBA : tolerancia;
  if (!(Math.abs(actual - esperado) <= tol)) {
    throw new Error((etiqueta || 'valor') + ': se esperaba ' + esperado + ' y salió ' + actual);
  }
}

function vectoresCerca(actual, esperado, tolerancia, etiqueta) {
  comprobar(Array.isArray(actual), (etiqueta || 'vector') + ' no existe');
  comprobar(actual.length === esperado.length,
    (etiqueta || 'vector') + ': tamaño ' + actual.length + ', se esperaba ' + esperado.length);
  for (var i = 0; i < esperado.length; i++) {
    numerosCerca(actual[i], esperado[i], tolerancia, (etiqueta || 'vector') + '[' + (i + 1) + ']');
  }
}

function matricesCerca(actual, esperado, tolerancia, etiqueta) {
  comprobar(Array.isArray(actual) && actual.length === esperado.length,
    (etiqueta || 'matriz') + ': tamaño incorrecto');
  for (var i = 0; i < esperado.length; i++) {
    vectoresCerca(actual[i], esperado[i], tolerancia, (etiqueta || 'matriz') + ' fila ' + (i + 1));
  }
}

// Producto de matrices, solo para verificar P·A = L·U en las pruebas.
function multiplicarMatrices(A, B) {
  return A.map(function (fila) {
    return B[0].map(function (_, j) {
      var suma = 0;
      for (var k = 0; k < B.length; k++) { suma += fila[k] * B[k][j]; }
      return suma;
    });
  });
}

function tieneError(salida) {
  return salida.resultado === null &&
    salida.avisos.some(function (a) { return a.tipo === 'error'; });
}

// ======================= L·U =======================

prueba('L·U', 'Diapositivas: A=[[2,-3,1],[-4,9,2],[6,-12,-2]], b=[3,4,-2] → L, U, y, x', function () {
  var s = resolverLU([[2, -3, 1], [-4, 9, 2], [6, -12, -2]], [3, 4, -2]);
  matricesCerca(s.resultado.L, [[1, 0, 0], [-2, 1, 0], [3, -1, 1]], undefined, 'L');
  matricesCerca(s.resultado.U, [[2, -3, 1], [0, 3, 4], [0, 0, -1]], undefined, 'U');
  vectoresCerca(s.resultado.y, [3, 10, -1], undefined, 'y');
  vectoresCerca(s.resultado.x, [4, 2, 1], undefined, 'x');
});

prueba('L·U', 'Determinante |A| = |L|·|U| = 2·3·(−1) = −6', function () {
  var s = resolverLU([[2, -3, 1], [-4, 9, 2], [6, -12, -2]], [3, 4, -2]);
  numerosCerca(s.resultado.determinante, -6, undefined, '|A|');
});

prueba('L·U', 'Solo factorizar A=[[-2,4,-1],[4,-5,4],[-6,-3,-14]] → L, U', function () {
  var s = factorizarLU([[-2, 4, -1], [4, -5, 4], [-6, -3, -14]]);
  matricesCerca(s.resultado.U, [[-2, 4, -1], [0, 3, 2], [0, 0, -1]], undefined, 'U');
  matricesCerca(s.resultado.L, [[1, 0, 0], [-2, 1, 0], [3, -5, 1]], undefined, 'L');
});

prueba('L·U', '[[-3,2,1],[-6,7,0],[6,-7,-1]]·x=[-8,-3,5] → x=[4,3,-2]', function () {
  var s = resolverLU([[-3, 2, 1], [-6, 7, 0], [6, -7, -1]], [-8, -3, 5]);
  vectoresCerca(s.resultado.x, [4, 3, -2], undefined, 'x');
});

prueba('L·U', '[[3,-1,3],[-6,6,-7],[9,13,3]]·x=[1,-3,5] → x=[3,-1,-3]', function () {
  var s = resolverLU([[3, -1, 3], [-6, 6, -7], [9, 13, 3]], [1, -3, 5]);
  vectoresCerca(s.resultado.x, [3, -1, -3], undefined, 'x');
});

prueba('L·U', 'Robótica → (12, 8, 5)', function () {
  var s = resolverLU([[1, 1, 1], [9, 14, 38], [15, 200, 50]], [25, 410, 2030]);
  vectoresCerca(s.resultado.x, [12, 8, 5], undefined, 'x');
});

prueba('L·U', 'Muebles → (30, −15, 45)', function () {
  var s = resolverLU([[5, 2, 4], [3, 2, 4], [2, 1, 3]], [300, 240, 180]);
  vectoresCerca(s.resultado.x, [30, -15, 45], undefined, 'x');
});

prueba('L·U', 'Electrónica → ≈ (99.80, 37.21, 87.16)', function () {
  var s = resolverLU([[8, 2, 1], [2, 6, 1], [1, 2, 5]], [960, 510, 610]);
  vectoresCerca(s.resultado.x, [99.80, 37.21, 87.16], 0.005, 'x');
});

prueba('L·U', 'La comprobación A·x = b deja residuo ≈ 0', function () {
  var s = resolverLU([[3, -1, 3], [-6, 6, -7], [9, 13, 3]], [1, -3, 5]);
  vectoresCerca(s.resultado.Ax, [1, -3, 5], 1e-9, 'A·x');
  comprobar(s.resultado.residuo < 1e-9, 'residuo demasiado grande: ' + s.resultado.residuo);
});

prueba('L·U', 'Pivote 0 al inicio: [[0,1],[1,1]]·x=[1,2] → intercambia filas, x=[1,1]', function () {
  var A = [[0, 1], [1, 1]];
  var s = resolverLU(A, [1, 2]);
  vectoresCerca(s.resultado.x, [1, 1], undefined, 'x');
  comprobar(s.resultado.intercambios === 1, 'debía haber 1 intercambio');
  comprobar(s.avisos.some(function (a) { return a.tipo === 'info'; }), 'falta el aviso del intercambio');
  matricesCerca(multiplicarMatrices(s.resultado.P, A),
    multiplicarMatrices(s.resultado.L, s.resultado.U), undefined, 'P·A vs L·U');
});

prueba('L·U', 'Determinante con 1 intercambio: A=[[0,1],[1,1]] → det = (−1)¹·(1·1) = −1', function () {
  var s = factorizarLU([[0, 1], [1, 1]]);
  comprobar(s.resultado.intercambios === 1, 'debía haber 1 intercambio');
  matricesCerca(s.resultado.U, [[1, 1], [0, 1]], undefined, 'U');
  numerosCerca(s.resultado.determinante, -1, undefined, 'det(A)');
});

prueba('L·U', 'Pivote 0 a mitad del proceso (3×3): P·A = L·U y x=[1,1,1]', function () {
  var A = [[1, 2, 3], [2, 4, 7], [1, 1, 1]];
  var s = resolverLU(A, [6, 13, 3]);
  vectoresCerca(s.resultado.x, [1, 1, 1], undefined, 'x');
  matricesCerca(multiplicarMatrices(s.resultado.P, A),
    multiplicarMatrices(s.resultado.L, s.resultado.U), undefined, 'P·A vs L·U');
  // Con un intercambio el determinante cambia de signo: |A| = −(1·(−1)·1) = 1
  numerosCerca(s.resultado.determinante, 1, undefined, '|A|');
});

prueba('L·U', 'Matriz singular [[1,2],[2,4]] → error amable, sin resultado', function () {
  var s = resolverLU([[1, 2], [2, 4]], [3, 6]);
  comprobar(tieneError(s), 'debía devolver un error');
});

prueba('L·U', 'Matriz singular 3×3 (fila = suma de otras dos) → error', function () {
  var s = resolverLU([[1, 2, 3], [4, 5, 6], [5, 7, 9]], [1, 2, 3]);
  comprobar(tieneError(s), 'debía devolver un error');
});

prueba('L·U', 'Entradas inválidas: no cuadrada, con letras, b corto, n=1, n=7 → error', function () {
  comprobar(tieneError(resolverLU([[1, 2, 3], [4, 5, 6]], [1, 2])), 'no cuadrada');
  comprobar(tieneError(resolverLU([[1, NaN], [3, 4]], [1, 2])), 'con NaN');
  comprobar(tieneError(resolverLU([[1, 'a'], [3, 4]], [1, 2])), 'con letras');
  comprobar(tieneError(resolverLU([[1, 2], [3, 4]], [1])), 'b corto');
  comprobar(tieneError(resolverLU([[5]], [1])), 'n=1');
  var grande = [];
  for (var i = 0; i < 7; i++) { grande.push([1, 2, 3, 4, 5, 6, 7]); }
  comprobar(tieneError(resolverLU(grande, [1, 2, 3, 4, 5, 6, 7])), 'n=7');
  comprobar(tieneError(resolverLU([], [])), 'vacía');
});

prueba('L·U', 'No modifica la matriz ni el vector que escribió el usuario', function () {
  var A = [[2, -3, 1], [-4, 9, 2], [6, -12, -2]];
  var b = [3, 4, -2];
  resolverLU(A, b);
  matricesCerca(A, [[2, -3, 1], [-4, 9, 2], [6, -12, -2]], 0, 'A');
  vectoresCerca(b, [3, 4, -2], 0, 'b');
});

prueba('L·U', 'Devuelve el formato { resultado, pasos, iteraciones, avisos }', function () {
  var s = resolverLU([[2, -3, 1], [-4, 9, 2], [6, -12, -2]], [3, 4, -2]);
  comprobar(s.resultado && Array.isArray(s.pasos) && Array.isArray(s.iteraciones) &&
    Array.isArray(s.avisos), 'formato incorrecto');
  // 3 operaciones de fila + inicio + factores + 3 (y) + 3 (x) + comprobación = 12
  var operaciones = s.pasos.filter(function (p) { return p.tipo === 'operacion'; });
  comprobar(operaciones.length === 3, 'se esperaban 3 operaciones de fila, hay ' + operaciones.length);
  numerosCerca(operaciones[0].lambda, 2, undefined, 'λ de f2 ← f2 + λ·f1');
});

// ======================= Ejecutor =======================

// Corre todas las pruebas y devuelve [{ grupo, nombre, paso, mensaje }].
function ejecutarPruebas() {
  return LISTA_PRUEBAS.map(function (p) {
    try {
      p.funcion();
      return { grupo: p.grupo, nombre: p.nombre, paso: true, mensaje: '' };
    } catch (e) {
      return { grupo: p.grupo, nombre: p.nombre, paso: false, mensaje: e.message };
    }
  });
}
