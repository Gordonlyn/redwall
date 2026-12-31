import * as ImagePicker from 'expo-image-picker';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fetchApproxLocationByIp } from '@/lib/ipGeo';
import {
  fetchExploreWeatherBundle,
  type ExploreWeatherBundle,
  type WeatherMoment,
} from '@/lib/openMeteoExplore';
import { fetchPlaceLabelFromCoords } from '@/lib/placeLabel';
import { pickWeatherTips } from '@/lib/weatherTips';
import { fetchUserGeo } from '@/lib/userGeo';

import { EXPLORE_CONTENT_CLOCK_GUTTER } from '@/components/DayRemainingOverlay';
import { SunHorizonArc } from '@/components/SunHorizonArc';

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const [lastPickUri, setLastPickUri] = useState<string | null>(null);
  const [feedCountToday, setFeedCountToday] = useState(0);

  const [cityLine, setCityLine] = useState<string | null>(null);
  const [weather, setWeather] = useState<ExploreWeatherBundle | null>(null);
  const [tips, setTips] = useState<string[]>([]);
  const [weatherHint, setWeatherHint] = useState<string | null>('正在获取天气…');

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const ip = await fetchApproxLocationByIp();
        let lat: number;
        let lon: number;
        let city: string;

        if (ip) {
          lat = ip.latitude;
          lon = ip.longitude;
          city = ip.country ? `${ip.city} · ${ip.country}` : ip.city;
        } else {
          const g = await fetchUserGeo();
          if (g == null) {
            if (!cancelled) {
              setWeather(null);
              setCityLine(null);
              setTips([]);
              setWeatherHint('无法根据 IP 获取所在地，请检查网络后重试');
            }
            return;
          }
          lat = g.latitude;
          lon = g.longitude;
          const label = await fetchPlaceLabelFromCoords(g.latitude, g.longitude);
          city = label ?? '所在地';
        }

        if (cancelled) return;
        const bundle = await fetchExploreWeatherBundle(lat, lon);
        if (cancelled) return;

        const dateKey = new Date().toISOString().slice(0, 10);
        const tipLines = pickWeatherTips({
          dateKey,
          currentCode: bundle.current.code,
          maxTempC: bundle.maxTempC,
          minTempC: bundle.minTempC,
          windKmh: bundle.current.windKmh,
          willRainToday: bundle.willRainToday,
        });

        setCityLine(city);
        setWeather(bundle);
        setTips(tipLines);
        setWeatherHint(null);
      } catch {
        if (!cancelled) {
          setWeather(null);
          setCityLine(null);
          setTips([]);
          setWeatherHint('天气暂不可用');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const openLibrary = useCallback(async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: false,
      quality: 0.85,
    });

    if (result.canceled || !result.assets?.length) return;
    const uri = result.assets[0].uri;
    setLastPickUri(uri);
    setFeedCountToday((n) => n + 1);
  }, []);

  /** 与正文 padding 一致：左 20 + 右（时钟留白）+ 天气卡左右内边距 */
  const sunArcWidth = Math.max(
    200,
    windowWidth - 20 - EXPLORE_CONTENT_CLOCK_GUTTER - 32
  );

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom + 16 }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 20 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <Text style={styles.headline}>今日捕获的外部信息</Text>
        <Text style={styles.subline}>投喂站 · 截图先入池，脱水处理后续接入</Text>

        <View style={styles.weatherCard}>
          {weather && cityLine ? (
            <>
              <Text style={styles.weatherCityTitle} numberOfLines={2}>
                {cityLine}
              </Text>
              <View style={styles.weatherNowRow}>
                <Text style={styles.weatherNowText}>
                  <Text style={styles.weatherSummaryInline}>{weather.current.summary}</Text>
                  <Text style={styles.weatherTempInline}> {formatTemp(weather.current.tempC)}°C</Text>
                </Text>
              </View>
              <Text style={styles.weatherDetail}>
                体感 {formatTemp(weather.current.apparentC)}°C · 湿度 {weather.current.humidityPct}% · 风速{' '}
                {weather.current.windKmh} km/h
              </Text>

              <Text style={styles.momentSectionLabel}>今日节奏</Text>
              <SunHorizonArc
                width={sunArcWidth}
                sunriseIso={weather.sunriseIso}
                sunsetIso={weather.sunsetIso}
                maxTempTimeIso={weather.maxTempTimeIso}
                utcOffsetSeconds={weather.utcOffsetSeconds}
              />
              <View style={styles.momentStripRow}>
                <MomentCell m={weather.moments.sunrise} />
                <View style={styles.momentStripSep} />
                <MomentCell m={weather.moments.maxTemp} />
                <View style={styles.momentStripSep} />
                <MomentCell m={weather.moments.sunset} />
              </View>

              {tips.length > 0 ? (
                <View style={styles.tipBox}>
                  {tips.map((line, i) => (
                    <Text key={i} style={styles.tipLine}>
                      {line}
                    </Text>
                  ))}
                </View>
              ) : null}

              <Text style={styles.weatherSource}>预报 · Open-Meteo</Text>
            </>
          ) : (
            <Text style={styles.weatherFallback}>{weatherHint ?? '—'}</Text>
          )}
        </View>

        <Pressable
          onPress={() => void openLibrary()}
          style={({ pressed }) => [styles.feedZone, pressed && styles.feedZonePressed]}>
          <Text style={styles.feedText}>投喂截图 (账单/网页/聊天记录)</Text>
          <Text style={styles.feedHint}>点击打开相册 · 选一张即可</Text>
        </Pressable>

        {feedCountToday > 0 ? (
          <Text style={styles.feedStat}>今日已投喂 {feedCountToday} 次</Text>
        ) : null}

        <Text style={styles.sectionTitle}>已脱水信息</Text>
        <View style={styles.dehydratedRegion}>
          <View style={styles.placeholderRow}>
            <Text style={styles.placeholderText}>占位 · 摘要与标签将出现在此</Text>
          </View>
          <View style={styles.placeholderRow}>
            <Text style={styles.placeholderMuted}>— 尚未脱水 —</Text>
          </View>
          <View style={styles.placeholderRow}>
            <Text style={styles.placeholderMuted}>
              {lastPickUri ? '最近一次投喂已接收（待处理）' : '等待你从上方投喂截图'}
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function MomentCell({ m }: { m: WeatherMoment }) {
  return (
    <View style={styles.momentCell}>
      <Text style={styles.momentCellLabel} numberOfLines={1}>
        {m.label}
      </Text>
      <Text style={styles.momentCellTime} numberOfLines={1}>
        {m.timeLabel}
      </Text>
      <Text style={styles.momentCellMeta} numberOfLines={2}>
        {formatTemp(m.tempC)}° · {m.summary}
      </Text>
    </View>
  );
}

