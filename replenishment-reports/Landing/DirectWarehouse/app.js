
var LANDING_URL = '../index.html';

var BUILD = '17';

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
  { id: 'bu', label: 'Business Unit', search: 'simple' },
  { id: 'supplier', label: 'Supplier Name', use: 'Item Primary Supplier Name', search: 'advanced' },
  { id: 'program', label: 'Program Name', search: 'advanced' },
  { id: 'planner', label: 'Inventory Planner', names: ['Invetory Planner', 'Inventory Planner Name'], search: 'simple' },
  { id: 'forecaster', label: 'Forecaster', names: ['Forecaster Name', 'Demand Planner'], search: 'simple' }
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
  { title: 'ABC', ids: ['forecaster', 'planner'] },
  { title: 'Item', ids: ['bu', 'program', 'supplier'] }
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
  if (typeof DEFAULT_QUARTERS !== 'undefined') { quarters = DEFAULT_QUARTERS.slice(); quarterAnchor = quarters[0]; }
}
resetToDefaults();

function isDefaultView() {
  return FILTERS.every(function (f) {
    if (f.type === 'date') return !isDateActive(dateSel[f.id]) && dateSel[f.id].field === f.dates[0].label;
    if (f.type === 'num') return !isNumActive(numSel[f.id]);
    var want = {};
    (DEFAULT_SELECTION[f.id] || []).forEach(function (v) { want[v] = true; });
    return sameSelection(selected[f.id], want);
  }) && (typeof DEFAULT_QUARTERS === 'undefined' || quarters.join() === DEFAULT_QUARTERS.join());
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
  fa: { alias: 'forecastaccuracy', label: 'Forecast accuracy' },
  cf: { alias: 'crossfunctional', label: 'Cross functional' }
};

var CF_FIELDS = {
  item: { label: 'ABC Item ID', names: ['ABC Item Number', 'Item Number', 'Item ID'] },
  itemDesc: { label: 'Item Description', names: ['Item Desc', 'Description'] },
  orderClass: { label: 'Order Class', names: ['Order Type'] },
  lineType: { label: 'Line Type' },
  forecastDate: { label: 'Forecast Date' },
  forecastUnits: { label: 'Forecast Units' },
  invoiceDate: { label: 'Invoice Date' },
  invoicedQty: { label: 'Invoiced Quantity', names: ['Invoiced Qty'] }
};

function fieldDefs(ds) {
  return ds === 'cf' ? CF_FIELDS : FIELDS;
}

var FIELDS = {
  supplier: { label: 'Item Primary Supplier Name', names: ['Primary Supplier Name'] },
  item: { label: 'ABC Item ID', names: ['ABC Item Number', 'Item Number', 'Item ID'] },
  itemDesc: { label: 'Item Description', names: ['Item Desc', 'Description'] },
  orderClass: { label: 'Order Class', names: ['Order Type', 'Direct/Warehouse', 'Direct or Warehouse', 'Channel', 'Fulfillment Type'] },
  replen: { label: 'Replenishment Status', names: ['Replenishment'] },
  forecastDate: { label: 'Forecast Date' },
  qMax: { label: 'Quarter Max' },
  qVar: { label: 'Quarter Variance' },
  qMonths: { label: 'Months Represented in Quarter' }
};

var dsColumns = { fa: null, cf: null };
var dsFields = { fa: {}, cf: {} };
var dsFailed = {};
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
    if (LOG_QUERIES) console.log('[Direct/Warehouse] ' + DATASETS[ds].alias + ' (' + rows.length + ' rows): ' + sql);
    return rows.map(function (r) { return Array.isArray(r) ? r : Object.keys(r).map(function (k) { return r[k]; }); });
  });
}

function resolveDataset(ds) {
  return abcColumns(DATASETS[ds].alias).then(function (res) {
    dsColumns[ds] = (res && res.columns) || [];
  }).catch(function (err) {
    console.error('Could not read the "' + DATASETS[ds].alias + '" dataset', err);
    dsColumns[ds] = [];
    dsFailed[ds] = true;
  }).then(function () {
    var defs = fieldDefs(ds);
    Object.keys(defs).forEach(function (k) { dsFields[ds][k] = defs[k].use ? findIn(ds, defs[k].use) : findIn(ds, defs[k].label, defs[k].names); });
  });
}

function resolveFields() {
  return Promise.all(Object.keys(DATASETS).map(resolveDataset)).then(function () {
    if (Object.keys(DATASETS).every(function (ds) { return dsFailed[ds]; })) throw new Error('No dataset could be read');
    FILTERS.forEach(function (f) {
      f.cols = {};
      Object.keys(DATASETS).forEach(function (ds) { f.cols[ds] = f.use ? findIn(ds, f.use) : findIn(ds, f.label, f.names); });
      f.col = f.cols.fa || f.cols.cf;
    });
    fieldsResolved = true;
    showFieldNotice();
    setTimeout(function () { Object.keys(DATASETS).forEach(checkOrderClasses); }, 5000);
  });
}

var noticeExtra = {};

function showFieldNotice() {
  var lines = [];
  VIEWS.forEach(function (v) {
    if (dsFailed[v.ds]) {
      lines.push('<b>' + esc(v.title) + ':</b> the "' + esc(DATASETS[v.ds].alias) + '" dataset couldn\'t be read (check manifest.json).');
      return;
    }
    var defs = fieldDefs(v.ds);
    var missing = v.needs.concat(v.dims).filter(function (k, i, a) { return a.indexOf(k) === i && !fieldOf(v.ds, k); })
      .map(function (k) { return defs[k].label; });
    if (missing.length) lines.push('<b>' + esc(v.title) + ':</b> not found in the "' + esc(DATASETS[v.ds].alias) + '" dataset: ' + esc(missing.join(', ')) + '.');
    if (!fieldOf(v.ds, 'orderClass')) lines.push('<b>' + esc(v.title) + ':</b> no Order Class field found, so Warehouse and Direct show "–" (Total still works).');
  });
  if (!dsFailed.fa && !fieldOf('fa', 'replen')) lines.push('<b>Table filter:</b> no Replenishment Status field found, so the Replenishment = Active filter on Item Forecast Accuracy isn\'t applied.');
  Object.keys(noticeExtra).forEach(function (ds) { lines.push(noticeExtra[ds]); });
  var el = $('#field-notice');
  el.hidden = !lines.length;
  el.innerHTML = lines.join('<br>');
}

