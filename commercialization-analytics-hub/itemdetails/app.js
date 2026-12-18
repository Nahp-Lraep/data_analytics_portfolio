
var DATASET_ALIAS = 'DailySalesRecap';
document.getElementById('home').addEventListener('click', function () { window.location.href = '../index.html'; });
var DEFAULT_BUSINESS_UNIT = 'Automotive';
var TREND_MONTHS = 24;
var MAX_COMBO_RESULTS = 200;
var ITEM_COLUMN_MAX = 150;
var NO_STATUS = 'No status';
var APPAREL_UNIT = 'Apparel & Footwear';
var NO_PROGRAM = '(No program)';

var state = {
  meta: null,
  businessUnits: null,
  allItems: [],
  programs: [],
  items: [],
  byId: {},
  byUpc: {},
  rankCache: {},
  selectedId: null,
  requestToken: 0,
  members: []
};


function $(id) { return document.getElementById(id); }

function toKey(value) {
  return value === null || value === undefined ? '' : String(value);
}

function escapeHtml(value) {
  return toKey(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function num(value) {
  if (value === null || value === undefined || value === '') return null;
  var n = Number(value);
  return isNaN(n) ? null : n;
}

var DASH = '—';

function fmtMoney(value, digits) {
  var n = num(value);
  if (n === null) return DASH;
  var places = digits === undefined ? 2 : digits;
  n = Math.round(n * Math.pow(10, places)) / Math.pow(10, places) || 0;
  return n.toLocaleString(undefined, {
    style: 'currency', currency: 'USD',
    minimumFractionDigits: digits === undefined ? 2 : digits,
    maximumFractionDigits: digits === undefined ? 2 : digits
  });
}

function fmtNum(value, digits) {
  var n = num(value);
  if (n === null) return DASH;
  return n.toLocaleString(undefined, { maximumFractionDigits: digits === undefined ? 0 : digits });
}

function fmtPct(value, digits) {
  if (value === null || value === undefined || !isFinite(value)) return DASH;
  return (value * 100).toFixed(digits === undefined ? 1 : digits) + '%';
}

var COMPACT_MONEY = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 });
function fmtCompact(n) {
  if (n === null || !isFinite(n)) return DASH;
  return COMPACT_MONEY.format(n);
}

function fmtDate(value) {
  var s = toKey(value).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return toKey(value) || DASH;
  var p = s.split('-');
  return p[1] + '/' + p[2] + '/' + p[0];
}

function text(value) {
  var s = toKey(value).trim();
  return s === '' || s === '-' ? DASH : s;
}

function ratio(a, b) {
  return b ? a / b : null;
}

function margin(price, cost) {
  var p = num(price), c = num(cost);
  return p && c !== null ? (p - c) / p : null;
}

function change(cur, prev) {
  return prev ? (cur - prev) / Math.abs(prev) : null;
}

