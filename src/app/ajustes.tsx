/**
 * Ajustes: cuenta + sincronización (kit Fase 2). La sección de sync es
 * la vista canónica del estado de datos: estado, última sync, palabras
 * locales, versión de contenido, pendientes del outbox, progreso en vivo
 * y feedback explícito de éxito/error (antes un sync fallido era
 * silencioso: el error se tragaba sin aviso en UI).
 *
 * Botones con semántica clara:
 * - "Sincronizar ahora" = sync completo (diccionario + seed/update +
 *   medios + cursos + outbox → servidor).
 * - "Enviar cambios pendientes" = SOLO vacía el outbox (aparece únicamente
 *   cuando hay pendientes; antes se llamaba "Sincronizar datos" y no
 *   comunicaba que no baja contenido).
 */
import { OPCIONES_ICONO, elegirIcono, preferenciaIcono, puedeCambiarIcono } from "../icono-alterno";
import { useCallback, useEffect, useState } from "react";
import { Linking, ScrollView, TextInput, TouchableOpacity, View, } from "react-native";
import {
  AlertTriangle,
  CheckCircle2,
  CloudUpload,
  RefreshCw,
} from "lucide-react-native";
import { useAuth, AUTH_UI_ENABLED } from "../auth";
import { useDb } from "../db-context";
import { API_BASE_URL } from "../api";
import { urlColaborar } from "../ficha-publica";
import { obtenerTerritorios, useMiTerritorio, type TerritorioApp } from "../mi-territorio";
import { usePreferenciaCaja } from "../preferencias";
import { elegirModo, MODOS, usePreferenciaModo } from "../modo-color";
import type { Caja } from "../contenido-remoto";

const CAJAS: { id: Caja; label: string }[] = [
  { id: "primera", label: "Aa" },
  { id: "mayusculas", label: "AA" },
  { id: "minusculas", label: "aa" },
];
import { SOFT_LOGIN_PROMPT_AT } from "../db/outbox";
import { useRouter } from "expo-router";
import { theme, spacing, radiusScale, fonts } from "../theme";
import { crearEstilos } from "../estilos";
import { Screen, ThemedText, Card, Button, Chip } from "../components/ui";

/** ISO → "hace 5 min" / "hace 2 h" / "hace 3 d" (fallback: ISO cruda). */
function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return iso;
  const mins = Math.max(0, Math.round((Date.now() - then) / 60_000));
  if (mins < 1) return "hace instantes";
  if (mins < 60) return `hace ${mins} min`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `hace ${hours} h`;
  return `hace ${Math.round(hours / 24)} d`;
}

type Feedback = { kind: "success" | "error"; message: string } | null;

/** Fila etiqueta→valor de la tarjeta de sync. */
function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <ThemedText variant="caption">{label}</ThemedText>
      <ThemedText variant="body" style={styles.rowValue}>
        {value}
      </ThemedText>
    </View>
  );
}

