import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import type { ThemePreference } from "../theme";

export function ThemeSwitcher() {
  const { preference, resolvedTheme, setPreference, toggleTheme } = useTheme();
  const Icon = resolvedTheme === "dark" ? Sun : Moon;
  return (
    <div className="theme-switcher">
      <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} theme`} title={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} theme`}>
        <Icon size={17} aria-hidden="true" />
      </button>
      <label className="theme-preference" title={`Theme preference: ${preference}`}>
        <Monitor size={14} aria-hidden="true" />
        <select aria-label="Theme preference" value={preference} onChange={(event) => setPreference(event.target.value as ThemePreference)}>
          <option value="dark">Dark</option><option value="light">Light</option><option value="system">System</option>
        </select>
      </label>
    </div>
  );
}
