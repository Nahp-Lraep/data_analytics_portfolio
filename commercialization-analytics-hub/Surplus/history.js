var SURPLUS_URL = 'index.html';
var LANDING_URL = '../index.html';

var HISTORY = {
  dataset: 'DailySalesRecap',
  filters: [
    { key: 'bu', label: 'Business Unit', field: 'Business Unit' },
    { key: 'program', label: 'Program Name', field: 'Program Name' },
    { key: 'brand', label: 'Brand Name', field: 'Brand Name' }
  ],
  rows: [
    { id: 'ytd', title: 'Year to Date' },
    { id: 'ytd-month', title: 'Year to Date by Month' },
    { id: 'historical', title: 'Historical' }
  ]
};

var MAX_OPTIONS = 300;

function $(id) { return document.getElementById(id); }
function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); }
function q(name) { return '`' + String(name).replace(/`/g, '') + '`'; }
function sqlStr(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }
function blank(v) { return v === null || v === undefined || String(v).trim() === ''; }
var BLANK = '(blank)';

var state = {
  have: {},
  picks: {},
  options: {},
  token: 0
};
HISTORY.filters.forEach(function (f) { state.picks[f.key] = []; });

function col(name, ds) {
  var have = state.have[ds || HISTORY.dataset];
  if (!have) return null;
  var names = Array.isArray(name) ? name : [name];
  for (var k = 0; k < names.length; k++) if (have[norm(names[k])]) return have[norm(names[k])];
  return null;
}
function dsql(sql, ds) {
  ds = ds || HISTORY.dataset;
  return window.domo.post('/sql/v1/' + ds, sql, { contentType: 'text/plain' }).then(function (res) {
    return { columns: (res && res.columns) || [], rows: (res && res.rows) || [] };
  });
}
var columnsLoading = {};
function readColumns(ds) {
  ds = ds || HISTORY.dataset;
  if (state.have[ds]) return Promise.resolve();
  if (!columnsLoading[ds]) {
    columnsLoading[ds] = dsql('SELECT * FROM ' + ds + ' LIMIT 1', ds).then(function (res) {
      var have = {};
      res.columns.forEach(function (c) { have[norm(c)] = c; });
      state.have[ds] = have;
    }, function (err) { delete columnsLoading[ds]; throw err; });
  }
  return columnsLoading[ds];
}

function condFor(f, ds) {
  var c = col(f.field, ds), v = state.picks[f.key];
  if (!c || !v.length) return null;
  var vals = v.filter(function (x) { return x !== BLANK; });
  var parts = [];
  if (vals.length) parts.push(q(c) + ' IN (' + vals.map(sqlStr).join(', ') + ')');
  if (v.indexOf(BLANK) !== -1) parts.push('(' + q(c) + ' IS NULL OR TRIM(' + q(c) + ") = '')");
  return '(' + parts.join(' OR ') + ')';
}
function whereSQL(skipKey, ds) {
  return HISTORY.filters.filter(function (f) { return f.key !== skipKey; }).map(function (f) { return condFor(f, ds); }).filter(Boolean);
}
function unappliedFilters(ds) {
  return HISTORY.filters.filter(function (f) { return state.picks[f.key].length && !col(f.field, ds); }).map(function (f) { return f.label; });
}

function filtersHTML() {
  return HISTORY.filters.map(function (f) {
    var id = 'f-' + f.key;
    return '<div class="filter">' +
      '<span class="filter__label" id="' + id + '-label">' + esc(f.label) + '</span>' +
      '<div class="msel" data-f="' + f.key + '">' +
        '<button type="button" class="msel__btn" aria-haspopup="true" aria-expanded="false" aria-labelledby="' + id + '-label ' + id + '-val" disabled>' +
          '<span class="msel__val" id="' + id + '-val">Loading…</span>' +
          '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>' +
        '<div class="msel__panel" hidden>' +
          '<input type="search" class="msel__search" placeholder="Search" aria-label="Search ' + esc(f.label) + '" autocomplete="off" />' +
          '<div class="msel__acts"><button type="button" data-act="all">Select all shown</button>' +
            '<button type="button" data-act="clear">Clear all</button>' +
            '<button type="button" data-act="apply" class="msel__apply">Apply</button></div>' +
          '<div class="msel__list" role="group" aria-label="' + esc(f.label) + ' values"></div>' +
          '<p class="msel__more" hidden></p>' +
        '</div></div></div>';
  }).join('');
}

var drafts = {};
function box(key) { return document.querySelector('.msel[data-f="' + key + '"]'); }
function filterOf(key) { return HISTORY.filters.filter(function (f) { return f.key === key; })[0]; }

function setButton(f) {
  var b = box(f.key), btn = b.querySelector('.msel__btn'), val = b.querySelector('.msel__val');
  var o = state.options[f.key], picks = state.picks[f.key];
  btn.disabled = !Array.isArray(o);
  btn.classList.toggle('is-set', picks.length > 0);
  val.textContent = o === 'loading' || o === undefined ? 'Loading…' : o === 'nodomo' ? 'Open in Domo' : o === 'error' ? 'Could not load' :
    o === 'missing' ? 'Not in the dataset' : !picks.length ? 'All' : picks.length === 1 ? picks[0] : picks.length + ' selected';
  btn.title = picks.length > 1 ? picks.join(', ') : '';
}
function drawList(f) {
  var b = box(f.key), term = b.querySelector('.msel__search').value.trim().toLowerCase();
  var list = b.querySelector('.msel__list'), more = b.querySelector('.msel__more');
  var d = drafts[f.key] || [], all = state.options[f.key] || [];
  d.forEach(function (v) { if (all.indexOf(v) === -1) all = all.concat([v]); });
  var hits = all.filter(function (v) { return !term || String(v).toLowerCase().indexOf(term) !== -1; });
  list.innerHTML = hits.length ? hits.slice(0, MAX_OPTIONS).map(function (v) {
    return '<label class="msel__opt"><input type="checkbox" value="' + esc(v) + '"' + (d.indexOf(v) !== -1 ? ' checked' : '') + ' /><span>' + esc(v) + '</span></label>';
  }).join('') : '<p class="msel__none">' + (term ? 'Nothing contains “' + esc(term) + '”' : 'No values') + '</p>';
  more.hidden = hits.length <= MAX_OPTIONS;
  more.textContent = 'Showing ' + MAX_OPTIONS + ' of ' + hits.length.toLocaleString() + '. Keep typing to narrow the list.';
}
function openPanel(key) {
  closeAll(false);
  var b = box(key), f = filterOf(key);
  drafts[key] = state.picks[key].slice();
  b.querySelector('.msel__search').value = '';
  drawList(f);
  b.querySelector('.msel__panel').hidden = false;
  b.querySelector('.msel__btn').setAttribute('aria-expanded', 'true');
  b.querySelector('.msel__search').focus();
}
function closePanel(key, refocus) {
  var b = box(key);
  if (!drafts[key]) return;
  var next = drafts[key];
  delete drafts[key];
  b.querySelector('.msel__panel').hidden = true;
  b.querySelector('.msel__btn').setAttribute('aria-expanded', 'false');
  if (refocus) b.querySelector('.msel__btn').focus();
  var before = state.picks[key];
  if (next.length !== before.length || next.some(function (v) { return before.indexOf(v) === -1; })) {
    state.picks[key] = next;
    changed();
  }
}
function closeAll(refocus) { Object.keys(drafts).forEach(function (k) { closePanel(k, refocus); }); }

$('filters').innerHTML = filtersHTML();
$('filters').addEventListener('click', function (e) {
  var b = e.target.closest('.msel');
  if (!b) return;
  var key = b.getAttribute('data-f');
  if (e.target.closest('.msel__btn')) { if (drafts[key]) closePanel(key, true); else openPanel(key); return; }
  var act = e.target.closest('[data-act]');
  if (!act) return;
  var a = act.getAttribute('data-act');
  if (a === 'apply') { closePanel(key, true); return; }
  if (a === 'clear') drafts[key] = [];
  if (a === 'all') {
    Array.prototype.forEach.call(b.querySelectorAll('.msel__list input'), function (i) {
      if (drafts[key].indexOf(i.value) === -1) drafts[key].push(i.value);
    });
  }
  drawList(filterOf(key));
});
$('filters').addEventListener('change', function (e) {
  var b = e.target.closest('.msel'), key = b && b.getAttribute('data-f');
  if (!key || !drafts[key] || e.target.type !== 'checkbox') return;
  var d = drafts[key], v = e.target.value, at = d.indexOf(v);
  if (e.target.checked && at === -1) d.push(v);
  if (!e.target.checked && at !== -1) d.splice(at, 1);
});
$('filters').addEventListener('input', function (e) {
  if (!e.target.classList.contains('msel__search')) return;
  drawList(filterOf(e.target.closest('.msel').getAttribute('data-f')));
});
document.addEventListener('mousedown', function (e) { if (!e.target.closest('.msel')) closeAll(false); });
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  if (Object.keys(drafts).length) { e.preventDefault(); closeAll(true); return; }
  window.location.href = SURPLUS_URL;
});
$('clearAll').addEventListener('click', function () {
  HISTORY.filters.forEach(function (f) { state.picks[f.key] = []; });
  changed();
});


