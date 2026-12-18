var SURPLUS_URL = 'index.html';
var LANDING_URL = '../index.html';

var TRACKER = {
  dataset: 'surplus2026membertracking',
  rows: [
    { id: 'dollars', title: 'Surplus $ Tracker' },
    { id: 'members', title: 'Member Surplus Details' }
  ]
};

function $(id) { return document.getElementById(id); }
function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); }
function q(name) { return '`' + String(name).replace(/`/g, '') + '`'; }
function sqlStr(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }
function blank(v) { return v === null || v === undefined || String(v).trim() === ''; }
var BLANK = '(blank)';

var TRACKER_BU_FILTER = "`Business Unit` IS NOT NULL AND TRIM(`Business Unit`) <> '' AND `Business Unit` NOT IN ('Farm & Agriculture', 'Pet Supplies')";

var MEMBER_INCLUDE = [
  'Member A', 'Member B', 'Member C', 'Member D',
  'Member E', 'Member F', 'Member G', 'Member H',
  'Member I', 'Member AH', 'Member J', 'Member K',
  'Member L', 'Member M', 'Member N',
  'Member AF', 'Member O', 'Member P',
  'Member Q', 'Member R', 'Member S',
  'Member T', 'Member AC', 'Member AG',
  'Member U', 'Member V', 'Member W', 'Member X',
  'Member Y', 'Member AD', 'Member Z', 'Member AA',
  'Member AB', 'Member AE'
];
function memberFilterSQL() {
  var names = [];
  MEMBER_INCLUDE.forEach(function (n) {
    names.push(n);
    if (n.indexOf('\'') !== -1) names.push(n.replace(/'/g, '’'));
  });
  return names.length ? 'TRIM(`Parent Member Name`) IN (' + names.map(sqlStr).join(', ') + ')' : null;
}
function membersNotShown(rows) {
  var seen = {};
  rows.forEach(function (r) { if (!blank(r.member)) seen[norm(r.member)] = true; });
  return MEMBER_INCLUDE.filter(function (n) { return !seen[norm(n)]; });
}
function trackerNums(margin, totalLabel) {
  var a = [
    { key: 'invUnits', label: 'Surplus 2026 Invoice Units', sum: 'Surplus 2026 Invoice Units', f: 'count' },
    { key: 'invDollars', label: 'Surplus 2026 Invoice Dollars', sum: 'Surplus 2026 Invoice Dollars', f: 'money' }
  ];
  if (margin) a.push({ key: 'margin', label: 'Surplus Margin Dollars', sum: 'Surplus Margin Dollars', f: 'money2' });
  return a.concat([
    { key: 'ooUnits', label: 'Surplus 2026 Open Order Units', sum: 'Surplus 2026 Open Order Units', f: 'count' },
    { key: 'ooDollars', label: 'Surplus 2026 Open Order Dollars', sum: 'Surplus 2026 Open Order Dollars', f: 'money' },
    { key: 'total', label: totalLabel || 'Total Surplus 2026 Dollars', sum: 'Total Obsolete 2026 Dollars', f: 'money' }
  ]);
}
var TRACKER_DRILLS = {
  dollars: {
    title: 'Surplus $ Tracker',
    dataset: TRACKER.dataset,
    where: [TRACKER_BU_FILTER],
    levels: [
      { name: 'Business Unit', sort: { key: 'bu', dir: 1 },
        columns: [{ key: 'bu', label: 'Business Unit', field: 'Business Unit', link: true }].concat(trackerNums(false)) },
      { name: 'Program Name', sort: { key: 'total', dir: -1 }, hideZero: true,
        columns: [{ key: 'program', label: 'Program Name', field: 'Program Name', link: true }].concat(trackerNums(false)) },
      { name: 'Item', sort: { key: 'total', dir: -1 },
        columns: [
          { key: 'item', label: 'ABC Item ID', field: 'ABC Item ID' },
          { key: 'desc', label: 'Item Description', field: 'Item Description' }
        ].concat(trackerNums(true)) }
    ]
  },
  members: {
    title: 'Member Surplus Details',
    dataset: TRACKER.dataset,
    where: [memberFilterSQL()].filter(Boolean),
    levels: [
      { name: 'Member', sort: { key: 'member', dir: 1 },
        columns: [{ key: 'member', label: 'Parent Member Name', field: 'Parent Member Name', link: true }].concat(trackerNums(false)) },
      { name: 'Business Unit', sort: { key: 'bu', dir: 1 }, where: [TRACKER_BU_FILTER],
        columns: [{ key: 'bu', label: 'Business Unit', field: 'Business Unit', link: true }].concat(trackerNums(false, 'Total Obsolete 2026 Dollars')) },
      { name: 'Program Name', sort: { key: 'total', dir: -1 }, hideZero: true,
        columns: [{ key: 'program', label: 'Program Name', field: 'Program Name', link: true }].concat(trackerNums(false, 'Total Obsolete 2026 Dollars')) },
      { name: 'Item', sort: { key: 'total', dir: -1 },
        columns: [
          { key: 'item', label: 'ABC Item ID', field: 'ABC Item ID' },
          { key: 'desc', label: 'Item Description', field: 'Item Description' }
        ].concat(trackerNums(false, 'Total Obsolete 2026 Dollars')) }
    ]
  }
};

var have = {};
function col(name, ds) {
  var h = have[ds];
  if (!h) return null;
  var names = Array.isArray(name) ? name : [name];
  for (var k = 0; k < names.length; k++) if (h[norm(names[k])]) return h[norm(names[k])];
  return null;
}
function dsql(sql, ds) {
  return window.domo.post('/sql/v1/' + ds, sql, { contentType: 'text/plain' }).then(function (res) {
    return { columns: (res && res.columns) || [], rows: (res && res.rows) || [] };
  });
}
var columnsLoading = {};
function readColumns(ds) {
  if (have[ds]) return Promise.resolve();
  if (!columnsLoading[ds]) {
    columnsLoading[ds] = dsql('SELECT * FROM ' + ds + ' LIMIT 1', ds).then(function (res) {
      var h = {};
      res.columns.forEach(function (c) { h[norm(c)] = c; });
      have[ds] = h;
    }, function (err) { delete columnsLoading[ds]; throw err; });
  }
  return columnsLoading[ds];
}

function isText(c) { return !!c.field; }
function isMeasure(c) { return !!c.sum; }
function measureSQL(c, ds) { var f = col(c.sum, ds); return f ? 'SUM(' + q(f) + ')' : 'NULL'; }

var MONEY0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
var MONEY2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
var WHOLE = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
function cell(v, c) {
  if (v === null || v === undefined || !isFinite(v)) return '—';
  return c.f === 'money2' ? MONEY2.format(v) : c.f === 'money' ? MONEY0.format(v) : WHOLE.format(v);
}
function nameOf(v) { return blank(v) ? BLANK : String(v); }
function num(v) { if (v === null || v === undefined || v === '') return null; var n = Number(v); return isNaN(n) ? null : n; }
function allZero(o, cols) {
  return cols.every(function (c) { var v = o[c.key]; return v === null || v === undefined || !isFinite(v) || Math.round(v * 100) === 0; });
}
function isValue(c, v) { return blank(v) ? '(' + q(c) + ' IS NULL OR TRIM(' + q(c) + ") = '')" : q(c) + ' = ' + sqlStr(v); }
function linkCol(L) { return L.columns.filter(function (c) { return c.link; })[0]; }

var drills = {};
function drillLevel(d) { return d.cfg.levels[d.path.length]; }

function loadDrill(id) {
  var d = drills[id], L = drillLevel(d), ds = d.cfg.dataset, my = ++d.token;
  if (!(window.domo && typeof window.domo.post === 'function')) { d.rows = 'nodomo'; drawDrill(id); return; }
  d.rows = 'loading';
  drawDrill(id);
  readColumns(ds).then(function () {
    var where = (d.cfg.where || []).concat(L.where || []).map(function (s) { return '(' + s + ')'; });
    d.path.forEach(function (v, k) {
      var lc = linkCol(d.cfg.levels[k]), pc = col(lc.field, ds);
      if (!pc) throw new Error(lc.label + ' is not in the dataset');
      where.push(isValue(pc, v));
    });
    var texts = L.columns.filter(function (c) { return isText(c) && col(c.field, ds); });
    var meas = L.columns.filter(isMeasure);
    var sel = texts.map(function (c) { return q(col(c.field, ds)); }).concat(meas.map(function (c) { return measureSQL(c, ds); }));
    return dsql('SELECT ' + sel.join(', ') + ' FROM ' + ds + (where.length ? ' WHERE ' + where.join(' AND ') : '') +
      (texts.length ? ' GROUP BY ' + texts.map(function (c) { return q(col(c.field, ds)); }).join(', ') : ''), ds).then(function (res) {
      var rows = res.rows.map(function (r) {
        var o = {}, n = 0;
        texts.forEach(function (c) { o[c.key] = r[n++]; });
        meas.forEach(function (c) { o[c.key] = num(r[n++]); });
        return o;
      });
      return L.hideZero ? rows.filter(function (o) { return !allZero(o, meas); }) : rows;
    });
  }).then(function (rows) {
    if (my !== d.token) return;
    d.rows = rows;
    drawDrill(id);
    tools.sync();
  }, function (err) {
    if (my !== d.token) return;
    console.error(d.cfg.title + ' failed:', err);
    d.rows = 'error';
    drawDrill(id);
    tools.sync();
  });
}

function sortedRows(d) {
  var L = drillLevel(d), s = d.sort[d.path.length] || L.sort;
  var c = L.columns.filter(function (x) { return x.key === s.key; })[0] || L.columns[0];
  return { s: s, rows: d.rows.slice().sort(function (a, b) {
    var x = a[c.key], y = b[c.key];
    if (isText(c)) return s.dir * String(blank(x) ? '' : x).localeCompare(String(blank(y) ? '' : y), undefined, { numeric: true });
    if ((x === null || x === undefined) && (y === null || y === undefined)) return 0;
    if (x === null || x === undefined) return 1;
    if (y === null || y === undefined) return -1;
    return s.dir * (x - y);
  }) };
}
function totalRow(d) {
  var L = drillLevel(d), o = {};
  L.columns.forEach(function (c) {
    if (!isMeasure(c)) return;
    var has = d.rows.some(function (r) { return r[c.key] !== null; });
    o[c.key] = has ? d.rows.reduce(function (s, r) { return s + (r[c.key] || 0); }, 0) : null;
  });
  return o;
}

function drawDrill(id) {
  var d = drills[id], el = $('table-' + id), L = drillLevel(d), at = d.path.length, levels = d.cfg.levels;
  var next = levels[at + 1], ds = d.cfg.dataset;
  var trail = ['<button type="button" class="sp-drill__crumb" data-to="0"' + (at === 0 ? ' aria-current="true" disabled' : '') + '>All ' + esc(levels[0].name.toLowerCase()) + 's</button>'];
  d.path.forEach(function (v, k) {
    trail.push('<button type="button" class="sp-drill__crumb" data-to="' + (k + 1) + '"' + (k === at - 1 ? ' aria-current="true" disabled' : '') + '>' + esc(nameOf(v)) + '</button>');
  });
  var hint = at === 0 ? 'By ' + levels[0].name.toLowerCase() + '. Select one to see its ' + levels[1].name.toLowerCase() + 's.' :
    L.name + 's in ' + d.path.map(nameOf).reverse().join(', ') + '.' + (next ? ' Select one to see its ' + next.name.toLowerCase() + 's.' : '');
  var steps = '<div class="sp-steps"><span class="sp-steps__count">Level ' + (at + 1) + ' of ' + levels.length + '</span><ol aria-label="Drill levels">' +
    levels.map(function (x, k) {
      var inner = '<span class="sp-step__n" aria-hidden="true">' + (k + 1) + '</span>' + esc(x.name);
      if (k < at) return '<li class="is-done"><button type="button" class="sp-step" data-to="' + k + '" title="Back to ' + esc(x.name) + '">' + inner + '</button></li>';
      return '<li><span class="sp-step' + (k === at ? ' is-current" aria-current="step' : '') + '">' + inner + '</span></li>';
    }).join('') + '</ol></div>';
  var head = '<div class="tablecard__head"><h2 class="kpicard__title">' + esc(d.cfg.title) + '</h2>' +
    '<nav class="sp-drill__trail" aria-label="Drill level">' + trail.join('<span class="sp-drill__sep" aria-hidden="true">›</span>') + '</nav></div>' +
    '<p class="kpicard__period">' + esc(hint) + '</p>' + steps;
  var rows = d.rows;
  if (rows === 'loading' || rows === null) { el.innerHTML = head + '<p class="kpicard__msg">Loading…</p>'; return; }
  if (rows === 'nodomo') { el.innerHTML = head + '<p class="kpicard__msg">Open this app in Domo to load data.</p>'; return; }
  if (rows === 'error') { el.innerHTML = head + '<p class="kpicard__msg">Could not load this table. Try again in a moment.</p>'; return; }
  var notes = '', missing = [];
  L.columns.forEach(function (c) {
    var f = c.field || c.sum;
    if (!col(f, ds)) missing.push(Array.isArray(f) ? c.label + ' (looked for ' + f.join(', ') + ')' : f);
  });
  if (missing.length) {
    var h = have[ds] || {};
    notes += '<p class="sp-drill__note">Not in the dataset, shown as —: ' + esc(missing.join('; ')) + '.</p>' +
      '<details class="sp-drill__note"><summary>The dataset\'s columns</summary>' + esc(Object.keys(h).map(function (k) { return h[k]; }).join(', ')) + '</details>';
  }
  if (id === 'members' && at === 0) {
    var gone = membersNotShown(rows);
    if (gone.length) notes += '<p class="sp-drill__note">No rows for ' + gone.length + ' of the ' + MEMBER_INCLUDE.length + ' members: ' + esc(gone.join('; ')) + '.</p>';
  }
  if (L.hideZero) notes += '<p class="sp-drill__note">Programs with 0 in every column are not shown.</p>';
  if (!rows.length) {
    el.innerHTML = head + '<p class="kpicard__msg">' + (L.hideZero ? 'No programs here have surplus this year right now: every one is 0 across.' : 'No rows at this level.') + '</p>' + notes;
    return;
  }
  var cols = L.columns, sr = sortedRows(d), tot = totalRow(d);
  var th = cols.map(function (c) {
    var on = sr.s.key === c.key, arrow = on ? (sr.s.dir < 0 ? ' ↓' : ' ↑') : '';
    return '<th scope="col"' + (isText(c) ? '' : ' class="num"') + ' aria-sort="' + (on ? (sr.s.dir < 0 ? 'descending' : 'ascending') : 'none') + '">' +
      '<button type="button" class="sp-sort" data-sort="' + c.key + '">' + esc(c.label) + arrow + '</button></th>';
  }).join('');
  var total = '<tr class="gtotal">' + cols.map(function (c, n) {
    if (n === 0) return '<th scope="row">Total</th>';
    return isText(c) ? '<td></td>' : '<td class="num' + (tot[c.key] < 0 ? ' neg' : '') + '">' + cell(tot[c.key], c) + '</td>';
  }).join('') + '</tr>';
  var body = sr.rows.map(function (r) {
    return '<tr>' + cols.map(function (c, n) {
      var v = r[c.key];
      if (c.link && next) return '<th scope="row"><button type="button" class="sp-drill__link" data-drill="' + esc(JSON.stringify(blank(v) ? null : v)) + '">' + esc(nameOf(v)) + '</button></th>';
      if (isText(c)) return (n === 0 ? '<th scope="row">' : '<td>') + esc(blank(v) ? '' : v) + (n === 0 ? '</th>' : '</td>');
      return '<td class="num' + (v < 0 ? ' neg' : '') + '">' + cell(v, c) + '</td>';
    }).join('') + '</tr>';
  }).join('');
  var wideKey = cols.some(function (c) { return c.key === 'desc'; }) ? 'desc' : cols[0].key;
  el.innerHTML = head + '<div class="dtable-wrap"><table class="dtable sp-drill"><colgroup>' +
      cols.map(function (c) { return '<col' + (c.key === wideKey ? ' class="sp-col-wide"' : '') + '>'; }).join('') + '</colgroup>' +
    '<thead><tr>' + th + '</tr></thead><tbody>' + total + body + '</tbody></table></div>' + notes;
}

$('rows').innerHTML = TRACKER.rows.map(function (r) {
  if (TRACKER_DRILLS[r.id]) return '<section class="kpicard tablecard fullrow" id="table-' + r.id + '" data-table="' + r.id + '" aria-label="' + esc(r.title) + '"></section>';
  return '<section class="kpicard tablecard fullrow" id="row-' + r.id + '" aria-labelledby="title-' + r.id + '">' +
    '<div class="tablecard__head"><h2 class="kpicard__title" id="title-' + r.id + '">' + esc(r.title) + '</h2></div>' +
    '<p class="kpicard__msg sh-pending">To come: this row\'s content is still to be given.</p>' +
  '</section>';
}).join('');
Object.keys(TRACKER_DRILLS).forEach(function (id) {
  drills[id] = { cfg: TRACKER_DRILLS[id], path: [], rows: null, sort: {}, token: 0 };
});

$('rows').addEventListener('click', function (e) {
  var t = e.target.closest('[data-table]');
  if (!t) return;
  var id = t.getAttribute('data-table'), d = drills[id];
  var link = e.target.closest('[data-drill]');
  if (link) {
    d.path.push(JSON.parse(link.getAttribute('data-drill')));
    loadDrill(id);
    if (t.getBoundingClientRect().top < 0) t.scrollIntoView({ block: 'start' });
    var first = t.querySelector('.sp-drill__crumb:not([disabled])');
    if (first) first.focus({ preventScroll: true });
    tools.sync();
    return;
  }
  var to = e.target.closest('[data-to]');
  if (to && !to.disabled) {
    d.path = d.path.slice(0, Number(to.getAttribute('data-to')));
    loadDrill(id);
    tools.sync();
    return;
  }
  var srt = e.target.closest('[data-sort]');
  if (srt && Array.isArray(d.rows)) {
    var at = d.path.length, L = drillLevel(d), key = srt.getAttribute('data-sort'), cur = d.sort[at] || L.sort;
    var c = L.columns.filter(function (x) { return x.key === key; })[0];
    d.sort[at] = { key: key, dir: cur.key === key ? -cur.dir : (isText(c) ? 1 : -1) };
    drawDrill(id);
    var again = t.querySelector('[data-sort="' + key + '"]');
    if (again) again.focus({ preventScroll: true });
    tools.sync();
  }
});

function drillExport(id) {
  var d = drills[id], cols = drillLevel(d).columns, tot = totalRow(d);
  var columns = cols.map(function (c) {
    return c.f === 'money' ? { label: c.label, type: 'money', decimals: 0 } : c.f === 'money2' ? { label: c.label, type: 'money', decimals: 2 } :
      c.f === 'count' ? { label: c.label, type: 'int' } : { label: c.label };
  });
  function line(r) { return cols.map(function (c) { var v = r[c.key]; return isText(c) ? (c.link ? nameOf(v) : blank(v) ? '' : String(v)) : (v === null || v === undefined || !isFinite(v) ? null : v); }); }
  var total = line(tot);
  total[0] = 'Total';
  return Promise.resolve({ columns: columns, rows: [total].concat(sortedRows(d).rows.map(line)) });
}

function drillsMoved() { return Object.keys(drills).some(function (id) { return drills[id].path.length || Object.keys(drills[id].sort).length; }); }
var tools = SurplusTools.init({
  title: 'Current Year Surplus Tracker',
  fileBase: 'Current-Year-Surplus-Tracker',
  resetHint: 'Back to the default view (every table at its top level)',
  canReset: drillsMoved,
  onReset: function () {
    Object.keys(drills).forEach(function (id) { drills[id].path = []; drills[id].sort = {}; loadDrill(id); });
    tools.sync();
  },
  filters: function () { return []; },
  parts: function () {
    return TRACKER.rows.map(function (r) {
      var d = drills[r.id];
      if (!d) return { key: r.id, name: r.title, ready: false };
      return { key: r.id, name: r.title, sheet: r.title,
        why: 'As on screen: the ' + drillLevel(d).name + ' level' + (d.path.length ? ' under ' + d.path.map(nameOf).join(' › ') : '') + ', its sort and the Total row',
        ready: Array.isArray(d.rows) };
    });
  },
  partData: drillExport
});

Object.keys(drills).forEach(loadDrill);

document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !tools.isOpen()) window.location.href = SURPLUS_URL; });
document.getElementById('home').addEventListener('click', function () { window.location.href = LANDING_URL; });
