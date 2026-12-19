/**
 * Kamus UI "tutorial": contextual onboarding overlay dan tips.
 */
export type NamespaceDict = { id: Record<string, string>; en: Record<string, string> };

export const tutorialDict: NamespaceDict = {
  id: {
    "tutorial.label": "Tips singkat",
    "tutorial.close": "Tutup tutorial",
    "tutorial.gotIt": "Mengerti",
    "tutorial.workspace.title": "Selamat datang di workspace",
    "tutorial.workspace.body":
      "Ini workspace 3D. Lukis langsung di casing, putar kamera dengan klik kanan / Shift+seret, dan zoom dengan roda mouse. Pilih alat di toolbar atas.",
    "tutorial.brush.title": "Alat kuas",
    "tutorial.brush.body":
      "Pilih warna di panel Warna, lalu lukis di casing. Atur Ukuran dan Opasitas di toolbar; aktifkan simetri untuk mencerminkan goresan.",
    "tutorial.eraser.title": "Alat penghapus",
    "tutorial.eraser.body":
      "Seret di casing untuk menghapus cat. Atur Ukuran untuk area hapus; gunakan Urungkan (Ctrl+Z) jika terlalu banyak.",
    "tutorial.fill.title": "Alat isi area",
    "tutorial.fill.body":
      "Klik area bercat di casing untuk mengisinya dengan warna aktif. Lubang kamera tetap terlindungi.",
    "tutorial.picker.title": "Tetes warna",
    "tutorial.picker.body":
      "Klik di mana saja pada karya casing untuk mengambil warnanya sebagai warna kuas aktif.",
    "tutorial.shape.title": "Alat bentuk",
    "tutorial.shape.body":
      "Seret di casing untuk meletakkan bentuk dan mengatur ukurannya; label mm mengikuti kursor. Tahan Shift untuk mengunci persegi, lingkaran, atau garis 45°, dan tekan Esc untuk membatalkan.",
    "tutorial.transform.title": "Pindah, ubah ukuran & putar",
    "tutorial.transform.body":
      "Seret gambar atau teks terpilih di casing untuk memindahkannya. Tarik titik sudut untuk mengubah ukuran dan titik atas untuk memutar; kelola visibilitas, urutan, dan kunci di panel Layer.",
    "tutorial.export.title": "Ekspor desain",
    "tutorial.export.body":
      "Pilih PNG Desain untuk mengunduh karya datar, atau PNG Render 3D untuk menangkap tampilan kamera saat ini tanpa panduan editor.",
  },
  en: {
    "tutorial.label": "Quick tip",
    "tutorial.close": "Close tutorial",
    "tutorial.gotIt": "Got it",
    "tutorial.workspace.title": "Welcome to your workspace",
    "tutorial.workspace.body":
      "This is the 3D workspace. Paint directly on the case, orbit with right-click / Shift+drag, and zoom with the wheel. Pick tools from the toolbar above.",
    "tutorial.brush.title": "Brush tool",
    "tutorial.brush.body":
      "Pick a color in the Color panel, then paint on the case. Adjust Size and Opacity in the toolbar; enable symmetry to mirror strokes.",
    "tutorial.eraser.title": "Eraser tool",
    "tutorial.eraser.body":
      "Drag on the case to erase paint. Adjust Size to control the erased area; use Undo (Ctrl+Z) if you erase too much.",
    "tutorial.fill.title": "Fill tool",
    "tutorial.fill.body":
      "Click a painted area on the case to flood-fill it with the active color. Camera cutouts stay protected.",
    "tutorial.picker.title": "Color picker",
    "tutorial.picker.body":
      "Click anywhere on the case artwork to sample its color as the active brush color.",
    "tutorial.shape.title": "Shape tools",
    "tutorial.shape.body":
      "Drag on the case to place the shape and set its size; the mm readout follows your cursor. Hold Shift to lock a square, circle, or 45° line, and press Esc to cancel.",
    "tutorial.transform.title": "Move, resize & rotate",
    "tutorial.transform.body":
      "Drag a selected image or text on the case to move it. Drag corner dots to resize and the top dot to rotate; manage visibility, order, and lock in the Layers panel.",
    "tutorial.export.title": "Export your design",
    "tutorial.export.body":
      "Choose Design PNG to download the flat artwork, or 3D Render PNG to capture the current camera view without editor guides.",
  },
};
