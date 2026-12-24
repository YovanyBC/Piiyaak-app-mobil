import { describe, expect, it } from "vitest";
import { agruparHomofonos, claveEscritura } from "./homofonos";
import { armarMazo, esPareja } from "./memoria";

describe("homófonos", () => {
  it("unifica apóstrofes y mayúsculas", () => {
    expect(claveEscritura(" Yu’ ")).toBe("yu'");
  });

  it("agrupa formas iguales con distinto significado", () => {
    const g = agruparHomofonos([
      { id: "1", spanish: "Agua", nasaYuwe: "Yu'" },
      { id: "2", spanish: "Río", nasaYuwe: "yu’" },
      { id: "3", spanish: "Sol", nasaYuwe: "Sek" },
      { id: "4", spanish: "Sol", nasaYuwe: "Sek" },
    ]);
    expect(g).toHaveLength(1);
    expect(g[0]!.palabras.map((p) => p.id)).toEqual(["1", "2"]);
  });
});

describe("memoria", () => {
  it("da dos cartas por palabra y reconoce parejas", () => {
    const mazo = armarMazo([{ id: "a", spanish: "Sol", nasaYuwe: "Sek" }], (xs) => [...xs]);
    expect(mazo).toHaveLength(2);
    expect(esPareja(mazo[0]!, mazo[1]!)).toBe(true);
    expect(esPareja(mazo[0]!, mazo[0]!)).toBe(false);
  });
});