function addDays(isoDate, days) {
  var d = new Date(isoDate + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}


function col(name) {
  return '`' + name.replace(/`/g, '``') + '`';
}

function str(value) {
  return "'" + String(value).replace(/'/g, "''") + "'";
}

function toObjects(result) {
  if (Array.isArray(result)) return result;
  if (!result || !Array.isArray(result.columns) || !Array.isArray(result.rows)) {
    throw new Error('Unexpected response from the SQL API');
  }
  return result.rows.map(function (r) {
    var obj = {};
    result.columns.forEach(function (c, i) { obj[c] = r[i]; });
    return obj;
  });
}

function sql(query) {
  if (typeof domo === 'undefined' || typeof domo.post !== 'function') {
    return Promise.reject(new Error('ryuu.js (domo) did not load'));
  }
  return domo.post('/sql/v1/' + DATASET_ALIAS, query, { contentType: 'text/plain' }).then(toObjects);
}

var INVOICE = col('Line Type') + " = 'Invoice'";

function sumIf(condition, column, alias) {
  return 'SUM(CASE WHEN ' + condition + ' THEN ' + col(column) + ' ELSE 0 END) AS ' + col(alias);
}


function loadMeta() {
  return Promise.all([
    sql('SELECT MAX(' + col('Date') + ') AS ' + col('maxDate') + ', MAX(' + col('Update Date') + ') AS ' + col('updateDate') +
      ' FROM ' + DATASET_ALIAS + ' WHERE ' + INVOICE),
    sql('SELECT ' + col('Business Unit') + ' FROM ' + DATASET_ALIAS + ' GROUP BY ' + col('Business Unit'))
  ]).then(function (res) {
    var m = res[0][0] || {};
    var maxDate = toKey(m.maxDate).slice(0, 10);
    return {
      maxDate: maxDate,
      r52Start: addDays(maxDate, -363),
      updateDate: toKey(m.updateDate).slice(0, 10),
      businessUnits: res[1].map(function (r) { return toKey(r['Business Unit']); })
        .filter(Boolean).sort()
    };
  });
}

function loadItems(businessUnits) {
  return sql('SELECT ' + col('ABC Item ID') + ', MAX(' + col('Item Description') + ') AS ' + col('desc') +
    ', MAX(' + col('Item Barcode') + ') AS ' + col('upc') +
    ', MAX(' + col('Business Unit') + ') AS ' + col('bu') +
    ', MAX(' + col('Replenishment Status') + ') AS ' + col('status') +
    ', MAX(' + col('Supplier Part Number') + ') AS ' + col('part') +
    ' FROM ' + DATASET_ALIAS +
    (businessUnits.length ? ' WHERE ' + col('Business Unit') + ' IN (' + businessUnits.map(str).join(', ') + ')' : '') +
    ' GROUP BY ' + col('ABC Item ID'));
}

function loadItemUnits(itemId) {
  return sql('SELECT ' + col('Business Unit') + ' FROM ' + DATASET_ALIAS +
    ' WHERE ' + col('ABC Item ID') + ' = ' + str(itemId) + ' GROUP BY ' + col('Business Unit')
  ).then(function (rows) {
    return rows.map(function (r) { return toKey(r['Business Unit']).trim(); })
      .filter(function (b) { return b && b !== '-'; }).sort();
  });
}

function loadItemPrograms(businessUnits) {
  return sql('SELECT ' + col('ABC Item ID') + ', ' + col('Program Name') + ' FROM ' + DATASET_ALIAS +
    (businessUnits.length ? ' WHERE ' + col('Business Unit') + ' IN (' + businessUnits.map(str).join(', ') + ')' : '') +
    ' GROUP BY ' + col('ABC Item ID') + ', ' + col('Program Name')
  ).then(function (rows) {
    var byItem = {};
    rows.forEach(function (r) {
      var id = toKey(r['ABC Item ID']).trim(), p = toKey(r['Program Name']).trim();
      if (!id) return;
      var list = byItem[id] || (byItem[id] = []);
      if (p && p !== '-' && list.indexOf(p) === -1) list.push(p);
    });
    Object.keys(byItem).forEach(function (id) {
      byItem[id] = byItem[id].length ? byItem[id].sort() : [NO_PROGRAM];
    });
    return byItem;
  });
}

var ATTRIBUTE_COLUMNS = [
  'ABC Item ID', 'Item Description', 'Item Name', 'Supplier Part Number', 'Item Barcode', 'Inner Barcode',
  'Case Barcode', 'Supplier Name', 'Supplier Number', 'Brand Name', 'Brand Private/National', 'ABC Private Brand',
  'Package Size', 'Package UOM', 'Shelf Life Days', 'Item Created Date',
  'ABC WH Cost', 'WH Landed Cost', 'DS ABC Cost', 'I-DS ABC Cost',
  'ABC WH Member Price', 'DS Member Price', 'I-DS Member Price', 'MSRP', 'MAP Price', 'iMAP Price',
  'WH Current On Hand', 'WH Current Inventory Value', 'On Hand in QA Lost', 'Backorder Flag',
  'Site 10 Sales Minimum', 'Site 10 Sales Multiple', 'Site 10 Sales Lead Time', 'Site 10 Sales Stop Flag',
  'Site 10 Purchase Minimum', 'Site 10 Purchase Multiple', 'Site 10 Purchase Lead Time', 'Site 10 Purchase Stop Flag',
  'Site DS Sales Minimum', 'Site DS Sales Multiple', 'Site DS Sales Lead Time', 'Site DS Sales Stop Flag',
  'Site DS Purchase Minimum', 'Site DS Purchase Multiple', 'Site DS Purchase Lead Time', 'Site DS Purchase Stop Flag',
  'Site I-DS Sales Minimum', 'Site I-DS Sales Multiple', 'Site I-DS Sales Lead Time', 'Site I-DS Sales Stop Flag',
  'Site DCAN Sales Minimum', 'Site DCAN Sales Multiple', 'Site DCAN Sales Lead Time', 'Site DCAN Sales Stop Flag',
  'Case Quantity', 'Inner Quantity', 'Layer Quantity', 'Pallet Quantity',
  'Pallet TI (Cases per layer)', 'Pallet HI (Layers per pallet)', 'Truckload Quantity',
  'Item Length', 'Item Width', 'Item Height', 'Item Weight',
  'Case Length', 'Case Width', 'Case Height', 'Case Weight', 'Conveyable Flag', 'Pallet Stackable',
  'ABC Item Status', 'Replenishment Status', 'Replen Type', 'Distribution Source', 'Core Item', 'Regular Product',
  'Country of Origin ID', 'Import/Domestic', 'Port Location', 'HTS Code', 'Duty % US', '301C Tariff %',
  'Available in US', 'Available in CAN', 'Canada Only',
  'Business Unit', 'Department', 'Class', 'Subclass', 'Program Name', 'Program Type', 'Brand Strategy',
  'Category Manager', 'Inventory Planner', 'Forecaster',
  'Hazmat', 'Hazmat Class', 'Hazmat ID', 'Hazmat Shipping Name', 'Hazmat Placard Code'
];

function loadAttributes(itemId) {
  return sql('SELECT ' + ATTRIBUTE_COLUMNS.map(col).join(', ') + ' FROM ' + DATASET_ALIAS +
    ' WHERE ' + col('ABC Item ID') + ' = ' + str(itemId) +
    ' ORDER BY ' + col('Date') + ' DESC LIMIT 1').then(function (rows) { return rows[0] || null; });
}

function loadSales(itemId) {
  var r52 = INVOICE + ' AND ' + col('Date') + ' >= ' + str(state.meta.r52Start);
  var ytd = INVOICE + ' AND ' + col('TY YTD') + " = 'Yes'";
  var lyYtd = INVOICE + ' AND ' + col('LY YTD') + " = 'Yes'";
  var open = col('Line Type') + " = 'Open order'";
  return sql('SELECT ' + col('Order Class') + ', ' + [
    sumIf(ytd, 'Sales Dollars', 'ytdSales'),
    sumIf(ytd, 'Units', 'ytdUnits'),
    sumIf(ytd, 'Margin Dollars', 'ytdMargin'),
    sumIf(lyYtd, 'Sales Dollars', 'lyYtdSales'),
    sumIf(r52, 'Sales Dollars', 'r52Sales'),
    sumIf(r52, 'Units', 'r52Units'),
    sumIf(r52, 'Margin Dollars', 'r52Margin'),
    sumIf(open, 'Units', 'openUnits'),
    sumIf(open, 'Sales Dollars', 'openSales'),
    'MAX(CASE WHEN ' + INVOICE + ' THEN ' + col('Date') + ' END) AS ' + col('lastInvoice')
  ].join(', ') + ' FROM ' + DATASET_ALIAS +
    ' WHERE ' + col('ABC Item ID') + ' = ' + str(itemId) +
    ' GROUP BY ' + col('Order Class'));
}

function trendStart() {
  var d = new Date(state.meta.maxDate + 'T00:00:00Z');
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - (TREND_MONTHS - 1));
  return d.toISOString().slice(0, 10);
}

function loadTrend(itemId) {
  return sql('SELECT ' + col('Year') + ', ' + col('Month Number') + ', ' + col('Order Class') +
    ', SUM(' + col('Sales Dollars') + ') AS ' + col('sales') +
    ' FROM ' + DATASET_ALIAS + ' WHERE ' + INVOICE +
    ' AND ' + col('ABC Item ID') + ' = ' + str(itemId) +
    ' AND ' + col('Date') + ' >= ' + str(trendStart()) +
    ' GROUP BY ' + col('Year') + ', ' + col('Month Number') + ', ' + col('Order Class'));
}

function loadMembers(itemId) {
  var isItem = col('ABC Item ID') + ' = ' + str(itemId);
  return sql('SELECT ' + col('Parent Member Name') + ', ' + col('Member Number') +
    ', MAX(' + col('New Store Count') + ') AS ' + col('stores') + ', ' +
    sumIf(isItem, 'Sales Dollars', 'sales') + ', ' +
    sumIf(isItem, 'Units', 'units') +
    ', SUM(CASE WHEN ' + isItem + ' THEN 1 ELSE 0 END) AS ' + col('lines') +
    ', MAX(CASE WHEN ' + isItem + ' THEN ' + col('Date') + ' END) AS ' + col('lastDate') +
    ' FROM ' + DATASET_ALIAS + ' WHERE ' + INVOICE +
    ' AND ' + col('Date') + ' >= ' + str(state.meta.r52Start) +
    ' GROUP BY ' + col('Parent Member Name') + ', ' + col('Member Number')
  ).then(function (rows) {
    var parents = {};
    rows.forEach(function (r) {
      var name = text(r['Parent Member Name']);
      var p = parents[name] || (parents[name] = { name: name, stores: 0, sales: 0, units: 0, lines: 0, lastDate: '' });
      p.stores += num(r.stores) || 0;
      p.sales += num(r.sales) || 0;
      p.units += num(r.units) || 0;
      p.lines += num(r.lines) || 0;
      var d = toKey(r.lastDate).slice(0, 10);
      if (d > p.lastDate) p.lastDate = d;
    });
    return Object.keys(parents).map(function (k) { return parents[k]; });
  });
}

function loadRanks(businessUnit) {
  if (!state.rankCache[businessUnit]) {
    var yearStart = state.meta.maxDate.slice(0, 4) + '-01-01';
    var from = state.meta.r52Start < yearStart ? state.meta.r52Start : yearStart;
    state.rankCache[businessUnit] = sql('SELECT ' + col('ABC Item ID') +
      ', MAX(' + col('Program Name') + ') AS ' + col('program') + ', ' +
      sumIf(col('TY YTD') + " = 'Yes'", 'Sales Dollars', 'ytd') + ', ' +
      sumIf(col('Date') + ' >= ' + str(state.meta.r52Start), 'Sales Dollars', 'r52') +
      ' FROM ' + DATASET_ALIAS + ' WHERE ' + INVOICE +
      ' AND ' + col('Business Unit') + ' = ' + str(businessUnit) +
      ' AND ' + col('Date') + ' >= ' + str(from) +
      ' GROUP BY ' + col('ABC Item ID')
    ).catch(function (err) {
      delete state.rankCache[businessUnit];
      throw err;
    });
  }
  return state.rankCache[businessUnit];
}

function rankOf(rows, itemId, field, program) {
  var pool = rows.filter(function (r) {
    return (num(r[field]) || 0) > 0 && (!program || r.program === program);
  });
  pool.sort(function (a, b) { return num(b[field]) - num(a[field]); });
  for (var i = 0; i < pool.length; i++) {
    if (toKey(pool[i]['ABC Item ID']) === itemId) return { rank: i + 1, of: pool.length };
  }
  return { rank: null, of: pool.length };
}

function pickOne(rootId, opts) {
  var root = $(rootId), uid = rootId.replace(/\W/g, '');
  root.innerHTML =
    '<button type="button" class="msel__btn" aria-haspopup="true" aria-expanded="false" aria-labelledby="' + opts.labelId + ' ' + uid + '-val" disabled>' +
      '<span class="msel__val" id="' + uid + '-val">Loading…</span>' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' +
    '<div class="msel__panel idt-pick__panel" hidden>' +
      '<input type="search" class="msel__search" placeholder="Type a ' + escapeHtml(opts.name) + ', item number or description" aria-label="Search ' + escapeHtml(opts.name) + '" autocomplete="off" />' +
      '<div class="msel__acts"><button type="button" data-act="clear">Clear item</button>' +
        '<button type="button" data-act="apply" class="msel__apply">Apply</button></div>' +
      '<div class="idt-pick__cols" aria-hidden="true"><span>' + escapeHtml(opts.heads[0]) + '</span><span>' + escapeHtml(opts.heads[1]) + '</span></div>' +
      '<div class="msel__list" role="radiogroup" aria-label="' + escapeHtml(opts.name) + ' values"></div>' +
      '<p class="msel__more" hidden></p>' +
    '</div>';
  var btn = root.querySelector('.msel__btn'), val = root.querySelector('.msel__val'), panel = root.querySelector('.msel__panel');
  var find = root.querySelector('.msel__search'), list = root.querySelector('.msel__list'), more = root.querySelector('.msel__more');
  var current = null, draft = null;
  function hay(it) { return opts.value(it) + ' ' + it.label; }
  function setButton(it) {
    val.textContent = it ? opts.value(it) : 'Choose a ' + opts.name;
    btn.classList.toggle('is-set', !!it);
    btn.title = it ? opts.name + ' ' + opts.value(it) + ': ABC Item ' + it.label : '';
  }
  function draw() {
    var term = find.value.trim().toLowerCase(), all = opts.items(), hits = [], total = 0;
    all.forEach(function (it) {
      if (term && hay(it).toLowerCase().indexOf(term) === -1) return;
      total++;
      if (hits.length < MAX_COMBO_RESULTS) hits.push(it);
    });
    list.innerHTML = hits.length ? hits.map(function (it) {
      return '<label class="msel__opt idt-opt"><input type="radio" name="' + uid + '" value="' + escapeHtml(it.id) + '"' + (it.id === draft ? ' checked' : '') + ' />' +
        '<span class="idt-opt__id">' + escapeHtml(opts.value(it)) + '</span><span class="idt-opt__desc">' + escapeHtml(it.label) + '</span></label>';
    }).join('') : '<p class="msel__none">No ' + escapeHtml(opts.name) + ' or item contains “' + escapeHtml(find.value.trim()) + '”</p>';
    more.hidden = total <= hits.length;
    more.textContent = 'Showing ' + hits.length.toLocaleString() + ' of ' + total.toLocaleString() + '. Keep typing to narrow the list.';
  }
  function place() {
    panel.style.left = '';
    var r = panel.getBoundingClientRect(), over = r.right - (window.innerWidth - 16);
    if (over > 0) panel.style.left = -Math.min(over, Math.max(r.left - 16, 0)) + 'px';
  }
  function open() {
    draft = current;
    find.value = '';
    draw();
    panel.hidden = false;
    place();
    btn.setAttribute('aria-expanded', 'true');
    find.focus();
  }
  function close(refocus) {
    if (draft === null) return;
    var pick = draft;
    draft = null;
    panel.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    if (refocus) btn.focus();
    if (pick !== current) selectItem(pick || null);
  }
  btn.addEventListener('click', function () { if (panel.hidden) open(); else close(true); });
  find.addEventListener('input', draw);
  find.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); var first = list.querySelector('input'); if (first) { draft = first.value; close(true); } }
    else if (e.key === 'ArrowDown') { e.preventDefault(); var on = list.querySelector('input:checked') || list.querySelector('input'); if (on) on.focus(); }
  });
  list.addEventListener('change', function (e) { if (e.target.name === uid) draft = e.target.value; });
  list.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.name === uid) { e.preventDefault(); draft = e.target.value; close(true); } });
  panel.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.getAttribute('data-act') === 'clear') draft = '';
    close(true);
  });
  root.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); close(true); } });
  document.addEventListener('mousedown', function (e) { if (!panel.hidden && !root.contains(e.target)) close(false); });
  window.addEventListener('resize', function () { if (!panel.hidden) place(); });
  return {
    set: function (it) { current = it ? it.id : null; setButton(it); },
    enable: function () { btn.disabled = false; setButton(state.byId[current] || null); },
    disable: function (msg) {
      btn.disabled = true;
      if (!panel.hidden) { draft = null; panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
      val.textContent = msg; btn.classList.remove('is-set');
    }
  };
}

