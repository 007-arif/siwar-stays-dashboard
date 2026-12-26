import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { format } from "date-fns";
import { ar as arLocale, enUS } from "date-fns/locale";

import { ar } from "@/i18n/ar";
import { formatMoney, isCurrency, type CurrencyCode } from "@/lib/currency";
import { fromISO } from "@/lib/dates";
import { userService } from "@/services";
import type { ISODate, User } from "@/types";

export type Lang = "en" | "ar";

interface AppContextValue {
  user: User;
  setUserId: (id: string) => void;
  lang: Lang;
  setLang: (lang: Lang) => void;
  dir: "ltr" | "rtl";
  /** Translate a UI string. English is the key; `{name}` placeholders are filled from `vars`. */
  t: (text: string, vars?: Record<string, string | number>) => string;
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  money: (amountEGP: number) => string;
  fmtDate: (date: ISODate | string, pattern?: string) => string;
}

const AppContext = createContext<AppContextValue | null>(null);
const DEFAULT_USER = "usr-hq-1";
const store = {
  get: (k: string) => {
    try {
      return window.localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string) => {
    try {
      window.localStorage.setItem(k, v);
    } catch {
      /* private mode */
    }
  },
};

/**
 * Session, language and currency. Children render only in the browser: the mock
 * data is built around the visitor's local "today", which the server cannot know.
 */
export function AppProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [userId, setUserIdState] = useState(DEFAULT_USER);
  const [lang, setLangState] = useState<Lang>("en");
  const [currency, setCurrencyState] = useState<CurrencyCode>("EGP");

  useEffect(() => {
    const savedLang = store.get("siwar.lang");
    if (savedLang === "ar" || savedLang === "en") setLangState(savedLang);
    const savedCurrency = store.get("siwar.currency");
    if (isCurrency(savedCurrency)) setCurrencyState(savedCurrency);
    const savedUser = store.get("siwar.user");
    if (savedUser && userService.webUsers().some((u) => u.id === savedUser)) setUserIdState(savedUser);
    setReady(true);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    store.set("siwar.lang", l);
  }, []);
  const setCurrency = useCallback((c: CurrencyCode) => {
    setCurrencyState(c);
    store.set("siwar.currency", c);
  }, []);
  const setUserId = useCallback((id: string) => {
    setUserIdState(id);
    store.set("siwar.user", id);
  }, []);

  const value = useMemo<AppContextValue | null>(() => {
    if (!ready) return null;
    const user = userService.get(userId) ?? userService.get(DEFAULT_USER);
    if (!user) return null;
    return {
      user,
      setUserId,
      lang,
      setLang,
      dir: lang === "ar" ? "rtl" : "ltr",
      t: (text, vars) => {
        let out = lang === "ar" ? (ar[text] ?? text) : text;
        if (vars) for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, String(v));
        return out;
      },
      currency,
      setCurrency,
      money: (amount) => formatMoney(amount, currency, lang),
      fmtDate: (date, pattern = "EEE, d MMM yyyy") =>
        format(date.length === 10 ? fromISO(date) : new Date(date), pattern, {
          locale: lang === "ar" ? arLocale : enUS,
        }),
    };
  }, [ready, userId, lang, currency, setUserId, setLang, setCurrency]);

  if (!value) return <>{fallback}</>;
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
