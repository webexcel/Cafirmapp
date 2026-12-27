import React from 'react';
import { StatusBar, View } from 'react-native';
import { Appbar, Badge } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, DrawerActions } from '@react-navigation/native';
import { colors } from '../theme';
import { SCREEN } from '../constants/routes';
import { useCanSeeNotifications, useUnreadCount } from '../features/notifications/hooks/useNotifications';

// Bell with an unread badge (everyone; each person sees their own inbox).
const NotificationBell: React.FC = () => {
  const navigation = useNavigation<any>();
  const { data: count = 0 } = useUnreadCount();
  return (
    <View>
      <Appbar.Action
        icon={count > 0 ? 'bell-badge-outline' : 'bell-outline'}
        iconColor="#FFF"
        accessibilityLabel={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
        onPress={() => navigation.navigate(SCREEN.NOTIFICATIONS)}
      />
      {count > 0 && (
        <Badge size={18} style={{ position: 'absolute', top: 6, right: 4, backgroundColor: colors.error }}>
          {count > 99 ? '99+' : count}
        </Badge>
      )}
    </View>
  );
};

interface AppHeaderProps {
  title: string;
  showDrawer?: boolean;
  showBack?: boolean;
}

const AppHeader: React.FC<AppHeaderProps> = ({ title, showDrawer = true, showBack = false }) => {
  const navigation = useNavigation();
  const showBell = useCanSeeNotifications() && showDrawer && !showBack;
  // Android 15 draws apps edge-to-edge, so the header must sit below the
  // status bar; otherwise the menu/back buttons overlap it and taps are lost.
  const insets = useSafeAreaInsets();
  const topInset = Math.max(insets.top, StatusBar.currentHeight ?? 0);

  return (
    <Appbar.Header
      style={{ backgroundColor: colors.primary, elevation: 0 }}
      statusBarHeight={topInset}
    >
      {showBack && <Appbar.BackAction onPress={() => navigation.goBack()} iconColor="#FFF" />}
      {showDrawer && !showBack && (
        <Appbar.Action
          icon="menu"
          onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
          iconColor="#FFF"
        />
      )}
      <Appbar.Content title={title} titleStyle={{ color: '#FFF', fontSize: 19, fontWeight: '700', letterSpacing: 0.2 }} />
      {showBell && <NotificationBell />}
    </Appbar.Header>
  );
};

export default AppHeader;
