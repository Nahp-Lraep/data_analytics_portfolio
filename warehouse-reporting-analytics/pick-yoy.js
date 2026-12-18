(function () {
  'use strict';

  var DATASET = 'WarehouseWorkDEV';
  var COL = {
    closed: 'Line Close Date Time',
    cases: 'Cases Processed',
    eaches: 'Eaches Processed',
    pallets: 'Pallets Processed'
  };
  var UNIT_FIELD = { Cases: 'cases', Eaches: 'eaches', Pallets: 'pallets' };

  var INBOUND_FILTERS = [
    { column: 'Line Work Status', values: ['Closed'] },
    { column: 'Line Work Type', values: ['Pick'] },
    { column: 'workclassid', values: ['PORec'] }
  ];
  var OUTBOUND_FILTERS = [
    { column: 'Line Work Status', values: ['Closed'] },
    { column: 'Line Work Type', values: ['Pick'] },
    { column: 'workclassid', values: ['Conveyor', 'PTL Convey', 'SOCS', 'SOFullPL'] }
  ];

  var MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  var MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var YEAR_COLORS = ['#257de0', '#f47230', '#00b894'];
  var YEARS_SHOWN = 3;

  var esc = WR.esc;
  var whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  var compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
  var clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
  var pct = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 0, signDisplay: 'exceptZero' });

  function num(v) {
    if (v == null || v === '') return 0;
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }
  function currentUnitOf(unitName) {
    var checked = document.querySelector('input[name="' + (unitName || 'epr-unit') + '"]:checked');
    return checked && UNIT_FIELD[checked.value] ? checked.value : 'Cases';
  }
  function niceStep(max, targetTicks) {
    var raw = max / targetTicks;
    var mag = Math.pow(10, Math.floor(Math.log10(raw)));
    var norm = raw / mag;
    return (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
  }

  function filterSql(filters) {
    return (filters || []).map(function (f) {
      return ' AND ' + WR.sqlName(f.column) + ' IN (' + f.values.map(WR.sqlText).join(', ') + ')';
    }).join('');
  }
  function passesFilters(row, filters) {
    return (filters || []).every(function (f) { return f.values.indexOf(row[f.column]) !== -1; });
  }

  function dateOf(v) {
    if (v == null || v === '') return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    var d = WR.parseTimestamp(v);
    return d && !isNaN(d) ? new Date(d.getFullYear(), d.getMonth(), d.getDate()) : null;
  }

  function isoWeek(date) {
    var d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    d.setUTCDate(d.getUTCDate() + 3 - (d.getUTCDay() + 6) % 7);
    var jan4 = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
    return 1 + Math.round(((d - jan4) / 864e5 - 3 + (jan4.getUTCDay() + 6) % 7) / 7);
  }
  function pad2(n) { return String(n).padStart(2, '0'); }

  var GRAINS = {
    month: {
      count: 12,
      sqlExpr: function (c) { return 'MONTH(' + c + ')'; },
      bucket: function (d) { return d.getMonth() + 1; },
      short: function (i) { return MONTHS_SHORT[i - 1]; },
      long: function (i) { return MONTHS_LONG[i - 1]; },
      noun: 'Month', plural: 'months', toDate: 'month to date',
      span: function (n) { return n === 1 ? MONTHS_SHORT[0] : MONTHS_SHORT[0] + '–' + MONTHS_SHORT[n - 1]; },
      minBand: 0
    },
    week: {
      count: 53,
      sqlExpr: function (c) { return "DATE_FORMAT(" + c + ", '%v')"; },
      bucket: isoWeek,
      short: pad2,
      long: function (i) { return 'Week ' + pad2(i); },
      noun: 'Week', plural: 'weeks', toDate: 'week to date',
      span: function (n) { return n === 1 ? 'Week 01' : 'Weeks 01–' + pad2(n); },
      minBand: 22
    }
  };

  function createYoyChart(cfg) {
    var root = cfg.root;
    var p = cfg.prefix;
    var G = GRAINS[cfg.grain || 'month'];
    var unitName = cfg.unitName || 'epr-unit';
    function currentUnit() { return currentUnitOf(unitName); }
    var today = new Date();
    var thisYear = today.getFullYear();
    var curBucket = G.bucket(today);
    var years = [];
    for (var i = 0; i < YEARS_SHOWN; i++) years.push(thisYear - i);
    var firstYear = years[years.length - 1];

    var state = { cells: null, loading: false, loadedAt: null };

    root.innerHTML =
      (cfg.filters ? '' :
        '<div class="yoy-warning" role="note">' +
          '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.01"/></svg>' +
          '<span><strong>Inbound filters not applied yet.</strong> This chart currently shows all work in WarehouseWorkDEV, not only inbound picks. The filters will be added once they are provided.</span>' +
        '</div>') +
      '<div class="yoy-head">' +
        '<div class="chart-legend yoy-legend" aria-label="Year legend">' +
          years.map(function (y, yi) {
            return '<span class="legend-item"><span class="yoy-swatch' + (yi === 0 ? ' is-current' : '') +
              '" style="background:' + YEAR_COLORS[yi] + '" aria-hidden="true"></span>' + y + '</span>';
          }).join('') +
        '</div>' +
        '<span class="as-of" aria-live="polite"></span>' +
      '</div>' +
      '<div class="md-stats yoy-stats" hidden></div>' +
      '<div class="chart-wrap">' +
        '<div class="report-state" role="status"></div>' +
        '<div class="chart-scroll yoy-scroll" hidden><svg class="bar-chart yoy-chart" role="group" aria-labelledby="' + cfg.regionLabelId + '"></svg></div>' +
        '<div class="chart-tooltip" role="tooltip" hidden></div>' +
      '</div>' +
      '<div class="yoy-table-bar" hidden>' +
        '<button type="button" class="btn-ghost yoy-table-toggle" aria-expanded="false" aria-controls="' + p + '-table-wrap">' +
          '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10"/></svg>' +
          '<span class="yoy-toggle-text">Show data table</span>' +
          '<svg class="yoy-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>' +
        '</button>' +
        '<span class="yoy-table-hint">Exact values for every ' + G.noun.toLowerCase() + ' and year</span>' +
      '</div>' +
      '<div class="table-wrap yoy-table-wrap" id="' + p + '-table-wrap" tabindex="0" role="region" aria-label="' + esc(cfg.label) + ' data table" hidden>' +
        '<table class="pivot yoy-table"></table></div>';

    var el = {
      asOf: root.querySelector('.as-of'),
      stats: root.querySelector('.yoy-stats'),
      state: root.querySelector('.report-state'),
      wrap: root.querySelector('.chart-wrap'),
      scroll: root.querySelector('.yoy-scroll'),
      svg: root.querySelector('.yoy-chart'),
      tooltip: root.querySelector('.chart-tooltip'),
      tableBar: root.querySelector('.yoy-table-bar'),
      tableToggle: root.querySelector('.yoy-table-toggle'),
      tableToggleText: root.querySelector('.yoy-toggle-text'),
      tableWrap: root.querySelector('.table-wrap'),
      table: root.querySelector('table')
    };
    var tableOpen = false;

    function setTableOpen(open) {
      tableOpen = open;
      el.tableToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      el.tableToggleText.textContent = open ? 'Hide data table' : 'Show data table';
      el.tableWrap.hidden = !open;
    }
    el.tableToggle.addEventListener('click', function () {
      setTableOpen(!tableOpen);
      if (tableOpen) el.tableWrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    function emptyCells() {
      var c = {};
      years.forEach(function (y) { c[y] = {}; });
      return c;
    }
    function addCell(cells, year, bucket, cases, eaches, pallets) {
      if (!cells[year] || !(bucket >= 1 && bucket <= G.count)) return;
      var c = cells[year][bucket] || (cells[year][bucket] = { cases: 0, eaches: 0, pallets: 0 });
      c.cases += num(cases); c.eaches += num(eaches); c.pallets += num(pallets);
    }
    function addByDate(cells, v, cases, eaches, pallets) {
      var d = dateOf(v);
      if (d) addCell(cells, d.getFullYear(), G.bucket(d), cases, eaches, pallets);
    }

    var whereSql = 'WHERE ' + WR.sqlName(COL.closed) + ' >= ' + WR.sqlText(firstYear + '-01-01') +
      ' AND ' + WR.sqlName(COL.closed) + ' < ' + WR.sqlText((thisYear + 1) + '-01-01') + filterSql(cfg.filters) + ' ';
    var sums = 'SUM(' + WR.sqlName(COL.cases) + '), SUM(' + WR.sqlName(COL.eaches) + '), SUM(' + WR.sqlName(COL.pallets) + ')';

    function attempts() {
      var c = WR.sqlName(COL.closed);
      return [
        { name: 'SQL query by ' + G.noun.toLowerCase(), run: function () {
          var g = 'YEAR(' + c + '), ' + G.sqlExpr(c);
          return WR.sqlRows(DATASET, 'SELECT ' + g + ', ' + sums + ' FROM ' + DATASET + ' ' + whereSql + 'GROUP BY ' + g)
            .then(function (rows) {
              var cells = emptyCells();
              rows.forEach(function (r) { addCell(cells, +r[0], +r[1], r[2], r[3], r[4]); });
              return cells;
            });
        } },
        { name: 'SQL query by day', run: function () {
          var g = 'DATE(' + c + ')';
          return WR.sqlRows(DATASET, 'SELECT ' + g + ', ' + sums + ' FROM ' + DATASET + ' ' + whereSql + 'GROUP BY ' + g)
            .then(function (rows) {
              var cells = emptyCells();
              rows.forEach(function (r) { addByDate(cells, r[0], r[1], r[2], r[3]); });
              return cells;
            });
        } },
        { name: 'row-level query', run: function () {
          var fields = [COL.closed, COL.cases, COL.eaches, COL.pallets]
            .concat((cfg.filters || []).map(function (f) { return f.column; }));
          var url = '/data/v1/' + DATASET + '?fields=' + fields.map(encodeURIComponent).join(',');
          return WR.withTimeout(domo.get(url)).then(function (rows) {
            if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
            var cells = emptyCells();
            rows.forEach(function (row) {
              if (!passesFilters(row, cfg.filters)) return;
              addByDate(cells, row[COL.closed], row[COL.cases], row[COL.eaches], row[COL.pallets]);
            });
            return cells;
          });
        } }
      ];
    }

    function value(year, bucket) {
      var c = state.cells[year][bucket];
      return c ? c[UNIT_FIELD[currentUnit()]] : null;
    }
    function isPartial(year, bucket) { return year === thisYear && bucket === curBucket; }
    function axisTitle() { return 'Quantity Processed (' + currentUnit() + ')'; }

    function renderStats() {
      var lastFull = curBucket - 1;
      var unit = currentUnit().toLowerCase();
      if (lastFull < 1) {
        el.stats.innerHTML = '<div class="md-stat"><span class="md-stat-label">' + thisYear + ' year to date</span>' +
          '<span class="md-stat-sub">No complete ' + G.noun.toLowerCase() + ' yet this year to compare.</span></div>';
        el.stats.hidden = false;
        return;
      }
      function total(y) {
        var t = 0, any = false;
        for (var b = 1; b <= lastFull; b++) { var v = value(y, b); if (v != null) { t += v; any = true; } }
        return any ? t : null;
      }
      var cur = total(thisYear);
      var prev = total(thisYear - 1);
      var span = G.span(lastFull);
      var change = cur != null && prev ? (cur - prev) / prev : null;
      el.stats.innerHTML =
        '<div class="md-stat"><span class="md-stat-label">' + thisYear + ', ' + span + '</span>' +
          '<span class="md-stat-value">' + (cur == null ? '–' : whole.format(cur)) + '</span>' +
          '<span class="md-stat-sub">' + esc(unit) + ' processed (complete ' + G.plural + ')</span></div>' +
        '<div class="md-stat"><span class="md-stat-label">' + (thisYear - 1) + ', ' + span + '</span>' +
          '<span class="md-stat-value">' + (prev == null ? '–' : whole.format(prev)) + '</span>' +
          '<span class="md-stat-sub">same ' + G.plural + ' last year</span></div>' +
        '<div class="md-stat"><span class="md-stat-label">Change</span>' +
          '<span class="md-stat-value' + (change == null ? '' : change >= 0 ? ' is-up' : ' is-down') + '">' +
            (change == null ? '–' : (change >= 0 ? '▲ ' : '▼ ') + pct.format(change)) + '</span>' +
          '<span class="md-stat-sub">' + thisYear + ' vs ' + (thisYear - 1) + ', ' + span + '</span></div>';
      el.stats.hidden = false;
    }

    var M = { top: 24, right: 64, bottom: 40, left: 72 };
    var BASE_HEIGHT = 420;
    var HEIGHT = BASE_HEIGHT;
    function fitHeight() { return Math.round(Math.min(BASE_HEIGHT, Math.max(300, window.innerHeight - 380))); }
    var MIN_WIDTH = cfg.minWidth || 680;

    function renderChart() {
      var N = G.count;
      var width = Math.max(MIN_WIDTH, el.wrap.clientWidth, M.left + M.right + N * G.minBand);
      var plotW = width - M.left - M.right;
      HEIGHT = fitHeight();
      var plotH = HEIGHT - M.top - M.bottom;
      var band = plotW / N;
      function x(b) { return M.left + band * (b - 0.5); }
      var labelEvery = band >= 30 ? 1 : band >= 15 ? 2 : 4;
      var rCur = N > 12 ? 4 : 5;
      var rOther = N > 12 ? 3 : 4;

      var max = 0;
      years.forEach(function (y) { for (var b = 1; b <= N; b++) { var v = value(y, b); if (v > max) max = v; } });
      var step = max > 0 ? niceStep(max, 5) : 1;
      var top = Math.max(step, Math.ceil(max / step) * step);
      var useCompact = top >= 10000;
      function y(v) { return M.top + plotH - (v / top) * plotH; }

      var svg = '';
      for (var v = 0; v <= top + step / 2; v += step) {
        var gy = Math.round(y(v)) + 0.5;
        svg += '<line class="grid' + (v === 0 ? ' baseline' : '') + '" x1="' + M.left + '" x2="' + (M.left + plotW) + '" y1="' + gy + '" y2="' + gy + '"/>';
        svg += '<text class="tick y-tick" x="' + (M.left - 10) + '" y="' + gy + '" dy="0.32em">' + (useCompact ? compact.format(v) : whole.format(v)) + '</text>';
      }
      svg += '<text class="axis-title" transform="translate(16,' + (M.top + plotH / 2) + ') rotate(-90)">' + esc(axisTitle()) + '</text>';
      for (var m = 1; m <= N; m++) {
        if ((m - 1) % labelEvery !== 0 && m !== N) continue;
        svg += '<text class="tick x-tick" x="' + x(m) + '" y="' + (M.top + plotH + 24) + '">' + G.short(m) + '</text>';
      }
      if (N > 12) {
        svg += '<text class="axis-title" x="' + (M.left + plotW / 2) + '" y="' + (HEIGHT - 4) + '">' + G.noun + ' (ISO week number)</text>';
      }
      svg += '<line class="yoy-cross" x1="0" x2="0" y1="' + M.top + '" y2="' + (M.top + plotH) + '" visibility="hidden"/>';

      var ends = [];
      years.slice().reverse().forEach(function (yr) {
        var yi = years.indexOf(yr);
        var color = YEAR_COLORS[yi];
        var d = '';
        var dashed = '';
        var pen = false;
        var last = null;
        var dots = '';
        for (var mm = 1; mm <= N; mm++) {
          var val = value(yr, mm);
          if (val == null) { pen = false; continue; }
          var partial = isPartial(yr, mm);
          var pt = x(mm).toFixed(1) + ',' + y(val).toFixed(1);
          if (partial && pen && last) {
            dashed = 'M' + x(last.month).toFixed(1) + ',' + y(last.value).toFixed(1) + 'L' + pt;
          } else {
            d += (pen ? 'L' : 'M') + pt;
          }
          pen = true;
          last = { month: mm, value: val };
          dots += '<circle class="yoy-dot' + (partial ? ' is-partial' : '') + '" data-year="' + yr + '" data-month="' + mm + '" cx="' + x(mm).toFixed(1) +
            '" cy="' + y(val).toFixed(1) + '" r="' + (yi === 0 ? rCur : rOther) + '" ' +
            (partial ? 'fill="#fff" stroke="' + color + '"' : 'fill="' + color + '" stroke="#fff"') + '/>';
        }
        if (d || dashed) {
          if (d) svg += '<path class="yoy-line' + (yi === 0 ? ' is-current' : '') + '" d="' + d + '" stroke="' + color + '"/>';
          if (dashed) svg += '<path class="yoy-line is-partial' + (yi === 0 ? ' is-current' : '') + '" d="' + dashed + '" stroke="' + color + '"/>';
          svg += dots;
          ends.push({ year: yr, yi: yi, x: x(last.month), y: y(last.value) });
        }
      });

      ends.sort(function (a, b) { return a.y - b.y; });
      for (var k = 1; k < ends.length; k++) {
        if (ends[k].y - ends[k - 1].y < 16 && Math.abs(ends[k].x - ends[k - 1].x) < 50) ends[k].y = ends[k - 1].y + 16;
      }
      ends.forEach(function (e) {
        svg += '<text class="yoy-end' + (e.yi === 0 ? ' is-current' : '') + '" x="' + (e.x + 10) + '" y="' + e.y + '" dy="0.32em">' + e.year + '</text>';
      });

      for (var hm = 1; hm <= N; hm++) {
        var aria = G.long(hm) + ': ' + years.map(function (yr) {
          var val = value(yr, hm);
          return yr + ' ' + (val == null ? 'no data' : whole.format(val) + (isPartial(yr, hm) ? ' (' + G.toDate + ')' : ''));
        }).join(', ');
        svg += '<rect class="yoy-hit" data-month="' + hm + '" x="' + (M.left + band * (hm - 1)) + '" y="' + M.top + '" width="' + band +
          '" height="' + plotH + '" tabindex="' + (hm === 1 ? 0 : -1) + '" role="img" aria-label="' + esc(aria) + '"/>';
      }

      el.svg.setAttribute('width', width);
      el.svg.setAttribute('height', HEIGHT);
      el.svg.setAttribute('viewBox', '0 0 ' + width + ' ' + HEIGHT);
      el.svg.innerHTML = svg;
      el.svg.dataset.band = band;
      el.svg.dataset.left = M.left;
    }

    function showTooltip(hit) {
      var m = +hit.getAttribute('data-month');
      var cx = +hit.getAttribute('x') + +hit.getAttribute('width') / 2;
      var cross = el.svg.querySelector('.yoy-cross');
      cross.setAttribute('x1', cx); cross.setAttribute('x2', cx); cross.setAttribute('visibility', 'visible');
      el.svg.querySelectorAll('.yoy-dot').forEach(function (d) {
        d.classList.toggle('is-active', +d.getAttribute('data-month') === m);
      });
      var rows = years.map(function (yr, yi) {
        var val = value(yr, m);
        return '<div class="tt-row"><span class="yoy-swatch" style="background:' + YEAR_COLORS[yi] + '"></span>' +
          '<span class="tt-name">' + yr + (isPartial(yr, m) ? ' <span class="yoy-mtd">' + G.toDate + '</span>' : '') + '</span>' +
          '<span class="tt-val">' + (val == null ? '–' : whole.format(val)) + '</span></div>';
      }).join('');
      var cur = value(thisYear, m);
      var prev = value(thisYear - 1, m);
      var change = cur != null && prev ? (cur - prev) / prev : null;
      el.tooltip.innerHTML = '<div class="tt-title">' + G.long(m) + '</div>' +
        '<div class="tt-sub">' + esc(axisTitle()) + '</div>' + rows +
        (change == null ? '' : '<div class="tt-row tt-total"><span class="tt-name">' + thisYear + ' vs ' + (thisYear - 1) + '</span>' +
          '<span class="tt-val">' + pct.format(change) + '</span></div>');
      el.tooltip.hidden = false;
      var wrapBox = el.wrap.getBoundingClientRect();
      var box = hit.getBoundingClientRect();
      var tw = el.tooltip.offsetWidth;
      var left = box.right - wrapBox.left + 8;
      if (left + tw > wrapBox.width) left = box.left - wrapBox.left - tw - 8;
      el.tooltip.style.left = Math.max(0, left) + 'px';
      el.tooltip.style.top = '16px';
    }
    function hideTooltip() {
      el.tooltip.hidden = true;
      var cross = el.svg.querySelector('.yoy-cross');
      if (cross) cross.setAttribute('visibility', 'hidden');
      el.svg.querySelectorAll('.yoy-dot.is-active').forEach(function (d) { d.classList.remove('is-active'); });
    }
    el.svg.addEventListener('mouseover', function (e) { var h = e.target.closest('.yoy-hit'); if (h) showTooltip(h); });
    el.svg.addEventListener('mouseleave', hideTooltip);
    el.svg.addEventListener('focusin', function (e) { var h = e.target.closest('.yoy-hit'); if (h) showTooltip(h); });
    el.svg.addEventListener('focusout', hideTooltip);
    el.scroll.addEventListener('scroll', hideTooltip);
    el.svg.addEventListener('keydown', function (e) {
      var h = e.target.closest('.yoy-hit');
      if (!h) return;
      var m = +h.getAttribute('data-month');
      var next = e.key === 'ArrowRight' ? Math.min(G.count, m + 1) : e.key === 'ArrowLeft' ? Math.max(1, m - 1)
        : e.key === 'Home' ? 1 : e.key === 'End' ? G.count : -1;
      if (next === -1 || next === m) return;
      e.preventDefault();
      var t = el.svg.querySelector('.yoy-hit[data-month="' + next + '"]');
      h.tabIndex = -1; t.tabIndex = 0; t.focus();
    });

    function renderTable() {
      var html = '<thead><tr><th scope="col" class="corner">' + G.noun + '</th>' +
        years.map(function (yr, yi) {
          return '<th scope="col"><span class="yoy-swatch" style="background:' + YEAR_COLORS[yi] + '"></span> ' + yr + '</th>';
        }).join('') +
        '<th scope="col" class="total-col">' + thisYear + ' vs ' + (thisYear - 1) + '</th></tr></thead><tbody>';
      var totals = years.map(function () { return 0; });
      for (var m = 1; m <= G.count; m++) {
        html += '<tr><th scope="row">' + G.long(m) + '</th>';
        years.forEach(function (yr, yi) {
          var val = value(yr, m);
          if (val != null) totals[yi] += val;
          html += '<td>' + (val == null ? '' : whole.format(val) + (isPartial(yr, m) ? '<span class="yoy-mtd-mark" title="' + G.toDate + '">*</span>' : '')) + '</td>';
        });
        var cur = value(thisYear, m);
        var prev = value(thisYear - 1, m);
        var change = cur != null && prev ? (cur - prev) / prev : null;
        html += '<td class="total-col">' + (change == null ? '' : pct.format(change)) + '</td></tr>';
      }
      html += '<tr class="total-row"><th scope="row">Total</th>' +
        totals.map(function (t) { return '<td>' + whole.format(t) + '</td>'; }).join('') +
        '<td class="total-col"></td></tr>';
      el.table.innerHTML = html + '</tbody>';
      el.tableBar.hidden = false;
      el.tableWrap.hidden = !tableOpen;
    }

    function showState(kind, html) {
      el.state.hidden = false;
      el.state.className = 'report-state ' + kind;
      el.state.innerHTML = html;
      el.scroll.hidden = true;
      el.stats.hidden = true;
      el.tableBar.hidden = true;
      el.tableWrap.hidden = true;
      el.tooltip.hidden = true;
    }

    function hasData() {
      return years.some(function (yr) { return Object.keys(state.cells[yr]).length > 0; });
    }

    function render() {
      if (!state.cells) return;
      hideTooltip();
      el.asOf.textContent = '';
      if (!hasData()) {
        showState('empty', '<span>No pick results for ' + firstYear + '–' + thisYear + ' that match the applied filters.</span>');
        return;
      }
      el.state.hidden = true;
      el.scroll.hidden = false;
      renderStats();
      renderTable();
      if (!root.closest('[hidden]')) renderChart();
    }

    function load() {
      if (state.loading) return;
      state.loading = true;
      showState('loading', '<span class="spinner" aria-hidden="true"></span><span>Loading pick results&hellip;</span><span class="state-progress"></span>');
      var started = Date.now();
      var step = '';
      function paint() {
        var pg = el.state.querySelector('.state-progress');
        if (pg) pg.textContent = step + ' · ' + Math.floor((Date.now() - started) / 1000) + 's';
      }
      var ticker = setInterval(paint, 1000);
      var run = WR.hasDomo()
        ? WR.runAttempts(cfg.label, attempts(), function (n, total, name) { step = 'Step ' + n + ' of ' + total + ': ' + name; paint(); })
        : Promise.reject(new Error('This chart needs Domo data. Open the app in Domo (or run it with domo dev).'));
      run
        .then(function (cells) {
          state.cells = cells;
          state.loadedAt = new Date();
          render();
        })
        .catch(function (err) {
          console.error(cfg.label + ': failed to load.', err);
          return WR.explainColumnError(DATASET, err).then(function (detail) {
            showState('error', '<span>The chart data could not be loaded.</span><code class="state-detail">' + esc(detail) +
              '</code><button type="button" class="btn-ghost" data-retry>Try again</button>');
          });
        })
        .then(function () { clearInterval(ticker); state.loading = false; });
    }
    el.state.addEventListener('click', function (e) { if (e.target.closest('[data-retry]')) load(); });

    var unitSwitch = document.getElementById(unitName);
    if (unitSwitch) unitSwitch.addEventListener('change', function (e) { if (e.target.name === unitName) render(); });

    var resizeTimer;
    window.addEventListener('resize', function () {
      if (!state.cells || root.closest('[hidden]')) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { hideTooltip(); renderChart(); }, 120);
    });

    function exportData() {
      if (!state.cells) return null;
      var columns = [{ label: G.noun, type: 'text' }]
        .concat(years.map(function (yr) { return { label: String(yr) + ' ' + axisTitle(), type: 'number' }; }))
        .concat([{ label: thisYear + ' vs ' + (thisYear - 1), type: 'percent' }]);
      var totals = years.map(function () { return 0; });
      var rows = [];
      for (var b = 1; b <= G.count; b++) {
        var cur = value(thisYear, b);
        var prev = value(thisYear - 1, b);
        rows.push([G.long(b) + (b === curBucket ? ' (' + thisYear + ' ' + G.toDate + ')' : '')]
          .concat(years.map(function (yr, yi) { var v = value(yr, b); if (v != null) totals[yi] += v; return v; }))
          .concat([cur != null && prev ? (cur - prev) / prev : null]));
      }
      rows.push(['Total'].concat(totals, [null]));
      return { columns: columns, rows: rows };
    }

    return {
      title: cfg.label,
      kind: 'chart',
      el: root,
      exportData: exportData,
      ensureLoaded: function () {
        if (!state.cells && !state.loading) load();
        else if (state.cells && !el.scroll.hidden) renderChart();
      }
    };
  }

  var charts = [];
  var inboundRoot = document.querySelector('[data-yoy="inbound"]');
  if (inboundRoot) {
    charts.push(createYoyChart({
      root: inboundRoot,
      prefix: 'ib',
      label: 'Inbound Picks YoY',
      regionLabelId: 'epr-sec-inbound-yoy-title',
      filters: INBOUND_FILTERS
    }));
  }

  var outboundRoot = document.querySelector('[data-yoy="outbound"]');
  if (outboundRoot) {
    charts.push(createYoyChart({
      root: outboundRoot,
      prefix: 'ob',
      label: 'Outbound Picks YoY',
      regionLabelId: 'epr-sec-outbound-yoy-title',
      filters: OUTBOUND_FILTERS
    }));
  }

  var weeklyRoot = document.querySelector('[data-yoy="outbound-weekly"]');
  if (weeklyRoot) {
    charts.push(createYoyChart({
      root: weeklyRoot,
      prefix: 'obw',
      label: 'Weekly Outbound Picks',
      regionLabelId: 'epr-sec-outbound-weekly-title',
      grain: 'week',
      filters: OUTBOUND_FILTERS
    }));
  }

  charts.forEach(function (c) { WR.addExportSource('#pick-results', c); });

  var report = document.getElementById('pick-results-report');
  function maybeLoad() {
    if (report.hidden) return;
    charts.forEach(function (c) { c.ensureLoaded(); });
  }
  new MutationObserver(maybeLoad).observe(report, { attributes: true, attributeFilter: ['hidden'] });
  maybeLoad();

  var woReport = document.getElementById('warehouse-orders-report');
  if (woReport) {
    var woCharts = [];
    [
      { sel: '[data-yoy="wo-outbound"]', prefix: 'wo-ob', label: 'Outbound Picks YoY', title: 'wo-outbound-yoy-title', filters: OUTBOUND_FILTERS },
      { sel: '[data-yoy="wo-inbound"]', prefix: 'wo-ib', label: 'Inbound Picks YoY', title: 'wo-inbound-yoy-title', filters: INBOUND_FILTERS }
    ].forEach(function (d) {
      var r = woReport.querySelector(d.sel);
      if (!r) return;
      woCharts.push(createYoyChart({
        root: r, prefix: d.prefix, label: d.label, regionLabelId: d.title,
        filters: d.filters, unitName: 'wo-yoy-unit', minWidth: 460
      }));
    });
    woCharts.forEach(function (c) { WR.addExportSource('#warehouse-orders-overview', c); });
    var y = new Date().getFullYear();
    woReport.querySelectorAll('#wo-sec-row5 [data-years]').forEach(function (s) {
      s.textContent = (y - 2) + ', ' + (y - 1) + ' and ' + y;
    });
    var woLoad = function () {
      if (woReport.hidden) return;
      woCharts.forEach(function (c) { c.ensureLoaded(); });
    };
    new MutationObserver(woLoad).observe(woReport, { attributes: true, attributeFilter: ['hidden'] });
    woLoad();
  }
})();
