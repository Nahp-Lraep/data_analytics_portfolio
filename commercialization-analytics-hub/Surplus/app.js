var LANDING_URL = '../index.html';
var SURPLUS_REPORTS = window.SURPLUS_REPORTS || [];

var SURPLUS_GLANCE = {
  cards: [
    { label: 'Transitioning $', icon: 'swap', focus: 'trans', dataset: 'surplusinvent', sum: '`Transition Dollars`', bullets: [
      'Is an "Old" item on the Transition Items List',
      'Items in Closeout or Discontinued Status with inventory at the main DC',
      'The new replacement item is not yet available or was received less than 6 months ago'
    ] },
    { label: 'Active/Overstock Dollars $', icon: 'box', focus: 'active', dataset: 'surplusinvent', sum: '`Active / Overstock Dollars`', bullets: [
      'Active items with between 1-2 years of supply',
      'First received date is at least 1 year ago',
      'Items with approved purchases of extra inventory: T-Shirt Bags'
    ] },
    { label: 'New Discontinued $', icon: 'tag', focus: 'newdisc', dataset: 'surplusinvent', sum: '`New Discontinued Dollars`', bullets: [
      'Items in Closeout or Discontinued status with inventory at the main DC',
      'It also must have been moved to closeout status less than 6 months ago',
      'Is not on the Transition Items List as an "Old" item',
      'Includes all inventory'
    ] },
    { label: 'Dead Stock $', icon: 'clock', accent: true, focus: 'deadstock', dataset: 'surplusinvent', sum: '`Total Dead Stock Dollars`',
      where: ["(CASE WHEN `WH Member Price` IS NULL OR `WH Member Price` = 0 THEN 'Remove' ELSE 'Keep' END) = 'Keep'"], bullets: [
      '**Discontinued Dead Stock** - marked as closeout over 6 months ago',
      '**Transition Dead Stock** - the replacement item was received over 6 months ago',
      '**Active Dead Stock** - active items with 2+ years of supply',
      'Note that all items with 2+ years of supply are included in Dead Stock.'
    ] }
  ],
  table: { title: 'Total Surplus w/ Dead Stock Dollars' }
};

var SURPLUS_DRILL = {
  dataset: 'surplusinvent',
  date: { column: 'Forecast Date', range: 'All Time' },
  where: [
    "`Business Unit` IS NOT NULL AND TRIM(`Business Unit`) <> '' AND `Business Unit` NOT IN ('Farm & Agriculture', 'Pet Supplies')",
    "(CASE WHEN `WH Member Price` IS NULL OR `WH Member Price` = 0 THEN 'Remove' ELSE 'Keep' END) = 'Keep'"
  ],
  fields: {
    bu:      { label: 'Business Unit', names: ['Business Unit'] },
    program: { label: 'Program Name', names: ['Program Name', 'Program'] },
    item:    { label: 'ABC Item ID', names: ['ABC Item ID', 'Item ID', 'ABC Item Number', 'Item Number'] },
    count:   { label: 'Count of ABC Item ID', names: ['Count of ABC Item ID'] },
    desc:    { label: 'Item Description', names: ['Item Description', 'Item Name', 'Description'] },
    trans:   { label: 'Transition $', names: ['Transition Dollars', 'Transition $'] },
    active:  { label: 'Active / Overstock $', names: ['Active / Overstock Dollars', 'Active/Overstock Dollars', 'Active Overstock Dollars'] },
    newdisc: { label: 'New Discontinued $', names: ['New Discontinued Dollars', 'New Discontinued $'] },
    deadstock:  { label: 'Total Dead Stock $', names: ['Total Dead Stock Dollars', 'Dead Stock Dollars'] },
    onhand:  { label: 'On Hand Inventory $', names: ['On Hand Inventory Dollars', 'On Hand Inventory $', 'On Hand Inventory', 'On Hand Dollars', 'WH On Hand Dollars', 'Inventory Dollars', 'Inventory Value', 'On Hand Value'] },
    repl:    { label: 'Replenishment Status', names: ['Replenishment Status', 'Replen Status'] },
    bucket:  { label: 'Bucket Name', names: ['Bucket Name', 'Bucket'] },
    cost:    { label: 'WH Landed Cost', names: ['WH Landed Cost', 'Landed Cost'] },
    price:   { label: 'WH Member Price', names: ['WH Member Price', 'Member Price'] },
    units:   { label: 'Surplus Units', names: ['Total Bucket Units'] },
    surplus: { label: 'Surplus $', names: ['Total Bucket Dollars'] },
    l12:      { label: 'Last 12 Mth Sales Units - not including Surplus', names: ['Sum of Last 12 Months Sales Units'] },
    next12:   { label: 'Sum of Next 12 Months Forecast Units', names: ['Next 12 Months Forecast Units',
      'Sum of Next 12 Months Forecast Units', 'Next 12 Month Forecast Units', 'Next 12 Mth Forecast Units',
      'Next 12 Months Forecast', 'Next 12 Months Fcst Units'] },
    maxsf:    { label: 'Max of 12 Mth Sales or Fcst', names: ['Max of 2'] },
    avunits:  { label: 'Available On Hand Units', names: ['Available On Hand Units All Time'] },
    avdol:    { label: 'Available On Hand Dollars', names: ['Available On Hand Inventory Dollars All Time'] },
    invopen:  { label: 'Total Surplus Invoiced/Open Units', names: ['Total Surplus 2026 Units'] },
    bunits:   { label: 'Bucket Units', names: ['Total Bucket Units'] },
    bdol:     { label: 'Bucket Dollars', names: ['Total Bucket Dollars'] }
  }
};

