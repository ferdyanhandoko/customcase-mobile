<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md — Contributor & Coding Agent Guide

This file is the working agreement for everyone (human or AI) contributing to
**Custom Case Studio**. Read it fully before opening a pull request or letting
an agent modify the repository. It describes how the codebase is structured,
which boundaries must be respected, and what "done" means for a change.

If anything here conflicts with explicit instructions from a maintainer, ask
first. When you discover a convention that is not documented yet, document it
here in the same pull request.

> **Formatting requirement (remember Prettier in every session):** this
> repository uses **Prettier 3** with **`prettier-plugin-tailwindcss`**. Every
> agent and contributor should format changed files with Prettier before
> finishing (`npm run format`, or `npx prettier --write <files>`) and verify
> with `npm run format:check`. Never manually reorder Tailwind classes; the
> plugin sorts them automatically.

---

## 1. Project Overview

**Custom Case Studio** is a client-side web application for designing custom
phone cases on a 3D model. Users can:

- paint directly on the back of a 3D phone case (brush, spray, smudge, blur,
  eraser, fill, picker, line, rectangle, ellipse, symmetry);
- add and manipulate image/text layers directly on the 3D case or in a 2D
  print-area editor;
- add multiple Photoshop-style paint layers, each with its own raster canvas,
  and paint on the selected paint layer;
- choose a phone model (11 real-device profiles across Apple, Samsung, Xiaomi,
  Redmi and Google) and a case material variant (5 variants);
- export a flattened design PNG (1×/2× scale, transparent or solid background, print-ready 300/600 DPI presets) or a high-resolution 3D viewport render PNG (1×/2×/4×, transparent or solid background);
- save/load projects as JSON (current file format `version: 4`, with per-layer
  paint rasters plus casing metadata, and backwards-compatible loading of
  legacy `version: 1`, `version: 2`, and `version: 3`);
- use the interface in 10 languages, with English as the default;
- switch between light, dark, and system themes;
- work across desktop, tablet, and mobile viewports.

Everything runs in the browser. There is no backend, database, authentication,
or remote persistent storage. User preferences and color bank data are kept in
`localStorage`. Vercel Web Analytics (`@vercel/analytics`) is the only approved
usage-analytics integration and is rendered once in the root layout.

**License:** Apache License 2.0 (see `LICENSE`). See Section 10 before adding
assets, fonts, dependencies, or documentation.

---

## 2. Tech Stack

| Area             | Technology                                                                                    |
| ---------------- | --------------------------------------------------------------------------------------------- |
| Framework        | Next.js 16 (App Router, client-only studio loaded via `next/dynamic`)                         |
| UI runtime       | React 19                                                                                      |
| Language         | TypeScript 6 (`strict: true`)                                                                 |
| Styling          | Tailwind CSS 4 (via `@tailwindcss/turbopack`), CSS custom properties in `src/app/globals.css` |
| 3D               | Three.js, `@react-three/fiber`, `@react-three/drei`                                           |
| Animation        | Framer Motion (`MotionConfig` with reduced-motion support)                                    |
| Motion utilities | GSAP (present in dependencies; use sparingly and intentionally)                               |
| Icons            | Local SVG components in `src/components/icons.tsx`                                            |
| Fonts            | `Geist` / `Geist_Mono` via `next/font/google`                                                 |
| Lint             | ESLint 10 + `eslint-config-next` (`core-web-vitals` and TypeScript configs)                   |
| Formatting       | Prettier 3 + `prettier-plugin-tailwindcss` (`.prettierrc.json`, `.prettierignore`)            |
| Package manager  | npm (lockfile v3 is committed)                                                                |

**Important:** `next.config.ts` enables `cacheComponents` and
`partialPrefetching`, and configures a Turbopack rule for `*.css` with
`@tailwindcss/turbopack`. Do not remove or rewrite these without verifying the
production build.

The repository has **no automated test suite yet**. Do not claim tests pass
unless you actually ran a verification command; see Section 8.

---

## 3. Quick Start

Requirements:

- Node.js 20 or newer (Next.js 16 requirement) and npm.
- A modern browser with WebGL and Canvas 2D support.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

### Commands

| Command                | Purpose                                                               |
| ---------------------- | --------------------------------------------------------------------- |
| `npm run dev`          | Start the Next.js development server                                  |
| `npm run build`        | Create a production build                                             |
| `npm run start`        | Serve the production build                                            |
| `npm run lint`         | Run ESLint                                                            |
| `npm run format`       | Format the repository with Prettier + Tailwind class sorting          |
| `npm run format:check` | Verify Prettier formatting without writing changes                    |
| `npm run typecheck`    | Generate Next.js route types (`next typegen`) then run `tsc --noEmit` |

Use npm only. Do not commit `node_modules/`, `.next/`, `out/`, `build/`,
`*.tsbuildinfo`, or `next-env.d.ts`; they are ignored by git.

---

## 4. Repository Layout