var itemPicker = (function () {
  var btn = $('item-btn'), panel = $('item-panel'), find = $('item-search'), list = $('item-list'), more = $('item-more');
  var current = null, draft = null;
  function shown(it) { return it ? (it.desc ? it.id + ' – ' + it.desc : it.id) : ''; }
  function setButton(it) {
    $('item-val').textContent = it ? shown(it) : 'Choose an item (number or description)';
    btn.classList.toggle('is-set', !!it);
    btn.title = it ? 'ABC Item ' + it.id + (it.desc ? ', ' + it.desc : '') : '';
  }
  function draw() {
    var term = find.value.trim().toLowerCase(), groups = {}, total = 0;
    state.items.forEach(function (it) {
      if (term && it.search.indexOf(term) === -1) return;
      var key = it.status || NO_STATUS;
      (groups[key] || (groups[key] = [])).push(it);
      total++;
    });
    var keys = Object.keys(groups).sort(function (a, b) {
      if ((a === NO_STATUS) !== (b === NO_STATUS)) return a === NO_STATUS ? 1 : -1;
      return groups[b].length - groups[a].length || a.localeCompare(b);
    });
    list.style.setProperty('--cols', Math.max(keys.length, 1));
    list.innerHTML = keys.length ? keys.map(function (k) {
      var g = groups[k], shown = g.slice(0, ITEM_COLUMN_MAX);
      return '<section class="idt-col" aria-label="Replenishment Status: ' + escapeHtml(k) + '">' +
        '<header class="idt-col__head"><span>' + escapeHtml(k) + '</span><span class="idt-col__n">' + g.length.toLocaleString() + '</span></header>' +
        '<div class="idt-col__cols" aria-hidden="true">ABC Item # / Description</div>' +
        '<div class="idt-col__list">' + shown.map(function (it) {
          return '<label class="msel__opt idt-opt"><input type="radio" name="abc-item" value="' + escapeHtml(it.id) + '"' + (it.id === draft ? ' checked' : '') + ' />' +
            '<span class="idt-opt__id">' + escapeHtml(it.id) + '</span><span class="idt-opt__desc">' + escapeHtml(it.desc || '(no description)') + '</span></label>';
        }).join('') + '</div>' +
        (g.length > shown.length ? '<p class="idt-col__more">Showing ' + shown.length + ' of ' + g.length.toLocaleString() + '</p>' : '') +
        '</section>';
    }).join('') : '<p class="msel__none">No item number or description contains “' + escapeHtml(find.value.trim()) + '”</p>';
    more.hidden = !keys.length;
    more.textContent = total.toLocaleString() + ' items in ' + keys.length + ' replenishment status' + (keys.length === 1 ? '' : 'es') +
      (keys.some(function (k) { return groups[k].length > ITEM_COLUMN_MAX; }) ? '. Keep typing to narrow the lists.' : '.');
  }
  function place() {
    panel.style.left = '';
    var r = panel.getBoundingClientRect();
    if (r.left !== 16) panel.style.left = (16 - r.left) + 'px';
  }
  window.addEventListener('resize', function () { if (!panel.hidden) place(); });
  function open() {
    draft = current;
    find.value = '';
    draw();
    panel.hidden = false;
    place();
    btn.setAttribute('aria-expanded', 'true');
    find.focus();
  }
  function close(refocus) {
    if (draft === null && panel.hidden) return;
    var pick = draft;
    draft = null;
    panel.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    if (refocus) btn.focus();
    if (pick !== current) selectItem(pick);
  }
  btn.addEventListener('click', function () { if (panel.hidden) open(); else close(true); });
  find.addEventListener('input', draw);
  find.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); var first = list.querySelector('input'); if (first) { draft = first.value; close(true); } }
    else if (e.key === 'ArrowDown') { e.preventDefault(); var on = list.querySelector('input:checked') || list.querySelector('input'); if (on) on.focus(); }
  });
  list.addEventListener('change', function (e) { if (e.target.name === 'abc-item') draft = e.target.value; });
  list.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.name === 'abc-item') { e.preventDefault(); draft = e.target.value; close(true); } });
  panel.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.getAttribute('data-act') === 'clear') { draft = ''; close(true); }
    else close(true);
  });
  $('item-picker').addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); close(true); } });
  document.addEventListener('mousedown', function (e) { if (!panel.hidden && !$('item-picker').contains(e.target)) close(false); });
  return {
    set: function (it) { current = it ? it.id : null; setButton(it); },
    enable: function () { btn.disabled = false; setButton(state.byId[current] || null); },
    disable: function (msg) { btn.disabled = true; if (!panel.hidden) { draft = null; panel.hidden = true; } $('item-val').textContent = msg; btn.classList.remove('is-set'); },
    focus: function () { btn.focus(); }
  };
})();

function multiPicker(p, name, plural, onApply) {
  var btn = $(p + '-btn'), panel = $(p + '-panel'), list = $(p + '-list'), find = $(p + '-search');
  var units = [], current = [], draft = null;
  function matches() {
    var q = find.value.trim().toLowerCase();
    return q ? units.filter(function (b) { return b.toLowerCase().indexOf(q) !== -1; }) : units;
  }
  function draw() {
    var q = find.value.trim(), shown = matches();
    list.innerHTML = shown.length ? shown.map(function (b) {
      return '<label class="msel__opt"><input type="checkbox" value="' + escapeHtml(b) + '"' + (draft[b] ? ' checked' : '') + ' /><span>' + escapeHtml(b) + '</span></label>';
    }).join('') : '<p class="msel__none">No ' + plural + ' contain “' + escapeHtml(q) + '”</p>';
    var contains = panel.querySelector('[data-act="contains"]');
    contains.hidden = !q || !shown.length;
    contains.textContent = 'Select all that contain “' + q + '” (' + shown.length + ')';
  }
  function label(sel) {
    if (!sel.length) return 'All';
    if (sel.length === 1) return sel[0];
    if (units.length && sel.length >= units.length) return 'All selected';
    return sel.length + ' selected';
  }
  function open() {
    draft = {};
    current.forEach(function (b) { draft[b] = true; });
    find.value = '';
    draw();
    panel.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    find.focus();
  }
  function close(refocus) {
    if (draft === null) return;
    var next = units.filter(function (b) { return draft[b]; });
    draft = null;
    panel.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    if (refocus) btn.focus();
    if (!sameUnits(next, current)) onApply(next);
  }
  btn.addEventListener('click', function () { if (panel.hidden) open(); else close(true); });
  find.addEventListener('input', draw);
  find.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); var first = list.querySelector('input'); if (first) first.focus(); }
    else if (e.key === 'Enter') { e.preventDefault(); close(true); }
  });
  list.addEventListener('change', function (e) { if (draft && e.target.type === 'checkbox') draft[e.target.value] = e.target.checked; });
  panel.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]');
    if (!b || !draft) return;
    var act = b.getAttribute('data-act');
    if (act === 'all') units.forEach(function (u) { draft[u] = true; });
    else if (act === 'contains') matches().forEach(function (u) { draft[u] = true; });
    else if (act === 'clear') draft = {};
    else { close(true); return; }
    draw();
  });
  $(p + '-picker').addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { e.preventDefault(); close(true); } });
  document.addEventListener('mousedown', function (e) { if (!panel.hidden && !$(p + '-picker').contains(e.target)) close(false); });
  return {
    setUnits: function (list) { units = list.slice(); btn.disabled = false; },
    set: function (sel) {
      current = units.filter(function (b) { return sel.indexOf(b) !== -1; });
      $(p + '-val').textContent = label(current);
      btn.classList.toggle('is-set', current.length > 0);
      btn.title = name + ': ' + (current.length ? current.join(', ') : 'All');
    },
    disable: function (msg) { btn.disabled = true; if (!panel.hidden) { draft = null; panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); } $(p + '-val').textContent = msg; btn.classList.remove('is-set'); }
  };
}
var buPicker = multiPicker('bu', 'Business Unit', 'business units', function (next) { setBusinessUnits(next).catch(fail); });
var programPicker = multiPicker('prog', 'Program Name', 'programs', function (next) { setPrograms(next); });

var upcPicker = pickOne('upc-picker', {
  name: 'UPC', labelId: 'upc-label', heads: ['UPC', 'ABC Item # – Description'],
  items: function () { return state.upcItems; },
  value: function (it) { return it.upc; }
});
var partPicker = pickOne('part-picker', {
  name: 'Supplier Part Number', labelId: 'part-label', heads: ['Part #', 'ABC Item # – Description'],
  items: function () { return state.partItems || []; },
  value: function (it) { return it.part; }
});


