/* Helper · Учёба и Финансы — Telegram Mini App 2.8.
   - Безрамочный полноэкранный режим (Bot API 8.0 requestFullscreen + disableVerticalSwipes)
   - Вкладка «Финансы» справа без жёлтой точки, вход через BiometricManager + PIN («Доступ к разделу финансы / Подтвердите вход», иконка 🔑 без текста PIN, без дублирующей кнопки отпечатка)
   - Быстрое и безотказное переключение всех 8 семестров во вкладке НБ и вывод «Нет пропусков» при отсутствии данных
   - Две ветви уведомлений («Бот» и «HEMIS»): опрос HEMIS каждые 20 мин в окне 05:40–23:00 (Ташкент) и тихий час 23:30–05:50 */
"use strict";

// ---------------------------------------------------------------- утилиты
const tg = typeof window !== "undefined" ? window.Telegram && window.Telegram.WebApp : null;
const params = typeof location !== "undefined" ? new URLSearchParams(location.search) : new URLSearchParams();
const API = ((params.get("api") || (typeof window !== "undefined" && window.APP_CONFIG && window.APP_CONFIG.API_URL) || "") + "").replace(/\/$/, "");
const DEMO = params.has("demo") || !(tg && tg.initData);

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
const WD = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const MON = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
const iso = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const parseISO = (s) => { const [y, m, d] = String(s || "2026-11-13").slice(0, 10).split("-").map(Number); return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1)); };
const addDays = (d, n) => new Date(d.getTime() + n * 864e5);
const dm = (s) => `${String(s || "").slice(8, 10)}.${String(s || "").slice(5, 7)}`;
const toMin = (t) => { const [h, m] = String(t || "0:0").split(":"); return Number(h) * 60 + Number(m); };
const num = (x) => (x == null ? "—" : Number.isInteger(+x) ? String(+x) : (+x).toFixed(1).replace(/\.0$/, ""));
const money = (x) => (x == null ? "—" : Math.round(+x).toLocaleString("ru-RU").replace(/\u00a0/g, " "));
const plural = (n, a, b, c) => { const m = Math.abs(n) % 100, k = m % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };
const pairsWord = (n) => `${n} ${plural(n, "пару", "пары", "пар")}`;
const semNo = (code) => Number(code) - 10;
const sizeKb = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} МБ` : `${Math.max(1, Math.round(b / 1024))} КБ`);

// Все 8 семестров бакалавриата (коды HEMIS 11..18 -> 1..8 семестр)
const ALL_SEM_CODES = ["11", "12", "13", "14", "15", "16", "17", "18"];
function normalizeSemesters(sems) {
  const cur = String((sems && sems.current) || "13");
  const raw = (sems && Array.isArray(sems.codes) ? sems.codes : []).map(String);
  const codes = Array.from(new Set([...ALL_SEM_CODES, ...raw]))
    .filter((c) => Number(c) >= 11 && Number(c) <= 18)
    .sort((a, b) => Number(a) - Number(b));
  return { codes, current: cur };
}

function nowTk() {
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tashkent", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
  const g = (t) => Number(p.find((x) => x.type === t).value);
  return { iso: `${g("year")}-${pad(g("month"))}-${pad(g("day"))}`, min: (g("hour") % 24) * 60 + g("minute") };
}
const mondayOf = (offset) => { const b = parseISO(nowTk().iso); return iso(addDays(b, -((b.getUTCDay() + 6) % 7) + 7 * offset)); };

const ICON = {
  calendar: '<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  nb: '<path d="M4 20V11M10 20V4M16 20v-6M22 20H2"/>',
  exam: '<rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 3h6v3H9zM9 14l2 2 4-4"/>',
  grades: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14.5 7 22l5-3 5 3-1.5-7.5"/>',
  money: '<rect x="2" y="6" width="20" height="13" rx="3"/><path d="M2 10h20M16 14h2"/>',
  more: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  left: '<path d="M15 18l-6-6 6-6"/>', right: '<path d="M9 18l6-6-6-6"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  tasks: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M9 7h6"/>',
  layers: '<path d="M12 3 3 8l9 5 9-5z"/><path d="M3 13l9 5 9-5"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/>',
  bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
  send: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  download: '<path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  fingerprint: '<path d="M2 12C2 6.5 6.5 2 12 2a10 10 0 0 1 8 4"/><path d="M5 19.5C5.5 18 6 15 6 12c0-.7.12-1.37.34-2"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M9 6.8a6 6 0 0 1 9 5.2c0 .47 0 1.17-.02 2"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-6.5 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><path d="m1 1 22 22"/>',
  backspace: '<path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><path d="m18 9-6 6M12 9l6 6"/>',
};
const HERO_ICON = { schedule: "calendar", nb: "nb", exams: "exam", grades: "grades", money: "money", more: "more", tasks: "tasks", resources: "book", subjects: "layers", contract: "wallet", settings: "bell" };
const ico = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[name] || ICON.calendar}</svg>`;

// ---------------------------------------------------------------- состояние и кэш (Finance Mini App)
const TABS = [
  { id: "money", label: "Финансы", icon: "money" },
  { id: "settings", label: "Настройки", icon: "bell" },
];

const S = {
  tab: "money",
  moneyPeriod: "month",  // today | week | month | year
  moneyTab: "ops",       // ops | opt | osv | debts | subs
  showStorno: false,
  editTxId: null,
  debtPayId: null,
  detailTxId: null,
  pickingFile: false,
  receiptModal: null,
  moneyUnlocked: false,
  pinBuffer: "",
  pinSetupMode: false,
  pinError: false,
  bioScanning: false,
  hideBalances: false,
  txFormOpen: false,
  txKind: "expense",
};

const TTL = { money: 2 * 60e3, settings: 0 };
const LS = "fin1:";
const mem = new Map();

async function sha256Hex(text) {
  try {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch (e) { return "p:" + text; }
}
function pinSalt() {
  try {
    let salt = localStorage.getItem(LS + "pinsalt");
    if (!salt) { salt = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem(LS + "pinsalt", salt); }
    return salt;
  } catch (e) { return "static-salt"; }
}
async function checkSavedPin(pin) {
  try {
    const stored = localStorage.getItem(LS + "pinh");
    if (!stored) return String(pin) === "0000";
    return stored === await sha256Hex(pinSalt() + String(pin));
  } catch (e) { return String(pin) === "0000"; }
}
async function setSavedPin(pin) {
  try { localStorage.setItem(LS + "pinh", await sha256Hex(pinSalt() + String(pin))); } catch (e) { /* ignore */ }
}

const DEFAULT_NOTIF_PREFS = {
  fin_evening_time: "23:00",
  fin_quiet_hours: "23:30-05:50",
};

function getNotifPrefs(serverPrefs) {
  let saved = {};
  try {
    const raw = typeof localStorage !== "undefined" && localStorage.getItem(LS + "notif_prefs");
    if (raw) saved = JSON.parse(raw) || {};
  } catch (e) { /* ignore */ }
  return { ...DEFAULT_NOTIF_PREFS, ...(serverPrefs || {}), ...saved };
}
function saveNotifPref(key, val) {
  let saved = {};
  try { saved = JSON.parse((typeof localStorage !== "undefined" && localStorage.getItem(LS + "notif_prefs")) || "{}") || {}; } catch (e) { /* ignore */ }
  saved[key] = String(val);
  try { if (typeof localStorage !== "undefined") localStorage.setItem(LS + "notif_prefs", JSON.stringify(saved)); } catch (e) { /* ignore */ }
  return { ...getNotifPrefs(), ...saved };
}

function cget(path) {
  let e = mem.get(path);
  if (!e) {
    try {
      const raw = typeof localStorage !== "undefined" && localStorage.getItem(LS + path);
      if (raw) { e = JSON.parse(raw); mem.set(path, e); }
    } catch (err) { /* ignore */ }
  }
  return e;
}
function cset(path, data) {
  const e = { t: Date.now(), data };
  mem.set(path, e);
  const write = () => localStorage.setItem(LS + path, JSON.stringify(e));
  try { write(); } catch (err) {
    try { Object.keys(localStorage).filter((k) => k.startsWith(LS) && !["fin1:pinh", "fin1:pinsalt", "fin1:theme", "fin1:notif_prefs"].includes(k)).forEach((k) => localStorage.removeItem(k)); write(); } catch (err2) { /* ignore */ }
  }
}
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "только что" : m < 60 ? `${m} мин назад` : m < 1440 ? `${Math.round(m / 60)} ч назад` : `${Math.round(m / 1440)} дн. назад`; };

let reqId = 0;

async function request(method, path, body, force) {
  if (DEMO) return demoApi(path, method, body);
  if (!API) throw { kind: "noapi" };
  const url = `${API}/api/${path}${force ? (path.includes("?") ? "&" : "?") + "r=1" : ""}`;
  const headers = { "X-Telegram-Init-Data": tg.initData };
  if (body) headers["Content-Type"] = "application/json";
  let res;
  try { res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined }); } catch (e) { throw { kind: "network" }; }
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw { kind: j.error || "http", message: j.message };
  }
  return res.json();
}
const api = (path, force) => request("GET", path, null, force);
const post = (path, body) => request("POST", path, body);

