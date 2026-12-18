/**
 * Kamus UI "scene": VariantPicker, pemilih model HP, ViewControls, nama varian.
 * Dimiliki oleh agent scene3d — agent lain jangan mengedit file ini.
 */
export type NamespaceDict = { id: Record<string, string>; en: Record<string, string> };

export const sceneDict: NamespaceDict = {
  id: {
    "scene.case": "Casing",
    "scene.case.model": "Model HP",
    "scene.case.material": "Bahan Casing",
    "scene.bodyColor": "Warna Bodi",
    "scene.custom": "Warna kustom",

    /* Model HP */
    "scene.model.aero-15.tagline": "Klasik serbaguna",
    "scene.model.aero-15.description":
      "Modul kamera persegi di kiri atas dengan tiga lensa dan flash di sampingnya.",
    "scene.model.aero-mini.tagline": "Ringkas & lincah",
    "scene.model.aero-mini.description":
      "Bodi mungil dengan satu lensa besar di kanan atas, cocok untuk gaya minimalis.",
    "scene.model.nova-pro.tagline": "Flagship empat lensa",
    "scene.model.nova-pro.description":
      "Empat lensa simetris dengan flash di tengah, plus ring magnetis di punggung.",
    "scene.model.pulse-ultra.tagline": "Garis kamera horizon",
    "scene.model.pulse-ultra.description":
      "Tiga lensa sejajar dalam modul melebar dengan flash di bawahnya.",
    "scene.model.orbit-fold.tagline": "Gaya lipat masa depan",
    "scene.model.orbit-fold.description":
      "Dua lensa besar di kiri atas dan ring magnetis untuk aksesori magnetik.",

    /* Bahan casing */
    "scene.variant.slim.name": "Slim Matte",
    "scene.variant.slim.tagline": "Ringan & anti sidik jari",
    "scene.variant.slim.description":
      "Cangkang tipis dengan lapisan matte lembut. Pilihan paling ringan untuk pemakaian harian.",
    "scene.variant.armor.name": "Armor Rugged",
    "scene.variant.armor.tagline": "Pelindung sudut ganda",
    "scene.variant.armor.description":
      "Bodi tebal dengan bantalan sudut ekstra. Dibuat untuk aktivitas luar ruang dan jatuh tak terduga.",
    "scene.variant.gloss.name": "Gloss Glass",
    "scene.variant.gloss.tagline": "Kilau seperti kaca",
    "scene.variant.gloss.description":
      "Permukaan mengkilap dengan lapisan clearcoat tebal. Warna tampil lebih pekat dan hidup.",
    "scene.variant.leather.name": "Leather Wrap",
    "scene.variant.leather.tagline": "Tekstur kulit premium",
    "scene.variant.leather.description":
      "Permukaan bertekstur kulit dengan cengkeraman ekstra. Terasa hangat dan tidak licin.",
    "scene.variant.holo.name": "Holo Sparkle",
    "scene.variant.holo.tagline": "Kilau warna spektrum",
    "scene.variant.holo.description":
      "Permukaan iridescent yang menggeser warna pelangi mengikuti arah cahaya.",

    /* Kontrol tampilan */
    "scene.controls.zoom": "Zoom",
    "scene.controls.zoomIn": "Perbesar",
    "scene.controls.zoomOut": "Perkecil",
    "scene.controls.reset": "Atur Ulang Tampilan",
    "scene.controls.autorotate": "Putar Otomatis",
    "scene.controls.lock": "Kunci Rotasi",
    "scene.controls.grid": "Grid Lantai",
  },

  en: {
    "scene.case": "Case",
    "scene.case.model": "Phone Model",
    "scene.case.material": "Case Material",
    "scene.bodyColor": "Body Color",
    "scene.custom": "Custom color",

    /* Phone models */
    "scene.model.aero-15.tagline": "The classic all-rounder",
    "scene.model.aero-15.description":
      "A squared camera island on the top-left with three lenses and a side flash.",
    "scene.model.aero-mini.tagline": "Compact & nimble",
    "scene.model.aero-mini.description":
      "A tiny body with one big lens on the top-right, great for minimalist designs.",
    "scene.model.nova-pro.tagline": "The four-lens flagship",
    "scene.model.nova-pro.description":
      "Four symmetric lenses with a center flash, plus a magnetic ring on the back.",
    "scene.model.pulse-ultra.tagline": "The horizon camera bar",
    "scene.model.pulse-ultra.description":
      "Three lenses in a row inside a wide module with a flash underneath.",
    "scene.model.orbit-fold.tagline": "The foldable future",
    "scene.model.orbit-fold.description":
      "Two big lenses on the top-left and a magnetic ring for magnetic accessories.",

    /* Case variants */
    "scene.variant.slim.name": "Slim Matte",
    "scene.variant.slim.tagline": "Lightweight & fingerprint-free",
    "scene.variant.slim.description":
      "A thin shell with a soft matte finish. The lightest choice for everyday use.",
    "scene.variant.armor.name": "Armor Rugged",
    "scene.variant.armor.tagline": "Double corner protection",
    "scene.variant.armor.description":
      "A thick body with extra corner padding. Built for outdoor adventures and unexpected drops.",
    "scene.variant.gloss.name": "Gloss Glass",
    "scene.variant.gloss.tagline": "Glass-like shine",
    "scene.variant.gloss.description":
      "A glossy surface with a thick clearcoat. Colors look deeper and more alive.",
    "scene.variant.leather.name": "Leather Wrap",
    "scene.variant.leather.tagline": "Premium leather texture",
    "scene.variant.leather.description":
      "A leather-grained surface with extra grip. Feels warm and never slippery.",
    "scene.variant.holo.name": "Holo Sparkle",
    "scene.variant.holo.tagline": "Spectrum shimmer",
    "scene.variant.holo.description":
      "An iridescent surface that shifts rainbow colors as the light moves.",

    /* View controls */
    "scene.controls.zoom": "Zoom",
    "scene.controls.zoomIn": "Zoom in",
    "scene.controls.zoomOut": "Zoom out",
    "scene.controls.reset": "Reset View",
    "scene.controls.autorotate": "Auto Rotate",
    "scene.controls.lock": "Lock Rotation",
    "scene.controls.grid": "Floor Grid",
  },
};
