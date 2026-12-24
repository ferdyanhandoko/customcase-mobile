"use client";

import { useSyncExternalStore, type ComponentType, type SVGProps } from "react";
import { useEditor } from "@/lib/editor-context";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { getShapeMode, setShapeMode, subscribeShapeMode } from "@/lib/shape-mode";
import { BrushIcon, EraserIcon, FillIcon, PickerIcon, ImageIcon, TextIcon } from "./icons";
import { BRUSH } from "@/lib/constants";
import type { ToolId } from "@/lib/types";

/* --------------------- ikon SVG lokal (gaya icons.tsx) --------------------- */

type IconProps = SVGProps<SVGSVGElement>;

function base(props: IconProps) {
  return {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    ...props,
  };
}

function MoveIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 2.5v19" />
      <path d="M2.5 12h19" />
      <path d="M9 5.5L12 2.5l3 3" />
      <path d="M9 18.5l3 3 3-3" />
      <path d="M5.5 9l-3 3 3 3" />
      <path d="M18.5 9l3 3-3 3" />
    </svg>
  );
}

function LineIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 19L19 5" />
    </svg>
  );
}

function RectIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4.5" y="6.5" width="15" height="11" rx="1" />
    </svg>
  );
}

function EllipseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <ellipse cx="12" cy="12" rx="7.5" ry="5.5" />
    </svg>
  );
}

function MirrorIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 4v16" strokeDasharray="2 2.5" />
      <path d="M9.5 6.5C6.2 8.4 4.6 11.3 5 15.8c2.2-.5 3.9-2 4.6-4.3" />
      <path d="M14.5 6.5c3.3 1.9 4.9 4.8 4.5 9.3-2.2-.5-3.9-2-4.6-4.3" />
    </svg>
  );
}

/* --------------------------------- data ---------------------------------- */

const TOOLS: { id: ToolId; Icon: ComponentType<IconProps>; shortcut: string }[] = [
  { id: "move", Icon: MoveIcon, shortcut: "V" },
  { id: "brush", Icon: BrushIcon, shortcut: "B" },
  { id: "eraser", Icon: EraserIcon, shortcut: "E" },
  { id: "fill", Icon: FillIcon, shortcut: "F" },
  { id: "picker", Icon: PickerIcon, shortcut: "I" },
  { id: "line", Icon: LineIcon, shortcut: "L" },
  { id: "rect", Icon: RectIcon, shortcut: "R" },
  { id: "ellipse", Icon: EllipseIcon, shortcut: "O" },
];

const SHAPE_TOOLS = new Set<ToolId>(["line", "rect", "ellipse"]);

/** Tipe file gambar yang diterima dan batas ukurannya. */
const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/**
 * Nama layer dari nama file: buang path & ekstensi, ganti karakter aneh,
 * potong maksimal 22 karakter.
 */
