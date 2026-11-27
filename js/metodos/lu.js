// lu.js — Factorización L·U (Doolittle: L tiene unos en la diagonal).
//
// Idea (como en clase):
//   1. Eliminación hacia abajo con operaciones  f_q ← f_q + λ·f_p  (q > p).
//      La matriz que queda es U (triangular superior).
//      En L se guarda el multiplicador con signo contrario: L[q][p] = −λ.
//   2. L·y = b  →  sustitución hacia adelante.
//   3. U·x = y  →  sustitución hacia atrás.
//   4. Comprobación: A·x debe dar b.
//
// Si un pivote es 0 se intercambian filas (pivoteo parcial): P·A = L·U.
//
// Regla de oro: estas funciones NO tocan la pantalla. Devuelven
// { resultado, pasos, iteraciones, avisos } y la interfaz dibuja eso.

// Busca, debajo de la fila p, la fila con el mayor |a_qp| para usarla
// como pivote. Devuelve -1 si todas son cero (matriz singular).
function buscarFilaPivote(U, p) {
  var mejorFila = -1;
  var mejorValor = 0;
  for (var q = p + 1; q < U.length; q++) {
    if (!esCasiCero(U[q][p]) && Math.abs(U[q][p]) > mejorValor) {
      mejorValor = Math.abs(U[q][p]);
      mejorFila = q;
    }
  }
  return mejorFila;
}

// Intercambia dos filas de una matriz (en el mismo arreglo).
function intercambiarFilas(matriz, i, j) {
  var temporal = matriz[i];
  matriz[i] = matriz[j];
  matriz[j] = temporal;
}

// Paso 1: factoriza A en L y U. Sirve sola (sin b) para el caso de
// "solo factorizar" y la usa resolverLU.
function factorizarLU(A) {
  var error = validarSistemaLineal(A);
  if (error) { return salidaError(error); }

  var n = A.length;
  var U = copiarMatriz(A);          // U empieza siendo A y se va triangulando
  var L = matrizIdentidad(n);       // L empieza como identidad
  var P = matrizIdentidad(n);       // P registra los intercambios de filas
  var intercambios = 0;
  var pasos = [];
  var avisos = [];

  pasos.push({
    tipo: 'inicio',
    titulo: 'Matriz original A',
    matriz: copiarMatriz(U)
  });

  for (var p = 0; p < n - 1; p++) {
    // Si el pivote es 0 no se puede dividir: hay que intercambiar filas.
    if (esCasiCero(U[p][p])) {
      var q0 = buscarFilaPivote(U, p);
      if (q0 === -1) {
        return salidaError('La matriz es singular: en la columna ' + (p + 1) +
          ' no hay ningún pivote distinto de cero. El sistema no tiene solución única.', pasos);
      }
      intercambiarFilas(U, p, q0);
      intercambiarFilas(P, p, q0);
      // En L solo se intercambian los multiplicadores ya calculados
      // (las columnas a la izquierda de p), no la diagonal de unos.
      for (var k = 0; k < p; k++) {
        var t = L[p][k]; L[p][k] = L[q0][k]; L[q0][k] = t;
      }
      intercambios++;
      avisos.push({
        tipo: 'info',
        mensaje: 'El pivote de la fila ' + (p + 1) + ' era 0, así que se intercambiaron las filas ' +
          (p + 1) + ' y ' + (q0 + 1) + ' (pivoteo parcial: P·A = L·U).'
      });
      pasos.push({
        tipo: 'intercambio',
        titulo: 'Intercambio f' + (p + 1) + ' ↔ f' + (q0 + 1),
        filaA: p,
        filaB: q0,
        matriz: copiarMatriz(U)
      });
    }

    var pivote = U[p][p];

    // Hacemos cero cada elemento debajo del pivote.
    for (var q = p + 1; q < n; q++) {
      if (esCasiCero(U[q][p])) { continue; }  // ya es cero: no hace falta operar

      // λ elegido para que U[q][p] + λ·pivote = 0
      var lambda = -U[q][p] / pivote;
      for (var j = p; j < n; j++) {
        U[q][j] = U[q][j] + lambda * U[p][j];
      }
      U[q][p] = 0;          // evita residuos tipo 1e-17 donde debe haber 0
      L[q][p] = -lambda;    // en L va el multiplicador con signo contrario

      pasos.push({
        tipo: 'operacion',
        titulo: 'f' + (q + 1) + ' ← f' + (q + 1) + ' + (λ)·f' + (p + 1),
        filaDestino: q,
        filaPivote: p,
        pivote: pivote,
        lambda: lambda,
        matriz: copiarMatriz(U)
      });
    }
  }

  // El último pivote también debe ser distinto de 0, si no U no tiene inversa.
  if (esCasiCero(U[n - 1][n - 1])) {
    return salidaError('La matriz es singular: el último pivote de U es 0. ' +
      'El sistema no tiene solución única (determinante = 0).', pasos);
  }

  // det(A) = (−1)^s · (producto de la diagonal de U), con s = número de
  // intercambios de filas. Viene de |P|·|A| = |L|·|U|, con |L| = 1
  // (diagonal de unos) y |P| = (−1)^s (cada intercambio cambia el signo).
  var productoDiagonal = 1;
  for (var i = 0; i < n; i++) { productoDiagonal *= U[i][i]; }
  var determinante = Math.pow(-1, intercambios) * productoDiagonal;

  pasos.push({ tipo: 'factores', titulo: 'Matrices L y U', L: copiarMatriz(L), U: copiarMatriz(U) });

  return {
    resultado: { L: L, U: U, P: P, intercambios: intercambios, determinante: determinante },
    pasos: pasos,
    iteraciones: [],
    avisos: avisos
  };
}

