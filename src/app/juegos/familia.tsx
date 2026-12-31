/**
 * Juegos de la familia (Kwẽe Zi'j), sin conexión: ¿Cómo lo llamo?, Arma el
 * árbol y Parejas mi y su. Las mismas reglas y colores que en la web
 * (src/gramatica/juegos-familia.ts). Todo se juega tocando.
 */
import { useEffect, useMemo, useState } from "react";
import { Image, Pressable, ScrollView, View } from "react-native";
import Svg, { G, Line, Rect, Text as SvgText } from "react-native-svg";
import { useDb } from "../../db-context";
import { theme, spacing } from "../../theme";
import { crearEstilos } from "../../estilos";
import { Screen, ThemedText, Card, Chip, Button } from "../../components/ui";
import { useReproductor } from "../../components/use-reproductor";
import { resolveAudioUri } from "../../audio";
import type { Sexo } from "../../gramatica/parentesco";
import {
  COLORES,
  colorDeNudo,
  estrellas,
  generarRonda,
  LINEAS,
  mazoMemoria,
  NIVELES,
  NUDOS,
  nudosDelNivel,
  palabraDeNudo,
  PAREJAS_MEMORIA,
  type Pregunta,
} from "../../gramatica/juegos-familia";

const CLAVE_NIVEL = "piiyaak:familia-nivel";

