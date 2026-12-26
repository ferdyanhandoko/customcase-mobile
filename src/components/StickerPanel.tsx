"use client";

import { useState } from "react";
import { useEditor } from "@/lib/editor-context";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { Panel } from "./ui";

/* ------------------------------ definisi stiker ---------------------------- */

/**
 * Kepala SVG bersama: monokrom via fill="currentColor" sehingga pratinjau
 * mengikuti warna teks tombol (aksen saat hover). xmlns wajib agar markup
 * bisa dimuat sebagai <img> saat dikonversi ke PNG.
 */
const SVG_HEAD =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">';

/** Warna stiker saat dirender ke PNG (aksen merek, terbaca di tema gelap & terang). */
const STICKER_COLOR = "#c026d3";

/** Rasterized edge length (px); large enough to stay sharp in print exports. */
const STICKER_SIZE = 1024;

type Sticker = {
  /** Penanda stabil, dipakai untuk state "sedang menambah". */
  id: string;
  /** Kunci terjemahan nama stiker (juga dipakai sebagai nama layer). */
  nameKey: string;
  /** Markup SVG utuh. */
  svg: string;
};

/**
 * 12 stiker grafik — SVG path buatan sendiri (bukan emoji/karakter).
 * Satu sumber kebenaran: markup yang sama dipakai untuk pratinjau di UI
 * (via dangerouslySetInnerHTML) dan untuk konversi PNG.
 */
