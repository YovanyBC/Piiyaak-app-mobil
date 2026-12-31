import { existsSync } from "node:fs"
import { describe, expect, it, vi } from "vitest"

vi.mock("../modules/icono-app", () => ({ default: null }))
vi.mock("react-native", () => ({
  AppState: { addEventListener: vi.fn() },
  Appearance: { getColorScheme: () => "light", addChangeListener: vi.fn() },
}))
const guardado = new Map<string, string>()
vi.mock("./modo-color", () => ({
  almacen: () => ({ getItemSync: (k: string) => guardado.get(k) ?? null, setItemSync: (k: string, v: string) => void guardado.set(k, v) }),
}))

import lista from "../assets/iconos/lista.json"
import { elegirIcono, iconoDelDia, iconoDeseado, iniciarIconoAlterno } from "./icono-alterno"

describe("ícono de la app", () => {
  it("cambia cada día y recorre toda la lista", () => {
    const dias = lista.map((_, i) => iconoDelDia(new Date(2027, 0, 1 + i, 12)))
    expect(new Set(dias).size).toBe(lista.length)
    expect(iconoDelDia(new Date(2027, 0, 1, 1))).toBe(iconoDelDia(new Date(2027, 0, 1, 23)))
  })
  it("si una palabra sugerida tiene ícono, sale ese", () => {
    expect(iconoDelDia(new Date(2027, 0, 1), ["Correr", "abeja"])).toBe("IconoAbeja")
  })
  it("se puede dejar fijo", () => {
    elegirIcono("sxita")
    expect(iconoDeseado()).toBe("IconoSxita")
    elegirIcono("simbolo")
    expect(iconoDeseado()).toBe("IconoSimbolo")
    elegirIcono("diario")
    expect(iconoDeseado(new Date(2027, 0, 1))).toBe(iconoDelDia(new Date(2027, 0, 1)))
  })
  it("cada ícono de la lista tiene su imagen y un nombre válido en Android", () => {
    for (const { id } of lista) {
      expect(id).toMatch(/^[a-z]+$/)
      expect(existsSync(`assets/iconos/${id}.webp`), id).toBe(true)
    }
  })
  it("el código nativo que cambia el ícono está en el repositorio", () => {
    expect(existsSync("modules/icono-app/android/build.gradle")).toBe(true)
    expect(existsSync("modules/icono-app/android/src/main/java/expo/modules/iconoapp/IconoAppModule.kt")).toBe(true)
  })
  it("sin módulo nativo no hace nada", () => {
    expect(() => iniciarIconoAlterno()()).not.toThrow()
  })
})
