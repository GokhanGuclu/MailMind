/* eslint-disable */
/**
 * MailMind API client — real backend only.
 *
 * Tüm çağrılar mailmind-api'ye (varsayılan http://localhost:4000) gider.
 * Endpoint'ler mailmind-api rotalarını birebir yansıtır:
 *   POST /auth/{register,login,refresh,logout}   GET /auth/me
 *   GET/POST /mailbox/accounts                   POST /mailbox/accounts/:id/{activate,pause,resume}
 *   GET /mailbox/messages[?folder=&q=&cursor=]   GET /mailbox/messages/starred
 *   GET /mailbox/accounts/:aid/messages          GET /mailbox/accounts/:aid/messages/:mid
 *   PATCH /mailbox/accounts/:aid/messages/:mid/{read,unread,move,star,category}
 *   DELETE /mailbox/accounts/:aid/messages/:mid  (sadece TRASH'tekiler)
 *   POST /mailbox/accounts/:aid/messages/:mid/summarize
 *   GET  /mailbox/accounts/:aid/messages/:mid/attachments/:attId  (binary stream)
 *   POST /mailbox/accounts/:aid/messages/send
 *   GET/POST /mailbox/accounts/:aid/drafts       PATCH/DELETE /mailbox/accounts/:aid/drafts/:id
 *   GET /ai/proposals[/count,/by-message]        POST /ai/proposals/:kind/:id/{approve,reject}
 *   GET /ai/stats                                GET/POST /tasks  PATCH/DELETE /tasks/:id
 *   GET/POST /reminders  PATCH/DELETE /reminders/:id
 *   GET/POST /calendar/events  PATCH/DELETE /calendar/events/:id
 *   GET /notifications, /unread-count            POST /notifications/:id/read, /read-all
 *
 * baseUrl persistence: localStorage 'mailmind:apiConfig' = { baseUrl }.
 * Auth token persistence: localStorage 'mailmind:auth' = { tokens, user }.
 */

const __MM_CONFIG_KEY = "mailmind:apiConfig";
const __MM_AUTH_KEY = "mailmind:auth";
const __DEFAULT_BASE_URL = "http://localhost:4000";

