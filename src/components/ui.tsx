"use client";

import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { useEffect, useRef, type HTMLAttributes, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { XIcon } from "./icons";

/* --------------------------------- Panel ---------------------------------- */

export function Panel({
  title,
  action,
  children,
  className = "",
  ...rest
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
} & Omit<HTMLAttributes<HTMLElement>, "title">) {
  return (
    <section {...rest} className={`panel-card p-4 ${className}`}>
      <header className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-label">{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}

/* --------------------------------- Slider --------------------------------- */

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = "",
  onChange,
  onCommit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (value: number) => void;
  onCommit?: () => void;
}) {
  const startValueRef = useRef(value);
  const latestValueRef = useRef(value);

  function commitIfChanged() {
    if (latestValueRef.current === startValueRef.current) return;
    startValueRef.current = latestValueRef.current;
    onCommit?.();
  }

  function beginChange() {
    startValueRef.current = value;
    latestValueRef.current = value;
  }

  return (
    <label className="block select-none">
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="text-[11px] font-medium text-ink-soft">{label}</span>
        <span className="font-mono text-[11px] text-ink-faint tabular-nums">
          {Math.round(value * 100) / 100}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value);
          latestValueRef.current = next;
          onChange(next);
        }}
        onPointerDown={beginChange}
        onPointerUp={commitIfChanged}
        onKeyDown={beginChange}
        onKeyUp={commitIfChanged}
        className="range-accent"
      />
    </label>
  );
}

/* ----------------------------- SegmentedButton ---------------------------- */

