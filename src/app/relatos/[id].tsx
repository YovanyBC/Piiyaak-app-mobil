/** Un relato: audio en Nasa Yuwe y en español, texto por partes e imágenes. */
import { AvisoSxita } from "../../components/sxita";
import { Image, ScrollView, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Pause, Play } from "lucide-react-native";
import { theme, spacing, radiusScale, fonts } from "../../theme";
import { crearEstilos } from "../../estilos";
import { Screen, ThemedText, Card, Button } from "../../components/ui";
import { useReproductor } from "../../components/use-reproductor";
import { useRelatos } from "../../components/usar-relatos";

export default function Relato() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { relatos, estado } = useRelatos();
  const { tocar, parar, sonando } = useReproductor();
  const r = relatos?.find((x) => x.id === id);

  if (!r) {
    return (
      <Screen>
        <View style={styles.content}>
          <AvisoSxita
            pose={estado === "cargando" ? "leyendo" : "mapa"}
            texto={estado === "cargando" ? "Cargando relato…" : "Este relato no está disponible sin conexión todavía."}
          />
        </View>
      </Screen>
    );
  }

  const BotonAudio = ({ url, titulo }: { url: string | null; titulo: string }) =>
    url ? (
      <Button
        title={sonando === url ? "Pausar" : titulo}
        variant={sonando === url ? "secondary" : "primary"}
        icon={sonando === url ? <Pause size={18} color={theme.primary} /> : <Play size={18} color={theme.onTint} />}
        onPress={() => void (sonando === url ? parar() : tocar(url))}
        style={styles.boton}
      />
    ) : null;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Image source={{ uri: r.portada }} style={styles.portada} accessibilityLabel={r.tituloEs} />
        <ThemedText variant="display">{r.titulo}</ThemedText>
        <ThemedText variant="heading" style={styles.muted}>
          {r.tituloEs}
        </ThemedText>
        <ThemedText variant="caption">{r.autor}</ThemedText>
        <View style={styles.botones}>
          <BotonAudio url={r.audioNasa} titulo="Escuchar en Nasa Yuwe" />
          <BotonAudio url={r.audioEs} titulo="Escuchar en español" />
        </View>

        {r.parrafos.map((p, i) => (
          <Card key={i} style={styles.parte}>
            {p.imagen ? <Image source={{ uri: p.imagen }} style={styles.imagen} accessibilityIgnoresInvertColors /> : null}
            <ThemedText variant="body" style={styles.nasa} selectable>
              {p.nasa}
            </ThemedText>
            <ThemedText variant="body" style={styles.es} selectable>
              {p.es}
            </ThemedText>
          </Card>
        ))}

        {r.vocabulario.length > 0 ? (
          <Card style={styles.parte}>
            <ThemedText variant="heading">Vocabulario</ThemedText>
            {r.vocabulario.map((v) => (
              <View key={v.nasa} style={styles.vocab}>
                <ThemedText variant="bodyStrong" style={styles.nasaCorto}>
                  {v.nasa}
                </ThemedText>
                <ThemedText variant="body" style={styles.muted}>
                  {v.es}
                </ThemedText>
              </View>
            ))}
          </Card>
        ) : null}

        <View style={styles.creditos}>
          {r.creditos.map((c) => (
            <ThemedText key={c.rol + c.nombre} variant="caption">
              {c.rol}: {c.nombre}
            </ThemedText>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = crearEstilos(() => ({
  content: { gap: spacing.sm, padding: spacing.md, paddingBottom: spacing.xl },
  muted: { color: theme.muted },
  portada: { width: "100%", aspectRatio: 16 / 9, borderRadius: radiusScale.md, backgroundColor: theme.border },
  botones: { gap: spacing.sm, marginVertical: spacing.sm },
  boton: { alignSelf: "stretch" },
  parte: { gap: spacing.sm },
  imagen: { width: "100%", aspectRatio: 4 / 3, borderRadius: radiusScale.sm, backgroundColor: theme.border },
  nasa: { fontFamily: fonts.serif, fontSize: 18, lineHeight: 27, color: theme.primary },
  es: { color: theme.text },
  vocab: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  nasaCorto: { color: theme.primary },
  creditos: { gap: 2, marginTop: spacing.md },
}));
