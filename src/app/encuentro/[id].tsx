/**
 * Encuentro: una palabra por pantalla, con su dibujo, el Nasa Yuwe y el
 * español para aprobar, cambiar o comentar, y un espacio para lo que se sabe.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Image, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Check, MessageSquareText, PencilLine, Volume2 } from "lucide-react-native";
import { API_BASE_URL } from "../../api";
import { useAuth } from "../../auth";
import { Button, Card, Chip, Screen, ThemedText } from "../../components/ui";
import { useReproductor } from "../../components/use-reproductor";
import { useDb } from "../../db-context";
import { anotar, cargarEncuentro, enviar, tieneAlgo, VACIO, type Aporte, type Encuentro, type Voto } from "../../encuentro";
import { crearEstilos } from "../../estilos";
import { minHit, radiusScale, spacing, theme } from "../../theme";

const LETRAS = ["ã", "ẽ", "ĩ", "ũ", "ç", "'"];

export default function PantallaEncuentro() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const { store } = useDb();
  const { sonando, tocar } = useReproductor();
  const [e, setE] = useState<Encuentro | null>(null);
  const [mios, setMios] = useState<Record<string, Aporte>>({});
  const [i, setI] = useState(-1);
  const [error, setError] = useState("");
  const [quedan, setQuedan] = useState(0);
  const lista = useRef<ScrollView>(null);

  const mandar = useCallback(async () => {
    if (!store || !session) return;
    const r = await enviar(store, session, id);
    setQuedan(r.quedan);
    setError(r.aviso);
  }, [store, session, id]);

  useEffect(() => {
    if (!store || !session) return;
    let vivo = true;
    cargarEncuentro(store, session, id)
      .then((r) => {
        if (!vivo) return;
        setE(r.encuentro);
        setMios(r.mios);
        const sigue = r.encuentro.fichas.findIndex((f) => !r.mios[f.id]);
        setI(Object.keys(r.mios).length === 0 ? -1 : sigue === -1 ? r.encuentro.fichas.length : sigue);
        void mandar();
      })
      .catch((x: Error) => vivo && setError(x.message));
    return () => {
      vivo = false;
    };
  }, [store, session, id, mandar]);

  // Al volver a la app, y cada 20 s si quedó algo, se intenta enviar de nuevo.
  useEffect(() => {
    const s = AppState.addEventListener("change", (x) => x === "active" && void mandar());
    const t = quedan > 0 ? setInterval(() => void mandar(), 20_000) : null;
    return () => {
      s.remove();
      if (t) clearInterval(t);
    };
  }, [mandar, quedan]);

  const ir = (n: number) => {
    setI(n);
    lista.current?.scrollTo({ y: 0, animated: false });
  };

  if (!session)
    return (
      <Screen>
        <View style={styles.centro}>
          <ThemedText variant="title">Encuentro</ThemedText>
          <ThemedText variant="body">Entre con su cuenta para revisar las palabras. Su nombre queda junto a lo que responda y solo lo ve el equipo.</ThemedText>
          <Button title="Entrar con correo" onPress={() => router.push("/ajustes")} />
          <Button title="Entrar con Google en el navegador" variant="secondary" onPress={() => void Linking.openURL(`${API_BASE_URL}/encuentro/${id}`)} />
        </View>
      </Screen>
    );
  if (!e)
    return (
      <Screen>
        <View style={styles.centro}><ThemedText variant="body">{error || "Cargando…"}</ThemedText></View>
      </Screen>
    );

  const total = e.fichas.length;
  if (i < 0)
    return (
      <Screen>
        <ScrollView contentContainerStyle={styles.centro}>
          <ThemedText variant="title">{e.titulo ?? `Encuentro de ${e.territorio}`}</ThemedText>
          <ThemedText variant="heading">{`${total} palabras para revisar juntos`}</ThemedText>
          <Card style={styles.caja}>
            <ThemedText variant="body">1. Mire el dibujo, la palabra y el español.</ThemedText>
            <ThemedText variant="body">2. Toque «Está bien» o «Cambiar».</ThemedText>
            <ThemedText variant="body">3. Cuente lo que sabe de la palabra.</ThemedText>
          </Card>
          <ThemedText variant="body">Si no está seguro, omítala. Puede volver después.</ThemedText>
          <Button title="Empezar" disabled={!total} onPress={() => ir(0)} />
        </ScrollView>
      </Screen>
    );

  if (i >= total) {
    const faltan = e.fichas.map((f, n) => [f, n] as const).filter(([f]) => !mios[f.id] || mios[f.id]!.omitida);
    return (
      <Screen>
        <ScrollView contentContainerStyle={styles.centro}>
          <ThemedText variant="title">¡Gracias por su palabra!</ThemedText>
          <ThemedText variant="body">{`Revisó ${total - faltan.length} de ${total} palabras.`}</ThemedText>
          {quedan > 0 ? <ThemedText variant="body">{`${quedan} sin enviar. Se envían solas cuando vuelva la señal.`}</ThemedText> : null}
          {error ? <ThemedText variant="body" style={{ color: theme.danger }}>{error}</ThemedText> : null}
          {faltan.length ? (
            <Card style={styles.caja}>
              <ThemedText variant="bodyStrong">Palabras que omitió</ThemedText>
              <View style={styles.fila}>{faltan.map(([f, n]) => <Chip key={f.id} label={f.nasa} onPress={() => ir(n)} />)}</View>
            </Card>
          ) : null}
          <Button title="Ver mis respuestas" variant="secondary" onPress={() => ir(0)} />
        </ScrollView>
      </Screen>
    );
  }

  const f = e.fichas[i]!;
  const a = mios[f.id] ?? VACIO;
  const pon = (c: Partial<Aporte>) => setMios((m) => ({ ...m, [f.id]: { ...(m[f.id] ?? VACIO), omitida: false, ...c } }));
  const seguir = async (omitir: boolean) => {
    const final = omitir ? { ...VACIO, omitida: true } : a;
    setMios((m) => ({ ...m, [f.id]: final }));
    ir(i + 1);
    if (store && e.abierto) {
      await anotar(store, id, session.user.id, f.id, final);
      await mandar();
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.avance}>
          <View style={styles.barra}><View style={[styles.lleno, { width: `${((i + 1) / total) * 100}%` }]} /></View>
          <ThemedText variant="bodyStrong">{`${i + 1}/${total}`}</ThemedText>
        </View>
        <ScrollView ref={lista} contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
          {quedan > 0 ? <ThemedText variant="caption">Guardado en el celular. Se envía cuando haya señal.</ThemedText> : null}
          {error ? <ThemedText variant="body" style={{ color: theme.danger }}>{error}</ThemedText> : null}
          {f.dibujoUrl ? (
            <Parte key={`${f.id}-d`} nombre="el dibujo" voto={a.dibujo} onVoto={(v) => pon({ dibujo: v })} comentario={a.comentarioDibujo} onComentario={(t) => pon({ comentarioDibujo: t || null })}>
              <Image source={{ uri: f.dibujoUrl }} style={styles.dibujo} resizeMode="contain" accessibilityLabel={`Dibujo de ${f.espanol}`} />
            </Parte>
          ) : null}
          <Parte
            key={`${f.id}-n`}
            nombre="la palabra en Nasa Yuwe"
            voto={a.nasa}
            onVoto={(v) => pon({ nasa: v, ...(v === "CAMBIAR" ? {} : { formaSugerida: null }) })}
            comentario={a.comentarioNasa}
            onComentario={(t) => pon({ comentarioNasa: t || null })}
            sugerencia={{ etiqueta: "¿Cómo se escribe o se dice?", valor: a.formaSugerida, letras: true, onCambio: (t) => pon({ formaSugerida: t || null }) }}
          >
            <ThemedText variant="caption">Nasa Yuwe</ThemedText>
            <View style={styles.entre}>
              <ThemedText variant="word" style={styles.palabra} accessibilityLanguage="pbb">{f.nasa}</ThemedText>
              {f.audioUrl ? (
                <Pressable accessibilityRole="button" accessibilityLabel={`Escuchar ${f.nasa}`} style={styles.escuchar} onPress={() => void tocar(f.audioUrl)}>
                  <Volume2 size={22} color={sonando === f.audioUrl ? theme.amarilloTierra : theme.onTint} />
                </Pressable>
              ) : null}
            </View>
          </Parte>
          <Parte
            key={`${f.id}-e`}
            nombre="el español"
            voto={a.espanol}
            onVoto={(v) => pon({ espanol: v, ...(v === "CAMBIAR" ? {} : { espanolSugerido: null }) })}
            comentario={a.comentarioEspanol}
            onComentario={(t) => pon({ comentarioEspanol: t || null })}
            sugerencia={{ etiqueta: "¿Cómo sería en español?", valor: a.espanolSugerido, onCambio: (t) => pon({ espanolSugerido: t || null }) }}
          >
            <ThemedText variant="caption">Español</ThemedText>
            <ThemedText variant="heading">{f.espanol}</ThemedText>
          </Parte>
          <Card style={[styles.caja, styles.saber]}>
            <ThemedText variant="heading">¿Qué sabe de esta palabra?</ThemedText>
            <ThemedText variant="body">Cuándo se usa, de dónde viene, lo que cuentan los mayores.</ThemedText>
            <TextInput multiline accessibilityLabel="Lo que sabe de esta palabra" style={[styles.campo, styles.largo]} value={a.contexto ?? ""} onChangeText={(t) => pon({ contexto: t || null })} />
            {f.contexto ? <ThemedText variant="caption">{`La ficha ya dice: ${f.contexto}`}</ThemedText> : null}
          </Card>
        </ScrollView>
        <View style={styles.pie}>
          {i > 0 ? <Button title="Atrás" variant="ghost" onPress={() => ir(i - 1)} /> : null}
          <Button title="Omitir" variant="secondary" style={{ flex: 1 }} onPress={() => void seguir(true)} />
          <Button title={i + 1 === total ? "Terminar" : "Siguiente"} style={{ flex: 1.5 }} disabled={!tieneAlgo(a)} onPress={() => void seguir(false)} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function Parte(p: {
  nombre: string;
  children: React.ReactNode;
  voto: Voto | null;
  onVoto: (v: Voto | null) => void;
  comentario: string | null;
  onComentario: (t: string) => void;
  sugerencia?: { etiqueta: string; valor: string | null; letras?: boolean; onCambio: (t: string) => void };
}) {
  const [abierto, setAbierto] = useState(!!p.comentario);
  const bien = p.voto === "BIEN";
  const cambiar = p.voto === "CAMBIAR";
  return (
    <Card style={styles.caja}>
      {p.children}
      <View style={styles.botones}>
        <Pressable accessibilityRole="button" accessibilityState={{ selected: bien }} accessibilityLabel={`Está bien ${p.nombre}`} style={[styles.boton, bien && styles.botonBien]} onPress={() => p.onVoto(bien ? null : "BIEN")}>
          <Check size={20} color={bien ? theme.onTint : theme.text} />
          <ThemedText variant="bodyStrong" style={{ color: bien ? theme.onTint : theme.text }}>Está bien</ThemedText>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ selected: cambiar }} accessibilityLabel={`Cambiar ${p.nombre}`} style={[styles.boton, cambiar && styles.botonCambiar]} onPress={() => p.onVoto(cambiar ? null : "CAMBIAR")}>
          <PencilLine size={20} color={cambiar ? theme.onTint : theme.text} />
          <ThemedText variant="bodyStrong" style={{ color: cambiar ? theme.onTint : theme.text }}>Cambiar</ThemedText>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: abierto }} accessibilityLabel={`Comentar ${p.nombre}`} style={[styles.boton, styles.redondo]} onPress={() => setAbierto(!abierto)}>
          <MessageSquareText size={20} color={p.comentario ? theme.terracota : theme.text} />
        </Pressable>
      </View>
      {cambiar && p.sugerencia ? (
        <View style={styles.gap}>
          <ThemedText variant="bodyMedium">{p.sugerencia.etiqueta}</ThemedText>
          <TextInput autoCapitalize="none" autoCorrect={false} accessibilityLabel={p.sugerencia.etiqueta} style={styles.campo} value={p.sugerencia.valor ?? ""} onChangeText={p.sugerencia.onCambio} />
          {p.sugerencia.letras ? (
            <View style={styles.fila}>
              {LETRAS.map((l) => (
                <Pressable key={l} accessibilityRole="button" accessibilityLabel={`Poner ${l === "'" ? "saltillo" : l}`} style={styles.letra} onPress={() => p.sugerencia!.onCambio((p.sugerencia!.valor ?? "") + l)}>
                  <ThemedText variant="heading">{l}</ThemedText>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
      {abierto || (cambiar && !p.sugerencia) ? (
        <TextInput multiline accessibilityLabel={`Comentario sobre ${p.nombre}`} placeholder="Su comentario" placeholderTextColor={theme.muted} style={[styles.campo, styles.medio]} value={p.comentario ?? ""} onChangeText={p.onComentario} />
      ) : null}
    </Card>
  );
}

const styles = crearEstilos(() => ({
  centro: { padding: spacing.lg, gap: spacing.md },
  contenido: { padding: spacing.md, gap: spacing.md },
  caja: { gap: spacing.sm },
  gap: { gap: spacing.sm },
  saber: { borderWidth: 2, borderColor: theme.amarilloTierra },
  fila: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  entre: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm },
  palabra: { flexShrink: 1 },
  escuchar: { width: minHit, height: minHit, borderRadius: radiusScale.full, backgroundColor: theme.montana, alignItems: "center", justifyContent: "center" },
  dibujo: { width: "100%", height: 260, borderRadius: radiusScale.md, backgroundColor: "#f5f0e6" }, // crema en los dos modos: los dibujos son para fondo claro
  avance: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  barra: { flex: 1, height: 10, borderRadius: radiusScale.full, backgroundColor: theme.border, overflow: "hidden" },
  lleno: { height: "100%", backgroundColor: theme.amarilloTierra },
  botones: { flexDirection: "row", gap: spacing.sm },
  boton: { flex: 1, minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: radiusScale.full, borderWidth: 2, borderColor: theme.border },
  redondo: { flex: 0, width: 48 },
  botonBien: { backgroundColor: theme.montana, borderColor: theme.montana },
  botonCambiar: { backgroundColor: "#9a4f2c", borderColor: "#9a4f2c" }, // terracota oscura: el texto blanco se lee
  campo: { minHeight: 48, borderWidth: 1, borderColor: theme.border, borderRadius: radiusScale.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, fontSize: 17, color: theme.text, backgroundColor: theme.background },
  medio: { minHeight: 72, textAlignVertical: "top" },
  largo: { minHeight: 110, textAlignVertical: "top" },
  letra: { minWidth: 46, minHeight: 46, alignItems: "center", justifyContent: "center", borderRadius: radiusScale.md, borderWidth: 1, borderColor: theme.border },
  pie: { flexDirection: "row", gap: spacing.sm, padding: spacing.md, borderTopWidth: 1, borderTopColor: theme.border, backgroundColor: theme.background },
}));
