/* Finance — Telegram Mini App v5 (Banking UX, PBKDF2 Privacy, ETag/304, Idempotency, Full CRUD) */
"use strict";

// ---------------------------------------------------------------- utilities & security
const tg = typeof window !== "undefined" ? window.Telegram && window.Telegram.WebApp : null;
const params = typeof location !== "undefined" ? new URLSearchParams(location.search) : new URLSearchParams();
const resolveSafeApi = (raw) => {
  if (typeof window !== "undefined" && typeof window.resolveSafeApiUrl === "function") return window.resolveSafeApiUrl(raw);
  return String(raw || "").trim().replace(/\/$/, "");
};
const API = resolveSafeApi(params.get("api"));
const DEMO = params.has("demo") || !(tg && tg.initData);

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
const dm = (s) => `${String(s || "").slice(8, 10)}.${String(s || "").slice(5, 7)}`;
const hhmm = (s) => String(s || "").slice(11, 16);
const money = (x) => (x == null || x === "" || Number.isNaN(+x) ? "—" : Math.round(+x).toLocaleString("ru-RU").replace(/\u00a0/g, " "));
const ts = (s) => Date.parse(String(s || "").replace(/(\.\d{3})\d+/, "$1"));
const isSafeImageDataUrl = (u) => typeof u === "string" && /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(u);
const isSafeExternalUrl = (u) => {
  try { return new URL(String(u || "")).protocol === "https:"; } catch (e) { return false; }
};
const genIdemKey = () => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
};

const MON = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
function nowTk() {
  const p = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tashkent", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date());
  const g = (t) => Number(p.find((x) => x.type === t).value);
  return { iso: `${g("year")}-${pad(g("month"))}-${pad(g("day"))}`, min: (g("hour") % 24) * 60 + g("minute") };
}
function shiftDay(iso, n) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function dayLabel(isoStr, todayIso) {
  const d = String(isoStr || "").slice(0, 10);
  if (!d) return "Без даты";
  if (d === todayIso) return "Сегодня";
  if (d === shiftDay(todayIso, -1)) return "Вчера";
  const [y, m, day] = d.split("-").map(Number);
  return `${day} ${MON[(m || 1) - 1] || ""}${String(y) !== todayIso.slice(0, 4) ? ` ${y}` : ""}`;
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
  scale: '<path d="M12 3v18M5 7h14M3 14l2-7 2 7a2 2 0 0 1-4 0zM17 14l2-7 2 7a2 2 0 0 1-4 0z"/>',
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
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
};
const ico = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[name] || ICON.home}</svg>`;

// ---------------------------------------------------------------- state & preferences
const TABS = [
  { id: "home", label: "Обзор", icon: "home" },
  { id: "journal", label: "Выписка", icon: "list" },
  { id: "analytics", label: "Аналитика", icon: "chart" },
  { id: "settings", label: "Настройки", icon: "settings" },
];
const PERIODS = [["today", "Сегодня"], ["week", "Неделя"], ["month", "Месяц"], ["year", "Год"]];
const PERIOD_IDS = PERIODS.map((p) => p[0]);
const QUICK_AMOUNTS = [10000, 25000, 50000, 100000, 500000];
const PAGE = 40;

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
  return Boolean(readPref("pinh", ""));
}
function lockTimeoutMin() {
  const n = parseInt(readPref("lock_min", "5"), 10);
  return [1, 5, 15].includes(n) ? n : 5;
}
function isPrivacyBlurOn() {
  return readPref("privacy_blur", "1") !== "0";
}

const S = {
  tab: "home",
  moneyPeriod: PERIOD_IDS.includes(readPref("period", "")) ? readPref("period", "") : "month",
  analyticsTab: "opt", // opt | debts | osv
  txFilter: "all",     // all | expense | income | transfer | debt
  txQuery: "",
  accFilter: "",
  showStorno: false,
  journalLimit: PAGE,
  editTxId: null,
  voidConfirmId: null,
  debtPayId: null,
  subPayId: null,
  detailTxId: null,
  detailSig: "",
  pickingFile: false,
  receiptModal: null,
  moneyUnlocked: !isLockEnabled(),
  pinBuffer: "",
  pinSetupMode: false,
  pinError: false,
  bioScanning: false,
  hideBalances: readPref("hide_bal", "0") === "1",
  formOpen: false,
  form: null,
  toolSheet: null, // { kind: "debt" | "sub" | "budget" | "reconcile", ... }
  anError: false,
};

const D = { ov: null, ovT: 0, ovEtag: "", an: null, anT: 0, anEtag: "" };
const inflight = new Map();
let ovSeq = 0, anSeq = 0, activeCtrl = null, busyCount = 0;
let setBusyHook = () => {};

// ---------------------------------------------------------------- PBKDF2 PIN cryptography
function randomHex(bytes = 16) {
  const arr = new Uint8Array(bytes);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(arr);
  else for (let i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}
function pinSalt() {
  try {
    let salt = localStorage.getItem(LS + "pinsalt");
    if (!salt || salt.length < 16) {
      salt = randomHex(16);
      localStorage.setItem(LS + "pinsalt", salt);
    }
    return salt;
  } catch (e) { return "fallback-device-salt"; }
}
async function pbkdf2Hex(pin, salt) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(String(pin)), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: enc.encode(salt), iterations: 100000, hash: "SHA-256" }, key, 256);
  return "v2:" + Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, "0")).join("");
}
async function legacySha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}
async function checkSavedPin(pin) {
  try {
    const stored = localStorage.getItem(LS + "pinh");
    if (!stored) return false;
    const salt = pinSalt();
    if (stored.startsWith("v2:")) return stored === await pbkdf2Hex(pin, salt);
    // Плавная миграция старых SHA-256 PIN-кодов на PBKDF2
    const legacy = await legacySha256Hex(salt + String(pin));
    if (stored === legacy) {
      await setSavedPin(pin);
      return true;
    }
    return false;
  } catch (e) { return false; }
}
async function setSavedPin(pin) {
  if (!(typeof crypto !== "undefined" && crypto.subtle)) {
    throw new Error("Безопасное шифрование PIN недоступно в этом браузере.");
  }
  const hash = await pbkdf2Hex(pin, pinSalt());
  localStorage.setItem(LS + "pinh", hash);
  writePref("lock_mode", "on");
}

// ---------------------------------------------------------------- localStorage cache
const CK_OV = "c:ov", CK_AN = "c:an";
function cacheGet(key) {
  try {
    const raw = localStorage.getItem(LS + key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}
function cacheSet(key, data) {
  const write = () => localStorage.setItem(LS + key, JSON.stringify({ t: Date.now(), data }));
  try { write(); } catch (err) {
    try { purgeCache(); write(); } catch (err2) { /* ignore */ }
  }
}
function purgeCache() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(LS + "c:") || k.startsWith(LS + "money/"))
      .forEach((k) => localStorage.removeItem(k));
  } catch (e) { /* ignore */ }
}
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "сейчас" : m < 60 ? `${m}м` : m < 1440 ? `${Math.round(m / 60)}ч` : `${Math.round(m / 1440)}д`; };

// ---------------------------------------------------------------- lazy demo loader & network
let _demoFn = null;
async function getDemoApi() {
  if (_demoFn) return _demoFn;
  if (typeof window !== "undefined" && typeof window.__CREATE_DEMO_API__ === "function") {
    _demoFn = window.__CREATE_DEMO_API__({ nowTk, shiftDay, inPeriod });
    return _demoFn;
  }
  if (typeof document !== "undefined") {
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "demo.js";
      s.onload = resolve;
      s.onerror = () => reject({ kind: "network", message: "Не удалось загрузить демо-режим." });
      document.head.appendChild(s);
    });
    if (typeof window.__CREATE_DEMO_API__ === "function") {
      _demoFn = window.__CREATE_DEMO_API__({ nowTk, shiftDay, inPeriod });
      return _demoFn;
    }
  }
  if (typeof require === "function") {
    try {
      const mod = require("./demo.js");
      _demoFn = mod.createDemoApi({ nowTk, shiftDay, inPeriod });
      return _demoFn;
    } catch (e) { /* ignore */ }
  }
  throw { kind: "noapi" };
}

async function request(method, path, body, opts = {}) {
  if (DEMO) {
    const fn = await getDemoApi();
    return { data: await fn(path, method, body), notModified: false, etag: "" };
  }
  if (!API) throw { kind: "noapi" };

  if (method === "GET" && typeof window !== "undefined" && window.__BOOT_FETCH__ && window.__BOOT_FETCH__.path === path) {
    const boot = window.__BOOT_FETCH__.promise;
    window.__BOOT_FETCH__ = null;
    const pre = await boot;
    if (pre && pre.data) return { data: pre.data, notModified: false, etag: pre.etag || "" };
  }
  const dedupKey = method === "GET" && !opts.signal ? path : null;
  if (dedupKey && inflight.has(dedupKey)) return inflight.get(dedupKey);

  const headers = { "X-Telegram-Init-Data": (tg && tg.initData) || "" };
  if (body) headers["Content-Type"] = "application/json";
  if (method === "POST") headers["Idempotency-Key"] = opts.idemKey || genIdemKey();
  if (method === "GET" && opts.etag) headers["If-None-Match"] = opts.etag;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), method === "GET" ? 15000 : 45000);
  if (opts.signal) opts.signal.addEventListener("abort", () => ctrl.abort(), { once: true });

  const p = (async () => {
    let res;
    try {
      res = await fetch(`${API}/api/${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: ctrl.signal });
    } catch (e) {
      if (e && e.name === "AbortError") throw { kind: "abort" };
      throw { kind: "network" };
    } finally {
      clearTimeout(timer);
    }
    if (res.status === 304) {
      return { data: null, notModified: true, etag: res.headers.get("ETag") || opts.etag || "" };
    }
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      const kind = res.status === 401 ? "unauthorized" : res.status === 429 ? "rate_limited" : (j.error || "http");
      throw { kind, message: j.message || (res.status >= 500 ? "Ошибка сервера, попробуйте ещё раз" : undefined) };
    }
    return { data: await res.json(), notModified: false, etag: res.headers.get("ETag") || "" };
  })();
  if (dedupKey) { inflight.set(dedupKey, p); p.finally(() => inflight.delete(dedupKey)).catch(() => {}); }
  return p;
}
const tracked = async (fn) => {
  busyCount++; setBusyHook(true);
  try { return await fn(); } finally { busyCount--; if (!busyCount) setBusyHook(false); }
};
const apiGet = (path, opts) => tracked(() => request("GET", path, null, opts));
const post = async (path, body, opts) => (await tracked(() => request("POST", path, body, opts))).data;

// ---------------------------------------------------------------- data layer
const validOv = (d) => d && d.balances && d.periods && Array.isArray(d.recent);

function applyOverview(ov, etag = "") {
  ovSeq++;
  D.ov = ov; D.ovT = Date.now();
  if (etag) D.ovEtag = etag;
  D.anT = 0; D.anEtag = "";
  cacheSet(CK_OV, ov);
}
async function mutate(path, body) {
  const res = await post(path, body);
  if (res && validOv(res.overview)) applyOverview(res.overview);
  else await loadOverview({ quiet: true, force: true });
  return res;
}

const accountsAll = () => (D.ov && D.ov.balances && D.ov.balances.accounts) || [];
const accounts = () => accountsAll();
const spendAccounts = () => accountsAll().filter((a) => a.code !== "1030");
const metaList = (key, fallback) => (D.ov && D.ov.meta && D.ov.meta[key] && D.ov.meta[key].length ? D.ov.meta[key] : fallback);
const expCats = () => metaList("expense_categories", ["продукты", "еда", "транспорт", "связь", "покупки", "развлечения", "здоровье", "жильё", "учёба", "подписки", "подарки", "другое"]);
const incCats = () => metaList("income_categories", ["стипендия", "родители", "зарплата", "подработка", "подарок", "возврат", "другое"]);

const isHiddenTx = (tx) => tx.kind === "storno" || Boolean(tx.is_reversed);
const allTx = () => (D.ov && D.ov.recent) || [];
const visibleTx = () => (S.showStorno ? allTx() : allTx().filter((t) => !isHiddenTx(t)));
const findTx = (id) => allTx().find((t) => t.id === id);

function inPeriod(tx, period, tk = nowTk(), nowMs = Date.now()) {
  const d = String(tx.created_at || "").slice(0, 10);
  if (period === "today") return d === tk.iso;
  if (period === "month") return d.slice(0, 7) === tk.iso.slice(0, 7);
  if (period === "year") return d.slice(0, 4) === tk.iso.slice(0, 4);
  if (period === "week") { const t = ts(tx.created_at); return t <= nowMs + 60e3 && nowMs - t <= 7 * 86400e3; }
  return true;
}
const periodTitle = (p) => (D.ov && D.ov.periods && D.ov.periods[p] && D.ov.periods[p].title) || ({ today: "сегодня", week: "за неделю", month: "за месяц", year: "за год" }[p] || "");

