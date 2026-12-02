"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

const KEY = "domora_compare";
const EVENT = "domora-compare";
export const MAX_COMPARE = 4;
const EMPTY = "[]";

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? EMPTY;
  } catch {
    return EMPTY;
  }
}

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

function write(ids: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // storage недоступний (приватний режим): порівняння не збережеться
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Список порівняння зберігається в браузері (localStorage), до 4 оголошень */
export function useCompare() {
  const raw = useSyncExternalStore(subscribe, read, () => EMPTY);
  const ids = useMemo<string[]>(() => {
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string").slice(0, MAX_COMPARE) : [];
    } catch {
      return [];
    }
  }, [raw]);

  const toggle = useCallback(
    (id: string): "added" | "removed" | "full" => {
      if (ids.includes(id)) {
        write(ids.filter((x) => x !== id));
        return "removed";
      }
      if (ids.length >= MAX_COMPARE) return "full";
      write([...ids, id]);
      return "added";
    },
    [ids],
  );
  const remove = useCallback((id: string) => write(ids.filter((x) => x !== id)), [ids]);
  const clear = useCallback(() => write([]), []);

  return { ids, toggle, remove, clear, full: ids.length >= MAX_COMPARE };
}
