import { describe, expect, it } from "vitest";
import { parseEjemplos } from "./ejemplos";

describe("parseEjemplos", () => {
  it("vacío para null, [] y texto vacío", () => {
    expect(parseEjemplos(null)).toEqual([]);
    expect(parseEjemplos("[]")).toEqual([]);
    expect(parseEjemplos("  ")).toEqual([]);
  });
  it("lee la lista JSON de objetos", () => {
    expect(parseEjemplos('[{"nasaYuwe":"Iz a\' ajxuh k","spanish":"La abeja acaba de volar."}]')).toEqual([
      { nasaYuwe: "Iz a' ajxuh k", spanish: "La abeja acaba de volar." },
    ]);
  });
  it("acepta cadenas y texto suelto", () => {
    expect(parseEjemplos('["Yat"]')).toEqual([{ nasaYuwe: "Yat", spanish: "" }]);
    expect(parseEjemplos("Naa kiwe")).toEqual([{ nasaYuwe: "Naa kiwe", spanish: "" }]);
  });
});
