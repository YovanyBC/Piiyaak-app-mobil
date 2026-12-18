import { describe, it, expect, vi, beforeEach } from "vitest";
import { agruparEscrituras, obtenerFicha, _limpiarCache, type EscrituraPublica } from "./ficha-publica";

const s = (tipo: "VALIDADO" | "SEGUN_FUENTE") => ({ tipo, texto: tipo, fuente: null });
const e = (forma: string, id: string, principal = false, tipo: "VALIDADO" | "SEGUN_FUENTE" = "SEGUN_FUENTE"): EscrituraPublica => ({
  forma,
  territorio: `${id} largo`,
  territorioId: id,
  territorioCorto: id,
  principal,
  sello: s(tipo),
});

describe("agruparEscrituras", () => {
  it("une los territorios que escriben igual", () => {
    const g = agruparEscrituras([e("Ya'ja", "wila", true), e("Ya'ja", "toribio"), e("Yaja", "caldono")]);
    expect(g.principal?.territorios.map((t) => t.id)).toEqual(["wila", "toribio"]);
    expect(g.otras.map((o) => o.forma)).toEqual(["Yaja"]);
  });
});

describe("obtenerFicha", () => {
  beforeEach(() => _limpiarCache());
  it("devuelve la ficha de la web y la recuerda", async () => {
    const ficha = { sello: s("SEGUN_FUENTE"), categoria: "Expresión", glosas: [], escrituras: [e("Ewçxa", "wila", true)], temas: [] };
    const f = vi.fn(async () => new Response(JSON.stringify({ ficha }), { status: 200 }));
    vi.stubGlobal("fetch", f);
    expect((await obtenerFicha("w1"))?.categoria).toBe("Expresión");
    await obtenerFicha("w1");
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("sin conexión devuelve null sin fallar", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    expect(await obtenerFicha("w2")).toBeNull();
  });
});
