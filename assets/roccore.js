/* Company and LLP desk (roc.niveshsahayak.in): pure working, no screen. Used by roc.js and node scripts/test_roc.js.
   Deadlines are from the Companies Act 2013 and the LLP rules; late fees only where they are fixed per day (AOC-4 and MGT-7: Rs 100 a day for
   each form, Companies (Registration Offices and Fees) Second Amendment Rules 2018, from 1 Jul 2018). Other late fees are slab multiples of
   the normal fee: the page tells the user to see the MCA fee calculator. Resolution texts are formats only. */
(function (root) {
  'use strict';
  function d(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; }
  function iso(t) { return t.toISOString().slice(0, 10); }
  function add(s, n) { var t = d(s); t.setUTCDate(t.getUTCDate() + n); return iso(t); }
  function days(a, b) { return Math.round((d(b) - d(a)) / 864e5); }

  /* the year's filings for a company with financial year ending 31 March of fyEnd (e.g. 2026) and an AGM date (or none yet) */
  function calendar(c) {
    var y = parseInt(c.fyEnd, 10), agm = d(c.agm) ? c.agm : '', small = c.type === 'small' || c.type === 'opc', L = [];
    var agmBy = c.first ? y + '-12-31' : y + '-09-30';   /* first AGM within nine months of the end of the first financial year (s.96(1)) */
    if (c.kind === 'llp') {
      L.push({ k: 'llp11', due: y + '-05-30', law: 'LLP Rules 2009, rule 25 (Form 11, annual return)' });
      L.push({ k: 'llp8', due: y + '-10-30', law: 'LLP Rules 2009, rule 24 (Form 8, statement of account and solvency)' });
      return L.map(fill);
    }
    L.push({ k: 'agm', due: agmBy, law: 'Companies Act 2013, section 96 (within six months of the year end; nine months for the first AGM)' + (c.type === 'opc' ? '. A one person company need not hold an AGM (s.96(1))' : '') });
    L.push({ k: 'dpt3', due: y + '-06-30', law: 'Companies (Acceptance of Deposits) Rules 2014, rule 16 (return of deposits and outstanding money not deposits)' });
    L.push({ k: 'msme1a', due: y + '-04-30', law: 'MSME-1 for October to March: dues to micro and small suppliers over 45 days' });
    L.push({ k: 'msme1b', due: y + '-10-31', law: 'MSME-1 for April to September' });
    var base = agm || agmBy;
    L.push({ k: 'adt1', due: add(base, 15), law: 'Companies (Audit and Auditors) Rules 2014, rule 4(2): within 15 days of the AGM that appoints the auditor' });
    L.push({ k: 'aoc4', due: add(base, 30), law: 'Companies Act 2013, section 137: within 30 days of the AGM', perDay: 100 });
    L.push({ k: 'mgt7', due: add(base, 60), law: 'Companies Act 2013, section 92(4): within 60 days of the AGM', perDay: 100 });
    L.push({ k: 'board', due: '', law: small ? 'Section 173(5): at least one board meeting in each half of the year, with at least 90 days between them' : 'Section 173(1): at least four board meetings a year, not more than 120 days between two meetings' });
    return L.map(fill);
    function fill(x) { x.byAgm = !agm && /adt1|aoc4|mgt7/.test(x.k); return x; }
  }
  /* late fee for a form with a fixed per-day additional fee, filed on 'on' (date) */
  function lateFee(due, on, perDay) { if (!d(due) || !d(on)) return null; var n = Math.max(0, days(due, on)); return { days: n, fee: n * (perDay || 0) }; }

  /* board meeting gaps: dates sorted, the largest gap, and whether the rule is met for the year */
  function boardCheck(dates, small) {
    var ds = dates.filter(function (x) { return d(x); }).sort(), gaps = [];
    for (var i = 1; i < ds.length; i++) gaps.push(days(ds[i - 1], ds[i]));
    var maxGap = gaps.length ? Math.max.apply(null, gaps) : null;
    var half = function (x) { return x.slice(0, 4) + (+x.slice(5, 7) > 6 ? 'b' : 'a'); };
    var apart = ds.some(function (a) { return ds.some(function (b) { return half(a) < half(b) && days(a, b) >= 90; }); });
    return { count: ds.length, maxGap: maxGap, ok: small ? apart : ds.length >= 4 && (maxGap == null || maxGap <= 120) };
  }
  /* notice: board meeting 7 days (s.173(3)); general meeting 21 clear days (s.101(1)) - "clear days" leave out the day of sending and the day of the meeting */
  function noticeBy(meet, kind) { if (!d(meet)) return ''; return kind === 'board' ? add(meet, -7) : add(meet, -22); }

  /* resolutions library: k, kind ('board' | 'ordinary' | 'special'), title, law, text with {company}, {date}, {name}, {amount}, {bank}, {place}, {fy}, {auditor}, {frn}, {years} */
  var RES = [
    ['bank', 'board', 'Opening a bank account', 'Section 179(3) and the Articles', 'RESOLVED THAT a current account be opened in the name of the Company with {bank} and that {name}, Director, be and is hereby authorised to sign the account opening form, operate the account and do all acts needed for this purpose.'],
    ['signatory', 'board', 'Change of authorised signatories for a bank account', 'Articles of Association', 'RESOLVED THAT the authority of the existing signatories to operate the account of the Company with {bank} be withdrawn and that {name} be and is hereby authorised to operate the said account, singly / jointly, with effect from {date}.'],
    ['accounts', 'board', 'Approval of financial statements and board\'s report', 'Sections 134 and 137', 'RESOLVED THAT the audited financial statements of the Company for the financial year {fy}, together with the Auditor\'s Report thereon and the Board\'s Report, be and are hereby approved, and that {name}, Director, be and is hereby authorised to sign them on behalf of the Board and to send them to the members with the notice of the Annual General Meeting.'],
    ['firstaud', 'board', 'Appointment of the first auditor', 'Section 139(6)', 'RESOLVED THAT pursuant to section 139(6) of the Companies Act 2013, {auditor}, Chartered Accountants (Firm Registration No. {frn}), be and are hereby appointed as the first auditors of the Company to hold office till the conclusion of the first Annual General Meeting, on such remuneration as may be agreed with the Board.'],
    ['borrow', 'board', 'Borrowing money', 'Section 179(3)(d) (within the limit under section 180(1)(c))', 'RESOLVED THAT consent of the Board be and is hereby given to borrow a sum not exceeding Rs {amount} from {bank} on such terms as may be agreed, and that {name}, Director, be and is hereby authorised to sign the loan documents and do all acts needed.'],
    ['disclose', 'board', 'Noting directors\' disclosures (MBP-1 and DIR-8)', 'Sections 184(1) and 164(2)', 'RESOLVED THAT the disclosures of interest in Form MBP-1 under section 184(1) and the intimations in Form DIR-8 under section 164(2) received from the Directors for the financial year {fy} be and are hereby taken on record.'],
    ['adddir', 'board', 'Appointment of an additional director', 'Section 161(1)', 'RESOLVED THAT pursuant to section 161(1) of the Companies Act 2013 and the Articles, {name} (DIN __________), who has given consent in Form DIR-2, be and is hereby appointed as an Additional Director of the Company with effect from {date}, to hold office up to the date of the next Annual General Meeting.'],
    ['regoff', 'board', 'Shifting the registered office within the same city', 'Section 12(5)', 'RESOLVED THAT the registered office of the Company be shifted from its present address to {place} with effect from {date}, being within the local limits of the same city, and that {name}, Director, be and is hereby authorised to file Form INC-22 with the Registrar of Companies.'],
    ['roc', 'board', 'Authority to file forms with the Registrar', 'General', 'RESOLVED THAT {name}, Director, be and is hereby authorised to sign and file all forms and returns with the Registrar of Companies and to do all acts needed to give effect to the above resolutions.'],
    ['adopt', 'ordinary', 'Adoption of financial statements (AGM)', 'Section 129 and ordinary business under section 102(2)', 'RESOLVED THAT the audited financial statements of the Company for the financial year {fy}, together with the reports of the Board of Directors and the Auditors thereon, be and are hereby received, considered and adopted.'],
    ['audagm', 'ordinary', 'Appointment of auditor for five years (AGM)', 'Section 139(1)', 'RESOLVED THAT pursuant to section 139(1) of the Companies Act 2013 and the rules made thereunder, {auditor}, Chartered Accountants (Firm Registration No. {frn}), be and are hereby appointed as Statutory Auditors of the Company to hold office from the conclusion of this Annual General Meeting till the conclusion of the {years} Annual General Meeting, at such remuneration as may be fixed by the Board.'],
    ['regdir', 'ordinary', 'Regularising an additional director as director (AGM)', 'Sections 152 and 161', 'RESOLVED THAT {name} (DIN __________), who was appointed as an Additional Director with effect from {date} and holds office up to the date of this meeting, be and is hereby appointed as a Director of the Company.'],
    ['articles', 'special', 'Alteration of the Articles of Association', 'Section 14 (special resolution)', 'RESOLVED THAT pursuant to section 14 of the Companies Act 2013, the Articles of Association of the Company be altered by __________ (state the change), and that {name}, Director, be and is hereby authorised to file the required forms with the Registrar of Companies.'],
    ['limit', 'special', 'Borrowing above paid-up capital and free reserves', 'Section 180(1)(c) (special resolution, public companies)', 'RESOLVED THAT pursuant to section 180(1)(c) of the Companies Act 2013, consent of the members be and is hereby given to the Board to borrow any sum or sums of money from time to time, notwithstanding that the money to be borrowed together with the money already borrowed may exceed the aggregate of the paid-up share capital, free reserves and securities premium, provided that the total amount so borrowed shall not exceed Rs {amount}.']
  ];
  function resText(k, v) {
    var r = RES.filter(function (x) { return x[0] === k; })[0]; if (!r) return '';
    return r[4].replace(/\{(\w+)\}/g, function (m, p) { return v[p] != null && String(v[p]).trim() ? String(v[p]) : '__________'; });
  }
  /* normal filing fee for a company with share capital, by nominal capital, and the additional fee for delay, as the MCA instruction
     kits print them from the Companies (Registration Offices and Fees) Rules, 2014 (kit for INC-20A, Tables 1 and 2, read 3 Dec 2026).
     Forms with a per-day fee (AOC-4, MGT-7: lateFee above) do not use Table 2. gov-data 3 Dec 2026 */
  var FEE1 = [[100000, 200], [500000, 300], [2500000, 400], [10000000, 500], [Infinity, 600]];
  var FEE2 = [[0, 0], [30, 2], [60, 4], [90, 6], [180, 10], [Infinity, 12]];
  function filingFee(capital, late) {
    var c = +capital || 0, n = Math.max(0, +late || 0), f = FEE1.filter(function (x) { return c < x[0]; })[0][1];
    var m = n === 0 ? 0 : FEE2.filter(function (x) { return n <= x[0]; })[0][1];
    return { normal: f, times: m, extra: f * m, total: f + f * m };
  }
  /* DIR-3 KYC web: nil within time, Rs 5,000 late or to reactivate a DIN, Rs 500 for each later filing of a change (G.S.R. 300(E), 21 Apr 2026) */
  var DIR3KYC = { ontime: 0, late: 5000, change: 500 };
  var API = { filingFee: filingFee, DIR3KYC: DIR3KYC, calendar: calendar, lateFee: lateFee, boardCheck: boardCheck, noticeBy: noticeBy, RES: RES, resText: resText, add: add, days: days };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.NSRoc = API;
})(this);