function setMessage(msg, isError) {
  var el = $('message');
  el.hidden = !msg;
  el.textContent = msg || '';
  el.classList.toggle('error', !!isError);
}

function badge(label, tone) {
  return '<span class="badge ' + (tone || '') + '">' + escapeHtml(label) + '</span>';
}

function renderHeader(a) {
  $('h-number').textContent = 'ABC Item # ' + text(a['ABC Item ID']);
  $('h-desc').textContent = text(a['Item Description']);
  $('st-bu').textContent = text(a['Business Unit']);
  $('st-program').textContent = text(a['Program Name']);
  $('st-brand').textContent = text(a['Brand Name']);
  var apparel = toKey(a['Business Unit']) === APPAREL_UNIT;
  $('st-part-box').hidden = !apparel;
  $('st-part').textContent = apparel ? text(a['Supplier Part Number']) : '';

  var status = text(a['ABC Item Status']);
  var b = [badge(status, status.toLowerCase() === 'active' ? 'good' : 'warn')];
  if (toKey(a['Core Item']) === 'Yes') b.push(badge('Core item'));
  if (toKey(a['ABC Private Brand']) === 'Yes') b.push(badge('ABC private brand'));
  if (toKey(a['Hazmat']) === 'Yes') b.push(badge('Hazmat', 'warn'));
  if (toKey(a['Backorder Flag']) === 'Yes') b.push(badge('Backorder', 'warn'));
  $('h-badges').innerHTML = b.join('');
}

function renderChoiceNote(box, opts) {
  if (opts.values.length < 2) { box.hidden = true; box.innerHTML = ''; return; }
  box.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>' +
    '<span class="idt-multiprog__msg">This item is in <b>' + opts.values.length + ' ' + opts.plural + '</b>. ' + escapeHtml(opts.lead) + '</span>' +
    '<span class="idt-multiprog__progs">' + opts.values.map(function (v) {
      var on = v === opts.on;
      return '<button type="button" data-value="' + escapeHtml(v) + '" aria-pressed="' + on + '" title="' +
        escapeHtml((on ? 'The ' + opts.name + ' filter is on ' : 'Set the ' + opts.name + ' filter to ') + v) + '">' + escapeHtml(v) + '</button>';
    }).join('') +
    (opts.all ? '<button type="button" class="linkish" data-value="" title="Clear the ' + opts.name + ' filter">' + escapeHtml(opts.all) + '</button>' : '') +
    '</span>';
  box.hidden = false;
}

function renderUnitNote(units) {
  renderChoiceNote($('multibu'), {
    values: units || [], plural: 'business units', name: 'Business Unit',
    lead: 'Pick one to switch the Business Unit filter to it:',
    on: state.businessUnits.length === 1 ? state.businessUnits[0] : null
  });
}
$('multibu').addEventListener('click', function (e) {
  var b = e.target.closest('button[data-value]');
  if (!b || b.getAttribute('aria-pressed') === 'true') return;
  state.programs = [];
  setBusinessUnits([b.getAttribute('data-value')]).catch(fail);
});

function renderProgramNote(it) {
  renderChoiceNote($('multiprog'), {
    values: it && it.programs ? it.programs.filter(function (p) { return p !== NO_PROGRAM; }) : [],
    plural: 'programs', name: 'Program Name',
    lead: 'Pick one to filter the item lists to that program:',
    on: state.programs.length === 1 ? state.programs[0] : null,
    all: state.programs.length ? 'All programs' : ''
  });
}
$('multiprog').addEventListener('click', function (e) {
  var b = e.target.closest('button[data-value]');
  if (!b || b.getAttribute('aria-pressed') === 'true') return;
  var p = b.getAttribute('data-value');
  setPrograms(p ? [p] : []);
  var again = $('multiprog').querySelector('button[data-value="' + (window.CSS && CSS.escape ? CSS.escape(p) : p) + '"]');
  if (again) again.focus();
});

function totals(salesRows) {
  var t = { lastInvoice: '' };
  salesRows.forEach(function (r) {
    Object.keys(r).forEach(function (k) {
      if (k === 'lastInvoice') {
        var d = toKey(r[k]).slice(0, 10);
        if (d > t.lastInvoice) t.lastInvoice = d;
      } else if (k !== 'Order Class') {
        t[k] = (t[k] || 0) + (num(r[k]) || 0);
      }
    });
  });
  return t;
}

function renderLastInvoice(t) {
  var el = $('h-last');
  el.textContent = t.lastInvoice ? 'Last invoiced ' + fmtDate(t.lastInvoice) : 'Never invoiced';
  el.classList.toggle('stale', !t.lastInvoice || t.lastInvoice < state.meta.r52Start);
}

function kpi(label, value, foot, tone) {
  return '<div class="kpi"><div class="kpi-label">' + escapeHtml(label) + '</div>' +
    '<div class="kpi-value">' + value + '</div>' +
    '<div class="kpi-foot ' + (tone || '') + '">' + foot + '</div></div>';
}

function deltaFoot(cur, prev, suffix) {
  var c = change(cur, prev);
  if (c === null) return 'No ' + suffix + ' sales';
  var tone = c >= 0 ? 'up' : 'down';
  return '<span class="' + tone + '">' + (c >= 0 ? '▲ ' : '▼ ') + fmtPct(Math.abs(c)) + '</span> vs ' + suffix;
}

function renderKpis(t, members, ranks, a) {
  var buyers = members.filter(function (m) { return m.lines > 0; });
  var storesAll = members.reduce(function (s, m) { return s + m.stores; }, 0);
  var storesBuying = buyers.reduce(function (s, m) { return s + m.stores; }, 0);
  var buRank = ranks.bu, progRank = ranks.program;

  $('kpis').innerHTML = [
    kpi('YTD Sales', fmtMoney(t.ytdSales, 0), deltaFoot(t.ytdSales, t.lyYtdSales, 'LY YTD')),
    kpi('R52 Sales', fmtMoney(t.r52Sales, 0), fmtNum(t.r52Units) + ' units'),
    kpi('R52 Margin %', fmtPct(ratio(t.r52Margin, t.r52Sales)), fmtMoney(t.r52Margin, 0) + ' margin'),
    kpi('YTD Rank', buRank.rank ? '#' + buRank.rank.toLocaleString() : DASH,
      'of ' + buRank.of.toLocaleString() + ' in ' + escapeHtml(text(a['Business Unit'])) +
      (progRank.rank ? '<br>#' + progRank.rank + ' of ' + progRank.of + ' in program' : '')),
    kpi('Member Count', buyers.length.toLocaleString(), 'of ' + members.length + ' active members'),
    kpi('Store Count', storesBuying.toLocaleString(),
      fmtPct(ratio(storesBuying, storesAll), 0) + ' of ' + storesAll.toLocaleString() + ' member stores')
  ].join('');
}

function renderSales(rows, t) {
  $('sales-sub').textContent = 'Invoiced. YTD through ' + fmtDate(state.meta.maxDate) +
    '; R52 = ' + fmtDate(state.meta.r52Start) + ' – ' + fmtDate(state.meta.maxDate) + '.';
  var order = ['Warehouse', 'Direct'];
  rows = rows.slice().sort(function (a, b) {
    return order.indexOf(a['Order Class']) - order.indexOf(b['Order Class']);
  });

  function row(name, r, cls) {
    var c = change(num(r.ytdSales), num(r.lyYtdSales));
    return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><th scope="row">' + escapeHtml(name) + '</th>' +
      '<td>' + fmtMoney(r.ytdSales, 0) + '</td>' +
      '<td>' + fmtMoney(r.lyYtdSales, 0) + '</td>' +
      '<td class="' + (c === null ? '' : c >= 0 ? 'up' : 'down') + '">' + (c === null ? DASH : (c >= 0 ? '+' : '−') + fmtPct(Math.abs(c))) + '</td>' +
      '<td>' + fmtMoney(r.r52Sales, 0) + '</td>' +
      '<td>' + fmtNum(r.r52Units) + '</td>' +
      '<td>' + fmtPct(ratio(num(r.r52Margin), num(r.r52Sales))) + '</td>' +
      '<td>' + fmtNum(r.openUnits) + '</td></tr>';
  }

  $('sales-table').innerHTML =
    '<thead><tr><th>Order Class</th><th>YTD $</th><th>LY YTD $</th><th>vs LY</th>' +
    '<th>R52 $</th><th>R52 Units</th><th>R52 GM%</th><th>Open Order Units</th></tr></thead><tbody>' +
    (rows.length ? rows.map(function (r) { return row(r['Order Class'], r); }).join('') +
      row('Total', t, 'total') : '<tr><td colspan="8" class="idt-empty">No sales or open orders for this item.</td></tr>') +
    '</tbody>';
}

function renderMembers() {
  var showAll = $('show-nonbuyers').checked;
  var rows = state.members.filter(function (m) { return showAll || m.lines > 0; });
  rows.sort(function (a, b) {
    return (b.lines > 0) - (a.lines > 0) || b.sales - a.sales || a.name.localeCompare(b.name);
  });
  $('members-table').innerHTML =
    '<thead><tr><th>Parent Member</th><th>Stores</th><th>R52 $</th><th>R52 Units</th><th>Last Invoice</th></tr></thead><tbody>' +
    (rows.length ? rows.map(function (m) {
      var buying = m.lines > 0;
      return '<tr' + (buying ? '' : ' class="muted"') + '><th scope="row">' + escapeHtml(m.name) + '</th>' +
        '<td>' + fmtNum(m.stores) + '</td>' +
        '<td>' + (buying ? fmtMoney(m.sales, 0) : DASH) + '</td>' +
        '<td>' + (buying ? fmtNum(m.units) : DASH) + '</td>' +
        '<td>' + (buying ? fmtDate(m.lastDate) : 'Not buying') + '</td></tr>';
    }).join('') : '<tr><td colspan="5" class="idt-empty">No members invoiced this item in the last 52 weeks.</td></tr>') +
    '</tbody>';
}

