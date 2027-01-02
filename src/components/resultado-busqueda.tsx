/** Un resultado de la búsqueda: la palabra, lo que coincidió y un desplegable con lo demás. */
import { useState } from "react";
import { Pressable, View } from "react-native";
import { ChevronDown, ChevronUp } from "lucide-react-native";
import { nombreCategoria } from "../categorias";
import { NOMBRE_COINCIDENCIA, type FormaVista, type ResultadoBusqueda } from "../buscar/indice";
import { theme, fonts, spacing, type } from "../theme";
import { crearEstilos } from "../estilos";
import { Card, ThemedText } from "./ui";

export function ResultadoTarjeta({ item, vista, onPress }: { item: ResultadoBusqueda; vista: FormaVista; onPress: () => void }) {
  const [abierto, setAbierto] = useState(false);
  const principal = item.porDentro ? item.coincidencias[0] : undefined;
  const resto = principal ? item.coincidencias.slice(1) : item.coincidencias;
  const visibles = [...(principal ? [principal] : []), ...(abierto ? resto : [])];
  const Flecha = abierto ? ChevronUp : ChevronDown;
  return (
    <Card onPress={onPress}>
      <View style={styles.cuerpo}>
        <ThemedText variant="bodyMedium" style={styles.titulo}>
          {vista.espanol}
        </ThemedText>
        <ThemedText variant="body" style={styles.nasa} accessibilityLanguage="pbb">
          {vista.forma}
          {vista.deOtro ? <ThemedText variant="caption">{`  ${vista.deOtro}`}</ThemedText> : null}
        </ThemedText>
        {item.category ? <ThemedText variant="caption">{nombreCategoria(item.category)}</ThemedText> : null}
        {visibles.map((c, i) => (
          <View key={`${c.tipo}${i}`} style={styles.coincidencia}>
            <ThemedText variant="body">
              <ThemedText variant={c.tipo === "contexto" ? "body" : "bodyMedium"}>{c.texto}</ThemedText>
              {c.detalle ? ` — ${c.detalle}` : ""}
            </ThemedText>
            <ThemedText variant="caption">{NOMBRE_COINCIDENCIA[c.tipo]}</ThemedText>
          </View>
        ))}
        {resto.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: abierto }}
            onPress={() => setAbierto((v) => !v)}
            hitSlop={8}
            style={styles.mas}
          >
            <Flecha size={16} color={theme.primary} />
            <ThemedText variant="caption" style={styles.masTexto}>
              {abierto ? "Ocultar" : `${resto.length} ${resto.length === 1 ? "coincidencia" : "coincidencias"} más`}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
    </Card>
  );
}

const styles = crearEstilos(() => ({
  cuerpo: { gap: spacing.xs },
  titulo: { ...type.bodyMedium, fontFamily: fonts.serifSemibold },
  nasa: { ...type.body, color: theme.primary },
  coincidencia: { borderLeftWidth: 2, borderLeftColor: theme.terracota, paddingLeft: spacing.sm },
  mas: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 32, alignSelf: "flex-start" },
  masTexto: { color: theme.primary },
}));
