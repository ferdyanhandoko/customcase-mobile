"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useEditor } from "@/lib/editor-context";
import { useI18n } from "@/lib/i18n";
import { hexToHsv, hexToRgb, hsvToHex, isHexColor, normalizeHex, rgbToHex } from "@/lib/color";
import { Panel, Swatch } from "./ui";

const BANK_KEY = "ccs.colorBank";
const MAX_BANK = 24;

type Target = "brush" | "case";
type Hsv = { h: number; s: number; v: number };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

type RgbChannel = "r" | "g" | "b";
type RgbDrafts = Record<RgbChannel, string | null>;

const EMPTY_RGB_DRAFTS: RgbDrafts = { r: null, g: null, b: null };

function loadBank(): string[] {
  try {
    if (typeof window === "undefined") return [];
    const raw = window.localStorage.getItem(BANK_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of parsed) {
      if (typeof item !== "string" || !isHexColor(item)) continue;
      const hex = normalizeHex(item);
      if (seen.has(hex)) continue;
      seen.add(hex);
      out.push(hex);
      if (out.length >= MAX_BANK) break;
    }
    return out;
  } catch {
    return [];
  }
}

const EMPTY_BANK: readonly string[] = [];
let bankCache: readonly string[] | null = null;
const bankListeners = new Set<() => void>();

const MAX_CASE_RECENT = 12;
const EMPTY_CASE_RECENT: readonly string[] = [];
let caseRecentCache: readonly string[] = EMPTY_CASE_RECENT;
const caseRecentListeners = new Set<() => void>();

function getBankSnapshot(): readonly string[] {
  if (bankCache === null) bankCache = loadBank();
  return bankCache;
}

function getBankServerSnapshot(): readonly string[] {
  return EMPTY_BANK;
}

function subscribeBank(listener: () => void): () => void {
  bankListeners.add(listener);
  return () => {
    bankListeners.delete(listener);
  };
}

function persistBank(next: string[]): void {
  bankCache = next;
  try {
    window.localStorage.setItem(BANK_KEY, JSON.stringify(next));
  } catch {
    // Penyimpanan bisa diblokir; abaikan.
  }
  for (const listener of bankListeners) listener();
}

function getCaseRecentSnapshot(): readonly string[] {
  return caseRecentCache;
}

function getCaseRecentServerSnapshot(): readonly string[] {
  return EMPTY_CASE_RECENT;
}

function subscribeCaseRecent(listener: () => void): () => void {
  caseRecentListeners.add(listener);
  return () => {
    caseRecentListeners.delete(listener);
  };
}

/** Prepend a normalized case color to the session-wide recent list (max 12). */
function pushCaseRecent(hex: string): void {
  const norm = normalizeHex(hex);
  caseRecentCache = [norm, ...caseRecentCache.filter((c) => c !== norm)].slice(0, MAX_CASE_RECENT);
  for (const listener of caseRecentListeners) listener();
}

/**
 * Panel warna ala Photoshop: pemilih warna HSV (kotak saturasi/kecerahan +
 * slider hue yang bisa diseret), input HEX & RGB, palet cepat, bank warna
 * kustom yang tersimpan di localStorage, dan warna terbaru. Bisa diarahkan
 * ke warna kuas atau warna bodi casing.
 */
