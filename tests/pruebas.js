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

// ============ Diagonal dominante y permutación (compartido) ============

function tieneAviso(salida, codigo) {
  return salida.avisos.some(function (a) { return a.codigo === codigo; });
}

// Opciones exigentes para que las pruebas comparen con 6 decimales.
var PRECISO = { tolerancia: 1e-10, maxIteraciones: 500 };

prueba('Dominancia', '[[10,1,2],[4,6,-1],[-2,3,8]] es diagonal dominante', function () {
  comprobar(revisarDominanciaDiagonal([[10, 1, 2], [4, 6, -1], [-2, 3, 8]]).cumple, 'debía cumplir');
});

prueba('Dominancia', 'No estricta (|4| = 3+1) no cuenta como dominante', function () {
  var r = revisarDominanciaDiagonal([[4, 3, 0], [3, 4, -1], [0, -1, 4]]);
  comprobar(!r.cumple, 'no debía cumplir');
  comprobar(!r.filas[1].cumple && r.filas[0].cumple && r.filas[2].cumple, 'solo la fila 2 falla');
});

prueba('Dominancia', '[[6,-2,1],[1,0,4],[-2,5,0]] → permutación (ec.1, ec.3, ec.2)', function () {
  var orden = buscarPermutacionDominante([[6, -2, 1], [1, 0, 4], [-2, 5, 0]]);
  vectoresCerca(orden, [0, 2, 1], 0, 'orden');
});

prueba('Dominancia', '[[1,3],[1,2]] → ninguna permutación sirve (null)', function () {
  comprobar(buscarPermutacionDominante([[1, 3], [1, 2]]) === null, 'debía ser null');
});

// ======================= Jacobi =======================

prueba('Jacobi', '[[6,-2,1],[1,0,4],[-2,5,0]]·x=[4.6,14.5,8.7] → permuta filas, x=[0.9,2.1,3.4]', function () {
  var A = [[6, -2, 1], [1, 0, 4], [-2, 5, 0]];
  var s = resolverJacobi(A, [4.6, 14.5, 8.7], PRECISO);
  comprobar(s.resultado.convergio, 'no convergió');
  vectoresCerca(s.resultado.orden, [0, 2, 1], 0, 'orden');
  vectoresCerca(s.resultado.x, [0.9, 2.1, 3.4], 1e-6, 'x');
  comprobar(s.avisos.some(function (a) { return a.tipo === 'info'; }), 'falta el aviso de la permutación');
  matricesCerca(A, [[6, -2, 1], [1, 0, 4], [-2, 5, 0]], 0, 'A original (no debe cambiar)');
});

prueba('Jacobi', '[[10,1,2],[4,6,-1],[-2,3,8]]·x=[3,9,51] → x=[-1,3,5], sin permutar', function () {
  var s = resolverJacobi([[10, 1, 2], [4, 6, -1], [-2, 3, 8]], [3, 9, 51], PRECISO);
  comprobar(s.resultado.estado === 'convergio' && s.resultado.orden === null, 'debía converger sin permutar');
  comprobar(!tieneAviso(s, 'no-dominante'), 'no debía avisar de dominancia');
  vectoresCerca(s.resultado.x, [-1, 3, 5], 1e-6, 'x');
  comprobar(s.resultado.residuo < 1e-6, 'residuo grande: ' + s.resultado.residuo);
});

prueba('Jacobi', 'Primera iteración desde (0,0,0): x⁽¹⁾ = (3/10, 9/6, 51/8)', function () {
  var s = resolverJacobi([[10, 1, 2], [4, 6, -1], [-2, 3, 8]], [3, 9, 51], PRECISO);
  vectoresCerca(s.iteraciones[0].x, [0, 0, 0], 0, 'x⁽⁰⁾');
  vectoresCerca(s.iteraciones[1].x, [0.3, 1.5, 6.375], undefined, 'x⁽¹⁾');
  numerosCerca(s.iteraciones[1].error, 6.375, undefined, 'error⁽¹⁾ = max|Δx|');
});

prueba('Jacobi', '[[2,5,-2],[1,-1,-3],[3,-1,1]]·x=[-6,6,4] → x=[1,-2,-1]', function () {
  var s = resolverJacobi([[2, 5, -2], [1, -1, -3], [3, -1, 1]], [-6, 6, 4], PRECISO);
  comprobar(s.resultado.convergio, 'no convergió');
  vectoresCerca(s.resultado.x, [1, -2, -1], 1e-6, 'x');
});

prueba('Jacobi', 'Electrónica → ≈ (99.80, 37.21, 87.16)', function () {
  var s = resolverJacobi([[8, 2, 1], [2, 6, 1], [1, 2, 5]], [960, 510, 610], PRECISO);
  vectoresCerca(s.resultado.x, [99.80, 37.21, 87.16], 0.005, 'x');
});

prueba('Jacobi', 'Criterio de error relativo (%) también converge', function () {
  var s = resolverJacobi([[10, 1, 2], [4, 6, -1], [-2, 3, 8]], [3, 9, 51],
    { tolerancia: 1e-8, criterio: 'relativo', maxIteraciones: 500 });
  comprobar(s.resultado.convergio && s.resultado.criterio === 'relativo', 'no convergió');
  vectoresCerca(s.resultado.x, [-1, 3, 5], 1e-6, 'x');
});

