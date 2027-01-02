import { Tabs, router } from "expo-router";
import { useFonts } from "expo-font";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
} from "@expo-google-fonts/inter";
import {
  SourceSerif4_400Regular,
  SourceSerif4_600SemiBold,
  SourceSerif4_700Bold,
} from "@expo-google-fonts/source-serif-4";
import { theme, fonts } from "../theme";
import { Home, ArrowDownAZ, Heart, History, Settings, ArrowLeft } from "lucide-react-native";
import { Image, Pressable, Text, View } from "react-native";
import { useEffect } from "react";
import { iniciarIconoAlterno } from "../icono-alterno";
import { iniciarModo, useModo } from "../modo-color";
import { AuthProvider } from "../auth";
import { Sxita } from "../components/sxita";
import { DbProvider } from "../db-context";

const logoWhite = require("../../assets/logo-white.png");

// Antes de pintar: así no se ve un destello claro si la app está en oscuro.
iniciarModo();

/** Flecha «Volver» para las pantallas que no están en la barra inferior. */
function Volver() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Volver"
      hitSlop={12}
      style={{ paddingHorizontal: 12 }}
      onPress={() => (router.canGoBack() ? router.back() : router.navigate("/"))}
    >
      <ArrowLeft color={theme.onTint} size={22} />
    </Pressable>
  );
}

/** Opciones de una pantalla oculta de la barra: sin pestaña y con «Volver». */
const oculta = (title: string) => ({ href: null, title, headerLeft: () => <Volver /> });

/** Fuentes offline desde instalación (al binario del APK, sin red). */
const FONT_MAP = {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  SourceSerif4_400Regular,
  SourceSerif4_600SemiBold,
  SourceSerif4_700Bold,
};

export default function RootLayout() {
  const [fontsLoaded] = useFonts(FONT_MAP);
  const modo = useModo();
  // Ícono de la app: cambia cada día (Ajustes permite dejar uno fijo).
  useEffect(() => iniciarIconoAlterno(), []);
  if (!fontsLoaded) {
    // Carga en milisegundos desde el APK. Sxita saluda mientras tanto.
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: theme.montana }}>
        <Sxita pose="saludando" size={160} />
      </View>
    );
  }

  return (
    <AuthProvider>
      <DbProvider>
        <Tabs
          // «Atrás» vuelve a la pantalla anterior (la lista, el juego o la
          // ficha donde estaba), no siempre a Inicio.
          backBehavior="history"
          // Al cambiar de modo, el contenido se vuelve a montar con los colores nuevos
          // (la pantalla en la que está la persona no cambia).
          screenLayout={({ children }) => (
            <View key={modo} style={{ flex: 1, backgroundColor: theme.background }}>
              {children}
            </View>
          )}
          screenOptions={{
            headerStyle: { backgroundColor: theme.montana },
            headerTintColor: theme.onTint,
            headerTitleStyle: { fontFamily: fonts.sansSemibold },
            tabBarActiveTintColor: theme.primary,
            tabBarInactiveTintColor: theme.muted,
            tabBarStyle: {
              backgroundColor: theme.card,
              borderTopColor: theme.border,
            },
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: "Inicio",
              tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
              headerTitle: () => (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Image source={logoWhite} style={{ width: 28, height: 28 }} resizeMode="contain" />
                  <Text style={{ fontFamily: fonts.serifSemibold, fontSize: 20, color: theme.onTint }}>Nasa Yuwe PIIYAAK</Text>
                </View>
              ),
            }}
          />
          <Tabs.Screen name="explorar" options={{ title: "A-Z", tabBarIcon: ({ color, size }) => <ArrowDownAZ color={color} size={size} /> }} />
          <Tabs.Screen name="favoritos" options={{ title: "Favoritas", tabBarIcon: ({ color, size }) => <Heart color={color} size={size} /> }} />
          <Tabs.Screen name="historial" options={{ title: "Historial", tabBarIcon: ({ color, size }) => <History color={color} size={size} /> }} />
          <Tabs.Screen name="ajustes" options={{ title: "Ajustes", tabBarIcon: ({ color, size }) => <Settings color={color} size={size} /> }} />
          <Tabs.Screen name="ficha/[id]" options={oculta("Ficha")} />
          <Tabs.Screen name="juegos/index" options={oculta("Juegos")} />
          <Tabs.Screen name="juegos/flashcards" options={oculta("Tarjetas")} />
          <Tabs.Screen name="juegos/relacionar" options={oculta("Relaciona")} />
          <Tabs.Screen name="juegos/completar" options={oculta("Completar")} />
          <Tabs.Screen name="juegos/ordena" options={oculta("Ordena")} />
          <Tabs.Screen name="juegos/escucha" options={oculta("Escucha")} />
          <Tabs.Screen name="juegos/memoria" options={oculta("Memoria")} />
          <Tabs.Screen name="juegos/imagenes" options={oculta("Imágenes y sonidos")} />
          <Tabs.Screen name="juegos/familia" options={oculta("Juegos de la familia")} />
          <Tabs.Screen name="sonidos" options={oculta("Sonidos")} />
          <Tabs.Screen name="homofonos" options={oculta("Se escriben igual")} />
          <Tabs.Screen name="encuentro/[id]" options={oculta("Encuentro")} />
          <Tabs.Screen name="familia" options={oculta("La familia")} />
          <Tabs.Screen name="piezas" options={oculta("Sufijos y prefijos")} />
          <Tabs.Screen name="formar" options={oculta("Formar palabras")} />
          <Tabs.Screen name="relatos/index" options={oculta("Relatos")} />
          <Tabs.Screen name="relatos/[id]" options={oculta("Relato")} />
          <Tabs.Screen name="cursos/index" options={oculta("Cursos")} />
          <Tabs.Screen name="cursos/[id]" options={oculta("Curso")} />
          <Tabs.Screen name="cursos/leccion/[id]" options={oculta("Lección")} />
          <Tabs.Screen name="registro" options={oculta("Registro")} />
          <Tabs.Screen name="recuperar" options={oculta("Recuperar")} />
          <Tabs.Screen name="resetear" options={oculta("Resetear")} />
        </Tabs>
      </DbProvider>
    </AuthProvider>
  );
}
