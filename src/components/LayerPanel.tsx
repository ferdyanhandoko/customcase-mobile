"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useEditor } from "@/lib/editor-context";
import { useI18n } from "@/lib/i18n";
import type { Layer } from "@/lib/types";
import { BrushIcon } from "./icons";
import { Panel } from "./ui";

/** Batas panjang nama layer. */
const MAX_NAME_LENGTH = 40;

/** Bersihkan nama: buang spasi tepi dan batasi panjangnya. */
function sanitizeName(value: string): string {
  return value.trim().slice(0, MAX_NAME_LENGTH);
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

/**
 * Panel daftar layer: pilih, ganti nama (klik ganda), kunci, susun ulang,
 * duplikat, sembunyikan, dan hapus.
 */
export function LayerPanel() {
  const { t } = useI18n();
  const {
    layers,
    selectedLayerId,
    selectLayer,
    removeLayer,
    duplicateLayer,
    moveLayer,
    updateLayer,
    commitLayerChange,
  } = useEditor();

  /** Id layer yang sedang diganti nama + nilai draft input inline. */
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const renameInputRef = useRef<HTMLInputElement | null>(null);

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
    setRenameValue(layer.name);
  }

  /** Simpan nama (Enter & blur); batalkan tanpa mengubah bila kosong. */
  function commitRename() {
    if (!renamingId) return;
    const name = sanitizeName(renameValue);
    if (name) commitLayerChange(renamingId, { name });
    setRenamingId(null);
  }

  function cancelRename() {
    setRenamingId(null);
  }

  const contentCount = layers.filter((layer) => layer.kind !== "paint").length;

  return (
    <Panel title={`${t("panels.layers.title")} (${layers.length})`} data-tour="layers-panel">
      <ul className="max-h-64 space-y-1 overflow-y-auto pr-0.5">
        <AnimatePresence initial={false}>
          {[...layers].reverse().map((layer) => {
            const isPaint = layer.kind === "paint";
            const active = !isPaint && layer.id === selectedLayerId;
            const index = layers.findIndex((item) => item.id === layer.id);
            const renaming = !isPaint && layer.id === renamingId;

            return (
              <motion.li
                key={layer.id}
                layout
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.16 }}
                className={`group flex items-center gap-1.5 rounded-xl border px-2 py-1.5 transition ${
                  active ? "border-accent bg-accent-soft" : "border-transparent hover:bg-surface"
                }`}
              >
                {/* Visibilitas */}
                <button
                  type="button"
                  onClick={() => updateLayer(layer.id, { visible: !layer.visible })}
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
                {isPaint ? (
                  <div className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
                    <LayerThumb layer={layer} />
                    <span className="min-w-0 flex-1 truncate text-[11px] text-ink">
                      {t("panels.layers.paint")}
                    </span>
                  </div>
                ) : renaming ? (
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
                    className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                  >
                    <LayerThumb layer={layer} />
                    <span className="min-w-0 flex-1 truncate text-[11px] text-ink">
                      {layer.name}
                      {layer.locked && (
                        <LockIcon
                          locked
                          className="ml-1 inline-block h-3 w-3 align-[-2px] text-ink-faint"
                        />
                      )}
                    </span>
                  </button>
                )}

                {/* Kunci (selalu terlihat agar status terbaca; layer cat tidak dikunci) */}
                {!isPaint && (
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
                )}

                {/* Aksi susun ulang & hapus (muncul saat hover/fokus) */}
                <div
                  className={`flex items-center transition ${
                    isPaint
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
                    className="flex h-6 w-5 items-center justify-center rounded text-ink-faint transition hover:bg-surface hover:text-ink disabled:pointer-events-none disabled:opacity-30"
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
                    className="flex h-6 w-5 items-center justify-center rounded text-ink-faint transition hover:bg-surface hover:text-ink disabled:pointer-events-none disabled:opacity-30"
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
                  {!isPaint && (
                    <>
                      <button
                        type="button"
                        onClick={() => duplicateLayer(layer.id)}
                        title={t("panels.layers.duplicate")}
                        aria-label={t("panels.layers.duplicate")}
                        className="flex h-6 w-5 items-center justify-center rounded text-ink-faint transition hover:bg-surface hover:text-ink"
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
                        title={t("panels.layers.delete")}
                        aria-label={t("panels.layers.delete")}
                        className="flex h-6 w-5 items-center justify-center rounded text-ink-faint transition hover:bg-rose-500/15 hover:text-ink"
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
                    </>
                  )}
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

      {selectedLayerId && (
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
