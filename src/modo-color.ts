/**
 * Modo de color de la app: automático (el del teléfono), claro u oscuro.
 * Se guarda en el teléfono y se lee antes de pintar la primera pantalla.
 */
import { useSyncExternalStore } from "react";
import { Appearance } from "react-native";
import { fijarModo, modoActual, type Modo } from "./theme";

export type PreferenciaModo = "auto" | Modo;
export const MODOS: { id: PreferenciaModo; label: string }[] = [
  { id: "auto", label: "Automático" },
  { id: "claro", label: "Claro" },
  { id: "oscuro", label: "Oscuro" },
];
const CLAVE = "piiyaak:modo-color";

type Almacen = { getItemSync: (k: string) => string | null; setItemSync: (k: string, v: string) => void };
export function almacen(): Almacen | null {
  try {
    return require("expo-sqlite/kv-store").default as Almacen;
  } catch {
    return null;
  }
}

let preferencia: PreferenciaModo = "auto";
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());

function aplicar() {
  const nuevo: Modo = preferencia === "auto" ? (Appearance.getColorScheme() === "dark" ? "oscuro" : "claro") : preferencia;
  fijarModo(nuevo);
}

/** Lee la preferencia guardada (al arrancar). */
export function iniciarModo(): void {
  try {
    const v = almacen()?.getItemSync(CLAVE);
    if (v === "auto" || v === "claro" || v === "oscuro") preferencia = v;
  } catch {
    // sin almacenamiento: automático
  }
  aplicar();
}

export function elegirModo(p: PreferenciaModo): void {
  preferencia = p;
  aplicar();
  avisar();
  try {
    almacen()?.setItemSync(CLAVE, p);
  } catch {
    // queda en memoria
  }
}

function suscribir(f: () => void) {
  oyentes.add(f);
  const s = Appearance.addChangeListener(() => {
    aplicar();
    f();
  });
  return () => {
    oyentes.delete(f);
    s?.remove?.();
  };
}

/** Modo que se está viendo. */
export const useModo = (): Modo => useSyncExternalStore(suscribir, modoActual, modoActual);
export const usePreferenciaModo = (): PreferenciaModo => useSyncExternalStore(suscribir, () => preferencia, () => preferencia);
