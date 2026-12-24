/**
 * Juego de Memoria: cada palabra da dos cartas (Nasa Yuwe y español). Se
 * voltean de a dos; si son de la misma palabra quedan descubiertas.
 */
export interface CartaMemoria {
  key: string;
  wordId: string;
  lado: "nasa" | "es";
  texto: string;
}

export function armarMazo(
  palabras: readonly { id: string; spanish: string; nasaYuwe: string }[],
  barajar: <T>(xs: readonly T[]) => T[]
): CartaMemoria[] {
  const cartas: CartaMemoria[] = [];
  for (const p of palabras) {
    cartas.push({ key: `${p.id}-nasa`, wordId: p.id, lado: "nasa", texto: p.nasaYuwe });
    cartas.push({ key: `${p.id}-es`, wordId: p.id, lado: "es", texto: p.spanish });
  }
  return barajar(cartas);
}

/** Dos cartas hacen pareja si son de la misma palabra y de lados distintos. */
export function esPareja(a: CartaMemoria, b: CartaMemoria): boolean {
  return a.wordId === b.wordId && a.lado !== b.lado;
}
