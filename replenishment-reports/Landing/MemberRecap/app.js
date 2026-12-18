
var ALIAS = 'crossfunctional';

var COL = {
  lineType: 'Line Type',
  forecastDate: 'Forecast Date',
  forecastUnits: 'Forecast Units',
  invoiceDate: 'Invoice Date',
  invoicedQty: 'Invoiced Quantity',
  onHand: 'On Hand Units',
  forecaster: 'Forecaster'
};

var DIMS = [
  'Program Name',
  'Supplier Name',
  'ABC Item ID',
  'Item Description',
  'Replenishment Status',
  'Parent Member Name',
  'Inventory Planner',
  'Business Unit'
];
var DISPLAY_DIMS = 6;

var DIM_LABELS = {};

var DIM_HEADER_HTML = { 4: 'Replenishment<br>Status' };


var EXCLUDED_MEMBERS = [
  "Member AM",
  'Member AI',
  'Member AJ',
  'Member AC',
  'Member AK',
  'Member AL'
];

var INCLUDED_MEMBERS = [
  'Member D', 'Member A', 'Member B', 'Member C', 'Member E', 'Member F',
  'Member G', "Member H", "Member I", 'Member J', 'Member K', 'Member L', 'Member M', 'Member N',
  "Member O", "Member P", "Member Q", 'Member R', 'Member S', 'Member T', 'Member U',
  'Member V', 'Member W', "Member X", "Member Y", 'Member Z', 'Member AA', 'Member AB'
];

var INCLUDED_MEMBER_OLD_SPELLINGS = [
  'Member A', 'Member B', 'Member D', 'Member E',
  'Member F', 'Member G', "Member H", "Member I", 'Member J',
  'Member K', 'Member L', 'Member M', 'Member N',
  "Member O", "Member P", 'Member Q', 'Member R',
  'Member S', 'Member T', 'Member U', 'Member V',
  'Member W', "Member X", 'Member Y', 'Member Z',
  'Member AA', 'Member AB'
];

var BUILD = '14';

var normalizeCache = {};
function normalizeName(s) {
  s = String(s);
  var v = normalizeCache[s];
  if (v === undefined) {
    v = s.replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
    normalizeCache[s] = v;
  }
  return v;
}

var excludedLookup = {};
EXCLUDED_MEMBERS.forEach(function (m) { excludedLookup[normalizeName(m)] = true; });

function memberKey(name) {
  return normalizeName(name).replace(/[^a-z0-9]/g, '');
}

var includedLookup = {};
INCLUDED_MEMBERS.concat(INCLUDED_MEMBER_OLD_SPELLINGS).forEach(function (m) { includedLookup[memberKey(m)] = true; });

var notIncluded = {};

function isIncludedMember(name) {
  if (includedLookup[memberKey(name)]) return true;
  if (!isBlank(name)) notIncluded[name] = true;
  return false;
}

var EXCLUDED_STATUSES = ['Discontinued'];

var excludedStatusLookup = {};
EXCLUDED_STATUSES.forEach(function (s) { excludedStatusLookup[normalizeName(s)] = true; });

function isExcludedStatus(status) {
  return !!excludedStatusLookup[normalizeName(status)];
}

var REQUIRED_DIMS = [0, 4, 5];

function isBlank(v) {
  return v === null || v === undefined || String(v).trim() === '';
}

function isExcluded(dimValues) {
  for (var i = 0; i < REQUIRED_DIMS.length; i++) {
    if (isBlank(dimValues[REQUIRED_DIMS[i]])) return true;
  }
  if (excludedLookup[normalizeName(dimValues[5])] || isExcludedStatus(dimValues[4])) return true;
  return !isIncludedMember(dimValues[5]);
}

function isExcludedMember(name) {
  return !!excludedLookup[normalizeName(name)];
}

var BU_CODES = {
};
var BU_STOP_WORDS = { and: 1, of: 1, the: 1, for: 1 };
var buCodeOf = {};

function makeBuCode(name) {
  var words = String(name).toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').split(/\s+/)
    .filter(function (w) { return w && !BU_STOP_WORDS[w.toLowerCase()]; });
  if (!words.length) return 'XXX';
  if (words.length >= 3) return words[0][0] + words[1][0] + words[2][0];
  if (words.length === 2) return (words[0].slice(0, 2) + words[1][0]).padEnd(3, 'X');
  var w = words[0];
  var cons = w.slice(1).replace(/[AEIOU]/g, '');
  return (w[0] + (cons.length >= 2 ? cons.slice(0, 2) : w.slice(1, 3))).padEnd(3, 'X');
}

function buildBuCodes(names) {
  buCodeOf = {};
  var used = {};
  names = names.filter(function (n, i, a) { return n && a.indexOf(n) === i; }).sort();
  names.forEach(function (n) { if (BU_CODES[n]) { buCodeOf[n] = BU_CODES[n]; used[BU_CODES[n]] = true; } });
  names.forEach(function (n) {
    if (buCodeOf[n]) return;
    var code = makeBuCode(n);
    var letters = String(n).toUpperCase().replace(/[^A-Z0-9]/g, '');
    for (var i = 0; used[code] && i < letters.length; i++) code = code.slice(0, 2) + letters[i];
    for (var k = 2; used[code] && k < 10; k++) code = code.slice(0, 2) + k;
    buCodeOf[n] = code;
    used[code] = true;
  });
  if (names.length) console.log('[Forecast vs Sales] Business Unit codes: ' + names.map(function (n) { return buCodeOf[n] + ' = ' + n; }).join(', '));
}

function buCode(name) {
  return isBlank(name) ? '' : buCodeOf[name] || makeBuCode(name);
}

var FILTERS = [
  { id: 'bu', label: 'Business Unit', dim: 7 },
  { id: 'forecaster', label: 'Forecaster' },
  { id: 'item', label: 'ABC Item ID', dim: 2 },
  { id: 'supplier', label: 'Supplier Name', dim: 1 },
  { id: 'parent', label: 'Parent Member Name', dim: 5 },
  { id: 'program', label: 'Program Name', dim: 0 },
  { id: 'planner', label: 'Inventory Planner', dim: 6 },
  { id: 'replen', label: 'Replenishment Status', dim: 4 }
];

var FILTER_GROUPS = [
  { title: 'Member', ids: ['parent'] },
  { title: 'ABC', ids: ['forecaster', 'planner'] },
  { title: 'Item', ids: ['bu', 'program', 'supplier', 'replen', 'item'] }
];

var MONTHS_BACK = 12;
var MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];


var REPORT_TIME_ZONE = 'America/Chicago';

function todayInZone(zone) {
  try {
    var parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: 'numeric', day: 'numeric' })
      .formatToParts(new Date());
    var get = function (type) { return parseInt(parts.filter(function (p) { return p.type === type; })[0].value, 10); };
    return new Date(get('year'), get('month') - 1, get('day'));
  } catch (e) {
    return new Date();
  }
}

var now = todayInZone(REPORT_TIME_ZONE);
var curY = now.getFullYear();
var curM = now.getMonth();
var curIndex = curY * 12 + curM;

function pad(n) {
  return n < 10 ? '0' + n : '' + n;
}

function ymd(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function monthStart(offsetBack) {
  return new Date(curY, curM - offsetBack, 1);
}

var TODAY = ymd(now);
var WINDOW_START = ymd(monthStart(MONTHS_BACK));
var THIS_MONTH_START = ymd(monthStart(0));
var NEXT_MONTH_START = ymd(monthStart(-1));
var NEXT12_END = ymd(new Date(curY, curM + 12, 1));
var TOMORROW = ymd(new Date(curY, curM, now.getDate() + 1));

function toDateStr(v) {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'number') return ymd(new Date(v));
  return String(v).slice(0, 10);
}

function monthLabel(offsetBack) {
  var d = monthStart(offsetBack);
  return MONTH_NAMES[d.getMonth()] + ' ' + d.getFullYear();
}

function monthsBack(dateStr) {
  if (!dateStr) return null;
  var s = String(dateStr).slice(0, 10);
  var y = parseInt(s.slice(0, 4), 10);
  var m = parseInt(s.slice(5, 7), 10);
  if (isNaN(y) || isNaN(m)) return null;
  return curIndex - (y * 12 + m - 1);
}


var records = {};
var recordOrder = [];

function getRecord(dimValues) {
  var key = dimValues.join('\u0001');
  var rec = records[key];
  if (!rec) {
    rec = { dims: dimValues, fc: {}, inv: {}, fcNext12: 0 };
    for (var i = 0; i <= MONTHS_BACK; i++) {
      rec.fc[i] = 0;
      rec.inv[i] = 0;
    }
    records[key] = rec;
    recordOrder.push(rec);
  }
  return rec;
}

function toNum(v) {
  var n = Number(v);
  return isNaN(n) ? 0 : n;
}

function toText(v) {
  return v === null || v === undefined ? '' : String(v);
}

function addForecast(dimValues, dateStr, units) {
  if (isExcluded(dimValues)) return;
  var s = toDateStr(dateStr);
  if (!s || s < WINDOW_START || s >= NEXT12_END) return;
  if (s >= THIS_MONTH_START) getRecord(dimValues).fcNext12 += toNum(units);
  if (s >= NEXT_MONTH_START) return;
  var back = monthsBack(s);
  if (back === null || back < 0 || back > MONTHS_BACK) return;
  getRecord(dimValues).fc[back] += toNum(units);
}

function addInvoice(dimValues, dateStr, qty) {
  if (isExcluded(dimValues)) return;
  var s = toDateStr(dateStr);
  if (!s || s < WINDOW_START || s > TODAY) return;
  var back = monthsBack(s);
  if (back === null || back < 0 || back > MONTHS_BACK) return;
  getRecord(dimValues).inv[back] += toNum(qty);
}


var itemStock = {};

function stockFor(itemId) {
  return itemStock[itemId] || (itemStock[itemId] = { onHandSum: 0, onHandCount: 0, openSO: 0 });
}

function stockMemberAllowed(parent) {
  return !isBlank(parent) && !excludedLookup[normalizeName(parent)] && isIncludedMember(parent);
}

function addItemOnHand(itemId, parent, sum, count) {
  if (isBlank(itemId) || !stockMemberAllowed(parent)) return;
  var s = stockFor(itemId);
  s.onHandSum += toNum(sum);
  s.onHandCount += toNum(count);
}

function onHandBreakdown(itemId) {
  var s = itemStock[itemId];
  if (!s) return 'No On Hand Units rows for this item';
  var avg = s.onHandCount ? s.onHandSum / s.onHandCount : 0;
  return [
    'ABC Item ID ' + itemId,
    'AVG On Hand Units (Forecast + Sales Invoice rows): ' + fmt.format(avg) +
      '  (' + fmtCompact.format(s.onHandCount) + ' rows, SUM ' + fmt.format(s.onHandSum) + ')',
    'Open WH Sales Orders All Time: ' + fmt.format(s.openSO) + '  (Sales Order lines are outside the Line Type filter)',
    'Available = ' + fmt.format(availableOnHand(s))
  ].join('\n');
}