function checkOrderClasses(ds) {
  var col = fieldOf(ds, 'orderClass');
  if (!col || dsFailed[ds]) return;
  runSql(ds, 'SELECT ' + q(col) + ' AS c0, COUNT(*) AS n FROM ' + DATASETS[ds].alias + ' GROUP BY ' + q(col)).then(function (rows) {
    var vals = rows.map(function (r) { return toText(r[0]); });
    console.log('[Direct/Warehouse] ' + DATASETS[ds].alias + ' ' + col + ' values: ' + rows.map(function (r) { return '"' + toText(r[0]) + '" (' + r[1] + ')'; }).join(', '));
    var has = function (w) { return vals.some(function (v) { return v.toLowerCase().indexOf(w) !== -1; }); };
    if (!has('warehouse') || !has('direct')) {
      var titles = VIEWS.filter(function (v) { return v.ds === ds; }).map(function (v) { return v.title; }).join(', ');
      noticeExtra[ds] = '<b>' + esc(titles) + ':</b> the ' + esc(col) + ' values are ' + esc(vals.join(', ') || '(none)') +
        ', so ' + (!has('warehouse') && !has('direct') ? 'Warehouse and Direct' : !has('warehouse') ? 'Warehouse' : 'Direct') + ' will show "–".';
      showFieldNotice();
    }
  }).catch(function (err) { console.warn('Could not read the ' + DATASETS[ds].alias + ' Order Class values', err); });
}


var QUARTER_PILLS = 6;
var DEFAULT_QUARTERS = [-1];
var quarters = DEFAULT_QUARTERS.slice();
var quarterAnchor = -1;
var curQ = Math.floor(curM / 3);

function quarterStart(off) {
  return new Date(curY, (curQ + off) * 3, 1);
}

function quarterLabel(off, short) {
  var d = quarterStart(off);
  var n = Math.floor(d.getMonth() / 3) + 1;
  return 'Q' + n + (short ? " '" + String(d.getFullYear()).slice(2) : ' ' + d.getFullYear());
}

function quarterMonths(off) {
  var a = quarterStart(off), b = new Date(a.getFullYear(), a.getMonth() + 2, 1);
  return MONTH_NAMES[a.getMonth()] + ' – ' + MONTH_NAMES[b.getMonth()] + ' ' + b.getFullYear();
}

function isoDay(d) {
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-01';
}

function sortedQuarters(qs) {
  return qs.slice().sort(function (a, b) { return a - b; });
}

function quarterRuns(qs) {
  var runs = [];
  sortedQuarters(qs).forEach(function (o) {
    var last = runs[runs.length - 1];
    if (last && o === last[last.length - 1] + 1) last.push(o); else runs.push([o]);
  });
  return runs;
}

function isContiguousQ(qs) {
  var s = sortedQuarters(qs);
  return s[s.length - 1] - s[0] === s.length - 1;
}

function quartersLabel(qs) {
  qs = qs || quarters;
  var runs = quarterRuns(qs);
  var y0 = quarterStart(runs[0][0]).getFullYear(), y1 = quarterStart(runs[runs.length - 1][runs[runs.length - 1].length - 1]).getFullYear();
  var qn = function (o) { return 'Q' + (Math.floor(quarterStart(o).getMonth() / 3) + 1); };
  if (y0 === y1) {
    return runs.map(function (r) { return r.length === 1 ? qn(r[0]) : qn(r[0]) + ' – ' + qn(r[r.length - 1]); }).join(', ') + ' ' + y0;
  }
  return runs.map(function (r) { return r.length === 1 ? quarterLabel(r[0], true) : quarterLabel(r[0], true) + ' – ' + quarterLabel(r[r.length - 1], true); }).join(', ');
}

function quartersMonths(qs) {
  var s = sortedQuarters(qs || quarters);
  if (s.length === 1) return quarterMonths(s[0]);
  var a = quarterStart(s[0]), b = new Date(quarterStart(s[s.length - 1]).getFullYear(), quarterStart(s[s.length - 1]).getMonth() + 2, 1);
  return MONTH_NAMES[a.getMonth()] + ' ' + a.getFullYear() + ' – ' + MONTH_NAMES[b.getMonth()] + ' ' + b.getFullYear() +
    (isContiguousQ(s) ? '' : ' (' + s.length + ' quarters)');
}

function quarterClause(off) {
  var col = fieldOf('fa', 'forecastDate');
  if (!col) return null;
  var range = function (a, b) { return q(col) + " >= '" + isoDay(quarterStart(a)) + "' AND " + q(col) + " < '" + isoDay(quarterStart(b + 1)) + "'"; };
  if (off !== undefined) return range(off, off);
  var parts = quarterRuns(quarters).map(function (r) { return range(r[0], r[r.length - 1]); });
  return parts.length === 1 ? parts[0] : '(' + parts.map(function (x) { return '(' + x + ')'; }).join(' OR ') + ')';
}

var YEAR_TO = new Date(curY, curM, 1);
var YEAR = YEAR_TO.getMonth() === 0 ? curY - 1 : curY;
var YEAR_FROM = new Date(YEAR, 0, 1);

function yearMonths() {
  var last = new Date(YEAR_TO.getFullYear(), YEAR_TO.getMonth() - 1, 1);
  return MONTH_NAMES[0] + ' – ' + MONTH_NAMES[last.getMonth()] + ' ' + YEAR;
}

function inYear(col) {
  return q(col) + " >= '" + isoDay(YEAR_FROM) + "' AND " + q(col) + " < '" + isoDay(YEAR_TO) + "'";
}

function yearClause() {
  var F = function (k) { return fieldOf('cf', k); };
  if (!F('lineType') || !F('forecastDate') || !F('invoiceDate')) return null;
  return '((' + q(F('lineType')) + " = 'Forecast' AND " + inYear(F('forecastDate')) + ') OR (' +
    q(F('lineType')) + " = 'Sales Invoice' AND " + inYear(F('invoiceDate')) + '))';
}

function renderPeriodBar() {
  var bar = $('#fr-period');
  bar.hidden = !!viewById(activeTab).year;
  if (bar.hidden) { bar.innerHTML = ''; return; }
  var html = '<span class="fr-period-label">Quarters</span><div class="fr-period-pills" role="group" aria-label="Quarters (pick one or more)">';
  for (var o = -(QUARTER_PILLS - 1); o <= 0; o++) {
    var on = quarters.indexOf(o) !== -1;
    html += '<button type="button" class="fr-pill' + (on ? ' on' : '') + (o === 0 ? ' current' : '') +
      '" data-quarter="' + o + '" aria-pressed="' + on + '" title="' + esc(quarterLabel(o) + ': ' + quarterMonths(o) + (o === 0 ? ' (this quarter, so far)' : '') +
      (on ? ' · click to take it out' : ' · click to add it') + ' · Shift+click for a range') + '">' +
      esc(quarterLabel(o, true)) + '</button>';
  }
  html += '</div><span class="fr-period-now">' + esc(quartersLabel() + (quarters.length > 1 ? ' · ' + quarters.length + ' quarters' : ' · ' + quarterMonths(quarters[0]))) +
    (quarters.indexOf(0) !== -1 ? ' · to date' : '') + '</span>';
  $('#fr-period').innerHTML = html;
}


function tableFilter(v) {
  var col = fieldOf('fa', 'replen');
  return v.activeOnly && col ? 'LOWER(TRIM(' + q(col) + ")) = 'active'" : null;
}

function whereFor(ds, skipId, noPeriod) {
  return whereForView(viewById(activeTab), ds, skipId, noPeriod);
}