function loadOptions() {
  var my = ++state.token;
  HISTORY.filters.forEach(function (f) { state.options[f.key] = 'loading'; setButton(f); });
  if (!(window.domo && typeof window.domo.post === 'function')) {
    HISTORY.filters.forEach(function (f) { state.options[f.key] = 'nodomo'; setButton(f); });
    return;
  }
  readColumns().then(function () {
    return Promise.all(HISTORY.filters.map(function (f) {
      var c = col(f.field);
      if (!c) return Promise.resolve('missing');
      var w = whereSQL(f.key);
      return dsql('SELECT DISTINCT ' + q(c) + ' FROM ' + HISTORY.dataset + (w.length ? ' WHERE ' + w.join(' AND ') : '')).then(function (res) {
        var vals = res.rows.map(function (r) { return blank(r[0]) ? BLANK : String(r[0]); })
          .filter(function (v, k, a) { return a.indexOf(v) === k; });
        return vals.sort(function (a, b) {
          if ((a === BLANK) !== (b === BLANK)) return a === BLANK ? 1 : -1;
          return a.localeCompare(b, undefined, { numeric: true });
        });
      });
    }));
  }).then(function (lists) {
    if (my !== state.token) return;
    HISTORY.filters.forEach(function (f, n) { state.options[f.key] = lists[n]; setButton(f); });
  }, function (err) {
    if (my !== state.token) return;
    console.error('Surplus Sales History filters failed:', err);
    HISTORY.filters.forEach(function (f) { state.options[f.key] = 'error'; setButton(f); });
  });
}


