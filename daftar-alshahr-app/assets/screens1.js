/* ===== دفتر الشهر — الشاشات الرئيسية ===== */
(function () {
  'use strict';
  var S = window.Store, U = window.UI, esc = U.esc, ic = U.ic, M = U.M, MN = U.MN;

  window.Screens = window.Screens || {};

  /* ---------- أدوات مشتركة ---------- */
  var CAT_ICON = { home: 'home', food: 'fork', bills: 'receipt', transport: 'car', health: 'heart', net: 'wifi', edu: 'book', clothes: 'shirt', fun: 'play', gifts: 'gift', other: 'tag' };
  function catIcon(id, cls) {
    var c = S.cat(id);
    return '<span class="emo cat ' + (cls || '') + '" style="background:' + c.color + '1a;color:' + c.color + '">' + ic(CAT_ICON[c.id] || 'tag') + '</span>';
  }
  function catEmoji(id) { return S.cat(id).emoji; }
  function dt(v) { return '<span class="dt">' + esc(v || '') + '</span>'; }
  function tag(txt) { return '<span class="tag">' + esc(txt) + '</span>'; }
  function acts(id) {
    return '<span class="acts">' +
      '<button type="button" data-edit="' + id + '" aria-label="عدّل">' + ic('edit', 'sm') + '</button>' +
      '<button type="button" data-del="' + id + '" aria-label="امسح">' + ic('trash', 'sm') + '</button></span>';
  }
  function wire(root, onEdit, onDel) {
    root.querySelectorAll('[data-edit]').forEach(function (b) { b.onclick = function () { onEdit(b.dataset.edit); }; });
    root.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { onDel(b.dataset.del); }; });
  }
  function find(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function delFrom(list, id, msg) {
    U.confirmSheet({
      title: 'امسح؟', text: msg || 'المسح نهائي.', okLabel: 'امسح', danger: true,
      onOk: function () { S.remove(list, id); U.render(); U.toast('اتمسح'); }
    });
  }

  function walletOptions() { return S.state.wallets.map(function (w) { return { v: w.id, label: w.name }; }); }
  function catOptions() { return S.state.cats.map(function (c) { return { v: c.id, label: c.name }; }); }
  function itemListHTML() {
    var items = S.itemSuggestions();
    return '<datalist id="itemList">' + items.map(function (i) { return '<option value="' + esc(i) + '">'; }).join('') + '</datalist>';
  }

  /* ---------- فلتر ---------- */
  function filterBar(scope) {
    var f = U.ui.filters;
    var chips = [];
    if (f.q) chips.push('بحث: ' + f.q);
    if (f.wallet) chips.push(S.wallet(f.wallet).name);
    if (f.cat && scope === 'expenses') chips.push(S.cat(f.cat).name);
    if (f.from) chips.push('من ' + f.from);
    if (f.to) chips.push('لـ ' + f.to);
    return '<div class="card tight">' +
      '<div style="display:flex;gap:8px;align-items:center">' +
      '<input id="qBox" type="search" placeholder="دوّر بالاسم أو الصنف" value="' + esc(f.q) + '" style="flex:1;background:#faf7f0;border:1px solid #e9e2d2;border-radius:12px;padding:9px 12px;font-size:14px">' +
      '<button id="filtBtn" type="button" style="display:flex;align-items:center;gap:4px;background:' + (chips.length ? '#f7edcf' : '#faf7f0') + ';border:1px solid #e9e2d2;border-radius:12px;padding:9px 12px;font-weight:700;font-size:13px">' + ic('menu', 'sm') + ' فلتر</button>' +
      '</div>' + (chips.length ? '<div class="meta" style="margin-top:7px;display:flex;gap:6px;flex-wrap:wrap">' + chips.map(tag).join('') +
        '<button type="button" id="clearF" style="color:#d9483f;font-weight:700;font-size:11.5px">مسح</button></div>' : '') +
      '</div>';
  }
  function wireFilter(root, scope) {
    var f = U.ui.filters;
    var q = root.querySelector('#qBox');
    if (q) {
      var t;
      q.oninput = function () {
        clearTimeout(t);
        t = setTimeout(function () { f.q = q.value.trim(); U.render(); var n = document.getElementById('qBox'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 260);
      };
    }
    var cb = root.querySelector('#clearF');
    if (cb) cb.onclick = function () { U.ui.filters = { q: '', wallet: '', cat: '', from: '', to: '' }; U.render(); };
    var fb = root.querySelector('#filtBtn');
    if (fb) fb.onclick = function () {
      U.formSheet({
        title: 'فلتر',
        submitLabel: 'تطبيق',
        fields: [
          { key: 'wallet', label: 'المحفظة', type: 'select', value: f.wallet, options: [{ v: '', label: 'كل المحافظ' }].concat(walletOptions()) },
          scope === 'expenses' ? { key: 'cat', label: 'الفئة', type: 'select', value: f.cat, options: [{ v: '', label: 'كل الفئات' }].concat(catOptions()) } : { key: 'dummy', label: 'الفئة', type: 'select', value: '', options: [{ v: '', label: '—' }] },
          { key: 'from', label: 'من تاريخ', type: 'date', value: f.from || '' },
          { key: 'to', label: 'لتاريخ', type: 'date', value: f.to || '' }
        ],
        onSubmit: function (v) {
          f.wallet = v.wallet; f.cat = scope === 'expenses' ? v.cat : ''; f.from = v.from; f.to = v.to;
          U.render();
        }
      });
    };
  }
  function passFilter(o, scope) {
    var f = U.ui.filters;
    if (f.wallet && o.wallet !== f.wallet) return false;
    if (scope === 'expenses' && f.cat && o.cat !== f.cat) return false;
    if (f.from && o.date < f.from) return false;
    if (f.to && o.date > f.to) return false;
    if (f.q) {
      var hay = ((o.title || '') + ' ' + (o.name || '') + ' ' + (o.item || '') + ' ' + (o.note || '') + ' ' + (o.person || '')).toLowerCase();
      if (hay.indexOf(f.q.toLowerCase()) < 0) return false;
    }
    return true;
  }

  /* ================= الرئيسية ================= */
  window.Screens.home = function () {
    var ym = U.ui.month, sum = S.summary(ym);
    var cats = S.catRows(ym);
    var total = sum.expTotal;
    var bankTotal = S.state.wallets.reduce(function (a, w) { return a + S.walletBalance(w.id); }, 0);
    var hasData = S.state.expenses.length || S.state.extra.length || S.state.shopping.length || S.state.transactions.length || (+S.state.settings.salary > 0);
    var hasRecords = S.state.expenses.length || S.state.extra.length || S.state.shopping.length || S.state.transactions.length ||
      S.state.installments.length || S.state.bankTx.length || S.state.loans.length || (S.state.goals || []).length;
    var st = S.state.settings;

    var html = '';

    if (!hasData) {
      html += '<div class="card"><div class="card-title"><span class="t">' + ic('info') + ' ابدأ من هنا</span></div>' +
        '<p class="muted" style="font-size:13.5px">حدد راتبك الشهري الأول، وبعدها سجّل أول مصروف.</p>' +
        '<button class="btn" id="goSet" type="button" style="margin-top:10px">حدد راتبك</button></div>';
    }

    html += '<div class="big">' +
      '<div class="lbl">' + (hasRecords ? 'الرصيد المتبقي من الراتب' : 'راتبك الشهر ده') + '</div>' +
      '<div class="num">' + MN(sum.remaining) + ' <small>' + esc(S.state.settings.currency) + '</small></div>' +
      (hasRecords ? '<span class="pill">الراتب: ' + MN(sum.salary) + ' ' + esc(S.state.settings.currency) + '</span>' : '') +
      (sum.carry ? '<span class="pill" style="margin-inline-start:6px">مرحّل: ' + MN(sum.carry) + '</span>' : '') +
      '<span class="art" style="color:var(--gold)">' + ic('wallet') + '</span></div>';

    if (!hasRecords) {
      /* أول استخدام: مفيش أرقام لسه، فبنوري الخطوة الجاية بدل صفوف أصفار */
      html += '<div class="card start-card">' +
        '<div class="start-hello">' + (st.name ? 'أهلاً ' + esc(st.name) : 'أهلاً بيك') + '</div>' +
        '<div class="start-sub">دفترك فاضي وجاهز. سجّل أول حركة وكل حاجة هتتحسب لوحدها.</div>' +
        '<button class="btn" id="startExp" type="button">' + ic('plus', 'sm') + ' سجّل أول مصروف</button>' +
        '<div class="start-duo">' +
        '<button class="btn ghost" id="startExtra" type="button">دخل إضافي</button>' +
        '<button class="btn ghost" id="startShop" type="button">مشتريات</button>' +
        '</div></div>' +
        '<div class="card"><div class="card-title"><span class="t">' + ic('target') + ' خطوات سريعة</span></div>' +
        '<button class="qrow" id="qBudgets" type="button"><span class="emo">' + ic('chart') + '</span>' +
        '<span class="mid"><span class="nm">حدد حد صرف لكل فئة</span><span class="meta">التطبيق ينبهك عند ٨٠٪ وعند التجاوز</span></span>' + ic('back', 'sm') + '</button>' +
        '<button class="qrow" id="qInstall" type="button"><span class="emo">' + ic('receipt') + '</span>' +
        '<span class="mid"><span class="nm">ضيف أقساطك</span><span class="meta">تقدم كل قسط وتاريخ التحرر</span></span>' + ic('back', 'sm') + '</button>' +
        '<button class="qrow" id="qGoals" type="button"><span class="emo">' + ic('dollar') + '</span>' +
        '<span class="mid"><span class="nm">حدد هدف توفير</span><span class="meta">تابع اللي جمعته ناحية الهدف</span></span>' + ic('back', 'sm') + '</button>' +
        '</div>';
    }

    if (hasRecords) {
    html += '<div class="stats">' +
      ring(sum.expTotal, 'مصاريف الشهر', '#b4372e') +
      ring(sum.profit, 'أرباح المعاملات', '#1f7a4d') +
      ring(sum.extraTotal, 'شغل إضافي', '#2f7d5b') +
      ring(bankTotal, 'رصيد المحافظ', '#9a7b1f') +
      '</div>';

    html += '<div class="card"><div class="card-title"><span class="t">' + ic('chart') + ' المصاريف حسب الفئة</span></div>' +
      '<div class="donut-wrap">' + U.donut(cats.slice(0, 6).map(function (r) { return { value: r.spent, color: r.cat.color }; })) +
      '<div class="legend">' + (cats.length ? cats.slice(0, 5).map(function (r) {
        return '<div class="leg"><span class="dot" style="background:' + r.cat.color + '"></span>' +
          '<span class="pct">' + (total > 0 ? Math.round((r.spent / total) * 100) : 0) + '%</span>' +
          '<span class="nm">' + esc(r.cat.name) + '</span>' +
          '<span class="amt">' + MN(r.spent) + '</span></div>';
      }).join('') : '<div class="muted" style="font-size:12.5px">مفيش مصاريف الشهر ده لسه</div>') + '</div></div></div>';

    html += '<div class="card"><div class="card-title"><span class="t">' + ic('chart') + ' مصاريف آخر ٦ شهور</span></div>' +
      U.barChart(U.last6()) + '</div>';
    }

    /* تنبيهات حد الصرف */
    var alerts = S.state.settings.budgetsOn ? S.budgetRows(ym).filter(function (r) { return r.state === 'over' || r.state === 'warn'; }) : [];
    if (alerts.length) {
      html += '<div class="card"><div class="card-title"><span class="t">' + ic('info') + ' حدود الفئات</span>' +
        '<span class="tag">' + alerts.length + ' تنبيه</span></div>' +
        alerts.slice(0, 3).map(function (r) {
          return '<div class="row" style="padding:8px 0"><span class="emo cat" style="background:' + r.cat.color + '1a;color:' + r.cat.color + '">' + ic((window.Screens._catIconName || function () { return 'tag'; })(r.cat.id)) + '</span><span class="mid">' +
            '<span class="nm">' + esc(r.cat.name) + ' ' + (r.state === 'over' ? '<span class="tag" style="color:#d9483f;border-color:#f0cdc9;background:#fdf1f0">تجاوزت</span>' : '<span class="tag">قربت</span>') + '</span>' +
            '<span class="meta">' + MN(r.spent) + ' من ' + MN(r.budget) + '</span>' +
            U.pbar(r.pct, r.state === 'over' ? '#d9483f' : r.state === 'warn' ? '#e8a33d' : '#1f9d57') + '</span>' +
            '<span class="amt ' + (r.state === 'over' ? 'neg' : '') + '">' + Math.round(r.pct * 100) + '%</span></div>';
        }).join('') +
        '<button class="btn ghost" id="goBudgets" type="button" style="margin-top:10px">حد الصرف</button></div>';
    }

    /* أهداف التوفير */
    var goals = S.state.goals || [];
    if (goals.length) {
      html += '<div class="card"><div class="card-title"><span class="t">' + ic('dollar') + ' أهداف التوفير</span></div>' +
        goals.slice(0, 2).map(function (g) {
          var gi = S.goalInfo(g);
          return '<div style="padding:6px 0"><div style="display:flex;justify-content:space-between;font-weight:700;font-size:14px">' +
            '<span>' + esc(g.name) + '</span><span>' + MN(gi.saved) + ' / ' + MN(gi.target) + '</span></div>' +
            U.pbar(gi.pct) + '</div>';
        }).join('') + '</div>';
    }

    return {
      html: html,
      fab: { label: 'مصروف جديد', onClick: function () { window.Screens._expenseForm(null); } },
      mount: function (root) {
        var gs = root.querySelector('#goSet'); if (gs) gs.onclick = function () { U.go('settings'); };
        var se = root.querySelector('#startExp'); if (se) se.onclick = function () { window.Screens._expenseForm(null); };
        var sx = root.querySelector('#startExtra'); if (sx) sx.onclick = function () { window.Screens._extraForm(null); };
        var ss = root.querySelector('#startShop'); if (ss) ss.onclick = function () { window.Screens._shopForm(null); };
        var qb = root.querySelector('#qBudgets'); if (qb) qb.onclick = function () { U.go('budgets'); };
        var qi = root.querySelector('#qInstall'); if (qi) qi.onclick = function () { U.go('bank'); };
        var qg = root.querySelector('#qGoals'); if (qg) qg.onclick = function () { U.go('goals'); };
        var gb = root.querySelector('#goBudgets'); if (gb) gb.onclick = function () { U.go('budgets'); };
      }
    };
  };

  function ring(val, cap, color) {
    return '<div class="stat"><div class="ring" style="--c:' + color + '">' + MN(val) + '</div><div class="cap">' + cap + '</div></div>';
  }
  function bar(pct, st) {
    var c = st === 'over' ? '#d9483f' : st === 'warn' ? '#e8a33d' : '#1f9d57';
    return '<span class="prog" style="display:block"><i style="width:' + Math.min(100, Math.round(pct * 100)) + '%;background:' + c + '"></i></span>';
  }

  /* ================= المصاريف ================= */
  window.Screens.expenses = function () {
    var ym = U.ui.month;
    var list = S.state.expenses.filter(function (e) { return S.ymOf(e.date) === ym && passFilter(e, 'expenses'); })
      .sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var sum = S.summary(ym);

    var html = filterBar('expenses');
    html += '<div class="totalcard"><div><div class="cap">' + ic('receipt', 'sm') + ' مصاريف شخصية</div>' +
      '<div class="val neg">' + M(sum.expTotal) + '</div></div>' +
      '<div style="text-align:end"><div class="cap muted">دخل إضافي للشهر</div><div class="val pos" style="font-size:19px">' + M(sum.bonus) + '</div></div></div>';

    html += '<div class="card">';
    if (!list.length) {
      html += '<div class="empty"><span class="e">' + ic('receipt', 'lg') + '</span>مفيش مصاريف في ' + S.monthName(ym) + ' لسه.<br>اضغط + وسجّل أول مصروف.</div>';
    } else {
      html += '<div class="list">' + list.map(function (e) {
        var isBonus = e.kind === 'bonus';
        var tags = [tag(S.cat(e.cat).name)];
        if (e.split && e.split.length > 1) tags.push(tag('مقسّم'));
        if (e.item) tags.push(tag(e.item));
        if (e.rule) tags.push(tag('متكرر'));
        return '<div class="row">' +
          catIcon(e.cat) +
          '<span class="mid"><span class="nm">' + esc(e.title || 'مصروف') + '</span>' +
          '<span class="meta">' + tags.join('') + '</span>' +
          '<span class="meta muted">' + dt(e.date) + (e.note ? ' · ' + esc(e.note) : '') + '</span></span>' +
          '<span class="amt ' + (isBonus ? 'pos' : 'neg') + '">' + (isBonus ? '+' : '−') + MN(e.amount) + '</span>' +
          acts(e.id) + '</div>';
      }).join('') + '</div>';
    }
    html += '</div>';

    return {
      html: html,
      fab: { label: 'مصروف جديد', onClick: function () { window.Screens._expenseForm(null); } },
      mount: function (root) {
        wireFilter(root, 'expenses');
        wire(root, function (id) { window.Screens._expenseForm(find(S.state.expenses, id)); },
          function (id) { delFrom(S.state.expenses, id); });
      }
    };
  };

  /* ---------- نموذج المصروف ---------- */
  window.Screens._expenseForm = function (ex) {
    var isNew = !ex;
    ex = ex || { kind: 'expense', date: S.todayISO(), cat: 'food', wallet: S.state.wallets[0].id, need: '' };
    var cats = S.state.cats;
    var splitOn = !!(ex.split && ex.split.length > 1);

    var fields = [
      { key: 'kind', label: 'النوع', type: 'select', value: ex.kind || 'expense', options: [{ v: 'expense', label: 'مصروف (يخصم من الراتب)' }, { v: 'bonus', label: 'دخل إضافي للشهر (مكافأة)' }] },
      { key: 'title', label: 'البيان', type: 'text', value: ex.title || '', required: true, placeholder: 'إيجار الشقة' },
      { key: 'amount', label: 'المبلغ', type: 'amount', value: ex.amount == null ? '' : ex.amount, required: true, hintHTML: 'حاسبة جوه الخانة: <code>1200+300</code> أو <code>1500*2</code>' },
      { key: 'cat', label: 'الفئة', type: 'select', value: ex.cat || 'food', options: catOptions() },
      { key: 'need', label: 'ضروري / عادي / غير ضروري', type: 'select', value: ex.need || '', options: [{ v: '', label: 'تلقائي حسب الفئة' }, { v: 'need', label: 'ضروري' }, { v: 'normal', label: 'عادي' }, { v: 'extra', label: 'غير ضروري' }] },
      { key: 'item', label: 'الصنف (اختياري)', type: 'text', value: ex.item || '', list: 'itemList', placeholder: 'بقالة، بنزين، دوا…' },
      { key: 'date', label: 'التاريخ', type: 'date', value: ex.date || S.todayISO() },
      { key: 'wallet', label: 'المحفظة', type: 'select', value: ex.wallet || S.state.wallets[0].id, options: walletOptions() },
      { key: 'note', label: 'ملاحظة', type: 'textarea', value: ex.note || '' }
    ];

    var extraHTML = itemListHTML() +
      '<div class="switch"><div class="lab">تقسيم على أكتر من فئة<small>المبلغ الكلي يتوزّع، والتطبيق يرفض لو فيه باقي</small></div>' +
      '<button type="button" class="tog' + (splitOn ? ' on' : '') + '" id="splitTog"><i></i></button></div>' +
      '<div id="splitBox"' + (splitOn ? '' : ' hidden') + ' style="margin:6px 0 12px">' +
      '<div id="splitRows"></div>' +
      '<button type="button" class="btn ghost" id="addSplit" style="padding:10px;font-size:14px">+ أضف فئة</button>' +
      '<div class="hint" id="splitLeft" style="margin-top:6px"></div></div>' +
      (isNew ? '<div class="switch" style="margin-top:6px"><div class="lab">يتكرر تلقائي<small>أسبوعي / شهري / سنوي</small></div>' +
        '<button type="button" class="tog" id="repTog"><i></i></button></div>' +
        '<div id="repBox" hidden style="margin:6px 0 12px">' +
        '<div class="field"><label>كل</label><select id="repEvery"><option value="weekly">أسبوع</option><option value="monthly" selected>شهر</option><option value="yearly">سنة</option></select></div>' +
        '<div class="field"><label>تاريخ النهاية (اختياري)</label><input type="date" id="repEnd"></div></div>' : '');

    U.formSheet({
      title: isNew ? 'سجّل مصروف' : 'عدّل مصروف',
      fields: fields,
      extraHTML: extraHTML,
      onDelete: isNew ? null : function () {
        S.remove(S.state.expenses, ex.id); U.render(); U.toast('اتمسح');
      },
      mount: function (root) {
        var rowsBox = root.querySelector('#splitRows');
        var leftEl = root.querySelector('#splitLeft');
        var tog = root.querySelector('#splitTog');
        var box = root.querySelector('#splitBox');

        function amountNow() {
          var a = root.querySelector('[data-k="amount"]');
          var n = S.parseAmount(a.value);
          return isNaN(n) ? 0 : n;
        }
        function refreshLeft() {
          var tot = amountNow(), used = 0;
          rowsBox.querySelectorAll('[data-sp]').forEach(function (r) {
            var v = S.parseAmount(r.querySelector('input').value);
            used += isNaN(v) ? 0 : v;
          });
          var left = Math.round((tot - used) * 100) / 100;
          leftEl.textContent = 'المبلغ الكلي ' + S.fmt(tot) + ' — الموزّع ' + S.fmt(used) + ' — الباقي ' + S.fmt(left);
          leftEl.style.color = Math.abs(left) < 0.005 ? '#1f9d57' : '#d9483f';
          return left;
        }
        function addRow(catId, amt) {
          var r = document.createElement('div');
          r.setAttribute('data-sp', '1');
          r.style.cssText = 'display:flex;gap:6px;margin-bottom:8px;align-items:center';
          r.innerHTML = '<select style="flex:1;background:#faf7f0;border:1px solid #e9e2d2;border-radius:12px;padding:9px;font-size:13.5px">' +
            cats.map(function (c) { return '<option value="' + c.id + '"' + (c.id === catId ? ' selected' : '') + '>' + esc(c.emoji + ' ' + c.name) + '</option>'; }).join('') + '</select>' +
            '<input type="text" inputmode="text" value="' + (amt || '') + '" placeholder="0" style="width:96px;background:#faf7f0;border:1px solid #e9e2d2;border-radius:12px;padding:9px;font-size:13.5px">' +
            '<button type="button" style="color:#d9483f;padding:6px">' + ic('close', 'sm') + '</button>';
          r.querySelector('button').onclick = function () { r.remove(); refreshLeft(); };
          r.querySelectorAll('input,select').forEach(function (el) { el.oninput = refreshLeft; el.onchange = refreshLeft; });
          rowsBox.appendChild(r);
        }
        if (splitOn) ex.split.forEach(function (sp) { addRow(sp.cat, sp.amount); });
        tog.onclick = function () {
          var on = !tog.classList.contains('on');
          tog.classList.toggle('on', on);
          box.hidden = !on;
          if (on && !rowsBox.children.length) { addRow(ex.cat, ''); }
          refreshLeft();
        };
        root.querySelector('#addSplit').onclick = function () { addRow('other', ''); refreshLeft(); };
        var aIn = root.querySelector('[data-k="amount"]');
        aIn.oninput = refreshLeft;
        refreshLeft();

        var repTog = root.querySelector('#repTog'), repBox = root.querySelector('#repBox');
        if (repTog) repTog.onclick = function () {
          var on = !repTog.classList.contains('on');
          repTog.classList.toggle('on', on);
          repBox.hidden = !on;
        };

        root._collectSplit = function () {
          if (!tog.classList.contains('on')) return null;
          var out = [];
          rowsBox.querySelectorAll('[data-sp]').forEach(function (r) {
            var c = r.querySelector('select').value;
            var v = S.parseAmount(r.querySelector('input').value);
            if (!isNaN(v) && v > 0) out.push({ cat: c, amount: v });
          });
          return out;
        };
        root._splitLeft = refreshLeft;
      },
      onSubmit: function (v, root) {
        var split = root._collectSplit ? root._collectSplit() : null;
        if (split) {
          var left = root._splitLeft();
          if (Math.abs(left) > 0.005) { U.toast('فيه باقي ' + S.fmt(left) + ' — وزّعه أو عدّل المبلغ'); return false; }
          if (!split.length) { U.toast('التقسيم فاضي'); return false; }
        }
        var obj = {
          id: ex.id, kind: v.kind, title: v.title, amount: v.amount, cat: v.cat,
          need: v.need || S.cat(v.cat).need, item: v.item, date: v.date, wallet: v.wallet, note: v.note,
          split: split && split.length > 1 ? split : null
        };
        S.upsert(S.state.expenses, obj);
        var repTog = root.querySelector('#repTog');
        if (repTog && repTog.classList.contains('on')) {
          var every = root.querySelector('#repEvery').value;
          var end = root.querySelector('#repEnd').value;
          S.state.recurring.push({
            id: S.uid('rc'), type: 'expense', every: every, start: S.stepDate(v.date, every), next: S.stepDate(v.date, every),
            endDate: end || '', active: true,
            tpl: { title: v.title, amount: v.amount, cat: v.cat, need: obj.need, item: v.item, wallet: v.wallet, note: v.note }
          });
          S.save();
          U.toast('اتحفظ + اتضاف للمتكرر');
        } else {
          U.toast('اتحفظ');
        }
        U.render();
      }
    });
  };

  /* ================= المعاملات ================= */
  window.Screens.transactions = function () {
    var ym = U.ui.month;
    var list = S.state.transactions.filter(function (t) { return S.ymOf(t.date) === ym && passFilter(t, 'transactions'); })
      .sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var sum = S.summary(ym);
    var html = filterBar('transactions');
    html += '<div class="duo">' +
      '<div class="card"><div class="cap">المدفوع</div><div class="val neg">' + M(sum.dealsCost) + '</div></div>' +
      '<div class="card"><div class="cap">المقبوض</div><div class="val pos">' + M(sum.dealsCollected) + '</div></div></div>';

    if (sum.dealsPending > 0) {
      html += '<div class="card tight" style="display:flex;justify-content:space-between;align-items:center">' +
        '<span style="font-weight:700;font-size:13.5px;display:flex;align-items:center;gap:5px">' + ic('clock', 'sm') + ' لسه متحصلش (' + list.filter(function (t) { return !(+t.collected > 0); }).length + ')</span>' +
        '<span class="amt" style="color:#b8901f">' + M(sum.dealsPending) + '</span></div>' +
        '<div class="hint" style="margin:-6px 4px 8px;color:#8a7440">مش محسوبة في الربح لحد ما تكتب المقبوض</div>';
    }

    html += '<div class="big"><div class="lbl">صافي الربح التراكمي</div>' +
      '<div class="num">' + MN(sum.profit) + ' <small>' + esc(S.state.settings.currency) + '</small></div>' +
      '<span class="art" style="color:var(--gold)">' + ic('dollar') + '</span></div>';

    html += '<div class="card"><div class="card-title"><span class="t">' + ic('arrows') + ' الصفقات</span></div>';
    if (!list.length) {
      html += '<div class="empty"><span class="e">' + ic('arrows', 'lg') + '</span>مفيش معاملات الشهر ده.</div>';
    } else {
      html += '<div class="list">' + list.map(function (t) {
        var c = +t.collected || 0, cost = +t.cost || 0, p = c > 0 ? c - cost : 0;
        return '<div class="row"><span class="emo">' + (c > 0 ? ic('arrows') : ic('clock')) + '</span>' +
          '<span class="mid"><span class="nm">' + esc(t.name || 'معاملة') + '</span>' +
          '<span class="meta">دفع ' + MN(cost) + ' · قبض ' + MN(c) + ' · ' + dt(t.date) + '</span>' +
          (c > 0 ? '<span class="meta">الربح في الصفقة: <b class="pos">' + MN(p) + '</b></span>' : '<span class="meta" style="color:#b8901f">لسه متقبضش</span>') +
          '</span><span class="amt ' + (c > 0 ? 'pos' : '') + '">' + (c > 0 ? '+' : '') + MN(p) + '</span>' + acts(t.id) + '</div>';
      }).join('') + '</div>';
    }
    html += '</div>';

    return {
      html: html,
      fab: { label: 'معاملة جديدة', onClick: function () { window.Screens._dealForm(null); } },
      mount: function (root) {
        wireFilter(root, 'transactions');
        wire(root, function (id) { window.Screens._dealForm(find(S.state.transactions, id)); }, function (id) { delFrom(S.state.transactions, id); });
      }
    };
  };

  window.Screens._dealForm = function (t) {
    var isNew = !t;
    t = t || { date: S.todayISO(), wallet: S.state.wallets[0].id };
    U.formSheet({
      title: isNew ? 'إضافة معاملة' : 'عدّل معاملة',
      fields: [
        { key: 'name', label: 'اسم الصفقة / المحل', type: 'text', value: t.name || '', required: true, placeholder: 'بيع تليفون' },
        { key: 'cost', label: 'المدفوع (التكلفة)', type: 'amount', value: t.cost == null ? '' : t.cost, hintHTML: 'حاسبة جوه الخانة: <code>1200+300</code>' },
        { key: 'collected', label: 'المقبوض (البيع)', type: 'amount', value: t.collected == null ? '' : t.collected, hint: 'سيبه فاضي لو لسه متقبضش' },
        { key: 'date', label: 'التاريخ', type: 'date', value: t.date || S.todayISO() },
        { key: 'wallet', label: 'المحفظة', type: 'select', value: t.wallet || S.state.wallets[0].id, options: walletOptions() },
        { key: 'note', label: 'ملاحظة', type: 'textarea', value: t.note || '' }
      ],
      onDelete: isNew ? null : function () { S.remove(S.state.transactions, t.id); U.render(); U.toast('اتمسحت'); },
      onSubmit: function (v) {
        S.upsert(S.state.transactions, { id: t.id, name: v.name, cost: v.cost || 0, collected: v.collected || 0, date: v.date, wallet: v.wallet, note: v.note });
        U.render(); U.toast('اتحفظت');
      }
    });
  };

  /* ================= السلف ================= */
  window.Screens.loans = function () {
    var out = S.state.loans.filter(function (l) { return l.dir === 'out'; });
    var inn = S.state.loans.filter(function (l) { return l.dir === 'in'; });
    function left(l) { return Math.max(0, (+l.principal || 0) - (+l.paid || 0)); }
    var outLeft = out.reduce(function (a, l) { return a + left(l); }, 0);
    var inLeft = inn.reduce(function (a, l) { return a + left(l); }, 0);

    var html = '<div class="duo">' +
      '<div class="card"><div class="cap">لي (متبقي يرجع لي)</div><div class="val pos">' + M(outLeft) + '</div></div>' +
      '<div class="card"><div class="cap">علي (متبقي أسدده)</div><div class="val neg">' + M(inLeft) + '</div></div></div>';

    html += section('أعطيت (لي)', '#1f9d57', out, left);
    html += section('أخذت (علي)', '#d9483f', inn, left);

    function section(title, color, arr, leftFn) {
      var s = '<div class="card"><div class="card-title"><span class="t"><span style="width:10px;height:10px;border-radius:50%;background:' + color + ';display:inline-block"></span> ' + title + '</span></div>';
      if (!arr.length) return s + '<div class="empty" style="padding:14px"><span class="e">' + ic('dollar', 'lg') + '</span>مفيش سلف هنا.</div></div>';
      s += '<div class="list">' + arr.map(function (l) {
        var rem = leftFn(l), paid = +l.paid || 0, prin = +l.principal || 0;
        var pct = prin > 0 ? paid / prin : 0;
        return '<div class="row"><span class="emo">' + ic('dollar') + '</span>' +
          '<span class="mid"><span class="nm">' + esc(l.person) + '</span>' +
          '<span class="meta">أصل ' + MN(prin) + ' · مدفوع ' + MN(paid) + ' · متبقي <b>' + MN(rem) + '</b></span>' +
          '<span class="meta">' + (l.due ? 'استحقاق ' + dt(l.due) : '') + (l.note ? ' · ' + esc(l.note) : '') + '</span>' +
          U.pbar(pct, color) + '</span>' +
          '<span style="display:flex;flex-direction:column;align-items:center;gap:2px">' +
          '<button type="button" data-pay="' + l.id + '" class="tag" style="padding:4px 10px">دفعة</button>' + acts(l.id) + '</span></div>';
      }).join('') + '</div></div>';
      return s;
    }

    return {
      html: html,
      fab: { label: 'سلفة جديدة', onClick: function () { window.Screens._loanForm(null); } },
      mount: function (root) {
        wire(root, function (id) { window.Screens._loanForm(find(S.state.loans, id)); }, function (id) { delFrom(S.state.loans, id); });
        root.querySelectorAll('[data-pay]').forEach(function (b) {
          b.onclick = function () {
            var l = find(S.state.loans, b.dataset.pay);
            U.formSheet({
              title: 'دفعة من ' + l.person, submitLabel: 'سجّل الدفعة',
              fields: [{ key: 'amt', label: 'المبلغ المدفوع', type: 'amount', required: true, hint: 'المتبقي: ' + S.fmt(left(l)) }],
              onSubmit: function (v) {
                l.paid = Math.round(((+l.paid || 0) + v.amt) * 100) / 100;
                S.save(); U.render(); U.toast('اتسجلت الدفعة');
              }
            });
          };
        });
      }
    };
  };

  window.Screens._loanForm = function (l) {
    var isNew = !l;
    l = l || { dir: 'out', date: S.todayISO() };
    U.formSheet({
      title: isNew ? 'إضافة سلفة' : 'عدّل سلفة',
      fields: [
        { key: 'person', label: 'اسم الشخص', type: 'text', value: l.person || '', required: true },
        { key: 'dir', label: 'النوع', type: 'select', value: l.dir || 'out', options: [{ v: 'out', label: 'أعطيت (لي — هيرجعلي)' }, { v: 'in', label: 'أخذت (علي — هسدده)' }] },
        { key: 'principal', label: 'المبلغ الأصلي', type: 'amount', value: l.principal == null ? '' : l.principal, required: true },
        { key: 'paid', label: 'المدفوع لحد دلوقتي', type: 'amount', value: l.paid == null ? 0 : l.paid },
        { key: 'due', label: 'تاريخ الاستحقاق', type: 'date', value: l.due || '' },
        { key: 'note', label: 'ملاحظة', type: 'textarea', value: l.note || '' }
      ],
      onDelete: isNew ? null : function () { S.remove(S.state.loans, l.id); U.render(); U.toast('اتمسحت'); },
      onSubmit: function (v) {
        S.upsert(S.state.loans, { id: l.id, person: v.person, dir: v.dir, principal: v.principal, paid: v.paid || 0, due: v.due, note: v.note, date: l.date || S.todayISO() });
        U.render(); U.toast('اتحفظت');
      }
    });
  };

  /* ================= الشغل الإضافي ================= */
  window.Screens.extra = function () {
    var ym = U.ui.month;
    var list = S.state.extra.filter(function (e) { return S.ymOf(e.date) === ym; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var sum = S.summary(ym);
    var html = '<div class="duo">' +
      '<div class="card"><div class="cap">الساعات</div><div class="val" style="color:#b8901f">' + MN(sum.extraHours) + ' ساعة</div></div>' +
      '<div class="card"><div class="cap">المستحق</div><div class="val pos">' + M(sum.extraTotal) + '</div></div></div>';

    html += '<div class="card"><div class="card-title"><span class="t">' + ic('bolt') + ' أيام الشغل الإضافي</span></div>';
    if (!list.length) {
      html += '<div class="empty"><span class="e">' + ic('bolt', 'lg') + '</span>مفيش شغل إضافي الشهر ده.</div>';
    } else {
      var groups = {};
      list.forEach(function (e) { (groups[e.date] = groups[e.date] || []).push(e); });
      var cum = 0;
      html += '<div class="list">' + Object.keys(groups).sort().reverse().map(function (d) {
        var items = groups[d];
        return items.map(function (e) {
          var amt = S.extraAmt(e); cum += amt;
          return '<div class="row"><span class="emo">' + ic('bolt') + '</span><span class="mid">' +
            '<span class="nm">' + esc(e.note || 'شيفت إضافي') + '</span>' +
            '<span class="meta">' + MN(e.hours) + ' ساعة × ' + MN(e.rate) + ' · ' + dt(e.date) + '</span>' +
            '<span class="meta" style="color:#b8901f">اللي صرفته التراكمي: <b>' + MN(cum) + '</b></span></span>' +
            '<span class="amt pos">+' + MN(amt) + '</span>' + acts(e.id) + '</div>';
        }).join('');
      }).join('') + '</div>';
    }
    html += '</div>';
    return {
      html: html,
      fab: { label: 'شغل إضافي', onClick: function () { window.Screens._extraForm(null); } },
      mount: function (root) { wire(root, function (id) { window.Screens._extraForm(find(S.state.extra, id)); }, function (id) { delFrom(S.state.extra, id); }); }
    };
  };

  window.Screens._extraForm = function (x) {
    var isNew = !x;
    x = x || { date: S.todayISO(), wallet: S.state.wallets[0].id };
    U.formSheet({
      title: isNew ? 'إضافة شغل إضافي' : 'عدّل',
      fields: [
        { key: 'date', label: 'التاريخ', type: 'date', value: x.date || S.todayISO() },
        { key: 'hours', label: 'عدد الساعات', type: 'number', value: x.hours == null ? '' : x.hours, required: true },
        { key: 'rate', label: 'سعر الساعة', type: 'amount', value: x.rate == null ? '' : x.rate, required: true },
        { key: 'wallet', label: 'المحفظة', type: 'select', value: x.wallet || S.state.wallets[0].id, options: walletOptions() },
        { key: 'note', label: 'ملاحظة', type: 'text', value: x.note || '', placeholder: 'شيفت إضافي' }
      ],
      onDelete: isNew ? null : function () { S.remove(S.state.extra, x.id); U.render(); U.toast('اتمسح'); },
      onSubmit: function (v) {
        S.upsert(S.state.extra, { id: x.id, date: v.date, hours: v.hours, rate: v.rate, wallet: v.wallet, note: v.note });
        U.render(); U.toast('اتحفظ');
      }
    });
  };

  /* ================= التسوق ================= */
  window.Screens.shopping = function () {
    var ym = U.ui.month;
    var list = S.state.shopping.filter(function (s) { return S.ymOf(s.date) === ym; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var total = list.reduce(function (a, s) { return a + (+s.price || 0); }, 0);
    var html = '<div class="totalcard"><div><div class="cap">' + ic('bag', 'sm') + ' التسوق</div><div class="val" style="color:#b8901f">' + M(total) + '</div></div>' +
      '<span class="tag">لا يخصم من الراتب</span></div>';
    html += '<div class="card">';
    if (!list.length) html += '<div class="empty"><span class="e">' + ic('bag', 'lg') + '</span>مفيش مشتريات الشهر ده.</div>';
    else {
      html += '<div class="list">' + list.map(function (s) {
        return '<div class="row"><span class="emo">' + ic('bag') + '</span><span class="mid">' +
          '<span class="nm">' + esc(s.item || 'مشترى') + '</span>' +
          '<span class="meta">' + tag(S.cat(s.cat).name) + '</span>' +
          '<span class="meta muted">' + dt(s.date) + (s.note ? ' · ' + esc(s.note) : '') + '</span></span>' +
          '<span class="amt">' + MN(s.price) + '</span>' + acts(s.id) + '</div>';
      }).join('') + '</div>';
    }
    html += '</div>';
    return {
      html: html,
      fab: { label: 'مشترى جديد', onClick: function () { window.Screens._shopForm(null); } },
      mount: function (root) { wire(root, function (id) { window.Screens._shopForm(find(S.state.shopping, id)); }, function (id) { delFrom(S.state.shopping, id); }); }
    };
  };

  window.Screens._shopForm = function (s) {
    var isNew = !s;
    s = s || { date: S.todayISO(), cat: 'clothes', wallet: S.state.wallets[0].id };
    U.formSheet({
      title: isNew ? 'إضافة مشتريات' : 'عدّل',
      fields: [
        { key: 'item', label: 'إيه اللي اشتريته؟', type: 'text', value: s.item || '', required: true },
        { key: 'cat', label: 'النوع', type: 'select', value: s.cat || 'clothes', options: catOptions() },
        { key: 'price', label: 'السعر', type: 'amount', value: s.price == null ? '' : s.price, required: true },
        { key: 'date', label: 'التاريخ', type: 'date', value: s.date || S.todayISO() },
        { key: 'wallet', label: 'المحفظة', type: 'select', value: s.wallet || S.state.wallets[0].id, options: walletOptions() },
        { key: 'note', label: 'ملاحظة', type: 'text', value: s.note || '' }
      ],
      onDelete: isNew ? null : function () { S.remove(S.state.shopping, s.id); U.render(); U.toast('اتمسح'); },
      onSubmit: function (v) {
        S.upsert(S.state.shopping, { id: s.id, item: v.item, cat: v.cat, price: v.price, date: v.date, wallet: v.wallet, note: v.note });
        U.render(); U.toast('اتحفظ');
      }
    });
  };

  /* مشترك مع الشاشات التانية */
  window.Screens._catIconName = function (id) { return CAT_ICON[id] || 'tag'; };
  window.Screens._helpers = { catIcon: catIcon, walletOptions: walletOptions, catOptions: catOptions, acts: acts, wire: wire, find: find, delFrom: delFrom, bar: bar, itemListHTML: itemListHTML };
})();
