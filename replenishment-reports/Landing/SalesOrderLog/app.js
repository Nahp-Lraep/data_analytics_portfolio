
var ALIAS = 'salesorders';

var LANDING_URL = '../index.html';

var BUILD = '13';

var MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];
var WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

var now = new Date();
var curY = now.getFullYear();
var curM = now.getMonth();


function $(sel) {
  return document.querySelector(sel);
}

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toText(v) {
  return v === null || v === undefined ? '' : String(v);
}

var fmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function prettyDate(d) {
  return MONTH_NAMES[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
}

function pad2(n) {
  return (n < 10 ? '0' : '') + n;
}

function ymd(d) {
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

function nameKey(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
}


var COLUMNS = [
  { label: 'ABC SO Number', names: ['ABC SO #', 'SO Number', 'Sales Order Number', 'ABC Sales Order Number'] },
  { label: 'Order Status', names: ['SO Status', 'Header Status'], badge: true },
  { label: 'Line Status', badge: true },
  { label: 'Document Status', names: ['Doc Status'], badge: true },
  { label: 'Order Class' },
  { label: 'Parent Member Name', wide: true },
  { label: 'Member PO Number', names: ['Member PO #', 'Member PO', 'Customer PO'] },
  { label: 'Business Unit' },
  { label: 'ABC PO Number', names: ['ABC PO #', 'PO Number', 'Purchase Order Number'] },
  { label: 'Supplier Name', names: ['Item Primary Supplier Name', 'Vendor Name'], wide: true },
  { label: 'Program Name', wide: true },
  { label: 'Brand Name', names: ['Brand'] },
  { label: 'SO Line Number', names: ['Line Number', 'SO Line', 'Line Num', 'Line No'] },
  { label: 'ABC Item ID', names: ['Item ID', 'Item Number'] },
  { label: 'Supplier Part Number', names: ['Supplier Part #', 'Vendor Part Number'] },
  { label: 'UPC', names: ['UPC Code', 'Item UPC'] },
  { label: 'Item Description', wide: true },
  { label: 'Ordered Quantity', names: ['Ordered Qty', 'Order Quantity', 'Order Qty'], type: 'num' },
  { label: 'Sales Price', names: ['Unit Price', 'Sales Unit Price'], type: 'money' },
  { label: 'Sales Dollars Ordered', names: ['Sales Dollars', 'Ordered Dollars', 'Ordered Sales Dollars'], type: 'money' },
  { label: 'Customer Ordered Qty', use: 'SSI EDI Quantity', type: 'num' },
  { label: 'Invoiced Qty', names: ['Invoiced Quantity', 'Invoice Qty'], type: 'num' },
  { label: 'Invoiced Dollars', names: ['Invoice Dollars', 'Invoiced Sales Dollars'], type: 'money' },
  { label: 'Customer Sales Price', use: 'SSI EDI Price', type: 'money' },
  { label: 'Order Date', names: ['SO Date', 'Order Created Date'], type: 'date' },
  { label: 'Site ID' },
  { label: 'Warehouse ID' },
  { label: 'Header Requested Ship Date', names: ['Requested Ship Date'], type: 'date' },
  { label: 'Header Due Date', names: ['Due Date'], type: 'date' },
  { label: 'First Invoice Date', names: ['First Invoiced Date'], type: 'date' },
  { label: 'Order Reference', names: ['Order Ref', 'Customer Reference'] },
  { label: 'Pallet Label', names: ['Palet Label'] },
  { label: 'Created By', use: 'Order Taker' },
  { label: 'Inventory Planner', names: ['Invetory Planner', 'Inventory Planner Name'] },
  { label: 'Item Load ID', names: ['Load ID'] },
  { label: 'Item Load Status', names: ['Load Status'] },
  { label: 'Delivery Address Location ID', names: ['SO Delivery Address Location ID', 'Delivery Location ID'] },
  { label: 'Delivery Address Name', names: ['SO Delivery Address Name'], wide: true },
  { label: 'Delivery Address', names: ['SO Delivery Address'], wide: true }
];

var columns = COLUMNS;
columns.forEach(function (c) {
  c.type = c.type || 'text';
  c.num = c.type === 'num' || c.type === 'money';
  c.field = null;
});

function colIndex(label) {
  return columns.indexOf(colByLabel(label));
}

function hasData(c) {
  return !!(c.field || c.compute);
}

function colByLabel(label) {
  return columns.filter(function (c) { return c.label === label; })[0];
}

var SORT_LABELS = ['ABC SO Number', 'SO Line Number'];

var FROZEN_COLS = 0;
columns.forEach(function (c, i) { if (i < FROZEN_COLS) c.frozen = i; });

function baseClasses(c) {
  var cls = [c.num ? 'num' : 'text'];
  if (c.type === 'date') cls.push('date');
  if (c.wide) cls.push('wide');
  if (c.frozen !== undefined) {
    cls.push('frz', 'frz-' + c.frozen);
    if (c.frozen === FROZEN_COLS - 1) cls.push('frz-last');
  }
  return cls;
}

function updateFreezeOffsets() {
  var css = '';
  var left = 0;
  for (var i = 0; i < FROZEN_COLS; i++) {
    var th = document.querySelector('#grid thead th[data-col="' + i + '"]');
    if (!th) return;
    css += '.frz-' + i + '{left:' + left + 'px}';
    left += th.getBoundingClientRect().width;
  }
  var style = document.getElementById('frz-style');
  if (!style) {
    style = document.createElement('style');
    style.id = 'frz-style';
    document.head.appendChild(style);
  }
  style.textContent = css;
}

var resizeTimer;
window.addEventListener('resize', function () {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(updateFreezeOffsets, 150);
});

function renderHeader() {
  $('#grid thead').innerHTML = '<tr>' + columns.map(function (c, i) {
    var tip = hasData(c) || !fieldsResolved ? '' : ' title="No matching field in the dataset"';
    return '<th class="' + baseClasses(c).join(' ') + (fieldsResolved && !hasData(c) ? ' missing' : '') + '" data-col="' + i + '"' + tip + '>' + esc(c.label) + '</th>';
  }).join('') + '</tr>';
  updateFreezeOffsets();
}


var datasetColumns = [];
var fieldsResolved = false;

function findField(label, names) {
  var byKey = {};
  datasetColumns.forEach(function (c) { if (!byKey[nameKey(c)]) byKey[nameKey(c)] = c; });
  var tries = [label].concat(names || []);
  for (var i = 0; i < tries.length; i++) {
    var hit = byKey[nameKey(tries[i])];
    if (hit) return hit;
  }
  return null;
}

function resolveFields() {
  return abcColumns(ALIAS)
    .then(function (res) {
      datasetColumns = (res && res.columns) || [];
      columns.forEach(function (c) {
        if (c.compute) return;
        c.field = c.use ? findField(c.use) : findField(c.label, c.names);
      });
      FILTERS.forEach(function (f) {
        if (f.type !== 'date') { f.col = f.use ? findField(f.use) : findField(f.label, f.names); return; }
        f.dateCols = {};
        f.dates.forEach(function (d) { f.dateCols[d.label] = findField(d.label, d.names); });
        f.col = f.dates.map(function (d) { return f.dateCols[d.label]; }).filter(Boolean)[0] || null;
      });
      fieldsResolved = true;
      mappedCols = columns.filter(function (c) { return c.field; });
      showFieldNotice();
    });
}

function showFieldNotice() {
  var missingCols = columns.filter(function (c) { return !hasData(c); }).map(function (c) { return c.label; });
  var missingFilters = FILTERS.filter(function (f) { return !f.col; }).map(function (f) { return f.label; });
  var el = $('#field-notice');
  if (!missingCols.length && !missingFilters.length) { el.hidden = true; return; }
  console.warn('Sales Order Log: fields not found in the dataset.',
    '\nColumns:', missingCols, '\nFilters:', missingFilters, '\nDataset columns:', datasetColumns);
  el.hidden = false;
  el.innerHTML = '<strong>Not found in the dataset:</strong> ' +
    (missingCols.length ? missingCols.length + ' column' + (missingCols.length === 1 ? '' : 's') + ' (' + esc(missingCols.join(', ')) + ')' : '') +
    (missingCols.length && missingFilters.length ? '; ' : '') +
    (missingFilters.length ? 'filter' + (missingFilters.length === 1 ? '' : 's') + ' ' + esc(missingFilters.join(', ')) : '') +
    '. These show "–" until the field names are matched.';
}


var mappedCols = [];

var numFormats = {};
function numFormat(decimals) {
  if (!numFormats[decimals]) numFormats[decimals] = new Intl.NumberFormat('en-US', { maximumFractionDigits: decimals });
  return numFormats[decimals];
}
var moneyFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });

