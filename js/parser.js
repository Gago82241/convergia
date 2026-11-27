// parser.js — Convierte el texto que escribe el usuario en datos para los métodos.
//
//   · Sistemas no lineales (Newton): texto → funciones F(x) y Jacobiana J(x).
//     Aquí se usa math.js SOLO para leer el texto y derivar simbólicamente.
//     El método de Newton (newton.js) está implementado a mano.
//   · Sistemas lineales (texto → A y b): pendiente, se hará junto con la interfaz.

// Nombres que math.js reconoce como constantes y NO son variables.
var CONSTANTES_CONOCIDAS = ['e', 'E', 'pi', 'PI', 'i', 'tau', 'phi', 'Infinity', 'NaN'];

// Funciones que se pueden escribir, y su nombre en math.js.
// (En math.js, log() es el logaritmo natural, por eso ln → log.)
var FUNCIONES_ESCRITURA = {
  sin: 'sin', sen: 'sin', cos: 'cos', tan: 'tan', tg: 'tan',
  ln: 'log', log: 'log', exp: 'exp', sqrt: 'sqrt'
};
var CONSTANTES_ESCRITURA = ['pi', 'e'];

// Todos los nombres conocidos, de más largo a más corto, para reconocer
// "sqrt" o "sen" antes de partir la palabra en letras sueltas.
var NOMBRES_CONOCIDOS = Object.keys(FUNCIONES_ESCRITURA).concat(CONSTANTES_ESCRITURA)
  .sort(function (a, b) { return b.length - a.length; });

// Parte una palabra en piezas, como en las diapositivas:
//   "xy" → x, y      "xsen" → x, sen      "x1" → x1 (letra con número)
// Una palabra que no es función ni constante conocida son letras multiplicadas.
function separarPalabra(palabra) {
  var piezas = [];
  var i = 0;
  while (i < palabra.length) {
    var resto = palabra.slice(i);
    var conocido = null;
    for (var k = 0; k < NOMBRES_CONOCIDOS.length; k++) {
      if (resto.toLowerCase().indexOf(NOMBRES_CONOCIDOS[k]) === 0) { conocido = NOMBRES_CONOCIDOS[k]; break; }
    }
    if (conocido && FUNCIONES_ESCRITURA[conocido]) {
      piezas.push({ tipo: 'funcion', texto: FUNCIONES_ESCRITURA[conocido], original: conocido });
      i += conocido.length;
    } else if (conocido) {
      piezas.push({ tipo: 'nombre', texto: conocido });           // constante: pi, e
      i += conocido.length;
    } else {
      // Una letra con su número opcional: x, x1, x_2
      var letra = /^[a-zA-Z](_?\d+)?/.exec(resto);
      var texto = letra ? letra[0] : resto.charAt(0);
      piezas.push({ tipo: 'nombre', texto: texto });
      i += texto.length;
    }
  }
  return piezas;
}

// Divide el texto en piezas: números, nombres, funciones y símbolos (+ - * / ^ ( ) =).
function tokenizarEcuacion(texto) {
  var tokens = [];
  // número (con decimales o notación científica) | palabra | espacios | cualquier otro símbolo
  var patron = /(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)|([a-zA-Z][a-zA-Z0-9_]*)|(\s+)|(.)/g;
  var m;
  while ((m = patron.exec(texto)) !== null) {
    if (m[1]) { tokens.push({ tipo: 'numero', texto: m[1] }); }
    else if (m[2]) { tokens = tokens.concat(separarPalabra(m[2])); }
    else if (m[4]) { tokens.push({ tipo: 'simbolo', texto: m[4] }); }
    // los espacios (m[3]) se descartan: "x sen(x)" se trata como "x*sen(x)"
  }
  return tokens;
}

// ¿Hace falta un "*" entre dos piezas seguidas? Sí, cuando la primera
// termina un factor (número, variable o ")") y la segunda empieza otro
// (variable, función o "("). Ej.: 3x, xy, 2(x+1), (x+1)(y-1), x sen(x).
function terminaFactor(t) { return t.tipo === 'numero' || t.tipo === 'nombre' || t.texto === ')'; }
function empiezaFactor(t) { return t.tipo === 'nombre' || t.tipo === 'funcion' || t.texto === '('; }

