<p align="center">
  <img src="public/brand/logo-icon.png" width="112" height="112" alt="Custom Case Studio logo" />
</p>

# Custom Case Studio — 3D-Handyhüllen-Designer

[![CI](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml/badge.svg)](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml)

**Live-Demo:** [custom3dcase.vercel.app](https://custom3dcase.vercel.app/)

[English](README.md) · [Bahasa Indonesia](README.id.md) · [中文（简体）](README.zh.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · [Français](README.fr.md) · **Deutsch** · [Português](README.pt.md) · [Русский](README.ru.md)

Web-App zum Gestalten individueller Handyhüllen auf einem 3D-Modell: Male Muster
auf die Rückseite der Hülle, füge Bilder/Text hinzu, wähle Handymodell und
Hüllenmaterial und lade dann das Design oder dessen 3D-Render herunter.

Erstellt mit Next.js 16, React 19, TypeScript, Tailwind CSS 4,
Three.js / @react-three/fiber / @react-three/drei.

## Vorschau

![Animierte Demo: Gestalten einer Handyhülle im Neon-Sonnenuntergang-Stil in Custom Case Studio](docs/assets/preview.gif)

[Das Demo-Video in voller Qualität ansehen (MP4, 9,2 s)](docs/assets/preview.mp4)

### Screenshots

**Desktop-Editor — dunkles Theme**

![Desktop-Editor mit einem individuellen Neon-Sonnenuntergang-Design auf einer 3D-Handyhülle](docs/assets/desktop-editor.png)

**Desktop-Editor — helles Theme**

![Desktop-Editor im hellen Theme mit demselben individuellen Handyhüllen-Design](docs/assets/desktop-editor-light.png)

**Mobiler Editor**

<p align="center">
  <img src="docs/assets/mobile-editor.png" alt="Responsiver mobiler Editor mit unterer Navigation und 3D-Hüllenvorschau" width="320" />
</p>

## Oberfläche

- **Kontextbezogenes Onboarding**: Ein einmaliger Spotlight begrüßt im 3D-Arbeitsbereich; danach erscheinen kurze Tipps schrittweise, wenn du Werkzeuge entdeckst, Ebenen hinzufügst oder Export öffnest. Die Tipps folgen der gewählten Oberflächensprache und werden in `localStorage` gemerkt.

Das Editor-Layout folgt dem Muster von Adobe Photoshop:

- **Obere Symbolleiste** (`src/components/PaintToolbar.tsx`): alle Malwerkzeuge
  (Verschieben, Pinsel, Sprühdose, Wischfinger, Weichzeichner, Radiergummi,
  Bereich füllen, Pipette, Linie, Rechteck, Ellipse), Symmetrie, Formmodus,
  Pinselgröße, Deckkraft sowie Schaltflächen zum Hinzufügen von Ebene/Bild/Text.
- **Malebenen** (`src/components/LayerPanel.tsx`, `src/lib/paint-engine.ts`):
  Füge beliebig viele Photoshop-artige Malebenen über die Symbolleiste oder das
  Ebenen-Panel hinzu. Jede Malebene besitzt eine eigene Raster-Leinwand, sodass
  Pinsel, Radiergummi, Füllung, Formen und Symmetrie nur die ausgewählte
  Malebene bearbeiten, während die Ebenenreihenfolge die Überlagerung mit Bildern
  und Text bestimmt. Malebenen lassen sich auswählen, umbenennen, umordnen,
  duplizieren, ausblenden, sperren oder löschen (die letzte Malebene bleibt
  erhalten); ist die ausgewählte Malebene ausgeblendet oder gesperrt, wird das
  Malen mit einem Hinweis blockiert.
- **Bilder & Text direkt auf der 3D-Hülle** (`src/components/TransformGizmo.tsx`,
  `src/components/PainterOverlay.tsx`, `src/lib/layer-transform.ts`): Nach dem
  Klick auf **Bild** (oder **Text** / Aufkleber) erscheint die Ebene direkt auf
  der Hülle und das Werkzeug **Verschieben (V)** wird automatisch aktiviert. Auf
  der 3D-Hüllenoberfläche: Bild ziehen zum Verschieben, Eckgriff ziehen zum
  Größenändern (Bildseitenverhältnis bleibt gesperrt), oberen Griff ziehen zum
  Drehen. Änderungen werden sofort mit dem 2D-Bereich „Ebenen & Druckbereich“
  synchronisiert, in der Rückgängig/Wiederholen-Historie gespeichert, und das
  Gizmo wird nicht in das 3D-Render-PNG exportiert.
- **Canvas-Cursor** (`src/lib/tool-cursors.ts`): Der Cursor im 3D-Viewport wird
  zum Symbol des aktiven Werkzeugs (mit Hotspot an der Arbeitskante) für Pinsel,
  Sprühdose, Wischfinger, Weichzeichner, Radiergummi, Bereich füllen, Pipette und
  Verschieben; Formwerkzeuge (Linie, Rechteck, Ellipse) verwenden einen
  **Fadenkreuz**-Cursor. Gilt sowohl bei Auswahl über die Symbolleiste als auch
  über die Tastenkürzel V/B/S/U/K/E/F/I/L/R/O. Beim Drehen der Kamera (Rechtsklick
  / Umschalt+Ziehen) wird der Cursor zu `grabbing` und kehrt nach dem Loslassen
  zurück.
- **Sprühdose, Wischfinger & Weichzeichner** (`spray`, `smudge`, `blur`): Die
  Sprühdose streut weiche Farbpunkte (dichter bei größerem Pinsel), der
  Wischfinger zieht bestehende Farbe entlang des Zugs mit und der Weichzeichner
  glättet Pixel unter dem Pinsel. Alle drei beachten Symmetrie, Deckkraft,
  Pinselgröße und die Kameraausschnitt-Maske, malen auf die aktive Malebene
  (blockiert mit Hinweis bei ausgeblendet/gesperrt) und unterstützen
  Rückgängig/Wiederholen sowie Esc zum Abbrechen.
- **Formwerkzeuge** (`line`, `rect`, `ellipse`): Formen werden nie automatisch
  in der Mitte platziert. Der Benutzer zieht von einem Startpunkt auf der
  Hüllenoberfläche, um sie zu platzieren und zu dimensionieren, mit Live-Vorschau
  und einer **mm**-Größenanzeige, die dem Cursor folgt. **Umschalt** gedrückt
  halten für Quadrat / Kreis oder Linien in 45°-Schritten, **Esc** zum Abbrechen.
  Klicken ohne Ziehen erzeugt keine Form und fügt nichts zur Historie hinzu.
- **Linke Seitenleiste**: Handymodell-Auswahl, Hüllenmaterial, Gehäusefarbe,
  Aufkleber und Projekte.
- **Rechte Seitenleiste**: Panel **Ebenen**, Panel **Farbe**, dann 2D-Druckbereich
  - Ansichtssteuerung.
- **Farbpanel** (`src/components/ColorPanel.tsx`): HSV-Farbwähler mit
  Sättigungs/Helligkeits-Quadrat und ziehbarem Farbtonregler, HEX- & RGB-Eingaben,
  Schnellpalette, zuletzt verwendete Farben und eine **eigene Farbbank** (in
  `localStorage` gespeichert), die auf die Pinselfarbe oder die Gehäusefarbe der
  Hülle angewendet werden kann.
- **Tablet (768–1279px)**: linke & rechte Panels öffnen sich über
  Schubladenschaltflächen in der Kopfzeile. **Mobil (<768px)**: die obere
  Symbolleiste bleibt sichtbar (horizontal scrollbar) und Panels sind über die
  untere Navigation erreichbar (Hülle, Farbe, Ebene, Aufkleber, Ansicht).

## Sprachen

- Die Sprachauswahl befindet sich in der **Kopfzeile** als Dropdown (keine
  Segment-Schaltflächen).
- Standardsprache: **English**. Die Auswahl des Benutzers wird in `localStorage`
  (`ccs.locale`) gespeichert und das `<html lang>`-Attribut folgt der aktiven
  Sprache.
- Unterstützte Sprachen (10): English, Bahasa Indonesia, 中文（简体）, 日本語,
  한국어, Español, Français, Deutsch, Português, Русский.
- Die English/Indonesian-Wörterbücher befinden sich in
  `src/lib/i18n/dict-common.ts`, `dict-tools.ts`, `dict-panels.ts`,
  `dict-scene.ts`; Wörterbücher anderer Sprachen befinden sich in
  `src/lib/i18n/locales/*.ts` mit dem Typ `Record<TranslationKey, string>`,
  sodass die Vollständigkeit aller Schlüssel zur Kompilierzeit garantiert ist.
  Die Sprachliste wird in `src/lib/i18n/languages.ts` konfiguriert.

## Ausführen

```bash
npm install
npm run dev
```

Öffne [http://localhost:3000](http://localhost:3000).

## 3D-Hüllenmodell

Die Hüllengeometrie wird prozedural (`src/lib/outline.ts`,
`src/lib/case-spec.ts`, `src/lib/case-geometry.ts`) in Millimetern erzeugt und
dann in Szeneneinheiten skaliert (`1 unit = 35 mm`). Die Hüllenform folgt echten
Schutzhüllen: Seitenwände + abgerundete Kanten, Rückplatte mit Kameraausschnitt,
vorderer Displayrand, Kameraschutzrand, Tastenerhebungen, USB-C- und
Lautsprecheröffnungen an der Unterseite sowie ein Druckpanel mit unverzerrtem
5:12-Leinwandverhältnis.

Das Kameramodul, das Displayglas und der Handykörper innerhalb der Hülle dienen
als Referenz für Form und Abmessungen (nicht nur eine leere Hülle). Die
Handyabmessungen beziehen sich auf folgende öffentliche Referenzen:

| Modell in der App    | Referenz                          | Abmessungen (mm)      | Quelle                                                                                                |
| -------------------- | --------------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------- |
| iPhone 15 Pro        | Apple iPhone 15 Pro               | 70,6 × 146,61 × 8,25  | Apple Accessory Design Guidelines (Maßzeichnung, zitiert über Xem Studio)                             |
| iPhone 15 Pro Max    | Apple iPhone 15 Pro Max           | 76,73 × 159,86 × 8,25 | ebd.                                                                                                  |
| iPhone 15            | Apple iPhone 15                   | 71,63 × 147,64 × 7,81 | ebd.                                                                                                  |
| Galaxy S24 Ultra     | Samsung Galaxy S24 Ultra          | 79,0 × 162,3 × 8,6    | Offizielle Samsung-Daten; Eckenradius ≈ 6 mm; Kameraanordnung aus offiziellen Renderbildern vermessen |
| Pixel 8 Pro          | Google Pixel 8 Pro                | 76,5 × 162,6 × 8,8    | Google-Store-Daten; Visor & Linsen aus offiziellen Renderbildern vermessen                            |
| Galaxy Z Fold5       | Samsung Galaxy Z Fold5 (gefaltet) | 67,1 × 154,9 × 13,4   | Offizielle Samsung-Daten; Kameraanordnung aus offiziellen Renderbildern geschätzt                     |
| Xiaomi 14            | Xiaomi 14                         | 71,5 × 152,8 × 8,2    | Offizielle Xiaomi-Daten; Kameraanordnung aus offiziellen Renderbildern geschätzt                      |
| Xiaomi 14 Ultra      | Xiaomi 14 Ultra                   | 75,3 × 161,4 × 9,2    | Offizielle Xiaomi-Daten; Kameraanordnung aus offiziellen Renderbildern geschätzt                      |
| Redmi Note 13 Pro 5G | Redmi Note 13 Pro 5G              | 74,24 × 161,15 × 7,98 | Offizielle Xiaomi-Daten; Kameraanordnung aus offiziellen Renderbildern geschätzt                      |
| Galaxy S24           | Samsung Galaxy S24                | 70,6 × 147,0 × 7,6    | Offizielle Samsung-Daten; Kameraanordnung aus offiziellen Renderbildern geschätzt                     |
| Galaxy A55           | Samsung Galaxy A55                | 77,4 × 161,1 × 8,2    | Offizielle Samsung-Daten; Kameraanordnung aus offiziellen Renderbildern geschätzt                     |

Hinweis: Kamerapositionen, die nicht in offiziellen Maßzeichnungen
veröffentlicht sind (Pixel 8 Pro, Galaxy Z Fold5, Xiaomi 14, Xiaomi 14 Ultra, Redmi Note 13 Pro 5G, Galaxy S24, Galaxy A55, Teile der S24-Ultra-Anordnung),
sind gemessene Schätzungen aus offiziellen Renderbildern und keine offiziellen
Herstellerangaben.

## Skripte

```bash
npm run dev    # Entwicklungsserver
npm run build  # Produktions-Build
npm run start  # Build-Ergebnis ausführen
npm run lint   # eslint
npm run typecheck # Typprüfung (generiert zuerst die Next.js-Routentypen)
```

## Mitwirken

Beiträge sind willkommen! Siehe [`CONTRIBUTING.md`](CONTRIBUTING.md) für Einrichtung, Coding-Konventionen, Übersetzungsregeln und die Pull-Request-Checkliste.

## Lizenz

Dieses Projekt ist unter der [Apache License 2.0](LICENSE) lizenziert. Den
vollständigen Text findest du in der Datei [`LICENSE`](LICENSE).

Copyright © 2026 ferdyanhandoko.

### Haftungsausschluss

This project is an independent open-source tool and is not affiliated with, endorsed by, or sponsored by Apple Inc. or any other device manufacturers. Device names (e.g., iPhone 15) are used solely to indicate case compatibility.
