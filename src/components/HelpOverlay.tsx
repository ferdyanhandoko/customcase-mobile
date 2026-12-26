"use client";

import { useI18n } from "@/lib/i18n";
import { BrushIcon, MouseIcon, RotateCcwIcon, ZoomInIcon } from "./icons";
import { Modal } from "./ui";

/** Daftar gestur sentuh/mouse di overlay bantuan. */
const GESTURES = [
  { key: "shell.help.gesture.paint", Icon: BrushIcon },
  { key: "shell.help.gesture.orbit", Icon: RotateCcwIcon },
  { key: "shell.help.gesture.mouse", Icon: MouseIcon },
  { key: "shell.help.gesture.wheel", Icon: ZoomInIcon },
] as const;

/**
 * Daftar pintasan keyboard — teks tombolnya netral bahasa, hanya
 * deskripsinya yang diterjemahkan.
 */
const SHORTCUTS = [
  { descKey: "shell.help.desc.move", keys: ["V"] },
  { descKey: "shell.help.desc.brush", keys: ["B"] },
  { descKey: "shell.help.desc.spray", keys: ["S"] },
  { descKey: "shell.help.desc.smudge", keys: ["U"] },
  { descKey: "shell.help.desc.blur", keys: ["K"] },
  { descKey: "shell.help.desc.eraser", keys: ["E"] },
  { descKey: "shell.help.desc.fill", keys: ["F"] },
  { descKey: "shell.help.desc.picker", keys: ["I"] },
  { descKey: "shell.help.desc.line", keys: ["L"] },
  { descKey: "shell.help.desc.rect", keys: ["R"] },
  { descKey: "shell.help.desc.ellipse", keys: ["O"] },
  { descKey: "shell.help.desc.undo", keys: ["Ctrl+Z"] },
  { descKey: "shell.help.desc.redo", keys: ["Ctrl+Shift+Z", "Ctrl+Y"] },
  { descKey: "shell.help.desc.grid", keys: ["G"] },
  { descKey: "shell.help.desc.zoom", keys: ["+", "-"] },
  { descKey: "shell.help.desc.resetView", keys: ["0"] },
] as const;

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="rounded-md border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-soft">
      {children}
    </kbd>
  );
}

/**
 * Modal panduan: gestur di viewport dan pintasan keyboard global.
 */
export function HelpOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("shell.help.title")}
      size="md"
      closeLabel={t("shell.common.close")}
    >
      <div className="space-y-5">
        {/* Gestur */}
        <section>
          <h3 className="text-label mb-2">{t("shell.help.section.gestures")}</h3>
          <ul className="space-y-2">
            {GESTURES.map(({ key, Icon }) => (
              <li
                key={key}
                className="flex items-start gap-2.5 rounded-xl border border-line bg-surface px-3 py-2.5"
              >
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <span className="text-xs leading-relaxed text-ink-soft">{t(key)}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Pintasan keyboard */}
        <section>
          <h3 className="text-label mb-2">{t("shell.help.section.shortcuts")}</h3>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
            {SHORTCUTS.map((shortcut) => (
              <li
                key={shortcut.descKey}
                className="flex items-center justify-between gap-4 px-3 py-2"
              >
                <span className="text-xs text-ink-soft">{t(shortcut.descKey)}</span>
                <span className="flex shrink-0 items-center gap-1">
                  {shortcut.keys.map((key) => (
                    <Kbd key={key}>{key}</Kbd>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Modal>
  );
}
