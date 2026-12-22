import { AppState } from "react-native"
import IconoApp from "../modules/icono-app"

/** Días que dura cada ícono antes de alternar (Sxita ↔ símbolo). */
export const DIAS_POR_ICONO = 14

export function iconoDelPeriodo(fecha = new Date()): "IconoSimbolo" | "IconoSxita" {
  const dias = Math.floor(fecha.getTime() / 86_400_000)
  return Math.floor(dias / DIAS_POR_ICONO) % 2 === 0 ? "IconoSimbolo" : "IconoSxita"
}

/**
 * Alterna el ícono cada DIAS_POR_ICONO días. El cambio se hace cuando la app
 * pasa a segundo plano: algunos lanzadores cierran la app al cambiarlo y así
 * no interrumpe a nadie. Sin módulo nativo (web, Expo Go) no hace nada.
 */
export function iniciarIconoAlterno(): () => void {
  const modulo = IconoApp
  if (!modulo) return () => {}
  const sub = AppState.addEventListener("change", (estado) => {
    if (estado !== "background") return
    try {
      const deseado = iconoDelPeriodo()
      if (modulo.actual() !== deseado) modulo.cambiar(deseado)
    } catch {
      // Si el lanzador no lo permite, se queda el ícono actual.
    }
  })
  return () => sub.remove()
}