export function SegmentedButton({
  active,
  children,
  onClick,
  title,
}: {
  active: boolean;
  children: ReactNode;
  onClick: () => void;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={`flex h-8 flex-1 items-center justify-center rounded-lg px-2 text-[11px] font-medium transition ${
        active
          ? "bg-accent text-on-accent shadow-sm"
          : "text-ink-faint hover:bg-surface hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

/* --------------------------------- Toggle --------------------------------- */

export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-xl px-1 py-1.5 text-left transition hover:bg-surface"
    >
      <span className="text-xs text-ink-soft">{label}</span>
      <span
        className={`relative h-5 w-9 shrink-0 rounded-full transition ${
          checked ? "bg-accent" : "bg-line-strong"
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-on-accent transition-all ${
            checked ? "left-[18px]" : "left-0.5"
          }`}
        />
      </span>
    </button>
  );
}

/* --------------------------------- Swatch --------------------------------- */

export function Swatch({
  color,
  active,
  onClick,
  size = "h-7 w-7",
}: {
  color: string;
  active?: boolean;
  onClick: () => void;
  size?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={color}
      aria-label={color}
      aria-pressed={active}
      style={{ backgroundColor: color }}
      className={`${size} shrink-0 rounded-full ring-1 ring-line-strong transition ring-inset hover:scale-110 ${
        active ? "outline outline-2 outline-offset-2 outline-accent" : ""
      }`}
    />
  );
}

/* ------------------------------- IconButton ------------------------------- */

export function IconButton({
  label,
  onClick,
  children,
  className = "",
  disabled = false,
  title,
}: {
  /** Teks untuk aria-label & tooltip default. */
  label: string;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={title ?? label}
      className={`icon-btn shrink-0 ${className}`}
    >
      {children}
    </button>
  );
}

/* ----------------------- Perilaku dialog bersama -------------------------- */

/** Jumlah dialog terbuka; kunci scroll body hanya dilepas saat nol. */
let openDialogCount = 0;

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Perilaku dialog sederhana: Esc menutup, fokus masuk ke elemen pertama,
 * Tab berputar di dalam dialog, fokus dikembalikan saat menutup,
 * dan scroll body dikunci selama dialog terbuka.
 */
export function useDialogBehavior(
  open: boolean,
  onClose: () => void,
  panelRef: RefObject<HTMLElement | null>,
) {
  // Simpan callback di ref supaya listener tidak dipasang ulang tiap render.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const panel = panelRef.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const focusables = panel?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
    const first = focusables && focusables.length > 0 ? focusables[0] : null;
    (first ?? panel)?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Tab" || !panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      const active = document.activeElement;
      // The panel itself has tabIndex=-1. Treat focus on the panel as both the
      // start and end boundary so Shift+Tab enters the list instead of
      // escaping to the background (panel.contains(panel) is true).
      const atPanel = active === panel;
      if (event.shiftKey) {
        if (atPanel || active === firstItem || !panel.contains(active)) {
          event.preventDefault();
          lastItem.focus();
        }
      } else if (atPanel || active === lastItem || !panel.contains(active)) {
        event.preventDefault();
        firstItem.focus();
      }
    }

    // Escape is handled in the bubble phase so local input handlers (e.g.
    // ColorPanel RGB/HEX fields) can cancel it with preventDefault() before
    // the dialog closes. Tab trapping stays in the capture phase.
    function onDocumentKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.stopPropagation();
      onCloseRef.current();
    }

    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("keydown", onDocumentKeyDown);
    if (openDialogCount === 0) document.body.style.overflow = "hidden";
    openDialogCount += 1;

    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("keydown", onDocumentKeyDown);
      openDialogCount -= 1;
      if (openDialogCount === 0) document.body.style.overflow = "";
      previous?.focus();
    };
  }, [open, panelRef]);
}

/* ---------------------------------- Modal --------------------------------- */

export function Modal({
  open,
  onClose,
  title,
  children,
  size = "md",
  closeLabel,
}: {
  open: boolean;
  onClose: () => void;
  /** Judul dialog, sekaligus aria-label. */
  title: string;
  children: ReactNode;
  size?: "sm" | "md";
  /** Label tombol tutup (default: pakai judul). */
  closeLabel?: string;
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  useDialogBehavior(open, onClose, panelRef);

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[85] flex items-center justify-center p-4">
          <motion.button
            type="button"
            tabIndex={-1}
            aria-label={closeLabel ?? title}
            className="absolute inset-0 cursor-default bg-black/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            className={`panel-card relative flex max-h-[85dvh] w-full flex-col overflow-hidden focus:outline-none ${
              size === "sm" ? "max-w-sm" : "max-w-lg"
            }`}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-3">
              <h2 className="text-sm font-semibold text-ink">{title}</h2>
              <IconButton label={closeLabel ?? title} onClick={onClose}>
                <XIcon className="h-4 w-4" />
              </IconButton>
            </header>
            <div className="overflow-y-auto px-5 py-4">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ---------------------------------- Drawer -------------------------------- */

/**
 * Bottom-sheet bergaya mobile: muncul dari bawah, bisa diseret ke bawah
 * untuk menutup, memakai safe-area, dan tinggi maksimum 68dvh.
 */
export function Drawer({
  open,
  onClose,
  title,
  children,
  closeLabel,
}: {
  open: boolean;
  onClose: () => void;
  /** Judul sheet, sekaligus aria-label. */
  title: string;
  children: ReactNode;
  /** Label tombol tutup (default: pakai judul). */
  closeLabel?: string;
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragControls = useDragControls();
  useDialogBehavior(open, onClose, panelRef);

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80]">
          <motion.button
            type="button"
            tabIndex={-1}
            aria-label={closeLabel ?? title}
            className="absolute inset-0 cursor-default bg-black/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            className="absolute inset-x-0 bottom-0 flex max-h-[68dvh] flex-col rounded-t-3xl border-t border-line bg-panel-strong shadow-2xl backdrop-blur-xl focus:outline-none"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 340 }}
            drag="y"
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            dragMomentum={false}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 650) onClose();
            }}
          >
            <div
              className="mx-auto flex h-8 w-24 shrink-0 touch-none items-center justify-center"
              aria-hidden="true"
              onPointerDown={(event) => {
                event.preventDefault();
                dragControls.start(event);
              }}
            >
              <div className="h-1.5 w-10 rounded-full bg-line-strong" />
            </div>
            <header className="flex shrink-0 items-center justify-between gap-3 px-5 pt-1 pb-2">
              <h2 className="text-sm font-semibold text-ink">{title}</h2>
              <IconButton label={closeLabel ?? title} onClick={onClose}>
                <XIcon className="h-4 w-4" />
              </IconButton>
            </header>
            <div className="flex-1 overflow-y-auto px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
