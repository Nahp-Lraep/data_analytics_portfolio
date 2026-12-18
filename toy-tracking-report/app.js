(function () {
  'use strict';

  var DATASET_ALIAS = '122026ToyData';
  var DATASET_ID = 'YOUR-DATASET-ID';

  var TOY = {
    teddy: [0, 0], car: [0, 1], blocks: [0, 2], doll: [0, 3], train: [0, 4], gamepad: [0, 5],
    robot: [1, 0], soccer: [1, 1], basketball: [1, 2], blaster: [1, 3], kite: [1, 4], puzzle: [1, 5],
    stacker: [2, 0], duck: [2, 1], boardgame: [2, 2], racecar: [2, 3], dino: [2, 4], horse: [2, 5],
    toybox: [3, 0], rocket: [3, 1], bearhead: [3, 2], gift: [3, 3], books: [3, 4], truck: [3, 5]
  };

  var FILTER_DEFS = [
    { key: 'member', column: 'Parent Member Name', names: ['Parent Member Name', 'MEMBER'], toy: 'doll' },
    { key: 'po', column: 'Member PO Number', names: ['Member PO Number', 'MEMBER PO#'], toy: 'gift' },
    { key: 'part', column: 'Vendor Part Number', names: ['Vendor Part Number'], toy: 'puzzle' }
  ];

  var STATUSES = [
    { key: 'delivered', label: 'Delivered', color: '#0aac23', icon: '<path d="M3.5 8.5 6.5 11.5 12.5 4.5"/>' },
    { key: 'transit', label: 'In Transit', color: '#257de0', icon: '<path d="M3 8h9M9 5l3 3-3 3"/>' },
    { key: 'delayed', label: 'Delayed', color: '#dc3c3d', icon: '<path d="M8 3.5v5.5M8 12.3v.2"/>' },
    { key: 'pending', label: 'Not Yet Shipped', color: '#fbb315', icon: '<circle cx="8" cy="8" r="4.5"/><path d="M8 5.8V8l1.6 1"/>' },
    { key: 'unknown', label: 'No Status Info', color: '#9aa3b5', icon: '<path d="M6.2 6.2a1.9 1.9 0 1 1 2.6 1.8c-.5.2-.8.6-.8 1.1v.4M8 12v.2"/>' }
  ];
  var STATUS_BY_KEY = {};
  STATUSES.forEach(function (s) { STATUS_BY_KEY[s.key] = s; });
  var STATUS_PRIORITY = { delayed: 0, transit: 1, pending: 2, delivered: 3, unknown: 4 };

  var SEQ_RAMP = ['#d4e5fb', '#a6c9f4', '#74a9ea', '#4489dc', '#1f62b8'];
  var NO_DATA_FILL = '#eef3fa';

  var STATE_NAMES = {
    AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut',
    DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois',
    IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
    MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana',
    NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York',
    NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania',
    RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah',
    VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
    PR: 'Puerto Rico'
  };
  var NAME_TO_ABBR = {};
  Object.keys(STATE_NAMES).forEach(function (a) { NAME_TO_ABBR[STATE_NAMES[a].toLowerCase()] = a; });
  var NAMES_LONGEST_FIRST = Object.keys(NAME_TO_ABBR).sort(function (a, b) { return b.length - a.length; });

  var ZIP3 = [
    [5, 5, 'NY'], [6, 9, 'PR'], [10, 27, 'MA'], [28, 29, 'RI'], [30, 38, 'NH'], [39, 49, 'ME'], [50, 54, 'VT'],
    [55, 55, 'MA'], [56, 59, 'VT'], [60, 69, 'CT'], [70, 89, 'NJ'], [100, 149, 'NY'], [150, 196, 'PA'],
    [197, 199, 'DE'], [200, 200, 'DC'], [201, 201, 'VA'], [202, 205, 'DC'], [206, 219, 'MD'], [220, 246, 'VA'],
    [247, 268, 'WV'], [270, 289, 'NC'], [290, 299, 'SC'], [300, 319, 'GA'], [320, 349, 'FL'], [350, 369, 'AL'],
    [370, 385, 'TN'], [386, 397, 'MS'], [398, 399, 'GA'], [400, 427, 'KY'], [430, 459, 'OH'], [460, 479, 'IN'],
    [480, 499, 'MI'], [500, 528, 'IA'], [530, 549, 'WI'], [550, 567, 'MN'], [569, 569, 'DC'], [570, 577, 'SD'],
    [580, 588, 'ND'], [590, 599, 'MT'], [600, 629, 'IL'], [630, 658, 'MO'], [660, 679, 'KS'], [680, 693, 'NE'],
    [700, 714, 'LA'], [716, 729, 'AR'], [730, 749, 'OK'], [750, 799, 'TX'], [800, 816, 'CO'], [820, 831, 'WY'],
    [832, 838, 'ID'], [840, 847, 'UT'], [850, 865, 'AZ'], [870, 884, 'NM'], [885, 885, 'TX'], [889, 898, 'NV'],
    [900, 961, 'CA'], [967, 968, 'HI'], [970, 979, 'OR'], [980, 994, 'WA'], [995, 999, 'AK']
  ];

  var CITY_TO_STATE = [
    ['los angeles', 'CA'], ['long beach', 'CA'], ['oakland', 'CA'], ['san pedro', 'CA'], ['seattle', 'WA'],
    ['tacoma', 'WA'], ['houston', 'TX'], ['dallas', 'TX'], ['laredo', 'TX'], ['savannah', 'GA'], ['atlanta', 'GA'],
    ['charleston', 'SC'], ['norfolk', 'VA'], ['newark', 'NJ'], ['new york', 'NY'], ['miami', 'FL'],
    ['jacksonville', 'FL'], ['chicago', 'IL'], ['baltimore', 'MD'], ['boston', 'MA'], ['philadelphia', 'PA'],
    ['memphis', 'TN'], ['kansas city', 'MO'], ['st. louis', 'MO'], ['st louis', 'MO'], ['denver', 'CO'],
    ['columbus', 'OH'], ['detroit', 'MI'], ['minneapolis', 'MN'], ['salt lake', 'UT'], ['phoenix', 'AZ'],
    ['new orleans', 'LA'], ['mobile', 'AL'], ['portland', 'OR']
  ];

  var rows = [];
  var columns = [];
  var colType = {};
  var filterCol = {};
  var applied = {};
  var filteredIdx = [];
  var tableIdx = [];
  var searchCache = null;
  var sort = { col: null, dir: 1 };
  var page = 0;
  var pageSize = 50;

  var detect = {};
  var rowState = [];
  var rowOrigin = [];
  var rowStatus = [];
  var rowUnits = [];

  var topo = null;
  var mapDirty = true;
  var mapMetric = 'lines';
  var statusOn = {};
  STATUSES.forEach(function (s) { statusOn[s.key] = true; });
  var selectedState = null;
  var zoom = null;

  FILTER_DEFS.forEach(function (f) { applied[f.key] = new Set(); });

  function $(id) { return document.getElementById(id); }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function toyEl(name, sizeCls) {
    var t = TOY[name] || TOY.teddy;
    var s = el('span', 'toy ' + (sizeCls || 'toy-sm'));
    s.style.setProperty('--r', t[0]);
    s.style.setProperty('--c', t[1]);
    s.setAttribute('aria-hidden', 'true');
    return s;
  }

  function statusDot(key) {
    var st = STATUS_BY_KEY[key];
    var d = el('span', 'status-dot' + (key === 'pending' ? ' pending' : ''));
    d.style.background = st.color;
    d.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true">' + st.icon + '</svg>';
    return d;
  }

  function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9#]+/g, ' ').trim(); }

  function isBlank(v) { return v == null || (typeof v === 'string' && v.trim() === ''); }

  function keyOf(v) { return isBlank(v) ? '(Blank)' : String(v); }

  var fmtInt = new Intl.NumberFormat('en-US');
  var fmtDec = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  var fmtCompact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
  var fmtPct = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 0 });
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function fmtNum(n) { return Number.isInteger(n) ? fmtInt.format(n) : fmtDec.format(n); }

  var DATE_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/;
  var US_DATE_RE = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})(?:\s|$)/;

  function parseDate(v) {
    if (isBlank(v)) return NaN;
    var s = String(v).trim();
    var m = s.match(DATE_RE);
    if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]);
    m = s.match(US_DATE_RE);
    if (m) {
      var y = +m[3];
      if (y < 100) y += 2000;
      return Date.UTC(y, +m[1] - 1, +m[2]);
    }
    return NaN;
  }

  function fmtDate(v) {
    var s = String(v).trim();
    var m = s.match(DATE_RE);
    if (!m) return s;
    var out = MONTHS[+m[2] - 1] + ' ' + (+m[3]) + ', ' + m[1];
    if (m[4] && !(m[4] === '00' && m[5] === '00' && (!m[6] || m[6] === '00'))) {
      var h = +m[4];
      out += ' ' + ((h % 12) || 12) + ':' + m[5] + (h < 12 ? ' AM' : ' PM');
    }
    return out;
  }

  var now = new Date();
  var TODAY = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

  function isNumeric(v) {
    if (typeof v === 'number') return isFinite(v);
    if (typeof v !== 'string') return false;
    var s = v.trim();
    if (!/^-?\d+(\.\d+)?$/.test(s)) return false;
    return !(s.length > 1 && s[0] === '0' && s[1] !== '.');
  }

  var ID_LIKE = /(number|num|no|#|id|code|zip|postal|upc|ean|sku|part|po|so|year|label|phone)$|^(po|so|upc|sku|zip|id)\b/;

  function formatCell(col, v) {
    if (isBlank(v)) return null;
    var t = colType[col];
    if (t === 'number') return fmtNum(Number(v));
    if (t === 'date') return fmtDate(v);
    return String(v);
  }

  function inferTypes() {
    columns.forEach(function (c) {
      var seen = 0, nums = 0, dates = 0;
      for (var i = 0; i < rows.length && seen < 600; i++) {
        var v = rows[i][c];
        if (isBlank(v)) continue;
        seen++;
        if (isNumeric(v)) nums++;
        else if (typeof v === 'string' && (DATE_RE.test(v.trim()) || US_DATE_RE.test(v.trim()))) dates++;
      }
      var n = norm(c);
      if (seen && nums === seen) colType[c] = ID_LIKE.test(n) ? 'id' : 'number';
      else if (seen && dates === seen) colType[c] = 'date';
      else colType[c] = 'text';
    });
  }

  function findCol(include, exclude, types) {
    for (var i = 0; i < include.length; i++) {
      for (var j = 0; j < columns.length; j++) {
        var c = columns[j], n = norm(c);
        if (!include[i].test(n)) continue;
        if (exclude && exclude.test(n)) continue;
        if (types && types.indexOf(colType[c]) < 0) continue;
        return c;
      }
    }
    return null;
  }

  function findCols(include, exclude) {
    var out = [];
    include.forEach(function (re) {
      columns.forEach(function (c) {
        var n = norm(c);
        if (re.test(n) && !(exclude && exclude.test(n)) && out.indexOf(c) < 0) out.push(c);
      });
    });
    return out;
  }

  function resolveFilterColumns() {
    FILTER_DEFS.forEach(function (f) {
      var hit = null;
      f.names.forEach(function (name) {
        var want = norm(name);
        hit = hit || columns.filter(function (c) { return c === name; })[0] ||
          columns.filter(function (c) { return norm(c) === want; })[0] || null;
      });
      f.names.forEach(function (name) {
        var want = norm(name);
        hit = hit || columns.filter(function (c) { return norm(c).indexOf(want) >= 0; })[0] || null;
      });
      filterCol[f.key] = hit;
    });
  }

  function detectMapColumns() {
    var originWords = /origin|from|port|warehouse|vendor|supplier|factory|load|pickup|pick up|bill to|billing|remit/;
    detect.stateCols = findCols([
      /^(ship to|shipto|delivery|deliver to|dest|destination|consignee|store|member|customer|dc)? ?states?( code| abbr| abbreviation)?$/,
      /^st$/, /\bstates?\b/, /\bprovince\b/
    ], /status|statement|origin|from|vendor|supplier|bill/);
    detect.zipCols = findCols([/(ship to|deliver|dest|store|member|customer)?.*\b(zip|postal)/], originWords);
    detect.addrCols = findCols([
      /deliver(y)? address|ship to address|shipto address|destination address/,
      /address/, /^destination$|destination(?! port)/, /ship to|shipto|deliver to|consignee/, /\bcity\b/,
      /\blocation\b/, /\bdc\b|distribution center|store name/
    ], new RegExp(originWords.source + '|\\bid\\b|number|\\bno\\b|code|#|date|\\beta\\b|\\bata\\b'));
    detect.originCols = findCols([
      /port of destination/, /port of discharge/, /^origin$|origin (city|state|location|port)/, /ship from|shipped from/,
      /warehouse|shipping point|from location|from state/
    ], /date|eta|ata|etd|atd/);

    detect.status = findCol([/(^| )(shipment |shipping |delivery |order |line |tracking )?(status|milestone|stage)$/,
      /\b(status|milestone)\b/], /member|credit|pay|invoice|account|vendor/);
    detect.delivered = findCol([/deliver(ed|y) date|date deliver|delivered on|actual deliver|received date|receipt date|date received|pod date/,
      /^ata$/, /\bata\b(?!.*(port|discharge))/], /req|request|sched|promis|expect|target|est|eta|origin/);
    detect.shipped = findCol([/ship(ped)? date|date shipped|actual ship|ship confirm/, /^atd$|origin atd|\batd\b/],
      /req|request|sched|promis|expect|target|est|need|cancel|eta/);
    detect.due = findCol([/^eta$/, /\beta\b(?!.*(port|discharge))/, /expected deliv|estimated deliv|est deliv|promise|due date|need by|must arrive|requested deliv/,
      /req(uested)? ship|ship by|requested ship|cancel date/]);
    detect.shippedQty = findCol([/ship(ped)? (qty|quantity|units|pcs|pieces)|(qty|quantity|units) shipped/], null, ['number', 'id']);
    detect.orderedQty = findCol([/order(ed)? (qty|quantity|units|pcs)|(qty|quantity|units) ordered/, /^(qty|q ty|quantity|units|pcs|pieces)$/,
      /\b(qty|quantity)\b/], /case|pack|inner|master|pallet|overage|short|ship/, ['number', 'id']);
    detect.units = detect.shippedQty || detect.orderedQty;
    detect.arrival = findCol([/eta to destination port|eta to dest/, /eta to discharge port|eta to port/, /^eta$/], null, ['date']);
  }

  function zipToState(zip) {
    var z = parseInt(String(zip).slice(0, 3), 10);
    if (isNaN(z)) return null;
    for (var i = 0; i < ZIP3.length; i++) if (z >= ZIP3[i][0] && z <= ZIP3[i][1]) return ZIP3[i][2];
    return null;
  }

  function parseLocation(v, allowCity) {
    if (isBlank(v)) return null;
    var s = String(v).trim();
    var u = s.toUpperCase();
    if (/^[A-Z]{2}$/.test(u)) return STATE_NAMES[u] ? u : null;
    var lower = s.toLowerCase();
    if (NAME_TO_ABBR[lower]) return NAME_TO_ABBR[lower];
    var m = u.match(/(?:,|\s)\s*([A-Z]{2})\.?\s*,?\s+(\d{5})(?:-\d{4})?\b/);
    if (m && STATE_NAMES[m[1]]) return m[1];
    m = u.match(/,\s*([A-Z]{2})\.?\s*(?:,|$|\s+USA?\b|\s+UNITED STATES)/);
    if (m && STATE_NAMES[m[1]]) return m[1];
    m = u.match(/\b(\d{5})(?:-\d{4})?\s*,?\s*(?:USA?|UNITED STATES)?\s*$/);
    if (m) { var z = zipToState(m[1]); if (z) return z; }
    for (var i = 0; i < NAMES_LONGEST_FIRST.length; i++) {
      var nm = NAMES_LONGEST_FIRST[i];
      var idx = lower.indexOf(', ' + nm);
      if (idx >= 0) return NAME_TO_ABBR[nm];
    }
    if (allowCity) {
      for (var j = 0; j < CITY_TO_STATE.length; j++) if (lower.indexOf(CITY_TO_STATE[j][0]) >= 0) return CITY_TO_STATE[j][1];
    }
    return null;
  }

  function classifyStatusText(v) {
    if (isBlank(v)) return null;
    var s = String(v).toLowerCase();
    if (/delay|late|hold|exception|backorder|back order|past due|overdue|missed|stuck|issue|short/.test(s)) return 'delayed';
    if (/deliver|receiv|complete|closed|\bpod\b|invoiced|arrived at (dest|dc|store|customer)|fulfilled|done/.test(s)) return 'delivered';
    if (/transit|shipped|ship|dispatch|depart|in route|en route|enroute|out for|sail|loaded|picked up|vessel|on water|arriv|tender|customs|rail|truck|port/.test(s)) return 'transit';
    if (/open|pending|not shipped|new|booked|order|process|allocat|released|confirm|planned|wait|unship|created/.test(s)) return 'pending';
    return null;
  }

  function deriveRowFields() {
    var dest = [].concat(detect.stateCols, detect.zipCols, detect.addrCols);
    rowState = new Array(rows.length);
    rowOrigin = new Array(rows.length);
    rowStatus = new Array(rows.length);
    rowUnits = new Array(rows.length);
    detect.destUsed = {};
    detect.originUsed = {};

    rows.forEach(function (r, i) {
      var st = null;
      for (var a = 0; a < dest.length && !st; a++) {
        var col = dest[a];
        var v = r[col];
        if (detect.zipCols.indexOf(col) >= 0) st = isBlank(v) ? null : zipToState(String(v).trim().padStart(5, '0'));
        else st = parseLocation(v, detect.addrCols.indexOf(col) >= 0);
        if (st) detect.destUsed[col] = true;
      }
      rowState[i] = st;

      var org = null;
      for (var b = 0; b < detect.originCols.length && !org; b++) {
        org = parseLocation(r[detect.originCols[b]], true);
        if (org) detect.originUsed[detect.originCols[b]] = true;
      }
      rowOrigin[i] = org;

      var u = detect.units ? Number(r[detect.units]) : 0;
      rowUnits[i] = isFinite(u) ? u : 0;

      rowStatus[i] = deriveStatus(r);
    });
  }

  function deriveStatus(r) {
    if (detect.status) {
      var s = classifyStatusText(r[detect.status]);
      if (s) {
        var dueAt = detect.due ? parseDate(r[detect.due]) : NaN;
        if (s !== 'delivered' && !isNaN(dueAt) && dueAt < TODAY) return 'delayed';
        return s;
      }
    }
    if (detect.delivered && !isNaN(parseDate(r[detect.delivered]))) return 'delivered';
    var hasDateCols = detect.shipped || detect.shippedQty || detect.due;
    if (!hasDateCols) return 'unknown';
    var shipped = (detect.shipped && !isNaN(parseDate(r[detect.shipped]))) ||
      (detect.shippedQty && Number(r[detect.shippedQty]) > 0);
    var due = detect.due ? parseDate(r[detect.due]) : NaN;
    if (shipped) return (!isNaN(due) && due < TODAY && detect.due !== detect.shipped) ? 'delayed' : 'transit';
    if (!isNaN(due) && due < TODAY) return 'delayed';
    return detect.shipped || detect.shippedQty ? 'pending' : 'unknown';
  }

  function rowPasses(i, exceptKey) {
    for (var k = 0; k < FILTER_DEFS.length; k++) {
      var f = FILTER_DEFS[k];
      if (f.key === exceptKey) continue;
      var set = applied[f.key];
      if (!set.size || !filterCol[f.key]) continue;
      if (!set.has(keyOf(rows[i][filterCol[f.key]]))) return false;
    }
    return true;
  }

  function computeFiltered() {
    filteredIdx = [];
    for (var i = 0; i < rows.length; i++) if (rowPasses(i)) filteredIdx.push(i);
  }

  function refreshAll() {
    computeFiltered();
    renderFilterButtons();
    page = 0;
    buildTableIndex();
    renderTable();
    renderHeroKpis();
    mapDirty = true;
    if (!$('panel-map').hidden) renderMapTab();
    var active = FILTER_DEFS.filter(function (f) { return applied[f.key].size > 0; }).length;
    $('reset-all').disabled = !active;
    $('reset-all').title = active ? 'Clear all ' + active + ' active filter' + (active === 1 ? '' : 's') : 'No filters applied';
    $('reset-count').hidden = !active;
    $('reset-count').textContent = active;
  }

  function fmtShortDate(ms) {
    var d = new Date(ms);
    return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear();
  }

  function renderHeroKpis() {
    var host = $('hero-kpis');
    host.textContent = '';
    var pos = new Set(), members = new Set(), units = 0, transit = 0, nextArrival = NaN;
    var MIN_REAL_DATE = Date.UTC(2000, 0, 1);
    filteredIdx.forEach(function (i) {
      var r = rows[i];
      if (filterCol.po && !isBlank(r[filterCol.po])) pos.add(String(r[filterCol.po]));
      if (filterCol.member && !isBlank(r[filterCol.member])) members.add(String(r[filterCol.member]));
      units += rowUnits[i];
      if (rowStatus[i] === 'transit') transit++;
      if (detect.arrival && rowStatus[i] !== 'delivered') {
        var t = parseDate(r[detect.arrival]);
        if (!isNaN(t) && t >= TODAY && t > MIN_REAL_DATE && (isNaN(nextArrival) || t < nextArrival)) nextArrival = t;
      }
    });
    var lines = filteredIdx.length;

    var cards = [
      {
        toy: 'gift', peek: 'books', accent: 'var(--red)', label: 'Member POs',
        value: filterCol.po ? fmtInt.format(pos.size) : '—',
        note: filterCol.member ? 'from ' + fmtInt.format(members.size) + (members.size === 1 ? ' member' : ' members') : 'Distinct PO numbers'
      },
      {
        toy: 'toybox', peek: 'blocks', accent: 'var(--yellow)', label: detect.units ? unitsLabel() : 'Order lines',
        value: detect.units ? fmtInt.format(units) : fmtInt.format(lines),
        note: fmtInt.format(lines) + (lines === 1 ? ' order line' : ' order lines')
      },
      {
        toy: 'rocket', peek: 'truck', accent: 'var(--blue)', label: 'In transit',
        value: fmtInt.format(transit) + (lines ? ' · ' + fmtPct.format(transit / lines) : ''),
        note: !isNaN(nextArrival) ? 'Next arrival ' + fmtShortDate(nextArrival) : (lines ? 'of ' + fmtInt.format(lines) + ' lines' : 'No lines')
      }
    ];
    if (!isNaN(nextArrival)) cards[2].title = 'Earliest upcoming “' + String(detect.arrival).trim() + '” among lines not yet delivered';

    cards.forEach(function (c) {
      var card = el('div', 'hero-kpi');
      card.style.setProperty('--accent', c.accent);
      if (c.title) card.title = c.title;
      var peek = toyEl(c.peek, 'toy-peek');
      card.appendChild(peek);
      card.appendChild(toyEl(c.toy, 'toy-md'));
      var txt = el('div', 'hero-kpi-text');
      txt.appendChild(el('div', 'hero-kpi-label', c.label));
      txt.appendChild(el('div', 'hero-kpi-value', c.value));
      txt.appendChild(el('div', 'hero-kpi-note', c.note));
      card.appendChild(txt);
      host.appendChild(card);
    });
  }

  var filterUI = {};
  var openKey = null;

  function buildFilters() {
    var host = $('filters');
    FILTER_DEFS.forEach(function (f) {
      var wrap = el('div', 'filter');
      var btn = el('button', 'filter-btn');
      btn.type = 'button';
      btn.setAttribute('aria-haspopup', 'dialog');
      btn.setAttribute('aria-expanded', 'false');
      btn.appendChild(toyEl(f.toy, 'toy-xs'));
      var txt = el('span', 'filter-text');
      txt.appendChild(el('span', 'filter-label', f.column));
      var val = el('span', 'filter-value', 'All');
      txt.appendChild(val);
      btn.appendChild(txt);
      var badge = el('span', 'filter-badge');
      badge.hidden = true;
      btn.appendChild(badge);
      var chev = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      chev.setAttribute('viewBox', '0 0 12 12');
      chev.setAttribute('class', 'chev');
      chev.innerHTML = '<path d="m3 4.5 3 3 3-3"/>';
      btn.appendChild(chev);
      wrap.appendChild(btn);
      host.appendChild(wrap);

      if (!filterCol[f.key]) {
        btn.disabled = true;
        val.textContent = 'Column not found';
        btn.title = 'The dataset has no "' + f.column + '" column.';
      }

      btn.addEventListener('click', function () {
        if (openKey === f.key) closePopover();
        else openPopover(f);
      });
      filterUI[f.key] = { wrap: wrap, btn: btn, val: val, badge: badge, pop: null };
    });

    document.addEventListener('mousedown', function (e) {
      if (!openKey) return;
      if (!filterUI[openKey].wrap.contains(e.target)) closePopover();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && openKey) {
        var k = openKey;
        closePopover();
        filterUI[k].btn.focus();
      }
    });
    $('reset-all').addEventListener('click', function () {
      FILTER_DEFS.forEach(function (f) { applied[f.key] = new Set(); });
      refreshAll();
    });
  }

  function renderFilterButtons() {
    FILTER_DEFS.forEach(function (f) {
      var ui = filterUI[f.key];
      if (!filterCol[f.key]) return;
      var set = applied[f.key];
      ui.btn.classList.toggle('active', set.size > 0);
      if (!set.size) { ui.val.textContent = 'All'; ui.badge.hidden = true; }
      else if (set.size === 1) { ui.val.textContent = Array.from(set)[0]; ui.badge.hidden = true; }
      else { ui.val.textContent = set.size + ' selected'; ui.badge.textContent = set.size; ui.badge.hidden = false; }
    });
  }

  function optionCounts(f) {
    var col = filterCol[f.key];
    var counts = new Map();
    for (var i = 0; i < rows.length; i++) {
      if (!rowPasses(i, f.key)) continue;
      var k = keyOf(rows[i][col]);
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    applied[f.key].forEach(function (k) { if (!counts.has(k)) counts.set(k, 0); });
    var keys = Array.from(counts.keys()).sort(function (a, b) {
      if (a === '(Blank)') return 1;
      if (b === '(Blank)') return -1;
      return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
    });
    return { keys: keys, counts: counts };
  }

  var MAX_VISIBLE_OPTIONS = 400;

  function openPopover(f) {
    closePopover();
    openKey = f.key;
    var ui = filterUI[f.key];
    ui.btn.setAttribute('aria-expanded', 'true');

    var opts = optionCounts(f);
    var pending = new Set(applied[f.key]);
    var query = '';

    var pop = el('div', 'popover');
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', f.column + ' filter');

    var search = el('label', 'pop-search');
    search.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3 3"/></svg>';
    var input = el('input');
    input.type = 'search';
    input.placeholder = 'Search ' + f.column + '…';
    input.setAttribute('aria-label', 'Search ' + f.column);
    search.appendChild(input);
    pop.appendChild(search);

    var actions = el('div', 'pop-actions');
    var bAll = el('button', 'btn btn-secondary btn-sm', 'Select all');
    var bContains = el('button', 'btn btn-secondary btn-sm', 'Select all that contains…');
    var bClear = el('button', 'btn btn-secondary btn-sm', 'Clear');
    [bAll, bContains, bClear].forEach(function (b) { b.type = 'button'; actions.appendChild(b); });
    bAll.title = 'Check every value in the list';
    bContains.title = 'Type in the search box first. Replaces the selection with every value that contains the search text.';
    bClear.title = 'Uncheck everything (no filter = show all)';
    pop.appendChild(actions);

    var meta = el('div', 'pop-meta');
    var metaLeft = el('span');
    var metaRight = el('span');
    meta.appendChild(metaLeft);
    meta.appendChild(metaRight);
    pop.appendChild(meta);

    var list = el('div', 'pop-list');
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', f.column + ' values');
    pop.appendChild(list);

    var foot = el('div', 'pop-foot');
    var bCancel = el('button', 'btn btn-ghost', 'Cancel');
    var bApply = el('button', 'btn btn-primary', 'Apply');
    bCancel.type = bApply.type = 'button';
    foot.appendChild(bCancel);
    foot.appendChild(bApply);
    pop.appendChild(foot);

    function matches() {
      if (!query) return opts.keys;
      var q = query.toLowerCase();
      return opts.keys.filter(function (k) { return k.toLowerCase().indexOf(q) >= 0; });
    }

    function renderList() {
      var m = matches();
      list.textContent = '';
      var frag = document.createDocumentFragment();
      var q = query.toLowerCase();
      m.slice(0, MAX_VISIBLE_OPTIONS).forEach(function (k) {
        var row = el('label', 'opt');
        var cb = el('input');
        cb.type = 'checkbox';
        cb.checked = pending.has(k);
        cb.addEventListener('change', function () {
          if (cb.checked) pending.add(k); else pending.delete(k);
          renderMeta();
        });
        row.appendChild(cb);
        var t = el('span', 'opt-text');
        t.title = k;
        var at = q ? k.toLowerCase().indexOf(q) : -1;
        if (at >= 0) {
          t.appendChild(document.createTextNode(k.slice(0, at)));
          t.appendChild(el('mark', null, k.slice(at, at + q.length)));
          t.appendChild(document.createTextNode(k.slice(at + q.length)));
        } else {
          t.textContent = k;
        }
        row.appendChild(t);
        row.appendChild(el('span', 'opt-count', fmtInt.format(opts.counts.get(k) || 0)));
        frag.appendChild(row);
      });
      list.appendChild(frag);
      if (!m.length) list.appendChild(el('div', 'pop-more', 'No values match “' + query + '”'));
      else if (m.length > MAX_VISIBLE_OPTIONS) {
        list.appendChild(el('div', 'pop-more', 'Showing ' + fmtInt.format(MAX_VISIBLE_OPTIONS) + ' of ' +
          fmtInt.format(m.length) + '. Type to narrow the list; “Select all” buttons still include every match.'));
      }
      renderMeta();
    }

    function renderMeta() {
      metaLeft.textContent = pending.size ? fmtInt.format(pending.size) + ' of ' + fmtInt.format(opts.keys.length) + ' selected'
        : 'None selected (shows all)';
      metaRight.textContent = query ? fmtInt.format(matches().length) + ' match' : fmtInt.format(opts.keys.length) + ' values';
      bContains.disabled = !query;
      bContains.textContent = query ? 'Select all containing “' + (query.length > 14 ? query.slice(0, 14) + '…' : query) + '”'
        : 'Select all that contains…';
    }

    input.addEventListener('input', function () { query = input.value.trim(); renderList(); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); apply(); } });
    bAll.addEventListener('click', function () { pending = new Set(opts.keys); renderList(); });
    bContains.addEventListener('click', function () { pending = new Set(matches()); renderList(); });
    bClear.addEventListener('click', function () { pending = new Set(); query = ''; input.value = ''; renderList(); input.focus(); });
    bCancel.addEventListener('click', function () { closePopover(); ui.btn.focus(); });
    bApply.addEventListener('click', apply);

    function apply() {
      var allPicked = pending.size >= opts.keys.length && opts.keys.every(function (k) { return pending.has(k); });
      applied[f.key] = allPicked ? new Set() : pending;
      closePopover();
      ui.btn.focus();
      refreshAll();
    }

    ui.wrap.appendChild(pop);
    ui.pop = pop;
    var r = pop.getBoundingClientRect();
    if (r.right > window.innerWidth - 8) { pop.style.left = 'auto'; pop.style.right = '0'; }
    renderList();
    input.focus();
  }

  function closePopover() {
    if (!openKey) return;
    var ui = filterUI[openKey];
    if (ui.pop) ui.pop.remove();
    ui.pop = null;
    ui.btn.setAttribute('aria-expanded', 'false');
    openKey = null;
  }

  function buildTableHead() {
    var head = $('grid-head');
    head.textContent = '';
    columns.forEach(function (c, i) {
      var th = el('th', (colType[c] === 'number' ? 'num' : '') + (i === 0 ? ' first-col' : ''));
      th.scope = 'col';
      var b = el('button');
      b.type = 'button';
      b.appendChild(el('span', null, c));
      var arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      arrow.setAttribute('viewBox', '0 0 10 10');
      arrow.setAttribute('class', 'sort');
      arrow.innerHTML = '<path d="M2 6.5 5 3.5l3 3"/>';
      b.appendChild(arrow);
      b.title = 'Sort by ' + c;
      b.addEventListener('click', function () {
        if (sort.col !== c) { sort.col = c; sort.dir = 1; }
        else if (sort.dir === 1) sort.dir = -1;
        else { sort.col = null; sort.dir = 1; }
        page = 0;
        buildTableIndex();
        renderTable();
      });
      th.appendChild(b);
      head.appendChild(th);
    });
  }

  function buildTableIndex() {
    var q = $('quick-search').value.trim().toLowerCase();
    var idx = filteredIdx;
    if (q) {
      if (!searchCache) {
        searchCache = rows.map(function (r) {
          return columns.map(function (c) {
            var v = r[c];
            if (isBlank(v)) return '';
            return colType[c] === 'date' ? String(v) + ' ' + fmtDate(v) : String(v);
          }).join('\u0001').toLowerCase();
        });
      }
      idx = idx.filter(function (i) { return searchCache[i].indexOf(q) >= 0; });
    } else {
      idx = idx.slice();
    }
    if (sort.col) {
      var c = sort.col, t = colType[c], dir = sort.dir;
      var key = function (i) {
        var v = rows[i][c];
        if (isBlank(v)) return null;
        if (t === 'number' || t === 'id') return Number(v);
        if (t === 'date') return parseDate(v);
        return String(v);
      };
      var keyed = idx.map(function (i) { return { i: i, k: key(i) }; });
      keyed.sort(function (a, b) {
        if (a.k === null || (typeof a.k === 'number' && isNaN(a.k))) return 1;
        if (b.k === null || (typeof b.k === 'number' && isNaN(b.k))) return -1;
        if (typeof a.k === 'number') return (a.k - b.k) * dir;
        return a.k.localeCompare(b.k, undefined, { numeric: true, sensitivity: 'base' }) * dir;
      });
      idx = keyed.map(function (o) { return o.i; });
    }
    tableIdx = idx;
  }

  function renderTable() {
    var body = $('grid-body');
    body.textContent = '';
    var pages = Math.max(1, Math.ceil(tableIdx.length / pageSize));
    if (page >= pages) page = pages - 1;
    var start = page * pageSize;
    var slice = tableIdx.slice(start, start + pageSize);

    Array.prototype.forEach.call($('grid-head').children, function (th, i) {
      if (columns[i] === sort.col) th.setAttribute('aria-sort', sort.dir === 1 ? 'ascending' : 'descending');
      else th.removeAttribute('aria-sort');
    });

    if (!slice.length) {
      var tr = el('tr');
      var td = el('td', 'no-rows');
      td.colSpan = Math.max(1, columns.length);
      var inner = el('div');
      inner.style.position = 'sticky';
      inner.style.left = '0';
      inner.style.width = 'min(100%, 90vw)';
      inner.appendChild(toyEl('duck', 'toy-lg'));
      inner.appendChild(el('div', null, 'No orders match these filters.'));
      td.appendChild(inner);
      tr.appendChild(td);
      body.appendChild(tr);
    } else {
      var frag = document.createDocumentFragment();
      slice.forEach(function (ri) {
        var r = rows[ri];
        var tr2 = el('tr');
        columns.forEach(function (c, ci) {
          var txt = formatCell(c, r[c]);
          var cell = el('td', (colType[c] === 'number' ? 'num' : '') + (ci === 0 ? ' first-col' : '') + (txt === null ? ' empty' : ''));
          cell.textContent = txt === null ? '—' : txt;
          if (txt && txt.length > 40) cell.title = txt;
          tr2.appendChild(cell);
        });
        frag.appendChild(tr2);
      });
      body.appendChild(frag);
    }

    $('row-count').textContent = fmtInt.format(tableIdx.length) + (tableIdx.length === 1 ? ' row' : ' rows') +
      (tableIdx.length !== rows.length ? ' of ' + fmtInt.format(rows.length) : '');
    $('page-label').textContent = 'Page ' + fmtInt.format(page + 1) + ' of ' + fmtInt.format(pages);
    $('page-first').disabled = $('page-prev').disabled = page === 0;
    $('page-last').disabled = $('page-next').disabled = page >= pages - 1;
  }

  function wireTableControls() {
    var t;
    $('quick-search').addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () { page = 0; buildTableIndex(); renderTable(); }, 180);
    });
    $('page-size').addEventListener('change', function (e) { pageSize = +e.target.value; page = 0; renderTable(); });
    $('page-first').addEventListener('click', function () { page = 0; renderTable(); });
    $('page-prev').addEventListener('click', function () { page = Math.max(0, page - 1); renderTable(); });
    $('page-next').addEventListener('click', function () { page++; renderTable(); });
    $('page-last').addEventListener('click', function () { page = Number.MAX_SAFE_INTEGER; renderTable(); });
  }

  function csvCell(v) {
    if (isBlank(v)) return '';
    var s = String(v);
    if (/^[=+\-@\t\r]/.test(s) && !isNumeric(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function downloadCsv(idx, cols, suffix) {
    var lines = [cols.map(function (c) { return csvCell(String(c).trim()); }).join(',')];
    idx.forEach(function (i) { lines.push(cols.map(function (c) { return csvCell(rows[i][c]); }).join(',')); });
    var blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'toy-tracking-' + suffix + '-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  }

  var EXPORT_COLS_KEY = 'toyTrackingReport.exportColumns';
  var exportCols = null;

  function loadExportCols() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(EXPORT_COLS_KEY)); } catch (e) { saved = null; }
    var picked = Array.isArray(saved) ? saved.filter(function (c) { return columns.indexOf(c) >= 0; }) : [];
    exportCols = new Set(picked.length ? picked : columns);
  }

  function saveExportCols() {
    try { localStorage.setItem(EXPORT_COLS_KEY, JSON.stringify(Array.from(exportCols))); } catch (e) {  }
  }

  function exportRowMode() {
    var r = document.querySelector('input[name="export-rows"]:checked');
    return r ? r.value : 'view';
  }

  function updateExportSummary() {
    var n = exportRowMode() === 'all' ? rows.length : tableIdx.length;
    var c = exportCols.size;
    $('export-summary').textContent = fmtInt.format(n) + (n === 1 ? ' row' : ' rows') + ' × ' + c + (c === 1 ? ' column' : ' columns');
    $('cols-count').textContent = c + ' of ' + columns.length + ' selected';
    $('export-go').disabled = !c || !n;
    $('export-go-label').textContent = !c ? 'Pick at least one column' : !n ? 'No rows to export' : 'Download ' + fmtInt.format(n) + (n === 1 ? ' row' : ' rows');
  }

  function renderExportCols() {
    var q = $('cols-search').value.trim().toLowerCase();
    var list = $('cols-list');
    list.textContent = '';
    var shown = columns.filter(function (c) { return !q || c.toLowerCase().indexOf(q) >= 0; });
    shown.forEach(function (c) {
      var row = el('label', 'opt');
      var cb = el('input');
      cb.type = 'checkbox';
      cb.checked = exportCols.has(c);
      cb.addEventListener('change', function () {
        if (cb.checked) exportCols.add(c); else exportCols.delete(c);
        saveExportCols();
        updateExportSummary();
      });
      row.appendChild(cb);
      var t = el('span', 'opt-text', String(c).trim());
      t.title = String(c).trim();
      row.appendChild(t);
      list.appendChild(row);
    });
    if (!shown.length) list.appendChild(el('div', 'empty-note', 'No columns match “' + q + '”'));
    $('cols-all').textContent = q ? 'Select shown' : 'Select all';
    $('cols-none').textContent = q ? 'Clear shown' : 'Clear';
    return shown;
  }

  function wireExport() {
    var dlg = $('export-dialog');
    loadExportCols();

    function shownCols() {
      var q = $('cols-search').value.trim().toLowerCase();
      return columns.filter(function (c) { return !q || c.toLowerCase().indexOf(q) >= 0; });
    }

    $('export-open').addEventListener('click', function () {
      var filtered = tableIdx.length !== rows.length;
      $('rows-view-sub').textContent = fmtInt.format(tableIdx.length) + (tableIdx.length === 1 ? ' row' : ' rows') +
        (filtered ? ' · uses your filters, search and sort' : ' · no filters applied, current sort');
      $('rows-all-sub').textContent = fmtInt.format(rows.length) + ' rows · ignores filters and search';
      $('cols-search').value = '';
      renderExportCols();
      updateExportSummary();
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      $('export-go').focus();
    });

    function close() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); $('export-open').focus(); }
    $('export-close').addEventListener('click', close);
    $('export-cancel').addEventListener('click', close);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });

    Array.prototype.forEach.call(document.querySelectorAll('input[name="export-rows"]'), function (r) {
      r.addEventListener('change', updateExportSummary);
    });
    $('cols-search').addEventListener('input', renderExportCols);
    $('cols-all').addEventListener('click', function () {
      shownCols().forEach(function (c) { exportCols.add(c); });
      saveExportCols(); renderExportCols(); updateExportSummary();
    });
    $('cols-none').addEventListener('click', function () {
      shownCols().forEach(function (c) { exportCols.delete(c); });
      saveExportCols(); renderExportCols(); updateExportSummary();
    });

    $('export-go').addEventListener('click', function () {
      var cols = columns.filter(function (c) { return exportCols.has(c); });
      if (!cols.length) return;
      var all = exportRowMode() === 'all';
      var idx = all ? rows.map(function (_, i) { return i; }) : tableIdx;
      downloadCsv(idx, cols, all ? 'all' : 'filtered');
      close();
    });
  }

  function wireTabs() {
    var tabs = [$('tab-table'), $('tab-map')];
    function select(tab) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        $(t.getAttribute('aria-controls')).hidden = !on;
      });
      $('export-open').hidden = tab.id === 'tab-map';
      if (tab.id === 'tab-map') renderMapTab();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        next.focus();
        select(next);
      });
    });
  }

  function aggregate() {
    var byState = {};
    var statusTotals = {};
    STATUSES.forEach(function (s) { statusTotals[s.key] = 0; });
    var pos = new Set(), members = new Set(), parts = new Set();
    var units = 0, unmapped = 0, mappedLines = 0;
    var routes = {};
    var sameStateRoutes = 0;

    filteredIdx.forEach(function (i) {
      var s = rowStatus[i];
      statusTotals[s]++;
      var r = rows[i];
      if (filterCol.po) pos.add(keyOf(r[filterCol.po]));
      if (filterCol.member) members.add(keyOf(r[filterCol.member]));
      if (filterCol.part) parts.add(keyOf(r[filterCol.part]));
      units += rowUnits[i];
      if (!statusOn[s]) return;
      var st = rowState[i];
      if (!st) { unmapped++; return; }
      mappedLines++;
      var a = byState[st] || (byState[st] = { abbr: st, lines: 0, units: 0, pos: new Set(), status: {}, idx: [] });
      a.lines++;
      a.units += rowUnits[i];
      if (filterCol.po) a.pos.add(keyOf(r[filterCol.po]));
      a.status[s] = (a.status[s] || 0) + 1;
      a.idx.push(i);
      var o = rowOrigin[i];
      if (o && o !== st) {
        var rk = o + '>' + st;
        routes[rk] = (routes[rk] || 0) + 1;
      } else if (o) {
        sameStateRoutes++;
      }
    });
    Object.keys(byState).forEach(function (k) { byState[k].posCount = byState[k].pos.size; });
    return {
      byState: byState, statusTotals: statusTotals, pos: pos.size, members: members.size, parts: parts.size,
      units: units, unmapped: unmapped, mappedLines: mappedLines, routes: routes, sameStateRoutes: sameStateRoutes
    };
  }

  function metricValue(a) {
    if (!a) return 0;
    return mapMetric === 'units' ? a.units : mapMetric === 'pos' ? a.posCount : a.lines;
  }

  function metricLabel() {
    return mapMetric === 'units' ? unitsLabel() : mapMetric === 'pos' ? 'Member POs' : 'Order lines';
  }

  function unitsLabel() { return detect.shippedQty ? 'Units shipped' : 'Units ordered'; }

  function dominantStatus(a) {
    var best = 'unknown', n = -1;
    STATUSES.forEach(function (s) { if ((a.status[s.key] || 0) > n) { n = a.status[s.key] || 0; best = s.key; } });
    return best;
  }

  function renderMapTab() {
    if (!rows.length) return;
    var agg = aggregate();
    renderKpis(agg);
    renderStatusBreakdown(agg);
    renderMetricToggle();
    renderSide(agg);
    if (topo) drawMap(agg);
    mapDirty = false;
  }

  function renderKpis(agg) {
    var host = $('kpis');
    host.textContent = '';
    var total = filteredIdx.length;
    var tiles = [
      { toy: 'blocks', label: 'Order lines', value: fmtInt.format(total), note: total === rows.length ? 'All rows' : 'of ' + fmtInt.format(rows.length) + ' rows' },
      { toy: 'teddy', label: 'Parent members', value: filterCol.member ? fmtInt.format(agg.members) : '—', note: filterCol.member ? 'Distinct members' : 'Column not found' },
      { toy: 'puzzle', label: 'Vendor parts', value: filterCol.part ? fmtInt.format(agg.parts) : '—', note: 'Distinct part numbers' }
    ];
    var tracked = total - agg.statusTotals.unknown;
    tiles.push({
      toy: 'truck', label: 'Delivered',
      value: tracked ? fmtPct.format(agg.statusTotals.delivered / tracked) : '—',
      note: tracked ? fmtInt.format(agg.statusTotals.delivered) + ' of ' + fmtInt.format(tracked) + ' lines with a status' : 'No status columns found'
    });
    tiles.push({ toy: 'rocket', label: 'States reached', value: fmtInt.format(Object.keys(agg.byState).length), note: fmtInt.format(agg.mappedLines) + ' lines on the map' });

    tiles.forEach(function (t) {
      var c = el('div', 'card kpi');
      c.appendChild(toyEl(t.toy, 'toy-md'));
      var d = el('div');
      d.appendChild(el('div', 'kpi-label', t.label));
      d.appendChild(el('div', 'kpi-value', t.value));
      d.appendChild(el('div', 'kpi-note', t.note));
      c.appendChild(d);
      host.appendChild(c);
    });
  }

  function renderStatusBreakdown(agg) {
    var host = $('status-breakdown');
    host.textContent = '';
    var total = filteredIdx.length || 1;
    var stack = el('div', 'stack');
    stack.setAttribute('role', 'img');
    var desc = [];
    STATUSES.forEach(function (s) {
      var n = agg.statusTotals[s.key];
      if (!n) return;
      var seg = el('span');
      seg.style.width = (n / total * 100) + '%';
      seg.style.background = s.color;
      stack.appendChild(seg);
      desc.push(s.label + ' ' + fmtInt.format(n));
    });
    stack.setAttribute('aria-label', desc.join(', '));
    host.appendChild(stack);

    var list = el('div', 'status-rows');
    STATUSES.forEach(function (s) {
      var n = agg.statusTotals[s.key];
      if (!n && s.key === 'unknown') return;
      var row = el('div', 'status-row');
      row.appendChild(statusDot(s.key));
      row.appendChild(el('span', 'lbl', s.label));
      row.appendChild(el('span', 'val', fmtInt.format(n)));
      row.appendChild(el('span', 'pct', fmtPct.format(n / total)));
      list.appendChild(row);
    });
    host.appendChild(list);
    host.appendChild(el('p', 'status-source', statusMethodText()));
  }

  function statusMethodText() {
    var parts = [];
    if (detect.status) parts.push('Status comes from “' + detect.status + '”' +
      (detect.due ? ' (lines past “' + detect.due + '” that aren’t delivered count as Delayed)' : ''));
    var dateBits = [];
    if (detect.delivered) dateBits.push('“' + detect.delivered + '” filled = Delivered');
    if (detect.shipped || detect.shippedQty) dateBits.push('“' + (detect.shipped || detect.shippedQty) + '” filled = shipped');
    if (detect.due) dateBits.push('past “' + detect.due + '” and not delivered = Delayed');
    if (dateBits.length) parts.push((detect.status ? 'when that is blank or unclear: ' : 'Status is worked out from dates: ') + dateBits.join('; '));
    if (!parts.length) return 'No status, ship date or due date columns were found, so every line shows as “No Status Info”.';
    return parts.join(', ') + '.';
  }

  function renderMetricToggle() {
    var host = $('metric-toggle');
    host.textContent = '';
    var opts = [['lines', 'Lines']];
    if (filterCol.po) opts.push(['pos', 'POs']);
    if (detect.units) opts.push(['units', 'Units']);
    opts.forEach(function (o) {
      var b = el('button', null, o[1]);
      b.type = 'button';
      b.setAttribute('aria-pressed', mapMetric === o[0] ? 'true' : 'false');
      b.addEventListener('click', function () { mapMetric = o[0]; renderMapTab(); });
      host.appendChild(b);
    });
  }

  function renderSide(agg) {
    var body = $('side-body');
    body.textContent = '';
    var a = selectedState && agg.byState[selectedState];
    if (selectedState && !a) selectedState = null;
    $('side-back').hidden = !selectedState;

    if (!selectedState) {
      $('side-title').textContent = 'Top destinations';
      var list = Object.keys(agg.byState).map(function (k) { return agg.byState[k]; })
        .sort(function (x, y) { return metricValue(y) - metricValue(x); }).slice(0, 10);
      if (!list.length) {
        body.appendChild(el('p', 'muted', 'No destination states found for the current filters.'));
        return;
      }
      var max = metricValue(list[0]) || 1;
      var wrap = el('div', 'rank');
      list.forEach(function (s) {
        var row = el('button', 'rank-row');
        row.type = 'button';
        row.appendChild(el('span', 'abbr', s.abbr));
        row.appendChild(el('span', 'name', STATE_NAMES[s.abbr]));
        row.appendChild(el('span', 'v', fmtInt.format(metricValue(s))));
        var bar = el('span', 'bar');
        var width = metricValue(s) / max;
        STATUSES.forEach(function (st) {
          var n = s.status[st.key] || 0;
          if (!n) return;
          var seg = el('span');
          seg.style.width = (n / s.lines * width * 100) + '%';
          seg.style.background = st.color;
          bar.appendChild(seg);
        });
        row.appendChild(bar);
        row.title = STATE_NAMES[s.abbr] + ': ' + fmtInt.format(metricValue(s)) + ' ' + metricLabel().toLowerCase() + '. Click for details.';
        row.addEventListener('click', function () { selectState(s.abbr); });
        wrap.appendChild(row);
      });
      body.appendChild(wrap);
      body.appendChild(el('p', 'status-source', 'Ranked by ' + metricLabel().toLowerCase() + '. The bar under each state is split by shipment status.'));
      return;
    }

    $('side-title').textContent = STATE_NAMES[a.abbr] + ' (' + a.abbr + ')';
    var stats = el('div', 'detail-stats');
    [[fmtInt.format(a.lines), 'Order lines'], [filterCol.po ? fmtInt.format(a.posCount) : '—', 'Member POs'],
      [detect.units ? fmtCompact.format(a.units) : '—', detect.units ? unitsLabel() : 'Units']].forEach(function (p) {
      var d = el('div', 'detail-stat');
      d.appendChild(el('b', null, p[0]));
      d.appendChild(el('span', null, p[1]));
      stats.appendChild(d);
    });
    body.appendChild(stats);

    var sorted = a.idx.slice().sort(function (x, y) { return STATUS_PRIORITY[rowStatus[x]] - STATUS_PRIORITY[rowStatus[y]]; });
    var LIMIT = 100;
    var dl = el('div', 'detail-list');
    var placeCol = Object.keys(detect.destUsed).filter(function (c) { return detect.addrCols.indexOf(c) >= 0; })[0];
    sorted.slice(0, LIMIT).forEach(function (i) {
      var r = rows[i];
      var item = el('div', 'detail-item');
      var title = filterCol.po ? 'PO ' + keyOf(r[filterCol.po]) : keyOf(r[columns[0]]);
      item.appendChild(el('span', 't', title));
      var tag = el('span', 'status-tag');
      tag.appendChild(statusDot(rowStatus[i]));
      tag.appendChild(document.createTextNode(STATUS_BY_KEY[rowStatus[i]].label));
      item.appendChild(tag);
      var sub = [];
      if (filterCol.member && !isBlank(r[filterCol.member])) sub.push(r[filterCol.member]);
      if (filterCol.part && !isBlank(r[filterCol.part])) sub.push('Part ' + r[filterCol.part]);
      if (detect.units && !isBlank(r[detect.units])) sub.push(fmtNum(rowUnits[i]) + ' units');
      if (placeCol && !isBlank(r[placeCol])) sub.push(r[placeCol]);
      var s = el('span', 's', sub.join(' · '));
      s.title = sub.join(' · ');
      item.appendChild(s);
      dl.appendChild(item);
    });
    body.appendChild(dl);
    if (sorted.length > LIMIT) body.appendChild(el('p', 'status-source', 'Showing ' + LIMIT + ' of ' + fmtInt.format(sorted.length) +
      ' lines, delayed first. Use the filters or the Order Details tab to see the rest.'));
  }

  function selectState(abbr) {
    selectedState = selectedState === abbr ? null : abbr;
    renderMapTab();
  }

  var mapParts = null;

  function drawMap(agg) {
    var host = $('map');
    var width = host.clientWidth, height = host.clientHeight;
    if (!width || !height) return;

    d3.select(host).selectAll('svg.map-svg').remove();
    var emptyEl = $('map-empty');

    var features = topojson.feature(topo, topo.objects.states).features;
    var projection = d3.geoAlbersUsa().fitExtent([[24, 24], [width - 24, height - 24]], { type: 'FeatureCollection', features: features });
    var path = d3.geoPath(projection);

    var svg = d3.select(host).insert('svg', ':first-child').attr('class', 'map-svg')
      .attr('viewBox', '0 0 ' + width + ' ' + height).attr('role', 'img')
      .attr('aria-label', 'Map of ' + metricLabel().toLowerCase() + ' by destination state');
    var g = svg.append('g');

    var values = Object.keys(agg.byState).map(function (k) { return metricValue(agg.byState[k]); }).filter(function (v) { return v > 0; });
    var color = values.length ? d3.scaleQuantile().domain(values).range(SEQ_RAMP) : function () { return SEQ_RAMP[0]; };

    var centroid = {};
    features.forEach(function (f) {
      var ab = NAME_TO_ABBR[(f.properties.name || '').toLowerCase()];
      f.abbr = ab;
      var c = path.centroid(f);
      if (ab && isFinite(c[0])) centroid[ab] = c;
    });
    if (centroid.FL) centroid.FL = projection([-81.6, 28.2]) || centroid.FL;
    if (centroid.LA) centroid.LA = projection([-92.4, 31.0]) || centroid.LA;
    if (centroid.MI) centroid.MI = projection([-84.7, 43.4]) || centroid.MI;

    g.append('g').selectAll('path').data(features).join('path')
      .attr('class', function (f) {
        var a = agg.byState[f.abbr];
        return 'state' + (a ? '' : ' nodata') + (f.abbr === selectedState ? ' selected' : '');
      })
      .attr('d', path)
      .attr('vector-effect', 'non-scaling-stroke')
      .attr('fill', function (f) { var a = agg.byState[f.abbr]; return a ? color(metricValue(a)) : NO_DATA_FILL; })
      .on('mousemove', function (e, f) { showStateTip(e, f.abbr, agg); })
      .on('mouseleave', hideTip)
      .on('click', function (e, f) { if (agg.byState[f.abbr]) selectState(f.abbr); });

    g.append('path').datum(topojson.mesh(topo, topo.objects.nation)).attr('class', 'nation').attr('d', path)
      .attr('vector-effect', 'non-scaling-stroke');

    var routeKeys = Object.keys(agg.routes).sort(function (a, b) { return agg.routes[a] - agg.routes[b]; });
    var origins = {};
    var arcs = g.append('g');
    routeKeys.forEach(function (rk) {
      var p = rk.split('>');
      var a = centroid[p[0]], b = centroid[p[1]];
      if (!a || !b) return;
      origins[p[0]] = true;
      var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      var dx = b[0] - a[0], dy = b[1] - a[1];
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      var bend = Math.min(80, len * 0.25);
      var cx = mx + (-dy / len) * bend, cy = my + (dx / len) * bend;
      if (cy > my) { cx = mx - (-dy / len) * bend; cy = my - (dx / len) * bend; }
      arcs.append('path').attr('class', 'arc').attr('vector-effect', 'non-scaling-stroke')
        .attr('d', 'M' + a[0] + ',' + a[1] + ' Q' + cx + ',' + cy + ' ' + b[0] + ',' + b[1]);
    });
    var originG = g.append('g');
    Object.keys(origins).forEach(function (o) {
      originG.append('circle').attr('class', 'origin-dot pin-scale').attr('r', 5)
        .attr('data-x', centroid[o][0]).attr('data-y', centroid[o][1]).attr('data-k', 1);
    });

    var stateList = Object.keys(agg.byState).map(function (k) { return agg.byState[k]; }).filter(function (a) { return centroid[a.abbr]; })
      .sort(function (a, b) { return metricValue(a) - metricValue(b); });
    var max = d3.max(stateList, metricValue) || 1;
    var pinG = g.append('g');
    var PIN = 'M0 0C-2.2-4.5-8-9.2-8-15a8 8 0 1 1 16 0c0 5.8-5.8 10.5-8 15z';
    stateList.forEach(function (a) {
      var k = 0.65 + Math.sqrt(metricValue(a) / max) * 0.85;
      var c = centroid[a.abbr];
      var pin = pinG.append('g').attr('class', 'pin pin-scale')
        .attr('data-x', c[0]).attr('data-y', c[1]).attr('data-k', k)
        .attr('tabindex', 0).attr('role', 'button')
        .attr('aria-label', STATE_NAMES[a.abbr] + ', ' + fmtInt.format(metricValue(a)) + ' ' + metricLabel().toLowerCase());
      pin.append('path').attr('d', PIN).attr('fill', STATUS_BY_KEY[dominantStatus(a)].color);
      pin.append('circle').attr('cx', 0).attr('cy', -15).attr('r', 3.4);
      pin.on('mousemove', function (e) { showStateTip(e, a.abbr, agg); })
        .on('mouseleave', hideTip)
        .on('click', function () { selectState(a.abbr); })
        .on('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectState(a.abbr); } });
    });

    var labelG = g.append('g');
    stateList.slice(-5).forEach(function (a) {
      var c = centroid[a.abbr];
      labelG.append('text').attr('class', 'pin-label pin-scale').attr('data-x', c[0]).attr('data-y', c[1]).attr('data-k', 1)
        .attr('data-dx', 12).attr('font-size', 12).attr('dy', -10)
        .text(a.abbr + ' ' + fmtCompact.format(metricValue(a)));
    });

    mapParts = { svg: svg, g: g };
    zoom = d3.zoom().scaleExtent([1, 8]).translateExtent([[-width * 0.25, -height * 0.25], [width * 1.25, height * 1.25]])
      .on('zoom', function (e) { applyZoom(e.transform); });
    svg.call(zoom).on('dblclick.zoom', null);
    applyZoom(lastTransform || d3.zoomIdentity);
    if (lastTransform) svg.call(zoom.transform, lastTransform);

    renderLegend(agg, values, color);

    var noneMapped = !agg.mappedLines;
    emptyEl.hidden = !noneMapped;
    if (noneMapped) {
      emptyEl.textContent = '';
      var box = el('div');
      box.appendChild(toyEl('duck', 'toy-lg'));
      var looked = [].concat(detect.stateCols, detect.zipCols, detect.addrCols);
      box.appendChild(el('div', null, filteredIdx.length
        ? (looked.length ? 'None of the filtered lines have a US state we could read from ' + looked.map(function (c) { return '“' + c + '”'; }).join(', ') + '.'
          : 'No state, ZIP or address column was found in the dataset, so shipments can’t be placed on the map.')
        : 'No orders match these filters.'));
      emptyEl.appendChild(box);
    }

    var cap = [];
    var used = Object.keys(detect.destUsed);
    if (used.length) cap.push('Destination state read from ' + used.map(function (c) { return '“' + c + '”'; }).join(', ') + '.');
    if (agg.unmapped) cap.push(fmtInt.format(agg.unmapped) + ' filtered line' + (agg.unmapped === 1 ? ' has' : 's have') + ' no readable US state and ' + (agg.unmapped === 1 ? 'is' : 'are') + ' left off the map.');
    if (routeKeys.length) cap.push('Dashed routes run from ' + Object.keys(detect.originUsed).map(function (c) { return '“' + c + '”'; }).join(' / ') + ' to the destination (all ' + routeKeys.length + ' route' + (routeKeys.length === 1 ? '' : 's') + ').' +
      (agg.sameStateRoutes ? ' ' + fmtInt.format(agg.sameStateRoutes) + ' line' + (agg.sameStateRoutes === 1 ? ' has its' : 's have their') +
        ' port in the same state as the destination, so there is no route line to draw.' : ''));
    cap.push('Pin color shows the most common status in that state; pin size and shading show ' + metricLabel().toLowerCase() + '. Click a state or pin for its orders.');
    $('map-caption').textContent = cap.join(' ');
  }

  var lastTransform = null;

  function applyZoom(t) {
    lastTransform = t;
    if (!mapParts) return;
    mapParts.g.attr('transform', t);
    mapParts.g.selectAll('.pin-scale').attr('transform', function () {
      var x = +this.getAttribute('data-x'), y = +this.getAttribute('data-y'), k = +this.getAttribute('data-k');
      var dx = +(this.getAttribute('data-dx') || 0) / t.k;
      return 'translate(' + (x + dx) + ',' + y + ') scale(' + (k / t.k) + ')';
    });
  }

  function renderLegend(agg, values, color) {
    var host = $('map-legend');
    host.textContent = '';
    host.appendChild(el('div', 'legend-title', 'Pin color · click to hide'));
    var ls = el('div', 'legend-status');
    STATUSES.forEach(function (s) {
      var n = agg.statusTotals[s.key];
      if (!n && s.key === 'unknown') return;
      var b = el('button', 'legend-item');
      b.type = 'button';
      b.setAttribute('aria-pressed', statusOn[s.key] ? 'true' : 'false');
      b.appendChild(statusDot(s.key));
      b.appendChild(el('span', null, s.label));
      b.appendChild(el('span', 'n', fmtInt.format(n)));
      b.addEventListener('click', function () { statusOn[s.key] = !statusOn[s.key]; renderMapTab(); });
      ls.appendChild(b);
    });
    host.appendChild(ls);

    if (values.length) {
      host.appendChild(el('div', 'legend-title', 'Shading · ' + metricLabel()));
      var ramp = el('div', 'legend-ramp');
      SEQ_RAMP.forEach(function (c) { var s = el('span'); s.style.background = c; ramp.appendChild(s); });
      host.appendChild(ramp);
      var labels = el('div', 'legend-ramp-labels');
      labels.appendChild(el('span', null, fmtCompact.format(d3.min(values))));
      labels.appendChild(el('span', null, fmtCompact.format(d3.max(values))));
      host.appendChild(labels);
    }
  }

  var tip = null;

  function showStateTip(e, abbr, agg) {
    tip = tip || $('tooltip');
    var a = agg.byState[abbr];
    tip.textContent = '';
    tip.appendChild(el('div', 'tt-title', STATE_NAMES[abbr] || abbr));
    if (!a) {
      tip.appendChild(el('div', 'muted', 'No shipments for the current filters'));
    } else {
      addTipRow('Order lines', fmtInt.format(a.lines));
      if (filterCol.po) addTipRow('Member POs', fmtInt.format(a.posCount));
      if (detect.units) addTipRow(unitsLabel(), fmtNum(a.units));
      tip.appendChild(el('div', 'tt-sep'));
      STATUSES.forEach(function (s) {
        var n = a.status[s.key];
        if (!n) return;
        var row = el('div', 'tt-row');
        var l = el('span');
        var sw = el('span', 'sw');
        sw.style.background = s.color;
        l.appendChild(sw);
        l.appendChild(document.createTextNode(s.label));
        row.appendChild(l);
        row.appendChild(el('span', null, fmtInt.format(n)));
        tip.appendChild(row);
      });
    }
    tip.hidden = false;
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var x = e.clientX + 16, y = e.clientY + 16;
    if (x + w > window.innerWidth - 8) x = e.clientX - w - 16;
    if (y + h > window.innerHeight - 8) y = e.clientY - h - 16;
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  }

  function addTipRow(label, value) {
    var row = el('div', 'tt-row');
    row.appendChild(el('span', null, label));
    row.appendChild(el('span', null, value));
    tip.appendChild(row);
  }

  function hideTip() { if (tip) tip.hidden = true; }

  function wireMapControls() {
    $('zoom-in').addEventListener('click', function () { if (zoom) mapParts.svg.transition().duration(300).call(zoom.scaleBy, 1.5); });
    $('zoom-out').addEventListener('click', function () { if (zoom) mapParts.svg.transition().duration(300).call(zoom.scaleBy, 1 / 1.5); });
    $('zoom-reset').addEventListener('click', function () { if (zoom) mapParts.svg.transition().duration(400).call(zoom.transform, d3.zoomIdentity); });
    $('side-back').addEventListener('click', function () { selectedState = null; renderMapTab(); });

    var t;
    var ro = new ResizeObserver(function () {
      clearTimeout(t);
      t = setTimeout(function () { if (!$('panel-map').hidden && topo) { lastTransform = null; renderMapTab(); } }, 150);
    });
    ro.observe($('map'));
  }

  function showError(msg) {
    $('loading').hidden = true;
    $('error').hidden = false;
    $('error-text').textContent = msg;
  }

  function init(data) {
    rows = Array.isArray(data) ? data : [];
    $('loading').hidden = true;

    var seen = new Set();
    for (var i = 0; i < rows.length && i < 50; i++) {
      Object.keys(rows[i]).forEach(function (k) { if (!seen.has(k)) { seen.add(k); columns.push(k); } });
    }

    inferTypes();
    resolveFilterColumns();
    detectMapColumns();
    deriveRowFields();

    $('subtitle').textContent = fmtInt.format(rows.length) + ' order lines · ' + columns.length + ' columns';

    buildFilters();
    buildTableHead();
    wireTableControls();
    wireExport();
    wireTabs();
    wireMapControls();
    refreshAll();

    if (!rows.length) showError('The dataset returned no rows.');
  }

  d3.json('states-10m.json').then(function (t) {
    topo = t;
    if (!$('panel-map').hidden && rows.length) renderMapTab();
  }).catch(function () {
    $('map-caption').textContent = 'The US map shapes (states-10m.json) failed to load, so only the side panels are shown.';
  });

  function relativeTime(ms) {
    var mins = Math.round((Date.now() - ms) / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return mins + ' min ago';
    var hrs = Math.round(mins / 60);
    if (hrs < 24) return hrs + (hrs === 1 ? ' hour ago' : ' hours ago');
    var days = Math.round(hrs / 24);
    return days + (days === 1 ? ' day ago' : ' days ago');
  }

  function loadLastUpdated() {
    domo.get('/domo/datasources/v1/' + DATASET_ID).then(function (meta) {
      var raw = meta && (meta.lastUpdated || meta.dataLastUpdated || meta.lastTouched);
      var ms = typeof raw === 'number' ? raw : Date.parse(raw);
      if (!raw || isNaN(ms)) return;
      var d = new Date(ms);
      $('updated-when').textContent = d.toLocaleString('en-US', {
        month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
      });
      $('updated-ago').textContent = relativeTime(ms);
      $('last-updated').title = 'Dataset last updated ' + d.toString();
      $('last-updated').hidden = false;
    }).catch(function (err) { console.warn('Could not read dataset last-updated time', err); });
  }

  if (typeof domo === 'undefined') {
    showError('Domo’s data library (ryuu.js) did not load. Open this report inside Domo.');
  } else {
    loadLastUpdated();
    domo.get('/data/v2/' + DATASET_ALIAS)
      .then(init)
      .catch(function (err) {
        console.error(err);
        showError('Couldn’t load the toy data from Domo. Check that the dataset is mapped to the alias “' + DATASET_ALIAS + '”.');
      });
  }
})();
