
var currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

function setText(id, text) {
  var node = document.getElementById(id);
  if (node) node.textContent = text;
}

function isYes(value) {
  return String(value).trim().toLowerCase() === 'yes';
}

function isBusinessDay(value) {
  return Number(value) === 1;
}

function dateKey(value) {
  return String(value).slice(0, 10);
}

function inCurrentMonth(value, now) {
  var parts = dateKey(value).split('-');
  return Number(parts[0]) === now.getFullYear() && Number(parts[1]) === now.getMonth() + 1;
}

function query(alias, groupBy, filters) {
  var url = '/data/v1/' + alias +
    '?fields=' + groupBy.concat('salesDollars').join(',') +
    '&groupby=' + groupBy.join(',') +
    '&sum=salesDollars' +
    (filters && filters.length ? '&filter=' + encodeURIComponent(filters.join(', ')) : '');
  return domo.get(url).then(function (rows) {
    console.log(alias + ': ' + rows.length + ' rows', rows.slice(0, 5));
    return rows;
  }, function (err) {
    console.error(alias + ' query failed', err);
    var detail = (err && (err.status || err.statusText || err.message)) || String(err);
    var body = err && (err.body || err.responseText || err.response);
    if (body && typeof body !== 'string') { try { body = JSON.stringify(body); } catch (e) { body = ''; } }
    if (body) detail += ' ' + String(body).slice(0, 300);
    throw new Error(alias + ': ' + detail);
  });
}


var selectedUnits = null;        
var BLANK_UNIT = '(Blank)';      

function sqlString(s) { return "'" + String(s).replace(/'/g, "''") + "'"; }

function buClause(units) {
  if (!units || !units.length) return '';
  var named = units.filter(function (u) { return u !== BLANK_UNIT; });
  var parts = [];
  if (named.length) parts.push('`Business Unit` IN (' + named.map(sqlString).join(', ') + ')');
  if (named.length !== units.length) parts.push("`Business Unit` IS NULL OR TRIM(`Business Unit`) = ''");
  return '(' + parts.join(' OR ') + ')';
}

function andClause(cond) { return cond ? 'AND ' + cond + ' ' : ''; }

var FIELD_COLUMNS = {
  date: 'Date', lineType: 'Line Type', tyYtd: 'TY YTD', lyYtd: 'LY YTD', tyMtd: 'TY MTD',
  isBusinessDay: 'Is Business Day', tmOrLm: 'TM or LM', salesDollars: 'Sales Dollars'
};

function sqlGrouped(alias, groupBy, cond) {
  var cols = groupBy.map(function (a) { return '`' + FIELD_COLUMNS[a] + '`'; });
  var sql = 'SELECT ' + cols.join(', ') + ', SUM(`Sales Dollars`) AS `Sales Dollars` FROM ' + alias + ' ' +
    (cond ? 'WHERE ' + cond + ' ' : '') + 'GROUP BY ' + cols.join(', ');
  return domo.post('/sql/v1/' + alias, sql, { contentType: 'text/plain' }).then(function (res) {
    var rows = (res && res.rows) || [];
    console.log(alias + ' (SQL, filtered): ' + rows.length + ' rows', rows.slice(0, 5));
    return rows.map(function (r) {
      var o = {};
      groupBy.forEach(function (a, i) { o[a] = r[i]; });
      o.salesDollars = r[groupBy.length];
      return o;
    });
  }, function (err) {
    console.error(alias + ' filtered SQL query failed', err);
    var detail = (err && (err.status || err.statusText || err.message)) || String(err);
    throw new Error(alias + ' (SQL): ' + detail);
  });
}

var buColumnChecks = { DailySalesRecapPROD: Promise.resolve(true) };
function hasBusinessUnit(alias) {
  if (!buColumnChecks[alias]) {
    buColumnChecks[alias] = domo.post('/sql/v1/' + alias, 'SELECT `Business Unit` FROM ' + alias + ' LIMIT 1', { contentType: 'text/plain' })
      .then(function () { return true; }, function () {
        console.warn(alias + ' has no Business Unit column; its sections are not filtered');
        return false;
      });
  }
  return buColumnChecks[alias];
}

function scopeFor(alias, cond) {
  if (!cond) return Promise.resolve('');
  return hasBusinessUnit(alias).then(function (ok) { return ok ? cond : null; });
}


function inFilterMonth(row, now) {
  var thisMonth = now.getMonth() + 1;             
  var lastMonth = thisMonth === 1 ? 12 : thisMonth - 1; 
  var isThisMonth = String(row.tmOrLm).trim() === 'TM';
  var rowMonth = Number(dateKey(row.date).split('-')[1]);
  return rowMonth === (isThisMonth ? thisMonth : lastMonth);
}

function actualSales(rows, now) {
  return rows.reduce(function (total, r) {
    return r.lineType === 'Invoice' && isYes(r.tyYtd) && inFilterMonth(r, now)
      ? total + Number(r.salesDollars || 0)
      : total;
  }, 0);
}

function forecastSales(rows, now, days) {
  var mtdSales = rows.reduce(function (total, r) {
    return r.lineType === 'Invoice' && isYes(r.tyMtd) ? total + Number(r.salesDollars || 0) : total;
  }, 0);
  days = days || businessDays(rows, now);
  if (days.completed === 0) return 0;
  return (mtdSales / days.completed) * days.total;
}

function businessDays(rows, now) {
  var completed = {};
  var total = {};
  rows.forEach(function (r) {
    if (!r.date || !isBusinessDay(r.isBusinessDay)) return;
    var day = dateKey(r.date);
    if (isYes(r.tyMtd)) completed[day] = true;
    if (inCurrentMonth(r.date, now)) total[day] = true;
  });
  return { completed: Object.keys(completed).length, total: Object.keys(total).length };
}


function sumWhere(rows, test) {
  return rows.reduce(function (total, r) {
    return test(r) ? total + Number(r.salesDollars || 0) : total;
  }, 0);
}

function yearOf(value) {
  return Number(dateKey(value).slice(0, 4));
}

function ytdValues(rows, now) {
  var year = now.getFullYear();
  return {
    year: year,
    actual: sumWhere(rows, function (r) { return r.lineType === 'Invoice' && isYes(r.tyYtd) && r.date && yearOf(r.date) === year; }),
    budget: sumWhere(rows, function (r) { return r.lineType === 'Budget' && r.date && yearOf(r.date) === year; })
  };
}

function yearBusinessDays(rows, now) {
  var year = now.getFullYear();
  var completed = {}, total = {}, lastKey = '';
  rows.forEach(function (r) {
    if (!r.date || yearOf(r.date) !== year) return;
    var day = dateKey(r.date);
    if (day > lastKey) lastKey = day;
    if (!isBusinessDay(r.isBusinessDay)) return;
    total[day] = true;
    if (isYes(r.tyYtd)) completed[day] = true;
  });
  var extra = 0;
  if (lastKey) {
    var p = lastKey.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + 1);
    for (; d.getFullYear() === year; d.setDate(d.getDate() + 1)) {
      var wd = d.getDay();
      if (wd !== 0 && wd !== 6) extra++;
    }
  }
  return { completed: Object.keys(completed).length, total: Object.keys(total).length + extra };
}

var INK = '#0b1f3f', INK2 = '#5a6b85', INK3 = '#5a6b85', INK_LY = '#8a98ae';
var NAVY_800 = '#12305e', NAVY_700 = '#1b4280', NAVY_50 = '#f2f5fa';
var RED_600 = '#c13420', RED_500 = '#d9442e', RED_50 = '#fdf0ee';
var LINE = '#dfe5ef';
var PAPER = '#ffffff', TRACK = '#e6ecf5';
var PAGE_BG = '#f5f7fb'; 
var LABEL_FONT = "Inter,'Segoe UI',Arial,Helvetica,sans-serif";
var HEAD_FONT = "Sora,'Segoe UI',Arial,Helvetica,sans-serif";


function renderKpi2(days) {
  var remaining = Math.max(0, days.total - days.completed);
  setText('kpi2-completed', String(days.completed));
  setText('kpi2-total', String(days.total));
  setText('kpi2-pct', days.total > 0
    ? Math.round((days.completed / days.total) * 100) + '% done · ' + remaining + ' left'
    : 'No business days found');

  var tracker = document.getElementById('kpi2-days');
  tracker.textContent = '';
  var count = Math.max(days.total, 1);
  for (var i = 0; i < count; i++) {
    if (i > 0) {
      var gap = document.createElement('td');
      gap.setAttribute('width', '2');
      gap.style.width = '2px';
      gap.style.fontSize = '0';
      gap.innerHTML = '&nbsp;';
      tracker.appendChild(gap);
    }
    var cell = document.createElement('td');
    var color = i < days.completed ? INK : TRACK;
    cell.setAttribute('height', '10');
    cell.style.height = '10px';
    cell.style.fontSize = '0';
    cell.style.lineHeight = '0';
    cell.innerHTML = '&nbsp;';
    setBgColor(cell, color);
    tracker.appendChild(cell);
  }
}

function budgetTotal(rows, now) {
  return rows.reduce(function (total, r) {
    return r.lineType === 'Budget' && inCurrentMonth(r.date, now) ? total + Number(r.salesDollars || 0) : total;
  }, 0);
}

var compactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1
});

var compactCents = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', notation: 'compact',
  minimumFractionDigits: 2, maximumFractionDigits: 2
});

var PACE_COLORS = {
  ahead:  { banner: '#e6f4ec', text: INK, label: 'Tracking ahead of budget' },
  close:  { banner: '#fdf3e1', text: INK, label: 'Tracking slightly behind budget' },
  behind: { banner: RED_50, text: INK, label: 'Tracking behind budget' }
};

function setBullets(node, items) {
  node.textContent = '';
  items.forEach(function (text, i) {
    var line = document.createElement('div');
    line.style.paddingTop = i === 0 ? '0' : '6px';
    line.style.paddingLeft = '10px';
    line.style.textIndent = '-10px';
    line.textContent = '•  ' + text;
    node.appendChild(line);
  });
}

function setBgColor(node, color) {
  node.style.backgroundColor = color;
  node.setAttribute('bgcolor', color);
}

function renderBudgetFigure(id, amount) {
  setText(id, amount > 0 ? compactCents.format(amount) : '—');
}

function renderPace(prefix, v, period) {
  var actual = v.actual, forecast = v.forecast, budget = v.budget, days = v.days;
  setText(prefix + '-actual', currency.format(actual));

  renderBudgetFigure(prefix + '-projected', forecast);
  renderBudgetFigure(prefix + '-budget', budget);

  var statusBox = document.getElementById(prefix + '-status-box');
  var status = document.getElementById(prefix + '-status');
  var plan = document.getElementById(prefix + '-plan');
  var money = function (n) { return compactCurrency.format(Math.abs(n)); };

  var daysLeft = Math.max(0, days.total - days.completed);
  var pacePerDay = days.total > 0 ? forecast / days.total : 0;

  function bizDays(n) { return n + ' business day' + (n === 1 ? '' : 's'); }

  if (budget <= 0) {
    setBullets(status, ['No budget set for this ' + period]);
    setBgColor(statusBox, NAVY_50);
    statusBox.style.color = INK;
    setBullets(plan, [
      bizDays(daysLeft) + ' left',
      'Averaging ' + money(pacePerDay) + ' a day'
    ]);
    return;
  }

  var forecastPct = (forecast / budget) * 100;
  var pace = forecastPct >= 100 ? PACE_COLORS.ahead : forecastPct >= 90 ? PACE_COLORS.close : PACE_COLORS.behind;
  var gap = forecast - budget;
  var statusItems = [
    pace.label,
    'Projected sales are ' + Math.round(forecastPct) + '% of budget',
    'Projected ' + money(gap) + (gap >= 0 ? ' over' : ' under') + ' budget'
  ];
  setBullets(status, statusItems);
  setBgColor(statusBox, pace.banner);
  statusBox.style.color = pace.text;

  var remaining = budget - actual;
  var planItems;
  if (remaining <= 0) {
    planItems = ['Budget reached', money(remaining) + ' over budget so far'];
  } else if (daysLeft === 0) {
    planItems = ['No business days left', 'Finished ' + money(remaining) + ' short'];
  } else {
    var neededPerDay = remaining / daysLeft;
    planItems = [
      money(remaining) + ' to go in ' + bizDays(daysLeft),
      'Need ' + money(neededPerDay) + ' a day (averaging ' + money(pacePerDay) + ')'
    ];
    if (pacePerDay > 0) {
      var lift = Math.round((neededPerDay / pacePerDay - 1) * 100);
      planItems.push(lift > 0 ? 'Daily sales need to rise ' + lift + '%' : 'Current pace is enough to hit budget');
    }
  }
  setBullets(plan, planItems);
}


