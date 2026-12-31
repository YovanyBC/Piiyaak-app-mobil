/**
 * Formar palabras: elige un verbo, quién y cuándo, y se arma la palabra pieza
 * por pieza con el motor de gramática (Kwẽe Zi'j). El motor va dentro de la
 * app; solo la lista de verbos se descarga (y queda guardada).
 */
import { useEffect, useMemo, useState } from "react";
import { Linking, ScrollView, View } from "react-native";
import { useDb } from "../db-context";
import { theme, spacing } from "../theme";
import { crearEstilos } from "../estilos";
import { Screen, ThemedText, Card, Chip } from "../components/ui";
import { verbos as cargarVerbos, type VerboWeb } from "../contenido-web";
import { armar } from "../gramatica/armar";
import { ASPECTOS_KWE, PERSONAS_KWE, TIEMPOS_KWE, type Aspecto, type Persona, type Tiempo } from "../gramatica/verbos-kwe";

const MODOS = [["", "decir algo"], ["IMP", "orden"], ["PROH", "prohibir"], ["EXH", "invitar"]] as const;
const URL_REGLAS = "https://piiyaak.com/gramatica/verbos";

export default function Formar() {
  const { store } = useDb();
  const [verbos, setVerbos] = useState<VerboWeb[] | null>(null);
  const [verboId, setVerboId] = useState("");
  const [persona, setPersona] = useState<Persona>("3s");
  const [aspecto, setAspecto] = useState<Aspecto>("CUMPLIDA");
  const [tiempo, setTiempo] = useState<Tiempo>("");
  const [pues, setPues] = useState(false);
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
  const desc = verbo?.claseVerbo === "DESCRIPTIVO";
  const conTiempo = !querer && aspecto === "CUMPLIDA";
  const res = useMemo(
    () => (verbo ? armar(verbo, { persona, aspecto, tiempo, modo, neg, querer, pues }) : null),
    [verbo, persona, aspecto, tiempo, modo, neg, querer, pues]
  );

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
                  {PERSONAS_KWE.map(([k, n]) => (
                    <Chip key={k} label={n} selected={persona === k} onPress={() => setPersona(k)} />
                  ))}
                </View>
                {!querer ? (
                  <>
                    <ThemedText variant="bodyMedium">¿Cómo ocurre?</ThemedText>
                    <View style={styles.chips}>
                      {ASPECTOS_KWE.map(([k, n]) => (
                        <Chip key={k} label={k === "CUMPLIDA" && desc ? "ahora (descriptivo)" : n} selected={aspecto === k} onPress={() => setAspecto(k)} />
                      ))}
                    </View>
                  </>
                ) : null}
                {conTiempo ? (
                  <>
                    <ThemedText variant="bodyMedium">¿Cuándo?</ThemedText>
                    <View style={styles.chips}>
                      {TIEMPOS_KWE.map(([k, n]) => (
                        <Chip key={k || "ahora"} label={n} selected={tiempo === k} onPress={() => setTiempo(k)} />
                      ))}
                    </View>
                  </>
                ) : null}
                <View style={styles.chips}>
                  <Chip label="Negación (no)" selected={neg} onPress={() => setNeg((x) => !x)} />
                  <Chip label="Querer (-wẽe)" selected={querer} onPress={() => setQuerer((x) => !x)} />
                  <Chip label="Pues (-tx)" selected={pues} onPress={() => setPues((x) => !x)} />
                </View>
              </>
            ) : null}
          </Card>
        ) : null}
        {res && !res.forma && res.avisos.length ? <ThemedText variant="body" style={styles.aviso}>{res.avisos.join(" ")}</ThemedText> : null}
        {res && res.forma ? (
          <Card style={styles.resultado}>
            <ThemedText variant="word" style={styles.palabra} accessibilityLanguage="pbb" selectable>
              {res.forma}
            </ThemedText>
            <View style={styles.chips}>
              {res.piezas
                .map((m, i) => (
                  <View key={i} style={styles.pieza}>
                    <ThemedText variant="bodyMedium">{m.f}</ThemedText>
                    <ThemedText variant="body" style={styles.pie}>{m.g}</ThemedText>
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
  pie: { color: theme.muted, fontSize: 12 },
  aviso: { color: theme.terracota, fontSize: 12 },
  gap: { gap: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  resultado: { gap: spacing.xs, backgroundColor: theme.crema },
  palabra: { color: theme.primary },
  enlace: { color: theme.primary, textDecorationLine: "underline" },
  pieza: { backgroundColor: theme.card, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, alignItems: "center" },
}));
