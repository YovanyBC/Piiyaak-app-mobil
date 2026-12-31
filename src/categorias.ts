/** Las categorías se guardan sin tilde («expresion»); aquí se escriben bien. */
const CON_TILDE: Record<string, string> = {
  preposicion: "preposición",
  conjuncion: "conjunción",
  interjeccion: "interjección",
  expresion: "expresión",
  particula: "partícula",
}
export const nombreCategoria = (c: string): string => c.replace(/\p{L}+/gu, (p) => {
  const n = CON_TILDE[p.toLowerCase()]
  return n ? (/^\p{Lu}/u.test(p) ? n[0]!.toUpperCase() + n.slice(1) : n) : p
})
