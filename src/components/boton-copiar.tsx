import { useEffect, useRef, useState } from "react";
import { Pressable } from "react-native";
import * as Clipboard from "expo-clipboard";
import { Check, Copy } from "lucide-react-native";
import { theme } from "../theme";

/** Copia una palabra o frase; el ícono cambia a ✓ un momento. */
export function BotonCopiar({ texto, tamano = 20 }: { texto: string; tamano?: number }) {
  const [copiado, setCopiado] = useState(false);
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (reloj.current) clearTimeout(reloj.current);
    },
    []
  );
  const copiar = async () => {
    try {
      await Clipboard.setStringAsync(texto);
      setCopiado(true);
      if (reloj.current) clearTimeout(reloj.current);
      reloj.current = setTimeout(() => setCopiado(false), 1500);
    } catch {
      // sin portapapeles
    }
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={copiado ? "Copiado" : `Copiar ${texto}`}
      onPress={() => void copiar()}
      hitSlop={10}
      style={{ padding: 6 }}
    >
      {copiado ? <Check size={tamano} color={theme.success} /> : <Copy size={tamano} color={theme.muted} />}
    </Pressable>
  );
}