function formatDate(v) {
  var s = String(v);
  var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[2] + '/' + m[3] + '/' + m[1];
  if (/^\d{11,}$/.test(s)) {
    var d = new Date(Number(s));
    return pad2(d.getUTCMonth() + 1) + '/' + pad2(d.getUTCDate()) + '/' + d.getUTCFullYear();
  }
  return s;
}

function cellHtml(c, v) {
  var cls = baseClasses(c);
  if (!hasData(c) || v === null || v === undefined || v === '') {
    return '<td class="' + cls.concat('zero').join(' ') + '">–</td>';
  }
  if (c.num) {
    var n = Number(v);
    if (isNaN(n)) return '<td class="' + cls.join(' ') + '">' + esc(v) + '</td>';
    if (n === 0) cls.push('zero');
    if (n < 0) cls.push('neg');
    var text = c.type === 'money' ? moneyFormat.format(n) : numFormat(c.decimals || 2).format(n);
    return '<td class="' + cls.join(' ') + '">' + text + '</td>';
  }
  if (c.type === 'date') return '<td class="' + cls.join(' ') + '">' + esc(formatDate(v)) + '</td>';
  if (c.badge) return '<td class="' + cls.join(' ') + '">' + statusBadge(String(v)) + '</td>';
  return '<td class="' + cls.join(' ') + '">' + esc(v) + '</td>';
}


var STATUS_RULES = [
  { match: /cancel/i, cls: 'gray' },
  { match: /invoice/i, cls: 'green' },
  { match: /receiv|ship|pick|pack/i, cls: 'teal' },
  { match: /open|back ?order/i, cls: 'blue' },
  { match: /hold|block|suspend/i, cls: 'red' }
];
var STATUS_PALETTE = ['purple', 'amber', 'pink', 'indigo', 'lime', 'orange'];

function statusClass(status) {
  for (var i = 0; i < STATUS_RULES.length; i++) {
    if (STATUS_RULES[i].match.test(status)) return STATUS_RULES[i].cls;
  }
  var h = 0;
  for (var j = 0; j < status.length; j++) h = (h * 31 + status.charCodeAt(j)) >>> 0;
  return STATUS_PALETTE[h % STATUS_PALETTE.length];
}

function statusBadge(status) {
  return '<span class="pill pill-' + statusClass(status) + '">' + esc(status) + '</span>';
}

var REPLEN_RULES = [
  { match: /close ?out/i, cls: 'pink' },
  { match: /stock ?out/i, cls: 'purple' },
  { match: /launch/i, cls: 'teal' },
  { match: /not replenish/i, cls: 'amber' },
  { match: /direct/i, cls: 'blue' },
  { match: /discontinu|obsolete|inactive|delete/i, cls: 'gray' },
  { match: /hold|block|suspend/i, cls: 'red' },
  { match: /new|pending|setup/i, cls: 'purple' },
  { match: /replenish/i, cls: 'green' }
];
var REPLEN_PALETTE = ['teal', 'purple', 'pink', 'indigo', 'lime', 'orange'];

function replenBadge(status) {
  var cls = null;
  for (var i = 0; i < REPLEN_RULES.length && !cls; i++) if (REPLEN_RULES[i].match.test(status)) cls = REPLEN_RULES[i].cls;
  if (!cls) {
    var h = 0;
    for (var j = 0; j < status.length; j++) h = (h * 31 + status.charCodeAt(j)) >>> 0;
    cls = REPLEN_PALETTE[h % REPLEN_PALETTE.length];
  }
  return '<span class="pill pill-' + cls + '">' + esc(status) + '</span>';
}

function updateRowCount(text) {
  var el = $('#row-count');
  if (!el) return;
  if (text !== undefined) { el.textContent = text; return; }
  el.textContent = totalRows !== null
    ? fmt.format(totalRows) + ' row' + (totalRows === 1 ? '' : 's')
    : tableRows.length ? fmt.format(tableRows.length) + '+ rows \u00B7 counting...' : 'Counting rows...';
}

function renderMessage(html, isError) {
  updateRowCount(/match the current filters/.test(html) ? '0 rows' : '');
  $('#grid tbody').innerHTML =
    '<tr><td class="empty" colspan="' + columns.length + '">' +
      '<div class="ladder-msg"><div class="match-count' + (isError ? ' error' : '') + '">' + html + '</div></div>' +
    '</td></tr>';
}


var progress = { running: false, shown: 0, target: 0, next: 0, label: 'Loading data', timer: null };

function progressStart(label) {
  progress.label = label || 'Loading data';
  if (progress.running) return;
  progress.running = true;
  progress.shown = 0;
  progress.target = 0;
  progress.next = 30;
  progress.timer = setInterval(progressTick, 120);
  progressRender();
}

function progressSet(target, next) {
  progress.target = Math.max(progress.target, target);
  progress.next = Math.max(next, progress.target);
}

function progressTick() {
  var p = progress;
  var cap = Math.min(p.next - 0.5, 99);
  if (p.shown < p.target) p.shown += Math.max(1, (p.target - p.shown) * 0.35);
  else if (p.shown < cap) p.shown += (cap - p.shown) * 0.04;
  progressRender();
}

function progressRender() {
  var pct = Math.min(100, Math.floor(progress.shown));
  var el = $('#status');
  el.className = 'status';
  el.style.display = '';
  el.innerHTML =
    '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '">' +
      '<span class="progress-label">' + esc(progress.label) + '</span>' +
      '<div class="progress-track"><span style="width:' + pct + '%"></span></div>' +
      '<span class="progress-pct">' + pct + '%</span>' +
    '</div>';
}

function progressStop() {
  if (progress.timer) clearInterval(progress.timer);
  progress.timer = null;
  progress.running = false;
}

function progressDone() {
  if (!progress.running) return;
  progressSet(100, 100);
  progress.shown = 100;
  progressRender();
  progressStop();
  setTimeout(function () { if (!progress.running) $('#status').style.display = 'none'; }, 400);
}

function progressFail() {
  progressStop();
  $('#status').style.display = 'none';
}


var PAGE_SIZE = 200;
var EXPORT_SINGLE_MAX = 50000;
var EXPORT_CHUNK = 10000;
var EXPORT_PARALLEL = 4;

var tableRows = [];
var totalRows = null;
var fetchingPage = false;
var currentWhere = '';
var currentKey = '';
var pagingMode = 'offset';

