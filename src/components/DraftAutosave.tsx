"use client";

import { useCallback, useEffect, useRef } from "react";
import { clearDraft, loadDraft, saveDraft } from "@/lib/draft";
import { useEditor } from "@/lib/editor-context";
import { useI18n } from "@/lib/i18n";
import {
  DEFAULT_PROJECT_META,
  getProjectVersion,
  hasProjectMeta,
  sanitizeProjectMeta,
} from "@/lib/project";
import { useToast } from "@/lib/toast";

/** Debounce so rapid slider/paint updates write a single draft. */
const AUTOSAVE_DELAY_MS = 700;

/**
 * Restores the last autosaved draft on startup, keeps an up-to-date draft in
 * IndexedDB while editing, and warns before leaving with unsaved changes.
 */
export function DraftAutosave() {
  const {
    engine,
    layers,
    phoneModelId,
    variant,
    caseColor,
    hasUnsavedChanges,
    setPhoneModelId,
    setVariant,
    setCaseColor,
    markProjectSaved,
  } = useEditor();
  const { t } = useI18n();
  const { showToast } = useToast();

  const latestRef = useRef({
    engine,
    phoneModelId,
    variant,
    caseColor,
    hasUnsavedChanges,
  });
  const actionsRef = useRef({
    setPhoneModelId,
    setVariant,
    setCaseColor,
    markProjectSaved,
    showToast,
    t,
  });
  const hydratedRef = useRef(false);
  /**
   * Set after restoring a draft: the autosaved data already matches the
   * engine, so scheduling driven by the restore's own state/render updates is
   * skipped until the next real edit marks the project dirty.
   */
  const skipAutosaveRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    latestRef.current = { engine, phoneModelId, variant, caseColor, hasUnsavedChanges };
    actionsRef.current = {
      setPhoneModelId,
      setVariant,
      setCaseColor,
      markProjectSaved,
      showToast,
      t,
    };
  });

  const buildProject = useCallback(() => {
    const state = latestRef.current;
    return state.engine.serializeProject({
      phoneModelId: state.phoneModelId,
      variant: state.variant,
      caseColor: state.caseColor,
    });
  }, []);

  const flushDraft = useCallback(() => {
    let project;
    try {
      project = buildProject();
    } catch {
      return;
    }
    const meta = project.meta;
    const isDefaultMeta =
      meta.phoneModelId === DEFAULT_PROJECT_META.phoneModelId &&
      meta.variant === DEFAULT_PROJECT_META.variant &&
      meta.caseColor === DEFAULT_PROJECT_META.caseColor;
    const hasContentLayers =
      project.layers.length > 1 ||
      project.layers.some(
        (layer) =>
          layer.kind !== "paint" ||
          layer.name !== "Paint" ||
          !layer.visible ||
          layer.locked ||
          layer.opacity !== 1,
      );
    if (!isDefaultMeta || hasContentLayers || latestRef.current.engine.hasPaintContent()) {
      void saveDraft(project);
    } else {
      void clearDraft();
    }
  }, [buildProject]);

  const scheduleAutosave = useCallback(() => {
    if (!hydratedRef.current) return;
    if (skipAutosaveRef.current) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      flushDraft();
    }, AUTOSAVE_DELAY_MS);
  }, [flushDraft]);

  /* --------------------------- restore on mount -------------------------- */

  useEffect(() => {
    let cancelled = false;

    async function restoreDraft() {
      let draft = null;
      try {
        draft = await loadDraft();
      } catch {
        draft = null;
      }

      // Let EditorProvider finish registering engine callbacks and avoid
      // clobbering anything the user changed before the async read completed.
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 0);
      });
      if (cancelled) return;

      if (draft && !engine.canUndo() && !latestRef.current.hasUnsavedChanges) {
        const version = getProjectVersion(draft.project);
        if (version !== null) {
          // The draft is the starting point of this session, so undo must not be
          // able to step back to the blank canvas and wipe it.
          const ok = await engine.loadFromProject(draft.project, { resetHistory: true });
          if (cancelled) return;
          if (ok) {
            if (hasProjectMeta(version)) {
              const meta = sanitizeProjectMeta((draft.project as { meta?: unknown }).meta);
              if (meta.phoneModelId) actionsRef.current.setPhoneModelId(meta.phoneModelId);
              if (meta.variant) actionsRef.current.setVariant(meta.variant);
              if (meta.caseColor) actionsRef.current.setCaseColor(meta.caseColor);
            }
            // Loading commits to history and metadata setters mark dirty; the
            // restored draft is already saved, so clear dirty last and suppress
            // autosave until a real edit happens.
            actionsRef.current.markProjectSaved();
            skipAutosaveRef.current = true;
            actionsRef.current.showToast(
              actionsRef.current.t("tools.project.draftRestored"),
              "info",
            );
          } else {
            void clearDraft();
          }
        } else {
          void clearDraft();
        }
      }

      hydratedRef.current = true;
      if (!skipAutosaveRef.current && (engine.canUndo() || latestRef.current.hasUnsavedChanges)) {
        scheduleAutosave();
      }
    }

    void restoreDraft();
    return () => {
      cancelled = true;
    };
  }, [engine, scheduleAutosave]);

  /* ------------------------------ autosave ------------------------------- */

  // Any real edit marks the project dirty; lift the post-restore suppression
  // and make sure edits that do not change React state (e.g. painting) schedule.
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    skipAutosaveRef.current = false;
    scheduleAutosave();
  }, [hasUnsavedChanges, scheduleAutosave]);

  useEffect(() => {
    scheduleAutosave();
  }, [layers, phoneModelId, variant, caseColor, scheduleAutosave]);

  useEffect(() => engine.subscribeRender(scheduleAutosave), [engine, scheduleAutosave]);

  // Flush immediately when the tab is backgrounded/hidden.
  useEffect(() => {
    function onVisibilityChange() {
      if (document.visibilityState !== "hidden" || !hydratedRef.current) return;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      flushDraft();
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [flushDraft]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  /* -------------------------- unload protection -------------------------- */

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedChanges]);

  return null;
}
