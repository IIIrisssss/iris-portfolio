"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";

export type Locale = "en" | "zh";

type LanguageCtx = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
};

const Ctx = createContext<LanguageCtx | null>(null);

let inMemory: Locale | null = null;

function savedLocale(): Locale {
  if (inMemory) return inMemory;
  try {
    return localStorage.getItem("portfolio.locale") === "zh" ? "zh" : "en";
  } catch {
    return "en";
  }
}

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener("portfolio-locale", notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener("portfolio-locale", notify);
  };
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const locale = useSyncExternalStore(subscribe, savedLocale, (): Locale => "en");

  const setLocale = useCallback((next: Locale) => {
    try {
      localStorage.setItem("portfolio.locale", next);
      inMemory = null;
    } catch {
      inMemory = next;
    }
    window.dispatchEvent(new Event("portfolio-locale"));
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale === "zh" ? "zh-Hans" : "en";
  }, [locale]);

  return (
    <Ctx.Provider value={{ locale, setLocale }}>{children}</Ctx.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
