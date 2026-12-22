import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("./api", () => ({ apiFetch: vi.fn(async () => ({ ok: false })) }))

import { _reiniciar, cargarMiTerritorio, guardarMiTerritorio, obtenerTerritorios } from "./mi-territorio"
import { escrituraDeTerritorio, agruparEscrituras, type FichaPublica } from "./ficha-publica"

function kvMemoria() {
  const m = new Map<string, string>()
  return { getKV: async (k: string) => m.get(k) ?? null, setKV: async (k: string, v: string) => void m.set(k, v) }
}

describe("Mi territorio", () => {
  beforeEach(() => _reiniciar())
  it("guarda y recupera el territorio", async () => {
    const kv = kvMemoria()
    await guardarMiTerritorio(kv, "wila")
    _reiniciar()
    expect(await cargarMiTerritorio(kv)).toBe("wila")
  })
  it("sin red usa la lista guardada", async () => {
    const kv = kvMemoria()
    await kv.setKV("piiyaak:territorios", JSON.stringify([{ id: "wila", nombre: "Wila", corto: "Kwẽe Zi'j" }]))
    expect((await obtenerTerritorios(kv)).map((t) => t.id)).toEqual(["wila"])
  })
  it("elige la escritura del territorio y el audio del grupo", () => {
    const sello = { tipo: "SEGUN_FUENTE" as const, texto: "S", fuente: null }
    const ficha: FichaPublica = {
      sello,
      categoria: null,
      glosas: [],
      temas: [],
      escrituras: [
        { forma: "Txiwe", territorio: "Wila", territorioId: "wila", principal: true, sello, audios: [{ url: "t.mp3" }] },
        { forma: "Kiwe", territorio: "Tierradentro", territorioId: "tierradentro", principal: false, sello, audios: [{ url: "k.mp3" }] },
      ],
    }
    expect(escrituraDeTerritorio(ficha, "tierradentro")?.forma).toBe("Kiwe")
    expect(escrituraDeTerritorio(ficha, "caldono")).toBeNull()
    expect(agruparEscrituras(ficha.escrituras).otras[0]?.audioUrl).toBe("k.mp3")
  })
})
