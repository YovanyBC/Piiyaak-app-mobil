// PIIYAAK · Formador de ejemplos
// Funciones puras: arman la lectura lenta, la lectura rápida y la traducción sugerida
// a partir de fichas (sustantivo y verbo) y sufijos validados (a', k, wẽe).
// Sin dependencias. Funciona en navegador y en Node (ES module).

/** Normaliza apóstrofos y mayúsculas para comparar escrituras. */
export const normalizar = s =>
  (s || '').toLowerCase().replace(/[’´`ʼ‘]/g, "'").normalize('NFC').trim();

const VOCAL_FINAL = /[aeiouãẽĩõũëäüï]$/i;

/**
 * Une a' al sujeto en lectura rápida.
 * - termina en vocal      → solo el saltillo   (Nasa a' → Nasa')
 * - termina en consonante → a'                 (Iz a' → Iza')
 * - termina en saltillo   → a' unido           (Yu' a' → Yu'a')  [confirmado por el equipo]
 */
export function unirA(sujeto) {
  const s = sujeto.replace(/[’´]/g, "'");
  if (/'$/.test(s)) return s + "a'";
  if (VOCAL_FINAL.test(normalizar(s))) return s + "'";
  return s + "a'";
}

/**
 * Vocal aspirada ante consonante se vuelve larga: deh → dee (deewẽe).
 * Confirmado con deh → dee y Sxihka → Ksxiika'jnas. Se aplica solo ante wẽe.
 */
export function alargar(verbo) {
  const m = verbo.match(/^(.*?)([aeiouãẽĩõũ])h$/);
  return m ? { v: m[1] + m[2] + m[2], cambio: true } : { v: verbo, cambio: false };
}

/** Raíz de una pieza alargada, para encontrar su ficha (dee → deh). */
export const raizDeAlargada = w => normalizar(w).replace(/([aeiouãẽĩõũ])\1$/, '$1h');

const PALABRAS_EL = /^(día|mapa|agua|águila|alma|hacha)$/i;
const articulo = es => (/a$/i.test(es) && !PALABRAS_EL.test(es) ? 'La' : 'El');
const espanol = c => c.es.split(/[,(]/)[0].trim();

export const PLANTILLAS = {
  k: { nombre: 'Acaba de… (verbo + k)' },
  w: { nombre: 'Quiere… (verbo + wẽe)' },
};

/**
 * Arma un ejemplo.
 * @param {object} p
 * @param {string} p.territorio   territorio pedido (wila, caldono…)
 * @param {'k'|'w'} p.plantilla
 * @param {{f:string,t:string}} p.sujeto  escritura del sustantivo (con su territorio)
 * @param {{f:string,t:string}} p.verbo   escritura del verbo
 * @param {{es:string}} p.sujetoFicha     ficha del sujeto (para la traducción)
 * @param {{es:string}} p.verboFicha
 * @returns {{lenta:string, rapida:string, es:string, reglas:string[], avisos:string[], piezas:string[]}}
 */
export function armarEjemplo({ territorio, plantilla, sujeto, verbo, sujetoFicha, verboFicha }) {
  const s = sujeto.f.replace(/[’´]/g, "'");
  const v = verbo.f.replace(/[’´]/g, "'").toLowerCase();
  const reglas = ["a' marca al sujeto y se une a él en lectura rápida."];
  const avisos = [];
  let piezas, rapida, es;
  const S = espanol(sujetoFicha), Vb = espanol(verboFicha);

  if (plantilla === 'k') {
    piezas = [s, "a'", v, 'k'];
    rapida = `${unirA(s)} ${v}k`;
    es = `${articulo(S)} ${S.toLowerCase()} acaba de ${Vb.toLowerCase()}.`;
    reglas.push('k después del verbo = «acaba de»; se une al verbo.');
  } else {
    const L = alargar(v);
    piezas = [s, "a'", L.v, 'wẽe', "a'"];
    rapida = `${unirA(s)} ${L.v}wẽ'`;
    es = `${articulo(S)} ${S.toLowerCase()} quiere ${Vb.toLowerCase()}.`;
    reglas.push("verbo + wẽe = querer; se escribe unido y wẽe a' se vuelve wẽ'.");
    if (L.cambio) reglas.push(`Vocal aspirada ante consonante se alarga: ${v} → ${L.v}.`);
  }
  if (territorio !== 'wila')
    avisos.push("Los sufijos a', k y wẽe están validados en Wila; aquí se usan de forma provisional.");
  if (sujeto.t !== territorio) avisos.push(`Sujeto: se usa la forma de ${sujeto.t}.`);
  if (verbo.t !== territorio) avisos.push(`Verbo: se usa la forma de ${verbo.t}.`);
  return { lenta: piezas.join(' '), rapida, es, reglas, avisos, piezas };
}

/**
 * Elige la escritura de una ficha para un territorio, o la del territorio más cercano.
 * @param {{formas:{f:string,t:string}[]}} ficha
 * @param {string} territorio
 * @param {Record<string,string[]>} cercanos  p. ej. CERCANOS de territorios.json
 */
export function escrituraPara(ficha, territorio, cercanos) {
  for (const t of [territorio, ...(cercanos[territorio] || [])]) {
    const f = ficha.formas.find(x => x.t === t);
    if (f) return f;
  }
  return ficha.formas[0];
}
