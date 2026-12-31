import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@redwall/focus_seconds_by_day';

export type DayTotals = Record<string, number>;

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export async function loadTotals(): Promise<DayTotals> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as DayTotals;
  } catch {
    return {};
  }
}

export async function saveTotals(totals: DayTotals): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(totals));
}

export function recentDayKeys(count: number): string[] {
  const keys: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    keys.push(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    );
  }
  return keys;
}
