import { nombreCategoria } from "../../categorias";
import { useEffect, useRef, useState } from "react";
import { Linking, Pressable, ScrollView, View, } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Volume2, Heart } from "lucide-react-native";
import { useDb } from "../../db-context";
import { theme, spacing } from "../../theme";
import { crearEstilos } from "../../estilos";
import type { WordRow } from "../../db/types";
import { createAudioPlayer, type AudioPlayer } from "../../audio-player";
import { resolveAudioUri } from "../../audio";
import { resolveIllustrationUri } from "../../illustrations";
import { WordIllustration } from "../../components/word-illustration";
import { Screen, ThemedText, Card, Button, Chip } from "../../components/ui";
import { agruparEscrituras, escrituraDeTerritorio, obtenerFicha, urlTerritorio, type FichaPublica } from "../../ficha-publica";
import { useFormaTerritorio } from "../../buscar/indice";
import { useMiTerritorio } from "../../mi-territorio";
import { SelloIcono } from "../../components/sello-icono";
import { BotonCopiar } from "../../components/boton-copiar";
import { EjemplosFicha, FormasFicha } from "../../components/ficha-extras";
import { usePreferenciaCaja, verForma } from "../../preferencias";

/** Cada palabra arranca de cero: sin mostrar un momento la que se vio antes. */
export default function Ficha() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ContenidoFicha key={String(id)} id={String(id ?? "")} />;
}

