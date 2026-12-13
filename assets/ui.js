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
    sheetOn: false,
    stack: []
  };
  var pushed = 0, selfBack = false;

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

  var TITLES = {
    expenses: 'المصاريف', transactions: 'المعاملات', loans: 'السلف', extra: 'الإضافي', shopping: 'التسوق', more: 'المزيد',
    bank: 'البنك والأقساط', statement: 'كشف الشهر', report: 'الأرقام', settings: 'الظبط',
    budgets: 'حد الصرف', recurring: 'المتكرر', goals: 'أهداف التوفير', zakat: 'حساب الزكاة'
  };
  var INNER = { bank: 1, statement: 1, report: 1, settings: 1, budgets: 1, recurring: 1, goals: 1, zakat: 1 };

  function renderHeader() {
    var isHome = ui.tab === 'home';
    var inner = !!INNER[ui.tab];
    var hb = $('hdrBack');
    if (hb) {
      hb.hidden = isHome;
      hb.onclick = inner ? back : function () { go('home'); };
    }
    var bb = $('brandBox'); if (bb) bb.hidden = !isHome;
    var ht = $('hdrTitle');
    if (ht) { ht.hidden = isHome; ht.textContent = isHome ? '' : (TITLES[ui.tab] || ''); }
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
      '<h3 id="sheetTitle">' +
      '<button type="button" data-close class="sheet-close-btn" aria-label="رجوع">' + ic('back', 'sm') + '<span>رجوع</span></button>' +
      '<span>' + esc(o.title || '') + '</span></h3>' +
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
    if (typeof maybeReload === 'function') setTimeout(maybeReload, 700);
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
      '<button class="btn" data-save type="button">' + esc(o.submitLabel || 'احفظ') + '</button>' +
      (o.onDelete ? '<button class="btn danger" data-del type="button" style="margin-top:8px">امسح</button>' : '');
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
              title: 'امسح؟', text: o.deleteText || 'المسح نهائي ومش بيتسترجع.', okLabel: 'امسح', danger: true,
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
    return '<div class="bars-wrap"><div class="bars">' + months.map(function (m) {
      var h = Math.max(4, Math.round((m.value / max) * 84));
      var lbl = m.value ? S.fmt(m.value) : '';
      return '<div class="bar"><span class="bv">' + (lbl && lbl.length > 7 ? '' : lbl) + '</span>' +
        '<div class="fill' + (m.value ? '' : ' dim') + '" style="height:' + h + 'px"></div>' +
        '<div class="mo">' + m.label + '</div></div>';
    }).join('') + '</div></div>';
  }

  function last6() {
    var out = [], ym = ui.month;
    for (var k = 5; k >= 0; k--) {
      var m = ym;
      for (var j = 0; j < k; j++) m = S.prevYM(m);
      out.push({ label: S.monthShort(m), value: S.summary(m).expTotal });
    }
    return out.reverse();
  }

  /* ---------------- التنقل ---------------- */
  function go(tab, silent) {
    if (tab !== ui.tab) ui.stack.push(ui.tab);
    ui.tab = tab;
    ui.filters = { q: '', wallet: '', cat: '', from: '', to: '' };
    closeSheet();
    render();
    window.scrollTo(0, 0);
    if (!silent) {
      try { history.pushState({ nav: ui.stack.length }, ''); pushed++; } catch (e) { }
    }
  }

  /* رجوع: للشاشة اللي فتحت الحالية، مش للرئيسية على طول */
  function back() {
    if (ui.sheetOn) { closeSheet(); return; }
    if (!ui.stack.length) { go('home'); return; }
    ui.tab = ui.stack.pop();
    ui.filters = { q: '', wallet: '', cat: '', from: '', to: '' };
    render();
    window.scrollTo(0, 0);
    if (pushed > 0) { pushed--; selfBack = true; try { history.back(); } catch (e) { selfBack = false; } }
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
    gold: { g: 'var(--gold)', l: 'var(--gold)', soft: '#f7edcf' },
    green: { g: '#1f8a5b', l: '#34b37b', soft: '#e5f5ec' },
    blue: { g: '#2563eb', l: '#4f8ef7', soft: '#e6eefc' },
    rose: { g: '#c2337a', l: '#e0568f', soft: '#fbe7f0' },
    purple: { g: '#7c3aed', l: '#9d6bf5', soft: '#f0e8fe' },
    teal: { g: '#0f766e', l: '#2aa79b', soft: '#e0f4f1' }
  };
  function applyTheme() {
    var th = S.state.settings.theme === 'night' ? 'night' : 'light';
    document.documentElement.setAttribute('data-theme', th);
    if (S.applyCatPalette) S.applyCatPalette(th);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', th === 'night' ? '#101418' : '#0f766e');
  }

  /* ---------------- شاشة القفل وشاشة الإعداد الأول ---------------- */
  var LOGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="lgGate" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="logo-stop-1" stop-color="#12897f"/><stop offset="1" class="logo-stop-2" stop-color="#0b5f59"/></linearGradient></defs><rect x="2" y="2" width="44" height="44" rx="14" fill="url(#lgGate)"/><rect x="10" y="15" width="28" height="19" rx="5" fill="none" stroke="#fff" stroke-width="2.6"/><path d="M10 21h28" stroke="#fff" stroke-width="2.6"/><circle cx="31.5" cy="28" r="2.1" fill="#fff"/></svg>';

  function gateHead(sub) {
    return '<div class="gate-logo">' + LOGO + '</div>' +
      '<div class="gate-name">' + esc(CFG.name) + '</div>' +
      (CFG.mark ? '<div class="gate-mark">' + esc(CFG.mark) + '</div>' : '') +
      (sub ? '<div class="gate-sub">' + esc(sub) + '</div>' : '');
  }

  function b64(buf) {
    return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64(str) {
    var b = String(str).replace(/-/g, '+').replace(/_/g, '/');
    var p = atob(b), a = new Uint8Array(p.length);
    for (var i = 0; i < p.length; i++) a[i] = p.charCodeAt(i);
    return a;
  }
  function bioAvailable() {
    return !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create && isSecureContext);
  }
  function bioEnroll() {
    var ch = new Uint8Array(32), uid = new Uint8Array(16);
    crypto.getRandomValues(ch); crypto.getRandomValues(uid);
    return navigator.credentials.create({
      publicKey: {
        challenge: ch,
        rp: { name: CFG.name, id: location.hostname },
        user: { id: uid, name: 'daftar-user', displayName: CFG.name },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred', requireResidentKey: false },
        timeout: 60000, attestation: 'none'
      }
    }).then(function (cred) { return b64(cred.rawId); });
  }
  function bioVerify(id) {
    var ch = new Uint8Array(32);
    crypto.getRandomValues(ch);
    return navigator.credentials.get({
      publicKey: {
        challenge: ch,
        allowCredentials: [{ type: 'public-key', id: unb64(id) }],
        userVerification: 'required', timeout: 60000
      }
    }).then(function (cred) { return !!cred; });
  }

  function showLock(done) {
    if (document.getElementById('lockScreen')) return;
    var st = S.state.settings;
    var wrap = document.createElement('div');
    wrap.id = 'lockScreen';
    wrap.className = 'gate';
    wrap.innerHTML = '<div class="gate-in">' + gateHead('اكتب الرقم السري عشان تفتح') +
      (st.bioId && bioAvailable() ? '<button class="btn bio-btn" id="gateBio" type="button">' + ic('finger', 'sm') + ' افتح بالبصمة</button>' : '') +
      '<input id="gatePass" class="gate-input pin-input" type="password" inputmode="numeric" maxlength="5" autocomplete="off" placeholder="• • • • •">' +
      '<div id="gateErr" class="gate-err"></div>' +
      '<button class="btn" id="gateGo" type="button">فتح</button>' +
      '<button class="gate-link" id="gateForgot" type="button">نسيت الرقم السري؟</button>' +
      '</div>';
    document.body.appendChild(wrap);
    var inp = wrap.querySelector('#gatePass'), err = wrap.querySelector('#gateErr');
    setTimeout(function () { inp.focus(); }, 200);

    function unlock() { wrap.remove(); if (done) done(); else render(); }
    function tryIt() {
      var v = String(inp.value || '').trim();
      if (!v) { err.textContent = 'اكتب الرقم السري'; return; }
      var salt = st.pinSalt;
      var checks = [S.hashPin(v, salt)];
      if (!salt) checks.push(S.hashPin(v));  /* توافق مع نسخة قديمة من غير ملح */
      Promise.all(checks).then(function (hs) {
        if (hs.indexOf(st.pinHash) >= 0) unlock();
        else { err.textContent = 'الرقم السري غلط'; inp.value = ''; inp.focus(); }
      });
    }
    wrap.querySelector('#gateGo').onclick = tryIt;
    inp.onkeydown = function (e) { if (e.key === 'Enter') tryIt(); };
    inp.oninput = function () { err.textContent = ''; if (inp.value.length === 5) tryIt(); };

    var bioBtn = wrap.querySelector('#gateBio');
    if (bioBtn) bioBtn.onclick = function () {
      err.textContent = '';
      bioVerify(st.bioId).then(function (ok) { if (ok) unlock(); })
        .catch(function (e) {
          err.textContent = e && e.name === 'NotAllowedError' ? 'البصمة اتلغت — اكتب الرقم السري' : 'البصمة مش متاحة دلوقتي — اكتب الرقم';
        });
    };

    /* نسيت الرقم السري: توضيح إن الحل مسح البيانات، وتأكيد مرتين */
    wrap.querySelector('#gateForgot').onclick = function () {
      var inner = wrap.querySelector('.gate-in');
      inner.innerHTML = gateHead('نسيت الرقم السري') +
        '<div class="gate-warn" style="margin-top:14px">مفيش طريقة نرجّع الرقم السري. الحل الوحيد إننا نمسح كل البيانات اللي على الجهاز ونبدأ من الأول.</div>' +
        '<button class="btn danger" id="wipe1" type="button">امسح كل حاجة وابدأ من جديد</button>' +
        '<button class="btn ghost" id="wipeBack" type="button">رجوع</button>';
      inner.querySelector('#wipeBack').onclick = function () { wrap.remove(); showLock(done); };
      inner.querySelector('#wipe1').onclick = function () {
        inner.innerHTML = gateHead('تأكيد أخير') +
          '<div class="gate-warn" style="margin-top:14px">متأكد؟ المسح نهائي: كل المصاريف والسلف والأقساط والأهداف هتتمسح ومفيش رجوع.</div>' +
          '<button class="btn danger" id="wipe2" type="button">أيوه، امسح كل حاجة</button>' +
          '<button class="btn ghost" id="wipeBack2" type="button">لأ، رجوع</button>';
        inner.querySelector('#wipeBack2').onclick = function () { wrap.remove(); showLock(done); };
        inner.querySelector('#wipe2').onclick = function () {
          try { localStorage.removeItem(S.CFG.storageKey); } catch (e) { }
          S.reset();
          location.reload();
        };
      };
    };
  }

  function showSetup() {
    if (document.getElementById('gateSetup')) return;
    var st = S.state.settings;
    var cur = st.currency || CFG.currencyDefault;
    var wrap = document.createElement('div');
    wrap.id = 'gateSetup';
    wrap.className = 'gate';
    wrap.innerHTML = '<div class="gate-in gate-setup">' + gateHead('خطوتين صغيرين ونبدأ') +
      '<div class="gate-form">' +
      '<div class="gate-field"><label for="stName">اسمك (اختياري)</label>' +
      '<input id="stName" class="gate-input" type="text" placeholder="مثال: أحمد" autocomplete="name"></div>' +
      '<div class="gate-field"><label for="stSalary">الراتب الشهري</label>' +
      '<input id="stSalary" class="gate-input" type="text" inputmode="decimal" placeholder="0"></div>' +
      '<div class="gate-field"><label for="stCur">العملة</label>' +
      '<select id="stCur" class="gate-input">' + CFG.currencies.map(function (c) {
        return '<option value="' + esc(c) + '"' + (c === cur ? ' selected' : '') + '>\u200F' + esc(c) + '\u200F</option>';
      }).join('') + '</select></div>' +
      '<div class="gate-field"><label for="stPass">رقم سري من ٥ أرقام</label>' +
      '<input id="stPass" class="gate-input pin-input" type="password" inputmode="numeric" maxlength="5" autocomplete="new-password" value="97543" placeholder="٥ أرقام"></div>' +
      '<div class="gate-field"><label for="stPass2">تأكيد الرقم</label>' +
      '<input id="stPass2" class="gate-input pin-input" type="password" inputmode="numeric" maxlength="5" autocomplete="new-password" value="97543" placeholder="تاني مرة">' +
      '<div class="gate-note" style="margin-top:6px">الافتراضي 97543 — غيّره لو حابب، وتقدر تغيّره بعدين من «الظبط».</div></div>' +
      '<div id="stErr" class="gate-err"></div>' +
      '<button class="btn" id="stGo" type="button">يلا نبدأ</button>' +
      '<div class="gate-note">كل حاجة بتتحفظ على جهازك بس، مفيش سيرفر ولا حساب. كلمة السر بتحمي التطبيق على الجهاز ده، ولو نسيتها الحل مسح النسخة.</div>' +
      '</div></div>';
    document.body.appendChild(wrap);

    var err = wrap.querySelector('#stErr');
    function go() {
      var name = String(wrap.querySelector('#stName').value || '').trim();
      var sal = S.parseAmount(wrap.querySelector('#stSalary').value);
      var curV = wrap.querySelector('#stCur').value.replace(/\u200F/g, '');
      var p1 = String(wrap.querySelector('#stPass').value || '');
      var p2 = String(wrap.querySelector('#stPass2').value || '');
      if (!sal || isNaN(sal) || sal <= 0) { err.textContent = 'اكتب راتبك الشهري الأول'; wrap.querySelector('#stSalary').focus(); return; }
      if (!/^[0-9]{5}$/.test(p1)) { err.textContent = 'الرقم السري لازم يكون ٥ أرقام'; wrap.querySelector('#stPass').focus(); return; }
      if (p1 !== p2) { err.textContent = 'الرقمين مش زي بعض'; wrap.querySelector('#stPass2').focus(); return; }
      err.textContent = '';
      var salt = S.randSalt();
      S.hashPin(p1, salt).then(function (h) {
        var s2 = S.state.settings;
        s2.name = name; s2.salary = sal; s2.currency = curV; s2.pinSalt = salt; s2.pinHash = h; s2.onboarded = true;
        S.save();
        wrap.remove();
        render();
        toast(name ? ('أهلاً ' + name) : 'أهلاً بيك');
      });
    }
    wrap.querySelector('#stGo').onclick = go;
    wrap.querySelectorAll('input').forEach(function (i) {
      i.onkeydown = function (e) { if (e.key === 'Enter') go(); };
    });
    setTimeout(function () { wrap.querySelector('#stName').focus(); }, 200);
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
    var st = S.state.settings;
    if (!st.onboarded) showSetup();
    else if (st.pinHash) showLock();
    else render();

    /* زرار رجوع المتصفح / سحب الشاشة على الآيفون */
    window.addEventListener('popstate', function () {
      if (selfBack) { selfBack = false; return; }
      if (ui.sheetOn) { closeSheet(); if (pushed > 0) pushed--; return; }
      if (ui.stack.length) {
        ui.tab = ui.stack.pop();
        if (pushed > 0) pushed--;
        render();
        window.scrollTo(0, 0);
      }
    });

    /* قفل تلقائي: أول ما التطبيق يروح للخلفية، أو بعد دقيقة خمول */
    function lockNow() {
      var s2 = S.state.settings;
      if (!s2.onboarded || !s2.pinHash) return;
      if (document.getElementById('lockScreen')) return;
      showLock();
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) lockNow();
      else if (S.state.settings.pinHash && !document.getElementById('lockScreen')) resetIdle();
    });
    var idleT = null;
    function resetIdle() {
      clearTimeout(idleT);
      idleT = setTimeout(lockNow, 60000);
    }
    ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(function (ev) {
      document.addEventListener(ev, function () {
        if (!document.getElementById('lockScreen')) resetIdle();
      }, { passive: true });
    });
    resetIdle();
    watchUpdates();
    setInterval(maybeReload, 15000);
  }

  /* ---------------- التحديثات ---------------- */
  var pendingUpdate = false, reloaded = false;

  function maybeReload() {
    if (!pendingUpdate || reloaded) return;
    if (ui.sheetOn) return;                                   /* مفيش شيت مفتوح */
    var ae = document.activeElement;
    if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return;   /* مفيش كتابة جارية */
    if (document.getElementById('lockScreen') || document.getElementById('gateSetup')) return;
    reloaded = true;
    setTimeout(function () { location.reload(); }, 500);
  }

  function watchUpdates() {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
    var reg = null, hadCtl = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (r) {
      reg = r;
      if (r.update) r.update().catch(function () { });
    }).catch(function () { });
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (hadCtl) { pendingUpdate = true; maybeReload(); } else hadCtl = true;
    });
    /* فحص النسخة: لو الملف اللي على السيرفر أحدث من اللي شغال */
    function checkVer() {
      fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) {
        return r.ok ? r.json() : null;
      }).then(function (d) {
        if (d && d.version && d.version !== CFG.version) { pendingUpdate = true; maybeReload(); }
      }).catch(function () { });
    }
    setTimeout(checkVer, 1200);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { if (reg && reg.update) reg.update().catch(function () { }); checkVer(); }
    });
  }

  window.UI = {
    TABS: TABS, ui: ui, $: $, esc: esc, ic: ic, M: M, MN: MN, toast: toast,
    openSheet: openSheet, closeSheet: closeSheet, confirmSheet: confirmSheet,
    formSheet: formSheet, fieldHTML: fieldHTML, donut: donut, pbar: pbar, barChart: barChart, last6: last6,
    go: go, back: back, render: render, renderTabs: renderTabs, hidden: hidden, applyTheme: applyTheme,
    boot: boot, showLock: showLock, showSetup: showSetup,
    bioAvailable: bioAvailable, bioEnroll: bioEnroll, bioVerify: bioVerify
  };
  document.addEventListener('DOMContentLoaded', boot);
})();
