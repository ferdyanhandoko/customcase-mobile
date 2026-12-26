/** Tipe bersama untuk editor casing. */

/** Bahasa antarmuka. Default English. */
export type Locale = "en" | "id" | "zh" | "ja" | "ko" | "es" | "fr" | "de" | "pt" | "ru";

/** Mode tema: terang, gelap, atau mengikuti sistem. */
export type ThemeMode = "light" | "dark" | "system";

/** Tingkat kualitas render viewport. */
export type QualityLevel = "low" | "medium" | "high";

/** Mode simetri lukisan. */
export type SymmetryMode = "none" | "mirror-x";

export type ToolId =
  | "move"
  | "brush"
  | "spray"
  | "smudge"
  | "blur"
  | "eraser"
  | "fill"
  | "picker"
  | "line"
  | "rect"
  | "ellipse";

/** Cara alat bentuk (line/rect/ellipse) menggambar. */
export type ShapeMode = "stroke" | "fill";

export type LayerKind = "image" | "text" | "paint";

export type CaseVariantId = "slim" | "armor" | "gloss" | "leather" | "holo";

/** Brand groups used by the phone model picker. */
export type PhoneBrandId = "apple" | "samsung" | "google" | "xiaomi" | "redmi";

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
  /** Ketebalan dinding samping casing di luar tepi HP (mm). */
  wall: number;
  /** Ketebalan pelat punggung casing (mm). */
  back: number;
  /** Tinggi bibir depan di atas permukaan layar HP (mm). */
  lip: number;
  /** Overhang bibir depan ke arah dalam layar, diukur dari tepi bodi HP (mm). */
  lipOverhang: number;
  /** Radius pembulatan tepi luar casing (mm). */
  edgeRadius: number;
  /** Tebal bibir pelindung kamera (mm) dan tingginya di atas punggung casing. */
  bezelWidth: number;
  bezelHeight: number;
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  /** penyesuaian kecerahan warna casing (-1..1). */
  tint: number;
  /** warna aksen untuk detail varian. */
  accent: string;
  /** tonjolan pelindung sudut (varian armor). */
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

/**
 * Profil sudut bodi HP dalam milimeter.
 * - `radius`: sudut busur lingkaran.
 * - `profile`: titik-titik kurva sudut (dari sisi ke atas), mis. dari gambar
 *   dimensi resmi Apple.
 */
export type CornerKind =
  { type: "radius"; radius: number } | { type: "profile"; points: [number, number][] };

/** Satu lubang/bukaan kamera di punggung casing (koordinat mm berpusat di HP). */
export type CamCutout = {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
};

/** Lensa kamera (mm, koordinat berpusat; +x ke kanan pada tampak belakang, +y ke atas). */
export type CamLensSpec = {
  x: number;
  y: number;
  /** radius luar dudukan/ring lensa (mm) */
  r: number;
  /** radius kaca optik (mm) */
  glassR: number;
  type: LensType;
  /** tinggi di atas basis modul (mm), default 1.2 */
  height?: number;
};

export type CamSensorSpec = {
  x: number;
  y: number;
  r: number;
  height?: number;
};

export type CameraSpec = {
  kind: "island" | "rings" | "visor";
  /** Bidang kaca/plat modul kamera (island iPhone / visor Pixel / pill Fold). */
  base?: {
    x: number;
    y: number;
    width: number;
    height: number;
    radius: number;
    /** tebal/protrusi basis dari punggung HP (mm) */
    depth: number;
    material: "glass" | "metal" | "body";
  };
  lenses: CamLensSpec[];
  flash?: CamSensorSpec;
  lidar?: CamSensorSpec;
  /** Sensor laser AF / autofocus (S24 Ultra: cincin kecil di kanan atas). */
  laser?: CamSensorSpec;
  /** Sensor suhu (Pixel 8 Pro) — cakram pucat di sisi kanan visor. */
  temp?: CamSensorSpec;
  /** Jendela kaca hitam di atas visor (Pixel). */
  window?: {
    x: number;
    y: number;
    width: number;
    height: number;
    radius: number;
    /** tebal kaca jendela di atas visor (mm) */
    depth: number;
  };
  /** Bukaan di pelat punggung casing + panel cetak (rounded-rect di koordinat berpusat mm). */
  cutouts: CamCutout[];
};

export type ButtonSpec = {
  /** Sisi fisik HP (kiri/kanan saat layar menghadap pengguna). */
  side: "left" | "right";
  /** Jarak pusat tombol dari tepi atas HP (mm). */
  fromTop: number;
  /** Panjang tombol (mm). */
  length: number;
  kind?: "power" | "volume" | "action" | "mute";
};

/** Model HP berdasarkan perangkat nyata (ukuran mm). */
export type PhoneModel = {
  id: string;
  /** Device brand group for filtering/grouping in the model picker. */
  brand: PhoneBrandId;
  name: string;
  taglineKey: string;
  descriptionKey: string;
  /** Referensi dimensi (dicatat di komentar). */
  reference?: string;
  body: {
    width: number;
    height: number;
    depth: number;
    corner: CornerKind;
  };
  camera: CameraSpec;
  buttons: ButtonSpec[];
  /** Bukaan USB-C di dinding bawah (mm). */
  port: { width: number; height: number };
  /** Slot speaker di dinding bawah (x = offset dari tengah, mm). */
  speakers?: { x: number; width: number; height: number }[];
  front: {
    /** inset kaca depan dari tepi bodi (mm) */
    glassInset: number;
    cutout: "island" | "punch" | "none";
    cutoutWidth?: number;
    cutoutHeight?: number;
    cutoutRadius?: number;
    cutoutFromTop?: number;
  };
  /** Warna bodi & rangka HP untuk bagian yang terlihat lewat bukaan. */
  colors: { frame: string; back: string };
  /** Path SVG siluet tampak belakang (viewBox 0 0 40 72). */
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
