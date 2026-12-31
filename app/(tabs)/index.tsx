import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { loadTotals, saveTotals, todayKey, type DayTotals } from '@/lib/focusStorage';
import { addSpendToday, loadDailyBudget, loadSpendByDay } from '@/lib/financeStorage';
import { formatHMS, formatZhDuration } from '@/lib/timeFormat';

export default function KnowYourselfScreen() {
  const insets = useSafeAreaInsets();

  const [hydrated, setHydrated] = useState(false);
  const [totals, setTotals] = useState<DayTotals>({});
  const [accumulatedMs, setAccumulatedMs] = useState(0);
  const [sessionStart, setSessionStart] = useState<number | null>(null);
  const [tick, setTick] = useState(0);

  const [budgetYuan, setBudgetYuan] = useState(500);
  const [spendTodayYuan, setSpendTodayYuan] = useState(0);
  const [expenseInput, setExpenseInput] = useState('');

  useEffect(() => {
    void (async () => {
      const [t, spendMap, budget] = await Promise.all([loadTotals(), loadSpendByDay(), loadDailyBudget()]);
      setTotals(t);
      setBudgetYuan(budget);
      setSpendTodayYuan(spendMap[todayKey()] ?? 0);
      setHydrated(true);
    })();
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!hydrated) return;
      void loadTotals().then((t) => setTotals(t));
    }, [hydrated])
  );

  useEffect(() => {
    if (sessionStart === null) return;
    const id = setInterval(() => setTick((n) => n + 1), 250);
    return () => clearInterval(id);
  }, [sessionStart]);

  const currentSessionMs = useMemo(() => {
    if (sessionStart === null) return accumulatedMs;
    return accumulatedMs + (Date.now() - sessionStart);
  }, [accumulatedMs, sessionStart, tick]);

  const sessionSec = Math.floor(currentSessionMs / 1000);
  const savedTodaySec = totals[todayKey()] ?? 0;
  const totalTodaySec = savedTodaySec + sessionSec;
  const isRunning = sessionStart !== null;

  const remainingYuan = budgetYuan - spendTodayYuan;
  const fillRatio = Math.min(spendTodayYuan / Math.max(budgetYuan, 1), 1);

  const finalizeSession = useCallback(async () => {
    let ms = accumulatedMs;
    if (sessionStart !== null) ms += Date.now() - sessionStart;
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

  const onDive = useCallback(async () => {
    if (isRunning) {
      await finalizeSession();
      return;
    }
    setSessionStart((prev) => (prev === null ? Date.now() : prev));
  }, [isRunning, finalizeSession]);

  const onResetFocus = useCallback(() => {
    setAccumulatedMs(0);
    setSessionStart(null);
  }, []);

  const onRecordExpense = useCallback(async () => {
    const raw = expenseInput.trim().replace(/,/g, '');
    const n = Number.parseFloat(raw);
    if (!Number.isFinite(n) || n <= 0) return;
    const yuan = Math.floor(n);
    const { spend } = await addSpendToday(yuan);
    setSpendTodayYuan(spend);
    setExpenseInput('');
  }, [expenseInput]);

  if (!hydrated) {
    return (
      <View style={[styles.root, styles.centered, { paddingTop: insets.top }]}>
        <Text style={styles.muted}>加载中</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={insets.top}>
      <View style={[styles.splitTop, { paddingTop: insets.top + 8 }]}>
        <Text style={styles.zoneLabel}>专注</Text>
        <Text style={styles.timer}>{formatHMS(sessionSec)}</Text>
        <Text style={styles.cumulative}>今日累计 {formatZhDuration(totalTodaySec)}</Text>
        <View style={styles.btnRow}>
          <Pressable
            style={({ pressed }) => [styles.btn, styles.btnPrimary, pressed && styles.pressed]}
            onPress={() => void onDive()}>
            <Text style={styles.btnPrimaryText}>{isRunning ? '结束深潜' : '开始深潜'}</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.btn, styles.btnGhost, pressed && styles.pressed]}
            onPress={onResetFocus}>
            <Text style={styles.btnGhostText}>重置</Text>
          </Pressable>
        </View>
      </View>

      <View style={[styles.splitBottom, { paddingBottom: insets.bottom + 12 }]}>
        <Text style={styles.zoneLabel}>财务水位线</Text>

        <View style={styles.financeRow}>
          <View style={styles.financeCol}>
            <Text style={styles.financeCaption}>今日支出</Text>
            <Text style={styles.financeValue}>¥{spendTodayYuan}</Text>
          </View>
          <View style={styles.financeCol}>
            <Text style={styles.financeCaption}>剩余预算</Text>
            <Text style={[styles.financeValue, remainingYuan < 0 && styles.financeWarn]}>
              ¥{remainingYuan}
            </Text>
          </View>
        </View>

        <View style={styles.tankOuter}>
          <View style={[styles.tankFill, { height: `${fillRatio * 100}%` }]} />
        </View>

        <TextInput
          value={expenseInput}
          onChangeText={setExpenseInput}
          placeholder="金额"
          placeholderTextColor="rgba(255,255,255,0.35)"
          keyboardType="decimal-pad"
          returnKeyType="done"
          onSubmitEditing={() => void onRecordExpense()}
          style={styles.input}
        />
        <Pressable
          style={({ pressed }) => [styles.btn, styles.btnPrimary, styles.recordBtn, pressed && styles.pressed]}
          onPress={() => void onRecordExpense()}>
          <Text style={styles.btnPrimaryText}>记一笔</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000',
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  muted: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 16,
  },
  splitTop: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  splitBottom: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'flex-start',
    paddingTop: 8,
  },
  zoneLabel: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 2,
    marginBottom: 16,
    textTransform: 'uppercase',
  },
  timer: {
    color: '#fff',
    fontSize: 56,
    fontWeight: '800',
    letterSpacing: 1,
  },
  cumulative: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 28,
  },
  btnRow: {
    gap: 12,
  },
  btn: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimary: {
    backgroundColor: '#fff',
  },
  btnPrimaryText: {
    color: '#000',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 1,
  },
  btnGhost: {
    backgroundColor: 'transparent',
  },
  btnGhostText: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 17,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.82,
  },
  financeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  financeCol: {
    flex: 1,
  },
  financeCaption: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  financeValue: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '800',
  },
  financeWarn: {
    color: 'rgba(255,255,255,0.85)',
  },
  tankOuter: {
    height: 88,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginBottom: 24,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  tankFill: {
    width: '100%',
    backgroundColor: '#fff',
  },
  input: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
    paddingVertical: 14,
    marginBottom: 8,
  },
  recordBtn: {
    marginTop: 4,
  },
});
