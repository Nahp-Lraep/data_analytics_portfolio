
var LANDING_URL = '../index.html';

var BUILD = '48';

var MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];
var WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

var now = new Date();
var curY = now.getFullYear();
var curM = now.getMonth();


function $(sel) {
  return document.querySelector(sel);
}

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toText(v) {
  return v === null || v === undefined ? '' : String(v);
}

var fmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function prettyDate(d) {
  return MONTH_NAMES[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
}

function pad2(n) {
  return (n < 10 ? '0' : '') + n;
}

function ymd(d) {
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

function nameKey(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
}


var STATUS_RULES = [
  { match: /cancel/i, cls: 'gray' },
  { match: /invoice/i, cls: 'green' },
  { match: /receiv|ship|pick|pack/i, cls: 'teal' },
  { match: /open|back ?order/i, cls: 'blue' },
  { match: /hold|block|suspend/i, cls: 'red' }
];
var STATUS_PALETTE = ['purple', 'amber', 'pink', 'indigo', 'lime', 'orange'];

function statusClass(status) {
  for (var i = 0; i < STATUS_RULES.length; i++) {
    if (STATUS_RULES[i].match.test(status)) return STATUS_RULES[i].cls;
  }
  var h = 0;
  for (var j = 0; j < status.length; j++) h = (h * 31 + status.charCodeAt(j)) >>> 0;
  return STATUS_PALETTE[h % STATUS_PALETTE.length];
}

function statusBadge(status) {
  return '<span class="pill pill-' + statusClass(status) + '">' + esc(status) + '</span>';
}

var REPLEN_RULES = [
  { match: /close ?out/i, cls: 'pink' },
  { match: /stock ?out/i, cls: 'purple' },
  { match: /launch/i, cls: 'teal' },
  { match: /not replenish/i, cls: 'amber' },
  { match: /direct/i, cls: 'blue' },
  { match: /discontinu|obsolete|inactive|delete/i, cls: 'gray' },
  { match: /hold|block|suspend/i, cls: 'red' },
  { match: /new|pending|setup/i, cls: 'purple' },
  { match: /replenish/i, cls: 'green' }
];
var REPLEN_PALETTE = ['teal', 'purple', 'pink', 'indigo', 'lime', 'orange'];

function replenBadge(status) {
  var cls = null;
  for (var i = 0; i < REPLEN_RULES.length && !cls; i++) if (REPLEN_RULES[i].match.test(status)) cls = REPLEN_RULES[i].cls;
  if (!cls) {
    var h = 0;
    for (var j = 0; j < status.length; j++) h = (h * 31 + status.charCodeAt(j)) >>> 0;
    cls = REPLEN_PALETTE[h % REPLEN_PALETTE.length];
  }
  return '<span class="pill pill-' + cls + '">' + esc(status) + '</span>';
}


var progress = { running: false, shown: 0, target: 0, next: 0, label: 'Loading data', timer: null };

function progressStart(label) {
  progress.label = label || 'Loading data';
  if (progress.running) return;
  progress.running = true;
  progress.shown = 0;
  progress.target = 0;
  progress.next = 30;
  progress.timer = setInterval(progressTick, 120);
  progressRender();
}

function progressSet(target, next) {
  progress.target = Math.max(progress.target, target);
  progress.next = Math.max(next, progress.target);
}

function progressTick() {
  var p = progress;
  var cap = Math.min(p.next - 0.5, 99);
  if (p.shown < p.target) p.shown += Math.max(1, (p.target - p.shown) * 0.35);
  else if (p.shown < cap) p.shown += (cap - p.shown) * 0.04;
  progressRender();
}

function progressRender() {
  var pct = Math.min(100, Math.floor(progress.shown));
  var el = $('#status');
  el.className = 'status';
  el.style.display = '';
  el.innerHTML =
    '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '">' +
      '<span class="progress-label">' + esc(progress.label) + '</span>' +
      '<div class="progress-track"><span style="width:' + pct + '%"></span></div>' +
      '<span class="progress-pct">' + pct + '%</span>' +
    '</div>';
}

function progressStop() {
  if (progress.timer) clearInterval(progress.timer);
  progress.timer = null;
  progress.running = false;
}

function progressDone() {
  if (!progress.running) return;
  progressSet(100, 100);
  progress.shown = 100;
  progressRender();
  progressStop();
  setTimeout(function () { if (!progress.running) $('#status').style.display = 'none'; }, 400);
}

function progressFail() {
  progressStop();
  $('#status').style.display = 'none';
}


function renderDateIndicators() {
  var day = now.getDate();
  var daysInMonth = new Date(curY, curM + 1, 0).getDate();
  var left = daysInMonth - day;
  var pctDone = Math.round((day / daysInMonth) * 100);

  $('#date-indicators').innerHTML =
    '<div class="date-chip">' +
      '<div class="chip-icon" aria-hidden="true"><span class="chip-icon-mon">' + MONTH_NAMES[curM].toUpperCase() + '</span>' +
        '<span class="chip-icon-day">' + day + '</span></div>' +
      '<div><div class="chip-label">Today</div>' +
        '<div class="chip-value">' + WEEKDAYS[now.getDay()] + ', ' + prettyDate(now) + '</div></div>' +
    '</div>' +
    '<div class="date-chip month-chip">' +
      '<div class="chip-body">' +
        '<div class="chip-label">Current Month</div>' +
        '<div class="chip-value">' + FULL_MONTHS[curM] + ' ' + curY + '</div>' +
        '<div class="month-progress" role="progressbar" aria-valuenow="' + pctDone + '" aria-valuemin="0" aria-valuemax="100">' +
          '<span style="width:' + pctDone + '%"></span></div>' +
        '<div class="chip-sub">Day ' + day + ' of ' + daysInMonth + ' · ' +
          (left === 0 ? 'last day' : left + ' day' + (left === 1 ? '' : 's') + ' left') + '</div>' +
      '</div>' +
    '</div>';
}


function q(col) {
  return '`' + col + '`';
}

function sqlString(s) {
  return "'" + String(s).replace(/'/g, "''") + "'";
}

function inClause(expr, values) {
  var nonBlank = values.filter(function (v) { return v !== ''; });
  var parts = [];
  if (nonBlank.length) parts.push(expr + ' IN (' + nonBlank.map(sqlString).join(', ') + ')');
  if (nonBlank.length !== values.length) parts.push(expr + ' IS NULL', expr + " = ''");
  return '(' + parts.join(' OR ') + ')';
}


var FILTERS = [
  { id: 'planner', label: 'Inventory Planner', names: ['Invetory Planner', 'Inventory Planner Name'], search: 'simple' },
  { id: 'bu', label: 'Business Unit', search: 'simple' },
  { id: 'supplier', label: 'Supplier Name', names: ['Vendor Name', 'Item Primary Supplier Name'], search: 'advanced' },
  { id: 'program', label: 'Program Name', search: 'advanced' },
  { id: 'replen', label: 'Replenishment Status', pills: 'replen', weight: 1.3 },
  { id: 'orderClass', label: 'Order Class' },
  { id: 'item', label: 'ABC Item ID', names: ['ABC Item Number', 'Item Number', 'Item ID'], search: 'advanced' },
  { id: 'brand', label: 'Brand Name', names: ['Brand'], search: 'advanced' },
  { id: 'member', label: 'Parent Member Name', use: 'Parent Member Name', names: ['Parent Member'], search: 'advanced', fixed: 'MEMBER_LIST' }
];

var MEMBER_LIST = [
  'Member D', 'Member A', 'Member B', 'Member C', 'Member E', 'Member F',
  'Member G', 'Member H', 'Member I', 'Member J', 'Member K', 'Member L', 'Member M', 'Member N',
  'Member O', 'Member P', 'Member Q', 'Member R', 'Member S', 'Member T', 'Member U',
  'Member V', 'Member W', 'Member X', 'Member Y', 'Member Z', 'Member AA', 'Member AB'
];

var MEMBER_OLD_SPELLINGS = {
  'Member A': ['Member A'], 'Member B': ['Member B'], 'Member D': ['Member D'],
  'Member E': ['Member E'], 'Member F': ['Member F'], 'Member G': ['Member G'],
  'Member H': ['Member H'], 'Member I': ['Member I'], 'Member J': ['Member J'],
  'Member K': ['Member K'], 'Member L': ['Member L'], 'Member M': ['Member M'],
  'Member N': ['Member N'], 'Member O': ['Member O', 'Member O'], 'Member P': ['Member P'],
  'Member Q': ['Member Q'], 'Member R': ['Member R'], 'Member S': ['Member S'],
  'Member T': ['Member T'], 'Member U': ['Member U'], 'Member V': ['Member V'],
  'Member W': ['Member W'], 'Member X': ['Member X'], 'Member Y': ['Member Y'],
  'Member Z': ['Member Z'], 'Member AA': ['Member AA'], 'Member AB': ['Member AB']
};

function memberSpellings(name) {
  var out = [name].concat(MEMBER_OLD_SPELLINGS[name] || []);
  if (name.indexOf('&') !== -1) out.push(name.replace(/\s*&\s*/g, ' & '));
  return out;
}

function fixedListClause(f, ds, vals) {
  if (f.fixed === 'MEMBER_LIST') {
    vals = vals.reduce(function (all, v) { return all.concat(memberSpellings(v)); }, []);
  }
  var low = '(' + vals.map(function (x) { return sqlString(String(x).trim().toLowerCase()); }).join(', ') + ')';
  var cols = [f.cols[ds]];
  var also = f.alsoField && fieldOf(ds, f.alsoField);
  if (also && also !== f.cols[ds]) cols.push(also);
  return '(' + cols.map(function (c) { return 'LOWER(TRIM(' + q(c) + ')) IN ' + low; }).join(' OR ') + ')';
}

var NUM_OPS = [
  { id: 'eq', label: 'Exact', sym: '=', sql: '=' },
  { id: 'gte', label: 'Min', sym: '≥', sql: '>=' },
  { id: 'lte', label: 'Max', sym: '≤', sql: '<=' },
  { id: 'gt', label: 'Greater than', sym: '>', sql: '>' },
  { id: 'lt', label: 'Less than', sym: '<', sql: '<' }
];
var numSel = {};
var numDraft = null;

function numOp(id) {
  return NUM_OPS.filter(function (o) { return o.id === id; })[0] || NUM_OPS[1];
}

function isNumValid(v) {
  return v !== '' && isFinite(Number(v));
}

function isNumActive(s) {
  return !!(s && isNumValid(s.value));
}

function numSummary(s) {
  return isNumActive(s) ? numOp(s.op).sym + ' ' + fmt.format(Number(s.value)) : 'All';
}

var FILTER_GROUPS = [
  { title: 'Member', ids: ['member'] },
  { title: 'ABC', ids: ['planner'] },
  { title: 'Item', ids: ['bu', 'program', 'supplier', 'brand', 'replen', 'item'] },
  { title: 'Order', ids: ['orderClass'] }
];

var selected = {};
var dateSel = {};
var draft = null;
var dateDraft = null;
var openFilterId = null;
var optionCache = {};
var MAX_OPTIONS = 500;

var DEFAULT_SELECTION = { replen: ['Active', 'Watch'], orderClass: ['Warehouse'] };

function normalizeValue(s) {
  return String(s).replace(/\s+/g, ' ').trim().toLowerCase();
}

function matchDefaultValues() {
  Object.keys(DEFAULT_SELECTION).forEach(function (id) {
    var f = filterById(id);
    if (!f || !f.col) return;
    var before = DEFAULT_SELECTION[id].slice();
    var wanted = before.map(normalizeValue);
    loadOptions(f).then(function (values) {
      var hits = values.filter(function (v) { return wanted.indexOf(normalizeValue(v)) !== -1; });
      if (!hits.length) { console.warn('Default ' + f.label + ' value not found in the dataset:', before); return; }
      if (hits.slice().sort().join('\u0001') === before.slice().sort().join('\u0001')) return;
      var untouched = sameSelection(selected[id], before.reduce(function (o, v) { o[v] = true; return o; }, {}));
      DEFAULT_SELECTION[id] = hits;
      if (!untouched) { updateFilterLabels(); return; }
      selected[id] = {};
      hits.forEach(function (v) { selected[id][v] = true; });
      onFiltersChanged();
    }).catch(function (err) { console.warn('Could not check the default ' + f.label + ' value', err); });
  });
}

function defaultDate(f) {
  return { field: f.dates[0].label, from: '', to: '' };
}

function resetToDefaults() {
  FILTERS.forEach(function (f) {
    if (f.type === 'date') { dateSel[f.id] = defaultDate(f); return; }
    if (f.type === 'num') { numSel[f.id] = { op: 'gte', value: '' }; return; }
    selected[f.id] = {};
    (DEFAULT_SELECTION[f.id] || []).forEach(function (v) { selected[f.id][v] = true; });
  });
  if (typeof DEFAULT_PERIOD !== 'undefined') { period = DEFAULT_PERIOD.slice(); periodAnchor = period[0]; customRange = null; customDraft = { from: '', to: '' }; }
  if (typeof DEFAULT_BAD !== 'undefined' && Math.abs(FR_WARN - DEFAULT_BAD) > 1e-9) { FR_WARN = DEFAULT_BAD; POOR.maxFill = DEFAULT_BAD; if (typeof viewData !== 'undefined') delete viewData.poor; }
}
resetToDefaults();

function isDefaultView() {
  return FILTERS.every(function (f) {
    if (f.type === 'date') return !isDateActive(dateSel[f.id]) && dateSel[f.id].field === f.dates[0].label;
    if (f.type === 'num') return !isNumActive(numSel[f.id]);
    var want = {};
    (DEFAULT_SELECTION[f.id] || []).forEach(function (v) { want[v] = true; });
    return sameSelection(selected[f.id], want);
  }) && (typeof DEFAULT_PERIOD === 'undefined' || isDefaultPeriod()) && (typeof DEFAULT_BAD === 'undefined' || Math.abs(FR_WARN - DEFAULT_BAD) < 1e-9);
}

function isDateActive(d) {
  return !!(d && (d.from || d.to));
}

function addDays(isoDate, n) {
  var p = isoDate.split('-');
  return ymd(new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + n));
}

function dateWhere(f, d) {
  var col = f.dateCols && f.dateCols[d.field];
  if (!col || !isDateActive(d)) return '';
  var parts = [];
  if (d.from) parts.push(q(col) + ' >= ' + sqlString(d.from));
  if (d.to) parts.push(q(col) + ' < ' + sqlString(addDays(d.to, 1)));
  return '(' + parts.join(' AND ') + ')';
}

function shortDate(iso) {
  var p = iso.split('-');
  return p[1] + '/' + p[2] + '/' + p[0];
}

function tinyDate(iso) {
  var p = iso.split('-');
  return Number(p[1]) + '/' + Number(p[2]) + '/' + p[0].slice(2);
}

function hasDatePicker(f) {
  return f.dates.length > 1;
}

function dateSummary(f, d, compact) {
  var fmtD = compact ? tinyDate : shortDate;
  var range = !isDateActive(d) ? 'All dates'
    : d.from && d.to ? fmtD(d.from) + ' – ' + fmtD(d.to)
    : d.from ? 'From ' + fmtD(d.from) : 'Through ' + fmtD(d.to);
  return hasDatePicker(f) ? d.field + ': ' + range : range;
}

function selectedCount(id) {
  return Object.keys(selected[id] || {}).length;
}

function filterById(id) {
  return FILTERS.filter(function (f) { return f.id === id; })[0];
}

function filterEl(id) {
  return document.querySelector('.filter[data-filter="' + id + '"]');
}

function optionLabel(v) {
  return v === '' ? '(Blank)' : v;
}

var MATCH_MODES = [
  { id: 'contains', label: 'Contains', word: 'containing', test: function (s, t) { return s.indexOf(t) !== -1; } },
  { id: 'starts', label: 'Begins with', word: 'beginning with', test: function (s, t) { return s.indexOf(t) === 0; } },
  { id: 'ends', label: 'Ends with', word: 'ending with', test: function (s, t) { return s.slice(-t.length) === t; } },
  { id: 'exact', label: 'Exact', word: 'exactly matching', test: function (s, t) { return s === t; } }
];

function listPanelHtml(f) {
  var search = '';
  if (f.search === 'advanced') {
    search = '<div class="filter-search">' +
      '<select class="match-mode" title="How the search text is matched">' +
        MATCH_MODES.map(function (m) { return '<option value="' + m.id + '">' + m.label + '</option>'; }).join('') +
      '</select>' +
      '<input type="search" placeholder="Search ' + esc(f.label.toLowerCase()) + '..." />' +
    '</div>';
  } else if (f.search === 'simple') {
    search = '<div class="filter-search simple"><input type="search" placeholder="Search ' + esc(f.label.toLowerCase()) + '..." /></div>';
  }
  return '<div class="filter-panel' + (search ? '' : ' no-search') + '">' + search +
    '<div class="filter-actions"><button type="button" data-act="all" class="select-all">Select all</button><button type="button" data-act="none">Clear</button></div>' +
    '<div class="filter-options"></div>' +
    '<div class="filter-footer">' +
      '<div class="filter-note"></div>' +
      '<button type="button" class="apply-btn">Apply</button>' +
    '</div>' +
  '</div>';
}

function datePanelHtml(f) {
  return '<div class="filter-panel date-panel">' +
    '<div class="date-body">' +
      (hasDatePicker(f)
        ? '<label class="date-row"><span>Date field</span>' +
            '<select class="date-field">' + f.dates.map(function (d) { return '<option value="' + esc(d.label) + '">' + esc(d.label) + '</option>'; }).join('') + '</select>' +
          '</label>'
        : '') +
      '<div class="date-range">' +
        '<label class="date-row"><span>From</span><input type="date" class="date-from" /></label>' +
        '<label class="date-row"><span>To</span><input type="date" class="date-to" /></label>' +
      '</div>' +
    '</div>' +
    '<div class="filter-actions"><span></span><button type="button" data-act="none">Clear</button></div>' +
    '<div class="filter-footer">' +
      '<div class="filter-note"></div>' +
      '<button type="button" class="apply-btn">Apply</button>' +
    '</div>' +
  '</div>';
}

function numPanelHtml(f) {
  return '<div class="filter-panel num-panel">' +
    '<div class="filter-search">' +
      '<select class="match-mode num-op" title="How the value is compared" aria-label="Comparison">' +
        NUM_OPS.map(function (o) { return '<option value="' + o.id + '">' + esc(o.label) + ' (' + o.sym + ')</option>'; }).join('') +
      '</select>' +
      '<input type="number" step="any" class="num-value" placeholder="Enter a number..." aria-label="' + esc(f.label) + ' value" />' +
    '</div>' +
    '<div class="filter-actions"><span></span><button type="button" data-act="none">Clear</button></div>' +
    '<div class="filter-footer">' +
      '<div class="filter-note"></div>' +
      '<button type="button" class="apply-btn">Apply</button>' +
    '</div>' +
  '</div>';
}

function filterHtml(f) {
  var isRange = f.type === 'date' || f.type === 'num';
  return '<div class="filter' + (isRange ? ' date-filter' : '') + '" data-filter="' + f.id + '" style="flex-grow:' + (f.weight || 1) + '">' +
    '<label class="filter-label">' + esc(f.label) + '</label>' +
    '<button type="button" class="filter-toggle"><span class="value">' + (f.type === 'date' ? esc(dateSummary(f, defaultDate(f), true)) : 'All') + '</span><span class="caret">▾</span></button>' +
    (f.type === 'date' ? datePanelHtml(f) : f.type === 'num' ? numPanelHtml(f) : listPanelHtml(f)) +
  '</div>';
}

function wireNumFilter(f, el) {
  function readInputs() {
    if (!numDraft) return;
    numDraft.op = el.querySelector('.num-op').value;
    numDraft.value = el.querySelector('.num-value').value.trim();
    renderNumPanel(f);
  }
  el.querySelector('.num-op').addEventListener('change', readInputs);
  el.querySelector('.num-value').addEventListener('input', readInputs);
  el.querySelector('.filter-actions').addEventListener('click', function (e) {
    if (e.target.getAttribute('data-act') !== 'none' || !numDraft) return;
    numDraft.value = '';
    renderNumPanel(f);
  });
  el.querySelector('.apply-btn').addEventListener('click', function () { applyNumDraft(f); });
  el.querySelector('.num-panel').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') applyNumDraft(f);
  });
}