var YTD_IF = [['Line Type', 'Invoice'], ['TY YTD', 'Yes']];
var CLOSEOUT_IF = YTD_IF.concat([['Replenishment Status', ['Close Out', 'Discontinued']], ['Site ID', '10']]);
function ytdNums(more, coPctLabel) {
  var cols = [
    { key: 'sales', label: 'Sales $', sumIf: { field: 'Sales Dollars', when: YTD_IF, else0: true }, f: 'money' },
    { key: 'margin', label: 'Margin $', sumIf: { field: 'Margin Dollars', when: YTD_IF }, f: 'money' },
    { key: 'margpct', label: 'Margin %', ratio: ['margin', 'sales'], zero: true, f: 'pct' },
    { key: 'cosales', label: 'Close Out Sales $', sumIf: { field: 'Sales Dollars', when: CLOSEOUT_IF, else0: true }, f: 'money' },
    { key: 'comargin', label: 'Close Out Margin $', sumIf: { field: 'Margin Dollars', when: CLOSEOUT_IF, else0: true }, f: 'money' },
    { key: 'comargpct', label: coPctLabel || 'Close Out Margin %', ratio: ['comargin', 'cosales'], zero: true, f: 'pct' }
  ];
  return more ? cols.concat([
    { key: 'copct', label: 'Close out % of Sales', ratio: ['cosales', 'sales'], zero: true, f: 'pct' },
    { key: 'var', label: 'Var to Margin %', diff: ['comargpct', 'margpct'], f: 'pct', decimals: 0 }
  ]) : cols;
}
function isSum(c) { return !!(c.sum || c.sumIf); }
function whenFields(w) {
  if (typeof w !== 'string') return [w[0]];
  return (w.match(/\{[^}]+\}/g) || []).map(function (m) { return m.slice(1, -1); });
}
function sumIfMissing(c, ds) {
  var names = [c.sumIf.field];
  c.sumIf.when.forEach(function (w) { names = names.concat(whenFields(w)); });
  return names.filter(function (n, k) { return names.indexOf(n) === k && !col(n, ds); });
}
function sumSQL(c, ds) {
  if (c.sum) { var f = col(c.sum, ds); return f ? 'SUM(' + q(f) + ')' : 'NULL'; }
  if (sumIfMissing(c, ds).length) return 'NULL';
  var conds = c.sumIf.when.map(function (w) {
    if (typeof w === 'string') return w.replace(/\{([^}]+)\}/g, function (m, n) { return q(col(n, ds)); });
    var fc = q(col(w[0], ds));
    return Array.isArray(w[1]) ? fc + ' IN (' + w[1].map(sqlStr).join(', ') + ')' : fc + ' = ' + sqlStr(w[1]);
  });
  return 'SUM(CASE WHEN ' + conds.join(' AND ') + ' THEN ' + q(col(c.sumIf.field, ds)) + (c.sumIf.else0 ? ' ELSE 0' : '') + ' END)';
}
var ALL_IF = [['Line Type', 'Invoice']];
var ALL_CLOSEOUT_IF = ALL_IF.concat([['Replenishment Status', ['Close Out', 'Discontinued', 'Delete']], ['Site ID', '10']]);
var TO_DAY_IF = ['YEAR({Adjusted Business Date}) = {Year}', 'DAYOFYEAR({Adjusted Business Date}) <= DAYOFYEAR(CURDATE())'];
var HIST_CALC = [
  { key: 'daysales', label: 'Sales $ to this day', sumIf: { field: 'Sales Dollars', when: ALL_IF.concat(TO_DAY_IF), else0: true } },
  { key: 'daymargin', label: 'Margin $ to this day', sumIf: { field: 'Margin Dollars', when: ALL_IF.concat(TO_DAY_IF), else0: true } },
  { key: 'codaysales', label: 'Close Out Sales $ to this day', sumIf: { field: 'Sales Dollars', when: ALL_CLOSEOUT_IF.concat(TO_DAY_IF), else0: true } },
  { key: 'codaymargin', label: 'Close Out Margin $ to this day', sumIf: { field: 'Margin Dollars', when: ALL_CLOSEOUT_IF.concat(TO_DAY_IF), else0: true } }
];
function histNums(more) {
  var cols = [
    { key: 'sales', label: 'Total Sales $', sumIf: { field: 'Sales Dollars', when: ALL_IF, else0: true }, f: 'money' },
    { key: 'margpct', label: 'Sales Margin All Years', ratio: ['daymargin', 'daysales'], zero: true, f: 'pct', decimals: 2 },
    { key: 'cosales', label: 'Close Out $', sumIf: { field: 'Sales Dollars', when: ALL_CLOSEOUT_IF, else0: true }, f: 'money' },
    { key: 'comargpct', label: 'Close Out Margin % All Years', ratio: ['codaymargin', 'codaysales'], zero: true, f: 'pct', decimals: 2 }
  ];
  return more ? cols.concat([
    { key: 'copct', label: 'All Close out % of Sales', ratio: ['cosales', 'sales'], zero: true, f: 'pct', decimals: 2 },
    { key: 'var', label: 'All Var to Margin %', diff: ['comargpct', 'margpct'], f: 'pct', decimals: 2 }
  ]) : cols;
}
function allCols(L) { return (L.calc || []).concat(L.columns); }
var HISTORY_DRILLS = {
  ytd: {
    title: 'YTD Total ABC Sales vs Close Out Sales',
    dataset: 'obsoletecloseoutrecap',
    levels: [
      { name: 'Business Unit', sort: { key: 'bu', dir: 1 },
        columns: [{ key: 'bu', label: 'Business Unit', field: 'Business Unit', link: true }].concat(ytdNums(true)) },
      { name: 'Program Name', sort: { key: 'comargin', dir: 1 }, hideZero: true,
        columns: [{ key: 'program', label: 'Program Name', field: 'Program Name', link: true }].concat(ytdNums(false)) },
      { name: 'Item', sort: { key: 'comargin', dir: 1 },
        columns: [
          { key: 'item', label: 'ABC Item ID', field: 'ABC Item ID' },
          { key: 'desc', label: 'Item Description', field: 'Item Description' }
        ].concat(ytdNums(false)) }
    ]
  },
  'ytd-month': {
    title: 'YTD by Month Total ABC Sales vs Close Out Sales',
    dataset: 'obsoletecloseoutrecap',
    levels: [
      { name: 'Month', sort: { key: 'month', dir: 1 },
        columns: [{ key: 'month', label: 'Month Short Name', field: 'Month Short Name', link: true, order: 'month' }].concat(ytdNums(true)) },
      { name: 'Program Name', sort: { key: 'comargin', dir: 1 }, hideZero: true,
        columns: [{ key: 'program', label: 'Program Name', field: 'Program Name', link: true }].concat(ytdNums(false, 'Close Out %')) },
      { name: 'Item', sort: { key: 'comargin', dir: 1 },
        columns: [
          { key: 'item', label: 'ABC Item ID', field: 'ABC Item ID' },
          { key: 'desc', label: 'Item Description', field: 'Item Description' }
        ].concat(ytdNums(false, 'Close Out %')) }
    ]
  },
  historical: {
    title: 'Historical Total ABC Sales vs Close Out Sales',
    dataset: 'obsoletecloseoutrecap',
    exclude: [{ field: 'Year', values: ['2021'] }],
    levels: [
      { name: 'Year', sort: { key: 'year', dir: -1 }, calc: HIST_CALC,
        columns: [{ key: 'year', label: 'Year', field: 'Year', link: true }].concat(histNums(true)) },
      { name: 'Program Name', sort: { key: 'sales', dir: -1 }, calc: HIST_CALC, hideZero: true,
        columns: [{ key: 'program', label: 'Program Name', field: 'Program Name', link: true }].concat(histNums(false)) },
      { name: 'Item', sort: { key: 'sales', dir: -1 }, calc: HIST_CALC,
        columns: [
          { key: 'item', label: 'ABC Item ID', field: 'ABC Item ID' },
          { key: 'desc', label: 'Item Description', field: 'Item Description' }
        ].concat(histNums(false)) }
    ]
  }
};
var MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
function monthRank(v) { var n = MONTHS.indexOf(String(blank(v) ? '' : v).trim().slice(0, 3).toLowerCase()); return n === -1 ? 99 : n; }

