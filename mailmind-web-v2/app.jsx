/* eslint-disable */
const { useState, useEffect } = React;

// Tweaks defaults (persisted via EDITMODE block)
// Not: tema ve dil artık UIProvider'da çerezle saklanır; burada tutulmaz.
const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "variant": "onyx",
  "density": "normal"
}/*EDITMODE-END*/;

function Root() {
  return (
    <window.UIProvider>
      <window.NavProvider>
        <window.AuthProvider>
          <window.ToastProvider>
            <App/>
          </window.ToastProvider>
        </window.AuthProvider>
      </window.NavProvider>
    </window.UIProvider>
  );
}

function App() {
  const { route, replace } = window.useNav();
  const auth = window.useAuth();
  const ui = window.useUI();
  const [tw, setTweak] = window.useTweaks(TWEAK_DEFAULTS);

  // Sync Tweaks → UI (one-way; Settings page also writes via ui.setX)
  // Tema/dil hariç — onlar UIProvider'da çerezle yönetilir.
  useEffect(() => {
    ui.setVariant(tw.variant);
    ui.setDensity(tw.density);
  }, [tw.variant, tw.density]);

  // Auth-guarded redirects
  useEffect(() => {
    const isMail = route.name === "mail";
    const isConnect = route.name === "connect";
    if ((isMail || isConnect) && !auth.tokens) {
      replace({ name: "login" });
    }
  }, [route.name, auth.tokens]);

  // Keyboard shortcuts: only when authed & in mail
  useEffect(() => {
    if (!auth.tokens) return;
    let buf = "";
    let bufTimer = null;
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      buf += (e.key || "").toLowerCase();
      if (buf.endsWith("gi")) replace({ name: "mail", sub: "inbox" });
      if (buf.endsWith("gp")) replace({ name: "mail", sub: "proposals" });
      if (buf.endsWith("gd")) replace({ name: "mail", sub: "dashboard" });
      if (buf.endsWith("gs")) replace({ name: "mail", sub: "starred" });
      if (buf.endsWith("gt")) replace({ name: "mail", sub: "tasks" });
      clearTimeout(bufTimer);
      bufTimer = setTimeout(() => buf = "", 800);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [auth.tokens]);

  // Pick view
  let page = null;
  if (route.name === "home") page = <window.HomePage/>;
  else if (route.name === "login") page = <window.AuthPage mode="login"/>;
  else if (route.name === "register") page = <window.AuthPage mode="register"/>;
  else if (route.name === "connect") page = <window.ConnectMailPage/>;
  else if (route.name === "mail") page = <window.MailShell/>;
  else page = <window.HomePage/>;

  return (
    <>
      {page}
      <PrototypeTweaks tweaks={tw} setTweak={setTweak}/>
    </>
  );
}

function PrototypeTweaks({ tweaks, setTweak }) {
  const ui = window.useUI();
  return (
    <window.TweaksPanel title="MailMind · Tweaks">
      <window.TweakSection label="Görünüm"/>
      <window.TweakRadio label="Varyant" value={tweaks.variant}
        onChange={(v) => setTweak("variant", v)}
        options={[{ value: "onyx", label: "Onyx" }, { value: "mist", label: "Mist" }]}/>
      <window.TweakRadio label="Tema" value={ui.theme}
        onChange={(v) => ui.setTheme(v)}
        options={[{ value: "light", label: "Açık" }, { value: "dark", label: "Koyu" }]}/>
      <window.TweakRadio label="Dil" value={ui.lang}
        onChange={(v) => ui.setLang(v)}
        options={[{ value: "tr", label: "TR" }, { value: "en", label: "EN" }]}/>

      <window.TweakSection label="Liste"/>
      <window.TweakSelect label="Yoğunluk" value={tweaks.density}
        onChange={(v) => setTweak("density", v)}
        options={[
          { value: "compact", label: "Sıkı" },
          { value: "normal", label: "Normal" },
          { value: "comfortable", label: "Konforlu" },
        ]}/>
    </window.TweaksPanel>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<Root/>);
