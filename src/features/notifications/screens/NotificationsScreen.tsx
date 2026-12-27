import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, FlatList, Pressable, ActivityIndicator } from 'react-native';
import { Text } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { colors, colorForName, initialsOf } from '../../../theme';
import AppHeader from '../../../components/AppHeader';
import EmptyState from '../../../components/EmptyState';
import { SCREEN } from '../../../constants/routes';
import { taskApi } from '../../../api/task.api';
import { AppNotification } from '../../../api/notification.api';
import { useMarkAllRead, useNotificationList } from '../hooks/useNotifications';

// Chat-style feed: each notification is a message bubble from the person who
// did the work, newest at the bottom, with a date divider per day.

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const dayLabel = (d: Date) => {
  const today = new Date();
  const yesterday = new Date(Date.now() - 864e5);
  if (dayKey(d) === dayKey(today)) return 'Today';
  if (dayKey(d) === dayKey(yesterday)) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
};
const timeLabel = (d: Date) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });

const EVENT_STYLE: Record<string, { icon: string; color: string }> = {
  task_assigned: { icon: 'clipboard-arrow-down', color: colors.primary },
  task_started: { icon: 'play-circle', color: colors.accent },
  task_resumed: { icon: 'play-circle-outline', color: colors.accent },
  task_paused: { icon: 'pause-circle', color: colors.warning },
  task_completed: { icon: 'check-decagram', color: colors.success },
  default: { icon: 'bell-outline', color: colors.primary },
};

type Row =
  | { kind: 'day'; key: string; label: string }
  | { kind: 'msg'; key: string; n: AppNotification; date: Date; showSender: boolean; unread: boolean };

const NotificationsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const list = useNotificationList();
  const markAll = useMarkAllRead();
  const [opening, setOpening] = useState<number | null>(null);
  // Remember what was unread when the screen opened, so the highlight stays
  // visible even after everything is marked read on the server.
  const unreadOnOpen = useRef<Set<number> | null>(null);

  useEffect(() => {
    if (!list.data) return;
    if (!unreadOnOpen.current) {
      unreadOnOpen.current = new Set(list.data.filter((n: AppNotification) => !n.is_read).map((n: AppNotification) => n.notification_id));
    }
    if (list.data.some((n: AppNotification) => !n.is_read)) markAll.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.data]);

  // Oldest -> newest with day dividers; FlatList is inverted so we feed newest first.
  const rows = useMemo<Row[]>(() => {
    const items = [...(list.data || [])].sort((a, b) => a.notification_id - b.notification_id);
    const out: Row[] = [];
    let lastDay = '';
    let lastActor: number | null | undefined;
    for (const n of items) {
      const date = new Date(n.created_at);
      const dk = dayKey(date);
      if (dk !== lastDay) {
        out.push({ kind: 'day', key: `d-${dk}`, label: dayLabel(date) });
        lastDay = dk;
        lastActor = undefined;
      }
      const unread = unreadOnOpen.current?.has(n.notification_id) ?? !n.is_read;
      out.push({ kind: 'msg', key: `n-${n.notification_id}`, n, date, showSender: n.actor_id !== lastActor, unread });
      lastActor = n.actor_id;
    }
    return out.reverse();
  }, [list.data]);

  const openTask = async (n: AppNotification) => {
    if (!n.task_id) return;
    setOpening(n.notification_id);
    try {
      const tasks = (await taskApi.getViewTasks({})).data?.data || [];
      const task = tasks.find((t: any) => Number(t.task_id) === Number(n.task_id));
      if (task) navigation.navigate(SCREEN.TASK_DETAIL, { task });
      else Toast.show({ type: 'info', text1: 'This task is no longer available' });
    } catch {
      Toast.show({ type: 'error', text1: 'Could not open the task' });
    } finally {
      setOpening(null);
    }
  };

  const renderRow = ({ item }: { item: Row }) => {
    if (item.kind === 'day') {
      return (
        <View style={styles.dayWrap}>
          <Text style={styles.dayText}>{item.label}</Text>
        </View>
      );
    }
    const { n, date, showSender, unread } = item;
    const name = n.actor_name || 'Someone';
    const tint = colorForName(name);
    const ev = EVENT_STYLE[n.type] || EVENT_STYLE.default;
    return (
      <View style={[styles.msgRow, !showSender && { marginTop: 2 }]}>
        <View style={styles.avatarSlot}>
          {showSender && (
            <View style={[styles.avatar, { backgroundColor: tint }]}>
              <Text style={styles.avatarText}>{initialsOf(name)}</Text>
            </View>
          )}
        </View>
        <View style={{ flex: 1 }}>
          {showSender && <Text style={[styles.sender, { color: tint }]}>{name}</Text>}
          <Pressable
            onPress={() => openTask(n)}
            style={({ pressed }) => [styles.bubble, unread && styles.bubbleUnread, pressed && { opacity: 0.85 }]}
          >
            <View style={styles.bubbleHead}>
              <Icon name={ev.icon} size={16} color={ev.color} />
              <Text style={[styles.bubbleTitle, { color: ev.color }]}>{n.title}</Text>
              {unread && <View style={styles.newDot} />}
            </View>
            <Text style={styles.bubbleText}>{n.message}</Text>
            <View style={styles.bubbleFoot}>
              {!!n.task_id && (
                <View style={styles.openLink}>
                  {opening === n.notification_id
                    ? <ActivityIndicator size="small" color={colors.primary} />
                    : <Icon name="open-in-new" size={13} color={colors.primary} />}
                  <Text style={styles.openText}>View task</Text>
                </View>
              )}
              <View style={{ flex: 1 }} />
              <Text style={styles.time}>{timeLabel(date)}</Text>
            </View>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.flex}>
      <AppHeader title="Notifications" showBack showDrawer={false} />
      {list.isLoading ? (
        <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>
      ) : rows.length === 0 ? (
        <EmptyState icon="bell-check-outline" title="You're all caught up" subtitle="New tasks assigned to you, and updates on tasks you work on, show up here." />
      ) : (
        <FlatList
          inverted
          data={rows}
          keyExtractor={(r) => r.key}
          renderItem={renderRow}
          contentContainerStyle={[styles.listContent, { paddingTop: insets.bottom + 36 }]}
          refreshing={list.isRefetching}
          onRefresh={() => list.refetch()}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { paddingHorizontal: 12, paddingVertical: 12 },
  dayWrap: { alignItems: 'center', marginVertical: 12 },
  dayText: {
    fontSize: 11, fontWeight: '600', color: colors.textSecondary, backgroundColor: colors.border + '99',
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: 'hidden',
  },
  msgRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 10, paddingRight: 28 },
  avatarSlot: { width: 40, alignItems: 'center' },
  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  avatarText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  sender: { fontSize: 12, fontWeight: '700', marginLeft: 4, marginBottom: 3 },
  bubble: {
    backgroundColor: colors.surface, borderRadius: 14, borderTopLeftRadius: 4, padding: 12,
    elevation: 1, shadowColor: '#1E1B4B', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3,
  },
  bubbleUnread: { backgroundColor: colors.primarySoft },
  bubbleHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  bubbleTitle: { fontSize: 12, fontWeight: '700', flex: 1 },
  newDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.error },
  bubbleText: { fontSize: 14, color: colors.text, lineHeight: 20 },
  bubbleFoot: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  openLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  openText: { fontSize: 12, fontWeight: '600', color: colors.primary },
  time: { fontSize: 11, color: colors.textSecondary },
});

export default NotificationsScreen;
