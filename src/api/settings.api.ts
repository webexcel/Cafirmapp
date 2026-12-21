import api from './client';
import { EP } from './endpoints';

export interface FirmSettings {
  leave_cutoff_time: string; // HH:MM:SS
  leave_cutoff_label: string; // e.g. "2 PM"
  updated: { updated_at: string | null; updated_by: string | null } | null;
  can_edit: boolean;
}

export const settingsApi = {
  get: () => api.get(`${EP.SETTINGS}`),
  update: (data: { leave_cutoff_time: string }) => api.post(`${EP.SETTINGS}/update`, data),
  // Admins: phone lock (each account is bound to the first phone it logs in on)
  devices: () => api.get(`${EP.SETTINGS}/devices`),
  resetDevice: (emp_id: number) => api.post(`${EP.SETTINGS}/resetDevice`, { emp_id }),
};

export interface DeviceRow {
  employee_id: number;
  name: string;
  email: string;
  permission_name: string | null;
  phone_locked: boolean;
  device_hint: string | null;
}
