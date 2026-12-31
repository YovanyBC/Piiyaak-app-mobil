/**
 * Íconos de la app (Android): un activity-alias por cada ícono de
 * assets/iconos/lista.json (símbolo, Sxita y las ilustraciones), todos con el
 * sello PIIYAAK en el mismo lugar. El módulo local modules/icono-app los
 * cambia y src/icono-alterno.ts decide cuál toca. Android solo permite íconos
 * que ya vienen en el APK. Se generan con scripts/generar-iconos.py.
 */
const fs = require("fs")
const path = require("path")
const { withAndroidManifest, withAndroidStyles, withDangerousMod } = require("expo/config-plugins")
const lista = require("../assets/iconos/lista.json")

const FONDO = "#F5F0E6"
const nombreDe = (id) => `Icono${id[0].toUpperCase()}${id.slice(1)}`

function conRecursos(config) {
  return withDangerousMod(config, [
    "android",
    async (cfg) => {
      const res = path.join(cfg.modRequest.platformProjectRoot, "app/src/main/res")
      const escribir = (carpeta, nombre, texto) => {
        fs.mkdirSync(path.join(res, carpeta), { recursive: true })
        fs.writeFileSync(path.join(res, carpeta, nombre), texto)
      }
      fs.mkdirSync(path.join(res, "drawable-xxxhdpi"), { recursive: true })
      for (const { id } of lista) {
        fs.copyFileSync(path.join(cfg.modRequest.projectRoot, `assets/iconos/${id}.webp`), path.join(res, "drawable-xxxhdpi", `icono_${id}_fg.webp`))
        escribir(
          "mipmap-anydpi-v26",
          `icono_${id}.xml`,
          `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@color/icono_fondo"/>
  <foreground android:drawable="@drawable/icono_${id}_fg"/>
</adaptive-icon>
`
        )
        // Android 7 (sin íconos adaptables): fondo redondo + la misma imagen.
        escribir(
          "mipmap-anydpi",
          `icono_${id}.xml`,
          `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <item><shape android:shape="oval"><solid android:color="${FONDO}"/></shape></item>
  <item android:drawable="@drawable/icono_${id}_fg"/>
</layer-list>
`
        )
      }
      escribir("values", "icono_fondo.xml", `<?xml version="1.0" encoding="utf-8"?>
<resources><color name="icono_fondo">${FONDO}</color><color name="icono_arranque">#173F35</color></resources>
`)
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
    const nombres = lista.map((x) => nombreDe(x.id))
    app["activity-alias"] = [
      ...(app["activity-alias"] || []).filter((a) => !nombres.some((n) => a.$["android:name"] === `.${n}`)),
      ...lista.map((x) => alias(nombreDe(x.id), `@mipmap/icono_${x.id}`, x.id === "simbolo")),
    ]
    return cfg
  })
}

/** Mientras arranca, la ventana es verde como el encabezado (antes, un pantallazo blanco). */
function conFondo(config) {
  return withAndroidStyles(config, (cfg) => {
    const tema = (cfg.modResults.resources.style || []).find((s) => s.$.name === "AppTheme")
    if (tema) {
      tema.item = (tema.item || []).filter((i) => i.$.name !== "android:windowBackground")
      tema.item.push({ $: { name: "android:windowBackground" }, _: "@color/icono_arranque" })
    }
    return cfg
  })
}

module.exports = function withIconosAlternos(config) {
  return conFondo(conAlias(conRecursos(config)))
}
