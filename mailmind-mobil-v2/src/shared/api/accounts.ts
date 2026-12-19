import { apiRequest } from './client';

export type MailboxAccount = {
  id: string;
  provider: 'gmail' | 'icloud' | 'outlook' | 'yahoo' | 'imap' | string;
  email: string;
  displayName?: string | null;
  status: 'active' | 'paused' | string;
  createdAt?: string;
  updatedAt?: string;
};

export const accountsApi = {
  list() {
    return apiRequest<MailboxAccount[]>('/mailbox/accounts', { method: 'GET' });
  },
  pause(id: string) {
    return apiRequest<{ ok: true }>(`/mailbox/accounts/${id}/pause`, { method: 'POST' });
  },
  resume(id: string) {
    return apiRequest<{ ok: true }>(`/mailbox/accounts/${id}/resume`, { method: 'POST' });
  },
  unreadCount(id: string, folder?: string) {
    const qs = folder ? `?folder=${encodeURIComponent(folder)}` : '';
    return apiRequest<{ count: number }>(
      `/mailbox/accounts/${id}/messages/unread-count${qs}`,
      { method: 'GET' },
    );
  },
};
