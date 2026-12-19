/* eslint-disable */
const { useState, useEffect, useMemo } = React;

// ====================== AI STATS ======================
function AiStatsPage() {
  const auth = window.useAuth();
  const copy = window.useCopy();
  const c = copy.stats;
  const [days, setDays] = useState(14);
  const { data, loading } = window.useAsync(() => window.mailmindApi.aiStats.summary(auth.tokens?.accessToken, days), [days]);

  if (loading || !data) {
    return (
      <div className="stats-page" data-screen-label="Mail / AI Stats">
        <div className="stats-head"><h1><Icon.ChartLine size={18}/> {c.title}</h1></div>
        <div className="stats-grid">
          {Array.from({length:4}).map((_,i) => <div key={i} className="skeleton" style={{height: 100, borderRadius: 12}}/>)}
        </div>
      </div>
    );
  }

  const successRate = data.totalAnalyses > 0 ? (((data.done) / data.totalAnalyses) * 100).toFixed(1) + "%" : "—";
  const maxBar = Math.max(...(data.daily || []).map(d => d.total), 1);

  return (
    <div className="stats-page" data-screen-label="Mail / AI Stats">
      <div className="stats-head">
        <h1><Icon.ChartLine size={18}/> {c.title}</h1>
        <span className="api-mode-pill">{c.window}</span>
        <div className="spacer" style={{flex: 1}}/>
        <div className="segment">
          {[7, 14, 30].map(n => (
            <button key={n} className={days === n ? "on" : ""} onClick={() => setDays(n)}>{n}d</button>
          ))}
        </div>
      </div>

      <div className="stats-grid">
        <div className="stats-card">
          <span className="lbl">{c.analyzes}</span>
          <span className="val">{data.totalAnalyses.toLocaleString()}</span>
          <span className="sub">{data.done} {copy.lang === "en" ? "done" : "tamamlandı"} · {data.failed} {copy.lang === "en" ? "failed" : "hata"}</span>
        </div>
        <div className="stats-card">
          <span className="lbl">{c.proposals}</span>
          <span className="val">{data.proposalsCreated}</span>
          <span className="sub">{copy.lang === "en" ? "from extracted intent" : "iletilerden çıkarıldı"}</span>
        </div>
        <div className="stats-card">
          <span className="lbl">{c.successRate}</span>
          <span className="val" style={{color: "var(--success)"}}>{successRate}</span>
          <span className="sub">{(100 - data.failureRate * 100).toFixed(1)}% ok</span>
        </div>
        <div className="stats-card">
          <span className="lbl">{c.latency}</span>
          <span className="val">{data.latency.avgMs} <span style={{fontSize: 14, color: "var(--fg-muted)", fontWeight: 400}}>{c.avgMs}</span></span>
          <span className="sub">p50 {data.latency.p50Ms}{c.avgMs} · p95 {data.latency.p95Ms}{c.avgMs}</span>
        </div>
      </div>

      <div className="stats-chart-card">
        <h3>{c.dailyTitle}</h3>
        <div className="bar-chart">
          {(data.daily || []).map((d, i) => (
            <div key={i} className="bar" style={{height: Math.max(8, (d.total / maxBar) * 100) + "%"}}
                 title={`${d.date}: ${d.total} (done ${d.done}, failed ${d.failed})`}/>
          ))}
        </div>
        <div className="bar-day-labels">
          {(data.daily || []).map((d, i) => (
            <span key={i}>{i % 2 === 0 ? d.date.slice(5) : ""}</span>
          ))}
        </div>
      </div>

      <div className="stats-grid" style={{gridTemplateColumns: "repeat(3, 1fr)"}}>
        <div className="stats-card">
          <span className="lbl">{c.tokensIn}</span>
          <span className="val">{(data.totalInputTokens / 1000).toFixed(1)}<span style={{fontSize: 14, color:"var(--fg-muted)", fontWeight: 400}}>k</span></span>
        </div>
        <div className="stats-card">
          <span className="lbl">{c.tokensOut}</span>
          <span className="val">{(data.totalOutputTokens / 1000).toFixed(1)}<span style={{fontSize: 14, color:"var(--fg-muted)", fontWeight: 400}}>k</span></span>
        </div>
        <div className="stats-card">
          <span className="lbl">{c.topModel}</span>
          <span className="val" style={{fontSize: 16, fontFamily: "var(--font-mono)"}}>{data.topModel?.name || "—"}</span>
          <span className="sub">{data.topModel?.count} {copy.lang === "en" ? "calls" : "çağrı"}</span>
        </div>
      </div>

      <div className="stats-chart-card">
        <h3>{c.recent}</h3>
        <div className="recent-list">
          {(data.recent || []).map((r, i) => (
            <div key={i} className="recent-row">
              <span className={"status-pill " + (r.status === "DONE" ? "DONE" : "CANCELLED")}>{r.status}</span>
              <span style={{overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"}}>{r.subject || r.id}</span>
              <span className="ms">{r.latencyMs}{c.avgMs}</span>
              <span className="ms">{r.inputTokens}→{r.outputTokens}</span>
              <span className="ms">{window.__fmtListDate(r.createdAt)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ====================== ACCOUNTS ======================
function AccountsPage() {
  const auth = window.useAuth();
  const copy = window.useCopy();
  const c = copy.accounts;
  const toast = window.useToast().toast;
  const { go } = window.useNav();

  const { data, reload } = window.useAsync(() => window.mailmindApi.mailbox.listAccounts(auth.tokens?.accessToken), []);
  const accounts = data || [];

  const togglePause = async (a) => {
    if (a.status === "ACTIVE") {
      await window.mailmindApi.mailbox.pauseAccount(auth.tokens?.accessToken, a.id);
      toast(copy.lang === "en" ? "Paused" : "Duraklatıldı");
    } else if (a.status === "PAUSED") {
      await window.mailmindApi.mailbox.resumeAccount(auth.tokens?.accessToken, a.id);
      toast(copy.lang === "en" ? "Resumed" : "Devam ediyor");
    }
    reload();
  };

  const revoke = async (a) => {
    const en = copy.lang === "en";
    const ok = window.confirm(
      en
        ? `Disconnect "${a.email}"?\n\nAll synced mails will be removed from this account.`
        : `"${a.email}" hesabı kaldırılsın mı?\n\nBu hesaba ait senkronize maillerin tamamı silinir.`,
    );
    if (!ok) return;
    try {
      await window.mailmindApi.mailbox.revokeAccount(auth.tokens?.accessToken, a.id);
      toast(en ? "Account disconnected" : "Hesap kaldırıldı");
      reload();
    } catch (err) {
      toast(err.message, { kind: "error" });
    }
  };

  return (
    <div className="accounts-page" data-screen-label="Mail / Accounts">
      <div className="accounts-head">
        <h1><Icon.Server size={18}/> {c.title}</h1>
        <div style={{flex: 1}}/>
        <button className="btn btn-primary" onClick={() => go("connect")}>
          <Icon.Plus size={13}/> {c.addNew}
        </button>
      </div>
      <p className="accounts-lead">{c.lead}</p>

      {accounts.map(a => (
        <div key={a.id} className="account-card">
          <div className={"account-prov-icon " + a.provider}>
            {a.provider.slice(0, 2)}
          </div>
          <div>
            <div className="account-info-em">
              {a.email}
              <span className={"status-pill " + (a.status === "ACTIVE" ? "DONE" : a.status === "PAUSED" ? "CANCELLED" : "PROPOSED")}>
                {c.statuses[a.status]}
              </span>
            </div>
            <div className="account-info-sub">
              {c.providers[a.provider] || a.provider} · {a.displayName || (copy.lang === "en" ? "no display name" : "ad yok")} · {c.lastSync}: {a.lastSyncAt ? window.__fmtRel(a.lastSyncAt) : "—"}
            </div>
          </div>
          <div className="account-actions">
            <button className="btn btn-outline" onClick={() => togglePause(a)}>
              {a.status === "ACTIVE" ? c.pause : c.resume}
            </button>
            <button className="btn btn-outline"
              style={{ color: "var(--danger)" }}
              onClick={() => revoke(a)}
              title={copy.lang === "en" ? "Disconnect account" : "Hesabı kaldır"}>
              <Icon.Trash size={13}/>
            </button>
          </div>
        </div>
      ))}

      {accounts.length === 0 && (
        <div className="empty-state">
          <div className="ic"><Icon.Server size={22}/></div>
          <div className="em">{copy.lang === "en" ? "No accounts yet" : "Henüz hesap yok"}</div>
          <button className="btn btn-primary" style={{marginTop: 12}} onClick={() => go("connect")}>
            <Icon.Plus size={13}/> {c.addNew}
          </button>
        </div>
      )}
    </div>
  );
}

// ====================== SETTINGS ======================
function SettingsPage() {
  const auth = window.useAuth();
  const copy = window.useCopy();
  const c = copy.settings;
  const ui = window.useUI();
  const toast = window.useToast().toast;
  const [baseUrl, setBaseUrl] = useState(window.mailmindApiConfig.baseUrl);

  const applyBaseUrl = () => {
    window.mailmindApiConfig.setBaseUrl(baseUrl);
    toast(copy.lang === "en" ? "API URL saved" : "API URL kaydedildi");
  };

  const Row = ({ em, sub, children, danger }) => (
    <div className={"settings-row " + (danger ? "danger" : "")}>
      <div className="left">
        <span className="em">{em}</span>
        {sub && <span className="sub">{sub}</span>}
      </div>
      <div className="right">{children}</div>
    </div>
  );

  const Switch = ({ value, onChange }) => (
    <button className={"switch " + (value ? "on" : "")} onClick={() => onChange(!value)} aria-pressed={value}/>
  );

  // local toggles (UI only)
  const [autoSummarize, setAutoSummarize] = useState(true);
  const [propsToInbox, setPropsToInbox] = useState(true);
  const [notifBrowser, setNotifBrowser] = useState(false);
  const [notifDigest, setNotifDigest] = useState(true);

  return (
    <div className="settings-page" data-screen-label="Mail / Settings">
      <div className="page-head"><h1><Icon.Settings size={18}/> {c.title}</h1></div>

      <div className="settings-group">
        <h2>{c.group_appearance}</h2>
        <Row em={c.theme} sub={copy.lang === "en" ? "Switch between light and dark." : "Açık ve koyu arasında geçiş yap."}>
          <div className="segment">
            <button className={ui.theme === "light" ? "on" : ""} onClick={() => ui.setTheme("light")}>{c.themeLight}</button>
            <button className={ui.theme === "dark" ? "on" : ""} onClick={() => ui.setTheme("dark")}>{c.themeDark}</button>
          </div>
        </Row>
        <Row em={c.variant} sub={copy.lang === "en" ? "Visual style." : "Görsel stil."}>
          <div className="segment">
            <button className={ui.variant === "onyx" ? "on" : ""} onClick={() => ui.setVariant("onyx")}>{c.variantOnyx}</button>
            <button className={ui.variant === "mist" ? "on" : ""} onClick={() => ui.setVariant("mist")}>{c.variantMist}</button>
          </div>
        </Row>
        <Row em={c.density} sub={copy.lang === "en" ? "Row spacing in lists." : "Liste satır yüksekliği."}>
          <select className="form-input" value={ui.density} onChange={(e) => ui.setDensity(e.target.value)} style={{height: 32, width: 140}}>
            <option value="compact">{c.densityCompact}</option>
            <option value="normal">{c.densityNormal}</option>
            <option value="comfortable">{c.densityComfortable}</option>
          </select>
        </Row>
      </div>

      <div className="settings-group">
        <h2>{c.group_lang}</h2>
        <Row em={c.language}>
          <div className="segment">
            <button className={ui.lang === "tr" ? "on" : ""} onClick={() => ui.setLang("tr")}>Türkçe</button>
            <button className={ui.lang === "en" ? "on" : ""} onClick={() => ui.setLang("en")}>English</button>
          </div>
        </Row>
      </div>

      <div className="settings-group">
        <h2>{c.group_ai}</h2>
        <Row em={c.autoSummarize} sub={copy.lang === "en" ? "Generate AI summary when opening a message." : "Maili açtığında AI özetini otomatik üret."}>
          <Switch value={autoSummarize} onChange={setAutoSummarize}/>
        </Row>
        <Row em={c.proposalsToInbox} sub={copy.lang === "en" ? "Inline proposal banners in the reader." : "Okuyucuda öneri rozetlerini göster."}>
          <Switch value={propsToInbox} onChange={setPropsToInbox}/>
        </Row>
      </div>

      <div className="settings-group">
        <h2>{c.group_notif}</h2>
        <Row em={c.notifBrowser}><Switch value={notifBrowser} onChange={setNotifBrowser}/></Row>
        <Row em={c.notifDigest}><Switch value={notifDigest} onChange={setNotifDigest}/></Row>
      </div>

      <div className="settings-group">
        <h2>API {copy.lang === "en" ? "(developer)" : "(geliştirici)"}</h2>
        <Row em={copy.lang === "en" ? "API base URL" : "API ana URL"}
             sub={copy.lang === "en" ? "mailmind-api backend address." : "mailmind-api backend adresi."}>
          <input className="form-input" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)}
                 style={{width: 240, height: 32, fontFamily: "var(--font-mono)", fontSize: 12}}/>
          <button className="btn btn-outline" onClick={applyBaseUrl}>{copy.common.save}</button>
        </Row>
      </div>

      <div className="settings-group">
        <h2>{c.group_account}</h2>
        <Row em={c.changePassword}><button className="btn btn-outline">{copy.common.edit}</button></Row>
        <Row em={c.exportData}><button className="btn btn-outline">{copy.common.save}</button></Row>
        <Row em={c.deleteAccount} danger>
          <button className="btn" style={{color: "var(--danger)", border: "1px solid var(--danger)", background: "transparent"}}>
            {copy.common.delete}
          </button>
        </Row>
      </div>
    </div>
  );
}

Object.assign(window, { AiStatsPage, AccountsPage, SettingsPage });
