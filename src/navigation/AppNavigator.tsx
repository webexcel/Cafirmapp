import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { createStackNavigator } from '@react-navigation/stack';
import { colors } from '../theme';
import { SCREEN } from '../constants/routes';

import BottomTabs from './BottomTabs';
import DrawerContent from './DrawerContent';

// Employee
import EmployeeListScreen from '../features/employee/screens/EmployeeListScreen';
import CreateEmployeeScreen from '../features/employee/screens/CreateEmployeeScreen';
import EmployeeProfileScreen from '../features/employee/screens/EmployeeProfileScreen';
import Employee360ListScreen from '../features/employee/screens/Employee360ListScreen';
import Employee360Screen from '../features/employee/screens/Employee360Screen';

// Client
import ClientListScreen from '../features/client/screens/ClientListScreen';
import CreateClientScreen from '../features/client/screens/CreateClientScreen';
import ClientProfileScreen from '../features/client/screens/ClientProfileScreen';

// Task
import CreateTaskScreen from '../features/task/screens/CreateTaskScreen';
import TaskDetailScreen from '../features/task/screens/TaskDetailScreen';
import NotificationsScreen from '../features/notifications/screens/NotificationsScreen';
import MarkLeaveScreen from '../features/leave/screens/MarkLeaveScreen';
import SettingsScreen from '../features/settings/screens/SettingsScreen';

// Timesheet
import TimesheetTabsScreen from '../features/timesheet/screens/TimesheetTabsScreen';
import WeeklyTimesheetScreen from '../features/timesheet/screens/WeeklyTimesheetScreen';

// Attendance
import ViewAttendanceScreen from '../features/attendance/screens/ViewAttendanceScreen';

// Reports
import EmployeeReportScreen from '../features/reports/screens/EmployeeReportScreen';
import ClientReportScreen from '../features/reports/screens/ClientReportScreen';

// Master
import ServicesScreen from '../features/master/screens/ServicesScreen';
import ClientTypesScreen from '../features/master/screens/ClientTypesScreen';
import DocTypesScreen from '../features/master/screens/DocTypesScreen';
import FinYearScreen from '../features/master/screens/FinYearScreen';

// Config
import RolesScreen from '../features/config/screens/RolesScreen';
import MenuScreen from '../features/config/screens/MenuScreen';
import OperationsScreen from '../features/config/screens/OperationsScreen';
import { withLoginGate } from '../components/LoginGate';

// Work pages need today's attendance login for non-admins (see LoginGate)
const GatedClientListScreen = withLoginGate(ClientListScreen);
const GatedClientProfileScreen = withLoginGate(ClientProfileScreen);
const GatedClientReportScreen = withLoginGate(ClientReportScreen);
const GatedClientTypesScreen = withLoginGate(ClientTypesScreen);
const GatedCreateClientScreen = withLoginGate(CreateClientScreen);
const GatedCreateEmployeeScreen = withLoginGate(CreateEmployeeScreen);
const GatedCreateTaskScreen = withLoginGate(CreateTaskScreen);
const GatedDocTypesScreen = withLoginGate(DocTypesScreen);
const GatedEmployee360ListScreen = withLoginGate(Employee360ListScreen);
const GatedEmployee360Screen = withLoginGate(Employee360Screen);
const GatedEmployeeListScreen = withLoginGate(EmployeeListScreen);
const GatedEmployeeProfileScreen = withLoginGate(EmployeeProfileScreen);
const GatedEmployeeReportScreen = withLoginGate(EmployeeReportScreen);
const GatedFinYearScreen = withLoginGate(FinYearScreen);
const GatedMenuScreen = withLoginGate(MenuScreen);
const GatedOperationsScreen = withLoginGate(OperationsScreen);
const GatedRolesScreen = withLoginGate(RolesScreen);
const GatedServicesScreen = withLoginGate(ServicesScreen);
const GatedTaskDetailScreen = withLoginGate(TaskDetailScreen);
const GatedTimesheetTabsScreen = withLoginGate(TimesheetTabsScreen);
const GatedWeeklyTimesheetScreen = withLoginGate(WeeklyTimesheetScreen);

