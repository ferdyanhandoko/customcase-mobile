"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useEditor } from "@/lib/editor-context";
import { useI18n } from "@/lib/i18n";
import { useTutorial, type TutorialTipId } from "@/lib/tutorial";
import type { ToolId } from "@/lib/types";
import { HelpIcon, XIcon } from "./icons";

type Box = { left: number; top: number; width: number; height: number };
type CardSize = { width: number; height: number };
type Placement = "top" | "bottom" | "left" | "right" | "inside";

const TOOL_TIPS: Partial<Record<ToolId, TutorialTipId>> = {
  brush: "brush",
  eraser: "eraser",
  fill: "fill",
  picker: "picker",
  move: "transform",
};

function clamp(value: number, min: number, max: number) {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

function resolveTarget(selectors: string[]): Element | null {
  for (const selector of selectors) {
    const elements = document.querySelectorAll(selector);
    for (const element of elements) {
      const rect = element.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      const style = window.getComputedStyle(element);
      if (style.display === "none" || style.visibility === "hidden") continue;
      return element;
    }
  }
  return null;
}

function placeCard(target: Box, card: CardSize) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 16;
  const gap = 14;
  const maxLeft = vw - card.width - margin;
  const maxTop = vh - card.height - margin;
  const centerLeft = clamp(target.left + (target.width - card.width) / 2, margin, maxLeft);
  const centerTop = clamp(target.top + (target.height - card.height) / 2, margin, maxTop);
  const canPlaceBottom = target.top + target.height + gap + card.height <= vh - margin;
  const canPlaceTop = target.top - gap - card.height >= margin;
  const canPlaceLeft = target.left - gap - card.width >= margin;

  let placement: Placement;
  let left = centerLeft;
  let top = centerTop;

  if (target.width > vw * 0.55 && target.height > vh * 0.45) {
    placement = "inside";
    left = centerLeft;
    top = clamp(target.top + target.height - card.height - 24, margin, maxTop);
  } else if (target.top < 140) {
    placement = canPlaceBottom ? "bottom" : "top";
  } else if (target.left > vw * 0.6) {
    placement = canPlaceLeft ? "left" : canPlaceBottom ? "bottom" : "top";
  } else if (canPlaceBottom) {
    placement = "bottom";
  } else if (canPlaceTop) {
    placement = "top";
  } else if (canPlaceLeft) {
    placement = "left";
  } else {
    placement = "right";
  }

  if (placement === "bottom") {
    top = target.top + target.height + gap;
  } else if (placement === "top") {
    top = target.top - card.height - gap;
  } else if (placement === "left") {
    left = target.left - card.width - gap;
  } else if (placement === "right") {
    left = target.left + target.width + gap;
  }

  left = clamp(left, margin, maxLeft);
  top = clamp(top, margin, maxTop);
  return { placement, left, top };
}

function arrowStyle(
  placement: Placement,
  target: Box,
  pos: { left: number; top: number },
  card: CardSize,
) {
  if (placement === "inside") return null;
  if (placement === "bottom" || placement === "top") {
    return {
      left: clamp(target.left + target.width / 2 - pos.left - 6, 18, Math.max(18, card.width - 30)),
    };
  }
  return {
    top: clamp(target.top + target.height / 2 - pos.top - 6, 18, Math.max(18, card.height - 30)),
  };
}

const ARROW_CLASS: Record<Exclude<Placement, "inside">, string> = {
  bottom: "-top-[7px] rotate-45 border-t border-l",
  top: "-bottom-[7px] rotate-45 border-r border-b",
  left: "-right-[7px] rotate-45 border-t border-r",
  right: "-left-[7px] rotate-45 border-b border-l",
};

/** Watches editor discoveries and triggers contextual tutorial tips once each. */
export function TutorialTriggers() {
  const { tool, layers } = useEditor();
  const { showTip } = useTutorial();
  const prevTool = useRef<ToolId>(tool);
  // Count only transformable content layers so adding a paint layer does not
  // trigger the image/text transform tip.
  const contentCount = layers.filter((layer) => layer.kind !== "paint").length;
  const prevLayerCount = useRef(contentCount);

  useEffect(() => {
    if (prevTool.current === tool) return;
    prevTool.current = tool;
    if (tool === "line" || tool === "rect" || tool === "ellipse") {
      showTip("shape");
      return;
    }
    const tip = TOOL_TIPS[tool];
    if (tip) showTip(tip);
  }, [tool, showTip]);

  useEffect(() => {
    if (contentCount > prevLayerCount.current) showTip("transform");
    prevLayerCount.current = contentCount;
  }, [contentCount, showTip]);

  return null;
}

