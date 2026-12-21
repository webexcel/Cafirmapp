import React, { useState, useMemo } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Text, FAB, IconButton, Chip, Button } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../theme';
import { SCREEN } from '../../../constants/routes';
import AppHeader from '../../../components/AppHeader';
import SearchBar from '../../../components/SearchBar';
import StatusBadge from '../../../components/StatusBadge';
import EmptyState from '../../../components/EmptyState';
import ConfirmDialog from '../../../components/ConfirmDialog';
import OverlayLoader from '../../../components/OverlayLoader';
import { useTasks } from '../hooks/useTasks';
import { TaskTimer, clockTime, hhmmss, liveSeconds, shortDuration, useTicker } from '../components/taskTimer';
import { formatDate } from '../../../utils/dateFormat';
import { useSelector } from 'react-redux';
import { RootState } from '../../../app/store';
import { usePermission } from '../../../context/PermissionProvider';

const statusFilters = ['All', 'Pending', 'In Progress', 'Completed'];
// Values must match the keys getViewTasks accepts on the server
const statusMap: Record<string, string> = { Pending: 'pending', 'In Progress': 'inprocess', Completed: 'completed' };

const TaskListScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { getOperationFlagsByName } = usePermission();
  const viewFlags = getOperationFlagsByName('View Task');
  const createFlags = getOperationFlagsByName('Create Task');
  const [activeFilter, setActiveFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const filters = activeFilter !== 'All' ? { status: statusMap[activeFilter] } : {};
  const { list, deleteMutation, statusMutation, timerMutation } = useTasks(filters);
  const anyRunning = (list.data || []).some((t: any) => t.timer?.state === 'running');
  const now = useTicker(anyRunning);
  const user = useSelector((s: RootState) => s.auth.user);
  const isAdminUser = Number(user?.role) === 1 || Number(user?.role) === 2;
  const [movingId, setMovingId] = useState<number | null>(null);

  // Assignees (and admins) can move a task forward without opening it
  const canMove = (item: any) =>
    isAdminUser || (item.assignTo || []).some((a: any) => Number(a.emp_id) === Number(user?.employee_id));
  const complete = (item: any) => {
    setMovingId(item.task_id);
    statusMutation.mutate({ id: item.task_id, status: '2' }, { onSettled: () => setMovingId(null) });
  };
  const timer = (item: any, action: 'start' | 'pause' | 'resume') => {
    setMovingId(item.task_id);
    timerMutation.mutate({ task_id: item.task_id, action }, { onSettled: () => setMovingId(null) });
  };

  const filtered = useMemo(() => {
    if (!list.data) return [];
    if (!search.trim()) return list.data;
    const q = search.toLowerCase();
    return list.data.filter((t: any) =>
      [t.task_name, t.client_name, t.service_name, t.status_name]
        .filter(Boolean)
        .some((v: string) => String(v).toLowerCase().includes(q)),
    );
  }, [list.data, search]);

  const handleDelete = () => {
    if (deleteId) {
      deleteMutation.mutate(deleteId);
      setDeleteId(null);
    }
  };

  const getStatusKey = (status: number | string) => {
    if (Number(status) === 0) return 'pending';
    if (Number(status) === 1) return 'inprogress';
    return 'completed';
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate(SCREEN.TASK_DETAIL, { task: item })}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.taskName} numberOfLines={1}>{item.task_name}</Text>
        <StatusBadge status={getStatusKey(item.status)} />
      </View>

      {item.client_name && (
        <View style={styles.row}>
          <Icon name="domain" size={14} color={colors.textSecondary} />
          <Text style={styles.meta}>{item.client_name}</Text>
        </View>
      )}

      <View style={styles.row}>
        <Icon name="calendar-outline" size={14} color={colors.textSecondary} />
        <Text style={styles.meta}>Due: {formatDate(item.due_date)}</Text>
      </View>

      {item.assignTo && item.assignTo.length > 0 && (
        <View style={styles.row}>
          <Icon name="account-group-outline" size={14} color={colors.textSecondary} />
          <Text style={styles.meta} numberOfLines={1}>
            {item.assignTo.map((a: any) => a.emp_name).join(', ')}
          </Text>
        </View>
      )}

      {(() => {
        const tm: TaskTimer | undefined = item.timer;
        if (!tm || tm.state === 'not_started') return null;
        const secs = liveSeconds(tm, list.dataUpdatedAt, now);
        const running = tm.state === 'running';
        return (
          <View style={[styles.timerRow, running && styles.timerRowLive]}>
            <Icon name={running ? 'record-circle' : tm.state === 'done' ? 'flag-checkered' : 'pause-circle'} size={14}
              color={running ? colors.success : colors.textSecondary} />
            <Text style={[styles.timerText, running && { color: colors.success }]}>
              {running ? `Working · ${hhmmss(secs)}` : tm.state === 'done' ? `Done · ${shortDuration(tm.team_seconds)}` : `Paused · ${shortDuration(secs)}`}
            </Text>
            {!!tm.started_at && <Text style={styles.timerSub} numberOfLines={1}>Started {clockTime(tm.started_at)}</Text>}
          </View>
        );
      })()}

      <View style={styles.cardFooter}>
        {item.priority && (
          <StatusBadge status={item.priority.toLowerCase()} label={item.priority} />
        )}
        <View style={{ flex: 1 }} />
        {canMove(item) && Number(item.status) !== 2 && (() => {
          const st = item.timer?.state;
          const busy = movingId === item.task_id;
          const action = st === 'running' ? 'pause' : st === 'paused' ? 'resume' : 'start';
          return (
            <>
              <Button compact mode="outlined" icon={action === 'pause' ? 'pause' : 'play'} style={styles.actionBtn}
                labelStyle={styles.actionLabel} disabled={busy} onPress={() => timer(item, action)}>
                {action === 'pause' ? 'Pause' : action === 'resume' ? 'Resume' : 'Start'}
              </Button>
              <Button compact mode="contained" icon="check" buttonColor={colors.success} style={styles.actionBtn}
                labelStyle={styles.actionLabel} loading={busy} disabled={busy} onPress={() => complete(item)}>
                Complete
              </Button>
            </>
          );
        })()}
        {viewFlags.showDELETE && (
          <IconButton
            icon="delete-outline"
            iconColor={colors.error}
            size={18}
            onPress={() => setDeleteId(item.task_id)}
            style={{ margin: 0 }}
          />
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.flex}>
      <AppHeader title="Tasks" />
      <OverlayLoader visible={deleteMutation.isPending} />

      <View style={styles.searchContainer}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search tasks..." />
      </View>

      {/* Status Filters */}
      <View style={styles.filters}>
        {statusFilters.map((f) => (
          <Chip
            key={f}
            selected={activeFilter === f}
            onPress={() => setActiveFilter(f)}
            style={[styles.chip, activeFilter === f && styles.chipActive]}
            textStyle={[styles.chipText, activeFilter === f && styles.chipTextActive]}
            showSelectedCheck={false}
          >
            {f}
          </Chip>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.task_id)}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshing={list.isRefetching}
        onRefresh={() => list.refetch()}
        ListEmptyComponent={
          list.isLoading ? null : <EmptyState icon="clipboard-off-outline" title="No tasks found" />
        }
      />

      {createFlags.showCREATE && (
        <FAB
          icon="plus"
          style={styles.fab}
          onPress={() => navigation.navigate(SCREEN.CREATE_TASK)}
          color="#FFF"
        />
      )}

      <ConfirmDialog
        visible={!!deleteId}
        message="Are you sure you want to delete this task?"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  timerRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, backgroundColor: colors.background },
  timerRowLive: { backgroundColor: colors.success + '14' },
  timerText: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  timerSub: { fontSize: 11, color: colors.textSecondary, flex: 1, textAlign: 'right' },
  actionBtn: { marginLeft: 6, borderRadius: 8 },
  actionLabel: { fontSize: 12, marginHorizontal: 8, marginVertical: 4 },
  flex: { flex: 1, backgroundColor: colors.background },
  searchContainer: { padding: 16, paddingBottom: 0 },
  filters: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  chip: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
  chipActive: { backgroundColor: colors.primary },
  chipText: { fontSize: 12, color: colors.textSecondary },
  chipTextActive: { color: '#FFF' },
  listContent: { padding: 16, paddingTop: 4 },
  card: {
    backgroundColor: colors.surface, borderRadius: 12, padding: 14, marginBottom: 10,
    elevation: 1, shadowColor: '#1E1B4B', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 3,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  taskName: { fontSize: 15, fontWeight: '600', color: colors.text, flex: 1, marginRight: 8 },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  meta: { fontSize: 12, color: colors.textSecondary, marginLeft: 6, flex: 1 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  fab: { position: 'absolute', right: 20, bottom: 20, backgroundColor: colors.primary, borderRadius: 16 },
});

export default TaskListScreen;
