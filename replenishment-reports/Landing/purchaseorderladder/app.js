
var ALIAS = 'poladder';

var FILTERS = [
  { id: 'bu', label: 'Business Unit', col: 'Business Unit' },
  { id: 'program', label: 'Program Name', col: 'Program Name' },
  { id: 'supplier', label: 'Supplier Name', col: 'Item Primary Supplier Name' },
  { id: 'replen', label: 'Replenishment Status', col: 'Replenishment Status' },
  { id: 'item', label: 'ABC Item ID', col: 'ABC Item ID' }
];

var DEFAULT_FILTERS = { replen: ['Active'] };

var LANDING_URL = '../index.html';

var BUILD = '31';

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


var MONTHS_AHEAD = 12;

function monthStart(offsetAhead) {
  return new Date(curY, curM + offsetAhead, 1);
}

function monthLabel(offsetAhead) {
  var d = monthStart(offsetAhead);
  return MONTH_NAMES[d.getMonth()] + ' ' + d.getFullYear();
}

var DETAIL_COLUMNS = [
  { label: 'ABC Item ID', field: 'ABC Item ID' },
  { label: 'Item Description', field: 'Item Description' },
  { label: 'Supplier Part #', field: 'Supplier Part Number' },
  { label: 'Program Name', field: 'Program Name' },
  { label: 'Brand Name', field: 'Brand Name' },
  { label: 'Supplier Name', field: 'Item Primary Supplier Name' },
  { label: 'Replenishment Status', headerHtml: 'Replenishment<br>Status', field: 'Replenishment Status', badge: true },
  { label: 'Replenishment Type', headerHtml: 'Replenishment<br>Type', field: 'Replen Type' },
  { label: 'Distribution Source', headerHtml: 'Distribution<br>Source', field: 'Distribution Source' },
  { label: 'Import/Domestic', headerHtml: 'Import/<br>Domestic', field: 'Import/Domestic' },
  { label: 'COO', field: 'Country of Origin ID' },
  { label: 'Container Qty', headerHtml: 'Container<br>Qty', field: null, num: true,
    names: ['Container Qty', 'Container Quantity', 'Qty Per Container', 'Quantity Per Container', 'Container Pack Qty', 'Container Count'] },
  { label: 'Site 10 Purchase Lead Time', headerHtml: 'Site 10 Purchase<br>Lead Time', field: 'Site 10 Purchase Lead Time', num: true },
  { label: 'Member Count L12M', headerHtml: 'Member Count<br>L12M', field: 'Member Count Last 12 Months Sales', num: true },
  { label: 'Order MOQ', field: 'Order MOQ', num: true },
  { label: 'Sales Units Last 12 Months', headerHtml: 'Sales Units<br>Last 12 Months', field: 'Last 12 Months Invoiced Sales Units', num: true },
  { label: 'Physical On Hand', field: 'Physical On Hand', num: true },
  { label: 'Available On Hand Units', headerHtml: 'Available On<br>Hand Units', field: 'Available On Hand Units', num: true },
  { label: 'WOS On Hand (3 months sales)', headerHtml: 'WOS On Hand<br>(3 months sales)', field: 'WOS On Hand (3 Months Sales)', num: true },
  { label: 'WOS On Hand (3 months FCST)', headerHtml: 'WOS On Hand<br>(3 months FCST)', field: 'WOS On Hand (3 Months FCST)', num: true }
];

function monthColumns(k) {
  var when = k === 0 ? 'This Month' : k + ' Month' + (k === 1 ? '' : 's') + ' Ahead';
  var group = monthLabel(k) + ' \u00B7 ' + when;
  var band = k % 2 === 0;
  var fields = k === 0
    ? { fc: 'Forecast Units This Month', po: 'PO Delivered This Month', eom: 'This Month EOM' }
    : { fc: 'Forecast Units ' + when, po: 'PO On Order ' + when, eom: k + ' Month ahead EOM' };
  return [
    { label: 'Forecast Units ' + when, headerHtml: 'Forecast Units', field: fields.fc, group: group, current: k === 0, band: band, pairStart: true, num: true },
    { label: 'PO Delivered ' + when, headerHtml: 'PO Delivered', field: fields.po, group: group, current: k === 0, band: band, num: true },
    { label: when + ' EOM', headerHtml: 'EOM', field: fields.eom, group: group, current: k === 0, band: band, num: true, signColor: true }
  ];
}

var columns = DETAIL_COLUMNS.slice();
for (var k = 0; k <= MONTHS_AHEAD; k++) columns = columns.concat(monthColumns(k));