const STICKERS: Sticker[] = [
  {
    id: "star",
    nameKey: "panels.stickers.star",
    svg: `${SVG_HEAD}<path d="M12 2.5L14.35 8.76 21.03 9.06 15.8 13.24 17.58 19.69 12 16 6.42 19.69 8.2 13.24 2.97 9.06 9.65 8.76Z"/></svg>`,
  },
  {
    id: "heart",
    nameKey: "panels.stickers.heart",
    svg: `${SVG_HEAD}<path d="M12 20.5C7.5 16.8 3.5 13.5 3.5 9.6 3.5 6.9 5.6 4.8 8.2 4.8c1.5 0 2.9.7 3.8 1.9.9-1.2 2.3-1.9 3.8-1.9 2.6 0 4.7 2.1 4.7 4.8 0 3.9-4 7.2-8.5 10.9z"/></svg>`,
  },
  {
    id: "bolt",
    nameKey: "panels.stickers.bolt",
    svg: `${SVG_HEAD}<path d="M13 2 6.5 13h4.6l-1 9L17.5 11h-4.6L13 2z"/></svg>`,
  },
  {
    id: "sparkle",
    nameKey: "panels.stickers.sparkle",
    svg: `${SVG_HEAD}<path d="M12 2.5C13 9 15 11 21.5 12 15 13 13 15 12 21.5 11 15 9 13 2.5 12 9 11 11 9 12 2.5Z"/></svg>`,
  },
  {
    id: "flower",
    nameKey: "panels.stickers.flower",
    svg: `${SVG_HEAD}<ellipse cx="12" cy="6.2" rx="2.7" ry="3.8"/><ellipse cx="12" cy="6.2" rx="2.7" ry="3.8" transform="rotate(72 12 12)"/><ellipse cx="12" cy="6.2" rx="2.7" ry="3.8" transform="rotate(144 12 12)"/><ellipse cx="12" cy="6.2" rx="2.7" ry="3.8" transform="rotate(216 12 12)"/><ellipse cx="12" cy="6.2" rx="2.7" ry="3.8" transform="rotate(288 12 12)"/><circle cx="12" cy="12" r="2.7"/></svg>`,
  },
  {
    id: "crown",
    nameKey: "panels.stickers.crown",
    svg: `${SVG_HEAD}<path d="M3.6 16.2 2.4 7.6l5.1 3.6L12 4.9l4.5 6.3 5.1-3.6-1.2 8.6z"/><path d="M4.2 18h15.6v2.4H4.2z"/></svg>`,
  },
  {
    id: "rocket",
    nameKey: "panels.stickers.rocket",
    svg: `${SVG_HEAD}<path fill-rule="evenodd" d="M12 2.2c2.9 2 4.5 5.2 4.5 8.6 0 2-.5 4-1.4 5.8H8.9c-.9-1.8-1.4-3.8-1.4-5.8 0-3.4 1.6-6.6 4.5-8.6zm0 5.4a1.9 1.9 0 100 3.8 1.9 1.9 0 000-3.8z"/><path d="M7.5 12.2 4 16.6l3.5-.9z"/><path d="M16.5 12.2 20 16.6l-3.5-.9z"/><path d="M12 17.6c.9 1.6.9 3.2 0 4.8-.9-1.6-.9-3.2 0-4.8z"/></svg>`,
  },
  {
    id: "note",
    nameKey: "panels.stickers.note",
    svg: `${SVG_HEAD}<circle cx="7.4" cy="17.6" r="3"/><rect x="9.2" y="4.8" width="1.7" height="12.8"/><path d="M10.9 4.8c3 .6 5 2.5 5 5.7-.9-1.7-2.6-2.7-5-3z"/></svg>`,
  },
  {
    id: "bubble",
    nameKey: "panels.stickers.bubble",
    svg: `${SVG_HEAD}<path d="M5 3.6h14A2.4 2.4 0 0121.4 6v8a2.4 2.4 0 01-2.4 2.4h-7.1L7.1 20l.3-3.6H5A2.4 2.4 0 012.6 14V6A2.4 2.4 0 015 3.6z"/></svg>`,
  },
  {
    id: "rainbow",
    nameKey: "panels.stickers.rainbow",
    svg: `${SVG_HEAD}<path d="M3.2 18a8.8 8.8 0 0117.6 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M6.2 18a5.8 5.8 0 0111.6 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M9.2 18a2.8 2.8 0 015.6 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  },
  {
    id: "flame",
    nameKey: "panels.stickers.flame",
    svg: `${SVG_HEAD}<path d="M12 2.4c.3 2.6-.6 4.5-2.1 6.2C8.5 10.1 7.2 11.6 7.2 14a4.8 4.8 0 004.8 4.9c2.7 0 4.8-2.2 4.8-4.9 0-1.2-.3-2.3-.9-3.3-.5.8-1.1 1.4-1.9 1.8.5-2.3-.3-5.4-2-9.1z"/></svg>`,
  },
  {
    id: "gem",
    nameKey: "panels.stickers.gem",
    svg: `${SVG_HEAD}<path fill-rule="evenodd" d="M6.4 3.5h11.2l3.9 5.6L12 20.9 2.5 9.1l3.9-5.6zM8.9 9.1 12 20.9 15.1 9.1H8.9z"/></svg>`,
  },
];

/* --------------------------- konversi ke PNG data URL ---------------------- */

/**
 * Cache konversi per markup stiker (Promise di-cache agar klik beruntun
 * pada stiker yang sama berbagi satu hasil).
 */
const dataUrlCache = new Map<string, Promise<string>>();

/**
 * Render markup SVG stiker ke PNG data URL berukuran persegi.
 *
 * Alur: data URL SVG (charset utf-8 + encodeURIComponent, tidak men-taint
 * canvas) -> Image -> canvas -> toDataURL("image/png").
 */
function stickerToDataUrl(svgMarkup: string, size = STICKER_SIZE): Promise<string> {
  const cached = dataUrlCache.get(svgMarkup);
  if (cached) return cached;

  const promise = new Promise<string>((resolve, reject) => {
    // Tetapkan ukuran eksplisit & ganti currentColor dengan warna aksen
    // (di dalam <img>, currentColor tidak bisa mewarisi warna dokumen).
    const svg = svgMarkup
      .replace("<svg ", `<svg width="${size}" height="${size}" `)
      .replaceAll("currentColor", STICKER_COLOR);

    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas 2D tidak tersedia");
        ctx.drawImage(image, 0, 0, size, size);
        resolve(canvas.toDataURL("image/png"));
      } catch (error) {
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    };
    image.onerror = () => reject(new Error("SVG stiker gagal dimuat"));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });

  dataUrlCache.set(svgMarkup, promise);
  return promise;
}

/* --------------------------------- panel ----------------------------------- */

/**
 * Panel stiker: grid 4 kolom berisi 12 stiker grafik. Klik menambahkan
 * stiker sebagai layer gambar baru (PNG persegi) lalu menampilkan toast.
 */
export function StickerPanel() {
  const { t } = useI18n();
  const { addImageLayer } = useEditor();
  const { showToast } = useToast();
  /** Id stiker yang sedang dikonversi; mencegah klik ganda menambah dua layer. */
  const [addingId, setAddingId] = useState<string | null>(null);

  async function handlePick(sticker: Sticker) {
    if (addingId) return;
    setAddingId(sticker.id);
    try {
      const dataUrl = await stickerToDataUrl(sticker.svg);
      addImageLayer(dataUrl, 1, t(sticker.nameKey));
      showToast(t("panels.stickers.added"), "success");
    } catch {
      showToast(t("panels.stickers.fail"), "error");
    } finally {
      setAddingId(null);
    }
  }

  return (
    <Panel title={t("panels.stickers.title")} className="space-y-3">
      <p className="text-[11px] leading-relaxed text-ink-soft">{t("panels.stickers.desc")}</p>
      <div className="grid grid-cols-4 gap-2">
        {STICKERS.map((sticker) => (
          <button
            key={sticker.id}
            type="button"
            onClick={() => handlePick(sticker)}
            disabled={addingId !== null}
            aria-label={t(sticker.nameKey)}
            title={t(sticker.nameKey)}
            className="group flex aspect-square items-center justify-center rounded-xl border border-line bg-surface p-2.5 transition hover:border-line-strong hover:bg-accent-soft disabled:opacity-50 [&_svg]:h-full [&_svg]:w-full"
          >
            {/* Markup SVG statis buatan sendiri, bukan input pengguna. */}
            <span
              aria-hidden="true"
              className="flex h-full w-full items-center justify-center text-ink-soft transition group-hover:text-accent"
              dangerouslySetInnerHTML={{ __html: sticker.svg }}
            />
          </button>
        ))}
      </div>
    </Panel>
  );
}