function pathFor(id) {
  if (id === "money") return `money/overview?period=${S.moneyPeriod}${S.showStorno ? "&storno=1" : ""}`;
  if (id === "settings") return "settings";
  return null;
}
const current = () => S.tab;
const ttlOf = (id) => TTL[id] ?? 0;

const empty = (emoji, title, text) => `<div class="card empty-hint"><div class="big">${emoji}</div><b>${esc(title)}</b><p class="muted small">${esc(text || "")}</p></div>`;
const seg = (items, active, action) => `<div class="seg">${items.map(([k, t, sub]) => `<button class="${k === active ? "on" : ""}" data-a="${action}" data-k="${k}">${esc(t)}${sub != null && sub !== "" ? `<small>${esc(sub)}</small>` : ""}</button>`).join("")}</div>`;
const fileList = (files) => files && files.length ? `<div class="files">${files.map((f) => `<div class="file">${ico("file")}<span>${esc(f.name)}</span><small>${sizeKb(f.size)}</small></div>`).join("")}</div>` : "";


// ---------------------------------------------------------------- Экран Биометрии + PIN-код (лаконичный, без дублирующей кнопки отпечатка)
function renderVaultGate() {
  const title = S.pinSetupMode ? "Новый 4-значный PIN-код" : "Доступ к разделу финансы";
  const sub = S.pinSetupMode ? "Введите 4 цифры" : "Подтвердите вход";

  const dots = [0, 1, 2, 3].map((i) => {
    const filled = i < S.pinBuffer.length ? "filled" : "";
    const err = S.pinError ? "err" : "";
    return `<span class="pin-dot ${filled} ${err}"></span>`;
  }).join("");

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
  return `<div class="card vault-wrap">
    <button class="bio-orb ${S.bioScanning ? "scanning" : ""}" data-a="bioauth" aria-label="Войти по отпечатку пальца">
      ${ico("fingerprint")}
    </button>
    <b style="font-size:18px">${esc(title)}</b>
    <p class="muted small" style="margin:4px 0 0">${esc(sub)}</p>
    <div class="pin-dots ${S.pinError ? "shake" : ""}">${dots}</div>
    <div class="numpad">
      ${keys.map((k) => `<button class="num-key" data-a="pinkey" data-digit="${k}">${k}</button>`).join("")}
      <button class="num-key bio-key" data-a="bioauth" aria-label="Биометрия">${ico("fingerprint")}</button>
      <button class="num-key" data-a="pinkey" data-digit="0">0</button>
      <button class="num-key" data-a="pinback" aria-label="Стереть">${ico("backspace")}</button>
    </div>
    ${S.pinSetupMode ? `<div style="margin-top:16px"><button class="btn ghost sm" data-a="pincancel">Отмена</button></div>` : ""}
  </div>`;
}

const CAT_ICONS = {
  "продукты": "🛒", "еда": "🍽", "транспорт": "🚕", "связь": "📱", "покупки": "🛍", "развлечения": "🎮",
  "здоровье": "💊", "жильё": "🏠", "учёба": "📚", "подписки": "🔁", "подарки": "🎁", "другое": "📦",
  "стипендия": "🎓", "родители": "👪", "зарплата": "💼", "подработка": "🧑‍💻", "подарок": "🎁", "возврат": "↩️",
  "начальный остаток": "🏁", "сверка": "⚖️",
};
const CAT_COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#a855f7", "#ef4444", "#06b6d4", "#ec4899"];
const EXP_CATS = ["продукты", "еда", "транспорт", "покупки", "учёба", "связь", "подписки", "развлечения", "здоровье", "другое"];
const INC_CATS = ["стипендия", "родители", "подработка", "зарплата", "подарок", "возврат", "другое"];

const fmtMoney = (val) => (S.hideBalances ? "••••••" : money(val));

function renderMoney(d) {
  if (!S.moneyUnlocked || S.pinSetupMode) return renderVaultGate();
  if (!d || !d.balances) return empty("💸", "Финансы загружаются", "");
  const accounts = d.balances.accounts || [];
  const summary = d.summary || {};
  const debts = d.debts || [];
  const subs = d.subscriptions || [];
  const recent = d.recent || [];
  const audit = d.audit || null;
  const osv = d.osv || null;
  const rqueue = d.receipt_queue || { pending: 0, uploaded: 0, failed: 0 };
  const recBal = +(d.balances.receivable || 0);
  const payBal = +(d.balances.payable || 0);
  const netWorth = d.balances.net_worth != null ? d.balances.net_worth : d.balances.total;

  const accStyles = ["card-bank", "card-cash", "card-save"];
  const accSubtitles = { "1010": "UZCARD / HUMO", "1020": "CASH UZS", "1030": "СБЕРЕЖЕНИЯ" };

  let html = `<div class="acc-grid ${accounts.length >= 3 ? "acc-grid-3" : ""}">
    ${accounts.map((a, idx) => `<div class="acc-card ${accStyles[idx % accStyles.length]}">
      <div class="acc-head">
        <span>${esc(a.icon || "💳")} ${esc(a.name)}</span>
        <span class="tiny">${esc(a.code ? a.code : (accSubtitles[a.code] || "UZS"))}</span>
      </div>
      <div class="acc-val">${fmtMoney(a.balance)} <span class="tiny" style="font-weight:500;opacity:0.8">сум</span></div>
    </div>`).join("")}
  </div>`;

  const syncPill = rqueue.pending > 0
    ? `<span class="sync-pill pending">⏳ В очереди на Диск: ${rqueue.pending}</span>`
    : (rqueue.uploaded > 0 ? `<span class="sync-pill ok">☁️ Чеков на Диске: ${rqueue.uploaded}</span>` : "");

  html += `<div class="card hero-card">
    <div class="between" style="align-items:flex-start">
      <div>
        <div class="vault-head-row">
          <span class="muted small">Чистый капитал</span>
          <div class="vault-btns">
            <button class="chip" data-a="hidebal" title="Скрыть или показать суммы">${ico(S.hideBalances ? "eyeOff" : "eye")}</button>
            <button class="chip" data-a="pinsetup" title="Сменить PIN-код" aria-label="Сменить PIN-код">🔑</button>
            <button class="chip tone-warn" data-a="lockmoney" title="Заблокировать Финансы">${ico("lock")}</button>
          </div>
        </div>
        <div style="font-size:25px;font-weight:800;letter-spacing:-0.02em;margin-top:4px">${fmtMoney(netWorth)} <span class="small muted">сум</span></div>
        <div class="row tiny muted" style="gap:8px;margin-top:4px;flex-wrap:wrap">
          <span>Ликвидность: <b>${fmtMoney(d.balances.total)}</b></span>
          ${recBal > 0 ? `<span style="color:var(--ok)">🟢 +${fmtMoney(recBal)}</span>` : ""}
          ${payBal > 0 ? `<span style="color:var(--bad)">🔴 −${fmtMoney(payBal)}</span>` : ""}
        </div>
        ${syncPill ? `<div style="margin-top:6px">${syncPill}</div>` : ""}
      </div>
      <button class="btn sm" data-a="toggleform">${ico("plus")}${S.txFormOpen ? "Скрыть" : "Записать"}</button>
    </div>
    ${S.txFormOpen ? renderTxForm(accounts) : ""}
  </div>`;

  html += seg([["today", "Сегодня"], ["week", "7 дней"], ["month", "Месяц"], ["year", "Год"]], S.moneyPeriod, "mperiod");

  html += `<div class="burn-strip">
    <div class="tile"><b style="color:var(--bad)">−${fmtMoney(summary.expense || 0)}</b><span>Расходы</span></div>
    <div class="tile"><b style="color:var(--ok)">+${fmtMoney(summary.income || 0)}</b><span>Доходы</span></div>
    <div class="tile"><b>${summary.safe_daily ? fmtMoney(summary.safe_daily) : fmtMoney(summary.per_day || 0)}</b><span>${summary.safe_daily ? "Лимит/день" : "Темп/день"}</span></div>
  </div>`;

  if (summary.projected_month && S.moneyPeriod === "month") {
    html += `<div class="card" style="padding:10px 14px">
      <div class="between small">
        <span class="muted">🔥 Прогноз к концу месяца (Burn-Rate):</span>
        <b>~${fmtMoney(summary.projected_month)} сум</b>
      </div>
    </div>`;
  }

  html += `<div class="mtab-scroll">${seg([
    ["ops", "Журнал", `${recent.length}`],
    ["opt", "Аудит"],
    ["osv", "ОСВ"],
    ["debts", "Долги", `${debts.length}`],
    ["subs", "Подписки", `${subs.length}`],
  ], S.moneyTab, "mtab")}</div>`;

  if (S.moneyTab === "opt") {
    html += renderOptimizationTab(audit, summary);
  } else if (S.moneyTab === "osv") {
    html += renderOsvTab(osv);
  } else if (S.moneyTab === "debts") {
    html += renderDebtsTab(debts, accounts);
  } else if (S.moneyTab === "subs") {
    html += renderSubsTab(subs);
  } else {
    html += renderJournalTab(recent, accounts);
  }

  if (S.detailTxId) {
    const detTx = recent.find((t) => t.id === S.detailTxId);
    if (detTx) html += renderTxDetailModal(detTx);
  }
  if (S.receiptModal) {
    html += renderReceiptModal(S.receiptModal);
  }
  return html;
}

