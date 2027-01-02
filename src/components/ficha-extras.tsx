/**
 * Partes nuevas de la ficha (como en la web): ejemplos de uso con las palabras
 * enlazadas y las formas registradas de la palabra. Se piden en línea y
 * quedan guardadas para verlas sin conexión.
 */
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { theme, spacing } from "../theme";
import { crearEstilos } from "../estilos";
import { Card, Chip, ThemedText } from "./ui";
import { SelloIcono } from "./sello-icono";
import type { KV } from "../contenido-remoto";
import { useIndice } from "../buscar/indice";
import { ejemplosDeFicha, formasYConjugaciones, type ConjugacionWeb, type EjemploWeb, type FormasWeb, type PiezaExplicada } from "../contenido-web";
import { PiezasPalabra } from "./piezas-palabra";
import { parseEjemplos } from "../ejemplos";
import { explicarPieza } from "../ejemplos-piezas";
import { BotonCopiar } from "./boton-copiar";

type Antiguo = { nasaYuwe: string; spanish: string };

export function EjemplosFicha({
  kv,
  fichaId,
  examples,
  verForma,
  territorio,
}: {
  kv: KV | null;
  fichaId: string;
  examples: unknown;
  verForma: (t: string) => string;
  territorio?: string | null;
}) {
  const [nuevos, setNuevos] = useState<EjemploWeb[]>([]);
  const [todos, setTodos] = useState(false);
  // Palabra tocada: «ejemplo:orden».
  const [abierta, setAbierta] = useState<string | null>(null);
  useEffect(() => {
    let vivo = true;
    if (kv) void ejemplosDeFicha(kv, fichaId, territorio).then((e) => vivo && setNuevos(e)).catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [kv, fichaId, territorio]);
  const antiguos = (parseEjemplos(examples as string | null) as Antiguo[]).filter((e) => e.nasaYuwe || e.spanish);
  const total = nuevos.length + antiguos.length;
  if (total === 0) return null;
  const n = todos ? nuevos : nuevos.slice(0, 1);
  const a = todos ? antiguos : nuevos.length ? [] : antiguos.slice(0, 1);
  return (
    <Card>
      <ThemedText variant="bodyMedium">Ejemplos de uso</ThemedText>
      {n.map((e) => {
        const tocada = abierta?.startsWith(`${e.id}:`) ? e.piezas[Number(abierta.split(":")[1])] : undefined;
        return (
          <View key={e.id} style={styles.ejemplo}>
            {e.adaptado ? (
              <>
                <ThemedText variant="bodyMedium" accessibilityLanguage="pbb">
                  {e.adaptado.lenta}
                </ThemedText>
                <ThemedText variant="body" style={styles.pie}>
                  Adaptado a {e.adaptado.territorio}. En {e.territorio ?? "Kwẽe Zi'j"}:
                </ThemedText>
              </>
            ) : null}
            <View style={styles.palabras}>
              {e.piezas.map((p, i) => {
                const propia = p.fichaId === fichaId;
                const tocable = !!p.fichaId || !!p.segmentos?.length;
                return (
                  <Pressable
                    key={i}
                    disabled={!tocable}
                    onPress={() => setAbierta(abierta === `${e.id}:${i}` ? null : `${e.id}:${i}`)}
                    accessibilityRole={tocable ? "button" : undefined}
                    accessibilityHint={tocable ? "Muestra de qué está hecha la palabra" : undefined}
                    hitSlop={4}
                  >
                    <ThemedText
                      variant="bodyMedium"
                      accessibilityLanguage="pbb"
                      style={propia ? styles.resaltada : tocable ? styles.enlace : undefined}
                    >
                      {p.texto}
                    </ThemedText>
                  </Pressable>
                );
              })}
              <BotonCopiar texto={e.adaptado?.lenta ?? e.rapida ?? e.lenta} tamano={16} />
            </View>
            {tocada ? (
              <View style={styles.detalle}>
                <ThemedText variant="body" accessibilityLanguage="pbb">
                  {explicarPieza(tocada) ?? tocada.texto}
                </ThemedText>
                {tocada.fichaId && tocada.fichaId !== fichaId ? (
                  <ThemedText
                    variant="body"
                    style={styles.mas}
                    onPress={() => router.push({ pathname: "/ficha/[id]", params: { id: tocada.fichaId as string } })}
                  >
                    Ver la ficha →
                  </ThemedText>
                ) : null}
              </View>
            ) : null}
            {e.rapida && e.rapida !== e.lenta ? (
              <ThemedText variant="body" style={styles.muted}>
                Palabra por palabra: {e.lenta}
              </ThemedText>
            ) : null}
            <ThemedText variant="body">{e.es}</ThemedText>
            <SelloIcono validado={e.estado === "VALIDADO"} territorio={e.territorio} cosa="Ejemplo" />
          </View>
        );
      })}
      {a.map((e, i) => (
        <View key={`a${i}`} style={styles.ejemplo}>
          {e.nasaYuwe ? <ThemedText variant="bodyMedium">{verForma(e.nasaYuwe)}</ThemedText> : null}
          {e.spanish ? <ThemedText variant="body" style={styles.muted}>{e.spanish}</ThemedText> : null}
        </View>
      ))}
      {total > 1 ? (
        <Pressable accessibilityRole="button" onPress={() => setTodos((t) => !t)} hitSlop={8}>
          <ThemedText variant="body" style={styles.mas}>
            {todos ? "Ver menos ▲" : `Ver más ejemplos (${total - 1}) ▼`}
          </ThemedText>
        </Pressable>
      ) : null}
    </Card>
  );
}

/** Nombres cortos para los botones de tiempo (como en la web). */
const NOMBRE_CORTO: Record<string, string> = {
  cumplida: "Acaba de…",
  presente: "Presente",
  proceso: "En proceso",
  noVisto: "Estaba (no lo vi)",
  posicion: "En la posición",
  costumbre: "Costumbre",
  reciente: "Pasado reciente",
  lejano: "Pasado lejano",
  pasado: "Pasado",
  va: "Va a…",
  futuro: "Futuro",
  negacion: "No",
  noReciente: "Pasado reciente",
  noLejano: "Pasado lejano",
  noQuerer: "No quiere…",
  prohibicion: "No lo hagas",
  preguntaPresente: "¿Lo hace?",
  preguntaCumplida: "¿Lo hizo?",
  preguntaQuerer: "¿Quiere…?",
  querer: "Quiere…",
  invitacion: "Invitación",
  orden: "Orden",
  gerundio: "…-ando",
  a: "A…",
  deber: "Debe…",
  agente: "El que…",
};
/** Los tiempos, agrupados por lo que se quiere decir (como en la web). Uno que la app no conozca queda en «Otras formas». */
const MODOS: { id: string; nombre: string; tiempos: string[] }[] = [
  { id: "afirmar", nombre: "Decir", tiempos: ["cumplida", "presente", "proceso", "noVisto", "posicion", "costumbre", "lejano", "reciente", "pasado", "va", "futuro"] },
  { id: "negar", nombre: "Decir que no", tiempos: ["negacion", "noReciente", "noLejano", "noQuerer", "prohibicion"] },
  { id: "preguntar", nombre: "Preguntar", tiempos: ["preguntaPresente", "preguntaCumplida", "preguntaQuerer"] },
  { id: "pedir", nombre: "Querer y pedir", tiempos: ["querer", "invitacion", "orden"] },
  { id: "otras", nombre: "Otras formas", tiempos: ["gerundio", "a", "deber", "agente"] },
];
export function agruparTiempos<T extends { id: string }>(grupos: T[]): { id: string; nombre: string; grupos: T[] }[] {
  const conocidos = new Set(MODOS.flatMap((m) => m.tiempos));
  return MODOS.map((m) => ({
    id: m.id,
    nombre: m.nombre,
    grupos: [...m.tiempos.flatMap((t) => grupos.filter((g) => g.id === t)), ...(m.id === "otras" ? grupos.filter((g) => !conocidos.has(g.id)) : [])],
  })).filter((m) => m.grupos.length > 0);
}
/** El botón ya dice el tiempo: no se repite en cada línea. */
const sinTiempo = (t: string) => t.replace(/(, )?(pasado reciente|pasado lejano|costumbre|no lo vi)\)$/, ")").replace(/ \(\)$/, "");