var C_NAVY = '#14284b', C_RED = '#e31e24', C_SKY = '#c3e3eb', C_CHAR = '#36393d', C_WHITE = '#ffffff';
var EMBLEMS = {
  swap:
    '<rect x="6" y="30" width="20" height="18" rx="2" fill="' + C_NAVY + '" fill-opacity=".55"/>' +
    '<rect x="38" y="16" width="20" height="18" rx="2" fill="' + C_RED + '"/>' +
    '<rect x="44" y="16" width="8" height="6" fill="' + C_WHITE + '" fill-opacity=".85"/>' +
    '<path d="M12 24c2-10 12-15 22-12" fill="none" stroke="' + C_NAVY + '" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M30 7l5 5-6 3" fill="none" stroke="' + C_NAVY + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M52 40c-2 10-12 15-22 12" fill="none" stroke="' + C_RED + '" stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M34 57l-5-5 6-3" fill="none" stroke="' + C_RED + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  clock:
    '<rect x="6" y="26" width="30" height="28" rx="3" fill="' + C_NAVY + '"/>' +
    '<rect x="17" y="26" width="8" height="9" fill="' + C_SKY + '"/>' +
    '<circle cx="44" cy="22" r="14" fill="' + C_WHITE + '" stroke="' + C_RED + '" stroke-width="4"/>' +
    '<path d="M44 14v9l6 4" fill="none" stroke="' + C_RED + '" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<rect x="4" y="56" width="40" height="4" rx="2" fill="' + C_CHAR + '"/>',
  box:
    '<rect x="21" y="12" width="22" height="19" rx="2" fill="' + C_RED + '"/>' +
    '<rect x="29" y="12" width="6" height="7" fill="' + C_WHITE + '" fill-opacity=".85"/>' +
    '<rect x="8" y="33" width="22" height="19" rx="2" fill="' + C_NAVY + '"/>' +
    '<rect x="16" y="33" width="6" height="7" fill="' + C_SKY + '"/>' +
    '<rect x="34" y="33" width="22" height="19" rx="2" fill="' + C_CHAR + '"/>' +
    '<rect x="42" y="33" width="6" height="7" fill="' + C_SKY + '"/>' +
    '<rect x="5" y="54" width="54" height="4" rx="2" fill="' + C_NAVY + '"/>' +
    '<path d="M48 10a8 8 0 0 1 7 9" fill="none" stroke="' + C_NAVY + '" stroke-width="2.5" stroke-linecap="round"/>' +
    '<path d="M52 18l3 4 3-4" fill="none" stroke="' + C_NAVY + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
  users:
    '<circle cx="14" cy="24" r="5.5" fill="' + C_NAVY + '" fill-opacity=".55"/>' +
    '<path d="M4 44c0-10 20-10 20 0z" fill="' + C_NAVY + '" fill-opacity=".55"/>' +
    '<circle cx="50" cy="24" r="5.5" fill="' + C_NAVY + '"/>' +
    '<path d="M40 44c0-10 20-10 20 0z" fill="' + C_NAVY + '"/>' +
    '<circle cx="32" cy="19" r="7.5" fill="' + C_RED + '" stroke="' + C_WHITE + '" stroke-width="2"/>' +
    '<path d="M18 46c0-15 28-15 28 0z" fill="' + C_RED + '" stroke="' + C_WHITE + '" stroke-width="2"/>' +
    '<rect x="6" y="51" width="16" height="5" rx="2.5" fill="' + C_NAVY + '" fill-opacity=".55"/>' +
    '<rect x="24" y="51" width="16" height="5" rx="2.5" fill="' + C_RED + '"/>' +
    '<rect x="42" y="51" width="16" height="5" rx="2.5" fill="' + C_NAVY + '"/>',
  chart:
    '<path d="M8 53h48" stroke="' + C_CHAR + '" stroke-width="2.5" stroke-linecap="round"/>' +
    '<rect x="11" y="42" width="8" height="10" rx="2" fill="' + C_SKY + '" stroke="' + C_NAVY + '" stroke-width="2"/>' +
    '<rect x="23" y="35" width="8" height="17" rx="2" fill="' + C_NAVY + '" fill-opacity=".55"/>' +
    '<rect x="35" y="28" width="8" height="24" rx="2" fill="' + C_NAVY + '" fill-opacity=".8"/>' +
    '<rect x="47" y="20" width="8" height="32" rx="2" fill="' + C_NAVY + '"/>' +
    '<path d="M9 33l12-9 8 5 18-17" fill="none" stroke="' + C_RED + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M40 9h11v11z" fill="' + C_RED + '" stroke="' + C_RED + '" stroke-width="2" stroke-linejoin="round"/>',
  tag:
    '<path d="M10 12C14 8 20 8 22 14" fill="none" stroke="' + C_RED + '" stroke-width="2.5" stroke-linecap="round"/>' +
    '<path d="M16 16h20l18 18-20 20-18-18z" fill="' + C_NAVY + '" stroke="' + C_NAVY + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<circle cx="24" cy="24" r="3.5" fill="' + C_WHITE + '"/>' +
    '<text x="36" y="42" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="17" font-weight="800" fill="' + C_WHITE + '" transform="rotate(-45 36 36)">$</text>' +
    '<circle cx="50" cy="50" r="7" fill="' + C_RED + '" stroke="' + C_WHITE + '" stroke-width="2"/>' +
    '<path d="M47 50l2 2 4-4" fill="none" stroke="' + C_WHITE + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
};
var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function rich(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); }
function pad(n) { return n < 10 ? '0' + n : String(n); }

function cardHTML(r, i) {
  return '<div class="sp-tile" role="listitem" tabindex="0" id="' + esc(r.id) + '" data-i="' + i + '" aria-labelledby="sp-title-' + i + '">' +
    '<span class="sp-tile__icon"><svg viewBox="0 0 64 64" aria-hidden="true">' + (EMBLEMS[r.icon] || EMBLEMS.box) + '</svg></span>' +
    '<span class="sp-tile__text"><b id="sp-title-' + i + '">' + esc(r.title) + '</b>' +
      (r.status ? '<span class="card__status sp-tile__status">' + esc(r.status) + '</span>' : '') +
      '<span class="sp-tile__updated" data-updated="' + i + '">' + esc(tileUpdatedText(r)) + '</span></span>' +
    '<span class="sp-tile__go" aria-hidden="true">' + ARROW + '</span>' +
  '</div>';
}

var cardData = {};
var MONEY = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
function cardValueHTML(c, n) {
  if (!c.dataset) return '<p class="jcard__value">' + esc(c.value || '—') + '</p>';
  var d = cardData[n];
  if (d === 'loading' || d === undefined) return '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return '<p class="kpicard__msg">Could not load this card. Try again in a moment.</p>';
  return '<p class="jcard__value">' + esc(d === null ? '—' : MONEY.format(d)) + '</p>';
}
function shareOf(n) {
  var vals = SURPLUS_GLANCE.cards.map(function (c, k) { return typeof cardData[k] === 'number' ? cardData[k] : null; });
  if (vals.some(function (v) { return v === null; })) return null;
  var total = vals.reduce(function (s, v) { return s + v; }, 0);
  return total > 0 ? vals[n] / total : null;
}
function glanceKpisHTML(cards) {
  return cards.map(function (c, n) {
    var share = shareOf(n);
    var open = c.focus ? '<button type="button" class="jcard__open" data-focus="' + esc(c.focus) + '" aria-pressed="' + (drill.focus === c.focus) + '"' +
      ' title="See ' + esc(c.label) + ' by business unit, program and item">' + esc(c.label) + '</button>' : esc(c.label);
    return '<section' + (c.focus ? ' data-bucket="' + esc(c.focus) + '"' : '') + ' class="kpicard sp-kpi' + (c.accent ? ' sp-kpi--accent' : '') + (c.focus ? ' kpicard--link sp-tone--' + c.focus : '') + (c.focus && drill.focus === c.focus ? ' is-focus' : '') + '">' +
      '<div class="sp-kpi__band">' +
        '<span class="sp-kpi__icon"><svg viewBox="0 0 64 64" aria-hidden="true">' + (EMBLEMS[c.icon] || EMBLEMS.box) + '</svg></span>' +
        '<div class="sp-kpi__head"><h2 class="sp-kpi__title">' + open + '</h2>' +
          (c.note ? '<p class="sp-kpi__note">' + esc(c.note) + '</p>' : '') + '</div>' +
      '</div>' +
      '<div class="sp-kpi__body">' +
        cardValueHTML(c, n) +
        (share === null ? '' :
          '<div class="sp-kpi__share" title="This card\'s dollars over the four cards\' dollars together">' +
            '<span class="sp-kpi__bar"><i style="width:' + (share * 100).toFixed(1) + '%"></i></span>' +
            '<span><b>' + (share * 100).toFixed(1) + '%</b> of the four</span></div>') +
        '<ul class="points sp-kpi__points">' + (c.bullets || []).map(function (b) { return '<li>' + rich(b) + '</li>'; }).join('') + '</ul>' +
        (c.focus ? '<button type="button" class="jcard__cue sp-kpi__cue" data-focus="' + esc(c.focus) + '">See it by business unit, program and item ›</button>' : '') +
      '</div>' +
    '</section>';
  }).join('');
}