```text
.
├── AGENTS.md                 # This guide
├── CONTRIBUTING.md           # Human contributor guide (setup, conventions, PR checklist)
├── LICENSE                   # Apache License 2.0
├── docs/assets/              # README preview media (GIF/MP4 demo, screenshots)
├── public/brand/             # App brand assets (logo-icon.png used in the header/loader)
├── README.md                 # Default English docs
├── README.<locale>.md        # Translated docs (id, zh, ja, ko, es, fr, de, pt, ru)
├── package.json              # Scripts, dependencies, SPDX license field
├── package-lock.json         # npm lockfile (keep in sync with package.json)
├── .github/
│   ├── dependabot.yml        # Weekly npm + GitHub Actions dependency updates
│   └── workflows/ci.yml      # CI: format, lint, typecheck, build, npm audit
├── .prettierrc.json          # Prettier config + prettier-plugin-tailwindcss
├── .prettierignore           # Generated/binary paths excluded from formatting
├── eslint.config.mjs         # ESLint flat config (Next.js presets)
├── next.config.ts            # Next.js / Turbopack / cache configuration
├── tsconfig.json             # Strict TS config, path alias "@/*" -> "./src/*"
└── src/
    ├── app/
    │   ├── layout.tsx        # Root HTML shell, metadata, theme bootstrap script, fonts
    │   ├── page.tsx          # Client page that lazy-loads <Studio /> with ssr: false
    │   ├── globals.css       # Design tokens, theme classes, utility component classes
    │   ├── favicon.ico       # Multi-size browser favicon (brand logo mark)
    │   ├── icon.png          # App Router PNG icon metadata (brand logo mark)
    │   └── apple-icon.png    # Apple touch icon metadata (brand logo mark)
    ├── components/           # UI, 3D viewport, panels, toolbars, overlays
    │   ├── Studio.tsx        # Top-level composition, provider boot, layout, shortcuts
    │   ├── providers.tsx     # Theme > I18n > Settings > Toast > Tutorial provider nesting
    │   ├── TopBar.tsx        # Global actions: undo/redo, language, theme, export, settings
    │   ├── Viewport3D.tsx    # R3F canvas, camera rig, quality presets, snapshot bridge
    │   ├── CasingModel.tsx   # Procedural case meshes and materials
    │   ├── PainterOverlay.tsx# Pointer/painting interaction on the 3D panel surface
    │   ├── TransformGizmo.tsx# On-case image/text move, resize, rotate handles
    │   ├── PrintAreaEditor.tsx # 2D print-area editor and layer transform preview
    │   ├── PaintToolbar.tsx  # Painting tools, symmetry, shape mode, brush settings
    │   ├── LayerPanel.tsx    # Layer list, properties, rename/reorder/visibility/lock/delete
    │   ├── ColorPanel.tsx    # HSV picker, HEX/RGB inputs, quick palette, color bank
    │   ├── VariantPicker.tsx # Phone model picker (search/brand filter) + case variant selection
    │   ├── StickerPanel.tsx  # Built-in SVG stickers added as image layers
    │   ├── ProjectPanel.tsx  # Project JSON save/load (v4 + legacy) and clear-all
    │   ├── DraftAutosave.tsx # Draft autosave/restore + beforeunload guard
    │   ├── ExportDialog.tsx  # Export options: design PNG presets + 3D render scale
    │   ├── ViewControls.tsx  # Grid/guides/zoom/camera reset controls
    │   ├── SettingsPanel.tsx # Theme, quality, motion, viewport, data, about
    │   ├── HelpOverlay.tsx   # Shortcut and gesture help modal
    │   ├── TutorialOverlay.tsx # Non-blocking spotlight tour + contextual tip triggers
    │   ├── MobileNav.tsx     # Bottom navigation for mobile (<768px)
    │   ├── ui.tsx            # Shared primitives: Panel, Slider, Toggle, Modal, Drawer, ...
    │   └── icons.tsx         # Shared inline SVG icons
    └── lib/
        ├── types.ts          # Shared domain types (Locale, Layer, PhoneModel, ...)
        ├── constants.ts      # SCENE_PER_MM, CANVAS, VIEW, BRUSH, toScene()
        ├── editor-context.tsx# EditorProvider + useEditor(): editor state and actions
        ├── project.ts       # Project v4 format, casing metadata validation, defaults
        ├── draft.ts         # IndexedDB draft storage with localStorage fallback
        ├── export.ts        # Export sizes, backgrounds, PNG pHYs DPI metadata helpers
        ├── paint-layer.ts   # PAINT_LAYER_ID, paint layer factories and labels
        ├── paint-engine.ts   # Canvas paint pipeline, layers, history, fill, picker, export
        ├── view-state.ts     # Orbit camera state kept outside React
        ├── case-spec.ts      # Computes CaseSpec in mm from phone model + variant
        ├── case-geometry.ts  # Builds Three.js BufferGeometries from CaseSpec
        ├── outline.ts        # Phone/case outline math, rounded corners, cutouts
        ├── case-variants.ts  # Case material/geometry variants and palettes
        ├── phone-models.ts   # Real-device profiles (11 models) + silhouettes
        ├── layer-transform.ts# Gizmo/layer/panel coordinate transforms
        ├── text-metrics.ts   # Text layer measurement and bounding boxes
        ├── textures.ts       # Procedural leather roughness texture
        ├── ambient-fill.ts   # Diffuse-only fill light for the 3D viewport
        ├── color.ts          # HEX/RGB/HSV conversion and manipulation helpers
        ├── tool-cursors.ts   # SVG cursors matching the active tool
        ├── shape-mode.ts     # External store for stroke/fill shape mode
        ├── id.ts             # createId, clamp, formatPercent
        ├── settings.tsx      # SettingsProvider + validated localStorage persistence
        ├── theme.tsx         # ThemeProvider (light/dark/system)
        ├── toast.tsx         # ToastProvider + useToast()
        ├── tutorial.tsx     # TutorialProvider + useTutorial(): one-time contextual tips
        └── i18n/
            ├── index.tsx     # I18nProvider, useI18n(), locale detection
            ├── languages.ts  # LANGUAGES list (10 locales), DEFAULT_LOCALE, helpers
            ├── dict-common.ts# en/id "shell.*" strings
            ├── dict-tools.ts # en/id "tools.*" strings
            ├── dict-panels.ts# en/id "panels.*" strings
            ├── dict-scene.ts # en/id "scene.*" strings
            ├── dict-tutorial.ts # en/id "tutorial.*" strings
            ├── dicts.ts      # Merged dictionaries + TranslationKey type
            └── locales/      # zh, ja, ko, es, fr, de, pt, ru full dictionaries
```

All app code is under `src/`. Imports use the `@/*` alias
(e.g., `@/lib/editor-context`, `@/components/ui`).

---

## 5. Architecture

### 5.1 Bootstrap and Provider Order

1. `src/app/page.tsx` is a client component (`"use client"`).
2. It lazy-loads `Studio` with `dynamic(..., { ssr: false })` because the paint
   engine creates canvases in its constructor. Do not enable SSR for `Studio`.
3. While loading, `StudioLoader` reads `ccs.locale` directly from
   `localStorage` (safe try/catch) so the loading label appears in the saved
   language. Default is English.
4. `Studio` wraps the app in `AppProviders` with this exact order:

   ```text
   ThemeProvider > I18nProvider > SettingsProvider > ToastProvider > TutorialProvider
   ```

   TutorialProvider sits innermost so overlays and triggers can use toast/i18n;
   theme and language must stay outermost so every panel can call
   `useTheme`, `useI18n`, `useSettings`, and `useToast`.

5. `StudioBoot` creates one `PaintEngine(CANVAS.width, CANVAS.height)` and one
   `ViewState` inside `useState` initializers, then provides them through
   `EditorProvider`. Do not recreate these services on re-render.
6. `StudioShell` renders the responsive layout (desktop columns, tablet
   drawers, mobile bottom navigation) and owns global keyboard shortcuts.

`src/app/layout.tsx` contains `metadata`, `viewport`, and a constant
`THEME_BOOTSTRAP` inline script that applies the stored theme to `<html>`
before hydration to avoid a flash of the wrong theme. Keep it dependency-free,
try/catch-protected, and never interpolate user input into it.

### 5.2 State Boundaries

| State                                                                                                                                                                                       | Owner                                           | Notes                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Current variant, phone model, case/brush color, active tool, symmetry, brush size/opacity, layers, selection, rotation lock, grid/guides, zoom, undo/redo availability, unsaved-change flag | `EditorProvider` (`src/lib/editor-context.tsx`) | Consumed via `useEditor()`. Treat the exported context shape as a contract; update all consumers if you change it.                             |
| Raster paint, flattened composite, active stroke, layer rendering, history stack                                                                                                            | `PaintEngine` (`src/lib/paint-engine.ts`)       | Lives outside React; notifies React through callbacks (`setCallbacks`) and render listeners.                                                   |
| Orbit camera (`theta`, `phi`, `radius`, targets)                                                                                                                                            | `ViewState` (`src/lib/view-state.ts`)           | Kept outside React because it updates up to 60 times per second; subscribe via its listener APIs.                                              |
| Shape mode (`stroke`/`fill`)                                                                                                                                                                | `src/lib/shape-mode.ts` external store          | Shared between `PaintToolbar` and `PainterOverlay` without widening `EditorContext`. Use `getShapeMode`, `setShapeMode`, `subscribeShapeMode`. |
| Theme mode                                                                                                                                                                                  | `ThemeProvider` (`ccs.theme`)                   | Applies `.light` or `.dark` class to `<html>` and updates `color-scheme`.                                                                      |
| Locale                                                                                                                                                                                      | `I18nProvider` (`ccs.locale`)                   | Updates `<html lang>` via `htmlLangFor()`.                                                                                                     |
| App settings                                                                                                                                                                                | `SettingsProvider` (`ccs.settings`)             | Manually validates stored JSON field by field before use.                                                                                      |
| Custom color bank                                                                                                                                                                           | `ColorPanel` (`ccs.colorBank`)                  | Persisted color list; parse defensively and fall back to defaults.                                                                             |
| Toasts                                                                                                                                                                                      | `ToastProvider`                                 | Ephemeral, no persistence.                                                                                                                     |
| Tutorial tips                                                                                                                                                                               | `TutorialProvider` (`ccs.tutorial`)             | Seen-tip flags persisted in localStorage; contextual tips show at most once.                                                                   |

