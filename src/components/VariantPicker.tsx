"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useEditor } from "@/lib/editor-context";
import { useI18n } from "@/lib/i18n";
import { PHONE_BRANDS, PHONE_MODELS } from "@/lib/phone-models";
import { CASE_VARIANTS } from "@/lib/case-variants";
import type { PhoneBrandId } from "@/lib/types";
import { XIcon } from "./icons";
import { Panel, Swatch } from "./ui";

const STAGGER = 0.04;

type BrandFilter = PhoneBrandId | "all";

const BRAND_FILTERS: { id: BrandFilter; name: string; count: number }[] = [
  {
    id: "all",
    name: "",
    count: PHONE_MODELS.length,
  },
  ...PHONE_BRANDS.map((brand) => ({
    id: brand.id as BrandFilter,
    name: brand.name,
    count: PHONE_MODELS.filter((model) => model.brand === brand.id).length,
  })),
];

/** Search icon (inline SVG keeps the panel independent of icon packs). */
function SearchIcon({ className }: { className: string }) {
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
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4.2-4.2" />
    </svg>
  );
}

/**
 * Panel "Casing": pemilih model HP (siluet SVG) dengan pencarian & filter
 * merek, bahan casing (kartu gradien), dan warna bodi (swatch + input kustom).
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

  const [modelQuery, setModelQuery] = useState("");
  const [brandFilter, setBrandFilter] = useState<BrandFilter>("all");

  const filteredGroups = useMemo(() => {
    const tokens = modelQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return PHONE_BRANDS.map((brand) => ({
      brand,
      models: PHONE_MODELS.filter((model) => {
        if (model.brand !== brand.id) return false;
        if (brandFilter !== "all" && model.brand !== brandFilter) return false;
        if (tokens.length === 0) return true;
        const haystack =
          `${model.name} ${brand.name} ${t(model.taglineKey)} ${t(model.descriptionKey)}`.toLowerCase();
        return tokens.every((token) => haystack.includes(token));
      }),
    })).filter((group) => group.models.length > 0);
  }, [brandFilter, modelQuery, t]);

  function resetModelFilters() {
    setModelQuery("");
    setBrandFilter("all");
  }

  return (
    <Panel title={t("scene.case")}>
      <div className="space-y-5">
        {/* Model HP */}
        <section aria-label={t("scene.case.model")}>
          <h3 className="text-label mb-2">{t("scene.case.model")}</h3>

          {/* Pencarian model */}
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint" />
            <input
              type="text"
              value={modelQuery}
              onChange={(event) => setModelQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape" && modelQuery) {
                  event.preventDefault();
                  event.stopPropagation();
                  setModelQuery("");
                }
              }}
              placeholder={t("scene.case.searchModels")}
              aria-label={t("scene.case.searchModels")}
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-lg border border-line bg-surface py-1.5 pr-8 pl-8 text-[11px] text-ink transition outline-none placeholder:text-ink-faint focus:border-accent"
            />
            {modelQuery ? (
              <button
                type="button"
                onClick={() => setModelQuery("")}
                aria-label={t("scene.case.clearSearch")}
                title={t("scene.case.clearSearch")}
                className="absolute top-1/2 right-1.5 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-ink-faint transition hover:bg-surface hover:text-ink"
              >
                <XIcon className="h-3 w-3" />
              </button>
            ) : null}
          </div>

          {/* Filter merek */}
          <div
            role="group"
            aria-label={t("scene.case.brandFilter")}
            className="mt-2 flex flex-wrap gap-1"
          >
            {BRAND_FILTERS.map((brand) => {
              const active = brandFilter === brand.id;
              const label = brand.id === "all" ? t("scene.case.allBrands") : brand.name;
              return (
                <button
                  key={brand.id}
                  type="button"
                  onClick={() => setBrandFilter(brand.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
                    active
                      ? "border-transparent bg-accent text-on-accent"
                      : "border-line bg-surface text-ink-soft hover:border-line-strong hover:text-ink"
                  }`}
                >
                  {label}
                  <span className="font-mono text-[9px] opacity-70">{brand.count}</span>
                </button>
              );
            })}
          </div>

          {/* Hasil terkelompok per merek */}
          {filteredGroups.length > 0 ? (
            <div className="mt-3 space-y-3">
              {filteredGroups.map(({ brand, models }) => (
                <div key={brand.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
                    <h4 className="text-[10px] font-semibold tracking-[0.12em] text-ink-faint uppercase">
                      {brand.name}
                    </h4>
                    <span className="font-mono text-[10px] text-ink-faint">{models.length}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {models.map((model) => {
                      const active = phoneModelId === model.id;
                      return (
                        <motion.button
                          key={model.id}
                          type="button"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.18 }}
                          onClick={() => setPhoneModelId(model.id)}
                          title={t(model.descriptionKey)}
                          aria-pressed={active}
                          className={`flex flex-col items-center rounded-xl border p-2 text-center transition ${
                            active
                              ? "border-transparent bg-accent-soft ring-2 ring-accent"
                              : "border-line bg-surface hover:border-line-strong"
                          }`}
                        >
                          <svg
                            viewBox="0 0 40 72"
                            aria-hidden="true"
                            className={`h-10 w-auto ${active ? "text-ink" : "text-ink-faint"}`}
                          >
                            <path d={model.silhouette} fill="currentColor" fillRule="evenodd" />
                          </svg>
                          <span className="mt-1.5 line-clamp-2 text-[11px] leading-tight font-semibold text-ink">
                            {model.name}
                          </span>
                          <span className="mt-0.5 line-clamp-1 text-[10px] text-ink-faint">
                            {t(model.taglineKey)}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-3 rounded-xl border border-dashed border-line px-3 py-5 text-center">
              <p className="text-[11px] leading-relaxed text-ink-faint">
                {t("scene.case.noModels")}
              </p>
              <button
                type="button"
                onClick={resetModelFilters}
                className="mt-2 text-[11px] font-medium text-accent transition hover:underline"
              >
                {t("scene.case.resetFilter")}
              </button>
            </div>
          )}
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
              className="h-8 w-8 cursor-pointer rounded-full border border-line-strong bg-surface transition hover:border-accent [&::-webkit-color-swatch]:rounded-full [&::-webkit-color-swatch]:border-none [&::-webkit-color-swatch-wrapper]:p-0.5"
            />
          </div>
        </section>
      </div>
    </Panel>
  );
}