/** Una forma que se abre para verla parte por parte. */
function FormaPartida({ c, explicadas, verForma, enLinea }: { c: ConjugacionWeb; explicadas: Record<string, PiezaExplicada>; verForma: (t: string) => string; enLinea?: boolean }) {
  const [abierta, setAbierta] = useState(false);
  const texto = [c.forma, ...(c.tambien ?? [])].map(verForma).join(" / ");
  return (
    <View style={styles.forma}>
      <Pressable
        disabled={!c.piezas?.length}
        accessibilityRole={c.piezas?.length ? "button" : undefined}
        accessibilityState={c.piezas?.length ? { expanded: abierta } : undefined}
        accessibilityHint={c.piezas?.length ? "Muestra la palabra parte por parte" : undefined}
        onPress={() => setAbierta((v) => !v)}
        hitSlop={4}
      >
        <ThemedText variant="bodyMedium" style={styles.resaltadaSinLinea} accessibilityLanguage="pbb">
          {texto}
          {enLinea ? <ThemedText variant="body">{` — ${c.significado}`}</ThemedText> : null}
        </ThemedText>
        {enLinea ? null : <ThemedText variant="body" style={styles.pie}>{sinTiempo(c.significado)}</ThemedText>}
      </Pressable>
      {abierta && c.piezas ? <PiezasPalabra piezas={c.piezas} explicadas={explicadas} verForma={verForma} /> : null}
    </View>
  );
}

