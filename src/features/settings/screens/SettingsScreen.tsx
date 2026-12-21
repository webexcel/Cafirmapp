import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { Text, Button } from 'react-native-paper';
import SearchablePicker from '../../../components/SearchablePicker';
import ConfirmDialog from '../../../components/ConfirmDialog';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import DatePicker from 'react-native-date-picker';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import Toast from 'react-native-toast-message';
import { RootState } from '../../../app/store';
import { colors } from '../../../theme';
import AppHeader from '../../../components/AppHeader';
import EmptyState from '../../../components/EmptyState';
import { settingsApi, FirmSettings, DeviceRow } from '../../../api/settings.api';

// Firm settings, admins only. For now: the leave cut-off time — a first login
// at or after this time (or no login at all) counts as leave for the day.

const toDate = (hms: string) => {
  const [h, m] = hms.split(':').map(Number);
  const d = new Date();
  d.setHours(h || 0, m || 0, 0, 0);
  return d;
};
const toHHMM = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const label12 = (d: Date) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });

const SettingsScreen: React.FC = () => {
  const user = useSelector((s: RootState) => s.auth.user);
  const isAdmin = Number(user?.role) === 1 || Number(user?.role) === 2;
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Date | null>(null);

  const settings = useQuery<FirmSettings>({
    queryKey: ['settings'],
    queryFn: async () => (await settingsApi.get()).data.data,
    enabled: isAdmin,
  });

  const save = useMutation({
    mutationFn: (d: Date) => settingsApi.update({ leave_cutoff_time: toHHMM(d) }),
    onSuccess: (r: any) => {
      Toast.show({ type: 'success', text1: r?.data?.message || 'Saved' });
      setDraft(null);
      qc.setQueryData(['settings'], r?.data?.data);
      qc.invalidateQueries({ queryKey: ['day-status'] });
      qc.invalidateQueries({ queryKey: ['daily-status'] });
    },
    onError: (e: any) => Toast.show({ type: 'error', text1: e?.response?.data?.message || 'Could not save' }),
  });

  // ---- Reset phone
  const [empKey, setEmpKey] = useState('');
  const [confirming, setConfirming] = useState(false);
  const devices = useQuery<DeviceRow[]>({
    queryKey: ['settings', 'devices'],
    queryFn: async () => (await settingsApi.devices()).data.data,
    enabled: isAdmin,
  });
  const reset = useMutation({
    mutationFn: (empId: number) => settingsApi.resetDevice(empId),
    onSuccess: (r: any) => {
      Toast.show({ type: 'success', text1: 'Phone reset', text2: r?.data?.message });
      setEmpKey('');
      qc.invalidateQueries({ queryKey: ['settings', 'devices'] });
    },
    onError: (e: any) => Toast.show({ type: 'error', text1: e?.response?.data?.message || 'Could not reset the phone' }),
  });
  const deviceRows = (devices.data || []) as DeviceRow[];
  const picked = deviceRows.find((d) => String(d.employee_id) === empKey);

  if (!isAdmin) {
    return (
      <View style={styles.flex}>
        <AppHeader title="Settings" showBack showDrawer={false} />
        <EmptyState icon="lock-outline" title="Admins only" subtitle="Only admins can change settings." />
      </View>
    );
  }

  const data = settings.data as FirmSettings | undefined;
  const current = data ? toDate(data.leave_cutoff_time) : null;
  const shown = draft || current;
  const changed = !!draft && !!current && toHHMM(draft) !== toHHMM(current);
  const updated = data?.updated;

  return (
    <View style={styles.flex}>
      <AppHeader title="Settings" showBack showDrawer={false} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.section}>Attendance</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={[styles.icon, { backgroundColor: colors.error + '14' }]}>
              <Icon name="clock-alert-outline" size={22} color={colors.error} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Leave cut-off time</Text>
              <Text style={styles.sub}>No login, or a first login at or after this time, marks the day as leave.</Text>
            </View>
          </View>

          {settings.isLoading || !shown ? (
            <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />
          ) : (
            <>
              <Pressable style={styles.timeBox} onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel="Change leave cut-off time">
                <Text style={styles.time}>{label12(shown)}</Text>
                <View style={styles.editPill}>
                  <Icon name="pencil" size={14} color={colors.primary} />
                  <Text style={styles.editText}>Change</Text>
                </View>
              </Pressable>
              {updated?.updated_at ? (
                <Text style={styles.meta}>
                  Last changed by {updated.updated_by || 'an admin'} on{' '}
                  {new Date(updated.updated_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true })}
                </Text>
              ) : (
                <Text style={styles.meta}>Default setting</Text>
              )}
              {changed && (
                <View style={styles.actions}>
                  <Button mode="text" onPress={() => setDraft(null)} disabled={save.isPending}>Cancel</Button>
                  <Button mode="contained" icon="content-save" loading={save.isPending} disabled={save.isPending}
                    onPress={() => draft && save.mutate(draft)}>
                    Save {label12(draft!)}
                  </Button>
                </View>
              )}
            </>
          )}
        </View>
        <Text style={[styles.section, { marginTop: 24 }]}>Login</Text>
        <View style={styles.card}>
          <View style={styles.row}>
            <View style={[styles.icon, { backgroundColor: colors.accent + '14' }]}>
              <Icon name="cellphone-key" size={22} color={colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Reset phone</Text>
              <Text style={styles.sub}>
                Each account works only on the first phone it logs in on. Reset it when someone changes phones, or
                was logged in on someone else's phone — the next phone they log in on becomes theirs.
              </Text>
            </View>
          </View>

          <View style={{ marginTop: 14 }}>
            <SearchablePicker
              title="Reset phone for"
              value={picked?.name || ''}
              placeholder={devices.isLoading ? 'Loading employees…' : 'Choose an employee'}
              searchPlaceholder="Search by name or role…"
              selectedKey={empKey}
              items={deviceRows.map((d) => ({
                key: String(d.employee_id),
                label: d.name,
                sublabel: `${d.permission_name || 'Employee'} · ${d.phone_locked ? `Locked to a phone (${d.device_hint})` : 'Not locked yet'}`,
              }))}
              onSelect={setEmpKey}
            />
          </View>

          {picked && (
            <View style={styles.pickedRow}>
              <Icon name={picked.phone_locked ? 'cellphone-lock' : 'cellphone-off'} size={18}
                color={picked.phone_locked ? colors.warning : colors.textSecondary} />
              <Text style={styles.pickedText}>
                {picked.phone_locked
                  ? `${picked.name} is locked to a phone ending ${picked.device_hint}.`
                  : `${picked.name} isn't locked to any phone — they can log in on any phone now.`}
              </Text>
            </View>
          )}

          <Button
            mode="contained" icon="cellphone-remove" buttonColor={colors.error} style={{ marginTop: 14, borderRadius: 10 }}
            disabled={!picked?.phone_locked || reset.isPending} loading={reset.isPending}
            onPress={() => setConfirming(true)}
          >
            Reset phone
          </Button>
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={confirming && !!picked}
        title="Reset phone?"
        confirmLabel="Reset"
        message={`Reset the phone for ${picked?.name}? The next phone that logs in to this account becomes the locked phone — make sure ${picked?.name} logs in on their own phone next.`}
        onConfirm={() => { setConfirming(false); if (picked) reset.mutate(picked.employee_id); }}
        onCancel={() => setConfirming(false)}
      />

      {shown && (
        <DatePicker
          modal
          mode="time"
          open={open}
          date={shown}
          minuteInterval={5}
          title="Leave cut-off time"
          onConfirm={(d) => { setOpen(false); setDraft(d); }}
          onCancel={() => setOpen(false)}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, paddingBottom: 32 },
  section: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 8, marginLeft: 4 },
  card: {
    backgroundColor: colors.surface, borderRadius: 14, padding: 16,
    elevation: 1, shadowColor: '#1E1B4B', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3,
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  icon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.textSecondary, marginTop: 2, lineHeight: 17 },
  timeBox: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16,
    borderWidth: 1.5, borderColor: colors.primary + '40', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12,
    backgroundColor: colors.primarySoft,
  },
  time: { fontSize: 28, fontWeight: '800', color: colors.primary },
  editPill: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  editText: { color: colors.primary, fontWeight: '600' },
  meta: { fontSize: 12, color: colors.textSecondary, marginTop: 10 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 12 },
  pickedRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 12, backgroundColor: colors.background, borderRadius: 10, padding: 10 },
  pickedText: { flex: 1, fontSize: 13, color: colors.text, lineHeight: 18 },
});

export default SettingsScreen;
