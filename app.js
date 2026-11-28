/* Finance — Telegram Mini App v3 (Decluttered 4-tab Fintech UI + Instant Cold Start) */
"use strict";

// ---------------------------------------------------------------- utilities
const tg = typeof window !== "undefined" ? window.Telegram && window.Telegram.WebApp : null;
const params = typeof location !== "undefined" ? new URLSearchParams(location.search) : new URLSearchParams();
const API = ((params.get("api") || (typeof window !== "undefined" && window.APP_CONFIG && window.APP_CONFIG.API_URL) || "") + "").replace(/\/$/, "");
const DEMO = params.has("demo") || !(tg && tg.initData);

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
const dm = (s) => `${String(s || "").slice(8, 10)}.${String(s || "").slice(5, 7)}`;
const money = (x) => (x == null ? "—" : Math.round(+x).toLocaleString("ru-RU").replace(/\u00a0/g, " "));

const MON = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
function nowTk() {
  const p = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tashkent", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date());
  const g = (t) => Number(p.find((x) => x.type === t).value);
  return { iso: `${g("year")}-${pad(g("month"))}-${pad(g("day"))}`, min: (g("hour") % 24) * 60 + g("minute") };
}
function dayLabel(isoStr, todayIso) {
  const d = String(isoStr || "").slice(0, 10);
  if (!d) return "Без даты";
  if (d === todayIso) return "Сегодня";
  const [y, m, day] = d.split("-").map(Number);
  return `${day} ${MON[(m || 1) - 1] || ""}`;
}