function renderNumPanel(f) {
  var el = filterEl(f.id);
  var d = numDraft || numSel[f.id];
  el.querySelector('.num-op').value = d.op;
  if (el.querySelector('.num-value').value.trim() !== d.value) el.querySelector('.num-value').value = d.value;
  var bad = d.value !== '' && !isNumValid(d.value);
  var note = el.querySelector('.filter-note');
  note.textContent = bad ? 'Enter a number.'
    : d.value === '' ? 'No value: all rows.'
    : 'Rows where it is ' + numOp(d.op).label.toLowerCase() + ' ' + fmt.format(Number(d.value)) + (d.op === 'gte' || d.op === 'lte' ? ' (included).' : '.');
  note.classList.toggle('warn', bad);
  var btn = el.querySelector('.apply-btn');
  btn.disabled = bad;
  btn.classList.toggle('changed', !!numDraft && JSON.stringify(numDraft) !== JSON.stringify(numSel[f.id]));
}

function applyNumDraft(f) {
  if (!numDraft || openFilterId !== f.id) return;
  if (numDraft.value !== '' && !isNumValid(numDraft.value)) return;
  numSel[f.id] = numDraft;
  numDraft = null;
  closeFilters();
  onFiltersChanged();
}

function buildFilters() {
  $('#filters').innerHTML = !FILTER_GROUPS.length ? FILTERS.map(filterHtml).join('') : FILTER_GROUPS.map(function (g) {
    var n = g.ids.reduce(function (sum, id) { return sum + (filterById(id).weight || 1); }, 0);
    return (g.newRow ? '<div class="filter-break" aria-hidden="true"></div>' : '') +
      '<div class="filter-group' + (g.newRow ? ' row-start' : '') + '" style="--n:' + n + '">' +
      '<div class="filter-group-title">' + esc(g.title) + '</div>' +
      '<div class="filter-group-items">' + g.ids.map(function (id) { return filterHtml(filterById(id)); }).join('') + '</div>' +
    '</div>';
  }).join('');
  if (!FILTER_GROUPS.length) {
    $('#filters').style.gridTemplateColumns = FILTERS.map(function (f) { return 'minmax(0, ' + (f.weight || 1) + 'fr)'; }).join(' ');
  }

  FILTERS.forEach(function (f) {
    var el = filterEl(f.id);
    el.querySelector('.filter-toggle').addEventListener('click', function (e) {
      e.stopPropagation();
      toggleFilter(f.id);
    });
    el.querySelector('.filter-panel').addEventListener('click', function (e) { e.stopPropagation(); });
    if (f.type === 'date') { wireDateFilter(f, el); return; }
    if (f.type === 'num') { wireNumFilter(f, el); return; }

    var input = el.querySelector('input[type="search"]');
    if (input) {
      input.addEventListener('input', function () { renderFilterOptions(f); });
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') applyDraft(f); });
    }
    var mode = el.querySelector('.match-mode');
    if (mode) {
      mode.addEventListener('change', function () {
        renderFilterOptions(f);
        input.focus();
      });
    }
    el.querySelector('.filter-options').addEventListener('change', function (e) {
      var v = e.target.getAttribute('data-value');
      if (v === null || !draft) return;
      if (e.target.checked) draft[v] = true;
      else delete draft[v];
      updateApplyButton(f);
    });
    el.querySelector('.filter-actions').addEventListener('click', function (e) {
      var act = e.target.getAttribute('data-act');
      if (!draft) return;
      if (act === 'all') currentMatches(f).forEach(function (v) { draft[v] = true; });
      else if (act === 'none') draft = {};
      else return;
      renderFilterOptions(f);
    });
    el.querySelector('.apply-btn').addEventListener('click', function () { applyDraft(f); });
  });
}

function wireDateFilter(f, el) {
  function readInputs() {
    if (!dateDraft) return;
    if (hasDatePicker(f)) dateDraft.field = el.querySelector('.date-field').value;
    dateDraft.from = el.querySelector('.date-from').value;
    dateDraft.to = el.querySelector('.date-to').value;
    renderDatePanel(f);
  }
  if (hasDatePicker(f)) el.querySelector('.date-field').addEventListener('change', readInputs);
  el.querySelector('.date-from').addEventListener('change', readInputs);
  el.querySelector('.date-to').addEventListener('change', readInputs);
  el.querySelector('.filter-actions').addEventListener('click', function (e) {
    if (e.target.getAttribute('data-act') !== 'none' || !dateDraft) return;
    dateDraft.from = '';
    dateDraft.to = '';
    renderDatePanel(f);
  });
  el.querySelector('.apply-btn').addEventListener('click', function () { applyDateDraft(f); });
  el.querySelector('.date-panel').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') applyDateDraft(f);
  });
}

function renderDatePanel(f) {
  var el = filterEl(f.id);
  var d = dateDraft || dateSel[f.id];
  if (hasDatePicker(f)) el.querySelector('.date-field').value = d.field;
  el.querySelector('.date-from').value = d.from;
  el.querySelector('.date-to').value = d.to;
  var note = el.querySelector('.filter-note');
  var badRange = d.from && d.to && d.from > d.to;
  var missing = fieldsResolved && !(f.dateCols && f.dateCols[d.field]);
  note.textContent = missing ? '"' + d.field + '" isn\'t in the dataset.'
    : badRange ? 'From is after To.'
    : isDateActive(d) ? 'From and To are included.' : 'No dates set: all dates.';
  note.classList.toggle('warn', !!(missing || badRange));
  var btn = el.querySelector('.apply-btn');
  btn.disabled = !!badRange;
  btn.classList.toggle('changed', !!dateDraft && JSON.stringify(dateDraft) !== JSON.stringify(dateSel[f.id]));
}

function applyDateDraft(f) {
  if (!dateDraft || openFilterId !== f.id) return;
  if (dateDraft.from && dateDraft.to && dateDraft.from > dateDraft.to) return;
  dateSel[f.id] = dateDraft;
  dateDraft = null;
  closeFilters();
  onFiltersChanged();
}

function searchState(f) {
  var el = filterEl(f.id);
  var input = el.querySelector('input[type="search"]');
  var modeEl = el.querySelector('.match-mode');
  var modeId = modeEl ? modeEl.value : 'contains';
  return {
    raw: input ? input.value.trim() : '',
    mode: MATCH_MODES.filter(function (m) { return m.id === modeId; })[0] || MATCH_MODES[0]
  };
}

function currentMatches(f) {
  var cached = optionCache[f.id];
  var opts = cached ? cached.values.slice() : [];
  Object.keys(selected[f.id]).forEach(function (v) { if (opts.indexOf(v) === -1) opts.push(v); });
  var s = searchState(f);
  var term = s.raw.toLowerCase();
  if (!term) return opts;
  return opts.filter(function (v) { return s.mode.test(optionLabel(v).toLowerCase(), term); });
}

function optionHtml(f, v) {
  if (v === '') return '<span class="blank">(Blank)</span>';
  if (f.pills === 'po') return statusBadge(v);
  if (f.pills === 'replen') return replenBadge(v);
  return '<span>' + esc(v) + '</span>';
}

function renderFilterOptions(f, loading) {
  var el = filterEl(f.id);
  if (loading) {
    el.querySelector('.filter-options').innerHTML = '<div class="filter-option loading">Loading values...</div>';
    el.querySelector('.filter-note').textContent = '';
    return;
  }
  var matches = currentMatches(f);
  var pending = openFilterId === f.id && draft ? draft : selected[f.id];
  el.querySelector('.filter-options').innerHTML = matches.slice(0, MAX_OPTIONS).map(function (v) {
    return '<label class="filter-option">' +
      '<input type="checkbox" data-value="' + esc(v) + '"' + (pending[v] ? ' checked' : '') + ' />' +
      optionHtml(f, v) +
      '</label>';
  }).join('');
  el.querySelector('.filter-note').textContent = matches.length === 0 ? 'No matches.' :
    matches.length > MAX_OPTIONS ? 'Showing first ' + MAX_OPTIONS + ' of ' + fmt.format(matches.length) + '. Type to narrow the list.' :
    fmt.format(matches.length) + ' option' + (matches.length === 1 ? '' : 's');

  var s = searchState(f);
  var btn = el.querySelector('.select-all');
  btn.textContent = s.raw && f.search === 'advanced'
    ? 'Select all ' + s.mode.word + ' "' + s.raw + '" (' + fmt.format(matches.length) + ')'
    : 'Select all (' + fmt.format(matches.length) + ')';
  btn.title = btn.textContent;
  btn.disabled = matches.length === 0;
  updateApplyButton(f);
}

function sameSelection(a, b) {
  return Object.keys(a).sort().join('\u0001') === Object.keys(b).sort().join('\u0001');
}

function updateApplyButton(f) {
  if (!draft || openFilterId !== f.id) return;
  var btn = filterEl(f.id).querySelector('.apply-btn');
  var n = Object.keys(draft).length;
  btn.textContent = n ? 'Apply (' + fmt.format(n) + ')' : 'Apply';
  btn.classList.toggle('changed', !sameSelection(draft, selected[f.id]));
}

function placePanel(el) {
  el.classList.remove('align-right');
  var panel = el.querySelector('.filter-panel');
  if (panel.getBoundingClientRect().right > document.documentElement.clientWidth - 8) el.classList.add('align-right');
}

function toggleFilter(id) {
  var wasOpen = openFilterId === id;
  closeFilters();
  if (wasOpen) return;
  var f = filterById(id);
  openFilterId = id;
  var el = filterEl(id);
  el.classList.add('open');
  placePanel(el);

  if (f.type === 'date') {
    dateDraft = { field: dateSel[id].field, from: dateSel[id].from, to: dateSel[id].to };
    renderDatePanel(f);
    return;
  }
  if (f.type === 'num') {
    numDraft = { op: numSel[id].op, value: numSel[id].value };
    el.querySelector('.num-value').value = numDraft.value;
    renderNumPanel(f);
    el.querySelector('.num-value').focus();
    return;
  }

  draft = {};
  Object.keys(selected[id]).forEach(function (k) { draft[k] = true; });
  var input = el.querySelector('input[type="search"]');
  if (input) input.value = '';
  renderFilterOptions(f, !(optionCache[id] && optionCache[id].key === optionKey(f)));
  if (input) input.focus();
  loadOptions(f)
    .then(function () { if (openFilterId === id) renderFilterOptions(f); })
    .catch(function (err) {
      console.error('Could not load ' + f.label + ' values', err);
      if (openFilterId === id) {
        el.querySelector('.filter-options').innerHTML =
          '<div class="filter-option loading">Couldn\'t load values. Check that the dataset has a "' + esc(f.label) + '" field.</div>';
      }
    });
}

