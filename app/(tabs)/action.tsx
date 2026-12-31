import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  loadBreakthroughTasks,
  saveBreakthroughTasks,
  type BreakthroughTask,
} from '@/lib/breakthroughTasksStorage';
import { loadTotals, saveTotals, todayKey } from '@/lib/focusStorage';
import { formatHMS } from '@/lib/timeFormat';

export default function ActionScreen() {
  const insets = useSafeAreaInsets();
  const [hydrated, setHydrated] = useState(false);
  const [tasks, setTasks] = useState<BreakthroughTask[]>([]);
  const [draft, setDraft] = useState('');
  const [editingTask, setEditingTask] = useState<BreakthroughTask | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [executingTitle, setExecutingTitle] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    void (async () => {
      const list = await loadBreakthroughTasks();
      setTasks(list);
      setHydrated(true);
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void saveBreakthroughTasks(tasks);
  }, [tasks, hydrated]);

  useEffect(() => {
    if (startedAt === null) return;
    const id = setInterval(() => setTick((n) => n + 1), 250);
    return () => clearInterval(id);
  }, [startedAt]);

  const elapsedSec = useMemo(() => {
    if (startedAt === null) return 0;
    return Math.floor((Date.now() - startedAt) / 1000);
  }, [startedAt, tick]);

  const { activeTasks, doneTasks } = useMemo(() => {
    const active: BreakthroughTask[] = [];
    const done: BreakthroughTask[] = [];
    for (const t of tasks) {
      if (t.completedAt == null) active.push(t);
      else done.push(t);
    }
    done.sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
    return { activeTasks: active, doneTasks: done };
  }, [tasks]);

  const toggleComplete = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((x) => {
        if (x.id !== id) return x;
        return x.completedAt == null ? { ...x, completedAt: Date.now() } : { ...x, completedAt: null };
      })
    );
  }, []);

  const beginExecute = useCallback((title: string) => {
    setExecutingTitle(title);
    setStartedAt(Date.now());
    setTick(0);
  }, []);

  const endExecute = useCallback(() => {
    const start = startedAt;
    setExecutingTitle(null);
    setStartedAt(null);

    if (start === null) return;
    const sec = Math.floor((Date.now() - start) / 1000);
    if (sec <= 0) return;

    void (async () => {
      const totals = await loadTotals();
      const key = todayKey();
      const next = { ...totals, [key]: (totals[key] ?? 0) + sec };
      await saveTotals(next);
    })();
  }, [startedAt]);

  const addTask = useCallback(() => {
    const title = draft.trim();
    if (!title) return;
    setTasks((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`, title, completedAt: null },
    ]);
    setDraft('');
  }, [draft]);

  const openEdit = useCallback((t: BreakthroughTask) => {
    setEditingTask(t);
    setEditDraft(t.title);
  }, []);

  const cancelEdit = useCallback(() => {
    setEditingTask(null);
    setEditDraft('');
  }, []);

  const saveEdit = useCallback(() => {
    const title = editDraft.trim();
    if (!editingTask) return;
    if (!title) {
      cancelEdit();
      return;
    }
    setTasks((prev) => prev.map((x) => (x.id === editingTask.id ? { ...x, title } : x)));
    cancelEdit();
  }, [editDraft, editingTask, cancelEdit]);

  const confirmDelete = useCallback((t: BreakthroughTask) => {
    Alert.alert('删除任务', `确定删除「${t.title.slice(0, 40)}${t.title.length > 40 ? '…' : ''}」吗？`, [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: () => setTasks((prev) => prev.filter((x) => x.id !== t.id)),
      },
    ]);
  }, []);

  if (!hydrated) {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top }]}>
        <Text style={styles.muted}>加载中</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={insets.top}>
      <View style={[styles.screen, { paddingBottom: insets.bottom + 16 }]}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.content, { paddingTop: insets.top + 20 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Text style={styles.pageTitle}>今日破冰任务</Text>
          <Text style={styles.pageRule}>
            左侧方框点一下即完成并归档到「我完成了」；在归档里再点方框可撤回待办。执行期间将全屏计时。
          </Text>

          <Text style={styles.addSectionLabel}>添加任务</Text>
          <View style={styles.addRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="写下你要破冰的事"
              placeholderTextColor="rgba(255,255,255,0.28)"
              style={styles.addInput}
              returnKeyType="done"
              onSubmitEditing={addTask}
            />
            <Pressable
              onPress={addTask}
              style={({ pressed }) => [styles.addBtn, pressed && styles.addBtnPressed]}>
              <Text style={styles.addBtnText}>添加</Text>
            </Pressable>
          </View>

          <Text style={styles.listSectionLabel}>待完成</Text>
          <View style={styles.list}>
            {tasks.length === 0 ? (
              <Text style={styles.emptyHint}>暂无任务，在上方添加后会出现列表。</Text>
            ) : activeTasks.length === 0 ? (
              <Text style={styles.emptyHint}>暂无待办，任务完成后会出现在下方「我完成了」。</Text>
            ) : (
              activeTasks.map((t) => (
                <View key={t.id} style={styles.row}>
                  <Pressable
                    onPress={() => toggleComplete(t.id)}
                    style={({ pressed }) => [styles.checkHit, pressed && styles.checkHitPressed]}
                    hitSlop={6}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: false }}>
                    <View style={styles.checkBox} />
                  </Pressable>
                  <Text style={styles.taskTitle} numberOfLines={3}>
                    {t.title}
                  </Text>
                  <View style={styles.rowActions}>
                    <Pressable
                      onPress={() => openEdit(t)}
                      style={({ pressed }) => [styles.textBtn, pressed && styles.textBtnPressed]}
                      hitSlop={8}>
                      <Text style={styles.textBtnLabel}>编辑</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => confirmDelete(t)}
                      style={({ pressed }) => [styles.textBtn, pressed && styles.textBtnPressed]}
                      hitSlop={8}>
                      <Text style={styles.textBtnDanger}>删除</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => beginExecute(t.title)}
                      style={({ pressed }) => [styles.execBtn, pressed && styles.execBtnPressed]}>
                      <Text style={styles.execBtnText}>执行</Text>
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </View>

          <Text style={styles.archiveTitle}>我完成了</Text>
          <Text style={styles.archiveSub}>已完成任务归档于此，可点方框移回待办。</Text>
          <View style={styles.list}>
            {doneTasks.length === 0 ? (
              <Text style={styles.emptyHint}>还没有已归档任务。</Text>
            ) : (
              doneTasks.map((t) => (
                <View key={t.id} style={styles.row}>
                  <Pressable
                    onPress={() => toggleComplete(t.id)}
                    style={({ pressed }) => [styles.checkHit, pressed && styles.checkHitPressed]}
                    hitSlop={6}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: true }}>
                    <View style={[styles.checkBox, styles.checkBoxOn]}>
                      <Text style={styles.checkMark}>✓</Text>
                    </View>
                  </Pressable>
                  <Text style={[styles.taskTitle, styles.taskTitleDone]} numberOfLines={4}>
                    {t.title}
                  </Text>
                  <View style={styles.rowActions}>
                    <Pressable
                      onPress={() => openEdit(t)}
                      style={({ pressed }) => [styles.textBtn, pressed && styles.textBtnPressed]}
                      hitSlop={8}>
                      <Text style={styles.textBtnLabel}>编辑</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => confirmDelete(t)}
                      style={({ pressed }) => [styles.textBtn, pressed && styles.textBtnPressed]}
                      hitSlop={8}>
                      <Text style={styles.textBtnDanger}>删除</Text>
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </View>
        </ScrollView>

      <Modal
        visible={editingTask !== null}
        animationType="fade"
        transparent={false}
        onRequestClose={cancelEdit}>
        <KeyboardAvoidingView
          style={styles.editShell}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[styles.editInner, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
            <ExpoStatusBar style="light" />
            <Text style={styles.editTitle}>编辑任务</Text>
            <TextInput
              value={editDraft}
              onChangeText={setEditDraft}
              placeholder="任务内容"
              placeholderTextColor="rgba(255,255,255,0.28)"
              style={styles.editInput}
              multiline
              autoFocus
            />
            <View style={styles.editBtnRow}>
              <Pressable
                onPress={cancelEdit}
                style={({ pressed }) => [styles.editSecondary, pressed && styles.editBtnPressed]}>
                <Text style={styles.editSecondaryText}>取消</Text>
              </Pressable>
              <Pressable
                onPress={saveEdit}
                style={({ pressed }) => [styles.editPrimary, pressed && styles.editBtnPressed]}>
                <Text style={styles.editPrimaryText}>保存</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={executingTitle !== null}
        animationType="fade"
        transparent={false}
        statusBarTranslucent
        onRequestClose={endExecute}>
        <View style={[styles.timerShell, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
          <ExpoStatusBar style="light" />
          {Platform.OS === 'android' ? <StatusBar backgroundColor="#000" barStyle="light-content" /> : null}
          <View>
            <Text style={styles.timerLabel}>当前破冰</Text>
            <Text style={styles.timerTask}>{executingTitle ?? ''}</Text>
          </View>

          <View style={styles.timerCenter}>
            <Text style={styles.timerDigits}>{formatHMS(elapsedSec)}</Text>
            <Text style={styles.timerCaption}>专注计时 · 不可分心的窗口</Text>
          </View>

          <Pressable
            onPress={endExecute}
            style={({ pressed }) => [styles.endBtn, pressed && styles.endBtnPressed]}>
            <Text style={styles.endBtnText}>结束执行</Text>
          </Pressable>
        </View>
      </Modal>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000',
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  muted: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 15,
    fontWeight: '600',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  pageTitle: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 1,
  },
  pageRule: {
    color: 'rgba(255,255,255,0.42)',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 10,
    marginBottom: 20,
    lineHeight: 20,
  },
  addSectionLabel: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
    marginBottom: 28,
  },
  addInput: {
    flex: 1,
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    paddingVertical: 14,
    paddingHorizontal: 0,
    minHeight: 48,
  },
  addBtn: {
    justifyContent: 'center',
    paddingHorizontal: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    minWidth: 72,
  },
  addBtnPressed: {
    opacity: 0.82,
  },
  addBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center',
  },
  listSectionLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  archiveTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginTop: 28,
    marginBottom: 6,
  },
  archiveSub: {
    color: 'rgba(255,255,255,0.38)',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 12,
    lineHeight: 18,
  },
  list: {},
  checkHit: {
    marginTop: 2,
    paddingRight: 10,
  },
  checkHitPressed: {
    opacity: 0.75,
  },
  checkBox: {
    width: 22,
    height: 22,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  checkBoxOn: {
    backgroundColor: '#fff',
  },
  checkMark: {
    color: '#000',
    fontSize: 13,
    fontWeight: '900',
    marginTop: -1,
  },
  emptyHint: {
    color: 'rgba(255,255,255,0.38)',
    fontSize: 14,
    fontWeight: '600',
    paddingVertical: 12,
    lineHeight: 20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingVertical: 18,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.12)',
    gap: 8,
  },
  taskTitle: {
    flex: 1,
    minWidth: 0,
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  taskTitleDone: {
    textDecorationLine: 'line-through',
    color: 'rgba(255,255,255,0.42)',
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 6,
  },
  textBtn: {
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  textBtnPressed: {
    opacity: 0.65,
  },
  textBtnLabel: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 13,
    fontWeight: '800',
  },
  textBtnDanger: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 13,
    fontWeight: '800',
  },
  execBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: '#fff',
  },
  execBtnPressed: {
    opacity: 0.85,
  },
  execBtnText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1,
  },
  timerShell: {
    flex: 1,
    backgroundColor: '#000',
    paddingHorizontal: 24,
    justifyContent: 'space-between',
  },
  timerLabel: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  timerTask: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 12,
    lineHeight: 30,
  },
  timerCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 24,
  },
  timerDigits: {
    color: '#fff',
    fontSize: 64,
    fontWeight: '900',
    letterSpacing: 2,
    textAlign: 'center',
  },
  timerCaption: {
    color: 'rgba(255,255,255,0.38)',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 16,
  },
  endBtn: {
    width: '100%',
    paddingVertical: 18,
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  endBtnPressed: {
    opacity: 0.88,
  },
  endBtnText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 2,
  },
  editShell: {
    flex: 1,
    backgroundColor: '#000',
  },
  editInner: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  editTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '900',
    marginBottom: 20,
    letterSpacing: 0.5,
  },
  editInput: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 26,
    minHeight: 120,
    paddingVertical: 12,
    marginBottom: 28,
  },
  editBtnRow: {
    flexDirection: 'row',
    gap: 12,
  },
  editSecondary: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  editSecondaryText: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 15,
    fontWeight: '800',
  },
  editPrimary: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  editPrimaryText: {
    color: '#000',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 1,
  },
  editBtnPressed: {
    opacity: 0.88,
  },
});
