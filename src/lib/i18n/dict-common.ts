/**
 * Kamus UI "shell": TopBar, panel pengaturan, bantuan, navigasi mobile.
 * Dimiliki oleh agent shell — agent lain jangan mengedit file ini.
 */
export type NamespaceDict = { id: Record<string, string>; en: Record<string, string> };

export const commonDict: NamespaceDict = {
  id: {
    /* Umum */
    "shell.title": "Custom Case Studio",
    "shell.subtitle": "Studio desain casing 3D",
    "shell.loading": "Menyiapkan studio",
    "shell.common.close": "Tutup",
    "shell.common.confirm": "Konfirmasi",
    "shell.common.cancel": "Batal",

    /* TopBar */
    "shell.undo": "Urungkan (Ctrl+Z)",
    "shell.redo": "Ulangi (Ctrl+Y)",
    "shell.language": "Bahasa",
    "shell.export": "Ekspor",
    "shell.export.design": "PNG Desain",
    "shell.export.render": "PNG Render 3D",
    "shell.export.saved": "PNG berhasil diunduh",
    "shell.export.renderUnavailable": "Render 3D belum siap. Coba sesaat lagi.",
    "shell.menu.open": "Buka panel desain",
    "shell.menu.close": "Tutup panel desain",
    "shell.help.open": "Bantuan",
    "shell.settings.open": "Pengaturan",

    /* Tema (dipakai TopBar & pengaturan) */
    "shell.theme.system": "Sistem",
    "shell.theme.light": "Terang",
    "shell.theme.dark": "Gelap",
    "shell.theme.next.system": "Ikuti tema sistem",
    "shell.theme.next.light": "Ganti ke tema terang",
    "shell.theme.next.dark": "Ganti ke tema gelap",

    /* Panel pengaturan */
    "shell.settings.title": "Pengaturan",
    "shell.settings.section.display": "Tampilan",
    "shell.settings.section.viewport": "Viewport",
    "shell.settings.section.data": "Data",
    "shell.settings.section.about": "Tentang",
    "shell.settings.theme": "Tema",
    "shell.settings.reduceMotion": "Kurangi gerakan",
    "shell.settings.quality": "Kualitas render",
    "shell.settings.quality.low": "Rendah",
    "shell.settings.quality.medium": "Sedang",
    "shell.settings.quality.high": "Tinggi",
    "shell.settings.autoRotate": "Putar otomatis",
    "shell.settings.environment": "Lingkungan studio",
    "shell.settings.clearDesign": "Bersihkan desain",
    "shell.settings.clearDesignConfirm": "Yakin? Klik lagi untuk hapus",
    "shell.settings.clearDone": "Desain berhasil dibersihkan",
    "shell.settings.replayTutorial": "Putar ulang tutorial",
    "shell.settings.reset": "Reset pengaturan",
    "shell.settings.resetDone": "Pengaturan dikembalikan ke bawaan",
    "shell.settings.aboutText":
      "Studio desain casing 3D: lukis langsung di model, tambahkan gambar & teks, atur layer, lalu ekspor hasilnya sebagai PNG.",
    "shell.settings.version": "Versi",

    /* Bantuan */
    "shell.help.title": "Panduan & Pintasan",
    "shell.help.section.gestures": "Gestur",
    "shell.help.section.shortcuts": "Pintasan keyboard",
    "shell.help.gesture.paint": "Satu jari — melukis di permukaan casing",
    "shell.help.gesture.orbit": "Dua jari — memutar kamera & pinch zoom",
    "shell.help.gesture.mouse": "Klik kanan atau Shift+seret — memutar kamera",
    "shell.help.gesture.wheel": "Roda mouse — zoom masuk / keluar",
    "shell.help.desc.move": "Alat pindah & ubah ukuran layer",
    "shell.help.desc.brush": "Alat kuas",
    "shell.help.desc.eraser": "Alat penghapus",
    "shell.help.desc.fill": "Alat isi area",
    "shell.help.desc.picker": "Alat ambil warna",
    "shell.help.desc.line": "Alat garis",
    "shell.help.desc.rect": "Alat persegi",
    "shell.help.desc.ellipse": "Alat elips",
    "shell.help.desc.undo": "Urungkan",
    "shell.help.desc.redo": "Ulangi",
    "shell.help.desc.grid": "Tampilkan / sembunyikan grid",
    "shell.help.desc.zoom": "Zoom masuk / keluar",
    "shell.help.desc.resetView": "Reset posisi kamera",

    /* Navigasi mobile & sheet */
    "shell.nav.label": "Navigasi panel",
    "shell.nav.casing": "Casing",
    "shell.nav.color": "Warna",
    "shell.nav.layers": "Layer",
    "shell.nav.sticker": "Stiker",
    "shell.nav.view": "Lihat",

    /* Judul panel milik shell */
    "shell.panel.printArea": "Area Cetak",
    "shell.panel.view": "Kontrol Tampilan",
    "shell.panel.right.title": "Layer & Warna",
    "shell.panel.right.open": "Buka panel layer & warna",
    "shell.panel.right.close": "Tutup panel layer & warna",

    /* Petunjuk gestur di viewport */
    "shell.hint.touch": "Satu jari: lukis · Dua jari: putar & zoom",
    "shell.hint.mouse": "Seret: putar · Roda: zoom · Klik kanan: orbit",
    "shell.hint.move":
      "Seret gambar di casing untuk memindah · Titik sudut: ubah ukuran · Titik atas: putar",
    "shell.hint.shape":
      "Seret di casing untuk meletakkan & mengatur ukuran bentuk · Tahan Shift untuk persegi / lingkaran / 45° · Esc untuk batal",
  },
  en: {
    /* Common */
    "shell.title": "Custom Case Studio",
    "shell.subtitle": "3D case design studio",
    "shell.loading": "Preparing the studio",
    "shell.common.close": "Close",
    "shell.common.confirm": "Confirm",
    "shell.common.cancel": "Cancel",

    /* TopBar */
    "shell.undo": "Undo (Ctrl+Z)",
    "shell.redo": "Redo (Ctrl+Y)",
    "shell.language": "Language",
    "shell.export": "Export",
    "shell.export.design": "Design PNG",
    "shell.export.render": "3D Render PNG",
    "shell.export.saved": "PNG downloaded successfully",
    "shell.export.renderUnavailable": "3D render not ready yet. Try again shortly.",
    "shell.menu.open": "Open design panels",
    "shell.menu.close": "Close design panels",
    "shell.help.open": "Help",
    "shell.settings.open": "Settings",

    /* Theme (shared by TopBar & settings) */
    "shell.theme.system": "System",
    "shell.theme.light": "Light",
    "shell.theme.dark": "Dark",
    "shell.theme.next.system": "Follow system theme",
    "shell.theme.next.light": "Switch to light theme",
    "shell.theme.next.dark": "Switch to dark theme",

    /* Settings panel */
    "shell.settings.title": "Settings",
    "shell.settings.section.display": "Appearance",
    "shell.settings.section.viewport": "Viewport",
    "shell.settings.section.data": "Data",
    "shell.settings.section.about": "About",
    "shell.settings.theme": "Theme",
    "shell.settings.reduceMotion": "Reduce motion",
    "shell.settings.quality": "Render quality",
    "shell.settings.quality.low": "Low",
    "shell.settings.quality.medium": "Medium",
    "shell.settings.quality.high": "High",
    "shell.settings.autoRotate": "Auto rotate",
    "shell.settings.environment": "Studio environment",
    "shell.settings.clearDesign": "Clear design",
    "shell.settings.clearDesignConfirm": "Sure? Click again to erase",
    "shell.settings.clearDone": "Design cleared successfully",
    "shell.settings.replayTutorial": "Replay tutorial",
    "shell.settings.reset": "Reset settings",
    "shell.settings.resetDone": "Settings restored to defaults",
    "shell.settings.aboutText":
      "3D case design studio: paint directly on the model, add images & text, manage layers, then export your work as a PNG.",
    "shell.settings.version": "Version",

    /* Help */
    "shell.help.title": "Guide & Shortcuts",
    "shell.help.section.gestures": "Gestures",
    "shell.help.section.shortcuts": "Keyboard shortcuts",
    "shell.help.gesture.paint": "One finger — paint on the case surface",
    "shell.help.gesture.orbit": "Two fingers — orbit the camera & pinch to zoom",
    "shell.help.gesture.mouse": "Right-click or Shift+drag — orbit the camera",
    "shell.help.gesture.wheel": "Mouse wheel — zoom in / out",
    "shell.help.desc.move": "Move / resize layer tool",
    "shell.help.desc.brush": "Brush tool",
    "shell.help.desc.eraser": "Eraser tool",
    "shell.help.desc.fill": "Fill tool",
    "shell.help.desc.picker": "Color picker tool",
    "shell.help.desc.line": "Line tool",
    "shell.help.desc.rect": "Rectangle tool",
    "shell.help.desc.ellipse": "Ellipse tool",
    "shell.help.desc.undo": "Undo",
    "shell.help.desc.redo": "Redo",
    "shell.help.desc.grid": "Show / hide grid",
    "shell.help.desc.zoom": "Zoom in / out",
    "shell.help.desc.resetView": "Reset camera position",

    /* Mobile navigation & sheets */
    "shell.nav.label": "Panel navigation",
    "shell.nav.casing": "Case",
    "shell.nav.color": "Color",
    "shell.nav.layers": "Layers",
    "shell.nav.sticker": "Stickers",
    "shell.nav.view": "View",

    /* Panel titles owned by the shell */
    "shell.panel.printArea": "Print Area",
    "shell.panel.view": "View Controls",
    "shell.panel.right.title": "Layers & Color",
    "shell.panel.right.open": "Open layers & color panel",
    "shell.panel.right.close": "Close layers & color panel",

    /* Viewport gesture hints */
    "shell.hint.touch": "One finger: paint · Two fingers: orbit & zoom",
    "shell.hint.mouse": "Drag: orbit · Wheel: zoom · Right-click: orbit",
    "shell.hint.move": "Drag image on the case to move · Corner dots: resize · Top dot: rotate",
    "shell.hint.shape":
      "Drag on the case to place & size the shape · Hold Shift for square / circle / 45° · Esc to cancel",
  },
};
