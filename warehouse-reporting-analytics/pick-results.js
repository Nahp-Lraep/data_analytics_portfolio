(function () {
  'use strict';

  var ROUTE = '#pick-results';
  var DATASET = 'WarehouseWorkDEV';
  var DATASET_ID = 'YOUR-DATASET-ID';
  var COL = {
    closed: 'Line Close Date Time',
    cases: 'Cases Processed',
    eaches: 'Eaches Processed',
    pallets: 'Pallets Processed',
    workType: 'Line Work Type',
    workClass: 'workclassid'
  };
  var WORK_TYPES = ['Pick'];
  var WORK_CLASSES = ['Conveyor', 'PTL Convey', 'SOCS', 'SOFullPL'];

  var UNITS = [
    { value: 'Cases', field: 'cases' },
    { value: 'Eaches', field: 'eaches' },
    { value: 'Pallets', field: 'pallets' }
  ];
  var DEFAULT_UNIT = 'Cases';

  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var DAY_COLORS = ['#0f1d3a', '#163568', '#1c4a8c', '#2563b4', '#337fd6', '#5a9fe9', '#84b9f3'];

  var esc = WR.esc;
  var whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  var compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
  var shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
  var shortDateYear = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  var monthShort = new Intl.DateTimeFormat('en-US', { month: 'short' });
  var monthLong = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
  var clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });

  var MONTHS_BACK = 4;
  var state = { records: null, loading: false, loadedAt: null, unit: DEFAULT_UNIT };

  var report = document.getElementById('pick-results-report');

  function pad(n) { return String(n).padStart(2, '0'); }
  function isoLocal(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseIso(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function toIsoDate(v) {
    if (v == null || v === '') return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
    if (m) return m[0];
    var d = new Date(v);
    return isNaN(d) ? null : isoLocal(d);
  }
  function weekStart(iso) { var d = parseIso(iso); return addDays(d, -d.getDay()); }
  function monthStart(iso) { var d = parseIso(iso); return new Date(d.getFullYear(), d.getMonth(), 1); }
  function weekLabel(start) {
    var end = addDays(start, 6);
    var year = end.getFullYear();
    var jan1 = new Date(year, 0, 1);
    var firstStart = addDays(jan1, -jan1.getDay());
    var n = Math.round((start - firstStart) / (7 * 864e5)) + 1;
    return { week: n, year: year };
  }

  function dateWindow(today) {
    var t = today || new Date();
    return {
      from: isoLocal(new Date(t.getFullYear(), t.getMonth() - (MONTHS_BACK - 1), 1)),
      to: isoLocal(t)
    };
  }

  function num(v) {
    if (v == null || v === '') return 0;
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }

  var MEASURES = {
    quantity: {
      axis: function (unit) { return 'Quantity Processed (' + unit + ')'; },
      value: function (r, unit) {
        var u = UNITS.filter(function (x) { return x.value === unit; })[0];
        return u ? r[u.field] : null;
      }
    },
    lines: {
      axis: function () { return 'Pick Lines'; },
      value: function (r) { return r.lines; }
    }
  };

  var whereSql = 'WHERE ' + WR.sqlName(COL.workType) + ' IN (' + WORK_TYPES.map(WR.sqlText).join(', ') + ') ' +
    'AND ' + WR.sqlName(COL.workClass) + ' IN (' + WORK_CLASSES.map(WR.sqlText).join(', ') + ') ';

  function sqlLoader(dateExpr) {
    return function () {
      var sql = 'SELECT ' + dateExpr + ', ' +
        'SUM(' + WR.sqlName(COL.cases) + '), SUM(' + WR.sqlName(COL.eaches) + '), SUM(' + WR.sqlName(COL.pallets) + '), ' +
        'COUNT(*) ' +
        'FROM ' + DATASET + ' ' + whereSql +
        'GROUP BY ' + dateExpr;
      return WR.sqlRows(DATASET, sql).then(function (rows) {
        return rows.map(function (r) {
          return { date: toIsoDate(r[0]), cases: num(r[1]), eaches: num(r[2]), pallets: num(r[3]), lines: num(r[4]) };
        });
      });
    };
  }

  function loadViaDataApi() {
    var fields = [COL.closed, COL.cases, COL.eaches, COL.pallets, COL.workType, COL.workClass];
    var url = '/data/v1/' + DATASET + '?fields=' + fields.map(encodeURIComponent).join(',');
    return WR.withTimeout(domo.get(url)).then(function (rows) {
      if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
      return rows
        .filter(function (row) {
          return WORK_TYPES.indexOf(row[COL.workType]) !== -1 && WORK_CLASSES.indexOf(row[COL.workClass]) !== -1;
        })
        .map(function (row) {
          return { date: toIsoDate(row[COL.closed]),
                   cases: num(row[COL.cases]), eaches: num(row[COL.eaches]), pallets: num(row[COL.pallets]), lines: 1 };
        });
    });
  }

  function loadRecords(onProgress) {
    if (!WR.hasDomo()) {
      return Promise.reject(new Error('This report needs Domo data. Open the app in Domo (or run it with domo dev).'));
    }
    return WR.runAttempts('Pick Results', [
      { name: 'SQL query by day', run: sqlLoader('DATE(' + WR.sqlName(COL.closed) + ')') },
      { name: 'SQL query by date-time', run: sqlLoader(WR.sqlName(COL.closed)) },
      { name: 'row-level query', run: loadViaDataApi }
    ], onProgress);
  }

  var GRAINS = {
    week: {
      unit: 'week',
      start: weekStart,
      next: function (d) { return addDays(d, 7); },
      end: function (s) { return addDays(s, 6); },
      decorate: function (b) {
        var l = weekLabel(b.start);
        b.year = l.year;
        b.label = 'Week ' + l.week;
        b.title = 'Week ' + l.week + ' ' + l.year;
      },
      partialNote: ' (partial week)',
      currentNote: ' (partial week)'
    },
    month: {
      unit: 'month',
      start: monthStart,
      next: function (d) { return new Date(d.getFullYear(), d.getMonth() + 1, 1); },
      end: function (s) { return new Date(s.getFullYear(), s.getMonth() + 1, 0); },
      decorate: function (b) {
        b.year = b.start.getFullYear();
        b.label = monthShort.format(b.start);
        b.title = monthLong.format(b.start);
      },
      partialNote: ' (partial month)',
      currentNote: ' (month to date)'
    }
  };

  function emptyBucket(start, grain) {
    var b = { key: isoLocal(start), start: start, end: grain.end(start), grain: grain,
              values: [0, 0, 0, 0, 0, 0, 0], has: [false, false, false, false, false, false, false], total: 0 };
    grain.decorate(b);
    return b;
  }

  function buildBuckets(records, grainName, measure, unit, today) {
    var grain = GRAINS[grainName];
    var win = dateWindow(today);
    var byKey = new Map();
    var out = [];
    var last = grain.start(win.to);
    for (var s = grain.start(win.from); s <= last; s = grain.next(s)) {
      var b = emptyBucket(s, grain);
      byKey.set(b.key, b);
      out.push(b);
    }
    records.forEach(function (r) {
      if (!r.date || r.date < win.from || r.date > win.to) return;
      var v = measure.value(r, unit);
      if (v == null) return;
      var b = byKey.get(isoLocal(grain.start(r.date)));
      if (!b) return;
      var dow = parseIso(r.date).getDay();
      b.values[dow] += v;
      b.has[dow] = true;
      b.total += v;
    });
    var from = parseIso(win.from);
    var to = parseIso(win.to);
    if (out.length) {
      if (out[0].start < from) out[0].shownFrom = from;
      if (out[out.length - 1].end > to) out[out.length - 1].shownTo = to;
    }
    return out;
  }

  function bucketRange(b) {
    var note = b.shownTo ? b.grain.currentNote : b.shownFrom ? b.grain.partialNote : '';
    return shortDate.format(b.shownFrom || b.start) + ' – ' + shortDateYear.format(b.shownTo || b.end) + note;
  }

  function niceStep(max, targetTicks) {
    var raw = max / targetTicks;
    var mag = Math.pow(10, Math.floor(Math.log10(raw)));
    var norm = raw / mag;
    var step = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
    return step * mag;
  }

  var M = { top: 28, right: 16, bottom: 48, left: 8 };
  var AXIS_W = 64;
  var HEIGHT = 400;
  function fitHeight(base, min) { return Math.round(Math.min(base, Math.max(min, window.innerHeight - 380))); }
  var MIN_BAND = 64;
  var BAR_MAX = 56;
  var BAR_MAX_WIDE = 120;
  var GAP = 2;

  function segmentPath(x, y, w, h, roundTop) {
    var r = roundTop ? Math.min(4, w / 2, h) : 0;
    return 'M' + x + ',' + (y + h) +
      'V' + (y + r) +
      (r ? 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y : '') +
      'H' + (x + w - r) +
      (r ? 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) : '') +
      'V' + (y + h) + 'Z';
  }

  var legendHtml = DAYS.map(function (d, i) {
    return '<span class="legend-item"><span class="legend-swatch" style="background:' + DAY_COLORS[i] + '"></span>' + d + '</span>';
  }).join('');

  function createChart(root, cfg) {
    var panel = root.closest('[role="tabpanel"]') || root.closest('section');
    var labelId = panel.getAttribute('aria-labelledby');
    var id = 'epr-' + root.getAttribute('data-chart');
    var measure = MEASURES[cfg.measure];
    var grain = GRAINS[cfg.grain];

    root.innerHTML =
      '<div class="chart-legend" aria-label="Day of week legend">' + legendHtml + '</div>' +
      '<div class="chart-wrap">' +
        '<div class="report-state" role="status"></div>' +
        '<div class="chart-row" hidden>' +
          '<svg class="bar-chart chart-yaxis" aria-hidden="true"></svg>' +
          '<div class="chart-scroll"><svg class="bar-chart" role="group" aria-labelledby="' + labelId + '"></svg></div>' +
        '</div>' +
        '<div class="chart-tooltip" role="tooltip" hidden></div>' +
      '</div>' +
      '<h3 class="table-title" id="' + id + '-table-title">Data table</h3>' +
      '<div class="table-wrap" tabindex="0" aria-labelledby="' + id + '-table-title" hidden><table class="pivot"></table></div>';

    var el = {
      asOf: panel.querySelector('[data-role="asof"]'),
      state: root.querySelector('.report-state'),
      wrap: root.querySelector('.chart-wrap'),
      row: root.querySelector('.chart-row'),
      yAxis: root.querySelector('.chart-yaxis'),
      scroll: root.querySelector('.chart-scroll'),
      svg: root.querySelector('.chart-scroll svg'),
      tooltip: root.querySelector('.chart-tooltip'),
      tableWrap: root.querySelector('.table-wrap'),
      table: root.querySelector('table')
    };
    var buckets = null;

    function axisTitle() { return measure.axis(state.unit); }

    function renderChart() {
      var available = Math.max(0, el.row.clientWidth - AXIS_W);
      var width = Math.max(available, M.left + M.right + buckets.length * MIN_BAND);
      var height = fitHeight(HEIGHT, 300);
      var plotW = width - M.left - M.right;
      var plotH = height - M.top - M.bottom;

      var max = Math.max.apply(null, buckets.map(function (b) { return b.total; }).concat([0]));
      var step = max > 0 ? niceStep(max, 5) : 1;
      var top = Math.max(step, Math.ceil(max / step) * step);
      var useCompact = top >= 10000;
      function y(v) { return M.top + plotH - (v / top) * plotH; }
      function tick(v) { return useCompact ? compact.format(v) : whole.format(v); }

      var band = plotW / buckets.length;
      var barW = Math.min(cfg.grain === 'month' ? BAR_MAX_WIDE : BAR_MAX, Math.max(8, band * 0.6));
      var svg = '';
      var axis = '';

      for (var v = 0; v <= top + step / 2; v += step) {
        var gy = Math.round(y(v)) + 0.5;
        svg += '<line class="grid' + (v === 0 ? ' baseline' : '') + '" x1="0" x2="' + width + '" y1="' + gy + '" y2="' + gy + '"/>';
        axis += '<text class="tick y-tick" x="' + (AXIS_W - 8) + '" y="' + gy + '" dy="0.32em">' + tick(v) + '</text>';
      }
      axis += '<text class="axis-title" transform="translate(14,' + (M.top + plotH / 2) + ') rotate(-90)">' + esc(axisTitle()) + '</text>';
      el.yAxis.setAttribute('width', AXIS_W);
      el.yAxis.setAttribute('height', height);
      el.yAxis.setAttribute('viewBox', '0 0 ' + AXIS_W + ' ' + height);
      el.yAxis.innerHTML = axis;

      buckets.forEach(function (b, i) {
        var cx = M.left + band * i + band / 2;
        var x = cx - barW / 2;
        var aria = b.title + ' (' + bucketRange(b) + '): total ' + whole.format(b.total) +
          DAYS.map(function (d, di) { return b.has[di] ? '; ' + d + ' ' + whole.format(b.values[di]) : ''; }).join('');
        svg += '<g class="col" data-i="' + i + '" tabindex="0" role="img" aria-label="' + esc(aria) + '">';
        svg += '<rect class="hit" x="' + (M.left + band * i) + '" y="' + M.top + '" width="' + band + '" height="' + plotH + '"/>';

        var base = 0;
        var lastDrawn = -1;
        for (var d = 0; d < 7; d++) if (b.values[d] > 0) lastDrawn = d;
        for (var di = 0; di < 7; di++) {
          var val = b.values[di];
          if (!(val > 0)) continue;
          var y0 = y(base + val);
          var y1 = y(base);
          var h = y1 - y0 - (base > 0 ? GAP : 0);
          if (h > 0.5) {
            svg += '<path class="seg" fill="' + DAY_COLORS[di] + '" d="' + segmentPath(x, y0, barW, h, di === lastDrawn) + '"/>';
          }
          base += val;
        }
        if (b.total > 0) {
          svg += '<text class="cap-label" x="' + cx + '" y="' + (y(b.total) - 8) + '">' + whole.format(b.total) + '</text>';
        }
        var showYear = i === 0 || buckets[i - 1].year !== b.year;
        svg += '<text class="tick x-tick" x="' + cx + '" y="' + (M.top + plotH + 20) + '">' + esc(b.label) + '</text>';
        if (showYear) svg += '<text class="tick x-year" x="' + cx + '" y="' + (M.top + plotH + 36) + '">' + b.year + '</text>';
        svg += '</g>';
      });

      el.svg.setAttribute('width', width);
      el.svg.setAttribute('height', height);
      el.svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
      el.svg.innerHTML = svg;
    }

    function showTooltip(g) {
      var b = buckets && buckets[+g.getAttribute('data-i')];
      if (!b) return;
      el.svg.querySelectorAll('.col.is-active').forEach(function (n) { n.classList.remove('is-active'); });
      g.classList.add('is-active');
      var rows = '';
      for (var d = 6; d >= 0; d--) {
        if (!b.has[d]) continue;
        rows += '<div class="tt-row"><span class="legend-swatch" style="background:' + DAY_COLORS[d] + '"></span>' +
          '<span class="tt-name">' + DAYS[d] + '</span><span class="tt-val">' + whole.format(b.values[d]) + '</span></div>';
      }
      el.tooltip.innerHTML =
        '<div class="tt-title">' + esc(b.title) + '</div>' +
        '<div class="tt-sub">' + esc(bucketRange(b)) + '</div>' +
        (rows || '<div class="tt-sub">No ' + esc(cfg.noun) + '</div>') +
        '<div class="tt-row tt-total"><span class="tt-name">Total</span><span class="tt-val">' + whole.format(b.total) + '</span></div>';
      el.tooltip.hidden = false;

      var wrapBox = el.wrap.getBoundingClientRect();
      var bar = g.querySelector('.hit').getBoundingClientRect();
      var tw = el.tooltip.offsetWidth;
      var left = bar.right - wrapBox.left + 8;
      if (left + tw > wrapBox.width) left = bar.left - wrapBox.left - tw - 8;
      el.tooltip.style.left = Math.max(0, left) + 'px';
      el.tooltip.style.top = '24px';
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

    function renderTable() {
      var html = '<thead><tr><th scope="col" class="corner">Day of Week</th>';
      buckets.forEach(function (b) {
        html += '<th scope="col"><span class="th-date">' + esc(b.title) + '</span>' +
          '<span class="th-sub">' + esc(bucketRange(b)) + '</span></th>';
      });
      html += '<th scope="col" class="total-col">Total</th></tr></thead><tbody>';

      html += '<tr class="total-row"><th scope="row">Total</th>';
      var grand = 0;
      buckets.forEach(function (b) { grand += b.total; html += '<td>' + whole.format(b.total) + '</td>'; });
      html += '<td class="total-col">' + whole.format(grand) + '</td></tr>';

      DAYS.forEach(function (d, di) {
        var rowTotal = 0;
        html += '<tr><th scope="row"><span class="legend-swatch" style="background:' + DAY_COLORS[di] + '"></span>' + d + '</th>';
        buckets.forEach(function (b) {
          rowTotal += b.values[di];
          html += '<td>' + (b.has[di] ? whole.format(b.values[di]) : '') + '</td>';
        });
        html += '<td class="total-col">' + whole.format(rowTotal) + '</td></tr>';
      });
      el.table.innerHTML = html + '</tbody>';
      el.tableWrap.hidden = false;
    }

    function showState(kind, message, detail) {
      buckets = null;
      el.row.hidden = true;
      el.tooltip.hidden = true;
      el.tableWrap.hidden = true;
      el.state.hidden = false;
      el.state.className = 'report-state ' + kind;
      if (kind === 'loading') {
        el.asOf.textContent = '';
        el.state.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Loading ' + esc(cfg.noun) + '&hellip;</span>' +
          '<span class="state-progress"></span>';
      } else if (kind === 'error') {
        el.asOf.textContent = '';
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
    el.state.addEventListener('click', function (e) {
      if (e.target.closest('[data-retry]')) load(true);
    });

    function render(keepScroll) {
      if (!state.records) return;
      var scrollLeft = el.scroll.scrollLeft;
      hideTooltip();
      buckets = buildBuckets(state.records, cfg.grain, measure, state.unit);
      if (!buckets.some(function (b) { return b.has.some(Boolean); })) {
        showState('empty', 'No ' + cfg.noun + ' in the last ' + MONTHS_BACK + ' months that match the applied filters.');
        el.asOf.textContent = '';
        return;
      }
      el.asOf.textContent = buckets.length + ' ' + grain.unit + (buckets.length === 1 ? '' : 's');
      el.state.hidden = true;
      el.row.hidden = false;
      renderTable();
      if (panel.hidden) { stale = true; return; }
      stale = false;
      renderChart();
      el.scroll.scrollLeft = keepScroll ? scrollLeft : el.scroll.scrollWidth;
    }

    var stale = false;
    function redraw() {
      if (!buckets || el.row.hidden) return;
      if (panel.hidden) { stale = true; return; }
      hideTooltip();
      renderChart();
    }

    function shown() {
      if (!stale || !buckets) return;
      stale = false;
      renderChart();
      el.scroll.scrollLeft = el.scroll.scrollWidth;
    }

    function exportData() {
      if (!buckets) return null;
      var columns = [
        { label: grain.unit === 'week' ? 'Week' : 'Month', type: 'text' },
        { label: 'From', type: 'date' },
        { label: 'To', type: 'date' }
      ].concat(DAYS.map(function (d) { return { label: d, type: 'number' }; }))
        .concat([{ label: 'Total ' + axisTitle(), type: 'number' }]);
      var rows = buckets.map(function (b) {
        var note = b.shownTo ? b.grain.currentNote : b.shownFrom ? b.grain.partialNote : '';
        return [b.title + note, b.shownFrom || b.start, b.shownTo || b.end]
          .concat(b.values.map(function (v, di) { return b.has[di] ? v : null; }))
          .concat([b.total]);
      });
      return { columns: columns, rows: rows };
    }
    var tabLabel = document.getElementById(labelId);
    var nameEl = tabLabel && tabLabel.querySelector('.ct-name');

    return {
      title: nameEl ? nameEl.textContent : cfg.noun,
      kind: 'chart',
      el: root,
      exportData: exportData,
      usesUnit: cfg.measure === 'quantity',
      render: render,
      redraw: redraw,
      shown: shown,
      showState: showState,
      setProgress: setProgress,
      hideTooltip: hideTooltip
    };
  }

  var dayLetter = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  var dayShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var longDate = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  var MD = {
    height: 440,
    margin: { top: 30, right: 16, bottom: 54, left: 8 },
    monthRow: 22,
    minBand: 34,
    barMax: 56,
    barMin: 16,
    labelAllBand: 32
  };
  var barLabel = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 0 });

  var monthShortYear = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' });

  function monthKeyOf(iso) { return iso.slice(0, 7); }
  function monthDate(key) { var p = key.split('-'); return new Date(+p[0], +p[1] - 1, 1); }

  function createMonthDayChart(root) {
    var section = root.closest('section');
    var labelId = section.getAttribute('aria-labelledby');
    var chevronDown = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    var calendar = '<svg class="md-cal" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';

    root.innerHTML =
      '<div class="md-toolbar">' +
        '<div class="quick-filter md-filter">' +
          '<span class="qf-label" id="epr-md-f-label">Month</span>' +
          '<button type="button" class="qf-button" aria-haspopup="true" aria-expanded="false" ' +
            'aria-controls="epr-md-f-menu" aria-labelledby="epr-md-f-label epr-md-f-value">' +
            '<span class="md-qf-left">' + calendar + '<span class="qf-value" id="epr-md-f-value">&hellip;</span></span>' + chevronDown +
          '</button>' +
          '<div class="qf-menu md-menu" id="epr-md-f-menu" hidden>' +
            '<div class="qf-search"><input type="search" placeholder="Search months, e.g. 2025 or Dec&hellip;" aria-label="Search months" /></div>' +
            '<div class="qf-actions">' +
              '<button type="button" data-act="all">Select all</button>' +
              '<button type="button" data-act="none">None</button>' +
              '<button type="button" data-act="reset" title="Back to the default: the current month">Reset</button>' +
            '</div>' +
            '<ul class="qf-options md-options" role="group" aria-labelledby="epr-md-f-label"></ul>' +
            '<p class="qf-none" hidden>No matches</p>' +
            '<p class="md-sel-count" aria-live="polite"></p>' +
            '<div class="qf-footer">' +
              '<button type="button" class="btn-text qf-cancel" data-act="cancel">Cancel</button>' +
              '<button type="button" class="btn-apply" data-act="apply">Apply</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<span class="as-of" data-role="asof" aria-live="polite"></span>' +
      '</div>' +
      '<div class="md-stats" hidden></div>' +
      '<div class="chart-legend" aria-label="Day of week legend">' + legendHtml +
        '<span class="legend-item"><span class="legend-line" aria-hidden="true"></span>Daily average</span></div>' +
      '<div class="chart-legend md-month-legend" aria-label="Month legend" hidden></div>' +
      '<div class="chart-wrap">' +
        '<div class="report-state" role="status"></div>' +
        '<div class="chart-row" hidden>' +
          '<svg class="bar-chart chart-yaxis" aria-hidden="true"></svg>' +
          '<div class="chart-scroll"><svg class="bar-chart md-chart" role="group" aria-labelledby="' + labelId + '"></svg></div>' +
        '</div>' +
        '<div class="chart-tooltip" role="tooltip" hidden></div>' +
      '</div>' +
      '<h3 class="table-title" id="epr-md-table-title">Data table</h3>' +
      '<p class="md-table-key" hidden></p>' +
      '<div class="table-wrap" tabindex="0" aria-labelledby="epr-md-table-title" hidden><table class="pivot md-table"></table></div>';

    var el = {
      asOf: root.querySelector('[data-role="asof"]'),
      filter: root.querySelector('.md-filter'),
      fButton: root.querySelector('.md-filter .qf-button'),
      fValue: root.querySelector('.md-filter .qf-value'),
      fMenu: root.querySelector('.md-menu'),
      fSearch: root.querySelector('.md-menu .qf-search input'),
      fOptions: root.querySelector('.md-options'),
      fNone: root.querySelector('.md-menu .qf-none'),
      fCount: root.querySelector('.md-sel-count'),
      fApply: root.querySelector('.md-menu [data-act="apply"]'),
      stats: root.querySelector('.md-stats'),
      monthLegend: root.querySelector('.md-month-legend'),
      state: root.querySelector('.report-state'),
      wrap: root.querySelector('.chart-wrap'),
      row: root.querySelector('.chart-row'),
      yAxis: root.querySelector('.chart-yaxis'),
      scroll: root.querySelector('.chart-scroll'),
      svg: root.querySelector('.md-chart'),
      tooltip: root.querySelector('.chart-tooltip'),
      tableWrap: root.querySelector('.table-wrap'),
      tableKey: root.querySelector('.md-table-key'),
      table: root.querySelector('table')
    };
    var headFilters = document.getElementById('epr-md-filters');
    if (headFilters) headFilters.appendChild(el.filter);
    var months = [];
    var selected = [];
    var draft = null;
    var days = null;
    var summary = null;

    function axisTitle() { return MEASURES.quantity.axis(state.unit); }
    function multi() { return selected.length > 1; }
    function defaultMonth() {
      var current = monthKeyOf(isoLocal(new Date()));
      return months.indexOf(current) !== -1 ? current : months[months.length - 1];
    }
    function selectionText(keys) {
      if (keys.length === 1) return monthLong.format(monthDate(keys[0]));
      if (keys.length === 2) return keys.map(function (k) { return monthShortYear.format(monthDate(k)); }).join(', ');
      var a = monthDate(keys[0]);
      var b = monthDate(keys[keys.length - 1]);
      var span = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + 1;
      if (span === keys.length) return monthShortYear.format(a) + ' – ' + monthShortYear.format(b);
      return keys.length + ' months';
    }

    function buildDays() {
      var todayIso = isoLocal(new Date());
      var wanted = {};
      selected.forEach(function (k) { wanted[k] = true; });
      var byIso = new Map();
      state.records.forEach(function (r) {
        if (!r.date || !wanted[monthKeyOf(r.date)]) return;
        var v = MEASURES.quantity.value(r, state.unit);
        if (v == null) return;
        byIso.set(r.date, (byIso.get(r.date) || 0) + v);
      });
      var out = [];
      selected.forEach(function (key, monthIndex) {
        var start = monthDate(key);
        var n = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
        for (var i = 0; i < n; i++) {
          var d = addDays(start, i);
          var iso = isoLocal(d);
          out.push({ iso: iso, date: d, dow: d.getDay(), value: byIso.get(iso) || 0, has: byIso.has(iso),
                     future: iso > todayIso, monthKey: key, monthStart: i === 0,
                     alt: monthIndex % 2 === 1 });
        }
      });
      return out;
    }

    function summarize() {
      var total = 0, count = 0, best = null;
      days.forEach(function (d) {
        if (!(d.value > 0)) return;
        total += d.value;
        count++;
        if (!best || d.value > best.value) best = d;
      });
      return { total: total, count: count, avg: count ? total / count : 0, best: best };
    }

    function fillMonths() {
      var seen = {};
      state.records.forEach(function (r) { if (r.date) seen[monthKeyOf(r.date)] = true; });
      months = Object.keys(seen).sort();
      selected = selected.filter(function (k) { return seen[k]; });
      if (!selected.length && months.length) selected = [defaultMonth()];
    }

    function syncFilterLabel() {
      el.fValue.textContent = selected.length ? selectionText(selected) : 'No data';
      el.filter.classList.toggle('is-changed', !(selected.length === 1 && selected[0] === defaultMonth()));
      el.fButton.disabled = !months.length;
    }

    function renderOptions() {
      var html = '';
      var year = null;
      months.slice().reverse().forEach(function (k) {
        var y = k.slice(0, 4);
        if (y !== year) {
          if (year !== null) html += '</ul></li>';
          year = y;
          html += '<li class="md-year"><span class="md-year-label" aria-hidden="true">' + y + '</span><ul role="none">';
        }
        html += '<li><label class="qf-option"><input type="checkbox" value="' + k + '"' + (draft.has(k) ? ' checked' : '') +
          ' /><span>' + esc(monthLong.format(monthDate(k))) + '</span></label></li>';
      });
      if (year !== null) html += '</ul></li>';
      el.fOptions.innerHTML = html;
      applySearch();
      syncDraftCount();
    }

    function applySearch() {
      var q = el.fSearch.value.trim().toLowerCase();
      var shown = 0;
      el.fOptions.querySelectorAll('.md-year').forEach(function (group) {
        var inGroup = 0;
        group.querySelectorAll('li').forEach(function (li) {
          var match = !q || li.textContent.toLowerCase().indexOf(q) !== -1;
          li.hidden = !match;
          if (match) inGroup++;
        });
        group.hidden = inGroup === 0;
        shown += inGroup;
      });
      el.fNone.hidden = shown > 0;
    }

    function syncDraftCount() {
      var n = draft.size;
      el.fCount.textContent = n ? n + ' month' + (n === 1 ? '' : 's') + ' selected' : 'Select at least one month';
      el.fCount.classList.toggle('is-warning', n === 0);
      el.fApply.disabled = n === 0;
    }

    function openMenu() {
      draft = new Set(selected);
      el.fSearch.value = '';
      renderOptions();
      el.fMenu.hidden = false;
      el.fButton.setAttribute('aria-expanded', 'true');
      el.fSearch.focus();
      var first = el.fOptions.querySelector('input:checked');
      if (first) first.closest('li').scrollIntoView({ block: 'nearest' });
    }
    function closeMenu(focusButton) {
      if (el.fMenu.hidden) return;
      draft = null;
      el.fMenu.hidden = true;
      el.fButton.setAttribute('aria-expanded', 'false');
      if (focusButton) el.fButton.focus();
    }
    function applyMenu() {
      if (!draft || !draft.size) return;
      selected = months.filter(function (k) { return draft.has(k); });
      closeMenu(true);
      render();
    }

    el.filter.addEventListener('click', function (e) {
      if (e.target.closest('.qf-button')) {
        if (el.fMenu.hidden) openMenu(); else closeMenu(false);
        return;
      }
      var b = e.target.closest('[data-act]');
      if (!b || !draft) return;
      var act = b.getAttribute('data-act');
      if (act === 'apply') { applyMenu(); return; }
      if (act === 'cancel') { closeMenu(true); return; }
      var visible = Array.prototype.map.call(
        el.fOptions.querySelectorAll('li:not([hidden]) > label input'), function (i) { return i.value; });
      if (act === 'all') visible.forEach(function (k) { draft.add(k); });
      else if (act === 'none') visible.forEach(function (k) { draft.delete(k); });
      else { draft = new Set([defaultMonth()]); el.fSearch.value = ''; applySearch(); }
      el.fOptions.querySelectorAll('input').forEach(function (i) { i.checked = draft.has(i.value); });
      syncDraftCount();
    });
    el.filter.addEventListener('change', function (e) {
      if (e.target.type !== 'checkbox' || !draft) return;
      if (e.target.checked) draft.add(e.target.value); else draft.delete(e.target.value);
      syncDraftCount();
    });
    el.fSearch.addEventListener('input', applySearch);
    el.filter.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !el.fMenu.hidden) { e.preventDefault(); closeMenu(true); return; }
      if (e.key === 'Enter' && e.target === el.fSearch) { e.preventDefault(); applyMenu(); }
    });
    document.addEventListener('click', function (e) {
      if (!el.filter.contains(e.target)) closeMenu(false);
    });

    function renderStats() {
      var s = summary;
      var unit = state.unit.toLowerCase();
      var where = multi()
        ? monthShortYear.format(monthDate(selected[0])) + ' – ' + monthShortYear.format(monthDate(selected[selected.length - 1])) +
          ' (' + selected.length + ' months)'
        : monthLong.format(monthDate(selected[0]));
      var bestDate = s.best ? (multi() ? shortDateYear : shortDate).format(s.best.date) : '';
      el.stats.innerHTML =
        '<div class="md-stat"><span class="md-stat-label">' + (multi() ? 'Total' : 'Month total') + '</span>' +
          '<span class="md-stat-value">' + whole.format(s.total) + '</span>' +
          '<span class="md-stat-sub">' + esc(unit) + ' processed, ' + esc(where) + '</span></div>' +
        '<div class="md-stat"><span class="md-stat-label">Daily average</span>' +
          '<span class="md-stat-value">' + whole.format(Math.round(s.avg)) + '</span>' +
          '<span class="md-stat-sub">across ' + s.count + ' day' + (s.count === 1 ? '' : 's') + ' with picks</span></div>' +
        '<div class="md-stat"><span class="md-stat-label">Busiest day</span>' +
          '<span class="md-stat-value">' + (s.best ? whole.format(s.best.value) : '–') + '</span>' +
          '<span class="md-stat-sub">' + (s.best ? esc(DAYS[s.best.dow] + ', ' + bestDate) : 'no picks') + '</span></div>';
      el.stats.hidden = false;
    }

    function renderMonthLegend() {
      el.monthLegend.hidden = !multi();
      if (!multi()) { el.monthLegend.innerHTML = ''; return; }
      el.monthLegend.innerHTML = '<span class="md-legend-label">Months</span>' + selected.map(function (k, i) {
        var alt = i % 2 === 1;
        return '<span class="legend-item"><span class="md-month-swatch' + (alt ? ' is-striped' : '') + '" aria-hidden="true"></span>' +
          esc(monthShortYear.format(monthDate(k))) + '<span class="md-legend-note">' + (alt ? 'striped' : 'solid') + '</span></span>';
      }).join('');
    }

    function renderChart() {
      var m = MD.margin;
      var n = days.length;
      var available = Math.max(0, el.row.clientWidth - AXIS_W);
      var width = Math.max(available, m.left + m.right + n * MD.minBand);
      var showMonths = multi();
      var baseH = fitHeight(MD.height, 320);
      var height = baseH + (showMonths ? MD.monthRow : 0);
      var plotW = width - m.left - m.right;
      var plotH = baseH - m.top - m.bottom;

      var max = Math.max.apply(null, days.map(function (d) { return d.value; }).concat([0]));
      var step = max > 0 ? niceStep(max, 5) : 1;
      var top = Math.max(step, Math.ceil(max / step) * step);
      var useCompact = top >= 10000;
      function y(v) { return m.top + plotH - (v / top) * plotH; }
      function tick(v) { return useCompact ? compact.format(v) : whole.format(v); }

      var band = plotW / n;
      var barW = Math.min(MD.barMax, Math.max(MD.barMin, band * 0.74));
      var labelAll = band >= MD.labelAllBand;
      var svg = '<defs>' +
        '<pattern id="epr-md-stripe" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)">' +
          '<rect width="3" height="7" fill="#fff" fill-opacity="0.55"/></pattern>' +
        '<pattern id="epr-md-stripe-dark" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(45)">' +
          '<rect width="3" height="7" fill="#0f1d3a" fill-opacity="0.35"/></pattern>' +
        '</defs>';
      var axis = '';

      if (showMonths) {
        var bandStart = null;
        days.forEach(function (d, i) {
          if (d.alt && bandStart === null) bandStart = i;
          var last = i === days.length - 1 || !days[i + 1].alt || days[i + 1].monthStart;
          if (d.alt && last) {
            svg += '<rect class="md-band" x="' + (m.left + band * bandStart) + '" y="' + m.top + '" width="' +
              (band * (i - bandStart + 1)) + '" height="' + (plotH + 62) + '"/>';
            bandStart = null;
          }
        });
      }

      for (var v = 0; v <= top + step / 2; v += step) {
        var gy = Math.round(y(v)) + 0.5;
        svg += '<line class="grid' + (v === 0 ? ' baseline' : '') + '" x1="0" x2="' + width + '" y1="' + gy + '" y2="' + gy + '"/>';
        axis += '<text class="tick y-tick" x="' + (AXIS_W - 8) + '" y="' + gy + '" dy="0.32em">' + tick(v) + '</text>';
      }
      axis += '<text class="axis-title" transform="translate(14,' + (m.top + plotH / 2) + ') rotate(-90)">' + esc(axisTitle()) + '</text>';
      el.yAxis.setAttribute('width', AXIS_W);
      el.yAxis.setAttribute('height', height);
      el.yAxis.setAttribute('viewBox', '0 0 ' + AXIS_W + ' ' + height);
      el.yAxis.innerHTML = axis;

      if (summary.avg > 0) {
        var ay = Math.round(y(summary.avg)) + 0.5;
        svg += '<line class="avg-line" x1="0" x2="' + width + '" y1="' + ay + '" y2="' + ay + '"/>';
      }

      var focusIndex = days.findIndex(function (d) { return d.value > 0; });
      if (focusIndex === -1) focusIndex = 0;

      if (showMonths) {
        days.forEach(function (d, i) {
          if (!d.monthStart) return;
          var sx = Math.round(m.left + band * i) + 0.5;
          if (i > 0) svg += '<line class="md-sep" x1="' + sx + '" x2="' + sx + '" y1="' + m.top + '" y2="' + (m.top + plotH + 60) + '"/>';
          svg += '<text class="md-month" x="' + (sx + 6) + '" y="' + (m.top + plotH + 58) + '">' +
            esc(monthShortYear.format(d.date)) + '</text>';
        });
      }

      days.forEach(function (d, i) {
        var cx = m.left + band * i + band / 2;
        var x = cx - barW / 2;
        var aria = longDate.format(d.date) + ': ' + (d.value > 0 ? whole.format(d.value) + ' ' + state.unit.toLowerCase() : d.future ? 'upcoming' : 'no pick results');
        svg += '<g class="col' + (d.future ? ' is-future' : '') + '" data-i="' + i + '" tabindex="' + (i === focusIndex ? 0 : -1) + '" role="img" aria-label="' + esc(aria) + '">';
        svg += '<rect class="hit" x="' + (m.left + band * i) + '" y="' + m.top + '" width="' + band + '" height="' + plotH + '"/>';
        if (d.value > 0) {
          var y0 = y(d.value);
          var h = Math.max(2, y(0) - y0);
          var barPath = segmentPath(x, y(0) - h, barW, h, true);
          svg += '<path class="seg" fill="' + DAY_COLORS[d.dow] + '" d="' + barPath + '"/>';
          if (showMonths && d.alt) {
            svg += '<path class="seg-stripe" fill="url(#' + (d.dow >= 5 ? 'epr-md-stripe-dark' : 'epr-md-stripe') + ')" d="' + barPath + '"/>';
          }
          if (labelAll || d === summary.best) {
            svg += '<text class="cap-label' + (labelAll ? ' md-cap' : '') + '" x="' + cx + '" y="' + (y0 - 7) + '">' +
              (useCompact ? barLabel.format(d.value) : whole.format(d.value)) + '</text>';
          }
        }
        svg += '<text class="tick x-tick md-date" x="' + cx + '" y="' + (m.top + plotH + 19) + '">' + d.date.getDate() + '</text>';
        svg += '<text class="tick md-day" x="' + cx + '" y="' + (m.top + plotH + 36) + '">' + dayLetter[d.dow] + '</text>';
        svg += '</g>';
      });

      el.svg.setAttribute('width', width);
      el.svg.setAttribute('height', height);
      el.svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
      el.svg.innerHTML = svg;
    }

    function showTooltip(g) {
      var d = days && days[+g.getAttribute('data-i')];
      if (!d) return;
      el.svg.querySelectorAll('.col.is-active').forEach(function (c) { c.classList.remove('is-active'); });
      g.classList.add('is-active');
      var body;
      if (d.value > 0) {
        var diff = summary.avg > 0 ? (d.value - summary.avg) / summary.avg : 0;
        body =
          '<div class="tt-row"><span class="legend-swatch" style="background:' + DAY_COLORS[d.dow] + '"></span>' +
            '<span class="tt-name">' + esc(axisTitle()) + '</span><span class="tt-val">' + whole.format(d.value) + '</span></div>' +
          '<div class="tt-row tt-total"><span class="tt-name">vs daily average</span><span class="tt-val">' +
            (diff >= 0 ? '+' : '−') + Math.abs(Math.round(diff * 100)) + '%</span></div>';
      } else {
        body = '<div class="tt-sub">' + (d.future ? 'Upcoming day' : 'No pick results') + '</div>';
      }
      el.tooltip.innerHTML = '<div class="tt-title">' + esc(longDate.format(d.date)) + '</div>' + body;
      el.tooltip.hidden = false;

      var wrapBox = el.wrap.getBoundingClientRect();
      var bar = g.querySelector('.hit').getBoundingClientRect();
      var tw = el.tooltip.offsetWidth;
      var left = bar.right - wrapBox.left + 8;
      if (left + tw > wrapBox.width) left = bar.left - wrapBox.left - tw - 8;
      el.tooltip.style.left = Math.max(0, left) + 'px';
      el.tooltip.style.top = '24px';
    }
    function hideTooltip() {
      el.tooltip.hidden = true;
      el.svg.querySelectorAll('.col.is-active').forEach(function (c) { c.classList.remove('is-active'); });
    }
    el.svg.addEventListener('mouseover', function (e) { var g = e.target.closest('.col'); if (g) showTooltip(g); });
    el.svg.addEventListener('mouseleave', hideTooltip);
    el.svg.addEventListener('focusin', function (e) { var g = e.target.closest('.col'); if (g) showTooltip(g); });
    el.svg.addEventListener('focusout', hideTooltip);
    el.scroll.addEventListener('scroll', hideTooltip);
    el.svg.addEventListener('keydown', function (e) {
      var g = e.target.closest('.col');
      if (!g || !days) return;
      var i = +g.getAttribute('data-i');
      var next = e.key === 'ArrowRight' ? Math.min(days.length - 1, i + 1)
        : e.key === 'ArrowLeft' ? Math.max(0, i - 1)
        : e.key === 'Home' ? 0
        : e.key === 'End' ? days.length - 1
        : -1;
      if (next === -1 || next === i) return;
      e.preventDefault();
      var target = el.svg.querySelector('.col[data-i="' + next + '"]');
      g.tabIndex = -1;
      target.tabIndex = 0;
      target.focus();
    });

    function renderTable() {
      var html = '<thead><tr><th scope="col" class="corner">Week</th>';
      dayShort.forEach(function (d) { html += '<th scope="col">' + d + '</th>'; });
      html += '<th scope="col" class="total-col">Week total</th></tr></thead><tbody>';

      var dowTotals = [0, 0, 0, 0, 0, 0, 0];
      var weeks = [];
      days.forEach(function (d) {
        if (!weeks.length || d.dow === 0 || d.monthStart) {
          var w = [null, null, null, null, null, null, null];
          w.monthStart = d.monthStart ? d.monthKey : null;
          weeks.push(w);
        }
        weeks[weeks.length - 1][d.dow] = d;
      });
      weeks.forEach(function (w) {
        if (multi() && w.monthStart) {
          html += '<tr class="md-month-row"><th scope="colgroup" colspan="9">' + esc(monthLong.format(monthDate(w.monthStart))) + '</th></tr>';
        }
        var first = w.filter(Boolean)[0];
        var last = w.filter(Boolean).pop();
        var weekTotal = 0;
        html += '<tr><th scope="row">' + esc(shortDate.format(first.date) + ' – ' + shortDate.format(last.date)) + '</th>';
        w.forEach(function (d, di) {
          if (!d) { html += '<td class="md-out"></td>'; return; }
          weekTotal += d.value;
          dowTotals[di] += d.value;
          var val = d.value > 0 ? whole.format(d.value) : d.future ? '' : '–';
          html += '<td class="md-cell' + (d.future ? ' is-future' : '') + '">' +
            '<span class="md-cell-date">' + esc(shortDate.format(d.date)) + '</span>' +
            '<span class="md-cell-val' + (d.value > 0 ? '' : ' is-empty') + '">' + val + '</span></td>';
        });
        var allFuture = w.every(function (d) { return !d || d.future; });
        html += '<td class="total-col">' + (allFuture ? '' : whole.format(weekTotal)) + '</td></tr>';
      });
      html += '<tr class="total-row"><th scope="row">Total</th>';
      dowTotals.forEach(function (t) { html += '<td>' + whole.format(t) + '</td>'; });
      html += '<td class="total-col">' + whole.format(summary.total) + '</td></tr>';
      el.table.innerHTML = html + '</tbody>';
      el.tableWrap.hidden = false;
      el.tableKey.innerHTML = 'How to read a cell: ' +
        '<span class="md-cell-date">Dec 6</span> calendar date &nbsp;·&nbsp; ' +
        '<span class="md-key-val">16,101</span> ' + esc(axisTitle()) + ' &nbsp;·&nbsp; – no pick results';
      el.tableKey.hidden = false;
    }

    function showState(kind, message, detail) {
      days = null;
      el.tableKey.hidden = true;
      el.row.hidden = true;
      el.tooltip.hidden = true;
      el.tableWrap.hidden = true;
      el.stats.hidden = true;
      el.monthLegend.hidden = true;
      el.state.hidden = false;
      el.state.className = 'report-state ' + kind;
      if (kind === 'loading') {
        el.asOf.textContent = '';
        el.state.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Loading pick results&hellip;</span>' +
          '<span class="state-progress"></span>';
      } else if (kind === 'error') {
        el.asOf.textContent = '';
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
    el.state.addEventListener('click', function (e) {
      if (e.target.closest('[data-retry]')) load(true);
    });

    function render() {
      if (!state.records) return;
      hideTooltip();
      closeMenu(false);
      fillMonths();
      syncFilterLabel();
      el.asOf.textContent = '';
      if (!selected.length) {
        showState('empty', 'No pick results match the applied filters.');
        return;
      }
      days = buildDays();
      summary = summarize();
      if (!(summary.total > 0)) {
        var keep = days;
        showState('empty', 'No ' + state.unit.toLowerCase() + ' processed in ' + selectionText(selected) + '.');
        days = keep;
        return;
      }
      el.state.hidden = true;
      el.row.hidden = false;
      renderStats();
      renderMonthLegend();
      renderTable();
      renderChart();
      el.scroll.scrollLeft = 0;
    }

    function redraw() {
      if (!days || el.row.hidden) return;
      hideTooltip();
      renderChart();
    }

    function exportData() {
      if (!days) return null;
      return {
        columns: [{ label: 'Date', type: 'date' }, { label: 'Day of Week', type: 'text' }, { label: axisTitle(), type: 'number' }],
        rows: days.map(function (d) { return [d.date, DAYS[d.dow], d.has ? d.value : d.future ? null : 0]; })
      };
    }

    function isChanged() {
      return months.length > 0 && !(selected.length === 1 && selected[0] === defaultMonth());
    }
    function reset() {
      if (!months.length) return;
      selected = [defaultMonth()];
      render();
    }

    return {
      title: 'Monthly Employee Pick Results by Day',
      kind: 'chart',
      el: root,
      exportData: exportData,
      isChanged: isChanged,
      reset: reset,
      usesUnit: true,
      render: render,
      redraw: redraw,
      shown: function () {},
      showState: showState,
      setProgress: setProgress,
      hideTooltip: hideTooltip
    };
  }

  var CHART_CONFIG = {
    'results-week': { grain: 'week', measure: 'quantity', noun: 'pick results' },
    'lines-week': { grain: 'week', measure: 'lines', noun: 'pick lines' },
    'results-month': { grain: 'month', measure: 'quantity', noun: 'pick results' }
  };
  var charts = Array.prototype.slice.call(report.querySelectorAll('[data-chart]'))
    .filter(function (root) { return CHART_CONFIG[root.getAttribute('data-chart')]; })
    .map(function (root) {
      var c = createChart(root, CHART_CONFIG[root.getAttribute('data-chart')]);
      c.root = root;
      return c;
    });
  (function () {
    var root = report.querySelector('[data-chart="month-day"]');
    if (!root) return;
    var c = createMonthDayChart(root);
    c.root = root;
    charts.push(c);
    WR.addResettable(ROUTE, c);
  })();
  charts.forEach(function (c) { WR.addExportSource(ROUTE, c); });

  WR.addResettable(ROUTE, {
    isChanged: function () { return state.unit !== DEFAULT_UNIT; },
    reset: function () {
      var input = document.querySelector('input[name="epr-unit"][value="' + DEFAULT_UNIT + '"]');
      if (!input) return;
      input.checked = true;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });

  function eachChart(fn) { charts.forEach(fn); }
  function hideTooltips() { eachChart(function (c) { c.hideTooltip(); }); }

  var chartTabList = document.getElementById('epr-results-tabs');
  var chartTabs = Array.prototype.slice.call(chartTabList.querySelectorAll('[role="tab"]'));

  function selectChartTab(tab, focus) {
    chartTabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
    hideTooltips();
    var panel = document.getElementById(tab.getAttribute('aria-controls'));
    eachChart(function (c) { if (panel.contains(c.root)) c.shown(); });
  }

  chartTabList.addEventListener('click', function (e) {
    var t = e.target.closest('[role="tab"]');
    if (t) selectChartTab(t, false);
  });
  chartTabList.addEventListener('keydown', function (e) {
    var i = chartTabs.indexOf(document.activeElement);
    if (i === -1) return;
    var next = e.key === 'ArrowRight' ? (i + 1) % chartTabs.length
      : e.key === 'ArrowLeft' ? (i - 1 + chartTabs.length) % chartTabs.length
      : e.key === 'Home' ? 0
      : e.key === 'End' ? chartTabs.length - 1
      : -1;
    if (next === -1) return;
    e.preventDefault();
    selectChartTab(chartTabs[next], true);
  });

  function load(force) {
    if (state.loading) return;
    if (state.records && !force) { eachChart(function (c) { c.render(false); }); return; }
    state.loading = true;
    eachChart(function (c) { c.showState('loading'); });
    var started = Date.now();
    var step = '';
    function paint() {
      var text = step + ' · ' + Math.floor((Date.now() - started) / 1000) + 's';
      eachChart(function (c) { c.setProgress(text); });
    }
    var ticker = setInterval(paint, 1000);
    loadRecords(function (n, total, name) { step = 'Step ' + n + ' of ' + total + ': ' + name; paint(); })
      .then(function (records) {
        state.records = records;
        state.loadedAt = new Date();
        eachChart(function (c) { c.render(false); });
      })
      .catch(function (err) {
        console.error('Pick Results: failed to load data.', err);
        return WR.explainColumnError(DATASET, err).then(function (detail) {
          eachChart(function (c) { c.showState('error', 'The report data could not be loaded.', detail); });
        });
      })
      .then(function () {
        clearInterval(ticker);
        state.loading = false;
      });
  }

  var resizeTimer;
  window.addEventListener('resize', function () {
    if (report.hidden) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { eachChart(function (c) { c.redraw(); }); }, 120);
  });

  document.getElementById('epr-unit').addEventListener('change', function (e) {
    if (e.target.name !== 'epr-unit') return;
    state.unit = e.target.value;
    if (!state.records) return;
    eachChart(function (c) { if (c.usesUnit) c.render(true); });
  });

  var sectionNav = document.getElementById('epr-section-nav');
  var navScroll = document.getElementById('epr-sn-scroll');
  var tabList = document.getElementById('epr-tabs');
  var tabs = Array.prototype.slice.call(tabList.querySelectorAll('[role="tab"]'));
  var TAB_KEY = 'warehouseApp.pickResults.tab';
  var UNIT_TABS = { results: true, 'month-day': true, data: true, trends: true };
  var currentTab = null;

  function storedTab() {
    try { return sessionStorage.getItem(TAB_KEY); } catch (e) { return null; }
  }

  function selectTab(name, focus) {
    var tab = tabs.filter(function (t) { return t.getAttribute('data-tab') === name; })[0] || tabs[0];
    name = tab.getAttribute('data-tab');
    var changed = name !== currentTab;
    currentTab = name;
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
    var jump = sectionNav.querySelector('[data-tab-only]');
    jump.hidden = jump.getAttribute('data-tab-only') !== name;
    var unitUsed = !!UNIT_TABS[name];
    document.getElementById('epr-unit').hidden = !unitUsed;
    sectionNav.hidden = jump.hidden && !unitUsed;
    sectionNav.classList.toggle('is-unit-only', jump.hidden);
    var tabFilters = { 'month-day': 'epr-md-filters', data: 'epr-data-filters', export: 'epr-export-filters' };
    Object.keys(tabFilters).forEach(function (t) {
      var f = document.getElementById(tabFilters[t]);
      if (f) f.hidden = t !== name;
    });
    var hasFilters = !!tabFilters[name];
    if (hasFilters) sectionNav.hidden = false;
    sectionNav.classList.toggle('has-filters', hasFilters && unitUsed);
    sectionNav.classList.toggle('has-stacked-filters', name === 'data' || name === 'export');
    try { sessionStorage.setItem(TAB_KEY, name); } catch (e) {  }
    if (!changed) return;
    hideTooltips();
    syncNavHeight();
    if (!report.hidden) window.dispatchEvent(new Event('resize'));
    updateCurrentSection();
  }

  tabList.addEventListener('click', function (e) {
    var t = e.target.closest('[role="tab"]');
    if (t) selectTab(t.getAttribute('data-tab'), false);
  });
  tabList.addEventListener('keydown', function (e) {
    var i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    var next = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next === null) return;
    e.preventDefault();
    selectTab(tabs[next].getAttribute('data-tab'), true);
  });

  var navButtons = Array.prototype.slice.call(sectionNav.querySelectorAll('button[data-section]'));

  function setCurrentSection(id) {
    navButtons.forEach(function (b) {
      if (b.getAttribute('data-section') === id) {
        b.setAttribute('aria-current', 'true');
        var left = b.getBoundingClientRect().left - navScroll.getBoundingClientRect().left + navScroll.scrollLeft;
        if (left < navScroll.scrollLeft || left + b.offsetWidth > navScroll.scrollLeft + navScroll.clientWidth) {
          navScroll.scrollLeft = left - 24;
        }
      } else {
        b.removeAttribute('aria-current');
      }
    });
  }

  function syncNavHeight() {
    document.documentElement.style.setProperty('--section-nav-h', sectionNav.offsetHeight + 'px');
  }

  var pinnedUntil = 0;
  sectionNav.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-section]');
    if (!b) return;
    var target = document.getElementById(b.getAttribute('data-section'));
    if (!target) return;
    syncNavHeight();
    setCurrentSection(target.id);
    pinnedUntil = Date.now() + 1000;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  function updateCurrentSection() {
    if (report.hidden || Date.now() < pinnedUntil || currentTab !== 'trends') return;
    var atBottom = window.scrollY > 0 &&
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atBottom) { setCurrentSection(navButtons[navButtons.length - 1].getAttribute('data-section')); return; }
    var line = sectionNav.getBoundingClientRect().bottom + 24;
    var current = navButtons[0].getAttribute('data-section');
    navButtons.forEach(function (b) {
      var s = document.getElementById(b.getAttribute('data-section'));
      if (s && s.getBoundingClientRect().top <= line) current = s.id;
    });
    setCurrentSection(current);
  }
  var scrollTick = false;
  window.addEventListener('scroll', function () {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(function () { scrollTick = false; updateCurrentSection(); });
  }, { passive: true });
  window.addEventListener('resize', syncNavHeight);

  (function fillYears() {
    var y = new Date().getFullYear();
    var text = (y - 2) + ', ' + (y - 1) + ' and ' + y;
    report.querySelectorAll('[data-years]').forEach(function (s) { s.textContent = text; });
  })();

  selectTab(storedTab(), false);

  WR.showDatasetUpdated('epr-tile-updated', DATASET, DATASET_ID);
  WR.registerReport(ROUTE, {
    main: report,
    title: 'Pick Results',
    onOpen: function () { syncNavHeight(); updateCurrentSection(); load(false); },
    onClose: hideTooltips
  });
})();