prueba('Jacobi', 'No dominante y sin permutación posible → calcula igual y explica la fila que falla', function () {
  var s = resolverJacobi([[1, 3], [1, 2]], [4, 3]);
  comprobar(s.resultado !== null, 'no debía bloquear el cálculo');
  comprobar(tieneAviso(s, 'no-dominante'), 'falta el aviso de dominancia');
  var aviso = s.avisos.filter(function (a) { return a.codigo === 'no-dominante'; })[0];
  comprobar(aviso.tipo === 'advertencia', 'debía ser advertencia, no error');
  comprobar(aviso.mensaje.indexOf('fila 1: |1| no es mayor que 3') !== -1, 'mensaje: ' + aviso.mensaje);
  comprobar(aviso.mensaje.indexOf('fila 2') === -1, 'la fila 2 sí cumple (2 > 1)');
  comprobar(aviso.mensaje.indexOf('suficiente, no necesaria') !== -1, 'debe aclarar que es condición suficiente');
  // El error crece (radio espectral √1.5 > 1): llega al tope y debe decir que probablemente diverge.
  comprobar(s.resultado.estado === 'tope', 'estado: ' + s.resultado.estado);
  var tope = s.avisos.filter(function (a) { return a.codigo === 'sin-convergencia'; })[0];
  comprobar(tope && tope.mensaje.indexOf('probablemente el método diverge') !== -1, 'falta decir que diverge');
});

prueba('Jacobi', '[[1,5],[1,2]] (no dominante) → estado "diverge" y aviso claro', function () {
  var s = resolverJacobi([[1, 5], [1, 2]], [6, 3]);
  comprobar(s.resultado.estado === 'diverge' && !s.resultado.convergio, 'estado: ' + s.resultado.estado);
  comprobar(tieneAviso(s, 'divergencia'), 'falta el aviso de divergencia');
});

prueba('Jacobi', 'Tope de iteraciones alcanzado → aviso "sin-convergencia"', function () {
  var s = resolverJacobi([[10, 1, 2], [4, 6, -1], [-2, 3, 8]], [3, 9, 51],
    { tolerancia: 1e-12, maxIteraciones: 3 });
  comprobar(s.resultado.estado === 'tope' && s.resultado.iteracionesRealizadas === 3, 'debía parar en 3');
  comprobar(tieneAviso(s, 'sin-convergencia'), 'falta el aviso');
  var tope = s.avisos.filter(function (a) { return a.codigo === 'sin-convergencia'; })[0];
  comprobar(tope.mensaje.indexOf('Aumenta el máximo de iteraciones') !== -1, 'aquí sí converge: debe sugerir más iteraciones');
});

prueba('Jacobi', '0 en la diagonal sin permutación posible → error "diagonal-cero"', function () {
  var s = resolverJacobi([[0, 2], [1, 3]], [2, 4]);
  comprobar(tieneError(s) && tieneAviso(s, 'diagonal-cero'), 'debía avisar del 0 en la diagonal');
});

prueba('Jacobi', 'Opciones inválidas (ε ≤ 0, x₀ de otro tamaño, iteraciones 0) → error', function () {
  var A = [[10, 1, 2], [4, 6, -1], [-2, 3, 8]], b = [3, 9, 51];
  comprobar(tieneError(resolverJacobi(A, b, { tolerancia: 0 })), 'ε = 0');
  comprobar(tieneError(resolverJacobi(A, b, { x0: [0, 0] })), 'x₀ corto');
  comprobar(tieneError(resolverJacobi(A, b, { maxIteraciones: 0 })), 'iteraciones = 0');
  comprobar(tieneError(resolverJacobi([[1, 'x'], [2, 3]], [1, 2])), 'letras en A');
});

// ======================= Gauss-Seidel / SOR =======================

prueba('Gauss-Seidel', '[[6,-2,1],[1,0,4],[-2,5,0]] → permuta filas, x=[0.9,2.1,3.4]', function () {
  var s = resolverGaussSeidel([[6, -2, 1], [1, 0, 4], [-2, 5, 0]], [4.6, 14.5, 8.7], PRECISO);
  comprobar(s.resultado.convergio && s.resultado.metodo === 'Gauss-Seidel', 'no convergió');
  vectoresCerca(s.resultado.x, [0.9, 2.1, 3.4], 1e-6, 'x');
});

prueba('Gauss-Seidel', '[[10,1,2],[4,6,-1],[-2,3,8]]·x=[3,9,51] → x=[-1,3,5]', function () {
  var s = resolverGaussSeidel([[10, 1, 2], [4, 6, -1], [-2, 3, 8]], [3, 9, 51], PRECISO);
  vectoresCerca(s.resultado.x, [-1, 3, 5], 1e-6, 'x');
});

prueba('Gauss-Seidel', 'Primera iteración usa los valores nuevos: x⁽¹⁾ = (0.3, 1.3, 5.9625)', function () {
  var s = resolverGaussSeidel([[10, 1, 2], [4, 6, -1], [-2, 3, 8]], [3, 9, 51], PRECISO);
  // x₂ = (9 − 4·0.3)/6 = 1.3 ;  x₃ = (51 + 2·0.3 − 3·1.3)/8 = 5.9625
  vectoresCerca(s.iteraciones[1].x, [0.3, 1.3, 5.9625], undefined, 'x⁽¹⁾');
});