// Adapta la escritura de clase a la sintaxis de math.js.
// Devuelve { texto } o { error } (p. ej. "sen x" sin paréntesis).
function normalizarTextoEcuacion(texto, numero) {
  var limpio = texto
    .replace(/[·×]/g, '*')               // 2·x → 2*x
    .replace(/[−–]/g, '-')               // signo menos tipográfico
    .replace(/²/g, '^2').replace(/³/g, '^3')
    .replace(/(\d),(\d)/g, '$1.$2');     // coma decimal: 1,5 → 1.5

  var tokens = tokenizarEcuacion(limpio);
  var salida = '';
  for (var i = 0; i < tokens.length; i++) {
    var actual = tokens[i];
    var anterior = tokens[i - 1];
    var siguiente = tokens[i + 1];
    if (actual.tipo === 'funcion' && !(siguiente && siguiente.texto === '(')) {
      return { error: 'En la ecuación ' + numero + ', la función "' + actual.original +
        '" necesita paréntesis: escribe ' + actual.original + '(x) y no ' + actual.original + ' x.' };
    }
    if (anterior && terminaFactor(anterior) && empiezaFactor(actual)) {
      salida += '*';                     // multiplicación implícita
    } else if (anterior && anterior.tipo === 'numero' && actual.tipo === 'numero') {
      salida += ' ';                     // "2 3" no se pega como 23: math.js lo marcará como error
    }
    salida += actual.texto;
  }
  return { texto: salida };
}

// "lado izquierdo = lado derecho"  →  expresión "(izq) - (der)" que debe valer 0.
// Si no hay "=", se entiende "expresión = 0".
function ecuacionAExpresion(texto, numero) {
  var partes = texto.split('=');
  if (partes.length > 2) {
    return { error: 'La ecuación ' + numero + ' tiene más de un signo "=". Escribe una sola igualdad por línea.' };
  }
  if (partes.length === 1) {
    return { expresion: partes[0].trim() };
  }
  var izquierda = partes[0].trim();
  var derecha = partes[1].trim();
  if (izquierda === '' || derecha === '') {
    return { error: 'A la ecuación ' + numero + ' le falta un lado del "=". Ejemplo: x^2 + y^2 = 4' };
  }
  if (Number(derecha) === 0) {
    return { expresion: izquierda };           // "… = 0": se deja tal cual
  }
  return { expresion: '(' + izquierda + ') - (' + derecha + ')' };
}

// Recorre el árbol de una ecuación y separa los nombres de VARIABLES
// de los nombres de FUNCIONES (sin, cos…) y de las constantes (e, pi).
function nombresEnExpresion(nodo) {
  var variables = [];
  var funciones = [];
  nodo.traverse(function (n, ruta, padre) {
    if (!n.isSymbolNode) { return; }
    var esNombreDeFuncion = padre && padre.isFunctionNode && ruta === 'fn';
    if (esNombreDeFuncion) {
      if (funciones.indexOf(n.name) === -1) { funciones.push(n.name); }
    } else if (CONSTANTES_CONOCIDAS.indexOf(n.name) === -1 && variables.indexOf(n.name) === -1) {
      variables.push(n.name);
    }
  });
  return { variables: variables, funciones: funciones };
}

// Convierte la lista de variables en el objeto que math.js usa para evaluar:
// ['x','y'] y [1.5, 3.5] → { x: 1.5, y: 3.5 }
function crearAmbito(variables, valores) {
  var ambito = {};
  for (var i = 0; i < variables.length; i++) { ambito[variables[i]] = valores[i]; }
  return ambito;
}

// Evalúa una expresión compilada. Si math.js devuelve algo que no es un
// número real (p. ej. un complejo por sqrt de un negativo), devuelve NaN
// para que Newton lo detecte y avise con un mensaje claro.
function evaluarSeguro(compilada, ambito) {
  try {
    var valor = compilada.evaluate(ambito);
    return typeof valor === 'number' ? valor : NaN;
  } catch (e) {
    return NaN;
  }
}

