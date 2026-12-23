/**
 * Los ejemplos de una palabra llegan como texto: a veces JSON
 * ([{nasaYuwe, spanish}] o ["…"]), a veces una frase suelta, a veces "[]".
 * Devuelve una lista limpia; vacía si no hay nada que mostrar.
 */
export type Ejemplo = { nasaYuwe: string; spanish: string };

export function parseEjemplos(raw: string | null | undefined): Ejemplo[] {
  if (!raw) return [];
  const texto = raw.trim();
  if (!texto || texto === "[]" || texto === "null") return [];
  if (texto.startsWith("[") || texto.startsWith("{")) {
    try {
      const v: unknown = JSON.parse(texto);
      const lista = Array.isArray(v) ? v : [v];
      return lista
        .map((e): Ejemplo | null => {
          if (typeof e === "string") return e.trim() ? { nasaYuwe: e.trim(), spanish: "" } : null;
          if (e && typeof e === "object") {
            const o = e as Record<string, unknown>;
            const n = String(o.nasaYuwe ?? o.nasa ?? "").trim();
            const s = String(o.spanish ?? o.es ?? "").trim();
            return n || s ? { nasaYuwe: n, spanish: s } : null;
          }
          return null;
        })
        .filter((e): e is Ejemplo => e !== null);
    } catch {
      // no era JSON: se muestra tal cual
    }
  }
  return [{ nasaYuwe: texto, spanish: "" }];
}
