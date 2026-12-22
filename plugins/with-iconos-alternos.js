/**
 * Ícono alterno de la app (Android): agrega dos activity-alias al manifiesto
 * (IconoSimbolo = ícono de siempre, IconoSxita = cara de Sxita) y copia los
 * recursos del ícono de Sxita. El módulo local modules/icono-app los alterna.
 */
const fs = require("fs")
const path = require("path")
const { withAndroidManifest, withDangerousMod } = require("expo/config-plugins")

const FONDO = "#F5F0E6"

function conRecursos(config) {
  return withDangerousMod(config, [
    "android",
    async (cfg) => {
      const res = path.join(cfg.modRequest.platformProjectRoot, "app/src/main/res")
      const raiz = cfg.modRequest.projectRoot
      const copiar = (desde, carpeta, nombre) => {
        const dir = path.join(res, carpeta)
        fs.mkdirSync(dir, { recursive: true })
        fs.copyFileSync(path.join(raiz, desde), path.join(dir, nombre))
      }
      copiar("assets/icon-sxita-fg.png", "drawable", "ic_launcher_sxita_foreground.png")
      copiar("assets/icon-sxita.png", "mipmap-xxxhdpi", "ic_launcher_sxita.png")
      const anydpi = path.join(res, "mipmap-anydpi-v26")
      fs.mkdirSync(anydpi, { recursive: true })
      fs.writeFileSync(
        path.join(anydpi, "ic_launcher_sxita.xml"),
        `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@color/ic_launcher_sxita_fondo"/>
  <foreground android:drawable="@drawable/ic_launcher_sxita_foreground"/>
</adaptive-icon>
`
      )
      const values = path.join(res, "values")
      fs.mkdirSync(values, { recursive: true })
      fs.writeFileSync(
        path.join(values, "ic_launcher_sxita.xml"),
        `<?xml version="1.0" encoding="utf-8"?>
<resources><color name="ic_launcher_sxita_fondo">${FONDO}</color></resources>
`
      )
      return cfg
    },
  ])
}

function esLanzador(filtro) {
  const acciones = (filtro.action || []).map((a) => a.$["android:name"])
  const categorias = (filtro.category || []).map((c) => c.$["android:name"])
  return acciones.includes("android.intent.action.MAIN") && categorias.includes("android.intent.category.LAUNCHER")
}

function conAlias(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application[0]
    const main = (app.activity || []).find((a) => a.$["android:name"] === ".MainActivity")
    if (!main) return cfg
    // El filtro MAIN/LAUNCHER pasa de MainActivity a los alias.
    main["intent-filter"] = (main["intent-filter"] || []).filter((f) => !esLanzador(f))
    const alias = (nombre, icono, activo) => ({
      $: {
        "android:name": `.${nombre}`,
        "android:enabled": activo ? "true" : "false",
        "android:exported": "true",
        "android:icon": icono,
        "android:roundIcon": icono,
        "android:targetActivity": ".MainActivity",
      },
      "intent-filter": [
        {
          action: [{ $: { "android:name": "android.intent.action.MAIN" } }],
          category: [{ $: { "android:name": "android.intent.category.LAUNCHER" } }],
        },
      ],
    })
    app["activity-alias"] = [
      ...(app["activity-alias"] || []).filter((a) => !["IconoSimbolo", "IconoSxita"].some((n) => a.$["android:name"] === `.${n}`)),
      alias("IconoSimbolo", "@mipmap/ic_launcher", true),
      alias("IconoSxita", "@mipmap/ic_launcher_sxita", false),
    ]
    return cfg
  })
}

module.exports = function withIconosAlternos(config) {
  return conAlias(conRecursos(config))
}
