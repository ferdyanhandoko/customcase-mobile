"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type TutorialTipId =
  "workspace" | "brush" | "eraser" | "fill" | "picker" | "shape" | "transform" | "export";

export type TutorialTip = {
  id: TutorialTipId;
  titleKey: string;
  bodyKey: string;
  /** CSS selectors; the first visible target is highlighted. */
  targets: string[];
};

export const TUTORIAL_TIPS: Record<TutorialTipId, TutorialTip> = {
  workspace: {
    id: "workspace",
    titleKey: "tutorial.workspace.title",
    bodyKey: "tutorial.workspace.body",
    targets: ['[data-tour="workspace"]'],
  },
  brush: {
    id: "brush",
    titleKey: "tutorial.brush.title",
    bodyKey: "tutorial.brush.body",
    targets: ['[data-tour="tool-brush"]'],
  },
  eraser: {
    id: "eraser",
    titleKey: "tutorial.eraser.title",
    bodyKey: "tutorial.eraser.body",
    targets: ['[data-tour="tool-eraser"]'],
  },
  fill: {
    id: "fill",
    titleKey: "tutorial.fill.title",
    bodyKey: "tutorial.fill.body",
    targets: ['[data-tour="tool-fill"]'],
  },
  picker: {
    id: "picker",
    titleKey: "tutorial.picker.title",
    bodyKey: "tutorial.picker.body",
    targets: ['[data-tour="tool-picker"]'],
  },
  shape: {
    id: "shape",
    titleKey: "tutorial.shape.title",
    bodyKey: "tutorial.shape.body",
    targets: ['[data-tour="toolbar-tools"]'],
  },
  transform: {
    id: "transform",
    titleKey: "tutorial.transform.title",
    bodyKey: "tutorial.transform.body",
    targets: ['[data-tour="layers-panel"]', '[data-tour="workspace"]'],
  },
  export: {
    id: "export",
    titleKey: "tutorial.export.title",
    bodyKey: "tutorial.export.body",
    targets: ['[data-tour="export-control"]'],
  },
};

const STORAGE_KEY = "ccs.tutorial";
const TIP_IDS = Object.keys(TUTORIAL_TIPS) as TutorialTipId[];

function loadSeen(): Set<TutorialTipId> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return new Set();
    const source = parsed as Record<string, unknown>;
    const next = new Set<TutorialTipId>();
    for (const id of TIP_IDS) {
      if (source[id] === true) next.add(id);
    }
    return next;
  } catch {
    return new Set();
  }
}

function persistSeen(seen: Set<TutorialTipId>) {
  try {
    const record: Record<string, boolean> = {};
    for (const id of seen) record[id] = true;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage failures (private mode etc.).
  }
}

type TutorialContextValue = {
  activeTip: TutorialTip | null;
  showTip: (id: TutorialTipId) => void;
  dismissTip: () => void;
  resetTutorial: () => void;
};

const TutorialContext = createContext<TutorialContextValue | null>(null);

export function TutorialProvider({ children }: { children: ReactNode }) {
  const [seen, setSeen] = useState<Set<TutorialTipId>>(loadSeen);
  const seenRef = useRef(seen);
  const [activeId, setActiveId] = useState<TutorialTipId | null>(null);
  const activeRef = useRef<TutorialTipId | null>(null);
  const pendingRef = useRef<TutorialTipId[]>([]);

  useEffect(() => {
    seenRef.current = seen;
  }, [seen]);

  const activate = useCallback((id: TutorialTipId | null) => {
    activeRef.current = id;
    setActiveId(id);
  }, []);

  const showTip = useCallback(
    (id: TutorialTipId) => {
      if (seenRef.current.has(id)) return;
      if (activeRef.current) {
        if (activeRef.current !== id && !pendingRef.current.includes(id)) {
          pendingRef.current.push(id);
        }
        return;
      }
      activate(id);
    },
    [activate],
  );

  const markSeen = useCallback((id: TutorialTipId) => {
    if (seenRef.current.has(id)) return;
    const next = new Set(seenRef.current);
    next.add(id);
    seenRef.current = next;
    setSeen(next);
    persistSeen(next);
  }, []);

  const dismissTip = useCallback(() => {
    const current = activeRef.current;
    if (!current) return;
    markSeen(current);
    let next = pendingRef.current.shift() ?? null;
    while (next && seenRef.current.has(next)) {
      next = pendingRef.current.shift() ?? null;
    }
    activate(next);
  }, [activate, markSeen]);

  const resetTutorial = useCallback(() => {
    const empty = new Set<TutorialTipId>();
    seenRef.current = empty;
    setSeen(empty);
    pendingRef.current = [];
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage failures.
    }
    activate("workspace");
  }, [activate]);

  // Initial onboarding only explains the workspace once.
  useEffect(() => {
    if (seenRef.current.has("workspace")) return;
    const timer = window.setTimeout(() => showTip("workspace"), 650);
    return () => window.clearTimeout(timer);
  }, [showTip]);

  const activeTip = activeId ? TUTORIAL_TIPS[activeId] : null;
  const value = useMemo(
    () => ({ activeTip, showTip, dismissTip, resetTutorial }),
    [activeTip, showTip, dismissTip, resetTutorial],
  );

  return <TutorialContext.Provider value={value}>{children}</TutorialContext.Provider>;
}

export function useTutorial(): TutorialContextValue {
  const ctx = useContext(TutorialContext);
  if (!ctx) throw new Error("useTutorial harus dipakai di dalam <TutorialProvider>.");
  return ctx;
}