function renderOptimizationTab(audit, summary) {
  const cats = summary.expense_by_category || [];
  const totalExp = Math.max(1, +(summary.expense || 0));
  if (!cats.length && (!audit || !audit.total_expense)) {
    return empty("🔍", "За этот период трат нет", "Добавьте расход кнопкой «Записать» выше.");
  }
  let out = "";
  if (audit && audit.groups) {
    const gE = audit.groups.essential || { total: 0, share_pct: 0 };
    const gD = audit.groups.discretionary || { total: 0, share_pct: 0 };
    const gL = audit.groups.leakage || { total: 0, share_pct: 0 };
    out += `<div class="card">
      <div class="between">
        <b>✂️ Структура трат и оптимизация</b>
        ${audit.savings_rate_pct != null ? `<span class="pill ${audit.savings_rate_pct >= 15 ? "tone-ok" : "tone-warn"}">Сбережения ${audit.savings_rate_pct > 0 ? "+" : ""}${audit.savings_rate_pct}%</span>` : ""}
      </div>
      <div class="stack-bar" style="margin-top:10px">
        ${gE.share_pct > 0 ? `<i style="width:${gE.share_pct}%;background:#3b82f6"></i>` : ""}
        ${gD.share_pct > 0 ? `<i style="width:${gD.share_pct}%;background:#f59e0b"></i>` : ""}
        ${gL.share_pct > 0 ? `<i style="width:${gL.share_pct}%;background:#ef4444"></i>` : ""}
      </div>
      <div class="opt-grid">
        <div class="opt-item"><span class="dot" style="background:#3b82f6"></span><div><div class="tiny muted">Обязательные</div><b>${fmtMoney(gE.total)}</b> <span class="tiny muted">${Math.round(gE.share_pct)}%</span></div></div>
        <div class="opt-item"><span class="dot" style="background:#f59e0b"></span><div><div class="tiny muted">Гибкие (экономия)</div><b>${fmtMoney(gD.total)}</b> <span class="tiny muted">${Math.round(gD.share_pct)}%</span></div></div>
        <div class="opt-item"><span class="dot" style="background:#ef4444"></span><div><div class="tiny muted">Утечки (сверка)</div><b>${fmtMoney(gL.total)}</b> <span class="tiny muted">${Math.round(gL.share_pct)}%</span></div></div>
      </div>
      ${audit.small_tickets && audit.small_tickets.count > 0 ? `<div class="leak-banner">
        ☕ <span>Мелкие чеки до ${fmtMoney(audit.small_tickets.threshold_uzs)} сум:</span>
        <b>${fmtMoney(audit.small_tickets.total)} сум (${audit.small_tickets.count} шт.)</b>
      </div>` : ""}
    </div>`;

    if (audit.anomalies && audit.anomalies.length) {
      out += `<div class="card">
        <div class="name" style="margin-bottom:8px">⚠️ Рост к среднему за 3 месяца</div>
        ${audit.anomalies.map((an) => `<div class="between small" style="padding:5px 0;border-top:1px solid var(--line)">
          <span>${CAT_ICONS[an.category] || "📦"} <b>${esc(an.category)}</b></span>
          <span>${fmtMoney(an.spent)} <span class="pill tone-bad">+${Math.round(an.growth_pct)}%</span></span>
        </div>`).join("")}
      </div>`;
    }

    if (audit.top_merchants && audit.top_merchants.length) {
      out += `<div class="card">
        <div class="name" style="margin-bottom:8px">🏪 Топ точек, куда уходят деньги</div>
        ${audit.top_merchants.slice(0, 6).map((m) => `<div class="between small" style="padding:6px 0;border-top:1px solid var(--line)">
          <div><b>${esc(m.label)}</b><div class="tiny muted">${m.count} чек(ов) · ср. ${fmtMoney(m.avg_check)}</div></div>
          <b>${fmtMoney(m.total)} сум</b>
        </div>`).join("")}
      </div>`;
    }
  }

  if (cats.length) {
    const stack = `<div class="stack-bar">${cats.slice(0, 6).map((c, i) => `<i style="width:${Math.max(3, (c[1] / totalExp) * 100).toFixed(1)}%;background:${CAT_COLORS[i % CAT_COLORS.length]}"></i>`).join("")}</div>`;
    out += `<div class="card"><div class="name" style="margin-bottom:8px">📊 Категории расходов</div>${stack}${cats.map((c, i) => {
      const catName = c[0], amt = c[1], cnt = c[2], pct = Math.round((amt / totalExp) * 100);
      return `<div style="margin-top:11px">
        <div class="between small">
          <span>${CAT_ICONS[catName] || "📦"} <b>${esc(catName)}</b> <span class="muted">(${cnt} шт.)</span></span>
          <span><b>${fmtMoney(amt)}</b> сум · <span class="muted">${pct}%</span></span>
        </div>
        <div class="bar" style="margin:6px 0 0;height:6px"><i style="width:${pct}%;background:${CAT_COLORS[i % CAT_COLORS.length]}"></i></div>
      </div>`;
    }).join("")}</div>`;
  }
  return out;
}

function renderOsvTab(osv) {
  if (!osv || !osv.rows || !osv.rows.length) {
    return empty("📑", "Оборотов за период нет", "После первых проводок здесь появится оборотно-сальдовая ведомость.");
  }
  const rows = osv.rows.filter((r) => r.debit_turn || r.credit_turn || r.closing_bal);
  return `<div class="card">
    <div class="between" style="margin-bottom:10px">
      <b>📑 Оборотно-сальдовая (ОСВ)</b>
      <span class="pill ${osv.balanced ? "tone-ok" : "tone-bad"}">${osv.balanced ? "Дт = Кт ✅" : "Расхождение ⚠️"}</span>
    </div>
    <div class="osv-head"><span>Счёт</span><span>Оборот Дт / Кт</span><span>Сальдо</span></div>
    ${rows.map((r) => `<div class="osv-row">
      <div class="osv-acc"><span class="osv-code">${esc(r.code)}</span> ${esc(r.icon || "")} <b>${esc(r.name)}</b></div>
      <div class="osv-turn tiny"><span style="color:var(--ok)">Дт ${fmtMoney(r.debit_turn)}</span><br><span style="color:var(--bad)">Кт ${fmtMoney(r.credit_turn)}</span></div>
      <div class="osv-bal"><b>${fmtMoney(r.closing_bal)}</b></div>
    </div>`).join("")}
    <div class="osv-total between small">
      <span>Итого обороты:</span>
      <b>Дт ${fmtMoney(osv.total_debit)} = Кт ${fmtMoney(osv.total_credit)}</b>
    </div>
  </div>`;
}

function renderDebtsTab(debts, accounts) {
  if (!debts.length) return empty("🤝", "Активных долгов нет", "Никто никому не должен. В чате можно написать: «одолжил Алишеру 100к с карты».");
  const accList = accounts.length ? accounts : [{ name: "карта", icon: "💳" }, { name: "наличные", icon: "💵" }];
  return debts.map((db) => {
    const isGiven = db.direction === "given";
    const isOpen = S.debtPayId === db.id;
    return `<div class="card">
      <div class="between">
        <div>
          <span class="pill ${isGiven ? "tone-ok" : "tone-bad"}">${isGiven ? "1200 · Мне должны" : "2010 · Я должен"}</span>
          <div class="name" style="margin-top:6px">${esc(db.person)}</div>
          ${db.description ? `<div class="muted small">${esc(db.description)}</div>` : ""}
        </div>
        <div style="text-align:right">
          <b style="font-size:17px">${fmtMoney(db.amount)} сум</b>
          ${db.due_date ? `<div class="muted tiny">до ${esc(db.due_date)}</div>` : ""}
          <div style="margin-top:6px">
            <button class="btn tonal sm" data-a="debttoggle" data-id="${db.id}">${isOpen ? "Скрыть" : "Возврат"}</button>
          </div>
        </div>
      </div>
      ${isOpen ? `<div class="inline-drawer">
        <div class="form-row">
          <input class="inp" id="debtAmt_${db.id}" type="number" inputmode="decimal" value="${Math.round(+db.amount)}" placeholder="Сумма возврата">
          <select class="sel" id="debtAcc_${db.id}">
            ${accList.map((a) => `<option value="${esc(a.name)}">${esc(a.icon || "💳")} ${esc(a.name)}</option>`).join("")}
          </select>
        </div>
        <button class="btn ok sm block" style="margin-top:8px" data-a="debtclose" data-id="${db.id}" data-person="${esc(db.person)}">Провести возврат</button>
      </div>` : ""}
    </div>`;
  }).join("");
}