prueba('Gauss-Seidel', '[[2,5,-2],[1,-1,-3],[3,-1,1]]·x=[-6,6,4] → x=[1,-2,-1]', function () {
  var s = resolverGaussSeidel([[2, 5, -2], [1, -1, -3], [3, -1, 1]], [-6, 6, 4], PRECISO);
  vectoresCerca(s.resultado.x, [1, -2, -1], 1e-6, 'x');
});

prueba('Gauss-Seidel', 'Necesita menos iteraciones que Jacobi en el mismo sistema', function () {
  var A = [[10, 1, 2], [4, 6, -1], [-2, 3, 8]], b = [3, 9, 51];
  var gs = resolverGaussSeidel(A, b, PRECISO).resultado.iteracionesRealizadas;
  var j = resolverJacobi(A, b, PRECISO).resultado.iteracionesRealizadas;
  comprobar(gs < j, 'Gauss-Seidel: ' + gs + ', Jacobi: ' + j);
});

prueba('SOR', 'ω=1.25, x₀=(1,1,1): 4x₁+3x₂=24; 3x₁+4x₂−x₃=30; −x₂+4x₃=−24 → (3, 4, −5)', function () {
  var A = [[4, 3, 0], [3, 4, -1], [0, -1, 4]], b = [24, 30, -24];
  // No es dominante estricta (fila 2: 4 = 3+1): avisa, pero calcula y converge.
  var s = resolverGaussSeidel(A, b,
    { omega: 1.25, x0: [1, 1, 1], tolerancia: 1e-10, maxIteraciones: 500 });
  var aviso = s.avisos.filter(function (a) { return a.codigo === 'no-dominante'; })[0];
  comprobar(aviso && aviso.mensaje.indexOf('fila 2: |4| no es mayor que 3 + 1 = 4') !== -1,
    'mensaje: ' + (aviso && aviso.mensaje));
  comprobar(s.resultado.estado === 'convergio', 'estado: ' + s.resultado.estado);
  vectoresCerca(s.resultado.x, [3, 4, -5], 1e-6, 'x');
  // Primera iteración del libro (Burden): (6.3125, 3.5195313, −6.6501465)
  vectoresCerca(s.iteraciones[1].x, [6.3125, 3.5195313, -6.6501465], 1e-6, 'x⁽¹⁾');
});

prueba('SOR', 'ω=1.2: 4x₁+x₂−x₃=12; −x₁+3x₂+x₃=−8; 2x₁+2x₂+5x₃=14 → (4, −2, 2)', function () {
  var s = resolverGaussSeidel([[4, 1, -1], [-1, 3, 1], [2, 2, 5]], [12, -8, 14],
    { omega: 1.2, tolerancia: 1e-10, maxIteraciones: 500 });
  comprobar(s.resultado.convergio, 'no convergió');
  vectoresCerca(s.resultado.x, [4, -2, 2], 1e-6, 'x');
  comprobar(s.resultado.metodo.indexOf('sobrerrelajación') !== -1, 'nombre: ' + s.resultado.metodo);
});

prueba('SOR', 'ω fuera de (0, 2) → error "omega-invalido"', function () {
  var A = [[4, 1, -1], [-1, 3, 1], [2, 2, 5]], b = [12, -8, 14];
  [0, 2, -1, 2.5, NaN].forEach(function (omega) {
    var s = resolverGaussSeidel(A, b, { omega: omega });
    comprobar(tieneError(s) && tieneAviso(s, 'omega-invalido'), 'ω = ' + omega + ' debía fallar');
  });
});

prueba('SOR', '[[1,5],[1,2]] (no dominante) → estado "diverge" y aviso claro', function () {
  var s = resolverGaussSeidel([[1, 5], [1, 2]], [6, 3]);
  comprobar(s.resultado.estado === 'diverge' && tieneAviso(s, 'divergencia'), 'debía divergir');
});

// ======================= Parser de ecuaciones (Newton) =======================

// Atajo: texto → sistema (falla la prueba si el parser devuelve error).
function sistemaDesde(texto) {
  var r = analizarSistemaNoLineal(texto);
  comprobar(!r.error, 'el parser falló: ' + r.error);
  return r.sistema;
}

function errorDelParser(texto) {
  var r = analizarSistemaNoLineal(texto);
  comprobar(typeof r.error === 'string' && r.error.length > 0, 'debía rechazar: ' + texto);
  return r.error;
}

prueba('Parser', 'Detecta variables (x, y) y deriva la Jacobiana simbólica', function () {
  var s = sistemaDesde('x^2 + x*y - 10 = 0\ny + 3*x*y^2 - 57 = 0');
  comprobar(s.variables.length === 2 && s.variables[0] === 'x' && s.variables[1] === 'y',
    'variables: ' + s.variables);
  comprobar(s.jacobiana[0][0].texto === '2 * x + y', '∂F₁/∂x = ' + s.jacobiana[0][0].texto);
  comprobar(s.jacobiana[0][1].texto === 'x', '∂F₁/∂y = ' + s.jacobiana[0][1].texto);
  // En (1.5, 3.5): J = [[2x+y, x], [3y², 1+6xy]] = [[6.5, 1.5], [36.75, 32.5]]
  matricesCerca(s.J([1.5, 3.5]), [[6.5, 1.5], [36.75, 32.5]], 1e-12, 'J(1.5, 3.5)');
  vectoresCerca(s.F([2, 3]), [0, 0], 1e-12, 'F(2, 3)');
});

