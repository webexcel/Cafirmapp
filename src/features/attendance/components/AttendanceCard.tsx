import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors, colorForName, initialsOf } from '../../../theme';

export interface AttendanceRecord {
  employee_id?: number | string;
  employee_name?: string;
  login_date?: string;
  login_time?: string | null;
  logout_time?: string | null;
  login_pincode?: string | null;
  logout_pincode?: string | null;
  total_minutes?: number | string | null;
  total_time?: string | null;
  work_mode?: string | null;
}

// "09:32:10" -> "9:32 AM"
export const formatClock = (t?: string | null): string => {
  if (!t) return '—';
  const [h, m] = t.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return t;
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${suffix}`;
};

// minutes (or "HH:MM:SS") -> "8h 33m"
export const formatDuration = (minutes?: number | string | null, hms?: string | null): string => {
  let mins = Number(minutes);
  if ((!mins || Number.isNaN(mins)) && hms) {
    const [h, m] = hms.split(':').map(Number);
    mins = (h || 0) * 60 + (m || 0);
  }
  if (!mins || Number.isNaN(mins)) return '0m';
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
};

const formatDate = (d?: string) => {
  if (!d) return '';
  const dt = new Date(`${d}T00:00:00`);
  return Number.isNaN(dt.getTime())
    ? d
    : dt.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
};

interface Props {
  item: AttendanceRecord;
  /** Show the employee's name and avatar (admin views) */
  showEmployee?: boolean;
  /** Show the date under the name */
  showDate?: boolean;
}

const TimeBlock: React.FC<{ label: string; icon: string; tint: string; time?: string | null; pincode?: string | null }> = ({
  label, icon, tint, time, pincode,
}) => (
  <View style={styles.timeBlock}>
    <View style={styles.timeHead}>
      <View style={[styles.timeIcon, { backgroundColor: tint + '1A' }]}>
        <Icon name={icon} size={14} color={tint} />
      </View>
      <Text style={styles.timeLabel}>{label}</Text>
    </View>
    <Text style={[styles.timeValue, !time && styles.timeEmpty]}>{formatClock(time)}</Text>
    {pincode ? (
      <View style={styles.pin}>
        <Icon name="map-marker" size={12} color={colors.primary} />
        <Text style={styles.pinText}>{pincode}</Text>
      </View>
    ) : (
      <View style={styles.pinPlaceholder} />
    )}
  </View>
);

const AttendanceCard: React.FC<Props> = ({ item, showEmployee = true, showDate = false }) => {
  const name = item.employee_name || (item.employee_id ? `EMP-${item.employee_id}` : 'Me');
  const tint = colorForName(name);
  const working = !!item.login_time && !item.logout_time;
  const remote = item.work_mode === 'remote';

  const status = working
    ? { label: 'Working', icon: 'circle', color: colors.success }
    : { label: 'Completed', icon: 'check-circle', color: colors.primary };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        {showEmployee ? (
          <View style={[styles.avatar, { backgroundColor: tint }]}>
            <Text style={styles.avatarText}>{initialsOf(name)}</Text>
          </View>
        ) : (
          <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
            <Icon name="calendar-today" size={20} color={colors.primary} />
          </View>
        )}
        <View style={styles.headerText}>
          <Text style={styles.name} numberOfLines={1}>
            {showEmployee ? name : formatDate(item.login_date) || 'Today'}
          </Text>
          <View style={styles.chips}>
            <View style={[styles.chip, { backgroundColor: status.color + '1A' }]}>
              <Icon name={status.icon} size={working ? 8 : 12} color={status.color} />
              <Text style={[styles.chipText, { color: status.color }]}>{status.label}</Text>
            </View>
            {remote && (
              <View style={[styles.chip, { backgroundColor: colors.warning + '1F' }]}>
                <Icon name="home-account" size={12} color={colors.warning} />
                <Text style={[styles.chipText, { color: '#B45309' }]}>Remote</Text>
              </View>
            )}
            {showEmployee && showDate && !!item.login_date && (
              <Text style={styles.date}>{formatDate(item.login_date)}</Text>
            )}
          </View>
        </View>
        {working ? (
          <View style={[styles.total, { backgroundColor: colors.success + '1A' }]}>
            <Icon name="briefcase-clock" size={14} color={colors.success} />
            <Text style={[styles.totalText, { color: colors.success }]}>On duty</Text>
          </View>
        ) : (
          <View style={styles.total}>
            <Icon name="timer-outline" size={14} color={colors.primary} />
            <Text style={styles.totalText}>{formatDuration(item.total_minutes, item.total_time)}</Text>
          </View>
        )}
      </View>

      <View style={styles.times}>
        <TimeBlock label="Login" icon="login" tint={colors.success} time={item.login_time} pincode={item.login_pincode} />
        <View style={styles.divider} />
        <TimeBlock label="Logout" icon="logout" tint={colors.error} time={item.logout_time} pincode={item.logout_pincode} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    shadowColor: '#1E1B4B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  header: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  headerText: { flex: 1, marginLeft: 12 },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  chips: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 4, gap: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, gap: 4 },
  chipText: { fontSize: 11, fontWeight: '600' },
  date: { fontSize: 11, color: colors.textSecondary },
  total: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.primarySoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12,
  },
  totalText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  times: {
    flexDirection: 'row', marginTop: 12, backgroundColor: colors.background,
    borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12,
  },
  divider: { width: 1, backgroundColor: colors.border, marginHorizontal: 12 },
  timeBlock: { flex: 1 },
  timeHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timeIcon: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  timeLabel: { fontSize: 11, fontWeight: '600', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  timeValue: { fontSize: 17, fontWeight: '700', color: colors.text, marginTop: 6 },
  timeEmpty: { color: colors.disabled },
  pin: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 2 },
  pinText: { fontSize: 12, fontWeight: '600', color: colors.primary },
  pinPlaceholder: { height: 18, marginTop: 4 },
});

export default AttendanceCard;
