import { apiRequest } from './client';

export type ApiMessage = {
  id: string;
  mailboxAccountId: string;
  providerMessageId: string;
  folder: string;
  from: string | null;
  to: string;
  subject: string | null;
  date: string;
  snippet: string | null;
  bodyText?: string | null;
  bodyHtml?: string | null;
  isRead: boolean;
  isStarred: boolean;
  category?: string | null;
  categoryConfidence?: number | null;
  aiSummary?: string | null;
  createdAt: string;
  updatedAt?: string;
  mailboxAccount?: {
    id: string;
    email: string;
    provider: string;
    displayName: string | null;
  };
};

export type MessagesListResponse = {
  items: ApiMessage[];
  nextCursor: string | null;
  hasMore: boolean;
};

export type ListOpts = { folder?: string; cursor?: string; limit?: number; q?: string };

function buildQs(opts?: ListOpts): string {
  if (!opts) return '';
  const params = new URLSearchParams();
  if (opts.folder) params.set('folder', opts.folder);
  if (opts.cursor) params.set('cursor', opts.cursor);
  if (opts.limit) params.set('limit', String(opts.limit));
  if (opts.q) params.set('q', opts.q);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export const messagesApi = {
  /** Kullanıcının TÜM hesaplarındaki birleşik gelen kutusu. */
  listAll(opts?: ListOpts) {
    return apiRequest<MessagesListResponse>(`/mailbox/messages${buildQs(opts)}`, { method: 'GET' });
  },
  listAllStarred(opts?: ListOpts) {
    return apiRequest<MessagesListResponse>(`/mailbox/messages/starred${buildQs(opts)}`, { method: 'GET' });
  },
  /** Tek hesap kapsamlı liste. */
  list(accountId: string, opts?: ListOpts) {
    return apiRequest<MessagesListResponse>(
      `/mailbox/accounts/${accountId}/messages${buildQs(opts)}`,
      { method: 'GET' },
    );
  },
  getOne(accountId: string, messageId: string) {
    return apiRequest<ApiMessage>(
      `/mailbox/accounts/${accountId}/messages/${messageId}`,
      { method: 'GET' },
    );
  },
  /** Hesap bilinmeden tek mesaj — listAll'dan açılışta kullanışlı. */
  getOneById(messageId: string) {
    return apiRequest<ApiMessage>(`/mailbox/messages/${messageId}`, { method: 'GET' });
  },
  markAsRead(accountId: string, messageId: string) {
    return apiRequest<ApiMessage>(
      `/mailbox/accounts/${accountId}/messages/${messageId}/read`,
      { method: 'PATCH' },
    );
  },
  toggleStar(accountId: string, messageId: string) {
    return apiRequest<{ id: string; isStarred: boolean }>(
      `/mailbox/accounts/${accountId}/messages/${messageId}/star`,
      { method: 'PATCH' },
    );
  },
  move(accountId: string, messageId: string, folder: 'INBOX' | 'SENT' | 'TRASH' | 'SPAM') {
    return apiRequest<{ id: string; folder: string }>(
      `/mailbox/accounts/${accountId}/messages/${messageId}/move`,
      { method: 'PATCH', body: { folder } },
    );
  },
  updateCategory(accountId: string, messageId: string, category: string) {
    return apiRequest<{ id: string; category: string; categoryConfidence: number }>(
      `/mailbox/accounts/${accountId}/messages/${messageId}/category`,
      { method: 'PATCH', body: { category } },
    );
  },
  listStarred(accountId: string, opts?: ListOpts) {
    return apiRequest<MessagesListResponse>(
      `/mailbox/accounts/${accountId}/messages/starred${buildQs(opts)}`,
      { method: 'GET' },
    );
  },
  send(
    accountId: string,
    payload: {
      to: string[];
      cc?: string[];
      bcc?: string[];
      subject?: string;
      text?: string;
      html?: string;
      attachments?: Array<{ filename: string; contentBase64: string; contentType?: string }>;
    },
  ) {
    return apiRequest<{ messageId: string }>(
      `/mailbox/accounts/${accountId}/messages/send`,
      { method: 'POST', body: payload },
    );
  },
  summarize(accountId: string, messageId: string) {
    return apiRequest<{ analysisId: string; summary: string }>(
      `/mailbox/accounts/${accountId}/messages/${messageId}/summarize`,
      { method: 'POST' },
    );
  },
  reclassifyAll(force = false) {
    const qs = force ? '?force=true' : '';
    return apiRequest<{ total: number; classified: number; skipped: number; failed: number; durationMs: number }>(
      `/mailbox/messages/reclassify-all${qs}`,
      { method: 'POST' },
    );
  },
};
