import { beforeEach, describe, expect, it } from "vitest";
import { cargarCaja, guardarCaja, verForma, _reiniciar } from "./preferencias";

const kv = () => {
  const m = new Map<string, string>();
  return { getKV: async (k: string) => m.get(k) ?? null, setKV: async (k: string, v: string) => void m.set(k, v) };
};

describe("preferencias de mayúsculas", () => {
  beforeEach(() => _reiniciar());
  it("Aa deja la forma como está escrita", () => {
    expect(verForma("Kwẽe Zi'j", "primera")).toBe("Kwẽe Zi'j");
    expect(verForma("Kwẽe Zi'j", "mayusculas")).toBe("KWẼE ZI'J");
    expect(verForma("Kwẽe Zi'j", "minusculas")).toBe("kwẽe zi'j");
  });
  it("por defecto Aa y se guarda en el teléfono", async () => {
    const s = kv();
    expect(await cargarCaja(s, "sonidos")).toBe("primera");
    await guardarCaja(s, "palabras", "mayusculas");
    _reiniciar();
    expect(await cargarCaja(s, "palabras")).toBe("mayusculas");
  });
});
