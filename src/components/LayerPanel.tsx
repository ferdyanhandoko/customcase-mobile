"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { normalizeHex } from "@/lib/color";
import { TEXT_FONT_SIZE } from "@/lib/constants";
import { useEditor } from "@/lib/editor-context";
import { useI18n } from "@/lib/i18n";
import { paintLayerLabel } from "@/lib/paint-layer";
import { autoTextLayerName } from "@/lib/text-metrics";
import type { Layer, TextAlign } from "@/lib/types";
import { BrushIcon } from "./icons";
import { Panel, Slider } from "./ui";
import type { SVGProps } from "react";

/** Inline plus icon for the Add Layer button. */
function PlusIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

/** Batas panjang nama layer. */
const MAX_NAME_LENGTH = 40;

const FONT_FAMILIES: { value: string; system?: boolean }[] = [
  { value: "system-ui, sans-serif", system: true },
  { value: "Arial, sans-serif" },
  { value: "Georgia, serif" },
  { value: "Times New Roman, serif" },
  { value: "Courier New, monospace" },
  { value: "Trebuchet MS, sans-serif" },
  { value: "Verdana, sans-serif" },
  { value: "Impact, sans-serif" },
];

const FONT_WEIGHTS = [400, 600, 700, 800, 900] as const;

const FIELD_CLASS =
  "w-full rounded-lg border border-line bg-panel-strong px-2 py-1.5 text-[11px] text-ink outline-none transition focus:border-accent";

/** Bersihkan nama: buang spasi tepi dan batasi panjangnya. */
function sanitizeName(value: string): string {
  return value.trim().slice(0, MAX_NAME_LENGTH);
}

/** Localized label for a layer that has no stored custom name. */
function fallbackLayerName(kind: Layer["kind"], t: (key: string) => string): string {
  if (kind === "text") return t("tools.addText");
  if (kind === "image") return t("tools.addImage");
  return t("panels.layers.paint");
}

/** Ikon gembok inline (tertutup saat layer terkunci, agak terbuka saat bebas). */
function LockIcon({ locked, className }: { locked: boolean; className: string }) {
  return locked ? (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8 10.5V7.5a4 4 0 018 0v3" />
      <path d="M12 14.5v2" />
    </svg>
  ) : (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8 10.5V7.5a4 4 0 017.7-1.4" />
    </svg>
  );
}

function GripIcon({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="9" cy="6" r="1.5" />
      <circle cx="15" cy="6" r="1.5" />
      <circle cx="9" cy="12" r="1.5" />
      <circle cx="15" cy="12" r="1.5" />
      <circle cx="9" cy="18" r="1.5" />
      <circle cx="15" cy="18" r="1.5" />
    </svg>
  );
}