const ICON = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-6M22 20H2"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  swap: '<path d="M7 16V4m0 0L3 8m4-4 4 4M17 8v12m0 0 4-4m-4 4-4-4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  fingerprint: '<path d="M2 12C2 6.5 6.5 2 12 2a10 10 0 0 1 8 4"/><path d="M5 19.5C5.5 18 6 15 6 12c0-.7.12-1.37.34-2"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-6.5 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><path d="m1 1 22 22"/>',
  backspace: '<path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/><path d="m18 9-6 6M12 9l6 6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  clip: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
};
const ico = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[name] || ICON.home}</svg>`;

// ---------------------------------------------------------------- state & cache
const TABS = [
  { id: "home", label: "Обзор", icon: "home" },
  { id: "journal", label: "Журнал", icon: "list" },
  { id: "analytics", label: "Аналитика", icon: "chart" },
  { id: "settings", label: "Настройки", icon: "settings" },
];

const LS = "fin2:";
function readPref(key, fallback) {
  try {
    const v = localStorage.getItem(LS + key);
    return v == null ? fallback : v;
  } catch (e) { return fallback; }
}
function writePref(key, val) {
  try { localStorage.setItem(LS + key, String(val)); } catch (e) { /* ignore */ }
}
function isLockEnabled() {
  const mode = readPref("lock_mode", "");
  if (mode === "off") return false;
  if (mode === "on") return true;
  // Default: instant open unless user explicitly configured a custom PIN
  return Boolean(readPref("pinh", ""));
}

const S = {
  tab: "home",
  moneyPeriod: "month",
  analyticsTab: "opt", // opt | debts | osv
  txFilter: "all",     // all | expense | income | transfer
  txQuery: "",
  showStorno: false,
  editTxId: null,
  debtPayId: null,
  detailTxId: null,
  pickingFile: false,
  receiptModal: null,
  moneyUnlocked: !isLockEnabled(),
  pinBuffer: "",
  pinSetupMode: false,
  pinError: false,
  bioScanning: false,
  hideBalances: readPref("hide_bal", "0") === "1",
  txFormOpen: false,
  txKind: "expense",
};

const TTL_MS = 2 * 60e3;
const mem = new Map();
const inflight = new Map();
let activeCtrl = null;
let lastHideAt = 0;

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
  try {
    localStorage.setItem(LS + "pinh", await sha256Hex(pinSalt() + String(pin)));
    writePref("lock_mode", "on");
  } catch (e) { /* ignore */ }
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
  const keep = new Set(["fin2:pinh", "fin2:pinsalt", "fin2:theme", "fin2:lock_mode", "fin2:hide_bal"]);
  const write = () => localStorage.setItem(LS + path, JSON.stringify(e));
  try { write(); } catch (err) {
    try { Object.keys(localStorage).filter((k) => k.startsWith(LS) && !keep.has(k)).forEach((k) => localStorage.removeItem(k)); write(); } catch (err2) { /* ignore */ }
  }
}
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "сейчас" : m < 60 ? `${m}м` : m < 1440 ? `${Math.round(m / 60)}ч` : `${Math.round(m / 1440)}д`; };

let reqId = 0;

// ---------------------------------------------------------------- network (AbortController + dedup + boot prefetch)
async function request(method, path, body, force, signal) {
  if (DEMO) return demoApi(path, method, body);
  if (!API) throw { kind: "noapi" };

  if (method === "GET" && !force && typeof window !== "undefined" && window.__BOOT_FETCH__ && window.__BOOT_FETCH__.path === path) {
    const boot = window.__BOOT_FETCH__.promise;
    window.__BOOT_FETCH__ = null;
    const pre = await boot;
    if (pre) return pre;
  }

  const dedupKey = method === "GET" && !force ? path : null;
  if (dedupKey && inflight.has(dedupKey)) return inflight.get(dedupKey);

  const url = `${API}/api/${path}${force ? (path.includes("?") ? "&" : "?") + "r=1" : ""}`;
  const headers = { "X-Telegram-Init-Data": tg.initData };
  if (body) headers["Content-Type"] = "application/json";

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  if (signal) signal.addEventListener("abort", () => ctrl.abort(), { once: true });

  const p = (async () => {
    let res;
    try {
      res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: ctrl.signal });
    } catch (e) {
      if (e && e.name === "AbortError") throw { kind: "abort" };
      throw { kind: "network" };
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      throw { kind: res.status === 401 ? "unauthorized" : (j.error || "http"), message: j.message };
    }
    return res.json();
  })();

  if (dedupKey) {
    inflight.set(dedupKey, p);
    p.finally(() => inflight.delete(dedupKey));
  }
  return p;
}
const api = (path, force, signal) => request("GET", path, null, force, signal);
const post = (path, body) => request("POST", path, body);

function overviewPath() {
  return `money/overview?period=${S.moneyPeriod}${S.showStorno ? "&storno=1" : ""}`;
}
function pathFor(id) {
  return id === "settings" ? null : overviewPath();
}

const seg = (items, active, action) =>
  `<div class="seg">${items.map(([k, t, sub]) => `<button class="${k === active ? "on" : ""}" data-a="${action}" data-k="${k}">${esc(t)}${sub != null && sub !== "" ? `<small>${esc(sub)}</small>` : ""}</button>`).join("")}</div>`;
const empty = (emoji, title, text) =>
  `<div class="card empty-box"><div class="big">${emoji}</div><b>${esc(title)}</b>${text ? `<p class="muted small">${esc(text)}</p>` : ""}</div>`;

// ---------------------------------------------------------------- categories & formatting
const CAT_ICONS = {
  "продукты": "🛒", "еда": "🍽", "транспорт": "🚕", "связь": "📱", "покупки": "🛍", "развлечения": "🎮",
  "здоровье": "💊", "жильё": "🏠", "учёба": "📚", "подписки": "🔁", "подарки": "🎁", "другое": "📦",
  "стипендия": "🎓", "родители": "👪", "зарплата": "💼", "подработка": "🧑‍💻", "подарок": "🎁", "возврат": "↩️",
  "начальный остаток": "🏁", "сверка": "⚖️",
};
const CAT_COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#a78bfa", "#f43f5e", "#06b6d4", "#ec4899"];
const EXP_CATS = ["продукты", "еда", "транспорт", "покупки", "учёба", "связь", "подписки", "развлечения", "здоровье", "другое"];
const INC_CATS = ["стипендия", "родители", "подработка", "зарплата", "подарок", "возврат", "другое"];

const fmtMoney = (val) => (S.hideBalances ? "••••••" : money(val));

// ---------------------------------------------------------------- Vault PIN Gate
function renderVaultGate() {
  const title = S.pinSetupMode ? "Новый PIN-код" : "Доступ к финансам";
  const sub = S.pinSetupMode ? "Введите 4 цифры" : "Подтвердите вход";
  const dots = [0, 1, 2, 3].map((i) => `<span class="pin-dot ${i < S.pinBuffer.length ? "filled" : ""} ${S.pinError ? "err" : ""}"></span>`).join("");
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
  return `<div class="card vault-wrap">
    <button class="bio-orb ${S.bioScanning ? "scanning" : ""}" data-a="bioauth" aria-label="Биометрия">${ico("fingerprint")}</button>
    <b style="font-size:18px">${esc(title)}</b>
    <span class="muted small" style="margin-top:4px">${esc(sub)}</span>
    <div class="pin-dots ${S.pinError ? "shake" : ""}">${dots}</div>
    <div class="numpad">
      ${keys.map((k) => `<button class="num-key" data-a="pinkey" data-digit="${k}">${k}</button>`).join("")}
      <button class="num-key" data-a="bioauth" aria-label="Биометрия">${ico("fingerprint")}</button>
      <button class="num-key" data-a="pinkey" data-digit="0">0</button>
      <button class="num-key" data-a="pinback" aria-label="Стереть">${ico("backspace")}</button>
    </div>
    ${S.pinSetupMode ? `<button class="btn ghost sm" style="margin-top:16px" data-a="pincancel">Отмена</button>` : ""}
  </div>`;
}

// ---------------------------------------------------------------- Shared Transaction Row
function renderTxRow(tx) {
  const isInc = tx.kind === "income" || tx.kind === "opening" || tx.kind === "debt_taken";
  const isTr = tx.kind === "transfer" || tx.kind === "debt_repay";
  const isStorno = tx.kind === "storno";
  const isRev = Boolean(tx.is_reversed);
  const sign = isStorno ? "↩ " : (isInc ? "+" : isTr ? "⇄ " : "−");
  const icoChar = isStorno ? "↩️" : (isTr ? "🔁" : (CAT_ICONS[tx.category] || "💳"));
  const title = tx.description || tx.category || (isTr ? `${tx.account} → ${tx.to_account}` : "Операция");
  const subParts = [tx.category, tx.account ? (tx.to_account ? `${tx.account} → ${tx.to_account}` : tx.account) : ""].filter(Boolean);
  const receipts = tx.receipts || [];
  const rcBadge = receipts.length
    ? `<span class="rc-dot ${receipts.some((r) => r.status === "uploaded") ? "" : "pending"}">🧾${receipts.length > 1 ? ` ${receipts.length}` : ""}</span>`
    : "";

  return `<button class="tx-item ${isRev ? "rev" : ""}" data-a="txdetail" data-id="${tx.id}">
    <div class="tx-ico">${icoChar}</div>
    <div class="tx-info">
      <div class="tx-title">${esc(title)}</div>
      <div class="tx-sub"><span>${esc(subParts.join(" · "))}</span>${rcBadge}</div>
    </div>
    <div class="tx-amt ${isStorno ? "storno" : (isInc ? "inc" : "exp")}">${sign}${fmtMoney(tx.amount)}</div>
  </button>`;
}

function renderGroupedTxList(list) {
  const today = nowTk().iso;
  let lastDay = "", out = "";
  for (const tx of list) {
    const d = String(tx.created_at || "").slice(0, 10);
    if (d !== lastDay) {
      out += `<div class="tx-date-hd">${esc(dayLabel(d, today))}</div>`;
      lastDay = d;
    }
    out += renderTxRow(tx);
  }
  return `<div class="card flush">${out}</div>`;
}

// ---------------------------------------------------------------- Tab 1: Обзор (Decluttered Home)
function renderHome(d) {
  if (!d || !d.balances) return empty("💸", "Загружаем счета", "");
  const accounts = d.balances.accounts || [];
  const summary = d.summary || {};
  const recent = d.recent || [];
  const recBal = +(d.balances.receivable || 0);
  const payBal = +(d.balances.payable || 0);
  const netWorth = d.balances.net_worth != null ? d.balances.net_worth : d.balances.total;

  const inc = +(summary.income || 0);
  const exp = +(summary.expense || 0);
  const totFlow = Math.max(1, inc + exp);
  const incPct = inc > 0 ? Math.max(6, Math.round((inc / totFlow) * 100)) : 0;
  const expPct = exp > 0 ? Math.max(6, 100 - incPct) : 0;

  let html = `<section class="hero-balance">
    <div class="hero-label">
      <span>Чистый капитал</span>
      <button class="icon-btn" style="width:30px;height:30px" data-a="hidebal" aria-label="Скрыть суммы">${ico(S.hideBalances ? "eyeOff" : "eye")}</button>
    </div>
    <div class="hero-amount">${fmtMoney(netWorth)}<span class="cur">сум</span></div>
    <div class="hero-sub">
      <span>На счетах: <b>${fmtMoney(d.balances.total)}</b></span>
      ${recBal > 0 ? `<span class="delta-tag pos">+${fmtMoney(recBal)} должны</span>` : ""}
      ${payBal > 0 ? `<span class="delta-tag neg">−${fmtMoney(payBal)} долг</span>` : ""}
    </div>
  </section>`;

  if (accounts.length) {
    html += `<div class="acc-strip">${accounts.map((a) => `<div class="acc-pill">
      <div class="acc-pill-top"><span>${esc(a.icon || "💳")} ${esc(a.name)}</span></div>
      <div class="acc-pill-val">${fmtMoney(a.balance)} <span class="tiny muted">сум</span></div>
    </div>`).join("")}</div>`;
  }

  html += `<div class="quick-actions">
    <button class="qa-btn primary" data-a="openform" data-kind="expense">${ico("minus")}Расход</button>
    <button class="qa-btn" data-a="openform" data-kind="income">${ico("plus")}Доход</button>
    <button class="qa-btn" data-a="openform" data-kind="transfer">${ico("swap")}Перевод</button>
  </div>`;

  html += seg([["today", "Сегодня"], ["week", "7 дней"], ["month", "Месяц"], ["year", "Год"]], S.moneyPeriod, "mperiod");

  html += `<div class="card">
    <div class="cf-grid">
      <div>
        <div class="cf-col-lbl">Расходы</div>
        <div class="cf-col-val exp">−${fmtMoney(exp)}</div>
      </div>
      <div style="text-align:right">
        <div class="cf-col-lbl">Доходы</div>
        <div class="cf-col-val inc">+${fmtMoney(inc)}</div>
      </div>
    </div>
    <div class="ratio-bar">
      ${expPct > 0 ? `<i style="width:${expPct}%;background:var(--bad)"></i>` : ""}
      ${incPct > 0 ? `<i style="width:${incPct}%;background:var(--ok)"></i>` : ""}
    </div>
    <div class="cf-foot">
      <span>${summary.safe_daily ? "Лимит/день:" : "Темп/день:"} <b>${fmtMoney(summary.safe_daily || summary.per_day || 0)}</b></span>
      ${summary.projected_month && S.moneyPeriod === "month" ? `<span>Прогноз: <b>~${fmtMoney(summary.projected_month)}</b></span>` : ""}
    </div>
  </div>`;

  html += `<div class="section-hd">
    <h2>Последние операции</h2>
    ${recent.length > 5 ? `<button class="link-btn" data-a="tab" data-tab="journal">Все (${recent.length}) →</button>` : ""}
  </div>`;

  if (!recent.length) {
    html += empty("🧾", "Операций пока нет", "Нажмите «Расход» или «Доход», чтобы записать первую операцию.");
  } else {
    html += renderGroupedTxList(recent.slice(0, 5));
  }

  return html;
}

// ---------------------------------------------------------------- Tab 2: Журнал (Searchable Ledger)
function renderJournal(d) {
  const recent = (d && d.recent) || [];
  const q = S.txQuery.trim().toLowerCase();
  const filtered = recent.filter((tx) => {
    if (S.txFilter === "expense" && tx.kind !== "expense") return false;
    if (S.txFilter === "income" && tx.kind !== "income" && tx.kind !== "opening") return false;
    if (S.txFilter === "transfer" && tx.kind !== "transfer" && tx.kind !== "debt_repay") return false;
    if (q) {
      const hay = `${tx.description || ""} ${tx.category || ""} ${tx.account || ""} ${tx.merchant || ""} #${tx.id}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  let html = seg([["today", "Сегодня"], ["week", "7 дней"], ["month", "Месяц"], ["year", "Год"]], S.moneyPeriod, "mperiod");

  html += `<div class="search-box">
    ${ico("search")}
    <input id="txSearch" type="search" value="${esc(S.txQuery)}" placeholder="Поиск по описанию, категории, счёту…" autocomplete="off">
  </div>`;

  html += `<div class="pill-scroll">
    ${[
      ["all", "Все"],
      ["expense", "Расходы"],
      ["income", "Доходы"],
      ["transfer", "Переводы"],
    ].map(([k, lbl]) => `<button class="fpill ${S.txFilter === k ? "on" : ""}" data-a="txfilter" data-k="${k}">${lbl}</button>`).join("")}
    <button class="fpill ${S.showStorno ? "on" : ""}" data-a="togglestorno">${S.showStorno ? "Сторно: вкл" : "Сторно"}</button>
  </div>`;

  if (!filtered.length) {
    html += empty("🔎", "Ничего не найдено", q ? "Попробуйте изменить запрос или фильтр." : "За выбранный период операций нет.");
  } else {
    html += renderGroupedTxList(filtered);
  }
  return html;
}

