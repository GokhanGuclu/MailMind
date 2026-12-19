import { apiRequest } from './client';

export type DraftPayload = {
  to?: string[];
  cc?: string[];
  bcc?: string[];
  subject?: string;
  bodyText?: string;
  bodyHtml?: string;
  attachments?: Array<{ filename: string; contentType: string; contentBase64: string }>;
};

export type Draft = DraftPayload & {
  id: string;
  createdAt: string;
  updatedAt: string;
};

export const draftsApi = {
  list(accountId: string) {
    return apiRequest<Draft[]>(`/mailbox/accounts/${accountId}/drafts`, { method: 'GET' });
  },
  create(accountId: string, payload: DraftPayload) {
    return apiRequest<Draft>(`/mailbox/accounts/${accountId}/drafts`, { method: 'POST', body: payload });
  },
  update(accountId: string, draftId: string, payload: DraftPayload) {
    return apiRequest<Draft>(`/mailbox/accounts/${accountId}/drafts/${draftId}`, { method: 'PATCH', body: payload });
  },
  remove(accountId: string, draftId: string) {
    return apiRequest<{ ok: true }>(`/mailbox/accounts/${accountId}/drafts/${draftId}`, { method: 'DELETE' });
  },
};