function whereForView(v, ds, skipId, noPeriod, qOff) {
  var parts = [];
  var tf = tableFilter(v);
  if (tf) parts.push(tf);
  if (!noPeriod) {
    var qc = v.year ? yearClause() : quarterClause(qOff);
    if (qc) parts.push(qc);
  }
  FILTERS.forEach(function (f) {
    if (f.id === skipId || !f.cols || !f.cols[ds]) return;
    var vals = Object.keys(selected[f.id]);
    if (vals.length) parts.push(inClause(q(f.cols[ds]), vals));
  });
  return parts.length ? ' WHERE ' + parts.join(' AND ') : '';
}

function optionKey(f) {
  var ds = activeView().ds;
  return ds + ':' + whereFor(ds, f.id, true);
}

function loadOptions(f) {
  var ds = activeView().ds;
  var colName = f.cols ? f.cols[ds] : f.col;
  if (!colName) return Promise.reject(new Error('No "' + f.label + '" field in the "' + DATASETS[ds].alias + '" dataset'));
  var key = optionKey(f);
  var cached = optionCache[f.id];
  if (cached && cached.key === key) return Promise.resolve(cached.values);
  var col = q(colName);
  return runSql(ds, 'SELECT ' + col + ' AS c0 FROM ' + DATASETS[ds].alias + whereFor(ds, f.id, true) + ' GROUP BY ' + col).then(function (rows) {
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


var ACC_COLS = [
  { key: 'wh', match: 'warehouse', pill: 'Warehouse', label: 'Quarterly Forecast<br>Accuracy %', csv: 'Warehouse Quarterly Forecast Accuracy %' },
  { key: 'di', match: 'direct', pill: 'Direct', label: 'Quarterly Forecast<br>Accuracy %', csv: 'Direct Quarterly Forecast Accuracy %' },
  { key: 'tot', match: null, pill: 'Total', label: 'Total Quarterly Forecast<br>Accuracy %', csv: 'Total Quarterly Forecast Accuracy %' }
];

function perMonth(key) {
  return q(fieldOf('fa', key)) + ' / NULLIF(' + q(fieldOf('fa', 'qMonths')) + ', 0)';
}

function classSum(ds, expr, c, cond) {
  var when = cond ? [cond] : [];
  if (c.match) {
    var oc = fieldOf(ds, 'orderClass');
    if (!oc) return 'NULL';
    when.push('LOWER(' + q(oc) + ") LIKE '%" + c.match + "%'");
  }
  return when.length ? 'SUM(CASE WHEN ' + when.join(' AND ') + ' THEN ' + expr + ' END)' : 'SUM(' + expr + ')';
}

function partSql(key, c) {
  return classSum('fa', perMonth(key), c);
}

var YEAR_GROUPS = [
  { key: 'di', match: 'direct', pill: 'Direct' },
  { key: 'wh', match: 'warehouse', pill: 'Warehouse' },
  { key: 'tot', match: null, pill: 'Total ' + YEAR }
];
var YEAR_MEASURES = [
  { key: 'inv', label: 'Invoiced Qty', line: 'Sales Invoice', date: 'invoiceDate', value: 'invoicedQty' },
  { key: 'fu', label: 'Forecast Units', line: 'Forecast', date: 'forecastDate', value: 'forecastUnits' },
  { key: 'fv', label: 'Forecast Variance', calc: true }
];

function yearMeasureSql(m, g) {
  var F = function (k) { return q(fieldOf('cf', k)); };
  return classSum('cf', F(m.value), g, F('lineType') + ' = ' + sqlString(m.line) + ' AND ' + inYear(fieldOf('cf', m.date)));
}

function yearCols() {
  var out = [];
  YEAR_GROUPS.forEach(function (g, gi) {
    YEAR_MEASURES.forEach(function (m, mi) {
      out.push({ key: g.key + '_' + m.key, g: g, m: m, first: mi === 0, gi: gi });
    });
  });
  return out;
}
var Y_COLS = yearCols();

function variance(inv, fc) {
  return inv === null && fc === null ? null : (inv || 0) - (fc || 0);
}

function plural(n, word) {
  return fmt.format(n) + ' ' + word + (n === 1 ? '' : 's');
}

function numText(v) {
  return v === null ? '–' : fmt.format(v);
}

function accuracy(max, variance) {
  if (max === null) return null;
  if (max <= 0) return 0;
  if (variance === null) return null;
  return 1 - variance / max;
}

function num(x) {
  return x === null || x === undefined || x === '' || !isFinite(Number(x)) ? null : Number(x);
}

var pctFmt = new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 });

function pctText(v) {
  return v === null ? '–' : pctFmt.format(v);
}


var VIEWS = [
  { id: 'items', ds: 'fa', label: 'Item Forecast Accuracy', title: 'Item Forecast Accuracy', sub: 'By item primary supplier · Warehouse vs Direct',
    dims: ['supplier', 'item', 'itemDesc'], merge: 1, activeOnly: true,
    needs: ['forecastDate', 'qMax', 'qVar', 'qMonths'], icon: 'M4 7h16M4 12h16M4 17h10' },
  { id: 'year', ds: 'cf', label: 'Item Invoiced vs Forecast', title: 'Item Invoiced vs Forecast', sub: 'Direct · Warehouse · Total ' + YEAR,
    dims: ['item', 'itemDesc'], merge: 0, year: true,
    needs: ['lineType', 'forecastDate', 'forecastUnits', 'invoiceDate', 'invoicedQty'], icon: 'M4 19V5M4 19h16M8 15v-4M12 15V8M16 15v-6' }
];

var DIM_WIDTH = { supplier: 210, item: 92, itemDesc: 300 };
var PAGE = 300;

var activeTab = 'items';
try { activeTab = window.localStorage.getItem('dw-tab') || activeTab; } catch (e) {  }
if (!VIEWS.some(function (v) { return v.id === activeTab; })) activeTab = 'items';

var viewData = {};
var viewSort = {};
var viewShown = {};
var loadSeq = 0;

function viewById(id) { return VIEWS.filter(function (v) { return v.id === id; })[0]; }

function activeView() {
  var v = viewById(activeTab);
  return { id: v.id, ds: v.ds, view: v };
}

function canLoad(v) {
  return !dsFailed[v.ds] && v.needs.concat(v.dims).every(function (k) { return fieldOf(v.ds, k); });
}

function viewSql(v) {
  var dims = v.dims.map(function (k) { return q(fieldOf(v.ds, k)); });
  var sel = [];
  if (v.year) {
    Y_COLS.forEach(function (c) { if (!c.m.calc) sel.push(yearMeasureSql(c.m, c.g) + ' AS ' + c.key); });
  } else {
    ACC_COLS.forEach(function (c) {
      sel.push(partSql('qMax', c) + ' AS ' + c.key + '_m', partSql('qVar', c) + ' AS ' + c.key + '_v');
    });
  }
  return 'SELECT ' + dims.join(', ') + ', ' + sel.join(', ') + ' FROM ' + DATASETS[v.ds].alias + whereForView(v, v.ds, null) +
    ' GROUP BY ' + dims.join(', ') + ' LIMIT 50000';
}

function addAccuracy(r) {
  ACC_COLS.forEach(function (c) { r[c.key] = accuracy(r[c.key + 'M'], r[c.key + 'V']); });
  return r;
}

function toRows(v, rows) {
  var nd = v.dims.length;
  var out = [];
  rows.forEach(function (r) {
    var row = { keys: r.slice(0, nd).map(function (x) { var s = toText(x).trim(); return s === '' ? '(Blank)' : s; }) };
    var any = false;
    if (v.year) {
      var i = nd;
      Y_COLS.forEach(function (c) { if (!c.m.calc) { row[c.key] = num(r[i++]); if (row[c.key]) any = true; } });
      YEAR_GROUPS.forEach(function (g) { row[g.key + '_fv'] = variance(row[g.key + '_inv'], row[g.key + '_fu']); });
      if (any) out.push(row);
      return;
    }
    ACC_COLS.forEach(function (c, i) {
      row[c.key + 'M'] = num(r[nd + i * 2]);
      row[c.key + 'V'] = num(r[nd + i * 2 + 1]);
      if (row[c.key + 'M'] !== null) any = true;
    });
    if (any) out.push(addAccuracy(row));
  });
  return out;
}

function totalsOf(v, rows) {
  var t = {};
  if (v.year) {
    Y_COLS.forEach(function (c) {
      var s = null;
      rows.forEach(function (r) { if (r[c.key] !== null) s = (s || 0) + r[c.key]; });
      t[c.key] = s;
    });
    return t;
  }
  ACC_COLS.forEach(function (c) {
    var m = null, va = null;
    rows.forEach(function (r) {
      if (r[c.key + 'M'] !== null) m = (m || 0) + r[c.key + 'M'];
      if (r[c.key + 'V'] !== null) va = (va || 0) + r[c.key + 'V'];
    });
    t[c.key + 'M'] = m;
    t[c.key + 'V'] = va;
  });
  return addAccuracy(t);
}

function loadView(v) {
  var key = whereForView(v, v.ds, null);
  if (viewData[v.id] && viewData[v.id].key === key) return Promise.resolve(viewData[v.id]);
  return runSql(v.ds, viewSql(v)).then(function (rows) {
    var list = toRows(v, rows);
    viewData[v.id] = { key: key, rows: list, totals: totalsOf(v, list) };
    viewShown[v.id] = PAGE;
    return viewData[v.id];
  });
}

function sortedRows(v, rows) {
  var s = viewSort[v.id] || { key: null, dir: 1 };
  var di = s.key ? v.dims.indexOf(s.key) : -1;
  var grouped = (v.merge || 0) > 0;
  var list = rows.slice();
  list.sort(function (a, b) {
    if (grouped || di === 0) {
      var g = collator.compare(a.keys[0], b.keys[0]) * (di === 0 ? s.dir : 1);
      if (g) return g;
    }
    if (s.key && di === -1) {
      var x = a[s.key], y = b[s.key];
      if (x !== y) {
        if (x === null) return 1;
        if (y === null) return -1;
        return (x - y) * s.dir;
      }
    } else if (di > 0) {
      var c = collator.compare(a.keys[di], b.keys[di]) * s.dir;
      if (c) return c;
    }
    for (var i = grouped ? 1 : 0; i < a.keys.length; i++) { var cc = collator.compare(a.keys[i], b.keys[i]); if (cc) return cc; }
    return 0;
  });
  return list;
}

function sortBtn(v, key, html) {
  var s = viewSort[v.id] || {};
  return '<button type="button" class="npl-sort' + (s.key === key ? ' on' : '') + '" data-sort="' + key + '" title="Sort">' + html + '</button>';
}

function yearTableHtml(v) {
  var data = viewData[v.id];
  var left = 0;
  var frz = v.dims.map(function (k, i) {
    var w = DIM_WIDTH[k] || 120;
    var css = 'left:' + left + 'px;width:' + w + 'px;min-width:' + w + 'px;max-width:' + w + 'px';
    left += w;
    return { k: k, css: css, cls: 'npl-frz' + (i === v.dims.length - 1 ? ' npl-frz-last' : '') };
  });
  function colCls(c) {
    return 'npl-num dw-ycol' + (c.first ? ' dw-gstart' : '') + (c.gi % 2 ? ' dw-band' : '') + (c.m.calc ? ' dw-diff' : '') + (c.g.match ? '' : ' dw-total');
  }
  var head = '<thead><tr>' + frz.map(function (c) {
    return '<th class="' + c.cls + '" rowspan="2" style="' + c.css + '"><div class="npl-hpill"></div>' + sortBtn(v, c.k, esc(FIELDS[c.k].label)) + '</th>';
  }).join('') + YEAR_GROUPS.map(function (g, gi) {
    return '<th class="dw-group dw-gstart' + (gi % 2 ? ' dw-band' : '') + '" colspan="' + YEAR_MEASURES.length + '"><div class="npl-hpill has">' +
      '<span class="month-pill' + (g.match ? '' : ' current') + '">' + esc(g.pill) + '</span></div></th>';
  }).join('') + '</tr><tr class="dw-head2">' + Y_COLS.map(function (c) {
    return '<th class="' + colCls(c) + '">' + sortBtn(v, c.key, esc(c.m.label)) + '</th>';
  }).join('') + '</tr></thead>';

  var ncol = v.dims.length + Y_COLS.length;
  if (!data.rows.length) {
    return head + '<tbody><tr><td class="fr-empty" colspan="' + ncol + '">No invoiced or forecast units for these filters in ' + YEAR + '.</td></tr></tbody>';
  }
  var rows = sortedRows(v, data.rows);
  var shown = rows.slice(0, viewShown[v.id] || PAGE);
  function cells(r) {
    return Y_COLS.map(function (c) {
      var x = r[c.key];
      return '<td class="' + colCls(c) + (x === null || x === 0 ? ' zero' : '') + (x < 0 ? ' dw-neg' : '') + '">' + numText(x) + '</td>';
    }).join('');
  }
  var body = '<tr class="npl-total">' + frz.map(function (c, i) {
    return '<td class="' + c.cls + '" style="' + c.css + '">' + (i === 0 ? 'Total' : i === 1 ? plural(rows.length, 'item') : '') + '</td>';
  }).join('') + cells(data.totals) + '</tr>';
  body += shown.map(function (r) {
    return '<tr>' + frz.map(function (c, i) {
      return '<td class="' + c.cls + (c.k === 'item' ? ' npl-id' : '') + '" style="' + c.css + '" title="' + esc(r.keys[i]) + '">' + esc(r.keys[i]) + '</td>';
    }).join('') + cells(r) + '</tr>';
  }).join('');
  var more = rows.length > shown.length
    ? '<tr class="npl-more-row"><td colspan="' + ncol + '"><button type="button" class="npl-more" data-more="1">Show ' + fmt.format(Math.min(PAGE, rows.length - shown.length)) +
      ' more · ' + fmt.format(shown.length) + ' of ' + fmt.format(rows.length) + ' rows shown</button></td></tr>'
    : '';
  return head + '<tbody>' + body + more + '</tbody>';
}

function tableHtml(v) {
  if (v.year) return yearTableHtml(v);
  var data = viewData[v.id];
  var left = 0;
  var frz = v.dims.map(function (k, i) {
    var w = DIM_WIDTH[k] || 120;
    var css = 'left:' + left + 'px;width:' + w + 'px;min-width:' + w + 'px;max-width:' + w + 'px';
    left += w;
    return { k: k, css: css, last: i === v.dims.length - 1 };
  });
  function cellCss(c) { return 'npl-frz' + (c.last ? ' npl-frz-last' : ''); }
  function th(cls, style, pill, key, name) {
    return '<th class="' + cls + '"' + style + '><div class="npl-hpill' + (pill ? ' has' : '') + '">' + pill + '</div>' + sortBtn(v, key, name) + '</th>';
  }
  var head = '<thead><tr>' + frz.map(function (c) {
    return th(cellCss(c), ' style="' + c.css + '"', '', c.k, esc(FIELDS[c.k].label));
  }).join('') + ACC_COLS.map(function (c) {
    return th('npl-num dw-acc' + (c.match ? '' : ' dw-total'), '', '<span class="month-pill' + (c.match ? '' : ' current') + '">' + c.pill + '</span>', c.key, c.label);
  }).join('') + '</tr></thead>';

  var ncol = v.dims.length + ACC_COLS.length;
  if (!data.rows.length) {
    return head + '<tbody><tr><td class="fr-empty" colspan="' + ncol + '">No forecast accuracy for these filters in ' + esc(quartersLabel()) + '.</td></tr></tbody>';
  }
  var rows = sortedRows(v, data.rows);
  var shown = rows.slice(0, viewShown[v.id] || PAGE);
  function accCells(r) {
    return ACC_COLS.map(function (c) {
      return '<td class="npl-num dw-acc' + (c.match ? '' : ' dw-total') + (r[c.key] === null ? ' zero' : '') + '">' + pctText(r[c.key]) + '</td>';
    }).join('');
  }
  var groups = {};
  rows.forEach(function (r) { groups[r.keys[0]] = true; });
  var body = '<tr class="npl-total">' + frz.map(function (c, i) {
    return '<td class="' + cellCss(c) + '" style="' + c.css + '">' + (i === 0 ? 'Total · ' + plural(Object.keys(groups).length, 'supplier') + ' · ' + plural(rows.length, 'item') : '') + '</td>';
  }).join('') + accCells(data.totals) + '</tr>';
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
    }).join('') + accCells(r) + '</tr>';
  }).join('');
  var more = rows.length > shown.length
    ? '<tr class="npl-more-row"><td colspan="' + ncol + '"><button type="button" class="npl-more" data-more="1">Show ' + fmt.format(Math.min(PAGE, rows.length - shown.length)) +
      ' more · ' + fmt.format(shown.length) + ' of ' + fmt.format(rows.length) + ' rows shown</button></td></tr>'
    : '';
  return head + '<tbody>' + body + more + '</tbody>';
}


