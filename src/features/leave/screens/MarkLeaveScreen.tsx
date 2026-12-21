import React, { useMemo, useState } from 'react';
import { View, StyleSheet, FlatList, Pressable, ActivityIndicator } from 'react-native';
import { Text, Button, Dialog, Portal, TextInput } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';
import { RootState } from '../../../app/store';
import { colors, colorForName, initialsOf } from '../../../theme';
import AppHeader from '../../../components/AppHeader';
import SearchBar from '../../../components/SearchBar';
import EmptyState from '../../../components/EmptyState';
import DatePickerField from '../../../components/DatePickerField';
import { attendanceApi } from '../../../api/attendance.api';
import { formatDateToYYYYMMDD } from '../../../utils/dateFormat';
import { DayInfo, DayStatus, STATUS_STYLE, cutoffText, prettyDate, reasonText } from '../components/dayStatus';

// Admins: see who is present / on leave for a day and mark leave.
// Admin-marked leave always wins over the automatic rules (no login, or
// first login after 2 PM).

type Row = DayInfo & { employee_id: number; name: string; role: number; permission_name?: string };
const FILTERS: { key: 'all' | DayStatus; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'leave', label: 'On leave' },
  { key: 'present', label: 'Present' },
  { key: 'pending', label: 'Not yet' },
];
const LEAVE_TYPES = ['Casual', 'Sick', 'Annual', 'Unpaid'];

const shiftDate = (ymd: string, days: number) => {
  const d = new Date(`${ymd}T00:00:00`);
  d.setDate(d.getDate() + days);
  return formatDateToYYYYMMDD(d);
};

