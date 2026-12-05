/* Лениво подгружаемый демо-режим (?demo=1): полностью повторяет API-контракт бота v5. */
(function (root) {
  "use strict";

  const pad = (n) => String(n).padStart(2, "0");
  const MON_ESSENTIAL = ["жильё", "продукты", "транспорт", "связь", "учёба", "здоровье"];
  const PERIOD_IDS = ["today", "week", "month", "year"];

  function createDemoApi(helpers) {
    const { nowTk, shiftDay, inPeriod } = helpers;
    const demoIso = (daysAgo, h, m) => `${shiftDay(nowTk().iso, -daysAgo)}T${pad(h)}:${pad(m)}:00+05:00`;

    const state = {
      seq: 200,
      open: { "Карта": 900000, "Наличные": 250000, "Сбережения": 200000 },
      accounts: [
        { id: 1, code: "1010", name: "Карта", icon: "💳" },
        { id: 2, code: "1020", name: "Наличные", icon: "💵" },
        { id: 3, code: "1030", name: "Сбережения", icon: "🔒" },
      ],
      entries: [
        { id: 110, kind: "expense", amount: 68000, category: "продукты", account: "Карта", description: "Корзинка (молоко, фрукты)", created_at: demoIso(0, 12, 40) },
        { id: 109, kind: "expense", amount: 24000, category: "транспорт", account: "Карта", description: "Yandex Go до университета", created_at: demoIso(0, 8, 10) },
        { id: 108, kind: "expense", amount: 42000, category: "еда", account: "Наличные", description: "Обед с однокурсниками", created_at: demoIso(1, 13, 30) },
        { id: 107, kind: "transfer", amount: 200000, account: "Карта", to_account: "Наличные", description: "Снял в банкомате", created_at: demoIso(2, 18, 5) },
        { id: 106, kind: "income", amount: 850000, category: "стипендия", account: "Карта", description: "Стипендия", created_at: demoIso(3, 16, 15) },
        { id: 105, kind: "expense", amount: 257000, category: "подписки", account: "Карта", description: "ChatGPT Plus [20 USD]", created_at: demoIso(6, 19, 0), orig_amount: 20, orig_currency: "USD", fx_rate: 12850 },
        { id: 104, kind: "expense", amount: 195000, category: "продукты", account: "Карта", description: "Закупка в Makro", created_at: demoIso(9, 18, 20) },
        { id: 103, kind: "expense", amount: 90000, category: "развлечения", account: "Карта", description: "Кино", created_at: demoIso(40, 20, 0) },
      ],
      debts: [
        { id: 1, person: "Алишер", amount: 120000, direction: "given", description: "Билеты и обед", due_date: "2026-12-05" },
        { id: 2, person: "Сардор", amount: 45000, direction: "taken", description: "Такси вечером", due_date: "2026-12-01" },
      ],
      subs: [
        { id: 1, title: "Beeline + Интернет", amount: 85000, currency: "UZS", category: "связь", billing_day: 1, last_charged_at: null },
        { id: 2, title: "Google AI Pro", amount: 25000, currency: "UZS", category: "подписки", billing_day: 24, last_charged_at: null },
      ],
      budgets: [
        { id: 1, category: null, amount_limit: 2000000, currency: "UZS", period: "month" },
        { id: 2, category: "продукты", amount_limit: 600000, currency: "UZS", period: "month" },
      ],
    };

    function buildOverview() {
      const live = state.entries.filter((e) => !e.is_reversed && e.kind !== "storno");
      const accs = state.accounts.map((a) => {
        let b = state.open[a.name] || 0, used = false;
        for (const e of live) {
          if (e.account === a.name || e.to_account === a.name) used = true;
          if (e.kind === "expense" && e.account === a.name) b -= e.amount;
          if (e.kind === "income" && e.account === a.name) b += e.amount;
          if (e.kind === "adjust" && e.account === a.name) b += (e.delta || 0);
          if (e.kind === "transfer") { if (e.account === a.name) b -= e.amount; if (e.to_account === a.name) b += e.amount; }
        }
        return { ...a, kind: "asset", is_liquid: true, balance: b, used };
      });
      const total = accs.reduce((s, a) => s + a.balance, 0);
      const rec = state.debts.filter((d) => d.direction === "given").reduce((s, d) => s + d.amount, 0);
      const pay = state.debts.filter((d) => d.direction === "taken").reduce((s, d) => s + d.amount, 0);
      const tk = nowTk();
      const periods = {};
      for (const p of PERIOD_IDS) {
        const inP = live.filter((e) => inPeriod(e, p, tk));
        const byCat = {};
        let exp = 0, inc = 0;
        for (const e of inP) {
          if (e.kind === "expense") { exp += e.amount; (byCat[e.category] = byCat[e.category] || [0, 0]); byCat[e.category][0] += e.amount; byCat[e.category][1] += 1; }
          if (e.kind === "income") inc += e.amount;
        }
        const days = { today: 1, week: 7, month: Math.max(1, +tk.iso.slice(8, 10)), year: 300 }[p];
        const mBudget = state.budgets.find((b) => b.period === "month" && !b.category);
        const safeDaily = p === "month" && mBudget && mBudget.amount_limit > exp ? (mBudget.amount_limit - exp) / Math.max(1, 31 - +tk.iso.slice(8, 10)) : null;
        periods[p] = {
          period: p, title: { today: "сегодня", week: "за неделю", month: "за текущий месяц", year: "за текущий год" }[p],
          expense: exp, income: inc, per_day: exp / days, projected_month: p === "month" ? (exp / days) * 30 : null,
          safe_daily: safeDaily, month_budget: mBudget ? mBudget.amount_limit : null, previous: p === "week" ? 400000 : null,
          expense_by_category: Object.entries(byCat).map(([k, [a, n]]) => [k, a, n]).sort((x, y) => y[1] - x[1]),
        };
      }
      const budgetsOut = state.budgets.map((b) => {
        const pKey = b.period === "day" ? "today" : b.period;
        const inP = live.filter((e) => e.kind === "expense" && inPeriod(e, pKey, tk) && (!b.category || e.category === b.category));
        const spent = inP.reduce((s, e) => s + e.amount, 0);
        return { ...b, spent, remaining: Math.max(0, b.amount_limit - spent), pct: b.amount_limit ? Math.round((spent / b.amount_limit) * 1000) / 10 : 0 };
      });
      const recent = state.entries.slice().sort((a, b) => (a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : b.id - a.id)).map((e) => ({
        currency: "UZS", entry_type: e.kind, receipts: [], merchant: null,
        posting: e.kind === "transfer" ? `Дт ${e.to_account} ← Кт ${e.account}` : "",
        delta: e.delta != null ? e.delta : (e.kind === "income" ? e.amount : -e.amount),
        is_reversed: false, reversed_by_id: null, orig_currency: "UZS", ...e,
      }));
      const g = (n) => (accs.find((a) => a.name === n) || {}).balance || 0;
      return {
        balances: {
          accounts: accs, total, receivable: rec, payable: pay, net_worth: total + rec - pay,
          bank: { total: g("Карта") + g("Сбережения"), card: g("Карта"), savings: g("Сбережения") },
          spendable: g("Карта") + g("Наличные"),
        },
        periods, recent, debts: state.debts, subscriptions: state.subs, budgets: budgetsOut,
        receipt_queue: { pending: 0, uploaded: 2, failed: 0 },
        meta: {
          expense_categories: ["продукты", "еда", "транспорт", "связь", "покупки", "развлечения", "здоровье", "жильё", "учёба", "подписки", "подарки", "другое"],
          income_categories: ["стипендия", "родители", "зарплата", "подработка", "подарок", "возврат", "другое"],
        },
      };
    }

    function buildAnalytics() {
      const tk = nowTk(), audit = {}, osv = {};
      const live = state.entries.filter((e) => !e.is_reversed && e.kind !== "storno");
      for (const p of PERIOD_IDS) {
        const exps = live.filter((e) => e.kind === "expense" && inPeriod(e, p, tk));
        const tot = exps.reduce((s, e) => s + e.amount, 0);
        const ess = exps.filter((e) => MON_ESSENTIAL.includes(e.category)).reduce((s, e) => s + e.amount, 0);
        const inc = live.filter((e) => e.kind === "income" && inPeriod(e, p, tk)).reduce((s, e) => s + e.amount, 0);
        const pc = (x) => (tot ? Math.round((x / tot) * 1000) / 10 : 0);
        audit[p] = {
          total_expense: tot, total_income: inc, savings_rate_pct: inc ? Math.round(((inc - tot) / inc) * 1000) / 10 : null,
          groups: { essential: { total: ess, share_pct: pc(ess) }, discretionary: { total: tot - ess, share_pct: pc(tot - ess) }, leakage: { total: 0, share_pct: 0 } },
          top_merchants: exps.slice(0, 5).map((e) => ({ label: e.description, total: e.amount, count: 1, avg_check: e.amount })),
          small_tickets: { threshold_uzs: 35000, total: exps.filter((e) => e.amount <= 35000).reduce((s, e) => s + e.amount, 0), count: exps.filter((e) => e.amount <= 35000).length },
          peak_days: [], anomalies: [],
        };
        const rows = state.accounts.map((a, i) => ({ code: String(1010 + i * 10), name: a.name, debit_turn: 100000 * (i + 1), credit_turn: 50000 * (i + 1), closing_bal: 50000 * (i + 1) }));
        osv[p] = { rows, total_debit: 600000, total_credit: 600000, balanced: true };
      }
      return { audit, osv };
    }

    return function demoApi(path, method, body) {
      const wait = (v) => new Promise((r) => setTimeout(() => r(v), 25));
      const fail = (message) => Promise.reject({ kind: "http", message });
      if (method === "GET") {
        if (path === "money/overview") return wait(buildOverview());
        if (path === "money/analytics") return wait(buildAnalytics());
        return wait({});
      }
      const done = (extra = {}) => wait({ ok: true, ...extra, overview: buildOverview() });
      const fx = { UZS: 1, USD: 12850, EUR: 13800, RUB: 132 };
      if (path === "money/tx") {
        const amt = Math.round((+body.amount || 0) * (fx[body.currency] || 1));
        if (!(amt > 0)) return fail("Сумма должна быть больше нуля.");
        if (body.kind === "transfer" && (!body.to_account || body.to_account === body.account)) return fail("Для перевода нужны два разных счёта.");
        const day = body.date || nowTk().iso;
        const e = {
          id: ++state.seq, kind: body.opening ? "income" : body.kind, amount: amt, account: body.account || "Карта",
          to_account: body.kind === "transfer" ? body.to_account : null,
          category: body.kind === "transfer" ? null : (body.opening ? "начальный остаток" : (body.category || "другое")),
          description: body.description || "",
          created_at: `${day}T${day === nowTk().iso ? pad(Math.floor(nowTk().min / 60)) + ":" + pad(nowTk().min % 60) : "12:00"}:00+05:00`,
          orig_amount: body.currency !== "UZS" ? body.amount : null, orig_currency: body.currency || "UZS",
        };
        state.entries.push(e);
        return done({ tx: e, overdraft: false, warnings: [] });
      }
      if (path === "money/tx/void") {
        const e = state.entries.find((x) => x.id === body.id);
        if (!e || e.is_reversed) return fail("Операция уже сторнирована.");
        e.is_reversed = true;
        const st = { ...e, id: ++state.seq, kind: "storno", is_reversed: false, description: `Сторно #${e.id}` };
        e.reversed_by_id = st.id; state.entries.push(st);
        return done({ tx: e, storno_tx: st });
      }
      if (path === "money/tx/correct") {
        const e = state.entries.find((x) => x.id === body.id);
        if (!e) return fail("Операция не найдена.");
        if (body.category) e.category = body.category;
        if (body.account) e.account = body.account;
        return done({ tx: e, unchanged: false });
      }
      if (path === "money/debt") {
        const amt = Math.round((+body.amount || 0) * (fx[body.currency] || 1));
        if (!(amt > 0) || !body.person) return fail("Укажите имя и сумму.");
        const d = { id: ++state.seq, person: body.person, amount: amt, direction: body.direction || "given", description: body.description || "", due_date: body.due_date || null };
        state.debts.push(d);
        return done({ debt: d });
      }
      if (path === "money/debt/settle") {
        const d = state.debts.find((x) => x.id === body.id);
        if (!d) return fail("Долг не найден.");
        const pay = body.amount || d.amount;
        d.amount -= pay;
        if (d.amount <= 0) state.debts = state.debts.filter((x) => x !== d);
        return done({ debt: { remaining: Math.max(0, d.amount) } });
      }
      if (path === "money/subscription") {
        const s = { id: ++state.seq, title: body.title, amount: +body.amount, currency: body.currency || "UZS", category: body.category || "подписки", billing_day: +body.billing_day || 1, last_charged_at: null };
        state.subs.push(s);
        return done({ subscription: s });
      }
      if (path === "money/subscription/delete") {
        state.subs = state.subs.filter((x) => x.id !== body.id);
        return done({ deleted: { id: body.id } });
      }
      if (path === "money/subscription/charge") {
        const s = state.subs.find((x) => x.id === body.id);
        if (!s) return fail("Подписка не найдена.");
        s.last_charged_at = `${nowTk().iso}T10:00:00+05:00`;
        return demoApi("money/tx", "POST", { kind: "expense", amount: s.amount, currency: s.currency, category: s.category, account: body.account, description: `Подписка: ${s.title}` });
      }
      if (path === "money/budget") {
        const amt = Math.round((+body.amount || 0) * (fx[body.currency] || 1));
        state.budgets = state.budgets.filter((b) => !(b.period === (body.period || "month") && (b.category || "") === (body.category || "")));
        const b = { id: ++state.seq, category: body.category || null, amount_limit: amt, currency: "UZS", period: body.period || "month" };
        state.budgets.push(b);
        return done({ budget: b });
      }
      if (path === "money/budget/delete") {
        state.budgets = state.budgets.filter((b) => b.id !== body.id);
        return done({ deleted: { id: body.id } });
      }
      if (path === "money/reconcile") {
        const ov = buildOverview();
        const acc = ov.balances.accounts.find((a) => a.name === body.account);
        if (!acc) return fail("Счёт не найден.");
        const diff = Math.round(+body.actual) - acc.balance;
        if (diff !== 0) {
          state.entries.push({ id: ++state.seq, kind: "adjust", amount: Math.abs(diff), delta: diff, account: acc.name, category: "сверка", description: `Сверка (${acc.name})`, created_at: demoIso(0, 12, 0) });
        }
        return done({ reconcile: { changed: diff !== 0, diff } });
      }
      return done();
    };
  }

  root.__CREATE_DEMO_API__ = createDemoApi;
  if (typeof module !== "undefined") module.exports = { createDemoApi };
})(typeof window !== "undefined" ? window : globalThis);