function AlignIcon({ align, className }: { align: TextAlign; className: string }) {
  const lines =
    align === "left"
      ? ["M4 6h16", "M4 10h10", "M4 14h14", "M4 18h8"]
      : align === "right"
        ? ["M4 6h16", "M10 10h10", "M6 14h14", "M12 18h8"]
        : ["M4 6h16", "M7 10h10", "M5 14h14", "M8 18h8"];
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {lines.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

function FlipIcon({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v18" strokeDasharray="2 2.5" />
      <path d="M9 6L4 12l5 6z" />
      <path d="M15 6l5 6-5 6z" />
    </svg>
  );
}

/** Thumbnail persegi kecil: pratinjau gambar (data URL) atau teks berwarna. */
function LayerThumb({ layer }: { layer: Layer }) {
  if (layer.kind === "paint") {
    return (
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-accent"
      >
        <BrushIcon className="h-4 w-4" />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md border border-line bg-surface"
    >
      {layer.kind === "image" && layer.src ? (
        // Thumbnail 32px dari data URL unggahan pengguna; next/image tidak
        // relevan untuk data URL dinamis, jadi <img> dipakai secara sadar.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={layer.src}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          className="h-full w-full object-cover"
        />
      ) : (
        <span
          className="max-w-full truncate px-0.5 text-[12px] leading-none font-bold"
          style={{ color: layer.color ?? "var(--ink)" }}
        >
          {(layer.text ?? "").slice(0, 4) || "Aa"}
        </span>
      )}
    </span>
  );
}

/** Editor properties for the selected text/image layer. */
function LayerProperties({ layer }: { layer: Layer }) {
  const { t } = useI18n();
  const { engine, updateLayer, commitLayerChange } = useEditor();
  // True while live text/color edits still have to be committed to history.
  const pendingEditRef = useRef(false);
  // Latest commit function for the listeners below (avoids stale closures).
  const commitPendingRef = useRef<() => void>(() => {});
  const colorInputRef = useRef<HTMLInputElement | null>(null);

  const isText = layer.kind === "text";
  const fontSize = layer.fontSize ?? 64;
  const fontWeight = layer.fontWeight ?? 800;
  const fontFamily = layer.fontFamily ?? "system-ui, sans-serif";
  const align: TextAlign = layer.align ?? "center";
  const opacity = Math.round(Math.min(1, Math.max(0, layer.opacity ?? 1)) * 100);
  const color = normalizeHex(layer.color ?? "#ffffff");

  const knownFamily = FONT_FAMILIES.some((item) => item.value === fontFamily);
  const alignOptions: { value: TextAlign; labelKey: string }[] = [
    { value: "left", labelKey: "panels.properties.alignLeft" },
    { value: "center", labelKey: "panels.properties.alignCenter" },
    { value: "right", labelKey: "panels.properties.alignRight" },
  ];

  function handleTextChange(value: string) {
    pendingEditRef.current = true;
    const patch: Partial<Layer> = { text: value };
    // A blank stored name has no custom label yet, so it follows the text too.
    const autoNamed = !layer.name.trim() || layer.name === autoTextLayerName(layer.text ?? "");
    if (autoNamed) patch.name = autoTextLayerName(value);
    updateLayer(layer.id, patch);
  }

  function handleColorChange(value: string) {
    pendingEditRef.current = true;
    updateLayer(layer.id, { color: value });
  }

  function commitPending() {
    if (!pendingEditRef.current) return;
    pendingEditRef.current = false;
    // A layer removed while editing (e.g. deletion, undo, load) must not get
    // a no-op history entry. Read the engine's live layers rather than the
    // render closure, which can still contain the layer during the unmount
    // render triggered by its removal.
    if (!engine.getLayers().some((item) => item.id === layer.id)) return;
    commitLayerChange(layer.id, {});
  }

  useEffect(() => {
    commitPendingRef.current = commitPending;
  });

  // React's onChange fires for every color the picker passes through while
  // dragging; only the native "change" event marks the final choice.
  useEffect(() => {
    const input = colorInputRef.current;
    if (!input) return;
    const commit = () => commitPendingRef.current();
    input.addEventListener("change", commit);
    return () => input.removeEventListener("change", commit);
  }, []);

  // Closing the tablet drawer or mobile sheet unmounts this panel without
  // firing blur on the fields, so flush pending live edits to history here.
  // commitPending() clears the flag, keeping blur + unmount idempotent.
  useEffect(() => {
    return () => {
      commitPendingRef.current();
    };
  }, []);

  return (
    <div
      className="mt-3 space-y-2.5 rounded-xl border border-line bg-surface/70 p-2.5"
      data-tour="layer-properties"
    >
      <h3 className="text-label">{t("panels.properties.title")}</h3>

      {isText && (
        <>
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium text-ink-soft">
              {t("panels.properties.text")}
            </span>
            <textarea
              value={layer.text ?? ""}
              rows={2}
              maxLength={500}
              onChange={(event) => handleTextChange(event.target.value)}
              onBlur={commitPending}
              aria-label={t("panels.properties.text")}
              className={`${FIELD_CLASS} resize-y leading-relaxed`}
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block min-w-0">
              <span className="mb-1 block text-[11px] font-medium text-ink-soft">
                {t("panels.properties.font")}
              </span>
              <select
                value={fontFamily}
                onChange={(event) =>
                  commitLayerChange(layer.id, { fontFamily: event.target.value })
                }
                aria-label={t("panels.properties.font")}
                className={FIELD_CLASS}
              >
                {!knownFamily && <option value={fontFamily}>{fontFamily}</option>}
                {FONT_FAMILIES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.system ? t("panels.properties.fontSystem") : item.value.split(",")[0]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block min-w-0">
              <span className="mb-1 block text-[11px] font-medium text-ink-soft">
                {t("panels.properties.fontWeight")}
              </span>
              <select
                value={fontWeight}
                onChange={(event) =>
                  commitLayerChange(layer.id, { fontWeight: Number(event.target.value) })
                }
                aria-label={t("panels.properties.fontWeight")}
                className={FIELD_CLASS}
              >
                {FONT_WEIGHTS.map((weight) => (
                  <option key={weight} value={weight}>
                    {weight}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <Slider
            label={t("panels.properties.fontSize")}
            value={fontSize}
            min={TEXT_FONT_SIZE.min}
            max={TEXT_FONT_SIZE.max}
            step={1}
            suffix=" px"
            onChange={(value) => updateLayer(layer.id, { fontSize: Math.round(value) })}
            onCommit={() => commitLayerChange(layer.id, {})}
          />

          <div className="flex items-end justify-between gap-3">
            <label className="flex items-center gap-2">
              <span className="text-[11px] font-medium text-ink-soft">
                {t("panels.properties.color")}
              </span>
              <input
                ref={colorInputRef}
                type="color"
                value={color}
                onChange={(event) => handleColorChange(event.target.value)}
                onBlur={commitPending}
                aria-label={t("panels.properties.color")}
                title={t("panels.properties.color")}
                className="h-7 w-9 cursor-pointer rounded-md border border-line bg-surface p-0.5"
              />
            </label>

            <div className="min-w-0">
              <span className="mb-1 block text-[11px] font-medium text-ink-soft">
                {t("panels.properties.align")}
              </span>
              <div className="segmented" role="group" aria-label={t("panels.properties.align")}>
                {alignOptions.map((option) => {
                  const active = align === option.value;
                  const label = t(option.labelKey);
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => commitLayerChange(layer.id, { align: option.value })}
                      data-active={active}
                      aria-pressed={active}
                      aria-label={label}
                      title={label}
                      className="segmented-item px-2"
                    >
                      <AlignIcon align={option.value} className="h-3.5 w-3.5" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}

      <Slider
        label={t("panels.properties.opacity")}
        value={opacity}
        min={5}
        max={100}
        step={1}
        suffix="%"
        onChange={(value) => updateLayer(layer.id, { opacity: value / 100 })}
        onCommit={() => commitLayerChange(layer.id, {})}
      />

      {layer.kind !== "paint" && (
        <button
          type="button"
          onClick={() => commitLayerChange(layer.id, { flipX: !layer.flipX })}
          aria-pressed={layer.flipX}
          className={`flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border text-[11px] font-medium transition ${
            layer.flipX
              ? "border-transparent bg-accent text-on-accent"
              : "border-line bg-surface text-ink-soft hover:border-line-strong hover:text-ink"
          }`}
        >
          <FlipIcon className="h-3.5 w-3.5" />
          {t("panels.properties.flipX")}
        </button>
      )}
    </div>
  );
}

type DragInfo = {
  id: string;
  pointerId: number;
  dropDisplayIndex: number;
};

type DropHint = {
  id: string;
  position: "before" | "after";
};

/**
 * Panel daftar layer: pilih, ganti nama (klik ganda), kunci, susun ulang
 * (tombol atau seret), duplikat, sembunyikan, hapus, dan properti layer.
 */
export function LayerPanel() {
  const { t } = useI18n();
  const {
    layers,
    selectedLayerId,
    selectedLayer,
    selectLayer,
    addPaintLayer,
    removeLayer,
    duplicateLayer,
    moveLayer,
    moveLayerTo,
    commitLayerChange,
  } = useEditor();

  /** Id layer yang sedang diganti nama + nilai draft input inline. */
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const renameInputRef = useRef<HTMLInputElement | null>(null);

  /** Drag-and-drop reorder state (pointer events, mouse + touch). */
  const listRef = useRef<HTMLUListElement | null>(null);
  const dragRef = useRef<DragInfo | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropHint, setDropHint] = useState<DropHint | null>(null);

  // Fokuskan & seleksi isi input begitu mode ganti nama aktif.
  useEffect(() => {
    if (!renamingId) return;
    const input = renameInputRef.current;
    if (!input) return;
    input.focus();
    input.select();
  }, [renamingId]);

  function startRename(layer: Layer) {
    setRenamingId(layer.id);
    setRenameValue(
      layer.kind === "paint"
        ? paintLayerLabel(layer, layers, t("panels.layers.paint"))
        : layer.name.trim() || fallbackLayerName(layer.kind, t),
    );
  }

  /** Simpan nama (Enter & blur); batalkan tanpa mengubah bila kosong. */
  function commitRename() {
    if (!renamingId) return;
    const name = sanitizeName(renameValue);
    const current = layers.find((layer) => layer.id === renamingId);
    const currentName = current?.name;
    const currentDisplay = current
      ? current.kind === "paint"
        ? paintLayerLabel(current, layers, t("panels.layers.paint"))
        : current.name.trim() || fallbackLayerName(current.kind, t)
      : "";
    // Skip no-op renames, including confirming the localized label of a blank
    // stored name, so Enter/blur without edits does not push duplicate history.
    if (name && name !== currentName && name !== currentDisplay) {
      commitLayerChange(renamingId, { name });
    }
    setRenamingId(null);
  }

  function cancelRename() {
    setRenamingId(null);
  }

  /* --------------------------- drag reorder ---------------------------- */

  function computeDrop(clientY: number, draggedId: string): DragInfo & { hint: DropHint | null } {
    const list = listRef.current;
    if (!list) {
      return { id: draggedId, pointerId: -1, dropDisplayIndex: 0, hint: null };
    }
    const rows = Array.from(list.querySelectorAll<HTMLElement>("[data-layer-row]")).filter(
      (row) => row.dataset.layerRow !== draggedId,
    );
    if (rows.length === 0) {
      return { id: draggedId, pointerId: -1, dropDisplayIndex: 0, hint: null };
    }

    let position = 0;
    while (position < rows.length) {
      const rect = rows[position].getBoundingClientRect();
      if (clientY < rect.top + rect.height / 2) break;
      position += 1;
    }

    if (position < rows.length) {
      return {
        id: draggedId,
        pointerId: -1,
        dropDisplayIndex: position,
        hint: { id: rows[position].dataset.layerRow ?? "", position: "before" },
      };
    }

    return {
      id: draggedId,
      pointerId: -1,
      dropDisplayIndex: rows.length,
      hint: { id: rows[rows.length - 1].dataset.layerRow ?? "", position: "after" },
    };
  }

  function handleDragStart(event: ReactPointerEvent<HTMLButtonElement>, layer: Layer) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const displayIndex = layers.length - 1 - layers.findIndex((item) => item.id === layer.id);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture may be unavailable; drag still degrades safely.
    }
    dragRef.current = {
      id: layer.id,
      pointerId: event.pointerId,
      dropDisplayIndex: displayIndex,
    };
    setDragId(layer.id);
    setDropHint(null);
  }

  function handleDragMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    event.preventDefault();

    // Auto-scroll the layer list when dragging near its top/bottom edge.
    const list = listRef.current;
    if (list) {
      const rect = list.getBoundingClientRect();
      if (event.clientY < rect.top + 20) list.scrollTop -= 10;
      else if (event.clientY > rect.bottom - 20) list.scrollTop += 10;
    }

    const drop = computeDrop(event.clientY, drag.id);
    drag.dropDisplayIndex = drop.dropDisplayIndex;
    setDropHint((prev) => {
      if (!drop.hint) return prev === null ? prev : null;
      if (prev && prev.id === drop.hint.id && prev.position === drop.hint.position) return prev;
      return drop.hint;
    });
  }

  function handleDragEnd(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragId(null);
    setDropHint(null);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore: capture may already be released.
    }
    if (event.type === "pointercancel") return;

    const finalDisplayIndex = Math.max(0, Math.min(layers.length - 1, drag.dropDisplayIndex));
    const targetLayerIndex = layers.length - 1 - finalDisplayIndex;
    const currentLayerIndex = layers.findIndex((item) => item.id === drag.id);
    if (currentLayerIndex !== -1 && targetLayerIndex !== currentLayerIndex) {
      moveLayerTo(drag.id, targetLayerIndex);
    }
  }

  function handleLostCapture() {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDragId(null);
    setDropHint(null);
  }

  const contentCount = layers.filter((layer) => layer.kind !== "paint").length;
  const paintCount = layers.filter((layer) => layer.kind === "paint").length;

  return (
    <Panel
      title={`${t("panels.layers.title")} (${layers.length})`}
      data-tour="layers-panel"
      action={
        <button
          type="button"
          onClick={() => addPaintLayer()}
          className="btn-soft h-7 shrink-0 px-2 text-[10px]"
          title={t("tools.addLayer")}
        >
          <PlusIcon className="h-3 w-3" />
          {t("tools.addLayer")}
        </button>
      }
    >
      <ul ref={listRef} className="max-h-64 space-y-1 overflow-y-auto pr-0.5">
        <AnimatePresence initial={false}>
          {[...layers].reverse().map((layer) => {
            const isPaint = layer.kind === "paint";
            const displayName = isPaint
              ? paintLayerLabel(layer, layers, t("panels.layers.paint"))
              : layer.name.trim() || fallbackLayerName(layer.kind, t);
            const active = layer.id === selectedLayerId;
            const index = layers.findIndex((item) => item.id === layer.id);
            const renaming = layer.id === renamingId;
            const dragging = dragId === layer.id;
            const hint = dropHint?.id === layer.id ? dropHint : null;

            return (
              <motion.li
                key={layer.id}
                layout
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.16 }}
                data-layer-row={layer.id}
                className={`group relative flex items-center gap-1 rounded-xl border px-1.5 py-1.5 transition ${
                  active ? "border-accent bg-accent-soft" : "border-transparent hover:bg-surface"
                } ${dragging ? "z-10 opacity-80 ring-1 ring-accent" : ""}`}
              >
                {hint && (
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-2 z-20 h-0.5 rounded-full bg-accent ${
                      hint.position === "before" ? "-top-1" : "-bottom-1"
                    }`}
                  />
                )}

                {/* Drag handle: reorder layers with mouse or touch */}
                <button
                  type="button"
                  onPointerDown={(event) => handleDragStart(event, layer)}
                  onPointerMove={handleDragMove}
                  onPointerUp={handleDragEnd}
                  onPointerCancel={handleDragEnd}
                  onLostPointerCapture={handleLostCapture}
                  title={t("panels.layers.drag")}
                  aria-label={`${t("panels.layers.drag")}: ${displayName}`}
                  className="flex h-6 w-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-ink-faint transition hover:text-ink active:cursor-grabbing"
                >
                  <GripIcon className="h-3.5 w-3.5" />
                </button>

                {/* Visibilitas (committed so it participates in undo history) */}
                <button
                  type="button"
                  onClick={() => commitLayerChange(layer.id, { visible: !layer.visible })}
                  title={layer.visible ? t("panels.layers.hide") : t("panels.layers.show")}
                  aria-label={layer.visible ? t("panels.layers.hide") : t("panels.layers.show")}
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition hover:bg-surface ${
                    layer.visible ? "text-ink-soft" : "text-ink-faint"
                  }`}
                >
                  {layer.visible ? (
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      aria-hidden="true"
                    >
                      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z" />
                      <circle cx="12" cy="12" r="2.5" />
                    </svg>
                  ) : (
                    <svg
                      className="h-3.5 w-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M3 3l18 18" />
                      <path d="M10.6 6.2A9.9 9.9 0 0112 6c6.5 0 10 6 10 6a17 17 0 01-3 3.7" />
                      <path d="M6.6 6.7A16.6 16.6 0 002 12s3.5 6 10 6a9.8 9.8 0 004.3-.9" />
                    </svg>
                  )}
                </button>

                {/* Pilih layer / input ganti nama (tidak pernah bersarang) */}
                {renaming ? (
                  <input
                    ref={renameInputRef}
                    type="text"
                    value={renameValue}
                    maxLength={MAX_NAME_LENGTH}
                    onChange={(event) => setRenameValue(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        commitRename();
                      } else if (event.key === "Escape") {
                        event.preventDefault();
                        event.stopPropagation();
                        cancelRename();
                      }
                    }}
                    onBlur={commitRename}
                    aria-label={t("panels.layers.rename")}
                    className="min-w-0 flex-1 rounded-md border border-accent bg-panel-strong px-1.5 py-1 text-[11px] text-ink outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => selectLayer(layer.id)}
                    onDoubleClick={(event) => {
                      event.stopPropagation();
                      startRename(layer);
                    }}
                    aria-pressed={active}
                    className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                  >
                    <LayerThumb layer={layer} />
                    <span className="min-w-0 flex-1 truncate text-[11px] text-ink">
                      {displayName}
                      {layer.locked && (
                        <LockIcon
                          locked
                          className="ml-1 inline-block h-3 w-3 align-[-2px] text-ink-faint"
                        />
                      )}
                    </span>
                  </button>
                )}

                {/* Kunci (selalu terlihat agar status terbaca) */}
                <button
                  type="button"
                  onClick={() => commitLayerChange(layer.id, { locked: !layer.locked })}
                  title={layer.locked ? t("panels.layers.unlock") : t("panels.layers.lock")}
                  aria-label={layer.locked ? t("panels.layers.unlock") : t("panels.layers.lock")}
                  aria-pressed={layer.locked}
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition hover:bg-surface ${
                    layer.locked ? "text-accent" : "text-ink-faint"
                  }`}
                >
                  <LockIcon locked={layer.locked} className="h-3.5 w-3.5" />
                </button>

                {/* Aksi susun ulang & hapus (hover di desktop, selalu tampil di sentuh) */}
                <div
                  className={`layer-actions flex items-center transition ${
                    active
                      ? "opacity-100"
                      : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => moveLayer(layer.id, "up")}
                    disabled={index === layers.length - 1}
                    title={t("panels.layers.moveUp")}
                    aria-label={t("panels.layers.moveUp")}
                    className="flex h-6 w-6 items-center justify-center rounded text-ink-faint transition hover:bg-surface hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                  >
                    <svg
                      className="h-3 w-3"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M6 15l6-6 6 6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => moveLayer(layer.id, "down")}
                    disabled={index === 0}
                    title={t("panels.layers.moveDown")}
                    aria-label={t("panels.layers.moveDown")}
                    className="flex h-6 w-6 items-center justify-center rounded text-ink-faint transition hover:bg-surface hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                  >
                    <svg
                      className="h-3 w-3"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateLayer(layer.id)}
                    title={t("panels.layers.duplicate")}
                    aria-label={t("panels.layers.duplicate")}
                    className="flex h-6 w-6 items-center justify-center rounded text-ink-faint transition hover:bg-surface hover:text-ink"
                  >
                    <svg
                      className="h-3 w-3"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="9" y="9" width="11" height="11" rx="2" />
                      <path d="M5 15V6a2 2 0 012-2h9" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeLayer(layer.id)}
                    disabled={isPaint && paintCount <= 1}
                    title={t("panels.layers.delete")}
                    aria-label={t("panels.layers.delete")}
                    className="flex h-6 w-6 items-center justify-center rounded text-ink-faint transition hover:bg-rose-500/15 hover:text-ink disabled:pointer-events-none disabled:opacity-30"
                  >
                    <svg
                      className="h-3 w-3"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 7h16" />
                      <path d="M9 7V5h6v2" />
                      <path d="M6 7l1 13h10l1-13" />
                    </svg>
                  </button>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>

      {contentCount === 0 && (
        <div className="mt-2 rounded-xl border border-dashed border-line px-3 py-4 text-center text-[11px] leading-relaxed text-ink-faint">
          <p>{t("panels.layers.empty")}</p>
          <p className="mt-1">{t("panels.layers.emptyHint")}</p>
        </div>
      )}

      {selectedLayer && <LayerProperties key={selectedLayer.id} layer={selectedLayer} />}

      {selectedLayerId &&
        layers.find((item) => item.id === selectedLayerId && item.kind !== "paint") && (
          <button
            type="button"
            onClick={() => {
              const layer = layers.find((item) => item.id === selectedLayerId);
              if (!layer) return;
              commitLayerChange(layer.id, { x: 0.5, y: 0.5, rotation: 0 });
            }}
            className="mt-3 w-full rounded-lg border border-line py-1.5 text-[10px] font-medium text-ink-faint transition hover:border-line-strong hover:text-ink"
          >
            {t("panels.layers.center")}
          </button>
        )}
    </Panel>
  );
}
