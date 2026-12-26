<p align="center">
  <img src="public/brand/logo-icon.png" width="112" height="112" alt="Custom Case Studio logo" />
</p>

# Custom Case Studio — 3D Phone Case Designer

[![CI](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml/badge.svg)](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml)

**Live demo:** [custom3dcase.vercel.app](https://custom3dcase.vercel.app/)

**English** · [Bahasa Indonesia](README.id.md) · [中文（简体）](README.zh.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md)

A web app for designing custom phone cases on a 3D model: paint patterns on the
back of the case, add images/text, choose a phone model and case material, then
download the design or its 3D render.

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4,
Three.js / @react-three/fiber / @react-three/drei.

## Preview

![Animated demo: designing a neon sunset phone case in Custom Case Studio](docs/assets/preview.gif)

[Watch the full-quality demo video (MP4, 9.2 s)](docs/assets/preview.mp4)

### Screenshots

**Desktop editor — dark theme**

![Desktop editor showing a custom neon sunset design on a 3D phone case](docs/assets/desktop-editor.png)

**Desktop editor — light theme**

![Desktop editor in light theme with the same custom phone case design](docs/assets/desktop-editor-light.png)

**Mobile editor**

<p align="center">
  <img src="docs/assets/mobile-editor.png" alt="Responsive mobile editor with bottom navigation and 3D case preview" width="320" />
</p>

## Interface

- **Contextual onboarding**: a one-time welcome spotlight explains the 3D workspace, then short tips appear progressively when you discover tools, add layers, or open Export. Tips follow the selected interface language and are remembered in `localStorage`.

The editor layout follows Adobe Photoshop patterns:

- **Top toolbar** (`src/components/PaintToolbar.tsx`): all painting tools (move,
  brush, spray, smudge, blur, eraser, fill area, eyedropper, line, rectangle,
  ellipse), symmetry, shape mode, brush size, opacity, and add layer / image /
  text buttons.
- **Paint layers** (`src/components/LayerPanel.tsx`, `src/lib/paint-engine.ts`):
  add as many Photoshop-style paint layers as needed from the toolbar or Layers
  panel. Each paint layer has its own raster canvas, so brush, eraser, fill,
  shapes, and symmetry only affect the selected paint layer while layer order
  decides how it stacks with images and text. Paint layers can be selected,
  renamed, reordered, duplicated, hidden, locked, or deleted (the last paint
  layer stays); painting is blocked with a message when the selected paint
  layer is hidden or locked.
- **Images & text directly on the 3D case** (`src/components/TransformGizmo.tsx`,
  `src/components/PainterOverlay.tsx`, `src/lib/layer-transform.ts`): after
  clicking **Image** (or **Text** / sticker), the layer appears directly on the
  case and the **Move (V)** tool activates automatically. On the 3D case surface:
  drag the image to move it, drag a corner handle to resize it (image aspect
  ratio stays locked), and drag the top handle to rotate. Changes sync immediately
  with the 2D Layers & Print Area panel, are stored in the undo/redo history,
  and the gizmo is not exported in the 3D render PNG.
- **Canvas cursor** (`src/lib/tool-cursors.ts`): the cursor in the 3D viewport
  changes to the active tool icon (with the hotspot at the working tip) for
  brush, spray, smudge, blur, eraser, fill area, eyedropper, and move tools;
  shape tools (line, rectangle, ellipse) use a **crosshair** cursor. Applies both
  when selected via the toolbar and via keyboard shortcuts V/B/S/U/K/E/F/I/L/R/O.
  While orbiting the camera (right-click / Shift+drag) the cursor becomes
  `grabbing` and returns after release.
- **Spray, smudge & blur** (`spray`, `smudge`, `blur`): spray scatters soft paint
  dots (denser as the brush size grows), smudge pulls existing color along the
  drag, and blur softens the pixels under the brush. They respect symmetry,
  opacity, brush size, and the camera-cutout mask, paint on the active paint
  layer (blocked with a message when hidden or locked), and support undo/redo
  and Esc cancel.
- **Shape tools** (`line`, `rect`, `ellipse`): shapes are never placed
  automatically at the center. The user drags from a starting point on the case
  surface to place and size them, with a live preview and an **mm** size readout
  that follows the cursor. Hold **Shift** to lock to a square / circle or
  45°-multiple line, press **Esc** to cancel. Clicking without dragging places
  no shape and adds nothing to history.
- **Left sidebar**: phone model selection, case material, body color, stickers,
  and projects.
- **Right sidebar**: **Layers** panel, **Color** panel, then 2D Print Area +
  view controls.
- **Color panel** (`src/components/ColorPanel.tsx`): HSV color picker with a
  saturation/brightness square and draggable hue slider, HEX & RGB inputs, quick
  palette, recent colors, and a **custom color bank** (stored in `localStorage`)
  that can be applied to either the brush color or the case body color.
- **Tablet (768–1279px)**: left & right panels open via drawer buttons in the
  header. **Mobile (<768px)**: the top toolbar stays visible (horizontally
  scrollable) and panels are accessed via bottom navigation (Case, Color,
  Layer, Sticker, View).

## Languages

- The language picker is in the **header** as a dropdown (not segmented
  buttons).
- Default language: **English**. The user's choice is stored in `localStorage`
  (`ccs.locale`) and the `<html lang>` attribute follows the active language.
- Supported languages (10): English, Bahasa Indonesia, 中文（简体）, 日本語,
  한국어, Español, Français, Deutsch, Português, Русский.
- English/Indonesian dictionaries live in `src/lib/i18n/dict-common.ts`,
  `dict-tools.ts`, `dict-panels.ts`, `dict-scene.ts`; other language
  dictionaries live in `src/lib/i18n/locales/*.ts` typed as
  `Record<TranslationKey, string>` so key completeness is guaranteed at compile
  time. The language list is configured in `src/lib/i18n/languages.ts`.

## Running

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## 3D case model

The case geometry is generated procedurally (`src/lib/outline.ts`,
`src/lib/case-spec.ts`, `src/lib/case-geometry.ts`) in millimeters and then
scaled to scene units (`1 unit = 35 mm`). The case shape follows real protective
cases: side walls + rounded edges, a back plate with a camera cutout, a front
screen lip, a camera guard lip, button bumps, USB-C and speaker openings on the
bottom side, plus a print panel with a 5:12 canvas ratio that is not distorted.

The camera module, screen glass, and phone body inside the case are used as
references for shape and dimensions (not just an empty case). Phone dimensions
reference the following public specifications:

| App model            | Reference                       | Dimensions (mm)       | Source                                                                                     |
| -------------------- | ------------------------------- | --------------------- | ------------------------------------------------------------------------------------------ |
| iPhone 15 Pro        | Apple iPhone 15 Pro             | 70.6 × 146.61 × 8.25  | Apple Accessory Design Guidelines (dimensional drawing, cited via Xem Studio)              |
| iPhone 15 Pro Max    | Apple iPhone 15 Pro Max         | 76.73 × 159.86 × 8.25 | idem                                                                                       |
| iPhone 15            | Apple iPhone 15                 | 71.63 × 147.64 × 7.81 | idem                                                                                       |
| Galaxy S24 Ultra     | Samsung Galaxy S24 Ultra        | 79.0 × 162.3 × 8.6    | Samsung official specs; corner radius ≈ 6 mm; camera layout measured from official renders |
| Pixel 8 Pro          | Google Pixel 8 Pro              | 76.5 × 162.6 × 8.8    | Google Store specs; visor & lenses measured from official renders                          |
| Galaxy Z Fold5       | Samsung Galaxy Z Fold5 (folded) | 67.1 × 154.9 × 13.4   | Samsung official specs; camera layout estimated from official renders                      |
| Xiaomi 14            | Xiaomi 14                       | 71.5 × 152.8 × 8.2    | Xiaomi official specs; camera layout estimated from official renders                       |
| Xiaomi 14 Ultra      | Xiaomi 14 Ultra                 | 75.3 × 161.4 × 9.2    | Xiaomi official specs; camera layout estimated from official renders                       |
| Redmi Note 13 Pro 5G | Redmi Note 13 Pro 5G            | 74.24 × 161.15 × 7.98 | Xiaomi official specs; camera layout estimated from official renders                       |
| Galaxy S24           | Samsung Galaxy S24              | 70.6 × 147.0 × 7.6    | Samsung official specs; camera layout estimated from official renders                      |
| Galaxy A55           | Samsung Galaxy A55              | 77.4 × 161.1 × 8.2    | Samsung official specs; camera layout estimated from official renders                      |

Note: camera positions not published in official dimensional drawings
(Pixel 8 Pro, Galaxy Z Fold5, Xiaomi 14, Xiaomi 14 Ultra, Redmi Note 13 Pro 5G, Galaxy S24, Galaxy A55, and part of the S24 Ultra layout) are measured
estimates from official renders, not manufacturer-official figures.

## Scripts

```bash
npm run dev    # development server
npm run build  # production build
npm run start  # run the build output
npm run lint   # eslint
npm run typecheck # type-check (generates Next.js route types first)
```

## Contributing

Contributions are welcome! See [`CONTRIBUTING.md`](CONTRIBUTING.md) for setup,
coding conventions, translation rules, and the pull request checklist.

## License

This project is licensed under the [Apache License 2.0](LICENSE). See the
[`LICENSE`](LICENSE) file for the full text.

Copyright © 2026 ferdyanhandoko.

### Disclaimer

This project is an independent open-source tool and is not affiliated with, endorsed by, or sponsored by Apple Inc. or any other device manufacturers. Device names (e.g., iPhone 15) are used solely to indicate case compatibility.
