import { colors } from '../../../theme';

export type DayStatus = 'present' | 'leave' | 'off' | 'pending' | 'upcoming';

export interface DayInfo {
  date: string;
  status: DayStatus;
  reason: string;
  login_time: string | null;
  leave?: { leave_id: number; leave_type: string; note: string; single_day: boolean };
}

export const STATUS_STYLE: Record<DayStatus, { label: string; color: string; icon: string }> = {
  present: { label: 'Present', color: colors.success, icon: 'check-circle' },
  leave: { label: 'Leave', color: colors.error, icon: 'calendar-remove' },
  off: { label: 'Off', color: colors.disabled, icon: 'sleep' },
  pending: { label: 'Not logged in yet', color: colors.warning, icon: 'clock-outline' },
  upcoming: { label: 'Upcoming', color: colors.disabled, icon: 'calendar-clock' },
};

const to12h = (t?: string | null) => {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};

// Short explanation shown under the status, e.g. "Logged in 3:10 PM (after 2 PM)"
export const cutoffText = (t?: string) => (t ? to12h(t).replace(':00 ', ' ') : '2 PM');

export const reasonText = (d: Pick<DayInfo, 'reason' | 'login_time' | 'leave'>, cutoff?: string) => {
  switch (d.reason) {
    case 'approved_leave':
      return `${d.leave?.leave_type || 'Leave'} leave${d.leave?.note && d.leave.note !== 'Marked by admin' ? ` · ${d.leave.note}` : ''} (marked)`;
    case 'late_login':
      return `Logged in ${to12h(d.login_time)} (after ${cutoffText(cutoff)})`;
    case 'no_login':
      return 'No login';
    case 'on_time':
      return `Logged in ${to12h(d.login_time)}`;
    case 'sunday':
      return 'Sunday';
    case 'not_logged_in_yet':
      return `Leave after ${cutoffText(cutoff)} if no login`;
    default:
      return '';
  }
};

export const prettyDate = (ymd: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(`${ymd}T00:00:00`).toLocaleDateString('en-IN', opts);