var totalData;
function drawGlanceTotal() {
  var d = totalData, el = document.getElementById('glanceTotal');
  var v = d === 'loading' || d === undefined ? 'Loading…' : d === 'nodomo' ? 'Open in Domo' : d === 'error' ? 'Could not load' : d === null ? '—' : MONEY.format(d);
  el.innerHTML = '<button type="button" class="sp-total' + (drill.focus === null ? ' is-focus' : '') + '" data-focus="">' +
    '<span class="sp-total__icon"><svg viewBox="0 0 64 64" aria-hidden="true">' + EMBLEMS.box + '</svg></span>' +
    '<span class="sp-total__text"><span class="sp-total__label">Total Surplus $</span>' +
      '<span class="sp-total__value">' + esc(v) + '</span>' +
      '<span class="sp-total__sub">Transitioning + Active/Overstock + New Discontinued + Dead Stock, with the table\'s filters</span></span>' +
    '<span class="sp-total__go">See it by business unit, program and item' + ARROW + '</span></button>';
}
function loadGlanceTotal() {
  if (!(window.domo && typeof window.domo.post === 'function')) { totalData = 'nodomo'; drawGlanceTotal(); return; }
  totalData = 'loading';
  drawGlanceTotal();
  drillColumns().then(function (c) {
    var where = SURPLUS_DRILL.where.map(function (s) { return '(' + s + ')'; });
    return dsql('SELECT ' + ['trans', 'active', 'newdisc', 'deadstock'].map(function (k) { return sumOf(c, k); }).join(', ') +
      ' FROM ' + SURPLUS_DRILL.dataset + ' WHERE ' + where.join(' AND '));
  }).then(function (res) {
    var r = res.rows[0] || [];
    totalData = totalSurplus({ trans: num(r[0]), active: num(r[1]), newdisc: num(r[2]), deadstock: num(r[3]) });
    drawGlanceTotal();
  }, function (err) {
    console.error('Total Surplus $ failed:', err);
    totalData = 'error';
    drawGlanceTotal();
  });
}