function renderSubsTab(subs) {
  if (!subs.length) return empty("🔁", "Подписок пока нет", "Регулярные списания (интернет, связь, сервисы) появятся здесь.");
  return subs.map((s) => `<div class="card">
    <div class="between">
      <div>
        <div class="name">${esc(s.title)}</div>
        <div class="muted small">Каждое <b>${s.billing_day}</b>-е число · ${esc(s.category)}</div>
      </div>
      <div style="text-align:right">
        <b>${fmtMoney(s.amount)} ${esc(s.currency)}</b>
        <div style="margin-top:6px">
          <button class="btn tonal sm" data-a="subpay" data-id="${s.id}" data-title="${esc(s.title)}" data-amount="${s.amount}" data-cur="${esc(s.currency)}" data-cat="${esc(s.category)}">Списать</button>
        </div>
      </div>
    </div>
  </div>`).join("");
}

function renderJournalTab(recent, accounts) {
  const toggleBar = `<div class="between" style="margin:2px 2px 8px">
    <span class="muted tiny">Иммутабельный журнал (Дт = Кт)</span>
    <button class="chip ${S.showStorno ? "tone-warn" : ""}" data-a="togglestorno">${S.showStorno ? "👁 Скрыть сторно" : "↩︎ Показать сторно"}</button>
  </div>`;
  if (!recent.length) return toggleBar + empty("🧾", "Проводок пока нет", "Нажмите «Записать», чтобы внести первую операцию.");
  const accList = accounts.length ? accounts : [{ name: "карта", icon: "💳" }, { name: "наличные", icon: "💵" }, { name: "копилка", icon: "🏦" }];

  return toggleBar + `<div class="card">${recent.map((tx) => {
    const isInc = tx.kind === "income" || tx.kind === "opening" || tx.kind === "debt_taken";
    const isTr = tx.kind === "transfer" || tx.kind === "debt_repay";
    const isStorno = tx.kind === "storno";
    const isRev = Boolean(tx.is_reversed);
    const sign = isStorno ? "↩ " : (isInc ? "+" : isTr ? "⇄ " : "−");
    const icoChar = isStorno ? "↩️" : (isTr ? "🔁" : (CAT_ICONS[tx.category] || "💳"));
    const title = tx.description || tx.category || (isTr ? `${tx.account} → ${tx.to_account}` : "Проводка");
    const receipts = tx.receipts || [];
    const canEdit = !isRev && !isStorno && (tx.kind === "expense" || tx.kind === "income") && tx.entry_type !== "split";
    const isEditing = S.editTxId === tx.id;
    const cats = tx.kind === "income" ? INC_CATS : EXP_CATS;

    return `<div class="tx-block ${isRev ? "tx-rev" : ""}">
      <div class="tx-row">
        <div class="tx-ico" data-a="txdetail" data-id="${tx.id}" style="cursor:pointer">${icoChar}</div>
        <div class="grow tx-tap" data-a="txdetail" data-id="${tx.id}" style="min-width:0;cursor:pointer">
          <div class="name" style="font-size:14.5px;${isRev ? "text-decoration:line-through;opacity:0.65" : ""}">${esc(title)}</div>
          ${tx.posting ? `<div class="posting-tag">${esc(tx.posting)}</div>` : ""}
          <div class="tx-meta-line muted tiny">
            <span>${dm(tx.created_at)} · <b>#${tx.id}</b>${isRev ? ` · сторно #${tx.reversed_by_id}` : ""}</span>
            ${receipts.length ? `<span class="rc-inline ${receipts.some((r) => r.status === "uploaded") ? "ok" : "pending"}">🧾 Чек${receipts.length > 1 ? ` (${receipts.length})` : ""}</span>` : ""}
          </div>
        </div>
        <div style="text-align:right;flex-shrink:0">
          <div class="tx-amt ${isStorno ? "" : (isInc ? "inc" : "exp")}" data-a="txdetail" data-id="${tx.id}" style="cursor:pointer">${sign}${fmtMoney(tx.amount)}</div>
          ${!isStorno ? `<div class="tx-actions">
            <button class="chip xs" data-a="attachreceipt" data-id="${tx.id}" title="Прикрепить чек">📎</button>
            ${canEdit ? `<button class="chip xs" data-a="txedit" data-id="${tx.id}" title="Исправить через сторно">✏️</button>` : ""}
            ${!isRev ? `<button class="chip xs" data-a="txvoid" data-id="${tx.id}" title="Сторнировать проводку">↩︎</button>` : ""}
          </div>` : ""}
        </div>
      </div>
      ${isEditing ? `<div class="inline-drawer">
        <div class="tiny muted" style="margin-bottom:6px">Исправление создаст обратное сторно #${tx.id} и новую проводку:</div>
        <div class="form-row">
          <select class="sel" id="editCat_${tx.id}">
            ${cats.map((c) => `<option value="${esc(c)}" ${c === tx.category ? "selected" : ""}>${CAT_ICONS[c] || "📦"} ${esc(c)}</option>`).join("")}
          </select>
          <select class="sel" id="editAcc_${tx.id}">
            ${accList.map((a) => `<option value="${esc(a.name)}" ${a.name === tx.account ? "selected" : ""}>${esc(a.icon || "💳")} ${esc(a.name)}</option>`).join("")}
          </select>
        </div>
        <div class="row" style="gap:8px;margin-top:8px">
          <button class="btn ok sm grow" data-a="txcorrect" data-id="${tx.id}">Сохранить (Сторно + Новая)</button>
          <button class="btn tonal sm" data-a="txedit" data-id="${tx.id}">Отмена</button>
        </div>
      </div>` : ""}
    </div>`;
  }).join("")}</div>`;
}

