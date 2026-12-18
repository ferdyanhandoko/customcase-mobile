"use client";

import { useSyncExternalStore, type ComponentType, type SVGProps } from "react";
import { useEditor } from "@/lib/editor-context";
import { useI18n } from "@/lib/i18n";
import { useToast } from "@/lib/toast";
import { getShapeMode, setShapeMode, subscribeShapeMode } from "@/lib/shape-mode";
import { BrushIcon, EraserIcon, FillIcon, PickerIcon, ImageIcon, TextIcon } from "./icons";
import { Panel, SegmentedButton, Slider, Swatch } from "./ui";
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

const TOOLS: { id: ToolId; Icon: ComponentType<IconProps> }[] = [
  { id: "brush", Icon: BrushIcon },
  { id: "eraser", Icon: EraserIcon },
  { id: "fill", Icon: FillIcon },
  { id: "picker", Icon: PickerIcon },
  { id: "line", Icon: LineIcon },
  { id: "rect", Icon: RectIcon },
  { id: "ellipse", Icon: EllipseIcon },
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

export function PaintToolbar() {
  const { t } = useI18n();
  const { showToast } = useToast();
  const {
    tool,
    setTool,
    brushColor,
    setBrushColor,
    brushSize,
    setBrushSize,
    brushOpacity,
    setBrushOpacity,
    brushColors,
    recentColors,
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

      const reader = new FileReader();
      reader.onload = () => {
        const src = String(reader.result);
        const img = new Image();
        img.onload = () => {
          addImageLayer(
            src,
            img.naturalHeight / img.naturalWidth,
            sanitizeImageName(file.name, t("tools.addImage")),
          );
        };
        img.src = src;
      };
      reader.readAsDataURL(file);
    };
    input.click();
  }

  return (
    <Panel title={t("tools.title")} className="space-y-4">
      {/* Alat: kuas, penghapus, isi, picker, garis, persegi, elips */}
      <div className="grid grid-cols-7 gap-1">
        {TOOLS.map(({ id, Icon }) => (
          <SegmentedButton
            key={id}
            active={tool === id}
            onClick={() => setTool(id)}
            title={t(`tools.${id}`)}
          >
            <Icon className="h-4 w-4" />
          </SegmentedButton>
        ))}
      </div>

      {/* Simetri cermin + mode bentuk (hanya saat alat bentuk aktif) */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={toggleSymmetry}
          aria-pressed={symmetryActive}
          title={t("tools.symmetry")}
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition ${
            symmetryActive
              ? "border-transparent bg-accent text-on-accent"
              : "border-line bg-surface text-ink-soft hover:bg-accent-soft hover:text-ink"
          }`}
        >
          <MirrorIcon className="h-4 w-4" />
        </button>
        {isShapeTool && (
          <div className="segmented flex-1">
            <button
              type="button"
              className="segmented-item"
              data-active={shapeMode === "stroke"}
              onClick={() => setShapeMode("stroke")}
            >
              {t("tools.shapeMode.stroke")}
            </button>
            <button
              type="button"
              className="segmented-item"
              data-active={shapeMode === "fill"}
              onClick={() => setShapeMode("fill")}
            >
              {t("tools.shapeMode.fill")}
            </button>
          </div>
        )}
      </div>

      {/* Tambah layer gambar / teks */}
      <div className="grid grid-cols-2 gap-1">
        <button type="button" onClick={handleAddImage} className="btn-soft">
          <ImageIcon className="h-3.5 w-3.5" /> {t("tools.addImage")}
        </button>
        <button
          type="button"
          onClick={() => addTextLayer(t("tools.textPlaceholder"))}
          className="btn-soft"
        >
          <TextIcon className="h-3.5 w-3.5" /> {t("tools.addText")}
        </button>
      </div>

      {/* Warna: palet + warna baru dipakai + kustom */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-label">{t("tools.color")}</span>
          <label
            className="relative h-6 w-6 cursor-pointer overflow-hidden rounded-full ring-1 ring-line-strong"
            style={{ backgroundColor: brushColor }}
            title={t("tools.custom")}
          >
            <input
              type="color"
              value={brushColor}
              onChange={(event) => setBrushColor(event.target.value)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {brushColors.map((color) => (
            <Swatch
              key={color}
              color={color}
              active={brushColor.toLowerCase() === color.toLowerCase()}
              onClick={() => setBrushColor(color)}
            />
          ))}
        </div>
        {recentColors.length > 0 && (
          <div className="mt-2.5">
            <div className="mb-1.5 text-label">{t("tools.recent")}</div>
            <div className="flex flex-wrap gap-1.5">
              {recentColors.map((color) => (
                <Swatch
                  key={color}
                  color={color}
                  active={brushColor.toLowerCase() === color.toLowerCase()}
                  onClick={() => setBrushColor(color)}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      <Slider
        label={t("tools.size")}
        value={brushSize}
        min={BRUSH.min}
        max={BRUSH.max}
        step={1}
        suffix=" px"
        onChange={setBrushSize}
      />

      <Slider
        label={t("tools.opacity")}
        value={Math.round(brushOpacity * 100)}
        min={2}
        max={100}
        step={1}
        suffix="%"
        onChange={(value) => setBrushOpacity(value / 100)}
      />
    </Panel>
  );
}
