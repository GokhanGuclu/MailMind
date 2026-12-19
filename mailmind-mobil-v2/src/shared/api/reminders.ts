import { apiRequest } from './client';

export type ReminderStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | string;

export type Reminder = {
  id: string;
  title: string;
  notes?: string | null;
  fireAt: string;
  status: ReminderStatus;
  rrule?: string | null;
  source?: 'AI' | 'MANUAL' | string;
  createdAt?: string;
  updatedAt?: string;
};

export const remindersApi = {
  list(statusCsv?: string) {
    const qs = statusCsv ? `?status=${encodeURIComponent(statusCsv)}` : '';
    return apiRequest<Reminder[]>(`/reminders${qs}`, { method: 'GET' });
  },
  create(payload: Partial<Reminder> & { title: string; fireAt: string }) {
    return apiRequest<Reminder>('/reminders', { method: 'POST', body: payload });
  },
  update(id: string, patch: Partial<Reminder>) {
    return apiRequest<Reminder>(`/reminders/${id}`, { method: 'PATCH', body: patch });
  },
  remove(id: string) {
    return apiRequest<{ ok: true }>(`/reminders/${id}`, { method: 'DELETE' });
  },
};