function kvCard(title, pairs, compact) {
  var rows = pairs.filter(function (p) { return !compact || (p[1] !== DASH && p[1] !== ''); });
  return '<article class="idt-card"><h3>' + escapeHtml(title) + '</h3><dl class="kv">' +
    rows.map(function (p) {
      return '<div><dt>' + escapeHtml(p[0]) + '</dt><dd>' + p[1] + '</dd></div>';
    }).join('') + '</dl></article>';
}

function v(a, field) { return escapeHtml(text(a[field])); }
function vNum(a, field, digits) { var n = num(a[field]); return n ? fmtNum(n, digits) : DASH; }

function dims(a, prefix) {
  var l = num(a[prefix + ' Length']), w = num(a[prefix + ' Width']), h = num(a[prefix + ' Height']);
  if (!l && !w && !h) return DASH;
  return [l, w, h].map(function (x) { return fmtNum(x, 2); }).join(' × ') + ' in';
}

function pricingCard(a) {
  var channels = [
    ['Warehouse', a['WH Landed Cost'], a['ABC WH Member Price'], 'Landed'],
    ['Domestic Direct', a['DS ABC Cost'], a['DS Member Price'], 'FOB'],
    ['Import Direct', a['I-DS ABC Cost'], a['I-DS Member Price'], 'FOB']
  ].filter(function (c) { return num(c[1]) || num(c[2]); });
  var msrp = num(a['MSRP']);
  var body = channels.map(function (c) {
    return '<tr><th scope="row">' + c[0] + '</th><td>' + fmtMoney(c[1]) + '</td><td>' + fmtMoney(c[2]) + '</td>' +
      '<td>' + fmtPct(margin(c[2], c[1])) + '</td><td>' + fmtPct(msrp ? margin(msrp, c[2]) : null) + '</td></tr>';
  }).join('');
  return '<article class="idt-card"><h3>Cost &amp; Pricing</h3>' +
    '<dl class="kv inline">' +
      '<div><dt>MSRP</dt><dd>' + fmtMoney(a['MSRP']) + '</dd></div>' +
      '<div><dt>MAP</dt><dd>' + (num(a['MAP Price']) ? fmtMoney(a['MAP Price']) : DASH) + '</dd></div>' +
      '<div><dt>iMAP</dt><dd>' + (num(a['iMAP Price']) ? fmtMoney(a['iMAP Price']) : DASH) + '</dd></div>' +
      '<div><dt>ABC WH Cost</dt><dd>' + fmtMoney(a['ABC WH Cost']) + '</dd></div>' +
    '</dl>' +
    '<div class="table-scroll"><table class="data compact"><thead><tr><th>Channel</th><th>Cost</th><th>Mbr Price</th>' +
    '<th title="(Member price − ABC cost) ÷ member price">ABC GM%</th>' +
    '<th title="(MSRP − member price) ÷ MSRP">Mbr GM%</th></tr></thead><tbody>' +
    (body || '<tr><td colspan="5" class="idt-empty">No costs on file.</td></tr>') +
    '</tbody></table></div>' +
    '<p class="note">Warehouse ABC cost is landed cost; direct channels use FOB cost. Member GM% is against MSRP.</p></article>';
}

function orderingCard(a) {
  var rows = [
    ['Warehouse – outbound to member', 'Site 10 Sales'],
    ['Warehouse – inbound from supplier', 'Site 10 Purchase'],
    ['Domestic Direct – to member', 'Site DS Sales'],
    ['Domestic Direct – from supplier', 'Site DS Purchase'],
    ['Import Direct – to member', 'Site I-DS Sales'],
    ['Canada Direct – to member', 'Site DCAN Sales']
  ].filter(function (r) {
    return num(a[r[1] + ' Minimum']) || num(a[r[1] + ' Multiple']) || num(a[r[1] + ' Lead Time']);
  });
  var body = rows.map(function (r) {
    var stop = toKey(a[r[1] + ' Stop Flag']) === 'Yes';
    return '<tr><th scope="row">' + r[0] + (stop ? ' ' + badge('Stopped', 'warn') : '') + '</th>' +
      '<td>' + vNum(a, r[1] + ' Minimum') + '</td><td>' + vNum(a, r[1] + ' Multiple') + '</td>' +
      '<td>' + (num(a[r[1] + ' Lead Time']) ? fmtNum(a[r[1] + ' Lead Time']) + ' days' : DASH) + '</td></tr>';
  }).join('');
  return '<article class="idt-card"><h3>Order Requirements</h3>' +
    '<div class="table-scroll"><table class="data compact"><thead><tr><th>Channel</th><th>Minimum</th><th>Multiple</th><th>Lead Time</th></tr></thead><tbody>' +
    (body || '<tr><td colspan="4" class="idt-empty">No order requirements on file.</td></tr>') +
    '</tbody></table></div></article>';
}

function renderAttributes(a) {
  var hazmat = toKey(a['Hazmat']) === 'Yes';
  var card = {};
  card.info = kvCard('Item Information', [
      ['ABC Item #', v(a, 'ABC Item ID')],
      ['Item Description', v(a, 'Item Description')],
      ['Vendor Part #', v(a, 'Supplier Part Number')],
      ['Item UPC', v(a, 'Item Barcode')],
      ['Supplier', escapeHtml(text(a['Supplier Name'])) + (text(a['Supplier Number']) !== DASH ? ' <span class="muted-text">(' + v(a, 'Supplier Number') + ')</span>' : '')],
      ['Brand', v(a, 'Brand Name') + ' <span class="muted-text">' + v(a, 'Brand Private/National') + '</span>'],
      ['Package', (num(a['Package Size']) ? fmtNum(a['Package Size'], 2) + ' ' : '') + v(a, 'Package UOM')],
      ['Shelf Life', num(a['Shelf Life Days']) ? fmtNum(a['Shelf Life Days']) + ' days' : DASH],
      ['Item Created', fmtDate(a['Item Created Date'])]
    ]);
  card.pricing = pricingCard(a);
  card.stock = kvCard('Warehouse Inventory', [
      ['On Hand Units', fmtNum(a['WH Current On Hand'])],
      ['Inventory Value', fmtMoney(a['WH Current Inventory Value'], 0)],
      ['On Hand in QA / Lost', vNum(a, 'On Hand in QA Lost')],
      ['Backorder', v(a, 'Backorder Flag')]
    ]);
  card.ordering = orderingCard(a);
  card.packaging = kvCard('Packaging & Dimensions', [
      ['Case Quantity', vNum(a, 'Case Quantity')],
      ['Inner Quantity', vNum(a, 'Inner Quantity')],
      ['Pallet', num(a['Pallet Quantity']) ? fmtNum(a['Pallet Quantity']) + ' units (' + vNum(a, 'Pallet TI (Cases per layer)') + ' TI × ' + vNum(a, 'Pallet HI (Layers per pallet)') + ' HI)' : DASH],
      ['Truckload Quantity', vNum(a, 'Truckload Quantity')],
      ['Item L × W × H', dims(a, 'Item')],
      ['Item Weight', num(a['Item Weight']) ? fmtNum(a['Item Weight'], 2) + ' lb' : DASH],
      ['Case L × W × H', dims(a, 'Case')],
      ['Case Weight', num(a['Case Weight']) ? fmtNum(a['Case Weight'], 2) + ' lb' : DASH],
      ['Case UPC', v(a, 'Case Barcode')],
      ['Inner UPC', v(a, 'Inner Barcode')],
      ['Conveyable / Stackable', v(a, 'Conveyable Flag') + ' / ' + v(a, 'Pallet Stackable')]
    ], true);
  card.status = kvCard('Item Status & Origin', [
      ['ABC Item Status', v(a, 'ABC Item Status')],
      ['Replenishment Status', v(a, 'Replenishment Status')],
      ['Replen Type', v(a, 'Replen Type')],
      ['Distribution Source', v(a, 'Distribution Source')],
      ['Country of Origin', v(a, 'Country of Origin ID')],
      ['Import / Domestic', v(a, 'Import/Domestic')],
      ['Port Location', v(a, 'Port Location')],
      ['HTS Code', v(a, 'HTS Code')],
      ['Duty % US', num(a['Duty % US']) ? fmtNum(a['Duty % US'], 2) + '%' : DASH],
      ['301C Tariff %', num(a['301C Tariff %']) ? fmtNum(a['301C Tariff %'], 2) + '%' : DASH],
      ['Available US / CAN', v(a, 'Available in US') + ' / ' + v(a, 'Available in CAN')]
    ]);
  card.classification = kvCard('Item Classification', [
      ['Business Unit', v(a, 'Business Unit')],
      ['Department', v(a, 'Department')],
      ['Class', v(a, 'Class')],
      ['Subclass', v(a, 'Subclass')],
      ['Program Name', v(a, 'Program Name')],
      ['Brand Strategy', v(a, 'Brand Strategy')],
      ['Core Item', v(a, 'Core Item')],
      ['Category Manager', v(a, 'Category Manager')],
      ['Inventory Planner', v(a, 'Inventory Planner')]
    ]);
  card.hazmat = hazmat ? kvCard('Hazmat', [
      ['Hazmat Class', v(a, 'Hazmat Class')],
      ['Hazmat ID', v(a, 'Hazmat ID')],
      ['Shipping Name', v(a, 'Hazmat Shipping Name')],
      ['Placard Code', v(a, 'Hazmat Placard Code')]
    ]) : '';
  $('attr-supply').innerHTML = card.pricing + card.stock + card.ordering;
  $('attr-profile').innerHTML = card.info + card.classification + card.status + card.packaging + card.hazmat;
}


