/* eslint-disable */
const { useState, useEffect, useMemo } = React;

// Türk resmi/ulusal özel günleri (her yıl tekrarlanır). month 0-indexli.
const TR_SPECIAL_DAYS = [
  { month: 0, day: 1, tr: "Yılbaşı", en: "New Year's Day",
    descTr: "Gregoryen takvimine göre yeni yılın ilk günü; resmi tatil.",
    descEn: "First day of the year; public holiday." },
  { month: 3, day: 23, tr: "23 Nisan Ulusal Egemenlik ve Çocuk Bayramı", en: "National Sovereignty and Children's Day",
    descTr: "TBMM'nin açılışının yıldönümü; çocuklara armağan edilmiş ulusal bayram, resmi tatil.",
    descEn: "Anniversary of the opening of the Grand National Assembly; dedicated to children." },
  { month: 4, day: 1, tr: "Emek ve Dayanışma Günü", en: "Labour and Solidarity Day",
    descTr: "Uluslararası İşçi Bayramı; resmi tatil.",
    descEn: "International Workers' Day; public holiday." },
  { month: 4, day: 19, tr: "19 Mayıs Atatürk'ü Anma, Gençlik ve Spor Bayramı", en: "Commemoration of Atatürk, Youth and Sports Day",
    descTr: "Atatürk'ün Samsun'a çıkışının ve milli mücadelenin başlangıcının yıldönümü; resmi tatil.",
    descEn: "Anniversary of Atatürk's arrival in Samsun and the start of the national struggle." },
  { month: 6, day: 15, tr: "15 Temmuz Demokrasi ve Milli Birlik Günü", en: "Democracy and National Unity Day",
    descTr: "15 Temmuz 2016'da demokrasiye sahip çıkılmasının anıldığı resmi tatil.",
    descEn: "Public holiday commemorating the events of 15 July 2016." },
  { month: 7, day: 30, tr: "30 Ağustos Zafer Bayramı", en: "Victory Day",
    descTr: "Büyük Taarruz'un ardından 30 Ağustos 1922'de kazanılan zaferin kutlandığı ulusal bayram; resmi tatil.",
    descEn: "National holiday marking the decisive victory of 30 August 1922." },
  { month: 9, day: 29, tr: "Cumhuriyet Bayramı", en: "Republic Day",
    descTr: "Türkiye Cumhuriyeti'nin ilan edilişinin yıldönümü; resmi tatil.",
    descEn: "Anniversary of the proclamation of the Republic of Turkey." },
  { month: 10, day: 10, tr: "10 Kasım Atatürk'ü Anma Günü", en: "Commemoration of Atatürk",
    descTr: "Mustafa Kemal Atatürk'ün vefatının yıldönümü; tüm yurtta saygı duruşu ve anma törenleriyle anılır.",
    descEn: "Anniversary of the passing of Mustafa Kemal Atatürk." },
];
function specialDayFor(date) {
  return TR_SPECIAL_DAYS.find(s => s.month === date.getMonth() && s.day === date.getDate()) || null;
}

// RFC5545 RRULE — görünür pencereye düşen tekrarları üretir.
// Desteklenen: FREQ=DAILY|WEEKLY|MONTHLY|YEARLY, INTERVAL, BYDAY (sadece WEEKLY),
// COUNT, UNTIL. Edge case'ler (BYMONTHDAY vs.) baz tarihi koruyarak yine işler.
const RRULE_WD = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
function parseRrule(rrule) {
  if (!rrule) return null;
  const out = {};
  rrule.replace(/^RRULE:/i, "").split(";").forEach(p => {
    const [k, v] = p.split("=");
    if (k && v) out[k.toUpperCase()] = v;
  });
  if (!out.FREQ) return null;
  const r = {
    freq: out.FREQ.toUpperCase(),
    interval: Math.max(1, parseInt(out.INTERVAL || "1", 10)),
    count: out.COUNT ? parseInt(out.COUNT, 10) : null,
    until: null,
    byday: null,
  };
  if (out.UNTIL) {
    // 20260901T000000Z veya 20260901
    const u = out.UNTIL.replace(/[-:]/g, "");
    const Y = +u.slice(0, 4), M = +u.slice(4, 6) - 1, D = +u.slice(6, 8);
    r.until = new Date(Date.UTC(Y, M, D, 23, 59, 59));
  }
  if (out.BYDAY) {
    r.byday = out.BYDAY.split(",").map(s => RRULE_WD[s.slice(-2).toUpperCase()]).filter(n => n != null);
  }
  return r;
}
function* expandRrule(startAt, rrule, windowStart, windowEnd) {
  const r = parseRrule(rrule);
  if (!r) { yield startAt; return; }
  const startMs = startAt.getTime();
  const winStart = windowStart.getTime();
  const winEnd = windowEnd.getTime();
  const SAFETY = 500; // sonsuz döngüye karşı
  let produced = 0;

  if (r.freq === "WEEKLY") {
    // BYDAY yoksa startAt'in haftagününü kullan
    const days = r.byday && r.byday.length ? r.byday : [startAt.getDay()];
    // İlk hafta başlangıcı: startAt'in haftasının Pazar'ı
    const baseWeek = new Date(startAt);
    baseWeek.setHours(0, 0, 0, 0);
    baseWeek.setDate(baseWeek.getDate() - baseWeek.getDay());
    let week = 0;
    while (week < SAFETY) {
      const weekStart = new Date(baseWeek);
      weekStart.setDate(weekStart.getDate() + week * 7 * r.interval);
      if (weekStart.getTime() > winEnd) break;
      for (const wd of days) {
        const occ = new Date(weekStart);
        occ.setDate(occ.getDate() + wd);
        occ.setHours(startAt.getHours(), startAt.getMinutes(), startAt.getSeconds(), 0);
        if (occ.getTime() < startMs) continue;
        if (r.until && occ.getTime() > r.until.getTime()) return;
        if (r.count != null && produced >= r.count) return;
        produced++;
        if (occ.getTime() >= winStart && occ.getTime() <= winEnd) yield occ;
      }
      week++;
    }
    return;
  }

  // DAILY / MONTHLY / YEARLY: startAt'i adım adım ilerlet
  const step = (d) => {
    const n = new Date(d);
    if (r.freq === "DAILY") n.setDate(n.getDate() + r.interval);
    else if (r.freq === "MONTHLY") n.setMonth(n.getMonth() + r.interval);
    else if (r.freq === "YEARLY") n.setFullYear(n.getFullYear() + r.interval);
    else n.setDate(n.getDate() + r.interval); // bilinmeyen → günlük
    return n;
  };
  let cur = new Date(startAt);
  while (produced < SAFETY) {
    if (cur.getTime() > winEnd) break;
    if (r.until && cur.getTime() > r.until.getTime()) break;
    if (r.count != null && produced >= r.count) break;
    if (cur.getTime() >= winStart) yield new Date(cur);
    produced++;
    cur = step(cur);
  }
}

