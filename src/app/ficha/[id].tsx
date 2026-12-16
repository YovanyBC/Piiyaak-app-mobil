import { useEffect, useRef, useState } from "react";
import { ScrollView, View, StyleSheet } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Volume2, Heart } from "lucide-react-native";
import { useDb } from "../../db-context";
import { theme, spacing } from "../../theme";
import type { WordRow } from "../../db/types";
import { createAudioPlayer, type AudioPlayer } from "../../audio-player";
import { resolveAudioUri } from "../../audio";
import { resolveIllustrationUri } from "../../illustrations";
import { WordIllustration } from "../../components/word-illustration";
import { Screen, ThemedText, Card, Button, Chip } from "../../components/ui";

export default function Ficha() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { store, favorites, toggleFavorite, pushHistory } = useDb();
  const [word, setWord] = useState<WordRow | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [illustrationSrc, setIllustrationSrc] = useState<string | null>(null);
  const playerRef = useRef<AudioPlayer | null>(null);
  const loadedRef = useRef(false);

  const getPlayer = (): AudioPlayer => {
    if (!playerRef.current) playerRef.current = createAudioPlayer();
    return playerRef.current;
  };

  const unloadPlayer = () => {
    loadedRef.current = false;
    setPlaying(false);
    const player = playerRef.current;
    if (player) player.unload().catch(() => {});
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!store || !id) return;
      const w = await store.getById(String(id));
      if (alive && w) {
        setWord(w);
        pushHistory(w);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, id]);

  useEffect(() => {
    return () => {
      unloadPlayer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!word?.illustrationUrl) {
        setIllustrationSrc(null);
        return;
      }
      // Doble lookup por contenido (B3-03): cache → heredado → remoto.
      const uri = await resolveIllustrationUri({
        id: word.id,
        illustrationUrl: word.illustrationUrl,
        illustrationSha256: word.illustrationSha256 ?? null,
      });
      if (alive) {
        setIllustrationSrc(uri);
      }
    })();
    return () => {
      alive = false;
    };
  }, [word]);

  // unload sound when word changes
  useEffect(() => {
    return () => {
      unloadPlayer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!word) {
    return (
      <Screen>
        <View style={styles.loading}>
          <ThemedText variant="body" style={styles.muted}>
            Cargando ficha...
          </ThemedText>
        </View>
      </Screen>
    );
  }

  const isFav = favorites.includes(word.id);

  const togglePlay = async () => {
    if (!word.audioUrl || loading) return;
    const player = getPlayer();
    if (loadedRef.current) {
      if (playing) {
        await player.pause();
        setPlaying(false);
      } else {
        await player.seekTo(0);
        await player.play();
        setPlaying(true);
      }
      return;
    }
    setLoading(true);
    try {
      const uri = await resolveAudioUri({
        id: word.id,
        audioUrl: word.audioUrl,
        audioSha256: word.audioSha256 ?? null,
      });
      await player.load(uri, () => setPlaying(false));
      loadedRef.current = true;
      await player.play();
      setPlaying(true);
    } catch {
      // offline sin caché: no hay audio
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
      >
        <WordIllustration url={illustrationSrc} alt={word.spanish} />
        {/* Entrega 1: Nasa Yuwe como título (mantener pulsado para copiar),
            español debajo y sin pronunciación entre corchetes. */}
        {word.nasaYuwe ? (
          <View style={styles.titleBlock}>
            <ThemedText
              variant="word"
              style={styles.title}
              selectable
              accessibilityLanguage="pbb"
              accessibilityRole="header"
            >
              {word.nasaYuwe}
            </ThemedText>
            <ThemedText variant="body" style={styles.subtitle}>
              {word.spanish}
            </ThemedText>
          </View>
        ) : (
          <ThemedText variant="word" style={styles.title} accessibilityRole="header">
            {word.spanish}
          </ThemedText>
        )}
        {word.audioUrl ? (
          <Button
            title={loading ? "..." : playing ? "Pausar" : "Reproducir"}
            onPress={togglePlay}
            variant="primary"
            disabled={loading}
            icon={<Volume2 size={20} color={theme.onTint} />}
            style={styles.fullWidth}
          />
        ) : null}
        {word.category ? <Chip label={word.category} tone="accent" /> : null}
        {word.culturalContext ? (
          <Card>
            <ThemedText variant="body">{word.culturalContext}</ThemedText>
          </Card>
        ) : null}
        {word.examples ? (
          <ThemedText variant="body" style={styles.examples}>
            Ejemplos: {word.examples}
          </ThemedText>
        ) : null}
        <Button
          title={isFav ? "En favoritas" : "Guardar en favoritas"}
          onPress={() => toggleFavorite(word)}
          variant="secondary"
          icon={
            <Heart
              size={20}
              color={theme.primary}
              fill={isFav ? theme.primary : "transparent"}
            />
          }
          style={styles.fullWidth}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  muted: { color: theme.muted },
  titleBlock: { gap: 2 },
  title: {
    color: theme.primary,
  },
  subtitle: {
    color: theme.muted,
    fontSize: 18,
  },
  fullWidth: {
    width: "100%",
  },
  examples: {
    fontStyle: "italic",
  },
});