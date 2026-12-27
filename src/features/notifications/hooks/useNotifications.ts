import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { RootState } from '../../../app/store';
import { notificationApi, AppNotification } from '../../../api/notification.api';

// Everyone has an inbox: admins see all task activity; others see tasks
// assigned to them and activity on tasks they share (the server decides).
export const useCanSeeNotifications = () => {
  const user = useSelector((s: RootState) => s.auth.user);
  return !!user?.employee_id;
};

// Unread count for the bell badge: refreshed every 30 s and when the app
// comes back to the foreground (react-query refetches on focus).
export const useUnreadCount = () => {
  const enabled = useCanSeeNotifications();
  return useQuery({
    queryKey: ['notifications', 'unread'],
    queryFn: async () => Number((await notificationApi.unreadCount()).data?.data?.count || 0),
    enabled,
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
    staleTime: 10000,
  });
};

export const useNotificationList = () => {
  const enabled = useCanSeeNotifications();
  return useQuery<AppNotification[]>({
    queryKey: ['notifications', 'list'],
    queryFn: async () => ((await notificationApi.list({ limit: 100 })).data?.data || []) as AppNotification[],
    enabled,
    refetchInterval: 30000,
  });
};

export const useMarkAllRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => notificationApi.markRead(),
    onSuccess: () => {
      qc.setQueryData(['notifications', 'unread'], 0);
      qc.invalidateQueries({ queryKey: ['notifications', 'unread'] });
    },
  });
};
