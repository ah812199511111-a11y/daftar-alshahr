/* ===== دفتر الشهر — شاشات المزيد: البنك، كشف الحساب، الأرقام، الظبط، حد الصرف، المتكرر، الأهداف، الزكاة ===== */
(function () {
  'use strict';
  var S = window.Store, U = window.UI, esc = U.esc, ic = U.ic, M = U.M, MN = U.MN;
  var H = function () { return window.Screens._helpers; };

  function money0(n) { return U.hidden() ? '••••' : S.money(n); }
  function dt(v) { return '<span class="dt">' + esc(v || '') + '</span>'; }
  function backBar(title, sub) {
    /* زرار الرجوع بقى ثابت في الهيدر (بيظهر في كل شاشة داخلية) — هنا سطر السياق بس */
    if (!sub) return '<div class="no-print" style="height:2px"></div>';
    return '<div class="no-print" style="margin:0 0 8px"><span class="muted" style="font-size:12.5px">' + esc(sub) + '</span></div>';
  }
  function wireBack(root) {
    var b = root.querySelector('[data-back]');
    if (b) b.onclick = function () { U.back(); };
  }

  /* ================= المزيد ================= */
  window.Screens.more = function () {
    var items = [
      { id: 'bank', ic: 'bank', t: 'البنك والأقساط', s: 'الأرصدة، الأقساط، الإيداع والتحويل' },
      { id: 'statement', ic: 'receipt', t: 'كشف الشهر', s: 'الشهر الحالي وأي شهر سابق' },
      { id: 'report', ic: 'chart', t: 'الأرقام', s: 'ملخص وفئات وأصناف وتصدير' },
      { id: 'budgets', ic: 'target', t: 'حد الصرف', s: 'حد لكل فئة وتنبيه عند ٨٠٪' },
      { id: 'recurring', ic: 'repeat', t: 'المتكرر', s: 'فواتير وإيجار بتتسجل لوحدها' },
      { id: 'goals', ic: 'dollar', t: 'أهداف التوفير', s: 'هدف بمبلغ وتاريخ وشريط تقدم' },
      { id: 'zakat', ic: 'moon', t: 'حساب الزكاة', s: 'فلوس وذهب بالجرام والعيار' },
      { id: 'settings', ic: 'gear', t: 'الظبط', s: 'الراتب، العملة، القفل، النسخة الاحتياطية' }
    ];
    var html = items.map(function (i) {
      return '<button class="menu-item" type="button" data-go="' + i.id + '">' +
        '<span class="emo">' + ic(i.ic) + '</span><span>' + esc(i.t) + '<small>' + esc(i.s) + '</small></span>' +
        '<span class="go">' + ic('back', 'sm') + '</span></button>';
    }).join('');
    html += '<div class="note-box" style="margin-top:14px">كل بياناتك محفوظة على جهازك بس. مفيش سيرفر ومفيش حساب، والتطبيق شغال من غير نت.</div>';
    return {
      html: html, fab: false,
      mount: function (root) {
        root.querySelectorAll('[data-go]').forEach(function (b) { b.onclick = function () { U.go(b.dataset.go); }; });
      }
    };
  };

  /* ================= البنك والأقساط ================= */
  window.Screens.bank = function () {
    var wallets = S.state.wallets;
    var sel = U.ui.bankWallet || wallets[wallets.length - 1].id;
    U.ui.bankWallet = sel;
    var w = S.wallet(sel);
    var bal = S.walletBalance(sel);
    var tx = S.state.bankTx.filter(function (t) { return t.wallet === sel; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var insts = S.state.installments;

    var html = backBar('البنك والأقساط');
    html += '<div class="stats" style="gap:6px;margin-bottom:10px">' + wallets.map(function (x) {
      var on = x.id === sel;
      return '<button type="button" data-w="' + x.id + '" class="stat" style="background:' + (on ? '#fff' : 'transparent') + ';border:' + (on ? '1.5px solid var(--gold-l)' : '1px solid #e6dfcd') + ';border-radius:16px;padding:8px 4px">' +
        '<div style="display:flex;justify-content:center;color:' + (on ? 'var(--gold)' : '#8a857a') + '">' + ic((x.name || '').indexOf('بنك') >= 0 || x.id.indexOf('bank') >= 0 ? 'bank' : 'wallet', 'sm') + '</div>' +
        '<div style="font-size:12.5px;font-weight:800;color:' + (on ? 'var(--gold)' : '#3b3830') + '">' + MN(S.walletBalance(x.id)) + '</div>' +
        '<div class="cap">' + esc(x.name) + '</div></button>';
    }).join('') + '</div>';

    html += '<div class="big"><div class="lbl">رصيد ' + esc(w.name) + '</div>' +
      '<div class="num">' + MN(bal) + ' <small>' + esc(S.state.settings.currency) + '</small></div>' +
      '<span class="pill">بيتحسب من العمليات المسجلة</span><span class="art" style="color:var(--gold)">' + ic('wallet') + '</span></div>';

    html += '<div style="display:flex;gap:8px;margin:10px 0">' +
      '<button class="btn" type="button" data-act="tx" style="margin:0;padding:11px;font-size:14px">إيداع / سحب</button>' +
      '<button class="btn ghost" type="button" data-act="tr" style="margin:0;padding:11px;font-size:14px">تحويل</button>' +
      '<button class="btn ghost" type="button" data-act="wal" style="margin:0;padding:11px;font-size:14px">محفظة</button></div>';

    html += '<div class="card"><div class="card-title"><span class="t">' + ic('target') + ' الأقساط</span>' +
      '<button type="button" data-act="inst" class="tag" style="padding:3px 10px">+ قسط</button></div>';
    if (!insts.length) html += '<div class="empty" style="padding:14px"><span class="e">' + ic('target', 'lg') + '</span>مفيش أقساط مسجلة.</div>';
    else {
      html += '<div class="list">' + insts.map(function (i) {
        var g = S.instInfo(i);
        return '<div class="row" style="align-items:flex-start">' +
          '<span class="daybadge">' + esc(i.day || 1) + '</span>' +
          '<span class="mid"><span class="nm">' + esc(i.name) + '</span>' +
          '<span class="meta">القسط ' + MN(g.monthly) + ' · متبقي ' + MN(g.remaining) + ' من ' + MN(g.total) + '</span>' +
          '<span class="meta">' + g.left + ' شهر فاضل · يخلص ' + dt(g.freeDate) + '</span>' +
          U.pbar(g.pct) +
          (g.late ? '<span class="meta" style="color:#d9483f">متأخر عن ' + dt(g.nextDue) + ' — المدة بتزيد</span>' : '<span class="meta muted">القسط الجاي ' + dt(g.nextDue) + '</span>') +
          '</span>' +
          '<span style="display:flex;flex-direction:column;align-items:center;gap:3px">' +
          '<button type="button" class="tag" data-payinst="' + i.id + '" style="padding:4px 9px">دفع</button>' +
          '<span class="acts"><button type="button" data-edit="' + i.id + '">' + ic('edit', 'sm') + '</button>' +
          '<button type="button" data-del="' + i.id + '">' + ic('trash', 'sm') + '</button></span></span></div>';
      }).join('') + '</div>';
    }
    html += '</div>';

    html += '<div class="card"><div class="card-title"><span class="t">' + ic('bank') + ' حركات ' + esc(w.name) + '</span></div>';
    if (!tx.length) html += '<div class="empty" style="padding:14px"><span class="e">' + ic('bank', 'lg') + '</span>مفيش حركات.</div>';
    else {
      html += '<table class="tbl"><thead><tr><th>التاريخ</th><th>العملية</th><th>المبلغ</th></tr></thead><tbody>' +
        tx.slice(0, 12).map(function (t) {
          return '<tr><td>' + dt(t.date) + '</td><td>' + (t.kind === 'withdraw' ? 'سحب' : 'إيداع') + (t.note ? ' — ' + esc(t.note) : '') + '</td>' +
            '<td class="' + (t.kind === 'withdraw' ? 'neg' : 'pos') + '">' + (t.kind === 'withdraw' ? '−' : '+') + MN(t.amount) + '</td></tr>';
        }).join('') + '</tbody></table>';
    }
    html += '</div>';

    html += '<div class="card"><div class="card-title"><span class="t">' + ic('arrows') + ' التحويلات</span></div>' +
      (S.state.transfers.length ? '<div class="list">' + S.state.transfers.slice(-6).reverse().map(function (t) {
        return '<div class="row" style="padding:8px 0"><span class="emo">' + ic('arrows') + '</span><span class="mid">' +
          '<span class="nm">' + esc(S.wallet(t.from).name) + ' ← ' + esc(S.wallet(t.to).name) + '</span>' +
          '<span class="meta">' + dt(t.date) + (t.note ? ' · ' + esc(t.note) : '') + '</span></span>' +
          '<span class="amt">' + MN(t.amount) + '</span>' +
          '<span class="acts"><button type="button" data-deltr="' + t.id + '">' + ic('trash', 'sm') + '</button></span></div>';
      }).join('') + '</div>' : '<div class="empty" style="padding:12px"><span class="e">' + ic('arrows', 'lg') + '</span>مفيش تحويلات. التحويل مش مصروف ولا دخل — بيتحسب مرة واحدة.</div>') +
      '</div>';

    return {
      html: html, fab: false,
      mount: function (root) {
        wireBack(root);
        root.querySelectorAll('[data-w]').forEach(function (b) { b.onclick = function () { U.ui.bankWallet = b.dataset.w; U.render(); }; });
        root.querySelectorAll('[data-act]').forEach(function (b) {
          b.onclick = function () {
            var a = b.dataset.act;
            if (a === 'tx') bankTxForm(sel);
            if (a === 'tr') transferForm(sel);
            if (a === 'wal') walletForm();
            if (a === 'inst') instForm(null, sel);
          };
        });
        H().wire(root, function (id) { instForm(H().find(S.state.installments, id), sel); }, function (id) { H().delFrom(S.state.installments, id); });
        root.querySelectorAll('[data-payinst]').forEach(function (b) {
          b.onclick = function () {
            var i = H().find(S.state.installments, b.dataset.payinst);
            var g = S.instInfo(i);
            U.confirmSheet({
              title: 'دفع قسط ' + i.name,
              text: 'هيتسجل قسط ' + S.fmt(g.monthly) + ' ويتخصم من ' + S.wallet(i.wallet || sel).name + '، والمتبقي يبقى ' + S.fmt(Math.max(0, g.remaining - g.monthly)) + '.',
              okLabel: 'ادفع',
              onOk: function () {
                i.paidMonths = (+i.paidMonths || 0) + 1;
                S.state.bankTx.push({ id: S.uid('bt'), date: S.todayISO(), kind: 'withdraw', amount: g.monthly, note: 'قسط ' + i.name, wallet: i.wallet || sel });
                S.save(); U.render(); U.toast('اتسجل القسط');
              }
            });
          };
        });
        root.querySelectorAll('[data-deltr]').forEach(function (b) { b.onclick = function () { H().delFrom(S.state.transfers, b.dataset.deltr, 'التحويل هيتشال من المحفظتين.'); }; });
      }
    };
  };

  function bankTxForm(walletId) {
    U.formSheet({
      title: 'حركة على ' + S.wallet(walletId).name,
      fields: [
        { key: 'kind', label: 'نوع العملية', type: 'select', value: 'deposit', options: [{ v: 'deposit', label: 'إيداع' }, { v: 'withdraw', label: 'سحب' }] },
        { key: 'amount', label: 'المبلغ', type: 'amount', required: true },
        { key: 'date', label: 'التاريخ', type: 'date', value: S.todayISO() },
        { key: 'note', label: 'ملاحظة', type: 'text', value: '' }
      ],
      onSubmit: function (v) {
        S.state.bankTx.push({ id: S.uid('bt'), date: v.date, kind: v.kind, amount: v.amount, note: v.note, wallet: walletId });
        S.save(); U.render(); U.toast('اتسجلت');
      }
    });
  }
  function transferForm(fromId) {
    U.formSheet({
      title: 'تحويل بين المحافظ',
      fields: [
        { key: 'from', label: 'من', type: 'select', value: fromId, options: H().walletOptions() },
        { key: 'to', label: 'إلى', type: 'select', value: S.state.wallets[0].id, options: H().walletOptions() },
        { key: 'amount', label: 'المبلغ', type: 'amount', required: true },
        { key: 'date', label: 'التاريخ', type: 'date', value: S.todayISO() },
        { key: 'note', label: 'ملاحظة', type: 'text', value: '' }
      ],
      onSubmit: function (v) {
        if (v.from === v.to) { U.toast('اختار محفظتين مختلفتين'); return false; }
        S.state.transfers.push({ id: S.uid('tf'), from: v.from, to: v.to, amount: v.amount, date: v.date, note: v.note });
        S.save(); U.render(); U.toast('اتحول');
      }
    });
  }
  function walletForm() {
    U.formSheet({
      title: 'محفظة جديدة',
      fields: [
        { key: 'name', label: 'اسم المحفظة', type: 'text', required: true, placeholder: 'فودافون كاش' },
        { key: 'emoji', label: 'إيموجي', type: 'text', value: '💳' },
        { key: 'opening', label: 'الرصيد الافتتاحي', type: 'amount', value: 0 }
      ],
      onSubmit: function (v) {
        S.state.wallets.push({ id: S.uid('w'), name: v.name, emoji: v.emoji || '💳', opening: v.opening || 0 });
        S.save(); U.render(); U.toast('اتضافت');
      }
    });
  }
  function instForm(i, walletId) {
    var isNew = !i;
    i = i || { day: new Date().getDate(), startDate: S.todayISO(), wallet: walletId, active: true };
    U.formSheet({
      title: isNew ? 'قسط جديد' : 'عدّل قسط',
      fields: [
        { key: 'name', label: 'اسم القسط', type: 'text', value: i.name || '', required: true, placeholder: 'قسط موبايل' },
        { key: 'total', label: 'المبلغ اللي صرفته', type: 'amount', value: i.total == null ? '' : i.total, required: true },
        { key: 'monthly', label: 'القسط الشهري', type: 'amount', value: i.monthly == null ? '' : i.monthly, required: true },
        { key: 'months', label: 'عدد الأقساط', type: 'number', value: i.months == null ? '' : i.months, required: true },
        { key: 'paidMonths', label: 'الأقساط المدفوعة', type: 'number', value: i.paidMonths == null ? 0 : i.paidMonths },
        { key: 'day', label: 'يوم القسط في الشهر', type: 'number', value: i.day || 1 },
        { key: 'startDate', label: 'تاريخ أول قسط', type: 'date', value: i.startDate || S.todayISO() },
        { key: 'wallet', label: 'المحفظة', type: 'select', value: i.wallet || walletId, options: H().walletOptions() }
      ],
      onDelete: isNew ? null : function () { S.remove(S.state.installments, i.id); U.render(); U.toast('اتمسح'); },
      onSubmit: function (v) {
        S.upsert(S.state.installments, { id: i.id, name: v.name, total: v.total, monthly: v.monthly, months: v.months, paidMonths: v.paidMonths || 0, day: v.day || 1, startDate: v.startDate, wallet: v.wallet, active: true });
        U.render(); U.toast('اتحفظ');
      }
    });
  }

  /* ================= كشف الحساب ================= */
  window.Screens.statement = function () {
    var months = S.monthsWithData().slice(0, 6);
    if (months.indexOf(U.ui.month) < 0) months.unshift(U.ui.month);
    var html = backBar('كشف الشهر');
    html += months.map(function (m) {
      var s = S.summary(m);
      var rows = [
        ['الراتب', s.salary, ''],
        ['شغل إضافي', s.extraTotal, 'pos'],
        ['أرباح معاملات', s.profit, 'pos'],
        ['مصاريف شخصية', -s.expTotal, 'neg'],
        ['تسوق (بدون خصم)', s.shop, 'muted'],
        ['أقساط الشهر', -s.instDue, 'neg']
      ];
      if (s.carry) rows.push(['مرحّل من الشهر اللي فات', s.carry, 'pos']);
      return '<div class="card"><div class="card-title"><span class="t">' + ic('cal') + ' ' + S.monthName(m) +
        (m === S.nowYM() ? ' <span class="tag">الشهر الحالي</span>' : '') + '</span></div>' +
        rows.map(function (r) {
          var sg = r[2] === 'pos' ? '+' : r[2] === 'neg' ? '−' : '';
          return '<div class="sumrow"><span>' + esc(r[0]) + '</span><span class="v ' + r[2] + '">' + sg + MN(Math.abs(r[1])) + '</span></div>';
        }).join('') +
        '<div class="sumrow" style="border-top:2px solid #efe8d8;margin-top:4px"><span style="font-weight:800">الباقي</span><span class="v ' + (s.remaining >= 0 ? 'pos' : 'neg') + '">' + MN(s.remaining) + '</span></div>' +
        '<button class="btn ghost" type="button" data-detail="' + m + '" style="margin-top:10px">عرض تفاصيل الشهر</button></div>';
    }).join('');
    return {
      html: html, fab: false,
      mount: function (root) {
        wireBack(root);
        root.querySelectorAll('[data-detail]').forEach(function (b) { b.onclick = function () { detailSheet(b.dataset.detail); }; });
      }
    };
  };

  function detailSheet(m) {
    var rows = [];
    S.state.expenses.forEach(function (e) {
      if (S.ymOf(e.date) !== m) return;
      rows.push({ d: e.date, t: e.kind === 'bonus' ? 'دخل' : 'مصروف', icn: (window.Screens._catIconName && window.Screens._catIconName(e.cat)) || 'receipt', txt: e.title, amt: e.kind === 'bonus' ? (+e.amount || 0) : -(+e.amount || 0), cls: e.kind === 'bonus' ? 'pos' : 'neg' });
    });
    S.state.extra.forEach(function (e) { if (S.ymOf(e.date) === m) rows.push({ d: e.date, t: 'إضافي', icn: 'bolt', txt: (e.note || 'شغل إضافي'), amt: S.extraAmt(e), cls: 'pos' }); });
    S.state.shopping.forEach(function (e) { if (S.ymOf(e.date) === m) rows.push({ d: e.date, t: 'تسوق', icn: 'bag', txt: e.item, amt: -(+e.price || 0), cls: '' }); });
    S.state.transactions.forEach(function (t) {
      if (S.ymOf(t.date) !== m || !(+t.collected > 0)) return;
      rows.push({ d: t.date, t: 'معاملة', icn: 'arrows', txt: t.name, amt: (+t.collected || 0) - (+t.cost || 0), cls: 'pos' });
    });
    S.state.bankTx.forEach(function (t) { if (S.ymOf(t.date) === m) rows.push({ d: t.date, t: 'بنك', icn: 'bank', txt: (t.kind === 'withdraw' ? 'سحب' : 'إيداع') + (t.note ? ' — ' + t.note : ''), amt: t.kind === 'withdraw' ? -(+t.amount || 0) : (+t.amount || 0), cls: t.kind === 'withdraw' ? 'neg' : 'pos' }); });
    rows.sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    U.openSheet({
      title: 'كشف ' + S.monthName(m),
      body: rows.length ? '<div class="list">' + rows.map(function (r) {
        return '<div class="row" style="padding:9px 0"><span class="emo">' + ic(r.icn) + '</span>' +
          '<span class="mid"><span class="nm">' + esc(r.txt || r.t) + '</span>' +
          '<span class="meta">' + esc(r.t) + ' · ' + esc(r.d) + '</span></span>' +
          '<span class="amt ' + r.cls + '">' + (r.amt < 0 ? '−' : r.amt > 0 ? '+' : '') + MN(Math.abs(r.amt)) + '</span></div>';
      }).join('') + '</div>' : '<div class="empty"><span class="e">' + ic('receipt', 'lg') + '</span>مفيش حركات الشهر ده.</div>'
    });
  }

  /* ================= الأرقام ================= */
  window.Screens.report = function () {
    var ym = U.ui.month, s = S.summary(ym);
    var need = S.needTotals(ym);
    var needTotal = need.need + need.normal + need.extra;
    var comp = S.compareRows(ym);
    var items = S.itemRows(ym);
    var budgets = S.budgetRows(ym);

    var NIGHT = document.documentElement.getAttribute('data-theme') === 'night';
    var NC = NIGHT ? { need: '#34d399', normal: '#9fb0be', extra: '#fb7185' } : { need: '#15803d', normal: '#6e8b9b', extra: '#b5705a' };
    var html = backBar('الأرقام', S.monthName(ym));
    html += '<div class="print-head" style="margin:8px 0 14px"><div style="font-weight:800;font-size:20px">' + esc(window.CFG.name) + ' ' + esc(window.CFG.mark || '') + '</div>' +
      '<div class="muted">أرقام ' + S.monthName(ym) + '</div></div>';

    html += '<div class="card"><div class="card-title"><span class="t">' + ic('chart') + ' الملخص</span></div>' +
      row2('اللي صرفته على نفسك', -s.expTotal, 'neg') +
      row2('الشغل الإضافي', s.extraTotal, 'pos') +
      (s.bonus > 0 ? row2('مكافآت ودخل إضافي', s.bonus, 'pos') : '') +
      row2('مكسب المعاملات', s.profit, 'pos') +
      row2('التسوق (مش محسوب)', s.shop, '') +
      row2('أقساط الشهر', -s.instDue, 'neg') +
      row2('الراتب', s.salary, '') +
      '<div class="sumrow" style="border-top:2px solid #efe8d8"><span style="font-weight:800">الباقي</span><span class="v ' + (s.remaining >= 0 ? 'pos' : 'neg') + '">' + MN(s.remaining) + '</span></div></div>';

    html += '<div class="card"><div class="card-title"><span class="t">' + ic('info') + ' ضروري / عادي / غير ضروري</span></div>' +
      '<div class="donut-wrap">' + U.donut([
        { value: need.need, color: NC.need },
        { value: need.normal, color: NC.normal },
        { value: need.extra, color: NC.extra }
      ]) + '<div class="legend">' +
      [['ضروري', need.need, NC.need], ['عادي', need.normal, NC.normal], ['غير ضروري', need.extra, NC.extra]].map(function (r) {
        return '<div class="leg"><span class="dot" style="background:' + r[2] + '"></span>' +
          '<span class="pct">' + (needTotal > 0 ? Math.round((r[1] / needTotal) * 100) : 0) + '%</span>' +
          '<span class="nm">' + r[0] + '</span><span class="amt">' + MN(r[1]) + '</span></div>';
      }).join('') + '</div></div></div>';

    html += '<div class="card"><div class="card-title"><span class="t">' + ic('chart') + ' الفئات مقابل الشهر اللي فات</span></div>';
    if (!comp.length) html += '<div class="empty" style="padding:12px">مفيش بيانات كفاية.</div>';
    else {
      html += '<div class="list">' + comp.map(function (r) {
        var b = budgets.filter(function (x) { return x.cat.id === r.cat.id; })[0];
        var pctTxt = r.prev > 0 ? (r.diff >= 0 ? '+' : '−') + Math.round(Math.abs(r.pct) * 100) + '%' : (r.cur > 0 ? 'جديد' : '—');
        return '<div class="row" style="padding:9px 0"><span class="emo cat" style="background:' + r.cat.color + '1a;color:' + r.cat.color + '">' + ic((window.Screens._catIconName || function () { return 'tag'; })(r.cat.id)) + '</span>' +
          '<span class="mid"><span class="nm">' + esc(r.cat.name) + (b && b.state === 'over' ? ' <span class="tag" style="color:#d9483f;border-color:#f0cdc9;background:#fdf1f0">تجاوز حد الصرف</span>' : '') + '</span>' +
          '<span class="meta">' + MN(r.cur) + ' بدل ' + MN(r.prev) + '</span>' +
          (b && b.budget > 0 ? U.pbar(b.pct, b.state === 'over' ? '#d9483f' : b.state === 'warn' ? '#d97706' : '#1f9d57') : '') + '</span>' +
          '<span class="amt ' + (r.diff > 0 ? 'neg' : r.diff < 0 ? 'pos' : 'muted') + '" style="font-size:13px">' + pctTxt + '</span></div>';
      }).join('') + '</div>';
    }
    html += '</div>';

    var ups = comp.filter(function (r) { return r.diff > 0; }).slice(0, 3);
    if (ups.length) {
      html += '<div class="card"><div class="card-title"><span class="t">' + ic('up') + ' أعلى ٣ فئات زادت</span></div>' +
        ups.map(function (r, i) {
          return '<div class="sumrow"><span>' + (i + 1) + '. ' + esc(r.cat.name) + '</span><span class="v neg">+' + MN(r.diff) + '</span></div>';
        }).join('') + '</div>';
    }

    html += '<div class="card"><div class="card-title"><span class="t">' + ic('tag') + ' الأصناف الأكتر</span></div>';
    if (!items.length) html += '<div class="empty" style="padding:12px">مفيش أصناف متسجلة. اكتب «صنف» في المصروف وهو هيظهر هنا.</div>';
    else {
      html += '<div class="list">' + items.slice(0, 8).map(function (it) {
        return '<div class="row" style="padding:8px 0"><span class="emo">' + ic('tag') + '</span><span class="mid">' +
          '<span class="nm">' + esc(it.name) + '</span><span class="meta">' + it.count + ' مرة</span></span>' +
          '<span class="amt">' + MN(it.total) + '</span></div>';
      }).join('') + '</div>';
    }
    html += '</div>';

    html += '<div class="no-print" style="display:flex;gap:8px;margin:12px 0 4px">' +
      '<button class="btn" type="button" data-print style="margin:0;display:flex;align-items:center;justify-content:center;gap:6px">' + ic('print', 'sm') + ' طباعة / حفظ PDF</button>' +
      '<button class="btn ghost" type="button" data-csv style="margin:0;display:flex;align-items:center;justify-content:center;gap:6px">' + ic('down', 'sm') + ' CSV</button></div>';
    html += '<div class="note-box no-print">على الآيفون: اضغط طباعة بعدين «مشاركة» ← «حفظ في الملفات» عشان يتحفظ PDF.</div>';

    function row2(label, val, cls) {
      var sg = cls === 'pos' ? '+' : cls === 'neg' ? '−' : '';
      return '<div class="sumrow"><span>' + esc(label) + '</span><span class="v ' + cls + '">' + sg + MN(Math.abs(val)) + '</span></div>';
    }

    return {
      html: html, fab: false,
      mount: function (root) {
        wireBack(root);
        var pb = root.querySelector('[data-print]');
        if (pb) pb.onclick = function () { window.print(); };
        var cb = root.querySelector('[data-csv]');
        if (cb) cb.onclick = function () {
          var csv = '\ufeff' + S.csvFor(ym);
          var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'daftar-alshahr-' + ym + '.csv';
          document.body.appendChild(a); a.click(); a.remove();
          U.toast('اتنزّل ملف CSV');
        };
      }
    };
  };

  /* ================= حد الصرف ================= */
  window.Screens.budgets = function () {
    var ym = U.ui.month;
    var rows = S.state.cats.map(function (c) {
      var spent = S.catTotals(ym)[c.id] || 0;
      var budget = +c.budget || 0;
      return { c: c, spent: spent, budget: budget, pct: budget > 0 ? spent / budget : 0 };
    });
    var html = backBar('حد الصرف', S.monthName(ym));
    html += '<div class="card tight" style="display:flex;justify-content:space-between;align-items:center">' +
      '<div class="lab" style="font-weight:700;font-size:14px">تفعيل تنبيهات حد الصرف<small style="display:block;font-size:11px;color:#6f6b62">أخضر / أصفر عند ٨٠٪ / أحمر عند التجاوز</small></div>' +
      '<button type="button" class="tog' + (S.state.settings.budgetsOn ? ' on' : '') + '" id="bTog"><i></i></button></div>';
    html += '<div class="card"><div class="card-title"><span class="t">' + ic('target') + ' حد كل فئة</span></div>' +
      rows.map(function (r) {
        return '<div style="padding:8px 0;border-bottom:1px solid #f4efe4">' +
          '<div style="display:flex;align-items:center;gap:8px">' +
          '<span class="emo cat" style="width:34px;height:34px;flex-basis:34px;background:' + r.c.color + '1a;color:' + r.c.color + '">' + ic((window.Screens._catIconName || function () { return 'tag'; })(r.c.id)) + '</span>' +
          '<span style="flex:1;font-weight:700;font-size:14px">' + esc(r.c.name) + '</span>' +
          '<input type="text" inputmode="numeric" data-b="' + r.c.id + '" value="' + (r.budget || '') + '" placeholder="بدون حد" style="width:88px;text-align:center;background:#faf7f0;border:1px solid #e9e2d2;border-radius:11px;padding:7px;font-size:13.5px">' +
          '</div>' +
          (r.budget > 0 ? '<div style="display:flex;justify-content:space-between;font-size:11.5px;color:#6f6b62;margin-top:5px"><span>اتصرف ' + MN(r.spent) + ' من ' + MN(r.budget) + '</span><span style="font-weight:800;color:' + (r.pct > 1 ? '#d9483f' : r.pct >= 0.8 ? '#d97706' : '#1f9d57') + '">' + Math.round(r.pct * 100) + '%</span></div>' + U.pbar(r.pct, r.pct > 1 ? '#d9483f' : r.pct >= 0.8 ? '#d97706' : '#1f9d57') : '') +
          '</div>';
      }).join('') + '</div>';
    return {
      html: html, fab: false,
      mount: function (root) {
        wireBack(root);
        root.querySelector('#bTog').onclick = function () {
          S.state.settings.budgetsOn = !S.state.settings.budgetsOn; S.save(); U.render();
        };
        var t;
        root.querySelectorAll('[data-b]').forEach(function (inp) {
          inp.oninput = function () {
            clearTimeout(t);
            t = setTimeout(function () {
              var c = S.cat(inp.dataset.b);
              var v = S.parseAmount(inp.value);
              c.budget = isNaN(v) ? 0 : v;
              S.save(); U.render();
            }, 500);
          };
        });
      }
    };
  };

  /* ================= المتكرر ================= */
  window.Screens.recurring = function () {
    var html = backBar('المتكرر');
    var TYPE = { expense: 'مصروف', shopping: 'تسوق', extra: 'شغل إضافي', bank: 'بنك' };
    var EVERY = { weekly: 'كل أسبوع', monthly: 'كل شهر', yearly: 'كل سنة' };
    if (!S.state.recurring.length) {
      html += '<div class="card"><div class="empty"><span class="e">' + ic('repeat', 'lg') + '</span>مفيش عمليات متكررة.<br>من نموذج إضافة المصروف، فعّل «يتكرر تلقائي» واختار كل أسبوع/شهر/سنة.</div></div>';
    } else {
      html += '<div class="card"><div class="list">' + S.state.recurring.map(function (r) {
        var on = r.active !== false;
        return '<div class="row"><span class="emo">' + ic('repeat') + '</span><span class="mid">' +
          '<span class="nm">' + esc((r.tpl && r.tpl.title) || TYPE[r.type] || 'عملية') + '</span>' +
          '<span class="meta">' + esc(TYPE[r.type] || r.type) + ' · ' + esc(EVERY[r.every] || r.every) + ' · ' + MN((r.tpl && r.tpl.amount) || 0) + '</span>' +
          '<span class="meta">الجاي: ' + esc(r.next || '—') + (r.endDate ? ' · لين ' + esc(r.endDate) : '') + '</span></span>' +
          '<button type="button" class="tog' + (on ? ' on' : '') + '" data-tog="' + r.id + '"><i></i></button>' +
          '<span class="acts"><button type="button" data-del="' + r.id + '">' + ic('trash', 'sm') + '</button></span></div>';
      }).join('') + '</div></div>';
    }
    html += '<div class="note-box">المتكرر بيتسجل لوحده أول ما تفتح التطبيق في يوم الاستحقاق. لو التطبيق اتقفل فترة، بيتسجل اللي فات كله مرة واحدة.</div>';
    return {
      html: html, fab: false,
      mount: function (root) {
        wireBack(root);
        root.querySelectorAll('[data-tog]').forEach(function (b) {
          b.onclick = function () {
            var r = H().find(S.state.recurring, b.dataset.tog);
            r.active = r.active === false;
            S.save(); U.render();
          };
        });
        root.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { H().delFrom(S.state.recurring, b.dataset.del); }; });
      }
    };
  };

  /* ================= أهداف التوفير ================= */
  window.Screens.goals = function () {
    var html = backBar('أهداف التوفير');
    if (!S.state.goals.length) {
      html += '<div class="card"><div class="empty"><span class="e">' + ic('dollar', 'lg') + '</span>مفيش أهداف لسه. اعمل هدف زي «احتياطي ٣ شهور».</div></div>';
    } else {
      html += S.state.goals.map(function (g) {
        var gi = S.goalInfo(g);
        return '<div class="card"><div class="card-title"><span class="t">' + ic('dollar') + ' ' + esc(g.name) + '</span>' +
          '<span class="acts"><button type="button" data-edit="' + g.id + '">' + ic('edit', 'sm') + '</button>' +
          '<button type="button" data-del="' + g.id + '">' + ic('trash', 'sm') + '</button></span></div>' +
          '<div style="display:flex;justify-content:space-between;font-weight:800;font-size:17px"><span>' + MN(gi.saved) + '</span><span class="muted" style="font-size:13px">من ' + MN(gi.target) + '</span></div>' +
          U.pbar(gi.pct) +
          '<div class="meta" style="margin-top:6px;font-size:12px;color:#6f6b62">' +
          (gi.pct >= 1 ? 'خلص! بالهنا والشفا' : 'فاضل ' + MN(gi.left) + (gi.daysLeft != null ? ' · ' + (gi.daysLeft > 0 ? gi.daysLeft + ' يوم' : 'فات ميعاده') : '') + (gi.perMonth ? ' · تحوش ' + MN(gi.perMonth) + ' في الشهر' : '')) +
          '</div><button class="btn ghost" type="button" data-add="' + g.id + '" style="margin-top:10px">أضف مبلغ للتوفير</button></div>';
      }).join('');
    }
    return {
      html: html,
      fab: { label: 'هدف جديد', onClick: function () { goalForm(null); } },
      mount: function (root) {
        wireBack(root);
        H().wire(root, function (id) { goalForm(H().find(S.state.goals, id)); }, function (id) { H().delFrom(S.state.goals, id); });
        root.querySelectorAll('[data-add]').forEach(function (b) {
          b.onclick = function () {
            var g = H().find(S.state.goals, b.dataset.add);
            U.formSheet({
              title: 'توفير لـ ' + g.name,
              fields: [
                { key: 'amount', label: 'المبلغ', type: 'amount', required: true },
                { key: 'from', label: 'من محفظة', type: 'select', value: S.state.wallets[0].id, options: H().walletOptions() }
              ],
              onSubmit: function (v) {
                g.saved = Math.round(((+g.saved || 0) + v.amount) * 100) / 100;
                if (g.wallet && g.wallet !== v.from) {
                  S.state.transfers.push({ id: S.uid('tf'), from: v.from, to: g.wallet, amount: v.amount, date: S.todayISO(), note: 'توفير: ' + g.name });
                }
                S.save(); U.render(); U.toast('اتحوش');
              }
            });
          };
        });
      }
    };
  };
  function goalForm(g) {
    var isNew = !g;
    g = g || {};
    U.formSheet({
      title: isNew ? 'هدف توفير جديد' : 'عدّل الهدف',
      fields: [
        { key: 'name', label: 'اسم الهدف', type: 'text', value: g.name || '', required: true, placeholder: 'احتياطي ٣ شهور' },
        { key: 'target', label: 'المبلغ المطلوب', type: 'amount', value: g.target == null ? '' : g.target, required: true },
        { key: 'saved', label: 'المحوش لحد دلوقتي', type: 'amount', value: g.saved == null ? 0 : g.saved },
        { key: 'deadline', label: 'تاريخ الوصول', type: 'date', value: g.deadline || '' },
        { key: 'wallet', label: 'محفظة التوفير', type: 'select', value: g.wallet || S.state.wallets[S.state.wallets.length - 1].id, options: H().walletOptions() }
      ],
      onDelete: isNew ? null : function () { S.remove(S.state.goals, g.id); U.render(); },
      onSubmit: function (v) {
        S.upsert(S.state.goals, { id: g.id, name: v.name, target: v.target, saved: v.saved || 0, deadline: v.deadline, wallet: v.wallet });
        U.render(); U.toast('اتحفظ');
      }
    });
  }

  /* ================= الزكاة ================= */
  window.Screens.zakat = function () {
    var z = S.state.zakat;
    var info = S.zakatInfo();
    var html = backBar('حساب الزكاة');
    html += '<div class="card"><div class="card-title"><span class="t">' + ic('moon') + ' الفلوس اللي معاك</span></div>' +
      zField('cash', 'فلوس (كاش + بنك)', z.cash) +
      zField('other', 'أصول تانية للتجارة', z.other) +
      '<div class="field"><label>الذهب بالجرام</label><input type="text" inputmode="decimal" id="z-gold" value="' + (z.gold || '') + '" placeholder="0"></div>' +
      '<div class="field"><label>العيار</label><select id="z-karat">' + [24, 21, 18, 14].map(function (k) {
        return '<option value="' + k + '"' + (+z.karat === k ? ' selected' : '') + '>عيار ' + k + '</option>';
      }).join('') + '</select></div>' +
      '<div class="field"><label>سعر جرام الذهب (بالعملة بتاعتك)</label><input type="text" inputmode="decimal" id="z-price" value="' + (z.price || '') + '" placeholder="اكتب السعر بنفسك">' +
      '<div class="hint">التطبيق مش بيجيب سعر من نفسه — إنت اللي بتكتبه.</div></div></div>';

    html += '<div class="card gold"><div class="card-title"><span class="t">' + ic('info') + ' النتيجة</span></div>' +
      '<div class="sumrow"><span>قيمة الذهب</span><span class="v" id="z-gv">' + MN(info.goldValue) + '</span></div>' +
      '<div class="sumrow"><span>المال الخاضع للزكاة</span><span class="v" id="z-total">' + MN(info.total) + '</span></div>' +
      '<div class="sumrow"><span>النصاب (٨٥ جرام ذهب)</span><span class="v" id="z-nisab">' + MN(info.nisab) + '</span></div>' +
      '<div class="sumrow" style="border-top:2px solid #e8d9ae"><span style="font-weight:800">الزكاة (٢٫٥٪)</span>' +
      '<span class="v" id="z-due" style="color:' + (info.due ? '#1f9d57' : '#6f6b62') + '">' + (info.due ? MN(info.amount) : 'لسه تحت النصاب') + '</span></div></div>';
    html += '<div class="note-box">الحساب: (فلوس + أصول + قيمة الذهب) × ٢٫٥٪ لو وصلت النصاب وحال عليها الحول. راجع شيخك في حالتك.</div>';

    return {
      html: html, fab: false,
      mount: function (root) {
        wireBack(root);
        function recalc() {
          var g = S.parseAmount(root.querySelector('#z-gold').value) || 0;
          var p = S.parseAmount(root.querySelector('#z-price').value) || 0;
          var k = +root.querySelector('#z-karat').value;
          S.state.zakat.gold = g; S.state.zakat.price = p; S.state.zakat.karat = k;
          S.save();
          var i = S.zakatInfo();
          root.querySelector('#z-gv').textContent = MN(i.goldValue);
          root.querySelector('#z-total').textContent = MN(i.total);
          root.querySelector('#z-nisab').textContent = MN(i.nisab);
          var d = root.querySelector('#z-due');
          d.textContent = i.due ? MN(i.amount) : 'لسه تحت النصاب';
          d.style.color = i.due ? '#1f9d57' : '#6f6b62';
        }
        ['#z-gold', '#z-price', '#z-karat'].forEach(function (sel) {
          var el = root.querySelector(sel);
          el.oninput = recalc; el.onchange = recalc;
        });
        ['cash', 'other'].forEach(function (k) {
          var el = root.querySelector('#z-' + k);
          el.oninput = function () { S.state.zakat[k] = S.parseAmount(el.value) || 0; S.save(); recalc(); };
        });
      }
    };
  };
  function zField(k, label, val) {
    return '<div class="field"><label>' + esc(label) + '</label><input type="text" inputmode="decimal" id="z-' + k + '" value="' + (val || '') + '" placeholder="0"></div>';
  }

  /* ================= الظبط ================= */
  var ACCENTS = {
    gold: { g: 'var(--gold)', l: 'var(--gold)', soft: '#f7edcf' },
    green: { g: '#1f8a5b', l: '#34b37b', soft: '#e5f5ec' },
    blue: { g: '#2563eb', l: '#4f8ef7', soft: '#e6eefc' },
    rose: { g: '#c2337a', l: '#e0568f', soft: '#fbe7f0' },
    purple: { g: '#7c3aed', l: '#9d6bf5', soft: '#f0e8fe' },
    teal: { g: '#0f766e', l: '#2aa79b', soft: '#e0f4f1' }
  };
  window.Screens._accents = ACCENTS;

  window.Screens.settings = function () {
    var st = S.state.settings;
    var html = backBar('الظبط');
    html += '<div class="card"><div class="card-title"><span class="t">' + ic('wallet') + ' الراتب والشهر</span></div>' +
      '<div class="field"><label>اسمك (اختياري)</label><input type="text" id="s-name" value="' + esc(st.name || '') + '" placeholder="اسمك"></div>' +
      '<div class="field"><label>الراتب الشهري</label><input type="text" inputmode="decimal" id="s-salary" value="' + (st.salary ? S.fmt(st.salary) : '') + '" placeholder="0"></div>' +
      '<div class="field"><label>يوم تجديد الراتب</label><input type="number" id="s-day" value="' + (st.salaryDay || 1) + '" min="1" max="31"></div>' +
      '<div class="field"><label>العملة</label><select id="s-cur">' + window.CFG.currencies.map(function (c) {
        return '<option value="' + esc(c) + '"' + (c === st.currency ? ' selected' : '') + '>\u200F' + esc(c) + '\u200F</option>';
      }).join('') + '</select></div>' +
      '<button class="btn" type="button" id="saveMain">احفظ</button></div>';

    html += '<div class="card"><div class="card-title"><span class="t">' + ic('moon') + ' شكل التطبيق</span></div>' +
      '<div class="theme-pick">' +
      '<button type="button" class="theme-opt' + (st.theme !== 'night' ? ' on' : '') + '" data-theme-opt="light">' +
      '<span class="pv pv-light"><i style="background:#0f766e"></i><i style="background:#15803d"></i><i style="background:#dc2626"></i></span>أخضر هادي</button>' +
      '<button type="button" class="theme-opt' + (st.theme === 'night' ? ' on' : '') + '" data-theme-opt="night">' +
      '<span class="pv pv-night" style="background:#1b222a;border-color:#26303a"><i style="background:#34d399"></i><i style="background:#fb7185"></i><i style="background:#9fb0be"></i></span>أسود ليلي</button>' +
      '</div></div>';

    html += '<div class="card"><div class="card-title"><span class="t">' + ic('lock') + ' القفل</span></div>' +
      '<div class="sumrow"><span>قفل التطبيق</span><span class="v">' + (st.pinHash ? 'مقفول برقم سري' : 'مفتوح') + '</span></div>' +
      '<div class="sumrow"><span>فتح بالبصمة / الوش</span><span class="v">' + (st.bioId ? 'مفعّل' : 'مقفول') + '</span></div>' +
      '<button class="btn ghost" type="button" id="bioBtn" style="margin:2px 0 8px">' + (st.bioId ? 'إيقاف البصمة' : 'فعّل الفتح بالبصمة') + '</button>' +
      sw('hide', 'إخفاء كل المبالغ', 'تظهر •••• بدل الأرقام', st.hide) +
      '<div style="display:flex;gap:8px;margin-top:10px">' +
      (st.pinHash
        ? '<button class="btn ghost" type="button" id="pinChange" style="margin:0;flex:1">تغيير كلمة السر</button>' +
          '<button class="btn ghost" type="button" id="pinOff" style="margin:0;flex:1">إيقاف القفل</button>'
        : '<button class="btn ghost" type="button" id="pinOn" style="margin:0;flex:1">قفل التطبيق بكلمة سر</button>') +
      '</div>' +
      '<div class="hint">الرقم السري مطلوب كل ما تفتح التطبيق (أو البصمة). لو نسيته، الحل الوحيد مسح البيانات والبدء من جديد.</div></div>';

    html += '<div class="card"><div class="card-title"><span class="t">' + ic('target') + ' حد الصرف</span></div>' +
      sw('budgetsOn', 'تنبيهات حد الصرف', 'أصفر عند ٨٠٪ وأحمر عند التجاوز', st.budgetsOn) +
      sw('carryOver', 'ترحيل المتبقي للشهر الجاي', 'مقفول افتراضيًا', st.carryOver) + '</div>';

    html += '<div class="card"><div class="card-title"><span class="t">' + ic('bell') + ' التنبيهات</span></div>' +
      sw('notifLoans', 'تذكير بمواعيد السلف', 'والتطبيق مفتوح', st.notifLoans) +
      (st.notifLoans ? '<div class="field" style="margin-top:8px"><label>وقت التذكير</label><input type="time" id="s-ltime" value="' + esc(st.loansTime || '09:00') + '"></div>' : '') +
      sw('notifDaily', 'تذكير بتسجيل المصاريف', 'والتطبيق مفتوح', st.notifDaily) +
      (st.notifDaily ? '<div class="field" style="margin-top:8px"><label>وقت التذكير</label><input type="time" id="s-dtime" value="' + esc(st.dailyTime || '21:00') + '"></div>' : '') +
      '<div class="hint">التنبيهات دي جوه التطبيق. من غير سيرفر مفيش إشعارات وانت بره التطبيق.</div></div>';

    html += '<div class="card"><div class="card-title"><span class="t">' + ic('down') + ' نسخة احتياطية</span></div>' +
      '<button class="btn ghost" type="button" id="expJson" style="margin-bottom:8px">تصدير نسخة احتياطية (JSON)</button>' +
      '<button class="btn ghost" type="button" id="impJson" style="margin-bottom:8px">استيراد نسخة</button>' +
      '<input type="file" id="impFile" accept="application/json,.json" hidden>' +
      '<button class="btn danger" type="button" id="wipeBtn">امسح كل حاجة</button></div>';

    html += '<div class="card"><div class="card-title"><span class="t">' + ic('info') + ' عن التطبيق</span></div>' +
      '<div class="sumrow"><span>الاسم</span><span class="v">' + esc(window.CFG.name) + (window.CFG.mark ? ' ' + esc(window.CFG.mark) : '') + '</span></div>' +
      '<div class="sumrow"><span>الإصدار</span><span class="v">' + esc(window.CFG.version) + '</span></div>' +
      '<div class="sumrow"><span>التخزين</span><span class="v">على جهازك بس</span></div>' +
      '<div class="note-box" style="margin-top:10px">بياناتك مش بتطلع من الموبايل. لو مسحت التطبيق من غير نسخة احتياطية، البيانات تروح.</div></div>';

    function sw(key, label, sub, on) {
      return '<div class="switch"><div class="lab">' + esc(label) + '<small>' + esc(sub) + '</small></div>' +
        '<button type="button" class="tog' + (on ? ' on' : '') + '" data-sw="' + key + '"><i></i></button></div>';
    }

    return {
      html: html, fab: false,
      mount: function (root) {
        wireBack(root);
        root.querySelector('#saveMain').onclick = function () {
          st.name = String(root.querySelector('#s-name').value || '').trim();
          var sal = S.parseAmount(root.querySelector('#s-salary').value);
          st.salary = isNaN(sal) ? 0 : sal;
          st.salaryDay = Math.min(31, Math.max(1, +root.querySelector('#s-day').value || 1));
          st.currency = root.querySelector('#s-cur').value.replace(/\u200F/g, '');
          S.save(); U.toast('اتحفظ'); U.render();
        };
        root.querySelectorAll('[data-sw]').forEach(function (b) {
          b.onclick = function () {
            var k = b.dataset.sw;
            st[k] = !st[k]; S.save(); U.render();
            if (k === 'hide') U.applyTheme();
          };
        });
        var lt = root.querySelector('#s-ltime'); if (lt) lt.onchange = function () { st.loansTime = lt.value; S.save(); };
        var dt = root.querySelector('#s-dtime'); if (dt) dt.onchange = function () { st.dailyTime = dt.value; S.save(); };
        var pOn = root.querySelector('#pinOn'); if (pOn) pOn.onclick = function () { pinOnSheet(); };
        var bB = root.querySelector('#bioBtn'); if (bB) bB.onclick = function () { toggleBio(); };
        root.querySelectorAll('[data-theme-opt]').forEach(function (b) {
          b.onclick = function () {
            st.theme = b.dataset.themeOpt; S.save(); U.applyTheme(); U.render();
          };
        });
        var pCh = root.querySelector('#pinChange'); if (pCh) pCh.onclick = function () { pinChangeSheet(); };
        var pOf = root.querySelector('#pinOff'); if (pOf) pOf.onclick = function () { pinOffSheet(); };
        root.querySelector('#expJson').onclick = function () {
          var blob = new Blob([S.exportJSON()], { type: 'application/json' });
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'daftar-alshahr-backup-' + S.todayISO() + '.json';
          document.body.appendChild(a); a.click(); a.remove();
          U.toast('اتنزّلت النسخة الاحتياطية');
        };
        root.querySelector('#impJson').onclick = function () { root.querySelector('#impFile').click(); };
        root.querySelector('#impFile').onchange = function (e) {
          var f = e.target.files[0]; if (!f) return;
          var r = new FileReader();
          r.onload = function () {
            try { S.importJSON(String(r.result)); U.toast('اتستوردت'); U.render(); }
            catch (err) { U.toast('الملف مش صالح'); }
          };
          r.readAsText(f);
        };
        root.querySelector('#wipeBtn').onclick = function () {
          U.confirmSheet({
            title: 'امسح كل حاجة', text: 'كل المصاريف والسلف والأقساط هتتمسح نهائي. اعمل نسخة احتياطية الأول لو محتاجها.', okLabel: 'امسح كله', danger: true,
            onOk: function () { S.reset(); U.go('home'); U.toast('اتمسح'); }
          });
        };
      }
    };
  };

  function pinOnSheet() {
    U.formSheet({
      title: 'رقم سري للتطبيق',
      fields: [
        { key: 'pin', label: 'رقم سري من ٥ أرقام', type: 'text', required: true },
        { key: 'pin2', label: 'تأكيد الرقم', type: 'text', required: true }
      ],
      onSubmit: function (v) {
        if (!/^[0-9]{5}$/.test(String(v.pin))) { U.toast('الرقم السري ٥ أرقام'); return false; }
        if (String(v.pin) !== String(v.pin2)) { U.toast('الرقمين مش زي بعض'); return false; }
        var salt = S.state.settings.pinSalt || S.randSalt();
        S.hashPin(String(v.pin), salt).then(function (h) {
          S.state.settings.pinSalt = salt; S.state.settings.pinHash = h; S.save();
          U.closeSheet(); U.toast('اتقفل التطبيق'); U.render();
        });
        return false;
      }
    });
  }

  function pinChangeSheet() {
    var st = S.state.settings;
    U.formSheet({
      title: 'غيّر الرقم السري',
      fields: [
        { key: 'old', label: 'الرقم السري الحالي', type: 'text', required: true },
        { key: 'pin', label: 'الرقم السري الجديد', type: 'text', required: true },
        { key: 'pin2', label: 'تأكيد الجديد', type: 'text', required: true }
      ],
      submitLabel: 'غيّر',
      onSubmit: function (v) {
        if (!/^[0-9]{5}$/.test(String(v.pin))) { U.toast('الرقم السري ٥ أرقام'); return false; }
        if (String(v.pin) !== String(v.pin2)) { U.toast('الرقمين مش زي بعض'); return false; }
        S.hashPin(String(v.old), st.pinSalt).then(function (h) {
          if (h !== st.pinHash) { U.toast('الرقم السري غلط'); return; }
          var salt = S.randSalt();
          S.hashPin(String(v.pin), salt).then(function (n) {
            st.pinSalt = salt; st.pinHash = n; S.save(); U.closeSheet(); U.toast('اتغير الرقم السري'); U.render();
          });
        });
        return false;
      }
    });
  }

  function pinOffSheet() {
    var st = S.state.settings;
    U.formSheet({
      title: 'إيقاف القفل',
      fields: [{ key: 'old', label: 'اكتب الرقم السري الحالي', type: 'text', required: true }],
      submitLabel: 'إيقاف القفل',
      onSubmit: function (v) {
        S.hashPin(String(v.old), st.pinSalt).then(function (h) {
          if (h !== st.pinHash) { U.toast('الرقم السري غلط'); return; }
          st.pinHash = null; S.save(); U.closeSheet(); U.toast('اتوقف القفل'); U.render();
        });
        return false;
      }
    });
  }


  function toggleBio() {
    var st = S.state.settings;
    if (st.bioId) {
      st.bioId = null; S.save(); U.toast('اتوقف فتح البصمة'); U.render(); return;
    }
    if (!U.bioAvailable()) { U.toast('الجهاز أو المتصفح مش بيدعم البصمة'); return; }
    U.bioEnroll().then(function (id) {
      st.bioId = id; S.save(); U.toast('البصمة اتفعّلت'); U.render();
    }).catch(function (e) {
      U.toast(e && e.name === 'NotAllowedError' ? 'اتلغت العملية' : 'مش عارفين نفعل البصمة');
    });
  }
})();
