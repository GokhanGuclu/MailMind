/* eslint-disable */
const { useState, useEffect } = React;

// ============ HOME ============
function HomePage() {
  const { go } = window.useNav();
  const { lang, theme, setLang, setTheme, variant } = window.useUI();
  const copy = window.useCopy();
  const c = copy.home;
  return (
    <div className="public-shell" data-screen-label="Home">
      <header className="public-nav">
        <button className="brand" onClick={() => go("home")}>
          <span className="brand-logo"><Icon.Sparkles size={15} sw={2.4}/></span>
          <span>MailMind</span>
        </button>
        <nav className="public-nav-links">
          <button className="btn btn-ghost" onClick={() => setLang(lang === "tr" ? "en" : "tr")}>
            <Icon.Languages size={14}/>{lang === "tr" ? "EN" : "TR"}
          </button>
          <button className="icon-btn" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
            {theme === "light" ? <Icon.Moon size={15}/> : <Icon.Sun size={15}/>}
          </button>
          <button className="btn" onClick={() => go("login")}>{c.ctaSecondary}</button>
          <button className="btn btn-primary" onClick={() => go("register")}>{c.cta}</button>
        </nav>
      </header>

      <section className="home-hero">
        <span className="home-pill"><Icon.Sparkles size={10} sw={2.5}/> {lang === "tr" ? "AI destekli posta istemcisi" : "AI-powered mail client"}</span>
        <h1 className="home-title">
          {c.titleA} <span className="accent">{c.titleB}</span> {c.titleC}
        </h1>
        <p className="home-lead">{c.lead}</p>
        <div className="home-cta">
          <button className="btn btn-primary" onClick={() => go("register")}>
            <Icon.Sparkles size={14}/> {c.cta}
          </button>
          <button className="btn btn-outline" onClick={() => go("login")}>{c.ctaSecondary}</button>
        </div>
      </section>

      <div className="home-screenshot-wrap">
        <div className="home-screenshot"></div>
      </div>

      <section className="home-features">
        <article className="home-feature">
          <div className="home-feature-icon"><Icon.Sparkles size={18}/></div>
          <h3>{c.featureSummaryTitle}</h3>
          <p>{c.featureSummaryDesc}</p>
        </article>
        <article className="home-feature">
          <div className="home-feature-icon"><Icon.ListTodo size={18}/></div>
          <h3>{c.featureProposalsTitle}</h3>
          <p>{c.featureProposalsDesc}</p>
        </article>
        <article className="home-feature">
          <div className="home-feature-icon"><Icon.Search size={18}/></div>
          <h3>{c.featureSearchTitle}</h3>
          <p>{c.featureSearchDesc}</p>
        </article>
        <article className="home-feature">
          <div className="home-feature-icon"><Icon.Server size={18}/></div>
          <h3>{c.featurePrivacyTitle}</h3>
          <p>{c.featurePrivacyDesc}</p>
        </article>
      </section>

      <section className="home-cta-strip">
        <h2>{c.ctaStripTitle}</h2>
        <p>{c.ctaStripLead}</p>
        <button className="btn" onClick={() => go("register")}>{c.ctaStripBtn}</button>
      </section>

      <footer className="public-footer">{c.footerTagline}</footer>
    </div>
  );
}

