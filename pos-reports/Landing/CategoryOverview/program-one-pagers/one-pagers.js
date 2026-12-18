(function () {
  'use strict';

  var ONE_PAGER_DATASET = 'Membergapreport';
  var COL = {
    program: 'Program Name', brand: 'Brand',
    retailDollars: 'Retail Dollars',
    lineType: 'Line Type',
    memberType: 'Member Type',
    summaryType: 'Summary Type',
    invoiceDate: 'Invoice Date',
    coreItemCount: 'Core Item Count',
    member: 'Member Name',
    coreItem: 'Core Item',
    itemId: 'Single ABC Item ID',
    compStores: 'Comp Store Count',
    newStores: 'New Store Count'
  };
  var PURCHASE_YEAR = 2026;
  var PURCHASE_WEEKS = 52;
  function q(col) { return '`' + col + '`'; }
  function sqlStr(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }
  function sql(text, dataset) {
    return domo.post('/sql/v1/' + (dataset || ONE_PAGER_DATASET), text, { contentType: 'text/plain' }).then(function (res) {
      return Array.isArray(res) ? res : (res && res.rows) || [];
    });
  }
  var MEMBER_WEEKS = 53;
  function lastWeeksSql(weeks) {
    var d = new Date(), iso = function (x) { return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); };
    var from = new Date(d.getFullYear(), d.getMonth(), d.getDate() - weeks * 7);
    return q(COL.invoiceDate) + " >= '" + iso(from) + "' AND " + q(COL.invoiceDate) + " <= '" + iso(d) + "'";
  }
  function matchSql(p) { return q(COL.program) + ' = ' + sqlStr(p.program) + ' AND ' + q(COL.brand) + ' = ' + sqlStr(p.brand); }
  var CATALOG_DATASET = 'Internalcatalogsumodev';
  var ITEM_DATASET = 'programonepageritemdata';

  var OP_KPIS = [
    { key: 'purchases', label: 'Total Membership Purchases L' + PURCHASE_WEEKS + 'W', icon: 'icon-tractor' },
    { key: 'grossMargin', label: 'AVG Gross Margin Potential', icon: 'icon-corn' },
    { key: 'memberParticipation', label: 'Number of Participating Members', icon: 'icon-cow' },
    { key: 'memberShare', label: '% of Participating Members', icon: 'icon-windmill' }
  ];

  function art(name, cls) {
    return '<img class="' + cls + '" src="program-one-pagers/assets/farm/' + name + '.png" alt="" aria-hidden="true" />';
  }
  var GINGHAM_RULE = '<div class="op-gingham" aria-hidden="true"></div>';

  var SCENE_WIDE = 'program-one-pagers/assets/header/barn-panorama.jpg';
  var SCENE_NARROW = 'program-one-pagers/assets/header/barn-photo.jpg';
  function farmScene() {
    return '<div class="op-scene" aria-hidden="true">' +
      '<img class="op-scene__photo" src="' + SCENE_WIDE + '" alt="" />' +
    '</div>';
  }
  function ropeWord(text) {
    return String(text).toUpperCase().split('').map(function (ch) {
      if (ch >= 'A' && ch <= 'Z') return '<img class="op-rope__letter" src="program-one-pagers/assets/rope/' + ch + '.png" alt="" />';
      return '<span class="op-rope__sym">' + esc(ch) + '</span>';
    }).join('');
  }
  function ropeWords(text) {
    return String(text).trim().split(/\s+/).map(function (w) { return '<span class="op-rope__word">' + ropeWord(w) + '</span>'; }).join('');
  }

  function iconTitle(icon, text, id) {
    return '<h3 class="op-card__title"' + (id ? ' id="' + id + '"' : '') + '>' + art(icon, 'op-card__icon') + '<span>' + esc(text) + '</span></h3>';
  }

  var $ = function (sel) { return document.querySelector(sel); };
  var calmMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var wholeFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 });
  function money(v) { return wholeFmt.format(v); }
  var exactFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function isMobileView() { return document.documentElement.classList.contains('view-mobile'); }
  function insideDomo() { return typeof domo !== 'undefined' && !!domo.get && location.protocol !== 'file:'; }
  function missingField(err) {
    var m = String(err && (err.message || err.body || err)).match(/field alias (\S+) was requested/);
    return m ? m[1] : null;
  }
  function errorText(err) {
    var missing = missingField(err);
    if (missing) return 'column alias "' + missing + '" not found (check manifest.json and republish)';
    var s = String(err && (err.message || err.statusText || err.status) || err);
    var m = s.match(/"message"\s*:\s*"([^"]+)"/);
    return (m ? m[1] : s).slice(0, 220);
  }

  function fetchProgramBrands() {
    var by = q(COL.program) + ', ' + q(COL.brand);
    var all = sql('SELECT ' + by + ' FROM ' + ONE_PAGER_DATASET + ' GROUP BY ' + by);
    var withCore = sql('SELECT ' + by + ' FROM ' + ITEM_DATASET + ' GROUP BY ' + by +
      " HAVING SUM(CASE WHEN `Core Item` = 'Yes' THEN 1 ELSE 0 END) > 0", ITEM_DATASET)
      .catch(function (err) {
        console.error('[Program One-Pagers] Core item filter unavailable, listing every program-brand:', err);
        return null;
      });
    return Promise.all([all, withCore]).then(function (res) {
      var keep = null;
      if (res[1]) { keep = {}; res[1].forEach(function (r) { keep[r[0] + '\u0000' + r[1]] = true; }); }
      return res[0]
        .filter(function (r) { return !keep || keep[r[0] + '\u0000' + r[1]]; })
        .map(function (r) { return { program: r[0], brand: r[1] }; });
    });
  }
  function num(v) { return v == null || v === '' || !isFinite(+v) ? null : +v; }
  function fetchKpis(p) {
    var from = ' FROM ' + ONE_PAGER_DATASET + ' WHERE ';
    var purchases = sql("SELECT SUM(CASE WHEN `Line Type` = 'Actuals' AND `Member Type` != 'Total ABC' AND `Summary Type` = 'Item' THEN `Retail Dollars` END)" +
      from + matchSql(p) + ' AND ' + lastWeeksSql(MEMBER_WEEKS) + ' AND ' + notExcludedSql())
      .then(function (rows) { return num(rows[0] && rows[0][0]) || 0; });
    var coreItems = sql('SELECT MAX(' + q(COL.coreItemCount) + ')' + from + matchSql(p))
      .then(function (rows) { return num(rows[0] && rows[0][0]); });
    var grossMargin = sql('SELECT ' + GROSS_MARGIN_BEAST_MODE + from + matchSql(p))
      .then(function (rows) { return num(rows[0] && rows[0][0]) || 0; });
    var errors = {};
    var soft = function (pr, key, what) {
      return pr.catch(function (err) {
        console.error('[Program One-Pagers] ' + what + ' unavailable:', err);
        errors[key] = errorText(err);
        return undefined;
      });
    };
    return Promise.all([soft(purchases, 'purchases', 'Total Membership Purchases'), soft(coreItems, 'coreItems', 'Core Item Count'),
      soft(grossMargin, 'grossMargin', 'AVG Gross Margin Potential')])
      .then(function (res) { return { purchases: res[0], coreItems: res[1], grossMargin: res[2], errors: errors }; });
  }
  function fetchCoreBars(p) {
    return sql("SELECT SUM(CASE WHEN `Line Type` = 'Actuals' AND `Member Type` <> 'Total ABC' AND `Summary Type` = 'Item' THEN `Retail Dollars` END), " +
      "SUM(CASE WHEN `Line Type` = 'Actuals' AND `Member Type` <> 'Total ABC' AND `Core Item` = 'Yes' THEN `Retail Dollars` END)" +
      ' FROM ' + ONE_PAGER_DATASET + ' WHERE ' + matchSql(p) + ' AND ' + lastWeeksSql(MEMBER_WEEKS) + ' AND ' + notExcludedSql())
      .then(function (rows) { var r = rows[0] || []; return { total: num(r[0]) || 0, core: num(r[1]) || 0 }; });
  }
  function pieName(orderClass) { return orderClass === 'Warehouse' ? 'WH' : orderClass === 'Direct' ? 'DS' : 'Other'; }
  function fetchChannelPie(p) {
    return sql('SELECT `Order Class`, ' + MEMBER_BEAST_MODES.purchases +
      ' FROM ' + ONE_PAGER_DATASET + ' WHERE ' + matchSql(p) + ' AND ' + lastWeeksSql(MEMBER_WEEKS) + ' AND ' + notExcludedSql() +
      ' GROUP BY `Order Class`')
      .then(function (rows) {
        var by = { WH: 0, DS: 0, Other: 0 };
        rows.forEach(function (r) { by[pieName(r[0])] += num(r[1]) || 0; });
        return by;
      });
  }
  var MSRP_ACTUALS = "SUM(CASE WHEN `Line Type` = 'Actuals' AND `Summary Type` = 'Program' THEN `MSRP Retail Dollars` ELSE 0 END)";
  var GROSS_MARGIN_BEAST_MODE = 'CASE WHEN ' + MSRP_ACTUALS + ' = 0 THEN 0 ' +
    'ELSE (' + MSRP_ACTUALS + " - SUM(CASE WHEN `Line Type` = 'Actuals' AND `Summary Type` = 'Program' THEN `Member Cost` ELSE 0 END)) " +
    '/ ' + MSRP_ACTUALS + ' END';

  var MEMBER_BEAST_MODES = {
    purchases: "SUM(CASE WHEN `Line Type` = 'Actuals' AND `Member Type` <> 'Total ABC' AND `Summary Type` = 'Item' THEN `Retail Dollars` END)",
    stores: "AVG(CASE WHEN `Member Type` <> 'Total ABC' THEN `Comp Store Count` END)",
    coreCarried: "COUNT(DISTINCT CASE WHEN `Line Type` = 'Opportunity' AND `Member Type` <> 'Total ABC' AND `Summary Type` = 'Item' AND `Core Item` = 'Yes' AND `Retail Dollars` = 0 THEN `Gap Report Item Number` END)",
    coreTotal: "COUNT(DISTINCT CASE WHEN `Line Type` = 'Opportunity' AND `Member Type` <> 'Total ABC' AND `Summary Type` = 'Item' AND `Core Item` = 'Yes' THEN `Gap Report Item Number` END)"
  };
  var MEMBER_SHARE_OF = 24;
  var EXCLUDED_MEMBERS = ["Member O", 'Member S', 'Member K',
    "Member H", 'Member AB'];
  var EXCLUDED_MEMBER_PATTERNS = [
    'member o%',
    'member s%',
    'member k%',
    'member h%',
    'member ab%'
  ];
  var EXCLUDED_MEMBER_RES = EXCLUDED_MEMBER_PATTERNS.map(function (p) {
    var body = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.');
    return new RegExp('^' + body + '$', 'i');
  });
  function isExcludedMember(name) {
    var n = String(name == null ? '' : name).trim();
    return EXCLUDED_MEMBER_RES.some(function (re) { return re.test(n); });
  }
  function notExcludedSql() {
    if (!EXCLUDED_MEMBER_PATTERNS.length) return '1 = 1';
    var name = 'LOWER(COALESCE(' + q(COL.member) + ", ''))";
    return EXCLUDED_MEMBER_PATTERNS.map(function (x) { return name + ' NOT LIKE ' + sqlStr(x); }).join(' AND ');
  }
  function fetchMembers(p) {
    var B = MEMBER_BEAST_MODES;
    return sql('SELECT ' + q(COL.member) + ', ' + [B.purchases, B.stores, B.coreCarried, B.coreTotal].join(', ') +
      ' FROM ' + ONE_PAGER_DATASET + ' WHERE ' + matchSql(p) + ' AND ' + lastWeeksSql(MEMBER_WEEKS) +
      ' AND ' + notExcludedSql() +
      ' AND ' + q(COL.memberType) + " <> 'Total ABC' GROUP BY " + q(COL.member)).then(function (rows) {
      return rows.map(function (r) {
        var purchases = num(r[1]), stores = num(r[2]);
        return {
          member: r[0] == null || String(r[0]).trim() === '' ? 'Unknown member' : String(r[0]).trim(),
          purchases: purchases, stores: stores,
          perStore: purchases != null && stores ? purchases / stores : null,
          coreCarried: num(r[3]) || 0, coreTotal: num(r[4]) || 0
        };
      }).filter(function (m) { return !isExcludedMember(m.member); });
    });
  }

  var columnsLogged = {};
  function logColumns(dataset) {
    if (columnsLogged[dataset]) return;
    columnsLogged[dataset] = true;
    domo.get('/data/v1/' + dataset + '?limit=1').then(function (rows) {
      var cols = rows && rows[0] ? Object.keys(rows[0]) : [];
      console.warn('[Program One-Pagers] Columns available in ' + dataset + ' (use these names at the top of program-one-pagers/one-pagers.js):\n  ' + cols.join('\n  '));
    }).catch(function (e) { console.warn('[Program One-Pagers] Could not list columns of ' + dataset + ':', e); });
  }

  var SAMPLE_PROGRAMS = ['Spring Booking', 'Fall Booking', 'Co-op Advertising', 'Volume Rebate', 'New Store Opening',
    'Private Label', 'Dealer Direct', 'Market Pricing', 'Seasonal Fill-In', 'Clearance', 'Vendor Promo', 'Warehouse Deal',
    'Ranch Essentials', 'Pet & Livestock Feed', 'Lawn & Garden Days', 'Holiday Gift'];
  var SAMPLE_BRANDS = ['PureShine', 'TuffBag', 'SoftTouch', 'ServeRight', 'GuardLine', 'FreshHands', 'GlossMax', 'WrapPro',
    'BrewEase', 'SweepWell', 'DispensAll', 'PowerClean', 'ClearView', 'EcoRoll', 'ProGrip', 'SafeStep',
    'AquaFoam', 'SteelCore', 'QuickSeal', 'BrightPath', 'TidyTime', 'HeavyHaul', 'SoftLeaf', 'KleenKit'];
  function sampleHash(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }
  function sampleKpis(p) {
    var h = sampleHash(p.program + '|' + p.brand);
    return sampleMembers(p).then(function (rows) {
      return { purchases: rows.reduce(function (s, r) { return s + r.purchases; }, 0), coreItems: 4 + (h % 23), grossMargin: 0.25 + (h % 20) / 100 };
    });
  }
  var SAMPLE_MEMBERS = ['Prairie Farm Supply', 'Heartland Co-op', 'Big Sky Ranch Supply', 'Riverbend Feed & Seed',
    'Lone Star Farm Store', 'Cedar Valley Hardware', 'Northfield Outfitters', 'Sandhill Ranch & Home', 'Bluestem Supply Co.'];
  function sampleMembers(p) {
    var h = sampleHash(p.program + '|' + p.brand), core = 4 + (h % 23);
    return Promise.resolve(SAMPLE_MEMBERS.slice(0, 5 + (h % 5)).map(function (name, i) {
      var g = sampleHash(name + h), purchases = 2000 + (g % 600) * 97.5, stores = 3 + (g % 40);
      return { member: name, purchases: purchases, perStore: purchases / stores, stores: stores, coreCarried: Math.min(core, g % (core + 1)), coreTotal: core };
    }));
  }
  function sampleProgramBrands() {
    var rows = [];
    SAMPLE_PROGRAMS.forEach(function (program, i) {
      for (var k = 0; k < 3 + (i % 5); k++) rows.push({ program: program, brand: SAMPLE_BRANDS[(i * 7 + k * 5) % SAMPLE_BRANDS.length] });
    });
    return Promise.resolve(rows);
  }

  var OP_KEY = 'categoryReview.onePager';
  var opList = $('#opList'), opSearch = $('#opSearch'), opCount = $('#opCount'), opBody = $('#opBody');
  opBody.addEventListener('load', function (e) {
    var img = e.target;
    if (img.classList && img.classList.contains('op-scene__photo') && img.src.indexOf(SCENE_WIDE) > -1) img.parentNode.classList.add('op-scene--wide');
  }, true);
  opBody.addEventListener('error', function (e) {
    var img = e.target;
    if (img.classList && img.classList.contains('op-scene__photo') && img.src.indexOf(SCENE_WIDE) > -1) img.src = SCENE_NARROW;
  }, true);
  var onePagers = null, onePagersLoading = false, opSelected = null, opOpen = null;
  var usingSample = false;
  try { opSelected = localStorage.getItem(OP_KEY); } catch (e) { opSelected = null; }
  function opKey(p) { return p.program + ' – ' + p.brand; }

  function loadOnePagers() {
    if (onePagers || onePagersLoading) return;
    onePagersLoading = true;
    opList.innerHTML = '<li class="op-note">Loading programs…</li>';
    var live = insideDomo();
    usingSample = !live;
    (live ? fetchProgramBrands() : sampleProgramBrands()).then(function (rows) {
      var seen = {}, clean = function (v) { var s = v == null ? '' : String(v).trim(); return s.toLowerCase() === 'null' ? '' : s; };
      onePagers = rows.map(function (r) { return { program: clean(r.program), brand: clean(r.brand) }; })
        .filter(function (p) {
          var k = opKey(p);
          if (!p.program || !p.brand || seen[k]) return false;
          return (seen[k] = true);
        })
        .sort(function (a, b) { return a.program.localeCompare(b.program) || a.brand.localeCompare(b.brand); });
      onePagersLoading = false;
      var sel = selectedOnePager();
      if (sel) opOpen = sel.program;
      renderOnePagerList();
      renderOnePager();
      if (printRequest && sel && opKey(sel) === printRequest) printWhenReady(printRequest);
    }).catch(function (err) {
      onePagersLoading = false;
      console.error('[Program One-Pagers] Program list unavailable (' + ONE_PAGER_DATASET + ' columns "' + COL.program + '", "' + COL.brand + '"):', err);
      if (live) logColumns(ONE_PAGER_DATASET);
      var missing = missingField(err), detail = err && (err.message || err.statusText || err.status) || String(err);
      opList.innerHTML = '<li class="op-note" role="alert">Programs could not be loaded from ' + esc(ONE_PAGER_DATASET) + '. ' +
        (missing ? 'The column "' + esc(missing) + '" was not found; the browser console lists the real column names.'
          : 'Check that the ' + esc(ONE_PAGER_DATASET) + ' DataSet is connected to this card and has the columns "' +
            esc(COL.program) + '" and "' + esc(COL.brand) + '".') +
        '<br><small class="op-note__detail">Error: ' + esc(detail) + '</small></li>';
    });
  }
  function selectedOnePager() {
    return onePagers && onePagers.filter(function (x) { return opKey(x) === opSelected; })[0];
  }
  function renderOnePagerList() {
    if (!onePagers) return;
    var q = opSearch.value.trim().toLowerCase(), groups = [], byProgram = {};
    onePagers.forEach(function (p) {
      if (q && p.program.toLowerCase().indexOf(q) < 0 && p.brand.toLowerCase().indexOf(q) < 0) return;
      var g = byProgram[p.program];
      if (!g) groups.push(g = byProgram[p.program] = { program: p.program, brands: [] });
      g.brands.push(p);
    });
    var programCount = onePagers.filter(function (p, i) { return !i || onePagers[i - 1].program !== p.program; }).length;
    opCount.textContent = (q ? groups.length + ' of ' + programCount + ' programs match' : programCount + ' programs') +
      (usingSample ? ' · sample data' : '');
    opList.innerHTML = groups.length ? groups.map(function (g, i) {
      var open = !!q || g.program === opOpen, id = 'opBrands' + i;
      var holdsSelected = g.brands.some(function (p) { return opKey(p) === opSelected; });
      return '<li class="op-prog' + (holdsSelected ? ' has-selected' : '') + '">' +
        '<button type="button" class="op-prog__btn" data-program="' + esc(g.program) + '" aria-expanded="' + open + '" aria-controls="' + id + '">' +
          '<span class="op-prog__name">' + esc(g.program) + '</span>' +
          '<span class="op-prog__count">' + g.brands.length + (g.brands.length === 1 ? ' brand' : ' brands') + '</span>' +
          '<span class="op-prog__caret" aria-hidden="true">›</span>' +
        '</button>' +
        '<ul class="op-brands" id="' + id + '"' + (open ? '' : ' hidden') + '>' + g.brands.map(function (p) {
          var k = opKey(p);
          return '<li><button type="button" class="op-item" data-key="' + esc(k) + '"' + (k === opSelected ? ' aria-current="true"' : '') + '>' + esc(p.brand) + '</button></li>';
        }).join('') + '</ul></li>';
    }).join('') : '<li class="op-note">No program or brand matches “' + esc(opSearch.value.trim()) + '”.</li>';
  }

  function renderOnePager() {
    var p = selectedOnePager();
    if (!p) {
      opBody.innerHTML = '<div class="op-empty">' +
        '<div class="op-empty__art">' + art('windmill', 'op-empty__windmill') + art('barn-silo', 'op-empty__barn') + art('rooster', 'op-empty__rooster') +
          art('cow', 'op-empty__cow') + art('sheep', 'op-empty__sheep') + art('pig', 'op-empty__pig') + art('hay', 'op-empty__hay') + '</div>' +
        '<h2>Choose a one-pager</h2><p>Pick a program from the list, then one of its brands.</p>' +
        art('fence-border', 'op-fence') + '</div>';
      return;
    }
    opBody.innerHTML = '<h2 class="sr">' + esc(opKey(p)) + '</h2>' +
      '<div class="op-hero">' + farmScene() +
        '<div class="op-tools"><button type="button" class="op-print-btn" id="opPrint">' +
          '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 6V2.5h7V6M4.5 11.5h-2v-5h11v5h-2M4.5 9.5h7v4h-7z"/></svg>Print one-pager</button>' +
          '<button type="button" class="op-print-btn" id="opPresent" title="Show only the one-pager, sized to fit the screen">' +
          '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10"/></svg>Full screen</button>' +
          '<p class="op-print-note" id="opPrintNote" role="status" hidden></p></div>' +
      '</div>' +
      GINGHAM_RULE +
      '<div class="op-ids">' +
        '<div class="op-id op-id--bu">' + art('icon-tractor', 'op-id__icon') + '<div class="op-id__text"><span class="op-id__label">Business Unit</span><b class="op-id__value op-id__rope" id="opBuValue">…</b></div></div>' +
        '<div class="op-id">' + art('icon-barn', 'op-id__icon') + '<div class="op-id__text"><span class="op-id__label">Program Name</span><b class="op-id__value">' + esc(p.program) + '</b></div></div>' +
        '<div class="op-id">' + art('icon-sun', 'op-id__icon') + '<div class="op-id__text"><span class="op-id__label">Brand Name</span><b class="op-id__value">' + esc(p.brand) + '</b></div></div>' +
      '</div>' + GINGHAM_RULE +
      '<div class="op-kpis">' + OP_KPIS.map(function (k) {
        var live = KPI_LIVE[k.key];
        return '<div class="op-kpi" data-kpi="' + k.key + '">' + art(k.icon, 'op-kpi__icon') + '<span class="op-kpi__label">' + esc(k.label) + '</span>' +
          '<b class="op-kpi__value">' + (live ? '…' : '–') + '</b>' +
          '<span class="op-kpi__meta">' + esc(live ? live.meta : 'Data to be connected') + '</span></div>';
      }).join('') + '</div>' + GINGHAM_RULE +
      '<div class="op-split">' +
        '<div class="op-col op-col--left" id="opColLeft">' +
          '<article class="op-card op-card--grow">' +
            iconTitle('icon-wheat', 'Core Items vs Total Program: Total Membership') +
            '<div class="op-chart op-chart--bars" id="opCoreBars"><p class="op-chart__empty">Loading…</p></div>' +
          '</article>' +
          '<article class="op-card op-card--grow">' +
            iconTitle('icon-fence', PURCHASE_YEAR + ' Sales: Direct vs Warehouse') +
            '<div class="op-chart op-chart--pie" id="opChannelPie"><p class="op-chart__empty">Loading…</p></div>' +
          '</article>' +
          '<article class="op-card op-card--grow">' +
            iconTitle('icon-leaf', 'ABC Contact and Items Available', 'opContactTitle') +
            '<table class="op-table" aria-labelledby="opContactTitle"><tbody>' +
              CONTACT_ROWS.map(function (row) {
                return '<tr><th scope="row">' + esc(row.label) + '</th><td data-contact="' + row.key + '">…</td></tr>';
              }).join('') +
            '</tbody></table>' +
            '<p class="op-card__note op-card__note--error" id="opContactNote" hidden></p>' +
          '</article>' +
        '</div>' +
        '<div class="op-col op-col--right" id="opColRight">' +
          '<article class="op-card op-card--fill">' +
            iconTitle('icon-chicken', 'Members', 'opMembersTitle') +
            '<div class="op-mt-wrap"><table class="op-mt" aria-labelledby="opMembersTitle">' +
              '<thead><tr>' + MEMBER_COLS.map(function (c) {
                return '<th scope="col"' + (c.num ? ' class="num"' : '') + ' data-col="' + c.key + '"><button type="button">' + esc(c.label).replace(/\n/g, '<br>') + '</button></th>';
              }).join('') + '</tr></thead>' +
              '<tbody><tr><td colspan="' + MEMBER_COLS.length + '" class="op-mt__msg">Loading members…</td></tr></tbody>' +
              '<tfoot></tfoot>' +
            '</table></div>' +
            (EXCLUDED_MEMBERS.length ? '<p class="op-card__note op-members-note"><b>*Note:</b> These members are not included in this report: ' +
              esc(EXCLUDED_MEMBERS.length > 1 ? EXCLUDED_MEMBERS.slice(0, -1).join(', ') + ', & ' + EXCLUDED_MEMBERS[EXCLUDED_MEMBERS.length - 1] : EXCLUDED_MEMBERS[0]) + '.</p>' : '') +
          '</article>' +
        '</div>' +
      '</div>';
    loadKpis(p);
    loadMembers(p);
    loadCoreBars(p);
    loadChannelPie(p);
    loadContact(p);
    loadBusinessUnit(p);
  }

  var buCache = {}, buShowing = null;
  function fetchBusinessUnit(p) {
    return sql('SELECT MIN(`Business Unit`) FROM ' + ONE_PAGER_DATASET + ' WHERE ' + matchSql(p))
      .then(function (rows) { var v = rows[0] && rows[0][0]; return v == null ? '' : String(v).trim(); });
  }
  function loadBusinessUnit(p) {
    var key = opKey(p);
    buShowing = key;
    if (!buCache[key]) {
      buCache[key] = usingSample ? Promise.resolve('Farm & Ranch') : fetchBusinessUnit(p);
      buCache[key].catch(function () { delete buCache[key]; });
    }
    buCache[key].then(function (name) {
      if (buShowing !== key) return;
      var box = $('#opBuValue');
      if (box) { box.innerHTML = name ? ropeWords(name) : '–'; box.setAttribute('aria-label', name || 'No business unit'); }
    }).catch(function (err) {
      if (buShowing !== key) return;
      var box = $('#opBuValue'); if (box) box.textContent = '–';
      console.error('[Program One-Pagers] Business Unit unavailable:', err);
      if (!usingSample) logColumns(ONE_PAGER_DATASET);
    });
  }

  var CONTACT_ROWS = [
    { key: 'manager', label: 'ABC Category Manager', sql: 'MIN(`Category Manager`)', fmt: function (v) { return v; } },
    { key: 'coreItems', label: '# of Core Items in Program', sql: "SUM(CASE WHEN `Core Item` = 'Yes' THEN 1 ELSE 0 END)", fmt: function (v) { return Math.round(+v).toLocaleString('en-US'); } },
    { key: 'items', label: 'Total # of Items in Program', sql: 'COUNT(DISTINCT `ABC Item Number`)', fmt: function (v) { return Math.round(+v).toLocaleString('en-US'); } }
  ];
  function fetchContact(p) {
    return sql('SELECT ' + CONTACT_ROWS.map(function (r) { return r.sql; }).join(', ') +
      ' FROM ' + ITEM_DATASET + ' WHERE ' + matchSql(p), ITEM_DATASET)
      .then(function (rows) {
        var r = rows[0] || [], out = {};
        CONTACT_ROWS.forEach(function (c, i) { out[c.key] = r[i]; });
        return out;
      });
  }
  var contactCache = {}, contactShowing = null;
  var programItems = null;
  function loadContact(p) {
    var key = opKey(p);
    contactShowing = key;
    programItems = null;
    if (!contactCache[key]) {
      contactCache[key] = usingSample
        ? Promise.resolve({ manager: 'Sample Manager', coreItems: 4 + (sampleHash(key) % 23), items: 30 + (sampleHash(key) % 90) })
        : fetchContact(p);
      contactCache[key].catch(function () { delete contactCache[key]; });
    }
    var fill = function (fn) {
      CONTACT_ROWS.forEach(function (c) {
        var td = opBody.querySelector('[data-contact="' + c.key + '"]'); if (td) fn(td, c);
      });
    };
    var why = function (text) {
      var note = $('#opContactNote'); if (!note) return;
      note.textContent = text || '';
      note.hidden = !text;
    };
    contactCache[key].then(function (v) {
      if (contactShowing !== key) return;
      fill(function (td, c) { var x = v[c.key]; td.textContent = x == null || x === '' ? '–' : c.fmt(x); });
      programItems = v.coreItems == null || v.coreItems === '' || !isFinite(+v.coreItems) ? null : +v.coreItems;
      renderMembers();
      if ((v.manager == null || v.manager === '') && !+v.items) {
        why('No rows in ' + ITEM_DATASET + ' where Program Name = "' + p.program + '" and Brand = "' + p.brand + '". The console lists the DataSet\'s columns.');
        if (!usingSample) logColumns(ITEM_DATASET);
      } else why('');
    }).catch(function (err) {
      if (contactShowing !== key) return;
      console.error('[Program One-Pagers] ABC Contact and Items Available unavailable:', err);
      if (!usingSample) logColumns(ITEM_DATASET);
      fill(function (td) { td.textContent = '–'; });
      why('Could not load from ' + ITEM_DATASET + ': ' + errorText(err));
    });
  }

  var PIE_SLICES = [
    { key: 'WH', label: 'WH · Warehouse', cls: 'op-pie--wh' },
    { key: 'DS', label: 'DS · Direct', cls: 'op-pie--ds' },
    { key: 'Other', label: 'Other order class', cls: 'op-pie--other' }
  ];
  var pieCache = {}, pieShowing = null;
  function loadChannelPie(p) {
    var key = opKey(p);
    pieShowing = key;
    if (!pieCache[key]) {
      pieCache[key] = usingSample ? sampleKpis(p).then(function (v) { return { WH: v.purchases * 0.7, DS: v.purchases * 0.3, Other: 0 }; }) : fetchChannelPie(p);
      pieCache[key].catch(function () { delete pieCache[key]; });
    }
    pieCache[key].then(function (v) {
      if (pieShowing !== key) return;
      renderChannelPie(v);
    }).catch(function (err) {
      if (pieShowing !== key) return;
      console.error('[Program One-Pagers] Direct vs Warehouse unavailable:', err);
      var box = $('#opChannelPie');
      if (box) box.innerHTML = '<p class="op-chart__empty">Could not load: ' + esc(errorText(err)) + '</p>';
    });
  }
  function renderChannelPie(v) {
    var box = $('#opChannelPie'); if (!box) return;
    var slices = PIE_SLICES.filter(function (s) { return v[s.key] > 0; });
    var total = slices.reduce(function (t, s) { return t + v[s.key]; }, 0);
    if (!total) { box.innerHTML = '<p class="op-chart__empty">No member purchases for this program-brand.</p>'; return; }
    var pct = function (x) { return (x / total * 100).toFixed(0) + '%'; };
    var R = 60, C = 64, a0 = -Math.PI / 2;
    var paths = slices.map(function (s) {
      var frac = v[s.key] / total, tip = esc(s.label + ': ' + exactFmt.format(v[s.key]) + ' · ' + pct(v[s.key]));
      if (frac >= 0.9999) return '<circle class="' + s.cls + '" cx="' + C + '" cy="' + C + '" r="' + R + '"><title>' + tip + '</title></circle>';
      var a1 = a0 + frac * 2 * Math.PI;
      var d = 'M' + C + ' ' + C + ' L' + (C + R * Math.cos(a0)).toFixed(2) + ' ' + (C + R * Math.sin(a0)).toFixed(2) +
        ' A' + R + ' ' + R + ' 0 ' + (frac > 0.5 ? 1 : 0) + ' 1 ' + (C + R * Math.cos(a1)).toFixed(2) + ' ' + (C + R * Math.sin(a1)).toFixed(2) + ' Z';
      a0 = a1;
      return '<path class="' + s.cls + '" d="' + d + '"><title>' + tip + '</title></path>';
    }).join('');
    box.innerHTML = '<div class="op-pie">' +
      '<svg class="op-pie__svg" viewBox="0 0 128 128" role="img" aria-label="' +
        esc(slices.map(function (s) { return s.key + ' ' + pct(v[s.key]); }).join(', ')) + '">' + paths + '</svg>' +
      '<ul class="op-pie__legend">' + slices.map(function (s) {
        return '<li title="' + esc(exactFmt.format(v[s.key])) + '"><span class="op-pie__key ' + s.cls + '"></span>' +
          '<span class="op-pie__name">' + esc(s.label) + '</span>' +
          '<b class="op-pie__pct">' + pct(v[s.key]) + '</b><span class="op-pie__amt">' + money(v[s.key]) + '</span></li>';
      }).join('') + '</ul></div>';
  }

  var coreBarsCache = {}, coreBarsShowing = null;
  function loadCoreBars(p) {
    var key = opKey(p);
    coreBarsShowing = key;
    if (!coreBarsCache[key]) {
      coreBarsCache[key] = usingSample ? sampleKpis(p).then(function (v) { return { total: v.purchases, core: v.purchases * 0.6 }; }) : fetchCoreBars(p);
      coreBarsCache[key].catch(function () { delete coreBarsCache[key]; });
    }
    coreBarsCache[key].then(function (v) {
      if (coreBarsShowing !== key) return;
      renderCoreBars(v);
    }).catch(function (err) {
      if (coreBarsShowing !== key) return;
      console.error('[Program One-Pagers] Core Items vs Total Program unavailable:', err);
      var box = $('#opCoreBars');
      if (box) box.innerHTML = '<p class="op-chart__empty">Could not load: ' + esc(errorText(err)) + '</p>';
    });
  }
  function renderCoreBars(v) {
    var box = $('#opCoreBars'); if (!box) return;
    if (!v.total && !v.core) { box.innerHTML = '<p class="op-chart__empty">No member purchases for this program-brand.</p>'; return; }
    var max = Math.max(v.total, v.core);
    var bar = function (label, value, cls, extra) {
      var w = max > 0 ? Math.max(0, value) / max * 100 : 0;
      return '<div class="op-bar" title="' + esc(label + ': ' + exactFmt.format(value) + (extra ? ' · ' + extra : '')) + '">' +
        '<span class="op-bar__label">' + esc(label) + '</span>' +
        '<span class="op-bar__track"><span class="op-bar__fill ' + cls + (w > 0 ? '' : ' op-bar__fill--zero') + '" style="width:' + w.toFixed(2) + '%">' +
          '<span class="op-bar__value">' + money(value) + '</span></span></span></div>';
    };
    var share = v.total ? (v.core / v.total * 100).toFixed(0) + '% of total' : '';
    box.innerHTML = '<div class="op-bars" role="img" aria-label="' + esc('Total Program ' + money(v.total) + ', Core Items ' + money(v.core)) + '">' +
      bar('Total Program', v.total, 'op-bar__fill--total') +
      bar('Core Items', v.core, 'op-bar__fill--core', share) +
      '</div>';
  }

  function memberPerStore(r) { return r.perStore; }
  function isGapMember(r) { return r.perStore == null; }
  function corePct(r) { return r.coreTotal ? r.coreCarried / r.coreTotal : null; }
  var MEMBER_COLS = [
    { key: 'member', label: 'Member Name', val: function (r) { return r.member; } },
    { key: 'perStore', label: 'Member Purchases\nPer Store', num: true, val: memberPerStore, fmt: function (v) { return money(v); } },
    { key: 'purchases', label: 'Total\nMember Purchases', num: true, val: function (r) { return r.purchases; }, fmt: function (v) { return money(v); } },
    { key: 'stores', label: 'Active\nStore Count', num: true, val: function (r) { return r.stores; }, fmt: function (v) { return Math.round(v).toLocaleString('en-US'); } },
    { key: 'coreCarried', label: '# of Core\nItems Carried', num: true, val: function (r) { return r.coreCarried; }, fmt: function (v) {
      return Math.round(v).toLocaleString('en-US') +
        (programItems != null ? '&nbsp;<b class="op-mt__of">/&nbsp;' + Math.round(programItems).toLocaleString('en-US') + '</b>' : '');
    } },
    { key: 'corePct', label: '% of Core\nItems Carried', num: true, val: corePct, fmt: function (v) { return (v * 100).toFixed(0) + '%'; } }
  ];
  var memberCache = {}, membersShowing = null, membersRows = null;
  var memberSort = { key: 'perStore', dir: -1 };
  function loadMembers(p) {
    var key = opKey(p);
    membersShowing = key;
    membersRows = null;
    if (!memberCache[key]) {
      memberCache[key] = usingSample ? sampleMembers(p) : fetchMembers(p);
      memberCache[key].catch(function () { delete memberCache[key]; });
    }
    memberCache[key].then(function (rows) {
      if (membersShowing !== key) return;
      membersRows = rows;
      renderMembers();
      showParticipation(membersRows.filter(function (r) { return !isGapMember(r); }).length);
    }).catch(function (err) {
      if (membersShowing !== key) return;
      console.error('[Program One-Pagers] Member table unavailable:', err);
      if (!usingSample) logColumns(ONE_PAGER_DATASET);
      var body = opBody.querySelector('.op-mt tbody');
      if (body) body.innerHTML = '<tr><td colspan="' + MEMBER_COLS.length + '" class="op-mt__msg op-mt__msg--error">Members could not be loaded: ' + esc(errorText(err)) + '</td></tr>';
      showParticipation(null, errorText(err));
    });
  }
  function renderMembers() {
    var table = opBody.querySelector('.op-mt'); if (!table || !membersRows) return;
    var col = MEMBER_COLS.filter(function (c) { return c.key === memberSort.key; })[0];
    var rows = membersRows.slice().sort(function (a, b) {
      var x = col.val(a), y = col.val(b);
      if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
      return (typeof x === 'string' ? x.localeCompare(y) : x - y) * memberSort.dir;
    });
    table.querySelectorAll('thead th').forEach(function (th) {
      th.setAttribute('aria-sort', th.dataset.col === memberSort.key ? (memberSort.dir > 0 ? 'ascending' : 'descending') : 'none');
    });
    var cell = function (c, r) {
      var v = c.val(r);
      if (!c.num) return '<th scope="row">' + esc(v) + '</th>';
      return '<td class="num"' + (c.key === 'purchases' || c.key === 'perStore' ? (v != null ? ' title="' + esc(exactFmt.format(v)) + '"' : '') : '') + '>' + (v == null ? '–' : c.fmt(v)) + '</td>';
    };
    table.tBodies[0].innerHTML = rows.length ? rows.map(function (r) {
      return '<tr' + (isGapMember(r) ? ' class="op-mt__gap"' : '') + '>' + MEMBER_COLS.map(function (c) { return cell(c, r); }).join('') + '</tr>';
    }).join('') : '<tr><td colspan="' + MEMBER_COLS.length + '" class="op-mt__msg">No member purchases for this program-brand.</td></tr>';
    var tot = { purchases: 0, stores: 0 };
    rows.forEach(function (r) {
      if (isGapMember(r)) return;
      tot.purchases += r.purchases || 0; tot.stores += Math.round(r.stores || 0);
    });
    table.tFoot.innerHTML = rows.length ? '<tr><th scope="row">Grand Total</th>' +
      '<td class="num">–</td>' +
      '<td class="num" title="' + esc(exactFmt.format(tot.purchases)) + '">' + money(tot.purchases) + '</td>' +
      '<td class="num">' + tot.stores.toLocaleString('en-US') + '</td><td class="num">–</td><td class="num">–</td></tr>' : '';
  }
  opBody.addEventListener('click', function (e) {
    var th = e.target.closest('.op-mt thead th'); if (!th) return;
    var k = th.dataset.col;
    memberSort = memberSort.key === k ? { key: k, dir: -memberSort.dir } : { key: k, dir: k === 'member' ? 1 : -1 };
    renderMembers();
  });

  var KPI_LIVE = {
    purchases: { meta: 'Retail Dollars · actual item sales', fmt: money, exact: function (v) { return exactFmt.format(v); } },
    grossMargin: { meta: '(MSRP − Member Cost) ÷ MSRP · program actuals', fmt: function (v) { return (v * 100).toFixed(1) + '%'; } },
    coreItems: { meta: 'Core Item Count', fmt: function (v) { return Math.round(v).toLocaleString('en-US'); } },
    memberParticipation: { meta: 'Members with purchases per store', fmt: function (v) { return Math.round(v).toLocaleString('en-US'); } },
    memberShare: { meta: 'Participating members ÷ ' + MEMBER_SHARE_OF, fmt: function (v) { return (v * 100).toFixed(0) + '%'; } }
  };
  function showParticipation(count, why) {
    fillParticipationCard('memberParticipation', count, why);
    fillParticipationCard('memberShare', count == null ? null : count / MEMBER_SHARE_OF, why);
  }
  function fillParticipationCard(key, v, why) {
    var card = opBody.querySelector('[data-kpi="' + key + '"]'); if (!card) return;
    var spec = KPI_LIVE[key];
    card.querySelector('.op-kpi__value').textContent = v == null ? '–' : spec.fmt(v);
    card.querySelector('.op-kpi__meta').textContent = why ? 'Could not load: ' + why : spec.meta + (usingSample ? ' · sample' : '');
    card.classList.toggle('has-error', !!why);
  }
  var kpiCache = {}, kpiShowing = null;
  function loadKpis(p) {
    var key = opKey(p);
    kpiShowing = key;
    if (!kpiCache[key]) {
      kpiCache[key] = (usingSample ? sampleKpis(p) : fetchKpis(p));
      kpiCache[key].then(function (v) { if (v.purchases === undefined || v.coreItems === undefined || v.grossMargin === undefined) delete kpiCache[key]; });
    }
    kpiCache[key].then(function (vals) {
      if (kpiShowing !== key) return;
      Object.keys(KPI_LIVE).forEach(function (k) {
        if (!(k in vals)) return;
        var card = opBody.querySelector('[data-kpi="' + k + '"]'); if (!card) return;
        var el = card.querySelector('.op-kpi__value'), v = vals[k], spec = KPI_LIVE[k];
        if (v === undefined) {
          var why = vals.errors && vals.errors[k];
          el.textContent = '–';
          card.querySelector('.op-kpi__meta').textContent = 'Could not load' + (why ? ': ' + why : ' (console has details)');
          card.classList.add('has-error');
          return;
        }
        el.textContent = v == null ? '–' : spec.fmt(v);
        if (v != null && spec.exact) el.title = spec.exact(v);
        if (usingSample) card.querySelector('.op-kpi__meta').textContent = spec.meta + ' · sample';      });
    });
  }

  opList.addEventListener('click', function (e) {
    var prog = e.target.closest('.op-prog__btn');
    if (prog) {
      if (opSearch.value.trim()) return;
      opOpen = opOpen === prog.dataset.program ? null : prog.dataset.program;
      renderOnePagerList();
      var again = opList.querySelector('.op-prog__btn[data-program="' + CSS.escape(prog.dataset.program) + '"]');
      if (again) again.focus();
      return;
    }
    var b = e.target.closest('.op-item'); if (!b) return;
    opSelected = b.dataset.key;
    try { localStorage.setItem(OP_KEY, opSelected); } catch (err) {  }
    renderOnePagerList();
    renderOnePager();
    if (isMobileView()) opBody.scrollIntoView({ behavior: calmMotion ? 'auto' : 'smooth', block: 'start' });
  });
  opSearch.addEventListener('input', renderOnePagerList);

  var PRINT_W = 1017, PRINT_H = 777, PRINT_MIN_W = 1017, PRINT_MAX_W = 3200, PRINT_SAFETY = 0.99;
  var PRINT_PAGE_CSS = '@page { size: letter landscape; margin: 0.2in; }';
  function fitOnePager(boxW, boxH, maxZoom) {
    var root = document.documentElement;
    root.classList.add('op-printing');
    root.style.setProperty('--op-print-zoom', '1');
    var heightAt = function (w) { root.style.setProperty('--op-print-width', w + 'px'); return opBody.scrollHeight; };
    var lo = PRINT_MIN_W, hi = PRINT_MAX_W, target = boxW / boxH;
    if (lo / heightAt(lo) >= target) hi = lo;
    for (var i = 0; i < 14 && hi - lo > 4; i++) {
      var mid = (lo + hi) / 2;
      if (mid / heightAt(mid) < target) lo = mid; else hi = mid;
    }
    var w = Math.round(hi), h = heightAt(w);
    root.style.setProperty('--op-print-zoom', (Math.floor(Math.min(maxZoom, boxW / w, boxH / h) * 1000) / 1000).toFixed(3));
  }
  function fitForPrint() {
    var root = document.documentElement;
    if (!root.classList.contains('page-onepagers')) return;
    if (!document.getElementById('opPrintPage')) {
      var pageStyle = document.createElement('style');
      pageStyle.id = 'opPrintPage';
      pageStyle.textContent = PRINT_PAGE_CSS;
      document.head.appendChild(pageStyle);
    }
    fitOnePager(PRINT_W, PRINT_H * PRINT_SAFETY, 1);
  }
  function endPrint() {
    var root = document.documentElement;
    var pageStyle = document.getElementById('opPrintPage');
    if (pageStyle) pageStyle.parentNode.removeChild(pageStyle);
    root.classList.remove('op-printing');
    root.style.removeProperty('--op-print-width');
    root.style.removeProperty('--op-print-zoom');
    if (presenting) fitForScreen();
  }

  var PRESENT_MARGIN = 16, presenting = false, presentFitQueued = false, presentObserver = null;
  function fitForScreen() {
    if (!presenting) return;
    fitOnePager(Math.max(200, window.innerWidth - PRESENT_MARGIN * 2),
      Math.max(200, window.innerHeight - PRESENT_MARGIN * 2), 4);
  }
  function queueScreenFit() {
    if (!presenting || presentFitQueued) return;
    presentFitQueued = true;
    requestAnimationFrame(function () { presentFitQueued = false; fitForScreen(); });
  }
  function fullscreenEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  var presentOwnsFs = false;
  function presentExitBtn() {
    var btn = document.getElementById('opPresentExit');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'opPresentExit';
      btn.className = 'op-present-exit';
      btn.innerHTML = 'Exit full screen <kbd>Esc</kbd>';
      btn.hidden = true;
      btn.addEventListener('click', exitPresent);
      document.getElementById('page-onepagers').appendChild(btn);
    }
    return btn;
  }
  function enterPresent() {
    if (presenting || !selectedOnePager()) return;
    presenting = true;
    document.documentElement.classList.add('op-presenting');
    presentExitBtn().hidden = false;
    fitForScreen();
    if (window.MutationObserver) {
      presentObserver = new MutationObserver(queueScreenFit);
      presentObserver.observe(opBody, { childList: true, subtree: true, characterData: true });
    }
    var root = document.documentElement, req = root.requestFullscreen || root.webkitRequestFullscreen;
    var appWide = window.POSFullscreen && window.POSFullscreen.active();
    presentOwnsFs = !!req && !appWide;
    if (presentOwnsFs) {
      try {
        var r = req.call(root);
        if (r && r.catch) r.catch(function () {  });
      } catch (e) {  }
    }
  }
  function exitPresent() {
    if (!presenting) return;
    presenting = false;
    if (presentObserver) { presentObserver.disconnect(); presentObserver = null; }
    document.documentElement.classList.remove('op-presenting');
    presentExitBtn().hidden = true;
    endPrint();
    var owned = presentOwnsFs;
    presentOwnsFs = false;
    if (fullscreenEl() && owned) {
      var exit = document.exitFullscreen || document.webkitExitFullscreen;
      try { var r = exit && exit.call(document); if (r && r.catch) r.catch(function () {}); } catch (e) {  }
    }
  }
  window.addEventListener('resize', queueScreenFit);
  opBody.addEventListener('load', queueScreenFit, true);
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
    document.addEventListener(ev, function () { if (!fullscreenEl()) exitPresent(); else queueScreenFit(); });
  });
  document.addEventListener('keydown', function (e) {
    if (presenting && (e.key === 'Escape' || e.key === 'Esc')) exitPresent();
  });
  window.addEventListener('beforeprint', fitForPrint);
  window.addEventListener('afterprint', endPrint);

  var PRINT_FLAG = 'op-print=';
  function isFramed() {
    try { return window.self !== window.top; } catch (e) { return true; }
  }
  function showPrintNote(text) {
    var note = $('#opPrintNote'); if (!note) return;
    note.textContent = text;
    note.hidden = !text;
  }
  function printOnePager() {
    if (window.POSActivity) POSActivity.logExport({ format: 'Print', file: opSelected });
    if (!isFramed()) { window.print(); return; }
    var url = location.href.replace(/#.*$/, '') + '#' + PRINT_FLAG + encodeURIComponent(opSelected);
    if (typeof domo !== 'undefined' && typeof domo.navigate === 'function') {
      domo.navigate(url, true);
      showPrintNote('Opening the print view in a new tab…');
      return;
    }
    var win = window.open(url, '_blank');
    showPrintNote(win ? 'Opening the print view in a new tab…'
      : 'The print tab was blocked. Allow pop-ups for this Domo page, or press Ctrl+P (⌘P on a Mac) in a full-screen view of this card.');
  }
  opBody.addEventListener('click', function (e) {
    if (e.target.closest('#opPrint')) printOnePager();
    else if (e.target.closest('#opPresent')) enterPresent();
  });

  var printRequest = (function () {
    var m = location.hash.match(/op-print=([^&]*)/);
    if (!m) return null;
    try { return decodeURIComponent(m[1]); } catch (e) { return null; }
  })();
  if (printRequest) opSelected = printRequest;
  function printWhenReady(key) {
    var wait = function (p) { return p ? p.catch(function () { return null; }) : null; };
    Promise.all([wait(kpiCache[key]), wait(memberCache[key])]).then(function () {
      return new Promise(function (resolve) { setTimeout(resolve, 50); });
    }).then(function () {
      return Promise.all([].map.call(opBody.querySelectorAll('img'), function (img) {
        return img.complete ? null : new Promise(function (resolve) { img.onload = img.onerror = resolve; });
      }));
    }).then(function () {
      if (isFramed()) { showPrintNote('Press Ctrl+P (⌘P on a Mac) to print this one-pager.'); return; }
      window.print();
    });
  }

  window.addEventListener('pagetab', function (e) { if (e.detail === 'onepagers') loadOnePagers(); });
  renderOnePager();
  if (document.documentElement.classList.contains('page-onepagers')) loadOnePagers();
})();
