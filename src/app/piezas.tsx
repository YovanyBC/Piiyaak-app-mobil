/**
 * Sufijos y prefijos: las piezas con que se forman las palabras. Se descarga
 * de piiyaak.com y queda guardado para verlo sin internet.
 */
import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { useDb } from "../db-context";
import { theme, spacing } from "../theme";
import { crearEstilos } from "../estilos";
import { Screen, ThemedText, Card, Button } from "../components/ui";
import { morfemas, type GrupoMorfemas, type MorfemaWeb } from "../contenido-web";

const guion = (m: MorfemaWeb) => (m.tipo === "prefijo" ? `${m.forma}-` : m.tipo === "circunfijo" ? m.forma : `-${m.forma}`);

export default function Piezas() {
  const { store } = useDb();
  const router = useRouter();
  const [grupos, setGrupos] = useState<GrupoMorfemas[] | null>(null);
  useEffect(() => {
    let vivo = true;
    if (store) void morfemas(store).then((r) => vivo && setGrupos(r.grupos));
    return () => {
      vivo = false;
    };
  }, [store]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText variant="title">Sufijos y prefijos</ThemedText>
        <ThemedText variant="body" style={styles.muted}>
          Muchas ideas se dicen agregando piezas a la palabra. Las marcadas «Kwẽe Zi&apos;j» son propuestas del equipo PIIYAAK; todo está pendiente de
          validación con la comunidad.
        </ThemedText>
        <Button title="Formar palabras" variant="secondary" onPress={() => router.push("/formar" as never)} />
        {grupos === null ? <ThemedText style={styles.muted}>Cargando…</ThemedText> : null}
        {grupos?.length === 0 ? <ThemedText style={styles.muted}>Conéctate a internet para descargar las piezas.</ThemedText> : null}
        {(grupos ?? []).map((g) => (
          <Card key={g.id} style={styles.grupo}>
            <ThemedText variant="heading">{g.nombre}</ThemedText>
            <ThemedText variant="body" style={styles.muted}>{g.explicacion}</ThemedText>
            {g.morfemas.map((m) => (
              <View key={m.id} style={styles.fila}>
                <ThemedText variant="bodyMedium" style={styles.forma} accessibilityLanguage="pbb">
                  {guion(m)}
                  {m.formaCorta ? ` / -${m.formaCorta}` : ""}
                </ThemedText>
                <ThemedText variant="body" style={styles.flex}>
                  {m.significado}
                  {m.territorioId === "wila" ? "  · Kwẽe Zi'j" : ""}
                  {m.ejemplo ? `\nEjemplo: ${m.ejemplo}` : ""}
                </ThemedText>
              </View>
            ))}
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = crearEstilos(() => ({
  content: { gap: spacing.md, padding: spacing.md, paddingBottom: spacing.xl },
  muted: { color: theme.muted },
  grupo: { gap: spacing.xs },
  fila: { flexDirection: "row", gap: spacing.sm, borderTopWidth: 1, borderTopColor: theme.border, paddingTop: spacing.xs },
  forma: { color: theme.primary, minWidth: 90 },
  flex: { flex: 1 },
}));
