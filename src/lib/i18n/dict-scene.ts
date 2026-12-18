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

    /* Model HP (referensi perangkat nyata) */
    "scene.model.iphone-15-pro.tagline": "Titanium 6,1 inci",
    "scene.model.iphone-15-pro.description":
      "Referensi iPhone 15 Pro (146,6 × 70,6 × 8,25 mm): modul kamera persegi di kiri atas dengan tiga lensa, flash, dan LiDAR.",
    "scene.model.iphone-15-pro-max.tagline": "Titanium 6,7 inci",
    "scene.model.iphone-15-pro-max.description":
      "Referensi iPhone 15 Pro Max (159,9 × 76,7 × 8,25 mm): bodi besar dengan tata letak kamera Pro yang sama.",
    "scene.model.iphone-15.tagline": "Dual-kamera diagonal",
    "scene.model.iphone-15.description":
      "Referensi iPhone 15 (147,6 × 71,6 × 7,81 mm): dua lensa diagonal dalam modul persegi dengan flash di kanan atas.",
    "scene.model.galaxy-s24-ultra.tagline": "Empat cincin kamera",
    "scene.model.galaxy-s24-ultra.description":
      "Referensi Galaxy S24 Ultra (162,3 × 79 × 8,6 mm): sudut tegas dan empat cincin lensa terpisah tanpa pulau kamera.",
    "scene.model.pixel-8-pro.tagline": "Visor kamera horizontal",
    "scene.model.pixel-8-pro.description":
      "Referensi Pixel 8 Pro (162,6 × 76,5 × 8,8 mm): bilah kamera horizontal selebar punggung dengan jendela lensa memanjang.",
    "scene.model.galaxy-z-fold5.tagline": "Lipatan ringkas",
    "scene.model.galaxy-z-fold5.description":
      "Referensi Galaxy Z Fold5 terlipat (154,9 × 67,1 × 13,4 mm): bodi tebal dengan modul kamera pil vertikal di kiri atas.",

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

    /* Phone models (real device references) */
    "scene.model.iphone-15-pro.tagline": "6.1-inch titanium",
    "scene.model.iphone-15-pro.description":
      "Based on iPhone 15 Pro (146.6 × 70.6 × 8.25 mm): squared camera island on the top-left with three lenses, flash and LiDAR.",
    "scene.model.iphone-15-pro-max.tagline": "6.7-inch titanium",
    "scene.model.iphone-15-pro-max.description":
      "Based on iPhone 15 Pro Max (159.9 × 76.7 × 8.25 mm): larger body with the same Pro camera layout.",
    "scene.model.iphone-15.tagline": "Diagonal dual camera",
    "scene.model.iphone-15.description":
      "Based on iPhone 15 (147.6 × 71.6 × 7.81 mm): two diagonal lenses in a square bump with the flash at the top right.",
    "scene.model.galaxy-s24-ultra.tagline": "Four separate camera rings",
    "scene.model.galaxy-s24-ultra.description":
      "Based on Galaxy S24 Ultra (162.3 × 79 × 8.6 mm): sharp corners and four individual lens rings with no camera island.",
    "scene.model.pixel-8-pro.tagline": "Horizontal camera visor",
    "scene.model.pixel-8-pro.description":
      "Based on Pixel 8 Pro (162.6 × 76.5 × 8.8 mm): a full-width camera bar with an elongated lens window.",
    "scene.model.galaxy-z-fold5.tagline": "Compact foldable",
    "scene.model.galaxy-z-fold5.description":
      "Based on Galaxy Z Fold5 folded (154.9 × 67.1 × 13.4 mm): a thick body with a vertical pill camera module at the top left.",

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
