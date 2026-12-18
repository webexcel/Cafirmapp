import React from 'react';
import { StatusBar } from 'react-native';
import { Appbar } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, DrawerActions } from '@react-navigation/native';
import { colors } from '../theme';

interface AppHeaderProps {
  title: string;
  showDrawer?: boolean;
  showBack?: boolean;
}

const AppHeader: React.FC<AppHeaderProps> = ({ title, showDrawer = true, showBack = false }) => {
  const navigation = useNavigation();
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
    </Appbar.Header>
  );
};

export default AppHeader;