const seg = (items, active, action) =>
  `<div class="seg" role="tablist">${items.map(([k, t, sub]) => `<button type="button" role="tab" aria-selected="${k === active}" class="${k === active ? "on" : ""}" data-a="${action}" data-k="${k}"><span class="seg-lbl">${esc(t)}</span>${sub != null && sub !== "" ? `<small>${esc(sub)}</small>` : ""}</button>`).join("")}</div>`;
const empty = (emoji, title, text) =>
  `<div class="card empty-box"><div class="big">${emoji}</div><b>${esc(title)}</b>${text ? `<p class="muted small">${esc(text)}</p>` : ""}</div>`;

// ---------------------------------------------------------------- categories & banking formatting
const CAT_ICONS = {
  "продукты": "🛒", "еда": "🍽", "транспорт": "🚕", "связь": "📱", "покупки": "🛍", "развлечения": "🎮",
  "здоровье": "💊", "жильё": "🏠", "учёба": "📚", "подписки": "🔁", "подарки": "🎁", "другое": "📦",
  "стипендия": "🎓", "родители": "👪", "зарплата": "💼", "подработка": "🧑‍💻", "подарок": "🎁", "возврат": "↩️",
  "начальный остаток": "🏁", "сверка": "⚖️", "неучтённые траты": "⚖️", "неучтённые списания": "⚖️", "излишек при сверке": "⚖️",
};
const CAT_COLORS = ["var(--accent)", "var(--blue)", "var(--warn)", "var(--violet)", "var(--bad)", "var(--cyan)", "var(--pink)"];
const KIND_LABEL = {
  transfer: "Перевод", debt_given: "Долг выдан", debt_taken: "Долг получен", debt_repay: "Возврат долга",
  adjust: "Сверка", opening: "Начальный остаток", storno: "Сторно",
};
const PERIOD_LABELS = { day: "в день", week: "в неделю", month: "в месяц" };
const CURRENCIES = ["UZS", "USD", "EUR", "RUB"];

const fmtMoney = (val) => (S.hideBalances ? "••••••" : money(val));
const accIcon = (name) => { const a = accountsAll().find((x) => x.name === name); return (a && a.icon) || "💳"; };

function txMeta(tx) {
  const k = tx.kind;
  if (k === "storno") return { sign: "↩ ", cls: "storno", icon: "↩️" };
  if (k === "transfer") return { sign: "⇄ ", cls: "tr", icon: "🔁" };
  if (k === "debt_given") return { sign: "−", cls: "exp", icon: "🤝" };
  if (k === "debt_taken") return { sign: "+", cls: "inc", icon: "🤝" };
  if (k === "debt_repay") { const pos = +tx.delta >= 0; return { sign: pos ? "+" : "−", cls: pos ? "inc" : "exp", icon: "🤝" }; }
  if (k === "adjust") { const pos = +tx.delta >= 0; return { sign: pos ? "+" : "−", cls: pos ? "inc" : "exp", icon: "⚖️" }; }
  if (k === "income" || k === "opening") return { sign: "+", cls: "inc", icon: CAT_ICONS[tx.category] || "💰" };
  return { sign: "−", cls: "exp", icon: CAT_ICONS[tx.category] || "💳" };
}
const txTitle = (tx) => tx.description || (KIND_LABEL[tx.kind] && tx.kind !== "transfer" ? KIND_LABEL[tx.kind] : "") || tx.category || (tx.to_account ? `${tx.account} → ${tx.to_account}` : "Операция");

// ---------------------------------------------------------------- Vault PIN Gate
function renderVaultGate() {
  const title = S.pinSetupMode ? "Новый PIN-код" : "Доступ к финансам";
  const sub = S.pinSetupMode ? "Введите 4 цифры" : "Подтвердите вход";
  const dots = [0, 1, 2, 3].map((i) => `<span class="pin-dot ${i < S.pinBuffer.length ? "filled" : ""} ${S.pinError ? "err" : ""}"></span>`).join("");
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
  return `<div class="card vault-wrap">
    <button type="button" class="bio-orb ${S.bioScanning ? "scanning" : ""}" data-a="bioauth" aria-label="Биометрия">${ico("fingerprint")}</button>
    <b style="font-size:18px">${esc(title)}</b>
    <span class="muted small" style="margin-top:4px">${esc(sub)}</span>
    <div class="pin-dots ${S.pinError ? "shake" : ""}" id="pinDots">${dots}</div>
    <div class="numpad">
      ${keys.map((k) => `<button type="button" class="num-key" data-a="pinkey" data-digit="${k}">${k}</button>`).join("")}
      <button type="button" class="num-key" data-a="bioauth" aria-label="Биометрия">${ico("fingerprint")}</button>
      <button type="button" class="num-key" data-a="pinkey" data-digit="0">0</button>
      <button type="button" class="num-key" data-a="pinback" aria-label="Стереть">${ico("backspace")}</button>
    </div>
    ${S.pinSetupMode ? `<button type="button" class="btn ghost sm" style="margin-top:16px" data-a="pincancel">Отмена</button>` : ""}
  </div>`;
}

// ---------------------------------------------------------------- Shared Transaction Row
function renderTxRow(tx) {
  const m = txMeta(tx);
  const isRev = Boolean(tx.is_reversed);
  const kindLabel = KIND_LABEL[tx.kind] && tx.kind !== "transfer" ? KIND_LABEL[tx.kind] : "";
  const acc = tx.account ? (tx.to_account ? `${tx.account} → ${tx.to_account}` : tx.account) : "";
  const subParts = [kindLabel, tx.kind === "transfer" ? "" : tx.category, acc, hhmm(tx.created_at)].filter(Boolean);
  const receipts = tx.receipts || [];
  const rcBadge = receipts.length
    ? `<span class="rc-dot ${receipts.some((r) => r.status === "uploaded") ? "" : "pending"}">🧾${receipts.length > 1 ? ` ${receipts.length}` : ""}</span>`
    : "";
  const foreign = tx.orig_currency && tx.orig_currency !== "UZS" && tx.orig_amount != null ? `<div class="tx-orig">${S.hideBalances ? "•••" : money(tx.orig_amount)} ${esc(tx.orig_currency)}</div>` : "";
  return `<button type="button" class="tx-item ${isRev ? "rev" : ""}" data-a="txdetail" data-id="${tx.id}">
    <div class="tx-ico">${m.icon}</div>
    <div class="tx-info">
      <div class="tx-title">${esc(txTitle(tx))}</div>
      <div class="tx-sub"><span>${esc(subParts.join(" · "))}</span>${rcBadge}</div>
    </div>
    <div class="tx-amt ${m.cls}">${m.sign}${fmtMoney(tx.amount)}${foreign}</div>
  </button>`;
}

function renderGroupedTxList(list) {
  const today = nowTk().iso;
  let lastDay = "", out = "";
  for (const tx of list) {
    const d = String(tx.created_at || "").slice(0, 10);
    if (d !== lastDay) { out += `<div class="tx-date-hd">${esc(dayLabel(d, today))}</div>`; lastDay = d; }
    out += renderTxRow(tx);
  }
  return `<div class="card flush">${out}</div>`;
}

// ---------------------------------------------------------------- Tab 1: Обзор
function renderHome(d) {
  if (!validOv(d)) return empty("💸", "Загружаем счета", "");
  const accs = accounts();
  const sm = d.periods[S.moneyPeriod] || {};
  const recBal = +(d.balances.receivable || 0);
  const payBal = +(d.balances.payable || 0);
  const netWorth = d.balances.net_worth != null ? d.balances.net_worth : d.balances.total;
  const recent = visibleTx();
  const budgets = d.budgets || [];

  const inc = +(sm.income || 0);
  const exp = +(sm.expense || 0);
  const totFlow = Math.max(1, inc + exp);
  const incPct = inc > 0 ? Math.max(6, Math.round((inc / totFlow) * 100)) : 0;
  const expPct = exp > 0 ? Math.max(6, 100 - incPct) : 0;
  const prev = sm.previous != null ? +sm.previous : null;
  const prevTag = prev && prev > 0 && (S.moneyPeriod === "week" || S.moneyPeriod === "month")
    ? (() => { const pct = Math.round(((exp - prev) / prev) * 100); return `<span class="delta-tag ${pct <= 0 ? "pos" : "neg"}">${pct > 0 ? "+" : ""}${pct}% к прошлому</span>`; })()
    : "";

  let html = `<section class="hero-balance">
    <div class="hero-label">
      <span>Чистый капитал</span>
      <button type="button" class="icon-btn" style="width:30px;height:30px" data-a="hidebal" aria-label="Скрыть суммы">${ico(S.hideBalances ? "eyeOff" : "eye")}</button>
    </div>
    <div class="hero-amount">${fmtMoney(netWorth)}<span class="cur">сум</span></div>
    <div class="hero-sub">
      <span>Доступно к тратам: <b>${fmtMoney(d.balances.spendable != null ? d.balances.spendable : d.balances.total)}</b></span>
      ${recBal > 0 ? `<span class="delta-tag pos">+${fmtMoney(recBal)} должны</span>` : ""}
      ${payBal > 0 ? `<span class="delta-tag neg">−${fmtMoney(payBal)} долг</span>` : ""}
    </div>
  </section>`;

  const bank = d.balances.bank || { total: +d.balances.total, card: 0, savings: 0 };
  const pill = (a, hint) => `<button type="button" class="acc-pill" data-a="accfilter" data-name="${esc(a.name)}" aria-label="Операции по счёту ${esc(a.name)}">
      <div class="acc-pill-top"><span>${esc(a.icon)} ${esc(a.name)}</span></div>
      <div class="acc-pill-val">${fmtMoney(a.balance)} <span class="tiny muted">сум</span></div>
      <div class="tiny muted">${esc(hint)}</div>
    </button>`;
  const byCode = (c) => accs.find((a) => a.code === c);
  html += `<div class="acc-grid">
    <div class="acc-pill bank">
      <div class="acc-pill-top"><span>🏦 Банк</span></div>
      <div class="acc-pill-val">${fmtMoney(bank.total)} <span class="tiny muted">сум</span></div>
      <div class="tiny muted">карта + сбережения</div>
    </div>
    ${byCode("1020") ? pill(byCode("1020"), "наличные на руках") : ""}
    ${byCode("1010") ? pill(byCode("1010"), "можно тратить") : ""}
    ${byCode("1030") ? pill(byCode("1030"), "заморожено на карте") : ""}
  </div>`;

  html += `<div class="quick-actions">
    <button type="button" class="qa-btn primary" data-a="openform" data-kind="expense">${ico("minus")}Списание</button>
    <button type="button" class="qa-btn" data-a="openform" data-kind="income">${ico("plus")}Пополнение</button>
    <button type="button" class="qa-btn" data-a="openform" data-kind="transfer">${ico("swap")}Перевод</button>
    <button type="button" class="qa-btn" data-a="opentool" data-tool="reconcile">${ico("scale")}Сверка</button>
  </div>`;

  html += seg(PERIODS, S.moneyPeriod, "mperiod");

  html += `<div class="card">
    <div class="between" style="margin-bottom:10px"><span class="muted small">${esc(periodTitle(S.moneyPeriod))}</span>${prevTag}</div>
    <div class="cf-grid">
      <div>
        <div class="cf-col-lbl">Списания</div>
        <div class="cf-col-val exp">−${fmtMoney(exp)}</div>
      </div>
      <div style="text-align:right">
        <div class="cf-col-lbl">Пополнения</div>
        <div class="cf-col-val inc">+${fmtMoney(inc)}</div>
      </div>
    </div>
    <div class="ratio-bar">
      ${expPct > 0 ? `<i style="width:${expPct}%;background:var(--bad)"></i>` : ""}
      ${incPct > 0 ? `<i style="width:${incPct}%;background:var(--ok)"></i>` : ""}
    </div>
    <div class="cf-foot">
      <span>${sm.safe_daily ? "Доступно/день:" : "Темп/день:"} <b>${fmtMoney(sm.safe_daily || sm.per_day || 0)}</b></span>
      ${sm.projected_month && S.moneyPeriod === "month" ? `<span>Прогноз: <b>~${fmtMoney(sm.projected_month)}</b></span>` : ""}
    </div>
  </div>`;

  if (budgets.length) {
    html += `<div class="card">
      <div class="between" style="margin-bottom:8px">
        <b class="small">Лимиты списаний</b>
        <button type="button" class="link-btn" data-a="opentool" data-tool="budget">+ Лимит</button>
      </div>
      ${budgets.slice(0, 3).map((b) => {
        const pct = Math.min(100, Math.round(b.pct || 0));
        const cls = b.pct >= 100 ? "over" : b.pct >= 80 ? "warn" : "";
        return `<div class="b-row">
          <div class="between tiny">
            <span><b>${esc(b.category || "Все списания")}</b> <span class="muted">(${esc(PERIOD_LABELS[b.period] || b.period)})</span></span>
            <span><b>${fmtMoney(b.spent)}</b> <span class="muted">/ ${fmtMoney(b.amount_limit)}</span></span>
          </div>
          <div class="b-bar"><i class="${cls}" style="width:${pct}%"></i></div>
        </div>`;
      }).join("")}
    </div>`;
  }

  html += `<div class="section-hd">
    <h2>Последние операции</h2>
    ${recent.length > 5 ? `<button type="button" class="link-btn" data-a="tab" data-tab="journal">Вся выписка →</button>` : ""}
  </div>`;
  html += recent.length
    ? renderGroupedTxList(recent.slice(0, 5))
    : empty("🧾", "Операций пока нет", "Нажмите «Списание» или «Пополнение», чтобы записать первую операцию.");
  return html;
}

