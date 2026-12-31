/**
 * Home de Piiyaak: búsqueda → avisos → sugeridas → módulos → resultados.
 *
 * Modo búsqueda: con texto en el campo, el carrusel de sugeridas y los
 * tiles de módulos se ocultan con `display: "none"` (no se desmontan: el
 * TextInput es único y permanente, así el teclado nunca se cierra solo).
 * La FlatList de resultados es hermana del input dentro del mismo
 * KeyboardAvoidingView, con flex:1: ocupa exactamente el espacio entre el
 * input y el teclado. En Android el ajuste lo hace `adjustResize` (sin
 * padding extra, que duplicaría el recorte); en iOS se usa
 * behavior="padding" (iOS no redimensiona la ventana).
 *
 * UpdateNotice y SeedProgress quedan fuera del bloque ocultable: son
 * estado crítico y siguen visibles mientras se busca. La lógica de
 * datos —debounce, palabra del día, sync, semilla, avisos— queda intacta.
 */
import { nombreCategoria } from "../categorias";
import { proponerPalabras } from "../icono-alterno";
import { AvisoSxita, Sxita } from "../components/sxita";
import { useEffect, useState } from "react";
import {
  FlatList,
  Image,
  ScrollView,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  View,
  } from "react-native";
import { AudioLines, BookOpen, BookOpenText, Equal, Gamepad2, GraduationCap, Puzzle, Shapes, Users } from "lucide-react-native";
import { useRouter } from "expo-router";
import { theme, fonts, type, spacing } from "../theme";
import { crearEstilos } from "../estilos";
import { Screen, ThemedText, Card } from "../components/ui";
import { useDb } from "../db-context";
import { EmptyState } from "../components/empty-state";
import { SeedProgress } from "../components/seed-progress";
import { Reveal } from "../components/motion";
import { UpdateNotice } from "../components/update-notice";
import { SearchField } from "../components/search-field";
import type { WordRow } from "../db/types";
import { loadSuggestedWords } from "../db/suggested-words";
import { SuggestedWordsCarousel } from "../components/suggested-words-carousel";
import { ConvocatoriaUdea } from "../components/convocatoria-udea";

/** Módulos del home: ícono lucide + ruta del Tab correspondiente. */
const MODULES = [
  { title: "Diccionario", icon: BookOpen, href: "/explorar" },
  { title: "Juegos", icon: Gamepad2, href: "/juegos" },
  { title: "Cursos", icon: GraduationCap, href: "/cursos" },
  { title: "Sonidos", icon: AudioLines, href: "/sonidos" },
  { title: "Relatos", icon: BookOpenText, href: "/relatos" },
  { title: "Se escriben igual", icon: Equal, href: "/homofonos" },
  { title: "La familia", icon: Users, href: "/familia" },
  { title: "Formar palabras", icon: Puzzle, href: "/formar" },
  { title: "Sufijos y prefijos", icon: Shapes, href: "/piezas" },
] as const;

/** Fondo del home: verde montaña con el rombo de cuatro ventanas, como en la web. */
const HOME_BACKGROUND = {
  source: require("../../assets/images/fondo-rombos.webp"),
};
const CHUMBE = require("../../assets/images/chumbe.webp");