// L·y = b, de arriba hacia abajo: yᵢ = bᵢ − Σ_{j<i} Lᵢⱼ·yⱼ
// (no se divide porque Lᵢᵢ = 1).
function sustitucionAdelante(L, b) {
  var y = [];
  var pasos = [];
  for (var i = 0; i < L.length; i++) {
    var suma = 0;
    var terminos = [];
    for (var j = 0; j < i; j++) {
      suma += L[i][j] * y[j];
      terminos.push({ coeficiente: L[i][j], valor: y[j] });
    }
    y.push(b[i] - suma);
    pasos.push({
      tipo: 'adelante',
      titulo: 'y' + (i + 1),
      indice: i,
      b: b[i],
      terminos: terminos,
      valor: y[i]
    });
  }
  return { y: y, pasos: pasos };
}

// U·x = y, de abajo hacia arriba: xᵢ = (yᵢ − Σ_{j>i} Uᵢⱼ·xⱼ) / Uᵢᵢ
function sustitucionAtras(U, y) {
  var n = U.length;
  var x = new Array(n);
  var pasos = [];
  for (var i = n - 1; i >= 0; i--) {
    var suma = 0;
    var terminos = [];
    for (var j = i + 1; j < n; j++) {
      suma += U[i][j] * x[j];
      terminos.push({ coeficiente: U[i][j], valor: x[j] });
    }
    x[i] = (y[i] - suma) / U[i][i];
    pasos.push({
      tipo: 'atras',
      titulo: 'x' + (i + 1),
      indice: i,
      y: y[i],
      terminos: terminos,
      divisor: U[i][i],
      valor: x[i]
    });
  }
  return { x: x, pasos: pasos };
}

// Método completo: factoriza, resuelve L·y = P·b, luego U·x = y, y comprueba.
function resolverLU(A, b) {
  var error = validarSistemaLineal(A, b);
  if (error) { return salidaError(error); }

  var factorizacion = factorizarLU(A);
  if (!factorizacion.resultado) { return factorizacion; }

  var L = factorizacion.resultado.L;
  var U = factorizacion.resultado.U;
  var P = factorizacion.resultado.P;

  // Si hubo intercambios de filas, b se reordena igual: L·y = P·b.
  var bPermutado = multiplicarMatrizVector(P, b);

  var adelante = sustitucionAdelante(L, bPermutado);
  var atras = sustitucionAtras(U, adelante.y);
  var x = atras.x;

  // Comprobación con la matriz ORIGINAL: A·x debe dar b.
  var Ax = multiplicarMatrizVector(A, x);
  var diferencias = Ax.map(function (valor, i) { return valor - b[i]; });
  var residuo = normaInfinito(diferencias);

  var pasos = factorizacion.pasos
    .concat(adelante.pasos)
    .concat(atras.pasos)
    .concat([{ tipo: 'comprobacion', titulo: 'Comprobación A·x = b', Ax: Ax, b: b.slice(), residuo: residuo }]);

  return {
    resultado: {
      x: x,
      y: adelante.y,
      L: L,
      U: U,
      P: P,
      intercambios: factorizacion.resultado.intercambios,
      determinante: factorizacion.resultado.determinante,
      Ax: Ax,
      residuo: residuo
    },
    pasos: pasos,
    iteraciones: [],
    avisos: factorizacion.avisos
  };
}
