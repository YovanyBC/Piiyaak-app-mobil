import { describe, expect, it, vi } from "vitest";
vi.mock("../api", () => ({ apiFetch: vi.fn(), toAbsoluteUrl: (x: string) => x, API_BASE_URL: "" }));
vi.mock("../mi-territorio", () => ({ useMiTerritorio: () => [null, () => {}] }));
import { buscarTodo, formaEn, type Indice } from "./indice";
import type { WordRow } from "../db/types";

const palabra = (id: string, spanish: string, nasaYuwe: string) => ({ id, spanish, nasaYuwe, audioUrl: "a.mp3", category: "verbo", updatedAt: "" }) as unknown as WordRow;
const piiy = palabra("p", "Aprender", "Piiy");
const pii = palabra("e", "Escampar", "Pii");
const indice: Indice = {
  territorios: { wila: "Kwẽe Zi'j", tierradentro: "Tierradentro" },
  formas: { p: { wila: ["Piiy", "a.mp3", 1], tierradentro: ["Piya", null, 0] }, e: { wila: ["Pii", null, 1] } },
  indice: [{ fichaId: "p", tipo: "conjugacion", texto: "Piiyaak", detalle: "aprendamos, vamos a aprender", claves: ["piiyaak", "aprendamos", "vamos a aprender"] }],
};
const store = {
  search: async (q: string) => [piiy, pii].filter((w) => `${w.spanish} ${w.nasaYuwe}`.toLowerCase().includes(q.toLowerCase())),
  getById: async (id: string) => [piiy, pii].find((w) => w.id === id) ?? null,
};

describe("buscar en la app", () => {
  it("muestra la forma del territorio escogido", () => {
    expect(formaEn(indice, piiy, "tierradentro")).toEqual({ forma: "Piya", audioUrl: null, deOtro: null, espanol: "Aprender" });
    expect(formaEn(indice, piiy, null).forma).toBe("Piiy");
    expect(formaEn(indice, pii, "tierradentro")).toEqual({ forma: "Pii", audioUrl: "a.mp3", deOtro: "Kwẽe Zi'j", espanol: "Escampar" });
    expect(formaEn(null, piiy, "tierradentro").forma).toBe("Piiy");
  });
  it("si allá quiere decir otra cosa, muestra ese español solo en ese territorio", () => {
    const i: Indice = { ...indice, significados: { p: { tierradentro: "Enseñar" } } };
    expect(formaEn(i, piiy, "tierradentro").espanol).toBe("Enseñar");
    expect(formaEn(i, piiy, "wila").espanol).toBe("Aprender");
  });
  it("encuentra conjugaciones y las escrituras de otros territorios", async () => {
    const [a] = await buscarTodo(store, indice, "piiyaak");
    expect(a).toMatchObject({ id: "p", porDentro: true });
    expect(a!.coincidencias[0]!.detalle).toBe("aprendamos, vamos a aprender");
    expect((await buscarTodo(store, indice, "aprendamos"))[0]!.id).toBe("p");
    const [b] = await buscarTodo(store, indice, "piya");
    expect(b!.coincidencias[0]).toEqual({ tipo: "escritura", texto: "Piya", detalle: "Tierradentro" });
  });
  it("sin índice busca como siempre", async () => {
    const r = await buscarTodo(store, null, "pii");
    expect(r.map((w) => w.id)).toEqual(["e", "p"]);
    expect(r[0]!.coincidencias).toEqual([]);
  });
});