var MONEY = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
function pctText(v, d) { return (v * 100).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) + '%'; }
function numClass(v, c) {
  if (c.f !== 'pct' || v === null || v === undefined || !isFinite(v)) return 'num';
  var d = c.decimals === undefined ? 1 : c.decimals;
  return Number((v * 100).toFixed(d)) < 0 ? 'num neg' : 'num';
}
function cell(v, c) {
  if (v === null || v === undefined || !isFinite(v)) return '—';
  return c.f === 'money' ? MONEY.format(v) : c.f === 'pct' ? pctText(v, c.decimals === undefined ? 1 : c.decimals) : v.toLocaleString('en-US');
}
function nameOf(v) { return blank(v) ? BLANK : String(v); }
function isText(c) { return !!c.field; }
function num(v) { if (v === null || v === undefined || v === '') return null; var n = Number(v); return isNaN(n) ? null : n; }
function allZero(o, cols) {
  return cols.every(function (c) {
    var v = o[c.key];
    return v === null || v === undefined || !isFinite(v) || Math.round(v * (c.f === 'pct' ? 10000 : 100)) === 0;
  });
}
function isValue(c, v) { return blank(v) ? '(' + q(c) + ' IS NULL OR TRIM(' + q(c) + ") = '')" : q(c) + ' = ' + sqlStr(v); }
function linkCol(L) { return L.columns.filter(function (c) { return c.link; })[0]; }
function derive(cols, o) {
  cols.forEach(function (c) {
    if (c.ratio) {
      var a = o[c.ratio[0]], b = o[c.ratio[1]];
      o[c.key] = c.zero && b === 0 ? 0 : a === null || a === undefined || !b ? null : a / b;
    }
    else if (c.diff) { var x = o[c.diff[0]], y = o[c.diff[1]]; o[c.key] = x === null || x === undefined || y === null || y === undefined ? null : x - y; }
  });
  return o;
}