function ContenidoFicha({ id }: { id: string }) {
  const { store, favorites, toggleFavorite, pushHistory } = useDb();
  const [word, setWord] = useState<WordRow | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [illustrationSrc, setIllustrationSrc] = useState<string | null>(null);
  const [ficha, setFicha] = useState<FichaPublica | null>(null);
  const [verTerritorios, setVerTerritorios] = useState(false);
  const playerRef = useRef<AudioPlayer | null>(null);
  const loadedRef = useRef(false);
  const otroRef = useRef<AudioPlayer | null>(null);
  const [miTerritorio] = useMiTerritorio(store);
  const [caja] = usePreferenciaCaja(store, "palabras");
  const ver = (t: string) => verForma(t, caja);

  // Forma y audio según «Mi territorio»: si el territorio tiene su forma, se
  // muestra esa y suena su grabación (o ninguna, nunca la de otra forma).
  const terrEsc = escrituraDeTerritorio(ficha, miTerritorio);
  // Mientras llega la ficha (o sin conexión), la misma forma que en las listas.
  const enLista = useFormaTerritorio(store);
  const guardada = !ficha && word ? enLista(word) : null;
  const tituloNasa = terrEsc?.forma ?? guardada?.forma ?? word?.nasaYuwe ?? null;
  const audioUrl = terrEsc
    ? terrEsc.audios?.[0]?.url ?? (terrEsc.forma === word?.nasaYuwe ? word?.audioUrl ?? null : null)
    : guardada
      ? guardada.audioUrl
      : word?.audioUrl ?? null;
  // Si en el territorio que se ve quiere decir otra cosa, se muestra su español.
  const espanol = (terrEsc ?? ficha?.escrituras.find((e) => e.territorioId === "wila"))?.significado ?? guardada?.espanol ?? word?.spanish ?? "";
  const audioPropio = audioUrl !== null && audioUrl === word?.audioUrl;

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

  // Ficha comunitaria (con conexión): sello, otros territorios y temas.
  useEffect(() => {
    let alive = true;
    if (id) void obtenerFicha(String(id)).then((f) => alive && setFicha(f));
    return () => {
      alive = false;
    };
  }, [id]);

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

  // unload sound when word or its audio (territorio) changes
  useEffect(() => {
    return () => {
      unloadPlayer();
      otroRef.current?.unload().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, audioUrl]);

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

  const grupos = ficha ? agruparEscrituras(ficha.escrituras) : { principal: null, otras: [] };
  const principalTerr = ficha?.escrituras.find((e) => e.principal) ?? null;
  const igualEn = grupos.principal?.territorios.filter((t) => t.id !== principalTerr?.territorioId) ?? [];
  const totalOtros = igualEn.length + grupos.otras.reduce((n, g) => n + g.territorios.length, 0);
  const abrir = (url: string) => void Linking.openURL(url).catch(() => {});
  const territorioMostrado = terrEsc ?? principalTerr;
  // Sin forma en el territorio escogido (o en Kwẽe Zi'j si no escogió): se
  // muestra la principal y se dice de qué territorio es (como en la web).
  const terrVisto = miTerritorio ?? "wila";
  const sinForma = !!ficha && !terrEsc && !!principalTerr && principalTerr.territorioId !== terrVisto && !ficha.escrituras.some((e) => e.territorioId === terrVisto);
  const selloVisto = territorioMostrado?.sello ?? ficha?.sello ?? null;

  // Audio de una forma de otro territorio (lista «En otros territorios»).
  const reproducirOtro = async (url: string) => {
    try {
      if (!otroRef.current) otroRef.current = createAudioPlayer();
      await otroRef.current.unload().catch(() => {});
      await otroRef.current.load(url, () => {});
      await otroRef.current.play();
    } catch {
      // sin conexión
    }
  };

  const togglePlay = async () => {
    if (!audioUrl || loading) return;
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
        id: audioPropio ? word.id : `${word.id}-${miTerritorio ?? "t"}`,
        audioUrl,
        audioSha256: audioPropio ? word.audioSha256 ?? null : null,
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
        {/* Entrega 1: Nasa Yuwe como título (con botón de copiar),
            español debajo y sin pronunciación entre corchetes. */}
        {word.nasaYuwe ? (
          <View style={styles.titleBlock}>
            <View style={styles.tituloFila}>
              <ThemedText
                variant="word"
                style={[styles.title, styles.tituloTexto]}
                selectable
                accessibilityLanguage="pbb"
                accessibilityRole="header"
              >
                {tituloNasa ? ver(tituloNasa) : tituloNasa}
              </ThemedText>
              {tituloNasa ? <BotonCopiar texto={ver(tituloNasa)} /> : null}
            </View>
            <ThemedText variant="body" style={styles.subtitle}>
              {espanol}
            </ThemedText>
            {ficha && ficha.glosas.length > 0 ? (
              <ThemedText variant="body" style={styles.small}>También: {ficha.glosas.join(", ")}</ThemedText>
            ) : null}
            {sinForma ? (
              <ThemedText variant="body" style={styles.aviso}>
                Aún no está la escritura de tu territorio; se muestra la de {principalTerr?.territorioCorto ?? principalTerr?.territorio ?? "otro territorio"}.
              </ThemedText>
            ) : null}
            {territorioMostrado?.territorio ? (
              <ThemedText variant="body" style={styles.small} onPress={() => abrir(urlTerritorio(territorioMostrado.territorioId))}>
                Escritura de {territorioMostrado.territorio}
              </ThemedText>
            ) : null}
          </View>
        ) : (
          <ThemedText variant="word" style={styles.title} accessibilityRole="header">
            {word.spanish}
          </ThemedText>
        )}
        {audioUrl ? (
          <Button
            title={loading ? "..." : playing ? "Pausar" : "Reproducir"}
            onPress={togglePlay}
            variant="primary"
            disabled={loading}
            icon={<Volume2 size={20} color={theme.onTint} />}
            style={styles.fullWidth}
          />
        ) : null}
        <View style={styles.chips}>
          {ficha?.categoria || word.category ? <Chip label={nombreCategoria(ficha?.categoria ?? word.category ?? "")} tone="accent" /> : null}
          {selloVisto ? <SelloIcono validado={selloVisto.tipo === "VALIDADO"} territorio={territorioMostrado?.territorioCorto} /> : null}
        </View>
        {word.culturalContext ? (
          <Card>
            <ThemedText variant="body">{word.culturalContext}</ThemedText>
          </Card>
        ) : null}
        {totalOtros > 0 ? (
          <Card>
            <Pressable accessibilityRole="button" onPress={() => setVerTerritorios((v) => !v)}>
              <ThemedText variant="body" style={styles.bold}>
                En otros territorios ({totalOtros}) {verTerritorios ? "▲" : "▼"}
              </ThemedText>
            </Pressable>
            {verTerritorios ? (
              <View style={styles.territorios}>
                {igualEn.length > 0 ? (
                  <ThemedText variant="body">
                    Se escribe igual en: {igualEn.map((t) => t.corto).join(", ")}
                  </ThemedText>
                ) : null}
                {grupos.otras.map((g) => (
                  <View key={g.forma} style={styles.otraFila}>
                    <ThemedText variant="body" style={styles.otraTexto}>
                      <ThemedText variant="body" style={styles.bold}>{g.forma}</ThemedText>
                      {"  "}
                      {g.territorios.map((t) => t.corto).join(", ")}
                    </ThemedText>
                    <SelloIcono validado={g.sello.tipo === "VALIDADO"} territorio={g.territorios.map((t) => t.corto).join(", ")} />
                    {g.audioUrl ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Escuchar ${g.forma}`}
                        onPress={() => void reproducirOtro(g.audioUrl as string)}
                        hitSlop={8}
                      >
                        <Volume2 size={20} color={theme.primary} />
                      </Pressable>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : null}
          </Card>
        ) : null}
        {ficha && ficha.temas.length > 0 ? (
          <View style={styles.chips}>
            {ficha.temas.map((t) => (
              <Chip key={t} label={t} />
            ))}
          </View>
        ) : null}
        <FormasFicha kv={store} fichaId={word.id} verForma={ver} territorio={miTerritorio} />
        <EjemplosFicha kv={store} fichaId={word.id} examples={word.examples} verForma={ver} territorio={miTerritorio} />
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

const styles = crearEstilos(() => ({
  otraFila: { flexDirection: "row", alignItems: "center", gap: 8 },
  otraTexto: { flex: 1 },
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
  tituloFila: { flexDirection: "row", alignItems: "center", gap: 4 },
  tituloTexto: { flexShrink: 1 },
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
  ejemplo: { gap: 2, marginTop: spacing.sm },
  examples: {
    fontStyle: "italic",
  },
  small: { color: theme.muted, fontSize: 14 },
  aviso: { color: theme.terracota, fontSize: 14 },
  chips: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.sm },
  bold: { fontWeight: "600" },
  territorios: { gap: spacing.xs, marginTop: spacing.xs },
}));