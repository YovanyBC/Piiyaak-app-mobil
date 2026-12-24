import { describe, expect, it } from "vitest";
import { absolutizarRelato, cambiarCaja, cargarConCache, esSonidosData } from "./contenido-remoto";

function kvMem() {
  const m = new Map<string, string>();
  return { getKV: async (k: string) => m.get(k) ?? null, setKV: async (k: string, v: string) => void m.set(k, v), m };
}
const datos = { vocales: [], consonantes: [], sonidos: [] };

describe("cargarConCache", () => {
  it("guarda lo descargado y lo usa sin red", async () => {
    const kv = kvMem();
    const ok = await cargarConCache(kv, "/api/sonidos", "k", esSonidosData, async () => new Response(JSON.stringify(datos)));
    expect(ok.origen).toBe("red");
    const off = await cargarConCache(kv, "/api/sonidos", "k", esSonidosData, async () => {
      throw new Error("sin red");
    });
    expect(off).toEqual({ data: datos, origen: "guardado" });
  });

  it("sin red ni guardado devuelve ninguno", async () => {
    const r = await cargarConCache(kvMem(), "/x", "k", esSonidosData, async () => new Response("no", { status: 500 }));
    expect(r.origen).toBe("ninguno");
  });
});

describe("utilidades", () => {
  it("cambia mayúsculas", () => {
    expect(cambiarCaja("çxh", "mayusculas")).toBe("ÇXH");
    expect(cambiarCaja("ÃA", "primera")).toBe("Ãa");
    expect(cambiarCaja("Kh", "minusculas")).toBe("kh");
  });

  it("vuelve absolutas las rutas del relato", () => {
    const r = absolutizarRelato({
      id: "x", titulo: "", tituloEs: "", autor: "", portada: "/relatos/p.webp", audioNasa: "/a.mp3", audioEs: null,
      parrafos: [{ nasa: "", es: "", imagen: "/i.webp" }], vocabulario: [], creditos: [],
    });
    expect(r.portada.startsWith("http")).toBe(true);
    expect(r.parrafos[0]!.imagen!.startsWith("http")).toBe(true);
  });
});
