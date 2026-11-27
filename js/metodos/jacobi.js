// jacobi.js — Método de Jacobi.
//
// Forma matricial (diapositivas): D·X^(k+1) = (D − A)·X^(k) + B
// Por componentes:  xᵢ^(k+1) = (bᵢ − Σ_{j≠i} aᵢⱼ·xⱼ^(k)) / aᵢᵢ
//
// Clave de Jacobi: TODA la iteración nueva se calcula con los valores
// de la iteración ANTERIOR (no usa los valores recién calculados).
//
// La revisión de diagonal dominante, la permutación de filas, el criterio
// de parada y la detección de divergencia están en utilidades.js porque
// Gauss-Seidel/SOR usa exactamente lo mismo.

// Una iteración de Jacobi: recibe X^(k) y devuelve X^(k+1) y el detalle
// de cada fórmula con los números sustituidos (para el paso a paso).
function iteracionJacobi(A, b, xAnterior) {
  var n = A.length;
  var xNuevo = [];
  var detalle = [];

  for (var i = 0; i < n; i++) {
    var suma = 0;
    var terminos = [];
    for (var j = 0; j < n; j++) {
      if (j === i) { continue; }
      suma += A[i][j] * xAnterior[j];   // siempre el valor ANTERIOR
      terminos.push({ j: j, coeficiente: A[i][j], valor: xAnterior[j], actualizado: false });
    }
    xNuevo.push((b[i] - suma) / A[i][i]);
    detalle.push({ i: i, b: b[i], terminos: terminos, diagonal: A[i][i], valor: xNuevo[i] });
  }

  return { x: xNuevo, detalle: detalle };
}

// Método completo.
// opciones: { tolerancia, maxIteraciones, criterio: 'absoluto'|'relativo',
//             x0, permitirPermutar }
function resolverJacobi(A, b, opciones) {
  var preparado = prepararSistemaIterativo(A, b, opciones);
  if (preparado.error) { return preparado.error; }

  var sistema = preparado.sistema;
  var salida = iterarHastaConverger(sistema, function (xAnterior) {
    return iteracionJacobi(sistema.A, sistema.b, xAnterior);
  });
  salida.resultado.metodo = 'Jacobi';
  return salida;
}
