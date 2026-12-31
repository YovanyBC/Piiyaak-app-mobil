import { describe, expect, it } from "vitest";
import { armar, type Eleccion } from "./armar";

const deh = { id: "deh", forma: "Deh", spanish: "Dormir", claseVerbo: "ACCION", vocalImperfectivo: "e", raizLarga: null };
const wee = { id: "wee", forma: "Wẽe", spanish: "Tener hambre", claseVerbo: "DESCRIPTIVO", vocalImperfectivo: null, raizLarga: null };
const base: Eleccion = { persona: "3s", aspecto: "CUMPLIDA", tiempo: "", modo: "", neg: false, querer: false, pues: false };

describe("armar (Formar palabras)", () => {
  it("usa las reglas confirmadas de Kwẽe Zi'j, como la web", () => {
    expect(armar(deh, base)?.forma).toBe("Dehk");
    expect(armar(deh, { ...base, persona: "1s", tiempo: "LEJANO", neg: true })?.forma).toBe("Dehmeeku'th");
    expect(armar(deh, { ...base, querer: true })?.forma).toBe("Deewẽ'");
    expect(armar(deh, { ...base, persona: "1s", aspecto: "PRESENTE", pues: true })?.forma).toBe("Dehe'thtx");
    expect(armar(deh, { ...base, persona: "1s", aspecto: "COSTUMBRE" })?.forma).toBe("Dehe'ku'th");
    expect(armar(wee, { ...base, persona: "1p" })?.forma).toBe("Wẽethã'w");
    expect(armar(deh, { ...base, persona: "1s", aspecto: "PRESENTE" })?.piezas.map((p) => p.g)).toEqual(["raíz + vocal propia", "lo hace (')", "yo"]);
  });
  it("órdenes con el motor anterior, con aviso", () => {
    const r = armar(deh, { ...base, modo: "IMP" });
    expect(r?.forma).toBeTruthy();
    expect(r?.avisos.join(" ")).toMatch(/reglas confirmadas/);
  });
});
