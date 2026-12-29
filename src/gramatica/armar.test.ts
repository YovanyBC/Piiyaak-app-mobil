import { describe, expect, it } from "vitest";
import { armar } from "./armar";

const deh = { id: "deh", forma: "Deh", spanish: "Dormir", claseVerbo: "ACCION", vocalImperfectivo: "e", raizLarga: null };
const base = { persona: "3s", tiempo: "", modo: "", neg: false, querer: false };

describe("armar (Formar palabras)", () => {
  it("arma como la web", () => {
    expect(armar(deh, base)?.forma).toBe("Dehk");
    expect(armar(deh, { ...base, persona: "1s", tiempo: "D2", neg: true })?.forma).toBe("Dehmeeku'th");
    expect(armar(deh, { ...base, querer: true })?.forma).toBe("Deewẽ'");
  });
  it("muestra las piezas", () => {
    expect(armar(deh, { ...base, persona: "1s", neg: true })?.morfemas.some((m) => m.g === "NEG")).toBe(true);
  });
});
