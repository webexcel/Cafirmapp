// Brand palette: deep indigo primary with vivid, professional accents.
// Keep every value a 6-digit hex: screens append 2-digit alpha (e.g. color + '15').
export const colors = {
  primary: '#4338CA', // indigo 700
  primaryDark: '#312E81', // indigo 900
  primaryLight: '#6366F1', // indigo 500
  primarySoft: '#EEF2FF', // indigo 50 (tinted backgrounds)
  accent: '#0EA5E9', // sky 500
  teal: '#14B8A6',
  purple: '#8B5CF6',
  pink: '#EC4899',
  background: '#F4F6FB',
  surface: '#FFFFFF',
  text: '#0F172A', // slate 900
  textSecondary: '#64748B', // slate 500
  border: '#E5E7EB',
  success: '#10B981', // emerald 500
  warning: '#F59E0B', // amber 500
  error: '#EF4444', // red 500
  disabled: '#94A3B8', // slate 400
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
};

// Distinct, readable colours for avatars and chips (picked by name hash)
export const avatarPalette = ['#4338CA', '#0EA5E9', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#14B8A6', '#EF4444'];

export const colorForName = (name: string = ''): string => {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return avatarPalette[h % avatarPalette.length];
};

export const initialsOf = (name: string = ''): string =>
  name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || '?';
