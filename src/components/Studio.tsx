"use client";

import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PaintEngine } from "@/lib/paint-engine";
import { ViewState } from "@/lib/view-state";
import { EditorProvider, useEditor } from "@/lib/editor-context";
import { useI18n } from "@/lib/i18n";
import { useSettings } from "@/lib/settings";
import { AppProviders } from "./providers";
import { DraftAutosave } from "./DraftAutosave";
import { ExportDialog } from "./ExportDialog";
import { HelpOverlay } from "./HelpOverlay";
import { MobileNav, type MobileTabId } from "./MobileNav";
import { TutorialOverlay, TutorialTriggers } from "./TutorialOverlay";
import { SettingsPanel } from "./SettingsPanel";
import { TopBar } from "./TopBar";
import { Viewport3D } from "./Viewport3D";
import { VariantPicker } from "./VariantPicker";
import { PaintToolbar } from "./PaintToolbar";
import { LayerPanel } from "./LayerPanel";
import { ColorPanel } from "./ColorPanel";
import { PrintAreaEditor } from "./PrintAreaEditor";
import { ViewControls } from "./ViewControls";
import { ProjectPanel } from "./ProjectPanel";
import { StickerPanel } from "./StickerPanel";
import { Drawer, Panel, useDialogBehavior } from "./ui";
import { CANVAS, VIEW } from "@/lib/constants";
import type { ToolId } from "@/lib/types";

/** Pemetaan tab mobile -> kunci judul sheet. */
const TAB_TITLE_KEYS: Record<MobileTabId, string> = {
  casing: "shell.nav.casing",
  color: "shell.nav.color",
  layers: "shell.nav.layers",
  sticker: "shell.nav.sticker",
  view: "shell.nav.view",
};

export function Studio() {
  // Provider global (tema > i18n > pengaturan > toast) membungkus seluruh studio.
  return (
    <AppProviders>
      <StudioBoot />
    </AppProviders>
  );
}

/**
 * Inisialisasi layanan di luar React: engine lukis & state kamera.
 * Studio dimuat client-only (dynamic, ssr: false) di page.tsx sehingga
 * konstruktor yang memakai canvas aman dipanggil saat render pertama.
 */
function StudioBoot() {
  const { settings } = useSettings();
  const [services] = useState(() => ({
    engine: new PaintEngine(CANVAS.width, CANVAS.height),
    viewState: new ViewState(),
  }));
  const disposeTimerRef = useRef<number | null>(null);

  /**
   * Dispose the paint engine when the studio really unmounts. The engine is
   * created in a useState initializer, so React 19 StrictMode's dev-only
   * mount -> cleanup -> effect re-run cycle does not re-create it; disposing
   * synchronously in cleanup would leave the re-attached tree with a dead
   * engine. Dispose on the next task instead and cancel that timer when the
   * effect mounts again before it fires.
   */
  useEffect(() => {
    if (disposeTimerRef.current !== null) {
      window.clearTimeout(disposeTimerRef.current);
      disposeTimerRef.current = null;
    }
    const engine = services.engine;
    return () => {
      disposeTimerRef.current = window.setTimeout(() => {
        disposeTimerRef.current = null;
        engine.dispose();
      }, 0);
    };
  }, [services]);

  return (
    <EditorProvider engine={services.engine} viewState={services.viewState}>
      <MotionConfig reducedMotion={settings.reduceMotion ? "always" : "user"}>
        <StudioShell />
      </MotionConfig>
    </EditorProvider>
  );
}

/* ------------------------------ isi kolom kiri ---------------------------- */

/** Panel desain di kiri (ala panel aset Photoshop): casing, stiker, proyek. */
function LeftPanels() {
  return (
    <>
      <VariantPicker />
      <StickerPanel />
      <ProjectPanel />
    </>
  );
}

/* ------------------------------ isi kolom kanan --------------------------- */

/** Panel "Area Cetak": editor 2D + kontrol tampilan, tanpa duplikasi. */
function PrintAreaPanel() {
  const { t } = useI18n();
  return (
    <Panel title={t("shell.panel.printArea")}>
      <div className="h-60 min-h-[210px]">
        <PrintAreaEditor />
      </div>
      <div className="my-3 h-px bg-line" aria-hidden="true" />
      <ViewControls />
    </Panel>
  );
}

/**
 * Panel kanan ala Photoshop: layer, pemilih warna (color bank), lalu area
 * cetak 2D + kontrol tampilan.
 */
function RightPanels() {
  return (
    <>
      <LayerPanel />
      <ColorPanel />
      <PrintAreaPanel />
    </>
  );
}

/* ------------------------------ sheet mobile ------------------------------ */

function ViewSheetContent() {
  const { t } = useI18n();
  return (
    <div className="space-y-4">
      <div className="h-[40dvh] min-h-[220px] rounded-2xl border border-line bg-surface p-1.5">
        <PrintAreaEditor />
      </div>
      <Panel title={t("shell.panel.view")}>
        <ViewControls />
      </Panel>
    </div>
  );
}