function alignRow1() {
  var cards = ['row1-kpi1', 'row1-kpiy'].map(function (id) { return document.getElementById(id); })
    .filter(Boolean);
  if (!cards.length) return;

  var kpis = document.getElementById('row3-kpis'); 
  cards.forEach(function (c) { c.style.height = ''; });
  if (kpis) kpis.style.height = '';

  if (isMobile()) { alignRow2(); return; }

  var target = 0;
  cards.forEach(function (c) { target = Math.max(target, c.getBoundingClientRect().bottom); });
  if (kpis) target = Math.max(target, kpis.getBoundingClientRect().bottom);

  cards.forEach(function (c) {
    var short = Math.round(target - c.getBoundingClientRect().bottom);
    if (short > 0) {
      c.rows[0].cells[0].style.verticalAlign = 'top';
      c.style.height = (c.offsetHeight + short) + 'px';
    }
  });

  alignQuickGlance();
  alignRow2();
}

function alignQuickGlance() {
  var kpis = document.getElementById('row3-kpis');
  var sp = document.getElementById('row1-sp');
  var lastSp = sp && sp.lastElementChild; 
  if (!kpis || !lastSp) return;
  kpis.style.height = '';
  var h = lastSp.getBoundingClientRect().bottom - kpis.getBoundingClientRect().top;
  if (h > kpis.offsetHeight) kpis.style.height = Math.round(h) + 'px';
}

function dailyReserve() {
  var body = document.getElementById('row2-daily-body');
  var table = body && body.querySelector('table');
  if (!table || !table.rows.length) return 0;
  var shown = 0, rowH = 0, weeksShown = 0, weekH = 0;
  Array.prototype.forEach.call(table.rows, function (tr) {
    var first = tr.cells[0];
    var text = first ? first.textContent.trim() : '';
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(text)) {
      shown++;
      rowH = tr.offsetHeight;
    } else if (text === 'Week Total') {
      weeksShown++;
      weekH = tr.offsetHeight;
    }
  });
  if (!rowH) return 0;
  var now = new Date();
  var daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  var firstDay = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
  var weeksInMonth = Math.ceil((firstDay + daysInMonth) / 7);
  return Math.max(0, daysInMonth - shown) * rowH + Math.max(0, weeksInMonth - weeksShown) * (weekH || rowH);
}

function matchRowHeights(hostIdA, hostIdB) {
  var a = document.getElementById(hostIdA), b = document.getElementById(hostIdB);
  var ta = a && a.querySelector('table'), tb = b && b.querySelector('table');
  if (!ta || !tb) return;
  var n = Math.min(ta.rows.length, tb.rows.length);
  var i;
  for (i = 0; i < ta.rows.length; i++) ta.rows[i].style.height = '';
  for (i = 0; i < tb.rows.length; i++) tb.rows[i].style.height = '';
  var heights = [];
  for (i = 0; i < n; i++) {
    var za = parseFloat(ta.style.zoom) || 1, zb = parseFloat(tb.style.zoom) || 1;
    heights.push({ a: ta.rows[i].getBoundingClientRect().height, b: tb.rows[i].getBoundingClientRect().height, za: za, zb: zb });
  }
  heights.forEach(function (h, k) {
    var target = Math.max(h.a, h.b);
    ta.rows[k].style.height = (target / h.za) + 'px';
    tb.rows[k].style.height = (target / h.zb) + 'px';
  });
}

function clearRowHeights(hostId) {
  var host = document.getElementById(hostId);
  var table = host && host.querySelector('table');
  if (table) Array.prototype.forEach.call(table.rows, function (tr) { tr.style.height = ''; });
}

function alignRow2() {
  fitAllTables();
  var daily = document.getElementById('row2-daily');
  if (daily) daily.style.minHeight = '';
  if (isMobile() || document.body.classList.contains('email-view')) {
    clearRowHeights('row2-daily-body');
    clearRowHeights('row5-lastmonth-body');
    return;
  }
  matchRowHeights('row2-daily-body', 'row5-lastmonth-body');
  if (daily) daily.style.minHeight = (daily.offsetHeight + dailyReserve()) + 'px';
}

var alignPending = false;
var capturing = false, alignDeferred = false;

function scheduleAlign() {
  if (capturing) { alignDeferred = true; return; }
  if (alignPending) return;
  alignPending = true;
  window.requestAnimationFrame(function () {
    alignPending = false;
    alignRow1();
  });
}
window.addEventListener('resize', scheduleAlign);

var MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];


var FONT = 'font-family:' + LABEL_FONT + ';';
var BORDER = LINE;                            
var HEAD_BG = INK, ROW_BG = PAPER, ROW_ALT = '#fafbfd';
var TOTAL_HEAD = RED_600;                     
var TOTAL_BG = TRACK, TOTAL_COL = RED_50;     
var YEAR_BG = NAVY_50;                        
var HEAD_RULE = 'rgba(255,255,255,0.22)';     
var TEXT = INK;
var HEAD = 'background-color:' + HEAD_BG + ';color:#ffffff;font-size:11.5px;line-height:15px;font-weight:700;' +
  'border-bottom:1px solid ' + HEAD_BG + ';vertical-align:middle;';

function cell(tag, text, css, attrs) {
  var td = document.createElement(tag);
  td.textContent = text;
  var figure = isFigure(text);
  var lines = String(text).indexOf('\n') >= 0;
  td.setAttribute('style', FONT + 'padding:16px 8px;font-variant-numeric:tabular-nums lining-nums;border-bottom:1px solid ' + BORDER + ';' + (css || '') +
    (figure ? 'white-space:nowrap;' : '') + (lines ? 'white-space:pre-line;' : '') + 'text-align:center;');
  if (figure) td.setAttribute('data-figure', '1');
  if (attrs) Object.keys(attrs).forEach(function (a) { td.setAttribute(a, attrs[a]); });
  td.setAttribute('align', 'center');
  return td;
}

function money(n) { return n ? currency.format(n) : '—'; }

function isFigure(text) {
  var t = String(text == null ? '' : text).trim();
  return t !== '' && /^[-+$\d,.%\/—()\s ▲▼]+$/.test(t) && /[\d—]/.test(t);
}

function fitTable(host, maxWidth) {
  var table = host && host.querySelector('table');
  if (!table) return;
  if (table.getAttribute('data-layout') == null) table.setAttribute('data-layout', table.style.tableLayout || '');
  table.style.tableLayout = table.getAttribute('data-layout');
  table.style.zoom = '';
  host.style.overflowX = '';
  if (isMobile()) {
    table.style.tableLayout = 'auto';
    host.style.overflowX = 'auto';
    return;
  }
  var figures = table.querySelectorAll('[data-figure]');
  function tooWide() {
    if (maxWidth && table.getBoundingClientRect().width > maxWidth() + 1) return true;
    for (var i = 0; i < figures.length; i++) {
      if (figures[i].scrollWidth > figures[i].clientWidth + 1) return true;
    }
    return false;
  }
  var z = 1;
  while (tooWide() && z > 0.62) {
    z = Math.round((z - 0.02) * 100) / 100;
    table.style.zoom = String(z);
  }
  if (tooWide()) {
    table.style.tableLayout = 'auto';
    host.style.overflowX = 'auto';
  }
}

function fitAllTables() {
  ['r2-left-table', 'r2-right-table', 'row2-daily-body', 'row5-lastmonth-body'].forEach(function (id) {
    fitTable(document.getElementById(id));
  });
}

function paperTable(host) {
  host.textContent = '';
  host.style.backgroundColor = ROW_BG;
  host.style.fontStyle = 'normal';
  host.style.overflow = 'hidden';
  host.style.padding = '0';            
  host.style.display = 'inline-block'; 
  host.style.maxWidth = '100%';
  host.style.borderRadius = '10px';    
  host.style.color = TEXT;
  var table = document.createElement('table');
  table.className = 'data-table'; 
  table.setAttribute('role', 'presentation');
  table.setAttribute('cellpadding', '0');
  table.setAttribute('cellspacing', '0');
  table.setAttribute('border', '0');
  table.setAttribute('style', 'border-collapse:collapse;font-size:13.5px;line-height:19px;color:' + TEXT + ';');
  return table;
}


function pad2(n) { return (n < 10 ? '0' : '') + n; }

function monthStart(now, offset) {
  return new Date(now.getFullYear(), now.getMonth() + (offset || 0), 1);
}

function loadDaily(month, src) {
  var alias = (src && src.alias) || 'ViewABCDailySalesRecap';
  var y = month.getFullYear(), m = month.getMonth() + 1;
  var start = y + '-' + pad2(m) + '-01';
  var next = (m === 12 ? (y + 1) + '-01' : y + '-' + pad2(m + 1)) + '-01';
  var sql =
    'SELECT `Date`, `Order Class`, ' +
    "SUM(CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` ELSE 0 END) AS `Actual Sales Dollars` " +
    'FROM ' + alias + ' ' +
    "WHERE `Date` >= '" + start + "' AND `Date` < '" + next + "' " +
    andClause(src && src.bu) +
    'GROUP BY `Date`, `Order Class`';
  return domo.post('/sql/v1/' + alias, sql, { contentType: 'text/plain' })
    .then(function (res) {
      var rows = (res && res.rows) || [];
      console.log('Order Class by Day: ' + rows.length + ' rows', rows.slice(0, 5));
      return rows.map(function (r) {
        return { date: r[0], orderClass: r[1], actual: r[2] };
      });
    }, function (err) {
      console.error('Order Class by Day SQL query failed', err);
      var detail = (err && (err.status || err.statusText || err.message)) || String(err);
      throw new Error(alias + ' (SQL): ' + detail);
    });
}

function dailySummary(rows, month) {
  var days = {}, classes = {}, classTotals = {}, monthTotal = 0;
  rows.forEach(function (r) {
    if (!r.date || !inCurrentMonth(r.date, month)) return;
    var key = dateKey(r.date);
    var cls = r.orderClass == null || String(r.orderClass).trim() === '' ? '(Blank)' : String(r.orderClass).trim();
    var dollars = Number(r.actual || 0);
    var d = days[key] || (days[key] = { key: key, byClass: {}, total: 0 });
    d.byClass[cls] = (d.byClass[cls] || 0) + dollars;
    d.total += dollars;
    classes[cls] = true;
    classTotals[cls] = (classTotals[cls] || 0) + dollars;
    monthTotal += dollars;
  });
  return {
    days: Object.keys(days).sort().map(function (k) { return days[k]; })
      .filter(function (d) { return d.total !== 0; }),
    classes: Object.keys(classes).sort(),
    classTotals: classTotals,
    monthTotal: monthTotal
  };
}

function usDate(key) {
  var p = key.split('-');
  return p[1] + '/' + p[2] + '/' + p[0];
}

function pctOf(part, whole) {
  return whole ? Math.round((part / whole) * 100) + '%' : '—';
}

