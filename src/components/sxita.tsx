/** Sxita, el armadillo de PIIYAAK, en sus poses oficiales. Las imágenes van en el APK: se ven sin conexión. */
import { Image, View } from "react-native";
import { theme } from "../theme";
import { crearEstilos } from "../estilos";
import { ThemedText } from "./ui/themed-text";

const POSES = {
  durmiendo: require("../../assets/sxita/durmiendo.webp"),
  mapa: require("../../assets/sxita/mapa.webp"),
  leyendo: require("../../assets/sxita/leyendo.webp"),
  pensando: require("../../assets/sxita/pensando.webp"),
  celebrando: require("../../assets/sxita/celebrando.webp"),
  saludando: require("../../assets/sxita/saludando.webp"),
  escuchando: require("../../assets/sxita/escuchando.webp"),
  explicando: require("../../assets/sxita/explicando.webp"),
  pista: require("../../assets/sxita/pista.webp"),
} as const;
export type PoseSxita = keyof typeof POSES;

export function Sxita({ pose, size = 120 }: { pose: PoseSxita; size?: number }) {
  return (
    <Image
      source={POSES[pose]}
      testID={`sxita-${pose}`}
      style={{ width: size, height: size }}
      resizeMode="contain"
      // Es un acompañante: el texto de al lado ya lo dice todo.
      accessible={false}
      importantForAccessibility="no"
      accessibilityIgnoresInvertColors
    />
  );
}

/** Pantalla o tarjeta de espera, vacía o sin conexión: Sxita y una frase. */
export function AvisoSxita({ pose, texto, size, sobreFoto = false }: { pose: PoseSxita; texto: string; size?: number; sobreFoto?: boolean }) {
  return (
    <View style={styles.root} accessibilityLiveRegion="polite">
      <Sxita pose={pose} size={size} />
      <ThemedText variant="body" style={[styles.texto, sobreFoto ? styles.sobreFoto : null]}>
        {texto}
      </ThemedText>
    </View>
  );
}

const styles = crearEstilos(() => ({
  root: { alignItems: "center", justifyContent: "center", gap: 8, padding: 16 },
  texto: { color: theme.muted, textAlign: "center" },
  sobreFoto: { color: theme.onTint },
}));
