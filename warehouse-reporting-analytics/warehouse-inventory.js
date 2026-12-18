(function () {
  'use strict';

  var ROUTE = '#warehouse-inventory';
  var TAB_KEY = 'warehouseApp.warehouseInventory.tab';

  var DATASET_IDS = {
    warehouseinventprod: 'YOUR-DATASET-ID',
    crossfunctional: 'YOUR-DATASET-ID'
  };
  function wiSql(alias, sql) {
    var id = DATASET_IDS[alias];
    return id && WR.cachedSqlRows ? WR.cachedSqlRows(alias, id, sql) : WR.sqlRows(alias, sql);
  }

  var report = document.getElementById('warehouse-inventory-report');
  if (!report) return;
  var tabList = document.getElementById('wi-tabs');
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
    try { sessionStorage.setItem(TAB_KEY, name); } catch (e) {  }
    if (changed && !report.hidden) window.dispatchEvent(new Event('resize'));
    if (luTables) loadLocations();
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

  ['wi-bar', 'lu-bar'].forEach(function (barId) {
    var bar = document.getElementById(barId);
    if (!bar) return;
    var buttons = Array.prototype.slice.call(bar.querySelectorAll('button[data-section]'));
    if (!buttons.length) return;
    function visible() { return !report.hidden && bar.offsetParent !== null; }
    function setCurrent(id) {
      buttons.forEach(function (b) {
        if (b.getAttribute('data-section') === id) b.setAttribute('aria-current', 'true');
        else b.removeAttribute('aria-current');
      });
    }
    var pinnedUntil = 0;
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-section]');
      var target = b && document.getElementById(b.getAttribute('data-section'));
      if (!target) return;
      document.documentElement.style.setProperty('--section-nav-h', bar.offsetHeight + 'px');
      setCurrent(target.id);
      pinnedUntil = Date.now() + 1000;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    function update() {
      if (!visible() || Date.now() < pinnedUntil) return;
      var atBottom = window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) { setCurrent(buttons[buttons.length - 1].getAttribute('data-section')); return; }
      var line = bar.getBoundingClientRect().bottom + 24;
      var current = null;
      buttons.forEach(function (b) {
        var s = document.getElementById(b.getAttribute('data-section'));
        if (s && s.getBoundingClientRect().top <= line) current = s.id;
      });
      setCurrent(current);
    }
    var tick = false;
    window.addEventListener('scroll', function () {
      if (tick) return;
      tick = true;
      requestAnimationFrame(function () { tick = false; update(); });
    }, { passive: true });
  });

  var tables = [];
  var filterBar = createFilterBar(document.getElementById('wi-filters'), {
    defs: ['ABC Item ID', 'Invent Status ID', 'ABC Item Status', 'Replenishment Status', 'Conveyable Flag',
      'Zone ID', 'Additional Zone 1', 'MOD Pick Type', 'Physical Dimensioning', 'Item Name', 'Hazmat',
      'Discontinued & 0 INV', 'Code 4', 'Phantom', 'Code 3', 'Code 1'],
    defaults: { 'Discontinued & 0 INV': ['N'] },
    defaultNotes: {
      'Discontinued & 0 INV': 'Item Information and Item Information Bundles leave out discontinued items with no physical inventory. '
    },
    idPrefix: 'wi-f', barId: 'wi-bar', summaryId: 'wi-filter-summary', toggleId: 'wi-filter-toggle',
    noteId: 'wi-default-note', collapseKey: 'warehouseApp.warehouseInventory.filtersHidden'
  });
  var luBar = createFilterBar(document.getElementById('lu-filters'), {
    defs: ['LocProfileId', 'AdditionalZone1', 'AdditionalZone2', 'AdditionalZone3', 'ZoneId', 'Aisle Location Level'],
    idPrefix: 'lu-f', barId: 'lu-bar', summaryId: 'lu-filter-summary', toggleId: 'lu-filter-toggle',
    collapseKey: 'warehouseApp.locationUtilization.filtersHidden'
  });
  var itemSales = createItemSalesTable(filterBar);
  if (itemSales) tables.push(itemSales);
  var mods = createModsTable(filterBar);
  if (mods) tables.push(mods);
  var itemInfo = createItemInfoTable(filterBar);
  if (itemInfo) tables.push(itemInfo);
  var locInfo = createLocationInfoTable(filterBar);
  if (locInfo) tables.push(locInfo);
  var negInv = createNegativeInvTable(filterBar);
  if (negInv) tables.push(negInv);
  var expiredInv = createExpiredInvTable(filterBar);
  if (expiredInv) tables.push(expiredInv);
  var agingQalost = createAgingQalostTable(filterBar);
  if (agingQalost) tables.push(agingQalost);
  var checkStatus = createCheckStatusTable(filterBar);
  if (checkStatus) tables.push(checkStatus);
  var shelfLife = createShelfLifeTable(filterBar);
  if (shelfLife) tables.push(shelfLife);
  var bundles = createBundlesTable(filterBar);
  if (bundles) tables.push(bundles);
  var agingItems = createAgingItemsTable(filterBar);
  if (agingItems) tables.push(agingItems);
  var eqc = createEqcTable(filterBar);
  if (eqc) tables.push(eqc);

  var LU_COLS = {
    location: { names: ['wMSLocationId', 'wMSLocation'], field: '_loc' },
    lineType: { names: ['Location Line Type'], field: '_line' },
    inBlock: { names: ['InputBlockingCauseId'], field: '_in' },
    outBlock: { names: ['OutputBlockingCauseId'], field: '_out' },
    profile: { names: ['LocProfileId', 'Loc Profile ID'], field: 'LocProfileId' },
    zone1: { names: ['AdditionalZone1', 'Additional Zone 1'], field: 'AdditionalZone1' },
    zone2: { names: ['AdditionalZone2', 'Additional Zone 2'], field: 'AdditionalZone2' },
    zone3: { names: ['AdditionalZone3', 'Additional Zone 3'], field: 'AdditionalZone3' },
    zone: { names: ['ZoneId', 'Zone ID'], field: 'ZoneId' },
    level: { names: ['Aisle Location Level', 'AisleLocationLevel'], field: 'Aisle Location Level' }
  };
  var LU_FILTER_KEYS = ['profile', 'zone1', 'zone2', 'zone3', 'zone', 'level'];
  var luColumnsPromise = null;
  var luShared = null;
  var luTables = [createModUtilizationTable(), createProfileUtilizationTable(), createInactiveInputTable(),
    createZoneUtilizationTable(), createAisleLevelUtilizationTable(),
    createLocationInfoTable(luBar, { table: 'lu-loc', prefix: 'lul', regionLabelId: 'lu-sec-r3-title', missingNoteId: 'lu-loc-missing' })
  ].filter(Boolean);
  function loadLocations() {
    if (report.hidden || currentTab !== 'locations') return;
    luTables.forEach(function (t) {
      if (t.filterSource) { t.filterSource.attach(t.el); t.filterSource.request(); }
      t.ensureLoaded();
    });
  }

  function createFilterBar(rootEl, opts) {
    var DEFS = opts.defs;
    var DEFAULTS = opts.defaults || {};
    var DEFAULT_NOTES = opts.defaultNotes || {};
    var sources = [];
    var note = opts.noteId ? document.getElementById(opts.noteId) : null;
    function val(v) { return v == null ? '' : String(v); }
    function sameSet(a, b) {
      if (!a || !b) return !a && !b;
      if (a.size !== b.size) return false;
      var same = true;
      a.forEach(function (v) { if (!b.has(v)) same = false; });
      return same;
    }

    var filters = DEFS.map(function (col, i) {
      var holder = document.createElement('div');
      if (rootEl) rootEl.appendChild(holder);
      var def = DEFAULTS[col] ? new Set(DEFAULTS[col]) : null;
      var f = { col: col, def: def, sel: def ? new Set(def) : null, holder: holder, defaultMissing: false };
      f.ms = WR.createMultiSelect({
        root: holder,
        id: opts.idPrefix + i,
        label: col,
        defaultSel: def,
        onApply: function (sel) { setSelections([f], function () { return sel; }); }
      });
      if (def) {
        f.ms.setSelection(new Set(def));
        holder.classList.add('has-default');
        var label = holder.querySelector('.qf-label');
        label.innerHTML = '<span class="qf-label-text">' + WR.esc(col) + '</span> <span class="qf-default-tag">Default</span>';
        label.title = col + ' starts as ' + Array.from(def).join(', ') + ' (default)';
      }
      return f;
    });
    var defaultFilters = filters.filter(function (f) { return f.def; });

    var changeQueue = new Set();
    var changesRunning = false;
    function distanceFromView(s) {
      if (!s.el || !s.el.offsetParent) return Infinity;
      var r = s.el.getBoundingClientRect();
      if (r.bottom >= 0 && r.top <= window.innerHeight) return 0;
      return r.top > window.innerHeight ? r.top - window.innerHeight : -r.bottom;
    }
    function startChanges() {
      if (changesRunning || !changeQueue.size) return;
      changesRunning = true;
      requestAnimationFrame(function () { setTimeout(nextChange, 0); });
    }
    function nextChange() {
      if (!changeQueue.size) { changesRunning = false; return; }
      var best = null, bestD = Infinity;
      changeQueue.forEach(function (s) {
        var d = distanceFromView(s);
        if (!best || d < bestD) { best = s; bestD = d; }
      });
      changeQueue.delete(best);
      try { best.onChange(); } catch (e) { console.error('Re-totalling a table failed.', e); }
      setTimeout(nextChange, 0);
    }

    function setSelections(list, pick) {
      var cols = new Set();
      list.forEach(function (f) {
        f.sel = pick(f);
        f.ms.setSelection(f.sel);
        cols.add(f.col);
      });
      queueFill();
      sources.forEach(function (s) {
        var hit = false;
        cols.forEach(function (c) { if (s.cols.has(c)) hit = true; });
        if (hit && s.onChange) changeQueue.add(s);
      });
      startChanges();
      renderNote();
    }

    var COLLAPSE_KEY = opts.collapseKey;
    var bar = document.getElementById(opts.barId);
    var summary = document.getElementById(opts.summaryId);
    var toggle = document.getElementById(opts.toggleId);
    function shown(v) { return v === '' ? '(Blank)' : v; }
    function renderSummary() {
      if (!summary) return;
      var on = filters.filter(function (f) { return f.sel; });
      summary.innerHTML = on.length
        ? '<strong>' + on.length + ' filter' + (on.length === 1 ? '' : 's') + ' on:</strong> ' + on.map(function (f) {
          return WR.esc(f.col) + ' = ' + WR.esc(Array.from(f.sel).map(shown).join(', '));
        }).join('; ')
        : '<strong>No filters on:</strong> all rows are shown';
      summary.title = summary.textContent;
    }
    function setCollapsed(hide) {
      if (!bar || !toggle) return;
      bar.classList.toggle('is-collapsed', hide);
      toggle.setAttribute('aria-expanded', hide ? 'false' : 'true');
      toggle.textContent = hide ? 'Show filters' : 'Hide filters';
      try { sessionStorage.setItem(COLLAPSE_KEY, hide ? '1' : ''); } catch (e) {  }
    }
    if (toggle) {
      toggle.addEventListener('click', function () { setCollapsed(!bar.classList.contains('is-collapsed')); });
      var wasHidden = false;
      try { wasHidden = sessionStorage.getItem(COLLAPSE_KEY) === '1'; } catch (e) {  }
      setCollapsed(wasHidden);
    }

    function listText(f) { return Array.from(f.def).join(', '); }
    function renderNote() {
      renderSummary();
      if (!note || !defaultFilters.length) return;
      var on = defaultFilters.filter(function (f) { return !f.defaultMissing && sameSet(f.sel, f.def); });
      var changed = defaultFilters.filter(function (f) { return !f.defaultMissing && !sameSet(f.sel, f.def); });
      var missing = defaultFilters.filter(function (f) { return f.defaultMissing; });
      var icon = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16l-6 7.5V19l-4 1.5v-8z"/></svg>';
      var html = '';
      if (on.length) {
        html += '<div class="wdn-row is-on">' + icon + '<div class="wdn-text"><strong>Default filter on: ' +
          on.map(function (f) { return WR.esc(f.col) + ' = ' + WR.esc(listText(f)); }).join('; ') + '.</strong> ' +
          (on.length === 1 && DEFAULT_NOTES[on[0].col] ? DEFAULT_NOTES[on[0].col] : '') +
          'Change it in the filter marked <span class="qf-default-tag">Default</span> below.</div>' +
          '<button type="button" class="btn-ghost wdn-btn" data-act="clear">Show all items</button></div>';
      }
      if (changed.length) {
        html += '<div class="wdn-row is-changed">' + icon + '<div class="wdn-text"><strong>Default filter changed:</strong> ' +
          changed.map(function (f) {
            return WR.esc(f.col) + ' is now ' + (f.sel ? WR.esc(Array.from(f.sel).map(function (v) { return v === '' ? '(Blank)' : v; }).join(', ')) : 'All') +
              ' (default: ' + WR.esc(listText(f)) + ')';
          }).join('; ') + '.</div>' +
          '<button type="button" class="btn-ghost wdn-btn" data-act="restore">Restore default</button></div>';
      }
      if (missing.length) {
        html += '<div class="wdn-row is-missing">' + icon + '<div class="wdn-text"><strong>Default filter not applied:</strong> ' +
          missing.map(function (f) { return 'the data has no ' + WR.esc(f.col) + ' value "' + WR.esc(listText(f)) + '"'; }).join('; ') +
          ', so all items are shown.</div></div>';
      }
      note.innerHTML = html;
      note.hidden = !html;
      defaultFilters.forEach(function (f) {
        f.holder.classList.toggle('is-default-on', !f.defaultMissing && sameSet(f.sel, f.def));
      });
    }
    if (note) note.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var list = defaultFilters.filter(function (f) { return !f.defaultMissing; });
      if (b.getAttribute('data-act') === 'clear') setSelections(list, function () { return null; });
      else setSelections(list, function (f) { return new Set(f.def); });
    });

    function checkDefaults(s) {
      defaultFilters.forEach(function (f) {
        if (f.defaultMissing || !s.cols.has(f.col) || !sameSet(f.sel, f.def)) return;
        var found = s.rows.some(function (row) { return f.def.has(val(row[f.col])); });
        if (found) return;
        f.defaultMissing = true;
        f.sel = null;
        f.ms.setSelection(null);
      });
    }

    function passes(src, row, skip) {
      for (var i = 0; i < filters.length; i++) {
        var f = filters[i];
        if (f === skip || !f.sel || !src.cols.has(f.col) || src.post.has(f.col)) continue;
        if (!f.sel.has(val(row[f.col]))) return false;
      }
      return true;
    }

    function setState(f, kind, note) {
      var button = f.holder.querySelector('.qf-button');
      var value = f.holder.querySelector('.qf-value');
      button.disabled = kind !== 'ready';
      button.title = note || '';
      f.holder.classList.toggle('is-unavailable', kind === 'unavailable');
      if (kind === 'loading') value.textContent = 'Loading…';
      else if (kind === 'unavailable') value.textContent = 'Not in this data';
    }

    function fillOptions() {
      var seen = filters.map(function () { return new Set(); });
      var every = filters.map(function () { return new Set(); });
      var has = filters.map(function () { return false; });
      sources.forEach(function (s) {
        if (!s.rows) return;
        var idx = [];
        filters.forEach(function (f, i) { if (s.cols.has(f.col)) { idx.push(i); has[i] = true; } });
        if (!idx.length) return;
        var active = idx.filter(function (i) { return filters[i].sel && !s.post.has(filters[i].col); });
        var rows = s.rows;
        for (var r = 0; r < rows.length; r++) {
          var row = rows[r], fails = 0, failed = -1;
          for (var a = 0; a < active.length && fails < 2; a++) {
            var fa = filters[active[a]];
            if (!fa.sel.has(val(row[fa.col]))) { fails++; failed = active[a]; }
          }
          for (var k = 0; k < idx.length; k++) {
            var i = idx[k], v = val(row[filters[i].col]);
            every[i].add(v);
            if (fails === 0 || (fails === 1 && failed === i)) seen[i].add(v);
          }
        }
      });
      var pending = sources.some(function (s) { return s.requested && !s.settled; });
      filters.forEach(function (f, i) {
        if (!has[i]) {
          setState(f, pending ? 'loading' : 'unavailable',
            pending ? '' : 'No table on this tab has a "' + f.col + '" column in its dataset.');
          return;
        }
        f.ms.setOptions(Array.from(seen[i]), Array.from(every[i]));
        setState(f, 'ready');
      });
    }
    var fillQueued = false;
    function queueFill() {
      if (fillQueued) return;
      fillQueued = true;
      setTimeout(function () { fillQueued = false; fillOptions(); }, 0);
    }

    function startSel(f) { return f.def && !f.defaultMissing ? new Set(f.def) : null; }
    WR.addResettable(ROUTE, {
      isChanged: function () { return filters.some(function (f) { return !sameSet(f.sel, startSel(f)); }); },
      reset: function () { setSelections(filters, startSel); }
    });

    filters.forEach(function (f) { setState(f, 'loading'); });
    renderNote();

    return {
      columns: function () { return DEFS.slice(); },
      addSource: function () {
        var s = { cols: new Set(), post: new Set(), rows: null, settled: false, requested: false, onChange: null, el: null };
        sources.push(s);
        return {
          request: function () { s.requested = true; },
          isSettled: function () { return s.settled; },
          attach: function (el) { s.el = el; },
          setColumns: function (cols, post) { s.cols = new Set(cols); s.post = new Set(post || []); },
          setRows: function (rows) { s.rows = rows; s.settled = true; s.requested = true; checkDefaults(s); queueFill(); renderNote(); },
          failed: function () { s.settled = true; s.requested = true; queueFill(); },
          onChange: function (fn) { s.onChange = fn; },
          filter: function (rows) { return rows.filter(function (row) { return passes(s, row, null); }); },
          postFilter: function (rows, get) {
            var active = filters.filter(function (f) { return f.sel && s.post.has(f.col); });
            if (!active.length) return rows;
            return rows.filter(function (row) {
              return active.every(function (f) { return f.sel.has(val(get(row, f.col))); });
            });
          }
        };
      }
    };
  }

  WR.registerReport(ROUTE, {
    main: report,
    title: 'Warehouse Inventory',
    onOpen: loadNear
  });

  var BACKGROUND_AT_ONCE = 2;
  var BACKGROUND_AFTER_MS = 4000;
  var started = new Map();
  function load(t) {
    if (started.has(t)) return;
    started.set(t, Date.now());
    if (t.filterSource) t.filterSource.request();
    t.ensureLoaded();
  }
  function settled(t) {
    return !t.filterSource || t.filterSource.isSettled() || Date.now() - started.get(t) > 90000;
  }
  var backgroundTimer = null;
  function backgroundLoad(eager, rest, openedAt) {
    clearTimeout(backgroundTimer);
    if (report.hidden) return;
    var waiting = rest.filter(function (t) { return !started.has(t); });
    if (!waiting.length) return;
    var eagerDone = eager.every(settled) || Date.now() - openedAt > BACKGROUND_AFTER_MS;
    if (eagerDone) {
      var busy = rest.filter(function (t) { return started.has(t) && !settled(t); }).length;
      while (busy < BACKGROUND_AT_ONCE && waiting.length) { load(waiting.shift()); busy++; }
    }
    backgroundTimer = setTimeout(function () { backgroundLoad(eager, rest, openedAt); }, 250);
  }
  var nearObserver = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(function (entries) {
        if (report.hidden) return;
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var t = tables.filter(function (x) { return x.el === e.target; })[0];
          if (t) load(t);
          nearObserver.unobserve(e.target);
        });
      }, { rootMargin: '100% 0px' })
    : null;
  var observing = false;
  function loadNear() {
    loadLocations();
    var EAGER = [itemSales, mods, itemInfo].filter(Boolean);
    tables.forEach(function (t) { if (t.filterSource) t.filterSource.attach(t.el); });
    EAGER.forEach(load);
    var rest = tables.filter(function (t) { return EAGER.indexOf(t) === -1; });
    if (!nearObserver) { rest.forEach(load); return; }
    if (!observing) {
      observing = true;
      rest.forEach(function (t) { nearObserver.observe(t.el); });
    }
    backgroundLoad(EAGER, rest, Date.now());
  }

  function createItemSalesTable(filterBar) {
    var root = report.querySelector('[data-table="wi-item-sales"]');
    if (!root || !WR.createDataTable || !WR.tableSource) return null;

    var T = WR.dataTable;
    var S = WR.tableSource;
    var DATASET = 'crossfunctional';

    var COL = {
      item: 'ABC Item ID',
      desc: 'Item Description',
      supplier: 'Supplier Name',
      conveyable: 'Conveyable Flag',
      onHand: 'On Hand Units',
      orderClass: 'Order Class',
      lineType: 'Line Type',
      site: 'Site ID',
      lineStatus: 'Line Status',
      orderStatus: 'Order Status',
      shipDate: 'Requested Ship Date',
      deliveryDate: 'Requested Delivery Date',
      orderedQty: 'Ordered Quantity',
      palletQty: 'Pallet Quantity',
      invoiceDate: 'Invoice Date',
      invoicedQty: 'Invoiced Quantity',
      forecastDate: 'Forecast Date',
      forecastUnits: 'Forecast Units',
      cost: 'WH ABC Cost',
      loadId: 'Item Load ID',
      loadStatus: 'Item Load Status',
      invoiceId: 'ABC Invoice ID'
    };
    var FIELDS = Object.keys(COL).map(function (k) { return COL[k]; });

    var DIST_COL = 'Distribution Source';
    var DIST_VALUES = ['ABC WH and Supplier Direct', 'ABC WHSE'];
    var DIST_WHERE = ' WHERE ' + WR.sqlName(DIST_COL) + ' IN (' + DIST_VALUES.map(WR.sqlText).join(', ') + ')';

    function toNum(v) { return v == null || v === '' || !isFinite(Number(v)) ? null : Number(v); }
    function isNull(v) { return v == null || v === ''; }
    function is(v, text) { return v != null && String(v).trim().toLowerCase() === text.toLowerCase(); }
    function time(d) { return d ? d.getTime() : null; }
    function freeTextWithoutItem(x) {
      var inv = x[COL.invoiceId];
      var item = x[COL.item];
      return inv != null && String(inv).toUpperCase().indexOf('FIT') === 0 &&
        (item == null || String(item).trim() === '');
    }

    function dateLimits() {
      var now = new Date();
      var Y = now.getFullYear(), M = now.getMonth();
      var today = new Date(Y, M, now.getDate());
      return {
        today: today.getTime(),
        plus10: T.addDays(today, 10).getTime(),
        plus45: T.addDays(today, 45).getTime(),
        lastDayOfMonth: new Date(Y, M + 1, 0).getTime(),
        thisMonth: new Date(Y, M, 1).getTime(),
        nextMonth: new Date(Y, M + 1, 1).getTime(),
        monthAfterNext: new Date(Y, M + 2, 1).getTime(),
        lastMonth: new Date(Y, M - 1, 1).getTime(),
        l12Start: new Date(Y, M - 12, 1).getTime(),
        n12End: new Date(new Date(Y, M + 15, 1).getFullYear(), new Date(Y, M + 12, 1).getMonth(), 1).getTime()
      };
    }

    function add(acc, v) { if (v != null) { acc.s += v; acc.n += 1; } }
    function total(acc) { return acc.n ? acc.s : null; }
    function avg(acc) { return acc.n ? acc.s / acc.n : null; }
    var MEASURES = ['onHand', 'onHandWh', 'cost', 'so10', 'so45', 'poThis', 'poNext',
      'salesMtd', 'fcMtd', 'salesLm', 'fcNm', 'salesL12', 'fcN12',
      'so45All', 'salesL12Lp', 'salesLmXp', 'soPallets',
      'l12Mod', 'thisInvMod', 'thisInv'];
    var AVERAGED = { onHand: true, onHandWh: true, cost: true };

    function mod(q, p) { return q == null || p == null || p === 0 ? null : q % p; }
    function belowPallet(q, p) { return q == null || p == null ? 0 : q < p ? q : mod(q, p); }
    function scaled(a, num, den) { return a == null || num == null || den == null || den === 0 ? null : a * (num / den); }

    var DIM_COLS = [COL.item, COL.desc, COL.supplier, COL.conveyable];
    function newPartial(dims, filterVals) {
      var p = { dims: dims, acc: {} };
      MEASURES.forEach(function (m) { p.acc[m] = { s: 0, n: 0 }; });
      Object.keys(filterVals).forEach(function (c) { p[c] = filterVals[c]; });
      return p;
    }

    function finalize(partials) {
      var groups = new Map();
      partials.forEach(function (p) {
        var key = JSON.stringify(p.dims);
        var g = groups.get(key);
        if (!g) {
          g = { dims: p.dims, acc: {} };
          MEASURES.forEach(function (m) { g.acc[m] = { s: 0, n: 0 }; });
          groups.set(key, g);
        }
        MEASURES.forEach(function (m) { g.acc[m].s += p.acc[m].s; g.acc[m].n += p.acc[m].n; });
      });
      return Array.from(groups.values()).map(function (g) {
        var d = g.dims;
        var r = { item: d[0], desc: d[1], supplier: d[2], past: d[3], conveyable: d[4], sortTie: 0 };
        MEASURES.forEach(function (m) { r[m] = AVERAGED[m] ? avg(g.acc[m]) : total(g.acc[m]); });
        r.fcN12Lp = scaled(r.fcN12, r.l12Mod, r.salesL12);
        r.fcNmLp = scaled(r.fcNm, r.l12Mod, r.salesL12);
        r.fcThisLp = scaled(r.fcMtd, r.thisInvMod, r.thisInv);
        return r;
      });
    }

    function sqlPartials(filterCols) {
      var n = WR.sqlName, t = WR.sqlText;
      var D = isoLimits();
      var lt = n(COL.lineType), qty = n(COL.orderedQty), pal = n(COL.palletQty), inv = n(COL.invoicedQty);
      var fcu = n(COL.forecastUnits), oh = n(COL.onHand), ship = n(COL.shipDate), deliv = n(COL.deliveryDate);
      var invd = n(COL.invoiceDate), fcd = n(COL.forecastDate);
      function mod(a) { return 'MOD(' + a + ', NULLIF(' + pal + ', 0))'; }
      function below(a, cond) {
        return 'CASE WHEN ' + cond + ' AND ' + a + ' < ' + pal + ' THEN ' + a +
          ' WHEN ' + cond + ' AND ' + a + ' >= ' + pal + ' THEN ' + mod(a) + ' ELSE 0 END';
      }
      function when(cond, value) { return 'CASE WHEN ' + cond + ' THEN ' + value + ' ELSE 0 END'; }
      var SO = lt + ' = ' + t('Sales Order') + ' AND ' + n(COL.site) + ' = ' + t('10') + ' AND ' + n(COL.lineStatus) + ' = ' + t('Open Order');
      var SO10 = SO + ' AND ' + ship + ' <= ' + t(D.plus10);
      var SO45 = SO + ' AND ' + ship + ' <= ' + t(D.plus45);
      var PO = lt + ' = ' + t('Purchase Order') + ' AND ' + n(COL.orderStatus) + ' = ' + t('Open Order') + ' AND ' + n(COL.lineStatus) + ' = ' + t('Open Order');
      var INV = lt + ' = ' + t('Sales Invoice');
      var LM = INV + ' AND ' + invd + ' >= ' + t(D.lastMonth) + ' AND ' + invd + ' < ' + t(D.thisMonth);
      var L12 = INV + ' AND ' + invd + ' >= ' + t(D.l12Start) + ' AND ' + invd + ' < ' + t(D.thisMonth);
      var INV_FC_THIS = INV + ' AND ' + fcd + ' >= ' + t(D.thisMonth) + ' AND ' + fcd + ' < ' + t(D.nextMonth);
      var FC = lt + ' = ' + t('Forecast');
      var exprs = {
        onHand: [oh, true],
        onHandWh: ['CASE WHEN ' + n(COL.orderClass) + ' != ' + t('Direct') + ' THEN ' + oh + ' ELSE 0 END', true],
        cost: [n(COL.cost), true],
        so10: [when(SO10, qty)],
        so45: [below(qty, SO45)],
        poThis: [when(PO + ' AND ' + deliv + ' <= ' + t(D.lastDayOfMonth), qty)],
        poNext: [when(PO + ' AND ' + deliv + ' >= ' + t(D.nextMonth) + ' AND ' + deliv + ' < ' + t(D.monthAfterNext), qty)],
        salesMtd: [when(INV + ' AND ' + invd + ' >= ' + t(D.thisMonth) + ' AND ' + invd + ' <= ' + t(D.today), inv)],
        fcMtd: [when(FC + ' AND ' + fcd + ' >= ' + t(D.thisMonth) + ' AND ' + fcd + ' < ' + t(D.nextMonth), fcu)],
        salesLm: [when(LM, inv)],
        fcNm: [when(FC + ' AND ' + fcd + ' >= ' + t(D.nextMonth) + ' AND ' + fcd + ' < ' + t(D.monthAfterNext), fcu)],
        salesL12: [when(L12, inv)],
        fcN12: [when(FC + ' AND ' + fcd + ' >= ' + t(D.thisMonth) + ' AND ' + fcd + ' < ' + t(D.n12End), fcu)],
        so45All: [when(SO45, qty)],
        salesL12Lp: [below(inv, L12)],
        salesLmXp: [below(inv, LM)],
        soPallets: [when(lt + ' = ' + t('Sales Order') + ' AND ' + n(COL.orderStatus) + ' = ' + t('Open Order'),
          'CASE WHEN IFNULL(' + pal + ', 0) = 0 THEN ' + qty + ' ELSE ' + qty + ' / ' + pal + ' END')],
        l12Mod: [when(L12, mod(inv))],
        thisInvMod: [when(INV_FC_THIS, mod(inv))],
        thisInv: [when(INV_FC_THIS, inv)]
      };
      var past = 'CASE WHEN ' + n(COL.loadId) + ' IS NULL AND ' + n(COL.loadStatus) + ' = ' + t('In Progress') +
        ' AND ' + ship + ' < ' + t(D.today) + " THEN 'True' ELSE 'False' END";
      var extraCols = filterCols.filter(function (c) { return DIM_COLS.indexOf(c) === -1; });
      var groupBy = DIM_COLS.map(n).concat([past], extraCols.map(n));
      var select = groupBy.slice();
      MEASURES.forEach(function (m) {
        select.push('SUM(' + exprs[m][0] + ')');
        if (exprs[m][1]) select.push('COUNT(' + exprs[m][0] + ')');
      });
      var where = DIST_WHERE + ' AND NOT (' + n(COL.invoiceId) + " LIKE 'FIT%' AND IFNULL(" + n(COL.item) + ", '') = '')";
      var sql = 'SELECT ' + select.join(', ') + ' FROM ' + DATASET + where + ' GROUP BY ' + groupBy.join(', ');

      return wiSql(DATASET, sql).then(function (rows) {
        return rows.map(function (v) {
          var dims = [T.text(v[0]), T.text(v[1]), T.text(v[2]), T.text(v[4]), T.text(v[3])];
          var vals = {};
          vals[COL.item] = v[0];
          vals[COL.conveyable] = v[3];
          extraCols.forEach(function (c, i) { vals[c] = v[5 + i]; });
          var p = newPartial(dims, vals);
          var i = 5 + extraCols.length;
          MEASURES.forEach(function (m) {
            var sum = toNum(v[i++]);
            if (exprs[m][1]) {
              var count = toNum(v[i++]) || 0;
              p.acc[m] = { s: sum || 0, n: count };
            } else {
              p.acc[m] = { s: sum || 0, n: sum == null ? 0 : 1 };
            }
          });
          return p;
        });
      });
    }
    function isoLimits() {
      var L = dateLimits();
      var out = {};
      Object.keys(L).forEach(function (k) { out[k] = T.isoLocal(new Date(L[k])); });
      return out;
    }

    function rowPartials(rows, filterCols) {
      var L = dateLimits();
      var groups = new Map();
      rows.forEach(function (x) {
        if (freeTextWithoutItem(x)) return;
        var ship = time(T.toTime(x[COL.shipDate]));
        var delivery = time(T.toTime(x[COL.deliveryDate]));
        var invoiced = time(T.toTime(x[COL.invoiceDate]));
        var forecast = time(T.toTime(x[COL.forecastDate]));
        var ordered = toNum(x[COL.orderedQty]);
        var pallet = toNum(x[COL.palletQty]);
        var invQty = toNum(x[COL.invoicedQty]);
        var fcUnits = toNum(x[COL.forecastUnits]);
        var onHand = toNum(x[COL.onHand]);

        var past = isNull(x[COL.loadId]) && is(x[COL.loadStatus], 'In Progress') &&
          ship != null && L.today > ship ? 'True' : 'False';

        var dims = [T.text(x[COL.item]), T.text(x[COL.desc]), T.text(x[COL.supplier]), past, T.text(x[COL.conveyable])];
        var vals = {};
        filterCols.forEach(function (c) { vals[c] = x[c]; });
        var key = JSON.stringify([dims, filterCols.map(function (c) { return x[c] == null ? null : String(x[c]); })]);
        var g = groups.get(key);
        if (!g) {
          g = newPartial(dims, vals);
          groups.set(key, g);
        }
        var a = g.acc;

        add(a.onHand, onHand);
        add(a.onHandWh, !isNull(x[COL.orderClass]) && !is(x[COL.orderClass], 'Direct') ? onHand : 0);
        add(a.cost, toNum(x[COL.cost]));

        var openSo = is(x[COL.lineType], 'Sales Order') && is(x[COL.site], '10') && is(x[COL.lineStatus], 'Open Order');
        add(a.so10, openSo && ship != null && ship <= L.plus10 ? ordered : 0);
        var within45 = openSo && ship != null && ship <= L.plus45;
        add(a.so45, within45 ? belowPallet(ordered, pallet) : 0);
        add(a.so45All, within45 ? ordered : 0);

        var soOpen = is(x[COL.lineType], 'Sales Order') && is(x[COL.orderStatus], 'Open Order');
        add(a.soPallets, !soOpen ? 0 : (pallet == null || pallet === 0 ? ordered : (ordered == null ? null : ordered / pallet)));

        var openPo = is(x[COL.lineType], 'Purchase Order') && is(x[COL.orderStatus], 'Open Order') && is(x[COL.lineStatus], 'Open Order');
        add(a.poThis, openPo && delivery != null && delivery <= L.lastDayOfMonth ? ordered : 0);
        add(a.poNext, openPo && delivery != null && delivery >= L.nextMonth && delivery < L.monthAfterNext ? ordered : 0);

        var invoice = is(x[COL.lineType], 'Sales Invoice') && invoiced != null;
        add(a.salesMtd, invoice && invoiced >= L.thisMonth && invoiced <= L.today ? invQty : 0);
        var lastMonth = invoice && invoiced >= L.lastMonth && invoiced < L.thisMonth;
        var l12 = invoice && invoiced >= L.l12Start && invoiced < L.thisMonth;
        add(a.salesLm, lastMonth ? invQty : 0);
        add(a.salesL12, l12 ? invQty : 0);
        add(a.salesLmXp, lastMonth ? belowPallet(invQty, pallet) : 0);
        add(a.salesL12Lp, l12 ? belowPallet(invQty, pallet) : 0);
        add(a.l12Mod, l12 ? mod(invQty, pallet) : 0);
        var invThisFcMonth = is(x[COL.lineType], 'Sales Invoice') && forecast != null && forecast >= L.thisMonth && forecast < L.nextMonth;
        add(a.thisInvMod, invThisFcMonth ? mod(invQty, pallet) : 0);
        add(a.thisInv, invThisFcMonth ? invQty : 0);

        var fc = is(x[COL.lineType], 'Forecast') && forecast != null;
        add(a.fcMtd, fc && forecast >= L.thisMonth && forecast < L.nextMonth ? fcUnits : 0);
        add(a.fcNm, fc && forecast >= L.nextMonth && forecast < L.monthAfterNext ? fcUnits : 0);
        add(a.fcN12, fc && forecast >= L.thisMonth && forecast < L.n12End ? fcUnits : 0);
      });
      return Array.from(groups.values());
    }

    var src = filterBar.addSource();
    var partials = null;
    var found = null;

    function resolveFilterColumns() {
      if (found) return Promise.resolve(found);
      var wanted = filterBar.columns();
      return WR.listColumns(DATASET).then(function (cols) {
        return wanted.filter(function (c) { return cols.indexOf(c) !== -1; });
      }, function (err) {
        console.warn(DATASET + ': could not read its columns, so only the filters on table columns are offered.', err);
        return wanted.filter(function (c) { return FIELDS.indexOf(c) !== -1; });
      }).then(function (list) {
        found = list;
        src.setColumns(found);
        return found;
      });
    }
    function loaded(list) {
      partials = list;
      src.setRows(partials);
      return finalize(src.filter(partials));
    }
    function giveUp(err) {
      if (err && (err.isTimeout || err.isFatal)) src.failed();
      throw err;
    }

    var Q = S.qtyFmt;
    var table = WR.createDataTable({
      root: root,
      prefix: 'wis',
      route: ROUTE,
      dataset: DATASET,
      noun: 'items',
      autoLoad: false,
      noRange: true,
      rangeLabel: '',
      frozen: 2,
      label: 'Item Sales Information and Open POs',
      regionLabelId: 'wi-sec-item-sales-title',
      defaultSort: { key: 'item', dir: 'asc' },
      tieBreak: function (a, b) {
        return T.textCompare(a.item, b.item) || T.textCompare(a.desc, b.desc) || T.textCompare(a.supplier, b.supplier) ||
          T.textCompare(a.past, b.past) || T.textCompare(a.conveyable, b.conveyable);
      },
      columns: [
        T.textCol('item', 'ABC Item ID'),
        T.textCol('desc', 'Item Description', { wide: true }),
        T.textCol('supplier', 'Supplier Name'),
        S.numberCol('onHand', 'On Hand Units', Q),
        S.numberCol('onHandWh', 'On Hand Units (Warehouse Only)', Q),
        S.numberCol('so10', 'Open WHS SOs Next 10 Days', Q),
        S.numberCol('so45', 'Open WHS SOs (45 days excluding pallets)', Q),
        S.numberCol('poThis', 'POs This Month', Q),
        S.numberCol('poNext', 'POs Next Month', Q),
        S.numberCol('salesMtd', 'Sales MTD', Q),
        S.numberCol('fcMtd', 'Forecasted Sales MTD', Q),
        S.numberCol('salesLm', 'Sales Last Month', Q),
        S.numberCol('fcNm', 'Forecasted Sales Next Month', Q),
        S.numberCol('salesL12', 'Sales L12M', Q),
        S.numberCol('fcN12', 'Forecast Sales N12M', Q),
        S.numberCol('cost', 'WH ABC Cost', S.money),
        T.textCol('past', 'Past Ship Date?'),
        T.textCol('conveyable', 'Conveyable Flag'),
        S.numberCol('so45All', 'Open WHS SOs Next 45 Days', Q),
        S.numberCol('fcN12Lp', 'Forecasted Sales N12M (less than Pallet)', Q),
        S.numberCol('fcNmLp', 'Forecasted Sales Next Month (less than Pallet)', Q),
        S.numberCol('salesL12Lp', 'Sales L12M (less than Pallet)', Q),
        S.numberCol('salesLmXp', 'Sales Last Month (excluding Pallets)', Q),
        S.numberCol('soPallets', 'Open Sales Order Pallets', Q),
        S.numberCol('fcThisLp', 'This Month Forecast (Less than Pallet)', Q)
      ],
      noSearch: true,
      search: function () { return ''; },
      searchPlaceholder: '',
      summary: function (rows) {
        var items = new Set();
        rows.forEach(function (r) { if (r.item) items.add(r.item); });
        return '<strong>' + Q.format(items.size) + '</strong> item' + (items.size === 1 ? '' : 's');
      },
      attempts: function () {
        if (partials) return [{ name: 'filters', run: function () { return Promise.resolve(finalize(src.filter(partials))); } }];
        function fieldsFor(cols) {
          return FIELDS.concat(cols.filter(function (c) { return FIELDS.indexOf(c) === -1; }));
        }
        return [
          { name: 'grouped SQL query', run: function () {
            return resolveFilterColumns().then(function (cols) {
              return S.checkColumns(DATASET, fieldsFor(cols).concat([DIST_COL])).then(function () {
                return sqlPartials(cols);
              });
            }).then(loaded).catch(giveUp);
          } },
          { name: 'row-level SQL query', run: function () {
            return resolveFilterColumns().then(function (cols) {
              var fields = fieldsFor(cols);
              return wiSql(DATASET, 'SELECT ' + fields.map(WR.sqlName).join(', ') + ' FROM ' + DATASET + DIST_WHERE)
                .then(function (rows) {
                  return loaded(rowPartials(rows.map(function (values) {
                    var o = {};
                    fields.forEach(function (f, i) { o[f] = values[i]; });
                    return o;
                  }), cols));
                });
            }).catch(giveUp);
          } },
          { name: 'row-level download', run: function () {
            return resolveFilterColumns().then(function (cols) {
              var url = '/data/v1/' + DATASET + '?fields=' + fieldsFor(cols).concat([DIST_COL]).map(encodeURIComponent).join(',');
              return WR.withTimeout(domo.get(url)).then(function (rows) {
                if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
                return loaded(rowPartials(rows.filter(function (x) { return DIST_VALUES.indexOf(x[DIST_COL]) !== -1; }), cols));
              });
            }).catch(function (err) { src.failed(); throw err; });
          } }
        ];
      }
    });
    src.onChange(function () { if (partials) table.reload(); });
    table.filterSource = src;
    return table;
  }

  function createModsTable(filterBar) {
    var root = report.querySelector('[data-table="wi-mods"]');
    if (!root || !WR.createDataTable || !WR.tableSource) return null;

    var T = WR.dataTable;
    var S = WR.tableSource;
    var DATASET = 'warehouseinventprod';

    var WANT = {
      item: ['ABC Item ID', 'ItemId'],
      desc: ['Item Description'],
      zone: ['ZoneId'],
      phys: ['PHYSICALINVENT'],
      avail: ['AvailPhysical'],
      conveyable: ['Conveyable Flag'],
      replen: ['Replenishment Status']
    };
    var ZONES = [['mod1', 'MOD1'], ['mod2', 'MOD2'], ['mod3', 'MOD3'], ['mod4', 'MOD4'], ['modmez', 'MODMEZ']];
    var MEASURES = ZONES.map(function (z) { return z[0]; }).concat(['modAll', 'phys', 'avail']);
    var REPLEN = ['Active', 'Active Not Replenished', 'Close Out', 'Discontinued', 'Launch', 'New',
      'Special Order', 'Vendor Stockout', 'Watch'];

    function toNum(v) { return v == null || v === '' || !isFinite(Number(v)) ? null : Number(v); }
    function is(v, text) { return v != null && String(v).trim().toLowerCase() === text.toLowerCase(); }
    function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); }
    function findColumn(cols, names) {
      for (var i = 0; i < names.length; i++) if (cols.indexOf(names[i]) !== -1) return names[i];
      for (var j = 0; j < names.length; j++) {
        var want = norm(names[j]);
        var hit = cols.filter(function (c) { return norm(c) === want; })[0];
        if (hit) return hit;
      }
      return null;
    }
    function add(acc, v) { if (v != null) { acc.s += v; acc.n += 1; } }
    function total(acc) { return acc.n ? acc.s : null; }

    var src = filterBar.addSource();
    var cols = null;
    function resolveColumns() {
      if (cols) return Promise.resolve(cols);
      return WR.listColumns(DATASET).then(function (names) {
        var out = { map: {}, filters: [] };
        var missing = [];
        Object.keys(WANT).forEach(function (k) {
          var c = findColumn(names, WANT[k]);
          if (c) out.map[k] = c; else missing.push(WANT[k][0]);
        });
        if (missing.length) {
          var e = new Error('These columns were not found in the ' + DATASET + ' dataset: ' + missing.join(', ') +
            '. Send the dataset column names the Domo card uses for them.\n\nColumns available in ' + DATASET + ': ' + names.join(', '));
          e.isFatal = true;
          throw e;
        }
        filterBar.columns().forEach(function (label) {
          var c = findColumn(names, [label]);
          if (c) out.filters.push({ label: label, col: c });
        });
        return out;
      }, function (err) {
        console.warn(DATASET + ': could not read its columns, so only the filters on table columns are offered.', err);
        var out = { map: {}, filters: [] };
        Object.keys(WANT).forEach(function (k) { out.map[k] = WANT[k][0]; });
        [['ABC Item ID', 'item'], ['Conveyable Flag', 'conveyable'], ['Replenishment Status', 'replen'], ['Zone ID', 'zone']]
          .forEach(function (p) { out.filters.push({ label: p[0], col: out.map[p[1]] }); });
        return out;
      }).then(function (out) {
        cols = out;
        src.setColumns(out.filters.map(function (f) { return f.label; }));
        return out;
      });
    }

    function newPartial(dims, filterVals) {
      var p = { dims: dims, acc: {} };
      MEASURES.forEach(function (m) { p.acc[m] = { s: 0, n: 0 }; });
      Object.keys(filterVals).forEach(function (c) { p[c] = filterVals[c]; });
      return p;
    }
    function finalize(list) {
      var groups = new Map();
      list.forEach(function (p) {
        var key = JSON.stringify(p.dims);
        var g = groups.get(key);
        if (!g) {
          g = { dims: p.dims, acc: {} };
          MEASURES.forEach(function (m) { g.acc[m] = { s: 0, n: 0 }; });
          groups.set(key, g);
        }
        MEASURES.forEach(function (m) { g.acc[m].s += p.acc[m].s; g.acc[m].n += p.acc[m].n; });
      });
      var out = [];
      groups.forEach(function (g) {
        var r = { item: g.dims[0], desc: g.dims[1], sortTie: 0 };
        MEASURES.forEach(function (m) { r[m] = total(g.acc[m]); });
        if (r.modAll != null && r.modAll > 0) out.push(r);
      });
      return out;
    }

    function whereSql(m) {
      var n = WR.sqlName, t = WR.sqlText, rs = n(m.replen);
      return ' WHERE ' + n(m.conveyable) + ' = ' + t('Yes') +
        ' AND (' + rs + ' IN (' + REPLEN.map(t).join(', ') + ') OR ' + rs + ' IS NULL OR ' + rs + " = '')";
    }
    function inBackground(m, x) {
      if (!is(x[m.conveyable], 'Yes')) return false;
      var r = x[m.replen];
      return r == null || String(r).trim() === '' || REPLEN.some(function (v) { return is(r, v); });
    }

    function sqlPartials(c) {
      var n = WR.sqlName, t = WR.sqlText, m = c.map;
      var groupCols = [m.item, m.desc];
      c.filters.forEach(function (f) { if (groupCols.indexOf(f.col) === -1) groupCols.push(f.col); });
      var select = groupCols.map(n);
      ZONES.forEach(function (z) {
        select.push('SUM(CASE WHEN ' + n(m.zone) + ' = ' + t(z[1]) + ' THEN ' + n(m.phys) + ' ELSE 0 END)');
      });
      select.push('SUM(CASE WHEN ' + n(m.zone) + ' IN (' + ZONES.map(function (z) { return t(z[1]); }).join(', ') + ') THEN ' + n(m.phys) + ' ELSE 0 END)');
      select.push('SUM(' + n(m.phys) + ')', 'SUM(' + n(m.avail) + ')');
      var sql = 'SELECT ' + select.join(', ') + ' FROM ' + DATASET + whereSql(m) + ' GROUP BY ' + groupCols.map(n).join(', ');
      return wiSql(DATASET, sql).then(function (rows) {
        return rows.map(function (v) {
          var vals = {};
          c.filters.forEach(function (f) { vals[f.label] = v[groupCols.indexOf(f.col)]; });
          var p = newPartial([T.text(v[0]), T.text(v[1])], vals);
          var i = groupCols.length;
          MEASURES.forEach(function (k) {
            var s = toNum(v[i++]);
            p.acc[k] = { s: s || 0, n: s == null ? 0 : 1 };
          });
          return p;
        });
      });
    }

    function rowPartials(c, rows) {
      var m = c.map;
      var groups = new Map();
      rows.forEach(function (x) {
        if (!inBackground(m, x)) return;
        var dims = [T.text(x[m.item]), T.text(x[m.desc])];
        var vals = {};
        c.filters.forEach(function (f) { vals[f.label] = x[f.col]; });
        var key = JSON.stringify([dims, c.filters.map(function (f) { return x[f.col] == null ? null : String(x[f.col]); })]);
        var g = groups.get(key);
        if (!g) { g = newPartial(dims, vals); groups.set(key, g); }
        var phys = toNum(x[m.phys]);
        var inMod = false;
        ZONES.forEach(function (z) {
          var hit = is(x[m.zone], z[1]);
          if (hit) inMod = true;
          add(g.acc[z[0]], hit ? phys : 0);
        });
        add(g.acc.modAll, inMod ? phys : 0);
        add(g.acc.phys, phys);
        add(g.acc.avail, toNum(x[m.avail]));
      });
      return Array.from(groups.values());
    }

    function fieldsFor(c) {
      var f = Object.keys(c.map).map(function (k) { return c.map[k]; });
      c.filters.forEach(function (x) { if (f.indexOf(x.col) === -1) f.push(x.col); });
      return f;
    }

    var partials = null;
    function loaded(list) {
      partials = list;
      src.setRows(partials);
      return finalize(src.filter(partials));
    }
    function giveUp(err) {
      if (err && (err.isTimeout || err.isFatal)) src.failed();
      throw err;
    }

    var Q = S.qtyFmt;
    var table = WR.createDataTable({
      root: root,
      prefix: 'wim',
      route: ROUTE,
      dataset: DATASET,
      noun: 'items',
      autoLoad: false,
      noRange: true,
      rangeLabel: '',
      frozen: 2,
      label: 'Inventory in MODs',
      regionLabelId: 'wi-sec-mods-title',
      defaultSort: { key: 'item', dir: 'asc' },
      tieBreak: function (a, b) { return T.textCompare(a.item, b.item) || T.textCompare(a.desc, b.desc); },
      columns: [
        T.textCol('item', 'ABC Item ID'),
        T.textCol('desc', 'Item Description', { wide: true }),
        S.numberCol('mod1', 'MOD1 INV', Q),
        S.numberCol('mod2', 'MOD2 INV', Q),
        S.numberCol('mod3', 'MOD3 INV', Q),
        S.numberCol('mod4', 'MOD4 INV', Q),
        S.numberCol('modmez', 'MODMEZ INV', Q),
        S.numberCol('phys', 'TOTAL Physical INV in Warehouse', Q),
        S.numberCol('avail', 'TOTAL Available INV', Q)
      ],
      noSearch: true,
      search: function () { return ''; },
      searchPlaceholder: '',
      summary: function (rows) {
        var items = new Set();
        rows.forEach(function (r) { if (r.item) items.add(r.item); });
        return '<strong>' + Q.format(items.size) + '</strong> ABC item' + (items.size === 1 ? '' : 's');
      },
      attempts: function () {
        if (partials) return [{ name: 'filters', run: function () { return Promise.resolve(finalize(src.filter(partials))); } }];
        return [
          { name: 'grouped SQL query', run: function () {
            return resolveColumns().then(function (c) {
              return S.checkColumns(DATASET, fieldsFor(c)).then(function () { return sqlPartials(c); });
            }).then(loaded).catch(giveUp);
          } },
          { name: 'row-level SQL query', run: function () {
            return resolveColumns().then(function (c) {
              var fields = fieldsFor(c);
              return wiSql(DATASET, 'SELECT ' + fields.map(WR.sqlName).join(', ') + ' FROM ' + DATASET + whereSql(c.map))
                .then(function (rows) {
                  return loaded(rowPartials(c, rows.map(function (values) {
                    var o = {};
                    fields.forEach(function (f, i) { o[f] = values[i]; });
                    return o;
                  })));
                });
            }).catch(giveUp);
          } },
          { name: 'row-level download', run: function () {
            return resolveColumns().then(function (c) {
              var url = '/data/v1/' + DATASET + '?fields=' + fieldsFor(c).map(encodeURIComponent).join(',');
              return WR.withTimeout(domo.get(url)).then(function (rows) {
                if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
                return loaded(rowPartials(c, rows));
              });
            }).catch(function (err) { src.failed(); throw err; });
          } }
        ];
      }
    });
    src.onChange(function () { if (partials) table.reload(); });
    table.filterSource = src;
    return table;
  }

  function gtNum(v) { return v == null || v === '' || !isFinite(Number(v)) ? null : Number(v); }
  function gtIs(v, text) { return v != null && String(v).trim().toLowerCase() === text.toLowerCase(); }
  function gtDateDiff(a, b) {
    var x = WR.dataTable.toTime(a), y = WR.dataTable.toTime(b);
    if (!x || !y) return null;
    return Math.round((Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) -
      Date.UTC(y.getFullYear(), y.getMonth(), y.getDate())) / 864e5);
  }

  function itemDerived() { return {
    pickType: {
      needs: ['palletQty', 'salesMin', 'conveyable', 'caseQty'],
      sql: function (col) {
        return 'CASE WHEN ' + col('palletQty') + ' - ' + col('salesMin') + " < 1 THEN 'Pallet Pick'" +
          ' WHEN ' + col('conveyable') + " = 'No' THEN 'NONCON'" +
          ' WHEN ' + col('caseQty') + ' - ' + col('salesMin') + " < 1 THEN 'CASE PICK' ELSE 'PIECE PICK' END";
      },
      row: function (val) {
        var min = gtNum(val('salesMin')), pal = gtNum(val('palletQty')), cq = gtNum(val('caseQty'));
        if (pal != null && min != null && pal - min < 1) return 'Pallet Pick';
        if (gtIs(val('conveyable'), 'No')) return 'NONCON';
        if (cq != null && min != null && cq - min < 1) return 'CASE PICK';
        return 'PIECE PICK';
      }
    },
    caseVolume: {
      needs: ['caseLength', 'caseWidth', 'caseHeight'],
      sql: function (col) { return col('caseLength') + ' * ' + col('caseWidth') + ' * ' + col('caseHeight'); },
      row: function (val) {
        var l = gtNum(val('caseLength')), w = gtNum(val('caseWidth')), h = gtNum(val('caseHeight'));
        return l == null || w == null || h == null ? null : l * w * h;
      }
    },
    palWeight: {
      needs: ['itemWeight', 'palletQty'],
      sql: function (col) { return col('itemWeight') + ' * ' + col('palletQty'); },
      row: function (val) {
        var w = gtNum(val('itemWeight')), q = gtNum(val('palletQty'));
        return w == null || q == null ? null : w * q;
      }
    }
  }; }
  function itemPost() { return {
    discZero: {
      needs: ['phys', 'itemStatus'],
      compute: function (r) { return r.phys === 0 && gtIs(r.itemStatus, 'Discontinued') ? 'Y' : 'N'; }
    }
  }; }

  function createItemInfoTable(filterBar) {
    return createGroupedTable(filterBar, {
      table: 'wi-info', prefix: 'wii', label: 'Item Information', regionLabelId: 'wi-sec-info-title',
      missingNoteId: 'wi-info-missing', dataset: 'warehouseinventprod',
      sortKey: 'item', wide: ['name'], count: { key: 'item', one: 'ABC item', many: 'ABC items' },
      cols: [
        ['item', 'ABC Item ID', 'text', ['ItemId']],
        ['name', 'Item Name', 'text'],
        ['program', 'Program Name', 'text'],
        ['supplier', 'Supplier Name', 'text'],
        ['phys', 'Physical INV', 'sum', ['PHYSICALINVENT'], true],
        ['avail', 'Available INV', 'sum', ['AvailPhysical'], true],
        ['reserved', 'Reserved INV', 'sum', ['ReservPhysical'], true],
        ['conveyable', 'Conveyable Flag', 'text'],
        ['pickType', 'MOD Pick Type', 'text'],
        ['hazmat', 'Hazmat', 'text'],
        ['itemStatus', 'ABC Item Status', 'text'],
        ['replen', 'Replenishment Status', 'text'],
        ['inventStatus', 'InventStatusId', 'text'],
        ['stopFlag', 'Site 10 Purchase Stop Flag', 'text'],
        ['palletHi', 'Pallet HI (Layers per pallet)', 'num', ['Pallet HI']],
        ['palletTi', 'Pallet TI (Cases per layer)', 'num', ['Pallet TI']],
        ['stackable', 'Pallet Stackable', 'text'],
        ['salesMultiple', 'Site 10 Sales Multiple', 'num'],
        ['palletQty', 'Pallet Quantity', 'num'],
        ['caseQty', 'Case Quantity', 'num'],
        ['caseHeight', 'Case Height', 'num'],
        ['caseLength', 'Case Length', 'num'],
        ['caseWidth', 'Case Width', 'num'],
        ['caseWeight', 'Case Weight', 'num'],
        ['itemHeight', 'Item Height', 'num'],
        ['itemLength', 'Item Length', 'num'],
        ['itemWidth', 'Item Width', 'num'],
        ['itemWeight', 'Item Weight', 'num'],
        ['maxPick', 'MaxPickQty', 'num'],
        ['phantom', 'Phantom', 'num'],
        ['arrival', 'Arrival', 'num'],
        ['caseVolume', 'Case Volume', 'num'],
        ['discZero', 'Discontinued & 0 INV', 'post'],
        ['palWeight', 'PAL Weight', 'num'],
        ['dimGroup', 'PHYSICALDIMENSIONGROUPID', 'text'],
        ['code3', 'Code 3', 'text'],
        ['code4', 'Code 4', 'text'],
        ['code1', 'Code 1', 'text'],
        ['warehouse', 'Warehouse ID', 'text'],
        ['truckload', 'Truckload Quantity', 'num'],
        ['cost', 'ABC WH Cost', 'money']
      ],
      inputs: [{ key: 'salesMin', label: 'Site 10 Sales Minimum', names: ['Site 10 Sales Minimum'] }],
      required: ['item', 'replen', 'warehouse'],
      derived: itemDerived(),
      post: itemPost(),
      where: {
        needs: ['replen', 'warehouse'],
        sql: function (col) {
          var rs = col('replen');
          return col('warehouse') + ' = ' + WR.sqlText('10') +
            ' AND (' + rs + ' IS NULL OR ' + rs + ' != ' + WR.sqlText('Active Direct') + ')';
        },
        row: function (val) { return gtIs(val('warehouse'), '10') && !gtIs(val('replen'), 'Active Direct'); }
      }
    });
  }

  function createLocationInfoTable(filterBar, ids) {
    ids = ids || {};
    var LOC_PROFILES = [
    '14SIDE SUBZONE', '17SIDE SUBZONE', 'Bulk', 'Bulk 4', 'Carton Flow-13FT', 'Damaged', 'EAPick', 'Fire Lane',
    'MOD1 Shelf A', 'MOD1 Shelf A Top', 'MOD1 Shelf B', 'MOD1 Shelf B Top', 'Metal Shelving', 'NoLP',
    'PL Rack Floor-2 Tall', 'PL Rack Floor-BULK', 'PL Rack Floor-Long', 'PL Rack Floor-Short', 'PL Rack Floor-Std',
    'PL Rack Floor-Tall', 'PL Rack-Short', 'PL Rack-Std', 'PL Rack-Std High', 'PL Rack-Std Low', 'PL Rack-Tall',
    'PTL Shelf A', 'PTL Shelf B', 'PTL Shelf CD', 'PTL Shelf D Tall', 'Pallet Flow-2', 'Pallet Flow-3',
    'Pallet Rack-Short', 'Pallet Rack-Tall', 'Pallet Rack-Tall2', 'Pallet Rack-Tall3', 'RECVDOCK', 'RecMez',
    'ReceiveDock', 'Reserve'
    ];
    return createGroupedTable(filterBar, {
      table: ids.table || 'wi-loc', prefix: ids.prefix || 'wil', label: 'Location Information',
      regionLabelId: ids.regionLabelId || 'wi-sec-loc-title',
      missingNoteId: ids.missingNoteId || 'wi-loc-missing', dataset: 'warehouseinventprod',
      sortKey: 'location', wide: ['desc'], count: { key: 'location', one: 'location', many: 'locations' },
      cols: [
        ['location', 'wMSLocationId', 'text'],
        ['profile', 'LocProfileId', 'text'],
        ['zone', 'ZoneId', 'text'],
        ['zone1', 'AdditionalZone1', 'text'],
        ['zone2', 'AdditionalZone2', 'text'],
        ['zone3', 'AdditionalZone3', 'text'],
        ['item', 'ABC Item ID', 'text', ['ItemId']],
        ['desc', 'Item Description', 'text'],
        ['phys', 'Physical INV', 'sum', ['PHYSICALINVENT'], true],
        ['avail', 'Available INV', 'sum', ['AvailPhysical'], true],
        ['reserved', 'Reserved INV', 'sum', ['ReservPhysical'], true],
        ['plate', 'LicensePlateId', 'text'],
        ['aging', 'AgingDate', 'date'],
        ['expiration', 'Expiration Date', 'date'],
        ['counted', 'LastCountedUTCDateTime', 'datetime'],
        ['inBlock', 'InputBlockingCauseId', 'text'],
        ['outBlock', 'OutputBlockingCauseId', 'text'],
        ['locStatus', 'Location Status', 'text'],
        ['sortCode', 'sortCode', 'text'],
        ['lineType', 'Location Line Type', 'text'],
        ['shelfLife', 'Calculated shelf life', 'num'],
        ['shelfCompare', 'Shelf Life Comparison', 'num'],
        ['palletQty', 'Pallet Quantity', 'num']
      ],
      inputs: [{ key: 'shelfDays', label: 'Shelf Life Days', names: ['Shelf Life Days'] }],
      required: ['location', 'profile'],
      derived: {
        shelfLife: {
          needs: ['expiration', 'aging'],
          sql: function (col) { return 'DATEDIFF(' + col('expiration') + ', ' + col('aging') + ')'; },
          row: function (val) { return gtDateDiff(val('expiration'), val('aging')); }
        },
        shelfCompare: {
          needs: ['expiration', 'aging', 'shelfDays'],
          sql: function (col) {
            return 'DATEDIFF(' + col('expiration') + ', ' + col('aging') + ') - ' + col('shelfDays');
          },
          row: function (val) {
            var d = gtDateDiff(val('expiration'), val('aging')), s = gtNum(val('shelfDays'));
            return d == null || s == null ? null : d - s;
          }
        }
      },
      where: {
        needs: ['profile'],
        sql: function (col) { return col('profile') + ' IN (' + LOC_PROFILES.map(WR.sqlText).join(', ') + ')'; },
        row: function (val) {
          var v = val('profile');
          return LOC_PROFILES.some(function (p) { return gtIs(v, p); });
        }
      }
    });
  }

  function createNegativeInvTable(filterBar) {
    return createGroupedTable(filterBar, {
      table: 'wi-neg', prefix: 'win', label: 'Negative Inventory', regionLabelId: 'wi-sec-neg-title',
      missingNoteId: 'wi-neg-missing', dataset: 'warehouseinventprod',
      sortKey: 'location', count: { key: 'location', one: 'location', many: 'locations' },
      cols: [
        ['location', 'wMSLocationId', 'text', ['wMSLocation']],
        ['item', 'ABC Item ID', 'text', ['ItemId']],
        ['plate', 'LicensePlateId', 'text'],
        ['phys', 'PHYSICALINVENT', 'sum', ['PHYSICALINVENT'], true]
      ],
      required: ['location', 'phys'],
      where: {
        needs: ['phys'],
        sql: function (col) { return col('phys') + ' < 0'; },
        row: function (val) { var v = gtNum(val('phys')); return v != null && v < 0; }
      }
    });
  }

  function createExpiredInvTable(filterBar) {
    function today() { return WR.dataTable.isoLocal(new Date()); }
    function daysSql(col) { return 'DATEDIFF(' + WR.sqlText(today()) + ', ' + col('expiration') + ')'; }
    function daysRow(val) { return gtDateDiff(today(), val('expiration')); }
    return createGroupedTable(filterBar, {
      table: 'wi-expired', prefix: 'wie', label: 'Expired INV Report', regionLabelId: 'wi-sec-expired-title',
      missingNoteId: 'wi-expired-missing', dataset: 'warehouseinventprod',
      sortKey: 'daysExpired', sortDir: 'desc', thenBy: ['batch'], wide: ['name'],
      count: { key: 'location', one: 'location', many: 'locations' },
      cols: [
        ['item', 'ABC Item ID', 'text', ['ItemId']],
        ['name', 'Item Name', 'text'],
        ['location', 'wMSLocationId', 'text', ['wMSLocation']],
        ['phys', 'PHYSICALINVENT', 'sum', ['PHYSICALINVENT'], true],
        ['expiration', 'Expiration Date', 'date'],
        ['aging', 'AgingDate', 'date'],
        ['daysExpired', 'Days Expired', 'num'],
        ['shelfDays', 'Shelf Life Days', 'num'],
        ['plate', 'LicensePlateId', 'text'],
        ['batch', 'inventBatchId', 'text']
      ],
      required: ['location', 'expiration'],
      derived: {
        daysExpired: { needs: ['expiration'], sql: daysSql, row: daysRow }
      },
      where: {
        needs: ['expiration'],
        sql: function (col) { return daysSql(col) + ' > -30'; },
        row: function (val) { var d = daysRow(val); return d != null && d > -30; }
      }
    });
  }

  function createAgingQalostTable(filterBar) {
    var ITEM_STATUS = ['Active', 'Launch'];
    var REPLEN = ['Active', 'Active Not Replenished', 'Launch', 'Watch'];
    function inSql(col, list) { return col + ' IN (' + list.map(WR.sqlText).join(', ') + ')'; }
    function inRow(v, list) { return list.some(function (x) { return gtIs(v, x); }); }
    return createGroupedTable(filterBar, {
      table: 'wi-qalost', prefix: 'wiq', label: 'Aging Items In QALOST', regionLabelId: 'wi-sec-qalost-title',
      missingNoteId: 'wi-qalost-missing', dataset: 'warehouseinventprod',
      sortKey: 'aging', sortDir: 'desc', thenBy: ['item'], wide: ['desc'],
      count: { key: 'item', one: 'ABC item', many: 'ABC items' },
      cols: [
        ['item', 'ABC Item ID', 'text', ['ItemId']],
        ['desc', 'Item Description', 'text'],
        ['location', 'wMSLocationId', 'text', ['wMSLocation']],
        ['aging', 'AgingDate', 'date']
      ],
      inputs: [
        { key: 'itemStatus', label: 'ABC Item Status', names: ['ABC Item Status'] },
        { key: 'replen', label: 'Replenishment Status', names: ['Replenishment Status'] },
        { key: 'warehouse', label: 'Warehouse ID', names: ['Warehouse ID'] }
      ],
      required: ['item', 'location', 'itemStatus', 'replen', 'warehouse'],
      where: {
        needs: ['itemStatus', 'replen', 'warehouse', 'location'],
        sql: function (col) {
          return inSql(col('itemStatus'), ITEM_STATUS) + ' AND ' + inSql(col('replen'), REPLEN) +
            ' AND ' + col('warehouse') + ' = ' + WR.sqlText('10') +
            ' AND ' + col('location') + ' = ' + WR.sqlText('QALOST');
        },
        row: function (val) {
          return inRow(val('itemStatus'), ITEM_STATUS) && inRow(val('replen'), REPLEN) &&
            gtIs(val('warehouse'), '10') && gtIs(val('location'), 'QALOST');
        }
      }
    });
  }

  function createCheckStatusTable(filterBar) {
    return createGroupedTable(filterBar, {
      table: 'wi-check', prefix: 'wic', label: 'Items in CHECK Status', regionLabelId: 'wi-sec-check-title',
      missingNoteId: 'wi-check-missing', dataset: 'warehouseinventprod',
      sortKey: 'item', wide: ['name'], count: { key: 'item', one: 'ABC item', many: 'ABC items' },
      cols: [
        ['item', 'ABC Item ID', 'text', ['ItemId']],
        ['name', 'Item Name', 'text'],
        ['phys', 'PHYSICALINVENT', 'sum', ['PHYSICALINVENT'], true],
        ['checkFlag', 'Inventory Check Flag', 'text']
      ],
      inputs: [{ key: 'inventStatus', label: 'InventStatusId', names: ['InventStatusId', 'Invent Status ID'] }],
      required: ['item', 'phys', 'inventStatus'],
      where: {
        needs: ['inventStatus'],
        sql: function (col) {
          var s = col('inventStatus');
          return '(' + s + ' IS NULL OR TRIM(' + s + ') = ' + WR.sqlText('') + ' OR ' + s + ' = ' + WR.sqlText('Check') + ')';
        },
        row: function (val) {
          var v = val('inventStatus');
          return v == null || String(v).trim() === '' || gtIs(v, 'Check');
        }
      }
    });
  }

  function createShelfLifeTable(filterBar) {
    function compareSql(col) {
      return 'DATEDIFF(' + col('expiration') + ', ' + col('aging') + ') - ' + col('shelfDays');
    }
    function compareRow(val) {
      var d = gtDateDiff(val('expiration'), val('aging')), s = gtNum(val('shelfDays'));
      return d == null || s == null ? null : d - s;
    }
    return createGroupedTable(filterBar, {
      table: 'wi-shelf', prefix: 'wis', label: 'INV Shelf Life Report', regionLabelId: 'wi-sec-shelf-title',
      missingNoteId: 'wi-shelf-missing', dataset: 'warehouseinventprod',
      sortKey: 'shelfCompare', sortDir: 'desc', wide: ['name'],
      count: { key: 'location', one: 'row', many: 'rows', all: true },
      cols: [
        ['item', 'ABC Item ID', 'text', ['ItemId']],
        ['name', 'Item Name', 'text'],
        ['plate', 'licenseplateid', 'text'],
        ['location', 'wMSLocationId', 'text', ['wMSLocation']],
        ['phys', 'PHYSICALINVENT', 'sum', ['PHYSICALINVENT'], true],
        ['shelfDays', 'Shelf Life Days', 'num'],
        ['expMinusAging', 'Expiration Date - Aging Date', 'num'],
        ['aging', 'AgingDate', 'date'],
        ['expiration', 'Expiration Date', 'date'],
        ['batch', 'inventbatchid', 'text'],
        ['shelfCompare', 'Shelf Life Comparison', 'sum'],
        ['lineCost', 'Total Line Cost', 'sum']
      ],
      money: ['lineCost'],
      inputs: [{ key: 'whCost', label: 'ABC WH Cost', names: ['ABC WH Cost'] }],
      required: ['location', 'phys', 'shelfDays', 'aging', 'expiration'],
      derived: {
        expMinusAging: {
          needs: ['expiration', 'aging'],
          sql: function (col) { return 'DATEDIFF(' + col('expiration') + ', ' + col('aging') + ')'; },
          row: function (val) { return gtDateDiff(val('expiration'), val('aging')); }
        },
        shelfCompare: { needs: ['expiration', 'aging', 'shelfDays'], sql: compareSql, row: compareRow },
        lineCost: {
          needs: ['phys', 'whCost'],
          sql: function (col) { return col('phys') + ' * ' + col('whCost'); },
          row: function (val) {
            var p = gtNum(val('phys')), c = gtNum(val('whCost'));
            return p == null || c == null ? null : p * c;
          }
        }
      },
      where: {
        needs: ['phys', 'shelfDays', 'expiration', 'aging', 'location'],
        sql: function (col) {
          var loc = col('location');
          return col('phys') + ' > 0 AND ' + col('shelfDays') + ' > 0 AND ' + compareSql(col) + ' > 10' +
            ' AND (' + loc + ' IS NULL OR ' + loc + ' NOT LIKE ' + WR.sqlText('%---%') + ')';
        },
        row: function (val) {
          var p = gtNum(val('phys')), s = gtNum(val('shelfDays')), cmp = compareRow(val), loc = val('location');
          return p != null && p > 0 && s != null && s > 0 && cmp != null && cmp > 10 &&
            (loc == null || String(loc).indexOf('---') === -1);
        }
      }
    });
  }

  function createBundlesTable(filterBar) {
    return createGroupedTable(filterBar, {
      table: 'wi-bundles', prefix: 'wib', label: 'Item Information Bundles', regionLabelId: 'wi-sec-bundles-title',
      missingNoteId: 'wi-bundles-missing', dataset: 'warehouseinventprod',
      sortKey: 'item', wide: ['name'], count: { key: 'item', one: 'ABC item', many: 'ABC items' },
      cols: [
        ['item', 'ABC Item ID', 'text', ['ItemId']],
        ['name', 'Item Name', 'text'],
        ['conveyable', 'Conveyable Flag', 'text'],
        ['pickType', 'MOD Pick Type', 'text'],
        ['salesMultiple', 'Site 10 Sales Multiple', 'num'],
        ['palletQty', 'Pallet Quantity', 'num'],
        ['caseQty', 'Case Quantity', 'num'],
        ['innerQty', 'Inner Quantity', 'num'],
        ['caseHeight', 'Case Height', 'num'],
        ['caseLength', 'Case Length', 'num'],
        ['caseWidth', 'Case Width', 'num'],
        ['caseWeight', 'Case Weight', 'num'],
        ['innerHeight', 'Inner Height', 'num'],
        ['innerLength', 'Inner Length', 'num'],
        ['innerWidth', 'Inner Width', 'num'],
        ['innerWeight', 'Inner Weight', 'num'],
        ['itemHeight', 'Item Height', 'num'],
        ['itemLength', 'Item Length', 'num'],
        ['itemWidth', 'Item Width', 'num'],
        ['itemWeight', 'Item Weight', 'num'],
        ['phantom', 'Phantom', 'num'],
        ['arrival', 'Arrival', 'num'],
        ['palWeight', 'PAL Weight', 'num'],
        ['discZero', 'Discontinued & 0 INV', 'post'],
        ['warehouse', 'Warehouse ID', 'text'],
        ['phys', 'PHYSICALINVENT', 'sum', ['PHYSICALINVENT'], true],
        ['cost', 'ABC WH Cost', 'money'],
        ['memberPrice', 'ABC WH Member Price', 'money'],
        ['replen', 'Replenishment Status', 'text']
      ],
      inputs: [
        { key: 'salesMin', label: 'Site 10 Sales Minimum', names: ['Site 10 Sales Minimum'] },
        { key: 'itemStatus', label: 'ABC Item Status', names: ['ABC Item Status'], group: true, kind: 'text' },
        { key: 'updateDate', label: 'Update Date', names: ['Update Date', 'UpdateDate'] }
      ],
      dateField: { key: 'updateDate', label: 'Update Date', preset: 'today' },
      required: ['item'],
      derived: itemDerived(),
      post: itemPost()
    });
  }

  function createAgingItemsTable(filterBar) {
    var AGED_BEFORE = '2025-01-01';
    var ZONES_OUT = ['ISSUEZONE', 'RECVE', 'RECVW'];
    return createGroupedTable(filterBar, {
      table: 'wi-aging', prefix: 'wia', label: 'Aging Items', regionLabelId: 'wi-sec-aging-title',
      missingNoteId: 'wi-aging-missing', dataset: 'warehouseinventprod',
      sortKey: 'aging', thenBy: ['item'], wide: ['name'],
      count: { key: 'item', one: 'ABC item', many: 'ABC items' },
      money: ['lineCost', 'landed'],
      cols: [
        ['item', 'ABC Item ID', 'text', ['ItemId']],
        ['name', 'Item Name', 'text'],
        ['location', 'wMSLocationId', 'text', ['wMSLocation']],
        ['zone', 'ZoneId', 'text', ['Zone ID']],
        ['plate', 'LicensePlateId', 'text'],
        ['profile', 'LocProfileId', 'text'],
        ['aging', 'AgingDate', 'date'],
        ['itemStatus', 'ABC Item Status', 'text'],
        ['inventStatus', 'InventStatusId', 'text'],
        ['replenCat', 'SSIWHSReplenishmentCategoryId', 'text'],
        ['replen', 'Replenishment Status', 'text'],
        ['purchaseStop', 'Site 10 Purchase Stop Flag', 'text'],
        ['salesStop', 'Site 10 Sales Stop Flag', 'text'],
        ['updateDate', 'Update Date', 'date'],
        ['lakeModified', 'WHSLP_DataLakeModified_DateTime', 'datetime'],
        ['coverage', 'Coverage Group', 'text'],
        ['forecaster', 'Forecaster', 'text'],
        ['categoryMgr', 'Category Manager', 'text'],
        ['batch', 'inventBatchId', 'text'],
        ['expiration', 'Expiration Date', 'date'],
        ['palletQty', 'Pallet Quantity', 'num'],
        ['phys', 'PHYSICALINVENT', 'sum', ['PHYSICALINVENT'], true],
        ['cost', 'ABC WH Cost', 'money'],
        ['lineCost', 'Total Line Cost', 'sum'],
        ['landed', 'Landed Cost x Qty', 'sum'],
        ['counted', 'LastCountedUTCDateTime', 'datetime'],
        ['warehouse', 'Warehouse ID', 'text']
      ],
      inputs: [{ key: 'landedCost', label: 'WH Landed Cost', names: ['WH Landed Cost'] }],
      required: ['item', 'aging', 'zone'],
      derived: {
        lineCost: {
          needs: ['phys', 'cost'],
          sql: function (col) { return col('phys') + ' * ' + col('cost'); },
          row: function (val) {
            var p = gtNum(val('phys')), c = gtNum(val('cost'));
            return p == null || c == null ? null : p * c;
          }
        },
        landed: {
          needs: ['phys', 'landedCost'],
          sql: function (col) { return col('phys') + ' * ' + col('landedCost'); },
          row: function (val) {
            var p = gtNum(val('phys')), c = gtNum(val('landedCost'));
            return p == null || c == null ? null : p * c;
          }
        }
      },
      where: {
        needs: ['aging', 'zone'],
        sql: function (col) {
          var z = col('zone');
          return col('aging') + ' < ' + WR.sqlText(AGED_BEFORE) +
            ' AND (' + z + ' IS NULL OR ' + z + ' NOT IN (' + ZONES_OUT.map(WR.sqlText).join(', ') + '))';
        },
        row: function (val) {
          var t = WR.dataTable.toTime(val('aging')), z = val('zone');
          return !!t && WR.dataTable.isoLocal(t) < AGED_BEFORE &&
            !ZONES_OUT.some(function (x) { return gtIs(z, x); });
        }
      }
    });
  }

  function createEqcTable(filterBar) {
    var root = report.querySelector('[data-table="wi-eqc"]');
    if (!root || !WR.createDataTable || !WR.tableSource) return null;
    var T = WR.dataTable;
    var S = WR.tableSource;
    var Q = S.qtyFmt;
    var DATASET = 'warehouseinventprod';
    var missingNote = document.getElementById('wi-eqc-missing');
    var D = itemDerived();
    var DISC = 'Discontinued & 0 INV';
    var REPLEN_OUT = 'Active Direct';

    var COLS = [
      ['item', ['ABC Item ID', 'ItemId']], ['conveyable', ['Conveyable Flag']], ['toteable', ['Arrival']],
      ['palletQty', ['Pallet Quantity']], ['caseQty', ['Case Quantity']], ['salesMin', ['Site 10 Sales Minimum']],
      ['caseWeight', ['Case Weight']], ['itemWeight', ['Item Weight']],
      ['caseLength', ['Case Length']], ['caseWidth', ['Case Width']], ['caseHeight', ['Case Height']],
      ['replen', ['Replenishment Status']], ['warehouse', ['Warehouse ID']],
      ['itemStatus', ['ABC Item Status']], ['phys', ['PHYSICALINVENT']]
    ];
    var LABELS = {
      item: 'ABC Item ID', conveyable: 'Conveyable Flag', toteable: 'Toteable (Arrival)', palletQty: 'Pallet Quantity',
      caseQty: 'Case Quantity', salesMin: 'Site 10 Sales Minimum', caseWeight: 'Case Weight', itemWeight: 'Item Weight',
      caseLength: 'Case Length', caseWidth: 'Case Width', caseHeight: 'Case Height', replen: 'Replenishment Status',
      warehouse: 'Warehouse ID', itemStatus: 'ABC Item Status', phys: 'PHYSICALINVENT'
    };
    var AVGS = [
      { key: 'avgCaseQty', label: 'AVG CS Qty', needs: ['caseQty'] },
      { key: 'avgPalletQty', label: 'Avg PL Qty', needs: ['palletQty'] },
      { key: 'avgCaseWeight', label: 'AVG CS Weight', needs: ['caseWeight'] },
      { key: 'avgItemWeight', label: 'AVG Ea Weight', needs: ['itemWeight'] },
      { key: 'avgCaseVolume', label: 'AVG CS Volume', needs: ['caseLength', 'caseWidth', 'caseHeight'], derive: D.caseVolume }
    ];
    var REQUIRED = ['item', 'conveyable', 'replen', 'warehouse', 'itemStatus', 'phys'];

    function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); }
    function findColumn(cols, names) {
      for (var i = 0; i < names.length; i++) if (cols.indexOf(names[i]) !== -1) return names[i];
      for (var j = 0; j < names.length; j++) {
        var want = norm(names[j]);
        var hit = cols.filter(function (c) { return norm(c) === want; })[0];
        if (hit) return hit;
      }
      return null;
    }

    var src = filterBar.addSource();
    var cols = null;
    function settle(out, names) {
      var unusable = [];
      out.pickType = D.pickType.needs.every(function (k) { return out.map[k]; });
      if (!out.pickType) unusable.push('MOD Pick Type (needs ' + D.pickType.needs.filter(function (k) { return !out.map[k]; }).map(function (k) { return LABELS[k]; }).join(', ') + ')');
      out.avgs = AVGS.filter(function (a) {
        var lacking = a.needs.filter(function (k) { return !out.map[k]; });
        if (lacking.length) unusable.push(a.label + ' (needs ' + lacking.map(function (k) { return LABELS[k]; }).join(', ') + ')');
        return !lacking.length;
      });
      filterBar.columns().forEach(function (label) {
        if (label === 'MOD Pick Type') { if (out.pickType) out.filters.push({ label: label, pickType: true }); return; }
        if (label === DISC) { out.filters.push({ label: label, post: true }); return; }
        var col = names ? findColumn(names, [label]) : null;
        if (!names) { var own = COLS.filter(function (c) { return LABELS[c[0]] === label; })[0]; if (own) col = own[1][0]; }
        if (col) out.filters.push({ label: label, col: col });
      });
      return unusable;
    }
    function resolveColumns() {
      if (cols) return Promise.resolve(cols);
      return WR.listColumns(DATASET).then(function (names) {
        var out = { map: {}, filters: [] };
        var missing = [];
        COLS.forEach(function (c) {
          out.map[c[0]] = findColumn(names, c[1]);
          if (!out.map[c[0]]) missing.push(LABELS[c[0]]);
        });
        var lacking = REQUIRED.filter(function (k) { return !out.map[k]; });
        if (lacking.length) {
          var e = new Error('These columns were not found in the ' + DATASET + ' dataset: ' + lacking.map(function (k) { return LABELS[k]; }).join(', ') +
            '. Send the dataset column names the Domo card uses for them.\n\nColumns available in ' + DATASET + ': ' + names.join(', '));
          e.isFatal = true;
          throw e;
        }
        var unusable = settle(out, names);
        if (missingNote) {
          var all = missing.concat(unusable);
          missingNote.hidden = !all.length;
          missingNote.textContent = all.length
            ? 'Not found in the ' + DATASET + ' dataset, so left blank: ' + all.join(', ') +
              '. They may be renamed or beast modes on the Domo card. Columns in ' + DATASET + ': ' + names.join(', ') + '.'
            : '';
        }
        return out;
      }, function (err) {
        console.warn(DATASET + ': could not read its columns, so the card labels are used as column names.', err);
        var out = { map: {}, filters: [] };
        COLS.forEach(function (c) { out.map[c[0]] = c[1][0]; });
        settle(out, null);
        return out;
      }).then(function (out) {
        cols = out;
        src.setColumns(out.filters.map(function (f) { return f.label; }),
          out.filters.filter(function (f) { return f.post; }).map(function (f) { return f.label; }));
        return out;
      });
    }
    function sqlCol(m) { return function (k) { return WR.sqlName(m[k]); }; }
    function rowVal(m, x) { return function (k) { return x[m[k]]; }; }
    function whereSql(m) {
      var r = WR.sqlName(m.replen);
      return ' WHERE ' + WR.sqlName(m.conveyable) + ' IN (' + WR.sqlText('No') + ', ' + WR.sqlText('Yes') + ')' +
        ' AND (' + r + ' IS NULL OR ' + r + ' != ' + WR.sqlText(REPLEN_OUT) + ')' +
        ' AND ' + WR.sqlName(m.warehouse) + ' = ' + WR.sqlText('10');
    }
    function inBackground(m, x) {
      return (gtIs(x[m.conveyable], 'No') || gtIs(x[m.conveyable], 'Yes')) &&
        !gtIs(x[m.replen], REPLEN_OUT) && gtIs(x[m.warehouse], '10');
    }
    function avgSql(a, m) { return a.derive ? a.derive.sql(sqlCol(m)) : WR.sqlName(m[a.needs[0]]); }
    function avgRow(a, m, x) { return gtNum(a.derive ? a.derive.row(rowVal(m, x)) : x[m[a.needs[0]]]); }

    function newPartial(g, item, status, vals) {
      var p = { g: g, item: item, status: status, acc: {}, phys: { s: 0, n: 0 } };
      AVGS.forEach(function (a) { p.acc[a.key] = { s: 0, n: 0 }; });
      Object.keys(vals).forEach(function (k) { p[k] = vals[k]; });
      return p;
    }
    function sqlPartials(c) {
      var n = WR.sqlName, m = c.map;
      var groupBy = [n(m.conveyable)];
      if (m.toteable) groupBy.push(n(m.toteable));
      if (c.pickType) groupBy.push(D.pickType.sql(sqlCol(m)));
      groupBy.push(n(m.item), n(m.itemStatus));
      var at = {};
      c.filters.forEach(function (f) {
        if (!f.col) return;
        var i = groupBy.indexOf(n(f.col));
        if (i === -1) { i = groupBy.length; groupBy.push(n(f.col)); }
        at[f.col] = i;
      });
      var select = groupBy.slice();
      c.avgs.forEach(function (a) { var e = avgSql(a, m); select.push('SUM(' + e + ')', 'COUNT(' + e + ')'); });
      select.push('SUM(' + n(m.phys) + ')', 'COUNT(' + n(m.phys) + ')');
      var sql = 'SELECT ' + select.join(', ') + ' FROM ' + DATASET + whereSql(m) + ' GROUP BY ' + groupBy.join(', ');
      return wiSql(DATASET, sql).then(function (rows) {
        return rows.map(function (v) {
          var i = 0;
          var conv = v[i++];
          var tote = m.toteable ? v[i++] : null;
          var pick = c.pickType ? v[i++] : null;
          var item = v[i++], status = v[i++];
          var vals = {};
          c.filters.forEach(function (f) {
            if (f.post) return;
            vals[f.label] = f.pickType ? pick : v[at[f.col]];
          });
          var p = newPartial([T.text(conv), T.text(tote), T.text(pick)], T.text(item), status, vals);
          var k = groupBy.length;
          c.avgs.forEach(function (a) {
            var s = gtNum(v[k++]), cnt = gtNum(v[k++]);
            p.acc[a.key] = { s: s || 0, n: cnt || 0 };
          });
          var ps = gtNum(v[k++]), pn = gtNum(v[k++]);
          p.phys = { s: ps || 0, n: pn || 0 };
          return p;
        });
      });
    }
    function rowPartials(c, rows) {
      var m = c.map;
      var groups = new Map();
      rows.forEach(function (x) {
        if (!inBackground(m, x)) return;
        var pick = c.pickType ? D.pickType.row(rowVal(m, x)) : null;
        var g = [T.text(x[m.conveyable]), T.text(m.toteable ? x[m.toteable] : null), T.text(pick)];
        var item = T.text(x[m.item]);
        var vals = {};
        c.filters.forEach(function (f) {
          if (f.post) return;
          vals[f.label] = f.pickType ? pick : x[f.col];
        });
        var key = JSON.stringify([g, item, c.filters.map(function (f) { var v = vals[f.label]; return v == null ? null : String(v); })]);
        var p = groups.get(key);
        if (!p) { p = newPartial(g, item, x[m.itemStatus], vals); groups.set(key, p); }
        c.avgs.forEach(function (a) {
          var v = avgRow(a, m, x);
          if (v != null) { p.acc[a.key].s += v; p.acc[a.key].n += 1; }
        });
        var ph = gtNum(x[m.phys]);
        if (ph != null) { p.phys.s += ph; p.phys.n += 1; }
      });
      return Array.from(groups.values());
    }
    function fieldsFor(c) {
      var f = [];
      Object.keys(c.map).forEach(function (k) { var col = c.map[k]; if (col && f.indexOf(col) === -1) f.push(col); });
      c.filters.forEach(function (x) { if (x.col && f.indexOf(x.col) === -1) f.push(x.col); });
      return f;
    }

    function discByItem(list) {
      var items = new Map();
      list.forEach(function (p) {
        var it = items.get(p.item);
        if (!it) { it = { s: 0, n: 0, status: null }; items.set(p.item, it); }
        it.s += p.phys.s; it.n += p.phys.n;
        if (it.status == null && p.status != null && p.status !== '') it.status = p.status;
      });
      var out = new Map();
      items.forEach(function (it, item) {
        out.set(item, it.n && it.s === 0 && gtIs(it.status, 'Discontinued') ? 'Y' : 'N');
      });
      return out;
    }
    function stampPost(list) {
      var disc = discByItem(list);
      list.forEach(function (p) { p[DISC] = disc.get(p.item); });
    }
    function avgOf(acc) { return acc.n ? acc.s / acc.n : null; }
    function finalize(list) {
      var disc = discByItem(list);
      var itemRows = [];
      disc.forEach(function (v, item) { if (v === 'N') itemRows.push({ item: item, disc: v }); });
      var keep = new Set(src.postFilter(itemRows, function (r) { return r.disc; }).map(function (r) { return r.item; }));
      var groups = new Map();
      list.forEach(function (p) {
        if (!keep.has(p.item)) return;
        var key = JSON.stringify(p.g);
        var r = groups.get(key);
        if (!r) {
          r = { conveyable: p.g[0], toteable: p.g[1], pickType: p.g[2], acc: {}, items: new Set() };
          AVGS.forEach(function (a) { r.acc[a.key] = { s: 0, n: 0 }; });
          groups.set(key, r);
        }
        AVGS.forEach(function (a) { r.acc[a.key].s += p.acc[a.key].s; r.acc[a.key].n += p.acc[a.key].n; });
        if (p.item) r.items.add(p.item);
      });
      return Array.from(groups.values()).map(function (r) {
        AVGS.forEach(function (a) { r[a.key] = cols && cols.avgs.indexOf(a) !== -1 ? avgOf(r.acc[a.key]) : null; });
        r.distinctItems = r.items.size;
        return r;
      });
    }

    var partials = null;
    function loaded(list) {
      partials = list;
      stampPost(partials);
      src.setRows(partials);
      return finalize(src.filter(partials));
    }
    function giveUp(err) {
      if (err && (err.isTimeout || err.isFatal)) src.failed();
      throw err;
    }

    var table = WR.createDataTable({
      root: root,
      prefix: 'wiec',
      route: ROUTE,
      dataset: DATASET,
      noun: 'EQC rows',
      autoLoad: false,
      noRange: true,
      rangeLabel: '',
      frozen: 1,
      label: 'EQC Data',
      regionLabelId: 'wi-sec-eqc-title',
      defaultSort: { key: 'conveyable', dir: 'asc' },
      tieBreak: function (a, b) {
        return T.textCompare(a.toteable, b.toteable) || T.textCompare(a.pickType, b.pickType);
      },
      columns: [
        T.textCol('conveyable', 'Conveyable Flag'),
        T.textCol('toteable', 'Toteable'),
        T.textCol('pickType', 'MOD Pick Type')
      ].concat(AVGS.map(function (a) { return S.numberCol(a.key, a.label, Q); }))
        .concat([S.numberCol('distinctItems', 'Distinct Items', Q)]),
      totalRow: function (rows) {
        if (!rows.length) return null;
        var t = { items: new Set() };
        AVGS.forEach(function (a) {
          var acc = { s: 0, n: 0 };
          rows.forEach(function (r) { acc.s += r.acc[a.key].s; acc.n += r.acc[a.key].n; });
          t[a.key] = cols && cols.avgs.indexOf(a) !== -1 ? avgOf(acc) : null;
        });
        rows.forEach(function (r) { r.items.forEach(function (i) { t.items.add(i); }); });
        t.distinctItems = t.items.size;
        return t;
      },
      noSearch: true,
      search: function () { return ''; },
      searchPlaceholder: '',
      summary: function (rows) {
        var items = new Set();
        rows.forEach(function (r) { r.items.forEach(function (i) { items.add(i); }); });
        return '<strong>' + Q.format(items.size) + '</strong> distinct ' + (items.size === 1 ? 'item' : 'items');
      },
      attempts: function () {
        if (partials) return [{ name: 'filters', run: function () { return Promise.resolve(finalize(src.filter(partials))); } }];
        return [
          { name: 'grouped SQL query', run: function () {
            return resolveColumns().then(sqlPartials).then(loaded).catch(giveUp);
          } },
          { name: 'row-level SQL query', run: function () {
            return resolveColumns().then(function (c) {
              var fields = fieldsFor(c);
              return wiSql(DATASET, 'SELECT ' + fields.map(WR.sqlName).join(', ') + ' FROM ' + DATASET + whereSql(c.map))
                .then(function (rows) {
                  return loaded(rowPartials(c, rows.map(function (values) {
                    var o = {};
                    fields.forEach(function (f, i) { o[f] = values[i]; });
                    return o;
                  })));
                });
            }).catch(giveUp);
          } },
          { name: 'row-level download', run: function () {
            return resolveColumns().then(function (c) {
              var url = '/data/v1/' + DATASET + '?fields=' + fieldsFor(c).map(encodeURIComponent).join(',');
              return WR.withTimeout(domo.get(url)).then(function (rows) {
                if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
                return loaded(rowPartials(c, rows));
              });
            }).catch(function (err) { src.failed(); throw err; });
          } }
        ];
      }
    });
    src.onChange(function () { if (partials) table.reload(); });
    table.filterSource = src;
    return table;
  }


  function luNorm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); }

  function luColumns() {
    if (luColumnsPromise) return luColumnsPromise;
    luColumnsPromise = WR.listColumns('warehouseinventprod').then(function (names) {
      var m = { names: names };
      Object.keys(LU_COLS).forEach(function (k) {
        var hit = null;
        LU_COLS[k].names.forEach(function (want) {
          if (!hit) hit = names.filter(function (c) { return luNorm(c) === luNorm(want); })[0] || null;
        });
        m[k] = hit;
      });
      return m;
    }, function (err) {
      console.warn('warehouseinventprod: could not read its columns; using the expected names.', err);
      luColumnsPromise = null;
      var m = { names: null };
      Object.keys(LU_COLS).forEach(function (k) { m[k] = k === 'level' ? null : LU_COLS[k].names[0]; });
      return m;
    });
    return luColumnsPromise;
  }
  function luRequire(m, keys) {
    var lacking = keys.filter(function (k) { return !m[k]; }).map(function (k) { return LU_COLS[k].names[0]; });
    if (!lacking.length) return;
    var e = new Error('These columns were not found in the warehouseinventprod dataset: ' + lacking.join(', ') +
      '. Send the dataset column names the Domo card uses for them.' +
      (m.names ? '\n\nColumns available in warehouseinventprod: ' + m.names.join(', ') : ''));
    e.isFatal = true;
    throw e;
  }
  function luFilterCols(m) {
    return LU_FILTER_KEYS.filter(function (k) { return m[k]; }).map(function (k) {
      return { key: k, col: m[k], field: LU_COLS[k].field };
    });
  }

  function luLocationRows() {
    if (!luShared) {
      luShared = luColumns().then(loadLuRows).catch(function (err) { luShared = null; throw err; });
    }
    return luShared;
  }
  function loadLuRows(m) {
    var DATASET = 'warehouseinventprod';
    var keys = Object.keys(LU_COLS).filter(function (k) { return m[k]; });
    var fields = keys.map(function (k) { return m[k]; });
    var list = fields.map(WR.sqlName).join(', ');
    function keepGoing(what) {
      return function (err) {
        if (err && (err.isFatal || err.isTimeout)) throw err;
        console.warn(DATASET + ': ' + what + ' failed; trying the next way.', err);
      };
    }
    return wiSql(DATASET, 'SELECT ' + list + ' FROM ' + DATASET + ' GROUP BY ' + list)
      .catch(function (err) {
        keepGoing('grouped SQL query')(err);
        return wiSql(DATASET, 'SELECT ' + list + ' FROM ' + DATASET);
      })
      .catch(function (err) {
        keepGoing('row-level SQL query')(err);
        var url = '/data/v1/' + DATASET + '?fields=' + fields.map(encodeURIComponent).join(',');
        return WR.withTimeout(domo.get(url)).then(function (rows) {
          if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
          return rows.map(function (o) { return fields.map(function (f) { return o[f]; }); });
        });
      })
      .then(function (values) {
        var seen = new Set(), rows = [];
        values.forEach(function (v) {
          var key = JSON.stringify(v);
          if (seen.has(key)) return;
          seen.add(key);
          var r = {};
          keys.forEach(function (k, i) { r[LU_COLS[k].field] = v[i] == null ? '' : String(v[i]); });
          rows.push(r);
        });
        return { rows: rows, map: m };
      });
  }

  function createUtilizationTable(spec) {
    var root = report.querySelector('[data-table="' + spec.table + '"]');
    if (!root || !WR.createDataTable || !WR.tableSource) return null;
    var T = WR.dataTable;
    var S = WR.tableSource;
    var Q = S.qtyFmt;
    var DATASET = 'warehouseinventprod';
    var WITH = 'Location with Items', WITHOUT = 'Location without Items';
    var pct = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 0 });
    var src = luBar.addSource();
    var dimFields = spec.dims.map(function (d) { return LU_COLS[d.key].field; });

    function row(dimVals, locations, empty, inUse) {
      var r = { locations: locations, empty: empty, inUse: inUse, sortTie: 0 };
      spec.dims.forEach(function (d, i) { r[d.key] = T.text(dimVals[i]); });
      r.utilization = r.locations ? r.inUse / r.locations : null;
      r._group = r[spec.dims[0].key];
      return r;
    }
    function subtotalRow(group, locations, empty, inUse) {
      var r = row([group], locations, empty, inUse);
      var first = spec.dims[0].key;
      r[first] = (r._group || '(Blank)') + ' Total';
      spec.dims.slice(1).forEach(function (d) { r[d.key] = ''; });
      r._sub = true;
      return r;
    }
    var grand = null;
    function utilClass(r) {
      var u = r.utilization;
      if (u == null) return '';
      return u <= 0.5 ? 'util-low' : u < 0.9 ? 'util-mid' : 'util-high';
    }

    function countRows(rows) {
      function counter(dimVals) { return { dims: dimVals, all: new Set(), empty: new Set(), inUse: new Set() }; }
      function add(g, loc, lineType) {
        g.all.add(loc);
        if (gtIs(lineType, WITHOUT)) g.empty.add(loc);
        else if (gtIs(lineType, WITH)) g.inUse.add(loc);
      }
      var groups = new Map(), subs = new Map(), all = counter([]);
      rows.forEach(function (r) {
        var dimVals = dimFields.map(function (f) { return r[f]; });
        var key = JSON.stringify(dimVals);
        var g = groups.get(key);
        if (!g) { g = counter(dimVals); groups.set(key, g); }
        var s = subs.get(dimVals[0]);
        if (!s) { s = counter([dimVals[0]]); subs.set(dimVals[0], s); }
        if (r._loc === '') return;
        add(g, r._loc, r._line);
        add(s, r._loc, r._line);
        add(all, r._loc, r._line);
      });
      var out = Array.from(groups.values()).map(function (g) {
        return row(g.dims, g.all.size, g.empty.size, g.inUse.size);
      });
      if (spec.subtotals) subs.forEach(function (s) { out.push(subtotalRow(s.dims[0], s.all.size, s.empty.size, s.inUse.size)); });
      grand = spec.total ? row([], all.all.size, all.empty.size, all.inUse.size) : null;
      return out;
    }

    var base = null;
    function loaded(shared) {
      luRequire(shared.map, ['location', 'lineType']
        .concat(spec.dims.map(function (d) { return d.key; }))
        .concat(spec.filters.map(function (f) { return f.key; })));
      var tests = spec.filters.map(function (f) { return { field: LU_COLS[f.key].field, values: new Set(f.values) }; });
      base = shared.rows.filter(function (r) {
        return tests.every(function (t) { return t.values.has(r[t.field]); });
      });
      src.setColumns(luFilterCols(shared.map).map(function (c) { return c.field; }));
      src.setRows(base);
      return countRows(src.filter(base));
    }

    var table = WR.createDataTable({
      root: root,
      prefix: spec.prefix,
      route: ROUTE,
      dataset: DATASET,
      noun: 'rows',
      autoLoad: false,
      noRange: true,
      rangeLabel: '',
      label: spec.label,
      regionLabelId: spec.regionLabelId,
      defaultSort: { key: spec.dims[0].key, dir: 'asc' },
      tieBreak: function (a, b) {
        for (var i = 1; i < spec.dims.length; i++) {
          var c = T.textCompare(a[spec.dims[i].key], b[spec.dims[i].key]);
          if (c) return c;
        }
        return 0;
      },
      columns: spec.dims.map(function (d, i) {
        var col = T.textCol(d.key, d.label);
        if (i === 0) return col;
        var show = col.display;
        col.display = function (r) { return r._sub ? '' : show(r); };
        return col;
      }).concat([
        S.numberCol('locations', 'Locations', Q),
        S.numberCol('empty', 'Empty Locations', Q),
        S.numberCol('inUse', 'In Use Locations', Q),
        Object.assign(S.numberCol('utilization', 'Utilization', pct), { exportType: 'percent', cellClass: utilClass })
      ]),
      noSearch: true,
      search: function () { return ''; },
      searchPlaceholder: '',
      rowClass: function (r) { return r._sub ? 'subtotal-row' : ''; },
      arrange: spec.subtotals ? function (sorted) {
        var order = [], byGroup = new Map(), subs = new Map();
        sorted.forEach(function (r) {
          if (r._sub) { subs.set(r._group, r); return; }
          if (!byGroup.has(r._group)) { byGroup.set(r._group, []); order.push(r._group); }
          byGroup.get(r._group).push(r);
        });
        var out = [];
        order.forEach(function (g) {
          out.push.apply(out, byGroup.get(g));
          if (subs.has(g)) out.push(subs.get(g));
        });
        return out;
      } : null,
      totalRow: spec.total ? function () { return grand; } : null,
      summary: function (rows) {
        var n = 0;
        if (grand) n = grand.locations;
        else rows.forEach(function (r) { if (!r._sub) n += r.locations; });
        return '<strong>' + Q.format(n) + '</strong> locations';
      },
      attempts: function () {
        if (base) return [{ name: 'filters', run: function () { return Promise.resolve(countRows(src.filter(base))); } }];
        return [{ name: 'location query', run: function () {
          return luLocationRows().then(loaded).catch(function (err) { src.failed(); throw err; });
        } }];
      }
    });
    src.onChange(function () { if (base) table.reload(); });
    table.filterSource = src;
    return table;
  }

  function createModUtilizationTable() {
    return createUtilizationTable({
      table: 'lu-mod', prefix: 'lum', label: 'MOD Location Utilization', regionLabelId: 'lu-sec-r1a-title',
      dims: [
        { key: 'zone', label: 'ZoneId' },
        { key: 'zone3', label: 'AdditionalZone3' }
      ],
      filters: [
        { key: 'inBlock', values: ['Active'] },
        { key: 'outBlock', values: ['Active'] },
        { key: 'zone', values: ['MOD1', 'MOD2', 'MOD3', 'MOD4', 'MODMEZ'] }
      ]
    });
  }

  function createProfileUtilizationTable() {
    return createUtilizationTable({
      table: 'lu-profile', prefix: 'lup', label: 'Location Profile Utilization', regionLabelId: 'lu-sec-r1b-title',
      dims: [{ key: 'profile', label: 'LocProfileId' }],
      filters: [
        { key: 'inBlock', values: ['Active'] },
        { key: 'zone',
          values: ['Zone-Out', 'Zone1', 'Zone2', 'Zone3', 'Zone4', 'Zone5', 'Zone6', 'Zone8', 'Zone9'] }
      ]
    });
  }

  function createInactiveInputTable() {
    var root = report.querySelector('[data-table="lu-inactive"]');
    if (!root || !WR.createDataTable || !WR.tableSource) return null;
    var T = WR.dataTable;
    var S = WR.tableSource;
    var Q = S.qtyFmt;
    var DATASET = 'warehouseinventprod';
    var IN_BLOCK = ['Do not use', 'Inactive'];
    var STATUS = ['Empty', 'Picking', 'Storage', 'Undetermined'];
    var ZONES_OUT = ['MOD1', 'MOD2'];
    var WITH = 'Location with Items';
    var COLS = {
      location: ['wMSLocationId', 'wMSLocation'], item: ['ABC Item ID', 'ItemId'], name: ['Item Name'],
      phys: ['PHYSICALINVENT'], lineType: ['Location Line Type'], inBlock: ['InputBlockingCauseId'],
      status: ['Location Status'], zone: ['ZoneId', 'Zone ID']
    };
    function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); }
    var cols = null;
    function resolveColumns() {
      if (cols) return Promise.resolve(cols);
      return WR.listColumns(DATASET).then(function (names) {
        var m = {}, lacking = [];
        Object.keys(COLS).forEach(function (k) {
          var hit = null;
          COLS[k].forEach(function (want) {
            if (!hit) hit = names.filter(function (c) { return norm(c) === norm(want); })[0] || null;
          });
          m[k] = hit;
          if (!hit) lacking.push(COLS[k][0]);
        });
        if (lacking.length) {
          var e = new Error('These columns were not found in the ' + DATASET + ' dataset: ' + lacking.join(', ') +
            '. Send the dataset column names the Domo card uses for them.\n\nColumns available in ' + DATASET + ': ' + names.join(', '));
          e.isFatal = true;
          throw e;
        }
        return m;
      }, function () {
        var m = {};
        Object.keys(COLS).forEach(function (k) { m[k] = COLS[k][0]; });
        return m;
      }).then(function (m) {
        return luColumns().then(function (lm) { m.filters = luFilterCols(lm); cols = m; return m; });
      });
    }
    var src = luBar.addSource();
    function inList(list) { return ' IN (' + list.map(WR.sqlText).join(', ') + ')'; }
    function whereSql(m) {
      var n = WR.sqlName, st = n(m.status), z = n(m.zone);
      return ' WHERE ' + n(m.inBlock) + inList(IN_BLOCK) +
        ' AND (' + st + ' IS NULL OR ' + st + ' = ' + WR.sqlText('') + ' OR ' + st + inList(STATUS) + ')' +
        ' AND (' + z + ' IS NULL OR ' + z + ' NOT' + inList(ZONES_OUT) + ')';
    }
    function row(loc, item, name, phys) {
      var p = gtNum(phys);
      return { location: T.text(loc), item: T.text(item), name: T.text(name), phys: p, sortTie: 0 };
    }

    var partials = null;
    function partial(m, loc, item, name, fvals) {
      var p = { loc: loc, item: item, name: name, s: 0, n: 0, inUse: false };
      m.filters.forEach(function (f, j) { p[f.field] = fvals[j] == null ? '' : String(fvals[j]); });
      return p;
    }
    function finalize(list) {
      var groups = new Map();
      list.forEach(function (p) {
        var key = JSON.stringify([T.text(p.loc), T.text(p.item), T.text(p.name)]);
        var g = groups.get(key);
        if (!g) { g = { p: p, s: 0, n: 0, inUse: false }; groups.set(key, g); }
        g.s += p.s; g.n += p.n;
        if (p.inUse) g.inUse = true;
      });
      return Array.from(groups.values()).filter(function (g) { return g.inUse; }).map(function (g) {
        return row(g.p.loc, g.p.item, g.p.name, g.n ? g.s : null);
      });
    }
    function loaded(m, list) {
      partials = list;
      src.setColumns(m.filters.map(function (f) { return f.field; }));
      src.setRows(partials);
      return finalize(src.filter(partials));
    }
    function giveUp(err) {
      if (err && (err.isTimeout || err.isFatal)) src.failed();
      throw err;
    }

    var table = WR.createDataTable({
      root: root,
      prefix: 'lui',
      route: ROUTE,
      dataset: DATASET,
      noun: 'locations',
      autoLoad: false,
      noRange: true,
      rangeLabel: '',
      label: 'Items in Inactive Input Locations',
      regionLabelId: 'lu-sec-r1c-title',
      defaultSort: { key: 'location', dir: 'asc' },
      tieBreak: function (a, b) { return T.textCompare(a.item, b.item) || T.textCompare(a.name, b.name); },
      columns: [
        T.textCol('location', 'wMSLocationId'),
        T.textCol('item', 'ABC Item ID'),
        T.textCol('name', 'Item Name', { wide: true }),
        S.numberCol('phys', 'PHYSICALINVENT', Q)
      ],
      noSearch: true,
      search: function () { return ''; },
      searchPlaceholder: '',
      summary: function (rows) {
        var locs = new Set();
        rows.forEach(function (r) { if (r.location) locs.add(r.location); });
        return '<strong>' + Q.format(locs.size) + '</strong> location' + (locs.size === 1 ? '' : 's');
      },
      attempts: function () {
        if (partials) return [{ name: 'filters', run: function () { return Promise.resolve(finalize(src.filter(partials))); } }];
        return [
          { name: 'grouped SQL query', run: function () {
            return resolveColumns().then(function (m) {
              var n = WR.sqlName, loc = n(m.location);
              var dims = [loc, n(m.item), n(m.name)].concat(m.filters.map(function (f) { return n(f.col); }));
              var k = m.filters.length;
              var sql = 'SELECT ' + dims.join(', ') + ', SUM(' + n(m.phys) + '), COUNT(' + n(m.phys) + '), ' +
                'COUNT(DISTINCT CASE WHEN ' + n(m.lineType) + ' = ' + WR.sqlText(WITH) + ' THEN ' + loc + ' END)' +
                ' FROM ' + DATASET + whereSql(m) + ' GROUP BY ' + dims.join(', ');
              return wiSql(DATASET, sql).then(function (rows) {
                return loaded(m, rows.map(function (v) {
                  var p = partial(m, v[0], v[1], v[2], v.slice(3, 3 + k));
                  p.s = gtNum(v[3 + k]) || 0;
                  p.n = gtNum(v[4 + k]) || 0;
                  p.inUse = (gtNum(v[5 + k]) || 0) >= 1;
                  return p;
                }));
              });
            }).catch(giveUp);
          } },
          { name: 'row-level SQL query', run: function () {
            return resolveColumns().then(function (m) {
              var k = m.filters.length;
              var fields = [m.location, m.item, m.name].concat(m.filters.map(function (f) { return f.col; }), [m.phys, m.lineType]);
              var sql = 'SELECT ' + fields.map(WR.sqlName).join(', ') + ' FROM ' + DATASET + whereSql(m);
              return wiSql(DATASET, sql).then(function (rows) {
                var groups = new Map();
                rows.forEach(function (v) {
                  var key = JSON.stringify(v.slice(0, 3 + k).map(T.text));
                  var p = groups.get(key);
                  if (!p) { p = partial(m, v[0], v[1], v[2], v.slice(3, 3 + k)); groups.set(key, p); }
                  var phys = gtNum(v[3 + k]);
                  if (phys != null) { p.s += phys; p.n += 1; }
                  if (v[0] != null && v[0] !== '' && gtIs(v[4 + k], WITH)) p.inUse = true;
                });
                return loaded(m, Array.from(groups.values()));
              });
            }).catch(function (err) { src.failed(); throw err; });
          } }
        ];
      }
    });
    src.onChange(function () { if (partials) table.reload(); });
    table.filterSource = src;
    return table;
  }

  function createZoneUtilizationTable() {
    return createUtilizationTable({
      table: 'lu-zone', prefix: 'luz', label: 'Zone ID Utilization', regionLabelId: 'lu-sec-r2a-title',
      dims: [
        { key: 'zone1', label: 'AdditionalZone1' },
        { key: 'profile', label: 'LocProfileId' }
      ],
      filters: [
        { key: 'inBlock', values: ['Active'] },
        { key: 'zone',
          values: ['Zone1', 'Zone2', 'Zone3', 'Zone4', 'Zone5', 'Zone6', 'Zone8', 'Zone9'] }
      ],
      subtotals: true,
      total: true
    });
  }

  function createAisleLevelUtilizationTable() {
    return createUtilizationTable({
      table: 'lu-aisle', prefix: 'lua', label: 'Zone ID Utilization by Aisle and Level', regionLabelId: 'lu-sec-r2b-title',
      dims: [
        { key: 'zone1', label: 'AdditionalZone1' },
        { key: 'zone2', label: 'AdditionalZone2' },
        { key: 'profile', label: 'LocProfileId' }
      ],
      filters: [
        { key: 'inBlock', values: ['Active'] },
        { key: 'outBlock', values: ['Active'] },
        { key: 'zone',
          values: ['Aisle10', 'Zone1', 'Zone2', 'Zone3', 'Zone4', 'Zone5', 'Zone6', 'Zone7', 'Zone8', 'Zone10'] }
      ],
      subtotals: true,
      total: true
    });
  }

  function createGroupedTable(filterBar, spec) {
    var root = report.querySelector('[data-table="' + spec.table + '"]');
    if (!root || !WR.createDataTable || !WR.tableSource) return null;

    var T = WR.dataTable;
    var S = WR.tableSource;
    var Q = S.qtyFmt;
    var DATASET = spec.dataset;
    var derived = spec.derived || {};
    var postDefs = spec.post || {};
    var missingNote = document.getElementById(spec.missingNoteId);

    var COLS = spec.cols.map(function (c) {
      return { key: c[0], label: c[1], kind: c[2], names: c[4] ? c[3] : [c[1]].concat(c[3] || []),
        derive: derived[c[0]], post: postDefs[c[0]] };
    });
    var INPUTS = spec.inputs || [];
    var ALL = COLS.concat(INPUTS);
    function byKey(key) { return ALL.filter(function (c) { return c.key === key; })[0]; }
    function labelOf(key) { return byKey(key).label; }
    function isComputed(c) { return !!(c.derive || c.post); }
    var SUMS = COLS.filter(function (c) { return c.kind === 'sum'; });
    var DIMS = COLS.filter(function (c) { return c.kind !== 'sum' && c.kind !== 'post'; })
      .concat(INPUTS.filter(function (c) { return c.group; }));
    var POSTS = COLS.filter(function (c) { return c.post; });

    function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); }
    function findColumn(cols, names) {
      for (var i = 0; i < names.length; i++) if (cols.indexOf(names[i]) !== -1) return names[i];
      for (var j = 0; j < names.length; j++) {
        var want = norm(names[j]);
        var hit = cols.filter(function (c) { return norm(c) === want; })[0];
        if (hit) return hit;
      }
      return null;
    }

    var src = filterBar.addSource();
    var cols = null;
    function settle(out, names) {
      var unusable = [];
      COLS.forEach(function (c) {
        if (!isComputed(c)) { out.has[c.key] = !!out.map[c.key]; return; }
        var lacking = (c.derive || c.post).needs.filter(function (k) { return !out.map[k]; });
        out.has[c.key] = !lacking.length;
        if (lacking.length) unusable.push(c.label + ' (needs ' + lacking.map(labelOf).join(', ') + ')');
      });
      INPUTS.forEach(function (c) { if (c.group) out.has[c.key] = !!out.map[c.key]; });
      filterBar.columns().forEach(function (label) {
        var d = COLS.filter(function (c) { return isComputed(c) && c.label === label; })[0];
        if (d && d.kind === 'sum') return;
        if (d) {
          if (out.has[d.key]) out.filters.push(d.post ? { label: label, post: d.key } : { label: label, dimKey: d.key });
          return;
        }
        var col = null;
        if (names) col = findColumn(names, [label]);
        else {
          var own = COLS.filter(function (c) { return c.label === label && !isComputed(c); })[0];
          if (own) col = own.names[0];
        }
        if (col) out.filters.push({ label: label, col: col });
      });
      return unusable;
    }
    function showMissing(missing, names) {
      if (!missingNote) return;
      missingNote.hidden = !missing.length;
      missingNote.textContent = missing.length
        ? 'Not found in the ' + DATASET + ' dataset, so left blank: ' + missing.join(', ') +
          '. They may be renamed or beast modes on the Domo card. Columns in ' + DATASET + ': ' + names.join(', ') + '.'
        : '';
    }
    function resolveColumns() {
      if (cols) return Promise.resolve(cols);
      return WR.listColumns(DATASET).then(function (names) {
        var out = { map: {}, has: {}, filters: [] };
        var missing = [];
        ALL.forEach(function (c) {
          if (isComputed(c)) return;
          out.map[c.key] = findColumn(names, c.names);
          if (!out.map[c.key]) missing.push(c.label);
        });
        var lacking = spec.required.filter(function (k) { return !out.map[k]; });
        if (lacking.length) {
          var e = new Error('These columns were not found in the ' + DATASET + ' dataset: ' + lacking.map(labelOf).join(', ') +
            '. Send the dataset column names the Domo card uses for them.\n\nColumns available in ' + DATASET + ': ' + names.join(', '));
          e.isFatal = true;
          throw e;
        }
        showMissing(missing.concat(settle(out, names)), names);
        return out;
      }, function (err) {
        console.warn(DATASET + ': could not read its columns, so the card labels are used as column names.', err);
        var out = { map: {}, has: {}, filters: [] };
        ALL.forEach(function (c) { if (!isComputed(c)) out.map[c.key] = c.names[0]; });
        settle(out, null);
        return out;
      }).then(function (out) {
        cols = out;
        src.setColumns(out.filters.map(function (f) { return f.label; }),
          out.filters.filter(function (f) { return f.post; }).map(function (f) { return f.label; }));
        return out;
      });
    }
    function present(list, c) { return list.filter(function (x) { return c.has[x.key]; }); }
    function sqlCol(m) { return function (k) { return WR.sqlName(m[k]); }; }
    function rowVal(m, x) { return function (k) { return x[m[k]]; }; }
    function dimSql(d, m) { return d.derive ? d.derive.sql(sqlCol(m)) : WR.sqlName(m[d.key]); }
    function dimRow(d, m, x) { return d.derive ? d.derive.row(rowVal(m, x)) : x[m[d.key]]; }
    function checkRange(m, range) {
      if (!spec.dateField || range.all || m[spec.dateField.key]) return;
      var e = new Error(spec.dateField.label + ' was not found in the ' + DATASET +
        ' dataset, so this date range can\'t be applied. Choose All time, or send the column name the Domo card uses.');
      e.isFatal = true;
      throw e;
    }
    function rangeSql(m, range) {
      if (!spec.dateField || range.all) return [];
      var d = WR.sqlName(m[spec.dateField.key]);
      return [d + ' >= ' + WR.sqlText(range.from), d + ' < ' + WR.sqlText(T.isoLocal(T.addDays(T.parseIso(range.to), 1)))];
    }
    function inRange(m, x, range) {
      if (!spec.dateField || range.all) return true;
      var t = T.toTime(x[m[spec.dateField.key]]);
      var day = t ? T.isoLocal(t) : null;
      return !!day && day >= range.from && day <= range.to;
    }
    function whereSql(m, range) {
      var w = (spec.where ? [spec.where.sql(sqlCol(m))] : []).concat(rangeSql(m, range));
      return w.length ? ' WHERE ' + w.join(' AND ') : '';
    }
    function inBackground(m, x, range) { return (!spec.where || spec.where.row(rowVal(m, x))) && inRange(m, x, range); }

    function newPartial(dims, filterVals) {
      var p = { dims: dims, acc: {} };
      SUMS.forEach(function (s) { p.acc[s.key] = { s: 0, n: 0 }; });
      Object.keys(filterVals).forEach(function (k) { p[k] = filterVals[k]; });
      return p;
    }
    function dimValue(c, v) {
      if (c.kind === 'text') return T.text(v);
      if (c.kind === 'date' || c.kind === 'datetime') return T.toTime(v);
      return gtNum(v);
    }
    function groupRows(list) {
      var groups = new Map();
      list.forEach(function (p) {
        var key = JSON.stringify(p.dims);
        var g = groups.get(key);
        if (!g) {
          g = { dims: p.dims, acc: {} };
          SUMS.forEach(function (s) { g.acc[s.key] = { s: 0, n: 0 }; });
          groups.set(key, g);
        }
        SUMS.forEach(function (s) { g.acc[s.key].s += p.acc[s.key].s; g.acc[s.key].n += p.acc[s.key].n; });
      });
      var out = new Map();
      groups.forEach(function (g, key) {
        var r = { sortTie: 0 };
        DIMS.forEach(function (c, i) { r[c.key] = g.dims[i]; });
        SUMS.forEach(function (s) { var a = g.acc[s.key]; r[s.key] = a.n ? a.s : null; });
        POSTS.forEach(function (c) { r[c.key] = cols && cols.has[c.key] ? c.post.compute(r) : ''; });
        out.set(key, r);
      });
      return out;
    }
    function finalize(list) {
      var rows = Array.from(groupRows(list).values());
      return src.postFilter(rows, function (r, label) {
        var c = POSTS.filter(function (x) { return x.label === label; })[0];
        return c ? r[c.key] : null;
      });
    }
    function stampPost(list) {
      var posts = POSTS.filter(function (c) { return cols && cols.has[c.key]; });
      if (!posts.length) return;
      var rows = groupRows(list);
      list.forEach(function (p) {
        var r = rows.get(JSON.stringify(p.dims));
        posts.forEach(function (c) { p[c.label] = r[c.key]; });
      });
    }

    function sqlPartials(c, range) {
      var n = WR.sqlName, m = c.map;
      var dims = present(DIMS, c);
      var groupBy = dims.map(function (d) { return dimSql(d, m); });
      var at = {};
      dims.forEach(function (d, i) { if (!d.derive) at[m[d.key]] = i; });
      c.filters.forEach(function (f) {
        if (f.col && at[f.col] == null) { at[f.col] = groupBy.length; groupBy.push(n(f.col)); }
      });
      var sums = present(SUMS, c);
      var select = groupBy.concat(sums.map(function (s) {
        return 'SUM(' + (s.derive ? s.derive.sql(sqlCol(m)) : n(m[s.key])) + ')';
      }));
      var sql = 'SELECT ' + select.join(', ') + ' FROM ' + DATASET + whereSql(m, range) + ' GROUP BY ' + groupBy.join(', ');
      return wiSql(DATASET, sql).then(function (rows) {
        return rows.map(function (v) {
          var dimVals = DIMS.map(function (d) {
            var i = dims.indexOf(d);
            return dimValue(d, i === -1 ? null : v[i]);
          });
          var vals = {};
          c.filters.forEach(function (f) {
            if (f.post) return;
            vals[f.label] = f.dimKey ? dimVals[DIMS.indexOf(byKey(f.dimKey))] : v[at[f.col]];
          });
          var p = newPartial(dimVals, vals);
          sums.forEach(function (s, j) {
            var x = gtNum(v[groupBy.length + j]);
            p.acc[s.key] = { s: x || 0, n: x == null ? 0 : 1 };
          });
          return p;
        });
      });
    }

    function rowPartials(c, rows, range) {
      var m = c.map;
      var groups = new Map();
      rows.forEach(function (x) {
        if (!inBackground(m, x, range)) return;
        var dims = DIMS.map(function (d) { return dimValue(d, c.has[d.key] ? dimRow(d, m, x) : null); });
        var vals = {};
        c.filters.forEach(function (f) {
          if (f.post) return;
          vals[f.label] = f.dimKey ? dims[DIMS.indexOf(byKey(f.dimKey))] : x[f.col];
        });
        var key = JSON.stringify([dims, c.filters.map(function (f) {
          var v = vals[f.label];
          return v == null ? null : String(v);
        })]);
        var g = groups.get(key);
        if (!g) { g = newPartial(dims, vals); groups.set(key, g); }
        SUMS.forEach(function (s) {
          var v = s.derive ? (c.has[s.key] ? gtNum(s.derive.row(rowVal(m, x))) : null)
            : m[s.key] ? gtNum(x[m[s.key]]) : null;
          if (v != null) { g.acc[s.key].s += v; g.acc[s.key].n += 1; }
        });
      });
      return Array.from(groups.values());
    }

    function fieldsFor(c) {
      var f = [];
      Object.keys(c.map).forEach(function (k) { var col = c.map[k]; if (col && f.indexOf(col) === -1) f.push(col); });
      c.filters.forEach(function (x) { if (x.col && f.indexOf(x.col) === -1) f.push(x.col); });
      return f;
    }

    var partials = null;
    var partialsRange = null;
    function loaded(list) {
      partials = list;
      stampPost(partials);
      src.setRows(partials);
      return finalize(src.filter(partials));
    }
    function giveUp(err) {
      if (err && (err.isTimeout || err.isFatal)) src.failed();
      throw err;
    }
    function compareDim(c, x, y) {
      if (c.kind === 'text') return T.textCompare(x, y);
      if (c.kind === 'date' || c.kind === 'datetime') { x = x ? x.getTime() : null; y = y ? y.getTime() : null; }
      return (x == null ? -Infinity : x) - (y == null ? -Infinity : y) || 0;
    }

    var table = WR.createDataTable({
      root: root,
      prefix: spec.prefix,
      route: ROUTE,
      dataset: DATASET,
      noun: spec.count.many,
      autoLoad: false,
      noRange: !spec.dateField,
      rangeLabel: spec.dateField ? spec.dateField.label : '',
      presets: ['today', 'yesterday', 'last7', 'last30', 'month', 'lastMonth', 'all'],
      defaultPreset: (spec.dateField && spec.dateField.preset) || 'all',
      frozen: 2,
      label: spec.label,
      regionLabelId: spec.regionLabelId,
      defaultSort: { key: spec.sortKey, dir: spec.sortDir || 'asc' },
      tieBreak: function (a, b) {
        var then = spec.thenBy || [];
        for (var j = 0; j < then.length; j++) {
          var t = compareDim(byKey(then[j]), a[then[j]], b[then[j]]);
          if (t) return t;
        }
        for (var i = 0; i < DIMS.length; i++) {
          var d = compareDim(DIMS[i], a[DIMS[i].key], b[DIMS[i].key]);
          if (d) return d;
        }
        return 0;
      },
      columns: COLS.map(function (c) {
        if (c.kind === 'text' || c.kind === 'post') {
          return T.textCol(c.key, c.label, (spec.wide || []).indexOf(c.key) !== -1 ? { wide: true } : undefined);
        }
        if (c.kind === 'date' || c.kind === 'datetime') return T.dateCol(c.key, c.label, c.kind === 'datetime');
        var money = c.kind === 'money' || (spec.money || []).indexOf(c.key) !== -1;
        return S.numberCol(c.key, c.label, money ? S.money : Q);
      }),
      noSearch: true,
      search: function () { return ''; },
      searchPlaceholder: '',
      summary: function (rows) {
        var seen = new Set(), n = 0;
        rows.forEach(function (r) { if (r[spec.count.key]) { seen.add(r[spec.count.key]); n += 1; } });
        if (!spec.count.all) n = seen.size;
        return '<strong>' + Q.format(n) + '</strong> ' + (n === 1 ? spec.count.one : spec.count.many);
      },
      attempts: function (range) {
        var key = range.all ? 'all' : range.from + '/' + range.to;
        if (partials && key === partialsRange) {
          return [{ name: 'filters', run: function () { return Promise.resolve(finalize(src.filter(partials))); } }];
        }
        function withColumns(run) {
          return resolveColumns().then(function (c) { checkRange(c.map, range); return run(c); });
        }
        function keep(list) { partialsRange = key; return loaded(list); }
        return [
          { name: 'grouped SQL query', run: function () {
            return withColumns(function (c) { return sqlPartials(c, range); }).then(keep).catch(giveUp);
          } },
          { name: 'row-level SQL query', run: function () {
            return withColumns(function (c) {
              var fields = fieldsFor(c);
              return wiSql(DATASET, 'SELECT ' + fields.map(WR.sqlName).join(', ') + ' FROM ' + DATASET + whereSql(c.map, range))
                .then(function (rows) {
                  return keep(rowPartials(c, rows.map(function (values) {
                    var o = {};
                    fields.forEach(function (f, i) { o[f] = values[i]; });
                    return o;
                  }), range));
                });
            }).catch(giveUp);
          } },
          { name: 'row-level download', run: function () {
            return withColumns(function (c) {
              var url = '/data/v1/' + DATASET + '?fields=' + fieldsFor(c).map(encodeURIComponent).join(',');
              return WR.withTimeout(domo.get(url)).then(function (rows) {
                if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
                return keep(rowPartials(c, rows, range));
              });
            }).catch(function (err) { src.failed(); throw err; });
          } }
        ];
      }
    });
    src.onChange(function () { if (partials) table.reload(); });
    table.filterSource = src;
    return table;
  }
})();