function closeFilters() {
  openFilterId = null;
  draft = null;
  dateDraft = null;
  numDraft = null;
  var open = document.querySelectorAll('.filter.open');
  for (var i = 0; i < open.length; i++) open[i].classList.remove('open');
}

function applyDraft(f) {
  if (!draft || openFilterId !== f.id) return;
  selected[f.id] = draft;
  draft = null;
  closeFilters();
  onFiltersChanged();
}

function updateFilterLabels() {
  FILTERS.forEach(function (f) {
    var el = filterEl(f.id);
    var unavailable = fieldsResolved && !(f.cols && f.cols[activeView().ds]);
    var text, tip, active;
    if (f.type === 'date') {
      text = dateSummary(f, dateSel[f.id], true);
      tip = f.label + ': ' + dateSummary(f, dateSel[f.id]);
      active = hasDatePicker(f) || isDateActive(dateSel[f.id]);
    } else if (f.type === 'num') {
      text = numSummary(numSel[f.id]);
      tip = f.label + ': ' + (isNumActive(numSel[f.id]) ? numOp(numSel[f.id].op).label + ' ' + numSel[f.id].value : 'All');
      active = isNumActive(numSel[f.id]);
    } else {
      var keys = Object.keys(selected[f.id]);
      text = keys.length === 0 ? 'All' : keys.length === 1 ? optionLabel(keys[0]) : keys.length + ' selected';
      tip = keys.map(optionLabel).join('\n');
      active = keys.length > 0;
    }
    el.querySelector('.value').textContent = unavailable ? (f.col ? 'Not in this table' : 'Field not found') : text;
    el.querySelector('.filter-toggle').title = tip;
    el.classList.toggle('active', active);
    el.classList.toggle('unavailable', unavailable);
  });
  $('#reset-filters').disabled = isDefaultView();
}

function onFiltersChanged() {
  updateFilterLabels();
  reloadAll();
}


var DATASETS = {
  po: { alias: 'purchaseordersprod', label: 'Purchase orders' },
  so: { alias: 'salesorders', label: 'Sales orders' }
};

var FIELDS = {
  program: { label: 'Program Name' },
  supplier: { label: 'Supplier Name', names: ['Vendor Name', 'Item Primary Supplier Name'] },
  bu: { label: 'Business Unit' },
  item: { label: 'ABC Item ID', names: ['Item ID', 'Item Number', 'ABC Item Number'] },
  itemDesc: { label: 'Item Description', names: ['Item Desc', 'Description'] },
  site: { label: 'Site ID', names: ['Site', 'Site Name'] },
  orderClass: { label: 'Order Class' },
  member: { label: 'Parent Member Name', use: 'Parent Member Name', names: ['Parent Member'] },
  parentMember: { label: 'Parent Member Name', names: ['Parent Member'] },
  impdom: { label: 'Import/Domestic', names: ['Import Domestic', 'Import or Domestic', 'Import/Domestic Flag', 'Import Flag'] },
  poOrdered: { label: 'Ordered Quantity', names: ['Ordered Qty', 'Order Qty', 'Order Quantity'] },
  poReceived: { label: 'Received Quantity', names: ['Received Qty', 'Recieved Qty', 'Recieved Quantity'] },
  soOrdered: { label: 'Ordered Quantity', names: ['Ordered Qty', 'Order Quantity', 'Order Qty'] },
  soFilled: { label: 'Invoiced Quantity', names: ['Invoiced Qty', 'Invoice Qty'] },
  poDate: { label: 'Received Date', names: ['Recieved Date', 'Header Received Date', 'Header Recieved Date'] },
  soDate: { label: 'First Header Invoice Date', names: ['First Header Invoiced Date', 'Header First Invoice Date', 'Header First Invoiced Date'] },
  orderStatus: { label: 'Order Status', names: ['PO Status', 'SO Status', 'Header Status'] },
  lineStatus: { label: 'Line Status', names: ['SO Line Status'] },
  salesType: { label: 'Sales Type', names: ['Sales Order Type', 'SO Type'] }
};

var TABLE_FILTERS = [
  { ds: 'po', field: 'orderStatus', label: 'Order Status in Received, Invoiced', values: ['Received', 'Recieved', 'Invoiced'] },
  { ds: 'so', field: 'lineStatus', label: 'Line Status in Canceled, Invoiced', values: ['Canceled', 'Cancelled', 'Invoiced'] },
  { ds: 'so', field: 'salesType', label: 'Sales Type = Sales Order', values: ['Sales Order'] }
];

function tableFilterParts(ds) {
  return TABLE_FILTERS.filter(function (tf) { return tf.ds === ds && fieldOf(ds, tf.field); }).map(function (tf) {
    return q(fieldOf(ds, tf.field)) + ' IN (' + tf.values.map(sqlString).join(', ') + ')';
  });
}

var MEASURES = {
  po: { num: 'poReceived', den: 'poOrdered', note: 'Received Quantity ÷ Ordered Quantity', confirmed: true, zeroIfNone: true },
  so: { num: 'soFilled', den: 'soOrdered', note: 'Invoiced Quantity ÷ Ordered Quantity', confirmed: true, zeroIfNone: true }
};

var DATE_FIELD = { po: 'poDate', so: 'soDate' };

var FR_GOOD = 0.95;
var BAD_OPTIONS = [0.80, 0.85, 0.90];
var DEFAULT_BAD = 0.90;
var FR_WARN = DEFAULT_BAD;

var dsColumns = { po: null, so: null };
var dsFields = { po: {}, so: {} };
var fieldsResolved = false;

function findIn(ds, key) {
  var cols = dsColumns[ds] || [];
  var spec = FIELDS[key];
  var byKey = {};
  cols.forEach(function (c) { if (!byKey[nameKey(c)]) byKey[nameKey(c)] = c; });
  var tries = [spec.use || spec.label].concat(spec.names || []);
  for (var i = 0; i < tries.length; i++) if (byKey[nameKey(tries[i])]) return byKey[nameKey(tries[i])];
  return null;
}

function fieldOf(ds, key) {
  return dsFields[ds][key] || null;
}

var LOG_QUERIES = true;

function runSql(ds, sql) {
  return abcSql(DATASETS[ds].alias, sql).then(function (res) {
    var rows = Array.isArray(res) ? res : (res && res.rows) || [];
    if (LOG_QUERIES) console.log('[Fill Rate Recap] ' + DATASETS[ds].alias + ' (' + rows.length + ' rows): ' + sql);
    return rows.map(function (r) { return Array.isArray(r) ? r : Object.keys(r).map(function (k) { return r[k]; }); });
  });
}

function resolveFields() {
  return Promise.all(Object.keys(DATASETS).map(function (ds) {
    return abcColumns(DATASETS[ds].alias)
      .then(function (res) { dsColumns[ds] = (res && res.columns) || []; })
      .catch(function (err) { console.error('Fill Rate Recap: could not read the ' + DATASETS[ds].label + ' dataset', err); dsColumns[ds] = null; });
  })).then(function () {
    if (!dsColumns.po && !dsColumns.so) throw new Error('No dataset could be read');
    Object.keys(DATASETS).forEach(function (ds) {
      Object.keys(FIELDS).forEach(function (k) { dsFields[ds][k] = dsColumns[ds] ? findIn(ds, k) : null; });
    });
    FILTERS.forEach(function (f) {
      f.cols = {};
      Object.keys(DATASETS).forEach(function (ds) {
        var cols = dsColumns[ds] || [];
        var byKey = {};
        cols.forEach(function (c) { if (!byKey[nameKey(c)]) byKey[nameKey(c)] = c; });
        var tries = [f.use || f.label].concat(f.names || []);
        f.cols[ds] = null;
        for (var i = 0; i < tries.length; i++) if (byKey[nameKey(tries[i])]) { f.cols[ds] = byKey[nameKey(tries[i])]; break; }
      });
      f.col = f.cols.po || f.cols.so || null;
    });
    fieldsResolved = true;
    Object.keys(DATASETS).forEach(function (ds) {
      if (dsColumns[ds]) console.log('[Fill Rate Recap] ' + DATASETS[ds].alias + ': months by ' + (fieldOf(ds, DATE_FIELD[ds]) || '(no ' + FIELDS[DATE_FIELD[ds]].label + ' field found)'));
    });
    showFieldNotice();
  });
}

function showFieldNotice() {
  var lines = [];
  Object.keys(DATASETS).forEach(function (ds) {
    if (!dsColumns[ds]) { lines.push('<b>' + DATASETS[ds].label + ' dataset couldn\'t be read</b> (alias "' + DATASETS[ds].alias + '" in manifest.json); its tables stay empty.'); return; }
    var needed = VIEWS.filter(function (v) { return v.ds === ds; }).reduce(function (all, v) {
      return all.concat(v.dims, [MEASURES[ds].num, MEASURES[ds].den]);
    }, [DATE_FIELD[ds]]);
    var missing = needed.filter(function (k, i, a) { return a.indexOf(k) === i && !fieldOf(ds, k); }).map(function (k) { return FIELDS[k].label; });
    if (missing.length) lines.push('<b>' + DATASETS[ds].label + ' data:</b> no field found for ' + missing.join(', ') + '. Tables that need it show "–".');
    TABLE_FILTERS.filter(function (tf) { return tf.ds === ds && !fieldOf(ds, tf.field); }).forEach(function (tf) {
      lines.push('<b>Table filter not applied:</b> ' + esc(tf.label) + ' (no ' + esc(FIELDS[tf.field].label) + ' field in the ' + DATASETS[ds].label.toLowerCase() + ' data). Rows it should remove are still counted.');
    });
  });
  var el = $('#field-notice');
  el.hidden = !lines.length;
  el.innerHTML = lines.join('<br>');
}


var PERIOD_MONTHS = 10;
var DEFAULT_PERIOD = [-1];
var period = DEFAULT_PERIOD.slice();
var periodAnchor = -1;

var LAST_YEAR = curY - 1;
var YEAR_FROM = -(curM + 12), YEAR_TO = -(curM + 1);

function lastYearMonths() {
  var out = [];
  for (var o = YEAR_FROM; o <= YEAR_TO; o++) out.push(o);
  return out;
}

function hasLastYear(p) {
  return lastYearMonths().every(function (o) { return p.indexOf(o) !== -1; });
}

var SERIES_FROM = Math.min(-13, YEAR_FROM);

function monthStart(offset) {
  return new Date(curY, curM + offset, 1);
}

function isoDay(d) {
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-01';
}

function sortedMonths(p) {
  return p.slice().sort(function (x, y) { return x - y; });
}

function isContiguous(p) {
  var s = sortedMonths(p);
  return s[s.length - 1] - s[0] === s.length - 1;
}

function monthRuns(p) {
  var runs = [];
  sortedMonths(p).forEach(function (o) {
    var last = runs[runs.length - 1];
    if (last && o === last[last.length - 1] + 1) last.push(o); else runs.push([o]);
  });
  return runs;
}

function monthName(o, full, withYear) {
  var d = monthStart(o);
  return (full ? FULL_MONTHS[d.getMonth()] : MONTH_NAMES[d.getMonth()]) + (withYear ? ' ' + d.getFullYear() : '');
}

function periodLabel(p, short) {
  if (!Array.isArray(p)) p = [p];
  var s = sortedMonths(p);
  if (s.length === 1) return monthName(s[0], !short, true);
  var oneYear = monthStart(s[0]).getFullYear() === monthStart(s[s.length - 1]).getFullYear();
  var runs = monthRuns(s);
  return runs.map(function (r, i) {
    var lastRun = i === runs.length - 1;
    if (r.length === 12 && monthStart(r[0]).getMonth() === 0) return String(monthStart(r[0]).getFullYear());
    var yr = function (o) { return !oneYear || (lastRun && o === r[r.length - 1]); };
    if (r.length === 1) return monthName(r[0], false, yr(r[0]) && (!oneYear || lastRun));
    var from = r[0], to = r[r.length - 1];
    var split = monthStart(from).getFullYear() !== monthStart(to).getFullYear();
    return monthName(from, false, split || !oneYear) + ' – ' + monthName(to, false, split || !oneYear || lastRun);
  }).join(', ');
}

function dateClause(ds, p) {
  var col = fieldOf(ds, DATE_FIELD[ds]);
  if (!col) return null;
  var range = function (from, to) {
    return q(col) + " >= '" + isoDay(from) + "' AND " + q(col) + " < '" + isoDay(to) + "'";
  };
  if (p && p.from) return range(p.from, p.to);
  var parts = monthRuns(p).map(function (r) { return range(monthStart(r[0]), monthStart(r[r.length - 1] + 1)); });
  return parts.length === 1 ? parts[0] : '(' + parts.map(function (x) { return '(' + x + ')'; }).join(' OR ') + ')';
}

function renderPeriodBar() {
  updateMonthsOff();
  var html = '<span class="fr-period-label">Months</span><div class="fr-period-pills" role="group" aria-label="Months (pick one or more)">';
  var yearOn = !customRange && hasLastYear(period);
  html += '<button type="button" class="fr-pill fr-pill-year' + (yearOn ? ' on' : '') + '" data-year="1" aria-pressed="' + yearOn + '" title="' +
    esc('All of ' + LAST_YEAR + ' (Jan – Dec)' + (yearOn ? ' · click to take it out' : ' · click to add it')) + '">' + LAST_YEAR + '</button>';
  for (var o = -(PERIOD_MONTHS - 1); o <= 0; o++) {
    var d = monthStart(o);
    var on = !customRange && period.indexOf(o) !== -1;
    var text = MONTH_NAMES[d.getMonth()] + (d.getFullYear() !== curY ? " '" + String(d.getFullYear()).slice(2) : '');
    html += '<button type="button" class="fr-pill' + (on ? ' on' : '') + (o === 0 ? ' current' : '') +
      '" data-period="' + o + '" aria-pressed="' + on + '" title="' + esc(monthName(o, true, true) + (o === 0 ? ' (this month, so far)' : '') +
      (on ? ' · click to take it out' : ' · click to add it') + ' · Shift+click for a range') + '">' + esc(text) + '</button>';
  }
  html += '</div><span class="fr-period-now">' + (customRange ? 'Using the custom range below' : esc(periodLabel(period)) +
    (period.length > 1 ? ' · ' + period.length + ' months' : '') + (period.indexOf(0) !== -1 ? ' · month to date' : '')) + '</span>';
  $('#fr-period').innerHTML = html;
}

function isDefaultPeriod() {
  return !customRange && sortedMonths(period).join() === sortedMonths(DEFAULT_PERIOD).join();
}

var customRange = null;
var customDraft = { from: '', to: '' };

function addDaysIso(iso, n) {
  var p = iso.split('-');
  var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + n);
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

function prettyIso(iso) {
  var p = iso.split('-');
  return MONTH_NAMES[Number(p[1]) - 1] + ' ' + Number(p[2]) + ', ' + p[0];
}

function customStarted() {
  return !!(customRange || customDraft.from || customDraft.to);
}

function updateMonthsOff() {
  var bar = $('#fr-period');
  if (bar) bar.classList.toggle('is-off', customStarted());
}

