/** Memoria: voltea dos cartas y encuentra cada palabra con su traducción. */
import { AvisoSxita } from "../../components/sxita";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { RefreshCw } from "lucide-react-native";
import { useDb } from "../../db-context";
import { theme, fonts, spacing, radiusScale } from "../../theme";
import { crearEstilos } from "../../estilos";
import { Screen, ThemedText, Button, Chip } from "../../components/ui";
import { pickGameWords } from "../../lib/game-words";
import { shuffle } from "../../lib/game-random";
import { armarMazo, esPareja, type CartaMemoria } from "../../lib/memoria";

const PAREJAS = 6;

export default function Memoria() {
  const { store } = useDb();
  const [mazo, setMazo] = useState<CartaMemoria[]>([]);
  const [abiertas, setAbiertas] = useState<string[]>([]);
  const [hechas, setHechas] = useState<Set<string>>(new Set());
  const [intentos, setIntentos] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cargar = async () => {
    if (!store) return;
    const pool = await pickGameWords(store, { count: PAREJAS });
    const vistos = new Set<string>();
    const unicas = pool.filter((w) => {
      const k = `${w.spanish}|${w.nasaYuwe}`.toLowerCase();
      if (vistos.has(k)) return false;
      vistos.add(k);
      return true;
    });
    setMazo(armarMazo(unicas.slice(0, PAREJAS), shuffle));
    setAbiertas([]);
    setHechas(new Set());
    setIntentos(0);
  };

  useEffect(() => {
    void cargar();
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store]);

  const tocar = (c: CartaMemoria) => {
    if (hechas.has(c.wordId) || abiertas.includes(c.key) || abiertas.length >= 2) return;
    const nuevas = [...abiertas, c.key];
    setAbiertas(nuevas);
    if (nuevas.length < 2) return;
    setIntentos((n) => n + 1);
    const [a, b] = nuevas.map((k) => mazo.find((x) => x.key === k)!);
    if (a && b && esPareja(a, b)) {
      setHechas((prev) => new Set(prev).add(a.wordId));
      setAbiertas([]);
    } else {
      timer.current = setTimeout(() => setAbiertas([]), 900);
    }
  };

  const total = mazo.length / 2;
  const terminado = total > 0 && hechas.size === total;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText variant="title">Memoria</ThemedText>
        <ThemedText variant="body" style={styles.muted}>
          Voltea dos cartas: encuentra cada palabra en Nasa Yuwe con su significado en español.
        </ThemedText>
        <View style={styles.estado}>
          <ThemedText variant="caption">Intentos: {intentos}</ThemedText>
          <ThemedText variant="caption">
            Parejas: {hechas.size} de {total}
          </ThemedText>
          {terminado ? <Chip label="¡Completado!" tone="success" /> : null}
        </View>
        {mazo.length === 0 ? <AvisoSxita pose="leyendo" texto="Preparando el diccionario…" /> : null}
        <View style={styles.tablero}>
          {mazo.map((c) => {
            const visible = hechas.has(c.wordId) || abiertas.includes(c.key);
            return (
              <Pressable
                key={c.key}
                accessibilityRole="button"
                accessibilityLabel={visible ? c.texto : "Carta boca abajo"}
                onPress={() => tocar(c)}
                style={[styles.carta, visible && styles.cartaAbierta, hechas.has(c.wordId) && styles.cartaHecha]}
              >
                {visible ? (
                  <ThemedText style={[styles.cartaTexto, c.lado === "nasa" && styles.nasa]} numberOfLines={3}>
                    {c.texto}
                  </ThemedText>
                ) : (
                  <ThemedText style={styles.dorso}>?</ThemedText>
                )}
              </Pressable>
            );
          })}
        </View>
        <Button title="Otra partida" variant="secondary" icon={<RefreshCw size={18} color={theme.primary} />} onPress={() => void cargar()} />
      </ScrollView>
    </Screen>
  );
}

const styles = crearEstilos(() => ({
  content: { gap: spacing.md, padding: spacing.md, paddingBottom: spacing.xl },
  muted: { color: theme.muted },
  estado: { flexDirection: "row", gap: spacing.md, alignItems: "center", flexWrap: "wrap" },
  tablero: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, justifyContent: "space-between" },
  carta: {
    width: "31%",
    aspectRatio: 0.85,
    borderRadius: radiusScale.md,
    backgroundColor: theme.montana,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xs,
  },
  cartaAbierta: { backgroundColor: theme.card, borderWidth: 1, borderColor: theme.border },
  cartaHecha: { backgroundColor: theme.successSoft, borderColor: theme.success },
  cartaTexto: { textAlign: "center", fontFamily: fonts.sansMedium, fontSize: 15, lineHeight: 20, color: theme.text },
  nasa: { fontFamily: fonts.serifSemibold, color: theme.primary },
  dorso: { fontFamily: fonts.serifBold, fontSize: 28, lineHeight: 34, color: theme.amarilloTierra },
}));
