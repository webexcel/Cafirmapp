import React from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { Text } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSelector } from 'react-redux';
import { colors } from '../../../theme';
import { RootState } from '../../../app/store';
import AppHeader from '../../../components/AppHeader';
import EmptyState from '../../../components/EmptyState';
import AttendanceCard from '../components/AttendanceCard';
import { useAttendance } from '../hooks/useAttendance';
import { formatDateToYYYYMMDD } from '../../../utils/dateFormat';

const ActivityTrackerScreen: React.FC = () => {
  const today = formatDateToYYYYMMDD(new Date());
  const { records, forbidden } = useAttendance(today);
  const user = useSelector((s: RootState) => s.auth.user);

  // Super-admins (role 1) and admins (role 2) get every employee's attendance
  // back from the API, so surface who each row belongs to. Matches the
  // scoping rule in attendance.controller.js → getAttendance.
  const isPrivileged = Number(user?.role) === 1 || Number(user?.role) === 2;

  const data: any[] = records.data || [];
  const working = data.filter((r) => r.login_time && !r.logout_time).length;
  const completed = data.filter((r) => r.login_time && r.logout_time).length;
  const people = new Set(data.map((r) => r.employee_id)).size;

  const renderItem = ({ item }: { item: any }) => (
    <AttendanceCard item={item} showEmployee={isPrivileged} />
  );

  const Summary = (
    <View style={styles.summary}>
      <Text style={styles.summaryTitle}>Today</Text>
      <Text style={styles.summaryDate}>
        {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long' })}
      </Text>
      <View style={styles.stats}>
        {[
          { icon: 'account-check', label: isPrivileged ? 'Present' : 'Sessions', value: isPrivileged ? people : data.length, color: colors.success },
          { icon: 'briefcase-clock', label: 'Working', value: working, color: colors.accent },
          { icon: 'check-decagram', label: 'Completed', value: completed, color: colors.warning },
        ].map((s) => (
          <View key={s.label} style={styles.stat}>
            <View style={[styles.statIcon, { backgroundColor: s.color }]}>
              <Icon name={s.icon} size={18} color={colors.white} />
            </View>
            <Text style={styles.statValue}>{s.value}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>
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

  return (
    <View style={styles.flex}>
      <AppHeader title="Activity Tracker" />

      <FlatList
        data={records.data || []}
        keyExtractor={(r, i) => `${r.employee_id}-${r.login_date}-${i}`}
        renderItem={renderItem}
        ListHeaderComponent={Summary}
        contentContainerStyle={styles.listContent}
        refreshing={records.isRefetching}
        onRefresh={() => records.refetch()}
        ListEmptyComponent={
          records.isLoading ? null : <EmptyState icon="calendar-blank-outline" title="No records" subtitle="No attendance records for today" />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  listContent: { padding: 16, paddingBottom: 32 },
  summary: {
    backgroundColor: colors.primary, borderRadius: 20, padding: 18, marginBottom: 16,
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 16, elevation: 6,
  },
  summaryTitle: { color: colors.white, fontSize: 20, fontWeight: '800' },
  summaryDate: { color: '#C7D2FE', fontSize: 13, marginTop: 2 },
  stats: { flexDirection: 'row', marginTop: 16, gap: 10 },
  stat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 14, paddingVertical: 12, alignItems: 'center' },
  statIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  statValue: { color: colors.white, fontSize: 20, fontWeight: '800', marginTop: 6 },
  statLabel: { color: '#C7D2FE', fontSize: 11, fontWeight: '600', marginTop: 1 },
});

export default ActivityTrackerScreen;
