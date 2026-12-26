# Contributing to Custom Case Studio

Thanks for your interest in improving **Custom Case Studio**! Contributions of
all kinds are welcome: bug reports, feature ideas, new phone models, case
variants, translations, documentation improvements, and code.

Please read this guide before opening an issue or pull request. For
architecture details and AI-agent-specific instructions, also read
[`AGENTS.md`](AGENTS.md).

---

## Ways to Contribute

- **Report a bug** with clear reproduction steps, expected vs actual behavior,
  browser/OS, and screenshots or screen recordings when helpful.
- **Suggest a feature or case variant** by describing the use case and any
  references.
- **Add or correct phone models** using public, citable dimensions and
  documented camera-layout estimates.
- **Improve translations** for the app's 10 supported languages or for the
  translated README files.
- **Improve documentation** (README, guides, comments, examples).
- **Submit code** for bug fixes, UI/UX polish, accessibility, performance, and
  new features.

For large changes or new features, please open an issue first so the approach
can be discussed before you invest significant effort.

---

## Development Setup

Requirements:

- Node.js 20 or newer and npm.
- A modern browser with WebGL and Canvas 2D support.

```bash
git clone https://github.com/ferdyanhandoko/customcase-mobile.git
cd customcase-mobile
npm install
npm run dev
```

Open <http://localhost:3000>.

### Useful Commands

| Command                | Purpose                                               |
| ---------------------- | ----------------------------------------------------- |
| `npm run dev`          | Start the development server                          |
| `npm run build`        | Create a production build                             |
| `npm run start`        | Serve the production build                            |
| `npm run lint`         | Run ESLint                                            |
| `npm run format`       | Format with Prettier + Tailwind class sorting         |
| `npm run format:check` | Check formatting without writing files                |
| `npm run typecheck`    | Generate Next.js route types, then run `tsc --noEmit` |

Use npm only; `package-lock.json` is the committed lockfile. Do not commit
generated artifacts such as `node_modules/`, `.next/`, `out/`, `build/`,
`*.tsbuildinfo`, or `next-env.d.ts`. Dependency updates for npm and GitHub
Actions are automated through Dependabot (`.github/dependabot.yml`).

---

## Project Overview for Contributors

The app is a fully client-side Next.js 16 / React 19 / TypeScript studio:

- `src/app/` — app shell, metadata, global styles, theme bootstrap.
- `src/components/` — UI panels, 3D viewport, paint overlay, transform gizmo.
- `src/lib/phone-models.ts` — real-device geometry and camera profiles.
- `src/lib/case-spec.ts`, `case-geometry.ts`, `outline.ts` — procedural case
  geometry in millimeters and scene conversion.
- `src/lib/paint-engine.ts` — canvas paint pipeline (one raster per paint
  layer), layer compositing, history, fill/picker, project serialization.
- `src/lib/project.ts` — project v4 metadata validation and defaults;
  `src/lib/draft.ts` — IndexedDB draft autosave with localStorage fallback;
  `src/lib/export.ts` — export sizing, background compositing, PNG DPI metadata.
- `src/lib/editor-context.tsx` — shared editor state and actions.
- `src/lib/i18n/` — English/Indonesian namespace dictionaries and the eight
  other locale dictionaries.
- `docs/assets/` — preview media and screenshots referenced by READMEs.
- `public/brand/logo-icon.png` — canonical app logo mark.

Everything runs in the browser. There is no backend, database, authentication,
or remote persistence. User preferences are stored in `localStorage`. The only
approved analytics is Vercel Web Analytics via `@vercel/analytics`, mounted once
in the root layout; do not send artwork, uploads, or project data to it.

---

## Coding Guidelines

### TypeScript and React

- Keep `tsconfig.json` strict; avoid `any` unless justified.
- Add `"use client"` to files using hooks, DOM APIs, canvas, or Three.js.
- Use the `@/` path alias for cross-directory imports.
- Follow the existing naming style: PascalCase components, kebab-case utility
  modules, double quotes, semicolons, 2-space indentation, and trailing commas.
