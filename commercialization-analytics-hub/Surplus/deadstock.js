var SURPLUS_URL = 'index.html';
var LANDING_URL = '../index.html';

var TABLE_TITLE = 'Upcoming Dead Stock Report Drill Table';

var TOTAL_UPCOMING = ['Upcoming Active Dead Stock Dollars ', 'Upcoming Transition Dead Stock Dollars', 'Upcoming Discontinue Dead Stock Dollars'];

function upcomingCols() {
  return [
    { key: 'count', label: 'Upcoming Count of ABC Item ID', sum: 'Upcoming Count of ABC Item ID', f: 'count' },
    { key: 'active', label: 'Upcoming Active Dead Stock Dollars', sum: 'Upcoming Active Dead Stock Dollars', f: 'money' },
    { key: 'disc', label: 'Upcoming Discontinue Dead Stock Dollars', sum: 'Upcoming Discontinue Dead Stock Dollars', f: 'money' },
    { key: 'trans', label: 'Upcoming Transition Dead Stock Dollars', sum: 'Upcoming Transition Dead Stock Dollars', f: 'money' },
    { key: 'total', label: 'Total Upcoming Dead Stock Dollars', addUp: TOTAL_UPCOMING, f: 'money' }
  ];
}

var DEADSTOCK_DRILL = {
  dataset: 'surplusinvent',
  where: [
    "`Business Unit` IS NOT NULL AND TRIM(`Business Unit`) <> '' AND `Business Unit` NOT IN ('Farm & Agriculture', 'Pet Supplies')"
  ],
  levels: [
    {
      name: 'Business Unit', sort: { key: 'bu', dir: 1 },
      columns: [{ key: 'bu', label: 'Business Unit', field: 'Business Unit', link: true }].concat(upcomingCols())
    },
    {
      name: 'Program Name', sort: { key: 'total', dir: -1 }, hideZero: true,
      columns: [{ key: 'program', label: 'Program Name', field: 'Program Name', link: true }].concat(upcomingCols())
    },
    {
      name: 'Item', sort: { key: 'surplus', dir: -1 },
      columns: [
        { key: 'bu', label: 'Business Unit', field: 'Business Unit' },
        { key: 'program', label: 'Program Name', field: 'Program Name' },
        { key: 'repl', label: 'Replenishment Status', field: 'Replenishment Status' },
        { key: 'curbucket', label: 'Current Bucket Name', field: 'Bucket Name' },
        { key: 'potbucket', label: 'Potential Bucket', field: 'Potential Bucket' },
        { key: 'item', label: 'ABC Item ID', field: 'ABC Item ID', link: true },
        { key: 'desc', label: 'Item Description', field: 'Item Description' },
        { key: 'cost', label: 'WH Landed Cost', max: 'WH Landed Cost', f: 'price', noTotal: true },
        { key: 'price', label: 'WH Member Price', max: 'WH Member Price', f: 'price', noTotal: true },
        { key: 'surplus', label: 'Surplus $', sum: 'Total Bucket Dollars', f: 'money' },
        { key: 'units', label: 'Surplus Units', sum: 'Total Bucket Units', f: 'count' }
      ]
    },
    {
      name: 'Item Details', sort: { key: 'estdol', dir: -1 },
      columns: [
        { key: 'curbucket', label: 'Current Bucket Name', field: 'Bucket Name' },
        { key: 'potbucket', label: 'Potential Bucket', field: 'Potential Bucket' },
        { key: 'reason', label: 'Upcoming Reason', field: 'Upcoming Reason' },
        { key: 'repl', label: 'Replenishment Status', field: 'Replenishment Status' },
        { key: 'repldesc', label: 'Replacement Item Description', field: 'Replacement Item Description' },
        { key: 'item', label: 'ABC Item ID', field: 'ABC Item ID' },
        { key: 'desc', label: 'Item Description', field: 'Item Description' },
        { key: 'cost', label: 'WH Landed Cost', field: 'WH Landed Cost', f: 'price' },
        { key: 'price', label: 'WH Member Price', field: 'WH Member Price', f: 'price' },
        { key: 'avg10', label: 'Last 10 Months Average Monthly Sales', field: 'Last 10 Months Average Monthly Sales', f: 'count' },
        { key: 'avg12', label: 'Last 12 Months Average Monthly Sales', field: 'Last 12 Months Average Monthly Sales', f: 'count' },
        { key: 'max2', label: 'Max of 2', field: 'Max of 2', f: 'count' },
        { key: 'avunits', label: 'Available On Hand Units All Time', field: 'Available On Hand Units All Time', f: 'count', total: true },
        { key: 'estunits', label: 'Upcoming Estimated Surplus Units', sum: 'Total Upcoming Bucket Units', f: 'count' },
        { key: 'estdol', label: 'Upcoming Estimated Surplus $', sum: 'Total Upcoming Bucket Dollars', f: 'money' },
        { key: 'statusdate', label: 'Status Change Date', field: 'Status Change Date', f: 'date' },
        { key: 'firstrcv', label: '1st Receive Date', field: ['Old Item Recieved Date', 'Old Item Received Date'], f: 'date' },
        { key: 'repldesc2', label: 'Replacement Item Description', field: 'Replacement Item Description' }
      ]
    }
  ]
};