// ---------------------------------------------------------------- Tab 2: Выписка (Журнал)
function journalFiltered() {
  const tk = nowTk(), nowMs = Date.now();
  const q = S.txQuery.trim().toLowerCase();
  return visibleTx().filter((tx) => {
    if (!inPeriod(tx, S.moneyPeriod, tk, nowMs)) return false;
    if (S.accFilter && tx.account !== S.accFilter && tx.to_account !== S.accFilter) return false;
    if (S.txFilter === "expense" && tx.kind !== "expense") return false;
    if (S.txFilter === "income" && tx.kind !== "income" && tx.kind !== "opening") return false;
    if (S.txFilter === "transfer" && tx.kind !== "transfer") return false;
    if (S.txFilter === "debt" && !String(tx.kind).startsWith("debt_")) return false;
    if (q) {
      const hay = `${tx.description || ""} ${tx.category || ""} ${tx.account || ""} ${tx.to_account || ""} ${tx.merchant || ""} #${tx.id}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderJournalList() {
  const filtered = journalFiltered();
  const q = S.txQuery.trim();
  let out = "";
  if (!filtered.length) {
    out += empty("🔎", "Ничего не найдено", q || S.accFilter || S.txFilter !== "all" ? "Попробуйте изменить запрос или фильтр." : "За выбранный период операций нет.");
  } else {
    const shown = filtered.slice(0, S.journalLimit);
    let sumExp = 0, sumInc = 0;
    for (const t of filtered) {
      if (t.kind === "expense") sumExp += +t.amount;
      else if (t.kind === "income") sumInc += +t.amount;
    }
    out += `<div class="between small muted" style="padding:0 4px">
      <span>${filtered.length} операц.</span>
      <span>${sumExp ? `<span class="exp-txt">−${fmtMoney(sumExp)}</span>` : ""}${sumExp && sumInc ? " · " : ""}${sumInc ? `<span class="inc-txt">+${fmtMoney(sumInc)}</span>` : ""}</span>
    </div>`;
    out += renderGroupedTxList(shown);
    if (filtered.length > shown.length) {
      out += `<button type="button" class="btn tonal block" data-a="morejournal">Показать ещё (${filtered.length - shown.length})</button>`;
    }
    if (allTx().length >= 400 && S.moneyPeriod === "year") {
      out += `<p class="tiny muted" style="text-align:center;margin:0">Загружены последние 400 операций.</p>`;
    }
  }
  return out;
}

function renderJournal(d) {
  if (!validOv(d)) return empty("📒", "Загружаем выписку", "");
  let html = seg(PERIODS, S.moneyPeriod, "mperiod");

  html += `<div class="search-box">
    ${ico("search")}
    <input id="txSearch" type="search" value="${esc(S.txQuery)}" placeholder="Поиск по описанию, категории, счёту…" autocomplete="off">
  </div>`;

  html += `<div class="pill-scroll">
    ${[["all", "Все"], ["expense", "Списания"], ["income", "Пополнения"], ["transfer", "Переводы"], ["debt", "Долги"]]
      .map(([k, lbl]) => `<button type="button" class="fpill ${S.txFilter === k ? "on" : ""}" data-a="txfilter" data-k="${k}">${lbl}</button>`).join("")}
    ${S.accFilter ? `<button type="button" class="fpill on" data-a="accfilter" data-name="">${esc(accIcon(S.accFilter))} ${esc(S.accFilter)} ✕</button>` : ""}
    <button type="button" class="fpill ${S.showStorno ? "on" : ""}" data-a="togglestorno">${S.showStorno ? "Сторно: вкл" : "Сторно"}</button>
  </div>`;

  html += `<div id="jList">${renderJournalList()}</div>`;
  return html;
}

// ---------------------------------------------------------------- Tab 3: Аналитика
function renderAnalytics(d) {
  if (!validOv(d)) return empty("📊", "Загружаем аналитику", "");
  const debts = d.debts || [];
  const subs = d.subscriptions || [];
  const budgets = d.budgets || [];
  const obCount = debts.length + subs.length;
  // Короткое название «Платежи» никогда не выходит за таблетку выделения на узких экранах
  let html = seg([["opt", "Аудит"], ["debts", "Платежи", obCount ? String(obCount) : ""], ["osv", "ОСВ"]], S.analyticsTab, "atab");

  if (S.analyticsTab === "debts") return html + renderDebtsAndSubs(debts, subs, budgets);

  html += seg(PERIODS, S.moneyPeriod, "mperiod");
  if (!D.an) {
    return html + (S.anError
      ? `<div class="card err-box"><div class="big">📡</div><b>Не удалось загрузить аналитику</b><button type="button" class="btn sm" style="margin-top:8px" data-a="retryan">Повторить</button></div>`
      : `<div class="skel" style="height:150px"></div><div class="skel" style="height:110px"></div>`);
  }
  const summary = d.periods[S.moneyPeriod] || {};
  if (S.analyticsTab === "opt") return html + renderOptimizationTab((D.an.audit || {})[S.moneyPeriod], summary);
  return html + renderOsvTab((D.an.osv || {})[S.moneyPeriod]);
}

function renderOptimizationTab(audit, summary) {
  const cats = summary.expense_by_category || [];
  const totalExp = Math.max(1, +(summary.expense || 0));
  if (!cats.length && (!audit || !audit.total_expense)) {
    return empty("🔍", "За этот период списаний нет", "Добавьте списание на вкладке «Обзор».");
  }
  let out = "";
  if (audit && audit.groups) {
    const gE = audit.groups.essential || { total: 0, share_pct: 0 };
    const gD = audit.groups.discretionary || { total: 0, share_pct: 0 };
    const gL = audit.groups.leakage || { total: 0, share_pct: 0 };
    out += `<div class="card">
      <div class="between">
        <b>Структура списаний</b>
        ${audit.savings_rate_pct != null ? `<span class="pill ${audit.savings_rate_pct >= 15 ? "tone-ok" : "tone-warn"}">Сбережения ${audit.savings_rate_pct > 0 ? "+" : ""}${audit.savings_rate_pct}%</span>` : ""}
      </div>
      <div class="stack-bar" style="margin-top:12px">
        ${gE.share_pct > 0 ? `<i style="width:${gE.share_pct}%;background:var(--blue)"></i>` : ""}
        ${gD.share_pct > 0 ? `<i style="width:${gD.share_pct}%;background:var(--warn)"></i>` : ""}
        ${gL.share_pct > 0 ? `<i style="width:${gL.share_pct}%;background:var(--bad)"></i>` : ""}
      </div>
      <div class="opt-grid">
        <div class="opt-cell"><div class="tiny muted"><span class="dot" style="background:var(--blue)"></span>База</div><b>${fmtMoney(gE.total)}</b><div class="tiny muted">${Math.round(gE.share_pct)}%</div></div>
        <div class="opt-cell"><div class="tiny muted"><span class="dot" style="background:var(--warn)"></span>Гибкие</div><b>${fmtMoney(gD.total)}</b><div class="tiny muted">${Math.round(gD.share_pct)}%</div></div>
        <div class="opt-cell"><div class="tiny muted"><span class="dot" style="background:var(--bad)"></span>Утечки</div><b>${fmtMoney(gL.total)}</b><div class="tiny muted">${Math.round(gL.share_pct)}%</div></div>
      </div>
      ${audit.small_tickets && audit.small_tickets.count > 0 ? `<div class="leak-note">
        <span>☕ Мелкие чеки до ${fmtMoney(audit.small_tickets.threshold_uzs)}</span>
        <b>${fmtMoney(audit.small_tickets.total)} (${audit.small_tickets.count})</b>
      </div>` : ""}
    </div>`;

    if (audit.peak_days && audit.peak_days.length) {
      out += `<div class="card">
        <b style="display:block;margin-bottom:8px">📅 Дорогие дни недели</b>
        ${audit.peak_days.map((p) => `<div class="between small" style="padding:7px 0;border-top:1px solid var(--line)"><span><b>${esc(p.day)}</b> <span class="muted">· ${p.count} опер.</span></span><b>${fmtMoney(p.total)}</b></div>`).join("")}
      </div>`;
    }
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
        <b style="display:block;margin-bottom:8px">Топ мест списаний</b>
        ${audit.top_merchants.slice(0, 6).map((m) => `<div class="between small" style="padding:7px 0;border-top:1px solid var(--line)">
          <div><b>${esc(m.label)}</b><div class="tiny muted">${m.count} чек(ов) · ср. ${fmtMoney(m.avg_check)}</div></div>
          <b>${fmtMoney(m.total)}</b>
        </div>`).join("")}
      </div>`;
    }
  }
  if (cats.length) {
    out += `<div class="card">
      <b>Категории списаний</b>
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

const accOptions = (selected, list = spendAccounts()) => list.map((a) => `<option value="${esc(a.name)}" ${a.name === selected ? "selected" : ""}>${esc(a.icon || "💳")} ${esc(a.name)}</option>`).join("");

function renderDebtsAndSubs(debts, subs, budgets = []) {
  let out = `<div class="section-hd"><h2>Долги (${debts.length})</h2><button type="button" class="link-btn" data-a="opentool" data-tool="debt">+ Долг</button></div>`;
  if (!debts.length) {
    out += empty("🤝", "Активных долгов нет", "Нажмите «+ Долг» или используйте команду /debt в чате с ботом.");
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
            <div style="margin-top:6px"><button type="button" class="btn tonal sm" data-a="debttoggle" data-id="${db.id}">${isOpen ? "Скрыть" : (isGiven ? "Мне вернули" : "Я вернул")}</button></div>
          </div>
        </div>
        ${isOpen ? `<div class="inline-drawer">
          <div class="form-row">
            <input class="inp" id="debtAmt_${db.id}" type="number" inputmode="decimal" value="${Math.round(+db.amount)}" placeholder="Сумма" min="1">
            <select class="sel" id="debtAcc_${db.id}" aria-label="Счёт">${accOptions(readPref("last_acc", ""))}</select>
          </div>
          <button type="button" class="btn sm block" data-a="debtclose" data-id="${db.id}" data-person="${esc(db.person)}">Провести возврат</button>
        </div>` : ""}
      </div>`;
    }).join("");
  }

  out += `<div class="section-hd" style="margin-top:4px"><h2>Регулярные платежи (${subs.length})</h2><button type="button" class="link-btn" data-a="opentool" data-tool="sub">+ Подписка</button></div>`;
  if (!subs.length) {
    out += empty("🔁", "Подписок пока нет", "Нажмите «+ Подписка» или /sub в чате с ботом.");
  } else {
    const monthKey = nowTk().iso.slice(0, 7);
    out += subs.map((s) => {
      const isOpen = S.subPayId === s.id;
      const last = s.last_charged_at ? String(s.last_charged_at) : "";
      const doneThisMonth = last.slice(0, 7) === monthKey;
      return `<div class="card">
        <div class="between">
          <div>
            <b>${esc(s.title)}</b>
            <div class="muted small">${s.billing_day}-е число · ${esc(s.category)}${doneThisMonth ? " · ✅ списано " + esc(dm(last)) : ""}</div>
          </div>
          <div style="text-align:right">
            <b>${fmtMoney(s.amount)} ${esc(s.currency)}</b>
            <div class="row" style="margin-top:6px;justify-content:flex-end;gap:6px">
              <button type="button" class="btn tonal sm" data-a="subtoggle" data-id="${s.id}">${isOpen ? "Скрыть" : "Списать"}</button>
              <button type="button" class="btn danger sm" style="padding:0 9px" data-a="subdel" data-id="${s.id}" data-title="${esc(s.title)}" aria-label="Удалить подписку">${ico("trash")}</button>
            </div>
          </div>
        </div>
        ${isOpen ? `<div class="inline-drawer">
          ${doneThisMonth ? `<div class="tiny muted">В этом месяце подписка уже списывалась ${esc(dm(last))}. Списать ещё раз?</div>` : ""}
          <select class="sel" id="subAcc_${s.id}" aria-label="Счёт списания">${accOptions(readPref("last_acc", ""))}</select>
          <button type="button" class="btn sm block" data-a="subpay" data-id="${s.id}" data-title="${esc(s.title)}">Провести списание</button>
        </div>` : ""}
      </div>`;
    }).join("");
  }

  out += `<div class="section-hd" style="margin-top:4px"><h2>Лимиты списаний (${budgets.length})</h2><button type="button" class="link-btn" data-a="opentool" data-tool="budget">+ Лимит</button></div>`;
  if (!budgets.length) {
    out += empty("🎯", "Лимиты не заданы", "Задайте дневной, недельный или месячный лимит для контроля темпа списаний.");
  } else {
    out += `<div class="card">${budgets.map((b) => {
      const pct = Math.min(100, Math.round(b.pct || 0));
      const cls = b.pct >= 100 ? "over" : b.pct >= 80 ? "warn" : "";
      return `<div class="b-row">
        <div class="between small">
          <span><b>${esc(b.category || "Все списания")}</b> <span class="muted">(${esc(PERIOD_LABELS[b.period] || b.period)})</span></span>
          <span class="row" style="gap:8px">
            <span><b>${fmtMoney(b.spent)}</b> <span class="muted">/ ${fmtMoney(b.amount_limit)}</span></span>
            <button type="button" class="btn danger sm" style="height:26px;padding:0 8px" data-a="budgetdel" data-id="${b.id}" aria-label="Удалить лимит">✕</button>
          </span>
        </div>
        <div class="b-bar"><i class="${cls}" style="width:${pct}%"></i></div>
      </div>`;
    }).join("")}</div>`;
  }
  return out;
}