var CACHE_TTL_MS = 30 * 60 * 1000;
var CACHE_VERSION = 'v1';
var memCache = {};
var memCacheOrder = [];

function cacheKey(where) {
  return CACHE_VERSION + '|' + ymd(now) + '|' + mappedCols.map(function (c) { return c.field; }).join(',') + '|' + where;
}

function isFresh(entry) {
  return !!entry && Date.now() - entry.savedAt < CACHE_TTL_MS;
}

function memCachePut(key, entry) {
  if (!memCache[key]) memCacheOrder.push(key);
  memCache[key] = entry;
  while (memCacheOrder.length > 6) delete memCache[memCacheOrder.shift()];
}

var idbPromise = null;
function idb() {
  if (!idbPromise) {
    idbPromise = new Promise(function (resolve, reject) {
      try {
        var req = indexedDB.open('abc-so-log', 1);
        req.onupgradeneeded = function () { req.result.createObjectStore('loads'); };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      } catch (e) { reject(e); }
    });
  }
  return idbPromise;
}

var IDB_TIMEOUT_MS = 300;
function idbGet(key) {
  var lookup = idb().then(function (db) {
    return new Promise(function (resolve) {
      try {
        var r = db.transaction('loads', 'readonly').objectStore('loads').get(key);
        r.onsuccess = function () { resolve(r.result || null); };
        r.onerror = function () { resolve(null); };
      } catch (e) { resolve(null); }
    });
  }).catch(function () { return null; });
  var timeout = new Promise(function (resolve) { setTimeout(function () { resolve(null); }, IDB_TIMEOUT_MS); });
  return Promise.race([lookup, timeout]);
}

function idbPut(key, entry) {
  idb().then(function (db) {
    try {
      var store = db.transaction('loads', 'readwrite').objectStore('loads');
      store.put(entry, key);
      var cur = store.openCursor();
      cur.onsuccess = function () {
        var c = cur.result;
        if (!c) return;
        if (c.key !== key && !isFresh(c.value)) c.delete();
        c.continue();
      };
    } catch (e) {  }
  }).catch(function () {});
}

function saveProgress() {
  var entry = { savedAt: Date.now(), rows: tableRows, total: totalRows };
  memCachePut(currentKey, entry);
  idbPut(currentKey, entry);
}

function distinctSelect(where) {
  return 'SELECT DISTINCT ' + mappedCols.map(function (c, i) { return q(c.field) + ' AS f' + i; }).join(', ') +
    ' FROM ' + ALIAS + where;
}

function orderBy() {
  var sorts = SORT_LABELS.map(colByLabel).filter(function (c) { return c && c.field; });
  if (!sorts.length) sorts = [mappedCols[0]];
  return ' ORDER BY ' + sorts.map(function (c) { return q(c.field); }).join(', ');
}

function pageSql(where, offset, size) {
  var select = distinctSelect(where) + orderBy();
  return pagingMode === 'offset'
    ? select + ' LIMIT ' + size + ' OFFSET ' + offset
    : select + ' LIMIT ' + (offset + size);
}

function toTableRows(rows) {
  return rows.map(function (r) {
    var m = 0;
    var vals = columns.map(function (c) { return c.field ? r[m++] : null; });
    columns.forEach(function (c, i) { if (c.compute) vals[i] = c.compute(vals); });
    return vals;
  });
}

function fetchPage(where, offset, size) {
  return runSql(pageSql(where, offset, size))
    .then(function (rows) { return pagingMode === 'offset' ? rows : rows.slice(offset); })
    .catch(function (err) {
      if (pagingMode !== 'offset') throw err;
      console.warn('OFFSET paging not supported by the SQL API; using LIMIT-only paging', err);
      pagingMode = 'limit';
      return fetchPage(where, offset, size);
    });
}

function countSql(where) {
  return 'SELECT COUNT(*) AS n FROM (' + distinctSelect(where) + ') t';
}

function quickCountSql(where) {
  var keys = SORT_LABELS.map(colByLabel).filter(function (c) { return c && c.field; });
  if (keys.length < SORT_LABELS.length) return null;
  return 'SELECT COUNT(*) AS n FROM (SELECT DISTINCT ' + keys.map(function (c) { return q(c.field); }).join(', ') + ' FROM ' + ALIAS + where + ') t';
}

function footerRow(html) {
  return '<tr><td class="more-rows" colspan="' + columns.length + '"><div class="ladder-msg">' + html + '</div></td></tr>';
}

function renderRows() {
  if (!tableRows.length) { renderMessage('No SO lines match the current filters.'); return; }
  var parts = new Array(tableRows.length);
  for (var r = 0; r < tableRows.length; r++) {
    var vals = tableRows[r];
    var cells = new Array(columns.length);
    for (var i = 0; i < columns.length; i++) cells[i] = cellHtml(columns[i], vals[i]);
    parts[r] = '<tr>' + cells.join('') + '</tr>';
  }
  var html = parts.join('');
  var loaded = fmt.format(tableRows.length);
  if (fetchingPage) {
    html += footerRow('Showing ' + loaded + (totalRows !== null ? ' of ' + fmt.format(totalRows) : '') + ' rows · loading more...');
  } else if (totalRows === null) {
    html += footerRow('Showing ' + loaded + ' rows · counting the rest...');
  } else if (tableRows.length < totalRows) {
    html += footerRow('Showing ' + loaded + ' of ' + fmt.format(totalRows) + ' rows · scroll down to load more');
  } else {
    html += footerRow('All ' + fmt.format(totalRows) + ' rows shown');
  }
  $('#grid tbody').innerHTML = html;
  updateRowCount();
  updateFreezeOffsets();
}

var loadSeq = 0;
function loadRows() {
  var seq = ++loadSeq;
  if (!mappedCols.length) {
    renderMessage('None of the report\'s columns were found in the dataset.', true);
    progressFail();
    return;
  }
  var where = whereClause(null);
  currentWhere = where;
  currentKey = cacheKey(where);
  fetchingPage = false;
  var started = Date.now();

  function restore(entry, from) {
    tableRows = entry.rows;
    totalRows = entry.total;
    $('.table-wrap').scrollTop = 0;
    renderRows();
    updateExportButton();
    progressDone();
    console.log('Loaded ' + tableRows.length + ' rows from ' + from + ' in ' + (Date.now() - started) + 'ms');
  }

  var mem = isFresh(memCache[currentKey]) ? memCache[currentKey] : null;
  if (mem) { restore(mem, 'memory'); return; }

  progressStart('Loading data');
  progressSet(0, 5);
  tableRows = [];
  totalRows = null;
  updateExportButton();
  renderMessage('Loading SO lines...');

  idbGet(currentKey).then(function (saved) {
    if (seq !== loadSeq) return;
    if (isFresh(saved)) { memCachePut(currentKey, saved); restore(saved, 'saved results'); return; }
    progressSet(5, 55);

    var pending = 2;
    function oneDone() {
      pending--;
      if (pending === 1) progressSet(55, 99);
      else { saveProgress(); progressDone(); console.log('First page + count in ' + ((Date.now() - started) / 1000).toFixed(1) + 's'); }
    }

    fetchPage(where, 0, PAGE_SIZE)
      .then(function (rows) {
        if (seq !== loadSeq) return;
        tableRows = toTableRows(rows);
        if (rows.length < PAGE_SIZE) totalRows = rows.length;
        $('.table-wrap').scrollTop = 0;
        renderRows();
        updateExportButton();
        oneDone();
      })
      .catch(function (err) {
        if (seq !== loadSeq) return;
        console.error('Loading rows failed', err);
        progressFail();
        renderMessage('Couldn\'t load the SO lines. Check the browser console for details.', true);
      });

    var exactDone = false;
    var quick = quickCountSql(where);
    if (quick) {
      runSql(quick).then(function (rows) {
        if (seq !== loadSeq || exactDone) return;
        totalRows = rows.length ? Number(rows[0][0]) : 0;
        if (tableRows.length) renderRows(); else updateRowCount();
        updateExportButton();
      }).catch(function (err) { console.warn('Quick row count failed', err); });
    }

    runSql(countSql(where))
      .then(function (rows) {
        if (seq !== loadSeq) return;
        exactDone = true;
        var exact = rows.length ? Number(rows[0][0]) : 0;
        if (totalRows !== null && totalRows !== exact) console.log('Row count corrected: ' + totalRows + ' -> ' + exact);
        totalRows = exact;
        if (tableRows.length) renderRows();
        updateExportButton();
        oneDone();
      })
      .catch(function (err) {
        if (seq !== loadSeq) return;
        console.warn('Row count failed', err);
        oneDone();
      });
  });
}

