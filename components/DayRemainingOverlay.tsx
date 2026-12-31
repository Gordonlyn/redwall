import { usePathname } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function msUntilLocalMidnight(): number {
  const n = new Date();
  const end = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 0, 0);
  return Math.max(0, end.getTime() - n.getTime());
}

function formatHMS(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** 认识世界页正文右侧需留白，避免与世界时钟面板重叠（面板宽约 268） */
export const EXPLORE_CONTENT_CLOCK_GUTTER = 112;

const WORLD_ZONES: { short: string; timeZone: string }[] = [
  { short: '悉尼', timeZone: 'Australia/Sydney' },
  { short: '北京', timeZone: 'Asia/Shanghai' },
  { short: '柏林', timeZone: 'Europe/Berlin' },
  { short: '伦敦', timeZone: 'Europe/London' },
  { short: '纽约', timeZone: 'America/New_York' },
  { short: '洛杉矶', timeZone: 'America/Los_Angeles' },
];

/** 日界线左侧：东（悉尼）日历；右侧：西（洛杉矶）日历 — 无「日期」字样 */
function formatMeridianSide(date: Date, timeZone: string): { day: string; sub: string } {
  try {
    const d = new Intl.DateTimeFormat('zh-CN', {
      timeZone,
      day: 'numeric',
      month: 'numeric',
      weekday: 'short',
    }).formatToParts(date);
    const day = d.find((p) => p.type === 'day')?.value ?? '—';
    const month = d.find((p) => p.type === 'month')?.value ?? '';
    const wd = d.find((p) => p.type === 'weekday')?.value ?? '';
    return { day, sub: `${month}月 · ${wd}` };
  } catch {
    return { day: '—', sub: '' };
  }
}

function CityTimeBlock({
  short,
  timeZone,
  now,
}: {
  short: string;
  timeZone: string;
  now: Date;
}) {
  const parts = useMemo(() => {
    try {
      const p = new Intl.DateTimeFormat('en-GB', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).formatToParts(now);
      const pad = (t: string) => p.find((x) => x.type === t)?.value ?? '00';
      return { hh: pad('hour'), mm: pad('minute'), ss: pad('second') };
    } catch {
      return { hh: '--', mm: '--', ss: '--' };
    }
  }, [now, timeZone]);

  return (
    <View style={styles.cityBlock}>
      <Text style={styles.cityShort} numberOfLines={1}>
        {short}
      </Text>
      <View style={styles.digitsRow}>
        <Text style={styles.digitHm}>
          {parts.hh}:{parts.mm}
        </Text>
        <Text style={styles.digitSs}>{parts.ss}</Text>
      </View>
    </View>
  );
}

function WorldClockExplore({ now }: { now: Date }) {
  const east = useMemo(() => formatMeridianSide(now, 'Australia/Sydney'), [now]);
  const west = useMemo(() => formatMeridianSide(now, 'America/Los_Angeles'), [now]);

  return (
    <View style={styles.iosPanel} pointerEvents="auto">
      <View style={styles.meridianRow}>
        <View style={styles.meridianSide}>
          <Text style={styles.meridianDay}>{east.day}</Text>
          <Text style={styles.meridianSub} numberOfLines={1}>
            {east.sub}
          </Text>
        </View>
        <View style={styles.meridianLine} />
        <View style={[styles.meridianSide, styles.meridianSideRight]}>
          <Text style={styles.meridianDay}>{west.day}</Text>
          <Text style={styles.meridianSub} numberOfLines={1}>
            {west.sub}
          </Text>
        </View>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cityScroll}
        style={styles.cityScrollView}>
        {WORLD_ZONES.map(({ short, timeZone }) => (
          <CityTimeBlock key={timeZone} short={short} timeZone={timeZone} now={now} />
        ))}
      </ScrollView>
    </View>
  );
}

function useSecondTick() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return tick;
}

/**
 * 默认：右上角今日剩余；认识世界：右上角 iOS 感世界时钟（数字 + 日界线两侧日期）。
 */
export function DayRemainingOverlay() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const tick = useSecondTick();

  const isExplore = pathname.includes('explore');

  const now = useMemo(() => new Date(), [tick]);
  const remainingLine = useMemo(() => formatHMS(msUntilLocalMidnight()), [tick]);

  if (isExplore) {
    return (
      <View
        style={[
          styles.exploreWrap,
          {
            top: insets.top + 4,
            right: Math.max(insets.right, 8),
          },
        ]}
        pointerEvents="box-none">
        <WorldClockExplore now={now} />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.wrap,
        {
          top: insets.top + 6,
          right: Math.max(insets.right, 10),
        },
      ]}
      pointerEvents="none">
      <Text style={styles.label}>今日剩余</Text>
      <Text style={styles.time}>{remainingLine}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    zIndex: 9999,
    alignItems: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 8,
    ...Platform.select({
      android: { elevation: 12 },
      default: {},
    }),
  },
  exploreWrap: {
    position: 'absolute',
    zIndex: 9999,
    maxWidth: 272,
    alignItems: 'flex-end',
    ...Platform.select({
      android: { elevation: 14 },
      default: {
        shadowColor: '#000',
        shadowOpacity: 0.45,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
      },
    }),
  },
  iosPanel: {
    width: 268,
    borderRadius: 22,
    paddingTop: 11,
    paddingBottom: 10,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(44, 44, 46, 0.92)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.09)',
  },
  meridianRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  meridianSide: {
    flex: 1,
    alignItems: 'flex-end',
    paddingRight: 8,
  },
  meridianSideRight: {
    alignItems: 'flex-start',
    paddingRight: 0,
    paddingLeft: 8,
  },
  meridianDay: {
    color: 'rgba(255,255,255,0.95)',
    fontSize: 26,
    fontWeight: '200',
    letterSpacing: 0.5,
    fontVariant: ['tabular-nums'],
  },
  meridianSub: {
    marginTop: 2,
    color: 'rgba(235, 235, 245, 0.45)',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  meridianLine: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    minHeight: 36,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderRadius: 1,
  },
  cityScrollView: {
    maxHeight: 56,
  },
  cityScroll: {
    paddingRight: 4,
    alignItems: 'flex-start',
  },
  cityBlock: {
    marginRight: 12,
    minWidth: 52,
  },
  cityShort: {
    color: 'rgba(235, 235, 245, 0.42)',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 3,
    textTransform: 'uppercase',
  },
  digitsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'nowrap',
  },
  digitHm: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '300',
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
  digitSs: {
    marginLeft: 2,
    color: 'rgba(235, 235, 245, 0.38)',
    fontSize: 11,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  label: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  time: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
});