var nextForecastIdx = [];
columns.forEach(function (c, i) { if (c.pairStart && !c.current) nextForecastIdx.push(i); });
columns.push({
  label: 'Next 12 Months Forecast Units', headerHtml: 'Next 12 Months<br>Forecast Units', num: true,
  compute: function (vals) {
    var sum = 0, any = false;
    nextForecastIdx.forEach(function (i) {
      var n = Number(vals[i]);
      if (vals[i] !== null && vals[i] !== undefined && vals[i] !== '' && !isNaN(n)) { sum += n; any = true; }
    });
    return any ? sum : null;
  }
});

var FROZEN_COLS = columns.map(function (c) { return c.label; }).indexOf('Container Qty') + 1;
columns.forEach(function (c, i) { if (i < FROZEN_COLS) c.frozen = i; });

function baseClasses(c) {
  var cls = [c.num ? 'num' : 'text'];
  if (c.band) cls.push('band');
  if (c.pairStart) cls.push('pair-start');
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
  var top = '';
  var bottom = '';
  for (var i = 0; i < columns.length; i++) {
    var c = columns[i];
    var cls = baseClasses(c);
    var tip = c.field || c.compute ? '' : ' title="' + (c.names ? 'No ' + esc(c.label) + ' field found in the dataset' : 'No data field assigned yet') + '"';
    var th = '<th class="' + cls.join(' ') + '" data-col="' + i + '"' + (c.group ? '' : ' rowspan="2"') + tip + '>' + (c.headerHtml || esc(c.label)) + '</th>';
    if (!c.group) { top += th; continue; }
    if (i === 0 || columns[i - 1].group !== c.group) {
      top += '<th class="month-head' + (c.band ? ' band' : '') + '" colspan="3">' +
        '<span class="month-pill' + (c.current ? ' current' : '') + '">' + esc(c.group) + '</span></th>';
    }
    bottom += th;
  }
  var thead = $('#grid thead');
  thead.innerHTML = '<tr>' + top + '</tr><tr class="sub-head">' + bottom + '</tr>';
  var h = thead.rows && thead.rows[0] ? thead.rows[0].getBoundingClientRect().height : 0;
  var subs = thead.querySelectorAll('tr.sub-head th');
  for (var s = 0; s < subs.length; s++) subs[s].style.top = h + 'px';
  updateFreezeOffsets();
}


var mappedCols = columns.filter(function (c) { return c.field; });

function nameKey(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
}

function resolveColumns() {
  var wanted = columns.filter(function (c) { return c.names; });
  if (!wanted.length) return Promise.resolve();
  return abcColumns(ALIAS).then(function (res) {
    var cols = (res && res.columns) || [];
    var byKey = {};
    cols.forEach(function (c) { if (!byKey[nameKey(c)]) byKey[nameKey(c)] = c; });
    wanted.forEach(function (c) {
      for (var i = 0; i < c.names.length && !c.field; i++) c.field = byKey[nameKey(c.names[i])] || null;
      if (!c.field) {
        console.warn('Purchase Order Ladder: no ' + c.label + ' field found (tried ' + c.names.join(', ') + '). Similar fields: ' +
          (cols.filter(function (x) { return /contain/i.test(x); }).join(', ') || '(none)'));
      }
    });
  }).catch(function (err) {
    console.warn('Purchase Order Ladder: could not read the dataset columns', err);
  }).then(function () {
    mappedCols = columns.filter(function (c) { return c.field; });
    renderHeader();
  });
}

var fmtNum = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

