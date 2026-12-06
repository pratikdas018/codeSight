export type ThemePreference = "dark" | "light" | "system";
export type ResolvedTheme = "dark" | "light";
export const THEME_STORAGE_KEY = "algoloom-theme";

export function normalizeTheme(value: string | null): ThemePreference {
  return value === "light" || value === "system" ? value : "dark";
}

export function readThemePreference(): ThemePreference {
  try {
    return normalizeTheme(localStorage.getItem(THEME_STORAGE_KEY) ?? localStorage.getItem("codesight-theme"));
  } catch {
    return "dark";
  }
}

export function resolveTheme(preference: ThemePreference, systemDark: boolean): ResolvedTheme {
  return preference === "system" ? (systemDark ? "dark" : "light") : preference;
}