// ============ AUTH ============
function AuthPage({ mode = "login" }) {
  const isLogin = mode === "login";
  const { go, replace } = window.useNav();
  const auth = window.useAuth();
  const { lang, setLang, theme, setTheme } = window.useUI();
  const copy = window.useCopy();
  const c = copy.auth;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    const fn = isLogin ? auth.login : auth.register;
    const ok = await fn(email, password);
    if (ok) replace({ name: "mail", sub: "inbox" });
  };

  return (
    <div className="auth-split" data-screen-label={isLogin ? "Login" : "Register"}>
      <div className="auth-form">
        <button className="brand" onClick={() => go("home")}>
          <span className="brand-logo"><Icon.Sparkles size={15} sw={2.4}/></span>
          <span>MailMind</span>
        </button>

        <h1>{isLogin ? c.loginTitle : c.registerTitle}</h1>
        <p className="lead">{isLogin ? c.loginLead : c.registerLead}</p>

        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="auth-email">{c.email}</label>
            <input id="auth-email" className="input" type="email"
              value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder={c.emailPlaceholder} autoComplete="email" required />
          </div>
          <div className="field">
            <label htmlFor="auth-pw">{c.password}</label>
            <input id="auth-pw" className="input" type="password"
              value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder={c.passwordPlaceholder}
              autoComplete={isLogin ? "current-password" : "new-password"} required />
          </div>
          {auth.error && <div className="auth-error">{auth.error}</div>}
          <button className="submit" type="submit" disabled={auth.loading}>
            {auth.loading ? (lang === "tr" ? "Gönderiliyor…" : "Submitting…") : (isLogin ? c.loginBtn : c.registerBtn)}
          </button>
        </form>

        <div className="auth-divider">{c.orContinueWith}</div>
        <div className="auth-providers">
          <button className="auth-provider-btn" onClick={submit}>
            <span style={{width:14, height:14, borderRadius:999, background:"linear-gradient(135deg, oklch(0.65 0.22 25), oklch(0.7 0.18 100))"}}></span>
            {c.providers.google}
          </button>
          <button className="auth-provider-btn" onClick={submit}>
            <span style={{width:14, height:14, borderRadius:5, background:"oklch(0.2 0.02 250)"}}></span>
            {c.providers.apple}
          </button>
        </div>

        <p className="help">
          {isLogin ? c.switchToRegister : c.switchToLogin}
          <span className="link" onClick={() => replace({ name: isLogin ? "register" : "login" })}>
            {isLogin ? c.registerHere : c.loginHere}
          </span>
        </p>

        <div style={{ marginTop: 24, display: "flex", justifyContent: "space-between", color: "var(--fg-subtle)", fontSize: 11 }}>
          <span style={{ fontFamily: "var(--font-mono)" }}>MailMind v0.4</span>
          <span>
            <button className="btn btn-ghost" style={{height: 22, padding: "0 8px", fontSize: 11}}
              onClick={() => setLang(lang === "tr" ? "en" : "tr")}>{lang.toUpperCase()}</button>
            <button className="btn btn-ghost" style={{height: 22, padding: "0 8px", fontSize: 11}}
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}>{theme === "light" ? "🌙" : "☀"}</button>
          </span>
        </div>
      </div>

      <div className="auth-side">
        <span className="home-pill" style={{background:"oklch(1 0 0 / 0.12)", color:"oklch(1 0 0)"}}>
          <Icon.Sparkles size={10} sw={2.5}/> {lang === "tr" ? "Bitirme projesi" : "Senior project"}
        </span>
        <h2>{c.sideTitle}</h2>
        <p>{c.sideLead}</p>
        <div className="auth-side-card">
          <div style={{display:"flex", gap: 10, alignItems:"center"}}>
            <Icon.Sparkles size={16} style={{color:"oklch(0.85 0.12 285)"}}/>
            <span style={{fontWeight: 600, fontSize: 13}}>
              {lang === "tr" ? "Yapay zeka destekli posta" : "AI-powered mail"}
            </span>
          </div>
          <div style={{fontSize: 13, lineHeight: 1.55, color: "oklch(1 0 0 / 0.85)"}}>
            {lang === "tr"
              ? "Gelen kutun otomatik özetlenir, görev ve takvim önerileri çıkarılır. Hesabını bağla ve başla."
              : "Your inbox gets summarized automatically, with task and calendar suggestions extracted. Connect your account and get started."}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============ CONNECT MAIL ============
