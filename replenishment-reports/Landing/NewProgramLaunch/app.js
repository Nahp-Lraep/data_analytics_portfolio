
var LANDING_URL = '../index.html';

var BUILD = '23';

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
  { id: 'site', label: 'Site ID', names: ['Site'], search: 'simple' },
  { id: 'replen', label: 'Replenishment Status', pills: 'replen', weight: 1.3 },
  { id: 'replenType', label: 'Replenishment Type', names: ['Replen Type'], weight: 1.2 },
  { id: 'orderClass', label: 'Order Class' },
  { id: 'program', label: 'Program Name', search: 'advanced' },
  { id: 'supplier', label: 'Supplier Name', names: ['Vendor Name'], search: 'advanced' },
  { id: 'primarySupplier', label: 'Item Primary Supplier Name', names: ['Primary Supplier Name'], search: 'advanced', weight: 1.3 },
  { id: 'brand', label: 'Brand Name', names: ['Brand'], search: 'advanced' },
  { id: 'item', label: 'ABC Item ID', names: ['ABC Item Number', 'Item Number', 'Item ID'], search: 'advanced' },
  { id: 'member', label: 'Parent Member Name', use: 'Parent Member Name', search: 'advanced' }
];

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
  { title: 'Item', ids: ['bu', 'program', 'supplier', 'primarySupplier', 'brand', 'replen', 'replenType', 'item'] },
  { title: 'Order & Site', ids: ['orderClass', 'site'] }
];

var selected = {};
var dateSel = {};
var draft = null;
var dateDraft = null;
var openFilterId = null;
var optionCache = {};
var MAX_OPTIONS = 500;

var DEFAULT_SELECTION = {};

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
  if (typeof unitMode !== 'undefined') {
    unitMode = 'units';
    try { window.localStorage.setItem('npl-units', 'units'); } catch (e) {  }
  }
}
resetToDefaults();

