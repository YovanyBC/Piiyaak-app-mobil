/**
 * Partes nuevas de la ficha (como en la web): ejemplos de uso con las palabras
 * enlazadas y las formas registradas de la palabra. Se piden en línea y
 * quedan guardadas para verlas sin conexión.
 */
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { theme, spacing } from "../theme";
import { Card, ThemedText } from "./ui";
import type { KV } from "../contenido-remoto";
import { ejemplosDeFicha, formasDeFicha, type EjemploWeb, type FormaWeb } from "../contenido-web";
import { parseEjemplos } from "../ejemplos";

type Antiguo = { nasaYuwe: string; spanish: string };

export function EjemplosFicha({ kv, fichaId, examples, verForma }: { kv: KV | null; fichaId: string; examples: unknown; verForma: (t: string) => string }) {
  const [nuevos, setNuevos] = useState<EjemploWeb[]>([]);
  const [todos, setTodos] = useState(false);
  useEffect(() => {
    let vivo = true;
    if (kv) void ejemplosDeFicha(kv, fichaId).then((e) => vivo && setNuevos(e)).catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [kv, fichaId]);
  const antiguos = (parseEjemplos(examples as string | null) as Antiguo[]).filter((e) => e.nasaYuwe || e.spanish);
  const total = nuevos.length + antiguos.length;
  if (total === 0) return null;
  const n = todos ? nuevos : nuevos.slice(0, 1);
  const a = todos ? antiguos : nuevos.length ? [] : antiguos.slice(0, 1);
  return (
    <Card>
      <ThemedText variant="bodyMedium">Ejemplos de uso</ThemedText>
      {n.map((e) => (
        <View key={e.id} style={styles.ejemplo}>
          <ThemedText variant="bodyMedium" accessibilityLanguage="pbb">
            {e.piezas.map((p, i) => (
              <ThemedText
                key={i}
                variant="bodyMedium"
                style={p.fichaId === fichaId ? styles.resaltada : p.fichaId ? styles.enlace : undefined}
                onPress={p.fichaId && p.fichaId !== fichaId ? () => router.push({ pathname: "/ficha/[id]", params: { id: p.fichaId as string } }) : undefined}
              >
                {(i > 0 ? " " : "") + p.texto}
              </ThemedText>
            ))}
          </ThemedText>
          {e.rapida ? <ThemedText variant="body" style={styles.muted}>Hablado: {e.rapida}</ThemedText> : null}
          <ThemedText variant="body">{e.es}</ThemedText>
          <ThemedText variant="body" style={styles.pie}>
            {e.etiqueta}
            {e.territorio ? ` · ${e.territorio}` : ""}
          </ThemedText>
        </View>
      ))}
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

export function FormasFicha({ kv, fichaId, verForma }: { kv: KV | null; fichaId: string; verForma: (t: string) => string }) {
  const [formas, setFormas] = useState<FormaWeb[]>([]);
  const [todas, setTodas] = useState(false);
  useEffect(() => {
    let vivo = true;
    if (kv) void formasDeFicha(kv, fichaId).then((f) => vivo && setFormas(f)).catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [kv, fichaId]);
  if (formas.length === 0) return null;
  const visibles = todas ? formas : formas.slice(0, 6);
  return (
    <Card>
      <ThemedText variant="bodyMedium">Formas de la palabra</ThemedText>
      {visibles.map((f) => (
        <View key={f.id} style={styles.forma}>
          <ThemedText variant="body">
            <ThemedText variant="bodyMedium" style={styles.resaltadaSinLinea} accessibilityLanguage="pbb">
              {verForma(f.forma)}
            </ThemedText>
            {" — "}
            {f.significado || f.rasgos}
          </ThemedText>
          {f.significado && f.rasgos ? <ThemedText variant="body" style={styles.pie}>{f.rasgos}</ThemedText> : null}
        </View>
      ))}
      {formas.length > 6 ? (
        <Pressable accessibilityRole="button" onPress={() => setTodas((t) => !t)} hitSlop={8}>
          <ThemedText variant="body" style={styles.mas}>
            {todas ? "Ver menos ▲" : `Ver todas (${formas.length}) ▼`}
          </ThemedText>
        </Pressable>
      ) : null}
      <ThemedText variant="body" style={styles.pie}>{formas[0]!.etiqueta}</ThemedText>
    </Card>
  );
}

const styles = StyleSheet.create({
  ejemplo: { gap: 2, marginTop: spacing.sm, paddingLeft: spacing.sm, borderLeftWidth: 2, borderLeftColor: theme.terracota },
  forma: { marginTop: spacing.xs },
  muted: { color: theme.muted },
  pie: { color: theme.muted, fontSize: 12 },
  mas: { color: theme.primary, marginTop: spacing.sm, fontWeight: "600" },
  resaltada: { fontWeight: "700", textDecorationLine: "underline", textDecorationColor: theme.terracota },
  resaltadaSinLinea: { color: theme.primary, fontWeight: "700" },
  enlace: { textDecorationLine: "underline", textDecorationStyle: "dotted" },
});
