/**
 * Encuentros comunitarios: la persona revisa cada palabra en su celular. La
 * respuesta se guarda primero en el teléfono y se envía cuando hay señal.
 */
import { apiFetch, type SessionState } from "./api";

export type Voto = "BIEN" | "CAMBIAR";
export type Aporte = {
  dibujo: Voto | null;
  nasa: Voto | null;
  espanol: Voto | null;
  formaSugerida: string | null;
  espanolSugerido: string | null;
  comentarioDibujo: string | null;
  comentarioNasa: string | null;
  comentarioEspanol: string | null;
  contexto: string | null;
  omitida: boolean;
};
export type FichaEncuentro = { id: string; nasa: string; espanol: string; dibujoUrl: string | null; audioUrl: string | null; contexto: string | null; mio: Aporte | null };
export type Encuentro = { id: string; titulo: string | null; territorio: string; abierto: boolean; fichas: FichaEncuentro[] };
export type Abierto = { id: string; titulo: string | null; territorio: string; fichas: number };

export const VACIO: Aporte = { dibujo: null, nasa: null, espanol: null, formaSugerida: null, espanolSugerido: null, comentarioDibujo: null, comentarioNasa: null, comentarioEspanol: null, contexto: null, omitida: false };
export const tieneAlgo = (a: Aporte) => !!(a.dibujo || a.nasa || a.espanol || a.comentarioDibujo || a.comentarioNasa || a.comentarioEspanol || a.contexto);

/** Lo mínimo que se usa de la base local. */
export type Kv = { getKV(k: string): Promise<string | null>; setKV(k: string, v: string): Promise<void> };
type Cola = Record<string, Aporte>;
const clave = (tipo: string, id: string, persona: string) => `encuentro:${tipo}:${id}:${persona}`;

async function leer<T>(kv: Kv, k: string, si_no: T): Promise<T> {
  try {
    return (JSON.parse((await kv.getKV(k)) || "null") as T | null) ?? si_no;
  } catch {
    return si_no;
  }
}

export async function abiertos(): Promise<Abierto[]> {
  const r = await apiFetch("/api/encuentros");
  return r.ok ? ((await r.json()) as { encuentros?: Abierto[] }).encuentros ?? [] : [];
}

/** Las palabras del encuentro; sin señal, las que se bajaron la última vez. */
export async function cargarEncuentro(kv: Kv, session: SessionState, id: string): Promise<{ encuentro: Encuentro; mios: Cola }> {
  const k = clave("copia", id, session.user.id);
  let encuentro: Encuentro | null = null;
  const r = await apiFetch(`/api/encuentros/${id}`, {}, session).catch(() => null);
  if (r?.ok) {
    encuentro = (await r.json()) as Encuentro;
    await kv.setKV(k, JSON.stringify(encuentro));
  } else if (r && r.status < 500) {
    throw new Error(((await r.json().catch(() => ({}))) as { message?: string }).message ?? "No se pudo abrir el encuentro");
  } else {
    encuentro = await leer<Encuentro | null>(kv, k, null);
  }
  if (!encuentro) throw new Error("Necesita señal para abrir el encuentro la primera vez.");
  const suyos = Object.fromEntries(encuentro.fichas.flatMap((f) => (f.mio ? [[f.id, f.mio]] : [])));
  return { encuentro, mios: { ...suyos, ...(await leer<Cola>(kv, clave("cola", id, session.user.id), {})) } };
}

// Escribir y enviar tocan la misma cola: van uno detrás de otro.
let turno: Promise<unknown> = Promise.resolve();
function enTurno<T>(f: () => Promise<T>): Promise<T> {
  const r = turno.then(f, f);
  turno = r.catch(() => {});
  return r;
}

export function anotar(kv: Kv, id: string, persona: string, fichaId: string, a: Aporte): Promise<void> {
  return enTurno(async () => {
    const k = clave("cola", id, persona);
    await kv.setKV(k, JSON.stringify({ ...(await leer<Cola>(kv, k, {})), [fichaId]: a }));
  });
}

/** Envía lo pendiente. Lo que el servidor no recibe se queda en el teléfono. */
export async function enviar(kv: Kv, session: SessionState, id: string): Promise<{ quedan: number; aviso: string }> {
  const k = clave("cola", id, session.user.id);
  let aviso = "";
  for (const [fichaId, a] of Object.entries(await leer<Cola>(kv, k, {}))) {
    const cuerpo = JSON.stringify(a);
    const r = await apiFetch(`/api/encuentros/${id}/fichas/${fichaId}`, { method: "PUT", body: cuerpo }, session).catch(() => null);
    if (!r?.ok) {
      if (r) aviso = ((await r.json().catch(() => ({}))) as { message?: string }).message ?? "No se pudo guardar";
      break;
    }
    await enTurno(async () => {
      const c = await leer<Cola>(kv, k, {});
      if (JSON.stringify(c[fichaId]) !== cuerpo) return; // la corrigió mientras se enviaba
      delete c[fichaId];
      await kv.setKV(k, JSON.stringify(c));
    });
  }
  return { quedan: Object.keys(await leer<Cola>(kv, k, {})).length, aviso };
}