function __loadConfig() {
  try {
    const raw = localStorage.getItem(__MM_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.baseUrl) return { baseUrl: parsed.baseUrl };
    }
  } catch (_) {}
  return { baseUrl: __DEFAULT_BASE_URL };
}
function __saveConfig(c) {
  try { localStorage.setItem(__MM_CONFIG_KEY, JSON.stringify(c)); } catch (_) {}
}
function __loadAuth() {
  try {
    const raw = localStorage.getItem(__MM_AUTH_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return null;
}
function __saveAuth(a) {
  try {
    if (a) localStorage.setItem(__MM_AUTH_KEY, JSON.stringify(a));
    else localStorage.removeItem(__MM_AUTH_KEY);
  } catch (_) {}
}

const __config = __loadConfig();

// ============ Real-mode fetch (mirrors client.ts) ============
class ApiError extends Error {
  constructor(status, message, payload) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

// Aynı anda gelen birden çok 401 için tek bir refresh isteği paylaşılır
// (refresh token rotasyonu var; paralel refresh'ler birbirini geçersiz kılar).
let __refreshPromise = null;

async function __doRefresh() {
  const stored = __loadAuth();
  const refreshToken = stored?.tokens?.refreshToken;
  if (!refreshToken) throw new Error("No refresh token");
  const data = await __rawRequest("/auth/refresh", { method: "POST", body: { refreshToken } });
  // data = { accessToken, refreshToken, expiresInSeconds }
  const next = { tokens: data, user: stored.user };
  __saveAuth(next);
  window.dispatchEvent(new CustomEvent("mailmind:tokensRefreshed", { detail: next }));
  return data.accessToken;
}

async function __rawRequest(path, opts = {}) {
  const { method = "GET", body, token, signal } = opts;
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${__config.baseUrl}${path}`, {
    method, headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });
  const text = await res.text();
  let data = null;
  if (text) { try { data = JSON.parse(text); } catch { data = text; } }
  if (!res.ok) {
    const msg = (data && typeof data === "object" && data.message) || `Request failed with status ${res.status}`;
    throw new ApiError(res.status, msg, data);
  }
  return data;
}

async function __request(path, opts = {}) {
  try {
    return await __rawRequest(path, opts);
  } catch (e) {
    const noRetry = opts._retried
      || path === "/auth/refresh" || path === "/auth/login" || path === "/auth/register";
    if (e instanceof ApiError && e.status === 401 && !noRetry) {
      try {
        if (!__refreshPromise) {
          __refreshPromise = __doRefresh().finally(() => { __refreshPromise = null; });
        }
        const newToken = await __refreshPromise;
        return await __rawRequest(path, { ...opts, token: newToken, _retried: true });
      } catch (_) {
        __saveAuth(null);
        window.dispatchEvent(new CustomEvent("mailmind:authExpired"));
      }
    }
    throw e;
  }
}

// ============ AUTH ============
const authApi = {
  register(email, password) {
    return __request("/auth/register", { method: "POST", body: { email, password } });
  },
  login(email, password) {
    return __request("/auth/login", { method: "POST", body: { email, password } });
  },
  refresh(refreshToken) {
    return __request("/auth/refresh", { method: "POST", body: { refreshToken } });
  },
  logout(refreshToken) {
    return __request("/auth/logout", { method: "POST", body: { refreshToken } });
  },
  me(accessToken) {
    return __request("/auth/me", { method: "GET", token: accessToken });
  },
};

// ============ MAILBOX ACCOUNTS ============
const mailboxApi = {
  listAccounts(token) {
    return __request("/mailbox/accounts", { method: "GET", token });
  },
  createAccount(token, input) {
    return __request("/mailbox/accounts", { method: "POST", token, body: input });
  },
  activateAccount(token, id, input) {
    return __request(`/mailbox/accounts/${id}/activate`, { method: "POST", token, body: input });
  },
  pauseAccount(token, id) {
    return __request(`/mailbox/accounts/${id}/pause`, { method: "POST", token });
  },
  resumeAccount(token, id) {
    return __request(`/mailbox/accounts/${id}/resume`, { method: "POST", token });
  },
  revokeAccount(token, id) {
    return __request(`/mailbox/accounts/${id}/revoke`, { method: "POST", token });
  },
  /** Force sync — tek hesap, cooldown bypass. */
  syncAccount(token, id) {
    return __request(`/mailbox/accounts/${id}/sync`, { method: "POST", token });
  },
  /** Force sync — tüm ACTIVE hesaplar. */
  syncAll(token) {
    return __request(`/mailbox/accounts/sync-all`, { method: "POST", token });
  },
};

// ============ MESSAGES ============
const messagesApi = {
  listAll(token, opts) {
    const params = new URLSearchParams();
    if (opts?.folder) params.set("folder", opts.folder);
    if (opts?.cursor) params.set("cursor", opts.cursor);
    if (opts?.limit) params.set("limit", String(opts.limit));
    if (opts?.q) params.set("q", opts.q);
    const qs = params.toString();
    return __request(`/mailbox/messages${qs ? `?${qs}` : ""}`, { method: "GET", token });
  },
  listAllStarred(token) {
    return __request("/mailbox/messages/starred", { method: "GET", token });
  },
  list(token, accountId, opts) {
    const params = new URLSearchParams();
    if (opts?.folder) params.set("folder", opts.folder);
    if (opts?.cursor) params.set("cursor", opts.cursor);
    if (opts?.limit) params.set("limit", String(opts.limit));
    const qs = params.toString();
    return __request(`/mailbox/accounts/${accountId}/messages${qs ? `?${qs}` : ""}`, { method: "GET", token });
  },
  getOne(token, accountId, id) {
    return __request(`/mailbox/accounts/${accountId}/messages/${id}`, { method: "GET", token });
  },
  getOneById(token, id) {
    return __request(`/mailbox/messages/${id}`, { method: "GET", token });
  },
  /**
   * Bu mesajın bağlı olduğu konuşmanın tüm mesajlarını (özet alanlar) döner.
   * Cevap: { threadId, items: [{ id, subject, from, to, date, snippet, isRead, folder, messageIdHeader }] }
   * threadId === null → tek başına mesaj.
   */
  getThread(token, accountId, id) {
    return __request(`/mailbox/accounts/${accountId}/messages/${id}/thread`, { method: "GET", token });
  },
  markAsRead(token, accountId, id) {
    return __request(`/mailbox/accounts/${accountId}/messages/${id}/read`, { method: "PATCH", token });
  },
  markAsUnread(token, accountId, id) {
    return __request(`/mailbox/accounts/${accountId}/messages/${id}/unread`, { method: "PATCH", token });
  },
  toggleStar(token, accountId, id) {
    return __request(`/mailbox/accounts/${accountId}/messages/${id}/star`, { method: "PATCH", token });
  },
  move(token, accountId, id, folder) {
    return __request(`/mailbox/accounts/${accountId}/messages/${id}/move`, { method: "PATCH", token, body: { folder } });
  },
  /**
   * Kalıcı silme. Backend yalnızca TRASH'teki mesajları kabul eder
   * (403 döner aksi halde). UI'da onay alındıktan sonra çağırılmalı.
   */
  remove(token, accountId, id) {
    return __request(`/mailbox/accounts/${accountId}/messages/${id}`, { method: "DELETE", token });
  },
  summarize(token, accountId, id) {
    return __request(`/mailbox/accounts/${accountId}/messages/${id}/summarize`, { method: "POST", token });
  },
  send(token, accountId, payload) {
    return __request(`/mailbox/accounts/${accountId}/messages/send`, { method: "POST", token, body: payload });
  },
  updateCategory(token, accountId, id, category) {
    return __request(`/mailbox/accounts/${accountId}/messages/${id}/category`, { method: "PATCH", token, body: { category } });
  },
  /**
   * Kullanıcının tüm hesaplarındaki tüm mailleri sınıflandırıcıya yeniden
   * gönderir. Binlerce mail için 1-3 dk sürebilir; buton loading state ile
   * çağırılmalı.
   *
   * @param token  JWT access token
   * @param force  true ise manuel düzeltilmiş mesajları da ezer
   * Returns: { total, classified, skipped, failed, durationMs }
   */
  reclassifyAll(token, force = false) {
    const qs = force ? "?force=true" : "";
    return __request(`/mailbox/messages/reclassify-all${qs}`, { method: "POST", token });
  },
  /**
   * Mail ekinin indirilebilir URL'ini döner. JWT'yi query'ye eklemek yerine
   * browser'a aynı origin'de fetch + blob URL üretmesini sağlıyoruz — token
   * leak olmasın. `download(...)` çağırılınca tarayıcı indirme dialogu açar.
   */
  async downloadAttachment(token, accountId, messageId, attachmentId, filename) {
    const res = await fetch(
      `${window.mailmindApiConfig.baseUrl}/mailbox/accounts/${accountId}/messages/${messageId}/attachments/${attachmentId}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    if (!res.ok) throw new ApiError(res.status, `Attachment download failed (${res.status})`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename || "attachment";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  },
};

// ============ AI PROPOSALS ============
const proposalsApi = {
  list(token) {
    return __request("/ai/proposals", { method: "GET", token });
  },
  count(token) {
    return __request("/ai/proposals/count", { method: "GET", token });
  },
  byMessage(token, messageId) {
    return __request(`/ai/proposals/by-message/${messageId}`, { method: "GET", token });
  },
  approve(token, kind, id) {
    return __request(`/ai/proposals/${kind}/${id}/approve`, { method: "POST", token });
  },
  reject(token, kind, id) {
    return __request(`/ai/proposals/${kind}/${id}/reject`, { method: "POST", token });
  },
};

// ============ TASKS ============
const tasksApi = {
  list(token) {
    return __request("/tasks", { method: "GET", token });
  },
  create(token, payload) {
    return __request("/tasks", { method: "POST", token, body: payload });
  },
  update(token, id, patch) {
    return __request(`/tasks/${id}`, { method: "PATCH", token, body: patch });
  },
  remove(token, id) {
    return __request(`/tasks/${id}`, { method: "DELETE", token });
  },
};

// ============ REMINDERS ============
const remindersApi = {
  list(token, statusCsv) {
    return __request(statusCsv ? `/reminders?status=${encodeURIComponent(statusCsv)}` : "/reminders", { method: "GET", token });
  },
  create(token, payload) {
    return __request("/reminders", { method: "POST", token, body: payload });
  },
  update(token, id, patch) {
    return __request(`/reminders/${id}`, { method: "PATCH", token, body: patch });
  },
  remove(token, id) {
    return __request(`/reminders/${id}`, { method: "DELETE", token });
  },
};

// ============ CALENDAR ============
const calendarApi = {
  list(token) {
    return __request("/calendar/events", { method: "GET", token });
  },
  create(token, payload) {
    return __request("/calendar/events", { method: "POST", token, body: payload });
  },
  update(token, id, patch) {
    return __request(`/calendar/events/${id}`, { method: "PATCH", token, body: patch });
  },
  remove(token, id) {
    return __request(`/calendar/events/${id}`, { method: "DELETE", token });
  },
};

// ============ AI STATS ============
const aiStatsApi = {
  summary(token, days) {
    return __request(days ? `/ai/stats?days=${days}` : "/ai/stats", { method: "GET", token });
  },
};

// ============ AI SUGGESTIONS ============
const suggestionsApi = {
  list(token) {
    return __request("/ai/suggestions", { method: "GET", token });
  },
  count(token) {
    return __request("/ai/suggestions/count", { method: "GET", token });
  },
  approve(token, id) {
    return __request(`/ai/suggestions/${id}/approve`, { method: "POST", token });
  },
  reject(token, id) {
    return __request(`/ai/suggestions/${id}/reject`, { method: "POST", token });
  },
};

// ============ AI ANALYSES ============
const analysesApi = {
  list(token) {
    return __request("/ai/analyses", { method: "GET", token });
  },
  getOne(token, id) {
    return __request(`/ai/analyses/${id}`, { method: "GET", token });
  },
  reanalyzeByMessage(token, messageId) {
    return __request(`/ai/analyses/by-message/${messageId}/reanalyze`, { method: "POST", token });
  },
  reanalyzeById(token, id) {
    return __request(`/ai/analyses/${id}/reanalyze`, { method: "POST", token });
  },
  reanalyzeAll(token) {
    return __request("/ai/analyses/reanalyze-all", { method: "POST", token });
  },
};

// ============ AI COMPOSE ============
const aiApi = {
  // payload: { prompt, language?, tone?, length? } → { subject, bodyText, bodyHtml }
  compose(token, payload) {
    return __request("/ai/compose", { method: "POST", token, body: payload });
  },
};

// ============ DRAFTS ============
const draftsApi = {
  list(token, accountId) {
    return __request(`/mailbox/accounts/${accountId}/drafts`, { method: "GET", token });
  },
  create(token, accountId, payload) {
    return __request(`/mailbox/accounts/${accountId}/drafts`, { method: "POST", token, body: payload });
  },
  update(token, accountId, draftId, payload) {
    return __request(`/mailbox/accounts/${accountId}/drafts/${draftId}`, { method: "PATCH", token, body: payload });
  },
  remove(token, accountId, draftId) {
    return __request(`/mailbox/accounts/${accountId}/drafts/${draftId}`, { method: "DELETE", token });
  },
};

// ============ NOTIFICATIONS ============
const notificationsApi = {
  list(token, opts = {}) {
    const params = new URLSearchParams();
    if (opts.unreadOnly) params.set("unreadOnly", "true");
    if (opts.limit !== undefined) params.set("limit", String(opts.limit));
    const qs = params.toString();
    return __request(qs ? `/notifications?${qs}` : "/notifications", { method: "GET", token });
  },
  unreadCount(token) {
    return __request("/notifications/unread-count", { method: "GET", token });
  },
  markRead(token, id) {
    return __request(`/notifications/${id}/read`, { method: "POST", token });
  },
  markAllRead(token) {
    return __request("/notifications/read-all", { method: "POST", token });
  },
};

// ============ Public ============
window.mailmindApi = {
  auth: authApi, mailbox: mailboxApi, messages: messagesApi,
  proposals: proposalsApi, drafts: draftsApi, tasks: tasksApi,
  reminders: remindersApi, calendar: calendarApi, aiStats: aiStatsApi,
  ai: aiApi, notifications: notificationsApi,
  suggestions: suggestionsApi, analyses: analysesApi,
};
window.mailmindApiConfig = {
  get mode() { return "real"; },
  setMode() { /* real-only — no-op kept for backward compat */ },
  get baseUrl() { return __config.baseUrl; },
  setBaseUrl(url) { __config.baseUrl = url; __saveConfig(__config); window.dispatchEvent(new CustomEvent("mailmind:configChange")); },
};
window.mailmindAuthStore = {
  load: __loadAuth, save: __saveAuth, clear: () => __saveAuth(null),
};
window.ApiError = ApiError;