var drills = {};
function drillLevel(d) { return d.cfg.levels[d.path.length]; }

function loadDrill(id) {
  var d = drills[id], L = drillLevel(d), ds = d.cfg.dataset, my = ++d.token;
  if (!(window.domo && typeof window.domo.post === 'function')) { d.rows = 'nodomo'; drawDrill(id); return; }
  d.rows = 'loading';
  drawDrill(id);
  readColumns(ds).then(function () {
    var where = whereSQL(null, ds);
    (d.cfg.exclude || []).forEach(function (x) {
      var xc = col(x.field, ds);
      if (xc) where.push('(' + q(xc) + ' IS NULL OR ' + q(xc) + ' NOT IN (' + x.values.map(sqlStr).join(', ') + '))');
    });
    d.path.forEach(function (v, k) {
      var lc = linkCol(d.cfg.levels[k]), pc = col(lc.field, ds);
      if (!pc) throw new Error(lc.field + ' is not in the dataset');
      where.push(isValue(pc, v));
    });
    var texts = L.columns.filter(function (c) { return isText(c) && col(c.field, ds); });
    var sums = allCols(L).filter(isSum);
    var sel = texts.map(function (c) { return q(col(c.field, ds)); }).concat(sums.map(function (c) { return sumSQL(c, ds); }));
    return dsql('SELECT ' + sel.join(', ') + ' FROM ' + ds + (where.length ? ' WHERE ' + where.join(' AND ') : '') +
      (texts.length ? ' GROUP BY ' + texts.map(function (c) { return q(col(c.field, ds)); }).join(', ') : ''), ds).then(function (res) {
      var rows = res.rows.map(function (r) {
        var o = {}, n = 0;
        texts.forEach(function (c) { o[c.key] = r[n++]; });
        sums.forEach(function (c) { o[c.key] = num(r[n++]); });
        return derive(allCols(L), o);
      });
      return L.hideZero ? rows.filter(function (o) { return !allZero(o, L.columns.filter(function (c) { return !isText(c); })); }) : rows;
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
    if (c.order === 'month') return s.dir * (monthRank(x) - monthRank(y));
    if (isText(c)) return s.dir * String(blank(x) ? '' : x).localeCompare(String(blank(y) ? '' : y), undefined, { numeric: true });
    if ((x === null || x === undefined) && (y === null || y === undefined)) return 0;
    if (x === null || x === undefined) return 1;
    if (y === null || y === undefined) return -1;
    return s.dir * (x - y);
  }) };
}
function totalRow(d) {
  var L = drillLevel(d), o = {};
  allCols(L).forEach(function (c) {
    if (!isSum(c)) return;
    var has = d.rows.some(function (r) { return r[c.key] !== null; });
    o[c.key] = has ? d.rows.reduce(function (s, r) { return s + (r[c.key] || 0); }, 0) : null;
  });
  return derive(allCols(L), o);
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
  var notes = '', off = unappliedFilters(ds);
  if (off.length) notes += '<p class="sp-drill__note">Not applied to this table (not in its dataset): ' + esc(off.join(', ')) + '.</p>';
  var missing = [];
  allCols(L).forEach(function (c) {
    if (c.field && !col(c.field, ds)) missing.push(Array.isArray(c.field) ? c.label + ' (looked for ' + c.field.join(', ') + ')' : c.field);
    if (c.sum && !col(c.sum, ds)) missing.push(c.label + ' (looked for ' + c.sum.join(', ') + ')');
    if (c.sumIf) { var gone = sumIfMissing(c, ds); if (gone.length) missing.push(c.label + ' (needs ' + gone.join(', ') + ')'); }
  });
  if (missing.length) {
    var have = state.have[ds] || {};
    notes += '<p class="sp-drill__note">Not in the dataset, shown as —: ' + esc(missing.join('; ')) + '.</p>' +
      '<details class="sp-drill__note"><summary>The dataset\'s columns</summary>' + esc(Object.keys(have).map(function (k) { return have[k]; }).join(', ')) + '</details>';
  }
  if (L.hideZero) notes += '<p class="sp-drill__note">Programs with 0 in every column are not shown.</p>';
  if (!rows.length) {
    el.innerHTML = head + '<p class="kpicard__msg">' + (L.hideZero ? 'No programs with sales here for these filters: every one is 0 across.' : 'No rows at this level for these filters.') + '</p>' + notes;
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
    return isText(c) ? '<td></td>' : '<td class="' + numClass(tot[c.key], c) + '">' + cell(tot[c.key], c) + '</td>';
  }).join('') + '</tr>';
  var body = sr.rows.map(function (r) {
    return '<tr>' + cols.map(function (c, n) {
      var v = r[c.key];
      if (c.link && next) return '<th scope="row"><button type="button" class="sp-drill__link" data-drill="' + esc(JSON.stringify(blank(v) ? null : v)) + '">' + esc(nameOf(v)) + '</button></th>';
      if (isText(c)) return (n === 0 ? '<th scope="row">' : '<td>') + esc(blank(v) ? '' : v) + (n === 0 ? '</th>' : '</td>');
      return '<td class="' + numClass(v, c) + '">' + cell(v, c) + '</td>';
    }).join('') + '</tr>';
  }).join('');
  var wideKey = cols.some(function (c) { return c.key === 'desc'; }) ? 'desc' : cols[0].key;
  el.innerHTML = head + '<div class="dtable-wrap"><table class="dtable sp-drill"><colgroup>' +
      cols.map(function (c) { return '<col' + (c.key === wideKey ? ' class="sp-col-wide"' : '') + '>'; }).join('') + '</colgroup>' +
    '<thead><tr>' + th + '</tr></thead><tbody>' + total + body + '</tbody></table></div>' + notes;
}

