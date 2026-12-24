/**
 * Homófonos: palabras que se escriben igual en Nasa Yuwe pero son fichas
 * distintas (otro significado en español). Se calculan con las palabras ya
 * guardadas en el teléfono, sin red.
 */
export interface PalabraBasica {
  id: string;
  spanish: string;
  nasaYuwe: string;
  audioUrl?: string | null;
}

export interface GrupoHomofono<T extends PalabraBasica = PalabraBasica> {
  forma: string;
  palabras: T[];
}

/** Clave de comparación: minúsculas, apóstrofes unificados, sin espacios extra. */
export function claveEscritura(nasa: string): string {
  return nasa
    .normalize("NFC")
    .replace(/[’‘`´ʼ]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function agruparHomofonos<T extends PalabraBasica>(palabras: readonly T[]): GrupoHomofono<T>[] {
  const grupos = new Map<string, T[]>();
  for (const p of palabras) {
    const k = claveEscritura(p.nasaYuwe);
    if (!k) continue;
    const lista = grupos.get(k) ?? [];
    lista.push(p);
    grupos.set(k, lista);
  }
  const out: GrupoHomofono<T>[] = [];
  for (const lista of grupos.values()) {
    const sentidos = new Set(lista.map((p) => p.spanish.trim().toLowerCase()));
    if (lista.length < 2 || sentidos.size < 2) continue;
    out.push({ forma: lista[0]!.nasaYuwe.trim(), palabras: [...lista].sort((a, b) => a.spanish.localeCompare(b.spanish, "es")) });
  }
  return out.sort((a, b) => a.forma.localeCompare(b.forma, "es"));
}
