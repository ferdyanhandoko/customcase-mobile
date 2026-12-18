"use client";

import { motion } from "framer-motion";
import { useEditor } from "@/lib/editor-context";
import { useI18n } from "@/lib/i18n";
import { PHONE_MODELS } from "@/lib/phone-models";
import { CASE_VARIANTS } from "@/lib/case-variants";
import { Panel, Swatch } from "./ui";

const STAGGER = 0.04;

/**
 * Panel "Casing": pemilih model HP (siluet SVG), bahan casing (kartu
 * gradien), dan warna bodi (swatch + input kustom).
 */
export function VariantPicker() {
  const { t } = useI18n();
  const {
    variant,
    setVariant,
    phoneModelId,
    setPhoneModelId,
    caseColors,
    caseColor,
    setCaseColor,
  } = useEditor();

  return (
    <Panel title={t("scene.case")}>
      <div className="space-y-5">
        {/* Model HP */}
        <section aria-label={t("scene.case.model")}>
          <h3 className="text-label mb-2">{t("scene.case.model")}</h3>
          <div className="grid grid-cols-2 gap-2">
            {PHONE_MODELS.map((model, index) => {
              const active = phoneModelId === model.id;
              return (
                <motion.button
                  key={model.id}
                  type="button"
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: STAGGER * index, duration: 0.25 }}
                  onClick={() => setPhoneModelId(model.id)}
                  title={t(model.descriptionKey)}
                  aria-pressed={active}
                  className={`flex flex-col items-center rounded-xl border p-2.5 text-center transition ${
                    active
                      ? "border-transparent bg-accent-soft ring-2 ring-accent"
                      : "border-line bg-surface hover:border-line-strong"
                  }`}
                >
                  <svg
                    viewBox="0 0 40 72"
                    aria-hidden="true"
                    className={`h-12 w-auto ${active ? "text-ink" : "text-ink-faint"}`}
                  >
                    <path d={model.silhouette} fill="currentColor" fillRule="evenodd" />
                  </svg>
                  <span className="mt-2 text-[11px] font-semibold text-ink">{model.name}</span>
                  <span className="mt-0.5 line-clamp-1 text-[10px] text-ink-faint">
                    {t(model.taglineKey)}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* Bahan casing */}
        <section aria-label={t("scene.case.material")}>
          <h3 className="text-label mb-2">{t("scene.case.material")}</h3>
          <div className="grid grid-cols-2 gap-2">
            {CASE_VARIANTS.map((item, index) => {
              const active = variant === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: STAGGER * index, duration: 0.25 }}
                  onClick={() => setVariant(item.id)}
                  title={t(`scene.variant.${item.id}.description`)}
                  aria-pressed={active}
                  className={`relative overflow-hidden rounded-xl text-left transition ${
                    active ? "ring-2 ring-accent" : "ring-1 ring-line hover:ring-line-strong"
                  }`}
                >
                  <div
                    className={`absolute inset-0 bg-gradient-to-br ${item.cardClass}`}
                    aria-hidden="true"
                  />
                  <div className="relative z-10 p-2.5">
                    <div className="text-[11px] font-semibold text-on-accent dark:text-ink">
                      {t(`scene.variant.${item.id}.name`)}
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-[10px] text-on-accent/75 dark:text-ink/70">
                      {t(`scene.variant.${item.id}.tagline`)}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* Warna bodi */}
        <section aria-label={t("scene.bodyColor")}>
          <h3 className="text-label mb-2">{t("scene.bodyColor")}</h3>
          <div className="flex flex-wrap items-center gap-2">
            {caseColors.map(({ value }) => (
              <Swatch
                key={value}
                color={value}
                active={caseColor === value}
                onClick={() => setCaseColor(value)}
                size="h-8 w-8"
              />
            ))}
            <input
              type="color"
              value={caseColor}
              onChange={(event) => setCaseColor(event.target.value)}
              aria-label={t("scene.custom")}
              title={t("scene.custom")}
              className="h-8 w-8 cursor-pointer rounded-full border border-line-strong bg-surface transition hover:border-accent
                [&::-webkit-color-swatch-wrapper]:p-0.5
                [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-none"
            />
          </div>
        </section>
      </div>
    </Panel>
  );
}
