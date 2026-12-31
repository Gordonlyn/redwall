import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@redwall/breakthrough_tasks_v1';

export type BreakthroughTask = {
  id: string;
  title: string;
  /** 完成时间戳（毫秒）；`null` 表示未完成 */
  completedAt: number | null;
};

export const DEFAULT_BREAKTHROUGH_TASKS: BreakthroughTask[] = [
  { id: '1', title: '推进今日最重要的一件事', completedAt: null },
  { id: '2', title: '把承诺写进日程并发出', completedAt: null },
  { id: '3', title: '清理阻塞项，打通下一步', completedAt: null },
];

function normalizeTask(t: unknown): BreakthroughTask | null {
  if (!t || typeof t !== 'object') return null;
  const o = t as Record<string, unknown>;
  if (typeof o.id !== 'string' || typeof o.title !== 'string') return null;
  const c = o.completedAt;
  const completedAt =
    typeof c === 'number' && Number.isFinite(c) ? c : null;
  return { id: o.id, title: o.title, completedAt };
}

export async function loadBreakthroughTasks(): Promise<BreakthroughTask[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (raw == null) return [...DEFAULT_BREAKTHROUGH_TASKS];
  try {
    const parsed = JSON.parse(raw) as unknown[];
    if (!Array.isArray(parsed)) return [...DEFAULT_BREAKTHROUGH_TASKS];
    const list = parsed.map(normalizeTask).filter((x): x is BreakthroughTask => x !== null);
    return list.length ? list : [...DEFAULT_BREAKTHROUGH_TASKS];
  } catch {
    return [...DEFAULT_BREAKTHROUGH_TASKS];
  }
}

export async function saveBreakthroughTasks(tasks: BreakthroughTask[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(tasks));
}