Rules:

- Never mutate objects owned by `EditorProvider` or `PaintEngine` from a
  component. Use the exposed action functions.
- Do not store high-frequency camera or pointer state in React state.
- Keep `localStorage` access inside `try/catch`; private browsing or blocked
  storage must never crash the app. Validate every value read from storage.
- When adding a new persisted key, prefix it with `ccs.` and document it in
  this file and in the README language/persistence notes if user-visible.
- Contextual onboarding state lives in `TutorialProvider` and is persisted
  under `ccs.tutorial`; never hardcode tutorial strings outside i18n.

### 5.3 Paint Engine and Canvas Pipeline

`PainterOverlay` maps the active `ToolId` to `StrokeOptions`: `erase` for the
eraser, `shape` for line/rect/ellipse, and `effect` (`"spray" | "smudge" |
"blur"`) for the special tools. In `PaintEngine`, brush/spray strokes accumulate
on the internal stroke canvas (spray scatters soft random dots along the drag)
and merge at stroke end; eraser, smudge and blur edit the target paint raster
directly, snapshotting it into `eraseBackup` at stroke start so `cancelStroke`
restores the exact pre-stroke pixels. Smudge/blur work in dabs on small
`EFFECT_PATCH_SIZE` scratch canvases: capture a patch, extend it past the canvas
edges and the camera cutout (`extendPatch`), then mix it into the raster with
`stampPatch`. The mix must stay a true lerp (`destination-out` + `lighter` with
the same quantized `brushMask`): plain source-over can only add paint, and two
separately rounded masks make solid areas fade over repeated dabs. Both effects
mirror their dabs when symmetry is on, and blur falls back to resampling where
`ctx.filter` is unavailable (Safari).

The tool that starts a stroke stays in charge until the stroke ends
(`strokeTool` in `PainterOverlay`), even if a shortcut switches tools meanwhile.
Undo/redo are ignored while a stroke is active. Strokes are followed past the
panel edges so leaving and re-entering the case never draws a connecting line.

`PaintEngine` (`src/lib/paint-engine.ts`) manages these offscreen canvases:

- one raster canvas per paint layer (`kind: "paint"`), keyed by layer id in a
  `Map<string, PaintRaster>`; the built-in layer uses `PAINT_LAYER_ID` from
  `src/lib/paint-layer.ts` and extra layers use generated ids. Each raster is
  drawn at its layer's position in the `layers` stack, so paint layers and
  image/text layers interleave freely. At least one paint layer always exists.
- `flat`: cached static composite of all layers in order, used for color
  picking.
- `output`: composite of layers with the in-progress stroke inserted at its
  target paint layer's position; backs the `THREE.CanvasTexture` applied to the
  3D case panel.
- internal stroke canvas: holds the current stroke so opacity is applied once
  per stroke instead of per segment.
- `strokeLayer`: scratch canvas that merges the live stroke into the target
  paint layer at full alpha so the preview matches the committed result.
- `belowPaint` / `abovePaint`: cached rendering of layers below and above the
  stroke's target paint layer so live stroke previews stay interleaved.

Key behaviors to preserve:

- Canvas dimensions come from `CANVAS` (`800 × 1920`, 5:12 ratio). Do not
  hardcode other dimensions in components.
- Layers use normalized coordinates (`x`, `y`, `width` in `0..1`, rotation in
  degrees, opacity `0..1`). Rendering maps them to canvas pixels.
- Brush strokes, shapes (`line`, `rect`, `ellipse`), fill (flood fill with
  tolerance), and picker must respect exclusion/mask regions around the camera
  cutout (`setExclusionRect`, `setPanelMask`, `setPanelSize`). If you change
  case geometry or camera cutouts, verify that paint cannot leak into cutouts
  and that the 3D panel mask still matches.
- The active paint layer is tracked by `setActivePaintLayer` /
  `getActivePaintLayer`; `EditorProvider` selects the built-in paint layer at
  startup and keeps the engine target on the selected paint layer. Selecting an
  image/text layer or empty space leaves the last paint layer active so raster
  tools keep working on the same target.
- Undo/redo history stores `{ paints: Record<layerId, PNG>, layers,
marks: Record<layerId, boolean> }` entries, capped by `MAX_HISTORY` (24).
  Layer edits go through `syncLayers` while dragging and `commitLayers` (or the
  editor context equivalent) at the end of a gesture so history does not fill
  with intermediate frames. Visibility and lock toggles must use
  `commitLayerChange` so they participate in undo history.
- Painting tools (brush, spray, smudge, blur, eraser, fill, shapes) are blocked
  while the active paint layer is hidden or locked: `PainterOverlay` shows the
  translated `tools.paintHidden` or `tools.paintLocked` toast and
  `PaintEngine.beginStroke` / `fill` refuse to modify a hidden or locked target as
  defense in depth.
  `hasPaintContent()` tracks whether any paint layer may contain marks for
  draft autosave decisions. `isPaintLayerVisible` / `isPaintLayerLocked` report
  the active paint layer.
- `clearPaint`, `serializeProject`, `loadFromProject`, `exportDataUrl`,
  `getPreviewCanvas`, and `dispose` are the public lifecycle/export API.
  `clearPaint()` without an argument clears every paint layer's raster;
  `clearPaint(layerId)` clears one paint layer. Project data format is
  `{ version: 4, base: string, layers: Layer[], paints: Record<layerId, PNG>,
meta: { phoneModelId, variant, caseColor } }` (ordered layers including all
  paint layers). `base` mirrors the primary paint layer PNG for older readers.
  Loading must remain backward-compatible with `version: 1` (insert a paint
  layer at the bottom), `version: 2` (no casing metadata; leave current casing
  unchanged), and `version: 3` (casing metadata, single paint layer raster in
  `base`). Legacy v1–v3 projects keep only the first paint layer normalized to
  `PAINT_LAYER_ID`; v4 projects load each paint layer's PNG from `paints`
  (validated as PNG data URLs with matching dimensions, bad entries skipped,
  extra paint layers without an entry start empty).
  `src/lib/project.ts` validates metadata field by field against
  `PHONE_MODELS`, `CASE_VARIANTS`, and `isHexColor`; `hasProjectMeta(version)`
  gates metadata for v3+. Validate structure and version before loading. If you
  change the format, bump the version and keep backward-compatible loading or
  reject cleanly.
- Texture color space and filtering are configured in the constructor
  (`SRGBColorSpace`, mipmaps, linear mag filter). Do not change casually; it
  affects color fidelity between 2D and 3D.