function renderDailyTable(s, hostId, emptyText) {
  var host = document.getElementById(hostId || 'row2-daily-body');
  if (!host) return;
  if (!s.days.length) {
    host.textContent = emptyText || 'No sales yet this month.';
    return;
  }

  var table = paperTable(host);
  host.style.display = 'block';
  table.setAttribute('width', '100%');
  table.style.width = '100%';
  table.style.tableLayout = 'fixed'; 
  var n = Math.max(1, s.classes.length);
  var W_DATE = '16%', W_TOTAL = '16%';
  var W_ACT = (68 * 0.6 / n).toFixed(1) + '%', W_PCT = (68 * 0.4 / n).toFixed(1) + '%';

  var h1 = document.createElement('tr');
  h1.appendChild(cell('th', 'Date', HEAD + 'text-align:left;width:' + W_DATE + ';', { bgcolor: HEAD_BG, align: 'left', rowspan: '2', valign: 'middle', width: W_DATE }));
  s.classes.forEach(function (c) {
    h1.appendChild(cell('th', c, HEAD + 'text-align:center;font-size:12.5px;border-bottom:1px solid ' + HEAD_RULE + ';border-left:1px solid ' + HEAD_RULE + ';',
      { bgcolor: HEAD_BG, align: 'center', colspan: '2' }));
  });
  h1.appendChild(cell('th', 'Total Actual\nSales $', HEAD + 'text-align:right;width:' + W_TOTAL + ';background-color:' + TOTAL_HEAD + ';border-bottom-color:' + TOTAL_HEAD + ';',
    { bgcolor: TOTAL_HEAD, align: 'right', rowspan: '2', width: W_TOTAL, valign: 'middle' }));
  table.appendChild(h1);

  var h2 = document.createElement('tr');
  s.classes.forEach(function () {
    h2.appendChild(cell('th', 'Actual\nSales $', HEAD + 'text-align:right;width:' + W_ACT + ';border-left:1px solid ' + HEAD_RULE + ';', { bgcolor: HEAD_BG, align: 'right', width: W_ACT }));
    h2.appendChild(cell('th', '% of\nSales', HEAD + 'text-align:right;width:' + W_PCT + ';', { bgcolor: HEAD_BG, align: 'right', width: W_PCT }));
  });
  table.appendChild(h2);

  function addRow(label, byClass, total, labelCss, valueCss, bg, totalCss, totalBg) {
    var tr = document.createElement('tr');
    tr.appendChild(cell('td', label, labelCss + 'background-color:' + bg + ';', { bgcolor: bg }));
    s.classes.forEach(function (c) {
      var v = byClass[c] || 0;
      tr.appendChild(cell('td', money(v), valueCss + 'text-align:right;border-left:1px solid ' + BORDER + ';background-color:' + bg + ';', { bgcolor: bg, align: 'right' }));
      tr.appendChild(cell('td', pctOf(v, total), valueCss + 'text-align:right;color:' + INK3 + ';background-color:' + bg + ';', { bgcolor: bg, align: 'right' }));
    });
    tr.appendChild(cell('td', money(total), totalCss + 'text-align:right;font-weight:bold;background-color:' + totalBg + ';', { bgcolor: totalBg, align: 'right' }));
    table.appendChild(tr);
  }

  var bold = 'font-weight:bold;color:' + INK + ';border-bottom:1px solid ' + INK + ';';
  addRow('Month Total', s.classTotals, s.monthTotal, bold, bold, TOTAL_BG, bold, TOTAL_BG);

  var WEEK = 'font-weight:bold;color:' + INK + ';';
  var week = null;
  function flushWeek() {
    if (!week) return;
    addRow('Week Total', week.byClass, week.total, WEEK + 'white-space:nowrap;', WEEK, YEAR_BG, WEEK, YEAR_BG);
    week = null;
  }
  s.days.forEach(function (d, i) {
    var start = weekStartKey(d.key);
    if (week && week.start !== start) flushWeek();
    if (!week) week = { start: start, byClass: {}, total: 0 };
    s.classes.forEach(function (c) { week.byClass[c] = (week.byClass[c] || 0) + (d.byClass[c] || 0); });
    week.total += d.total;
    var bg = i % 2 === 0 ? ROW_BG : ROW_ALT;
    addRow(usDate(d.key), d.byClass, d.total, 'color:' + INK2 + ';', '', bg, 'color:' + INK + ';', TOTAL_COL);
  });
  flushWeek();

  host.appendChild(table);
}

function weekStartKey(key) {
  var p = key.split('-');
  var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  d.setDate(d.getDate() - d.getDay()); 
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}


function loadMtdSummary(now) {
  var start = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-01';
  var today = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
  var thisMonth = now.getMonth() + 1;
  var lastMonth = thisMonth === 1 ? 12 : thisMonth - 1;
  var sums =
    "SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END) AS `TY Sales`, " +
    "SUM(CASE WHEN `Line Type` = 'Budget' AND `Date` >= '" + start + "' AND `Date` < '" + today + "' THEN `Sales Dollars` ELSE 0 END) AS `MTD Budget`, " +
    "SUM(CASE WHEN `Line Type` = 'Invoice' AND `LY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END) AS `LY Sales`, " +
    "SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' THEN `Margin Dollars` ELSE 0 END) AS `TY Margin`, " +
    "SUM(CASE WHEN `Line Type` = 'Budget' AND `TY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END) AS `Budget Sales YTD`, " +
    "SUM(CASE WHEN `Line Type` = 'Budget' AND `TY YTD` = 'Yes' THEN `Margin Dollars` ELSE 0 END) AS `Budget Margin`, " +
    "SUM(CASE WHEN `Line Type` = 'Invoice' AND `LY YTD` = 'Yes' THEN `Margin Dollars` ELSE 0 END) AS `LY Margin` ";

  function isCurrentMonth(tmOrLm, month) {
    return tmOrLm === 'TM' ? month === thisMonth : month === lastMonth;
  }

  var toRow = buRow, post = prodSql;

  var sqlMonth =
    'SELECT `Business Unit`, ' + sums + 'FROM DailySalesRecapPROD ' +
    "WHERE ((`TM or LM` = 'TM' AND MONTH(`Date`) = " + thisMonth + ') ' +
    "OR ((`TM or LM` IS NULL OR `TM or LM` <> 'TM') AND MONTH(`Date`) = " + lastMonth + ')) ' +
    'GROUP BY `Business Unit`';

  var sqlByDay =
    'SELECT `Business Unit`, `TM or LM`, `Date`, ' + sums + 'FROM DailySalesRecapPROD ' +
    "WHERE `Date` >= '" + (now.getFullYear() - 2) + "-01-01' " +
    'GROUP BY `Business Unit`, `TM or LM`, `Date`';

  return post(sqlMonth).then(function (rows) {
    console.log('MTD Sales, Budget, & Margin (MONTH filter): ' + rows.length + ' rows', rows.slice(0, 5));
    return rows.map(function (r) { return toRow(r[0], r, 1); });
  }, function (err) {
    console.warn('MONTH() query rejected; retrying with the month filter applied in the app', err);
    return post(sqlByDay).then(function (rows) {
      console.log('MTD Sales, Budget, & Margin (by day): ' + rows.length + ' rows', rows.slice(0, 5));
      var byUnit = {};
      rows.forEach(function (r) {
        if (!r[2]) return;
        var month = Number(dateKey(r[2]).split('-')[1]);
        if (!isCurrentMonth(r[1] == null ? '' : String(r[1]).trim(), month)) return;
        var row = toRow(r[0], r, 3);
        var t = byUnit[row.unit];
        if (!t) { byUnit[row.unit] = row; return; }
        Object.keys(row).forEach(function (k) { if (k !== 'unit') t[k] += row[k]; });
      });
      return Object.keys(byUnit).map(function (k) { return byUnit[k]; });
    });
  }).then(null, function (err) {
    console.error('MTD Sales, Budget, & Margin SQL query failed', err);
    return explainSqlError(err, MTD_COLUMNS);
  });
}

var MTD_COLUMNS = ['Business Unit', 'TM or LM', 'Margin Dollars', 'TY YTD', 'LY YTD', 'Line Type', 'Sales Dollars', 'Date'];

function buRow(unit, r, i) {
  return {
    unit: unit == null || String(unit).trim() === '' ? '(Blank)' : String(unit).trim(),
    tySales: Number(r[i] || 0), budget: Number(r[i + 1] || 0), lySales: Number(r[i + 2] || 0),
    tyMargin: Number(r[i + 3] || 0), budSales: Number(r[i + 4] || 0), budMargin: Number(r[i + 5] || 0),
    lyMargin: Number(r[i + 6] || 0)
  };
}

function prodSql(sql) {
  return domo.post('/sql/v1/DailySalesRecapPROD', sql, { contentType: 'text/plain' })
    .then(function (res) { return (res && res.rows) || []; });
}

function explainSqlError(err, columns) {
  var detail = (err && (err.status || err.statusText || err.message)) || String(err);
  var body = err && (err.body || err.responseText || err.response);
  if (body && typeof body !== 'string') { try { body = JSON.stringify(body); } catch (e) { body = ''; } }
  if (body) detail += ' ' + String(body).slice(0, 300);
  return missingColumns('DailySalesRecapPROD', columns).then(function (missing) {
    if (missing.length) {
      throw new Error('DailySalesRecapPROD has no column named ' +
        missing.map(function (c) { return '"' + c + '"'; }).join(', ') +
        '. Check the exact column name in the dataset (it may be a beast mode on the card instead of a real column).');
    }
    throw new Error('DailySalesRecapPROD (SQL): ' + detail);
  });
}


function loadYtdSummary() {
  var sql =
    'SELECT `Business Unit`, ' +
    "SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END) AS `TY Sales`, " +
    "SUM(CASE WHEN `Line Type` = 'Budget' AND `TY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END) AS `YTD Budget`, " +
    "SUM(CASE WHEN `Line Type` = 'Invoice' AND `LY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END) AS `LY Sales`, " +
    "SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' THEN `Margin Dollars` ELSE 0 END) AS `TY Margin`, " +
    "SUM(CASE WHEN `Line Type` = 'Budget' AND `TY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END) AS `Budget Sales YTD`, " +
    "SUM(CASE WHEN `Line Type` = 'Budget' AND `TY YTD` = 'Yes' THEN `Margin Dollars` ELSE 0 END) AS `Budget Margin`, " +
    "SUM(CASE WHEN `Line Type` = 'Invoice' AND `LY YTD` = 'Yes' THEN `Margin Dollars` ELSE 0 END) AS `LY Margin` " +
    'FROM DailySalesRecapPROD GROUP BY `Business Unit`';
  return prodSql(sql).then(function (rows) {
    console.log('YTD Sales, Budget, & Margin: ' + rows.length + ' rows', rows.slice(0, 5));
    return rows.map(function (r) { return buRow(r[0], r, 1); });
  }, function (err) {
    console.error('YTD Sales, Budget, & Margin SQL query failed', err);
    return explainSqlError(err, ['Business Unit', 'Margin Dollars', 'TY YTD', 'LY YTD', 'Line Type', 'Sales Dollars']);
  });
}

function missingColumns(alias, columns) {
  return Promise.all(columns.map(function (c) {
    return domo.post('/sql/v1/' + alias, 'SELECT `' + c + '` FROM ' + alias + ' LIMIT 1', { contentType: 'text/plain' })
      .then(function () { return null; }, function () { return c; });
  })).then(function (r) { return r.filter(Boolean); });
}

function mtdTotal(rows) {
  var t = { unit: 'Total', tySales: 0, budget: 0, lySales: 0, tyMargin: 0, budSales: 0, budMargin: 0, lyMargin: 0 };
  rows.forEach(function (r) {
    Object.keys(t).forEach(function (k) { if (k !== 'unit') t[k] += r[k]; });
  });
  return t;
}