- **Format with Prettier:** the repository uses Prettier 3 with
  `prettier-plugin-tailwindcss` (configured in `.prettierrc.json`, Tailwind
  stylesheet `src/app/globals.css`). Run `npm run format` (or
  `npx prettier --write <files>`) before committing and verify with
  `npm run format:check`. Let the plugin sort Tailwind classes; do not reorder
  them manually.
- Keep high-frequency state (camera, pointer, paint strokes) out of broad
  React state; follow the existing `PaintEngine`, `ViewState`, and external
  store patterns.
- Write new comments and documentation in English. Existing Indonesian comments
  can remain unless you are already editing that code.

### UI and Styling

- Use semantic design tokens in `src/app/globals.css` (for example
  `bg-surface`, `text-ink`, `border-line`, `bg-accent`) rather than raw hex
  colors in components, except where a fixed physical color is required.
- Keep light and dark themes working and check both visually.
- Preserve responsive behavior: mobile (`<768px`), tablet (`768–1279px`), and
  desktop (`>=1280px`).
- Icon-only buttons need translated `aria-label`s; keep keyboard navigation,
  Escape handling, focus behavior, and reduced-motion support intact.

### Internationalization

The app supports 10 locales: `en`, `id`, `zh`, `ja`, `ko`, `es`, `fr`, `de`,
`pt`, and `ru`. English is the default.

- Never hardcode user-facing text in components, including `aria-label`,
  titles, placeholders, toasts, and help text.
- English/Indonesian base strings live in the namespace files
  `src/lib/i18n/dict-common.ts`, `dict-tools.ts`, `dict-panels.ts`, and
  `dict-scene.ts`.
- Every other locale lives in `src/lib/i18n/locales/<code>.ts` and is typed as
  `Record<TranslationKey, string>`. If you add a key to the base dictionaries,
  add it to all eight locale files too; `npx tsc --noEmit` will fail if a key is
  missing.
- Add locale metadata only in `src/lib/i18n/languages.ts` and the `Locale` type
  in `src/lib/types.ts`.

### State, Storage, and Security

- Wrap `localStorage` access in `try/catch` and validate stored values.
- Treat project JSON, uploaded images/data URLs, and localStorage content as
  untrusted input; fail gracefully with a translated message.
- Do not add additional analytics, telemetry, remote APIs, auth, or backend
  services without maintainer approval. Vercel Web Analytics
  (`@vercel/analytics`) is the only approved analytics package.
- Never commit secrets, tokens, credentials, `.env` files, personal data, or
  local machine paths.
- Do not add `dangerouslySetInnerHTML` with user-controlled content.

---

## Adding a Phone Model

Phone models are defined in `src/lib/phone-models.ts`.

1. Use **millimeter** dimensions from an official or otherwise public source.
2. Add a `PhoneModel` entry with body dimensions, corner radius/profile, camera
   layout (`island`, `rings`, or `visor`), cutouts, buttons, port, speakers,
   front camera details, colors, and empty `silhouette` (generated
   automatically by `finish()`).
3. Document the source in the `reference` field and the comment block at the top
   of `phone-models.ts`. Camera positions that are not officially published
   must be clearly labeled as estimates from official renders.
4. Add `taglineKey` and `descriptionKey` translations for **all 10 locales**.
5. Append the model to `PHONE_MODELS` (keep existing order stable unless a
   maintainer asks otherwise; the first model is the fallback).
6. Add the model to the comparison table and the camera-position note in
   `README.md` and every `README.<locale>.md`.
7. Verify visually: camera cutout masks, paint exclusion around the camera,
   silhouette in the picker, buttons, port/speaker openings, and front camera
   cutout.

When adding a case variant instead, update `CaseVariantId` in
`src/lib/types.ts`, `CASE_VARIANTS` in `src/lib/case-variants.ts`, translations,
and README descriptions if user-facing.

---

## Adding or Updating Translations

- App dictionaries: follow the locale rules above and run
  `npx tsc --noEmit`.
- README translations: `README.md` is the canonical English document; translated
  files are `README.<code>.md` for the app's supported locales only. Keep
  language-switcher links valid and keep tables/sections in sync when behavior
  changes.
- Keep the license section consistent with `LICENSE` and `package.json`
  (`Apache-2.0`), and keep the disclaimer wording verbatim in every README:

  > Disclaimer: This project is an independent open-source tool and is not affiliated with, endorsed by, or sponsored by Apple Inc. or any other device manufacturers. Device names (e.g., iPhone 15) are used solely to indicate case compatibility.

