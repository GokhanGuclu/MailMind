/* eslint-disable */
const { useState, useEffect, useMemo } = React;

// "Zengin" HTML mi? (tablo/stil/img/tam belge yapısı içeren e-postalar)
// Bunlar izole iframe'de + arka planlı render edilir. Sade <p>/<div> içeren
// basit e-postalar uygulama yazı tipiyle, arka plansız gösterilir.
function isRichHtml(html) {
  return /<(table|img|style|head|body|html)[\s>]|<!doctype/i.test(html || "");
}

// Bayt → insan okunabilir (KB/MB). Mail eki chip'inde gösterilir.
function formatBytes(n) {
  if (n == null || !Number.isFinite(n)) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

// HTML e-postaları izole iframe içinde render eder — e-posta CSS'i uygulama
// düzenini bozamaz, sabit genişlikli tablolar kendi kutusunda kalır/kayar.
function HtmlMailFrame({ html }) {
  const ref = React.useRef(null);
  const [height, setHeight] = useState(360);
  const resize = () => {
    try {
      const doc = ref.current?.contentDocument;
      if (doc?.body) setHeight(Math.max(160, doc.body.scrollHeight + 24));
    } catch (_) {}
  };
  return (
    <iframe
      ref={ref}
      className="mail-html-frame"
      title="mail-content"
      srcDoc={html}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      onLoad={resize}
      style={{ height }}
    />
  );
}

// ====================== DASHBOARD ======================
// Özelleştirilebilir pano: widget ekle/çıkar, sürükle-bırak sırala, boyutlandır.
// Kullanıcı bazlı localStorage'da kalıcı tutulur.

const DASH_STORAGE_PREFIX = "mailmind:dashboard:";
const DASH_WIDGET_KINDS = ["inbox", "unread", "starred", "agenda", "proposals", "tasks", "stats", "quickActions"];
const DASH_SIZES = [4, 6, 12];
const DASH_DEFAULT_LAYOUT = [
  { kind: "inbox", span: 6 },
  { kind: "agenda", span: 6 },
  { kind: "proposals", span: 4 },
  { kind: "tasks", span: 4 },
  { kind: "stats", span: 4 },
];

function __dashLoadLayout(userKey) {
  try {
    const raw = localStorage.getItem(DASH_STORAGE_PREFIX + userKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.every(w => DASH_WIDGET_KINDS.includes(w.kind))) {
        return parsed;
      }
    }
  } catch (_) {}
  return DASH_DEFAULT_LAYOUT.map(w => ({ ...w }));
}
function __dashSaveLayout(userKey, layout) {
  try { localStorage.setItem(DASH_STORAGE_PREFIX + userKey, JSON.stringify(layout)); } catch (_) {}
}