export function ColorPanel() {
  const { t } = useI18n();
  const {
    brushColor,
    setBrushColor,
    recentColors,
    caseColor,
    setCaseColor,
    brushColors,
    caseColors,
  } = useEditor();

  const [target, setTarget] = useState<Target>("brush");
  const activeColor = target === "brush" ? brushColor : caseColor;
  const activeHex = isHexColor(activeColor) ? normalizeHex(activeColor) : "#000000";

  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(activeHex));
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const [hexError, setHexError] = useState(false);
  // Per-channel text drafts so an RGB field can stay empty or partial while
  // the user is typing; null means "show the channel value of activeHex".
  const [rgbDrafts, setRgbDrafts] = useState<RgbDrafts>(EMPTY_RGB_DRAFTS);
  // Last color/target applied by this panel, used to tell external color
  // changes (swatch, eyedropper, undo, target switch) from our own edits.
  const rgbEditRef = useRef<{ target: Target; hex: string }>({
    target,
    hex: activeHex,
  });
  // Color produced by the in-progress RGB edit; recorded as recent once the
  // field commits on blur/Enter so intermediate keystrokes stay out of history.
  const rgbCommitRef = useRef<{ target: Target; hex: string } | null>(null);
  // Last color/target applied by this panel's HEX input, used to tell its own
  // live-apply edits from external color changes.
  const hexEditRef = useRef<{ target: Target; hex: string }>({
    target,
    hex: activeHex,
  });
  const bank = useSyncExternalStore(subscribeBank, getBankSnapshot, getBankServerSnapshot);
  const caseRecent = useSyncExternalStore(
    subscribeCaseRecent,
    getCaseRecentSnapshot,
    getCaseRecentServerSnapshot,
  );

  // Warna efektif: pakai state HSV lokal bila cocok dengan warna aktif,
  // selain itu turunkan dari warna aktif (swatch / eyedropper / ganti target).
  const effectiveHsv = useMemo<Hsv>(() => {
    if (hsvToHex(hsv.h, hsv.s, hsv.v) === activeHex) return hsv;
    const derived = hexToHsv(activeHex);
    return derived.s === 0 ? { ...derived, h: hsv.h } : derived;
  }, [activeHex, hsv]);

  const hsvRef = useRef(effectiveHsv);
  useEffect(() => {
    hsvRef.current = effectiveHsv;
  }, [effectiveHsv]);

  // Drop any in-progress RGB drafts when the active color or target changes
  // from outside this panel's RGB inputs.
  useEffect(() => {
    const last = rgbEditRef.current;
    if (last.target === target && last.hex === activeHex) return;
    setRgbDrafts(EMPTY_RGB_DRAFTS);
    rgbCommitRef.current = null;
  }, [activeHex, target]);

  // Drop any in-progress HEX draft when the target switches or the active
  // color changes from outside this panel's HEX input.
  useEffect(() => {
    const last = hexEditRef.current;
    if (last.target === target && last.hex === activeHex) return;
    setHexDraft(null);
    setHexError(false);
  }, [activeHex, target]);

  const svRef = useRef<HTMLDivElement | null>(null);
  const hueRef = useRef<HTMLDivElement | null>(null);
  const svDragging = useRef(false);
  const hueDragging = useRef(false);

  const applyColor = useCallback(
    (hex: string, recordRecent: boolean) => {
      const norm = normalizeHex(hex);
      if (target === "brush") {
        setBrushColor(norm, recordRecent);
      } else {
        setCaseColor(norm);
        if (recordRecent) {
          pushCaseRecent(norm);
        }
      }
    },
    [target, setBrushColor, setCaseColor],
  );

  const pushHsv = useCallback(
    (next: Hsv, recordRecent = false) => {
      hsvRef.current = next;
      setHsv(next);
      setHexDraft(null);
      setHexError(false);
      setRgbDrafts(EMPTY_RGB_DRAFTS);
      rgbCommitRef.current = null;
      applyColor(hsvToHex(next.h, next.s, next.v), recordRecent);
    },
    [applyColor],
  );

  const pick = useCallback(
    (color: string, recordRecent = true) => {
      if (!isHexColor(color)) return;
      const norm = normalizeHex(color);
      const next = hexToHsv(norm);
      const cur = hsvRef.current;
      const merged = next.s === 0 ? { ...next, h: cur.h } : next;
      hsvRef.current = merged;
      setHsv(merged);
      setHexDraft(null);
      setHexError(false);
      setRgbDrafts(EMPTY_RGB_DRAFTS);
      rgbCommitRef.current = null;
      applyColor(norm, recordRecent);
    },
    [applyColor],
  );

  /* ------------------------------ seret SV ------------------------------- */

  const updateFromSvEvent = (clientX: number, clientY: number) => {
    const el = svRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = clamp01((clientX - rect.left) / Math.max(1, rect.width));
    const v = 1 - clamp01((clientY - rect.top) / Math.max(1, rect.height));
    pushHsv({ h: hsvRef.current.h, s, v });
  };

  const onSvPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    svDragging.current = true;
    updateFromSvEvent(event.clientX, event.clientY);
  };
  const onSvPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!svDragging.current) return;
    updateFromSvEvent(event.clientX, event.clientY);
  };
  const endSvDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!svDragging.current) return;
    svDragging.current = false;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Pointer sudah dilepas.
    }
    applyColor(hsvToHex(hsvRef.current.h, hsvRef.current.s, hsvRef.current.v), true);
  };
  const onSvKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 0.1 : 0.02;
    const cur = hsvRef.current;
    let { s, v } = cur;
    if (event.key === "ArrowLeft") s = clamp01(s - step);
    else if (event.key === "ArrowRight") s = clamp01(s + step);
    else if (event.key === "ArrowUp") v = clamp01(v + step);
    else if (event.key === "ArrowDown") v = clamp01(v - step);
    else return;
    event.preventDefault();
    pushHsv({ h: cur.h, s, v }, true);
  };

  /* ------------------------------ seret hue ------------------------------ */

  const updateFromHueEvent = (clientX: number) => {
    const el = hueRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const h = clamp01((clientX - rect.left) / Math.max(1, rect.width)) * 360;
    pushHsv({ h, s: hsvRef.current.s, v: hsvRef.current.v });
  };

  const onHuePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    hueDragging.current = true;
    updateFromHueEvent(event.clientX);
  };
  const onHuePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!hueDragging.current) return;
    updateFromHueEvent(event.clientX);
  };
  const endHueDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!hueDragging.current) return;
    hueDragging.current = false;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Pointer sudah dilepas.
    }
    applyColor(hsvToHex(hsvRef.current.h, hsvRef.current.s, hsvRef.current.v), true);
  };
  const onHueKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 2;
    const cur = hsvRef.current;
    let h = cur.h;
    if (event.key === "ArrowLeft") h -= step;
    else if (event.key === "ArrowRight") h += step;
    else return;
    event.preventDefault();
    pushHsv({ h: ((h % 360) + 360) % 360, s: cur.s, v: cur.v }, true);
  };

  /* -------------------------- HEX & RGB input ---------------------------- */

  const onHexChange = (raw: string) => {
    rgbCommitRef.current = null;
    setHexDraft(raw);
    setHexError(false);
    const candidate = raw.startsWith("#") ? raw : `#${raw}`;
    if (isHexColor(candidate)) {
      const norm = normalizeHex(candidate);
      // Record our own live-apply edit so the external-change effect keeps
      // the draft while the user is typing.
      hexEditRef.current = { target, hex: norm };
      applyColor(norm, false);
    }
  };

  const commitHex = () => {
    if (hexDraft === null) return;
    const candidate = hexDraft.startsWith("#") ? hexDraft : `#${hexDraft}`;
    if (!isHexColor(candidate)) {
      setHexError(true);
      return;
    }
    const norm = normalizeHex(candidate);
    rgbCommitRef.current = null;
    setHexDraft(null);
    setHexError(false);
    hexEditRef.current = { target, hex: norm };
    applyColor(norm, true);
  };

  const rgb = hexToRgb(activeHex);

  const clearRgbDraft = (channel: RgbChannel) => {
    setRgbDrafts((prev) => (prev[channel] === null ? prev : { ...prev, [channel]: null }));
  };

  const onRgbChange = (channel: RgbChannel, raw: string) => {
    // Keep the raw text as a draft so clearing or partially typing a value
    // never snaps back to the derived channel value mid-edit.
    setRgbDrafts((prev) => ({ ...prev, [channel]: raw }));
    if (raw.trim() === "") return;
    const value = Number(raw);
    if (!Number.isFinite(value)) return;
    const clamped = Math.max(0, Math.min(255, Math.round(value)));
    const nextRgb = { ...rgb, [channel]: clamped };
    const norm = rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b);
    const next = hexToHsv(norm);
    const cur = hsvRef.current;
    const merged = next.s === 0 ? { ...next, h: cur.h } : next;
    hsvRef.current = merged;
    setHsv(merged);
    setHexDraft(null);
    setHexError(false);
    // Record our own edit so the external-change effect keeps other drafts.
    rgbEditRef.current = { target, hex: norm };
    rgbCommitRef.current = { target, hex: norm };
    // Live preview during typing must not record intermediate colors as recent.
    applyColor(norm, false);
    // Once the derived channel matches what the user typed, drop the draft so
    // the field shows the canonical value (e.g. "300" -> "255", "05" -> "5").
    if (String(hexToRgb(norm)[channel]) === raw.trim()) {
      clearRgbDraft(channel);
    }
  };

  const commitRgb = (channel: RgbChannel) => {
    clearRgbDraft(channel);
    const pending = rgbCommitRef.current;
    rgbCommitRef.current = null;
    if (!pending || pending.target !== target) return;
    // Apply the final color once; this records exactly one recent entry.
    applyColor(pending.hex, true);
  };

  const onRgbKeyDown = (channel: RgbChannel, event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" && event.key !== "Escape") return;
    // Keep Escape/Enter local to the field instead of closing tablet drawers.
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Enter") {
      commitRgb(channel);
      return;
    }
    rgbCommitRef.current = null;
    clearRgbDraft(channel);
  };

  /* ------------------------------- bank warna ---------------------------- */

  const addToBank = () => {
    const norm = activeHex;
    if (bank.includes(norm)) return;
    persistBank([norm, ...bank].slice(0, MAX_BANK));
  };
  const removeFromBank = (color: string) => {
    persistBank(bank.filter((c) => c !== color));
  };

  const presets = target === "brush" ? brushColors : caseColors.map((item) => item.value);
  const recent = target === "brush" ? recentColors : caseRecent;
  const targetLabel = t(target === "brush" ? "tools.colorPanel.brush" : "tools.colorPanel.case");
  const hexValue = hexDraft ?? activeHex;

  return (
    <Panel title={t("tools.color")} className="space-y-3">
      {/* Target warna: kuas atau bodi casing */}
      <div>
        <div className="text-label mb-1.5">{t("tools.colorPanel.target")}</div>
        <div className="segmented w-full" role="group" aria-label={t("tools.colorPanel.target")}>
          {(["brush", "case"] as const).map((item) => (
            <button
              key={item}
              type="button"
              className="segmented-item"
              data-active={target === item}
              aria-pressed={target === item}
              onClick={() => {
                setRgbDrafts(EMPTY_RGB_DRAFTS);
                rgbCommitRef.current = null;
                setHexDraft(null);
                setHexError(false);
                setTarget(item);
              }}
            >
              {t(item === "brush" ? "tools.colorPanel.brush" : "tools.colorPanel.case")}
            </button>
          ))}
        </div>
      </div>

      {/* Kotak saturasi & kecerahan (bisa diseret) */}
      <div
        ref={svRef}
        role="slider"
        tabIndex={0}
        aria-label={`${t("tools.colorPanel.sv")} (${targetLabel})`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(effectiveHsv.v * 100)}
        aria-valuetext={activeHex}
        onPointerDown={onSvPointerDown}
        onPointerMove={onSvPointerMove}
        onPointerUp={endSvDrag}
        onPointerCancel={endSvDrag}
        onKeyDown={onSvKeyDown}
        className="relative h-32 w-full cursor-crosshair touch-none overflow-hidden rounded-xl border border-line-strong shadow-inner select-none"
        style={{ backgroundColor: `hsl(${effectiveHsv.h} 100% 50%)` }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, #000, rgba(0,0,0,0)), linear-gradient(to right, #fff, rgba(255,255,255,0))",
          }}
        />
        <span
          className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)]"
          style={{
            left: `${effectiveHsv.s * 100}%`,
            top: `${(1 - effectiveHsv.v) * 100}%`,
            backgroundColor: activeHex,
          }}
        />
      </div>

      {/* Slider hue (bisa diseret) */}
      <div
        ref={hueRef}
        role="slider"
        tabIndex={0}
        aria-label={t("tools.colorPanel.hue")}
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(effectiveHsv.h)}
        onPointerDown={onHuePointerDown}
        onPointerMove={onHuePointerMove}
        onPointerUp={endHueDrag}
        onPointerCancel={endHueDrag}
        onKeyDown={onHueKeyDown}
        className="relative h-4 w-full cursor-pointer touch-none rounded-full border border-line-strong select-none"
        style={{
          background:
            "linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)",
        }}
      >
        <span
          className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)]"
          style={{
            left: `${(effectiveHsv.h / 360) * 100}%`,
            backgroundColor: `hsl(${effectiveHsv.h} 100% 50%)`,
          }}
        />
      </div>

      {/* Chip warna + input HEX */}
      <div className="flex items-center gap-2">
        <span
          className="h-9 w-9 shrink-0 rounded-lg border border-line-strong shadow-inner"
          style={{ backgroundColor: activeHex }}
          title={activeHex}
          aria-hidden="true"
        />
        <label
          className={`flex min-w-0 flex-1 items-center rounded-lg border bg-surface px-2 py-1.5 transition focus-within:border-accent ${
            hexError ? "border-rose-500" : "border-line"
          }`}
        >
          <input
            type="text"
            value={hexValue}
            onChange={(event) => onHexChange(event.target.value)}
            onBlur={commitHex}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commitHex();
              } else if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                setHexDraft(null);
                setHexError(false);
              }
            }}
            maxLength={9}
            spellCheck={false}
            autoComplete="off"
            aria-label={t("tools.colorPanel.hex")}
            aria-invalid={hexError}
            placeholder="#ff4d8d"
            className="min-w-0 flex-1 bg-transparent font-mono text-[11px] text-ink uppercase outline-none placeholder:text-ink-faint placeholder:normal-case"
          />
        </label>
      </div>

      {/* Input RGB */}
      <div className="grid grid-cols-3 gap-1.5">
        {(["r", "g", "b"] as const).map((channel) => (
          <label
            key={channel}
            className="flex items-center gap-1 rounded-lg border border-line bg-surface px-1.5 py-1 focus-within:border-accent"
          >
            <span className="text-[10px] font-semibold text-ink-faint uppercase">{channel}</span>
            <input
              type="number"
              min={0}
              max={255}
              value={rgbDrafts[channel] ?? String(rgb[channel])}
              onChange={(event) => onRgbChange(channel, event.target.value)}
              onBlur={() => commitRgb(channel)}
              onKeyDown={(event) => onRgbKeyDown(channel, event)}
              aria-label={`${t("tools.colorPanel.rgb")} ${channel.toUpperCase()}`}
              className="w-full min-w-0 [appearance:textfield] bg-transparent text-right font-mono text-[11px] text-ink outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
          </label>
        ))}
      </div>

      {/* Palet cepat */}
      <div>
        <div className="text-label mb-1.5">{t("tools.colorPanel.palette")}</div>
        <div className="flex flex-wrap gap-1.5">
          {presets.map((color) => (
            <Swatch
              key={color}
              color={color}
              active={activeHex === normalizeHex(color)}
              onClick={() => pick(color)}
              size="h-6 w-6"
            />
          ))}
        </div>
      </div>

      {/* Bank warna kustom (tersimpan) */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-label">{t("tools.colorPanel.bank")}</span>
          <button
            type="button"
            onClick={addToBank}
            disabled={bank.includes(activeHex)}
            title={t("tools.colorPanel.save")}
            aria-label={t("tools.colorPanel.save")}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-line bg-surface text-sm leading-none text-ink-soft transition hover:border-line-strong hover:bg-accent-soft hover:text-ink disabled:pointer-events-none disabled:opacity-35"
          >
            +
          </button>
        </div>
        {bank.length === 0 ? (
          <p className="text-[10px] leading-relaxed text-ink-faint">
            {t("tools.colorPanel.bankEmpty")}
          </p>
        ) : (
          <div className="flex flex-wrap gap-1">
            {bank.map((color) => (
              // Each cell reserves 8px of top/right padding for its own 24px
              // remove button, so sibling cell hit areas never overlap.
              <span key={color} className="relative inline-flex shrink-0 pt-2 pr-2">
                <Swatch
                  color={color}
                  active={activeHex === color}
                  onClick={() => pick(color)}
                  size="h-7 w-7"
                />
                <button
                  type="button"
                  onClick={() => removeFromBank(color)}
                  title={t("tools.colorPanel.remove")}
                  aria-label={`${t("tools.colorPanel.remove")} ${color}`}
                  className="group absolute top-0 right-0 flex h-6 w-6 items-center justify-center rounded-full"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-line-strong bg-panel-strong text-[9px] leading-none text-ink-soft shadow-sm transition group-hover:bg-rose-500 group-hover:text-white"
                  >
                    ×
                  </span>
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Warna terbaru */}
      {recent.length > 0 && (
        <div>
          <div className="text-label mb-1.5">{t("tools.recent")}</div>
          <div className="flex flex-wrap gap-1.5">
            {recent.map((color) => (
              <Swatch
                key={color}
                color={color}
                active={activeHex === normalizeHex(color)}
                onClick={() => pick(color)}
                size="h-6 w-6"
              />
            ))}
          </div>
        </div>
      )}

      <p className="text-[10px] leading-relaxed text-ink-faint">{t("tools.colorPanel.tip")}</p>
    </Panel>
  );
}