function availableOnHand(s) {
  if (!s || s.onHandSum === 0 || s.onHandCount === 0) return 0;
  var avg = s.onHandSum / s.onHandCount;
  if (avg < s.openSO) return 0;
  return avg - s.openSO;
}

function variance(rec) {
  var sales = 0;
  var fc = 0;
  for (var i = 1; i <= MONTHS_BACK; i++) {
    sales += rec.inv[i];
    fc += rec.fc[i];
  }
  return sales - fc;
}

function accuracyPct(sales, fc) {
  return fc ? (sales / fc) * 100 : null;
}

function forecastAccuracy(rec) {
  var sales = 0;
  var fc = 0;
  for (var i = 1; i <= MONTHS_BACK; i++) {
    sales += rec.inv[i];
    fc += rec.fc[i];
  }
  return accuracyPct(sales, fc);
}


function q(col) {
  return '`' + col + '`';
}

function dimSelect() {
  return DIMS.map(function (d, i) { return q(d) + ' AS c' + i; }).join(', ');
}

function dimGroup() {
  return DIMS.map(q).join(', ');
}

function runSql(sql) {
  return domo.post('/sql/v1/' + ALIAS, sql, { contentType: 'text/plain' }).then(normalizeSql);
}

function normalizeSql(res) {
  var rows = Array.isArray(res) ? res : (res && res.rows) || [];
  var cols = (res && res.columns) || [];
  return rows.map(function (r) {
    if (!Array.isArray(r)) return r;
    var obj = {};
    for (var i = 0; i < r.length; i++) {
      var name = cols[i];
      obj[typeof name === 'string' ? name : 'k' + i] = r[i];
    }
    obj.__arr = r;
    return obj;
  });
}

function pick(row, alias, index) {
  if (row.__arr) return row.__arr[index];
  return row[alias];
}

function rowDims(row) {
  return DIMS.map(function (_, i) { return toText(pick(row, 'c' + i, i)); });
}

function sqlString(s) {
  return "'" + String(s).replace(/'/g, "''") + "'";
}

function scopeClause(scope) {
  var parts = [exclusionClause()];
  if (scope.programs.length) parts.push(inClause(DIMS[0], scope.programs));
  if (scope.statuses.length) parts.push(inClause(DIMS[4], scope.statuses));
  return parts.join(' AND ');
}

function exclusionClause() {
  return [
    notInClause(DIMS[5], EXCLUDED_MEMBERS),
    notInClause(DIMS[4], EXCLUDED_STATUSES)
  ].concat(REQUIRED_DIMS.map(function (i) {
    return q(DIMS[i]) + ' IS NOT NULL AND ' + q(DIMS[i]) + " <> ''";
  })).join(' AND ');
}

function inClause(col, values) {
  var nonBlank = values.filter(function (v) { return v !== ''; });
  var parts = [];
  if (nonBlank.length) parts.push(q(col) + ' IN (' + nonBlank.map(sqlString).join(', ') + ')');
  if (nonBlank.length !== values.length) parts.push(q(col) + ' IS NULL', q(col) + " = ''");
  return '(' + parts.join(' OR ') + ')';
}

var LINE_TYPES = ['Forecast', 'Sales Invoice'];

function lineTypeClause() {
  return q(COL.lineType) + ' IN (' + LINE_TYPES.map(sqlString).join(', ') + ')';
}

function notInClause(col, values) {
  return '(' + q(col) + ' IS NULL OR ' + q(col) + ' NOT IN (' + values.map(sqlString).join(', ') + '))';
}

function loadDistinct(col) {
  var sql = 'SELECT ' + q(col) + ' AS c0 FROM ' + ALIAS +
    ' WHERE ' + lineTypeClause() + ' AND ' + exclusionClause() + ' GROUP BY ' + q(col);
  return runSql(sql).then(function (rows) {
    return rows.map(function (r) { return toText(pick(r, 'c0', 0)); })
      .filter(function (v) {
        if (isBlank(v) && REQUIRED_DIMS.some(function (i) { return DIMS[i] === col; })) return false;
        if (col === DIMS[5] && (isExcludedMember(v) || !isIncludedMember(v))) return false;
        return !(col === DIMS[4] && isExcludedStatus(v));
      });
  });
}

var monthlyGrouping = true;

function runDatedQuery(dateCol, where, sumCol) {
  var n = DIMS.length;
  function monthly() {
    var sql =
      'SELECT ' + dimSelect() + ', YEAR(' + q(dateCol) + ') AS y, MONTH(' + q(dateCol) + ') AS m, SUM(' + q(sumCol) + ') AS u ' +
      'FROM ' + ALIAS + ' WHERE ' + where + ' ' +
      'GROUP BY ' + dimGroup() + ', YEAR(' + q(dateCol) + '), MONTH(' + q(dateCol) + ')';
    return runSql(sql).then(function (rows) {
      return rows.map(function (r) {
        var y = parseInt(pick(r, 'y', n), 10);
        var m = parseInt(pick(r, 'm', n + 1), 10);
        return { dims: rowDims(r), date: isNaN(y) || isNaN(m) ? '' : y + '-' + pad(m) + '-01', u: pick(r, 'u', n + 2) };
      });
    });
  }
  function daily() {
    var sql =
      'SELECT ' + dimSelect() + ', ' + q(dateCol) + ' AS dt, SUM(' + q(sumCol) + ') AS u ' +
      'FROM ' + ALIAS + ' WHERE ' + where + ' ' +
      'GROUP BY ' + dimGroup() + ', ' + q(dateCol);
    return runSql(sql).then(function (rows) {
      return rows.map(function (r) { return { dims: rowDims(r), date: pick(r, 'dt', n), u: pick(r, 'u', n + 1) }; });
    });
  }
  if (!monthlyGrouping) return daily();
  return monthly().catch(function (err) {
    console.warn('Monthly grouping not supported by the SQL API; using daily grouping', err);
    monthlyGrouping = false;
    return daily();
  });
}

function loadViaSql(scope, onStep) {
  var step = function (p) { return p.then(function (x) { if (onStep) onStep(); return x; }); };
  var n = DIMS.length;
  var progSql = 'AND ' + scopeClause(scope) + ' ';

  var forecastWhere =
    q(COL.lineType) + " = 'Forecast' " +
    "AND " + q(COL.forecastDate) + " >= '" + WINDOW_START + "' " +
    "AND " + q(COL.forecastDate) + " < '" + NEXT12_END + "' " +
    progSql;

  var salesWhere =
    q(COL.lineType) + " = 'Sales Invoice' " +
    "AND " + q(COL.invoiceDate) + " >= '" + WINDOW_START + "' " +
    "AND " + q(COL.invoiceDate) + " < '" + TOMORROW + "' " +
    progSql;

  var onHandSql =
    'SELECT ' + q(DIMS[2]) + ' AS c0, ' + q(DIMS[5]) + ' AS c1, SUM(' + q(COL.onHand) + ') AS u, COUNT(' + q(COL.onHand) + ') AS n ' +
    'FROM ' + ALIAS + ' ' +
    'WHERE ' + lineTypeClause() + ' AND ' + scopeClause(scope) + ' ' +
    'GROUP BY ' + q(DIMS[2]) + ', ' + q(DIMS[5]);

  var forecasterSql =
    'SELECT ' + q(DIMS[2]) + ' AS c0, ' + q(COL.forecaster) + ' AS c1 ' +
    'FROM ' + ALIAS + ' ' +
    'WHERE ' + q(COL.lineType) + " = 'Forecast' AND " + scopeClause(scope) + ' ' +
    'GROUP BY ' + q(DIMS[2]) + ', ' + q(COL.forecaster);

  return Promise.all([
    step(runSql(onHandSql)),
    step(runDatedQuery(COL.forecastDate, forecastWhere, COL.forecastUnits)),
    step(runDatedQuery(COL.invoiceDate, salesWhere, COL.invoicedQty)),
    step(runSql(forecasterSql).catch(function (err) {
      console.warn('Could not load Forecaster names', err);
      return [];
    }))
  ]).then(function (res) {
    res[0].forEach(function (r) {
      addItemOnHand(toText(pick(r, 'c0', 0)), toText(pick(r, 'c1', 1)), pick(r, 'u', 2), pick(r, 'n', 3));
    });
    res[1].forEach(function (x) { addForecast(x.dims, x.date, x.u); });
    res[2].forEach(function (x) { addInvoice(x.dims, x.date, x.u); });
    res[3].forEach(function (r) { addForecaster(toText(pick(r, 'c0', 0)), pick(r, 'c1', 1)); });
  });
}

var itemForecasters = {};

function addForecaster(itemId, name) {
  if (isBlank(itemId) || isBlank(name)) return;
  (itemForecasters[itemId] = itemForecasters[itemId] || {})[String(name).trim()] = true;
}

function loadViaRows(scope) {
  var fields = DIMS.concat([
    COL.lineType, COL.forecastDate, COL.forecastUnits,
    COL.invoiceDate, COL.invoicedQty, COL.onHand,
    COL.forecaster
  ]);
  function lookup(values) {
    if (!values.length) return null;
    var o = {};
    values.forEach(function (v) { o[v] = true; });
    return o;
  }
  var wantedProg = lookup(scope.programs);
  var wantedStatus = lookup(scope.statuses);
  var url = '/data/v1/' + ALIAS + '?fields=' + encodeURIComponent(fields.join(','));
  return domo.get(url).then(function (rows) {
    rows.forEach(function (r) {
      var dims = DIMS.map(function (d) { return toText(r[d]); });
      if (wantedProg && !wantedProg[dims[0]]) return;
      if (wantedStatus && !wantedStatus[dims[4]]) return;
      if (isExcludedMember(dims[5])) return;
      if (REQUIRED_DIMS.some(function (i) { return isBlank(dims[i]); }) || isExcludedStatus(dims[4])) return;

      if (LINE_TYPES.indexOf(r[COL.lineType]) === -1) return;

      var oh = r[COL.onHand];
      var hasOnHand = oh !== null && oh !== undefined && oh !== '';
      addItemOnHand(dims[2], dims[5], hasOnHand ? oh : 0, hasOnHand ? 1 : 0);

      if (r[COL.lineType] === 'Forecast') {
        addForecast(dims, r[COL.forecastDate], r[COL.forecastUnits]);
        if (!isExcluded(dims)) addForecaster(dims[2], r[COL.forecaster]);
      } else if (r[COL.lineType] === 'Sales Invoice') {
        addInvoice(dims, r[COL.invoiceDate], r[COL.invoicedQty]);
      }
    });
  });
}

function finalizeRecords(list) {
  buildBuCodes(list.map(function (rec) { return rec.dims[7]; }));
  if (typeof matchDefaultBu === 'function') setTimeout(function () { matchDefaultBu(); updateFilterLabels(); renderBody(); }, 0);
  var availByItem = {};
  Object.keys(itemStock).forEach(function (id) { availByItem[id] = availableOnHand(itemStock[id]); });

  list.forEach(function (rec) {
    rec.avail = availByItem[rec.dims[2]] || 0;
    rec.availTip = onHandBreakdown(rec.dims[2]);
    addPriorTotals(rec);
    rec.accuracy = forecastAccuracy(rec);
  });
}

function hasRecentActivity(rec) {
  for (var i = 0; i <= MONTHS_BACK; i++) {
    if (rec.fc[i] !== 0 || rec.inv[i] !== 0) return true;
  }
  return false;
}

function resetData() {
  records = {};
  recordOrder = [];
  itemStock = {};
}


var columns = [];

function forecasterText(r) {
  var set = itemForecasters[r.dims[2]];
  return set ? Object.keys(set).sort(collator.compare).join(', ') : '';
}

columns.push({ label: 'Business Unit', headerHtml: 'Business<br>Unit', type: 'text', bu: true, frozen: 0,
  get: function (r) { return buCode(r.dims[7]); }, long: function (r) { return r.dims[7]; } });

for (var di = 0; di < DISPLAY_DIMS; di++) {
  (function (i) {
    columns.push({
      label: DIM_LABELS[i] || DIMS[i], headerHtml: DIM_HEADER_HTML[i],
      type: 'text', badge: i === 4, frozen: columns.length, get: function (r) { return r.dims[i]; }
    });
    if (i === DISPLAY_DIMS - 1) columns.push({ label: 'Forecaster', type: 'text', frozen: columns.length, get: forecasterText });
  })(di);
}

var DISPLAY_COLS = columns.length;

columns.push({
  label: 'Available On Hand', type: 'num', pairStart: true, frozen: DISPLAY_COLS,
  get: function (r) { return r.avail; },
  tip: function (r) { return r.availTip; },
  total: function (rows) {
    var seen = {}, sum = 0;
    rows.forEach(function (r) {
      if (!seen[r.dims[2]]) { seen[r.dims[2]] = true; sum += r.avail; }
    });
    return sum;
  }
});
var PRIOR12_PILL = [monthLabel(MONTHS_BACK), '-', monthLabel(1)];
columns.push({ label: 'Total Forecast Units Prior 12 Months', type: 'num', pairStart: true, frozen: DISPLAY_COLS + 1,
  get: function (r) { return r.fcPrior12; }, topPill: PRIOR12_PILL, topPillGroup: 'prior12' });
columns.push({ label: 'Total Invoiced Sales Units Prior 12 Months', type: 'num', frozen: DISPLAY_COLS + 2,
  get: function (r) { return r.invPrior12; }, topPill: PRIOR12_PILL, topPillGroup: 'prior12' });
columns.push({ label: 'Total Variance Units Prior 12 Months', type: 'num', signed: true, frozen: DISPLAY_COLS + 3, get: function (r) { return r.variance; },
  topPill: PRIOR12_PILL, topPillGroup: 'prior12' });
columns.push({
  label: 'Forecast Accuracy %',
  type: 'num',
  pct: true,
  pairStart: true,
  frozen: DISPLAY_COLS + 4,
  get: function (r) { return r.accuracy; },
  total: function (rows) {
    var sales = 0, fc = 0;
    rows.forEach(function (r) {
      for (var i = 1; i <= MONTHS_BACK; i++) { sales += r.inv[i]; fc += r.fc[i]; }
    });
    return accuracyPct(sales, fc);
  }
});
var SHOW_NEXT12 = false;
if (SHOW_NEXT12) columns.push({ label: 'Next 12 Months Forecast', type: 'num', pairStart: true, frozen: DISPLAY_COLS + 5,
  wip: true,
  headerHtml: 'Next 12 Months Forecast<span class="wip-note" title="Work in progress: these numbers are still being checked against Domo. Use with caution.">&#9888; Work in progress</span>',
  get: function (r) { return r.fcNext12; },
  topPill: [monthLabel(0), '-', monthLabel(-11)], topPillCurrent: true,
  topPillTip: 'This month and the 11 months after it' });

var FROZEN_COLS = DISPLAY_COLS + (SHOW_NEXT12 ? 6 : 5);

var THIS_MONTH_GROUP = monthLabel(0) + ' · This Month';
columns.push({ label: 'Forecast Units', csvLabel: 'Forecast Units This Month', group: THIS_MONTH_GROUP, type: 'num', band: true, pairStart: true, get: function (r) { return r.fc[0]; } });
columns.push({ label: 'Invoiced Sales Units MTD', csvLabel: 'Invoiced Sales Units MTD', group: THIS_MONTH_GROUP, type: 'num', band: true, get: function (r) { return r.inv[0]; } });
columns.push({
  label: 'Difference',
  csvLabel: 'Difference This Month',
  group: THIS_MONTH_GROUP, type: 'num', band: true, signed: true, diff: true,
  get: function (r) { return r.inv[0] - r.fc[0]; }
});

for (var back = 1; back <= MONTHS_BACK; back++) {
  (function (b) {
    var band = b % 2 === 0;
    var month = monthLabel(b);
    columns.push({
      label: 'Forecast Units',
      csvLabel: 'Forecast Units ' + month,
      group: month,
      type: 'num',
      band: band,
      pairStart: true,
      get: function (r) { return r.fc[b]; }
    });
    columns.push({
      label: 'Invoiced Sales Units',
      csvLabel: 'Invoiced Sales Units ' + month,
      group: month,
      type: 'num',
      band: band,
      get: function (r) { return r.inv[b]; }
    });
    columns.push({
      label: 'Difference',
      csvLabel: 'Difference ' + month,
      group: month,
      type: 'num',
      band: band,
      signed: true,
      diff: true,
      get: function (r) { return r.inv[b] - r.fc[b]; }
    });
  })(back);
}

var PRIOR_FC_COLS = columns.filter(function (c) { return c.label === 'Forecast Units' && c.group && c.group !== THIS_MONTH_GROUP; });
var PRIOR_INV_COLS = columns.filter(function (c) { return c.label === 'Invoiced Sales Units' && c.group && c.group !== THIS_MONTH_GROUP; });

function asShown(v) {
  return Math.round((Number(v) || 0) * 100) / 100;
}

function sumShown(cols, rec) {
  return asShown(cols.reduce(function (s, c) { return s + asShown(c.get(rec)); }, 0));
}

function addPriorTotals(rec) {
  rec.fcPrior12 = sumShown(PRIOR_FC_COLS, rec);
  rec.invPrior12 = sumShown(PRIOR_INV_COLS, rec);
  rec.variance = asShown(rec.invPrior12 - rec.fcPrior12);
}

var GROUP_COLS = 6;
var ITEM_COL = 3;


var fmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
var fmtCompact = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

function prettyDate(d) {
  return MONTH_NAMES[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
}

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}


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

function $(sel) {
  return document.querySelector(sel);
}


var selected = {};
var itemDescriptions = {};
var openFilterId = null;

var DEFAULT_STATUSES = ['Active'];
var DEFAULT_BUS = [];
var SERVER_FILTERS = ['program', 'replen'];
var serverOptions = { program: [], replen: [], parent: [] };
var loadedScopeKey = null;

FILTERS.forEach(function (f) { selected[f.id] = {}; });

function selectedPrograms() {
  return Object.keys(selected.program).sort();
}

function currentScope() {
  return { programs: selectedPrograms(), statuses: Object.keys(selected.replen).sort() };
}

function scopeKey(scope) {
  return scope.programs.join('\u0001') + '\u0002' + scope.statuses.join('\u0001');
}

function defaultStatuses() {
  var wanted = DEFAULT_STATUSES.map(normalizeName);
  return serverOptions.replen.filter(function (s) { return wanted.indexOf(normalizeName(s)) !== -1; }).sort();
}

function buKey(s) {
  return String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]/g, '');
}

