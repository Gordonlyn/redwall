import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFocus } from '@/context/FocusContext';
import { recentDayKeys } from '@/lib/focusStorage';
import { formatHMS, formatZhDuration } from '@/lib/timeFormat';

export default function FocusStatsScreen() {
  const insets = useSafeAreaInsets();
  const { hydrated, totals, savedTodaySeconds, currentSessionMs } = useFocus();

  const sessionSeconds = Math.floor(currentSessionMs / 1000);
  const todayTotalSeconds = savedTodaySeconds + sessionSeconds;

  const recentRows = useMemo(() => {
    const keys = recentDayKeys(14);
    return keys.map((key) => ({
      key,
      seconds: totals[key] ?? 0,
    }));
  }, [totals]);

  if (!hydrated) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <Text style={styles.muted}>加载中…</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
      <Text style={styles.label}>今日专注（含进行中）</Text>
      <Text style={styles.heroTime}>{formatHMS(todayTotalSeconds)}</Text>
      <Text style={styles.subHero}>{formatZhDuration(todayTotalSeconds)}</Text>
      {sessionSeconds > 0 && (
        <Text style={styles.hint}>
          其中已保存 {formatZhDuration(savedTodaySeconds)}，本次未保存 {formatZhDuration(sessionSeconds)}
        </Text>
      )}

      <Text style={styles.sectionTitle}>最近 14 天</Text>
      {recentRows.map((row) => (
        <View key={row.key} style={styles.row}>
          <Text style={styles.rowDate}>{row.key}</Text>
          <Text style={row.seconds > 0 ? styles.rowDur : styles.rowDurZero}>
            {row.seconds > 0 ? formatZhDuration(row.seconds) : '—'}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: '#000',
  },
  screen: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  label: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 14,
    marginBottom: 6,
  },
  heroTime: {
    color: '#fff',
    fontSize: 40,
    fontWeight: '700',
    letterSpacing: 1,
  },
  subHero: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 16,
    marginTop: 8,
  },
  hint: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 13,
    marginTop: 12,
    lineHeight: 18,
  },
  sectionTitle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 17,
    fontWeight: '600',
    marginTop: 28,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.12)',
  },
  rowDate: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 15,
  },
  rowDur: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500',
  },
  rowDurZero: {
    color: 'rgba(255,255,255,0.35)',
    fontSize: 15,
  },
  muted: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 16,
  },
});