function renderTxDetailModal(tx) {
  const isInc = tx.kind === "income" || tx.kind === "opening" || tx.kind === "debt_taken";
  const isTr = tx.kind === "transfer" || tx.kind === "debt_repay";
  const isStorno = tx.kind === "storno";
  const isRev = Boolean(tx.is_reversed);
  const sign = isStorno ? "↩ " : (isInc ? "+" : isTr ? "⇄ " : "−");
  const receipts = tx.receipts || [];
  const title = tx.description || tx.category || (isTr ? `${tx.account} → ${tx.to_account}` : "Проводка");

  return `<div class="modal-backdrop" data-a="closedetail">
    <div class="modal-card compact-sheet" onclick="event.stopPropagation()">
      <div class="between" style="margin-bottom:8px">
        <div class="row" style="gap:6px">
          <span class="pill">#${tx.id}</span>
          <span class="muted tiny">${dm(tx.created_at)}</span>
        </div>
        <button class="chip xs" data-a="closedetail">✕</button>
      </div>
      <div class="name" style="font-size:16px">${esc(title)}</div>
      <div class="tx-amt ${isStorno ? "" : (isInc ? "inc" : "exp")}" style="font-size:21px;margin:4px 0 8px">${sign}${fmtMoney(tx.amount)} сум</div>
      ${tx.posting ? `<div class="posting-tag" style="white-space:normal">${esc(tx.posting)}</div>` : ""}
      <div class="detail-kv">
        ${tx.category ? `<div><span class="muted">Категория:</span> <b>${esc(tx.category)}</b></div>` : ""}
        ${tx.account ? `<div><span class="muted">Счёт:</span> <b>${esc(tx.account)}${tx.to_account ? ` → ${esc(tx.to_account)}` : ""}</b></div>` : ""}
        ${tx.merchant ? `<div><span class="muted">Контрагент:</span> <b>${esc(tx.merchant)}</b></div>` : ""}
        ${isRev ? `<div style="color:var(--warn,#f59e0b)">Сторнировано проводкой #${tx.reversed_by_id}</div>` : ""}
      </div>
      ${receipts.length ? `<div class="detail-receipts">
        <div class="tiny muted" style="margin-bottom:6px">Прикреплённые чеки (${receipts.length}):</div>
        ${receipts.map((r) => `<div class="detail-rc-row">
          <div class="grow" style="min-width:0">
            <div class="small" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">🧾 ${esc(r.filename)}</div>
            <div class="tiny muted">${r.status === "uploaded" ? "☁️ На Google Диске (Receipts)" : (r.status === "failed" ? "⚠️ Ошибка загрузки" : "⏳ В очереди на Google Диск")}</div>
          </div>
          <div class="row" style="gap:5px;flex-shrink:0">
            <button class="btn tonal sm" data-a="sendreceipt" data-id="${r.id}">📤 В чат</button>
            <button class="chip xs" data-a="openreceipt" data-id="${r.id}" data-url="${esc(r.gdrive_url || "")}" title="Открыть">👁</button>
          </div>
        </div>`).join("")}
      </div>` : ""}
      ${!isStorno ? `<div class="row" style="gap:6px;margin-top:12px;flex-wrap:wrap">
        <button class="btn tonal sm grow" data-a="attachreceipt" data-id="${tx.id}">📎 Прикрепить чек</button>
        ${!isRev ? `<button class="btn tonal sm" data-a="txvoid" data-id="${tx.id}">↩︎ Сторно</button>` : ""}
      </div>` : ""}
    </div>
  </div>`;
}

function renderReceiptModal(m) {
  const isPdf = (m.mime_type || "").includes("pdf");
  return `<div class="modal-backdrop" data-a="closereceipt">
    <div class="modal-card" onclick="event.stopPropagation()">
      <div class="between" style="margin-bottom:10px">
        <b class="small">${esc(m.filename || "Чек")}</b>
        <button class="chip" data-a="closereceipt">✕</button>
      </div>
      ${m.data_url && !isPdf ? `<img class="receipt-img" src="${m.data_url}" alt="Чек">` : `<div class="muted small" style="padding:18px 0;text-align:center">${isPdf ? "PDF-чек находится в очереди синхронизации с Google Диском." : "Превью недоступно."}</div>`}
      <div class="muted tiny" style="margin-top:8px;text-align:center">⏳ Чек сохранён в базе и скоро уйдёт в папку «Чеки» на Google Диске.</div>
    </div>
  </div>`;
}

function renderTxForm(accounts) {
  const cats = S.txKind === "income" ? INC_CATS : EXP_CATS;
  const accList = (accounts && accounts.length) ? accounts : [
    { name: "карта", icon: "💳" }, { name: "наличные", icon: "💵" }, { name: "копилка", icon: "🏦" }
  ];
  return `<div class="detail tx-form">
    ${seg([["expense", "➖ Расход"], ["income", "➕ Доход"], ["transfer", "🔁 Перевод"]], S.txKind, "txkind")}
    <div class="form-row">
      <input class="inp" id="txAmount" type="number" inputmode="decimal" placeholder="Сумма (напр. 45000)" min="1">
      <select class="sel" id="txCurrency" aria-label="Валюта">
        <option value="UZS">UZS</option>
        <option value="USD">USD ($)</option>
        <option value="EUR">EUR (€)</option>
        <option value="RUB">RUB (₽)</option>
      </select>
    </div>
    <div class="form-row">
      ${S.txKind === "transfer" ? `<select class="sel" id="txToAccount" aria-label="Куда">
        ${accList.map((a, i) => `<option value="${esc(a.name)}" ${i === 1 ? "selected" : ""}>→ ${esc(a.icon || "💵")} ${esc(a.name)}</option>`).join("")}
      </select>` : `<select class="sel" id="txCategory" aria-label="Категория">
        ${cats.map((c) => `<option value="${esc(c)}">${CAT_ICONS[c] || "📦"} ${esc(c)}</option>`).join("")}
      </select>`}
      <select class="sel" id="txAccount" aria-label="Счёт">
        ${accList.map((a) => `<option value="${esc(a.name)}">${esc(a.icon || "💳")} ${esc(a.name)}</option>`).join("")}
      </select>
    </div>
    <input class="inp" id="txDesc" type="text" placeholder="${S.txKind === "transfer" ? "Комментарий к переводу" : "Описание / магазин (напр. Корзинка, кофе)"}">
    <label class="file-pick-row">
      <span>📎 Прикрепить чек (фото / PDF, необязательно)</span>
      <input type="file" id="txReceiptFile" accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.txt" data-a="armpicker">
    </label>
    <button class="btn ok block" data-a="txsubmit">${ico("check")}Провести операцию</button>
  </div>`;
}

// Клиентское сжатие фото чека (<= 1400px JPEG q=0.82) для быстрой загрузки и экономии места
async function compressReceiptFile(file) {
  if (!file) return null;
  if (file.type === "application/pdf" || !file.type.startsWith("image/")) {
    if (file.size > 15 * 1024 * 1024) throw new Error("Файл больше 15 МБ");
    const dataUrl = await new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = () => rej(new Error("Не удалось прочитать файл"));
      r.readAsDataURL(file);
    });
    return { filename: file.name || "receipt.pdf", mime_type: file.type || "application/pdf", data_base64: dataUrl };
  }
  const bmp = await new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => { URL.revokeObjectURL(url); res(img); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Не удалось открыть фото")); };
    img.src = url;
  });
  const maxSide = 1400;
  let w = bmp.naturalWidth || bmp.width, h = bmp.naturalHeight || bmp.height;
  if (w > maxSide || h > maxSide) {
    const k = maxSide / Math.max(w, h);
    w = Math.round(w * k);
    h = Math.round(h * k);
  }
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(bmp, 0, 0, w, h);
  const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
  const cleanName = (file.name || "receipt.jpg").replace(/\.[^.]+$/, "") + ".jpg";
  return { filename: cleanName, mime_type: "image/jpeg", data_base64: dataUrl };
}

let _pickGuardTimer = null;
function armFilePickerGuard() {
  S.pickingFile = true;
  clearTimeout(_pickGuardTimer);
  _pickGuardTimer = setTimeout(() => { S.pickingFile = false; }, 120000);
}
function releaseFilePickerGuard() {
  clearTimeout(_pickGuardTimer);
  _pickGuardTimer = setTimeout(() => { S.pickingFile = false; }, 1500);
}

let _receiptTargetEntryId = null;
function pickReceiptForEntry(entryId) {
  _receiptTargetEntryId = entryId;
  armFilePickerGuard();
  let inp = document.getElementById("globalReceiptPicker");
  if (!inp) {
    inp = document.createElement("input");
    inp.id = "globalReceiptPicker";
    inp.type = "file";
    inp.accept = "image/*,application/pdf,.doc,.docx,.xls,.xlsx,.txt";
    inp.hidden = true;
    document.body.appendChild(inp);
    inp.addEventListener("cancel", releaseFilePickerGuard);
    inp.addEventListener("change", async () => {
      const file = inp.files && inp.files[0];
      inp.value = "";
      releaseFilePickerGuard();
      if (!file || !_receiptTargetEntryId) return;
      const eid = _receiptTargetEntryId;
      toast("Сохраняю чек в очередь…");
      try {
        const packed = await compressReceiptFile(file);
        await post("money/receipt", { entry_id: eid, ...packed });
        toast("Чек поставлен в очередь на Google Диск ☁️");
        haptic("success");
        await load({ force: true, anim: "fade" });
      } catch (err) {
        toast((err && err.message) || "Не удалось загрузить чек");
        haptic("error");
      }
    });
  }
  inp.click();
}


function renderFreqRow(title, sub, prefKey, curVal, options) {
  return `<div class="notif-row">
    <div class="notif-head">
      <div><b>${esc(title)}</b>${sub ? `<span class="setting-sub">${esc(sub)}</span>` : ""}</div>
    </div>
    <div class="freq-pills">
      ${options.map(([val, label]) => `<button class="freq-pill ${curVal === val ? "on" : ""}" data-a="notiffreq" data-key="${esc(prefKey)}" data-val="${esc(val)}">${esc(label)}</button>`).join("")}
    </div>
  </div>`;
}

function renderTimeRow(title, sub, prefKey, curVal, presets) {
  return `<div class="notif-row">
    <div class="notif-head">
      <div><b>${esc(title)}</b>${sub ? `<span class="setting-sub">${esc(sub)}</span>` : ""}</div>
      <input type="time" class="time-inp" value="${esc(curVal)}" data-a="notiftime" data-key="${esc(prefKey)}" aria-label="${esc(title)}">
    </div>
    <div class="freq-pills">
      ${presets.map((t) => `<button class="freq-pill ${curVal === t ? "on" : ""}" data-a="notiffreq" data-key="${esc(prefKey)}" data-val="${esc(t)}">${esc(t)}</button>`).join("")}
    </div>
  </div>`;
}


const FIN_TOGGLE_META = [
  ["fin_evening_on", "Вечерний финансовый итог дня", "Расходы за день, остатки по счетам и Net Worth"],
  ["fin_subs_on", "Подписки и возврат долгов", "Утром в день списания подписки и за день до срока долга"],
  ["bot_model_footer", "Подпись «какая ИИ ответила»", "Под ответом бота — название модели, которая выполнила запрос"],
];

function renderSettings(d) {
  const prefs = getNotifPrefs(d && d.prefs);
  const toggleMap = {};
  ((d && d.toggles) || []).forEach((t) => { toggleMap[t.key] = Boolean(t.on); });
  const isOn = (key) => (key in toggleMap ? toggleMap[key] : true);

  const timeCard = `<div class="section-title">⏰ Расписание уведомлений</div>
    <div class="card notif-block">
      ${renderTimeRow("Вечерний итог дня", "Сводка трат и остатков вечером", "fin_evening_time", prefs.fin_evening_time, ["20:00", "21:00", "22:00", "23:00"])}
      ${renderFreqRow("Тихий час", "Интервал без звуковых уведомлений ночью по Ташкенту", "fin_quiet_hours", prefs.fin_quiet_hours, [
        ["23:30-05:50", "23:30 – 05:50"],
        ["00:00-06:00", "00:00 – 06:00"],
        ["off", "Без ограничений"],
      ])}
    </div>`;

  const togglesCard = `<div class="section-title">🔔 Оповещения</div>
    <div class="card menu">
      ${FIN_TOGGLE_META.map(([key, label, sub]) => `<button class="setting" data-a="setting" data-key="${esc(key)}">
        <span class="grow"><b>${esc(label)}</b><span class="setting-sub">${esc(sub)}</span></span>
        <span class="switch ${isOn(key) ? "on" : ""}"></span>
      </button>`).join("")}
    </div>`;

  return timeCard + togglesCard;
}

function heroFor(id, d) {
  if (!S.moneyUnlocked) return ["Финансы", "Подтвердите вход"];
  if (id === "settings") return ["Настройки", "Уведомления и безопасность"];
  return ["Финансы", d && d.summary ? `Расходы ${d.summary.title || "за период"}: ${fmtMoney(d.summary.expense)} сум` : "Счета, бюджет и Burn-Rate"];
}
const RENDER = { money: renderMoney, settings: renderSettings };

function errorView(e) {
  const kinds = {
    unauthorized: ["🔒", "Нет доступа", "Откройте приложение кнопкой из Finance Bot — данные видит только владелец."],
    network: ["📡", "Нет связи с ботом", "Проверьте интернет. Если бот на бесплатном Render, он мог заснуть — повторите через 30 секунд."],
    noapi: ["🧭", "Не указан адрес бота", "Откройте приложение кнопкой из бота или задайте API_URL в config.js."],
  };
  const [emoji, title, text] = kinds[e && e.kind] || ["⚠️", "Что-то пошло не так", (e && e.message) || "Попробуйте ещё раз."];
  return `<div class="card err"><div class="big">${emoji}</div><h3>${esc(title)}</h3><p class="muted small">${esc(text)}</p><button class="btn" data-a="retry">Повторить</button></div>`;
}

// ---------------------------------------------------------------- DOM и BiometricManager
if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id);
  const view = $("view"), loadbar = $("loadbar"), refreshBtn = $("refresh"), themeBtn = $("themeBtn");
  const SKELETON = '<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
  let toastTimer = 0, lastHtml = "", lastIcon = "", pressing = false, deferred = null, lastFetch = 0;

  function renderTabsBar() {
    $("tabsIn").innerHTML = TABS.map((t) => (
      `<button class="tab ${S.tab === t.id ? "on" : ""}" data-a="tab" data-tab="${t.id}">${ico(t.icon)}<span>${t.label}</span></button>`
    )).join("");
  }
  renderTabsBar();
  $("stampIco").innerHTML = ico("clock");

  function toast(text) {
    const el = $("toast"); el.textContent = text; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }
  const haptic = (kind) => { try { tg && tg.HapticFeedback && (kind ? tg.HapticFeedback.notificationOccurred(kind) : tg.HapticFeedback.selectionChanged()); } catch (e) { /* ignore */ } };

  function initBiometrics() {
    try {
      if (tg && tg.BiometricManager && !tg.BiometricManager.isInited) {
        tg.BiometricManager.init(() => {
          if (!S.moneyUnlocked) repaint(null);
        });
      }
    } catch (e) { /* ignore */ }
  }

  function triggerBiometricAuth() {
    const bm = tg && tg.BiometricManager;
    if (bm && bm.isInited && bm.isBiometricAvailable) {
      const runAuth = () => {
        S.bioScanning = true;
        repaint(null);
        bm.authenticate({ reason: "Подтвердите вход в Финансы" }, (ok) => {
          S.bioScanning = false;
          if (ok) {
            S.moneyUnlocked = true; S.pinBuffer = ""; S.pinError = false;
            renderTabsBar(); haptic("success"); toast("Вход выполнен 🔓");
            load({ anim: "fade" });
          } else {
            haptic("error"); toast("Биометрия не подтверждена — введите PIN"); repaint(null);
          }
        });
      };
      if (!bm.isAccessGranted) {
        bm.requestAccess({ reason: "Подтвердите вход в Финансы" }, (granted) => {
          if (granted) runAuth();
          else toast("Доступ к биометрии отклонён — используйте PIN-код");
        });
      } else runAuth();
      return;
    }
    if (!DEMO) { haptic("error"); toast("Биометрия недоступна на этом устройстве — введите PIN-код"); return; }
    if (S.bioScanning) return;
    S.bioScanning = true; repaint(null);
    setTimeout(() => {
      S.bioScanning = false; S.moneyUnlocked = true; S.pinBuffer = ""; S.pinError = false;
      renderTabsBar(); haptic("success"); toast("Отпечаток подтверждён 🔓 (демо)");
      load({ anim: "fade" });
    }, 520);
  }

  function syncThemeIcon() {
    if (!themeBtn) return;
    themeBtn.innerHTML = ico(document.documentElement.dataset.theme === "light" ? "moon" : "sun");
  }
  function applyTheme(light) {
    document.documentElement.dataset.theme = light ? "light" : "dark";
    syncThemeIcon();
    const bgHex = light ? "#f1f5f9" : "#060b16";
    const barHex = light ? "#ffffff" : "#060b16";
    try {
      tg && tg.setHeaderColor && tg.setHeaderColor(bgHex);
      tg && tg.setBackgroundColor && tg.setBackgroundColor(bgHex);
      tg && tg.setBottomBarColor && tg.setBottomBarColor(barHex);
    } catch (e) { /* ignore */ }
  }
  function setThemeFromEnv() {
    let saved = null;
    try { saved = localStorage.getItem("fin1:theme"); } catch (e) { /* ignore */ }
    const light = saved ? saved === "light" : (tg ? tg.colorScheme === "light" : matchMedia("(prefers-color-scheme: light)").matches);
    applyTheme(light);
  }

  const setBusy = (on) => { loadbar.classList.toggle("on", on); refreshBtn.classList.toggle("spin", on); };
  const stampText = (t) => (DEMO ? "демо" : t ? ago(t) : "");

  function chrome(id, data, stamp) {
    const [title, sub] = heroFor(id, data);
    $("title").textContent = title;
    $("subtitle").textContent = sub || "\u00a0";
    $("stamp").textContent = stampText(stamp);
    const icon = !S.moneyUnlocked ? "lock" : (HERO_ICON[id] || "money");
    if (icon !== lastIcon) { $("badge").innerHTML = ico(icon); lastIcon = icon; }
    renderTabsBar();
    refreshBtn.hidden = !S.moneyUnlocked;
  }

  function afterPaint() {
    requestAnimationFrame(() => view.querySelectorAll(".progress i[data-w]").forEach((i) => { i.style.width = `${i.dataset.w}%`; }));
  }

  function show(html, anim) {
    if (html === lastHtml && !anim) return;
    view.innerHTML = html; lastHtml = html;
    view.className = "";
    if (anim) { const cls = `enter-${anim}`; void view.offsetWidth; view.classList.add(cls); setTimeout(() => view.classList.remove(cls), 260); }
    afterPaint();
  }

  function paint(id, data, stamp, opts = {}) {
    if (opts.token != null && opts.token !== reqId) return;
    if (opts.bg && pressing) { deferred = () => paint(id, data, stamp, opts); return; }
    chrome(id, data, stamp);
    if (!S.moneyUnlocked || S.pinSetupMode) {
      show(renderVaultGate(), opts.anim);
      return;
    }
    if (!data) { show(SKELETON, opts.anim); return; }
    show(RENDER[id](data), opts.anim);
    const [t, s] = heroFor(id, data);
    $("title").textContent = t; $("subtitle").textContent = s || "\u00a0";
  }

  async function load(opts = {}) {
    const { force = false, anim = "fade" } = opts;
    const my = ++reqId, id = current(), path = pathFor(id);
    if (!S.moneyUnlocked) { paint(id, null, 0, { anim }); setBusy(false); return; }
    if (!path) { paint(id, null, 0, { anim }); setBusy(false); return; }
    const e = cget(path);
    paint(id, e && e.data, e && e.t, { anim });
    if (e && !force && Date.now() - e.t < ttlOf(id)) { setBusy(false); return; }
    setBusy(true);
    try {
      const data = await api(path, force);
      cset(path, data); lastFetch = Date.now();
      paint(id, data, lastFetch, { bg: true, token: my });
    } catch (err) {
      if (my !== reqId) return;
      if (e) toast("Нет связи — показаны сохранённые данные");
      else show(errorView(err));
    } finally {
      if (my === reqId) setBusy(false);
    }
  }

  const repaint = (anim) => {
    const id = current();
    if (!S.moneyUnlocked || S.pinSetupMode) { paint(id, null, 0, { anim }); return; }
    const e = cget(pathFor(id));
    if (e) paint(id, e.data, e.t, { anim });
  };

  const actions = {
    tab: (el) => { const t = el.dataset.tab; if (S.tab !== t) { S.tab = t; load(); } },
    bioauth: () => triggerBiometricAuth(),
    pinkey: async (el) => {
      if (S.pinBuffer.length >= 4) return;
      S.pinError = false;
      S.pinBuffer += String(el.dataset.digit || "");
      repaint(null);
      if (S.pinBuffer.length === 4) {
        if (S.pinSetupMode) {
          await setSavedPin(S.pinBuffer);
          S.pinSetupMode = false; S.pinBuffer = "";
          haptic("success"); toast("Новый PIN-код сохранён 🔐");
          load({ anim: "fade" });
          return;
        }
        if (await checkSavedPin(S.pinBuffer)) {
          S.moneyUnlocked = true; S.pinBuffer = "";
          renderTabsBar(); haptic("success"); toast("Финансы разблокированы 🔓");
          load({ anim: "fade" });
        } else {
          S.pinError = true; haptic("error"); toast("Неверный PIN-код"); repaint(null);
          setTimeout(() => { S.pinBuffer = ""; S.pinError = false; repaint(null); }, 420);
        }
      }
    },
    pinback: () => { if (!S.pinBuffer.length) return; S.pinBuffer = S.pinBuffer.slice(0, -1); S.pinError = false; repaint(null); },
    pinsetup: () => { S.pinSetupMode = true; S.pinBuffer = ""; S.pinError = false; repaint("fade"); },
    pincancel: () => { S.pinSetupMode = false; S.pinBuffer = ""; repaint("fade"); },
    lockmoney: () => { S.moneyUnlocked = false; S.pinBuffer = ""; S.txFormOpen = false; renderTabsBar(); toast("Заблокировано 🔒"); repaint("fade"); },
    hidebal: () => { S.hideBalances = !S.hideBalances; repaint(null); },
    theme: () => {
      const nextLight = document.documentElement.dataset.theme !== "light";
      try { localStorage.setItem("fin1:theme", nextLight ? "light" : "dark"); } catch (e) { /* ignore */ }
      applyTheme(nextLight);
      toast(nextLight ? "Светлая тема" : "Тёмная тема");
    },
    refresh: () => { if (refreshBtn.classList.contains("spin")) return; toast("Обновляю…"); load({ force: true, anim: null }); },
    retry: () => load({ force: true }),
    notiffreq: async (el) => {
      const key = el.dataset.key, val = el.dataset.val;
      if (!key || val == null) return;
      saveNotifPref(key, val); repaint(null);
      try { await post("settings", { pref_key: key, pref_value: val }); } catch (e) { /* ignore */ }
      toast("Настройка сохранена ✅"); haptic("success");
    },
    setting: async (el) => {
      const key = el.dataset.key, sw = el.querySelector(".switch"), on = !sw.classList.contains("on");
      sw.classList.toggle("on", on);
      try {
        await post("settings", { key, value: on });
      } catch (err) { sw.classList.toggle("on", !on); toast("Не удалось сохранить"); }
    },
    mperiod: (el) => { S.moneyPeriod = el.dataset.k; load({ anim: "fade" }); },
    mtab: (el) => { S.moneyTab = el.dataset.k; repaint("fade"); },
    toggleform: () => { S.txFormOpen = !S.txFormOpen; repaint("fade"); },
    txkind: (el) => { S.txKind = el.dataset.k; repaint(null); },
    togglestorno: () => { S.showStorno = !S.showStorno; load({ force: true, anim: "fade" }); },
    txedit: (el) => { const id = Number(el.dataset.id); S.editTxId = S.editTxId === id ? null : id; repaint(null); },
    txcorrect: async (el) => {
      const id = Number(el.dataset.id);
      const catEl = $(`editCat_${id}`), accEl = $(`editAcc_${id}`);
      el.disabled = true;
      try {
        await post("money/tx/correct", { id, category: catEl ? catEl.value : null, account: accEl ? accEl.value : null });
        S.editTxId = null; toast("Исправлено через сторно ✅"); haptic("success");
        await load({ force: true, anim: "fade" });
      } catch (err) { toast((err && err.message) || "Не удалось исправить проводку"); haptic("error"); }
      finally { el.disabled = false; }
    },
    attachreceipt: (el) => { pickReceiptForEntry(Number(el.dataset.id)); },
    openreceipt: async (el) => {
      const url = el.dataset.url;
      if (url) { if (tg && tg.openLink) tg.openLink(url); else window.open(url, "_blank"); return; }
      try {
        const rec = await api(`money/receipt/${Number(el.dataset.id)}`, true);
        if (rec && rec.gdrive_url) { if (tg && tg.openLink) tg.openLink(rec.gdrive_url); else window.open(rec.gdrive_url, "_blank"); }
        else if (rec) { S.receiptModal = rec; repaint(null); }
      } catch (err) { toast("Не удалось открыть чек"); }
    },
    closereceipt: () => { S.receiptModal = null; repaint(null); },
    txdetail: (el) => { S.detailTxId = Number(el.dataset.id); repaint(null); },
    closedetail: () => { S.detailTxId = null; repaint(null); },
    armpicker: () => { armFilePickerGuard(); },
    sendreceipt: async (el) => {
      if (el.disabled) return;
      el.disabled = true;
      try { await post("money/receipt/send", { id: Number(el.dataset.id) }); toast("Чек отправлен в чат 📤"); haptic("success"); }
      catch (err) { toast((err && err.message) || "Не удалось отправить чек в чат"); haptic("error"); }
      finally { el.disabled = false; }
    },
    debttoggle: (el) => { const id = Number(el.dataset.id); S.debtPayId = S.debtPayId === id ? null : id; repaint(null); },
    txsubmit: async (el) => {
      const amtEl = $("txAmount"), curEl = $("txCurrency"), catEl = $("txCategory"), accEl = $("txAccount"), toAccEl = $("txToAccount"), descEl = $("txDesc"), fileEl = $("txReceiptFile");
      const amount = parseFloat(amtEl && amtEl.value);
      if (!amount || amount <= 0) { toast("Введите сумму больше нуля"); return; }
      const payload = {
        kind: S.txKind, amount,
        currency: curEl ? curEl.value : "UZS",
        category: S.txKind === "transfer" ? null : (catEl ? catEl.value : "другое"),
        account: accEl ? accEl.value : "карта",
        to_account: S.txKind === "transfer" && toAccEl ? toAccEl.value : null,
        description: descEl ? descEl.value.trim() : "",
      };
      el.disabled = true;
      try {
        const res = await post("money/tx", payload);
        const file = fileEl && fileEl.files && fileEl.files[0];
        if (file && res && res.tx && res.tx.id) {
          const packed = await compressReceiptFile(file);
          await post("money/receipt", { entry_id: res.tx.id, ...packed });
        }
        S.txFormOpen = false;
        toast(file ? "Проводка и чек сохранены ✅" : "Проводка проведена ✅");
        haptic("success");
        await load({ force: true, anim: "fade" });
      } catch (err) { toast((err && err.message) || "Ошибка при сохранении"); haptic("error"); }
      finally { el.disabled = false; }
    },
    debtclose: async (el) => {
      if (el.disabled) return;
      const id = Number(el.dataset.id);
      const amtEl = $(`debtAmt_${id}`), accEl = $(`debtAcc_${id}`);
      const amount = amtEl ? parseFloat(amtEl.value) : 0;
      const account = accEl ? accEl.value : "карта";
      el.disabled = true;
      try {
        await post("money/debt/settle", { id, amount: amount > 0 ? amount : null, account });
        S.debtPayId = null; toast(`Возврат по долгу «${el.dataset.person}» проведён ✅`); haptic("success");
        await load({ force: true, anim: "fade" });
      } catch (err) { toast((err && err.message) || "Не удалось провести возврат"); }
      finally { el.disabled = false; }
    },
    txvoid: async (el) => {
      if (el.disabled) return;
      el.disabled = true;
      try {
        await post("money/tx/void", { id: Number(el.dataset.id) });
        toast("Сторно проведено ↩︎"); haptic("success");
        await load({ force: true, anim: "fade" });
      } catch (err) { toast((err && err.message) || "Не удалось провести сторно"); }
      finally { el.disabled = false; }
    },
    subpay: async (el) => {
      const d = el.dataset;
      el.disabled = true;
      try {
        await post("money/subscription/charge", { id: Number(d.id) });
        toast(`Списание «${d.title}» записано ✅`); haptic("success");
        S.moneyTab = "ops";
        await load({ force: true, anim: "fade" });
      } catch (err) { toast((err && err.message) || "Не удалось записать списание"); }
      finally { el.disabled = false; }
    },
  };

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-a]");
    if (!el || el.disabled) return;
    if (el.tagName === "INPUT" && el.type === "time") return;
    const a = el.dataset.a;
    if (!["refresh", "setting"].includes(a)) haptic();
    if (actions[a]) actions[a](el, ev);
  });

  document.addEventListener("change", async (ev) => {
    const el = ev.target.closest("input[data-a='notiftime']");
    if (!el) return;
    const key = el.dataset.key, val = el.value;
    if (!key || !val) return;
    try { await post("settings", { pref_key: key, pref_value: val }); }
    catch (e) { toast((e && e.message) || "Не удалось сохранить время"); haptic("error"); return; }
    saveNotifPref(key, val); repaint(null); toast(`Время обновлено: ${val} ⏰`); haptic("success");
  });

  const release = () => { pressing = false; if (deferred) { const f = deferred; deferred = null; setTimeout(f, 60); } };
  document.addEventListener("pointerdown", () => { pressing = true; }, { passive: true, capture: true });
  ["pointerup", "pointercancel"].forEach((t) => document.addEventListener(t, release, { passive: true, capture: true }));

  if (tg) {
    tg.ready();
    tg.expand();
    try { if (tg.disableVerticalSwipes) tg.disableVerticalSwipes(); } catch (e) { /* ignore */ }
    try { if (tg.requestFullscreen) tg.requestFullscreen(); } catch (e) { /* ignore */ }
    tg.onEvent && tg.onEvent("themeChanged", setThemeFromEnv);
  }
  initBiometrics();
  setThemeFromEnv();
  load();

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (S.pickingFile) return;
      S.moneyUnlocked = false;
      S.pinBuffer = "";
    } else {
      if (S.pickingFile) { releaseFilePickerGuard(); return; }
      load({ anim: null });
    }
  });
}

// ---------------------------------------------------------------- интерактивное демо-состояние
const demoMoneyState = {
  accounts: [
    { id: 1, name: "карта", icon: "💳", balance: 1485000 },
    { id: 2, name: "наличные", icon: "💵", balance: 320000 },
  ],
  recent: [
    { id: 108, kind: "expense", amount: 68000, category: "продукты", account: "карта", description: "Корзинка (молоко, фрукты, хлеб)", created_at: "2026-11-13T12:40:00+05:00" },
    { id: 107, kind: "expense", amount: 24000, category: "транспорт", account: "карта", description: "Yandex Go до университета", created_at: "2026-11-13T08:10:00+05:00" },
    { id: 106, kind: "expense", amount: 42000, category: "еда", account: "наличные", description: "Обед с однокурсниками", created_at: "2026-11-12T13:30:00+05:00" },
    { id: 105, kind: "income", amount: 850000, category: "стипендия", account: "карта", description: "Стипендия за ноябрь", created_at: "2026-11-10T16:15:00+05:00" },
    { id: 104, kind: "expense", amount: 257000, category: "подписки", account: "карта", description: "Подписка ChatGPT Plus [20 USD × 12850]", created_at: "2026-11-08T19:00:00+05:00" },
    { id: 103, kind: "expense", amount: 195000, category: "продукты", account: "карта", description: "Закупка в Makro", created_at: "2026-11-05T18:20:00+05:00" },
    { id: 102, kind: "expense", amount: 90000, category: "учёба", account: "наличные", description: "Распечатка материалов и тетради", created_at: "2026-11-03T11:00:00+05:00" },
  ],
  debts: [
    { id: 1, person: "Алишер", amount: 120000, direction: "given", description: "Одолжил на билеты и обед", due_date: "2026-11-20" },
    { id: 2, person: "Сардор", amount: 45000, direction: "taken", description: "Скинулись за такси вечером", due_date: "2026-11-16" },
  ],
  subscriptions: [
    { id: 1, title: "Тариф Beeline + Интернет", amount: 85000, currency: "UZS", category: "связь", billing_day: 1 },
    { id: 2, title: "ChatGPT Plus / Claude", amount: 20, currency: "USD", category: "подписки", billing_day: 15 },
    { id: 3, title: "Yandex Plus", amount: 29900, currency: "UZS", category: "подписки", billing_day: 22 },
  ],
};

const demoToggleState = { fin_evening_on: true, fin_subs_on: true, bot_model_footer: true };

function demoApi(path, method, body) {
  const today = nowTk().iso;
  const q = new URLSearchParams(path.split("?")[1] || ""), kind = path.split("?")[0];
  const wait = (v) => new Promise((r) => setTimeout(() => r(v), 50));

  if (method === "POST") {
    if (kind === "settings" && body) {
      if (body.key) demoToggleState[body.key] = Boolean(body.value);
      if (body.pref_key) saveNotifPref(body.pref_key, body.pref_value);
      return wait({ ok: true });
    }
    if (kind === "money/debt/settle" && body) {
      demoMoneyState.debts = (demoMoneyState.debts || []).filter((x) => x.id !== body.id);
      return wait({ ok: true });
    }
    if (kind === "money/tx/void" && body) {
      const tx = demoMoneyState.recent.find((x) => x.id === body.id);
      if (tx) {
        const acc = demoMoneyState.accounts.find((a) => a.name === tx.account);
        if (acc) acc.balance += tx.kind === "income" ? -tx.amount : tx.kind === "expense" ? tx.amount : 0;
        demoMoneyState.recent = demoMoneyState.recent.filter((x) => x.id !== body.id);
      }
      return wait({ ok: true });
    }
    if (kind === "money/subscription/charge" && body) {
      const sub = (demoMoneyState.subscriptions || []).find((x) => x.id === body.id);
      if (sub) return demoApi("money/tx", "POST", { kind: "expense", amount: sub.amount, currency: sub.currency, category: sub.category, account: "карта", description: `Подписка: ${sub.title}` });
      return wait({ ok: true });
    }
    if (kind === "money/tx" && body) {
      const fxMap = { UZS: 1, USD: 12850, EUR: 13800, RUB: 132 };
      const rate = fxMap[body.currency] || 1;
      const amtUzs = Math.round((+body.amount || 0) * rate);
      const desc = body.currency && body.currency !== "UZS"
        ? `${body.description || body.category || "Операция"} [${body.amount} ${body.currency} × ${rate}]`
        : (body.description || body.category || "Операция");
      const acc = demoMoneyState.accounts.find((a) => a.name === body.account) || demoMoneyState.accounts[0];
      if (body.kind === "income") acc.balance += amtUzs;
      else if (body.kind === "transfer") {
        const other = demoMoneyState.accounts.find((a) => a.id !== acc.id) || demoMoneyState.accounts[1];
        acc.balance -= amtUzs;
        if (other) other.balance += amtUzs;
      } else acc.balance -= amtUzs;
      demoMoneyState.recent.unshift({
        id: Date.now() % 100000, kind: body.kind || "expense", amount: amtUzs,
        category: body.category || "другое", account: acc.name,
        to_account: body.kind === "transfer" ? (acc.name === "карта" ? "наличные" : "карта") : null,
        description: desc, created_at: `${today}T14:30:00+05:00`,
      });
    }
    return wait({ ok: true });
  }

  if (kind === "money/overview") {
    const totalBal = demoMoneyState.accounts.reduce((s, a) => s + a.balance, 0);
    const byCat = {};
    let totalExp = 0, totalInc = 0;
    demoMoneyState.recent.forEach((tx) => {
      if (tx.kind === "expense") {
        totalExp += tx.amount;
        byCat[tx.category] = byCat[tx.category] || [0, 0];
        byCat[tx.category][0] += tx.amount;
        byCat[tx.category][1] += 1;
      } else if (tx.kind === "income") totalInc += tx.amount;
    });
    const catList = Object.entries(byCat).map(([k, [amt, n]]) => [k, amt, n]).sort((a, b) => b[1] - a[1]);
    const perDay = Math.round(totalExp / 13);
    return wait({
      balances: { accounts: demoMoneyState.accounts, total: totalBal, net_worth: totalBal + 75000, receivable: 120000, payable: 45000 },
      summary: { period: q.get("period") || "month", title: "за период", expense: totalExp, income: totalInc, expense_by_category: catList, per_day: perDay, projected_month: perDay * 30, safe_daily: Math.max(25000, Math.round((2000000 - totalExp) / 17)) },
      recent: demoMoneyState.recent,
      debts: demoMoneyState.debts,
      subscriptions: demoMoneyState.subscriptions,
    });
  }
  if (kind === "settings") {
    return wait({
      prefs: getNotifPrefs(),
      toggles: FIN_TOGGLE_META.map(([key, label]) => ({ key, label, on: key in demoToggleState ? demoToggleState[key] : true })),
    });
  }
  return wait({});
}

if (typeof module !== "undefined") module.exports = { renderMoney, renderVaultGate, renderSettings, demoApi, S, errorView, esc, pathFor, heroFor };
