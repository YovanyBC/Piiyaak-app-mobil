import { describe, it, expect } from "vitest";
import { AUTO_SYNC_INTERVAL_MS, AUTO_SYNC_RETRY_MS, shouldAutoSync } from "../auto-sync";

const NOW = Date.parse("2026-12-16T12:00:00Z");
const ago = (ms: number) => new Date(NOW - ms).toISOString();

describe("shouldAutoSync", () => {
  it("sincroniza si la última sincronización tiene más de 7 días", () => {
    expect(
      shouldAutoSync({ lastSync: ago(AUTO_SYNC_INTERVAL_MS + 1), lastAttemptMs: null, nowMs: NOW, syncing: false })
    ).toBe(true);
  });

  it("no sincroniza si es reciente", () => {
    expect(
      shouldAutoSync({ lastSync: ago(24 * 3600 * 1000), lastAttemptMs: null, nowMs: NOW, syncing: false })
    ).toBe(false);
  });

  it("sincroniza si nunca se ha sincronizado o la fecha es inválida", () => {
    expect(shouldAutoSync({ lastSync: null, lastAttemptMs: null, nowMs: NOW, syncing: false })).toBe(true);
    expect(shouldAutoSync({ lastSync: "x", lastAttemptMs: null, nowMs: NOW, syncing: false })).toBe(true);
  });

  it("no se encima con una sincronización en curso", () => {
    expect(shouldAutoSync({ lastSync: null, lastAttemptMs: null, nowMs: NOW, syncing: true })).toBe(false);
  });

  it("tras un intento fallido espera antes de reintentar (sin conexión)", () => {
    expect(
      shouldAutoSync({ lastSync: null, lastAttemptMs: NOW - 5 * 60 * 1000, nowMs: NOW, syncing: false })
    ).toBe(false);
    expect(
      shouldAutoSync({ lastSync: null, lastAttemptMs: NOW - AUTO_SYNC_RETRY_MS, nowMs: NOW, syncing: false })
    ).toBe(true);
  });
});