prueba('Parser', 'Acepta "lado = lado", "sen", coma decimal, · y ²', function () {
  var s = sistemaDesde(['x² + y^2 = 4', '0,5·x - sen(y) = 1']);
  // F₁ = x² + y² − 4 ;  F₂ = 0.5x − sin(y) − 1
  vectoresCerca(s.F([2, 0]), [0, 0], 1e-12, 'F(2, 0)');
});

prueba('Parser', 'Una ecuación sin "=" se entiende como "= 0"', function () {
  var s = sistemaDesde('x + y - 3\nx - y - 1');
  vectoresCerca(s.F([2, 1]), [0, 0], 1e-12, 'F(2, 1)');
});

prueba('Parser', 'Rechaza entradas mal escritas con mensajes claros', function () {
  errorDelParser('');
  errorDelParser('x^2 + y = 3');                                    // solo 1 ecuación
  errorDelParser('x+y=1\nx-y=1\nx*y=1\nx=2');                       // 4 ecuaciones
  errorDelParser('x^2 + = 3\nx - y = 1');                           // mal escrita
  errorDelParser('x = = 3\nx - y = 1');                             // dos "="
  errorDelParser('foo(x) + y = 1\nx - y = 2');                      // f·o·o·x: 4 variables
  errorDelParser('x + y + z = 1\nx - y = 2');                       // 3 variables, 2 ecuaciones
  var pista = errorDelParser('sen x + y = 1\nx - y = 2');           // función sin paréntesis
  comprobar(pista.indexOf('sen(x)') !== -1, 'debía pedir paréntesis: ' + pista);
});

prueba('Parser', 'Escritura de diapositivas: letras pegadas se multiplican', function () {
  function texto(t) { return normalizarTextoEcuacion(t, 1).texto; }
  comprobar(texto('3xy^2') === '3*x*y^2', '3xy^2 → ' + texto('3xy^2'));
  comprobar(texto('x^2y^2') === 'x^2*y^2', 'x^2y^2 → ' + texto('x^2y^2'));
  comprobar(texto('ln(xy)') === 'log(x*y)', 'ln(xy) → ' + texto('ln(xy)'));
  comprobar(texto('x sen(x)') === 'x*sin(x)', 'x sen(x) → ' + texto('x sen(x)'));
  comprobar(texto('xsen(x)') === 'x*sin(x)', 'xsen(x) → ' + texto('xsen(x)'));
  comprobar(texto('2(x+1)(y-1)') === '2*(x+1)*(y-1)', '2(x+1)(y-1) → ' + texto('2(x+1)(y-1)'));
  comprobar(texto('x1 + 2x2') === 'x1+2*x2', 'x1 + 2x2 → ' + texto('x1 + 2x2'));
  comprobar(texto('2e^x - 1e-3') === '2*e^x-1e-3', '2e^x - 1e-3 → ' + texto('2e^x - 1e-3'));
  comprobar(texto('pi x + tg(y)') === 'pi*x+tan(y)', 'pi x + tg(y) → ' + texto('pi x + tg(y)'));
});

prueba('Parser', 'ln(xy) + x^2y^2 = 8 equivale a log(x*y) + x^2*y^2 − 8', function () {
  var s = sistemaDesde('ln(xy) + x^2y^2 = 8\nx - y = 1');
  comprobar(s.variables.join(',') === 'x,y', 'variables: ' + s.variables);
  [[1.3, 2.1], [2, 0.5], [0.7, 3]].forEach(function (p) {
    var esperado = Math.log(p[0] * p[1]) + p[0] * p[0] * p[1] * p[1] - 8;
    numerosCerca(s.F(p)[0], esperado, 1e-12, 'F₁(' + p + ')');
  });
});

// ======================= Newton-Raphson =======================

prueba('Newton', 'x²+xy−10=0; y+3xy²−57=0, x₀=(1.5,3.5) → x₁=(2.036, 2.8439), x₂≈(1.999, 3.0022), → (2, 3)', function () {
  var s = resolverNewton(sistemaDesde('x^2 + x*y - 10 = 0\ny + 3*x*y^2 - 57 = 0'),
    { x0: [1.5, 3.5], tolerancia: 1e-10 });
  vectoresCerca(s.iteraciones[1].x, [2.036, 2.8439], 1e-4, 'x⁽¹⁾');
  vectoresCerca(s.iteraciones[2].x, [1.999, 3.0022], 1e-3, 'x⁽²⁾');
  comprobar(s.resultado.estado === 'convergio', 'estado: ' + s.resultado.estado);
  vectoresCerca(s.resultado.x, [2, 3], 1e-9, 'x');
  comprobar(s.resultado.residuo < 1e-9, 'F(x) no es ≈ 0: ' + s.resultado.residuo);
});