function ratio(n, d) { return d > 0 ? n / d : null; }
function pctText(v, decimals) { return v == null ? '—' : (v * 100).toFixed(decimals) + '%'; }
function signedMoney(n) { return n ? (n < 0 ? '-' : '') + currency.format(Math.abs(n)) : '—'; }

function renderMtdTable(rows) {
  renderBuTable('r2-left-table', rows, 'MTD\nBudget $', 'LY MTD\nSales $', 'No sales found for the current month.');
}

function renderYtdTable(rows) {
  renderBuTable('r2-right-table', rows, 'YTD\nBudget $', 'LY\nSales $', 'No sales found for this year.');
}

function renderBuTable(hostId, rows, budgetLabel, lyLabel, emptyText) {
  var host = document.getElementById(hostId);
  if (!host) return;
  rows = rows.filter(function (r) {
    return r.tySales || r.budget || r.lySales || r.tyMargin || r.budSales || r.budMargin || r.lyMargin;
  }).sort(function (a, b) { return a.unit.localeCompare(b.unit); });
  if (selectedUnits) {
    rows = rows.filter(function (r) { return selectedUnits.indexOf(r.unit) >= 0; });
    if (!rows.length) emptyText = 'No figures for the selected business units.';
  }
  if (!rows.length) {
    host.textContent = emptyText;
    return;
  }

  var table = paperTable(host);
  host.style.display = 'block';
  table.setAttribute('width', '100%');
  table.style.width = '100%';
  table.style.tableLayout = 'fixed';
  var GOOD = '#1b7f4b', BAD = RED_600;  
  var WRAP = 'white-space:normal;overflow-wrap:break-word;';
  var PAD = 'padding:16px 8px;', PAD_FIRST = 'padding:16px 8px 16px 8px;';

  var PCT_W = '6.5%', USD_W = '9.58%';
  var cols = [
    { label: 'Sales $', w: USD_W, tip: 'Invoiced sales this year', v: function (r) { return money(r.tySales); } },
    { label: budgetLabel, w: USD_W, tip: 'Budgeted sales for the same period', v: function (r) { return money(r.budget); } },
    { label: 'Sales vs\nBud %', w: PCT_W, tip: '(Sales $ − Budget $) ÷ Budget $. Green/▲ = ahead of budget, red/▼ = behind.', delta: true, raw: function (r) { return ratio(r.tySales - r.budget, r.budget); }, fmt: function (x) { return pctText(x, 0); } },
    { label: lyLabel, w: USD_W, tip: 'Invoiced sales for the same period last year', v: function (r) { return money(r.lySales); } },
    { label: 'TY to LY\nSales $ %', w: PCT_W, tip: '(Sales $ − LY Sales $) ÷ LY Sales $. Green/▲ = ahead of last year, red/▼ = behind.', delta: true, raw: function (r) { return ratio(r.tySales - r.lySales, r.lySales); }, fmt: function (x) { return pctText(x, 0); } },
    { label: 'Margin %', w: PCT_W, tip: 'Margin $ ÷ Sales $, this year', v: function (r) { return pctText(ratio(r.tyMargin, r.tySales), 1); } },
    { label: 'Margin %\nBudget', w: PCT_W, tip: 'Budgeted margin $ ÷ budgeted sales $', v: function (r) { return pctText(ratio(r.budMargin, r.budSales), 1); } },
    { label: 'LY\nMargin %', w: PCT_W, tip: 'Margin $ ÷ Sales $, last year', v: function (r) { return pctText(ratio(r.lyMargin, r.lySales), 1); } },
    { label: 'Margin $', w: USD_W, tip: 'Invoiced margin dollars this year', v: function (r) { return money(r.tyMargin); } },
    { label: 'Margin $\nBudget', w: USD_W, tip: 'Budgeted margin dollars', v: function (r) { return money(r.budMargin); } },
    { label: 'Margin $\nvs Bud', w: USD_W, tip: 'Margin $ − Margin $ Budget. Green/▲ = ahead of budget, red/▼ = behind.', delta: true, raw: function (r) { return r.tyMargin - r.budMargin; }, fmt: signedMoney }
  ];

  var head = document.createElement('tr');
  head.appendChild(cell('th', 'Business\nUnit', HEAD + WRAP + PAD_FIRST + 'text-align:left;width:10%;', { bgcolor: HEAD_BG, align: 'left', width: '10%', valign: 'middle' }));
  cols.forEach(function (c) {
    var attrs = { bgcolor: HEAD_BG, align: 'right', width: c.w, valign: 'middle' };
    if (c.tip) attrs.title = c.tip;
    head.appendChild(cell('th', c.label, HEAD + WRAP + PAD + 'text-align:right;width:' + c.w + ';' + (c.tip ? 'cursor:help;' : ''), attrs));
  });
  table.appendChild(head);

  function addRow(r, labelCss, valueCss, bg) {
    var tr = document.createElement('tr');
    tr.appendChild(cell('td', r.unit, labelCss + WRAP + PAD_FIRST + 'background-color:' + bg + ';', { bgcolor: bg }));
    cols.forEach(function (c) {
      var text, color = '';
      if (c.delta) {
        var x = c.raw(r);
        text = c.fmt(x);
        if (x) {
          color = 'color:' + (x > 0 ? GOOD : BAD) + ';font-weight:bold;';
          text = (x > 0 ? '▲' : '▼') + ' ' + text;
        }
      } else {
        text = c.v(r);
      }
      tr.appendChild(cell('td', text, valueCss + WRAP + PAD + 'text-align:right;background-color:' + bg + ';' + color, { bgcolor: bg, align: 'right' }));
    });
    table.appendChild(tr);
  }

  var bold = 'font-weight:bold;color:' + INK + ';border-bottom:1px solid ' + INK + ';';
  addRow(mtdTotal(rows), bold, bold, TOTAL_BG);
  rows.forEach(function (r, i) {
    addRow(r, 'color:' + INK2 + ';', '', i % 2 === 0 ? ROW_BG : ROW_ALT);
  });

  host.appendChild(table);
}


function loadRow4(now, bu) {
  var y = now.getFullYear();
  var sql =
    'SELECT `Date`, `Line Type`, `TY YTD`, SUM(`Sales Dollars`) AS `Sales Dollars` ' +
    'FROM DailySalesRecapPROD ' +
    "WHERE `Line Type` IN ('Invoice', 'Budget') " +
    "AND `Date` >= '" + (y - 2) + "-01-01' AND `Date` < '" + (y + 1) + "-01-01' " +
    andClause(bu) +
    'GROUP BY `Date`, `Line Type`, `TY YTD`';
  return prodSql(sql).then(function (rows) {
    console.log('Row 4: ' + rows.length + ' rows', rows.slice(0, 5));
    return rows.map(function (r) {
      return { date: r[0], lineType: r[1], tyYtd: r[2], salesDollars: r[3] };
    });
  }, function (err) {
    console.error('Row 4 SQL query failed', err);
    return explainSqlError(err, ['Date', 'Line Type', 'TY YTD', 'Sales Dollars']);
  });
}

