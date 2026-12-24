import { useEffect, useState } from "react";
import { useDb } from "../db-context";
import { absolutizarRelato, cargarConCache, esRelatos, type RelatoApp } from "../contenido-remoto";

/** Relatos desde piiyaak.com, guardados para leerlos sin internet. */
export function useRelatos() {
  const { store } = useDb();
  const [relatos, setRelatos] = useState<RelatoApp[] | null>(null);
  const [estado, setEstado] = useState<"cargando" | "listo" | "sin-datos">("cargando");

  useEffect(() => {
    let vivo = true;
    (async () => {
      if (!store) return;
      const r = await cargarConCache(store, "/api/relatos", "remoto:relatos", esRelatos);
      if (!vivo) return;
      setRelatos(r.data ? r.data.relatos.map(absolutizarRelato) : null);
      setEstado(r.data ? "listo" : "sin-datos");
    })();
    return () => {
      vivo = false;
    };
  }, [store]);

  return { relatos, estado };
}
