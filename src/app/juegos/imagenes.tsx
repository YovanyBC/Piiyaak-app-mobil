/**
 * Imágenes y sonidos: mira la ilustración y elige la palabra en Nasa Yuwe.
 * Al responder suena la palabra si tiene audio.
 */
import { AvisoSxita } from "../../components/sxita";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { RefreshCw } from "lucide-react-native";
import { useDb } from "../../db-context";
import { theme, fonts, spacing, radiusScale, minHit } from "../../theme";
import { crearEstilos } from "../../estilos";
import { Screen, ThemedText, Button, Chip } from "../../components/ui";
import { WordIllustration } from "../../components/word-illustration";
import { shuffle, sampleRandom } from "../../lib/game-random";
import { resolveIllustrationUri } from "../../illustrations";
import { resolveAudioUri } from "../../audio";
import { useReproductor } from "../../components/use-reproductor";
import type { WordRow } from "../../db/types";

const RONDAS = 8;

interface Ronda {
  palabra: WordRow;
  opciones: WordRow[];
}

function armarRondas(conImagen: WordRow[], todas: WordRow[]): Ronda[] {
  const elegidas = sampleRandom(conImagen, RONDAS);
  return elegidas.map((p) => {
    const otras = todas.filter((w) => w.id !== p.id && w.nasaYuwe.trim().toLowerCase() !== p.nasaYuwe.trim().toLowerCase());
    const distractores: WordRow[] = [];
    const vistos = new Set([p.nasaYuwe.trim().toLowerCase()]);
    for (const w of shuffle(otras)) {
      const k = w.nasaYuwe.trim().toLowerCase();
      if (vistos.has(k)) continue;
      vistos.add(k);
      distractores.push(w);
      if (distractores.length === 3) break;
    }
    return { palabra: p, opciones: shuffle([p, ...distractores]) };
  });
}

export default function Imagenes() {
  const { store } = useDb();
  const { tocar } = useReproductor();
  const [rondas, setRondas] = useState<Ronda[]>([]);
  const [i, setI] = useState(0);
  const [img, setImg] = useState<string | null>(null);
  const [elegida, setElegida] = useState<string | null>(null);
  const [puntos, setPuntos] = useState(0);
  const [listo, setListo] = useState(false);

  const cargar = async () => {
    if (!store) return;
    const todas = await store.listAZ(null, 10000, 0);
    const conImagen = todas.filter((w) => !!w.illustrationUrl);
    setRondas(conImagen.length >= 4 ? armarRondas(conImagen, todas) : []);
    setI(0);
    setElegida(null);
    setPuntos(0);
    setListo(true);
  };

  useEffect(() => {
    void cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store]);

  const ronda = rondas[i];

  useEffect(() => {
    let vivo = true;
    setImg(null);
    (async () => {
      const p = ronda?.palabra;
      if (!p?.illustrationUrl) return;
      const uri = await resolveIllustrationUri({
        id: p.id,
        illustrationUrl: p.illustrationUrl,
        illustrationSha256: p.illustrationSha256 ?? null,
      }).catch(() => p.illustrationUrl);
      if (vivo) setImg(uri);
    })();
    return () => {
      vivo = false;
    };
  }, [ronda]);

  const elegir = async (w: WordRow) => {
    if (!ronda || elegida) return;
    setElegida(w.id);
    if (w.id === ronda.palabra.id) setPuntos((n) => n + 1);
    if (ronda.palabra.audioUrl) {
      const uri = await resolveAudioUri({ id: ronda.palabra.id, audioUrl: ronda.palabra.audioUrl }).catch(() => ronda.palabra.audioUrl);
      void tocar(uri);
    }
  };

  const terminado = rondas.length > 0 && i >= rondas.length;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText variant="title">Imágenes y sonidos</ThemedText>
        <ThemedText variant="body" style={styles.muted}>
          Mira la imagen y elige cómo se dice en Nasa Yuwe.
        </ThemedText>
        {!listo ? <AvisoSxita pose="leyendo" texto="Preparando el diccionario…" /> : null}
        {listo && rondas.length === 0 ? (
          <ThemedText style={styles.muted}>Se necesitan al menos 4 palabras con ilustración. Sincroniza el diccionario.</ThemedText>
        ) : null}

        {terminado ? (
          <View style={styles.final}>
            <Chip label={`Aciertos: ${puntos} de ${rondas.length}`} tone="success" />
            <Button title="Jugar otra vez" icon={<RefreshCw size={18} color={theme.onTint} />} onPress={() => void cargar()} />
          </View>
        ) : ronda ? (
          <>
            <ThemedText variant="caption">
              Pregunta {i + 1} de {rondas.length} · Aciertos: {puntos}
            </ThemedText>
            <View style={styles.imagen}>
              <WordIllustration url={img} alt="Imagen de la palabra" />
            </View>
            <View style={styles.opciones}>
              {ronda.opciones.map((w) => {
                const correcta = w.id === ronda.palabra.id;
                const marcada = elegida === w.id;
                return (
                  <Pressable
                    key={w.id}
                    accessibilityRole="button"
                    accessibilityLabel={w.nasaYuwe}
                    onPress={() => void elegir(w)}
                    style={[
                      styles.opcion,
                      elegida && correcta && styles.bien,
                      marcada && !correcta && styles.mal,
                    ]}
                  >
                    <ThemedText style={styles.opcionTexto}>{w.nasaYuwe}</ThemedText>
                  </Pressable>
                );
              })}
            </View>
            {elegida ? (
              <>
                <ThemedText variant="body" style={styles.centro}>
                  {ronda.palabra.nasaYuwe} = {ronda.palabra.spanish}
                </ThemedText>
                <Button title={i + 1 < rondas.length ? "Siguiente" : "Ver resultado"} onPress={() => {
                  setElegida(null);
                  setI((n) => n + 1);
                }} />
              </>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = crearEstilos(() => ({
  content: { gap: spacing.md, padding: spacing.md, paddingBottom: spacing.xl },
  muted: { color: theme.muted },
  centro: { textAlign: "center" },
  imagen: { width: "80%", alignSelf: "center" },
  opciones: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, justifyContent: "space-between" },
  opcion: {
    width: "48%",
    minHeight: minHit + 8,
    borderRadius: radiusScale.md,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.card,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.sm,
  },
  bien: { backgroundColor: theme.successSoft, borderColor: theme.success },
  mal: { backgroundColor: theme.dangerSoft, borderColor: theme.danger },
  opcionTexto: { fontFamily: fonts.serifSemibold, fontSize: 18, lineHeight: 24, color: theme.primary, textAlign: "center" },
  final: { gap: spacing.md, alignItems: "center" },
}));
