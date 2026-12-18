/** Tipe bersama untuk editor casing. */

/** Bahasa antarmuka. */
export type Locale = "id" | "en";

/** Mode tema: terang, gelap, atau mengikuti sistem. */
export type ThemeMode = "light" | "dark" | "system";

/** Tingkat kualitas render viewport. */
export type QualityLevel = "low" | "medium" | "high";

/** Mode simetri lukisan. */
export type SymmetryMode = "none" | "mirror-x";

export type ToolId =
  | "brush"
  | "eraser"
  | "fill"
  | "picker"
  | "line"
  | "rect"
  | "ellipse";

/** Cara alat bentuk (line/rect/ellipse) menggambar. */
export type ShapeMode = "stroke" | "fill";

export type LayerKind = "image" | "text";

export type CaseVariantId = "slim" | "armor" | "gloss" | "leather" | "holo";

export type TextAlign = "left" | "center" | "right";

export type Layer = {
  id: string;
  kind: LayerKind;
  name: string;
  visible: boolean;
  locked: boolean;
  /** 0..1, pusat horizontal relatif terhadap kanvas. */
  x: number;
  /** 0..1, pusat vertikal relatif terhadap kanvas (0 = atas). */
  y: number;
  /** 0..1, lebar relatif terhadap lebar kanvas. */
  width: number;
  /** derajat, searah jarum jam. */
  rotation: number;
  opacity: number;
  flipX: boolean;

  /** Layer gambar. */
  src?: string;
  /** rasio tinggi/lebar asli gambar. */
  aspect?: number;

  /** Layer teks. */
  text?: string;
  /** ukuran font dalam piksel kanvas. */
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: number;
  color?: string;
  align?: TextAlign;
};

export type CaseVariant = {
  id: CaseVariantId;
  name: string;
  tagline: string;
  description: string;
  /** ketebalan bodi (satuan scene). */
  depth: number;
  /** radius chamfer bodi. */
  bodyRadius: number;
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  /** penyesuaian kecerahan warna casing (-1..1). */
  tint: number;
  /** warna aksen tombol samping. */
  accent: string;
  /** tonjolan pelindung sudut. */
  bumpers: boolean;
  /** tekstur roughness prosedural. */
  texture: "leather" | null;
  /** intensitas iridescent (0..1), untuk varian holo. */
  iridescence?: number;
  /** kelas gradien untuk kartu pemilih. */
  cardClass: string;
};

/* ------------------------------ model HP ------------------------------- */

export type LensType = "wide" | "ultrawide" | "tele";

/** Lensa kamera, koordinat relatif terhadap pusat island (panel-local). */
export type LensSpec = {
  x: number;
  y: number;
  /** radius lensa (satuan scene). */
  r: number;
  type: LensType;
};

export type FlashSpec = {
  x: number;
  y: number;
  r: number;
};

export type ButtonSpec = {
  /** posisi vertikal pusat tombol (koordinat lokal bodi). */
  y: number;
  /** panjang tombol. */
  length: number;
  side: "left" | "right";
};

/**
 * Model HP: bodi tetap 2.0 × 4.3 (area cetak semua model identik),
 * yang membedakan adalah layout modul kamera, tombol, dan aksen.
 */
export type PhoneModel = {
  id: string;
  /** Nama model (proper noun, tidak diterjemahkan). */
  name: string;
  /** Kunci i18n untuk tagline model. */
  taglineKey: string;
  /** Kunci i18n untuk deskripsi singkat model. */
  descriptionKey: string;
  /** Footprint modul kamera (panel-local, pusat panel = 0,0; y ke atas). */
  island: {
    x: number;
    y: number;
    width: number;
    height: number;
    radius: number;
    depth: number;
  };
  lenses: LensSpec[];
  flash?: FlashSpec;
  /** Ring nirkabel di punggung (gaya MagSafe). */
  magRing?: boolean;
  buttons: ButtonSpec[];
  /** Path siluet SVG untuk kartu pemilih (viewBox "0 0 40 72"). */
  silhouette: string;
};

/* ------------------------------ pengaturan ----------------------------- */

export type AppSettings = {
  quality: QualityLevel;
  reduceMotion: boolean;
  autoRotate: boolean;
  /** Tampilkan lantai & lingkungan studio di viewport. */
  showEnvironment: boolean;
};