var ACC_GOOD = 0.80;
var ACC_WARN = 0.70;

function band(v) {
  if (v === null) return 'none';
  return v >= ACC_GOOD ? 'good' : v >= ACC_WARN ? 'warn' : 'poor';
}

var CARD_FROM = -QUARTER_PILLS;

var cardData = null;
var cardSeq = 0;

function cardSql() {
  var v = viewById('items');
  var col = q(fieldOf('fa', 'forecastDate'));
  var sel = [];
  for (var o = CARD_FROM; o <= 0; o++) {
    var inQ = col + " >= '" + isoDay(quarterStart(o)) + "' AND " + col + " < '" + isoDay(quarterStart(o + 1)) + "'";
    ACC_COLS.forEach(function (c) {
      sel.push(classSum('fa', perMonth('qMax'), c, inQ) + ' AS q' + (o - CARD_FROM) + '_' + c.key + '_m',
        classSum('fa', perMonth('qVar'), c, inQ) + ' AS q' + (o - CARD_FROM) + '_' + c.key + '_v');
    });
  }
  var where = whereForView(v, 'fa', null, true);
  var range = col + " >= '" + isoDay(quarterStart(CARD_FROM)) + "' AND " + col + " < '" + isoDay(quarterStart(1)) + "'";
  return 'SELECT ' + sel.join(', ') + ' FROM ' + DATASETS.fa.alias + (where ? where + ' AND ' : ' WHERE ') + range;
}

