import { useEffect, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { ArrowRight } from "lucide-react-native";
import { spacing, theme } from "../theme";
import { crearEstilos } from "../estilos";
import { abiertos, type Abierto } from "../encuentro";
import { Card, ThemedText } from "./ui";

/** En el inicio, solo mientras haya un encuentro abierto. */
export function EncuentrosAbiertos() {
  const [l, setL] = useState<Abierto[]>([]);
  useEffect(() => {
    let vivo = true;
    void Promise.resolve()
      .then(abiertos)
      .then((x) => vivo && setL(x ?? []))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);
  return (
    <>
      {l.map((e) => (
        <Card key={e.id} style={styles.card} onPress={() => router.push({ pathname: "/encuentro/[id]", params: { id: e.id } })}>
          <View style={styles.texto}>
            <ThemedText variant="bodyStrong">{e.titulo ?? `Encuentro de ${e.territorio}`}</ThemedText>
            <ThemedText variant="caption">{`${e.fichas} palabras para revisar`}</ThemedText>
          </View>
          <ArrowRight size={22} color={theme.primary} />
        </Card>
      ))}
    </>
  );
}

const styles = crearEstilos(() => ({
  card: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginHorizontal: spacing.md, marginBottom: spacing.sm, borderWidth: 2, borderColor: theme.amarilloTierra },
  texto: { flex: 1 },
}));
