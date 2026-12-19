import { apiRequest } from './client';

export type CalendarEvent = {
  id: string;
  title: string;
  notes?: string | null;
  startAt: string;     // ISO
  endAt: string | null;
  location?: string | null;
  source?: 'AI' | 'MANUAL' | string;
  sourceMessageId?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export const calendarApi = {
  list() {
    return apiRequest<CalendarEvent[]>('/calendar/events', { method: 'GET' });
  },
  create(payload: Partial<CalendarEvent> & { title: string; startAt: string }) {
    return apiRequest<CalendarEvent>('/calendar/events', { method: 'POST', body: payload });
  },
  update(id: string, patch: Partial<CalendarEvent>) {
    return apiRequest<CalendarEvent>(`/calendar/events/${id}`, { method: 'PATCH', body: patch });
  },
  remove(id: string) {
    return apiRequest<{ ok: true }>(`/calendar/events/${id}`, { method: 'DELETE' });
  },
};
