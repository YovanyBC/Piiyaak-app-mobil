/**
 * Índice para buscar sin conexión: la forma de cada palabra en cada
 * territorio y lo que hay dentro de las fichas (conjugaciones, ejemplos y
 * contexto cultural). Se pide a la web y queda guardado en el teléfono.
 */
import { useEffect, useState } from "react";
import { cargarConCache, type KV } from "../contenido-remoto";
import { claveBusqueda } from "../normalize";
import { useMiTerritorio } from "../mi-territorio";
import type { WordRow } from "../db/types";
import { buscarEnIndice, type Coincidencia, type CoincidenciaConPeso, type EntradaIndice } from "./en-indice";

/** [forma, audio, 1 si está validada] */
export type FormaTerritorio = [string, string | null, 0 | 1];
export type Indice = {
  territorios: Record<string, string>;
  formas: Record<string, Record<string, FormaTerritorio>>;
  indice: EntradaIndice[];
  /** Español de una forma, si en ese territorio quiere decir otra cosa. */
  significados?: Record<string, Record<string, string>>;
};

const CLAVE = "piiyaak:indice-busqueda";
/** Con todos los verbos conjugados pesa más: no se pide a cada rato. */
const RENOVAR_MS = 60 * 60_000;
export const TERRITORIO_POR_DEFECTO = "wila";

const esIndice = (x: unknown): x is Indice => {
  const d = x as Indice;
  return !!d && typeof d.formas === "object" && d.formas !== null && Array.isArray(d.indice);
};

let actual: Indice | null = null;
let pedidoEn = 0;
let enCurso: Promise<void> | null = null;
const oyentes = new Set<(i: Indice) => void>();

const poner = (i: Indice) => {
  actual = i;
  oyentes.forEach((f) => f(i));
};

/** Muestra primero lo guardado y después lo renueva, si pasó un rato. */
export async function cargarIndice(kv: KV | null | undefined): Promise<Indice | null> {
  if (!kv) return actual;
  if (!actual) {
    try {
      const raw = await kv.getKV(CLAVE);
      const d: unknown = raw ? JSON.parse(raw) : null;
      if (esIndice(d)) poner(d);
    } catch {
      // guardado dañado: se pide de nuevo
    }
  }
  if (Date.now() - pedidoEn > RENOVAR_MS) {
    enCurso ??= cargarConCache(kv, "/api/buscar/indice", CLAVE, esIndice)
      .then((r) => {
        if (r.origen === "red" && r.data) {
          pedidoEn = Date.now();
          poner(r.data);
        }
      })
      .finally(() => {
        enCurso = null;
      });
    if (!actual) await enCurso;
  }
  return actual;
}

export function useIndice(kv: KV | null | undefined): Indice | null {
  const [i, setI] = useState<Indice | null>(actual);
  useEffect(() => {
    oyentes.add(setI);
    void cargarIndice(kv).then((d) => d && setI(d)).catch(() => undefined);
    return () => {
      oyentes.delete(setI);
    };
  }, [kv]);
  return i;
}

export type FormaVista = {
  forma: string;
  audioUrl: string | null;
  /** Nombre del territorio cuando la forma es de otro (en el escogido aún no está). */
  deOtro: string | null;
  /** Su español en el territorio escogido. */
  espanol: string;
};
type Palabra = Pick<WordRow, "id" | "nasaYuwe" | "audioUrl" | "spanish">;

/** La forma que se ve en las listas, según el territorio escogido. */
export function formaEn(indice: Indice | null, w: Palabra, territorio: string | null): FormaVista {
  const t = territorio ?? TERRITORIO_POR_DEFECTO;
  const formas = indice?.formas[w.id];
  const f = formas?.[t];
  if (f) {
    const igual = f[0] === w.nasaYuwe;
    return { forma: f[0], audioUrl: f[1] ?? (igual ? w.audioUrl : null), deOtro: null, espanol: indice?.significados?.[w.id]?.[t] ?? w.spanish };
  }
  const dueno = formas ? Object.keys(formas).find((k) => formas[k]![0] === w.nasaYuwe) : undefined;
  return { forma: w.nasaYuwe, audioUrl: w.audioUrl, deOtro: dueno ? (indice!.territorios[dueno] ?? null) : null, espanol: w.spanish };
}