function renderOsvTab(osv) {
  if (!osv || !osv.rows || !osv.rows.length) {
    return empty("📑", "Оборотов за период нет", "После первых операций здесь появится ОСВ.");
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
function renderFinanceSettings() {
  const isLight = typeof document !== "undefined" && document.documentElement.dataset.theme === "light";
  const lockOn = isLockEnabled();
  const blurOn = isPrivacyBlurOn();
  const mins = lockTimeoutMin();
  const rqueue = (D.ov && D.ov.receipt_queue) || { pending: 0, uploaded: 0, failed: 0 };

  return `<div class="section-hd"><h2>Вход и конфиденциальность</h2></div>
    <div class="card flush">
      <button type="button" class="menu-row" role="switch" aria-checked="${lockOn}" data-a="togglelock">
        <span class="grow"><b>Защита PIN / Биометрией</b><span class="menu-sub">${lockOn ? `Блокировка через ${mins} мин в фоне (PBKDF2)` : "Отключена — вход мгновенный"}</span></span>
        <span class="switch ${lockOn ? "on" : ""}"></span>
      </button>
      ${lockOn ? `<div class="menu-row" style="cursor:default">
        <span class="grow"><b>Автоблокировка</b><span class="menu-sub">Через сколько минут в фоне</span></span>
        <div class="row" style="gap:6px">
          ${[1, 5, 15].map((m) => `<button type="button" class="chip sm ${mins === m ? "on" : ""}" data-a="lockmin" data-m="${m}">${m}м</button>`).join("")}
        </div>
      </div>` : ""}
      <button type="button" class="menu-row" role="switch" aria-checked="${blurOn}" data-a="toggleblur">
        <span class="grow"><b>Шторка размытия в фоне</b><span class="menu-sub">Скрывает суммы в списке недавних приложений</span></span>
        <span class="switch ${blurOn ? "on" : ""}"></span>
      </button>
      <button type="button" class="menu-row" role="switch" aria-checked="${S.hideBalances}" data-a="hidebal">
        <span class="grow"><b>Скрывать суммы</b><span class="menu-sub">Маскирует все балансы и операции точками</span></span>
        <span class="switch ${S.hideBalances ? "on" : ""}"></span>
      </button>
      <button type="button" class="menu-row" data-a="pinsetup">
        <span class="grow"><b>Задать или сменить PIN</b><span class="menu-sub">4-значный код (PBKDF2-SHA256)</span></span>
        <span class="muted small">Изменить</span>
      </button>
      ${lockOn ? `<button type="button" class="menu-row" data-a="lockmoney">
        <span class="grow"><b>Заблокировать сейчас</b><span class="menu-sub">Потребует PIN или биометрию</span></span>
        <span class="muted">${ico("lock")}</span>
      </button>` : ""}
      <button type="button" class="menu-row" data-a="wipecache">
        <span class="grow"><b>Стереть локальный кэш</b><span class="menu-sub">Удалить сохранённые на устройстве суммы</span></span>
        <span class="muted small">Очистить</span>
      </button>
    </div>

    <div class="section-hd"><h2>Счета</h2></div>
    <div class="card flush">
      <div class="menu-row" style="cursor:default"><span class="grow"><b>💵 Наличные</b><span class="menu-sub">Деньги на руках.</span></span></div>
      <div class="menu-row" style="cursor:default"><span class="grow"><b>💳 Карта</b><span class="menu-sub">Доступный остаток на карте. Списания и пополнения идут сюда.</span></span></div>
      <div class="menu-row" style="cursor:default"><span class="grow"><b>🔒 Сбережения</b><span class="menu-sub">Отложенные средства на карте. Пополняются и снимаются переводом.</span></span></div>
      <div class="menu-row" style="cursor:default"><span class="grow"><b>🏦 Банк</b><span class="menu-sub">Итого на карте: Карта + Сбережения.</span></span></div>
    </div>

    <div class="section-hd"><h2>Оформление и синхронизация</h2></div>
    <div class="card flush">
      <button type="button" class="menu-row" role="switch" aria-checked="${isLight}" data-a="theme">
        <span class="grow"><b>Светлая тема</b><span class="menu-sub">Переключение палитры интерфейса</span></span>
        <span class="switch ${isLight ? "on" : ""}"></span>
      </button>
      <div class="menu-row" style="cursor:default">
        <span class="grow"><b>Чеки на Google Диске</b><span class="menu-sub">${rqueue.pending > 0 ? `В очереди: ${rqueue.pending}` : `Загружено: ${rqueue.uploaded || 0}`}</span></span>
        <span class="pill ${rqueue.pending > 0 ? "tone-warn" : "tone-ok"}">${rqueue.pending > 0 ? "Синхронизация" : "Готово"}</span>
      </div>
    </div>`;
}

// ---------------------------------------------------------------- Форма операции (Списание / Пополнение / Перевод)
function newForm(kind) {
  const spend = spendAccounts().map((a) => a.name), all = accounts().map((a) => a.name);
  let acc = readPref("last_acc", "");
  if (!spend.includes(acc)) acc = spend[0] || "Карта";
  const to = all.find((n) => n !== acc) || "";
  return { kind: kind || "expense", amount: "", currency: "UZS", category: "", account: acc, to_account: to, desc: "", date: "", opening: false, file: null, more: false, busy: false };
}

function parseAmount(str) {
  const s = String(str || "").replace(/\s/g, "").replace(",", ".");
  if (!/^\d*\.?\d*$/.test(s) || s === "" || s === ".") return NaN;
  return parseFloat(s);
}
function formatAmountInput(raw) {
  const clean = String(raw || "").replace(/[^\d.,]/g, "").replace(",", ".");
  const parts = clean.split(".");
  const intPart = parts[0].replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return parts.length > 1 ? `${intPart || "0"}.${parts.slice(1).join("").slice(0, 2)}` : intPart;
}

const FORM_KINDS = [["expense", "Списание"], ["income", "Пополнение"], ["transfer", "Перевод"]];
const SUBMIT_LABEL = { expense: "Провести списание", income: "Провести пополнение", transfer: "Сделать перевод" };

function accChip(a, role, selected) {
  return `<button type="button" class="chip acc ${selected ? "on" : ""}" data-a="fsetacc" data-role="${role}" data-name="${esc(a.name)}">
    <span>${esc(a.icon || "💳")} ${esc(a.name)}</span><small>${fmtMoney(a.balance)}</small>
  </button>`;
}
const trOptions = (list, selected) => list.map((a) => `<option value="${esc(a.name)}" ${a.name === selected ? "selected" : ""}>${esc(a.icon)} ${esc(a.name)}${S.hideBalances ? "" : " · " + money(a.balance)}</option>`).join("");

function renderTxSheet() {
  const f = S.form;
  const today = nowTk().iso, yesterday = shiftDay(today, -1);
  const isTr = f.kind === "transfer";
  const cats = f.kind === "income" ? incCats() : expCats();
  const customDate = f.date && f.date !== today && f.date !== yesterday;
  const dateLabel = !f.date || f.date === today ? "Сегодня" : (f.date === yesterday ? "Вчера" : dm(f.date));
  const extras = [dateLabel !== "Сегодня" ? dateLabel : "", f.file ? "чек" : "", f.opening ? "нач. остаток" : ""].filter(Boolean).join(" · ");

  const accountBlock = isTr
    ? `<div class="tr-row">
         <label class="tr-col"><span class="f-lbl">Откуда</span><select class="sel" id="fFrom">${trOptions(accounts(), f.account)}</select></label>
         <button type="button" class="swap-btn" data-a="fswap" aria-label="Поменять местами">${ico("swap")}</button>
         <label class="tr-col"><span class="f-lbl">Куда</span><select class="sel" id="fTo">${trOptions(accounts(), f.to_account)}</select></label>
       </div>`
    : `<div class="chips two">${spendAccounts().map((a) => accChip(a, "acc", a.name === f.account)).join("")}</div>`;

  const categoryBlock = isTr || (f.kind === "income" && f.opening)
    ? ""
    : `<div class="chips" aria-label="Категория">
         <button type="button" class="chip ${f.category === "" ? "on" : ""}" data-a="fsetcat" data-c="">✨ Авто</button>
         ${cats.map((c) => `<button type="button" class="chip ${f.category === c ? "on" : ""}" data-a="fsetcat" data-c="${esc(c)}">${CAT_ICONS[c] || "📦"} ${esc(c)}</button>`).join("")}
       </div>`;

  const moreBlock = `<button type="button" class="more-btn" data-a="fmore"><span>Дата${isTr ? "" : " и чек"}</span><span class="muted">${esc(extras)} ${f.more ? "▴" : "▾"}</span></button>
    ${f.more ? `<div class="more-box">
      <div class="chips">
        <button type="button" class="chip ${!f.date || f.date === today ? "on" : ""}" data-a="fsetdate" data-d="">Сегодня</button>
        <button type="button" class="chip ${f.date === yesterday ? "on" : ""}" data-a="fsetdate" data-d="${yesterday}">Вчера</button>
        <label class="chip date ${customDate ? "on" : ""}">📅 <span>${customDate ? esc(dm(f.date)) : "Другая"}</span>
          <input type="date" id="fDate" max="${today}" value="${esc(f.date || today)}">
        </label>
      </div>
      ${f.kind === "income" ? `<div class="chips"><button type="button" class="chip ${f.opening ? "on" : ""}" data-a="fopening">🏁 Это начальный остаток</button></div>` : ""}
      ${isTr ? "" : `<label class="file-pick">
        <span id="fFileLabel">${f.file ? `📎 ${esc(f.file.name)}` : "📎 Прикрепить чек (фото / PDF)"}</span>
        <input type="file" id="fFile" accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.txt" data-a="armpicker">
      </label>`}
    </div>` : ""}`;

  return `<div class="sheet-backdrop" data-a="closeform">
    <div class="sheet form-sheet" data-kind="${f.kind}" role="dialog" aria-modal="true" aria-label="Новая операция">
      <div class="sheet-head">
        <div class="sheet-handle"></div>
        <div class="between">
          <b style="font-size:17px">Новая операция</b>
          <button type="button" class="btn ghost sm" data-a="closeform">Закрыть</button>
        </div>
      </div>
      <div class="sheet-body">
        ${seg(FORM_KINDS, f.kind, "fkind")}
        <div class="form-row amt">
          <input class="inp inp-big" id="fAmount" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(f.amount)}" aria-label="Сумма">
          <select class="sel" id="fCur" style="height:54px" aria-label="Валюта">${CURRENCIES.map((c) => `<option value="${c}" ${c === f.currency ? "selected" : ""}>${c}</option>`).join("")}</select>
        </div>
        ${f.currency === "UZS" ? `<div class="chips">${QUICK_AMOUNTS.map((n) => `<button type="button" class="chip sm" data-a="fquickamt" data-add="${n}">+${n / 1000}к</button>`).join("")}</div>` : ""}
        <div class="f-hint" id="fHint" hidden></div>
        ${accountBlock}
        ${categoryBlock}
        <input class="inp" id="fDesc" type="text" maxlength="120" autocomplete="off" value="${esc(f.desc)}" placeholder="${isTr ? "Комментарий" : "Магазин или заметка"}">
        ${moreBlock}
      </div>
      <div class="sheet-foot"><button type="button" class="btn block big" id="fSubmit" data-a="txsubmit">${ico("check")}${SUBMIT_LABEL[f.kind]}</button></div>
    </div>
  </div>`;
}

// ---------------------------------------------------------------- Tool Sheets (Долг / Подписка / Лимит / Сверка)
function renderToolSheet(t) {
  if (!t) return "";
  let title = "", body = "", submitText = "Сохранить";
  if (t.kind === "debt") {
    title = "Новый долг";
    submitText = "Записать долг";
    body = `${seg([["given", "Мне должны"], ["taken", "Я должен"]], t.direction || "given", "tdebtdir")}
      <input class="inp" id="tPerson" type="text" maxlength="80" value="${esc(t.person || "")}" placeholder="Имя человека (например, Алишер)">
      <div class="form-row amt">
        <input class="inp inp-big" id="tAmount" type="text" inputmode="decimal" value="${esc(t.amount || "")}" placeholder="0" aria-label="Сумма">
        <select class="sel" id="tCur" style="height:54px">${CURRENCIES.map((c) => `<option value="${c}" ${c === (t.currency || "UZS") ? "selected" : ""}>${c}</option>`).join("")}</select>
      </div>
      <div class="form-row">
        <select class="sel" id="tAcc" aria-label="Счёт">${accOptions(t.account || readPref("last_acc", ""))}</select>
        <input class="inp" id="tDue" type="date" value="${esc(t.due_date || "")}" aria-label="Срок">
      </div>
      <input class="inp" id="tDesc" type="text" maxlength="140" value="${esc(t.description || "")}" placeholder="Комментарий (необязательно)">`;
  } else if (t.kind === "sub") {
    title = "Новая подписка";
    submitText = "Добавить подписку";
    body = `<input class="inp" id="tTitle" type="text" maxlength="80" value="${esc(t.title || "")}" placeholder="Название (например, ChatGPT Plus)">
      <div class="form-row amt">
        <input class="inp inp-big" id="tAmount" type="text" inputmode="decimal" value="${esc(t.amount || "")}" placeholder="0" aria-label="Сумма">
        <select class="sel" id="tCur" style="height:54px">${CURRENCIES.map((c) => `<option value="${c}" ${c === (t.currency || "UZS") ? "selected" : ""}>${c}</option>`).join("")}</select>
      </div>
      <div class="form-row">
        <input class="inp" id="tDay" type="number" min="1" max="31" value="${esc(t.billing_day || 1)}" placeholder="День (1–31)" aria-label="День списания">
        <select class="sel" id="tCat" aria-label="Категория">${expCats().map((c) => `<option value="${esc(c)}" ${c === (t.category || "подписки") ? "selected" : ""}>${CAT_ICONS[c] || "📦"} ${esc(c)}</option>`).join("")}</select>
      </div>`;
  } else if (t.kind === "budget") {
    title = "Лимит списаний";
    submitText = "Сохранить лимит";
    body = `${seg([["day", "День"], ["week", "Неделя"], ["month", "Месяц"]], t.period || "month", "tbudper")}
      <div class="form-row amt">
        <input class="inp inp-big" id="tAmount" type="text" inputmode="decimal" value="${esc(t.amount || "")}" placeholder="0" aria-label="Лимит">
        <select class="sel" id="tCur" style="height:54px">${CURRENCIES.map((c) => `<option value="${c}" ${c === (t.currency || "UZS") ? "selected" : ""}>${c}</option>`).join("")}</select>
      </div>
      <select class="sel" id="tCat" aria-label="Категория">
        <option value="" ${!t.category ? "selected" : ""}>🎯 На все списания</option>
        ${expCats().map((c) => `<option value="${esc(c)}" ${c === t.category ? "selected" : ""}>${CAT_ICONS[c] || "📦"} ${esc(c)}</option>`).join("")}
      </select>`;
  } else if (t.kind === "reconcile") {
    title = "Сверка баланса";
    submitText = "Провести сверку";
    const acc = accounts().find((a) => a.name === t.account) || accounts()[0];
    const curBal = acc ? +acc.balance : 0;
    const entered = parseAmount(t.actual);
    const diff = Number.isFinite(entered) ? entered - curBal : null;
    body = `<div class="chips">${accounts().map((a) => `<button type="button" class="chip acc ${a.name === (acc && acc.name) ? "on" : ""}" data-a="trecacc" data-name="${esc(a.name)}"><span>${esc(a.icon)} ${esc(a.name)}</span><small>${fmtMoney(a.balance)}</small></button>`).join("")}</div>
      <div class="small muted">Сейчас по учёту: <b>${fmtMoney(curBal)} сум</b></div>
      <input class="inp inp-big" id="tActual" type="text" inputmode="decimal" value="${esc(t.actual || "")}" placeholder="Фактический остаток" aria-label="Фактический остаток">
      ${diff != null ? `<div class="f-hint ${diff < 0 ? "warn" : ""}">${diff === 0 ? "Баланс полностью сходится ✅" : diff < 0 ? `Недостача ${fmtMoney(Math.abs(diff))} сум — спишется в неучтённые списания.` : `Излишек +${fmtMoney(diff)} сум — запишется как излишек при сверке.`}</div>` : ""}`;
  }
  return `<div class="sheet-backdrop" data-a="closetool">
    <div class="sheet form-sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-head">
        <div class="sheet-handle"></div>
        <div class="between">
          <b style="font-size:17px">${esc(title)}</b>
          <button type="button" class="btn ghost sm" data-a="closetool">Закрыть</button>
        </div>
      </div>
      <div class="sheet-body">${body}</div>
      <div class="sheet-foot"><button type="button" class="btn block big" id="tSubmit" data-a="toolsubmit">${ico("check")}${esc(submitText)}</button></div>
    </div>
  </div>`;
}

function updateFormHints() {
  if (typeof document === "undefined" || !S.form) return;
  const f = S.form;
  const amt = parseAmount(f.amount);
  const sameAcc = f.kind === "transfer" && (!f.account || f.account === f.to_account);
  const okAmt = amt > 0 && amt < 1e12;
  const btn = document.getElementById("fSubmit");
  if (btn) btn.disabled = !okAmt || sameAcc || f.busy;
  const hint = document.getElementById("fHint");
  if (!hint) return;
  let text = "", warn = false;
  if (f.currency !== "UZS") text = "Пересчитаю в сумы по курсу НБУ на момент записи.";
  else if (okAmt && f.kind !== "income") {
    const acc = accounts().find((a) => a.name === f.account);
    if (acc && amt > +acc.balance) { text = `⚠️ На счёте «${acc.name}» не хватает ${money(amt - +acc.balance)} — баланс уйдёт в минус.`; warn = true; }
  }
  hint.textContent = S.hideBalances && warn ? "⚠️ Сумма больше остатка на счёте — баланс уйдёт в минус." : text;
  hint.classList.toggle("warn", warn);
  hint.hidden = !hint.textContent;
}

// ---------------------------------------------------------------- Детали операции и Чек
function renderTxDetailSheet(tx) {
  const m = txMeta(tx);
  const isRev = Boolean(tx.is_reversed);
  const isStorno = tx.kind === "storno";
  const receipts = tx.receipts || [];
  const canEdit = !isRev && !isStorno && (tx.kind === "expense" || tx.kind === "income") && tx.entry_type !== "split";
  const isEditing = S.editTxId === tx.id;
  const isVoidAsk = S.voidConfirmId === tx.id;
  const cats = tx.kind === "income" ? incCats() : expCats();
  const foreign = tx.orig_currency && tx.orig_currency !== "UZS" && tx.orig_amount != null;

  return `<div class="sheet-backdrop" data-a="closedetail">
    <div class="sheet" role="dialog" aria-modal="true" aria-label="Операция">
      <div class="sheet-handle"></div>
      <div class="between">
        <span class="pill">#${tx.id} · ${esc(dm(tx.created_at))} ${esc(hhmm(tx.created_at))}</span>
        <button type="button" class="btn ghost sm" data-a="closedetail">Закрыть</button>
      </div>
      <div>
        <div style="font-size:17px;font-weight:700">${esc(txTitle(tx))}</div>
        <div class="tx-amt ${m.cls}" style="font-size:26px;margin-top:4px">${m.sign}${fmtMoney(tx.amount)} <span class="small muted">сум</span></div>
      </div>
      ${tx.posting ? `<div class="posting-pill">${esc(tx.posting)}</div>` : ""}
      <div class="kv-list">
        ${KIND_LABEL[tx.kind] ? `<div class="kv-item"><span class="muted">Тип</span><b>${esc(KIND_LABEL[tx.kind])}</b></div>` : ""}
        ${tx.category && tx.kind !== "transfer" ? `<div class="kv-item"><span class="muted">Категория</span><b>${esc(tx.category)}</b></div>` : ""}
        ${tx.account ? `<div class="kv-item"><span class="muted">Счёт</span><b>${esc(tx.account)}${tx.to_account ? ` → ${esc(tx.to_account)}` : ""}</b></div>` : ""}
        ${foreign ? `<div class="kv-item"><span class="muted">В валюте</span><b>${S.hideBalances ? "•••" : money(tx.orig_amount)} ${esc(tx.orig_currency)}${tx.fx_rate ? ` · курс ${money(tx.fx_rate)}` : ""}</b></div>` : ""}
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
          <button type="button" class="btn tonal sm" data-a="sendreceipt" data-id="${r.id}">В чат</button>
          <button type="button" class="btn tonal sm" data-a="openreceipt" data-id="${r.id}" data-url="${esc(r.gdrive_url || "")}">👁</button>
        </div>`).join("")}
      </div>` : ""}
      ${isEditing ? `<div class="inline-drawer">
        <div class="tiny muted">Изменю за 1 сторно #${tx.id} и 1 новую проводку:</div>
        <div class="form-row">
          <select class="sel" id="editCat_${tx.id}" aria-label="Категория">${cats.map((c) => `<option value="${esc(c)}" ${c === tx.category ? "selected" : ""}>${CAT_ICONS[c] || "📦"} ${esc(c)}</option>`).join("")}</select>
          <select class="sel" id="editAcc_${tx.id}" aria-label="Счёт">${accOptions(tx.account)}</select>
        </div>
        <div class="row">
          <button type="button" class="btn sm grow" data-a="txcorrect" data-id="${tx.id}">Сохранить</button>
          <button type="button" class="btn tonal sm" data-a="txedit" data-id="${tx.id}">Отмена</button>
        </div>
      </div>` : ""}
      ${isVoidAsk ? `<div class="inline-drawer">
        <div class="small">Сторнировать операцию #${tx.id}? Деньги вернутся на счёт, в выписке появится обратная проводка.</div>
        <div class="row">
          <button type="button" class="btn danger sm grow" data-a="txvoidgo" data-id="${tx.id}">Да, сторнировать</button>
          <button type="button" class="btn tonal sm" data-a="txvoid" data-id="${tx.id}">Отмена</button>
        </div>
      </div>` : ""}
      ${!isStorno && !isEditing && !isVoidAsk ? `<div class="row" style="flex-wrap:wrap">
        <button type="button" class="btn tonal sm grow" data-a="attachreceipt" data-id="${tx.id}">${ico("clip")}Чек</button>
        ${canEdit ? `<button type="button" class="btn tonal sm" data-a="txedit" data-id="${tx.id}">Исправить</button>` : ""}
        ${!isRev ? `<button type="button" class="btn danger sm" data-a="txvoid" data-id="${tx.id}">Сторно</button>` : ""}
      </div>` : ""}
    </div>
  </div>`;
}