function row4Summary(rows, now) {
  var year = now.getFullYear();
  function zeros() { return [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; }
  var s = { twoBack: zeros(), oneBack: zeros(), ytd: zeros(), budget: zeros() };
  rows.forEach(function (r) {
    if (!r.date) return;
    var parts = dateKey(r.date).split('-');
    var ry = Number(parts[0]), m = Number(parts[1]) - 1;
    var dollars = Number(r.salesDollars || 0);
    if (r.lineType === 'Budget') {
      if (ry === year) s.budget[m] += dollars;
    } else if (r.lineType === 'Invoice') {
      if (ry === year - 2) s.twoBack[m] += dollars;
      if (ry === year - 1) s.oneBack[m] += dollars;
      if (isYes(r.tyYtd)) s.ytd[m] += dollars;
    }
  });
  return {
    year: year,
    currentMonth: now.getMonth(),
    bars: [
      { label: (year - 2) + ' Sales', color: '#b9c6dc', values: s.twoBack },
      { label: (year - 1) + ' Sales', color: '#5b7fb8', values: s.oneBack },
      { label: year + ' YTD', color: INK, values: s.ytd, labeled: true }
    ],
    line: { label: year + ' Budget', color: RED_600, values: s.budget }
  };
}

function niceTicks(max, count) {
  if (max <= 0) return [0, 1];
  var raw = max / count;
  var mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
  var step = [1, 2, 2.5, 5, 10].map(function (f) { return f * mag; })
    .filter(function (v) { return v >= raw; })[0];
  var ticks = [];
  for (var v = 0; v <= max + step * 0.001; v += step) ticks.push(v);
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

function renderRow4Legend(d) {
  var host = document.getElementById('r4-legend');
  if (!host) return;
  host.textContent = '';
  function item(label, swatchCss) {
    var span = document.createElement('span');
    span.setAttribute('style', 'display:inline-block;margin-right:22px;white-space:nowrap;');
    var sw = document.createElement('span');
    sw.setAttribute('style', 'display:inline-block;vertical-align:middle;margin-right:7px;' + swatchCss);
    span.appendChild(sw);
    span.appendChild(document.createTextNode(label));
    host.appendChild(span);
  }
  d.bars.forEach(function (b) {
    item(b.label, 'width:12px;height:12px;border-radius:2px;background-color:' + b.color + ';');
  });
  item(d.line.label, 'width:20px;height:0;border-top:2px solid ' + d.line.color + ';');
}

var CURRENT_MONTH_BG = NAVY_50; 

function renderRow4Chart(d) {
  var host = document.getElementById('r4-chart');
  if (!host) return;
  renderRow4Legend(d);

  var all = [];
  d.bars.forEach(function (b) { all = all.concat(b.values); });
  all = all.concat(d.line.values);
  var max = Math.max.apply(null, all);
  if (max <= 0) {
    host.textContent = 'No sales or budget found for these years.';
    return;
  }

  var W = 1000, H = 350, L = 64, R = 12, T = 30, B = 30;
  var plotW = W - L - R, plotH = H - T - B;
  var ticks = niceTicks(max, 5);
  var top = ticks[ticks.length - 1];
  function yPos(v) { return T + plotH - (v / top) * plotH; }
  var group = plotW / 12;
  var gap = 2, barW = Math.min(18, (group * 0.72 - gap * 2) / 3);
  var clusterW = barW * 3 + gap * 2;

  var svg = '';
  if (d.currentMonth >= 0 && d.currentMonth < 12) {
    svg += '<rect x="' + (L + group * d.currentMonth).toFixed(1) + '" y="' + (T - 22) + '" width="' + group.toFixed(1) +
      '" height="' + (plotH + 22 + B) + '" fill="' + CURRENT_MONTH_BG + '"/>';
  }
  ticks.forEach(function (t) {
    var y = yPos(t).toFixed(1);
    svg += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" stroke="' + (t === 0 ? INK : TRACK) + '" stroke-width="1"/>' +
      '<text x="' + (L - 8) + '" y="' + y + '" dy="0.35em" text-anchor="end" font-family="' + LABEL_FONT + '" font-size="12" fill="' + INK3 + '">' +
      compactCurrency.format(t) + '</text>';
  });

  function barPath(x, v) {
    var y0 = yPos(0), y1 = yPos(v), h = y0 - y1;
    if (h <= 0) return '';
    var r = Math.min(4, h, barW / 2);
    return '<path d="M' + x.toFixed(1) + ',' + y0.toFixed(1) +
      'V' + (y1 + r).toFixed(1) + 'Q' + x.toFixed(1) + ',' + y1.toFixed(1) + ' ' + (x + r).toFixed(1) + ',' + y1.toFixed(1) +
      'H' + (x + barW - r).toFixed(1) + 'Q' + (x + barW).toFixed(1) + ',' + y1.toFixed(1) + ' ' + (x + barW).toFixed(1) + ',' + (y1 + r).toFixed(1) +
      'V' + y0.toFixed(1) + 'Z"';
  }

  var LABEL_SIZE = 11;
  function barLabel(cx, v) {
    var text = compactCurrency.format(v);
    var textLen = text.length * LABEL_SIZE * 0.62;
    var y0 = yPos(0), y1 = yPos(v);
    var inside = y0 - y1 >= textLen + 12;
    var y = inside ? y1 + 6 : y1 - 4;
    return '<text transform="translate(' + cx.toFixed(1) + ',' + y.toFixed(1) + ') rotate(-90)" dy="0.35em"' +
      ' text-anchor="' + (inside ? 'end' : 'start') + '" font-family="' + LABEL_FONT + '" font-size="' + LABEL_SIZE + '" font-weight="bold"' +
      ' style="font-variant-numeric:tabular-nums" fill="' + (inside ? PAPER : INK) + '">' + text + '</text>';
  }
  for (var m = 0; m < 12; m++) {
    var gx = L + group * m;
    var x0 = gx + (group - clusterW) / 2;
    d.bars.forEach(function (b, i) {
      var p = barPath(x0 + i * (barW + gap), b.values[m]);
      if (p) svg += p + ' fill="' + b.color + '"/>';
      if (b.labeled && b.values[m]) svg += barLabel(x0 + i * (barW + gap) + barW / 2, b.values[m]);
    });
    svg += '<text x="' + (gx + group / 2).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-family="' + LABEL_FONT +
      '" font-size="12" font-weight="' + (m === d.currentMonth ? 'bold' : 'normal') + '" fill="' + (m === d.currentMonth ? INK : INK2) + '">' +
      MONTH_NAMES[m].slice(0, 3) + '</text>';
  }

  var pts = [];
  d.line.values.forEach(function (v, i) {
    if (v) pts.push({ x: L + group * i + group / 2, y: yPos(v), v: v });
  });
  if (pts.length) {
    svg += '<polyline points="' + pts.map(function (p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' ') +
      '" fill="none" stroke="' + d.line.color + '" stroke-width="2" stroke-linejoin="round"/>';
    pts.forEach(function (p) {
      svg += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="4.5" fill="' + d.line.color + '" stroke="' + PAPER + '" stroke-width="2"/>';
    });
    pts.forEach(function (p) {
      svg += '<text x="' + p.x.toFixed(1) + '" y="' + (p.y - 10).toFixed(1) + '" text-anchor="middle" font-family="' + LABEL_FONT +
        '" font-size="' + LABEL_SIZE + '" font-weight="bold" style="font-variant-numeric:tabular-nums" fill="' + INK +
        '" stroke="' + PAPER + '" stroke-width="3" paint-order="stroke">' + compactCurrency.format(p.v) + '</text>';
    });
  }

  svg += '<rect id="r4-hover" x="0" y="' + T + '" width="' + group.toFixed(1) + '" height="' + plotH + '" fill="' + INK + '" fill-opacity="0.05" visibility="hidden"/>';
  for (var h = 0; h < 12; h++) {
    svg += '<rect data-month="' + h + '" x="' + (L + group * h).toFixed(1) + '" y="' + T + '" width="' + group.toFixed(1) + '" height="' + plotH + '" fill="transparent"/>';
  }

  host.textContent = '';
  host.style.fontStyle = 'normal';
  host.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" role="img" aria-label="Monthly sales for ' +
    d.bars.map(function (b) { return b.label; }).join(', ') + ' compared with the ' + d.line.label + '">' + svg + '</svg>';

  var tip = document.createElement('div');
  tip.setAttribute('style', 'position:absolute;pointer-events:none;display:none;background-color:' + PAPER + ';border:1px solid ' + LINE +
    ';border-radius:10px;padding:9px 12px;font-family:' + LABEL_FONT + ';font-size:12px;line-height:18px;color:' + INK +
    ';white-space:nowrap;box-shadow:0 18px 40px -16px rgba(11,31,63,0.35),0 4px 10px -4px rgba(11,31,63,0.12);');
  host.appendChild(tip);
  var hover = host.querySelector('#r4-hover');
  var svgNode = host.querySelector('svg');

  function show(e) {
    var month = Number(e.target.getAttribute('data-month'));
    hover.setAttribute('x', e.target.getAttribute('x'));
    hover.setAttribute('visibility', 'visible');
    tip.textContent = '';
    var head = document.createElement('div');
    head.setAttribute('style', 'font-weight:800;font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:' + NAVY_700 + ';margin-bottom:2px;');
    head.textContent = MONTH_NAMES[month];
    tip.appendChild(head);
    d.bars.concat([d.line]).forEach(function (s) {
      var row = document.createElement('div');
      row.textContent = s.label + ': ' + money(s.values[month]);
      tip.appendChild(row);
    });
    tip.style.display = 'block';
    var box = host.getBoundingClientRect();
    var col = e.target.getBoundingClientRect();
    var sx = host.scrollLeft;
    var left = col.right - box.left + 8;
    if (left + tip.offsetWidth > box.width) left = col.left - box.left - tip.offsetWidth - 8;
    tip.style.left = (Math.max(0, left) + sx) + 'px';
    tip.style.top = '8px';
  }
  Array.prototype.forEach.call(svgNode.querySelectorAll('rect[data-month]'), function (r) {
    r.addEventListener('mouseenter', show);
  });
  svgNode.addEventListener('mouseleave', function () {
    hover.setAttribute('visibility', 'hidden');
    tip.style.display = 'none';
  });
}


var FILL_RATE_COLUMNS = ['Ordered Quantity', 'Invoiced Quantity', 'Line Status', 'Order Class',
  'Replenishment Status', 'Last Header Invoice Date'];

function fillRateMonth(now) {
  var y = now.getFullYear(), m = now.getMonth() + 1; 
  if (now.getDate() === 1) {
    m -= 1;
    if (m === 0) { m = 12; y -= 1; }
  }
  var start = y + '-' + pad2(m) + '-01';
  var next = (m === 12 ? (y + 1) + '-01' : y + '-' + pad2(m + 1)) + '-01';
  return { start: start, next: next };
}

function loadFillRate(now, bu) {
  var range = fillRateMonth(now);
  var sql =
    'SELECT SUM(`Invoiced Quantity`) AS `Invoiced`, SUM(`Ordered Quantity`) AS `Ordered` ' +
    'FROM salesorderprod ' +
    "WHERE `Line Status` IN ('Canceled', 'Invoiced') " +
    "AND `Order Class` IN ('Warehouse') " +
    "AND `Replenishment Status` IN ('Active') " +
    "AND `Last Header Invoice Date` >= '" + range.start + "' " +
    "AND `Last Header Invoice Date` < '" + range.next + "' " +
    andClause(bu);
  return domo.post('/sql/v1/salesorderprod', sql, { contentType: 'text/plain' })
    .then(function (res) {
      var r = ((res && res.rows) || [])[0] || [];
      console.log('Fill rate:', r);
      var invoiced = Number(r[0] || 0), ordered = Number(r[1] || 0);
      var period = now.getDate() === 1
        ? 'in ' + MONTH_NAMES[Number(range.start.slice(5, 7)) - 1]
        : 'so far this month';
      return { invoiced: invoiced, ordered: ordered, rate: ordered === 0 ? 0 : invoiced / ordered, period: period };
    }, function (err) {
      console.error('Fill rate SQL query failed', err);
      var detail = (err && (err.status || err.statusText || err.message)) || String(err);
      return missingColumns('salesorderprod', FILL_RATE_COLUMNS).then(function (missing) {
        if (missing.length) {
          detail = 'column(s) not found: ' + missing.map(function (c) { return '"' + c + '"'; }).join(', ');
        }
        throw new Error('salesorderprod (SQL): ' + detail);
      });
    });
}

var units = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

function setBrief(id, text) {
  setText(id, text);
}

function renderFillRate(v) {
  setText('row3-kpi1-value', (v.rate * 100).toFixed(1) + '%');
  setBrief('row3-kpi1-note', v.ordered === 0
    ? 'No outbound units have been ordered ' + v.period + '.'
    : units.format(v.invoiced) + ' of the ' + units.format(v.ordered) + ' outbound units ordered ' + v.period + ' have been filled.');
}


var INVENTORY_COLUMNS = ['Inventory Value', 'Date'];
var INVENTORY_DATASET_ID = 'YOUR-DATASET-ID';

var datasetUpdatedCache = {};
function datasetUpdatedTime(id) {
  if (!datasetUpdatedCache[id]) {
    datasetUpdatedCache[id] = domo.get('/domo/datasources/v1/' + id).then(function (meta) {
      console.log('Dataset ' + id + ' metadata:', meta);
      var raw = meta && (meta.lastUpdated || meta.dataLastUpdated || meta.lastTouched || meta.updatedAt);
      if (raw == null) return null;
      var d = new Date(typeof raw === 'number' || /^\d+$/.test(String(raw)) ? Number(raw) : raw);
      return isNaN(d) ? null : d;
    }, function (err) {
      console.warn('Could not read when dataset ' + id + ' was last updated', err);
      return null;
    });
  }
  return datasetUpdatedCache[id];
}

function isoDate(d) {
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}

function loadInventoryValue(now, bu) {
  var today = isoDate(now);
  var tomorrow = isoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  var sql =
    'SELECT SUM(`Inventory Value`) AS `Inventory Value`, COUNT(*) AS `Rows`, MAX(`Date`) AS `Taken` ' +
    'FROM monthlyinventsnapshots ' +
    "WHERE `Date` >= '" + today + "' AND `Date` < '" + tomorrow + "' " +
    andClause(bu);
  return domo.post('/sql/v1/monthlyinventsnapshots', sql, { contentType: 'text/plain' })
    .then(function (res) {
      var r = ((res && res.rows) || [])[0] || [];
      console.log('Inventory value:', r);
      var result = { value: Number(r[0] || 0), rows: Number(r[1] || 0), date: now, taken: snapshotTime(r[2]) };
      return datasetUpdatedTime(INVENTORY_DATASET_ID).then(function (updated) {
        if (updated) result.taken = updated;
        return result;
      });
    }, function (err) {
      console.error('Inventory value SQL query failed', err);
      var detail = (err && (err.status || err.statusText || err.message)) || String(err);
      return missingColumns('monthlyinventsnapshots', INVENTORY_COLUMNS).then(function (missing) {
        if (missing.length) {
          detail = 'column(s) not found: ' + missing.map(function (c) { return '"' + c + '"'; }).join(', ');
        }
        throw new Error('monthlyinventsnapshots (SQL): ' + detail);
      });
    });
}

function snapshotTime(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'number') {
    var d = new Date(value);
    return isNaN(d) || (d.getHours() === 0 && d.getMinutes() === 0) ? null : d;
  }
  var m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!m || (m[4] === '00' && m[5] === '00')) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
}

function renderInventoryValue(v) {
  if (!v.rows) {
    setText('row3-kpi2-value', '—');
    setBrief('row3-kpi2-note', "Today's inventory snapshot hasn't loaded yet.");
    return;
  }
  setText('row3-kpi2-value', compactCents.format(v.value));
  var when = (v.taken || v.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  if (v.taken) when += ' at ' + v.taken.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  setBrief('row3-kpi2-note', 'Value of inventory based on landed cost as of ' + when + '.');
}


var PAST_DUE_COLUMNS = ['Sales Dollars Ordered', 'Header Requested Ship Date', 'Document Status', 'Line Status',
  'Order Class', 'Replenishment Status', 'Member Number'];

function loadPastDue(now, bu) {
  var today = isoDate(now);
  var sql =
    'SELECT SUM(`Sales Dollars Ordered`) AS `Past Due Sales Dollars`, COUNT(*) AS `Lines` ' +
    'FROM salesorderprod ' +
    "WHERE `Document Status` IN ('Confirmation') " +
    "AND `Line Status` IN ('Open Order') " +
    "AND `Order Class` IN ('Warehouse') " +
    "AND `Replenishment Status` IN ('Active', 'Active Not Replenished', 'Close Out', 'Watch') " +
    "AND `Header Requested Ship Date` < '" + today + "' " +
    'AND (`Member Number` IS NULL OR NOT (' +
      "UPPER(`Member Number`) LIKE 'SHW%' " +
      "OR UPPER(`Member Number`) LIKE 'REP%' " +
      "OR `Member Number` LIKE '0%' " +
      "OR UPPER(`Member Number`) LIKE 'MID%')) " +
    andClause(bu);
  return domo.post('/sql/v1/salesorderprod', sql, { contentType: 'text/plain' })
    .then(function (res) {
      var r = ((res && res.rows) || [])[0] || [];
      console.log('Past due open orders:', r);
      return { value: Number(r[0] || 0), lines: Number(r[1] || 0) };
    }, function (err) {
      console.error('Past due SQL query failed', err);
      var detail = (err && (err.status || err.statusText || err.message)) || String(err);
      return missingColumns('salesorderprod', PAST_DUE_COLUMNS).then(function (missing) {
        if (missing.length) {
          detail = 'column(s) not found: ' + missing.map(function (c) { return '"' + c + '"'; }).join(', ');
        }
        throw new Error('salesorderprod (SQL): ' + detail);
      });
    });
}

function renderPastDue(v) {
  setText('row3-kpi3-value', compactCents.format(v.value));
  setBrief('row3-kpi3-note', v.lines === 0
    ? 'No open warehouse orders are past the ship date the customer requested.'
    : units.format(v.lines) + ' open warehouse order line' + (v.lines === 1 ? ' is' : 's are') +
      ' past the ship date the customer requested.');
}

function errorMessage(err) {
  return err && err.message ? err.message : String(err);
}

var reportGen = 0;
var baseData = null;

function loadReport() {
  var now = new Date();
  var gen = ++reportGen;
  function live(fn) { return function (v) { if (gen === reportGen) return fn(v); }; }
  var cond = buClause(selectedUnits);
  var notFiltered = []; 

  setText('masthead-date', now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
  setUpdatedTime(now);

  var KPI_FIELDS = ['date', 'lineType', 'tyYtd', 'tyMtd', 'isBusinessDay', 'tmOrLm'];
  var CHART_FIELDS = ['date', 'lineType', 'tyYtd', 'lyYtd'];
  if (!baseData) {
    baseData = {
      prod: query('DailySalesRecapPROD', KPI_FIELDS),
      view: query('ViewABCDailySalesRecap', ['date', 'lineType']),
      chart: query('DailySalesRecapPROD', CHART_FIELDS),
      mtd: loadMtdSummary(now),
      ytd: loadYtdSummary()
    };
    baseData.ytd.then(function (rows) { setUnitOptions(rows || []); }, function () { setUnitOptions([]); });
  }

  var viewSrc = !cond ? Promise.resolve({ alias: 'ViewABCDailySalesRecap', bu: '' })
    : hasBusinessUnit('ViewABCDailySalesRecap').then(function (ok) {
      return { alias: ok ? 'ViewABCDailySalesRecap' : 'DailySalesRecapPROD', bu: cond };
    });

  var tasks = []; 
  function track(p) { tasks.push(p.then(null, function () {})); return p; }
  var prod = track(cond ? sqlGrouped('DailySalesRecapPROD', KPI_FIELDS, cond) : baseData.prod);
  var view = track(cond ? viewSrc.then(function (s) { return sqlGrouped(s.alias, ['date', 'lineType'], s.bu); }) : baseData.view);
  var chart = track(cond ? sqlGrouped('DailySalesRecapPROD', CHART_FIELDS, cond) : baseData.chart);

  Promise.all([prod, view, baseData.prod]).then(live(function (results) {
    var prodRows = results[0] || [];
    var viewRows = results[1] || [];
    var days = businessDays(results[2] || [], now); 
    var budget = budgetTotal(viewRows, now);
    renderPace('kpi1', {
      actual: actualSales(prodRows, now),
      forecast: forecastSales(prodRows, now, days),
      budget: budget,
      days: days
    }, 'month');
    scheduleAlign();
  })).catch(function (err) {
    if (gen !== reportGen) return;
    console.error('KPI 1 failed to load', err);
    setText('kpi1-actual', 'Unavailable');
    var statusBox = document.getElementById('kpi1-status-box');
    setText('kpi1-status', 'Data could not be loaded: ' + errorMessage(err));
    setBgColor(statusBox, RED_50);
    statusBox.style.color = RED_600;
    setText('kpi1-plan', '');
  });

  baseData.prod.then(live(function (prodRows) {
    renderKpi2(businessDays(prodRows || [], now));
    scheduleAlign();
  })).catch(live(function (err) {
    console.error('KPI 2 failed to load', err);
    setText('kpi2-completed', '—');
    setText('kpi2-pct', 'Data could not be loaded: ' + errorMessage(err));
  }));

  Promise.all([chart, baseData.prod]).then(live(function (results) {
    var v = ytdValues(results[0] || [], now);
    var yearDays = yearBusinessDays(results[1] || [], now); 
    renderPace('kpiy', {
      actual: v.actual,
      forecast: yearDays.completed > 0 ? (v.actual / yearDays.completed) * yearDays.total : 0,
      budget: v.budget,
      days: yearDays
    }, 'year');
    scheduleAlign();
  })).catch(live(function (err) {
    console.error('Year-to-Date Sales Pace failed to load', err);
    setText('kpiy-actual', 'Unavailable');
    var statusBox = document.getElementById('kpiy-status-box');
    setText('kpiy-status', 'Data could not be loaded: ' + errorMessage(err));
    setBgColor(statusBox, RED_50);
    statusBox.style.color = RED_600;
    setText('kpiy-plan', '');
  }));

  baseData.mtd.then(live(function (rows) {
    renderMtdTable(rows || []);
    scheduleAlign();
  })).catch(live(function (err) {
    console.error('MTD Sales, Budget, & Margin failed to load', err);
    setText('r2-left-table', 'Data could not be loaded: ' + errorMessage(err));
  }));

  baseData.ytd.then(live(function (rows) {
    renderYtdTable(rows || []);
    scheduleAlign();
  })).catch(live(function (err) {
    console.error('YTD Sales, Budget, & Margin failed to load', err);
    setText('r2-right-table', 'Data could not be loaded: ' + errorMessage(err));
  }));

  var thisMonth = monthStart(now, 0);
  track(viewSrc.then(function (src) { return loadDaily(thisMonth, src); })).then(live(function (rows) {
    renderDailyTable(dailySummary(rows || [], thisMonth), 'row2-daily-body', 'No sales yet this month.');
    scheduleAlign();
  })).catch(live(function (err) {
    console.error('Order Class by Day failed to load', err);
    setText('row2-daily-body', 'Data could not be loaded: ' + errorMessage(err));
  }));

  var lastMonth = monthStart(now, -1);
  setText('row5-lastmonth-kicker', 'Last Month · ' + MONTH_NAMES[lastMonth.getMonth()] + ' ' + lastMonth.getFullYear());
  track(viewSrc.then(function (src) { return loadDaily(lastMonth, src); })).then(live(function (rows) {
    renderDailyTable(dailySummary(rows || [], lastMonth), 'row5-lastmonth-body', 'No sales found for last month.');
    scheduleAlign();
  })).catch(live(function (err) {
    console.error('Last Month Order Class by Day failed to load', err);
    setText('row5-lastmonth-body', 'Data could not be loaded: ' + errorMessage(err));
  }));

  function brief(n, alias, name, load, render) {
    var check = scopeFor(alias, cond);
    return check.then(function (c) {
      if (c === null) notFiltered.push(name);
      return load(c || '').then(function (v) { return { v: v, unfiltered: c === null }; });
    }).then(live(function (r) {
      render(r.v);
      if (r.unfiltered) addScopeNote('row3-kpi' + n + '-note', 'All business units: this data isn’t split by business unit.');
      scheduleAlign(); 
    })).catch(live(function (err) {
      console.error(name + ' failed to load', err);
      setText('row3-kpi' + n + '-value', '—');
      setText('row3-kpi' + n + '-note', 'Data could not be loaded: ' + errorMessage(err));
    }));
  }
  var briefs = [
    brief(1, 'salesorderprod', 'Outbound Fill Rate', function (c) { return loadFillRate(now, c); }, renderFillRate),
    brief(2, 'monthlyinventsnapshots', 'Inventory Value', function (c) { return loadInventoryValue(now, c); }, renderInventoryValue),
    brief(3, 'salesorderprod', 'Past-Due Open Orders', function (c) { return loadPastDue(now, c); }, renderPastDue)
  ];

  track(loadRow4(now, cond)).then(live(function (rows) {
    renderRow4Chart(row4Summary(rows || [], now));
  })).catch(live(function (err) {
    console.error('Row 4 failed to load', err);
    setText('r4-chart', 'Data could not be loaded: ' + errorMessage(err));
  }));

  setFilterBanner(selectedUnits, null);
  setBusy(true);
  var settled = [Promise.all(tasks.concat(briefs, [baseData.mtd.then(null, function () {}), baseData.ytd.then(null, function () {})]))
    .then(live(function () { setBusy(false); }))];
  if (cond) {
    settled.push(Promise.all(briefs.concat([viewSrc])).then(live(function () {
      setFilterBanner(selectedUnits, notFiltered);
    })));
  }
  currentLoad = Promise.all(settled).then(function () {
    return new Promise(function (resolve) { setTimeout(resolve, 100); });
  });
}

var currentLoad = Promise.resolve();

function reportReady() {
  var gen = reportGen;
  return currentLoad.then(function () {
    if (gen !== reportGen) return reportReady();
  });
}

function addScopeNote(id, text) {
  var node = document.getElementById(id);
  if (!node) return;
  var note = document.createElement('div');
  note.setAttribute('style', 'font-family:' + LABEL_FONT + ';font-size:12px;line-height:17px;color:' + INK3 + ';padding-top:4px;');
  note.textContent = text;
  node.appendChild(note);
}

function setFilterBanner(units, notFiltered) {
  var row = document.getElementById('filter-banner-row');
  var text = document.getElementById('filter-banner');
  if (!row || !text) return;
  if (!units) { row.style.display = 'none'; text.textContent = ''; return; }
  row.style.display = '';
  text.textContent = '';
  var label = document.createElement('span');
  label.setAttribute('style', 'font-family:' + LABEL_FONT + ';font-size:11px;font-weight:800;letter-spacing:0.05em;text-transform:uppercase;color:' + NAVY_700 + ';');
  label.textContent = 'Business units: ';
  text.appendChild(label);
  text.appendChild(document.createTextNode(units.join(', ')));
  if (notFiltered && notFiltered.length) {
    var note = document.createElement('div');
    note.setAttribute('style', 'font-size:12.5px;color:' + INK3 + ';padding-top:2px;');
    note.textContent = 'Shown for all business units (data not split by unit): ' + notFiltered.join(', ') + '. Business Days is always company-wide.';
    text.appendChild(note);
  }
  scheduleAlign();
}


var PRINT_LAYOUTS = {
  portrait:  { width: 1200, printable: (8.5 - 0.8) * 96 },
  landscape: { width: 1500, printable: (11 - 0.8) * 96 }
};

function setPageStyle(orientation) {
  var el = document.getElementById('print-page-style');
  if (!el) {
    el = document.createElement('style');
    el.id = 'print-page-style';
    document.head.appendChild(el);
  }
  el.textContent = '@page { ' + (orientation ? 'size: letter ' + orientation + '; ' : '') + 'margin: 0.4in; }';
}

function printReport(orientation) {
  var layout = PRINT_LAYOUTS[orientation || 'portrait'];
  var paper = document.getElementById('report-paper');
  if (!paper) { window.print(); return; }
  setPageStyle(orientation);
  document.body.classList.remove('mobile-view'); 
  paper.style.width = layout.width + 'px';
  alignRow1(); 
  document.body.style.zoom = String(Math.min(1, layout.printable / layout.width));

  var restored = false;
  function restore() {
    if (restored) return;
    restored = true;
    window.removeEventListener('afterprint', restore);
    document.body.style.zoom = '';
    syncLayoutClass();
    paper.style.width = screenPaperWidth();
    setPageStyle(null);
    scheduleAlign();
  }
  window.addEventListener('afterprint', restore);
  window.print();
}

var PDF_LIBS = [
  'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
];
var pdfLibsPromise = null;

function loadScript(src) {
  return new Promise(function (resolve, reject) {
    var s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = resolve;
    s.onerror = function () { reject(new Error('Could not load ' + src)); };
    document.head.appendChild(s);
  });
}

function loadPdfLibs() {
  if (!pdfLibsPromise) {
    pdfLibsPromise = Promise.all(PDF_LIBS.map(loadScript)).then(function () {
      if (!window.html2canvas || !window.jspdf) throw new Error('PDF libraries did not load');
    });
    pdfLibsPromise.catch(function () { pdfLibsPromise = null; }); 
  }
  return pdfLibsPromise;
}

function zoomToTransform(root) {
  var undo = [];
  Array.prototype.forEach.call(root.querySelectorAll('table'), function (t) {
    var z = parseFloat(t.style.zoom);
    if (!z || z === 1) return;
    var host = t.parentNode;
    undo.push({ t: t, host: host, zoom: t.style.zoom, width: t.style.width, transform: t.style.transform,
      origin: t.style.transformOrigin, hostW: host.style.width, hostH: host.style.height, hostO: host.style.overflow });
    var fixed = t.style.tableLayout === 'fixed';
    var hostW = host.clientWidth;
    t.style.zoom = '';
    if (fixed) t.style.width = (hostW / z) + 'px'; 
    t.style.transformOrigin = '0 0';
    t.style.transform = 'scale(' + z + ')';
    host.style.width = (fixed ? hostW : t.offsetWidth * z) + 'px';
    host.style.height = (t.offsetHeight * z) + 'px';
    host.style.overflow = 'hidden';
  });
  return function () {
    undo.forEach(function (u) {
      u.t.style.zoom = u.zoom;
      u.t.style.width = u.width;
      u.t.style.transform = u.transform;
      u.t.style.transformOrigin = u.origin;
      u.host.style.width = u.hostW;
      u.host.style.height = u.hostH;
      u.host.style.overflow = u.hostO;
    });
  };
}

var PAGE_PT = { portrait: { w: 612, h: 792 }, landscape: { w: 792, h: 612 } };
var PAGE_MARGIN_PT = 0.4 * 72;

function capturePages(orientation) {
  var layout = PRINT_LAYOUTS[orientation];
  var paper = document.getElementById('report-paper');
  showToolbarRow(false);
  document.body.classList.remove('mobile-view'); 
  paper.style.width = layout.width + 'px';
  alignRow1();
  alignRow1();

  var top = paper.getBoundingClientRect().top;
  function box(el) {
    var r = el.getBoundingClientRect();
    return { top: r.top - top, bottom: r.bottom - top };
  }

  var DATA_TABLE_HOSTS = ['r2-left-table', 'r2-right-table',
    'row2-daily-body', 'row5-lastmonth-body'];
  var tbody = paper.tBodies[0] || paper;
  var atomic = [], candidates = [];
  Array.prototype.forEach.call(tbody.rows, function (section) {
    var s = box(section);
    candidates.push(s.bottom);
    var tables = DATA_TABLE_HOSTS.map(function (id) {
      var host = document.getElementById(id);
      return host && section.contains(host) ? host.querySelector('table') : null;
    }).filter(Boolean);
    if (!tables.length) { atomic.push(s); return; }
    tables.forEach(function (t) {
      var rows = t.rows;
      if (!rows.length) return;
      atomic.push({ top: s.top, bottom: box(rows[Math.min(2, rows.length - 1)]).bottom }); 
      Array.prototype.forEach.call(rows, function (tr) {
        var b = box(tr);
        atomic.push(b);
        candidates.push(b.bottom);
      });
    });
  });
  function canBreakAt(y) {
    for (var i = 0; i < atomic.length; i++) {
      if (atomic[i].top < y - 0.5 && atomic[i].bottom > y + 0.5) return false;
    }
    return true;
  }
  candidates = candidates.filter(canBreakAt).sort(function (a, b) { return a - b; });

  var cssW = paper.offsetWidth, cssH = paper.offsetHeight;
  var SCALE = 2; 

  var undoZoom = zoomToTransform(paper);
  capturing = true;
  function finish() {
    undoZoom();
    showToolbarRow(true);
    syncLayoutClass(); 
    capturing = false;
    if (alignDeferred) { alignDeferred = false; scheduleAlign(); }
  }
  return window.html2canvas(paper, {
    scale: SCALE, backgroundColor: PAGE_BG, useCORS: true, logging: false,
    windowWidth: Math.max(document.documentElement.clientWidth, cssW + 40),
    onclone: function (doc) {
      var copy = doc.getElementById('report-paper');
      if (copy) copy.style.width = cssW + 'px';
    }
  }).then(function (canvas) {
    finish();
    return canvas;
  }, function (err) {
    finish();
    throw err;
  }).then(function (canvas) {
    var margin = PAGE_MARGIN_PT;
    var printW = PAGE_PT[orientation].w - 2 * margin, printH = PAGE_PT[orientation].h - 2 * margin;
    var ptPerPx = printW / cssW;         
    var pageCss = printH / ptPerPx - 1;  
    var pages = [];

    var start = 0;
    while (start < cssH - 1) {
      var limit = start + pageCss;
      var end = limit >= cssH ? cssH : 0;
      if (!end) {
        candidates.forEach(function (b) { if (b > start + 1 && b <= limit) end = b; });
        if (!end) end = limit;
      }
      var slice = document.createElement('canvas');
      slice.width = canvas.width;
      slice.height = Math.max(1, Math.round((end - start) * SCALE));
      var ctx = slice.getContext('2d');
      ctx.fillStyle = PAGE_BG;
      ctx.fillRect(0, 0, slice.width, slice.height);
      ctx.drawImage(canvas, 0, Math.round(start * SCALE), canvas.width, slice.height, 0, 0, slice.width, slice.height);
      pages.push({ url: slice.toDataURL('image/jpeg', 0.92), hPt: (end - start) * ptPerPx });
      start = end;
    }
    return { pages: pages, printW: printW, margin: margin };
  });
}

function buildPdf(orientation) {
  return capturePages(orientation).then(function (cap) {
    var pdf = new window.jspdf.jsPDF({ orientation: orientation, unit: 'pt', format: 'letter' });
    cap.pages.forEach(function (p, i) {
      if (i) pdf.addPage('letter', orientation);
      pdf.addImage(p.url, 'JPEG', cap.margin, cap.margin, cap.printW, p.hPt);
    });
    return pdf;
  });
}

function printPages(orientation, button) {
  var paper = document.getElementById('report-paper');
  var label = button ? button.textContent : '';
  if (button) { button.disabled = true; button.textContent = 'Preparing…'; }
  function done() {
    if (paper) paper.style.width = screenPaperWidth();
    scheduleAlign();
    if (button) { button.disabled = false; button.textContent = label; }
  }
  return loadPdfLibs()
    .then(reportReady) 
    .then(function () { return document.fonts && document.fonts.ready; })
    .then(function () { return capturePages(orientation); })
    .then(function (cap) {
      done();
      var holder = document.getElementById('print-pages');
      if (!holder) {
        holder = document.createElement('div');
        holder.id = 'print-pages';
        document.body.appendChild(holder);
      }
      holder.textContent = '';
      var loads = cap.pages.map(function (p) {
        var img = document.createElement('img');
        img.alt = '';
        holder.appendChild(img);
        return new Promise(function (resolve) { img.onload = img.onerror = resolve; img.src = p.url; });
      });
      return Promise.all(loads).then(function () {
        setPageStyle(orientation);
        document.body.classList.add('print-images');
        var cleaned = false;
        function cleanup() {
          if (cleaned) return;
          cleaned = true;
          window.removeEventListener('afterprint', cleanup);
          document.body.classList.remove('print-images');
          holder.textContent = '';
          setPageStyle(null);
        }
        window.addEventListener('afterprint', cleanup);
        window.print();
        setTimeout(function () {
          document.addEventListener('pointerdown', cleanup, { once: true });
          document.addEventListener('keydown', cleanup, { once: true });
        }, 0);
      });
    })
    .catch(function (err) {
      console.error('Image print failed; printing the page directly instead', err);
      done();
      printReport(orientation);
    });
}

function pdfFileName(orientation) {
  var d = new Date();
  var scope = '';
  if (selectedUnits) {
    scope = selectedUnits.length <= 3 ? selectedUnits.join(', ') : selectedUnits.length + ' business units';
    scope = ' - ' + scope.replace(/[\\\/:*?"<>|]+/g, '-').slice(0, 80); 
  }
  return 'Daily Sales Report ' + d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
    scope + ' (' + orientation + ').pdf';
}

function exportPdf(orientation, button) {
  var paper = document.getElementById('report-paper');
  var label = button ? button.textContent : '';
  if (button) { button.disabled = true; button.textContent = 'Preparing PDF…'; }
  function done() {
    if (paper) paper.style.width = screenPaperWidth();
    scheduleAlign();
    if (button) { button.disabled = false; button.textContent = label; }
  }
  return loadPdfLibs()
    .then(reportReady) 
    .then(function () { return document.fonts && document.fonts.ready; }) 
    .then(function () { return buildPdf(orientation); })
    .then(function (pdf) { pdf.save(pdfFileName(orientation)); done(); })
    .catch(function (err) {
      console.error('PDF export failed; opening the print window instead', err);
      done();
      printReport(orientation);
    });
}


var updatedText = '';

function setUpdatedTime(now) {
  updatedText = 'Updated ' + now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function setBusy(busy) {
  var node = document.getElementById('report-updated');
  if (!node) return;
  if (busy) {
    node.setAttribute('data-busy', '1');
    node.textContent = 'Updating…';
  } else {
    node.removeAttribute('data-busy');
    node.textContent = ''; 
  }
}

var allUnits = null;      
var renderUnitList = null; 
var resetFilters = null;   
var resetButton = null;    

var EMAIL_WIDTH = 1100;
var emailView = false;

var MOBILE_WIDTH = 390;

function onPhone() {
  var narrow = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
  var uaMobile = (navigator.userAgentData && navigator.userAgentData.mobile) ||
    /Mobi|Android|iPhone|iPod/i.test(navigator.userAgent || '');
  return !!(narrow || uaMobile);
}
var PHONE = onPhone();
var mobileView = PHONE;

function screenPaperWidth() {
  if (emailView) return EMAIL_WIDTH + 'px';
  if (mobileView) return PHONE ? '100%' : MOBILE_WIDTH + 'px';
  return '100%';
}

function isMobile() { return document.body.classList.contains('mobile-view'); }

function syncLayoutClass() {
  document.body.classList.toggle('mobile-view', mobileView && !emailView);
}

function setMobileView(on) {
  mobileView = on;
  syncLayoutClass();
  var paper = document.getElementById('report-paper');
  if (paper) {
    paper.style.width = screenPaperWidth();
    paper.style.maxWidth = '100%';
  }
  Array.prototype.forEach.call(document.querySelectorAll('.view-toggle button'), function (b) {
    b.setAttribute('aria-pressed', String((b.getAttribute('data-view') === 'mobile') === on));
  });
  scheduleAlign(); 
}

function buildViewToggle() {
  var desc = document.getElementById('hdr-desc');
  if (!desc || document.getElementById('view-toggle-cell')) return;
  var td = document.createElement('td');
  td.id = 'view-toggle-cell';
  td.className = 'hdr-toggle';
  td.setAttribute('valign', 'middle');
  var group = document.createElement('div');
  group.className = 'view-toggle';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Layout');
  var ICONS = {
    desktop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
    mobile: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/></svg>'
  };
  [['desktop', 'Desktop'], ['mobile', 'Mobile']].forEach(function (o) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('data-view', o[0]);
    b.setAttribute('aria-pressed', String((o[0] === 'mobile') === mobileView));
    b.title = o[0] === 'mobile' ? 'Preview the report on a phone' : 'Full-width report';
    b.innerHTML = ICONS[o[0]] + '<span>' + o[1] + '</span>';
    b.addEventListener('click', function () { setMobileView(o[0] === 'mobile'); });
    group.appendChild(b);
  });
  td.appendChild(group);
  desc.parentNode.appendChild(td);
  var stripe = document.getElementById('hdr-stripe');
  if (stripe) stripe.setAttribute('colspan', '3');
}

function setEmailView(on, button) {
  emailView = on;
  document.body.classList.toggle('email-view', on);
  syncLayoutClass();
  var paper = document.getElementById('report-paper');
  if (paper) {
    paper.style.width = screenPaperWidth();
    paper.style.maxWidth = '100%';
  }
  if (button) {
    button.textContent = on ? 'Exit Email View' : 'Email View';
    button.setAttribute('aria-pressed', String(on));
  }
  scheduleAlign(); 
}

function setUnitOptions(rows) {
  var seen = {};
  rows.forEach(function (r) {
    if (r.tySales || r.budget || r.lySales || r.tyMargin || r.budSales || r.budMargin || r.lyMargin) seen[r.unit] = true;
  });
  allUnits = Object.keys(seen).sort(function (a, b) { return a.localeCompare(b); });
  if (renderUnitList) renderUnitList();
}

function filterButtonLabel() {
  if (!selectedUnits) return 'Business Unit: All ▾';
  if (selectedUnits.length === 1) return 'Business Unit: ' + selectedUnits[0] + ' ▾';
  return 'Business Units: ' + selectedUnits.length + ' selected ▾';
}

function makeButton(text, className) {
  var b = document.createElement('button');
  b.type = 'button';
  b.className = className || 'report-btn';
  b.textContent = text;
  return b;
}

function dropdown(wrap, button, panel, onOpen) {
  button.setAttribute('aria-expanded', 'false');
  panel.hidden = true;
  function open() {
    if (onOpen) onOpen();
    panel.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    var first = panel.querySelector('button, input');
    if (first) first.focus();
  }
  function close() {
    panel.hidden = true;
    button.setAttribute('aria-expanded', 'false');
  }
  button.addEventListener('click', function () { if (panel.hidden) open(); else close(); });
  document.addEventListener('click', function (e) {
    if (!panel.hidden && !wrap.contains(e.target)) close();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) { close(); button.focus(); }
  });
  return { open: open, close: close };
}

function buildFilter() {
  var wrap = document.createElement('div');
  wrap.className = 'report-filter';
  var button = makeButton(filterButtonLabel());
  button.setAttribute('aria-haspopup', 'dialog');
  button.title = 'Filter the report by business unit';

  var panel = document.createElement('div');
  panel.className = 'report-filter-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Filter by business unit');
  var list = document.createElement('div');
  list.className = 'report-filter-list';
  var actions = document.createElement('div');
  actions.className = 'report-filter-actions';
  var clearBtn = makeButton('Show all', 'report-btn small');
  var applyBtn = makeButton('Apply', 'report-btn small primary');
  actions.appendChild(clearBtn);
  actions.appendChild(applyBtn);
  panel.appendChild(list);
  panel.appendChild(actions);

  var draft = {}; 

  function checkedUnits() {
    return (allUnits || []).filter(function (u) { return draft[u]; });
  }
  function syncControls() {
    var n = checkedUnits().length, total = (allUnits || []).length;
    var all = list.querySelector('input[data-all]');
    if (all) {
      all.checked = total > 0 && n === total;
      all.indeterminate = n > 0 && n < total;
    }
    applyBtn.disabled = n === 0;
    applyBtn.title = n === 0 ? 'Select at least one business unit' : '';
  }
  function checkbox(text, checked, onChange, isAll) {
    var label = document.createElement('label');
    if (isAll) label.className = 'all';
    var input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = checked;
    if (isAll) input.setAttribute('data-all', '1');
    input.addEventListener('change', function () { onChange(input.checked); });
    label.appendChild(input);
    label.appendChild(document.createTextNode(text));
    list.appendChild(label);
    return input;
  }

  renderUnitList = function () {
    list.textContent = '';
    if (!allUnits) {
      var wait = document.createElement('div');
      wait.className = 'report-filter-empty';
      wait.textContent = 'Loading business units…';
      list.appendChild(wait);
      applyBtn.disabled = true;
      return;
    }
    if (!allUnits.length) {
      var none = document.createElement('div');
      none.className = 'report-filter-empty';
      none.textContent = 'No business units could be loaded.';
      list.appendChild(none);
      applyBtn.disabled = true;
      return;
    }
    var boxes = [];
    checkbox('All business units', false, function (on) {
      allUnits.forEach(function (u) { draft[u] = on; });
      boxes.forEach(function (b) { b.checked = on; });
      syncControls();
    }, true);
    allUnits.forEach(function (u) {
      boxes.push(checkbox(u, !!draft[u], function (on) { draft[u] = on; syncControls(); }));
    });
    syncControls();
  };

  var dd = dropdown(wrap, button, panel, function () {
    draft = {};
    (allUnits || []).forEach(function (u) { draft[u] = !selectedUnits || selectedUnits.indexOf(u) >= 0; });
    renderUnitList();
  });

  function apply(units) {
    var was = selectedUnits;
    selectedUnits = units && allUnits && units.length && units.length < allUnits.length ? units : null;
    button.textContent = filterButtonLabel();
    button.classList.toggle('is-filtered', !!selectedUnits);
    if (resetButton) resetButton.disabled = !selectedUnits;
    dd.close();
    button.focus();
    if (!was && !selectedUnits) return;
    loadReport();
  }
  applyBtn.addEventListener('click', function () { apply(checkedUnits()); });
  clearBtn.addEventListener('click', function () { apply(null); });
  resetFilters = function () { apply(null); };

  wrap.appendChild(button);
  wrap.appendChild(panel);
  return wrap;
}

function savedOrientation() {
  try { return localStorage.getItem('dsr-orientation') === 'landscape' ? 'landscape' : 'portrait'; } catch (e) { return 'portrait'; }
}

function buildExport() {
  var wrap = document.createElement('div');
  wrap.className = 'report-export';
  var button = makeButton('Export ▾', 'report-btn primary');
  button.setAttribute('aria-haspopup', 'menu');

  var menu = document.createElement('div');
  menu.className = 'report-menu';
  menu.setAttribute('role', 'menu');

  var orientation = savedOrientation();
  var groupLabel = document.createElement('div');
  groupLabel.className = 'group-label';
  groupLabel.textContent = 'Page orientation';
  menu.appendChild(groupLabel);
  var orient = document.createElement('div');
  orient.className = 'orient';
  orient.setAttribute('role', 'group');
  var choices = [['portrait', 'Portrait'], ['landscape', 'Landscape']].map(function (o) {
    var b = makeButton(o[1], '');
    b.setAttribute('role', 'menuitemradio');
    b.setAttribute('data-value', o[0]);
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      orientation = o[0];
      try { localStorage.setItem('dsr-orientation', orientation); } catch (err) {  }
      sync();
    });
    orient.appendChild(b);
    return b;
  });
  function sync() {
    choices.forEach(function (b) { b.setAttribute('aria-checked', String(b.getAttribute('data-value') === orientation)); });
  }
  sync();
  menu.appendChild(orient);

  var dd = dropdown(wrap, button, menu);
  [['Download PDF', function () { exportPdf(orientation, button); }],
    ['Print', function () { printPages(orientation, button); }]].forEach(function (a) {
    var item = makeButton(a[0], '');
    item.setAttribute('role', 'menuitem');
    item.addEventListener('click', function () { dd.close(); a[1](); });
    menu.appendChild(item);
  });
  var note = document.createElement('div');
  note.className = 'note';
  note.textContent = 'Letter paper. Includes the business-unit filter, if one is on.';
  menu.appendChild(note);

  wrap.appendChild(button);
  wrap.appendChild(menu);
  return wrap;
}

function showToolbarRow(show) {
  var row = document.getElementById('report-toolbar-row');
  if (row) row.style.display = show ? '' : 'none';
  var toggle = document.getElementById('view-toggle-cell'); 
  if (toggle) toggle.style.display = show ? '' : 'none';
}

function buildToolbar() {
  var paper = document.getElementById('report-paper');
  var titleRow = document.getElementById('hdr-title-row');
  if (!paper || !titleRow || document.getElementById('report-toolbar')) return;

  var row = document.createElement('tr');
  row.id = 'report-toolbar-row';
  row.className = 'report-toolbar-row';
  var td = document.createElement('td');
  td.className = 'report-toolbar-cell';
  row.appendChild(td);

  var bar = document.createElement('div');
  bar.id = 'report-toolbar';
  bar.className = 'report-toolbar';
  td.appendChild(bar);

  var nav = document.createElement('nav');
  nav.className = 'report-nav';
  nav.setAttribute('aria-label', 'Report sections');
  var navLabel = document.createElement('span');
  navLabel.className = 'report-nav-label';
  navLabel.textContent = 'Jump to';
  nav.appendChild(navLabel);
  [['sec-performance', 'Performance'], ['sec-monthly', 'By Month'], ['sec-mtd', 'MTD by BU'],
    ['sec-ytd', 'YTD by BU'], ['sec-daily', 'By Day']].forEach(function (s) {
    if (!document.getElementById(s[0])) return;
    var a = document.createElement('a');
    a.href = '#' + s[0];
    a.textContent = s[1];
    a.addEventListener('click', function (e) {
      var target = document.getElementById(s[0]);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    nav.appendChild(a);
  });

  var left = document.createElement('div');
  left.className = 'report-left';
  left.appendChild(buildFilter());
  left.appendChild(nav);

  var updated = document.createElement('span');
  updated.id = 'report-updated';
  updated.className = 'report-updated';
  updated.setAttribute('aria-live', 'polite');

  var actions = document.createElement('div');
  actions.className = 'report-actions';
  actions.appendChild(updated);
  resetButton = makeButton('Reset Filters');
  resetButton.title = 'Clear all filters and show every business unit';
  resetButton.disabled = !selectedUnits;
  resetButton.addEventListener('click', function () { if (resetFilters) resetFilters(); });
  actions.appendChild(resetButton);

  actions.appendChild(buildExport());

  var emailBtn = makeButton('Email View');
  emailBtn.setAttribute('aria-pressed', 'false');
  emailBtn.title = 'Preview the report as it appears in an email';
  emailBtn.addEventListener('click', function () { setEmailView(!emailView, emailBtn); });
  actions.appendChild(emailBtn);

  bar.appendChild(left);
  bar.appendChild(actions);
  titleRow.parentNode.insertBefore(row, titleRow.nextSibling);

  if (!PHONE) setEmailView(true, emailBtn);
}

buildToolbar();
buildViewToggle();
if (PHONE) {
  document.body.classList.add('on-phone'); 
  setMobileView(true);
}
scheduleAlign();
loadReport();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleAlign);
