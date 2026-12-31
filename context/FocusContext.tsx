import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { loadTotals, saveTotals, todayKey, type DayTotals } from '@/lib/focusStorage';

type FocusContextValue = {
  hydrated: boolean;
  totals: DayTotals;
  /** Seconds saved for local calendar day */
  savedTodaySeconds: number;
  /** Current timer session length in ms (running + paused accumulated) */
  currentSessionMs: number;
  isRunning: boolean;
  start: () => void;
  pause: () => void;
  /** Add current session to today's total and clear session */
  finalizeSession: () => Promise<void>;
  /** Clear session without saving */
  discardSession: () => void;
};

const FocusContext = createContext<FocusContextValue | null>(null);

export function FocusProvider({ children }: { children: React.ReactNode }) {
  const [totals, setTotals] = useState<DayTotals>({});
  const [hydrated, setHydrated] = useState(false);
  const [accumulatedMs, setAccumulatedMs] = useState(0);
  const [sessionStart, setSessionStart] = useState<number | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    loadTotals().then((t) => {
      setTotals(t);
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (sessionStart === null) return;
    const id = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [sessionStart]);

  const currentSessionMs = useMemo(() => {
    if (sessionStart === null) return accumulatedMs;
    return accumulatedMs + (Date.now() - sessionStart);
  }, [accumulatedMs, sessionStart, tick]);

  const savedTodaySeconds = totals[todayKey()] ?? 0;

  const start = useCallback(() => {
    setSessionStart((prev) => (prev === null ? Date.now() : prev));
  }, []);

  const pause = useCallback(() => {
    setSessionStart((startAt) => {
      if (startAt === null) return null;
      setAccumulatedMs((a) => a + (Date.now() - startAt));
      return null;
    });
  }, []);

  const discardSession = useCallback(() => {
    setAccumulatedMs(0);
    setSessionStart(null);
  }, []);

  const finalizeSession = useCallback(async () => {
    let ms = accumulatedMs;
    if (sessionStart !== null) {
      ms += Date.now() - sessionStart;
    }
    const sec = Math.floor(ms / 1000);
    setAccumulatedMs(0);
    setSessionStart(null);
    if (sec <= 0) return;

    const key = todayKey();
    setTotals((prev) => {
      const next = { ...prev, [key]: (prev[key] ?? 0) + sec };
      void saveTotals(next);
      return next;
    });
  }, [accumulatedMs, sessionStart]);

  const value = useMemo<FocusContextValue>(
    () => ({
      hydrated,
      totals,
      savedTodaySeconds,
      currentSessionMs,
      isRunning: sessionStart !== null,
      start,
      pause,
      finalizeSession,
      discardSession,
    }),
    [
      hydrated,
      totals,
      savedTodaySeconds,
      currentSessionMs,
      sessionStart,
      start,
      pause,
      finalizeSession,
      discardSession,
    ]
  );

  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>;
}

export function useFocus(): FocusContextValue {
  const ctx = useContext(FocusContext);
  if (!ctx) {
    throw new Error('useFocus must be used within FocusProvider');
  }
  return ctx;
}
