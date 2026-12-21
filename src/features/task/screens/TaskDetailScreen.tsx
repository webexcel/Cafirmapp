import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Pressable } from 'react-native';
import { Text, Button } from 'react-native-paper';
import { useSelector } from 'react-redux';
import { RootState } from '../../../app/store';
import { TaskTimer, clockTime, hhmmss, liveSeconds, shortDuration, useTicker } from '../components/taskTimer';
import { useTasks } from '../hooks/useTasks';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useRoute } from '@react-navigation/native';
import { colors } from '../../../theme';
import AppHeader from '../../../components/AppHeader';
import StatusBadge from '../../../components/StatusBadge';
import { formatDate } from '../../../utils/dateFormat';

const getStatusKey = (status: number | string) => {
  if (Number(status) === 0) return 'pending';
  if (Number(status) === 1) return 'inprogress';
  return 'completed';
};

const STATUS_OPTIONS = [
  { value: '0', label: 'Pending', icon: 'clock-outline', color: colors.warning },
  { value: '1', label: 'In Progress', icon: 'progress-clock', color: colors.accent },
  { value: '2', label: 'Completed', icon: 'check-circle', color: colors.success },
];
const PRIORITY_OPTIONS = [
  { value: 'Low', label: 'Low', icon: 'arrow-down', color: colors.success },
  { value: 'Medium', label: 'Medium', icon: 'equal', color: colors.warning },
  { value: 'Critical', label: 'Critical', icon: 'alert', color: colors.error },
];

const Choice: React.FC<{
  options: typeof STATUS_OPTIONS; selected: string; disabled?: boolean; onSelect: (v: string) => void;
}> = ({ options, selected, disabled, onSelect }) => (
  <View style={styles.choiceRow}>
    {options.map((o) => {
      const active = o.value.toLowerCase() === String(selected).toLowerCase();
      return (
        <Pressable
          key={o.value}
          disabled={disabled || active}
          onPress={() => onSelect(o.value)}
          style={[styles.choice, active && { backgroundColor: o.color, borderColor: o.color }, disabled && !active && { opacity: 0.5 }]}
        >
          <Icon name={o.icon} size={16} color={active ? '#fff' : o.color} />
          <Text style={[styles.choiceText, { color: active ? '#fff' : colors.text }]} numberOfLines={1}>{o.label}</Text>
        </Pressable>
      );
    })}
  </View>
);

