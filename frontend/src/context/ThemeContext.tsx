import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { readThemePreference, resolveTheme, THEME_STORAGE_KEY, type ThemePreference, type ResolvedTheme } from "../theme";

interface ThemeContextValue {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: PropsWithChildren) {
  const [preference, setPreference] = useState(readThemePreference);
  const [systemDark, setSystemDark] = useState(() => typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: dark)").matches);
  const resolvedTheme = resolveTheme(preference, systemDark);

  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemDark(media.matches);
    update();
    media.addEventListener("change", update);
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY || event.key === null) setPreference(readThemePreference());
    };
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", update);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.algoloomTheme = resolvedTheme;
    root.dataset.codesightTheme = resolvedTheme === "dark" ? "noctis" : "light";
    root.style.colorScheme = resolvedTheme;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = resolvedTheme === "dark" ? "#090B14" : "#F8FAFC";
    try {
      localStorage.setItem(THEME_STORAGE_KEY, preference);
      // Retain compatibility with previous workspace settings.
      localStorage.setItem("codesight-theme", resolvedTheme === "dark" ? "noctis" : "light");
    } catch { /* Theme changes still work when storage is disabled. */ }
  }, [preference, resolvedTheme]);

  const value = useMemo<ThemeContextValue>(() => ({
    preference, resolvedTheme, setPreference,
    toggleTheme: () => setPreference(resolvedTheme === "dark" ? "light" : "dark"),
  }), [preference, resolvedTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme requires ThemeProvider");
  return context;
}
