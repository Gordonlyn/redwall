import AsyncStorage from '@react-native-async-storage/async-storage';

import { todayKey } from '@/lib/focusStorage';

const BUDGET_KEY = '@redwall/finance_daily_budget_yuan';
const SPEND_KEY = '@redwall/finance_spend_by_day';

const DEFAULT_BUDGET = 500;

export async function loadDailyBudget(): Promise<number> {
  const raw = await AsyncStorage.getItem(BUDGET_KEY);
  if (raw == null) return DEFAULT_BUDGET;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_BUDGET;
}

export async function saveDailyBudget(yuan: number): Promise<void> {
  if (!Number.isFinite(yuan) || yuan <= 0) return;
  await AsyncStorage.setItem(BUDGET_KEY, String(Math.floor(yuan)));
}

export async function loadSpendByDay(): Promise<Record<string, number>> {
  const raw = await AsyncStorage.getItem(SPEND_KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, number>;
  } catch {
    return {};
  }
}

export async function saveSpendByDay(map: Record<string, number>): Promise<void> {
  await AsyncStorage.setItem(SPEND_KEY, JSON.stringify(map));
}

export async function addSpendToday(yuan: number): Promise<{ spend: number; budget: number }> {
  const key = todayKey();
  const budget = await loadDailyBudget();
  const map = await loadSpendByDay();
  const prev = map[key] ?? 0;
  const next = Math.max(0, prev + Math.max(0, yuan));
  map[key] = next;
  await saveSpendByDay(map);
  return { spend: next, budget };
}
