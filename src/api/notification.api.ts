import api from './client';
import { EP } from './endpoints';

export interface AppNotification {
  notification_id: number;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  task_id: number | null;
  actor_id: number | null;
  actor_name: string | null;
  task_name: string | null;
  task_status: string | number | null;
  task_priority: string | null;
}

export const notificationApi = {
  unreadCount: () => api.get(`${EP.NOTIFICATION}/unreadCount`),
  list: (params?: { before?: number; limit?: number }) => api.get(`${EP.NOTIFICATION}/list`, { params }),
  markRead: (ids?: number[]) => api.post(`${EP.NOTIFICATION}/markRead`, ids ? { ids } : {}),
};
