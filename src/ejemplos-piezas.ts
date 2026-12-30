/** Cómo se explica una palabra de un ejemplo: «Yat (casa) + -a' (es / está)». Igual que en la web. */
import type { EjemploWeb } from "./contenido-web";

type Pieza = EjemploWeb["piezas"][number];

export function explicarPieza(p: Pieza): string | null {
  if (!p.segmentos?.length) return null;
  return p.segmentos
    .map((s) => {
      if (s.tipo === "morfema") return `-${s.texto.replace(/^-/, "")}${s.significado ? ` (${s.significado})` : ""}`;
      if (s.tipo === "raiz") return `${s.texto}${s.nombre ? ` (${s.nombre.toLocaleLowerCase("es")})` : ""}`;
      if (s.tipo === "union") return `${s.texto} (vocal de unión)`;
      return `${s.texto} (sin identificar)`;
    })
    .join(" + ");
}