/** Para listas: `forma(palabra)` con «Mi territorio» ya aplicado. */
export function useFormaTerritorio(kv: KV | null | undefined): (w: Palabra) => FormaVista {
  const indice = useIndice(kv);
  const [territorio] = useMiTerritorio(kv);
  return (w) => formaEn(indice, w, territorio);
}

export type ResultadoBusqueda = WordRow & {
  coincidencias: Coincidencia[];
  /** La primera coincidencia explica por qué salió esta palabra. */
  porDentro: boolean;
};
type Almacen = { search(q: string, n?: number): Promise<WordRow[]>; getById(id: string): Promise<WordRow | null> };

const peso = (texto: string, clave: string) => {
  const k = claveBusqueda(texto);
  return k === clave ? 0 : k.startsWith(clave) ? 1 : k.includes(clave) ? 2 : 3;
};

/** Busca en español, en Nasa Yuwe de todos los territorios y dentro de las fichas. */
export async function buscarTodo(store: Almacen, indice: Indice | null, q: string, limite = 20): Promise<ResultadoBusqueda[]> {
  const clave = claveBusqueda(q);
  const base = await store.search(q, limite);
  const dentro = indice ? buscarEnIndice(indice.indice, q) : new Map<string, CoincidenciaConPeso[]>();
  const agregar = (id: string, c: CoincidenciaConPeso) => dentro.set(id, [...(dentro.get(id) ?? []), c]);
  if (indice && clave.length >= 2) {
    for (const [id, porTerritorio] of Object.entries(indice.formas)) {
      const vistas = new Set<string>();
      for (const [t, [forma]] of Object.entries(porTerritorio)) {
        const p = peso(forma, clave);
        if (p === 3 || vistas.has(forma)) continue;
        vistas.add(forma);
        agregar(id, { tipo: "escritura", texto: forma, detalle: indice.territorios[t] ?? null, peso: Math.max(0.5, p) });
      }
    }
  }
  const filas = new Map(base.map((w) => [w.id, w]));
  const faltan = [...dentro]
    .map(([id, l]) => ({ id, p: Math.min(...l.map((c) => c.peso)) }))
    .filter((x) => !filas.has(x.id))
    .sort((a, b) => a.p - b.p)
    .slice(0, limite);
  for (const { id } of faltan) {
    const w = await store.getById(id);
    if (w && w.status !== "DRAFT") filas.set(id, w);
  }
  return [...filas.values()]
    .map((w) => {
      const propia = Math.min(peso(w.spanish, clave), peso(w.nasaYuwe, clave));
      const lista = (dentro.get(w.id) ?? [])
        .filter((c) => c.tipo !== "escritura" || claveBusqueda(c.texto) !== claveBusqueda(w.nasaYuwe))
        .sort((a, b) => a.peso - b.peso);
      const mejor = lista[0]?.peso ?? 3;
      return {
        w: { ...w, coincidencias: lista.slice(0, 8).map(({ tipo, texto, detalle }) => ({ tipo, texto, detalle })), porDentro: mejor < propia },
        p: Math.min(propia, mejor),
      };
    })
    .sort((a, b) => a.p - b.p || a.w.spanish.localeCompare(b.w.spanish, "es"))
    .slice(0, limite)
    .map((x) => x.w);
}

export const NOMBRE_COINCIDENCIA: Record<Coincidencia["tipo"], string> = {
  forma: "Forma de esta palabra",
  conjugacion: "Conjugación de Kwẽe Zi'j",
  ejemplo: "Ejemplo de uso",
  contexto: "Contexto cultural",
  escritura: "Otra escritura",
  traduccion: "Otro significado",
};

export function _reiniciarIndice(i: Indice | null = null) {
  actual = i;
  pedidoEn = i ? Date.now() : 0;
  enCurso = null;
  oyentes.clear();
}
