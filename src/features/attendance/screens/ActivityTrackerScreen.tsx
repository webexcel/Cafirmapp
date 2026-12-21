import React, { useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, FlatList, Pressable } from 'react-native';
import { Text } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSelector } from 'react-redux';
import { useQuery } from '@tanstack/react-query';
import { colors, initialsOf, colorForName } from '../../../theme';
import { RootState } from '../../../app/store';
import AppHeader from '../../../components/AppHeader';
import EmptyState from '../../../components/EmptyState';
import SearchablePicker from '../../../components/SearchablePicker';
import AttendanceCard, { formatDuration } from '../components/AttendanceCard';
import LeaveSummary from '../../leave/components/LeaveSummary';
import { useAttendance } from '../hooks/useAttendance';
import { attendanceApi } from '../../../api/attendance.api';
import { employeeApi } from '../../../api/employee.api';
import { formatDateToYYYYMMDD } from '../../../utils/dateFormat';
import { isForbidden } from '../../../utils/permissionError';

const ALL = 'ALL';
type Range = 'today' | '7d' | '30d';
const RANGES: { key: Range; label: string; days: number }[] = [
  { key: 'today', label: 'Today', days: 1 },
  { key: '7d', label: '7 days', days: 7 },
  { key: '30d', label: '30 days', days: 30 },
];

// Role ids as stored in employees.role
const ROLE_LABEL: Record<number, string> = { 1: 'Super Admin', 2: 'Admin', 3: 'Manager', 4: 'Articled Assistant' };

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return formatDateToYYYYMMDD(d);
};

