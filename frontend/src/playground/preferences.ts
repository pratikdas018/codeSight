export type StudioMode = "focus" | "visualize" | "learn";
export interface StudioPreferences {
  version: 1;
  mode: StudioMode;
  explorer: boolean;
  inspector: boolean;
  console: boolean;
  explorerWidth: number;
  inspectorWidth: number;
  consoleHeight: number;
  fontSize: number;
  tabSize: number;
  wrap: boolean;
  minimap: boolean;
  lineNumbers: boolean;
  ligatures: boolean;
  playbackRate: number;
}
export const defaultPreferences: StudioPreferences = {
  version: 1,
  mode: "visualize",
  explorer: false,
  inspector: true,
  console: true,
  explorerWidth: 220,
  inspectorWidth: 360,
  consoleHeight: 170,
  fontSize: 14,
  tabSize: 2,
  wrap: true,
  minimap: false,
  lineNumbers: true,
  ligatures: true,
  playbackRate: 1,
};
export const playbackRates = [0.25, 0.5, 1, 1.5, 2, 4];
export function parsePreferences(raw: string | null): StudioPreferences {
  try {
    const p: unknown = JSON.parse(raw ?? "null");
    if (
      !p ||
      typeof p !== "object" ||
      (p as Record<string, unknown>).version !== 1
    )
      return { ...defaultPreferences };
    const values = p as Record<string, unknown>;
    const result = { ...defaultPreferences };
    for (const key of [
      "explorer",
      "inspector",
      "console",
      "wrap",
      "minimap",
      "lineNumbers",
      "ligatures",
    ] as const) {
      if (typeof values[key] === "boolean") result[key] = values[key];
    }
    const ranges = {
      explorerWidth: [200, 300],
      inspectorWidth: [300, 520],
      consoleHeight: [100, 460],
      fontSize: [12, 22],
      tabSize: [2, 8],
    } as const;
    for (const key of Object.keys(ranges) as (keyof typeof ranges)[]) {
      const value = values[key];
      if (typeof value === "number" && Number.isFinite(value))
        result[key] = Math.round(
          Math.max(ranges[key][0], Math.min(ranges[key][1], value)),
        );
    }
    if (["focus", "visualize", "learn"].includes(String(values.mode)))
      result.mode = values.mode as StudioMode;
    if (
      typeof values.playbackRate === "number" &&
      playbackRates.includes(values.playbackRate)
    )
      result.playbackRate = values.playbackRate;
    return result;
  } catch {
    return { ...defaultPreferences };
  }
}