const Stack = createStackNavigator();
const Drawer = createDrawerNavigator();

const MainStack: React.FC = () => (
  <Stack.Navigator screenOptions={{ headerShown: false }}>
    <Stack.Screen name="MainTabs" component={BottomTabs} />

    {/* Employee */}
    <Stack.Screen name={SCREEN.EMPLOYEE_LIST} component={GatedEmployeeListScreen} />
    <Stack.Screen name={SCREEN.CREATE_EMPLOYEE} component={GatedCreateEmployeeScreen} />
    <Stack.Screen name={SCREEN.EMPLOYEE_PROFILE} component={GatedEmployeeProfileScreen} />
    <Stack.Screen name={SCREEN.EMPLOYEE_360_LIST} component={GatedEmployee360ListScreen} />
    <Stack.Screen name={SCREEN.EMPLOYEE_360} component={GatedEmployee360Screen} />

    {/* Client */}
    <Stack.Screen name={SCREEN.CLIENT_LIST} component={GatedClientListScreen} />
    <Stack.Screen name={SCREEN.CREATE_CLIENT} component={GatedCreateClientScreen} />
    <Stack.Screen name={SCREEN.CLIENT_PROFILE} component={GatedClientProfileScreen} />

    {/* Task */}
    <Stack.Screen name={SCREEN.CREATE_TASK} component={GatedCreateTaskScreen} />
    <Stack.Screen name={SCREEN.TASK_DETAIL} component={GatedTaskDetailScreen} />
    <Stack.Screen name={SCREEN.NOTIFICATIONS} component={NotificationsScreen} />
    <Stack.Screen name={SCREEN.MARK_LEAVE} component={MarkLeaveScreen} />
    <Stack.Screen name={SCREEN.SETTINGS} component={SettingsScreen} />

    {/* Timesheet */}
    <Stack.Screen name={SCREEN.VIEW_TIMESHEET} component={GatedTimesheetTabsScreen} />
    <Stack.Screen name={SCREEN.WEEKLY_TIMESHEET} component={GatedWeeklyTimesheetScreen} />

    {/* Attendance */}
    <Stack.Screen name={SCREEN.VIEW_ATTENDANCE} component={ViewAttendanceScreen} />

    {/* Reports */}
    <Stack.Screen name={SCREEN.EMPLOYEE_REPORT} component={GatedEmployeeReportScreen} />
    <Stack.Screen name={SCREEN.CLIENT_REPORT} component={GatedClientReportScreen} />

    {/* Master */}
    <Stack.Screen name={SCREEN.SERVICES} component={GatedServicesScreen} />
    <Stack.Screen name={SCREEN.CLIENT_TYPES} component={GatedClientTypesScreen} />
    <Stack.Screen name={SCREEN.DOC_TYPES} component={GatedDocTypesScreen} />
    <Stack.Screen name={SCREEN.FIN_YEAR} component={GatedFinYearScreen} />

    {/* Config */}
    <Stack.Screen name={SCREEN.ROLES} component={GatedRolesScreen} />
    <Stack.Screen name={SCREEN.MENU_CONFIG} component={GatedMenuScreen} />
    <Stack.Screen name={SCREEN.OPERATIONS} component={GatedOperationsScreen} />
  </Stack.Navigator>
);

const AppNavigator: React.FC = () => (
  <Drawer.Navigator
    drawerContent={(props) => <DrawerContent {...props} />}
    screenOptions={{
      headerShown: false,
      drawerStyle: {
        width: 280,
        backgroundColor: colors.surface,
      },
    }}
  >
    <Drawer.Screen name="App" component={MainStack} />
  </Drawer.Navigator>
);

export default AppNavigator;
