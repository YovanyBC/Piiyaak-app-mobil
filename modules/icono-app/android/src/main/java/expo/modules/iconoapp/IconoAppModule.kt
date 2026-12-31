package expo.modules.iconoapp

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Cambia el ícono de la app entre los activity-alias que declara el plugin
 * plugins/with-iconos-alternos.js (IconoSimbolo, IconoSxita, IconoAbeja…).
 */
class IconoAppModule : Module() {
  /** Los alias «.Icono…» que trae este APK, aunque estén apagados. */
  private fun alias(ctx: Context): List<String> {
    val info = ctx.packageManager.getPackageInfo(
      ctx.packageName,
      PackageManager.GET_ACTIVITIES or PackageManager.MATCH_DISABLED_COMPONENTS
    )
    return (info.activities ?: emptyArray())
      .filter { it.targetActivity != null && it.name.startsWith("${ctx.packageName}.Icono") }
      .map { it.name.removePrefix("${ctx.packageName}.") }
  }

  override fun definition() = ModuleDefinition {
    Name("IconoApp")

    Function("actual") {
      val ctx = appContext.reactContext ?: return@Function null
      val pm = ctx.packageManager
      alias(ctx).firstOrNull { a ->
        val estado = pm.getComponentEnabledSetting(ComponentName(ctx.packageName, "${ctx.packageName}.$a"))
        estado == PackageManager.COMPONENT_ENABLED_STATE_ENABLED ||
          (estado == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && a == "IconoSimbolo")
      }
    }

    Function("cambiar") { nombre: String ->
      val ctx = appContext.reactContext ?: return@Function false
      val alias = alias(ctx)
      if (nombre !in alias) return@Function false
      val pm = ctx.packageManager
      // Primero se activa el nuevo, luego se apagan los demás: nunca queda
      // la app sin ícono en el lanzador.
      pm.setComponentEnabledSetting(
        ComponentName(ctx.packageName, "${ctx.packageName}.$nombre"),
        PackageManager.COMPONENT_ENABLED_STATE_ENABLED,
        PackageManager.DONT_KILL_APP
      )
      for (a in alias) {
        if (a == nombre) continue
        pm.setComponentEnabledSetting(
          ComponentName(ctx.packageName, "${ctx.packageName}.$a"),
          PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
          PackageManager.DONT_KILL_APP
        )
      }
      true
    }
  }
}
