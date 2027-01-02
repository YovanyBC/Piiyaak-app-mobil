/**
 * Ficha comunitaria en la app (fase 5): sello de la fuente o de validación,
 * otras formas de escribir la palabra por territorio y temas. Se pide a la
 * web cuando hay conexión; sin conexión la ficha se ve como siempre.
 */
import { API_BASE_URL, apiFetch } from "./api";

export type Sello = {
  tipo: "VALIDADO" | "SEGUN_FUENTE";
  texto: string;
  fuente: string | null;
  codigo?: string | null;
};

export type EscrituraPublica = {
  forma: string;
  /** Lo que quiere decir en ese territorio, si no es lo mismo que en la ficha. */
  significado?: string | null;
  territorio: string | null;
  territorioId: string | null;
  territorioCorto?: string | null;
  principal: boolean;
  sello: Sello;
  audios?: { url: string }[];
};

export type FichaPublica = {
  sello: Sello;
  categoria: string | null;
  glosas: string[];
  escrituras: EscrituraPublica[];
  temas: string[];
};

export type GrupoEscritura = {
  forma: string;
  territorios: { id: string | null; nombre: string; corto: string }[];
  sello: Sello;
  audioUrl: string | null;
};

/** Varios territorios que escriben igual → una sola línea (como en la web). */
export function agruparEscrituras(escrituras: EscrituraPublica[]): { principal: GrupoEscritura | null; otras: GrupoEscritura[] } {
  const grupos = new Map<string, GrupoEscritura & { principal: boolean }>();
  for (const e of escrituras) {
    const g = grupos.get(e.forma) ?? { forma: e.forma, territorios: [], sello: e.sello, audioUrl: null, principal: false };
    if (!g.audioUrl && e.audios?.[0]?.url) g.audioUrl = e.audios[0].url;
    if (e.territorio) g.territorios.push({ id: e.territorioId, nombre: e.territorio, corto: e.territorioCorto ?? e.territorio });
    g.principal = g.principal || e.principal;
    if (e.sello.tipo !== "VALIDADO" && g.sello.tipo === "VALIDADO") g.sello = e.sello;
    grupos.set(e.forma, g);
  }
  const lista = [...grupos.values()];
  const limpiar = ({ forma, territorios, sello, audioUrl }: GrupoEscritura): GrupoEscritura => ({ forma, territorios, sello, audioUrl });
  const p = lista.find((g) => g.principal);
  return { principal: p ? limpiar(p) : null, otras: lista.filter((g) => !g.principal).map(limpiar) };
}

/** Escritura del territorio elegido (o null si no tiene forma registrada). */
export function escrituraDeTerritorio(ficha: FichaPublica | null, territorioId: string | null): EscrituraPublica | null {
  if (!ficha || !territorioId) return null;
  return ficha.escrituras.find((e) => e.territorioId === territorioId) ?? null;
}

const cache = new Map<string, FichaPublica | null>();

/** Pide la ficha a la web; null si no hay conexión o la palabra no tiene ficha. */
export async function obtenerFicha(id: string): Promise<FichaPublica | null> {
  if (cache.has(id)) return cache.get(id) ?? null;
  try {
    const r = await apiFetch(`/api/dictionary/words/${encodeURIComponent(id)}`, {}, null, 8000);
    if (!r.ok) return null;
    const data = (await r.json()) as { ficha?: FichaPublica | null };
    const ficha = data.ficha && Array.isArray(data.ficha.escrituras) ? data.ficha : null;
    cache.set(id, ficha);
    return ficha;
  } catch {
    return null;
  }
}

/** Página de la web que explica la fuente o el territorio. */
export const urlFuentes = (codigo?: string | null) => `${API_BASE_URL}/fuentes${codigo ? `#${codigo}` : ""}`;
export const urlTerritorio = (id: string | null) => `${API_BASE_URL}/territorios${id ? `/${id}` : ""}`;
export const urlColaborar = () => `${API_BASE_URL}/revision/colaborar`;

export function _limpiarCache() {
  cache.clear();
}