function updateCustomButtons() {
  var bad = customDraft.from && customDraft.to && customDraft.from > customDraft.to;
  var ready = customDraft.from && customDraft.to && !bad &&
    !(customRange && customRange.from === customDraft.from && customRange.to === customDraft.to);
  var apply = $('#fr-custom [data-custom="apply"]'), clear = $('#fr-custom [data-custom="clear"]');
  if (apply) apply.disabled = !ready;
  if (clear) clear.disabled = !customStarted();
  var note = $('#fr-custom .fr-custom-note');
  if (note && !customRange) {
    note.textContent = bad ? 'From is after To.' : customStarted() ? 'Pick both dates, then Apply (the months are set aside)' : 'Pick From and To dates (both included), then Apply';
    note.classList.toggle('warn', !!bad);
  }
  updateMonthsOff();
}

function customLabel() {
  return prettyIso(customRange.from) + ' – ' + prettyIso(customRange.to);
}

function currentPeriodLabel() {
  return customRange ? customLabel() : periodLabel(period);
}

function periodClause(ds) {
  if (!customRange) return dateClause(ds, period);
  var col = fieldOf(ds, DATE_FIELD[ds]);
  if (!col) return null;
  return q(col) + " >= '" + customRange.from + "' AND " + q(col) + " < '" + addDaysIso(customRange.to, 1) + "'";
}

function renderCustomBar() {
  var el = $('#fr-custom');
  if (!el) return;
  var d = customRange || customDraft;
  var bad = customDraft.from && customDraft.to && customDraft.from > customDraft.to;
  var ready = customDraft.from && customDraft.to && !bad &&
    !(customRange && customRange.from === customDraft.from && customRange.to === customDraft.to);
  el.className = 'fr-period fr-custom' + (customRange ? ' on' : '');
  el.innerHTML = '<span class="fr-period-label">Custom range</span>' +
    '<label class="fr-custom-field"><span>From</span><input type="date" id="fr-custom-from" value="' + esc(customDraft.from) + '"></label>' +
    '<label class="fr-custom-field"><span>To</span><input type="date" id="fr-custom-to" value="' + esc(customDraft.to) + '"></label>' +
    '<button type="button" class="fr-custom-btn apply" data-custom="apply"' + (ready ? '' : ' disabled') + '>Apply</button>' +
    '<button type="button" class="fr-custom-btn" data-custom="clear"' + (customRange || customDraft.from || customDraft.to ? '' : ' disabled') + '>Clear</button>' +
    '<span class="fr-period-now fr-custom-note' + (bad ? ' warn' : '') + '">' +
      esc(bad ? 'From is after To.' : customRange ? customLabel() + ' · in use (instead of the months)' : customStarted() ? 'Pick both dates, then Apply (the months are set aside)' : 'Pick From and To dates (both included), then Apply') +
    '</span>';
  updateMonthsOff();
}


function whereFor(ds, skipId, noPeriod, extra) {
  var parts = tableFilterParts(ds);
  FILTERS.forEach(function (f) {
    if (f.id === skipId || !f.cols || !f.cols[ds]) return;
    var vals = Object.keys(selected[f.id]);
    if (vals.length) parts.push(f.fixed ? fixedListClause(f, ds, vals) : inClause(q(f.cols[ds]), vals));
  });
  if (!noPeriod) {
    var dc = periodClause(ds);
    if (dc) parts.push(dc);
  }
  if (extra) parts = parts.concat(extra);
  return parts.length ? ' WHERE ' + parts.join(' AND ') : '';
}

function optionDs(f) {
  var ds = activeView().ds;
  if (f.cols && f.cols[ds]) return ds;
  return f.cols && f.cols.po ? 'po' : 'so';
}

function optionKey(f) {
  var ds = optionDs(f);
  return ds + whereFor(ds, f.id, true);
}

function loadOptions(f) {
  if (!f.col) return Promise.reject(new Error('No "' + f.label + '" field in the datasets'));
  var ds = optionDs(f);
  var key = optionKey(f);
  var cached = optionCache[f.id];
  if (cached && cached.key === key) return Promise.resolve(cached.values);
  if (f.fixed) {
    var list = window[f.fixed].slice().sort(collator.compare);
    optionCache[f.id] = { key: key, values: list };
    return Promise.resolve(list);
  }
  var col = q(f.cols[ds]);
  var sql = 'SELECT ' + col + ' AS c0 FROM ' + DATASETS[ds].alias + whereFor(ds, f.id, true) + ' GROUP BY ' + col;
  return runSql(ds, sql).then(function (rows) {
    var seen = {};
    rows.forEach(function (r) {
      var v = toText(r[0]);
      seen[v.trim() === '' ? '' : v] = true;
    });
    var values = Object.keys(seen).sort(function (a, b) {
      if (a === '') return 1;
      if (b === '') return -1;
      return collator.compare(a, b);
    });
    optionCache[f.id] = { key: key, values: values };
    return values;
  });
}


var pctFmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function fillOf(num, den, ds) {
  num = Number(num) || 0;
  den = Number(den) || 0;
  if (den > 0) return num / den;
  return ds && MEASURES[ds].zeroIfNone ? 0 : null;
}

function band(fr) {
  if (fr === null) return 'none';
  var shown = Math.round(fr * 1000) / 1000;
  return shown >= FR_GOOD - 1e-9 ? 'good' : shown > FR_WARN + 1e-9 ? 'warn' : 'poor';
}

function pctText(fr) {
  return fr === null ? '–' : pctFmt.format(fr * 100) + '%';
}

function fillCell(fr) {
  var w = fr === null ? 0 : Math.max(2, Math.min(100, fr * 100));
  return '<div class="fr-fill ' + band(fr) + '"><span class="fr-fill-pct">' + pctText(fr) + '</span>' +
    '<span class="fr-fill-track"><span style="width:' + w.toFixed(1) + '%"></span></span></div>';
}

function qtyText(n) {
  return n === null || n === undefined || isNaN(Number(n)) ? '–' : fmt.format(Number(n));
}


var CARDS = [
  { id: 'po', title: 'Purchase Fill Rate', ds: 'po', view: 'purchase', sub: 'received' },
  { id: 'so', title: 'Sales Order Fill Rate', ds: 'so', view: 'soSupplier', sub: 'invoiced' },
  { id: 'import', title: 'Import Warehouse', ds: 'so', view: 'impdom', impdom: 'import', sub: 'invoiced' },
  { id: 'domestic', title: 'Domestic Warehouse', ds: 'so', view: 'impdom', impdom: 'domestic', sub: 'invoiced' }
];

var series = { po: null, so: null, impdom: null };
var seriesKey = '';

function ym(d) {
  return d.getFullYear() * 100 + (d.getMonth() + 1);
}

function seriesSql(ds, withImpdom) {
  var m = MEASURES[ds];
  var dc = q(fieldOf(ds, DATE_FIELD[ds]));
  var range = { from: monthStart(SERIES_FROM), to: monthStart(1) };
  var imp = withImpdom ? q(fieldOf(ds, 'impdom')) : null;
  return 'SELECT ' + (imp ? imp + ' AS k, ' : '') + 'YEAR(' + dc + ') AS y, MONTH(' + dc + ') AS mo, SUM(' + q(fieldOf(ds, m.num)) + ') AS n, SUM(' + q(fieldOf(ds, m.den)) + ') AS d' +
    ' FROM ' + DATASETS[ds].alias + whereFor(ds, null, true, [dateClause(ds, range)]) +
    ' GROUP BY ' + (imp ? imp + ', ' : '') + 'YEAR(' + dc + '), MONTH(' + dc + ')';
}

function canMeasure(ds) {
  var m = MEASURES[ds];
  return !!(dsColumns[ds] && fieldOf(ds, DATE_FIELD[ds]) && fieldOf(ds, m.num) && fieldOf(ds, m.den));
}

function loadSeries() {
  var key = whereFor('po', null, true) + '|' + whereFor('so', null, true);
  if (key === seriesKey && series.po !== null) return Promise.resolve();
  seriesKey = key;
  function toMap(rows, keyed) {
    var out = {};
    rows.forEach(function (r) {
      var off = keyed ? 1 : 0;
      var k = Number(r[off]) * 100 + Number(r[off + 1]);
      var bucket = out;
      if (keyed) {
        var name = toText(r[0]).trim().toLowerCase();
        bucket = out[name] = out[name] || {};
      }
      var cur = bucket[k] || { n: 0, d: 0 };
      cur.n += Number(r[off + 2]) || 0;
      cur.d += Number(r[off + 3]) || 0;
      bucket[k] = cur;
    });
    return out;
  }
  var jobs = [];
  jobs.push(canMeasure('po') ? runSql('po', seriesSql('po')).then(function (r) { series.po = toMap(r); }) : Promise.resolve(series.po = {}));
  jobs.push(canMeasure('so') ? runSql('so', seriesSql('so')).then(function (r) { series.so = toMap(r); }) : Promise.resolve(series.so = {}));
  jobs.push(canMeasure('so') && fieldOf('so', 'impdom') ? runSql('so', seriesSql('so', true)).then(function (r) { series.impdom = toMap(r, true); }) : Promise.resolve(series.impdom = {}));
  return Promise.all(jobs);
}

var customTotals = null, customTotalsKey = '';

function loadCustomTotals() {
  if (!customRange) { customTotals = null; customTotalsKey = ''; return Promise.resolve(); }
  var key = whereFor('po', null) + '|' + whereFor('so', null);
  if (key === customTotalsKey && customTotals) return Promise.resolve();
  customTotalsKey = key;
  var out = { po: { n: 0, d: 0 }, so: { n: 0, d: 0 }, impdom: {} };
  function sums(ds, imp) {
    var m = MEASURES[ds];
    var k = imp ? q(fieldOf(ds, 'impdom')) : null;
    return 'SELECT ' + (k ? k + ' AS k, ' : '') + 'SUM(' + q(fieldOf(ds, m.num)) + ') AS n, SUM(' + q(fieldOf(ds, m.den)) + ') AS d FROM ' +
      DATASETS[ds].alias + whereFor(ds, null) + (k ? ' GROUP BY ' + k : '');
  }
  var jobs = [];
  ['po', 'so'].forEach(function (ds) {
    if (canMeasure(ds)) jobs.push(runSql(ds, sums(ds)).then(function (r) { out[ds] = { n: Number(r[0] && r[0][0]) || 0, d: Number(r[0] && r[0][1]) || 0 }; }));
  });
  if (canMeasure('so') && fieldOf('so', 'impdom')) {
    jobs.push(runSql('so', sums('so', true)).then(function (r) {
      r.forEach(function (row) {
        var name = toText(row[0]).trim().toLowerCase();
        var cur = out.impdom[name] || { n: 0, d: 0 };
        cur.n += Number(row[1]) || 0;
        cur.d += Number(row[2]) || 0;
        out.impdom[name] = cur;
      });
    }));
  }
  return Promise.all(jobs).then(function () { customTotals = out; });
}

function customCardTotal(card) {
  if (!customTotals) return { n: 0, d: 0 };
  if (!card.impdom) return customTotals[card.ds];
  var t = { n: 0, d: 0 };
  Object.keys(customTotals.impdom).forEach(function (k) {
    if (k.indexOf(card.impdom) === 0) { t.n += customTotals.impdom[k].n; t.d += customTotals.impdom[k].d; }
  });
  return t;
}

function renderBadBar() {
  var el = $('#fr-bad');
  if (!el) return;
  var pct = function (x) { return Math.round(x * 100) + '%'; };
  el.innerHTML = '<span class="fr-period-label">Bad fill rate</span>' +
    '<div class="fr-bad-pills" role="radiogroup" aria-label="Bad fill rate">' + BAD_OPTIONS.map(function (x) {
      var on = Math.abs(x - FR_WARN) < 1e-9;
      return '<button type="button" role="radio" class="fr-bad-pill' + (on ? ' on' : '') + '" data-bad="' + x + '" aria-checked="' + on + '">' + pct(x) + ' or below</button>';
    }).join('') + '</div>' +
    '<span class="fr-bad-legend">' +
      '<span class="fr-key poor"><i></i>' + pct(FR_WARN) + ' or below</span>' +
      '<span class="fr-key warn"><i></i>Above ' + pct(FR_WARN) + ' to under ' + pct(FR_GOOD) + '</span>' +
      '<span class="fr-key good"><i></i>' + pct(FR_GOOD) + ' and up</span>' +
    '</span>';
}

function setBadFill(x) {
  if (Math.abs(x - FR_WARN) < 1e-9) return;
  FR_WARN = x;
  POOR.maxFill = x;
  delete viewData.poor;
  renderBadBar();
  updateFilterLabels();
  renderCards(false);
  showActive();
}

function cardMap(card) {
  if (card.impdom) {
    var all = series.impdom || {};
    var hit = Object.keys(all).filter(function (k) { return k.indexOf(card.impdom) === 0; });
    var merged = {};
    hit.forEach(function (k) {
      Object.keys(all[k]).forEach(function (m) {
        var cur = merged[m] || { n: 0, d: 0 };
        cur.n += all[k][m].n;
        cur.d += all[k][m].d;
        merged[m] = cur;
      });
    });
    return merged;
  }
  return series[card.ds] || {};
}

function sumMonths(map, offsets) {
  var t = { n: 0, d: 0 };
  offsets.forEach(function (o) {
    var v = map[ym(monthStart(o))];
    if (v) { t.n += v.n; t.d += v.d; }
  });
  return t;
}

function periodOffsets(p) {
  return sortedMonths(p);
}

function priorOffsets(p) {
  if (!isContiguous(p)) return null;
  var s = sortedMonths(p), out = [];
  for (var o = s[0] - s.length; o < s[0]; o++) out.push(o);
  return out[0] >= SERIES_FROM ? out : null;
}

function sparkline(map, cls, ds) {
  var pts = sparkPoints(map, ds);
  var vals = pts.filter(function (v) { return v !== null; });
  if (vals.length < 2) return '<div class="fr-spark empty">Not enough months to chart</div>';
  var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
  if (hi - lo < 0.02) { lo -= 0.01; hi += 0.01; }
  var W = 160, H = 38, P = 3;
  var coords = [];
  pts.forEach(function (v, i) {
    if (v === null) return;
    coords.push([P + i * (W - 2 * P) / 11, H - P - (v - lo) / (hi - lo) * (H - 2 * P), i]);
  });
  var line = coords.map(function (c, i) { return (i ? 'L' : 'M') + c[0].toFixed(1) + ' ' + c[1].toFixed(1); }).join(' ');
  var area = line + ' L' + coords[coords.length - 1][0].toFixed(1) + ' ' + H + ' L' + coords[0][0].toFixed(1) + ' ' + H + ' Z';
  var dots = customRange ? [] : coords.filter(function (c) { return period.indexOf(c[2] - 11) !== -1; });
  return '<svg class="fr-spark ' + cls + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="area" d="' + area + '"/><path class="line" d="' + line + '"/>' +
    dots.map(function (dot) { return '<circle cx="' + dot[0].toFixed(1) + '" cy="' + dot[1].toFixed(1) + '" r="3.2"/>'; }).join('') + '</svg>';
}

function sparkPoints(map, ds) {
  var pts = [];
  for (var o = -11; o <= 0; o++) {
    var v = map[ym(monthStart(o))];
    pts.push(v ? fillOf(v.n, v.d, ds) : null);
  }
  return pts;
}