const VACIO: FormasWeb = { formas: [], conjugaciones: [], territorioId: "wila", piezas: {}, agente: null, vieneDe: null, nombre: [], partes: null };

export function FormasFicha({ kv, fichaId, verForma, territorio, abierta = false }: { kv: KV | null; fichaId: string; verForma: (t: string) => string; territorio?: string | null; /** Mostrar las conjugaciones de una vez. */ abierta?: boolean }) {
  const [d, setD] = useState<FormasWeb>(VACIO);
  const [todas, setTodas] = useState(false);
  const [verConj, setVerConj] = useState(abierta);
  const [elegido, setElegido] = useState<string | null>(null);
  const nombreTerritorio = useIndice(kv)?.territorios[d.territorioId] ?? "Kwẽe Zi'j";
  useEffect(() => {
    let vivo = true;
    if (kv) void formasYConjugaciones(kv, fichaId, territorio).then((x) => vivo && setD(x)).catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [kv, fichaId, territorio]);
  const { formas, conjugaciones: grupos } = d;
  const pariente = d.agente ?? d.vieneDe;
  if (formas.length === 0 && grupos.length === 0 && !pariente && d.nombre.length === 0 && !d.partes) return null;
  // Estas formas no cambian con «Mi territorio»: se dice de dónde son.
  const sitios = [...new Set(formas.map((f) => f.territorio))];
  const deUnSitio = sitios.length === 1 ? sitios[0] : null;
  const visibles = todas ? formas : formas.slice(0, 4);
  const modos = agruparTiempos(grupos);
  const modo = modos.find((m) => m.grupos.some((g) => g.id === elegido)) ?? modos[0];
  const grupo = modo?.grupos.find((g) => g.id === elegido) ?? modo?.grupos[0];
  return (
    <Card>
      {formas.length > 0 ? <ThemedText variant="bodyMedium">{`Formas de la palabra${deUnSitio ? ` en ${deUnSitio}` : ""}`}</ThemedText> : null}
      {visibles.map((f) => (
        <View key={f.id} style={styles.forma}>
          <ThemedText variant="body">
            <ThemedText variant="bodyMedium" style={styles.resaltadaSinLinea} accessibilityLanguage="pbb">
              {verForma(f.forma)}
            </ThemedText>
            {" — "}
            {f.significado || f.rasgos}
          </ThemedText>
        </View>
      ))}
      {formas.length > 4 ? (
        <Pressable accessibilityRole="button" onPress={() => setTodas((t) => !t)} hitSlop={8}>
          <ThemedText variant="body" style={styles.mas}>
            {todas ? "Ver menos ▲" : `Ver todas (${formas.length}) ▼`}
          </ThemedText>
        </Pressable>
      ) : null}
      {modo && grupo ? (
        <>
          <View style={[styles.cabeza, formas.length > 0 ? styles.separado : null]}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: verConj }} onPress={() => setVerConj((v) => !v)} hitSlop={8}>
              <ThemedText variant="bodyMedium">{`Conjugaciones en ${nombreTerritorio} ${verConj ? "▲" : "▼"}`}</ThemedText>
            </Pressable>
            {verConj ? <SelloIcono validado={false} /> : null}
          </View>
          {verConj ? (
            <>
              <View style={styles.modos}>
                {modos.map((m) => (
                  <Pressable
                    key={m.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: m.id === modo.id }}
                    onPress={() => setElegido(m.grupos[0]!.id)}
                    style={[styles.modo, m.id === modo.id ? styles.modoActivo : null]}
                  >
                    <ThemedText variant="body" style={m.id === modo.id ? styles.modoTextoActivo : styles.muted}>
                      {m.nombre}
                    </ThemedText>
                  </Pressable>
                ))}
              </View>
              <View style={styles.tiempos}>
                {modo.grupos.map((g) => (
                  <Chip key={g.id} label={NOMBRE_CORTO[g.id] ?? g.nombre} selected={g.id === grupo.id} onPress={() => setElegido(g.id)} />
                ))}
              </View>
              {grupo.formas.map((c) => (
                <FormaPartida key={`${grupo.id}|${c.persona}|${c.forma}`} c={c} explicadas={d.piezas} verForma={verForma} />
              ))}
            </>
          ) : null}
        </>
      ) : null}
      {d.partes ? (
        <>
          <ThemedText variant="bodyMedium">Partes de la palabra</ThemedText>
          <PiezasPalabra piezas={d.partes} explicadas={d.piezas} verForma={verForma} />
        </>
      ) : null}
      {d.nombre.length > 0 ? (
        <>
          <ThemedText variant="bodyMedium">Con sufijos</ThemedText>
          {d.nombre.map((c) => (
            <FormaPartida key={c.forma} c={c} explicadas={d.piezas} verForma={verForma} enLinea />
          ))}
        </>
      ) : null}
      {pariente ? (
        <ThemedText variant="body" style={styles.separado} onPress={() => router.push({ pathname: "/ficha/[id]", params: { id: pariente.id } })} accessibilityRole="link">
          {d.agente ? "El que lo hace: " : "Viene de: "}
          <ThemedText variant="bodyMedium" style={styles.resaltadaSinLinea} accessibilityLanguage="pbb">
            {verForma(pariente.forma)}
          </ThemedText>
          {` — ${pariente.spanish}`}
        </ThemedText>
      ) : null}
    </Card>
  );
}