function loadMore() {
  if (fetchingPage || !tableRows.length) return;
  if (totalRows !== null && tableRows.length >= totalRows) return;
  var seq = loadSeq;
  fetchingPage = true;
  renderRows();
  fetchPage(currentWhere, tableRows.length, PAGE_SIZE)
    .then(function (rows) {
      if (seq !== loadSeq) return;
      fetchingPage = false;
      tableRows = tableRows.concat(toTableRows(rows));
      if (rows.length < PAGE_SIZE) totalRows = tableRows.length;
      renderRows();
      updateExportButton();
      saveProgress();
    })
    .catch(function (err) {
      if (seq !== loadSeq) return;
      fetchingPage = false;
      console.error('Loading more rows failed', err);
      renderRows();
    });
}

$('.table-wrap').addEventListener('scroll', function () {
  var el = this;
  if (el.scrollTop + el.clientHeight < el.scrollHeight - 400) return;
  loadMore();
});


var exporting = false;

function updateExportButton() {
  var btn = $('#export');
  if (!btn) return;
  btn.disabled = exporting || !tableRows.length;
  btn.title = !tableRows.length ? 'No rows to export'
    : 'Download ' + (totalRows !== null ? 'the ' + fmt.format(totalRows) : 'all') + ' rows matching the filters as an Excel or CSV file';
}

