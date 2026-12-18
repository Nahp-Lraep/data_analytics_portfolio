(function () {
  'use strict';

  var COLL = '/domo/datastores/v1/collections/ActivityLog/documents/';
  var EXCLUDE_NAMES = ['App Owner'];
  var ACTIVE_MS = 2 * 60 * 1000;
  var SNIP_WINDOW_MS = 10 * 1000;
  var TABLE_LIMIT = 250;
  var DAY = 86400000;
  var PERIODS = [
    { k: 'today', label: 'Today', days: 1 },
    { k: '7', label: 'Last 7 days', days: 7 },
    { k: '30', label: 'Last 30 days', days: 30 },
    { k: '90', label: 'Last 90 days', days: 90 },
    { k: 'ytd', label: 'This year' },
    { k: 'all', label: 'All time' }
  ];

  var st = { period: '7', person: '', report: '', tab: 'usage', docs: null, loadedFrom: undefined, names: {}, titles: {}, data: null, view: null };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function cleanName(s) {
    if (!s) return '';
    s = String(s).replace(/\+/g, ' ');
    try { s = decodeURIComponent(s); } catch (x) {  }
    return s.trim();
  }
  function isExcluded(name) {
    var n = String(name || '').trim().toLowerCase();
    return !!n && EXCLUDE_NAMES.some(function (x) { return x.toLowerCase() === n; });
  }
  function num(n) { return Number(n || 0).toLocaleString(); }
  function dur(ms) {
    var s = Math.round((ms || 0) / 1000);
    if (s < 60) return s + 's';
    var m = Math.floor(s / 60);
    if (m < 60) return m + 'm ' + ('0' + (s % 60)).slice(-2) + 's';
    return Math.floor(m / 60) + 'h ' + ('0' + (m % 60)).slice(-2) + 'm';
  }
  function mins(ms) { return Math.round((ms || 0) / 6000) / 10; }
  function when(t) { return new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
  function stamp(t) {
    var d = new Date(t), p = function (n) { return ('0' + n).slice(-2); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function dayStart(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function addDays(t, n) { var d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); }
  function dayKey(t) { var d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function period(k) { return PERIODS.filter(function (p) { return p.k === k; })[0] || PERIODS[1]; }

  function range(k) {
    var end = Date.now(), today = dayStart(end), start;
    if (k === 'all') return { start: null, end: end, prev: null, loadFrom: null };
    if (k === 'ytd') start = new Date(new Date(end).getFullYear(), 0, 1).getTime();
    else start = addDays(today, -(period(k).days - 1));
    var prevStart = k === 'ytd' ? new Date(new Date(end).getFullYear() - 1, 0, 1).getTime() : addDays(start, -period(k).days);
    var prev = { start: prevStart, end: prevStart + (end - start) };
    return { start: start, end: end, prev: prev, loadFrom: Math.min(prevStart, addDays(start, -6)) };
  }
  function within(t, r) { return r && (r.start == null || t >= r.start) && t <= r.end; }

  function fetchDocs(from) {
    var fromIso = from == null ? null : new Date(from).toISOString();
    var q = fromIso ? domo.post(COLL + 'query', { 'content.at': { '$gte': fromIso } }) : Promise.reject(new Error('all'));
    return q.then(null, function () {
      return domo.get(COLL).then(function (all) {
        return (all || []).filter(function (d) { return !fromIso || (d.content && d.content.at >= fromIso); });
      });
    });
  }

  function load(force) {
    var need = range(st.period).loadFrom;
    var have = st.docs && st.loadedFrom !== undefined && (st.loadedFrom === null || (need !== null && st.loadedFrom <= need));
    if (have && !force) { render(); return; }
    if (!window.domo || typeof domo.post !== 'function') { showError('This page only works inside the Domo app.'); return; }
    setBusy(true);
    var from = force && st.loadedFrom !== undefined && st.loadedFrom !== null && need !== null ? Math.min(need, st.loadedFrom) : need;
    if (force && st.loadedFrom === null) from = null;
    fetchDocs(from).then(function (docs) {
      st.docs = docs;
      st.loadedFrom = from;
      return organize(docs);
    }).then(function (data) {
      st.data = data;
      showError('');
      $('alogUpdated').textContent = 'Updated ' + new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
      render();
    }, function (err) {
      console.error('Activity log failed to load:', err);
      showError("Couldn't read the activity log. If the app was just set up, the ActivityLog collection may not exist yet: publish the app again from this folder, then reload.");
    }).then(function () { setBusy(false); });
  }
  function setBusy(on) { ['alogRefresh', 'alogExcel', 'alogPdf'].forEach(function (id) { $(id).disabled = on; }); }
  function showError(msg) {
    var e = $('alogError');
    e.textContent = msg;
    e.hidden = !msg;
    if (msg && !st.data) $('alogLeft').innerHTML = '';
  }

  function kindOf(c) {
    if (c.kind) return c.kind;
    if (c.visitId) return 'visit';
    if (c.format) return 'export';
    if (c.searchId) return 'search';
    if (c.sessionId && c.entry !== undefined) return 'session';
    return '';
  }
  function organize(docs) {
    var sessions = {}, visits = {}, exports = {}, searches = {}, names = st.names, titles = st.titles, titleAt = {};
    (docs || []).forEach(function (d) {
      var c = d && d.content;
      if (!c || !c.at) return;
      var at = Date.parse(c.at);
      if (isNaN(at)) return;
      var userId = String(c.userId || d.owner || '');
      if (!userId) return;
      var nm = cleanName(c.userName);
      if (nm) names[userId] = nm;
      if (c.userTitle !== undefined && !(titleAt[userId] > at)) { titles[userId] = String(c.userTitle || '').trim(); titleAt[userId] = at; }
      var k = kindOf(c);
      if (k === 'session') {
        var s = sessions[c.sessionId];
        if (!s || at < s.at) sessions[c.sessionId] = { id: c.sessionId, userId: userId, at: at, entry: c.entry || '' };
      } else if (k === 'visit') {
        var v = visits[c.visitId], ms = Number(c.activeMs) || 0, last = Date.parse(c.last) || at;
        if (!v || ms > v.activeMs || (ms === v.activeMs && last > v.last)) {
          visits[c.visitId] = { id: c.visitId, userId: userId, sessionId: c.sessionId || '', report: c.report || '', title: c.reportTitle || c.report || 'Unknown', at: at, last: last, activeMs: ms };
        }
      } else if (k === 'export') {
        var id = c.exportId || d.id;
        if (!exports[id]) {
          exports[id] = { id: id, userId: userId, sessionId: c.sessionId || '', at: at, format: c.format || '', file: c.file || '', rows: c.rows, columns: c.columns, filters: c.filters || '', report: c.report || '', title: c.reportTitle || '' };
        }
      } else if (k === 'search') {
        var sr = searches[c.searchId], term = String(c.term || '').trim();
        if (term && (!sr || term.length > sr.term.length)) {
          searches[c.searchId] = { id: c.searchId, userId: userId, sessionId: c.sessionId || '', at: at, term: term, box: c.box || '', report: c.report || '', title: c.reportTitle || '' };
        }
      }
    });
    var out = { sessions: values(sessions), visits: values(visits), exports: tidyShots(values(exports)), searches: values(searches) };
    return resolveNames(out).then(function () {
      var drop = function (x) { x.person = names[x.userId] || ('User ' + x.userId); x.jobTitle = titles[x.userId] || ''; return !isExcluded(names[x.userId]); };
      out.sessions = out.sessions.filter(drop);
      out.visits = out.visits.filter(drop);
      out.exports = out.exports.filter(drop);
      out.searches = out.searches.filter(drop);
      return out;
    });
  }
  function values(o) { return Object.keys(o).map(function (k) { return o[k]; }); }
  function tidyShots(list) {
    list.sort(function (a, b) { return a.at - b.at; });
    var shots = list.filter(function (x) { return x.format === 'Screenshot'; });
    return list.filter(function (x) {
      if (x.format !== 'Screenshot') return true;
      return !shots.some(function (y) {
        if (y === x || y.userId !== x.userId || Math.abs(y.at - x.at) > SNIP_WINDOW_MS) return false;
        if (x.file === 'Possible snip' && y.file !== 'Possible snip') return true;
        return y.file === x.file && y.at < x.at;
      });
    });
  }
  function resolveNames(data) {
    var ids = {};
    ['sessions', 'visits', 'exports', 'searches'].forEach(function (k) { data[k].forEach(function (x) { if (!st.names[x.userId] || st.titles[x.userId] === undefined) ids[x.userId] = true; }); });
    return Promise.all(Object.keys(ids).map(function (id) {
      return domo.get('/domo/users/v1/' + encodeURIComponent(id) + '?includeDetails=true').then(function (u) {
        var n = cleanName(u && (u.displayName || u.name));
        if (n && !st.names[id]) st.names[id] = n;
        if (st.titles[id] === undefined) { var t = u && (u.title || (u.detail && u.detail.title)); st.titles[id] = t ? String(t).trim() : ''; }
      }, function () {  });
    }));
  }

  function view() {
    var d = st.data, r = range(st.period);
    var keep = function (x) { return (!st.person || x.userId === st.person) && (!st.report || x.report === st.report); };
    var visits = d.visits.filter(function (v) { return keep(v); });
    var exports = d.exports.filter(function (e) { return keep(e); });
    var searches = d.searches.filter(function (e) { return keep(e); });
    var reportSessions = null;
    if (st.report) { reportSessions = {}; visits.forEach(function (v) { reportSessions[v.sessionId] = true; }); }
    var sessions = d.sessions.filter(function (s) { return (!st.person || s.userId === st.person) && (!reportSessions || reportSessions[s.id]); });
    var cut = function (list, rr) { return list.filter(function (x) { return within(x.at, rr); }); };
    return {
      r: r,
      all: { visits: visits, sessions: sessions },
      cur: { visits: cut(visits, r), sessions: cut(sessions, r), exports: cut(exports, r), searches: cut(searches, r) },
      prev: r.prev ? { visits: cut(visits, r.prev), sessions: cut(sessions, r.prev) } : null
    };
  }

  function render() {
    if (!st.data) return;
    fillSelects();
    var v = st.view = view();
    $('alogLeft').innerHTML = kpiRow(v) + tabsHTML(v);
    $('alogRight').innerHTML = growthCard(v) + perReportCard(v) + perDayCard(v);
  }

  function fillSelects() {
    var d = st.data, people = {}, reports = {};
    d.visits.concat(d.sessions, d.exports, d.searches).forEach(function (x) { people[x.userId] = x.person; });
    d.visits.concat(d.exports, d.searches).forEach(function (x) { if (x.report && x.title) reports[x.report] = x.title; });
    var opt = function (val, label, cur) { return '<option value="' + esc(val) + '"' + (val === cur ? ' selected' : '') + '>' + esc(label) + '</option>'; };
    var sortBy = function (o) { return Object.keys(o).sort(function (a, b) { return o[a].localeCompare(o[b]); }); };
    if (st.person && !people[st.person]) st.person = '';
    if (st.report && !reports[st.report]) st.report = '';
    $('fPerson').innerHTML = opt('', 'All people', st.person) + sortBy(people).map(function (k) { return opt(k, people[k], st.person); }).join('');
    $('fReport').innerHTML = opt('', 'All reports', st.report) + sortBy(reports).map(function (k) { return opt(k, reports[k], st.report); }).join('');
  }

  function card(title, sub, count, body, red) {
    return '<section class="alog-card' + (red ? ' alog-card--red' : '') + '"><div class="alog-card__head"><h2>' + esc(title) + '</h2>' +
      (count != null ? '<span class="alog-card__count">' + esc(count) + '</span>' : '') + '</div>' +
      (sub ? '<p class="alog-card__sub">' + sub + '</p>' : '') + body + '</section>';
  }
  function table(cols, rows, empty) {
    if (!rows.length) return '<p class="alog-empty">' + esc(empty) + '</p>';
    var shown = rows.slice(0, TABLE_LIMIT);
    return '<div class="dtable-wrap"><table class="dtable"><colgroup>' + cols.map(function (c) { return '<col' + (c.w ? ' style="width:' + c.w + '"' : '') + '>'; }).join('') + '</colgroup>' +
      '<thead><tr>' + cols.map(function (c) { return '<th scope="col"' + (c.num ? ' class="num"' : '') + '>' + esc(c.label) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      shown.map(function (r) { return '<tr>' + r.map(function (cell, i) { return '<td' + (cols[i].num ? ' class="num"' : '') + '>' + cell + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div>' + (rows.length > shown.length ? '<p class="alog-more">Showing the first ' + num(shown.length) + ' of ' + num(rows.length) + '. The Excel file has all of them.</p>' : '');
  }

  function sessionItems(v) {
    var bySes = {}, exBySes = {}, list = {};
    st.data.visits.forEach(function (x) { var k = x.sessionId || 'v-' + x.id; (bySes[k] = bySes[k] || []).push(x); });
    st.data.exports.forEach(function (x) { if (x.sessionId) exBySes[x.sessionId] = (exBySes[x.sessionId] || 0) + 1; });
    v.cur.sessions.forEach(function (s) { list[s.id] = { id: s.id, person: s.person, jobTitle: s.jobTitle, at: s.at, entry: s.entry }; });
    v.cur.visits.forEach(function (x) {
      var k = x.sessionId || 'v-' + x.id;
      if (!list[k]) list[k] = { id: k, person: x.person, jobTitle: x.jobTitle, at: x.at, entry: '' };
      else list[k].at = Math.min(list[k].at, x.at);
    });
    return values(list).map(function (s) {
      var reps = {}, order = [];
      (bySes[s.id] || []).slice().sort(function (a, b) { return a.at - b.at; }).forEach(function (x) {
        var r = reps[x.report];
        if (!r) { r = reps[x.report] = { title: x.title, at: x.at, opens: 0, activeMs: 0 }; order.push(r); }
        r.opens++; r.activeMs += x.activeMs;
      });
      s.reports = order;
      s.activeMs = order.reduce(function (t, r) { return t + r.activeMs; }, 0);
      s.exports = exBySes[s.id] || 0;
      return s;
    }).sort(function (a, b) { return b.at - a.at; });
  }
  function reportRows(v) {
    var m = {};
    var row = function (x) { return m[x.report] || (m[x.report] = { title: x.title, people: {}, opens: 0, activeMs: 0, exports: 0 }); };
    v.cur.visits.forEach(function (x) { var r = row(x); r.people[x.userId] = true; r.opens++; r.activeMs += x.activeMs; });
    v.cur.exports.forEach(function (x) { if (x.report && x.report !== 'home') row(x).exports++; });
    return values(m).map(function (r) { r.peopleN = Object.keys(r.people).length; return r; })
      .sort(function (a, b) { return b.peopleN - a.peopleN || b.opens - a.opens; });
  }
  function exportRows(v) { return v.cur.exports.slice().sort(function (a, b) { return b.at - a.at; }); }
  function searchRows(v) { return v.cur.searches.slice().sort(function (a, b) { return b.at - a.at; }); }

  var TABS = [
    { k: 'usage', label: 'Report usage', rows: sessionItems, card: usageCard },
    { k: 'exports', label: 'Exports', rows: exportRows, card: exportsCard },
    { k: 'searches', label: 'Searches', rows: searchRows, card: searchesCard }
  ];
  function tabsHTML(v) {
    return '<div class="tabs alog-tabs" role="tablist" aria-label="Activity tables">' + TABS.map(function (t) {
      var on = t.k === st.tab;
      return '<button type="button" role="tab" id="alogTab-' + t.k + '" aria-controls="alogPanel-' + t.k + '" aria-selected="' + on + '" tabindex="' + (on ? 0 : -1) + '"' +
        ' class="' + (on ? 'is-active' : '') + '" data-tab="' + t.k + '">' + esc(t.label) + ' <span class="alog-tabs__n">' + esc(num(t.rows(v).length)) + '</span></button>';
    }).join('') + '</div>' +
    TABS.map(function (t) {
      return '<div class="alog-panel" role="tabpanel" id="alogPanel-' + t.k + '" aria-labelledby="alogTab-' + t.k + '"' + (t.k === st.tab ? '' : ' hidden') + '>' + t.card(v) + '</div>';
    }).join('');
  }

  function clock(t) { return new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); }
  function dayLabel(t) {
    var d = dayStart(t), today = dayStart(Date.now());
    if (d === today) return 'Today';
    if (d === addDays(today, -1)) return 'Yesterday';
    return new Date(t).toLocaleDateString(undefined, { weekday: 'short', month: 'numeric', day: 'numeric', year: 'numeric' });
  }
  function initials(name) {
    return String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase() || '?';
  }
  var REPORT_ICON = '<svg class="alog-msg__icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>';
  function plural(n, one, many) { return num(n) + ' ' + (n === 1 ? one : many); }
  var USAGE_COLS = [
    { label: 'Person' }, { label: 'Title' }, { label: 'Reports' }, { label: 'Opened on' },
    { label: 'Opens', num: true }, { label: 'Active time', num: true }, { label: 'Exports', num: true }, { label: 'Time', num: true }
  ];
  function reportPill(r) {
    return '<span class="alog-msg__pill" title="' + esc(r.title + ': opened ' + clock(r.at) + (r.opens > 1 ? ', ' + plural(r.opens, 'open', 'opens') : '') + ', active ' + dur(r.activeMs)) + '">' +
      REPORT_ICON + '<b>' + esc(r.title) + '</b><span>' + esc(dur(r.activeMs)) + '</span></span>';
  }
  function sessionItem(s) {
    var multi = s.reports.length > 1;
    var opens = s.reports.reduce(function (t, r) { return t + r.opens; }, 0);
    var reports = s.reports.length ? '<div class="alog-msg__pills">' + s.reports.map(reportPill).join('') + '</div>'
      : '<span class="alog-msg__none">Home page only</span>';
    var cell = function (cls, html) { return '<div class="alog-msg__cell ' + cls + '">' + html + '</div>'; };
    return '<li class="alog-msg' + (multi ? ' is-multi' : '') + '">' +
      cell('alog-msg__person', '<span class="alog-msg__avatar" aria-hidden="true">' + esc(initials(s.person)) + '</span><b>' + esc(s.person) + '</b>') +
      cell('alog-msg__title', esc(s.jobTitle || '–')) +
      cell('alog-msg__reps', reports) +
      cell('', esc(s.entry || '–')) +
      cell('num', esc(opens ? num(opens) : '–')) +
      cell('num', esc(s.reports.length ? dur(s.activeMs) : '–')) +
      cell('num', esc(s.exports ? num(s.exports) : '–')) +
      cell('num alog-msg__time', esc(clock(s.at))) +
      '</li>';
  }
  function usageCard(v) {
    var items = sessionItems(v), shown = items.slice(0, TABLE_LIMIT), day = null, out = [];
    shown.forEach(function (s) {
      var d = dayLabel(s.at);
      if (d !== day) { day = d; out.push('<li class="alog-feed__day"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>' + esc(d) + '</li>'); }
      out.push(sessionItem(s));
    });
    var head = '<li class="alog-msg alog-msg--head" aria-hidden="true">' + USAGE_COLS.map(function (c) {
      return '<div class="alog-msg__cell' + (c.num ? ' num' : '') + '">' + esc(c.label) + '</div>';
    }).join('') + '</li>';
    return card('Report usage', 'One row per session (a visit to the app; a new one starts after 10 quiet minutes), newest first. Each report opened shows with its active time; a session with more than one report is highlighted. Active time counts only while the tab was visible and in use.',
      plural(items.length, 'session', 'sessions'),
      items.length ? '<div class="alog-feed-wrap"><ul class="alog-feed">' + head + out.join('') + '</ul></div>' +
        (items.length > shown.length ? '<p class="alog-more">Showing the newest ' + num(shown.length) + ' of ' + num(items.length) + '. The Excel file has all of them.</p>' : '')
        : '<p class="alog-empty">No activity in this period.</p>');
  }
  function searchesCard(v) {
    var rows = searchRows(v);
    return card('Searches', 'What people typed in search boxes: report search on the home page, filter pickers and item lookups. Saved once they pause, press Enter or leave the box; typing more of the same search updates it. Newest first.', num(rows.length),
      table([{ label: 'When', w: '12%' }, { label: 'Person', w: '12%' }, { label: 'Title', w: '12%' }, { label: 'Report', w: '16%' }, { label: 'Search box', w: '20%' }, { label: 'Searched for' }],
        rows.map(function (r) { return [esc(when(r.at)), esc(r.person), esc(r.jobTitle || '–'), esc(r.title || '–'), esc(r.box || '–'), '<b>' + esc(r.term) + '</b>']; }),
        'No searches in this period. Searches are recorded only from the version that added this tab on.'));
  }
  function exportsCard(v) {
    var rows = exportRows(v);
    return card('Exports, prints and screenshots', 'Screenshots are a partial record: phone cameras, the Snipping Tool opened from the Start menu, Mac screenshots and other tools are not seen.', num(rows.length),
      table([{ label: 'When', w: '12%' }, { label: 'Person', w: '12%' }, { label: 'Title', w: '12%' }, { label: 'Report', w: '14%' }, { label: 'Type', w: '10%' }, { label: 'File' }, { label: 'Rows', num: true, w: '7%' }, { label: 'Filters', w: '15%' }],
        rows.map(function (r) {
          return [esc(when(r.at)), esc(r.person), esc(r.jobTitle || '–'), esc(r.title || '–'), '<span class="alog-pill' + (r.format === 'Screenshot' ? ' alog-pill--shot' : '') + '">' + esc(r.format) + '</span>',
            esc(r.file || '–'), esc(r.rows == null ? '–' : num(r.rows)), esc(r.filters || '–')];
        }),
        'No exports, prints or screenshots in this period.'), true);
  }

  function measures(set) {
    var people = {}, ms = 0;
    set.visits.forEach(function (x) { people[x.userId] = true; ms += x.activeMs; });
    set.sessions.forEach(function (x) { people[x.userId] = true; });
    return [Object.keys(people).length, set.sessions.length, set.visits.length, ms];
  }
  function chg(x, y) {
    if (!y) return x ? '<span class="alog-chg alog-chg--up">New</span>' : '<span class="alog-chg alog-chg--flat">–</span>';
    var p = Math.round((x - y) / y * 100);
    if (!p) return '<span class="alog-chg alog-chg--flat">No change</span>';
    return '<span class="alog-chg alog-chg--' + (p > 0 ? 'up' : 'down') + '"><span aria-hidden="true">' + (p > 0 ? '▲' : '▼') + '</span> ' + (p > 0 ? '+' : '−') + Math.abs(p) + '%</span>';
  }
  function prevLabel() { return st.period === 'today' ? 'Yesterday' : st.period === 'ytd' ? 'Last year' : 'Before'; }

  function kpiRow(v) {
    var t = Date.now(), who = {};
    st.data.visits.forEach(function (x) { if (t - x.last <= ACTIVE_MS) who[x.userId] = x.person; });
    st.data.sessions.forEach(function (x) { if (t - x.at <= ACTIVE_MS) who[x.userId] = x.person; });
    var names = values(who).sort();
    var active = '<section class="alog-kpi alog-kpi--red" aria-label="Active now">' +
      '<div class="alog-kpi__top"><h2 class="alog-kpi__label">Active now</h2>' +
        '<button type="button" class="alog-scope" data-scope title="Live view: see the app page of everyone active now" aria-label="Live view: see the app page of everyone active now">' +
        '<img src="assets/telescope.png" alt="" width="44" height="44" /></button></div>' +
      '<div class="alog-now"><span class="alog-now__dot' + (names.length ? ' is-live' : '') + '" aria-hidden="true"></span><span class="alog-now__num">' + names.length + '</span><span>' + (names.length === 1 ? 'person' : 'people') + '</span></div>' +
      (names.length ? '<ul class="alog-now__who">' + names.map(function (n) { return '<li class="alog-pill">' + esc(n) + '</li>'; }).join('') + '</ul>'
        : '<p class="alog-kpi__foot">Used the app in the last 2 minutes. Refresh to update.</p>') +
      '</section>';
    var a = measures(v.cur), b = v.prev ? measures(v.prev) : null;
    var kpi = function (label, i) {
      var foot = b ? chg(a[i], b[i]) + ' <span>vs ' + esc(prevLabel().toLowerCase()) + ' (' + esc(num(b[i])) + ')</span>'
        : '<span>' + esc(period(st.period).label) + '</span>';
      return '<section class="alog-kpi" aria-label="' + esc(label) + '"><h2 class="alog-kpi__label">' + esc(label) + '</h2>' +
        '<div class="alog-kpi__value">' + esc(num(a[i])) + '</div><p class="alog-kpi__foot">' + foot + '</p></section>';
    };
    return '<div class="alog-top"><div class="alog-kpis">' + active + '<div class="alog-kpis__pair">' + kpi('People', 0) + kpi('Sessions', 1) + '</div></div>' +
      hourCard(v) + '</div>';
  }

  function growthCard(v) {
    if (!v.prev) return card('Growth', 'Pick a period other than All time to compare it with the one before.', null, '');
    var a = measures(v.cur), b = measures(v.prev), rows = [{ l: 'Report opens', i: 2, f: num }, { l: 'Active time', i: 3, f: dur }];
    return card('Growth', esc(period(st.period).label) + ' compared with the same length of time just before it' + (st.period === 'ytd' ? ' (last year, to the same date)' : '') + '.', null,
      '<table class="alog-growth"><thead><tr><th scope="col">Measure</th><th scope="col">Now</th><th scope="col">' + prevLabel() + '</th><th scope="col">Change</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td>' + r.l + '</td><td class="is-now">' + esc(r.f(a[r.i])) + '</td><td>' + esc(r.f(b[r.i])) + '</td><td>' + chg(a[r.i], b[r.i]) + '</td></tr>';
      }).join('') + '</tbody></table>');
  }

  function niceMax(v) {
    if (v <= 4) return Math.max(1, Math.ceil(v));
    var p = Math.pow(10, Math.floor(Math.log(v) / Math.LN10)), n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
  }
  function columnChart(pts, opt) {
    var W = 560, H = 200, L = 34, R = 8, T = 10, B = 24, pw = W - L - R, ph = H - T - B;
    var max = niceMax(Math.max.apply(null, pts.map(function (p) { return Math.max(p.value, p.line || 0); }).concat([1])));
    var y = function (val) { return T + ph - val / max * ph; };
    var bw = pw / pts.length, gap = Math.min(4, bw * 0.25), out = [];
    var ticks = max <= 4 ? Array.apply(null, Array(max + 1)).map(function (_, i) { return i; }) : [0, max / 2, max];
    ticks.forEach(function (tk) {
      out.push('<line class="' + (tk ? 'grid' : 'base') + '" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(tk) + '" y2="' + y(tk) + '"/>');
      out.push('<text x="' + (L - 6) + '" y="' + (y(tk) + 4) + '" text-anchor="end">' + num(tk) + '</text>');
    });
    pts.forEach(function (p, i) {
      var x = L + i * bw, h = p.value / max * ph, r = Math.min(4, (bw - gap) / 2, h);
      var bx = x + gap / 2, bwid = Math.max(1, bw - gap), top = T + ph - h;
      var bar = h > 0 ? '<path class="bar" d="M' + bx + ' ' + (T + ph) + 'V' + (top + r) + 'Q' + bx + ' ' + top + ' ' + (bx + r) + ' ' + top + 'H' + (bx + bwid - r) + 'Q' + (bx + bwid) + ' ' + top + ' ' + (bx + bwid) + ' ' + (top + r) + 'V' + (T + ph) + 'Z"/>' : '';
      out.push('<g class="col" data-tip="' + esc(p.tip) + '"><rect class="hit" x="' + x + '" y="' + T + '" width="' + bw + '" height="' + ph + '"/>' + bar + '</g>');
      if (p.tick) out.push('<text x="' + (x + bw / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(p.tick) + '</text>');
    });
    if (opt && opt.line) {
      var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + (L + i * bw + bw / 2).toFixed(1) + ' ' + y(p.line).toFixed(1); }).join('');
      out.push('<path class="avg" d="' + d + '" pointer-events="none"/>');
    }
    return '<svg class="alog-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opt && opt.label || '') + '">' + out.join('') + '</svg>';
  }

  function hourCard(v) {
    var counts = Array.apply(null, Array(24)).map(function () { return 0; });
    v.cur.visits.forEach(function (x) { counts[new Date(x.at).getHours()]++; });
    var h12 = function (h) { return (h % 12 || 12) + (h < 12 ? 'a' : 'p'); };
    return card('Opens by hour', 'Report opens by the hour they started, in your time zone, around a 24-hour clock: midnight at the top, noon at the bottom. The busiest hour is red.', num(v.cur.visits.length) + ' opens',
      v.cur.visits.length ? clockChart(counts, h12) : '<p class="alog-empty">No report opens in this period.</p>');
  }
  function clockChart(counts, h12) {
    var S = 340, c = S / 2, r0 = 54, R = 132, max = Math.max.apply(null, counts.concat([1]));
    var peak = counts.indexOf(Math.max.apply(null, counts)), total = counts.reduce(function (a, b) { return a + b; }, 0);
    var step = Math.PI * 2 / 24, gap = 0.012;
    var pt = function (r, a) { return (c + r * Math.cos(a)).toFixed(2) + ' ' + (c + r * Math.sin(a)).toFixed(2); };
    var wedge = function (a0, a1, ri, ro) {
      return 'M' + pt(ri, a0) + 'L' + pt(ro, a0) + 'A' + ro + ' ' + ro + ' 0 0 1 ' + pt(ro, a1) + 'L' + pt(ri, a1) + 'A' + ri + ' ' + ri + ' 0 0 0 ' + pt(ri, a0) + 'Z';
    };
    var out = [];
    [0.5, 1].forEach(function (f) { out.push('<circle class="ring" cx="' + c + '" cy="' + c + '" r="' + (r0 + (R - r0) * f) + '"/>'); });
    counts.forEach(function (n, h) {
      var a0 = h * step - Math.PI / 2 + gap, a1 = (h + 1) * step - Math.PI / 2 - gap;
      var tip = h12(h) + 'm–' + h12((h + 1) % 24) + 'm: ' + num(n) + (n === 1 ? ' report open' : ' report opens');
      out.push('<g class="col" data-tip="' + esc(tip) + '"><path class="track" d="' + wedge(a0, a1, r0, R) + '"/>' +
        (n ? '<path class="bar' + (h === peak ? ' is-peak' : '') + '" d="' + wedge(a0, a1, r0, r0 + (R - r0) * n / max) + '"/>' : '') + '</g>');
    });
    for (var h = 0; h < 24; h += 3) {
      var a = h * step - Math.PI / 2, p = pt(R + 17, a).split(' ');
      out.push('<text class="tick" x="' + p[0] + '" y="' + (Number(p[1]) + 4) + '" text-anchor="middle">' + h12(h) + '</text>');
    }
    out.push('<text class="mid" x="' + c + '" y="' + (c + 4) + '" text-anchor="middle">' + esc(num(total)) + '</text>');
    out.push('<text class="mid-sub" x="' + c + '" y="' + (c + 22) + '" text-anchor="middle">opens</text>');
    out.push('<text class="mid-sub" x="' + c + '" y="' + (c - 26) + '" text-anchor="middle">Peak ' + h12(peak) + '</text>');
    return '<svg class="alog-chart alog-clock" viewBox="0 0 ' + S + ' ' + S + '" role="img" aria-label="' +
      esc('Report opens by hour of day. Busiest hour: ' + h12(peak) + 'm–' + h12((peak + 1) % 24) + 'm with ' + num(counts[peak]) + ' opens.') + '">' + out.join('') + '</svg>';
  }
  function perReportCard(v) {
    var rows = reportRows(v), max = Math.max.apply(null, rows.map(function (r) { return r.peopleN; }).concat([1]));
    return card('People per report', 'How many different people opened each report.', null,
      rows.length ? '<div class="alog-hbars">' + rows.map(function (r) {
        return '<div class="alog-hbar" data-tip="' + esc(r.title + ': ' + num(r.peopleN) + ' people, ' + num(r.opens) + ' opens') + '"><span class="alog-hbar__name">' + esc(r.title) + '</span>' +
          '<span class="alog-hbar__track"><span class="alog-hbar__fill" style="width:' + (r.peopleN / max * 100).toFixed(1) + '%"></span></span><span class="alog-hbar__val">' + r.peopleN + '</span></div>';
      }).join('') + '</div>' : '<p class="alog-empty">No report visits in this period.</p>');
  }
  function perDayCard(v) {
    var r = v.r, all = v.all, byDay = {};
    var mark = function (x) { (byDay[dayKey(x.at)] = byDay[dayKey(x.at)] || {})[x.userId] = true; };
    all.visits.forEach(mark);
    all.sessions.forEach(mark);
    var first = r.start;
    if (first == null) {
      first = Infinity;
      all.sessions.concat(all.visits).forEach(function (x) { first = Math.min(first, x.at); });
      if (first === Infinity) first = Date.now();
      first = dayStart(first);
    }
    var days = [], t;
    for (t = addDays(dayStart(first), -6); t <= r.end; t = addDays(t, 1)) days.push({ t: t, n: Object.keys(byDay[dayKey(t)] || {}).length });
    var pts = [];
    days.forEach(function (d, i) {
      if (i < 6) return;
      var win = days.slice(i - 6, i + 1), avg = win.reduce(function (s, x) { return s + x.n; }, 0) / win.length;
      pts.push({ t: d.t, value: d.n, line: avg });
    });
    var label = function (tt) { return new Date(tt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); };
    var every = Math.max(1, Math.ceil(pts.length / 6));
    pts.forEach(function (p, i) {
      p.tick = (i % every === 0) ? label(p.t) : '';
      p.tip = new Date(p.t).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) + ': ' + num(p.value) + (p.value === 1 ? ' person' : ' people') + ' · 7-day average ' + p.line.toFixed(1);
    });
    if (st.period === 'today') return card('People per day', 'Pick a longer period to see a trend.', null, '<p class="alog-empty">' + num(pts.length ? pts[pts.length - 1].value : 0) + ' people today.</p>');
    return card('People per day', 'Different people who used the app each day.', null,
      '<ul class="alog-legend"><li><i aria-hidden="true"></i>People</li><li><i class="is-line" aria-hidden="true"></i>7-day average</li></ul>' +
      columnChart(pts, { line: true, label: 'People per day with a 7-day average' }));
  }

  function filtersUsed() {
    var out = [{ label: 'Period', value: period(st.period).label }];
    if (st.person) out.push({ label: 'Person', value: $('fPerson').selectedOptions[0].textContent });
    if (st.report) out.push({ label: 'Report', value: $('fReport').selectedOptions[0].textContent });
    return out;
  }
  function exportExcel() {
    if (!st.view || !window.AbcExcel) return;
    var v = st.view, txt = function (l, w) { return { label: l, type: 'text', width: w }; }, n = function (l, d) { return { label: l, type: 'num', decimals: d || 0 }; };
    window.AbcExcel.download({
      fileName: 'activity-log-' + new Date().toLocaleDateString('en-CA'),
      title: 'Activity Log',
      filters: filtersUsed(),
      notes: ['Times are in the time zone of the computer that exported this file. Active minutes count only while the tab was visible and in use.'],
      sheets: [
        { name: 'Report usage', columns: [txt('Session started'), txt('Person'), txt('Title'), txt('Opened on'), txt('Report'), txt('Report first opened'), n('Opens'), n('Active minutes', 1), n('Session exports')],
          rows: [].concat.apply([], sessionItems(v).map(function (s) {
            var base = [stamp(s.at), s.person, s.jobTitle, s.entry];
            if (!s.reports.length) return [base.concat(['Home page only', '', 0, 0, s.exports])];
            return s.reports.map(function (r) { return base.concat([r.title, stamp(r.at), r.opens, mins(r.activeMs), s.exports]); });
          })) },
        { name: 'Exports', columns: [txt('When'), txt('Person'), txt('Title'), txt('Report'), txt('Type'), txt('File'), n('Rows'), n('Columns'), txt('Filters')],
          rows: exportRows(v).map(function (r) { return [stamp(r.at), r.person, r.jobTitle, r.title, r.format, r.file, r.rows == null ? '' : r.rows, r.columns == null ? '' : r.columns, r.filters]; }) },
        { name: 'Searches', columns: [txt('When'), txt('Person'), txt('Title'), txt('Report'), txt('Search box'), txt('Searched for')],
          rows: searchRows(v).map(function (r) { return [stamp(r.at), r.person, r.jobTitle, r.title, r.box, r.term]; }) }
      ]
    }).then(null, function (err) { console.error('Activity log export failed:', err); showError('The Excel file could not be made.'); });
  }
  function exportPdf() {
    var shown = false, mark = function () { shown = true; };
    window.addEventListener('beforeprint', mark);
    try { window.print(); } catch (x) {  }
    window.removeEventListener('beforeprint', mark);
    if (shown || !window.AbcExcel) return;
    var css = [];
    [].forEach.call(document.styleSheets, function (s) { try { [].forEach.call(s.cssRules, function (r) { css.push(r.cssText); }); } catch (x) {  } });
    var html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Activity Log</title><style>' + css.join('\n').replace(/<\/style/gi, '<\\/style') +
      '</style></head><body class="is-report alog-page">' + document.querySelector('.topbar').outerHTML +
      '<main class="alog"><p class="sample-note">' + esc(filtersUsed().map(function (f) { return f.label + ': ' + f.value; }).join(' · ')) + '</p>' + $('alogGrid').outerHTML + '</main>' +
      '<script>window.addEventListener("load",function(){setTimeout(function(){window.print();},500);});<\/script></body></html>';
    window.AbcExcel.save(new Blob([html], { type: 'text/html' }), 'activity-log-' + new Date().toLocaleDateString('en-CA'), 'html');
    showError('Printing is blocked inside Domo, so a print-ready file was downloaded. Open it and choose Save as PDF as the printer.');
  }

  var LIVE = '/domo/datastores/v1/collections/LiveView/documents/';
  var WATCH_EVERY_MS = 15000, LIVE_POLL_MS = 8000, SHOT_SHOWN_MS = 90 * 1000;
  var live = { open: false, el: null, watchId: null, timers: [], shots: [] };
  function ago(t) { var s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 60 ? s + 's ago' : Math.floor(s / 60) + 'm ' + ('0' + (s % 60)).slice(-2) + 's ago'; }
  function liveEl() {
    if (live.el) return live.el;
    var el = document.createElement('div');
    el.className = 'alog-live';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'alogLiveTitle');
    el.innerHTML = '<div class="alog-live__box">' +
      '<header class="alog-live__head"><img src="assets/telescope.png" alt="" width="40" height="40" />' +
        '<div><h2 id="alogLiveTitle">Live view</h2><p id="alogLiveSub">Asking active apps for a picture…</p></div>' +
        '<button type="button" class="alog-live__close" data-live-close aria-label="Close live view" title="Close (Esc)">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>' +
      '<div class="alog-live__grid" id="alogLiveGrid" aria-live="polite"></div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      if (e.target === el || (e.target.closest && e.target.closest('[data-live-close]'))) { closeLive(); return; }
      var shot = e.target.closest && e.target.closest('.alog-shot');
      if (shot) shot.classList.toggle('is-zoom');
    });
    return live.el = el;
  }
  function watchPing() {
    var c = { kind: 'watch', at: new Date().toISOString() };
    if (live.watchId) return domo.put(LIVE + live.watchId, { content: c }).then(noop, function () { live.watchId = null; });
    return domo.post(LIVE + 'query', { 'content.kind': 'watch' }).then(function (docs) {
      if (docs && docs.length) { live.watchId = docs[0].id; return domo.put(LIVE + live.watchId, { content: c }); }
      return domo.post(LIVE, { content: c }).then(function (d) { live.watchId = d && d.id; });
    }).then(noop, noop);
  }
  function livePoll() {
    if (!live.open) return;
    domo.post(LIVE + 'query', { 'content.kind': 'shot' }).then(function (docs) {
      var t = Date.now(), byUser = {};
      (docs || []).forEach(function (d) {
        var c = d.content || {}, at = Date.parse(c.at);
        if (!c.img || !at || t - at > SHOT_SHOWN_MS || isExcluded(c.userName)) return;
        if (!byUser[c.userId] || at > byUser[c.userId].at) byUser[c.userId] = { at: at, c: c };
      });
      live.shots = values(byUser).sort(function (a, b) { return String(a.c.userName).localeCompare(String(b.c.userName)); });
      renderLive();
    }, function () { $('alogLiveSub').textContent = "Couldn't read the pictures. If the app was just updated, publish it again so the LiveView collection exists."; });
  }
  function renderLive() {
    if (!live.open) return;
    var zoomed = {};
    [].forEach.call(live.el.querySelectorAll('.alog-shot.is-zoom'), function (n) { zoomed[n.getAttribute('data-user')] = true; });
    var n = live.shots.length;
    $('alogLiveSub').textContent = n ? n + (n === 1 ? ' person' : ' people') + ' · pictures refresh about every 20 seconds while this is open'
      : 'Waiting for pictures. People active in the last 5 minutes appear within about 20 seconds.';
    $('alogLiveGrid').innerHTML = n ? live.shots.map(function (s) {
      var c = s.c;
      return '<figure class="alog-shot' + (zoomed[c.userId] ? ' is-zoom' : '') + '" data-user="' + esc(c.userId) + '">' +
        '<figcaption><span class="alog-msg__avatar" aria-hidden="true">' + esc(initials(c.userName)) + '</span>' +
          '<span class="alog-shot__who"><b>' + esc(c.userName || 'Unknown') + '</b><span>' + esc([c.userTitle, c.report].filter(Boolean).join(' · ')) + '</span></span>' +
          '<span class="alog-shot__ago">' + esc(ago(s.at)) + '</span></figcaption>' +
        '<img src="' + esc(c.img) + '" alt="' + esc((c.userName || 'Someone') + "'s app page: " + (c.report || '')) + '" width="' + esc(c.w || 960) + '" height="' + esc(c.h || 600) + '" />' +
        '</figure>';
    }).join('') : '<p class="alog-empty">No one is active right now, or their pictures are still coming in.</p>';
  }
  function openLive() {
    if (!window.domo || typeof domo.post !== 'function') { showError('Live view only works inside the Domo app.'); return; }
    var el = liveEl();
    live.open = true;
    el.hidden = false;
    document.body.classList.add('alog-live-open');
    renderLive();
    watchPing().then(livePoll);
    live.timers = [setInterval(watchPing, WATCH_EVERY_MS), setInterval(livePoll, LIVE_POLL_MS)];
    el.querySelector('[data-live-close]').focus();
  }
  function closeLive() {
    if (!live.open) return;
    live.open = false;
    live.timers.forEach(clearInterval);
    live.timers = [];
    live.el.hidden = true;
    document.body.classList.remove('alog-live-open');
    var gone = function (d) { return domo['delete'](LIVE + d.id).then(noop, noop); };
    domo.post(LIVE + 'query', { 'content.kind': { '$in': ['watch', 'shot'] } }).then(function (docs) { (docs || []).forEach(gone); }, function () {
      ['watch', 'shot'].forEach(function (k) { domo.post(LIVE + 'query', { 'content.kind': k }).then(function (docs) { (docs || []).forEach(gone); }, noop); });
    });
    live.watchId = null;
    live.shots = [];
    var b = document.querySelector('[data-scope]');
    if (b) b.focus();
  }
  function noop() {}
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && live.open) closeLive(); });
  window.addEventListener('pagehide', function () { if (live.open) closeLive(); });
  $('alogLeft').addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-scope]')) openLive(); });

  var tip = $('alogTip');
  document.addEventListener('mousemove', function (e) {
    var el = e.target.closest && e.target.closest('[data-tip]');
    if (!el) { tip.hidden = true; return; }
    tip.textContent = el.getAttribute('data-tip');
    tip.hidden = false;
    var x = e.clientX + 14, y = e.clientY + 14, w = tip.offsetWidth, h = tip.offsetHeight;
    if (x + w > window.innerWidth - 8) x = e.clientX - w - 14;
    if (y + h > window.innerHeight - 8) y = e.clientY - h - 14;
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  });
  document.addEventListener('mouseleave', function () { tip.hidden = true; });

  $('fPeriod').innerHTML = PERIODS.map(function (p) { return '<option value="' + p.k + '"' + (p.k === st.period ? ' selected' : '') + '>' + esc(p.label) + '</option>'; }).join('');
  $('fPeriod').addEventListener('change', function () { st.period = this.value; load(false); });
  $('fPerson').addEventListener('change', function () { st.person = this.value; render(); });
  $('fReport').addEventListener('change', function () { st.report = this.value; render(); });
  $('alogRefresh').addEventListener('click', function () { load(true); });
  $('alogExcel').addEventListener('click', exportExcel);
  $('alogPdf').addEventListener('click', exportPdf);
  var lastKey = 0;
  window.addEventListener('keydown', function (e) {
    var isL = e.code === 'KeyL' || String(e.key || '').toLowerCase() === 'l' || e.keyCode === 76;
    if (!isL || !((e.ctrlKey || e.metaKey) && e.shiftKey && e.altKey)) return;
    e.preventDefault();
    if (Date.now() - lastKey < 700 || $('alogRefresh').disabled) return;
    lastKey = Date.now();
    load(true);
  }, true);
  function showTab(k, focus) {
    st.tab = k;
    TABS.forEach(function (t) {
      var b = $('alogTab-' + t.k), p = $('alogPanel-' + t.k), on = t.k === k;
      if (!b || !p) return;
      b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; b.classList.toggle('is-active', on); p.hidden = !on;
      if (on && focus) b.focus();
    });
  }
  $('alogLeft').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-tab]');
    if (b) showTab(b.getAttribute('data-tab'));
  });
  $('alogLeft').addEventListener('keydown', function (e) {
    var b = e.target.closest && e.target.closest('[data-tab]');
    if (!b) return;
    var i = TABS.map(function (t) { return t.k; }).indexOf(b.getAttribute('data-tab')), n = TABS.length;
    var j = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (j < 0) return;
    e.preventDefault();
    showTab(TABS[j].k, true);
  });
  load(false);
})();
