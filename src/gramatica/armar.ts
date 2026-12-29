/** Arma una forma verbal con el motor (perfil Kwẽe Zi'j) a partir de lo elegido en «Formar palabras». */
import { formarVerbo } from "./motor";
import type { VerboWeb } from "../contenido-web";

export type Resultado = { forma: string; morfemas: { f: string; g: string }[]; reglas: string[]; avisos: string[] };

export function armar(verbo: VerboWeb, o: { persona: string; tiempo: string; modo: string; neg: boolean; querer: boolean }): Resultado | null {
  const r: Record<string, unknown> = { raiz: verbo.forma };
  if (o.modo) r.modo = o.modo;
  else {
    r.persona = o.persona;
    if (o.tiempo === "FUT") r.modo = "FUT";
    else if (o.tiempo) r.dist = o.tiempo;
    if (o.neg) r.neg = true;
    if (o.querer) r.vol = "VOL";
    if (verbo.claseVerbo === "DESCRIPTIVO" || o.querer) r.estativo = o.persona === "3s" || o.persona === "3p";
  }
  if (verbo.raizLarga) r.larga = verbo.raizLarga;
  try {
    return formarVerbo(r, "wila") as Resultado;
  } catch {
    return null;
  }
}