prueba('Newton', 'Paso 1 (2×2): det J = 156.125 y J⁻¹ = 1/(ad−bc)·[[d,−b],[−c,a]]', function () {
  var s = resolverNewton(sistemaDesde('x^2 + x*y - 10 = 0\ny + 3*x*y^2 - 57 = 0'), { x0: [1.5, 3.5] });
  var paso = s.pasos.filter(function (p) { return p.tipo === 'iteracion'; })[0];
  numerosCerca(paso.detalle.det, 156.125, 1e-9, 'det J');
  var det = 156.125;
  matricesCerca(paso.detalle.inversa, [[32.5 / det, -1.5 / det], [-36.75 / det, 6.5 / det]], 1e-12, 'J⁻¹');
  // F(1.5, 3.5) = (2.25 + 5.25 − 10, 3.5 + 3·1.5·12.25 − 57) = (−2.5, 1.625)
  vectoresCerca(paso.detalle.F, [-2.5, 1.625], 1e-12, 'F(x⁰)');
});

prueba('Newton', 'x²+y²=4; eˣ−y=1, x₀=(1,1) → ≈ (1.00417, 1.72964)', function () {
  var s = resolverNewton(sistemaDesde('x^2 + y^2 = 4\ne^x - y = 1'), { x0: [1, 1], tolerancia: 1e-10 });
  comprobar(s.resultado.estado === 'convergio', 'estado: ' + s.resultado.estado);
  vectoresCerca(s.resultado.x, [1.00417, 1.72964], 1e-5, 'x');
});

prueba('Newton', 'x²+y³=5; x·sen(x)−y·cos(x)−1=0, x₀=(1,1) → ≈ (1.35170, 1.46944)', function () {
  var s = resolverNewton(sistemaDesde('x^2 + y^3 = 5\nx*sen(x) - y*cos(x) - 1 = 0'),
    { x0: [1, 1], tolerancia: 1e-10 });
  comprobar(s.resultado.estado === 'convergio', 'estado: ' + s.resultado.estado);
  vectoresCerca(s.resultado.x, [1.35170, 1.46944], 1e-5, 'x');
});

prueba('Newton', 'Como en las diapositivas: x sen(x) − y cos(x) − 1 = 0 (con x²+y³=5) → ≈ (1.35170, 1.46944)', function () {
  var s = resolverNewton(sistemaDesde('x^2 + y^3 = 5\nx sen(x) − y cos(x) − 1 = 0'),
    { x0: [1, 1], tolerancia: 1e-10 });
  comprobar(s.resultado.estado === 'convergio', 'estado: ' + s.resultado.estado);
  vectoresCerca(s.resultado.x, [1.35170, 1.46944], 1e-5, 'x');
});

prueba('Newton', 'Como en las diapositivas: x² + xy − 10 = 0; y + 3xy² − 57 = 0 → (2, 3)', function () {
  var s = resolverNewton(sistemaDesde('x² + xy − 10 = 0\ny + 3xy² − 57 = 0'),
    { x0: [1.5, 3.5], tolerancia: 1e-10 });
  vectoresCerca(s.resultado.x, [2, 3], 1e-9, 'x');
});

prueba('Newton', 'ln(xy) + x^2y^2 = 8; x − y = 1, x₀=(2,1) → converge con F(x) ≈ 0', function () {
  var s = resolverNewton(sistemaDesde('ln(xy) + x^2y^2 = 8\nx - y = 1'), { x0: [2, 1], tolerancia: 1e-12 });
  comprobar(s.resultado.estado === 'convergio', 'estado: ' + s.resultado.estado);
  comprobar(s.resultado.residuo < 1e-9, 'F(x) no es ≈ 0: ' + s.resultado.residuo);
  var x = s.resultado.x[0], y = s.resultado.x[1];
  numerosCerca(Math.log(x * y) + x * x * y * y, 8, 1e-9, 'ln(xy) + (xy)²');
  numerosCerca(x - y, 1, 1e-9, 'x − y');
});

prueba('Newton', 'Sistema 3×3 (resuelve J·Δ = F con L·U) → (1, 2, 3)', function () {
  // x + y + z = 6 ; x² + y² + z² = 14 ; x·y·z = 6  → una solución es (1, 2, 3)
  var s = resolverNewton(sistemaDesde('x + y + z = 6\nx^2 + y^2 + z^2 = 14\nx*y*z = 6'),
    { x0: [0.8, 2.3, 3.1], tolerancia: 1e-12 });
  comprobar(s.resultado.estado === 'convergio', 'estado: ' + s.resultado.estado);
  vectoresCerca(s.resultado.x, [1, 2, 3], 1e-9, 'x');
  var paso = s.pasos.filter(function (p) { return p.tipo === 'iteracion'; })[0];
  comprobar(paso.detalle.inversa === null && Array.isArray(paso.detalle.delta), 'en 3×3 no se usa la inversa');
});

prueba('Newton', 'Jacobiano singular en x₀=(0,0) → estado "jacobiano-singular" y aviso', function () {
  // J = [[2x, 2y], [eˣ, −1]] en (0,0) = [[0, 0], [1, −1]] → det = 0
  var s = resolverNewton(sistemaDesde('x^2 + y^2 = 4\ne^x - y = 1'), { x0: [0, 0] });
  comprobar(s.resultado.estado === 'jacobiano-singular', 'estado: ' + s.resultado.estado);
  comprobar(tieneAviso(s, 'jacobiano-singular'), 'falta el aviso');
  comprobar(!s.resultado.convergio, 'no debía marcar convergencia');
});

