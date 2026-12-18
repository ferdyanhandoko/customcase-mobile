import type { CaseVariant, CaseVariantId } from "./types";

export const CASE_VARIANTS: CaseVariant[] = [
  {
    id: "slim",
    name: "Slim Matte",
    tagline: "Ringan & anti sidik jari",
    description:
      "Cangkang tipis dengan lapisan matte lembut. Pilihan paling ringan untuk pemakaian harian.",
    depth: 0.17,
    bodyRadius: 0.17,
    roughness: 0.72,
    metalness: 0.02,
    clearcoat: 0.08,
    clearcoatRoughness: 0.9,
    tint: 0,
    accent: "#3a3a46",
    bumpers: false,
    texture: null,
    cardClass: "from-zinc-700/70 via-zinc-800/40 to-zinc-900/80",
  },
  {
    id: "armor",
    name: "Armor Rugged",
    tagline: "Pelindung sudut ganda",
    description:
      "Bodi tebal dengan bantalan sudut ekstra. Dibuat untuk aktivitas luar ruang dan jatuh tak terduga.",
    depth: 0.34,
    bodyRadius: 0.2,
    roughness: 0.55,
    metalness: 0.08,
    clearcoat: 0.15,
    clearcoatRoughness: 0.7,
    tint: -0.08,
    accent: "#f59e0b",
    bumpers: true,
    texture: null,
    cardClass: "from-amber-600/40 via-stone-800/50 to-stone-950/80",
  },
  {
    id: "gloss",
    name: "Gloss Glass",
    tagline: "Kilau seperti kaca",
    description:
      "Permukaan mengkilap dengan lapisan clearcoat tebal. Warna tampil lebih pekat dan hidup.",
    depth: 0.15,
    bodyRadius: 0.16,
    roughness: 0.12,
    metalness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    tint: 0.05,
    accent: "#22d3ee",
    bumpers: false,
    texture: null,
    cardClass: "from-cyan-500/30 via-sky-800/40 to-slate-950/80",
  },
  {
    id: "leather",
    name: "Leather Wrap",
    tagline: "Tekstur kulit premium",
    description:
      "Permukaan bertekstur kulit dengan cengkeraman ekstra. Terasa hangat dan tidak licin.",
    depth: 0.22,
    bodyRadius: 0.18,
    roughness: 0.95,
    metalness: 0,
    clearcoat: 0.05,
    clearcoatRoughness: 1,
    tint: -0.12,
    accent: "#a16207",
    bumpers: false,
    texture: "leather",
    cardClass: "from-yellow-800/40 via-amber-950/50 to-neutral-950/80",
  },
  {
    id: "holo",
    name: "Holo Sparkle",
    tagline: "Kilau warna spektrum",
    description:
      "Permukaan iridescent yang menggeser warna pelangi mengikuti arah cahaya.",
    depth: 0.16,
    bodyRadius: 0.16,
    roughness: 0.18,
    metalness: 0.06,
    clearcoat: 0.9,
    clearcoatRoughness: 0.15,
    tint: 0.02,
    accent: "#8b5cf6",
    bumpers: false,
    texture: null,
    iridescence: 1,
    cardClass: "from-violet-500/40 via-fuchsia-800/40 to-slate-950/80",
  },
];

export function getVariant(id: CaseVariantId): CaseVariant {
  return CASE_VARIANTS.find((v) => v.id === id) ?? CASE_VARIANTS[0];
}

/** Palet warna bodi yang tersedia di panel Case. */
export const CASE_COLORS: { name: string; value: string }[] = [
  { name: "Midnight", value: "#15151c" },
  { name: "Graphite", value: "#3f3f4a" },
  { name: "Bone", value: "#e7e2d8" },
  { name: "Blush", value: "#f3c4cf" },
  { name: "Sand", value: "#d8c3a5" },
  { name: "Sage", value: "#9fb8a4" },
  { name: "Ocean", value: "#2b4f7a" },
  { name: "Violet", value: "#6d5bd0" },
  { name: "Crimson", value: "#8f2f3f" },
  { name: "Amber", value: "#c88a3c" },
];

/** Palet kuas. */
export const BRUSH_COLORS: string[] = [
  "#ffffff",
  "#111114",
  "#ff4d8d",
  "#ff7a45",
  "#ffd166",
  "#8bd450",
  "#2dd4bf",
  "#38bdf8",
  "#7c5cff",
  "#c084fc",
  "#8b5a2b",
  "#f5e6c8",
];
