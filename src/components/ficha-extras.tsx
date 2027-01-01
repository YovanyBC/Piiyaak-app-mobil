/**
 * Partes nuevas de la ficha (como en la web): ejemplos de uso con las palabras
 * enlazadas y las formas registradas de la palabra. Se piden en línea y
 * quedan guardadas para verlas sin conexión.
 */
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { theme, spacing } from "../theme";
import { crearEstilos } from "../estilos";
import { Card, Chip, ThemedText } from "./ui";
import { SelloIcono } from "./sello-icono";
import type { KV } from "../contenido-remoto";
import { ejemplosDeFicha, formasYConjugaciones, type EjemploWeb, type FormaWeb, type GrupoConjugacionWeb } from "../contenido-web";
import { parseEjemplos } from "../ejemplos";
import { explicarPieza } from "../ejemplos-piezas";
import { BotonCopiar } from "./boton-copiar";

type Antiguo = { nasaYuwe: string; spanish: string };

export function EjemplosFicha({
  kv,
  fichaId,
  examples,
  verForma,
  territorio,
}: {
  kv: KV | null;
  fichaId: string;
  examples: unknown;
  verForma: (t: string) => string;
  territorio?: string | null;
}) {
  const [nuevos, setNuevos] = useState<EjemploWeb[]>([]);
  const [todos, setTodos] = useState(false);
  // Palabra tocada: «ejemplo:orden».
  const [abierta, setAbierta] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    if (kv) void ejemplosDeFicha(kv, fichaId, territorio).then((e) => vivo && setNuevos(e)).catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [kv, fichaId, territorio]);
  const antiguos = (parseEjemplos(examples as string | null) as Antiguo[]).filter((e) => e.nasaYuwe || e.spanish);
  const total = nuevos.length + antiguos.length;
  if (total === 0) return null;
  const n = todos ? nuevos : nuevos.slice(0, 1);
  const a = todos ? antiguos : nuevos.length ? [] : antiguos.slice(0, 1);
  return (
    <Card>
      <ThemedText variant="bodyMedium">Ejemplos de uso</ThemedText>
      {n.map((e) => {
        const tocada = abierta?.startsWith(`${e.id}:`) ? e.piezas[Number(abierta.split(":")[1])] : undefined;
        return (
          <View key={e.id} style={styles.ejemplo}>
            {e.adaptado ? (
              <>
                <ThemedText variant="bodyMedium" accessibilityLanguage="pbb">
                  {e.adaptado.lenta}
                </ThemedText>
                <ThemedText variant="body" style={styles.pie}>
                  Adaptado a {e.adaptado.territorio}. En {e.territorio ?? "Kwẽe Zi'j"}:
                </ThemedText>
              </>
            ) : null}
            <View style={styles.palabras}>
              {e.piezas.map((p, i) => {
                const propia = p.fichaId === fichaId;
                const tocable = !!p.fichaId || !!p.segmentos?.length;
                return (
                  <Pressable
                    key={i}
                    disabled={!tocable}
                    onPress={() => setAbierta(abierta === `${e.id}:${i}` ? null : `${e.id}:${i}`)}
                    accessibilityRole={tocable ? "button" : undefined}
                    accessibilityHint={tocable ? "Muestra de qué está hecha la palabra" : undefined}
                    hitSlop={4}
                  >
                    <ThemedText
                      variant="bodyMedium"
                      accessibilityLanguage="pbb"
                      style={propia ? styles.resaltada : tocable ? styles.enlace : undefined}
                    >
                      {p.texto}
                    </ThemedText>
                  </Pressable>
                );
              })}
              <BotonCopiar texto={e.adaptado?.lenta ?? e.rapida ?? e.lenta} tamano={16} />
            </View>
            {tocada ? (
              <View style={styles.detalle}>
                <ThemedText variant="body" accessibilityLanguage="pbb">
                  {explicarPieza(tocada) ?? tocada.texto}
                </ThemedText>
                {tocada.fichaId && tocada.fichaId !== fichaId ? (
                  <ThemedText
                    variant="body"
                    style={styles.mas}
                    onPress={() => router.push({ pathname: "/ficha/[id]", params: { id: tocada.fichaId as string } })}
                  >
                    Ver la ficha →
                  </ThemedText>
                ) : null}
              </View>
            ) : null}
            {e.rapida && e.rapida !== e.lenta ? (
              <ThemedText variant="body" style={styles.muted}>
                Palabra por palabra: {e.lenta}
              </ThemedText>
            ) : null}
            <ThemedText variant="body">{e.es}</ThemedText>
            <SelloIcono validado={e.estado === "VALIDADO"} territorio={e.territorio} cosa="Ejemplo" />
          </View>
        );
      })}
      {a.map((e, i) => (
        <View key={`a${i}`} style={styles.ejemplo}>
          {e.nasaYuwe ? <ThemedText variant="bodyMedium">{verForma(e.nasaYuwe)}</ThemedText> : null}
          {e.spanish ? <ThemedText variant="body" style={styles.muted}>{e.spanish}</ThemedText> : null}
        </View>
      ))}
      {total > 1 ? (
        <Pressable accessibilityRole="button" onPress={() => setTodos((t) => !t)} hitSlop={8}>
          <ThemedText variant="body" style={styles.mas}>
            {todos ? "Ver menos ▲" : `Ver más ejemplos (${total - 1}) ▼`}
          </ThemedText>
        </Pressable>
      ) : null}
    </Card>
  );
}