function ConnectMailPage() {
  const { replace, go } = window.useNav();
  const auth = window.useAuth();
  const toast = window.useToast().toast;
  const copy = window.useCopy();
  const c = copy.connect;

  const [provider, setProvider] = useState("GMAIL");
  const [email, setEmail] = useState(auth.user?.email || "");
  const [displayName, setDisplayName] = useState("");
  const [imapHost, setImapHost] = useState("imap.gmail.com");
  const [imapPort, setImapPort] = useState("993");
  const [imapPassword, setImapPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Auto-fill defaults when provider changes
  useEffect(() => {
    if (provider === "GMAIL") { setImapHost("imap.gmail.com"); setImapPort("993"); }
    if (provider === "ICLOUD") { setImapHost("imap.mail.me.com"); setImapPort("993"); }
    if (provider === "IMAP") { setImapHost("outlook.office365.com"); setImapPort("993"); }
  }, [provider]);

  const connect = async () => {
    setSubmitting(true);
    try {
      const acc = await window.mailmindApi.mailbox.createAccount(auth.tokens?.accessToken, {
        provider, email, displayName: displayName || undefined,
      });
      await window.mailmindApi.mailbox.activateAccount(auth.tokens?.accessToken, acc.id, {
        imapHost, imapPort: Number(imapPort), imapUsername: email, imapPassword,
      });
      toast(c.success);
      replace({ name: "mail", sub: "inbox" });
    } catch (e) {
      toast(e.message || "Hata", { kind: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="public-shell" data-screen-label="Connect Mail">
      <header className="public-nav">
        <button className="brand" onClick={() => go("home")}>
          <span className="brand-logo"><Icon.Sparkles size={15} sw={2.4}/></span>
          <span>MailMind</span>
        </button>
        <nav className="public-nav-links">
          <span className="api-mode-pill">{auth.user?.email}</span>
          <button className="btn btn-ghost" onClick={() => { auth.logout(); replace("home"); }}>
            <Icon.LogOut size={13}/> {copy.nav.logout}
          </button>
        </nav>
      </header>

      <div className="connect-wrap">
        <div className="connect-card">
          <h1><Icon.Mail size={22} style={{verticalAlign:"-4px", marginRight: 6}}/>{c.title}</h1>
          <p className="lead">{c.lead}</p>

          <div style={{fontSize: 11, fontWeight: 600, color: "var(--fg-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8}}>
            {c.pickProvider}
          </div>
          <div className="provider-grid">
            <button className={"provider-card " + (provider === "GMAIL" ? "on" : "")} onClick={() => setProvider("GMAIL")}>
              <span className="ico"><Icon.Mail size={18} sw={2}/></span>
              <span className="em">{c.gmail}</span>
              <span className="sub">{c.gmailDesc}</span>
            </button>
            <button className={"provider-card " + (provider === "ICLOUD" ? "on" : "")} onClick={() => setProvider("ICLOUD")}>
              <span className="ico"><Icon.Mail size={18} sw={2}/></span>
              <span className="em">{c.icloud}</span>
              <span className="sub">{c.icloudDesc}</span>
            </button>
            <button className={"provider-card " + (provider === "IMAP" ? "on" : "")} onClick={() => setProvider("IMAP")}>
              <span className="ico"><Icon.Server size={18} sw={2}/></span>
              <span className="em">{c.imap}</span>
              <span className="sub">{c.imapDesc}</span>
            </button>
          </div>

          <div style={{fontSize: 11, fontWeight: 600, color: "var(--fg-muted)", textTransform: "uppercase", letterSpacing: "0.06em", margin: "16px 0 10px"}}>
            {c.step2}
          </div>

          <div className="form-group">
            <label>{c.emailLabel}</label>
            <input className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="me@gmail.com" />
          </div>
          <div className="form-group">
            <label>{c.displayNameLabel}</label>
            <input className="form-input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Gökhan Güçlü" />
          </div>

          {provider !== "GMAIL" && (
            <>
              <div className="form-row">
                <div className="form-group">
                  <label>{c.imapHost}</label>
                  <input className="form-input" value={imapHost} onChange={(e) => setImapHost(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>{c.imapPort}</label>
                  <input className="form-input" value={imapPort} onChange={(e) => setImapPort(e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label>{c.imapPass}</label>
                <input className="form-input" type="password" value={imapPassword} onChange={(e) => setImapPassword(e.target.value)} placeholder="•••••••••••••" />
              </div>
            </>
          )}

          <div className="connect-tip">
            <Icon.Sparkles size={14}/>
            <span><strong>{c.tip}:</strong> {c.tipText}</span>
          </div>

          <div className="connect-foot">
            <button className="btn btn-ghost" onClick={() => replace({ name: "mail", sub: "inbox" })}>{c.skip}</button>
            <div className="spacer"/>
            <button className="btn btn-primary" onClick={connect} disabled={submitting}>
              {submitting ? c.proceeding : c.connect}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { HomePage, AuthPage, ConnectMailPage });
