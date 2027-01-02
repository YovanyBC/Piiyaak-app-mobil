import { beforeEach, describe, expect, it, vi } from "vitest";
import { anotar, cargarEncuentro, enviar, VACIO, type Kv } from "./encuentro";
import { apiFetch } from "./api";

vi.mock("./api", () => ({ apiFetch: vi.fn() }));
const red = vi.mocked(apiFetch);
const s = { cookie: "c", user: { id: "u", email: "a@b.co", name: null, role: "user" } };
const resp = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status });
let kv: Kv;
beforeEach(() => {
  const m = new Map<string, string>();
  kv = { getKV: async (k) => m.get(k) ?? null, setKV: async (k, v) => void m.set(k, v) };
  red.mockReset();
});

describe("encuentro en la app", () => {
  it("sin señal la respuesta se queda en el teléfono y sale después", async () => {
    await anotar(kv, "e", "u", "f1", { ...VACIO, nasa: "BIEN" });
    await anotar(kv, "e", "u", "f2", { ...VACIO, omitida: true });
    red.mockRejectedValue(new Error("sin red"));
    expect(await enviar(kv, s, "e")).toEqual({ quedan: 2, aviso: "" });
    red.mockImplementation(async () => resp({}));
    expect(await enviar(kv, s, "e")).toEqual({ quedan: 0, aviso: "" });
    expect(red.mock.calls.at(-1)![0]).toBe("/api/encuentros/e/fichas/f2");
  });
  it("si el encuentro se cerró, avisa y no borra lo escrito", async () => {
    await anotar(kv, "e", "u", "f1", { ...VACIO, contexto: "algo" });
    red.mockImplementation(async () => resp({ message: "Este encuentro está cerrado" }, 409));
    expect(await enviar(kv, s, "e")).toEqual({ quedan: 1, aviso: "Este encuentro está cerrado" });
  });
  it("sin señal abre la última copia con lo que falta por enviar", async () => {
    const f = { id: "f1", nasa: "Yat", espanol: "Casa", dibujoUrl: null, audioUrl: null, contexto: null, mio: null };
    red.mockImplementation(async () => resp({ id: "e", titulo: null, territorio: "", abierto: true, fichas: [f] }));
    await cargarEncuentro(kv, s, "e");
    await anotar(kv, "e", "u", "f1", { ...VACIO, nasa: "BIEN" });
    red.mockRejectedValue(new Error("sin red"));
    const r = await cargarEncuentro(kv, s, "e");
    expect(r.encuentro.fichas[0]!.nasa).toBe("Yat");
    expect(r.mios.f1!.nasa).toBe("BIEN");
  });
});
