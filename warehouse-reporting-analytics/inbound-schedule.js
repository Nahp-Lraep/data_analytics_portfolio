(function () {
  'use strict';

  var ROUTE = '#domestic-inbound-schedule';
  var DATASET = 'purchaseorders';
  var DATASET_ID = 'YOUR-DATASET-ID';
  var COL = {
    supplier: 'Supplier Name',
    po: 'ABC PO Number',
    date: 'Header Requested Delivery Date',
    importDomestic: 'Import/Domestic',
    lineStatus: 'Line Status',
    orderClass: 'Order Class'
  };
  var FILTERS_IN = [
    { col: COL.importDomestic, values: ['Domestic'] },
    { col: COL.lineStatus, values: ['Open Order'] },
    { col: COL.orderClass, values: ['Warehouse'] }
  ];
  var SUPPLIERS_EXCLUDED = ['Vendor Co'];

  var BUCKETS = [
    { key: 'Late', color: '#b42318', note: 'Before this week' },
    { key: 'This Week', color: '#16264a' },
    { key: 'Next Week', color: '#2f6db5' },
    { key: 'Two Weeks', color: '#1c7c74' },
    { key: 'Other', color: '#5b6475', note: 'Any other date' }
  ];
  var NO_DATE = '';
  var BLANK_SUPPLIER = '(No supplier)';

  var report = document.getElementById('inbound-schedule-report');
  if (!report) return;
  var el = {
    state: document.getElementById('dis-state'),
    table: document.getElementById('dis-table'),
    asOf: document.getElementById('dis-asof'),
    tiles: document.getElementById('dis-tiles'),
    expand: document.getElementById('dis-expand')
  };
  var esc = WR.esc;
  var sqlName = WR.sqlName;
  var sqlText = WR.sqlText;

  var state = {
    records: null,
    loading: false,
    loadedAt: null,
    shown: new Set(BUCKETS.map(function (b) { return b.key; })),
    collapsed: new Set()
  };

  var num = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  var clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
  var dayFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  var dayFmtYear = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  var shortFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function isoLocal(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseIso(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function toIsoDate(v) {
    if (v == null || String(v).trim() === '') return NO_DATE;
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
    if (m) return m[0];
    var d = WR.parseTimestamp(v);
    return d ? isoLocal(d) : NO_DATE;
  }
  function dayDiff(a, b) {
    return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
                       Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
  }
  function mysqlWeek(d) {
    var jan1 = new Date(d.getFullYear(), 0, 1);
    var firstSunday = addDays(jan1, (7 - jan1.getDay()) % 7);
    var diff = dayDiff(firstSunday, d);
    return diff < 0 ? 0 : Math.floor(diff / 7) + 1;
  }

  function bucketOf(iso, today) {
    if (!iso) return 'Other';
    var d = parseIso(iso);
    var sameYear = d.getFullYear() === today.getFullYear();
    var w = mysqlWeek(d);
    var tw = mysqlWeek(today);
    if (sameYear && w === tw) return 'This Week';
    if (sameYear && w === tw + 1) return 'Next Week';
    if (sameYear && w === tw + 2) return 'Two Weeks';
    if (d < today && w < tw) return 'Late';
    return 'Other';
  }

  function weekRange(offset, today) {
    var start = addDays(today, -today.getDay() + offset * 7);
    var end = addDays(start, 6);
    var y = today.getFullYear();
    if (start.getFullYear() !== y && end.getFullYear() !== y) return null;
    if (start.getFullYear() < y) start = new Date(y, 0, 1);
    if (end.getFullYear() > y) end = new Date(y, 11, 31);
    var same = start.getMonth() === end.getMonth();
    return shortFmt.format(start) + ' – ' + (same ? end.getDate() : shortFmt.format(end));
  }
  function bucketCaption(b, today) {
    if (b.note) return b.note;
    var off = { 'This Week': 0, 'Next Week': 1, 'Two Weeks': 2 }[b.key];
    return weekRange(off, today) || 'Next year (counts as Other)';
  }

  function formatDay(iso, today) {
    if (!iso) return 'No date';
    var d = parseIso(iso);
    return (d.getFullYear() === today.getFullYear() ? dayFmt : dayFmtYear).format(d);
  }

  function whereClause() {
    return FILTERS_IN.map(function (f) {
      return sqlName(f.col) + ' IN (' + f.values.map(sqlText).join(', ') + ')';
    }).concat([
      sqlName(COL.supplier) + ' NOT IN (' + SUPPLIERS_EXCLUDED.map(sqlText).join(', ') + ')'
    ]).join(' AND ');
  }

  function loadViaSql() {
    var group = [sqlName(COL.supplier), sqlName(COL.po), 'DATE(' + sqlName(COL.date) + ')'];
    var sql = 'SELECT ' + group.join(', ') + ', COUNT(' + sqlName(COL.po) + ') AS po_lines ' +
      'FROM ' + DATASET + ' WHERE ' + whereClause() + ' GROUP BY ' + group.join(', ');
    return WR.sqlRows(DATASET, sql).then(function (rows) {
      return rows.map(function (r) {
        return { supplier: r[0] == null ? '' : String(r[0]), po: r[1] == null ? '' : String(r[1]),
                 date: toIsoDate(r[2]), lines: Number(r[3]) || 0 };
      });
    });
  }

  function loadViaDataApi() {
    var fields = [COL.supplier, COL.po, COL.date, COL.importDomestic, COL.lineStatus, COL.orderClass];
    var url = '/data/v1/' + DATASET + '?fields=' + fields.map(encodeURIComponent).join(',');
    return WR.withTimeout(domo.get(url)).then(function (rows) {
      if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
      var groups = new Map();
      rows.forEach(function (row) {
        var keep = FILTERS_IN.every(function (f) { return f.values.indexOf(row[f.col]) !== -1; });
        var sup = row[COL.supplier];
        if (!keep || sup == null || SUPPLIERS_EXCLUDED.indexOf(sup) !== -1) return;
        var po = row[COL.po] == null ? '' : String(row[COL.po]);
        var rec = { supplier: String(sup), po: po, date: toIsoDate(row[COL.date]), lines: 0 };
        var key = rec.supplier + '\u0000' + rec.po + '\u0000' + rec.date;
        var g = groups.get(key);
        if (!g) { g = rec; groups.set(key, g); }
        if (po !== '') g.lines++;
      });
      return Array.from(groups.values());
    });
  }

  function natural(a, b) { return a.localeCompare(b, 'en', { sensitivity: 'base', numeric: true }); }
  function blankLast(a, b) { if (!a) return b ? 1 : 0; if (!b) return -1; return natural(a, b); }

  function newCell() { return { lines: 0, pos: new Set() }; }
  function addTo(map, key, r) {
    var c = map.get(key);
    if (!c) { c = newCell(); map.set(key, c); }
    c.lines += r.lines;
    if (r.po !== '') c.pos.add(r.po);
  }

  function buildPivot() {
    var today = parseIso(isoLocal(new Date()));
    var tiles = new Map(BUCKETS.map(function (b) { return [b.key, newCell()]; }));
    var dates = new Map(BUCKETS.map(function (b) { return [b.key, new Set()]; }));
    var cells = new Map();
    var totals = new Map();
    var suppliers = new Map();

    state.records.forEach(function (r) {
      if (r.po === '' && r.lines === 0) return;
      var b = bucketOf(r.date, today);
      addTo(tiles, b, r);
      if (!state.shown.has(b)) return;
      dates.get(b).add(r.date);
      if (!suppliers.has(r.supplier)) suppliers.set(r.supplier, new Set());
      suppliers.get(r.supplier).add(r.po);
      addTo(cells, r.supplier + '\u0000' + r.po + '\u0000' + r.date, r);
      addTo(cells, r.supplier + '\u0000\u0000' + r.date, r);
      addTo(cells, '\u0000\u0000' + r.date, r);
      addTo(totals, r.supplier + '\u0000' + r.po, r);
      addTo(totals, r.supplier + '\u0000', r);
      addTo(totals, '\u0000', r);
    });

    var groups = BUCKETS.filter(function (b) { return state.shown.has(b.key) && dates.get(b.key).size; })
      .map(function (b) {
        var list = Array.from(dates.get(b.key)).sort(function (x, y) {
          if (!x) return 1; if (!y) return -1; return x < y ? -1 : x > y ? 1 : 0;
        });
        return { bucket: b, dates: list };
      });
    var supplierList = Array.from(suppliers.keys()).sort(blankLast).map(function (s) {
      return { name: s, pos: Array.from(suppliers.get(s)).sort(blankLast) };
    });
    return { today: today, todayIso: isoLocal(today), tiles: tiles, groups: groups,
             suppliers: supplierList, cells: cells, totals: totals };
  }

  function tint(hex, amount) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgb(' + [n >> 16, (n >> 8) & 255, n & 255].map(function (c) {
      return Math.round(255 + (c - 255) * amount);
    }).join(', ') + ')';
  }
  function colorVars(b) {
    return ' style="--mc: ' + b.color + '; --mt: ' + tint(b.color, 0.06) + '; --mh: ' + tint(b.color, 0.14) + '"';
  }

  function showState(kind, message, detail) {
    el.table.hidden = true;
    el.state.hidden = false;
    el.state.className = 'report-state ' + kind;
    if (kind === 'loading') {
      el.state.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Loading purchase orders&hellip;</span>' +
        '<span class="state-progress" id="dis-progress"></span>';
    } else if (kind === 'error') {
      el.state.innerHTML = '<span>' + esc(message) + '</span>' +
        (detail ? '<code class="state-detail">' + esc(detail) + '</code>' : '') +
        '<button type="button" class="btn-ghost" data-retry>Try again</button>';
    } else {
      el.state.innerHTML = '<span>' + esc(message) + '</span>';
    }
  }

  function renderTiles(pv) {
    el.tiles.innerHTML = BUCKETS.map(function (b) {
      var c = pv.tiles.get(b.key);
      var on = state.shown.has(b.key);
      return '<button type="button" class="dis-tile' + (b.key === 'Late' ? ' is-late' : '') + '" aria-pressed="' + on + '" data-bucket="' + esc(b.key) + '"' + colorVars(b) + '>' +
        '<span class="dis-tile-head"><span class="dis-check" aria-hidden="true"></span>' + esc(b.key) + '</span>' +
        '<span class="dis-tile-range">' + esc(bucketCaption(b, pv.today)) + '</span>' +
        '<span class="dis-tile-nums">' +
          '<span><strong>' + num.format(c.pos.size) + '</strong> ' + (c.pos.size === 1 ? 'truck' : 'trucks') + '</span>' +
          '<span><strong>' + num.format(c.lines) + '</strong> PO ' + (c.lines === 1 ? 'line' : 'lines') + '</span>' +
        '</span>' +
        '<span class="dis-tile-state">' + (on ? 'Shown in table' : 'Hidden from table') + '</span>' +
      '</button>';
    }).join('');
  }

  function valueCells(c, attrs, firstCls) {
    return '<td' + attrs + ' class="dis-v' + firstCls + '">' + (c ? num.format(c.lines) : '') + '</td>' +
           '<td' + attrs + ' class="dis-v dis-t mc">' + (c ? num.format(c.pos.size) : '') + '</td>';
  }

  function renderTable(pv) {
    var cols = [];
    pv.groups.forEach(function (g) {
      g.dates.forEach(function (d, i) { cols.push({ date: d, bucket: g.bucket, start: i === 0 }); });
    });
    function cellAttrs(col) { return colorVars(col.bucket); }
    function cls(col) { return ' mc' + (col.start ? ' month-start' : ''); }

    var h = '<caption class="sr-only">Open domestic purchase orders by supplier and PO number, ' +
      'with PO Line Count and Truck Count for each requested delivery date, grouped by week</caption>';
    h += '<thead><tr class="month-row"><th scope="col" rowspan="3" class="corner">Supplier Name<span class="th-sub">ABC PO Number</span></th>';
    pv.groups.forEach(function (g) {
      h += '<th scope="colgroup" colspan="' + (g.dates.length * 2) + '" class="month-head"' + colorVars(g.bucket) + '>' +
        esc(g.bucket.key) + '<span class="dis-head-note">' + esc(bucketCaption(g.bucket, pv.today)) + '</span></th>';
    });
    h += '<th scope="colgroup" colspan="2" rowspan="2" class="total-col">Total</th></tr><tr class="date-row">';
    cols.forEach(function (c) {
      var isToday = c.date === pv.todayIso;
      h += '<th scope="colgroup" colspan="2" class="mc' + (c.start ? ' month-start' : '') + (isToday ? ' is-today' : '') + '"' + cellAttrs(c) + '>' +
        '<span class="th-date">' + esc(formatDay(c.date, pv.today)) + '</span>' +
        (isToday ? '<span class="dis-today">Today</span>' : '') + '</th>';
    });
    h += '</tr><tr class="measure-row">';
    cols.forEach(function (c) {
      h += '<th scope="col" class="dis-m' + cls(c) + '"' + cellAttrs(c) + '>PO Line Count</th>' +
           '<th scope="col" class="dis-m dis-t mc"' + cellAttrs(c) + '>Truck Count</th>';
    });
    h += '<th scope="col" class="dis-m total-col">PO Line Count</th><th scope="col" class="dis-m total-col dis-t">Truck Count</th></tr></thead><tbody>';

    function row(kind, label, prefix, totalKey, extra) {
      var r = '<tr class="' + kind + '"' + (extra || '') + '>' + label;
      cols.forEach(function (c) {
        var cell = pv.cells.get(prefix + c.date);
        r += valueCells(cell, cellAttrs(c), cls(c));
      });
      var t = pv.totals.get(totalKey);
      return r + '<td class="dis-v total-col">' + num.format(t ? t.lines : 0) + '</td>' +
                 '<td class="dis-v total-col dis-t">' + num.format(t ? t.pos.size : 0) + '</td></tr>';
    }

    h += row('total-row', '<th scope="row">Total</th>', '\u0000\u0000', '\u0000');
    pv.suppliers.forEach(function (s, i) {
      var open = !state.collapsed.has(s.name);
      var id = 'dis-g' + i;
      var label = '<th scope="row"><div class="dis-sup-name"><button type="button" class="dis-toggle" aria-expanded="' + open + '" aria-controls="' + id + '-0" data-sup="' + esc(s.name) + '">' +
        '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>' +
        '<span>' + esc(s.name || BLANK_SUPPLIER) + '</span></button>' +
        '<span class="dis-count">' + s.pos.length + ' PO' + (s.pos.length === 1 ? '' : 's') + '</span></div></th>';
      h += row('dis-sup', label, s.name + '\u0000\u0000', s.name + '\u0000');
      s.pos.forEach(function (po, j) {
        h += row('dis-po', '<th scope="row" class="dis-po-name">' + esc(po || '(No PO number)') + '</th>',
          s.name + '\u0000' + po + '\u0000', s.name + '\u0000' + po,
          ' id="' + id + '-' + j + '" data-group="' + i + '"' + (open ? '' : ' hidden'));
      });
    });
    el.table.innerHTML = h + '</tbody>';
    el.state.hidden = true;
    el.table.hidden = false;
  }

  function updateExpandButton(pv) {
    var any = pv && pv.suppliers.length;
    el.expand.hidden = !any;
    if (!any) return;
    var allCollapsed = pv.suppliers.every(function (s) { return state.collapsed.has(s.name); });
    el.expand.textContent = allCollapsed ? 'Expand all suppliers' : 'Collapse all suppliers';
    el.expand.setAttribute('data-mode', allCollapsed ? 'expand' : 'collapse');
  }

  var lastPivot = null;
  function render() {
    if (!state.records) return;
    var pv = buildPivot();
    lastPivot = pv;
    renderTiles(pv);
    updateExpandButton(pv);
    if (!pv.suppliers.length) {
      el.asOf.textContent = '';
      showState('empty', !state.shown.size
        ? 'Select at least one week above to see purchase orders.'
        : 'No open domestic purchase orders in the weeks shown.');
      return;
    }
    var poCount = pv.totals.get('\u0000').pos.size;
    el.asOf.textContent = pv.suppliers.length + (pv.suppliers.length === 1 ? ' supplier' : ' suppliers') +
      ' · ' + num.format(poCount) + (poCount === 1 ? ' PO' : ' POs');
    renderTable(pv);
  }

  function load(force) {
    if (state.loading || (state.records && !force)) { render(); return; }
    if (!WR.hasDomo()) { showState('error', 'This report needs Domo data. Open the app in Domo (or run it with domo dev).'); return; }
    state.loading = true;
    el.asOf.textContent = '';
    showState('loading');
    var started = Date.now();
    var step = '';
    function paint() {
      var p = document.getElementById('dis-progress');
      if (p) p.textContent = step + ' · ' + Math.floor((Date.now() - started) / 1000) + 's';
    }
    var ticker = setInterval(paint, 1000);
    WR.runAttempts('Domestic Inbound Estimated Schedule', [
      { name: 'SQL query', run: loadViaSql },
      { name: 'row-level query', run: loadViaDataApi }
    ], function (n, total, name) { step = 'Step ' + n + ' of ' + total + ': ' + name; paint(); })
      .then(function (records) {
        state.records = records;
        state.loadedAt = new Date();
        render();
      })
      .catch(function (err) {
        console.error('Domestic Inbound Estimated Schedule: failed to load data.', err);
        return WR.explainColumnError(DATASET, err).then(function (detail) {
          showState('error', 'The report data could not be loaded.', detail);
        });
      })
      .then(function () { clearInterval(ticker); state.loading = false; });
  }

  el.tiles.addEventListener('click', function (e) {
    var t = e.target.closest('[data-bucket]');
    if (!t) return;
    var key = t.getAttribute('data-bucket');
    if (state.shown.has(key)) state.shown.delete(key); else state.shown.add(key);
    render();
    var again = el.tiles.querySelector('[data-bucket="' + key + '"]');
    if (again) again.focus();
  });

  el.table.addEventListener('click', function (e) {
    var btn = e.target.closest('.dis-toggle');
    if (!btn) return;
    var name = btn.getAttribute('data-sup');
    var open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    if (open) state.collapsed.delete(name); else state.collapsed.add(name);
    var group = btn.getAttribute('aria-controls').replace(/-0$/, '').replace('dis-g', '');
    el.table.querySelectorAll('tr[data-group="' + group + '"]').forEach(function (tr) { tr.hidden = !open; });
    updateExpandButton(lastPivot);
  });

  el.expand.addEventListener('click', function () {
    if (!lastPivot) return;
    var collapse = el.expand.getAttribute('data-mode') === 'collapse';
    lastPivot.suppliers.forEach(function (s) {
      if (collapse) state.collapsed.add(s.name); else state.collapsed.delete(s.name);
    });
    render();
  });

  el.state.addEventListener('click', function (e) { if (e.target.closest('[data-retry]')) load(true); });

  function exportData() {
    if (!state.records) return null;
    var pv = buildPivot();
    var cols = [];
    pv.groups.forEach(function (g) { g.dates.forEach(function (d) { cols.push({ date: d, bucket: g.bucket.key }); }); });
    var columns = [
      { label: 'Row Type', type: 'text' }, { label: 'Supplier Name', type: 'text' }, { label: 'ABC PO Number', type: 'text' }
    ];
    cols.forEach(function (c) {
      var head = c.bucket + ' · ' + formatDay(c.date, pv.today);
      columns.push({ label: head + ' · PO Line Count', type: 'number' }, { label: head + ' · Truck Count', type: 'number' });
    });
    columns.push({ label: 'Total PO Line Count', type: 'number' }, { label: 'Total Truck Count', type: 'number' });

    function values(prefix, totalKey) {
      var out = [];
      cols.forEach(function (c) {
        var cell = pv.cells.get(prefix + c.date);
        out.push(cell ? cell.lines : null, cell ? cell.pos.size : null);
      });
      var t = pv.totals.get(totalKey);
      return out.concat([t ? t.lines : 0, t ? t.pos.size : 0]);
    }
    var rows = [];
    pv.suppliers.forEach(function (s) {
      var name = s.name || BLANK_SUPPLIER;
      rows.push(['Supplier total', name, ''].concat(values(s.name + '\u0000\u0000', s.name + '\u0000')));
      s.pos.forEach(function (po) {
        rows.push(['PO', name, po || '(No PO number)'].concat(values(s.name + '\u0000' + po + '\u0000', s.name + '\u0000' + po)));
      });
    });
    if (rows.length) rows.push(['Grand total', '', ''].concat(values('\u0000\u0000', '\u0000')));
    return { columns: columns, rows: rows };
  }

  WR.addExportSource(ROUTE, {
    title: 'Domestic Inbound Estimated Schedule', kind: 'table', el: el.table, exportData: exportData
  });
  WR.addResettable(ROUTE, {
    isChanged: function () {
      return state.shown.size !== BUCKETS.length;
    },
    reset: function () {
      state.shown = new Set(BUCKETS.map(function (b) { return b.key; }));
      render();
    }
  });

  WR.showDatasetUpdated('dis-tile-updated', DATASET, DATASET_ID);
  WR.registerReport(ROUTE, {
    main: report,
    title: 'Domestic Inbound Estimated Schedule',
    onOpen: function () { load(false); }
  });
})();
