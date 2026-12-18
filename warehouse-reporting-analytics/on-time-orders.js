(function () {
  'use strict';

  var ROUTE = '#late-order-tracking';
  var report = document.getElementById('late-order-report');
  var panel = document.getElementById('lot-panel-ontime');
  if (!report || !panel || !WR.cardFilters || !WR.columnResolver) return;

  var esc = WR.esc;
  var F = WR.cardFilters;
  var whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  var money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  var longDate = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  var monthYear = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });

  function pad(n) { return String(n).padStart(2, '0'); }
  function isoLocal(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function isoDate(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function todayIso() { return isoLocal(new Date()); }
  function dayKey(v) {
    if (v == null || v === '') return null;
    var m = /^(\d{4}-\d{2}-\d{2})/.exec(String(v));
    if (m) return m[1];
    var d = WR.parseTimestamp(v);
    return d && !isNaN(d) ? isoLocal(d) : null;
  }
  function num(v) {
    if (v == null || v === '') return 0;
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }

  var SALES = 'SalesOrders';
  var SALES_COLUMNS = {
    member: ['Parent Member Name'],
    memberNo: ['Member Number'],
    shipDate: ['Header Requested Ship Date'],
    sales: ['Sales Dollars Ordered'],
    lineNo: ['SO Line Number'],
    itemId: ['ABC Item ID'],
    docStatus: ['Document Status'],
    lineStatus: ['Line Status'],
    orderClass: ['Order Class'],
    replen: ['Replenishment Status'],
    loadId: ['Item Load ID']
  };
  var OT_KEYS = Object.keys(SALES_COLUMNS);
  var OT_LINE_STATUS = ['Open Order'];
  var OT_ORDER_CLASS = ['Warehouse'];
  var resolveSalesColumns = WR.columnResolver.make(SALES, SALES_COLUMNS);
  var requireKeys = WR.columnResolver.requireKeys;

  function excludedMemberFlag(memberNo) {
    if (memberNo == null) return 0;
    var s = String(memberNo), u = s.toUpperCase();
    return (u.indexOf('SHW') === 0 || u.indexOf('REP') === 0 || s.indexOf('0') === 0 || u.indexOf('MID') === 0) ? 1 : 0;
  }
  function loadFlag(loadId) { return (loadId == null || loadId === '') ? 'No' : 'Yes'; }

  function otWhere(c) {
    return ' WHERE ' + WR.sqlName(c.lineStatus) + ' IN (' + OT_LINE_STATUS.map(WR.sqlText).join(', ') + ')' +
      ' AND ' + WR.sqlName(c.orderClass) + ' IN (' + OT_ORDER_CLASS.map(WR.sqlText).join(', ') + ')' +
      ' AND ' + WR.sqlName(c.shipDate) + ' >= ' + WR.sqlText(todayIso());
  }

  function otAttempts() {
    function rec(member, memberNo, date, replen, doc, load, sales, items, lines) {
      return {
        member: member == null ? '' : String(member), memberNo: memberNo, date: dayKey(date),
        replen: replen == null ? '' : String(replen), doc: doc == null ? '' : String(doc), load: load,
        sales: sales == null || sales === '' || !isFinite(Number(sales)) ? null : Number(sales),
        items: num(items), lines: num(lines)
      };
    }
    return [
      { name: 'SQL query', run: function () {
        return resolveSalesColumns().then(function (c) {
          requireKeys(c, OT_KEYS, resolveSalesColumns);
          var n = WR.sqlName;
          var loadSql = 'CASE WHEN ' + n(c.loadId) + ' IS NULL THEN \'No\' WHEN ' + n(c.loadId) + " = '' THEN 'No' ELSE 'Yes' END";
          var dims = [c.member, c.memberNo, c.shipDate, c.replen, c.docStatus].map(n).concat([loadSql]);
          var sql = 'SELECT ' + dims.join(', ') + ', SUM(' + n(c.sales) + '), COUNT(' + n(c.itemId) + '), COUNT(' + n(c.lineNo) + ')' +
            ' FROM ' + SALES + otWhere(c) + ' GROUP BY ' + dims.join(', ');
          return WR.sqlRows(SALES, sql).then(function (rows) {
            return rows.map(function (r) { return rec(r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8]); });
          });
        });
      } },
      { name: 'row-level query', run: function () {
        return resolveSalesColumns().then(function (c) {
          requireKeys(c, OT_KEYS, resolveSalesColumns);
          var fields = OT_KEYS.map(function (k) { return c[k]; }).filter(function (f, i, a) { return a.indexOf(f) === i; });
          var url = '/data/v1/' + SALES + '?fields=' + fields.map(encodeURIComponent).join(',');
          var today = todayIso();
          function filled(v) { return v != null && v !== ''; }
          return WR.withTimeout(domo.get(url)).then(function (rows) {
            if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
            return rows.filter(function (x) {
              var d = dayKey(x[c.shipDate]);
              return OT_LINE_STATUS.indexOf(x[c.lineStatus]) !== -1 && OT_ORDER_CLASS.indexOf(x[c.orderClass]) !== -1 && d && d >= today;
            }).map(function (x) {
              return rec(x[c.member], x[c.memberNo], x[c.shipDate], x[c.replen], x[c.docStatus], loadFlag(x[c.loadId]),
                x[c.sales], filled(x[c.itemId]) ? 1 : 0, filled(x[c.lineNo]) ? 1 : 0);
            });
          });
        });
      } }
    ];
  }

  var OT_MONTH_COLORS = ['#16264a', '#2f6db5', '#1c7c74', '#7a4f9a', '#9a5f0a'];
  function otMonthColor(iso) { return OT_MONTH_COLORS[((+iso.slice(0, 4)) * 12 + (+iso.slice(5, 7)) - 1) % OT_MONTH_COLORS.length]; }
  function tint(hex, amount) {
    var v = parseInt(hex.slice(1), 16);
    return 'rgb(' + [v >> 16, (v >> 8) & 255, v & 255].map(function (ch) {
      return Math.round(255 + (ch - 255) * amount);
    }).join(', ') + ')';
  }

  function createOnTimeTable() {
    var el = {
      filters: document.getElementById('ot-filters'),
      state: document.getElementById('ot-state'),
      table: document.getElementById('ot-table'),
      asOf: document.getElementById('ot-asof')
    };
    if (!el.table) return null;
    var records = null;
    var st = { loaded: false, loading: false, seq: 0 };

    var QUICK = [
      { key: 'replen', label: 'Replenishment Status',
        defaults: ['Active', 'Active Not Replenished', 'Close Out', 'Discontinued', 'Watch'] },
      { key: 'load', label: 'Load Filter', defaults: null, fixed: ['No', 'Yes'] },
      { key: 'doc', label: 'Document Status', defaults: null }
    ];
    var sel = {};
    var minDate = '';
    var dateFilter = F.createDateFilter(F.filterSlot(el.filters), {
      id: 'ot-f-ship', label: 'Header Requested Ship Date', value: '',
      onChange: function (v) { minDate = v; render(); }
    });
    QUICK.forEach(function (q) {
      q.ms = WR.createMultiSelect({
        root: F.filterSlot(el.filters), id: 'ot-f-' + q.key, label: q.label,
        onApply: function (s) { sel[q.key] = s; render(); }
      });
      sel[q.key] = q.defaults ? new Set(q.defaults) : null;
      q.ms.setOptions(q.fixed || q.defaults || []);
      q.ms.setSelection(sel[q.key]);
    });
    function setMinDate(v) { minDate = v || ''; dateFilter.set(minDate); render(); }

    function fillOptions() {
      QUICK.forEach(function (q) {
        if (q.fixed) return;
        var seen = new Set(q.defaults || []);
        records.forEach(function (r) { seen.add(r[q.key]); });
        q.ms.setOptions(Array.from(seen));
      });
      var days = records.map(function (r) { return r.date; }).filter(Boolean).sort();
      dateFilter.setBounds(days[0], days[days.length - 1]);
    }

    function build() {
      var cells = new Map();
      records.forEach(function (r) {
        if (!r.date || (minDate && r.date < minDate)) return;
        for (var i = 0; i < QUICK.length; i++) {
          var s = sel[QUICK[i].key];
          if (s && !s.has(r[QUICK[i].key])) return;
        }
        var key = r.member + '\u0000' + r.date;
        var c = cells.get(key);
        if (!c) { c = { member: r.member, date: r.date, sales: null, lines: 0, items: 0, excluded: 0 }; cells.set(key, c); }
        if (r.sales != null) c.sales = (c.sales || 0) + r.sales;
        c.lines += r.lines;
        c.items += r.items;
        c.excluded += excludedMemberFlag(r.memberNo);
      });
      var members = new Set(), dates = new Set(), kept = new Map();
      var rowT = new Map(), colT = new Map(), grand = { sales: 0, lines: 0 };
      function add(map, k, c) {
        var t = map.get(k);
        if (!t) { t = { sales: 0, lines: 0 }; map.set(k, t); }
        t.sales += c.sales || 0;
        t.lines += c.lines;
      }
      cells.forEach(function (c, key) {
        if (!(c.items > 0) || c.excluded !== 0) return;
        members.add(c.member);
        dates.add(c.date);
        kept.set(key, c);
        add(rowT, c.member, c);
        add(colT, c.date, c);
        grand.sales += c.sales || 0;
        grand.lines += c.lines;
      });
      return {
        members: Array.from(members).sort(function (a, b) {
          if (!a) return 1;
          if (!b) return -1;
          return a.localeCompare(b, 'en', { sensitivity: 'base' });
        }),
        dates: Array.from(dates).sort(),
        cells: kept, rowT: rowT, colT: colT, grand: grand
      };
    }

    function showState(kind, message, detail) {
      el.table.hidden = true;
      el.state.hidden = false;
      el.state.className = 'report-state ' + kind;
      if (kind === 'loading') {
        el.asOf.textContent = '';
        el.state.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Loading on-time orders&hellip;</span>' +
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
    el.state.addEventListener('click', function (e) { if (e.target.closest('[data-retry]')) load(); });

    function render() {
      if (!records) return;
      var pv = build();
      if (!pv.members.length) {
        el.asOf.textContent = '';
        showState('empty', 'No on-time open orders match the current filters.');
        return;
      }
      el.asOf.textContent = pv.members.length + (pv.members.length === 1 ? ' member' : ' members') + ' · ' +
        pv.dates.length + (pv.dates.length === 1 ? ' ship date' : ' ship dates');

      var groups = [];
      pv.dates.forEach(function (d) {
        var last = groups[groups.length - 1];
        if (last && last.key === d.slice(0, 7)) last.dates.push(d);
        else groups.push({ key: d.slice(0, 7), dates: [d], color: otMonthColor(d) });
      });
      var info = {};
      groups.forEach(function (g) { g.dates.forEach(function (d, i) { info[d] = { color: g.color, start: i === 0 }; }); });
      function attrs(d, first) {
        var x = info[d];
        return ' class="mc' + (first ? ' day-start' : ' day-mid') + (x.start && first ? ' month-start' : '') + '"' +
          ' style="--mc: ' + x.color + '; --mt: ' + tint(x.color, 0.07) + '; --mh: ' + tint(x.color, 0.16) + '"';
      }
      function pair(d, v) {
        return '<td' + attrs(d, true) + '>' + (v && v.sales != null ? money.format(v.sales) : '') + '</td>' +
          '<td' + attrs(d, false) + '>' + (v ? whole.format(v.lines) : '') + '</td>';
      }

      var html = '<thead><tr class="month-row"><th scope="col" rowspan="3" class="corner">Parent Member Name</th>';
      groups.forEach(function (g) {
        html += '<th scope="colgroup" colspan="' + (g.dates.length * 2) + '" class="month-head" style="--mc: ' + g.color + '">' +
          esc(monthYear.format(isoDate(g.dates[0]))) + '</th>';
      });
      html += '<th scope="colgroup" colspan="2" rowspan="2" class="total-col day-start">Total</th></tr><tr class="date-row">';
      pv.dates.forEach(function (d) {
        html += '<th scope="colgroup" colspan="2"' + attrs(d, true) + '><span class="th-date">' + esc(longDate.format(isoDate(d))) + '</span></th>';
      });
      html += '</tr><tr class="ot-measure-row">';
      pv.dates.forEach(function (d) {
        html += '<th scope="col"' + attrs(d, true) + '>Sales $</th><th scope="col"' + attrs(d, false) + '>Line Count</th>';
      });
      html += '<th scope="col" class="total-col day-start">Sales $</th><th scope="col" class="total-col day-mid">Line Count</th></tr></thead><tbody>';

      function totals(sales, lines) {
        return '<td class="total-col day-start">' + money.format(sales) + '</td><td class="total-col day-mid">' + whole.format(lines) + '</td>';
      }
      html += '<tr class="total-row"><th scope="row">Total</th>';
      pv.dates.forEach(function (d) { html += pair(d, pv.colT.get(d)); });
      html += totals(pv.grand.sales, pv.grand.lines) + '</tr>';
      pv.members.forEach(function (m) {
        html += '<tr><th scope="row">' + esc(m || '(No member)') + '</th>';
        pv.dates.forEach(function (d) { html += pair(d, pv.cells.get(m + '\u0000' + d)); });
        var t = pv.rowT.get(m);
        html += totals(t.sales, t.lines) + '</tr>';
      });
      el.table.innerHTML = html + '</tbody>';
      el.state.hidden = true;
      el.table.hidden = false;
      var head = el.table.tHead.rows;
      var top = head[0].offsetHeight + head[1].offsetHeight;
      Array.prototype.forEach.call(head[2].cells, function (th) { th.style.top = top + 'px'; });
    }

    function load() {
      var seq = ++st.seq;
      st.loaded = false;
      st.loading = true;
      showState('loading');
      var started = Date.now(), step = '';
      function paint() {
        var p = el.state.querySelector('.state-progress');
        if (p && seq === st.seq) p.textContent = step + ' · ' + Math.floor((Date.now() - started) / 1000) + 's';
      }
      var ticker = setInterval(paint, 1000);
      var run = WR.hasDomo()
        ? WR.runAttempts('On Time Order Tracking', otAttempts(), function (i, total, name) { step = 'Step ' + i + ' of ' + total + ': ' + name; paint(); })
        : Promise.reject(new Error('This report needs Domo data. Open the app in Domo (or run it with domo dev).'));
      run.then(function (rows) {
        if (seq !== st.seq) return;
        records = rows;
        st.loaded = true;
        fillOptions();
        render();
      }).catch(function (err) {
        if (seq !== st.seq) return;
        console.error('On Time Order Tracking: failed to load.', err);
        return (err && err.isColumnCheck ? Promise.resolve(err.message) : WR.explainColumnError(SALES, err)).then(function (detail) {
          if (seq === st.seq) showState('error', 'The table data could not be loaded.', detail);
        });
      }).then(function () { clearInterval(ticker); if (seq === st.seq) st.loading = false; });
    }

    function isChanged() {
      return !!minDate || QUICK.some(function (q) {
        var s = sel[q.key], d = q.defaults;
        if (!d) return !!s;
        return !s || s.size !== d.length || d.some(function (v) { return !s.has(v); });
      });
    }
    function reset() {
      QUICK.forEach(function (q) { sel[q.key] = q.defaults ? new Set(q.defaults) : null; q.ms.setSelection(sel[q.key]); });
      setMinDate('');
    }

    function exportData() {
      if (!records) return null;
      var pv = build();
      var columns = [{ label: 'Parent Member Name', type: 'text' }];
      pv.dates.forEach(function (d) {
        var label = longDate.format(isoDate(d));
        columns.push({ label: label + ' Sales $', type: 'currency' }, { label: label + ' Line Count', type: 'number' });
      });
      columns.push({ label: 'Total Sales $', type: 'currency' }, { label: 'Total Line Count', type: 'number' });
      function vals(get) {
        var out = [];
        pv.dates.forEach(function (d) { var v = get(d); out.push(v && v.sales != null ? v.sales : null, v ? v.lines : null); });
        return out;
      }
      var rows = pv.members.map(function (m) {
        var t = pv.rowT.get(m);
        return [m || '(No member)'].concat(vals(function (d) { return pv.cells.get(m + '\u0000' + d); }), [t.sales, t.lines]);
      });
      if (rows.length) rows.push(['Total'].concat(vals(function (d) { return pv.colT.get(d); }), [pv.grand.sales, pv.grand.lines]));
      return { columns: columns, rows: rows };
    }

    return {
      title: 'On Time Order Tracking Based on Member Ship Date',
      kind: 'table',
      el: el.table,
      exportData: exportData,
      isChanged: isChanged,
      reset: reset,
      ensureLoaded: function () { if (!st.loaded && !st.loading) load(); }
    };
  }

  var onTime = createOnTimeTable();
  if (!onTime) return;
  WR.addExportSource(ROUTE, onTime);
  WR.addResettable(ROUTE, onTime);

  function maybeLoad() { if (!report.hidden && !panel.hidden) onTime.ensureLoaded(); }
  var watch = new MutationObserver(maybeLoad);
  watch.observe(report, { attributes: true, attributeFilter: ['hidden'] });
  watch.observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  maybeLoad();
})();
