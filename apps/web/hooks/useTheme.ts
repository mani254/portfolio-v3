"use client";

import { useCallback, useSyncExternalStore } from "react";

export type Theme = "dark" | "light";

const STORAGE_KEY = "portfolio-theme";

function readClientTheme(): Theme {
  if (typeof document !== "undefined") {
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
  }
  return "dark";
}

function subscribeTheme(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY && (e.newValue === "dark" || e.newValue === "light")) {
      applyThemeToDocument(e.newValue);
      onStoreChange();
    }
  };

  const handleThemeEvent = () => {
    onStoreChange();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener("portfolio-theme-change", handleThemeEvent);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener("portfolio-theme-change", handleThemeEvent);
  };
}

function subscribeMounted() {
  return () => {};
}

function applyThemeToDocument(theme: Theme) {
  const root = document.documentElement;
  if (theme === "dark") {
    root.classList.add("dark");
    root.style.colorScheme = "dark";
  } else {
    root.classList.remove("dark");
    root.style.colorScheme = "light";
  }
}

export function useThemeState() {
  const theme = useSyncExternalStore<Theme>(
    subscribeTheme,
    readClientTheme,
    () => "dark"
  );
  const mounted = useSyncExternalStore<boolean>(
    subscribeMounted,
    () => true,
    () => false
  );

  const setResolvedTheme = useCallback((next: Theme) => {
    applyThemeToDocument(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    window.dispatchEvent(new CustomEvent<Theme>("portfolio-theme-change", { detail: next }));
  }, []);

  const toggleTheme = useCallback(() => {
    const current = readClientTheme();
    setResolvedTheme(current === "dark" ? "light" : "dark");
  }, [setResolvedTheme]);

  return { theme, mounted, setTheme: setResolvedTheme, toggleTheme };
}
