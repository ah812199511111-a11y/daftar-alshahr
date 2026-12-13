/* ===== دفتر الشهر — الهيكل والواجهة العامة =====
   التابات، شريط الشهر، الشيتات (النماذج)، التوست، الرسوم، القفل. */
(function () {
  'use strict';
  var S = window.Store, CFG = window.CFG;

  var TABS = [
    { id: 'home', label: 'الرئيسية', icon: 'home' },
    { id: 'expenses', label: 'مصاريف', icon: 'receipt' },
    { id: 'transactions', label: 'معاملات', icon: 'arrows' },
    { id: 'loans', label: 'سلف', icon: 'dollar' },
    { id: 'extra', label: 'إضافي', icon: 'bolt' },
    { id: 'shopping', label: 'تسوق', icon: 'bag' },
    { id: 'more', label: 'المزيد', icon: 'menu' }
  ];
  var EXTRA_TABS = ['bank', 'statement', 'report', 'settings', 'budgets', 'recurring', 'goals', 'zakat'];

  var ui = {
    tab: 'home',
    month: S.nowYM(),
    reveal: false,
    filters: { q: '', wallet: '', cat: '', from: '', to: '' },
    sheetOn: false
  };

  /* ---------------- أدوات ---------------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function ic(name, cls) { return '<svg class="ic ' + (cls || '') + '"><use href="#i-' + name + '"/></svg>'; }
  function hidden() { return !!S.state.settings.hide && !ui.reveal; }
  function M(n) { return hidden() ? '••••' : S.money(n); }
  function MN(n) { return hidden() ? '•••' : S.fmt(n); }

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 2100);
  }

  /* ---------------- التابات ---------------- */
  function renderTabs() {
    var active = ui.tab;
    if (EXTRA_TABS.indexOf(ui.tab) >= 0) active = 'more';
    $('tabs').innerHTML = TABS.map(function (t) {
      return '<button class="tab' + (t.id === active ? ' on' : '') + '" data-tab="' + t.id + '" type="button">' +
        '<span class="chip">' + ic(t.icon) + '</span><span>' + t.label + '</span></button>';
    }).join('');
  }

  function renderHeader() {
    $('brandName').textContent = CFG.name;
    var mk = $('brandMark');
    if (mk) { mk.textContent = CFG.mark || ''; mk.hidden = !CFG.mark; }
    document.title = CFG.name + ' — ' + CFG.tagline;
    var lbl = $('monthLabel');
    lbl.textContent = S.monthName(ui.month);
    var pill = $('monthPill');
    pill.onclick = openMonthPicker;
  }

  /* ---------------- شريط الشهر ---------------- */
  function openMonthPicker() {
    var months = S.monthsWithData();
    if (months.indexOf(ui.month) < 0) months.unshift(ui.month);
    var body = '<div class="duo" style="margin-top:0">' +
      '<button class="card" data-mv="-1" type="button" style="text-align:center;font-weight:800">' + S.monthName(S.prevYM(ui.month)) + '</button>' +
      '<button class="card" data-mv="1" type="button" style="text-align:center;font-weight:800">' + S.monthName(S.nextYM(ui.month)) + '</button>' +
      '</div><div class="list">' + months.map(function (m) {
        return '<button class="row" data-m="' + m + '" type="button" style="width:100%;text-align:start">' +
          '<span class="emo">' + ic('cal') + '</span>' +
          '<span class="mid"><span class="nm">' + S.monthName(m) + (m === S.nowYM() ? ' <span class="tag">الشهر الحالي</span>' : '') + '</span>' +
          '<span class="meta">' + MN(S.summary(m).expTotal) + ' مصاريف</span></span>' +
          (m === ui.month ? ic('check', 'sm') : '') + '</button>';
      }).join('') + '</div>';
    openSheet({
      title: 'اختار الشهر', body: body, mount: function (root) {
        root.querySelectorAll('[data-mv]').forEach(function (b) {
          b.onclick = function () {
            ui.month = S.nextYM(ui.month);
            if (b.dataset.mv === '-1') ui.month = S.prevYM(S.nextYM(ui.month));
            closeSheet(); render();
          };
        });
        root.querySelectorAll('[data-m]').forEach(function (b) {
          b.onclick = function () { ui.month = b.dataset.m; closeSheet(); render(); };
        });
      }
    });
  }

  /* ---------------- الشيت ---------------- */
  function openSheet(o) {
    var back = $('sheetBack'), sheet = $('sheet');
    sheet.innerHTML = '<div class="grab"></div>' +
      '<h3 id="sheetTitle"><span>' + esc(o.title || '') + '</span>' +
      '<button type="button" data-close aria-label="إغلاق">' + ic('close', 'sm') + '</button></h3>' +
      (o.body || '');
    back.hidden = false;
    ui.sheetOn = true;
    document.body.style.overflow = 'hidden';
    sheet.querySelector('[data-close]').onclick = closeSheet;
    back.onclick = function (e) { if (e.target === back) closeSheet(); };
    if (o.mount) o.mount(sheet);
    sheet.scrollTop = 0;
  }
  function closeSheet() {
    $('sheetBack').hidden = true;
    ui.sheetOn = false;
    document.body.style.overflow = '';
    $('sheet').innerHTML = '';
  }
  function confirmSheet(o) {
    openSheet({
      title: o.title || 'متأكد؟',
      body: '<p class="note-box" style="margin-bottom:14px">' + esc(o.text || '') + '</p>' +
        '<button class="btn ' + (o.danger ? 'danger' : '') + '" data-ok type="button">' + esc(o.okLabel || 'تمام') + '</button>' +
        '<button class="btn ghost" data-no type="button" style="margin-top:8px">إلغاء</button>',
      mount: function (root) {
        root.querySelector('[data-ok]').onclick = function () { closeSheet(); o.onOk && o.onOk(); };
        root.querySelector('[data-no]').onclick = closeSheet;
      }
    });
  }

  /* ---------------- حقول النماذج ---------------- */
  function fieldHTML(f) {
    var v = f.value == null ? '' : f.value;
    var id = 'f-' + f.key;
    var out = '<div class="field" data-f="' + f.key + '"><label for="' + id + '">' + esc(f.label) + '</label>';
    if (f.type === 'select') {
      out += '<select id="' + id + '" data-k="' + f.key + '">' + (f.options || []).map(function (o) {
        return '<option value="' + esc(o.v) + '"' + (String(o.v) === String(v) ? ' selected' : '') + '>' + esc(o.label) + '</option>';
      }).join('') + '</select>';
    } else if (f.type === 'textarea') {
      out += '<textarea id="' + id + '" data-k="' + f.key + '" placeholder="' + esc(f.placeholder || '') + '">' + esc(v) + '</textarea>';
    } else if (f.type === 'date') {
      out += '<input id="' + id + '" data-k="' + f.key + '" type="date" value="' + esc(v || S.todayISO()) + '">';
    } else if (f.type === 'number') {
      out += '<input id="' + id + '" data-k="' + f.key + '" type="number" inputmode="decimal" step="' + (f.step || 'any') + '" value="' + esc(v) + '" placeholder="' + esc(f.placeholder || '') + '">';
    } else if (f.type === 'amount') {
      if (typeof v === 'number' && isFinite(v) && v !== 0) v = S.fmt(v);
      out += '<input id="' + id + '" data-k="' + f.key + '" type="text" inputmode="text" value="' + esc(v) + '" placeholder="' + esc(f.placeholder || '0') + '" autocomplete="off">';
    } else {
      out += '<input id="' + id + '" data-k="' + f.key + '" type="text" value="' + esc(v) + '" placeholder="' + esc(f.placeholder || '') + '"' + (f.list ? ' list="' + f.list + '"' : '') + '>';
    }
    if (f.hintHTML) out += '<div class="hint">' + f.hintHTML + '</div>';
    else if (f.hint) out += '<div class="hint">' + esc(f.hint) + '</div>';
    out += '</div>';
    return out;
  }

  function formSheet(o) {
    var fields = o.fields || [];
    var body = fields.map(fieldHTML).join('') +
      (o.extraHTML || '') +
      '<button class="btn" data-save type="button">' + esc(o.submitLabel || 'حفظ') + '</button>' +
      (o.onDelete ? '<button class="btn danger" data-del type="button" style="margin-top:8px">حذف</button>' : '');
    openSheet({
      title: o.title, body: body,
      mount: function (root) {
        if (o.mount) o.mount(root);
        var save = root.querySelector('[data-save]');
        save.onclick = function () {
          var vals = {}, bad = false;
          fields.forEach(function (f) {
            var el = root.querySelector('[data-k="' + f.key + '"]');
            var val = el ? el.value : '';
            if (f.type === 'amount' || f.type === 'number') {
              var n = S.parseAmount(val);
              if (isNaN(n)) { bad = true; el.closest('.field').classList.add('err'); return; }
              if (f.required && !n && n !== 0) { bad = true; el.closest('.field').classList.add('err'); return; }
              val = n;
            } else if (f.required && !String(val).trim()) {
              bad = true; el.closest('.field').classList.add('err'); return;
            }
            vals[f.key] = val;
          });
          if (bad) { toast('راجع الحقول الناقصة'); return; }
          if (o.onSubmit && o.onSubmit(vals, root) === false) return;
          closeSheet();
        };
        if (o.onDelete) {
          root.querySelector('[data-del]').onclick = function () {
            confirmSheet({
              title: 'حذف؟', text: o.deleteText || 'الحذف نهائي ومش بيتسترجع.', okLabel: 'احذف', danger: true,
              onOk: function () { o.onDelete(); render(); }
            });
          };
        }
      }
    });
  }

  function pbar(pct, color) {
    var w = Math.max(0, Math.min(100, Math.round((pct || 0) * 100)));
    return '<span style="display:block;height:6px;border-radius:99px;background:#f0e9d8;overflow:hidden;margin-top:6px">' +
      '<i style="display:block;height:100%;border-radius:99px;width:' + w + '%;background:' + (color || 'linear-gradient(90deg,var(--gold-l),var(--gold))') + '"></i></span>';
  }

  /* ---------------- رسوم ---------------- */
  function donut(items, size) {
    size = size || 132;
    var total = items.reduce(function (a, b) { return a + b.value; }, 0);
    var r = 46, c = 2 * Math.PI * r, off = 0;
    var segs = '';
    if (total <= 0) {
      segs = '<circle cx="66" cy="66" r="' + r + '" stroke="#efe7d2"/>';
    } else {
      items.forEach(function (it) {
        if (it.value <= 0) return;
        var len = (it.value / total) * c;
        segs += '<circle cx="66" cy="66" r="' + r + '" stroke="' + it.color + '" stroke-dasharray="' + len.toFixed(2) + ' ' + (c - len).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) + '"/>';
        off += len;
      });
    }
    return '<svg class="donut" viewBox="0 0 132 132" style="transform:rotate(-90deg)">' +
      '<circle cx="66" cy="66" r="' + r + '" stroke="#f4eee0"/>' + segs + '</svg>';
  }

  function barChart(months) {
    var max = Math.max.apply(null, months.map(function (m) { return m.value; }).concat([1]));
    return '<div class="bars">' + months.map(function (m) {
      var h = Math.max(4, Math.round((m.value / max) * 92));
      return '<div class="bar"><div class="fill' + (m.value ? '' : ' dim') + '" style="height:' + h + 'px"></div>' +
        '<div class="mo">' + m.label + '</div></div>';
    }).join('') + '</div>';
  }

  function last6() {
    var out = [], ym = ui.month;
    for (var k = 5; k >= 0; k--) {
      var m = ym;
      for (var j = 0; j < k; j++) m = S.prevYM(m);
      out.push({ label: S.monthShort(m), value: S.summary(m).expTotal });
    }
    return out;
  }

  /* ---------------- التنقل ---------------- */
  function go(tab) {
    ui.tab = tab;
    ui.filters = { q: '', wallet: '', cat: '', from: '', to: '' };
    closeSheet();
    render();
    window.scrollTo(0, 0);
  }

  function render() {
    applyTheme();
    var scr = (window.Screens && window.Screens[ui.tab]) || window.Screens.home;
    var out = scr(ui) || {};
    renderTabs();
    renderHeader();
    var view = $('view');
    view.innerHTML = out.html || '';
    if (out.mount) out.mount(view);
    var fab = $('fab');
    if (out.fab === false) { fab.hidden = true; fab.onclick = null; }
    else {
      fab.hidden = false;
      fab.onclick = out.fab ? out.fab.onClick : function () { };
      fab.title = out.fab && out.fab.label ? out.fab.label : 'إضافة';
    }
  }

  /* ---------------- اللون ---------------- */
  var ACCENTS = {
    gold: { g: '#b8901f', l: '#d9b441', soft: '#f7edcf' },
    green: { g: '#1f8a5b', l: '#34b37b', soft: '#e5f5ec' },
    blue: { g: '#2563eb', l: '#4f8ef7', soft: '#e6eefc' },
    rose: { g: '#c2337a', l: '#e0568f', soft: '#fbe7f0' },
    purple: { g: '#7c3aed', l: '#9d6bf5', soft: '#f0e8fe' },
    teal: { g: '#0f766e', l: '#2aa79b', soft: '#e0f4f1' }
  };
  function applyTheme() {
    var a = ACCENTS[S.state.settings.accent] || ACCENTS.gold;
    var r = document.documentElement.style;
    r.setProperty('--gold', a.g);
    r.setProperty('--gold-l', a.l);
    r.setProperty('--gold-soft', a.soft);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', a.g);
  }

  /* ---------------- القفل ---------------- */
  function showLock() {
    var wrap = document.createElement('div');
    wrap.id = 'lockScreen';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:99;background:linear-gradient(160deg,#fdf7e3,#f0e6cb);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px';
    wrap.innerHTML = '<div style="color:#b8901f;transform:scale(1.6);margin-bottom:6px">' + ic('lock') + '</div>' +
      '<div style="font-weight:800;font-size:20px">' + esc(CFG.name) + '</div>' +
      '<div class="muted" style="font-size:13px">اكتب الرقم السري</div>' +
      '<input id="pinInput" type="password" inputmode="numeric" maxlength="8" style="width:180px;text-align:center;letter-spacing:8px;font-size:22px;padding:12px;border-radius:14px;border:1px solid #e6ddc8;background:#fff" autocomplete="off">' +
      '<button class="btn" id="pinGo" style="width:180px;margin-top:6px">دخول</button>' +
      '<div id="pinErr" style="color:#d9483f;font-size:12px;height:16px"></div>';
    document.body.appendChild(wrap);
    var inp = wrap.querySelector('#pinInput');
    setTimeout(function () { inp.focus(); }, 120);
    function tryIt() {
      S.hashPin(inp.value).then(function (h) {
        if (h === S.state.settings.pinHash) { wrap.remove(); }
        else { wrap.querySelector('#pinErr').textContent = 'الرقم غلط'; inp.value = ''; inp.focus(); }
      });
    }
    wrap.querySelector('#pinGo').onclick = tryIt;
    inp.onkeydown = function (e) { if (e.key === 'Enter') tryIt(); };
  }

  /* ---------------- التشغيل ---------------- */
  function boot() {
    S.load();
    applyTheme();
    S.runRecurring();
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]');
      if (b) go(b.dataset.tab);
    });
    if (S.state.settings.pinHash) showLock();
    render();
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('sw.js').catch(function () { });
    }
  }

  window.UI = {
    TABS: TABS, ui: ui, $: $, esc: esc, ic: ic, M: M, MN: MN, toast: toast,
    openSheet: openSheet, closeSheet: closeSheet, confirmSheet: confirmSheet,
    formSheet: formSheet, fieldHTML: fieldHTML, donut: donut, pbar: pbar, barChart: barChart, last6: last6,
    go: go, render: render, renderTabs: renderTabs, hidden: hidden, applyTheme: applyTheme,
    boot: boot, showLock: showLock
  };
  document.addEventListener('DOMContentLoaded', boot);
})();