function isDefaultView() {
  return FILTERS.every(function (f) {
    if (f.type === 'date') return !isDateActive(dateSel[f.id]) && dateSel[f.id].field === f.dates[0].label;
    if (f.type === 'num') return !isNumActive(numSel[f.id]);
    var want = {};
    (DEFAULT_SELECTION[f.id] || []).forEach(function (v) { want[v] = true; });
    return sameSelection(selected[f.id], want);
  }) && (typeof unitMode === 'undefined' || unitMode === 'units');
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


var DATASETS = { cf: { alias: 'crossfunctional', label: 'Sales & inventory' } };

var FIELDS = {
  program: { label: 'Program Name' },
  supplier: { label: 'Supplier Name', names: ['Item Primary Supplier Name', 'Vendor Name'] },
  brand: { label: 'Brand Name', names: ['Brand'] },
  item: { label: 'ABC Item ID', names: ['ABC Item Number', 'Item Number', 'Item ID'] },
  itemDesc: { label: 'Item Description', names: ['Item Desc', 'Description'] },
  member: { label: 'Parent Member Name', use: 'Parent Member Name' },
  lineType: { label: 'Line Type' },
  orderStatus: { label: 'Order Status', names: ['SO Status', 'Header Status'] },
  forecastDate: { label: 'Forecast Date' },
  forecastUnits: { label: 'Forecast Units' },
  orderedQty: { label: 'Ordered Quantity', names: ['Ordered Qty', 'Order Quantity'] },
  orderedDollars: { label: 'Ordered Dollars', names: ['Sales Dollars Ordered', 'Ordered Sales Dollars'] }
};

var dsColumns = { cf: null };
var dsFields = { cf: {} };
var fieldsResolved = false;

function fieldOf(ds, key) {
  return dsFields[ds][key] || null;
}

function findIn(ds, label, names) {
  var byKey = {};
  (dsColumns[ds] || []).forEach(function (c) { if (!byKey[nameKey(c)]) byKey[nameKey(c)] = c; });
  var tries = [label].concat(names || []);
  for (var i = 0; i < tries.length; i++) if (byKey[nameKey(tries[i])]) return byKey[nameKey(tries[i])];
  return null;
}

var LOG_QUERIES = true;

function runSql(ds, sql) {
  return abcSql(DATASETS[ds].alias, sql).then(function (res) {
    var rows = Array.isArray(res) ? res : (res && res.rows) || [];
    if (LOG_QUERIES) console.log('[New Program Launch] ' + DATASETS[ds].alias + ' (' + rows.length + ' rows): ' + sql);
    return rows.map(function (r) { return Array.isArray(r) ? r : Object.keys(r).map(function (k) { return r[k]; }); });
  });
}

function resolveFields() {
  return abcColumns(DATASETS.cf.alias).then(function (res) {
    dsColumns.cf = (res && res.columns) || [];
    Object.keys(FIELDS).forEach(function (k) { dsFields.cf[k] = FIELDS[k].use ? findIn('cf', FIELDS[k].use) : findIn('cf', FIELDS[k].label, FIELDS[k].names); });
    FILTERS.forEach(function (f) {
      f.cols = { cf: f.use ? findIn('cf', f.use) : findIn('cf', f.label, f.names) };
      f.col = f.cols.cf;
    });
    fieldsResolved = true;
    console.log('[New Program Launch] Member Name reads: ' + (dsFields.cf.member || '(no Parent Member Name field found)'));
    showFieldNotice();
  });
}

function showFieldNotice() {
  var needed = ['lineType', 'orderStatus', 'forecastDate', 'forecastUnits', 'orderedQty'];
  VIEWS.forEach(function (v) { needed = needed.concat(v.dims); });
  var missing = needed.filter(function (k, i, a) { return a.indexOf(k) === i && !fieldOf('cf', k); }).map(function (k) { return FIELDS[k].label; });
  var lines = [];
  if (missing.length) lines.push('<b>Not found in the dataset:</b> ' + missing.join(', ') + '. Columns that need them show "–".');
  if (!fieldOf('cf', 'orderedDollars')) lines.push('<b>Open Orders in $:</b> no Ordered Dollars field found, so the $ view of Open Orders shows "–" (Units still work).');
  var el = $('#field-notice');
  el.hidden = !lines.length;
  el.innerHTML = lines.join('<br>');
}


function monthBound(n) {
  return "DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL " + n + " MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL " + n + " MONTH)), '-01'))";
}

function forecastSql(fromN, toN) {
  var F = function (k) { return q(fieldOf('cf', k)); };
  return 'SUM(CASE WHEN ' + F('lineType') + " = 'Forecast' AND " + F('forecastDate') + ' >= ' + monthBound(fromN) +
    ' AND ' + F('forecastDate') + ' < ' + monthBound(toN) + ' THEN ' + F('forecastUnits') + ' ELSE 0 END)';
}

function openSql(valueKey) {
  var F = function (k) { return q(fieldOf('cf', k)); };
  return 'SUM(CASE WHEN ' + F('lineType') + " = 'Sales Order' AND " + F('orderStatus') + " = 'Open Order' THEN " + F(valueKey) + ' END)';
}

var MONTHS_AHEAD = 12;

function measureCols() {
  var cols = [
    { key: 'open', label: 'Open Orders', open: true },
    { key: 'next12', label: 'Next 12 Months Forecast Units', header: 'Next 12 Months', next12: true }
  ];
  for (var k = 1; k <= MONTHS_AHEAD; k++) {
    cols.push({ key: 'fc' + k, label: 'Forecast Units ' + k + ' Month' + (k === 1 ? '' : 's') + ' Ahead', header: k + ' Month' + (k === 1 ? '' : 's') + ' Ahead', m: k, fc: true });
  }
  return cols;
}
var MEASURES = measureCols();

var unitMode = 'units';
try { unitMode = window.localStorage.getItem('npl-units') === 'dollars' ? 'dollars' : 'units'; } catch (e) {  }

var moneyFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

function openValue(r) {
  return unitMode === 'dollars' ? r.od : r.ou;
}

function openText(v) {
  if (v === null || v === undefined) return '–';
  return unitMode === 'dollars' ? moneyFmt.format(v) : fmt.format(v);
}

function toggleHtml() {
  return '<div class="filter-group npl-show" style="--n:1.2">' +
    '<div class="filter-group-title">Open Orders in</div>' +
    '<div class="filter-group-items"><div class="npl-toggle" role="radiogroup" aria-label="Show Open Orders in">' +
      '<button type="button" role="radio" data-units="dollars" aria-checked="' + (unitMode === 'dollars') + '" class="' + (unitMode === 'dollars' ? 'on' : '') + '">$</button>' +
      '<button type="button" role="radio" data-units="units" aria-checked="' + (unitMode === 'units') + '" class="' + (unitMode === 'units' ? 'on' : '') + '">Units</button>' +
    '</div></div></div>';
}

function renderToggle() {
  var old = document.querySelector('.npl-show');
  if (old) old.remove();
  $('#filters').insertAdjacentHTML('beforeend', toggleHtml());
}

var MEMBER_NOT_IN = {
  exact: ['Supplier A', 'Supplier B', 'Supplier C', 'Supplier D',
    'Supplier E', 'Supplier F', 'Supplier G', 'Supplier H', 'ABC Donations',
    'PartnerCo', 'Supplier I', 'Vendor Co'],
  startsWith: ['Supplier J', 'Member K', 'Supplier K', 'Member AJ',
    'ABC Distributi', 'Supplier L', 'Supplier M'],
  blank: true
};

function memberTableFilter() {
  var col = fieldOf('cf', 'member');
  if (!col) return null;
  var c = q(col);
  var parts = [];
  if (MEMBER_NOT_IN.blank) parts.push(c + ' IS NOT NULL', c + " <> ''");
  if (MEMBER_NOT_IN.exact.length) parts.push(c + ' NOT IN (' + MEMBER_NOT_IN.exact.map(sqlString).join(', ') + ')');
  MEMBER_NOT_IN.startsWith.forEach(function (s) { parts.push(c + ' NOT LIKE ' + sqlString(s.replace(/[%_]/g, '') + '%')); });
  return '(' + parts.join(' AND ') + ')';
}


function whereFor(ds, skipId) {
  var tf = memberTableFilter();
  var parts = tf ? [tf] : [];
  FILTERS.forEach(function (f) {
    if (f.id === skipId || !f.cols || !f.cols[ds]) return;
    var vals = Object.keys(selected[f.id]);
    if (vals.length) parts.push(inClause(q(f.cols[ds]), vals));
  });
  return parts.length ? ' WHERE ' + parts.join(' AND ') : '';
}

function optionKey(f) {
  return whereFor('cf', f.id);
}

function loadOptions(f) {
  if (!f.col) return Promise.reject(new Error('No "' + f.label + '" field in the dataset'));
  var key = optionKey(f);
  var cached = optionCache[f.id];
  if (cached && cached.key === key) return Promise.resolve(cached.values);
  var col = q(f.col);
  return runSql('cf', 'SELECT ' + col + ' AS c0 FROM ' + DATASETS.cf.alias + whereFor('cf', f.id) + ' GROUP BY ' + col).then(function (rows) {
    var seen = {};
    rows.forEach(function (r) { var v = toText(r[0]); seen[v.trim() === '' ? '' : v] = true; });
    var values = Object.keys(seen).sort(function (a, b) {
      if (a === '') return 1;
      if (b === '') return -1;
      return collator.compare(a, b);
    });
    optionCache[f.id] = { key: key, values: values };
    return values;
  });
}


var VIEWS = [
  { id: 'items', label: 'Item Forecast', title: 'Item Forecast', sub: 'Program › Supplier › Brand › Item',
    dims: ['program', 'supplier', 'brand', 'item', 'itemDesc'], merge: 3, icon: 'M4 7h16M4 12h16M4 17h10' },
  { id: 'members', label: 'Member Forecast', title: 'Member Forecast', sub: 'Member › Program › Supplier › Brand',
    dims: ['member', 'program', 'supplier', 'brand'], merge: 3, icon: 'M16 19v-1a4 4 0 0 0-8 0v1M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' },
  { id: 'memberItems', label: 'Member Item Forecast', title: 'Member Item Forecast', sub: 'Member › Program › Supplier › Brand › Item',
    dims: ['member', 'program', 'supplier', 'brand', 'item', 'itemDesc'], merge: 4, icon: 'M3 5h18v4H3zM3 11h18v4H3zM3 17h12v2H3z' }
];

var DIM_WIDTH = { program: 150, supplier: 150, brand: 105, item: 82, itemDesc: 200, member: 170 };
var OPEN_W = 104, N12_W = 124;
var PAGE = 300;

var activeTab = 'items';
try { activeTab = window.localStorage.getItem('npl-tab') || activeTab; } catch (e) {  }
if (!VIEWS.some(function (v) { return v.id === activeTab; })) activeTab = 'items';

var viewData = {};
var viewSort = {};
var viewShown = {};
var loadSeq = 0;

function viewById(id) { return VIEWS.filter(function (v) { return v.id === id; })[0]; }

function activeView() {
  var v = viewById(activeTab);
  return { id: v.id, ds: 'cf', view: v };
}

function canLoad(v) {
  return ['lineType', 'orderStatus', 'forecastDate', 'forecastUnits', 'orderedQty'].every(function (k) { return fieldOf('cf', k); }) &&
    v.dims.every(function (k) { return fieldOf('cf', k); });
}

function viewSql(v) {
  var dims = v.dims.map(function (k) { return q(fieldOf('cf', k)); });
  var sel = [openSql('orderedQty') + ' AS ou', fieldOf('cf', 'orderedDollars') ? openSql('orderedDollars') + ' AS od' : 'NULL AS od', forecastSql(0, 12) + ' AS n12'];
  for (var k = 1; k <= MONTHS_AHEAD; k++) sel.push(forecastSql(k, k + 1) + ' AS f' + k);
  return 'SELECT ' + dims.join(', ') + ', ' + sel.join(', ') + ' FROM ' + DATASETS.cf.alias + whereFor('cf', null) +
    ' GROUP BY ' + dims.join(', ') + ' LIMIT 50000';
}

function toRows(v, rows) {
  var nd = v.dims.length;
  var out = [];
  rows.forEach(function (r) {
    var row = { keys: r.slice(0, nd).map(function (x) { var s = toText(x).trim(); return s === '' ? '(Blank)' : s; }) };
    row.ou = Number(r[nd]) || 0;
    row.od = fieldOf('cf', 'orderedDollars') ? Number(r[nd + 1]) || 0 : null;
    row.next12 = Number(r[nd + 2]) || 0;
    var any = row.ou || row.od || row.next12;
    for (var k = 1; k <= MONTHS_AHEAD; k++) { row['fc' + k] = Number(r[nd + 2 + k]) || 0; if (row['fc' + k]) any = true; }
    if (any) out.push(row);
  });
  return out;
}

function totalsOf(rows) {
  var t = { ou: 0, od: 0, hasOd: false, next12: 0 };
  for (var k = 1; k <= MONTHS_AHEAD; k++) t['fc' + k] = 0;
  rows.forEach(function (r) {
    t.ou += r.ou;
    if (r.od !== null) { t.od += r.od; t.hasOd = true; }
    t.next12 += r.next12;
    for (var k = 1; k <= MONTHS_AHEAD; k++) t['fc' + k] += r['fc' + k];
  });
  if (!t.hasOd) t.od = null;
  return t;
}

function loadView(v) {
  var key = whereFor('cf', null);
  if (viewData[v.id] && viewData[v.id].key === key) return Promise.resolve(viewData[v.id]);
  return runSql('cf', viewSql(v)).then(function (rows) {
    var list = toRows(v, rows);
    viewData[v.id] = { key: key, rows: list, totals: totalsOf(list) };
    viewShown[v.id] = PAGE;
    return viewData[v.id];
  });
}

function measureValue(r, key) {
  return key === 'open' ? openValue(r) : r[key];
}

function sortedRows(v, rows) {
  var s = viewSort[v.id] || { key: null, dir: 1 };
  var list = rows.slice();
  var di = s.key ? v.dims.indexOf(s.key) : -1;
  list.sort(function (a, b) {
    if (s.key && di === -1) {
      var x = measureValue(a, s.key), y = measureValue(b, s.key);
      if (x === null) x = -Infinity;
      if (y === null) y = -Infinity;
      if (x !== y) return (x - y) * s.dir;
    } else if (di >= 0) {
      var c = collator.compare(a.keys[di], b.keys[di]) * s.dir;
      if (c) return c;
    }
    for (var i = 0; i < a.keys.length; i++) { var cc = collator.compare(a.keys[i], b.keys[i]); if (cc) return cc; }
    return 0;
  });
  return list;
}

function monthYear(k) {
  var d = new Date(curY, curM + k, 1);
  return MONTH_NAMES[d.getMonth()] + ' ' + d.getFullYear();
}

function monthPill(k) {
  var d = new Date(curY, curM + k, 1);
  return MONTH_NAMES[d.getMonth()] + " '" + String(d.getFullYear()).slice(2);
}

function sortBtn(v, key, html, cls) {
  var s = viewSort[v.id] || {};
  var on = s.key === key;
  return '<button type="button" class="npl-sort' + (on ? ' on' : '') + '" data-sort="' + key + '" title="Sort">' + html + '</button>';
}

function tableHtml(v) {
  var data = viewData[v.id];
  var left = 0;
  var frz = v.dims.map(function (k, i) {
    var w = DIM_WIDTH[k] || 120;
    var css = 'left:' + left + 'px;width:' + w + 'px;min-width:' + w + 'px;max-width:' + w + 'px';
    var at = left;
    left += w;
    return { k: k, css: css, last: false, left: at, w: w };
  });
  var openLeft = left, n12Left = left + OPEN_W;
  function fz(m) {
    if (m.open) return { cls: ' npl-frz', style: ' style="left:' + openLeft + 'px;width:' + OPEN_W + 'px;min-width:' + OPEN_W + 'px;max-width:' + OPEN_W + 'px"' };
    if (m.next12) return { cls: ' npl-frz npl-frz-last', style: ' style="left:' + n12Left + 'px;width:' + N12_W + 'px;min-width:' + N12_W + 'px;max-width:' + N12_W + 'px"' };
    return { cls: '', style: '' };
  }
  var fOpen = fz(MEASURES[0]), fN12 = fz(MEASURES[1]);
  function th(cls, style, pill, key, name) {
    return '<th class="' + cls + '"' + style + '><div class="npl-hpill' + (pill ? ' has' : '') + '">' + pill + '</div>' + sortBtn(v, key, name) + '</th>';
  }
  var top = frz.map(function (c) {
    return th('npl-frz' + (c.last ? ' npl-frz-last' : ''), ' style="' + c.css + '"', '', c.k, esc(FIELDS[c.k].label));
  }).join('');
  top += th('npl-num npl-open' + fOpen.cls, fOpen.style, '', 'open', 'Open Orders<span class="npl-sub">' + (unitMode === 'dollars' ? '$' : 'Units') + '</span>');
  top += th('npl-num npl-n12' + fN12.cls, fN12.style,
    '<span class="month-pill stacked current" title="This month and the 11 months after it">' + monthYear(0) + '<br>-<br>' + monthYear(11) + '</span>',
    'next12', 'Next 12 Months Forecast Units');
  top += MEASURES.filter(function (m) { return m.fc; }).map(function (m) {
    return th('npl-num npl-month', '', '<span class="month-pill">' + monthYear(m.m) + '</span>', m.key, esc(m.label));
  }).join('');
  var head = '<thead><tr>' + top + '</tr></thead>';

  if (!data.rows.length) {
    return head + '<tbody><tr><td class="fr-empty" colspan="' + (v.dims.length + 2 + MONTHS_AHEAD) + '">No open orders or forecast for these filters.</td></tr></tbody>';
  }
  var rows = sortedRows(v, data.rows);
  var shown = rows.slice(0, viewShown[v.id] || PAGE);
  function num(m, r) {
    var val = measureValue(r, m.key);
    var f = fz(m);
    if (m.open) return '<td class="npl-num npl-open' + f.cls + '"' + f.style + '>' + openText(val) + '</td>';
    return '<td class="npl-num' + (m.next12 ? ' npl-n12' : '') + f.cls + '"' + f.style + '>' + fmt.format(val) + '</td>';
  }
  function cellCss(c) { return 'npl-frz' + (c.last ? ' npl-frz-last' : ''); }
  var t = data.totals;
  var body = '<tr class="npl-total">' + frz.map(function (c, i) {
    return '<td class="npl-frz' + (c.last ? ' npl-frz-last' : '') + '" style="' + c.css + '">' + (i === 0 ? 'Total · ' + fmt.format(rows.length) + ' rows' : '') + '</td>';
  }).join('') + MEASURES.map(function (m) {
    var val = measureValue(t, m.key);
    var f = fz(m);
    return '<td class="npl-num' + (m.next12 ? ' npl-n12' : '') + f.cls + '"' + f.style + '>' + (m.open ? openText(val) : fmt.format(val)) + '</td>';
  }).join('') + '</tr>';
  var mergeN = v.merge || 0;
  var spans = shown.map(function () { return new Array(mergeN); });
  for (var mi = 0; mi < mergeN; mi++) {
    var start = 0;
    for (var ri = 1; ri <= shown.length; ri++) {
      var same = ri < shown.length;
      for (var kk = 0; same && kk <= mi; kk++) same = shown[ri].keys[kk] === shown[ri - 1].keys[kk];
      if (same) continue;
      spans[start][mi] = ri - start;
      for (var j = start + 1; j < ri; j++) spans[j][mi] = 0;
      start = ri;
    }
  }
  body += shown.map(function (r, ri) {
    return '<tr>' + frz.map(function (c, i) {
      if (i < mergeN) {
        if (spans[ri][i] === 0) return '';
        return '<td class="' + cellCss(c) + ' npl-merge" rowspan="' + spans[ri][i] + '" style="' + c.css + '" title="' + esc(r.keys[i]) + '">' + esc(r.keys[i]) + '</td>';
      }
      return '<td class="' + cellCss(c) + (c.k === 'item' ? ' npl-id' : '') + '" style="' + c.css + '" title="' + esc(r.keys[i]) + '">' + esc(r.keys[i]) + '</td>';
    }).join('') + MEASURES.map(function (m) { return num(m, r); }).join('') + '</tr>';
  }).join('');
  var more = rows.length > shown.length
    ? '<tr class="npl-more-row"><td colspan="' + (v.dims.length + 2 + MONTHS_AHEAD) + '"><button type="button" class="npl-more" data-more="1">Show ' + fmt.format(Math.min(PAGE, rows.length - shown.length)) +
      ' more · ' + fmt.format(shown.length) + ' of ' + fmt.format(rows.length) + ' rows shown</button></td></tr>'
    : '';
  return head + '<tbody>' + body + more + '</tbody>';
}


function renderCards(loading) {
  var el = $('#npl-kpis');
  if (!el) return;
  var d = viewData.items;
  if (loading || !d) {
    el.innerHTML = ['Open Orders', 'Next 12 Months Forecast', 'Programs', 'Items'].map(function (t) {
      return '<div class="fr-card loading"><span class="fr-card-title">' + esc(t) + '</span><span class="fr-card-value"><i class="fr-shimmer"></i></span><span class="fr-card-sub">&nbsp;</span></div>';
    }).join('') + '<div class="fr-card npl-chart-card loading"><span class="fr-card-title">Forecast Units by Month</span><i class="fr-shimmer" style="width:100%;height:46px"></i></div>';
    return;
  }
  var t = d.totals;
  var programs = {}, items = {};
  var pi = viewById('items').dims.indexOf('program'), ii = viewById('items').dims.indexOf('item');
  d.rows.forEach(function (r) { programs[r.keys[pi]] = true; items[r.keys[ii]] = true; });
  var vals = [];
  for (var k = 1; k <= MONTHS_AHEAD; k++) vals.push(t['fc' + k]);
  var top = Math.max.apply(null, vals.concat([1]));
  var bars = vals.map(function (v, i) {
    return '<span class="npl-bar" title="' + esc(monthPill(i + 1) + ': ' + fmt.format(v) + ' units') + '"><i style="height:' + Math.max(3, Math.round(v / top * 100)) + '%"></i><b>' + esc(MONTH_NAMES[new Date(curY, curM + i + 1, 1).getMonth()].charAt(0)) + '</b></span>';
  }).join('');
  el.innerHTML =
    '<div class="fr-card npl-card"><span class="fr-card-title">Open Orders</span><span class="fr-card-value">' + openText(openValue(t)) + '</span>' +
      '<span class="fr-card-sub">' + (unitMode === 'dollars' ? 'Dollars' : 'Units') + ' on open sales orders</span></div>' +
    '<div class="fr-card npl-card"><span class="fr-card-title">Next 12 Months Forecast</span><span class="fr-card-value">' + fmt.format(t.next12) + '</span>' +
      '<span class="fr-card-sub">Units · ' + esc(monthPill(1) + ' – ' + monthPill(MONTHS_AHEAD)) + '</span></div>' +
    '<div class="fr-card npl-card"><span class="fr-card-title">Programs</span><span class="fr-card-value">' + fmt.format(Object.keys(programs).length) + '</span>' +
      '<span class="fr-card-sub">With open orders or forecast</span></div>' +
    '<div class="fr-card npl-card"><span class="fr-card-title">Items</span><span class="fr-card-value">' + fmt.format(Object.keys(items).length) + '</span>' +
      '<span class="fr-card-sub">With open orders or forecast</span></div>' +
    '<div class="fr-card npl-chart-card"><span class="fr-card-title">Forecast Units by Month <em>' + esc(monthPill(1) + ' – ' + monthPill(12)) + '</em></span><div class="npl-bars">' + bars + '</div></div>';
}


function renderTabs() {
  $('#fr-tabs').innerHTML = VIEWS.map(function (v) {
    var on = v.id === activeTab;
    return '<button type="button" role="tab" class="fr-tab' + (on ? ' on' : '') + '" data-tab="' + v.id + '" aria-selected="' + on + '">' +
      '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="' + v.icon + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '<span>' + esc(v.label) + '</span></button>';
  }).join('');
}

function renderToolbar() {
  var v = viewById(activeTab);
  var d = viewData[v.id];
  var count = '';
  if (d) {
    var tops = {};
    d.rows.forEach(function (r) { tops[r.keys[0]] = true; });
    var n = Object.keys(tops).length;
    var word = FIELDS[v.dims[0]].label.replace(/ Name$/, '').toLowerCase();
    count = fmt.format(n) + ' ' + word + (n === 1 ? '' : 's') + ' · ' + fmt.format(d.rows.length) + ' rows';
  }
  $('#fr-toolbar').innerHTML = '<div class="fr-tb-left"><h2 class="fr-table-title">' + esc(v.title) + '</h2><span class="npl-crumb">' + esc(v.sub) + '</span></div>' +
    '<div class="fr-tb-right">' +
    '<span class="fr-row-count">' + count + '</span></div>';
}

function renderTable() {
  var v = viewById(activeTab);
  var table = $('#fr-table');
  table.innerHTML = tableHtml(v);
  if (table.tHead) {
    var hAll = table.tHead.getBoundingClientRect().height;
    Array.prototype.forEach.call(table.querySelectorAll('tr.npl-total td'), function (c) { c.style.top = hAll + 'px'; });
  }
  renderToolbar();
}

function showActive() {
  var seq = ++loadSeq;
  renderTabs();
  renderToolbar();
  var v = viewById(activeTab);
  var table = $('#fr-table');
  if (!fieldsResolved) return Promise.resolve();
  if (!canLoad(v)) {
    table.innerHTML = '<tbody><tr><td class="fr-empty">This table needs fields the dataset doesn\'t have (see the notice above).</td></tr></tbody>';
    updateExportButton();
    return Promise.resolve();
  }
  if (viewData[v.id] && viewData[v.id].key === whereFor('cf', null)) { renderTable(); updateExportButton(); return Promise.resolve(); }
  table.innerHTML = '<tbody>' + new Array(8).join('<tr class="fr-skel"><td><i class="fr-shimmer"></i></td></tr>') + '</tbody>';
  progressStart('Loading ' + v.title);
  progressSet(40, 85);
  return loadView(v).then(function () {
    if (seq !== loadSeq) return;
    renderTable();
    progressDone();
    updateExportButton();
    if (v.id === 'items') renderCards(false);
  }).catch(function (err) {
    if (seq !== loadSeq) return;
    console.error('New Program Launch: could not load ' + v.title, err);
    progressFail();
    table.innerHTML = '<tbody><tr><td class="fr-empty error">Couldn\'t load this table. Check the browser console for details.</td></tr></tbody>';
  });
}

function setTab(id) {
  if (id === activeTab) return;
  activeTab = id;
  try { window.localStorage.setItem('npl-tab', id); } catch (e) {  }
  updateFilterLabels();
  showActive();
}

function reloadAll() {
  if (!fieldsResolved) return;
  showActive();
}


var exporting = false;

function updateExportButton() {
  var btn = $('#export');
  btn.disabled = !fieldsResolved || exporting;
  btn.title = 'Pick a table and its columns to download as an Excel or CSV file';
}

function csvCell(x) {
  if (x === null || x === undefined) return '';
  var s = String(x);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

var XL_PRIMARY = '1E3A5F', XL_PILL = 'C3321C';

function exportColumns(v) {
  return v.dims.map(function (k, i) {
    var strong = i < (v.merge || 0) || k === 'item';
    return { label: FIELDS[k].label, type: 'text', xl: strong ? { color: XL_PRIMARY, bold: true } : {}, get: function (r) { return r.keys[i]; } };
  }).concat(MEASURES.map(function (m) {
    var xl = {};
    if (m.open || m.next12) { xl.color = XL_PRIMARY; xl.bold = true; }
    if (m.next12 || m.fc) xl.headFill = XL_PILL;
    return {
      label: m.open ? 'Open Orders (' + (unitMode === 'dollars' ? '$' : 'Units') + ')' : m.label + (m.fc ? ' (' + monthPill(m.m) + ')' : ''),
      type: m.open && unitMode === 'dollars' ? 'money' : 'int',
      decimals: 0,
      xl: xl,
      get: function (r) { var x = measureValue(r, m.key); return x === null ? '' : x; }
    };
  }));
}

function exportBaseName(v) {
  return 'new-program-launch-' + v.id.replace(/[A-Z]/g, function (c) { return '-' + c.toLowerCase(); }) + '-' + ymd(now);
}

function downloadCsv(v, rows, cols, keep) {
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

function downloadXlsx(v, rows, cols, keep) {
  return AbcExcel.download({
    fileName: exportBaseName(v),
    title: 'New Program Launch \u00B7 ' + v.title,
    filters: AbcExcel.pageFilters(selected),
    notes: [
      'Open Orders in ' + (unitMode === 'dollars' ? 'Dollars ($)' : 'Units') + ': open sales order lines.',
      'Next 12 Months Forecast Units: ' + monthYear(0) + ' - ' + monthYear(11) + ' (this month and the 11 months after it). ' +
        'Forecast Units 1 ... ' + MONTHS_AHEAD + ' Months Ahead: ' + monthYear(1) + ' - ' + monthYear(MONTHS_AHEAD) + '.',
      'Always applied: Parent Member Name not in the report\'s excluded member list, and blank member names left out. ' +
        'Rows with no open orders and no forecast are left out.'
    ],
    sheets: [{
      name: v.title,
      columns: keep.map(function (i) {
        var c = cols[i], x = c.xl || {};
        return { label: c.label, type: c.type, decimals: c.decimals, color: x.color, bold: x.bold, headFill: x.headFill };
      }),
      rows: rows.map(function (r) { return keep.map(function (i) { var x = cols[i].get(r); return x === '' ? null : x; }); })
    }]
  });
}

function exportFile(v, keep, format) {
  v = v || viewById(activeTab);
  var d = viewData[v.id];
  if (!d) return;
  var cols = exportColumns(v);
  keep = keep || cols.map(function (c, i) { return i; });
  var rows = sortedRows(v, d.rows);
  if (format === 'csv') { downloadCsv(v, rows, cols, keep); return; }
  var btn = $('#export');
  if (exporting) return;
  exporting = true;
  btn.textContent = 'Exporting...';
  updateExportButton();
  progressStop();
  progressStart('Preparing export');
  progressSet(60, 99);
  downloadXlsx(v, rows, cols, keep)
    .then(function () {
      progressDone();
      console.log('Exported ' + rows.length + ' rows (Excel)');
    })
    .catch(function (err) {
      console.error('Export failed', err);
      progressFail();
      alert('The export could not be completed. Check the browser console for details.');
    })
    .then(function () {
      exporting = false;
      btn.textContent = 'Export';
      updateExportButton();
    });
}

var EXPORT_TABLES = VIEWS.map(function (v) { return { id: v.id, label: v.title }; });
var epTable = null, epSeq = 0, epReady = false;

function epSavedCols(id) {
  try { var x = JSON.parse(window.localStorage.getItem('npl-export-columns-' + id)); return Array.isArray(x) ? x : null; } catch (e) { return null; }
}

function openExportPicker() {
  var box = $('#export-picker');
  box.querySelector('.ep-tables').innerHTML = EXPORT_TABLES.map(function (x) {
    var ok = canLoad(viewById(x.id));
    return '<label class="ep-table' + (ok ? '' : ' off') + '"><input type="radio" name="ep-table" value="' + x.id + '"' + (ok ? '' : ' disabled') + '><span>' + esc(x.label) + '</span></label>';
  }).join('');
  epTable = null;
  box.querySelector('.ep-step2').hidden = true;
  box.querySelector('.ep-submit').disabled = true;
  box.hidden = false;
  var start = box.querySelector('input[name="ep-table"][value="' + activeTab + '"]:not(:disabled)');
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
    var on = !saved || saved.indexOf(c.label) !== -1 || /\(\w{3} '\d{2}\)$/.test(c.label) || /^Open Orders/.test(c.label);
    return '<label class="ep-item"><input type="checkbox" data-i="' + i + '"' + (on ? ' checked' : '') + '><span>' + esc(c.label) + '</span></label>';
  }).join('');
  var countEl = box.querySelector('.ep-rows');
  var fresh = viewData[id] && viewData[id].key === whereFor('cf', null);
  countEl.textContent = fresh ? '' : 'Counting rows...';
  updateExportPicker();
  (fresh ? Promise.resolve(viewData[id]) : loadView(v)).then(function (d) {
    if (seq !== epSeq) return;
    epReady = true;
    var n = d.rows.length;
    countEl.textContent = fmt.format(n) + ' row' + (n === 1 ? '' : 's') + ' to export';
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


function wireDashboard() {
  $('#fr-tabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]');
    if (b) setTab(b.getAttribute('data-tab'));
  });
  $('#fr-table').addEventListener('click', function (e) {
    var s = e.target.closest('[data-sort]');
    if (s) {
      var v = viewById(activeTab);
      var key = s.getAttribute('data-sort');
      var cur = viewSort[v.id] || {};
      var isDim = v.dims.indexOf(key) !== -1;
      viewSort[v.id] = cur.key === key ? { key: key, dir: -cur.dir } : { key: key, dir: isDim ? 1 : -1 };
      renderTable();
      return;
    }
    if (e.target.closest('[data-more]')) {
      viewShown[activeTab] = (viewShown[activeTab] || PAGE) + PAGE;
      renderTable();
    }
  });
  $('#filters').addEventListener('click', function (e) {
    var b = e.target.closest('[data-units]');
    if (!b) return;
    e.stopPropagation();
    var mode = b.getAttribute('data-units');
    if (mode === unitMode) return;
    unitMode = mode;
    try { window.localStorage.setItem('npl-units', mode); } catch (err) {  }
    renderToggle();
    updateFilterLabels();
    renderCards(!viewData.items);
    if (viewData[activeTab]) renderTable();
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
      try { window.localStorage.setItem('npl-export-columns-' + epTable, JSON.stringify(keep.map(function (i) { return exportColumns(v)[i].label; }))); } catch (err) {  }
      closeExportPicker();
      exportFile(v, keep, AbcExcel.pickedFormat());
      return;
    }
    updateExportPicker();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#export-picker').hidden) closeExportPicker(); });
}


$('#reset-filters').addEventListener('click', function (e) {
  e.stopPropagation();
  resetToDefaults();
  closeFilters();
  renderToggle();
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


console.log('New Program Launch · Version ' + BUILD);
renderDateIndicators();
buildFilters();
renderToggle();
updateFilterLabels();
renderTabs();
renderToolbar();
renderCards(true);
wireDashboard();
progressStart('Loading data');

resolveFields()
  .then(function () {
    updateFilterLabels();
    reloadAll();
  })
  .catch(function (err) {
    console.error('Could not read the New Program Launch dataset', err);
    progressFail();
    $('#fr-table').innerHTML = '<tbody><tr><td class="fr-empty error">This report isn\'t connected to its dataset yet, or it couldn\'t be read. ' +
      'Check the dataset in manifest.json (alias "crossfunctional") and the browser console for details.</td></tr></tbody>';
  });
