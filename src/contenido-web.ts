/**
 * Lo nuevo de piiyaak.com que la app pide en línea y guarda para verlo sin
 * conexión: ejemplos y formas de cada ficha, sufijos y prefijos, y los verbos
 * del constructor.
 */
import { cargarConCache, type KV } from "./contenido-remoto";

export type EjemploWeb = {
  id: string;
  lenta: string;
  rapida: string | null;
  es: string;
  territorio: string | null;
  etiqueta: string;
  estado?: string;
  /** Texto en el territorio pedido, si se adaptó (solo cambian las raíces). */
  adaptado?: { lenta: string; rapida: string | null; territorio: string } | null;
  piezas: { texto: string; fichaId: string | null; segmentos?: SegmentoWeb[] | null }[];
};
export type SegmentoWeb = {
  texto: string;
  tipo: "raiz" | "morfema" | "union" | "desconocido";
  fichaId?: string | null;
  morfemaId?: string | null;
  significado?: string | null;
  nombre?: string | null;
};
export type FormaWeb = { id: string; forma: string; significado: string | null; rasgos: string; territorio: string | null; etiqueta: string };
/** Cada trozo de una palabra (piiy + a + ' + th). */
export type PiezaWeb = { texto: string; clave: string; persona?: string };
export type ConjugacionWeb = { forma: string; persona: string | null; significado: string; tambien?: string[]; piezas?: PiezaWeb[] };
export type GrupoConjugacionWeb = { id: string; nombre: string; formas: ConjugacionWeb[] };
/** Qué es una pieza, su entrada en «Sufijos y prefijos», su ficha y su audio. */
export type PiezaExplicada = { nombre: string; morfemaId: string | null; fichaId: string | null; audio: string | null };
export type FichaCercana = { id: string; forma: string; spanish: string };
export type FormasWeb = {
  formas: FormaWeb[];
  conjugaciones: GrupoConjugacionWeb[];
  /** Territorio de las conjugaciones (el escogido, si ya tiene sus reglas; si no, Kwẽe Zi'j). */
  territorioId: string;
  piezas: Record<string, PiezaExplicada>;
  agente: FichaCercana | null;
  vieneDe: FichaCercana | null;
  nombre: ConjugacionWeb[];
  partes: PiezaWeb[] | null;
};
/** Igual que en la web: identifica una pieza por su papel, su persona y su texto. */
export const clavePieza = (p: PiezaWeb) => `${p.clave}|${p.persona ?? ""}|${p.texto}`;
export type MorfemaWeb = { id: string; forma: string; formaCorta: string | null; tipo: string; significado: string; territorioId: string | null; fichaId: string | null; ejemplo: string | null };
export type GrupoMorfemas = { id: string; nombre: string; explicacion: string; morfemas: MorfemaWeb[] };
export type VerboWeb = { id: string; forma: string; spanish: string; claseVerbo: string | null; vocalImperfectivo: string | null; raizLarga: string | null };

const lista = <K extends string>(k: K) => (x: unknown): x is Record<K, unknown[]> => !!x && Array.isArray((x as Record<K, unknown>)[k]);

export async function ejemplosDeFicha(kv: KV, fichaId: string, territorio?: string | null): Promise<EjemploWeb[]> {
  const t = territorio ? `&territorio=${encodeURIComponent(territorio)}` : "";
  const r = await cargarConCache(kv, `/api/ejemplos?ficha=${encodeURIComponent(fichaId)}${t}`, `piiyaak:ejemplos:${fichaId}:${territorio ?? ""}`, lista("ejemplos"));
  return (r.data?.ejemplos as EjemploWeb[] | undefined) ?? [];
}

export async function formasDeFicha(kv: KV, fichaId: string): Promise<FormaWeb[]> {
  const r = await cargarConCache(kv, `/api/gramatica/formas?ficha=${encodeURIComponent(fichaId)}`, `piiyaak:formas:${fichaId}`, lista("formas"));
  return (r.data?.formas as FormaWeb[] | undefined) ?? [];
}

/** Formas registradas y conjugaciones que arman las reglas. Lo guardado por una versión anterior no trae piezas: se completa vacío. */
export async function formasYConjugaciones(kv: KV, fichaId: string, territorio?: string | null): Promise<FormasWeb> {
  const t = territorio && territorio !== "wila" ? territorio : null;
  const r = await cargarConCache(
    kv,
    `/api/gramatica/formas?ficha=${encodeURIComponent(fichaId)}${t ? `&territorio=${encodeURIComponent(t)}` : ""}`,
    `piiyaak:formas:${fichaId}${t ? `:${t}` : ""}`,
    lista("formas")
  );
  const d = (r.data ?? {}) as Partial<FormasWeb>;
  const arreglo = <T,>(x: T[] | null | undefined): T[] => (Array.isArray(x) ? x : []);
  return {
    formas: arreglo(d.formas),
    conjugaciones: arreglo(d.conjugaciones),
    territorioId: d.territorioId ?? "wila",
    piezas: d.piezas ?? {},
    agente: d.agente ?? null,
    vieneDe: d.vieneDe ?? null,
    nombre: arreglo(d.nombre),
    partes: d.partes?.length ? d.partes : null,
  };
}

export async function morfemas(kv: KV): Promise<{ grupos: GrupoMorfemas[]; origen: string }> {
  const r = await cargarConCache(kv, "/api/gramatica/morfemas", "piiyaak:morfemas", lista("grupos"));
  return { grupos: (r.data?.grupos as GrupoMorfemas[] | undefined) ?? [], origen: r.origen };
}

export async function verbos(kv: KV): Promise<{ verbos: VerboWeb[]; origen: string }> {
  const r = await cargarConCache(kv, "/api/gramatica/verbos", "piiyaak:verbos", lista("verbos"));
  return { verbos: (r.data?.verbos as VerboWeb[] | undefined) ?? [], origen: r.origen };
}

/** Cursos de Nasa Yuwe del Programa Multilingua (UdeA); la inscripción es en la UdeA. */
export const CURSOS_UDEA = [
  { nombre: "Nasa Yuwe 1", url: "https://www.udea.edu.co/wps/portal/udea/web/inicio/go?goid=portafolioext&q=5851" },
  { nombre: "Nasa Yuwe 2", url: "https://www.udea.edu.co/wps/portal/udea/web/inicio/go?goid=portafolioext&q=6221" },
] as const;