// ---------------------------------------------------------------- Tab 3: Аналитика (Аудит + Долги/Подписки + ОСВ)
function renderAnalytics(d) {
  const summary = (d && d.summary) || {};
  const audit = (d && d.audit) || null;
  const osv = (d && d.osv) || null;
  const debts = (d && d.debts) || [];
  const subs = (d && d.subscriptions) || [];
  const accounts = (d && d.balances && d.balances.accounts) || [];
  const obCount = debts.length + subs.length;

  let html = seg([
    ["opt", "Аудит"],
    ["debts", "Долги и подписки", obCount ? String(obCount) : ""],
    ["osv", "ОСВ"],
  ], S.analyticsTab, "atab");

  if (S.analyticsTab === "opt") {
    html += seg([["today", "Сегодня"], ["week", "7 дней"], ["month", "Месяц"], ["year", "Год"]], S.moneyPeriod, "mperiod");
    html += renderOptimizationTab(audit, summary);
  } else if (S.analyticsTab === "debts") {
    html += renderDebtsAndSubs(debts, subs, accounts);
  } else {
    html += seg([["today", "Сегодня"], ["week", "7 дней"], ["month", "Месяц"], ["year", "Год"]], S.moneyPeriod, "mperiod");
    html += renderOsvTab(osv);
  }
  return html;
}

function renderOptimizationTab(audit, summary) {
  const cats = summary.expense_by_category || [];
  const totalExp = Math.max(1, +(summary.expense || 0));
  if (!cats.length && (!audit || !audit.total_expense)) {
    return empty("🔍", "За этот период трат нет", "Добавьте расход на вкладке «Обзор».");
  }
  let out = "";
  if (audit && audit.groups) {
    const gE = audit.groups.essential || { total: 0, share_pct: 0 };
    const gD = audit.groups.discretionary || { total: 0, share_pct: 0 };
    const gL = audit.groups.leakage || { total: 0, share_pct: 0 };
    out += `<div class="card">
      <div class="between">
        <b>Структура расходов</b>
        ${audit.savings_rate_pct != null ? `<span class="pill ${audit.savings_rate_pct >= 15 ? "tone-ok" : "tone-warn"}">Сбережения ${audit.savings_rate_pct > 0 ? "+" : ""}${audit.savings_rate_pct}%</span>` : ""}
      </div>
      <div class="stack-bar" style="margin-top:12px">
        ${gE.share_pct > 0 ? `<i style="width:${gE.share_pct}%;background:#3b82f6"></i>` : ""}
        ${gD.share_pct > 0 ? `<i style="width:${gD.share_pct}%;background:#f59e0b"></i>` : ""}
        ${gL.share_pct > 0 ? `<i style="width:${gL.share_pct}%;background:#f43f5e"></i>` : ""}
      </div>
      <div class="opt-grid">
        <div class="opt-cell"><div class="tiny muted"><span class="dot" style="background:#3b82f6"></span>База</div><b>${fmtMoney(gE.total)}</b><div class="tiny muted">${Math.round(gE.share_pct)}%</div></div>
        <div class="opt-cell"><div class="tiny muted"><span class="dot" style="background:#f59e0b"></span>Гибкие</div><b>${fmtMoney(gD.total)}</b><div class="tiny muted">${Math.round(gD.share_pct)}%</div></div>
        <div class="opt-cell"><div class="tiny muted"><span class="dot" style="background:#f43f5e"></span>Утечки</div><b>${fmtMoney(gL.total)}</b><div class="tiny muted">${Math.round(gL.share_pct)}%</div></div>
      </div>
      ${audit.small_tickets && audit.small_tickets.count > 0 ? `<div class="leak-note">
        <span>☕ Мелкие чеки до ${fmtMoney(audit.small_tickets.threshold_uzs)}</span>
        <b>${fmtMoney(audit.small_tickets.total)} (${audit.small_tickets.count})</b>
      </div>` : ""}
    </div>`;

    if (audit.anomalies && audit.anomalies.length) {
      out += `<div class="card">
        <b style="display:block;margin-bottom:8px">⚠️ Рост к среднему за 3 мес.</b>
        ${audit.anomalies.map((an) => `<div class="between small" style="padding:7px 0;border-top:1px solid var(--line)">
          <span>${CAT_ICONS[an.category] || "📦"} <b>${esc(an.category)}</b></span>
          <span>${fmtMoney(an.spent)} <span class="pill tone-bad">+${Math.round(an.growth_pct)}%</span></span>
        </div>`).join("")}
      </div>`;
    }

    if (audit.top_merchants && audit.top_merchants.length) {
      out += `<div class="card">
        <b style="display:block;margin-bottom:8px">Топ мест по расходам</b>
        ${audit.top_merchants.slice(0, 6).map((m) => `<div class="between small" style="padding:7px 0;border-top:1px solid var(--line)">
          <div><b>${esc(m.label)}</b><div class="tiny muted">${m.count} чек(ов) · ср. ${fmtMoney(m.avg_check)}</div></div>
          <b>${fmtMoney(m.total)}</b>
        </div>`).join("")}
      </div>`;
    }
  }

  if (cats.length) {
    out += `<div class="card">
      <b>Категории расходов</b>
      ${cats.map((c, i) => {
        const catName = c[0], amt = c[1], cnt = c[2], pct = Math.round((amt / totalExp) * 100);
        return `<div class="cat-row">
          <div class="between small">
            <span>${CAT_ICONS[catName] || "📦"} <b>${esc(catName)}</b> <span class="muted">· ${cnt}</span></span>
            <span><b>${fmtMoney(amt)}</b> <span class="muted">${pct}%</span></span>
          </div>
          <div class="cat-bar"><i style="width:${pct}%;background:${CAT_COLORS[i % CAT_COLORS.length]}"></i></div>
        </div>`;
      }).join("")}
    </div>`;
  }
  return out;
}

