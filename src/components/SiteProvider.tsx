"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  SupportedCurrency,
  SupportedLang,
  TRANSLATIONS,
  getTranslations,
  formatProgrammePrice,
} from "@/lib/i18n";

export interface ClientUser {
  id: number;
  name: string;
  email: string;
  role: "student" | "instructor" | "admin";
  country: string | null;
  title: string | null;
  bio: string | null;
  preferredLang: string;
  preferredCurrency: string;
}

export interface ClientNotification {
  id: number;
  title: string;
  body: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

interface SiteContextValue {
  user: ClientUser | null;
  notifications: ClientNotification[];
  loadingUser: boolean;
  lang: SupportedLang;
  currency: SupportedCurrency;
  setLang: (lang: SupportedLang) => void;
  setCurrency: (currency: SupportedCurrency) => void;
  formatPrice: (priceUsd: number, isFree: boolean) => string;
  t: ReturnType<typeof getTranslations>;
  refreshUser: () => Promise<void>;
  markNotificationsRead: () => Promise<void>;
  logout: () => Promise<void>;
}

const SiteContext = createContext<SiteContextValue | null>(null);

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [notifications, setNotifications] = useState<ClientNotification[]>([]);
  const [loadingUser, setLoadingUser] = useState(true);
  const [lang, setLangState] = useState<SupportedLang>("en");
  const [currency, setCurrencyState] = useState<SupportedCurrency>("USD");

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        setNotifications(data.notifications || []);
        if (data.user?.preferredLang && ["en", "fr", "pt", "sw"].includes(data.user.preferredLang)) {
          setLangState(data.user.preferredLang as SupportedLang);
        }
        if (
          data.user?.preferredCurrency &&
          ["USD", "GBP", "EUR", "NGN", "KES", "ZAR"].includes(data.user.preferredCurrency)
        ) {
          setCurrencyState(data.user.preferredCurrency as SupportedCurrency);
        }
      }
    } catch {
      // ignore offline
    } finally {
      setLoadingUser(false);
    }
  }, []);

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("aiea_lang") as SupportedLang | null;
      const savedCurr = localStorage.getItem("aiea_currency") as SupportedCurrency | null;
      if (savedLang && ["en", "fr", "pt", "sw"].includes(savedLang)) setLangState(savedLang);
      if (savedCurr && ["USD", "GBP", "EUR", "NGN", "KES", "ZAR"].includes(savedCurr)) {
        setCurrencyState(savedCurr);
      }
    } catch {
      // ignore storage errors
    }
    refreshUser();
  }, [refreshUser]);

  const setLang = async (next: SupportedLang) => {
    setLangState(next);
    try {
      localStorage.setItem("aiea_lang", next);
    } catch {}
    if (user) {
      await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferredLang: next }),
      }).catch(() => {});
    }
  };

  const setCurrency = async (next: SupportedCurrency) => {
    setCurrencyState(next);
    try {
      localStorage.setItem("aiea_currency", next);
    } catch {}
    if (user) {
      await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferredCurrency: next }),
      }).catch(() => {});
    }
  };

  const markNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    await fetch("/api/notifications", { method: "PATCH" }).catch(() => {});
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setNotifications([]);
    window.location.href = "/";
  };

  return (
    <SiteContext.Provider
      value={{
        user,
        notifications,
        loadingUser,
        lang,
        currency,
        setLang,
        setCurrency,
        formatPrice: (priceUsd, isFree) => formatProgrammePrice(priceUsd, isFree, currency),
        t: getTranslations(lang),
        refreshUser,
        markNotificationsRead,
        logout,
      }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) {
    throw new Error("useSite must be used within SiteProvider");
  }
  return ctx;
}