const Field: React.FC<{ icon: string; label: string; value: string }> = ({ icon, label, value }) => (
  <View style={styles.field}>
    <Icon name={icon} size={20} color={colors.accent} style={{ marginRight: 14 }} />
    <View style={{ flex: 1 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{value || 'N/A'}</Text>
    </View>
  </View>
);

const TaskDetailScreen: React.FC = () => {
  const route = useRoute<any>();
  const initial = route.params?.task;
  const { list, statusMutation, timerMutation } = useTasks();
  // Use the freshest copy of the task (timer state changes as people work)
  const task = (list.data || []).find((t: any) => t.task_id === initial?.task_id) || initial;
  const user = useSelector((s: RootState) => s.auth.user);
  const tm: TaskTimer | undefined = task?.timer;
  const now = useTicker(tm?.state === 'running');
  const fetchedAt = list.dataUpdatedAt || Date.now();
  const isAdminUser = Number(user?.role) === 1 || Number(user?.role) === 2;
  const canWork = isAdminUser || (task?.assignTo || []).some((a: any) => Number(a.emp_id) === Number(user?.employee_id));
  const [status, setStatus] = useState<string>(String(Number(task?.status ?? 0)));
  const [priority, setPriority] = useState<string>(task?.priority || '');
  const busy = statusMutation.isPending || timerMutation.isPending;
  // Keep the status chips in step when the timer moves the task along
  React.useEffect(() => { if (task) setStatus(String(Number(task.status ?? 0))); }, [task?.status]);

  const change = (field: 'status' | 'priority', value: string) => {
    const prev = field === 'status' ? status : priority;
    (field === 'status' ? setStatus : setPriority)(value); // show it right away
    statusMutation.mutate(
      { id: task.task_id, [field]: value },
      { onError: () => (field === 'status' ? setStatus : setPriority)(prev) }, // undo on failure
    );
  };

  if (!task) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Task Detail" showBack showDrawer={false} />
        <View style={styles.loader}>
          <Text style={{ color: colors.textSecondary }}>Task not found</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <AppHeader title="Task Detail" showBack showDrawer={false} />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Header Card */}
        <View style={styles.headerCard}>
          <Text style={styles.taskName}>{task.task_name}</Text>
          <View style={styles.badges}>
            <StatusBadge status={getStatusKey(status)} />
            {!!priority && (
              <StatusBadge status={priority.toLowerCase() as any} label={priority} />
            )}
          </View>
        </View>

        {/* Work timer: Start records the time; Pause / Resume; admins are notified */}
        {canWork && tm && (
          <View style={[styles.detailsCard, tm.state === 'running' && styles.timerLive]}>
            <View style={styles.timerHead}>
              <Icon name={tm.state === 'running' ? 'record-circle' : tm.state === 'done' ? 'flag-checkered' : 'timer-outline'} size={18}
                color={tm.state === 'running' ? colors.success : colors.primary} />
              <Text style={styles.sectionTitleInline}>
                {tm.state === 'running' ? 'Working now' : tm.state === 'paused' ? 'Paused' : tm.state === 'done' ? 'Completed' : 'Not started'}
              </Text>
            </View>
            <Text style={styles.timerBig}>{hhmmss(liveSeconds(tm, fetchedAt, now))}</Text>
            <Text style={styles.timerMeta}>
              {tm.started_at ? `Started ${clockTime(tm.started_at)}` : 'Tap Start when you begin — the time is recorded'}
              {tm.team_seconds > tm.my_seconds ? ` · Team ${shortDuration(tm.team_seconds)}` : ''}
            </Text>
            {tm.running_names.length > 0 && tm.state !== 'running' && (
              <Text style={styles.timerMeta}>Working now: {tm.running_names.join(', ')}</Text>
            )}
            {tm.state !== 'done' && (
              <View style={styles.timerBtns}>
                <Button
                  mode={tm.state === 'running' ? 'outlined' : 'contained'}
                  icon={tm.state === 'running' ? 'pause' : 'play'}
                  style={{ flex: 1 }} disabled={busy} loading={timerMutation.isPending}
                  onPress={() => timerMutation.mutate({ task_id: task.task_id, action: tm.state === 'running' ? 'pause' : tm.state === 'paused' ? 'resume' : 'start' })}
                >
                  {tm.state === 'running' ? 'Pause' : tm.state === 'paused' ? 'Resume' : 'Start'}
                </Button>
                <Button mode="contained" icon="check" buttonColor={colors.success} style={{ flex: 1 }} disabled={busy}
                  onPress={() => change('status', '2')}>
                  Complete
                </Button>
              </View>
            )}
          </View>
        )}

        {/* Change status / priority */}
        <View style={styles.detailsCard}>
          <Text style={styles.sectionTitle}>Status</Text>
          <Choice options={STATUS_OPTIONS} selected={status} disabled={busy} onSelect={(v) => change('status', v)} />
          <Text style={[styles.sectionTitle, { marginTop: 16 }]}>Priority</Text>
          <Choice options={PRIORITY_OPTIONS} selected={priority} disabled={busy} onSelect={(v) => change('priority', v)} />
        </View>

        {/* Details */}
        <View style={styles.detailsCard}>
          <Text style={styles.sectionTitle}>Details</Text>
          <Field icon="domain" label="Client" value={task.client_name} />
          <Field icon="cog-outline" label="Service" value={task.service_name} />
          <Field icon="calendar-outline" label="Assigned Date" value={formatDate(task.assigned_date)} />
          <Field icon="calendar-clock-outline" label="Due Date" value={formatDate(task.due_date)} />
          <Field icon="clock-outline" label="Total Time" value={task.total_time || '0:00'} />
          <Field icon="calendar-text-outline" label="Financial Year" value={task.year_name} />
        </View>

        {/* Assigned Employees */}
        {task.assignTo && task.assignTo.length > 0 && (
          <View style={styles.detailsCard}>
            <Text style={styles.sectionTitle}>Assigned To</Text>
            {task.assignTo.map((emp: any, i: number) => (
              <View key={i} style={styles.empRow}>
                <View style={styles.empAvatar}>
                  <Text style={styles.empAvatarText}>{emp.emp_name?.charAt(0)?.toUpperCase()}</Text>
                </View>
                <Text style={styles.empName}>{emp.emp_name}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  timerLive: { borderWidth: 1.5, borderColor: colors.success + '66' },
  timerHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionTitleInline: { fontSize: 15, fontWeight: '700', color: colors.text },
  timerBig: { fontSize: 34, fontWeight: '800', color: colors.text, marginTop: 6, fontVariant: ['tabular-nums'] },
  timerMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  timerBtns: { flexDirection: 'row', gap: 10, marginTop: 14 },
  flex: { flex: 1, backgroundColor: colors.background },
  loader: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, paddingBottom: 32 },
  headerCard: {
    backgroundColor: colors.surface, borderRadius: 12, padding: 16, marginBottom: 12,
    elevation: 1, shadowColor: '#1E1B4B', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 3,
  },
  taskName: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 10 },
  badges: { flexDirection: 'row', gap: 8 },
  detailsCard: {
    backgroundColor: colors.surface, borderRadius: 12, padding: 16, marginBottom: 12,
    elevation: 1, shadowColor: '#1E1B4B', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 3,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 12 },
  field: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  fieldLabel: { fontSize: 11, color: colors.textSecondary },
  fieldValue: { fontSize: 14, fontWeight: '500', color: colors.text, marginTop: 1 },
  choiceRow: { flexDirection: 'row', gap: 8 },
  choice: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 10, paddingHorizontal: 6, borderRadius: 10, borderWidth: 1.5, borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  choiceText: { fontSize: 13, fontWeight: '600' },
  empRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  empAvatar: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary + '15',
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  empAvatarText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  empName: { fontSize: 14, fontWeight: '500', color: colors.text },
});

export default TaskDetailScreen;
