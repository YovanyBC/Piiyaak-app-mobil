/**
 * Arma una forma verbal para «Formar palabras».
 * - Decir algo: reglas confirmadas de Kwẽe Zi'j (verbos-kwe.ts, igual que la web).
 * - Orden, prohibición e invitación: aún con el motor anterior (por revisar).
 */
import { formarVerbo } from "./motor";
import { formarVerboKwe, NOMBRE_PIEZA_KWE, type Aspecto, type Persona, type Tiempo } from "./verbos-kwe";
import type { VerboWeb } from "../contenido-web";

export type Resultado = { forma: string; piezas: { f: string; g: string }[]; reglas: string[]; avisos: string[] };
export type Eleccion = {
  persona: Persona;
  aspecto: Aspecto;
  tiempo: Tiempo;
  modo: string;
  neg: boolean;
  querer: boolean;
  pues: boolean;
};

const PIEZA_MOTOR: Record<string, string> = { RAÍZ: "raíz", "IMP+RAÍZ": "orden + raíz", IMP: "orden", PROH: "prohibición", EXH: "invitación" };

export function armar(verbo: VerboWeb, o: Eleccion): Resultado | null {
  if (o.modo) {
    try {
      const r = formarVerbo({ raiz: verbo.forma, modo: o.modo, ...(verbo.raizLarga ? { larga: verbo.raizLarga } : {}) }, "wila") as {
        forma: string;
        morfemas: { f: string; g: string }[];
        reglas: string[];
        avisos: string[];
      };
      return {
        forma: r.forma,
        piezas: r.morfemas.filter((m) => m.f && m.f !== "ø").map((m) => ({ f: m.f, g: PIEZA_MOTOR[m.g] ?? m.g })),
        reglas: r.reglas,
        avisos: [...r.avisos, "Esta forma aún no está en las reglas confirmadas."],
      };
    } catch {
      return null;
    }
  }
  const desc = verbo.claseVerbo === "DESCRIPTIVO";
  const r = formarVerboKwe(
    { raiz: verbo.forma, clase: desc ? "DESCRIPTIVO" : "ACCION", vocal: verbo.vocalImperfectivo },
    { persona: o.persona, aspecto: o.aspecto, tiempo: !o.querer && o.aspecto === "CUMPLIDA" ? o.tiempo : "", neg: o.neg, querer: o.querer, pues: o.pues }
  );
  return { ...r, piezas: r.piezas.map((p) => ({ f: p.f, g: NOMBRE_PIEZA_KWE[p.g] ?? p.g })) };
}
