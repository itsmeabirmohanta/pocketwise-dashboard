import { useCallback, useEffect, useState } from "react";
import { DEFAULT_WIDGETS, WIDGETS, type WidgetId } from "./widgets";

const KNOWN = new Set<string>(WIDGETS.map((w) => w.id));

/** Keep only known, unique widget ids; anything else (corrupt or outdated storage) is dropped. */
export function sanitizeLayout(raw: unknown): WidgetId[] | null {
  if (!Array.isArray(raw)) return null;
  const ids = raw.filter((x): x is WidgetId => typeof x === "string" && KNOWN.has(x));
  return Array.from(new Set(ids));
}

/** Which widgets are shown, saved per account in this browser. */
export function useWidgetLayout(userKey: string) {
  const key = `ledgerly:widgets:${userKey}`;
  const [visible, setVisibleState] = useState<WidgetId[]>(DEFAULT_WIDGETS);

  useEffect(() => {
    try {
      const saved = sanitizeLayout(JSON.parse(localStorage.getItem(key) ?? "null"));
      if (saved) setVisibleState(saved);
    } catch {
      /* ignore corrupt storage */
    }
  }, [key]);

  const setVisible = useCallback(
    (next: WidgetId[]) => {
      setVisibleState(next);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* storage unavailable: the layout lasts until reload */
      }
    },
    [key],
  );
  return [visible, setVisible] as const;
}