function renderReceiptSheet(m) {
  const isPdf = (m.mime_type || "").includes("pdf");
  const safeImg = isSafeImageDataUrl(m.data_url);
  return `<div class="sheet-backdrop" data-a="closereceipt">
    <div class="sheet" role="dialog" aria-modal="true" aria-label="Чек">
      <div class="sheet-handle"></div>
      <div class="between">
        <b class="small">${esc(m.filename || "Чек")}</b>
        <button type="button" class="btn ghost sm" data-a="closereceipt">Закрыть</button>
      </div>
      ${safeImg && !isPdf
        ? `<img class="receipt-img" src="${m.data_url}" alt="Чек">`
        : `<div class="muted small" style="padding:20px 0;text-align:center">${isPdf ? "PDF-чек в очереди на Google Диск." : "Превью недоступно."}</div>`}
    </div>
  </div>`;
}

function sheetsHtml() {
  if (!S.moneyUnlocked || S.pinSetupMode) return "";
  let html = "";
  if (S.formOpen && S.form) html += renderTxSheet();
  if (S.toolSheet) html += renderToolSheet(S.toolSheet);
  if (S.detailTxId) {
    const tx = findTx(S.detailTxId);
    if (tx) html += renderTxDetailSheet(tx);
  }
  if (S.receiptModal) html += renderReceiptSheet(S.receiptModal);
  return html;
}

