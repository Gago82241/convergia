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
