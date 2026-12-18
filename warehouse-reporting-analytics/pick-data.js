(function () {
  'use strict';

  var DATASET = 'WarehouseWorkDEV';
  var COL = {
    item: 'ABC Item ID',
    desc: 'Item Description',
    user: 'userid',
    workClass: 'workclassid',
    closed: 'Line Close Date Time',
    cases: 'Cases Processed',
    eaches: 'Eaches Processed',
    pallets: 'Pallets Processed',
    workType: 'Line Work Type'
  };
  var WORK_TYPES = ['Pick'];
  var WORK_CLASSES = ['Conveyor', 'PTL Convey', 'SOCS', 'SOFullPL'];
  var UNIT_FIELD = { Cases: 'cases', Eaches: 'eaches', Pallets: 'pallets' };
  var PAGE_SIZES = [25, 50, 100, 250];

  var esc = WR.esc;
  var whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  var dateTimeFmt = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit'
  });
  var dateFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  var clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
  var textCompare = new Intl.Collator('en-US', { numeric: true, sensitivity: 'base' }).compare;
  var WEEKDAY_ABBR = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function pad(n) { return String(n).padStart(2, '0'); }
  function isoLocal(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseIso(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function dayOnly(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }

  function toTime(v) {
    if (v == null || v === '') return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v));
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    var d = WR.parseTimestamp(v);
    return d && !isNaN(d) ? d : null;
  }
  function hasTime(d) { return d.getHours() || d.getMinutes() || d.getSeconds(); }

  function weekOf(day) { return addDays(day, 1 - (day.getDay() + 6) % 7); }

  var PRESETS = [
    { key: 'today', label: 'Today', range: function (t) { return { from: t, to: t }; } },
    { key: 'yesterday', label: 'Yesterday', range: function (t) { var y = addDays(t, -1); return { from: y, to: y }; } },
    { key: 'last7', label: 'Last 7 days', range: function (t) { return { from: addDays(t, -6), to: t }; } },
    { key: 'last30', label: 'Last 30 days', range: function (t) { return { from: addDays(t, -29), to: t }; } },
    { key: 'month', label: 'This month', range: function (t) { return { from: new Date(t.getFullYear(), t.getMonth(), 1), to: t }; } },
    { key: 'lastMonth', label: 'Last month', range: function (t) {
      return { from: new Date(t.getFullYear(), t.getMonth() - 1, 1), to: new Date(t.getFullYear(), t.getMonth(), 0) };
    } },
    { key: 'all', label: 'All time' }
  ];
  function presetRange(key) {
    if (key === 'all') return { from: '', to: '', all: true };
    var t = dayOnly(new Date());
    var r = PRESETS.filter(function (p) { return p.key === key; })[0].range(t);
    return { from: isoLocal(r.from), to: isoLocal(r.to) };
  }

  function currentUnit() {
    var checked = document.querySelector('input[name="epr-unit"]:checked');
    return checked && UNIT_FIELD[checked.value] ? checked.value : 'Cases';
  }

  function num(v) {
    if (v == null || v === '') return 0;
    var n = Number(v);
    return isFinite(n) ? n : 0;
  }
  function text(v) { return v == null ? '' : String(v); }

  var baseWhere =
    WR.sqlName(COL.workType) + ' IN (' + WORK_TYPES.map(WR.sqlText).join(', ') + ') AND ' +
    WR.sqlName(COL.workClass) + ' IN (' + WORK_CLASSES.map(WR.sqlText).join(', ') + ')';

  function rangeWhere(range) {
    var end = isoLocal(addDays(parseIso(range.to), 1));
    return 'WHERE ' + baseWhere + ' ' +
      'AND ' + WR.sqlName(COL.closed) + ' >= ' + WR.sqlText(range.from) + ' ' +
      'AND ' + WR.sqlName(COL.closed) + ' < ' + WR.sqlText(end) + ' ';
  }

  function regroup(rows, keyOf, merge) {
    var groups = new Map();
    rows.forEach(function (r) {
      var k = keyOf(r);
      var g = groups.get(k);
      if (g) merge(g, r); else groups.set(k, r);
    });
    return Array.from(groups.values());
  }

  function fetchRowLevel(fields, range) {
    var url = '/data/v1/' + DATASET + '?fields=' + fields.concat([COL.workType]).map(encodeURIComponent).join(',');
    var fromMs = parseIso(range.from).getTime();
    var endMs = addDays(parseIso(range.to), 1).getTime();
    return WR.withTimeout(domo.get(url)).then(function (rows) {
      if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
      return rows.filter(function (row) {
        if (WORK_TYPES.indexOf(row[COL.workType]) === -1 || WORK_CLASSES.indexOf(row[COL.workClass]) === -1) return false;
        var t = toTime(row[COL.closed]);
        return t && t.getTime() >= fromMs && t.getTime() < endMs;
      });
    });
  }

  function createPickTable(cfg) {
    var root = cfg.root;
    var p = cfg.prefix;
    var dataset = cfg.dataset || DATASET;
    var noun = cfg.noun || 'pick results';
    var presetKeys = cfg.presets || ['today', 'yesterday', 'last7', 'month', 'lastMonth'];
    var presets = PRESETS.filter(function (pr) { return presetKeys.indexOf(pr.key) !== -1; });
    var defaultPreset = cfg.noRange ? 'all' : (cfg.defaultPreset || 'month');
    var state = {
      range: presetRange(defaultPreset),
      preset: defaultPreset,
      rows: null,
      view: [],
      loading: false,
      loadedAt: null,
      loadSeq: 0,
      search: '',
      sortKey: cfg.defaultSort.key,
      sortDir: cfg.defaultSort.dir,
      page: 0,
      pageSize: 50,
      dropSel: {}
    };
    function col(key) { return cfg.columns.filter(function (c) { return c.key === key; })[0]; }
    function label(c) { return typeof c.label === 'function' ? c.label(currentUnit()) : c.label; }

    root.innerHTML =
      '<div class="pd-toolbar">' +
        '<div class="pd-range" role="group" aria-labelledby="' + p + '-range-label"' + (cfg.noRange ? ' hidden' : '') + '>' +
          '<span class="qf-label" id="' + p + '-range-label">' + esc(cfg.rangeLabel) + '</span>' +
          '<div class="pd-range-row">' +
            '<label class="pd-date"><span>From</span><input type="date" data-role="from" /></label>' +
            '<label class="pd-date"><span>To</span><input type="date" data-role="to" /></label>' +
            '<div class="pd-presets" role="group" aria-label="Quick date ranges">' +
              presets.map(function (pr) {
                return '<button type="button" class="pd-preset" data-preset="' + pr.key + '">' + esc(pr.label) + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="pd-search"' + (cfg.noSearch ? ' hidden' : '') + '>' +
          '<label class="qf-label" for="' + p + '-search">Search</label>' +
          '<input type="search" id="' + p + '-search" placeholder="' + esc(cfg.searchPlaceholder) + '&hellip;" autocomplete="off" />' +
        '</div>' +
      '</div>' +
      '<div class="pd-summary">' +
        '<span class="pd-count" aria-live="polite"></span>' +
        '<span class="pd-summary-right"><span class="as-of"></span></span>' +
      '</div>' +
      '<div class="report-state" role="status" hidden></div>' +
      '<div class="table-wrap pd-wrap" tabindex="0" role="region" aria-labelledby="' + cfg.regionLabelId + '" hidden>' +
        '<table class="pivot pd-table"><thead><tr></tr></thead><tbody></tbody><tfoot hidden></tfoot></table>' +
      '</div>' +
      '<div class="pd-pager" hidden>' +
        '<label class="pd-page-size">Rows per page ' +
          '<select>' + PAGE_SIZES.map(function (n) {
            return '<option value="' + n + '"' + (n === state.pageSize ? ' selected' : '') + '>' + n + '</option>';
          }).join('') + '</select></label>' +
        '<span class="pd-page-info" aria-live="polite"></span>' +
        '<div class="pd-page-btns">' +
          '<button type="button" class="btn-ghost pd-page-btn" data-page="first" aria-label="First page">&laquo;</button>' +
          '<button type="button" class="btn-ghost pd-page-btn" data-page="prev">Previous</button>' +
          '<button type="button" class="btn-ghost pd-page-btn" data-page="next">Next</button>' +
          '<button type="button" class="btn-ghost pd-page-btn" data-page="last" aria-label="Last page">&raquo;</button>' +
        '</div>' +
      '</div>';

    var el = {
      from: root.querySelector('[data-role="from"]'),
      to: root.querySelector('[data-role="to"]'),
      presets: root.querySelector('.pd-presets'),
      search: root.querySelector('.pd-search input'),
      count: root.querySelector('.pd-count'),
      asOf: root.querySelector('.pd-summary .as-of'),
      state: root.querySelector('.report-state'),
      wrap: root.querySelector('.pd-wrap'),
      headRow: root.querySelector('thead tr'),
      body: root.querySelector('tbody'),
      foot: root.querySelector('tfoot'),
      pager: root.querySelector('.pd-pager'),
      pageSize: root.querySelector('.pd-page-size select'),
      pageInfo: root.querySelector('.pd-page-info')
    };

    var dropdowns = (cfg.dropdowns || []).map(function (d) {
      var holder = document.createElement('div');
      (cfg.dropdownRoot || root.querySelector('.pd-toolbar')).appendChild(holder);
      state.dropSel[d.key] = null;
      return {
        key: d.key,
        value: d.value || function (r) { return r[d.key] == null ? '' : String(r[d.key]); },
        ms: WR.createMultiSelect({
          root: holder,
          id: p + '-dd-' + d.key,
          label: d.label,
          format: d.format,
          descending: d.descending,
          onApply: function (sel) { state.dropSel[d.key] = sel; fillDropdowns(); render(false); }
        })
      };
    });
    function dropdownsActive() { return dropdowns.some(function (d) { return state.dropSel[d.key]; }); }
    function fillDropdowns() {
      if (!state.rows) return;
      dropdowns.forEach(function (d) {
        var others = dropdowns.filter(function (o) { return o !== d && state.dropSel[o.key]; });
        var seen = new Set(), every = new Set();
        state.rows.forEach(function (r) {
          var v = d.value(r);
          every.add(v);
          for (var i = 0; i < others.length; i++) {
            if (!state.dropSel[others[i].key].has(others[i].value(r))) return;
          }
          if (cfg.rowFilter && !cfg.rowFilter(r)) return;
          seen.add(v);
        });
        d.ms.setOptions(Array.from(seen), Array.from(every));
      });
    }

    function buildView() {
      var q = state.search.trim().toLowerCase();
      var active = dropdowns.filter(function (d) { return state.dropSel[d.key]; });
      var rows = state.rows.filter(function (r) {
        for (var i = 0; i < active.length; i++) {
          if (!state.dropSel[active[i].key].has(active[i].value(r))) return false;
        }
        if (cfg.rowFilter && !cfg.rowFilter(r)) return false;
        return !q || cfg.search(r).toLowerCase().indexOf(q) !== -1;
      });
      var c = col(state.sortKey);
      var unit = currentUnit();
      var dir = state.sortDir === 'asc' ? 1 : -1;
      rows.sort(function (a, b) {
        var va = c.value(a, unit);
        var vb = c.value(b, unit);
        var r = c.type === 'text' ? textCompare(va, vb) : (va < vb ? -1 : va > vb ? 1 : 0);
        if (r) return r * dir;
        return cfg.tieBreak ? cfg.tieBreak(a, b) : b.sortTie - a.sortTie;
      });
      state.view = cfg.arrange ? cfg.arrange(rows) : rows;
    }
    function pageCount() { return Math.max(1, Math.ceil(state.view.length / state.pageSize)); }

    var frozen = cfg.frozen || 0;
    function frozenClass(i) {
      if (i >= frozen) return '';
      return ' pd-frozen pd-fz-' + i + (i === frozen - 1 ? ' pd-frozen-last' : '');
    }
    function pinColumns() {
      if (!frozen || el.wrap.hidden || !el.wrap.offsetWidth) return;
      var ths = el.headRow.children;
      var left = 0;
      for (var i = 0; i < frozen && i < ths.length; i++) {
        var px = left + 'px';
        el.wrap.querySelectorAll('.pd-fz-' + i).forEach(function (cell) { cell.style.left = px; });
        left += ths[i].getBoundingClientRect().width;
      }
    }
    if (frozen && typeof ResizeObserver === 'function') {
      new ResizeObserver(pinColumns).observe(root.querySelector('.pd-table'));
    }

    function renderHead() {
      el.headRow.innerHTML = cfg.columns.map(function (c, i) {
        var active = c.key === state.sortKey;
        var aria = active ? (state.sortDir === 'asc' ? 'ascending' : 'descending') : 'none';
        var arrow = active ? (state.sortDir === 'asc' ? '&#9650;' : '&#9660;') : '&#8693;';
        return '<th scope="col" class="pd-th pd-t-' + c.type + (active ? ' is-sorted' : '') + (c.headClass ? ' ' + c.headClass : '') +
          frozenClass(i) + '" aria-sort="' + aria + '"' + (c.title ? ' title="' + esc(c.title) + '"' : '') + '>' +
          '<button type="button" class="pd-sort" data-sort="' + c.key + '">' +
            '<span>' + esc(label(c)) + '</span><span class="pd-arrow" aria-hidden="true">' + arrow + '</span>' +
          '</button></th>';
      }).join('');
    }

    function renderBody() {
      var unit = currentUnit();
      var start = state.page * state.pageSize;
      el.body.innerHTML = state.view.slice(start, start + state.pageSize).map(function (r) {
        var cls = cfg.rowClass ? cfg.rowClass(r) : '';
        return '<tr' + (cls ? ' class="' + cls + '"' : '') + '>' + cfg.columns.map(function (c, i) {
          var extra = c.cellClass ? c.cellClass(r) : '';
          return '<td class="pd-t-' + c.type + (c.wide ? ' pd-wide' : '') + (extra ? ' ' + extra : '') + frozenClass(i) + '">' +
            c.display(r, unit) + '</td>';
        }).join('') + '</tr>';
      }).join('');
      renderTotal(unit);
      pinColumns();
    }
    function renderTotal(unit) {
      if (!cfg.totalRow) return;
      var t = cfg.totalRow(state.view);
      el.foot.hidden = !t;
      el.foot.innerHTML = t ? '<tr class="total-row">' + cfg.columns.map(function (c, i) {
        var cell = i === 0 ? 'Total' : t[c.key] === undefined ? '' : c.display(t, unit);
        var extra = i > 0 && c.cellClass && t[c.key] !== undefined ? c.cellClass(t) : '';
        return '<td class="pd-t-' + c.type + (extra ? ' ' + extra : '') + frozenClass(i) + '">' + cell + '</td>';
      }).join('') + '</tr>' : '';
    }

    function rangeText() {
      if (state.range.all) return 'All time';
      var a = parseIso(state.range.from);
      var b = parseIso(state.range.to);
      return state.range.from === state.range.to ? dateFmt.format(a) : dateFmt.format(a) + ' – ' + dateFmt.format(b);
    }

    function renderSummary() {
      var q = state.search.trim();
      el.count.innerHTML =
        '<strong>' + whole.format(state.view.length) + '</strong> row' + (state.view.length === 1 ? '' : 's') +
        (q ? ' matching “' + esc(q) + '”' : '') +
        (cfg.noRange ? '' : ' &middot; ' + esc(rangeText())) +
        ' &middot; ' + cfg.summary(state.view, currentUnit());
      el.asOf.textContent = '';
    }

    function renderPager() {
      var n = state.view.length;
      var pages = pageCount();
      if (state.page > pages - 1) state.page = pages - 1;
      var start = n ? state.page * state.pageSize + 1 : 0;
      var end = Math.min(n, (state.page + 1) * state.pageSize);
      el.pageInfo.textContent = whole.format(start) + '–' + whole.format(end) + ' of ' + whole.format(n) +
        ' · Page ' + (state.page + 1) + ' of ' + pages;
      el.pager.querySelector('[data-page="first"]').disabled = state.page === 0;
      el.pager.querySelector('[data-page="prev"]').disabled = state.page === 0;
      el.pager.querySelector('[data-page="next"]').disabled = state.page >= pages - 1;
      el.pager.querySelector('[data-page="last"]').disabled = state.page >= pages - 1;
      el.pager.hidden = n <= PAGE_SIZES[0];
    }

    function showState(kind, html) {
      el.state.hidden = false;
      el.state.className = 'report-state ' + kind;
      el.state.innerHTML = html;
      el.wrap.hidden = true;
      el.pager.hidden = true;
    }

    function render(keepPage) {
      if (!state.rows) return;
      buildView();
      if (!keepPage) state.page = 0;
      renderHead();
      renderSummary();
      if (!state.view.length) {
        var q = state.search.trim();
        showState('empty', '<span>' + (state.rows.length
          ? (!q ? 'No rows match the selected filters.'
              : dropdownsActive() || cfg.rowFilter ? 'No rows match the selected filters and “' + esc(q) + '”.'
              : 'No rows match “' + esc(q) + '”.')
          : 'No ' + esc(noun) + (state.range.all ? '' : ' in this date range') + (cfg.dataset ? '.' : ' that match the applied filters.')) + '</span>');
        return;
      }
      el.state.hidden = true;
      el.wrap.hidden = false;
      renderBody();
      renderPager();
    }

    function load() {
      var seq = ++state.loadSeq;
      state.loading = true;
      function showLoading() {
        if (seq !== state.loadSeq || !state.loading) return;
        el.count.textContent = '';
        el.asOf.textContent = '';
        showState('loading', '<span class="spinner" aria-hidden="true"></span><span>Loading ' + esc(noun) + '&hellip;</span>' +
          '<span class="state-progress"></span>');
      }
      var loadingTimer = null;
      if (state.rows && !el.wrap.hidden) {
        root.classList.add('is-reloading');
        loadingTimer = setTimeout(showLoading, 400);
      } else {
        showLoading();
      }
      var started = Date.now();
      var step = '';
      function paint() {
        var pg = el.state.querySelector('.state-progress');
        if (pg) pg.textContent = step + ' · ' + Math.floor((Date.now() - started) / 1000) + 's';
      }
      var ticker = setInterval(paint, 1000);
      var run = WR.hasDomo()
        ? WR.runAttempts(cfg.label, cfg.attempts(state.range), function (n, total, name) {
            step = 'Step ' + n + ' of ' + total + ': ' + name; paint();
          })
        : Promise.reject(new Error('This table needs Domo data. Open the app in Domo (or run it with domo dev).'));
      run
        .then(function (rows) {
          if (seq !== state.loadSeq) return;
          state.rows = rows;
          state.loadedAt = new Date();
          fillDropdowns();
          if (cfg.onRows) cfg.onRows(rows);
          render(false);
        })
        .catch(function (err) {
          if (seq !== state.loadSeq) return;
          console.error(cfg.label + ': failed to load.', err);
          return (err && err.isColumnCheck ? Promise.resolve(err.message) : WR.explainColumnError(dataset, err)).then(function (detail) {
            state.rows = null;
            showState('error', '<span>The table data could not be loaded.</span>' +
              '<code class="state-detail">' + esc(detail) + '</code>' +
              '<button type="button" class="btn-ghost" data-retry>Try again</button>');
          });
        })
        .then(function () {
          clearInterval(ticker);
          if (seq === state.loadSeq) {
            state.loading = false;
            clearTimeout(loadingTimer);
            root.classList.remove('is-reloading');
          }
        });
    }

    function exportData() {
      if (!state.rows) return null;
      var unit = currentUnit();
      return {
        columns: cfg.columns.map(function (c) {
          return {
            label: c.exportLabel ? c.exportLabel(unit) : label(c),
            type: c.exportType || (c.type === 'number' ? 'number' : c.type === 'date' ? 'date' : 'text')
          };
        }),
        rows: state.view.map(function (r) {
          return cfg.columns.map(function (c) { return c.type === 'date' ? r[c.key] || null : c.csv(r, unit); });
        }).concat(function () {
          var t = cfg.totalRow && state.view.length ? cfg.totalRow(state.view) : null;
          if (!t) return [];
          return [cfg.columns.map(function (c, i) {
            if (i === 0) return 'Total';
            if (t[c.key] === undefined) return '';
            return c.type === 'date' ? t[c.key] || null : c.csv(t, unit);
          })];
        }())
      };
    }

    function isChanged() {
      return state.search.trim() !== '' || el.search.value.trim() !== '' || state.preset !== defaultPreset || dropdownsActive();
    }
    function reset() {
      clearTimeout(searchTimer);
      var hadFilter = state.search !== '' || el.search.value !== '' || dropdownsActive();
      el.search.value = '';
      state.search = '';
      dropdowns.forEach(function (d) { state.dropSel[d.key] = null; d.ms.setSelection(null); });
      fillDropdowns();
      if (state.preset !== defaultPreset) setRange(presetRange(defaultPreset), defaultPreset);
      else if (hadFilter) render(false);
    }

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
      var same = range.from === state.range.from && range.to === state.range.to && !range.all === !state.range.all;
      state.range = range;
      state.preset = preset;
      syncRangeControls();
      if (!same || !state.rows) load();
    }

    el.presets.addEventListener('click', function (e) {
      var b = e.target.closest('[data-preset]');
      if (!b) return;
      var key = b.getAttribute('data-preset');
      setRange(presetRange(key), key);
    });

    function onDateChange(e) {
      var from = el.from.value;
      var to = el.to.value;
      if (!from || !to) return;
      if (from > to) { if (e.target === el.from) to = from; else from = to; }
      var match = presets.filter(function (pr) {
        var r = presetRange(pr.key);
        return r.from === from && r.to === to;
      })[0];
      setRange({ from: from, to: to }, match ? match.key : null);
    }
    el.from.addEventListener('change', onDateChange);
    el.to.addEventListener('change', onDateChange);

    var searchTimer;
    el.search.addEventListener('input', function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () { state.search = el.search.value; render(false); }, 150);
    });

    el.headRow.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sort]');
      if (!b) return;
      var key = b.getAttribute('data-sort');
      if (state.sortKey === key) state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      else {
        state.sortKey = key;
        var t = col(key).type;
        state.sortDir = t === 'text' || t === 'weekday' ? 'asc' : 'desc';
      }
      render(false);
      var again = el.headRow.querySelector('[data-sort="' + key + '"]');
      if (again) again.focus();
    });

    el.pager.addEventListener('click', function (e) {
      var b = e.target.closest('[data-page]');
      if (!b || b.disabled) return;
      var act = b.getAttribute('data-page');
      var last = pageCount() - 1;
      state.page = act === 'first' ? 0 : act === 'prev' ? Math.max(0, state.page - 1)
        : act === 'next' ? Math.min(last, state.page + 1) : last;
      renderBody();
      renderPager();
      el.wrap.scrollTop = 0;
    });
    el.pageSize.addEventListener('change', function () {
      state.pageSize = Number(el.pageSize.value);
      state.page = 0;
      renderBody();
      renderPager();
    });

    el.state.addEventListener('click', function (e) {
      if (e.target.closest('[data-retry]')) load();
    });

    if (cfg.unitAware) {
      var unitSwitch = document.getElementById('epr-unit');
      if (unitSwitch) unitSwitch.addEventListener('change', function (e) {
        if (e.target.name === 'epr-unit') render(true);
      });
    }

    syncRangeControls();
    var api = {
      title: cfg.label,
      kind: 'table',
      el: root,
      exportData: exportData,
      isChanged: isChanged,
      reset: reset,
      ensureLoaded: function () { if (!state.rows && !state.loading) load(); },
      reload: function () { load(); },
      refresh: function () { fillDropdowns(); render(false); }
    };
    if (cfg.route) {
      WR.addExportSource(cfg.route, api);
      WR.addResettable(cfg.route, api);
    }
    if (cfg.autoLoad !== false) instances.push(api);
    return api;
  }
  var instances = [];

  function textCol(key, labelText, opts) {
    return Object.assign({
      key: key, label: labelText, type: 'text',
      value: function (r) { return r[key]; },
      display: function (r) { return r[key] === '' ? '<span class="pd-blank">(blank)</span>' : esc(r[key]); },
      csv: function (r) { return r[key]; }
    }, opts || {});
  }
  function dateCol(key, labelText, withTime) {
    return {
      key: key, label: labelText, type: 'date', exportType: withTime ? 'datetime' : 'date',
      value: function (r) { return r[key] ? r[key].getTime() : -Infinity; },
      display: function (r) {
        var d = r[key];
        if (!d) return '<span class="pd-blank">(blank)</span>';
        return esc((withTime && hasTime(d) ? dateTimeFmt : dateFmt).format(d));
      },
      csv: function (r) {
        var d = r[key];
        if (!d) return '';
        return withTime && hasTime(d) ? isoLocal(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) : isoLocal(d);
      }
    };
  }

  (function () {
    var root = document.querySelector('[data-table="pick-data"]');
    if (!root) return;

    function makeRow(item, desc, user, workClass, closed, cases, eaches, pallets) {
      var t = toTime(closed);
      return {
        item: text(item), desc: text(desc), user: text(user), workClass: text(workClass),
        closed: t, sortTie: t ? t.getTime() : -Infinity,
        cases: num(cases), eaches: num(eaches), pallets: num(pallets)
      };
    }
    function qty(r, unit) { return r[UNIT_FIELD[unit]]; }

    var groupCols = [COL.item, COL.desc, COL.user, COL.workClass, COL.closed].map(WR.sqlName).join(', ');

    createPickTable({
      root: root,
      prefix: 'pd',
      route: '#pick-results',
      noSearch: true,
      dropdowns: [
        { key: 'item', label: 'ABC Item ID' },
        { key: 'user', label: 'User ID' },
        { key: 'workClass', label: 'Work Class ID' },
        {
          key: 'closed', label: 'Line Close Date Time', descending: true,
          value: function (r) { return r.closed ? isoLocal(r.closed) : ''; },
          format: function (v) { return dateFmt.format(parseIso(v)); }
        }
      ],
      dropdownRoot: document.getElementById('epr-data-filters'),
      rangeLabel: 'Line Close Date',
      label: 'Employee Pick Results Data',
      regionLabelId: 'epr-sec-data-title',
      unitAware: true,
      defaultSort: { key: 'closed', dir: 'desc' },
      columns: [
        textCol('item', 'ABC Item ID'),
        textCol('desc', 'Item Description', { wide: true }),
        textCol('user', 'User ID'),
        textCol('workClass', 'Work Class ID'),
        dateCol('closed', 'Line Close Date Time', true),
        {
          key: 'qty', type: 'number',
          label: 'Quantity Processed',
          exportLabel: function (unit) { return 'Quantity Processed (' + unit + ')'; },
          value: qty,
          display: function (r, unit) { return whole.format(qty(r, unit)); },
          csv: function (r, unit) { return qty(r, unit); }
        }
      ],
      search: function (r) { return [r.item, r.desc, r.user, r.workClass].join('\u0001'); },
      searchPlaceholder: 'Item ID, description, User ID, Work Class ID',
      summary: function (rows, unit) {
        var t = 0;
        rows.forEach(function (r) { t += qty(r, unit); });
        return 'Quantity Processed <strong>' + whole.format(t) + '</strong> ' + esc(unit.toLowerCase());
      },
      attempts: function (range) {
        return [
          { name: 'SQL query', run: function () {
            var sql = 'SELECT ' + groupCols + ', SUM(' + WR.sqlName(COL.cases) + '), SUM(' + WR.sqlName(COL.eaches) +
              '), SUM(' + WR.sqlName(COL.pallets) + ') FROM ' + DATASET + ' ' + rangeWhere(range) + 'GROUP BY ' + groupCols;
            return WR.sqlRows(DATASET, sql).then(function (rows) {
              return rows.map(function (r) { return makeRow(r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7]); });
            });
          } },
          { name: 'row-level query', run: function () {
            var f = [COL.item, COL.desc, COL.user, COL.workClass, COL.closed, COL.cases, COL.eaches, COL.pallets];
            return fetchRowLevel(f, range).then(function (rows) {
              return regroup(
                rows.map(function (x) {
                  return makeRow(x[COL.item], x[COL.desc], x[COL.user], x[COL.workClass], x[COL.closed],
                    x[COL.cases], x[COL.eaches], x[COL.pallets]);
                }),
                function (r) { return [r.item, r.desc, r.user, r.workClass, r.sortTie].join('\u0001'); },
                function (g, r) { g.cases += r.cases; g.eaches += r.eaches; g.pallets += r.pallets; });
            });
          } }
        ];
      }
    });
  })();

  (function () {
    var root = document.querySelector('[data-table="pick-export"]');
    if (!root) return;

    function makeRow(item, user, workClass, closed, cases) {
      var t = toTime(closed);
      var day = t ? dayOnly(t) : null;
      return {
        item: text(item), user: text(user), workClass: text(workClass),
        workDone: t,
        cases: num(cases),
        dow: day ? day.getDay() : -1,
        weekday: day ? WEEKDAY_ABBR[day.getDay()] : '',
        weekOf: day ? weekOf(day) : null,
        sortTie: t ? t.getTime() : -Infinity
      };
    }
    function groupKey(r) { return [r.item, r.user, r.workClass, r.sortTie].join('\u0001'); }
    function mergeCases(g, r) { g.cases += r.cases; }

    var groupCols = [COL.item, COL.user, COL.workClass, COL.closed].map(WR.sqlName).join(', ');

    function weekdayIndex(r) { return r.dow < 0 ? 99 : (r.dow + 6) % 7; }

    createPickTable({
      root: root,
      prefix: 'px',
      route: '#pick-results',
      noSearch: true,
      dropdowns: [
        { key: 'item', label: 'ABC Item ID' },
        { key: 'user', label: 'User ID' },
        { key: 'workClass', label: 'Work Class ID' }
      ],
      dropdownRoot: document.getElementById('epr-export-filters'),
      rangeLabel: 'Work Complete Date Time',
      label: 'Employee Pick Results Export',
      regionLabelId: 'epr-sec-export-title',
      unitAware: false,
      defaultSort: { key: 'workDone', dir: 'desc' },
      columns: [
        textCol('item', 'ABC Item ID'),
        textCol('user', 'userid'),
        textCol('workClass', 'workclassid'),
        dateCol('workDone', 'Work Complete Date Time', true),
        {
          key: 'cases', label: 'Total Cases', type: 'number',
          value: function (r) { return r.cases; },
          display: function (r) { return whole.format(r.cases); },
          csv: function (r) { return r.cases; }
        },
        {
          key: 'weekday', label: 'Weekday', type: 'weekday',
          value: weekdayIndex,
          display: function (r) { return esc(r.weekday); },
          csv: function (r) { return r.weekday; }
        },
        dateCol('weekOf', 'Week of', false)
      ],
      search: function (r) { return [r.item, r.user, r.workClass, r.weekday].join('\u0001'); },
      searchPlaceholder: 'Item ID, userid, workclassid',
      summary: function (rows) {
        var t = 0;
        rows.forEach(function (r) { t += r.cases; });
        return 'Total Cases <strong>' + whole.format(t) + '</strong>';
      },
      attempts: function (range) {
        return [
          { name: 'SQL query', run: function () {
            var sql = 'SELECT ' + groupCols + ', SUM(' + WR.sqlName(COL.cases) + ') ' +
              'FROM ' + DATASET + ' ' + rangeWhere(range) + 'GROUP BY ' + groupCols;
            return WR.sqlRows(DATASET, sql).then(function (rows) {
              return rows.map(function (r) { return makeRow(r[0], r[1], r[2], r[3], r[4]); });
            });
          } },
          { name: 'row-level query', run: function () {
            var f = [COL.item, COL.user, COL.workClass, COL.closed, COL.cases];
            return fetchRowLevel(f, range).then(function (rows) {
              return regroup(rows.map(function (x) {
                return makeRow(x[COL.item], x[COL.user], x[COL.workClass], x[COL.closed], x[COL.cases]);
              }), groupKey, mergeCases);
            });
          } }
        ];
      }
    });
  })();

  WR.createDataTable = createPickTable;
  WR.dataTable = {
    textCol: textCol, dateCol: dateCol, toTime: toTime, num: num, text: text,
    isoLocal: isoLocal, parseIso: parseIso, addDays: addDays, textCompare: textCompare
  };

  var report = document.getElementById('pick-results-report');
  function maybeLoad() {
    if (report.hidden) return;
    instances.forEach(function (t) { t.ensureLoaded(); });
  }
  new MutationObserver(maybeLoad).observe(report, { attributes: true, attributeFilter: ['hidden'] });
  maybeLoad();
})();
