import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useNavigation } from 'expo-router';
import { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFocus } from '@/context/FocusContext';
import { formatHMS, formatZhDuration } from '@/lib/timeFormat';

export default function FocusTimerScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const {
    hydrated,
    savedTodaySeconds,
    currentSessionMs,
    isRunning,
    start,
    pause,
    finalizeSession,
    discardSession,
  } = useFocus();

  useEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <Link href="/focus/stats" asChild>
          <Pressable style={styles.headerLink}>
            <Text style={styles.headerLinkText}>统计</Text>
          </Pressable>
        </Link>
      ),
    });
  }, [navigation]);

  const sessionSec = Math.floor(currentSessionMs / 1000);
  const hasSession = sessionSec > 0 || isRunning;

  if (!hydrated) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <Text style={styles.muted}>加载中…</Text>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom + 16 }]}>
      <Text style={styles.caption}>今日已保存 {formatZhDuration(savedTodaySeconds)}</Text>

      <Text style={styles.timer}>{formatHMS(sessionSec)}</Text>
      <Text style={styles.timerZh}>{formatZhDuration(sessionSec)}</Text>

      <View style={styles.row}>
        {!isRunning ? (
          <Pressable
            style={({ pressed }) => [styles.btn, styles.btnPrimary, pressed && styles.pressed]}
            onPress={start}>
            <Text style={styles.btnPrimaryText}>{sessionSec > 0 ? '继续' : '开始'}</Text>
          </Pressable>
        ) : (
          <Pressable
            style={({ pressed }) => [styles.btn, styles.btnSecondary, pressed && styles.pressed]}
            onPress={pause}>
            <Text style={styles.btnSecondaryText}>暂停</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.row}>
        <Pressable
          style={({ pressed }) => [
            styles.btn,
            styles.btnOutline,
            (!hasSession || isRunning) && styles.btnDisabled,
            pressed && hasSession && !isRunning && styles.pressed,
          ]}
          onPress={() => void finalizeSession()}
          disabled={!hasSession || isRunning}>
          <Text style={[styles.btnOutlineText, (!hasSession || isRunning) && styles.btnTextDisabled]}>
            结束并记入今日
          </Text>
        </Pressable>
      </View>

      <View style={styles.row}>
        <Pressable
          style={({ pressed }) => [
            styles.btn,
            styles.btnGhost,
            !hasSession && styles.btnDisabled,
            pressed && hasSession && styles.pressed,
          ]}
          onPress={discardSession}
          disabled={!hasSession}>
          <Text style={[styles.btnGhostText, !hasSession && styles.btnTextDisabled]}>放弃本次</Text>
        </Pressable>
      </View>

      <Text style={styles.footer}>暂停后可点「结束并记入今日」把本次时长算进统计；计时中请先暂停。</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000',
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  headerLink: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 4,
  },
  headerLinkText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  caption: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 14,
    marginBottom: 28,
  },
  timer: {
    color: '#fff',
    fontSize: 52,
    fontWeight: '700',
    letterSpacing: 2,
    alignSelf: 'center',
  },
  timerZh: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 16,
    marginTop: 12,
    alignSelf: 'center',
    marginBottom: 36,
  },
  row: {
    width: '100%',
    marginBottom: 12,
  },
  btn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimary: {
    backgroundColor: '#fff',
  },
  btnPrimaryText: {
    color: '#000',
    fontSize: 17,
    fontWeight: '600',
  },
  btnSecondary: {
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  btnSecondaryText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  btnOutline: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.45)',
    backgroundColor: 'transparent',
  },
  btnOutlineText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  btnGhost: {
    backgroundColor: 'transparent',
  },
  btnGhostText: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 15,
  },
  btnDisabled: {
    opacity: 0.35,
  },
  btnTextDisabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.85,
  },
  footer: {
    marginTop: 20,
    color: 'rgba(255,255,255,0.4)',
    fontSize: 13,
    lineHeight: 18,
  },
  muted: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 16,
  },
});
