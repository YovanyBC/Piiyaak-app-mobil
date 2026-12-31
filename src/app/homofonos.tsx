/**
 * Homófonos: palabras que se escriben igual en Nasa Yuwe y significan cosas
 * distintas. Se calculan con el diccionario guardado (sin red).
 */
import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { useDb } from "../db-context";
import { theme, spacing, minHit } from "../theme";
import { crearEstilos } from "../estilos";
import { Screen, ThemedText, Card } from "../components/ui";
import { agruparHomofonos, type GrupoHomofono } from "../lib/homofonos";
import type { WordRow } from "../db/types";

export default function Homofonos() {
  const { store } = useDb();
  const router = useRouter();
  const [grupos, setGrupos] = useState<GrupoHomofono<WordRow>[] | null>(null);

  useEffect(() => {
    let vivo = true;
    (async () => {
      if (!store) return;
      const todas = await store.listAZ(null, 10000, 0);
      if (vivo) setGrupos(agruparHomofonos(todas));
    })();
    return () => {
      vivo = false;
    };
  }, [store]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText variant="title">Se escriben igual</ThemedText>
        <ThemedText variant="body" style={styles.muted}>
          En Nasa Yuwe algunas palabras se escriben igual pero significan cosas distintas. El sentido lo da la frase.
        </ThemedText>
        {grupos === null ? <ThemedText style={styles.muted}>Buscando…</ThemedText> : null}
        {grupos?.length === 0 ? <ThemedText style={styles.muted}>Todavía no hay palabras así en el diccionario.</ThemedText> : null}
        {(grupos ?? []).map((g) => (
          <Card key={g.forma} style={styles.grupo}>
            <ThemedText variant="word">{g.forma}</ThemedText>
            {g.palabras.map((p) => (
              <Pressable
                key={p.id}
                accessibilityRole="link"
                accessibilityLabel={`${g.forma}: ${p.spanish}`}
                onPress={() => router.push(`/ficha/${p.id}` as never)}
                style={styles.fila}
              >
                <ThemedText variant="body" style={styles.flex}>
                  {p.spanish}
                </ThemedText>
                <ChevronRight size={16} color={theme.muted} />
              </Pressable>
            ))}
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = crearEstilos(() => ({
  content: { gap: spacing.md, padding: spacing.md, paddingBottom: spacing.xl },
  muted: { color: theme.muted },
  grupo: { gap: spacing.xs },
  fila: { flexDirection: "row", alignItems: "center", minHeight: minHit, borderTopWidth: 1, borderTopColor: theme.border },
  flex: { flex: 1 },
}));