function cardTotals(rows) {
  var r = rows[0] || [];
  var out = {}, i = 0;
  for (var o = CARD_FROM; o <= 0; o++) {
    var tq = {};
    ACC_COLS.forEach(function (c) { tq[c.key + 'M'] = num(r[i++]); tq[c.key + 'V'] = num(r[i++]); });
    out[o] = addAccuracy(tq);
  }
  return out;
}

function loadCards() {
  var v = viewById('items');
  if (!canLoad(v)) { renderCards(false); return; }
  var key = whereForView(v, 'fa', null, true);
  if (cardData && cardData.key === key) { renderCards(false); return; }
  var seq = ++cardSeq;
  renderCards(true);
  runSql('fa', cardSql()).then(function (rows) {
    if (seq !== cardSeq) return;
    cardData = { key: key, q: cardTotals(rows) };
    renderCards(false);
  }).catch(function (err) {
    if (seq !== cardSeq) return;
    console.error('Direct/Warehouse: could not load the KPI cards', err);
    cardData = null;
    renderCards(false);
  });
}

function sparkline(c, cls) {
  var pts = sparkPoints(c);
  var vals = pts.filter(function (v) { return v !== null; });
  if (vals.length < 2) return '<div class="fr-spark empty">Not enough quarters to chart</div>';
  var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
  if (hi - lo < 0.02) { lo -= 0.01; hi += 0.01; }
  var W = 160, H = 38, P = 3, n = pts.length - 1;
  var coords = [];
  pts.forEach(function (v, i) {
    if (v === null) return;
    coords.push([P + i * (W - 2 * P) / n, H - P - (v - lo) / (hi - lo) * (H - 2 * P), i]);
  });
  var line = coords.map(function (pt, i) { return (i ? 'L' : 'M') + pt[0].toFixed(1) + ' ' + pt[1].toFixed(1); }).join(' ');
  var area = line + ' L' + coords[coords.length - 1][0].toFixed(1) + ' ' + H + ' L' + coords[0][0].toFixed(1) + ' ' + H + ' Z';
  var dots = coords.filter(function (pt) { return quarters.indexOf(pt[2] - (QUARTER_PILLS - 1)) !== -1; });
  return '<svg class="fr-spark ' + cls + '" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="area" d="' + area + '"/><path class="line" d="' + line + '"/>' +
    dots.map(function (dot) { return '<circle cx="' + dot[0].toFixed(1) + '" cy="' + dot[1].toFixed(1) + '" r="3.2"/>'; }).join('') + '</svg>';
}

function cardAccuracy(qs, key) {
  var t2 = {};
  t2[key + 'M'] = null; t2[key + 'V'] = null;
  for (var i = 0; i < qs.length; i++) {
    var x = cardData.q[qs[i]];
    if (!x) return null;
    if (x[key + 'M'] !== null) t2[key + 'M'] = (t2[key + 'M'] || 0) + x[key + 'M'];
    if (x[key + 'V'] !== null) t2[key + 'V'] = (t2[key + 'V'] || 0) + x[key + 'V'];
  }
  return accuracy(t2[key + 'M'], t2[key + 'V']);
}

