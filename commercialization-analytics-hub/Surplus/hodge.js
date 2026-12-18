var SURPLUS_URL = 'index.html';
var LANDING_URL = '../index.html';

var HODGE = {
  dataset: 'obsoleteinvent',
  rows: [
    { id: 'row1', title: '' },
    { id: 'drill', title: 'Hodge Podge Drill Table' }
  ]
};

function $(id) { return document.getElementById(id); }
function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); }
function q(name) { return '`' + String(name).replace(/`/g, '') + '`'; }
function sqlStr(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }
function blank(v) { return v === null || v === undefined || String(v).trim() === ''; }
function rowName(r, n) { return r.title || 'Row ' + (n + 1); }
var BLANK = '(blank)';


var HODGE_THRESHOLDS = {
  unit:  { name: 'VAR | Unit Threshold', label: 'Inventory Unit', hint: 'Most available on hand units an item can have',
           options: [10, 25, 50], start: 10, f: 'count' },
  sales: { name: 'VAR | Sales Threshold', label: 'Sales Unit', hint: 'Most units an item can have sold in the last 12 months',
           options: [0, 25, 50], start: 0, f: 'count' },
  cost:  { name: 'VAR | Landed Cost Threshold', label: 'Landed Cost', hint: 'Most an item\'s on hand can be worth at WH landed cost',
           options: [500, 1000, 2000], start: 500, f: 'money' }
};
Object.keys(HODGE_THRESHOLDS).forEach(function (k) { HODGE_THRESHOLDS[k].value = HODGE_THRESHOLDS[k].start; });
var THRESHOLD_KEYS = ['unit', 'sales', 'cost'];
var HODGE_FILTERS = {
  buField: 'Business Unit',
  buNotIn: ['Farm & Agriculture', 'Pet Supplies'],
  buExcludeBlank: true,
  excludeZeroItems: true
};
function buFilterSQL(ds) {
  var c = col(HODGE_FILTERS.buField, ds);
  if (!c) return null;
  var parts = [];
  if (HODGE_FILTERS.buExcludeBlank) parts.push(q(c) + ' IS NOT NULL AND TRIM(' + q(c) + ") <> ''");
  if (HODGE_FILTERS.buNotIn.length) parts.push(q(c) + ' NOT IN (' + HODGE_FILTERS.buNotIn.map(sqlStr).join(', ') + ')');
  return parts.length ? parts.join(' AND ') : null;
}
var HF = {
  repl: 'Replenishment Status', units: 'Available On Hand Units All Time', sales: 'Sum of Last 12 Months Sales Units',
  cost: 'WH Landed Cost', item: 'ABC Item ID'
};
function thresholdSQL(t) {
  return typeof t.value === 'number' && isFinite(t.value) ? String(t.value) : null;
}
function hodgeIf(ds) {
  var F = {};
  for (var k in HF) { F[k] = col(HF[k], ds); if (!F[k]) return null; }
  var tu = thresholdSQL(HODGE_THRESHOLDS.unit, ds), ts = thresholdSQL(HODGE_THRESHOLDS.sales, ds), tc = thresholdSQL(HODGE_THRESHOLDS.cost, ds);
  if (!tu || !ts || !tc) return null;
  var u = q(F.units);
  return q(F.repl) + " IN ('Close Out', 'Discontinued')" +
    ' AND ' + u + ' > 0' +
    ' AND ' + u + ' <= ' + tu +
    ' AND IFNULL(' + q(F.sales) + ', 0) <= ' + ts +
    ' AND (IFNULL(' + q(F.cost) + ', 0) * IFNULL(' + u + ', 0)) <= ' + tc;
}
function hodgeMissing(ds) {
  var out = [];
  for (var k in HF) if (!col(HF[k], ds)) out.push(HF[k]);
  THRESHOLD_KEYS.forEach(function (k) {
    if (!thresholdSQL(HODGE_THRESHOLDS[k])) out.push(HODGE_THRESHOLDS[k].label + ' (set it above the table)');
  });
  return out;
}
function hodgeNums(top) {
  return [
    { key: 'count', label: 'Item Count', f: 'count',
      sql: function (w, ds) { return 'COUNT(DISTINCT CASE WHEN ' + w + ' THEN ' + q(col(HF.item, ds)) + ' END)'; } },
    { key: 'units', label: top ? 'Available On Hand Units' : 'Hodge Podge On Hand', f: 'count',
      sql: function (w, ds) { return 'SUM(CASE WHEN ' + w + ' THEN ' + q(col(HF.units, ds)) + ' ELSE 0 END)'; } },
    { key: 'dollars', label: top ? 'Total at Landed Cost' : 'Hodge Podge Total', f: 'money',
      sql: function (w, ds) { return 'SUM(CASE WHEN ' + w + ' THEN IFNULL(' + q(col(HF.cost, ds)) + ', 0) * IFNULL(' + q(col(HF.units, ds)) + ', 0) ELSE 0 END)'; } }
  ];
}
var HODGE_DRILLS = {
  drill: {
    title: 'Hodge Podge Drill Table',
    dataset: HODGE.dataset,
    levels: [
      { name: 'Business Unit', sort: { key: 'bu', dir: 1 },
        columns: [{ key: 'bu', label: 'Business Unit', field: 'Business Unit', link: true }].concat(hodgeNums(true)) },
      { name: 'Program Name', sort: { key: 'dollars', dir: -1 }, hideZero: true,
        columns: [{ key: 'program', label: 'Program Name', field: 'Program Name', link: true }].concat(hodgeNums(false)) },
      { name: 'Item', sort: { key: 'dollars', dir: -1 },
        columns: [
          { key: 'item', label: 'ABC Item ID', field: 'ABC Item ID' },
          { key: 'desc', label: 'Item Description', field: 'Item Description' }
        ].concat(hodgeNums(false)) }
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
function isMeasure(c) { return !!c.sql; }
function measureSQL(c, ds) { var w = hodgeIf(ds); return w ? c.sql(w, ds) : 'NULL'; }

var MONEY = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
var WHOLE = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
function cell(v, c) {
  if (v === null || v === undefined || !isFinite(v)) return '—';
  return c.f === 'money' ? MONEY.format(v) : WHOLE.format(v);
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
    var hw = hodgeIf(ds), where = hw ? ['(' + hw + ')'] : [];
    var bf = buFilterSQL(ds);
    if (!bf) throw new Error(HODGE_FILTERS.buField + ' is not in the dataset (needed for the card filter)');
    where.push('(' + bf + ')');
    d.path.forEach(function (v, k) {
      var lc = linkCol(d.cfg.levels[k]), pc = col(lc.field, ds);
      if (!pc) throw new Error(lc.label + ' is not in the dataset');
      where.push(isValue(pc, v));
    });
    var texts = L.columns.filter(function (c) { return isText(c) && col(c.field, ds); });
    var meas = L.columns.filter(isMeasure);
    var sel = texts.map(function (c) { return q(col(c.field, ds)); }).concat(meas.map(function (c) { return measureSQL(c, ds); }));
    var countCol = L.columns.filter(function (c) { return c.key === 'count'; })[0];
    var having = HODGE_FILTERS.excludeZeroItems && countCol && texts.length && hw ? ' HAVING ' + measureSQL(countCol, ds) + ' > 0' : '';
    return dsql('SELECT ' + sel.join(', ') + ' FROM ' + ds + (where.length ? ' WHERE ' + where.join(' AND ') : '') +
      (texts.length ? ' GROUP BY ' + texts.map(function (c) { return q(col(c.field, ds)); }).join(', ') : '') + having, ds).then(function (res) {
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
    if (c.field && !col(c.field, ds)) missing.push(Array.isArray(c.field) ? c.label + ' (looked for ' + c.field.join(', ') + ')' : c.field);
  });
  var hm = hodgeMissing(ds);
  if (hm.length) missing.push('the item count, units and dollars need ' + hm.join(', '));
  if (missing.length) {
    var h = have[ds] || {};
    notes += '<p class="sp-drill__note">Not in the dataset, shown as —: ' + esc(missing.join('; ')) + '.</p>' +
      '<details class="sp-drill__note"><summary>The dataset\'s columns</summary>' + esc(Object.keys(h).map(function (k) { return h[k]; }).join(', ')) + '</details>';
  }
  if (L.hideZero) notes += '<p class="sp-drill__note">Programs with 0 in every column are not shown.</p>';
  if (!rows.length) {
    el.innerHTML = head + '<p class="kpicard__msg">' + (L.hideZero ? 'No programs here have hodge podge items right now: every one is 0 across.' : 'No rows at this level.') + '</p>' + notes;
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
    return isText(c) ? '<td></td>' : '<td class="num">' + cell(tot[c.key], c) + '</td>';
  }).join('') + '</tr>';
  var body = sr.rows.map(function (r) {
    return '<tr>' + cols.map(function (c, n) {
      var v = r[c.key];
      if (c.link && next) return '<th scope="row"><button type="button" class="sp-drill__link" data-drill="' + esc(JSON.stringify(blank(v) ? null : v)) + '">' + esc(nameOf(v)) + '</button></th>';
      if (isText(c)) return (n === 0 ? '<th scope="row">' : '<td>') + esc(blank(v) ? '' : v) + (n === 0 ? '</th>' : '</td>');
      return '<td class="num">' + cell(v, c) + '</td>';
    }).join('') + '</tr>';
  }).join('');
  var wideKey = cols.some(function (c) { return c.key === 'desc'; }) ? 'desc' : cols[0].key;
  el.innerHTML = head + '<div class="dtable-wrap"><table class="dtable sp-drill"><colgroup>' +
      cols.map(function (c) { return '<col' + (c.key === wideKey ? ' class="sp-col-wide"' : '') + '>'; }).join('') + '</colgroup>' +
    '<thead><tr>' + th + '</tr></thead><tbody>' + total + body + '</tbody></table></div>' + notes;
}

var WHOLE_T = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
var MONEY_T = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
function tFmt(t, v) { return t.f === 'money' ? MONEY_T.format(v) : WHOLE_T.format(v); }
function thresholdHTML(k) {
  var t = HODGE_THRESHOLDS[k], id = 'thr-' + k;
  return '<div class="rtoggle hp-thr" title="' + esc(t.hint) + ' (at most this value)">' +
    '<span class="rtoggle__label" id="' + id + '">' + esc(t.label) + '</span>' +
    '<div class="seg" role="group" aria-labelledby="' + id + '">' + t.options.map(function (v) {
      var act = v === t.value;
      return '<button type="button" data-thr="' + k + '" data-v="' + v + '" aria-pressed="' + act + '"' + (act ? ' class="is-active"' : '') + '>' + esc(tFmt(t, v)) + '</button>';
    }).join('') + '</div>' +
  '</div>';
}
var HODGE_KPI = { label: 'Hodge Podge Total', note: 'At landed cost, at the thresholds set on the right' };
var kpi = { vals: null, state: 'loading', token: 0, shown: null };
var KPI_MARK = '<svg class="hp-kpi__mark" viewBox="0 0 64 64" aria-hidden="true">' +
  '<rect x="8" y="34" width="20" height="20" rx="2"/><rect x="31" y="40" width="14" height="14" rx="2"/>' +
  '<rect x="20" y="16" width="16" height="16" rx="2"/><rect x="47" y="46" width="9" height="8" rx="1.5"/><rect x="4" y="56" width="56" height="4" rx="2"/></svg>';
function kpiStat(label, value) {
  return '<div class="hp-kpi__stat"><span class="hp-kpi__statlabel">' + esc(label) + '</span><span class="hp-kpi__statvalue">' + esc(value) + '</span></div>';
}
function kpiHTML() {
  var s = kpi.state, v = kpi.vals || {}, main;
  if (s === 'ok') {
    var avg = v.count ? (v.dollars || 0) / v.count : null;
    main = '<p class="hp-kpi__value" id="hpKpiValue">' + esc(v.dollars === null ? '—' : MONEY_T.format(v.dollars)) + '</p>' +
      '<div class="hp-kpi__stats">' +
        kpiStat('Items', v.count === null ? '—' : WHOLE_T.format(v.count)) +
        kpiStat('Units on hand', v.units === null ? '—' : WHOLE_T.format(v.units)) +
        kpiStat('Avg $ per item', avg === null ? '—' : MONEY_T.format(avg)) +
      '</div>';
  } else {
    main = '<p class="hp-kpi__msg">' + esc(
      s === 'loading' ? 'Loading…' :
      s === 'nodomo' ? 'Open this app in Domo to load data.' :
      s === 'missing' ? 'Not in the dataset: ' + hodgeMissing(HODGE.dataset).join(', ') + '.' :
      'Could not load this card. Try again in a moment.') + '</p>';
  }
  return KPI_MARK +
    '<div class="hp-kpi__head"><h2 class="hp-kpi__title">' + esc(HODGE_KPI.label) + '</h2>' +
      '<p class="hp-kpi__note">' + esc(HODGE_KPI.note) + '</p></div>' +
    '<div class="hp-kpi__main">' + main + '</div>' +
    '<ul class="hp-kpi__at" aria-label="Thresholds in force">' + THRESHOLD_KEYS.map(function (k) {
      var t = HODGE_THRESHOLDS[k];
      return '<li>' + esc(t.label) + ' <b>≤ ' + esc(tFmt(t, t.value)) + '</b></li>';
    }).join('') + '</ul>';
}
function countUp(to) {
  var el = $('hpKpiValue'), from = typeof kpi.shown === 'number' ? kpi.shown : 0;
  kpi.shown = to;
  if (!el || to === null) return;
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || from === to) { el.textContent = MONEY_T.format(to); return; }
  var t0 = null, ms = 700, my = kpi.token;
  function step(t) {
    if (my !== kpi.token || !document.contains(el)) return;
    if (t0 === null) t0 = t;
    var p = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - p, 3);
    el.textContent = MONEY_T.format(from + (to - from) * e);
    if (p < 1) requestAnimationFrame(step);
  }
  el.textContent = MONEY_T.format(from);
  requestAnimationFrame(step);
}
function drawKpi() {
  $('hpKpi').innerHTML = kpiHTML();
  if (kpi.state === 'ok' && kpi.vals) countUp(kpi.vals.dollars);
}
function loadKpi() {
  var my = ++kpi.token, ds = HODGE.dataset;
  if (!(window.domo && typeof window.domo.post === 'function')) { kpi.state = 'nodomo'; drawKpi(); return; }
  kpi.state = 'loading';
  drawKpi();
  readColumns(ds).then(function () {
    var w = hodgeIf(ds);
    if (!w) return 'missing';
    var m = hodgeNums(true);
    return dsql('SELECT ' + m.map(function (c) { return c.sql(w, ds); }).join(', ') + ' FROM ' + ds, ds).then(function (res) {
      var r = res.rows[0] || [], o = {};
      m.forEach(function (c, n) { o[c.key] = num(r[n]); });
      return o;
    });
  }).then(function (v) {
    if (my !== kpi.token) return;
    if (v === 'missing') kpi.state = 'missing'; else { kpi.state = 'ok'; kpi.vals = v; }
    drawKpi();
  }, function (err) {
    if (my !== kpi.token) return;
    console.error(HODGE_KPI.label + ' failed:', err);
    kpi.state = 'error';
    drawKpi();
  });
}
function reloadAll() { Object.keys(drills).forEach(loadDrill); loadKpi(); }

function row1HTML() {
  return '<div class="fsplit__grid" style="--split: minmax(0, 3fr) minmax(0, 1fr)">' +
    '<section class="kpicard hp-kpi" id="hpKpi" aria-label="' + esc(HODGE_KPI.label) + '"></section>' +
    '<section class="kpicard" aria-labelledby="hp-thr-title">' +
      '<div class="fcard__head"><h2 class="kpicard__title" id="hp-thr-title">Hodge Podge Thresholds</h2>' +
        '<button type="button" class="hp-reset" data-thr-reset hidden>Back to defaults</button></div>' +
      '<p class="kpicard__period">An item is hodge podge when it is Close Out or Discontinued, has units on hand, and is at or under all three. The table below follows these.</p>' +
      '<div class="hp-thrs">' + THRESHOLD_KEYS.map(thresholdHTML).join('') + '</div>' +
    '</section>' +
  '</div>';
}
function thresholdsMoved() { return THRESHOLD_KEYS.some(function (k) { return HODGE_THRESHOLDS[k].value !== HODGE_THRESHOLDS[k].start; }); }
function setThreshold(k, v, reload) {
  HODGE_THRESHOLDS[k].value = v;
  document.querySelectorAll('[data-thr="' + k + '"]').forEach(function (b) {
    var act = Number(b.getAttribute('data-v')) === v;
    b.classList.toggle('is-active', act);
    b.setAttribute('aria-pressed', act);
  });
  document.querySelector('[data-thr-reset]').hidden = !thresholdsMoved();
  if (reload !== false) { reloadAll(); tools.sync(); }
}

$('rows').innerHTML = HODGE.rows.map(function (r, n) {
  return '<section class="fullrow' + (r.id === 'row1' ? ' fsplit' : '') + '" id="row-' + r.id + '" aria-label="' + esc(rowName(r, n)) + '">' +
    (r.id === 'row1' ? row1HTML() :
    '<div class="kpicard tablecard" id="table-' + r.id + '"' + (HODGE_DRILLS[r.id] ? ' data-table="' + r.id + '"' : '') + '>' +
      (HODGE_DRILLS[r.id] ? '' : '<p class="kpicard__msg sh-pending">To come: this row\'s name and content are still to be given.</p>') +
    '</div>') + '</section>';
}).join('');
$('rows').addEventListener('click', function (e) {
  var b = e.target.closest('[data-thr]');
  if (b) {
    var k = b.getAttribute('data-thr'), v = Number(b.getAttribute('data-v'));
    if (HODGE_THRESHOLDS[k].value !== v) setThreshold(k, v);
    return;
  }
  if (!e.target.closest('[data-thr-reset]')) return;
  THRESHOLD_KEYS.forEach(function (k) { setThreshold(k, HODGE_THRESHOLDS[k].start, false); });
  reloadAll();
  tools.sync();
});
Object.keys(HODGE_DRILLS).forEach(function (id) {
  drills[id] = { cfg: HODGE_DRILLS[id], path: [], rows: null, sort: {}, token: 0 };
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
    return c.f === 'money' ? { label: c.label, type: 'money', decimals: 2 } : c.f === 'count' ? { label: c.label, type: 'int' } : { label: c.label };
  });
  function line(r) { return cols.map(function (c) { var v = r[c.key]; return isText(c) ? (c.link ? nameOf(v) : blank(v) ? '' : String(v)) : (v === null || v === undefined || !isFinite(v) ? null : v); }); }
  var total = line(tot);
  total[0] = 'Total';
  return Promise.resolve({ columns: columns, rows: [total].concat(sortedRows(d).rows.map(line)) });
}

function drillsMoved() { return Object.keys(drills).some(function (id) { return drills[id].path.length || Object.keys(drills[id].sort).length; }); }
var tools = SurplusTools.init({
  title: 'Hodge Podge Recap',
  fileBase: 'Hodge-Podge-Recap',
  resetHint: 'Back to the default view (starting thresholds, every table at its top level)',
  canReset: function () { return drillsMoved() || thresholdsMoved(); },
  onReset: function () {
    THRESHOLD_KEYS.forEach(function (k) { setThreshold(k, HODGE_THRESHOLDS[k].start, false); });
    Object.keys(drills).forEach(function (id) { drills[id].path = []; drills[id].sort = {}; loadDrill(id); });
    loadKpi();
    tools.sync();
  },
  filters: function () {
    return THRESHOLD_KEYS.map(function (k) { var t = HODGE_THRESHOLDS[k]; return { label: t.label + ' (at most)', value: tFmt(t, t.value) }; });
  },
  parts: function () {
    return HODGE.rows.map(function (r, n) {
      var d = drills[r.id];
      if (!d) return { key: r.id, name: rowName(r, n), ready: false };
      return { key: r.id, name: rowName(r, n), sheet: rowName(r, n),
        why: 'As on screen: the ' + drillLevel(d).name + ' level' + (d.path.length ? ' under ' + d.path.map(nameOf).join(' › ') : '') + ', its sort and the Total row',
        ready: Array.isArray(d.rows) };
    });
  },
  partData: drillExport
});

reloadAll();

document.addEventListener('keydown', function (e) { if (e.key === 'Escape') window.location.href = SURPLUS_URL; });
document.getElementById('home').addEventListener('click', function () { window.location.href = LANDING_URL; });