### 5.4 3D Case Model

- Geometry is computed in **millimeters**, using real phone dimensions, and
  converted to scene units with `SCENE_PER_MM = 1 / 35` (`toScene(mm)` in
  `src/lib/constants.ts`). Keep physical parameters in mm.
- `src/lib/phone-models.ts` holds 11 device profiles:
  `iphone-15-pro`, `iphone-15-pro-max`, `iphone-15`, `galaxy-s24-ultra`,
  `pixel-8-pro`, `galaxy-z-fold5`, `xiaomi-14`, `xiaomi-14-ultra`,
  `redmi-note-13-pro-5g`, `galaxy-s24`, `galaxy-a55`. Each includes a `brand`
  (`PhoneBrandId`: apple/samsung/google/xiaomi/redmi), body
  dimensions, corner
  type (`radius` or `profile` points), camera spec/cutouts, buttons, port,
  speakers, front glass info, colors, and a silhouette generated from the
  outline. `getPhoneModel()` falls back to the first model. `PHONE_BRANDS`
  defines brand display order for `VariantPicker`, which groups models by
  brand and filters by search query (name, brand, tagline, description) and
  brand chips with per-brand counts.
- `src/lib/case-spec.ts` (`computeCaseSpec`) combines a `PhoneModel` and a
  `CaseVariant` (wall, back, lip, lip overhang, edge radius, bezel, bumpers,
  material properties, texture, tint, accent) into a `CaseSpec`.
- `src/lib/case-geometry.ts` builds the procedural meshes (shell, back plate,
  print panel, camera bezel, beveled rectangles, phone body, offset planes).
- `src/components/CasingModel.tsx` renders the case, phone body, camera
  hardware, and applies materials, color, roughness/metalness, clearcoat,
  iridescence, leather texture, and the print-panel canvas texture.
- `src/components/Viewport3D.tsx` owns the R3F `<Canvas>`, camera rig,
  environment/lighting, quality presets (`low`/`medium`/`high` control DPR,
  shadows, shadow map size), auto-rotate, grid, and the snapshot bridge.
- The fill light comes from `createAmbientFill()` (`src/lib/ambient-fill.ts`), not
  `<ambientLight>`: since three.js r188 ambient light is also reflected by
  physical materials, which turns glossy cases and dark artwork gray.
- `preserveDrawingBuffer: true` is required on the R3F `<Canvas>` for PNG
  export: the snapshot bridge renders the scene explicitly, hides the
  `editor-gizmo` object before `toDataURL()`, and restores it afterwards.
  Never export the transform gizmo into the 3D render PNG.
- Snapshot resolution is controlled by `exportSnapshot({ scale })` (1×/2×/4×
  relative to the CSS viewport size, capped at `MAX_EXPORT_DIMENSION` = 4096).
  `SnapshotBridge` temporarily sets pixel ratio 1 and resizes the renderer,
  renders/toDataURL, then restores the previous size/DPR and scene so the live
  viewport is untouched. It also reports the CSS viewport size via
  `setViewportSize` so `ExportDialog` can preview output dimensions.

When adding or editing a phone model:

1. Use millimeter units; document the public dimensional reference in a
   comment near the model definition and add/update the table in every
   README file. Set the required `brand` field (`PhoneBrandId` in
   `src/lib/types.ts`); add a new brand to `PhoneBrandId` and `PHONE_BRANDS`
   in display order if needed. Search/brand counts update automatically from
   `PHONE_MODELS`.
2. Keep device names for compatibility only. Do not use manufacturer logos,
   marketing renders, or copyrighted imagery (see Section 10).
3. Verify camera cutout masks, silhouette, buttons, port/speaker openings,
   print panel ratio, and painting exclusion for the new model.

When adding a case variant:

1. Extend `CaseVariantId` in `src/lib/types.ts` and add the entry to
   `CASE_VARIANTS` in `src/lib/case-variants.ts`.
2. Provide its translation keys for name/tagline/description in all supported
   languages (see Section 5.7) and a card gradient class.
3. Verify geometry, material, and color tint across themes and quality levels.

### 5.5 Layers, 2D Print Area, and Transform Gizmo

- Layer types: `image`, `text`, and `paint` (`Layer` in `src/lib/types.ts`).
  Image layers store `src` and native `aspect`; text layers store text, font
  size, family, weight, color, and alignment. Paint layers each own a separate
  raster canvas; multiple paint layers are supported and at least one must
  always exist in the layer stack. Extra paint layers store a blank name and
  are labeled/numbered by `paintLayerLabel()` (for example `Painting 2`,
  `Painting 3`); the built-in layer keeps the stored `"Paint"` literal and is
  localized in the UI.
- Layer order runs bottom (`index 0`) to top (`length - 1`) and controls
  compositing for **all** layers, including every paint layer. `LayerPanel`
  renders the list top-first and exposes move up/down plus a pointer drag
  handle (`moveLayerTo`) for every layer. Row action controls are
  hover-revealed on desktop, shown for the active row, and always visible on
  coarse-pointer/touch devices via the `.layer-actions` media rule. Paint
  layers are selectable, reorderable, renameable, duplicatable,
  visibility-toggleable, lockable, and deletable; delete is disabled for the
  last remaining paint layer. New image/text layers append above the current
  top layer by default (preserving the historical look); moving a paint layer
  above an image makes its strokes paint over it. Keep paint-layer operations
  guarded by `layer.kind === "paint"`.
- **Add Layer** (`tools.addLayer`) is available in both the `LayerPanel` header
  and the `PaintToolbar`. It inserts a blank paint layer above the selected
  paint layer (or the topmost paint layer when none is selected), selects it,
  and switches an active Move tool back to Brush.
- Selecting any layer opens the inline **Layer properties** editor in
  `LayerPanel`: paint layers show opacity only; text layers show text content
  (live edit committed on blur, auto-generated layer name follows content),
  font family, weight, font size, text color, alignment; image layers show
  opacity and horizontal flip. Live changes use `updateLayer`; slider/commit
  gestures use `commitLayerChange` so one history step is recorded per gesture.
  Visibility, lock, center, and flip are hidden/disabled where they do not
  apply to paint layers.
- Text rendering uses `measureTextLayer` for both `PaintEngine.drawLayer` and
  `layerBoxPx` (capped by `layer.width * CANVAS.width`) so alignment, gizmo
  bounds, and the 2D selection box stay consistent.
- `TransformGizmo` renders handles for moving, resizing (aspect-locked), and
  rotating the selected non-paint layer directly on the 3D case.
  `PainterOverlay` converts pointer events on the panel surface into painting,
  shape dragging, or layer interaction depending on the active tool.
  `PrintAreaEditor` provides the 2D preview/editing surface and skips the paint
  layer in its selection overlays.
- `src/lib/layer-transform.ts` is the single source of truth for mapping
  between panel-local scene coordinates, layer-local coordinates, and gizmo
  handle hit areas, plus resize-cursor direction helpers
  (`resizeCursorForVector`, `resizeCursorForCornerRotation`). Reuse it instead
  of duplicating trigonometric math.
- `src/lib/text-metrics.ts` measures text layers and bounding boxes; use it for
  hit testing and gizmo sizing so text handles stay aligned with rendering.