function DashboardPage() {
  const auth = window.useAuth();
  const copy = window.useCopy();
  const c = copy.dashboard;
  const { go } = window.useNav();
  const en = copy.lang === "en";
  const userKey = auth.user?.id || "anon";

  const inboxQ   = window.useAsync(() => window.mailmindApi.messages.listAll(auth.tokens?.accessToken, { folder: "INBOX", limit: 50 }), []);
  const starredQ = window.useAsync(() => window.mailmindApi.messages.listAllStarred(auth.tokens?.accessToken), []);
  const propsQ   = window.useAsync(() => window.mailmindApi.proposals.count(auth.tokens?.accessToken), []);
  const statsQ   = window.useAsync(() => window.mailmindApi.aiStats.summary(auth.tokens?.accessToken), []);
  const tasksQ   = window.useAsync(() => window.mailmindApi.tasks.list(auth.tokens?.accessToken), []);
  const calQ     = window.useAsync(() => window.mailmindApi.calendar.list(auth.tokens?.accessToken), []);

  const [layout, setLayout] = useState(() => __dashLoadLayout(userKey));
  const [editMode, setEditMode] = useState(false);
  const [dragIdx, setDragIdx] = useState(null);
  const [overIdx, setOverIdx] = useState(null);

  useEffect(() => { setLayout(__dashLoadLayout(userKey)); }, [userKey]);
  useEffect(() => { __dashSaveLayout(userKey, layout); }, [userKey, layout]);

  const inboxItems = inboxQ.data?.items || [];
  const unread = inboxItems.filter(m => !m.isRead).length;
  const propsCount = propsQ.data?.total ?? 0;
  const todaysEvents = (calQ.data || []).filter(e => {
    const d = new Date(e.startAt);
    return d.toDateString() === new Date().toDateString();
  });
  const welcomeSub = c.welcomeSub.replace("%{u}", unread).replace("%{p}", propsCount);

  const activeKinds = new Set(layout.map(w => w.kind));
  const toggleKind = (kind) => {
    setLayout(prev => prev.some(w => w.kind === kind)
      ? prev.filter(w => w.kind !== kind)
      : [...prev, { kind, span: 4 }]);
  };
  const cycleSize = (idx) => {
    setLayout(prev => prev.map((w, i) => {
      if (i !== idx) return w;
      const next = DASH_SIZES[(DASH_SIZES.indexOf(w.span) + 1) % DASH_SIZES.length];
      return { ...w, span: next };
    }));
  };
  const removeAt = (idx) => setLayout(prev => prev.filter((_, i) => i !== idx));
  const resetLayout = () => setLayout(DASH_DEFAULT_LAYOUT.map(w => ({ ...w })));

  const onDragStart = (idx) => setDragIdx(idx);
  const onDragOver = (e, idx) => { e.preventDefault(); if (idx !== overIdx) setOverIdx(idx); };
  const onDrop = (idx) => {
    if (dragIdx === null || dragIdx === idx) { setDragIdx(null); setOverIdx(null); return; }
    setLayout(prev => {
      const next = [...prev];
      const [moved] = next.splice(dragIdx, 1);
      next.splice(idx, 0, moved);
      return next;
    });
    setDragIdx(null); setOverIdx(null);
  };

  // ---- widget body renderers ----
  const widgetMeta = {
    inbox:        { icon: <Icon.Inbox2 size={14}/>,  title: c.widgets.inbox },
    unread:       { icon: <Icon.Mail size={14}/>,    title: c.widgets.unread },
    starred:      { icon: <Icon.StarFill size={14} style={{color:"var(--warning)"}}/>, title: c.widgets.starred },
    agenda:       { icon: <Icon.Calendar size={14}/>, title: c.widgets.agenda },
    proposals:    { icon: <Icon.Sparkles size={14} style={{color:"var(--accent)"}}/>, title: c.widgets.proposals },
    tasks:        { icon: <Icon.ListTodo size={14}/>, title: c.widgets.tasks },
    stats:        { icon: <Icon.ChartLine size={14}/>, title: c.widgets.stats },
    quickActions: { icon: <Icon.Wand size={14}/>,    title: c.widgets.quickActions },
  };

  const msgRows = (items, loading) => (
    <div className="widget-body">
      {loading && Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 28 }}/>)}
      {!loading && items.length === 0 && (
        <div className="empty-state" style={{ padding: "24px 0" }}><span className="sub">{en ? "Nothing here." : "Burada bir şey yok."}</span></div>
      )}
      {items.slice(0, 6).map(m => (
        <div key={m.id} className={"widget-row " + (m.isRead ? "" : "unread")}
             onClick={() => go({ name: "mail", sub: "inbox", params: { messageId: m.id } })}>
          <span className="from">{window.__cleanFrom(m.from)}</span>
          <span className="subj">{m.subject}</span>
          <span className="time">{window.__fmtListDate(m.date)}</span>
        </div>
      ))}
    </div>
  );

  const renderBody = (kind) => {
    switch (kind) {
      case "inbox":   return msgRows(inboxItems, inboxQ.loading);
      case "unread":  return msgRows(inboxItems.filter(m => !m.isRead), inboxQ.loading);
      case "starred": return msgRows(starredQ.data?.items || [], starredQ.loading);
      case "agenda":
        return (
          <div className="widget-body">
            {calQ.loading && Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 28 }}/>)}
            {todaysEvents.length === 0 && !calQ.loading && (
              <div className="empty-state" style={{ padding: "24px 0" }}><span className="sub">{copy.calendar.noEvents}</span></div>
            )}
            {todaysEvents.slice(0, 5).map(e => (
              <div key={e.id} className="rail-event">
                <span className="rail-event-time">{window.__fmtTime(e.startAt)}</span>
                <div className="rail-event-bar" style={{ background: e.status === "PROPOSED" ? "var(--accent)" : "var(--navy)" }}></div>
                <div className="rail-event-body">
                  <div className="rail-event-title">{e.title}</div>
                  <div className="rail-event-meta">{e.location || (e.attendees || copy.calendar.confirmed)}</div>
                </div>
              </div>
            ))}
          </div>
        );
      case "proposals":
        return (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            <div><div className="stat-big" style={{ fontSize: 22 }}>{propsQ.data?.tasks ?? 0}</div><div className="side-stat-lbl">{copy.nav.tasks}</div></div>
            <div><div className="stat-big" style={{ fontSize: 22 }}>{propsQ.data?.calendarEvents ?? 0}</div><div className="side-stat-lbl">{copy.nav.calendar}</div></div>
            <div><div className="stat-big" style={{ fontSize: 22 }}>{propsQ.data?.reminders ?? 0}</div><div className="side-stat-lbl">{copy.nav.reminders}</div></div>
          </div>
        );
      case "tasks":
        return (
          <div className="widget-body">
            {(tasksQ.data || []).filter(t => t.status === "PENDING" || t.status === "IN_PROGRESS").slice(0, 5).map(t => (
              <div key={t.id} className="widget-row" onClick={() => go({ name: "mail", sub: "tasks" })}>
                <span className={"prio-dot " + t.priority}></span>
                <span className="subj">{t.title}</span>
                <span className="time">{t.dueAt ? window.__fmtListDate(t.dueAt) : ""}</span>
              </div>
            ))}
          </div>
        );
      case "stats":
        return (
          <div>
            <div className="stat-big">{statsQ.data?.totalAnalyses ?? "—"}</div>
            <div className="side-stat-lbl" style={{ marginBottom: 8 }}>{copy.stats.analyzes} · {copy.stats.window}</div>
            <div className="spark" style={{ height: 32 }}>
              {(statsQ.data?.daily || []).slice(-10).map((d, i) => (
                <div key={i} className={"spark-bar " + (d.total > 24 ? "hi" : "")}
                     style={{ height: Math.max(6, d.total * 2) + "px" }} title={`${d.date}: ${d.total}`}/>
              ))}
            </div>
          </div>
        );
      case "quickActions":
        return (
          <div className="widget-body" style={{ gap: 8 }}>
            <button className="quick-action" onClick={() => go({ name: "mail", sub: "compose" })}>
              <Icon.FilePen size={16} className="ic"/> {copy.nav.newMail}
            </button>
            <button className="quick-action" onClick={() => go({ name: "mail", sub: "inbox" })}>
              <Icon.Search size={16} className="ic"/> {copy.nav.inbox}
            </button>
            <button className="quick-action" onClick={() => go({ name: "mail", sub: "proposals" })}>
              <Icon.Sparkles size={16} className="ic"/> {copy.nav.proposals}
            </button>
          </div>
        );
      default: return null;
    }
  };

  return (
    <div className="dash-page" data-screen-label="Dashboard">
      <div className="dash-toolbar">
        <div>
          <h1 className="dash-welcome">{c.welcome}</h1>
          <p className="dash-welcome-sub" style={{ margin: 0 }}>{editMode ? c.hint : welcomeSub}</p>
        </div>
        <div className="dash-toolbar-actions">
          {editMode && (
            <button className="btn btn-ghost" onClick={resetLayout}>
              <Icon.RefreshCw size={14}/> {en ? "Reset" : "Sıfırla"}
            </button>
          )}
          <button className={"btn " + (editMode ? "btn-primary" : "btn-outline")} onClick={() => setEditMode(v => !v)}>
            {editMode ? <><Icon.Check size={14}/> {en ? "Done" : "Bitti"}</>
                      : <><Icon.LayoutGrid size={14}/> {en ? "Customize" : "Özelleştir"}</>}
          </button>
        </div>
      </div>

      {editMode && (
        <div className="widget-picker">
          {DASH_WIDGET_KINDS.map(kind => (
            <button key={kind}
                    className={"picker-chip " + (activeKinds.has(kind) ? "on" : "")}
                    onClick={() => toggleKind(kind)}>
              {activeKinds.has(kind) ? <Icon.Check size={12}/> : <Icon.Plus size={12}/>}
              {widgetMeta[kind].title}
            </button>
          ))}
        </div>
      )}

      <div className={"dash-grid " + (editMode ? "dash-grid--edit" : "")}>
        {layout.map((w, idx) => (
          <div key={w.kind}
               className={"widget " + (editMode ? "widget--editing " : "") + (overIdx === idx && dragIdx !== null ? "widget--drop" : "")}
               style={{ gridColumn: `span ${w.span}` }}
               draggable={editMode}
               onDragStart={() => onDragStart(idx)}
               onDragOver={(e) => onDragOver(e, idx)}
               onDrop={() => onDrop(idx)}
               onDragEnd={() => { setDragIdx(null); setOverIdx(null); }}>
            <div className="widget-head">
              {editMode && <span className="widget-grip" title={en ? "Drag" : "Sürükle"}><span></span><span></span><span></span></span>}
              <h3>{widgetMeta[w.kind].icon} {widgetMeta[w.kind].title}</h3>
              {editMode ? (
                <>
                  <button className="widget-tool" title={en ? "Resize" : "Boyutlandır"} onClick={() => cycleSize(idx)}>
                    {w.span === 12 ? "L" : w.span === 6 ? "M" : "S"}
                  </button>
                  <button className="widget-tool widget-tool--danger" title={en ? "Remove" : "Kaldır"} onClick={() => removeAt(idx)}>
                    <Icon.Trash size={13}/>
                  </button>
                </>
              ) : (
                <button className="btn btn-ghost" style={{ padding: "2px 8px", height: 26, fontSize: 11 }}
                        onClick={() => go({ name: "mail", sub: w.kind === "agenda" ? "calendar" : w.kind === "quickActions" ? "inbox" : w.kind })}>
                  <Icon.ChevronRight size={11}/>
                </button>
              )}
            </div>
            {renderBody(w.kind)}
          </div>
        ))}
        {layout.length === 0 && (
          <div className="dash-empty">{en ? "No widgets. Tap Customize to add some." : "Widget yok. Eklemek için Özelleştir'e dokun."}</div>
        )}
      </div>
    </div>
  );
}