// ---------------------------------------------------------------- receipt compression & helpers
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
    w = Math.round(w * k); h = Math.round(h * k);
  }
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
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

function heroFor(id, d) {
  if (!S.moneyUnlocked) return ["Финансы", "Подтвердите вход"];
  if (id === "settings") return ["Настройки", "Приватность и интерфейс"];
  if (id === "journal") return ["Выписка", d && d.recent ? `${visibleTx().length} операций` : ""];
  if (id === "analytics") return ["Аналитика", periodTitle(S.moneyPeriod)];
  return ["Финансы", periodTitle(S.moneyPeriod) || "Обзор"];
}

function errorView(e) {
  const kinds = {
    unauthorized: ["🔒", "Сессия истекла", "Перезапустите приложение кнопкой из финансового бота."],
    rate_limited: ["⏳", "Слишком много запросов", "Подождите несколько секунд и повторите."],
    network: ["📡", "Нет связи с ботом", "Проверьте интернет и повторите попытку."],
    noapi: ["🧭", "Не указан доверенный адрес бота", "Откройте приложение кнопкой из бота."],
  };
  const [emoji, title, text] = kinds[e && e.kind] || ["⚠️", "Ошибка загрузки", (e && e.message) || "Попробуйте ещё раз."];
  return `<div class="card err-box"><div class="big">${emoji}</div><b>${esc(title)}</b><p class="muted small">${esc(text)}</p><button type="button" class="btn sm" style="margin-top:8px" data-a="retry">Повторить</button></div>`;
}