function renderDebtsAndSubs(debts, subs, accounts) {
  const accList = accounts.length ? accounts : [{ name: "карта", icon: "💳" }, { name: "наличные", icon: "💵" }];
  let out = `<div class="section-hd"><h2>Долги (${debts.length})</h2></div>`;
  if (!debts.length) {
    out += empty("🤝", "Активных долгов нет", "В чате можно написать: «одолжил Алишеру 100к с карты».");
  } else {
    out += debts.map((db) => {
      const isGiven = db.direction === "given";
      const isOpen = S.debtPayId === db.id;
      return `<div class="card">
        <div class="between">
          <div>
            <span class="pill ${isGiven ? "tone-ok" : "tone-bad"}">${isGiven ? "Мне должны" : "Я должен"}</span>
            <div style="font-weight:650;margin-top:6px">${esc(db.person)}</div>
            ${db.description ? `<div class="muted small">${esc(db.description)}</div>` : ""}
          </div>
          <div style="text-align:right">
            <b style="font-size:16px">${fmtMoney(db.amount)}</b>
            ${db.due_date ? `<div class="muted tiny">до ${esc(db.due_date)}</div>` : ""}
            <div style="margin-top:6px"><button class="btn tonal sm" data-a="debttoggle" data-id="${db.id}">${isOpen ? "Скрыть" : "Возврат"}</button></div>
          </div>
        </div>
        ${isOpen ? `<div class="inline-drawer">
          <div class="form-row">
            <input class="inp" id="debtAmt_${db.id}" type="number" inputmode="decimal" value="${Math.round(+db.amount)}" placeholder="Сумма">
            <select class="sel" id="debtAcc_${db.id}">${accList.map((a) => `<option value="${esc(a.name)}">${esc(a.icon || "💳")} ${esc(a.name)}</option>`).join("")}</select>
          </div>
          <button class="btn sm block" data-a="debtclose" data-id="${db.id}" data-person="${esc(db.person)}">Провести возврат</button>
        </div>` : ""}
      </div>`;
    }).join("");
  }

  out += `<div class="section-hd" style="margin-top:4px"><h2>Подписки (${subs.length})</h2></div>`;
  if (!subs.length) {
    out += empty("🔁", "Подписок пока нет", "Регулярные списания появятся здесь.");
  } else {
    out += subs.map((s) => `<div class="card">
      <div class="between">
        <div>
          <b>${esc(s.title)}</b>
          <div class="muted small">${s.billing_day}-е число · ${esc(s.category)}</div>
        </div>
        <div style="text-align:right">
          <b>${fmtMoney(s.amount)} ${esc(s.currency)}</b>
          <div style="margin-top:6px"><button class="btn tonal sm" data-a="subpay" data-id="${s.id}" data-title="${esc(s.title)}">Списать</button></div>
        </div>
      </div>
    </div>`).join("");
  }
  return out;
}

function renderOsvTab(osv) {
  if (!osv || !osv.rows || !osv.rows.length) {
    return empty("📑", "Оборотов за период нет", "После первых проводок здесь появится ОСВ.");
  }
  const rows = osv.rows.filter((r) => r.debit_turn || r.credit_turn || r.closing_bal);
  return `<div class="card">
    <div class="between" style="margin-bottom:10px">
      <b>Оборотно-сальдовая (ОСВ)</b>
      <span class="pill ${osv.balanced ? "tone-ok" : "tone-bad"}">${osv.balanced ? "Дт = Кт" : "Расхождение"}</span>
    </div>
    <div class="osv-head"><span>Счёт</span><span>Дт / Кт</span><span style="text-align:right">Сальдо</span></div>
    ${rows.map((r) => `<div class="osv-row">
      <div><span class="osv-code">${esc(r.code)}</span><b>${esc(r.name)}</b></div>
      <div class="tiny"><span style="color:var(--ok)">Дт ${fmtMoney(r.debit_turn)}</span><br><span style="color:var(--bad)">Кт ${fmtMoney(r.credit_turn)}</span></div>
      <div class="osv-bal"><b>${fmtMoney(r.closing_bal)}</b></div>
    </div>`).join("")}
    <div class="osv-total between small">
      <span class="muted">Итого обороты</span>
      <b>Дт ${fmtMoney(osv.total_debit)} = Кт ${fmtMoney(osv.total_credit)}</b>
    </div>
  </div>`;
}

// ---------------------------------------------------------------- Tab 4: Настройки
function renderFinanceSettings(d) {
  const isLight = typeof document !== "undefined" && document.documentElement.dataset.theme === "light";
  const lockOn = isLockEnabled();
  const rqueue = (d && d.receipt_queue) || { pending: 0, uploaded: 0, failed: 0 };

  return `<div class="section-hd"><h2>Вход и приватность</h2></div>
    <div class="card flush">
      <button class="menu-row" data-a="togglelock">
        <span class="grow"><b>Защита PIN / Биометрией</b><span class="menu-sub">${lockOn ? "Запрос входа после 5 мин в фоне" : "Отключена — приложение открывается мгновенно"}</span></span>
        <span class="switch ${lockOn ? "on" : ""}"></span>
      </button>
      <button class="menu-row" data-a="hidebal">
        <span class="grow"><b>Скрывать суммы</b><span class="menu-sub">Маскирует балансы и операции точками</span></span>
        <span class="switch ${S.hideBalances ? "on" : ""}"></span>
      </button>
      <button class="menu-row" data-a="pinsetup">
        <span class="grow"><b>Задать или сменить PIN</b><span class="menu-sub">4-значный код для входа</span></span>
        <span class="muted small">Изменить</span>
      </button>
      ${lockOn ? `<button class="menu-row" data-a="lockmoney">
        <span class="grow"><b>Заблокировать сейчас</b><span class="menu-sub">Потребует PIN или биометрию</span></span>
        <span class="muted">${ico("lock")}</span>
      </button>` : ""}
    </div>

    <div class="section-hd"><h2>Оформление и синхронизация</h2></div>
    <div class="card flush">
      <button class="menu-row" data-a="theme">
        <span class="grow"><b>Светлая тема</b><span class="menu-sub">Переключение палитры интерфейса</span></span>
        <span class="switch ${isLight ? "on" : ""}"></span>
      </button>
      <div class="menu-row" style="cursor:default">
        <span class="grow"><b>Чеки на Google Диске</b><span class="menu-sub">${rqueue.pending > 0 ? `В очереди: ${rqueue.pending}` : `Загружено: ${rqueue.uploaded || 0}`}</span></span>
        <span class="pill ${rqueue.pending > 0 ? "tone-warn" : "tone-ok"}">${rqueue.pending > 0 ? "Синхронизация" : "Готово"}</span>
      </div>
    </div>`;
}

// ---------------------------------------------------------------- Bottom Sheets
function renderTxSheet(accounts) {
  const cats = S.txKind === "income" ? INC_CATS : EXP_CATS;
  const accList = (accounts && accounts.length) ? accounts : [
    { name: "карта", icon: "💳" }, { name: "наличные", icon: "💵" }, { name: "копилка", icon: "🏦" },
  ];
  return `<div class="sheet-backdrop" data-a="closeform">
    <div class="sheet" onclick="event.stopPropagation()">
      <div class="sheet-handle"></div>
      <div class="between">
        <b style="font-size:17px">Новая операция</b>
        <button class="btn ghost sm" data-a="closeform">Закрыть</button>
      </div>
      ${seg([["expense", "Расход"], ["income", "Доход"], ["transfer", "Перевод"]], S.txKind, "txkind")}
      <div class="form-row amt">
        <input class="inp inp-big" id="txAmount" type="number" inputmode="decimal" placeholder="0" min="1" autofocus>
        <select class="sel" id="txCurrency" style="height:54px" aria-label="Валюта">
          <option value="UZS">UZS</option>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
          <option value="RUB">RUB</option>
        </select>
      </div>
      <div class="form-row">
        ${S.txKind === "transfer"
          ? `<select class="sel" id="txToAccount" aria-label="Куда">${accList.map((a, i) => `<option value="${esc(a.name)}" ${i === 1 ? "selected" : ""}>→ ${esc(a.icon || "💵")} ${esc(a.name)}</option>`).join("")}</select>`
          : `<select class="sel" id="txCategory" aria-label="Категория">${cats.map((c) => `<option value="${esc(c)}">${CAT_ICONS[c] || "📦"} ${esc(c)}</option>`).join("")}</select>`}
        <select class="sel" id="txAccount" aria-label="Счёт">${accList.map((a) => `<option value="${esc(a.name)}">${esc(a.icon || "💳")} ${esc(a.name)}</option>`).join("")}</select>
      </div>
      <input class="inp" id="txDesc" type="text" placeholder="${S.txKind === "transfer" ? "Комментарий к переводу" : "Магазин или заметка (необязательно)"}">
      <label class="file-pick">
        <span id="txFileLabel">📎 Прикрепить чек (фото / PDF)</span>
        <input type="file" id="txReceiptFile" accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.txt" data-a="armpicker">
      </label>
      <button class="btn block" data-a="txsubmit">${ico("check")}Сохранить</button>
    </div>
  </div>`;
}

