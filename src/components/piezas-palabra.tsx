/** Una palabra parte por parte: qué es cada pieza, su ficha y, si está grabada, cómo suena. */
import { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { Volume2 } from "lucide-react-native";
import { createAudioPlayer } from "../audio-player";
import { clavePieza, type PiezaExplicada, type PiezaWeb } from "../contenido-web";
import { crearEstilos } from "../estilos";
import { theme, spacing } from "../theme";
import { ThemedText } from "./ui";

export function PiezasPalabra({ piezas, explicadas, verForma }: { piezas: PiezaWeb[]; explicadas: Record<string, PiezaExplicada>; verForma: (t: string) => string }) {
  const player = useRef(createAudioPlayer());
  /** Cada vez que se toca algo cambia el turno: lo que venía sonando se corta. */
  const turno = useRef(0);
  const [sonando, setSonando] = useState<number | null>(null);
  useEffect(() => {
    const p = player.current;
    const t = turno;
    return () => {
      t.current++;
      void p.unload();
    };
  }, []);
  const info = piezas.map((p) => explicadas[clavePieza(p)]);
  const conAudio = info.flatMap((x, i) => (x?.audio ? [i] : []));

  const parar = async () => {
    turno.current++;
    setSonando(null);
    await player.current.unload().catch(() => undefined);
  };
  /** Suenan una tras otra; las que no están grabadas se saltan. */
  const sonar = async (lista: number[]) => {
    const mio = ++turno.current;
    for (const i of lista) {
      try {
        await player.current.unload();
        if (mio !== turno.current) return;
        setSonando(i);
        await new Promise<void>((fin, mal) => {
          player.current
            .load(info[i]!.audio!, () => fin())
            .then(() => player.current.play())
            .catch(mal);
        });
      } catch {
        break; // sin conexión
      }
      if (mio !== turno.current) return;
    }
    if (mio === turno.current) setSonando(null);
  };

  return (
    <View style={styles.caja}>
      <View style={styles.fila} accessibilityLabel="Partes de la palabra">
        {piezas.map((p, i) => {
          const x = info[i];
          return (
            <View key={i} style={[styles.pieza, sonando === i ? styles.activa : null]}>
              <Pressable
                disabled={!x?.fichaId}
                accessibilityRole={x?.fichaId ? "link" : undefined}
                onPress={() => x?.fichaId && router.push({ pathname: "/ficha/[id]", params: { id: x.fichaId } })}
                style={styles.texto}
              >
                <ThemedText variant="bodyMedium" accessibilityLanguage="pbb" style={x?.fichaId ? styles.enlace : undefined}>
                  {verForma(p.texto)}
                </ThemedText>
                <ThemedText variant="caption">{x?.nombre ?? (p.clave === "raiz" ? "raíz" : p.clave)}</ThemedText>
              </Pressable>
              {x?.audio ? (
                <Pressable accessibilityRole="button" accessibilityLabel={`Escuchar ${p.texto}`} onPress={() => void sonar([i])} hitSlop={8}>
                  <Volume2 size={18} color={theme.primary} />
                </Pressable>
              ) : null}
            </View>
          );
        })}
      </View>
      {conAudio.length > 1 ? (
        <Pressable accessibilityRole="button" onPress={() => void (sonando === null ? sonar(conAudio) : parar())} hitSlop={8}>
          <ThemedText variant="body" style={styles.todo}>
            {sonando === null ? "Escuchar parte por parte" : "Parar"}
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = crearEstilos(() => ({
  caja: { marginVertical: spacing.xs, gap: spacing.xs },
  fila: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  pieza: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderColor: theme.border, borderRadius: 8, paddingHorizontal: spacing.sm, paddingVertical: 4, maxWidth: 170 },
  activa: { borderColor: theme.primary },
  texto: { flexShrink: 1 },
  enlace: { textDecorationLine: "underline" },
  todo: { color: theme.primary, fontWeight: "600" },
}));