function cellHtml(c, v) {
  var cls = baseClasses(c);
  if ((!c.field && !c.compute) || v === null || v === undefined || v === '') {
    return '<td class="' + cls.concat('zero').join(' ') + '">\u2013</td>';
  }
  if (c.num) {
    var n = Number(v);
    if (isNaN(n)) return '<td class="' + cls.join(' ') + '">' + esc(v) + '</td>';
    n = Math.round(n) || 0;
    if (c.signColor) cls.push(n < 0 ? 'neg' : 'pos');
    else if (n === 0) cls.push('zero');
    return '<td class="' + cls.join(' ') + '">' + fmtNum.format(n) + '</td>';
  }
  if (c.badge) return '<td class="' + cls.join(' ') + '">' + statusBadge(String(v)) + '</td>';
  return '<td class="' + cls.join(' ') + '">' + esc(v) + '</td>';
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
var EXPORT_CHUNK = 2000;

var tableRows = [];
var totalRows = null;
var fetchingPage = false;
var currentWhere = '';
var currentKey = '';
var pagingMode = 'offset';

var CACHE_TTL_MS = 30 * 60 * 1000;
var CACHE_VERSION = 'v8';
var memCache = {};
var memCacheOrder = [];

function ymd(d) {
  return d.getFullYear() + '-' + (d.getMonth() < 9 ? '0' : '') + (d.getMonth() + 1) + '-' + (d.getDate() < 10 ? '0' : '') + d.getDate();
}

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
        var req = indexedDB.open('abc-po-ladder', 1);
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

function pageSql(where, offset, size) {
  var select = distinctSelect(where) + ' ORDER BY ' + q('ABC Item ID');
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

function reportDuplicates(rows) {
  var byItem = {};
  rows.forEach(function (vals) {
    var id = vals[0];
    (byItem[id] = byItem[id] || []).push(vals);
  });
  var dupIds = Object.keys(byItem).filter(function (id) { return byItem[id].length > 1; });
  if (!dupIds.length) return;
  var differing = {};
  dupIds.forEach(function (id) {
    var list = byItem[id];
    columns.forEach(function (c, i) {
      for (var k = 1; k < list.length; k++) {
        if (String(list[k][i]) !== String(list[0][i])) { differing[c.label] = true; break; }
      }
    });
  });
  console.warn(dupIds.length + ' ABC Item ID(s) still appear on more than one row because these columns differ between their rows:',
    Object.keys(differing), '\nExample item:', dupIds[0]);
}

function footerRow(html) {
  return '<tr><td class="more-rows" colspan="' + columns.length + '"><div class="ladder-msg">' + html + '</div></td></tr>';
}

function renderRows() {
  if (!tableRows.length) { renderMessage('No rows match the current filters.'); return; }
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
    html += footerRow('Showing ' + loaded + (totalRows !== null ? ' of ' + fmt.format(totalRows) : '') + ' rows \u00B7 loading more...');
  } else if (totalRows === null) {
    html += footerRow('Showing ' + loaded + ' rows \u00B7 counting the rest...');
  } else if (tableRows.length < totalRows) {
    html += footerRow('Showing ' + loaded + ' of ' + fmt.format(totalRows) + ' rows \u00B7 scroll down to load more');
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
  renderMessage('Loading rows...');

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
        reportDuplicates(tableRows);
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
        renderMessage('Couldn\'t load the PO Ladder rows. Check the browser console for the column that failed.', true);
      });

    runSql(countSql(where))
      .then(function (rows) {
        if (seq !== loadSeq) return;
        totalRows = rows.length ? Number(rows[0][0]) : 0;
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
      reportDuplicates(tableRows);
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
  if (pagingMode !== 'offset') {
    var select = distinctSelect(where) + ' ORDER BY ' + q('ABC Item ID');
    return runSql(select).then(function (rows) {
      onProgress(rows.length);
      return toTableRows(rows);
    });
  }
  var all = tableRows.slice();
  function next() {
    if (totalRows !== null && all.length >= totalRows) return Promise.resolve(all);
    return fetchPage(where, all.length, EXPORT_CHUNK).then(function (rows) {
      all = all.concat(toTableRows(rows));
      onProgress(all.length);
      return rows.length < EXPORT_CHUNK ? all : next();
    });
  }
  return next();
}

function fetchColumnsSubset(where, keep, onProgress) {
  var alias = {}, n = 0;
  columns.forEach(function (c, i) { if (c.field) alias[i] = 'f' + (n++); });
  var need = {};
  keep.forEach(function (i) {
    if (alias[i]) need[i] = true;
    if (columns[i].compute) nextForecastIdx.forEach(function (j) { if (alias[j]) need[j] = true; });
  });
  var pick = Object.keys(need).map(Number).sort(function (a, b) { return a - b; });
  var itemIdx = columns.map(function (c) { return c.label; }).indexOf('ABC Item ID');
  var base = 'SELECT ' + (pick.length ? pick.map(function (i) { return 't.' + alias[i]; }).join(', ') : 't.f0') +
    ' FROM (' + distinctSelect(where) + ') t ORDER BY t.' + (alias[itemIdx] || 'f0');
  function toRows(rows) {
    return rows.map(function (r) {
      var vals = columns.map(function () { return null; });
      pick.forEach(function (i, k) { vals[i] = r[k]; });
      columns.forEach(function (c, i) { if (c.compute && keep.indexOf(i) !== -1) vals[i] = c.compute(vals); });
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
    for (var k = 0; k < keep.length; k++) cells[k] = csvCell(vals[keep[k]]);
    lines[r + 1] = cells.join(',');
  }
  var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'purchase-order-ladder-' + ymd(now) + '.csv';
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

function xlsxColumn(c) {
  var col = c.num ? { label: c.label, type: 'num', decimals: 0 } : { label: c.label, type: 'text' };
  if (c.band) { col.fill = 'F6F9FC'; col.headFill = '274B75'; }
  else col.fill = 'FFFFFF';
  if (c.num) {
    col.style = function (v) {
      if (v === null || v === undefined || v === '') return null;
      var n = Number(v);
      if (isNaN(n)) return null;
      n = Math.round(n) || 0;
      if (c.signColor) return { color: n < 0 ? 'B42318' : '1D7A46' };
      return n === 0 ? { color: 'CBD5E1' } : null;
    };
  } else if (c.badge) {
    col.style = function (v) {
      if (v === null || v === undefined || v === '') return null;
      var p = PILL_COLORS[statusClass(String(v))];
      return p ? { fill: p[0], color: p[1], bold: true } : null;
    };
  }
  return col;
}

function downloadXlsx(rows, keep) {
  keep = keep || columns.map(function (c, i) { return i; });
  var months = [];
  for (var k = 0; k <= MONTHS_AHEAD; k++) {
    months.push((k === 0 ? 'This Month' : k + ' Month' + (k === 1 ? '' : 's') + ' Ahead') + ' = ' + monthLabel(k));
  }
  return AbcExcel.download({
    fileName: 'purchase-order-ladder-' + ymd(now),
    title: 'Purchase Order Ladder',
    filters: AbcExcel.pageFilters(selected),
    notes: ['Month columns: ' + months.join('; ') + '.'],
    sheets: [{
      name: 'Purchase Order Ladder',
      columns: keep.map(function (i) { return xlsxColumn(columns[i]); }),
      rows: rows.map(function (vals) { return keep.map(function (i) { return vals[i]; }); })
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

var EXPORT_COLS_KEY = 'ladder-export-columns';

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


var STATUS_RULES = [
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
var STATUS_PALETTE = ['teal', 'purple', 'pink', 'indigo', 'lime', 'orange'];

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
    if (f.id === skipId) return;
    var vals = Object.keys(selected[f.id]);
    if (vals.length) parts.push(inClause(f.col, vals));
  });
  return parts.length ? ' WHERE ' + parts.join(' AND ') : '';
}


var selected = {};
var draft = null;
var openFilterId = null;
var optionCache = {};
var MAX_OPTIONS = 500;

FILTERS.forEach(function (f) { selected[f.id] = {}; });

function selectedCount(id) {
  return Object.keys(selected[id]).length;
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

function buildFilters() {
  $('#filters').innerHTML = FILTERS.map(function (f) {
    return '<div class="filter" data-filter="' + f.id + '">' +
      '<label class="filter-label">' + esc(f.label) + '</label>' +
      '<button type="button" class="filter-toggle"><span class="value">All</span><span class="caret">▾</span></button>' +
      '<div class="filter-panel">' +
        '<div class="filter-search">' +
          '<select class="match-mode" title="How the search text is matched">' +
            MATCH_MODES.map(function (m) { return '<option value="' + m.id + '">' + m.label + '</option>'; }).join('') +
          '</select>' +
          '<input type="search" placeholder="Search ' + esc(f.label.toLowerCase()) + '..." />' +
        '</div>' +
        '<div class="filter-actions"><button type="button" data-act="all" class="select-all">Select all</button><button type="button" data-act="none">Clear</button></div>' +
        '<div class="filter-options"></div>' +
        '<div class="filter-footer">' +
          '<div class="filter-note"></div>' +
          '<button type="button" class="apply-btn">Apply</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }).join('');

  FILTERS.forEach(function (f) {
    var el = filterEl(f.id);
    el.querySelector('.filter-toggle').addEventListener('click', function (e) {
      e.stopPropagation();
      toggleFilter(f.id);
    });
    el.querySelector('.filter-panel').addEventListener('click', function (e) { e.stopPropagation(); });
    el.querySelector('input[type="search"]').addEventListener('input', function () { renderFilterOptions(f); });
    el.querySelector('input[type="search"]').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') applyDraft(f);
    });
    el.querySelector('.match-mode').addEventListener('change', function () {
      renderFilterOptions(f);
      el.querySelector('input[type="search"]').focus();
    });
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

function loadOptions(f) {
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
  var modeId = el.querySelector('.match-mode').value;
  return {
    raw: el.querySelector('input[type="search"]').value.trim(),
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
      (f.id === 'replen' && v !== ''
        ? statusBadge(v)
        : '<span class="' + (v === '' ? 'blank' : '') + '">' + esc(optionLabel(v)) + '</span>') +
      '</label>';
  }).join('');
  el.querySelector('.filter-note').textContent = matches.length === 0 ? 'No matches.' :
    matches.length > MAX_OPTIONS ? 'Showing first ' + MAX_OPTIONS + ' of ' + fmt.format(matches.length) + '. Type to narrow the list.' :
    fmt.format(matches.length) + ' option' + (matches.length === 1 ? '' : 's');

  var s = searchState(f);
  var btn = el.querySelector('.select-all');
  btn.textContent = s.raw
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

function toggleFilter(id) {
  var wasOpen = openFilterId === id;
  closeFilters();
  if (wasOpen) return;
  var f = filterById(id);
  openFilterId = id;
  draft = {};
  Object.keys(selected[id]).forEach(function (k) { draft[k] = true; });
  var el = filterEl(id);
  el.classList.add('open');
  var input = el.querySelector('input[type="search"]');
  input.value = '';
  renderFilterOptions(f, !(optionCache[id] && optionCache[id].key === whereClause(id)));
  input.focus();
  loadOptions(f)
    .then(function () { if (openFilterId === id) renderFilterOptions(f); })
    .catch(function (err) {
      console.error('Could not load ' + f.label + ' values', err);
      if (openFilterId === id) {
        el.querySelector('.filter-options').innerHTML =
          '<div class="filter-option loading">Couldn\'t load values. Check that the dataset has a "' + esc(f.col) + '" column.</div>';
      }
    });
}

function closeFilters() {
  openFilterId = null;
  draft = null;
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
    var keys = Object.keys(selected[f.id]);
    el.querySelector('.value').textContent = keys.length === 0 ? 'All'
      : keys.length === 1 ? optionLabel(keys[0]) : keys.length + ' selected';
    el.querySelector('.filter-toggle').title = keys.map(optionLabel).join('\n');
    el.classList.toggle('active', keys.length > 0);
  });
  $('#reset-filters').disabled = isDefaultFilters();
}


var defaultSelection = {};

function normalizeValue(s) {
  return String(s).replace(/\s+/g, ' ').trim().toLowerCase();
}

function resolveDefaults() {
  var jobs = Object.keys(DEFAULT_FILTERS).map(function (id) {
    var f = filterById(id);
    var wanted = DEFAULT_FILTERS[id].map(normalizeValue);
    return loadOptions(f)
      .then(function (values) {
        var hits = values.filter(function (v) { return wanted.indexOf(normalizeValue(v)) !== -1; });
        if (!hits.length) console.warn('Default ' + f.label + ' value not found in the dataset:', DEFAULT_FILTERS[id]);
        return hits.length ? hits : DEFAULT_FILTERS[id];
      })
      .catch(function () { return DEFAULT_FILTERS[id]; })
      .then(function (vals) {
        defaultSelection[id] = {};
        vals.forEach(function (v) { defaultSelection[id][v] = true; });
      });
  });
  return Promise.all(jobs);
}

function applyDefaultFilters() {
  FILTERS.forEach(function (f) {
    selected[f.id] = {};
    Object.keys(defaultSelection[f.id] || {}).forEach(function (v) { selected[f.id][v] = true; });
  });
}

function isDefaultFilters() {
  return FILTERS.every(function (f) { return sameSelection(selected[f.id], defaultSelection[f.id] || {}); });
}

function onFiltersChanged() {
  updateFilterLabels();
  loadRows();
}


$('#reset-filters').addEventListener('click', function (e) {
  e.stopPropagation();
  applyDefaultFilters();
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


console.log('Purchase Order Ladder · Version ' + BUILD);
renderDateIndicators();
renderHeader();
buildFilters();
var DEFAULTS_KEY = 'abc-po-ladder-defaults';

function rememberedDefaults() {
  try {
    var v = JSON.parse(window.localStorage.getItem(DEFAULTS_KEY));
    return v && typeof v === 'object' ? v : null;
  } catch (e) { return null; }
}

function rememberDefaults() {
  try { window.localStorage.setItem(DEFAULTS_KEY, JSON.stringify(defaultSelection)); } catch (e) {  }
}

progressStart();

var remembered = rememberedDefaults();

resolveColumns().then(function () {
if (remembered) {
  defaultSelection = remembered;
  applyDefaultFilters();
  onFiltersChanged();
}

resolveDefaults().then(function () {
  rememberDefaults();
  var changed = !remembered || FILTERS.some(function (f) {
    return !sameSelection(remembered[f.id] || {}, defaultSelection[f.id] || {});
  });
  if (changed && (!remembered || FILTERS.every(function (f) { return sameSelection(selected[f.id], remembered[f.id] || {}); }))) {
    applyDefaultFilters();
    onFiltersChanged();
  } else {
    updateFilterLabels();
  }
});
});