import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Button } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { RootState } from '../app/store';
import { colors } from '../theme';
import { attendanceApi } from '../api/attendance.api';
import { settingsApi } from '../api/settings.api';
import { SCREEN } from '../constants/routes';

// Non-admins must log in (mark attendance) for the day before using work
// pages such as Tasks and Timesheets. Until then the page is greyed out and
// this card explains what to do. Admins are never blocked. The server applies
// the same rule to creating tasks / timesheets and starting work.

export const useLoginGate = () => {
  const user = useSelector((s: RootState) => s.auth.user);
  const isAdmin = Number(user?.role) === 1 || Number(user?.role) === 2;
  // Same query key as the Dashboard's attendance tile, so logging in there
  // unlocks every page at once.
  const today = useQuery({
    queryKey: ['attendance', 'today'],
    queryFn: async () => (await attendanceApi.checkToday({ emp_id: user!.employee_id })).data,
    enabled: !!user?.employee_id && !isAdmin,
    refetchInterval: 30000,
  });
  const loggedIn = !!(today.data as any)?.last_login;
  // Only block once we know for sure (no flash while loading; offline = not blocked)
  const locked = !isAdmin && today.isSuccess && !loggedIn;
  return { locked, refetch: today.refetch, checking: today.isFetching };
};

const LoginGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { locked, refetch, checking } = useLoginGate();
  const navigation = useNavigation<any>();
  const settings = useQuery({
    queryKey: ['settings', 'public'],
    queryFn: async () => (await settingsApi.get()).data.data,
    enabled: locked,
    staleTime: 5 * 60 * 1000,
  });
  if (!locked) return <>{children}</>;
  const cutoff = (settings.data as any)?.leave_cutoff_label || '2 PM';

  return (
    <View style={styles.flex}>
      <View style={[styles.flex, styles.dimmed]} pointerEvents="none" importantForAccessibility="no-hide-descendants">
        {children}
      </View>
      <View style={styles.overlay}>
        <ScrollView contentContainerStyle={styles.center} bounces={false}>
          <View style={styles.card} accessibilityRole="alert">
            <View style={styles.iconWrap}>
              <Icon name="login-variant" size={30} color={colors.primary} />
            </View>
            <Text style={styles.title}>Please log in to continue</Text>
            <Text style={styles.body}>
              You haven't logged in for today yet. Start your workday by tapping <Text style={styles.bold}>Log in</Text> on
              the Dashboard — your login time and location are recorded as today's attendance.
            </Text>

            <View style={styles.points}>
              <View style={styles.point}>
                <Icon name="lock-open-variant-outline" size={18} color={colors.success} />
                <Text style={styles.pointText}>Tasks, timesheets and the rest of the app unlock as soon as you log in.</Text>
              </View>
              <View style={styles.point}>
                <Icon name="clock-alert-outline" size={18} color={colors.warning} />
                <Text style={styles.pointText}>
                  Logging in at or after <Text style={styles.bold}>{cutoff}</Text>, or not logging in at all, counts as leave for the day.
                </Text>
              </View>
              <View style={styles.point}>
                <Icon name="map-marker-check-outline" size={18} color={colors.accent} />
                <Text style={styles.pointText}>Working off-site? You can still log in — it's recorded as remote.</Text>
              </View>
            </View>

            <Button
              mode="contained" icon="login" style={styles.primary} contentStyle={{ height: 46 }}
              onPress={() => navigation.navigate('MainTabs', { screen: SCREEN.DASHBOARD })}
            >
              Go to Dashboard to log in
            </Button>
            <Button mode="text" icon="refresh" loading={checking} disabled={checking} onPress={() => refetch()}>
              I've logged in — check again
            </Button>
          </View>
        </ScrollView>
      </View>
    </View>
  );
};

// Wrap a screen component with the gate (use at module level, not in render)
export function withLoginGate<P extends object>(Screen: React.ComponentType<P>) {
  const Gated: React.FC<P> = (props) => (
    <LoginGate>
      <Screen {...props} />
    </LoginGate>
  );
  Gated.displayName = `LoginGated(${Screen.displayName || Screen.name || 'Screen'})`;
  return Gated;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  dimmed: { opacity: 0.25 },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(15, 23, 42, 0.35)' },
  center: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  card: {
    backgroundColor: colors.surface, borderRadius: 20, padding: 22,
    elevation: 6, shadowColor: '#0F172A', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.18, shadowRadius: 16,
  },
  iconWrap: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primarySoft,
    alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginBottom: 12,
  },
  title: { fontSize: 20, fontWeight: '800', color: colors.text, textAlign: 'center' },
  body: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  bold: { fontWeight: '700', color: colors.text },
  points: { marginTop: 16, gap: 10, backgroundColor: colors.background, borderRadius: 12, padding: 12 },
  point: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  pointText: { flex: 1, fontSize: 13, color: colors.text, lineHeight: 18 },
  primary: { marginTop: 18, borderRadius: 12 },
});

export default LoginGate;
