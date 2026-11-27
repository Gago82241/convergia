// gaussSeidel.js — Gauss-Seidel y SOR (sobrerrelajación sucesiva).
//
// Fórmula (diapositivas):
//   xᵢ^(k) = (1−ω)·xᵢ^(k−1) + (ω/aᵢᵢ)·[ bᵢ − Σ_{j<i} aᵢⱼ·xⱼ^(k) − Σ_{j>i} aᵢⱼ·xⱼ^(k−1) ]
//
//   0 < ω < 1  → subrelajación
//   ω = 1      → Gauss-Seidel (el primer término desaparece)
//   1 < ω < 2  → sobrerrelajación
//
// Diferencia con Jacobi: apenas se calcula un xⱼ nuevo, se usa de inmediato
// en las siguientes ecuaciones de la MISMA iteración (Σ_{j<i} usa x^(k)).

// Nombre del método según ω, para mostrarlo en el resultado.
function nombreSegunOmega(omega) {
  if (omega === 1) { return 'Gauss-Seidel'; }
  if (omega < 1) { return 'SOR (subrelajación, ω = ' + omega + ')'; }
  return 'SOR (sobrerrelajación, ω = ' + omega + ')';
}

// Una iteración de Gauss-Seidel/SOR: recibe X^(k−1) y devuelve X^(k).
function iteracionGaussSeidel(A, b, xAnterior, omega) {
  var n = A.length;
  var xNuevo = xAnterior.slice();  // se va sobrescribiendo de arriba hacia abajo
  var detalle = [];

  for (var i = 0; i < n; i++) {
    var suma = 0;
    var terminos = [];
    for (var j = 0; j < n; j++) {
      if (j === i) { continue; }
      // Para j < i, xNuevo[j] ya es el valor NUEVO de esta iteración;
      // para j > i, todavía es el ANTERIOR.
      suma += A[i][j] * xNuevo[j];
      terminos.push({ j: j, coeficiente: A[i][j], valor: xNuevo[j], actualizado: j < i });
    }
    var valorGaussSeidel = (b[i] - suma) / A[i][i];
    // Relajación: mezcla el valor anterior con el de Gauss-Seidel.
    xNuevo[i] = (1 - omega) * xAnterior[i] + omega * valorGaussSeidel;

    detalle.push({
      i: i, b: b[i], terminos: terminos, diagonal: A[i][i],
      omega: omega, anterior: xAnterior[i],
      valorGaussSeidel: valorGaussSeidel, valor: xNuevo[i]
    });
  }

  return { x: xNuevo, detalle: detalle };
}

// Método completo.
// opciones: las mismas de Jacobi + omega (por defecto 1 = Gauss-Seidel).
function resolverGaussSeidel(A, b, opciones) {
  var omega = opciones && opciones.omega !== undefined ? opciones.omega : 1;
  if (!esNumeroValido(omega) || omega <= 0 || omega >= 2) {
    return salidaError('El factor de relajación ω debe cumplir 0 < ω < 2 (con ω = 1 es Gauss-Seidel).',
      [], 'omega-invalido');
  }

  var preparado = prepararSistemaIterativo(A, b, opciones);
  if (preparado.error) { return preparado.error; }

  var sistema = preparado.sistema;
  if (omega !== 1) {
    // La diagonal dominante garantiza Gauss-Seidel (ω = 1), no cualquier ω.
    sistema.avisos.push({
      tipo: 'info',
      mensaje: 'Con ω ≠ 1 la diagonal dominante no garantiza la convergencia: depende del valor de ω.'
    });
  }

  var salida = iterarHastaConverger(sistema, function (xAnterior) {
    return iteracionGaussSeidel(sistema.A, sistema.b, xAnterior, omega);
  });
  salida.resultado.metodo = nombreSegunOmega(omega);
  salida.resultado.omega = omega;
  return salida;
}