function Arbol({
  sexoYo,
  visibles,
  contenido = {},
  destacado,
  onTocar,
  estado = {},
}: {
  sexoYo: Sexo;
  visibles: string[];
  contenido?: Record<string, string>;
  destacado?: string | null;
  onTocar?: (id: string) => void;
  estado?: Record<string, "bien" | "mal" | undefined>;
}) {
  const ver = new Set(["yo", ...visibles]);
  const pos = new Map(NUDOS.map((n) => [n.id, n]));
  return (
    <Svg viewBox="0 0 600 395" width="100%" style={{ aspectRatio: 600 / 395 }}>
      {LINEAS.filter(([a, b]) => ver.has(a) && ver.has(b)).map(([a, b]) => {
        const p = pos.get(a)!;
        const q = pos.get(b)!;
        return <Line key={`${a}-${b}`} x1={p.x} y1={p.y + 20} x2={q.x} y2={q.y - 18} stroke="#c4ac82" strokeWidth={1.5} />;
      })}
      {NUDOS.filter((n) => ver.has(n.id)).map((n) => {
        const c = COLORES[colorDeNudo(n.id, sexoYo)];
        const dest = destacado === n.id;
        const st = estado[n.id];
        const texto = n.id === "yo" ? (sexoYo === "hombre" ? "Yo (hombre)" : "Yo (mujer)") : contenido[n.id];
        return (
          <G key={n.id} x={n.x - 46} y={n.y - 18} onPress={onTocar ? () => onTocar(n.id) : undefined}>
            <Rect width={92} height={38} rx={9} fill={c.fondo} stroke={dest ? "#d7ae55" : st === "mal" ? "#dc2626" : c.borde} strokeWidth={dest || st ? 3 : 1.5} />
            {n.id !== "yo" ? (
              <SvgText x={46} y={14} textAnchor="middle" fontSize={8.5} fill="#57534e">
                {n.etiqueta}
              </SvgText>
            ) : null}
            <SvgText x={46} y={n.id === "yo" ? 23 : 30} textAnchor="middle" fontSize={12} fontWeight="700" fill={n.id === "yo" ? "#f5f0e6" : "#173f35"}>
              {dest && !texto ? "?" : (texto ?? "")}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

/** Suena el audio de la palabra si está en el diccionario guardado. */
function useSonar() {
  const { store } = useDb();
  const { tocar } = useReproductor();
  return async (palabra: string) => {
    try {
      const w = (await store?.search(palabra, 10))?.find((x) => x.nasaYuwe === palabra && x.audioUrl);
      if (w?.audioUrl) await tocar(await resolveAudioUri({ id: w.id, audioUrl: w.audioUrl }));
    } catch {
      // sin audio
    }
  };
}

function ComoLoLlamo() {
  const { store } = useDb();
  const sonar = useSonar();
  const [alcanzado, setAlcanzado] = useState(1);
  const [nivel, setNivel] = useState(1);
  const [ronda, setRonda] = useState<Pregunta[]>(() => generarRonda(1));
  const [i, setI] = useState(0);
  const [elegida, setElegida] = useState<string | null>(null);
  const [aciertos, setAciertos] = useState(0);

  useEffect(() => {
    void store
      ?.getKV(CLAVE_NIVEL)
      .then((v) => {
        const n = Math.min(5, Math.max(1, Number(v) || 1));
        setAlcanzado(n);
      })
      .catch(() => undefined);
  }, [store]);

  const empezar = (n: number) => {
    setNivel(n);
    setRonda(generarRonda(n));
    setI(0);
    setElegida(null);
    setAciertos(0);
  };
  const q = ronda[i];
  const fin = i >= ronda.length;
  const visibles = useMemo(() => NUDOS.filter((n) => n.id !== "yo").map((n) => n.id), []);

  const elegir = (o: string) => {
    if (!q || elegida) return;
    setElegida(o);
    if (o === q.correcta) {
      const a = aciertos + 1;
      setAciertos(a);
      void sonar(q.correcta);
    }
  };
  const siguiente = () => {
    setElegida(null);
    const j = i + 1;
    setI(j);
    if (j >= ronda.length && estrellas(aciertos, ronda.length) >= 2 && nivel === alcanzado && nivel < 5) {
      setAlcanzado(nivel + 1);
      void store?.setKV(CLAVE_NIVEL, String(nivel + 1)).catch(() => undefined);
    }
  };

  return (
    <View style={styles.gap}>
      <View style={styles.chips}>
        {NIVELES.map((n) => (
          <Chip key={n.n} label={`${n.n}. ${n.nombre}`} selected={nivel === n.n} onPress={n.n <= alcanzado ? () => empezar(n.n) : undefined} />
        ))}
      </View>
      {fin ? (
        <Card style={styles.centro}>
          <ThemedText variant="title">{"★".repeat(estrellas(aciertos, ronda.length)) + "☆".repeat(3 - estrellas(aciertos, ronda.length))}</ThemedText>
          <ThemedText variant="bodyMedium">
            {aciertos} de {ronda.length}
          </ThemedText>
          {alcanzado > nivel ? <ThemedText variant="body">¡Abriste el nivel {nivel + 1}!</ThemedText> : null}
          <Button title="Otra ronda" variant="primary" onPress={() => empezar(nivel)} />
          {alcanzado > nivel ? <Button title="Siguiente nivel" variant="secondary" onPress={() => empezar(nivel + 1)} /> : null}
        </Card>
      ) : q ? (
        <>
          <ThemedText variant="body" style={styles.muted}>
            Pregunta {i + 1} de {ronda.length}
          </ThemedText>
          <ThemedText variant="heading">{q.texto}</ThemedText>
          {q.nudo ? (
            <Card>
              <Arbol sexoYo={q.sexoYo} visibles={visibles} destacado={q.nudo} />
            </Card>
          ) : null}
          <View style={styles.opciones}>
            {q.opciones.map((o) => {
              const bien = elegida && o === q.correcta;
              const mal = elegida === o && o !== q.correcta;
              return (
                <Pressable
                  key={o}
                  accessibilityRole="button"
                  accessibilityLabel={o}
                  onPress={() => elegir(o)}
                  style={[styles.opcion, bien ? styles.bien : mal ? styles.mal : null]}
                >
                  <ThemedText variant="bodyMedium" style={styles.opcionTexto}>
                    {o}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
          {elegida ? (
            <Card style={[styles.respuesta, elegida === q.correcta ? styles.bien : styles.mal]}>
              {elegida === q.correcta ? <Image source={require("../../../assets/images/sxita-saludando.webp")} style={styles.sxita} /> : null}
              <View style={styles.flex}>
                <ThemedText variant="bodyMedium">{elegida === q.correcta ? "¡Muy bien!" : `Es ${q.correcta}.`}</ThemedText>
                <ThemedText variant="body">{q.explicacion}</ThemedText>
              </View>
              <Button title={i + 1 < ronda.length ? "Siguiente" : "Ver resultado"} variant="primary" onPress={siguiente} />
            </Card>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

function ArmaElArbol() {
  const sonar = useSonar();
  const [sexo, setSexo] = useState<Sexo>("hombre");
  const [nivel, setNivel] = useState<1 | 2 | 3>(1);
  const [puestas, setPuestas] = useState<Record<string, string>>({});
  const [elegida, setElegida] = useState<string | null>(null);
  const [estado, setEstado] = useState<Record<string, "bien" | "mal" | undefined>>({});
  const nudos = useMemo(() => nudosDelNivel(nivel, sexo), [nivel, sexo]);
  const banco = useMemo(() => [...nudos.map((n) => palabraDeNudo(n.id, sexo)!)].sort(() => Math.random() - 0.5), [nudos, sexo]);
  const cambiar = (s: Sexo, n: 1 | 2 | 3) => {
    setSexo(s);
    setNivel(n);
    setPuestas({});
    setEstado({});
    setElegida(null);
  };
  const libres = banco.filter((p) => !Object.values(puestas).includes(p));
  const tocarNudo = (id: string) => {
    if (id === "yo") return;
    if (elegida) {
      setPuestas((x) => ({ ...Object.fromEntries(Object.entries(x).filter(([, v]) => v !== elegida)), [id]: elegida }));
      setEstado((e) => ({ ...e, [id]: undefined }));
      setElegida(null);
    } else if (puestas[id]) setPuestas((x) => Object.fromEntries(Object.entries(x).filter(([k]) => k !== id)));
  };
  const revisar = () => {
    const e: Record<string, "bien" | "mal"> = {};
    for (const [id, p] of Object.entries(puestas)) e[id] = palabraDeNudo(id, sexo) === p ? "bien" : "mal";
    setEstado(e);
    const primera = Object.entries(e).find(([, v]) => v === "bien");
    if (primera) void sonar(puestas[primera[0]]!);
    setTimeout(() => {
      setPuestas((x) => Object.fromEntries(Object.entries(x).filter(([id]) => e[id] !== "mal")));
      setEstado((s) => Object.fromEntries(Object.entries(s).filter(([, v]) => v === "bien")));
    }, 700);
  };
  const completo = nudos.length > 0 && nudos.every((n) => estado[n.id] === "bien");
  return (
    <View style={styles.gap}>
      <View style={styles.chips}>
        <Chip label="Soy hombre" selected={sexo === "hombre"} onPress={() => cambiar("hombre", nivel)} />
        <Chip label="Soy mujer" selected={sexo === "mujer"} onPress={() => cambiar("mujer", nivel)} />
        {([1, 2, 3] as const).map((n) => (
          <Chip key={n} label={`Nivel ${n}`} selected={nivel === n} onPress={() => cambiar(sexo, n)} />
        ))}
      </View>
      <ThemedText variant="body" style={styles.muted}>
        Toca una palabra y luego su recuadro. Toca un recuadro lleno para devolver la palabra.
      </ThemedText>
      <Card>
        <Arbol sexoYo={sexo} visibles={nudos.map((n) => n.id)} contenido={puestas} onTocar={tocarNudo} estado={estado} />
      </Card>
      <View style={styles.chips}>
        {libres.map((p) => (
          <Pressable key={p} accessibilityRole="button" accessibilityLabel={p} onPress={() => setElegida(elegida === p ? null : p)} style={[styles.ficha, elegida === p ? styles.fichaElegida : null]}>
            <ThemedText variant="bodyMedium">{p}</ThemedText>
          </Pressable>
        ))}
      </View>
      <Button title="Revisar" variant="primary" onPress={revisar} disabled={Object.keys(puestas).length === 0} />
      {completo ? <ThemedText variant="bodyMedium" style={styles.ok}>¡Árbol completo!</ThemedText> : null}
      <ThemedText variant="body" style={styles.pie}>Las tarjetas para imprimir están en piiyaak.com/juegos/familia.</ThemedText>
    </View>
  );
}

function ParejasMiSu() {
  const sonar = useSonar();
  const [mazo, setMazo] = useState(() => mazoMemoria());
  const [abiertas, setAbiertas] = useState<string[]>([]);
  const [hechas, setHechas] = useState<string[]>([]);
  const [ultima, setUltima] = useState<string | null>(null);
  const nueva = () => {
    setMazo(mazoMemoria());
    setAbiertas([]);
    setHechas([]);
    setUltima(null);
  };
  const tocar = (c: (typeof mazo)[number]) => {
    if (abiertas.length === 2 || abiertas.includes(c.clave) || hechas.includes(c.pareja)) return;
    const ab = [...abiertas, c.clave];
    setAbiertas(ab);
    if (ab.length === 2) {
      const [a, b] = ab.map((k) => mazo.find((x) => x.clave === k)!);
      if (a!.pareja === b!.pareja) {
        setHechas((h) => [...h, a!.pareja]);
        setUltima(a!.pareja);
        void sonar(a!.dueno === "mi" ? a!.texto : b!.texto);
        setAbiertas([]);
      } else setTimeout(() => setAbiertas([]), 900);
    }
  };
  const info = PAREJAS_MEMORIA.find((p) => p.id === ultima);
  const fin = hechas.length * 2 === mazo.length;
  return (
    <View style={styles.gap}>
      <ThemedText variant="body" style={styles.muted}>
        Junta la forma con «mi» y la forma con «su» de la misma persona.
      </ThemedText>
      <View style={styles.cartas}>
        {mazo.map((c) => {
          const visible = abiertas.includes(c.clave) || hechas.includes(c.pareja);
          return (
            <Pressable
              key={c.clave}
              accessibilityRole="button"
              accessibilityLabel={visible ? c.texto : "Tarjeta boca abajo"}
              onPress={() => tocar(c)}
              style={[styles.carta, hechas.includes(c.pareja) ? styles.bien : visible ? styles.relacion : styles.oculta]}
            >
              <ThemedText variant="bodyMedium" style={visible ? undefined : styles.ocultaTexto}>
                {visible ? c.texto : "?"}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
      {info ? (
        <ThemedText variant="body">
          {info.mio} · mi {info.corto} — {info.suyo} · su {info.corto}
        </ThemedText>
      ) : null}
      {fin ? <Button title="Otra ronda" variant="primary" onPress={nueva} /> : null}
    </View>
  );
}

const JUEGOS = [
  { id: "llamo", nombre: "¿Cómo lo llamo?" },
  { id: "arbol", nombre: "Arma el árbol" },
  { id: "parejas", nombre: "Parejas: mi y su" },
] as const;

export default function JuegosFamilia() {
  const [juego, setJuego] = useState<(typeof JUEGOS)[number]["id"]>("llamo");
  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText variant="title">Juegos de la familia</ThemedText>
        <ThemedText variant="body" style={styles.muted}>
          La palabra de un pariente depende de quién habla, de la relación y de quién es. Propuesta, pendiente de revisión.
        </ThemedText>
        <View style={styles.chips}>
          {JUEGOS.map((j) => (
            <Chip key={j.id} label={j.nombre} selected={juego === j.id} onPress={() => setJuego(j.id)} />
          ))}
        </View>
        {juego === "llamo" ? <ComoLoLlamo /> : juego === "arbol" ? <ArmaElArbol /> : <ParejasMiSu />}
        <View style={styles.leyenda}>
          {(["mismo", "contrario", "relacion", "yo"] as const).map((k) => (
            <View key={k} style={styles.leyendaItem}>
              <View style={[styles.cuadro, { backgroundColor: COLORES[k].fondo, borderColor: COLORES[k].borde }]} />
              <ThemedText variant="body" style={styles.pie}>
                {k === "mismo" ? "Mismo sexo" : k === "contrario" ? "Sexo contrario" : k === "relacion" ? "Por la relación" : "Yo"}
              </ThemedText>
            </View>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = crearEstilos(() => ({
  content: { gap: spacing.md, padding: spacing.md, paddingBottom: spacing.xl },
  gap: { gap: spacing.sm },
  muted: { color: theme.muted },
  pie: { color: theme.muted, fontSize: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  centro: { alignItems: "center", gap: spacing.sm },
  opciones: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  opcion: { flexBasis: "47%", flexGrow: 1, minHeight: 52, borderRadius: 12, borderWidth: 2, borderColor: theme.border, backgroundColor: theme.card, alignItems: "center", justifyContent: "center" },
  opcionTexto: { fontSize: 18 },
  bien: { backgroundColor: COLORES.mismo.fondo, borderColor: COLORES.mismo.borde },
  mal: { backgroundColor: COLORES.contrario.fondo, borderColor: COLORES.contrario.borde },
  relacion: { backgroundColor: COLORES.relacion.fondo, borderColor: COLORES.relacion.borde },
  respuesta: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flexWrap: "wrap" },
  sxita: { width: 48, height: 48 },
  flex: { flex: 1, minWidth: 160 },
  ficha: { minHeight: 44, paddingHorizontal: 12, justifyContent: "center", borderRadius: 12, borderWidth: 2, borderColor: theme.border, backgroundColor: theme.card },
  fichaElegida: { borderColor: theme.amarilloTierra, backgroundColor: theme.crema },
  ok: { color: theme.success },
  cartas: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  carta: { width: "31%", minHeight: 72, borderRadius: 12, borderWidth: 2, alignItems: "center", justifyContent: "center", padding: 4 },
  oculta: { backgroundColor: COLORES.yo.fondo, borderColor: COLORES.yo.borde },
  ocultaTexto: { color: "#f5f0e6" },
  leyenda: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  leyendaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  cuadro: { width: 12, height: 12, borderRadius: 3, borderWidth: 1 },
}));