function defaultBus() {
  var seen = {};
  recordOrder.forEach(function (r) { if (r.dims[7]) seen[r.dims[7]] = true; });
  return DEFAULT_BUS.map(function (want) {
    var hit = Object.keys(seen).filter(function (v) { return buKey(v) === buKey(want); })[0];
    return hit || want;
  }).sort();
}

function matchDefaultBu() {
  var cur = Object.keys(selected.bu);
  var isDefault = cur.length === DEFAULT_BUS.length && cur.every(function (v) {
    return DEFAULT_BUS.some(function (d) { return buKey(d) === buKey(v); });
  });
  if (!isDefault) return;
  selected.bu = {};
  defaultBus().forEach(function (v) { selected.bu[v] = true; });
}

function selectedCount(id) {
  return Object.keys(selected[id]).length;
}


function filterById(id) {
  return FILTERS.filter(function (f) { return f.id === id; })[0];
}

function filterValues(f, r) {
  if (f.id === 'forecaster') {
    var set = itemForecasters[r.dims[2]];
    var names = set ? Object.keys(set) : [];
    return names.length ? names : [''];
  }
  return [r.dims[f.dim]];
}

function passes(r, skipId) {
  for (var i = 0; i < FILTERS.length; i++) {
    var f = FILTERS[i];
    if (f.id === skipId || selectedCount(f.id) === 0) continue;
    var vals = filterValues(f, r);
    var hit = false;
    for (var k = 0; k < vals.length; k++) {
      if (selected[f.id][vals[k]]) { hit = true; break; }
    }
    if (!hit) return false;
  }
  return true;
}

function optionLabel(f, value) {
  if (value === '') return '(Blank)';
  if (f.id === 'bu') return value + ' (' + buCode(value) + ')';
  if (f.id === 'item' && itemDescriptions[value]) return value + ' – ' + itemDescriptions[value];
  return value;
}

function filterOptions(f) {
  var seen = {};
  if (serverOptions[f.id]) serverOptions[f.id].forEach(function (p) { seen[p] = true; });
  recordOrder.forEach(function (r) {
    if (passes(r, f.id)) filterValues(f, r).forEach(function (v) { seen[v] = true; });
  });
  Object.keys(selected[f.id]).forEach(function (v) { seen[v] = true; });
  return Object.keys(seen).sort(function (a, b) {
    if (a === '') return 1;
    if (b === '') return -1;
    return a.localeCompare(b, undefined, { numeric: true });
  });
}

var MAX_OPTIONS = 500;

function filterBoxHtml(f) {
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
}

