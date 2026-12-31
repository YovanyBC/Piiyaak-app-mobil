/** Lista de relatos en Nasa Yuwe con su traducción. */
import { Image, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { theme, spacing, radiusScale } from "../../theme";
import { crearEstilos } from "../../estilos";
import { Screen, ThemedText, Card } from "../../components/ui";
import { useRelatos } from "../../components/usar-relatos";

export default function Relatos() {
  const router = useRouter();
  const { relatos, estado } = useRelatos();
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText variant="title">Relatos</ThemedText>
        <ThemedText variant="body" style={styles.muted}>
          Historias en Nasa Yuwe para escuchar y leer, con su traducción al español.
        </ThemedText>
        {estado === "cargando" ? <ThemedText style={styles.muted}>Cargando relatos…</ThemedText> : null}
        {estado === "sin-datos" ? (
          <ThemedText style={styles.muted}>
            Conéctate a internet una vez para descargar los relatos. Después se pueden leer sin conexión.
          </ThemedText>
        ) : null}
        {(relatos ?? []).map((r) => (
          <Card key={r.id} onPress={() => router.push(`/relatos/${r.id}` as never)} accessibilityRole="button" accessibilityLabel={r.titulo}>
            <View style={styles.fila}>
              <Image source={{ uri: r.portada }} style={styles.portada} accessibilityIgnoresInvertColors />
              <View style={styles.texto}>
                <ThemedText variant="heading">{r.titulo}</ThemedText>
                <ThemedText variant="body" style={styles.muted}>
                  {r.tituloEs}
                </ThemedText>
                <ThemedText variant="caption">{r.autor}</ThemedText>
              </View>
            </View>
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = crearEstilos(() => ({
  content: { gap: spacing.md, padding: spacing.md, paddingBottom: spacing.xl },
  muted: { color: theme.muted },
  fila: { flexDirection: "row", gap: spacing.mid, alignItems: "center" },
  portada: { width: 88, height: 88, borderRadius: radiusScale.sm, backgroundColor: theme.border },
  texto: { flex: 1, gap: 2 },
}));
