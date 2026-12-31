/**
 * Hub de Juegos — rediseño visual de la Fase 2: kit base (Screen, Card,
 * ThemedText) y tokens de src/theme.ts. La lógica de navegación queda
 * intacta: store del contexto, ruta por id (/juegos/[id]) y sin navegación
 * mientras el diccionario no esté listo (Card estática; la nota explica
 * por qué). Los emojis se reemplazan 1:1 por íconos lucide.
 */
import { AvisoSxita } from "../../components/sxita";
import { useEffect, useState } from "react";
import { ScrollView, View, } from "react-native";
import { ArrowRight, Brain, Headphones, Images, Link2, ListChecks, PencilLine, Puzzle, Users } from "lucide-react-native";
import { useRouter } from "expo-router";
import { useDb } from "../../db-context";
import { MIN_AUDIO_WORDS } from "../../lib/game-constants";
import { theme, type, fonts, spacing, radiusScale } from "../../theme";
import { crearEstilos } from "../../estilos";
import { Screen, ThemedText, Card, Chip } from "../../components/ui";

/** Juegos del diccionario: ícono lucide + ruta bajo /juegos/[id]. */
const GAMES = [
  { id: "familia", title: "La familia", desc: "¿Cómo llamas a tu hermano, a tu tía o a tu abuela? Tres juegos de parentesco", icon: Users },
  { id: "flashcards", title: "Tarjetas", desc: "Elige la traducción correcta (español ↔ Nasa Yuwe)", icon: ListChecks },
  { id: "relacionar", title: "Relaciona", desc: "Une cada palabra en español con su pareja en Nasa Yuwe", icon: Link2 },
  { id: "completar", title: "Completar", desc: "Completa la traducción", icon: PencilLine },
  { id: "ordena", title: "Ordena", desc: "Ordena las fichas de la palabra", icon: Puzzle },
  { id: "memoria", title: "Memoria", desc: "Voltea cartas y encuentra cada palabra con su traducción", icon: Brain },
  { id: "imagenes", title: "Imágenes y sonidos", desc: "Mira la imagen y elige cómo se dice en Nasa Yuwe", icon: Images },
  {
    id: "escucha",
    title: "Escucha",
    desc: "Escucha el audio en Nasa Yuwe y elige su significado en español.",
    icon: Headphones,
    locked: true,
    lockedBadge: "Requiere audios",
    lockedNote: "Necesita al menos 4 palabras con audio publicado.",
  },
] as const;

export default function JuegosHub() {
  const { store } = useDb();
  const router = useRouter();
  const [audioCount, setAudioCount] = useState(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!store) return;
      const n = await store.countWordsWithAudio();
      if (alive) setAudioCount(n);
    })();
    return () => {
      alive = false;
    };
  }, [store]);

  return (
    <Screen>
      <ScrollView
        style={styles.list}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <ThemedText variant="title">Juegos</ThemedText>
          <ThemedText variant="body" style={styles.subtitle}>
            Practica con el diccionario (100% offline)
          </ThemedText>
        </View>
        <View style={styles.tiles}>
          {GAMES.map((g) => {
            const locked = g.id === "escucha" ? audioCount < MIN_AUDIO_WORDS : false;
            if (locked) {
              return (
                <Card key={g.id} accessibilityRole="button" accessibilityLabel={g.title}>
                  <View style={styles.row}>
                    <View style={[styles.iconBox, styles.iconBoxLocked]}>
                      <g.icon size={24} color={theme.muted} />
                    </View>
                    <View style={styles.tileBody}>
                      <ThemedText variant="bodyMedium" style={styles.tileTitle}>
                        {g.title}
                      </ThemedText>
                      <ThemedText variant="caption">{g.desc}</ThemedText>
                      {"lockedNote" in g && g.lockedNote ? (
                        <ThemedText variant="caption" style={styles.note}>
                          {g.lockedNote}
                        </ThemedText>
                      ) : null}
                    </View>
                    {"lockedBadge" in g && g.lockedBadge ? (
                      <Chip label={g.lockedBadge} tone="neutral" />
                    ) : null}
                  </View>
                </Card>
              );
            }
            return (
              <Card
                key={g.id}
                onPress={store ? () => router.push(`/juegos/${g.id}` as any) : undefined}
                accessibilityRole="button"
                accessibilityLabel={g.title}
              >
                <View style={styles.row}>
                  <View style={styles.iconBox}>
                    <g.icon size={24} color={theme.primary} />
                  </View>
                  <View style={styles.tileBody}>
                    <ThemedText variant="bodyMedium" style={styles.tileTitle}>
                      {g.title}
                    </ThemedText>
                    <ThemedText variant="caption">{g.desc}</ThemedText>
                  </View>
                  <ArrowRight size={16} color={theme.primary} />
                </View>
              </Card>
            );
          })}
        </View>
        {!store ? (
          <AvisoSxita pose="leyendo" texto="Preparando el diccionario…" size={96} />
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = crearEstilos(() => ({
  list: { flex: 1 },
  content: {
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  header: { gap: spacing.xs },
  subtitle: { color: theme.muted },
  tiles: { gap: spacing.sm },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  iconBox: {
    width: spacing.xl,
    height: spacing.xl,
    borderRadius: radiusScale.md,
    overflow: "hidden",
    backgroundColor: theme.successSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBoxLocked: {
    overflow: "hidden",
    backgroundColor: theme.border,
  },
  tileBody: {
    flex: 1,
    gap: spacing.xs,
  },
  tileTitle: {
    // Familia sans semibold: patrón de listas de Home (ramp base del
    // variant + familia), sin fontSizes crudos.
    ...type.bodyMedium,
    fontFamily: fonts.sansSemibold,
  },
  note: {
    color: theme.muted,
  },
  pending: { color: theme.muted },
}));