function buildFilters() {
  $('#filters').innerHTML = FILTER_GROUPS.map(function (g) {
    return '<div class="filter-group" style="--n:' + g.ids.length + '">' +
      '<div class="filter-group-title">' + esc(g.title) + '</div>' +
      '<div class="filter-group-items">' + g.ids.map(function (id) { return filterBoxHtml(filterById(id)); }).join('') + '</div>' +
    '</div>';
  }).join('');

  FILTERS.forEach(function (f) {
    var el = filterEl(f.id);
    el.querySelector('.filter-toggle').addEventListener('click', function (e) {
      e.stopPropagation();
      toggleFilter(f.id);
    });
    el.querySelector('.filter-panel').addEventListener('click', function (e) {
      e.stopPropagation();
    });
    el.querySelector('input[type="search"]').addEventListener('input', function () {
      renderFilterOptions(f);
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
      if (act === 'all') {
        currentMatches(f).forEach(function (v) { draft[v] = true; });
      } else if (act === 'none') {
        draft = {};
      } else {
        return;
      }
      renderFilterOptions(f);
    });
    el.querySelector('.apply-btn').addEventListener('click', function () {
      applyDraft(f);
    });
    el.querySelector('input[type="search"]').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') applyDraft(f);
    });
  });
}

function filterEl(id) {
  return document.querySelector('.filter[data-filter="' + id + '"]');
}

var MATCH_MODES = [
  { id: 'contains', label: 'Contains', word: 'containing', test: function (s, t) { return s.indexOf(t) !== -1; } },
  { id: 'starts', label: 'Begins with', word: 'beginning with', test: function (s, t) { return s.indexOf(t) === 0; } },
  { id: 'ends', label: 'Ends with', word: 'ending with', test: function (s, t) { return s.slice(-t.length) === t; } },
  { id: 'exact', label: 'Exact', word: 'exactly matching', test: function (s, t) { return s === t; } }
];

function searchState(f) {
  var el = filterEl(f.id);
  var modeId = el.querySelector('.match-mode').value;
  return {
    raw: el.querySelector('input[type="search"]').value.trim(),
    mode: MATCH_MODES.filter(function (m) { return m.id === modeId; })[0] || MATCH_MODES[0]
  };
}

function searchTexts(f, v) {
  if (f.id === 'item') return [v, itemDescriptions[v] || '', optionLabel(f, v)];
  return [optionLabel(f, v)];
}

function currentMatches(f) {
  var s = searchState(f);
  var term = s.raw.toLowerCase();
  var opts = filterOptions(f);
  if (!term) return opts;
  return opts.filter(function (v) {
    return searchTexts(f, v).some(function (t) { return s.mode.test(t.toLowerCase(), term); });
  });
}

function renderFilterOptions(f) {
  var el = filterEl(f.id);
  var matches = currentMatches(f);
  var shown = matches.slice(0, MAX_OPTIONS);
  var pending = openFilterId === f.id && draft ? draft : selected[f.id];
  el.querySelector('.filter-options').innerHTML = shown.map(function (v) {
    var label = optionLabel(f, v);
    return '<label class="filter-option">' +
      '<input type="checkbox" data-value="' + esc(v) + '"' + (pending[v] ? ' checked' : '') + ' />' +
      (f.id === 'replen' && v !== '' ? statusBadge(v) :
        '<span class="' + (v === '' ? 'blank' : '') + '">' + esc(label) + '</span>') + '</label>';
  }).join('');
  var note = matches.length === 0 ? 'No matches.' :
    matches.length > MAX_OPTIONS ? 'Showing first ' + MAX_OPTIONS + ' of ' + fmtCompact.format(matches.length) + '. Type to narrow the list.' :
    fmtCompact.format(matches.length) + ' option' + (matches.length === 1 ? '' : 's');
  el.querySelector('.filter-note').textContent = note;

  var s = searchState(f);
  var btn = el.querySelector('.select-all');
  btn.textContent = s.raw
    ? 'Select all ' + s.mode.word + ' "' + s.raw + '" (' + fmtCompact.format(matches.length) + ')'
    : 'Select all (' + fmtCompact.format(matches.length) + ')';
  btn.title = btn.textContent;
  btn.disabled = matches.length === 0;
  updateApplyButton(f);
}

var draft = null;

function sameSelection(a, b) {
  return Object.keys(a).sort().join('\u0001') === Object.keys(b).sort().join('\u0001');
}

function updateApplyButton(f) {
  if (!draft || openFilterId !== f.id) return;
  var btn = filterEl(f.id).querySelector('.apply-btn');
  var n = Object.keys(draft).length;
  btn.textContent = n ? 'Apply (' + fmtCompact.format(n) + ')' : 'Apply';
  btn.classList.toggle('changed', !sameSelection(draft, selected[f.id]));
}

function applyDraft(f) {
  if (!draft || openFilterId !== f.id) return;
  selected[f.id] = draft;
  draft = null;
  onFiltersChanged();
  closeFilters();
}

function toggleFilter(id) {
  var wasOpen = openFilterId === id;
  closeFilters();
  if (wasOpen) return;
  openFilterId = id;
  draft = {};
  Object.keys(selected[id]).forEach(function (k) { draft[k] = true; });
  var el = filterEl(id);
  el.classList.add('open');
  var input = el.querySelector('input[type="search"]');
  input.value = '';
  renderFilterOptions(filterById(id));
  input.focus();
}

function closeFilters() {
  openFilterId = null;
  draft = null;
  var open = document.querySelectorAll('.filter.open');
  for (var i = 0; i < open.length; i++) open[i].classList.remove('open');
  if (loadedScopeKey !== null && scopeKey(currentScope()) !== loadedScopeKey) loadData();
}

function updateFilterLabels() {
  FILTERS.forEach(function (f) {
    var el = filterEl(f.id);
    var keys = Object.keys(selected[f.id]);
    var text = keys.length === 0 ? 'All' : keys.length === 1 ? optionLabel(f, keys[0]) : keys.length + ' selected';
    el.querySelector('.value').textContent = text;
    el.querySelector('.filter-toggle').title = keys.length ? keys.map(function (k) { return optionLabel(f, k); }).join('\n') : '';
    el.classList.toggle('active', keys.length > 0);
  });
  $('#reset-filters').disabled = isDefaultFilters();
}

function applyDefaultFilters() {
  FILTERS.forEach(function (f) { selected[f.id] = {}; });
  defaultStatuses().forEach(function (s) { selected.replen[s] = true; });
  defaultBus().forEach(function (b) { selected.bu[b] = true; });
}

function isDefaultFilters() {
  return FILTERS.every(function (f) {
    if (f.id === 'bu') return Object.keys(selected.bu).sort().join('\u0001') === defaultBus().join('\u0001');
    if (f.id !== 'replen') return selectedCount(f.id) === 0;
    return Object.keys(selected.replen).sort().join('\u0001') === defaultStatuses().join('\u0001');
  });
}

function onFiltersChanged() {
  updateFilterLabels();
  renderBody();
}


var sortIdx = -1;
var sortDir = 1;

var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function numCompare(a, b) {
  if (a === b) return 0;
  if (a === null) return -1;
  if (b === null) return 1;
  return a - b;
}

function visibleRows() {
  var rows = recordOrder.filter(function (r) { return passes(r, null); });
  var col = sortIdx >= GROUP_COLS ? columns[sortIdx] : null;
  var di = sortIdx === 0 ? 7 : sortIdx > 0 && sortIdx < GROUP_COLS ? sortIdx - 1 : -1;
  var itemKey = di === 3 || di === 4 ? di : 2;
  function cmp(a, b, i, dir) { return collator.compare(a.dims[i], b.dims[i]) * dir; }
  return rows.sort(function (a, b) {
    return cmp(a, b, 7, di === 7 ? sortDir : 1) ||
      cmp(a, b, 0, di === 0 ? sortDir : 1) ||
      cmp(a, b, 1, di === 1 ? sortDir : 1) ||
      cmp(a, b, itemKey, di === itemKey ? sortDir : 1) ||
      cmp(a, b, 2, 1) || cmp(a, b, 3, 1) || cmp(a, b, 4, 1) ||
      (col ? (col.type === 'num' ? numCompare(col.get(a), col.get(b)) * sortDir
        : collator.compare(String(col.get(a)), String(col.get(b))) * sortDir) : 0) ||
      cmp(a, b, 5, 1);
  });
}

function groupSpans(rows) {
  var spans = rows.map(function () { return []; });
  for (var g = 0; g < GROUP_COLS; g++) {
    var start = 0;
    for (var i = 1; i <= rows.length; i++) {
      var same = i < rows.length;
      for (var k = 0; same && k <= g; k++) {
        if (columns[k].get(rows[i]) !== columns[k].get(rows[start])) same = false;
      }
      if (!same) {
        spans[start][g] = i - start;
        for (var j = start + 1; j < i; j++) spans[j][g] = 0;
        start = i;
      }
    }
  }
  return spans;
}


