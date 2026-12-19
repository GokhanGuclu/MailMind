import { apiRequest } from './client';

export type ProposalKind = 'task' | 'calendar-event' | 'reminder';

// Backend /ai/proposals şu tip ailesini döner; alanlar kind'a göre değişir.
// Sade tip: tüm alanlar opsiyonel, UI mevcudunu render eder.
export type AiProposal = {
  id: string;
  title: string;
  notes?: string | null;
  confidence?: number | null;
  sourceSubject?: string | null;
  sourceMessageId?: string | null;
  // task
  due?: string | null;
  // calendar-event
  startAt?: string | null;
  endAt?: string | null;
  // reminder
  fireAt?: string | null;
  rrule?: string | null;
  createdAt?: string;
};

export type AiProposalsResponse = {
  tasks?: AiProposal[];
  calendarEvents?: AiProposal[];
  reminders?: AiProposal[];
};

export type AiProposalsCount = {
  total: number;
  tasks?: number;
  calendarEvents?: number;
  reminders?: number;
};

export const proposalsApi = {
  list() {
    return apiRequest<AiProposalsResponse>('/ai/proposals', { method: 'GET' });
  },
  count() {
    return apiRequest<AiProposalsCount>('/ai/proposals/count', { method: 'GET' });
  },
  approve(kind: ProposalKind, id: string) {
    return apiRequest<{ ok: true }>(`/ai/proposals/${kind}/${id}/approve`, { method: 'POST' });
  },
  reject(kind: ProposalKind, id: string) {
    return apiRequest<{ ok: true }>(`/ai/proposals/${kind}/${id}/reject`, { method: 'POST' });
  },
};
