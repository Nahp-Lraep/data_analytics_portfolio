(function () {
  'use strict';

  var ROUTE = '#employee-receiving-results';
  var TAB_KEY = 'warehouseApp.employeeReceiving.tab';

  var report = document.getElementById('employee-receiving-report');
  if (!report) return;
  var tabList = document.getElementById('err-tabs');
  var tabs = Array.prototype.slice.call(tabList.querySelectorAll('[role="tab"]'));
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
    report.querySelectorAll('.err-group').forEach(function (g) {
      var on = g.getAttribute('data-err-tab') === name;
      g.hidden = !on;
      if (!on) g.querySelectorAll('.quick-filter').forEach(function (q) {
        var b = q.querySelector('.qf-button');
        if (b && b.getAttribute('aria-expanded') === 'true') b.click();
      });
    });
    try { sessionStorage.setItem(TAB_KEY, name); } catch (e) {  }
    if (changed && !report.hidden) window.dispatchEvent(new Event('resize'));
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

  selectTab(storedTab(), false);

  var RECEIVING_FILTERS = [
    { col: 'Header Work Status', values: ['Closed'] },
    { col: 'Line Work Type', values: ['Pick'] },
    { col: 'WH Location ID', values: ['RECV'] },
    { col: 'workclassid', values: ['PORec'] }
  ];

  function itemLabel(item, desc) {
    if (!item && !desc) return '';
    return (item || '(No item)') + ' - ' + (desc || '(No description)');
  }

  var pivots = [
    createReceivedPivot({ prefix: 'ers', label: 'Cases Received by Supplier', rowNoun: 'supplier',
      filters: RECEIVING_FILTERS,
      rows: [{ col: 'Supplier Name', label: 'Supplier Name', blank: '(No supplier)' }],
      dropdowns: [{ key: 'supplier', label: 'Supplier Name', value: function (d) { return d[0]; } }] }),
    createReceivedPivot({ prefix: 'ere', label: 'Cases Received by Employee', rowNoun: 'employee',
      filters: RECEIVING_FILTERS, decimals: 0,
      rows: [{ col: 'userid', label: 'userid', blank: '(No userid)' }],
      dropdowns: [{ key: 'user', label: 'User ID', value: function (d) { return d[0]; } }] }),
    createReceivedPivot({ prefix: 'erp', label: 'Program/Item Receiving Summary', rowNoun: 'item row',
      filters: [],
      rows: [
        { col: 'Supplier Name', label: 'Supplier Name', blank: '(No supplier)' },
        { col: 'ABC Item ID', label: 'ABC Item ID', blank: '(No item)' },
        { col: 'Item Description', label: 'Item Description', blank: '(No description)' }
      ],
      dropdowns: [
        { key: 'supplier', label: 'Supplier Name', value: function (d) { return d[0]; } },
        { key: 'item', label: 'ABC Item ID - Item Description', value: function (d) { return itemLabel(d[1], d[2]); } }
      ] })
  ].filter(Boolean);

  var exportTable = createExportTable();
  if (exportTable) pivots.push(exportTable);

  WR.showDatasetUpdated('err-tile-updated', 'WarehouseWorkDEV', 'YOUR-DATASET-ID');
  WR.registerReport(ROUTE, {
    main: report,
    title: 'Employee Receiving Results',
    onOpen: function () { pivots.forEach(function (p) { p.ensureLoaded(); }); }
  });

  function createExportTable() {
    var root = report.querySelector('[data-table="receiving-export"]');
    if (!root || !WR.createDataTable || !WR.tableSource) return null;
    var T = WR.dataTable;
    var S = WR.tableSource;
    var esc = WR.esc;
    var WEEKDAY_ABBR = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    function derive(r) {
      var t = r.workDone;
      var day = t ? new Date(t.getFullYear(), t.getMonth(), t.getDate()) : null;
      r.workDate = day;
      r.dow = day ? day.getDay() : -1;
      r.weekday = day ? WEEKDAY_ABBR[r.dow] : '';
      r.weekOf = day ? T.addDays(day, -r.dow) : null;
      r.roundedPallets = r.pallets == null ? null : Math.round(r.pallets);
    }

    var table = WR.createDataTable({
      root: root,
      prefix: 'erx',
      dropdowns: [
        { key: 'order', label: 'ABC Order Number' },
        { key: 'supplier', label: 'Supplier Name' },
        { key: 'itemDesc', label: 'ABC Item ID - Item Description',
          value: function (r) { return itemLabel(r.item, r.desc); } }
      ],
      dropdownRoot: document.getElementById('erx-filters'),
      route: ROUTE,
      dataset: 'WarehouseWorkDEV',
      noun: 'receiving results',
      autoLoad: false,
      presets: ['today', 'yesterday', 'last7', 'last30', 'month', 'lastMonth'],
      defaultPreset: 'month',
      rangeLabel: 'Work Complete Date Time',
      label: 'Employee Receiving Results Export',
      regionLabelId: 'err-sec-export-title',
      defaultSort: { key: 'workDone', dir: 'desc' },
      columns: [
        T.textCol('order', 'ABC Order Number'),
        T.textCol('supplier', 'Supplier Name'),
        T.textCol('item', 'ABC Item ID'),
        T.textCol('desc', 'Item Description', { wide: true }),
        S.numberCol('caseQty', 'Case Quantity', S.qtyFmt),
        S.numberCol('palletQty', 'Pallet Quantity', S.qtyFmt),
        T.textCol('user', 'USERID'),
        T.textCol('workClass', 'workclassid'),
        T.dateCol('workDate', 'Work Complete Date', false),
        T.dateCol('workDone', 'Work Complete Date Time', true),
        S.numberCol('eaches', 'Total Eaches', S.qtyFmt),
        S.numberCol('cases', 'Total Cases', S.qtyFmt),
        S.numberCol('pallets', 'Total Pallets', S.qtyFmt),
        T.textCol('orderStatus', 'Order Status'),
        {
          key: 'weekday', label: 'Weekday', type: 'weekday',
          value: function (r) { return r.dow < 0 ? 99 : r.dow; },
          display: function (r) { return r.weekday ? esc(r.weekday) : '<span class="pd-blank">(blank)</span>'; },
          csv: function (r) { return r.weekday; }
        },
        S.numberCol('roundedPallets', 'Rounded Pallets', S.qtyFmt),
        T.dateCol('weekOf', 'Week Of', false)
      ],
      noSearch: true,
      search: function () { return ''; },
      searchPlaceholder: '',
      summary: function (rows) {
        return 'Total Cases <strong>' + esc(S.qtyFmt.format(S.sum(rows, 'cases'))) + '</strong>';
      },
      attempts: S.makeSource({
        dataset: 'WarehouseWorkDEV',
        filters: RECEIVING_FILTERS,
        dateKey: 'workDone',
        columns: [
          ['order', 'ABC Order Number', 'text'],
          ['supplier', 'Supplier Name', 'text'],
          ['item', 'ABC Item ID', 'text'],
          ['desc', 'Item Description', 'text'],
          ['caseQty', 'Case Quantity', 'number'],
          ['palletQty', 'Pallet Quantity', 'number'],
          ['user', 'userid', 'text'],
          ['workClass', 'workclassid', 'text'],
          ['workDone', 'Line Close Date Time', 'date'],
          ['orderStatus', 'Order Status', 'text']
        ],
        sums: [
          ['eaches', 'Eaches Processed'],
          ['cases', 'Cases Processed'],
          ['pallets', 'Pallets Processed']
        ],
        derive: derive
      })
    });
    var slot = document.getElementById('erx-range-slot');
    var range = root.querySelector('.pd-range');
    if (slot && range) {
      slot.appendChild(range);
      root.querySelector('.pd-toolbar').style.display = 'none';
    }
    return table;
  }

  function createReceivedPivot(opts) {
    var table = document.getElementById(opts.prefix + '-table');
    if (!table) return null;

    var DATASET = 'WarehouseWorkDEV';
    var COL = {
      closed: 'Line Close Date Time',
      cases: 'Cases Processed',
      eaches: 'Eaches Processed',
      pallets: 'Pallets Processed'
    };
    var DIMS = opts.rows;
    var DIM_SQL = DIMS.map(function (d) { return WR.sqlName(d.col); });
    var FILTERS = opts.filters || [];
    var UNIT_FIELD = { Cases: 'cases', Eaches: 'eaches', Pallets: 'pallets' };
    var SEP = '\u0001';
    var MONTH_COLORS = ['#16264a', '#2f6db5', '#1c7c74', '#7a4f9a', '#9a5f0a'];

    var esc = WR.esc;
    var el = {
      from: document.getElementById(opts.prefix + '-from'),
      to: document.getElementById(opts.prefix + '-to'),
      presets: document.getElementById(opts.prefix + '-presets'),
      unit: document.getElementById(opts.prefix + '-unit'),
      count: document.getElementById(opts.prefix + '-count'),
      asOf: document.getElementById(opts.prefix + '-asof'),
      state: document.getElementById(opts.prefix + '-state'),
      table: table
    };

    var ddRoot = document.getElementById(opts.prefix + '-filters');
    var dropdowns = ddRoot ? (opts.dropdowns || []).map(function (d) {
      var holder = document.createElement('div');
      ddRoot.appendChild(holder);
      var dd = { value: d.value, sel: null };
      dd.ms = WR.createMultiSelect({
        root: holder,
        id: opts.prefix + '-dd-' + d.key,
        label: d.label,
        onApply: function (sel) { dd.sel = sel; fillDropdowns(); render(); }
      });
      return dd;
    }) : [];
    function dropdownsActive() { return dropdowns.some(function (d) { return d.sel; }); }
    function keepRow(r, skip) {
      return dropdowns.every(function (d) { return d === skip || !d.sel || d.sel.has(d.value(r.dims)); });
    }
    function fillDropdowns() {
      if (!state.rows) return;
      dropdowns.forEach(function (d) {
        var seen = new Set(), every = new Set();
        state.rows.forEach(function (r) {
          if (!r.day) return;
          var v = d.value(r.dims);
          every.add(v);
          if (keepRow(r, d)) seen.add(v);
        });
        d.ms.setOptions(Array.from(seen), Array.from(every));
      });
    }
    var qty = new Intl.NumberFormat('en-US', { maximumFractionDigits: opts.decimals == null ? 0 : opts.decimals });
    var clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
    var monthName = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
    var dayHead = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'numeric', day: 'numeric' });
    var rangeFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    var compare = new Intl.Collator('en-US', { numeric: true, sensitivity: 'base' }).compare;

    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function parseIso(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
    function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
    function today() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
    function dayOf(v) {
      if (v == null || v === '') return null;
      var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
      if (m) return m[0];
      var d = WR.parseTimestamp(v);
      return d ? iso(d) : null;
    }
    var PRESETS = [
      { key: 'today', label: 'Today', range: function (t) { return [t, t]; } },
      { key: 'yesterday', label: 'Yesterday', range: function (t) { var y = addDays(t, -1); return [y, y]; } },
      { key: 'last7', label: 'Last 7 days', range: function (t) { return [addDays(t, -6), t]; } },
      { key: 'last30', label: 'Last 30 days', range: function (t) { return [addDays(t, -29), t]; } },
      { key: 'month', label: 'This month', range: function (t) { return [new Date(t.getFullYear(), t.getMonth(), 1), t]; } },
      { key: 'lastMonth', label: 'Last month', range: function (t) {
        return [new Date(t.getFullYear(), t.getMonth() - 1, 1), new Date(t.getFullYear(), t.getMonth(), 0)];
      } }
    ];
    function presetRange(key) {
      var r = PRESETS.filter(function (p) { return p.key === key; })[0].range(today());
      return { from: iso(r[0]), to: iso(r[1]) };
    }

    var state = {
      range: presetRange('month'),
      preset: 'month',
      unit: 'Cases',
      rows: null,
      loading: false,
      loadSeq: 0,
      loadedAt: null
    };

    function num(v) { var n = Number(v); return v == null || v === '' || !isFinite(n) ? 0 : n; }
    function whereSql(range) {
      var end = iso(addDays(parseIso(range.to), 1));
      return FILTERS.map(function (f) {
        return WR.sqlName(f.col) + ' IN (' + f.values.map(WR.sqlText).join(', ') + ')';
      }).concat([
        WR.sqlName(COL.closed) + ' >= ' + WR.sqlText(range.from),
        WR.sqlName(COL.closed) + ' < ' + WR.sqlText(end)
      ]).join(' AND ');
    }

    function text(v) { return v == null ? '' : String(v); }

    function viaSql(range) {
      var day = 'DATE(' + WR.sqlName(COL.closed) + ')';
      var n = DIMS.length;
      var sql = 'SELECT ' + DIM_SQL.join(', ') + ', ' + day + ', SUM(' + WR.sqlName(COL.cases) + '), ' +
        'SUM(' + WR.sqlName(COL.eaches) + '), SUM(' + WR.sqlName(COL.pallets) + ') FROM ' + DATASET +
        ' WHERE ' + whereSql(range) + ' GROUP BY ' + DIM_SQL.join(', ') + ', ' + day;
      return WR.sqlRows(DATASET, sql).then(function (rows) {
        return rows.map(function (r) {
          return { dims: r.slice(0, n).map(text), day: dayOf(r[n]), cases: num(r[n + 1]), eaches: num(r[n + 2]), pallets: num(r[n + 3]) };
        });
      });
    }

    function viaDataApi(range) {
      var fields = DIMS.map(function (d) { return d.col; }).concat([COL.closed, COL.cases, COL.eaches, COL.pallets])
        .concat(FILTERS.map(function (f) { return f.col; }));
      var url = '/data/v1/' + DATASET + '?fields=' + fields.filter(function (c, i) { return fields.indexOf(c) === i; })
        .map(encodeURIComponent).join(',');
      return WR.withTimeout(domo.get(url)).then(function (rows) {
        if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
        var groups = new Map();
        rows.forEach(function (row) {
          if (!FILTERS.every(function (f) { return f.values.indexOf(row[f.col]) !== -1; })) return;
          var day = dayOf(row[COL.closed]);
          if (!day || day < range.from || day > range.to) return;
          var dims = DIMS.map(function (d) { return text(row[d.col]); });
          var key = dims.join(SEP) + '\u0000' + day;
          var g = groups.get(key);
          if (!g) { g = { dims: dims, day: day, cases: 0, eaches: 0, pallets: 0 }; groups.set(key, g); }
          g.cases += num(row[COL.cases]);
          g.eaches += num(row[COL.eaches]);
          g.pallets += num(row[COL.pallets]);
        });
        return Array.from(groups.values());
      });
    }

    function buildPivot() {
      var field = UNIT_FIELD[state.unit];
      var values = new Map(), rowTotals = new Map(), colTotals = new Map(), days = new Set(), dimsOf = new Map();
      var grand = 0;
      state.rows.forEach(function (r) {
        if (!r.day || !keepRow(r)) return;
        var v = r[field];
        var rowKey = r.dims.join(SEP);
        dimsOf.set(rowKey, r.dims);
        var key = rowKey + '\u0000' + r.day;
        values.set(key, (values.get(key) || 0) + v);
        rowTotals.set(rowKey, (rowTotals.get(rowKey) || 0) + v);
        colTotals.set(r.day, (colTotals.get(r.day) || 0) + v);
        days.add(r.day);
        grand += v;
      });
      function cmp(a, b) {
        if (!a) return b ? 1 : 0;
        if (!b) return -1;
        return compare(a, b);
      }
      var rowKeys = Array.from(rowTotals.keys()).sort(function (a, b) {
        var da = dimsOf.get(a), db = dimsOf.get(b);
        for (var i = 0; i < da.length; i++) { var c = cmp(da[i], db[i]); if (c) return c; }
        return 0;
      });
      return { rowKeys: rowKeys, dimsOf: dimsOf, days: Array.from(days).sort(), values: values,
               rowTotals: rowTotals, colTotals: colTotals, grand: grand };
    }

    function tint(hex, amount) {
      var n = parseInt(hex.slice(1), 16);
      return 'rgb(' + [n >> 16, (n >> 8) & 255, n & 255].map(function (c) {
        return Math.round(255 + (c - 255) * amount);
      }).join(', ') + ')';
    }
    function monthColor(day) {
      return MONTH_COLORS[((+day.slice(0, 4)) * 12 + (+day.slice(5, 7)) - 1) % MONTH_COLORS.length];
    }

    function renderTable(pv) {
      var groups = [];
      pv.days.forEach(function (d) {
        var last = groups[groups.length - 1];
        if (last && last.key === d.slice(0, 7)) last.days.push(d);
        else groups.push({ key: d.slice(0, 7), days: [d], color: monthColor(d) });
      });
      var info = {};
      groups.forEach(function (g) {
        g.days.forEach(function (d, i) {
          info[d] = ' class="mc' + (i === 0 ? ' month-start' : '') + '" style="--mc: ' + g.color +
            '; --mt: ' + tint(g.color, 0.06) + '; --mh: ' + tint(g.color, 0.14) + '"';
        });
      });
      var h = '<caption class="sr-only">Quantity Processed in ' + esc(state.unit.toLowerCase()) +
        ' by ' + esc(DIMS.map(function (d) { return d.label; }).join(', ')) + ' and Line Close Date</caption>' +
        '<thead><tr class="month-row">' +
        DIMS.map(function (d, i) {
          return '<th scope="col" rowspan="2" class="' + (i === 0 ? 'corner' : 'corner-extra') + '">' + esc(d.label) + '</th>';
        }).join('');
      groups.forEach(function (g) {
        h += '<th scope="colgroup" colspan="' + g.days.length + '" class="month-head" style="--mc: ' + g.color + '">' +
          esc(monthName.format(parseIso(g.days[0]))) + '</th>';
      });
      h += '<th scope="col" rowspan="2" class="total-col">Total</th></tr><tr class="date-row">';
      pv.days.forEach(function (d) {
        h += '<th scope="col"' + info[d] + '><span class="th-date">' + esc(dayHead.format(parseIso(d))) + '</span></th>';
      });
      h += '</tr></thead><tbody><tr class="total-row"><th scope="row"' + (DIMS.length > 1 ? ' colspan="' + DIMS.length + '"' : '') + '>Total</th>';
      pv.days.forEach(function (d) { h += '<td' + info[d] + '>' + qty.format(pv.colTotals.get(d) || 0) + '</td>'; });
      h += '<td class="total-col">' + qty.format(pv.grand) + '</td></tr>';
      pv.rowKeys.forEach(function (s) {
        h += '<tr>' + pv.dimsOf.get(s).map(function (v, i) {
          return '<th scope="row"' + (i ? ' class="rh-extra"' : '') + '>' +
            (v ? esc(v) : '<span class="pd-blank">' + esc(DIMS[i].blank) + '</span>') + '</th>';
        }).join('');
        pv.days.forEach(function (d) {
          var v = pv.values.get(s + '\u0000' + d);
          h += '<td' + info[d] + '>' + (v == null ? '' : qty.format(v)) + '</td>';
        });
        h += '<td class="total-col">' + qty.format(pv.rowTotals.get(s) || 0) + '</td></tr>';
      });
      el.table.innerHTML = h + '</tbody>';
      el.state.hidden = true;
      el.table.hidden = false;
    }

    function showState(kind, html) {
      el.table.hidden = true;
      el.state.hidden = false;
      el.state.className = 'report-state ' + kind;
      el.state.innerHTML = html;
    }

    function rangeText() {
      var a = parseIso(state.range.from), b = parseIso(state.range.to);
      return state.range.from === state.range.to ? rangeFmt.format(a) : rangeFmt.format(a) + ' – ' + rangeFmt.format(b);
    }

    function render() {
      if (!state.rows) return;
      var pv = buildPivot();
      el.asOf.textContent = '';
      el.count.innerHTML = '<strong>' + pv.rowKeys.length + '</strong> ' + esc(opts.rowNoun) + (pv.rowKeys.length === 1 ? '' : 's') +
        ' &middot; ' + esc(rangeText()) +
        ' &middot; Total <strong>' + qty.format(pv.grand) + '</strong> ' + esc(state.unit.toLowerCase());
      if (!pv.rowKeys.length) {
        showState('empty', '<span>' + (state.rows.length && dropdownsActive()
          ? 'No ' + esc(opts.rowNoun) + 's match the selected filters.'
          : 'No receiving results in this date range' + (FILTERS.length ? ' that match the applied filters.' : '.')) + '</span>');
        return;
      }
      renderTable(pv);
    }

    function load() {
      var seq = ++state.loadSeq;
      state.loading = true;
      el.count.textContent = '';
      el.asOf.textContent = '';
      showState('loading', '<span class="spinner" aria-hidden="true"></span><span>Loading receiving results&hellip;</span>' +
        '<span class="state-progress"></span>');
      var started = Date.now(), step = '';
      function paint() {
        var p = el.state.querySelector('.state-progress');
        if (p) p.textContent = step + ' · ' + Math.floor((Date.now() - started) / 1000) + 's';
      }
      var ticker = setInterval(paint, 1000);
      var range = state.range;
      var run = WR.hasDomo()
        ? WR.runAttempts(opts.label, [
            { name: 'SQL query', run: function () { return viaSql(range); } },
            { name: 'row-level query', run: function () { return viaDataApi(range); } }
          ], function (n, total, name) { step = 'Step ' + n + ' of ' + total + ': ' + name; paint(); })
        : Promise.reject(new Error('This table needs Domo data. Open the app in Domo (or run it with domo dev).'));
      run.then(function (rows) {
        if (seq !== state.loadSeq) return;
        state.rows = rows;
        state.loadedAt = new Date();
        fillDropdowns();
        render();
      }).catch(function (err) {
        if (seq !== state.loadSeq) return;
        console.error(opts.label + ': failed to load.', err);
        return WR.explainColumnError(DATASET, err).then(function (detail) {
          state.rows = null;
          showState('error', '<span>The table data could not be loaded.</span><code class="state-detail">' + esc(detail) +
            '</code><button type="button" class="btn-ghost" data-retry>Try again</button>');
        });
      }).then(function () {
        clearInterval(ticker);
        if (seq === state.loadSeq) state.loading = false;
      });
    }

    el.presets.innerHTML = PRESETS.map(function (p) {
      return '<button type="button" class="pd-preset" data-preset="' + p.key + '">' + esc(p.label) + '</button>';
    }).join('');

    function syncRangeControls() {
      el.from.value = state.range.from;
      el.to.value = state.range.to;
      el.to.min = state.range.from;
      el.from.max = state.range.to;
      el.presets.querySelectorAll('.pd-preset').forEach(function (b) {
        var on = b.getAttribute('data-preset') === state.preset;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function setRange(range, preset) {
      var same = range.from === state.range.from && range.to === state.range.to;
      state.range = range;
      state.preset = preset;
      syncRangeControls();
      if (!same || !state.rows) load();
    }
    el.presets.addEventListener('click', function (e) {
      var b = e.target.closest('[data-preset]');
      if (b) setRange(presetRange(b.getAttribute('data-preset')), b.getAttribute('data-preset'));
    });
    function onDateChange(e) {
      var from = el.from.value, to = el.to.value;
      if (!from || !to) return;
      if (from > to) { if (e.target === el.from) to = from; else from = to; }
      var match = PRESETS.filter(function (p) { var r = presetRange(p.key); return r.from === from && r.to === to; })[0];
      setRange({ from: from, to: to }, match ? match.key : null);
    }
    el.from.addEventListener('change', onDateChange);
    el.to.addEventListener('change', onDateChange);

    el.unit.addEventListener('change', function (e) {
      if (e.target.name !== opts.prefix + '-unit') return;
      state.unit = e.target.value;
      render();
    });
    el.state.addEventListener('click', function (e) { if (e.target.closest('[data-retry]')) load(); });

    var exportDay = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    function exportData() {
      if (!state.rows) return null;
      var pv = buildPivot();
      var columns = DIMS.map(function (d) { return { label: d.label, type: 'text' }; })
        .concat(pv.days.map(function (d) { return { label: exportDay.format(parseIso(d)), type: 'number' }; }))
        .concat([{ label: 'Total (' + state.unit + ')', type: 'number' }]);
      var rows = pv.rowKeys.map(function (s) {
        return pv.dimsOf.get(s).map(function (v, i) { return v || DIMS[i].blank; })
          .concat(pv.days.map(function (d) { var v = pv.values.get(s + '\u0000' + d); return v == null ? null : v; }))
          .concat([pv.rowTotals.get(s) || 0]);
      });
      if (rows.length) {
        rows.push(DIMS.map(function (d, i) { return i === 0 ? 'Total' : ''; })
          .concat(pv.days.map(function (d) { return pv.colTotals.get(d) || 0; }))
          .concat([pv.grand]));
      }
      return { columns: columns, rows: rows };
    }

    function isChanged() {
      return state.preset !== 'month' || state.unit !== 'Cases' || dropdownsActive();
    }
    function reset() {
      dropdowns.forEach(function (d) { d.sel = null; d.ms.setSelection(null); });
      fillDropdowns();
      var cases = el.unit.querySelector('input[value="Cases"]');
      if (cases) cases.checked = true;
      state.unit = 'Cases';
      if (state.preset !== 'month') setRange(presetRange('month'), 'month');
      else render();
    }

    syncRangeControls();
    var api = {
      title: opts.label,
      kind: 'table',
      el: table,
      exportData: exportData,
      isChanged: isChanged,
      reset: reset,
      ensureLoaded: function () { if (!state.rows && !state.loading) load(); }
    };
    WR.addExportSource(ROUTE, api);
    WR.addResettable(ROUTE, api);
    return api;
  }
})();