prueba('Newton', 'Raíz de negativo (sqrt(x) con x<0) → estado "error-evaluacion"', function () {
  var s = resolverNewton(sistemaDesde('sqrt(x) + y = 3\nx - y = 1'), { x0: [-4, 0] });
  comprobar(s.resultado.estado === 'error-evaluacion', 'estado: ' + s.resultado.estado);
  comprobar(tieneAviso(s, 'error-evaluacion'), 'falta el aviso');
});

prueba('Newton', 'Sin solución real (x²+y²+1=0) → no converge y lo dice', function () {
  var s = resolverNewton(sistemaDesde('x^2 + y^2 + 1 = 0\nx - y = 0'), { x0: [1, 0.5] });
  comprobar(!s.resultado.convergio, 'no debía converger');
  comprobar(s.avisos.some(function (a) { return a.tipo === 'advertencia'; }), 'falta la advertencia');
});

prueba('Newton', 'x₀ obligatorio, de tamaño correcto; sistema vacío → error amable', function () {
  var sis = sistemaDesde('x^2 + y^2 = 4\ne^x - y = 1');
  var sinX0 = resolverNewton(sis, {});
  comprobar(tieneError(sinX0) && tieneAviso(sinX0, 'falta-x0'), 'sin x₀ debía fallar');
  comprobar(tieneAviso(resolverNewton(sis), 'falta-x0'), 'sin opciones debía fallar');
  comprobar(tieneError(resolverNewton(sis, { x0: [1] })), 'x₀ corto');
  comprobar(tieneError(resolverNewton(null, {})), 'sin sistema');
});

// ======================= Parser de sistemas lineales =======================

function linealDesde(texto) {
  var r = analizarSistemaLineal(texto);
  comprobar(!r.error, 'el parser falló: ' + r.error);
  return r.sistema;
}

prueba('Parser lineal', '2x - 3y + z = 3 … → A y b de las diapositivas', function () {
  var s = linealDesde('2x - 3y + z = 3\n-4x + 9y + 2z = 4\n6x - 12y - 2z = -2');
  comprobar(s.variables.join(',') === 'x,y,z', 'variables: ' + s.variables);
  matricesCerca(s.A, [[2, -3, 1], [-4, 9, 2], [6, -12, -2]], 1e-12, 'A');
  vectoresCerca(s.b, [3, 4, -2], 1e-12, 'b');
});

prueba('Parser lineal', 'Variables faltantes, términos a ambos lados, coma decimal y x₁…', function () {
  var s = linealDesde('x + y = 3\n2y = x - 0,5');               // 2y − x + 0.5 = 0
  matricesCerca(s.A, [[1, 1], [-1, 2]], 1e-12, 'A');
  vectoresCerca(s.b, [3, -0.5], 1e-12, 'b');
  var s4 = linealDesde('4x1 + x2 = 1\nx1 + 4x2 + x3 = 2\nx2 + 4x3 + x4 = 3\nx3 + 4x4 = 4');
  comprobar(s4.variables.join(',') === 'x1,x2,x3,x4', 'variables: ' + s4.variables);
  vectoresCerca(s4.A[1], [1, 4, 1, 0], 1e-12, 'fila 2');
});

prueba('Parser lineal', 'Muebles con m, s, e: "e" es incógnita y se respeta el orden → (30, −15, 45)', function () {
  var s = linealDesde('5m + 2s + 4e = 300\n3m + 2s + 4e = 240\n2m + s + 3e = 180');
  comprobar(s.variables.join(',') === 'm,s,e', 'variables: ' + s.variables);
  vectoresCerca(resolverLU(s.A, s.b).resultado.x, [30, -15, 45], 1e-9, 'x');
});

prueba('Parser lineal', 'Electrónica con t, r, c → ≈ (99.80, 37.21, 87.16)', function () {
  var s = linealDesde('8t + 2r + c = 960\n2t + 6r + c = 510\nt + 2r + 5c = 610');
  comprobar(s.variables.join(',') === 't,r,c', 'variables: ' + s.variables);
  vectoresCerca(resolverLU(s.A, s.b).resultado.x, [99.80, 37.21, 87.16], 0.005, 'x');
});

prueba('Parser lineal', 'Rechaza sistemas no lineales, no cuadrados o mal escritos', function () {
  comprobar(analizarSistemaLineal('xy + y = 3\nx - y = 1').error, 'xy no es lineal');
  comprobar(analizarSistemaLineal('x^2 + y = 3\nx - y = 1').error, 'x² no es lineal');
  comprobar(analizarSistemaLineal('sen(x) + y = 3\nx - y = 1').error, 'sen no es lineal');
  comprobar(analizarSistemaLineal('x + y + z = 3\nx - y = 1').error, '3 incógnitas, 2 ecuaciones');
  comprobar(analizarSistemaLineal('x + y = 3').error, 'una sola ecuación');
  comprobar(analizarSistemaLineal('x + = 3\nx - y = 1').error, 'mal escrita');
});

