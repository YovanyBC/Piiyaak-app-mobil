// Ejecutar: node formador.test.mjs
// Comprueba que el formador reproduce los ejemplos ya validados por el equipo.
import assert from 'node:assert/strict';
import { armarEjemplo, unirA, alargar, raizDeAlargada } from './formador.js';

const F = (f, t = 'wila') => ({ f, t });
const casos = [
  { p: 'w', s: 'Taaluul', v: 'Deh', se: 'Abuelo', ve: 'Dormir', lenta: "Taaluul a' dee wẽe a'", rapida: "Taaluula' deewẽ'", es: 'El abuelo quiere dormir.' },
  { p: 'w', s: 'Iz', v: 'Deh', se: 'Abeja', ve: 'Dormir', lenta: "Iz a' dee wẽe a'", rapida: "Iza' deewẽ'", es: 'La abeja quiere dormir.' },
  { p: 'k', s: 'Taaluul', v: "Ũ'", se: 'Abuelo', ve: 'Comer', lenta: "Taaluul a' ũ' k", rapida: "Taaluula' ũ'k", es: 'El abuelo acaba de comer.' },
  { p: 'k', s: 'Nasa', v: 'Uwe', se: 'Persona', ve: 'Agarrar', lenta: "Nasa a' uwe k", rapida: "Nasa' uwek" },
  { p: 'k', s: 'Tupa', v: 'Uwe', se: 'Araña', ve: 'Agarrar', lenta: "Tupa a' uwe k", rapida: "Tupa' uwek" },
  { p: 'k', s: "Yu'", v: 'Uwe', se: 'Agua', ve: 'Agarrar', rapida: "Yu'a' uwek", es: 'El agua acaba de agarrar.' },
];
for (const c of casos) {
  const r = armarEjemplo({ territorio: 'wila', plantilla: c.p, sujeto: F(c.s), verbo: F(c.v), sujetoFicha: { es: c.se }, verboFicha: { es: c.ve } });
  if (c.lenta) assert.equal(r.lenta, c.lenta);
  assert.equal(r.rapida, c.rapida);
  if (c.es) assert.equal(r.es, c.es);
  assert.equal(r.avisos.length, 0);
}
assert.equal(unirA("Yu'"), "Yu'a'");
assert.deepEqual(alargar('deh'), { v: 'dee', cambio: true });
assert.equal(raizDeAlargada('dee'), 'deh');
const otro = armarEjemplo({ territorio: 'caldono', plantilla: 'k', sujeto: F('Nasa'), verbo: F('Uwe'), sujetoFicha: { es: 'Persona' }, verboFicha: { es: 'Agarrar' } });
assert.equal(otro.avisos.length, 3);
console.log('formador: todas las pruebas pasaron');