function rowsHTML() {
  return HISTORY.rows.map(function (r) {
    return '<section class="fullrow" id="row-' + r.id + '" aria-label="' + esc(r.title) + '">' +
      '<div class="kpicard tablecard" id="table-' + r.id + '"' + (HISTORY_DRILLS[r.id] ? ' data-table="' + r.id + '"' : '') + '>' +
        (HISTORY_DRILLS[r.id] ? '' : '<p class="kpicard__msg sh-pending">Drill table to come: its columns and levels are still to be given.</p>') +
      '</div></section>';
  }).join('');
}
$('rows').innerHTML = rowsHTML();

$('jump').innerHTML = '<span class="sh-jump__label">Jump to</span>' + HISTORY.rows.map(function (r) {
  return '<a class="sh-jump__link" href="#row-' + r.id + '" data-jump="' + r.id + '">' + esc(r.title) + '</a>';
}).join('');
function frozenHeight() {
  var top = document.querySelector('.topbar'), stick = document.querySelector('.sh-stick');
  var h = top ? top.offsetHeight : 0;
  document.documentElement.style.setProperty('--topbar-h', h + 'px');
  if (stick && getComputedStyle(stick).position === 'sticky') h += stick.offsetHeight;
  return h;
}
function markJump() {
  var line = frozenHeight() + 40, at = HISTORY.rows[0].id;
  HISTORY.rows.forEach(function (r) { if ($('row-' + r.id).getBoundingClientRect().top <= line) at = r.id; });
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) at = HISTORY.rows[HISTORY.rows.length - 1].id;
  Array.prototype.forEach.call(document.querySelectorAll('.sh-jump__link'), function (a) {
    var on = a.getAttribute('data-jump') === at;
    a.classList.toggle('is-current', on);
    if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
  });
}
$('jump').addEventListener('click', function (e) {
  var a = e.target.closest('[data-jump]');
  if (!a) return;
  e.preventDefault();
  var h = $('row-' + a.getAttribute('data-jump'));
  var smooth = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  window.scrollTo({ top: window.scrollY + h.getBoundingClientRect().top - frozenHeight() - 12, behavior: smooth ? 'smooth' : 'auto' });
  h.setAttribute('tabindex', '-1');
  h.focus({ preventScroll: true });
});
var jumpQueued = false;
function queueMark() { if (jumpQueued) return; jumpQueued = true; requestAnimationFrame(function () { jumpQueued = false; markJump(); }); }
window.addEventListener('scroll', queueMark, { passive: true });
window.addEventListener('resize', queueMark);
markJump();
Object.keys(HISTORY_DRILLS).forEach(function (id) {
  drills[id] = { cfg: HISTORY_DRILLS[id], path: [], rows: null, sort: {}, token: 0 };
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
  var d = drills[id], L = drillLevel(d), cols = L.columns, tot = totalRow(d);
  var columns = cols.map(function (c) {
    return c.f === 'money' ? { label: c.label, type: 'money', decimals: 0 } : c.f === 'pct' ? { label: c.label, type: 'pct', decimals: c.decimals === undefined ? 1 : c.decimals } : { label: c.label };
  });
  function line(r) { return cols.map(function (c) { var v = r[c.key]; return isText(c) ? (c.link ? nameOf(v) : blank(v) ? '' : String(v)) : (v === null || v === undefined || !isFinite(v) ? null : v); }); }
  var total = line(tot);
  total[0] = 'Total';
  return Promise.resolve({ columns: columns, rows: [total].concat(sortedRows(d).rows.map(line)) });
}

function anyPicked() { return HISTORY.filters.some(function (f) { return state.picks[f.key].length; }); }
function changed() {
  $('clearAll').disabled = !anyPicked();
  tools.sync();
  loadOptions();
  Object.keys(drills).forEach(loadDrill);
}

function drillsMoved() { return Object.keys(drills).some(function (id) { return drills[id].path.length || Object.keys(drills[id].sort).length; }); }
var tools = SurplusTools.init({
  title: 'Surplus Sales History',
  fileBase: 'Surplus-Sales-History',
  resetHint: 'Back to the default view (no filters, every table at its top level)',
  canReset: function () { return anyPicked() || drillsMoved(); },
  onReset: function () {
    HISTORY.filters.forEach(function (f) { state.picks[f.key] = []; });
    Object.keys(drills).forEach(function (id) { drills[id].path = []; drills[id].sort = {}; });
    changed();
  },
  filters: function () {
    return HISTORY.filters.map(function (f) {
      var p = state.picks[f.key];
      return { label: f.label, value: p.length ? p.join(', ') : 'All' };
    });
  },
  parts: function () {
    return HISTORY.rows.map(function (r) {
      var d = drills[r.id];
      if (!d) return { key: r.id, name: r.title, ready: false };
      return { key: r.id, name: r.title + ': ' + d.cfg.title, sheet: r.title,
        why: 'As on screen: the ' + drillLevel(d).name + ' level' + (d.path.length ? ' under ' + d.path.map(nameOf).join(' › ') : '') + ', its sort and the Total row',
        ready: Array.isArray(d.rows) };
    });
  },
  partData: drillExport
});

loadOptions();
Object.keys(drills).forEach(loadDrill);

document.getElementById('home').addEventListener('click', function () { window.location.href = LANDING_URL; });
