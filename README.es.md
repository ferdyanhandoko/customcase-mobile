<p align="center">
  <img src="public/brand/logo-icon.png" width="112" height="112" alt="Custom Case Studio logo" />
</p>

# Custom Case Studio — Diseñador de Fundas 3D para Teléfono

[![CI](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml/badge.svg)](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml)

**Demo en vivo:** [custom3dcase.vercel.app](https://custom3dcase.vercel.app/)

[English](README.md) · [Bahasa Indonesia](README.id.md) · [中文（简体）](README.zh.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · **Español** · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md)

Aplicación web para diseñar fundas de teléfono personalizadas sobre un modelo 3D:
pinta patrones en la parte trasera de la funda, añade imágenes/texto, elige el
modelo de teléfono y el material de la funda, y luego descarga el diseño o su
render 3D.

Construida con Next.js 16, React 19, TypeScript, Tailwind CSS 4,
Three.js / @react-three/fiber / @react-three/drei.

## Vista previa

![Demostración animada: diseñando una funda de teléfono con temática de atardecer neón en Custom Case Studio](docs/assets/preview.gif)

[Mira el video de demostración en alta calidad (MP4, 9,2 s)](docs/assets/preview.mp4)

### Capturas de pantalla

**Editor de escritorio — tema oscuro**

![Editor de escritorio mostrando un diseño personalizado de atardecer neón sobre una funda de teléfono 3D](docs/assets/desktop-editor.png)

**Editor de escritorio — tema claro**

![Editor de escritorio en tema claro con el mismo diseño personalizado de funda de teléfono](docs/assets/desktop-editor-light.png)

**Editor móvil**

<p align="center">
  <img src="docs/assets/mobile-editor.png" alt="Editor móvil adaptable con navegación inferior y vista previa de la funda en 3D" width="320" />
</p>

## Interfaz

- **Tutorial contextual**: un foco de bienvenida único explica el espacio de trabajo 3D y luego aparecen consejos breves a medida que descubres herramientas, añades capas o abres Exportar. Los consejos siguen el idioma de la interfaz y se recuerdan en `localStorage`.

El diseño del editor sigue el patrón de Adobe Photoshop:

- **Barra de herramientas superior** (`src/components/PaintToolbar.tsx`): todas
  las herramientas de pintura (mover, pincel, aerógrafo, dedo, desenfocar,
  borrador, rellenar área, cuentagotas, línea, rectángulo, elipse), simetría, modo
  de forma, tamaño de pincel, opacidad y botones para añadir capa/imagen/texto.
- **Capas de pintura** (`src/components/LayerPanel.tsx`, `src/lib/paint-engine.ts`):
  añade tantas capas de pintura al estilo Photoshop como necesites desde la barra
  de herramientas o el panel de capas. Cada capa de pintura tiene su propio lienzo
  ráster, así que el pincel, el borrador, el relleno, las formas y la simetría solo
  afectan a la capa de pintura seleccionada, mientras que el orden de capas decide
  cómo se mezcla con imágenes y texto. Las capas de pintura se pueden seleccionar,
  renombrar, reordenar, duplicar, ocultar, bloquear o eliminar (la última capa de
  pintura permanece); pintar se bloquea con un aviso cuando la capa de pintura
  seleccionada está oculta o bloqueada.
- **Imágenes y texto directamente sobre la funda 3D**
  (`src/components/TransformGizmo.tsx`, `src/components/PainterOverlay.tsx`,
  `src/lib/layer-transform.ts`): tras pulsar **Imagen** (o **Texto** / pegatina),
  la capa aparece directamente sobre la funda y se activa automáticamente la
  herramienta **Mover (V)**. En la superficie de la funda 3D: arrastra la imagen
  para moverla, arrastra un tirador de esquina para cambiar el tamaño (la
  proporción de la imagen permanece fija) y arrastra el tirador superior para
  rotarla. Los cambios se sincronizan al instante con el panel 2D de Capas y
  Área de Impresión, se guardan en el historial de deshacer/rehacer, y el gizmo
  no se exporta en el PNG del render 3D.
- **Cursor del lienzo** (`src/lib/tool-cursors.ts`): el cursor en el viewport 3D
  cambia al icono de la herramienta activa (con el punto activo en la punta de
  trabajo) para pincel, aerógrafo, dedo, desenfocar, borrador, rellenar área,
  cuentagotas y mover; las herramientas de forma (línea, rectángulo, elipse) usan
  un cursor **en cruz**. Se aplica tanto al seleccionar desde la barra como con
  los atajos de teclado V/B/S/U/K/E/F/I/L/R/O. Mientras se orbita la cámara (clic
  derecho / Shift+arrastrar) el cursor se vuelve `grabbing` y vuelve tras soltar.
- **Aerógrafo, dedo y desenfocar** (`spray`, `smudge`, `blur`): el aerógrafo
  dispersa puntos de pintura suaves (más densos con pinceles grandes), el dedo
  arrastra el color existente a lo largo del trazo y desenfocar suaviza los
  píxeles bajo el pincel. Respetan la simetría, la opacidad, el tamaño del pincel
  y la máscara del recorte de cámara, pintan en la capa de pintura activa
  (bloqueado con aviso si está oculta o bloqueada) y admiten deshacer/rehacer y
  Esc para cancelar.
- **Herramientas de forma** (`line`, `rect`, `ellipse`): las formas nunca se
  colocan automáticamente en el centro. El usuario arrastra desde un punto
  inicial en la superficie de la funda para colocarlas y dimensionarlas, con
  vista previa en vivo y una lectura de tamaño en **mm** que sigue al cursor.
  Mantén **Shift** para bloquear cuadrado / círculo o líneas múltiplo de 45°,
  pulsa **Esc** para cancelar. Un clic sin arrastrar no crea ninguna forma ni
  añade nada al historial.
- **Barra lateral izquierda**: selección del modelo de teléfono, material de la
  funda, color del cuerpo, pegatinas y proyectos.
- **Barra lateral derecha**: panel **Capas**, panel **Color**, y luego Área de
  Impresión 2D + controles de vista.
- **Panel de Color** (`src/components/ColorPanel.tsx`): selector de color HSV con
  cuadrado de saturación/brillo y deslizador de tono arrastrable, entradas HEX &
  RGB, paleta rápida, colores recientes y un **banco de colores personalizados**
  (guardado en `localStorage`) que se puede aplicar al color del pincel o al
  color del cuerpo de la funda.
- **Tableta (768–1279px)**: los paneles izquierdo y derecho se abren mediante
  botones de cajón en la cabecera. **Móvil (<768px)**: la barra superior sigue
  visible (con desplazamiento horizontal) y los paneles se acceden mediante la
  navegación inferior (Funda, Color, Capa, Pegatina, Ver).

## Idiomas

- El selector de idioma está en la **cabecera** como desplegable (no botones
  segmentados).
- Idioma predeterminado: **English**. La elección del usuario se guarda en
  `localStorage` (`ccs.locale`) y el atributo `<html lang>` sigue al idioma
  activo.
- Idiomas compatibles (10): English, Bahasa Indonesia, 中文（简体）, 日本語,
  한국어, Español, Français, Deutsch, Português, Русский.
- Los diccionarios English/Indonesian están en `src/lib/i18n/dict-common.ts`,
  `dict-tools.ts`, `dict-panels.ts`, `dict-scene.ts`; los diccionarios de otros
  idiomas están en `src/lib/i18n/locales/*.ts` con el tipo
  `Record<TranslationKey, string>`, por lo que la completitud de todas las
  claves está garantizada en compilación. La lista de idiomas se configura en
  `src/lib/i18n/languages.ts`.

## Ejecución

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

## Modelo 3D de la funda

La geometría de la funda se genera de forma procedural (`src/lib/outline.ts`,
`src/lib/case-spec.ts`, `src/lib/case-geometry.ts`) en milímetros y luego se
escala a unidades de escena (`1 unit = 35 mm`). La forma de la funda sigue a las
fundas protectoras reales: paredes laterales + bordes redondeados, placa trasera
con recorte para la cámara, labio frontal de pantalla, labio protector de cámara,
relieves de botones, aberturas USB-C y altavoz en la parte inferior, y un panel
de impresión con proporción de lienzo 5:12 sin distorsión.

El módulo de cámara, el cristal de la pantalla y el cuerpo del teléfono dentro de
la funda se usan como referencia de forma y dimensiones (no es solo una funda
vacía). Las dimensiones del teléfono se basan en las siguientes referencias
públicas:

| Modelo en la app     | Referencia                       | Dimensiones (mm)      | Fuente                                                                                                             |
| -------------------- | -------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------ |
| iPhone 15 Pro        | Apple iPhone 15 Pro              | 70,6 × 146,61 × 8,25  | Apple Accessory Design Guidelines (plano dimensional, citado vía Xem Studio)                                       |
| iPhone 15 Pro Max    | Apple iPhone 15 Pro Max          | 76,73 × 159,86 × 8,25 | ídem                                                                                                               |
| iPhone 15            | Apple iPhone 15                  | 71,63 × 147,64 × 7,81 | ídem                                                                                                               |
| Galaxy S24 Ultra     | Samsung Galaxy S24 Ultra         | 79,0 × 162,3 × 8,6    | Especificaciones oficiales de Samsung; radio de esquina ≈ 6 mm; disposición de cámaras medida de renders oficiales |
| Pixel 8 Pro          | Google Pixel 8 Pro               | 76,5 × 162,6 × 8,8    | Especificaciones de Google Store; visor y lentes medidos de renders oficiales                                      |
| Galaxy Z Fold5       | Samsung Galaxy Z Fold5 (plegado) | 67,1 × 154,9 × 13,4   | Especificaciones oficiales de Samsung; disposición de cámaras estimada de renders oficiales                        |
| Xiaomi 14            | Xiaomi 14                        | 71,5 × 152,8 × 8,2    | Especificaciones oficiales de Xiaomi; disposición de cámaras estimada de renders oficiales                         |
| Xiaomi 14 Ultra      | Xiaomi 14 Ultra                  | 75,3 × 161,4 × 9,2    | Especificaciones oficiales de Xiaomi; disposición de cámaras estimada de renders oficiales                         |
| Redmi Note 13 Pro 5G | Redmi Note 13 Pro 5G             | 74,24 × 161,15 × 7,98 | Especificaciones oficiales de Xiaomi; disposición de cámaras estimada de renders oficiales                         |
| Galaxy S24           | Samsung Galaxy S24               | 70,6 × 147,0 × 7,6    | Especificaciones oficiales de Samsung; disposición de cámaras estimada de renders oficiales                        |
| Galaxy A55           | Samsung Galaxy A55               | 77,4 × 161,1 × 8,2    | Especificaciones oficiales de Samsung; disposición de cámaras estimada de renders oficiales                        |

Nota: las posiciones de cámara no publicadas en planos dimensionales oficiales
(Pixel 8 Pro, Galaxy Z Fold5, Xiaomi 14, Xiaomi 14 Ultra, Redmi Note 13 Pro 5G, Galaxy S24, Galaxy A55, parte de la disposición del S24 Ultra) son
estimaciones medidas a partir de renders oficiales, no cifras oficiales del
fabricante.

## Scripts

```bash
npm run dev    # servidor de desarrollo
npm run build  # build de producción
npm run start  # ejecutar el resultado del build
npm run lint   # eslint
npm run typecheck # verificación de tipos (genera primero los tipos de rutas de Next.js)
```

## Contribuir

¡Las contribuciones son bienvenidas! Consulta [`CONTRIBUTING.md`](CONTRIBUTING.md) para la configuración, convenciones de código, reglas de traducción y la lista de verificación de pull requests.

## Licencia

Este proyecto está licenciado bajo la [Apache License 2.0](LICENSE). Consulta el
archivo [`LICENSE`](LICENSE) para el texto completo.

Copyright © 2026 ferdyanhandoko.

### Descargo de responsabilidad

This project is an independent open-source tool and is not affiliated with, endorsed by, or sponsored by Apple Inc. or any other device manufacturers. Device names (e.g., iPhone 15) are used solely to indicate case compatibility.
