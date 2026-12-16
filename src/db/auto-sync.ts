/**
 * Sincronización automática del contenido (sin tocar "Sincronizar ahora").
 *
 * Al abrir la app o volver a ella, si la última sincronización es más vieja
 * que `AUTO_SYNC_INTERVAL_MS`, se sincroniza en segundo plano. Para no
 * reintentar en bucle sin conexión, entre intentos fallidos se espera
 * `AUTO_SYNC_RETRY_MS`.
 */
export const AUTO_SYNC_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;
export const AUTO_SYNC_RETRY_MS = 60 * 60 * 1000;

export function shouldAutoSync(input: {
  lastSync: string | null;
  lastAttemptMs: number | null;
  nowMs: number;
  syncing: boolean;
}): boolean {
  const { lastSync, lastAttemptMs, nowMs, syncing } = input;
  if (syncing) return false;
  if (lastAttemptMs !== null && nowMs - lastAttemptMs < AUTO_SYNC_RETRY_MS) return false;
  if (!lastSync) return true;
  const last = Date.parse(lastSync);
  if (Number.isNaN(last)) return true;
  return nowMs - last >= AUTO_SYNC_INTERVAL_MS;
}