const MarkLeaveScreen: React.FC = () => {
  const user = useSelector((s: RootState) => s.auth.user);
  const isAdmin = Number(user?.role) === 1 || Number(user?.role) === 2;
  const qc = useQueryClient();
  const today = formatDateToYYYYMMDD(new Date());
  const [date, setDate] = useState(today);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | DayStatus>('all');
  const [target, setTarget] = useState<Row | null>(null);
  const [leaveType, setLeaveType] = useState('Casual');
  const [note, setNote] = useState('');

  const day = useQuery({
    queryKey: ['day-status', date],
    queryFn: async () => (await attendanceApi.getDayStatus({ date })).data.data as { employees: Row[]; summary: Record<string, number> },
    enabled: isAdmin,
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['day-status'] });
    qc.invalidateQueries({ queryKey: ['daily-status'] });
  };
  const errText = (e: any) => e?.response?.data?.message || 'Something went wrong';

  const mark = useMutation({
    mutationFn: (v: { emp_id: number; leave_type: string; reason: string }) =>
      attendanceApi.markLeave({ ...v, date }),
    onSuccess: (r) => { Toast.show({ type: 'success', text1: r.data?.message || 'Leave marked' }); setTarget(null); refresh(); },
    onError: (e) => Toast.show({ type: 'error', text1: errText(e) }),
  });
  const unmark = useMutation({
    mutationFn: (emp_id: number) => attendanceApi.unmarkLeave({ emp_id, date }),
    onSuccess: () => { Toast.show({ type: 'success', text1: 'Leave removed' }); refresh(); },
    onError: (e) => Toast.show({ type: 'error', text1: errText(e) }),
  });

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ((day.data?.employees || []) as Row[])
      .filter((r) => filter === 'all' || r.status === filter)
      .filter((r) => !q || [r.name, r.permission_name].filter(Boolean).some((v) => String(v).toLowerCase().includes(q)));
  }, [day.data, filter, search]);

  if (!isAdmin) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Mark Leave" showBack showDrawer={false} />
        <EmptyState icon="lock-outline" title="Admins only" subtitle="Only admins can mark leave." />
      </View>
    );
  }

  const summary: Record<string, number> = day.data?.summary || {};
  const cutoff: string | undefined = (day.data as any)?.cutoff;
  const openMark = (r: Row) => { setTarget(r); setLeaveType('Casual'); setNote(''); };

  const renderRow = ({ item }: { item: Row }) => {
    const st = STATUS_STYLE[item.status] || STATUS_STYLE.upcoming;
    const marked = item.reason === 'approved_leave';
    const busy = (mark.isPending && target?.employee_id === item.employee_id) || (unmark.isPending && unmark.variables === item.employee_id);
    return (
      <View style={styles.card}>
        <View style={[styles.avatar, { backgroundColor: colorForName(item.name) }]}>
          <Text style={styles.avatarText}>{initialsOf(item.name)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
          <View style={styles.statusRow}>
            <View style={[styles.pill, { backgroundColor: st.color + '1A' }]}>
              <Icon name={marked ? 'account-check' : st.icon} size={12} color={st.color} />
              <Text style={[styles.pillText, { color: st.color }]}>{marked ? 'Leave (marked)' : st.label}</Text>
            </View>
          </View>
          {!!reasonText(item, cutoff) && <Text style={styles.reason} numberOfLines={1}>{reasonText(item, cutoff)}</Text>}
        </View>
        {busy ? (
          <ActivityIndicator color={colors.primary} style={{ marginHorizontal: 12 }} />
        ) : marked ? (
          item.leave?.single_day ? (
            <Button compact mode="outlined" textColor={colors.textSecondary} onPress={() => unmark.mutate(item.employee_id)}>Remove</Button>
          ) : null
        ) : item.status !== 'off' ? (
          <Button compact mode="contained" buttonColor={colors.error} icon="calendar-remove" onPress={() => openMark(item)}>Leave</Button>
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.flex}>
      <AppHeader title="Mark Leave" showBack showDrawer={false} />
      <FlatList
        data={rows}
        keyExtractor={(r) => String(r.employee_id)}
        renderItem={renderRow}
        contentContainerStyle={styles.list}
        refreshing={day.isRefetching}
        onRefresh={() => day.refetch()}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            <View style={styles.dateRow}>
              <Pressable style={styles.arrow} onPress={() => setDate(shiftDate(date, -1))} accessibilityLabel="Previous day">
                <Icon name="chevron-left" size={24} color={colors.primary} />
              </Pressable>
              <View style={{ flex: 1 }}>
                <DatePickerField value={date} onChange={(v) => v && setDate(v)} />
              </View>
              <Pressable style={styles.arrow} onPress={() => setDate(shiftDate(date, 1))} accessibilityLabel="Next day">
                <Icon name="chevron-right" size={24} color={colors.primary} />
              </Pressable>
            </View>
            <Text style={styles.dayTitle}>
              {date === today ? 'Today · ' : ''}{prettyDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </Text>
            <View style={styles.stats}>
              {(['present', 'leave', 'pending'] as DayStatus[]).map((k) => (
                <View key={k} style={[styles.stat, { backgroundColor: STATUS_STYLE[k].color + '14' }]}>
                  <Text style={[styles.statValue, { color: STATUS_STYLE[k].color }]}>{summary[k] || 0}</Text>
                  <Text style={styles.statLabel}>{k === 'pending' ? 'Not yet' : STATUS_STYLE[k].label}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.hint}>No login, or first login after {cutoffText(cutoff)}, counts as leave. Leave you mark here always applies.</Text>
            <SearchBar value={search} onChangeText={setSearch} placeholder="Search employees..." />
            <View style={styles.filters}>
              {FILTERS.map((f) => (
                <Pressable key={f.key} onPress={() => setFilter(f.key)} style={[styles.chip, filter === f.key && styles.chipActive]}>
                  <Text style={[styles.chipText, filter === f.key && styles.chipTextActive]}>{f.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
        ListEmptyComponent={
          day.isLoading ? <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} />
            : <EmptyState icon="account-search-outline" title="No employees" subtitle="Nobody matches this filter." />
        }
      />

      <Portal>
        <Dialog visible={!!target} onDismiss={() => !mark.isPending && setTarget(null)} style={styles.dialog}>
          <Dialog.Title>Mark {target?.name} on leave</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogSub}>{prettyDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
            {target?.status === 'present' && (
              <Text style={styles.warn}>They logged in this day. Marking leave will override that.</Text>
            )}
            <Text style={styles.label}>Leave type</Text>
            <View style={styles.filters}>
              {LEAVE_TYPES.map((t) => (
                <Pressable key={t} onPress={() => setLeaveType(t)} style={[styles.chip, leaveType === t && styles.chipActive]}>
                  <Text style={[styles.chipText, leaveType === t && styles.chipTextActive]}>{t}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              mode="outlined" label="Note (optional)" value={note} onChangeText={setNote} maxLength={200}
              outlineColor={colors.border} activeOutlineColor={colors.primary} style={{ backgroundColor: colors.surface }}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setTarget(null)} disabled={mark.isPending}>Cancel</Button>
            <Button
              mode="contained" buttonColor={colors.error} loading={mark.isPending} disabled={mark.isPending}
              onPress={() => target && mark.mutate({ emp_id: target.employee_id, leave_type: leaveType, reason: note.trim() })}
            >
              Mark leave
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  list: { padding: 16, paddingBottom: 32 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  arrow: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft },
  dayTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 12 },
  stats: { flexDirection: 'row', gap: 8, marginTop: 10 },
  stat: { flex: 1, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '800' },
  statLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  hint: { fontSize: 12, color: colors.textSecondary, marginVertical: 10, lineHeight: 17 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 10 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, color: colors.text, fontWeight: '600' },
  chipTextActive: { color: colors.white },
  card: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 12, padding: 12, marginBottom: 8,
    elevation: 1, shadowColor: '#1E1B4B', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3,
  },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  avatarText: { color: colors.white, fontWeight: '700' },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  statusRow: { flexDirection: 'row', marginTop: 4 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  pillText: { fontSize: 11, fontWeight: '700' },
  reason: { fontSize: 12, color: colors.textSecondary, marginTop: 3 },
  dialog: { backgroundColor: colors.surface, borderRadius: 16 },
  dialogSub: { color: colors.textSecondary, marginBottom: 6 },
  warn: { color: colors.warning, fontSize: 13, marginBottom: 6 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginTop: 4 },
});

export default MarkLeaveScreen;