export default function Inicio() {
  const { store, ready, sync, lastSync, seedState, retrySeed, continueTextOnly, updateAvailable, acceptUpdate, dismissUpdate } = useDb();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<WordRow[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [suggested, setSuggested] = useState<WordRow[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Con texto hay modo búsqueda (oculta home, muestra lista). Con 2+
  // caracteres además se consulta, con debounce de 250ms. `isSearching`
  // distingue "consulta en vuelo" de "resolvió vacía" para no parpadear
  // "Sin resultados" mientras se escribe.
  useEffect(() => {
    let alive = true;
    if (!store || q.trim().length < 2) {
      setResults([]);
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    const t = setTimeout(async () => {
      const r = await store.search(q.trim(), 20);
      if (alive) {
        setResults(r);
        setIsSearching(false);
      }
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q, store]);

  // Palabras sugeridas (cálculo local, determinista por fecha).
  // Se re-resuelve cuando cambia lastSync: tras un sync el vocabulario
  // puede traer ids nuevos.
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!store) return;
      const today = new Date().toISOString().slice(0, 10);
      try {
        const words = await loadSuggestedWords(store, today);
        if (alive) setSuggested(words);
        proponerPalabras(words.map((w) => w.spanish));
      } catch {
        // offline sin caché: no hay palabras sugeridas
      }
    })();
    return () => {
      alive = false;
    };
  }, [store, lastSync]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await sync();
    } finally {
      setRefreshing(false);
    }
  };

  const handleClear = () => {
    setQ("");
  };

  const handleCancel = () => {
    setQ("");
    Keyboard.dismiss();
  };

  const searchMode = q.trim().length > 0;
  const queryActive = q.trim().length >= 2;

  return (
    <Screen background={HOME_BACKGROUND}>
      <KeyboardAvoidingView
        style={styles.avoider}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Franja de chumbe bajo el encabezado: decorativa. */}
        <Image
          testID="home-chumbe"
          source={CHUMBE}
          style={styles.chumbe}
          resizeMode="cover"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
        <View testID="search-header" style={styles.searchHeader}>
          <SearchField
            value={q}
            onChangeText={setQ}
            onClear={handleClear}
            onCancel={handleCancel}
            searchMode={searchMode}
            onPhoto
          />
        </View>
        {updateAvailable ? (
          <View style={styles.notices}>
            <UpdateNotice
              update={updateAvailable}
              onDownload={() => {
                void acceptUpdate();
              }}
              onLater={dismissUpdate}
            />
          </View>
        ) : null}
        {seedState ? (
          <View style={styles.notices}>
            <SeedProgress state={seedState} onRetry={retrySeed} onTextOnly={continueTextOnly} />
          </View>
        ) : !ready ? (
          <View style={styles.notices}>
            <AvisoSxita pose="leyendo" texto="Preparando el diccionario sin conexión…" size={96} sobreFoto />
          </View>
        ) : null}
        {/* Sin búsqueda, el inicio se desplaza: con letra grande los módulos no caben en la pantalla. */}
        {/* Se ocultan los contenedores, no las listas: en Android, una lista con
            «desliza para actualizar» oculta con display none sigue ocupando su mitad. */}
        <View testID="home-scroll" style={[styles.panel, searchMode ? styles.hidden : null]}>
        <ScrollView
          style={styles.homeScroll}
          contentContainerStyle={styles.homeScrollContent}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={theme.montana} colors={[theme.montana]} />
          }
        >
        <View
          testID="home-sugeridas"
          style={styles.homeBlock}
        >
          {suggested.length > 0 ? (
            <Reveal delay={0}>
              <View>
                <ThemedText variant="caption" style={[styles.wodLabel, styles.onPhoto]}>
                  Palabras sugeridas
                </ThemedText>
                <SuggestedWordsCarousel
                  words={suggested}
                  onPressWord={(id) => router.push({ pathname: "/ficha/[id]", params: { id } })}
                />
              </View>
            </Reveal>
          ) : null}
        </View>
        <View
          testID="home-modulos"
          style={styles.homeBlock}
        >
          <Reveal delay={80}>
            <View style={styles.tiles}>
              {MODULES.map((modulo) => (
                <Card key={modulo.href} onPress={() => router.push(modulo.href)} style={styles.tile}>
                  <modulo.icon size={26} color={theme.primary} />
                  <ThemedText variant="label" style={styles.tileLabel} numberOfLines={2}>
                    {modulo.title}
                  </ThemedText>
                </Card>
              ))}
            </View>
          </Reveal>
          <Reveal delay={120}>
            <ConvocatoriaUdea />
          </Reveal>
        </View>
        </ScrollView>
        </View>
        <View testID="home-resultados" style={[styles.panel, searchMode ? null : styles.hidden]}>
        <FlatList
          testID="lista-resultados"
          data={results}
          keyExtractor={(w) => w.id}
          style={styles.list}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            queryActive ? (
              isSearching ? (
                <View style={styles.status}>
                  <ThemedText variant="body" style={[styles.muted, styles.onPhoto]}>
                    Buscando…
                  </ThemedText>
                </View>
              ) : results.length === 0 ? (
                <EmptyState message="Sin resultados" icon={<Sxita pose="pensando" size={110} />} tone="onPhoto" />
              ) : null
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={theme.montana}
              colors={[theme.montana]}
            />
          }
          renderItem={({ item }) => (
            <Card onPress={() => router.push({ pathname: "/ficha/[id]", params: { id: item.id } })}>
              <View style={styles.rowBody}>
                <ThemedText variant="bodyMedium" style={styles.rowTitle}>
                  {item.spanish}
                </ThemedText>
                <ThemedText variant="body" style={styles.rowNy}>
                  {item.nasaYuwe}
                </ThemedText>
                {item.category ? <ThemedText variant="caption">{nombreCategoria(item.category)}</ThemedText> : null}
              </View>
            </Card>
          )}
        />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = crearEstilos(() => ({
  avoider: { flex: 1 },
  chumbe: { width: "100%", height: 20 },
  searchHeader: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  notices: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  homeBlock: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  panel: { flex: 1 },
  hidden: { display: "none" },
  homeScroll: { flex: 1 },
  homeScrollContent: { paddingBottom: spacing.xl },
  wodLabel: { textTransform: "uppercase" },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  tile: {
    flexBasis: "30%",
    flexGrow: 1,
    alignItems: "center",
    gap: spacing.xs,
    paddingVertical: spacing.md,
  },
  tileLabel: { textAlign: "center" },
  muted: { color: theme.muted, textAlign: "center" },
  onPhoto: { color: theme.onTint },
  list: { flex: 1 },
  listContent: {
    flexGrow: 1,
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
  },
  status: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
  },
  rowBody: { gap: spacing.xs },
  rowTitle: {
    // Título de resultado en serif: token base del ramp + familia serif
    // de contenido (regla web). Sin fontSizes crudos.
    ...type.bodyMedium,
    fontFamily: fonts.serifSemibold,
  },
  rowNy: { ...type.body, color: theme.primary },
}));