- When a UI change makes preview media outdated, refresh the files in
  `docs/assets/` (`preview.gif`, `preview.mp4`, and screenshots). Do not commit
  capture scripts or local tooling.

---

## Testing and Verification

There is no automated test suite configured yet. Before opening a pull
request, run:

```bash
npm run format:check
npm run lint
npm run typecheck
npm run build
```

`npm run typecheck` runs `next typegen` before `tsc --noEmit` so generated
route helpers (`LayoutProps`, `PageProps`) exist on a fresh checkout.

If `format:check` reports issues, run `npm run format` and re-check.

The same checks run automatically in GitHub Actions CI
(`.github/workflows/ci.yml`) on pushes and pull requests to `main`, across Node
22 and 24, alongside a high-severity `npm audit` job. Keep CI green before
requesting review.

Then exercise the affected flows manually in the browser. At minimum check:

- Painting tools (brush, spray, smudge, blur, eraser, fill, shapes, undo/redo,
  shape tools drag-to-place with Shift constrain and Esc cancel, symmetry, and
  camera cutout masking).
- Image/text layers: add, select, edit text content/font/size/weight/color/
  alignment and layer opacity/flip, move/resize/rotate on the 3D case and 2D
  print area, drag-reorder layers (mouse + touch); gizmo must not appear in
  exported 3D render PNGs.
- Multiple paint layers: add from the toolbar or Layers panel, paint
  independently on the selected paint layer, reorder, rename, duplicate, delete
  (the last paint layer cannot be deleted), and undo/redo.
- Hiding or locking the selected paint layer blocks painting and shows a
  translated toast; showing or unlocking it allows painting again.
- Phone model picker search/brand filter/grouping and case material changes.
- Design PNG (1×/2×, transparent/color background with camera cutout
  preserved, print-ready 300/600 DPI with `pHYs` metadata) and 3D render PNG
  (1×/2×/4× resolution, transparent/color background).
- Project JSON save/load (v4 multiple paint layers + legacy v1/v2/v3), draft
  autosave/restore and beforeunload warning, including invalid/missing file
  handling.
- Replay tutorial from Settings and contextual tips after reset.
- Language switching and `<html lang>`, with no raw translation keys shown.
- Light and dark themes, mobile/tablet/desktop layouts, keyboard shortcuts, and
  overlay Escape handling.

Report which commands and manual checks you ran in the pull request. Do not
claim checks passed if you did not run them.

---

## Commit and Pull Request Workflow

- Create a focused branch from `main`, for example `feat/model-xiaomi-15`,
  `fix/cutout-mask`, or `docs/readme-preview`.
- Write concise, imperative commit messages; conventional prefixes are
  encouraged: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`.
- Keep pull requests small and focused; avoid unrelated formatting churn.
- Do not commit ignored/generated files or secrets.
- PR description should explain **what** changed, **why**, and **how it was
  verified** (commands + manual checks). Include screenshots or a short
  recording for UI changes in both themes when relevant.
- Mention any impacts on i18n keys, README translations, license/disclaimer, or
  preview media.
- Never force-push shared branches or rewrite history on `main`.

---

## Licensing and Assets

- The project is licensed under the **Apache License 2.0** (see `LICENSE`).
  By contributing, you agree that your contributions are licensed under the
  same terms.
- Only add dependencies or assets with licenses compatible with Apache-2.0
  (for example MIT, ISC, BSD, Apache-2.0, CC0). Check bundled dependencies and
  preserve attribution requirements.
- Do not add manufacturer logos, marketing renders, or copyrighted imagery.
  Device names are used solely to indicate compatibility.

---

## Reporting Security Issues

Please do not open a public issue for vulnerabilities or exposed secrets.
Report them privately to the maintainer through GitHub (for example, a private
security advisory on the repository) with enough detail to reproduce the issue.
Do not include real user data in reports or screenshots.

---

## Community Expectations

Be respectful, constructive, and patient. Assume good faith, give actionable
feedback, credit others' work, and help keep discussions focused on improving
the project for everyone. Harassment or discriminatory behavior is not welcome.