export default function Ajustes() {
  const { session, login, logout } = useAuth();
  const {
    ready,
    syncing,
    syncProgress,
    lastSync,
    sync,
    syncData,
    store,
    pendingOutboxCount,
    pendingImportantCount,
  } = useDb();
  const router = useRouter();
  const [miTerritorio, setMiTerritorio] = useMiTerritorio(store);
  const modoColor = usePreferenciaModo();
  const [cajaPalabras, setCajaPalabras] = usePreferenciaCaja(store, "palabras");
  const [icono, setIcono] = useState(preferenciaIcono);
  const [cajaSonidos, setCajaSonidos] = usePreferenciaCaja(store, "sonidos");
  const [territorios, setTerritorios] = useState<TerritorioApp[]>([]);
  useEffect(() => {
    let vivo = true;
    void obtenerTerritorios(store).then((l) => vivo && setTerritorios(l));
    return () => {
      vivo = false;
    };
  }, [store]);
  const [email, setEmail] = useState("");
  const [entrando, setEntrando] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [contentVersion, setContentVersion] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [inviteDismissed, setInviteDismissed] = useState(false);
  const showLoginInvite =
    AUTH_UI_ENABLED && !session && !inviteDismissed && pendingImportantCount >= SOFT_LOGIN_PROMPT_AT;

  // Datos siempre visibles al entrar (antes "Palabras locales" solo
  // aparecía tras presionar sync). Se refresca tras cada sync/outbox.
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!store) return;
      const [c, v] = await Promise.all([
        store.count(),
        store.getKV("piiyaak:contentVersion"),
      ]);
      if (alive) {
        setCount(c);
        setContentVersion(v);
      }
    })().catch(() => {});
    return () => {
      alive = false;
    };
  }, [store, lastSync, pendingOutboxCount]);

  async function handleLogin() {
    if (entrando) return;
    if (!email.trim() || !password) {
      setError("Escribe tu correo y tu contraseña.");
      return;
    }
    setError(null);
    setEntrando(true);
    try {
      // Si falla, puede ser una cuenta de Google que aún no tiene contraseña.
      if (!(await login(email, password)))
        setError(
          "El correo o la contraseña no son correctos. Si creaste tu cuenta con Google, crea primero una contraseña en tu perfil de piiyaak.com."
        );
      else setPassword("");
    } catch {
      setError("No se pudo conectar con PIIYAAK. Revisa tu conexión e intenta de nuevo.");
    } finally {
      setEntrando(false);
    }
  }

  /** Sync completo con feedback: antes un fallo quedaba sin aviso. */
  const handleSync = useCallback(async () => {
    setFeedback(null);
    try {
      await sync();
      if (store) {
        setCount(await store.count());
        setContentVersion(await store.getKV("piiyaak:contentVersion"));
      }
      setFeedback({ kind: "success", message: "Sincronización completa." });
    } catch {
      setFeedback({
        kind: "error",
        message: "No se pudo sincronizar. Revisa tu conexión e intenta de nuevo.",
      });
    }
  }, [sync, store]);

  /** Solo outbox → servidor (lo que antes llamaba "Sincronizar datos"). */
  const handleSendPending = useCallback(async () => {
    setFeedback(null);
    try {
      await syncData();
      setFeedback({ kind: "success", message: "Cambios enviados al servidor." });
    } catch {
      setFeedback({
        kind: "error",
        message: "No se pudieron enviar los cambios. Revisa tu conexión.",
      });
    }
  }, [syncData]);

  const fraction =
    syncProgress && syncProgress.total > 0
      ? Math.min(1, syncProgress.done / syncProgress.total)
      : 0;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        {showLoginInvite ? (
          <Card style={styles.card}>
            <ThemedText variant="heading" style={styles.sectionTitle}>
              Guarda tu avance
            </ThemedText>
            <ThemedText variant="body">
              Tienes {pendingImportantCount} cambios guardados solo en este celular. Si inicias
              sesión, quedan en tu cuenta y no se pierden si cambias de teléfono.
            </ThemedText>
            <Button title="Ahora no" variant="ghost" onPress={() => setInviteDismissed(true)} />
          </Card>
        ) : null}

        {AUTH_UI_ENABLED ? (
          <Card style={styles.card}>
            <ThemedText variant="heading" style={styles.sectionTitle}>
              Cuenta
            </ThemedText>
            {!session ? (
              <ThemedText variant="caption" style={styles.hint}>
                Iniciar sesión es opcional: puedes usar la app sin cuenta.
              </ThemedText>
            ) : null}
            {session ? (
              <>
                <ThemedText variant="body" style={styles.rowValue}>
                  {session.user.email}
                </ThemedText>
                <Button title="Cerrar sesión" variant="ghost" onPress={logout} />
              </>
            ) : (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Correo"
                  placeholderTextColor={theme.muted}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
                <TextInput
                  style={styles.input}
                  placeholder="Contraseña"
                  placeholderTextColor={theme.muted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
                {error ? (
                  <ThemedText variant="caption" style={styles.error}>
                    {error}
                  </ThemedText>
                ) : null}

                <TouchableOpacity
                  style={styles.link}
                  onPress={() => router.push("/recuperar")}
                >
                  <ThemedText variant="caption" style={styles.linkText}>
                    Olvidé mi contraseña
                  </ThemedText>
                </TouchableOpacity>
                <Button title={entrando ? "Entrando…" : "Entrar"} variant="primary" onPress={handleLogin} disabled={entrando} />
                <ThemedText variant="caption" style={styles.hint}>
                  ¿Aún no tienes cuenta? Créala en piiyaak.com con Google y luego crea
                  tu contraseña en tu perfil para entrar aquí.
                </ThemedText>
                <Button
                  title="Crear cuenta"
                  variant="secondary"
                  onPress={() => {
                    Linking.openURL(`${API_BASE_URL}/perfil`).catch(() =>
                      router.push("/registro")
                    );
                  }}
                />
              </>
            )}
          </Card>
        ) : null}

        <Card style={styles.card}>
          <ThemedText variant="heading" style={styles.sectionTitle}>
            Sincronización
          </ThemedText>

          <View style={styles.rowWrap}>
            <Chip
              label={
                !ready ? "Preparando…" : syncing ? "Sincronizando…" : "Al día"
              }
              tone={!ready ? "neutral" : syncing ? "accent" : "success"}
            />
            {contentVersion ? (
              <Chip label={`Contenido v${contentVersion}`} tone="neutral" />
            ) : null}
          </View>

          <Row
            label="Última sincronización"
            value={lastSync ? relativeTime(lastSync) : "nunca"}
          />
          <Row label="Palabras locales" value={count === null ? "…" : String(count)} />
          <Row label="Cambios pendientes" value={String(pendingOutboxCount)} />

          {syncing && syncProgress ? (
            <>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.round(Math.max(fraction, 0.04) * 100)}%` },
                  ]}
                />
              </View>
              <ThemedText variant="caption">
                {syncProgress.done}/{syncProgress.total}
              </ThemedText>
            </>
          ) : null}

          {feedback ? (
            <View
              style={[
                styles.banner,
                feedback.kind === "success" ? styles.bannerOk : styles.bannerErr,
              ]}
              accessibilityLiveRegion="polite"
            >
              {feedback.kind === "success" ? (
                <CheckCircle2 size={16} color={theme.success} />
              ) : (
                <AlertTriangle size={16} color={theme.danger} />
              )}
              <ThemedText
                variant="caption"
                style={[
                  styles.bannerText,
                  { color: feedback.kind === "success" ? theme.success : theme.danger },
                ]}
              >
                {feedback.message}
              </ThemedText>
            </View>
          ) : null}

          <Button
            title="Sincronizar ahora"
            variant="primary"
            icon={<RefreshCw size={18} color={theme.onTint} />}
            loading={syncing}
            disabled={!ready || syncing}
            onPress={handleSync}
          />
          {pendingOutboxCount > 0 && (session || !AUTH_UI_ENABLED) ? (
            <Button
              title={`Enviar cambios pendientes (${pendingOutboxCount})`}
              variant="secondary"
              icon={<CloudUpload size={18} color={theme.primary} />}
              disabled={syncing}
              onPress={handleSendPending}
            />
          ) : null}
        </Card>

        {/* Mi territorio: decide qué forma escrita y qué audio se ven en la ficha. */}
        <Card style={styles.card}>
          <ThemedText variant="heading" style={styles.sectionTitle}>
            Mi territorio
          </ThemedText>
          <ThemedText variant="body">
            Elige tu territorio para ver en las fichas la forma escrita y el audio de allí, cuando estén registrados.
          </ThemedText>
          {territorios.length === 0 ? (
            <ThemedText variant="body">Conéctate a internet para cargar la lista de territorios.</ThemedText>
          ) : (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {/* Sin elegir = Kwẽe Zi'j (la forma principal), como en la web. */}
              {territorios.map((t) => (
                <Chip
                  key={t.id}
                  label={t.corto}
                  selected={(miTerritorio ?? "wila") === t.id}
                  onPress={() => setMiTerritorio(t.id === "wila" ? null : t.id)}
                />
              ))}
            </View>
          )}
        </Card>

        {/* Preferencias: mayúsculas de las palabras y de las letras de Sonidos. */}
        <Card style={styles.card}>
          <ThemedText variant="heading" style={styles.sectionTitle}>
            Preferencias
          </ThemedText>
          <ThemedText variant="body">Modo de color (Automático usa el del teléfono):</ThemedText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {MODOS.map((m) => (
              <Chip key={m.id} label={m.label} selected={modoColor === m.id} onPress={() => elegirModo(m.id)} />
            ))}
          </View>
          {puedeCambiarIcono() ? (
            <>
              <ThemedText variant="body">Ícono de la app (cambia al salir de la app):</ThemedText>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {OPCIONES_ICONO.map((o) => (
                  <Chip
                    key={o.id}
                    label={o.label}
                    selected={icono === o.id}
                    onPress={() => {
                      elegirIcono(o.id);
                      setIcono(o.id);
                    }}
                  />
                ))}
              </View>
            </>
          ) : null}
          <ThemedText variant="body">Palabras en fichas y listas (Aa las deja como están escritas):</ThemedText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {CAJAS.map((c) => (
              <Chip key={c.id} label={c.label} selected={cajaPalabras === c.id} onPress={() => setCajaPalabras(c.id)} />
            ))}
          </View>
          <ThemedText variant="body">Letras en Sonidos:</ThemedText>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {CAJAS.map((c) => (
              <Chip key={c.id} label={c.label} selected={cajaSonidos === c.id} onPress={() => setCajaSonidos(c.id)} />
            ))}
          </View>
        </Card>

        {/* Apoya PIIYAAK: la invitación a colaborar vive aquí, no en las fichas. */}
        <Card style={styles.card}>
          <ThemedText variant="heading" style={styles.sectionTitle}>
            Apoya PIIYAAK
          </ThemedText>
          <ThemedText variant="body">
            ¿Sabes Nasa Yuwe? Puedes colaborar en la construcción y corrección de la escritura según tu territorio. Tus
            propuestas las revisan los representantes elegidos por la comunidad.
          </ThemedText>
          <Button
            title="Quiero colaborar"
            variant="primary"
            onPress={() => Linking.openURL(urlColaborar()).catch(() => {})}
          />
          <Button
            title="Revisar ejemplos (revisores)"
            variant="secondary"
            onPress={() => Linking.openURL(`${API_BASE_URL}/revision/ejemplos`).catch(() => {})}
          />
          <Button
            title="Presta tu voz o dona"
            variant="secondary"
            onPress={() => Linking.openURL(`${API_BASE_URL}/apoya`).catch(() => {})}
          />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = crearEstilos(() => ({
  content: { padding: spacing.mid, gap: spacing.mid },
  card: { gap: spacing.sm },
  sectionTitle: { marginBottom: spacing.xs },
  rowWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.xs,
  },
  rowValue: { color: theme.primary, fontFamily: fonts.sansMedium },
  progressTrack: {
    height: 6,
    borderRadius: radiusScale.full,
    backgroundColor: theme.border,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: theme.montana,
    borderRadius: radiusScale.full,
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderRadius: radiusScale.sm,
    borderWidth: 1,
    padding: spacing.sm,
  },
  bannerOk: { backgroundColor: theme.successSoft, borderColor: theme.success },
  bannerErr: { backgroundColor: theme.dangerSoft, borderColor: theme.danger },
  bannerText: { flex: 1 },
  input: {
    backgroundColor: theme.background,
    borderColor: theme.border,
    borderWidth: 1,
    borderRadius: theme.radius,
    padding: 12,
    fontSize: 16,
    color: theme.primary,
  },
  error: { color: theme.danger },
  link: { padding: 8, alignItems: "center" as const },
  hint: { color: theme.muted, textAlign: "center" as const, marginVertical: 4 },
  linkText: { color: theme.primary, fontFamily: fonts.sansMedium },
}));