prueba('Parser lineal', 'Cuadrícula → texto → cuadrícula conserva los datos', function () {
  var A = [[5, 2, 4], [3, 2, 4], [2, 1, 3]], b = [300, 240, 180];
  var texto = sistemaLinealATexto(A, b);
  comprobar(texto.split('\n')[0] === '5x + 2y + 4z = 300', 'texto: ' + texto.split('\n')[0]);
  var s = linealDesde(texto);
  matricesCerca(s.A, A, 1e-12, 'A');
  vectoresCerca(s.b, b, 1e-12, 'b');
  var conCeros = sistemaLinealATexto([[1, 0], [-1, -2.5]], [0, -1]);
  comprobar(conCeros === 'x = 0\n-x - 2.5y = -1', 'texto: ' + conCeros);
});

// ======================= Números =======================

prueba('Números', 'leerNumero acepta coma, punto, signo, científica y fracciones', function () {
  numerosCerca(leerNumero('1,5'), 1.5, 0, '1,5');
  numerosCerca(leerNumero(' -2.25 '), -2.25, 0, '-2.25');
  numerosCerca(leerNumero('1e-6'), 1e-6, 0, '1e-6');
  numerosCerca(leerNumero('1/3'), 1 / 3, 1e-15, '1/3');
  numerosCerca(leerNumero('−4'), -4, 0, 'menos tipográfico');
  comprobar(isNaN(leerNumero('')) && isNaN(leerNumero('abc')) && isNaN(leerNumero('1/0')) &&
    isNaN(leerNumero('1,2,3')), 'debía rechazar vacío, letras, 1/0 y 1,2,3');
});

prueba('Números', 'formatearNumero respeta los decimales y no muestra "-0"', function () {
  comprobar(formatearNumero(99.80392, 2) === '99.80', formatearNumero(99.80392, 2));
  comprobar(formatearNumero(2, 4) === '2.0000', formatearNumero(2, 4));
  comprobar(formatearNumero(-0.00001, 4) === '0.0000', formatearNumero(-0.00001, 4));
  comprobar(formatearNumero(NaN) === '—', 'NaN');
  comprobar(formatearNumero(-15, 4) === '−15.0000', 'signo menos tipográfico: ' + formatearNumero(-15, 4));
  comprobar(numeroCorto(-15, 4) === '−15' && numeroCorto(0.30000001, 4) === '0.3' && numeroCorto(-0.00001, 4) === '0', 'numeroCorto');
  comprobar(formatearCientifico(1e-6) === '1 × 10^-6', formatearCientifico(1e-6));
  comprobar(formatearCientifico(1.234e-7) === '1.23 × 10^-7', formatearCientifico(1.234e-7));
});

// ======================= Gráficas: curvas implícitas =======================

prueba('Gráficas', 'Marching squares: los trozos de x² + y² = 4 caen sobre la circunferencia de radio 2', function () {
  var segmentos = segmentosCurvaImplicita(function (x, y) { return x * x + y * y - 4; },
    { xmin: -3, xmax: 3, ymin: -3, ymax: 3 }, 60);
  comprobar(segmentos.length > 50, 'muy pocos segmentos: ' + segmentos.length);
  segmentos.forEach(function (s) {
    s.forEach(function (p) {
      var r = Math.sqrt(p[0] * p[0] + p[1] * p[1]);
      comprobar(Math.abs(r - 2) < 0.02, 'punto fuera de la curva: (' + p + '), r = ' + r);
    });
  });
});

prueba('Gráficas', 'Marching squares: en una recta la interpolación es exacta (4x + y = 11)', function () {
  var segmentos = segmentosCurvaImplicita(function (x, y) { return 4 * x + y - 11; },
    { xmin: 0, xmax: 4, ymin: 0, ymax: 4 }, 40);
  comprobar(segmentos.length > 0, 'no hay segmentos');
  segmentos.forEach(function (s) {
    s.forEach(function (p) { numerosCerca(4 * p[0] + p[1], 11, 1e-9, '4x + y'); });
  });
});

// ======================= Copiar procedimiento =======================

prueba('Copiar', 'El texto de L·U (robótica) trae las operaciones y las sustituciones con números', function () {
  var A = [[1, 1, 1], [9, 14, 38], [15, 200, 50]], b = [25, 410, 2030];
  var contexto = { metodo: 'lu', sistema: { A: A, b: b, variables: ['x', 'y', 'z'] }, salida: resolverLU(A, b), decimales: 4 };
  var texto = textoDePasos(pasosDelProcedimiento(contexto, 4));
  comprobar(texto.indexOf('f2 ← f2 + (−9)·f1') !== -1, 'falta la operación f2: ' + texto.slice(0, 200));
  comprobar(texto.indexOf('x = (25 − 1·8 − 1·5) / 1 = 12') !== -1, 'falta la sustitución de x');
  comprobar(texto.indexOf('Por qué:') !== -1, 'faltan las notas');
});

