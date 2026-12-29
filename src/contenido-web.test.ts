import { describe, expect, it, vi } from "vitest";

vi.mock("./api", () => ({ apiFetch: vi.fn(), toAbsoluteUrl: (u: string) => u, API_BASE_URL: "https://piiyaak.com" }));
import { apiFetch } from "./api";
import { ejemplosDeFicha, formasDeFicha, morfemas, verbos } from "./contenido-web";

const kv = () => {
  const m = new Map<string, string>();
  return { getKV: async (k: string) => m.get(k) ?? null, setKV: async (k: string, v: string) => void m.set(k, v) };
};
const ok = (json: unknown) => ({ ok: true, json: async () => json }) as Response;

describe("contenido de la web", () => {
  it("trae y guarda; sin red usa lo guardado", async () => {
    const s = kv();
    vi.mocked(apiFetch).mockResolvedValueOnce(ok({ ejemplos: [{ id: "e1" }] }));
    expect((await ejemplosDeFicha(s, "f1")).length).toBe(1);
    vi.mocked(apiFetch).mockRejectedValueOnce(new Error("sin red"));
    expect((await ejemplosDeFicha(s, "f1")).length).toBe(1);
  });
  it("formas, piezas y verbos", async () => {
    const s = kv();
    vi.mocked(apiFetch).mockResolvedValueOnce(ok({ formas: [{ id: "x" }] }));
    expect((await formasDeFicha(s, "f")).length).toBe(1);
    vi.mocked(apiFetch).mockResolvedValueOnce(ok({ grupos: [] }));
    expect((await morfemas(s)).grupos).toEqual([]);
    vi.mocked(apiFetch).mockRejectedValueOnce(new Error("x"));
    expect((await verbos(s)).verbos).toEqual([]);
  });
});