function sanitizeImageName(raw: string, fallback: string): string {
  const base = raw.split(/[\\/]/).pop() ?? "";
  const stem = base
    .replace(/\.[^.]*$/, "")
    .replace(/[^\w\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return (stem || fallback).slice(0, 22);
}

/**
 * Toolbar atas ala Photoshop: pilihan alat, opsi kontekstual (simetri, mode
 * bentuk, ukuran, opasitas), dan tombol tambah gambar/teks dalam satu baris
 * horizontal di atas viewport.
 */
export function PaintToolbar() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const {
    tool,
    setTool,
    brushSize,
    setBrushSize,
    brushOpacity,
    setBrushOpacity,
    symmetry,
    setSymmetry,
    addImageLayer,
    addTextLayer,
  } = useEditor();

  const shapeMode = useSyncExternalStore(subscribeShapeMode, getShapeMode, getShapeMode);
  const isShapeTool = SHAPE_TOOLS.has(tool);
  const symmetryActive = symmetry === "mirror-x";

  function toggleSymmetry() {
    setSymmetry(symmetryActive ? "none" : "mirror-x");
  }

  function handleAddImage() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/png,image/jpeg,image/webp";
    input.onchange = (event) => {
      const file = (event.target as HTMLInputElement).files?.[0];
      if (!file) return;

      if (!IMAGE_TYPES.has(file.type)) {
        showToast(t("tools.upload.tooType"), "error");
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        showToast(t("tools.upload.tooLarge"), "error");
        return;
      }

      const failUpload = () => showToast(t("tools.upload.failed"), "error");
      const reader = new FileReader();
      reader.onerror = failUpload;
      reader.onload = () => {
        const src = typeof reader.result === "string" ? reader.result : "";
        if (!src.startsWith("data:image/")) {
          failUpload();
          return;
        }
        const img = new Image();
        img.onload = () => {
          if (!img.naturalWidth || !img.naturalHeight) {
            failUpload();
            return;
          }
          addImageLayer(
            src,
            img.naturalHeight / img.naturalWidth,
            sanitizeImageName(file.name, t("tools.addImage")),
          );
        };
        img.onerror = failUpload;
        img.src = src;
      };
      reader.readAsDataURL(file);
    };
    input.click();
  }

  return (
    <div
      role="toolbar"
      aria-label={t("tools.title")}
      className="flex h-14 shrink-0 items-center gap-2 overflow-x-auto border-b border-line bg-panel px-3 backdrop-blur-xl"
    >
      {/* Alat lukis */}
      <div
        data-tour="toolbar-tools"
        className="flex shrink-0 items-center gap-0.5 rounded-xl border border-line bg-surface p-1"
      >
        {TOOLS.map(({ id, Icon, shortcut }) => {
          const active = tool === id;
          const label = t(`tools.${id}`);
          return (
            <button
              key={id}
              type="button"
              data-tour={`tool-${id}`}
              onClick={() => setTool(id)}
              aria-pressed={active}
              aria-label={label}
              title={`${label} (${shortcut})`}
              className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                active
                  ? "bg-accent text-on-accent shadow-sm"
                  : "text-ink-faint hover:bg-accent-soft hover:text-ink"
              }`}
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}
      </div>

      <span className="h-6 w-px shrink-0 bg-line" aria-hidden="true" />

      {/* Simetri cermin */}
      <button
        type="button"
        onClick={toggleSymmetry}
        aria-pressed={symmetryActive}
        aria-label={t("tools.symmetry")}
        title={t("tools.symmetry")}
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition ${
          symmetryActive
            ? "border-transparent bg-accent text-on-accent"
            : "border-line bg-surface text-ink-soft hover:bg-accent-soft hover:text-ink"
        }`}
      >
        <MirrorIcon className="h-4 w-4" />
      </button>

      {/* Mode bentuk (hanya saat alat bentuk aktif) */}
      {isShapeTool && (
        <>
          <div className="segmented shrink-0" role="group" aria-label={t("tools.shapeMode")}>
            <button
              type="button"
              className="segmented-item"
              data-active={shapeMode === "stroke"}
              aria-pressed={shapeMode === "stroke"}
              onClick={() => setShapeMode("stroke")}
            >
              {t("tools.shapeMode.stroke")}
            </button>
            <button
              type="button"
              className="segmented-item"
              data-active={shapeMode === "fill"}
              aria-pressed={shapeMode === "fill"}
              onClick={() => setShapeMode("fill")}
            >
              {t("tools.shapeMode.fill")}
            </button>
          </div>
          <span className="h-6 w-px shrink-0 bg-line" aria-hidden="true" />
        </>
      )}

      <span className="h-6 w-px shrink-0 bg-line" aria-hidden="true" />

      {/* Ukuran kuas */}
      <label
        className="flex shrink-0 items-center gap-2 text-[11px] font-medium text-ink-soft select-none"
        title={t("tools.size")}
      >
        <span className="whitespace-nowrap">{t("tools.size")}</span>
        <span className="flex w-20 items-center sm:w-24">
          <input
            type="range"
            min={BRUSH.min}
            max={BRUSH.max}
            step={1}
            value={brushSize}
            onChange={(event) => setBrushSize(Number(event.target.value))}
            aria-label={t("tools.size")}
            className="range-accent"
          />
        </span>
        <span className="w-11 text-right font-mono text-[11px] text-ink-faint tabular-nums">
          {brushSize} px
        </span>
      </label>

      {/* Opasitas */}
      <label
        className="flex shrink-0 items-center gap-2 text-[11px] font-medium text-ink-soft select-none"
        title={t("tools.opacity")}
      >
        <span className="whitespace-nowrap">{t("tools.opacity")}</span>
        <span className="flex w-16 items-center sm:w-20">
          <input
            type="range"
            min={2}
            max={100}
            step={1}
            value={Math.round(brushOpacity * 100)}
            onChange={(event) => setBrushOpacity(Number(event.target.value) / 100)}
            aria-label={t("tools.opacity")}
            className="range-accent"
          />
        </span>
        <span className="w-9 text-right font-mono text-[11px] text-ink-faint tabular-nums">
          {Math.round(brushOpacity * 100)}%
        </span>
      </label>

      <span className="h-6 w-px shrink-0 bg-line" aria-hidden="true" />

      {/* Tambah layer gambar / teks */}
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={handleAddImage}
          className="btn-soft"
          aria-label={t("tools.addImage")}
          title={t("tools.addImage")}
        >
          <ImageIcon className="h-3.5 w-3.5" />
          <span className="hidden md:inline">{t("tools.addImage")}</span>
        </button>
        <button
          type="button"
          onClick={() => addTextLayer(t("tools.textPlaceholder"))}
          className="btn-soft"
          aria-label={t("tools.addText")}
          title={t("tools.addText")}
        >
          <TextIcon className="h-3.5 w-3.5" />
          <span className="hidden md:inline">{t("tools.addText")}</span>
        </button>
      </div>
    </div>
  );
}