const ActivityTrackerScreen: React.FC = () => {
  const today = formatDateToYYYYMMDD(new Date());
  const { records, forbidden } = useAttendance(today);
  const user = useSelector((s: RootState) => s.auth.user);

  // Super-admins (role 1) and admins (role 2) may look at anyone's attendance
  // (the server enforces the same rule); everyone else only sees their own.
  const isPrivileged = Number(user?.role) === 1 || Number(user?.role) === 2;

  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedEmp, setSelectedEmp] = useState<string>(ALL);
  const [range, setRange] = useState<Range>('today');

  useEffect(() => {
    if (!isPrivileged || !user?.employee_id) return;
    employeeApi
      .getByPermission({ emp_id: user.employee_id })
      .then((r) => setEmployees((r.data.data || []).slice().sort((a: any, b: any) => String(a.name).localeCompare(String(b.name)))))
      .catch(() => setEmployees([]));
  }, [isPrivileged, user?.employee_id]);

  const days = RANGES.find((r) => r.key === range)!.days;
  const startDate = daysAgo(days - 1);
  const useRangeQuery = isPrivileged && !(selectedEmp === ALL && range === 'today');

  // One employee, or everyone over several days: use the date-range endpoint
  const history = useQuery({
    queryKey: ['attendance-range', selectedEmp, startDate, today],
    enabled: useRangeQuery,
    queryFn: async () => {
      const res = await attendanceApi.getByDate({
        emp_id: selectedEmp === ALL ? '' : Number(selectedEmp),
        start_date: startDate,
        end_date: today,
      });
      // The API filters on created_at; keep rows whose attendance date is in range
      return ((res.data.data || []) as any[])
        .filter((r) => !r.login_date || (r.login_date >= startDate && r.login_date <= today))
        .sort((a, b) => String(b.login_date).localeCompare(String(a.login_date)) || String(a.employee_name).localeCompare(String(b.employee_name)));
    },
  });

  const active = useRangeQuery ? history : records;
  const data: any[] = (active.data as any[]) || [];
  const selected = employees.find((e) => String(e.employee_id) === selectedEmp);
  const singleEmployee = selectedEmp !== ALL;

  // ---- summary numbers ----
  const totalMinutes = data.reduce((sum, r) => sum + (Number(r.total_minutes) || 0), 0);
  const daysPresent = new Set(data.map((r) => r.login_date)).size;
  const people = new Set(data.map((r) => r.employee_id)).size;
  const working = data.filter((r) => r.login_time && !r.logout_time).length;
  const completed = data.filter((r) => r.login_time && r.logout_time).length;

  const stats = singleEmployee
    ? [
        { icon: 'calendar-check', label: 'Days present', value: daysPresent, color: colors.success },
        { icon: 'timer-outline', label: 'Total', value: formatDuration(totalMinutes), color: colors.accent },
        { icon: 'chart-line', label: 'Avg / day', value: formatDuration(daysPresent ? totalMinutes / daysPresent : 0), color: colors.warning },
      ]
    : range === 'today'
      ? [
          { icon: 'account-check', label: isPrivileged ? 'Present' : 'Sessions', value: isPrivileged ? people : data.length, color: colors.success },
          { icon: 'briefcase-clock', label: 'Working', value: working, color: colors.accent },
          { icon: 'check-decagram', label: 'Completed', value: completed, color: colors.warning },
        ]
      : [
          { icon: 'account-group', label: 'Employees', value: people, color: colors.success },
          { icon: 'calendar-check', label: 'Days', value: daysPresent, color: colors.accent },
          { icon: 'timer-outline', label: 'Total', value: formatDuration(totalMinutes), color: colors.warning },
        ];

  const rangeLabel =
    range === 'today'
      ? new Date().toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long' })
      : `Last ${days} days`;

  const pickerItems = useMemo(
    () => [
      { key: ALL, label: 'All employees' },
      ...employees.map((e: any) => ({
        key: String(e.employee_id),
        label: e.name,
        // lets "article", "admin", "EMP-12" find people too
        searchText: `${ROLE_LABEL[Number(e.role)] || ''} EMP-${e.employee_id}`,
        sublabel: [ROLE_LABEL[Number(e.role)], `EMP-${e.employee_id}`].filter(Boolean).join(' · '),
      })),
    ],
    [employees],
  );

  const renderItem = ({ item }: { item: any }) => (
    <AttendanceCard
      item={item}
      showEmployee={isPrivileged && !singleEmployee}
      showDate={range !== 'today'}
    />
  );

  const Header = (
    <View>
      {isPrivileged && (
        <View style={styles.filters}>
          <SearchablePicker
            title="View attendance of"
            value={selectedEmp === ALL ? 'All employees' : selected?.name || ''}
            placeholder="All employees"
            searchPlaceholder="Search by name or role…"
            items={pickerItems}
            selectedKey={selectedEmp}
            onSelect={setSelectedEmp}
            renderTrigger={(open) => (
              <Pressable style={styles.empButton} onPress={open} accessibilityRole="button">
                {singleEmployee && selected ? (
                  <View style={[styles.empAvatar, { backgroundColor: colorForName(selected.name) }]}>
                    <Text style={styles.empAvatarText}>{initialsOf(selected.name)}</Text>
                  </View>
                ) : (
                  <View style={[styles.empAvatar, { backgroundColor: colors.primarySoft }]}>
                    <Icon name="account-group" size={18} color={colors.primary} />
                  </View>
                )}
                <View style={styles.empText}>
                  <Text style={styles.empHint}>Viewing attendance of</Text>
                  <Text style={styles.empName} numberOfLines={1}>
                    {singleEmployee ? selected?.name || 'Employee' : 'All employees'}
                  </Text>
                </View>
                <Icon name="magnify" size={22} color={colors.textSecondary} />
              </Pressable>
            )}
          />
          <View style={styles.chips}>
            {RANGES.map((r) => (
              <Pressable
                key={r.key}
                onPress={() => setRange(r.key)}
                style={[styles.chip, range === r.key && styles.chipActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: range === r.key }}
              >
                <Text style={[styles.chipText, range === r.key && styles.chipTextActive]}>{r.label}</Text>
              </Pressable>
            ))}
            {singleEmployee && (
              <Pressable onPress={() => setSelectedEmp(ALL)} style={styles.clear} accessibilityRole="button">
                <Icon name="close-circle" size={16} color={colors.textSecondary} />
                <Text style={styles.clearText}>Clear</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}

      <View style={styles.summary}>
        <Text style={styles.summaryTitle} numberOfLines={1}>
          {singleEmployee ? selected?.name || 'Employee' : range === 'today' ? 'Today' : 'All employees'}
        </Text>
        <Text style={styles.summaryDate}>
          {singleEmployee && selected ? `${ROLE_LABEL[Number(selected.role)] || 'Employee'} · ${rangeLabel}` : rangeLabel}
        </Text>
        <View style={styles.stats}>
          {stats.map((s) => (
            <View key={s.label} style={styles.stat}>
              <View style={[styles.statIcon, { backgroundColor: s.color }]}>
                <Icon name={s.icon} size={18} color={colors.white} />
              </View>
              <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Present / leave for one person: yourself, or the employee an admin picked */}
      {(!isPrivileged || singleEmployee) && (
        <LeaveSummary
          empId={Number(isPrivileged ? selectedEmp : user?.employee_id)}
          start={range === 'today' ? today : startDate}
          end={today}
        />
      )}
    </View>
  );

  if (forbidden) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Activity Tracker" />
        <EmptyState
          icon="lock-outline"
          title="No access"
          subtitle="Your account doesn't have permission to view attendance"
        />
      </View>
    );
  }

  const emptySubtitle = isForbidden(active.error)
    ? "Your account doesn't have permission to view this attendance"
    : singleEmployee
      ? `No attendance for ${selected?.name || 'this employee'} in the ${range === 'today' ? 'day' : `last ${days} days`}`
      : range === 'today'
        ? 'No attendance records for today'
        : `No attendance records in the last ${days} days`;

  return (
    <View style={styles.flex}>
      <AppHeader title="Activity Tracker" />

      <FlatList
        data={data}
        keyExtractor={(r, i) => `${r.employee_id}-${r.login_date}-${r.login_time}-${i}`}
        renderItem={renderItem}
        ListHeaderComponent={Header}
        contentContainerStyle={styles.listContent}
        refreshing={active.isRefetching}
        onRefresh={() => active.refetch()}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          active.isLoading ? null : <EmptyState icon="calendar-blank-outline" title="No records" subtitle={emptySubtitle} />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  listContent: { padding: 16, paddingBottom: 32 },
  filters: { marginBottom: 14 },
  empButton: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 16,
    paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: colors.border,
    shadowColor: '#1E1B4B', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 1,
  },
  empAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  empAvatarText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  empText: { flex: 1, marginLeft: 12 },
  empHint: { fontSize: 11, color: colors.textSecondary, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.4 },
  empName: { fontSize: 15, color: colors.text, fontWeight: '700', marginTop: 1 },
  chips: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  chipTextActive: { color: colors.white },
  clear: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 'auto', paddingHorizontal: 6, paddingVertical: 6 },
  clearText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  summary: {
    backgroundColor: colors.primary, borderRadius: 20, padding: 18, marginBottom: 16,
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 16, elevation: 6,
  },
  summaryTitle: { color: colors.white, fontSize: 20, fontWeight: '800' },
  summaryDate: { color: '#C7D2FE', fontSize: 13, marginTop: 2 },
  stats: { flexDirection: 'row', marginTop: 16, gap: 10 },
  stat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 6, alignItems: 'center' },
  statIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  statValue: { color: colors.white, fontSize: 20, fontWeight: '800', marginTop: 6 },
  statLabel: { color: '#C7D2FE', fontSize: 11, fontWeight: '600', marginTop: 1 },
});

export default ActivityTrackerScreen;
