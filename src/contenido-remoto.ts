/**
 * Contenido que vive en piiyaak.com y no en la base local: el alfabeto con
 * sus audios (Sonidos) y los Relatos. Se descarga cuando hay conexión y se
 * guarda en el teléfono para verlo sin internet la próxima vez.
 */
import { apiFetch, toAbsoluteUrl } from "./api";

export interface KV {
  getKV(key: string): Promise<string | null>;
  setKV(key: string, value: string): Promise<void>;
}

export interface SonidoApp {
  id: string;
  audioUrl: string | null;
  ejemplo: { id: string; nasaYuwe: string; spanish: string; audioUrl: string | null } | null;
}

export interface SonidosData {
  vocales: { id: string; titulo: string; formas: string[] }[];
  consonantes: { id: string; titulo: string; nota?: string; sonidos: string[] }[];
  sonidos: SonidoApp[];
}

export interface RelatoApp {
  id: string;
  titulo: string;
  tituloEs: string;
  autor: string;
  portada: string;
  audioNasa: string;
  audioEs: string | null;
  parrafos: { nasa: string; es: string; imagen: string | null }[];
  vocabulario: { nasa: string; es: string }[];
  creditos: { rol: string; nombre: string }[];
}

export function esSonidosData(x: unknown): x is SonidosData {
  const d = x as SonidosData;
  return !!d && Array.isArray(d.vocales) && Array.isArray(d.consonantes) && Array.isArray(d.sonidos);
}

export function esRelatos(x: unknown): x is { relatos: RelatoApp[] } {
  const d = x as { relatos: RelatoApp[] };
  return !!d && Array.isArray(d.relatos) && d.relatos.every((r) => typeof r.id === "string" && Array.isArray(r.parrafos));
}

/** Vuelve absolutas las rutas de medios de un relato ("/relatos/..."). */
export function absolutizarRelato(r: RelatoApp): RelatoApp {
  return {
    ...r,
    portada: toAbsoluteUrl(r.portada),
    audioNasa: toAbsoluteUrl(r.audioNasa),
    audioEs: r.audioEs ? toAbsoluteUrl(r.audioEs) : null,
    parrafos: r.parrafos.map((p) => ({ ...p, imagen: p.imagen ? toAbsoluteUrl(p.imagen) : null })),
  };
}

/**
 * Trae `path` de la API y lo guarda en `kvKey`. Sin conexión devuelve lo
 * guardado (o null si nunca se descargó). `origen` dice de dónde salió.
 */
export async function cargarConCache<T>(
  kv: KV,
  path: string,
  kvKey: string,
  valido: (x: unknown) => x is T,
  fetcher: (path: string) => Promise<Response> = (p) => apiFetch(p)
): Promise<{ data: T | null; origen: "red" | "guardado" | "ninguno" }> {
  try {
    const res = await fetcher(path);
    if (res.ok) {
      const json: unknown = await res.json();
      if (valido(json)) {
        await kv.setKV(kvKey, JSON.stringify(json)).catch(() => undefined);
        return { data: json, origen: "red" };
      }
    }
  } catch {
    // sin red: se usa lo guardado
  }
  const raw = await kv.getKV(kvKey).catch(() => null);
  if (raw) {
    try {
      const json: unknown = JSON.parse(raw);
      if (valido(json)) return { data: json, origen: "guardado" };
    } catch {
      // guardado dañado
    }
  }
  return { data: null, origen: "ninguno" };
}

export type Caja = "minusculas" | "primera" | "mayusculas";

/** Cambia mayúsculas/minúsculas de una letra o palabra (ç y ñ incluidas). */
export function cambiarCaja(texto: string, caja: Caja): string {
  if (caja === "mayusculas") return texto.toLocaleUpperCase("es");
  if (caja === "minusculas") return texto.toLocaleLowerCase("es");
  const t = texto.toLocaleLowerCase("es");
  return t.charAt(0).toLocaleUpperCase("es") + t.slice(1);
}
