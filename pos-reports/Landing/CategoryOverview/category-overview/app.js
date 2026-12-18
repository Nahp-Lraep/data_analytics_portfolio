(function () {
  'use strict';

  var DATASET = 'TransactionsABCReports';
  var FIELDS = {
    date: 'transactionDate',
    businessUnit: 'businessUnit',
    supplier: 'supplierName',
    brand: 'brand',
    upc: 'upc',
    itemDescription: 'itemDescription',
    retail: 'retailDollarsSold',   
    cost: 'costDollarsSold',       
    units: 'qtySold',              
    region: 'region',
    program: 'programName',        
    partnerco: 'abcItemId',            
    posClass: 'class',             
    posSubclass: 'subclass',       
    member: 'memberName',
    storeNumber: 'storeNumber',
    storeName: 'storeName'
  };

  var REGION_STATES = {
    'Great Lakes': ['MO', 'IL', 'KY', 'TN', 'MI', 'IN', 'OH'],
    'Midwest': ['IA', 'MN', 'SD', 'WI', 'NE', 'ND'],
    'Northeast': ['NY', 'NH', 'CT'],
    'Northwest': ['MT', 'WY', 'OR', 'WA', 'ID'],
    'South': ['TX', 'KS', 'OK', 'AR'],
    'Southwest': ['CO', 'AZ', 'NV', 'UT', 'NM']
  };
  var NON_POS_STATES = ['AL', 'AK', 'CA', 'DE', 'FL', 'GA', 'HI', 'LA', 'ME', 'MD', 'MA', 'MS',
    'NJ', 'NC', 'PA', 'RI', 'SC', 'VT', 'VA', 'WV', 'DC'];
  var COUNT_FIELDS = [FIELDS.upc, FIELDS.businessUnit, FIELDS.supplier];
  var WEEK_START = 0;         
  var BOARD_SIZE = 10;        
  var DEFAULT_TF = 'week';    
  var GROWTH_POOL = 20;       

  var state = {
    tf: DEFAULT_TF, customFrom: null, customTo: null, member: [], bu: [], posClass: [], posSubclass: [], focus: null,
    rankMode: 'retail', order: 'top',
    dailyMeasure: 'retail',  
    dailyGrain: 'day',       
    dailyLy: false           
  };
  var meta = { asOf: null, start: null, bus: [], posClasses: [], posSubclasses: [], members: [], source: 'sample' };
  var view = null;      
  var provider = null;  

  var $ = function (sel) { return document.querySelector(sel); };
  var calmMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DIM_LABELS = { supplier: 'Supplier', brand: 'Brand', item: 'Item' };

  var DAY_MS = 86400000;
  function dayOf(y, m, d) { return Math.floor(Date.UTC(y, m, d) / DAY_MS); }
  function dateOf(day) { return new Date(day * DAY_MS); }
  function weekday(day) { return (day + 4) % 7; } 
  function shiftYear(day, by) {
    var d = dateOf(day), y = d.getUTCFullYear() + by, m = d.getUTCMonth();
    return dayOf(y, m, Math.min(d.getUTCDate(), new Date(Date.UTC(y, m + 1, 0)).getUTCDate()));
  }
  var WEEK_LY_DAYS = 364;
  function lyDay(day) { return state.tf === 'week' ? day - WEEK_LY_DAYS : shiftYear(day, -1); }
  function tyDay(day) { return state.tf === 'week' ? day + WEEK_LY_DAYS : shiftYear(day, 1); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isoDay(day) { var d = dateOf(day); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function fmtDay(day, withYear) {
    var d = dateOf(day);
    return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate() + (withYear ? ', ' + d.getUTCFullYear() : '');
  }
  function parseDay(v) {
    if (v == null || v === '') return null;
    var m = String(v).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return dayOf(+m[1], +m[2] - 1, +m[3]);
    var d = new Date(v);
    return isNaN(d) ? null : dayOf(d.getFullYear(), d.getMonth(), d.getDate());
  }
  function num(v) { var n = +v; return isFinite(n) ? n : 0; }
  function partnercoLabel(v) {
    var s = String(v == null ? '' : v).trim();
    return s && s.toLowerCase() !== 'null' ? 'PartnerCo' : 'Non-PartnerCo';
  }

  function count(v) {
    var a = Math.abs(v);
    if (a >= 1e6) return (v / 1e6).toFixed(1) + 'M';
    if (a >= 1e4) return (v / 1e3).toFixed(0) + 'K';
    return Math.round(v).toLocaleString('en-US');
  }
  function pct(v, digits) { return isFinite(v) ? (v * 100).toFixed(digits == null ? 1 : digits) + '%' : '–'; }
  function signedPct(v) { return isFinite(v) ? (v >= 0 ? '+' : '') + (v * 100).toFixed(1) + '%' : 'new'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function signedMoney(v) { return (v >= 0 ? '+' : '') + money(v); }

  function blank() { return { n: 0, retail: 0, cost: 0 }; }
  function add(t, r) { t.n += r.n; t.retail += r.retail; t.cost += r.cost; return t; }
  function margin(t) { return t.retail - t.cost; }
  function marginPct(t) { return t.retail ? (t.retail - t.cost) / t.retail : NaN; }
  var exactFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function moneyExact(v) { return exactFmt.format(v || 0); }
  function signedMoneyExact(v) { return (v >= 0 ? '+' : '') + moneyExact(v); }
  function money(v) {
    var a = Math.abs(v), sign = v < 0 ? '-' : '';
    if (a >= 1e9) return sign + '$' + (a / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return sign + '$' + (a / 1e6).toFixed(a >= 1e8 ? 0 : 1) + 'M';
    if (a >= 1e3) return sign + '$' + (a / 1e3).toFixed(a >= 1e5 ? 0 : 1) + 'K';
    return sign + '$' + a.toFixed(0);
  }
  function growth(cur, prev) { return prev ? cur / prev - 1 : (cur ? Infinity : 0); }


  var RESULT_TTL_MS = 30 * 60 * 1000;
  var resultStore = (function () {
    var DB = 'categoryReview.results', STORE = 'q';
    var opened = null;
    function open() {
      if (opened) return opened;
      opened = new Promise(function (resolve) {
        try {
          var req = indexedDB.open(DB, 1);
          req.onupgradeneeded = function () { req.result.createObjectStore(STORE); };
          req.onsuccess = function () { resolve(req.result); prune(req.result); };
          req.onerror = req.onblocked = function () { resolve(null); };
        } catch (e) { resolve(null); }
      });
      return opened;
    }
    function prune(db) {
      try {
        var store = db.transaction(STORE, 'readwrite').objectStore(STORE), now = Date.now();
        store.openCursor().onsuccess = function (e) {
          var cur = e.target.result;
          if (!cur) return;
          if (!cur.value || now - cur.value.t >= RESULT_TTL_MS) cur.delete();
          cur.continue();
        };
      } catch (e) {  }
    }
    function read(key) {
      return open().then(function (db) {
        if (!db) return null;
        return new Promise(function (resolve) {
          try {
            var req = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
            req.onsuccess = function () {
              var hit = req.result;
              resolve(hit && Date.now() - hit.t < RESULT_TTL_MS ? hit.rows : null);
            };
            req.onerror = function () { resolve(null); };
          } catch (e) { resolve(null); }
        });
      });
    }
    function write(key, rows) {
      open().then(function (db) {
        if (!db) return;
        try { db.transaction(STORE, 'readwrite').objectStore(STORE).put({ t: Date.now(), rows: rows }, key); } catch (e) {  }
      });
    }
    return { read: read, write: write };
  })();

  var domoProvider = (function () {
    var F = FIELDS;
    var DIM_FIELDS = {
      day: [F.date], bu: [F.businessUnit], supplier: [F.supplier],
      brand: [F.brand], item: [F.upc, F.itemDescription],
      member: [F.member],
      store: [F.region, F.member, F.storeNumber, F.storeName],
      program: [F.program],
      partnerco: [F.partnerco],
      upc: [F.upc]                 
    };
    var enc = function (list) { return list.map(encodeURIComponent).join(','); };
    var quote = function (v) { return "'" + String(v).replace(/'/g, "\\'") + "'"; };

    function filterParam(q) {
      var f = q.filters || {}, parts = [];
      if (q.from != null) parts.push(F.date + ' >= ' + quote(isoDay(q.from)));
      if (q.to != null) parts.push(F.date + ' <= ' + quote(isoDay(q.to)));
      [['bu', F.businessUnit], ['posClass', F.posClass], ['posSubclass', F.posSubclass], ['member', F.member]].forEach(function (lf) {
        var vals = f[lf[0]];
        if (vals && vals.length > 1) parts.push(lf[1] + ' in ' + JSON.stringify(vals.map(String)));
        else if (vals && vals.length) parts.push(lf[1] + ' = ' + quote(vals[0]));
      });
      if (f.program) parts.push(F.program + ' = ' + quote(f.program));
      if (f.programIsBlank) parts.push(F.program + ' is null');
      if (f.focus) parts.push((f.focus.dim === 'item' ? F.upc : DIM_FIELDS[f.focus.dim][0]) + ' = ' + quote(f.focus.key));
      return parts.length ? '&filter=' + encodeURIComponent(parts.join(', ')) : '';
    }
    var cache = {};
    function get(url, persist) {
      if (cache[url]) return cache[url];
      var t0 = performance.now();
      var saved = persist ? resultStore.read(url) : Promise.resolve(null);
      var p = saved.then(function (rows) {
        if (rows) {
          console.debug('[Category Review] saved copy · ' + rows.length + ' rows · ' + decodeURIComponent(url));
          return rows;
        }
        return domo.get(url).then(function (rows) {
          console.debug('[Category Review] ' + Math.round(performance.now() - t0) + ' ms · ' +
            (rows ? rows.length : 0) + ' rows · ' + decodeURIComponent(url));
          if (persist && rows) resultStore.write(url, rows);
          return rows;
        });
      }).catch(function (err) {
        delete cache[url]; 
        console.error('[Category Review] Query failed:', decodeURIComponent(url), err);
        throw err;
      });
      cache[url] = p;
      return p;
    }
    var columnsLogged = false;
    function logColumns() {
      if (columnsLogged) return;
      columnsLogged = true;
      domo.get('/data/v1/' + DATASET + '?limit=1').then(function (rows) {
        var cols = rows && rows[0] ? Object.keys(rows[0]) : [];
        console.warn('[Category Review] Columns available in ' + DATASET + ' (use these names in FIELDS at the top of app.js):\n  ' + cols.join('\n  '));
      }).catch(function (e) { console.warn('[Category Review] Could not list columns:', e); });
    }
    function dateValue(r) {
      if (r[F.date] != null) return r[F.date];
      for (var k in r) if (/date|day/i.test(k)) return r[k];
      return null;
    }
    function aggValue(r, agg, field) {
      if (r[agg + '(' + field + ')'] != null) return num(r[agg + '(' + field + ')']);
      return num(r[field]);
    }
    var LIST_FILTERS = ['bu', 'posClass', 'posSubclass', 'member'];
    var inListRejected = false;
    function query(q) {
      var f = q.filters || {};
      var multi = LIST_FILTERS.filter(function (k) { return f[k] && f[k].length > 1; })[0];
      if (!multi) return queryOnce(q);
      if (inListRejected) return splitQuery(q, multi);
      return queryOnce(q).catch(function (err) {
        var status = err && err.status;
        if (status >= 400 && status < 500) {
          if (!inListRejected) console.warn('[Category Review] Domo rejected the "in [...]" filter; using one query per value.', err);
          inListRejected = true;
        }
        return splitQuery(q, multi);
      });
    }
    function splitQuery(q, multi) {
      var f = q.filters || {};
      return Promise.all(f[multi].map(function (val) {
        var f2 = {};
        for (var k in f) f2[k] = f[k];
        f2[multi] = [val];
        return query({ by: q.by, from: q.from, to: q.to, filters: f2, lean: q.lean, units: q.units });
      })).then(function (parts) { return mergeRows(parts, q.by); });
    }
    function rowKey(r, dims) {
      return dims.map(function (d) {
        return d === 'store' ? r.region + '\u0000' + r.store : r[d];
      }).join('\u0001');
    }
    function mergeRows(parts, dims) {
      var map = {};
      parts.forEach(function (rows) {
        rows.forEach(function (r) {
          var k = rowKey(r, dims), m = map[k];
          if (!m) { map[k] = m = {}; for (var p in r) m[p] = r[p]; return; }
          m.n += r.n; m.retail += r.retail; m.cost += r.cost;
          if (r.units != null) m.units = (m.units || 0) + r.units;
        });
      });
      return Object.keys(map).map(function (k) { return map[k]; });
    }

    function queryOnce(q) {
      var dims = q.by, dimFields = [];
      dims.forEach(function (d) { dimFields = dimFields.concat(DIM_FIELDS[d]); });
      var groupFields = dimFields.filter(function (f) { return f !== F.date; });
      if (q.units) {
        return get('/data/v1/' + DATASET + '?fields=' + enc(dimFields.concat([F.units])) +
          (groupFields.length ? '&groupby=' + enc(groupFields) : '') +
          (dims.indexOf('day') >= 0 ? '&dategrain=' + encodeURIComponent(F.date + ' by day') : '') +
          '&sum=' + encodeURIComponent(F.units) + filterParam(q), true).then(function (rows) {
          return (rows || []).map(function (r) {
            var o = { n: 0, retail: 0, cost: 0, units: aggValue(r, 'sum', F.units) };
            if (dims.indexOf('day') >= 0) o.day = parseDay(dateValue(r));
            return o;
          });
        });
      }
      var cf = COUNT_FIELDS.filter(function (f) { return dimFields.indexOf(f) < 0; })[0];
      var dollars = q.lean ? [F.retail] : [F.retail, F.cost];
      var url = '/data/v1/' + DATASET + '?fields=' + enc(dimFields.concat(q.lean ? [] : [cf]).concat(dollars)) +
        (groupFields.length ? '&groupby=' + enc(groupFields) : '') +
        (dims.indexOf('day') >= 0 ? '&dategrain=' + encodeURIComponent(F.date + ' by day') : '') +
        (q.lean ? '' : '&count=' + encodeURIComponent(cf)) + '&sum=' + enc(dollars) + filterParam(q);
      return get(url, true).then(function (rows) {
        return (rows || []).map(function (r) {
          var o = { n: q.lean ? 0 : aggValue(r, 'count', cf), retail: aggValue(r, 'sum', F.retail),
            cost: q.lean ? 0 : aggValue(r, 'sum', F.cost) };
          if (dims.indexOf('day') >= 0) o.day = parseDay(dateValue(r));
          if (dims.indexOf('bu') >= 0) o.bu = String(r[F.businessUnit] || 'Unassigned');
          if (dims.indexOf('supplier') >= 0) o.supplier = String(r[F.supplier] || 'Unknown supplier');
          if (dims.indexOf('brand') >= 0) o.brand = String(r[F.brand] || 'Unknown brand');
          if (dims.indexOf('item') >= 0) {
            o.item = String(r[F.upc] || '');
            o.label = o.item + ' – ' + (r[F.itemDescription] || '');
          }
          if (dims.indexOf('member') >= 0) o.member = String(r[F.member] || 'Unknown member');
          if (dims.indexOf('program') >= 0) o.program = String(r[F.program] || 'No program');
          if (dims.indexOf('partnerco') >= 0) o.partnerco = partnercoLabel(r[F.partnerco]);
          if (dims.indexOf('upc') >= 0) o.upc = String(r[F.upc] || '');
          if (dims.indexOf('store') >= 0) {
            o.region = String(r[F.region] || 'No region');
            o.store = [r[F.member], r[F.storeNumber], r[F.storeName]].map(function (s) { return s == null ? '' : String(s); }).join('-');
          }
          return o;
        });
      });
    }
    function distinct(field) {
      return get('/data/v1/' + DATASET + '?fields=' + encodeURIComponent(field) + '&groupby=' + encodeURIComponent(field))
        .then(function (rows) {
          return rows.map(function (r) { return r[field]; }).filter(function (v) { return v != null && v !== ''; }).map(String).sort();
        });
    }
    function hierarchy(hasClass, hasSub) {
      var fields = [F.businessUnit].concat(hasClass ? [F.posClass] : [], hasSub ? [F.posSubclass] : []);
      return get('/data/v1/' + DATASET + '?fields=' + enc(fields) + '&groupby=' + enc(fields), true).then(function (rows) {
        var s = function (v) { return v == null || v === '' ? null : String(v); };
        return (rows || []).map(function (r) {
          return { bu: s(r[F.businessUnit]), cls: s(r[F.posClass]), sub: s(r[F.posSubclass]) };
        });
      });
    }
    function fetchBounds() {
      return get('/data/v1/' + DATASET + '?fields=' + encodeURIComponent(F.date) +
        '&max=' + encodeURIComponent(F.date) + '&min=' + encodeURIComponent(F.date)).then(function (rows) {
        var b = rows && rows[0] ? rows[0] : {};
        var asOf = parseDay(b['max(' + F.date + ')'] || b[F.date]);
        if (asOf == null) throw new Error('Could not read the latest ' + F.date);
        var start = parseDay(b['min(' + F.date + ')']);
        return { asOf: asOf, start: start != null ? start : asOf - 730 };
      });
    }
    function fetchLists() {
      var optional = function (field, what) {
        return distinct(field).catch(function (err) {
          console.warn('[Category Review] ' + what + ' column "' + field + '" not found; that filter is off.', err);
          logColumns();
          return null;
        });
      };
      return Promise.all([distinct(F.businessUnit).catch(function (err) {
        console.error('[Category Review] Business unit list unavailable:', err);
        return null;
      }), optional(F.posClass, 'POS Class'), optional(F.posSubclass, 'POS Subclass'), optional(F.member, 'Member Name')])
        .then(function (res) {
          return { bus: res[0] || [], posClasses: res[1] || [], posClassMissing: res[1] == null,
            posSubclasses: res[2] || [], posSubclassMissing: res[2] == null,
            members: res[3] || [], memberMissing: res[3] == null };
        });
    }
    function saveMeta(m) {
      try { localStorage.setItem(META_KEY, JSON.stringify({ t: Date.now(), m: m })); } catch (e) {  }
    }
    function fetchMeta() {
      return Promise.all([fetchBounds(), fetchLists()]).then(function (res) {
        var m = res[0];
        for (var k in res[1]) m[k] = res[1][k];
        saveMeta(m);
        return m;
      });
    }
    var META_KEY = 'categoryReview.meta.v4', META_TTL_MS = 30 * 60 * 1000;
    var refreshSavedMeta = null;
    function init(onFresher, onLists) {
      if (typeof domo === 'undefined' || !domo.get) return Promise.reject(new Error('Domo runtime not available'));
      var saved = null;
      try { saved = JSON.parse(localStorage.getItem(META_KEY) || 'null'); } catch (e) { saved = null; }
      if (saved && saved.m && Date.now() - saved.t < META_TTL_MS) {
        refreshSavedMeta = function () {
          return fetchMeta().then(function (m) {
            if (m.asOf !== saved.m.asOf || m.bus.join('|') !== saved.m.bus.join('|')) onFresher(m);
          }).catch(function () {  });
        };
        return Promise.resolve(saved.m);
      }
      var lists = fetchLists();
      return fetchBounds().then(function (m) {
        var old = saved && saved.m ? saved.m : {};
        ['bus', 'posClasses', 'posSubclasses', 'members'].forEach(function (k) { m[k] = old[k] || []; });
        ['posClassMissing', 'posSubclassMissing', 'memberMissing'].forEach(function (k) { m[k] = !!old[k]; });
        m.listsPending = true;
        lists.then(function (l) {
          for (var k in l) m[k] = l[k];
          delete m.listsPending;
          saveMeta(m);
          onLists(m);
        });
        return m;
      });
    }
    function refreshMeta() {
      if (!refreshSavedMeta) return;
      var refresh = refreshSavedMeta;
      refreshSavedMeta = null;
      refresh();
    }
    return { init: init, query: query, hierarchy: hierarchy, logColumns: logColumns, refreshMeta: refreshMeta };
  })();

  function missingField(err) {
    var m = String(err && (err.message || err.body || err)).match(/field alias (\S+) was requested/);
    return m ? m[1] : null;
  }

  var sampleProvider = (function () {
    var seed = 20261012;
    function rnd() { seed = (seed + 0x6d2b79f5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }

    var CATS = [
      ['Janitorial Chemicals', 1.4, 0.36, 0.07, 0.10, 24, ['Neutral Floor Cleaner 1 gal', 'Glass Cleaner 32 oz', 'Degreaser 1 gal', 'Disinfectant Spray 19 oz']],
      ['Can Liners', 1.2, 0.24, 0.03, 0.04, 38, ['Can Liner 33 gal 1.5 mil', 'Can Liner 56 gal 2 mil', 'Can Liner 13 gal Drawstring']],
      ['Paper Towels & Tissue', 1.6, 0.21, -0.04, 0.08, 42, ['Roll Towel 8 in x 800 ft', 'Multifold Towel 4000 ct', 'Bath Tissue 2-Ply 96 ct']],
      ['Food Service Disposables', 1.3, 0.27, 0.12, 0.18, 31, ['Foam Cup 16 oz', 'Clear Deli Container 32 oz', 'Nitrile Glove Large']],
      ['Safety & PPE', 0.9, 0.33, -0.09, 0.05, 15, ['Safety Glasses Clear', 'Hi-Vis Vest Class 2', 'Ear Plugs 200 pr']],
      ['Hand Care', 0.6, 0.41, 0.15, 0.12, 19, ['Foam Hand Soap 1200 mL', 'Hand Sanitizer Gel 1 L', 'Lotion Soap 1 gal']],
      ['Floor Care', 0.5, 0.38, 0.02, 0.06, 56, ['Floor Finish 5 gal', 'Stripper 5 gal', 'Burnishing Pad 20 in']],
      ['Packaging & Shipping', 0.9, 0.22, 0.09, 0.22, 27, ['Stretch Film 18 in', 'Packing Tape 2 in', 'Corrugated Box 12x12x12']],
      ['Breakroom Supplies', 0.45, 0.29, 0.18, 0.15, 12, ['Coffee Filters 12 cup', 'Stir Sticks 1000 ct', 'Paper Plate 9 in']],
      ['Cleaning Tools', 0.4, 0.35, -0.02, 0.05, 22, ['Microfiber Cloth 12 pk', 'Wet Mop Head Large', 'Angle Broom']],
      ['Dispensers', 0.3, 0.31, 0.24, 0.03, 64, ['Towel Dispenser Black', 'Soap Dispenser 1200 mL', 'Tissue Dispenser Twin']],
      ['Equipment', 0.35, 0.19, -0.13, 0.09, 410, ['Wet/Dry Vac 10 gal', 'Mop Bucket Wringer 35 qt', 'Backpack Vacuum']]
    ];
    var SUPPLIERS = ['Prairie Ridge Supply', 'Keystone Chemical', 'Blue Heron Paper', 'Granite Packaging', 'Cedar Creek Mfg',
      'Lakeshore Industrial', 'Summit Safety Products', 'Ironwood Tools', 'Harbor Point Foodservice', 'Northgate Plastics',
      'Silver Maple Brands', 'Copperfield Distribution', 'Riverbend Paper Mills', 'Highplains Chemical', 'Oak Hollow Products',
      'Clearwater Sanitation', 'Bluestem Packaging', 'Fieldstone Supply', 'Juniper Labs', 'Westwind Equipment',
      'Sandhill Disposables', 'Pinecrest Hygiene', 'Twin Rivers Mfg', 'Meadowlark Goods'];
    var BRANDS = ['PureShine', 'TuffBag', 'SoftTouch', 'ServeRight', 'GuardLine', 'FreshHands', 'GlossMax', 'WrapPro',
      'BrewEase', 'SweepWell', 'DispensAll', 'PowerClean', 'ClearView', 'EcoRoll', 'ProGrip', 'SafeStep',
      'AquaFoam', 'SteelCore', 'QuickSeal', 'BrightPath', 'TidyTime', 'HeavyHaul', 'SoftLeaf', 'KleenKit',
      'PrimeServe', 'ShieldPro', 'EverDry', 'ToughTape', 'MaxLoad', 'TrueBlue'];
    var BUS = ['Retail - North', 'Retail - South', 'Retail - West', 'Wholesale - Central', 'Wholesale - East',
      'Farm & Ranch - East', 'Farm & Ranch - West', 'Online'];
    var BU_WEIGHT = [0.5, 0.42, 0.33, 0.45, 0.3, 0.28, 0.22, 0.18];

    var STORE_TOWNS = {
      'Great Lakes': ['Columbia', 'Peoria', 'Bowling Green', 'Cookeville', 'Lansing', 'Muncie', 'Findlay'],
      'Midwest': ['Ames', 'Mankato', 'Sioux Falls', 'Eau Claire', 'Kearney', 'Fargo', 'Grand Island', 'Ottumwa'],
      'Northeast': ['Watertown', 'Keene', 'Torrington'],
      'Northwest': ['Billings', 'Casper', 'Bend', 'Yakima', 'Twin Falls'],
      'South': ['Abilene', 'Salina', 'Enid', 'Conway', 'Lubbock', 'Tyler'],
      'Southwest': ['Greeley', 'Prescott', 'Elko', 'Logan', 'Farmington']
    };
    var MEMBERS = ['Prairie Farm Supply', 'Heartland Co-op', 'Big Sky Ranch Supply', 'Riverbend Feed & Seed', 'Lone Star Farm Store'];
    var stores = [], storeSlots = null; 

    var SAMPLE_PROGRAMS = ['Spring Booking', 'Fall Booking', 'Co-op Advertising', 'Volume Rebate', 'New Store Opening',
      'Private Label', 'Dealer Direct', 'Market Pricing', 'Seasonal Fill-In', 'Clearance', 'Vendor Promo', 'Warehouse Deal',
      'Ranch Essentials', 'Pet & Livestock Feed', 'Lawn & Garden Days', 'Holiday Gift'];
    var items = [], facts = null, asOf, start;

    function buildStores() {
      var n = 0;
      Object.keys(STORE_TOWNS).forEach(function (region, ri) {
        STORE_TOWNS[region].forEach(function (town) {
          stores.push({ region: region, member: MEMBERS[n % MEMBERS.length], key: MEMBERS[n % MEMBERS.length] + '-' + (101 + n) + '-' + town,
            w: (0.4 + rnd() * 1.6) * (1 + (ri % 3) * 0.25) });
          n++;
        });
      });
      var total = stores.reduce(function (s, x) { return s + x.w; }, 0);
      storeSlots = new Uint16Array(1000);
      var slot = 0;
      stores.forEach(function (s, i) {
        var count = Math.round(s.w / total * 1000);
        for (var k = 0; k < count && slot < 1000; k++) storeSlots[slot++] = i;
      });
      while (slot < 1000) storeSlots[slot++] = stores.length - 1;
    }
    function storeOf(i) { return storeSlots[(facts.it[i] * 31 + facts.bu[i] * 17 + facts.d[i] * 7) % 1000]; }

    function build() {
      var now = new Date();
      asOf = dayOf(now.getFullYear(), now.getMonth(), now.getDate()) - 1;
      start = asOf - 760;
      var brandSupplier = BRANDS.map(function (b, i) { return i % SUPPLIERS.length; });
      for (var i = 0; i < 96; i++) {
        var c = CATS[i % CATS.length], bi = (i * 7 + Math.floor(i / 12)) % BRANDS.length;
        var noun = c[6][Math.floor(rnd() * c[6].length)];
        items.push({
          upc: '0' + String(71234500000 + i * 1373 + Math.floor(rnd() * 900)).slice(0, 11),
          desc: BRANDS[bi] + ' ' + noun,
          sub: noun.split(' ').slice(0, 2).join(' '), 
          program: SAMPLE_PROGRAMS[(i * 5 + Math.floor(i / 7)) % SAMPLE_PROGRAMS.length],
          partnerco: (i * 3) % 10 < 4 ? 'PartnerCo' : 'Non-PartnerCo', 
          cat: c[0], brand: BRANDS[bi], supplier: SUPPLIERS[brandSupplier[bi]],
          base: 310 * c[1] * (0.25 + Math.pow(rnd(), 2) * 2.4),
          margin: c[2] + (rnd() - 0.5) * 0.06,
          grow: c[3] + (rnd() - 0.5) * 0.2,
          season: c[4], price: c[5] * (0.7 + rnd() * 0.6)
        });
      }
      var days = asOf - start + 1, n = days * items.length * BUS.length;
      facts = { d: new Int32Array(n), bu: new Uint8Array(n), it: new Uint16Array(n), cnt: new Uint16Array(n),
        retail: new Float32Array(n), cost: new Float32Array(n), n: 0 };
      var WD = [0.4, 1.08, 1.12, 1.1, 1.08, 1.02, 0.6];
      for (var day = start; day <= asOf; day++) {
        var yearsBack = (asOf - day) / 365;
        var doy = (day - dayOf(dateOf(day).getUTCFullYear(), 0, 1)) / 365;
        for (var k = 0; k < items.length; k++) {
          var it = items[k];
          var season = 1 + it.season * Math.sin((doy - 0.2) * Math.PI * 2);
          var level = it.base * WD[weekday(day)] * season * Math.pow(1 + it.grow, -yearsBack);
          for (var b = 0; b < BUS.length; b++) {
            if ((k + b) % 3 === 0) continue; 
            var transactions = Math.round(level * BU_WEIGHT[b] * (0.7 + rnd() * 0.6) / 18);
            if (!transactions) continue;
            var j = facts.n++;
            facts.d[j] = day; facts.bu[j] = b; facts.it[j] = k; facts.cnt[j] = transactions;
            var retail = transactions * it.price * (1.4 + rnd() * 1.2);
            facts.retail[j] = retail;
            facts.cost[j] = retail * (1 - it.margin * (0.85 + rnd() * 0.3));
          }
        }
      }
    }

    function lowerBound(day) {
      var lo = 0, hi = facts.n;
      while (lo < hi) { var mid = (lo + hi) >> 1; if (facts.d[mid] < day) lo = mid + 1; else hi = mid; }
      return lo;
    }

    function query(q) {
      return new Promise(function (resolve) { setTimeout(function () { resolve(compute(q)); }, 0); });
    }

    function compute(q) {
      var f = q.filters || {}, by = q.by, groups = {};
      var buAllowed = null;
      if (f.bu && f.bu.length) {
        buAllowed = BUS.map(function (name) { return f.bu.indexOf(name) >= 0; });
      }
      for (var i = lowerBound(q.from); i < facts.n && facts.d[i] <= q.to; i++) {
        if (buAllowed && !buAllowed[facts.bu[i]]) continue;
        var it = items[facts.it[i]];
        if (f.posClass && f.posClass.length && f.posClass.indexOf(it.cat) < 0) continue; 
        if (f.posSubclass && f.posSubclass.length && f.posSubclass.indexOf(it.sub) < 0) continue;
        if (f.member && f.member.length && f.member.indexOf(stores[storeOf(i)].member) < 0) continue;
        if (f.program && it.program !== f.program) continue;
        if (f.programIsBlank && it.program != null && String(it.program).trim() !== '') continue;
        if (f.focus) {
          var fv = f.focus.dim === 'item' ? it.upc : it[f.focus.dim];
          if (fv !== f.focus.key) continue;
        }
        var key = '', row;
        for (var k = 0; k < by.length; k++) key += (k ? '|' : '') + (by[k] === 'day' ? facts.d[i] : by[k] === 'item' ? it.upc : by[k] === 'bu' ? facts.bu[i] : by[k] === 'store' ? 's' + storeOf(i) : by[k] === 'member' ? stores[storeOf(i)].member : it[by[k]]);
        row = groups[key];
        if (!row) {
          row = groups[key] = blank();
          by.forEach(function (dim) {
            if (dim === 'day') row.day = facts.d[i];
            else if (dim === 'bu') row.bu = BUS[facts.bu[i]];
            else if (dim === 'store') { var st = stores[storeOf(i)]; row.region = st.region; row.store = st.key; }
            else if (dim === 'member') row.member = stores[storeOf(i)].member;
            else if (dim === 'item') { row.item = it.upc; row.label = it.upc + ' – ' + it.desc; }
            else row[dim] = it[dim];
          });
        }
        row.n += facts.cnt[i]; row.retail += facts.retail[i]; row.cost += facts.cost[i];
        if (q.units) row.units = (row.units || 0) + Math.max(1, Math.round(facts.retail[i] / it.price)); 
      }
      return Object.keys(groups).map(function (k) { return groups[k]; });
    }

    function init() {
      if (!facts) { build(); buildStores(); }
      return Promise.resolve({ asOf: asOf, start: start, bus: BUS.slice().sort(),
        posClasses: CATS.map(function (c) { return c[0]; }).sort(),
        posSubclasses: items.map(function (it) { return it.sub; }).filter(function (s, i, a) { return a.indexOf(s) === i; }).sort(),
        members: MEMBERS.slice().sort() });
    }
    function hierarchy() {
      var out = [];
      items.forEach(function (it, k) {
        BUS.forEach(function (bu, b) {
          if ((k + b) % 3 !== 0) out.push({ bu: bu, cls: it.cat, sub: it.sub }); 
        });
      });
      return Promise.resolve(out);
    }
    return { init: init, query: query, hierarchy: hierarchy };
  })();

  function currentRange() {
    var asOf = meta.asOf, from, to;
    if (state.tf === 'week') {
      to = asOf - ((weekday(asOf) - (WEEK_START + 6) % 7 + 7) % 7);
      from = to - 6;
    } else if (state.tf === 'ytd') {
      from = dayOf(dateOf(asOf).getUTCFullYear(), 0, 1); to = asOf;
    } else if (state.tf === 'custom' && state.customFrom != null && state.customTo != null) {
      from = Math.min(state.customFrom, state.customTo); to = Math.max(state.customFrom, state.customTo);
    } else {
      from = asOf - 89; to = asOf;
    }
    return { from: from, to: to, lyFrom: lyDay(from), lyTo: lyDay(to), days: to - from + 1 };
  }

  var QUERY_COUNTS = { perf: 8, pulse: 3, boards: 6 };
  var ALL_PARTS = { perf: true, pulse: true, boards: true };

  function fetchView(on, parts) {
    parts = parts || ALL_PARTS;
    var r = currentRange();
    var shared = function (extra) {
      var f = { member: state.member, bu: state.bu, posClass: state.posClass, posSubclass: state.posSubclass, focus: state.focus };
      for (var k in extra) f[k] = extra[k];
      return f;
    };
    var q = function (by, from, to, f, lean, units) {
      return provider.query({ by: by, from: from, to: to, filters: f, lean: lean, units: units }).then(function (rows) {
        on.queryDone();
        return rows;
      });
    };
    var jobs = [];
    var yearStart = dayOf(dateOf(meta.asOf).getUTCFullYear(), 0, 1);
    var ninetyStart = meta.asOf - 89;
    var dailyFrom = Math.min(r.from, ninetyStart, yearStart);
    var dailyTo = Math.max(r.to, meta.asOf);
    if (parts.perf) {
      var pf = shared({});
      var weekTo = meta.asOf - ((weekday(meta.asOf) - (WEEK_START + 6) % 7 + 7) % 7);
      var dailyLyFrom = Math.min(r.lyFrom, shiftYear(ninetyStart, -1), shiftYear(yearStart, -1), weekTo - 6 - WEEK_LY_DAYS);
      var dailyLyTo = Math.max(r.lyTo, shiftYear(meta.asOf, -1), weekTo - WEEK_LY_DAYS);
      var performanceData = Promise.all([
        q(['day'], dailyFrom, dailyTo, pf),
        q(['day'], dailyLyFrom, dailyLyTo, pf),
        q(['bu'], r.from, r.to, pf),
        q(['bu'], r.lyFrom, r.lyTo, pf)
      ]).then(function (res) {
        on.perf({ daily: res[0], dailyLy: res[1], businessUnits: joinTyLy(res[2], res[3], 'bu') });
      });
      jobs.push(performanceData.then(function () { return Promise.all([
        Promise.all([q(['bu', 'program'], r.from, r.to, pf), q(['bu', 'program'], r.lyFrom, r.lyTo, pf)])
          .catch(function (err) { console.warn('[Category Review] Program chart off:', err); return null; }),
        Promise.all([q(['bu', 'partnerco', 'upc'], r.from, r.to, pf, true), q(['bu', 'partnerco', 'upc'], r.lyFrom, r.lyTo, pf, true)])
          .catch(function (err) { console.warn('[Category Review] PartnerCo chart off:', err); return null; })
      ]); }).then(function (res) {
        on.perf({
          programsByBu: res[0] ? programsByBu(res[0][0], res[0][1]) : null,
          partnerco: res[1] ? shapeFlag(res[1][0], res[1][1], 'partnerco') : null,
          programsLoading: false
        });
      }));
      jobs.push(performanceData);
    }
    if (parts.pulse) {
      var sf = shared({});
      var pulseCore = Promise.all([
        q(['day'], dailyFrom, dailyTo, sf),
        q(['store'], r.from, r.to, sf)
      ]).then(function (res) {
        on.pulse({ pulseDaily: res[0], regions: shapeRegions(res[1]) });
      });
      jobs.push(pulseCore);
      jobs.push(Promise.all([pulseCore, q(['day'], r.from, r.to, sf, false, true)
        .catch(function (err) {
          console.warn('[Category Review] Avg Retail / Avg Cost off: units column "' + FIELDS.units + '" could not be read.', err);
          if (provider === domoProvider) domoProvider.logColumns(); 
          return null;
        })
      ]).then(function (res) { on.pulseUnits(res[1]); }));
    }
    if (parts.boards) {
      ['supplier', 'brand', 'item'].forEach(function (dim) {
        var bf = shared({ focus: state.focus && state.focus.dim !== dim ? state.focus : null });
        jobs.push(Promise.all([
          q([dim], r.from, r.to, bf),
          q([dim], r.lyFrom, r.lyTo, bf)
        ]).then(function (res) { on.board(dim, joinTyLy(res[0], res[1], dim)); }));
      });
    }
    return Promise.all(jobs);
  }
  function loadProgramPartnerCo(bu, v) {
    var byBu = v.programPartnerCoByBu || (v.programPartnerCoByBu = {});
    if (byBu[bu] || v.programPartnerCoErrors && v.programPartnerCoErrors[bu]) return;
    var pending = v.programPartnerCoPending || (v.programPartnerCoPending = {});
    if (pending[bu]) return;
    var r = v.range || currentRange();
    var filters = { member: state.member, bu: [bu], posClass: state.posClass, posSubclass: state.posSubclass, focus: state.focus };
    pending[bu] = Promise.all([
      provider.query({ by: ['program', 'partnerco', 'upc'], from: r.from, to: r.to, filters: filters, lean: true }),
      provider.query({ by: ['program', 'partnerco', 'upc'], from: r.lyFrom, to: r.lyTo, filters: filters, lean: true })
    ]).then(function (res) {
      if (view !== v || drillBu !== bu) return;
      byBu[bu] = shapeProgramFlags(res[0], res[1]);
      delete pending[bu];
      renderMovers(v);
    }).catch(function (err) {
      console.warn('[Category Review] Program PartnerCo item counts unavailable:', err);
      delete pending[bu];
      var errors = v.programPartnerCoErrors || (v.programPartnerCoErrors = {});
      errors[bu] = true;
      if (view === v && drillBu === bu) renderMovers(v);
    });
  }
  function shapeFlag(ty, ly, flag) {
    var out = { total: {}, byBu: {} }, sets = { total: {}, byBu: {} };
    var addTo = function (rows, which) {
      rows.forEach(function (x) {
        [['total', out.total, sets.total], ['bu', out.byBu[x.bu] = out.byBu[x.bu] || {}, sets.byBu[x.bu] = sets.byBu[x.bu] || {}]]
          .forEach(function (b) {
            var c = b[1][x[flag]] || (b[1][x[flag]] = { ty: 0, ly: 0, tyItems: 0, lyItems: 0 });
            c[which] += x.retail;
            var s = b[2][x[flag] + which] || (b[2][x[flag] + which] = {});
            if (x.upc && !s[x.upc]) { s[x.upc] = 1; c[which + 'Items'] += 1; }
          });
      });
    };
    addTo(ty, 'ty'); addTo(ly, 'ly');
    return out;
  }
  function shapeProgramFlags(ty, ly) {
    var byProgram = {}, seen = {};
    function add(rows, which) {
      rows.forEach(function (x) {
        if (!x.upc) return;
        var program = byProgram[x.program] || (byProgram[x.program] = {});
        var count = program[x.partnerco] || (program[x.partnerco] = { tyItems: 0, lyItems: 0 });
        var key = which + '\u0000' + x.program + '\u0000' + x.partnerco + '\u0000' + x.upc;
        if (!seen[key]) {
          seen[key] = true;
          count[which + 'Items'] += 1;
        }
      });
    }
    add(ty, 'ty'); add(ly, 'ly');
    return byProgram;
  }
  function programsByBu(ty, ly) {
    var split = function (rows) {
      var m = {};
      rows.forEach(function (x) { (m[x.bu] = m[x.bu] || []).push(x); });
      return m;
    };
    var t = split(ty), l = split(ly), out = {};
    Object.keys(t).concat(Object.keys(l)).forEach(function (bu) {
      if (!out[bu]) out[bu] = joinTyLy(t[bu] || [], l[bu] || [], 'program');
    });
    return out;
  }
  function joinTyLy(ty, ly, dim) {
    var map = {};
    function row(src) {
      var k = src[dim];
      return map[k] || (map[k] = { key: k, label: src.label || k, ty: blank(), ly: blank() });
    }
    ty.forEach(function (x) { add(row(x).ty, x); });
    ly.forEach(function (x) { add(row(x).ly, x); });
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  function shapeMemberRetail(rows) {
    var members = {};
    rows.forEach(function (row) {
      var name = row.member || 'Unknown member';
      var member = members[name] || (members[name] = { member: name, retail: 0, byPartnerCo: { 'PartnerCo': 0, 'Non-PartnerCo': 0 } });
      var group = row.partnerco === 'PartnerCo' ? 'PartnerCo' : 'Non-PartnerCo';
      member.byPartnerCo[group] += row.retail;
      member.retail += row.retail;
    });
    return Object.keys(members).map(function (name) { return members[name]; });
  }


  function shapeRegions(rows) {
    var byRegion = {}, totalRetail = 0, totalStores = 0, totalTx = 0;
    var storeTotals = {};
    rows.forEach(function (x) {
      var k = x.region + '\u0000' + x.store;
      if (!storeTotals[k]) storeTotals[k] = { region: x.region, store: x.store, retail: 0, n: 0 };
      storeTotals[k].retail += x.retail; storeTotals[k].n += x.n;
    });
    Object.keys(storeTotals).forEach(function (k) {
      var s = storeTotals[k];
      var g = byRegion[s.region] || (byRegion[s.region] = { region: s.region, stores: 0, retail: 0, transactions: 0, all: [] });
      g.stores += 1; g.retail += s.retail; g.transactions += s.n;
      g.all.push(s);
      totalRetail += s.retail; totalStores += 1; totalTx += s.n;
    });
    var list = Object.keys(byRegion).map(function (k) {
      var g = byRegion[k];
      g.retailPerStore = g.stores ? g.retail / g.stores : 0;
      g.txPerStore = g.stores ? g.transactions / g.stores : 0;
      g.topStores = g.all.sort(function (a, b) { return b.retail - a.retail; }).slice(0, 5);
      delete g.all;
      return g;
    });
    return {
      list: list,
      companyPerStore: totalStores ? totalRetail / totalStores : 0,
      companyTxPerStore: totalStores ? totalTx / totalStores : 0,
      totalStores: totalStores, totalRetail: totalRetail, totalTx: totalTx
    };
  }
  var NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(parent, x, y, str, cls, anchor) {
    var t = svgEl('text', { x: x, y: y, class: cls || '', 'text-anchor': anchor || 'start' }, parent);
    t.textContent = str;
    return t;
  }
  function niceMax(v) {
    if (v <= 0) return 1;
    var p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  }
  function linePath(pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(''); }
  var tip = $('#tip');
  function showTip(html, evt) {
    tip.innerHTML = html;
    tip.hidden = false;
    var r = tip.getBoundingClientRect();
    var x = evt.clientX + 14, y = evt.clientY + 14;
    if (x + r.width > window.innerWidth - 8) x = evt.clientX - r.width - 14;
    if (y + r.height > window.innerHeight - 8) y = evt.clientY - r.height - 14;
    tip.style.left = Math.max(8, x) + 'px';
    tip.style.top = Math.max(8, y) + 'px';
  }
  function hideTip() { tip.hidden = true; }
  function tipCard(o) {
    var chip = o.change && o.change.text ? '<span class="tip__chg ' + (o.change.dir || 'flat') + '">' +
      (o.change.dir === 'up' ? '▲ ' : o.change.dir === 'down' ? '▼ ' : '') + esc(o.change.text) + '</span>' : '';
    var table = '';
    if (o.rows && o.rows.length) {
      var headers = o.headers || [];
      var cell = function (c) {
        if (c == null || c === '') return '<td></td>';
        if (typeof c === 'object') return '<td class="' + (c.dir || '') + '">' + esc(c.text) + '</td>';
        return '<td>' + esc(c) + '</td>';
      };
      var width = Math.max.apply(null, o.rows.map(function (r) { return r.length - 1; }));
      table = '<table>' + (headers.length ? '<thead><tr><th></th>' + headers.map(function (h) {
        return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead>' : '') + '<tbody>' +
        o.rows.map(function (r) {
          var cells = [];
          for (var i = 1; i <= width; i++) cells.push(cell(r[i]));
          return '<tr><th scope="row">' + esc(r[0]) + '</th>' + cells.join('') + '</tr>';
        }).join('') + '</tbody></table>';
    }
    return (o.title ? '<b>' + esc(o.title) + '</b>' : '') +
      (o.sub ? '<span class="tip__sub">' + esc(o.sub) + '</span>' : '') +
      (o.value != null ? '<div class="tip__hero"><span class="tip__value">' + esc(o.value) + '</span>' + chip + '</div>' : '') +
      (o.insight ? '<p class="tip__insight">' + o.insight + '</p>' : '') +
      table +
      (o.action ? '<p class="tip__action">' + esc(o.action) + ' ›</p>' : '');
  }
  function moneyChip(delta, g) {
    return { text: signedMoneyExact(delta) + (isFinite(g) ? ' (' + signedPct(g) + ')' : ' (new)'),
      dir: Math.abs(delta) < 0.005 ? '' : delta > 0 ? 'up' : 'down' };
  }
  function ordinal(n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  function changeCell(text, value) {
    return { text: text, dir: !isFinite(value) || Math.abs(value) < 1e-9 ? '' : value > 0 ? 'up' : 'down' };
  }
  function pctChange(g) { return changeCell(isFinite(g) ? signedPct(g) : '–', g); }
  function ptsChange(a, b) {
    var d = a - b;
    return changeCell(isFinite(d) ? (d >= 0 ? '+' : '') + (d * 100).toFixed(2) + ' pts' : '–', d);
  }
  function span(a, b) {
    var sameYear = dateOf(a).getUTCFullYear() === dateOf(b).getUTCFullYear();
    return a === b ? fmtDay(a, true) : fmtDay(a, !sameYear) + ' – ' + fmtDay(b, true);
  }

  function truncate(s, n) { return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  function buText(list) {
    if (!list.length) return 'All business units';
    if (list.length === 1) return list[0];
    return list.length + ' business units';
  }
  function memberLabel(n) { return window.POSMemberNames ? POSMemberNames.short(n) : n; }
  function scopeText() {
    var parts = [buText(state.bu)];
    if (state.member.length) parts.unshift(state.member.length === 1 ? 'Member: ' + memberLabel(state.member[0]) : state.member.length + ' members');
    if (state.posClass.length) parts.push(state.posClass.length === 1 ? 'POS Class: ' + state.posClass[0] : state.posClass.length + ' POS classes');
    if (state.posSubclass.length) parts.push(state.posSubclass.length === 1 ? 'POS Subclass: ' + state.posSubclass[0] : state.posSubclass.length + ' POS subclasses');
    if (state.focus) parts.push(DIM_LABELS[state.focus.dim] + ': ' + state.focus.label);
    return parts.join(' · ');
  }

  function renderPulseNote() {
    $('#pulseNote').textContent = scopeText() +
      ' · how sales moved day to day and where they came from · ' +
      (state.dailyLy ? 'last year shown on Daily POS Sales' : 'no last-year comparison');
  }

  function renderShared() {
    var r = currentRange();
    $('#scopeNote').textContent = scopeText() + ' · TY vs same days LY';
    renderPulseNote();

    ddTime.setValue(state.tf === 'custom' ? fmtDay(r.from) + ' – ' + fmtDay(r.to, true) : TF_LABELS[state.tf]);
    ddMember.sync();
    ddBu.sync();
    ddPos.sync();
    ddSub.sync();

    var clear = $('#clearFocus');
    clear.hidden = !state.focus;
    if (state.focus) clear.textContent = DIM_LABELS[state.focus.dim] + ': ' + truncate(state.focus.label, 28) + ' ✕';
  }

  var openDropdown = null;
  function makeDropdown(root, label, panelHtml) {
    root.className = 'dd';
    root.innerHTML =
      '<button type="button" class="dd__trigger" aria-haspopup="dialog" aria-expanded="false">' +
        '<span class="dd__label">' + label + '</span><span class="dd__value"></span>' +
        '<span class="dd__caret" aria-hidden="true">▾</span></button>' +
      '<div class="dd__panel" role="dialog" aria-label="' + label + ' filter" hidden>' + panelHtml + '</div>';
    var trigger = root.querySelector('.dd__trigger'), panel = root.querySelector('.dd__panel');
    var api = {
      root: root, panel: panel, onOpen: null,
      open: function () {
        if (openDropdown && openDropdown !== api) openDropdown.close();
        if (api.onOpen) api.onOpen();
        panel.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
        openDropdown = api;
      },
      close: function () {
        panel.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
        if (openDropdown === api) openDropdown = null;
      },
      setValue: function (t) { root.querySelector('.dd__value').textContent = t; root.title = label + ': ' + t; }
    };
    trigger.addEventListener('click', function () { if (panel.hidden) api.open(); else api.close(); });
    return api;
  }
  document.addEventListener('mousedown', function (e) {
    if (openDropdown && !openDropdown.root.contains(e.target)) openDropdown.close();
  });

  var TF_LABELS = { week: 'Last Week', '90d': 'Last 90 Days', ytd: 'YTD', custom: 'Custom Range' };
  var ddTime = makeDropdown($('#ddTime'), 'Time Frame',
    '<div class="dd__options" role="radiogroup" aria-label="Time frame">' +
      Object.keys(TF_LABELS).map(function (k) {
        return '<label class="dd__opt"><input type="radio" name="tf" value="' + k + '" /><span>' + TF_LABELS[k] +
          '</span><small data-range="' + k + '"></small></label>';
      }).join('') +
    '</div>' +
    '<div class="dd__dates" data-dates hidden>' +
      '<label>From<input type="date" id="fromDate" /></label>' +
      '<label>To<input type="date" id="toDate" /></label>' +
      '<p class="dd__error" data-error hidden>Pick both dates.</p>' +
    '</div>' +
    '<div class="dd__foot">' +
      '<button type="button" class="dd__btn" data-act="clear">Clear</button>' +
      '<button type="button" class="dd__btn dd__btn--primary" data-act="apply">Apply</button>' +
    '</div>');

  (function () {
    var p = ddTime.panel, pending = null;
    var radios = p.querySelectorAll('input[name="tf"]'), dates = p.querySelector('[data-dates]');
    var from = p.querySelector('#fromDate'), to = p.querySelector('#toDate'), err = p.querySelector('[data-error]');
    function rangeFor(tf) {
      var saved = state.tf; state.tf = tf;
      var r = currentRange(); state.tf = saved;
      return r;
    }
    function paint() {
      radios.forEach(function (r) { r.checked = r.value === pending.tf; });
      dates.hidden = pending.tf !== 'custom';
      from.min = to.min = isoDay(meta.start); from.max = to.max = isoDay(meta.asOf);
      from.value = pending.from != null ? isoDay(pending.from) : '';
      to.value = pending.to != null ? isoDay(pending.to) : '';
      err.hidden = true;
      ['week', '90d', 'ytd'].forEach(function (k) {
        var r = rangeFor(k);
        p.querySelector('[data-range="' + k + '"]').textContent = fmtDay(r.from) + ' – ' + fmtDay(r.to);
      });
    }
    ddTime.onOpen = function () {
      pending = { tf: state.tf, from: state.customFrom, to: state.customTo };
      paint();
    };
    radios.forEach(function (r) {
      r.addEventListener('change', function () {
        pending.tf = r.value;
        if (r.value === 'custom' && pending.from == null) { pending.to = meta.asOf; pending.from = meta.asOf - 29; }
        paint();
      });
    });
    from.addEventListener('change', function () { pending.from = parseDay(from.value); });
    to.addEventListener('change', function () { pending.to = parseDay(to.value); });
    p.querySelector('[data-act="clear"]').addEventListener('click', function () {
      pending = { tf: DEFAULT_TF, from: null, to: null };
      paint();
    });
    p.querySelector('[data-act="apply"]').addEventListener('click', function () {
      if (pending.tf === 'custom') {
        if (pending.from == null || pending.to == null) { err.hidden = false; return; }
        var clamp = function (d) { return Math.max(meta.start, Math.min(meta.asOf, d)); };
        pending.from = clamp(pending.from); pending.to = clamp(pending.to);
      }
      ddTime.close();
      setShared({ tf: pending.tf, customFrom: pending.from, customTo: pending.to });
    });
  })();

  function makeMultiFilter(cfg) {
    var dd = makeDropdown(cfg.el, cfg.label,
      '<div class="dd__prefix">' +
        '<label for="' + cfg.idBase + 'Prefix">Select all that begin with</label>' +
        '<div class="dd__prefix-row">' +
          '<input type="text" id="' + cfg.idBase + 'Prefix" placeholder="e.g. ' + esc(cfg.example) + '" autocomplete="off" />' +
          '<button type="button" class="dd__btn" data-act="prefix">Select</button>' +
        '</div>' +
        '<p class="dd__hint" data-hint></p>' +
      '</div>' +
      '<div class="dd__bulk">' +
        '<button type="button" class="dd__link" data-act="all">Select all</button>' +
        '<button type="button" class="dd__link" data-act="none">Clear all</button>' +
        '<span class="dd__count" data-count></span>' +
      '</div>' +
      '<ul class="dd__list" data-list aria-label="' + esc(cfg.noun) + '"></ul>' +
      '<div class="dd__foot">' +
        '<span class="dd__note">None selected = all ' + esc(cfg.noun) + '</span>' +
        '<button type="button" class="dd__btn dd__btn--primary" data-act="apply">Apply</button>' +
      '</div>');

    var p = dd.panel, pending = [];
    var list = p.querySelector('[data-list]'), prefix = p.querySelector('#' + cfg.idBase + 'Prefix');
    var hint = p.querySelector('[data-hint]'), countEl = p.querySelector('[data-count]');
    var all = cfg.options || function () { return meta[cfg.metaKey] || []; };
    var show = cfg.show || function (v) { return v; }; 
    function matches() {
      var q = prefix.value.trim().toLowerCase();
      return q ? all().filter(function (b) { return b.toLowerCase().indexOf(q) === 0 || String(show(b)).toLowerCase().indexOf(q) === 0; }) : all();
    }
    function paint() {
      if (cfg.missingKey && meta[cfg.missingKey]) {
        list.innerHTML = '<li class="dd__empty">Column “' + esc(cfg.field) + '” was not found in the data, so this filter is off. ' +
          'Set the right column name at the top of app.js (the console lists the real ones).</li>';
        hint.textContent = ''; countEl.textContent = '';
        return;
      }
      var q = prefix.value.trim(), shown = matches();
      list.innerHTML = shown.map(function (b) {
        return '<li><label class="dd__opt"><input type="checkbox" value="' + esc(b) + '"' +
          (pending.indexOf(b) >= 0 ? ' checked' : '') + ' /><span>' + esc(show(b)) + '</span></label></li>';
      }).join('') || '<li class="dd__empty">' + (q ? 'Nothing begins with “' + esc(q) + '”.' : 'No values found.') + '</li>';
      hint.textContent = q ? shown.length + ' of ' + all().length + ' begin with “' + q + '”' : '';
      countEl.textContent = pending.length ? pending.length + ' of ' + all().length + ' selected' : 'All (none selected)';
    }
    dd.onOpen = function () {
      pending = state[cfg.stateKey].slice();
      prefix.value = '';
      paint();
    };
    list.addEventListener('change', function (e) {
      var v = e.target.value;
      if (e.target.checked) { if (pending.indexOf(v) < 0) pending.push(v); }
      else pending = pending.filter(function (x) { return x !== v; });
      paint();
    });
    prefix.addEventListener('input', paint);
    function selectMatching() {
      if (!prefix.value.trim()) return;
      matches().forEach(function (b) { if (pending.indexOf(b) < 0) pending.push(b); });
      paint();
    }
    prefix.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); selectMatching(); } });
    p.querySelector('[data-act="prefix"]').addEventListener('click', selectMatching);
    p.querySelector('[data-act="all"]').addEventListener('click', function () { pending = all().slice(); paint(); });
    p.querySelector('[data-act="none"]').addEventListener('click', function () { pending = []; paint(); });
    p.querySelector('[data-act="apply"]').addEventListener('click', function () {
      var next = pending.length === all().length ? [] : all().filter(function (b) { return pending.indexOf(b) >= 0; });
      dd.close();
      if (cfg.onApply) { cfg.onApply(next); return; }
      var patch = {}; patch[cfg.stateKey] = next;
      setShared(patch);
    });
    dd.sync = function () {
      if (cfg.missingKey && meta[cfg.missingKey]) { dd.setValue('Unavailable'); return; }
      var sel = state[cfg.stateKey];
      dd.setValue(sel.length ? (sel.length === 1 ? show(sel[0]) : sel.length + ' selected') : 'All');
    };
    return dd;
  }

  var combos = null;
  function scopedValues(field, metaKey) {
    var full = meta[metaKey] || [];
    if (!combos) return full;
    var seen = {};
    combos.forEach(function (c) {
      if (state.bu.length && state.bu.indexOf(c.bu) < 0) return;
      if (field === 'sub' && state.posClass.length && state.posClass.indexOf(c.cls) < 0) return;
      if (c[field] != null) seen[c[field]] = true;
    });
    return full.filter(function (v) { return seen[v]; });
  }
  var posClassOptions = function () { return scopedValues('cls', 'posClasses'); };
  var posSubclassOptions = function () { return scopedValues('sub', 'posSubclasses'); };
  function pruneScoped() {
    if (!combos) return;
    var keep = function (sel, opts) { return sel.filter(function (v) { return opts.indexOf(v) >= 0; }); };
    state.posClass = keep(state.posClass, posClassOptions());
    state.posSubclass = keep(state.posSubclass, posSubclassOptions());
  }
  var combosRequested = false, firstLoadDone = false;
  function loadCombos() {
    if (combosRequested || !firstLoadDone || meta.listsPending || !provider.hierarchy) return;
    combosRequested = true;
    provider.hierarchy(!meta.posClassMissing, !meta.posSubclassMissing).then(function (rows) {
      combos = rows;
      var before = state.posClass.join('|') + '#' + state.posSubclass.join('|');
      pruneScoped();
      if (state.posClass.join('|') + '#' + state.posSubclass.join('|') !== before) refresh();
    }).catch(function (err) {
      console.warn('[Category Review] Could not load business unit / POS class combinations; POS filters show every value.', err);
    });
  }

  var ddMember = makeMultiFilter({ el: $('#ddMember'), label: 'Member Name', idBase: 'member', noun: 'members',
    example: 'Heartland', stateKey: 'member', metaKey: 'members', missingKey: 'memberMissing', field: FIELDS.member, show: memberLabel });
  var ddBu = makeMultiFilter({ el: $('#ddBu'), label: 'Business Unit', idBase: 'bu', noun: 'business units',
    example: 'Retail', stateKey: 'bu', metaKey: 'bus' });
  var ddPos = makeMultiFilter({ el: $('#ddPos'), label: 'POS Class', idBase: 'pos', noun: 'POS classes',
    example: 'Hardware', stateKey: 'posClass', metaKey: 'posClasses', missingKey: 'posClassMissing', field: FIELDS.posClass,
    options: posClassOptions });
  var ddSub = makeMultiFilter({ el: $('#ddSub'), label: 'POS Subclass', idBase: 'sub', noun: 'POS subclasses',
    example: 'Fencing', stateKey: 'posSubclass', metaKey: 'posSubclasses', missingKey: 'posSubclassMissing', field: FIELDS.posSubclass,
    options: posSubclassOptions });

  function deltaPill(g, isPts) {
    if (!isFinite(g)) return '<span class="delta up">new</span>';
    var cls = Math.abs(g) < 0.0005 ? 'flat' : g > 0 ? 'up' : 'down';
    var arrow = cls === 'up' ? '▲' : cls === 'down' ? '▼' : '■';
    var label = isPts ? (g >= 0 ? '+' : '') + (g * 100).toFixed(1) + ' pts' : signedPct(g);
    return '<span class="delta ' + cls + '"><span aria-hidden="true">' + arrow + '</span>' + label + '</span>';
  }

  var CHANGE_LABEL_MAX_DAYS = 31;
  var DAILY_MEASURES = {
    retail: { of: function (t) { return t.retail; }, fmt: money, exact: moneyExact,
      note: 'Retail dollars sold each day', sub: 'POS retail $ sold this day', noun: 'POS retail sales' },
    tx: { of: function (t) { return t.n; }, fmt: count, exact: function (val) { return wholeNum(val); },
      note: 'Transactions each day', sub: 'POS transactions this day', noun: 'POS transactions' },
    cost: { of: function (t) { return t.cost; }, fmt: money, exact: moneyExact,
      note: 'Cost of goods sold (COGS $) each day', sub: 'POS COGS $ this day', noun: 'POS cost of goods sold' },
    margin: { of: margin, fmt: money, exact: moneyExact,
      note: 'Margin dollars (retail $ − COGS $) each day', sub: 'POS margin $ this day', noun: 'POS margin' },
    units: { of: function (t) { return t.units || 0; }, fmt: count, exact: function (val) { return wholeNum(val); }, needsUnits: true,
      note: 'Units sold each day', sub: 'POS units sold this day', noun: 'POS units sold' },
    avgRetail: { of: function (t) { return t.units ? t.retail / t.units : 0; }, fmt: moneyCents, exact: moneyExact, needsUnits: true,
      note: 'Average retail $ per unit sold each day', sub: 'Avg retail $ per unit this day', noun: 'POS units sold',
      calc: { name: 'Avg Retail', num: FIELDS.retail } },
    avgCost: { of: function (t) { return t.units ? t.cost / t.units : 0; }, fmt: moneyCents, exact: moneyExact, needsUnits: true,
      note: 'Average cost $ per unit sold each day', sub: 'Avg cost $ per unit this day', noun: 'POS units sold',
      calc: { name: 'Avg Cost', num: FIELDS.cost } }
  };
  function moneyCents(v) { return (v < 0 ? '-' : '') + '$' + Math.abs(v).toFixed(2); }
  function measureCalcTip(b, e) {
    var c = (DAILY_MEASURES[b.dataset.measure] || {}).calc;
    if (!c) return;
    if (!e || e.clientX == null) { var r = b.getBoundingClientRect(); e = { clientX: r.left, clientY: r.bottom }; }
    showTip(tipCard({
      title: c.name + ' formula',
      sub: 'Calculated for each day',
      insight: esc(c.name + ' = ' + c.num + ' ÷ ' + FIELDS.units),
      rows: [['Numerator', 'Sum of ' + c.num], ['Denominator', 'Sum of ' + FIELDS.units + ' (units sold that day)']]
    }), e);
  }

  function loadDailyLy(v) {
    if (v.pulseLy !== undefined) return;
    v.pulseLy = 'loading';
    var token = v.pulseLyToken = (v.pulseLyToken || 0) + 1;
    var r = v.range, filters = { member: state.member, bu: state.bu, posClass: state.posClass,
      posSubclass: state.posSubclass, focus: state.focus };
    Promise.all([
      provider.query({ by: ['day'], from: r.lyFrom, to: r.lyTo, filters: filters }),
      provider.query({ by: ['day'], from: r.lyFrom, to: r.lyTo, filters: filters, units: true })
        .catch(function (err) { console.warn('[Category Review] Last-year units unavailable:', err); return null; })
    ]).then(function (res) {
      if (view !== v || v.pulseLyToken !== token) return;
      v.pulseLy = { daily: res[0], units: res[1] };
      renderDaily(v);
    }).catch(function (err) {
      if (view !== v || v.pulseLyToken !== token) return;
      console.error('[Category Review] Last-year daily query failed:', err);
      v.pulseLy = null;
      renderDaily(v);
    });
  }

  function renderDaily(v) {
    var box = $('#daily');
    if (!box || !v.pulseDaily) return; 
    box.innerHTML = '';
    var ms = DAILY_MEASURES[state.dailyMeasure] || DAILY_MEASURES.retail;
    var signedFmt = function (val) { return (val >= 0 ? '+' : '-') + ms.fmt(Math.abs(val)); };
    var signedExact = function (val) { return (val >= 0 ? '+' : '-') + ms.exact(Math.abs(val)); };
    var rg = v.range, byDay = {}, days = [];
    var monthKey = function (day) { var d = dateOf(day); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
    var multiMonth = monthKey(rg.from) !== monthKey(rg.to);
    var monthly = multiMonth && state.dailyGrain === 'month';
    $('#dailyGrainWrap').hidden = !multiMonth;
    var unit = monthly ? 'month' : 'day';
    $('#ddKeyTotal').textContent = monthly ? 'Monthly total' : 'Daily total';
    $('#ddKeyUp').textContent = 'Up from previous ' + unit;
    $('#ddKeyDown').textContent = 'Down from previous ' + unit;
    v.pulseDaily.forEach(function (x) { add(byDay[x.day] = byDay[x.day] || blank(), x); });
    (v.pulseUnits || []).forEach(function (x) {
      var t = byDay[x.day] = byDay[x.day] || blank();
      t.units = (t.units || 0) + x.units;
    });
    document.querySelectorAll('#dailyMeasure button').forEach(function (b) {
      var off = (DAILY_MEASURES[b.dataset.measure] || {}).needsUnits && v.pulseUnits === null;
      b.setAttribute('aria-disabled', String(!!off));
    });
    if (ms.needsUnits && !v.pulseUnits) {
      $('#dailyNote').textContent = '';
      box.innerHTML = v.pulseUnits === undefined
        ? '<p class="member-loading" role="status">Loading units sold…</p>'
        : '<p class="empty">Units sold are not available (column "' + esc(FIELDS.units) + '" could not be read), so this average cannot be shown.</p>';
      return;
    }
    var lyByDay = null, lyStatus = '';
    if (state.dailyLy) {
      if (v.pulseLy === undefined) loadDailyLy(v);
      var ly = v.pulseLy;
      if (ly === 'loading') lyStatus = 'loading last year…';
      else if (!ly) lyStatus = 'last year could not be loaded';
      else if (ms.needsUnits && !ly.units) lyStatus = 'last year units are not available';
      else {
        lyByDay = {};
        ly.daily.forEach(function (x) { add(lyByDay[tyDay(x.day)] = lyByDay[tyDay(x.day)] || blank(), x); });
        (ly.units || []).forEach(function (x) {
          var t = lyByDay[tyDay(x.day)] = lyByDay[tyDay(x.day)] || blank();
          t.units = (t.units || 0) + x.units;
        });
      }
    }
    var showLy = !!lyByDay;
    $('#ddKeyLy').hidden = !showLy;
    var buckets = [], cur = null;
    for (var day = rg.from; day <= rg.to; day++) {
      var key = monthly ? monthKey(day) : day;
      if (!cur || cur.key !== key) buckets.push(cur = { key: key, day: day, end: day, t: blank(), ly: blank() });
      cur.end = day;
      if (byDay[day]) { add(cur.t, byDay[day]); cur.t.units = (cur.t.units || 0) + (byDay[day].units || 0); }
      if (showLy && lyByDay[day]) { add(cur.ly, lyByDay[day]); cur.ly.units = (cur.ly.units || 0) + (lyByDay[day].units || 0); }
    }
    buckets.forEach(function (b) { days.push({ day: b.day, end: b.end, retail: ms.of(b.t), ly: showLy ? ms.of(b.ly) : null }); });
    var monthName = function (d) { var dt = dateOf(d.day); return MONTHS[dt.getUTCMonth()] + ' ' + dt.getUTCFullYear(); };
    var axisLabel = function (d) { return monthly ? monthName(d) : fmtDay(d.day); };
    days.forEach(function (d, i) { d.change = i ? d.retail - days[i - 1].retail : null; });
    var avgDay = days.reduce(function (s, d) { return s + d.retail; }, 0) / (days.length || 1), rankOfDay = {};
    days.map(function (d, i) { return i; }).sort(function (a, b) { return days[b].retail - days[a].retail; })
      .forEach(function (idx, r) { rankOfDay[idx] = r + 1; });
    if (!days.some(function (d) { return d.retail; })) {
      $('#dailyNote').textContent = '';
      box.innerHTML = '<p class="empty">No ' + esc(ms.noun) + ' for these filters in this time frame.</p>';
      return;
    }
    $('#dailyNote').innerHTML = esc(monthly ? ms.note.replace('each day', 'each month') : ms.note) +
      ' · <b>' + esc(TF_LABELS[state.tf]) + '</b> (' + esc(span(rg.from, rg.to)) +
      ') · <span class="up-word">green</span> = up from the ' + unit + ' before, <span class="down-word">red</span> = down' +
      (monthly && (dateOf(rg.from).getUTCDate() !== 1 || dateOf(rg.to + 1).getUTCDate() !== 1)
        ? ' · first or last month is partial (only days in the time frame)' : '') +
      (showLy ? ' · shaded = same days last year ('+ esc(span(rg.lyFrom, rg.lyTo)) + ')'
        : lyStatus ? ' · ' + esc(lyStatus) : '');

    var mobile = isMobileView();
    var W = Math.max(box.clientWidth, 280), H = mobile ? 320 : 440;
    var M = mobile ? { t: 26, r: 14, b: 32, l: 52 } : { t: 30, r: 36, b: 36, l: 76 };
    var iw = W - M.l - M.r, ih = H - M.t - M.b, n = days.length;
    var x = function (i) { return n > 1 ? M.l + i * iw / (n - 1) : M.l + iw / 2; };
    var vals = days.map(function (d) { return d.retail; });
    if (showLy) vals = vals.concat(days.map(function (d) { return d.ly; }));
    var max = niceMax(Math.max.apply(null, vals.concat([0])) * 1.12);
    var low = Math.min.apply(null, vals.concat([0]));
    var min = low < 0 ? -niceMax(-low * 1.12) : 0;
    var y = function (val) { return M.t + ih * (1 - (val - min) / (max - min)); };
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, height: H, role: 'img',
      'aria-label': ms.note + ' with the change from the previous day' }, box);

    for (var k = 0; k <= 4; k++) {
      var yy = M.t + ih * (1 - k / 4), tick = min + (max - min) * k / 4;
      svgEl('line', { x1: M.l, x2: M.l + iw, y1: yy, y2: yy, class: 'grid-line' }, svg);
      text(svg, M.l - 8, yy + 4, ms.fmt(tick), 'tick-label', 'end');
    }
    var every = Math.max(1, Math.ceil(n / Math.max(1, iw / 64)));
    days.forEach(function (d, i) {
      if (i % every && i !== n - 1) return;
      text(svg, x(i), H - 8, axisLabel(d), 'tick-label', 'middle');
    });

    var labels = n <= CHANGE_LABEL_MAX_DAYS && (n < 2 || iw / (n - 1) >= 64);
    var hlDay = focusHighlight && focusHighlight.view === v && focusHighlight.chart === 'daily' ? focusHighlight : null;
    var hlIdx = -1;
    if (hlDay) days.forEach(function (d, i) { if (hlDay.day >= d.day && hlDay.day <= d.end) hlIdx = i; });
    if (hlIdx >= 0) {
      var bx0 = hlIdx > 0 ? x(hlIdx - 1) : x(hlIdx) - 14, bx1 = x(hlIdx) + 14;
      svgEl('rect', { x: bx0, y: M.t, width: bx1 - bx0, height: ih, rx: 8, class: 'att-band' }, svg);
      $('#dailyNote').insertAdjacentHTML('beforeend', ' <span class="att-note"><b>' + esc(hlDay.note) +
        '</b><button type="button" class="att-note__clear" data-act="clear-highlight">Clear ✕</button></span>');
    }
    if (showLy) {
      var lyPts = days.map(function (d, i) { return x(i) + ',' + y(d.ly); });
      svgEl('polygon', { class: 'dd-ly-area',
        points: [x(0) + ',' + y(0)].concat(lyPts, [x(n - 1) + ',' + y(0)]).join(' ') }, svg);
    }
    for (var i = 1; i < n; i++) {
      var up = days[i].change >= 0;
      var x1 = x(i - 1), y1 = y(days[i - 1].retail), x2 = x(i), y2 = y(days[i].retail);
      svgEl('line', { x1: x1, y1: y1, x2: x2, y2: y2, class: 'dd-seg ' + (up ? 'dd-seg--up' : 'dd-seg--down') }, svg);
      if (labels) {
        var mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        text(svg, mx, up ? my - 12 : my + 24, signedFmt(days[i].change), 'dd-change ' + (up ? 'dd-change--up' : 'dd-change--down'), 'middle');
      }
    }
    days.forEach(function (d, i) {
      svgEl('circle', { cx: x(i), cy: y(d.retail), r: n > 60 ? 3.5 : 6, class: 'dd-point' + (i === hlIdx ? ' dd-point--focus' : '') }, svg);
    });

    var cross = svgEl('line', { y1: M.t, y2: M.t + ih, class: 'cross', visibility: 'hidden' }, svg);
    var ring = svgEl('circle', { r: 9, class: 'dd-point dd-point--hover', visibility: 'hidden' }, svg);
    var hit = svgEl('rect', { x: M.l - 10, y: M.t, width: iw + 20, height: ih, fill: 'transparent' }, svg);
    var dayName = function (d) { return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][weekday(d)] + ', ' + fmtDay(d, true); };
    var pointName = function (d) {
      if (!monthly) return dayName(d.day);
      var whole = dateOf(d.day).getUTCDate() === 1 && dateOf(d.end + 1).getUTCDate() === 1;
      return monthName(d) + (whole ? '' : ' (' + span(d.day, d.end) + ')');
    };
    hit.addEventListener('mousemove', function (e) {
      if (!n) return;
      var rect = svg.getBoundingClientRect();
      var px = (e.clientX - rect.left) * (W / rect.width);
      var i = n > 1 ? Math.round((px - M.l) / (iw / (n - 1))) : 0;
      i = Math.max(0, Math.min(n - 1, i));
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
      ring.setAttribute('cx', x(i)); ring.setAttribute('cy', y(days[i].retail)); ring.setAttribute('visibility', 'visible');
      var d = days[i], prev = i ? days[i - 1] : null;
      var vsAvg = avgDay ? d.retail / avgDay - 1 : NaN, dayRank = rankOfDay[i];
      var insight = n < 2 ? '' : dayRank === 1 ? '<b>Best ' + unit + '</b> of the ' + n + ' ' + unit + 's shown'
        : dayRank === n ? '<b>Slowest ' + unit + '</b> of the ' + n + ' ' + unit + 's shown'
        : '<b>' + ordinal(dayRank) + ' best</b> of ' + n + ' ' + unit + 's';
      if (isFinite(vsAvg) && n > 1) {
        insight += ' · <span class="' + (vsAvg >= 0 ? 'up' : 'down') + '">' + signedPct(vsAvg) + '</span> vs the average ' + unit + ' (' + ms.fmt(avgDay) + ')';
      }
      var g = prev && prev.retail > 0 ? d.retail / prev.retail - 1 : NaN;
      var rows = prev ? [['vs ' + pointName(prev), ms.exact(prev.retail)]] : [['First ' + unit + ' shown', '–']];
      if (showLy) {
        var lyName = monthly ? span(lyDay(d.day), lyDay(d.end)) : dayName(lyDay(d.day));
        var lyG = d.ly > 0 ? d.retail / d.ly - 1 : NaN;
        rows.push(['Last year (' + lyName + ')', ms.exact(d.ly)]);
        rows.push(['Change vs last year', signedExact(d.retail - d.ly) + (isFinite(lyG) ? ' (' + signedPct(lyG) + ')' : '')]);
      }
      showTip(tipCard({
        title: pointName(d),
        sub: monthly ? ms.sub.replace('this day', 'this month') : ms.sub,
        value: ms.exact(d.retail),
        change: prev ? { text: signedExact(d.change) + (isFinite(g) ? ' (' + signedPct(g) + ')' : ''),
          dir: Math.abs(d.change) < 0.005 ? '' : d.change > 0 ? 'up' : 'down' } : null,
        insight: insight,
        rows: rows
      }), e);
    });
    hit.addEventListener('mouseleave', function () {
      cross.setAttribute('visibility', 'hidden');
      ring.setAttribute('visibility', 'hidden');
      hideTip();
    });
  }
  var wholeNum = function (v) { return Math.round(v).toLocaleString('en-US'); };
  var REGION_COLS = [
    { key: 'region', label: 'Region Name', text: true },
    { key: 'stores', label: 'Store Count', fmt: wholeNum },
    { key: 'retail', label: 'POS Retail $', fmt: function (v) { return moneyWhole(v); } },
    { key: 'retailPerStore', label: 'POS Retail $ Per Store', fmt: function (v) { return moneyWhole(v); } },
    { key: 'transactions', label: 'Transactions Count', fmt: wholeNum },
    { key: 'txPerStore', label: 'Transactions Per Store', fmt: wholeNum }
  ];
  var regionSort = { key: 'retailPerStore', dir: -1 };
  var regionHover = null;
  function moneyWhole(v) { return (v < 0 ? '-$' : '$') + Math.round(Math.abs(v)).toLocaleString('en-US'); }

  function rankedRegions(reg) {
    var k = regionSort.key, dir = regionSort.dir;
    return reg.list.slice().sort(function (a, b) {
      if (k === 'region') return dir * a.region.localeCompare(b.region);
      return dir * (a[k] - b[k]);
    });
  }

  function regionTip(g, rank, reg, action) {
    var idx = reg.companyPerStore ? g.retailPerStore / reg.companyPerStore - 1 : NaN;
    var ticket = g.transactions ? g.retail / g.transactions : NaN;
    var coTicket = reg.totalTx ? reg.totalRetail / reg.totalTx : NaN;
    var sortLabel = REGION_COLS.filter(function (c) { return c.key === regionSort.key; })[0].label;
    return tipCard({
      title: g.region,
      sub: 'POS retail $ per store · ' + TF_LABELS[state.tf],
      value: moneyExact(g.retailPerStore),
      change: isFinite(idx) ? { text: signedPct(idx) + ' vs company avg', dir: idx > 0.0005 ? 'up' : idx < -0.0005 ? 'down' : '' } : null,
      insight: '<b>#' + rank + ' of ' + reg.list.length + '</b> regions by ' + esc(sortLabel.toLowerCase()) +
        ' · <b>' + pct(reg.totalRetail ? g.retail / reg.totalRetail : NaN, 1) + '</b> of all POS retail $',
      headers: ['Region', 'Company'],
      rows: [
        ['POS retail $', money(g.retail), money(reg.totalRetail)],
        ['Stores', wholeNum(g.stores), wholeNum(reg.totalStores)],
        ['Transactions per store', wholeNum(g.txPerStore), wholeNum(reg.companyTxPerStore)],
        ['Avg $ per transaction', isFinite(ticket) ? moneyExact(ticket) : '–', isFinite(coTicket) ? moneyExact(coTicket) : '–']
      ],
      action: action
    });
  }

  function mix(a, b, t) {
    var pa = [1, 3, 5].map(function (i) { return parseInt(a.substr(i, 2), 16); });
    var pb = [1, 3, 5].map(function (i) { return parseInt(b.substr(i, 2), 16); });
    return '#' + pa.map(function (c, i) { return ('0' + Math.round(c + (pb[i] - c) * t).toString(16)).slice(-2); }).join('');
  }

  function renderRegions(v) {
    var reg = v.regions;
    if (!reg) return;
    var rg = v.range, ranked = rankedRegions(reg);
    var rankOf = {};
    ranked.forEach(function (g, i) { rankOf[g.region] = i + 1; });
    $('#regionNote').innerHTML = 'POS retail dollars sold · <b>' + esc(TF_LABELS[state.tf]) + '</b> (' + esc(span(rg.from, rg.to)) + ')';
    renderRegionMap(reg, rankOf);
    renderRegionTable(reg, ranked);
    renderRegionDrill(reg);
    applyFocusRegion(v);
  }

  var statesReady = new Promise(function (resolve) {
    if (window.US_STATES) { resolve(true); return; }
    var s = document.createElement('script');
    s.src = 'category-overview/assets/us-states.js'; 
    s.async = true;
    s.onload = function () { resolve(true); };
    s.onerror = function () { resolve(false); };
    document.head.appendChild(s);
  });
  function renderRegionMap(reg, rankOf) {
    var box = $('#regionMap');
    box.innerHTML = '';
    var states = window.US_STATES || [];
    if (!states.length) {
      statesReady.then(function (ok) {
        if (ok && window.US_STATES && view && view.regions === reg) renderRegionMap(reg, rankOf);
        else if (!ok) box.innerHTML = '<p class="empty">Map outlines did not load (category-overview/assets/us-states.js).</p>';
      });
      box.innerHTML = '<p class="member-loading" role="status">Loading map…</p>';
      return;
    }
    var byName = {};
    reg.list.forEach(function (g) { byName[g.region] = g; });
    var stateRegion = {};
    Object.keys(REGION_STATES).forEach(function (name) {
      REGION_STATES[name].forEach(function (st) { stateRegion[st] = name; });
    });
    var mapped = reg.list.filter(function (g) { return REGION_STATES[g.region]; });
    var max = Math.max.apply(null, mapped.map(function (g) { return g.retail; }).concat([1]));
    var min = Math.min.apply(null, mapped.map(function (g) { return g.retail; }).concat([max]));
    var LOW = '#e6ecf5', HIGH = '#0b1f3f';
    var shade = function (g) { return mix(LOW, HIGH, max > min ? 0.15 + 0.85 * (g.retail - min) / (max - min) : 0.6); };

    var svg = svgEl('svg', { viewBox: '0 0 975 610', role: 'img', 'aria-label': 'Map of POS retail dollars by region' }, box);
    var pat = svgEl('pattern', { id: 'rmHatch', width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, svgEl('defs', null, svg));
    svgEl('rect', { width: 7, height: 7, fill: '#f2f5fa' }, pat);
    svgEl('line', { x1: 0, y1: 0, x2: 0, y2: 7, stroke: '#c5cfe2', 'stroke-width': 2.5 }, pat);
    var paths = {};
    states.forEach(function (st) {
      var name = stateRegion[st.id], g = name && byName[name];
      var nonPos = !g && NON_POS_STATES.indexOf(st.id) >= 0;
      var p = svgEl('path', { d: st.d, class: 'rm-state' + (g ? ' rm-state--on' : nonPos ? ' rm-state--nonpos' : ''),
        fill: g ? shade(g) : nonPos ? 'url(#rmHatch)' : '#f2f5fa' }, svg);
      if (g) {
        (paths[name] = paths[name] || []).push(p);
        p.addEventListener('mousemove', function (e) { setRegionHover(name); showTip(regionTip(g, rankOf[name], reg), e); });
        p.addEventListener('mouseleave', function () { setRegionHover(null); hideTip(); });
      }
    });
    mapped.forEach(function (g) {
      var sts = states.filter(function (st) { return stateRegion[st.id] === g.region; });
      var a = sts.reduce(function (s, st) { return s + st.area; }, 0) || 1;
      var cx = sts.reduce(function (s, st) { return s + st.cx * st.area; }, 0) / a;
      var cy = sts.reduce(function (s, st) { return s + st.cy * st.area; }, 0) / a;
      var dark = (g.retail - min) / ((max - min) || 1) > 0.45;
      var t1 = text(svg, cx, cy, g.region, 'rm-name' + (dark ? ' rm-light' : ''), 'middle');
      var t2 = text(svg, cx, cy, money(g.retail), 'rm-value' + (dark ? ' rm-light' : ''), 'middle');
      t1.setAttribute('dy', '-0.3em'); t2.setAttribute('dy', '0.65em');
      t1.setAttribute('pointer-events', 'none'); t2.setAttribute('pointer-events', 'none');
    });
    box._regionPaths = paths;
    if (view) applyFocusRegion(view);   

    var pts = [];
    Object.keys(paths).forEach(function (k) {
      paths[k].forEach(function (p) { var b = p.getBBox(); pts.push(b); });
    });
    if (pts.length) {
      var x0 = Math.min.apply(null, pts.map(function (b) { return b.x; }));
      var y0 = Math.min.apply(null, pts.map(function (b) { return b.y; }));
      var x1 = Math.max.apply(null, pts.map(function (b) { return b.x + b.width; }));
      var y1 = Math.max.apply(null, pts.map(function (b) { return b.y + b.height; }));
      var pad = 30;
      x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
      x1 = Math.min(975, x1 + pad); y1 = Math.min(610, y1 + pad);
      svg.setAttribute('viewBox', [x0, y0, x1 - x0, y1 - y0].map(function (n) { return n.toFixed(1); }).join(' '));
    }

    var missing = reg.list.filter(function (g) { return !REGION_STATES[g.region] && !/non-pos/i.test(g.region); })
      .map(function (g) { return g.region; });
    $('#regionLegend').innerHTML =
      '<span>' + esc(money(min)) + '</span><i class="rm-ramp" style="background:linear-gradient(90deg,' + mix(LOW, HIGH, .15) + ',' + HIGH + ')"></i><span>' + esc(money(max)) + '</span>' +
      '<span class="rm-legend__label">POS retail $ by region</span>' +
      '<span class="rm-legend__nonpos"><i class="rm-hatch"></i>Non-POS Region</span>' +
      (missing.length ? '<span class="rm-missing">Not on map (no state list): ' + esc(missing.join(', ')) + '</span>' : '');
  }

  function applyFocusRegion(v) {
    var hl = focusHighlight && focusHighlight.view === v && focusHighlight.chart === 'region' ? focusHighlight : null;
    var paths = ($('#regionMap') || {})._regionPaths || {};
    Object.keys(paths).forEach(function (k) {
      paths[k].forEach(function (p) {
        p.classList.toggle('is-focus', !!hl && k === hl.region);
        p.classList.toggle('is-focus-dim', !!hl && k !== hl.region);
      });
    });
    document.querySelectorAll('#regionTable tbody tr[data-region]').forEach(function (tr) {
      tr.classList.toggle('is-attention', !!hl && tr.dataset.region === hl.region);
      tr.classList.toggle('is-muted', !!hl && tr.dataset.region !== hl.region);
    });
    var note = $('#regionNote'), old = note.querySelector('.att-note');
    if (old) old.parentNode.removeChild(old);
    if (hl) note.insertAdjacentHTML('beforeend', '<span class="att-note"><b>' + esc(hl.note) +
      '</b><button type="button" class="att-note__clear" data-act="clear-highlight">Clear ✕</button></span>');
  }
  $('#dailyNote').addEventListener('click', function (e) {
    if (!e.target.closest('[data-act="clear-highlight"]') || !view) return;
    focusHighlight = null;
    renderDaily(view);
  });
  $('#regionNote').addEventListener('click', function (e) {
    if (!e.target.closest('[data-act="clear-highlight"]') || !view) return;
    focusHighlight = null;
    applyFocusRegion(view);
  });
  function setRegionHover(name) {
    if (regionHover === name) return;
    regionHover = name;
    var paths = ($('#regionMap') || {})._regionPaths || {};
    Object.keys(paths).forEach(function (k) {
      paths[k].forEach(function (p) { p.classList.toggle('is-hover', k === name); });
    });
    document.querySelectorAll('#regionTable tbody tr').forEach(function (tr) {
      tr.classList.toggle('is-hover', tr.dataset.region === name);
    });
  }

  function renderRegionTable(reg, ranked) {
    var table = $('#regionTable');
    var k = regionSort.key;
    var max = Math.max.apply(null, ranked.map(function (g) { return k === 'region' ? 0 : g[k]; }).concat([1]));
    table.querySelector('thead').innerHTML = '<tr><th class="rt-rank">Rank</th>' + REGION_COLS.map(function (c) {
      var on = c.key === k;
      return '<th class="' + (c.text ? 'l' : 'r') + (on ? ' is-sorted' : '') + '" data-key="' + c.key + '" tabindex="0" role="button"' +
        ' aria-sort="' + (on ? (regionSort.dir > 0 ? 'ascending' : 'descending') : 'none') + '">' + esc(c.label) +
        '<span class="rt-arrow" aria-hidden="true">' + (on ? (regionSort.dir > 0 ? '▲' : '▼') : '↕') + '</span></th>';
    }).join('') + '</tr>';
    table.querySelector('tbody').innerHTML = ranked.map(function (g, i) {
      var rank = i + 1;
      return '<tr data-region="' + esc(g.region) + '" class="rt-drill' + (rank <= 3 ? ' is-podium' + (rank === 1 ? ' is-first' : '') : '') + '">' +
        '<td class="rt-rank"><span class="rt-badge">' + rank + '</span></td>' +
        REGION_COLS.map(function (c) {
          if (c.text) {
            return '<td class="l rt-name"><button type="button" class="rt-drill-link" aria-label="See top 5 stores in ' +
              esc(g.region) + '">' + esc(g.region) + '</button><span class="rt-drill-cue" aria-hidden="true">Top 5 ›</span></td>';
          }
          var cell = esc(c.fmt(g[c.key]));
          if (c.key === k) cell += '<span class="rt-bar"><i style="width:' + (g[c.key] / max * 100).toFixed(1) + '%"></i></span>';
          return '<td class="r' + (c.key === k ? ' is-sorted' : '') + '">' + cell + '</td>';
        }).join('') + '</tr>';
    }).join('') || '<tr><td colspan="7" class="empty">No store sales in this time frame.</td></tr>';
    table.querySelector('tfoot').innerHTML = '<tr><td></td><td class="l">All regions</td>' +
      '<td class="r">' + wholeNum(reg.totalStores) + '</td>' +
      '<td class="r">' + moneyWhole(reg.totalRetail) + '</td>' +
      '<td class="r">' + moneyWhole(reg.companyPerStore) + '</td>' +
      '<td class="r">' + wholeNum(reg.totalTx) + '</td>' +
      '<td class="r">' + reg.companyTxPerStore.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '</td></tr>';

    var rankOf = {};
    ranked.forEach(function (g, i) { rankOf[g.region] = i + 1; });
    table.querySelectorAll('tbody tr[data-region]').forEach(function (tr) {
      var g = ranked[rankOf[tr.dataset.region] - 1];
      tr.addEventListener('mousemove', function (e) {
        setRegionHover(g.region);
        showTip(regionTip(g, rankOf[g.region], reg, 'Click to see the top 5 stores in ' + g.region), e);
      });
      tr.addEventListener('mouseleave', function () { setRegionHover(null); hideTip(); });
    });
  }

  var drillRegion = null;
  function renderRegionDrill(reg) {
    var g = drillRegion && reg.list.filter(function (x) { return x.region === drillRegion; })[0];
    if (drillRegion && !g) drillRegion = null; 
    var crumb = $('#regionCrumb'), box = $('#regionStores');
    $('#regionTableWrap').hidden = !!g;
    box.hidden = !g;
    $('#regionPill').hidden = !!g || !reg.list.length;
    crumb.hidden = !g;
    if (!g) {
      $('#regionTitle').textContent = 'Region Store Ranking';
      $('#regionTableNote').textContent = 'Click a column header to rank by it';
      box.innerHTML = crumb.innerHTML = '';
      return;
    }
    $('#regionTitle').textContent = 'Top 5 Stores · ' + g.region;
    crumb.innerHTML = '<button type="button" class="crumb__back" data-act="back">← Back to regions</button>' +
      '<button type="button" class="crumb__link" data-act="back">All Regions</button>' +
      '<span class="crumb__sep" aria-hidden="true">›</span><span class="crumb__here">' + esc(g.region) + '</span>';
    $('#regionTableNote').innerHTML = 'Top 5 of ' + wholeNum(g.stores) + ' stores ranked by POS retail $ · <b>' +
      esc(g.region) + '</b> · ' + esc(TF_LABELS[state.tf]) + ' (' + esc(span(view.range.from, view.range.to)) + ')';
    var body = g.topStores.length ? g.topStores.map(function (s, i) {
      return '<tr data-store-rank="' + (i + 1) + '"><td class="program-detail-rank">' + (i + 1) + '</td><th scope="row" title="' +
        esc(s.store) + '">' + esc(s.store) + '</th><td class="program-detail-num">' + moneyWhole(s.retail) + '</td>' +
        '<td class="program-detail-num program-detail-ly">' + pct(g.retail ? s.retail / g.retail : NaN, 1) + '</td>' +
        '<td class="program-detail-num program-detail-ly">' + wholeNum(s.n) + '</td></tr>';
    }).join('') : '<tr><td colspan="5" class="program-detail-empty">No store sales found.</td></tr>';
    box.innerHTML = '<div class="program-detail-grid"><section class="program-detail-card"><h4>Top 5 stores</h4>' +
      '<div class="table-wrap"><table class="program-detail-table"><thead><tr><th scope="col">Rank</th><th scope="col">Store</th>' +
      '<th scope="col" class="program-detail-num">POS retail</th><th scope="col" class="program-detail-num">Share of region</th>' +
      '<th scope="col" class="program-detail-num">Transactions</th></tr></thead><tbody>' + body + '</tbody></table></div></section></div>';
    box.querySelectorAll('tbody tr[data-store-rank]').forEach(function (tr) {
      var s = g.topStores[+tr.dataset.storeRank - 1], vsAvg = g.retailPerStore ? s.retail / g.retailPerStore - 1 : NaN;
      tr.addEventListener('mousemove', function (e) {
        var ticket = s.n ? s.retail / s.n : NaN, regionTicket = g.transactions ? g.retail / g.transactions : NaN;
        showTip(tipCard({
          title: s.store,
          sub: 'POS retail $ · ' + g.region + ' · ' + TF_LABELS[state.tf],
          value: moneyExact(s.retail),
          change: isFinite(vsAvg) ? { text: (vsAvg + 1).toFixed(1) + '× the avg store', dir: vsAvg > 0.0005 ? 'up' : vsAvg < -0.0005 ? 'down' : '' } : null,
          insight: '<b>#' + tr.dataset.storeRank + ' of ' + wholeNum(g.stores) + '</b> stores in ' + esc(g.region) +
            ' · <b>' + pct(g.retail ? s.retail / g.retail : NaN, 1) + '</b> of the region\'s POS retail $',
          headers: ['Store', 'Region avg'],
          rows: [
            ['POS retail $', money(s.retail), money(g.retailPerStore)],
            ['Transactions', wholeNum(s.n), wholeNum(g.txPerStore)],
            ['Avg $ per transaction', isFinite(ticket) ? moneyExact(ticket) : '–', isFinite(regionTicket) ? moneyExact(regionTicket) : '–']
          ]
        }), e);
      });
      tr.addEventListener('mouseleave', hideTip);
    });
  }
  $('#regionTable').addEventListener('click', function (e) {
    if (e.target.closest('th[data-key]')) return;
    var tr = e.target.closest('tr[data-region]');
    if (!tr || !view || !view.regions) return;
    drillRegion = tr.dataset.region;
    hideTip(); setRegionHover(null);
    renderRegions(view);
    var back = $('#regionCrumb .crumb__back');
    if (back) back.focus();
  });
  $('#regionCrumb').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act="back"]');
    if (!b || !view) return;
    var from = drillRegion;
    drillRegion = null;
    hideTip();
    renderRegions(view);
    var link = from && $('#regionTable').querySelector('tr[data-region="' + from.replace(/"/g, '\\"') + '"] .rt-drill-link');
    if (link) link.focus();
  });

  function onRegionSort(e) {
    var th = e.target.closest('th[data-key]');
    if (!th || !view || !view.regions) return;
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    var key = th.dataset.key;
    if (regionSort.key === key) regionSort.dir *= -1;
    else regionSort = { key: key, dir: key === 'region' ? 1 : -1 };
    renderRegions(view);
  }
  $('#regionTable').addEventListener('click', onRegionSort);
  $('#regionTable').addEventListener('keydown', onRegionSort);

  function money2(v) {
    var a = Math.abs(v), sign = v < 0 ? '-' : '';
    if (a >= 1e9) return sign + '$' + (a / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return sign + '$' + (a / 1e6).toFixed(2) + 'M';
    if (a >= 1e3) return sign + '$' + (a / 1e3).toFixed(2) + 'K';
    return sign + '$' + a.toFixed(2);
  }
  function count2(v) {
    var a = Math.abs(v), sign = v < 0 ? '-' : '';
    if (a >= 1e6) return sign + (a / 1e6).toFixed(2) + 'M';
    if (a >= 1e3) return sign + (a / 1e3).toFixed(2) + 'K';
    return sign + a.toFixed(2);
  }
  var HERO_KPIS = [
    { label: 'POS Retail $', of: function (t) { return t.retail; }, fmt: money2 },
    { label: 'Margin $', of: margin, fmt: money2 },
    { label: 'Margin %', of: marginPct, fmt: function (val) { return pct(val, 2); }, pts: true },
    { label: 'Transactions', of: function (t) { return t.n; }, fmt: count2 }
  ];
  function periodTotals(v) {
    var rg = v.range, tyDays = {}, lyDays = {}, ty = blank(), ly = blank(), days = [];
    v.daily.forEach(function (x) {
      if (x.day < rg.from || x.day > rg.to) return;
      add(tyDays[x.day] = tyDays[x.day] || blank(), x); add(ty, x);
    });
    v.dailyLy.forEach(function (x) {
      var d = tyDay(x.day);
      if (d < rg.from || d > rg.to) return;
      add(lyDays[d] = lyDays[d] || blank(), x); add(ly, x);
    });
    for (var day = rg.from; day <= rg.to; day++) days.push({ day: day, ty: tyDays[day] || blank(), ly: lyDays[day] || blank() });
    return { ty: ty, ly: ly, days: days };
  }
  function renderHero(v) {
    var rg = v.range || currentRange();
    $('#heroPeriod').innerHTML = '<b>' + esc(TF_LABELS[state.tf] || 'Custom') + '</b> · ' + esc(span(rg.from, rg.to)) +
      ' vs same days LY · ' + esc(scopeText());

    var kpis = $('#heroKpis');
    if (!v.daily || !v.dailyLy) {
      kpis.innerHTML = HERO_KPIS.map(function (k) {
        return '<div class="hk hk--skeleton"><span class="hk__label">' + esc(k.label) + '</span>' +
          '<b class="hk__value">$000.0K</b><span class="hk__delta">loading</span></div>';
      }).join('');
      return;
    }
    var pt = periodTotals(v), ty = pt.ty, ly = pt.ly, days = pt.days;

    var spark = function (vals) {
      if (vals.length < 2) return '';
      var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), rngV = hi - lo || 1;
      var pts = vals.map(function (val, i) { return [i / (vals.length - 1) * 100, 28 - (val - lo) / rngV * 24]; });
      var end = pts[pts.length - 1];
      return '<svg class="hk__spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="' + linePath(pts) + '"/><circle cx="' + end[0] + '" cy="' + end[1].toFixed(1) + '" r="2.2"/></svg>';
    };
    kpis.innerHTML = HERO_KPIS.map(function (k) {
      var cur = k.of(ty), prev = k.of(ly), chip, dir;
      if (k.pts) {
        var d = (cur - prev) * 100;
        dir = !isFinite(d) || Math.abs(d) < 0.05 ? 'flat' : d > 0 ? 'up' : 'down';
        chip = isFinite(d) ? (d >= 0 ? '+' : '') + d.toFixed(2) + ' pts' : '–';
      } else {
        var g = growth(cur, prev);
        dir = !isFinite(g) ? 'up' : Math.abs(g) < 0.00005 ? 'flat' : g > 0 ? 'up' : 'down';
        chip = isFinite(g) ? (g >= 0 ? '+' : '') + (g * 100).toFixed(2) + '%' : 'new';
      }
      var arrow = dir === 'up' ? '▲ ' : dir === 'down' ? '▼ ' : '';
      return '<div class="hk"><span class="hk__label">' + esc(k.label) + '</span>' +
        '<b class="hk__value">' + esc(isFinite(cur) ? k.fmt(cur) : '–') + '</b>' +
        '<span class="hk__delta"><span class="hk__chip ' + dir + '">' + arrow + esc(chip) + '</span>LY ' + esc(isFinite(prev) ? k.fmt(prev) : '–') + '</span>' +
        spark(days.map(function (dd) { var val = k.of(dd.ty); return isFinite(val) ? val : 0; })) + '</div>';
    }).join('');
    if (!heroCounted) {
      heroCounted = true;
      if (!calmMotion) kpis.querySelectorAll('.hk__value').forEach(countUp);
    }
  }
  var heroCounted = false;
  function countUp(el) {
    var final = el.textContent, m = /^(-?\$?)(\d[\d,]*(?:\.(\d+))?)(.*)$/.exec(final);
    if (!m) return;
    var target = parseFloat(m[2].replace(/,/g, '')), dec = m[3] ? m[3].length : 0, t0 = null, DUR = 1100;
    var nf = new Intl.NumberFormat('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    function frame(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / DUR), eased = 1 - Math.pow(1 - p, 3);
      el.textContent = p < 1 ? m[1] + nf.format(target * eased) + m[4] : final;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function renderTyLy(v) {
    var box = $('#tyly');
    if (!box || !v.daily || !v.dailyLy) return;
    box.innerHTML = '';
    var rg = v.range;
    var sumByDay = function (rows, toThisYear) {
      var m = {};
      rows.forEach(function (x) { var k = toThisYear ? toThisYear(x.day) : x.day; m[k] = (m[k] || 0) + x.retail; });
      return m;
    };
    var tyMap = sumByDay(v.daily, null), lyMap = sumByDay(v.dailyLy, tyDay);
    var lyWeekMap = sumByDay(v.dailyLy, function (d) { return d + WEEK_LY_DAYS; });
    var lyDateMap = sumByDay(v.dailyLy, function (d) { return shiftYear(d, 1); });
    var days = [];
    for (var day = rg.from; day <= rg.to; day++) days.push({ day: day, ty: tyMap[day] || 0, ly: lyMap[day] || 0 });
    var tyTot = days.reduce(function (s, d) { return s + d.ty; }, 0), lyTot = days.reduce(function (s, d) { return s + d.ly; }, 0);
    var g = growth(tyTot, lyTot);
    var runTy = 0, runLy = 0;
    days.forEach(function (d) { runTy += d.ty; runLy += d.ly; d.cumTy = runTy; d.cumLy = runLy; });
    var sumRange = function (map, from, to) {
      var total = 0;
      for (var day = from; day <= to; day++) total += map[day] || 0;
      return total;
    };
    var asOf = meta.asOf;
    var yearStart = dayOf(dateOf(asOf).getUTCFullYear(), 0, 1);
    var ninetyStart = asOf - 89;
    var summaryTo = asOf - ((weekday(asOf) - (WEEK_START + 6) % 7 + 7) % 7);
    var summaryFrom = summaryTo - 6;
    var periods = [
      { label: 'Last Week', from: summaryFrom, to: summaryTo, lyFrom: summaryFrom - WEEK_LY_DAYS,
        lyTo: summaryTo - WEEK_LY_DAYS, ty: sumRange(tyMap, summaryFrom, summaryTo),
        ly: sumRange(lyWeekMap, summaryFrom, summaryTo) },
      { label: 'Last 90 days', from: ninetyStart, to: asOf, lyFrom: shiftYear(ninetyStart, -1),
        lyTo: shiftYear(asOf, -1), ty: sumRange(tyMap, ninetyStart, asOf), ly: sumRange(lyDateMap, ninetyStart, asOf) },
      { label: 'YTD', from: yearStart, to: asOf, lyFrom: shiftYear(yearStart, -1),
        lyTo: shiftYear(asOf, -1), ty: sumRange(tyMap, yearStart, asOf), ly: sumRange(lyDateMap, yearStart, asOf) }
    ];
    if (state.tf === 'custom') {
      periods.push({
        label: 'Custom date range', from: rg.from, to: rg.to, lyFrom: rg.lyFrom, lyTo: rg.lyTo,
        ty: tyTot, ly: lyTot
      });
    }
    $('#tylyNote').innerHTML = '<div class="tyly-summary-wrap"><table class="tyly-summary" aria-label="POS retail summary this year vs last year">' +
      '<thead><tr><th scope="col">Period</th><th scope="col">TY POS retail</th><th scope="col">LY POS retail</th><th scope="col">Change</th></tr></thead>' +
      '<tbody>' + periods.map(function (period) {
        return '<tr><th scope="row"><b>' + esc(period.label) + '</b><small>' + esc(span(period.from, period.to)) + ' vs LY (' +
          esc(span(period.lyFrom, period.lyTo)) + ')</small></th><td>' + esc(moneyWhole(period.ty)) + '</td><td>' +
          esc(moneyWhole(period.ly)) + '</td><td>' + deltaPill(growth(period.ty, period.ly)) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    if (!tyTot && !lyTot) { box.innerHTML = '<p class="empty">No POS retail sales for these filters in this time frame or the same days last year.</p>'; return; }

    var mobile = isMobileView();
    var W = Math.max(box.clientWidth, 280), H = mobile ? 280 : 360;
    var M = mobile ? { t: 16, r: 12, b: 30, l: 52 } : { t: 20, r: 20, b: 34, l: 70 };
    var iw = W - M.l - M.r, ih = H - M.t - M.b, n = days.length;
    var x = function (i) { return n > 1 ? M.l + i * iw / (n - 1) : M.l + iw / 2; };
    var max = niceMax(Math.max.apply(null, days.map(function (d) { return Math.max(d.ty, d.ly); }).concat([0])) * 1.08);
    var y = function (val) { return M.t + ih * (1 - Math.max(val, 0) / max); };
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, height: H, role: 'img',
      'aria-label': 'POS retail dollars sold per day, this year vs last year' }, box);

    for (var k = 0; k <= 4; k++) {
      var yy = M.t + ih * (1 - k / 4);
      svgEl('line', { x1: M.l, x2: M.l + iw, y1: yy, y2: yy, class: 'grid-line' }, svg);
      text(svg, M.l - 8, yy + 4, money(max * k / 4), 'tick-label', 'end');
    }
    var every = Math.max(1, Math.ceil(n / Math.max(1, iw / 70)));
    days.forEach(function (d, i) {
      if (i % every && i !== n - 1) return;
      text(svg, x(i), H - 8, fmtDay(d.day), 'tick-label', 'middle');
    });

    var series = [{ key: 'ly', cls: 'ly' }, { key: 'ty', cls: 'ty' }]; 
    series.forEach(function (s) {
      var pts = days.map(function (d, i) { return [x(i), y(d[s.key])]; });
      if (n > 1) svgEl('path', { d: linePath(pts), class: 'tl-line tl-line--' + s.cls }, svg);
      if (n <= 45) pts.forEach(function (pt) { svgEl('circle', { cx: pt[0], cy: pt[1], r: 4, class: 'tl-dot tl-dot--' + s.cls }, svg); });
      s.hover = svgEl('circle', { r: 6.5, class: 'tl-dot tl-dot--' + s.cls, visibility: 'hidden' }, svg);
    });

    var cross = svgEl('line', { y1: M.t, y2: M.t + ih, class: 'cross', visibility: 'hidden' }, svg);
    var hit = svgEl('rect', { x: M.l - 10, y: M.t, width: iw + 20, height: ih, fill: 'transparent' }, svg);
    var dayName = function (d) { return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][weekday(d)] + ', ' + fmtDay(d, true); };
    hit.addEventListener('mousemove', function (e) {
      if (!n) return;
      var rect = svg.getBoundingClientRect();
      var px = (e.clientX - rect.left) * (W / rect.width);
      var i = n > 1 ? Math.round((px - M.l) / (iw / (n - 1))) : 0;
      i = Math.max(0, Math.min(n - 1, i));
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('visibility', 'visible');
      series.forEach(function (s) {
        s.hover.setAttribute('cx', x(i)); s.hover.setAttribute('cy', y(days[i][s.key])); s.hover.setAttribute('visibility', 'visible');
      });
      var d = days[i], delta = d.ty - d.ly, cumDelta = d.cumTy - d.cumLy;
      var cumG = d.cumLy > 0 ? d.cumTy / d.cumLy - 1 : NaN;
      showTip(tipCard({
        title: dayName(d.day),
        sub: 'POS retail $ vs same date LY (' + dayName(lyDay(d.day)) + ')',
        value: moneyExact(d.ty),
        change: moneyChip(delta, d.ly > 0 ? d.ty / d.ly - 1 : NaN),
        insight: (i === n - 1 ? 'Period total: ' : 'Period to date: ') + '<span class="' + (cumDelta >= 0 ? 'up' : 'down') + '"><b>' +
          esc(signedMoney(cumDelta)) + '</b>' + (isFinite(cumG) ? ' (' + esc(signedPct(cumG)) + ')' : '') + '</span> vs LY',
        headers: ['TY', 'LY'],
        rows: [
          ['This day', moneyExact(d.ty), moneyExact(d.ly)],
          [i === n - 1 ? 'Period total' : 'Period to date', money(d.cumTy), money(d.cumLy)]
        ]
      }), e);
    });
    hit.addEventListener('mouseleave', function () {
      cross.setAttribute('visibility', 'hidden');
      series.forEach(function (s) { s.hover.setAttribute('visibility', 'hidden'); });
      hideTip();
    });
  }

  var FLAGS = {
    partnerco: {
      name: 'PartnerCo', order: ['PartnerCo', 'Non-PartnerCo'], column: function () { return FIELDS.partnerco; },
      colors: { 'PartnerCo': '#1b4280', 'Non-PartnerCo': '#c9d4ea' },
      dark: { 'PartnerCo': '#ffffff', 'Non-PartnerCo': '#6b86b8' },          
      box: '#partnercoChart', note: '#partnercoNote'
    }
  };
  var DARK_FILLS = ['#0b1f3f', '#1b4280'];

  function flagVal(c, which, metric) { return c ? c[metric === 'items' ? which + 'Items' : which] : 0; }
  function flagParts(F, bucket, which, metric) {
    return F.order.map(function (k) { return { label: k, value: flagVal(bucket && bucket[k], which, metric) }; });
  }
  function flagShare(F, bucket, which, metric) {
    var parts = flagParts(F, bucket, which, metric), total = parts[0].value + parts[1].value;
    return total ? parts[0].value / total : NaN;
  }

  var FLAG_ARROW = '#8a98ae'; 
  var ARROW_TIP_GAP = 3;
  function loopyArrowPath(d, k) {
    var m = d * 0.45, f = function (x, y) { return x.toFixed(1) + ' ' + (y * k).toFixed(1); };
    return 'M0 0 C' + f(d * 0.3, 0) + ' ' + f(m + 6, -2) + ' ' + f(m + 8, -9) +
      ' C' + f(m + 10, -16) + ' ' + f(m - 2, -18) + ' ' + f(m - 3, -11) +
      ' C' + f(m - 4, -4) + ' ' + f(d * 0.62, 2) + ' ' + f(d, 0);
  }
  function flagDonutSvg(F, bucket, which, metric, fmt) {
    var parts = flagParts(F, bucket, which, metric);
    var total = parts[0].value + parts[1].value;
    var partnercoShare = total ? parts[0].value / total : 0;
    var colors = [F.colors[parts[0].label], F.colors[parts[1].label]];
    var W = 340, H = 144, cx = W / 2, cy = 76, radius = 46, circumference = 2 * Math.PI * radius;
    var firstLength = circumference * partnercoShare, secondLength = circumference - firstLength;
    var arrowId = 'flag-' + metric + '-' + which + '-arrow';
    var svg = '<svg class="flag-donut" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' +
      esc((which === 'ty' ? 'This year' : 'Last year') + ': ' + parts[0].label + ' ' + pct(partnercoShare, 1) + ', ' +
        parts[1].label + ' ' + pct(1 - partnercoShare, 1)) + '">' +
      '<defs><marker id="' + arrowId + '" viewBox="0 0 10 10" markerWidth="9" markerHeight="9" refX="' + (9 - ARROW_TIP_GAP) + '" refY="5" ' +
        'orient="auto" markerUnits="userSpaceOnUse"><path d="M1.2,1.2 L9,5 L1.2,8.8 Q3.4,5 1.2,1.2 Z" fill="' +
        FLAG_ARROW + '" stroke="' + FLAG_ARROW + '" stroke-width="1" stroke-linejoin="round"/></marker></defs>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + radius + '" fill="none" stroke="#e6ecf5" stroke-width="19"/>';
    if (parts[0].value > 0) {
      svg += '<circle class="flag-donut__slice" data-part="' + esc(parts[0].label) + '" data-which="' + which + '" data-metric="' + metric +
        '" cx="' + cx + '" cy="' + cy + '" r="' + radius + '" fill="none" stroke="' + colors[0] +
        '" stroke-width="19" stroke-dasharray="' + firstLength.toFixed(2) + ' ' + (circumference - firstLength).toFixed(2) +
        '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>';
    }
    if (parts[1].value > 0) {
      svg += '<circle class="flag-donut__slice" data-part="' + esc(parts[1].label) + '" data-which="' + which + '" data-metric="' + metric +
        '" cx="' + cx + '" cy="' + cy + '" r="' + radius + '" fill="none" stroke="' + colors[1] +
        '" stroke-width="19" stroke-dasharray="' + secondLength.toFixed(2) + ' ' + firstLength.toFixed(2) +
        '" stroke-dashoffset="' + (-firstLength).toFixed(2) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>';
    }
    svg += '<text class="flag-donut__period" x="' + cx + '" y="9" text-anchor="middle">' +
      (which === 'ty' ? 'THIS YEAR' : 'LAST YEAR') + '</text>' +
      '<text class="flag-donut__total" x="' + cx + '" y="' + (cy + 4) + '" text-anchor="middle">' + esc(fmt(total)) + '</text>';
    parts.forEach(function (p, i) {
      if (!(p.value > 0)) return;
      var share = p.value / total;
      var mid = i === 0 ? partnercoShare / 2 : partnercoShare + (1 - partnercoShare) / 2;
      var angle = (-90 + mid * 360) * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle);
      var right = cos >= 0, dir = right ? 1 : -1;
      var tx = cx + cos * (radius + 11), ty = cy + sin * (radius + 11);
      var lx = cx + dir * (radius + 62), ly = Math.max(26, Math.min(H - 20, cy + sin * (radius + 20)));
      var dx = tx - lx, dy = ty - ly, d = Math.sqrt(dx * dx + dy * dy);
      var rot = Math.atan2(dy, dx) * 180 / Math.PI;
      svg += '<path class="flag-donut__callout" stroke="' + FLAG_ARROW + '" d="' + loopyArrowPath(d - ARROW_TIP_GAP, right ? -1 : 1) +
        '" transform="translate(' + lx.toFixed(1) + ' ' + ly.toFixed(1) + ') rotate(' + rot.toFixed(1) + ')"' +
        ' marker-end="url(#' + arrowId + ')"/>' +
        '<circle cx="' + lx.toFixed(1) + '" cy="' + ly.toFixed(1) + '" r="2.4" fill="' + FLAG_ARROW + '"/>' +
        '<text class="flag-donut__label" x="' + (lx + dir * 6).toFixed(1) + '" y="' + (ly - 3).toFixed(1) +
        '" text-anchor="' + (right ? 'start' : 'end') + '">' + esc(p.label) + '</text>' +
        '<text class="flag-donut__share" x="' + (lx + dir * 6).toFixed(1) + '" y="' + (ly + 10).toFixed(1) +
        '" text-anchor="' + (right ? 'start' : 'end') + '">' + pct(share, 1) + '</text>';
    });
    return svg + '</svg>';
  }

  function flagTipCounts(F, bucket) {
    var share = function (w) { return flagShare(F, bucket, w, 'items'); };
    var shTy = share('ty'), shLy = share('ly'), pts = (shTy - shLy) * 100;
    var lead = isFinite(shTy) ? '<p class="tip__insight"><b>' + pct(shTy, 1) + '</b> of items sold are ' + esc(F.order[0]) +
      (isFinite(pts) ? ' · <span class="' + (pts > 0.05 ? 'up' : pts < -0.05 ? 'down' : '') + '">' +
        (pts >= 0 ? '+' : '') + pts.toFixed(1) + ' pts vs LY</span>' : '') + '</p>' : '';
    return '<span class="tip__label">' + esc(F.order.join(' vs ')) + ' items with sales</span>' + lead +
      tipCard({ title: '', headers: ['TY', 'LY', 'Change'], rows: F.order.map(function (name) {
        var counts = bucket && bucket[name] || {};
        var ty = counts.tyItems || 0, ly = counts.lyItems || 0;
        return [name, wholeNum(ty), wholeNum(ly), changeCell((ty - ly > 0 ? '+' : '') + wholeNum(ty - ly), ty - ly)];
      }) });
  }

  var FLAG_METRICS = [
    { key: 'items', title: 'Item count', sub: 'Distinct items with sales', unit: 'items', fmt: wholeNum, center: wholeNum },
    { key: 'retail', title: 'Retail dollars sold', sub: 'POS retail $', unit: 'retail $', fmt: moneyWhole, center: money }
  ];
  function renderFlag(v, key) {
    var F = FLAGS[key], box = $(F.box);
    if (!box || v[key] === undefined) return;
    var rg = v.range;
    $(F.note).innerHTML = '<b>' + esc(TF_LABELS[state.tf]) +
      '</b> (' + esc(span(rg.from, rg.to)) + ') vs the same days LY (' + esc(span(rg.lyFrom, rg.lyTo)) + ')';
    if (v[key] === null) {
      box.innerHTML = '<p class="empty">Column “' + esc(F.column()) + '” was not found, so this chart is off. ' +
        'Set the right name at the top of app.js (the console lists the real ones).</p>';
      return;
    }
    var t = v[key].total;
    box.innerHTML = FLAG_METRICS.map(function (m) { return flagBlockHtml(F, t, m); }).join('');

    box.querySelectorAll('.flag-donut__slice[data-part]').forEach(function (seg) {
      var k = seg.getAttribute('data-part'), which = seg.getAttribute('data-which'), c = t[k];
      var metric = seg.getAttribute('data-metric'), isItems = metric === 'items';
      var shareOf = function (w) { var s = flagShare(F, t, w, metric); return k === F.order[0] ? s : 1 - s; };
      seg.addEventListener('mousemove', function (e) {
        var ty = flagVal(c, 'ty', metric), ly = flagVal(c, 'ly', metric), g = growth(ty, ly);
        var other = F.order[0] === k ? F.order[1] : F.order[0], oc = t[other];
        var og = growth(flagVal(oc, 'ty', metric), flagVal(oc, 'ly', metric));
        var shTy = shareOf('ty'), shLy = shareOf('ly'), pts = (shTy - shLy) * 100;
        var fmtV = isItems ? wholeNum : moneyExact;
        var pace = !isFinite(g) ? 'New this year: no LY sales to compare'
          : !isFinite(og) ? esc(signedPct(g)) + ' vs LY'
          : Math.abs(g - og) < 0.0005 ? esc(signedPct(g)) + ' vs LY, the same pace as ' + esc(other)
          : (g > og ? '<span class="up"><b>Growing faster</b></span>' : '<span class="down"><b>Growing slower</b></span>') +
            ' than ' + esc(other) + ' (' + esc(signedPct(g)) + ' vs ' + esc(signedPct(og)) + ')';
        showTip(tipCard({
          title: k + (isItems ? ' · item count' : ' · retail $'),
          sub: (which === 'ty' ? 'This year ' : 'Last year ') + span(which === 'ty' ? rg.from : rg.lyFrom, which === 'ty' ? rg.to : rg.lyTo),
          value: pct(which === 'ty' ? shTy : shLy, 1) + (isItems ? ' of items' : ' of retail $'),
          change: which === 'ty' && isFinite(pts) ? { text: (pts >= 0 ? '+' : '') + pts.toFixed(1) + ' pts vs LY',
            dir: pts > 0.05 ? 'up' : pts < -0.05 ? 'down' : '' } : null,
          insight: pace,
          headers: ['TY', 'LY', 'Change'],
          rows: [
            [isItems ? 'Items with sales' : 'Retail $', fmtV(ty), fmtV(ly), pctChange(g)],
            ['Share', pct(shTy, 1), pct(shLy, 1), ptsChange(shTy, shLy)]
          ]
        }), e);
      });
      seg.addEventListener('mouseleave', hideTip);
    });
  }
  function flagBlockHtml(F, t, m) {
    var metric = m.key, fmt = m.fmt;
    var shareOf = function (k, w) { var s = flagShare(F, t, w, metric); return k === F.order[0] ? s : 1 - s; };
    var row = function (k) {
      var c = t[k], ty = flagVal(c, 'ty', metric), ly = flagVal(c, 'ly', metric);
      var shTy = shareOf(k, 'ty'), shLy = shareOf(k, 'ly'), d = shTy - shLy;
      return '<tr><th scope="row"><i class="core-key" style="background:' + F.colors[k] + '"></i>' + k + '</th>' +
        '<td class="core-table__value" data-label="TY ' + m.unit + '">' + fmt(ty) + '</td><td data-label="TY share">' + pct(shTy, 1) + '</td>' +
        '<td class="core-table__value" data-label="LY ' + m.unit + '">' + fmt(ly) + '</td><td data-label="LY share">' + pct(shLy, 1) + '</td>' +
        '<td data-label="Growth">' + deltaPill(growth(ty, ly)) + '</td>' +
        '<td data-label="Share change">' + (isFinite(d) ? '<span class="' + (d > 0.0005 ? 'pts-up' : d < -0.0005 ? 'pts-down' : 'pts-flat') + '">' +
          (d > 0.0005 ? '+' : '') + (d * 100).toFixed(1) + ' pts</span>' : '–') + '</td></tr>';
    };
    return '<div class="flag-block"><h4 class="flag-block__title">' + esc(m.title) +
      ' <span>' + esc(m.sub) + '</span></h4><div class="core-wrap">' +
      '<div class="flag-donuts">' + flagDonutSvg(F, t, 'ty', metric, m.center) + flagDonutSvg(F, t, 'ly', metric, m.center) + '</div>' +
      '<div class="table-wrap core-table-wrap"><table class="rt core-table"><thead><tr><th class="l">Item type</th>' +
      '<th class="r">TY ' + m.unit + '</th><th class="r">TY share</th>' +
      '<th class="r">LY ' + m.unit + '</th><th class="r">LY share</th>' +
      '<th class="r">Growth</th><th class="r">Share change</th></tr></thead><tbody>' +
      F.order.map(row).join('') + '</tbody></table></div></div></div>';
  }
  function renderItemFlags(v) { renderFlag(v, 'partnerco'); }

  function renderGrowthBars(cfg, rg) {
    var box = cfg.box;
    box.innerHTML = '';
    var tyDates = span(rg.from, rg.to), lyDates = span(rg.lyFrom, rg.lyTo);
    var rows = cfg.joined.map(function (r) {
      return { category: r.key, ty: r.ty.retail, ly: r.ly.retail, delta: r.ty.retail - r.ly.retail, growth: growth(r.ty.retail, r.ly.retail) };
    });
    rows.sort(function (a, b) { return b.delta - a.delta; });
    if (!rows.length) { box.innerHTML = '<p class="empty">No retail sales in this time frame.</p>'; return; }
    var noun = cfg.noun || 'rows', netDelta = rows.reduce(function (s, r) { return s + r.delta; }, 0);
    var gainers = rows.filter(function (r) { return r.delta > 0; }).length;
    var decliners = rows.filter(function (r) { return r.delta < 0; }).length;
    var growthInsight = function (r, i) {
      var place = r.delta > 0 ? '<span class="up"><b>' + ordinal(i + 1) + ' biggest gain</b></span> of ' + gainers + ' ' + noun + ' that grew'
        : r.delta < 0 ? '<span class="down"><b>' + ordinal(rows.length - i) + ' biggest decline</b></span> of ' + decliners + ' ' + noun + ' that fell'
        : 'Flat vs LY';
      var share = Math.abs(netDelta) >= 1 && r.delta * netDelta > 0
        ? ' · drove <b>' + pct(r.delta / netDelta, 0) + '</b> of the net ' + esc(signedMoney(netDelta)) + ' change'
        : Math.abs(netDelta) >= 1 && r.delta !== 0 ? ' · offset the net ' + esc(signedMoney(netDelta)) + ' change' : '';
      return place + share;
    };

    var n = rows.length;
    var mobile = isMobileView();
    var rowH = mobile ? 62 : cfg.fitH ? Math.max(18, Math.min(40, Math.floor(cfg.fitH / n))) : 40;
    var font = mobile ? 16 : Math.max(10, Math.min(15, Math.round(rowH * 0.38)));
    var barH = mobile ? 14 : Math.max(8, Math.round(rowH * 0.5));
    var W = Math.max(box.clientWidth, 260), H = n * rowH + 10;
    var drillCue = cfg.drillCue && mobile ? '›' : cfg.drillCue;
    var labelW = mobile ? W - 30 : Math.min(300, W * 0.34), vw = Math.round(font * (mobile ? 4.4 : 5.6));
    var maxChars = Math.max(10, Math.floor(labelW / (font * 0.55)));
    var cueW = drillCue ? Math.round(font * (mobile ? 1.6 : 6)) : 0;
    var x0 = mobile ? 0 : labelW + 8, plotW = W - x0 - 4 - cueW;
    var maxAbs = Math.max.apply(null, rows.map(function (r) { return Math.abs(r.delta); })) || 1;
    var half = (plotW - vw * 2) / 2, mid = x0 + vw + half;
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, height: H, role: 'img', 'aria-label': cfg.ariaLabel }, box);

    if (!mobile) svgEl('line', { x1: mid, x2: mid, y1: 0, y2: H, class: 'zero-line' }, svg);
    rows.forEach(function (r, i) {
      var cy = mobile ? i * rowH + rowH - barH / 2 - 8 : i * rowH + rowH / 2 + 4;
      var labelY = mobile ? i * rowH + font + 6 : cy + font * 0.33;
      if (mobile) svgEl('line', { x1: mid, x2: mid, y1: cy - barH / 2 - 4, y2: cy + barH / 2 + 4, class: 'zero-line' }, svg);
      var len = Math.max(2, Math.abs(r.delta) / maxAbs * half);
      var pos = r.delta >= 0;
      var pick = cfg.onPick ? cfg.onPick(r) : null; 
      var categoryLabel = cfg.label ? cfg.label(r.category) : r.category;
      var grp = svgEl('g', pick
        ? { class: 'row-hit is-clickable', tabindex: 0, role: 'button', 'aria-label': categoryLabel + ' ' + signedMoney(r.delta) + '. ' + pick.hint }
        : { class: 'row-hit', 'aria-label': categoryLabel + ' ' + signedMoney(r.delta) }, svg);
      if (pick) {
        grp.addEventListener('click', pick.run);
        grp.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick.run(); } });
      }
      svgEl('rect', { x: 0, y: mobile ? i * rowH : cy - rowH / 2, width: W, height: rowH, class: 'bar-hit' }, grp);
      text(grp, 0, labelY, truncate(categoryLabel, maxChars), 'bar-label').style.fontSize = font + 'px';
      svgEl('rect', { x: pos ? mid : mid - len, y: cy - barH / 2, width: len, height: barH, rx: Math.min(4, barH / 2),
        class: pos ? 'mv-pos' : 'mv-neg' }, grp);
      text(grp, pos ? mid + len + 8 : mid - len - 8, cy + font * 0.33, signedMoney(r.delta), 'bar-value', pos ? 'start' : 'end').style.fontSize = font + 'px';
      if (pick && drillCue) text(grp, W - 6, mobile ? i * rowH + rowH / 2 + 8 : cy + font * 0.33, drillCue, 'drill-cue', 'end').style.fontSize = (mobile ? font + 3 : font - 1) + 'px';
      grp.addEventListener('mousemove', function (e) {
        showTip(tipCard({
          title: categoryLabel,
          sub: 'POS retail $ change · ' + tyDates + ' vs ' + lyDates,
          value: signedMoneyExact(r.delta),
          change: isFinite(r.growth) ? { text: signedPct(r.growth), dir: r.delta > 0 ? 'up' : r.delta < 0 ? 'down' : '' }
            : { text: 'new', dir: 'up' },
          insight: growthInsight(r, i),
          headers: ['TY', 'LY'],
          rows: [['POS retail $', moneyExact(r.ty), moneyExact(r.ly)]],
          action: pick ? pick.hint : null
        }) + (cfg.tipExtra ? cfg.tipExtra(r) : ''), e);
      });
      grp.addEventListener('mouseleave', hideTip);
      if (cfg.highlight) {
        var hot = cfg.highlight(r);
        grp.classList.add(hot ? 'is-attention' : 'is-muted');
        if (hot) grp.insertBefore(svgEl('rect', { x: -8, y: (mobile ? i * rowH : cy - rowH / 2) + 1, width: W + 10, height: rowH - 2, rx: 6, class: 'att-band' }), grp.children[1]);
      }
    });
  }

  function growthNote(rg) {
    return 'Retail dollars sold, <b>' + esc(TF_LABELS[state.tf]) + '</b> (' + esc(span(rg.from, rg.to)) +
      ') compared to the same days LY (' + esc(span(rg.lyFrom, rg.lyTo)) + ')';
  }

  var drillBu = null, drillProgram = null;
  var focusHighlight = null;
  function programDisplayName(program) { return program === 'No program' ? 'Non-PartnerCo Items' : program; }
  function programDetailsKey(bu, program) { return bu + '\u0000' + program; }
  function loadProgramDetails(bu, program, v) {
    var key = programDetailsKey(bu, program);
    var details = v.programDetails || (v.programDetails = {});
    var pending = v.programDetailsPending || (v.programDetailsPending = {});
    var errors = v.programDetailsErrors || (v.programDetailsErrors = {});
    if (details[key] || pending[key] || errors[key]) return;
    pending[key] = true;
    var r = v.range || currentRange();
    var filters = {
      member: state.member, bu: [bu], posClass: state.posClass, posSubclass: state.posSubclass, focus: state.focus
    };
    var byProgram = program !== 'No program' && program.indexOf("'") >= 0;
    if (program === 'No program') filters.programIsBlank = true;
    else if (!byProgram) filters.program = program;
    var detail = function (dim, from, to) {
      if (!byProgram) return provider.query({ by: [dim], from: from, to: to, filters: filters });
      return provider.query({ by: ['program', dim], from: from, to: to, filters: filters }).then(function (rows) {
        return rows.filter(function (x) { return x.program === program; });
      });
    };
    Promise.all([
      detail('supplier', r.from, r.to),
      detail('item', r.from, r.to),
      detail('supplier', r.lyFrom, r.lyTo),
      detail('item', r.lyFrom, r.lyTo)
    ]).then(function (result) {
      delete pending[key];
      if (view !== v) return;
      details[key] = {
        suppliers: joinTyLy(result[0], result[2], 'supplier').sort(function (a, b) { return b.ty.retail - a.ty.retail; }).slice(0, 3),
        items: joinTyLy(result[1], result[3], 'item').sort(function (a, b) { return b.ty.retail - a.ty.retail; }).slice(0, 3)
      };
      if (drillBu === bu && drillProgram === program) renderMovers(v);
    }).catch(function (err) {
      delete pending[key];
      console.error('[Category Review] Program supplier/item detail query failed:', bu, program, err);
      errors[key] = true;
      if (view === v && drillBu === bu && drillProgram === program) renderMovers(v);
    });
  }
  function renderProgramDetails(box, data) {
    var table = function (title, rows, noun) {
      var body = rows.length ? rows.map(function (r, index) {
        return '<tr><td class="program-detail-rank">' + (index + 1) + '</td><th scope="row" title="' +
          esc(r.label) + '">' + esc(r.label) + '</th><td class="program-detail-num">' + moneyWhole(r.ty.retail) +
          '</td><td class="program-detail-num program-detail-ly">' + moneyWhole(r.ly.retail) + '</td><td>' +
          deltaPill(growth(r.ty.retail, r.ly.retail)) + '</td></tr>';
      }).join('') : '<tr><td colspan="5" class="program-detail-empty">No ' + noun + ' sales found.</td></tr>';
      return '<section class="program-detail-card"><h4>' + title + '</h4><div class="table-wrap"><table class="program-detail-table">' +
        '<thead><tr><th scope="col">Rank</th><th scope="col">' + (noun === 'items' ? 'Item' : 'Supplier') +
        '</th><th scope="col" class="program-detail-num">TY POS retail</th><th scope="col" class="program-detail-num">LY POS retail</th>' +
        '<th scope="col">Growth</th></tr></thead><tbody>' + body + '</tbody></table></div></section>';
    };
    box.innerHTML = '<div class="program-detail-grid">' +
      table('Top 3 suppliers', data.suppliers, 'suppliers') + table('Top 3 items', data.items, 'items') + '</div>';
  }
  function renderMovers(v) {
    if (!v.businessUnits) return;
    var hasPrograms = !!v.programsByBu;
    if (drillBu && !v.businessUnits.some(function (r) { return r.key === drillBu; })) drillBu = null; 
    var crumb = $('#moversCrumb');

    if (drillBu && hasPrograms) {
      loadProgramPartnerCo(drillBu, v);
      if (drillProgram !== null) {
        var displayProgram = programDisplayName(drillProgram), detailsKey = programDetailsKey(drillBu, drillProgram);
        $('#moversTitle').textContent = 'Top Suppliers & Items · ' + displayProgram;
        $('#moversPill').hidden = true;
        crumb.hidden = false;
        crumb.innerHTML = '<button type="button" class="crumb__back" data-act="programs">← Back to programs</button>' +
          '<button type="button" class="crumb__link" data-act="back">All Business Units</button>' +
          '<span class="crumb__sep" aria-hidden="true">›</span><span class="crumb__here">' + esc(drillBu) +
          '</span><span class="crumb__sep" aria-hidden="true">›</span><span class="crumb__here">' +
          esc(displayProgram) + '</span>';
        $('#moversNote').innerHTML = 'Top 3 suppliers and items ranked by POS retail · <b>' + esc(displayProgram) +
          '</b> in <b>' + esc(drillBu) + '</b> · ' + esc(TF_LABELS[state.tf]) + ' (' +
          esc(span(v.range.from, v.range.to)) + ')';
        var details = v.programDetails && v.programDetails[detailsKey];
        if (details) renderProgramDetails($('#movers'), details);
        else if (v.programDetailsErrors && v.programDetailsErrors[detailsKey]) {
          $('#movers').innerHTML = '<p class="empty program-detail-error" role="alert">Could not load top suppliers and items for this program. ' +
            '<button type="button" class="member-retry" data-act="retry-program">Retry</button></p>';
        } else {
          $('#movers').innerHTML = '<p class="member-loading" role="status">Loading top suppliers and items…</p>';
          loadProgramDetails(drillBu, drillProgram, v);
        }
        return;
      }
      $('#moversTitle').textContent = 'ABC Program Growth Compared to LY';
      $('#moversPill').textContent = 'Click a program to see its top 3 suppliers & items ›';
      $('#moversPill').hidden = false;
      crumb.hidden = false;
      crumb.innerHTML = '<button type="button" class="crumb__back" data-act="back">← Back</button>' +
        '<button type="button" class="crumb__link" data-act="back">All Business Units</button>' +
        '<span class="crumb__sep" aria-hidden="true">›</span><span class="crumb__here">' + esc(drillBu) + '</span>';
      var hl = focusHighlight && focusHighlight.view === v && focusHighlight.chart === 'programs' && focusHighlight.bu === drillBu ? focusHighlight : null;
      $('#moversNote').innerHTML = growthNote(v.range) + ' · programs in <b>' + esc(drillBu) + '</b>' + (hl
        ? '<span class="att-note"><b>' + esc(hl.note) + '</b><button type="button" class="att-note__clear" data-act="clear-highlight">Clear ✕</button></span>' : '');
      renderGrowthBars({
        highlight: hl ? function (r) { return !!hl.keys[r.category]; } : null,
        box: $('#movers'), joined: v.programsByBu[drillBu] || [],
        ariaLabel: 'Program retail dollars sold vs last year in ' + drillBu, fitH: 440,
        label: programDisplayName, noun: 'programs',
        drillCue: 'Top 3 ›',
        tipExtra: v.programPartnerCoByBu ? function (r) {
          var counts = v.programPartnerCoByBu[drillBu];
          if (counts && counts[r.category]) {
            return '<div class="tip__core">' + flagTipCounts(FLAGS.partnerco, counts[r.category]) + '</div>';
          }
          var unavailable = v.programPartnerCoErrors && v.programPartnerCoErrors[drillBu];
          return '<div class="tip__core"><span class="tip__label">PartnerCo vs Non-PartnerCo item count</span>' +
            (unavailable ? 'Item counts are unavailable for this program.' : 'Loading item counts…') + '</div>';
        } : null,
        onPick: function (r) {
          return { run: function () { drillProgram = r.category; hideTip(); renderMovers(v); },
            hint: 'Click to see the top three suppliers and items for ' + programDisplayName(r.category) };
        }
      }, v.range);
      return;
    }

    $('#moversTitle').textContent = 'ABC Business Unit Growth Compared to LY';
    $('#moversPill').hidden = !hasPrograms;
    crumb.hidden = true;
    $('#moversNote').innerHTML = growthNote(v.range) + (hasPrograms
      ? ''
      : v.programsLoading ? ' · loading program breakdown…'
        : ' · program breakdown unavailable (column “' + esc(FIELDS.program) + '” not found)');
    renderGrowthBars({
      box: $('#movers'), joined: v.businessUnits, noun: 'business units', ariaLabel: 'ABC business unit retail dollars sold vs last year',
      fitH: 440,
      drillCue: hasPrograms ? 'Programs ›' : null,
      tipExtra: v.partnerco ? function (r) {
        return '<div class="tip__core">' + flagTipCounts(FLAGS.partnerco, v.partnerco.byBu[r.category]) + '</div>';
      } : null,
      onPick: hasPrograms ? function (r) {
        var count = (v.programsByBu[r.category] || []).length;
        return { run: function () { drillBu = r.category; hideTip(); renderMovers(v); },
          hint: 'Click to see the ' + count + ' program' + (count === 1 ? '' : 's') + ' in this business unit' };
      } : null
    }, v.range);
  }
  $('#moversCrumb').addEventListener('click', function (e) {
    var action = e.target.closest('[data-act]');
    if (!action || !view) return;
    if (action.dataset.act === 'programs') drillProgram = null;
    else if (action.dataset.act === 'back') {
      drillProgram = null; drillBu = null;
      if (focusHighlight && focusHighlight.chart === 'programs') focusHighlight = null;
    }
    else return;
    renderMovers(view);
  });
  $('#moversNote').addEventListener('click', function (e) {
    if (!e.target.closest('[data-act="clear-highlight"]') || !view) return;
    focusHighlight = null;
    renderMovers(view);
  });
  $('#movers').addEventListener('click', function (e) {
    if (!e.target.closest('[data-act="retry-program"]') || !view || drillProgram === null) return;
    var key = programDetailsKey(drillBu, drillProgram);
    if (view.programDetailsErrors) delete view.programDetailsErrors[key];
    renderMovers(view);
  });

  var RANK_EXPLAIN = {
    retail: {
      steps: [
        ['Sum retail $ sold', 'Add up retail $ sold for every supplier, brand, & item in the selected time frame.'],
        ['Rank highest first', '#1 sold the most. This view shows {range}.'],
        ['Check against last year', 'The red tick is last year retail $ for the same days. ▲▼ shows places gained or lost vs LY rank.']
      ]
    },
    growth: {
      steps: [
        ['Start with the top sellers', 'Take the top 20 by retail dollars sold.'],
        ['Drop anything new', 'Rows with $0 in retail sales last year are left out of this ranking.'],
        ['Sort by growth', '#1 is the supplier, brand or item whose retail sales grew the most compared with its own sales last year.']
      ]
    },
    margin: {
      steps: [
        ['Work out margin dollars', 'Retail dollars sold minus cost dollars sold, for the selected time frame.'],
        ['Rank highest first', '#1 kept the most margin. This view shows {range}.'],
        ['Read the margin % tag', 'How much of every retail dollar is kept. The pill is margin $ change vs LY.']
      ]
    }
  };

  function renderExplain() {
    var e = RANK_EXPLAIN[state.rankMode], range = state.order === 'next' ? 'ranks 11–20' : 'the top 10';
    $('#rankExplain').innerHTML =
      '<ol class="explain__steps">' + e.steps.map(function (s, i) {
        return '<li><span class="explain__n">' + (i + 1) + '</span><span><b>' + esc(s[0]) + '</b>' +
          esc(s[1].replace('{range}', range)) + '</span></li>';
      }).join('') + '</ol>';
  }

  function renderLeaderboards(v) {
    var mode = state.rankMode, next = state.order === 'next';
    $('#boardNote').textContent = (next ? 'Ranks 11–20' : 'Top 10') +
      ' · bar = TY, red tick = LY, $ under the bar = over / under LY · click a row to filter the dashboard';
    renderExplain();
    document.querySelectorAll('.board').forEach(function (box) {
      if (v.boards[box.dataset.dim]) renderBoard(v.boards[box.dataset.dim], box, mode, next);
    });
    if (focusHighlight && focusHighlight.view === v && focusHighlight.chart === 'board') {
      $('#boardNote').insertAdjacentHTML('beforeend', ' <span class="att-note"><b>' + esc(focusHighlight.note) +
        '</b><button type="button" class="att-note__clear" data-act="clear-highlight">Clear ✕</button></span>');
    }
  }
  $('#boardNote').addEventListener('click', function (e) {
    if (!e.target.closest('[data-act="clear-highlight"]') || !view) return;
    focusHighlight = null;
    renderLeaderboards(view);
  });

  function lbLabelHtml(r) {
    var m = /^(\d[\d -]*\d) – (.+)$/.exec(r.label);
    if (!m) return esc(r.label);
    return '<span class="lb__upc">' + esc(m[1]) + '</span> ' + esc(m[2]);
  }
  function lbGapHtml(ty, ly, hadLy) {
    if (!hadLy) return '<span class="lb__gap is-ahead">New · no LY sales</span>';
    var d = ty - ly;
    if (Math.round(d) === 0) return '<span class="lb__gap">Even with LY</span>';
    return d > 0 ? '<span class="lb__gap is-ahead">▲ ' + esc(moneyWhole(d)) + ' over LY</span>'
      : '<span class="lb__gap is-behind">▼ ' + esc(moneyWhole(-d)) + ' under LY</span>';
  }
  function renderBoard(rows, box, mode, next) {
    var dim = box.dataset.dim, byGrowth = mode === 'growth', byMargin = mode === 'margin';
    var hlb = focusHighlight && focusHighlight.view === view && focusHighlight.chart === 'board' && focusHighlight.dim === dim ? focusHighlight : null;
    var val = byMargin ? margin : function (t) { return t.retail; };
    var fmt = money;
    var change = function (r) {
      if (!byMargin) return r.ly.retail > 0 ? r.ty.retail / r.ly.retail - 1 : NaN;
      var ly = margin(r.ly);
      return ly > 0 ? margin(r.ty) / ly - 1 : NaN;
    };
    var pool = rows.filter(function (r) { return r.ty.retail > 0; });
    var ranked = pool.slice().sort(function (a, b) { return val(b.ty) - val(a.ty); });
    var lyRank = {};
    rows.filter(function (r) { return r.ly.retail > 0; })
      .sort(function (a, b) { return val(b.ly) - val(a.ly); })
      .forEach(function (r, i) { lyRank[r.key] = i + 1; });

    var offset = next ? BOARD_SIZE : 0;
    var shown, skipped = 0;
    if (byGrowth) {
      var top = ranked.slice(0, GROWTH_POOL);
      var byChange = top.filter(function (r) { return r.ly.retail > 0; })
        .sort(function (a, b) { return change(b) - change(a); });
      skipped = top.length - byChange.length;
      shown = byChange.slice(offset, offset + BOARD_SIZE);
    } else {
      shown = ranked.slice(offset, offset + BOARD_SIZE);
    }
    var max = Math.max.apply(null, shown.map(function (r) { return Math.max(val(r.ty), val(r.ly)); }).concat([1]));
    var barPct = function (x) { return (Math.max(0, Math.min(x / max, 1)) * 100).toFixed(1); };
    var focused = state.focus && state.focus.dim === dim ? state.focus.key : null;
    var poolTotal = pool.reduce(function (s, r) { return s + val(r.ty); }, 0); 

    var list = box.querySelector('[data-list]');
    list.innerHTML = '';
    if (!shown.length) {
      list.innerHTML = '<li class="empty">' + (next ? 'Fewer than 11 to rank.' : 'Nothing to rank for these filters.') + '</li>';
    }
    shown.forEach(function (r, i) {
      var rank = offset + i + 1, prev = lyRank[r.key], g = change(r);
      var move = '';
      if (!byGrowth) {
        move = prev == null ? '<span class="move move--new">new</span>'
          : prev === rank ? '<span class="move move--flat" title="Same rank as LY">–</span>'
          : prev > rank ? '<span class="move move--up" title="LY rank ' + prev + '">▲' + (prev - rank) + '</span>'
          : '<span class="move move--down" title="LY rank ' + prev + '">▼' + (rank - prev) + '</span>';
      }
      var tag = byMargin ? '<span class="lb__tag" title="Margin %">' + pct(marginPct(r.ty)) + '</span>' : '';
      var li = document.createElement('li');
      li.className = 'lb' + (rank <= 3 ? ' is-podium' : '') + (rank === 1 ? ' is-first' : '') +
        (focused === r.key ? ' is-sel' : focused ? ' is-dim' : '') +
        (hlb ? (r.key === hlb.key ? ' is-attention' : ' is-muted') : '');   
      li.dataset.key = r.key;
      li.tabIndex = 0;
      li.title = r.label;
      li.innerHTML =
        '<span class="lb__rank">' + rank + '</span>' +
        '<span class="lb__name"><span class="lb__text">' + lbLabelHtml(r) + '</span>' + tag + move + '</span>' +
        '<span class="lb__val">' + fmt(val(r.ty)) + '<small>LY ' + fmt(val(r.ly)) + '</small></span>' +
        '<span class="lb__pill">' + deltaPill(g) + '</span>' +
        '<span class="lb__bar"><i class="lb__ty" style="width:' + barPct(val(r.ty)) + '%"></i>' +
        '<i class="lb__ly" style="left:' + barPct(val(r.ly)) + '%"></i></span>' +
        lbGapHtml(val(r.ty), val(r.ly), r.ly.retail > 0);
      var pick = function () {
        setShared({ focus: focused === r.key ? null : { dim: dim, key: r.key, label: r.label } });
      };
      li.addEventListener('click', pick);
      li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      li.addEventListener('mousemove', function (e) {
        var rg = currentRange();
        var retailG = r.ly.retail > 0 ? r.ty.retail / r.ly.retail - 1 : NaN;
        var valRank = ranked.indexOf(r) + 1; 
        var what = byMargin ? 'margin $' : 'retail $';
        var shareTot = poolTotal ? val(r.ty) / poolTotal : NaN;
        var moveTxt = !prev ? '<b>New</b> to the ranking this year'
          : prev === valRank ? 'Same rank as LY (#' + prev + ')'
          : '<span class="' + (prev > valRank ? 'up' : 'down') + '"><b>' + (prev > valRank ? 'Up ' : 'Down ') +
            Math.abs(prev - valRank) + ' spot' + (Math.abs(prev - valRank) === 1 ? '' : 's') + '</b></span> vs LY (was #' + prev + ')';
        var insight = (byGrowth ? '<b>' + ordinal(rank) + ' fastest growing</b> · ' : '') +
          '<b>' + pct(shareTot, 1) + '</b> of total ' + what + ' · ' + moveTxt;
        var marginPctRow = ['Margin %', pct(marginPct(r.ty), 1), pct(marginPct(r.ly), 1), ptsChange(marginPct(r.ty), marginPct(r.ly))];
        var retailRow = ['Retail $', money(r.ty.retail), money(r.ly.retail),
          r.ly.retail > 0 ? pctChange(retailG) : changeCell('new', NaN)];
        showTip(tipCard({
          title: '#' + rank + ' ' + r.label,
          sub: (byMargin ? 'Margin $' : 'POS retail $') + ' · ' + span(rg.from, rg.to) + ' vs ' + span(rg.lyFrom, rg.lyTo),
          value: moneyExact(val(r.ty)),
          change: moneyChip(val(r.ty) - val(r.ly), g),
          insight: insight,
          headers: ['TY', 'LY', 'Change'],
          rows: byMargin ? [['Margin $', money(margin(r.ty)), money(margin(r.ly)), pctChange(g)], marginPctRow, retailRow]
            : [retailRow, marginPctRow],
          action: (focused === r.key ? 'Click to clear this filter' : 'Click to filter the dashboard to this ' + DIM_LABELS[dim].toLowerCase())
        }), e);
      });
      li.addEventListener('mouseleave', hideTip);
      list.appendChild(li);
    });

    var foot;
    if (byGrowth) {
      foot = 'Top ' + GROWTH_POOL + ' by retail $, sorted by growth' + (next ? ' · growth ranks 11–20' : '');
      if (skipped) foot += ' · ' + skipped + ' left out (LY retail $0)';
    } else {
      var part = shown.reduce(function (s, r) { return s + val(r.ty); }, 0);
      var all = pool.reduce(function (s, r) { return s + val(r.ty); }, 0);
      foot = (next ? 'Ranks 11–20' : 'Top 10') + ' = ' + pct(all ? part / all : 0) + ' of total' + (byMargin ? ' margin' : ' retail $');
      if (byMargin) {
        var tot = pool.reduce(function (t, r) { t.retail += r.ty.retail; t.cost += r.ty.cost; return t; }, { retail: 0, cost: 0 });
        foot += ' · margin ' + pct(marginPct(tot));
      }
    }
    box.querySelector('[data-foot]').textContent = foot;
  }
  var SECTION_FILTERS = {
    rankMode: ['rankMode', 'rank', 'board'], order: ['order', 'order', 'board'],
    dailyMeasure: ['dailyMeasure', 'measure', 'daily'],
    dailyGrain: ['dailyGrain', 'grain', 'daily']
  };
  function syncSectionFilters() {
    renderExplain();
    Object.keys(SECTION_FILTERS).forEach(function (id) {
      var cfg = SECTION_FILTERS[id];
      document.querySelectorAll('#' + id + ' button').forEach(function (b) {
        b.setAttribute('aria-checked', String(b.dataset[cfg[1]] === state[cfg[0]]));
      });
    });
  }

  var memberDrill = null;
  var memberSectionActive = false;
  function memberPercentLabels(rows, total, digits) {
    digits = digits == null ? 1 : digits;
    var units = Math.pow(10, digits);
    var parts = rows.map(function (row, index) {
      var exact = total ? row.retail / total * 100 * units : 0;
      var whole = Math.floor(exact);
      return { index: index, whole: whole, remainder: exact - whole };
    });
    var target = total ? Math.round(rows.reduce(function (sum, row) { return sum + row.retail; }, 0) / total * 100 * units) : 0;
    var assigned = parts.reduce(function (sum, part) { return sum + part.whole; }, 0);
    parts.slice().sort(function (a, b) { return b.remainder - a.remainder; })
      .slice(0, Math.max(0, target - assigned)).forEach(function (part) { parts[part.index].whole += 1; });
    return parts.map(function (part) { return (part.whole / units).toFixed(digits) + '%'; });
  }
  function memberBarHtml(meterHtml, ty, ly) {
    var gap = '';
    if (ly !== null && ly !== undefined) {
      var d = ty - ly;
      gap = !ly ? '<span class="member-row__gap is-ahead">New · no LY sales</span>'
        : d >= 0 ? '<span class="member-row__gap is-ahead">▲ ' + esc(moneyWhole(d)) + ' over LY (' + esc(moneyWhole(ly)) + ')</span>'
        : '<span class="member-row__gap is-behind">' + esc(moneyWhole(-d)) + ' needed to reach LY (' + esc(moneyWhole(ly)) + ')</span>';
    }
    return '<span class="member-row__bar">' + meterHtml + gap + '</span>';
  }
  function renderMembers(v) {
    var chart = $('#memberChart');
    if (v.members === undefined) {
      $('#memberRetailTotal').textContent = 'Loading…';
      chart.innerHTML = '<p class="member-loading" role="status">Member sales load as you reach this section…</p>';
      return;
    }
    if (v.members === null) {
      $('#memberRetailTotal').textContent = 'Unavailable';
      chart.innerHTML = '<p class="empty member-error" role="alert">Member POS retail is unavailable. <button type="button" class="member-retry">Retry</button></p>';
      chart.querySelector('.member-retry').addEventListener('click', function () {
        v.members = undefined;
        renderMembers(v);
        loadMembers(v);
      });
      return;
    }
    var members = v.members.map(function (r) {
      return {
        name: r.member,
        retail: r.byPartnerCo.PartnerCo + r.byPartnerCo['Non-PartnerCo'],
        partnercoRetail: r.byPartnerCo.PartnerCo,
        byPartnerCo: r.byPartnerCo
      };
    }).filter(function (m) { return m.retail > 0; }).sort(function (a, b) { return b.retail - a.retail; });
    var total = members.reduce(function (sum, m) { return sum + m.retail; }, 0);
    var range = v.range || currentRange();
    $('#memberSectionNote').textContent = 'Overview includes all items · member drill-down includes PartnerCo items only · ' + TF_LABELS[state.tf] + ' (' + span(range.from, range.to) + ')';

    if (memberDrill) {
      $('#memberOverviewTools').hidden = true;
      var selected = members.filter(function (m) { return m.name === memberDrill; })[0];
      if (!selected) { memberDrill = null; renderMembers(v); return; }
      $('#memberVizTitle').textContent = 'PartnerCo program mix · ' + memberLabel(selected.name);
      $('#memberSectionNote').textContent += ' · PartnerCo items are items with an ABC Item ID; all other items are left out. ' +
        'The % is each program’s share of this member’s PartnerCo POS retail. Bar = TY $, red tick = LY $.';
      $('#memberVizNote').textContent = 'PartnerCo items only';
      $('#memberDrillTotal').textContent = moneyWhole(selected.partnercoRetail);
      $('#memberDrillTotalLabel').textContent = 'Member PartnerCo POS retail';
      $('#memberDrillShare').textContent = pct(selected.partnercoRetail / selected.retail);
      $('#memberDrillShare').title = moneyWhole(selected.partnercoRetail) + ' of ' + moneyWhole(selected.retail) + ' all-items POS retail';
      $('#memberDrillTools').hidden = false;
      $('#memberDrillPill').hidden = true;

      var cache = v.memberPrograms || (v.memberPrograms = {});
      if (cache[memberDrill]) {
        var programGroups = {};
        cache[memberDrill].forEach(function (row) {
          var key = row.program || row.key;
          var program = programGroups[key] || (programGroups[key] = {
            key: key, label: key, retail: 0, byPartnerCo: { 'PartnerCo': 0, 'Non-PartnerCo': 0 }
          });
          var group = row.partnerco === 'PartnerCo' ? 'PartnerCo' : 'Non-PartnerCo';
          program.byPartnerCo[group] += row.retail;
          program.retail += row.retail;
        });
        var programs = Object.keys(programGroups).map(function (key) {
          var program = programGroups[key];
          program.retail = program.byPartnerCo.PartnerCo;
          return program;
        }).filter(function (program) { return program.retail > 0; }).sort(function (a, b) { return b.retail - a.retail; });
        if (!programs.length) {
          chart.innerHTML = '<p class="empty">No program sales were found for this member in the selected time frame.</p>';
          return;
        }
        var programShares = memberPercentLabels(programs, selected.partnercoRetail, 3);
        var lyRows = v.memberProgramsLy && v.memberProgramsLy[memberDrill], lyByProgram = null, lyTotal = 0;
        if (lyRows) {
          lyByProgram = {};
          lyRows.forEach(function (row) {
            if (row.partnerco !== 'PartnerCo') return;
            var key = row.program || row.key;
            lyByProgram[key] = (lyByProgram[key] || 0) + row.retail;
            lyTotal += row.retail;
          });
        }
        var programMax = Math.max.apply(null, programs.map(function (p) {
          return Math.max(p.retail, lyByProgram ? lyByProgram[p.key] || 0 : 0);
        }).concat([1]));
        var hlp = focusHighlight && focusHighlight.view === v && focusHighlight.chart === 'memberPrograms' && focusHighlight.member === memberDrill ? focusHighlight : null;
        var shownHot = hlp ? programs.filter(function (p) { return hlp.keys[p.key]; }).length : 0;
        var totalHot = hlp ? Object.keys(hlp.keys).length : 0;
        var rows = programs.map(function (program, i) {
          var att = hlp ? (hlp.keys[program.key] ? ' is-attention' : ' is-muted') : '';
          var lyShare = lyByProgram && lyTotal ? (lyByProgram[program.key] || 0) / lyTotal : null;
          var lyDollars = lyByProgram ? lyByProgram[program.key] || 0 : null;
          return '<div class="member-row member-row--program' + att + '"' +
            (lyShare !== null ? ' title="LY share of member PartnerCo sales: ' + esc(pct(lyShare, 1)) + ' (' + esc(moneyWhole(lyByProgram[program.key] || 0)) + ')"' : '') + '>' +
            '<span class="member-row__rank">' + ('0' + (i + 1)).slice(-2) + '</span>' +
            '<span class="member-row__name">' + esc(program.label || program.program || program.key) + '</span>' +
            memberBarHtml('<span class="member-row__meter" aria-hidden="true"><i style="width:' + Math.min(100, Math.max(0, program.retail / programMax * 100)) + '%"></i>' +
              (lyDollars !== null ? '<span class="member-row__ly" style="left:' + Math.min(100, Math.max(0, lyDollars / programMax * 100)) + '%"></span>' : '') + '</span>',
              program.retail, lyDollars) +
            '<b class="member-row__share">' + programShares[i] + '</b>' +
            '<span class="member-row__sales">' + moneyWhole(program.retail) + '</span>' +
          '</div>';
        }).join('');
        chart.innerHTML = (hlp ? focusNoteHtml(hlp.note + (shownHot < totalHot
            ? ' · ' + shownHot + ' of ' + totalHot + ' shown here (PartnerCo items only)' : '')) : '') +
          '<div class="member-chart__legend"><span>Program</span><span>Share of member PartnerCo sales</span><span>PartnerCo POS retail</span></div>' + rows;
        return;
      }
      if (v.memberProgramErrors && v.memberProgramErrors[memberDrill]) {
        chart.innerHTML = '<p class="empty member-error" role="alert">Could not load this member’s programs. <button type="button" class="member-retry">Retry</button></p>';
        chart.querySelector('.member-retry').addEventListener('click', function () {
          delete v.memberProgramErrors[memberDrill];
          renderMembers(v);
        });
        return;
      }
      chart.innerHTML = '<p class="member-loading" role="status">Loading program sales…</p>';
      loadMemberPrograms(memberDrill, v);
      return;
    }

    $('#memberVizTitle').textContent = 'Member share of all POS retail';
    $('#memberSectionNote').textContent += ' · Bar = TY, red tick = LY · Select a member to drill into PartnerCo items only.';
    $('#memberVizNote').textContent = 'ALL ITEMS INCLUDED';
    $('#memberOverviewTools').hidden = false;
    $('#memberRetailTotal').textContent = moneyWhole(total);
    $('#memberDrillTools').hidden = true;
    $('#memberDrillPill').hidden = false;
    if (!members.length || !total) {
      chart.innerHTML = '<p class="empty">No member sales were found in the selected time frame.</p>';
      return;
    }
    var memberShares = memberPercentLabels(members, total);
    var lyByMember = null;
    if (v.membersLy) {
      lyByMember = {};
      v.membersLy.forEach(function (r) { lyByMember[r.member] = r.byPartnerCo.PartnerCo + r.byPartnerCo['Non-PartnerCo']; });
    }
    var scaleMax = Math.max.apply(null, members.map(function (m) { return Math.max(m.retail, lyByMember ? lyByMember[m.name] || 0 : 0); }).concat([1]));
    var hlm = focusHighlight && focusHighlight.view === v && focusHighlight.chart === 'members' ? focusHighlight : null;
    chart.innerHTML = (hlm ? focusNoteHtml(hlm.note) : '') +
      '<div class="member-chart__legend"><span>Member</span><span>Share of total</span><span>POS retail</span></div>' +
      members.map(function (member, i) {
        var relative = member.retail / scaleMax * 100;
        var ly = lyByMember ? lyByMember[member.name] || 0 : null;
        var att = hlm ? (hlm.keys[member.name] ? ' is-attention' : ' is-muted') : '';
        return '<button type="button" class="member-row member-row--member' + att + '" data-member="' + esc(member.name) +
          '" aria-label="View programs for ' + esc(memberLabel(member.name)) + (ly !== null ? '. LY POS retail ' + esc(moneyWhole(ly)) : '') + '"' +
          (ly !== null ? ' title="LY (same days last year): ' + esc(moneyWhole(ly)) + '"' : '') + '>' +
          '<span class="member-row__rank">' + ('0' + (i + 1)).slice(-2) + '</span>' +
          '<span class="member-row__name">' + esc(memberLabel(member.name)) + '</span>' +
          memberBarHtml('<span class="member-row__meter" aria-hidden="true"><i style="width:' + Math.min(100, Math.max(0, relative)) + '%"></i>' +
            (ly !== null ? '<span class="member-row__ly" style="left:' + Math.min(100, Math.max(0, ly / scaleMax * 100)) + '%"></span>' : '') + '</span>',
            member.retail, ly) +
          '<b class="member-row__share">' + memberShares[i] + '</b>' +
          '<span class="member-row__sales">' + moneyWhole(member.retail) + '</span>' +
        '</button>';
      }).join('');
  }

  function focusNoteHtml(note) {
    return '<div class="att-note-row"><span class="att-note"><b>' + esc(note) +
      '</b><button type="button" class="att-note__clear" data-act="clear-highlight">Clear ✕</button></span></div>';
  }
  function loadMemberPrograms(member, v) {
    var pending = v.memberProgramsPending || (v.memberProgramsPending = {});
    if (pending[member]) return;
    pending[member] = true;
    var range = v.range || currentRange();
    var filters = {
      bu: state.bu, posClass: state.posClass, posSubclass: state.posSubclass,
      member: [member], focus: state.focus
    };
    Promise.all([
      provider.query({ by: ['program', 'partnerco'], from: range.from, to: range.to, filters: filters }),
      provider.query({ by: ['program', 'partnerco'], from: range.lyFrom, to: range.lyTo, filters: filters })
        .catch(function (err) { console.warn('[Category Review] Member program LY ticks unavailable:', member, err); return null; })
    ])
      .then(function (res) {
        delete pending[member];
        if (view !== v || memberDrill !== member) return;
        v.memberPrograms = v.memberPrograms || {};
        v.memberPrograms[member] = res[0];
        v.memberProgramsLy = v.memberProgramsLy || {};
        v.memberProgramsLy[member] = res[1];
        renderMembers(v);
      })
      .catch(function (err) {
        delete pending[member];
        console.error('[Category Review] Member program query failed:', member, err);
        if (view !== v || memberDrill !== member) return;
        v.memberProgramErrors = v.memberProgramErrors || {};
        v.memberProgramErrors[member] = true;
        renderMembers(v);
      });
  }

  function loadMembers(v) {
    if (v.membersLoading || view !== v) return;
    v.membersLoading = true;
    var filters = { member: state.member, bu: state.bu, posClass: state.posClass, posSubclass: state.posSubclass, focus: state.focus };
    Promise.all([
      provider.query({ by: ['member', 'partnerco'], from: v.range.from, to: v.range.to, filters: filters }),
      provider.query({ by: ['member', 'partnerco'], from: v.range.lyFrom, to: v.range.lyTo, filters: filters })
        .catch(function (err) { console.warn('[Category Review] Member LY ticks unavailable:', err); return null; })
    ]).then(function (res) {
      if (view !== v) return;
      v.membersLoading = false;
      v.members = shapeMemberRetail(res[0]);
      v.membersLy = res[1] ? shapeMemberRetail(res[1]) : null;
      renderMembers(v);
    }).catch(function (err) {
      if (view !== v) return;
      v.membersLoading = false;
      v.members = null;
      console.error('[Category Review] Member item split unavailable:', err);
      renderMembers(v);
    });
  }
  function maybeLoadMembers(v) {
    if (memberSectionActive && v && v.members === undefined) loadMembers(v);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      memberSectionActive = entries.some(function (entry) { return entry.isIntersecting; });
      maybeLoadMembers(view);
    }, { rootMargin: '240px 0px' }).observe($('#members'));
  } else {
    memberSectionActive = true;
  }

  $('#memberChart').addEventListener('click', function (e) {
    var row = e.target.closest('.member-row--member');
    if (!row || !view) return;
    memberDrill = row.getAttribute('data-member');
    hideTip();
    renderMembers(view);
  });
  $('#memberChart').addEventListener('click', function (e) {
    if (!e.target.closest('[data-act="clear-highlight"]') || !view) return;
    focusHighlight = null;
    renderMembers(view);
  });
  $('#memberBack').addEventListener('click', function () {
    memberDrill = null;
    if (focusHighlight && focusHighlight.chart === 'memberPrograms') focusHighlight = null;
    hideTip();
    if (view) renderMembers(view);
  });
  function drawCharts() {
    if (!view) return;
    hideTip();
    renderTyLy(view);
    renderDaily(view);
    renderRegions(view);
    renderMovers(view);
    renderItemFlags(view);
  }

  var loader = (function () {
    var bar = $('.loadbar'), fill = bar.querySelector('i'), label = $('#loadPct');
    var total = 0, done = 0, active = 0, hideTimer = null;
    function paint() {
      var p = total ? Math.round(done / total * 100) : 0;
      fill.style.width = (total ? p : 4) + '%';
      bar.setAttribute('aria-valuenow', String(p));
      label.textContent = total ? 'Loading data · ' + p + '%' : 'Connecting to data…';
    }
    paint();
    return {
      start: function (n) {
        clearTimeout(hideTimer);
        if (!active) { total = 0; done = 0; }
        active += 1; total += n;
        document.body.classList.add('is-loading');
        paint();
      },
      tick: function () { done = Math.min(total, done + 1); paint(); },
      finish: function () {
        active = Math.max(0, active - 1);
        if (active) return;
        done = total; paint();
        hideTimer = setTimeout(function () { document.body.classList.remove('is-loading'); }, 450);
        if (provider === domoProvider) domoProvider.refreshMeta();
        firstLoadDone = true;
        loadCombos();
      }
    };
  })();

  var partTokens = { perf: 0, pulse: 0, boards: 0 }, loadToken = 0;
  var PART_SECTIONS = { pulse: '#pulse', boards: '#leaderboard' };
  var partNear = { perf: true, pulse: true, boards: true }, deferredParts = {};
  if ('IntersectionObserver' in window) {
    Object.keys(PART_SECTIONS).forEach(function (p) {
      partNear[p] = false;
      new IntersectionObserver(function (entries) {
        partNear[p] = entries.some(function (entry) { return entry.isIntersecting; });
        if (partNear[p] && deferredParts[p] && view) {
          delete deferredParts[p];
          var only = {}; only[p] = true;
          refresh(only);
        }
      }, { rootMargin: '400px 0px' }).observe($(PART_SECTIONS[p]));
    });
  }
  function refresh(parts) {
    parts = parts || ALL_PARTS;
    renderShared();
    syncSectionFilters();
    var mine = {}, total = 0, fetchParts = {};
    Object.keys(parts).forEach(function (p) {
      if (!parts[p]) return;
      mine[p] = ++partTokens[p];
      if (partNear[p]) { fetchParts[p] = true; total += QUERY_COUNTS[p]; delete deferredParts[p]; }
      else deferredParts[p] = true;
    });
    var current = function (p) { return mine[p] === partTokens[p]; }; 
    var load = ++loadToken;

    if (parts.perf) $('#performance').classList.add('is-stale');
    if (parts.pulse) $('#pulse').classList.add('is-stale');
    if (parts.boards) document.querySelectorAll('.board').forEach(function (b) { b.classList.add('is-stale'); });

    var v = (parts === ALL_PARTS || !view) ? { range: currentRange(), boards: {} } : view;
    if (parts === ALL_PARTS) { view = v; memberDrill = null; drillProgram = null; }
    if (parts.pulse) {
      v.pulseUnits = undefined; 
      v.pulseLy = undefined;    
      v.pulseLyToken = (v.pulseLyToken || 0) + 1;
    }
    if (parts.perf) renderHero(v); 
    if (parts.perf) {
      v.programsLoading = true;
      v.members = undefined;
      renderMembers(v);
      $('#partnercoChart').innerHTML = '<p class="member-loading" role="status">Loading PartnerCo item counts…</p>';
    }
    if (total) loader.start(total);
    fetchView({
      queryDone: function () { loader.tick(); },
      perf: function (part) {
        if (!current('perf')) return;
        for (var k in part) v[k] = part[k];
        hideTip();
        renderHero(v);
        renderTyLy(v);
        renderMovers(v);
        renderItemFlags(v);
        $('#performance').classList.remove('is-stale');
      },
      pulse: function (part) {
        if (!current('pulse')) return;
        for (var k in part) v[k] = part[k];
        hideTip();
        renderDaily(v);
        renderRegions(v);
        $('#pulse').classList.remove('is-stale');
      },
      pulseUnits: function (rows) {
        if (!current('pulse')) return;
        v.pulseUnits = rows;
        renderDaily(v);
      },
      board: function (dim, rows) {
        if (!current('boards')) return;
        v.boards[dim] = rows;
        renderLeaderboards(v);
        document.querySelector('.board[data-dim="' + dim + '"]').classList.remove('is-stale');
      }
    }, fetchParts).catch(function (err) {
      if (load !== loadToken) return;
      console.error('[Category Review] Refresh failed:', err);
      var missing = missingField(err);
      if (provider === domoProvider) domoProvider.logColumns();
    }).then(function () {
      if (total) loader.finish(); 
    });
    maybeLoadMembers(v);
  }  function setShared(patch) {
    for (var k in patch) state[k] = patch[k];
    if ('bu' in patch || 'posClass' in patch) pruneScoped();
    refresh();
  }

  $('#clearFocus').addEventListener('click', function () { setShared({ focus: null }); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (openDropdown) { openDropdown.close(); return; } 
    if (state.focus) setShared({ focus: null });
  });

  document.querySelectorAll('#dailyMeasure button').forEach(function (b) {
    if (!(DAILY_MEASURES[b.dataset.measure] || {}).calc) return;
    b.addEventListener('mousemove', function (e) { measureCalcTip(b, e); });
    b.addEventListener('focus', function () { measureCalcTip(b); });
    b.addEventListener('mouseleave', hideTip);
    b.addEventListener('blur', hideTip);
  });

  $('#dailyLy').addEventListener('click', function (e) {
    state.dailyLy = !state.dailyLy;
    e.currentTarget.setAttribute('aria-pressed', String(state.dailyLy));
    renderPulseNote();
    if (!view) return;
    hideTip();
    renderDaily(view);
  });

  Object.keys(SECTION_FILTERS).forEach(function (id) {
    var cfg = SECTION_FILTERS[id];
    $('#' + id).addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.getAttribute('aria-disabled') === 'true') return;
      state[cfg[0]] = b.dataset[cfg[1]];
      syncSectionFilters();
      if (!view) return;
      hideTip();
      if (cfg[2] === 'daily') { renderDaily(view); measureCalcTip(b, e); } 
      else renderLeaderboards(view);    });
  });

  var filterbar = $('#filterbar'), sentinel = $('#sentinel'), progress = $('#progress');
  var jumpLinks = Array.prototype.slice.call(document.querySelectorAll('#jump a'));
  function onScroll() {
    filterbar.classList.toggle('is-stuck', sentinel.getBoundingClientRect().top < 0);
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    progress.style.width = (max > 0 ? Math.min(100, window.scrollY / max * 100) : 0) + '%';
    var memberBounds = $('#members').getBoundingClientRect();
    if (memberBounds.top <= window.innerHeight + 240 && memberBounds.bottom >= -240) {
      memberSectionActive = true;
      maybeLoadMembers(view);
    }

    var barBottom = filterbar.getBoundingClientRect().bottom + 24, current = null;
    jumpLinks.forEach(function (a) {
      var s = document.querySelector(a.getAttribute('href'));
      if (s && s.getBoundingClientRect().top <= barBottom) current = a;
    });
    if (window.innerHeight + window.scrollY >= doc.scrollHeight - 4) current = jumpLinks[jumpLinks.length - 1];
    jumpLinks.forEach(function (a) { a.classList.toggle('is-active', a === current); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  $('#toTop').addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0 }); });

  if (!calmMotion && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('fx');
    var fxSeen = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        fxSeen.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.dash .section__head, .dash .panel, .dash .explain').forEach(function (el) {
      var row = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList.contains('panel'); });
      var i = row.indexOf(el);
      if (i > 0) el.style.setProperty('--fx-delay', (i * 110) + 'ms');
      el.classList.add('fx-item');
      fxSeen.observe(el);
    });
    window.addEventListener('beforeprint', function () {
      document.querySelectorAll('.fx-item').forEach(function (el) { el.classList.add('is-in'); });
    });
  }

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(drawCharts, 120);
  });

  function isMobileView() { return document.documentElement.classList.contains('view-mobile'); }
  window.addEventListener('pageviewchange', function () {
    drawCharts(); 
    onScroll();
  });

  window.addEventListener('pagetab', function (e) {
    hideTip();
    if (e.detail !== 'overview') return;
    drawCharts();
    onScroll();
  });

  document.addEventListener('touchstart', function (e) {
    if (!tip.hidden && !tip.contains(e.target)) hideTip();
  }, { passive: true });
  var fab = $('#toTopFab');
  fab.addEventListener('click', function (e) { e.preventDefault(); hideTip(); window.scrollTo({ top: 0 }); });
  window.addEventListener('scroll', function () {
    fab.classList.toggle('is-on', window.scrollY > filterbar.offsetTop + filterbar.offsetHeight);
  }, { passive: true });

  function start(p, m) {
    provider = p;
    meta = m;
    refresh();
    onScroll();
  }
  function insideDomo() { return typeof domo !== 'undefined' && !!domo.get && location.protocol !== 'file:'; }


  domoProvider.init(function (fresher) {
    meta = fresher;
    refresh();
  }, function (withLists) {
    meta = withLists;
    renderShared();
    loadCombos();
  })
    .then(function (m) { start(domoProvider, m); })
    .catch(function (err) {
      if (insideDomo()) {
        console.error('[Category Review] Could not start with live data:', err);
        domoProvider.logColumns();
        var missing = missingField(err);
        loader.finish();
        showLoadError(missing ? 'The column "' + missing + '" was not found in ' + DATASET + '. Check the column names at the top of app.js (the console lists the real ones).'
          : 'Live data could not be loaded. The browser console has the details.');
        return;
      }
      console.warn('[Category Review] Domo not available, using sample data:', err && err.message ? err.message : err);
      sampleProvider.init().then(function (m) { start(sampleProvider, m); });
    });

  function showLoadError(message) {
    var main = document.querySelector('.dash');
    main.innerHTML = '<section class="section"><div class="load-error" role="alert"><b>No data shown.</b> ' + esc(message) + '</div></section>';
  }
})();