function csvCell(v) {
  if (v === null || v === undefined) return '';
  var s = String(v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function fetchAllRows(where, onProgress) {
  if (totalRows !== null && tableRows.length >= totalRows) {
    onProgress(tableRows.length);
    return Promise.resolve(tableRows.slice());
  }
  if (pagingMode !== 'offset' || totalRows === null || totalRows <= EXPORT_SINGLE_MAX) {
    return runSql(distinctSelect(where) + orderBy()).then(function (rows) {
      onProgress(rows.length);
      return toTableRows(rows);
    });
  }

  var start = tableRows.length;
  var offsets = [];
  for (var o = start; o < totalRows; o += EXPORT_CHUNK) offsets.push(o);
  var pieces = new Array(offsets.length);
  var fetched = start;
  var nextPiece = 0;

  function worker() {
    if (nextPiece >= offsets.length) return Promise.resolve();
    var k = nextPiece++;
    return fetchPage(where, offsets[k], EXPORT_CHUNK).then(function (rows) {
      pieces[k] = toTableRows(rows);
      fetched += rows.length;
      onProgress(fetched);
      return worker();
    });
  }

  var workers = [];
  for (var w = 0; w < Math.min(EXPORT_PARALLEL, offsets.length); w++) workers.push(worker());

  return Promise.all(workers).then(function () {
    var all = tableRows.slice();
    pieces.forEach(function (p) { all = all.concat(p); });
    var last = pieces[pieces.length - 1];
    if (!last || last.length < EXPORT_CHUNK) return all;
    function more() {
      return fetchPage(where, all.length, EXPORT_CHUNK).then(function (rows) {
        all = all.concat(toTableRows(rows));
        onProgress(all.length);
        return rows.length < EXPORT_CHUNK ? all : more();
      });
    }
    return more();
  });
}

function fetchColumnsSubset(where, keep, onProgress) {
  var alias = {}, n = 0;
  columns.forEach(function (c, i) { if (c.field) alias[i] = 'f' + (n++); });
  var pick = keep.filter(function (i) { return alias[i] && !columns[i].compute; }).sort(function (a, b) { return a - b; });
  if (keep.some(function (i) { return columns[i].compute; }) || !pick.length) return fetchAllRows(where, onProgress);
  var sorts = SORT_LABELS.map(colIndex).filter(function (i) { return i >= 0 && alias[i]; }).map(function (i) { return 't.' + alias[i]; });
  var base = 'SELECT ' + pick.map(function (i) { return 't.' + alias[i]; }).join(', ') + ' FROM (' + distinctSelect(where) + ') t ORDER BY ' + (sorts.length ? sorts.join(', ') : 't.f0');
  function toRows(rows) {
    return rows.map(function (r) {
      var vals = columns.map(function () { return null; });
      pick.forEach(function (i, k) { vals[i] = r[k]; });
      return vals;
    });
  }
  var all = [];
  function next() {
    var sql = pagingMode === 'offset' ? base + ' LIMIT ' + EXPORT_CHUNK + ' OFFSET ' + all.length : base;
    return runSql(sql).then(function (rows) {
      all = all.concat(toRows(rows));
      onProgress(all.length);
      return pagingMode === 'offset' && rows.length === EXPORT_CHUNK ? next() : all;
    });
  }
  return next().catch(function (err) {
    console.warn('Column-subset export not supported; downloading every column instead', err);
    return fetchAllRows(where, onProgress);
  });
}

function downloadCsv(rows, keep) {
  keep = keep || columns.map(function (c, i) { return i; });
  var lines = new Array(rows.length + 1);
  lines[0] = keep.map(function (i) { return csvCell(columns[i].label); }).join(',');
  for (var r = 0; r < rows.length; r++) {
    var vals = rows[r];
    var cells = new Array(keep.length);
    for (var k = 0; k < keep.length; k++) {
      var i = keep[k];
      var v = vals[i];
      cells[k] = csvCell(columns[i].type === 'date' && v !== null && v !== undefined && v !== '' ? formatDate(v) : v);
    }
    lines[r + 1] = cells.join(',');
  }
  var blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'sales-order-log-' + ymd(now) + '.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
}

var PILL_COLORS = {
  amber: ['FEF3C7', '8A5300'], blue: ['DBEAFE', '1D4F99'], green: ['DCFCE7', '17663A'],
  gray: ['ECEFF3', '4B5563'], red: ['FDE4E1', '9A2614'], purple: ['EDE7FB', '5B3AA6'],
  teal: ['D7F5F1', '11645B'], pink: ['FCE4F1', '9B2362'], indigo: ['E3E7FC', '3340A0'],
  lime: ['ECF7D2', '4A6511'], orange: ['FFE8D6', '9A4509']
};
function pillLook(cls) {
  var p = PILL_COLORS[cls];
  return p ? { fill: p[0], color: p[1], bold: true } : null;
}

function xlsxColumn(c) {
  var types = { num: 'num', money: 'money', date: 'date' };
  var col = { label: c.label, type: types[c.type] || 'text', decimals: c.decimals };
  if (fieldsResolved && !hasData(c)) col.headFill = '5B6B80';
  if (c.num) {
    col.style = function (v) {
      if (v === null || v === undefined || v === '') return null;
      var n = Number(v);
      if (isNaN(n)) return null;
      return n === 0 ? { color: 'CBD5E1' } : n < 0 ? { color: 'B42318' } : null;
    };
  } else if (c.badge) {
    col.style = function (v) {
      return v === null || v === undefined || v === '' ? null : pillLook(statusClass(String(v)));
    };
  }
  return col;
}

function downloadXlsx(rows, keep) {
  keep = keep || columns.map(function (c, i) { return i; });
  return AbcExcel.download({
    fileName: 'sales-order-log-' + ymd(now),
    title: 'Sales Order Log',
    filters: AbcExcel.pageFilters(selected),
    sheets: [{
      name: 'Sales Order Log',
      columns: keep.map(function (i) { return xlsxColumn(columns[i]); }),
      rows: rows.map(function (vals) {
        return keep.map(function (i) {
          var v = vals[i];
          return columns[i].type === 'date' && v !== null && v !== undefined && v !== '' ? formatDate(v) : v;
        });
      })
    }]
  });
}

function exportFile(keep, format) {
  var btn = $('#export');
  if (btn.disabled) return;
  var subset = keep && keep.length < columns.length;
  exporting = true;
  btn.textContent = 'Exporting...';
  updateExportButton();
  var where = currentWhere;
  progressStop();
  progressStart('Preparing export');
  function pct(n) { return totalRows ? Math.min(97, Math.round((n / totalRows) * 97)) : 50; }
  progressSet(pct(tableRows.length), pct(tableRows.length) + 10);
  var onProgress = function (n) { progressSet(pct(n), pct(n) + 10); };
  (subset ? fetchColumnsSubset(where, keep, onProgress) : fetchAllRows(where, onProgress))
    .then(function (rows) {
      if (format === 'csv') { downloadCsv(rows, keep); return rows; }
      progressSet(98, 99);
      return downloadXlsx(rows, keep).then(function () { return rows; });
    })
    .then(function (rows) {
      progressDone();
      console.log('Exported ' + rows.length + ' rows (' + (format === 'csv' ? 'CSV' : 'Excel') + ')');
    })
    .catch(function (err) {
      console.error('Export failed', err);
      progressFail();
      alert('The export could not be completed. Check the browser console for details.');
    })
    .then(function () {
      exporting = false;
      btn.textContent = 'Export';
      updateExportButton();
    });
}

var EXPORT_COLS_KEY = 'sol-export-columns';

function savedExportCols() {
  try {
    var v = JSON.parse(window.localStorage.getItem(EXPORT_COLS_KEY));
    return Array.isArray(v) ? v : null;
  } catch (e) { return null; }
}

function openExportPicker() {
  var saved = savedExportCols();
  var box = $('#export-picker');
  box.querySelector('.ep-list').innerHTML = columns.map(function (c, i) {
    var on = !saved || saved.indexOf(c.label) !== -1;
    return '<label class="ep-item"><input type="checkbox" data-i="' + i + '"' + (on ? ' checked' : '') + '><span>' + esc(c.label) + '</span></label>';
  }).join('');
  updateExportPicker();
  box.hidden = false;
  box.querySelector('.ep-submit').focus();
}

function pickedCols() {
  return [].map.call(document.querySelectorAll('#export-picker .ep-list input:checked'), function (x) { return Number(x.getAttribute('data-i')); });
}

function updateExportPicker() {
  var n = pickedCols().length;
  var box = $('#export-picker');
  box.querySelector('.ep-count').textContent = n + ' of ' + columns.length + ' columns';
  box.querySelector('.ep-submit').disabled = !n;
}

function closeExportPicker() {
  $('#export-picker').hidden = true;
}

$('#export').addEventListener('click', function (e) {
  e.stopPropagation();
  if (!$('#export').disabled) openExportPicker();
});

$('#export-picker').addEventListener('click', function (e) {
  e.stopPropagation();
  var act = e.target.closest('[data-ep]');
  if (e.target === this || (act && act.getAttribute('data-ep') === 'cancel')) { closeExportPicker(); return; }
  if (!act) return;
  var all = document.querySelectorAll('#export-picker .ep-list input');
  if (act.getAttribute('data-ep') === 'all') [].forEach.call(all, function (x) { x.checked = true; });
  if (act.getAttribute('data-ep') === 'none') [].forEach.call(all, function (x) { x.checked = false; });
  if (act.getAttribute('data-ep') === 'submit') {
    var keep = pickedCols();
    if (!keep.length) return;
    try { window.localStorage.setItem(EXPORT_COLS_KEY, JSON.stringify(keep.map(function (i) { return columns[i].label; }))); } catch (err) {  }
    closeExportPicker();
    exportFile(keep, AbcExcel.pickedFormat());
    return;
  }
  updateExportPicker();
});
$('#export-picker').addEventListener('change', updateExportPicker);
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#export-picker').hidden) closeExportPicker(); });


function renderDateIndicators() {
  var day = now.getDate();
  var daysInMonth = new Date(curY, curM + 1, 0).getDate();
  var left = daysInMonth - day;
  var pctDone = Math.round((day / daysInMonth) * 100);

  $('#date-indicators').innerHTML =
    '<div class="date-chip">' +
      '<div class="chip-icon" aria-hidden="true"><span class="chip-icon-mon">' + MONTH_NAMES[curM].toUpperCase() + '</span>' +
        '<span class="chip-icon-day">' + day + '</span></div>' +
      '<div><div class="chip-label">Today</div>' +
        '<div class="chip-value">' + WEEKDAYS[now.getDay()] + ', ' + prettyDate(now) + '</div></div>' +
    '</div>' +
    '<div class="date-chip month-chip">' +
      '<div class="chip-body">' +
        '<div class="chip-label">Current Month</div>' +
        '<div class="chip-value">' + FULL_MONTHS[curM] + ' ' + curY + '</div>' +
        '<div class="month-progress" role="progressbar" aria-valuenow="' + pctDone + '" aria-valuemin="0" aria-valuemax="100">' +
          '<span style="width:' + pctDone + '%"></span></div>' +
        '<div class="chip-sub">Day ' + day + ' of ' + daysInMonth + ' · ' +
          (left === 0 ? 'last day' : left + ' day' + (left === 1 ? '' : 's') + ' left') + '</div>' +
      '</div>' +
    '</div>';
}


function q(col) {
  return '`' + col + '`';
}

function sqlString(s) {
  return "'" + String(s).replace(/'/g, "''") + "'";
}

function runSql(sql) {
  return domo.post('/sql/v1/' + ALIAS, sql, { contentType: 'text/plain' }).then(function (res) {
    var rows = Array.isArray(res) ? res : (res && res.rows) || [];
    return rows.map(function (r) { return Array.isArray(r) ? r : Object.keys(r).map(function (k) { return r[k]; }); });
  });
}

function inClause(col, values) {
  var nonBlank = values.filter(function (v) { return v !== ''; });
  var parts = [];
  if (nonBlank.length) parts.push(q(col) + ' IN (' + nonBlank.map(sqlString).join(', ') + ')');
  if (nonBlank.length !== values.length) parts.push(q(col) + ' IS NULL', q(col) + " = ''");
  return '(' + parts.join(' OR ') + ')';
}

function whereClause(skipId) {
  var parts = [];
  FILTERS.forEach(function (f) {
    if (f.id === skipId || !f.col) return;
    if (f.type === 'date') {
      var d = dateWhere(f, dateSel[f.id]);
      if (d) parts.push(d);
      return;
    }
    var vals = Object.keys(selected[f.id]);
    if (vals.length) parts.push(inClause(f.col, vals));
  });
  return parts.length ? ' WHERE ' + parts.join(' AND ') : '';
}


var FILTERS = [
  { id: 'date', label: 'Date Field', type: 'date', weight: 1.9,
    dates: [
      { label: 'Order Date', names: ['SO Date', 'Order Created Date'] },
      { label: 'Header Requested Ship Date', names: ['Requested Ship Date'] },
      { label: 'Header Due Date', names: ['Due Date'] },
      { label: 'First Invoice Date', names: ['First Invoiced Date'] }
    ] },
  { id: 'so', label: 'ABC SO #', names: ['ABC SO Number', 'SO Number', 'Sales Order Number'], search: 'advanced' },
  { id: 'orderClass', label: 'Order Class' },
  { id: 'orderStatus', label: 'Order Status', names: ['SO Status', 'Header Status'], pills: 'po' },
  { id: 'lineStatus', label: 'Line Status', pills: 'po' },
  { id: 'docStatus', label: 'Document Status', names: ['Doc Status'], pills: 'po', weight: 1.1 },
  { id: 'keepRemaining', label: 'Keep Remaining Sales Quantity', weight: 1.3 },
  { id: 'member', label: 'Parent Member Name', use: 'Parent Member Name', search: 'advanced', weight: 1.2 },
  { id: 'memberPo', label: 'Member PO #', names: ['Member PO Number', 'Member PO', 'Customer PO'], search: 'advanced' },
  { id: 'bu', label: 'Business Unit', search: 'simple' },
  { id: 'site', label: 'Site ID', search: 'simple' },
  { id: 'warehouse', label: 'Warehouse ID', search: 'simple' },
  { id: 'item', label: 'ABC Item ID', names: ['Item ID', 'Item Number'], search: 'advanced' },
  { id: 'part', label: 'Supplier Part #', names: ['Supplier Part Number', 'Vendor Part Number'], search: 'advanced' },
  { id: 'supplier', label: 'Supplier Name', names: ['Item Primary Supplier Name', 'Vendor Name'], search: 'advanced', weight: 1.2 },
  { id: 'brand', label: 'Brand Name', names: ['Brand'], search: 'advanced' },
  { id: 'program', label: 'Program Name', search: 'advanced' },
  { id: 'replen', label: 'Replenishment Status', pills: 'replen', weight: 1.35 }
];

var FILTER_GROUPS = [
  { title: 'Member & Location', ids: ['member', 'memberPo', 'site', 'warehouse'] },
  { title: 'Item', ids: ['bu', 'program', 'supplier', 'brand', 'replen', 'item', 'part'] },
  { title: 'Order', ids: ['orderClass', 'orderStatus', 'docStatus', 'lineStatus', 'keepRemaining', 'so'], newRow: true },
  { title: 'Date', ids: ['date'] }
];

var selected = {};
var dateSel = {};
var draft = null;
var dateDraft = null;
var openFilterId = null;
var optionCache = {};
var MAX_OPTIONS = 500;

var DEFAULT_SELECTION = { replen: ['Active', 'Launch'], site: ['10'] };

function normalizeDefault(s) {
  return String(s).replace(/\s+/g, ' ').trim().toLowerCase();
}

function matchDefaultValues() {
  return Promise.all(Object.keys(DEFAULT_SELECTION).map(function (id) {
    var f = filterById(id);
    if (!f || !f.col) return false;
    var before = DEFAULT_SELECTION[id].slice();
    var wanted = before.map(normalizeDefault);
    return loadOptions(f).then(function (values) {
      var hits = values.filter(function (v) { return wanted.indexOf(normalizeDefault(v)) !== -1; });
      if (!hits.length) { console.warn('Default ' + f.label + ' values not found in the dataset:', before); return false; }
      if (hits.slice().sort().join('\u0001') === before.slice().sort().join('\u0001')) return false;
      var untouched = sameSelection(selected[id], before.reduce(function (o, v) { o[v] = true; return o; }, {}));
      DEFAULT_SELECTION[id] = hits;
      if (!untouched) return false;
      selected[id] = {};
      hits.forEach(function (v) { selected[id][v] = true; });
      return true;
    }).catch(function (err) { console.warn('Could not check the default ' + f.label + ' values', err); return false; });
  }));
}

function defaultDate(f) {
  return { field: f.dates[0].label, from: '', to: '' };
}

function resetToDefaults() {
  FILTERS.forEach(function (f) {
    if (f.type === 'date') { dateSel[f.id] = defaultDate(f); return; }
    selected[f.id] = {};
    (DEFAULT_SELECTION[f.id] || []).forEach(function (v) { selected[f.id][v] = true; });
  });
}
resetToDefaults();

function isDefaultView() {
  return FILTERS.every(function (f) {
    if (f.type === 'date') return !isDateActive(dateSel[f.id]) && dateSel[f.id].field === f.dates[0].label;
    var want = {};
    (DEFAULT_SELECTION[f.id] || []).forEach(function (v) { want[v] = true; });
    return sameSelection(selected[f.id], want);
  });
}

function isDateActive(d) {
  return !!(d && (d.from || d.to));
}

function addDays(isoDate, n) {
  var p = isoDate.split('-');
  return ymd(new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + n));
}

function dateWhere(f, d) {
  var col = f.dateCols && f.dateCols[d.field];
  if (!col || !isDateActive(d)) return '';
  var parts = [];
  if (d.from) parts.push(q(col) + ' >= ' + sqlString(d.from));
  if (d.to) parts.push(q(col) + ' < ' + sqlString(addDays(d.to, 1)));
  return '(' + parts.join(' AND ') + ')';
}

function shortDate(iso) {
  var p = iso.split('-');
  return p[1] + '/' + p[2] + '/' + p[0];
}

function tinyDate(iso) {
  var p = iso.split('-');
  return Number(p[1]) + '/' + Number(p[2]) + '/' + p[0].slice(2);
}

function hasDatePicker(f) {
  return f.dates.length > 1;
}

function dateSummary(f, d, compact) {
  var fmtD = compact ? tinyDate : shortDate;
  var range = !isDateActive(d) ? 'All dates'
    : d.from && d.to ? fmtD(d.from) + ' – ' + fmtD(d.to)
    : d.from ? 'From ' + fmtD(d.from) : 'Through ' + fmtD(d.to);
  return hasDatePicker(f) ? d.field + ': ' + range : range;
}

function selectedCount(id) {
  return Object.keys(selected[id] || {}).length;
}

function filterById(id) {
  return FILTERS.filter(function (f) { return f.id === id; })[0];
}

function filterEl(id) {
  return document.querySelector('.filter[data-filter="' + id + '"]');
}

function optionLabel(v) {
  return v === '' ? '(Blank)' : v;
}

var MATCH_MODES = [
  { id: 'contains', label: 'Contains', word: 'containing', test: function (s, t) { return s.indexOf(t) !== -1; } },
  { id: 'starts', label: 'Begins with', word: 'beginning with', test: function (s, t) { return s.indexOf(t) === 0; } },
  { id: 'ends', label: 'Ends with', word: 'ending with', test: function (s, t) { return s.slice(-t.length) === t; } },
  { id: 'exact', label: 'Exact', word: 'exactly matching', test: function (s, t) { return s === t; } }
];

function listPanelHtml(f) {
  var search = '';
  if (f.search === 'advanced') {
    search = '<div class="filter-search">' +
      '<select class="match-mode" title="How the search text is matched">' +
        MATCH_MODES.map(function (m) { return '<option value="' + m.id + '">' + m.label + '</option>'; }).join('') +
      '</select>' +
      '<input type="search" placeholder="Search ' + esc(f.label.toLowerCase()) + '..." />' +
    '</div>';
  } else if (f.search === 'simple') {
    search = '<div class="filter-search simple"><input type="search" placeholder="Search ' + esc(f.label.toLowerCase()) + '..." /></div>';
  }
  return '<div class="filter-panel' + (search ? '' : ' no-search') + '">' + search +
    '<div class="filter-actions"><button type="button" data-act="all" class="select-all">Select all</button><button type="button" data-act="none">Clear</button></div>' +
    '<div class="filter-options"></div>' +
    '<div class="filter-footer">' +
      '<div class="filter-note"></div>' +
      '<button type="button" class="apply-btn">Apply</button>' +
    '</div>' +
  '</div>';
}

function datePanelHtml(f) {
  return '<div class="filter-panel date-panel">' +
    '<div class="date-body">' +
      (hasDatePicker(f)
        ? '<label class="date-row"><span>Date field</span>' +
            '<select class="date-field">' + f.dates.map(function (d) { return '<option value="' + esc(d.label) + '">' + esc(d.label) + '</option>'; }).join('') + '</select>' +
          '</label>'
        : '') +
      '<div class="date-range">' +
        '<label class="date-row"><span>From</span><input type="date" class="date-from" /></label>' +
        '<label class="date-row"><span>To</span><input type="date" class="date-to" /></label>' +
      '</div>' +
    '</div>' +
    '<div class="filter-actions"><span></span><button type="button" data-act="none">Clear</button></div>' +
    '<div class="filter-footer">' +
      '<div class="filter-note"></div>' +
      '<button type="button" class="apply-btn">Apply</button>' +
    '</div>' +
  '</div>';
}

function filterHtml(f) {
  return '<div class="filter' + (f.type === 'date' ? ' date-filter' : '') + '" data-filter="' + f.id + '" style="flex-grow:' + (f.weight || 1) + '">' +
    '<label class="filter-label">' + esc(f.label) + '</label>' +
    '<button type="button" class="filter-toggle"><span class="value">' + (f.type === 'date' ? esc(dateSummary(f, defaultDate(f), true)) : 'All') + '</span><span class="caret">▾</span></button>' +
    (f.type === 'date' ? datePanelHtml(f) : listPanelHtml(f)) +
  '</div>';
}

function buildFilters() {
  $('#filters').innerHTML = FILTER_GROUPS.map(function (g) {
    var n = g.ids.reduce(function (sum, id) { return sum + (filterById(id).weight || 1); }, 0);
    return (g.newRow ? '<div class="filter-break" aria-hidden="true"></div>' : '') +
      '<div class="filter-group' + (g.newRow ? ' row-start' : '') + '" style="--n:' + n + '">' +
      '<div class="filter-group-title">' + esc(g.title) + '</div>' +
      '<div class="filter-group-items">' + g.ids.map(function (id) { return filterHtml(filterById(id)); }).join('') + '</div>' +
    '</div>';
  }).join('');

  FILTERS.forEach(function (f) {
    var el = filterEl(f.id);
    el.querySelector('.filter-toggle').addEventListener('click', function (e) {
      e.stopPropagation();
      toggleFilter(f.id);
    });
    el.querySelector('.filter-panel').addEventListener('click', function (e) { e.stopPropagation(); });
    if (f.type === 'date') { wireDateFilter(f, el); return; }

    var input = el.querySelector('input[type="search"]');
    if (input) {
      input.addEventListener('input', function () { renderFilterOptions(f); });
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') applyDraft(f); });
    }
    var mode = el.querySelector('.match-mode');
    if (mode) {
      mode.addEventListener('change', function () {
        renderFilterOptions(f);
        input.focus();
      });
    }
    el.querySelector('.filter-options').addEventListener('change', function (e) {
      var v = e.target.getAttribute('data-value');
      if (v === null || !draft) return;
      if (e.target.checked) draft[v] = true;
      else delete draft[v];
      updateApplyButton(f);
    });
    el.querySelector('.filter-actions').addEventListener('click', function (e) {
      var act = e.target.getAttribute('data-act');
      if (!draft) return;
      if (act === 'all') currentMatches(f).forEach(function (v) { draft[v] = true; });
      else if (act === 'none') draft = {};
      else return;
      renderFilterOptions(f);
    });
    el.querySelector('.apply-btn').addEventListener('click', function () { applyDraft(f); });
  });
}

function wireDateFilter(f, el) {
  function readInputs() {
    if (!dateDraft) return;
    if (hasDatePicker(f)) dateDraft.field = el.querySelector('.date-field').value;
    dateDraft.from = el.querySelector('.date-from').value;
    dateDraft.to = el.querySelector('.date-to').value;
    renderDatePanel(f);
  }
  if (hasDatePicker(f)) el.querySelector('.date-field').addEventListener('change', readInputs);
  el.querySelector('.date-from').addEventListener('change', readInputs);
  el.querySelector('.date-to').addEventListener('change', readInputs);
  el.querySelector('.filter-actions').addEventListener('click', function (e) {
    if (e.target.getAttribute('data-act') !== 'none' || !dateDraft) return;
    dateDraft.from = '';
    dateDraft.to = '';
    renderDatePanel(f);
  });
  el.querySelector('.apply-btn').addEventListener('click', function () { applyDateDraft(f); });
  el.querySelector('.date-panel').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') applyDateDraft(f);
  });
}

