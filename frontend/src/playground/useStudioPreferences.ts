import { useEffect, useMemo, useState } from "react";
import {
  defaultPreferences,
  parsePreferences,
  type StudioPreferences,
} from "./preferences";

export function useStudioPreferences(userId: string) {
  const key = `algoloom-studio:v1:${userId}`;
  const hadStoredPreferences = useMemo(() => {
    try {
      return localStorage.getItem(key) !== null;
    } catch {
      return false;
    }
  }, [key]);
  const read = () => {
    try {
      return parsePreferences(localStorage.getItem(key));
    } catch {
      return { ...defaultPreferences };
    }
  };
  const [owned, setOwned] = useState(() => ({ key, value: read() }));
  const value = owned.key === key ? owned.value : read();
  useEffect(() => {
    if (hadStoredPreferences || userId === "guest") return;
    let active = true;
    void import("../services/userSettingsService")
      .then(({ getUserSettings }) => getUserSettings(userId))
      .then((settings) => {
        if (active)
          setOwned((current) =>
            current.key === key &&
            current.value.fontSize === defaultPreferences.fontSize
              ? {
                  key,
                  value: {
                    ...current.value,
                    fontSize: Math.max(
                      12,
                      Math.min(22, settings.editorFontSize),
                    ),
                  },
                }
              : current,
          );
      })
      .catch(() => {
        /* Existing local defaults remain available offline. */
      });
    return () => {
      active = false;
    };
  }, [key, hadStoredPreferences, userId]);
  useEffect(() => {
    if (owned.key !== key) {
      setOwned({ key, value: read() });
      return;
    }
    try {
      localStorage.setItem(key, JSON.stringify(owned.value));
    } catch {
      /* Preferences work for this session when storage is unavailable. */
    }
  }, [key, owned]);
  return {
    preferences: value,
    update: (patch: Partial<StudioPreferences>) =>
      setOwned((current) => ({
        key,
        value: { ...(current.key === key ? current.value : read()), ...patch },
      })),
    reset: () => setOwned({ key, value: { ...defaultPreferences } }),
  };
}