// Punto de entrada para Newton. Recibe el texto (una ecuación por línea)
// o una lista de ecuaciones. Devuelve { sistema } o { error: 'mensaje amable' }.
//
// sistema = {
//   variables: ['x','y'],
//   ecuaciones: [{ original, texto, tex }],          // F₁ = 0, F₂ = 0 …
//   jacobiana:  [[{ texto, tex }]],                  // ∂Fᵢ/∂xⱼ simbólica
//   F(x) → [F₁(x), F₂(x)…]   y   J(x) → matriz numérica
// }
function analizarSistemaNoLineal(entrada) {
  if (typeof math === 'undefined') {
    return { error: 'No se pudo cargar la librería math.js (vendor/mathjs/math.js).' };
  }

  var lineas = (Array.isArray(entrada) ? entrada : String(entrada || '').split(/\r?\n|;/))
    .map(function (l) { return l.trim(); })
    .filter(function (l) { return l !== ''; });

  if (lineas.length < 2 || lineas.length > 3) {
    return { error: 'Newton-Raphson resuelve sistemas de 2 o 3 ecuaciones (escribiste ' + lineas.length +
      '). Escribe una ecuación por línea, por ejemplo:  x^2 + x*y - 10 = 0' };
  }

  // 1. Leer cada ecuación y convertirla en un árbol de math.js.
  var nodos = [];
  var originales = [];
  for (var i = 0; i < lineas.length; i++) {
    var numero = i + 1;
    var normalizada = normalizarTextoEcuacion(lineas[i], numero);
    if (normalizada.error) { return { error: normalizada.error }; }
    var conversion = ecuacionAExpresion(normalizada.texto, numero);
    if (conversion.error) { return { error: conversion.error }; }
    if (conversion.expresion === '') {
      return { error: 'La ecuación ' + numero + ' está vacía.' };
    }
    try {
      nodos.push(math.parse(conversion.expresion));
    } catch (e) {
      return { error: 'La ecuación ' + numero + ' está mal escrita ("' + lineas[i] + '"). ' +
        'Revisa paréntesis y operadores; la multiplicación se escribe con *, por ejemplo: x^2 + x*y - 10 = 0' };
    }
    originales.push(lineas[i]);
  }

  // 2. Detectar variables y revisar que las funciones existan.
  var variables = [];
  for (var k = 0; k < nodos.length; k++) {
    var nombres = nombresEnExpresion(nodos[k]);
    for (var f = 0; f < nombres.funciones.length; f++) {
      if (typeof math[nombres.funciones[f]] !== 'function') {
        return { error: 'La función "' + nombres.funciones[f] + '" de la ecuación ' + (k + 1) +
          ' no existe. Puedes usar sen/sin, cos, tan, exp, ln/log, sqrt…' };
      }
    }
    nombres.variables.forEach(function (v) {
      if (variables.indexOf(v) === -1) { variables.push(v); }
    });
  }
  variables.sort();   // orden alfabético: x, y, z (o x1, x2, x3)

  // Revisión de seguridad: tras separar las palabras en letras, toda
  // variable debe ser una letra, opcionalmente con número (x, y, z, x1, x_2).
  for (var v = 0; v < variables.length; v++) {
    if (!/^[a-zA-Z](_?\d+)?$/.test(variables[v])) {
      return { error: '"' + variables[v] + '" no es una variable válida. Las variables son una letra ' +
        '(x, y, z) o una letra con número (x1, x2).' };
    }
  }

  if (variables.length !== lineas.length) {
    return { error: 'Hay ' + lineas.length + ' ecuaciones pero ' + variables.length + ' variables (' +
      variables.join(', ') + '). Debe haber tantas variables como ecuaciones.' };
  }

  // 3. Derivar: Jacobiana simbólica J[i][j] = ∂Fᵢ/∂xⱼ.
  var jacobianaNodos = [];
  try {
    jacobianaNodos = nodos.map(function (nodo) {
      return variables.map(function (v) { return math.derivative(nodo, v); });
    });
  } catch (e) {
    return { error: 'No se pudo derivar el sistema automáticamente. Revisa que solo uses funciones ' +
      'comunes (sin, cos, tan, exp, log, sqrt, potencias).' };
  }

  var compiladasF = nodos.map(function (n) { return n.compile(); });
  var compiladasJ = jacobianaNodos.map(function (fila) {
    return fila.map(function (n) { return n.compile(); });
  });

  return {
    sistema: {
      variables: variables,
      ecuaciones: nodos.map(function (n, idx) {
        return { original: originales[idx], texto: n.toString(), tex: n.toTex() };
      }),
      jacobiana: jacobianaNodos.map(function (fila) {
        return fila.map(function (n) { return { texto: n.toString(), tex: n.toTex() }; });
      }),
      F: function (x) {
        var ambito = crearAmbito(variables, x);
        return compiladasF.map(function (c) { return evaluarSeguro(c, ambito); });
      },
      J: function (x) {
        var ambito = crearAmbito(variables, x);
        return compiladasJ.map(function (fila) {
          return fila.map(function (c) { return evaluarSeguro(c, ambito); });
        });
      }
    }
  };
}
