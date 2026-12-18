(function () {
  'use strict';

  var ROUTE = '#warehouse-orders-overview';
  var DATASET = 'WarehouseWorkPROD';
  var DATASET_ID = 'YOUR-DATASET-ID';
  var report = document.getElementById('warehouse-orders-report');
  if (!report) return;

  var esc = WR.esc;
  var whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  var pct1 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];

  var COLUMN_NAMES = {
    created: ['Work Header Created Date and Time', 'Work Header Created Date Time'],
    qty: ['Work Quantity'],
    workId: ['Work ID'],
    template: ['WorkTemplateCode'],
    status: ['Line Work Status'],
    workType: ['Line Work Type'],
    workClass: ['Work Class ID', 'workclassid'],
    lineCreated: ['Work Line Created Date', 'Work Line Created Date and Time', 'Work Line Created Date Time'],
    item: ['ABC Item ID'],
    orderType: ['Work Order Type'],
    location: ['Warehouse Location ID'],
    plate: ['Target License Plate ID'],
    lineClose: ['Work Line Closed Date Time']
  };
  var STATUS_NOT_IN = ['Canceled'];
  var WORK_TYPE_IN = ['Pick'];
  var TEMPLATE_NOT_IN = ['Apparel', 'FedEx bulk', 'PTL V2', 'Upper picks', 'work around'];

  var PICK_QTY = {
    label: 'Pick Work Qty',
    workClasses: ['Conveyor', 'SOCS', 'SOFullPL'],
    templateNotIn: TEMPLATE_NOT_IN,
    measure: { fn: 'SUM', key: 'qty' }
  };
  var REC_LINES = {
    label: 'REC Work Lines',
    workClasses: ['PORec'],
    templateNotIn: null,
    measure: { fn: 'COUNT', key: 'workId' }
  };
  var PICK_ITEMS = {
    label: 'Pick Work by Item',
    workClasses: ['Conveyor', 'SOCS', 'SOFullPL'],
    templateIn: ['BULK HTP', 'Blue', 'Brown', 'Cages', 'Case Pick Mod', 'FULL PL Pick - AIR', 'Food',
      'Full PL Pick OB', 'Green', 'HTP', 'M1 Orange', 'M1 White', 'M3 White', 'M4 White', 'PF NONCON',
      'Pink', 'Red', 'SO MOD', 'SO Pick', 'Tote Case'],
    measure: { fn: 'SUM', key: 'qty' },
    dateKey: 'lineCreated',
    months: 12,
    groupKey: 'item'
  };
  var SOURCES = [PICK_QTY, REC_LINES, PICK_ITEMS];
  function sourceKeys(spec) {
    return [spec.dateKey || 'created', 'template', 'status', 'workType', 'workClass', spec.measure.key]
      .concat(spec.groupKey ? [spec.groupKey] : []);
  }

  function normName(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); }

  function makeColumnResolver(alias, names) {
    var cached = null;
    function resolve() {
      if (cached) return cached;
      cached = WR.listColumns(alias).then(
        function (cols) {
          var byNorm = {};
          cols.forEach(function (c) { byNorm[normName(c)] = c; });
          var out = { alias: alias, names: names, byNorm: byNorm, allCols: cols };
          Object.keys(names).forEach(function (k) {
            var hit = names[k].map(function (n) { return byNorm[normName(n)]; }).filter(Boolean)[0];
            if (hit) out[k] = hit;
          });
          return out;
        },
        function (err) {
          console.warn(alias + ': column check skipped.', err);
          var out = { alias: alias, names: names, byNorm: null, allCols: null };
          Object.keys(names).forEach(function (k) { out[k] = names[k][0]; });
          return out;
        });
      cached.catch(function () { cached = null; });
      return cached;
    }
    resolve.reset = function () { cached = null; };
    return resolve;
  }
  function requireKeys(c, keys, resolver) {
    var missing = keys.filter(function (k) { return !c[k]; }).map(function (k) { return c.names[k][0]; });
    if (!missing.length) return c;
    resolver.reset();
    var e = new Error('These columns were not found in the ' + c.alias + ' dataset: ' + missing.join(', ') +
      '.\n\nColumns available in ' + c.alias + ': ' + c.allCols.join(', '));
    e.isFatal = true;
    e.isColumnCheck = true;
    throw e;
  }
  var resolveColumns = makeColumnResolver(DATASET, COLUMN_NAMES);
  function requireColumns(c, spec) { return requireKeys(c, sourceKeys(spec), resolveColumns); }

  var BREAKS = {};
  function mapTo(name, codes) { codes.forEach(function (c) { BREAKS[c.toLowerCase()] = name; }); }
  mapTo('Casepick', ['Food', 'SO Pick', 'BULK HTP', 'Cages', 'HTP', 'PF NONCON']);
  mapTo('M1/M2 White', ['M1 White']);
  mapTo('M1/M2 Orange', ['M1 Orange']);
  mapTo('Orange', ['Tote Case']);
  mapTo('M3/M4 White', ['M3 White', 'M4 White']);
  mapTo('White', ['Case Pick Mod']);
  mapTo('Full Pallet', ['FULL PL Pick - AIR', 'Full PL Pick OB']);
  function templateBreak(code) {
    if (code == null || code === '') return '';
    var s = String(code);
    return BREAKS[s.replace(/\s+$/, '').toLowerCase()] || s;
  }

  function num(v) {
    if (v == null || v === '') return 0;
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }
  function monthKey(v) {
    var d = dayKey(v);
    return d ? d.slice(0, 7) : null;
  }
  function makeRecord(dateValue, code, qty) {
    var d = dayKey(dateValue);
    return { day: d, month: d ? d.slice(0, 7) : null, code: code, qty: num(qty) };
  }

  var MONTHS_BACK = 13;
  function pad(n) { return String(n).padStart(2, '0'); }
  function isoLocal(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dateWindow(months) {
    var t = new Date();
    return {
      from: isoLocal(new Date(t.getFullYear(), t.getMonth() - ((months || MONTHS_BACK) - 1), 1)),
      end: isoLocal(new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1))
    };
  }
  function dayKey(v) {
    if (v == null || v === '') return null;
    var m = /^(\d{4}-\d{2}-\d{2})/.exec(String(v));
    if (m) return m[1];
    var d = WR.parseTimestamp(v);
    return d && !isNaN(d) ? isoLocal(d) : null;
  }

  function notInOrBlank(col, values) {
    var n = WR.sqlName(col);
    return '(' + n + ' IS NULL OR ' + n + ' NOT IN (' + values.map(WR.sqlText).join(', ') + '))';
  }
  function whereSql(c, withPageFilters, spec) {
    var win = dateWindow(spec.months);
    var date = WR.sqlName(c[spec.dateKey || 'created']);
    return ' WHERE ' + date + ' >= ' + WR.sqlText(win.from) +
      ' AND ' + date + ' < ' + WR.sqlText(win.end) +
      (withPageFilters === false ? '' : pageFilterSql(c)) +
      ' AND ' + notInOrBlank(c.status, STATUS_NOT_IN) +
      ' AND ' + WR.sqlName(c.workType) + ' IN (' + WORK_TYPE_IN.map(WR.sqlText).join(', ') + ')' +
      ' AND ' + WR.sqlName(c.workClass) + ' IN (' + spec.workClasses.map(WR.sqlText).join(', ') + ')' +
      (spec.templateNotIn ? ' AND ' + notInOrBlank(c.template, spec.templateNotIn) : '') +
      (spec.templateIn ? ' AND ' + WR.sqlName(c.template) + ' IN (' + spec.templateIn.map(WR.sqlText).join(', ') + ')' : '');
  }
  function rowPasses(c, spec, x) {
    function blank(v) { return v == null || v === ''; }
    var win = dateWindow(spec.months);
    var day = dayKey(x[c[spec.dateKey || 'created']]);
    return day && day >= win.from && day < win.end && pageFilterMatch(c, x) &&
      (blank(x[c.status]) || STATUS_NOT_IN.indexOf(x[c.status]) === -1) &&
      WORK_TYPE_IN.indexOf(x[c.workType]) !== -1 &&
      spec.workClasses.indexOf(x[c.workClass]) !== -1 &&
      (!spec.templateNotIn || blank(x[c.template]) || spec.templateNotIn.indexOf(x[c.template]) === -1) &&
      (!spec.templateIn || spec.templateIn.indexOf(x[c.template]) !== -1);
  }

  function sqlLoader(spec, byDay) {
    return function () {
      return resolveColumns().then(function (c) {
        requireColumns(c, spec);
        var dateExpr = byDay ? 'DATE(' + WR.sqlName(c.created) + ')' : WR.sqlName(c.created);
        var tpl = WR.sqlName(c.template);
        var sql = 'SELECT ' + dateExpr + ', ' + tpl + ', ' + spec.measure.fn + '(' + WR.sqlName(c[spec.measure.key]) + ')' +
          ' FROM ' + DATASET + whereSql(c, true, spec) + ' GROUP BY ' + dateExpr + ', ' + tpl;
        return WR.sqlRows(DATASET, sql).then(function (rows) {
          return rows.map(function (r) { return makeRecord(r[0], r[1], r[2]); });
        });
      });
    };
  }

  function rowLevelLoader(spec) {
    return function () {
      return resolveColumns().then(function (c) {
        requireColumns(c, spec);
        var mcol = c[spec.measure.key];
        var fields = [c.created, c.template, mcol, c.status, c.workType, c.workClass].concat(pageFilterFields(c))
          .filter(function (f, i, a) { return a.indexOf(f) === i; });
        var url = '/data/v1/' + DATASET + '?fields=' + fields.map(encodeURIComponent).join(',');
        return WR.withTimeout(domo.get(url)).then(function (rows) {
          if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
          return rows.filter(function (x) { return rowPasses(c, spec, x); }).map(function (x) {
            var v = x[mcol];
            var value = spec.measure.fn === 'COUNT' ? (v == null || v === '' ? 0 : 1) : v;
            return makeRecord(x[c.created], x[c.template], value);
          });
        });
      });
    };
  }

  function loadRecords(spec, onProgress) {
    if (!WR.hasDomo()) {
      return Promise.reject(new Error('This report needs Domo data. Open the app in Domo (or run it with domo dev).'));
    }
    return WR.runAttempts(spec.label, [
      { name: 'SQL query by day', run: sqlLoader(spec, true) },
      { name: 'SQL query by date-time', run: sqlLoader(spec, false) },
      { name: 'row-level query', run: rowLevelLoader(spec) }
    ], onProgress);
  }

  var PAGE_FILTERS = [
    { key: 'member', label: 'Parent Member Name', names: ['Parent Member Name'] },
    { key: 'so', label: 'ABC SO Number', names: ['ABC SO Number'] },
    { key: 'soMonth', label: 'SO Created Month-Year', names: ['SO Created Month-Year'], derive: 'month' },
    { key: 'soYear', label: 'SO Created Year', names: ['SO Created Year'], derive: 'year' },
    { key: 'item', label: 'ABC Item ID', names: ['ABC Item ID'] }
  ];
  var SO_DATE_NAMES = ['SO Created Date and Time', 'SO Created Date'];
  var pageSel = {};

  function findColumn(byNorm, names) {
    if (!byNorm) return null;
    for (var i = 0; i < names.length; i++) { var hit = byNorm[normName(names[i])]; if (hit) return hit; }
    return null;
  }
  function filterTarget(c, f) {
    var direct = findColumn(c.byNorm, f.names);
    if (direct) return { col: direct, kind: 'text' };
    if (!f.derive) return null;
    var d = findColumn(c.byNorm, SO_DATE_NAMES);
    return d ? { col: d, kind: f.derive } : null;
  }
  function valueRange(kind, v) {
    if (kind === 'month') {
      var y = +v.slice(0, 4), m = +v.slice(5, 7);
      return [v + '-01', (m === 12 ? y + 1 : y) + '-' + pad(m === 12 ? 1 : m + 1) + '-01'];
    }
    return [v + '-01-01', (+v + 1) + '-01-01'];
  }
  function filterCondition(t, sel) {
    var n = WR.sqlName(t.col);
    var vals = Array.from(sel).filter(function (v) { return v !== ''; });
    var parts = [];
    if (t.kind === 'text') {
      if (vals.length) parts.push(n + ' IN (' + vals.map(WR.sqlText).join(', ') + ')');
      if (sel.has('')) parts.push('(' + n + ' IS NULL OR ' + n + " = '')");
    } else {
      vals.forEach(function (v) {
        var r = valueRange(t.kind, v);
        parts.push('(' + n + ' >= ' + WR.sqlText(r[0]) + ' AND ' + n + ' < ' + WR.sqlText(r[1]) + ')');
      });
      if (sel.has('')) parts.push(n + ' IS NULL');
    }
    return parts.length ? '(' + parts.join(' OR ') + ')' : '1 = 0';
  }
  function pageFilterSql(c) {
    return PAGE_FILTERS.map(function (f) {
      var t = pageSel[f.key] && filterTarget(c, f);
      return t ? ' AND ' + filterCondition(t, pageSel[f.key]) : '';
    }).join('');
  }
  function filterValue(t, raw) {
    if (t.kind === 'text') return raw == null ? '' : String(raw);
    var d = dayKey(raw);
    return d ? (t.kind === 'month' ? d.slice(0, 7) : d.slice(0, 4)) : '';
  }
  function pageFilterFields(c) {
    return PAGE_FILTERS.map(function (f) { var t = pageSel[f.key] && filterTarget(c, f); return t && t.col; })
      .filter(function (col, i, a) { return col && a.indexOf(col) === i; });
  }
  function pageFilterMatch(c, row) {
    return PAGE_FILTERS.every(function (f) {
      var t = pageSel[f.key] && filterTarget(c, f);
      return !t || pageSel[f.key].has(filterValue(t, row[t.col]));
    });
  }
  function loadFilterOptions(c, t) {
    var n = WR.sqlName(t.col);
    var seen = new Set();
    function query(spec, expr) {
      return WR.sqlRows(DATASET, 'SELECT DISTINCT ' + expr + ' FROM ' + DATASET + whereSql(c, false, spec))
        .then(function (rows) { rows.forEach(function (r) { seen.add(filterValue(t, r[0])); }); });
    }
    var usable = SOURCES.filter(function (spec) { return sourceKeys(spec).every(function (k) { return c[k]; }); });
    return Promise.all(usable.map(function (spec) {
      if (t.kind === 'text') return query(spec, n);
      return query(spec, 'DATE(' + n + ')').catch(function () { return query(spec, n); });
    })).then(function () { return Array.from(seen); });
  }
  function monthLabel(v) { return v ? MONTHS[+v.slice(5, 7) - 1] + ' ' + v.slice(0, 4) : v; }

  var FILTER_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>';
  function filterBar(el, title) {
    el.classList.add('wo-filters');
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', title + ' filters');
    el.innerHTML = '<span class="wo-filters-label">' + FILTER_ICON + 'Filters</span>';
    return el;
  }
  function filterSlot(bar) {
    var d = document.createElement('div');
    bar.appendChild(d);
    return d;
  }
  function createDateFilter(slot, opts) {
    slot.className = 'quick-filter wo-date-filter';
    slot.innerHTML =
      '<label class="qf-label" for="' + opts.id + '">' + esc(opts.label) + '</label>' +
      '<div class="wo-date-box">' +
        '<span class="wo-quick-op">On or after</span>' +
        '<input type="date" id="' + opts.id + '" class="wo-date" />' +
        '<button type="button" class="btn-text wo-clear" hidden>Clear</button>' +
      '</div>' +
      '<p class="wo-quick-range"></p>';
    var input = slot.querySelector('input');
    var clear = slot.querySelector('.wo-clear');
    var range = slot.querySelector('.wo-quick-range');
    var value = '';
    function set(v) {
      value = v || '';
      input.value = value;
      clear.hidden = !value;
      slot.classList.toggle('is-set', !!value);
    }
    set(opts.value);
    input.addEventListener('change', function () { set(input.value); opts.onChange(value); });
    clear.addEventListener('click', function () { set(''); opts.onChange(''); input.focus(); });
    return {
      set: set,
      value: function () { return value; },
      setBounds: function (min, max, quiet) {
        input.min = min || '';
        input.max = max || '';
        range.textContent = !quiet && min && max ? 'Min: ' + fmtIso(min) + ' · Max: ' + fmtIso(max) : '';
      }
    };
  }

  WR.cardFilters = { filterBar: filterBar, filterSlot: filterSlot, createDateFilter: createDateFilter };
  WR.columnResolver = { make: makeColumnResolver, requireKeys: requireKeys };

  var tableToggleCount = 0;
  function tableToggleHtml(label, hint) {
    var id = 'wo-tt-' + (++tableToggleCount);
    return '<div class="yoy-table-bar" hidden>' +
        '<button type="button" class="btn-ghost yoy-table-toggle" aria-expanded="false" aria-controls="' + id + '">' +
          '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/></svg>' +
          '<span class="yoy-toggle-text">Show data table</span>' +
          '<svg class="yoy-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>' +
        '</button>' +
        '<span class="yoy-table-hint">' + esc(hint) + '</span>' +
      '</div>' +
      '<div class="table-wrap yoy-table-wrap" id="' + id + '" tabindex="0" role="region" aria-label="' + esc(label) + ' data table" hidden>' +
        '<table class="pivot"></table></div>';
  }
  function makeTableToggle(root, onToggle) {
    var bar = root.querySelector('.yoy-table-bar');
    var button = bar.querySelector('.yoy-table-toggle');
    var text = bar.querySelector('.yoy-toggle-text');
    var wrap = root.querySelector('.yoy-table-wrap');
    var open = false, shown = false;
    function setOpen(o) {
      open = o;
      button.setAttribute('aria-expanded', o ? 'true' : 'false');
      text.textContent = o ? 'Hide data table' : 'Show data table';
      wrap.hidden = !(o && shown);
    }
    button.addEventListener('click', function () {
      setOpen(!open);
      if (onToggle) onToggle(open);
      if (open) wrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    return {
      show: function () { shown = true; bar.hidden = false; wrap.hidden = !open; },
      hide: function () { shown = false; bar.hidden = true; wrap.hidden = true; },
      isOpen: function () { return open && shown; },
      openHeight: function () {
        return open && shown ? wrap.offsetHeight + (parseFloat(getComputedStyle(wrap).marginTop) || 0) : 0;
      }
    };
  }

  var SERIES_COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
  var OTHER_COLOR = '#9aa1ad';
  var DARK_LABEL = { '#f2a600': true, '#9aa1ad': true };
  var OTHER = '\u0000other';

  function breakName(b) { return b === '' ? '(Blank)' : b; }

  function buildModel(records) {
    var win = dateWindow();
    var first = win.from.slice(0, 7);
    var last = isoLocal(new Date()).slice(0, 7);
    var byMonth = new Map();
    var breakTotals = new Map();
    records.forEach(function (r) {
      if (!r.month || r.month < first || r.month > last) return;
      var b = templateBreak(r.code);
      var m = byMonth.get(r.month);
      if (!m) { m = new Map(); byMonth.set(r.month, m); }
      m.set(b, (m.get(b) || 0) + r.qty);
      breakTotals.set(b, (breakTotals.get(b) || 0) + r.qty);
    });
    if (!byMonth.size) return null;

    var breaks = Array.from(breakTotals.keys()).sort(function (a, b) {
      return breakTotals.get(b) - breakTotals.get(a) || a.localeCompare(b);
    });
    var folded = breaks.length > SERIES_COLORS.length;
    var named = folded ? breaks.slice(0, SERIES_COLORS.length) : breaks;
    var series = named.map(function (b, i) { return { key: b, name: breakName(b), color: SERIES_COLORS[i] }; });
    if (folded) series.push({ key: OTHER, name: 'Other', color: OTHER_COLOR, members: breaks.slice(SERIES_COLORS.length) });
    var colorOf = {};
    series.forEach(function (s) { if (s.key !== OTHER) colorOf[s.key] = s.color; });

    var thisMonth = last;
    var months = [];
    var y = +first.slice(0, 4), mo = +first.slice(5, 7);
    for (;;) {
      var key = y + '-' + String(mo).padStart(2, '0');
      var raw = byMonth.get(key) || new Map();
      var total = 0;
      raw.forEach(function (v) { total += v; });
      var values = series.map(function (s) {
        if (s.key !== OTHER) return raw.get(s.key) || 0;
        var t = 0;
        s.members.forEach(function (b) { t += raw.get(b) || 0; });
        return t;
      });
      months.push({
        key: key, year: y, label: MONTHS[mo - 1].slice(0, 3),
        title: MONTHS[mo - 1] + ' ' + y,
        note: key === thisMonth ? ' (month to date)' : '',
        raw: raw, values: values, total: total
      });
      if (key >= last) break;
      mo++; if (mo > 12) { mo = 1; y++; }
    }
    return { months: months, series: series, breaks: breaks, breakTotals: breakTotals, colorOf: colorOf };
  }

  function share(v, total) { return total > 0 ? (v / total) * 100 : 0; }

  var M = { top: 16, right: 12, bottom: 44, left: 8 };
  var AXIS_W = 52;
  var MIN_BAND = 64;
  var BAR_MAX = 96;
  var GAP = 2;
  function fitHeight(base, min) { return Math.round(Math.min(base, Math.max(min, window.innerHeight - 380))); }

  function segmentPath(x, y, w, h, roundTop) {
    var r = roundTop ? Math.min(4, w / 2, h) : 0;
    return 'M' + x + ',' + (y + h) + 'V' + (y + r) +
      (r ? 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y : '') +
      'H' + (x + w - r) +
      (r ? 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) : '') +
      'V' + (y + h) + 'Z';
  }

  function createMonthChart(root, cfg) {
    var section = root.closest('section');
    var labelId = section.getAttribute('aria-labelledby');
    var sharedLegend = cfg.legendId && document.getElementById(cfg.legendId);
    root.innerHTML =
      (sharedLegend ? '' : '<div class="chart-legend" aria-label="Work Template Break legend"></div>') +
      '<div class="chart-wrap">' +
        '<div class="report-state" role="status"></div>' +
        '<div class="chart-row" hidden>' +
          '<svg class="bar-chart chart-yaxis" aria-hidden="true"></svg>' +
          '<div class="chart-scroll"><svg class="bar-chart" role="group" aria-labelledby="' + labelId + '"></svg></div>' +
        '</div>' +
        '<div class="chart-tooltip" role="tooltip" hidden></div>' +
      '</div>' +
      tableToggleHtml(cfg.title, 'Exact values for every month and Work Template Break');

    var el = {
      legend: sharedLegend || root.querySelector('.chart-legend'),
      state: root.querySelector('.report-state'),
      wrap: root.querySelector('.chart-wrap'),
      row: root.querySelector('.chart-row'),
      yAxis: root.querySelector('.chart-yaxis'),
      scroll: root.querySelector('.chart-scroll'),
      svg: root.querySelector('.chart-scroll svg'),
      tooltip: root.querySelector('.chart-tooltip'),
      table: root.querySelector('table')
    };
    var tableToggle = makeTableToggle(root, function () { redraw(); });
    var model = null;

    function renderLegend() {
      el.legend.innerHTML = model.series.map(function (s) {
        var title = s.members ? ' title="' + esc(s.members.map(breakName).join(', ')) + '"' : '';
        return '<span class="legend-item"' + title + '><span class="legend-swatch" style="background:' + s.color + '"></span>' +
          esc(s.name) + '</span>';
      }).join('');
    }

    var MIN_H = 300, MAX_H = 900;
    (function watchSibling() {
      var card = root.closest('.wo-chart');
      var row = card && card.parentElement;
      var sib = row && Array.prototype.filter.call(row.children, function (n) { return n !== card; })[0];
      if (!sib || !window.ResizeObserver) return;
      var lastH = -1, timer;
      new ResizeObserver(function (entries) {
        var h = Math.round(entries[0].contentRect.height);
        if (Math.abs(h - lastH) < 2) return;
        lastH = h;
        clearTimeout(timer);
        timer = setTimeout(function () { redraw(); }, 60);
      }).observe(sib);
    })();
    function chartHeight() {
      var card = root.closest('.wo-chart');
      var row = card && card.parentElement;
      var sib = row && Array.prototype.filter.call(row.children, function (n) { return n !== card; })[0];
      if (!sib) return fitHeight(400, MIN_H);
      row.style.alignItems = 'start';
      var side = Math.abs(sib.getBoundingClientRect().top - card.getBoundingClientRect().top) < 2;
      var details = tableToggle.openHeight();
      var svgH = el.svg.getBoundingClientRect().height || 0;
      var chrome = card.offsetHeight - details - svgH;
      var target = sib.offsetHeight - chrome;
      row.style.alignItems = '';
      if (!side) return fitHeight(400, MIN_H);
      return Math.round(Math.max(MIN_H, Math.min(MAX_H, target)));
    }

    function renderChart() {
      var months = model.months;
      var available = Math.max(0, el.row.clientWidth - AXIS_W);
      var width = Math.max(available, M.left + M.right + months.length * MIN_BAND);
      var height = chartHeight();
      var plotW = width - M.left - M.right;
      var plotH = height - M.top - M.bottom;
      function y(p) { return M.top + plotH - (p / 100) * plotH; }

      var svg = '', axis = '';
      for (var p = 0; p <= 100; p += 20) {
        var gy = Math.round(y(p)) + 0.5;
        svg += '<line class="grid' + (p === 0 ? ' baseline' : '') + '" x1="0" x2="' + width + '" y1="' + gy + '" y2="' + gy + '"/>';
        axis += '<text class="tick y-tick" x="' + (AXIS_W - 8) + '" y="' + gy + '" dy="0.32em">' + p + '%</text>';
      }
      el.yAxis.setAttribute('width', AXIS_W);
      el.yAxis.setAttribute('height', height);
      el.yAxis.setAttribute('viewBox', '0 0 ' + AXIS_W + ' ' + height);
      el.yAxis.innerHTML = axis;

      var band = plotW / months.length;
      var barW = Math.min(BAR_MAX, Math.max(8, band * 0.76));
      months.forEach(function (m, i) {
        var cx = M.left + band * i + band / 2;
        var x = cx - barW / 2;
        var aria = m.title + m.note + ': ' + (m.total > 0
          ? model.series.map(function (s, si) {
              return m.values[si] > 0 ? s.name + ' ' + pct1.format(share(m.values[si], m.total)) + '%' : '';
            }).filter(Boolean).join('; ')
          : 'no ' + cfg.noun);
        svg += '<g class="col" data-i="' + i + '" tabindex="0" role="img" aria-label="' + esc(aria) + '">';
        svg += '<rect class="hit" x="' + (M.left + band * i) + '" y="' + M.top + '" width="' + band + '" height="' + plotH + '"/>';
        if (m.total > 0) {
          var lastDrawn = -1;
          m.values.forEach(function (v, si) { if (v > 0) lastDrawn = si; });
          var base = 0;
          m.values.forEach(function (v, si) {
            if (!(v > 0)) return;
            var pv = share(v, m.total);
            var y0 = y(base + pv), y1 = y(base);
            var h = y1 - y0 - (base > 0 ? GAP : 0);
            var color = model.series[si].color;
            if (h > 0.5) {
              svg += '<path class="seg" fill="' + color + '" d="' + segmentPath(x, y0, barW, h, si === lastDrawn) + '"/>';
              if (h >= 16 && barW >= 34) {
                svg += '<text class="wo-seg-label' + (DARK_LABEL[color] ? ' is-dark' : '') + '" x="' + cx + '" y="' +
                  (y0 + h / 2) + '" dy="0.35em">' + pct1.format(pv) + '%</text>';
              }
            }
            base += pv;
          });
        }
        var showYear = i === 0 || months[i - 1].year !== m.year;
        svg += '<text class="tick x-tick" x="' + cx + '" y="' + (M.top + plotH + 18) + '">' + esc(m.label) + '</text>';
        if (showYear) svg += '<text class="tick x-year" x="' + cx + '" y="' + (M.top + plotH + 34) + '">' + m.year + '</text>';
        svg += '</g>';
      });
      el.svg.setAttribute('width', width);
      el.svg.setAttribute('height', height);
      el.svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
      el.svg.innerHTML = svg;
    }

    function showTooltip(g) {
      var m = model && model.months[+g.getAttribute('data-i')];
      if (!m) return;
      el.svg.querySelectorAll('.col.is-active').forEach(function (n) { n.classList.remove('is-active'); });
      g.classList.add('is-active');
      var rows = '';
      for (var si = model.series.length - 1; si >= 0; si--) {
        var v = m.values[si];
        if (!(v > 0)) continue;
        rows += '<div class="tt-row"><span class="legend-swatch" style="background:' + model.series[si].color + '"></span>' +
          '<span class="tt-name">' + esc(model.series[si].name) + '</span>' +
          '<span class="tt-val">' + pct1.format(share(v, m.total)) + '%</span>' +
          '<span class="tt-val wo-tt-qty">' + whole.format(v) + '</span></div>';
      }
      el.tooltip.innerHTML =
        '<div class="tt-title">' + esc(m.title) + '</div>' +
        (m.note ? '<div class="tt-sub">' + esc(m.note.replace(/[()]/g, '').trim()) + '</div>' : '') +
        (rows || '<div class="tt-sub">No ' + esc(cfg.noun) + '</div>') +
        '<div class="tt-row tt-total"><span class="tt-name">Total ' + esc(cfg.valueLabel) + '</span><span class="tt-val">' +
          whole.format(m.total) + '</span></div>';
      el.tooltip.hidden = false;
      var wrapBox = el.wrap.getBoundingClientRect();
      var bar = g.querySelector('.hit').getBoundingClientRect();
      var tw = el.tooltip.offsetWidth;
      var left = bar.right - wrapBox.left + 8;
      if (left + tw > wrapBox.width) left = bar.left - wrapBox.left - tw - 8;
      el.tooltip.style.left = Math.max(0, left) + 'px';
      el.tooltip.style.top = '16px';
    }
    function hideTooltip() {
      el.tooltip.hidden = true;
      el.svg.querySelectorAll('.col.is-active').forEach(function (n) { n.classList.remove('is-active'); });
    }
    el.svg.addEventListener('mouseover', function (e) { var g = e.target.closest('.col'); if (g) showTooltip(g); });
    el.svg.addEventListener('mouseleave', hideTooltip);
    el.svg.addEventListener('focusin', function (e) { var g = e.target.closest('.col'); if (g) showTooltip(g); });
    el.svg.addEventListener('focusout', hideTooltip);
    el.scroll.addEventListener('scroll', hideTooltip);

    function cell(v, total, cls) {
      if (!(v > 0)) return '<td' + (cls ? ' class="' + cls + '"' : '') + '></td>';
      return '<td class="wo-cell' + (cls ? ' ' + cls : '') + '"><span class="wo-cell-pct">' + pct1.format(share(v, total)) + '%</span>' +
        '<span class="wo-cell-qty">' + whole.format(v) + '</span></td>';
    }
    function renderTable() {
      var months = model.months;
      var grand = 0;
      months.forEach(function (m) { grand += m.total; });
      var html = '<thead><tr><th scope="col" class="corner">Work Template Break</th>';
      months.forEach(function (m) { html += '<th scope="col"><span class="th-date">' + esc(m.title) + '</span></th>'; });
      html += '<th scope="col" class="total-col">Total</th></tr></thead><tbody>';
      html += '<tr class="total-row"><th scope="row">Total ' + esc(cfg.valueLabel) + '</th>';
      months.forEach(function (m) { html += cell(m.total, m.total); });
      html += cell(grand, grand, 'total-col') + '</tr>';
      model.breaks.forEach(function (b) {
        var color = model.colorOf[b] || OTHER_COLOR;
        html += '<tr><th scope="row"><span class="legend-swatch" style="background:' + color + '"></span>' + esc(breakName(b)) +
          (model.colorOf[b] ? '' : ' <span class="wo-muted">(Other)</span>') + '</th>';
        months.forEach(function (m) { html += cell(m.raw.get(b) || 0, m.total); });
        html += cell(model.breakTotals.get(b) || 0, grand, 'total-col') + '</tr>';
      });
      el.table.innerHTML = html + '</tbody>';
      tableToggle.show();
    }

    function showState(kind, message, detail) {
      model = null;
      el.row.hidden = true;
      el.tooltip.hidden = true;
      tableToggle.hide();
      el.legend.innerHTML = '';
      el.state.hidden = false;
      el.state.className = 'report-state ' + kind;
      if (kind === 'loading') {
        el.state.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Loading ' + esc(cfg.noun) + '&hellip;</span>' +
          '<span class="state-progress"></span>';
      } else if (kind === 'error') {
        el.state.innerHTML = '<span>' + esc(message) + '</span>' +
          (detail ? '<code class="state-detail">' + esc(detail) + '</code>' : '') +
          '<button type="button" class="btn-ghost" data-retry>Try again</button>';
      } else {
        el.state.innerHTML = '<span>' + esc(message) + '</span>';
      }
    }
    function setProgress(text) {
      var p = el.state.querySelector('.state-progress');
      if (p) p.textContent = text;
    }

    function render(records) {
      model = buildModel(records);
      if (!model) { showState('empty', 'No ' + cfg.noun + ' in the last 13 months match the applied filters.'); return; }
      el.state.hidden = true;
      el.row.hidden = false;
      renderLegend();
      renderTable();
      renderChart();
      el.scroll.scrollLeft = el.scroll.scrollWidth;
    }
    function redraw() {
      if (!model || el.row.hidden || report.hidden) return;
      hideTooltip();
      renderChart();
    }

    function exportData() {
      if (!model) return null;
      var rows = [];
      model.months.forEach(function (m) {
        model.breaks.forEach(function (b) {
          var v = m.raw.get(b) || 0;
          if (v > 0) rows.push([m.title + m.note, breakName(b), v, Math.round(share(v, m.total))]);
        });
      });
      return {
        columns: [
          { label: 'Created Month-Year', type: 'text' },
          { label: 'Work Template Break', type: 'text' },
          { label: cfg.valueLabel, type: 'number' },
          { label: '% of Month', type: 'number' }
        ],
        rows: rows
      };
    }

    return {
      title: cfg.title,
      kind: 'chart',
      el: root,
      exportData: exportData,
      render: render,
      redraw: redraw,
      showState: showState,
      setProgress: setProgress,
      colorOf: function () { return model ? model.colorOf : {}; },
      onRetry: function (fn) {
        el.state.addEventListener('click', function (e) { if (e.target.closest('[data-retry]')) fn(); });
      }
    };
  }

  var L6M_MONTHS = 6;
  function l6mFrom() {
    var t = new Date();
    return isoLocal(new Date(t.getFullYear(), t.getMonth() - (L6M_MONTHS - 1), 1));
  }
  var dateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  function fmtIso(iso) { var p = iso.split('-'); return dateFmt.format(new Date(+p[0], +p[1] - 1, +p[2])); }

  function createL6MTable(root) {
    var section = root.closest('section');
    var labelId = section.getAttribute('aria-labelledby');
    root.innerHTML =
      '<div class="wo-l6m-filters"></div>' +
      '<div class="report-state" role="status"></div>' +
      '<div class="table-wrap wo-l6m-wrap" tabindex="0" role="region" aria-labelledby="' + labelId + '" hidden>' +
        '<table class="pivot wo-l6m-table"><thead><tr>' +
          '<th scope="col" class="corner">Work Template Break</th><th scope="col">Work Quantity</th>' +
        '</tr></thead><tbody></tbody></table>' +
      '</div>';
    var dateFilter = createDateFilter(filterSlot(filterBar(root.querySelector('.wo-l6m-filters'), 'Pick Work Qty % Breakdown L6M')), {
      id: 'wo-l6m-from', label: 'Work Line Created Date', value: '',
      onChange: function (v) { minDay = v; render(); }
    });
    var el = {
      state: root.querySelector('.report-state'),
      wrap: root.querySelector('.wo-l6m-wrap'),
      body: root.querySelector('tbody')
    };
    var records = null;
    var colorOf = {};
    var minDay = '';
    var view = null;

    function inWindow(r) { return r.day && r.day >= l6mFrom(); }

    function build() {
      var totals = new Map();
      records.forEach(function (r) {
        if (!inWindow(r) || (minDay && r.day < minDay)) return;
        var b = templateBreak(r.code);
        totals.set(b, (totals.get(b) || 0) + r.qty);
      });
      return Array.from(totals.keys())
        .map(function (b) { return { name: breakName(b), qty: totals.get(b), color: colorOf[b] || OTHER_COLOR }; })
        .sort(function (a, b) { return b.qty - a.qty || a.name.localeCompare(b.name); });
    }

    function showState(kind, message) {
      el.wrap.hidden = true;
      el.state.hidden = false;
      el.state.className = 'report-state ' + kind;
      el.state.innerHTML = kind === 'loading'
        ? '<span class="spinner" aria-hidden="true"></span><span>Loading pick work&hellip;</span>'
        : '<span>' + esc(message) + '</span>';
      if (kind !== 'empty') view = null;
    }

    function render() {
      if (!records) return;
      var days = records.filter(inWindow).map(function (r) { return r.day; }).sort();
      dateFilter.setBounds(days[0], days[days.length - 1]);
      view = build();
      if (!view.length) {
        showState('empty', minDay ? 'No pick work on or after ' + fmtIso(minDay) + '.' : 'No pick work in the last 6 months matches the applied filters.');
        return;
      }
      var grand = 0;
      el.body.innerHTML = view.map(function (r) {
        grand += r.qty;
        return '<tr><th scope="row"><span class="legend-swatch" style="background:' + r.color + '"></span>' + esc(r.name) + '</th>' +
          '<td>' + whole.format(r.qty) + '</td></tr>';
      }).join('') +
        '<tr class="total-row"><th scope="row">Grand Total</th><td>' + whole.format(grand) + '</td></tr>';
      el.state.hidden = true;
      el.wrap.hidden = false;
      if (api.onRendered) api.onRendered();
    }

    function setMinDay(v) {
      minDay = v || '';
      dateFilter.set(minDay);
      render();
    }

    var api = {
      onRendered: null,
      title: 'Pick Work Qty % Breakdown L6M',
      kind: 'table',
      el: root,
      exportData: function () {
        if (!view) return null;
        return {
          columns: [{ label: 'Work Template Break', type: 'text' }, { label: 'Work Quantity', type: 'number' }],
          rows: view.map(function (r) { return [r.name, r.qty]; })
        };
      },
      isChanged: function () { return !!minDay; },
      reset: function () { setMinDay(''); },
      render: function (recs, colors) { records = recs; colorOf = colors || {}; render(); },
      showState: showState
    };
    return api;
  }

  function itemAttempts(spec) {
    function rowsFrom(list) {
      var groups = new Map();
      list.forEach(function (x) {
        var item = x[0] == null ? '' : String(x[0]);
        var brk = breakName(templateBreak(x[1]));
        var key = item + '\u0001' + brk;
        var g = groups.get(key);
        if (!g) { g = { item: item, brk: brk, qty: 0 }; groups.set(key, g); }
        g.qty += num(x[2]);
      });
      return Array.from(groups.values());
    }
    return function () {
      return [
        { name: 'SQL query', run: function () {
          return resolveColumns().then(function (c) {
            requireColumns(c, spec);
            var item = WR.sqlName(c.item), tpl = WR.sqlName(c.template);
            var sql = 'SELECT ' + item + ', ' + tpl + ', SUM(' + WR.sqlName(c.qty) + ') FROM ' + DATASET +
              whereSql(c, true, spec) + ' GROUP BY ' + item + ', ' + tpl;
            return WR.sqlRows(DATASET, sql).then(rowsFrom);
          });
        } },
        { name: 'row-level query', run: function () {
          return resolveColumns().then(function (c) {
            requireColumns(c, spec);
            var fields = [c.item, c.template, c.qty, c[spec.dateKey], c.status, c.workType, c.workClass]
              .concat(pageFilterFields(c)).filter(function (f, i, a) { return a.indexOf(f) === i; });
            var url = '/data/v1/' + DATASET + '?fields=' + fields.map(encodeURIComponent).join(',');
            return WR.withTimeout(domo.get(url)).then(function (rows) {
              if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
              return rowsFrom(rows.filter(function (x) { return rowPasses(c, spec, x); })
                .map(function (x) { return [x[c.item], x[c.template], x[c.qty]]; }));
            });
          });
        } }
      ];
    };
  }

  function createItemTable(root, spec, filterHolder) {
    var section = root.closest('section');
    var T = WR.dataTable;
    var compare = T.textCompare;
    return WR.createDataTable({
      dropdownRoot: filterHolder ? filterBar(filterHolder, 'Pick Work by Item L12M') : undefined,
      root: root,
      prefix: 'wo-item',
      route: ROUTE,
      dataset: DATASET,
      label: 'Pick Work by Item',
      noun: 'pick work by item',
      regionLabelId: section.getAttribute('aria-labelledby'),
      autoLoad: false,
      noRange: true,
      rangeLabel: '',
      defaultSort: { key: 'item', dir: 'asc' },
      tieBreak: function (a, b) { return compare(a.item, b.item) || compare(a.brk, b.brk); },
      columns: [
        T.textCol('item', 'ABC Item ID'),
        T.textCol('brk', 'Work Template Break'),
        WR.tableSource.numberCol('qty', 'Work Quantity', whole)
      ],
      noSearch: true,
      search: function (r) { return r.item + '\u0001' + r.brk; },
      searchPlaceholder: '',
      dropdowns: [{ key: 'item', label: 'ABC Item ID' }, { key: 'brk', label: 'Work Template Break' }],
      summary: function (rows) {
        var t = 0;
        rows.forEach(function (r) { t += r.qty; });
        return 'Work Quantity <strong>' + whole.format(t) + '</strong>';
      },
      attempts: itemAttempts(spec)
    });
  }

  var SOMOD = {
    label: 'SO MOD Picks per License Plate',
    keys: ['created', 'lineClose', 'qty', 'location', 'plate', 'status', 'workType', 'workClass', 'orderType', 'template'],
    status: ['Closed'], workType: ['Pick'], workClass: ['SOCS'], orderType: ['Sales Orders'], template: ['SO MOD']
  };
  function somodWhere(c, range) {
    var w = [inList(c.status, SOMOD.status), inList(c.workType, SOMOD.workType), inList(c.workClass, SOMOD.workClass),
      inList(c.orderType, SOMOD.orderType), inList(c.template, SOMOD.template)];
    if (!range.all) {
      var d = WR.sqlName(c.lineClose);
      w.push(d + ' >= ' + WR.sqlText(range.from), d + ' < ' + WR.sqlText(WR.dataTable.isoLocal(WR.dataTable.addDays(WR.dataTable.parseIso(range.to), 1))));
    }
    return ' WHERE ' + w.join(' AND ') + pageFilterSql(c);
  }
  function somodPasses(c, range, x) {
    if (!(ciHas(SOMOD.status, x[c.status]) && ciHas(SOMOD.workType, x[c.workType]) && ciHas(SOMOD.workClass, x[c.workClass]) &&
      ciHas(SOMOD.orderType, x[c.orderType]) && ciHas(SOMOD.template, x[c.template]) && pageFilterMatch(c, x))) return false;
    if (range.all) return true;
    var day = dayKey(x[c.lineClose]);
    return !!day && day >= range.from && day <= range.to;
  }
  function somodRow(month, qty, locations, plates) {
    return { month: month || '', label: month ? monthLabel(month) : '', qty: num(qty), locations: num(locations), plates: num(plates) };
  }
  function somodAttempts(range) {
    function blank(v) { return v == null || v === ''; }
    return [
      { name: 'SQL query by month', run: function () {
        return resolveColumns().then(function (c) {
          requireKeys(c, SOMOD.keys, resolveColumns);
          var cr = WR.sqlName(c.created);
          var g = 'YEAR(' + cr + '), MONTH(' + cr + ')';
          var sql = 'SELECT ' + g + ', SUM(' + WR.sqlName(c.qty) + '), COUNT(' + WR.sqlName(c.location) + '), COUNT(DISTINCT ' +
            WR.sqlName(c.plate) + ') FROM ' + DATASET + somodWhere(c, range) + ' GROUP BY ' + g;
          return WR.sqlRows(DATASET, sql).then(function (rows) {
            return rows.map(function (r) {
              return somodRow(r[0] == null || r[1] == null ? '' : r[0] + '-' + pad(+r[1]), r[2], r[3], r[4]);
            });
          });
        });
      } },
      { name: 'row-level query', run: function () {
        return resolveColumns().then(function (c) {
          requireKeys(c, SOMOD.keys, resolveColumns);
          var fields = [c.created, c.lineClose, c.qty, c.location, c.plate, c.status, c.workType, c.workClass, c.orderType, c.template]
            .concat(pageFilterFields(c)).filter(function (f, i, a) { return a.indexOf(f) === i; });
          return WR.withTimeout(domo.get('/data/v1/' + DATASET + '?fields=' + fields.map(encodeURIComponent).join(','))).then(function (rows) {
            if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
            var groups = new Map();
            rows.forEach(function (x) {
              if (!somodPasses(c, range, x)) return;
              var m = monthKey(x[c.created]) || '';
              var g = groups.get(m);
              if (!g) { g = { qty: 0, locations: 0, plates: new Set() }; groups.set(m, g); }
              g.qty += num(x[c.qty]);
              if (!blank(x[c.location])) g.locations++;
              if (!blank(x[c.plate])) g.plates.add(String(x[c.plate]));
            });
            return Array.from(groups.keys()).map(function (m) {
              var g = groups.get(m);
              return somodRow(m, g.qty, g.locations, g.plates.size);
            });
          });
        });
      } }
    ];
  }
  function createSoModTable(root) {
    var section = root.closest('section');
    var T = WR.dataTable;
    var S = WR.tableSource;
    return WR.createDataTable({
      root: root,
      prefix: 'wo-somod',
      route: ROUTE,
      dataset: DATASET,
      label: 'SO MOD Picks per License Plate',
      noun: 'SO MOD picks',
      regionLabelId: section.getAttribute('aria-labelledby'),
      autoLoad: false,
      presets: ['month', 'lastMonth', 'all'],
      defaultPreset: 'all',
      rangeLabel: 'Work Line Closed Date',
      defaultSort: { key: 'month', dir: 'desc' },
      tieBreak: function () { return 0; },
      columns: [
        {
          key: 'month', label: 'Created Month-Year', type: 'month',
          value: function (r) { return r.month || ''; },
          display: function (r) { return r.label ? esc(r.label) : '<span class="pd-blank">(blank)</span>'; },
          csv: function (r) { return r.label; }
        },
        S.numberCol('qty', 'Sum Work Qty', whole),
        S.numberCol('locations', 'Pick Location Count', whole),
        S.numberCol('plates', 'Distinct License Plate', whole)
      ],
      noSearch: true,
      searchPlaceholder: '',
      summary: function (rows) {
        var t = 0;
        rows.forEach(function (r) { t += r.qty; });
        return 'Sum Work Qty <strong>' + whole.format(t) + '</strong>';
      },
      attempts: somodAttempts
    });
  }

  function todayIso() { return isoLocal(new Date()); }

  var DEV = 'WarehouseWorkDEV';
  var DEV_COLUMNS = {
    closed: ['Line Close Date Time'],
    cases: ['Cases Processed'],
    origQty: ['Original Work Quantity'],
    unit: ['UnitId', 'Unit ID'],
    status: ['Line Work Status'],
    workType: ['Line Work Type'],
    workClass: ['workclassid', 'Work Class ID'],
    workTemplate: ['Work Template', 'WorkTemplateCode', 'worktemplatecode'],
    item: ['ABC Item ID']
  };
  var resolveDevColumns = makeColumnResolver(DEV, DEV_COLUMNS);
  var WEEK_YEARS = [2024, 2025, 2026];
  var WEEK_CLASSES = ['Conveyor', 'SOCS', 'SOFullPL'];
  var UNIT_DEFAULT = ['CS', 'EA', 'IP', 'PL'];
  var unitSel = new Set(UNIT_DEFAULT);

  function inList(col, values) { return WR.sqlName(col) + ' IN (' + values.map(WR.sqlText).join(', ') + ')'; }
  function ciHas(list, v) {
    var s = v == null ? '' : String(v).replace(/\s+$/, '').toLowerCase();
    return list.some(function (x) { return x.toLowerCase() === s; });
  }

  var WEEKLY_CASES = {
    label: 'Weekly Cases Picked',
    dataset: DEV,
    keys: ['closed', 'status', 'workType', 'workClass', 'cases'],
    measures: [{ fn: 'SUM', key: 'cases' }],
    where: function (c) {
      var d = WR.sqlName(c.closed);
      var from = Math.min.apply(null, WEEK_YEARS), to = Math.max.apply(null, WEEK_YEARS) + 1;
      return [d + ' >= ' + WR.sqlText(from + '-01-01'), d + ' < ' + WR.sqlText(to + '-01-01'),
        inList(c.status, ['Closed']), inList(c.workType, ['Pick']), inList(c.workClass, WEEK_CLASSES)];
    },
    passes: function (c, x) {
      var day = dayKey(x[c.closed]);
      return !!day && WEEK_YEARS.indexOf(+day.slice(0, 4)) !== -1 && ciHas(['Closed'], x[c.status]) &&
        ciHas(['Pick'], x[c.workType]) && ciHas(WEEK_CLASSES, x[c.workClass]);
    },
    fields: function (c) { return [c.status, c.workType, c.workClass]; }
  };
  var PICKS_LINES = {
    label: 'Weekly Picks vs Lines',
    dataset: DEV,
    keys: ['closed', 'workType', 'workClass', 'origQty', 'unit'],
    measures: [{ fn: 'SUM', key: 'origQty' }, { fn: 'COUNT', key: 'origQty' }],
    where: function (c, withQuick) {
      var w = [WR.sqlName(c.closed) + ' IS NOT NULL', inList(c.workType, ['Pick']), inList(c.workClass, WEEK_CLASSES)];
      if (withQuick !== false && unitSel) w.push(filterCondition({ col: c.unit, kind: 'text' }, unitSel));
      return w;
    },
    passes: function (c, x) {
      return dayKey(x[c.closed]) != null && ciHas(['Pick'], x[c.workType]) && ciHas(WEEK_CLASSES, x[c.workClass]) &&
        (!unitSel || unitSel.has(x[c.unit] == null ? '' : String(x[c.unit])));
    },
    fields: function (c) { return [c.workType, c.workClass, c.unit]; }
  };
  var VOLUME_BARS = [
    { unit: 'PL', name: 'PL Qty', color: '#2e7d32' },
    { unit: 'CS', name: 'Case QTY', color: '#f6ad55', darkLabel: true },
    { unit: 'IP', name: 'IP Qty', color: '#c2410c' },
    { unit: 'EA', name: 'EA Qty', color: '#6a4ce2' }
  ];
  var volumeUnitSel = new Set(UNIT_DEFAULT);
  var PICK_VOLUME = {
    label: 'Warehouse Picking Volume',
    dataset: DEV,
    keys: ['closed', 'origQty', 'unit', 'workType', 'workClass'],
    where: function (c, withQuick) {
      var w = [WR.sqlName(c.closed) + ' IS NOT NULL', inList(c.workType, ['Pick']), inList(c.workClass, WEEK_CLASSES),
        inList(c.unit, UNIT_DEFAULT)];
      if (withQuick !== false && volumeUnitSel) w.push(filterCondition({ col: c.unit, kind: 'text' }, volumeUnitSel));
      return w;
    },
    passes: function (c, x) {
      return dayKey(x[c.closed]) != null && ciHas(['Pick'], x[c.workType]) && ciHas(WEEK_CLASSES, x[c.workClass]) &&
        ciHas(UNIT_DEFAULT, x[c.unit]) && (!volumeUnitSel || volumeUnitSel.has(x[c.unit] == null ? '' : String(x[c.unit])));
    },
    attempts: function () { return volumeAttempts(); }
  };
  function volumeBarIndex(unit) {
    var s = unit == null ? '' : String(unit).replace(/\s+$/, '').toLowerCase();
    for (var i = 0; i < VOLUME_BARS.length; i++) if (VOLUME_BARS[i].unit.toLowerCase() === s) return i;
    return -1;
  }
  function volumeRecord(dateValue, unit, qty) {
    var values = [num(qty)].concat(VOLUME_BARS.map(function () { return null; }));
    var b = volumeBarIndex(unit);
    if (b !== -1) values[b + 1] = num(qty);
    return { day: dayKey(dateValue), values: values };
  }
  function volumeAttempts() {
    function sql(byDay) {
      return function () {
        return resolveDevColumns().then(function (c) {
          requireKeys(c, PICK_VOLUME.keys, resolveDevColumns);
          var d = byDay ? 'DATE(' + WR.sqlName(c.closed) + ')' : WR.sqlName(c.closed);
          var u = WR.sqlName(c.unit);
          var q = 'SELECT ' + d + ', ' + u + ', SUM(' + WR.sqlName(c.origQty) + ') FROM ' + DEV + devWhere(PICK_VOLUME, c, true) +
            ' GROUP BY ' + d + ', ' + u;
          return WR.sqlRows(DEV, q).then(function (rows) {
            return rows.map(function (r) { return volumeRecord(r[0], r[1], r[2]); });
          });
        });
      };
    }
    function rowLevel() {
      return resolveDevColumns().then(function (c) {
        requireKeys(c, PICK_VOLUME.keys, resolveDevColumns);
        var fields = [c.closed, c.unit, c.origQty, c.workType, c.workClass].concat(pageFilterFields(c))
          .filter(function (f, i, a) { return a.indexOf(f) === i; });
        return WR.withTimeout(domo.get('/data/v1/' + DEV + '?fields=' + fields.map(encodeURIComponent).join(','))).then(function (rows) {
          if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
          return rows.filter(function (x) { return PICK_VOLUME.passes(c, x) && pageFilterMatch(c, x); })
            .map(function (x) { return volumeRecord(x[c.closed], x[c.unit], x[c.origQty]); });
        });
      });
    }
    return [
      { name: 'SQL query by day', run: sql(true) },
      { name: 'SQL query by date-time', run: sql(false) },
      { name: 'row-level query', run: rowLevel }
    ];
  }
  var DEV_SOURCES = [WEEKLY_CASES, PICKS_LINES, PICK_VOLUME];

  function devWhere(spec, c, withPageFilters) {
    return ' WHERE ' + spec.where(c, withPageFilters).join(' AND ') + (withPageFilters === false ? '' : pageFilterSql(c));
  }
  function weekAttempts(spec) {
    function sql(byDay) {
      return function () {
        return resolveDevColumns().then(function (c) {
          requireKeys(c, spec.keys, resolveDevColumns);
          var d = byDay ? 'DATE(' + WR.sqlName(c.closed) + ')' : WR.sqlName(c.closed);
          var q = 'SELECT ' + d + ', ' + spec.measures.map(function (m) { return m.fn + '(' + WR.sqlName(c[m.key]) + ')'; }).join(', ') +
            ' FROM ' + DEV + devWhere(spec, c, true) + ' GROUP BY ' + d;
          return WR.sqlRows(DEV, q).then(function (rows) {
            return rows.map(function (r) { return { day: dayKey(r[0]), values: spec.measures.map(function (m, i) { return num(r[i + 1]); }) }; });
          });
        });
      };
    }
    function rowLevel() {
      return resolveDevColumns().then(function (c) {
        requireKeys(c, spec.keys, resolveDevColumns);
        var fields = [c.closed].concat(spec.measures.map(function (m) { return c[m.key]; }), spec.fields(c), pageFilterFields(c))
          .filter(function (f, i, a) { return a.indexOf(f) === i; });
        return WR.withTimeout(domo.get('/data/v1/' + DEV + '?fields=' + fields.map(encodeURIComponent).join(','))).then(function (rows) {
          if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
          return rows.filter(function (x) { return spec.passes(c, x) && pageFilterMatch(c, x); }).map(function (x) {
            return {
              day: dayKey(x[c.closed]),
              values: spec.measures.map(function (m) {
                var v = x[c[m.key]];
                return m.fn === 'COUNT' ? (v == null || v === '' ? 0 : 1) : num(v);
              })
            };
          });
        });
      });
    }
    return [
      { name: 'SQL query by day', run: sql(true) },
      { name: 'SQL query by date-time', run: sql(false) },
      { name: 'row-level query', run: rowLevel }
    ];
  }
  function usableDev(c) {
    return DEV_SOURCES.filter(function (spec) { return spec.keys.every(function (k) { return c[k]; }); });
  }
  function loadDevFilterOptions(c, t) {
    var n = WR.sqlName(t.col), seen = new Set();
    function query(spec, expr) {
      return WR.sqlRows(DEV, 'SELECT DISTINCT ' + expr + ' FROM ' + DEV + devWhere(spec, c, false))
        .then(function (rows) { rows.forEach(function (r) { seen.add(filterValue(t, r[0])); }); });
    }
    return Promise.all(usableDev(c).map(function (spec) {
      if (t.kind === 'text') return query(spec, n);
      return query(spec, 'DATE(' + n + ')').catch(function () { return query(spec, n); });
    })).then(function () { return Array.from(seen); });
  }
  function loadUnitOptions() {
    return resolveDevColumns().then(function (c) {
      requireKeys(c, PICKS_LINES.keys, resolveDevColumns);
      return WR.sqlRows(DEV, 'SELECT DISTINCT ' + WR.sqlName(c.unit) + ' FROM ' + DEV + devWhere(PICKS_LINES, c, false));
    }).then(function (rows) { return rows.map(function (r) { return r[0] == null ? '' : String(r[0]); }); });
  }

  var UNITID_YEARS = [2025, 2026];
  var UNITID_UNITS = ['CS', 'EA', 'IP', 'PL'];
  var UNIT_VOLUME = {
    label: 'Unit ID Picking Volume',
    keys: ['closed', 'workType', 'workClass', 'unit', 'origQty'],
    where: function (c) {
      var d = WR.sqlName(c.closed);
      var from = Math.min.apply(null, UNITID_YEARS), to = Math.max.apply(null, UNITID_YEARS) + 1;
      return [d + ' >= ' + WR.sqlText(from + '-01-01'), d + ' < ' + WR.sqlText(to + '-01-01'),
        inList(c.workType, ['Pick']), inList(c.workClass, WEEK_CLASSES), inList(c.unit, UNITID_UNITS)];
    },
    passes: function (c, x) {
      var day = dayKey(x[c.closed]);
      return !!day && UNITID_YEARS.indexOf(+day.slice(0, 4)) !== -1 && ciHas(['Pick'], x[c.workType]) &&
        ciHas(WEEK_CLASSES, x[c.workClass]) && ciHas(UNITID_UNITS, x[c.unit]);
    }
  };
  function unitVolumeAttempts() {
    function rowsFrom(list) {
      var groups = new Map();
      list.forEach(function (x) {
        var day = dayKey(x[0]) || '';
        var unit = x[1] == null ? '' : String(x[1]);
        var key = day + '\u0001' + unit;
        var g = groups.get(key);
        if (!g) { g = { day: day, unit: unit, picks: 0, lines: 0 }; groups.set(key, g); }
        g.picks += num(x[2]);
        g.lines += num(x[3]);
      });
      return Array.from(groups.values());
    }
    function sql(byDay) {
      return function () {
        return resolveDevColumns().then(function (c) {
          requireKeys(c, UNIT_VOLUME.keys, resolveDevColumns);
          var d = byDay ? 'DATE(' + WR.sqlName(c.closed) + ')' : WR.sqlName(c.closed);
          var u = WR.sqlName(c.unit), q = WR.sqlName(c.origQty);
          var query = 'SELECT ' + d + ', ' + u + ', SUM(' + q + '), COUNT(' + q + ') FROM ' + DEV + devWhere(UNIT_VOLUME, c, true) +
            ' GROUP BY ' + d + ', ' + u;
          return WR.sqlRows(DEV, query).then(rowsFrom);
        });
      };
    }
    function rowLevel() {
      return resolveDevColumns().then(function (c) {
        requireKeys(c, UNIT_VOLUME.keys, resolveDevColumns);
        var fields = [c.closed, c.unit, c.origQty, c.workType, c.workClass].concat(pageFilterFields(c))
          .filter(function (f, i, a) { return a.indexOf(f) === i; });
        return WR.withTimeout(domo.get('/data/v1/' + DEV + '?fields=' + fields.map(encodeURIComponent).join(','))).then(function (rows) {
          if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
          return rowsFrom(rows.filter(function (x) { return UNIT_VOLUME.passes(c, x) && pageFilterMatch(c, x); }).map(function (x) {
            var v = x[c.origQty];
            return [x[c.closed], x[c.unit], v, v == null || v === '' ? 0 : 1];
          }));
        });
      });
    }
    return [
      { name: 'SQL query by day', run: sql(true) },
      { name: 'SQL query by date-time', run: sql(false) },
      { name: 'row-level query', run: rowLevel }
    ];
  }

  function createUnitIdTable(root, filterRoot) {
    var section = root.closest('section');
    var T = WR.dataTable;
    var compare = T.textCompare;
    var minDay = '';

    filterBar(filterRoot, 'Unit ID Picking Volume');
    var dateFilter = createDateFilter(filterSlot(filterRoot), {
      id: 'wo-unitid-from', label: 'Line Close Date Time', value: '',
      onChange: function (v) { minDay = v; table.refresh(); }
    });

    var table = WR.createDataTable({
      root: root,
      prefix: 'wo-unitid',
      route: ROUTE,
      dataset: DEV,
      label: 'Unit ID Picking Volume',
      noun: 'unit ID picking volume',
      regionLabelId: section.getAttribute('aria-labelledby'),
      autoLoad: false,
      noRange: true,
      rangeLabel: '',
      defaultSort: { key: 'day', dir: 'desc' },
      tieBreak: function (a, b) { return compare(b.day, a.day) || compare(a.unit, b.unit); },
      columns: [
        T.textCol('day', 'Line Close Date Formatted'),
        T.textCol('unit', 'Unit ID'),
        WR.tableSource.numberCol('picks', 'Picks', whole),
        WR.tableSource.numberCol('lines', 'Lines', whole)
      ],
      noSearch: true,
      search: function (r) { return r.day + '\u0001' + r.unit; },
      searchPlaceholder: '',
      dropdowns: [{ key: 'day', label: 'Line Close Date Formatted', descending: true }, { key: 'unit', label: 'Unit ID' }],
      dropdownRoot: filterRoot,
      rowFilter: function (r) { return !minDay || r.day >= minDay; },
      onRows: function (rows) {
        var days = rows.map(function (r) { return r.day; }).filter(Boolean).sort();
        dateFilter.setBounds(days[0], days[days.length - 1]);
      },
      summary: function (rows) {
        var p = 0, l = 0;
        rows.forEach(function (r) { p += r.picks; l += r.lines; });
        return 'Picks <strong>' + whole.format(p) + '</strong> &middot; Lines <strong>' + whole.format(l) + '</strong>';
      },
      attempts: unitVolumeAttempts
    });

    function setMinDay(v) {
      minDay = v || '';
      dateFilter.set(minDay);
      table.refresh();
    }
    WR.addResettable(ROUTE, {
      isChanged: function () { return !!minDay; },
      reset: function () { setMinDay(''); }
    });
    return table;
  }

  var EQC_GROUPS = [
    { name: 'Conveyable', templates: ['Red', 'SO MOD', 'M3 White', 'M4 White', 'M1 White', 'Tote Case', 'Green', 'Pink', 'Case Pick Mod'] },
    { name: 'NonConveyable', templates: ['PF NONCON', 'HTP', 'Cages', 'Brown', 'Blue'] },
    { name: 'Petfood', templates: ['Food', 'SO Pick'] },
    { name: 'Bulk', templates: ['BULK HTP', 'FedEx bulk'] },
    { name: 'Pallet', templates: ['FULL PL Pick - AIR', 'Full PL Pick OB'] }
  ];
  var EQC_ELSE = '0';
  var eqcByTemplate = new Map();
  EQC_GROUPS.forEach(function (g) { g.templates.forEach(function (t) { eqcByTemplate.set(t.toLowerCase(), g.name); }); });
  function eqcGroup(template) {
    if (template == null) return EQC_ELSE;
    return eqcByTemplate.get(String(template).replace(/\s+$/, '').toLowerCase()) || EQC_ELSE;
  }
  var EQC_YEARS = [2025, 2026];
  var EQC_FROM_DEFAULT = '2026-01-01';
  var eqcMinDay = EQC_FROM_DEFAULT;
  var EQC = {
    label: 'Unit ID Picking Volume by EQC YTD',
    keys: ['closed', 'workTemplate', 'unit', 'item', 'origQty', 'workType', 'workClass'],
    where: function (c) {
      var d = WR.sqlName(c.closed);
      var from = Math.min.apply(null, EQC_YEARS) + '-01-01', to = (Math.max.apply(null, EQC_YEARS) + 1) + '-01-01';
      if (eqcMinDay > from) from = eqcMinDay;
      return [d + ' >= ' + WR.sqlText(from), d + ' < ' + WR.sqlText(to), inList(c.workType, ['Pick']),
        inList(c.workClass, WEEK_CLASSES), inList(c.unit, UNIT_DEFAULT)];
    },
    passes: function (c, x) {
      var day = dayKey(x[c.closed]);
      return !!day && EQC_YEARS.indexOf(+day.slice(0, 4)) !== -1 && (!eqcMinDay || day >= eqcMinDay) &&
        ciHas(['Pick'], x[c.workType]) && ciHas(WEEK_CLASSES, x[c.workClass]) && ciHas(UNIT_DEFAULT, x[c.unit]);
    }
  };
  function eqcRows(list) {
    var groups = new Map();
    list.forEach(function (x) {
      var group = eqcGroup(x[0]);
      if (group === EQC_ELSE) return;
      var unit = x[1] == null ? '' : String(x[1]);
      var key = group + '\u0001' + unit;
      var g = groups.get(key);
      if (!g) { g = { group: group, unit: unit, picks: 0, lines: 0, itemSet: new Set() }; groups.set(key, g); }
      g.picks += num(x[3]);
      g.lines += num(x[4]);
      if (x[2] != null && x[2] !== '') g.itemSet.add(String(x[2]));
    });
    return Array.from(groups.values()).map(function (g) {
      return { group: g.group, unit: g.unit, picks: g.picks, lines: g.lines, items: g.itemSet.size, itemSet: g.itemSet };
    });
  }
  function eqcAttempts() {
    return [
      { name: 'SQL query by template, unit and item', run: function () {
        return resolveDevColumns().then(function (c) {
          requireKeys(c, EQC.keys, resolveDevColumns);
          var g = [c.workTemplate, c.unit, c.item].map(WR.sqlName).join(', ');
          var q = WR.sqlName(c.origQty);
          var sql = 'SELECT ' + g + ', SUM(' + q + '), COUNT(' + q + ') FROM ' + DEV + devWhere(EQC, c, true) + ' GROUP BY ' + g;
          return WR.sqlRows(DEV, sql).then(eqcRows);
        });
      } },
      { name: 'row-level query', run: function () {
        return resolveDevColumns().then(function (c) {
          requireKeys(c, EQC.keys, resolveDevColumns);
          var fields = [c.closed, c.workTemplate, c.unit, c.item, c.origQty, c.workType, c.workClass].concat(pageFilterFields(c))
            .filter(function (f, i, a) { return a.indexOf(f) === i; });
          return WR.withTimeout(domo.get('/data/v1/' + DEV + '?fields=' + fields.map(encodeURIComponent).join(','))).then(function (rows) {
            if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
            return eqcRows(rows.filter(function (x) { return EQC.passes(c, x) && pageFilterMatch(c, x); }).map(function (x) {
              var v = x[c.origQty];
              return [x[c.workTemplate], x[c.unit], x[c.item], v, v == null || v === '' ? 0 : 1];
            }));
          });
        });
      } }
    ];
  }
  function createEqcTable(root, filterRoot) {
    var section = root.closest('section');
    var T = WR.dataTable;
    var compare = T.textCompare;

    filterBar(filterRoot, 'Unit ID Picking Volume by EQC 2026 YTD');
    function setMinDay(v) {
      v = v || '';
      dateFilter.set(v);
      if (v === eqcMinDay) return;
      eqcMinDay = v;
      table.reload();
    }
    var dateFilter = createDateFilter(filterSlot(filterRoot), {
      id: 'wo-eqc-from', label: 'Line Close Date Time', value: eqcMinDay, onChange: setMinDay
    });
    dateFilter.setBounds(Math.min.apply(null, EQC_YEARS) + '-01-01', Math.max.apply(null, EQC_YEARS) + '-12-31', true);
    WR.addResettable(ROUTE, {
      isChanged: function () { return eqcMinDay !== EQC_FROM_DEFAULT; },
      reset: function () { setMinDay(EQC_FROM_DEFAULT); }
    });

    var table = WR.createDataTable({
      dropdowns: [{ key: 'group', label: 'EQC Grouping' }, { key: 'unit', label: 'Unit ID' }],
      dropdownRoot: filterRoot,
      noSearch: true,
      root: root,
      prefix: 'wo-eqc',
      route: ROUTE,
      dataset: DEV,
      label: 'Unit ID Picking Volume by EQC YTD',
      noun: 'picking volume',
      regionLabelId: section.getAttribute('aria-labelledby'),
      autoLoad: false,
      noRange: true,
      rangeLabel: '',
      defaultSort: { key: 'group', dir: 'asc' },
      tieBreak: function (a, b) { return compare(a.group, b.group) || compare(a.unit, b.unit); },
      columns: [
        T.textCol('group', 'EQC Grouping'),
        T.textCol('unit', 'Unit ID'),
        WR.tableSource.numberCol('picks', 'Picks', whole),
        WR.tableSource.numberCol('lines', 'Lines', whole),
        WR.tableSource.numberCol('items', 'Distinct Items', whole)
      ],
      search: function (r) { return r.group + '\u0001' + r.unit; },
      searchPlaceholder: 'EQC group or unit ID',
      summary: function (rows) {
        var p = 0, l = 0, items = new Set();
        rows.forEach(function (r) { p += r.picks; l += r.lines; r.itemSet.forEach(function (i) { items.add(i); }); });
        return 'Grand total: Picks <strong>' + whole.format(p) + '</strong> &middot; Lines <strong>' + whole.format(l) +
          '</strong> &middot; Distinct Items <strong>' + whole.format(items.size) + '</strong>';
      },
      attempts: eqcAttempts
    });
    return table;
  }

  var DAY_MS = 864e5;
  function utcDay(day) { return Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)); }
  function isoWeek(day) {
    var d = new Date(utcDay(day));
    var wd = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - wd);
    return Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY_MS + 1) / 7);
  }
  function firstSunday(y) {
    var jan1 = Date.UTC(y, 0, 1);
    return jan1 + ((7 - new Date(jan1).getUTCDay()) % 7) * DAY_MS;
  }
  function mysqlWeek(day) {
    var t = utcDay(day), fs = firstSunday(+day.slice(0, 4));
    return t < fs ? 0 : Math.floor((t - fs) / (7 * DAY_MS)) + 1;
  }
  function weekYearKey(day) { return +day.slice(0, 4) * 100 + mysqlWeek(day); }
  function weekYearLabel(key) { return Math.floor(key / 100) + '-' + (key % 100); }
  var spanFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  function weekYearSpan(key) {
    var y = Math.floor(key / 100), w = key % 100, fs = firstSunday(y);
    var start = w === 0 ? Date.UTC(y, 0, 1) : fs + (w - 1) * 7 * DAY_MS;
    var end = Math.min(w === 0 ? fs - DAY_MS : start + 6 * DAY_MS, Date.UTC(y, 11, 31));
    return spanFmt.format(new Date(start)) + (end > start ? ' – ' + spanFmt.format(new Date(end)) : '') + ', ' + y;
  }
  function weekLabel(w) { return pad(w); }

  function finishModel(keySet, series) {
    if (!keySet.size) return null;
    var max = 0;
    series.forEach(function (s) { s.total = 0; s.values.forEach(function (v) { s.total += v; if (v > max) max = v; }); });
    return { keys: Array.from(keySet).sort(function (a, b) { return a - b; }), series: series, max: max };
  }
  function buildYearModel(records) {
    var byYear = new Map(), keySet = new Set();
    records.forEach(function (r) {
      if (!r.day) return;
      var y = +r.day.slice(0, 4);
      if (WEEK_YEARS.indexOf(y) === -1) return;
      var w = isoWeek(r.day);
      var m = byYear.get(y);
      if (!m) { m = new Map(); byYear.set(y, m); }
      m.set(w, (m.get(w) || 0) + r.values[0]);
      keySet.add(w);
    });
    var today = todayIso();
    return finishModel(keySet, WEEK_YEARS.filter(function (y) { return byYear.has(y); }).map(function (y) {
      return {
        name: String(y), color: SERIES_COLORS[WEEK_YEARS.indexOf(y) % SERIES_COLORS.length], values: byYear.get(y),
        partialKey: +today.slice(0, 4) === y ? isoWeek(today) : null
      };
    }));
  }
  var VOLUME_LINE_COLOR = '#16264a';
  function buildVolumeModel(records) {
    var maps = [new Map()].concat(VOLUME_BARS.map(function () { return new Map(); })), keySet = new Set();
    records.forEach(function (r) {
      if (!r.day) return;
      var k = weekYearKey(r.day);
      maps.forEach(function (m, i) { if (r.values[i] != null) m.set(k, (m.get(k) || 0) + r.values[i]); });
      keySet.add(k);
    });
    var now = weekYearKey(todayIso());
    return finishModel(keySet, [
      { name: 'Original Work Quantity', color: VOLUME_LINE_COLOR, values: maps[0], partialKey: now }
    ].concat(VOLUME_BARS.map(function (b, i) {
      return { name: b.name, color: b.color, darkLabel: !!b.darkLabel, values: maps[i + 1], partialKey: now, kind: 'bar' };
    })));
  }
  function buildPicksLinesModel(records) {
    var picks = new Map(), lines = new Map(), keySet = new Set();
    records.forEach(function (r) {
      if (!r.day) return;
      var k = weekYearKey(r.day);
      picks.set(k, (picks.get(k) || 0) + r.values[0]);
      lines.set(k, (lines.get(k) || 0) + r.values[1]);
      keySet.add(k);
    });
    var now = weekYearKey(todayIso());
    return finishModel(keySet, [
      { name: 'Picks', color: SERIES_COLORS[0], values: picks, partialKey: now, axis: 'left' },
      { name: 'Lines', color: SERIES_COLORS[1], values: lines, partialKey: now, axis: 'right' }
    ]);
  }

  function niceStep(raw) {
    var mag = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / mag;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
  }
  function niceScale(max) {
    if (!(max > 0)) max = 1;
    var step = niceStep(max / 5);
    return { step: step, top: Math.ceil(max / step) * step };
  }
  function matchedScale(max, left) {
    if (!(max > 0)) max = 1;
    var n = Math.round(left.top / left.step);
    var step = niceStep(max / n);
    return { step: step, top: step * n };
  }
  var compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

  var lineChartCount = 0;
  function createLineChart(root, cfg) {
    var section = root.closest('section');
    var labelId = section.getAttribute('aria-labelledby');
    root.innerHTML =
      '<div class="chart-legend" aria-label="' + esc(cfg.legendLabel) + '"></div>' +
      '<div class="chart-wrap">' +
        '<div class="report-state" role="status"></div>' +
        '<div class="chart-row" hidden>' +
          '<svg class="bar-chart chart-yaxis" aria-hidden="true"></svg>' +
          '<div class="chart-scroll"><svg class="bar-chart wk-chart" role="group" aria-labelledby="' + labelId + '"></svg></div>' +
          '<svg class="bar-chart chart-yaxis chart-yaxis-right" aria-hidden="true" style="display:none"></svg>' +
        '</div>' +
        '<div class="chart-tooltip" role="tooltip" hidden></div>' +
      '</div>' +
      tableToggleHtml(cfg.title, 'Exact values for every ' + cfg.xTitle.toLowerCase() + ', latest first');
    var el = {
      legend: root.querySelector('.chart-legend'),
      state: root.querySelector('.report-state'),
      wrap: root.querySelector('.chart-wrap'),
      row: root.querySelector('.chart-row'),
      yAxis: root.querySelector('.chart-yaxis'),
      yAxisRight: root.querySelector('.chart-yaxis-right'),
      scroll: root.querySelector('.chart-scroll'),
      svg: root.querySelector('.chart-scroll svg'),
      tooltip: root.querySelector('.chart-tooltip'),
      table: root.querySelector('table')
    };
    var tableToggle = makeTableToggle(root);
    var model = null, geom = null;
    var chartId = ++lineChartCount;
    var WM ={ top: 14, right: 50, bottom: 40, left: 6 };
    var MIN_STEP = cfg.minStep || 14;
    var H = cfg.height || 300;

    function partial(s, k) { return s.partialKey === k; }
    function stackTotal(bars, k) {
      var t = 0;
      bars.forEach(function (s) { var v = s.values.get(k); if (v > 0) t += v; });
      return t;
    }
    function linePath(s, keys, x, yOf) {
      var d = '', pen = false;
      keys.forEach(function (k, i) {
        var val = s.values.get(k);
        if (val == null) { pen = false; return; }
        d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ',' + yOf(s, val).toFixed(1);
        pen = true;
      });
      return d;
    }

    function renderChart(atEnd) {
      var keys = model.keys;
      var bars = model.series.filter(function (s) { return s.kind === 'bar'; });
      var lines = model.series.filter(function (s) { return s.kind !== 'bar'; });
      var pctBars = !!cfg.barPercent && bars.length > 0;
      var dual = pctBars || model.series.some(function (s) { return s.axis === 'right'; });
      var axisW = cfg.yTitle ? 70 : AXIS_W;
      var available = Math.max(0, el.row.clientWidth - axisW - (dual ? axisW : 0));
      var width = Math.max(available, WM.left + WM.right + keys.length * MIN_STEP);
      var plotW = width - WM.left - WM.right;
      var plotH = H - WM.top - WM.bottom;
      var band = plotW / keys.length;
      function x(i) { return WM.left + band * i + band / 2; }
      var viewW = el.scroll.clientWidth || available;
      var maxLeft = Math.max(0, width - viewW);
      var left0 = atEnd ? maxLeft : Math.min(el.scroll.scrollLeft, maxLeft);
      var i0 = Math.max(0, Math.floor((left0 - WM.left) / band));
      var i1 = Math.min(keys.length - 1, Math.ceil((left0 + viewW - WM.left) / band));
      var inView = keys.slice(i0, i1 + 1);
      function sideMax(right) {
        var m = 0;
        lines.forEach(function (s) {
          if ((s.axis === 'right') !== right) return;
          inView.forEach(function (k) { var v = s.values.get(k); if (v > m) m = v; });
        });
        if (!right && !pctBars) inView.forEach(function (k) { var t = stackTotal(bars, k); if (t > m) m = t; });
        return m;
      }
      var sc = niceScale(sideMax(false));
      var scR = dual && !pctBars ? matchedScale(sideMax(true), sc) : null;
      function y(v) { return WM.top + plotH - (v / sc.top) * plotH; }
      function yR(v) { return WM.top + plotH - (v / scR.top) * plotH; }
      function yOf(s, v) { return s.axis === 'right' ? yR(v) : y(v); }
      var midY = WM.top + plotH / 2;

      var svg = '', axis = '', axisR = '';
      var steps = Math.round(sc.top / sc.step);
      for (var t = 0; t <= steps; t++) {
        var gy = Math.round(y(t * sc.step)) + 0.5;
        svg += '<line class="grid' + (t === 0 ? ' baseline' : '') + '" x1="0" x2="' + width + '" y1="' + gy + '" y2="' + gy + '"/>';
        axis += '<text class="tick y-tick" x="' + (axisW - 8) + '" y="' + gy + '" dy="0.32em">' + compact.format(t * sc.step) + '</text>';
        if (dual) axisR += '<text class="tick y-tick-right" x="8" y="' + gy + '" dy="0.32em">' +
          (pctBars ? Math.round(t / steps * 100) + '%' : compact.format(t * scR.step)) + '</text>';
      }
      if (cfg.yTitle) {
        axis += '<text class="axis-title" transform="translate(12 ' + midY + ') rotate(-90)">' + esc(cfg.yTitle) + '</text>';
      }
      if (dual && cfg.yTitleRight) {
        axisR += '<text class="axis-title" transform="translate(' + (axisW - 12) + ' ' + midY + ') rotate(90)">' + esc(cfg.yTitleRight) + '</text>';
      }
      [[el.yAxis, axis, true], [el.yAxisRight, axisR, dual]].forEach(function (a) {
        a[0].style.display = a[2] ? '' : 'none';
        if (!a[2]) return;
        a[0].setAttribute('width', axisW);
        a[0].setAttribute('height', H);
        a[0].setAttribute('viewBox', '0 0 ' + axisW + ' ' + H);
        a[0].innerHTML = a[1];
      });

      var every = Math.max(1, Math.ceil(cfg.tickW / band));
      keys.forEach(function (k, i) {
        if ((keys.length - 1 - i) % every !== 0 || x(i) < cfg.tickW / 2) return;
        svg += '<text class="tick x-tick" x="' + x(i) + '" y="' + (WM.top + plotH + 18) + '">' + esc(cfg.label(k)) + '</text>';
      });
      svg += '<text class="axis-title" x="' + (WM.left + plotW / 2) + '" y="' + (H - 4) + '">' + esc(cfg.xTitle) + '</text>';

      var clipId = 'wk-clip-' + chartId;
      svg += '<clipPath id="' + clipId + '"><rect x="0" y="' + (WM.top - 6) + '" width="' + width + '" height="' + (plotH + 8) + '"/></clipPath>' +
        '<g clip-path="url(#' + clipId + ')">';
      var bw = Math.max(2, Math.min(cfg.barMax || 28, band * 0.7));
      keys.forEach(function (k, i) {
        var base = 0, tot = pctBars ? stackTotal(bars, k) : 0;
        bars.forEach(function (s) {
          var val = s.values.get(k);
          if (!(val > 0)) return;
          var yTop, yBot;
          if (pctBars) {
            yBot = WM.top + plotH - (base / tot) * plotH;
            yTop = WM.top + plotH - ((base + val) / tot) * plotH;
          } else {
            yTop = y(base + val); yBot = y(base);
          }
          var h = Math.max(0, yBot - yTop);
          svg += '<rect class="wk-bar" fill="' + s.color + '" x="' + (x(i) - bw / 2).toFixed(1) + '" y="' + yTop.toFixed(1) +
            '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '"/>';
          if (pctBars && h >= 14 && bw >= 24) {
            svg += '<text class="wo-seg-label' + (s.darkLabel ? ' is-dark' : '') + '" x="' + x(i).toFixed(1) + '" y="' +
              (yTop + h / 2).toFixed(1) + '" dy="0.35em">' + Math.round(val / tot * 100) + '%</text>';
          }
          base += val;
        });
      });
      var ends = [];
      lines.forEach(function (s) {
        if (bars.length) svg += '<path class="wk-line-casing" d="' + linePath(s, keys, x, yOf) + '"/>';
        var d = '', pen = false, last = null, lone = [];
        keys.forEach(function (k, i) {
          var val = s.values.get(k);
          if (val == null) { pen = false; return; }
          var px = x(i), py = yOf(s, val);
          var nextHas = i + 1 < keys.length && s.values.get(keys[i + 1]) != null;
          if (!pen && !nextHas) lone.push([px, py]);
          d += (pen ? 'L' : 'M') + px.toFixed(1) + ',' + py.toFixed(1);
          pen = true;
          last = { x: px, y: py };
        });
        svg += '<path class="wk-line" stroke="' + s.color + '" d="' + d + '"/>';
        lone.forEach(function (p) { svg += '<circle class="wk-lone" fill="' + s.color + '" cx="' + p[0] + '" cy="' + p[1] + '" r="2.5"/>'; });
        if (last) ends.push({ s: s, x: last.x, y: Math.max(WM.top, last.y) });
      });
      svg += '</g>';
      ends.sort(function (a, b) { return a.y - b.y; });
      if (cfg.noEndLabels) ends = [];
      ends.forEach(function (e, k) {
        var prev = ends[k - 1];
        e.ly = prev && Math.abs(e.x - prev.x) < 40 && e.y - prev.ly < 14 ? prev.ly + 14 : e.y;
        svg += '<text class="wk-end" x="' + (e.x + 6) + '" y="' + e.ly + '" dy="0.32em">' + esc(e.s.name) + '</text>';
      });

      keys.forEach(function (k, i) {
        var aria = cfg.tipTitle(k) + ': ' + model.series.map(function (s) {
          var val = s.values.get(k);
          var share = cfg.barPercent && s.kind === 'bar' && val != null ? ' (' + pct1.format(val / (stackTotal(bars, k) || 1) * 100) + '%)' : '';
          return s.name + ' ' + (val == null ? 'no data' : whole.format(val) + share + (partial(s, k) ? ' so far' : ''));
        }).join('; ');
        svg += '<g class="col" data-i="' + i + '" tabindex="0" role="img" aria-label="' + esc(aria) + '">' +
          '<rect class="hit" x="' + (WM.left + band * i) + '" y="' + WM.top + '" width="' + band + '" height="' + plotH + '"/></g>';
      });
      svg += '<g class="wk-hover" aria-hidden="true"></g>';

      el.svg.setAttribute('width', width);
      el.svg.setAttribute('height', H);
      el.svg.setAttribute('viewBox', '0 0 ' + width + ' ' + H);
      el.svg.innerHTML = svg;
      geom = { x: x, yOf: yOf, top: WM.top, bottom: WM.top + plotH };
    }

    function showTooltip(g) {
      var i = +g.getAttribute('data-i');
      var k = model && model.keys[i];
      if (k == null) return;
      var gx = geom.x(i);
      var hover = '<line class="wk-cross" x1="' + gx + '" x2="' + gx + '" y1="' + geom.top + '" y2="' + geom.bottom + '"/>';
      var rows = '';
      var list = cfg.newestFirst ? model.series.slice().reverse() : model.series;
      var barTot = cfg.barPercent ? stackTotal(model.series.filter(function (s) { return s.kind === 'bar'; }), k) : 0;
      list.forEach(function (s) {
        var val = s.values.get(k);
        if (barTot && s.kind === 'bar' && val != null) {
          rows += '<div class="tt-row"><span class="legend-swatch" style="background:' + s.color + '"></span>' +
            '<span class="tt-name">' + esc(s.name) + (partial(s, k) ? ' <span class="wo-muted">(so far)</span>' : '') + '</span>' +
            '<span class="tt-val">' + pct1.format(val / barTot * 100) + '%</span>' +
            '<span class="tt-val wo-tt-qty">' + whole.format(val) + '</span></div>';
          return;
        }
        if (val != null && s.kind !== 'bar') hover += '<circle class="wk-dot" fill="' + s.color + '" cx="' + gx + '" cy="' + geom.yOf(s, val) + '" r="4.5"/>';
        rows += '<div class="tt-row"><span class="legend-swatch" style="background:' + s.color + '"></span>' +
          '<span class="tt-name">' + esc(s.name) + (partial(s, k) ? ' <span class="wo-muted">(so far)</span>' : '') + '</span>' +
          '<span class="tt-val">' + (val == null ? '&ndash;' : whole.format(val)) + '</span></div>';
      });
      el.svg.querySelector('.wk-hover').innerHTML = hover;
      el.tooltip.innerHTML = '<div class="tt-title">' + esc(cfg.tipTitle(k)) + '</div>' +
        '<div class="tt-sub">' + esc(cfg.tipSub(k)) + '</div>' + rows;
      el.tooltip.hidden = false;
      var wrapBox = el.wrap.getBoundingClientRect();
      var hit = g.querySelector('.hit').getBoundingClientRect();
      var tw = el.tooltip.offsetWidth;
      var left = hit.right - wrapBox.left + 8;
      if (left + tw > wrapBox.width) left = hit.left - wrapBox.left - tw - 8;
      el.tooltip.style.left = Math.max(0, left) + 'px';
      el.tooltip.style.top = '16px';
    }
    function hideTooltip() {
      el.tooltip.hidden = true;
      var h = el.svg.querySelector('.wk-hover');
      if (h) h.innerHTML = '';
    }
    el.svg.addEventListener('mouseover', function (e) { var g = e.target.closest('.col'); if (g) showTooltip(g); });
    el.svg.addEventListener('mouseleave', hideTooltip);
    el.svg.addEventListener('focusin', function (e) { var g = e.target.closest('.col'); if (g) showTooltip(g); });
    el.svg.addEventListener('focusout', hideTooltip);
    el.scroll.addEventListener('scroll', hideTooltip);

    function renderLegend() {
      el.legend.innerHTML = model.series.map(function (s) {
        var side = s.axis === 'right' ? ' <span class="wo-muted">(right axis)</span>' : s.axis === 'left' ? ' <span class="wo-muted">(left axis)</span>' : '';
        return '<span class="legend-item"><span class="legend-swatch' + (s.kind === 'bar' ? '' : ' legend-line') + '" style="background:' + s.color + '"></span>' +
          esc(s.name) + side + '</span>';
      }).join('') + '<span class="legend-item wo-muted">Y axis fits the weeks in view; scroll sideways for earlier weeks</span>';
    }
    function renderTable() {
      var html = '<thead><tr><th scope="col" class="corner">' + esc(cfg.xTitle) + '</th>';
      model.series.forEach(function (s) { html += '<th scope="col">' + esc(s.name) + '</th>'; });
      html += '</tr></thead><tbody><tr class="total-row"><th scope="row">' + esc(cfg.totalLabel) + '</th>';
      model.series.forEach(function (s) { html += '<td>' + whole.format(s.total) + '</td>'; });
      html += '</tr>';
      model.keys.slice().reverse().forEach(function (k) {
        html += '<tr><th scope="row">' + esc(cfg.label(k)) + '</th>';
        model.series.forEach(function (s) {
          var val = s.values.get(k);
          html += '<td>' + (val == null ? '' : whole.format(val) + (partial(s, k) ? ' <span class="wo-muted">(so far)</span>' : '')) + '</td>';
        });
        html += '</tr>';
      });
      el.table.innerHTML = html + '</tbody>';
      tableToggle.show();
    }

    function showState(kind, message, detail) {
      model = null;
      el.row.hidden = true;
      el.tooltip.hidden = true;
      tableToggle.hide();
      el.legend.innerHTML = '';
      el.state.hidden = false;
      el.state.className = 'report-state ' + kind;
      if (kind === 'loading') {
        el.state.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Loading ' + esc(cfg.noun) + '&hellip;</span>' +
          '<span class="state-progress"></span>';
      } else if (kind === 'error') {
        el.state.innerHTML = '<span>' + esc(message) + '</span>' +
          (detail ? '<code class="state-detail">' + esc(detail) + '</code>' : '') +
          '<button type="button" class="btn-ghost" data-retry>Try again</button>';
      } else {
        el.state.innerHTML = '<span>' + esc(message) + '</span>';
      }
    }
    function setProgress(text) {
      var p = el.state.querySelector('.state-progress');
      if (p) p.textContent = text;
    }
    function render(records) {
      model = cfg.build(records);
      if (!model) { showState('empty', cfg.emptyText); return; }
      el.state.hidden = true;
      el.row.hidden = false;
      renderLegend();
      renderTable();
      renderChart(true);
      el.scroll.scrollLeft = el.scroll.scrollWidth;
      lastLeft = el.scroll.scrollLeft;
    }
    function redraw() {
      if (!model || el.row.hidden || report.hidden) return;
      hideTooltip();
      renderChart();
    }
    var scrollTimer, lastLeft = 0;
    el.scroll.addEventListener('scroll', function () {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () {
        if (!model || Math.abs(el.scroll.scrollLeft - lastLeft) < 2) return;
        lastLeft = el.scroll.scrollLeft;
        renderChart();
      }, 120);
    });
    function exportData() {
      if (!model) return null;
      return {
        columns: [{ label: cfg.xTitle, type: 'text' }].concat(model.series.map(function (s) { return { label: s.name, type: 'number' }; })),
        rows: model.keys.map(function (k) {
          return [cfg.label(k)].concat(model.series.map(function (s) { var v = s.values.get(k); return v == null ? '' : v; }));
        })
      };
    }
    return {
      title: cfg.title,
      kind: 'chart',
      el: root,
      exportData: exportData,
      render: render,
      redraw: redraw,
      showState: showState,
      setProgress: setProgress,
      colorOf: function () { return {}; },
      onRetry: function (fn) {
        el.state.addEventListener('click', function (e) { if (e.target.closest('[data-retry]')) fn(); });
      }
    };
  }

  function createLoader(spec, chart, table) {
    var st = { loaded: false, loading: false, seq: 0 };
    function load() {
      var seq = ++st.seq;
      st.loaded = false;
      st.loading = true;
      chart.showState('loading');
      if (table) table.showState('loading');
      var started = Date.now(), step = '';
      function paint() {
        if (seq === st.seq) chart.setProgress(step + ' · ' + Math.floor((Date.now() - started) / 1000) + 's');
      }
      var ticker = setInterval(paint, 1000);
      function progress(n, total, name) { step = 'Step ' + n + ' of ' + total + ': ' + name; paint(); }
      var run = !spec.attempts ? loadRecords(spec, progress)
        : !WR.hasDomo() ? Promise.reject(new Error('This report needs Domo data. Open the app in Domo (or run it with domo dev).'))
        : WR.runAttempts(spec.label, spec.attempts(), progress);
      run
        .then(function (records) {
          if (seq !== st.seq) return;
          st.loaded = true;
          chart.render(records);
          if (table) table.render(records, chart.colorOf());
        })
        .catch(function (err) {
          if (seq !== st.seq) return;
          console.error(spec.label + ': failed to load.', err);
          return (err && err.isColumnCheck ? Promise.resolve(err.message) : WR.explainColumnError(spec.dataset || DATASET, err)).then(function (detail) {
            if (seq !== st.seq) return;
            chart.showState('error', 'The chart data could not be loaded.', detail);
            if (table) table.showState('error', 'The table data could not be loaded. See the message under ' + chart.title + '.');
          });
        })
        .then(function () { clearInterval(ticker); if (seq === st.seq) st.loading = false; });
    }
    chart.onRetry(load);
    return {
      load: load,
      ensureLoaded: function () { if (!st.loaded && !st.loading) load(); else chart.redraw(); }
    };
  }

  var charts = [];
  var loaders = [];

  var pickRoot = report.querySelector('[data-chart="wo-pick-month"]');
  var pickChart = pickRoot ? createMonthChart(pickRoot, {
    title: 'Pick Work Qty % Breakdown by Month', valueLabel: 'Work Quantity', noun: 'pick work', legendId: 'wo-pick-legend'
  }) : null;
  var l6mRoot = report.querySelector('[data-table="wo-pick-l6m"]');
  var l6mTable = l6mRoot ? createL6MTable(l6mRoot) : null;
  if (pickChart) {
    WR.addExportSource(ROUTE, pickChart);
    charts.push(pickChart);
    loaders.push(createLoader(PICK_QTY, pickChart, l6mTable));
  }
  if (l6mTable) {
    if (pickChart) l6mTable.onRendered = pickChart.redraw;
    WR.addExportSource(ROUTE, l6mTable);
    WR.addResettable(ROUTE, l6mTable);
  }

  var recRoot = report.querySelector('[data-chart="wo-rec-month"]');
  var recChart = recRoot ? createMonthChart(recRoot, {
    title: 'REC Work Lines % Breakdown by Month', valueLabel: 'Work Lines', noun: 'REC work lines'
  }) : null;
  if (recChart) {
    WR.addExportSource(ROUTE, recChart);
    charts.push(recChart);
    loaders.push(createLoader(REC_LINES, recChart, null));
  }

  var itemRoot = report.querySelector('[data-table="wo-pick-items"]');
  var itemTable = itemRoot && WR.createDataTable
    ? createItemTable(itemRoot, PICK_ITEMS, report.querySelector('[data-filters="wo-pick-items"]')) : null;
  if (itemTable) loaders.push({ load: itemTable.reload, ensureLoaded: itemTable.ensureLoaded });

  var somodRoot = report.querySelector('[data-table="wo-somod-lp"]');
  var somodTable = somodRoot && WR.createDataTable ? createSoModTable(somodRoot) : null;
  if (somodTable) loaders.push({ load: somodTable.reload, ensureLoaded: somodTable.ensureLoaded });


  function addLineChart(spec, selector, cfg) {
    var root = report.querySelector(selector);
    if (!root) return null;
    var chart = createLineChart(root, cfg);
    if (!spec.attempts) spec.attempts = function () { return weekAttempts(spec); };
    WR.addExportSource(ROUTE, chart);
    charts.push(chart);
    return createLoader(spec, chart, null);
  }
  var casesLoader = addLineChart(WEEKLY_CASES, '[data-chart="wo-cases-week"]', {
    title: 'Weekly Cases Picked', noun: 'cases picked', legendLabel: 'Year legend',
    emptyText: 'No cases picked in ' + WEEK_YEARS.join(', ') + ' match the applied filters.',
    build: buildYearModel, label: weekLabel, tickW: 24, xTitle: 'Week', newestFirst: true,
    yTitle: 'Sum of Cases Processed',
    tipTitle: function (w) { return 'Week ' + weekLabel(w); },
    tipSub: function () { return 'Cases Picked'; },
    totalLabel: 'Total Cases Picked'
  });
  if (casesLoader) loaders.push(casesLoader);

  var plLoader = addLineChart(PICKS_LINES, '[data-chart="wo-picks-lines"]', {
    title: 'Weekly Picks vs Lines', noun: 'picks and lines', legendLabel: 'Picks and Lines legend',
    emptyText: 'No picks match the applied filters.',
    build: buildPicksLinesModel, label: weekYearLabel, tickW: 52, xTitle: 'Week-Year',
    yTitle: 'Sum of Original Work Quantity', yTitleRight: 'Count of Original Work Quantity',
    tipTitle: function (k) { return 'Week-Year ' + weekYearLabel(k); },
    tipSub: weekYearSpan,
    totalLabel: 'Total'
  });
  var unitBar = report.querySelector('[data-filters="wo-picks-lines"]');
  if (plLoader && unitBar) {
    var unitMs = WR.createMultiSelect({
      root: filterSlot(filterBar(unitBar, 'Weekly Picks vs Lines')), id: 'wo-unit', label: 'Unit ID',
      onApply: function (sel) { unitSel = sel; plLoader.load(); }
    });
    unitMs.setOptions(UNIT_DEFAULT);
    unitMs.setSelection(new Set(UNIT_DEFAULT));
    var unitOptionsAsked = false;
    var askUnitOptions = function () {
      if (unitOptionsAsked || !WR.hasDomo()) return;
      unitOptionsAsked = true;
      loadUnitOptions().then(function (values) { unitMs.setOptions(values); }, function (err) {
        unitOptionsAsked = false;
        console.warn('UnitId choices could not be loaded.', err);
      });
    };
    var isDefaultUnits = function () {
      return !!unitSel && unitSel.size === UNIT_DEFAULT.length && UNIT_DEFAULT.every(function (u) { return unitSel.has(u); });
    };
    WR.addResettable(ROUTE, {
      isChanged: function () { return !isDefaultUnits(); },
      reset: function () {
        unitSel = new Set(UNIT_DEFAULT);
        unitMs.setSelection(new Set(UNIT_DEFAULT));
        plLoader.load();
      }
    });
    loaders.push({
      load: function () { askUnitOptions(); plLoader.load(); },
      ensureLoaded: function () { askUnitOptions(); plLoader.ensureLoaded(); }
    });
  } else if (plLoader) {
    loaders.push(plLoader);
  }

  var volumeLoader = addLineChart(PICK_VOLUME, '[data-chart="wo-pick-volume"]', {
    title: 'Warehouse Picking Volume', noun: 'picking volume', legendLabel: 'Warehouse Picking Volume legend',
    emptyText: 'No picking volume matches the applied filters.',
    build: buildVolumeModel, label: weekYearLabel, tickW: 52, xTitle: 'Week-Year',
    yTitle: 'Sum of Original Work Quantity (line)', yTitleRight: 'Share of quantity (bars)',
    barPercent: true, minStep: 36, barMax: 30, height: 340, noEndLabels: true,
    tipTitle: function (k) { return 'Week-Year ' + weekYearLabel(k); },
    tipSub: weekYearSpan,
    totalLabel: 'Total'
  });
  var volumeUnitBar = report.querySelector('[data-filters="wo-pick-volume"]');
  if (volumeLoader && volumeUnitBar) {
    var volumeUnitMs = WR.createMultiSelect({
      root: filterSlot(filterBar(volumeUnitBar, 'Warehouse Picking Volume')), id: 'wo-volume-unit', label: 'Unit ID',
      onApply: function (sel) { volumeUnitSel = sel; volumeLoader.load(); }
    });
    volumeUnitMs.setOptions(UNIT_DEFAULT);
    volumeUnitMs.setSelection(new Set(UNIT_DEFAULT));
    var isDefaultVolumeUnits = function () {
      return !volumeUnitSel || (volumeUnitSel.size === UNIT_DEFAULT.length && UNIT_DEFAULT.every(function (u) { return volumeUnitSel.has(u); }));
    };
    WR.addResettable(ROUTE, {
      isChanged: function () { return !isDefaultVolumeUnits(); },
      reset: function () {
        volumeUnitSel = new Set(UNIT_DEFAULT);
        volumeUnitMs.setSelection(new Set(UNIT_DEFAULT));
        volumeLoader.load();
      }
    });
  }
  if (volumeLoader) loaders.push(volumeLoader);

  var unitIdRoot = report.querySelector('[data-table="wo-unit-id"]');
  var unitIdFilters = report.querySelector('[data-filters="wo-unitid"]');
  var unitIdTable = unitIdRoot && unitIdFilters && WR.createDataTable ? createUnitIdTable(unitIdRoot, unitIdFilters) : null;
  if (unitIdTable) loaders.push({ load: unitIdTable.reload, ensureLoaded: unitIdTable.ensureLoaded });

  var eqcRoot = report.querySelector('[data-table="wo-unit-eqc"]');
  var eqcFilters = report.querySelector('[data-filters="wo-eqc"]');
  var eqcTable = eqcRoot && eqcFilters && WR.createDataTable ? createEqcTable(eqcRoot, eqcFilters) : null;
  if (eqcTable) loaders.push({ load: eqcTable.reload, ensureLoaded: eqcTable.ensureLoaded });

  function loadAll() { loaders.forEach(function (l) { l.load(); }); }

  var filterRoot = document.getElementById('wo-filters');
  var filtersStarted = false;
  if (filterRoot) {
    PAGE_FILTERS.forEach(function (f) {
      pageSel[f.key] = null;
      f.holder = document.createElement('div');
      filterRoot.appendChild(f.holder);
      f.ms = WR.createMultiSelect({
        root: f.holder,
        id: 'wo-f-' + f.key,
        label: f.label,
        format: f.derive === 'month' ? monthLabel : undefined,
        descending: !!f.derive,
        onApply: function (sel) { pageSel[f.key] = sel; loadAll(); }
      });
      f.ms.setOptions([]);
      setFilterState(f, 'loading');
    });
    WR.addResettable(ROUTE, {
      isChanged: function () { return PAGE_FILTERS.some(function (f) { return pageSel[f.key]; }); },
      reset: function () {
        PAGE_FILTERS.forEach(function (f) {
          pageSel[f.key] = null;
          f.ms.setSelection(null);
          if (f.state !== 'ready') setFilterState(f, f.state, f.note);
        });
        loadAll();
      }
    });
  }

  function setFilterState(f, kind, note) {
    var button = f.holder.querySelector('.qf-button');
    var value = f.holder.querySelector('.qf-value');
    f.state = kind;
    f.note = note;
    button.disabled = kind !== 'ready';
    f.holder.classList.toggle('is-unavailable', kind === 'unavailable' || kind === 'error');
    button.title = note || '';
    if (kind === 'loading') value.textContent = 'Loading…';
    else if (kind === 'unavailable') value.textContent = 'Not in this data';
    else if (kind === 'error') value.textContent = 'Could not load';
  }

  var FILTER_DATASETS = [
    { resolve: resolveColumns, options: loadFilterOptions },
    { resolve: resolveDevColumns, options: loadDevFilterOptions }
  ];

  function startFilters() {
    if (!filterRoot || filtersStarted || !WR.hasDomo()) return;
    filtersStarted = true;
    Promise.all(FILTER_DATASETS.map(function (d) {
      return d.resolve().catch(function (err) { console.warn('Report filters: columns could not be read.', err); return null; });
    })).then(function (cols) {
      if (cols.every(function (c) { return !c; })) {
        filtersStarted = false;
        PAGE_FILTERS.forEach(function (f) { setFilterState(f, 'error', 'The dataset columns could not be read.'); });
        return;
      }
      PAGE_FILTERS.forEach(function (f) {
        var jobs = [], used = [];
        FILTER_DATASETS.forEach(function (d, i) {
          var c = cols[i];
          var t = c && filterTarget(c, f);
          if (!t) return;
          used.push(c.alias + (t.kind !== 'text' ? ' (worked out from ' + t.col + ')' : ''));
          jobs.push(d.options(c, t).catch(function (err) {
            console.warn(f.label + ' (' + c.alias + '): choices could not be loaded.', err);
            return null;
          }));
        });
        if (!jobs.length) {
          setFilterState(f, 'unavailable', 'No ' + f.label + ' column' + (f.derive ? ' (or SO created date column)' : '') +
            ' was found in ' + DATASET + ' or ' + DEV + ', the datasets this report\'s views use, so this filter has nothing to filter yet.');
          return;
        }
        Promise.all(jobs).then(function (lists) {
          if (lists.every(function (l) { return !l; })) { setFilterState(f, 'error', 'The choices could not be loaded.'); return; }
          var all = new Set();
          lists.forEach(function (l) { if (l) l.forEach(function (v) { all.add(v); }); });
          f.ms.setOptions(Array.from(all));
          setFilterState(f, 'ready', 'Filters the views that use ' + used.join(' and '));
        });
      });
    });
  }

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { charts.forEach(function (c) { c.redraw(); }); }, 150);
  });

  var sectionNav = document.getElementById('wo-section-nav');
  if (sectionNav) {
    var navScroll = document.getElementById('wo-sn-scroll');
    var navButtons = Array.prototype.slice.call(sectionNav.querySelectorAll('button[data-section]'));
    var syncNavHeight = function () {
      if (!report.hidden) document.documentElement.style.setProperty('--section-nav-h', sectionNav.offsetHeight + 'px');
    };
    var setCurrentSection = function (id) {
      navButtons.forEach(function (b) {
        if (b.getAttribute('data-section') !== id) { b.removeAttribute('aria-current'); return; }
        b.setAttribute('aria-current', 'true');
        var left = b.getBoundingClientRect().left - navScroll.getBoundingClientRect().left + navScroll.scrollLeft;
        if (left < navScroll.scrollLeft || left + b.offsetWidth > navScroll.scrollLeft + navScroll.clientWidth) {
          navScroll.scrollLeft = left - 24;
        }
      });
    };
    var pinnedUntil = 0;
    sectionNav.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-section]');
      var target = b && document.getElementById(b.getAttribute('data-section'));
      if (!target) return;
      syncNavHeight();
      setCurrentSection(target.id);
      pinnedUntil = Date.now() + 1000;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    var updateCurrentSection = function () {
      if (report.hidden || Date.now() < pinnedUntil) return;
      var atBottom = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) { setCurrentSection(navButtons[navButtons.length - 1].getAttribute('data-section')); return; }
      var line = sectionNav.getBoundingClientRect().bottom + 24;
      var current = navButtons[0].getAttribute('data-section');
      navButtons.forEach(function (b) {
        var s = document.getElementById(b.getAttribute('data-section'));
        if (s && s.getBoundingClientRect().top <= line) current = s.id;
      });
      setCurrentSection(current);
    };
    var navTick = false;
    window.addEventListener('scroll', function () {
      if (navTick) return;
      navTick = true;
      requestAnimationFrame(function () { navTick = false; updateCurrentSection(); });
    }, { passive: true });
    window.addEventListener('resize', syncNavHeight);
  }

  WR.showDatasetUpdated('wo-tile-updated', DATASET, DATASET_ID);
  WR.registerReport(ROUTE, {
    main: report,
    title: 'Warehouse Orders Overview',
    onOpen: function () {
      if (sectionNav) {
        document.documentElement.style.setProperty('--section-nav-h', sectionNav.offsetHeight + 'px');
        setCurrentSection(sectionNav.querySelector('button[data-section]').getAttribute('data-section'));
      }
      startFilters();
      loaders.forEach(function (l) { l.ensureLoaded(); });
    }
  });
})();
