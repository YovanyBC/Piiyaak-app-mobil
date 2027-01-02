/**
 * Formar palabras: se busca un verbo y se ven todas sus formas, cada una
 * parte por parte. Son las mismas de la ficha: las arma la web con las reglas
 * y quedan guardadas para verlas sin conexión.
 */
import { useEffect, useMemo, useState } from "react";
import { Linking, ScrollView, TextInput, View } from "react-native";
import { useDb } from "../db-context";
import { theme, spacing } from "../theme";
import { crearEstilos } from "../estilos";
import { Screen, ThemedText, Card, Chip } from "../components/ui";
import { FormasFicha } from "../components/ficha-extras";
import { verbos as cargarVerbos, type VerboWeb } from "../contenido-web";
import { useMiTerritorio } from "../mi-territorio";
import { claveBusqueda } from "../normalize";
import { usePreferenciaCaja, verForma } from "../preferencias";

const URL_REGLAS = "https://piiyaak.com/gramatica/verbos";
const MAXIMO = 12;

export default function Formar() {
  const { store } = useDb();
  const [verbos, setVerbos] = useState<VerboWeb[] | null>(null);
  const [verboId, setVerboId] = useState("");
  const [q, setQ] = useState("");
  const [territorio] = useMiTerritorio(store);
  const [caja] = usePreferenciaCaja(store, "palabras");

  useEffect(() => {
    let vivo = true;
    if (store)
      void cargarVerbos(store).then((r) => {
        if (!vivo) return;
        setVerbos(r.verbos);
        setVerboId((v) => v || r.verbos[0]?.id || "");
      });
    return () => {
      vivo = false;
    };
  }, [store]);

  const k = claveBusqueda(q);
  const hallados = useMemo(() => (verbos ?? []).filter((v) => !k || claveBusqueda(v.spanish).includes(k) || claveBusqueda(v.forma).includes(k)), [verbos, k]);
  const verbo = verbos?.find((v) => v.id === verboId);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ThemedText variant="title">Formar palabras</ThemedText>
        {verbos === null ? <ThemedText style={styles.muted}>Cargando verbos…</ThemedText> : null}
        {verbos?.length === 0 ? <ThemedText style={styles.muted}>Conéctate a internet para descargar los verbos.</ThemedText> : null}
        {verbos && verbos.length > 0 ? (
          <Card style={styles.gap}>
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="Busca un verbo: dormir, piiy…"
              placeholderTextColor={theme.muted}
              accessibilityLabel="Buscar un verbo"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.buscar}
            />
            <View style={styles.chips}>
              {hallados.slice(0, MAXIMO).map((v) => (
                <Chip key={v.id} label={`${v.spanish} · ${v.forma}`} selected={v.id === verboId} onPress={() => setVerboId(v.id)} />
              ))}
            </View>
            {hallados.length === 0 ? <ThemedText style={styles.muted}>No hay un verbo así.</ThemedText> : null}
            {hallados.length > MAXIMO ? <ThemedText variant="caption">{`${hallados.length - MAXIMO} más: escribe para encontrarlos.`}</ThemedText> : null}
          </Card>
        ) : null}
        {verbo ? (
          <>
            <View>
              <ThemedText variant="word" style={styles.palabra} accessibilityLanguage="pbb">
                {verForma(verbo.forma, caja)}
              </ThemedText>
              <ThemedText style={styles.muted}>{verbo.spanish}</ThemedText>
            </View>
            <FormasFicha key={verbo.id} kv={store} fichaId={verbo.id} verForma={(t) => verForma(t, caja)} territorio={territorio} abierta />
          </>
        ) : null}
        <ThemedText variant="body" style={styles.enlace} onPress={() => void Linking.openURL(URL_REGLAS)} accessibilityRole="link">
          {"Cómo se forman los verbos en Kwẽe Zi'j →"}
        </ThemedText>
      </ScrollView>
    </Screen>
  );
}

const styles = crearEstilos(() => ({
  content: { gap: spacing.md, padding: spacing.md, paddingBottom: spacing.xl },
  muted: { color: theme.muted },
  gap: { gap: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  buscar: { minHeight: 44, borderWidth: 1, borderColor: theme.border, borderRadius: 10, paddingHorizontal: spacing.md, color: theme.text, backgroundColor: theme.card },
  palabra: { color: theme.primary },
  enlace: { color: theme.primary, textDecorationLine: "underline" },
}));