function priorQuarters(qs) {
  if (!isContiguousQ(qs)) return null;
  var s = sortedQuarters(qs), out = [];
  for (var o = s[0] - s.length; o < s[0]; o++) out.push(o);
  return out[0] >= CARD_FROM ? out : null;
}

var ptsFmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function sparkPoints(c) {
  var pts = [];
  for (var o = -(QUARTER_PILLS - 1); o <= 0; o++) pts.push(cardData.q[o][c.key]);
  return pts;
}

function cardTitle(c) {
  return c.pill + ' Quarterly Forecast Accuracy %';
}

function cardStats(c) {
  var prior = priorQuarters(quarters);
  var val = cardAccuracy(quarters, c.key), prev = prior ? cardAccuracy(prior, c.key) : null;
  var out = { val: val, pts: null, vs: '' };
  if (val !== null && prev !== null) {
    out.pts = (val - prev) * 100;
    out.vs = prior.length === 1 ? quarterLabel(prior[0], true) : 'prior ' + prior.length + ' qtrs';
  }
  return out;
}

var cardsShown = false;

function renderCards(loading) {
  var usable = fieldsResolved && canLoad(viewById('items'));
  cardsShown = !(loading || !fieldsResolved || !usable || !cardData);
  $('#fr-kpis').innerHTML = ACC_COLS.map(function (c) {
    var title = cardTitle(c);
    if (loading || !fieldsResolved || !usable || !cardData) {
      var wait = loading || !fieldsResolved;
      return '<button type="button" class="fr-card' + (wait ? ' loading' : ' off') + '" data-card="' + c.key + '">' +
        '<span class="fr-card-title">' + esc(title) + '</span>' +
        '<span class="fr-card-value">' + (wait ? '<i class="fr-shimmer"></i>' : '–') + '</span>' +
        '<span class="fr-card-sub">' + (wait ? '&nbsp;' : !usable ? 'Fields not found in the dataset' : 'Couldn\'t load') + '</span></button>';
    }
    var st = cardStats(c);
    var val = st.val;
    var cls = band(val);
    var delta = '';
    if (st.pts !== null) {
      var pts = st.pts;
      var dir = Math.abs(pts) < 0.05 ? 'flat' : pts > 0 ? 'up' : 'down';
      delta = '<span class="fr-delta ' + dir + '">' + (dir === 'up' ? '▲' : dir === 'down' ? '▼' : '■') + ' ' +
        ptsFmt.format(Math.abs(pts)) + ' pts <em>vs ' + esc(st.vs) + '</em></span>';
    }
    return '<button type="button" class="fr-card ' + cls + (c.match ? '' : ' dw-card-total') + '" data-card="' + c.key + '" title="Open Item Forecast Accuracy">' +
      '<span class="fr-card-title">' + esc(title) + '</span>' +
      '<span class="fr-card-row"><span class="fr-card-value">' + pctText(val) + '</span>' + delta + '</span>' +
      '<span class="fr-card-sub">' + esc(quartersLabel() + ' · ' + quartersMonths()) + (quarters.indexOf(0) !== -1 ? ' · to date' : '') + '</span>' +
      sparkline(c, cls) +
    '</button>';
  }).join('');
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
    count = v.year ? fmt.format(d.rows.length) + ' items'
      : fmt.format(n) + ' supplier' + (n === 1 ? '' : 's') + ' · ' + fmt.format(d.rows.length) + ' items';
  }
  $('#fr-toolbar').innerHTML = '<div class="fr-tb-left"><h2 class="fr-table-title">' + esc(v.title) + '</h2></div>' +
    '<div class="fr-tb-right"><span class="fr-row-count">' + count + '</span></div>';
}

function renderTable() {
  var v = viewById(activeTab);
  var table = $('#fr-table');
  table.innerHTML = tableHtml(v);
  if (table.tHead) {
    var hAll = table.tHead.getBoundingClientRect().height;
    var h2 = table.tHead.querySelector('tr.dw-head2');
    if (h2) {
      var h1 = table.tHead.rows[0].querySelector('th.dw-group').getBoundingClientRect().height;
      Array.prototype.forEach.call(h2.cells, function (c) { c.style.top = h1 + 'px'; });
    }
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
    progressFail();
    table.innerHTML = '<tbody><tr><td class="fr-empty">This table needs fields the dataset doesn\'t have (see the notice above).</td></tr></tbody>';
    updateExportButton();
    return Promise.resolve();
  }
  if (viewData[v.id] && viewData[v.id].key === whereFor(v.ds, null)) { renderTable(); updateExportButton(); progressDone(); return Promise.resolve(); }
  table.innerHTML = '<tbody>' + new Array(8).join('<tr class="fr-skel"><td><i class="fr-shimmer"></i></td></tr>') + '</tbody>';
  progressStart('Loading ' + v.title);
  progressSet(40, 85);
  return loadView(v).then(function () {
    if (seq !== loadSeq) return;
    renderTable();
    progressDone();
    updateExportButton();
  }).catch(function (err) {
    if (seq !== loadSeq) return;
    console.error('Direct/Warehouse: could not load ' + v.title, err);
    progressFail();
    table.innerHTML = '<tbody><tr><td class="fr-empty error">Couldn\'t load this table. Check the browser console for details.</td></tr></tbody>';
  });
}

function setTab(id) {
  if (id === activeTab) return;
  activeTab = id;
  try { window.localStorage.setItem('dw-tab', id); } catch (e) {  }
  renderPeriodBar();
  updateFilterLabels();
  showActive();
}

function reloadAll() {
  if (!fieldsResolved) return;
  loadCards();
  showActive();
}


var exporting = false;

function updateExportButton() {
  var btn = $('#export');
  var v = viewById(activeTab);
  var d = viewData[v.id];
  btn.disabled = exporting || !fieldsResolved;
  btn.title = 'Pick a table and its columns to download as an Excel or CSV file';
}