function formatTemp(n: number): string {
  return Number.isInteger(n) ? String(Math.round(n)) : n.toFixed(1);
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingLeft: 20,
    paddingRight: EXPLORE_CONTENT_CLOCK_GUTTER,
    paddingBottom: 32,
  },
  headline: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 1,
  },
  subline: {
    color: 'rgba(255,255,255,0.42)',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 10,
    marginBottom: 20,
    lineHeight: 20,
  },
  weatherCard: {
    alignSelf: 'stretch',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 20,
  },
  weatherCityTitle: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0.3,
    marginBottom: 10,
    lineHeight: 24,
  },
  weatherNowRow: {
    marginBottom: 8,
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  weatherNowText: {
    flexShrink: 1,
  },
  weatherSummaryInline: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
  },
  weatherTempInline: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  weatherDetail: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 20,
    marginBottom: 14,
  },
  momentSectionLabel: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  momentStripRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
  },
  momentStripSep: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    minHeight: 48,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  momentCell: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 4,
    alignItems: 'flex-start',
  },
  momentCellLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  momentCellTime: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    marginBottom: 4,
  },
  momentCellMeta: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 15,
  },
  tipBox: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  tipLine: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 22,
    marginBottom: 8,
  },
  weatherSource: {
    color: 'rgba(255,255,255,0.28)',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 12,
  },
  weatherFallback: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
  },
  feedZone: {
    alignSelf: 'stretch',
    minHeight: 200,
    paddingHorizontal: 20,
    paddingVertical: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000',
    borderWidth: 2,
    borderColor: '#fff',
    ...Platform.select({
      android: { borderStyle: 'dashed' },
      default: { borderStyle: 'solid' as const },
    }),
  },
  feedZonePressed: {
    opacity: 0.88,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  feedText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 26,
  },
  feedHint: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 12,
    textAlign: 'center',
  },
  feedStat: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 14,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginTop: 28,
    marginBottom: 6,
  },
  dehydratedRegion: {
    minHeight: 200,
    gap: 12,
    alignSelf: 'stretch',
  },
  placeholderRow: {
    paddingVertical: 18,
    paddingHorizontal: 4,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  placeholderText: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 15,
    fontWeight: '700',
  },
  placeholderMuted: {
    color: 'rgba(255,255,255,0.38)',
    fontSize: 14,
    fontWeight: '600',
  },
});