function renderTxDetailSheet(tx, accounts) {
  const isInc = tx.kind === "income" || tx.kind === "opening" || tx.kind === "debt_taken";
  const isTr = tx.kind === "transfer" || tx.kind === "debt_repay";
  const isStorno = tx.kind === "storno";
  const isRev = Boolean(tx.is_reversed);
  const sign = isStorno ? "↩ " : (isInc ? "+" : isTr ? "⇄ " : "−");
  const receipts = tx.receipts || [];
  const title = tx.description || tx.category || (isTr ? `${tx.account} → ${tx.to_account}` : "Операция");
  const canEdit = !isRev && !isStorno && (tx.kind === "expense" || tx.kind === "income") && tx.entry_type !== "split";
  const isEditing = S.editTxId === tx.id;
  const cats = tx.kind === "income" ? INC_CATS : EXP_CATS;
  const accList = (accounts && accounts.length) ? accounts : [{ name: "карта", icon: "💳" }, { name: "наличные", icon: "💵" }];

  return `<div class="sheet-backdrop" data-a="closedetail">
    <div class="sheet" onclick="event.stopPropagation()">
      <div class="sheet-handle"></div>
      <div class="between">
        <span class="pill">#${tx.id} · ${dm(tx.created_at)}</span>
        <button class="btn ghost sm" data-a="closedetail">Закрыть</button>
      </div>
      <div>
        <div style="font-size:17px;font-weight:700">${esc(title)}</div>
        <div class="tx-amt ${isStorno ? "storno" : (isInc ? "inc" : "exp")}" style="font-size:26px;margin-top:4px">${sign}${fmtMoney(tx.amount)} <span class="small muted">сум</span></div>
      </div>
      ${tx.posting ? `<div class="posting-pill">${esc(tx.posting)}</div>` : ""}
      <div class="kv-list">
        ${tx.category ? `<div class="kv-item"><span class="muted">Категория</span><b>${esc(tx.category)}</b></div>` : ""}
        ${tx.account ? `<div class="kv-item"><span class="muted">Счёт</span><b>${esc(tx.account)}${tx.to_account ? ` → ${esc(tx.to_account)}` : ""}</b></div>` : ""}
        ${tx.merchant ? `<div class="kv-item"><span class="muted">Контрагент</span><b>${esc(tx.merchant)}</b></div>` : ""}
        ${isRev ? `<div class="kv-item"><span class="muted">Статус</span><b style="color:var(--warn)">Сторнировано #${tx.reversed_by_id}</b></div>` : ""}
      </div>
      ${receipts.length ? `<div style="display:flex;flex-direction:column;gap:6px">
        <span class="tiny muted">Чеки (${receipts.length})</span>
        ${receipts.map((r) => `<div class="rc-row">
          <div class="grow" style="min-width:0">
            <div class="small" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">🧾 ${esc(r.filename)}</div>
            <div class="tiny muted">${r.status === "uploaded" ? "☁️ На Google Диске" : (r.status === "failed" ? "⚠️ Ошибка" : "⏳ В очереди")}</div>
          </div>
          <button class="btn tonal sm" data-a="sendreceipt" data-id="${r.id}">В чат</button>
          <button class="btn tonal sm" data-a="openreceipt" data-id="${r.id}" data-url="${esc(r.gdrive_url || "")}">👁</button>
        </div>`).join("")}
      </div>` : ""}
      ${isEditing ? `<div class="inline-drawer">
        <div class="tiny muted">Создаст сторно #${tx.id} и новую проводку:</div>
        <div class="form-row">
          <select class="sel" id="editCat_${tx.id}">${cats.map((c) => `<option value="${esc(c)}" ${c === tx.category ? "selected" : ""}>${CAT_ICONS[c] || "📦"} ${esc(c)}</option>`).join("")}</select>
          <select class="sel" id="editAcc_${tx.id}">${accList.map((a) => `<option value="${esc(a.name)}" ${a.name === tx.account ? "selected" : ""}>${esc(a.icon || "💳")} ${esc(a.name)}</option>`).join("")}</select>
        </div>
        <div class="row">
          <button class="btn sm grow" data-a="txcorrect" data-id="${tx.id}">Сохранить</button>
          <button class="btn tonal sm" data-a="txedit" data-id="${tx.id}">Отмена</button>
        </div>
      </div>` : ""}
      ${!isStorno ? `<div class="row" style="flex-wrap:wrap">
        <button class="btn tonal sm grow" data-a="attachreceipt" data-id="${tx.id}">${ico("clip")}Чек</button>
        ${canEdit ? `<button class="btn tonal sm" data-a="txedit" data-id="${tx.id}">Исправить</button>` : ""}
        ${!isRev ? `<button class="btn danger sm" data-a="txvoid" data-id="${tx.id}">Сторно</button>` : ""}
      </div>` : ""}
    </div>
  </div>`;
}

function renderReceiptSheet(m) {
  const isPdf = (m.mime_type || "").includes("pdf");
  return `<div class="sheet-backdrop" data-a="closereceipt">
    <div class="sheet" onclick="event.stopPropagation()">
      <div class="sheet-handle"></div>
      <div class="between">
        <b class="small">${esc(m.filename || "Чек")}</b>
        <button class="btn ghost sm" data-a="closereceipt">Закрыть</button>
      </div>
      ${m.data_url && !isPdf
        ? `<img class="receipt-img" src="${m.data_url}" alt="Чек">`
        : `<div class="muted small" style="padding:20px 0;text-align:center">${isPdf ? "PDF-чек в очереди на Google Диск." : "Превью недоступно."}</div>`}
    </div>
  </div>`;
}

function renderMoney(d) {
  if (!S.moneyUnlocked || S.pinSetupMode) return renderVaultGate();
  let body = "";
  if (S.tab === "settings") body = renderFinanceSettings(d);
  else if (S.tab === "journal") body = renderJournal(d);
  else if (S.tab === "analytics") body = renderAnalytics(d);
  else body = renderHome(d);

  const accounts = (d && d.balances && d.balances.accounts) || [];
  const recent = (d && d.recent) || [];
  if (S.txFormOpen) body += renderTxSheet(accounts);
  if (S.detailTxId) {
    const det = recent.find((t) => t.id === S.detailTxId);
    if (det) body += renderTxDetailSheet(det, accounts);
  }
  if (S.receiptModal) body += renderReceiptSheet(S.receiptModal);
  return body;
}

// ---------------------------------------------------------------- receipt compression & file picker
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
  canvas.getContext("2d").drawImage(bmp, 0, 0, w, h);
  const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
  return { filename: (file.name || "receipt.jpg").replace(/\.[^.]+$/, "") + ".jpg", mime_type: "image/jpeg", data_base64: dataUrl };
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
      window.__finToast && window.__finToast("Сохраняю чек…");
      try {
        const packed = await compressReceiptFile(file);
        await post("money/receipt", { entry_id: eid, ...packed });
        window.__finToast && window.__finToast("Чек поставлен в очередь ☁️");
        window.__finReload && window.__finReload();
      } catch (err) {
        window.__finToast && window.__finToast((err && err.message) || "Не удалось загрузить чек");
      }
    });
  }
  inp.click();
}

function heroFor(id, d) {
  if (!S.moneyUnlocked) return ["Финансы", "Подтвердите вход"];
  if (id === "settings") return ["Настройки", "Безопасность и интерфейс"];
  if (id === "journal") return ["Журнал", d && d.recent ? `${d.recent.length} операций` : ""];
  if (id === "analytics") return ["Аналитика", d && d.summary ? d.summary.title || "за период" : ""];
  return ["Финансы", d && d.summary ? d.summary.title || "Обзор" : ""];
}

function errorView(e) {
  const kinds = {
    unauthorized: ["🔒", "Нет доступа", "Откройте приложение кнопкой из финансового бота."],
    network: ["📡", "Нет связи с ботом", "Проверьте интернет и повторите попытку."],
    noapi: ["🧭", "Не указан адрес бота", "Откройте приложение кнопкой из бота или задайте API_URL."],
  };
  const [emoji, title, text] = kinds[e && e.kind] || ["⚠️", "Ошибка загрузки", (e && e.message) || "Попробуйте ещё раз."];
  return `<div class="card err-box"><div class="big">${emoji}</div><b>${esc(title)}</b><p class="muted small">${esc(text)}</p><button class="btn sm" style="margin-top:8px" data-a="retry">Повторить</button></div>`;
}

// ---------------------------------------------------------------- DOM runtime
if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id);
  const view = $("view"), loadbar = $("loadbar"), refreshBtn = $("refresh"), themeBtn = $("themeBtn");
  const SKELETON = '<div class="skel" style="height:112px"></div><div class="skel" style="height:82px"></div><div class="skel" style="height:150px"></div>';
  let toastTimer = 0, lastHtml = "", pressing = false, deferred = null;

  $("refreshIco").innerHTML = ico("refresh");

  function renderTabsBar() {
    $("tabsIn").innerHTML = TABS.map((t) =>
      `<button class="tab ${S.tab === t.id ? "on" : ""}" data-a="tab" data-tab="${t.id}">${ico(t.icon)}<span>${t.label}</span></button>`
    ).join("");
  }
  renderTabsBar();

  function toast(text) {
    const el = $("toast"); el.textContent = text; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }
  window.__finToast = toast;
  const haptic = (kind) => {
    try {
      if (!tg || !tg.HapticFeedback) return;
      if (kind) tg.HapticFeedback.notificationOccurred(kind);
      else tg.HapticFeedback.selectionChanged();
    } catch (e) { /* ignore */ }
  };

  function syncThemeIcon() {
    if (!themeBtn) return;
    themeBtn.innerHTML = ico(document.documentElement.dataset.theme === "light" ? "moon" : "sun");
  }
  function applyTheme(light) {
    document.documentElement.dataset.theme = light ? "light" : "dark";
    syncThemeIcon();
    const bgHex = light ? "#f5f6f8" : "#090a0d";
    const barHex = light ? "#ffffff" : "#0e1015";
    try {
      tg && tg.setHeaderColor && tg.setHeaderColor(bgHex);
      tg && tg.setBackgroundColor && tg.setBackgroundColor(bgHex);
      tg && tg.setBottomBarColor && tg.setBottomBarColor(barHex);
    } catch (e) { /* ignore */ }
  }
  function setThemeFromEnv() {
    const saved = readPref("theme", "");
    const light = saved ? saved === "light" : (tg ? tg.colorScheme === "light" : matchMedia("(prefers-color-scheme: light)").matches);
    applyTheme(light);
  }

  function syncBackButton() {
    const hasModal = S.txFormOpen || Boolean(S.detailTxId) || Boolean(S.receiptModal) || S.pinSetupMode;
    try { if (tg && tg.BackButton) hasModal ? tg.BackButton.show() : tg.BackButton.hide(); } catch (e) { /* ignore */ }
  }
  function closeTopModal() {
    if (S.receiptModal) { S.receiptModal = null; repaint(null); return; }
    if (S.detailTxId) { S.detailTxId = null; S.editTxId = null; repaint(null); return; }
    if (S.txFormOpen) { S.txFormOpen = false; repaint(null); return; }
    if (S.pinSetupMode) { S.pinSetupMode = false; S.pinBuffer = ""; repaint("fade"); return; }
  }

  const setBusy = (on) => { loadbar.classList.toggle("on", on); refreshBtn.classList.toggle("spin", on); };
  const stampText = (t) => (DEMO ? "демо" : t ? ago(t) : "");

  function chrome(id, data, stamp) {
    const [title, sub] = heroFor(id, data);
    $("title").textContent = title;
    $("subtitle").textContent = sub || "";
    $("stamp").textContent = stampText(stamp);
    renderTabsBar();
    $("tabs").hidden = !S.moneyUnlocked || S.pinSetupMode;
    refreshBtn.hidden = id === "settings" || !S.moneyUnlocked;
    syncBackButton();
  }

  function show(html, anim) {
    if (html === lastHtml && !anim) return;
    const focusId = document.activeElement && document.activeElement.id;
    const selStart = document.activeElement && document.activeElement.selectionStart;
    view.innerHTML = html;
    lastHtml = html;
    view.className = "";
    if (anim) { view.classList.add(`enter-${anim}`); setTimeout(() => view.classList.remove(`enter-${anim}`), 200); }
    if (focusId === "txSearch") {
      const inp = $("txSearch");
      if (inp) { inp.focus(); try { inp.setSelectionRange(selStart, selStart); } catch (e) {} }
    }
  }

  function paint(id, data, stamp, opts = {}) {
    if (opts.token != null && opts.token !== reqId) return;
    if (opts.bg && pressing) { deferred = () => paint(id, data, stamp, opts); return; }
    chrome(id, data, stamp);
    if (!S.moneyUnlocked || S.pinSetupMode) { show(renderVaultGate(), opts.anim); return; }
    if (id === "settings") { show(renderFinanceSettings(data), opts.anim); return; }
    if (!data) { show(SKELETON, opts.anim); return; }
    show(renderMoney(data), opts.anim);
  }

  async function load(opts = {}) {
    const { force = false, anim = "fade" } = opts;
    const my = ++reqId, id = S.tab, path = overviewPath();

    // Even when locked, prefetch in background so unlocking is 0ms
    const e = cget(path);
    paint(id, e && e.data, e && e.t, { anim });
    if (e && !force && Date.now() - e.t < TTL_MS) { setBusy(false); return; }

    if (activeCtrl) activeCtrl.abort();
    activeCtrl = new AbortController();
    setBusy(true);
    try {
      const data = await api(path, force, activeCtrl.signal);
      cset(path, data);
      paint(id, data, Date.now(), { bg: true, token: my });
    } catch (err) {
      if (my !== reqId || (err && err.kind === "abort")) return;
      if (e) toast("Нет связи — показаны кэшированные данные");
      else if (S.moneyUnlocked && id !== "settings") show(errorView(err));
    } finally {
      if (my === reqId) setBusy(false);
    }
  }
  window.__finReload = () => load({ force: true, anim: "fade" });

  const repaint = (anim) => {
    const e = cget(overviewPath());
    paint(S.tab, e && e.data, e && e.t, { anim });
  };

  function initBiometrics() {
    try {
      if (tg && tg.BiometricManager && !tg.BiometricManager.isInited) {
        tg.BiometricManager.init(() => { if (!S.moneyUnlocked) repaint(null); });
      }
    } catch (e) { /* ignore */ }
  }

  function triggerBiometricAuth() {
    const bm = tg && tg.BiometricManager;
    if (bm && bm.isInited && bm.isBiometricAvailable) {
      const run = () => {
        S.bioScanning = true; repaint(null);
        bm.authenticate({ reason: "Подтвердите вход в Финансы" }, (ok) => {
          S.bioScanning = false;
          if (ok) {
            S.moneyUnlocked = true; S.pinBuffer = ""; S.pinError = false;
            haptic("success"); load({ anim: "fade" });
          } else {
            haptic("error"); toast("Введите PIN-код"); repaint(null);
          }
        });
      };
      if (!bm.isAccessGranted) {
        bm.requestAccess({ reason: "Подтвердите вход в Финансы" }, (g) => { if (g) run(); else toast("Используйте PIN-код"); });
      } else run();
      return;
    }
    if (!DEMO) { haptic("error"); toast("Введите PIN-код"); return; }
    if (S.bioScanning) return;
    S.bioScanning = true; repaint(null);
    setTimeout(() => { S.bioScanning = false; S.moneyUnlocked = true; S.pinBuffer = ""; haptic("success"); load({ anim: "fade" }); }, 360);
  }

  const actions = {
    tab: (el) => {
      const t = el.dataset.tab;
      if (S.tab !== t) { S.tab = t; S.txFormOpen = false; S.detailTxId = null; repaint("fade"); }
    },
    mperiod: (el) => { S.moneyPeriod = el.dataset.k; load({ anim: "fade" }); },
    atab: (el) => { S.analyticsTab = el.dataset.k; repaint("fade"); },
    txfilter: (el) => { S.txFilter = el.dataset.k; repaint(null); },
    togglestorno: () => { S.showStorno = !S.showStorno; load({ force: true, anim: "fade" }); },
    openform: (el) => { S.txKind = el.dataset.kind || "expense"; S.txFormOpen = true; repaint(null); },
    closeform: () => { S.txFormOpen = false; repaint(null); },
    txkind: (el) => { S.txKind = el.dataset.k; repaint(null); },
    txdetail: (el) => { S.detailTxId = Number(el.dataset.id); S.editTxId = null; repaint(null); },
    closedetail: () => { S.detailTxId = null; S.editTxId = null; repaint(null); },
    txedit: (el) => { const id = Number(el.dataset.id); S.editTxId = S.editTxId === id ? null : id; repaint(null); },
    txcorrect: async (el) => {
      const id = Number(el.dataset.id);
      const catEl = $(`editCat_${id}`), accEl = $(`editAcc_${id}`);
      el.disabled = true;
      try {
        await post("money/tx/correct", { id, category: catEl ? catEl.value : null, account: accEl ? accEl.value : null });
        S.editTxId = null; S.detailTxId = null;
        toast("Исправлено через сторно ✅"); haptic("success");
        await load({ force: true, anim: "fade" });
      } catch (err) { toast((err && err.message) || "Ошибка"); haptic("error"); }
      finally { el.disabled = false; }
    },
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
        toast(file ? "Операция и чек сохранены ✅" : "Операция сохранена ✅");
        haptic("success");
        await load({ force: true, anim: "fade" });
      } catch (err) { toast((err && err.message) || "Ошибка сохранения"); haptic("error"); }
      finally { el.disabled = false; }
    },
    txvoid: async (el) => {
      el.disabled = true;
      try {
        await post("money/tx/void", { id: Number(el.dataset.id) });
        S.detailTxId = null;
        toast("Сторно проведено ↩︎"); haptic("success");
        await load({ force: true, anim: "fade" });
      } catch (err) { toast((err && err.message) || "Ошибка сторно"); }
      finally { el.disabled = false; }
    },
    attachreceipt: (el) => pickReceiptForEntry(Number(el.dataset.id)),
    openreceipt: async (el) => {
      const url = el.dataset.url;
      if (url) { tg && tg.openLink ? tg.openLink(url) : window.open(url, "_blank"); return; }
      try {
        const rec = await api(`money/receipt/${Number(el.dataset.id)}`, true);
        if (rec && rec.gdrive_url) { tg && tg.openLink ? tg.openLink(rec.gdrive_url) : window.open(rec.gdrive_url, "_blank"); }
        else if (rec) { S.receiptModal = rec; repaint(null); }
      } catch (err) { toast("Не удалось открыть чек"); }
    },
    closereceipt: () => { S.receiptModal = null; repaint(null); },
    sendreceipt: async (el) => {
      el.disabled = true;
      try { await post("money/receipt/send", { id: Number(el.dataset.id) }); toast("Чек отправлен в чат 📤"); haptic("success"); }
      catch (err) { toast((err && err.message) || "Ошибка отправки"); haptic("error"); }
      finally { el.disabled = false; }
    },
    armpicker: () => armFilePickerGuard(),
    debttoggle: (el) => { const id = Number(el.dataset.id); S.debtPayId = S.debtPayId === id ? null : id; repaint(null); },
    debtclose: async (el) => {
      const id = Number(el.dataset.id);
      const amtEl = $(`debtAmt_${id}`), accEl = $(`debtAcc_${id}`);
      el.disabled = true;
      try {
        await post("money/debt/settle", { id, amount: amtEl && parseFloat(amtEl.value) > 0 ? parseFloat(amtEl.value) : null, account: accEl ? accEl.value : "карта" });
        S.debtPayId = null; toast(`Возврат «${el.dataset.person}» проведён ✅`); haptic("success");
        await load({ force: true, anim: "fade" });
      } catch (err) { toast((err && err.message) || "Ошибка"); }
      finally { el.disabled = false; }
    },
    subpay: async (el) => {
      el.disabled = true;
      try {
        await post("money/subscription/charge", { id: Number(el.dataset.id) });
        toast(`Списание «${el.dataset.title}» записано ✅`); haptic("success");
        await load({ force: true, anim: "fade" });
      } catch (err) { toast((err && err.message) || "Ошибка"); }
      finally { el.disabled = false; }
    },
    bioauth: () => triggerBiometricAuth(),
    pinkey: async (el) => {
      if (S.pinBuffer.length >= 4) return;
      S.pinError = false;
      S.pinBuffer += String(el.dataset.digit || "");
      repaint(null);
      if (S.pinBuffer.length === 4) {
        if (S.pinSetupMode) {
          await setSavedPin(S.pinBuffer);
          S.pinSetupMode = false; S.pinBuffer = ""; S.moneyUnlocked = true;
          haptic("success"); toast("PIN-код сохранён 🔐"); repaint("fade");
          return;
        }
        if (await checkSavedPin(S.pinBuffer)) {
          S.moneyUnlocked = true; S.pinBuffer = "";
          haptic("success"); repaint("fade");
        } else {
          S.pinError = true; haptic("error"); toast("Неверный PIN"); repaint(null);
          setTimeout(() => { S.pinBuffer = ""; S.pinError = false; repaint(null); }, 400);
        }
      }
    },
    pinback: () => { if (S.pinBuffer.length) { S.pinBuffer = S.pinBuffer.slice(0, -1); S.pinError = false; repaint(null); } },
    pinsetup: () => { S.pinSetupMode = true; S.pinBuffer = ""; S.pinError = false; repaint("fade"); },
    pincancel: () => { S.pinSetupMode = false; S.pinBuffer = ""; repaint("fade"); },
    togglelock: () => {
      const next = !isLockEnabled();
      writePref("lock_mode", next ? "on" : "off");
      toast(next ? "Защита PIN включена 🔐" : "Мгновенный вход включён ⚡️");
      repaint(null);
    },
    lockmoney: () => { S.moneyUnlocked = false; S.pinBuffer = ""; S.txFormOpen = false; S.detailTxId = null; toast("Заблокировано 🔒"); repaint("fade"); },
    hidebal: () => { S.hideBalances = !S.hideBalances; writePref("hide_bal", S.hideBalances ? "1" : "0"); repaint(null); },
    theme: () => {
      const nextLight = document.documentElement.dataset.theme !== "light";
      writePref("theme", nextLight ? "light" : "dark");
      applyTheme(nextLight);
      if (S.tab === "settings") repaint(null);
    },
    refresh: () => { if (!refreshBtn.classList.contains("spin")) load({ force: true, anim: null }); },
    retry: () => load({ force: true }),
  };

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-a]");
    if (!el || el.disabled) return;
    if (el.dataset.a !== "refresh") haptic();
    if (actions[el.dataset.a]) actions[el.dataset.a](el, ev);
  });

  let searchDebounce = 0;
  document.addEventListener("input", (ev) => {
    if (ev.target && ev.target.id === "txSearch") {
      S.txQuery = ev.target.value;
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => repaint(null), 120);
    }
  });
  document.addEventListener("change", (ev) => {
    if (ev.target && ev.target.id === "txReceiptFile") {
      releaseFilePickerGuard();
      const lbl = $("txFileLabel");
      const f = ev.target.files && ev.target.files[0];
      if (lbl) lbl.textContent = f ? `📎 ${f.name}` : "📎 Прикрепить чек (фото / PDF)";
    }
  });

  const release = () => { pressing = false; if (deferred) { const f = deferred; deferred = null; setTimeout(f, 50); } };
  document.addEventListener("pointerdown", () => { pressing = true; }, { passive: true, capture: true });
  ["pointerup", "pointercancel"].forEach((t) => document.addEventListener(t, release, { passive: true, capture: true }));

  setInterval(() => {
    if (document.hidden) return;
    const e = cget(overviewPath());
    if (e) $("stamp").textContent = stampText(e.t);
  }, 30000);

  if (tg) {
    try { tg.requestFullscreen && tg.requestFullscreen(); } catch (e) { /* ignore */ }
    tg.onEvent && tg.onEvent("themeChanged", setThemeFromEnv);
    tg.BackButton && tg.BackButton.onClick(closeTopModal);
  }
  initBiometrics();
  setThemeFromEnv();
  load();

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (S.pickingFile) return;
      lastHideAt = Date.now();
    } else {
      if (S.pickingFile) { releaseFilePickerGuard(); return; }
      // Grace period: lock only if PIN is enabled AND app was hidden >= 5 minutes
      if (isLockEnabled() && lastHideAt && Date.now() - lastHideAt > 5 * 60e3) {
        S.moneyUnlocked = false;
        S.pinBuffer = "";
      }
      load({ anim: null });
    }
  });
}

// ---------------------------------------------------------------- Demo state
const demoMoneyState = {
  accounts: [
    { id: 1, name: "Карта", icon: "💳", balance: 1485000 },
    { id: 2, name: "Наличные", icon: "💵", balance: 320000 },
  ],
  recent: [
    { id: 108, kind: "expense", amount: 68000, category: "продукты", account: "Карта", description: "Корзинка (молоко, фрукты)", created_at: "2026-11-28T12:40:00+05:00" },
    { id: 107, kind: "expense", amount: 24000, category: "транспорт", account: "Карта", description: "Yandex Go до университета", created_at: "2026-11-28T08:10:00+05:00" },
    { id: 106, kind: "expense", amount: 42000, category: "еда", account: "Наличные", description: "Обед с однокурсниками", created_at: "2026-11-27T13:30:00+05:00" },
    { id: 105, kind: "income", amount: 850000, category: "стипендия", account: "Карта", description: "Стипендия за ноябрь", created_at: "2026-11-25T16:15:00+05:00" },
    { id: 104, kind: "expense", amount: 257000, category: "подписки", account: "Карта", description: "ChatGPT Plus [20 USD]", created_at: "2026-11-22T19:00:00+05:00" },
    { id: 103, kind: "expense", amount: 195000, category: "продукты", account: "Карта", description: "Закупка в Makro", created_at: "2026-11-20T18:20:00+05:00" },
  ],
  debts: [
    { id: 1, person: "Алишер", amount: 120000, direction: "given", description: "Билеты и обед", due_date: "2026-12-05" },
    { id: 2, person: "Сардор", amount: 45000, direction: "taken", description: "Такси вечером", due_date: "2026-12-01" },
  ],
  subscriptions: [
    { id: 1, title: "Beeline + Интернет", amount: 85000, currency: "UZS", category: "связь", billing_day: 1 },
    { id: 2, title: "ChatGPT Plus", amount: 20, currency: "USD", category: "подписки", billing_day: 15 },
    { id: 3, title: "Yandex Plus", amount: 29900, currency: "UZS", category: "подписки", billing_day: 22 },
  ],
};

function demoApi(path, method, body) {
  const today = nowTk().iso;
  const q = new URLSearchParams(path.split("?")[1] || ""), kind = path.split("?")[0];
  const wait = (v) => new Promise((r) => setTimeout(() => r(v), 30));

  if (method === "POST") {
    if (kind === "money/debt/settle" && body) {
      demoMoneyState.debts = demoMoneyState.debts.filter((x) => x.id !== body.id);
      return wait({ ok: true });
    }
    if (kind === "money/tx/void" && body) {
      const tx = demoMoneyState.recent.find((x) => x.id === body.id);
      if (tx) {
        const acc = demoMoneyState.accounts.find((a) => a.name.toLowerCase() === String(tx.account).toLowerCase());
        if (acc) acc.balance += tx.kind === "income" ? -tx.amount : tx.kind === "expense" ? tx.amount : 0;
        demoMoneyState.recent = demoMoneyState.recent.filter((x) => x.id !== body.id);
      }
      return wait({ ok: true });
    }
    if (kind === "money/subscription/charge" && body) {
      const sub = demoMoneyState.subscriptions.find((x) => x.id === body.id);
      if (sub) return demoApi("money/tx", "POST", { kind: "expense", amount: sub.amount, currency: sub.currency, category: sub.category, account: "Карта", description: `Подписка: ${sub.title}` });
      return wait({ ok: true });
    }
    if (kind === "money/tx" && body) {
      const fx = { UZS: 1, USD: 12850, EUR: 13800, RUB: 132 };
      const amtUzs = Math.round((+body.amount || 0) * (fx[body.currency] || 1));
      const acc = demoMoneyState.accounts.find((a) => a.name.toLowerCase() === String(body.account).toLowerCase()) || demoMoneyState.accounts[0];
      if (body.kind === "income") acc.balance += amtUzs;
      else if (body.kind === "transfer") {
        const other = demoMoneyState.accounts.find((a) => a.id !== acc.id) || demoMoneyState.accounts[1];
        acc.balance -= amtUzs;
        if (other) other.balance += amtUzs;
      } else acc.balance -= amtUzs;
      const tx = {
        id: Date.now() % 100000, kind: body.kind || "expense", amount: amtUzs,
        category: body.category || "другое", account: acc.name,
        to_account: body.kind === "transfer" ? (body.to_account || "Наличные") : null,
        description: body.description || body.category || "Операция",
        created_at: `${today}T14:30:00+05:00`,
      };
      demoMoneyState.recent.unshift(tx);
      return wait({ ok: true, tx });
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
      balances: { accounts: demoMoneyState.accounts, total: totalBal, receivable: 120000, payable: 45000, net_worth: totalBal + 75000 },
      summary: {
        period: q.get("period") || "month", title: "за месяц",
        expense: totalExp, income: totalInc, expense_by_category: catList,
        per_day: perDay, projected_month: perDay * 30, safe_daily: Math.max(25000, Math.round((2000000 - totalExp) / 17)),
      },
      recent: demoMoneyState.recent,
      debts: demoMoneyState.debts,
      subscriptions: demoMoneyState.subscriptions,
    });
  }
  return wait({});
}

if (typeof module !== "undefined") {
  module.exports = { nowTk, renderMoney, renderVaultGate, renderFinanceSettings, demoApi, S, errorView, esc, pathFor, heroFor };
}