const styles = crearEstilos(() => ({
  ejemplo: { gap: 2, marginTop: spacing.sm, paddingLeft: spacing.sm, borderLeftWidth: 2, borderLeftColor: theme.terracota },
  forma: { marginTop: spacing.xs },
  cabeza: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: spacing.sm },
  separado: { marginTop: spacing.md },
  tiempos: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginTop: spacing.xs },
  modos: { flexDirection: "row", flexWrap: "wrap", columnGap: spacing.md, marginTop: spacing.xs },
  modo: { minHeight: 40, justifyContent: "center", borderBottomWidth: 2, borderBottomColor: "transparent" },
  modoActivo: { borderBottomColor: theme.primary },
  modoTextoActivo: { color: theme.primary, fontWeight: "700" },
  muted: { color: theme.muted },
  pie: { color: theme.muted, fontSize: 12 },
  mas: { color: theme.primary, marginTop: spacing.sm, fontWeight: "600" },
  resaltada: { fontWeight: "700", textDecorationLine: "underline", textDecorationColor: theme.terracota },
  resaltadaSinLinea: { color: theme.primary, fontWeight: "700" },
  enlace: { textDecorationLine: "underline", textDecorationStyle: "dotted" },
  palabras: { flexDirection: "row", flexWrap: "wrap", columnGap: 6, alignItems: "center" },
  detalle: { backgroundColor: theme.crema, borderRadius: 8, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, marginVertical: 2 },
}));
