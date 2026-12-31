/**
 * Estilos que siguen el modo claro/oscuro: igual que `StyleSheet.create`, pero
 * recibe una función y arma una hoja por modo (la primera vez que se usa).
 * Las pantallas se vuelven a montar al cambiar de modo (ver _layout.tsx).
 */
import { StyleSheet } from "react-native";
import { modoActual, type Modo } from "./theme";

export function crearEstilos<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(
  fn: () => T & StyleSheet.NamedStyles<any>
): T {
  const hojas: Partial<Record<Modo, T>> = {};
  const hoja = () => (hojas[modoActual()] ??= StyleSheet.create(fn()) as T);
  return new Proxy({} as object, { get: (_, clave) => (hoja() as Record<PropertyKey, unknown>)[clave] }) as T;
}
