/**
 * Convocatoria: cursos de Nasa Yuwe 1 y 2 en la UdeA (inscripción en la página
 * de la UdeA). En Cursos es una tarjeta; en Inicio, una ventana que se cierra
 * y no vuelve a salir hasta la próxima convocatoria.
 */
import { useEffect, useState } from "react";
import { Linking, Modal, Pressable, ScrollView, View } from "react-native";
import { X } from "lucide-react-native";
import { theme, spacing, radiusScale, minHit } from "../theme";
import { crearEstilos } from "../estilos";
import { Card, ThemedText, Button } from "./ui";
import { CURSOS_UDEA } from "../contenido-web";

type KV = { getKV(k: string): Promise<string | null>; setKV(k: string, v: string): Promise<void> };

/** Cambia con cada convocatoria nueva: así la ventana vuelve a salir una vez. */
const CONVOCATORIA = "udea-2027-1";
const CLAVE = "piiyaak:convocatoria-cerrada";
/** Cerrada en esta sesión, aunque no se haya podido guardar. */
let cerrada = false;

function Contenido() {
  return (
    <>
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
    </>
  );
}

export function ConvocatoriaUdea() {
  return (
    <Card style={styles.card}>
      <Contenido />
    </Card>
  );
}

/** `activa`: el inicio ya cargó y nadie está buscando. */
export function VentanaConvocatoria({ kv, activa }: { kv: KV | null | undefined; activa: boolean }) {
  const [abierta, setAbierta] = useState(false);
  useEffect(() => {
    if (!activa || !kv || cerrada) return;
    let vivo = true;
    let t: ReturnType<typeof setTimeout> | undefined;
    void kv
      .getKV(CLAVE)
      .catch(() => null)
      .then((v) => {
        if (!vivo || v === CONVOCATORIA) return;
        // Un momento para ver el inicio antes de la ventana.
        t = setTimeout(() => vivo && !cerrada && setAbierta(true), 900);
      });
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [activa, kv]);

  const cerrar = () => {
    cerrada = true;
    setAbierta(false);
    void kv?.setKV(CLAVE, CONVOCATORIA).catch(() => undefined);
  };

  return (
    <Modal visible={abierta} transparent animationType="fade" statusBarTranslucent onRequestClose={cerrar}>
      <View style={styles.fondo}>
        <Pressable style={styles.tapa} onPress={cerrar} accessible={false} importantForAccessibility="no" />
        <View style={styles.ventana} accessibilityViewIsModal>
          <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" onPress={cerrar} style={styles.cerrar} hitSlop={8}>
            <X size={22} color={theme.muted} />
          </Pressable>
          <ScrollView contentContainerStyle={styles.contenido}>
            <Contenido />
            <ThemedText variant="caption" style={styles.pie}>También está en Cursos.</ThemedText>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function _reiniciarConvocatoria() {
  cerrada = false;
}

const styles = crearEstilos(() => ({
  card: { gap: spacing.xs },
  etiqueta: { color: theme.success },
  titulo: { color: theme.primary },
  muted: { color: theme.muted },
  botones: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.xs },
  fondo: { flex: 1, justifyContent: "center", padding: spacing.lg, backgroundColor: "rgba(0, 0, 0, 0.55)" },
  tapa: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0 },
  ventana: { width: "100%", maxWidth: 420, maxHeight: "85%", alignSelf: "center", borderRadius: radiusScale.lg, backgroundColor: theme.card, overflow: "hidden" },
  cerrar: { position: "absolute", top: 4, right: 4, zIndex: 1, width: minHit, height: minHit, alignItems: "center", justifyContent: "center" },
  contenido: { padding: spacing.lg, paddingTop: spacing.xl, gap: spacing.sm },
  pie: { color: theme.muted },
}));
