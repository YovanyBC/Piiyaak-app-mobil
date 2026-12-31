import { describe, expect, it } from "vitest";
import { explicarPieza } from "./ejemplos-piezas";

describe("explicarPieza", () => {
  it("dice de qué está hecha la palabra", () => {
    expect(
      explicarPieza({
        texto: "Piiya'th",
        fichaId: "a",
        segmentos: [
          { texto: "Piiy", tipo: "raiz", nombre: "Aprender" },
          { texto: "a", tipo: "union" },
          { texto: "'", tipo: "morfema", significado: "lo hace" },
          { texto: "th", tipo: "morfema", significado: "yo" },
          { texto: "zz", tipo: "desconocido" },
        ],
      })
    ).toBe("Piiy (aprender) + a (vocal de unión) + -' (lo hace) + -th (yo) + zz (sin identificar)");
    expect(explicarPieza({ texto: "Yat", fichaId: "c", segmentos: null })).toBeNull();
  });
});