function colClasses(c) {
  var cls = [c.type === 'num' ? 'num' : 'text'];
  if (c.band) cls.push('band');
  if (c.pairStart) cls.push('pair-start');
  if (c.diff) cls.push('diff');
  if (c.wip) cls.push('wip');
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
    var th = document.querySelector('#grid thead th[data-idx="' + i + '"]');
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

function sortableTh(c, i, extra) {
  var cls = colClasses(c);
  if (i === sortIdx) cls.push(sortDir === 1 ? 'sorted-asc' : 'sorted-desc');
  var name = c.csvLabel || c.label;
  return '<th data-idx="' + i + '" class="' + cls.join(' ') + '"' + (extra || '') +
    ' title="Sort by ' + esc(name) + '">' + (c.headerHtml || esc(c.label)) + '</th>';
}

function renderHeader() {
  var top = '';
  var bottom = '';
  for (var i = 0; i < columns.length; i++) {
    var c = columns[i];
    if (c.topPill) {
      var sameAsPrev = c.topPillGroup && i > 0 && columns[i - 1].topPillGroup === c.topPillGroup;
      if (sameAsPrev) { bottom += sortableTh(c, i); continue; }
      var pspan = 1;
      while (c.topPillGroup && columns[i + pspan] && columns[i + pspan].topPillGroup === c.topPillGroup) pspan++;
      var frz = colClasses(c).filter(function (k) { return /^frz/.test(k) && k !== 'frz-last'; });
      top += '<th class="month-head ' + frz.join(' ') + '"' + (pspan > 1 ? ' colspan="' + pspan + '"' : '') + '><span class="month-pill stacked' + (c.topPillCurrent ? ' current' : '') +
        '" title="' + esc(c.topPillTip || 'The 12 full months before this one') + '">' +
        c.topPill.map(esc).join('<br>') + '</span></th>';
      bottom += sortableTh(c, i);
      continue;
    }
    if (!c.group) {
      top += sortableTh(c, i, ' rowspan="2"');
      continue;
    }
    if (i === 0 || columns[i - 1].group !== c.group) {
      var span = 1;
      while (columns[i + span] && columns[i + span].group === c.group) span++;
      var pillCls = c.group === THIS_MONTH_GROUP ? 'month-pill current' : 'month-pill';
      top += '<th class="month-head' + (c.band ? ' band' : '') + '" colspan="' + span + '">' +
        '<span class="' + pillCls + '">' + esc(c.group) + '</span></th>';
    }
    bottom += sortableTh(c, i);
  }
  var thead = $('#grid thead');
  thead.innerHTML = '<tr>' + top + '</tr><tr class="sub-head">' + bottom + '</tr>';

  var firstRowHeight = thead.rows[0].getBoundingClientRect().height;
  var subs = thead.querySelectorAll('tr.sub-head th');
  for (var k = 0; k < subs.length; k++) subs[k].style.top = firstRowHeight + 'px';
}

var fmtPct = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function numTone(c, v) {
  if (c.pct) {
    if (v === null) return 'zero';
    return Math.round(v * 10) / 10 < 85 ? 'neg' : 'pos';
  }
  if (v === 0) return 'zero';
  if (c.signed && v < 0) return 'neg';
  if (c.signed && v > 0) return 'pos';
  return '';
}

function numCell(c, v, tip) {
  var cls = colClasses(c);
  var titleAttr = tip ? ' title="' + esc(tip) + '"' : '';
  var tone = numTone(c, v);
  if (tone) cls.push(tone);
  if (c.pct) {
    if (v === null) return '<td class="' + cls.join(' ') + '" title="No forecast in the prior 12 months">–</td>';
    return '<td class="' + cls.join(' ') + '">' + fmtPct.format(Math.round(v * 10) / 10) + '%</td>';
  }
  var text = c.signed && v > 0 ? '+' + fmt.format(v) : fmt.format(v);
  return '<td class="' + cls.join(' ') + '"' + titleAttr + '>' + text + '</td>';
}

function updateTableCounts() {
  var items = {};
  currentRows.forEach(function (r) { items[r.dims[2]] = true; });
  var n = Object.keys(items).length, rows = currentRows.length;
  var loading = !recordOrder.length;
  $('#item-count').textContent = loading ? '' : fmtCompact.format(n) + ' item' + (n === 1 ? '' : 's') + ' in view';
  $('#row-count').textContent = loading ? '' : fmtCompact.format(rows) + ' row' + (rows === 1 ? '' : 's');
}

var RENDER_STEP = 200;
var renderLimit = RENDER_STEP;
var currentRows = [];
var currentTotals = [];

function renderBody(append) {
  if (!append) {
    currentRows = visibleRows();
    renderLimit = RENDER_STEP;
    currentTotals = columns.map(function () { return 0; });
    currentRows.forEach(function (r) {
      for (var i = 0; i < columns.length; i++) {
        if (columns[i].type === 'num' && !columns[i].total) currentTotals[i] += columns[i].get(r);
      }
    });
    columns.forEach(function (c, i) { if (c.total) currentTotals[i] = c.total(currentRows); });
    $('.table-wrap').scrollTop = 0;
  }
  var allRows = currentRows;
  var totals = currentTotals;
  var rows = allRows.slice(0, renderLimit);
  var spans = groupSpans(rows);

  var html = rows.map(function (r, ri) {
    return '<tr' + (ri > 0 && spans[ri][ITEM_COL] > 0 ? ' class="item-start"' : '') + '>' + columns.map(function (c, i) {
      var v = c.get(r);
      if (c.type === 'num') return numCell(c, v, c.tip ? c.tip(r) : null);
      if (i < GROUP_COLS) {
        var span = spans[ri][i];
        if (span === 0) return '';
        return '<td class="group group-' + i + ' ' + colClasses(c).join(' ') + '" rowspan="' + span + '"' + (c.long ? ' title="' + esc(c.long(r)) + '"' : '') + '>' +
          (c.badge ? (v === '' ? '' : statusBadge(v)) : esc(v)) + '</td>';
      }
      var tdOpen = '<td class="' + colClasses(c).join(' ') + '">';
      if (c.badge) return tdOpen + (v === '' ? '' : statusBadge(v)) + '</td>';
      return tdOpen + esc(v) + '</td>';
    }).join('') + '</tr>';
  }).join('');

  if (rows.length < allRows.length) {
    html += '<tr><td class="more-rows" colspan="' + columns.length + '">Showing ' +
      fmtCompact.format(rows.length) + ' of ' + fmtCompact.format(allRows.length) +
      ' rows · scroll down to load more</td></tr>';
  }

  if (!rows.length) {
    html = '<tr><td class="empty" colspan="' + columns.length + '">' +
      (recordOrder.length ? 'No rows match the current filters.' :
        loadSeq && !$('.table-card').classList.contains('loading') ? 'No data for the current filters.' : '') +
      '</td></tr>';
  }
  $('#grid tbody').innerHTML = html;
  updateTableCounts();

  var foot = '<tr><td class="frz frz-0" colspan="' + DISPLAY_COLS + '">Total · ' + fmtCompact.format(allRows.length) + ' row' + (allRows.length === 1 ? '' : 's') + '</td>';
  for (var i = DISPLAY_COLS; i < columns.length; i++) foot += numCell(columns[i], totals[i]);
  $('#grid tfoot').innerHTML = foot + '</tr>';

  updateFreezeOffsets();
}

function render() {
  renderHeader();
  renderBody();
}

$('.table-wrap').addEventListener('scroll', function () {
  var el = this;
  if (renderLimit >= currentRows.length) return;
  if (el.scrollTop + el.clientHeight < el.scrollHeight - 400) return;
  renderLimit += RENDER_STEP;
  renderBody(true);
});

function setStatus(msg, isError) {
  progressStop();
  var el = $('#status');
  el.textContent = msg;
  el.className = 'status' + (isError ? ' error' : '');
  el.style.display = msg ? '' : 'none';
}


var progress = { running: false, shown: 0, target: 0, next: 0, label: 'Loading data', timer: null };

function progressStart(label) {
  progress.label = label || 'Loading data';
  if (progress.running) return;
  progress.running = true;
  progress.shown = 0;
  progress.target = 0;
  progress.next = 8;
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


function csvCell(v) {
  var s = String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}


$('#grid thead').addEventListener('click', function (e) {
  var th = e.target.closest('th');
  if (!th) return;
  var idx = parseInt(th.getAttribute('data-idx'), 10);
  if (idx === sortIdx) {
    sortDir = -sortDir;
  } else {
    sortIdx = idx;
    sortDir = columns[idx].type === 'num' ? -1 : 1;
  }
  render();
});

$('#reset-filters').addEventListener('click', function (e) {
  e.stopPropagation();
  applyDefaultFilters();
  onFiltersChanged();
  closeFilters();
});


document.addEventListener('click', closeFilters);
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') closeFilters();
});

var MR_EXPORT_TABLES = [
  { id: 'program', label: 'By Program', levels: ['program'] },
  { id: 'member', label: 'By Member', levels: ['member'] },
  { id: 'bu', label: 'By Business Unit', levels: ['bu'] },
  { id: 'programMember', label: 'Program × Member', levels: ['program', 'member'] },
  { id: 'buMember', label: 'Business Unit × Member', levels: ['bu', 'member'] },
  { id: 'sku', label: 'SKU detail (member × item)', levels: null }
];
var epTable = null, epData = null;

function exportLabel(c) {
  return c.csvLabel || c.label;
}

function txtCol(label, get) {
  return { label: label, type: 'text', get: get };
}

function mrExportTable(id) {
  var t = MR_EXPORT_TABLES.filter(function (x) { return x.id === id; })[0];
  var rows = recordOrder.filter(function (r) { return passes(r, null); });
  var text, list;
  if (!t.levels) {
    text = [
      txtCol('Business Unit', function (r) { return r.dims[7]; }),
      txtCol('Program Name', function (r) { return r.dims[0]; }),
      txtCol('Parent Member Name', function (r) { return r.dims[5]; }),
      txtCol('ABC Item ID', function (r) { return r.dims[2]; }),
      txtCol('Item Description', function (r) { return r.dims[3]; }),
      txtCol('Supplier Name', function (r) { return r.dims[1]; }),
      Object.assign(txtCol('Replenishment Status', function (r) { return r.dims[4]; }), { badge: true }),
      txtCol('Forecaster', forecasterText)
    ];
    list = rows.map(function (r) { return { r: r, keys: [r.dims[0], r.dims[5], r.dims[2]] }; });
  } else {
    var groups = {}, order = [];
    rows.forEach(function (r) {
      var keys = t.levels.map(function (k) { return MR_LEVELS[k].key(r); });
      var k = keys.join('\u0001');
      if (!groups[k]) { groups[k] = { keys: keys, rows: [] }; order.push(k); }
      groups[k].rows.push(r);
    });
    text = t.levels.map(function (k, i) { return Object.assign(txtCol(MR_LEVELS[k].name, function (r) { return r.keys[i]; }), { xlName: true }); });
    list = order.map(function (k) {
      var a = mrAggregate(groups[k].rows);
      a.keys = groups[k].keys;
      return { r: a, keys: a.keys };
    });
  }
  list.sort(function (a, b) {
    for (var i = 0; i < a.keys.length; i++) {
      var c = collator.compare(String(a.keys[i]), String(b.keys[i]));
      if (c) return c;
    }
    return 0;
  });
  return { table: t, cols: text.concat(NUM_COLS), rows: list.map(function (x) { return x.r; }) };
}

function mrExportStart() {
  var depth = mrPath[mrTab].length;
  if (depth >= 2) return 'sku';
  if (depth === 0) return mrTab;
  return mrTab === 'bu' ? 'buMember' : 'programMember';
}

function epSavedCols(id) {
  try { var x = JSON.parse(window.localStorage.getItem('mr-export-columns-' + id)); return Array.isArray(x) ? x : null; } catch (e) { return null; }
}

function openExportPicker() {
  var box = $('#export-picker');
  box.querySelector('.ep-tables').innerHTML = MR_EXPORT_TABLES.map(function (x) {
    return '<label class="ep-table"><input type="radio" name="ep-table" value="' + x.id + '"><span>' + esc(x.label) + '</span></label>';
  }).join('');
  box.hidden = false;
  var start = box.querySelector('input[name="ep-table"][value="' + mrExportStart() + '"]');
  start.checked = true;
  pickExportTable(start.value);
}

function pickExportTable(id) {
  var box = $('#export-picker');
  epTable = id;
  epData = mrExportTable(id);
  box.querySelector('.ep-step2').hidden = false;
  var saved = epSavedCols(id);
  box.querySelector('.ep-list').innerHTML = epData.cols.map(function (c, i) {
    var on = !saved || saved.indexOf(exportLabel(c)) !== -1 || /\d{4}/.test(exportLabel(c));
    return '<label class="ep-item"><input type="checkbox" data-i="' + i + '"' + (on ? ' checked' : '') + '><span>' + esc(exportLabel(c)) + '</span></label>';
  }).join('');
  var n = epData.rows.length;
  var loading = $('.table-card').classList.contains('loading');
  box.querySelector('.ep-rows').textContent = n
    ? fmt.format(n) + ' row' + (n === 1 ? '' : 's') + ' to export · all filters applied'
    : loading ? 'Still loading the data. Try again in a moment.' : 'No rows match the current filters.';
  updateExportPicker();
}

function pickedCols() {
  return [].map.call(document.querySelectorAll('#export-picker .ep-list input:checked'), function (x) { return Number(x.getAttribute('data-i')); });
}

