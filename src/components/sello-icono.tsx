/** Ícono de la escritura: validada por su comunidad o recopilada. El texto sale al tocarlo. */
import { useState } from "react";
import { Pressable, View } from "react-native";
import { BadgeCheck, BookMarked } from "lucide-react-native";
import { theme } from "../theme";
import { crearEstilos } from "../estilos";
import { ThemedText } from "./ui";

export function textoSello(validado: boolean, territorio?: string | null, cosa: "Escritura" | "Ejemplo" = "Escritura"): string {
  if (!validado) return "Recopilación PIIYAAK";
  const v = cosa === "Ejemplo" ? "Ejemplo validado" : "Escritura validada";
  return territorio ? `${v} por la comunidad de ${territorio}` : `${v} por la comunidad`;
}

export function SelloIcono({ validado, territorio, cosa }: { validado: boolean; territorio?: string | null; cosa?: "Escritura" | "Ejemplo" }) {
  const [abierto, setAbierto] = useState(false);
  const texto = textoSello(validado, territorio, cosa);
  const Icono = validado ? BadgeCheck : BookMarked;
  return (
    <View style={styles.fila}>
      <Pressable accessibilityRole="button" accessibilityLabel={texto} hitSlop={10} onPress={() => setAbierto((v) => !v)}>
        <Icono size={20} color={validado ? theme.success : theme.terracota} />
      </Pressable>
      {abierto ? (
        <ThemedText variant="caption" style={styles.texto}>
          {texto}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = crearEstilos(() => ({
  fila: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
  texto: { flexShrink: 1 },
}));
