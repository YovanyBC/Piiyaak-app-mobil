import { nombreCategoria } from "../categorias";
import { useEffect, useState } from "react";
import {
  Dimensions,
  FlatList,
  Image,
  View,
  } from "react-native";
import { theme, type, radiusScale, spacing, fonts } from "../theme";
import { crearEstilos } from "../estilos";
import { Card, Chip, ThemedText } from "./ui";
import { resolveIllustrationUri } from "../illustrations";
import type { WordRow } from "../db/types";

export interface SuggestedWordsCarouselProps {
  words: WordRow[];
  onPressWord: (id: string) => void;
  /** Forma según «Mi territorio»; sin esto, la de la palabra. */
  forma?: (w: WordRow) => string;
}

/** Primera letra (con su tilde o virgulilla) para las palabras sin ilustración. */
export function inicial(palabra: string): string {
  const letras = [...(palabra ?? "").normalize("NFC").replace(/^[^\p{L}]+/u, "")]
  return (letras[0] ?? "?").toLocaleUpperCase("es")
}

const SCREEN_WIDTH = Dimensions.get("window").width;
const ITEM_WIDTH = Math.round(SCREEN_WIDTH * 0.85);

export function SuggestedWordsCarousel({
  words,
  onPressWord,
  forma = (w) => w.nasaYuwe,
}: SuggestedWordsCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [illustrations, setIllustrations] = useState<Record<string, string | null>>({});
  const [fallidas, setFallidas] = useState<Record<string, true>>({});

  useEffect(() => {
    let alive = true;
    (async () => {
      const next: Record<string, string | null> = {};
      await Promise.all(
        words.map(async (w) => {
          if (!w.illustrationUrl) {
            next[w.id] = null;
            return;
          }
          // Paquete del APK, caché descargada o, si no, la imagen en internet.
          try {
            next[w.id] = await resolveIllustrationUri({
              id: w.id,
              illustrationUrl: w.illustrationUrl,
              illustrationSha256: w.illustrationSha256 ?? null,
            });
          } catch {
            next[w.id] = w.illustrationUrl;
          }
        })
      );
      if (alive) setIllustrations(next);
    })();
    return () => {
      alive = false;
    };
  }, [words]);

  if (words.length === 0) return null;

  return (
    <View style={styles.container}>
      <FlatList
        data={words}
        keyExtractor={(w) => w.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        snapToInterval={ITEM_WIDTH}
        decelerationRate="fast"
        contentContainerStyle={styles.listContent}
        onMomentumScrollEnd={(e) => {
          const idx = Math.round(e.nativeEvent.contentOffset.x / (ITEM_WIDTH + spacing.md));
          setActiveIndex(Math.max(0, Math.min(words.length - 1, idx)));
        }}
        renderItem={({ item }) => {
          const uri = illustrations[item.id];
          const hasImage = !!uri && !fallidas[item.id];
          return (
            <View style={[styles.item, { width: ITEM_WIDTH }]}>
              <Card
                onPress={() => onPressWord(item.id)}
                accessibilityRole="button"
                style={styles.card}
              >
                <View style={styles.illustrationBox}>
                  {hasImage ? (
                    <Image
                      source={{ uri: uri as string }}
                      style={styles.image}
                      resizeMode="contain"
                      accessibilityLabel={item.spanish}
                      onError={() => setFallidas((f) => ({ ...f, [item.id]: true }))}
                    />
                  ) : (
                    // Sin ilustración: la primera letra de la palabra, como en la web.
                    <View style={styles.placeholder} testID="sugerida-sin-ilustracion">
                      <ThemedText style={styles.inicial}>{inicial(forma(item))}</ThemedText>
                    </View>
                  )}
                </View>
                <ThemedText variant="word" style={styles.nasaYuwe}>
                  {forma(item)}
                </ThemedText>
                <ThemedText variant="body" style={styles.spanish}>
                  {item.spanish}
                </ThemedText>
                {item.category ? <Chip label={nombreCategoria(item.category)} tone="accent" /> : null}
              </Card>
            </View>
          );
        }}
      />
      {words.length > 1 ? (
        <View style={styles.dots}>
          {words.map((w, i) => (
            <View
              key={w.id}
              style={[styles.dot, i === activeIndex ? styles.dotActive : null]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = crearEstilos(() => ({
  container: { gap: spacing.sm },
  listContent: { paddingHorizontal: spacing.xs },
  item: { marginRight: spacing.md },
  card: { gap: spacing.xs },
  illustrationBox: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: radiusScale.sm,
    overflow: "hidden",
    backgroundColor: theme.background,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  image: { width: "100%", height: "100%" },
  placeholder: { flex: 1, width: "100%", justifyContent: "center", alignItems: "center", backgroundColor: theme.crema },
  inicial: { fontFamily: fonts.serifSemibold, fontSize: 64, lineHeight: 76, color: theme.primary },
  nasaYuwe: { ...type.word, fontSize: 24, lineHeight: 30 },
  spanish: { color: theme.muted },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radiusScale.full,
    backgroundColor: "rgba(255, 255, 255, 0.7)",
  },
  dotActive: {
    width: 16,
    backgroundColor: theme.amarilloTierra,
  },
}));