/** Non-blocking spotlight overlay with a bordered target and explanation card. */
export function TutorialOverlay() {
  const { activeTip, dismissTip } = useTutorial();
  const { t } = useI18n();
  const [rect, setRect] = useState<Box | null>(null);
  const [cardSize, setCardSize] = useState<CardSize>({ width: 0, height: 0 });
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!activeTip) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") dismissTip();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeTip, dismissTip]);

  useLayoutEffect(() => {
    if (!activeTip) return;
    const update = () => {
      const element = resolveTarget(activeTip.targets);
      if (!element) {
        setRect(null);
        return;
      }
      const next = element.getBoundingClientRect();
      setRect((prev) =>
        prev &&
        Math.abs(prev.left - next.left) < 0.5 &&
        Math.abs(prev.top - next.top) < 0.5 &&
        Math.abs(prev.width - next.width) < 0.5 &&
        Math.abs(prev.height - next.height) < 0.5
          ? prev
          : { left: next.left, top: next.top, width: next.width, height: next.height },
      );
    };
    update();
    const interval = window.setInterval(update, 150);
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [activeTip]);

  useLayoutEffect(() => {
    if (!activeTip || !rect) return;
    const element = cardRef.current;
    if (!element) return;
    const measure = () => {
      const box = element.getBoundingClientRect();
      setCardSize((prev) =>
        prev.width === box.width && prev.height === box.height
          ? prev
          : { width: box.width, height: box.height },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [activeTip, t, rect]);

  if (!activeTip) return null;

  const pos = rect && cardSize.width > 0 ? placeCard(rect, cardSize) : null;
  const arrow = pos && rect ? arrowStyle(pos.placement, rect, pos, cardSize) : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[100]" aria-live="polite">
      {rect && (
        <div
          key={`spot-${activeTip.id}`}
          aria-hidden="true"
          className="absolute rounded-2xl border-2 border-accent shadow-[0_0_0_9999px_rgba(0,0,0,0.58)] transition-[left,top,width,height] duration-200 ease-out"
          style={{
            left: rect.left - 6,
            top: rect.top - 6,
            width: rect.width + 12,
            height: rect.height + 12,
          }}
        >
          <div className="absolute -inset-1 rounded-[18px] border border-accent/50 motion-safe:animate-pulse" />
        </div>
      )}

      {rect && (
        <div
          key={`card-${activeTip.id}`}
          ref={cardRef}
          role="dialog"
          aria-modal="false"
          aria-labelledby={`tutorial-title-${activeTip.id}`}
          aria-describedby={`tutorial-body-${activeTip.id}`}
          className="panel-card pointer-events-auto fixed z-[101] w-[min(21rem,calc(100vw-2rem))] border border-accent/45 bg-panel-strong p-4 shadow-2xl"
          style={{
            left: pos?.left ?? -9999,
            top: pos?.top ?? -9999,
            visibility: pos ? "visible" : "hidden",
          }}
        >
          {pos && pos.placement !== "inside" && arrow && (
            <span
              aria-hidden="true"
              className={`absolute h-3 w-3 border-accent/45 bg-panel-strong ${ARROW_CLASS[pos.placement]}`}
              style={arrow}
            />
          )}

          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <HelpIcon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="block text-[10px] font-semibold tracking-[0.14em] text-accent uppercase">
                    {t("tutorial.label")}
                  </span>
                  <h3
                    id={`tutorial-title-${activeTip.id}`}
                    className="mt-0.5 text-sm font-semibold text-ink"
                  >
                    {t(activeTip.titleKey)}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={dismissTip}
                  aria-label={t("tutorial.close")}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-faint transition hover:bg-accent-soft hover:text-ink"
                >
                  <XIcon className="h-3.5 w-3.5" />
                </button>
              </div>
              <p
                id={`tutorial-body-${activeTip.id}`}
                className="mt-1.5 text-xs leading-relaxed text-ink-soft"
              >
                {t(activeTip.bodyKey)}
              </p>
            </div>
          </div>

          <div className="mt-3 flex justify-end">
            <button type="button" onClick={dismissTip} className="btn-accent h-8 px-3.5 text-xs">
              {t("tutorial.gotIt")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
