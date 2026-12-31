import { requireOptionalNativeModule } from "expo"

type IconoApp = {
  actual(): string | null
  cambiar(nombre: string): boolean
}

/** null en web, iOS o Expo Go (sin el módulo nativo). */
export default requireOptionalNativeModule<IconoApp>("IconoApp")
