import { MD3LightTheme } from 'react-native-paper';
import { DefaultTheme as NavigationDefaultTheme } from '@react-navigation/native';
import { colors } from './colors';

export const paperTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.primary,
    secondary: colors.accent,
    background: colors.background,
    surface: colors.surface,
    error: colors.error,
    onPrimary: colors.white,
    onBackground: colors.text,
    onSurface: colors.text,
    outline: colors.border,
    surfaceVariant: colors.background,
    primaryContainer: colors.primarySoft,
    onPrimaryContainer: colors.primaryDark,
    secondaryContainer: colors.primarySoft,
    onSecondaryContainer: colors.primaryDark,
    elevation: {
      ...MD3LightTheme.colors.elevation,
      level2: colors.surface, // menus/dialogs stay white instead of tinted
    },
  },
  roundness: 3,
};

export const navigationTheme = {
  ...NavigationDefaultTheme,
  colors: {
    ...NavigationDefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
  },
};

export { colors, avatarPalette, colorForName, initialsOf } from './colors';
export { typography } from './typography';
