/**
 * Cliente HTTP de la app hacia la plataforma Piiyaak (B3.3).
 *
 * La URL base se configura por entorno (dev/prod). La sesión se guarda
 * como cookie de NextAuth en memoria + usuario persistido.
 */

// URL de producción: pendiente de dominio en Hostinger (EAS: app.config extra). Se mantiene la actual mientras el backend vivo responda ahí.
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? "https://diccionario-nasa-liart.vercel.app";

/**
 * Normaliza una URL de medio a absoluta: el backend sirve rutas relativas
 * ("/audio/x.mp3", "/ybc.jpg") que la web resuelve contra su origin; en
 * nativo se resuelven contra la URL base de la API.
 */
export function toAbsoluteUrl(url: string): string {
  return url.startsWith("/") ? `${API_BASE_URL}${url}` : url;
}

// Hardening: en producción la URL base debe ser HTTPS.
if (typeof __DEV__ !== "undefined" && !__DEV__ && !API_BASE_URL.startsWith("https://")) {
  throw new Error("API_BASE_URL debe usar HTTPS en producción");
}

export interface SessionState {
  cookie: string;
  user: { id: string; email: string; name: string | null; role: string };
}

/** La cookie de sesión que trae una respuesta (vacía si no la trae). */
export function cookieDeSesion(res: Response): string {
  return (res.headers?.get("set-cookie") ?? "").match(/(?:__Secure-)?next-auth\.session-token=[^;,\s]+/)?.[0] ?? "";
}

export async function apiFetch(
  path: string,
  init: RequestInit = {},
  session: SessionState | null = null,
  timeoutMs = 15000
): Promise<Response> {
  const headers = new Headers(init.headers ?? {});
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (session?.cookie) headers.set("Cookie", session.cookie);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${API_BASE_URL}${path}`, { ...init, headers, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Entra con correo y contraseña (NextAuth credentials):
 * 1) token CSRF, 2) POST con `json: "true"`, 3) lee la cookie de sesión.
 *
 * Con `json` el servidor responde 200 o 401 sin redirigir. Es importante: en
 * Android, fetch sigue las redirecciones aunque se pida «manual», y la cookie
 * de sesión se perdía en el camino (nadie podía entrar desde la app).
 *
 * Devuelve null si los datos no son correctos; lanza un error si no hay conexión
 * o el servidor falla.
 */
export async function loginRequest(
  email: string,
  password: string
): Promise<SessionState | null> {
  const base = API_BASE_URL;
  const csrfRes = await fetch(`${base}/api/auth/csrf`);
  if (!csrfRes.ok) throw new Error(`csrf ${csrfRes.status}`);
  const { csrfToken } = (await csrfRes.json()) as { csrfToken?: string };
  if (!csrfToken) throw new Error("csrf sin token");

  const body = new URLSearchParams({ csrfToken, email, password, json: "true", app: "1" }); // app: la sesión dura más que en la web
  const res = await fetch(`${base}/api/auth/callback/credentials`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  if (res.status === 401 || res.status === 403) return null; // 403: correo sin verificar
  if (!res.ok) throw new Error(`login ${res.status}`);
  const { url } = (await res.json().catch(() => ({}))) as { url?: string };
  if (url?.includes("error=")) return null;

  // Android une varias cookies con comas. Si no la entrega, la guarda el
  // sistema y la manda solo: entonces se consulta la sesión sin cabecera.
  const cookie = cookieDeSesion(res);
  const meRes = await fetch(`${base}/api/auth/session`, cookie ? { headers: { Cookie: cookie } } : undefined);
  if (!meRes.ok) return null;
  const me = (await meRes.json()) as {
    user?: { id?: string; email?: string; name?: string | null; role?: string };
  };
  if (!me.user?.id || !me.user?.email) return null;
  return {
    cookie,
    user: {
      id: me.user.id,
      email: me.user.email,
      name: me.user.name ?? null,
      role: me.user.role ?? "user",
    },
  };
}

/** Cierra la sesión también en las cookies que guarda el sistema. Nunca falla. */
export async function logoutRequest(session: SessionState | null): Promise<void> {
  try {
    const headers: Record<string, string> = session?.cookie ? { Cookie: session.cookie } : {};
    const { csrfToken } = (await (await fetch(`${API_BASE_URL}/api/auth/csrf`)).json()) as { csrfToken?: string };
    await fetch(`${API_BASE_URL}/api/auth/signout`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ csrfToken: csrfToken ?? "", json: "true" }).toString(),
    });
  } catch {
    // Sin conexión: la sesión del teléfono ya se borró.
  }
}

/**
 * Registro de cuenta nueva (B1.1/B1.2).
 * Devuelve { ok, requiresVerification, message }.
 *
 * Fase 3 APK (Google-first): el servidor responde 410 Gone al registro
 * con correo. Se propaga el mensaje del servidor (ES) o un texto
 * por defecto que dirige a la web.
 */
export const REGISTRATION_DISABLED_MESSAGE =
  "Para crear tu cuenta, regístrate en la web con Google (piiyaak.com) y después crea tu contraseña en tu perfil para entrar aquí.";

export async function registerRequest(
  email: string,
  password: string,
  name?: string
): Promise<{ ok: boolean; requiresVerification: boolean; message: string }> {
  const base = API_BASE_URL;
  try {
    const res = await fetch(`${base}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), password, name: name?.trim() || undefined }),
    });
    let body: { success?: boolean; requiresVerification?: boolean; message?: string } = {};
    try {
      body = (await res.json()) as typeof body;
    } catch {
      body = {};
    }
    if (res.status === 410) {
      return {
        ok: false,
        requiresVerification: false,
        message: body.message ?? REGISTRATION_DISABLED_MESSAGE,
      };
    }
    if (res.ok && body.success) {
      return {
        ok: true,
        requiresVerification: !!body.requiresVerification,
        message: body.requiresVerification
          ? "Cuenta creada. Revisa tu correo para verificar."
          : "Cuenta creada. Ya puedes entrar.",
      };
    }
    return { ok: false, requiresVerification: false, message: body.message ?? "No se pudo registrar." };
  } catch {
    return { ok: false, requiresVerification: false, message: "Error de conexión." };
  }
}

/**
 * Solicitar recuperación de contraseña (B1.4). Siempre ok (anti-enumeración).
 */
export async function recoverRequest(email: string): Promise<{ ok: boolean; message: string }> {
  const base = API_BASE_URL;
  try {
    const res = await fetch(`${base}/api/auth/recover`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim() }),
    });
    if (res.ok) {
      return { ok: true, message: "Si el correo existe, recibirás un enlace." };
    }
    return { ok: false, message: "No se pudo solicitar la recuperación." };
  } catch {
    return { ok: false, message: "Error de conexión." };
  }
}

/**
 * Reset de contraseña con token (B1.4).
 */
export async function resetRequest(
  token: string,
  password: string
): Promise<{ ok: boolean; message: string }> {
  const base = API_BASE_URL;
  try {
    const res = await fetch(`${base}/api/auth/reset`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    let body: { ok?: boolean; message?: string } = {};
    try {
      body = (await res.json()) as { ok?: boolean; message?: string };
    } catch {
      return { ok: false, message: "Respuesta inválida del servidor." };
    }
    if (res.ok && body.ok) {
      return { ok: true, message: "Contraseña actualizada. Ya puedes entrar." };
    }
    return { ok: false, message: body.message ?? "Enlace inválido o expirado." };
  } catch {
    return { ok: false, message: "Error de conexión." };
  }
}
