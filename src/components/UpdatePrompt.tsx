import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Linking, Platform, StyleSheet, View } from 'react-native';
import { Button, Dialog, Portal, Text } from 'react-native-paper';
import DeviceInfo from 'react-native-device-info';
import api from '../api/client';
import { colors } from '../theme';

interface VersionInfo {
  latest_version_code: number;
  latest_version_name: string;
  min_version_code: number;
  store_url: string;
  message?: string;
}

const PACKAGE_ID = 'com.cafirmmobile';

// Asks the server for the latest Play Store build. Shows "Update available"
// when this build is older, and a non-dismissable prompt when it is below the
// minimum supported build. Checked at launch and whenever the app comes back
// to the foreground.
const UpdatePrompt: React.FC = () => {
  const [info, setInfo] = useState<VersionInfo | null>(null);
  const [visible, setVisible] = useState(false);
  const dismissedFor = useRef<number | null>(null);

  const currentCode = Number(DeviceInfo.getBuildNumber()) || 0;
  const forced = !!info && currentCode < info.min_version_code;

  const check = useCallback(async () => {
    if (Platform.OS !== 'android') return;
    try {
      const res = await api.get('app/version');
      const v: VersionInfo | undefined = res.data?.data?.android;
      if (!v || !(currentCode < v.latest_version_code)) {
        setVisible(false);
        return;
      }
      setInfo(v);
      // "Later" hides the prompt for this version until the app restarts,
      // unless the update is mandatory.
      if (currentCode < v.min_version_code || dismissedFor.current !== v.latest_version_code) {
        setVisible(true);
      }
    } catch {
      // Offline or server unreachable: never block the user
    }
  }, [currentCode]);

  useEffect(() => {
    check();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => sub.remove();
  }, [check]);

  // Block the Android back button while a mandatory update is showing
  useEffect(() => {
    if (!visible || !forced) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [visible, forced]);

  const openStore = async () => {
    const market = `market://details?id=${PACKAGE_ID}`;
    try {
      await Linking.openURL(market);
    } catch {
      await Linking.openURL(info?.store_url || `https://play.google.com/store/apps/details?id=${PACKAGE_ID}`);
    }
  };

  const later = () => {
    dismissedFor.current = info?.latest_version_code ?? null;
    setVisible(false);
  };

  if (!info) return null;

  return (
    <Portal>
      <Dialog visible={visible} dismissable={!forced} onDismiss={forced ? undefined : later} style={styles.dialog}>
        <Dialog.Title style={styles.title}>{forced ? 'Update required' : 'Update available'}</Dialog.Title>
        <Dialog.Content>
          <Text style={styles.body}>
            {/* The server's message (set per release in configs/app-version.json) */}
            {info.message
              || (forced
                ? 'This version of the app is no longer supported. Please update to continue.'
                : 'A new version of the app is available.')}
          </Text>
          <Text style={styles.safe}>
            Your data is safe: you stay logged in, and your attendance, tasks and timesheets are kept.
          </Text>
          <View style={styles.versions}>
            <Text style={styles.meta}>Installed: {DeviceInfo.getVersion()}</Text>
            <Text style={styles.meta}>Latest: {info.latest_version_name}</Text>
          </View>
        </Dialog.Content>
        <Dialog.Actions>
          {!forced && (
            <Button onPress={later} textColor={colors.textSecondary}>
              Later
            </Button>
          )}
          <Button mode="contained" onPress={openStore} buttonColor={colors.primary} style={styles.updateBtn}>
            Update
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
};

const styles = StyleSheet.create({
  safe: { fontSize: 13, color: colors.success, marginTop: 10, lineHeight: 18 },
  dialog: { borderRadius: 12, backgroundColor: colors.surface },
  title: { fontWeight: '700', color: colors.primary },
  body: { fontSize: 15, lineHeight: 21, color: colors.text },
  versions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  meta: { fontSize: 12, color: colors.textSecondary },
  updateBtn: { borderRadius: 8, paddingHorizontal: 6 },
});

export default UpdatePrompt;
