/* eslint-disable */
const { useState, useEffect, useMemo, useRef } = React;

// ====================== COMPOSE ======================
function ComposeView() {
  const auth = window.useAuth();
  const copy = window.useCopy();
  const c = copy.composer;
  const { route, replace, go } = window.useNav();
  const toast = window.useToast().toast;
  const prefill = route.params?.prefill || {};

  // Reply/Forward prefill: to ve cc string ya da array gelebilir.
  const __toInit = prefill.to
    ? (Array.isArray(prefill.to) ? prefill.to : String(prefill.to).split(/[,;]+/).map(s => s.trim()).filter(Boolean))
    : [];
  const __ccInit = prefill.cc
    ? (Array.isArray(prefill.cc) ? prefill.cc : String(prefill.cc).split(/[,;]+/).map(s => s.trim()).filter(Boolean))
    : [];
  const [recipients, setRecipients] = useState(__toInit);
  const [toBuf, setToBuf] = useState("");
  const [showCc, setShowCc] = useState(__ccInit.length > 0);
  const [cc, setCc] = useState(__ccInit);
  const [ccBuf, setCcBuf] = useState("");
  const [subject, setSubject] = useState(prefill.subject || "");
  // body = editör innerHTML'i (contentEditable). Düz metin prefill → <br>'li HTML.
  const __initialBody = prefill.bodyHtml
    || (prefill.body
      ? String(prefill.body).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>")
      : "");
  const [body, setBody] = useState(__initialBody);
  const [activeFormats, setActiveFormats] = useState({});
  const [tone, setTone] = useState(0);
  const [draftId, setDraftId] = useState(prefill.draftId || null);
  const [accountId, setAccountId] = useState(prefill.accountId || null);
  const [savedAt, setSavedAt] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [attachments, setAttachments] = useState(prefill.attachments || []);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const editorRef = useRef(null);
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);

  // --- Editör araç çubuğu yardımcıları (contentEditable + execCommand) ---
  const en = copy.lang === "en";
  const refreshFormats = () => {
    try {
      setActiveFormats({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
      });
    } catch (_) {}
  };
  // document.execCommand deprecated olsa da contentEditable'da hâlâ en pratik yol.
  const exec = (cmd, value) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
    setBody(editorRef.current?.innerHTML || "");
    refreshFormats();
  };
  const insertLink = () => {
    const url = window.prompt(en ? "Link URL:" : "Bağlantı URL'i:");
    if (!url) return;
    exec("createLink", url);
  };
  const htmlIsEmpty = (h) => !h || !h.replace(/<br\s*\/?>|&nbsp;|\s/gi, "").length;
  const EMOJIS = ["🙂", "👍", "🙏", "🎉", "✅", "⭐", "❤️", "🔥", "💡", "⚠️", "📅", "📎"];
  const fmtSize = (n) => {
    if (!n && n !== 0) return "";
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(0) + " KB";
    return (n / 1024 / 1024).toFixed(1) + " MB";
  };
  // Per-file ve toplam ek boyutu cap'leri — backend Express JSON limiti
  // 30 MB; base64 şişmesi (~33%) ile birlikte ham toplam 22 MB civarına
  // kalmalı. Gmail (25 MB) ve iCloud (20 MB) SMTP sınırlarına da yakın.
  const MAX_FILE_BYTES = 20 * 1024 * 1024;      // tek dosya
  const MAX_TOTAL_BYTES = 22 * 1024 * 1024;     // tüm ekler toplam

  const onFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    let currentTotal = attachments.reduce((s, a) => s + (a.size || 0), 0);
    for (const f of files) {
      if (f.size > MAX_FILE_BYTES) {
        toast(
          (en ? "File too large (max 20 MB): " : "Dosya çok büyük (en fazla 20 MB): ") + f.name,
          { kind: "error" },
        );
        continue;
      }
      if (currentTotal + f.size > MAX_TOTAL_BYTES) {
        toast(
          en ? "Total attachment size exceeds 22 MB" : "Toplam ek boyutu 22 MB'ı aşıyor",
          { kind: "error" },
        );
        break;
      }
      try {
        const b64 = await new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(String(r.result).split(",")[1] || "");
          r.onerror = rej;
          r.readAsDataURL(f);
        });
        currentTotal += f.size;
        setAttachments(a => [...a, {
          filename: f.name,
          contentType: f.type || "application/octet-stream",
          contentBase64: b64,
          size: f.size,
        }]);
      } catch (_) {
        toast(en ? "Could not read file" : "Dosya okunamadı", { kind: "error" });
      }
    }
  };
  const removeAttachment = (i) => setAttachments(a => a.filter((_, idx) => idx !== i));

  // Pick first active mailbox account
  const { data: accounts } = window.useAsync(() => window.mailmindApi.mailbox.listAccounts(auth.tokens?.accessToken), []);
  useEffect(() => {
    if (!accountId && accounts?.length) setAccountId(accounts.find(a => a.status === "ACTIVE")?.id || accounts[0].id);
  }, [accounts]);

  // Editör başlangıç içeriği (contentEditable, kontrolsüz) + biçim takibi
  useEffect(() => {
    if (editorRef.current && body) editorRef.current.innerHTML = body;
    const onSel = () => refreshFormats();
    document.addEventListener("selectionchange", onSel);
    return () => document.removeEventListener("selectionchange", onSel);
  }, []);

  // Autosave draft (debounce)
  useEffect(() => {
    if (!accountId) return;
    if (!subject && htmlIsEmpty(body) && recipients.length === 0 && attachments.length === 0) return;
    const handle = setTimeout(async () => {
      try {
        const payload = {
          to: recipients, cc, subject,
          bodyText: editorRef.current?.innerText || "",
          bodyHtml: editorRef.current?.innerHTML || body,
          attachments: attachments.map(({ filename, contentType, contentBase64 }) => ({ filename, contentType, contentBase64 })),
        };
        if (draftId) {
          await window.mailmindApi.drafts.update(auth.tokens?.accessToken, accountId, draftId, payload);
        } else {
          const d = await window.mailmindApi.drafts.create(auth.tokens?.accessToken, accountId, payload);
          setDraftId(d.id);
        }
        setSavedAt(new Date());
      } catch (_) {}
    }, 800);
    return () => clearTimeout(handle);
  }, [recipients, cc, subject, body, accountId, attachments]);

  // Emoji açıkken dışarı tıklamada kapat
  useEffect(() => {
    if (!emojiOpen) return;
    const onDoc = () => setEmojiOpen(false);
    const t = setTimeout(() => document.addEventListener("click", onDoc), 0);
    return () => { clearTimeout(t); document.removeEventListener("click", onDoc); };
  }, [emojiOpen]);

  const handleTo = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const v = toBuf.trim().replace(",", "");
      if (v) { setRecipients(r => [...r, v]); setToBuf(""); }
    } else if (e.key === "Backspace" && !toBuf) {
      setRecipients(r => r.slice(0, -1));
    }
  };
  const handleCc = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const v = ccBuf.trim().replace(",", "");
      if (v) { setCc(r => [...r, v]); setCcBuf(""); }
    }
  };

  const send = async () => {
    if (!accountId) return toast("Hesap bulunamadı", { kind: "error" });
    if (recipients.length === 0) return toast(copy.lang === "en" ? "Add at least one recipient" : "En az bir alıcı ekle", { kind: "error" });
    try {
      const html = editorRef.current?.innerHTML || "";
      const text = (editorRef.current?.innerText || "").trim();
      await window.mailmindApi.messages.send(auth.tokens?.accessToken, accountId, {
        to: recipients, cc, subject,
        text: text || undefined,
        html: html || undefined,
        attachments: attachments.map(({ filename, contentType, contentBase64 }) => ({ filename, contentType, contentBase64 })),
      });
      if (draftId) await window.mailmindApi.drafts.remove(auth.tokens?.accessToken, accountId, draftId);
      toast(copy.lang === "en" ? "Reply sent" : "Yanıt gönderildi", { subtitle: subject });
      go({ name: "mail", sub: "inbox" });
    } catch (e) {
      toast(e.message, { kind: "error" });
    }
  };

  // AI ile yaz — kullanıcının editöre (veya konuya) yazdığı serbest metni
  // backend'e (POST /ai/compose) gönderir, dönen konu+gövdeyi forma yazar.
  const askAi = async () => {
    const prompt = ((editorRef.current?.innerText || "").trim() || subject.trim());
    if (prompt.length < 3) {
      return toast(copy.lang === "en"
        ? "Type what you want to write first, then let AI draft it."
        : "Önce ne yazmak istediğini gir, sonra AI taslağı oluştursun.", { kind: "error" });
    }
    const toneMap = ["formal", "friendly", "neutral", "friendly"];
    const lengthMap = ["normal", "normal", "short", "normal"];
    setAiLoading(true);
    try {
      const res = await window.mailmindApi.ai.compose(auth.tokens?.accessToken, {
        prompt,
        language: copy.lang === "en" ? "en" : "tr",
        tone: toneMap[tone] || "neutral",
        length: lengthMap[tone] || "normal",
      });
      if (res?.subject) setSubject(res.subject);
      const html = res?.bodyHtml
        || (res?.bodyText
          ? String(res.bodyText).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>")
          : "");
      if (html && editorRef.current) {
        editorRef.current.innerHTML = html;
        setBody(html);
      }
      toast(copy.lang === "en" ? "AI draft ready" : "AI taslağı hazır");
    } catch (e) {
      toast(e?.message || (copy.lang === "en" ? "AI compose failed" : "AI yazımı başarısız"), { kind: "error" });
    } finally {
      setAiLoading(false);
    }
  };

  const tones = copy.lang === "en"
    ? [{em:"Professional", sub:"Clear & formal"},{em:"Warm", sub:"Friendly"},{em:"Concise", sub:"3 sentences"},{em:"Persuasive", sub:"Action-led"}]
    : [{em:"Profesyonel", sub:"Net ve resmi"},{em:"Sıcak", sub:"Samimi ton"},{em:"Kısa", sub:"Direkt, 3 cümle"},{em:"İkna edici", sub:"Eylem odaklı"}];

  const activeAccount = accounts?.find(a => a.id === accountId);

  return (
    <div className="compose" data-screen-label="Compose">
      <div className="compose-head">
        <button className="btn btn-icon" onClick={() => go({ name: "mail", sub: "inbox" })}><Icon.X size={16}/></button>
        <h1><Icon.FilePen size={15}/> {c.title}</h1>
        <div className="spacer"/>
        <span className="draft-status">
          <span className="dot"></span>{c.draftSaved}{savedAt ? ` · ${Math.max(1, Math.floor((Date.now() - savedAt.getTime())/1000))}s` : ""}
        </span>
        <button className="btn btn-outline"><Icon.Clock size={13}/> {c.sendLater}</button>
        <button className="btn btn-primary" onClick={send}><Icon.Send size={13}/> {c.send}</button>
      </div>

      <div className="compose-body">
        <div className="compose-main">
          {activeAccount && (
            <div className="compose-field">
              <label>{c.account}</label>
              <select className="form-input" value={accountId} onChange={(e) => setAccountId(e.target.value)}
                style={{height: 32, fontSize: 13, background: "transparent", border: 0, padding: "4px 0"}}>
                {(accounts || []).map(a => (
                  <option key={a.id} value={a.id}>{a.email} · {a.provider}</option>
                ))}
              </select>
              <span/>
            </div>
          )}
          <div className="compose-field">
            <label>{c.to}</label>
            <div className="recipient-input">
              {recipients.map((r, i) => (
                <span key={i} className="recipient-chip">
                  {r}
                  <span className="x" onClick={() => setRecipients(rs => rs.filter((_, idx) => idx !== i))}>×</span>
                </span>
              ))}
              <input value={toBuf} onChange={(e) => setToBuf(e.target.value)} onKeyDown={handleTo}
                placeholder={recipients.length ? "" : (copy.lang === "en" ? "ali@company.com" : "ali@firma.com")}
                style={{flex: 1, minWidth: 120}}/>
            </div>
            <button className="btn btn-ghost" style={{padding: "4px 8px", fontSize: 11}} onClick={() => setShowCc(s => !s)}>Cc / Bcc</button>
          </div>
          {showCc && (
            <div className="compose-field">
              <label>{c.cc}</label>
              <div className="recipient-input">
                {cc.map((r, i) => (
                  <span key={i} className="recipient-chip">
                    {r}<span className="x" onClick={() => setCc(rs => rs.filter((_, idx) => idx !== i))}>×</span>
                  </span>
                ))}
                <input value={ccBuf} onChange={(e) => setCcBuf(e.target.value)} onKeyDown={handleCc} placeholder="cc@…" style={{flex:1, minWidth: 120}}/>
              </div>
              <span/>
            </div>
          )}
          <div className="compose-field">
            <label>{c.subject}</label>
            <input className="subject-input" value={subject} onChange={(e) => setSubject(e.target.value)}
                   placeholder={copy.lang === "en" ? "Type a subject…" : "Konu yaz…"}/>
            <span/>
          </div>

          <div ref={editorRef}
               className="compose-editor"
               contentEditable={!aiLoading}
               suppressContentEditableWarning
               role="textbox"
               aria-multiline="true"
               spellCheck
               data-placeholder={c.placeholder}
               onInput={() => setBody(editorRef.current?.innerHTML || "")}
               onKeyUp={refreshFormats}
               onMouseUp={refreshFormats}/>

          {attachments.length > 0 && (
            <div className="compose-attachments">
              {attachments.map((a, i) => (
                <span key={i} className="attach-chip">
                  <Icon.Paperclip size={11}/>
                  <span className="nm">{a.filename}</span>
                  {a.size != null && <span className="size">{fmtSize(a.size)}</span>}
                  <span className="x" onClick={() => removeAttachment(i)}>×</span>
                </span>
              ))}
            </div>
          )}

          {/* Gizli dosya seçiciler */}
          <input ref={fileInputRef} type="file" multiple style={{ display: "none" }}
                 onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }}/>
          <input ref={imageInputRef} type="file" accept="image/*" multiple style={{ display: "none" }}
                 onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }}/>
        </div>

        <aside className="compose-side">
          <div>
            <div className="rail-title" style={{padding: 0, marginBottom: 10}}>
              <Icon.Sparkles size={11} className="accent-ic"/> {c.sideTitle}
            </div>
            <button className="btn btn-accent" style={{width: "100%", justifyContent: "center"}}
                    onClick={askAi} disabled={aiLoading}>
              <Icon.Wand size={14}/> {aiLoading ? (copy.lang === "en" ? "Writing…" : "Yazılıyor…") : c.askAi}
            </button>
          </div>
          <div>
            <div style={{fontSize: 11, fontWeight: 600, color: "var(--fg-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8}}>
              {c.sideToneLbl}
            </div>
            <div className="tone-grid">
              {tones.map((t, i) => (
                <button key={i} className={"tone-card " + (tone === i ? "on" : "")} onClick={() => setTone(i)}>
                  <span className="em">{t.em}</span>
                  <span className="sub">{t.sub}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <div style={{fontSize: 11, fontWeight: 600, color: "var(--fg-muted)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8}}>
              {c.sideRefine}
            </div>
            {[
              { em: copy.lang === "en" ? "Plain language suggested" : "Sade dil önerildi",
                sm: copy.lang === "en" ? "Avg sentence is 22 words — shorten." : "Cümle ortalama 22 kelime — kısalt." },
              { em: copy.lang === "en" ? "Add a call to action" : "Eylem çağrısı ekle",
                sm: copy.lang === "en" ? "Your ask isn't clear. Want a CTA?" : "Yanıt isteğin net değil. CTA önerebilirim." },
              { em: copy.lang === "en" ? "Meeting detected" : "Toplantı tespit edildi",
                sm: copy.lang === "en" ? "Tue 14:00 — add to calendar?" : "Salı 14:00 — takvime ekleyeyim mi?" },
            ].map((h, i) => (
              <div key={i} className="ai-suggestion-row">
                <span className="ic"><Icon.Sparkles size={11}/></span>
                <div className="tx">
                  <div className="em">{h.em}</div>
                  <div className="sm">{h.sm}</div>
                </div>
              </div>
            ))}
          </div>
          <div style={{borderTop: "1px solid var(--border)", paddingTop: 14, fontSize: 11.5, color: "var(--fg-muted)", lineHeight: 1.5}}>
            <strong style={{color: "var(--fg)"}}>{copy.lang === "en" ? "Tip" : "İpucu"}</strong> — {c.hint}
          </div>
        </aside>
      </div>

      <div className="compose-toolbar">
        <button type="button" className={"format-btn " + (activeFormats.bold ? "active" : "")}
                onMouseDown={(e) => e.preventDefault()} onClick={() => exec("bold")}
                title={en ? "Bold (Ctrl+B)" : "Kalın (Ctrl+B)"}><Icon.Bold size={14}/></button>
        <button type="button" className={"format-btn " + (activeFormats.italic ? "active" : "")}
                onMouseDown={(e) => e.preventDefault()} onClick={() => exec("italic")}
                title={en ? "Italic (Ctrl+I)" : "İtalik (Ctrl+I)"}><Icon.Italic size={14}/></button>
        <button type="button" className={"format-btn " + (activeFormats.underline ? "active" : "")}
                onMouseDown={(e) => e.preventDefault()} onClick={() => exec("underline")}
                title={en ? "Underline (Ctrl+U)" : "Altı çizili (Ctrl+U)"}><Icon.Underline size={14}/></button>
        <div className="format-divider"/>
        <button type="button" className="format-btn"
                onMouseDown={(e) => e.preventDefault()} onClick={insertLink}
                title={en ? "Insert link" : "Bağlantı ekle"}><Icon.Link size={14}/></button>
        <button type="button" className="format-btn"
                onMouseDown={(e) => e.preventDefault()} onClick={() => exec("removeFormat")}
                title={en ? "Clear formatting" : "Biçimi temizle"}><Icon.Type size={14}/></button>
        <div className="format-divider"/>
        <button type="button" className="format-btn" title={en ? "Image" : "Görsel"}
                onClick={() => imageInputRef.current?.click()}><Icon.Image size={14}/></button>
        <button type="button" className="format-btn" title={en ? "Attach file" : "Dosya ekle"}
                onClick={() => fileInputRef.current?.click()}><Icon.Paperclip size={14}/></button>
        <div className="format-divider"/>
        <span style={{ position: "relative", display: "inline-flex" }}>
          <button type="button" className="format-btn" title="Emoji"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setEmojiOpen(o => !o)}><Icon.Smile size={14}/></button>
          {emojiOpen && (
            <div className="emoji-pop">
              {EMOJIS.map(em => (
                <button type="button" key={em} className="emoji-btn"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => { exec("insertText", em); setEmojiOpen(false); }}>{em}</button>
              ))}
            </div>
          )}
        </span>
        <div style={{flex: 1}}/>
      </div>
    </div>
  );
}

// ====================== PROPOSALS ======================
function ProposalsView() {
  const auth = window.useAuth();
  const copy = window.useCopy();
  const c = copy.proposals;
  const toast = window.useToast().toast;
  const { go } = window.useNav();
  const [filter, setFilter] = useState("all");
  const [picks, setPicks] = useState({});
  const [reclassifying, setReclassifying] = useState(false);

  const { data, reload } = window.useAsync(() => window.mailmindApi.proposals.list(auth.tokens?.accessToken), []);
  const { data: stats } = window.useAsync(() => window.mailmindApi.proposals.count(auth.tokens?.accessToken), []);

  const tasksP = data?.tasks || [];
  const eventsP = data?.calendarEvents || [];
  const remindersP = data?.reminders || [];

  // Combined typed list — show all in the same scroll
  const all = useMemo(() => {
    const aux = [];
    tasksP.forEach(t => aux.push({ kind: "task", item: t }));
    eventsP.forEach(e => aux.push({ kind: "calendar-event", item: e }));
    remindersP.forEach(r => aux.push({ kind: "reminder", item: r }));
    return aux.filter(x => filter === "all"
      || (filter === "tasks" && x.kind === "task")
      || (filter === "events" && x.kind === "calendar-event")
      || (filter === "reminders" && x.kind === "reminder"));
  }, [tasksP, eventsP, remindersP, filter]);

  const approve = async (kind, item) => {
    await window.mailmindApi.proposals.approve(auth.tokens?.accessToken, kind, item.id);
    toast(copy.lang === "en" ? "Approved" : "Onaylandı", { subtitle: item.title });
    reload();
  };
  const reject = async (kind, item) => {
    await window.mailmindApi.proposals.reject(auth.tokens?.accessToken, kind, item.id);
    reload();
  };

  const reclassifyAll = async () => {
    if (reclassifying) return;
    const isEn = copy.lang === "en";
    const confirmMsg = isEn
      ? "Re-classify ALL emails, including your manual category edits?\n\nYour manual edits will be overwritten by the AI model."
      : "TÜM mailleri yeniden sınıflandırılsın mı? (Elle kategori düzenlemeleri de dahil)\n\nManuel düzeltmelerin AI modelinin tahminleriyle değiştirilecek.";
    if (!window.confirm(confirmMsg)) return;

    setReclassifying(true);
    toast(isEn ? "Re-classifying all emails…" : "Tüm mailler yeniden sınıflandırılıyor…", {
      subtitle: isEn ? "This may take 1–3 minutes." : "Bu işlem 1–3 dakika sürebilir.",
    });
    try {
      const res = await window.mailmindApi.messages.reclassifyAll(auth.tokens?.accessToken, true);
      const secs = Math.round((res?.durationMs ?? 0) / 1000);
      toast(isEn ? "Re-classification complete" : "Yeniden sınıflandırma tamamlandı", {
        subtitle: isEn
          ? `${res.classified}/${res.total} updated · ${res.skipped} skipped · ${res.failed} failed · ${secs}s`
          : `${res.classified}/${res.total} güncellendi · ${res.skipped} atlandı · ${res.failed} başarısız · ${secs}sn`,
      });
    } catch (err) {
      toast(isEn ? "Re-classification failed" : "Yeniden sınıflandırma başarısız", {
        subtitle: String(err?.message ?? err),
      });
    } finally {
      setReclassifying(false);
    }
  };

  return (
    <div className="proposals" data-screen-label="Mail / Proposals">
      <div className="proposals-head">
        <h1><Icon.Sparkles size={20} style={{color:"var(--accent)"}}/>{c.title}</h1>
        <span className="ai-pill">{all.length} {copy.lang === "en" ? "drafts" : "öneri"}</span>
        <p className="lead">{c.lead}</p>
        <button className="btn btn-outline" onClick={reload}><Icon.RefreshCw size={13}/> {copy.common.refresh}</button>
        <button
          className="btn btn-outline"
          onClick={reclassifyAll}
          disabled={reclassifying}
          title={c.reclassifyHint}
        >
          <Icon.Sparkles size={13}/> {reclassifying ? c.reclassifyRunning : c.reclassifyBtn}
        </button>
      </div>

      <div className="filter-tabs" style={{borderBottom: "1px solid var(--border)", padding: "10px 24px"}}>
        {[
          { k: "all", label: c.filterAll, n: tasksP.length + eventsP.length + remindersP.length },
          { k: "tasks", label: c.filterTasks, n: tasksP.length },
          { k: "events", label: c.filterEvents, n: eventsP.length },
          { k: "reminders", label: c.filterReminders, n: remindersP.length },
        ].map(t => (
          <button key={t.k} className={"filter-tab " + (filter === t.k ? "active" : "")} onClick={() => setFilter(t.k)}>
            {t.label}<span className="ct">{t.n}</span>
          </button>
        ))}
      </div>

      <div className="proposals-body">
        <div className="proposals-list">
          {all.length === 0 && (
            <div className="empty-state" style={{padding: 48}}>
              <div className="ic" style={{background: "var(--success-soft)", color: "var(--success)"}}><Icon.Check size={22} sw={2.5}/></div>
              <div className="em">{c.empty}</div>
              <div className="sub">{c.emptyLead}</div>
            </div>
          )}
          {all.map(({ kind, item }) => (
            <ProposalCard key={`${kind}-${item.id}`} kind={kind} item={item} copy={copy}
              picked={picks[item.id] || 0}
              onPick={(v) => setPicks(s => ({ ...s, [item.id]: v }))}
              onApprove={() => approve(kind, item)}
              onReject={() => reject(kind, item)}
              onEdit={() => go({ name: "mail", sub: "compose", params: { prefill: { subject: item.title, body: item.notes || "" } } })}
            />
          ))}
        </div>

        <aside className="proposals-side">
          <div>
            <div className="rail-title" style={{padding: 0, marginBottom: 10}}>
              <Icon.ChartLine size={11}/> {c.sideTitle}
            </div>
            <div className="side-stat-row">
              <div className="side-stat">
                <span className="side-stat-num">{stats?.total ?? 0}</span>
                <span className="side-stat-lbl">{c.statsOpen}</span>
              </div>
              <div className="side-stat">
                <span className="side-stat-num">17</span>
                <span className="side-stat-lbl">{c.statsApproved}</span>
              </div>
            </div>
          </div>
          <div>
            <div style={{display: "flex", alignItems: "baseline", gap: 6, marginBottom: 8}}>
              <span className="side-stat-num" style={{fontSize: 22}}>42</span>
              <span className="side-stat-lbl">{c.statsSaved}</span>
            </div>
            <div className="spark">
              {[40, 65, 30, 80, 55, 90, 70].map((v, i) => (
                <div key={i} className={"spark-bar " + (v > 75 ? "hi" : "")} style={{height: v + "%"}}/>
              ))}
            </div>
            <div style={{display: "flex", justifyContent: "space-between", fontFamily: "var(--font-mono)", fontSize: 10.5, color: "var(--fg-subtle)", marginTop: 6}}>
              {(copy.calendar.weekdays || []).map(w => <span key={w}>{w}</span>)}
            </div>
          </div>
          <div style={{borderTop: "1px solid var(--border)", paddingTop: 16}}>
            <div className="rail-title" style={{padding: 0, marginBottom: 10}}>
              <Icon.Sparkles size={11} className="accent-ic"/> {c.improveTitle}
            </div>
            <div style={{fontSize: 12.5, lineHeight: 1.6, color: "var(--fg-muted)", marginBottom: 12}}>
              {c.improveLead}
            </div>
            <button className="btn btn-outline" style={{width: "100%", justifyContent: "center"}}>
              <Icon.Settings size={13}/> {c.trainBtn}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

function ProposalCard({ kind, item, copy, picked, onPick, onApprove, onReject, onEdit }) {
  const c = copy.proposals;
  const kindLabel = kind === "task" ? copy.nav.tasks : kind === "reminder" ? copy.nav.reminders : copy.nav.calendar;
  const kindIcon = kind === "task" ? <Icon.ListTodo size={11}/> : kind === "reminder" ? <Icon.Bell size={11}/> : <Icon.Calendar size={11}/>;
  const due = kind === "task" ? item.dueAt : kind === "reminder" ? item.fireAt : item.startAt;
  const confidence = item.confidence != null ? Math.round(item.confidence * 100) : null;

  return (
    <div className="proposal-card" data-comment-anchor={`proposal-${item.id}`}>
      <div className="ph">
        <span className="tag tag-ai"><Icon.Sparkles size={9}/> AI</span>
        <span>{kindIcon} {kindLabel}</span>
        <span className="sep">·</span>
        <span style={{flex: 1}}>{item.title}</span>
        <span style={{color: "var(--fg-subtle)", fontFamily: "var(--font-mono)", fontSize: 11}}>
          {due ? new Date(due).toLocaleString() : ""}
        </span>
      </div>
      <h3>{item.title}</h3>
      {item.notes && <div className="ctx">{item.notes}</div>}

      <div className="proposal-suggestion">
        <pre style={{margin: 0, fontFamily: "inherit", whiteSpace: "pre-wrap"}}>
          {kind === "task"
            ? (copy.lang === "en"
                ? `Create task: "${item.title}".\nDue ${due ? new Date(due).toLocaleString() : "—"}.\nPriority ${item.priority}.`
                : `Görev oluştur: "${item.title}".\nSon ${due ? new Date(due).toLocaleString() : "—"}.\nÖncelik ${item.priority}.`)
            : kind === "reminder"
            ? (copy.lang === "en"
                ? `Add reminder: "${item.title}" at ${due ? new Date(due).toLocaleString() : "—"}.`
                : `Anımsatıcı ekle: "${item.title}" ${due ? new Date(due).toLocaleString() : ""}.`)
            : (copy.lang === "en"
                ? `Add to calendar: "${item.title}" — ${due ? new Date(due).toLocaleString() : ""} (${item.location || "no location"}).`
                : `Takvime ekle: "${item.title}" — ${due ? new Date(due).toLocaleString() : ""} (${item.location || "yer yok"}).`)}
        </pre>
      </div>

      <div className="proposal-actions">
        <span style={{fontSize: 11, color: "var(--fg-muted)"}}>
          {confidence != null && `${confidence}% ${c.confidence}`}
        </span>
        <div className="spacer"/>
        <button className="btn btn-outline" onClick={onReject}><Icon.X size={13}/> {copy.common.reject}</button>
        <button className="btn btn-outline" onClick={onEdit}><Icon.FilePen size={13}/> {copy.common.edit}</button>
        <button className="btn btn-primary" onClick={onApprove}>
          <Icon.Check size={13} sw={2.5}/> {copy.common.approve}
        </button>
      </div>
    </div>
  );
}

Object.assign(window, { ComposeView, ProposalsView, ProposalCard });
