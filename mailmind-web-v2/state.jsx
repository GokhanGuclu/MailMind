/* eslint-disable */
/**
 * Tiny store + hooks. No react-router needed — we keep route as state.
 * Public API:
 *   useAuth() → { user, tokens, login, register, logout, loading, error }
 *   useNav()  → { route, params, go, goBack }
 *   useUI()   → { lang, theme, variant, density, set… }
 *   useNotifier() → { toast(msg) }
 */

const { createContext, useContext, useState, useEffect, useCallback, useRef } = React;

// ============ Cookie helpers (tema + dil kalıcılığı) ============
function __getCookie(name) {
  const m = document.cookie.match(new RegExp("(?:^|;\\s*)" + name + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : null;
}
function __setCookie(name, value, days = 365) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${days * 86400}; SameSite=Lax`;
}

// ============ NAV ============
// URL-tabanlı yönlendirme (History API). Yollar mailmind-web ile birebir aynı.
// Route examples:
//   { name: 'home' }                                  → /home
//   { name: 'login' } | { name: 'register' }          → /login, /register
//   { name: 'connect' }                               → /connect-email
//   { name: 'mail', sub: 'inbox' | 'starred' | ... ,  → /mail, /mail/yildizlilar, ...
//     params?: { messageId?, draftId?, prefill? } }

const NavCtx = createContext(null);

// mail alt-rotaları ↔ URL slug eşlemesi (mailmind-web ile aynı slug'lar)
const MAIL_SUB_TO_SLUG = {
  inbox: "", starred: "yildizlilar", dashboard: "pano", calendar: "takvim",
  spam: "spam", sent: "gonderilen", drafts: "taslaklar", trash: "cop-kutusu",
  proposals: "oneriler", reminders: "animsaticilar", tasks: "gorevler",
  stats: "ai-istatistik", accounts: "hesaplar", settings: "ayarlar", compose: "new",
};
const MAIL_SLUG_TO_SUB = Object.fromEntries(
  Object.entries(MAIL_SUB_TO_SLUG).filter(([, v]) => v).map(([k, v]) => [v, k]),
);

function routeToPath(route) {
  const r = typeof route === "string" ? { name: route } : (route || { name: "home" });
  if (r.name === "login") return "/login";
  if (r.name === "register") return "/register";
  if (r.name === "connect") return "/connect-email";
  if (r.name === "mail") {
    const slug = MAIL_SUB_TO_SLUG[r.sub] ?? "";
    const path = slug ? `/mail/${slug}` : "/mail";
    const qs = new URLSearchParams();
    if (r.params?.messageId) qs.set("mid", r.params.messageId);
    if (r.params?.draftId) qs.set("draftId", r.params.draftId);
    if (r.params?.q) qs.set("q", r.params.q);
    const s = qs.toString();
    return s ? `${path}?${s}` : path;
  }
  return "/home";
}

function pathToRoute(pathname, search) {
  const qs = new URLSearchParams(search || "");
  const segs = (pathname || "/").replace(/\/+$/, "").split("/").filter(Boolean);
  const head = segs[0] || "home";
  if (head === "login") return { name: "login" };
  if (head === "register") return { name: "register" };
  if (head === "connect-email") return { name: "connect" };
  if (head === "mail") {
    const slug = segs[1] || "";
    const sub = slug ? (MAIL_SLUG_TO_SUB[slug] || "inbox") : "inbox";
    const params = {};
    if (qs.get("mid")) params.messageId = qs.get("mid");
    if (qs.get("draftId")) params.draftId = qs.get("draftId");
    if (qs.get("q")) params.q = qs.get("q");
    return { name: "mail", sub, params };
  }
  return { name: "home" };
}

function NavProvider({ children }) {
  const [route, setRoute] = useState(() => pathToRoute(window.location.pathname, window.location.search));

  useEffect(() => {
    // "/" → "/home" normalizasyonu
    if (window.location.pathname === "/" || window.location.pathname === "") {
      window.history.replaceState({}, "", "/home");
    }
    const onPop = () => setRoute(pathToRoute(window.location.pathname, window.location.search));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const go = useCallback((next) => {
    const r = typeof next === "string" ? { name: next } : next;
    window.history.pushState({}, "", routeToPath(r));
    setRoute(r);
    window.scrollTo(0, 0);
  }, []);
  const replace = useCallback((next) => {
    const r = typeof next === "string" ? { name: next } : next;
    window.history.replaceState({}, "", routeToPath(r));
    setRoute(r);
  }, []);
  const goBack = useCallback(() => { window.history.back(); }, []);

  const value = { route, params: route.params || {}, go, replace, goBack };
  return React.createElement(NavCtx.Provider, { value }, children);
}
function useNav() { return useContext(NavCtx); }

// ============ AUTH ============
const AuthCtx = createContext(null);

function AuthProvider({ children }) {
  // localStorage'dan senkron hidrasyon — ilk render'da token hazır olsun ki
  // deep-link (örn. /mail/pano) yenilemede login'e atmasın.
  const __stored = window.mailmindAuthStore?.load();
  const [user, setUser] = useState(() => __stored?.user || null);
  const [tokens, setTokens] = useState(() => __stored?.tokens || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const persist = (next) => window.mailmindAuthStore?.save(next);

  // api.js 401'de otomatik token yeniler → React state'i de senkronla.
  useEffect(() => {
    const onRefreshed = (e) => {
      if (e.detail?.tokens) setTokens(e.detail.tokens);
      if (e.detail?.user) setUser(e.detail.user);
    };
    const onExpired = () => { setTokens(null); setUser(null); };
    window.addEventListener("mailmind:tokensRefreshed", onRefreshed);
    window.addEventListener("mailmind:authExpired", onExpired);
    return () => {
      window.removeEventListener("mailmind:tokensRefreshed", onRefreshed);
      window.removeEventListener("mailmind:authExpired", onExpired);
    };
  }, []);

  const login = useCallback(async (email, password) => {
    setLoading(true); setError(null);
    try {
      const tk = await window.mailmindApi.auth.login(email, password);
      const me = await window.mailmindApi.auth.me(tk.accessToken);
      setTokens(tk); setUser(me);
      persist({ tokens: tk, user: me });
      return true;
    } catch (e) {
      setError(e?.message || "Giriş başarısız");
      return false;
    } finally { setLoading(false); }
  }, []);

  const register = useCallback(async (email, password) => {
    setLoading(true); setError(null);
    try {
      const tk = await window.mailmindApi.auth.register(email, password);
      const me = await window.mailmindApi.auth.me(tk.accessToken);
      setTokens(tk); setUser(me);
      persist({ tokens: tk, user: me });
      return true;
    } catch (e) {
      setError(e?.message || "Kayıt başarısız");
      return false;
    } finally { setLoading(false); }
  }, []);

  const logout = useCallback(async () => {
    try { await window.mailmindApi.auth.logout(tokens?.refreshToken || ""); } catch (_) {}
    setTokens(null); setUser(null);
    persist(null);
  }, [tokens]);

  const value = { user, tokens, loading, error, login, register, logout, isAuthed: !!tokens };
  return React.createElement(AuthCtx.Provider, { value }, children);
}
function useAuth() { return useContext(AuthCtx); }

// ============ UI ============
const UICtx = createContext(null);

function UIProvider({ children }) {
  // Tema ve dil çerezden okunur/yazılır → oturumlar arası kalıcı.
  const [lang, setLang] = useState(() => __getCookie("mm_lang") || "tr");
  const [theme, setTheme] = useState(() => __getCookie("mm_theme") || "light");
  const [variant, setVariant] = useState("onyx");
  const [density, setDensity] = useState("normal");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.setAttribute("data-variant", variant);
    document.body.setAttribute("data-density", density);
    document.documentElement.setAttribute("lang", lang);
    __setCookie("mm_lang", lang);
    __setCookie("mm_theme", theme);
  }, [theme, variant, density, lang]);

  const value = { lang, theme, variant, density, setLang, setTheme, setVariant, setDensity };
  return React.createElement(UICtx.Provider, { value }, children);
}
function useUI() { return useContext(UICtx); }

// ============ TOAST ============
const ToastCtx = createContext(null);

function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);
  const toast = useCallback((msg, opts = {}) => {
    const id = ++idRef.current;
    setToasts(t => [...t, { id, msg, kind: opts.kind || "info", subtitle: opts.subtitle }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), opts.duration || 2800);
  }, []);
  const value = { toast };
  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div style={{
        position: "fixed", bottom: 20, left: "50%", transform: "translateX(-50%)",
        display: "flex", flexDirection: "column", gap: 8, zIndex: 200,
        pointerEvents: "none", alignItems: "center",
      }}>
        {toasts.map(t => (
          <div key={t.id} style={{
            background: "var(--bg-elev)", border: "1px solid var(--border)",
            padding: "10px 16px", borderRadius: 12,
            boxShadow: "var(--shadow-lg)",
            display: "flex", alignItems: "center", gap: 10,
            fontSize: 13, color: "var(--fg)",
            pointerEvents: "auto",
            animation: "mm-toast-in 0.16s ease-out",
          }}>
            <Icon.Check size={14} sw={2.5} style={{ color: t.kind === "error" ? "var(--danger)" : "var(--success)" }} />
            <span>{t.msg}{t.subtitle && (
              <span style={{ color: "var(--fg-muted)" }}> · {t.subtitle}</span>
            )}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
function useToast() { return useContext(ToastCtx); }

// ============ Hook: getCopy ============
function useCopy() {
  const { lang } = useUI();
  return window.MM_COPY[lang];
}

// ============ Hook: useAsync ============
// Loads a value once whenever deps change.
function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  useEffect(() => {
    let cancelled = false;
    setState(s => ({ ...s, loading: true, error: null }));
    fn().then(
      (data) => { if (!cancelled) setState({ data, loading: false, error: null }); },
      (error) => { if (!cancelled) setState({ data: null, loading: false, error }); },
    );
    return () => { cancelled = true; };
  }, deps);
  const reload = useCallback(() => {
    let cancelled = false;
    setState(s => ({ ...s, loading: true }));
    fn().then(
      (data) => { if (!cancelled) setState({ data, loading: false, error: null }); },
      (error) => { if (!cancelled) setState({ data: null, loading: false, error }); },
    );
    return () => { cancelled = true; };
  }, deps);
  return { ...state, reload };
}

Object.assign(window, {
  NavProvider, AuthProvider, UIProvider, ToastProvider,
  useNav, useAuth, useUI, useToast, useCopy, useAsync,
});
