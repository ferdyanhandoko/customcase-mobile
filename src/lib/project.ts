import { CASE_VARIANTS } from "./case-variants";
import { isHexColor, normalizeHex } from "./color";
import { PHONE_MODELS } from "./phone-models";
import type { CaseVariantId, Layer } from "./types";

/** Current project file version. Older version 1 and 2 files remain loadable. */
export const PROJECT_VERSION = 3;

export type ProjectVersion = 1 | 2 | 3;

/** Casing state stored alongside the canvas and layers in version 3 projects. */
export type ProjectMeta = {
  phoneModelId: string;
  variant: CaseVariantId;
  caseColor: string;
};

export type ProjectFile = {
  version: 3;
  base: string;
  layers: Layer[];
  meta: ProjectMeta;
};

/** Initial casing state, also used to detect an untouched blank draft. */
export const DEFAULT_PROJECT_META: ProjectMeta = {
  phoneModelId: "iphone-15-pro",
  variant: "slim",
  caseColor: "#15151c",
};

/** Read the project format version from untrusted JSON, or null if unsupported. */
export function getProjectVersion(data: unknown): ProjectVersion | null {
  if (typeof data !== "object" || data === null || Array.isArray(data)) return null;
  const version = (data as { version?: unknown }).version;
  return version === 1 || version === 2 || version === 3 ? version : null;
}

/**
 * Validate untrusted casing metadata field by field. Unknown models/variants,
 * malformed colors, and non-object values are dropped rather than trusted.
 */
export function sanitizeProjectMeta(raw: unknown): Partial<ProjectMeta> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return {};
  const source = raw as Record<string, unknown>;
  const meta: Partial<ProjectMeta> = {};

  if (
    typeof source.phoneModelId === "string" &&
    PHONE_MODELS.some((model) => model.id === source.phoneModelId)
  ) {
    meta.phoneModelId = source.phoneModelId;
  }

  if (
    typeof source.variant === "string" &&
    CASE_VARIANTS.some((variant) => variant.id === source.variant)
  ) {
    meta.variant = source.variant as CaseVariantId;
  }

  if (typeof source.caseColor === "string" && isHexColor(source.caseColor)) {
    meta.caseColor = normalizeHex(source.caseColor);
  }

  return meta;
}
