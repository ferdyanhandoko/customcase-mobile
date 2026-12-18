import type { Locale } from "../types";
import { commonDict } from "./dict-common";
import { toolsDict } from "./dict-tools";
import { panelsDict } from "./dict-panels";
import { sceneDict } from "./dict-scene";

/** Kamus gabungan per locale. Kunci bersifat flat, mis. "shell.title". */
export const dictionaries: Record<Locale, Record<string, string>> = {
  id: {
    ...commonDict.id,
    ...toolsDict.id,
    ...panelsDict.id,
    ...sceneDict.id,
  },
  en: {
    ...commonDict.en,
    ...toolsDict.en,
    ...panelsDict.en,
    ...sceneDict.en,
  },
};