function renderDatePanel(f) {
  var el = filterEl(f.id);
  var d = dateDraft || dateSel[f.id];
  if (hasDatePicker(f)) el.querySelector('.date-field').value = d.field;
  el.querySelector('.date-from').value = d.from;
  el.querySelector('.date-to').value = d.to;
  var note = el.querySelector('.filter-note');
  var badRange = d.from && d.to && d.from > d.to;
  var missing = fieldsResolved && !(f.dateCols && f.dateCols[d.field]);
  note.textContent = missing ? '"' + d.field + '" isn\'t in the dataset.'
    : badRange ? 'From is after To.'
    : isDateActive(d) ? 'From and To are included.' : 'No dates set: all dates.';
  note.classList.toggle('warn', !!(missing || badRange));
  var btn = el.querySelector('.apply-btn');
  btn.disabled = !!badRange;
  btn.classList.toggle('changed', !!dateDraft && JSON.stringify(dateDraft) !== JSON.stringify(dateSel[f.id]));
}

function applyDateDraft(f) {
  if (!dateDraft || openFilterId !== f.id) return;
  if (dateDraft.from && dateDraft.to && dateDraft.from > dateDraft.to) return;
  dateSel[f.id] = dateDraft;
  dateDraft = null;
  closeFilters();
  onFiltersChanged();
}

