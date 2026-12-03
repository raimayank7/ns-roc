/* Company and LLP desk (roc.niveshsahayak.in): one file per company or LLP with its statutory registers (members, directors and key
   managerial personnel, charges), meeting papers (notice, agenda, minutes) built from a resolutions library, and the year's ROC calendar
   with the per-day late fee of AOC-4 and MGT-7. Working: roccore.js (NSRoc, node scripts/test_roc.js). Files: data home meta
   'roc-files' + backup file. Screen words: NS.t('rc.*'); registers, notices and minutes are printed in English. Formats only. */
(function () {
  'use strict';
  var NS = window.NS, $ = NS.$, esc = NS.esc, R = window.NSRoc, root = $('#rc');
  if (!root || !R) return;
  function T(k, v) { return NS.t(k, v); }
  var fm = function (x) { return x == null || !isFinite(x) ? '–' : Number(x).toLocaleString('en-IN', { maximumFractionDigits: 2 }); };
  var fd = function (s) { return s ? NS.fmtDate(s) : '__________'; };
  var store = {}, cur = '', tab = 'co';
  var fyNow = new Date().getMonth() >= 3 ? new Date().getFullYear() + 1 : new Date().getFullYear();
  function uid() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function fresh() { return { id: uid(), at: Date.now(), kind: 'company', type: 'private', name: '', cin: '', regoff: '', email: '', inc: '', fyEnd: fyNow - 1, agm: '', first: false, auditor: '', frn: '', boards: [], directors: [], members: [], charges: [], meet: { kind: 'board', date: '', time: '11:00', place: '', chair: '', present: '', res: [], v: {} }, filed: { aoc4: '', mgt7: '' } }; }
  function f() { return store[cur]; }
  var saveT;
  function save() { if (f()) f().at = Date.now(); clearTimeout(saveT); saveT = setTimeout(function () { try { localStorage.setItem('ns-roc-cur', cur); } catch (e) {} NSStore.meta('roc-files', store).catch(function () {}); }, 400); }
  var TABS = ['co', 'reg', 'meet', 'cal'];
  var COLS = { directors: ['name', 'din', 'pan', 'desig', 'addr', 'from', 'to'], members: ['folio', 'name', 'addr', 'pan', 'cls', 'shares', 'nominal', 'paid', 'date', 'transfer'], charges: ['id', 'holder', 'amount', 'created', 'property', 'modified', 'satisfied'] };
  var DATE = { from: 1, to: 1, date: 1, created: 1, modified: 1, satisfied: 1 }, NUM = { shares: 1, nominal: 1, paid: 1, amount: 1 };

  function fid(path) { return 'f-' + String(path).replace(/[^A-Za-z0-9]+/g, '-'); }
  function inp(path, v, attrs) { return '<input id="' + fid(path) + '" data-p="' + path + '" value="' + esc(v == null ? '' : v) + '"' + (attrs == null ? '' : attrs) + '>'; }
  function fld(lab, path, v, wide, attrs) { return '<div class="f' + (wide ? ' wide' : '') + '"><label for="' + fid(path) + '">' + esc(lab) + '</label>' + inp(path, v, attrs) + '</div>'; }
  function sel(lab, path, v, opts) { return '<div class="f"><label>' + esc(lab) + '</label><select data-p="' + path + '">' + opts.map(function (o) { return '<option value="' + o + '"' + (String(o) === String(v) ? ' selected' : '') + '>' + esc(T('rc.o.' + o)) + '</option>'; }).join('') + '</select></div>'; }
  function shell() {
    var opts = Object.keys(store).sort(function (a, b) { return store[b].at - store[a].at; }).map(function (k) { return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + esc(store[k].name || T('rc.noname')) + '</option>'; }).join('');
    root.innerHTML = '<div class="cm-bar"><label class="cm-pick"><span>' + esc(T('rc.file')) + '</span> <select id="rc-file">' + opts + '</select></label>' +
      '<button type="button" class="btn sm" data-rc="new">' + esc(T('rc.new')) + '</button><button type="button" class="btn sm" data-rc="del">' + esc(T('rc.del')) + '</button>' +
      '<button type="button" class="btn sm" data-rc="bk">' + esc(T('rc.backup')) + '</button><label class="btn sm cm-file">' + esc(T('rc.restore')) + '<input type="file" accept=".nsbiz,.json,application/json" id="rc-open" hidden></label></div>' +
      '<div class="cm-tabs" role="tablist">' + TABS.map(function (k, i) { return '<button type="button" role="tab" class="btn sm' + (k === tab ? ' primary' : '') + '" aria-selected="' + (k === tab) + '" data-tab="' + k + '">' + (i + 1) + '. ' + esc(T('rc.t.' + k)) + '</button>'; }).join('') + '</div><div id="rc-body"></div>';
    body();
  }
  function rows(list) {
    var x = f(); return '<div class="cm-scroll"><table class="cm-grid rc-reg"><thead><tr>' + COLS[list].map(function (c) { return '<th scope="col">' + esc(T('rc.' + list + '.' + c)) + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' +
      x[list].map(function (r, i) { return '<tr>' + COLS[list].map(function (c) { return '<td>' + inp(list + '.' + i + '.' + c, r[c], (DATE[c] ? ' type="date"' : NUM[c] ? ' inputmode="decimal"' : '') + ' aria-label="' + esc(T('rc.' + list + '.' + c)) + '"') + '</td>'; }).join('') + '<td><button type="button" class="btn sm" data-rc="delrow" data-l="' + list + '" data-i="' + i + '" aria-label="' + esc(T('rc.delrow')) + '">✕</button></td></tr>'; }).join('') +
      '</tbody></table></div><div class="row"><button type="button" class="btn sm" data-rc="addrow" data-l="' + list + '">' + esc(T('rc.addrow')) + '</button></div>';
  }
  function body() {
    var x = f(), h = '';
    if (tab === 'co') {
      h = '<p class="note">' + esc(T('rc.h.co')) + '</p><div class="fgrid">' + sel(T('rc.c.kind'), 'kind', x.kind, ['company', 'llp']) + (x.kind === 'company' ? sel(T('rc.c.type'), 'type', x.type, ['private', 'small', 'opc', 'public']) : '') +
        fld(T('rc.c.name'), 'name', x.name, 1) + fld(T('rc.c.cin'), 'cin', x.cin, 0, ' autocapitalize="characters" spellcheck="false"') + fld(T('rc.c.inc'), 'inc', x.inc, 0, ' type="date"') + fld(T('rc.c.email'), 'email', x.email, 0, ' type="email"') + fld(T('rc.c.regoff'), 'regoff', x.regoff, 1) +
        fld(T('rc.c.auditor'), 'auditor', x.auditor) + fld(T('rc.c.frn'), 'frn', x.frn) + '</div><h3>' + esc(T('rc.reg.directors')) + '</h3>' + rows('directors');
    } else if (tab === 'reg') {
      h = '<p class="note">' + esc(T('rc.h.reg')) + '</p><h3>' + esc(T('rc.reg.members')) + '</h3>' + rows('members') + '<h3>' + esc(T('rc.reg.charges')) + '</h3>' + rows('charges') +
        '<div class="row"><button type="button" class="btn primary" data-rc="print">' + esc(T('rc.print')) + '</button></div><div id="rc-print">' + registers(x) + '</div>';
    } else if (tab === 'meet') {
      var m = x.meet, v = m.v;
      h = '<p class="note">' + esc(T('rc.h.meet')) + '</p><div class="fgrid">' + sel(T('rc.m.kind'), 'meet.kind', m.kind, ['board', 'agm', 'egm']) + fld(T('rc.m.date'), 'meet.date', m.date, 0, ' type="date"') + fld(T('rc.m.time'), 'meet.time', m.time, 0, ' type="time"') +
        fld(T('rc.m.place'), 'meet.place', m.place, 1) + fld(T('rc.m.chair'), 'meet.chair', m.chair) + fld(T('rc.m.present'), 'meet.present', m.present, 1) + '</div>' +
        (m.date ? '<p class="soft">' + esc(T('rc.m.noticeby', { d: fd(R.noticeBy(m.date, m.kind)) })) + '</p>' : '') +
        '<h3>' + esc(T('rc.m.resh')) + '</h3><div class="ix-docs">' + R.RES.filter(function (r) { return m.kind === 'board' ? r[1] === 'board' : r[1] !== 'board'; }).map(function (r) { return '<label class="chk"><input type="checkbox" data-res="' + r[0] + '"' + (m.res.indexOf(r[0]) >= 0 ? ' checked' : '') + '> ' + esc(r[2]) + '</label>'; }).join('') + '</div>' +
        '<h3>' + esc(T('rc.m.fill')) + '</h3><div class="fgrid">' + ['name', 'bank', 'amount', 'date', 'place', 'fy', 'years'].map(function (k) { return fld(T('rc.v.' + k), 'meet.v.' + k, v[k], 0, k === 'date' ? ' type="date"' : ''); }).join('') + '</div>' +
        '<div class="row"><button type="button" class="btn primary" data-rc="print">' + esc(T('rc.print')) + '</button><button type="button" class="btn" data-rc="copy">' + esc(T('rc.copy')) + '</button></div><div id="rc-print">' + meeting(x) + '</div>';
    } else {
      h = '<p class="note">' + esc(T('rc.h.cal')) + '</p><div class="fgrid">' + fld(T('rc.c.fyend'), 'fyEnd', x.fyEnd, 0, ' inputmode="numeric"') + (x.kind === 'company' ? fld(T('rc.c.agm'), 'agm', x.agm, 0, ' type="date"') + '<div class="f"><label class="chk"><input type="checkbox" data-p="first"' + (x.first ? ' checked' : '') + '> ' + esc(T('rc.c.first')) + '</label></div>' +
        fld(T('rc.f.aoc4'), 'filed.aoc4', x.filed.aoc4, 0, ' type="date"') + fld(T('rc.f.mgt7'), 'filed.mgt7', x.filed.mgt7, 0, ' type="date"') : '') + '</div>' +
        (x.kind === 'company' ? '<h3>' + esc(T('rc.bm.h')) + '</h3><p class="soft">' + esc(T('rc.bm.note')) + '</p><div class="fgrid">' + x.boards.map(function (b, i) { return fld(T('rc.bm.n', { n: i + 1 }), 'boards.' + i, b, 0, ' type="date"'); }).join('') + '</div><div class="row"><button type="button" class="btn sm" data-rc="addbm">' + esc(T('rc.bm.add')) + '</button></div>' : '') +
        '<div class="row"><button type="button" class="btn primary" data-rc="print">' + esc(T('rc.print')) + '</button></div><div id="rc-print">' + calSheet(x) + '</div>';
    }
    $('#rc-body').innerHTML = h;
  }

  /* ---------- printed (English) ---------- */
  var DISC = '<p class="cm-disc">Format only: prepared with Nivesh Sahayak Company and LLP Desk (roc.niveshsahayak.in). It is not legal or professional advice. Check the Companies Act 2013, the rules, the Secretarial Standards and the company\'s articles, and adapt the wording before use.</p>';
  function head(x, title) { return '<div class="cm-sheet"><p class="cm-tag">' + esc(x.name || '') + (x.cin ? ' (CIN ' + esc(x.cin) + ')' : '') + '</p><h2>' + esc(title) + '</h2>'; }
  function regTable(x, list, title, rule, labels) {
    return head(x, title) + '<p class="cm-sub">' + esc(rule) + '</p><div class="cm-scroll"><table class="cm-tbl"><tr><th>Sl.</th>' + labels.map(function (l) { return '<th>' + esc(l) + '</th>'; }).join('') + '</tr>' +
      x[list].map(function (r, i) { return '<tr><td>' + (i + 1) + '</td>' + COLS[list].map(function (c) { return '<td' + (NUM[c] ? ' class="n"' : '') + '>' + esc(DATE[c] ? (r[c] ? NS.fmtDate(r[c]) : '') : NUM[c] ? (r[c] ? fm(+r[c]) : '') : r[c] || '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</table></div>' + DISC + '</div>';
  }
  function registers(x) {
    return regTable(x, 'members', 'Register of members (Form MGT-1)', 'Section 88(1)(a) of the Companies Act 2013 and rule 3 of the Companies (Management and Administration) Rules 2014', ['Folio', 'Name', 'Address', 'PAN', 'Class of shares', 'No. of shares', 'Nominal value per share', 'Amount paid', 'Date of allotment / transfer in', 'Transfer out (date, to whom)']) +
      regTable(x, 'directors', 'Register of directors and key managerial personnel', 'Section 170(1) of the Companies Act 2013 and rule 17 of the Companies (Appointment and Qualification of Directors) Rules 2014', ['Name', 'DIN', 'PAN', 'Designation', 'Address', 'Date of appointment', 'Date of cessation']) +
      regTable(x, 'charges', 'Register of charges (Form CHG-7)', 'Section 85 of the Companies Act 2013 and rule 10 of the Companies (Registration of Charges) Rules 2014', ['Charge ID', 'Charge holder', 'Amount secured (Rs)', 'Date created', 'Property charged', 'Date modified', 'Date satisfied']);
  }
  function meeting(x) {
    var m = x.meet, v = Object.assign({ company: x.name, auditor: x.auditor, frn: x.frn }, m.v), board = m.kind === 'board', title = board ? 'Meeting of the Board of Directors' : m.kind === 'agm' ? 'Annual General Meeting' : 'Extraordinary General Meeting';
    var res = m.res.map(function (k) { return R.RES.filter(function (r) { return r[0] === k; })[0]; }).filter(Boolean), when = fd(m.date) + (m.time ? ' at ' + esc(m.time) : '');
    var h = '<div class="cm-sheet"><h2>' + esc(x.name || 'Name of the company') + '</h2><p class="cm-sub">' + (x.cin ? 'CIN: ' + esc(x.cin) + '<br>' : '') + 'Registered office: ' + esc(x.regoff || '__________') + '</p><h3>Notice of ' + esc(title) + '</h3>' +
      '<p>Notice is hereby given that the ' + esc(title) + ' of ' + esc(x.name || 'the Company') + ' will be held on ' + when + ' at ' + esc(m.place || x.regoff || '__________') + ' to transact the following business:</p><ol>' +
      res.map(function (r) { return '<li>' + esc(r[2]) + (r[1] === 'special' ? ' (special resolution)' : r[1] === 'ordinary' && !board ? ' (ordinary resolution)' : '') + '</li>'; }).join('') + (res.length ? '' : '<li>__________</li>') + '</ol>' +
      (board ? '' : '<p class="cm-foot">A member entitled to attend and vote may appoint a proxy to attend and vote instead of himself or herself; the proxy need not be a member (section 105). Explanatory statement under section 102 to be attached for special business.</p>') +
      '<p>By order of the Board<br><br>__________<br>' + esc(m.chair || 'Director') + '<br>Date: ' + fd(R.noticeBy(m.date, m.kind)) + '</p></div>';
    h += '<div class="cm-sheet"><h2>Minutes of the ' + esc(title) + '</h2><p class="cm-sub">' + esc(x.name || '') + ', held on ' + when + ' at ' + esc(m.place || x.regoff || '__________') + '</p>' +
      '<p><b>Present:</b> ' + esc(m.present || '__________') + '</p><p><b>Chairperson:</b> ' + esc(m.chair || '__________') + ' took the chair and, the quorum being present, called the meeting to order.</p>' +
      res.map(function (r, i) { return '<h3>' + (i + 1) + '. ' + esc(r[2]) + '</h3><p>' + esc(R.resText(r[0], v)) + '</p><p class="cm-foot">' + esc(r[3]) + (r[1] === 'special' ? '. Passed as a special resolution.' : '. The resolution was passed unanimously / by majority.') + '</p>'; }).join('') +
      '<p>There being no other business, the meeting ended with a vote of thanks to the chair.</p><p><br>__________<br>Chairperson<br>Date of signing: __________ &nbsp; Place: __________</p>' +
      '<p class="cm-foot">Under Secretarial Standard SS-1, draft minutes of a board meeting go to all directors within 15 days and are signed within 30 days of the meeting; minutes of general meetings are entered within 30 days (section 118).</p>' + DISC + '</div>';
    return h;
  }
  function calSheet(x) {
    var L = R.calendar(x), N = { agm: 'Annual general meeting', dpt3: 'DPT-3: return of deposits', msme1a: 'MSME-1 (October to March)', msme1b: 'MSME-1 (April to September)', adt1: 'ADT-1: auditor appointment', aoc4: 'AOC-4: financial statements', mgt7: 'MGT-7 / MGT-7A: annual return', board: 'Board meetings', llp11: 'LLP Form 11: annual return', llp8: 'LLP Form 8: account and solvency' };
    var h = head(x, 'ROC calendar for the year ended 31 March ' + x.fyEnd) + '<table class="cm-tbl"><tr><th>Filing or meeting</th><th>Due by</th><th>Rule</th><th>Late fee</th></tr>' +
      L.map(function (r) { var fee = '', fl = x.filed && x.filed[r.k]; if (r.perDay && fl) { var lf = R.lateFee(r.due, fl, r.perDay); fee = lf.days ? 'Filed ' + NS.fmtDate(fl) + ': ' + lf.days + ' days late, additional fee Rs ' + fm(lf.fee) : 'Filed on time'; } else if (r.perDay) fee = 'Rs ' + r.perDay + ' a day after the due date (no upper limit)';
        return '<tr><td>' + esc(N[r.k]) + '</td><td>' + (r.due ? NS.fmtDate(r.due) + (r.byAgm ? ' (from the last day for the AGM; type the AGM date)' : '') : '') + '</td><td>' + esc(r.law) + '</td><td>' + esc(fee) + '</td></tr>'; }).join('') + '</table>';
    if (x.kind === 'company' && x.boards.some(Boolean)) { var bc = R.boardCheck(x.boards, x.type === 'small' || x.type === 'opc');
      h += '<p>Board meetings typed: ' + bc.count + (bc.maxGap != null ? ', longest gap ' + bc.maxGap + ' days' : '') + '. ' + (bc.ok ? 'The rule for the number of meetings and the gap is met.' : 'Check: the rule for the number of meetings or the gap between them is not met.') + '</p>'; }
    return h + '<p class="cm-foot">Other forms carry an additional fee that is a multiple of the normal fee, rising with the delay; the MCA portal works it out when you file. Rules change: check the dates on mca.gov.in. LLP late fees follow the slab table in the LLP rules (amended 2022).</p>' + DISC + '</div>';
  }

  function setPath(o, path, v) { var p = path.split('.'), q = o; for (var i = 0; i < p.length - 1; i++) { if (q[p[i]] == null) q[p[i]] = {}; q = q[p[i]]; } q[p[p.length - 1]] = v; }
  function redraw() { var pr = $('#rc-print'); if (!pr) return; var x = f(); pr.innerHTML = tab === 'reg' ? registers(x) : tab === 'meet' ? meeting(x) : tab === 'cal' ? calSheet(x) : ''; }
  root.addEventListener('input', function (e) { var p = e.target.getAttribute('data-p'); if (!p || e.target.type === 'checkbox') return; setPath(f(), p, e.target.value); save(); redraw(); });
  root.addEventListener('change', function (e) {
    var t = e.target, x = f();
    if (t.id === 'rc-file') { cur = t.value; save(); shell(); return; }
    if (t.id === 'rc-open') { var fl = t.files[0]; if (!fl) return; fl.text().then(function (s) { var dd = JSON.parse(s); if (!dd || dd.kind !== 'ns-roc') throw 0; dd.files.forEach(function (q) { q.id = q.id || uid(); store[q.id] = q; cur = q.id; }); save(); shell(); NS.toast(T('rc.restored', { n: dd.files.length })); }).catch(function () { NS.toast(T('rc.badfile')); }); return; }
    var rk = t.getAttribute('data-res'); if (rk) { var a = x.meet.res, i = a.indexOf(rk); if (t.checked && i < 0) a.push(rk); if (!t.checked && i >= 0) a.splice(i, 1); save(); redraw(); return; }
    var p = t.getAttribute('data-p'); if (!p) return;
    if (t.type === 'checkbox') { setPath(x, p, t.checked); save(); redraw(); return; }
    if (t.tagName === 'SELECT') { setPath(x, p, t.value); if (p === 'meet.kind') x.meet.res = []; save(); body(); }
    if (p === 'name') shell();
  });
  root.addEventListener('click', function (e) {
    var tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.getAttribute('data-tab'); shell(); return; }
    var b = e.target.closest('[data-rc]'); if (!b) return;
    var a = b.getAttribute('data-rc'), x = f();
    if (a === 'new') { var z = fresh(); store[z.id] = z; cur = z.id; tab = 'co'; save(); shell(); }
    else if (a === 'del') { if (!confirm(T('rc.delask'))) return; delete store[cur]; cur = Object.keys(store)[0]; if (!cur) { var w = fresh(); store[w.id] = w; cur = w.id; } save(); shell(); }
    else if (a === 'bk') dl(new Blob([JSON.stringify({ kind: 'ns-roc', v: 1, at: new Date().toISOString(), files: Object.keys(store).map(function (k) { return store[k]; }) }, null, 1)], { type: 'application/json' }), 'company-files-' + new Date().toISOString().slice(0, 10) + '.nsbiz');
    else if (a === 'addrow') { x[b.getAttribute('data-l')].push({}); save(); body(); }
    else if (a === 'delrow') { x[b.getAttribute('data-l')].splice(+b.getAttribute('data-i'), 1); save(); body(); }
    else if (a === 'addbm') { x.boards.push(''); save(); body(); }
    else if (a === 'print') window.print();
    else if (a === 'copy') { var tx = ($('#rc-print') || {}).innerText || ''; (navigator.clipboard ? navigator.clipboard.writeText(tx) : Promise.reject()).then(function () { NS.toast(T('rc.copied')); }, function () { NS.toast(T('rc.nocopy')); }); }
  });
  function dl(blob, name) { var u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = name; document.body.appendChild(l); l.click(); setTimeout(function () { URL.revokeObjectURL(u); l.remove(); }, 1500); }
  try { cur = localStorage.getItem('ns-roc-cur') || ''; } catch (e) {}
  function start(m) { store = m && typeof m === 'object' && !Array.isArray(m) ? m : {}; if (!store[cur]) cur = Object.keys(store)[0] || ''; if (!cur) { var z = fresh(); store[z.id] = z; cur = z.id; } shell(); }
  NSStore.ready().then(function () { return NSStore.meta('roc-files'); }).then(start).catch(function () { start(null); });
  document.addEventListener('ns-lang', function () { if (f()) shell(); });
})();