function updateExportPicker() {
  var box = $('#export-picker');
  var n = pickedCols().length, total = box.querySelectorAll('.ep-list input').length;
  box.querySelector('.ep-count').textContent = epTable ? n + ' of ' + total + ' columns' : '';
  box.querySelector('.ep-submit').disabled = !epData || !epData.rows.length || !n;
}

function closeExportPicker() {
  $('#export-picker').hidden = true;
}

function exportCsv(d, keep) {
  var btn = $('#export');
  var cols = keep.map(function (i) { return d.cols[i]; });
  btn.disabled = true;
  btn.textContent = 'Exporting...';

  setTimeout(function () {
    try {
      var n = cols.length;
      var isText = cols.map(function (c) { return c.type !== 'num'; });
      var lines = new Array(d.rows.length + 1);
      lines[0] = cols.map(function (c) { return csvCell(exportLabel(c)); }).join(',');
      for (var ri = 0; ri < d.rows.length; ri++) {
        var r = d.rows[ri];
        var cells = new Array(n);
        for (var i = 0; i < n; i++) {
          var c = cols[i];
          var v = c.get(r);
          if (isText[i]) cells[i] = csvCell(v);
          else if (c.pct) cells[i] = v === null ? '' : Math.round(v * 10) / 10;
          else cells[i] = typeof v === 'number' ? Math.round(v * 100) / 100 : v;
        }
        lines[ri + 1] = cells.join(',');
      }
      var blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'member-recap-' + d.table.id.replace(/[A-Z]/g, function (ch) { return '-' + ch.toLowerCase(); }) + '-' + TODAY + '.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Export';
    }
  }, 20);
}

var XL = { band: 'F6F9FC', headBand: '274B75', diff: 'EEF6FF', primary: '1E3A5F',
  wip: 'FFF6D1', wipHead: 'F6C343', wipHeadText: '3D2E00' };
var XL_TONE = { zero: { color: 'CBD5E1' }, neg: { color: 'B42318', bold: true }, pos: { color: '1D7A46', bold: true } };
var XL_PILLS = {
  amber: ['FEF3C7', '8A5300'], blue: ['DBEAFE', '1D4F99'], green: ['DCFCE7', '17663A'], gray: ['ECEFF3', '4B5563'],
  red: ['FDE4E1', '9A2614'], purple: ['EDE7FB', '5B3AA6'], teal: ['D7F5F1', '11645B'], pink: ['FCE4F1', '9B2362'],
  indigo: ['E3E7FC', '3340A0'], lime: ['ECF7D2', '4A6511'], orange: ['FFE8D6', '9A4509']
};

function xlPill(v) {
  if (v === null || v === undefined || v === '') return null;
  var p = XL_PILLS[statusClass(String(v))];
  return p ? { fill: p[0], color: p[1], bold: true } : null;
}

function xlColors(c, o, recOf) {
  if (c.type === 'num') {
    if (c.band) { o.fill = XL.band; o.headFill = XL.headBand; }
    if (c.diff) o.fill = XL.diff;
    if (c.wip) { o.fill = XL.wip; o.headFill = XL.wipHead; o.headColor = XL.wipHeadText; }
    o.style = function (v, row) { return XL_TONE[numTone(c, c.get(recOf.get(row)))] || null; };
  } else if (c.badge) {
    o.style = xlPill;
  } else if (c.xlName) {
    o.color = XL.primary;
    o.bold = true;
  }
  return o;
}

function downloadXlsx(d, keep) {
  var cols = keep.map(function (i) { return d.cols[i]; });
  var recOf = new Map();
  return AbcExcel.download({
    fileName: 'member-recap-' + d.table.id.replace(/[A-Z]/g, function (ch) { return '-' + ch.toLowerCase(); }) + '-' + TODAY,
    title: 'Member Recap for Forecast · ' + d.table.label,
    filters: AbcExcel.pageFilters(selected),
    notes: [
      'Prior 12 months: ' + monthLabel(MONTHS_BACK) + ' – ' + monthLabel(1) + ' (the Prior 12 Months totals and Forecast Accuracy %). ' +
        'This Month: ' + monthLabel(0) + ', invoiced through today (Central time).',
      'Forecast Accuracy % = invoiced units / forecast units over the prior 12 months. Difference = Invoiced - Forecast.',
      'All rows matching the filters, wherever the drill-down is. Always left out: members ' + EXCLUDED_MEMBERS.join('; ') +
        '; Replenishment Status ' + EXCLUDED_STATUSES.join(', ') + '; members not on the report\'s member list.'
    ],
    sheets: [{
      name: d.table.label,
      columns: cols.map(function (c) {
        return xlColors(c, { label: exportLabel(c), type: c.type !== 'num' ? 'text' : c.pct ? 'pct' : 'num', decimals: c.pct ? 1 : undefined }, recOf);
      }),
      rows: d.rows.map(function (r) {
        var row = cols.map(function (c) {
          var v = c.get(r);
          if (c.type !== 'num') return v;
          if (v === null || v === undefined || v === '') return null;
          return c.pct ? v / 100 : v;
        });
        recOf.set(row, r);
        return row;
      })
    }]
  });
}

var exporting = false;

function exportFile(d, keep, format) {
  if (format === 'csv') { exportCsv(d, keep); return; }
  var btn = $('#export');
  if (exporting) return;
  exporting = true;
  btn.disabled = true;
  btn.textContent = 'Exporting...';
  progressStop();
  progressStart('Preparing export');
  progressSet(60, 99);
  downloadXlsx(d, keep)
    .then(function () {
      progressSet(100, 100);
      progress.shown = 100;
      progressRender();
      progressStop();
      setTimeout(function () { if (!progress.running) setStatus(''); }, 400);
      console.log('Exported ' + d.rows.length + ' rows (Excel)');
    })
    .catch(function (err) {
      console.error('Export failed', err);
      setStatus('');
      alert('The export could not be completed. Check the browser console for details.');
    })
    .then(function () {
      exporting = false;
      btn.disabled = false;
      btn.textContent = 'Export';
    });
}

$('#export').addEventListener('click', function (e) {
  e.stopPropagation();
  if (!$('#export').disabled) openExportPicker();
});