function loadOptions(f) {
  if (!f.col) return Promise.reject(new Error('No "' + f.label + '" field in the dataset'));
  var where = whereClause(f.id);
  var cached = optionCache[f.id];
  if (cached && cached.key === where) return Promise.resolve(cached.values);
  var sql = 'SELECT ' + q(f.col) + ' AS c0 FROM ' + ALIAS + where + ' GROUP BY ' + q(f.col);
  return runSql(sql).then(function (rows) {
    var seen = {};
    rows.forEach(function (r) {
      var v = toText(r[0]);
      seen[v.trim() === '' ? '' : v] = true;
    });
    var values = Object.keys(seen).sort(function (a, b) {
      if (a === '') return 1;
      if (b === '') return -1;
      return collator.compare(a, b);
    });
    optionCache[f.id] = { key: where, values: values };
    return values;
  });
}

function searchState(f) {
  var el = filterEl(f.id);
  var input = el.querySelector('input[type="search"]');
  var modeEl = el.querySelector('.match-mode');
  var modeId = modeEl ? modeEl.value : 'contains';
  return {
    raw: input ? input.value.trim() : '',
    mode: MATCH_MODES.filter(function (m) { return m.id === modeId; })[0] || MATCH_MODES[0]
  };
}

function currentMatches(f) {
  var cached = optionCache[f.id];
  var opts = cached ? cached.values.slice() : [];
  Object.keys(selected[f.id]).forEach(function (v) { if (opts.indexOf(v) === -1) opts.push(v); });
  var s = searchState(f);
  var term = s.raw.toLowerCase();
  if (!term) return opts;
  return opts.filter(function (v) { return s.mode.test(optionLabel(v).toLowerCase(), term); });
}