// ---------------------------------------------------------------- DOM runtime
if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id);
  const view = $("view"), sheetsEl = $("sheets"), loadbar = $("loadbar"), refreshBtn = $("refresh"), themeBtn = $("themeBtn");
  const SKELETON = '<div class="skel" style="height:112px"></div><div class="skel" style="height:82px"></div><div class="skel" style="height:150px"></div>';
  let toastTimer = 0, lastHtml = "", pressing = false, deferred = null, loadError = null;

  $("refreshIco").innerHTML = ico("refresh");
  setBusyHook = (on) => { loadbar.classList.toggle("on", on); refreshBtn.classList.toggle("spin", on); };

  function renderTabsBar() {
    $("tabsIn").innerHTML = TABS.map((t) =>
      `<button type="button" role="tab" aria-selected="${S.tab === t.id}" class="tab ${S.tab === t.id ? "on" : ""}" data-a="tab" data-tab="${t.id}">${ico(t.icon)}<span>${t.label}</span></button>`
    ).join("");
  }
  function toast(text) {
    const el = $("toast"); el.textContent = text; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }
  const haptic = (kind) => {
    try {
      if (!tg || !tg.HapticFeedback) return;
      if (kind === "light") tg.HapticFeedback.impactOccurred("light");
      else if (kind) tg.HapticFeedback.notificationOccurred(kind);
      else tg.HapticFeedback.selectionChanged();
    } catch (e) { /* ignore */ }
  };
  const errText = (err, fallback) => {
    if (err && err.message) return err.message;
    if (err && err.kind === "network") return "Нет связи с ботом — действие не выполнено";
    if (err && err.kind === "unauthorized") return "Сессия истекла — перезапустите из бота";
    if (err && err.kind === "rate_limited") return "Слишком часто — подождите пару секунд";
    return fallback;
  };

  function syncThemeIcon() { if (themeBtn) themeBtn.innerHTML = ico(document.documentElement.dataset.theme === "light" ? "moon" : "sun"); }
  function applyTheme(light) {
    document.documentElement.dataset.theme = light ? "light" : "dark";
    syncThemeIcon();
    const bgHex = light ? "#f5f6f8" : "#090a0d", barHex = light ? "#ffffff" : "#0e1015";
    try {
      tg && tg.setHeaderColor && tg.setHeaderColor(bgHex);
      tg && tg.setBackgroundColor && tg.setBackgroundColor(bgHex);
      tg && tg.setBottomBarColor && tg.setBottomBarColor(barHex);
    } catch (e) { /* ignore */ }
  }
  function setThemeFromEnv() {
    const saved = readPref("theme", "");
    applyTheme(saved ? saved === "light" : (tg ? tg.colorScheme === "light" : matchMedia("(prefers-color-scheme: light)").matches));
  }

  const editingInMain = () => {
    const el = document.activeElement;
    return Boolean(el && view.contains(el) && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName));
  };
  function chrome() {
    const [title, sub] = heroFor(S.tab, D.ov);
    $("title").textContent = title;
    $("subtitle").textContent = sub || "";
    $("stamp").textContent = DEMO ? "демо" : (D.ovT ? ago(D.ovT) : "");
    renderTabsBar();
    $("tabs").hidden = !S.moneyUnlocked || S.pinSetupMode;
    refreshBtn.hidden = S.tab === "settings" || !S.moneyUnlocked;
    syncBackButton();
  }
  function show(html, anim) {
    if (html === lastHtml && !anim) return;
    view.innerHTML = html;
    lastHtml = html;
    view.className = "";
    if (anim) { view.classList.add(`enter-${anim}`); setTimeout(() => view.classList.remove(`enter-${anim}`), 180); }
  }
  function renderMainHtml() {
    if (!S.moneyUnlocked || S.pinSetupMode) return renderVaultGate();
    if (S.tab === "settings") return renderFinanceSettings();
    if (!validOv(D.ov)) return loadError ? errorView(loadError) : SKELETON;
    if (S.tab === "journal") return renderJournal(D.ov);
    if (S.tab === "analytics") return renderAnalytics(D.ov);
    return renderHome(D.ov);
  }
  function paintMain(opts = {}) {
    if (opts.bg && (pressing || editingInMain())) { deferred = () => paintMain(opts); return; }
    chrome();
    show(renderMainHtml(), opts.anim);
  }
  /** Точечное обновление PIN-точек без полного перерендера всего экрана (нулевая задержка при наборе). */
  function updatePinDots() {
    const box = $("pinDots");
    if (!box) { paintMain(); return; }
    box.classList.toggle("shake", S.pinError);
    box.innerHTML = [0, 1, 2, 3].map((i) => `<span class="pin-dot ${i < S.pinBuffer.length ? "filled" : ""} ${S.pinError ? "err" : ""}"></span>`).join("");
  }

  function syncBackButton() {
    const hasModal = S.formOpen || Boolean(S.toolSheet) || Boolean(S.detailTxId) || Boolean(S.receiptModal) || S.pinSetupMode;
    try { if (tg && tg.BackButton) hasModal ? tg.BackButton.show() : tg.BackButton.hide(); } catch (e) { /* ignore */ }
  }
  function renderSheets() {
    const prev = sheetsEl.querySelector(".sheet-body") || sheetsEl.querySelector(".sheet");
    const top = prev ? prev.scrollTop : 0;
    const ae = document.activeElement;
    const keep = ae && sheetsEl.contains(ae) && /^(fAmount|fDesc|tActual|tAmount)$/.test(ae.id) ? { id: ae.id, s: ae.selectionStart } : null;
    const html = sheetsHtml();
    sheetsEl.innerHTML = html;
    document.body.classList.toggle("sheet-open", Boolean(html));
    const sh = sheetsEl.querySelector(".sheet-body") || sheetsEl.querySelector(".sheet");
    if (sh && top) sh.scrollTop = top;
    if (keep) { const el = $(keep.id); if (el) { try { el.focus({ preventScroll: true }); el.setSelectionRange(keep.s, keep.s); } catch (e) { /* ignore */ } } }
    if (S.formOpen && S.form) updateFormHints();
    syncBackButton();
  }
  function focusAmount() { const a = $("fAmount"); if (a) { try { a.focus({ preventScroll: true }); } catch (e) { a.focus(); } } }
  function closeAllSheets() {
    S.formOpen = false; S.form = null; S.toolSheet = null; S.detailTxId = null; S.editTxId = null; S.voidConfirmId = null; S.receiptModal = null;
    renderSheets();
  }
  function closeTopModal() {
    if (S.receiptModal) { S.receiptModal = null; renderSheets(); return; }
    if (S.detailTxId) { S.detailTxId = null; S.editTxId = null; S.voidConfirmId = null; renderSheets(); return; }
    if (S.toolSheet) { S.toolSheet = null; renderSheets(); return; }
    if (S.formOpen) { S.formOpen = false; S.form = null; renderSheets(); return; }
    if (S.pinSetupMode) { S.pinSetupMode = false; S.pinBuffer = ""; paintMain({ anim: "fade" }); renderSheets(); }
  }
  function syncDetailAfterData() {
    if (!S.detailTxId) return;
    const tx = findTx(S.detailTxId);
    if (!tx) { S.detailTxId = null; S.editTxId = null; S.voidConfirmId = null; renderSheets(); return; }
    const sig = JSON.stringify(tx);
    if (sig !== S.detailSig && S.editTxId == null && S.voidConfirmId == null) { S.detailSig = sig; renderSheets(); }
  }
  function paintAll(opts = {}) { paintMain(opts); syncDetailAfterData(); }

  // ---- загрузка данных с ETag / 304
  async function loadOverview(opts = {}) {
    if (!S.moneyUnlocked) return; // не тянем финансовые данные, пока экран заблокирован
    const my = ++ovSeq;
    if (activeCtrl) activeCtrl.abort();
    activeCtrl = new AbortController();
    try {
      const res = await apiGet("money/overview", { signal: activeCtrl.signal, etag: opts.force ? "" : D.ovEtag });
      if (my !== ovSeq) return;
      if (res.notModified) {
        D.ovT = Date.now();
        $("stamp").textContent = DEMO ? "демо" : ago(D.ovT);
        return;
      }
      if (!validOv(res.data)) throw { kind: "http", message: "Бот вернул данные в старом формате — обновите бота." };
      D.ov = res.data; D.ovT = Date.now(); D.ovEtag = res.etag || ""; loadError = null;
      cacheSet(CK_OV, res.data);
      paintAll({ bg: true, anim: opts.anim });
      if (!D.an || Date.now() - D.anT > 60e3) setTimeout(() => loadAnalytics(false), 300);
    } catch (err) {
      if (my !== ovSeq || (err && err.kind === "abort")) return;
      if (validOv(D.ov)) { if (!opts.quiet) toast(errText(err, "Нет связи — показаны сохранённые данные")); }
      else { loadError = err; paintMain(); }
    }
  }
  async function loadAnalytics(force) {
    if (!S.moneyUnlocked) return;
    if (!force && D.an && Date.now() - D.anT < 60e3) return;
    const my = ++anSeq;
    try {
      const res = await apiGet("money/analytics", { etag: force ? "" : D.anEtag });
      if (my !== anSeq) return;
      if (res.notModified) { D.anT = Date.now(); return; }
      D.an = res.data; D.anT = Date.now(); D.anEtag = res.etag || ""; S.anError = false;
      cacheSet(CK_AN, res.data);
      if (S.tab === "analytics") paintMain({ bg: true });
    } catch (err) {
      if (my !== anSeq || (err && err.kind === "abort")) return;
      if (!D.an) { S.anError = true; if (S.tab === "analytics") paintMain({ bg: true }); }
    }
  }
  async function commit(path, body) {
    const res = await mutate(path, body);
    loadError = null;
    paintAll();
    if (S.tab === "analytics") loadAnalytics(true);
    return res;
  }

  function updateJournalList() {
    const box = $("jList");
    if (!box) return;
    box.innerHTML = renderJournalList();
    lastHtml = "";
  }

  // ---- биометрия / PIN
  function initBiometrics() {
    try {
      if (tg && tg.BiometricManager && !tg.BiometricManager.isInited) {
        tg.BiometricManager.init(() => { if (!S.moneyUnlocked) paintMain(); });
      }
    } catch (e) { /* ignore */ }
  }
  function unlockNow() { S.moneyUnlocked = true; S.pinBuffer = ""; S.pinError = false; paintMain({ anim: "fade" }); loadOverview({ quiet: true }); }
  function triggerBiometricAuth() {
    const bm = tg && tg.BiometricManager;
    if (bm && bm.isInited && bm.isBiometricAvailable) {
      const run = () => {
        S.bioScanning = true; paintMain();
        bm.authenticate({ reason: "Подтвердите вход в Финансы" }, (ok) => {
          S.bioScanning = false;
          if (ok) { haptic("success"); unlockNow(); }
          else { haptic("error"); toast("Введите PIN-код"); paintMain(); }
        });
      };
      if (!bm.isAccessGranted) bm.requestAccess({ reason: "Подтвердите вход в Финансы" }, (g) => { if (g) run(); else toast("Используйте PIN-код"); });
      else run();
      return;
    }
    if (!DEMO) { haptic("error"); toast("Введите PIN-код"); return; }
    if (S.bioScanning) return;
    S.bioScanning = true; paintMain();
    setTimeout(() => { S.bioScanning = false; haptic("success"); unlockNow(); }, 300);
  }

  // ---- отправка формы операции
  async function submitForm(btn) {
    const f = S.form;
    if (!f || f.busy) return;
    const amount = parseAmount(f.amount);
    if (!(amount > 0)) { toast("Введите сумму больше нуля"); return; }
    if (f.kind === "transfer" && (!f.account || f.account === f.to_account)) { toast("Выберите два разных счёта"); return; }
    const payload = { kind: f.kind, amount, currency: f.currency, account: f.account, description: f.desc.trim() };
    if (f.kind === "transfer") payload.to_account = f.to_account;
    else if (f.kind === "income" && f.opening) payload.opening = true;
    else if (f.category) payload.category = f.category;
    if (f.date) payload.date = f.date;

    f.busy = true; btn.disabled = true; btn.classList.add("busy");
    try {
      const res = await commit("money/tx", payload);
      let note = "";
      if (f.file && res.tx && res.tx.id) {
        try {
          const packed = await compressReceiptFile(f.file);
          const up = await post("money/receipt", { entry_id: res.tx.id, ...packed });
          if (up && up.receipt) {
            const target = findTx(res.tx.id);
            if (target) { target.receipts = [...(target.receipts || []), up.receipt]; cacheSet(CK_OV, D.ov); paintAll(); }
          }
          note = " · чек в очереди ☁️";
        } catch (e) { note = " · чек не загрузился, прикрепите из карточки"; }
      }
      if (f.kind !== "transfer") writePref("last_acc", f.account);
      if (S.form === f) { S.formOpen = false; S.form = null; renderSheets(); }
      const word = { expense: "Списание проведено", income: f.opening ? "Начальный остаток записан" : "Пополнение проведено", transfer: "Перевод выполнен" }[f.kind];
      toast(`${word} ✅${res.overdraft ? " · счёт ушёл в минус ⚠️" : ""}${note}`);
      haptic("success");
      if (res.warnings && res.warnings.length) setTimeout(() => toast(String(res.warnings[0]).slice(0, 160)), 3000);
    } catch (err) {
      f.busy = false; btn.disabled = false; btn.classList.remove("busy");
      toast(errText(err, "Не удалось сохранить")); haptic("error");
      updateFormHints();
    }
  }

  // ---- отправка tool-формы (Долг / Подписка / Лимит / Сверка)
  async function submitTool(btn) {
    const t = S.toolSheet;
    if (!t || t.busy) return;
    t.busy = true; btn.disabled = true; btn.classList.add("busy");
    try {
      if (t.kind === "debt") {
        const person = ($("tPerson") && $("tPerson").value || "").trim();
        const amount = parseAmount($("tAmount") && $("tAmount").value);
        if (!person || !(amount > 0)) throw new Error("Укажите имя и сумму больше нуля");
        await commit("money/debt", {
          direction: t.direction || "given", person, amount,
          currency: ($("tCur") && $("tCur").value) || "UZS",
          account: ($("tAcc") && $("tAcc").value) || null,
          due_date: ($("tDue") && $("tDue").value) || "",
          description: ($("tDesc") && $("tDesc").value || "").trim(),
        });
        toast(`Долг (${person}) записан ✅`);
      } else if (t.kind === "sub") {
        const title = ($("tTitle") && $("tTitle").value || "").trim();
        const amount = parseAmount($("tAmount") && $("tAmount").value);
        const day = Math.max(1, Math.min(31, parseInt(($("tDay") && $("tDay").value) || "1", 10) || 1));
        if (!title || !(amount > 0)) throw new Error("Укажите название и сумму");
        await commit("money/subscription", {
          title, amount, billing_day: day,
          currency: ($("tCur") && $("tCur").value) || "UZS",
          category: ($("tCat") && $("tCat").value) || "подписки",
        });
        toast(`Подписка «${title}» добавлена ✅`);
      } else if (t.kind === "budget") {
        const amount = parseAmount($("tAmount") && $("tAmount").value);
        if (!(amount > 0)) throw new Error("Укажите лимит больше нуля");
        await commit("money/budget", {
          amount, period: t.period || "month",
          currency: ($("tCur") && $("tCur").value) || "UZS",
          category: ($("tCat") && $("tCat").value) || null,
        });
        toast("Лимит сохранён 🎯");
      } else if (t.kind === "reconcile") {
        const actual = parseAmount($("tActual") && $("tActual").value);
        if (!Number.isFinite(actual)) throw new Error("Введите фактический остаток");
        const res = await commit("money/reconcile", { account: t.account, actual });
        toast(res.reconcile && res.reconcile.changed ? "Сверка проведена ⚖️" : "Баланс уже сходится ✅");
      }
      S.toolSheet = null; renderSheets(); haptic("success");
    } catch (err) {
      t.busy = false; btn.disabled = false; btn.classList.remove("busy");
      toast(errText(err, err.message || "Не удалось сохранить")); haptic("error");
    }
  }

  // ---- действия
  const actions = {
    tab: (el) => {
      const t = el.dataset.tab;
      if (S.tab === t) return;
      S.tab = t;
      if (t === "analytics") loadAnalytics(false);
      window.scrollTo(0, 0);
      paintMain({ anim: "fade" });
    },
    mperiod: (el) => { S.moneyPeriod = el.dataset.k; S.journalLimit = PAGE; writePref("period", S.moneyPeriod); paintMain(); },
    atab: (el) => { S.analyticsTab = el.dataset.k; if (el.dataset.k !== "debts") loadAnalytics(false); paintMain({ anim: "fade" }); },
    txfilter: (el) => { S.txFilter = el.dataset.k; S.journalLimit = PAGE; paintMain(); },
    accfilter: (el) => {
      S.accFilter = el.dataset.name || "";
      S.journalLimit = PAGE;
      if (S.accFilter && S.tab !== "journal") { S.tab = "journal"; S.txFilter = "all"; window.scrollTo(0, 0); }
      paintMain({ anim: "fade" });
    },
    morejournal: () => { S.journalLimit += PAGE; paintMain(); },
    togglestorno: () => { S.showStorno = !S.showStorno; S.journalLimit = PAGE; paintMain(); },

    // форма операции
    openform: (el) => { S.form = newForm(el.dataset.kind); S.formOpen = true; renderSheets(); setTimeout(() => { if (S.formOpen) focusAmount(); }, 220); },
    closeform: () => { S.formOpen = false; S.form = null; renderSheets(); },
    fkind: (el) => {
      const f = S.form, k = el.dataset.k;
      if (!f || f.kind === k) return;
      f.kind = k; f.opening = false;
      if (!(k === "income" ? incCats() : expCats()).includes(f.category)) f.category = "";
      const spend = spendAccounts().map((a) => a.name);
      if (k !== "transfer" && !spend.includes(f.account)) f.account = spend[0] || f.account;
      if (k === "transfer" && (!f.to_account || f.to_account === f.account)) f.to_account = accounts().map((a) => a.name).find((n) => n !== f.account) || "";
      renderSheets();
    },
    fquickamt: (el) => {
      if (!S.form) return;
      const cur = parseAmount(S.form.amount);
      const next = (Number.isFinite(cur) ? cur : 0) + Number(el.dataset.add || 0);
      S.form.amount = formatAmountInput(String(next));
      const inp = $("fAmount");
      if (inp) inp.value = S.form.amount;
      updateFormHints();
      haptic("light");
    },
    fmore: () => { if (S.form) { S.form.more = !S.form.more; renderSheets(); } },
    fsetacc: (el) => { if (S.form) { S.form.account = el.dataset.name; renderSheets(); } },
    fswap: () => { const f = S.form; if (!f) return; [f.account, f.to_account] = [f.to_account, f.account]; renderSheets(); },
    fsetcat: (el) => { if (S.form) { S.form.category = el.dataset.c || ""; renderSheets(); } },
    fopening: () => { if (S.form) { S.form.opening = !S.form.opening; renderSheets(); } },
    fsetdate: (el) => { if (S.form) { S.form.date = el.dataset.d || ""; renderSheets(); } },
    txsubmit: (el) => submitForm(el),

    // tool sheets
    opentool: (el) => {
      const kind = el.dataset.tool;
      const firstAcc = (accounts()[0] && accounts()[0].name) || "Карта";
      S.toolSheet = { kind, direction: "given", period: "month", account: firstAcc, currency: "UZS", billing_day: 1, category: kind === "sub" ? "подписки" : "", actual: "" };
      renderSheets();
    },
    closetool: () => { S.toolSheet = null; renderSheets(); },
    tdebtdir: (el) => { if (S.toolSheet) { S.toolSheet.direction = el.dataset.k; renderSheets(); } },
    tbudper: (el) => { if (S.toolSheet) { S.toolSheet.period = el.dataset.k; renderSheets(); } },
    trecacc: (el) => { if (S.toolSheet) { S.toolSheet.account = el.dataset.name; renderSheets(); } },
    toolsubmit: (el) => submitTool(el),

    // карточка операции
    txdetail: (el) => {
      const id = Number(el.dataset.id), tx = findTx(id);
      if (!tx) return;
      S.detailTxId = id; S.editTxId = null; S.voidConfirmId = null; S.detailSig = JSON.stringify(tx);
      renderSheets();
    },
    closedetail: () => { S.detailTxId = null; S.editTxId = null; S.voidConfirmId = null; renderSheets(); },
    txedit: (el) => { const id = Number(el.dataset.id); S.editTxId = S.editTxId === id ? null : id; S.voidConfirmId = null; renderSheets(); },
    txvoid: (el) => { const id = Number(el.dataset.id); S.voidConfirmId = S.voidConfirmId === id ? null : id; S.editTxId = null; renderSheets(); },
    txcorrect: async (el) => {
      const id = Number(el.dataset.id), tx = findTx(id);
      const catEl = $(`editCat_${id}`), accEl = $(`editAcc_${id}`);
      const body = { id };
      if (tx && catEl && catEl.value !== tx.category) body.category = catEl.value;
      if (tx && accEl && accEl.value !== tx.account) body.account = accEl.value;
      if (Object.keys(body).length === 1) { toast("Ничего не изменилось"); S.editTxId = null; renderSheets(); return; }
      el.disabled = true;
      try {
        await commit("money/tx/correct", body);
        S.editTxId = null; S.detailTxId = null; renderSheets();
        toast("Исправлено за 1 сторно ✅"); haptic("success");
      } catch (err) { toast(errText(err, "Не удалось исправить")); haptic("error"); }
      finally { el.disabled = false; }
    },
    txvoidgo: async (el) => {
      el.disabled = true;
      try {
        await commit("money/tx/void", { id: Number(el.dataset.id) });
        S.detailTxId = null; S.voidConfirmId = null; renderSheets();
        toast("Сторно проведено ↩︎"); haptic("success");
      } catch (err) { toast(errText(err, "Не удалось сделать сторно")); haptic("error"); }
      finally { el.disabled = false; }
    },

    // чеки
    attachreceipt: (el) => pickReceiptForEntry(Number(el.dataset.id)),
    openreceipt: async (el) => {
      const url = el.dataset.url;
      if (url && isSafeExternalUrl(url)) { tg && tg.openLink ? tg.openLink(url) : window.open(url, "_blank", "noopener"); return; }
      try {
        const res = await apiGet(`money/receipt/${Number(el.dataset.id)}`);
        const rec = res.data;
        if (rec && isSafeExternalUrl(rec.gdrive_url)) { tg && tg.openLink ? tg.openLink(rec.gdrive_url) : window.open(rec.gdrive_url, "_blank", "noopener"); }
        else if (rec) { S.receiptModal = rec; renderSheets(); }
      } catch (err) { toast("Не удалось открыть чек"); }
    },
    closereceipt: () => { S.receiptModal = null; renderSheets(); },
    sendreceipt: async (el) => {
      el.disabled = true;
      try { await post("money/receipt/send", { id: Number(el.dataset.id) }); toast("Чек отправлен в чат 📤"); haptic("success"); }
      catch (err) { toast(errText(err, "Ошибка отправки")); haptic("error"); }
      finally { el.disabled = false; }
    },
    armpicker: () => armFilePickerGuard(),

    // долги, подписки, лимиты
    debttoggle: (el) => { const id = Number(el.dataset.id); S.debtPayId = S.debtPayId === id ? null : id; paintMain(); },
    debtclose: async (el) => {
      const id = Number(el.dataset.id), amtEl = $(`debtAmt_${id}`), accEl = $(`debtAcc_${id}`);
      const val = amtEl ? parseFloat(amtEl.value) : NaN;
      el.disabled = true;
      try {
        await commit("money/debt/settle", { id, amount: val > 0 ? val : null, account: accEl ? accEl.value : null });
        S.debtPayId = null; paintMain();
        toast(`Возврат «${el.dataset.person}» проведён ✅`); haptic("success");
      } catch (err) { toast(errText(err, "Не удалось провести возврат")); haptic("error"); }
      finally { el.disabled = false; }
    },
    subtoggle: (el) => { const id = Number(el.dataset.id); S.subPayId = S.subPayId === id ? null : id; paintMain(); },
    subpay: async (el) => {
      const id = Number(el.dataset.id), accEl = $(`subAcc_${id}`);
      el.disabled = true;
      try {
        await commit("money/subscription/charge", { id, account: accEl ? accEl.value : null });
        S.subPayId = null; paintMain();
        toast(`Списание «${el.dataset.title}» проведено ✅`); haptic("success");
      } catch (err) { toast(errText(err, "Не удалось провести списание")); haptic("error"); }
      finally { el.disabled = false; }
    },
    subdel: async (el) => {
      el.disabled = true;
      try {
        await commit("money/subscription/delete", { id: Number(el.dataset.id) });
        toast(`Подписка «${el.dataset.title}» отключена`); haptic("success");
      } catch (err) { toast(errText(err, "Не удалось отключить подписку")); haptic("error"); }
      finally { el.disabled = false; }
    },
    budgetdel: async (el) => {
      el.disabled = true;
      try {
        await commit("money/budget/delete", { id: Number(el.dataset.id) });
        toast("Лимит удалён"); haptic("success");
      } catch (err) { toast(errText(err, "Не удалось удалить лимит")); haptic("error"); }
      finally { el.disabled = false; }
    },

    // PIN и настройки приватности
    bioauth: () => triggerBiometricAuth(),
    pinkey: async (el) => {
      if (S.pinBuffer.length >= 4) return;
      S.pinError = false;
      S.pinBuffer += String(el.dataset.digit || "");
      updatePinDots();
      if (S.pinBuffer.length !== 4) return;
      if (S.pinSetupMode) {
        try {
          await setSavedPin(S.pinBuffer);
          S.pinSetupMode = false; S.pinBuffer = ""; S.moneyUnlocked = true;
          haptic("success"); toast("PIN-код защищён и сохранён 🔐"); paintMain({ anim: "fade" }); renderSheets();
        } catch (err) {
          S.pinBuffer = ""; S.pinError = true; updatePinDots();
          toast(err.message || "Не удалось сохранить PIN");
        }
        return;
      }
      if (await checkSavedPin(S.pinBuffer)) { haptic("success"); unlockNow(); }
      else {
        S.pinError = true; haptic("error"); toast("Неверный PIN"); updatePinDots();
        setTimeout(() => { S.pinBuffer = ""; S.pinError = false; updatePinDots(); }, 400);
      }
    },
    pinback: () => { if (S.pinBuffer.length) { S.pinBuffer = S.pinBuffer.slice(0, -1); S.pinError = false; updatePinDots(); } },
    pinsetup: () => { S.pinSetupMode = true; S.pinBuffer = ""; S.pinError = false; paintMain({ anim: "fade" }); renderSheets(); },
    pincancel: () => { S.pinSetupMode = false; S.pinBuffer = ""; paintMain({ anim: "fade" }); renderSheets(); },
    togglelock: () => {
      const next = !isLockEnabled();
      if (next && !readPref("pinh", "")) { toast("Сначала задайте PIN-код"); actions.pinsetup(); return; }
      writePref("lock_mode", next ? "on" : "off");
      toast(next ? "Защита PIN включена 🔐" : "Мгновенный вход включён ⚡️");
      paintMain();
    },
    lockmin: (el) => { writePref("lock_min", el.dataset.m || "5"); paintMain(); },
    toggleblur: () => {
      const next = !isPrivacyBlurOn();
      writePref("privacy_blur", next ? "1" : "0");
      toast(next ? "Шторка размытия включена 🔒" : "Шторка размытия отключена");
      paintMain();
    },
    lockmoney: () => { S.moneyUnlocked = false; S.pinBuffer = ""; closeAllSheets(); toast("Заблокировано 🔒"); paintMain({ anim: "fade" }); },
    wipecache: () => {
      purgeCache(); D.ovEtag = ""; D.anEtag = "";
      toast("Локальный кэш очищен 🧹"); haptic("success");
    },
    hidebal: () => { S.hideBalances = !S.hideBalances; writePref("hide_bal", S.hideBalances ? "1" : "0"); paintMain(); if (S.formOpen || S.toolSheet) renderSheets(); },
    theme: () => {
      const nextLight = document.documentElement.dataset.theme !== "light";
      writePref("theme", nextLight ? "light" : "dark");
      applyTheme(nextLight);
      if (S.tab === "settings") paintMain();
    },
    refresh: () => { if (!refreshBtn.classList.contains("spin")) { loadOverview({ force: true }); if (S.tab === "analytics") loadAnalytics(true); } },
    retry: () => { loadError = null; paintMain(); loadOverview({ force: true }); },
    retryan: () => { S.anError = false; paintMain(); loadAnalytics(true); },
  };

  let _receiptTargetEntryId = null;
  function pickReceiptForEntry(entryId) {
    _receiptTargetEntryId = entryId;
    armFilePickerGuard();
    let inp = $("globalReceiptPicker");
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
        toast("Сохраняю чек…");
        try {
          const packed = await compressReceiptFile(file);
          const up = await post("money/receipt", { entry_id: eid, ...packed });
          if (up && up.receipt) {
            const target = findTx(eid);
            if (target) { target.receipts = [...(target.receipts || []), up.receipt]; cacheSet(CK_OV, D.ov); paintAll(); }
          }
          toast("Чек поставлен в очередь ☁️");
        } catch (err) { toast(errText(err, "Не удалось загрузить чек")); }
      });
    }
    inp.click();
  }

  // ---- события
  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-a]");
    if (!el || el.disabled) return;
    if (el.classList.contains("sheet-backdrop") && ev.target !== el) return;
    if (el.dataset.a !== "refresh") haptic(el.classList.contains("qa-btn") || el.classList.contains("num-key") ? "light" : undefined);
    const fn = actions[el.dataset.a];
    if (fn) fn(el, ev);
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") closeTopModal();
  });

  let searchDebounce = 0;
  function reformatAmount(el, targetObj, field) {
    const pos = el.selectionStart == null ? el.value.length : el.selectionStart;
    const before = el.value.slice(0, pos).replace(/[^\d.,]/g, "").length;
    const v = formatAmountInput(el.value);
    if (v !== el.value) {
      el.value = v;
      let seen = 0, np = 0;
      while (np < v.length && seen < before) { if (/[\d.]/.test(v[np])) seen++; np++; }
      try { el.setSelectionRange(np, np); } catch (e) { /* ignore */ }
    }
    targetObj[field] = el.value;
  }
  document.addEventListener("input", (ev) => {
    const t = ev.target;
    if (!t || !t.id) return;
    if (t.id === "txSearch") {
      S.txQuery = t.value; S.journalLimit = PAGE;
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(updateJournalList, 120);
    } else if (t.id === "fAmount" && S.form) { reformatAmount(t, S.form, "amount"); updateFormHints(); }
    else if (t.id === "fDesc" && S.form) S.form.desc = t.value;
    else if (t.id === "tAmount" && S.toolSheet) reformatAmount(t, S.toolSheet, "amount");
    else if (t.id === "tActual" && S.toolSheet) { reformatAmount(t, S.toolSheet, "actual"); renderSheets(); }
  });
  document.addEventListener("change", (ev) => {
    const t = ev.target;
    if (!t || !t.id || !S.form) return;
    if (t.id === "fCur") { S.form.currency = t.value; renderSheets(); }
    else if (t.id === "fFrom" || t.id === "fTo") {
      const f = S.form, other = t.id === "fFrom" ? "to_account" : "account", mine = t.id === "fFrom" ? "account" : "to_account";
      if (t.value === f[other]) f[other] = f[mine];
      f[mine] = t.value;
      renderSheets();
    }
    else if (t.id === "fDate") { S.form.date = !t.value || t.value === nowTk().iso ? "" : t.value; renderSheets(); }
    else if (t.id === "fFile") {
      releaseFilePickerGuard();
      S.form.file = (t.files && t.files[0]) || null;
      const lbl = $("fFileLabel");
      if (lbl) lbl.textContent = S.form.file ? `📎 ${S.form.file.name}` : "📎 Прикрепить чек (фото / PDF)";
    }
  });

  const flushDeferred = () => {
    if (!deferred || pressing || editingInMain()) return;
    const f = deferred; deferred = null; f();
  };
  document.addEventListener("pointerdown", () => { pressing = true; }, { passive: true, capture: true });
  ["pointerup", "pointercancel"].forEach((t) => document.addEventListener(t, () => { pressing = false; setTimeout(flushDeferred, 60); }, { passive: true, capture: true }));
  document.addEventListener("focusout", () => setTimeout(flushDeferred, 200));

  // Отметка времени и лёгкий ETag-поллинг раз в 60 с
  setInterval(() => { if (!document.hidden && D.ovT && !DEMO) $("stamp").textContent = ago(D.ovT); }, 30000);
  setInterval(() => {
    if (document.hidden || DEMO || !S.moneyUnlocked || S.pinSetupMode || S.formOpen || S.toolSheet || S.pickingFile) return;
    loadOverview({ quiet: true });
    if (S.tab === "analytics") loadAnalytics(false);
  }, 60000);

  if (tg) {
    try { tg.requestFullscreen && tg.requestFullscreen(); } catch (e) { /* ignore */ }
    tg.onEvent && tg.onEvent("themeChanged", setThemeFromEnv);
    tg.BackButton && tg.BackButton.onClick(closeTopModal);
  }

  // Старт: при включённом замке не показываем и не грузим данные до ввода PIN
  try { Object.keys(localStorage).filter((k) => k.startsWith(LS + "money/")).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* ignore */ }
  const c1 = cacheGet(CK_OV);
  if (c1 && validOv(c1.data)) { D.ov = c1.data; D.ovT = c1.t; }
  const c2 = cacheGet(CK_AN);
  if (c2 && c2.data && c2.data.audit) { D.an = c2.data; D.anT = 0; }
  renderTabsBar();
  initBiometrics();
  setThemeFromEnv();
  paintMain({ anim: "fade" });
  if (S.moneyUnlocked) loadOverview({ quiet: true });

  // Шторка размытия при сворачивании + автоблокировка по настраиваемому таймеру
  let lastHideAt = 0;
  window.addEventListener("blur", () => { if (isPrivacyBlurOn() && !S.pickingFile) document.body.classList.add("privacy-blur"); });
  window.addEventListener("focus", () => { document.body.classList.remove("privacy-blur"); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (S.pickingFile) return;
      if (isPrivacyBlurOn()) document.body.classList.add("privacy-blur");
      lastHideAt = Date.now();
      return;
    }
    document.body.classList.remove("privacy-blur");
    if (S.pickingFile) { releaseFilePickerGuard(); return; }
    if (isLockEnabled() && lastHideAt && Date.now() - lastHideAt > lockTimeoutMin() * 60e3) {
      S.moneyUnlocked = false; S.pinBuffer = "";
      closeAllSheets();
      paintMain({ anim: "fade" });
      return;
    }
    if (S.moneyUnlocked) {
      loadOverview({ quiet: true });
      if (S.tab === "analytics") loadAnalytics(false);
    }
  });
}

if (typeof module !== "undefined") {
  module.exports = {
    nowTk, S, D, esc, parseAmount, formatAmountInput, inPeriod, txMeta, applyOverview, validOv,
    isSafeImageDataUrl, isSafeExternalUrl,
    renderHome, renderJournal, renderJournalList, renderAnalytics, renderFinanceSettings, renderVaultGate, errorView,
    renderTxSheet, renderToolSheet, renderTxDetailSheet, sheetsHtml, newForm, accounts, journalFiltered, heroFor, PERIOD_IDS,
  };
}
