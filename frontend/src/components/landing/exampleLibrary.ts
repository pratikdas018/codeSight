import { useMemo, useSyncExternalStore } from "react";
import { popularExamples } from "../../config/landingContent";

interface RecentExample { id: string; at: number }
interface ExampleLibrary { favorites: string[]; recent: RecentExample[] }
const empty: ExampleLibrary = { favorites: [], recent: [] };
const known = new Set<string>(popularExamples.map((example) => example.id));
const sessionFallback = new Map<string, string>();

export function parseExampleLibrary(raw: string | null): ExampleLibrary {
  if (!raw) return empty;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return empty;
    const { favorites, recent } = value as Record<string, unknown>;
    return {
      favorites: Array.isArray(favorites) ? [...new Set(favorites.filter((id): id is string => typeof id === "string" && known.has(id)))].slice(0, 4) : [],
      recent: Array.isArray(recent) ? recent.filter((item): item is RecentExample => Boolean(item && typeof item === "object" && known.has(item.id) && Number.isFinite(item.at) && item.at > 0)).filter((item, index, items) => items.findIndex((entry) => entry.id === item.id) === index).slice(0, 4).map(({ id, at }) => ({ id, at })) : [],
    };
  } catch { return empty; }
}

const subscribe = (callback: () => void) => {
  window.addEventListener("storage", callback);
  window.addEventListener("algoloom-library-change", callback);
  return () => { window.removeEventListener("storage", callback); window.removeEventListener("algoloom-library-change", callback); };
};

export function useExampleLibrary(userId?: string) {
  const key = `algoloom-examples:v1:${userId ?? "guest"}`;
  const read = () => { if (sessionFallback.has(key)) return sessionFallback.get(key)!; try { return localStorage.getItem(key); } catch { return null; } };
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const library = useMemo(() => parseExampleLibrary(raw), [raw]);
  const write = (next: ExampleLibrary) => {
    const value = JSON.stringify(next);
    try { localStorage.setItem(key, value); sessionFallback.delete(key); } catch { sessionFallback.set(key, value); }
    window.dispatchEvent(new Event("algoloom-library-change"));
  };
  return {
    ...library,
    record: (id: string) => {
      if (!known.has(id)) return;
      const current = parseExampleLibrary(read());
      write({ ...current, recent: [{ id, at: Date.now() }, ...current.recent.filter((item) => item.id !== id)].slice(0, 4) });
    },
    toggleFavorite: (id: string) => {
      if (!known.has(id)) return;
      const current = parseExampleLibrary(read());
      write({ ...current, favorites: current.favorites.includes(id) ? current.favorites.filter((item) => item !== id) : [...current.favorites, id] });
    },
  };
}
