import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useQuery } from '@tanstack/react-query';
import { colors } from '../../../theme';
import { attendanceApi } from '../../../api/attendance.api';
import { DayInfo, STATUS_STYLE, prettyDate, reasonText } from './dayStatus';

// Present / leave counts and the leave days for one employee over a range,
// shown on the Attendance screen.
const LeaveSummary: React.FC<{ empId: number; start: string; end: string }> = ({ empId, start, end }) => {
  const q = useQuery({
    queryKey: ['daily-status', empId, start, end],
    queryFn: async () => (await attendanceApi.getDailyStatus({ emp_id: empId, start_date: start, end_date: end })).data.data as {
      summary: Record<string, number>; days: DayInfo[]; cutoff: string;
    },
    enabled: !!empId,
  });
  if (!q.data) return null;
  const { summary, days, cutoff } = q.data as { summary: Record<string, number>; days: DayInfo[]; cutoff: string };
  const leaveDays = days.filter((d) => d.status === 'leave').reverse();
  const today = days.length === 1 ? days[0] : null;

  return (
    <View style={styles.box}>
      {today ? (
        <View style={styles.todayRow}>
          <Icon name={STATUS_STYLE[today.status].icon} size={18} color={STATUS_STYLE[today.status].color} />
          <Text style={[styles.todayText, { color: STATUS_STYLE[today.status].color }]}>
            {today.reason === 'approved_leave' ? 'On leave today' : STATUS_STYLE[today.status].label}
          </Text>
          <Text style={styles.todaySub} numberOfLines={1}>{reasonText(today, cutoff)}</Text>
        </View>
      ) : (
        <>
          <View style={styles.counts}>
            {(['present', 'leave', 'off'] as const).map((k) => (
              <View key={k} style={styles.count}>
                <View style={[styles.dot, { backgroundColor: STATUS_STYLE[k].color }]} />
                <Text style={styles.countText}><Text style={styles.countNum}>{summary[k] || 0}</Text> {STATUS_STYLE[k].label.toLowerCase()}</Text>
              </View>
            ))}
          </View>
          {leaveDays.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingTop: 10 }}>
              {leaveDays.map((d) => (
                <View key={d.date} style={styles.leaveChip}>
                  <Text style={styles.leaveDate}>{prettyDate(d.date)}</Text>
                  <Text style={styles.leaveWhy} numberOfLines={1}>{reasonText(d, cutoff)}</Text>
                </View>
              ))}
            </ScrollView>
          )}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { backgroundColor: colors.surface, borderRadius: 14, padding: 12, marginBottom: 14, borderWidth: 1, borderColor: colors.border },
  todayRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  todayText: { fontSize: 14, fontWeight: '700' },
  todaySub: { fontSize: 12, color: colors.textSecondary, flex: 1, marginLeft: 4 },
  counts: { flexDirection: 'row', justifyContent: 'space-around' },
  count: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  countText: { fontSize: 13, color: colors.textSecondary },
  countNum: { fontSize: 15, fontWeight: '800', color: colors.text },
  leaveChip: { backgroundColor: colors.error + '12', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, maxWidth: 220 },
  leaveDate: { fontSize: 12, fontWeight: '700', color: colors.error },
  leaveWhy: { fontSize: 11, color: colors.textSecondary, marginTop: 1 },
});

export default LeaveSummary;
