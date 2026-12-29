/**
 * Formar palabras: elige un verbo, quién y cuándo, y se arma la palabra pieza
 * por pieza con el motor de gramática (Kwẽe Zi'j). El motor va dentro de la
 * app; solo la lista de verbos se descarga (y queda guardada).
 */
import { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useDb } from "../db-context";
import { theme, spacing } from "../theme";
import { Screen, ThemedText, Card, Chip } from "../components/ui";
import { verbos as cargarVerbos, type VerboWeb } from "../contenido-web";
import { armar } from "../gramatica/armar";


const PERSONAS = [["1s", "yo"], ["2s", "tú"], ["3s", "él / ella"], ["1p", "nosotros"], ["2p", "ustedes"], ["3p", "ellos / ellas"]] as const;
const TIEMPOS = [["", "presente"], ["D1", "hace poco"], ["D2", "hace un tiempo"], ["D3", "hace mucho"], ["FUT", "futuro"]] as const;
const MODOS = [["", "decir algo"], ["IMP", "orden"], ["PROH", "prohibir"], ["EXH", "invitar"]] as const;
const PIEZA: Record<string, string> = {
  RAÍZ: "raíz", "IMP+RAÍZ": "orden + raíz", NEG: "negación", VOL: "querer", IMP: "orden", PROH: "prohibición", EXH: "invitación",
  FUT: "futuro", D1: "pasado cercano", D2: "pasado", D3: "pasado lejano", FACT: "hacer que", NOM: "el que / lo que",
};
const nombrePieza = (g: string) => PIEZA[g] ?? (/^(1S|2S|3S|1P|2P|3P)/.test(g) ? "persona" : g);

export default function Formar() {
  const { store } = useDb();
  const [verbos, setVerbos] = useState<VerboWeb[] | null>(null);
  const [verboId, setVerboId] = useState("");
  const [persona, setPersona] = useState("3s");
  const [tiempo, setTiempo] = useState("");
  const [modo, setModo] = useState("");
  const [neg, setNeg] = useState(false);
  const [querer, setQuerer] = useState(false);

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

  const verbo = verbos?.find((v) => v.id === verboId);
  const res = useMemo(() => (verbo ? armar(verbo, { persona, tiempo, modo, neg, querer }) : null), [verbo, persona, tiempo, modo, neg, querer]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText variant="title">Formar palabras</ThemedText>
        <ThemedText variant="body" style={styles.muted}>
          Ayuda para aprender, hecha por el equipo PIIYAAK y pendiente de revisión: si un hablante lo dice distinto, vale lo que dice el hablante.
        </ThemedText>
        {verbos === null ? <ThemedText style={styles.muted}>Cargando verbos…</ThemedText> : null}
        {verbos?.length === 0 ? <ThemedText style={styles.muted}>Conéctate a internet para descargar los verbos.</ThemedText> : null}
        {verbos && verbos.length > 0 ? (
          <Card style={styles.gap}>
            <ThemedText variant="bodyMedium">Verbo</ThemedText>
            <View style={styles.chips}>
              {verbos.map((v) => (
                <Chip key={v.id} label={`${v.spanish} · ${v.forma}`} selected={v.id === verboId} onPress={() => setVerboId(v.id)} />
              ))}
            </View>
            <ThemedText variant="bodyMedium">Para</ThemedText>
            <View style={styles.chips}>
              {MODOS.map(([k, n]) => (
                <Chip key={k} label={n} selected={modo === k} onPress={() => setModo(k)} />
              ))}
            </View>
            {!modo ? (
              <>
                <ThemedText variant="bodyMedium">¿Quién?</ThemedText>
                <View style={styles.chips}>
                  {PERSONAS.map(([k, n]) => (
                    <Chip key={k} label={n} selected={persona === k} onPress={() => setPersona(k)} />
                  ))}
                </View>
                <ThemedText variant="bodyMedium">¿Cuándo?</ThemedText>
                <View style={styles.chips}>
                  {TIEMPOS.map(([k, n]) => (
                    <Chip key={k} label={n} selected={tiempo === k} onPress={() => setTiempo(k)} />
                  ))}
                </View>
                <View style={styles.chips}>
                  <Chip label="Negación (no)" selected={neg} onPress={() => setNeg((x) => !x)} />
                  <Chip label="Querer (-wẽ)" selected={querer} onPress={() => setQuerer((x) => !x)} />
                </View>
              </>
            ) : null}
          </Card>
        ) : null}
        {res ? (
          <Card style={styles.resultado}>
            <ThemedText variant="word" style={styles.palabra} accessibilityLanguage="pbb" selectable>
              {res.forma}
            </ThemedText>
            <View style={styles.chips}>
              {res.morfemas
                .filter((m) => m.f && m.f !== "ø")
                .map((m, i) => (
                  <View key={i} style={styles.pieza}>
                    <ThemedText variant="bodyMedium">{m.f}</ThemedText>
                    <ThemedText variant="body" style={styles.pie}>{nombrePieza(m.g)}</ThemedText>
                  </View>
                ))}
            </View>
            {res.reglas.map((r, i) => (
              <ThemedText key={i} variant="body" style={styles.pie}>
                • {r}
              </ThemedText>
            ))}
            {res.avisos.length ? <ThemedText variant="body" style={styles.aviso}>{res.avisos.join(" ")}</ThemedText> : null}
          </Card>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md, padding: spacing.md, paddingBottom: spacing.xl },
  muted: { color: theme.muted },
  pie: { color: theme.muted, fontSize: 12 },
  aviso: { color: theme.terracota, fontSize: 12 },
  gap: { gap: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  resultado: { gap: spacing.xs, backgroundColor: theme.crema },
  palabra: { color: theme.primary },
  pieza: { backgroundColor: theme.card, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, alignItems: "center" },
});
