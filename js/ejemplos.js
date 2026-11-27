// ejemplos.js — Ejemplos de clase (diapositivas y problemas de contexto del CLAUDE.md).
// Son solo datos: el formulario los copia en sus campos al elegirlos.
//
//   metodos:      en qué métodos aparece el ejemplo en el selector
//   texto:        las ecuaciones tal como se escriben en clase
//   parametros:   valores que el ejemplo necesita (ω, x₀…)
//   sinNegativos: problema de contexto donde las incógnitas son cantidades

var LINEALES = ['lu', 'jacobi', 'gaussSeidel'];

var EJEMPLOS = [
  {
    id: 'robotica', titulo: 'Robótica (problema de contexto)', metodos: LINEALES, sinNegativos: true,
    texto: 'x + y + z = 25\n9x + 14y + 38z = 410\n15x + 200y + 50z = 2030'
  },
  {
    id: 'muebles', titulo: 'Muebles (problema de contexto)', metodos: LINEALES, sinNegativos: true,
    texto: '5m + 2s + 4e = 300\n3m + 2s + 4e = 240\n2m + s + 3e = 180'
  },
  {
    id: 'electronica', titulo: 'Electrónica (problema de contexto)', metodos: LINEALES, sinNegativos: true,
    texto: '8t + 2r + c = 960\n2t + 6r + c = 510\nt + 2r + 5c = 610'
  },
  {
    id: 'lu-diapositivas', titulo: 'L·U de las diapositivas', metodos: ['lu'],
    texto: '2x - 3y + z = 3\n-4x + 9y + 2z = 4\n6x - 12y - 2z = -2'
  },
  {
    id: 'lu-2', titulo: 'L·U, ejercicio 2', metodos: ['lu'],
    texto: '-3x + 2y + z = -8\n-6x + 7y = -3\n6x - 7y - z = 5'
  },
  {
    id: 'iterativo-permuta', titulo: 'Hay que reordenar las ecuaciones', metodos: ['jacobi', 'gaussSeidel'],
    texto: '6x - 2y + z = 4.6\nx + 4z = 14.5\n-2x + 5y = 8.7'
  },
  {
    id: 'iterativo-dominante', titulo: 'Diagonal dominante', metodos: ['jacobi', 'gaussSeidel'],
    texto: '10x + y + 2z = 3\n4x + 6y - z = 9\n-2x + 3y + 8z = 51'
  },
  {
    id: 'sor-125', titulo: 'SOR con ω = 1.25', metodos: ['gaussSeidel'],
    texto: '4x + 3y = 24\n3x + 4y - z = 30\n-y + 4z = -24',
    parametros: { omega: '1.25', x0: ['1', '1', '1'] }
  },
  {
    id: 'sor-12', titulo: 'SOR con ω = 1.2', metodos: ['gaussSeidel'],
    texto: '4x + y - z = 12\n-x + 3y + z = -8\n2x + 2y + 5z = 14',
    parametros: { omega: '1.2' }
  },
  {
    id: 'newton-1', titulo: 'x² + xy − 10 = 0 (diapositivas)', metodos: ['newton'],
    texto: 'x^2 + xy - 10 = 0\ny + 3xy^2 - 57 = 0',
    parametros: { x0: ['1.5', '3.5'] }
  },
  {
    id: 'newton-2', titulo: 'Circunferencia y exponencial', metodos: ['newton'],
    texto: 'x^2 + y^2 = 4\ne^x - y = 1',
    parametros: { x0: ['1', '1'] }
  },
  {
    id: 'newton-3', titulo: 'Con seno y coseno', metodos: ['newton'],
    texto: 'x^2 + y^3 = 5\nx sen(x) - y cos(x) - 1 = 0',
    parametros: { x0: ['1', '1'] }
  }
];

function ejemplosDelMetodo(metodo) {
  return EJEMPLOS.filter(function (e) { return e.metodos.indexOf(metodo) !== -1; });
}

function buscarEjemplo(id) {
  return EJEMPLOS.filter(function (e) { return e.id === id; })[0] || null;
}