// ====================== CALENDAR ======================
function CalendarPage() {
  const auth = window.useAuth();
  const copy = window.useCopy();
  const c = copy.calendar;
  const toast = window.useToast().toast;
  const [cursor, setCursor] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(new Date());
  // Etkinlik modalı: null = kapalı, { mode: 'create'|'edit', event?: ... } = açık
  const [eventModal, setEventModal] = useState(null);

  const { data, reload } = window.useAsync(() => window.mailmindApi.calendar.list(auth.tokens?.accessToken), []);
  const events = data || [];

  const removeEvent = async (e) => {
    if (!window.confirm(copy.lang === "en" ? "Delete this event?" : "Bu etkinlik silinsin mi?")) return;
    try {
      await window.mailmindApi.calendar.remove(auth.tokens?.accessToken, e.id);
      toast(copy.lang === "en" ? "Deleted" : "Silindi");
      reload();
    } catch (err) {
      toast(err.message, { kind: "error" });
    }
  };

  const reject = async (e) => {
    try {
      await window.mailmindApi.proposals.reject(auth.tokens?.accessToken, "calendar-event", e.id);
      toast(copy.lang === "en" ? "Rejected" : "Reddedildi");
      reload();
    } catch (err) {
      toast(err.message, { kind: "error" });
    }
  };

  const today = new Date();
  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  // First day of month and total days
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  // weekday Mon=0 .. Sun=6
  let startWeekday = (firstDay.getDay() + 6) % 7;

  const cells = useMemo(() => {
    const arr = [];
    // Prev month tail
    const prevLast = new Date(year, month, 0).getDate();
    for (let i = startWeekday - 1; i >= 0; i--) {
      arr.push({ date: new Date(year, month - 1, prevLast - i), muted: true });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      arr.push({ date: new Date(year, month, d), muted: false });
    }
    while (arr.length % 7 !== 0 || arr.length < 42) {
      const last = arr[arr.length - 1].date;
      const next = new Date(last); next.setDate(next.getDate() + 1);
      arr.push({ date: next, muted: next.getMonth() !== month });
    }
    return arr;
  }, [year, month, startWeekday, daysInMonth]);

  const eventsByDay = useMemo(() => {
    const map = {};
    // Görünür pencere: ızgaranın ilk hücresinden son hücresine kadar.
    // cells değişkeni henüz oluşturulmuş olmayabilir → ay başı/sonu ± 1 hafta
    // marjıyla aynı sonucu üret.
    const winStart = new Date(year, month, 1);
    winStart.setDate(winStart.getDate() - 7);
    winStart.setHours(0, 0, 0, 0);
    const winEnd = new Date(year, month + 1, 0);
    winEnd.setDate(winEnd.getDate() + 14);
    winEnd.setHours(23, 59, 59, 999);

    events.forEach(e => {
      const startAt = new Date(e.startAt);
      if (e.rrule) {
        for (const occ of expandRrule(startAt, e.rrule, winStart, winEnd)) {
          // Görüntüleme için startAt'i o oluşuma çek; ama düzenleme/silme
          // her zaman MASTER kayda gitsin → orijinal startAt'i sakla.
          const occEvent = {
            ...e,
            startAt: occ.toISOString(),
            _isRecurrence: true,
            _masterStartAt: e.startAt,
          };
          const key = occ.toDateString();
          (map[key] = map[key] || []).push(occEvent);
        }
      } else {
        const key = startAt.toDateString();
        (map[key] = map[key] || []).push(e);
      }
    });
    return map;
  }, [events, year, month]);

  const dayEvents = eventsByDay[selectedDay.toDateString()] || [];

  const approve = async (e) => {
    await window.mailmindApi.proposals.approve(auth.tokens?.accessToken, "calendar-event", e.id);
    toast(copy.lang === "en" ? "Approved" : "Onaylandı");
    reload();
  };

  return (
    <div className="cal-page" data-screen-label="Mail / Calendar">
      <div className="cal-main">
        <div className="cal-head">
          <button className="btn btn-icon" onClick={() => setCursor(new Date(year, month - 1, 1))}>
            <Icon.ChevronLeft size={16}/>
          </button>
          <h1>{c.monthsLong[month]} {year}</h1>
          <button className="btn btn-icon" onClick={() => setCursor(new Date(year, month + 1, 1))}>
            <Icon.ChevronRight size={16}/>
          </button>
          <div className="spacer"/>
          <button className="btn btn-outline" onClick={() => { setCursor(new Date()); setSelectedDay(new Date()); }}>{c.today}</button>
          <button className="btn btn-primary" onClick={() => setEventModal({ mode: 'create' })}>
            <Icon.Plus size={14}/> {c.newEvent}
          </button>
        </div>
        <div className="cal-grid">
          {c.weekdays.map(w => <div key={w} className="cal-grid-head">{w}</div>)}
          {cells.map((cell, i) => {
            const isToday = cell.date.toDateString() === today.toDateString();
            const isSelected = cell.date.toDateString() === selectedDay.toDateString();
            const dayEv = eventsByDay[cell.date.toDateString()] || [];
            const special = specialDayFor(cell.date);
            return (
              <div key={i}
                   className={"cal-day " + (cell.muted ? "muted " : "") + (isToday ? "today " : "") + (isSelected ? "selected " : "") + (special ? "holiday " : "")}
                   style={isSelected && !isToday ? {boxShadow: "inset 0 0 0 2px var(--accent)"} : null}
                   onClick={() => setSelectedDay(cell.date)}>
                <span className="num">{cell.date.getDate()}</span>
                {special && (
                  <span className="cal-pill holiday" title={copy.lang === "en" ? special.en : special.tr}>
                    {copy.lang === "en" ? special.en : special.tr}
                  </span>
                )}
                {dayEv.slice(0, 3).map(e => (
                  <span key={e.id} className={"cal-pill " + (e.isAllDay ? "allday " : "") + (e.status === "PROPOSED" ? "proposed" : "")}>
                    {e.isAllDay ? "" : window.__fmtTime(e.startAt) + " "}{e.title}
                  </span>
                ))}
                {dayEv.length > 3 && (
                  <span style={{fontSize: 10, color: "var(--fg-subtle)", fontFamily: "var(--font-mono)"}}>+{dayEv.length - 3}</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <aside className="cal-side">
        <div style={{display: "flex", alignItems: "baseline", gap: 8, marginBottom: 12}}>
          <h2 style={{margin: 0, fontSize: 16, color: "var(--fg-strong)", fontWeight: 600}}>
            {selectedDay.getDate()} {c.monthsLong[selectedDay.getMonth()]}
          </h2>
          <span style={{color: "var(--fg-muted)", fontSize: 12, fontFamily: "var(--font-mono)"}}>
            {c.weekdays[(selectedDay.getDay() + 6) % 7]}
          </span>
        </div>
        {specialDayFor(selectedDay) && (
          <div className="cal-holiday-card">
            <div className="when">
              <Icon.Star size={11} style={{verticalAlign: "-2px"}}/> {copy.lang === "en" ? "Special day" : "Özel gün"}
            </div>
            <h4>{copy.lang === "en" ? specialDayFor(selectedDay).en : specialDayFor(selectedDay).tr}</h4>
            <p>{copy.lang === "en" ? specialDayFor(selectedDay).descEn : specialDayFor(selectedDay).descTr}</p>
          </div>
        )}
        {dayEvents.length === 0 && !specialDayFor(selectedDay) && (
          <div className="empty-state" style={{padding: 16}}>
            <div className="sub">{c.noEvents}</div>
          </div>
        )}
        {dayEvents.sort((a, b) => new Date(a.startAt) - new Date(b.startAt)).map(e => (
          <div key={e.id} className={"cal-event-card " + (e.status === "PROPOSED" ? "proposed" : "")}>
            <div className="when">
              {e.isAllDay ? (copy.lang === "en" ? "All day" : "Tüm gün") :
                `${window.__fmtTime(e.startAt)}${e.endAt ? " — " + window.__fmtTime(e.endAt) : ""}`}
              {e.status === "PROPOSED" && <span className="ai-inline-hint" style={{marginLeft: 8}}><Icon.Sparkles size={9}/> {c.proposed}</span>}
            </div>
            <h4>{e.title}</h4>
            {e.location && <p><Icon.Calendar size={11} style={{verticalAlign: "-2px"}}/> {e.location}</p>}
            {e.description && <p>{e.description}</p>}
            {e.status === "PROPOSED" ? (
              <div className="actions">
                <button className="btn btn-outline" style={{height: 26, padding: "0 10px", fontSize: 11.5}} onClick={() => reject(e)}>
                  <Icon.X size={11}/> {copy.common.reject}
                </button>
                <button className="btn btn-primary" style={{height: 26, padding: "0 10px", fontSize: 11.5}} onClick={() => approve(e)}>
                  <Icon.Check size={11} sw={2.5}/> {copy.common.approve}
                </button>
              </div>
            ) : (
              <div className="actions">
                <button className="btn btn-outline" style={{height: 26, padding: "0 10px", fontSize: 11.5}} onClick={() => setEventModal({ mode: 'edit', event: { ...e, startAt: e._masterStartAt || e.startAt } })}>
                  <Icon.FilePen size={11}/> {copy.lang === "en" ? "Edit" : "Düzenle"}
                </button>
                <button className="btn btn-outline" style={{height: 26, padding: "0 10px", fontSize: 11.5, color: "var(--danger)"}} onClick={() => removeEvent(e)}>
                  <Icon.Trash size={11}/> {copy.lang === "en" ? "Delete" : "Sil"}
                </button>
              </div>
            )}
          </div>
        ))}
      </aside>

      {eventModal && (
        <EventModal
          mode={eventModal.mode}
          event={eventModal.event}
          defaultDate={selectedDay}
          onClose={() => setEventModal(null)}
          onSaved={() => { setEventModal(null); reload(); }}
        />
      )}
    </div>
  );
}

// ─── Calendar event modalı (create / edit) ─────────────────────
function EventModal({ mode, event, defaultDate, onClose, onSaved }) {
  const auth = window.useAuth();
  const copy = window.useCopy();
  const toast = window.useToast().toast;
  const en = copy.lang === "en";

  const pad2 = (n) => String(n).padStart(2, "0");
  const toDateInput = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const toTimeInput = (d) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

  const initStart = event?.startAt ? new Date(event.startAt) : new Date(defaultDate);
  if (!event?.startAt) { initStart.setHours(10, 0, 0, 0); }
  const initEnd = event?.endAt
    ? new Date(event.endAt)
    : new Date(initStart.getTime() + 60 * 60 * 1000);

  const [title, setTitle]       = useState(event?.title || "");
  const [date, setDate]         = useState(toDateInput(initStart));
  const [startTime, setStart]   = useState(toTimeInput(initStart));
  const [endTime, setEnd]       = useState(toTimeInput(initEnd));
  const [location, setLocation] = useState(event?.location || "");
  const [description, setDesc]  = useState(event?.description || "");
  const [busy, setBusy]         = useState(false);

  const save = async () => {
    if (!title.trim()) return toast(en ? "Title is required" : "Başlık gerekli", { kind: "error" });
    const [y, mo, d] = date.split("-").map(Number);
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    const startAt = new Date(y, mo - 1, d, sh, sm).toISOString();
    const endAt   = new Date(y, mo - 1, d, eh, em).toISOString();
    setBusy(true);
    try {
      const payload = { title: title.trim(), startAt, endAt, location: location.trim() || undefined, description: description.trim() || undefined };
      if (mode === "edit") {
        await window.mailmindApi.calendar.update(auth.tokens?.accessToken, event.id, payload);
        toast(en ? "Event updated" : "Etkinlik güncellendi");
      } else {
        await window.mailmindApi.calendar.create(auth.tokens?.accessToken, payload);
        toast(en ? "Event created" : "Etkinlik oluşturuldu");
      }
      onSaved();
    } catch (err) {
      toast(err.message, { kind: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000,
    }}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{
        background: "var(--bg-elev)", borderRadius: 12, width: 460, maxWidth: "92vw",
        padding: 22, boxShadow: "0 16px 48px rgba(0,0,0,0.25)",
      }}>
        <h2 style={{ margin: "0 0 16px", fontSize: 18, color: "var(--fg-strong)" }}>
          {mode === "edit" ? (en ? "Edit event" : "Etkinliği düzenle") : (en ? "New event" : "Yeni etkinlik")}
        </h2>

        <Field label={en ? "Title" : "Başlık"}>
          <input className="form-input" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus
            placeholder={en ? "Meeting, dentist..." : "Toplantı, randevu..."} />
        </Field>

        <Field label={en ? "Date" : "Tarih"}>
          <input className="form-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>

        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}>
            <Field label={en ? "Start" : "Başlangıç"}>
              <input className="form-input" type="time" value={startTime} onChange={(e) => setStart(e.target.value)} />
            </Field>
          </div>
          <div style={{ flex: 1 }}>
            <Field label={en ? "End" : "Bitiş"}>
              <input className="form-input" type="time" value={endTime} onChange={(e) => setEnd(e.target.value)} />
            </Field>
          </div>
        </div>

        <Field label={en ? "Location (optional)" : "Konum (opsiyonel)"}>
          <input className="form-input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder={en ? "Office, link..." : "Ofis, link..."} />
        </Field>

        <Field label={en ? "Notes (optional)" : "Notlar (opsiyonel)"}>
          <textarea className="form-input" value={description} onChange={(e) => setDesc(e.target.value)}
            rows={3} style={{ resize: "vertical", minHeight: 60 }} />
        </Field>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
          <button className="btn btn-outline" onClick={onClose} disabled={busy}>{en ? "Cancel" : "İptal"}</button>
          <button className="btn btn-primary" onClick={save} disabled={busy}>
            {busy ? (en ? "Saving…" : "Kaydediliyor…") : (en ? "Save" : "Kaydet")}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "var(--fg-muted)", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.06em" }}>
        {label}
      </label>
      {children}
    </div>
  );
}

// ====================== TASKS ======================
function TasksPage() {
  const auth = window.useAuth();
  const copy = window.useCopy();
  const c = copy.tasks;
  const toast = window.useToast().toast;
  const [filter, setFilter] = useState("active");
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [editTask, setEditTask] = useState(null);

  const { data, reload } = window.useAsync(() => window.mailmindApi.tasks.list(auth.tokens?.accessToken), []);
  const all = data || [];
  const filtered = useMemo(() => all.filter(t => {
    if (filter === "all") return true;
    if (filter === "active") return t.status === "PROPOSED" || t.status === "PENDING" || t.status === "IN_PROGRESS";
    if (filter === "done") return t.status === "DONE";
  }), [all, filter]);

  const add = async () => {
    if (!title.trim()) return;
    await window.mailmindApi.tasks.create(auth.tokens?.accessToken, { title: title.trim(), priority });
    setTitle("");
    reload();
  };
  const toggle = async (t) => {
    const next = t.status === "DONE" ? "PENDING" : "DONE";
    await window.mailmindApi.tasks.update(auth.tokens?.accessToken, t.id, { status: next });
    reload();
  };
  const remove = async (t) => {
    await window.mailmindApi.tasks.remove(auth.tokens?.accessToken, t.id);
    toast(copy.lang === "en" ? "Task removed" : "Görev silindi");
    reload();
  };

  return (
    <div className="task-page" data-screen-label="Mail / Tasks">
      <div className="page-head">
        <h1><Icon.ListTodo size={18}/> {c.title}</h1>
        <span className="api-mode-pill">{all.length}</span>
        <div className="spacer"/>
        <div className="segment">
          <button className={filter === "all" ? "on" : ""} onClick={() => setFilter("all")}>{c.filterAll}</button>
          <button className={filter === "active" ? "on" : ""} onClick={() => setFilter("active")}>{c.filterActive}</button>
          <button className={filter === "done" ? "on" : ""} onClick={() => setFilter("done")}>{c.filterDone}</button>
        </div>
      </div>

      <div className="add-row">
        <input value={title} onChange={(e) => setTitle(e.target.value)}
               placeholder={c.addPlaceholder}
               onKeyDown={(e) => e.key === "Enter" && add()}/>
        <select className="form-input" value={priority} onChange={(e) => setPriority(e.target.value)}
                style={{height: 32, width: 110}}>
          <option value="LOW">{c.priorities.LOW}</option>
          <option value="MEDIUM">{c.priorities.MEDIUM}</option>
          <option value="HIGH">{c.priorities.HIGH}</option>
        </select>
        <button className="btn btn-primary" onClick={add}><Icon.Plus size={13}/> {c.add}</button>
      </div>

      <div className="task-list">
        {filtered.length === 0 && (
          <div className="empty-state">
            <div className="ic"><Icon.ListTodo size={22}/></div>
            <div className="em">{copy.common.empty}</div>
          </div>
        )}
        {filtered.map(t => {
          const isProposal = t.status === "PROPOSED";
          const isDone = t.status === "DONE";
          return (
            <div key={t.id} className={"task-card " + (isDone ? "done " : "") + (isProposal ? "proposed " : "")}>
              <div className={"task-check " + (isDone ? "on" : "")} onClick={() => toggle(t)}>
                {isDone && <Icon.Check size={11} sw={3}/>}
              </div>
              <div className="task-body">
                <div className="task-title">{t.title}</div>
                {t.notes && <p className="task-notes">{t.notes}</p>}
                <div className="task-meta">
                  <span className={"prio-dot " + t.priority}></span>
                  {c.priorities[t.priority]}
                  <span className="dot-sep"></span>
                  <Icon.Clock size={11}/>
                  {t.dueAt ? window.__fmtListDate(t.dueAt) : c.noDue}
                  <span style={{flex: 1}}/>
                  <span className={"status-pill " + t.status}>{c.statuses[t.status]}</span>
                </div>
              </div>
              <div className="task-actions">
                {isProposal && (
                  <>
                    <button className="btn btn-outline" style={{height: 26, padding: "0 8px", fontSize: 11}} onClick={() => remove(t)}>
                      <Icon.X size={11}/>
                    </button>
                    <button className="btn btn-primary" style={{height: 26, padding: "0 8px", fontSize: 11}}
                      onClick={async () => {
                        await window.mailmindApi.tasks.update(auth.tokens?.accessToken, t.id, { status: "PENDING" });
                        toast(copy.common.approve);
                        reload();
                      }}>
                      <Icon.Check size={11} sw={2.5}/>
                    </button>
                  </>
                )}
                {!isProposal && (
                  <>
                    <button className="btn btn-icon" onClick={() => setEditTask(t)}><Icon.FilePen size={13}/></button>
                    <button className="btn btn-icon" onClick={() => remove(t)}><Icon.Trash size={13}/></button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {editTask && (
        <TaskEditModal
          task={editTask}
          onClose={() => setEditTask(null)}
          onSaved={() => { setEditTask(null); reload(); }}
        />
      )}
    </div>
  );
}

// ─── Task edit modalı ──────────────────────────────────────────
function TaskEditModal({ task, onClose, onSaved }) {
  const auth = window.useAuth();
  const copy = window.useCopy();
  const toast = window.useToast().toast;
  const en = copy.lang === "en";
  const tc = copy.tasks;

  const pad2 = (n) => String(n).padStart(2, "0");
  const initDue = task.dueAt ? new Date(task.dueAt) : null;

  const [title, setTitle]     = useState(task.title || "");
  const [notes, setNotes]     = useState(task.notes || "");
  const [priority, setPrio]   = useState(task.priority || "MEDIUM");
  const [dueDate, setDueDate] = useState(initDue ? `${initDue.getFullYear()}-${pad2(initDue.getMonth() + 1)}-${pad2(initDue.getDate())}` : "");
  const [dueTime, setDueTime] = useState(initDue ? `${pad2(initDue.getHours())}:${pad2(initDue.getMinutes())}` : "");
  const [status, setStatus]   = useState(task.status || "PENDING");
  const [busy, setBusy]       = useState(false);

  const save = async () => {
    if (!title.trim()) return toast(en ? "Title is required" : "Başlık gerekli", { kind: "error" });
    let dueIso;
    if (dueDate) {
      const [y, mo, d] = dueDate.split("-").map(Number);
      const [h, mi] = (dueTime || "09:00").split(":").map(Number);
      dueIso = new Date(y, mo - 1, d, h, mi).toISOString();
    } else {
      dueIso = null;
    }
    setBusy(true);
    try {
      await window.mailmindApi.tasks.update(auth.tokens?.accessToken, task.id, {
        title: title.trim(),
        notes: notes.trim() || null,
        priority,
        dueAt: dueIso,
        status,
      });
      toast(en ? "Task updated" : "Görev güncellendi");
      onSaved();
    } catch (err) {
      toast(err.message, { kind: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000,
    }}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{
        background: "var(--bg-elev)", borderRadius: 12, width: 460, maxWidth: "92vw",
        padding: 22, boxShadow: "0 16px 48px rgba(0,0,0,0.25)",
      }}>
        <h2 style={{ margin: "0 0 16px", fontSize: 18, color: "var(--fg-strong)" }}>
          {en ? "Edit task" : "Görevi düzenle"}
        </h2>

        <Field label={en ? "Title" : "Başlık"}>
          <input className="form-input" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
        </Field>

        <Field label={en ? "Notes" : "Notlar"}>
          <textarea className="form-input" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} style={{ resize: "vertical" }} />
        </Field>

        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}>
            <Field label={en ? "Due date" : "Bitiş tarihi"}>
              <input className="form-input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </Field>
          </div>
          <div style={{ flex: 1 }}>
            <Field label={en ? "Due time" : "Saat"}>
              <input className="form-input" type="time" value={dueTime} onChange={(e) => setDueTime(e.target.value)} />
            </Field>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}>
            <Field label={en ? "Priority" : "Öncelik"}>
              <select className="form-input" value={priority} onChange={(e) => setPrio(e.target.value)}>
                <option value="LOW">{tc.priorities.LOW}</option>
                <option value="MEDIUM">{tc.priorities.MEDIUM}</option>
                <option value="HIGH">{tc.priorities.HIGH}</option>
              </select>
            </Field>
          </div>
          <div style={{ flex: 1 }}>
            <Field label={en ? "Status" : "Durum"}>
              <select className="form-input" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="PENDING">{tc.statuses.PENDING}</option>
                <option value="IN_PROGRESS">{tc.statuses.IN_PROGRESS}</option>
                <option value="DONE">{tc.statuses.DONE}</option>
                <option value="CANCELLED">{tc.statuses.CANCELLED}</option>
              </select>
            </Field>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
          <button className="btn btn-outline" onClick={onClose} disabled={busy}>{en ? "Cancel" : "İptal"}</button>
          <button className="btn btn-primary" onClick={save} disabled={busy}>
            {busy ? (en ? "Saving…" : "Kaydediliyor…") : (en ? "Save" : "Kaydet")}
          </button>
        </div>
      </div>
    </div>
  );
}

// ====================== REMINDERS ======================
function RemindersPage() {
  const auth = window.useAuth();
  const copy = window.useCopy();
  const c = copy.reminders;
  const toast = window.useToast().toast;
  const [title, setTitle] = useState("");
  const [editReminder, setEditReminder] = useState(null);

  const { data, reload } = window.useAsync(() => window.mailmindApi.reminders.list(auth.tokens?.accessToken), []);
  const all = data || [];

  const add = async () => {
    if (!title.trim()) return;
    const fireAt = new Date(Date.now() + 60 * 60_000).toISOString();
    await window.mailmindApi.reminders.create(auth.tokens?.accessToken, { title: title.trim(), fireAt });
    setTitle("");
    reload();
  };
  const remove = async (r) => {
    await window.mailmindApi.reminders.remove(auth.tokens?.accessToken, r.id);
    toast(copy.lang === "en" ? "Removed" : "Silindi");
    reload();
  };
  const setStatus = async (r, status) => {
    await window.mailmindApi.reminders.update(auth.tokens?.accessToken, r.id, { status });
    reload();
  };

  const decodeRrule = (rrule) => {
    if (!rrule) return c.noRepeat;
    if (rrule.includes("FREQ=DAILY")) return copy.lang === "en" ? "Daily" : "Her gün";
    if (rrule.includes("FREQ=WEEKLY")) return copy.lang === "en" ? "Weekly" : "Haftalık";
    if (rrule.includes("FREQ=MONTHLY")) return copy.lang === "en" ? "Monthly" : "Aylık";
    if (rrule.includes("FREQ=HOURLY")) return copy.lang === "en" ? "Hourly" : "Saatlik";
    return rrule;
  };

  return (
    <div className="reminder-page" data-screen-label="Mail / Reminders">
      <div className="page-head">
        <h1><Icon.Bell size={18}/> {c.title}</h1>
        <span className="api-mode-pill">{all.length}</span>
        <div className="spacer"/>
      </div>

      <div className="add-row">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={copy.lang === "en" ? "What should I remind you about?" : "Sana neyi anımsatayım?"}
               onKeyDown={(e) => e.key === "Enter" && add()}/>
        <button className="btn btn-primary" onClick={add}><Icon.Plus size={13}/> {c.add}</button>
      </div>

      <div className="reminder-list">
        {all.length === 0 && (
          <div className="empty-state">
            <div className="ic"><Icon.Bell size={22}/></div>
            <div className="em">{copy.common.empty}</div>
          </div>
        )}
        {all.map(r => {
          const isProposed = r.status === "PROPOSED";
          return (
            <div key={r.id} className={"reminder-card " + (isProposed ? "proposed" : "")}>
              <div style={{width:38, height: 38, borderRadius: 10, background: "var(--accent-soft)", color: "var(--accent)", display: "grid", placeItems: "center", flexShrink: 0}}>
                <Icon.Bell size={16}/>
              </div>
              <div className="task-body">
                <div className="task-title">{r.title}</div>
                {r.notes && <p className="task-notes">{r.notes}</p>}
                <div className="task-meta">
                  <Icon.Clock size={11}/>
                  {r.nextFireAt ? new Date(r.nextFireAt).toLocaleString() : "—"}
                  <span className="dot-sep"></span>
                  <Icon.RefreshCw size={10}/>
                  {decodeRrule(r.rrule)}
                  <span style={{flex: 1}}/>
                  <span className={"status-pill " + r.status}>{c.statuses[r.status]}</span>
                </div>
              </div>
              <div className="task-actions">
                {isProposed && (
                  <>
                    <button className="btn btn-outline" style={{height: 26, padding: "0 8px", fontSize: 11}} onClick={() => remove(r)}>
                      <Icon.X size={11}/>
                    </button>
                    <button className="btn btn-primary" style={{height: 26, padding: "0 8px", fontSize: 11}}
                      onClick={async () => {
                        await window.mailmindApi.proposals.approve(auth.tokens?.accessToken, "reminder", r.id);
                        toast(copy.common.approve);
                        reload();
                      }}>
                      <Icon.Check size={11} sw={2.5}/>
                    </button>
                  </>
                )}
                {!isProposed && (
                  <>
                    {r.status === "ACTIVE" && (
                      <button className="btn btn-outline" style={{height: 26, padding: "0 8px", fontSize: 11}}
                        onClick={() => setStatus(r, "PAUSED")}>{copy.lang === "en" ? "Pause" : "Duraklat"}</button>
                    )}
                    {r.status === "PAUSED" && (
                      <button className="btn btn-outline" style={{height: 26, padding: "0 8px", fontSize: 11}}
                        onClick={() => setStatus(r, "ACTIVE")}>{copy.lang === "en" ? "Resume" : "Devam"}</button>
                    )}
                    <button className="btn btn-icon" onClick={() => setEditReminder(r)}><Icon.FilePen size={13}/></button>
                    <button className="btn btn-icon" onClick={() => remove(r)}><Icon.Trash size={13}/></button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {editReminder && (
        <ReminderEditModal
          reminder={editReminder}
          onClose={() => setEditReminder(null)}
          onSaved={() => { setEditReminder(null); reload(); }}
        />
      )}
    </div>
  );
}

// ─── Reminder edit modalı ──────────────────────────────────────
function ReminderEditModal({ reminder, onClose, onSaved }) {
  const auth = window.useAuth();
  const copy = window.useCopy();
  const toast = window.useToast().toast;
  const en = copy.lang === "en";

  const pad2 = (n) => String(n).padStart(2, "0");
  const initFire = reminder.nextFireAt || reminder.fireAt ? new Date(reminder.nextFireAt || reminder.fireAt) : new Date(Date.now() + 60 * 60_000);

  const detectFreq = (rr) => {
    if (!rr) return "";
    if (rr.includes("FREQ=DAILY")) return "DAILY";
    if (rr.includes("FREQ=WEEKLY")) return "WEEKLY";
    if (rr.includes("FREQ=MONTHLY")) return "MONTHLY";
    if (rr.includes("FREQ=HOURLY")) return "HOURLY";
    return "CUSTOM";
  };

  const [title, setTitle] = useState(reminder.title || "");
  const [notes, setNotes] = useState(reminder.notes || "");
  const [date, setDate] = useState(`${initFire.getFullYear()}-${pad2(initFire.getMonth() + 1)}-${pad2(initFire.getDate())}`);
  const [time, setTime] = useState(`${pad2(initFire.getHours())}:${pad2(initFire.getMinutes())}`);
  const [freq, setFreq] = useState(detectFreq(reminder.rrule));
  const [customRrule, setCustomRrule] = useState(reminder.rrule || "");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!title.trim()) return toast(en ? "Title is required" : "Başlık gerekli", { kind: "error" });
    const [y, mo, d] = date.split("-").map(Number);
    const [h, mi] = time.split(":").map(Number);
    const fireAt = new Date(y, mo - 1, d, h, mi).toISOString();
    let rrule = null;
    if (freq === "CUSTOM") rrule = customRrule.trim() || null;
    else if (freq) rrule = `FREQ=${freq}`;
    setBusy(true);
    try {
      await window.mailmindApi.reminders.update(auth.tokens?.accessToken, reminder.id, {
        title: title.trim(),
        notes: notes.trim() || null,
        fireAt,
        rrule,
      });
      toast(en ? "Reminder updated" : "Anımsatıcı güncellendi");
      onSaved();
    } catch (err) {
      toast(err.message, { kind: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000,
    }}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{
        background: "var(--bg-elev)", borderRadius: 12, width: 460, maxWidth: "92vw",
        padding: 22, boxShadow: "0 16px 48px rgba(0,0,0,0.25)",
      }}>
        <h2 style={{ margin: "0 0 16px", fontSize: 18, color: "var(--fg-strong)" }}>
          {en ? "Edit reminder" : "Anımsatıcıyı düzenle"}
        </h2>

        <Field label={en ? "Title" : "Başlık"}>
          <input className="form-input" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
        </Field>

        <Field label={en ? "Notes" : "Notlar"}>
          <textarea className="form-input" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} style={{ resize: "vertical" }} />
        </Field>

        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ flex: 1 }}>
            <Field label={en ? "Date" : "Tarih"}>
              <input className="form-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
          </div>
          <div style={{ flex: 1 }}>
            <Field label={en ? "Time" : "Saat"}>
              <input className="form-input" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </Field>
          </div>
        </div>

        <Field label={en ? "Repeat" : "Tekrar"}>
          <select className="form-input" value={freq} onChange={(e) => setFreq(e.target.value)}>
            <option value="">{en ? "Don't repeat" : "Tekrarlama"}</option>
            <option value="HOURLY">{en ? "Hourly" : "Saatlik"}</option>
            <option value="DAILY">{en ? "Daily" : "Günlük"}</option>
            <option value="WEEKLY">{en ? "Weekly" : "Haftalık"}</option>
            <option value="MONTHLY">{en ? "Monthly" : "Aylık"}</option>
            <option value="CUSTOM">{en ? "Custom RRULE" : "Özel RRULE"}</option>
          </select>
        </Field>

        {freq === "CUSTOM" && (
          <Field label="RRULE">
            <input className="form-input" value={customRrule} onChange={(e) => setCustomRrule(e.target.value)} placeholder="FREQ=WEEKLY;BYDAY=MO,WE,FR" />
          </Field>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
          <button className="btn btn-outline" onClick={onClose} disabled={busy}>{en ? "Cancel" : "İptal"}</button>
          <button className="btn btn-primary" onClick={save} disabled={busy}>
            {busy ? (en ? "Saving…" : "Kaydediliyor…") : (en ? "Save" : "Kaydet")}
          </button>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { CalendarPage, TasksPage, RemindersPage });
