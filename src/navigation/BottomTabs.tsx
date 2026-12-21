import React from 'react';
import { View, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SCREEN } from '../constants/routes';
import { colors } from '../theme';
import type { BottomTabParamList } from './types';

import DashboardScreen from '../features/dashboard/screens/DashboardScreen';
import TaskListScreen from '../features/task/screens/TaskListScreen';
import AddTimesheetScreen from '../features/timesheet/screens/AddTimesheetScreen';
import ActivityTrackerScreen from '../features/attendance/screens/ActivityTrackerScreen';
import { withLoginGate } from '../components/LoginGate';

// Tasks and Timesheet need today's attendance login for non-admins
const GatedTaskList = withLoginGate(TaskListScreen);
const GatedAddTimesheet = withLoginGate(AddTimesheetScreen);

const Tab = createBottomTabNavigator<BottomTabParamList>();

const tabIcons: Record<string, string> = {
  [SCREEN.DASHBOARD]: 'view-dashboard-outline',
  [SCREEN.TASKS]: 'clipboard-check-outline',
  [SCREEN.TIMESHEET]: 'clock-outline',
  [SCREEN.ATTENDANCE]: 'calendar-check-outline',
};

const BottomTabs: React.FC = () => {
  // Android 15 draws edge-to-edge: lift the tab bar above the gesture bar /
  // back-home buttons instead of letting it sit underneath them.
  const insets = useSafeAreaInsets();
  return (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      headerShown: false,
      // Active tab: filled icon on a soft pill
      tabBarIcon: ({ color, focused }) => (
        <View style={[tabStyles.pill, focused && tabStyles.pillActive]}>
          <Icon
            name={focused ? (tabIcons[route.name] || 'circle').replace('-outline', '') : tabIcons[route.name] || 'circle'}
            size={22}
            color={color}
          />
        </View>
      ),
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.disabled,
      tabBarStyle: {
        backgroundColor: colors.surface,
        borderTopWidth: 0,
        height: 66 + insets.bottom,
        paddingBottom: 8 + insets.bottom,
        paddingTop: 6,
        elevation: 12,
        shadowColor: '#1E1B4B',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
      },
      tabBarLabelStyle: {
        fontSize: 11,
        fontWeight: '700',
        marginTop: 2,
      },
    })}
  >
    <Tab.Screen name={SCREEN.DASHBOARD} component={DashboardScreen} />
    <Tab.Screen name={SCREEN.TASKS} component={GatedTaskList} options={{ tabBarLabel: 'Tasks' }} />
    <Tab.Screen name={SCREEN.TIMESHEET} component={GatedAddTimesheet} options={{ tabBarLabel: 'Timesheet' }} />
    <Tab.Screen name={SCREEN.ATTENDANCE} component={ActivityTrackerScreen} options={{ tabBarLabel: 'Attendance' }} />
  </Tab.Navigator>
  );
};

export default BottomTabs;

const tabStyles = StyleSheet.create({
  pill: { width: 52, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  pillActive: { backgroundColor: colors.primarySoft },
});
