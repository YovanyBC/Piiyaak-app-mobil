/**
 * El ícono de la app. Puede cambiar cada día (una ilustración con el sello
 * PIIYAAK) o quedarse fijo en el símbolo o en Sxita. Android solo permite los
 * íconos que vienen en el APK: son los de assets/iconos/lista.json.
 */
import { AppState } from "react-native"
import IconoApp from "../modules/icono-app"
import lista from "../assets/iconos/lista.json"
import { almacen } from "./modo-color"

export type PreferenciaIcono = "diario" | "simbolo" | "sxita"
export const OPCIONES_ICONO: { id: PreferenciaIcono; label: string }[] = [
  { id: "diario", label: "Cambia cada día" },
  { id: "simbolo", label: "Símbolo" },
  { id: "sxita", label: "Sxita" },
]
const CLAVE = "piiyaak:icono"
const nombreDe = (id: string) => `Icono${id[0]!.toUpperCase()}${id.slice(1)}`
const norm = (s: string) => s.trim().toLocaleLowerCase("es")

let palabrasDeHoy: string[] = []
/** Palabras sugeridas de hoy (en español): si alguna tiene ícono, hoy sale ese. */
export function proponerPalabras(p: string[]): void {
  palabrasDeHoy = p
}

/** El ícono de un día: el de una palabra sugerida o el que sigue en la lista. */
export function iconoDelDia(fecha = new Date(), palabras: string[] = []): string {
  const hoy = new Set(palabras.map(norm))
  const dePalabra = lista.find((x) => x.palabras.some((p) => hoy.has(norm(p))))
  if (dePalabra) return nombreDe(dePalabra.id)
  const dia = Math.floor(Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()) / 86_400_000)
  return nombreDe(lista[dia % lista.length]!.id)
}

export function preferenciaIcono(): PreferenciaIcono {
  try {
    const v = almacen()?.getItemSync(CLAVE)
    if (v === "simbolo" || v === "sxita") return v
  } catch {
    // sin almacenamiento: cada día
  }
  return "diario"
}

export function elegirIcono(p: PreferenciaIcono): void {
  try {
    almacen()?.setItemSync(CLAVE, p)
  } catch {
    // no se pudo guardar
  }
}

export const iconoDeseado = (fecha = new Date()): string => {
  const p = preferenciaIcono()
  return p === "diario" ? iconoDelDia(fecha, palabrasDeHoy) : nombreDe(p)
}

/** ¿Este teléfono puede cambiar el ícono? */
export const puedeCambiarIcono = () => !!IconoApp

/**
 * El cambio se hace cuando la app pasa a segundo plano: algunos lanzadores
 * cierran la app al cambiarlo y así no interrumpe a nadie. Sin módulo nativo
 * (web, Expo Go) no hace nada.
 */
export function iniciarIconoAlterno(): () => void {
  const modulo = IconoApp
  if (!modulo) return () => {}
  const sub = AppState.addEventListener("change", (estado) => {
    if (estado !== "background") return
    try {
      const deseado = iconoDeseado()
      if (modulo.actual() !== deseado) modulo.cambiar(deseado)
    } catch {
      // Si el lanzador no lo permite, se queda el ícono actual.
    }
  })
  return () => sub.remove()
}
