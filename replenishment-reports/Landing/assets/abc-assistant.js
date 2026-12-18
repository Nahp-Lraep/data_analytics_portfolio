
(function () {
  'use strict';

  if (window.__abcAssistant) return;
  window.__abcAssistant = true;

  var CF = 'crossfunctional';
  var PO = 'purchaseordersprod';
  var SO = 'salesorders';
  var EX = 'inventoryexceptions';
  var TR = 'itemtransitions';

  var SHOW_ROWS = 15;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  var FIELD_NAMES = {
    member: ['Parent Member Name', 'Parent Member'],
    supplier: ['Supplier Name', 'Item Primary Supplier Name', 'Vendor Name'],
    program: ['Program Name'],
    bu: ['Business Unit'],
    brand: ['Brand Name', 'Brand'],
    planner: ['Inventory Planner', 'Invetory Planner', 'Inventory Planner Name'],
    forecaster: ['Forecaster', 'Forecaster Name'],
    status: ['Replenishment Status'],
    orderClass: ['Order Class'],
    item: ['ABC Item ID', 'ABC Item Number', 'Item ID', 'Item Number'],
    itemDesc: ['Item Description', 'Item Desc', 'Description'],
    lineType: ['Line Type'],
    invDate: ['Invoice Date'],
    invQty: ['Invoiced Quantity', 'Invoiced Qty', 'Invoice Qty'],
    invDollars: ['Invoiced Dollars', 'Invoiced Sales Dollars', 'Invoiced Amount', 'Invoice Amount', 'Sales Dollars',
      'Extended Price', 'Extended Amount', 'Line Amount', 'Net Sales', 'Sales Amount'],
    fcDate: ['Forecast Date'],
    fcUnits: ['Forecast Units'],
    onHand: ['On Hand Units'],
    ordQty: ['Ordered Quantity', 'Ordered Qty', 'Order Quantity', 'Order Qty'],
    site: ['Site ID'],
    lineStatus: ['Line Status', 'SO Line Status'],
    orderStatus: ['Order Status', 'PO Status', 'SO Status', 'Header Status'],
    reqShip: ['Requested Ship Date', 'Header Requested Ship Date'],
    reqDelivery: ['Requested Delivery Date', 'Header Requested Delivery Date'],
    fitNoItems: ['Free Text Invoice Without Items'],
    recQty: ['Received Quantity', 'Received Qty', 'Recieved Qty', 'Recieved Quantity'],
    recDate: ['Received Date', 'Recieved Date', 'Header Received Date', 'Header Recieved Date'],
    soInvDate: ['First Header Invoice Date', 'First Header Invoiced Date', 'Header First Invoice Date', 'Header First Invoiced Date'],
    salesType: ['Sales Type', 'Sales Order Type', 'SO Type'],
    availPhysical: ['availphysical', 'Avail Physical', 'Available Physical'],
    trItemStatus: ['ABC Item Status'],
    replacement: ['Replacement ID', 'Replacement Item ID', 'Rep ABC Item ID', 'Replacement Item'],
    repDesc: ['Rep Item Description'],
    whOnHand: ['WH Current On Hand', 'WH On Hand', 'Current On Hand', 'WH On Hand Units'],
    repAvail: ['Rep Available on Hand', 'Rep Available On Hand Units', 'Rep Available On Hand Qty'],
    repItemStatus: ['Replacement Item Status'],
    sellEnd: ['Sell End Date']
  };

  var DIMS = [
    { key: 'member', label: 'Parent Member Name', one: 'member', many: 'members', words: ['member', 'members', 'customer', 'customers', 'account', 'accounts', 'store', 'stores'] },
    { key: 'supplier', label: 'Supplier Name', one: 'supplier', many: 'suppliers', words: ['supplier', 'suppliers', 'vendor', 'vendors'] },
    { key: 'program', label: 'Program Name', one: 'program', many: 'programs', words: ['program', 'programs'] },
    { key: 'bu', label: 'Business Unit', one: 'business unit', many: 'business units', words: ['bu', 'bus', 'division', 'divisions'] },
    { key: 'brand', label: 'Brand Name', one: 'brand', many: 'brands', words: ['brand', 'brands'] },
    { key: 'planner', label: 'Inventory Planner', one: 'planner', many: 'planners', words: ['planner', 'planners'] },
    { key: 'forecaster', label: 'Forecaster', one: 'forecaster', many: 'forecasters', words: ['forecaster', 'forecasters'] },
    { key: 'status', label: 'Replenishment Status', one: 'status', many: 'statuses', words: ['status', 'statuses'] },
    { key: 'orderClass', label: 'Order Class', one: 'order class', many: 'order classes', words: ['orderclass', 'orderclasses'] },
    { key: 'item', label: 'ABC Item ID', one: 'item', many: 'items', words: ['item', 'items', 'sku', 'skus', 'product', 'products', 'part', 'parts'] }
  ];
  var DIM_ORDER = DIMS.map(function (d) { return d.key; });

  var ALIAS_PHRASES = [
    [/ parent member names? /g, ' member '], [/ parent members? /g, ' member '], [/ member names? /g, ' member '],
    [/ inventory planners? /g, ' planner '], [/ business units? /g, ' bu '], [/ order class(es)? /g, ' orderclass '],
    [/ replenishment status(es)? /g, ' status '], [/ abc item ids? /g, ' item '], [/ item ids? /g, ' item '],
    [/ item numbers? /g, ' item '], [/ supplier names? /g, ' supplier '], [/ program names? /g, ' program '],
    [/ brand names? /g, ' brand ']
  ];

  var GENERIC = toSet(('a an and the of for in on by to with from at per vs versus me my our us show list give get tell ' +
    'what which who whom how many much is are was were do does did be been total totals all any top bottom best worst most ' +
    'least sales sale sold sell selling invoiced invoice invoices units unit dollars dollar forecast forecasts forecasted ' +
    'item items sku skus product products member members customer customers supplier suppliers vendor vendors program ' +
    'programs brand brands planner planners status month months monthly year years week weeks day days this last next ' +
    'prior past open order orders purchase po pos on hand inventory stock available fill rate rates accuracy other others ' +
    'none na n unknown blank null new old yes no number count report reports data value values group general misc ' +
    'miscellaneous default test').split(' '));

  var METRICS = {
    sales: { label: 'Sales units', type: 'units', dir: 'back', report: 'SalesInventory',
      def: 'Invoiced Quantity on Sales Invoice lines, by Invoice Date (cross functional dataset). Free-text invoices without an item are left out, as in Sales & Inventory. All order classes unless the question names one (e.g. "warehouse").' },
    dollars: { label: 'Sales dollars', type: 'money', dir: 'back', report: 'SalesInventory',
      def: 'Invoiced dollars on Sales Invoice lines, by Invoice Date (cross functional dataset).' },
    itemsSold: { label: 'Items sold', type: 'units', dir: 'back', report: 'SalesInventory',
      def: 'Number of different ABC Item IDs on Sales Invoice lines in the period.' },
    members: { label: 'Members with sales', type: 'units', dir: 'back', report: 'MemberRecap',
      def: 'Number of different Parent Member Names on Sales Invoice lines in the period.' },
    items: { label: 'Items', type: 'units', report: 'SalesInventory',
      def: 'Number of different ABC Item IDs in the cross functional dataset (any line type) matching the filters.' },
    forecast: { label: 'Forecast units', type: 'units', dir: 'fwd', report: 'ForecastvSales',
      def: 'Forecast Units on Forecast lines, by Forecast Date (cross functional dataset).' },
    accuracy: { label: 'Forecast accuracy', type: 'pct', dir: 'back', report: 'ForecastvSales',
      def: 'Invoiced units ÷ forecast units × 100, as in Member & Item Forecast vs Sales (100% = sold exactly the forecast; over 100% = sold more). Variance = invoiced − forecast.' },
    openso: { label: 'Open warehouse sales order units', type: 'units', dir: 'fwd', report: 'SalesOrderLog',
      def: 'Ordered Quantity on Sales Order lines with Site ID 10 and Line Status Open Order (the Open WH Sales Orders Beast Mode). A period filters on Requested Ship Date and includes anything past due.' },
    openpo: { label: 'Open PO units', type: 'units', dir: 'fwd', report: 'purchaseorderladder',
      def: 'Ordered Quantity on Purchase Order lines whose Order Status and Line Status are both Open Order (the PO On Order Beast Mode). A period filters on Requested Delivery Date and includes anything past due.' },
    onhand: { label: 'Physical on hand units', type: 'units', report: 'SalesInventory',
      def: 'AVG(On Hand Units) for each item (the Physical On Hand column in Sales & Inventory), added up across items.' },
    available: { label: 'Available on hand units', type: 'units', report: 'SalesInventory',
      def: 'For each item: average On Hand Units minus open warehouse sales orders shipping in the next 10 days, never below 0 (the Available On Hand Units Beast Mode in Sales & Inventory), added up across items.' },
    wos: { label: 'Weeks of supply', type: 'wos', report: 'SalesInventory',
      def: 'Average on hand (leaving out Direct order class rows) ÷ weekly sales, where weekly sales = the last 3 full months of invoiced units ÷ 13 (the WOS On Hand (3 Months Sales) Beast Mode). Blank when nothing sold in those 3 months.' },
    fillpo: { label: 'Purchase fill rate', type: 'pct', dir: 'back', report: 'FillRate',
      def: 'Received Quantity ÷ Ordered Quantity on purchase order lines with Order Status Received or Invoiced, by Received Date (the Fill Rate Recap Beast Mode). Fill Rate Recap also opens with Replenishment Status Active and Watch and Order Class Warehouse; add those to your question to match it.' },
    fillso: { label: 'Sales order fill rate', type: 'pct', dir: 'back', report: 'FillRate',
      def: 'Invoiced Quantity ÷ Ordered Quantity on sales order lines with Line Status Canceled or Invoiced and Sales Type Sales Order, by First Header Invoice Date (the Fill Rate Recap Beast Mode). Fill Rate Recap also opens with Replenishment Status Active and Watch and Order Class Warehouse; add those to your question to match it.' },
    exceptions: { label: 'Item status exceptions', type: 'units', report: 'itemstatusexception',
      def: 'Items whose Replenishment Status doesn\'t match their stock: Close Out with no available physical, Discontinued / Launch / Active Direct with any, Vendor Stockout with over 100 (the Item Status Exception Beast Mode). Vendor Co is left out, as in the report.' },
    transitions: { label: 'Transition SKUs', type: 'units', report: 'TransitionSKUs',
      def: 'Items being replaced, with their replacement (item transitions dataset). Buy New or Old = New when the old item\'s ABC Item Status is Discontinued. Rows whose replacement is Discontinued, or whose sell end date is over 3 months ago, are left out, as in the report.' },
    snapshot: { label: 'Item summary', type: 'units', report: 'SalesInventory',
      def: 'One line per item from the cross functional dataset: last 12 full months of sales, sales this month, forecast for this month + 11, physical and available on hand, open warehouse sales orders and open POs (same formulas as Sales & Inventory; all order classes).' }
  };


  function toSet(list) {
    var o = {};
    list.forEach(function (w) { if (w) o[w] = true; });
    return o;
  }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function toText(v) {
    return v === null || v === undefined ? '' : String(v);
  }

  function num(v) {
    var n = typeof v === 'number' ? v : parseFloat(v);
    return isFinite(n) ? n : 0;
  }

  function nameKey(s) {
    return String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function norm(s) {
    return String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/['\u2019`]/g, '')
      .replace(/[^a-z0-9$%]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function q(col) {
    return '`' + col + '`';
  }

  function sqlString(s) {
    return "'" + String(s).replace(/'/g, "''") + "'";
  }

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function iso(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function sqlDate(d) {
    return "DATE('" + iso(d) + "')";
  }

  var fmtInt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  var fmtMoney = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

  function fmtVal(v, type) {
    if (v === null || v === undefined || v === '' || (typeof v === 'number' && !isFinite(v))) return '–';
    if (type === 'text') return toText(v);
    var n = num(v);
    if (type === 'money') return fmtMoney.format(n);
    if (type === 'pct') return (Math.round(n * 10) / 10).toFixed(1) + '%';
    if (type === 'wos') return (Math.round(n * 10) / 10).toFixed(1);
    return fmtInt.format(n);
  }

  function dimOf(key) {
    for (var i = 0; i < DIMS.length; i++) if (DIMS[i].key === key) return DIMS[i];
    return null;
  }

  function reportByFolder(folder) {
    var list = window.REPORTS || [];
    for (var i = 0; i < list.length; i++) if (list[i].folder === folder) return list[i];
    return null;
  }


  var colMaps = {};
  var colLoads = {};

  function loadCols(alias) {
    if (!colLoads[alias]) {
      var p = window.abcColumns
        ? window.abcColumns(alias)
        : domo.post('/sql/v1/' + alias, 'SELECT * FROM ' + alias + ' LIMIT 1', { contentType: 'text/plain' });
      colLoads[alias] = p.then(function (res) {
        var m = {};
        ((res && res.columns) || []).forEach(function (c) {
          var name = typeof c === 'string' ? c : (c && (c.name || c.columnName)) || '';
          if (name) m[nameKey(name)] = name;
        });
        colMaps[alias] = m;
        return m;
      });
      colLoads[alias].catch(function () { delete colLoads[alias]; });
    }
    return colLoads[alias];
  }

  function fld(alias, key) {
    var m = colMaps[alias];
    if (!m) return null;
    var names = FIELD_NAMES[key] || [key];
    for (var i = 0; i < names.length; i++) {
      var hit = m[nameKey(names[i])];
      if (hit) return hit;
    }
    return null;
  }

  function need(alias, key) {
    var f = fld(alias, key);
    if (!f) {
      var e = new Error('The ' + alias + ' dataset has no ' + (FIELD_NAMES[key] || [key])[0] + ' field (also looked for: ' +
        (FIELD_NAMES[key] || []).slice(1).join(', ') + ').');
      e.friendly = true;
      throw e;
    }
    return q(f);
  }

  function runSql(alias, sql) {
    var p = window.abcSql ? window.abcSql(alias, sql) : domo.post('/sql/v1/' + alias, sql, { contentType: 'text/plain' });
    return p.then(function (res) {
      var rows = Array.isArray(res) ? res : (res && res.rows) || [];
      return rows.map(function (r) { return Array.isArray(r) ? r : Object.keys(r).map(function (k) { return r[k]; }); });
    });
  }


  var matchIndex = null;
  var readyPromise = null;

  function variantsOf(value) {
    var v = norm(value);
    var out = [v];
    var stripped = v.replace(/^the /, '').replace(/ (inc|llc|co|corp|corporation|company|ltd|lp|llp|incorporated)$/, '');
    if (stripped !== v) out.push(stripped);
    out.slice().forEach(function (x) { if (x.indexOf(' and ') !== -1) out.push(x.replace(/ and /g, ' ')); });
    return out.filter(function (x, i) {
      if (out.indexOf(x) !== i || x.length < 3) return false;
      return !x.split(' ').every(function (w) { return GENERIC[w] || /^\d+$/.test(w); });
    });
  }

  function ready() {
    if (!readyPromise) {
      readyPromise = loadCols(CF).then(function () {
        var dims = DIMS.filter(function (d) { return d.key !== 'item' && fld(CF, d.key); });
        return Promise.all(dims.map(function (d) {
          var f = q(fld(CF, d.key));
          return runSql(CF, 'SELECT ' + f + ' AS v FROM ' + CF + ' WHERE ' + f + ' IS NOT NULL GROUP BY ' + f)
            .then(function (rows) { return { key: d.key, values: rows.map(function (r) { return toText(r[0]).trim(); }) }; },
              function () { return { key: d.key, values: [] }; });
        }));
      }).then(function (lists) {
        matchIndex = [];
        lists.forEach(function (l) {
          l.values.forEach(function (v) {
            if (!v) return;
            variantsOf(v).forEach(function (variant) { matchIndex.push({ dim: l.key, value: v, variant: variant }); });
          });
        });
      });
      readyPromise.catch(function () { readyPromise = null; });
    }
    return readyPromise;
  }

  function matchValues(n) {
    var hits = [];
    (matchIndex || []).forEach(function (e) {
      var needle = ' ' + e.variant + ' ';
      var from = 0, at;
      while ((at = n.indexOf(needle, from)) !== -1) {
        hits.push({ dim: e.dim, value: e.value, start: at, end: at + needle.length - 1, len: e.variant.length });
        from = at + 1;
      }
    });
    hits.sort(function (a, b) { return b.len - a.len || DIM_ORDER.indexOf(a.dim) - DIM_ORDER.indexOf(b.dim); });
    var chosen = [];
    hits.forEach(function (h) {
      if (chosen.some(function (c) { return h.start < c.end && c.start < h.end; })) return;
      var same = hits.filter(function (x) { return x.start === h.start && x.end === h.end; });
      var before = n.slice(Math.max(0, h.start - 20), h.start + 1);
      var after = n.slice(h.end, h.end + 20);
      var pick = h;
      for (var i = 0; i < same.length; i++) {
        var words = dimOf(same[i].dim).words;
        var hinted = words.some(function (w) {
          return new RegExp(' ' + w + ' $').test(before) || new RegExp('^ ' + w + ' ').test(after);
        });
        if (hinted) { pick = same[i]; break; }
      }
      chosen.push(pick);
    });
    return chosen;
  }

  function findItemTokens(raw, valueHits) {
    var out = [], explicit = [];
    var inValue = function (t) {
      var nt = norm(t);
      return valueHits.some(function (h) { return (' ' + norm(h.value) + ' ').indexOf(' ' + nt + ' ') !== -1; });
    };
    var add = function (t) {
      t = t.replace(/^[#:]+|[.,:;!?)]+$/g, '');
      if (t && out.indexOf(t) === -1 && !inValue(t)) out.push(t);
    };
    var re = /\b(?:abc item id|item id|item number|item|sku|part)\s*(?:#|no\.?|number)?\s*:?\s*([A-Za-z0-9][A-Za-z0-9\-./]*)/gi, m;
    while ((m = re.exec(raw))) {
      if (m[1].length >= 3 && /\d/.test(m[1])) {
        add(m[1]);
        var t0 = m[1].replace(/^[#:]+|[.,:;!?)]+$/g, '');
        if (out.indexOf(t0) !== -1 && explicit.indexOf(t0) === -1) explicit.push(t0);
      }
    }
    raw.split(/[\s,;()?!"]+/).forEach(function (t) {
      t = t.replace(/^[#:]+|[.,:;!?)]+$/g, '');
      if (t.length < 4 || !/\d/.test(t)) return;
      if (/^(19|20)\d\d$/.test(t)) return;
      if (/^\d+(st|nd|rd|th|m|mo|mos|months?|days?|wks?|weeks?|%|k)$/i.test(t)) return;
      if (/^l\d+m$/i.test(t) || /^q[1-4]/i.test(t) || /^\$/.test(t)) return;
      if (/^\d{4}-\d{2}(-\d{2})?$/.test(t) || /^\d{1,2}\/\d{1,2}(\/\d{2,4})?$/.test(t)) return;
      add(t);
    });
    return { all: out, explicit: explicit };
  }


  function detectMetric(n) {
    var has = function (re) { return re.test(n); };
    if (has(/ fill ?rates? /)) return has(/ (purchase|po|receiv\w*|receipts?) /) ? 'fillpo' : 'fillso';
    if (has(/ (accura\w*|inaccura\w*|over ?forecast\w*|under ?forecast\w*|forecast (vs|versus|against) (sales|actuals?|invoic\w*)|(sales|actuals?|invoic\w*) (vs|versus|against) forecast\w*|bias|variance) /)) return 'accuracy';
    if (has(/ (exceptions?|flagged|status mismatch\w*|mismatch\w*) /)) return 'exceptions';
    if (has(/ (replac\w*|transition\w*|supersed\w*|buy new or old|new or old) /)) return 'transitions';
    if (has(/ (weeks? of supply|wos|run out|running out|weeks? on hand|weeks? left) /)) return 'wos';
    if (has(/ (available|availability|atp) /)) return 'available';
    if (!has(/ purchase /) && has(/ ((open|outstanding|unshipped|pending) (warehouse |wh )?(sales )?(orders?|so|sos|lines?)|backorder\w*|back orders?|not shipped|open so) /)) return 'openso';
    if (has(/ (purchase orders?|po|open pos|on order|incoming|inbound|arriving|due in) /)) return 'openpo';
    if (has(/ (on ?hand|inventory|in stock|stock|physical) /)) return 'onhand';
    if (has(/ (how many|number of|count of) (members?|customers?|accounts?|stores?) | member count /)) return 'members';
    if (has(/ (how many|number of|count of) (items?|skus?|products?|parts?) | (item|sku) count /)) {
      return has(/ (sold|sales|invoiced|sell|bought) /) ? 'itemsSold' : 'items';
    }
    if (has(/ (forecast\w*|fcst|demand plan|projected demand) /)) return 'forecast';
    if (has(/ (sales|sold|sell\w*|invoic\w*|revenue|shipped|bought|buy\w*|purchas\w*) /)) {
      return has(/\$| dollars? | revenue | amount | spend | spent /) ? 'dollars' : 'sales';
    }
    if (has(/\$| dollars? | revenue /)) return 'dollars';
    return null;
  }

  function dimWordsRe() {
    var words = [];
    DIMS.forEach(function (d) { words = words.concat(d.words); });
    words.push('month', 'months');
    words.sort(function (a, b) { return b.length - a.length; });
    return '(' + words.join('|') + ')';
  }

  function dimOfWord(w) {
    if (w === 'month' || w === 'months') return 'month';
    for (var i = 0; i < DIMS.length; i++) if (DIMS[i].words.indexOf(w) !== -1) return DIMS[i].key;
    return null;
  }

  function detectGroup(n) {
    var W = dimWordsRe(), m;
    m = new RegExp(' (?:by|per|each|across|for each|for every|split by|broken down by|grouped by|breakdown by|break down by) (?:the |each |every )?' + W + ' ').exec(n);
    if (m) return { key: dimOfWord(m[1]) };
    m = new RegExp(' (?:top|bottom|best|worst|highest|lowest|biggest|largest|smallest) (\\d+ )?' + W + ' ').exec(n);
    if (m) return { key: dimOfWord(m[2]), limit: m[1] ? parseInt(m[1], 10) : 10 };
    m = new RegExp(' (?:which|what|list|show|show me|list the|show the|show all|list all|all) (?:all |the |of the |me |my )?' + W + ' ').exec(n);
    if (m) return { key: dimOfWord(m[1]) };
    m = new RegExp(' ' + W + ' (?:with|that|have|has|having|ranked|sorted|where) ').exec(n);
    if (m) return { key: dimOfWord(m[1]) };
    if (/ (monthly|month by month|month over month|trend|trending|over time) /.test(n)) return { key: 'month' };
    m = / (?:top|bottom) (\d+) /.exec(n);
    if (m) return { key: null, limit: parseInt(m[1], 10) };
    if (/ (top|bottom|best|worst|highest|lowest|most|least|biggest|largest|smallest|poorest) /.test(n)) {
      var plural = new RegExp(' (items|skus|products|members|customers|accounts|stores|suppliers|vendors|programs|brands|planners|forecasters) ').exec(n);
      if (plural) return { key: dimOfWord(plural[1]) };
    }
    return null;
  }

  var NUMWORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, eighteen: 18, twenty: 20, thirty: 30 };
  var NUMRE = '(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|eighteen|twenty|thirty)';
  var MONTH_RE = / (jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)(?: (20\d\d))?(?= )/g;
  var MONTH_IDX = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

  function toNum(s) {
    return /^\d+$/.test(s) ? parseInt(s, 10) : NUMWORDS[s];
  }

  function addDays(d, k) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + k);
  }

  function dayLabel(d) {
    return MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
  }

  function spanLabel(start, end) {
    if (!start) return 'through ' + dayLabel(addDays(end, -1));
    var monthly = start.getDate() === 1 && end.getDate() === 1;
    var last = addDays(end, -1);
    if (monthly) {
      var a = MONTHS[start.getMonth()] + ' ' + start.getFullYear();
      var b = MONTHS[last.getMonth()] + ' ' + last.getFullYear();
      return a === b ? a : a + ' – ' + b;
    }
    return start.getTime() === last.getTime() ? dayLabel(start) : dayLabel(start) + ' – ' + dayLabel(last);
  }

  function period(start, end, name, fwd) {
    return { start: start, end: end, name: name || '', fwd: !!fwd, label: (name ? name + ' (' : '') + spanLabel(start, end) + (name ? ')' : '') };
  }

  function parseTime(n, dir) {
    var now = new Date(), Y = now.getFullYear(), M = now.getMonth();
    var today = new Date(Y, M, now.getDate());
    var tomorrow = addDays(today, 1);
    var rel = function (k) { return new Date(Y, M + k, 1); };
    var m, k;

    if ((m = new RegExp(' (?:last|past|prior|previous|trailing) ' + NUMRE + ' months? ').exec(n)) || (m = / l(\d+)m /.exec(n))) {
      k = toNum(m[1]);
      return period(rel(-k), rel(0), 'Last ' + k + ' full months');
    }
    if ((m = new RegExp(' (?:next|coming|upcoming|following) ' + NUMRE + ' months? ').exec(n))) {
      k = toNum(m[1]);
      return period(rel(0), rel(k), 'This month + next ' + (k - 1), true);
    }
    if ((m = new RegExp(' (?:last|past|prior|previous) ' + NUMRE + ' (days?|weeks?) ').exec(n))) {
      k = toNum(m[1]) * (/week/.test(m[2]) ? 7 : 1);
      return period(addDays(today, -k), tomorrow, 'Last ' + k + ' days');
    }
    if ((m = new RegExp(' (?:next|coming|upcoming) ' + NUMRE + ' (days?|weeks?) ').exec(n))) {
      k = toNum(m[1]) * (/week/.test(m[2]) ? 7 : 1);
      return period(today, addDays(today, k + 1), 'Next ' + k + ' days', true);
    }
    if (/ (ytd|year to date) /.test(n)) return period(new Date(Y, 0, 1), tomorrow, 'Year to date');
    if (/ (this|current) year /.test(n)) return dir === 'fwd' ? period(new Date(Y, 0, 1), new Date(Y + 1, 0, 1), 'This year', true) : period(new Date(Y, 0, 1), tomorrow, 'This year to date');
    if (/ (last|previous|prior) year /.test(n)) return period(new Date(Y - 1, 0, 1), new Date(Y, 0, 1), 'Last year');
    if (/ next year /.test(n)) return period(new Date(Y + 1, 0, 1), new Date(Y + 2, 0, 1), 'Next year', true);
    var qtr = Math.floor(M / 3);
    if (/ (this|current) (quarter|qtr) | qtd /.test(n)) return period(new Date(Y, qtr * 3, 1), new Date(Y, qtr * 3 + 3, 1), 'This quarter', dir === 'fwd');
    if (/ (last|previous|prior) (quarter|qtr) /.test(n)) return period(new Date(Y, qtr * 3 - 3, 1), new Date(Y, qtr * 3, 1), 'Last quarter');
    if (/ next (quarter|qtr) /.test(n)) return period(new Date(Y, qtr * 3 + 3, 1), new Date(Y, qtr * 3 + 6, 1), 'Next quarter', true);
    if ((m = / q([1-4])(?: (20\d\d))? /.exec(n))) {
      var qn = parseInt(m[1], 10) - 1, qy = m[2] ? parseInt(m[2], 10) : Y;
      if (!m[2] && dir !== 'fwd' && new Date(qy, qn * 3, 1) > today) qy--;
      if (!m[2] && dir === 'fwd' && new Date(qy, qn * 3 + 3, 1) <= today) qy++;
      return period(new Date(qy, qn * 3, 1), new Date(qy, qn * 3 + 3, 1), 'Q' + (qn + 1) + ' ' + qy, dir === 'fwd');
    }
    if (/ (mtd|month to date) /.test(n)) return period(rel(0), tomorrow, 'Month to date');
    if (/ (this|current) month /.test(n)) return dir === 'fwd' ? period(rel(0), rel(1), 'This month', true) : period(rel(0), tomorrow, 'This month to date');
    if (/ (last|previous|prior) month /.test(n)) return period(rel(-1), rel(0), 'Last month');
    if (/ next month /.test(n)) return period(rel(1), rel(2), 'Next month', true);
    if (/ today /.test(n)) return period(today, tomorrow, 'Today');
    if (/ yesterday /.test(n)) return period(addDays(today, -1), today, 'Yesterday');

    var found = [];
    MONTH_RE.lastIndex = 0;
    while ((m = MONTH_RE.exec(n))) {
      var word = m[1];
      if (word === 'may' && !m[2] && !/ (in|for|of|during|since|from|to|through|thru|until|and|between) $/.test(n.slice(0, m.index + 1))) continue;
      found.push({ mo: MONTH_IDX[word.slice(0, 3)], y: m[2] ? parseInt(m[2], 10) : null, at: m.index });
    }
    if (found.length) {
      var first = found[0], lastM = found[found.length - 1];
      var yearOf = function (f, laterYear) {
        if (f.y) return f.y;
        if (laterYear) return laterYear;
        if (dir === 'fwd') return f.mo < M ? Y + 1 : Y;
        return f.mo > M ? Y - 1 : Y;
      };
      var ly = yearOf(lastM, null);
      var fy = found.length > 1 && !first.y ? (first.mo > lastM.mo ? ly - 1 : ly) : yearOf(first, null);
      var start = new Date(fy, first.mo, 1);
      if (/ (since|from) $/.test(n.slice(0, first.at + 1)) && found.length === 1) {
        return period(start, dir === 'fwd' ? rel(1) : tomorrow, 'Since ' + MONTHS[first.mo] + ' ' + fy);
      }
      var end = new Date(ly, lastM.mo + 1, 1);
      if (end <= start) end = new Date(ly + 1, lastM.mo + 1, 1);
      return period(start, end, '', start >= rel(0));
    }
    if ((m = / (20\d\d) /.exec(n))) {
      var yr = parseInt(m[1], 10);
      return period(new Date(yr, 0, 1), new Date(yr + 1, 0, 1), String(yr), yr > Y);
    }
    return null;
  }

  function defaultTime(metric) {
    var now = new Date(), Y = now.getFullYear(), M = now.getMonth();
    var rel = function (k) { return new Date(Y, M + k, 1); };
    if (metric === 'sales' || metric === 'dollars' || metric === 'members' || metric === 'itemsSold' || metric === 'accuracy') {
      return period(rel(-12), rel(0), metric === 'accuracy' ? 'Prior 12 full months' : 'Last 12 full months');
    }
    if (metric === 'forecast') return period(rel(0), rel(12), 'This month + next 11', true);
    if (metric === 'fillpo' || metric === 'fillso') return period(rel(-1), rel(0), 'Last month');
    return null;
  }

  var last = null;

  function buildPlan(raw) {
    var n = ' ' + norm(raw) + ' ';
    var hits = matchValues(n);
    var n2 = n;
    hits.slice().sort(function (a, b) { return b.start - a.start; }).forEach(function (h) {
      n2 = n2.slice(0, h.start) + ' ~ ' + n2.slice(h.end);
    });
    ALIAS_PHRASES.forEach(function (p) { n2 = n2.replace(p[0], p[1]); n2 = n2.replace(p[0], p[1]); });

    var tokens = findItemTokens(raw, hits);
    var plan = {
      raw: raw,
      metric: detectMetric(n2),
      filters: [],
      itemTokens: tokens.all,
      explicitItems: tokens.explicit,
      items: [],
      itemDesc: {},
      group: null,
      limit: 0,
      asc: / (bottom|lowest|least|fewest|smallest|worst|slowest|minimum|min) /.test(n2),
      worst: / (worst|lowest|poorest|bad|poor) /.test(n2),
      best: / (best|highest|most accurate) /.test(n2),
      over: / (over ?forecast\w*|forecasted too (much|high)|too much forecast) /.test(n2),
      under: / (under ?forecast\w*|forecasted too (little|low)) /.test(n2),
      notes: [],
      followUp: null
    };
    hits.forEach(function (h) {
      var f = plan.filters.filter(function (x) { return x.dim === h.dim; })[0];
      if (!f) { f = { dim: h.dim, values: [] }; plan.filters.push(f); }
      if (f.values.indexOf(h.value) === -1) f.values.push(h.value);
    });
    var g = detectGroup(n2);
    if (g) { plan.group = g.key || 'item'; plan.limit = g.limit || 0; }

    var followWords = / (what about|how about|and for|same for|same but|now for|instead|and what about|what if) /.test(n2);
    var anything = plan.filters.length || plan.group || parseTime(n2, 'back');
    if (!plan.metric && last && (anything || followWords)) {
      plan.followUp = last.raw;
      plan.metric = last.metric;
      var mine = {};
      plan.filters.forEach(function (f) { mine[f.dim] = true; });
      last.filters.forEach(function (f) { if (!mine[f.dim]) plan.filters.push(f); });
      if (!plan.itemTokens.length) { plan.itemTokens = last.itemTokens.slice(); plan.explicitItems = last.explicitItems.slice(); }
      if (!plan.group && !g) { plan.group = last.group; plan.limit = last.limit; }
      plan.time = parseTime(n2, (METRICS[plan.metric] || {}).dir) || last.time;
      plan.timeExplicit = !!(parseTime(n2, 'back') || last.timeExplicit);
    } else {
      plan.time = plan.metric ? parseTime(n2, (METRICS[plan.metric] || {}).dir) : parseTime(n2, 'back');
      plan.timeExplicit = !!plan.time;
    }
    if (!plan.metric && plan.itemTokens.length) plan.metric = 'snapshot';
    if (!plan.metric && plan.filters.length && / (how (are|is)|how did|how does|how much|performance|doing|summary|overview) /.test(n2)) plan.metric = 'sales';
    return plan;
  }


  function timeCond(dateSql, t, openStart) {
    var parts = [];
    if (t.start && !openStart) parts.push(dateSql + ' >= ' + sqlDate(t.start));
    if (t.end) parts.push(dateSql + ' < ' + sqlDate(t.end));
    return parts.join(' AND ');
  }

  function inList(col, values) {
    return col + ' IN (' + values.map(sqlString).join(', ') + ')';
  }

  function filterParts(alias, plan) {
    var parts = [];
    plan.filters.forEach(function (f) {
      var col = fld(alias, f.dim);
      if (!col) {
        plan.notes.push('The ' + alias + ' dataset has no ' + dimOf(f.dim).label + ' field, so "' + f.values.join(', ') + '" was not applied.');
        return;
      }
      parts.push(inList(q(col), f.values));
    });
    if (plan.items.length) parts.push(inList(need(alias, 'item'), plan.items));
    return parts;
  }

  function where(parts) {
    parts = parts.filter(Boolean);
    return parts.length ? ' WHERE ' + parts.map(function (p) { return '(' + p + ')'; }).join(' AND ') : '';
  }

  function groupSpec(alias, plan, dateExpr) {
    var g = plan.group;
    if (!g) return null;
    if (g === 'month') {
      if (!dateExpr) { plan.notes.push('This is a current number with no date to split by month, so it is shown as one total.'); return null; }
      return { kind: 'month', label: 'Month', sel: 'YEAR(' + dateExpr + ') AS gy, MONTH(' + dateExpr + ') AS gm', by: 'YEAR(' + dateExpr + '), MONTH(' + dateExpr + ')' };
    }
    var f = fld(alias, g);
    if (!f) { plan.notes.push('The ' + alias + ' dataset has no ' + dimOf(g).label + ' field to group by, so this is one total.'); return null; }
    if (g === 'item') {
      var d = fld(alias, 'itemDesc');
      return { kind: 'item', label: 'ABC Item ID', sel: q(f) + ' AS g, ' + (d ? 'MAX(' + q(d) + ')' : "''") + ' AS gd', by: q(f) };
    }
    return { kind: 'dim', label: dimOf(g).label, sel: q(f) + ' AS g', by: q(f) };
  }

  function groupWidth(gs) {
    return gs ? (gs.kind === 'dim' ? 1 : 2) : 0;
  }

  function groupKey(gs, row) {
    if (gs.kind === 'month') {
      var y = num(row[0]), mo = num(row[1]);
      return { k: String(y * 100 + mo), label: MONTHS[mo - 1] + ' ' + y, sort: y * 100 + mo };
    }
    if (gs.kind === 'item') return { k: toText(row[0]), label: toText(row[0]), desc: toText(row[1]) };
    return { k: toText(row[0]), label: toText(row[0]) || '(blank)' };
  }

  function groupCols(gs) {
    var cols = [{ label: gs.label, type: 'text' }];
    if (gs.kind === 'item') cols.push({ label: 'Item Description', type: 'text', wide: true });
    return cols;
  }

  function groupCells(gs, key) {
    return gs.kind === 'item' ? [key.label, key.desc || ''] : [key.label];
  }


  function salesExtras(plan, w) {
    var fit = fld(CF, 'fitNoItems');
    if (fit) w.push(q(fit) + " = 'No'");
  }

  function execAdditive(plan) {
    var m = plan.metric, A = CF, w = [], val, dateF = null, info = METRICS[m];
    var lt = need(A, 'lineType');
    var t = plan.time;
    if (m === 'sales' || m === 'dollars' || m === 'members' || m === 'itemsSold') {
      w.push(lt + " = 'Sales Invoice'");
      dateF = need(A, 'invDate');
      salesExtras(plan, w);
      val = m === 'sales' ? 'SUM(' + need(A, 'invQty') + ')'
        : m === 'dollars' ? 'SUM(' + need(A, 'invDollars') + ')'
        : m === 'members' ? 'COUNT(DISTINCT ' + need(A, 'member') + ')'
        : 'COUNT(DISTINCT ' + need(A, 'item') + ')';
    } else if (m === 'forecast') {
      w.push(lt + " = 'Forecast'");
      dateF = need(A, 'fcDate');
      val = 'SUM(' + need(A, 'fcUnits') + ')';
    } else if (m === 'openso') {
      w.push(lt + " = 'Sales Order'", need(A, 'site') + " = '10'", need(A, 'lineStatus') + " = 'Open Order'");
      if (t) dateF = need(A, 'reqShip');
      val = 'SUM(' + need(A, 'ordQty') + ')';
    } else if (m === 'openpo') {
      w.push(lt + " = 'Purchase Order'", need(A, 'orderStatus') + " = 'Open Order'", need(A, 'lineStatus') + " = 'Open Order'");
      if (t) dateF = need(A, 'reqDelivery');
      val = 'SUM(' + need(A, 'ordQty') + ')';
    } else if (m === 'items') {
      val = 'COUNT(DISTINCT ' + need(A, 'item') + ')';
      if (t) plan.notes.push('Item counts don\'t use a period, so ' + t.label + ' was ignored. Ask "how many items sold …" to count items with sales.');
      t = null;
    }
    var openStart = (m === 'openso' || m === 'openpo') && t && t.start && t.start <= new Date();
    if (dateF && t) w.push(timeCond(dateF, t, openStart));
    w = w.concat(filterParts(A, plan));
    var gs = groupSpec(A, plan, dateF);
    var distinct = m === 'members' || m === 'items' || m === 'itemsSold';
    var sql, sqls = [];

    if (!gs) {
      sql = 'SELECT ' + val + ' AS v FROM ' + A + where(w);
      sqls.push({ alias: A, sql: sql });
      return runSql(A, sql).then(function (rows) {
        var v = rows.length ? num(rows[0][0]) : 0;
        return { big: fmtVal(v, info.type), headline: esc(info.label) + phrase(plan, t, openStart), sql: sqls, empty: !v };
      });
    }
    sql = 'SELECT ' + gs.sel + ', ' + val + ' AS v FROM ' + A + where(w) + ' GROUP BY ' + gs.by;
    sqls.push({ alias: A, sql: sql });
    var totalSql = distinct ? 'SELECT ' + val + ' AS v FROM ' + A + where(w) : null;
    if (totalSql) sqls.push({ alias: A, sql: totalSql });
    return Promise.all([runSql(A, sql), totalSql ? runSql(A, totalSql) : Promise.resolve(null)]).then(function (res) {
      var gw = groupWidth(gs);
      var rows = res[0].map(function (r) {
        var k = groupKey(gs, r);
        return { key: k, cells: groupCells(gs, k), v: num(r[gw]) };
      }).filter(function (r) { return r.v !== 0; });
      var total = distinct ? (res[1] && res[1].length ? num(res[1][0][0]) : null) : rows.reduce(function (s, r) { return s + r.v; }, 0);
      sortRows(rows, gs, plan, function (r) { return r.v; });
      return {
        headline: esc(info.label) + ' by ' + esc(groupName(gs)) + phrase(plan, t, openStart),
        table: {
          cols: groupCols(gs).concat([{ label: info.label, type: info.type }]),
          rows: rows.map(function (r) { return r.cells.concat([r.v]); }),
          total: total === null ? null : ['Total' + (distinct ? ' (distinct)' : '')].concat(gs.kind === 'item' ? [''] : []).concat([total]),
          noun: groupNoun(gs)
        },
        sql: sqls,
        empty: !rows.length
      };
    });
  }

  function groupName(gs) {
    if (gs.kind === 'month') return 'month';
    if (gs.kind === 'item') return 'item';
    return gs.label;
  }

  function groupNoun(gs) {
    if (gs.kind === 'month') return 'months';
    for (var i = 0; i < DIMS.length; i++) if (DIMS[i].label === gs.label) return DIMS[i].many;
    return 'rows';
  }

  function sortRows(rows, gs, plan, valueOf) {
    if (gs.kind === 'month' && !plan.limit) {
      rows.sort(function (a, b) { return a.key.sort - b.key.sort; });
      return;
    }
    rows.sort(function (a, b) {
      var x = valueOf(a), y = valueOf(b);
      if (x === null && y === null) return 0;
      if (x === null) return 1;
      if (y === null) return -1;
      return plan.asc ? x - y : y - x;
    });
  }

  function phrase(plan, t, openStart) {
    var bits = [];
    if (plan.items.length) bits.push('item ' + plan.items.join(', '));
    plan.filters.forEach(function (f) { bits.push(dimOf(f.dim).label + ' ' + f.values.join(' or ')); });
    var out = bits.length ? ' for ' + esc(bits.join('; ')) : '';
    if (t) out += ', ' + esc(openStart ? 'due by ' + dayLabel(addDays(t.end, -1)) + ' (past due included)' : t.label);
    return out;
  }

  function execAccuracy(plan) {
    var A = CF, t = plan.time;
    var lt = need(A, 'lineType'), inv = need(A, 'invDate'), fc = need(A, 'fcDate');
    var invQty = need(A, 'invQty'), fcU = need(A, 'fcUnits');
    var w = ['(' + lt + " = 'Sales Invoice' AND " + timeCond(inv, t) + ') OR (' + lt + " = 'Forecast' AND " + timeCond(fc, t) + ')'];
    w = w.concat(filterParts(A, plan));
    var sums = 'SUM(CASE WHEN ' + lt + " = 'Sales Invoice' THEN " + invQty + ' ELSE 0 END) AS s, ' +
      'SUM(CASE WHEN ' + lt + " = 'Forecast' THEN " + fcU + ' ELSE 0 END) AS f';
    var gs = groupSpec(A, plan, 'CASE WHEN ' + lt + " = 'Forecast' THEN " + fc + ' ELSE ' + inv + ' END');
    var sql = 'SELECT ' + (gs ? gs.sel + ', ' : '') + sums + ' FROM ' + A + where(w) + (gs ? ' GROUP BY ' + gs.by : '');
    var acc = function (s, f) { return f ? (s / f) * 100 : null; };
    return runSql(A, sql).then(function (res) {
      var sqls = [{ alias: A, sql: sql }];
      if (!gs) {
        var s = res.length ? num(res[0][0]) : 0, f = res.length ? num(res[0][1]) : 0;
        return {
          big: fmtVal(acc(s, f), 'pct'),
          headline: 'Forecast accuracy' + phrase(plan, t),
          card: [['Forecast units', fmtVal(f, 'units')], ['Invoiced units', fmtVal(s, 'units')], ['Variance (invoiced − forecast)', fmtVal(s - f, 'units')]],
          sql: sqls,
          empty: !s && !f
        };
      }
      var gw = groupWidth(gs);
      var rows = res.map(function (r) {
        var k = groupKey(gs, r), s2 = num(r[gw]), f2 = num(r[gw + 1]);
        return { key: k, cells: groupCells(gs, k), s: s2, f: f2, a: acc(s2, f2) };
      }).filter(function (r) { return r.s || r.f; });
      var valueOf;
      if (plan.over) { valueOf = function (r) { return r.s - r.f; }; plan.asc = true; }
      else if (plan.under) { valueOf = function (r) { return r.s - r.f; }; plan.asc = false; }
      else if (plan.worst) { valueOf = function (r) { return r.a === null ? null : Math.abs(r.a - 100); }; plan.asc = false; }
      else if (plan.best) { valueOf = function (r) { return r.a === null ? null : Math.abs(r.a - 100); }; plan.asc = true; }
      else valueOf = function (r) { return r.f; };
      sortRows(rows, gs, plan, valueOf);
      var ts = 0, tf = 0;
      rows.forEach(function (r) { ts += r.s; tf += r.f; });
      var how = plan.over ? ' (most over-forecast first)' : plan.under ? ' (most under-forecast first)'
        : plan.worst ? ' (furthest from 100% first)' : plan.best ? ' (closest to 100% first)' : ' (largest forecast first)';
      return {
        headline: 'Forecast accuracy by ' + esc(groupName(gs)) + phrase(plan, t) + (gs.kind === 'month' && !plan.limit ? '' : esc(how)),
        table: {
          cols: groupCols(gs).concat([{ label: 'Forecast units', type: 'units' }, { label: 'Invoiced units', type: 'units' },
            { label: 'Variance', type: 'units', signed: true }, { label: 'Accuracy %', type: 'pct', acc: true }]),
          rows: rows.map(function (r) { return r.cells.concat([r.f, r.s, r.s - r.f, r.a]); }),
          total: ['Total'].concat(gs.kind === 'item' ? [''] : []).concat([tf, ts, ts - tf, acc(ts, tf)]),
          noun: groupNoun(gs)
        },
        sql: sqls,
        empty: !rows.length
      };
    });
  }

  function execItemLevel(plan) {
    var A = CF, m = plan.metric, info = METRICS[m];
    var oh = need(A, 'onHand');
    var exprs;
    if (m === 'onhand') {
      exprs = ['AVG(' + oh + ')'];
    } else if (m === 'available') {
      var x = 'SUM(CASE WHEN ' + need(A, 'lineType') + " = 'Sales Order' AND " + need(A, 'site') + " = '10' AND " +
        need(A, 'lineStatus') + " = 'Open Order' AND " + need(A, 'reqShip') + ' <= DATE_ADD(CURDATE(), INTERVAL 10 DAY) THEN ' +
        need(A, 'ordQty') + ' ELSE 0 END)';
      exprs = ['CASE WHEN SUM(' + oh + ') = 0 THEN 0 WHEN AVG(' + oh + ') < ' + x + ' THEN 0 ELSE AVG(' + oh + ') - ' + x + ' END'];
    } else {
      var now = new Date();
      var s3 = new Date(now.getFullYear(), now.getMonth() - 3, 1), s0 = new Date(now.getFullYear(), now.getMonth(), 1);
      var oc = fld(A, 'orderClass');
      exprs = ['AVG(' + (oc ? 'CASE WHEN ' + q(oc) + " != 'Direct' THEN " + oh + ' END' : oh) + ')',
        'SUM(CASE WHEN ' + need(A, 'lineType') + " = 'Sales Invoice' AND " + need(A, 'invDate') + ' >= ' + sqlDate(s3) +
          ' AND ' + need(A, 'invDate') + ' < ' + sqlDate(s0) + ' THEN ' + need(A, 'invQty') + ' ELSE 0 END)'];
    }
    if (plan.timeExplicit && plan.time) plan.notes.push(info.label + ' is a current number, so ' + plan.time.label + ' was ignored.');
    if (m === 'wos' && !plan.group) plan.group = 'item';
    if (m === 'wos' && plan.group === 'item' && !/ (highest|most|over ?stock\w*|largest|biggest) /.test(' ' + norm(plan.raw) + ' ')) plan.asc = true;
    if (plan.group === 'month') { plan.notes.push(info.label + ' is a current number, so it can\'t be split by month.'); plan.group = null; }
    var gs = groupSpec(A, plan, null);
    var item = need(A, 'item');
    var d = fld(A, 'itemDesc');
    var useItemGroup = gs && gs.kind === 'item';
    var sel = (gs && !useItemGroup ? gs.sel + ', ' : '') + item + ' AS i, ' + (d ? 'MAX(' + q(d) + ')' : "''") + ' AS d, ' +
      exprs.map(function (e, i) { return e + ' AS x' + i; }).join(', ');
    var by = (gs && !useItemGroup ? gs.by + ', ' : '') + item;
    var sql = 'SELECT ' + sel + ' FROM ' + A + where(filterParts(A, plan)) + ' GROUP BY ' + by;
    return runSql(A, sql).then(function (res) {
      var sqls = [{ alias: A, sql: sql }];
      var off = gs && !useItemGroup ? 1 : 0;
      var groups = {}, order = [];
      res.forEach(function (r) {
        var key = !gs ? { k: '*', label: 'All' }
          : useItemGroup ? { k: toText(r[off]), label: toText(r[off]), desc: toText(r[off + 1]) }
          : { k: toText(r[0]), label: toText(r[0]) || '(blank)' };
        var gkey = key.k;
        if (!groups[gkey]) { groups[gkey] = { key: key, a: 0, b: 0, n: 0 }; order.push(gkey); }
        groups[gkey].a += num(r[off + 2]);
        if (m === 'wos') groups[gkey].b += num(r[off + 3]);
        groups[gkey].n++;
      });
      var valueOf = m === 'wos'
        ? function (g) { return g.b > 0 ? g.a / (g.b / 13) : null; }
        : function (g) { return g.a; };
      var list = order.map(function (k) { return groups[k]; });
      if (!gs) {
        var g0 = list[0] || { a: 0, b: 0, n: 0 };
        var card = m === 'wos'
          ? [['Average on hand (non-Direct)', fmtVal(g0.a, 'units')], ['Invoiced units, last 3 full months', fmtVal(g0.b, 'units')]]
          : [['Items counted', fmtVal(g0.n, 'units')]];
        return { big: fmtVal(valueOf(g0), info.type), headline: esc(info.label) + phrase(plan, null), card: card, sql: sqls, empty: !list.length };
      }
      if (m === 'wos') list = list.filter(function (g) { return g.a !== 0 || g.b !== 0; });
      else list = list.filter(function (g) { return g.a !== 0; });
      var rows = list.map(function (g) { return { key: g.key, cells: useItemGroup ? [g.key.label, g.key.desc || ''] : [g.key.label], g: g, v: valueOf(g) }; });
      sortRows(rows, { kind: 'dim' }, plan, function (r) { return r.v; });
      var cols = groupCols(gs);
      var tot = list.reduce(function (s, g) { s.a += g.a; s.b += g.b; return s; }, { a: 0, b: 0 });
      if (m === 'wos') {
        cols = cols.concat([{ label: 'Avg on hand', type: 'units' }, { label: 'Sales last 3 mo', type: 'units' }, { label: 'Weeks of supply', type: 'wos' }]);
        if (plan.asc) plan.notes.push('Sorted lowest weeks of supply first; items with stock but no sales in the last 3 months have no number and are listed last.');
      } else {
        cols = cols.concat([{ label: info.label, type: info.type }]);
      }
      return {
        headline: esc(info.label) + ' by ' + esc(groupName(gs)) + phrase(plan, null),
        table: {
          cols: cols,
          rows: rows.map(function (r) { return r.cells.concat(m === 'wos' ? [r.g.a, r.g.b, r.v] : [r.v]); }),
          total: ['Total'].concat(useItemGroup ? [''] : []).concat(m === 'wos' ? [tot.a, tot.b, tot.b > 0 ? tot.a / (tot.b / 13) : null] : [tot.a]),
          noun: groupNoun(gs)
        },
        sql: sqls,
        empty: !rows.length
      };
    });
  }

  function execFill(plan) {
    var po = plan.metric === 'fillpo', A = po ? PO : SO, info = METRICS[plan.metric], t = plan.time;
    return loadCols(A).then(function () {
      var w = [], num_, den, dateF;
      if (po) {
        w.push(inList(need(A, 'orderStatus'), ['Received', 'Recieved', 'Invoiced']));
        num_ = 'SUM(' + need(A, 'recQty') + ')';
        dateF = need(A, 'recDate');
      } else {
        w.push(inList(need(A, 'lineStatus'), ['Canceled', 'Cancelled', 'Invoiced']));
        var st = fld(A, 'salesType');
        if (st) w.push(q(st) + " = 'Sales Order'");
        num_ = 'SUM(' + need(A, 'invQty') + ')';
        dateF = need(A, 'soInvDate');
      }
      den = 'SUM(' + need(A, 'ordQty') + ')';
      w.push(timeCond(dateF, t));
      w = w.concat(filterParts(A, plan));
      var gs = groupSpec(A, plan, dateF);
      var sql = 'SELECT ' + (gs ? gs.sel + ', ' : '') + num_ + ' AS n, ' + den + ' AS d FROM ' + A + where(w) + (gs ? ' GROUP BY ' + gs.by : '');
      var rate = function (n, d) { return d ? (n / d) * 100 : 0; };
      var filledLabel = po ? 'Received units' : 'Invoiced units';
      return runSql(A, sql).then(function (res) {
        var sqls = [{ alias: A, sql: sql }];
        if (!gs) {
          var n0 = res.length ? num(res[0][0]) : 0, d0 = res.length ? num(res[0][1]) : 0;
          return { big: fmtVal(rate(n0, d0), 'pct'), headline: esc(info.label) + phrase(plan, t),
            card: [['Ordered units', fmtVal(d0, 'units')], [filledLabel, fmtVal(n0, 'units')]], sql: sqls, empty: !d0 };
        }
        var gw = groupWidth(gs);
        var rows = res.map(function (r) {
          var k = groupKey(gs, r), n1 = num(r[gw]), d1 = num(r[gw + 1]);
          return { key: k, cells: groupCells(gs, k), n: n1, d: d1, r: rate(n1, d1) };
        }).filter(function (r) { return r.d; });
        var byRate = plan.worst || plan.best || plan.asc;
        if (byRate && gs.kind === 'item') {
          var before = rows.length;
          rows = rows.filter(function (r) { return r.d >= 100; });
          if (rows.length < before) plan.notes.push('Items with fewer than 100 units ordered are left out of the ranking, as in Poor Item Fill Rate.');
        }
        if (plan.best) plan.asc = false;
        if (plan.worst) plan.asc = true;
        sortRows(rows, gs, plan, byRate ? function (r) { return r.r; } : function (r) { return r.d; });
        var tn = 0, td = 0;
        rows.forEach(function (r) { tn += r.n; td += r.d; });
        return {
          headline: esc(info.label) + ' by ' + esc(groupName(gs)) + phrase(plan, t) + (gs.kind === 'month' && !plan.limit ? '' : byRate ? (plan.asc ? ' (lowest first)' : ' (highest first)') : ' (most ordered first)'),
          table: {
            cols: groupCols(gs).concat([{ label: 'Ordered units', type: 'units' }, { label: filledLabel, type: 'units' }, { label: 'Fill rate', type: 'pct', fill: true }]),
            rows: rows.map(function (r) { return r.cells.concat([r.d, r.n, r.r]); }),
            total: ['Total'].concat(gs.kind === 'item' ? [''] : []).concat([td, tn, rate(tn, td)]),
            noun: groupNoun(gs)
          },
          sql: sqls,
          empty: !rows.length
        };
      });
    });
  }

  function execExceptions(plan) {
    var A = EX;
    return loadCols(A).then(function () {
      var st = need(A, 'status'), av = 'IFNULL(' + need(A, 'availPhysical') + ', 0)';
      var flag = '(' + st + " = 'Close Out' AND " + av + ' = 0) OR (' + st + " IN ('Discontinued', 'Launch', 'Active Direct') AND " + av +
        ' > 0) OR (' + st + " = 'Vendor Stockout' AND " + av + ' > 100)';
      var w = [flag];
      var sup = fld(A, 'supplier');
      if (sup) w.push(q(sup) + ' IS NULL OR ' + q(sup) + " NOT IN ('Vendor Co')");
      w = w.concat(filterParts(A, plan));
      if (plan.timeExplicit && plan.time) plan.notes.push('Exceptions are a current list, so ' + plan.time.label + ' was ignored.');
      var item = need(A, 'item');
      var gs = plan.group && plan.group !== 'item' && plan.group !== 'month' ? groupSpec(A, plan, null) : null;
      var sql, sqls = [];
      if (gs) {
        sql = 'SELECT ' + gs.sel + ', COUNT(DISTINCT ' + item + ') AS n FROM ' + A + where(w) + ' GROUP BY ' + gs.by;
        sqls.push({ alias: A, sql: sql });
        return runSql(A, sql).then(function (res) {
          var rows = res.map(function (r) { var k = groupKey(gs, r); return { key: k, cells: groupCells(gs, k), v: num(r[1]) }; });
          sortRows(rows, gs, plan, function (r) { return r.v; });
          return {
            headline: 'Flagged items by ' + esc(groupName(gs)) + phrase(plan, null),
            table: { cols: groupCols(gs).concat([{ label: 'Flagged items', type: 'units' }]), rows: rows.map(function (r) { return r.cells.concat([r.v]); }),
              total: ['Total', rows.reduce(function (s, r) { return s + r.v; }, 0)], noun: groupNoun(gs) },
            sql: sqls,
            empty: !rows.length
          };
        });
      }
      var d = fld(A, 'itemDesc'), pl = fld(A, 'planner');
      sql = 'SELECT ' + item + ' AS i, ' + (d ? 'MAX(' + q(d) + ')' : "''") + ' AS d, MAX(' + st + ') AS s, ' +
        (sup ? 'MAX(' + q(sup) + ')' : "''") + ' AS sp, ' + (pl ? 'MAX(' + q(pl) + ')' : "''") + ' AS p, MAX(' + av + ') AS a FROM ' + A + where(w) + ' GROUP BY ' + item;
      sqls.push({ alias: A, sql: sql });
      return runSql(A, sql).then(function (res) {
        var rows = res.map(function (r) { return [toText(r[0]), toText(r[1]), toText(r[2]), toText(r[3]), toText(r[4]), num(r[5])]; });
        rows.sort(function (a, b) { return b[5] - a[5]; });
        return {
          big: fmtVal(rows.length, 'units'),
          headline: 'Items flagged as item status exceptions' + phrase(plan, null) + (rows.length ? ' (most available physical first)' : ''),
          table: rows.length ? { cols: [{ label: 'ABC Item ID', type: 'text' }, { label: 'Item Description', type: 'text', wide: true },
            { label: 'Replenishment Status', type: 'text' }, { label: 'Supplier Name', type: 'text' }, { label: 'Inventory Planner', type: 'text' },
            { label: 'Available physical', type: 'units' }], rows: rows, total: null, noun: 'items' } : null,
          sql: sqls,
          empty: !rows.length
        };
      });
    });
  }

  function execTransitions(plan) {
    var A = TR;
    return loadCols(A).then(function () {
      var item = need(A, 'item'), rep = need(A, 'replacement');
      var w = [];
      var rs = fld(A, 'repItemStatus'), se = fld(A, 'sellEnd');
      if (rs) w.push(q(rs) + ' IS NULL OR ' + q(rs) + " NOT IN ('Discontinued')");
      if (se) w.push(q(se) + ' IS NULL OR ' + q(se) + ' >= DATE_SUB(CURRENT_DATE(), INTERVAL 3 MONTH)');
      if (plan.itemTokens.length) {
        var ids = plan.itemTokens.concat(plan.itemTokens.map(function (t) { return t.toUpperCase(); }))
          .filter(function (x, i, a) { return a.indexOf(x) === i; });
        w.push(inList(item, ids) + ' OR ' + inList(rep, ids));
      }
      plan.filters.forEach(function (f) {
        var col = fld(A, f.dim);
        if (col) w.push(inList(q(col), f.values));
        else plan.notes.push('The transitions dataset has no ' + dimOf(f.dim).label + ' field, so "' + f.values.join(', ') + '" was not applied.');
      });
      var is = fld(A, 'trItemStatus');
      var buy = is ? 'CASE WHEN ' + q(is) + " = 'Discontinued' THEN 'New' ELSE 'Old' END" : "''";
      var pick = function (k) { var f = fld(A, k); return f ? q(f) : "''"; };
      var sql = 'SELECT ' + buy + ' AS b, ' + item + ' AS i, ' + pick('itemDesc') + ' AS d, ' + pick('whOnHand') + ' AS oh, ' +
        rep + ' AS r, ' + pick('repDesc') + ' AS rd, ' + pick('repAvail') + ' AS ra FROM ' + A + where(w) + ' LIMIT 2000';
      return runSql(A, sql).then(function (res) {
        var seen = {}, rows = [];
        res.forEach(function (r) {
          var key = toText(r[1]) + '|' + toText(r[4]);
          if (seen[key]) return;
          seen[key] = true;
          var n3 = function (v) { return v === null || v === undefined || v === '' ? null : num(v); };
          rows.push([toText(r[0]), toText(r[1]), toText(r[2]), n3(r[3]), toText(r[4]), toText(r[5]), n3(r[6])]);
        });
        var buyNew = rows.filter(function (r) { return r[0] === 'New'; }).length;
        return {
          big: fmtVal(rows.length, 'units'),
          headline: 'Transition SKUs' + (plan.itemTokens.length ? ' for item ' + esc(plan.itemTokens.join(', ')) : '') + phrase({ items: [], filters: plan.filters }, null) +
            (rows.length ? ' · ' + buyNew + ' buy new, ' + (rows.length - buyNew) + ' buy old' : ''),
          table: rows.length ? { cols: [{ label: 'Buy New or Old', type: 'text' }, { label: 'ABC Item ID', type: 'text' }, { label: 'Item Description', type: 'text', wide: true },
            { label: 'WH Current On Hand', type: 'units' }, { label: 'Replacement ID', type: 'text' }, { label: 'Replacement Description', type: 'text', wide: true },
            { label: 'Rep Available on Hand', type: 'units' }], rows: rows, total: null, noun: 'transitions' } : null,
          sql: [{ alias: A, sql: sql }],
          empty: !rows.length
        };
      });
    });
  }

  function execSnapshot(plan) {
    var A = CF;
    var now = new Date(), Y = now.getFullYear(), M = now.getMonth();
    var rel = function (k) { return new Date(Y, M + k, 1); };
    var lt = need(A, 'lineType'), oh = need(A, 'onHand'), inv = need(A, 'invDate'), invQty = need(A, 'invQty');
    var fc = need(A, 'fcDate'), fcU = need(A, 'fcUnits'), ord = need(A, 'ordQty'), ls = need(A, 'lineStatus');
    var site = need(A, 'site'), os = need(A, 'orderStatus'), rs = need(A, 'reqShip');
    var pick = function (k) { var f = fld(A, k); return f ? 'MAX(' + q(f) + ')' : "''"; };
    var x = 'SUM(CASE WHEN ' + lt + " = 'Sales Order' AND " + site + " = '10' AND " + ls + " = 'Open Order' AND " + rs +
      ' <= DATE_ADD(CURDATE(), INTERVAL 10 DAY) THEN ' + ord + ' ELSE 0 END)';
    var sel = [
      need(A, 'item') + ' AS i', pick('itemDesc') + ' AS d', pick('supplier') + ' AS s', pick('program') + ' AS p', pick('status') + ' AS st',
      'SUM(CASE WHEN ' + lt + " = 'Sales Invoice' AND " + inv + ' >= ' + sqlDate(rel(-12)) + ' AND ' + inv + ' < ' + sqlDate(rel(0)) + ' THEN ' + invQty + ' ELSE 0 END) AS s12',
      'SUM(CASE WHEN ' + lt + " = 'Sales Invoice' AND " + inv + ' >= ' + sqlDate(rel(0)) + ' THEN ' + invQty + ' ELSE 0 END) AS mtd',
      'SUM(CASE WHEN ' + lt + " = 'Forecast' AND " + fc + ' >= ' + sqlDate(rel(0)) + ' AND ' + fc + ' < ' + sqlDate(rel(12)) + ' THEN ' + fcU + ' ELSE 0 END) AS f12',
      'AVG(' + oh + ') AS oh',
      'CASE WHEN SUM(' + oh + ') = 0 THEN 0 WHEN AVG(' + oh + ') < ' + x + ' THEN 0 ELSE AVG(' + oh + ') - ' + x + ' END AS av',
      'SUM(CASE WHEN ' + lt + " = 'Sales Order' AND " + site + " = '10' AND " + ls + " = 'Open Order' THEN " + ord + ' ELSE 0 END) AS oso',
      'SUM(CASE WHEN ' + lt + " = 'Purchase Order' AND " + os + " = 'Open Order' AND " + ls + " = 'Open Order' THEN " + ord + ' ELSE 0 END) AS opo'
    ];
    var sql = 'SELECT ' + sel.join(', ') + ' FROM ' + A + where(filterParts(A, plan)) + ' GROUP BY ' + need(A, 'item');
    if (plan.timeExplicit && plan.time) plan.notes.push('The item summary always uses its standard periods (shown on each line), so ' + plan.time.label + ' was ignored. Ask e.g. "sales for item X last month" for a specific period.');
    return runSql(A, sql).then(function (res) {
      var sqls = [{ alias: A, sql: sql }];
      var l12 = spanLabel(rel(-12), rel(0)), n12 = spanLabel(rel(0), rel(12));
      if (res.length === 1) {
        var r = res[0];
        return {
          headline: 'Item <b>' + esc(r[0]) + '</b>' + (r[1] ? ' · ' + esc(r[1]) : ''),
          card: [
            ['Supplier', esc(toText(r[2]) || '–')], ['Program', esc(toText(r[3]) || '–')], ['Replenishment Status', esc(toText(r[4]) || '–')],
            ['Sales units, last 12 full months (' + l12 + ')', fmtVal(r[5], 'units')], ['Sales units this month to date', fmtVal(r[6], 'units')],
            ['Forecast units, ' + n12, fmtVal(r[7], 'units')], ['Physical on hand', fmtVal(r[8], 'units')], ['Available on hand', fmtVal(r[9], 'units')],
            ['Open warehouse sales orders', fmtVal(r[10], 'units')], ['Open PO units', fmtVal(r[11], 'units')]
          ],
          sql: sqls
        };
      }
      return {
        headline: 'Item summary for ' + res.length + ' items',
        table: {
          cols: [{ label: 'ABC Item ID', type: 'text' }, { label: 'Item Description', type: 'text', wide: true }, { label: 'Status', type: 'text' },
            { label: 'Sales L12M', type: 'units' }, { label: 'Fcst next 12', type: 'units' }, { label: 'On hand', type: 'units' },
            { label: 'Available', type: 'units' }, { label: 'Open SO', type: 'units' }, { label: 'Open PO', type: 'units' }],
          rows: res.map(function (r) { return [toText(r[0]), toText(r[1]), toText(r[4]), num(r[5]), num(r[7]), num(r[8]), num(r[9]), num(r[10]), num(r[11])]; }),
          total: null,
          noun: 'items'
        },
        sql: sqls,
        empty: !res.length
      };
    });
  }

  function resolveItems(plan) {
    if (!plan.itemTokens.length || plan.metric === 'transitions') return Promise.resolve();
    var f = fld(CF, 'item');
    if (!f) return Promise.resolve();
    var ids = plan.itemTokens.concat(plan.itemTokens.map(function (t) { return t.toUpperCase(); }))
      .filter(function (x, i, a) { return a.indexOf(x) === i; });
    var sql = 'SELECT ' + q(f) + ' AS i FROM ' + CF + ' WHERE ' + inList(q(f), ids) + ' GROUP BY ' + q(f);
    return runSql(CF, sql).then(function (rows) {
      var found = rows.map(function (r) { return toText(r[0]); });
      plan.items = found;
      var lowerFound = found.map(function (x) { return x.toLowerCase(); });
      var missing = plan.itemTokens.filter(function (t) { return lowerFound.indexOf(t.toLowerCase()) === -1; });
      if (missing.length) {
        plan.missingItems = missing;
        plan.notes.push('No ABC Item ID ' + missing.map(function (x) { return '"' + x + '"'; }).join(', ') + ' in the cross functional dataset, so ' +
          (missing.length === 1 ? 'it was' : 'they were') + ' ignored.');
      }
    });
  }

  function execute(plan) {
    var m = plan.metric;
    var info = METRICS[m];
    if (!plan.time) { plan.time = defaultTime(m); plan.timeExplicit = false; }
    return resolveItems(plan).then(function () {
      var explicitFound = plan.explicitItems.some(function (t) {
        return plan.items.some(function (x) { return x.toLowerCase() === t.toLowerCase(); });
      });
      if (m !== 'transitions' && ((plan.explicitItems.length && !explicitFound) || (m === 'snapshot' && !plan.items.length))) {
        return { headline: 'I couldn\'t find ' + (plan.itemTokens.length === 1 ? 'that item' : 'those items') + '.', sql: [], empty: true, noData: true };
      }
      if (m === 'accuracy') return execAccuracy(plan);
      if (m === 'onhand' || m === 'available' || m === 'wos') return execItemLevel(plan);
      if (m === 'fillpo' || m === 'fillso') return execFill(plan);
      if (m === 'exceptions') return execExceptions(plan);
      if (m === 'transitions') return execTransitions(plan);
      if (m === 'snapshot') return execSnapshot(plan);
      return execAdditive(plan);
    }).then(function (ans) {
      ans.info = info;
      return ans;
    });
  }


  var SMALL = toSet('a an the of is are was what how does do it this that for in on to and by me please explain calculated calculate computed compute worked figured defined define definition formula meaning mean means stand stands work works'.split(' '));

  function definitionAnswer(n) {
    if (!/ (calculat\w*|comput\w*|formula|definition|define[sd]?|mean|means|meaning|stand for|explain|worked out|figured) /.test(n)) return null;
    n = n.replace(/ wos /g, ' wos weeks of supply ').replace(/ eom /g, ' eom end of month ').replace(/ moq /g, ' moq minimum order ')
      .replace(/ l12m /g, ' last 12 months ').replace(/ fcst /g, ' forecast ').replace(/ po /g, ' po purchase order ');
    var words = n.trim().split(' ').filter(function (w) { return !SMALL[w]; });
    var cands = [];
    (window.REPORTS || []).forEach(function (r) {
      (r.formulas || []).forEach(function (f) { cands.push({ name: f.name, plain: f.plain, formula: f.formula, report: r.title }); });
    });
    Object.keys(METRICS).forEach(function (k) { cands.push({ name: METRICS[k].label, plain: METRICS[k].def, report: 'Data Assistant' }); });
    var scored = cands.map(function (c) {
      var cw = norm(c.name).split(' ').filter(function (w) { return !SMALL[w]; });
      var hit = cw.filter(function (w) { return words.indexOf(w) !== -1 || words.indexOf(w + 's') !== -1 || words.indexOf(w.replace(/s$/, '')) !== -1; }).length;
      return { c: c, score: cw.length ? hit / cw.length : 0, hit: hit };
    }).filter(function (s) { return s.hit && s.score >= 0.6; });
    scored.sort(function (a, b) { return b.score - a.score || b.hit - a.hit; });
    if (!scored.length) return null;
    var top = scored.slice(0, 3);
    return top.map(function (s) {
      return '<div class="mda-def"><div class="mda-def-name">' + esc(s.c.name) + ' <span class="mda-def-src">' + esc(s.c.report) + '</span></div>' +
        '<p>' + esc(s.c.plain) + '</p>' +
        (s.c.formula ? '<details><summary>Beast Mode formula</summary><pre>' + esc(s.c.formula) + '</pre></details>' : '') + '</div>';
    }).join('');
  }

  function reportMatches(n, max) {
    var words = n.trim().split(' ').map(function (w) { return w.replace(/[^a-z0-9]/g, ''); })
      .filter(function (w) { return w.length > 2 && !GENERIC_SEARCH[w]; });
    if (!words.length) return [];
    var scored = (window.REPORTS || []).filter(function (r) { return !r.comingSoon && r.url; }).map(function (r) {
      var strong = norm([r.title].concat(r.aliases || []).join(' '));
      var mid = norm((r.topics || []).concat(r.highlights || [], r.groups || []).join(' '));
      var weak = norm([r.description, r.category].concat(r.filters || [], r.columns || []).join(' '));
      var score = 0;
      words.forEach(function (w) {
        var re = new RegExp('\\b' + w.replace(/s$/, '') + 's?\\b');
        if (re.test(strong)) score += 3;
        if (re.test(mid)) score += 2;
        if (re.test(weak)) score += 1;
      });
      return { r: r, score: score };
    }).filter(function (s) { return s.score > 1; });
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored.slice(0, max || 3).map(function (s) { return s.r; });
  }

  var GENERIC_SEARCH = toSet('which what where report reports find see show look can does there that the and for with about open get data info information want need'.split(' '));

  function reportButtons(list) {
    return '<div class="mda-reports">' + list.map(function (r) {
      return '<button type="button" class="mda-report" data-folder="' + esc(r.folder) + '"><b>' + esc(r.title) + '</b><span>' + esc(r.description || '') + '</span></button>';
    }).join('') + '</div>';
  }


  var EXAMPLES = [
    'Top 10 suppliers by sales units last 12 months',
    'Forecast accuracy by program',
    'Open POs by supplier',
    'Items with the lowest weeks of supply',
    'Sales units by month this year',
    'Sales order fill rate by member last month',
    'Flagged item status exceptions by planner',
    'How is Available On Hand calculated?'
  ];

  var ICON_CHAT = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M4 5h16v11H9l-5 4z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M8 9.5h8M8 12.5h5"/></svg>';
  var ICON_SEND = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M3 20.5 21 12 3 3.5 3 10l12 2-12 2z"/></svg>';

  var ui = {};
  var busy = false;

  function build() {
    var launch = document.createElement('button');
    launch.type = 'button';
    launch.className = 'mda-launch';
    launch.setAttribute('aria-haspopup', 'dialog');
    launch.innerHTML = ICON_CHAT + '<span>Ask the data</span>';

    var panel = document.createElement('section');
    panel.className = 'mda-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Data Assistant');
    panel.innerHTML =
      '<header class="mda-head">' +
        '<div class="mda-head-text"><b>Data Assistant</b><span>Answers from this app\'s Domo datasets · no AI service</span></div>' +
        '<button type="button" class="mda-icon-btn mda-clear" title="Start over" aria-label="Start over">' +
          '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/></svg></button>' +
        '<button type="button" class="mda-icon-btn mda-close" title="Close" aria-label="Close">&times;</button>' +
      '</header>' +
      '<div class="mda-log" aria-live="polite"></div>' +
      '<form class="mda-form">' +
        '<textarea class="mda-input" rows="1" placeholder="Ask about sales, forecast, inventory, POs…" aria-label="Your question"></textarea>' +
        '<button type="submit" class="mda-send" aria-label="Ask">' + ICON_SEND + '</button>' +
      '</form>';

    var slot = document.querySelector('[data-mda-slot]');
    if (slot) { launch.classList.add('mda-inline'); slot.appendChild(launch); }
    else document.body.appendChild(launch);
    document.body.appendChild(panel);
    ui = { launch: launch, panel: panel, log: panel.querySelector('.mda-log'), input: panel.querySelector('.mda-input'), form: panel.querySelector('.mda-form') };

    launch.addEventListener('click', function () { setOpen(ui.panel.hidden); });
    panel.querySelector('.mda-close').addEventListener('click', function () { setOpen(false); });
    panel.querySelector('.mda-clear').addEventListener('click', function () { last = null; ui.log.innerHTML = ''; welcome(); ui.input.focus(); });
    ui.form.addEventListener('submit', function (e) { e.preventDefault(); submit(); });
    ui.input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
    });
    ui.input.addEventListener('input', autoGrow);
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    ui.log.addEventListener('click', onLogClick);
  }

  function autoGrow() {
    ui.input.style.height = 'auto';
    ui.input.style.height = Math.min(120, ui.input.scrollHeight) + 'px';
  }

  function setOpen(open) {
    ui.panel.hidden = !open;
    ui.launch.classList.toggle('is-open', open);
    ui.launch.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      if (!ui.log.children.length) welcome();
      ui.input.focus();
      ready().catch(function () {  });
    }
  }

  function welcome() {
    addMsg('bot',
      '<p>Ask a question about sales, forecast, inventory, purchase orders, fill rate, exceptions or transitions. I look it up in this app\'s datasets and show how I worked it out.</p>' +
      '<div class="mda-chips">' + EXAMPLES.map(function (x) { return '<button type="button" class="mda-chip" data-ask="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>' +
      '<p class="mda-muted">Type a member, supplier, program, brand or item ID to filter, e.g. "sales for item 123456 last month". Follow up with "what about last year?" or "by program instead".</p>');
  }

  function addMsg(who, html) {
    var el = document.createElement('div');
    el.className = 'mda-msg mda-' + who;
    el.innerHTML = html;
    ui.log.appendChild(el);
    ui.log.scrollTop = ui.log.scrollHeight;
    return el;
  }

  function addLoading() {
    var el = addMsg('bot', '<div class="mda-loading"><div class="mda-loading-top"><span>Loading data</span><span class="mda-pct">0%</span></div>' +
      '<div class="mda-bar"><i style="width:0%"></i></div></div>');
    var pct = 0;
    var bar = el.querySelector('.mda-bar i'), label = el.querySelector('.mda-pct');
    var timer = setInterval(function () {
      pct += (92 - pct) * 0.08;
      bar.style.width = pct.toFixed(0) + '%';
      label.textContent = pct.toFixed(0) + '%';
    }, 120);
    return {
      el: el,
      done: function () { clearInterval(timer); bar.style.width = '100%'; label.textContent = '100%'; }
    };
  }

  function submit() {
    var text = ui.input.value.trim();
    if (!text || busy) return;
    ui.input.value = '';
    autoGrow();
    ask(text);
  }

  function ask(text) {
    addMsg('user', esc(text));
    var n = ' ' + norm(text) + ' ';

    if (/^ (help|hi|hello|hey|examples?|what can you do|what can i ask|how do i use this|how does this work) $/.test(n) || / what can (you|i) /.test(n)) {
      welcome();
      return;
    }
    if (/^ (reset|clear|start over|new question) $/.test(n)) {
      last = null;
      addMsg('bot', '<p>Starting fresh: the next question won\'t build on the last one.</p>');
      return;
    }
    var def = definitionAnswer(n);
    if (def) { addMsg('bot', def); return; }
    if (/ (which|what) reports? | where (can|do|would|should) i (find|see|look|get) | is there a report | report (for|on|about|that|with|shows?) /.test(n)) {
      var found = reportMatches(n, 3);
      addMsg('bot', found.length
        ? '<p>These reports cover that:</p>' + reportButtons(found)
        : '<p>I couldn\'t match that to a report. Try naming a topic, e.g. "which report shows fill rate?"</p>');
      return;
    }

    busy = true;
    var loading = addLoading();
    var plan;
    ready().then(function () {
      plan = buildPlan(text);
      if (!plan.metric) return null;
      return execute(plan);
    }).then(function (ans) {
      loading.done();
      loading.el.remove();
      if (!ans) { notUnderstood(n, plan); return; }
      last = plan;
      addMsg('bot', renderAnswer(plan, ans));
    }).catch(function (err) {
      loading.done();
      loading.el.remove();
      console.error('[Data Assistant]', err);
      var msg = err && err.friendly ? err.message : 'The data query failed' + (err && err.message ? ': ' + err.message : '.');
      var rep = plan && METRICS[plan.metric] ? reportByFolder(METRICS[plan.metric].report) : null;
      addMsg('bot', '<p class="mda-error">' + esc(msg) + '</p>' + (rep ? '<p>You can check it in the report instead:</p>' + reportButtons([rep]) : ''));
    }).then(function () { busy = false; });
  }

  function notUnderstood(n, plan) {
    var found = reportMatches(n, 2);
    var seen = plan && (plan.filters.length || plan.time)
      ? '<p class="mda-muted">I recognized ' + [plan.filters.map(function (f) { return dimOf(f.dim).label + ' ' + f.values.join(' or '); }).join('; '),
        plan.time ? plan.time.label : ''].filter(Boolean).map(esc).join(' and ') + ', but not what to measure.</p>'
      : '';
    addMsg('bot',
      '<p>I\'m not sure what to measure. Say what you want to see, such as <b>sales</b>, <b>forecast</b>, <b>forecast accuracy</b>, <b>on hand</b>, <b>available</b>, <b>weeks of supply</b>, <b>open orders</b>, <b>open POs</b>, <b>fill rate</b>, <b>exceptions</b> or <b>replacements</b>.</p>' +
      seen +
      '<div class="mda-chips">' + EXAMPLES.slice(0, 4).map(function (x) { return '<button type="button" class="mda-chip" data-ask="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '</div>' +
      (found.length ? '<p>Or one of these reports may help:</p>' + reportButtons(found) : ''));
  }

  var csvStore = {};
  var csvSeq = 0;

  function renderAnswer(plan, ans) {
    var info = ans.info || {};
    var html = '';
    if (plan.followUp) html += '<div class="mda-follow">Following on from: “' + esc(plan.followUp) + '”</div>';
    if (ans.big !== undefined && !ans.noData) html += '<div class="mda-big">' + esc(ans.big) + '</div>';
    html += '<div class="mda-headline">' + ans.headline + '</div>';

    var chips = ['<span class="mda-tag"><i>Measure</i>' + esc(info.label || '') + '</span>'];
    if (plan.time && ['onhand', 'available', 'wos', 'items', 'exceptions', 'transitions', 'snapshot'].indexOf(plan.metric) === -1) {
      chips.push('<span class="mda-tag"><i>Period</i>' + esc(plan.time.label) + (plan.timeExplicit ? '' : ' · default') + '</span>');
    }
    plan.filters.forEach(function (f) { chips.push('<span class="mda-tag"><i>' + esc(dimOf(f.dim).label) + '</i>' + esc(f.values.join(', ')) + '</span>'); });
    if (plan.items.length) chips.push('<span class="mda-tag"><i>ABC Item ID</i>' + esc(plan.items.join(', ')) + '</span>');
    html += '<div class="mda-tags">' + chips.join('') + '</div>';

    if (ans.card) {
      html += '<dl class="mda-card">' + ans.card.map(function (kv) { return '<dt>' + esc(kv[0]) + '</dt><dd>' + kv[1] + '</dd>'; }).join('') + '</dl>';
    }
    if (ans.table) html += renderTable(plan, ans.table);
    if (ans.empty && !ans.noData && !ans.table) html += '<p class="mda-muted">No matching data. Check the filters above, or try a longer period.</p>';
    if (ans.empty && ans.table && !ans.table.rows.length) html += '<p class="mda-muted">No matching data. Check the filters above, or try a longer period.</p>';

    if (plan.notes.length) html += '<ul class="mda-notes">' + plan.notes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';

    if (ans.sql && ans.sql.length) {
      html += '<details class="mda-how"><summary>How this was worked out</summary>' +
        '<p>' + esc(info.def || '') + '</p>' +
        ans.sql.map(function (s) { return '<div class="mda-sql-label">Dataset: ' + esc(s.alias) + '</div><pre>' + esc(s.sql) + '</pre>'; }).join('') +
        '</details>';
    }
    var rep = info.report ? reportByFolder(info.report) : null;
    if (rep) html += '<div class="mda-actions"><button type="button" class="mda-link" data-folder="' + esc(rep.folder) + '">Open ' + esc(rep.title) + ' &rarr;</button></div>';
    return html;
  }

  function cellHtml(v, col) {
    var text = fmtVal(v, col.type);
    var cls = col.type === 'text' ? (col.wide ? 'mda-wide' : '') : 'mda-num';
    if (col.signed && typeof v === 'number' && v) cls += v < 0 ? ' mda-neg' : ' mda-pos';
    if (col.acc && typeof v === 'number') cls += v < 100 ? ' mda-neg' : ' mda-pos';
    if (col.fill && typeof v === 'number') cls += v >= 95 ? ' mda-pos' : v < 90 ? ' mda-neg' : '';
    return '<td class="' + cls + '">' + esc(text) + '</td>';
  }

  function renderTable(plan, t) {
    if (!t.rows.length) return '';
    var show = plan.limit || SHOW_ROWS;
    var rows = t.rows.slice(0, show);
    var id = 'csv' + (++csvSeq);
    csvStore[id] = { cols: t.cols, rows: t.rows, total: t.total, name: (plan.raw || 'answer').slice(0, 60) };
    var head = '<tr><th class="mda-rank">#</th>' + t.cols.map(function (c) { return '<th class="' + (c.type === 'text' ? '' : 'mda-num') + '">' + esc(c.label) + '</th>'; }).join('') + '</tr>';
    var body = rows.map(function (r, i) {
      return '<tr><td class="mda-rank">' + (i + 1) + '</td>' + r.map(function (v, k) { return cellHtml(v, t.cols[k]); }).join('') + '</tr>';
    }).join('');
    var foot = t.total ? '<tr class="mda-total"><td class="mda-rank"></td>' + t.total.map(function (v, k) {
      return k === 0 ? '<td>' + esc(v) + '</td>' : cellHtml(v, t.cols[k]);
    }).join('') + '</tr>' : '';
    var count = t.rows.length > rows.length
      ? 'Showing ' + rows.length + ' of ' + fmtInt.format(t.rows.length) + ' ' + esc(t.noun || 'rows')
      : fmtInt.format(t.rows.length) + ' ' + esc(t.rows.length === 1 ? (t.noun || 'rows').replace(/(es|s)$/, '') : (t.noun || 'rows'));
    return '<div class="mda-table-wrap"><table class="mda-table"><thead>' + head + '</thead><tbody>' + body + foot + '</tbody></table></div>' +
      '<div class="mda-table-foot"><span>' + count + (t.total ? ' · total covers all ' + esc(t.noun || 'rows') : '') + '</span>' +
      '<button type="button" class="mda-csv" data-csv="' + id + '">Download CSV</button></div>';
  }

  function downloadCsv(id) {
    var d = csvStore[id];
    if (!d) return;
    var cell = function (v) {
      var s = v === null || v === undefined ? '' : typeof v === 'number' ? String(Math.round(v * 100) / 100) : String(v);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    var lines = [d.cols.map(function (c) { return cell(c.label); }).join(',')];
    d.rows.forEach(function (r) { lines.push(r.map(cell).join(',')); });
    if (d.total) lines.push(d.total.map(cell).join(','));
    var blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (d.name.replace(/[^A-Za-z0-9 _-]+/g, '').trim() || 'answer') + '.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function openFolder(folder) {
    var r = reportByFolder(folder);
    if (!r || !r.url) return;
    if (typeof window.openReport === 'function') { window.openReport(r.url); return; }
    var inReport = !/\/Landing\/?(index\.html)?$/i.test(window.location.pathname) && !!document.querySelector('script[src^="../assets/"]');
    window.location.href = (inReport ? '../' : '') + r.url + window.location.search;
  }

  function onLogClick(e) {
    var chip = e.target.closest('[data-ask]');
    if (chip) { if (!busy) ask(chip.getAttribute('data-ask')); return; }
    var rep = e.target.closest('[data-folder]');
    if (rep) { openFolder(rep.getAttribute('data-folder')); return; }
    var csv = e.target.closest('[data-csv]');
    if (csv) downloadCsv(csv.getAttribute('data-csv'));
  }

  window.abcAssistant = {
    plan: function (text) { return ready().then(function () { return buildPlan(text); }); },
    run: function (text) {
      return ready().then(function () {
        var plan = buildPlan(text);
        return plan.metric ? execute(plan).then(function (ans) { last = plan; return { plan: plan, answer: ans, html: renderAnswer(plan, ans) }; }) : { plan: plan, answer: null };
      });
    },
    definition: function (text) { return definitionAnswer(' ' + norm(text) + ' '); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