- Shape tools (`line`, `rect`, `ellipse`) are **drag-to-place only**. Never
  auto-place a shape at the center on click. Hold Shift to constrain to a
  square/circle or 45° line increments; Esc cancels; a click without drag must
  not create a shape or history entry. The size readout follows the cursor in
  millimeters.
- Gizmo handles and selection outlines are editor-only; they must not appear
  in exports (`editor-gizmo` object pattern).

### 5.6 Persistence, Projects, and Exports

| Key / format                | Location                                | Notes                                                                                                                                                                                                                                                                          |
| --------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ccs.locale`                | `I18nProvider`, `page.tsx` loader       | Must be a supported locale code; fallback English                                                                                                                                                                                                                              |
| `ccs.theme`                 | `ThemeProvider`, `layout.tsx` bootstrap | `light`, `dark`, or `system`; default `dark`                                                                                                                                                                                                                                   |
| `ccs.settings`              | `SettingsProvider`                      | JSON object validated field-by-field                                                                                                                                                                                                                                           |
| `ccs.colorBank`             | `ColorPanel`                            | JSON array of hex colors                                                                                                                                                                                                                                                       |
| Project JSON (`version: 4`) | `ProjectPanel` / `PaintEngine`          | `{ version: 4, base, layers, paints: Record<layerId, PNG>, meta: { phoneModelId, variant, caseColor } }`; legacy `version: 1` inserts a paint layer at the bottom, `version: 2` loads layers without casing metadata, and `version: 3` loads a single paint raster from `base` |
| Draft autosave              | `DraftAutosave` / `src/lib/draft.ts`    | IndexedDB database `custom-case-studio`, store `drafts`, key `current` (`{ savedAt, project }`); falls back to `localStorage` key `ccs.draft`. Debounced 700 ms while editing, restored on startup if the engine is untouched, and cleared for an empty default draft          |
| `ccs.tutorial`              | `TutorialProvider`                      | JSON map of seen tip IDs (e.g. `{ "workspace": true }`); validated on load                                                                                                                                                                                                     |

- `DraftAutosave` installs a `beforeunload` warning whenever
  `hasUnsavedChanges` is true (set by layer/paint/casing edits; cleared by
  `markProjectSaved()` after Save Project or successful load). Draft restore
  runs after `EditorProvider` registers engine callbacks and skips if the user
  already made engine edits; it validates draft version/base/layers through
  `PaintEngine.loadFromProject` and applies `meta` via `sanitizeProjectMeta`.
  Drafts load with `resetHistory`, so undo cannot step back past the restored
  design to a blank canvas.
- Settings → Data exposes **Replay tutorial**, which calls `resetTutorial()`
  (clears `ccs.tutorial` and seen flags in memory) and immediately shows the
  `workspace` tip again.

Exports (`ExportDialog` in `src/components/ExportDialog.tsx`; helpers in
`src/lib/export.ts`):

- **Design PNG**: flattened output (`PaintEngine.exportDataUrl`). Layers are drawn
  again at the target size, so text and images stay sharp in 2×/print exports;
  only paint rasters are limited to the `CANVAS` resolution.
  - Standard preset: 1× (800×1920) or 2× (1600×3840).
  - Print-ready presets 300/600 DPI compute pixel dimensions from the active
    case's physical `CaseSpec.panel` mm size (5:12 ratio) and embed a PNG
    `pHYs` chunk via `embedPngDpi` so print software knows the physical size.
  - Background can be transparent or a solid color. For solid backgrounds the
    camera cutout mask is re-punched after compositing so the physical cutout
    stays transparent; exported design files are named with model, variant,
    dimensions, and DPI when applicable.
- **3D Render PNG**: viewport snapshot captured from the WebGL canvas with the
  gizmo hidden (`exportSnapshot` / `registerSnapshot`), at 1×/2×/4× viewport
  resolution, with optional solid background compositing
  (`compositePngBackground`). Exported file name includes output dimensions.
- `ExportDialog` preferences (preset, scale, background) persist while the app
  is open. Print presets default to a solid white background when switched from
  Transparent. Keep both export paths working when changing canvas composition,
  layer rendering, viewport setup, or gizmo visibility.

### 5.7 Internationalization (i18n)

- Default locale is **English** (`DEFAULT_LOCALE = "en"`). There is no browser
  language auto-detection; users switch via the header dropdown and the choice
  is stored in `localStorage`.
- Supported locales and labels are defined only in `src/lib/i18n/languages.ts`:

  | Code | Label            | HTML lang |
  | ---- | ---------------- | --------- |
  | `en` | English          | `en`      |
  | `id` | Bahasa Indonesia | `id`      |
  | `zh` | 中文（简体）     | `zh-CN`   |
  | `ja` | 日本語           | `ja`      |
  | `ko` | 한국어           | `ko`      |
  | `es` | Español          | `es`      |
  | `fr` | Français         | `fr`      |
  | `de` | Deutsch          | `de`      |
  | `pt` | Português        | `pt`      |
  | `ru` | Русский          | `ru`      |

- Dictionary layout:
  - English and Indonesian base strings are split by namespace across
    `dict-common.ts` (`shell.*`), `dict-tools.ts` (`tools.*`),
    `dict-panels.ts` (`panels.*`), `dict-scene.ts` (`scene.*`), and
    `dict-tutorial.ts` (`tutorial.*`), each with `{ id, en }`.
  - `dicts.ts` merges the five namespaces into `baseEn` / `baseId`, exports
    `TranslationKey = keyof typeof baseEn`, and builds `dictionaries`.
  - The other eight locales live in `src/lib/i18n/locales/<code>.ts` and are
    typed `Record<TranslationKey, string>`. TypeScript fails compilation if a
    key is missing or extra.
- `useI18n()` returns `{ locale, setLocale, t }`. `t(key)` resolves
  active locale → English → raw key, and logs a dev-only warning when a key is
  missing in both. Never render hardcoded user-facing text in components,
  including `aria-label`, `title`, placeholders, toasts, and help text.
- `I18nProvider` updates `document.documentElement.lang` using
  `htmlLangFor(locale)`.

**Adding or changing a translation key:**

1. Add the key to the correct namespace file for both `en` and `id`.
2. Add the same key to all eight files in `src/lib/i18n/locales/*.ts`.
3. Update the component to call `t("namespace.key")`; avoid dynamic key
   construction that hides missing keys from TypeScript.
4. Run `npm run typecheck` to confirm key completeness.

**Adding a new locale:** update `Locale` in `src/lib/types.ts`, add the entry
to `LANGUAGES` (with native label, English name, and HTML lang), create the
locale dictionary, import/register it in `dicts.ts`, update README language
switchers and add a translated README file if the maintainers want full docs
parity.

Legacy note: some dictionary headers contain comments describing old agent
namespace ownership. Those comments are historical; for open source work,
treat the namespaces as organizational boundaries, not as forbidden files.

### 5.8 Styling, Theming, and Responsive Layout

- Tailwind CSS 4 is configured in `src/app/globals.css`; the dark mode variant
  is class-based: `@custom-variant dark (&:where(.dark, .dark *));`.
- Use semantic CSS tokens mapped to Tailwind utilities instead of raw hex
  colors in components: `bg-bg`, `bg-surface`, `bg-panel`, `border-line`,
  `border-line-strong`, `text-ink`, `text-ink-soft`, `text-ink-faint`,
  `bg-accent`, `text-on-accent`, `from-studio-a`, `to-studio-b`, etc.
  Raw hex values are acceptable only where a physical color must be fixed
  (e.g., default palette entries, sticker render color, 3D materials).
- Reusable component classes in `globals.css` include `.panel-card`,
  `.text-label`, `.btn-soft`, `.btn-accent`. Prefer them where appropriate to
  keep styling consistent.
- Every visual change must be checked in **light and dark** themes.
- Breakpoints:
  - Mobile: `< 768px` — top toolbar remains visible and horizontally
    scrollable; panels are accessed through bottom navigation
    (`casing`, `color`, `layers`, `sticker`, `view`). The `casing` sheet also
    holds the Project panel (save/load/clear).
  - Tablet: `768px–1279px` — left and right panels open through header drawer
    buttons; drawers close on Escape.
  - Desktop: `>= 1280px` — three-column editor layout.
- Framer Motion must respect reduced motion through `MotionConfig` and the
  `reduceMotion` setting.
- Fonts are Geist / Geist Mono, exposed as CSS variables
  `--font-geist-sans` / `--font-geist-mono`.
- Brand assets:
  - `public/brand/logo-icon.png` is the canonical cropped logo mark used in the
    header (`TopBar.tsx`) and loading screen (`page.tsx`), and shown at the top
    of every README.
  - `src/app/favicon.ico`, `src/app/icon.png`, and `src/app/apple-icon.png` are
    the Next.js App Router icon metadata files generated from the same brand
    mark. Keep all of them in sync when the logo changes, and keep the crop
    free of the original logo's text lockup unless the app display name is
    also being changed intentionally.

### 5.9 Input, Keyboard, and Accessibility

- Global shortcuts are registered in one place: `KeyboardShortcuts` in
  `src/components/Studio.tsx`, and disabled while overlays/drawers/sheets are
  open. Do not add duplicate global listeners.
  - Tools: `V` move, `B` brush, `S` spray, `U` smudge, `K` blur, `E` eraser,
    `F` fill, `I` picker, `L` line, `R` rectangle, `O` ellipse.
  - Undo/redo: `Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`, `Ctrl/Cmd+Y`.
  - View: `G` toggle grid, `+`/`-` zoom, `0` reset camera.
  - `Esc` cancels an active shape drag, closes dropdowns/drawers/modals.
  - Shortcuts ignore events from inputs, textareas, selects, contentEditable
    elements, and IME composition.
- Accessibility expectations: semantic `<button>` elements, `aria-label` on
  icon-only controls, visible focus states, keyboard-operable panels/dialogs,
  Escape handling, focus trapping for modal dialogs/drawers (`ui.tsx`), and
  translated accessible names.
- The active tool changes the viewport cursor via `src/lib/tool-cursors.ts`
  (tool icon cursors with a working-tip hotspot; crosshair for shape tools;
  `grabbing` while orbiting with right-click / Shift+drag). In the Move tool,
  hovering a selected layer's corner handles must show a resize cursor that
  follows the layer's rotation, and hovering the top handle shows `grab`
  (dragging uses `grabbing`). `PrintAreaEditor` 2D handles use the same
  rotation-aware cursor math. Keep hover and drag cursors in sync for 3D and
  2D and clear inline overrides when leaving the Move tool.
- Pointer interaction must work for mouse, pen, and touch. Right-click or
  Shift+drag orbits the camera; primary drag paints or manipulates the
  selected layer depending on the tool.

### 5.10 Contextual Tutorials (Onboarding)

- `src/lib/tutorial.tsx` owns the `TutorialProvider` and tip catalog
  (`TUTORIAL_TIPS`, `TutorialTipId`, `useTutorial()`).
- On first launch, only the single `workspace` tip appears automatically and
  explains the 3D workspace. Do not add a multi-step upfront tour: other tips
  must be discovered contextually.
- `TutorialTriggers` in `src/components/TutorialOverlay.tsx` watches editor
  discoveries (tool changes, new layers) and `TopBar` triggers the export tip
  when the export menu opens. Each tip shows at most once, persisted in
  `localStorage` under `ccs.tutorial`.
- Tips are non-blocking: the overlay uses `pointer-events-none` except for the
  card, highlights the target via `[data-tour="..."]` selectors, and supports
  Esc / Got it / close dismissal. Only one tip is active at a time; a pending
  trigger waits in a small queue.
- All tutorial text lives in `dict-tutorial.ts` (en/id) and the eight locale
  files with `tutorial.*` keys; keep every tip translated in all 10 locales.
- Settings → Data provides **Replay tutorial** (`resetTutorial()`); it clears
  all seen flags and immediately re-activates the `workspace` tip without
  reloading the page.
- When adding a new contextual tip: add it to `TUTORIAL_TIPS` with
  `titleKey`/`bodyKey`/`targets`, add a stable `data-tour` attribute to the
  highlighted element, trigger it from the relevant discovery event, and add
  translations for all locales.

---

## 6. Coding Conventions

- **TypeScript strictness:** no `any` unless unavoidable and justified; prefer
  explicit domain types from `src/lib/types.ts`. Keep `tsconfig.json` strict.
- **Client components:** files using hooks, DOM APIs, canvas, or Three.js need
  `"use client"` at the top. The app is a client-side studio; avoid adding
  server-only code unless there is a clear benefit.
- **Imports:** use the `@/` alias for cross-directory imports and relative
  imports inside `src/lib/i18n` where already established. Keep imports grouped
  (React/Next, third-party, local).
- **Naming:** PascalCase components and files for React components
  (`LayerPanel.tsx`), kebab-case for utility modules (`paint-engine.ts`),
  camelCase functions/hooks (`useEditor`, `computeCaseSpec`), `SCREAMING_SNAKE`
  for module constants. Types/interfaces use PascalCase. Locale files are named
  by locale code (`zh.ts`).
- **Formatting / Prettier:** Prettier is the source of truth for formatting,
  configured in `.prettierrc.json` (print width 100, double quotes, semicolons,
  2-space indentation, trailing commas, LF) with `prettier-plugin-tailwindcss`
  reading `src/app/globals.css` via `tailwindStylesheet`. **Always run
  `npm run format` (or Prettier on the files you touched) before finishing**,
  and make sure `npm run format:check` passes. Let the plugin sort Tailwind
  classes; do not sort classes by hand. ESLint remains responsible for lint
  rules.
- **Comments:** existing code comments are largely Indonesian. New comments and
  documentation should be written in **English** for open-source consistency.
  Explain non-obvious geometry math, history semantics, or browser quirks; do
  not narrate obvious code.
- **Units and coordinates:** clearly state units (`mm`, scene units,
  canvas pixels, normalized layer coordinates, degrees) in names/comments.
  Never mix them inside one formula without an explicit conversion helper.
- **React performance:** keep high-frequency interaction state out of broad
  context or top-level React state; use refs/listeners/external stores as the
  existing engine and `ViewState` do. Avoid re-creating `PaintEngine`,
  images, or Three.js geometries unnecessarily; dispose GPU resources in
  effect cleanups.
- **Error handling:** user input is untrusted (project JSON, imported images,
  localStorage). Parse and validate before use; fail gracefully with a
  translated toast rather than throwing uncaught errors. Continue using
  try/catch around storage and clipboard/browser APIs that can be unavailable.
- **No secrets or unapproved analytics/network calls:** Vercel Web Analytics
  (`@vercel/analytics`, rendered once in `src/app/layout.tsx`) is the only
  approved analytics integration. Do not add other trackers, custom analytics
  events containing user artwork/project data, or remote network calls without
  explicit maintainer approval. The studio otherwise works offline after load
  and must remain privacy-respecting.
- **Keep scope tight:** prefer small, focused changes consistent with existing
  patterns over new abstractions or dependencies.

---

## 7. Common Tasks

### Add or modify a paint tool / shape behavior

1. Update `ToolId` in `src/lib/types.ts` only if truly adding a tool id; map
   its shortcut in `Studio.tsx`.
2. Implement/extend behavior in `PaintEngine` and wire pointer handling in
   `PainterOverlay.tsx` and toolbar controls in `PaintToolbar.tsx`.
3. Update `tool-cursors.ts` if the cursor should reflect the tool.
4. Add/update translation keys in all dictionaries for tool labels, help
   text, and hints.
5. Verify history (undo/redo), symmetry, opacity, exclusion around camera
   cutouts, Shift/Esc shape constraints, 3D preview, 2D preview, and design PNG
   export.

### Add a sticker

Add it to `StickerPanel.tsx` with a stable `id`, a translation `nameKey`, and
self-contained inline SVG using `currentColor`/the existing head markup. Add
translations for all locales. Ensure the resulting PNG layer keeps transparent
backgrounds and sensible aspect ratio.

### Add a phone model

See Section 5.4. Update `PHONE_MODELS` (order matters for default/fallback),
README comparison tables in all languages, and any tests/manual checks around
camera cutouts and paint masking.

### Add a case variant

See Section 5.4. Remember `CaseVariantId`, `CASE_VARIANTS`, translations,
`VariantPicker`, and README descriptions if user-facing.

### Add a setting

Extend `AppSettings` in `src/lib/types.ts`, `DEFAULT_SETTINGS` and
`loadSettings()` validation in `src/lib/settings.tsx`, add a control in
`SettingsPanel.tsx` with translated labels, and use the setting where needed.
If it affects the 3D viewport, wire it through `Viewport3D`/`Studio` and
confirm reduced-motion/quality behavior.

### Change README or documentation

README is English by default (`README.md`) with translations in
`README.<locale>.md` for every locale the app supports. If you change
documented features, scripts, supported languages, license, or disclaimer:
update `README.md` and all nine translations, keep language-switcher links
valid, and preserve the exact English disclaimer wording in every file (see
Section 10). Keep `package.json` `license` (`Apache-2.0`) and the
`README` License/License sections consistent with `LICENSE`. Preview media
lives in `docs/assets/` and is referenced by relative path from every README
(`preview.gif` for inline display, `preview.mp4` for the full-quality video,
plus the desktop/light/mobile screenshots). If a change noticeably alters the
UI, refresh those assets and keep their file sizes web-friendly; do not add
capture tooling or local scripts to the repository.

---

## 8. Quality and Verification

There is currently no test runner configured. Before opening a pull request,
run:

```bash
npm run format:check
npm run lint
npm run typecheck
npm run build
```

`npm run typecheck` runs `next typegen` first so generated route helpers such as
`LayoutProps<"/">` and `PageProps` exist on a fresh checkout. If you run
`tsc --noEmit` directly without `.next/types` generated, TypeScript will fail
with errors like `Cannot find name 'LayoutProps'`.

If `format:check` fails, run `npm run format` and re-check before finishing.

GitHub Actions CI (`.github/workflows/ci.yml`) runs these checks on every push
and pull request to `main` across Node 22 and 24, plus a security audit job
(`npm audit --audit-level=high`). Dependabot (`.github/dependabot.yml`) opens
grouped weekly pull requests for npm dependencies and GitHub Actions updates.
Keep CI green; if you add or rename scripts/tests, update the workflow
accordingly.

Report any command you could not run and why. Do not claim a check passed if
you did not run it. For logic-heavy changes (geometry, transforms, history,
serialization, i18n key coverage), consider adding focused automated tests;
if you introduce a test framework, add the scripts/dependency updates and
document the workflow in this file and the README.

### Manual QA Checklist

Run the app (`npm run dev`) and verify affected flows:

- [ ] Prettier `format:check`, type-check, lint, and production build succeed.
- [ ] No React hydration errors or unexpected console warnings.
- [ ] Painting (brush, spray, smudge, blur, eraser, fill, picker,
      line/rect/ellipse), symmetry, opacity, brush size, and cursor behavior
      work.
- [ ] Shape tools: drag-to-place only, live mm readout, Shift constrain, Esc
      cancel, no history entry on bare click; shapes stay out of camera cutout.
- [ ] Image/text layers: add, select, edit text content/font/size/weight/color/
      alignment and layer opacity/flip, move/resize/rotate on 3D case and 2D
      print area, drag-reorder layers (mouse + touch), rename, duplicate,
      visibility/lock undo, delete; undo/redo works and gizmo is absent from 3D
      render PNG.
- [ ] Multiple paint layers: add from toolbar and panel, select, paint
      independently, reorder, hide/lock blocking with translated toast, rename,
      duplicate, delete (last paint layer delete disabled), undo/redo.
- [ ] Hiding or locking the selected paint layer blocks brush/eraser/fill/shape
      with a translated toast and does not modify its raster; showing/unlocking
      it restores painting.
- [ ] `clearPaint()` (Clear painting in Project/Settings) clears every paint
      layer's raster while keeping layers and casing intact.
- [ ] Draft autosave/restore across reload, beforeunload warning while dirty,
      Save Project clears warning, malformed draft handled gracefully.
- [ ] Settings → Replay tutorial closes the modal and replays the workspace tip,
      and contextual tips can appear again.
- [ ] Undo/redo shortcuts and buttons stay in sync; history cap respected.
- [ ] Phone model and case variant changes update geometry, camera cutouts,
      paint masks, and 2D preview correctly. Model picker search, brand
      filters/counts, grouped sections, empty state/reset, and selection under a
      filter work on desktop and mobile.
- [ ] Exports: design PNG (1×/2×, transparent/color background preserving camera
      cutout, print-ready 300/600 DPI with correct dimensions + `pHYs` metadata)
      and 3D render PNG (1×/2×/4× resolution, transparent/color background,
      renderer restored, gizmo absent) download with expected content.
- [ ] Project save/load round-trips a multi-paint-layer design (v4); legacy
      v1/v2/v3 files still load; invalid JSON/version shows a translated error
      toast and does not corrupt state.
- [ ] Language dropdown switches all visible strings and `<html lang>`; choice
      persists after reload; missing keys produce no raw keys in UI.
- [ ] Light/dark/system themes work with no unreadable contrast.
- [ ] Responsive layouts: mobile `<768px` (bottom nav + scrollable toolbar),
      tablet `768–1279px` (drawers), desktop `>=1280px`; Escape closes
      overlays and shortcuts are disabled while overlays are open.
- [ ] `localStorage` blocked/private mode does not crash the app.
- [ ] Revised READMEs and translations render correctly (links, tables,
      license, disclaimer).

---

## 9. Git and Pull Request Workflow

- Branch from `main`; keep branches focused. Suggested prefixes:
  `feat/`, `fix/`, `docs/`, `refactor/`, `chore/`.
- Every change reaches `main` through a pull request, including the maintainer's
  own work. Never push to `main` directly. The maintainer may merge their own
  pull request right away; a separate review is not required.
- Write imperative, concise commit messages; conventional commit prefixes are
  encouraged (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`).
- Do not commit generated artifacts (`node_modules`, `.next`, `*.tsbuildinfo`,
  `next-env.d.ts`) or local environment/secrets files.
- Keep unrelated formatting churn out of feature diffs.
- Every PR should describe: what changed, why, how it was verified (commands +
  manual checks), screenshots/GIFs for UI changes (both themes when relevant),
  and any i18n/README/license impacts.
- Never force-push shared branches or rewrite history on `main`.
- Preserve the Next.js generated rules block at the top of this file. Do not
  edit or remove it; `next dev` regenerates it.

---

## 10. Open Source, Licensing, and Legal

- **Project license:** Apache License 2.0. See `LICENSE` (Copyright 2026
  ferdyanhandoko). `package.json` contains `"license": "Apache-2.0"` and the
  lockfile root entry mirrors it. Keep these in sync when touching license
  metadata. `package.json` currently has `"private": true`; do not change it
  without maintainer approval.
- By contributing, you agree your contributions are licensed under
  Apache-2.0. New source files may optionally include a short Apache-2.0
  header, but the repository currently relies on the root `LICENSE` file.
- **Third-party code/assets:** only add dependencies or assets with licenses
  compatible with Apache-2.0 (e.g., MIT, ISC, BSD, Apache-2.0, CC0 for assets).
  Do not add assets with unclear or non-commercial licenses, and preserve
  attribution requirements. Check bundled dependencies before adding them.
- **Device manufacturers / trademarks:** this is an independent project, not
  affiliated with, endorsed by, or sponsored by Apple Inc. or any other device
  manufacturer. Device names (e.g., iPhone 15) are used solely to indicate
  compatibility. Do not add manufacturer logos, marketing renders, or copied
  copyrighted materials. Dimensional data must come from public references
  and be documented as measurements/estimates where applicable.
- **Required disclaimer:** every README file must retain this exact English
  text (translations may surround it with localized headings, but do not alter
  the statement):

  > Disclaimer: This project is an independent open-source tool and is not affiliated with, endorsed by, or sponsored by Apple Inc. or any other device manufacturers. Device names (e.g., iPhone 15) are used solely to indicate case compatibility.

  (In Markdown files it appears under a `### Disclaimer` / localized heading;
  keep the sentence wording verbatim.)

- When adding documentation, follow the existing English-default policy:
  `README.md` is canonical, translated files are `README.<locale>.md` matching
  the app's supported locales only. Do not add a README language that the app
  does not support.

---

## 11. Security and Privacy Expectations

- The app is fully client-side; keep it that way unless a maintainer approves a
  backend design. Vercel Web Analytics via `@vercel/analytics` (mounted once in
  `src/app/layout.tsx`) is the only approved analytics integration. Do not add
  other tracking, fingerprinting, or third-party analytics, and never send user
  artwork, uploaded images, project files, or personal data to analytics.
- Treat project files, image uploads/data URLs, sticker SVGs, and
  `localStorage` values as untrusted input. Validate shape, types, sizes, and
  allowed values; fail with localized errors.
- Avoid `dangerouslySetInnerHTML` with user-controlled content. The only
  intentional inline HTML script is the constant `THEME_BOOTSTRAP` in
  `src/app/layout.tsx`; never add interpolation there.
- Do not log user images or project contents to the console in production.
- Keep dependencies up to date via normal PRs and review lockfile diffs.

---

## 12. Do Not

- Do not enable SSR for `Studio` or instantiate `PaintEngine` during module
  evaluation; it requires the browser canvas.
- Do not edit `AGENTS.md`'s generated `nextjs-agent-rules` block or the
  generated `next-env.d.ts`.
- Do not bypass `EditorContext` to mutate layers or canvas state directly.
- Do not duplicate coordinate-transform math outside `layer-transform.ts` or
  unit conversions outside `constants.ts` (`toScene`).
- Do not add untranslated UI strings, or add a key to only some locales.
- Do not export editor gizmos/selection UI in PNG output.
- Do not use real manufacturer logos/branding or incompatible-license assets.
- Do not remove the license field, `LICENSE`, or disclaimer while refactoring
  docs.
- Do not add other telemetry, analytics, remote APIs, auth, or a database
  without maintainer approval.
- Do not claim verification you did not perform.

---

## 13. Troubleshooting and Known Pitfalls

- **`document is not defined` / canvas errors during build or SSR:** a
  browser-only module was imported into a server component or evaluated at
  module top level. Keep it behind `"use client"` and the `dynamic(..., {
ssr: false })` boundary in `page.tsx`.
- **Hydration mismatch on theme/language:** theme is applied pre-hydration by
  `THEME_BOOTSTRAP`; `RootLayout` uses `suppressHydrationWarning` for the
  `<html>` class. Do not read `localStorage` into render output without
  following the existing provider/loader patterns.
- **3D render export is blank:** check that the WebGL canvas was created with
  a preserved drawing buffer (snapshot bridge relies on `toDataURL` after an
  explicit `gl.render`) and that `registerSnapshot` was not cleared.
- **Paint leaks into camera cutout:** verify `setPanelSize`,
  `setExclusionRect`, `setPanelMask`, and the active phone model/variant in
  `PainterOverlay`/`CasingModel` stay in sync.
- **Wrong colors between 2D and 3D:** check texture color space
  (`SRGBColorSpace`), canvas color handling, and CSS/Three.js color conversions.
- **Missing translation key:** `TranslationKey` is derived from English base
  dictionaries; add keys to `dict-*.ts` first, then all locale files. Check the
  dev console warning from `t()`.
- **`Cannot find name 'LayoutProps'` or `'PageProps'` on a fresh checkout:**
  Next.js generates these global route types during `next dev`, `next build`,
  or `next typegen`. Run `npm run typecheck` (which runs `next typegen` first)
  instead of calling `tsc --noEmit` directly.
- **`next dev` re-adds the rules block to `AGENTS.md`:** expected. Commit the
  block with your changes rather than deleting it.
- **Tailwind class not generated:** confirm it uses tokens defined in
  `globals.css` and follows Tailwind 4 syntax; the custom `@theme inline`
  mapping produces `bg-*`/`text-*`/`border-*` utilities from CSS variables.

---

## 14. Definition of Done

A change is ready when:

1. It matches the architecture and boundaries in this guide, with no unrelated
   changes.
2. All new user-facing strings exist in all 10 locales and `<html lang>`/
   language switching still works.
3. Prettier (`npm run format:check`), type-check, lint, and production build
   have been run successfully (or any limitation is clearly reported).
4. Relevant manual QA items from Section 8 have been exercised, including both
   themes and responsive breakpoints for UI changes.
5. Affected README files (English default + translations) are updated, and the
   license/disclaimer remain intact.
6. No license-incompatible assets, trademarks/logos, unapproved telemetry, or
   untrusted input handling gaps were introduced.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