function cardStats(c) {
  var map = cardMap(c);
  var t = customRange ? customCardTotal(c) : sumMonths(map, periodOffsets(period));
  var fr = fillOf(t.n, t.d, c.ds);
  var out = { map: map, t: t, fr: fr, pts: null, vs: '' };
  var prior = customRange ? null : priorOffsets(period);
  if (prior) {
    var prev = sumMonths(map, prior);
    var pf = fillOf(prev.n, prev.d, c.ds);
    if (fr !== null && pf !== null) {
      out.pts = (fr - pf) * 100;
      out.vs = prior.length === 1 ? MONTH_NAMES[monthStart(prior[0]).getMonth()] : 'prior ' + prior.length + ' mo';
    }
  }
  return out;
}

function cardUsable(c) {
  return !!(canMeasure(c.ds) && (!c.impdom || fieldOf(c.ds, 'impdom')));
}

var cardsLoading = true;

function renderCards(loading) {
  cardsLoading = !!loading;
  $('#fr-kpis').innerHTML = CARDS.map(function (c) {
    var usable = cardUsable(c);
    if (loading || !usable) {
      return '<button type="button" class="fr-card' + (loading ? ' loading' : ' off') + '" data-card="' + c.id + '">' +
        '<span class="fr-card-title">' + esc(c.title) + '</span>' +
        '<span class="fr-card-value">' + (loading ? '<i class="fr-shimmer"></i>' : '–') + '</span>' +
        '<span class="fr-card-sub">' + (loading ? '&nbsp;' : 'Fields not found in the dataset') + '</span></button>';
    }
    var st = cardStats(c);
    var map = st.map, t = st.t, fr = st.fr;
    var delta = '';
    if (st.pts !== null) {
      var pts = st.pts;
      var dir = Math.abs(pts) < 0.05 ? 'flat' : pts > 0 ? 'up' : 'down';
      delta = '<span class="fr-delta ' + dir + '">' + (dir === 'up' ? '▲' : dir === 'down' ? '▼' : '■') + ' ' +
        pctFmt.format(Math.abs(pts)) + ' pts <em>vs ' + esc(st.vs) + '</em></span>';
    }
    return '<button type="button" class="fr-card ' + band(fr) + '" data-card="' + c.id + '" title="Open the ' + esc(c.title.replace(' Fill Rate', '')) + ' table">' +
      '<span class="fr-card-title">' + esc(c.title) + '</span>' +
      '<span class="fr-card-row"><span class="fr-card-value">' + pctText(fr) + '</span>' + delta + '</span>' +
      '<span class="fr-card-sub">' + qtyText(t.n) + ' ' + c.sub + ' of ' + qtyText(t.d) + ' ordered</span>' +
      sparkline(map, band(fr), c.ds) +
    '</button>';
  }).join('');
}


var ITEM_LEVEL = { key: 'item', cols: ['item', 'itemDesc'], noun: 'item', name: 'Item' };
var VIEWS = [
  { id: 'purchase', tab: 'purchase', toggle: 'Program', ds: 'po', title: 'Purchase Fill Rate by Month', dims: ['program', 'supplier'],
    levels: [{ key: 'program', noun: 'program' }, { key: 'supplier', noun: 'supplier' }, ITEM_LEVEL],
    drilldown: true, qty: 'num', qtyLabel: 'Received Qty' },
  { id: 'soSupplier', tab: 'so', toggle: 'Supplier', ds: 'so', title: 'Supplier Sales Order Fill Rate by Month', dims: ['bu', 'program', 'supplier'],
    levels: [{ key: 'bu', noun: 'business unit' }, { key: 'program', noun: 'program' }, { key: 'supplier', noun: 'supplier' }, ITEM_LEVEL],
    drilldown: true, qty: 'den', qtyLabel: 'Ordered Qty' },
  { id: 'soProgram', tab: 'so', toggle: 'Program', ds: 'so', title: 'Program Sales Order Fill Rate by Month', dims: ['bu', 'program'],
    levels: [{ key: 'bu', noun: 'business unit' }, { key: 'program', noun: 'program' }, ITEM_LEVEL],
    drilldown: true, qty: 'den', qtyLabel: 'Ordered Qty' },
  { id: 'soMember', tab: 'so', toggle: 'Member', ds: 'so', title: 'Member Sales Order Fill Rate by Month', dims: ['parentMember'],
    levels: [{ key: 'parentMember', noun: 'member', name: 'Member' }, { key: 'program', noun: 'program' }, ITEM_LEVEL],
    drilldown: true, qty: 'den', qtyLabel: 'Ordered Qty', headers: { parentMember: 'Member' },
    notIn: { field: 'parentMember', values: ['ABC Distributing, LLC', 'ABC Donations', 'Member AC'] } },
  { id: 'impdom', ds: 'so', title: 'Import vs Domestic Warehouse Fill Rates by Month', dims: ['impdom'],
    levels: [{ key: 'impdom', noun: 'warehouse type', name: 'Import / Domestic' }, { key: 'program', noun: 'program' }, { key: 'supplier', noun: 'supplier' }, ITEM_LEVEL],
    drilldown: true, qty: 'den', qtyLabel: 'Ordered Qty' },
  { id: 'poor', ds: 'so', title: 'Poor Item Fill Rate from the main DC by Month', dims: ['bu', 'program', 'item', 'itemDesc'],
    levels: [{ key: 'bu', noun: 'business unit' }, { key: 'program', noun: 'program' }, ITEM_LEVEL],
    drilldown: true, qty: 'den', qtyLabel: 'Ordered Qty', poor: true }
];

var POOR = {
  fixed: [{ field: 'orderClass', values: ['Warehouse'] }],
  minOrdered: 100,
  maxFill: DEFAULT_BAD
};

function poorParts() {
  return POOR.fixed.filter(function (f) { return fieldOf('so', f.field); }).map(function (f) {
    return q(fieldOf('so', f.field)) + ' IN (' + f.values.map(sqlString).join(', ') + ')';
  });
}

function notInParts(v) {
  if (!v.notIn || !fieldOf(v.ds, v.notIn.field)) return null;
  var c = q(fieldOf(v.ds, v.notIn.field));
  return ['(' + c + ' IS NULL OR LOWER(TRIM(' + c + ')) NOT IN (' + v.notIn.values.map(function (x) { return sqlString(x.toLowerCase()); }).join(', ') + '))'];
}

function isPoorRow(r) {
  var fr = fillOf(r.n, r.d, 'so');
  return r.d >= POOR.minOrdered && fr !== null && Math.round(fr * 1000) / 1000 <= POOR.maxFill + 1e-9;
}

