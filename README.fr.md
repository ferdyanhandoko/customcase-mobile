<p align="center">
  <img src="public/brand/logo-icon.png" width="112" height="112" alt="Custom Case Studio logo" />
</p>

# Custom Case Studio — Concepteur de Coques 3D pour Téléphone

[![CI](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml/badge.svg)](https://github.com/ferdyanhandoko/customcase-mobile/actions/workflows/ci.yml)

**Démo en ligne:** [custom3dcase.vercel.app](https://custom3dcase.vercel.app/)

[English](README.md) · [Bahasa Indonesia](README.id.md) · [中文（简体）](README.zh.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · **Français** · [Deutsch](README.de.md) · [Português](README.pt.md) · [Русский](README.ru.md)

Application web pour concevoir des coques de téléphone personnalisées sur un
modèle 3D : peignez des motifs au dos de la coque, ajoutez des images/du texte,
choisissez le modèle de téléphone et le matériau de la coque, puis téléchargez
le design ou son rendu 3D.

Construite avec Next.js 16, React 19, TypeScript, Tailwind CSS 4,
Three.js / @react-three/fiber / @react-three/drei.

## Aperçu

![Démo animée : concevoir une coque de téléphone au thème coucher de soleil néon dans Custom Case Studio](docs/assets/preview.gif)

[Regardez la vidéo de démonstration en haute qualité (MP4, 9,2 s)](docs/assets/preview.mp4)

### Captures d'écran

**Éditeur bureau — thème sombre**

![Éditeur bureau affichant un design personnalisé de coucher de soleil néon sur une coque de téléphone 3D](docs/assets/desktop-editor.png)

**Éditeur bureau — thème clair**

![Éditeur bureau en thème clair avec le même design personnalisé de coque de téléphone](docs/assets/desktop-editor-light.png)

**Éditeur mobile**

<p align="center">
  <img src="docs/assets/mobile-editor.png" alt="Éditeur mobile adaptatif avec navigation inférieure et aperçu de la coque en 3D" width="320" />
</p>

## Interface

- **Tutoriel contextuel** : un premier spotlight explique l’espace de travail 3D, puis de courtes astuces apparaissent au fur et à mesure lorsque vous découvrez les outils, ajoutez des calques ou ouvrez Exporter. Les astuces suivent la langue de l’interface et sont mémorisées dans `localStorage`.

La disposition de l'éditeur suit le modèle d'Adobe Photoshop :

- **Barre d'outils supérieure** (`src/components/PaintToolbar.tsx`) : tous les
  outils de peinture (déplacer, pinceau, aérographe, doigt, flou, gomme, remplir
  une zone, pipette, ligne, rectangle, ellipse), symétrie, mode forme, taille du
  pinceau, opacité, ainsi que les boutons d'ajout de calque/d'image/de texte.
- **Calques de peinture** (`src/components/LayerPanel.tsx`, `src/lib/paint-engine.ts`) :
  ajoutez autant de calques de peinture de type Photoshop que nécessaire depuis
  la barre d'outils ou le panneau Calques. Chaque calque de peinture possède son
  propre canevas raster : pinceau, gomme, remplissage, formes et symétrie
  n'affectent que le calque de peinture sélectionné, tandis que l'ordre des
  calques détermine la composition avec les images et le texte. Les calques de
  peinture peuvent être sélectionnés, renommés, réordonnés, dupliqués, masqués,
  verrouillés ou supprimés (le dernier calque de peinture est conservé) ; le
  dessin est bloqué avec un message lorsque le calque de peinture sélectionné
  est masqué ou verrouillé.
- **Images et texte directement sur la coque 3D**
  (`src/components/TransformGizmo.tsx`, `src/components/PainterOverlay.tsx`,
  `src/lib/layer-transform.ts`) : après avoir appuyé sur **Image** (ou **Texte**
  / autocollant), le calque apparaît directement sur la coque et l'outil
  **Déplacer (V)** s'active automatiquement. Sur la surface de la coque 3D :
  faites glisser l'image pour la déplacer, tirez une poignée d'angle pour la
  redimensionner (le rapport d'aspect de l'image reste verrouillé) et tirez la
  poignée supérieure pour la pivoter. Les modifications sont synchronisées
  immédiatement avec le panneau 2D Calques & Zone d'impression, enregistrées dans
  l'historique annuler/rétablir, et le gizmo n'est pas exporté dans le PNG du
  rendu 3D.
- **Curseur du canevas** (`src/lib/tool-cursors.ts`) : le curseur dans la vue 3D
  devient l'icône de l'outil actif (avec le point actif à l'extrémité de travail)
  pour pinceau, aérographe, doigt, flou, gomme, remplir une zone, pipette et
  déplacer ; les outils de forme (ligne, rectangle, ellipse) utilisent un curseur
  **en croix**. S'applique aussi bien via la barre d'outils que via les raccourcis
  clavier V/B/S/U/K/E/F/I/L/R/O. Pendant l'orbite de la caméra (clic droit /
  Maj+glisser), le curseur devient `grabbing` puis revient au relâchement.
- **Aérographe, doigt et flou** (`spray`, `smudge`, `blur`) : l'aérographe disperse
  des points de peinture doux (plus denses avec un grand pinceau), le doigt étire
  la couleur existante le long du tracé et le flou adoucit les pixels sous le
  pinceau. Ils respectent la symétrie, l'opacité, la taille du pinceau et le
  masque de découpe caméra, peignent sur le calque de peinture actif (bloqué avec
  un message s'il est masqué ou verrouillé) et prennent en charge
  annuler/rétablir ainsi qu'Échap pour annuler.
- **Outils de forme** (`line`, `rect`, `ellipse`) : les formes ne sont jamais
  placées automatiquement au centre. L'utilisateur glisse depuis un point de
  départ sur la surface de la coque pour les placer et les dimensionner, avec un
  aperçu en direct et une lecture de taille en **mm** qui suit le curseur.
  Maintenez **Maj** pour verrouiller carré / cercle ou ligne par multiples de
  45°, appuyez sur **Échap** pour annuler. Un clic sans glisser ne crée aucune
  forme et n'ajoute rien à l'historique.
- **Barre latérale gauche** : sélection du modèle de téléphone, matériau de la
  coque, couleur du corps, autocollants et projets.
- **Barre latérale droite** : panneau **Calques**, panneau **Couleur**, puis
  Zone d'impression 2D + contrôles d'affichage.
- **Panneau Couleur** (`src/components/ColorPanel.tsx`) : sélecteur de couleur HSV
  avec carré saturation/luminosité et curseur de teinte déplaçable, entrées HEX
  & RVB, palette rapide, couleurs récentes et **banque de couleurs personnalisées**
  (enregistrée dans `localStorage`) applicable à la couleur du pinceau ou à la
  couleur du corps de la coque.
- **Tablette (768–1279px)** : les panneaux gauche et droit s'ouvrent via des
  boutons de tiroir dans l'en-tête. **Mobile (<768px)** : la barre supérieure
  reste visible (défilement horizontal possible) et les panneaux sont accessibles
  via la navigation inférieure (Coque, Couleur, Calque, Autocollant, Affichage).

## Langues

- Le sélecteur de langue se trouve dans **l'en-tête** sous forme de liste
  déroulante (pas de boutons segmentés).
- Langue par défaut : **English**. Le choix de l'utilisateur est enregistré dans
  `localStorage` (`ccs.locale`) et l'attribut `<html lang>` suit la langue
  active.
- Langues prises en charge (10) : English, Bahasa Indonesia, 中文（简体）, 日本語,
  한국어, Español, Français, Deutsch, Português, Русский.
- Les dictionnaires English/Indonesian se trouvent dans
  `src/lib/i18n/dict-common.ts`, `dict-tools.ts`, `dict-panels.ts`,
  `dict-scene.ts` ; les dictionnaires des autres langues se trouvent dans
  `src/lib/i18n/locales/*.ts` typés en `Record<TranslationKey, string>`, ce qui
  garantit la complétude de toutes les clés à la compilation. La liste des
  langues est configurée dans `src/lib/i18n/languages.ts`.

## Exécution

```bash
npm install
npm run dev
```

Ouvrez [http://localhost:3000](http://localhost:3000).

## Modèle 3D de la coque

La géométrie de la coque est générée de manière procédurale
(`src/lib/outline.ts`, `src/lib/case-spec.ts`, `src/lib/case-geometry.ts`) en
millimètres puis mise à l'échelle dans les unités de la scène
(`1 unit = 35 mm`). La forme de la coque suit les coques de protection réelles :
parois latérales + bords arrondis, plaque arrière avec découpe d'appareil photo,
lèvre avant d'écran, lèvre de protection de l'appareil photo, bosses de boutons,
ouvertures USB-C et haut-parleur sur le côté inférieur, plus un panneau
d'impression au ratio de canevas 5:12 non déformé.

Le module photo, le verre d'écran et le corps du téléphone à l'intérieur de la
coque servent de références de forme et de dimensions (pas seulement une coque
vide). Les dimensions des téléphones se réfèrent aux spécifications publiques
suivantes :

| Modèle dans l'app    | Référence                     | Dimensions (mm)       | Source                                                                                                                  |
| -------------------- | ----------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| iPhone 15 Pro        | Apple iPhone 15 Pro           | 70,6 × 146,61 × 8,25  | Apple Accessory Design Guidelines (plan dimensionnel, cité via Xem Studio)                                              |
| iPhone 15 Pro Max    | Apple iPhone 15 Pro Max       | 76,73 × 159,86 × 8,25 | idem                                                                                                                    |
| iPhone 15            | Apple iPhone 15               | 71,63 × 147,64 × 7,81 | idem                                                                                                                    |
| Galaxy S24 Ultra     | Samsung Galaxy S24 Ultra      | 79,0 × 162,3 × 8,6    | Spécifications officielles Samsung ; rayon des angles ≈ 6 mm ; disposition des caméras mesurée sur les rendus officiels |
| Pixel 8 Pro          | Google Pixel 8 Pro            | 76,5 × 162,6 × 8,8    | Spécifications Google Store ; visière et objectifs mesurés sur les rendus officiels                                     |
| Galaxy Z Fold5       | Samsung Galaxy Z Fold5 (plié) | 67,1 × 154,9 × 13,4   | Spécifications officielles Samsung ; disposition des caméras estimée sur les rendus officiels                           |
| Xiaomi 14            | Xiaomi 14                     | 71,5 × 152,8 × 8,2    | Spécifications officielles Xiaomi ; disposition des caméras estimée sur les rendus officiels                            |
| Xiaomi 14 Ultra      | Xiaomi 14 Ultra               | 75,3 × 161,4 × 9,2    | Spécifications officielles Xiaomi ; disposition des caméras estimée sur les rendus officiels                            |
| Redmi Note 13 Pro 5G | Redmi Note 13 Pro 5G          | 74,24 × 161,15 × 7,98 | Spécifications officielles Xiaomi ; disposition des caméras estimée sur les rendus officiels                            |
| Galaxy S24           | Samsung Galaxy S24            | 70,6 × 147,0 × 7,6    | Spécifications officielles Samsung ; disposition des caméras estimée sur les rendus officiels                           |
| Galaxy A55           | Samsung Galaxy A55            | 77,4 × 161,1 × 8,2    | Spécifications officielles Samsung ; disposition des caméras estimée sur les rendus officiels                           |

Remarque : les positions de caméra non publiées dans les plans dimensionnels
officiels (Pixel 8 Pro, Galaxy Z Fold5, Xiaomi 14, Xiaomi 14 Ultra, Redmi Note 13 Pro 5G, Galaxy S24, Galaxy A55, une partie de la disposition du S24
Ultra) sont des estimations mesurées à partir des rendus officiels, et non des
chiffres officiels du fabricant.

## Scripts

```bash
npm run dev    # serveur de développement
npm run build  # build de production
npm run start  # lancer le résultat du build
npm run lint   # eslint
npm run typecheck # vérification des types (génère d'abord les types de routes Next.js)
```

## Contribuer

Les contributions sont les bienvenues ! Consultez [`CONTRIBUTING.md`](CONTRIBUTING.md) pour l'installation, les conventions de code, les règles de traduction et la liste de vérification des pull requests.

## Licence

Ce projet est distribué sous la [Apache License 2.0](LICENSE). Consultez le
fichier [`LICENSE`](LICENSE) pour le texte complet.

Copyright © 2026 ferdyanhandoko.

### Avertissement

This project is an independent open-source tool and is not affiliated with, endorsed by, or sponsored by Apple Inc. or any other device manufacturers. Device names (e.g., iPhone 15) are used solely to indicate case compatibility.