prueba('Copiar', 'En los iterativos, cada iteración es un paso (Jacobi: 3 previos + una por iteración)', function () {
  var A = [[10, 1, 2], [4, 6, -1], [-2, 3, 8]], b = [3, 9, 51];
  var salida = resolverJacobi(A, b, { tolerancia: 1e-6 });
  var contexto = { metodo: 'jacobi', sistema: { A: A, b: b, variables: ['x', 'y', 'z'] }, salida: salida, decimales: 4 };
  var planos = aplanarPasos(pasosDelProcedimiento(contexto, 4));
  // dominancia + tabla + una por iteración
  comprobar(planos.length === 2 + salida.resultado.iteracionesRealizadas, 'pasos: ' + planos.length);
  comprobar(planos[2].texto().indexOf('x(1) = (3 − 1·0 − 2·0) / 10 = 0.3') !== -1, 'iteración 1: ' + planos[2].texto());
});

// ======================= Interfaz: lógica sin pantalla =======================

prueba('Interfaz', 'La cuadrícula conserva los nombres del texto (muebles: m, s, e)', function () {
  var problema = problemaVacio();
  problema.texto = '5m + 2s + 4e = 300\n3m + 2s + 4e = 240\n2m + s + 3e = 180';
  comprobar(textoACuadricula(problema), 'el texto debía pasar a la cuadrícula');
  var lectura = leerCuadricula(problema);
  comprobar(lectura.sistema.variables.join(',') === 'm,s,e', 'variables: ' + lectura.sistema.variables);
  // Al pasar de vuelta a texto, siguen siendo m, s, e
  comprobar(cuadriculaATexto(problema) && problema.texto.indexOf('5m + 2s + 4e = 300') === 0, 'texto: ' + problema.texto);
  // Si cambia el tamaño, ya no aplican y se usan los de siempre
  problema.n = 2;
  comprobar(nombresDeLaCuadricula(problema).join(',') === 'x,y', 'tamaño 2: ' + nombresDeLaCuadricula(problema));
});

prueba('Interfaz', 'Muebles con "no negativas": advertencia, no verde, y "matemáticamente exacta"', function () {
  var A = [[5, 2, 4], [3, 2, 4], [2, 1, 3]], b = [300, 240, 180];
  var r = resolverLU(A, b).resultado;
  var negativo = avisoNegativos(['m', 's', 'e'], r.x, 4);
  comprobar(negativo && negativo.mensaje.indexOf('s = −15)') !== -1, 'aviso: ' + (negativo && negativo.mensaje));
  var estadoR = describirEstado('lu', r, true);
  comprobar(estadoR.clase === 'estado-advertencia', 'clase: ' + estadoR.clase);
  comprobar(estadoR.texto.indexOf('matemáticamente exacta') !== -1 && estadoR.texto.indexOf('no válida') !== -1, 'texto: ' + estadoR.texto);
  comprobar(describirEstado('lu', r, false).clase === 'estado-directo', 'sin la casilla debía ser verde');
});

prueba('Interfaz', 'No convergió / diverge se marcan "sin solución"; convergió no', function () {
  var noDominante = [[1, 3], [1, 2]];
  var tope = resolverJacobi(noDominante, [4, 3]).resultado;
  var diverge = resolverJacobi([[1, 5], [1, 2]], [6, 3]).resultado;
  var bien = resolverJacobi([[10, 1, 2], [4, 6, -1], [-2, 3, 8]], [3, 9, 51]).resultado;
  comprobar(describirEstado('jacobi', tope, false).sinSolucion === true, 'tope');
  comprobar(describirEstado('jacobi', diverge, false).sinSolucion === true, 'diverge');
  comprobar(!describirEstado('jacobi', bien, false).sinSolucion, 'convergió no debía marcarse');
  comprobar(describirEstado('jacobi', tope, false).etiqueta.indexOf('no es la solución') !== -1, 'etiqueta de la última aproximación');
});

// ======================= P2: formato y gráficas =======================

prueba('Gráficas', 'Escala 1:1: en un área de 400×300 px, 1 unidad mide lo mismo en x y en y', function () {
  var r = rangoUnoAUno({ xmin: -3, xmax: 3, ymin: -3, ymax: 3 }, 400, 300);
  numerosCerca((r.xmax - r.xmin) / 400, (r.ymax - r.ymin) / 300, 1e-12, 'unidades por píxel');
  comprobar(r.xmin <= -3 && r.xmax >= 3 && r.ymin <= -3 && r.ymax >= 3, 'debía contener el rango original');
  numerosCerca((r.xmin + r.xmax) / 2, 0, 1e-12, 'centro x');
});

prueba('Gráficas', 'Textos del lienzo: ε = 1 × 10⁻⁶ y "x² + x·y − 10 = 0"', function () {
  comprobar(cientificoUnicode(1e-6) === '1 × 10⁻⁶', cientificoUnicode(1e-6));
  comprobar(ecuacionBonita('x^2 + x*y - 10 = 0') === 'x² + x·y − 10 = 0', ecuacionBonita('x^2 + x*y - 10 = 0'));
});

prueba('Interfaz', 'tieneDatosPropios distingue un formulario vacío de uno con datos', function () {
  var p = problemaVacio();
  comprobar(!tieneDatosPropios(p), 'vacío');
  p.texto = 'x + y = 2';
  comprobar(tieneDatosPropios(p), 'con texto');
  p = problemaVacio(); p.modo = 'cuadricula'; p.celdasB[1] = '4';
  comprobar(tieneDatosPropios(p), 'con una casilla');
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
