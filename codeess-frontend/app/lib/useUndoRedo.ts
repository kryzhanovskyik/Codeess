import { useState, useCallback, useRef } from "react";

const MAX_HISTORY = 100;

/**
 * Generic undo/redo stack.
 *
 * The caller passes the initial value once.  After that, call `push(newVal)`
 * every time the value changes structurally (not for transient edits like
 * typing in a field — use a debounce/blur-triggered push for those).
 *
 * Returns:
 *  - current   — the live value
 *  - push      — record a new snapshot
 *  - undo      — step back
 *  - redo      — step forward
 *  - canUndo / canRedo
 */
export function useUndoRedo<T>(initial: T) {
  // history[cursor] = current value
  const [history, setHistory] = useState<T[]>([initial]);
  const [cursor, setCursor] = useState(0);

  // Keep a ref so callbacks always read the real current value
  const stateRef = useRef({ history: [initial] as T[], cursor: 0 });

  const push = useCallback((value: T) => {
    setHistory((prev) => {
      const { cursor: cur } = stateRef.current;
      // Drop any redo future
      const trimmed = prev.slice(0, cur + 1);
      // Avoid duplicate consecutive snapshots (e.g. toggling collapse)
      if (JSON.stringify(trimmed[trimmed.length - 1]) === JSON.stringify(value)) {
        return prev;
      }
      const next = [...trimmed, value].slice(-MAX_HISTORY);
      setCursor(next.length - 1);
      stateRef.current = { history: next, cursor: next.length - 1 };
      return next;
    });
  }, []);

  const undo = useCallback((): T | null => {
    const { history: h, cursor: cur } = stateRef.current;
    if (cur <= 0) return null;
    const next = cur - 1;
    stateRef.current = { history: h, cursor: next };
    setCursor(next);
    return h[next];
  }, []);

  const redo = useCallback((): T | null => {
    const { history: h, cursor: cur } = stateRef.current;
    if (cur >= h.length - 1) return null;
    const next = cur + 1;
    stateRef.current = { history: h, cursor: next };
    setCursor(next);
    return h[next];
  }, []);

  const canUndo = cursor > 0;
  const canRedo = cursor < history.length - 1;
  const current = history[cursor];

  return { current, push, undo, redo, canUndo, canRedo };
}
