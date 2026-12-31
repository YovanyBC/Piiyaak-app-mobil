/**
 * Sonidos del Nasa Yuwe: el alfabeto unificado con la grabación de cada
 * letra y una palabra de ejemplo. Se descarga de piiyaak.com y queda
 * guardado para verlo sin internet.
 */
import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Volume2 } from "lucide-react-native";
import { useDb } from "../db-context";
import { theme, fonts, spacing, radiusScale, minHit } from "../theme";
import { crearEstilos } from "../estilos";
import { Screen, ThemedText, Chip } from "../components/ui";
import { cambiarCaja, cargarConCache, esSonidosData, type Caja, type SonidoApp, type SonidosData } from "../contenido-remoto";
import { useReproductor } from "../components/use-reproductor";
import { usePreferenciaCaja } from "../preferencias";

const CAJAS: { id: Caja; label: string }[] = [
  { id: "minusculas", label: "aa" },
  { id: "primera", label: "Aa" },
  { id: "mayusculas", label: "AA" },
];

export default function Sonidos() {
  const { store } = useDb();
  const [data, setData] = useState<SonidosData | null>(null);
  const [estado, setEstado] = useState<"cargando" | "listo" | "sin-datos">("cargando");
  const [caja, setCaja] = usePreferenciaCaja(store, "sonidos");
  const { tocar, sonando } = useReproductor();

  useEffect(() => {
    let vivo = true;
    (async () => {
      if (!store) return;
      const r = await cargarConCache(store, "/api/sonidos", "remoto:sonidos", esSonidosData);
      if (!vivo) return;
      setData(r.data);
      setEstado(r.data ? "listo" : "sin-datos");
    })();
    return () => {
      vivo = false;
    };
  }, [store]);

  const porId = new Map((data?.sonidos ?? []).map((s) => [s.id, s]));

  const Celda = ({ id }: { id: string }) => {
    const s: SonidoApp | undefined = porId.get(id);
    const conAudio = !!s?.audioUrl;
    return (
      <View style={styles.celda}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={conAudio ? `Escuchar ${id}` : `${id}, sin grabación aún`}
          onPress={() => void tocar(s?.audioUrl)}
          style={[styles.letra, conAudio && styles.letraAudio, sonando === s?.audioUrl && conAudio && styles.letraSonando]}
        >
          <ThemedText selectable style={[styles.letraTexto, conAudio && styles.letraTextoAudio]}>
            {cambiarCaja(id, caja)}
          </ThemedText>
        </Pressable>
        {s?.ejemplo ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Escuchar ${s.ejemplo.nasaYuwe}`}
            onPress={() => void tocar(s.ejemplo?.audioUrl)}
            style={styles.ejemplo}
          >
            {s.ejemplo.audioUrl ? <Volume2 size={12} color={theme.primary} /> : null}
            <ThemedText variant="caption" style={styles.ejemploNasa} numberOfLines={1}>
              {s.ejemplo.nasaYuwe}
            </ThemedText>
          </Pressable>
        ) : null}
        {s?.ejemplo ? (
          <ThemedText variant="caption" numberOfLines={1}>
            {s.ejemplo.spanish}
          </ThemedText>
        ) : null}
      </View>
    );
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText variant="title">Sonidos del Nasa Yuwe</ThemedText>
        <ThemedText variant="body" style={styles.muted}>
          Toca una letra para escuchar su sonido. Debajo va una palabra donde aparece. Mantén presionada una letra para
          copiarla.
        </ThemedText>
        <View style={styles.cajas}>
          <ThemedText variant="label">Ver en:</ThemedText>
          {CAJAS.map((c) => (
            <Chip key={c.id} label={c.label} selected={caja === c.id} onPress={() => setCaja(c.id)} />
          ))}
        </View>

        {estado === "cargando" ? (
          <ThemedText variant="body" style={styles.muted}>
            Cargando sonidos…
          </ThemedText>
        ) : null}
        {estado === "sin-datos" ? (
          <ThemedText variant="body" style={styles.muted}>
            Conéctate a internet una vez para descargar los sonidos. Después quedan guardados en el teléfono.
          </ThemedText>
        ) : null}

        {data ? (
          <>
            <ThemedText variant="heading" style={styles.seccion}>
              Vocales
            </ThemedText>
            {data.vocales.map((v) => (
              <View key={v.id} style={styles.grupo}>
                <ThemedText variant="label">{v.titulo}</ThemedText>
                <View style={styles.fila}>
                  {v.formas.map((f) => (
                    <Celda key={f} id={f} />
                  ))}
                </View>
              </View>
            ))}
            <ThemedText variant="heading" style={styles.seccion}>
              Consonantes
            </ThemedText>
            {data.consonantes.map((g) => (
              <View key={g.id} style={styles.grupo}>
                <ThemedText variant="label">{g.titulo}</ThemedText>
                {g.nota ? <ThemedText variant="caption">{g.nota}</ThemedText> : null}
                <View style={styles.fila}>
                  {g.sonidos.map((f) => (
                    <Celda key={f} id={f} />
                  ))}
                </View>
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = crearEstilos(() => ({
  content: { gap: spacing.sm, padding: spacing.md, paddingBottom: spacing.xl },
  muted: { color: theme.muted },
  cajas: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" },
  seccion: { marginTop: spacing.md },
  grupo: { gap: spacing.xs, marginTop: spacing.xs },
  fila: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  celda: {
    width: "22%",
    minWidth: 72,
    alignItems: "center",
    gap: 2,
    padding: spacing.xs,
    borderRadius: radiusScale.md,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.card,
  },
  letra: {
    minHeight: minHit,
    minWidth: minHit,
    paddingHorizontal: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radiusScale.sm,
  },
  letraAudio: { backgroundColor: theme.successSoft },
  letraSonando: { backgroundColor: theme.amarilloTierra },
  letraTexto: { fontFamily: fonts.serifSemibold, fontSize: 24, lineHeight: 30, color: theme.muted },
  letraTextoAudio: { color: theme.primary },
  ejemplo: { flexDirection: "row", alignItems: "center", gap: 2, minHeight: 24 },
  ejemploNasa: { color: theme.text, fontFamily: fonts.sansMedium },
}));