// ML sınıflandırıcısının (mailmind-model) ürettiği 10 kategori (BERTurk fine-tune).
// Önceki TF-IDF modeli 6 sınıfa indirgiyordu; BERTurk 10 sınıfı ayırt edebildiği
// için Pazarlama / Sosyal Medya / Abonelik-Fatura / Eğitim / Sağlık ayrı tutuldu.
// Geriye dönük: eski DB satırlarındaki "Güvenlik" ve "Bildirim" anahtarları
// çalışsın diye burada kalır.
const CATEGORY_META = {
  // Yeni 10-sınıflı BERTurk şeması
  "İş/Acil":         { key: "work",      tr: "İş / Acil",       en: "Work / Urgent" },
  "Kişisel":         { key: "personal",  tr: "Kişisel",         en: "Personal" },
  "Güvenlik/Uyarı":  { key: "security",  tr: "Güvenlik / Uyarı", en: "Security" },
  "Spam":            { key: "spam",      tr: "Spam",            en: "Spam" },
  "Pazarlama":       { key: "marketing", tr: "Pazarlama",       en: "Marketing" },
  "Sosyal Medya":    { key: "social",    tr: "Sosyal Medya",    en: "Social" },
  "Abonelik/Fatura": { key: "billing",   tr: "Abonelik / Fatura", en: "Subscription / Bill" },
  "Eğitim/Öğretim":  { key: "education", tr: "Eğitim",          en: "Education" },
  "Sağlık":          { key: "health",    tr: "Sağlık",          en: "Health" },
  "Diğer":           { key: "other",     tr: "Diğer",           en: "Other" },
  // Legacy — eski 6-sınıflı TF-IDF modelinden kalan veriler.
  // `legacy: true` → dropdown'da seçenek olarak gösterme, sadece label render et.
  "Güvenlik":        { key: "security",  tr: "Güvenlik",        en: "Security",        legacy: true },
  "Bildirim":        { key: "notice",    tr: "Bildirim",        en: "Notification",    legacy: true },
};
function categoryInfo(cat) {
  if (!cat) return null;
  return CATEGORY_META[cat] || { key: "other", tr: cat, en: cat };
}

// "Apple <noreply@email.apple.com>" → "noreply@email.apple.com"
function extractEmail(str) {
  if (!str) return "";
  const m = String(str).match(/<([^>]+)>/);
  return (m ? m[1] : String(str)).trim();
}
function extractName(str) {
  if (!str) return "";
  const m = String(str).match(/^\s*"?([^"<]+?)"?\s*<.+>\s*$/);
  return m ? m[1].trim() : "";
}
// Virgülle ayrılmış adresleri parse et, exclude listesinde olmayanları unique döndür.
function uniqueAddrs(raw, excludeLower) {
  if (!raw) return [];
  const ex = new Set((excludeLower || []).filter(Boolean).map(s => s.toLowerCase()));
  const parts = String(raw).split(/[,;]+/).map(s => extractEmail(s.trim())).filter(Boolean);
  const seen = new Set();
  const out = [];
  for (const a of parts) {
    const lower = a.toLowerCase();
    if (ex.has(lower) || seen.has(lower)) continue;
    seen.add(lower);
    out.push(a);
  }
  return out;
}

// ====================== Shared Folder/Inbox ======================
function MessageList({ messages, selectedId, onSelect, onStar, density }) {
  const copy = window.useCopy();
  return (
    <div className="list-scroll">
      {messages.map(m => {
        const ci = categoryInfo(m.category);
        return (
        <div key={m.id}
             className={"row" + (m.isRead ? "" : " unread") + (selectedId === m.id ? " selected" : "")}
             onClick={() => onSelect(m.id)}
             data-comment-anchor={`row-${m.id}`}>
          <input type="checkbox" className="row-check" onClick={(e) => e.stopPropagation()}/>
          <button className={"row-star " + (m.isStarred ? "on" : "")}
                  onClick={(e) => { e.stopPropagation(); onStar(m); }} title="Star">
            {m.isStarred ? <Icon.StarFill size={14}/> : <Icon.Star size={14}/>}
          </button>
          <div className="row-avatar">
            <span className="row-avatar a0" style={{width: 28, height: 28, borderRadius: 999, display: "grid", placeItems: "center"}}>
              {window.__initials(m.from || m.to)}
            </span>
          </div>
          <div className="row-main">
            <div className="row-head">
              <span className="row-from">{window.__cleanFrom(m.from) || m.to}</span>
              {(m._count?.attachments > 0) && (
                <span className="row-attach" title={`${m._count.attachments} attachment(s)`}>
                  <Icon.Paperclip size={12}/>
                </span>
              )}
              <span className="row-time">{window.__fmtListDate(m.date)}</span>
            </div>
            <div className="row-subject">{m.subject || "(no subject)"}</div>
            <div className="row-preview">{m.snippet}</div>
            {ci && (
              <div className="row-tags">
                <span className={"cat-badge cat-" + ci.key}>
                  {copy.lang === "en" ? ci.en : ci.tr}
                </span>
              </div>
            )}
          </div>
        </div>
        );
      })}
    </div>
  );
}

