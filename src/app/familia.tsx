/**
 * La familia en Nasa Yuwe (Kwẽe Zi'j): la palabra de cada pariente depende de
 * quién habla, de la relación y de quién es. Funciona sin red.
 */
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { theme, spacing } from "../theme";
import { crearEstilos } from "../estilos";
import { Screen, ThemedText, Card, Chip } from "../components/ui";
import { elegirPalabra, FUENTES_PARENTESCO, PARIENTES, TERMINOS, type Dueno, type Sexo } from "../gramatica/parentesco";

export default function Familia() {
  const [sexo, setSexo] = useState<Sexo>("hombre");
  const [pariente, setPariente] = useState("hermano");
  const [dueno, setDueno] = useState<Dueno>("mio");
  const r = elegirPalabra(sexo, pariente, dueno);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText variant="title">La familia</ThemedText>
        <ThemedText variant="body" style={styles.muted}>
          En Nasa Yuwe de Kwẽe Zi&apos;j se piensa en tres cosas: si el pariente es del mismo sexo de quien habla, cuál es la relación y de
          quién es. Pendiente de revisión con más mayores.
        </ThemedText>
        <Card style={styles.gap}>
          <ThemedText variant="bodyMedium">1. ¿Quién habla?</ThemedText>
          <View style={styles.chips}>
            <Chip label="Un hombre" selected={sexo === "hombre"} onPress={() => setSexo("hombre")} />
            <Chip label="Una mujer" selected={sexo === "mujer"} onPress={() => setSexo("mujer")} />
          </View>
          <ThemedText variant="bodyMedium">2. ¿Qué pariente?</ThemedText>
          <View style={styles.chips}>
            {PARIENTES.map((p) => (
              <Chip key={p.id} label={p.nombre} selected={pariente === p.id} onPress={() => setPariente(p.id)} />
            ))}
          </View>
          <ThemedText variant="bodyMedium">3. ¿De quién es?</ThemedText>
          <View style={styles.chips}>
            <Chip label="Mi, nuestro, tu" selected={dueno === "mio"} onPress={() => setDueno("mio")} />
            <Chip label="Su · de ustedes" selected={dueno === "suyo"} onPress={() => setDueno("suyo")} />
          </View>
        </Card>
        <Card style={styles.resultado}>
          {r.palabra ? (
            <>
              <ThemedText variant="word" style={styles.palabra} accessibilityLanguage="pbb" selectable>
                {r.palabra}
              </ThemedText>
              <ThemedText variant="body">{r.termino?.relacion}</ThemedText>
              {r.termino?.nota ? <ThemedText variant="body" style={styles.muted}>{r.termino.nota}</ThemedText> : null}
              <ThemedText variant="body" style={styles.pie}>Propuesta (sin validar) · Fuente: {FUENTES_PARENTESCO.mayoras}</ThemedText>
            </>
          ) : (
            <ThemedText variant="body">{r.aviso}</ThemedText>
          )}
        </Card>
        <ThemedText variant="heading">Todas las palabras</ThemedText>
        {TERMINOS.map((t) => (
          <Card key={t.id} style={styles.fila}>
            <ThemedText variant="body">{t.relacion}</ThemedText>
            <ThemedText variant="body" style={styles.muted}>
              Mi / nuestro / tu: <ThemedText variant="bodyMedium" style={styles.nasa}>{t.mio ?? "sin dato"}</ThemedText>
              {"   "}Su / de ustedes: <ThemedText variant="bodyMedium" style={styles.nasa}>{t.suyo ?? "sin dato"}</ThemedText>
            </ThemedText>
          </Card>
        ))}
        <ThemedText variant="body" style={styles.pie}>
          La forma con «su» no sale de una regla: Çu&apos;m → Zu&apos;m, Penxũw no cambia, Taaluul → Neesx. Aún no hay datos de los tíos por parte de la
          mamá. Fuente: {FUENTES_PARENTESCO.mayoras}. Territorio: Kwẽe Zi&apos;j.
        </ThemedText>
      </ScrollView>
    </Screen>
  );
}

const styles = crearEstilos(() => ({
  content: { gap: spacing.md, padding: spacing.md, paddingBottom: spacing.xl },
  muted: { color: theme.muted },
  pie: { color: theme.muted, fontSize: 12 },
  gap: { gap: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  resultado: { gap: 4, backgroundColor: theme.crema },
  palabra: { color: theme.primary },
  nasa: { color: theme.primary },
  fila: { gap: 2 },
}));