var MONEY = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
var PRICE = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
var WHOLE = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); }
function q(name) { return '`' + String(name).replace(/`/g, '') + '`'; }
function sqlStr(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }
function blank(v) { return v === null || v === undefined || String(v).trim() === ''; }
function nameOf(v) { return blank(v) ? '(blank)' : String(v); }
function num(v) { if (v === null || v === undefined || v === '') return null; var n = Number(v); return isNaN(n) ? null : n; }
function allZero(o, cols) { return cols.every(function (c) { return !o[c.key] || Math.round(o[c.key] * 100) === 0; }); }
function isValue(col, v) { return blank(v) ? '(' + q(col) + ' IS NULL OR TRIM(' + q(col) + ") = '')" : q(col) + ' = ' + sqlStr(v); }
function isText(c) { return !!c.field; }
function isNum(c) { return !c.field || (c.f && c.f !== 'date'); }
function firstName(f) { return Array.isArray(f) ? f[0] : f; }
function dateText(v) {
  if (blank(v)) return '';
  var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
  return m ? m[2] + '/' + m[3] + '/' + m[1] : String(v);
}

var state = {
  have: null,
  path: [],
  rows: null,
  sort: {},
  token: 0
};
function lvIndex() { return state.path.length; }
function lv() { return DEADSTOCK_DRILL.levels[lvIndex()]; }
function linkCol(L) { return L.columns.filter(function (c) { return c.link; })[0]; }
function col(name) {
  if (!state.have) return null;
  var names = Array.isArray(name) ? name : [name];
  for (var k = 0; k < names.length; k++) if (state.have[norm(names[k])]) return state.have[norm(names[k])];
  return null;
}

function dsql(sql) {
  return window.domo.post('/sql/v1/' + DEADSTOCK_DRILL.dataset, sql, { contentType: 'text/plain' }).then(function (res) {
    return { columns: (res && res.columns) || [], rows: (res && res.rows) || [] };
  });
}
function readColumns() {
  if (state.have) return Promise.resolve();
  return dsql('SELECT * FROM ' + DEADSTOCK_DRILL.dataset + ' LIMIT 1').then(function (res) {
    var have = {};
    res.columns.forEach(function (c) { have[norm(c)] = c; });
    state.have = have;
  });
}
function aggSQL(c) {
  if (c.addUp) {
    var fs = c.addUp.map(col);
    return fs.every(Boolean) ? '(' + fs.map(function (f) { return 'SUM(IFNULL(' + q(f) + ', 0))'; }).join(' + ') + ')' : 'NULL';
  }
  var f = col(c.max || c.sum);
  return f ? (c.max ? 'MAX(' : 'SUM(') + q(f) + ')' : 'NULL';
}

function queryLevel(i, path) {
  var L = DEADSTOCK_DRILL.levels[i];
  return readColumns().then(function () {
    var lc = linkCol(L);
    if (lc && !col(lc.field)) throw new Error(lc.field + ' is not in the dataset');
    var where = DEADSTOCK_DRILL.where.map(function (s) { return '(' + s + ')'; });
    path.forEach(function (v, k) {
      var pc = col(linkCol(DEADSTOCK_DRILL.levels[k]).field);
      if (!pc) throw new Error(linkCol(DEADSTOCK_DRILL.levels[k]).field + ' is not in the dataset');
      where.push(isValue(pc, v));
    });
    var texts = L.columns.filter(function (c) { return isText(c) && col(c.field); });
    var nums = L.columns.filter(function (c) { return !isText(c); });
    var sel = texts.map(function (c) { return q(col(c.field)); }).concat(nums.map(aggSQL));
    return dsql('SELECT ' + sel.join(', ') + ' FROM ' + DEADSTOCK_DRILL.dataset +
      (where.length ? ' WHERE ' + where.join(' AND ') : '') +
      (texts.length ? ' GROUP BY ' + texts.map(function (c) { return q(col(c.field)); }).join(', ') : '')).then(function (res) {
      var rows = res.rows.map(function (r) {
        var o = {}, n = 0;
        texts.forEach(function (c) { var v = r[n++]; o[c.key] = isNum(c) ? num(v) : v; });
        nums.forEach(function (c) { o[c.key] = num(r[n++]); });
        return o;
      });
      return L.hideZero ? rows.filter(function (o) { return !allZero(o, nums); }) : rows;
    });
  });
}

function load() {
  var my = ++state.token;
  if (tools) tools.sync();
  if (!(window.domo && typeof window.domo.post === 'function')) { state.rows = 'nodomo'; draw(); return; }
  state.rows = 'loading';
  draw();
  queryLevel(lvIndex(), state.path).then(function (rows) {
    if (my !== state.token) return;
    state.rows = rows;
    draw();
    if (tools) tools.sync();
  }, function (err) {
    if (my !== state.token) return;
    console.error('Upcoming Dead Stock table failed:', err);
    state.rows = 'error';
    draw();
    tools.sync();
  });
}

function cell(v, f) {
  if (v === null || v === undefined) return '—';
  return f === 'money' ? MONEY.format(v) : f === 'price' ? PRICE.format(v) : WHOLE.format(v);
}
function sorted(i, rows) {
  if (i === undefined) { i = lvIndex(); rows = state.rows; }
  var L = DEADSTOCK_DRILL.levels[i], cols = L.columns, s = state.sort[i] || L.sort;
  var c = cols.filter(function (x) { return x.key === s.key; })[0] || cols[0];
  return { s: s, rows: rows.slice().sort(function (a, b) {
    var x = a[c.key], y = b[c.key];
    if (!isNum(c)) return s.dir * String(blank(x) ? '' : x).localeCompare(String(blank(y) ? '' : y), undefined, { numeric: true });
    if ((x === null || x === undefined) && (y === null || y === undefined)) return 0;
    if (x === null || x === undefined) return 1;
    if (y === null || y === undefined) return -1;
    return s.dir * (x - y);
  }) };
}
function trailHTML() {
  var i = lvIndex(), parts = ['<button type="button" class="sp-drill__crumb" data-to="0"' + (i === 0 ? ' aria-current="true" disabled' : '') + '>All business units</button>'];
  state.path.forEach(function (v, k) {
    var here = k === i - 1;
    parts.push('<button type="button" class="sp-drill__crumb" data-to="' + (k + 1) + '"' + (here ? ' aria-current="true" disabled' : '') + '>' + esc(nameOf(v)) + '</button>');
  });
  return '<nav class="sp-drill__trail" aria-label="Drill level">' + parts.join('<span class="sp-drill__sep" aria-hidden="true">›</span>') + '</nav>';
}
function hintText() {
  var i = lvIndex(), p = state.path.map(nameOf);
  if (i === 0) return 'By business unit. Select a business unit to see its programs.';
  if (i === 1) return 'Programs in ' + p[0] + '. Select a program to see its items.';
  if (i === 2) return 'Items in ' + p[1] + ' (' + p[0] + '). Select an ABC Item ID to see its details.';
  return 'Details of item ' + p[2] + ' (' + p[1] + ', ' + p[0] + ').';
}
function stepsHTML() {
  var at = lvIndex(), all = DEADSTOCK_DRILL.levels;
  return '<div class="sp-steps"><span class="sp-steps__count">Level ' + (at + 1) + ' of ' + all.length + '</span>' +
    '<ol aria-label="Drill levels">' + all.map(function (x, k) {
      var inner = '<span class="sp-step__n" aria-hidden="true">' + (k + 1) + '</span>' + esc(x.name);
      if (k < at) return '<li class="is-done"><button type="button" class="sp-step" data-to="' + k + '" title="Back to ' + esc(x.name) + '">' + inner + '</button></li>';
      return '<li><span class="sp-step' + (k === at ? ' is-current" aria-current="step' : '') + '">' + inner + '</span></li>';
    }).join('') + '</ol></div>';
}
function draw() {
  var el = document.getElementById('deadstockTable'), L = lv(), i = lvIndex();
  var next = DEADSTOCK_DRILL.levels[i + 1];
  var head = '<div class="tablecard__head"><h2 class="kpicard__title">' + esc(TABLE_TITLE) + '</h2>' + trailHTML() + '</div>' +
    '<p class="kpicard__period">' + esc(hintText()) + '</p>' + stepsHTML();
  var d = state.rows;
  if (d === 'loading' || d === null) { el.innerHTML = head + '<p class="kpicard__msg">Loading…</p>'; return; }
  if (d === 'nodomo') { el.innerHTML = head + '<p class="kpicard__msg">Open this app in Domo to load data.</p>'; return; }
  if (d === 'error') { el.innerHTML = head + '<p class="kpicard__msg">Could not load this table. Try again in a moment.</p>'; return; }
  var zeroNote = L.hideZero ? '<p class="sp-drill__note">Programs with 0 in every column are not shown.</p>' : '';
  if (!d.length) {
    el.innerHTML = head + '<p class="kpicard__msg">' + (L.hideZero ? 'No programs here have upcoming deadstock right now: every one is 0 across.' : 'No rows at this level.') + '</p>' + zeroNote;
    return;
  }
  var cols = L.columns, sr = sorted();
  var th = cols.map(function (c) {
    var on = sr.s.key === c.key, arrow = on ? (sr.s.dir < 0 ? ' ↓' : ' ↑') : '';
    return '<th scope="col"' + (isNum(c) ? ' class="num"' : '') + ' aria-sort="' + (on ? (sr.s.dir < 0 ? 'descending' : 'ascending') : 'none') + '">' +
      '<button type="button" class="sp-sort" data-sort="' + c.key + '">' + esc(c.label) + arrow + '</button></th>';
  }).join('');
  var body = sr.rows.map(function (r) {
    return '<tr>' + cols.map(function (c, n) {
      var v = r[c.key];
      if (c.link && next) return '<th scope="row"><button type="button" class="sp-drill__link" data-drill="' + esc(JSON.stringify(blank(v) ? null : v)) + '">' + esc(nameOf(v)) + '</button></th>';
      if (!isNum(c)) {
        var t = c.f === 'date' ? dateText(v) : blank(v) ? '' : v;
        return (n === 0 ? '<th scope="row">' : '<td>') + esc(t) + (n === 0 ? '</th>' : '</td>');
      }
      return '<td class="num">' + cell(v, c.f) + '</td>';
    }).join('') + '</tr>';
  }).join('');
  var total = '<tr class="gtotal">' + cols.map(function (c, n) {
    if (n === 0) return '<th scope="row">Total</th>';
    if ((isText(c) && !c.total) || c.noTotal) return '<td></td>';
    var has = d.some(function (r) { return r[c.key] !== null; });
    return '<td class="num">' + cell(has ? d.reduce(function (s, r) { return s + (r[c.key] || 0); }, 0) : null, c.f) + '</td>';
  }).join('') + '</tr>';
  var fields = [];
  cols.forEach(function (c) { fields = fields.concat(c.field ? [c.field] : c.addUp || [c.max || c.sum]); });
  var missing = fields.filter(function (n) { return state.have && !col(n); })
    .map(function (n) { return firstName(n).trim(); }).filter(function (n, k, a) { return a.indexOf(n) === k; });
  var wideKey = cols.some(function (c) { return c.key === 'desc'; }) ? 'desc' : cols[0].key;
  el.innerHTML = head + '<div class="dtable-wrap"><table class="dtable sp-drill"><colgroup>' +
      cols.map(function (c) { return '<col' + (c.key === wideKey ? ' class="sp-col-wide"' : '') + '>'; }).join('') + '</colgroup>' +
    '<thead><tr>' + th + '</tr></thead><tbody>' + total + body + '</tbody></table></div>' +
    (missing.length ? '<p class="sp-drill__note">Not in the dataset, shown as —: ' + esc(missing.join(', ')) + '.</p>' : '') +
    (L.pending ? '<p class="sp-drill__note">This level\'s columns are still to be set up; it shows the Upcoming columns until then.</p>' : '') +
    zeroNote;
}

document.getElementById('deadstockTable').addEventListener('click', function (e) {
  var link = e.target.closest('[data-drill]');
  if (link) {
    state.path.push(JSON.parse(link.getAttribute('data-drill')));
    load();
    var t = document.getElementById('deadstockTable');
    if (t.getBoundingClientRect().top < 0) t.scrollIntoView({ block: 'start' });
    var first = t.querySelector('.sp-drill__crumb:not([disabled])');
    if (first) first.focus({ preventScroll: true });
    return;
  }
  var crumb = e.target.closest('[data-to]');
  if (crumb && !crumb.disabled) {
    state.path = state.path.slice(0, Number(crumb.getAttribute('data-to')));
    load();
    return;
  }
  var srt = e.target.closest('[data-sort]');
  if (srt && Array.isArray(state.rows)) {
    var i = lvIndex(), key = srt.getAttribute('data-sort'), cur = state.sort[i] || lv().sort;
    var c = lv().columns.filter(function (x) { return x.key === key; })[0];
    state.sort[i] = { key: key, dir: cur.key === key ? -cur.dir : (isNum(c) ? -1 : 1) };
    draw();
    tools.sync();
    var again = document.querySelector('#deadstockTable [data-sort="' + key + '"]');
    if (again) again.focus({ preventScroll: true });
  }
});

function xpColumns(cols) {
  return cols.map(function (c) {
    var t = c.f === 'money' ? { type: 'money', decimals: 0 } : c.f === 'price' ? { type: 'money', decimals: 2 } :
      c.f === 'count' ? { type: 'num', decimals: 2 } : c.f === 'date' ? { type: 'date' } : {};
    t.label = c.label;
    return t;
  });
}
function xpRow(cols, r) {
  return cols.map(function (c) {
    var v = r[c.key];
    if (c.link) return nameOf(v);
    if (c.f === 'date') return blank(v) ? null : String(v).slice(0, 10);
    return isNum(c) ? (v === null || v === undefined ? null : v) : (blank(v) ? '' : String(v));
  });
}
function xpTable(i, rows) {
  var cols = DEADSTOCK_DRILL.levels[i].columns;
  var total = cols.map(function (c, n) {
    if (n === 0) return 'Total';
    if ((isText(c) && !c.total) || c.noTotal) return null;
    var has = rows.some(function (r) { return r[c.key] !== null && r[c.key] !== undefined; });
    return has ? rows.reduce(function (s, r) { return s + (r[c.key] || 0); }, 0) : null;
  });
  return { columns: xpColumns(cols), rows: [total].concat(sorted(i, rows).rows.map(function (r) { return xpRow(cols, r); })) };
}
var DETAIL_LEVEL = DEADSTOCK_DRILL.levels.length - 1;
var tools = SurplusTools.init({
  title: 'Potential Upcoming Dead Stock',
  fileBase: 'Potential-Upcoming-Dead Stock',
  resetHint: 'Back to the default view (all business units, default sorts)',
  canReset: function () { return state.path.length > 0 || Object.keys(state.sort).length > 0; },
  onReset: function () { state.path = []; state.sort = {}; load(); },
  filters: function () {
    return DEADSTOCK_DRILL.levels.slice(0, DETAIL_LEVEL).map(function (L, k) {
      return { label: linkCol(L).label, value: k < state.path.length ? nameOf(state.path[k]) : 'All' };
    });
  },
  notes: function () { return ['Business Unit not blank, Farm & Agriculture or Pet Supplies.']; },
  parts: function () {
    var L = lv(), ok = Array.isArray(state.rows);
    var list = [{ key: 'shown', name: TABLE_TITLE + ' (' + L.name + ' level)', sheet: L.name + ' level',
      why: 'The table as on screen: this level, its sort and the Total row', ready: ok }];
    if (lvIndex() < DETAIL_LEVEL) list.push({ key: 'details', name: 'Item Details, every item' + (state.path.length ? ' under ' + state.path.map(nameOf).join(' › ') : ''),
      sheet: 'Item Details', why: 'Every item\'s detail rows under the current drill, largest Upcoming Estimated Surplus $ first', ready: ok });
    return list;
  },
  partData: function (key) {
    if (key === 'shown') return Promise.resolve(xpTable(lvIndex(), state.rows));
    return queryLevel(DETAIL_LEVEL, state.path).then(function (rows) { return xpTable(DETAIL_LEVEL, rows); });
  }
});

load();

document.getElementById('home').addEventListener('click', function () { window.location.href = LANDING_URL; });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') window.location.href = SURPLUS_URL; });
