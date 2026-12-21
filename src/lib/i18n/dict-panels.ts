/**
 * Kamus UI "panels": LayerPanel, StickerPanel, PrintAreaEditor.
 * Dimiliki oleh agent panels — agent lain jangan mengedit file ini.
 */
export type NamespaceDict = { id: Record<string, string>; en: Record<string, string> };

export const panelsDict: NamespaceDict = {
  id: {
    /* LayerPanel */
    "panels.layers.title": "Layer",
    "panels.layers.paint": "Coretan",
    "panels.layers.empty": "Belum ada gambar atau teks.",
    "panels.layers.emptyHint":
      "Tambahkan lewat tombol Gambar/Teks di toolbar atas atau panel Stiker.",
    "panels.layers.rename": "Ganti nama layer",
    "panels.layers.lock": "Kunci layer",
    "panels.layers.unlock": "Buka kunci layer",
    "panels.layers.moveUp": "Naikkan layer",
    "panels.layers.moveDown": "Turunkan layer",
    "panels.layers.duplicate": "Duplikat layer",
    "panels.layers.duplicateSuffix": "salinan",
    "panels.layers.delete": "Hapus layer",
    "panels.layers.show": "Tampilkan layer",
    "panels.layers.hide": "Sembunyikan layer",
    "panels.layers.center": "Pusatkan layer terpilih",
    "panels.layers.drag": "Seret untuk mengubah urutan",

    /* Layer properties */
    "panels.properties.title": "Properti layer",
    "panels.properties.text": "Teks",
    "panels.properties.font": "Font",
    "panels.properties.fontSystem": "Sistem",
    "panels.properties.fontWeight": "Ketebalan",
    "panels.properties.fontSize": "Ukuran font",
    "panels.properties.color": "Warna",
    "panels.properties.align": "Perataan",
    "panels.properties.alignLeft": "Rata kiri",
    "panels.properties.alignCenter": "Rata tengah",
    "panels.properties.alignRight": "Rata kanan",
    "panels.properties.opacity": "Opasitas",
    "panels.properties.flipX": "Balik horizontal",

    /* StickerPanel */
    "panels.stickers.title": "Stiker",
    "panels.stickers.desc": "Ketuk stiker untuk menambahkannya ke desain.",
    "panels.stickers.added": "Stiker ditambahkan ke desain",
    "panels.stickers.fail": "Stiker gagal dimuat, coba lagi",
    "panels.stickers.star": "Bintang",
    "panels.stickers.heart": "Hati",
    "panels.stickers.bolt": "Petir",
    "panels.stickers.sparkle": "Kilau",
    "panels.stickers.flower": "Bunga",
    "panels.stickers.crown": "Mahkota",
    "panels.stickers.rocket": "Roket",
    "panels.stickers.note": "Not musik",
    "panels.stickers.bubble": "Balon kata",
    "panels.stickers.rainbow": "Pelangi",
    "panels.stickers.flame": "Api",
    "panels.stickers.gem": "Permata",

    /* PrintAreaEditor */
    "panels.print.title": "Area Cetak",
    "panels.print.hint":
      "Geser untuk memindah · Tarik sudut untuk mengubah ukuran · Tarik titik atas untuk memutar",
    "panels.print.select": "Pilih layer",
    "panels.print.move": "Geser untuk memindah",
    "panels.print.scale": "Tarik untuk mengubah ukuran",
    "panels.print.rotate": "Tarik untuk memutar",
    /* Label tombol panduan: guidesOn tampil saat panduan sedang aktif. */
    "panels.print.guidesOn": "Sembunyikan panduan cetak",
    "panels.print.guidesOff": "Tampilkan panduan cetak",
  },
  en: {
    /* LayerPanel */
    "panels.layers.title": "Layers",
    "panels.layers.paint": "Painting",
    "panels.layers.empty": "No images or text yet.",
    "panels.layers.emptyHint":
      "Add them from the Image/Text buttons on the top toolbar or the Stickers panel.",
    "panels.layers.rename": "Rename layer",
    "panels.layers.lock": "Lock layer",
    "panels.layers.unlock": "Unlock layer",
    "panels.layers.moveUp": "Move layer up",
    "panels.layers.moveDown": "Move layer down",
    "panels.layers.duplicate": "Duplicate layer",
    "panels.layers.duplicateSuffix": "copy",
    "panels.layers.delete": "Delete layer",
    "panels.layers.show": "Show layer",
    "panels.layers.hide": "Hide layer",
    "panels.layers.center": "Center selected layer",
    "panels.layers.drag": "Drag to reorder",

    /* Layer properties */
    "panels.properties.title": "Layer properties",
    "panels.properties.text": "Text",
    "panels.properties.font": "Font",
    "panels.properties.fontSystem": "System",
    "panels.properties.fontWeight": "Weight",
    "panels.properties.fontSize": "Font size",
    "panels.properties.color": "Color",
    "panels.properties.align": "Alignment",
    "panels.properties.alignLeft": "Align left",
    "panels.properties.alignCenter": "Align center",
    "panels.properties.alignRight": "Align right",
    "panels.properties.opacity": "Opacity",
    "panels.properties.flipX": "Flip horizontal",

    /* StickerPanel */
    "panels.stickers.title": "Stickers",
    "panels.stickers.desc": "Tap a sticker to add it to your design.",
    "panels.stickers.added": "Sticker added to your design",
    "panels.stickers.fail": "Sticker failed to load, try again",
    "panels.stickers.star": "Star",
    "panels.stickers.heart": "Heart",
    "panels.stickers.bolt": "Lightning bolt",
    "panels.stickers.sparkle": "Sparkle",
    "panels.stickers.flower": "Flower",
    "panels.stickers.crown": "Crown",
    "panels.stickers.rocket": "Rocket",
    "panels.stickers.note": "Music note",
    "panels.stickers.bubble": "Speech bubble",
    "panels.stickers.rainbow": "Rainbow",
    "panels.stickers.flame": "Flame",
    "panels.stickers.gem": "Gem",

    /* PrintAreaEditor */
    "panels.print.title": "Print Area",
    "panels.print.hint": "Drag to move · Pull a corner to resize · Pull the top dot to rotate",
    "panels.print.select": "Select layer",
    "panels.print.move": "Drag to move",
    "panels.print.scale": "Drag to resize",
    "panels.print.rotate": "Drag to rotate",
    /* Guide button label: guidesOn is shown while guides are visible. */
    "panels.print.guidesOn": "Hide print guides",
    "panels.print.guidesOff": "Show print guides",
  },
};