var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function renderTrend(rows) {
  var start = new Date(trendStart() + 'T00:00:00Z');
  var months = [];
  for (var i = 0; i < TREND_MONTHS; i++) {
    var d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1));
    months.push({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, wh: 0, ds: 0 });
  }
  rows.forEach(function (r) {
    var mo = months.find(function (x) { return x.y === num(r.Year) && x.m === num(r['Month Number']); });
    if (!mo) return;
    if (r['Order Class'] === 'Warehouse') mo.wh += num(r.sales) || 0;
    else mo.ds += num(r.sales) || 0;
  });

  trendMonths = months;
  drawTrend();
}

var SERIES = [{ key: 'wh', label: 'Warehouse', color: '#14284b' }, { key: 'ds', label: 'Direct', color: '#8fb0d8' }];
var trendMonths = null;
function drawTrend() {
  var months = trendMonths, el = $('chart');
  if (!months) return;
  var max = Math.max.apply(null, months.map(function (x) { return Math.max(0, x.wh, x.ds); }));
  if (!max) {
    el.innerHTML = '<p class="idt-empty">No invoiced sales in the last ' + TREND_MONTHS + ' months.</p>';
    return;
  }
  var width = Math.max(el.clientWidth || 640, 320), H = 320, M = { t: 26, r: 16, b: 30, l: 66 };
  var w = width - M.l - M.r, h = H - M.t - M.b, n = months.length;
  var step = niceStep(max / 4), top = Math.ceil(max / step) * step;
  var y = function (v) { return M.t + h - Math.max(v, 0) / top * h; };
  var band = w / n, groupW = Math.min(band * 0.76, 66), gap = 2, barW = (groupW - gap * (SERIES.length - 1)) / SERIES.length;
  var out = [];
  for (var g = 0; g <= top + step / 2; g += step) {
    out.push('<line x1="' + M.l + '" x2="' + (M.l + w) + '" y1="' + y(g).toFixed(1) + '" y2="' + y(g).toFixed(1) + '" stroke="#e3ebee" stroke-width="1"/>');
    out.push('<text x="' + (M.l - 8) + '" y="' + (y(g) + 4).toFixed(1) + '" text-anchor="end">' + fmtCompact(g) + '</text>');
  }
  out.push('<text x="2" y="13" class="chart__axis">Sales $</text>');
  out.push('<rect class="chart__hl" x="0" y="' + M.t + '" width="' + band.toFixed(1) + '" height="' + h + '" fill="#14284b" fill-opacity=".05" stroke="none" visibility="hidden"/>');
  months.forEach(function (mo, i) {
    var cx = M.l + i * band + band / 2, x0 = cx - groupW / 2;
    SERIES.forEach(function (s, k) {
      var v = mo[s.key];
      if (!(v > 0)) return;
      var yv = y(v);
      out.push('<path d="' + barPath(+(x0 + k * (barW + gap)).toFixed(1), +yv.toFixed(1), +barW.toFixed(1), +(M.t + h - yv).toFixed(1)) + '" fill="' + s.color + '" stroke="none"/>');
    });
    if ((mo.m - 1) % 3 === 0) {
      out.push('<text x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + MONTHS[mo.m - 1] + (mo.m === 1 ? " '" + String(mo.y).slice(2) : '') + '</text>');
    }
  });
  out.push('<line x1="' + M.l + '" x2="' + (M.l + w) + '" y1="' + (M.t + h) + '" y2="' + (M.t + h) + '" stroke="#9aa5ab" stroke-width="1"/>');
  months.forEach(function (mo, i) {
    out.push('<rect data-i="' + i + '" x="' + (M.l + i * band).toFixed(1) + '" y="' + M.t + '" width="' + band.toFixed(1) + '" height="' + h + '" fill="transparent" stroke="none"/>');
  });
  el.innerHTML = '<svg width="' + width + '" height="' + H + '" viewBox="0 0 ' + width + ' ' + H + '" role="img" aria-label="Monthly invoiced sales, last ' + TREND_MONTHS + ' months, Warehouse and Direct">' + out.join('') + '</svg>';

  var svg = el.querySelector('svg'), hl = svg.querySelector('.chart__hl'), tip = $('tooltip');
  svg.addEventListener('mousemove', function (e) {
    var hit = e.target.closest('[data-i]');
    if (!hit) return;
    var mo = months[Number(hit.getAttribute('data-i'))];
    hl.setAttribute('x', hit.getAttribute('x'));
    hl.setAttribute('visibility', 'visible');
    tip.innerHTML = '<div class="chart__tip-h">' + MONTHS[mo.m - 1] + ' ' + mo.y + '</div>' + SERIES.map(function (s) {
      return '<div class="chart__tip-row"><span class="chart__key chart__key--bar" style="background:' + s.color + '"></span><span>' + s.label + '</span><strong>' + fmtMoney(mo[s.key], 0) + '</strong></div>';
    }).join('') + '<div class="chart__tip-row idt-tip__total"><span></span><span>Total</span><strong>' + fmtMoney(mo.wh + mo.ds, 0) + '</strong></div>';
    tip.hidden = false;
    var x = Math.min(e.clientX + 14, window.innerWidth - tip.offsetWidth - 8);
    var yy = Math.min(e.clientY + 14, window.innerHeight - tip.offsetHeight - 8);
    tip.style.left = Math.max(8, x) + 'px';
    tip.style.top = Math.max(8, yy) + 'px';
  });
  svg.addEventListener('mouseleave', function () { tip.hidden = true; hl.setAttribute('visibility', 'hidden'); });
}
var trendResize = null;
window.addEventListener('resize', function () { clearTimeout(trendResize); trendResize = setTimeout(drawTrend, 150); });

function niceStep(raw) {
  var p = Math.pow(10, Math.floor(Math.log10(raw)));
  var f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}

function barPath(x, y, w, h) {
  var r = Math.min(4, w / 2, h);
  return 'M' + x + ' ' + (y + h) + 'V' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y +
    'H' + (x + w - r) + 'Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r) + 'V' + (y + h) + 'Z';
}


function selectItem(itemId) {
  var it = state.byId[itemId];
  state.selectedId = itemId;
  itemPicker.set(it || null);
  upcPicker.set(it && it.upc ? it : null);
  partPicker.set(it && it.part && it.bu === APPAREL_UNIT ? it : null);
  state.last = null;
  syncButtons();
  if (!itemId) {
    $('detail').hidden = true;
    setMessage('Select an ABC Item Number or UPC to see item details.');
    return;
  }

  var token = ++state.requestToken;
  setMessage('Loading item ' + itemId + '…');
  document.body.classList.add('loading');

  Promise.all([
    loadAttributes(itemId),
    loadSales(itemId),
    loadTrend(itemId),
    loadMembers(itemId),
    loadRanks((it && it.bu) || state.businessUnits[0] || DEFAULT_BUSINESS_UNIT),
    loadItemUnits(itemId).catch(function (err) { console.error(err); return []; })
  ]).then(function (res) {
    if (token !== state.requestToken) return;
    var a = res[0];
    if (!a) throw new Error('Item ' + itemId + ' was not found.');
    var t = totals(res[1]);
    var program = toKey(a['Program Name']);
    var ranks = {
      bu: rankOf(res[4], itemId, 'ytd'),
      program: rankOf(res[4], itemId, 'ytd', program)
    };
    var progs = it && it.programs ? it.programs.filter(function (p) { return p !== NO_PROGRAM; }) : [];
    if (progs.length) a['Program Name'] = progs.join(', ');
    state.members = res[3];

    renderHeader(a);
    renderUnitNote(res[5]);
    renderProgramNote(it);
    renderLastInvoice(t);
    renderKpis(t, state.members, ranks, a);
    renderSales(res[1], t);
    renderTrend(res[2]);
    renderMembers();
    renderAttributes(a);
    setMessage('');
    $('detail').hidden = false;
    drawTrend();
    state.last = { id: itemId, a: a, t: t, sales: res[1], months: trendMonths, ranks: ranks };
    syncButtons();
  }).catch(function (err) {
    if (token !== state.requestToken) return;
    console.error(err);
    $('detail').hidden = true;
    setMessage('Could not load item details: ' + (err && err.message || err), true);
  }).then(function () {
    if (token === state.requestToken) document.body.classList.remove('loading');
  });
}

function sameUnits(a, b) { return a.join('\u0000') === b.join('\u0000'); }
function defaultUnits() {
  var bus = state.meta.businessUnits;
  return [bus.indexOf(DEFAULT_BUSINESS_UNIT) !== -1 ? DEFAULT_BUSINESS_UNIT : bus[0]];
}

function setBusinessUnits(units) {
  units = units.slice().sort();
  var keep = state.selectedId;
  state.businessUnits = units;
  buPicker.set(units);
  state.allItems = [];
  state.items = [];
  state.upcItems = [];
  state.partItems = [];
  programPicker.disable('Loading…');
  upcPicker.disable('Loading…');
  var showPart = units.indexOf(APPAREL_UNIT) !== -1;
  $('part-field').hidden = !showPart;
  partPicker.disable('Loading…');
  selectItem(null);
  var loading = units.length === 1 ? 'Loading ' + units[0] + ' items…' : 'Loading items in ' + (units.length ? units.length + ' business units' : 'all business units') + '…';
  itemPicker.disable(loading);
  setMessage(loading);

  return Promise.all([loadItems(units), loadItemPrograms(units)]).then(function (res) {
    if (!sameUnits(state.businessUnits, units)) return;
    var rows = res[0], programsOf = res[1];
    state.allItems = rows.map(function (r) {
      var id = toKey(r['ABC Item ID']).trim();
      var desc = toKey(r.desc).trim();
      var upc = toKey(r.upc).trim();
      var label = desc ? id + ' – ' + desc : id;
      return { id: id, desc: desc, upc: upc, part: toKey(r.part).trim(), bu: toKey(r.bu).trim(), status: toKey(r.status).trim(),
        programs: programsOf[id] || [NO_PROGRAM], label: label, search: (label + ' ' + upc).toLowerCase() };
    }).filter(function (it) { return it.id; });
    state.allItems.sort(function (a, b) { return a.id.localeCompare(b.id, undefined, { numeric: true }); });

    var seen = {};
    state.allItems.forEach(function (it) { it.programs.forEach(function (p) { seen[p] = true; }); });
    var programs = Object.keys(seen).sort(function (a, b) {
      return (a === NO_PROGRAM) - (b === NO_PROGRAM) || a.localeCompare(b);
    });
    programPicker.setUnits(programs);
    applyPrograms(state.programs.filter(function (p) { return seen[p]; }));

    itemPicker.enable();
    upcPicker.enable();
    if (showPart) partPicker.enable();
    if (keep && state.byId[keep]) { selectItem(keep); return; }
    setMessage('Select an ABC Item Number or UPC to see item details.');
    units.forEach(function (bu) { loadRanks(bu).catch(function () {}); });
  });
}

function applyPrograms(programs) {
  programs = programs.slice().sort();
  state.programs = programs;
  programPicker.set(programs);
  var on = {};
  programs.forEach(function (p) { on[p] = true; });
  state.items = programs.length ? state.allItems.filter(function (it) { return it.programs.some(function (p) { return on[p]; }); }) : state.allItems.slice();
  state.byId = {};
  state.items.forEach(function (it) { state.byId[it.id] = it; });
  state.upcItems = state.items.filter(function (it) { return it.upc; })
    .sort(function (a, b) { return a.upc.localeCompare(b.upc); });
  state.partItems = state.items.filter(function (it) { return it.bu === APPAREL_UNIT && it.part; })
    .sort(function (a, b) { return a.part.localeCompare(b.part, undefined, { numeric: true }) || a.id.localeCompare(b.id); });
}

function setPrograms(programs) {
  var keep = state.selectedId;
  applyPrograms(programs);
  if (keep && !state.byId[keep]) {
    selectItem(null);
  } else {
    itemPicker.set(state.byId[keep] || null);
    if (keep && state.last) renderProgramNote(state.byId[keep]);
    syncButtons();
  }
}


function syncButtons() {
  var initial = state.meta ? defaultUnits() : [DEFAULT_BUSINESS_UNIT];
  $('reset-filters').disabled = !state.meta || !state.businessUnits || (sameUnits(state.businessUnits, initial) && !state.programs.length && !state.selectedId);
  $('reset-filters').title = 'Back to the default view (Business Unit: ' + initial[0] + ', all programs, no item picked)';
  $('export').disabled = !state.last;
  $('export').title = state.last ? 'Download this item\'s details as Excel or CSV' : 'Pick an item first, then download its details as Excel or CSV';
}
$('reset-filters').addEventListener('click', function () {
  var initial = defaultUnits();
  state.programs = [];
  if (!sameUnits(state.businessUnits, initial)) { state.selectedId = null; setBusinessUnits(initial).catch(fail); }
  else { applyPrograms([]); selectItem(null); }
  itemPicker.focus();
});

var XP_PARTS = [
  { key: 'summary', name: 'Item summary', why: 'The item, its status, the six headline numbers and the monthly sales chart', kind: 'table' },
  { key: 'sales', name: 'Sales by Order Class', why: 'YTD, last year YTD, R52 sales, units, GM% and open order units', kind: 'table' },
  { key: 'monthly', name: 'Monthly Invoiced Sales', why: 'Last 24 months, Warehouse and Direct', kind: 'chart' },
  { key: 'members', name: 'Members / Stores', why: 'Members buying the item in the last 52 weeks (as shown on screen)', kind: 'table' },
  { key: 'info', name: 'Item information', why: 'Every detail card: pricing, inventory, order rules, packaging, status and classification', kind: 'table' }
];
var xpPicked = { summary: true, sales: true, monthly: true, members: true, info: true };

function cellText(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
function ymd(d) { return d ? fmtDate(d) : ''; }
function blankDash(v) { return v === DASH ? '' : v; }

function xpData(key) {
  var L = state.last, a = L.a, t = L.t;
  if (key === 'summary') {
    var info = [['ABC Item #', text(a['ABC Item ID'])], ['Item Description', text(a['Item Description'])], ['Business Unit', text(a['Business Unit'])],
      ['Program Name', text(a['Program Name'])], ['Brand Name', text(a['Brand Name'])]]
      .concat(toKey(a['Business Unit']) === APPAREL_UNIT ? [['Supplier Part Number', text(a['Supplier Part Number'])]] : [])
      .concat([['ABC Item Status', text(a['ABC Item Status'])],
      ['Last invoiced', t.lastInvoice ? fmtDate(t.lastInvoice) : 'Never invoiced'], ['Status flags', cellText($('h-badges'))]]);
    var kpis = Array.prototype.map.call(document.querySelectorAll('#kpis .kpi'), function (k) {
      return [cellText(k.querySelector('.kpi-label')), cellText(k.querySelector('.kpi-value')), cellText(k.querySelector('.kpi-foot'))];
    });
    return { info: info, kpis: kpis };
  }
  if (key === 'sales') {
    var order = ['Warehouse', 'Direct'];
    var rows = L.sales.slice().sort(function (x, y) { return order.indexOf(x['Order Class']) - order.indexOf(y['Order Class']); });
    var line = function (name, r) {
      return [name, num(r.ytdSales), num(r.lyYtdSales), change(num(r.ytdSales), num(r.lyYtdSales)), num(r.r52Sales), num(r.r52Units), ratio(num(r.r52Margin), num(r.r52Sales)), num(r.openUnits)];
    };
    return {
      columns: [{ label: 'Order Class' }, { label: 'YTD $', type: 'money', decimals: 0 }, { label: 'LY YTD $', type: 'money', decimals: 0 }, { label: 'vs LY', type: 'pct' },
        { label: 'R52 $', type: 'money', decimals: 0 }, { label: 'R52 Units', type: 'int' }, { label: 'R52 GM%', type: 'pct' }, { label: 'Open Order Units', type: 'int' }],
      rows: rows.length ? rows.map(function (r) { return line(r['Order Class'], r); }).concat([line('Total', t)]) : []
    };
  }
  if (key === 'monthly') {
    var ms = L.months || [];
    return {
      columns: [{ label: 'Month' }, { label: 'Warehouse $', type: 'money', decimals: 0 }, { label: 'Direct $', type: 'money', decimals: 0 }, { label: 'Total $', type: 'money', decimals: 0 }],
      rows: ms.map(function (mo) { return [MONTHS[mo.m - 1] + ' ' + mo.y, mo.wh, mo.ds, mo.wh + mo.ds]; }),
      cats: ms.map(function (mo) { return MONTHS[mo.m - 1] + " '" + String(mo.y).slice(2); }), wh: ms.map(function (mo) { return mo.wh; }), ds: ms.map(function (mo) { return mo.ds; })
    };
  }
  if (key === 'members') {
    var showAll = $('show-nonbuyers').checked;
    var list = state.members.filter(function (m) { return showAll || m.lines > 0; }).sort(function (x, y) {
      return (y.lines > 0) - (x.lines > 0) || y.sales - x.sales || x.name.localeCompare(y.name);
    });
    return {
      columns: [{ label: 'Parent Member' }, { label: 'Stores', type: 'int' }, { label: 'R52 $', type: 'money', decimals: 0 }, { label: 'R52 Units', type: 'int' }, { label: 'Last Invoice', type: 'date' }, { label: 'Buying' }],
      rows: list.map(function (m) { var b = m.lines > 0; return [m.name, m.stores, b ? m.sales : null, b ? m.units : null, b ? m.lastDate : null, b ? 'Yes' : 'No']; })
    };
  }
  var out = [];
  Array.prototype.forEach.call(document.querySelectorAll('.idt-attrs .idt-card'), function (card) {
    var sec = cellText(card.querySelector('h3'));
    Array.prototype.forEach.call(card.querySelectorAll('.kv > div'), function (d) { out.push([sec, cellText(d.querySelector('dt')), blankDash(cellText(d.querySelector('dd')))]); });
    Array.prototype.forEach.call(card.querySelectorAll('table'), function (tb) {
      var heads = Array.prototype.map.call(tb.querySelectorAll('thead th'), cellText);
      Array.prototype.forEach.call(tb.querySelectorAll('tbody tr'), function (tr) {
        var cells = tr.children;
        if (cells.length < 2) return;
        for (var i = 1; i < cells.length; i++) out.push([sec, cellText(cells[0]) + ' – ' + (heads[i] || ''), blankDash(cellText(cells[i]))]);
      });
    });
  });
  return { columns: [{ label: 'Section' }, { label: 'Detail' }, { label: 'Value' }], rows: out };
}

function xpFilters() {
  var a = state.last.a;
  return [{ label: 'Business Unit', value: state.businessUnits.length ? state.businessUnits.join(', ') : 'All' },
    { label: 'Program Name', value: state.programs.length ? state.programs.join(', ') : 'All' },{ label: 'ABC Item Number + Description', value: text(a['ABC Item ID']) + ' – ' + text(a['Item Description']) }];
}
function xpFileName() { return 'Item-Details_' + state.last.id + '_' + new Date().toISOString().slice(0, 10); }

function xpDraw() {
  var f = xpFilters();
  $('xp-sub').textContent = 'Item Details · ' + text(state.last.a['ABC Item ID']);
  $('xp-filters').innerHTML = '<p class="xp__ftitle">This file follows the item on screen</p><ul class="xp__chips">' +
    f.map(function (x) { return '<li>' + escapeHtml(x.label) + ': ' + escapeHtml(x.value) + '</li>'; }).join('') +
    '<li>Data through ' + escapeHtml(fmtDate(state.meta.maxDate)) + '</li></ul>';
  $('xp-list').innerHTML = '<div class="xp__group">' + XP_PARTS.map(function (p) {
    var on = !!xpPicked[p.key];
    return '<div class="xp__item' + (on ? '' : ' is-off') + '"><div class="xp__line"><label class="xp__pick"><input type="checkbox" data-part="' + p.key + '"' + (on ? ' checked' : '') + '>' +
      '<span class="xp__name">' + escapeHtml(p.name) + '</span></label><span class="xp__kind xp__kind--' + p.kind + '">' + (p.kind === 'chart' ? 'Chart + table' : 'Table') + '</span></div>' +
      '<p class="xp__why">' + escapeHtml(p.why) + '</p></div>';
  }).join('') + '</div>';
  xpStatus();
}
function xpStatus(msg, warn) {
  var n = XP_PARTS.filter(function (p) { return xpPicked[p.key]; }).length;
  $('xp-status').textContent = msg || (n ? n + ' of ' + XP_PARTS.length + ' parts' : 'Pick at least one part');
  $('xp-status').classList.toggle('is-warn', !!warn || !n);
  document.querySelector('[data-xp="download"]').disabled = !n;
}
var xpLastFocus = null;
function xpOpen() {
  if (!state.last) return;
  xpLastFocus = document.activeElement;
  xpDraw();
  $('export-box').hidden = false;
  document.querySelector('#export-box input[name="ep-format"]:checked').focus();
}
function xpClose() {
  $('export-box').hidden = true;
  if (xpLastFocus && document.contains(xpLastFocus)) xpLastFocus.focus();
}

function csvCell(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return isFinite(v) ? String(Math.round(v * 10000) / 10000) : '';
  var s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function csvText(columns, rows) {
  return '﻿' + [columns.map(function (c) { return csvCell(c.label); }).join(',')].concat(rows.map(function (r) { return r.map(csvCell).join(','); })).join('\r\n');
}

function xpDownload() {
  var keys = XP_PARTS.filter(function (p) { return xpPicked[p.key]; }).map(function (p) { return p.key; });
  if (!keys.length || !window.AbcExcel) return;
  var btn = document.querySelector('[data-xp="download"]'), fmt = AbcExcel.pickedFormat($('export-box'));
  var name = xpFileName(), title = 'Item Details: ' + text(state.last.a['ABC Item ID']) + ' ' + text(state.last.a['Item Description']);
  btn.disabled = true;
  xpStatus('Preparing the file…');
  var job;
  if (fmt === 'csv') {
    var files = [];
    keys.forEach(function (k) {
      var d = xpData(k);
      if (k === 'summary') {
        files.push({ name: 'Item summary.csv', text: csvText([{ label: 'Detail' }, { label: 'Value' }, { label: 'Note' }], d.info.map(function (r) { return r.concat(''); }).concat(d.kpis)) });
      } else files.push({ name: XP_PARTS.filter(function (p) { return p.key === k; })[0].name.replace(/[\\\/:*?"<>|]+/g, '-') + '.csv', text: csvText(d.columns, d.rows) });
    });
    job = AbcExcel.zip(files.map(function (f) { return { name: f.name, chunks: [f.text] }; }), new Date()).then(function (blob) {
      AbcExcel.save(new Blob([blob], { type: 'application/zip' }), name, 'zip');
    });
  } else {
    var sheets = [];
    keys.forEach(function (k) {
      var d = xpData(k);
      if (k === 'summary') {
        var m = xpData('monthly');
        sheets.push({ name: 'Summary', blocks: [
          { title: 'Item', columns: [{ label: 'Detail' }, { label: 'Value' }], rows: d.info },
          { title: 'Headline numbers', columns: [{ label: 'Measure' }, { label: 'Value' }, { label: 'Note' }], rows: d.kpis }
        ].concat(m.cats.length ? [{ title: 'Monthly Invoiced Sales', chart: 'column', format: 'money', categoryLabel: 'Month', categories: m.cats,
          series: [{ name: 'Warehouse', values: m.wh }, { name: 'Direct', values: m.ds }] }] : []) });
      } else if (k === 'monthly') {
        sheets.push({ name: 'Monthly Sales', blocks: [{ title: 'Monthly Invoiced Sales', columns: d.columns, rows: d.rows }].concat(d.cats.length ? [{ title: 'Warehouse vs Direct', chart: 'column', format: 'money', categoryLabel: 'Month', categories: d.cats,
          series: [{ name: 'Warehouse', values: d.wh }, { name: 'Direct', values: d.ds }] }] : []) });
      } else {
        sheets.push({ name: { sales: 'Sales by Order Class', members: 'Members', info: 'Item Information' }[k], columns: d.columns,
          rows: d.rows.length ? d.rows : [['No rows for this item'].concat(d.columns.slice(1).map(function () { return null; }))] });
      }
    });
    job = AbcExcel.download({
      fileName: name, title: title, filters: xpFilters(),
      notes: ['Invoiced sales. YTD through ' + fmtDate(state.meta.maxDate) + '; R52 = ' + fmtDate(state.meta.r52Start) + ' – ' + fmtDate(state.meta.maxDate) + '.',
        'Members: ' + ($('show-nonbuyers').checked ? 'every active member, including those not buying this item' : 'members buying this item') + ' in the last 52 weeks.'],
      sheets: sheets
    });
  }
  job.then(function () {
    xpStatus('Downloaded ' + name + (fmt === 'csv' ? '.zip' : '.xlsx') + '.');
    btn.disabled = false;
  }, function (err) {
    console.error('Item Details export failed:', err);
    xpStatus('The file could not be made. Try again, or pick the other file type.', true);
    btn.disabled = false;
  });
}

$('export').addEventListener('click', xpOpen);
$('export-box').addEventListener('click', function (e) {
  if (e.target === $('export-box')) { xpClose(); return; }
  var b = e.target.closest('[data-xp]');
  if (!b) return;
  var act = b.getAttribute('data-xp');
  if (act === 'cancel') xpClose();
  else if (act === 'download') xpDownload();
  else { XP_PARTS.forEach(function (p) { xpPicked[p.key] = act === 'all'; }); xpDraw(); }
});
$('export-box').addEventListener('change', function (e) {
  var k = e.target.getAttribute && e.target.getAttribute('data-part');
  if (!k) return;
  xpPicked[k] = e.target.checked;
  e.target.closest('.xp__item').classList.toggle('is-off', !e.target.checked);
  xpStatus();
});
$('export-box').addEventListener('keydown', function (e) {
  if (e.key === 'Escape') { e.preventDefault(); xpClose(); return; }
  if (e.key !== 'Tab') return;
  var f = Array.prototype.filter.call($('export-box').querySelectorAll('button:not([disabled]), input'), function (x) { return x.offsetParent !== null; });
  if (!f.length) return;
  if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
});

(function () {
  var nav = $('idt-jump'), bar = document.querySelector('.topbar'), filters = document.querySelector('.idt-filters');
  var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
  var targets = links.map(function (l) { return document.getElementById(l.getAttribute('href').slice(1)); });
  var root = document.documentElement;
  function sizes() {
    if (bar) root.style.setProperty('--topbar-h', bar.offsetHeight + 'px');
    if (filters) root.style.setProperty('--idt-filters-h', filters.offsetHeight + 'px');
    if (nav.offsetHeight) root.style.setProperty('--idt-jump-h', nav.offsetHeight + 'px');
  }
  function current() {
    if (!nav.offsetParent) return;
    var top = (bar ? bar.offsetHeight : 0) + (filters ? filters.offsetHeight : 0) + 8;
    nav.classList.toggle('is-stuck', nav.getBoundingClientRect().top <= top + 0.5 && window.scrollY > 0);
    var line = top + nav.offsetHeight + 40, pick = -1;
    targets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top <= line) pick = i; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) pick = targets.length - 1;
    links.forEach(function (l, i) {
      if (i === pick) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
    });
  }
  var queued = false;
  function onScroll() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; current(); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { sizes(); onScroll(); });
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () { sizes(); onScroll(); });
    ro.observe(nav);
    if (filters) ro.observe(filters);
  }
  sizes();
})();

$('show-nonbuyers').addEventListener('change', renderMembers);
$('clear-btn').addEventListener('click', function () { selectItem(null); });
function fail(err) {
  console.error(err);
  setMessage('Could not load data: ' + (err && err.message || err), true);
  if (!state.meta) buPicker.disable('Unavailable');
  programPicker.disable('Unavailable');
  itemPicker.disable('Unavailable');
  upcPicker.disable('Unavailable');
  partPicker.disable('Unavailable');
}

loadMeta().then(function (meta) {
  state.meta = meta;
  buPicker.setUnits(meta.businessUnits);
  syncButtons();
  return setBusinessUnits(defaultUnits());
}).catch(fail);