var TABS = [
  { id: 'purchase', label: 'Purchase Fill Rate', icon: 'M3 7h18l-2 11H5L3 7zm5 0V5a4 4 0 0 1 8 0v2' },
  { id: 'so', label: 'Sales Order Fill Rate', icon: 'M4 5h16v4H4zM4 11h10v4H4zM4 17h13v2H4z' },
  { id: 'impdom', label: 'Import vs Domestic', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm-9 9h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z' },
  { id: 'poor', label: 'Poor Items · the main DC', icon: 'M12 3 2 20h20L12 3zm0 6v5m0 3v.5' }
];

var activeTab = 'purchase';
var tabView = { purchase: 'purchase', so: 'soSupplier' };
var viewData = {};
var viewSort = { poor: { key: 'fill', dir: 1 } };
var openGroups = {};
var openSubs = {};
var openDrill = {};
var drillData = {};
var drillOpen = {};
var loadSeqFR = 0;

try { activeTab = window.localStorage.getItem('fr-tab') || activeTab; } catch (e) {  }
try {
  var savedViews = JSON.parse(window.localStorage.getItem('fr-tab-views') || '{}');
  Object.keys(tabView).forEach(function (k) { if (savedViews[k]) tabView[k] = savedViews[k]; });
  if (!savedViews.so && window.localStorage.getItem('fr-so-view')) tabView.so = window.localStorage.getItem('fr-so-view');
} catch (e) {  }
if (/^so[A-Z]/.test(activeTab)) { tabView.so = activeTab; activeTab = 'so'; }
if (!TABS.some(function (t) { return t.id === activeTab && !t.soon; })) activeTab = 'purchase';
Object.keys(tabView).forEach(function (k) {
  var first = VIEWS.filter(function (v) { return v.tab === k; })[0];
  if (!VIEWS.some(function (v) { return v.id === tabView[k] && v.tab === k; })) tabView[k] = first.id;
});

function saveTabViews() {
  try { window.localStorage.setItem('fr-tab-views', JSON.stringify(tabView)); } catch (e) {  }
}

function viewById(id) {
  return VIEWS.filter(function (v) { return v.id === id; })[0];
}

function activeView() {
  if (tabView[activeTab]) return viewById(tabView[activeTab]);
  return viewById(activeTab) || viewById('purchase');
}

function headerOf(v, k) {
  return (v.headers && v.headers[k]) || FIELDS[k].label;
}

function canLoad(v) {
  return canMeasure(v.ds) && v.dims.every(function (k) { return fieldOf(v.ds, k); });
}

function viewSql(v, extra, dims) {
  var m = MEASURES[v.ds];
  dims = dims || v.dims;
  var cols = dims.map(function (k) { return q(fieldOf(v.ds, k)); });
  return 'SELECT ' + cols.join(', ') + ', SUM(' + q(fieldOf(v.ds, m.num)) + ') AS n, SUM(' + q(fieldOf(v.ds, m.den)) + ') AS d' +
    ' FROM ' + DATASETS[v.ds].alias + whereFor(v.ds, null, false, extra) + ' GROUP BY ' + cols.join(', ') + ' LIMIT 50000';
}

function toRows(rows, nd) {
  return rows.map(function (r) {
    var keys = r.slice(0, nd).map(function (x) { var s = toText(x).trim(); return s === '' ? '(Blank)' : s; });
    return { keys: keys, n: Number(r[nd]) || 0, d: Number(r[nd + 1]) || 0 };
  });
}

function loadDims(v) {
  if (!v.drilldown) return v.dims;
  var out = [];
  drillLevels(v).forEach(function (lv) { lv.cols.forEach(function (k) { if (out.indexOf(k) === -1) out.push(k); }); });
  v.dims.forEach(function (k) { if (out.indexOf(k) === -1 && fieldOf(v.ds, k)) out.push(k); });
  return out;
}

function loadView(v) {
  var key = whereFor(v.ds, null, false);
  if (viewData[v.id] && viewData[v.id].key === key) return Promise.resolve(viewData[v.id]);
  var dims = loadDims(v);
  return runSql(v.ds, viewSql(v, v.poor ? poorParts() : notInParts(v), dims)).then(function (rows) {
    var list = toRows(rows, dims.length);
    if (v.poor) list = list.filter(isPoorRow);
    viewData[v.id] = { key: key, rows: list };
    return viewData[v.id];
  });
}

function sortValue(row, v, key) {
  if (key === 'fill') return fillOf(row.n, row.d, v.ds);
  if (key === 'qty') return v.qty === 'num' ? row.n : row.d;
  return null;
}

function compareRows(a, b, v, sort, labelIdx) {
  if (sort.key === 'label') return collator.compare(a.keys[labelIdx], b.keys[labelIdx]) * sort.dir;
  var x = sortValue(a, v, sort.key), y = sortValue(b, v, sort.key);
  if (x === null && y === null) return 0;
  if (x === null) return 1;
  if (y === null) return -1;
  return (x - y) * sort.dir;
}

function arrange(v, rows) {
  var sort = viewSort[v.id] || { key: 'label', dir: 1 };
  if (!v.group) {
    var last = v.dims.length - 1;
    return { flat: rows.slice().sort(function (a, b) {
      var c = compareRows(a, b, v, sort, last);
      if (c || sort.key === 'label') return c;
      return collator.compare(a.keys.join('|'), b.keys.join('|'));
    }) };
  }
  var gi = v.dims.indexOf(v.group);
  var groups = {};
  rows.forEach(function (r) {
    var g = groups[r.keys[gi]] = groups[r.keys[gi]] || { name: r.keys[gi], keys: [r.keys[gi]], n: 0, d: 0, rows: [] };
    g.n += r.n;
    g.d += r.d;
    g.rows.push(r);
  });
  var list = Object.keys(groups).map(function (k) { return groups[k]; });
  list.sort(function (a, b) {
    return compareRows(a, b, v, sort, 0) || collator.compare(a.name, b.name);
  });
  var childLabel = v.dims.length - 1;
  list.forEach(function (g) {
    g.rows.sort(function (a, b) {
      return compareRows(a, b, v, sort, childLabel) || collator.compare(a.keys.join('|'), b.keys.join('|'));
    });
    if (!v.group2) return;
    var si = v.dims.indexOf(v.group2);
    var subs = {};
    g.rows.forEach(function (r) {
      var s = subs[r.keys[si]] = subs[r.keys[si]] || { name: r.keys[si], keys: [r.keys[si]], n: 0, d: 0, rows: [] };
      s.n += r.n;
      s.d += r.d;
      s.rows.push(r);
    });
    g.subs = Object.keys(subs).map(function (k) { return subs[k]; }).sort(function (a, b) {
      return compareRows(a, b, v, sort, 0) || collator.compare(a.name, b.name);
    });
  });
  return { groups: list };
}

function sortHead(v, key, label, cls) {
  var sort = viewSort[v.id] || { key: 'label', dir: 1 };
  var on = sort.key === key;
  return '<th class="' + cls + (on ? ' sorted' : '') + '"><button type="button" class="fr-sort" data-sort="' + key + '" title="Sort by ' + esc(label) + '">' +
    esc(label) + '<span class="fr-sort-arrow">' + (on ? (sort.dir === 1 ? '▲' : '▼') : '↕') + '</span></button></th>';
}

function tableHead(v) {
  var cells = v.dims.map(function (k, i) {
    return i === v.dims.length - 1 ? sortHead(v, 'label', headerOf(v, k), 'fr-text') : '<th class="fr-text">' + esc(headerOf(v, k)) + '</th>';
  });
  if (v.drill) cells[0] = '<th class="fr-text">' + esc(headerOf(v, v.dims[0])) + '</th>';
  cells.push(sortHead(v, 'fill', 'Fill Rate %', 'fr-num fr-fill-col'));
  cells.push(sortHead(v, 'qty', v.qtyLabel, 'fr-num'));
  return '<thead><tr>' + cells.join('') + '</tr></thead>';
}

function qtyOf(v, r) {
  return v.qty === 'num' ? r.n : r.d;
}

var drillPath = {};

function drillLevels(v) {
  var has = function (k) { return !fieldsResolved || !!fieldOf(v.ds, k); };
  return v.levels.filter(function (lv) { return has(lv.key); }).map(function (lv) {
    return { key: lv.key, noun: lv.noun, name: lv.name, cols: (lv.cols || [lv.key]).filter(has) };
  });
}

function levelName(v, lv) {
  return lv.name || headerOf(v, lv.key);
}

function plural(noun) {
  return /y$/.test(noun) && !/ay$/.test(noun) ? noun.slice(0, -1) + 'ies' : noun + 's';
}

function drillRowsOf(v) {
  var data = viewData[v.id];
  var path = drillPath[v.id] || [];
  var levels = drillLevels(v);
  var dims = loadDims(v);
  var level = levels[Math.min(path.length, levels.length - 1)];
  var idx = level.cols.map(function (k) { return dims.indexOf(k); });
  var nextIdx = levels[path.length + 1] ? dims.indexOf(levels[path.length + 1].key) : -1;
  var groups = {}, total = { n: 0, d: 0 };
  data.rows.forEach(function (r) {
    for (var i = 0; i < path.length; i++) if (r.keys[dims.indexOf(levels[i].key)] !== path[i]) return;
    total.n += r.n;
    total.d += r.d;
    var vals = idx.map(function (j) { return r.keys[j]; });
    var k = vals.join('\u0001');
    var g = groups[k] = groups[k] || { keys: vals, name: vals[0], n: 0, d: 0, kids: {} };
    g.n += r.n;
    g.d += r.d;
    if (nextIdx >= 0) g.kids[r.keys[nextIdx]] = true;
  });
  var sort = viewSort[v.id] || { key: 'label', dir: 1 };
  var list = Object.keys(groups).map(function (k) { return groups[k]; }).sort(function (a, b) {
    return compareRows(a, b, v, sort, 0) || collator.compare(a.keys.join('|'), b.keys.join('|'));
  });
  return { level: level, levels: levels, path: path, rows: list, total: total, canGoDeeper: path.length < levels.length - 1 };
}

function drillTrail(v) {
  var path = drillPath[v.id] || [];
  if (!v.drilldown) return '';
  var crumbs = ['<button type="button" class="fr-crumb' + (path.length ? '' : ' on') + '" data-crumb="0">All ' + esc(plural(drillLevels(v)[0].noun)) + '</button>'];
  path.forEach(function (p, i) {
    crumbs.push('<span class="fr-crumb-sep" aria-hidden="true">›</span><button type="button" class="fr-crumb' + (i === path.length - 1 ? ' on' : '') +
      '" data-crumb="' + (i + 1) + '" title="' + esc(p) + '">' + esc(p) + '</button>');
  });
  var levels = drillLevels(v);
  var steps = levels.map(function (lv, i) {
    var state = i < path.length ? 'done' : i === path.length ? 'now' : 'next';
    var label = '<span class="fr-step-n">' + (i + 1) + '</span>' + esc(levelName(v, lv));
    return (i ? '<span class="fr-step-sep" aria-hidden="true">›</span>' : '') +
      (state === 'done'
        ? '<button type="button" class="fr-step done" data-crumb="' + i + '" title="Back to the ' + esc(lv.noun) + ' list">' + label + '</button>'
        : '<span class="fr-step ' + state + '"' + (state === 'now' ? ' aria-current="step"' : '') + '>' + label + '</span>');
  }).join('');
  var next = levels[path.length + 1];
  var here = levels[Math.min(path.length, levels.length - 1)];
  var hint = next ? 'Click a ' + here.noun + ' to see its ' + plural(next.noun) : 'Lowest level: the ' + plural(here.noun);
  return '<div class="fr-steps" aria-label="Drill-down levels">' + steps + '<span class="fr-step-hint">' + esc(hint) + '</span></div>' +
    (!path.length ? '' : '<nav class="fr-trail" aria-label="Drill-down">' +
    (path.length ? '<button type="button" class="fr-back" data-crumb="' + (path.length - 1) + '" title="Back up one level">‹ Back</button>' : '') +
    crumbs.join('') + '</nav>');
}

function renderDrilldown(v) {
  var table = $('#fr-table');
  var d = drillRowsOf(v);
  if (d.path.length && !d.rows.length) { drillPath[v.id] = []; d = drillRowsOf(v); }
  var sort = viewSort[v.id] || { key: 'label', dir: 1 };
  var cols = d.level.cols;
  var head = '<thead><tr>' + cols.map(function (k, i) {
    return i === 0 ? sortHead(v, 'label', headerOf(v, k), 'fr-text') : '<th class="fr-text">' + esc(headerOf(v, k)) + '</th>';
  }).join('') + sortHead(v, 'fill', 'Fill Rate %', 'fr-num fr-fill-col') + sortHead(v, 'qty', v.qtyLabel, 'fr-num') + '</tr></thead>';
  var next = d.levels[d.path.length + 1];
  var where = d.path.length ? d.path[d.path.length - 1] : 'all ' + plural(d.levels[0].noun);
  var body = '<tr class="fr-drill-total"><td class="fr-text" colspan="' + cols.length + '">Total · ' + esc(where) + '</td>' +
    '<td class="fr-num">' + fillCell(fillOf(d.total.n, d.total.d, v.ds)) + '</td><td class="fr-num fr-strong">' + qtyText(qtyOf(v, d.total)) + '</td></tr>';
  d.rows.forEach(function (r) {
    var kids = Object.keys(r.kids).length;
    var deeper = d.canGoDeeper;
    body += '<tr class="' + (deeper ? 'fr-drill-down' : 'fr-drill-leaf') + '"' + (deeper ? ' data-drill-to="' + esc(r.name) + '" tabindex="0" title="Show the ' + esc(plural(next.noun)) + ' for ' + esc(r.name) + '"' : '') + '>' +
      r.keys.map(function (k, i) {
        return '<td class="fr-text' + (i === 0 && d.level.key === 'item' ? ' fr-mono' : '') + '">' +
          (i === 0 && deeper ? '<span class="fr-drill-name">' + esc(k) + '</span><span class="fr-count" title="' + kids + ' ' + (kids === 1 ? next.noun : plural(next.noun)) + '">' + kids + '</span><span class="fr-drill-go" aria-hidden="true">›</span>' : esc(k)) +
          '</td>';
      }).join('') +
      '<td class="fr-num">' + fillCell(fillOf(r.n, r.d, v.ds)) + '</td><td class="fr-num">' + qtyText(qtyOf(v, r)) + '</td></tr>';
  });
  if (!d.rows.length) body += '<tr><td class="fr-empty" colspan="' + (cols.length + 2) + '">' + (v.poor ? 'No warehouse items with ' + POOR.minOrdered + '+ ordered and a fill rate of ' + Math.round(POOR.maxFill * 100) + '% or less for ' : 'No orders match the filters for ') + esc(currentPeriodLabel()) + '.</td></tr>';
  table.innerHTML = head + '<tbody>' + body + '</tbody>';
  var el = $('#fr-count');
  if (el) el.textContent = fmt.format(d.rows.length) + ' ' + (d.rows.length === 1 ? d.level.noun : plural(d.level.noun)) + (d.path.length ? ' in ' + d.path[d.path.length - 1] : '');
  var trail = $('#fr-trail-slot');
  if (trail) trail.innerHTML = drillTrail(v);
}

function drillTo(v, path) {
  drillPath[v.id] = path;
  renderDrilldown(v);
  var panel = $('#fr-panel');
  if (panel && panel.getBoundingClientRect().top < 0 && panel.scrollIntoView) panel.scrollIntoView({ block: 'start' });
}

function renderView(v) {
  if (v.drilldown && viewData[v.id] && viewData[v.id].rows.length) { renderDrilldown(v); return; }
  var data = viewData[v.id];
  var table = $('#fr-table');
  var cols = v.dims.length + 2;
  if (!data) return;
  if (!data.rows.length) {
    table.innerHTML = tableHead(v) + '<tbody><tr><td class="fr-empty" colspan="' + cols + '">' +
      (v.poor ? 'No warehouse items with ' + POOR.minOrdered + '+ ordered and a fill rate of ' + Math.round(POOR.maxFill * 100) + '% or less for ' + esc(currentPeriodLabel()) + '.' : 'No orders match the filters for ' + esc(currentPeriodLabel()) + '.') + '</td></tr></tbody>';
    updateToolbarCount(v, 0, 0);
    return;
  }
  var a = arrange(v, data.rows);
  var body = '';
  if (a.flat) {
    if (v.drill) {
      a.flat.forEach(function (r) {
        var val = r.keys[0];
        var open = !!openDrill[val];
        body += '<tr class="fr-drill-row' + (open ? ' open' : '') + '" data-drill="' + esc(val) + '" tabindex="0" aria-expanded="' + open + '">' +
          '<td class="fr-text"><span class="fr-chev" aria-hidden="true"></span><span class="fr-drill-name">' + esc(val) + '</span>' +
          '<span class="fr-drill-hint">' + drillHint(val, open) + '</span></td>' +
          '<td class="fr-num">' + fillCell(fillOf(r.n, r.d, v.ds)) + '</td><td class="fr-num">' + qtyText(qtyOf(v, r)) + '</td></tr>';
        if (open) body += drillRows(val, cols);
        prefetchDrill(val);
      });
    } else {
      a.flat.forEach(function (r) {
        body += '<tr>' + r.keys.map(function (k) { return '<td class="fr-text">' + esc(k) + '</td>'; }).join('') +
          '<td class="fr-num">' + fillCell(fillOf(r.n, r.d, v.ds)) + '</td><td class="fr-num">' + qtyText(qtyOf(v, r)) + '</td></tr>';
      });
    }
    updateToolbarCount(v, a.flat.length, 0);
  } else {
    var opened = openGroups[v.id] || {};
    var rowsShown = 0;
    a.groups.forEach(function (g) {
      var open = !!opened[g.name];
      body += '<tr class="fr-group' + (open ? ' open' : '') + '" data-group="' + esc(g.name) + '" tabindex="0" aria-expanded="' + open + '">' +
        '<td class="fr-text" colspan="' + v.dims.length + '"><span class="fr-chev" aria-hidden="true"></span>' +
        '<span class="fr-group-name">' + esc(g.name) + '</span><span class="fr-count">' + (g.subs ? g.subs.length : g.rows.length) + '</span></td>' +
        '<td class="fr-num">' + fillCell(fillOf(g.n, g.d, v.ds)) + '</td><td class="fr-num fr-strong">' + qtyText(qtyOf(v, g)) + '</td></tr>';
      if (!open) return;
      if (g.subs) {
        var subOpen = openSubs[v.id] || {};
        g.subs.forEach(function (s) {
          var key = g.name + '\u0001' + s.name;
          var so = !!subOpen[key];
          body += '<tr class="fr-group fr-sub' + (so ? ' open' : '') + '" data-sub="' + esc(key) + '" tabindex="0" aria-expanded="' + so + '">' +
            '<td class="fr-text fr-indent"></td><td class="fr-text" colspan="' + (v.dims.length - v.dims.indexOf(v.group2)) + '"><span class="fr-chev" aria-hidden="true"></span>' +
            '<span class="fr-group-name">' + esc(s.name) + '</span><span class="fr-count">' + s.rows.length + '</span></td>' +
            '<td class="fr-num">' + fillCell(fillOf(s.n, s.d, v.ds)) + '</td><td class="fr-num fr-strong">' + qtyText(qtyOf(v, s)) + '</td></tr>';
          if (!so) return;
          s.rows.forEach(function (r) {
            body += '<tr class="fr-child">' + r.keys.map(function (k, i) {
              return i <= v.dims.indexOf(v.group2) ? '<td class="fr-text fr-indent' + (i ? ' fr-indent2' : '') + '"></td>' : '<td class="fr-text">' + esc(k) + '</td>';
            }).join('') + '<td class="fr-num">' + fillCell(fillOf(r.n, r.d, v.ds)) + '</td><td class="fr-num">' + qtyText(qtyOf(v, r)) + '</td></tr>';
          });
        });
        return;
      }
      g.rows.forEach(function (r) {
        rowsShown++;
        body += '<tr class="fr-child">' + r.keys.map(function (k, i) {
          return i === 0 ? '<td class="fr-text fr-indent"></td>' : '<td class="fr-text">' + esc(k) + '</td>';
        }).join('') + '<td class="fr-num">' + fillCell(fillOf(r.n, r.d, v.ds)) + '</td><td class="fr-num">' + qtyText(qtyOf(v, r)) + '</td></tr>';
      });
    });
    updateToolbarCount(v, data.rows.length, a.groups.length);
  }
  table.innerHTML = tableHead(v) + '<tbody>' + body + '</tbody>';
}

var drillExpandAll = {};
var drillPending = {};

function prefetchDrill(val) {
  var d = drillData[val];
  if ((d && d.key === drillKey(val)) || drillPending[val]) return;
  drillPending[val] = true;
  loadDrill(val).then(function () {
    drillPending[val] = false;
    if (activeTab === 'impdom') renderView(viewById('impdom'));
  });
}

function drillHint(val, open) {
  var d = drillData[val];
  var n = null;
  if (d && d.key === drillKey(val) && !d.error) {
    var seen = {};
    d.rows.forEach(function (r) { seen[r.keys[0]] = true; });
    n = Object.keys(seen).length;
  }
  return (open ? 'Hide ' : 'Show ') + (n === null ? '' : fmt.format(n) + ' ') + (n === 1 ? 'program' : 'programs') + ' and ' + (n === 1 ? 'its' : 'their') + ' suppliers';
}

function drillRows(val, cols) {
  var d = drillData[val];
  if (!d || d.key !== drillKey(val)) return '<tr class="fr-skel"><td colspan="' + cols + '" class="fr-lvl1"><i class="fr-shimmer"></i></td></tr>';
  if (d.error) return '<tr><td class="fr-empty error" colspan="' + cols + '">Couldn\'t load the ' + esc(val) + ' programs. Check the browser console for details.</td></tr>';
  var progs = {};
  d.rows.forEach(function (r) {
    var g = progs[r.keys[0]] = progs[r.keys[0]] || { name: r.keys[0], n: 0, d: 0, rows: [] };
    g.n += r.n;
    g.d += r.d;
    if (r.keys.length > 1) g.rows.push(r);
  });
  var list = Object.keys(progs).map(function (k) { return progs[k]; })
    .sort(function (a, b) { return b.d - a.d || collator.compare(a.name, b.name); });
  if (drillExpandAll[val]) {
    drillOpen[val] = {};
    list.forEach(function (g) { drillOpen[val][g.name] = true; });
    drillExpandAll[val] = false;
  }
  var opened = drillOpen[val] || {};
  if (!list.length) return '<tr><td class="fr-empty" colspan="' + cols + '">No ' + esc(val) + ' programs this month.</td></tr>';
  return list.map(function (g) {
    var open = !!opened[g.name];
    var html = '<tr class="fr-group fr-drill-prog' + (open ? ' open' : '') + '" data-drill-prog="' + esc(g.name) + '" data-drill-of="' + esc(val) + '" tabindex="0" aria-expanded="' + open + '">' +
      '<td class="fr-text fr-lvl1"><span class="fr-chev" aria-hidden="true"></span><span class="fr-group-name">' + esc(g.name) + '</span>' +
      (g.rows.length ? '<span class="fr-count">' + g.rows.length + '</span>' : '') + '</td>' +
      '<td class="fr-num">' + fillCell(fillOf(g.n, g.d, 'so')) + '</td><td class="fr-num fr-strong">' + qtyText(g.d) + '</td></tr>';
    if (!open) return html;
    return html + g.rows.slice().sort(function (a, b) { return b.d - a.d || collator.compare(a.keys[1], b.keys[1]); }).map(function (r) {
      return '<tr class="fr-child"><td class="fr-text fr-lvl2">' + esc(r.keys[1]) + '</td>' +
        '<td class="fr-num">' + fillCell(fillOf(r.n, r.d, 'so')) + '</td><td class="fr-num">' + qtyText(r.d) + '</td></tr>';
    }).join('');
  }).join('');
}

function drillKey(val) {
  return whereFor('so', null, false) + '|' + val;
}

function loadDrill(val) {
  var v = viewById('impdom');
  var key = drillKey(val);
  if (drillData[val] && drillData[val].key === key && !drillData[val].error) return Promise.resolve();
  var col = q(fieldOf('so', 'impdom'));
  var match = val === '(Blank)' ? '(' + col + ' IS NULL OR ' + col + " = '')" : col + ' = ' + sqlString(val);
  var dims = ['program'].concat(fieldOf('so', 'supplier') ? ['supplier'] : []);
  if (!fieldOf('so', 'program')) { drillData[val] = { key: key, rows: [], hasSupplier: false }; return Promise.resolve(); }
  return runSql('so', viewSql(v, [match], dims)).then(function (rows) {
    drillData[val] = { key: key, rows: toRows(rows, dims.length), hasSupplier: dims.length > 1 };
  }).catch(function (err) {
    console.error('Fill Rate Recap: could not load the ' + val + ' breakdown', err);
    drillData[val] = { key: key, error: true };
  });
}

function toggleDrill(val) {
  openDrill[val] = !openDrill[val];
  renderView(viewById('impdom'));
  if (openDrill[val]) loadDrill(val).then(function () { if (activeTab === 'impdom') renderView(viewById('impdom')); });
}


function renderTabs() {
  $('#fr-tabs').innerHTML = TABS.map(function (t) {
    var on = t.id === activeTab;
    return '<button type="button" role="tab" class="fr-tab' + (on ? ' on' : '') + (t.soon ? ' soon' : '') + '" data-tab="' + t.id + '" aria-selected="' + on + '"' +
      (t.soon ? ' title="Coming soon: send the columns for this table"' : '') + '>' +
      '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="' + t.icon + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '<span>' + esc(t.label) + '</span></button>';
  }).join('');
}

function renderToolbar() {
  var tb = $('#fr-toolbar');
  var v = activeView();
  var html = '<div class="fr-tb-left"><h2 class="fr-table-title">' + esc(v.title.replace(/ by Month$/, '')) + '</h2>' +
    (v.drilldown ? '<div id="fr-trail-slot">' + drillTrail(v) + '</div>' : '') + '</div>' +
    '<div class="fr-tb-right">';
  var choices = VIEWS.filter(function (x) { return x.tab === activeTab; });
  if (choices.length > 1) {
    html += '<div class="fr-seg" role="radiogroup" aria-label="Fill rate by"><span class="fr-seg-label">By</span>' +
      choices.map(function (x) {
        var on = x.id === tabView[activeTab];
        return '<button type="button" role="radio" class="' + (on ? 'on' : '') + '" data-view="' + x.id + '" aria-checked="' + on + '">' + esc(x.toggle) + '</button>';
      }).join('') + '</div>';
  }
  if ((v.group || v.drill) && !v.drilldown) {
    html += '<div class="fr-expand"><button type="button" data-expand="1">Expand all</button><button type="button" data-expand="0">Collapse all</button></div>';
  }
  html += '<span id="fr-count" class="fr-row-count"></span></div>';
  tb.innerHTML = html;
}

function updateToolbarCount(v, rows, groups) {
  var el = $('#fr-count');
  if (!el) return;
  el.textContent = groups ? fmt.format(groups) + ' ' + headerOf(v, v.group).replace(/ Name$/, '').toLowerCase() + (groups === 1 ? '' : 's') + ' · ' + fmt.format(rows) + ' rows'
    : fmt.format(rows) + ' row' + (rows === 1 ? '' : 's');
}

function showActive() {
  var seq = ++loadSeqFR;
  renderTabs();
  renderToolbar();
  var table = $('#fr-table');
  var v = activeView();
  if (!fieldsResolved) return Promise.resolve();
  if (!canLoad(v)) {
    table.innerHTML = tableHead(v) + '<tbody><tr><td class="fr-empty" colspan="' + (v.dims.length + 2) + '">This table needs fields the ' +
      esc(DATASETS[v.ds].label.toLowerCase()) + ' dataset doesn\'t have (see the notice above).</td></tr></tbody>';
    updateExportButton();
    return Promise.resolve();
  }
  var cached = viewData[v.id] && viewData[v.id].key === whereFor(v.ds, null, false);
  if (cached) { renderView(v); updateExportButton(); return Promise.resolve(); }
  table.innerHTML = tableHead(v) + '<tbody>' + new Array(7).join('<tr class="fr-skel"><td colspan="' + (v.dims.length + 2) + '"><i class="fr-shimmer"></i></td></tr>') + '</tbody>';
  progressStart('Loading ' + v.title.replace(/ by Month$/, ''));
  progressSet(40, 85);
  return loadView(v).then(function () {
    if (seq !== loadSeqFR) return;
    renderView(v);
    progressDone();
    updateExportButton();
  }).catch(function (err) {
    if (seq !== loadSeqFR) return;
    console.error('Fill Rate Recap: could not load ' + v.title, err);
    progressFail();
    table.innerHTML = '<tbody><tr><td class="fr-empty error">Couldn\'t load this table. Check the browser console for details.</td></tr></tbody>';
  });
}

function setTab(id) {
  if (id === activeTab) return;
  activeTab = id;
  try { window.localStorage.setItem('fr-tab', id); } catch (e) {  }
  updateFilterLabels();
  showActive();
}

function reloadAll() {
  renderPeriodBar();
  renderCustomBar();
  renderBadBar();
  if (!fieldsResolved) return;
  renderCards(true);
  Promise.all([loadSeries(), loadCustomTotals()]).then(function () { renderCards(false); }).catch(function (err) {
    console.error('Fill Rate Recap: could not load the headline numbers', err);
    renderCards(false);
  });
  showActive();
}


var exporting = false;

function updateExportButton() {
  var btn = $('#export');
  var v = activeView();
  var data = v && viewData[v.id];
  btn.disabled = exporting || !fieldsResolved;
  btn.title = 'Pick a table and its columns to download as an Excel or CSV file (' + currentPeriodLabel() + ')';
}

function csvCell(x) {
  if (x === null || x === undefined) return '';
  var s = String(x);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

var FR_BAND_COLORS = { good: '1D8A4E', warn: 'C27A06', poor: 'C3321C', none: '64748B' };

function fillStyle(fr) {
  return { color: FR_BAND_COLORS[band(fr === undefined || fr === '' ? null : fr)] };
}

function exportColumns(v) {
  var dims = v.drilldown ? loadDims(v) : v.dims;
  return dims.map(function (k, i) { return { label: headerOf(v, k), type: 'text', get: function (r) { return r.keys[i]; } }; }).concat([
    { label: 'Fill Rate %', type: 'pct', get: function (r) { var fr = fillOf(r.n, r.d, v.ds); return fr === null ? '' : (fr * 100).toFixed(1); },
      cell: function (r) { return fillOf(r.n, r.d, v.ds); }, bold: true, style: fillStyle },
    { label: v.qtyLabel, type: 'num', decimals: 0, get: function (r) { return qtyOf(v, r); } }
  ]);
}

function exportRows(v) {
  return viewData[v.id].rows.slice().sort(function (a2, b2) { return collator.compare(a2.keys.join('|'), b2.keys.join('|')); });
}

function exportBaseName(v) {
  var s = sortedMonths(period);
  var per = customRange ? customRange.from + '-to-' + customRange.to : ymd(monthStart(s[0])).slice(0, 7) + (s.length > 1 ? '-to-' + ymd(monthStart(s[s.length - 1])).slice(0, 7) + (isContiguous(s) ? '' : '-' + s.length + '-months') : '');
  return 'fill-rate-' + v.id.replace(/[A-Z]/g, function (c) { return '-' + c.toLowerCase(); }) + '-' + per;
}

function exportCsv(v, keep) {
  v = v || activeView();
  var data = viewData[v.id];
  if (!data) return;
  var cols = exportColumns(v);
  keep = keep || cols.map(function (c, i) { return i; });
  var rows = exportRows(v);
  var lines = [keep.map(function (i) { return csvCell(cols[i].label); }).join(',')];
  rows.forEach(function (r) {
    lines.push(keep.map(function (i) { return csvCell(cols[i].get(r)); }).join(','));
  });
  var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  var link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = exportBaseName(v) + '.csv';
  document.body.appendChild(link);
  link.click();
  setTimeout(function () { URL.revokeObjectURL(link.href); link.remove(); }, 1000);
}

function chartFloor(series) {
  var vals = [];
  series.forEach(function (s) { s.values.forEach(function (x) { if (x !== null) vals.push(x); }); });
  if (!vals.length) return 0;
  var least = Math.min.apply(null, vals);
  var lo = Math.floor((least - 0.1) * 10) / 10;
  return least >= 0 ? Math.max(0, lo) : lo;
}

function summaryBlocks() {
  if (cardsLoading) return null;
  var cards = CARDS.filter(cardUsable);
  if (!cards.length) return null;
  var stats = cards.map(cardStats);
  var anyDelta = stats.some(function (s) { return s.pts !== null; });
  var columns = [{ label: 'Card' }, { label: 'Fill Rate', type: 'pct' }];
  if (anyDelta) columns.push({ label: 'Change vs prior (pts)', type: 'num', decimals: 1 }, { label: 'Compared with' });
  columns.push({ label: 'Received / Invoiced Qty', type: 'num', decimals: 0 }, { label: 'Ordered Qty', type: 'num', decimals: 0 });
  var rows = cards.map(function (c, i) {
    var s = stats[i];
    var row = [c.title, s.fr];
    if (anyDelta) row.push(s.pts === null ? null : Math.round(s.pts * 10) / 10 || 0, s.pts === null ? '' : 'vs ' + s.vs);
    return row.concat([s.t.n, s.t.d]);
  });
  var months = [];
  for (var o = -11; o <= 0; o++) {
    var d = monthStart(o);
    months.push(MONTH_NAMES[d.getMonth()] + (d.getFullYear() !== curY ? " '" + String(d.getFullYear()).slice(2) : ''));
  }
  var series = cards.map(function (c, i) { return { name: c.title, values: sparkPoints(stats[i].map, c.ds) }; });
  return [
    { title: 'Headline fill rates \u00B7 ' + currentPeriodLabel(), columns: columns, rows: rows },
    { title: 'Fill rate by month \u00B7 last 12 months (' + MONTH_NAMES[curM] + ' is month to date)', chartTitle: 'Fill Rate \u00B7 last 12 months',
      chart: 'line', format: 'pct', categoryLabel: 'Month', categories: months, series: series, min: chartFloor(series) }
  ];
}

function downloadXlsx(v, keep) {
  var cols = exportColumns(v);
  keep = keep || cols.map(function (c, i) { return i; });
  var label = EXPORT_TABLES.filter(function (x) { return x.id === v.id; })[0].label;
  var sheets = [];
  var summary = summaryBlocks();
  if (summary) sheets.push({ name: 'Summary', blocks: summary });
  sheets.push({
    name: EXPORT_TABLES.filter(function (x) { return x.id === v.id; })[0].sheet || label,
    title: 'Fill Rate Recap \u00B7 ' + label,
    columns: keep.map(function (i) {
      var c = cols[i];
      return { label: c.label, type: c.type, decimals: c.decimals, fill: c.fill, color: c.color, bold: c.bold, headFill: c.headFill, headColor: c.headColor, style: c.style };
    }),
    rows: exportRows(v).map(function (r) { return keep.map(function (i) { return cols[i].cell ? cols[i].cell(r) : cols[i].get(r); }); })
  });
  var dss = summary ? ['po', 'so'] : [v.ds];
  var notes = [(customRange ? 'Dates: ' : 'Months: ') + currentPeriodLabel() + (!customRange && period.indexOf(0) !== -1 ? ' \u00B7 month to date' : '')];
  dss.forEach(function (ds) {
    var tf = TABLE_FILTERS.filter(function (t) { return t.ds === ds; }).map(function (t) { return t.label; });
    notes.push(DATASETS[ds].label + ': ' + (tf.length ? tf.join('; ') + '; ' : '') + 'fill rate = ' + MEASURES[ds].note + ', by ' + FIELDS[DATE_FIELD[ds]].label + '.');
  });
  if (v.notIn) notes.push(label + ': ' + headerOf(v, v.notIn.field) + ' not in ' + v.notIn.values.join(', ') + ' (not members).');
  if (v.poor) {
    notes.push(label + ': Order Class in ' + POOR.fixed[0].values.join(', ') + '; items with Ordered Qty of ' + fmt.format(POOR.minOrdered) +
      ' or more and Fill Rate % of ' + Math.round(POOR.maxFill * 100) + '% or below.');
  }
  return AbcExcel.download({
    fileName: exportBaseName(v),
    title: 'Fill Rate Recap',
    filters: AbcExcel.pageFilters(selected),
    notes: notes,
    sheets: sheets
  });
}

function exportFile(v, keep, format) {
  if (format === 'csv') { exportCsv(v, keep); return; }
  if (!viewData[v.id] || exporting) return;
  var btn = $('#export');
  exporting = true;
  btn.textContent = 'Exporting...';
  updateExportButton();
  progressStop();
  progressStart('Building Excel file');
  progressSet(40, 95);
  var job;
  try { job = downloadXlsx(v, keep); } catch (err) { job = Promise.reject(err); }
  job.then(function () {
    progressDone();
  }).catch(function (err) {
    console.error('Export failed', err);
    progressFail();
    alert('The export could not be completed. Check the browser console for details.');
  }).then(function () {
    exporting = false;
    btn.textContent = 'Export';
    updateExportButton();
  });
}

var EXPORT_TABLES = [
  { id: 'purchase', label: 'Purchase Fill Rate' },
  { id: 'soSupplier', label: 'Sales Order Fill Rate · by Supplier', sheet: 'SO Fill Rate · by Supplier' },
  { id: 'soProgram', label: 'Sales Order Fill Rate · by Program', sheet: 'SO Fill Rate · by Program' },
  { id: 'soMember', label: 'Sales Order Fill Rate · by Member', sheet: 'SO Fill Rate · by Member' },
  { id: 'impdom', label: 'Import vs Domestic' },
  { id: 'poor', label: 'Poor Items · the main DC' }
];
var epTable = null, epSeq = 0, epReady = false;

function epSavedCols(id) {
  try { var v = JSON.parse(window.localStorage.getItem('fr-export-columns-' + id)); return Array.isArray(v) ? v : null; } catch (e) { return null; }
}

function openExportPicker() {
  var box = $('#export-picker');
  box.querySelector('.ep-tables').innerHTML = EXPORT_TABLES.map(function (x) {
    var v = viewById(x.id);
    var ok = v && canLoad(v);
    return '<label class="ep-table' + (ok ? '' : ' off') + '"><input type="radio" name="ep-table" value="' + x.id + '"' + (ok ? '' : ' disabled') + '><span>' + esc(x.label) + '</span></label>';
  }).join('');
  epTable = null;
  box.querySelector('.ep-step2').hidden = true;
  box.querySelector('.ep-submit').disabled = true;
  box.hidden = false;
  var start = box.querySelector('input[name="ep-table"][value="' + activeView().id + '"]:not(:disabled)');
  if (start) { start.checked = true; pickExportTable(start.value); }
}

function pickExportTable(id) {
  var box = $('#export-picker');
  var v = viewById(id);
  epTable = id;
  epReady = false;
  var seq = ++epSeq;
  box.querySelector('.ep-step2').hidden = false;
  var cols = exportColumns(v), saved = epSavedCols(id);
  box.querySelector('.ep-list').innerHTML = cols.map(function (c, i) {
    var on = !saved || saved.indexOf(c.label) !== -1;
    return '<label class="ep-item"><input type="checkbox" data-i="' + i + '"' + (on ? ' checked' : '') + '><span>' + esc(c.label) + '</span></label>';
  }).join('');
  var countEl = box.querySelector('.ep-rows');
  var fresh = viewData[id] && viewData[id].key === whereFor(v.ds, null, false);
  countEl.textContent = fresh ? '' : 'Counting rows...';
  updateExportPicker();
  (fresh ? Promise.resolve(viewData[id]) : loadView(v)).then(function (d) {
    if (seq !== epSeq) return;
    epReady = true;
    var n = d.rows.length;
    countEl.textContent = fmt.format(n) + ' row' + (n === 1 ? '' : 's') + ' to export · ' + currentPeriodLabel();
    updateExportPicker();
  }).catch(function (err) {
    if (seq !== epSeq) return;
    console.error('Export: could not load ' + v.title, err);
    countEl.textContent = 'Couldn\'t load this table.';
  });
}

function pickedCols() {
  return [].map.call(document.querySelectorAll('#export-picker .ep-list input:checked'), function (x) { return Number(x.getAttribute('data-i')); });
}

function updateExportPicker() {
  var box = $('#export-picker');
  var n = pickedCols().length, total = box.querySelectorAll('.ep-list input').length;
  box.querySelector('.ep-count').textContent = epTable ? n + ' of ' + total + ' columns' : '';
  var rowsOk = epReady && viewData[epTable] && viewData[epTable].rows.length > 0;
  box.querySelector('.ep-submit').disabled = !epTable || !rowsOk || !n;
}

function closeExportPicker() {
  epSeq++;
  $('#export-picker').hidden = true;
}

window.frWhy = function (value, key) {
  key = key || 'program';
  var v = activeView();
  var ds = v.ds;
  var alias = DATASETS[ds].alias;
  var dimCol = fieldOf(ds, key);
  if (!dimCol) { console.warn('frWhy: no ' + (FIELDS[key] ? FIELDS[key].label : key) + ' field in the ' + DATASETS[ds].label.toLowerCase() + ' data.'); return; }
  var m = MEASURES[ds];
  var parts = [];
  TABLE_FILTERS.filter(function (tf) { return tf.ds === ds && fieldOf(ds, tf.field); }).forEach(function (tf) {
    parts.push({ label: 'Table filter: ' + tf.label, sql: q(fieldOf(ds, tf.field)) + ' IN (' + tf.values.map(sqlString).join(', ') + ')' });
  });
  FILTERS.forEach(function (f) {
    var vals = Object.keys(selected[f.id] || {});
    if (vals.length && f.cols && f.cols[ds]) parts.push({ label: 'Filter: ' + f.label + ' = ' + vals.join(', '), sql: inClause(q(f.cols[ds]), vals) });
  });
  var dc = periodClause(ds);
  if (dc) parts.push({ label: (customRange ? 'Dates: ' : 'Months: ') + currentPeriodLabel() + ' by ' + fieldOf(ds, DATE_FIELD[ds]), sql: dc });
  var match = 'LOWER(TRIM(' + q(dimCol) + ')) = ' + sqlString(String(value).trim().toLowerCase());
  function count(except) {
    var where = [match].concat(parts.filter(function (p, i) { return i !== except; }).map(function (p) { return p.sql; }));
    return runSql(ds, 'SELECT COUNT(*), SUM(' + q(fieldOf(ds, m.den)) + '), SUM(' + q(fieldOf(ds, m.num)) + ') FROM ' + alias + ' WHERE ' + where.join(' AND '))
      .then(function (r) { return r[0] || [0, 0, 0]; });
  }
  var groupCol = v.group && v.group !== key ? fieldOf(ds, v.group) : null;
  var jobs = [count(-1)].concat(parts.map(function (p, i) { return count(i); }));
  jobs.push(runSql(ds, 'SELECT COUNT(*) FROM ' + alias + ' WHERE ' + match).then(function (r) { return r[0] || [0]; }));
  if (groupCol) jobs.push(runSql(ds, 'SELECT ' + q(groupCol) + ', COUNT(*) FROM ' + alias + ' WHERE ' + match + ' GROUP BY ' + q(groupCol)));
  return Promise.all(jobs).then(function (res) {
    var anywhere = Number(res[parts.length + 1][0]) || 0;
    console.log('frWhy: "' + value + '" (' + dimCol + ') in the ' + DATASETS[ds].label.toLowerCase() + ' data: ' + anywhere + ' lines with no filters at all.');
    if (!anywhere) { console.log('frWhy: not in the data under that name. Check the spelling, or try another field (\'supplier\', \'program\', \'bu\', \'parentMember\').'); return; }
    var rows = [{ 'Left out': '(nothing: the view on screen)', 'Lines found': Number(res[0][0]) || 0, 'Ordered qty': Number(res[0][1]) || 0 }];
    parts.forEach(function (p, i) {
      rows.push({ 'Left out': p.label, 'Lines found': Number(res[i + 1][0]) || 0, 'Ordered qty': Number(res[i + 1][1]) || 0 });
    });
    console.table(rows);
    if (groupCol) {
      console.log('frWhy: its lines by ' + groupCol + ' (no filters): ' + res[parts.length + 2].map(function (r) { return (r[0] || '(blank)') + ' ' + r[1]; }).join(', '));
    }
  });
};


function wireDashboard() {
  $('#fr-period').addEventListener('click', function (e) {
    if (customStarted() && (e.target.closest('[data-year]') || e.target.closest('[data-period]'))) {
      customRange = null;
      customDraft = { from: '', to: '' };
      var clicked = e.target.closest('[data-period]');
      period = clicked ? [parseInt(clicked.getAttribute('data-period'), 10)] : lastYearMonths();
      periodAnchor = period[0];
      updateFilterLabels();
      reloadAll();
      return;
    }
    if (e.target.closest('[data-year]')) {
      var yr = lastYearMonths();
      var rest = period.filter(function (x) { return yr.indexOf(x) === -1; });
      period = sortedMonths(hasLastYear(period) ? (rest.length ? rest : DEFAULT_PERIOD.slice()) : rest.concat(yr));
      updateFilterLabels();
      reloadAll();
      return;
    }
    var b = e.target.closest('[data-period]');
    if (!b) return;
    var o = parseInt(b.getAttribute('data-period'), 10);
    var next;
    if (e.shiftKey) {
      next = [];
      for (var k = Math.min(o, periodAnchor); k <= Math.max(o, periodAnchor); k++) next.push(k);
    } else if (period.indexOf(o) !== -1) {
      if (period.length === 1) return;
      next = period.filter(function (x) { return x !== o; });
    } else {
      next = period.concat([o]);
    }
    periodAnchor = o;
    period = sortedMonths(next);
    updateFilterLabels();
    reloadAll();
  });

  function readCustomInput(e) {
    if (e.target.id === 'fr-custom-from') customDraft.from = e.target.value;
    else if (e.target.id === 'fr-custom-to') customDraft.to = e.target.value;
    else return;
    updateCustomButtons();
  }
  $('#fr-custom').addEventListener('input', readCustomInput);
  $('#fr-custom').addEventListener('change', readCustomInput);
  $('#fr-custom').addEventListener('keyup', function (e) {
    if (e.target.tagName !== 'INPUT') return;
    var typing = e.target.validity && e.target.validity.badInput;
    e.target.setAttribute('data-typing', typing ? '1' : '');
    var any = [].some.call(document.querySelectorAll('#fr-custom input'), function (i) { return i.value || i.getAttribute('data-typing') === '1'; });
    $('#fr-period').classList.toggle('is-off', any || !!customRange);
  });
  $('#fr-custom').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') { var b = $('#fr-custom [data-custom="apply"]'); if (b && !b.disabled) b.click(); }
  });
  $('#fr-custom').addEventListener('click', function (e) {
    var b = e.target.closest('[data-custom]');
    if (!b || b.disabled) return;
    if (b.getAttribute('data-custom') === 'apply') {
      customRange = { from: customDraft.from, to: customDraft.to };
    } else {
      customRange = null;
      customDraft = { from: '', to: '' };
    }
    updateFilterLabels();
    reloadAll();
  });

  $('#fr-bad').addEventListener('click', function (e) {
    var b = e.target.closest('[data-bad]');
    if (b) setBadFill(Number(b.getAttribute('data-bad')));
  });

  $('#fr-kpis').addEventListener('click', function (e) {
    var b = e.target.closest('[data-card]');
    if (!b) return;
    var c = CARDS.filter(function (x) { return x.id === b.getAttribute('data-card'); })[0];
    var v = viewById(c.view);
    if (c.impdom) {
      var data = viewData.impdom;
      var match = data && data.rows.filter(function (r) { return r.keys[0].toLowerCase().indexOf(c.impdom) === 0; })[0];
      if (match) drillPath.impdom = [match.keys[0]];
      pendingDrill = match ? null : c.impdom;
    }
    var tabId = v.tab || v.id;
    if (!c.impdom) drillPath[v.id] = [];
    if (v.tab) { tabView[v.tab] = v.id; saveTabViews(); }
    if (activeTab !== tabId) setTab(tabId); else showActive();
    var panel = $('#fr-panel');
    if (panel && panel.scrollIntoView) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('#fr-tabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]');
    if (b) setTab(b.getAttribute('data-tab'));
  });

  $('#fr-toolbar').addEventListener('click', function (e) {
    var cr = e.target.closest('[data-crumb]');
    if (cr) {
      var dv = activeView();
      drillTo(dv, (drillPath[dv.id] || []).slice(0, parseInt(cr.getAttribute('data-crumb'), 10)));
      return;
    }
    var vb = e.target.closest('[data-view]');
    if (vb) {
      if (vb.getAttribute('data-view') === tabView[activeTab]) return;
      tabView[activeTab] = vb.getAttribute('data-view');
      saveTabViews();
      showActive();
      return;
    }
    var ex = e.target.closest('[data-expand]');
    if (ex && activeView().drill) {
      var expand = ex.getAttribute('data-expand') === '1';
      (viewData.impdom ? viewData.impdom.rows : []).forEach(function (r) {
        var val = r.keys[0];
        openDrill[val] = expand;
        drillOpen[val] = {};
        drillExpandAll[val] = expand;
        if (expand) loadDrill(val).then(function () { if (activeTab === 'impdom') renderView(viewById('impdom')); });
      });
      renderView(viewById('impdom'));
      return;
    }
    if (ex) {
      var v = activeView();
      var data = viewData[v.id];
      if (!data) return;
      openGroups[v.id] = {};
      openSubs[v.id] = {};
      if (ex.getAttribute('data-expand') === '1') {
        var gi = v.dims.indexOf(v.group);
        var si2 = v.group2 ? v.dims.indexOf(v.group2) : -1;
        data.rows.forEach(function (r) {
          openGroups[v.id][r.keys[gi]] = true;
          if (si2 >= 0) openSubs[v.id][r.keys[gi] + '\u0001' + r.keys[si2]] = true;
        });
      }
      renderView(v);
    }
  });

  var table = $('#fr-table');
  function activate(e) {
    var s = e.target.closest('[data-sort]');
    if (s) {
      var v = activeView();
      var key = s.getAttribute('data-sort');
      var cur = viewSort[v.id] || { key: 'label', dir: 1 };
      viewSort[v.id] = cur.key === key ? { key: key, dir: -cur.dir } : { key: key, dir: key === 'label' ? 1 : -1 };
      renderView(v);
      return;
    }
    var dd = e.target.closest('[data-drill-to]');
    if (dd) {
      var dv = activeView();
      drillTo(dv, (drillPath[dv.id] || []).concat([dd.getAttribute('data-drill-to')]));
      return;
    }
    var sub = e.target.closest('[data-sub]');
    if (sub) {
      var vs = activeView();
      var sk = sub.getAttribute('data-sub');
      openSubs[vs.id] = openSubs[vs.id] || {};
      openSubs[vs.id][sk] = !openSubs[vs.id][sk];
      renderView(vs);
      return;
    }
    var g = e.target.closest('[data-group]');
    if (g) {
      var vg = activeView();
      var name = g.getAttribute('data-group');
      openGroups[vg.id] = openGroups[vg.id] || {};
      openGroups[vg.id][name] = !openGroups[vg.id][name];
      renderView(vg);
      return;
    }
    var pg = e.target.closest('[data-drill-prog]');
    if (pg) {
      var dv = pg.getAttribute('data-drill-of'), name = pg.getAttribute('data-drill-prog');
      drillOpen[dv] = drillOpen[dv] || {};
      drillOpen[dv][name] = !drillOpen[dv][name];
      renderView(viewById('impdom'));
      return;
    }
    var d = e.target.closest('[data-drill]');
    if (d) toggleDrill(d.getAttribute('data-drill'));
  }
  table.addEventListener('click', activate);
  table.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-group], [data-sub], [data-drill], [data-drill-prog], [data-drill-to]')) { e.preventDefault(); activate(e); }
  });

  $('#export').addEventListener('click', function (e) {
    e.stopPropagation();
    if (!$('#export').disabled) openExportPicker();
  });
  $('#export-picker').addEventListener('change', function (e) {
    if (e.target.name === 'ep-table') pickExportTable(e.target.value);
    else updateExportPicker();
  });
  $('#export-picker').addEventListener('click', function (e) {
    e.stopPropagation();
    var act = e.target.closest('[data-ep]');
    if (e.target === this || (act && act.getAttribute('data-ep') === 'cancel')) { closeExportPicker(); return; }
    if (!act) return;
    var all = document.querySelectorAll('#export-picker .ep-list input');
    if (act.getAttribute('data-ep') === 'all') [].forEach.call(all, function (x) { x.checked = true; });
    if (act.getAttribute('data-ep') === 'none') [].forEach.call(all, function (x) { x.checked = false; });
    if (act.getAttribute('data-ep') === 'submit') {
      var keep = pickedCols();
      if (!keep.length || !epTable) return;
      var v = viewById(epTable);
      try { window.localStorage.setItem('fr-export-columns-' + epTable, JSON.stringify(keep.map(function (i) { return exportColumns(v)[i].label; }))); } catch (err) {  }
      closeExportPicker();
      exportFile(v, keep, AbcExcel.pickedFormat());
      return;
    }
    updateExportPicker();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#export-picker').hidden) closeExportPicker(); });
}

var pendingDrill = null;
var _renderView = renderView;
renderView = function (v) {
  if (v.id === 'impdom' && pendingDrill && viewData.impdom) {
    var want = pendingDrill;
    pendingDrill = null;
    var match = viewData.impdom.rows.filter(function (r) { return r.keys[0].toLowerCase().indexOf(want) === 0; })[0];
    if (match) drillPath.impdom = [match.keys[0]];
  }
  _renderView(v);
};


$('#reset-filters').addEventListener('click', function (e) {
  e.stopPropagation();
  resetToDefaults();
  closeFilters();
  onFiltersChanged();
});

$('#home').addEventListener('click', function (e) {
  e.stopPropagation();
  window.location.href = LANDING_URL + window.location.search;
});

document.addEventListener('click', closeFilters);
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') closeFilters();
});


console.log('Fill Rate Recap · Version ' + BUILD);
renderDateIndicators();
buildFilters();
updateFilterLabels();
renderPeriodBar();
renderTabs();
renderToolbar();
renderCards(true);
wireDashboard();
progressStart('Loading data');

resolveFields()
  .then(function () {
    updateFilterLabels();
    reloadAll();
    matchDefaultValues();
  })
  .catch(function (err) {
    console.error('Could not read the Fill Rate Recap datasets', err);
    progressFail();
    $('#fr-table').innerHTML = '<tbody><tr><td class="fr-empty error">This report isn\'t connected to its datasets yet, or they couldn\'t be read. ' +
      'Check the datasets in manifest.json (aliases "purchaseordersprod" and "salesorders") and the browser console for details.</td></tr></tbody>';
  });