$('#export-picker').addEventListener('change', function (e) {
  if (e.target.name === 'ep-table') pickExportTable(e.target.value);
  else updateExportPicker();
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
    if (!keep.length || !epData || !epData.rows.length) return;
    try { window.localStorage.setItem('mr-export-columns-' + epTable, JSON.stringify(keep.map(function (i) { return exportLabel(epData.cols[i]); }))); } catch (err) {  }
    closeExportPicker();
    exportFile(epData, keep, AbcExcel.pickedFormat());
    return;
  }
  updateExportPicker();
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#export-picker').hidden) closeExportPicker(); });

var LANDING_URL = '../index.html';

$('#home').addEventListener('click', function (e) {
  e.stopPropagation();
  window.location.href = LANDING_URL + window.location.search;
});

updateAsOf();

function renderDateIndicators() {
  var FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  var WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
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

renderDateIndicators();

var loadSeq = 0;

function describeScope(scope) {
  var parts = [];
  if (scope.programs.length) parts.push(scope.programs.length === 1 ? scope.programs[0] : scope.programs.length + ' programs');
  if (scope.statuses.length) parts.push(scope.statuses.length === 1 ? scope.statuses[0] : scope.statuses.length + ' replenishment statuses');
  return parts.length ? parts.join(', ') : 'all programs and statuses (this can take a while)';
}

var CACHE_TTL_MS = 30 * 60 * 1000;
var CACHE_VERSION = 'v16';
var memCache = {};
var memCacheOrder = [];

function cacheKeyFor(scope) {
  return CACHE_VERSION + '|' + TODAY + '|' + scopeKey(scope);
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
        var req = indexedDB.open('abc-forecast-vs-sales', 1);
        req.onupgradeneeded = function () { req.result.createObjectStore('loads'); };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      } catch (e) {
        reject(e);
      }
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
      } catch (e) {
        resolve(null);
      }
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

var dataLoadedAt = null;

function updateAsOf() {
  $('#asof').textContent = 'Prior 12 months: ' + monthLabel(MONTHS_BACK) + ' – ' + monthLabel(1);
}

function loadData(onLoaded, force) {
  var scope = currentScope();
  var seq = ++loadSeq;
  loadedScopeKey = scopeKey(scope);
  resetData();
  itemDescriptions = {};
  itemForecasters = {};

  var started = Date.now();
  var key = cacheKeyFor(scope);
  console.log('Loading ' + describeScope(scope));
  progressStart('Loading data');
  $('.table-card').classList.add('loading');
  var usedFallback = false;
  var fromCache = false;

  var mem = !force && isFresh(memCache[key]) ? memCache[key] : null;
  var cacheLookup = mem ? Promise.resolve(mem)
    : force ? Promise.resolve(null)
    : idbGet(key).then(function (e) { return isFresh(e) ? e : null; });

  cacheLookup
    .then(function (hit) {
      if (seq !== loadSeq) return;
      if (hit) {
        fromCache = true;
        recordOrder = hit.records;
        recordOrder.forEach(function (rec) { if (typeof rec.fcPrior12 !== 'number' || isNaN(rec.fcPrior12)) addPriorTotals(rec); });
        itemForecasters = hit.forecasters || {};
        dataLoadedAt = hit.savedAt;
        buildBuCodes(recordOrder.map(function (rec) { return rec.dims[7]; }));
        setTimeout(function () { matchDefaultBu(); updateFilterLabels(); renderBody(); }, 0);
        memCachePut(key, hit);
        return;
      }
      return fetchFresh();
    })
    .then(function () {
      if (seq !== loadSeq) return;
      progressSet(92, 99);
      return new Promise(function (resolve) { setTimeout(resolve, 30); });
    })
    .then(function () {
      if (seq !== loadSeq) return;
      recordOrder.forEach(function (r) {
        if (r.dims[3] && !itemDescriptions[r.dims[2]]) itemDescriptions[r.dims[2]] = r.dims[3];
      });
      if (onLoaded) onLoaded();
      var secs = ((Date.now() - started) / 1000).toFixed(1);
      console.log('Loaded ' + recordOrder.length + ' rows in ' + secs + 's via ' +
        (fromCache ? 'cache' : usedFallback ? 'row fallback' : 'SQL API'));
      var skipped = Object.keys(notIncluded);
      if (skipped.length) {
        console.warn('Parent Member Names left out (not in INCLUDED_MEMBERS):', skipped);
      }
      notIncluded = {};
      $('.table-card').classList.remove('loading');
      updateAsOf();
      updateFilterLabels();
      render();
      progressSet(100, 100);
      progress.shown = 100;
      progressRender();
      setTimeout(function () {
        if (seq !== loadSeq) return;
        setStatus(usedFallback ? 'Loaded via the slow path (SQL API unavailable) in ' + secs + 's. See browser console.' : '');
      }, 400);
    })
    .catch(function (err) {
      if (seq !== loadSeq) return;
      console.error(err);
      $('.table-card').classList.remove('loading');
      var detail = err && (err.message || err.statusText || err.status);
      setStatus('Failed to load data' + (detail ? ': ' + detail : '') +
        '. Check the dataset mapping and column names in app.js (see browser console for details).', true);
    });

  function fetchFresh() {
    var base = progress.target;
    var QUERY_COUNT = 4;
    var stepSize = (88 - base) / QUERY_COUNT;
    var stepsDone = 0;
    progressSet(base, base + stepSize);

    return loadViaSql(scope, function () {
      if (seq !== loadSeq) return;
      stepsDone++;
      var t = base + stepsDone * stepSize;
      progressSet(t, stepsDone < QUERY_COUNT ? t + stepSize : 96);
    })
      .catch(function (err) {
        if (seq !== loadSeq) throw err;
        console.warn('SQL API aggregation failed, falling back to row fetch (slow)', err);
        usedFallback = true;
        resetData();
        progress.label = 'Loading data (slow path)';
        progressSet(progress.target, 95);
        return loadViaRows(scope);
      })
      .then(function () {
        if (seq !== loadSeq) return;
        finalizeRecords(recordOrder);
        var before = recordOrder.length;
        recordOrder = recordOrder.filter(hasRecentActivity);
        if (before !== recordOrder.length) {
          console.log('Left out ' + (before - recordOrder.length) + ' rows with no forecast or invoiced units in ' +
            monthLabel(MONTHS_BACK) + ' – ' + monthLabel(0));
        }
        dataLoadedAt = Date.now();
        var entry = { savedAt: dataLoadedAt, records: recordOrder, forecasters: itemForecasters };
        memCachePut(key, entry);
        idbPut(key, entry);
      });
  }
}

var MR_LEVELS = {
  program: { name: 'Program Name', noun: 'program', key: function (r) { return r.dims[0]; } },
  member: { name: 'Parent Member Name', noun: 'member', key: function (r) { return r.dims[5]; } },
  bu: { name: 'Business Unit', noun: 'business unit', key: function (r) { return r.dims[7]; },
    show: function (v) { return buCode(v) + ' · ' + v; } },
  sku: { name: 'SKU', noun: 'SKU', key: function (r) { return r.dims[2]; } }
};

var MR_TABS = [
  { id: 'program', label: 'Program › Member › SKU', levels: ['program', 'member', 'sku'] },
  { id: 'member', label: 'Member › Program › SKU', levels: ['member', 'program', 'sku'] },
  { id: 'bu', label: 'Business Unit › Member › SKU', levels: ['bu', 'member', 'sku'] }
];

var mrTab = 'program';
try { if (MR_TABS.some(function (t) { return t.id === window.localStorage.getItem('mr-tab'); })) mrTab = window.localStorage.getItem('mr-tab'); } catch (e) {  }
var mrPath = { program: [], member: [], bu: [] };

var BASE_COLS = columns.slice();
var NUM_COLS = BASE_COLS.slice(DISPLAY_COLS);
var BASE_FROZEN_NUM = FROZEN_COLS - DISPLAY_COLS;

function mrTabDef() {
  return MR_TABS.filter(function (t) { return t.id === mrTab; })[0];
}

function mrAggregate(rows) {
  var a = { dims: rows[0].dims.slice(), fc: {}, inv: {}, fcNext12: 0, avail: 0, kids: {}, n: rows.length };
  for (var i = 0; i <= MONTHS_BACK; i++) { a.fc[i] = 0; a.inv[i] = 0; }
  var items = {};
  rows.forEach(function (r) {
    for (var i = 0; i <= MONTHS_BACK; i++) { a.fc[i] += r.fc[i]; a.inv[i] += r.inv[i]; }
    a.fcNext12 += r.fcNext12 || 0;
    if (!items[r.dims[2]]) { items[r.dims[2]] = true; a.avail += r.avail || 0; }
  });
  if (Object.keys(items).length === 1) a.availTip = rows[0].availTip;
  addPriorTotals(a);
  a.accuracy = forecastAccuracy(a);
  return a;
}

function mrLevelData() {
  var tab = mrTabDef();
  var path = mrPath[tab.id];
  var rows = recordOrder.filter(function (r) { return passes(r, null); });
  path.forEach(function (v, i) {
    var lv = MR_LEVELS[tab.levels[i]];
    rows = rows.filter(function (r) { return lv.key(r) === v; });
  });
  var depth = Math.min(path.length, tab.levels.length - 1);
  var lv = MR_LEVELS[tab.levels[depth]];
  var next = tab.levels[depth + 1] ? MR_LEVELS[tab.levels[depth + 1]] : null;
  var groups = {}, order = [];
  rows.forEach(function (r) {
    var k = lv.key(r);
    if (!groups[k]) { groups[k] = []; order.push(k); }
    groups[k].push(r);
  });
  var list = order.map(function (k) {
    var g = mrAggregate(groups[k]);
    g.name = k;
    if (next) groups[k].forEach(function (r) { g.kids[next.key(r)] = true; });
    g.kidCount = Object.keys(g.kids).length;
    return g;
  });
  return { tab: tab, path: path, depth: depth, level: lv, next: next, rows: list, total: rows.length ? mrAggregate(rows) : null, leaf: !next };
}

function mrColumns(d) {
  var text;
  if (d.leaf) {
    text = [
      { label: 'ABC Item ID', type: 'text', get: function (r) { return r.dims[2]; } },
      { label: 'Item Description', type: 'text', get: function (r) { return r.dims[3]; } },
      { label: 'Supplier Name', type: 'text', get: function (r) { return r.dims[1]; } },
      { label: 'Replenishment Status', headerHtml: 'Replenishment<br>Status', type: 'text', badge: true, get: function (r) { return r.dims[4]; } },
      { label: 'Forecaster', type: 'text', get: forecasterText }
    ];
  } else {
    var lv = d.level;
    text = [{ label: lv.name, type: 'text', drill: true, get: function (r) { return lv.show ? lv.show(r.name) : r.name; } }];
  }
  text.forEach(function (c, i) { c.frozen = i; });
  var nums = NUM_COLS.map(function (c) {
    var o = Object.assign({}, c);
    if (c.frozen !== undefined) o.frozen = text.length + (c.frozen - DISPLAY_COLS);
    return o;
  });
  return { cols: text.concat(nums), textCount: text.length, frozen: text.length + BASE_FROZEN_NUM };
}

var mrData = null;

function mrSorted(d, cols) {
  var list = d.rows.slice();
  var col = sortIdx >= 0 && cols[sortIdx] ? cols[sortIdx] : null;
  list.sort(function (a, b) {
    if (col) {
      var c = col.type === 'num' ? numCompare(col.get(a), col.get(b)) : collator.compare(String(col.get(a)), String(col.get(b)));
      if (c) return c * sortDir;
    }
    return collator.compare(String(a.name), String(b.name));
  });
  return list;
}

function mrGuide(d) {
  var steps = d.tab.levels.map(function (k, i) {
    var lv = MR_LEVELS[k];
    var state = i < d.path.length ? 'done' : i === d.depth ? 'now' : 'next';
    var label = '<span class="mr-step-n">' + (i + 1) + '</span>' + esc(lv.name);
    return (i ? '<span class="mr-step-sep" aria-hidden="true">›</span>' : '') +
      (state === 'done'
        ? '<button type="button" class="mr-step done" data-crumb="' + i + '" title="Back to the ' + esc(lv.noun) + ' list">' + label + '</button>'
        : '<span class="mr-step ' + state + '">' + label + '</span>');
  }).join('');
  var hint = d.next ? 'Click a ' + d.level.noun + ' to see its ' + d.next.noun + 's' : 'Lowest level: the SKUs';
  var trail = '';
  if (d.path.length) {
    trail = '<nav class="mr-trail"><button type="button" class="mr-back" data-crumb="' + (d.path.length - 1) + '">‹ Back</button>' +
      '<button type="button" class="mr-crumb" data-crumb="0">All ' + esc(MR_LEVELS[d.tab.levels[0]].noun) + 's</button>' +
      d.path.map(function (v, i) {
        var lv = MR_LEVELS[d.tab.levels[i]];
        return '<span class="mr-step-sep">›</span><button type="button" class="mr-crumb' + (i === d.path.length - 1 ? ' on' : '') + '" data-crumb="' + (i + 1) + '">' +
          esc(lv.show ? lv.show(v) : v) + '</button>';
      }).join('') + '</nav>';
  }
  $('#mr-guide').innerHTML = '<div class="mr-steps">' + steps + '<span class="mr-hint">' + esc(hint) + '</span></div>' + trail;
}

function mrTabsHtml() {
  $('#mr-tabs').innerHTML = MR_TABS.map(function (t) {
    var on = t.id === mrTab;
    return '<button type="button" role="tab" class="mr-tab' + (on ? ' on' : '') + '" data-tab="' + t.id + '" aria-selected="' + on + '">' + esc(t.label) + '</button>';
  }).join('');
}

renderHeader = (function (base) {
  return function () {
    mrData = mrLevelData();
    if (mrData.path.length && !mrData.rows.length) { mrPath[mrTab] = []; mrData = mrLevelData(); }
    var v = mrColumns(mrData);
    columns = v.cols;
    FROZEN_COLS = v.frozen;
    DISPLAY_COLS = v.textCount;
    mrTabsHtml();
    mrGuide(mrData);
    base();
  };
})(renderHeader);

renderBody = function () {
  var d = mrData || mrLevelData();
  currentRows = mrSorted(d, columns);
  var html = currentRows.map(function (r) {
    var attrs = d.leaf ? '' : ' class="mr-drill" data-drill="' + esc(r.name) + '" tabindex="0" title="Show the ' + esc(d.next.noun) + 's for ' + esc(columns[0].get(r)) + '"';
    return '<tr' + attrs + '>' + columns.map(function (c) {
      var v = c.get(r);
      if (c.type === 'num') return numCell(c, v, c.tip ? c.tip(r) : null);
      var inner = c.badge ? (v === '' ? '' : statusBadge(v)) : esc(v);
      if (c.drill) inner = '<span class="mr-name">' + inner + '</span><span class="mr-count" title="' + r.kidCount + ' ' + d.next.noun + (r.kidCount === 1 ? '' : 's') + '">' + r.kidCount + '</span><span class="mr-go" aria-hidden="true">›</span>';
      return '<td class="' + colClasses(c).join(' ') + '">' + inner + '</td>';
    }).join('') + '</tr>';
  }).join('');
  if (!currentRows.length) {
    html = '<tr><td class="empty" colspan="' + columns.length + '">' +
      (recordOrder.length ? 'No rows match the current filters.' : loadSeq && !$('.table-card').classList.contains('loading') ? 'No data for the current filters.' : '') + '</td></tr>';
  }
  $('#grid tbody').innerHTML = html;
  var where = d.path.length ? (function () { var lv = MR_LEVELS[d.tab.levels[d.path.length - 1]]; var v = d.path[d.path.length - 1]; return lv.show ? lv.show(v) : v; })() : 'all ' + d.level.noun + 's';
  var foot = '<tr><td class="frz frz-0" colspan="' + DISPLAY_COLS + '">Total · ' + esc(where) + ' · ' + fmtCompact.format(currentRows.length) + ' ' + d.level.noun + (currentRows.length === 1 ? '' : 's') + '</td>';
  var sumOf = function (c) { return asShown(currentRows.reduce(function (s, r) { return s + asShown(c.get(r)); }, 0)); };
  var fcT = sumOf({ get: function (r) { return r.fcPrior12; } }), invT = sumOf({ get: function (r) { return r.invPrior12; } });
  for (var i = DISPLAY_COLS; i < columns.length; i++) {
    var c = columns[i];
    var v = !d.total ? null : c.pct ? accuracyPct(invT, fcT) : c.label === 'Available On Hand' ? c.get(d.total) : sumOf(c);
    foot += d.total ? numCell(c, v) : '<td></td>';
  }
  $('#grid tfoot').innerHTML = foot + '</tr>';
  updateFreezeOffsets();
};

function mrGo(path) {
  mrPath[mrTab] = path;
  sortIdx = -1;
  sortDir = 1;
  render();
  $('.table-wrap').scrollTop = 0;
}

$('#grid tbody').addEventListener('click', function (e) {
  var tr = e.target.closest('tr[data-drill]');
  if (tr) mrGo(mrPath[mrTab].concat([tr.getAttribute('data-drill')]));
});
$('#grid tbody').addEventListener('keydown', function (e) {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  var tr = e.target.closest('tr[data-drill]');
  if (tr) { e.preventDefault(); mrGo(mrPath[mrTab].concat([tr.getAttribute('data-drill')])); }
});
$('#mr-guide').addEventListener('click', function (e) {
  var b = e.target.closest('[data-crumb]');
  if (b) mrGo(mrPath[mrTab].slice(0, parseInt(b.getAttribute('data-crumb'), 10)));
});
$('#mr-tabs').addEventListener('click', function (e) {
  var b = e.target.closest('[data-tab]');
  if (!b || b.getAttribute('data-tab') === mrTab) return;
  mrTab = b.getAttribute('data-tab');
  try { window.localStorage.setItem('mr-tab', mrTab); } catch (err) {  }
  sortIdx = -1;
  sortDir = 1;
  render();
});

onFiltersChanged = function () {
  updateFilterLabels();
  render();
};

var ALERTS = [
  { id: 'poor', title: 'Very poor accuracy', note: 'below 50%', tone: 'poor',
    test: function (p) { return p < 50; }, order: function (a, b) { return a.acc - b.acc; } },
  { id: 'near', title: 'Approaching 100%', note: '85% to 100%', tone: 'good',
    test: function (p) { return p >= 85 && p <= 100; }, order: function (a, b) { return b.acc - a.acc; } },
  { id: 'over', title: 'Exceeding 150%', note: 'over 150%', tone: 'over',
    test: function (p) { return p > 150; }, order: function (a, b) { return b.acc - a.acc; } }
];

var ALERT_KEY = 'mr-cleared-alerts';
var clearedAlerts = {};
try { clearedAlerts = JSON.parse(window.localStorage.getItem(ALERT_KEY) || '{}') || {}; } catch (e) { clearedAlerts = {}; }

function saveCleared() {
  try { window.localStorage.setItem(ALERT_KEY, JSON.stringify(clearedAlerts)); } catch (e) {  }
}

function alertKey(d, card, name) {
  return d.tab.levels[d.depth] + '|' + card + '|' + name;
}

function alertName(d, r) {
  if (d.leaf) return r.dims[2] + ' – ' + r.dims[3];
  return d.level.show ? d.level.show(r.name) : r.name;
}

function renderAlerts(d) {
  var el = $('#mr-alerts');
  if (!el) return;
  var where = d.path.length ? ' in ' + (function () { var lv = MR_LEVELS[d.tab.levels[d.path.length - 1]]; var v = d.path[d.path.length - 1]; return lv.show ? lv.show(v) : v; })() : '';
  var plural = d.level.noun + 's';
  var clearedHere = 0;
  var nowShowing = plural + (where || ' (all ' + plural + ')');
  var nextStep = d.next
    ? 'Click a ' + d.level.noun + ' in the table (or in a card) to drill down, and the cards will switch to its ' + d.next.noun + 's.'
    : 'This is the lowest level. Use Back or the trail above the table to go up a level.';
  var note = '<div class="mr-alert-note" role="note">' +
    '<span class="mr-note-icon" aria-hidden="true">i</span>' +
    '<span><b>These alert cards follow the level you’re viewing in the table below.</b> ' +
    'They’re showing <b>' + esc(nowShowing) + '</b> right now. ' + esc(nextStep) + '</span></div>';
  el.innerHTML = note + ALERTS.map(function (a) {
    var hits = [];
    d.rows.forEach(function (r) {
      if (r.accuracy === null || r.accuracy === undefined) return;
      var p = Math.round(r.accuracy * 10) / 10;
      if (!a.test(p)) return;
      if (clearedAlerts[alertKey(d, a.id, r.name)]) { clearedHere++; return; }
      hits.push({ r: r, acc: p });
    });
    hits.sort(a.order);
    var list = hits.length
      ? '<ul class="mr-alert-list">' + hits.map(function (h) {
          return '<li><button type="button" class="mr-alert-name"' + (d.leaf ? ' disabled' : ' data-alert-go="' + esc(h.r.name) + '"') + ' title="' + esc(alertName(d, h.r)) + '">' + esc(alertName(d, h.r)) + '</button>' +
            '<b class="mr-alert-pct">' + fmtPct.format(h.acc) + '%</b>' +
            '<button type="button" class="mr-alert-x" data-alert-clear="' + esc(a.id) + '" data-name="' + esc(h.r.name) + '" title="Clear this alert" aria-label="Clear this alert">×</button></li>';
        }).join('') + '</ul>'
      : '<p class="mr-alert-empty">No ' + esc(plural) + ' here right now.</p>';
    return '<section class="mr-alert ' + a.tone + '">' +
      '<header><span class="mr-alert-title">' + esc(a.title) + '</span><span class="mr-alert-count">' + hits.length + '</span>' +
        (hits.length ? '<button type="button" class="mr-alert-clearall" data-alert-clearall="' + esc(a.id) + '">Clear all</button>' : '') + '</header>' +
      '<div class="mr-alert-sub">' + esc(plural.charAt(0).toUpperCase() + plural.slice(1) + where + ' · Forecast Accuracy % ' + a.note) + '</div>' +
      list + '</section>';
  }).join('') +
  (clearedHere ? '<button type="button" class="mr-alert-restore" data-alert-restore="1">Restore ' + clearedHere + ' cleared alert' + (clearedHere === 1 ? '' : 's') + '</button>' : '');
}

$('#mr-alerts').addEventListener('click', function (e) {
  var d = mrData;
  if (!d) return;
  var go = e.target.closest('[data-alert-go]');
  if (go) { mrGo(mrPath[mrTab].concat([go.getAttribute('data-alert-go')])); return; }
  var x = e.target.closest('[data-alert-clear]');
  if (x) { clearedAlerts[alertKey(d, x.getAttribute('data-alert-clear'), x.getAttribute('data-name'))] = true; saveCleared(); renderAlerts(d); return; }
  var all = e.target.closest('[data-alert-clearall]');
  if (all) {
    var a = ALERTS.filter(function (z) { return z.id === all.getAttribute('data-alert-clearall'); })[0];
    d.rows.forEach(function (r) {
      if (r.accuracy !== null && r.accuracy !== undefined && a.test(Math.round(r.accuracy * 10) / 10)) clearedAlerts[alertKey(d, a.id, r.name)] = true;
    });
    saveCleared();
    renderAlerts(d);
    return;
  }
  if (e.target.closest('[data-alert-restore]')) {
    var prefix = d.tab.levels[d.depth] + '|';
    d.rows.forEach(function (r) { ALERTS.forEach(function (a) { delete clearedAlerts[prefix + a.id + '|' + r.name]; }); });
    saveCleared();
    renderAlerts(d);
  }
});

renderBody = (function (base) {
  return function () { base(); if (mrData) renderAlerts(mrData); };
})(renderBody);

console.log('Member Recap for Forecast · Version ' + BUILD);
buildFilters();
updateFilterLabels();
renderHeader();
progressStart('Loading data');

function lsGet(name) {
  try {
    var v = JSON.parse(localStorage.getItem('abc-fvs-' + name));
    return Array.isArray(v) && v.length ? v : null;
  } catch (e) {
    return null;
  }
}

function lsSet(name, value) {
  try { localStorage.setItem('abc-fvs-' + name, JSON.stringify(value)); } catch (e) {  }
}

var statusRequest = loadDistinct(DIMS[4]).then(function (statuses) {
  lsSet('statuses', statuses);
  return statuses;
});

var rememberedStatuses = lsGet('statuses');
if (rememberedStatuses) {
  serverOptions.replen = rememberedStatuses.filter(function (s) { return !isBlank(s) && !isExcludedStatus(s); });
  applyDefaultFilters();
  updateFilterLabels();
  progressSet(8, 10);
  loadData();
  statusRequest
    .then(function (statuses) {
      serverOptions.replen = statuses;
      if (openFilterId === 'replen') renderFilterOptions(filterById('replen'));
    })
    .catch(function (err) { console.warn('Could not refresh the Replenishment Status list', err); });
} else {
  statusRequest
    .then(function (statuses) {
      serverOptions.replen = statuses;
      applyDefaultFilters();
      updateFilterLabels();
      progressSet(8, 10);
      loadData();
    })
    .catch(function (err) {
      console.warn('Could not load the Replenishment Status list', err);
      loadData(function () {
        var seen = {};
        recordOrder.forEach(function (r) { seen[r.dims[4]] = true; });
        serverOptions.replen = Object.keys(seen);
        applyDefaultFilters();
        loadedScopeKey = scopeKey(currentScope());
      });
    });
}

serverOptions.parent = (lsGet('parents') || []).filter(function (p) {
  return !isBlank(p) && !isExcludedMember(p) && isIncludedMember(p);
});
loadDistinct(DIMS[5])
  .then(function (parents) {
    serverOptions.parent = parents;
    lsSet('parents', parents);
    if (openFilterId === 'parent') renderFilterOptions(filterById('parent'));
  })
  .catch(function (err) {
    console.warn('Could not load the Parent Member Name list', err);
  });

serverOptions.program = (lsGet('programs') || []).filter(function (p) { return !isBlank(p); });
loadDistinct(DIMS[0])
  .then(function (programs) {
    serverOptions.program = programs;
    lsSet('programs', programs);
    if (openFilterId === 'program') renderFilterOptions(filterById('program'));
  })
  .catch(function (err) {
    console.warn('Could not load the Program list', err);
  });
