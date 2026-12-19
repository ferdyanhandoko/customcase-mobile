import type { Locale } from "../types";
import { commonDict } from "./dict-common";
import { toolsDict } from "./dict-tools";
import { panelsDict } from "./dict-panels";
import { sceneDict } from "./dict-scene";
import { tutorialDict } from "./dict-tutorial";
import { zh } from "./locales/zh";
import { ja } from "./locales/ja";
import { ko } from "./locales/ko";
import { es } from "./locales/es";
import { fr } from "./locales/fr";
import { de } from "./locales/de";
import { pt } from "./locales/pt";
import { ru } from "./locales/ru";

const baseId = {
  ...commonDict.id,
  ...toolsDict.id,
  ...panelsDict.id,
  ...sceneDict.id,
  ...tutorialDict.id,
};

const baseEn = {
  ...commonDict.en,
  ...toolsDict.en,
  ...panelsDict.en,
  ...sceneDict.en,
  ...tutorialDict.en,
};

/** Semua kunci terjemahan yang tersedia (diturunkan dari kamus English). */
export type TranslationKey = keyof typeof baseEn;

/** Kamus gabungan per locale. Default English. */
export const dictionaries: Record<Locale, Record<string, string>> = {
  en: baseEn,
  id: baseId,
  zh,
  ja,
  ko,
  es,
  fr,
  de,
  pt,
  ru,
};