function setFocus(key) {
  drill.focus = key || null;
  drill.bu = drill.program = drill.item = undefined;
  drill.allItems = false;
  drill.sort = {};
  drawGlanceKpis();
  drawGlanceTotal();
  loadDrill();
  var t =document.getElementById('glanceTable');
  t.scrollIntoView({ block: 'start' });
  t.setAttribute('tabindex', '-1');
  t.focus({ preventScroll: true });
}
var screenEl = document.getElementById('bucketScreen'), screenSpot = null, screenOpener = null;
function openBucket(key) {
  if (!BUCKETS[key]) return;
  screenOpener = document.activeElement;
  var table = document.getElementById('glanceTable');
  screenSpot = document.createComment('glanceTable');
  table.parentNode.insertBefore(screenSpot, table);
  document.getElementById('bucketScreenBody').appendChild(table);
  var card = SURPLUS_GLANCE.cards.filter(function (c) { return c.focus === key; })[0];
  document.getElementById('bucketScreenTitle').textContent = (card ? card.label : BUCKETS[key]) + ' by business unit, program and item';
  screenEl.querySelector('.sp-screen__head').className = 'sp-screen__head sp-tone--' + key;
  drill.only = key;
  setFocusQuiet(key);
  screenEl.hidden = false;
  document.body.classList.add('is-locked');
  screenEl.querySelector('.sp-screen__close').focus();
}
function closeBucket() {
  if (screenEl.hidden) return;
  screenEl.hidden = true;
  document.body.classList.remove('is-locked');
  var table = document.getElementById('glanceTable');
  if (screenSpot && screenSpot.parentNode) { screenSpot.parentNode.insertBefore(table, screenSpot); screenSpot.parentNode.removeChild(screenSpot); }
  screenSpot = null;
  drill.only = null;
  setFocusQuiet(null);
  if (screenOpener && document.contains(screenOpener)) screenOpener.focus({ preventScroll: true });
}
function setFocusQuiet(key) {
  drill.focus = key || null;
  drill.bu = drill.program = drill.item = undefined;
  drill.allItems = false;
  drill.sort = {};
  drawGlanceKpis();
  drawGlanceTotal();
  loadDrill();
}
screenEl.addEventListener('click', function (e) {
  if (e.target === screenEl || e.target.closest('.sp-screen__close')) closeBucket();
});
screenEl.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeBucket(); return; }
  if (e.key !== 'Tab') return;
  var f = Array.prototype.filter.call(screenEl.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'), function (x) { return x.offsetParent !== null; });
  if (!f.length) return;
  if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
});
document.getElementById('glanceKpis').addEventListener('click', function (e) {
  var b = e.target.closest('[data-focus]') || e.target.closest('[data-bucket]');
  if (b) openBucket(b.getAttribute('data-focus') || b.getAttribute('data-bucket'));
});
document.getElementById('glanceTotal').addEventListener('click', function (e) {
  if (e.target.closest('[data-focus]')) setFocus(null);
});
function loadGlance() {
  var hasDomo = window.domo && typeof window.domo.post === 'function';
  SURPLUS_GLANCE.cards.forEach(function (c, n) {
    if (!c.dataset) return;
    if (!hasDomo) { cardData[n] = 'nodomo'; return; }
    cardData[n] = 'loading';
    var sql = 'SELECT SUM(' + c.sum + ') FROM ' + c.dataset + (c.where && c.where.length ? ' WHERE ' + c.where.join(' AND ') : '');
    window.domo.post('/sql/v1/' + c.dataset, sql, { contentType: 'text/plain' }).then(function (res) {
      var v = res && res.rows && res.rows[0] ? res.rows[0][0] : null;
      cardData[n] = v === null || v === undefined || v === '' || isNaN(Number(v)) ? null : Number(v);
      drawGlanceKpis();
    }, function (err) {
      console.error('Surplus card failed:', c.label, err);
      cardData[n] = 'error';
      drawGlanceKpis();
    });
  });
  drawGlanceKpis();
}
function drawGlanceKpis() { document.getElementById('glanceKpis').innerHTML = glanceKpisHTML(SURPLUS_GLANCE.cards); }
var drill = {
  cols: null,
  bu: undefined,
  program: undefined,
  item: undefined,
  allItems: false,
  rows: null,
  sort: {},
  token: 0
};
var PRICE = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
var WHOLE = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); }
function q(name) { return '`' + name.replace(/`/g, '') + '`'; }
function sqlStr(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }
function dsql(sql) {
  return window.domo.post('/sql/v1/' + SURPLUS_DRILL.dataset, sql, { contentType: 'text/plain' }).then(function (res) {
    return { columns: (res && res.columns) || [], rows: (res && res.rows) || [] };
  });
}
function drillColumns() {
  if (drill.cols) return Promise.resolve(drill.cols);
  return dsql('SELECT * FROM ' + SURPLUS_DRILL.dataset + ' LIMIT 1').then(function (res) {
    var have = {};
    res.columns.forEach(function (c) { have[norm(c)] = c; });
    var cols = {};
    Object.keys(SURPLUS_DRILL.fields).forEach(function (k) {
      var hit = null;
      SURPLUS_DRILL.fields[k].names.some(function (n) { if (have[norm(n)]) { hit = have[norm(n)]; return true; } return false; });
      cols[k] = hit;
    });
    var unmatched = Object.keys(cols).filter(function (k) { return !cols[k]; });
    if (unmatched.length) console.warn('Surplus table: no dataset column for', unmatched, '- dataset columns are', res.columns);
    drill.cols = cols;
    return cols;
  });
}
function level() { return drill.item !== undefined ? 'detail' : drill.program !== undefined || drill.allItems ? 'item' :drill.bu !== undefined ? 'program' : 'bu'; }
var DETAIL_GROUP = ['repl', 'item', 'desc', 'cost', 'price', 'surplus', 'bucket'];
var DETAIL_AGG = ['l12', 'next12', 'maxsf', 'avunits', 'avdol', 'invopen', 'bunits', 'bdol'].map(function (k) { return { key: k, fn: 'SUM' }; });
function blank(v) { return v === null || v === undefined || String(v).trim() === ''; }
function nameOf(v) { return blank(v) ? '(blank)' : String(v); }
function isValue(col, v) { return blank(v) ? '(' + q(col) + " IS NULL OR TRIM(" + q(col) + ") = '')" : q(col) + ' = ' + sqlStr(v); }
var MONEY_KEYS = ['trans', 'active', 'newdisc', 'deadstock', 'onhand'];
function sumOf(c, k) { return c[k] ? 'SUM(' + q(c[k]) + ')' : 'NULL'; }

var BUCKETS = { trans: 'Transitioning $', active: 'Active/Overstock Dollars $', newdisc: 'New Discontinued $', deadstock: 'Dead Stock $' };
drill.focus = null;
drill.only = null;
function scopeWhere(c, path) {
  var where = SURPLUS_DRILL.where.map(function (s) { return '(' + s + ')'; });
  if (path.bu !== undefined) where.push(isValue(c.bu, path.bu));
  if (path.program !== undefined) where.push(isValue(c.program, path.program));
  if (path.item !== undefined) {
    if (!c.item) throw new Error('ABC Item ID is not in the dataset');
    where.push(isValue(c.item, path.item));
  }
  if (drill.focus && c[drill.focus]) where.push('(' + q(c[drill.focus]) + ' <> 0)');
  return where;
}
function currentPath() { return { bu: drill.bu, program: drill.program, item: drill.item }; }
function colMark(key) {
  if (!BUCKETS[key]) return '';
  return ' sp-tone--' + key + (key === drill.focus ? ' sp-col-focus' : '');
}
function totalSurplus(o) {
  var ks = ['trans', 'active', 'newdisc', 'deadstock'];
  return ks.some(function (k) { return o[k] !== null && o[k] !== undefined; }) ? ks.reduce(function (s, k) { return s + (o[k] || 0); }, 0) : null;
}

function loadDrill() {
  var my = ++drill.token, lv = level();
  if (!(window.domo && typeof window.domo.post === 'function')) { drill.rows = 'nodomo'; drawDrill(); return; }
  drill.rows = 'loading';
  drill.unitCount = null;
  drawDrill();
  if (tools) tools.sync();
  if (lv === 'bu' || lv === 'program') {
    queryLevel('item', currentPath()).then(function (items) {
      if (my !== drill.token) return;
      drill.unitCount = distinctItems(items);
      if (Array.isArray(drill.rows)) drawDrill();
    }, function (err) { console.warn('Surplus table: Total Units not counted', err); });
  }
  queryLevel(lv, currentPath()).then(function (rows) {
    if (my !== drill.token) return;
    drill.rows = rows;
    drawDrill();
    if (tools) tools.sync();
  }, function (err) {
    if (my !== drill.token) return;
    console.error('Surplus table failed:', err);
    drill.rows = 'error';
    drawDrill();
    if (tools) tools.sync();
  });
}

function queryLevel(lv, path) {
  return drillColumns().then(function (c) {
    if (!c.bu || (lv !== 'bu' && !c.program)) throw new Error('Business Unit or Program Name is not in the dataset');
    var where = scopeWhere(c, path);
    var w = where.length ? ' WHERE ' + where.join(' AND ') : '';
    if (lv === 'detail') {
      var gk = DETAIL_GROUP.filter(function (k) { return c[k]; });
      return dsql('SELECT ' + gk.map(function (k) { return q(c[k]); }).concat(DETAIL_AGG.map(function (a) {
          return c[a.key] ? a.fn + '(' + q(c[a.key]) + ')' : 'NULL';
        })).concat(BUCKET_KEYS.map(function (k) { return sumOf(c, k); })).join(', ') +
        ' FROM ' + SURPLUS_DRILL.dataset + w + ' GROUP BY ' + gk.map(function (k) { return q(c[k]); }).join(', ')).then(function (res) {
        var textKeys = ['repl', 'item', 'desc', 'bucket'];
        return res.rows.map(function (r) {
          var o = {}, n = 0;
          gk.forEach(function (k) { o[k] = textKeys.indexOf(k) !== -1 ? r[n++] : num(r[n++]); });
          DETAIL_AGG.forEach(function (a) { o[a.key] = num(r[n++]); });
          o.b4 = readBuckets(r, n);
          return o;
        }).filter(function (o) { return !noSurplus(o.b4); });
      });
    }
    if (lv === 'item') {
      var keys = ['bu', 'program', 'repl', 'bucket', 'item', 'desc'].filter(function (k) { return c[k]; });
      var surplus = c.surplus ? 'SUM(' + q(c.surplus) + ')' : 'NULL';
      return dsql('SELECT ' + keys.map(function (k) { return q(c[k]); }).join(', ') + ', ' +
        (c.cost ? 'MAX(' + q(c.cost) + ')' : 'NULL') + ', ' + (c.price ? 'MAX(' + q(c.price) + ')' : 'NULL') + ', ' +
        (c.units ? 'SUM(' + q(c.units) + ')' : 'NULL') + ', ' + surplus + ', ' + BUCKET_KEYS.map(function (k) { return sumOf(c, k); }).join(', ') +
        ' FROM ' + SURPLUS_DRILL.dataset + w + ' GROUP BY ' + keys.map(function (k) { return q(c[k]); }).join(', ')).then(function (res) {
        return res.rows.map(function (r) {
          var o = {}, n = 0;
          keys.forEach(function (k) { o[k] = r[n++]; });
          o.cost = num(r[n++]); o.price = num(r[n++]); o.units = num(r[n++]); o.surplus = num(r[n++]);
          o.b4 = readBuckets(r, n);
          return o;
        }).filter(function (o) { return !noSurplus(o.b4); });
      });
    }
    var g = lv === 'bu' ? c.bu : c.program;
    return dsql('SELECT ' + q(g) + ', ' + sumOf(c, 'count') + ', ' +
      MONEY_KEYS.map(function (k) { return sumOf(c, k); }).join(', ') +
      ' FROM ' + SURPLUS_DRILL.dataset + w + ' GROUP BY ' + q(g)).then(function (res) {
      return res.rows.map(function (r) {
        var o = { name: r[0], count: num(r[1]) };
        MONEY_KEYS.forEach(function (k, n) { o[k] = num(r[2 + n]); });
        o.total = totalSurplus(o);
        o.pct = o.onhand ? (o.deadstock || 0) / o.onhand : null;
        return o;
      }).filter(function (o) { return !noSurplus(o) && (lv !== 'program' || !allZero(o)); });
    });
  });
}
var BUCKET_KEYS = ['trans', 'active', 'newdisc', 'deadstock'];
function readBuckets(r, n) { var b = {}; BUCKET_KEYS.forEach(function (k, j) { b[k] = num(r[n + j]); }); return b; }
function cents(v) { return v ? Math.round(v * 100) : 0; }
function noSurplus(b) {
  var allFourZero = BUCKET_KEYS.every(function (k) { return cents(b[k]) === 0; });
  var totalZero = cents(BUCKET_KEYS.reduce(function (s, k) { return s + (b[k] || 0); }, 0)) === 0;
  return allFourZero || totalZero;
}
function distinctItems(rows) {
  var ids = {};
  rows.forEach(function (r) { ids[blank(r.item) ? '' : String(r.item)] = true; });
  return Object.keys(ids).length;
}
function num(v) { if (v === null || v === undefined || v === '') return null; var n = Number(v); return isNaN(n) ? null : n; }
function allZero(o) {
  return ['count'].concat(MONEY_KEYS).every(function (k) { return !o[k] || Math.round(o[k] * 100) === 0; });
}

function levelCols() { return levelColsFor(level()); }
function levelColsFor(lv) {
  if (lv === 'detail') return [
    { key: 'repl', label: 'Replenishment Status', f: 'text' }, { key: 'item', label: 'ABC Item ID', f: 'text' },
    { key: 'desc', label: 'Item Description', f: 'text', wide: true },
    { key: 'cost', label: 'WH Landed Cost', f: 'price' }, { key: 'price', label: 'WH Member Price', f: 'price' },
    { key: 'surplus', label: 'Total Bucket Dollars', f: 'money' },
    { key: 'l12', label: 'Last 12 Mth Sales Units - not including Surplus', f: 'count' },
    { key: 'next12', label: 'Sum of Next 12 Months Forecast Units', f: 'count' },
    { key: 'maxsf', label: 'Max of 12 Mth Sales or Fcst', f: 'count' },
    { key: 'avunits', label: 'Available On Hand Units', f: 'count' }, { key: 'avdol', label: 'Available On Hand Dollars', f: 'money' },
    { key: 'invopen', label: 'Total Surplus Invoiced/Open Units', f: 'count' },
    { key: 'bucket', label: 'Bucket Name', f: 'text' },
    { key: 'bunits', label: 'Bucket Units', f: 'count' }, { key: 'bdol', label: 'Bucket Dollars', f: 'money' }
  ];
  if (lv === 'item') return [
    { key: 'bu', label: 'Business Unit', f: 'text' }, { key: 'program', label: 'Program Name', f: 'text' },
    { key: 'repl', label: 'Replenishment Status', f: 'text' }, { key: 'bucket', label: 'Bucket Name', f: 'text' },
    { key: 'item', label: 'ABC Item ID', f: 'link' }, { key: 'desc', label: 'Item Description', f: 'text', wide: true },
    { key: 'cost', label: 'WH Landed Cost', f: 'price' }, { key: 'price', label: 'WH Member Price', f: 'price' },
    { key: 'units', label: 'Surplus Units', f: 'count' }, { key: 'surplus', label: 'Surplus $', f: 'money' }
  ];
  if (drill.only) return [
    { key: 'name', label: lv === 'bu' ? 'Business Unit' : 'Program Name', f: 'link', wide: true },
    { key: drill.only, label: { trans: 'Transition $', active: 'Active / Overstock $', newdisc: 'New Discontinued $', deadstock: 'Total Dead Stock $' }[drill.only], f: 'money' }
  ];
  return [
    { key: 'name', label: lv === 'bu' ? 'Business Unit' : 'Program Name', f: 'link', wide: true },
    { key: 'count', label: 'Count of ABC Item ID', f: 'count' },
    { key: 'trans', label: 'Transition $', f: 'money' }, { key: 'active', label: 'Active / Overstock $', f: 'money' },
    { key: 'newdisc', label: 'New Discontinued $', f: 'money' }, { key: 'deadstock', label: 'Total Dead Stock $', f: 'money' },
    { key: 'total', label: 'Total Surplus $', f: 'money' },
    { key: 'onhand', label: 'On Hand Inventory $', f: 'money' }, { key: 'pct', label: '% of Inventory in Dead Stock', f: 'pct' }
  ];
}
function cell(v, f) {
  if (f === 'text') return esc(blank(v) ? '' : v);
  if (v === null || v === undefined) return '—';
  if (f === 'money') return MONEY.format(v);
  if (f === 'price') return PRICE.format(v);
  if (f === 'pct') return (v * 100).toFixed(1) + '%';
  return WHOLE.format(v);
}
function numClass(v, f) { return 'num' + (f === 'pct' && v !== null && v !== undefined && Number((v * 100).toFixed(1)) < 0 ? ' neg' : ''); }
function defaultSort(lv) {
  if (drill.focus && (lv === 'bu' || lv === 'program')) return { key: drill.focus, dir: -1 };
  if (lv === 'bu') return { key: 'name', dir: 1 };
  if (lv === 'detail') return { key: 'surplus', dir: -1, then: { key: 'bdol', dir: -1 } };
  return { key: lv === 'item' ? 'surplus' : 'deadstock', dir: -1 };
}
function compareBy(cols, s) {
  var col = cols.filter(function (c) { return c.key === s.key; })[0] || cols[0];
  var text = col.f === 'text' || col.f === 'link';
  return function (a, b) {
    var x = a[col.key], y = b[col.key];
    if (text) return s.dir * String(blank(x) ? '' : x).localeCompare(String(blank(y) ? '' : y), undefined, { numeric: true });
    if ((x === null || x === undefined) && (y === null || y === undefined)) return 0;
    if (x === null || x === undefined) return 1;
    if (y === null || y === undefined) return -1;
    return s.dir * (x - y);
  };
}
function sortedRows() {
  var lv = level(), s = drill.sort[lv] || defaultSort(lv), cols = levelCols();
  var first = compareBy(cols, s), then = s.then ? compareBy(cols, s.then) : null;
  return { s: s, rows: drill.rows.slice().sort(function (a, b) { return first(a, b) || (then ? then(a, b) : 0); }) };
}
function trailHTML() {
  var lv = level(), parts = ['<button type="button" class="sp-drill__crumb" data-drill-to="top"' + (lv === 'bu' ? ' aria-current="true" disabled' : '') + '>All business units</button>'];
  if (drill.allItems) {
    parts.push('<button type="button" class="sp-drill__crumb" data-drill-to="program"' + (lv === 'item' ? ' aria-current="true" disabled' : '') + '>All items</button>');
    if (lv === 'detail') parts.push('<button type="button" class="sp-drill__crumb" aria-current="true" disabled>' + esc(nameOf(drill.item)) + '</button>');
    return '<nav class="sp-drill__trail" aria-label="Drill level">' + parts.join('<span class="sp-drill__sep" aria-hidden="true">›</span>') + '</nav>';
  }
  if (lv !== 'bu') parts.push('<button type="button" class="sp-drill__crumb" data-drill-to="bu"' + (lv === 'program' ? ' aria-current="true" disabled' : '') + '>' + esc(nameOf(drill.bu)) + '</button>');
  if (lv === 'item' || lv === 'detail') parts.push('<button type="button" class="sp-drill__crumb" data-drill-to="program"' + (lv === 'item' ? ' aria-current="true" disabled' : '') + '>' + esc(nameOf(drill.program)) + '</button>');
  if (lv === 'detail') parts.push('<button type="button" class="sp-drill__crumb" aria-current="true" disabled>' + esc(nameOf(drill.item)) + '</button>');
  return '<nav class="sp-drill__trail" aria-label="Drill level">' + parts.join('<span class="sp-drill__sep" aria-hidden="true">›</span>') + '</nav>';
}
var DRILL_LEVELS = [{ id: 'bu', name: 'Business Unit', to: 'top' }, { id: 'program', name: 'Program Name', to: 'bu' },
  { id: 'item', name: 'Item', to: 'program' }, { id: 'detail', name: 'Item Details' }];
function stepsHTML() {
  var at = DRILL_LEVELS.map(function (x) { return x.id; }).indexOf(level());
  return '<div class="sp-steps"><span class="sp-steps__count">Level ' + (at + 1) + ' of ' + DRILL_LEVELS.length + '</span>' +
    '<ol aria-label="Drill levels">' + DRILL_LEVELS.map(function (x, k) {
      var inner = '<span class="sp-step__n" aria-hidden="true">' + (k + 1) + '</span>' + esc(x.name);
      if (k < at && !(drill.allItems && x.id === 'program')) return '<li class="is-done"><button type="button" class="sp-step" data-drill-to="' + x.to + '" title="Back to ' + esc(x.name) + '">' + inner + '</button></li>';
      return '<li' + (k < at ? ' class="is-done"' : '') + '><span class="sp-step' + (k === at ? ' is-current" aria-current="step' : '') + '">' + inner + '</span></li>';
    }).join('') + '</ol>' +
    '<button type="button" class="sp-allitems" data-all-items aria-pressed="' + (drill.allItems ? 'true' : 'false') + '"' +
      ' title="' + (drill.allItems ? 'Back to all business units' : 'Every item, all business units and programs') + '">All items</button></div>';
}
function drawDrill() {
  var el = document.getElementById('glanceTable'), lv = level();
  var hint = lv === 'bu' ? 'By business unit, A to Z. Select a business unit to see its programs.'
    : lv === 'program' ? 'Programs in ' + nameOf(drill.bu) + '. Select a program to see its items.'
    : lv === 'item' && drill.allItems ? 'Every item, all business units and programs, largest Surplus $ first. Select an ABC Item ID to see its details.'
    : lv === 'detail' && drill.allItems ? 'Details of item ' + nameOf(drill.item) + ', largest Total Bucket Dollars first, then Bucket Dollars.'
    : lv === 'item' ? 'Items in' + nameOf(drill.program) + ' (' + nameOf(drill.bu) + '), largest Surplus $ first. Select an ABC Item ID to see its details.'
    : 'Details of item ' + nameOf(drill.item) + ' (' + nameOf(drill.program) + ', ' + nameOf(drill.bu) + '), largest Total Bucket Dollars first, then Bucket Dollars.';
  var head = '<div class="tablecard__head"><h2 class="kpicard__title">' + esc(SURPLUS_GLANCE.table.title) + '</h2>' + trailHTML() + '</div>' +
    '<p class="kpicard__period">' + esc(SURPLUS_DRILL.date.column + ': ' + SURPLUS_DRILL.date.range + ' · ' + hint) + '</p>' + stepsHTML() +
    (drill.focus ? '<div class="sp-focus" role="status"><span class="sp-focus__label">Showing</span><b>' + esc(BUCKETS[drill.focus]) + ' only</b>' +
      '<span class="sp-focus__why">items with ' + esc(BUCKETS[drill.focus]) + ', at every level</span>' +
      (drill.only ? '' : '<button type="button" class="sp-focus__clear" data-focus-clear>Show every bucket</button>') + '</div>' : '');
  var d = drill.rows;
  if (d === 'loading' || d === null) { el.innerHTML = head + '<p class="kpicard__msg">Loading…</p>'; return; }
  if (d === 'nodomo') { el.innerHTML = head + '<p class="kpicard__msg">Open this app in Domo to load data.</p>'; return; }
  if (d === 'error') { el.innerHTML = head + '<p class="kpicard__msg">Could not load this table. Try again in a moment.</p>'; return; }
  if (!d.length) { el.innerHTML = head + '<p class="kpicard__msg">No rows at this level.</p>'; return; }
  var cols = levelCols(), sr = sortedRows();
  var th = cols.map(function (c) {
    var on = sr.s.key === c.key, also = sr.s.then && sr.s.then.key === c.key;
    var arrow = on ? (sr.s.dir < 0 ? ' ↓' : ' ↑') : also ? (sr.s.then.dir < 0 ? ' ↓' : ' ↑') : '';
    return '<th scope="col"' + (c.f === 'text' || c.f === 'link' ? '' : ' class="num' + colMark(c.key) + '"') + ' aria-sort="' + (on ? (sr.s.dir < 0 ? 'descending' : 'ascending') : 'none') + '">' +
      '<button type="button" class="sp-sort" data-sort="' + c.key + '">' + esc(c.label) + arrow + '</button></th>';
  }).join('');
  var body = sr.rows.map(function (r) {
    return '<tr>' + cols.map(function (c) {
      var lk = r[c.key];
      if (c.f === 'link') return '<th scope="row"><button type="button" class="sp-drill__link" data-drill="' + esc(JSON.stringify(blank(lk) ? null : lk)) + '">' + esc(nameOf(lk)) + '</button></th>';
      return '<td' + (c.f === 'text' ? (c.wide ? ' class="sp-desc"' : '') : ' class="' + numClass(r[c.key], c.f) + colMark(c.key) + '"') + '>' + cell(r[c.key], c.f) + '</td>';
    }).join('') + '</tr>';
  }).join('');
  var total = '';
  if (lv === 'bu' || lv === 'program') {
    var t = {};
    MONEY_KEYS.concat('count').forEach(function (k) { t[k] = d.some(function (r) { return r[k] !== null; }) ? d.reduce(function (s, r) { return s + (r[k] || 0); }, 0) : null; });
    t.total = totalSurplus(t);
    t.pct = t.onhand ? (t.deadstock || 0) / t.onhand : null;
    total = '<tr class="gtotal"><th scope="row">Total</th>' + cols.slice(1).map(function (c) { return '<td class="' + numClass(t[c.key], c.f) + colMark(c.key) + '">' + cell(t[c.key], c.f) + '</td>'; }).join('') + '</tr>';
  }
  var missing = drill.cols ? cols.filter(function (c) {
    var k = c.key === 'name' ? lv : c.key;
    return SURPLUS_DRILL.fields[k] && !drill.cols[k];
  }).map(function (c) { return c.label; }) : [];
  var note = (missing.length ? '<p class="sp-drill__note">Not in the dataset, shown as —: ' + esc(missing.join(', ')) + '.</p>' : '') +
    (!drill.only && (lv === 'bu' || lv === 'program') ? '<p class="sp-drill__note">% of Inventory in Dead Stock = Total Dead Stock $ ÷ On Hand Inventory $.' +
      (lv === 'program' ? ' Programs with 0 in every column are not shown.' : '') + '</p>' : '');
  var countLine = '', units = lv === 'item' ? distinctItems(d) : (lv === 'bu' || lv === 'program') ? drill.unitCount : undefined;
  if (units !== undefined) countLine = '<p class="sp-itemcount" role="status">Total Units: <b>' + (units === null ? '…' : WHOLE.format(units)) + '</b></p>';
  el.innerHTML = head + countLine + '<div class="dtable-wrap"><table class="dtable sp-drill sp-drill--' + lv + '"><colgroup>' +
      cols.map(function (c) { return '<col' + (c.wide ? ' class="sp-col-wide"' : '') + '>'; }).join('') + '</colgroup>' +
    '<thead><tr>' + th + '</tr></thead><tbody>' + total + body + '</tbody></table></div>' + note;
}
document.getElementById('glanceTable').addEventListener('click', function (e) {
  if (e.target.closest('[data-focus-clear]')) { setFocus(null); return; }
  if (e.target.closest('[data-all-items]')) {
    drill.allItems = !drill.allItems;
    drill.bu = drill.program = drill.item = undefined;
    loadDrill();
    var ai = document.querySelector('#glanceTable [data-all-items]');
    if (ai) ai.focus({ preventScroll: true });
    return;
  }
  var link = e.target.closest('[data-drill]');
  if (link) {
    var v = JSON.parse(link.getAttribute('data-drill'));
    var at = level();
    if (at === 'bu') drill.bu = v; else if (at === 'program') drill.program = v; else drill.item = v;
    loadDrill();
    var t = document.getElementById('glanceTable');
    if (t.getBoundingClientRect().top < 0) t.scrollIntoView({ block: 'start' });
    var first = t.querySelector('.sp-drill__crumb:not([disabled])');
    if (first) first.focus({ preventScroll: true });
    return;
  }
  var crumb = e.target.closest('[data-drill-to]');
  if (crumb && !crumb.disabled) {
    var to = crumb.getAttribute('data-drill-to');
    drill.item = undefined;
    if (to !== 'program') drill.program = undefined;
    if (to === 'top') { drill.bu = undefined; drill.allItems = false; }
    loadDrill();
    return;
  }
  var srt = e.target.closest('[data-sort]');
  if (srt && Array.isArray(drill.rows)) {
    var lv = level(), key = srt.getAttribute('data-sort'), cur = drill.sort[lv] || defaultSort(lv);
    var col = levelCols().filter(function (c) { return c.key === key; })[0];
    drill.sort[lv] = { key: key, dir: cur.key === key ? -cur.dir : (col.f === 'text' || col.f === 'link' ? 1 : -1) };
    drawDrill();
    var again = document.querySelector('#glanceTable [data-sort="' + key + '"]');
    if (again) again.focus({ preventScroll: true });
  }
});
var SURPLUS_FILTER_NOTE = 'Table filters: Business Unit not blank, Farm & Agriculture or Pet Supplies; WH Member Price not blank or 0.';
function xpTypeOf(f) { return f === 'money' ? 'money' : f === 'price' ? 'money' : f === 'pct' ? 'pct' : f === 'count' ? 'num' : 'text'; }
function xpLevel(lv, rows) {
  var cols = levelColsFor(lv), s = drill.sort[lv] || defaultSort(lv), first = compareBy(cols, s), then = s.then ? compareBy(cols, s.then) : null;
  var sortedList = rows.slice().sort(function (a, b) { return first(a, b) || (then ? then(a, b) : 0); });
  var out = sortedList.map(function (r) { return cols.map(function (c) { var v = r[c.key]; return c.f === 'text' || c.f === 'link' ? (c.f === 'link' ? nameOf(v) : (blank(v) ? '' : v)) : v; }); });
  if (lv === 'bu' || lv === 'program') {
    var t = {};
    MONEY_KEYS.concat('count').forEach(function (k) { t[k] = rows.some(function (r) { return r[k] !== null; }) ? rows.reduce(function (a, r) { return a + (r[k] || 0); }, 0) : null; });
    t.total = totalSurplus(t);
    t.pct = t.onhand ? (t.deadstock || 0) / t.onhand : null;
    out.unshift(cols.map(function (c, n) { return n === 0 ? 'Total' : t[c.key]; }));
  }
  return { columns: cols.map(function (c) { return { label: c.label, type: xpTypeOf(c.f), decimals: c.f === 'price' ? 2 : c.f === 'pct' ? 1 : undefined }; }), rows: out };
}
function xpComplete() {
  return dsql('SELECT * FROM ' + SURPLUS_DRILL.dataset).then(function (res) {
    var isNum = res.columns.map(function (c, j) {
      var any = false;
      var ok = res.rows.every(function (r) { var v = r[j]; if (blank(v)) return true; any = true; return typeof v === 'number' || (/^-?\d+(\.\d+)?$/.test(String(v).trim())); });
      return ok && any;
    });
    return {
      columns: res.columns.map(function (c, j) { return { label: c, type: isNum[j] ? 'num' : 'text' }; }),
      rows: res.rows.map(function (r) { return r.map(function (v, j) { return isNum[j] && !blank(v) ? Number(v) : v; }); })
    };
  });
}
var tools = window.SurplusTools ? SurplusTools.init({
  title: 'Surplus Recap',
  fileBase: 'Surplus-Recap',
  resetHint: 'Back to every bucket, all business units and the default sorts',
  canReset: function () { return drill.focus !== null || drill.bu !== undefined || drill.allItems || Object.keys(drill.sort).length > 0; },
  onReset: function () { setFocus(null); },
  filters: function () {
    return [
      { label: 'Bucket', value: drill.focus ? BUCKETS[drill.focus] : 'All' },
      { label: 'Business Unit', value: drill.bu === undefined ? 'All' : nameOf(drill.bu) },
      { label: 'Program Name', value: drill.program === undefined ? 'All' : nameOf(drill.program) },
      { label: 'ABC Item ID', value: drill.item === undefined ? 'All' : nameOf(drill.item) }
    ];
  },
  notes: function () { return [SURPLUS_FILTER_NOTE, 'The complete surplus dataset sheet has no filters: every row and column.']; },
  parts: function () {
    var lv = level(), ok = Array.isArray(drill.rows), name = DRILL_LEVELS.filter(function (x) { return x.id === lv; })[0].name;
    var scope = [drill.bu, drill.program].filter(function (v) { return v !== undefined; }).map(nameOf).join(' › ');
    var list = [{ key: 'shown', name: SURPLUS_GLANCE.table.title + ' (' + name + ' level)', sheet: name + ' level',
      why: 'The table as on screen: this level, its bucket, sort and Total row', ready: ok }];
    if (lv !== 'item' && lv !== 'detail') list.push({ key: 'items', name: 'Every item' + (scope ? ' in ' + scope : ', all business units and programs'),
      sheet: 'Items', why: 'One row per item with the Item level\'s columns, under the current drill' + (drill.focus ? ' and bucket' : ''), ready: ok });
    list.push({ key: 'complete', name: 'Complete surplus dataset', sheet: 'Complete dataset', off: true,
      why: 'Every row and every column of the surplus inventory dataset, no filters. Can be large.', ready: !!(window.domo && typeof window.domo.post === 'function') });
    return list;
  },
  partData: function (key) {
    if (key === 'shown') return Promise.resolve(xpLevel(level(), drill.rows));
    if (key === 'items') return queryLevel('item', { bu: drill.bu, program: drill.program }).then(function (rows) { return xpLevel('item', rows); });
    return xpComplete();
  }
}) : null;

loadGlance();
loadGlanceTotal();
loadDrill();

var toastTimer = null;
function toast(msg) {
  var t = document.getElementById('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.hidden = true; }, 3200);
}

function openReport(i) {
  var r = SURPLUS_REPORTS[i];
  if (!r) return;
  if (r.page) window.location.href = r.page;
  else toast(r.title + ' is being built. It will open here when it is ready.');
}

var DU = window.DatasetUpdated || null, tileDates = {};
function tileUpdatedText(r) {
  var list = r.datasets || [];
  if (!list.length || !DU) return '';
  if (!DU.available()) return 'Updated: shows in Domo';
  var got = list.map(function (a) { return tileDates[a]; });
  var newest = DU.latest(got);
  if (newest) return 'Updated ' + DU.format(newest);
  return got.some(function (d) { return d === undefined; }) ? 'Updated: checking…' : 'Updated: not available';
}
function tileUpdatedTitle(r) {
  return 'Latest update of ' + ((r.datasets || []).length === 1 ? 'its dataset' : 'its ' + r.datasets.length + ' datasets') + ':\n' +
    (r.datasets || []).map(function (a) {
      var d = tileDates[a];
      return a + ': ' + (d === undefined ? 'checking…' : d ? DU.format(d) : 'not available');
    }).join('\n');
}
function drawTileUpdated() {
  Array.prototype.forEach.call(document.querySelectorAll('.sp-tile__updated[data-updated]'), function (el) {
    var r = SURPLUS_REPORTS[+el.getAttribute('data-updated')];
    el.textContent = tileUpdatedText(r);
    if (DU && DU.available()) el.title = tileUpdatedTitle(r);
  });
}
function loadTileUpdated() {
  if (!DU || !DU.available()) return;
  var aliases = {};
  SURPLUS_REPORTS.forEach(function (r) { (r.datasets || []).forEach(function (a) { aliases[a] = true; }); });
  Object.keys(aliases).forEach(function (a) {
    DU.load(a).then(function (d) { tileDates[a] = d; drawTileUpdated(); });
  });
}

var grid = document.getElementById('grid');
grid.innerHTML = SURPLUS_REPORTS.map(cardHTML).join('');
drawTileUpdated();
loadTileUpdated();
grid.addEventListener('click', function (e) {
  var c = e.target.closest('.sp-tile[data-i]');
  if (c) openReport(Number(c.getAttribute('data-i')));
});
grid.addEventListener('keydown', function (e) {
  var c = e.target.closest('.sp-tile[data-i]');
  if (c && e.target === c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openReport(Number(c.getAttribute('data-i'))); }
});
(function () {
  var id = decodeURIComponent((window.location.hash || '').slice(1));
  if (!id) return;
  var i = -1;
  SURPLUS_REPORTS.forEach(function (r, n) { if (r.id === id) i = n; });
  var c = i === -1 ? null : grid.querySelector('.sp-tile[data-i="' + i + '"]');
  if (!c) return;
  c.classList.add('is-picked');
  c.focus({ preventScroll: true });
  c.scrollIntoView({ block: 'center' });
  if (!SURPLUS_REPORTS[i].page) toast(SURPLUS_REPORTS[i].title + ' is being built. It will open from here when it is ready.');
  setTimeout(function () { c.classList.remove('is-picked'); }, 2600);
})();
document.getElementById('home').addEventListener('click', function () { window.location.href = LANDING_URL; });
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  if (!screenEl.hidden) { closeBucket(); return; }
  window.location.href = LANDING_URL;
});
