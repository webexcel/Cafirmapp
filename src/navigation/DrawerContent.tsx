import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Divider, TouchableRipple, Avatar } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { DrawerContentComponentProps } from '@react-navigation/drawer';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DeviceInfo from 'react-native-device-info';
import { colors, colorForName, initialsOf } from '../theme';
import { useAuth } from '../features/auth/hooks/useAuth';
import { SCREEN } from '../constants/routes';
import { usePermission } from '../context/PermissionProvider';

interface DrawerItem {
  label: string;
  icon: string;
  screen: string;
}

const DrawerContent: React.FC<DrawerContentComponentProps> = ({ navigation }) => {
  const { user, logout } = useAuth();
  const { menuItems: permissionMenuItems } = usePermission();
  const insets = useSafeAreaInsets();
  const isAdmin = Number(user?.role) === 1 || Number(user?.role) === 2;

  // Flatten permission-based menu items into a flat list for the drawer
  const drawerItems: DrawerItem[] = React.useMemo(() => {
    const items: DrawerItem[] = [];
    permissionMenuItems.forEach((item) => {
      if (item.children && item.children.length > 0) {
        item.children.forEach((child) => {
          items.push({ label: child.title, icon: item.icon, screen: child.screen });
        });
      } else if (item.screen) {
        items.push({ label: item.title, icon: item.icon, screen: item.screen });
      }
    });
    return items;
  }, [permissionMenuItems]);

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'U';

  const handleNavigate = (screen: string) => {
    navigation.closeDrawer();
    const tabScreens = [SCREEN.DASHBOARD, SCREEN.TASKS, SCREEN.TIMESHEET, SCREEN.ATTENDANCE, SCREEN.MORE];
    if (tabScreens.includes(screen)) {
      navigation.navigate('App', { screen: 'MainTabs', params: { screen } });
    } else {
      navigation.navigate('App', { screen });
    }
  };

  const handleLogout = async () => {
    navigation.closeDrawer();
    await logout();
  };

  return (
    <View style={styles.container}>
      {/* Profile Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 24) + 20 }]}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{initialsOf(user?.name || 'User')}</Text>
        </View>
        <Text style={styles.name} numberOfLines={1}>{user?.name || 'User'}</Text>
        <Text style={styles.email} numberOfLines={1}>{user?.email || ''}</Text>
      </View>

      <Divider />

      {/* Menu Items */}
      <ScrollView style={styles.menuList}>
        {/* Employee 360 — consolidated per-employee view, admins only */}
        {isAdmin && (
        <TouchableRipple
          onPress={() => handleNavigate(SCREEN.EMPLOYEE_360_LIST)}
          style={styles.menuItem}
        >
          <View style={styles.menuItemInner}>
            <View style={[styles.iconTile, { backgroundColor: colors.purple + '1A' }]}>
              <Icon name="badge-account-horizontal-outline" size={20} color={colors.purple} />
            </View>
            <Text style={styles.menuLabel}>Employee 360</Text>
          </View>
        </TouchableRipple>
        )}
        {/* Mark Leave — admins only */}
        {isAdmin && (
        <TouchableRipple
          onPress={() => handleNavigate(SCREEN.MARK_LEAVE)}
          style={styles.menuItem}
        >
          <View style={styles.menuItemInner}>
            <View style={[styles.iconTile, { backgroundColor: colors.error + '1A' }]}>
              <Icon name="calendar-remove-outline" size={20} color={colors.error} />
            </View>
            <Text style={styles.menuLabel}>Mark Leave</Text>
          </View>
        </TouchableRipple>
        )}

        {drawerItems.map((item, index) => (
          <TouchableRipple
            key={`${item.screen}-${index}`}
            onPress={() => handleNavigate(item.screen)}
            style={styles.menuItem}
          >
            <View style={styles.menuItemInner}>
              <View style={[styles.iconTile, { backgroundColor: colorForName(item.icon) + '1A' }]}>
                <Icon name={item.icon} size={20} color={colorForName(item.icon)} />
              </View>
              <Text style={styles.menuLabel}>{item.label}</Text>
            </View>
          </TouchableRipple>
        ))}
        {/* Settings — admins only */}
        {isAdmin && (
        <TouchableRipple
          onPress={() => handleNavigate(SCREEN.SETTINGS)}
          style={styles.menuItem}
        >
          <View style={styles.menuItemInner}>
            <View style={[styles.iconTile, { backgroundColor: colors.primary + '1A' }]}>
              <Icon name="cog-outline" size={20} color={colors.primary} />
            </View>
            <Text style={styles.menuLabel}>Settings</Text>
          </View>
        </TouchableRipple>
        )}
      </ScrollView>

      <Divider />

      {/* Logout */}
      <TouchableRipple onPress={handleLogout} style={styles.menuItem}>
        <View style={styles.menuItemInner}>
          <View style={[styles.iconTile, { backgroundColor: colors.error + '1A' }]}>
            <Icon name="logout" size={20} color={colors.error} />
          </View>
          <Text style={[styles.menuLabel, { color: colors.error }]}>Logout</Text>
        </View>
      </TouchableRipple>

      <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>
        <Text style={styles.version}>CAfirm v{DeviceInfo.getVersion()}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: colors.primary,
  },
  avatarCircle: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: colors.white,
    alignItems: 'center', justifyContent: 'center', marginBottom: 12,
  },
  avatarText: { fontSize: 20, fontWeight: '800', color: colors.primary },
  iconTile: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  name: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  email: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 2,
  },
  menuList: {
    flex: 1,
    paddingTop: 4,
  },
  menuItem: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 8,
    borderRadius: 12,
  },
  menuItemInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuLabel: {
    fontSize: 14,
    color: colors.text,
    marginLeft: 14,
    fontWeight: '600',
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
  },
  version: {
    fontSize: 11,
    color: colors.disabled,
  },
});

export default DrawerContent;