function optionHtml(f, v) {
  if (v === '') return '<span class="blank">(Blank)</span>';
  if (f.pills === 'po') return statusBadge(v);
  if (f.pills === 'replen') return replenBadge(v);
  return '<span>' + esc(v) + '</span>';
}

function renderFilterOptions(f, loading) {
  var el = filterEl(f.id);
  if (loading) {
    el.querySelector('.filter-options').innerHTML = '<div class="filter-option loading">Loading values...</div>';
    el.querySelector('.filter-note').textContent = '';
    return;
  }
  var matches = currentMatches(f);
  var pending = openFilterId === f.id && draft ? draft : selected[f.id];
  el.querySelector('.filter-options').innerHTML = matches.slice(0, MAX_OPTIONS).map(function (v) {
    return '<label class="filter-option">' +
      '<input type="checkbox" data-value="' + esc(v) + '"' + (pending[v] ? ' checked' : '') + ' />' +
      optionHtml(f, v) +
      '</label>';
  }).join('');
  el.querySelector('.filter-note').textContent = matches.length === 0 ? 'No matches.' :
    matches.length > MAX_OPTIONS ? 'Showing first ' + MAX_OPTIONS + ' of ' + fmt.format(matches.length) + '. Type to narrow the list.' :
    fmt.format(matches.length) + ' option' + (matches.length === 1 ? '' : 's');

  var s = searchState(f);
  var btn = el.querySelector('.select-all');
  btn.textContent = s.raw && f.search === 'advanced'
    ? 'Select all ' + s.mode.word + ' "' + s.raw + '" (' + fmt.format(matches.length) + ')'
    : 'Select all (' + fmt.format(matches.length) + ')';
  btn.title = btn.textContent;
  btn.disabled = matches.length === 0;
  updateApplyButton(f);
}

function sameSelection(a, b) {
  return Object.keys(a).sort().join('\u0001') === Object.keys(b).sort().join('\u0001');
}

function updateApplyButton(f) {
  if (!draft || openFilterId !== f.id) return;
  var btn = filterEl(f.id).querySelector('.apply-btn');
  var n = Object.keys(draft).length;
  btn.textContent = n ? 'Apply (' + fmt.format(n) + ')' : 'Apply';
  btn.classList.toggle('changed', !sameSelection(draft, selected[f.id]));
}

function placePanel(el) {
  el.classList.remove('align-right');
  var panel = el.querySelector('.filter-panel');
  if (panel.getBoundingClientRect().right > document.documentElement.clientWidth - 8) el.classList.add('align-right');
}

function toggleFilter(id) {
  var wasOpen = openFilterId === id;
  closeFilters();
  if (wasOpen) return;
  var f = filterById(id);
  openFilterId = id;
  var el = filterEl(id);
  el.classList.add('open');
  placePanel(el);

  if (f.type === 'date') {
    dateDraft = { field: dateSel[id].field, from: dateSel[id].from, to: dateSel[id].to };
    renderDatePanel(f);
    return;
  }

  draft = {};
  Object.keys(selected[id]).forEach(function (k) { draft[k] = true; });
  var input = el.querySelector('input[type="search"]');
  if (input) input.value = '';
  renderFilterOptions(f, !(optionCache[id] && optionCache[id].key === whereClause(id)));
  if (input) input.focus();
  loadOptions(f)
    .then(function () { if (openFilterId === id) renderFilterOptions(f); })
    .catch(function (err) {
      console.error('Could not load ' + f.label + ' values', err);
      if (openFilterId === id) {
        el.querySelector('.filter-options').innerHTML =
          '<div class="filter-option loading">Couldn\'t load values. Check that the dataset has a "' + esc(f.label) + '" field.</div>';
      }
    });
}

function closeFilters() {
  openFilterId = null;
  draft = null;
  dateDraft = null;
  var open = document.querySelectorAll('.filter.open');
  for (var i = 0; i < open.length; i++) open[i].classList.remove('open');
}

function applyDraft(f) {
  if (!draft || openFilterId !== f.id) return;
  selected[f.id] = draft;
  draft = null;
  closeFilters();
  onFiltersChanged();
}

function updateFilterLabels() {
  FILTERS.forEach(function (f) {
    var el = filterEl(f.id);
    var unavailable = !f.col && fieldsResolved;
    var text, tip, active;
    if (f.type === 'date') {
      text = dateSummary(f, dateSel[f.id], true);
      tip = f.label + ': ' + dateSummary(f, dateSel[f.id]);
      active = hasDatePicker(f) || isDateActive(dateSel[f.id]);
    } else {
      var keys = Object.keys(selected[f.id]);
      text = keys.length === 0 ? 'All' : keys.length === 1 ? optionLabel(keys[0]) : keys.length + ' selected';
      tip = keys.map(optionLabel).join('\n');
      active = keys.length > 0;
    }
    el.querySelector('.value').textContent = unavailable ? 'Field not found' : text;
    el.querySelector('.filter-toggle').title = tip;
    el.classList.toggle('active', active);
    el.classList.toggle('unavailable', unavailable);
  });
  $('#reset-filters').disabled = isDefaultView();
}

function onFiltersChanged() {
  updateFilterLabels();
  loadRows();
}


$('#reset-filters').addEventListener('click', function (e) {
  e.stopPropagation();
  resetToDefaults();
  closeFilters();
  onFiltersChanged();
});

$('#home').addEventListener('click', function (e) {
  e.stopPropagation();
  window.location.href = LANDING_URL + window.location.search;
});

document.addEventListener('click', closeFilters);
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') closeFilters();
});


console.log('Sales Order Log · Version ' + BUILD);
renderDateIndicators();
renderHeader();
buildFilters();
updateFilterLabels();
progressStart('Loading data');
renderMessage('Loading SO lines...');

resolveFields()
  .then(function () {
    renderHeader();
    updateFilterLabels();
    loadRows();
    matchDefaultValues().then(function (changed) {
      if (changed.some(Boolean)) { updateFilterLabels(); loadRows(); } else updateFilterLabels();
    });
  })
  .catch(function (err) {
    console.error('Could not read the Sales Order Log dataset', err);
    progressFail();
    renderMessage('This report isn\'t connected to its dataset yet, or the dataset couldn\'t be read. ' +
      'Check the dataset in manifest.json (alias "' + ALIAS + '") and the browser console for details.', true);
  });
