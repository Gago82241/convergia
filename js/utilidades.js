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
// (opcional) le permite a la interfaz reaccionar, p. ej. ofrecer "forzar".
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
