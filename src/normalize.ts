/** Normalización para búsqueda: minúsculas + sin tildes (equivale al unaccent() del servidor). */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Clave de búsqueda del Nasa Yuwe (como en la web): sin tildes, cedillas ni saltillos. «Deewẽ'» → «deewe». */
export function claveBusqueda(text: string): string {
  return normalize(text)
    .replace(/['’‘´`ʼʹ′＇]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
