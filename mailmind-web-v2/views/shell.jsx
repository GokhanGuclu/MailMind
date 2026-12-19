/* eslint-disable */
const { useState, useEffect, useRef, useMemo } = React;

// ====================== TOPBAR ======================
function MailTopbar({ openProfile, openNotif }) {
  const { lang, setLang, theme, setTheme } = window.useUI();
  const copy = window.useCopy();
  const auth = window.useAuth();
  const { route, go } = window.useNav();
  const [notifCount, setNotifCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profOpen, setProfOpen] = useState(false);
  const [query, setQuery] = useState(route.params?.q || "");
  const notifRef = useRef(null);
  const profRef = useRef(null);

  // URL'deki arama sorgusuyla input'u senkronla (geri/ileri, temizleme vb.)
  useEffect(() => { setQuery(route.params?.q || ""); }, [route.params?.q]);

  const submitSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    go({ name: "mail", sub: "inbox", params: q ? { q } : {} });
  };

  // Bildirim sayısı: ilk açılışta + popover her kapanışta çek, ayrıca arka
  // planda 30 saniyede bir poll et → yeni gelen bildirim için sayfa yenilemek
  // gerekmesin (real-time hissi).
  useEffect(() => {
    if (!auth.tokens?.accessToken) return;
    let cancelled = false;
    const fetchCount = () => {
      window.mailmindApi.notifications.unreadCount(auth.tokens?.accessToken)
        .then((r) => { if (!cancelled) setNotifCount(r.count); })
        .catch(() => {});
    };
    fetchCount();
    const id = setInterval(fetchCount, 30_000);
    return () => { cancelled = true; clearInterval(id); };
  }, [auth.tokens?.accessToken, notifOpen]);

  useEffect(() => {
    const onDoc = (e) => {
      if (notifOpen && notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profOpen && profRef.current && !profRef.current.contains(e.target)) setProfOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [notifOpen, profOpen]);

  return (
    <header className="topbar" data-screen-label="Topbar">
      <div className="brand">
        <span className="brand-logo"><Icon.Sparkles size={15} sw={2.4}/></span>
        <span className="brand-name">MailMind<span className="dim"> · {copy.appTagline}</span></span>
      </div>
      <div style={{ display: "flex", justifyContent: "center", padding: "0 16px" }}>
        <form className="search" onSubmit={submitSearch}>
          <Icon.Search size={15} style={{ color: "var(--fg-subtle)" }}/>
          <input
            placeholder={copy.searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query ? (
            <button type="button" className="search-clear" title={copy.common.cancel}
                    onClick={() => { setQuery(""); go({ name: "mail", sub: "inbox", params: {} }); }}>
              <Icon.X size={13}/>
            </button>
          ) : (
            <span className="search-kbd"><span className="kbd">⌘</span><span className="kbd">K</span></span>
          )}
        </form>
      </div>
      <div className="topbar-right">
        <div className="segment" title="Language">
          <button className={lang === "tr" ? "on" : ""} onClick={() => setLang("tr")}>TR</button>
          <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")}>EN</button>
        </div>
        <button className="icon-btn" onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                title={theme === "light" ? "Dark" : "Light"}>
          {theme === "light" ? <Icon.Moon size={16}/> : <Icon.Sun size={16}/>}
        </button>
        <div ref={notifRef} style={{position: "relative"}}>
          <button className="icon-btn" title={copy.notifications.title}
                  onClick={() => setNotifOpen(!notifOpen)}>
            <Icon.Bell size={16}/>
            {notifCount > 0 && <span className="dot"></span>}
          </button>
          {notifOpen && <NotifPopover onClose={() => setNotifOpen(false)} onCountChange={setNotifCount}/>}
        </div>
        <div ref={profRef} style={{position: "relative"}}>
          <div className="avatar" onClick={() => setProfOpen(!profOpen)} style={{cursor: "pointer"}}>
            {(auth.user?.email || "?").slice(0, 2).toUpperCase()}
          </div>
          {profOpen && <ProfilePopover onClose={() => setProfOpen(false)}/>}
        </div>
      </div>
    </header>
  );
}

function NotifPopover({ onClose, onCountChange }) {
  const auth = window.useAuth();
  const copy = window.useCopy();
  const { data, reload } = window.useAsync(
    () => window.mailmindApi.notifications.list(auth.tokens?.accessToken, { limit: 20 }), []
  );
  const items = data || [];
  const c = copy.notifications;

  const markAll = async () => {
    await window.mailmindApi.notifications.markAllRead(auth.tokens?.accessToken);
    reload();
    onCountChange?.(0);
  };
  const markOne = async (id) => {
    await window.mailmindApi.notifications.markRead(auth.tokens?.accessToken, id);
    reload();
  };

  return (
    <div className="notif-pop">
      <div className="notif-pop-head">
        <h3>{c.title}</h3>
        <button className="btn btn-ghost" style={{height: 26, padding: "0 8px", fontSize: 11.5}} onClick={markAll}>
          {c.markAllRead}
        </button>
        <button className="icon-btn" style={{width: 26, height: 26}} onClick={onClose}>
          <Icon.X size={14}/>
        </button>
      </div>
      <div className="notif-pop-list">
        {items.length === 0 && (
          <div className="empty-state"><div className="ic"><Icon.Bell size={20}/></div><div className="em">{c.empty}</div></div>
        )}
        {items.map(n => (
          <div key={n.id} className={"notif-row " + (n.isRead ? "" : "unread")} onClick={() => markOne(n.id)}>
            <div className={"ic " + n.type}>
              {n.type === "REMINDER_FIRED" ? <Icon.Bell size={14}/> :
                n.type === "AI_PROPOSAL" ? <Icon.Sparkles size={14}/> :
                <Icon.Server size={14}/>}
            </div>
            <div className="body">
              <p className="em">{n.title}</p>
              {n.body && <p className="sub">{n.body}</p>}
              <span className="when">{__fmtRel(n.createdAt)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProfilePopover({ onClose }) {
  const auth = window.useAuth();
  const { replace, go } = window.useNav();
  const copy = window.useCopy();
  return (
    <div className="profile-pop">
      <div className="me">
        <span className="me-em">{auth.user?.email}</span>
        <span className="me-sub">u_demo · MailMind v0.4</span>
      </div>
      <button className="profile-pop-item" onClick={() => { onClose(); go({ name: "mail", sub: "accounts" }); }}>
        <Icon.Server size={14}/> {copy.nav.accounts}
      </button>
      <button className="profile-pop-item" onClick={() => { onClose(); go({ name: "mail", sub: "settings" }); }}>
        <Icon.Settings size={14}/> {copy.nav.settings}
      </button>
      <div style={{height: 1, background: "var(--border)", margin: "4px 0"}}></div>
      <button className="profile-pop-item danger" onClick={() => { auth.logout(); replace("home"); }}>
        <Icon.LogOut size={14}/> {copy.nav.logout}
      </button>
    </div>
  );
}

// ====================== SIDEBAR ======================
function MailSidebar({ counts }) {
  const { route, go } = window.useNav();
  const copy = window.useCopy();
  const sub = route.sub;

  const NavBtn = ({ id, icon, label, count, badge }) => (
    <button className={"nav-item " + (sub === id ? "active" : "")}
            onClick={() => go({ name: "mail", sub: id })}>
      <span className="ic">{icon}</span>
      <span className="label">{label}</span>
      {badge ? <span className="badge">{badge}</span> :
        (count > 0 ? <span className="count">{count}</span> : null)}
    </button>
  );

  return (
    <aside className="sidebar" data-screen-label="Sidebar">
      <button className="compose-btn" onClick={() => go({ name: "mail", sub: "compose" })}>
        <Icon.FilePen size={15} sw={2}/>
        {copy.compose}
      </button>

      <div className="nav-section-label">{copy.sections.mail}</div>
      <NavBtn id="dashboard" icon={<Icon.LayoutGrid size={16}/>} label={copy.nav.dashboard}/>
      <NavBtn id="inbox" icon={<Icon.Inbox2 size={16}/>} label={copy.nav.inbox} count={counts.inbox}/>
      <NavBtn id="starred" icon={<Icon.Star size={16}/>} label={copy.nav.starred} count={counts.starred}/>
      <NavBtn id="calendar" icon={<Icon.Calendar size={16}/>} label={copy.nav.calendar}/>

      <div className="nav-section-label">{copy.sections.ai}</div>
      <NavBtn id="proposals" icon={<Icon.Sparkles size={16}/>} label={copy.nav.proposals} badge={counts.proposals}/>
      <NavBtn id="reminders" icon={<Icon.Bell size={16}/>} label={copy.nav.reminders} badge={counts.reminders}/>
      <NavBtn id="tasks" icon={<Icon.ListTodo size={16}/>} label={copy.nav.tasks}/>
      <NavBtn id="stats" icon={<Icon.ChartLine size={16}/>} label={copy.nav.stats}/>

      <div className="nav-section-label">{copy.sections.folders}</div>
      <NavBtn id="sent" icon={<Icon.Send size={16}/>} label={copy.nav.sent}/>
      <NavBtn id="drafts" icon={<Icon.FilePen size={16}/>} label={copy.nav.drafts} count={counts.drafts}/>
      <NavBtn id="spam" icon={<Icon.Ban size={16}/>} label={copy.nav.spam} count={counts.spam}/>
      <NavBtn id="trash" icon={<Icon.Trash size={16}/>} label={copy.nav.trash} count={counts.trash}/>

      <div className="nav-section-label">{copy.sections.system}</div>
      <NavBtn id="accounts" icon={<Icon.Server size={16}/>} label={copy.nav.accounts}/>
      <NavBtn id="settings" icon={<Icon.Settings size={16}/>} label={copy.nav.settings}/>
    </aside>
  );
}

// ====================== MAIL SHELL ======================
function MailShell() {
  const { route } = window.useNav();
  const auth = window.useAuth();
  const sub = route.sub || "inbox";
  const [counts, setCounts] = useState({ inbox: 0, starred: 0, drafts: 0, spam: 0, trash: 0, proposals: 0, reminders: 0 });

  // Refresh counters whenever sub changes (so they reflect API mutations)
  useEffect(() => {
    if (!auth.tokens) return;
    let cancelled = false;
    (async () => {
      try {
        const [all, starred, drafts, accounts] = await Promise.all([
          window.mailmindApi.messages.listAll(auth.tokens.accessToken, { limit: 200 }),
          window.mailmindApi.messages.listAllStarred(auth.tokens.accessToken),
          window.mailmindApi.mailbox.listAccounts(auth.tokens.accessToken)
            .then(a => a[0] ? window.mailmindApi.drafts.list(auth.tokens.accessToken, a[0].id) : []),
          window.mailmindApi.proposals.count(auth.tokens.accessToken),
        ]);
        if (cancelled) return;
        const msgs = all.items || [];
        setCounts({
          inbox: msgs.filter(m => m.folder === "INBOX" && !m.isRead).length,
          starred: starred.items.length,
          drafts: drafts.length,
          spam: msgs.filter(m => m.folder === "SPAM").length,
          trash: msgs.filter(m => m.folder === "TRASH").length,
          proposals: accounts.total,
          reminders: 2,
        });
      } catch (_) {}
    })();
    return () => { cancelled = true; };
  }, [sub, auth.tokens]);

  return (
    <div className="app" data-screen-label={`Mail / ${sub}`}>
      <MailTopbar/>
      <MailSidebar counts={counts}/>
      <main className="main">
        {sub === "dashboard" && <DashboardPage/>}
        {sub === "inbox" && <InboxView folder="INBOX"/>}
        {sub === "starred" && <FolderView mode="starred"/>}
        {sub === "sent" && <FolderView mode="sent"/>}
        {sub === "drafts" && <DraftsView/>}
        {sub === "spam" && <FolderView mode="spam"/>}
        {sub === "trash" && <FolderView mode="trash"/>}
        {sub === "proposals" && <ProposalsView/>}
        {sub === "reminders" && <RemindersPage/>}
        {sub === "tasks" && <TasksPage/>}
        {sub === "calendar" && <CalendarPage/>}
        {sub === "stats" && <AiStatsPage/>}
        {sub === "accounts" && <AccountsPage/>}
        {sub === "settings" && <SettingsPage/>}
        {sub === "compose" && <ComposeView/>}
      </main>
    </div>
  );
}

// ====================== Helpers ======================
function __fmtTime(iso) {
  const d = new Date(iso);
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}
function __fmtDate(iso, lang = "tr") {
  const d = new Date(iso);
  const days = lang === "tr" ? ["Paz","Pzt","Sal","Çar","Per","Cum","Cmt"] : ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  return `${days[d.getDay()]}, ${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth()+1).padStart(2, "0")}`;
}
function __fmtRel(iso) {
  const ms = Date.now() - new Date(iso).getTime();
  const min = Math.round(ms / 60_000);
  const lang = document.documentElement.getAttribute("lang") || "tr";
  if (min < 1) return lang === "tr" ? "şimdi" : "now";
  if (min < 60) return `${min} ${lang === "tr" ? "dk" : "min"}`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} ${lang === "tr" ? "sa" : "h"}`;
  const d = Math.round(h / 24);
  return `${d} ${lang === "tr" ? "gün" : "d"}`;
}
function __fmtListDate(iso) {
  const lang = document.documentElement.getAttribute("lang") || "tr";
  const ms = Date.now() - new Date(iso).getTime();
  const min = Math.round(ms / 60_000);
  if (min < 24 * 60) return __fmtTime(iso);
  const d = Math.round(min / (24 * 60));
  if (d < 7) {
    const days = lang === "tr"
      ? ["Paz","Pzt","Sal","Çar","Per","Cum","Cmt"]
      : ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
    return days[new Date(iso).getDay()];
  }
  return new Date(iso).toLocaleDateString();
}
function __initials(name) {
  if (!name) return "?";
  let n = String(name).replace(/\s*<[^>]+>/, "").trim().replace(/^"|"$/g, "").trim();
  if (!n) {
    const m = String(name).match(/<([^>]+)>/) || String(name).match(/([^\s<>"]+@[^\s<>"]+)/);
    if (m) n = m[1].split("@")[0];
  }
  if (!n) return "?";
  const parts = n.trim().split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return n.slice(0, 2).toUpperCase();
}
function __cleanFrom(s) {
  if (!s) return "";
  const raw = String(s).trim();
  const name = raw.replace(/\s*<[^>]+>/, "").trim().replace(/^"|"$/g, "").trim();
  if (name) return name;
  const emailMatch = raw.match(/<([^>]+)>/) || raw.match(/([^\s<>"]+@[^\s<>"]+)/);
  if (emailMatch) {
    const local = emailMatch[1].split("@")[0];
    return local || raw;
  }
  return raw;
}

Object.assign(window, {
  MailTopbar, MailSidebar, MailShell,
  __fmtTime, __fmtDate, __fmtRel, __fmtListDate, __initials, __cleanFrom,
});
