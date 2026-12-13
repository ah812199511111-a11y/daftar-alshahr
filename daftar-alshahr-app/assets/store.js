/* ===== دفتر الشهر — طبقة النسخة =====
   كل حاجة بتتحفظ في localStorage على الجهاز نفسه. مفيش سيرفر ومفيش حساب.
   أي حساب (رصيد، متبقي، أقساط، ميزانية) بيتحسب من السجلات نفسها، مش مخزّن. */
(function () {
  'use strict';

  var CFG = window.CFG;
  var KEY = CFG.storageKey;

  /* ---------------- أدوات عامة ---------------- */
  function uid(p) { return (p || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO() { return iso(new Date()); }
  function ymOf(d) { return String(d || '').slice(0, 7); }
  function nowYM() { return todayISO().slice(0, 7); }
  function prevYM(ym) { var p = ym.split('-'); var d = new Date(+p[0], +p[1] - 2, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function nextYM(ym) { var p = ym.split('-'); var d = new Date(+p[0], +p[1], 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function daysInMonth(y, m) { return new Date(y, m, 0).getDate(); }
  function clampDate(y, m, d) { return y + '-' + pad(m) + '-' + pad(Math.min(d, daysInMonth(y, m))); }

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  var MONTHS_SHORT = ['ينا', 'فبر', 'مار', 'أبر', 'ماي', 'يون', 'يول', 'أغس', 'ست', 'أكت', 'نوف', 'ديس'];
  function monthName(ym) { var p = ym.split('-'); return MONTHS[+p[1] - 1] + ' ' + p[0]; }
  function monthShort(ym) { var p = ym.split('-'); return MONTHS_SHORT[+p[1] - 1]; }

  function fmt(n) {
    n = Math.round((+n || 0) * 100) / 100;
    return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  function money(n) { return fmt(n) + ' ' + (state.settings.currency || 'ج.م'); }
  function signed(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n)); }

  /* حساب المبلغ: يقبل 1200+300 و 1500*2 و (200+50)/2 */
  function parseAmount(v) {
    if (typeof v === 'number') return v;
    var s = String(v == null ? '' : v)
      .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); })
      .replace(/[×xX]/g, '*').replace(/÷/g, '/').replace(/[،,\s]/g, '');
    if (!s) return 0;
    if (!/^[-+*/().0-9]+$/.test(s)) return NaN;
    try { var r = Function('"use strict";return (' + s + ')')(); return isFinite(r) ? Math.round(r * 100) / 100 : NaN; }
    catch (e) { return NaN; }
  }

  /* ---------------- الفئات ---------------- */
  var CATS = [
    { id: 'home', name: 'سكن', emoji: '🏠', color: '#2f8f83', need: 'need' },
    { id: 'food', name: 'أكل وشرب', emoji: '🍽️', color: '#b5705a', need: 'need' },
    { id: 'bills', name: 'فواتير', emoji: '💡', color: '#6e9b7e', need: 'need' },
    { id: 'transport', name: 'مواصلات', emoji: '🚗', color: '#6e8b9b', need: 'need' },
    { id: 'health', name: 'صحة', emoji: '💊', color: '#8a7597', need: 'need' },
    { id: 'net', name: 'إنترنت', emoji: '📶', color: '#7fa0a8', need: 'need' },
    { id: 'edu', name: 'تعليم', emoji: '📚', color: '#7089a8', need: 'normal' },
    { id: 'clothes', name: 'ملابس', emoji: '👕', color: '#b0808f', need: 'normal' },
    { id: 'fun', name: 'ترفيه', emoji: '🎬', color: '#a9946a', need: 'extra' },
    { id: 'gifts', name: 'هدايا', emoji: '🎁', color: '#8f7fa8', need: 'normal' },
    { id: 'other', name: 'أخرى', emoji: '📦', color: '#8c8c86', need: 'normal' }
  ];
  var NEED = { need: { label: 'ضروري', color: '#15803d' }, normal: { label: 'عادي', color: '#6e8b9b' }, extra: { label: 'غير ضروري', color: '#b5705a' } };


  /* ألوان الفئات بتتبع الثيم: نفس الدرجات، بس أوضح في الليلي */
  var CAT_PAL = {
    light: { home: '#2f8f83', food: '#b5705a', bills: '#6e9b7e', transport: '#6e8b9b', health: '#8a7597', net: '#7fa0a8', edu: '#7089a8', clothes: '#b0808f', fun: '#a9946a', gifts: '#8f7fa8', other: '#8c8c86' },
    night: { home: '#4dc0b0', food: '#d08b72', bills: '#8fc4a2', transport: '#8aa8bd', health: '#a892b8', net: '#93bcc4', edu: '#8fa6c6', clothes: '#c99cb0', fun: '#c6b183', gifts: '#a894c4', other: '#a3a39c' }
  };
  function applyCatPalette(theme) {
    var pal = CAT_PAL[theme === 'night' ? 'night' : 'light'];
    state.cats.forEach(function (c) { if (pal[c.id]) c.color = pal[c.id]; });
    save();
  }

  function blank() {
    return {
      v: 1,
      settings: {
        salary: 0, salaryDay: 1, currency: CFG.currencyDefault, accent: 'gold',
        carryOver: false, budgetsOn: true, hide: false, pinHash: null,
        name: '', onboarded: false, pinSalt: null, bioId: null, theme: 'light',
        notifLoans: false, loansTime: '09:00', notifDaily: false, dailyTime: '21:00',
        seeded: false
      },
      cats: CATS.map(function (c) { return { id: c.id, name: c.name, emoji: c.emoji, color: c.color, need: c.need, budget: 0 }; }),
      wallets: [
        { id: 'w-cash', name: 'كاش', emoji: '💵', opening: 0 },
        { id: 'w-bank', name: 'البنك', emoji: '🏦', opening: 0 }
      ],
      expenses: [], transactions: [], loans: [], extra: [], shopping: [],
      installments: [], bankTx: [], transfers: [], recurring: [], goals: [],
      zakat: { cash: 0, gold: 0, karat: 21, price: 0, other: 0 }
    };
  }

  var state = blank();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var d = JSON.parse(raw);
        /* أي حالة قديمة من غير إعداد أول (زي بيانات العرض القديمة) بتتبرأ: نبدأ نضيف من الأول */
        if (!d || !d.settings || d.settings.onboarded !== true) { state = blank(); return state; }
        state = merge(blank(), d);
      }
    } catch (e) { console.warn('load failed', e); }
    return state;
  }
  function merge(base, d) {
    Object.keys(d || {}).forEach(function (k) {
      if (Array.isArray(d[k])) base[k] = d[k];
      else if (d[k] && typeof d[k] === 'object') base[k] = merge(base[k] || {}, d[k]);
      else base[k] = d[k];
    });
    if (!base.cats || !base.cats.length) base.cats = blank().cats;
    if (!base.wallets || !base.wallets.length) base.wallets = blank().wallets;
    return base;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { console.warn('save failed', e); }
  }
  function reset() { state = blank(); save(); }

  /* ---------------- إضافة/عدّل/امسح ---------------- */
  function upsert(list, obj) {
    if (!obj.id) obj.id = uid(list === state.expenses ? 'ex' : 'it');
    var i = -1;
    for (var k = 0; k < list.length; k++) if (list[k].id === obj.id) { i = k; break; }
    if (i >= 0) list[i] = Object.assign({}, list[i], obj); else list.push(obj);
    save();
    return obj;
  }
  function remove(list, id) {
    for (var k = 0; k < list.length; k++) if (list[k].id === id) { list.splice(k, 1); break; }
    save();
  }
  function cat(id) {
    for (var k = 0; k < state.cats.length; k++) if (state.cats[k].id === id) return state.cats[k];
    return state.cats[state.cats.length - 1];
  }
  function wallet(id) {
    for (var k = 0; k < state.wallets.length; k++) if (state.wallets[k].id === id) return state.wallets[k];
    return state.wallets[0];
  }

  /* ---------------- الحسابات ---------------- */
  function extraAmt(e) { return Math.round(((+e.hours || 0) * (+e.rate || 0)) * 100) / 100; }

  function summary(ym, noCarry) {
    var s = state.settings, salary = +s.salary || 0;
    var expTotal = 0, bonus = 0, expCount = 0;
    state.expenses.forEach(function (e) {
      if (ymOf(e.date) !== ym) return;
      if (e.kind === 'bonus') bonus += +e.amount || 0;
      else { expTotal += +e.amount || 0; expCount++; }
    });
    var extraTotal = 0, extraHours = 0;
    state.extra.forEach(function (x) { if (ymOf(x.date) === ym) { extraTotal += extraAmt(x); extraHours += +x.hours || 0; } });
    var collected = 0, cost = 0, pending = 0, deals = 0;
    state.transactions.forEach(function (t) {
      if (ymOf(t.date) !== ym) return;
      var c = +t.collected || 0;
      if (c > 0) { collected += c; cost += +t.cost || 0; deals++; }
      else pending += +t.cost || 0;
    });
    var profit = collected - cost;
    var shop = 0, shopCount = 0;
    state.shopping.forEach(function (x) { if (ymOf(x.date) === ym) { shop += +x.price || 0; shopCount++; } });
    var instDue = 0;
    state.installments.forEach(function (i) { if (i.active !== false) instDue += +i.monthly || 0; });
    var carry = 0;
    if (s.carryOver && !noCarry) {
      var p = summary(prevYM(ym), true);
      carry = Math.max(0, p.remaining);
    }
    var remaining = salary + bonus + extraTotal + profit - expTotal - instDue + carry;
    return {
      ym: ym, salary: salary, bonus: bonus, expTotal: expTotal, expCount: expCount,
      extraTotal: extraTotal, extraHours: extraHours, dealsCollected: collected, dealsCost: cost,
      dealsPending: pending, deals: deals, profit: profit, shop: shop, shopCount: shopCount,
      instDue: instDue, carry: carry, remaining: remaining
    };
  }

  function catTotals(ym) {
    var map = {};
    state.expenses.forEach(function (e) {
      if (e.kind === 'bonus' || ymOf(e.date) !== ym) return;
      if (e.split && e.split.length) {
        e.split.forEach(function (sp) { map[sp.cat] = (map[sp.cat] || 0) + (+sp.amount || 0); });
      } else {
        map[e.cat] = (map[e.cat] || 0) + (+e.amount || 0);
      }
    });
    return map;
  }

  function catRows(ym) {
    var map = catTotals(ym);
    var rows = state.cats.map(function (c) { return { cat: c, spent: map[c.id] || 0 }; })
      .filter(function (r) { return r.spent > 0; })
      .sort(function (a, b) { return b.spent - a.spent; });
    return rows;
  }

  function needTotals(ym) {
    var out = { need: 0, normal: 0, extra: 0 };
    var map = catTotals(ym);
    Object.keys(map).forEach(function (id) { var c = cat(id); out[c.need] = (out[c.need] || 0) + map[id]; });
    return out;
  }

  function budgetRows(ym) {
    var map = catTotals(ym);
    return state.cats.map(function (c) {
      var spent = map[c.id] || 0, budget = +c.budget || 0;
      var pct = budget > 0 ? spent / budget : 0;
      return { cat: c, spent: spent, budget: budget, pct: pct, state: budget > 0 ? (pct > 1 ? 'over' : pct >= 0.8 ? 'warn' : 'ok') : 'none' };
    }).filter(function (r) { return r.budget > 0 || r.spent > 0; })
      .sort(function (a, b) { return (b.budget > 0 ? b.pct : -1) - (a.budget > 0 ? a.pct : -1); });
  }

  function compareRows(ym) {
    var cur = catTotals(ym), prev = catTotals(prevYM(ym));
    var ids = {};
    Object.keys(cur).forEach(function (k) { ids[k] = 1; });
    Object.keys(prev).forEach(function (k) { ids[k] = 1; });
    var rows = Object.keys(ids).map(function (id) {
      var c = cat(id), a = cur[id] || 0, b = prev[id] || 0;
      return { cat: c, cur: a, prev: b, diff: a - b, pct: b > 0 ? (a - b) / b : (a > 0 ? 1 : 0) };
    }).filter(function (r) { return r.cur > 0 || r.prev > 0; });
    rows.sort(function (x, y) { return y.diff - x.diff; });
    return rows;
  }

  function itemRows(ym) {
    var map = {};
    state.expenses.forEach(function (e) {
      if (e.kind === 'bonus' || ymOf(e.date) !== ym) return;
      var n = (e.item || '').trim();
      if (!n) return;
      if (!map[n]) map[n] = { name: n, count: 0, total: 0 };
      map[n].count++; map[n].total += +e.amount || 0;
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return b.count - a.count || b.total - a.total; });
  }
  function itemSuggestions() {
    var seen = {};
    state.expenses.forEach(function (e) { var n = (e.item || '').trim(); if (n) seen[n] = 1; });
    return Object.keys(seen).slice(0, 60);
  }

  function monthsWithData() {
    var seen = {};
    function add(d) { var y = ymOf(d); if (y) seen[y] = 1; }
    state.expenses.forEach(function (e) { add(e.date); });
    state.extra.forEach(function (e) { add(e.date); });
    state.shopping.forEach(function (e) { add(e.date); });
    state.transactions.forEach(function (e) { add(e.date); });
    state.bankTx.forEach(function (e) { add(e.date); });
    seen[nowYM()] = 1;
    return Object.keys(seen).sort().reverse();
  }

  function walletBalance(id) {
    var w = wallet(id), b = +w.opening || 0;
    state.bankTx.forEach(function (t) {
      if (t.wallet !== id) return;
      b += t.kind === 'withdraw' ? -(+t.amount || 0) : (+t.amount || 0);
    });
    state.transfers.forEach(function (t) {
      if (t.from === id) b -= +t.amount || 0;
      if (t.to === id) b += +t.amount || 0;
    });
    state.expenses.forEach(function (e) {
      if (e.wallet !== id) return;
      b += e.kind === 'bonus' ? (+e.amount || 0) : -(+e.amount || 0);
    });
    state.shopping.forEach(function (e) { if (e.wallet === id) b -= +e.price || 0; });
    state.extra.forEach(function (e) { if (e.wallet === id) b += extraAmt(e); });
    state.transactions.forEach(function (t) {
      if (t.wallet !== id) return;
      b -= +t.cost || 0; b += +t.collected || 0;
    });
    return Math.round(b * 100) / 100;
  }

  function instInfo(i) {
    var total = +i.total || 0, monthly = +i.monthly || 0, months = +i.months || (monthly > 0 ? Math.ceil(total / monthly) : 0);
    var paid = Math.min(+i.paidMonths || 0, months);
    var paidAmt = Math.min(total, Math.round(monthly * paid * 100) / 100);
    var left = Math.max(0, months - paid);
    var remaining = Math.max(0, Math.round((total - paidAmt) * 100) / 100);
    var start = i.startDate || todayISO();
    var sp = start.split('-');
    var freeYM = nextNMonths(ymOf(start), left);
    var freeDate = clampDate(+freeYM.split('-')[0], +freeYM.split('-')[1], +i.day || +sp[2] || 1);
    var dueDate = clampDate(+sp[0], +sp[1], +i.day || +sp[2] || 1);
    var nextDue = nextDueDate(start, paid, +i.day || +sp[2] || 1);
    var late = left > 0 && nextDue < todayISO();
    return {
      total: total, monthly: monthly, months: months, paid: paid, paidAmt: paidAmt, left: left,
      remaining: remaining, freeDate: freeDate, nextDue: nextDue, late: late,
      pct: total > 0 ? paidAmt / total : 0
    };
  }
  function nextNMonths(ym, n) {
    var cur = ym;
    for (var k = 0; k < n; k++) cur = nextYM(cur);
    return cur;
  }
  function nextDueDate(start, paid, day) {
    var ym = ymOf(start);
    for (var k = 0; k < paid; k++) ym = nextYM(ym);
    return clampDate(+ym.split('-')[0], +ym.split('-')[1], day);
  }

  function goalInfo(g) {
    var target = +g.target || 0, saved = +g.saved || 0;
    var pct = target > 0 ? saved / target : 0;
    var daysLeft = g.deadline ? Math.ceil((new Date(g.deadline + 'T00:00:00') - new Date(todayISO() + 'T00:00:00')) / 86400000) : null;
    var perMonth = null;
    if (daysLeft && daysLeft > 0) perMonth = Math.max(0, (target - saved)) / Math.max(1, Math.ceil(daysLeft / 30));
    return { target: target, saved: saved, pct: pct, left: Math.max(0, target - saved), daysLeft: daysLeft, perMonth: perMonth };
  }

  function zakatInfo() {
    var z = state.zakat || {};
    var price = +z.price || 0, cash = +z.cash || 0, other = +z.other || 0;
    var factor = { 24: 1, 21: 0.875, 18: 0.75, 14: 0.583 }[+z.karat || 21] || 0.875;
    var goldValue = (+z.gold || 0) * factor * price;
    var total = cash + other + goldValue;
    var nisab = 85 * price;
    var due = price > 0 && total >= nisab;
    return { cash: cash, other: other, goldValue: goldValue, total: total, nisab: nisab, due: due, amount: due ? total * 0.025 : 0, price: price, karat: +z.karat || 21, factor: factor };
  }

  /* ---------------- المتكرر ---------------- */
  function stepDate(d, every) {
    var p = d.split('-'), y = +p[0], m = +p[1], day = +p[2];
    if (every === 'weekly') { var nd = new Date(y, m - 1, day + 7); return iso(nd); }
    if (every === 'yearly') { return clampDate(y + 1, m, day); }
    var nm = m + 1, ny = y;
    if (nm > 12) { nm = 1; ny++; }
    return clampDate(ny, nm, day);
  }

  function runRecurring() {
    var t = todayISO(), changed = false;
    state.recurring.forEach(function (r) {
      if (r.active === false) return;
      var next = r.next || r.start || t;
      var guard = 0;
      while (next <= t && (!r.endDate || next <= r.endDate) && guard++ < 80) {
        applyRule(r, next);
        next = stepDate(next, r.every || 'monthly');
        changed = true;
      }
      if (r.next !== next) { r.next = next; changed = true; }
    });
    if (changed) save();
  }
  function applyRule(r, date) {
    var tpl = r.tpl || {};
    if (r.type === 'expense') {
      state.expenses.push({ id: uid('ex'), date: date, title: tpl.title || 'مصروف متكرر', amount: +tpl.amount || 0, cat: tpl.cat || 'other', kind: 'expense', need: tpl.need || cat(tpl.cat || 'other').need, item: tpl.item || '', wallet: tpl.wallet || 'w-cash', note: (tpl.note || '') + ' (متكرر)', rule: r.id });
    } else if (r.type === 'shopping') {
      state.shopping.push({ id: uid('sh'), date: date, item: tpl.item || tpl.title || 'مشتريات متكررة', price: +tpl.amount || 0, cat: tpl.cat || 'other', note: 'متكرر', wallet: tpl.wallet || 'w-cash', rule: r.id });
    } else if (r.type === 'extra') {
      state.extra.push({ id: uid('xt'), date: date, hours: +tpl.hours || 0, rate: +tpl.rate || 0, note: 'متكرر', wallet: tpl.wallet || 'w-cash', rule: r.id });
    } else if (r.type === 'bank') {
      state.bankTx.push({ id: uid('bt'), date: date, kind: tpl.kind || 'deposit', amount: +tpl.amount || 0, note: (tpl.note || 'متكرر'), wallet: tpl.wallet || 'w-bank', rule: r.id });
    }
  }

  /* ---------------- قفل PIN ---------------- */
  function randSalt() {
    var a = new Uint8Array(12);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a);
    else for (var i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
    return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }

  function hashPin(pin, salt) {
    var s = 'daftar|' + (salt || '') + '|' + pin;
    if (window.crypto && crypto.subtle) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      });
    }
    return Promise.resolve('plain:' + pin);
  }

  /* ---------------- تصدير / استيراد ---------------- */
  function exportJSON() { return JSON.stringify(state, null, 2); }
  function importJSON(txt) {
    var d = JSON.parse(txt);
    if (!d || typeof d !== 'object' || !d.settings) throw new Error('ملف غير صالح');
    state = merge(blank(), d); save(); return state;
  }

  function csvFor(ym) {
    var rows = [['التاريخ', 'النوع', 'البيان', 'الصنف', 'الفئة', 'المبلغ', 'ملاحظة']];
    state.expenses.forEach(function (e) {
      if (ymOf(e.date) !== ym) return;
      rows.push([e.date, e.kind === 'bonus' ? 'دخل' : 'مصروف', e.title || '', e.item || '', cat(e.cat).name, (+e.amount || 0).toFixed(2), e.note || '']);
    });
    state.extra.forEach(function (e) {
      if (ymOf(e.date) !== ym) return;
      rows.push([e.date, 'شغل إضافي', (e.hours || 0) + ' ساعة', '', '', extraAmt(e).toFixed(2), e.note || '']);
    });
    state.shopping.forEach(function (e) {
      if (ymOf(e.date) !== ym) return;
      rows.push([e.date, 'تسوق', e.item || '', '', cat(e.cat).name, (+e.price || 0).toFixed(2), e.note || '']);
    });
    state.transactions.forEach(function (t) {
      if (ymOf(t.date) !== ym) return;
      rows.push([t.date, 'معاملة', t.name || '', '', '', (+t.collected || 0).toFixed(2), 'التكلفة ' + (+t.cost || 0).toFixed(2)]);
    });
    return rows.map(function (r) {
      return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(',');
    }).join('\r\n');
  }

  /* ---------------- بيانات تجريبية ---------------- */
  function nextMonthDate(y, m, day) { var nm = m + 1, ny = y; if (nm > 12) { nm = 1; ny++; } return clampDate(ny, nm, day); }

  function seedDemo() {
    state = blank();
    var ym = nowYM(), p = ym.split('-'), y = +p[0], m = +p[1];
    function d(day) { return clampDate(y, m, day); }
    state.settings.salary = 18000;
    state.settings.seeded = true;
    state.wallets[0].opening = 3000;
    state.wallets[1].opening = 4200;
    state.cats.forEach(function (c) {
      if (c.id === 'home') c.budget = 4000;
      if (c.id === 'food') c.budget = 2500;
      if (c.id === 'bills') c.budget = 500;
      if (c.id === 'transport') c.budget = 700;
    });
    state.expenses = [
      { id: uid('ex'), date: d(2), title: 'إيجار الشقة', amount: 3500, cat: 'home', kind: 'expense', need: 'need', item: '', wallet: 'w-bank', note: 'شهر ' + monthName(ym) },
      { id: uid('ex'), date: d(3), title: 'فاتورة الكهرباء', amount: 420, cat: 'bills', kind: 'expense', need: 'need', item: '', wallet: 'w-bank', note: '' },
      { id: uid('ex'), date: d(5), title: 'مواصلات', amount: 600, cat: 'transport', kind: 'expense', need: 'need', item: 'بنزين', wallet: 'w-bank', note: 'مواصلات عامة' },
      { id: uid('ex'), date: d(6), title: 'أكل بيت', amount: 2200, cat: 'food', kind: 'expense', need: 'need', item: 'بقالة', wallet: 'w-bank', note: '' },
      { id: uid('ex'), date: d(7), title: 'إنترنت منزلي', amount: 350, cat: 'net', kind: 'expense', need: 'need', item: '', wallet: 'w-bank', note: '' },
      { id: uid('ex'), date: d(4), title: 'مكافأة الشهر', amount: 2000, cat: 'other', kind: 'bonus', need: 'normal', item: '', wallet: 'w-bank', note: '' },
      { id: uid('ex'), date: d(9), title: 'خروجة مع الأصحاب', amount: 350, cat: 'fun', kind: 'expense', need: 'extra', item: 'قهوة', wallet: 'w-cash', note: '' }
    ];
    state.transactions = [
      { id: uid('tr'), date: d(2), name: 'مكتبة النور - بيع ملازم', cost: 0, collected: 650, wallet: 'w-bank', note: 'دفعة 50 ملزمة' },
      { id: uid('tr'), date: d(6), name: 'بيع تليفون قديم', cost: 2000, collected: 3200, wallet: 'w-bank', note: '' }
    ];
    state.loans = [
      { id: uid('ln'), date: d(2), person: 'أحمد سامي', dir: 'out', principal: 1000, paid: 400, due: d(20), note: 'سلفة صديق' },
      { id: uid('ln'), date: d(3), person: 'سارة محمد', dir: 'out', principal: 600, paid: 0, due: d(25), note: '' },
      { id: uid('ln'), date: d(1), person: 'محمود علي', dir: 'in', principal: 1500, paid: 500, due: d(25), note: 'هرجعه آخر الشهر' }
    ];
    state.extra = [
      { id: uid('xt'), date: d(3), hours: 6, rate: 100, note: 'شيفت إضافي', wallet: 'w-bank' },
      { id: uid('xt'), date: d(5), hours: 4, rate: 100, note: '', wallet: 'w-bank' },
      { id: uid('xt'), date: d(8), hours: 8, rate: 120, note: 'يوم الجمعة', wallet: 'w-bank' }
    ];
    state.shopping = [
      { id: uid('sh'), date: d(4), item: 'قميص قطن', price: 750, cat: 'clothes', note: '', wallet: 'w-cash' },
      { id: uid('sh'), date: d(6), item: 'سماعة بلوتوث', price: 1200, cat: 'other', note: 'هدية', wallet: 'w-cash' },
      { id: uid('sh'), date: d(8), item: 'باقة نت موبايل', price: 200, cat: 'net', note: '', wallet: 'w-cash' }
    ];
    state.installments = [
      { id: uid('in'), name: 'قسط موبايل', total: 12000, monthly: 1000, months: 12, paidMonths: 4, day: 17, startDate: d(17), wallet: 'w-bank', active: true },
      { id: uid('in'), name: 'قسط لابتوب', total: 24000, monthly: 1333.34, months: 18, paidMonths: 2, day: 17, startDate: d(17), wallet: 'w-bank', active: true }
    ];
    state.bankTx = [
      { id: uid('bt'), date: d(1), kind: 'deposit', amount: 18000, note: 'الراتب', wallet: 'w-bank' },
      { id: uid('bt'), date: d(1), kind: 'deposit', amount: 5000, note: '', wallet: 'w-bank' },
      { id: uid('bt'), date: d(5), kind: 'withdraw', amount: 2000, note: '', wallet: 'w-bank' },
      { id: uid('bt'), date: d(7), kind: 'deposit', amount: 1200, note: '', wallet: 'w-bank' }
    ];
    state.recurring = [{
      id: uid('rc'), type: 'expense', every: 'monthly', start: nextMonthDate(y, m, 2), next: nextMonthDate(y, m, 2), endDate: '', active: true,
      tpl: { title: 'إيجار الشقة', amount: 3500, cat: 'home', need: 'need', item: '', wallet: 'w-bank', note: 'بيتسجل لوحده' }
    }];
    state.goals = [{ id: uid('gl'), name: 'احتياطي ٣ شهور', target: 30000, saved: 8000, deadline: clampDate(y + 1, m, 1), wallet: 'w-bank' }];
    save();
    return state;
  }

  window.Store = {
    CFG: CFG, CATS: CATS, NEED: NEED, MONTHS: MONTHS,
    get state() { return state; },
    load: load, save: save, reset: reset, blank: blank, seedDemo: seedDemo,
    uid: uid, iso: iso, todayISO: todayISO, ymOf: ymOf, nowYM: nowYM, prevYM: prevYM, nextYM: nextYM,
    monthName: monthName, monthShort: monthShort, clampDate: clampDate, daysInMonth: daysInMonth,
    fmt: fmt, money: money, signed: signed, parseAmount: parseAmount,
    upsert: upsert, remove: remove, cat: cat, wallet: wallet, extraAmt: extraAmt,
    summary: summary, catTotals: catTotals, catRows: catRows, needTotals: needTotals,
    budgetRows: budgetRows, compareRows: compareRows, itemRows: itemRows, itemSuggestions: itemSuggestions,
    monthsWithData: monthsWithData, walletBalance: walletBalance, instInfo: instInfo, goalInfo: goalInfo,
    zakatInfo: zakatInfo, stepDate: stepDate, runRecurring: runRecurring, hashPin: hashPin, randSalt: randSalt,
    exportJSON: exportJSON, importJSON: importJSON, csvFor: csvFor
  };
})();
