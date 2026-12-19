import { apiRequest } from './client';

export type Notification = {
  id: string;
  title: string;
  body?: string | null;
  kind?: string | null;
  /** ISO datetime; backend genelde createdAt + readAt verir. */
  createdAt: string;
  readAt?: string | null;
  /** Opsiyonel hedef linki — örn. mail ID, proposal ID */
  link?: string | null;
};

export type NotificationsListResponse = {
  items: Notification[];
  unreadCount: number;
};

export const notificationsApi = {
  list(opts?: { unreadOnly?: boolean; limit?: number }) {
    const params = new URLSearchParams();
    if (opts?.unreadOnly) params.set('unreadOnly', 'true');
    if (opts?.limit !== undefined) params.set('limit', String(opts.limit));
    const qs = params.toString();
    return apiRequest<NotificationsListResponse | Notification[]>(
      qs ? `/notifications?${qs}` : '/notifications',
      { method: 'GET' },
    );
  },
  unreadCount() {
    return apiRequest<{ count: number }>('/notifications/unread-count', { method: 'GET' });
  },
  markRead(id: string) {
    return apiRequest<{ ok: true }>(`/notifications/${id}/read`, { method: 'POST' });
  },
  markAllRead() {
    return apiRequest<{ ok: true }>('/notifications/read-all', { method: 'POST' });
  },
};
