/**
 * «Mi territorio» en la app (como en la web): el territorio elegido decide qué
 * forma escrita y qué audio se muestran en la ficha. Se guarda en el kv local;
 * la lista de territorios se pide a la web y queda en caché para usar sin red.
 */
import { useEffect, useState } from "react";
import { apiFetch } from "./api";

export type TerritorioApp = { id: string; nombre: string; corto: string };

type KV = { getKV(k: string): Promise<string | null>; setKV(k: string, v: string): Promise<void> };

const CLAVE = "piiyaak:miTerritorio";
const CLAVE_LISTA = "piiyaak:territorios";

let actual: string | null = null;
let cargado = false;
const oyentes = new Set<(id: string | null) => void>();

export async function cargarMiTerritorio(kv: KV | null | undefined): Promise<string | null> {
  if (!cargado && kv) {
    try {
      actual = (await kv.getKV(CLAVE)) || null;
    } catch {
      actual = null;
    }
    cargado = true;
  }
  return actual;
}

export async function guardarMiTerritorio(kv: KV | null | undefined, id: string | null): Promise<void> {
  actual = id;
  cargado = true;
  oyentes.forEach((f) => f(id));
  try {
    await kv?.setKV(CLAVE, id ?? "");
  } catch {
    // sin almacenamiento: queda solo en memoria
  }
}

export function useMiTerritorio(kv: KV | null | undefined): [string | null, (id: string | null) => void] {
  const [id, setId] = useState<string | null>(actual);
  useEffect(() => {
    let vivo = true;
    void cargarMiTerritorio(kv).then((v) => vivo && setId(v));
    oyentes.add(setId);
    return () => {
      vivo = false;
      oyentes.delete(setId);
    };
  }, [kv]);
  return [id, (nuevo) => void guardarMiTerritorio(kv, nuevo)];
}

/** Lista de territorios: de la web si hay red; si no, la última guardada. */
export async function obtenerTerritorios(kv: KV | null | undefined): Promise<TerritorioApp[]> {
  try {
    const r = await apiFetch("/api/territorios", {}, null, 8000);
    if (r.ok) {
      const data = (await r.json()) as { territorios?: TerritorioApp[] };
      const lista = (data.territorios ?? []).map(({ id, nombre, corto }) => ({ id, nombre, corto }));
      if (lista.length) {
        await kv?.setKV(CLAVE_LISTA, JSON.stringify(lista)).catch(() => {});
        return lista;
      }
    }
  } catch {
    // sin red
  }
  try {
    const raw = await kv?.getKV(CLAVE_LISTA);
    return raw ? (JSON.parse(raw) as TerritorioApp[]) : [];
  } catch {
    return [];
  }
}

export function _reiniciar() {
  actual = null;
  cargado = false;
  oyentes.clear();
}
