import { useState, useEffect, useCallback } from 'react';

export function usePersistedState<T>(key: string, defaultValue: T) {
  const [state, setState] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) return JSON.parse(raw) as T;
    } catch {}
    return defaultValue;
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }, [key, state]);

  const setPersisted = useCallback((val: T | ((prev: T) => T)) => {
    setState((prev) => (typeof val === 'function' ? (val as (p: T) => T)(prev) : val));
  }, []);

  return [state, setPersisted] as const;
}