function csvCell(x) {
  if (x === null || x === undefined) return '';
  var s = String(x);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

var XL = { navy: '1E3A5F', headBand: '274B75', band: 'F6F9FC', diff: 'EEF6FF', neg: '9A2614', zero: 'B7C1CF' };

function exportColumns(v) {
  var dims = v.dims.map(function (k, i) {
    var strong = k === 'item' || i < (v.merge || 0);
    return { label: FIELDS[k].label, type: 'text', get: function (r) { return r.keys[i]; },
      bold: strong || undefined, color: strong ? XL.navy : undefined };
  });
  if (v.year) {
    return [{ label: 'Year', type: 'text', get: function () { return YEAR; } }].concat(dims, Y_COLS.map(function (c) {
      var total = !c.g.match;
      return { label: (c.g.match ? c.g.pill + ' ' : '') + c.m.label + (c.g.match ? '' : ' (Total ' + YEAR + ')'), type: 'num', decimals: 0,
        get: function (r) { return r[c.key] === null ? '' : r[c.key]; },
        headFill: c.gi % 2 ? XL.headBand : undefined,
        fill: c.m.calc ? XL.diff : c.gi % 2 ? XL.band : undefined,
        bold: total || undefined, color: total ? XL.navy : undefined,
        style: function (x) {
          if (typeof x !== 'number') return null;
          if (x < 0) return { color: XL.neg };
          if (x === 0 && !total) return { color: XL.zero };
          return null;
        } };
    }));
  }
  return [{ label: 'Quarter', type: 'text', get: function () { return quartersLabel(); } }].concat(dims, ACC_COLS.map(function (c) {
    var total = !c.match;
    return { label: c.csv, type: 'pct', get: function (r) { return r[c.key] === null ? '' : Math.round(r[c.key] * 1000) / 10; },
      cell: function (r) { return r[c.key]; },
      bold: total || undefined, color: total ? XL.navy : undefined };
  }));
}

function exportBaseName(v) {
  return v.year ? 'direct-warehouse-invoiced-vs-forecast-' + YEAR : 'direct-warehouse-accuracy-' + quartersLabel().replace(/[^A-Za-z0-9]+/g, '-').replace(/-+$/, '');
}

function exportCsv(v, keep) {
  v = v || viewById(activeTab);
  var d = viewData[v.id];
  if (!d) return;
  var cols = exportColumns(v);
  keep = keep || cols.map(function (c, i) { return i; });
  var lines = [keep.map(function (i) { return csvCell(cols[i].label); }).join(',')];
  sortedRows(v, d.rows).forEach(function (r) {
    lines.push(keep.map(function (i) { return csvCell(cols[i].get(r)); }).join(','));
  });
  downloadCsv(lines, exportBaseName(v));
}

function summaryBlocks() {
  if (!cardsShown) return null;
  var stats = ACC_COLS.map(cardStats);
  var anyDelta = stats.some(function (s) { return s.pts !== null; });
  var columns = [{ label: 'Card' }, { label: 'Accuracy', type: 'pct' }];
  if (anyDelta) columns.push({ label: 'Change vs prior (pts)', type: 'num', decimals: 1 }, { label: 'Compared with' });
  var rows = ACC_COLS.map(function (c, i) {
    var s = stats[i];
    var row = [cardTitle(c), s.val];
    if (anyDelta) row.push(s.pts === null ? null : Math.round(s.pts * 10) / 10 || 0, s.pts === null ? '' : 'vs ' + s.vs);
    return row;
  });
  var cats = [];
  for (var o = -(QUARTER_PILLS - 1); o <= 0; o++) cats.push(quarterLabel(o, true));
  var series = ACC_COLS.map(function (c) { return { name: c.pill, values: sparkPoints(c) }; });
  return [
    { title: 'Quarterly Forecast Accuracy % · ' + quartersLabel() + ' · ' + quartersMonths() + (quarters.indexOf(0) !== -1 ? ' · to date' : ''), columns: columns, rows: rows },
    { title: 'By quarter · last ' + QUARTER_PILLS + ' quarters (' + quarterLabel(0, true) + ' is to date)', chartTitle: 'Quarterly Forecast Accuracy %',
      chart: 'line', format: 'pct', categoryLabel: 'Quarter', categories: cats, series: series, min: chartFloor(series) }
  ];
}

function chartFloor(series) {
  var vals = [];
  series.forEach(function (s) { s.values.forEach(function (x) { if (x !== null) vals.push(x); }); });
  if (!vals.length) return 0;
  var least = Math.min.apply(null, vals);
  var lo = Math.floor((least - 0.1) * 10) / 10;
  return least >= 0 ? Math.max(0, lo) : lo;
}

function downloadXlsx(picks) {
  var sheets = [];
  var summary = summaryBlocks();
  if (summary) sheets.push({ name: 'Summary', blocks: summary });
  picks.forEach(function (p) {
    var v = p.v, cols = exportColumns(v);
    var keep = p.keep || cols.map(function (c, i) { return i; });
    sheets.push({
      name: v.title,
      title: 'Direct/Warehouse · ' + v.title,
      columns: keep.map(function (i) {
        var c = cols[i];
        return { label: c.label, type: c.type, decimals: c.decimals, fill: c.fill, color: c.color, bold: c.bold, headFill: c.headFill, headColor: c.headColor, style: c.style };
      }),
      rows: sortedRows(v, viewData[v.id].rows).map(function (r) { return keep.map(function (i) { return cols[i].cell ? cols[i].cell(r) : cols[i].get(r); }); })
    });
  });
  var hasAcc = picks.some(function (p) { return !p.v.year; });
  var hasYear = picks.some(function (p) { return p.v.year; });
  var notes = [];
  if (summary || hasAcc) {
    notes.push('Quarters (Forecast Date): ' + quartersLabel() + ' · ' + quartersMonths() + (quarters.indexOf(0) !== -1 ? ' · to date' : ''));
    notes.push((hasAcc ? 'Item Forecast Accuracy' : 'Summary cards (Item Forecast Accuracy)') + ': Replenishment Status = Active (always applied). ' +
      'Quarterly Forecast Accuracy % = 1 − SUM(Quarter Variance ÷ Months Represented in Quarter) ÷ SUM(Quarter Max ÷ Months Represented in Quarter).');
  }
  if (hasYear) {
    notes.push('Item Invoiced vs Forecast: ' + yearMonths() + '. Invoiced Qty by Invoice Date, Forecast Units by Forecast Date; ' +
      'Forecast Variance = Invoiced Qty − Forecast Units (+ = sold more than forecast).');
  }
  var base = picks.length === 1 ? exportBaseName(picks[0].v)
    : 'direct-warehouse-' + picks.map(function (p) { return exportBaseName(p.v).replace(/^direct-warehouse-/, ''); }).join('-and-');
  return AbcExcel.download({
    fileName: base + '-' + ymd(now),
    title: 'Direct/Warehouse Forecast Accuracy % Change',
    filters: AbcExcel.pageFilters(selected),
    notes: notes,
    sheets: sheets
  });
}

function exportFile(picks, format) {
  if (format === 'csv') {
    picks.forEach(function (p, k) { setTimeout(function () { exportCsv(p.v, p.keep); }, k * 700); });
    return;
  }
  if (exporting || !picks.every(function (p) { return viewData[p.v.id]; })) return;
  var btn = $('#export');
  exporting = true;
  btn.textContent = 'Exporting...';
  updateExportButton();
  progressStop();
  progressStart('Building Excel file');
  progressSet(40, 95);
  var job;
  try { job = downloadXlsx(picks); } catch (err) { job = Promise.reject(err); }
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

var EXPORT_TABLES = VIEWS.map(function (v) { return { id: v.id, label: v.title }; });
var epPicked = [];
var epRows = {};
var epSeq = 0;

function epSavedCols(id) {
  try { var x = JSON.parse(window.localStorage.getItem('dw-export-columns-' + id)); return Array.isArray(x) ? x : null; } catch (e) { return null; }
}

function openExportPicker() {
  var box = $('#export-picker');
  box.querySelector('.ep-tables').innerHTML = EXPORT_TABLES.map(function (x) {
    var ok = canLoad(viewById(x.id));
    return '<label class="ep-table' + (ok ? '' : ' off') + '"><input type="checkbox" name="ep-table" value="' + x.id + '"' + (ok ? '' : ' disabled') + '><span>' + esc(x.label) + '</span></label>';
  }).join('');
  epSeq++;
  epRows = {};
  box.querySelector('.ep-list').innerHTML = '';
  box.hidden = false;
  var start = box.querySelector('input[name="ep-table"][value="' + activeTab + '"]:not(:disabled)');
  if (start) start.checked = true;
  pickExportTables();
}

function epPeriod(v) {
  return v.year ? yearMonths() : quartersLabel();
}

function rowsText(n) {
  return fmt.format(n) + ' row' + (n === 1 ? '' : 's');
}

function pickExportTables() {
  var box = $('#export-picker');
  var seq = epSeq;
  epPicked = [].map.call(box.querySelectorAll('input[name="ep-table"]:checked'), function (x) { return x.value; });
  box.querySelector('.ep-step2').hidden = !epPicked.length;
  var prev = {};
  [].forEach.call(box.querySelectorAll('.ep-list input[data-t]'), function (x) {
    (prev[x.getAttribute('data-t')] = prev[x.getAttribute('data-t')] || {})[x.getAttribute('data-i')] = x.checked;
  });
  var multi = epPicked.length > 1;
  box.querySelector('.ep-list').innerHTML = epPicked.map(function (id) {
    var v = viewById(id), saved = epSavedCols(id);
    return (multi ? '<div class="ep-group-title">' + esc(v.title) + ' <span data-rows="' + id + '"></span></div>' : '') +
      exportColumns(v).map(function (c, i) {
        var on = prev[id] && prev[id][i] !== undefined ? prev[id][i] : !saved || saved.indexOf(c.label) !== -1;
        return '<label class="ep-item"><input type="checkbox" data-t="' + id + '" data-i="' + i + '"' + (on ? ' checked' : '') + '><span>' + esc(c.label) + '</span></label>';
      }).join('');
  }).join('');
  updateExportPicker();
  epPicked.forEach(function (id) {
    if (typeof epRows[id] === 'number' || epRows[id] === null) return;
    var v = viewById(id);
    epRows[id] = null;
    loadView(v).then(function (d) {
      if (seq !== epSeq) return;
      epRows[id] = d.rows.length;
      updateExportPicker();
    }).catch(function (err) {
      if (seq !== epSeq) return;
      console.error('Export: could not load ' + v.title, err);
      epRows[id] = false;
      updateExportPicker();
    });
  });
}

function pickedCols(id) {
  return [].map.call(document.querySelectorAll('#export-picker .ep-list input[data-t="' + id + '"]:checked'), function (x) { return Number(x.getAttribute('data-i')); });
}

function updateExportPicker() {
  var box = $('#export-picker');
  var picked = 0, total = 0, rows = 0, counting = false, failed = false, ready = epPicked.length > 0;
  epPicked.forEach(function (id) {
    var v = viewById(id), n = pickedCols(id).length, r = epRows[id];
    picked += n;
    total += exportColumns(v).length;
    if (r === null || r === undefined) counting = true;
    else if (r === false) failed = true;
    else rows += r;
    if (typeof r !== 'number' || r === 0 || !n) ready = false;
    var label = box.querySelector('[data-rows="' + id + '"]');
    if (label) label.textContent = '· ' + (r === false ? 'couldn\'t load' : typeof r === 'number' ? rowsText(r) + ' · ' + epPeriod(v) : 'counting rows...') + (n ? '' : ' · no columns ticked');
  });
  var countEl = box.querySelector('.ep-rows');
  if (!epPicked.length) countEl.textContent = '';
  else if (failed) countEl.textContent = 'Couldn\'t load ' + (epPicked.length > 1 ? 'one of the tables.' : 'this table.');
  else if (counting) countEl.textContent = 'Counting rows...';
  else if (epPicked.length === 1) countEl.textContent = rowsText(rows) + ' to export · ' + epPeriod(viewById(epPicked[0]));
  else countEl.textContent = rowsText(rows) + ' to export from ' + epPicked.length + ' tables';
  box.querySelector('.ep-count').textContent = epPicked.length ? picked + ' of ' + total + ' columns' : '';
  box.querySelector('.ep-submit').disabled = !ready;
}

function closeExportPicker() {
  epSeq++;
  $('#export-picker').hidden = true;
}

function downloadCsv(lines, name) {
  var blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  var link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name + '-' + ymd(now) + '.csv';
  document.body.appendChild(link);
  link.click();
  setTimeout(function () { URL.revokeObjectURL(link.href); link.remove(); }, 1000);
}


function wireDashboard() {
  $('#fr-tabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]');
    if (b) setTab(b.getAttribute('data-tab'));
  });
  $('#fr-kpis').addEventListener('click', function (e) {
    if (e.target.closest('[data-card]')) setTab('items');
  });
  $('#fr-period').addEventListener('click', function (e) {
    var b = e.target.closest('[data-quarter]');
    if (!b) return;
    e.stopPropagation();
    var o = Number(b.getAttribute('data-quarter'));
    var next;
    if (e.shiftKey) {
      next = [];
      for (var k = Math.min(o, quarterAnchor); k <= Math.max(o, quarterAnchor); k++) next.push(k);
    } else if (quarters.indexOf(o) !== -1) {
      if (quarters.length === 1) return;
      next = quarters.filter(function (x) { return x !== o; });
    } else {
      next = quarters.concat([o]);
    }
    quarterAnchor = o;
    quarters = sortedQuarters(next);
    renderPeriodBar();
    onFiltersChanged();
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
  $('#export').addEventListener('click', function (e) {
    e.stopPropagation();
    if (!$('#export').disabled) openExportPicker();
  });
  $('#export-picker').addEventListener('change', function (e) {
    if (e.target.name === 'ep-table') pickExportTables();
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
      if ($('#export-picker .ep-submit').disabled) return;
      var picks = epPicked.map(function (id) { return { v: viewById(id), keep: pickedCols(id) }; });
      picks.forEach(function (p) {
        var cols = exportColumns(p.v);
        try { window.localStorage.setItem('dw-export-columns-' + p.v.id, JSON.stringify(p.keep.map(function (i) { return cols[i].label; }))); } catch (err) {  }
      });
      closeExportPicker();
      exportFile(picks, AbcExcel.pickedFormat());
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
  renderPeriodBar();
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


console.log('Direct/Warehouse Forecast Accuracy % Change · Version ' + BUILD);
renderDateIndicators();
buildFilters();
renderPeriodBar();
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
    console.error('Could not read the Direct/Warehouse dataset', err);
    progressFail();
    $('#fr-table').innerHTML = '<tbody><tr><td class="fr-empty error">This report isn\'t connected to its dataset yet, or it couldn\'t be read. ' +
      'Check the dataset in manifest.json (alias "forecastaccuracy") and the browser console for details.</td></tr></tbody>';
  });