function MobileSheetContent({ tab }: { tab: MobileTabId }) {
  if (tab === "casing") {
    return (
      <div className="space-y-4">
        <VariantPicker />
        <ProjectPanel />
      </div>
    );
  }
  if (tab === "color") return <ColorPanel />;
  if (tab === "layers") return <LayerPanel />;
  if (tab === "sticker") return <StickerPanel />;
  return <ViewSheetContent />;
}

function MobileSheet({ tab, onClose }: { tab: MobileTabId | null; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <Drawer
      open={tab !== null}
      onClose={onClose}
      title={tab ? t(TAB_TITLE_KEYS[tab]) : ""}
      closeLabel={t("shell.common.close")}
    >
      {tab ? <MobileSheetContent tab={tab} /> : null}
    </Drawer>
  );
}

/* ----------------------------- drawer tablet ------------------------------ */

/**
 * Drawer samping untuk tata letak tablet (768-1279px). Memakai perilaku dialog
 * bersama: fokus masuk ke drawer, Tab berputar di dalamnya, Esc menutup, dan
 * fokus kembali ke tombol pemicu saat ditutup.
 */
function TabletDrawer({
  open,
  side,
  label,
  onClose,
  children,
}: {
  open: boolean;
  side: "left" | "right";
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useI18n();
  const panelRef = useRef<HTMLElement | null>(null);
  useDialogBehavior(open, onClose, panelRef);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] hidden md:block xl:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          <button
            type="button"
            tabIndex={-1}
            aria-label={t("shell.common.close")}
            className="absolute inset-0 cursor-default bg-black/45 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            className={`absolute inset-y-0 flex flex-col gap-4 overflow-y-auto bg-panel-strong px-3 py-4 shadow-2xl backdrop-blur-xl focus:outline-none ${
              side === "left"
                ? "left-0 w-80 max-w-[86vw] border-r border-line"
                : "right-0 w-[22rem] max-w-[90vw] border-l border-line"
            }`}
            initial={{ x: side === "left" ? "-100%" : "100%" }}
            animate={{ x: 0 }}
            exit={{ x: side === "left" ? "-100%" : "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 340 }}
          >
            {children}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* --------------------------- pintasan keyboard ----------------------------- */

/** Alat yang dipetakan ke tombol huruf. */
const TOOL_KEYS: Record<string, ToolId> = {
  v: "move",
  b: "brush",
  s: "spray",
  u: "smudge",
  k: "blur",
  e: "eraser",
  f: "fill",
  i: "picker",
  l: "line",
  r: "rect",
  o: "ellipse",
};

/** Input types that do not take typed text, so letter shortcuts stay available. */
const NON_TEXT_INPUTS = new Set(["range", "color", "checkbox", "radio", "button", "file"]);

/** Whether a key press belongs to a field the user is typing or selecting in. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLInputElement) return !NON_TEXT_INPUTS.has(target.type);
  return target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable;
}

/**
 * Pintasan global studio (satu-satunya tempat shortcut didaftarkan):
 * V/B/S/U/K/E/F/I/L/R/O ganti alat, Ctrl+Z & Ctrl+Shift+Z/Ctrl+Y undo/redo,
 * G toggle grid, +/- zoom, 0 reset kamera.
 */
function KeyboardShortcuts({ enabled }: { enabled: boolean }) {
  const editor = useEditor();

  useEffect(() => {
    if (!enabled) return;

    function onKeyDown(event: KeyboardEvent) {
      if (isTypingTarget(event.target) || event.isComposing) return;

      const mod = event.ctrlKey || event.metaKey;
      const key = event.key.toLowerCase();

      if (mod && key === "z") {
        event.preventDefault();
        if (event.shiftKey) editor.redo();
        else editor.undo();
        return;
      }
      if (mod && key === "y") {
        event.preventDefault();
        editor.redo();
        return;
      }
      if (mod || event.altKey) return;

      const tool = TOOL_KEYS[key];
      if (tool) {
        editor.setTool(tool);
        return;
      }
      switch (key) {
        case "g":
          editor.toggleGrid();
          break;
        case "+":
        case "=":
          editor.setZoom(editor.zoom / VIEW.zoomStep);
          break;
        case "-":
        case "_":
          editor.setZoom(editor.zoom * VIEW.zoomStep);
          break;
        case "0":
          editor.viewState.reset();
          break;
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editor, enabled]);

  return null;
}

/** Petunjuk gestur di bawah viewport; berubah saat alat "move" aktif. */
function ViewportHint() {
  const { t } = useI18n();
  const { tool } = useEditor();
  const pill =
    "rounded-full border border-line bg-panel-strong/85 px-4 py-2 text-center text-[11px] font-medium text-ink-soft shadow-sm backdrop-blur-md";

  if (tool === "move") {
    return <div className={pill}>{t("shell.hint.move")}</div>;
  }

  if (tool === "line" || tool === "rect" || tool === "ellipse") {
    return <div className={pill}>{t("shell.hint.shape")}</div>;
  }

  if (tool === "spray" || tool === "smudge" || tool === "blur") {
    return <div className={pill}>{t("shell.hint.effect")}</div>;
  }

  return (
    <>
      <div className={`${pill} xl:hidden`}>{t("shell.hint.touch")}</div>
      <div className={`${pill} hidden xl:block`}>{t("shell.hint.mouse")}</div>
    </>
  );
}

/* --------------------------------- shell ---------------------------------- */

function StudioShell() {
  const { t } = useI18n();
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<MobileTabId | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  // Drawer tablet (768-1279px) hanya disembunyikan lewat CSS di luar rentang
  // tersebut. Tutup state-nya saat breakpoint berubah agar pintasan keyboard
  // tidak terkunci; state awal memang selalu tertutup.
  useEffect(() => {
    const md = window.matchMedia("(min-width: 768px)");
    const xl = window.matchMedia("(min-width: 1280px)");
    function syncTabletRange() {
      if (!md.matches || xl.matches) {
        setLeftDrawerOpen(false);
        setRightDrawerOpen(false);
      }
    }
    md.addEventListener("change", syncTabletRange);
    xl.addEventListener("change", syncTabletRange);
    return () => {
      md.removeEventListener("change", syncTabletRange);
      xl.removeEventListener("change", syncTabletRange);
    };
  }, []);

  // Pintasan dimatikan saat ada overlay agar tidak mengubah state "di baliknya".
  const shortcutsEnabled =
    !settingsOpen &&
    !helpOpen &&
    !exportOpen &&
    !leftDrawerOpen &&
    !rightDrawerOpen &&
    activeTab === null;

  const toggleLeftDrawer = () => {
    setRightDrawerOpen(false);
    setLeftDrawerOpen((open) => !open);
  };
  const toggleRightDrawer = () => {
    setLeftDrawerOpen(false);
    setRightDrawerOpen((open) => !open);
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-gradient-to-b from-studio-a to-studio-b pb-[calc(4rem+env(safe-area-inset-bottom))] text-ink md:pb-0">
      <TopBar
        leftDrawerOpen={leftDrawerOpen}
        onToggleLeftDrawer={toggleLeftDrawer}
        rightDrawerOpen={rightDrawerOpen}
        onToggleRightDrawer={toggleRightDrawer}
        onOpenHelp={() => setHelpOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenExport={() => setExportOpen(true)}
      />

      {/* Toolbar atas ala Photoshop: semua alat lukis & opsi kontekstual */}
      <PaintToolbar />

      <main className="flex flex-1 overflow-hidden">
        {/* Kolom kiri desktop (>=1280px): casing, stiker, proyek */}
        <aside className="hidden w-72 shrink-0 flex-col gap-4 overflow-y-auto border-r border-line px-3 py-4 xl:flex">
          <LeftPanels />
        </aside>

        {/* Tengah: viewport 3D + petunjuk gestur */}
        <section data-tour="workspace" className="relative flex min-w-0 flex-1 flex-col">
          <Viewport3D />
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center px-4">
            <ViewportHint />
          </div>
        </section>

        {/* Kolom kanan desktop (>=1280px): layer + warna + area cetak */}
        <aside className="hidden w-[21rem] shrink-0 flex-col gap-4 overflow-y-auto border-l border-line px-3 py-4 xl:flex">
          <RightPanels />
        </aside>
      </main>

      {/* Drawer kiri untuk tablet (768-1279px): panel desain */}
      <TabletDrawer
        open={leftDrawerOpen}
        side="left"
        label={t("shell.menu.open")}
        onClose={() => setLeftDrawerOpen(false)}
      >
        <LeftPanels />
      </TabletDrawer>

      {/* Drawer kanan untuk tablet (768-1279px): layer, warna, area cetak */}
      <TabletDrawer
        open={rightDrawerOpen}
        side="right"
        label={t("shell.panel.right.title")}
        onClose={() => setRightDrawerOpen(false)}
      >
        <RightPanels />
      </TabletDrawer>

      {/* Navigasi & sheet mobile (<768px) */}
      <MobileNav active={activeTab} onSelect={setActiveTab} />
      <MobileSheet tab={activeTab} onClose={() => setActiveTab(null)} />

      {/* Modal global */}
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <HelpOverlay open={helpOpen} onClose={() => setHelpOpen(false)} />
      <ExportDialog open={exportOpen} onClose={() => setExportOpen(false)} />

      <KeyboardShortcuts enabled={shortcutsEnabled} />
      <DraftAutosave />
      <TutorialTriggers />
      <TutorialOverlay />
    </div>
  );
}
