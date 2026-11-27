import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { Text, Menu, Button } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { colors } from '../../../theme';
import { RootState } from '../../../app/store';
import AppHeader from '../../../components/AppHeader';
import EmptyState from '../../../components/EmptyState';
import StatusBadge from '../../../components/StatusBadge';
import DatePickerField from '../../../components/DatePickerField';
import { employeeApi } from '../../../api/employee.api';
import { timesheetApi } from '../../../api/timesheet.api';
import { SCREEN } from '../../../constants/routes';
import { formatDate, formatDateToYYYYMMDD } from '../../../utils/dateFormat';

// "Timesheet" menu entry: pick an employee and a period, then see every
// client / service / task they are allotted and the time they logged.
// The weekly entry editor is still reachable from the header button.

type Period = 'week' | 'month' | 'lastMonth' | 'custom';
type View_ = 'clients' | 'entries';

const PERIODS: { key: Period; label: string }[] = [
  { key: 'week', label: 'This week' },
  { key: 'month', label: 'This month' },
  { key: 'lastMonth', label: 'Last month' },
  { key: 'custom', label: 'Custom' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const TASK_STATUS:Record<string, { key: string; label: string }> = {
  '0': { key: 'pending', label: 'Pending' },
  '1': { key: 'inprogress', label: 'In Progress' },
  '2': { key: 'completed', label: 'Completed' },
};

const periodRange = (p: Period): [string, string] => {
  const now = new Date();
  if (p === 'week') {
    const start = new Date(now);
    start.setDate(now.getDate() - ((now.getDay() + 6) % 7)); // Monday
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return [formatDateToYYYYMMDD(start), formatDateToYYYYMMDD(end)];
  }
  if (p === 'lastMonth') {
    return [
      formatDateToYYYYMMDD(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
      formatDateToYYYYMMDD(new Date(now.getFullYear(), now.getMonth(), 0)),
    ];
  }
  return [
    formatDateToYYYYMMDD(new Date(now.getFullYear(), now.getMonth(), 1)),
    formatDateToYYYYMMDD(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  ];
};

const hm = (minutes: number) => {
  const m = Math.max(0, Math.round(Number(minutes) || 0));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (!h) return `${r}m`;
  return r ? `${h}h ${r}m` : `${h}h`;
};

const TimesheetTabsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const user = useSelector((s: RootState) => s.auth.user);
  const isAdmin = Number(user?.role) === 1 || Number(user?.role) === 2;

  const [employees, setEmployees] = useState<any[]>([]);
  const [empId, setEmpId] = useState<number | null>(user?.employee_id ?? null);
  const [menuVisible, setMenuVisible] = useState(false);
  const [period, setPeriod] = useState<Period>('month');
  const [customStart, setCustomStart] = useState(periodRange('month')[0]);
  const [customEnd, setCustomEnd] = useState(periodRange('month')[1]);
  const [view, setView] = useState<View_>('clients');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isAdmin) return;
    employeeApi.getByPermission({ emp_id: user?.employee_id ?? 0 })
      .then((r) => setEmployees(r.data.data || []))
      .catch(() => {});
  }, [isAdmin, user?.employee_id]);

  const [startdate, enddate] = period === 'custom' ? [customStart, customEnd] : periodRange(period);

  const summaryQuery = useQuery({
    queryKey: ['timesheetSummary', empId, startdate, enddate],
    queryFn: async () => {
      const res = await timesheetApi.getEmployeeSummary({ emp_id: empId!, startdate, enddate });
      return res.data.data as { summary: any; clients: any[]; entries: any[] };
    },
    enabled: !!empId && !!startdate && !!enddate && startdate <= enddate,
  });

  const data = summaryQuery.data;
  const summary = data?.summary;
  const clients = data?.clients || [];
  const entries = data?.entries || [];
  const maxClientMinutes = useMemo(
    () => Math.max(1, ...clients.map((c) => c.total_minutes || 0)),
    [clients],
  );

  const empName = empId === user?.employee_id && !isAdmin
    ? user?.name
    : employees.find((e) => e.employee_id === empId)?.name || (empId === user?.employee_id ? user?.name : '');

  const toggle = (key: string) => setExpanded((s) => ({ ...s, [key]: !s[key] }));

  const renderClient = (c: any, idx: number) => {
    const key = String(c.client_id ?? `none-${idx}`);
    const open = expanded[key] ?? idx === 0;
    const allotted = c.services.reduce((n: number, s: any) => n + s.tasks.length, 0);
    return (
      <View key={key} style={styles.card}>
        <TouchableOpacity onPress={() => toggle(key)} activeOpacity={0.7}>
          <View style={styles.cardHead}>
            <View style={styles.clientIcon}>
              <Icon name="domain" size={18} color={colors.accent} />
            </View>
            <View style={styles.flex1}>
              <Text style={styles.clientName} numberOfLines={1}>{c.client_name}</Text>
              <Text style={styles.subtle}>
                {c.services.length} service{c.services.length === 1 ? '' : 's'} · {allotted} task{allotted === 1 ? '' : 's'}
              </Text>
            </View>
            <Text style={[styles.timePill, !c.total_minutes && styles.timePillZero]}>{hm(c.total_minutes)}</Text>
            <Icon name={open ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textSecondary} />
          </View>
          <View style={styles.barTrack}>
            <View style={[styles.barFill, { width: `${(c.total_minutes / maxClientMinutes) * 100}%` }]} />
          </View>
        </TouchableOpacity>

        {open && c.services.map((s: any) => (
          <View key={String(s.service_id)} style={styles.service}>
            <View style={styles.serviceHead}>
              <Icon name="briefcase-outline" size={14} color={colors.primary} />
              <Text style={styles.serviceName}>{s.service_name}</Text>
              <Text style={styles.serviceTime}>{hm(s.total_minutes)}</Text>
            </View>
            {s.tasks.map((t: any) => {
              const st = TASK_STATUS[String(t.task_status)];
              return (
                <View key={t.task_id} style={styles.task}>
                  <View style={styles.flex1}>
                    <Text style={styles.taskName} numberOfLines={2}>{t.task_name}</Text>
                    <Text style={styles.subtle}>
                      {[t.year_name, t.due_date && `Due ${formatDate(t.due_date)}`, t.entries ? `${t.entries} entr${t.entries === 1 ? 'y' : 'ies'}` : null]
                        .filter(Boolean).join(' · ')}
                    </Text>
                    <View style={styles.tagRow}>
                      {st && <StatusBadge status={st.key} label={st.label} />}
                      {!t.allotted && <Text style={styles.tagMuted}>Not allotted</Text>}
                      {t.allotted && !t.total_minutes && <Text style={styles.tagWarn}>No time logged</Text>}
                    </View>
                  </View>
                  <Text style={[styles.taskTime, !t.total_minutes && styles.taskTimeZero]}>{hm(t.total_minutes)}</Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    );
  };

  const renderEntry = (e: any) => (
    <View key={e.time_sheet_id} style={styles.entry}>
      <View style={styles.entryDate}>
        <Text style={styles.entryDay}>{e.date?.slice(8, 10)}</Text>
        <Text style={styles.entryMon}>{MONTHS[Number(e.date?.slice(5, 7)) - 1] || ''}</Text>
      </View>
      <View style={styles.flex1}>
        <Text style={styles.taskName} numberOfLines={1}>{e.client_name || 'No client'}</Text>
        <Text style={styles.subtle} numberOfLines={1}>
          {[e.service_name, e.task_name].filter(Boolean).join(' · ') || '—'}
        </Text>
        {!!e.description && <Text style={styles.entryDesc} numberOfLines={2}>{e.description}</Text>}
      </View>
      <Text style={styles.taskTime}>{hm(e.total_minutes)}</Text>
    </View>
  );

  return (
    <View style={styles.screen}>
      <AppHeader title="Timesheet" showBack showDrawer={false} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={summaryQuery.isRefetching} onRefresh={() => summaryQuery.refetch()} colors={[colors.primary]} />
        }
      >
        {/* Filters */}
        <View style={styles.filters}>
          <View style={styles.filterTop}>
            <View style={styles.flex1}>
              <Text style={styles.label}>Employee</Text>
              <Menu
                visible={menuVisible}
                onDismiss={() => setMenuVisible(false)}
                anchor={
                  <TouchableOpacity
                    style={styles.dropdown}
                    disabled={!isAdmin}
                    onPress={() => setMenuVisible(true)}
                  >
                    <Icon name="account-outline" size={18} color={colors.textSecondary} />
                    <Text style={[styles.dropdownText, !empName && { color: colors.disabled }]} numberOfLines={1}>
                      {empName || 'Select employee'}
                    </Text>
                    {isAdmin && <Icon name="menu-down" size={20} color={colors.textSecondary} />}
                  </TouchableOpacity>
                }
              >
                <ScrollView style={{ maxHeight: 360 }}>
                  {employees.map((e: any) => (
                    <Menu.Item
                      key={e.employee_id}
                      title={e.name}
                      onPress={() => { setEmpId(e.employee_id); setExpanded({}); setMenuVisible(false); }}
                    />
                  ))}
                </ScrollView>
              </Menu>
            </View>
            <Button
              mode="outlined"
              compact
              icon="calendar-edit"
              style={styles.weeklyBtn}
              textColor={colors.primary}
              onPress={() => navigation.navigate(SCREEN.WEEKLY_TIMESHEET)}
            >
              Log time
            </Button>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips}>
            {PERIODS.map((p) => (
              <TouchableOpacity
                key={p.key}
                style={[styles.chip, period === p.key && styles.chipActive]}
                onPress={() => setPeriod(p.key)}
              >
                <Text style={[styles.chipText, period === p.key && styles.chipTextActive]}>{p.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {period === 'custom' ? (
            <View style={styles.dateRow}>
              <View style={[styles.flex1, { marginRight: 8 }]}>
                <Text style={styles.label}>From</Text>
                <DatePickerField value={customStart} onChange={setCustomStart} />
              </View>
              <View style={styles.flex1}>
                <Text style={styles.label}>To</Text>
                <DatePickerField value={customEnd} onChange={setCustomEnd} />
              </View>
            </View>
          ) : (
            <Text style={styles.rangeText}>{formatDate(startdate)} – {formatDate(enddate)}</Text>
          )}
        </View>

        {summaryQuery.isLoading ? (
          <ActivityIndicator style={{ marginTop: 40 }} size="large" color={colors.primary} />
        ) : summaryQuery.isError ? (
          <EmptyState
            icon="alert-circle-outline"
            title="Couldn't load timesheet"
            subtitle={(summaryQuery.error as any)?.response?.data?.message || 'Pull down to retry'}
          />
        ) : !summary ? null : (
          <>
            {/* Summary */}
            <View style={styles.statsRow}>
              <View style={[styles.stat, styles.statMain]}>
                <Text style={styles.statMainValue}>{hm(summary.total_minutes)}</Text>
                <Text style={styles.statMainLabel}>Total time</Text>
              </View>
              <View style={styles.statCol}>
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{summary.clients}</Text>
                  <Text style={styles.statLabel}>Clients</Text>
                </View>
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{summary.services}</Text>
                  <Text style={styles.statLabel}>Services</Text>
                </View>
              </View>
              <View style={styles.statCol}>
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{summary.tasks_worked}/{summary.tasks_allotted}</Text>
                  <Text style={styles.statLabel}>Tasks worked</Text>
                </View>
                <View style={styles.stat}>
                  <Text style={styles.statValue}>{summary.entries}</Text>
                  <Text style={styles.statLabel}>Entries</Text>
                </View>
              </View>
            </View>

            {/* View switch */}
            <View style={styles.segment}>
              {(['clients', 'entries'] as View_[]).map((v) => (
                <TouchableOpacity key={v} style={[styles.segBtn, view === v && styles.segBtnActive]} onPress={() => setView(v)}>
                  <Text style={[styles.segText, view === v && styles.segTextActive]}>
                    {v === 'clients' ? 'By client' : `Entries (${entries.length})`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {view === 'clients'
              ? (clients.length
                ? clients.map(renderClient)
                : <EmptyState icon="briefcase-off-outline" title="Nothing allotted" subtitle="No tasks or time in this period" />)
              : (entries.length
                ? <View style={styles.card}>{entries.map(renderEntry)}</View>
                : <EmptyState icon="clock-off-outline" title="No time logged" subtitle="No timesheet entries in this period" />)}
          </>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex1: { flex: 1 },
  scroll: { paddingBottom: 32 },
  filters: {
    backgroundColor: colors.surface, padding: 16, paddingTop: 8,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  filterTop: { flexDirection: 'row', alignItems: 'flex-end' },
  label: { fontSize: 12, fontWeight: '600', color: colors.text, marginBottom: 4, marginTop: 8 },
  dropdown: {
    flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border,
    borderRadius: 8, paddingHorizontal: 10, minHeight: 44, backgroundColor: colors.surface,
  },
  dropdownText: { flex: 1, fontSize: 14, color: colors.text, marginLeft: 6 },
  weeklyBtn: { marginLeft: 8, borderRadius: 8, borderColor: colors.primary, height: 44, justifyContent: 'center' },
  chips: { marginTop: 12 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, marginRight: 8,
    backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, color: colors.text, fontWeight: '500' },
  chipTextActive: { color: colors.white },
  dateRow: { flexDirection: 'row', marginTop: 4 },
  rangeText: { fontSize: 12, color: colors.textSecondary, marginTop: 10 },

  statsRow: { flexDirection: 'row', paddingHorizontal: 12, paddingTop: 14 },
  statCol: { flex: 1 },
  stat: {
    flex: 1, backgroundColor: colors.surface, borderRadius: 10, margin: 4, padding: 10,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border,
  },
  statMain: { flex: 1.1, backgroundColor: colors.primary, borderColor: colors.primary },
  statMainValue: { fontSize: 22, fontWeight: '700', color: colors.white },
  statMainLabel: { fontSize: 11, color: colors.white, opacity: 0.8, marginTop: 4 },
  statValue: { fontSize: 16, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: 10, color: colors.textSecondary, marginTop: 2 },

  segment: {
    flexDirection: 'row', marginHorizontal: 16, marginTop: 12, marginBottom: 4,
    backgroundColor: colors.border, borderRadius: 8, padding: 3,
  },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  segBtnActive: { backgroundColor: colors.surface },
  segText: { fontSize: 13, color: colors.textSecondary, fontWeight: '500' },
  segTextActive: { color: colors.primary, fontWeight: '700' },

  card: {
    backgroundColor: colors.surface, borderRadius: 12, marginHorizontal: 16, marginTop: 10,
    padding: 12, borderWidth: 1, borderColor: colors.border,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center' },
  clientIcon: {
    width: 36, height: 36, borderRadius: 8, backgroundColor: colors.accent + '15',
    alignItems: 'center', justifyContent: 'center', marginRight: 10,
  },
  clientName: { fontSize: 14, fontWeight: '700', color: colors.text },
  subtle: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  timePill: {
    fontSize: 13, fontWeight: '700', color: colors.primary, backgroundColor: colors.primary + '10',
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, marginHorizontal: 6, overflow: 'hidden',
  },
  timePillZero: { color: colors.textSecondary, backgroundColor: colors.background },
  barTrack: { height: 4, backgroundColor: colors.background, borderRadius: 2, marginTop: 10, overflow: 'hidden' },
  barFill: { height: 4, backgroundColor: colors.accent, borderRadius: 2 },

  service: { marginTop: 12, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 },
  serviceHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  serviceName: { flex: 1, fontSize: 13, fontWeight: '600', color: colors.primary, marginLeft: 6 },
  serviceTime: { fontSize: 12, fontWeight: '700', color: colors.primary },
  task: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 8, paddingLeft: 20 },
  taskName: { fontSize: 13, color: colors.text, fontWeight: '500' },
  taskTime: { fontSize: 13, fontWeight: '700', color: colors.text, marginLeft: 8, minWidth: 52, textAlign: 'right' },
  taskTimeZero: { color: colors.disabled },
  tagRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4, flexWrap: 'wrap' },
  tagWarn: { fontSize: 10, color: colors.warning, fontWeight: '600', marginLeft: 6 },
  tagMuted: { fontSize: 10, color: colors.textSecondary, fontWeight: '600', marginLeft: 6 },

  entry: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  entryDate: {
    width: 44, alignItems: 'center', marginRight: 10, paddingVertical: 4,
    backgroundColor: colors.background, borderRadius: 8,
  },
  entryDay: { fontSize: 16, fontWeight: '700', color: colors.primary },
  entryMon: { fontSize: 9, color: colors.textSecondary },
  entryDesc: { fontSize: 11, color: colors.text, marginTop: 3, fontStyle: 'italic' },
});

export default TimesheetTabsScreen;
