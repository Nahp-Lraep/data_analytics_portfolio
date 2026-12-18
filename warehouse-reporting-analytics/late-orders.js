(function () {
  'use strict';

  var ROUTE = '#late-order-tracking';
  var DATASET = 'SalesOrders';
  var COL = {
    member: 'Parent Member Name',
    memberNo: 'Member Number',
    shipDate: 'Header Requested Ship Date',
    sales: 'Sales Dollars Ordered',
    docStatus: 'Document Status',
    lineStatus: 'Line Status',
    itemId: 'ABC Item ID',
    replen: 'Replenishment Status',
    orderClass: 'Order Class',
    supplier: 'Supplier Name',
    loadId: 'Item Load ID',
    loadStatus: 'Item Load Status'
  };
  var DOC_STATUS = ['Confirmation'];
  var LINE_STATUS = ['Open Order'];
  var DEFAULT_REPLEN = ['Active', 'Active Not Replenished', 'Close Out', 'Watch'];
  var BLANK_LABEL = '(Blank)';
  var NO_MEMBER_LABEL = '(No member)';
  var SEARCH_THRESHOLD = 8;

  function overdueFlag(r, today) {
    return (r.date && r.date < today && r.lineStatus === 'Open Order') ? 'Yes' : 'No';
  }

  function loadFlag(loadId) {
    return (loadId == null || loadId === '') ? 'No' : 'Yes';
  }
  var LOAD_FLAG_SQL = "CASE WHEN `Item Load ID` IS NULL THEN 'No' WHEN `Item Load ID` = '' THEN 'No' ELSE 'Yes' END";

  var FILTERS = [
    { key: 'orderClass', label: 'Order Class', defaults: ['Warehouse'], get: function (r) { return r.orderClass; } },
    { key: 'overdue', label: 'Overdue (Ship Date)', options: ['Yes', 'No'], defaults: ['Yes'], get: overdueFlag },
    { key: 'supplier', label: 'Supplier Name', get: function (r) { return r.supplier; } },
    { key: 'replen', label: 'Replenishment Status', defaults: DEFAULT_REPLEN, get: function (r) { return r.replen; } },
    { key: 'load', label: 'Load', options: ['Yes', 'No'], get: function (r) { return r.load; } },
    { key: 'loadStatus', label: 'Load Status', get: function (r) { return r.loadStatus; } }
  ];

  var state = {
    records: null,
    loading: false,
    loadedAt: null,
    filters: {}
  };
  FILTERS.forEach(function (f) {
    state.filters[f.key] = {
      options: (f.options || f.defaults || []).slice(),
      sel: f.defaults ? new Set(f.defaults) : null
    };
  });

  var el = {
    report: document.getElementById('late-order-report'),
    state: document.getElementById('lot-state'),
    table: document.getElementById('lot-table'),
    asOf: document.getElementById('lot-asof'),
    filters: document.getElementById('lot-filters')
  };

  var money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  var longDate = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  var clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });

  function excludedMemberFlag(memberNo) {
    if (memberNo == null) return 0;
    var s = String(memberNo);
    var u = s.toUpperCase();
    return (u.indexOf('SHW') === 0 || u.indexOf('REP') === 0 || s.indexOf('0') === 0 || u.indexOf('MID') === 0) ? 1 : 0;
  }

  function esc(v) {
    return String(v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function text(v) { return v == null ? '' : String(v); }
  function hasValue(v) { return v != null && String(v).trim() !== ''; }
  function toNumber(v) {
    if (v == null || v === '') return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }
  function isoLocal(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function toIsoDate(v) {
    if (!hasValue(v)) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
    if (m) return m[0];
    var d = new Date(v);
    return isNaN(d) ? null : isoLocal(d);
  }
  function parseIso(iso) {
    var p = iso.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function daysBetween(fromIso, toIso) {
    return Math.round((parseIso(toIso) - parseIso(fromIso)) / 864e5);
  }

  var REQUEST_TIMEOUT_MS = 60000;

  function withTimeout(promise) {
    var timer;
    var timeout = new Promise(function (_, reject) {
      timer = setTimeout(function () {
        var e = new Error('no response from Domo after ' + (REQUEST_TIMEOUT_MS / 1000) + ' seconds');
        e.isTimeout = true;
        reject(e);
      }, REQUEST_TIMEOUT_MS);
    });
    return Promise.race([Promise.resolve(promise), timeout]).then(
      function (v) { clearTimeout(timer); return v; },
      function (err) { clearTimeout(timer); throw err; }
    );
  }

  function describeError(err) {
    if (!err) return 'unknown error';
    if (err.message) return err.message;
    if (err.status) return 'HTTP ' + err.status + (err.statusText ? ' ' + err.statusText : '');
    try { return JSON.stringify(err); } catch (e) { return String(err); }
  }

  function sqlName(col) { return '`' + col.replace(/`/g, '``') + '`'; }
  function sqlText(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }

  function loadViaSql() {
    var groupCols = [COL.member, COL.memberNo, COL.shipDate, COL.replen, COL.orderClass, COL.supplier]
      .map(sqlName)
      .concat([LOAD_FLAG_SQL, sqlName(COL.loadStatus)]);
    var sql =
      'SELECT ' + groupCols.join(', ') + ', ' +
      'SUM(' + sqlName(COL.sales) + ') AS sales_total, ' +
      'COUNT(' + sqlName(COL.itemId) + ') AS item_count ' +
      'FROM ' + DATASET + ' ' +
      'WHERE ' + sqlName(COL.docStatus) + ' IN (' + DOC_STATUS.map(sqlText).join(', ') + ') ' +
      'AND ' + sqlName(COL.lineStatus) + ' IN (' + LINE_STATUS.map(sqlText).join(', ') + ') ' +
      'GROUP BY ' + groupCols.join(', ');
    return withTimeout(domo.post('/sql/v1/' + DATASET, sql, { contentType: 'text/plain' }))
      .then(function (res) {
        if (!res || !Array.isArray(res.rows)) throw new Error('unexpected SQL response (no rows)');
        return res.rows.map(function (r) {
          var count = Number(r[9]);
          return {
            member: text(r[0]),
            memberNo: r[1],
            date: toIsoDate(r[2]),
            replen: text(r[3]),
            orderClass: text(r[4]),
            supplier: text(r[5]),
            load: text(r[6]),
            loadStatus: text(r[7]),
            sales: toNumber(r[8]),
            itemCount: isFinite(count) ? count : 0,
            docStatus: DOC_STATUS[0],
            lineStatus: LINE_STATUS[0]
          };
        });
      });
  }

  function loadViaDataApi() {
    var fields = [COL.member, COL.memberNo, COL.shipDate, COL.replen, COL.orderClass, COL.supplier,
                  COL.loadId, COL.loadStatus, COL.docStatus, COL.lineStatus, COL.sales, COL.itemId];
    var url = '/data/v1/' + DATASET + '?fields=' + fields.map(encodeURIComponent).join(',');
    return withTimeout(domo.get(url)).then(function (rows) {
      if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
      return rows.map(function (row) {
        return {
          member: text(row[COL.member]),
          memberNo: row[COL.memberNo],
          date: toIsoDate(row[COL.shipDate]),
          replen: text(row[COL.replen]),
          orderClass: text(row[COL.orderClass]),
          supplier: text(row[COL.supplier]),
          load: loadFlag(row[COL.loadId]),
          loadStatus: text(row[COL.loadStatus]),
          sales: toNumber(row[COL.sales]),
          itemCount: hasValue(row[COL.itemId]) ? 1 : 0,
          docStatus: text(row[COL.docStatus]),
          lineStatus: text(row[COL.lineStatus])
        };
      });
    });
  }

  function loadRecords(onProgress) {
    if (typeof domo === 'undefined' || typeof domo.get !== 'function') {
      return Promise.reject(new Error('This report needs Domo data. Open the app in Domo (or run it with domo dev).'));
    }
    var attempts = [
      { name: 'SQL query', run: loadViaSql },
      { name: 'row-level query', run: loadViaDataApi }
    ];
    var failures = [];

    function tryAttempt(i) {
      var a = attempts[i];
      var started = performance.now();
      if (onProgress) onProgress(i + 1, attempts.length, a.name);
      return a.run()
        .then(function (records) {
          console.info('Late Order Tracking: ' + a.name + ' returned ' + records.length +
            ' rows in ' + Math.round(performance.now() - started) + ' ms');
          return records;
        })
        .catch(function (e) {
          console.warn('Late Order Tracking: ' + a.name + ' failed.', e);
          failures.push(a.name + ': ' + describeError(e));
          if (e && e.isTimeout || i + 1 >= attempts.length) {
            throw new Error('SalesOrders could not be loaded. ' + failures.join(' | '));
          }
          return tryAttempt(i + 1);
        });
    }
    return tryAttempt(0);
  }

  function passesFixedFilters(r) {
    return DOC_STATUS.indexOf(r.docStatus) !== -1 && LINE_STATUS.indexOf(r.lineStatus) !== -1;
  }

  function passesQuickFilters(r, filterState, today) {
    return FILTERS.every(function (f) {
      var sel = filterState[f.key] && filterState[f.key].sel;
      return !sel || sel.has(f.get(r, today));
    });
  }

  function buildPivot(records, filterState) {
    var today = isoLocal(new Date());
    var cells = new Map();

    records.forEach(function (r) {
      if (!passesFixedFilters(r) || !passesQuickFilters(r, filterState, today) || !r.date) return;
      var key = r.member + '\u0000' + r.date;
      var c = cells.get(key);
      if (!c) {
        c = { member: r.member, date: r.date, itemCount: 0, excluded: 0, pastDue: null };
        cells.set(key, c);
      }
      c.itemCount += r.itemCount;
      c.excluded += excludedMemberFlag(r.memberNo);
      if (r.date < today && r.sales != null) c.pastDue = (c.pastDue || 0) + r.sales;
    });

    var members = new Set();
    var dates = new Set();
    var values = new Map();
    cells.forEach(function (c, key) {
      if (c.itemCount > 0 && c.excluded === 0 && c.pastDue != null) {
        members.add(c.member);
        dates.add(c.date);
        values.set(key, c.pastDue);
      }
    });

    var memberList = Array.from(members).sort(function (a, b) {
      if (!a) return 1;
      if (!b) return -1;
      return a.localeCompare(b, 'en', { sensitivity: 'base' });
    });
    var dateList = Array.from(dates).sort().reverse();

    var rowTotals = new Map();
    var colTotals = new Map();
    var grand = 0;
    values.forEach(function (v, key) {
      var parts = key.split('\u0000');
      rowTotals.set(parts[0], (rowTotals.get(parts[0]) || 0) + v);
      colTotals.set(parts[1], (colTotals.get(parts[1]) || 0) + v);
      grand += v;
    });

    return {
      today: today, members: memberList, dates: dateList, values: values,
      rowTotals: rowTotals, colTotals: colTotals, grand: grand
    };
  }

  function showState(kind, message, detail) {
    el.table.hidden = true;
    el.state.hidden = false;
    el.state.className = 'report-state ' + kind;
    if (kind === 'loading') {
      el.state.innerHTML = '<span class="spinner" aria-hidden="true"></span>' +
        '<span>Loading late orders&hellip;</span>' +
        '<span class="state-progress" id="lot-progress"></span>';
    } else if (kind === 'error') {
      el.state.innerHTML =
        '<span>' + esc(message) + '</span>' +
        (detail ? '<code class="state-detail">' + esc(detail) + '</code>' : '') +
        '<button type="button" class="btn-ghost" data-retry>Try again</button>';
    } else {
      el.state.innerHTML = '<span>' + esc(message) + '</span>';
    }
  }

  var MONTH_COLORS = ['#16264a', '#2f6db5', '#1c7c74', '#7a4f9a', '#9a5f0a'];
  var monthName = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });

  function monthColor(iso) {
    var index = (+iso.slice(0, 4)) * 12 + (+iso.slice(5, 7)) - 1;
    return MONTH_COLORS[index % MONTH_COLORS.length];
  }
  function tint(hex, amount) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgb(' + [n >> 16, (n >> 8) & 255, n & 255].map(function (c) {
      return Math.round(255 + (c - 255) * amount);
    }).join(', ') + ')';
  }

  function monthGroups(dates) {
    var groups = [];
    dates.forEach(function (d) {
      var key = d.slice(0, 7);
      var last = groups[groups.length - 1];
      if (last && last.key === key) last.dates.push(d);
      else groups.push({ key: key, dates: [d], color: monthColor(d) });
    });
    return groups;
  }

  function renderTable(pv) {
    var groups = monthGroups(pv.dates);
    var colInfo = {};
    groups.forEach(function (g) {
      g.dates.forEach(function (d, i) { colInfo[d] = { color: g.color, start: i === 0 }; });
    });
    function monthCellAttrs(d, extraClass) {
      var info = colInfo[d];
      return ' class="mc' + (info.start ? ' month-start' : '') + (extraClass ? ' ' + extraClass : '') + '"' +
        ' style="--mc: ' + info.color + '; --mt: ' + tint(info.color, 0.07) + '; --mh: ' + tint(info.color, 0.16) + '"';
    }

    var html = '<thead><tr class="month-row">' +
      '<th scope="col" rowspan="2" class="corner">Parent Member Name</th>';
    groups.forEach(function (g) {
      html += '<th scope="colgroup" colspan="' + g.dates.length + '" class="month-head" style="--mc: ' + g.color + '">' +
        esc(monthName.format(parseIso(g.dates[0]))) + '</th>';
    });
    html += '<th scope="col" rowspan="2" class="total-col">Total</th></tr><tr class="date-row">';
    pv.dates.forEach(function (d) {
      var late = daysBetween(d, pv.today);
      html += '<th scope="col"' + monthCellAttrs(d) + '><span class="th-date">' + esc(longDate.format(parseIso(d))) + '</span>' +
              '<span class="th-sub">' + late + (late === 1 ? ' day' : ' days') + ' late</span></th>';
    });
    html += '</tr></thead><tbody>';

    html += '<tr class="total-row"><th scope="row">Total</th>';
    pv.dates.forEach(function (d) {
      html += '<td' + monthCellAttrs(d) + '>' + money.format(pv.colTotals.get(d) || 0) + '</td>';
    });
    html += '<td class="total-col">' + money.format(pv.grand) + '</td></tr>';

    pv.members.forEach(function (m) {
      html += '<tr><th scope="row">' + esc(m || NO_MEMBER_LABEL) + '</th>';
      pv.dates.forEach(function (d) {
        var v = pv.values.get(m + '\u0000' + d);
        html += '<td' + monthCellAttrs(d) + '>' + (v == null ? '' : money.format(v)) + '</td>';
      });
      html += '<td class="total-col">' + money.format(pv.rowTotals.get(m) || 0) + '</td></tr>';
    });

    el.table.innerHTML = html + '</tbody>';
    el.state.hidden = true;
    el.table.hidden = false;
  }

  function render() {
    renderFilterLabels();
    if (!state.records) return;
    var pv = buildPivot(state.records, state.filters);
    if (!pv.members.length) {
      el.asOf.textContent = '';
      var emptyFilter = FILTERS.filter(function (f) {
        var s = state.filters[f.key].sel;
        return s && s.size === 0;
      })[0];
      showState('empty', emptyFilter
        ? 'Select at least one ' + emptyFilter.label + ' value to see results.'
        : 'No past-due open orders match the current filters.');
      return;
    }
    el.asOf.textContent = pv.members.length + (pv.members.length === 1 ? ' member' : ' members') +
      ' · ' + pv.dates.length + (pv.dates.length === 1 ? ' ship date' : ' ship dates');
    renderTable(pv);
  }

  function load(force) {
    if (state.loading || (state.records && !force)) { render(); return; }
    state.loading = true;
    el.asOf.textContent = '';
    showState('loading');

    var started = Date.now();
    var step = '';
    function paintProgress() {
      var p = document.getElementById('lot-progress');
      if (p) p.textContent = step + ' · ' + Math.floor((Date.now() - started) / 1000) + 's';
    }
    var ticker = setInterval(paintProgress, 1000);

    loadRecords(function (n, total, name) {
      step = 'Step ' + n + ' of ' + total + ': ' + name;
      paintProgress();
    })
      .then(function (records) {
        state.records = records;
        state.loadedAt = new Date();
        buildFilterOptions();
        render();
      })
      .catch(function (err) {
        console.error('Late Order Tracking: failed to load data.', err);
        showState('error', 'The report data could not be loaded.', describeError(err));
      })
      .then(function () {
        clearInterval(ticker);
        state.loading = false;
      });
  }

  function sortValues(a, b) {
    if (!a) return 1;
    if (!b) return -1;
    return a.localeCompare(b, 'en', { sensitivity: 'base', numeric: true });
  }

  function filterByKey(key) {
    return FILTERS.filter(function (f) { return f.key === key; })[0];
  }

  function isDefault(f) {
    var sel = state.filters[f.key].sel;
    if (!f.defaults) return sel === null;
    return !!sel && sel.size === f.defaults.length &&
      f.defaults.every(function (v) { return sel.has(v); });
  }

  function buildFilterOptions() {
    if (!state.records) return;
    var today = isoLocal(new Date());
    var base = state.records.filter(passesFixedFilters);
    FILTERS.forEach(function (f) {
      if (f.options) return;
      var fs = state.filters[f.key];
      var others = FILTERS.filter(function (g) { return g !== f && state.filters[g.key].sel; });
      var all = new Set(f.defaults || []);
      var seen = new Set(f.defaults || []);
      if (fs.sel) fs.sel.forEach(function (v) { seen.add(v); });
      base.forEach(function (r) {
        var v = f.get(r, today);
        all.add(v);
        for (var i = 0; i < others.length; i++) {
          if (!state.filters[others[i].key].sel.has(others[i].get(r, today))) return;
        }
        seen.add(v);
      });
      fs.all = Array.from(all);
      fs.options = Array.from(seen).sort(sortValues);
    });
    FILTERS.forEach(function (f) { renderFilterOptions(f.key); });
  }

  var chevron = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  function renderFilters() {
    el.filters.innerHTML = FILTERS.map(function (f) {
      var id = 'lot-f-' + f.key;
      return '<div class="quick-filter" data-filter="' + f.key + '">' +
        '<span class="qf-label" id="' + id + '-label">' + esc(f.label) + '</span>' +
        '<button type="button" class="qf-button" aria-haspopup="true" aria-expanded="false" ' +
          'aria-controls="' + id + '-menu" aria-labelledby="' + id + '-label ' + id + '-value">' +
          '<span class="qf-value" id="' + id + '-value"></span>' + chevron +
        '</button>' +
        '<div class="qf-menu" id="' + id + '-menu" hidden>' +
          '<div class="qf-search" hidden><input type="search" placeholder="Search ' + esc(f.label) + '&hellip;" ' +
            'aria-label="Search ' + esc(f.label) + '" /></div>' +
          '<div class="qf-actions">' +
            '<button type="button" data-act="all">Select all</button>' +
            '<button type="button" data-act="none">None</button>' +
            '<button type="button" data-act="reset">Reset</button>' +
          '</div>' +
          '<ul class="qf-options" role="group" aria-labelledby="' + id + '-label"></ul>' +
          '<p class="qf-none" hidden>No matches</p>' +
          '<div class="qf-footer">' +
            '<button type="button" class="btn-text qf-cancel" data-act="cancel">Cancel</button>' +
            '<button type="button" class="btn-apply" data-act="apply">Apply</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');
    FILTERS.forEach(function (f) { renderFilterOptions(f.key); });
    renderFilterLabels();
  }

  function filterRoot(key) {
    return el.filters.querySelector('.quick-filter[data-filter="' + key + '"]');
  }

  function currentChoice(fs) {
    return fs.draft !== undefined ? fs.draft : fs.sel;
  }

  function renderFilterOptions(key) {
    var root = filterRoot(key);
    if (!root) return;
    var fs = state.filters[key];
    var choice = currentChoice(fs);
    root.querySelector('.qf-options').innerHTML = fs.options.map(function (v) {
      var checked = !choice || choice.has(v);
      return '<li><label class="qf-option"><input type="checkbox" value="' + esc(v) + '"' +
        (checked ? ' checked' : '') + ' /><span>' + esc(v || BLANK_LABEL) + '</span></label></li>';
    }).join('');
    var search = root.querySelector('.qf-search');
    search.hidden = fs.options.length <= SEARCH_THRESHOLD;
    applySearch(root);
  }

  function applySearch(root) {
    var input = root.querySelector('.qf-search input');
    var q = input && !root.querySelector('.qf-search').hidden ? input.value.trim().toLowerCase() : '';
    var shown = 0;
    root.querySelectorAll('.qf-options li').forEach(function (li) {
      var match = !q || li.textContent.toLowerCase().indexOf(q) !== -1;
      li.hidden = !match;
      if (match) shown++;
    });
    root.querySelector('.qf-none').hidden = shown > 0;
  }

  function filterLabel(f) {
    var fs = state.filters[f.key];
    if (!fs.sel) return 'All';
    var universe = fs.all || fs.options;
    var sel = universe.filter(function (v) { return fs.sel.has(v); });
    if (!sel.length) return 'None selected';
    if (state.records && sel.length === universe.length) return 'All';
    if (sel.length <= 2) return sel.map(function (v) { return v || BLANK_LABEL; }).join(', ');
    return sel.length + ' selected';
  }

  function renderFilterLabels() {
    FILTERS.forEach(function (f) {
      var root = filterRoot(f.key);
      if (!root) return;
      root.querySelector('.qf-value').textContent = filterLabel(f);
      root.classList.toggle('is-changed', !isDefault(f));
    });
  }

  function normalizeSelection(key, sel) {
    var universe = state.filters[key].all || state.filters[key].options;
    if (sel && universe.length && universe.every(function (v) { return sel.has(v); })) return null;
    return sel;
  }

  function setSelection(key, sel) {
    state.filters[key].sel = normalizeSelection(key, sel);
  }

  function openMenu(root) {
    var key = root.getAttribute('data-filter');
    var fs = state.filters[key];
    closeMenus(root);
    fs.draft = fs.sel ? new Set(fs.sel) : null;
    var search = root.querySelector('.qf-search input');
    if (search) search.value = '';
    renderFilterOptions(key);
    root.querySelector('.qf-menu').hidden = false;
    root.querySelector('.qf-button').setAttribute('aria-expanded', 'true');
    if (!root.querySelector('.qf-search').hidden) search.focus();
  }

  function closeMenus(except) {
    el.filters.querySelectorAll('.quick-filter').forEach(function (root) {
      if (root === except) return;
      var fs = state.filters[root.getAttribute('data-filter')];
      if (fs) fs.draft = undefined;
      root.querySelector('.qf-menu').hidden = true;
      root.querySelector('.qf-button').setAttribute('aria-expanded', 'false');
    });
  }

  function applyMenu(root) {
    var key = root.getAttribute('data-filter');
    var fs = state.filters[key];
    if (fs.draft !== undefined) fs.sel = normalizeSelection(key, fs.draft);
    closeMenus(null);
    buildFilterOptions();
    root.querySelector('.qf-button').focus();
    render();
  }

  el.filters.addEventListener('click', function (e) {
    var root = e.target.closest('.quick-filter');
    if (!root) return;
    var key = root.getAttribute('data-filter');

    if (e.target.closest('.qf-button')) {
      if (root.querySelector('.qf-menu').hidden) openMenu(root);
      else closeMenus(null);
      return;
    }

    var actBtn = e.target.closest('[data-act]');
    if (!actBtn) return;
    var act = actBtn.getAttribute('data-act');
    if (act === 'apply') { applyMenu(root); return; }
    if (act === 'cancel') { closeMenus(null); root.querySelector('.qf-button').focus(); return; }

    var f = filterByKey(key);
    var fs = state.filters[key];
    var visible = Array.from(root.querySelectorAll('.qf-options li:not([hidden]) input'))
      .map(function (i) { return i.value; });
    var choice = currentChoice(fs);
    var sel = choice ? new Set(choice) : new Set(fs.options);
    var searchBox = root.querySelector('.qf-search');
    var searching = !searchBox.hidden && searchBox.querySelector('input').value.trim() !== '';
    if (act === 'all' && !searching) sel = new Set(fs.all || fs.options);
    else if (act === 'all') visible.forEach(function (v) { sel.add(v); });
    else if (act === 'none') visible.forEach(function (v) { sel.delete(v); });
    else sel = f.defaults ? new Set(f.defaults) : null;
    fs.draft = normalizeSelection(key, sel);
    renderFilterOptions(key);
  });

  el.filters.addEventListener('change', function (e) {
    var box = e.target;
    if (box.type !== 'checkbox') return;
    var key = box.closest('.quick-filter').getAttribute('data-filter');
    var fs = state.filters[key];
    var choice = currentChoice(fs);
    var sel = choice ? new Set(choice) : new Set(fs.options);
    if (box.checked) sel.add(box.value); else sel.delete(box.value);
    fs.draft = normalizeSelection(key, sel);
  });

  el.filters.addEventListener('input', function (e) {
    if (e.target.type === 'search') applySearch(e.target.closest('.quick-filter'));
  });

  el.filters.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.target.closest('button')) return;
    var menu = e.target.closest('.qf-menu');
    if (!menu) return;
    e.preventDefault();
    applyMenu(menu.closest('.quick-filter'));
  });

  function resetFilters() {
    closeMenus(null);
    FILTERS.forEach(function (f) {
      state.filters[f.key].sel = f.defaults ? new Set(f.defaults) : null;
    });
    buildFilterOptions();
    FILTERS.forEach(function (f) { renderFilterOptions(f.key); });
    render();
  }

  function exportData() {
    if (!state.records) return null;
    var pv = buildPivot(state.records, state.filters);
    var columns = [{ label: 'Parent Member Name', type: 'text' }]
      .concat(pv.dates.map(function (d) { return { label: longDate.format(parseIso(d)), type: 'currency' }; }))
      .concat([{ label: 'Total', type: 'currency' }]);
    var rows = pv.members.map(function (m) {
      return [m || NO_MEMBER_LABEL]
        .concat(pv.dates.map(function (d) { var v = pv.values.get(m + '\u0000' + d); return v == null ? null : v; }))
        .concat([pv.rowTotals.get(m) || 0]);
    });
    if (rows.length) {
      rows.push(['Total'].concat(pv.dates.map(function (d) { return pv.colTotals.get(d) || 0; }), [pv.grand]));
    }
    return { columns: columns, rows: rows };
  }

  document.addEventListener('click', function (e) {
    if (!e.target.closest('.quick-filter')) closeMenus(null);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = el.filters.querySelector('.qf-menu:not([hidden])');
    if (!open) return;
    var root = open.closest('.quick-filter');
    closeMenus(null);
    root.querySelector('.qf-button').focus();
  });

  el.state.addEventListener('click', function (e) {
    if (e.target.closest('[data-retry]')) load(true);
  });

  var DATASET_ID = 'YOUR-DATASET-ID';

  renderFilters();
  WR.addExportSource(ROUTE, {
    title: 'Past Due Sales by Member', kind: 'table', el: el.table, exportData: exportData
  });
  WR.addResettable(ROUTE, {
    isChanged: function () { return !FILTERS.every(isDefault); },
    reset: resetFilters
  });
  var TAB_KEY = 'warehouseApp.orderTracking.tab';
  var tabList = document.getElementById('lot-tabs');
  var tabs = tabList ? Array.prototype.slice.call(tabList.querySelectorAll('[role="tab"]')) : [];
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
    if (name !== 'late') closeMenus(null);
    try { sessionStorage.setItem(TAB_KEY, name); } catch (e) {  }
    if (changed && !el.report.hidden) window.dispatchEvent(new Event('resize'));
  }
  if (tabs.length) {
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
  }

  WR.showDatasetUpdated('lot-tile-updated', DATASET, DATASET_ID);
  WR.registerReport(ROUTE, {
    main: el.report,
    title: 'Order Tracking',
    onOpen: function () { load(false); },
    onClose: function () { closeMenus(null); }
  });
})();
