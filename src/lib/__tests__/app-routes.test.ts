import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/**
 * Expo Router convierte CADA archivo de src/app en una ruta. Un archivo
 * auxiliar (constantes, utilidades) dentro de src/app aparece como una
 * pestaña extra sin pantalla que deja la app en blanco (pasó con
 * juegos/constants.ts). Esta prueba exige que todo archivo de src/app,
 * salvo pruebas y _layout, exporte un componente por defecto.
 */
const APP_DIR = join(__dirname, "..", "..", "app");

function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      return name === "__tests__" ? [] : routeFiles(full);
    }
    if (!/\.(t|j)sx?$/.test(name)) return [];
    if (/\.(test|spec)\.(t|j)sx?$/.test(name)) return [];
    return [full];
  });
}

describe("src/app solo contiene pantallas", () => {
  const files = routeFiles(APP_DIR);

  it("encuentra las pantallas", () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it.each(files.map((f) => [relative(APP_DIR, f), f]))(
    "%s exporta un componente por defecto",
    (_rel, file) => {
      const src = readFileSync(file as string, "utf8");
      expect(/export\s+default\s/.test(src)).toBe(true);
    }
  );
});