/** Nombres cortos para los botones de tiempo (como en la web). */
const NOMBRE_CORTO: Record<string, string> = {
  cumplida: "Acaba de…",
  presente: "Presente",
  proceso: "En proceso",
  posicion: "En la posición",
  costumbre: "Costumbre",
  reciente: "Pasado reciente",
  lejano: "Pasado lejano",
  pasado: "Pasado",
  negacion: "No",
  querer: "Quiere…",
  invitacion: "Invitación",
};
/** El botón ya dice el tiempo: no se repite en cada línea. */
const sinTiempo = (t: string) => t.replace(/(, )?(pasado reciente|pasado lejano|costumbre)\)$/, ")").replace(/ \(\)$/, "");

export function FormasFicha({ kv, fichaId, verForma }: { kv: KV | null; fichaId: string; verForma: (t: string) => string }) {
  const [formas, setFormas] = useState<FormaWeb[]>([]);
  const [grupos, setGrupos] = useState<GrupoConjugacionWeb[]>([]);
  const [todas, setTodas] = useState(false);
  const [verConj, setVerConj] = useState(false);
  const [elegido, setElegido] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    if (kv)
      void formasYConjugaciones(kv, fichaId)
        .then((d) => {
          if (!vivo) return;
          setFormas(d.formas);
          setGrupos(d.conjugaciones);
        })
        .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [kv, fichaId]);
  if (formas.length === 0 && grupos.length === 0) return null;
  // Estas formas no cambian con «Mi territorio»: se dice de dónde son.
  const sitios = [...new Set(formas.map((f) => f.territorio))];
  const deUnSitio = sitios.length === 1 ? sitios[0] : null;
  const visibles = todas ? formas : formas.slice(0, 4);
  const grupo = grupos.find((g) => g.id === elegido) ?? grupos[0];
  return (
    <Card>
      {formas.length > 0 ? <ThemedText variant="bodyMedium">{`Formas de la palabra${deUnSitio ? ` en ${deUnSitio}` : ""}`}</ThemedText> : null}
      {visibles.map((f) => (
        <View key={f.id} style={styles.forma}>
          <ThemedText variant="body">
            <ThemedText variant="bodyMedium" style={styles.resaltadaSinLinea} accessibilityLanguage="pbb">
              {verForma(f.forma)}
            </ThemedText>
            {" — "}
            {f.significado || f.rasgos}
          </ThemedText>
        </View>
      ))}
      {formas.length > 4 ? (
        <Pressable accessibilityRole="button" onPress={() => setTodas((t) => !t)} hitSlop={8}>
          <ThemedText variant="body" style={styles.mas}>
            {todas ? "Ver menos ▲" : `Ver todas (${formas.length}) ▼`}
          </ThemedText>
        </Pressable>
      ) : null}
      {grupo ? (
        <>
          <View style={[styles.cabeza, formas.length > 0 ? styles.separado : null]}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: verConj }} onPress={() => setVerConj((v) => !v)} hitSlop={8}>
              <ThemedText variant="bodyMedium">{`Conjugaciones en Kwẽe Zi'j ${verConj ? "▲" : "▼"}`}</ThemedText>
            </Pressable>
            {verConj ? <SelloIcono validado={false} /> : null}
          </View>
          {verConj ? (
            <>
              <View style={styles.tiempos}>
                {grupos.map((g) => (
                  <Chip key={g.id} label={NOMBRE_CORTO[g.id] ?? g.nombre} selected={g.id === grupo.id} onPress={() => setElegido(g.id)} />
                ))}
              </View>
              {grupo.formas.map((c) => (
                <View key={c.forma + (c.persona ?? "")} style={styles.forma}>
                  <ThemedText variant="bodyMedium" style={styles.resaltadaSinLinea} accessibilityLanguage="pbb">
                    {verForma(c.forma)}
                  </ThemedText>
                  <ThemedText variant="body" style={styles.pie}>{sinTiempo(c.significado)}</ThemedText>
                </View>
              ))}
            </>
          ) : null}
        </>
      ) : null}
    </Card>
  );
}

const styles = crearEstilos(() => ({
  ejemplo: { gap: 2, marginTop: spacing.sm, paddingLeft: spacing.sm, borderLeftWidth: 2, borderLeftColor: theme.terracota },
  forma: { marginTop: spacing.xs },
  cabeza: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: spacing.sm },
  separado: { marginTop: spacing.md },
  tiempos: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginTop: spacing.xs },
  muted: { color: theme.muted },
  pie: { color: theme.muted, fontSize: 12 },
  mas: { color: theme.primary, marginTop: spacing.sm, fontWeight: "600" },
  resaltada: { fontWeight: "700", textDecorationLine: "underline", textDecorationColor: theme.terracota },
  resaltadaSinLinea: { color: theme.primary, fontWeight: "700" },
  enlace: { textDecorationLine: "underline", textDecorationStyle: "dotted" },
  palabras: { flexDirection: "row", flexWrap: "wrap", columnGap: 6, alignItems: "center" },
  detalle: { backgroundColor: theme.crema, borderRadius: 8, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, marginVertical: 2 },
}));