// ====================== INBOX ======================
function InboxView({ folder = "INBOX" }) {
  const auth = window.useAuth();
  const copy = window.useCopy();
  const { route, go } = window.useNav();
  const en = copy.lang === "en";
  const q = route.params?.q || "";
  const [selectedId, setSelectedId] = useState(route.params?.messageId || null);
  const [filter, setFilter] = useState("all");
  const [catFilter, setCatFilter] = useState(null);
  const [showCatFilter, setShowCatFilter] = useState(false);
  const { data, reload } = window.useAsync(() =>
    window.mailmindApi.messages.listAll(auth.tokens?.accessToken, { folder, limit: 100, q: q || undefined }), [folder, q]);

  const all = data?.items || [];
  const messages = useMemo(() => all.filter(m => {
    if (catFilter && m.category !== catFilter) return false;
    if (filter === "unread") return !m.isRead;
    if (filter === "flagged") return m.isStarred;
    return true;
  }), [all, filter, catFilter]);
  useEffect(() => {
    if (!selectedId && messages.length > 0) setSelectedId(messages[0].id);
  }, [messages]);
  const selected = all.find(m => m.id === selectedId);

  const counts = useMemo(() => ({
    all: all.length,
    unread: all.filter(m => !m.isRead).length,
    flagged: all.filter(m => m.isStarred).length,
  }), [all]);

  // Gelen kutusunda fiilen bulunan kategoriler — ML modelinin etiketleri
  const categories = useMemo(() => {
    const map = {};
    all.forEach(m => { if (m.category) map[m.category] = (map[m.category] || 0) + 1; });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [all]);

  const handleStar = async (m) => {
    await window.mailmindApi.messages.toggleStar(auth.tokens?.accessToken, m.mailboxAccountId, m.id);
    reload();
  };
  const handleSelect = async (id) => {
    setSelectedId(id);
    const m = all.find(x => x.id === id);
    if (m && !m.isRead) {
      await window.mailmindApi.messages.markAsRead(auth.tokens?.accessToken, m.mailboxAccountId, id);
      reload();
    }
  };

  return (
    <div className="inbox" data-screen-label={`Mail / ${folder}`}>
      <div className="inbox-list">
        <div className="list-toolbar">
          <h2>
            {q ? (en ? "Search" : "Arama") : copy.nav.inbox}
            <span className="sub">{q ? `${counts.all} ${en ? "results" : "sonuç"}` : `${counts.unread} / ${counts.all}`}</span>
          </h2>
          <button className="icon-btn" title={copy.common.refresh}
                  onClick={async () => {
                    // Önce IMAP'ten yeni mailleri force-sync (cooldown bypass),
                    // sonra 2 sn'de local listeyi yenile (worker tipik bitirme süresi).
                    try { await window.mailmindApi.mailbox.syncAll(auth.tokens?.accessToken); } catch (_) {}
                    setTimeout(reload, 2000);
                  }}><Icon.RefreshCw size={15}/></button>
          <button className={"icon-btn " + (showCatFilter ? "active" : "")}
                  title={en ? "Filter by category" : "Kategoriye göre filtrele"}
                  onClick={() => setShowCatFilter(v => !v)}><Icon.Filter size={15}/></button>
        </div>
        {q && (
          <div className="search-result-bar">
            <Icon.Search size={12}/>
            <span><strong>{q}</strong> {en ? "in mail" : "için sonuçlar"}</span>
            <button className="icon-btn" title={copy.common.cancel}
                    onClick={() => go({ name: "mail", sub: "inbox", params: {} })}>
              <Icon.X size={13}/>
            </button>
          </div>
        )}
        <div className="filter-tabs">
          {["all", "unread", "flagged"].map(k => (
            <button key={k} className={"filter-tab " + (filter === k ? "active" : "")} onClick={() => setFilter(k)}>
              {copy.filters[k]}
              <span className="ct">{counts[k]}</span>
            </button>
          ))}
        </div>
        {showCatFilter && categories.length > 0 && (
          <div className="cat-filter-row">
            <button className={"cat-chip " + (catFilter === null ? "active" : "")}
                    onClick={() => setCatFilter(null)}>
              {en ? "All categories" : "Tüm kategoriler"}
            </button>
            {categories.map(([cat, count]) => {
              const ci = categoryInfo(cat);
              return (
                <button key={cat}
                        className={"cat-chip cat-" + ci.key + (catFilter === cat ? " active" : "")}
                        onClick={() => setCatFilter(catFilter === cat ? null : cat)}>
                  <span className={"cat-dot cat-" + ci.key}></span>
                  {en ? ci.en : ci.tr}
                  <span className="ct">{count}</span>
                </button>
              );
            })}
          </div>
        )}
        <MessageList messages={messages} selectedId={selectedId} onSelect={handleSelect} onStar={handleStar}/>
      </div>

      <ReaderPane message={selected} onUpdate={reload}
                  onPickThreadItem={(id) => setSelectedId(id)}
                  onCompose={(prefill) => go({ name: "mail", sub: "compose", params: { prefill } })}/>
      <ContextRail message={selected}/>
    </div>
  );
}

// ====================== THREAD STRIP ======================
// Reader'ın üstünde konuşmadaki diğer mesajların özetini gösterir.
// Tıklanınca parent setSelectedId çağırır; mesaj o anki folder listesinde
// yoksa reader pane boş kalır (eskalasyon: ileride otomatik folder switch).
function ThreadStrip({ items, onPick, en }) {
  const [open, setOpen] = useState(false);
  if (!items || items.length === 0) return null;
  const previous = items.filter(i => true); // mevcut anchor parent tarafında çıkarıldı
  const label = en ? `Conversation (${previous.length + 1} messages)` : `Konuşma (${previous.length + 1} mesaj)`;
  return (
    <div className="thread-strip">
      <button type="button" className="thread-strip-toggle" onClick={() => setOpen(o => !o)}>
        <Icon.Mail size={12}/>
        <span>{label}</span>
        <Icon.ChevronDown size={12} style={{ transform: open ? "rotate(180deg)" : undefined, transition: "transform .15s" }}/>
      </button>
      {open && (
        <div className="thread-strip-list">
          {previous.map(it => (
            <button key={it.id} type="button" className={"thread-strip-item " + (it.isRead ? "" : "unread")}
                    onClick={() => onPick?.(it)}>
              <span className="ts-from">{window.__cleanFrom(it.from) || (en ? "(unknown)" : "(bilinmiyor)")}</span>
              <span className="ts-snip">{it.snippet || it.subject}</span>
              <span className="ts-date">{new Date(it.date).toLocaleDateString()}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ====================== READER ======================
function ReaderPane({ message, onCompose, onUpdate, onPickThreadItem }) {
  const copy = window.useCopy();
  const auth = window.useAuth();
  const toast = window.useToast().toast;
  const en = copy.lang === "en";

  // Liste endpoint'i sadece özet alanları döner; tam gövdeyi tekil çağrıyla çek.
  const { data: full, reload } = window.useAsync(
    () => message
      ? window.mailmindApi.messages.getOneById(auth.tokens?.accessToken, message.id)
      : Promise.resolve(null),
    [message?.id],
  );

  // Konuşma şeridi — bu mesajın bağlı olduğu thread'in diğer mesajları.
  // Tek başına mailde threadId null gelir ya da items uzunluğu 1 olur;
  // o zaman şerit hiç render edilmez.
  const { data: threadData } = window.useAsync(
    () => message
      ? window.mailmindApi.messages.getThread(auth.tokens?.accessToken, message.mailboxAccountId, message.id).catch(() => null)
      : Promise.resolve(null),
    [message?.id],
  );
  const threadItems = (threadData?.items || []).filter(t => t.id !== message?.id);
  const [summarizing, setSummarizing] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [spamConfirm, setSpamConfirm] = useState(false);

  // Kategori menüsü açıkken dışarı tıklamada kapat
  useEffect(() => {
    if (!catOpen) return;
    const onDoc = () => setCatOpen(false);
    const t = setTimeout(() => document.addEventListener("click", onDoc), 0);
    return () => { clearTimeout(t); document.removeEventListener("click", onDoc); };
  }, [catOpen]);

  if (!message) return <div className="inbox-reader"><div className="reader-empty">{copy.inbox.reader.empty}</div></div>;

  const msg = full || message;
  const ci = categoryInfo(msg.category);

  const move = async (folder) => {
    await window.mailmindApi.messages.move(auth.tokens?.accessToken, message.mailboxAccountId, message.id, folder);
    toast(folder === "TRASH" ? (copy.lang === "tr" ? "Çöpe taşındı" : "Moved to trash") : "OK");
  };

  // Kalıcı silme — backend yalnızca TRASH'teki mesajları kabul ediyor.
  // UI'da da bu folder kısıtını ve confirm onayını burada uyguluyoruz.
  const hardDelete = async () => {
    const m = full || message;
    if (m.folder !== "TRASH") {
      toast(en ? "Move to Trash first." : "Önce Çöp Kutusu'na taşıyın.", { kind: "error" });
      return;
    }
    const ok = window.confirm(en
      ? "This will permanently delete the message from the server. Continue?"
      : "Bu mesaj sunucudan kalıcı olarak silinecek. Devam edilsin mi?");
    if (!ok) return;
    try {
      await window.mailmindApi.messages.remove(auth.tokens?.accessToken, message.mailboxAccountId, message.id);
      toast(en ? "Permanently deleted" : "Kalıcı silindi");
      onUpdate?.();
    } catch (e) {
      toast(e?.message || (en ? "Delete failed" : "Silinemedi"), { kind: "error" });
    }
  };

  // Okundu/okunmadı toggle — kullanıcı bir maili yanlışlıkla açıp tekrar
  // "okunmamış" işaretine almak istediğinde temel UX gereksinimi.
  const toggleRead = async () => {
    const m = full || message;
    try {
      if (m.isRead) {
        await window.mailmindApi.messages.markAsUnread(auth.tokens?.accessToken, message.mailboxAccountId, message.id);
        toast(en ? "Marked as unread" : "Okunmamış olarak işaretlendi");
      } else {
        await window.mailmindApi.messages.markAsRead(auth.tokens?.accessToken, message.mailboxAccountId, message.id);
        toast(en ? "Marked as read" : "Okundu olarak işaretlendi");
      }
      reload();
      onUpdate?.();
    } catch (e) {
      toast(e?.message || (en ? "Update failed" : "Güncellenemedi"), { kind: "error" });
    }
  };

  // Reply / ReplyAll / Forward yardımcısı — Compose'a prefill üretir.
  const buildReply = (mode) => {
    const m = full || message;
    const fromAddr = extractEmail(m.from);
    const myEmail = auth.user?.email?.toLowerCase();
    const dateStr = m.date ? new Date(m.date).toLocaleString(copy.lang === "tr" ? "tr-TR" : "en-US") : "";
    const senderLabel = extractName(m.from) || fromAddr;
    const original = (m.bodyText || m.snippet || "").trim();
    const trimmed = original.length > 2000 ? original.slice(0, 2000) + "\n[...]" : original;
    const quoted = trimmed.split("\n").map(l => "> " + l).join("\n");

    const prefixed = (prefix, subj) => {
      const s = (subj || "").trim();
      if (!s) return prefix;
      return new RegExp("^" + prefix + "\\s", "i").test(s) ? s : `${prefix} ${s}`;
    };

    if (mode === "forward") {
      return {
        to: "",
        subject: prefixed("Fwd:", m.subject),
        body: `\n\n---------- ${copy.lang === "tr" ? "İletilen ileti" : "Forwarded message"} ----------\n${copy.lang === "tr" ? "Kimden" : "From"}: ${senderLabel} <${fromAddr}>\n${copy.lang === "tr" ? "Tarih" : "Date"}: ${dateStr}\n${copy.lang === "tr" ? "Konu" : "Subject"}: ${m.subject || ""}\n\n${trimmed}`,
        accountId: m.mailboxAccountId,
      };
    }

    // reply + replyAll için ortak gövde
    const body = `\n\n${dateStr} ${copy.lang === "tr" ? "tarihinde" : "—"} ${senderLabel} ${copy.lang === "tr" ? "yazdı" : "wrote"}:\n${quoted}`;

    if (mode === "replyAll") {
      // To = orijinal gönderici; Cc = orijinal to + cc içinden kendi adresimiz hariç
      const allOthers = uniqueAddrs([m.to, m.cc].filter(Boolean).join(","), [myEmail, fromAddr.toLowerCase()]);
      return {
        to: fromAddr,
        cc: allOthers.join(", "),
        subject: prefixed("Re:", m.subject),
        body,
        accountId: m.mailboxAccountId,
      };
    }

    return {
      to: fromAddr,
      subject: prefixed("Re:", m.subject),
      body,
      accountId: m.mailboxAccountId,
    };
  };

  const applyCategoryChange = async (cat) => {
    try {
      await window.mailmindApi.messages.updateCategory(auth.tokens?.accessToken, message.mailboxAccountId, message.id, cat);
      reload();
      onUpdate?.();
      toast(cat === "Spam"
        ? (en ? "Moved to Spam" : "Spam'e taşındı")
        : (en ? "Category updated" : "Kategori güncellendi"));
    } catch (e) {
      toast(e?.message || (en ? "Update failed" : "Güncellenemedi"), { kind: "error" });
    }
  };

  const changeCategory = (cat) => {
    setCatOpen(false);
    if (cat === msg.category) return;
    if (cat === "Spam") { setSpamConfirm(true); return; }
    applyCategoryChange(cat);
  };

  const doSummarize = async () => {
    setSummarizing(true);
    try {
      await window.mailmindApi.messages.summarize(auth.tokens?.accessToken, message.mailboxAccountId, message.id);
      reload();
      toast(copy.lang === "tr" ? "Mail özetlendi" : "Mail summarized");
    } catch (e) {
      toast(e?.message || (copy.lang === "tr" ? "Özetleme başarısız" : "Summarize failed"), { kind: "error" });
    } finally {
      setSummarizing(false);
    }
  };

  return (
    <div className="inbox-reader" data-screen-label="Reader">
      <div className="reader-toolbar">
        <button className="btn btn-icon" title={copy.common.back}><Icon.ChevronLeft size={16}/></button>
        <div className="sep"/>
        <button className="btn btn-icon" title="Archive" onClick={() => move("ARCHIVE")}><Icon.Archive size={16}/></button>
        <button className="btn btn-icon" title="Spam" onClick={() => move("SPAM")}><Icon.Ban size={16}/></button>
        {(full || message).folder === "TRASH" ? (
          <button className="btn btn-icon"
                  title={en ? "Delete forever" : "Kalıcı sil"}
                  onClick={hardDelete}
                  style={{color: "var(--danger)"}}>
            <Icon.Trash size={16}/>
          </button>
        ) : (
          <button className="btn btn-icon" title={copy.common.delete} onClick={() => move("TRASH")}>
            <Icon.Trash size={16}/>
          </button>
        )}
        <div className="sep"/>
        <button className="btn btn-icon"
                title={(full || message).isRead
                  ? (en ? "Mark as unread" : "Okunmadı olarak işaretle")
                  : (en ? "Mark as read" : "Okundu olarak işaretle")}
                onClick={toggleRead}>
          <Icon.Mail size={16} style={(full || message).isRead ? undefined : {color: "var(--accent)"}}/>
        </button>
        <button className="btn btn-icon" title="Star"
                onClick={() => window.mailmindApi.messages.toggleStar(auth.tokens?.accessToken, message.mailboxAccountId, message.id)}>
          {message.isStarred ? <Icon.StarFill size={16} style={{color: "var(--warning)"}}/> : <Icon.Star size={16}/>}
        </button>
        <div className="spacer"/>
        <button className="btn btn-icon" title="More"><Icon.More size={16}/></button>
      </div>

      <div className="reader-scroll">
        <h1 className="reader-subject">{message.subject}</h1>

        {threadItems.length > 0 && (
          <ThreadStrip
            items={threadItems}
            onPick={(item) => onPickThreadItem?.(item.id)}
            en={en}
          />
        )}

        <div className="reader-meta">
          <span className="avatar" style={{width: 36, height: 36, fontSize: 13, background: "linear-gradient(135deg, var(--navy-2), var(--accent))"}}>
            {message._avatar || window.__initials(message.from)}
          </span>
          <div className="reader-meta-text">
            <span className="reader-from">{window.__cleanFrom(message.from)}
              <span style={{color:"var(--fg-subtle)", fontWeight: 400, fontSize: 12, marginLeft: 6}}>
                {(message.from || "").match(/<[^@]+@[^>]+>/)?.[0]}
              </span>
            </span>
            <span className="reader-to">{copy.lang === "en" ? "To: me" : "Kime: ben"}
              <span style={{color: "var(--fg-subtle)", marginLeft: 4}}>({message.to})</span>
            </span>
            {msg.cc && (
              <span className="reader-to" style={{color: "var(--fg-muted)"}}>
                {en ? "Cc:" : "Cc:"} <span style={{color: "var(--fg-subtle)", marginLeft: 4}}>{msg.cc}</span>
              </span>
            )}
            {msg.bcc && msg.folder === "SENT" && (
              <span className="reader-to" style={{color: "var(--fg-muted)"}}>
                {en ? "Bcc:" : "Bcc:"} <span style={{color: "var(--fg-subtle)", marginLeft: 4}}>{msg.bcc}</span>
              </span>
            )}
          </div>
          <span className="reader-date">{new Date(message.date).toLocaleString()}</span>
        </div>

        <div className="reader-category">
          <span className="lbl">{en ? "Category" : "Kategori"}</span>
          <span className="reader-category-pick">
            <button type="button"
                    className={"cat-badge cat-" + (ci?.key || "other") + " cat-badge--btn"}
                    onClick={() => setCatOpen(o => !o)}>
              {ci ? (en ? ci.en : ci.tr) : (en ? "Uncategorized" : "Kategorisiz")}
              <Icon.ChevronDown size={10}/>
            </button>
            {ci && msg.categoryConfidence != null && (
              <span className="cat-confidence" title={en ? "Model confidence" : "Model güveni"}>
                {msg.categoryConfidence >= 0.999
                  ? (en ? "Manual" : "Manuel")
                  : `%${Math.round(msg.categoryConfidence * 100)} ${en ? "confident" : "güven"}`}
              </span>
            )}
            {catOpen && (
              <div className="cat-menu">
                {Object.entries(CATEGORY_META).filter(([, m]) => !m.legacy).map(([cat, meta]) => (
                  <button key={cat} type="button"
                          className={"cat-menu-item " + (msg.category === cat ? "active" : "")}
                          onClick={() => changeCategory(cat)}>
                    <span className={"cat-dot cat-" + meta.key}></span>
                    <span style={{flex: 1, textAlign: "left"}}>{en ? meta.en : meta.tr}</span>
                    {msg.category === cat && <Icon.Check size={12}/>}
                  </button>
                ))}
              </div>
            )}
          </span>
        </div>

        {msg.aiSummary ? (
          <div className="ai-summary-card">
            <div className="ai-summary-head">
              <Icon.Sparkles size={14} style={{color: "var(--accent)"}}/>
              <span className="lbl">{copy.inbox.aiSummary}</span>
              <span className="meta">{copy.inbox.aiSummaryMeta}</span>
              <button
                className="btn btn-ghost"
                title={copy.lang === "tr" ? "AI'yı yeniden çalıştır" : "Re-run AI analysis"}
                style={{ marginLeft: "auto", padding: "2px 8px", fontSize: 11, height: 22 }}
                disabled={summarizing}
                onClick={async () => {
                  try {
                    await window.mailmindApi.analyses.reanalyzeByMessage(auth.tokens?.accessToken, message.id);
                    toast(copy.lang === "tr" ? "Yeniden analiz başlatıldı" : "Reanalysis started");
                    setTimeout(reload, 800);
                  } catch (err) { toast(err.message, { kind: "error" }); }
                }}
              >
                <Icon.RefreshCw size={11}/> {copy.lang === "tr" ? "Yenile" : "Reanalyze"}
              </button>
            </div>
            <div className="ai-summary-body">{msg.aiSummary}</div>
            {(msg._bullets || []).length > 0 && (
              <ul className="ai-bullets">
                {msg._bullets.map((b, i) => <li key={i}>{b}</li>)}
              </ul>
            )}
          </div>
        ) : (
          <button className="ai-summarize-btn" onClick={doSummarize} disabled={summarizing}>
            <Icon.Sparkles size={14}/>
            {summarizing
              ? (copy.lang === "tr" ? "Özetleniyor…" : "Summarizing…")
              : (copy.lang === "tr" ? "Bu maili AI ile özetle" : "Summarize this mail with AI")}
          </button>
        )}

        <div className="reader-body">
          {msg.bodyHtml
            ? (isRichHtml(msg.bodyHtml)
                ? <HtmlMailFrame html={msg.bodyHtml}/>
                : <div className="mail-simple-html" dangerouslySetInnerHTML={{ __html: msg.bodyHtml }}/>)
            : (msg.bodyText || "").split("\n\n").map((p, i) => <p key={i}>{p}</p>)}
        </div>

        {(msg.attachments || []).length > 0 && (
          <>
            <div style={{fontSize: 11, fontWeight: 600, color: "var(--fg-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginTop: 24, marginBottom: 10, display: "flex", alignItems: "center", gap: 8}}>
              <Icon.Paperclip size={12}/> {copy.inbox.attachmentsLbl} ({msg.attachments.length})
            </div>
            <div className="attachments">
              {msg.attachments.map((a) => {
                const ext = (a.filename || "").split(".").pop()?.toLowerCase() || "";
                return (
                  <button
                    key={a.id}
                    type="button"
                    className="attach-chip"
                    title={en ? "Download" : "İndir"}
                    onClick={async () => {
                      try {
                        await window.mailmindApi.messages.downloadAttachment(
                          auth.tokens?.accessToken,
                          message.mailboxAccountId,
                          message.id,
                          a.id,
                          a.filename,
                        );
                      } catch (e) {
                        toast(e?.message || (en ? "Download failed" : "İndirilemedi"), { kind: "error" });
                      }
                    }}
                  >
                    <span className="ext">{ext}</span>
                    <span>{a.filename}</span>
                    <span className="size">{formatBytes(a.sizeBytes)}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {(message._smartReplies || []).length > 0 && (
          <div className="smart-replies">
            <div className="smart-replies-head">
              <Icon.Sparkles size={12}/>
              {copy.inbox.smartReplies}
            </div>
            <div className="smart-reply-grid">
              {message._smartReplies.map((r, i) => (
                <button key={i} className="smart-reply" onClick={() => onCompose({ to: message.from, subject: "Re: " + message.subject, body: r.text })}>
                  <span className="tone">{r.tone}</span>
                  <span className="preview">{r.text}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Yanıt/İlet aksiyonları — her mail için göster (smart replies olmasa da) */}
        <div style={{display: "flex", gap: 8, marginTop: 14}}>
          <button className="btn btn-primary" onClick={() => onCompose(buildReply('reply'))}>
            <Icon.Reply size={14}/> {copy.inbox.reply}
          </button>
          <button className="btn btn-outline" onClick={() => onCompose(buildReply('replyAll'))}>
            <Icon.ReplyAll size={14}/> {copy.inbox.replyAll}
          </button>
          <button className="btn btn-outline" onClick={() => onCompose(buildReply('forward'))}>
            <Icon.Forward size={14}/> {copy.inbox.forward}
          </button>
        </div>
      </div>

      {spamConfirm && (
        <div className="modal-backdrop"
             onClick={() => setSpamConfirm(false)}
             style={{position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)",
                     display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000}}>
          <div className="modal-panel"
               onClick={(e) => e.stopPropagation()}
               style={{background: "var(--bg-elev)", borderRadius: 12, width: 440, maxWidth: "92vw",
                       padding: 22, boxShadow: "0 16px 48px rgba(0,0,0,0.35)"}}>
            <div style={{display: "flex", alignItems: "center", gap: 10, marginBottom: 10}}>
              <span style={{display: "inline-flex", width: 32, height: 32, borderRadius: 8,
                            alignItems: "center", justifyContent: "center",
                            background: "var(--danger-soft, rgba(220,80,80,0.15))",
                            color: "var(--danger, #e26565)"}}>
                <Icon.Ban size={16}/>
              </span>
              <h2 style={{margin: 0, fontSize: 17, color: "var(--fg-strong)"}}>
                {en ? "Mark as Spam?" : "Spam olarak işaretle?"}
              </h2>
            </div>
            <p style={{margin: "4px 0 18px", color: "var(--fg-muted)", fontSize: 13.5, lineHeight: 1.5}}>
              {en
                ? "This email will move to the Spam folder. The AI summary, tasks and events generated from it will be discarded."
                : "Bu mail Spam kutusuna taşınacak. Bu mailden üretilen AI özeti, görev ve etkinlikler iptal edilecek."}
            </p>
            <div style={{display: "flex", justifyContent: "flex-end", gap: 8}}>
              <button className="btn btn-outline" onClick={() => setSpamConfirm(false)}>
                {en ? "Cancel" : "Vazgeç"}
              </button>
              <button className="btn btn-primary"
                      style={{background: "var(--danger, #d9534f)", borderColor: "var(--danger, #d9534f)"}}
                      onClick={() => { setSpamConfirm(false); applyCategoryChange("Spam"); }}>
                <Icon.Ban size={13}/> {en ? "Move to Spam" : "Spam'e taşı"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ====================== CONTEXT RAIL ======================
function ContextRail({ message }) {
  const auth = window.useAuth();
  const copy = window.useCopy();
  const { go } = window.useNav();
  const en = copy.lang === "en";

  const { data: events } = window.useAsync(() => window.mailmindApi.calendar.list(auth.tokens?.accessToken), []);
  const { data: tasks } = window.useAsync(() => window.mailmindApi.tasks.list(auth.tokens?.accessToken), []);
  const { data: proposals } = window.useAsync(
    () => message
      ? window.mailmindApi.proposals.byMessage(auth.tokens?.accessToken, message.id)
      : Promise.resolve(null),
    [message?.id],
  );
  // AI Suggestions — proposals'tan ayrı, genel kullanım önerileri
  const { data: suggestions, reload: reloadSuggestions } = window.useAsync(
    () => window.mailmindApi.suggestions.list(auth.tokens?.accessToken).catch(() => []),
    [],
  );

  const isToday = (d) => new Date(d).toDateString() === new Date().toDateString();
  const todays = (events || [])
    .filter(e => isToday(e.startAt))
    .sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
  const todayTasks = (tasks || []).filter(
    t => t.dueAt && isToday(t.dueAt) && t.status !== "DONE" && t.status !== "CANCELLED",
  );

  if (!message) return <aside className="inbox-rail"/>;

  const pTasks = proposals?.tasks || [];
  const pEvents = proposals?.calendarEvents || [];
  const pReminders = proposals?.reminders || [];
  const proposalCount = pTasks.length + pEvents.length + pReminders.length;

  return (
    <aside className="inbox-rail" data-screen-label="Inbox Rail">
      {/* BUGÜN — etkinlik + görev/plan */}
      <div className="rail-card">
        <div className="rail-title"><Icon.Calendar size={11}/> {copy.inbox.rail.today}</div>
        {todays.length === 0 && todayTasks.length === 0 && (
          <div style={{fontSize: 12, color: "var(--fg-subtle)"}}>{copy.calendar.noEvents}</div>
        )}
        {todays.map(e => (
          <div key={e.id} className={"rail-event " + (e.status === "PROPOSED" ? "" : "cal")}
               onClick={() => go({ name: "mail", sub: "calendar" })} style={{cursor: "pointer"}}>
            <span className="rail-event-time">{window.__fmtTime(e.startAt)}</span>
            <div className="rail-event-bar" style={{background: e.status === "PROPOSED" ? "var(--accent)" : "var(--navy)"}}></div>
            <div className="rail-event-body">
              <div className="rail-event-title">{e.title}</div>
              <div className="rail-event-meta">{e.location || copy.calendar.confirmed}</div>
            </div>
          </div>
        ))}
        {todayTasks.map(t => (
          <div key={t.id} className="rail-event" onClick={() => go({ name: "mail", sub: "tasks" })} style={{cursor: "pointer"}}>
            <span className="rail-event-time"><Icon.ListTodo size={12}/></span>
            <div className="rail-event-bar" style={{background: "var(--warning)"}}></div>
            <div className="rail-event-body">
              <div className="rail-event-title">{t.title}</div>
              <div className="rail-event-meta">{copy.nav.tasks}{t.dueAt ? " · " + window.__fmtTime(t.dueAt) : ""}</div>
            </div>
          </div>
        ))}
      </div>

      {/* AI ÖNERİLERİ — bu mail için çıkarılan öneriler */}
      <div className="rail-card">
        <div className="rail-title"><Icon.Sparkles size={11} className="accent-ic"/> {copy.nav.proposals}</div>
        {proposalCount === 0 && (
          <div style={{fontSize: 12, color: "var(--fg-subtle)"}}>
            {en ? "No AI suggestions for this mail." : "Bu mail için AI önerisi yok."}
          </div>
        )}
        {pTasks.map(t => (
          <div key={t.id} className="rail-item" onClick={() => go({ name: "mail", sub: "proposals" })}>
            <div className="rail-item-tick"></div>
            <div className="rail-item-text">
              <div>{t.title}</div>
              <span className="rail-item-when">
                <Icon.ListTodo size={9} style={{display: "inline", verticalAlign: "-1px"}}/> {copy.nav.tasks}
                {t.dueAt ? " · " + window.__fmtListDate(t.dueAt) : ""}
              </span>
            </div>
          </div>
        ))}
        {pEvents.map(e => (
          <div key={e.id} className="rail-item" onClick={() => go({ name: "mail", sub: "proposals" })}>
            <div className="rail-item-tick"></div>
            <div className="rail-item-text">
              <div>{e.title}</div>
              <span className="rail-item-when">
                <Icon.Calendar size={9} style={{display: "inline", verticalAlign: "-1px"}}/> {copy.nav.calendar}
                {e.startAt ? " · " + window.__fmtListDate(e.startAt) : ""}
              </span>
            </div>
          </div>
        ))}
        {pReminders.map(r => (
          <div key={r.id} className="rail-item" onClick={() => go({ name: "mail", sub: "proposals" })}>
            <div className="rail-item-tick"></div>
            <div className="rail-item-text">
              <div>{r.title}</div>
              <span className="rail-item-when">
                <Icon.Bell size={9} style={{display: "inline", verticalAlign: "-1px"}}/> {copy.nav.reminders}
                {r.fireAt ? " · " + window.__fmtListDate(r.fireAt) : ""}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* AI SUGGESTIONS — genel AI iyileştirme önerileri */}
      {Array.isArray(suggestions) && suggestions.length > 0 && (
        <div className="rail-card">
          <div className="rail-title"><Icon.Sparkles size={11} className="accent-ic"/> {en ? "AI Suggestions" : "AI İyileştirme Önerileri"}</div>
          {suggestions.slice(0, 4).map(s => (
            <div key={s.id} className="rail-item" style={{ alignItems: "flex-start" }}>
              <div className="rail-item-tick" style={{ marginTop: 4 }}></div>
              <div className="rail-item-text" style={{ flex: 1 }}>
                <div style={{ fontWeight: 500 }}>{s.title || s.text || s.summary}</div>
                {s.body || s.description ? (
                  <span className="rail-item-when" style={{ marginTop: 4, display: "block" }}>{s.body || s.description}</span>
                ) : null}
                <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                  <button className="btn btn-ghost" style={{ height: 22, padding: "0 8px", fontSize: 11 }}
                    onClick={async () => {
                      try { await window.mailmindApi.suggestions.approve(auth.tokens?.accessToken, s.id); reloadSuggestions(); } catch {}
                    }}><Icon.Check size={10}/> {en ? "Apply" : "Uygula"}</button>
                  <button className="btn btn-ghost" style={{ height: 22, padding: "0 8px", fontSize: 11 }}
                    onClick={async () => {
                      try { await window.mailmindApi.suggestions.reject(auth.tokens?.accessToken, s.id); reloadSuggestions(); } catch {}
                    }}><Icon.X size={10}/> {en ? "Dismiss" : "Yoksay"}</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}

// ====================== FOLDER VIEW (Starred / Sent / Spam / Trash) ======================
function FolderView({ mode }) {
  const auth = window.useAuth();
  const copy = window.useCopy();
  const { go } = window.useNav();
  const [selectedId, setSelectedId] = useState(null);

  const folder = mode === "starred" ? null : mode === "sent" ? "SENT" : mode === "spam" ? "SPAM" : "TRASH";
  const { data, reload } = window.useAsync(
    () => mode === "starred"
      ? window.mailmindApi.messages.listAllStarred(auth.tokens?.accessToken)
      : window.mailmindApi.messages.listAll(auth.tokens?.accessToken, { folder, limit: 100 }),
    [mode],
  );
  const messages = data?.items || [];
  useEffect(() => {
    if (messages.length > 0 && !selectedId) setSelectedId(messages[0].id);
    if (messages.length === 0) setSelectedId(null);
  }, [messages.length]);

  const selected = messages.find(m => m.id === selectedId);
  // Liste yalnız özet döner; spam inline reader için tam gövdeyi ayrı çek.
  const { data: selectedFull } = window.useAsync(
    () => selected
      ? window.mailmindApi.messages.getOneById(auth.tokens?.accessToken, selected.id)
      : Promise.resolve(null),
    [selected?.id],
  );
  const selectedMsg = selectedFull || selected;
  const titleMap = { starred: copy.folder.starred.title, sent: copy.folder.sent.title, spam: copy.folder.spam.title, trash: copy.folder.trash.title };
  const emptyMap = { starred: copy.folder.starred.empty, sent: copy.folder.sent.empty, spam: copy.folder.spam.empty, trash: copy.folder.trash.empty };

  const handleStar = async (m) => {
    await window.mailmindApi.messages.toggleStar(auth.tokens?.accessToken, m.mailboxAccountId, m.id);
    reload();
  };

  return (
    <div className="inbox" data-screen-label={`Mail / ${mode}`}>
      <div className="inbox-list">
        <div className="list-toolbar">
          <h2>{titleMap[mode]}<span className="sub">{messages.length}</span></h2>
          <button className="icon-btn" onClick={reload}><Icon.RefreshCw size={15}/></button>
        </div>
        {messages.length === 0 && (
          <div className="empty-state">
            <div className="ic"><Icon.Inbox size={24}/></div>
            <div className="em">{emptyMap[mode]}</div>
          </div>
        )}
        <MessageList messages={messages} selectedId={selectedId} onSelect={setSelectedId} onStar={handleStar}/>
      </div>

      {mode === "spam" && selected ? (
        <div className="inbox-reader">
          <div className="reader-toolbar">
            <button className="btn btn-icon"><Icon.ChevronLeft size={16}/></button>
            <div className="sep"/>
            <button className="btn btn-outline">
              <Icon.Inbox2 size={13}/> {copy.lang === "en" ? "Not spam" : "Spam değil"}
            </button>
            <button className="btn btn-icon"><Icon.Trash size={16}/></button>
            <div className="spacer"/>
          </div>
          <div className="reader-scroll">
            <h1 className="reader-subject">{selected.subject}</h1>
            <div className="reader-meta">
              <span className="avatar" style={{width:36, height: 36, fontSize: 13, background: "linear-gradient(135deg, var(--danger), var(--warning))"}}>
                <Icon.AlertTriangle size={16}/>
              </span>
              <div className="reader-meta-text">
                <span className="reader-from">{window.__cleanFrom(selected.from)}</span>
                <span className="reader-to" style={{color: "var(--danger)"}}>{copy.folder.spam.warn}</span>
              </div>
              <span className="reader-date">{new Date(selected.date).toLocaleString()}</span>
            </div>
            <div className="reader-body" style={{opacity: 0.7}}>
              {selectedMsg.bodyHtml
                ? (isRichHtml(selectedMsg.bodyHtml)
                    ? <HtmlMailFrame html={selectedMsg.bodyHtml}/>
                    : <div className="mail-simple-html" dangerouslySetInnerHTML={{ __html: selectedMsg.bodyHtml }}/>)
                : (selectedMsg.bodyText || "").split("\n\n").map((p,i) => <p key={i}>{p}</p>)}
            </div>
          </div>
        </div>
      ) : (
        <ReaderPane message={selected} onUpdate={reload} onCompose={(p) => go({ name: "mail", sub: "compose", params: { prefill: p } })}/>
      )}
      {(mode !== "spam") && <ContextRail message={selected}/>}
    </div>
  );
}

// ====================== DRAFTS ======================
function DraftsView() {
  const auth = window.useAuth();
  const copy = window.useCopy();
  const { go } = window.useNav();
  const { data: accounts } = window.useAsync(() => window.mailmindApi.mailbox.listAccounts(auth.tokens?.accessToken), []);
  const accountId = accounts?.[0]?.id;
  const { data, reload } = window.useAsync(
    () => accountId ? window.mailmindApi.drafts.list(auth.tokens?.accessToken, accountId) : Promise.resolve([]),
    [accountId]);
  const drafts = data || [];
  const toast = window.useToast().toast;
  const en = copy.lang === "en";

  const removeDraft = async (e, draftId) => {
    e.stopPropagation();
    if (!window.confirm(en ? "Delete this draft?" : "Bu taslak silinsin mi?")) return;
    try {
      await window.mailmindApi.drafts.remove(auth.tokens?.accessToken, accountId, draftId);
      toast(en ? "Draft deleted" : "Taslak silindi");
      reload();
    } catch (err) {
      toast(err.message, { kind: "error" });
    }
  };

  return (
    <div className="inbox" data-rail="off" data-screen-label="Mail / Drafts" style={{gridTemplateColumns: "minmax(360px, 420px) 1fr"}}>
      <div className="inbox-list">
        <div className="list-toolbar">
          <h2>{copy.folder.drafts.title}<span className="sub">{drafts.length}</span></h2>
          <button className="icon-btn" onClick={reload}><Icon.RefreshCw size={15}/></button>
        </div>
        {drafts.length === 0 && (
          <div className="empty-state">
            <div className="ic"><Icon.FilePen size={24}/></div>
            <div className="em">{copy.folder.drafts.empty}</div>
          </div>
        )}
        <div className="list-scroll">
          {drafts.map(d => {
            const to = d.to || [];
            return (
            <div key={d.id} className="row"
                 onClick={() => go({ name: "mail", sub: "compose", params: { prefill: { to: to.join(", "), subject: d.subject, body: d.bodyText, bodyHtml: d.bodyHtml, draftId: d.id, accountId } }})}>
              <input type="checkbox" className="row-check" onClick={(e) => e.stopPropagation()}/>
              <span/>
              <div className="row-avatar">
                <span className="row-avatar a4" style={{width:28, height:28, borderRadius: 999, display: "grid", placeItems:"center"}}>
                  <Icon.FilePen size={12}/>
                </span>
              </div>
              <div className="row-main">
                <div className="row-head">
                  <span className="row-from">{to[0] || (copy.lang === "en" ? "(no recipient)" : "(alıcı yok)")}</span>
                  <span className="row-time">{window.__fmtListDate(d.updatedAt)}</span>
                </div>
                <div className="row-subject">{d.subject || (copy.lang === "en" ? "(no subject)" : "(konu yok)")}</div>
                <div className="row-preview">{d.bodyText}</div>
              </div>
              <button className="icon-btn"
                title={en ? "Delete draft" : "Taslağı sil"}
                onClick={(e) => removeDraft(e, d.id)}
                style={{ alignSelf: "center", marginRight: 6, color: "var(--danger)" }}>
                <Icon.Trash size={14}/>
              </button>
            </div>
            );
          })}
        </div>
      </div>
      <div className="inbox-reader">
        <div className="reader-empty">{copy.lang === "en" ? "Open a draft to continue editing." : "Devam etmek için bir taslağa tıkla."}</div>
      </div>
    </div>
  );
}

Object.assign(window, { DashboardPage, InboxView, ReaderPane, ContextRail, FolderView, DraftsView, MessageList });
