/** Convocatoria: cursos de Nasa Yuwe 1 y 2 en la UdeA (inscripción en la página de la UdeA). */
import { Linking, View } from "react-native";
import { theme, spacing } from "../theme";
import { crearEstilos } from "../estilos";
import { Card, ThemedText, Button } from "./ui";
import { CURSOS_UDEA } from "../contenido-web";

export function ConvocatoriaUdea() {
  return (
    <Card style={styles.card}>
      <ThemedText variant="label" style={styles.etiqueta}>CONVOCATORIA ABIERTA</ThemedText>
      <ThemedText variant="heading" style={styles.titulo}>Aprende Nasa Yuwe en la Universidad de Antioquia</ThemedText>
      <ThemedText variant="body" style={styles.muted}>
        Cursos presenciales del Programa Multilingua. Elige tu nivel e inscríbete en la página de la UdeA.
      </ThemedText>
      <View style={styles.botones}>
        {CURSOS_UDEA.map((c) => (
          <Button key={c.nombre} title={c.nombre} variant="primary" onPress={() => void Linking.openURL(c.url).catch(() => undefined)} />
        ))}
      </View>
      <ThemedText variant="bodyMedium" style={styles.titulo} accessibilityLanguage="pbb">¡Nasa Yuwe piiyaak!</ThemedText>
    </Card>
  );
}

const styles = crearEstilos(() => ({
  card: { gap: spacing.xs },
  etiqueta: { color: theme.success },
  titulo: { color: theme.primary },
  muted: { color: theme.muted },
  botones: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.xs },
}));
