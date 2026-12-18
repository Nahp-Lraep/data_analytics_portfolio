(function () {
  'use strict';

  var REQUEST_TIMEOUT_MS = 60000;

  function esc(v) {
    return String(v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function withTimeout(promise, ms) {
    var limit = ms || REQUEST_TIMEOUT_MS;
    var timer;
    var timeout = new Promise(function (_, reject) {
      timer = setTimeout(function () {
        var e = new Error('no response from Domo after ' + (limit / 1000) + ' seconds');
        e.isTimeout = true;
        reject(e);
      }, limit);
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

  function hasDomo() {
    return typeof domo !== 'undefined' && typeof domo.get === 'function';
  }

  function sqlRows(alias, sql) {
    return withTimeout(domo.post('/sql/v1/' + alias, sql, { contentType: 'text/plain' }))
      .then(function (res) {
        if (!res || !Array.isArray(res.rows)) throw new Error('unexpected SQL response (no rows)');
        return res.rows;
      });
  }

  var CACHE_DB = 'warehouseApp.sqlCache';
  var CACHE_STORE = 'results';
  var CACHE_MAX_CELLS = 1000000;
  var CACHE_MAX_AGE_MS = 3 * 864e5;
  var cacheDb = null;
  function openCache() {
    if (cacheDb) return cacheDb;
    cacheDb = new Promise(function (resolve, reject) {
      if (typeof indexedDB === 'undefined') { reject(new Error('no IndexedDB')); return; }
      var req = indexedDB.open(CACHE_DB, 1);
      req.onupgradeneeded = function () { req.result.createObjectStore(CACHE_STORE, { keyPath: 'key' }); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
      req.onblocked = function () { reject(new Error('IndexedDB blocked')); };
    });
    cacheDb.then(function (db) {
      var tx = db.transaction(CACHE_STORE, 'readwrite');
      var store = tx.objectStore(CACHE_STORE);
      var cutoff = Date.now() - CACHE_MAX_AGE_MS;
      store.openCursor().onsuccess = function (e) {
        var cur = e.target.result;
        if (!cur) return;
        if (!(cur.value.savedAt > cutoff)) cur.delete();
        cur.continue();
      };
    }).catch(function (err) { console.warn('Saved query results unavailable; every table queries Domo.', err); });
    return cacheDb;
  }
  function cacheGet(key) {
    return openCache().then(function (db) {
      return new Promise(function (resolve) {
        var req = db.transaction(CACHE_STORE, 'readonly').objectStore(CACHE_STORE).get(key);
        req.onsuccess = function () { resolve(req.result || null); };
        req.onerror = function () { resolve(null); };
      });
    }).catch(function () { return null; });
  }
  function cachePut(entry) {
    openCache().then(function (db) {
      db.transaction(CACHE_STORE, 'readwrite').objectStore(CACHE_STORE).put(entry);
    }).catch(function (err) { console.warn('Could not save query results.', err); });
  }
  var datasetVersions = {};
  function datasetVersion(datasetId) {
    if (!datasetVersions[datasetId]) {
      datasetVersions[datasetId] = withTimeout(domo.get('/domo/datasources/v1/' + datasetId), 8000).then(function (meta) {
        var d = meta && parseTimestamp(meta.lastUpdated || meta.dataLastUpdated || meta.lastTouched);
        return d ? d.getTime() : null;
      }).catch(function (err) {
        console.warn('Dataset ' + datasetId + ': last-updated time unavailable, so query results are not saved.', err);
        return null;
      });
    }
    return datasetVersions[datasetId];
  }
  function cachedSqlRows(alias, datasetId, sql) {
    var key = alias + '\n' + sql;
    return Promise.all([datasetVersion(datasetId), cacheGet(key)]).then(function (got) {
      var version = got[0], saved = got[1];
      if (version != null && saved && saved.version === version && Array.isArray(saved.rows)) {
        console.info(alias + ': saved query results used (dataset not refreshed since they were saved).');
        return saved.rows;
      }
      return sqlRows(alias, sql).then(function (rows) {
        var cells = rows.length * (rows[0] ? rows[0].length : 0);
        if (version != null && cells <= CACHE_MAX_CELLS) {
          cachePut({ key: key, version: version, savedAt: Date.now(), rows: rows });
        }
        return rows;
      });
    });
  }

  function runAttempts(label, attempts, onProgress) {
    var failures = [];
    function tryAttempt(i) {
      var a = attempts[i];
      var started = performance.now();
      if (onProgress) onProgress(i + 1, attempts.length, a.name);
      return a.run()
        .then(function (records) {
          console.info(label + ': ' + a.name + ' returned ' + records.length +
            ' rows in ' + Math.round(performance.now() - started) + ' ms');
          return records;
        })
        .catch(function (e) {
          console.warn(label + ': ' + a.name + ' failed.', e);
          if (e && e.isFatal) throw e;
          failures.push(a.name + ': ' + describeError(e));
          if ((e && e.isTimeout) || i + 1 >= attempts.length) {
            throw new Error('The data could not be loaded. ' + failures.join(' | '));
          }
          return tryAttempt(i + 1);
        });
    }
    return tryAttempt(0);
  }

  var columnLists = {};
  function listColumns(alias) {
    if (!columnLists[alias]) {
      columnLists[alias] = withTimeout(domo.get('/data/v1/' + alias + '?limit=1'), 20000).then(function (rows) {
        if (!Array.isArray(rows) || !rows.length) throw new Error('no rows returned');
        return Object.keys(rows[0]);
      });
      columnLists[alias].catch(function () { delete columnLists[alias]; });
    }
    return columnLists[alias].then(function (cols) { return cols.slice(); });
  }

  function explainColumnError(alias, err) {
    var text = describeError(err);
    if (!/invalid column|does not exist in the mapping|couldn't be tied/i.test(text) || !hasDomo()) {
      return Promise.resolve(text);
    }
    return listColumns(alias)
      .then(function (cols) {
        return text + '\n\nColumns available in ' + alias + ': ' + cols.join(', ');
      })
      .catch(function () { return text; });
  }

  var stampFormat = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
  });
  var stampFormatWithYear = new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit'
  });
  function formatStamp(d) {
    return (d.getFullYear() === new Date().getFullYear() ? stampFormat : stampFormatWithYear).format(d);
  }

  function parseTimestamp(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number' || /^\d+$/.test(String(v))) {
      var n = Number(v);
      if (n < 1e12) n *= 1000;
      return new Date(n);
    }
    var d = new Date(String(v).replace(' ', 'T'));
    return isNaN(d) ? null : d;
  }

  function loadDatasetUpdated(alias, datasetId) {
    return withTimeout(domo.get('/domo/datasources/v1/' + datasetId))
      .then(function (meta) {
        var d = meta && parseTimestamp(meta.lastUpdated || meta.dataLastUpdated || meta.lastTouched);
        if (!d) throw new Error('dataset details have no last-updated time');
        return d;
      })
      .catch(function (err) {
        console.warn(alias + ': dataset details unavailable, trying _BATCH_LAST_RUN_.', err);
        return sqlRows(alias, 'SELECT MAX(`_BATCH_LAST_RUN_`) FROM ' + alias).then(function (rows) {
          var d = rows[0] && parseTimestamp(rows[0][0]);
          if (!d) throw new Error('no _BATCH_LAST_RUN_ value');
          return d;
        });
      });
  }

  function showDatasetUpdated(tileId, alias, datasetId) {
    var tile = document.getElementById(tileId);
    if (!tile) return;
    var label = tile.querySelector('.card-meta-text');
    if (!hasDomo()) { label.textContent = 'Update time unavailable'; return; }
    loadDatasetUpdated(alias, datasetId)
      .then(function (d) {
        label.innerHTML = 'Updated <strong>' + esc(formatStamp(d)) + '</strong>';
        tile.title = alias + ' dataset last updated ' + d.toString();
      })
      .catch(function (err) {
        console.warn(alias + ': could not determine when the dataset was last updated.', err);
        label.textContent = 'Update time unavailable';
      });
  }

  var CHEVRON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  var openMultiSelects = [];
  var optionCompare = new Intl.Collator('en', { numeric: true, sensitivity: 'base' }).compare;
  function createMultiSelect(opts) {
    var root = opts.root;
    var id = opts.id;
    var options = [];
    var universe = null;
    var sel = null;
    var draft;
    root.classList.add('quick-filter');
    root.innerHTML =
      '<span class="qf-label" id="' + id + '-label">' + esc(opts.label) + '</span>' +
      '<button type="button" class="qf-button" aria-haspopup="true" aria-expanded="false" ' +
        'aria-controls="' + id + '-menu" aria-labelledby="' + id + '-label ' + id + '-value">' +
        '<span class="qf-value" id="' + id + '-value">All</span>' + CHEVRON +
      '</button>' +
      '<div class="qf-menu" id="' + id + '-menu" hidden>' +
        '<div class="qf-search" hidden><input type="search" placeholder="Search ' + esc(opts.label) + '&hellip;" ' +
          'aria-label="Search ' + esc(opts.label) + '" /></div>' +
        '<div class="qf-actions">' +
          '<button type="button" data-act="all">Select all</button>' +
          '<button type="button" data-act="none">None</button>' +
          '<button type="button" data-act="reset" title="Back to the default: ' +
            esc(opts.defaultSel ? Array.from(opts.defaultSel).join(', ') : 'All') + '">Reset</button>' +
        '</div>' +
        '<ul class="qf-options" role="group" aria-labelledby="' + id + '-label"></ul>' +
        '<p class="qf-none" hidden>No matches</p>' +
        '<div class="qf-footer">' +
          '<button type="button" class="btn-text qf-cancel" data-act="cancel">Cancel</button>' +
          '<button type="button" class="btn-apply" data-act="apply">Apply</button>' +
        '</div>' +
      '</div>';
    var el = {
      button: root.querySelector('.qf-button'),
      value: root.querySelector('.qf-value'),
      menu: root.querySelector('.qf-menu'),
      searchWrap: root.querySelector('.qf-search'),
      search: root.querySelector('.qf-search input'),
      list: root.querySelector('.qf-options'),
      none: root.querySelector('.qf-none')
    };

    function current() { return draft !== undefined ? draft : sel; }
    function allValues() { return universe || options; }
    function normalize(s) {
      var every = allValues();
      return s && every.length && every.every(function (v) { return s.has(v); }) ? null : s;
    }
    function shown(v) { return v === '' ? '(Blank)' : opts.format ? opts.format(v) : v; }
    function renderLabel() {
      var text;
      if (!sel) text = 'All';
      else if (!sel.size) text = 'None selected';
      else if (sel.size <= 2) text = Array.from(sel).map(shown).join(', ');
      else text = sel.size + ' selected';
      el.value.textContent = text;
      root.classList.toggle('is-changed', !!sel);
    }
    function renderList() {
      var c = current();
      el.list.innerHTML = options.map(function (v) {
        return '<li><label class="qf-option"><input type="checkbox" value="' + esc(v) + '"' +
          (!c || c.has(v) ? ' checked' : '') + ' /><span>' + esc(shown(v)) + '</span></label></li>';
      }).join('');
      el.searchWrap.hidden = options.length <= 8;
      filterList();
    }
    function filterList() {
      var q = el.searchWrap.hidden ? '' : el.search.value.trim().toLowerCase();
      var count = 0;
      el.list.querySelectorAll('li').forEach(function (li) {
        var match = !q || li.textContent.toLowerCase().indexOf(q) !== -1;
        li.hidden = !match;
        if (match) count++;
      });
      el.none.hidden = count > 0;
    }
    function open() {
      openMultiSelects.forEach(function (m) { if (m !== api) m.close(); });
      draft = sel ? new Set(sel) : null;
      el.search.value = '';
      renderList();
      el.menu.hidden = false;
      el.button.setAttribute('aria-expanded', 'true');
      if (!el.searchWrap.hidden) el.search.focus();
    }
    function close() {
      if (el.menu.hidden) return;
      draft = undefined;
      el.menu.hidden = true;
      el.button.setAttribute('aria-expanded', 'false');
    }
    function apply() {
      sel = normalize(draft === undefined ? sel : draft);
      close();
      renderLabel();
      el.button.focus();
      opts.onApply(sel);
    }

    root.addEventListener('click', function (e) {
      if (e.target.closest('.qf-button')) { if (el.menu.hidden) open(); else close(); return; }
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var act = b.getAttribute('data-act');
      if (act === 'apply') { apply(); return; }
      if (act === 'cancel') { close(); el.button.focus(); return; }
      if (act === 'reset') {
        draft = opts.defaultSel ? new Set(opts.defaultSel) : null;
        el.search.value = '';
        renderList();
        return;
      }
      var searching = !el.searchWrap.hidden && el.search.value.trim() !== '';
      if (act === 'all' && !searching) {
        draft = null;
      } else {
        var visible = Array.prototype.map.call(el.list.querySelectorAll('li:not([hidden]) input'), function (i) { return i.value; });
        var next = current() ? new Set(current()) : new Set(options);
        visible.forEach(function (v) { if (act === 'all') next.add(v); else next.delete(v); });
        draft = normalize(next);
      }
      el.list.querySelectorAll('input').forEach(function (i) { i.checked = !draft || draft.has(i.value); });
    });
    root.addEventListener('change', function (e) {
      if (e.target.type !== 'checkbox') return;
      var next = current() ? new Set(current()) : new Set(options);
      if (e.target.checked) next.add(e.target.value); else next.delete(e.target.value);
      draft = normalize(next);
    });
    el.search.addEventListener('input', filterList);
    root.addEventListener('keydown', function (e) {
      if (el.menu.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); el.button.focus(); }
      else if (e.key === 'Enter' && !e.target.closest('button')) { e.preventDefault(); apply(); }
    });
    document.addEventListener('click', function (e) { if (!root.contains(e.target)) close(); });

    var api = {
      setOptions: function (values, allValues) {
        universe = allValues ? Array.from(new Set(allValues)) : null;
        var all = new Set(values);
        if (sel) sel.forEach(function (v) { all.add(v); });
        options = Array.from(all).sort(function (a, b) {
          if (a === '') return b === '' ? 0 : 1;
          if (b === '') return -1;
          return optionCompare(a, b) * (opts.descending ? -1 : 1);
        });
        if (!el.menu.hidden) renderList();
        renderLabel();
      },
      selection: function () { return sel; },
      setSelection: function (s) { sel = s; close(); renderLabel(); },
      close: close
    };
    openMultiSelects.push(api);
    return api;
  }

  function createReportFilters(opts) {
    var filters = opts.filters;
    var loaded = {};
    var tables = {};
    function refresh(names) { names.forEach(function (t) { if (tables[t]) tables[t].refresh(); }); }
    filters.forEach(function (f) {
      f.value = f.value || function (r) { return r[f.key] == null ? '' : String(r[f.key]); };
      f.sel = null;
      var holder = document.createElement('div');
      opts.root.appendChild(holder);
      f.ms = createMultiSelect({
        root: holder,
        id: opts.id + '-' + f.key,
        label: f.label,
        format: f.format,
        descending: f.descending,
        onApply: function (sel) { f.sel = sel; fillOptions(); refresh(f.tables); }
      });
    });
    function fillOptions() {
      filters.forEach(function (f) {
        var seen = new Set(), every = new Set();
        f.tables.forEach(function (t) {
          var others = filters.filter(function (g) { return g !== f && g.sel && g.tables.indexOf(t) !== -1; });
          (loaded[t] || []).forEach(function (r) {
            var v = f.value(r);
            every.add(v);
            for (var i = 0; i < others.length; i++) {
              if (!others[i].sel.has(others[i].value(r))) return;
            }
            seen.add(v);
          });
        });
        f.ms.setOptions(Array.from(seen), Array.from(every));
      });
    }
    window.WR.addResettable(opts.route, {
      isChanged: function () { return filters.some(function (f) { return f.sel; }); },
      reset: function () {
        filters.forEach(function (f) { f.sel = null; f.ms.setSelection(null); });
        fillOptions();
        refresh(Object.keys(tables));
      }
    });
    return {
      rowFilter: function (name) {
        var mine = filters.filter(function (f) { return f.tables.indexOf(name) !== -1; });
        return function (r) {
          for (var i = 0; i < mine.length; i++) {
            if (mine[i].sel && !mine[i].sel.has(mine[i].value(r))) return false;
          }
          return true;
        };
      },
      onRows: function (name) {
        return function (rows) {
          loaded[name] = rows;
          fillOptions();
        };
      },
      addTable: function (name, table) { tables[name] = table; }
    };
  }

  var TABS_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9V6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 9h18"/></svg>';
  Array.prototype.forEach.call(document.querySelectorAll('.report-tabs'), function (list) {
    var n = list.querySelectorAll('[role="tab"]').length;
    if (n < 2) return;
    var label = document.createElement('p');
    label.className = 'report-tabs-label';
    label.id = list.id + '-hint';
    label.innerHTML = TABS_ICON + '<span>This report has <strong>' + n + ' tabs</strong></span>' +
      '<span class="rtl-sep" aria-hidden="true">&middot;</span><span class="rtl-hint">Click a tab to switch views</span>';
    list.parentNode.insertBefore(label, list);
    list.setAttribute('aria-describedby', label.id);
  });

  var reports = {};
  var defaultTitle = document.title;
  var startHooks = [];

  function registerReport(route, config) { reports[route] = config; }
  function reportRoutes() { return Object.keys(reports); }
  function reportConfig(route) { return reports[route] || null; }
  function onStart(fn) { startHooks.push(fn); }

  function route() {
    var current = reports[location.hash] || null;
    var landing = document.getElementById('landing');
    var nav = document.getElementById('site-nav');

    Object.keys(reports).forEach(function (r) {
      var cfg = reports[r];
      var open = cfg === current;
      if (!open && !cfg.main.hidden && cfg.onClose) cfg.onClose();
      cfg.main.hidden = !open;
    });
    landing.hidden = !!current;

    var navHref = current && current.nav ? current.nav : '#reports';
    nav.querySelectorAll('a').forEach(function (a) {
      var on = a.getAttribute('href') === navHref;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    nav.classList.remove('open');
    var toggle = document.querySelector('.nav-toggle');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');

    if (current) {
      document.title = current.title + ' | ' + defaultTitle;
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (current.onOpen) current.onOpen();
      if (current.onOpenTools) current.onOpenTools();
    } else {
      document.title = defaultTitle;
      var target = location.hash && document.getElementById(location.hash.slice(1));
      if (target) target.scrollIntoView();
    }
  }

  function syncHeaderHeight() {
    var header = document.querySelector('.site-header');
    if (header) document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px');
  }

  function startRouter() {
    startHooks.forEach(function (fn) { fn(); });
    window.addEventListener('hashchange', route);
    window.addEventListener('resize', syncHeaderHeight);
    syncHeaderHeight();
    route();
  }

  window.WR = {
    esc: esc,
    withTimeout: withTimeout,
    describeError: describeError,
    sqlName: sqlName,
    sqlText: sqlText,
    sqlRows: sqlRows,
    cachedSqlRows: cachedSqlRows,
    hasDomo: hasDomo,
    runAttempts: runAttempts,
    listColumns: listColumns,
    explainColumnError: explainColumnError,
    parseTimestamp: parseTimestamp,
    showDatasetUpdated: showDatasetUpdated,
    createMultiSelect: createMultiSelect,
    createReportFilters: createReportFilters,
    registerReport: registerReport,
    reportRoutes: reportRoutes,
    reportConfig: reportConfig,
    onStart: onStart,
    startRouter: startRouter
  };
})();
