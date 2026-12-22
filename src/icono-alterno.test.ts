import { describe, expect, it, vi } from "vitest"

vi.mock("../modules/icono-app", () => ({ default: null }))
vi.mock("react-native", () => ({ AppState: { addEventListener: vi.fn() } }))

import { DIAS_POR_ICONO, iconoDelPeriodo, iniciarIconoAlterno } from "./icono-alterno"

describe("ícono alterno", () => {
  it("alterna cada DIAS_POR_ICONO días", () => {
    const base = new Date(0)
    const despues = new Date(DIAS_POR_ICONO * 86_400_000)
    expect(iconoDelPeriodo(base)).toBe("IconoSimbolo")
    expect(iconoDelPeriodo(despues)).toBe("IconoSxita")
  })
  it("sin módulo nativo no hace nada", () => {
    expect(() => iniciarIconoAlterno()()).not.toThrow()
  })
})
