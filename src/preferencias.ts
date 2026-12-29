/**
 * Preferencias de mayúsculas (como en la web): cómo se ven y se copian las
 * palabras en fichas y listas, y las letras en Sonidos. Por defecto «Aa»
 * (palabras tal como están escritas). Se guardan en el teléfono.
 */
import { useEffect, useState } from "react";
import { cambiarCaja, type Caja, type KV } from "./contenido-remoto";

export type Ambito = "palabras" | "sonidos";
const CLAVES: Record<Ambito, string> = { palabras: "piiyaak:caja-palabras", sonidos: "piiyaak:caja-sonidos" };
const POR_DEFECTO: Caja = "primera";
const valida = (v: unknown): v is Caja => v === "minusculas" || v === "mayusculas" || v === "primera";

const actual: Record<Ambito, Caja> = { palabras: POR_DEFECTO, sonidos: POR_DEFECTO };
const cargado: Record<Ambito, boolean> = { palabras: false, sonidos: false };
const oyentes = new Set<() => void>();

export async function cargarCaja(kv: KV | null | undefined, ambito: Ambito): Promise<Caja> {
  if (!cargado[ambito] && kv) {
    try {
      const v = await kv.getKV(CLAVES[ambito]);
      if (valida(v)) actual[ambito] = v;
    } catch {
      // sin almacenamiento
    }
    cargado[ambito] = true;
  }
  return actual[ambito];
}

export async function guardarCaja(kv: KV | null | undefined, ambito: Ambito, caja: Caja): Promise<void> {
  actual[ambito] = caja;
  cargado[ambito] = true;
  oyentes.forEach((f) => f());
  try {
    await kv?.setKV(CLAVES[ambito], caja);
  } catch {
    // queda en memoria
  }
}

export function usePreferenciaCaja(kv: KV | null | undefined, ambito: Ambito): [Caja, (c: Caja) => void] {
  const [caja, setCaja] = useState<Caja>(actual[ambito]);
  useEffect(() => {
    let vivo = true;
    const f = () => vivo && setCaja(actual[ambito]);
    void cargarCaja(kv, ambito).then(f);
    oyentes.add(f);
    return () => {
      vivo = false;
      oyentes.delete(f);
    };
  }, [kv, ambito]);
  return [caja, (c) => void guardarCaja(kv, ambito, c)];
}

/** La forma en la caja elegida; «Aa» deja lo escrito (frases, nombres). */
export function verForma(texto: string, caja: Caja): string {
  if (!texto || caja === "primera") return texto;
  return cambiarCaja(texto, caja);
}

export function _reiniciar() {
  (Object.keys(actual) as Ambito[]).forEach((a) => {
    actual[a] = POR_DEFECTO;
    cargado[a] = false;
  });
}
