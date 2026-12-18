"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AppSettings, QualityLevel } from "./types";

type SettingsContextValue = {
  settings: AppSettings;
  setQuality: (quality: QualityLevel) => void;
  setReduceMotion: (value: boolean) => void;
  setAutoRotate: (value: boolean) => void;
  setShowEnvironment: (value: boolean) => void;
  resetSettings: () => void;
};

const STORAGE_KEY = "ccs.settings";

export const DEFAULT_SETTINGS: AppSettings = {
  quality: "high",
  reduceMotion: false,
  autoRotate: false,
  showEnvironment: true,
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

function loadSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return DEFAULT_SETTINGS;
    const source = parsed as Record<string, unknown>;
    // Validasi manual: JSON dari localStorage tidak dipercaya begitu saja.
    const quality: QualityLevel =
      source.quality === "low" || source.quality === "medium" || source.quality === "high"
        ? source.quality
        : DEFAULT_SETTINGS.quality;
    const bool = (value: unknown, fallback: boolean) =>
      typeof value === "boolean" ? value : fallback;
    return {
      quality,
      reduceMotion: bool(source.reduceMotion, DEFAULT_SETTINGS.reduceMotion),
      autoRotate: bool(source.autoRotate, DEFAULT_SETTINGS.autoRotate),
      showEnvironment: bool(source.showEnvironment, DEFAULT_SETTINGS.showEnvironment),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function persist(settings: AppSettings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Abaikan kegagalan penyimpanan.
  }
}

type Props = { children: ReactNode };

export function SettingsProvider({ children }: Props) {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);

  const update = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      persist(next);
      return next;
    });
  }, []);

  const setQuality = useCallback((quality: QualityLevel) => update({ quality }), [update]);
  const setReduceMotion = useCallback(
    (reduceMotion: boolean) => update({ reduceMotion }),
    [update],
  );
  const setAutoRotate = useCallback((autoRotate: boolean) => update({ autoRotate }), [update]);
  const setShowEnvironment = useCallback(
    (showEnvironment: boolean) => update({ showEnvironment }),
    [update],
  );

  const resetSettings = useCallback(() => {
    persist(DEFAULT_SETTINGS);
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const value = useMemo(
    () => ({
      settings,
      setQuality,
      setReduceMotion,
      setAutoRotate,
      setShowEnvironment,
      resetSettings,
    }),
    [settings, setQuality, setReduceMotion, setAutoRotate, setShowEnvironment, resetSettings],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings harus dipakai di dalam <SettingsProvider>.");
  return ctx;
}
