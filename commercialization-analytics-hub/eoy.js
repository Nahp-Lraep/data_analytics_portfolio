(function () {
  'use strict';

  var ICON = {
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
    grip: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    print: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/></svg>',
    excel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>',
    drop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v10"/><path d="M8 9l4 4 4-4"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>',
    filter: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4-2v-4z"/></svg>',
    widen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/></svg>',
    narrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h7M14 12h7M7 8l4 4-4 4M17 8l-4 4 4 4"/></svg>',
    doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
    eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/></svg>',
    slides: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8M7 12l3-3 2 2 4-4"/></svg>',
    sliders: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>'
  };
  function e(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var STORE = 'abc.eoy.v1';
  var MONTHS3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var C_TY = '#14284b', C_LY = '#8fb0d8';

  var STAGE =
    '<div class="eoytile__stage" aria-hidden="true">' +
      '<span class="eoytile__grid"></span>' +
      '<span class="eoytile__mini eoytile__mini--1"><i></i><b></b></span>' +
      '<span class="eoytile__mini eoytile__mini--2"><i></i><b></b></span>' +
      '<span class="eoytile__mini eoytile__mini--3"><i></i><b></b></span>' +
      '<span class="eoytile__doc eoytile__doc--back"></span>' +
      '<span class="eoytile__doc">' +
        '<span class="eoytile__doctop"></span>' +
        '<span class="eoytile__slot"></span>' +
        '<span class="eoytile__bars"><i></i><i></i><i></i><i></i></span>' +
        '<span class="eoytile__seal">' + ICON.check + '</span>' +
      '</span>' +
      '<span class="eoytile__fly"><i></i><b></b></span>' +
      '<svg class="eoytile__cursor" viewBox="0 0 24 24"><path d="M5 3l14 8-6 1.5L10 19z"/></svg>' +
    '</div>';
  window.eoyTileHTML = function () {
    var y = new Date().getFullYear();
    return '<article class="card card--eoy" tabindex="0" data-eoy="1" aria-labelledby="card-title-eoy" aria-describedby="card-sum-eoy">' +
      '<span class="eoytile__frame" aria-hidden="true"></span>' +
      '<div class="card__band eoytile__band">' + STAGE +
        '<span class="eoytile__tag">' + ICON.grip + 'Drag &amp; drop tool</span>' +
      '</div>' +
      '<div class="card__body">' +
        '<h2 class="card__title" id="card-title-eoy">Year-End Report</h2>' +
        '<p class="card__summary" id="card-sum-eoy">Drag report tiles into a document and it builds your year-end report, <strong>' + y + ' next to ' + (y - 1) + '</strong>.</p>' +
        '<ul class="points eoytile__points">' +
          '<li data-n="1"><strong>Drag and drop</strong> any report tile, or pick a <strong>quick start</strong>.</li>' +
          '<li data-n="2"><strong>Customize</strong> the pages, parts, table rows and cover; your page edits are <strong>kept</strong>.</li>' +
          '<li data-n="3"><strong>Print to PDF</strong>, download Excel, or <strong>copy the summary</strong>.</li>' +
        '</ul>' +
      '</div>' +
      '<div class="card__foot eoytile__foot"><span class="eoytile__cta">' + ICON.doc + 'Build a report<span class="eoytile__go">' + ICON.arrow + '</span></span></div>' +
    '</article>';
  };

  function nf(key) { return window.NUM_FORMATS[key]; }
  function full(v, f) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    if (built && built.opt && built.opt.nums === 'short') return short(v, f);
    if (f === 'money') return nf('money').format(v);
    if (f === 'pct') return (v * 100).toFixed(1) + '%';
    return nf('whole').format(v);
  }
  function short(v, f) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    if (f === 'money') return window.tileMoney(v);
    if (f === 'pct') return (v * 100).toFixed(1) + '%';
    return window.tileCount(v);
  }
  function axis(v, f) {
    if (f === 'money') return nf('moneyShort').format(v);
    if (f === 'pct') return Math.round(v * 100) + '%';
    return nf('short').format(v);
  }
  function day(d, withYear) {
    return d.toLocaleDateString('en-US', withYear === false ? { month: 'short', day: 'numeric', timeZone: 'UTC' } : { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  }
  function utc(y, m, d) { return new Date(Date.UTC(y, m, d)); }
  function num(v) { if (v === null || v === undefined || v === '') return null; var n = Number(v); return isNaN(n) ? null : n; }
  function change(cur, prior, f) {
    if (cur === null || prior === null) return null;
    if (f === 'pct') return { v: cur - prior, pts: true };
    return prior ? { v: (cur - prior) / Math.abs(prior), pts: false } : null;
  }
  function badge(c, good) {
    if (!c) return '<span class="eoy-chg is-flat">—</span>';
    var flat = Math.abs(c.v) < 0.0005, up = c.v > 0, ok = good === 'down' ? !up : up;
    return '<span class="eoy-chg ' + (flat ? 'is-flat' : ok ? 'is-good' : 'is-bad') + '">' + (flat ? '' : up ? '▲ ' : '▼ ') +
      Math.abs(c.v * 100).toFixed(1) + (c.pts ? ' pts' : '%') + '</span>';
  }
  function changeText(c) { return c ? (c.v >= 0 ? '+' : '−') + Math.abs(c.v * 100).toFixed(1) + (c.pts ? ' pts' : '%') : '—'; }

  function S(col) { return function (c) { return 'SUM(CASE WHEN ' + c + ' THEN `' + col + '` ELSE 0 END)'; }; }
  function SX(expr) { return function (c) { return 'SUM(CASE WHEN ' + c + ' THEN (' + expr + ') ELSE 0 END)'; }; }
  function CD(col) { return function (c) { return 'COUNT(DISTINCT CASE WHEN ' + c + ' THEN `' + col + '` END)'; }; }
  function DIV(a, b) { return function (c) { return '(' + a(c) + ') / NULLIF(' + b(c) + ', 0)'; }; }
  function AND(cond, agg) { return function (c) { return agg('(' + c + ') AND (' + cond + ')'); }; }

  var specCache = null;
  function specs() { return specCache || (specCache = makeSpecs()); }
  function makeSpecs() {
    var W = window, inv = W.DIST_INVOICE_LINES, sale = "`Line Type` = 'Sales Invoice'";
    var fu = W.forecastUnitsExpr(W.FC_INCLUDE_TOGGLE.def);
    var invoiceSpec = function (where, lines, bd) {
      return {
        dataset: W.DATASET, date: '`Invoice Date`', where: [where],
        metrics: [
          { label: 'Invoiced dollars', agg: S('Invoiced Dollars'), fmt: 'money' },
          { label: 'Members invoiced', agg: CD('Parent Member Number'), fmt: 'count' },
          { label: 'Suppliers invoiced', agg: CD('Supplier Name'), fmt: 'count' },
          { label: 'Dollars per member', agg: DIV(S('Invoiced Dollars'), CD('Parent Member Number')), fmt: 'money' }
        ],
        chart: 'Invoiced dollars by month', breakdowns: bd,
        source: 'CrossFunctional dataset, ' + lines + ' lines, members excluded as in the report (Members Excluded = 0).'
      };
    };
    var late = function (c) {
      return 'COUNT(DISTINCT CASE WHEN (' + c + ') AND ' + W.PO_LATE + ' THEN `ABC PO Number` END) / NULLIF(COUNT(DISTINCT CASE WHEN (' + c +
        ') AND (`Header Received Date` IS NOT NULL OR CURDATE() > ' + W.PO_DUE + ') THEN `ABC PO Number` END), 0)';
    };
    var comp = W.VIEWS.compliance, cards = comp.slots[0].cards;
    var pendingWhere = comp.slots.filter(function (s) { return s.title === 'Exceptions'; })[0].panels[0].list.where;
    var jSales = AND(W.INVOICE, S('Sales Dollars')), jMargin = AND(W.INVOICE, S('Margin Dollars')), jBudget = AND(W.BUDGET, S('Sales Dollars'));
    var fInv = AND(sale, S('Invoiced Quantity')), fFc = AND("`Line Type` = 'Forecast'", SX(fu));
    var dSales = AND(inv, S('Invoiced Dollars')), dMargin = AND(inv, SX('`Invoiced Dollars` + `Inventory Cost Dollars`'));
    var all = {
      summary: invoiceSpec(W.INVOICE_LINES, 'Central Bill and Sales Invoice', [
        { title: 'Top suppliers', group: 'Supplier Name' }, { title: 'Top departments', group: 'Department' }]),
      central: invoiceSpec(W.CENTRAL_LINES, 'Central Bill', [
        { title: 'Top members', group: 'Parent Member Name' }, { title: 'Top suppliers', group: 'Supplier Name' }]),
      distribution: {
        dataset: W.DATASET, date: '`Invoice Date`', where: [W.INVOICE_LINES],
        metrics: [
          { label: 'Invoiced dollars', agg: dSales, fmt: 'money' },
          { label: 'Units invoiced', agg: S('Invoiced Quantity'), fmt: 'count' },
          { label: 'Members invoiced', agg: AND(inv, CD('Parent Member Number')), fmt: 'count' },
          { label: 'Margin dollars', agg: dMargin, fmt: 'money' },
          { label: 'Margin %', agg: DIV(dMargin, dSales), fmt: 'pct' }
        ],
        chart: 'Invoiced dollars by month',
        breakdowns: [{ title: 'Top suppliers', group: 'Supplier Name' }, { title: 'Top members', group: 'Parent Member Name' }],
        source: 'CrossFunctional dataset, Sales Invoice lines (units: Central Bill and Sales Invoice lines, as the report\'s Units card), members excluded. Margin = Invoiced Dollars + Inventory Cost Dollars.'
      },
      salesinv: {
        dataset: W.DATASET, date: '`Invoice Date`',
        where: ["`Order Class` = 'Warehouse'", sale,
          "(CASE WHEN `ABC Invoice ID` LIKE 'FIT%' AND IFNULL(`ABC Item ID`, '') = '' THEN 'Yes' ELSE 'No' END) = 'No'"],
        metrics: [
          { label: 'Units sold', agg: S('Invoiced Quantity'), fmt: 'count' },
          { label: 'Invoiced dollars', agg: S('Invoiced Dollars'), fmt: 'money' },
          { label: 'Items sold', agg: CD('ABC Item ID'), fmt: 'count' }
        ],
        chart: 'Units sold by month',
        breakdowns: [{ title: 'Top suppliers by units', group: 'Supplier Name' }],
        source: 'CrossFunctional dataset, Warehouse order class, Sales Invoice lines, FIT invoices without an item left out (as the page).'
      },
      executive: {
        dataset: W.JAMES_DATASET, date: '`' + W.JAMES_DATE + '`', where: ["`Line Type` IN ('Invoice', 'Budget')"], endWhere: [W.INVOICE],
        metrics: [
          { label: 'Sales dollars', agg: jSales, fmt: 'money' },
          { label: 'Margin dollars', agg: jMargin, fmt: 'money' },
          { label: 'Margin %', agg: DIV(jMargin, jSales), fmt: 'pct' },
          { label: 'Budget sales dollars', agg: jBudget, fmt: 'money' },
          { label: 'Sales as % of budget', agg: DIV(jSales, jBudget), fmt: 'pct' }
        ],
        chart: 'Sales dollars by month',
        breakdowns: [{ title: 'By business unit', group: 'Business Unit' }, { title: 'By order class', group: 'Order Class' }],
        source: 'DailySalesRecap dataset, Invoice and Budget lines.'
      },
      opensales: {
        dataset: W.JAMES_DATASET, date: '`' + W.OPEN_SALES.yearColumn + '`', fullYear: true,
        where: W.OPEN_SALES.where.concat("`Line Type` = 'Open order'"),
        metrics: [
          { label: 'Open sales dollars', agg: S('Sales Dollars'), fmt: 'money' },
          { label: 'Members with open orders', agg: CD('Parent Member Name'), fmt: 'count' },
          { label: 'Business units', agg: CD('Business Unit'), fmt: 'count' }
        ],
        chart: 'Open sales by month',
        breakdowns: [{ title: 'By business unit', group: 'Business Unit' }],
        note: 'Open orders on file, by the year of their Date. Whole calendar years, since open orders can be dated ahead.',
        source: 'DailySalesRecap dataset, Open order lines, Document Status Confirmation, member name not blank (as the calendar).'
      },
      scorecard: {
        dataset: 'purchaseordersprod', date: '`Header Requested Delivery Date`', where: [],
        metrics: [
          { label: 'Purchase dollars', agg: S('Purchase Dollars Ordered'), fmt: 'money' },
          { label: 'Invoiced purchase dollars', agg: S('Invoiced Purchase Dollars'), fmt: 'money' },
          { label: 'Purchase orders', agg: CD('ABC PO Number'), fmt: 'count' },
          { label: 'Suppliers', agg: CD('Supplier Number'), fmt: 'count' },
          { label: 'Fill rate', agg: DIV(S('Invoiced Quantity'), S('Ordered Quantity')), fmt: 'pct' },
          { label: 'Late PO %', agg: late, fmt: 'pct', good: 'down' }
        ],
        chart: 'Purchase dollars by month',
        breakdowns: [{ title: 'Top suppliers by purchase dollars', group: 'Supplier Name' }],
        source: 'purchaseordersprod dataset, by requested delivery date. Late PO % uses the report\'s grace days (Import 14, Domestic 3).'
      },
      forecast: {
        dataset: W.DATASET, date: W.FORECAST_REPORT_DATE, where: ["`Line Type` IN ('Sales Invoice', 'Forecast')"], endWhere: [sale],
        metrics: [
          { label: 'Invoiced units', agg: fInv, fmt: 'count' },
          { label: 'Forecast units', agg: fFc, fmt: 'count' },
          { label: 'Invoiced as % of forecast', agg: DIV(fInv, fFc), fmt: 'pct' }
        ],
        chart: 'Invoiced units by month',
        breakdowns: [{ title: 'Top suppliers by invoiced units', group: 'Supplier Name' }],
        source: 'CrossFunctional dataset, Sales Invoice and Forecast lines, Forecasts to Include: ' + W.FC_INCLUDE_TOGGLE.def + '.'
      },
      compliance: {
        dataset: W.DATASET, date: '`Supplier Created Date`', where: ["`Line Type` IN ('Supplier Compliance')"],
        metrics: [{ label: 'New suppliers created', agg: CD('Supplier Number'), fmt: 'count' }],
        chart: 'New suppliers by month',
        breakdowns: [{ title: 'New suppliers by category manager', group: 'Supplier Category Manager' }],
        snapshot: {
          title: 'Where compliance stands today',
          items: [
            { label: 'Active suppliers', sql: cards[0].value, where: cards[0].where, fmt: 'count' },
            { label: 'Suppliers fully compliant', sql: cards[1].value, where: cards[1].where, fmt: 'pct' },
            { label: 'Suppliers not compliant', sql: cards[2].value, where: cards[2].where, fmt: 'pct' },
            { label: 'Pending over 6 months', sql: 'COUNT(DISTINCT `Supplier Number`)', where: pendingWhere, fmt: 'count' }
          ]
        },
        note: 'Compliance is a point-in-time status, so it is shown as of today. The year comparison counts suppliers created each year.',
        source: 'CrossFunctional dataset, Supplier Compliance lines, by Supplier Created Date.'
      },
      frankenstein: { custom: loadFrankenstein, dataset: W.SUPPLIER_DATA },
      bumonth: {
        dataset: W.JAMES_DATASET, date: '`Date`', where: [W.INVOICE],
        metrics: [
          { label: 'Units invoiced', agg: S('Units'), fmt: 'count' },
          { label: 'Sales dollars', agg: S('Sales Dollars'), fmt: 'money' },
          { label: 'Programs selling', agg: CD('Program Name'), fmt: 'count' },
          { label: 'Items selling', agg: CD('ABC Item ID'), fmt: 'count' }
        ],
        chart: 'Invoiced units by month',
        breakdowns: [{ title: 'Units by business unit', group: 'Business Unit' }, { title: 'Top programs by units', group: 'Program Name' }],
        note: 'Pick a Business Unit in this report\'s filters to match one tab of the report (it opens on Apparel & Footwear).',
        source: 'DailySalesRecap dataset, Invoice lines, units and sales dollars by Date (as the report).'
      },
      itemdetails: {
        dataset: W.JAMES_DATASET, date: '`Date`', where: [W.INVOICE],
        metrics: [
          { label: 'Sales dollars', agg: S('Sales Dollars'), fmt: 'money' },
          { label: 'Units invoiced', agg: S('Units'), fmt: 'count' },
          { label: 'Margin %', agg: DIV(S('Margin Dollars'), S('Sales Dollars')), fmt: 'pct' },
          { label: 'Items sold', agg: CD('ABC Item ID'), fmt: 'count' },
          { label: 'Members buying', agg: CD('Parent Member Name'), fmt: 'count' }
        ],
        chart: 'Sales dollars by month',
        breakdowns: [{ title: 'Top items by sales', group: 'Item Description' }, { title: 'By business unit', group: 'Business Unit' }],
        source: 'DailySalesRecap dataset, Invoice lines (as the report\'s sales, rank and members tables).'
      }
    };
    var bInv = "`Line Type` = 'Invoice'", bSales = AND(bInv, S('Sales Dollars')), bMargin = AND(bInv, S('Margin Dollars'));
    var bBudget = AND("`Line Type` = 'Budget'", S('Sales Dollars'));
    var budgetSpec = function (extra, bd, src) {
      return {
        dataset: W.BUDGET_DATASET, date: '`Date`', where: ["`Line Type` IN ('Invoice', 'Budget')"].concat(extra), endWhere: [bInv].concat(extra),
        metrics: [
          { label: 'Sales dollars', agg: bSales, fmt: 'money' },
          { label: 'Budget revenue', agg: bBudget, fmt: 'money' },
          { label: 'Sales as % of budget', agg: DIV(bSales, bBudget), fmt: 'pct' },
          { label: 'Margin dollars', agg: bMargin, fmt: 'money' },
          { label: 'Margin %', agg: DIV(bMargin, bSales), fmt: 'pct' }
        ],
        chart: 'Sales dollars by month', breakdowns: bd, source: src
      };
    };
    all.budget = budgetSpec([], [{ title: 'By business unit', group: 'Business Unit' }, { title: 'Top programs', group: 'Program Name' }],
      'salesrecapcategorybudget dataset, Invoice and Budget lines (as the report\'s 2025 vs 2026 row).');
    all.afbudget = budgetSpec([W.AF_BU], [{ title: 'Top brands', group: 'Brand Name' }, { title: 'By class', group: 'Class' }],
      'salesrecapcategorybudget dataset, Invoice and Budget lines, Business Unit = Apparel & Footwear (as the report).');
    Object.keys(all).forEach(function (key) {
      (all[key].metrics || []).forEach(function (m) {
        if (m.pace === undefined) m.pace = (m.fmt === 'money' && !/per member|budget/i.test(m.label)) || (m.fmt === 'count' && /\bunits\b/i.test(m.label));
      });
    });
    var F = function (list) { return list.map(function (f) { return { label: f.label, column: f.column, names: f.names }; }); };
    all.summary.filters = F(W.SUMMARY_FILTERS);
    all.central.filters = F(W.SUMMARY_FILTERS);
    all.distribution.filters = F(W.DISTRIBUTION_FILTERS);
    all.forecast.filters = F(W.FORECAST_FILTERS);
    all.compliance.filters = F(W.COMPLIANCE_FILTERS);
    all.frankenstein.filters = F(W.FRANKENSTEIN_FILTERS);
    all.scorecard.filters = F(W.SCORECARD_FILTERS);
    var noMonths = function (list) { return list.filter(function (f) { return f.type !== 'months'; }); };
    all.budget.filters = F(noMonths(W.BUDGET_FILTERS));
    all.afbudget.filters = F(noMonths(W.AF_BUDGET_FILTERS));
    all.bumonth.filters = [
      { label: 'Business Unit', column: 'Business Unit', names: [] },
      { label: 'Program Name', column: 'Program Name', names: [] },
      { label: 'Member Name', column: 'Parent Member Name', names: [] }
    ];
    all.itemdetails.filters = [
      { label: 'Business Unit', column: 'Business Unit', names: [] },
      { label: 'Program Name', column: 'Program Name', names: [] },
      { label: 'Brand Name', column: 'Brand Name', names: ['Brand'] },
      { label: 'Replenishment Status', column: 'Replenishment Status', names: [] }
    ];
    all.salesinv.filters = [
      { label: 'Inventory Planner', column: 'Inventory Planner', names: ['Invetory Planner', 'Inventory Planner Name'] },
      { label: 'Business Unit', column: 'Business Unit', names: [] },
      { label: 'Replenishment Status', column: 'Replenishment Status', names: [] },
      { label: 'Replenishment Type', column: 'Replenishment Type', names: ['Replen Type'] },
      { label: 'Supplier Name', column: 'Supplier Name', names: ['Item Primary Supplier Name', 'Vendor Name'] },
      { label: 'Program Name', column: 'Program Name', names: [] },
      { label: 'Brand Name', column: 'Brand Name', names: ['Brand'] }
    ];
    return all;
  }

  function rows(ds, sql) { return window.sqlTable(sql, ds).then(function (r) { return r.rows; }); }

  function loadSection(sp, Y, conds) {
    conds = conds || [];
    if (sp.custom) return sp.custom(Y, conds);
    var now = new Date(), curY = now.getFullYear(), today = utc(curY, now.getMonth(), now.getDate());
    var d = sp.date, ds = sp.dataset, where = (sp.where || []).concat(conds);
    var span = function (from, to) { return '(' + d + " >= '" + window.isoDay(from) + "' AND " + d + " < '" + window.isoDay(window.addDays(to, 1)) + "')"; };
    var start = utc(Y, 0, 1), yEnd = utc(Y, 11, 31), lyStart = utc(Y - 1, 0, 1), lyEnd = utc(Y - 1, 11, 31);
    var endP = sp.fullYear || Y < curY ? Promise.resolve(yEnd)
      : rows(ds, 'SELECT MAX(' + d + ') FROM ' + ds + window.whereSQL((sp.endWhere ? sp.endWhere.concat(conds) : where).concat(span(start, today)))).then(function (r) {
        var m = r[0] ? r[0][0] : null;
        return m === null || m === undefined ? null : window.toDay(m);
      });
    var snap = sp.snapshot ? Promise.all(sp.snapshot.items.map(function (it) {
      return rows(ds, 'SELECT ' + it.sql + ' FROM ' + ds + window.whereSQL((it.where || []).concat(conds))).then(function (r) {
        return { label: it.label, fmt: it.fmt, good: it.good, value: num((r[0] || [])[0]) };
      }, function () { return { label: it.label, fmt: it.fmt, value: null }; });
    })) : Promise.resolve(null);
    return endP.then(function (end) {
      if (!end) return snap.then(function (s) { return { empty: 'No ' + Y + ' data yet.', snapshot: s, sp: sp }; });
      var partial = end < yEnd, lytdEnd = partial ? window.yearAgo(end) : lyEnd;
      var ty = span(start, end), lytd = span(lyStart, lytdEnd), ly = span(lyStart, lyEnd);
      var base = where.concat(span(lyStart, end));
      var sel = [];
      sp.metrics.forEach(function (m) { sel.push(m.agg(ty), m.agg(lytd)); if (partial) sel.push(m.agg(ly)); });
      var head = rows(ds, 'SELECT ' + sel.join(', ') + ' FROM ' + ds + window.whereSQL(base));
      var tm = sp.metrics[0], yr = 'YEAR(' + d + ')', mo = 'MONTH(' + d + ')';
      var months = rows(ds, 'SELECT ' + yr + ', ' + mo + ', ' + tm.agg('1 = 1') + ' FROM ' + ds +
        window.whereSQL(where.concat('(' + ty + ' OR ' + ly + ')')) + ' GROUP BY ' + yr + ', ' + mo).catch(function () { return null; });
      var bds = Promise.all((sp.breakdowns || []).map(function (b) {
        var m = sp.metrics[b.metric || 0], g = '`' + b.group + '`';
        return rows(ds, 'SELECT ' + g + ', ' + m.agg(ty) + ', ' + m.agg(lytd) + ' FROM ' + ds + window.whereSQL(base) + ' GROUP BY ' + g).then(function (r) {
          return breakdown(b, m.fmt, r.map(function (x) { return { name: x[0], ty: num(x[1]) || 0, ly: num(x[2]) || 0 }; }));
        }, function () { return { title: b.title, fmt: m.fmt, error: true }; });
      }));
      return Promise.all([head, months, bds, snap]).then(function (res) {
        var h = res[0][0] || [], step = partial ? 3 : 2;
        var metrics = withPace(sp.metrics.map(function (m, k) {
          return { label: m.label, fmt: m.fmt, good: m.good, pace: m.pace, ty: num(h[k * step]), lytd: num(h[k * step + 1]), ly: partial ? num(h[k * step + 2]) : num(h[k * step + 1]) };
        }), partial);
        var chart = null;
        if (res[1]) {
          var by = {};
          res[1].forEach(function (r) { by[Number(r[0]) + '-' + Number(r[1])] = num(r[2]); });
          var shown = partial ? end.getUTCMonth() + 1 : 12;
          chart = {
            title: sp.chart, fmt: tm.fmt, cats: MONTHS3,
            series: [
              { name: String(Y - 1), color: C_LY, values: MONTHS3.map(function (x, i) { var v = by[(Y - 1) + '-' + (i + 1)]; return v === undefined ? 0 : v; }) },
              { name: String(Y) + (partial ? ' (through ' + day(end, false) + ')' : ''), color: C_TY, values: MONTHS3.map(function (x, i) { if (i >= shown) return null; var v = by[Y + '-' + (i + 1)]; return v === undefined ? 0 : v; }) }
            ]
          };
        }
        return {
          sp: sp, partial: partial, end: end,
          periods: partial
            ? { ty: Y + ' YTD', tySub: 'Jan 1 – ' + day(end), lytd: (Y - 1) + ' same days', lytdSub: 'Jan 1 – ' + day(lytdEnd), ly: (Y - 1) + ' full year', lySub: 'Jan 1 – Dec 31, ' + (Y - 1) }
            : { ty: String(Y), tySub: 'Jan 1 – Dec 31, ' + Y, lytd: String(Y - 1), lytdSub: 'Jan 1 – Dec 31, ' + (Y - 1) },
          metrics: metrics, chart: chart, breakdowns: res[2], snapshot: res[3], note: sp.note, source: sp.source
        };
      });
    });
  }

  function withPace(metrics, partial) {
    metrics.forEach(function (m) {
      m.est = partial && m.pace && m.ty !== null && m.lytd && m.ly !== null ? m.ty * m.ly / m.lytd : null;
    });
    return metrics;
  }

  var BD_MAX = 25;
  function breakdown(b, fmt, list) {
    list = list.filter(function (r) { return r.ty || r.ly; }).map(function (r) {
      return { name: r.name === null || r.name === undefined || r.name === '' ? '(blank)' : String(r.name), ty: r.ty, ly: r.ly, diff: r.ty - r.ly };
    });
    var top = list.slice().sort(function (a, c) { return c.ty - a.ty; }).slice(0, BD_MAX);
    var byDiff = list.slice().sort(function (a, c) { return c.diff - a.diff; });
    return {
      title: b.title, group: b.group, fmt: fmt, rows: top, count: list.length,
      gainers: byDiff.filter(function (r) { return r.diff > 0; }).slice(0, BD_MAX),
      decliners: byDiff.filter(function (r) { return r.diff < 0; }).reverse().slice(0, BD_MAX)
    };
  }

  function loadFrankenstein(Y, conds) {
    var ds = window.SUPPLIER_DATA, curY = new Date().getFullYear(), cur = Y === curY;
    var from = ds + window.whereSQL(conds || []);
    var tyS = cur ? 'TYTD' : String(Y), lyS = cur ? 'LYTD' : String(Y - 1);
    var defs = [['CB dollars', 'CB Dollars'], ['Distribution dollars', 'Distribution Dollars']];
    var sum = function (c) { return 'SUM(`' + c + '`)'; };
    var head = rows(ds, 'SELECT COUNT(DISTINCT `Supplier Number`), ' + defs.map(function (x) { return sum(x[1] + ' ' + tyS) + ', ' + sum(x[1] + ' ' + lyS); }).join(', ') + ' FROM ' + from);
    var fullLy = cur ? rows(ds, 'SELECT ' + defs.map(function (x) { return sum(x[1] + ' ' + (Y - 1)); }).join(', ') + ' FROM ' + from).catch(function () { return null; }) : Promise.resolve(null);
    var years = [];
    for (var yy = Math.max(2020, Y - 6); yy < Y; yy++) years.push(yy);
    var trend = years.length ? rows(ds, 'SELECT ' + years.map(function (yy) { return sum('CB Dollars ' + yy); }).join(', ') + ' FROM ' + from).catch(function () { return null; }) : Promise.resolve(null);
    var bd = function (title, col) {
      return rows(ds, 'SELECT `Supplier Name`, ' + sum(col + ' ' + tyS) + ', ' + sum(col + ' ' + lyS) + ' FROM ' + from + ' GROUP BY `Supplier Name`').then(function (r) {
        return breakdown({ title: title, group: 'Supplier Name' }, 'money', r.map(function (x) { return { name: x[0], ty: num(x[1]) || 0, ly: num(x[2]) || 0 }; }));
      }, function () { return { title: title, fmt: 'money', error: true }; });
    };
    return Promise.all([head, fullLy, trend, bd('Top suppliers by CB dollars', 'CB Dollars'), bd('Top suppliers by Distribution dollars', 'Distribution Dollars')]).then(function (res) {
      var h = res[0][0] || [], f = res[1] && res[1][0];
      var metrics = defs.map(function (x, k) {
        return { label: x[0], fmt: 'money', pace: true, ty: num(h[1 + k * 2]), lytd: num(h[2 + k * 2]), ly: cur ? (f ? num(f[k]) : null) : num(h[2 + k * 2]) };
      });
      metrics.push({ label: 'CB + Distribution dollars', fmt: 'money', pace: true, ty: (metrics[0].ty || 0) + (metrics[1].ty || 0), lytd: (metrics[0].lytd || 0) + (metrics[1].lytd || 0),
        ly: metrics[0].ly === null || metrics[1].ly === null ? null : metrics[0].ly + metrics[1].ly });
      withPace(metrics, cur);
      var chart = null;
      if (res[2]) {
        var t = res[2][0] || [];
        chart = { title: 'CB dollars by year', fmt: 'money', cats: years.map(String).concat(cur ? Y + ' YTD' : String(Y)),
          series: [{ name: 'CB dollars', color: C_TY, values: years.map(function (yy, k) { return num(t[k]) || 0; }).concat(metrics[0].ty || 0) }] };
      }
      return {
        sp: {}, partial: cur, end: null,
        periods: cur
          ? { ty: Y + ' YTD', tySub: 'Year to date, as the dataset counts it', lytd: (Y - 1) + ' same days', lytdSub: 'Last year to date, as the dataset counts it', ly: (Y - 1) + ' full year', lySub: 'Jan 1 – Dec 31, ' + (Y - 1) }
          : { ty: String(Y), tySub: 'Jan 1 – Dec 31, ' + Y, lytd: String(Y - 1), lytdSub: 'Jan 1 – Dec 31, ' + (Y - 1) },
        metrics: metrics, chart: chart, breakdowns: [res[3], res[4]],
        snapshot: [{ label: 'Suppliers in the report', fmt: 'count', value: num(h[0]) }],
        source: 'supplierdataprod dataset (one row per supplier). Year to date and yearly totals are the dataset\'s own CB Dollars and Distribution Dollars columns.'
      };
    }, function () {
      return { error: cur ? 'Could not load the supplier dataset.' : 'The supplier dataset has no ' + Y + ' columns, so this year cannot be shown.' };
    });
  }

  var saved = (function () { try { return JSON.parse(window.localStorage.getItem(STORE)) || {}; } catch (x) { return {}; } })();
  function save() {
    try { window.localStorage.setItem(STORE, JSON.stringify({ picks: picks.map(function (i) { return R()[i].title; }), title: titleTouched ? set.title : '', by: set.by, notes: set.notes, filters: set.filters, mine: mine, opt: set.opt, edits: savedEdits })); } catch (x) {  }
  }

  var savedEdits = saved.edits && saved.edits.titles ? saved.edits : null, editTimer = null;
  function saveEdits() {
    if (!built) return;
    savedEdits = { titles: built.sections.map(function (s) { return s.r.title; }), hidden: built.hidden, names: built.names,
      width: built.width, order: built.order, view: built.view, secNotes: built.secNotes };
    save();
  }
  function editsAsPrev(x) {
    return { sections: x.titles.map(function (t) { return { r: { title: t } }; }), hidden: x.hidden || {}, names: x.names || {},
      width: x.width || {}, order: x.order || {}, view: x.view || {}, secNotes: x.secNotes || {} };
  }

  var mine = (saved.mine || []).filter(function (p) { return p && p.name && p.picks; }), mineNaming = false, MINE_MAX = 8;
  function drawMine() {
    var box = q('eoyMine');
    if (!box) return;
    var old = q('eoyMineName'), typed = old ? old.value : '';
    box.innerHTML = '<span class="eoy-mine__lbl">Yours</span>' +
      mine.map(function (p, n) {
        var oc = p.opt ? optChanges(normOpt(p.opt)) : 0;
        return '<span class="eoy-mine__item"><button type="button" data-mine="' + n + '" title="' + e(p.picks.length + ' report' + (p.picks.length === 1 ? '' : 's') + ': ' + p.picks.join(', ') + (oc ? '. ' + oc + ' Customize option' + (oc === 1 ? '' : 's') + ' changed.' : '')) + '">' + e(p.name) + '</button>' +
          '<button type="button" class="eoy-mine__del" data-mine-del="' + n + '" aria-label="Delete the quick start ' + e(p.name) + '" title="Delete">' + ICON.x + '</button></span>';
      }).join('') +
      (mineNaming
        ? '<span class="eoy-mine__form"><input id="eoyMineName" type="text" maxlength="40" placeholder="Name it, e.g. Board pack" aria-label="Name for this quick start" value="' + e(typed) + '" />' +
          '<button type="button" class="eoy-mine__ok" data-mine-act="save">Save</button><button type="button" class="eoy-link" data-mine-act="cancel">Cancel</button></span>'
        : '<button type="button" class="eoy-mine__add" data-mine-act="new"' + (picks.length ? '' : ' disabled title="Add reports first"') + '>' + ICON.save + 'Save as quick start</button>');
  }
  function mineAction(act) {
    if (act === 'new') { mineNaming = true; drawMine(); var f = q('eoyMineName'); if (f) f.focus(); return; }
    if (act === 'cancel') { mineNaming = false; drawMine(); var a = root.querySelector('[data-mine-act="new"]'); if (a) a.focus(); return; }
    if (act !== 'save' || !picks.length) return;
    var name = (q('eoyMineName').value || '').trim() || 'My quick start ' + (mine.length + 1);
    var titles = picks.map(function (i) { return R()[i].title; }), filters = {};
    titles.forEach(function (t) { if (set.filters[t]) filters[t] = JSON.parse(JSON.stringify(set.filters[t])); });
    var at = -1;
    mine.forEach(function (p, n) { if (p.name.toLowerCase() === name.toLowerCase()) at = n; });
    if (at === -1 && mine.length >= MINE_MAX) { announce('You can keep ' + MINE_MAX + ' quick starts. Delete one first.'); q('eoyGoNote').textContent = 'You can keep ' + MINE_MAX + ' quick starts. Delete one first.'; return; }
    var entry = { name: name, picks: titles, filters: filters, opt: JSON.parse(JSON.stringify(set.opt)) };
    if (at === -1) mine.push(entry); else mine[at] = entry;
    mineNaming = false;
    save();
    drawMine();
    announce('Saved the quick start ' + name + ': ' + titles.length + ' report' + (titles.length === 1 ? '' : 's') + ' with their filters and your Customize options.');
  }
  function applyMine(n) {
    var p = mine[n], by = {}, list = choices(), snap = picks.length ? remember() : null;
    if (!p) return;
    list.forEach(function (i) { by[R()[i].title] = i; });
    picks = p.picks.map(function (t) { return by[t]; }).filter(function (i) { return i !== undefined; });
    p.picks.forEach(function (t) { if (p.filters && p.filters[t]) set.filters[t] = JSON.parse(JSON.stringify(p.filters[t])); else delete set.filters[t]; });
    if (p.opt) { set.opt = normOpt(p.opt); drawOpts(true); }
    drawBuilder('[data-mine="' + n + '"]');
    flashPicks();
    if (snap) offerUndo(snap, p.name + ' replaced your reports.');
    var gone = p.picks.length - picks.length;
    announce(p.name + ': ' + picks.length + ' report' + (picks.length === 1 ? '' : 's') + ' in your report' + (gone ? ' (' + gone + ' no longer available)' : '') + '.');
  }
  function deleteMine(n) {
    var p = mine[n];
    if (!p) return;
    mine.splice(n, 1);
    save();
    drawMine();
    var a = root.querySelector('[data-mine-act="new"]');
    if (a) a.focus();
    announce('Deleted the quick start ' + p.name + '.');
  }
  function R() { return window.REPORTS || []; }
  function keyOf(r) { return r.pulse || r.view || ''; }
  function choices() { return R().map(function (r, i) { return i; }).filter(function (i) { return window.inUse(R()[i]) && !R()[i].sublinks; }); }

  var OPT_DEFAULTS = {
    contents: true, exec: true, watch: true,
    parts: { kpis: true, metrics: true, chart: true, tables: true, snap: true, hl: true, note: true },
    rows: 10, table: 'top', chart: 'month', nums: 'exact', pace: true,
    sub: '', conf: false
  };
  var OPT_CHOICES = { rows: [5, 10, 15, 25], table: ['top', 'gains', 'drops'], chart: ['month', 'run'], nums: ['exact', 'short'] };
  function normOpt(o) {
    var d = JSON.parse(JSON.stringify(OPT_DEFAULTS));
    o = o && typeof o === 'object' ? o : {};
    Object.keys(d).forEach(function (k) {
      if (k === 'parts') { Object.keys(d.parts).forEach(function (p) { if (o.parts && typeof o.parts[p] === 'boolean') d.parts[p] = o.parts[p]; }); return; }
      if (o[k] === undefined || typeof o[k] !== typeof d[k]) return;
      if (OPT_CHOICES[k] && OPT_CHOICES[k].indexOf(o[k]) === -1) return;
      d[k] = k === 'sub' ? o[k].slice(0, 100) : o[k];
    });
    return d;
  }
  function optChanges(o) {
    var n = 0;
    Object.keys(OPT_DEFAULTS).forEach(function (k) {
      if (k === 'parts') { Object.keys(OPT_DEFAULTS.parts).forEach(function (p) { if (o.parts[p] !== OPT_DEFAULTS.parts[p]) n++; }); }
      else if (k === 'sub' ? o.sub.trim() !== '' : o[k] !== OPT_DEFAULTS[k]) n++;
    });
    return n;
  }

  var picks = [], titleTouched = !!saved.title;
  var set = { year: new Date().getFullYear(), title: saved.title || '', by: saved.by || '', notes: saved.notes || '', filters: saved.filters || {}, opt: normOpt(saved.opt) };
  function defaultTitle() { return set.year + ' Year-End Report'; }
  function restorePicks() {
    var by = {};
    R().forEach(function (r, i) { by[r.title] = i; });
    picks = (saved.picks || []).map(function (t) { return by[t]; }).filter(function (i) { return i !== undefined && choices().indexOf(i) !== -1; });
  }

  var colCache = {}, valCache = {}, fopen = {};
  function fdefs(r) { var sp = specs()[keyOf(r)]; return sp && sp.filters ? sp.filters : []; }
  function fdataset(r) { var sp = specs()[keyOf(r)]; return sp ? sp.dataset : null; }
  function fpicks(r) { return set.filters[r.title] || {}; }
  function fchosen(r) {
    var p = fpicks(r);
    return fdefs(r).filter(function (f) { return p[f.label] && p[f.label].length; }).map(function (f) { return { label: f.label, values: p[f.label] }; });
  }
  function dsColumns(ds) {
    return colCache[ds] || (colCache[ds] = window.sqlTable('SELECT * FROM ' + ds + ' LIMIT 1', ds).then(function (r) { return r.columns; }, function () { delete colCache[ds]; return null; }));
  }
  function resolveCol(ds, f) {
    var key = function (s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); };
    return dsColumns(ds).then(function (cols) {
      if (!cols || !cols.length) return f.column;
      var by = {};
      cols.forEach(function (c) { if (!by[key(c)]) by[key(c)] = c; });
      var hit = [f.column].concat(f.names || []).map(function (n) { return by[key(n)]; }).filter(Boolean)[0];
      return hit || null;
    });
  }
  function filterValues(ds, f) {
    var k = ds + '|' + f.label;
    if (!valCache[k]) {
      valCache[k] = resolveCol(ds, f).then(function (col) {
        if (!col) return { missing: true };
        return window.sqlTable('SELECT DISTINCT `' + col + '` FROM ' + ds, ds).then(function (r) {
          return { values: r.rows.map(function (x) { return x[0]; })
            .filter(function (v) { return v !== null && v !== undefined && String(v).trim() !== ''; })
            .map(String).sort(function (a, b) { return a.localeCompare(b); }) };
        });
      });
      valCache[k].catch(function () { delete valCache[k]; });
    }
    return valCache[k];
  }
  function filterConds(r) {
    var ds = fdataset(r), chosen = fchosen(r), defs = fdefs(r);
    return Promise.all(chosen.map(function (c) {
      var f = defs.filter(function (x) { return x.label === c.label; })[0];
      return resolveCol(ds, f).then(function (col) { return { label: c.label, values: c.values, col: col }; });
    })).then(function (list) {
      return {
        conds: list.filter(function (x) { return x.col; }).map(function (x) { return '`' + x.col + '` IN (' + x.values.map(window.sqlString).join(', ') + ')'; }),
        applied: list.filter(function (x) { return x.col; }),
        missing: list.filter(function (x) { return !x.col; }).map(function (x) { return x.label; })
      };
    });
  }
  function pickText(vals) { return !vals || !vals.length ? 'All' : vals.length === 1 ? vals[0] : vals.length + ' selected'; }
  function filterLine(list) {
    return list.map(function (c) {
      var v = c.values, shown = v.slice(0, 3).join(', ');
      return c.label + ': ' + (v.length > 3 ? shown + ' and ' + (v.length - 3) + ' more' : shown);
    }).join(' · ');
  }

  var root = null, lastFocus = null, gen = 0, built = null;

  var PRESETS = [
    { label: 'Leadership overview', hint: 'Sales vs budget, invoicing, distribution and open orders', keys: ['executive', 'budget', 'summary', 'distribution', 'opensales'] },
    { label: 'Sales & budget', hint: 'Both budget reports, the Executive Report, open orders and Sales & Inventory', keys: ['budget', 'afbudget', 'executive', 'opensales', 'salesinv'] },
    { label: 'Supplier health', hint: 'Supplier Scorecard, Compliance, the Frankenstein Report and Forecast', keys: ['scorecard', 'compliance', 'frankenstein', 'forecast'] },
    { label: 'Everything', hint: 'Every finished report tile', keys: null }
  ];
  function applyPreset(n) {
    var p = PRESETS[n], list = choices(), snap = picks.length ? remember() : null;
    picks = p.keys ? p.keys.map(function (key) { return list.filter(function (i) { return keyOf(R()[i]) === key; })[0]; }).filter(function (i) { return i !== undefined; })
      : list.filter(function (i) { return !!specs()[keyOf(R()[i])]; });
    drawBuilder('.eoy-presets [data-preset="' + n + '"]');
    flashPicks();
    if (snap) offerUndo(snap, p.label + ' replaced your reports.');
    announce(p.label + ': ' + picks.length + ' report' + (picks.length === 1 ? '' : 's') + ' in your report. Drag to reorder or remove any.');
  }
  function flashPicks() {
    if (reduced()) return;
    [].forEach.call(root.querySelectorAll('.eoy-pick'), function (li, k) {
      li.style.animationDelay = (k * 45) + 'ms';
      li.classList.add('is-arriving');
      setTimeout(function () { li.classList.remove('is-arriving'); li.style.animationDelay = ''; }, 500 + k * 45);
    });
  }
  function reduced() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }

  var findText = '', findCat = 'all';
  function catName(r) { return (window.CATEGORIES || {})[r.category] || ''; }
  function addsOf(r) { var sp = specs()[keyOf(r)]; return sp && sp.metrics ? sp.metrics.map(function (m) { return m.label; }) : sp && sp.custom ? ['Its own year figures'] : []; }
  function addsLine(r) {
    var a = addsOf(r);
    if (!a.length) return '<span class="eoy-tile__adds is-none">Year figures not set up yet</span>';
    return '<span class="eoy-tile__adds" title="' + e('Adds: ' + a.join(', ')) + '">' + e(a.slice(0, 3).join(' · ')) + (a.length > 3 ? ' <i>+' + (a.length - 3) + '</i>' : '') + '</span>';
  }
  function tileMatches(i) {
    var r = R()[i];
    if (findCat !== 'all' && r.category !== findCat) return false;
    var words = findText.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    var hay = (r.title + ' ' + catName(r) + ' ' + addsOf(r).join(' ')).toLowerCase();
    return words.every(function (w) { return hay.indexOf(w) !== -1; });
  }
  function catsHTML() {
    var seen = {}, cats = [];
    choices().forEach(function (i) { var c = R()[i].category; if (c && !seen[c]) { seen[c] = 1; cats.push(c); } });
    return [{ k: 'all', n: 'All' }].concat(cats.map(function (c) { return { k: c, n: (window.CATEGORIES || {})[c] || c }; })).map(function (c) {
      var on = findCat === c.k, count = c.k === 'all' ? choices().length : choices().filter(function (i) { return R()[i].category === c.k; }).length;
      return '<button type="button" data-cat="' + e(c.k) + '" aria-pressed="' + on + '"' + (on ? ' class="is-on"' : '') + '>' + e(c.n) + ' <i>' + count + '</i></button>';
    }).join('');
  }
  function paletteHTML() {
    var list = choices().filter(tileMatches);
    if (!list.length) return '<li class="eoy-palette__none">No report tiles match' + (findText.trim() ? ' “' + e(findText.trim()) + '”' : '') + '. <button type="button" class="eoy-link" data-eoy="unfind">Show every tile</button></li>';
    return list.map(function (i) {
      var r = R()[i], on = picks.indexOf(i) !== -1;
      return '<li class="eoy-tile card--' + e(r.category) + (on ? ' is-picked' : '') + '" tabindex="0" data-i="' + i + '" aria-label="' + e(r.title) + (on ? ', in your report' : '') + '. Press Enter to add.">' +
        '<span class="eoy-tile__grip" data-grab aria-hidden="true">' + ICON.grip + '</span>' + window.emblem(r.icon, 'emblem--eoy') +
        '<span class="eoy-tile__text"><b>' + e(r.title) + '</b><small>' + e(catName(r)) + '</small>' + addsLine(r) + '</span>' +
        '<button type="button" class="eoy-tile__add" data-add="' + i + '" tabindex="-1" aria-hidden="true">' + (on ? ICON.check + 'Added' : ICON.plus + 'Add') + '</button>' +
      '</li>';
    }).join('');
  }
  function picksHTML() {
    if (!picks.length) {
      return '<div class="eoy-drop__empty">' +
        '<span class="eoy-drop__anim" aria-hidden="true"><span class="eoy-drop__slot"></span><span class="eoy-drop__card"><i></i></span></span>' +
        '<strong>Drag report tiles here</strong><span>Or select a tile and press Enter. Then drag them into the order you want.</span>' +
        '<div class="eoy-drop__starts" role="group" aria-label="Start from a quick start"><em>Or start with</em>' +
          PRESETS.slice(0, 3).map(function (p, n) { return '<button type="button" data-preset="' + n + '" title="' + e(p.hint) + '">' + e(p.label) + '</button>'; }).join('') +
        '</div></div>';
    }
    return '<ol class="eoy-picks">' + picks.map(function (i, k) {
      var r = R()[i], defs = fdefs(r), chosen = fchosen(r), p = fpicks(r);
      var open = defs.length && fopen[r.title] === true;
      return '<li class="eoy-pick' + (chosen.length ? ' is-filtered' : '') + '" data-pos="' + k + '">' +
        '<div class="eoy-pick__row">' +
          '<button type="button" class="eoy-pick__grip" data-grab data-grab-pos="' + k + '" aria-label="Move ' + e(r.title) + ': drag, or press the up and down arrow keys" title="Drag to reorder (or use the arrow keys)">' + ICON.grip + '</button>' +
          '<span class="eoy-pick__num" aria-hidden="true">' + (k + 1) + '</span>' + window.emblem(r.icon, 'emblem--eoy') +
          '<span class="eoy-tile__text"><b>' + e(r.title) + '</b><small>' + e(catName(r)) + (!specs()[keyOf(r)] ? ' · year figures not set up yet' : specs()[keyOf(r)].metrics ? ' · ' + addsOf(r).length + ' figure' + (addsOf(r).length === 1 ? '' : 's') + ', this year vs. last' : ' · this year vs. last') + '</small></span>' +
          (defs.length
            ? '<button type="button" class="eoy-fbtn' + (open ? ' is-open' : '') + (chosen.length ? ' is-set' : '') + '" data-fopen="' + k + '" aria-expanded="' + !!open + '" title="' + (open ? 'Hide' : 'Show') + ' this report\'s filters">' +
                ICON.filter + 'Filters' + (chosen.length ? '<i>' + chosen.length + '</i>' : '') + '</button>'
            : '<span class="eoy-nof" title="This report has no filters">No filters</span>') +
          '<span class="eoy-pick__acts">' +
            '<button type="button" data-mv="-1" data-pos="' + k + '" aria-label="Move ' + e(r.title) + ' up"' + (k ? '' : ' disabled') + '>' + ICON.up + '</button>' +
            '<button type="button" data-mv="1" data-pos="' + k + '" aria-label="Move ' + e(r.title) + ' down"' + (k < picks.length - 1 ? '' : ' disabled') + '>' + ICON.down + '</button>' +
            '<button type="button" data-rm="' + k + '" aria-label="Remove ' + e(r.title) + '">' + ICON.x + '</button>' +
          '</span>' +
        '</div>' +
        (open
          ? '<div class="eoy-fpanel" role="group" aria-label="' + e(r.title) + ' filters">' + defs.map(function (f, n) {
              var v = p[f.label];
              return '<div class="eoy-fsel"><span class="eoy-fsel__lbl" id="fl-' + k + '-' + n + '">' + e(f.label) + '</span>' +
                '<button type="button" class="eoy-fsel__btn' + (v && v.length ? ' is-set' : '') + '" data-fsel="' + k + '|' + n + '" aria-haspopup="true" aria-labelledby="fl-' + k + '-' + n + ' fv-' + k + '-' + n + '">' +
                  '<span id="fv-' + k + '-' + n + '">' + e(pickText(v)) + '</span>' + ICON.down + '</button></div>';
            }).join('') +
            (chosen.length ? '<button type="button" class="eoy-link eoy-fclear" data-fclear="' + k + '">Clear filters</button>' : '') + '</div>'
          : chosen.length ? '<p class="eoy-fsum">' + ICON.filter + e(filterLine(chosen)) + '</p>' : '') +
      '</li>';
    }).join('') + '</ol>';
  }
  function yearOptions() {
    var y = new Date().getFullYear(), out = '';
    for (var k = 0; k < 5; k++) out += '<option value="' + (y - k) + '"' + (y - k === set.year ? ' selected' : '') + '>' + (y - k) + ' vs. ' + (y - k - 1) + (k ? '' : ' (year to date)') + '</option>';
    return out;
  }

  function build() {
    var el = document.createElement('div');
    el.className = 'eoy';
    el.id = 'eoy';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'eoyTitle');
    el.innerHTML =
      '<div class="eoy__bar"><button type="button" class="gd__back" data-eoy="close">' + ICON.back + 'Back to reports</button>' +
        '<span class="gd__brand">Year-End Report <span>· Commercialization Reports</span></span>' +
        '<span class="gd__barhint">Press <kbd>Esc</kbd> to close</span></div>' +
      '<div class="eoy__scroll">' +
        '<div class="eoy-build" id="eoyBuild">' +
          '<header class="eoy-build__head"><div class="eoy-build__intro"><h1 id="eoyTitle" tabindex="-1">Build your year-end report</h1>' +
            '<p>Drag the reports you want into your report, put them in order, then build it. Each report shows <strong>this year next to last year</strong>.</p></div>' +
            '<ol class="eoy-steps" id="eoySteps" aria-label="Your progress"></ol></header>' +
          '<div class="eoy-build__grid">' +
            '<section class="eoy-panel eoy-panel--tiles" aria-labelledby="eoyTilesH">' +
              '<div class="eoy-panel__head"><h2 id="eoyTilesH">Report tiles</h2><button type="button" class="eoy-link" data-eoy="all">Add all</button></div>' +
              '<div class="eoy-find"><label class="eoy-find__box">' + '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
                '<input id="eoyFind" type="search" placeholder="Find a report, or a figure like “margin”" aria-label="Find a report tile" autocomplete="off" /></label>' +
                '<div class="eoy-cats" id="eoyCats" role="group" aria-label="Show tiles by category"></div></div>' +
              '<div class="eoy-presets" role="group" aria-labelledby="eoyPresetsH"><span id="eoyPresetsH">Quick start</span>' +
                PRESETS.map(function (p, n) { return '<button type="button" data-preset="' + n + '" title="' + e(p.hint) + '">' + e(p.label) + '</button>'; }).join('') + '</div>' +
              '<div class="eoy-mine" id="eoyMine" role="group" aria-label="Your saved quick starts"></div>' +
              '<ul class="eoy-palette" id="eoyPalette" aria-label="Report tiles: press Enter to add one, or drag it into your report"></ul>' +
              '<div class="eoy-palette__bin" aria-hidden="true">' + ICON.x + '<b>Release to remove</b></div>' +
            '</section>' +
            '<section class="eoy-panel eoy-panel--drop" aria-labelledby="eoyDropH">' +
              '<div class="eoy-bsheet">' +
                '<div class="eoy-bsheet__cover">' +
                  '<span class="eoy-bsheet__tag">Cover</span>' +
                  '<label class="eoy-bsheet__title"><span class="eoy-sr">Report title</span><input id="eoyName" type="text" maxlength="80" /></label>' +
                  '<div class="eoy-bsheet__meta">' +
                    '<label class="eoy-bsheet__field"><span>Years</span><select id="eoyYear">' + yearOptions() + '</select></label>' +
                    '<label class="eoy-bsheet__field"><span>Prepared by <em>(optional)</em></span><input id="eoyBy" type="text" maxlength="80" autocomplete="name" placeholder="Your name" /></label>' +
                  '</div>' +
                '</div>' +
                '<p class="eoy-bsheet__auto">' + ICON.check + '<span id="eoyAuto"></span></p>' +
              '</div>' +
              '<div class="eoy-panel__head eoy-panel__head--picks"><h2 id="eoyDropH">Reports in order <span class="eoy-count" id="eoyCount"></span></h2><button type="button" class="eoy-link" data-eoy="clear">Clear</button></div>' +
              '<div class="eoy-drop" id="eoyDrop"></div>' +
              '<details class="eoy-comm" id="eoyCommBox"><summary>' + ICON.doc + 'Commentary <em>(optional, shown on the summary page)</em></summary>' +
                '<label class="eoy-field eoy-field--full"><span class="eoy-sr">Commentary</span><textarea id="eoyNotes" rows="3" maxlength="1500" placeholder="Context for readers: what drove the year, what to watch next year."></textarea></label></details>' +
              '<details class="eoy-comm eoy-opts" id="eoyOptsBox"><summary>' + ICON.sliders + 'Customize <em id="eoyOptsSum"></em></summary>' +
                '<div class="eoy-opts__body" id="eoyOpts"></div></details>' +
              '<div class="eoy-go"><p class="eoy-go__note" id="eoyGoNote"></p><button type="button" class="btn btn--primary eoy-go__btn" data-eoy="build">' + ICON.doc + 'Build report</button></div>' +
            '</section>' +
          '</div>' +
          '<div class="eoy-undo" id="eoyUndo" role="status" hidden><span id="eoyUndoText"></span><button type="button" data-eoy="undo">Undo</button>' +
            '<button type="button" class="eoy-undo__x" data-eoy="undone" aria-label="Dismiss">' + ICON.x + '</button></div>' +
        '</div>' +
        '<div class="eoy-out" id="eoyOut" hidden>' +
          '<div class="eoy-out__tools"><button type="button" class="btn btn--ghost" data-eoy="edit">' + ICON.back + 'Edit report</button>' +
            '<button type="button" class="btn btn--ghost" data-eoy="customize" title="Choose the pages, parts, table rows, number style and cover extras for the whole report">' + ICON.sliders + 'Customize</button>' +
            '<label class="eoy-goto"><span>Go to</span><select id="eoyGoto" aria-label="Go to a page of the report"></select></label>' +
            '<span class="eoy-out__status" id="eoyStatus" aria-live="polite"></span>' +
            '<button type="button" class="btn btn--ghost" data-eoy="relayout" hidden>Reset layout</button>' +
            '<button type="button" class="btn btn--ghost" data-eoy="restore" hidden>Restore removed</button>' +
            '<button type="button" class="btn btn--ghost eoy-preview" data-eoy="preview" aria-pressed="false" title="See the pages as they will print, without the editing controls">' + ICON.eye + 'Preview</button>' +
            '<button type="button" class="btn btn--ghost" data-eoy="copy" title="Copy the headline numbers, highlights and biggest changes as text, to paste into an email or Teams">' + ICON.doc + 'Copy summary</button>' +
            '<div class="eoy-xp" id="eoyXp"><button type="button" class="btn btn--primary eoy-xp__btn" id="eoyXpBtn" data-eoy="xpmenu" aria-haspopup="menu" aria-expanded="false" aria-controls="eoyXpMenu">' + ICON.drop + 'Export' + ICON.down + '</button>' +
              '<div class="eoy-xp__menu" id="eoyXpMenu" role="menu" aria-labelledby="eoyXpBtn" hidden>' +
                xpItem('pdf', ICON.doc, 'Save as PDF', 'In the print window, pick Save as PDF') +
                xpItem('print', ICON.print, 'Print', 'Send the pages to a printer') +
                xpItem('excel', ICON.excel, 'Download Excel', 'Every table and chart, a sheet per report') +
                xpItem('pptx', ICON.slides, 'Download PowerPoint', 'Presentation-ready slides, charts editable') +
              '</div></div></div>' +
          '<div class="eoy-doc" id="eoyDoc"></div>' +
        '</div>' +
      '</div>' +
      '<div class="eoy-pop" id="eoyPop" role="dialog" hidden></div>' +
      '<div class="eoy__live" aria-live="polite" id="eoyLive"></div>';
    document.body.appendChild(el);
    wire(el);
    return el;
  }

  function q(id) { return root.querySelector('#' + id); }
  function announce(t) { var l = q('eoyLive'); l.textContent = ''; setTimeout(function () { l.textContent = t; }, 30); }
  function stepsHTML() {
    var n = picks.length, nf = picks.filter(function (i) { return fchosen(R()[i]).length; }).length;
    var st = [
      { done: n > 0, t: 'Pick reports', s: n ? n + ' picked' : 'or a quick start' },
      { done: nf > 0, t: 'Filter', s: nf ? nf + ' filtered' : 'optional' },
      { done: false, now: n > 0, t: 'Build', s: n ? 'ready' : 'then print, Excel or copy' }
    ];
    return st.map(function (x, k) {
      return '<li class="' + (x.done ? 'is-done' : x.now ? 'is-now' : '') + '"><b>' + (x.done ? ICON.check : k + 1) + '</b><span><strong>' + x.t + '</strong><small>' + x.s + '</small></span></li>';
    }).join('');
  }
  function drawPalette() {
    q('eoyCats').innerHTML = catsHTML();
    q('eoyPalette').innerHTML = paletteHTML();
  }

  function optVal(path) { return path.indexOf('parts.') === 0 ? set.opt.parts[path.slice(6)] : set.opt[path]; }
  function optsHTML() {
    var o = set.opt, n = optChanges(o);
    var cb = function (path, label, hint) {
      return '<label class="eoy-opt"><input type="checkbox" data-opt="' + path + '"' + (optVal(path) ? ' checked' : '') + ' />' +
        '<span>' + e(label) + (hint ? '<small>' + e(hint) + '</small>' : '') + '</span></label>';
    };
    var sel = function (path, label, list) {
      return '<label class="eoy-opt eoy-opt--sel"><span>' + e(label) + '</span><select data-opt="' + path + '">' + list.map(function (x) {
        return '<option value="' + e(x[0]) + '"' + (String(o[path]) === String(x[0]) ? ' selected' : '') + '>' + e(x[1]) + '</option>';
      }).join('') + '</select></label>';
    };
    return '<p class="eoy-opts__intro">Set up the whole report here. After you build it you can still drag, resize, rename or remove any part of a page, and those edits are kept in this browser.</p>' +
      '<div class="eoy-opts__grid">' +
        '<fieldset class="eoy-opts__grp"><legend>Pages made for you</legend>' +
          cb('contents', 'Contents', 'on the cover') +
          cb('exec', 'Executive summary', 'headline numbers and highlights') +
          cb('watch', 'Where to focus', 'measures behind last year, biggest dollar changes') +
        '</fieldset>' +
        '<fieldset class="eoy-opts__grp"><legend>On each report\'s page</legend>' +
          cb('parts.kpis', 'Number cards') + cb('parts.metrics', 'Key figures table') + cb('parts.chart', 'Monthly chart') +
          cb('parts.tables', 'Ranked tables', 'top names, gains and drops') + cb('parts.snap', 'Today box', 'where a report has one') +
          cb('parts.hl', 'Highlights') + cb('parts.note', 'Notes box', 'for your own comments') +
        '</fieldset>' +
        '<fieldset class="eoy-opts__grp"><legend>Numbers, tables and charts</legend>' +
          sel('nums', 'Numbers', [['exact', 'Exact ($2,281,450)'], ['short', 'Rounded ($2.28M)']]) +
          sel('rows', 'Rows in each table', [[5, '5'], [10, '10'], [15, '15'], [25, '25']]) +
          sel('table', 'Tables start on', [['top', 'Top rows this year'], ['gains', 'Biggest gains'], ['drops', 'Biggest drops']]) +
          sel('chart', 'Charts start as', [['month', 'Monthly'], ['run', 'Running total']]) +
          cb('pace', 'Full-year pace', 'estimate for a year still under way') +
        '</fieldset>' +
        '<fieldset class="eoy-opts__grp"><legend>Cover</legend>' +
          '<label class="eoy-opt eoy-opt--text"><span>Subtitle <em>(optional)</em></span><input type="text" data-opt="sub" maxlength="100" placeholder="e.g. Board review, January" value="' + e(o.sub) + '" /></label>' +
          cb('conf', 'Mark as Confidential', 'on the cover and every page') +
        '</fieldset>' +
      '</div>' +
      '<div class="eoy-opts__foot"><span>' + (n ? n + ' change' + (n === 1 ? '' : 's') + ' from the standard report' : 'Standard report') + '</span>' +
        '<button type="button" class="eoy-link" data-eoy="optreset"' + (n ? '' : ' disabled') + '>Reset to standard</button></div>';
  }
  function drawOpts(force) {
    var box = q('eoyOpts'), n = optChanges(set.opt);
    q('eoyOptsSum').textContent = n ? '(' + n + ' change' + (n === 1 ? '' : 's') + ')' : '(pages, parts, numbers, cover)';
    q('eoyOptsBox').classList.toggle('is-set', n > 0);
    var o = set.opt, pages = [o.contents && 'Contents', o.exec && 'an Executive summary', o.watch && 'Where to focus'].filter(Boolean);
    q('eoyAuto').innerHTML = pages.length
      ? '<b>Made for you:</b> ' + e(pages.length > 1 ? pages.slice(0, -1).join(', ') + ' and ' + pages[pages.length - 1] : pages[0]) + ', from the reports you add.'
      : '<b>No summary pages:</b> just the cover and your reports. Turn pages on under Customize.';
    if (!force && box.contains(document.activeElement)) return;
    box.innerHTML = optsHTML();
  }
  function setOpt(path, v) {
    if (path.indexOf('parts.') === 0) set.opt.parts[path.slice(6)] = v; else set.opt[path] = v;
    save();
  }
  function drawBuilder(focusSel) {
    drawPalette();
    q('eoyDrop').innerHTML = picksHTML();
    q('eoyDrop').classList.toggle('has-picks', picks.length > 0);
    q('eoyCount').textContent = picks.length ? picks.length : '';
    q('eoySteps').innerHTML = stepsHTML();
    var go = root.querySelector('[data-eoy="build"]');
    go.disabled = !picks.length;
    var nf = picks.filter(function (i) { return fchosen(R()[i]).length; }).length;
    var oc = optChanges(set.opt);
    q('eoyGoNote').innerHTML = picks.length
      ? '<b>' + picks.length + ' report' + (picks.length === 1 ? '' : 's') + '</b> · ' + set.year + ' vs. ' + (set.year - 1) + (nf ? ' · ' + nf + ' filtered' : ' · company-wide') +
        (oc ? ' · ' + oc + ' customized' : '')
      : 'Add at least one report tile.';
    if (set.notes && !q('eoyCommBox').open) q('eoyCommBox').open = true;
    drawOpts();
    drawMine();
    if (focusSel) { var f = root.querySelector(focusSel); if (f) f.focus(); }
    save();
  }
  var undoSnap = null, undoTimer = null;
  function remember() { return { picks: picks.slice(), filters: JSON.parse(JSON.stringify(set.filters)) }; }
  function offerUndo(snap, text) {
    undoSnap = snap;
    q('eoyUndoText').textContent = text;
    var box = q('eoyUndo');
    box.hidden = false;
    box.classList.remove('is-in'); void box.offsetWidth; box.classList.add('is-in');
    clearTimeout(undoTimer);
    undoTimer = setTimeout(dropUndo, 7000);
  }
  function dropUndo() { undoSnap = null; clearTimeout(undoTimer); if (root) q('eoyUndo').hidden = true; }
  function undo() {
    if (!undoSnap) return;
    picks = undoSnap.picks; set.filters = undoSnap.filters;
    dropUndo();
    drawBuilder();
    announce('Undone. ' + picks.length + ' report' + (picks.length === 1 ? '' : 's') + ' in your report.');
  }
  function add(i, at) {
    var was = picks.indexOf(i);
    if (was !== -1) { picks.splice(was, 1); if (at !== undefined && at > was) at--; }
    picks.splice(at === undefined ? picks.length : Math.max(0, Math.min(at, picks.length)), 0, i);
    drawBuilder();
    var li = root.querySelector('.eoy-pick[data-pos="' + picks.indexOf(i) + '"]');
    if (li) li.classList.add('is-new');
    announce(was === -1 ? 'Added ' + R()[i].title + '. ' + picks.length + ' in your report.' : 'Moved ' + R()[i].title + ' to position ' + (picks.indexOf(i) + 1) + '.');
  }
  function removeAt(k) {
    var snap = remember(), i = picks[k];
    picks.splice(k, 1);
    drawBuilder();
    offerUndo(snap, 'Removed ' + R()[i].title + '.');
    announce('Removed ' + R()[i].title + '. Press Control Z to undo.');
  }

  var pop = null;
  var POP_MAX = 300;
  function openPop(k, n, btn) {
    var r = R()[picks[k]], f = fdefs(r)[n], box = q('eoyPop');
    pop = { r: r, f: f, k: k, n: n, values: null, q: '', btn: btn };
    box.setAttribute('aria-label', f.label + ' filter for ' + r.title);
    box.innerHTML = '<div class="eoy-pop__head"><b>' + e(f.label) + '</b><span>' + e(r.title) + '</span></div>' +
      '<input type="search" class="eoy-pop__find" placeholder="Search" aria-label="Search ' + e(f.label) + '" autocomplete="off" />' +
      '<div class="eoy-pop__acts"><button type="button" data-pop="all" hidden>Select all matching</button><button type="button" data-pop="clear">Clear (All)</button></div>' +
      '<div class="eoy-pop__list" role="group" aria-label="' + e(f.label) + ' values"><p class="eoy-pop__msg">Loading…</p></div>' +
      '<div class="eoy-pop__foot"><span class="eoy-pop__count"></span><button type="button" class="btn btn--primary" data-pop="done">Done</button></div>';
    box.hidden = false;
    placePop();
    btn.setAttribute('aria-expanded', 'true');
    box.querySelector('.eoy-pop__find').focus();
    var hasDomo = window.domo && typeof window.domo.post === 'function';
    if (!hasDomo) { drawPopList('Filter values load when this app runs in Domo.'); return; }
    var mine = pop;
    filterValues(fdataset(r), f).then(function (res) {
      if (pop !== mine) return;
      if (res.missing) { drawPopList('This filter\'s column is not in the dataset.'); return; }
      pop.values = res.values;
      drawPopList();
    }, function () { if (pop === mine) drawPopList('The values could not load. Try again in a moment.'); });
  }
  function placePop() {
    var box = q('eoyPop'), b = pop.btn.getBoundingClientRect(), w = Math.max(280, Math.min(360, b.width + 60));
    var left = Math.min(Math.max(8, b.left), window.innerWidth - w - 8), h = box.offsetHeight;
    var top = b.bottom + 6 + h > window.innerHeight - 8 ? Math.max(8, b.top - 6 - h) : b.bottom + 6;
    box.style.cssText = 'left:' + left + 'px;top:' + top + 'px;width:' + w + 'px';
  }
  function popPicked() { return (fpicks(pop.r)[pop.f.label] || []).slice(); }
  function setPopPicked(list) {
    var all = set.filters[pop.r.title] || (set.filters[pop.r.title] = {});
    if (!list.length || (pop.values && list.length >= pop.values.length)) delete all[pop.f.label];
    else all[pop.f.label] = list;
    if (!Object.keys(all).length) delete set.filters[pop.r.title];
    var lbl = root.querySelector('#fv-' + pop.k + '-' + pop.n);
    if (lbl) { lbl.textContent = pickText(fpicks(pop.r)[pop.f.label]); lbl.parentNode.classList.toggle('is-set', !!fpicks(pop.r)[pop.f.label]); }
    save();
  }
  function popMatches() {
    var t = pop.q.trim().toLowerCase();
    return (pop.values || []).filter(function (v) { return !t || v.toLowerCase().indexOf(t) !== -1; });
  }
  function drawPopList(msg) {
    var box = q('eoyPop'), list = box.querySelector('.eoy-pop__list'), count = box.querySelector('.eoy-pop__count');
    if (msg) { list.innerHTML = '<p class="eoy-pop__msg">' + e(msg) + '</p>'; count.textContent = ''; return; }
    var picked = {}, sel = popPicked(), m = popMatches();
    sel.forEach(function (v) { picked[v] = true; });
    list.innerHTML = m.length ? m.slice(0, POP_MAX).map(function (v) {
      return '<label class="eoy-pop__opt"><input type="checkbox" value="' + e(v) + '"' + (picked[v] ? ' checked' : '') + ' /><span>' + e(v) + '</span></label>';
    }).join('') + (m.length > POP_MAX ? '<p class="eoy-pop__msg">Showing ' + POP_MAX + ' of ' + m.length + '. Type to narrow the list.</p>' : '')
      : '<p class="eoy-pop__msg">No matches</p>';
    count.textContent = sel.length ? sel.length + ' selected' : 'Nothing ticked: All';
    box.querySelector('[data-pop="all"]').hidden = !pop.q.trim() || !m.length;
  }
  function closePop(refocus) {
    if (!pop) return;
    var k = pop.k, n = pop.n;
    pop.btn.setAttribute('aria-expanded', 'false');
    pop = null;
    q('eoyPop').hidden = true;
    drawBuilder(refocus ? '[data-fsel="' + k + '|' + n + '"]' : null);
  }

  function wire(el) {
    el.addEventListener('mousedown', function (ev) {
      if (pop && !ev.target.closest('#eoyPop') && !ev.target.closest('[data-fsel]')) closePop(false);
      if (xpOpen() && !ev.target.closest('#eoyXp')) xpClose(false);
    });
    el.querySelector('.eoy__scroll').addEventListener('scroll', function () { if (pop) closePop(false); });
    el.addEventListener('change', function (ev) {
      if (!pop || !ev.target.closest('#eoyPop') || ev.target.type !== 'checkbox') return;
      var list = popPicked(), v = ev.target.value, at = list.indexOf(v);
      if (ev.target.checked && at === -1) list.push(v);
      if (!ev.target.checked && at !== -1) list.splice(at, 1);
      setPopPicked(list);
      q('eoyPop').querySelector('.eoy-pop__count').textContent = list.length ? list.length + ' selected' : 'Nothing ticked: All';
    });
    el.addEventListener('input', function (ev) {
      if (!pop || !ev.target.classList.contains('eoy-pop__find')) return;
      pop.q = ev.target.value;
      if (pop.values) drawPopList();
    });
    el.addEventListener('click', function (ev) {
      var pb = ev.target.closest('[data-pop]');
      if (pb && pop) {
        var act = pb.getAttribute('data-pop');
        if (act === 'done') { closePop(true); return; }
        if (act === 'clear') setPopPicked([]);
        if (act === 'all') {
          var cur = popPicked();
          popMatches().forEach(function (v) { if (cur.indexOf(v) === -1) cur.push(v); });
          setPopPicked(cur);
        }
        if (pop.values) drawPopList();
        return;
      }
      var fs = ev.target.closest('[data-fsel]');
      if (fs) {
        var parts = fs.getAttribute('data-fsel').split('|').map(Number), same = pop && pop.k === parts[0] && pop.n === parts[1];
        if (pop) closePop(false);
        if (!same) openPop(parts[0], parts[1], root.querySelector('[data-fsel="' + parts.join('|') + '"]'));
        return;
      }
      var fo = ev.target.closest('[data-fopen]');
      if (fo) {
        var rt = R()[picks[Number(fo.getAttribute('data-fopen'))]].title;
        fopen[rt] = fopen[rt] !== true;
        drawBuilder('[data-fopen="' + fo.getAttribute('data-fopen') + '"]');
        return;
      }
      var fc = ev.target.closest('[data-fclear]');
      if (fc) {
        var r2 = R()[picks[Number(fc.getAttribute('data-fclear'))]];
        delete set.filters[r2.title];
        drawBuilder('[data-fopen="' + fc.getAttribute('data-fclear') + '"]');
        announce('Filters cleared for ' + r2.title + '.');
        return;
      }
    });
    el.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-pop],[data-fsel],[data-fopen],[data-fclear]')) return;
      var go = ev.target.closest('[data-goto]');
      if (go) { ev.preventDefault(); goTo(go.getAttribute('data-goto')); return; }
      var mp = ev.target.closest('[data-mine]');
      if (mp) { applyMine(Number(mp.getAttribute('data-mine'))); return; }
      var md = ev.target.closest('[data-mine-del]');
      if (md) { deleteMine(Number(md.getAttribute('data-mine-del'))); return; }
      var ms = ev.target.closest('[data-mine-act]');
      if (ms) { mineAction(ms.getAttribute('data-mine-act')); return; }
      var w = ev.target.closest('[data-wide]');
      if (w && built) {
        var wid = w.getAttribute('data-wide'), wasWide = /^Make half/.test(w.getAttribute('title'));
        built.width[wid] = wasWide ? 'half' : 'full';
        redrawPage(pageOf(wid));
        layoutButton();
        var again = root.querySelector('[data-wide="' + wid + '"]');
        if (again) again.focus({ preventScroll: true });
        announce(wasWide ? 'Half width. It sits beside the next half-width part.' : 'Full width.');
        return;
      }
      if (ev.target.closest('[data-move]')) return;
      var x = ev.target.closest('[data-hide]');
      if (x && built) {
        var id = x.getAttribute('data-hide'), what = (x.getAttribute('aria-label') || '').replace(/^Remove /, '');
        built.hidden[id] = true;
        redrawPart(id);
        restoreButton();
        root.querySelector('[data-eoy="restore"]').focus();
        announce('Removed ' + what + '. Select Restore removed to bring it back.');
        return;
      }
      var ps = ev.target.closest('[data-preset]');
      if (ps) { applyPreset(Number(ps.getAttribute('data-preset'))); return; }
      var cb = ev.target.closest('[data-cat]');
      if (cb) {
        findCat = cb.getAttribute('data-cat');
        drawPalette();
        var cagain = root.querySelector('[data-cat="' + findCat + '"]');
        if (cagain) cagain.focus();
        announce(root.querySelectorAll('.eoy-tile').length + ' report tiles shown.');
        return;
      }
      if (ev.target.closest('[data-grab-pos]')) return;
      var vb = ev.target.closest('[data-view]');
      if (vb && built) {
        var vp = vb.getAttribute('data-view').split('|');
        built.view[vp[0]] = vp[1];
        redrawPart(vp[0]);
        var vagain = root.querySelector('[data-view="' + vp[0] + '|' + vp[1] + '"]');
        if (vagain) vagain.focus({ preventScroll: true });
        announce(vb.textContent + ' shown.');
        return;
      }
      var t = ev.target.closest('[data-eoy],[data-add],[data-mv],[data-rm]');
      if (!t) {
        var tile = ev.target.closest('.eoy-tile');
        if (tile) add(Number(tile.getAttribute('data-i')));
        return;
      }
      if (t.hasAttribute('data-add')) { add(Number(t.getAttribute('data-add'))); return; }
      if (t.hasAttribute('data-mv')) {
        var k = Number(t.getAttribute('data-pos')), to = k + Number(t.getAttribute('data-mv'));
        var i = picks.splice(k, 1)[0]; picks.splice(to, 0, i);
        drawBuilder();
        var item = root.querySelector('.eoy-pick[data-pos="' + to + '"]');
        var fb = item && (item.querySelector('[data-mv="' + t.getAttribute('data-mv') + '"]:not([disabled])') || item.querySelector('[data-mv]:not([disabled])'));
        if (fb) fb.focus();
        announce('Moved ' + R()[i].title + ' to position ' + (to + 1) + '.');
        return;
      }
      if (t.hasAttribute('data-rm')) { removeAt(Number(t.getAttribute('data-rm'))); var nx = root.querySelector('.eoy-pick [data-rm]') || root.querySelector('.eoy-tile'); if (nx) nx.focus(); return; }
      var a = t.getAttribute('data-eoy');
      if (a === 'close') closeEoy();
      else if (a === 'all') { choices().forEach(function (i) { if (picks.indexOf(i) === -1 && specs()[keyOf(R()[i])]) picks.push(i); }); drawBuilder(); flashPicks(); announce('Added every report. ' + picks.length + ' in your report.'); }
      else if (a === 'clear') {
        if (!picks.length) return;
        var snap = remember(), had = picks.length;
        picks = []; drawBuilder();
        offerUndo(snap, 'Cleared ' + had + ' report' + (had === 1 ? '' : 's') + '.');
        announce('Your report is empty. Press Control Z to undo.');
      }
      else if (a === 'undo') undo();
      else if (a === 'undone') dropUndo();
      else if (a === 'unfind') { findText = ''; findCat = 'all'; q('eoyFind').value = ''; drawPalette(); q('eoyFind').focus(); }
      else if (a === 'build') makeReport();      else if (a === 'edit') showBuilder();
      else if (a === 'customize') {
        showBuilder();
        var box = q('eoyOptsBox');
        box.open = true;
        box.scrollIntoView({ block: 'center' });
        box.querySelector('summary').focus({ preventScroll: true });
      }
      else if (a === 'optreset') {
        set.opt = normOpt(null);
        save();
        drawOpts(true);
        drawBuilder();
        var sm = q('eoyOptsBox').querySelector('summary');
        if (sm) sm.focus();
        announce('Customize options are back to the standard report.');
      }
      else if (a === 'relayout') {
        built.order = {}; built.width = {};
        drawPages();
        layoutButton();
        q('eoyStatus').textContent = 'Every page is back to its starting layout.';
      }
      else if (a === 'restore') {
        built.hidden = {};
        drawPages();
        restoreButton();
        q('eoyStatus').textContent = 'Every removed part is back.';
      }
      else if (a === 'preview') {
        var on = !q('eoyDoc').classList.contains('is-preview');
        setPreview(on);
        q('eoyStatus').textContent = on ? 'Preview: the pages as they will print. Select Back to editing to change them.' : READY;
      }
      else if (a === 'copy') copySummary();
      else if (a === 'xpmenu') xpToggle();
      else if (a === 'xp-pdf') { xpClose(true); printReport('pdf'); }
      else if (a === 'xp-print') { xpClose(true); printReport('print'); }
      else if (a === 'xp-excel') { xpClose(true); excelReport(q('eoyXpBtn')); }
      else if (a === 'xp-pptx') { xpClose(true); pptxReport(q('eoyXpBtn')); }
    });
    el.addEventListener('keydown', function (ev) {
      ev.stopPropagation();
      if (pop && ev.key === 'Escape') { ev.preventDefault(); closePop(true); return; }
      if (xpOpen()) {
        if (ev.key === 'Escape') { ev.preventDefault(); xpClose(true); return; }
        if (ev.key === 'Tab') { xpClose(false); }
        else if (/^(ArrowDown|ArrowUp|Home|End)$/.test(ev.key)) { ev.preventDefault(); xpMove(ev.key); return; }
      }
      if (dnd && dnd.started && ev.key === 'Escape') { ev.preventDefault(); cancelDrag(); return; }
      if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && (ev.key === 'z' || ev.key === 'Z') && undoSnap && !q('eoyBuild').hidden &&
          !/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) { ev.preventDefault(); undo(); return; }
      var gp = ev.target.closest && ev.target.closest('[data-grab-pos]');
      if (gp && /^(ArrowUp|ArrowDown|Home|End)$/.test(ev.key)) {
        ev.preventDefault();
        var from = Number(gp.getAttribute('data-grab-pos'));
        var to2 = ev.key === 'Home' ? 0 : ev.key === 'End' ? picks.length - 1 : from + (ev.key === 'ArrowUp' ? -1 : 1);
        if (to2 < 0 || to2 >= picks.length || to2 === from) return;
        movePick(from, to2);
        var g2 = root.querySelector('[data-grab-pos="' + to2 + '"]');
        if (g2) g2.focus();
        announce('Moved ' + R()[picks[to2]].title + ' to position ' + (to2 + 1) + ' of ' + picks.length + '.');
        return;
      }
      var grip = ev.target.closest && ev.target.closest('[data-move]');
      if (grip && /^Arrow(Up|Down|Left|Right)$/.test(ev.key)) {
        ev.preventDefault();
        movePart(grip.getAttribute('data-move'), /Up|Left/.test(ev.key) ? -1 : 1);
        return;
      }
      if (ev.target.isContentEditable && ev.target.hasAttribute('data-name')) {
        if (ev.key === 'Enter' || ev.key === 'Escape') { ev.preventDefault(); ev.target.blur(); }
        return;
      }
      if (ev.target.isContentEditable && ev.target.hasAttribute('data-note')) {
        if (ev.key === 'Escape') { ev.preventDefault(); ev.target.blur(); }
        return;
      }
      if (ev.target.id === 'eoyMineName') {
        if (ev.key === 'Enter') { ev.preventDefault(); mineAction('save'); }
        else if (ev.key === 'Escape') { ev.preventDefault(); mineAction('cancel'); }
        return;
      }
      if (ev.key === 'Escape') { if (!q('eoyOut').hidden) showBuilder(); else closeEoy(); return; }
      var tile = ev.target.closest && ev.target.closest('.eoy-tile');
      if (tile && ev.target === tile && (ev.key === 'Enter' || ev.key === ' ')) {
        ev.preventDefault();
        var i = Number(tile.getAttribute('data-i'));
        add(i);
        var again = root.querySelector('.eoy-tile[data-i="' + i + '"]');
        if (again) again.focus();
        return;
      }
      if (ev.key !== 'Tab') return;
      var f = [].filter.call(el.querySelectorAll('button:not([disabled]), input, select, textarea, [tabindex="0"]'), function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      if (ev.shiftKey && document.activeElement === f[0]) { ev.preventDefault(); f[f.length - 1].focus(); }
      else if (!ev.shiftKey && document.activeElement === f[f.length - 1]) { ev.preventDefault(); f[0].focus(); }
    });
    el.addEventListener('input', function (ev) {
      var h = ev.target.closest && ev.target.closest('[data-name]');
      if (!h || !built) return;
      var id = h.getAttribute('data-name'), text = h.textContent.replace(/\s+/g, ' ');
      built.names[id] = text;
      if (id === 'title') {
        built.title = text.trim() || h.getAttribute('data-def');
        [].forEach.call(root.querySelectorAll('.eoy-page__foot span:first-child'), function (f) { f.textContent = built.title; });
      }
      var m = id.match(/^(\d+):title$/);
      if (m) { var tc = root.querySelector('[data-toc="' + m[1] + '"]'); if (tc) tc.textContent = text; drawExec(); drawWatch(); }
      if (id === 'x:title' || id === 'w:title') { var tp = root.querySelector('[data-toc="' + id.charAt(0) + '"]'); if (tp) tp.textContent = text; }
    });
    el.addEventListener('input', function (ev) {
      var n = ev.target.closest && ev.target.closest('[data-note]');
      if (!n || !built) return;
      built.secNotes[n.getAttribute('data-note')] = n.innerText.replace(/ /g, ' ');
      n.parentNode.classList.toggle('is-empty', !n.innerText.trim());
    });
    el.addEventListener('focusout', function (ev) {
      var n = ev.target.closest && ev.target.closest('[data-note]');
      if (!n || !built) return;
      var k = n.getAttribute('data-note'), t = n.innerText.replace(/ /g, ' ').replace(/\n{3,}/g, '\n\n').trim();
      if (t) built.secNotes[k] = t; else { delete built.secNotes[k]; n.innerHTML = ''; }
      n.parentNode.classList.toggle('is-empty', !t);
      setTimeout(function () { var p = built.pending; built.pending = {}; Object.keys(p).forEach(function (key) { redrawPage(String(key)); }); }, 0);
    });
    el.addEventListener('focusout', function (ev) {
      var h = ev.target.closest && ev.target.closest('[data-name]');
      if (!h || !built) return;
      var id = h.getAttribute('data-name');
      if (!h.textContent.trim()) {
        delete built.names[id];
        h.textContent = h.getAttribute('data-def');
        if (id === 'title') { built.title = h.textContent; [].forEach.call(root.querySelectorAll('.eoy-page__foot span:first-child'), function (f) { f.textContent = built.title; }); }
        var m = id.match(/^(\d+):title$/);
        if (m) { var tc = root.querySelector('[data-toc="' + m[1] + '"]'); if (tc) tc.textContent = h.textContent; }
      } else built.names[id] = h.textContent.trim();
      setTimeout(function () {
        var p = built.pending; built.pending = {};
        Object.keys(p).forEach(function (key) { redrawPage(String(key)); });
        if (/^\d+:title$/.test(id)) { drawExec(); drawWatch(); }
        if (/^(\d+|x|w):title$/.test(id)) fillGoto();
      }, 0);
    });
    el.addEventListener('paste', function (ev) {
      if (!ev.target.closest) return;
      var isNote = !!ev.target.closest('[data-note]');
      if (!isNote && !ev.target.closest('[data-name]')) return;
      ev.preventDefault();
      var raw = (ev.clipboardData || window.clipboardData).getData('text');
      var t = isNote ? raw.replace(/\r\n?/g, '\n') : raw.replace(/\s+/g, ' ');
      if (document.queryCommandSupported && document.queryCommandSupported('insertText')) document.execCommand('insertText', false, t);
    });
    el.addEventListener('input', function (ev) {
      if (ev.target.id === 'eoyFind') { findText = ev.target.value; drawPalette(); return; }
      if (ev.target.id === 'eoyName') { set.title = ev.target.value; titleTouched = ev.target.value.trim() !== ''; save(); }
      else if (ev.target.id === 'eoyBy') { set.by = ev.target.value; save(); }
      else if (ev.target.id === 'eoyNotes') { set.notes = ev.target.value; save(); }
    });
    el.addEventListener('change', function (ev) {
      var o = ev.target.closest && ev.target.closest('[data-opt]');
      if (!o) return;
      var path = o.getAttribute('data-opt');
      if (path === 'sub') { setOpt('sub', o.value.trim()); drawBuilder(); return; }
      setOpt(path, o.type === 'checkbox' ? o.checked : path === 'rows' ? Number(o.value) : o.value);
      drawOpts(true);
      drawBuilder();
      var again = root.querySelector('[data-opt="' + path + '"]');
      if (again) again.focus();
      var lbl = o.closest('label');
      announce((lbl ? lbl.textContent.replace(/\s+/g, ' ').trim() : path) + (o.type === 'checkbox' ? (o.checked ? ': on.' : ': off.') : ': ' + o.options[o.selectedIndex].text + '.'));
    });
    el.addEventListener('input', function (ev) {
      if (ev.target.getAttribute && ev.target.getAttribute('data-opt') === 'sub') { set.opt.sub = ev.target.value; save(); drawOpts(); }
    });
    ['click', 'focusout', 'drop', 'keyup'].forEach(function (type) {
      el.addEventListener(type, function () {
        if (!built || q('eoyOut').hidden) return;
        clearTimeout(editTimer);
        editTimer = setTimeout(saveEdits, 400);
      });
    });
    el.addEventListener('change', function (ev) {
      if (ev.target.id === 'eoyGoto') { var to = ev.target.value; ev.target.value = ''; if (to) goTo(to); return; }
      if (ev.target.id !== 'eoyYear') return;
      set.year = Number(ev.target.value);
      if (!titleTouched) q('eoyName').value = defaultTitle();
      drawBuilder();
    });

    var partDrag = null;
    var clearMarks = function () { [].forEach.call(el.querySelectorAll('.is-drop-before, .is-drop-after'), function (x) { x.classList.remove('is-drop-before', 'is-drop-after'); }); };
    var dropSpot = function (ev) {
      var t = ev.target.closest && ev.target.closest('[data-part]');
      if (!partDrag || !t || t.getAttribute('data-part') === partDrag || pageOf(t.getAttribute('data-part')) !== pageOf(partDrag)) return null;
      var r = t.getBoundingClientRect();
      var after = t.classList.contains('eoy-part--half') ? ev.clientX > r.left + r.width / 2 : ev.clientY > r.top + r.height / 2;
      return { el: t, id: t.getAttribute('data-part'), after: after };
    };
    el.addEventListener('dragstart', function (ev) {
      var g = ev.target.closest && ev.target.closest('[data-move]');
      if (!g) return;
      partDrag = g.getAttribute('data-move');
      var part = g.closest('[data-part]');
      part.classList.add('is-moving');
      el.classList.add('is-moving-part');
      ev.dataTransfer.effectAllowed = 'move';
      try { ev.dataTransfer.setData('text/plain', 'part'); ev.dataTransfer.setDragImage(part, 24, 24); } catch (x) {  }
    });
    el.addEventListener('dragover', function (ev) {
      if (!partDrag) return;
      var spot = dropSpot(ev);
      clearMarks();
      if (!spot) return;
      ev.preventDefault();
      ev.dataTransfer.dropEffect = 'move';
      spot.el.classList.add(spot.after ? 'is-drop-after' : 'is-drop-before');
    });
    var endPartDrag = function () {
      partDrag = null;
      clearMarks();
      el.classList.remove('is-moving-part');
      [].forEach.call(el.querySelectorAll('.is-moving'), function (x) { x.classList.remove('is-moving'); });
    };
    el.addEventListener('drop', function (ev) {
      if (!partDrag) return;
      var spot = dropSpot(ev), id = partDrag;
      ev.preventDefault();
      endPartDrag();
      if (spot) movePart(id, spot.id, spot.after);
    });
    el.addEventListener('dragend', function () { if (partDrag) endPartDrag(); });
    el.addEventListener('pointerdown', pointerDown);
    el.addEventListener('click', function (ev) {
      if (!swallowClick || !ev.isTrusted) return;
      var fresh = Date.now() - swallowClick < 400;
      swallowClick = 0;
      if (fresh) { ev.stopPropagation(); ev.preventDefault(); }
    }, true);
  }

  var dnd = null, swallowClick = 0;
  function pointerDown(ev) {
    if (dnd || (ev.pointerType === 'mouse' && ev.button !== 0) || q('eoyBuild').hidden) return;
    var grab = ev.target.closest('[data-grab]'), tile = ev.target.closest('.eoy-tile'), pick = ev.target.closest('.eoy-pick');
    if (!tile && !pick) return;
    if (!grab && ev.target.closest('button, input, select, textarea, a, .eoy-fpanel, .eoy-fsum')) return;
    if (ev.pointerType !== 'mouse' && !grab) return;
    var src = tile || pick;
    dnd = {
      kind: tile ? 'add' : 'move', src: src, id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, x: ev.clientX, y: ev.clientY,
      i: tile ? Number(tile.getAttribute('data-i')) : picks[Number(pick.getAttribute('data-pos'))],
      pos: pick ? Number(pick.getAttribute('data-pos')) : -1, started: false, tilt: 0
    };
    if (grab && ev.pointerType !== 'mouse') ev.preventDefault();
    document.addEventListener('pointermove', pointerMove);
    document.addEventListener('pointerup', pointerUp);
    document.addEventListener('pointercancel', pointerCancel);
  }
  function pointerMove(ev) {
    if (!dnd || ev.pointerId !== dnd.id) return;
    var dx = ev.clientX - dnd.x, vx = dx;
    dnd.x = ev.clientX; dnd.y = ev.clientY;
    if (!dnd.started) {
      if (Math.abs(dnd.x - dnd.x0) + Math.abs(dnd.y - dnd.y0) < 6) return;
      startDrag();
    }
    ev.preventDefault();
    dnd.tilt = Math.max(-4, Math.min(4, dnd.tilt * 0.7 + vx * 0.25));
    placeGhost();
    track();
  }
  function startDrag() {
    var d = dnd, rect = (d.kind === 'move' ? d.src.querySelector('.eoy-pick__row') : d.src).getBoundingClientRect();
    d.started = true;
    d.offX = d.x0 - rect.left; d.offY = d.y0 - rect.top;
    if (pop) closePop(false);
    dropUndo();
    var g = document.createElement('div');
    g.className = 'eoy-ghost eoy-ghost--' + d.kind;
    g.innerHTML = (d.kind === 'move' ? d.src.querySelector('.eoy-pick__row') : d.src).innerHTML;
    g.style.width = Math.min(rect.width, 460) + 'px';
    g.setAttribute('aria-hidden', 'true');
    root.appendChild(g);
    d.ghost = g; d.w = Math.min(rect.width, 460); d.h = rect.height;
    if (d.offX > d.w) d.offX = d.w / 2;
    root.classList.add('is-dnd', 'is-dnd-' + d.kind);
    if (d.kind === 'move') { d.ph = d.src; d.ph.classList.add('is-lifted'); }
    else { d.src.classList.add('is-lifted'); d.ph = document.createElement('li'); d.ph.className = 'eoy-gap'; d.ph.setAttribute('aria-hidden', 'true'); }
    d.ph.style.setProperty('--gap-h', d.h + 'px');
    announce(d.kind === 'add' ? 'Dragging ' + R()[d.i].title + '. Release over your report to add it.' : 'Dragging ' + R()[d.i].title + '. Release to place it, or over the tiles to remove it.');
    document.addEventListener('keydown', escKey, true);
    scrollLoop();
  }
  function placeGhost() {
    var d = dnd;
    d.ghost.style.transform = 'translate(' + (d.x - d.offX) + 'px,' + (d.y - d.offY) + 'px) rotate(' + d.tilt.toFixed(2) + 'deg)';
  }
  function zoneAt(x, y) {
    var at = document.elementFromPoint(x, y);
    if (!at || !root.contains(at)) return null;
    if (at.closest('.eoy-panel--drop')) return 'drop';
    if (at.closest('.eoy-panel--tiles')) return 'tiles';
    return null;
  }
  function listEl() { return q('eoyDrop').querySelector('.eoy-picks'); }
  function gapIndex(list, y) {
    var top = list.getBoundingClientRect().top, rows = [].filter.call(list.children, function (x) { return x !== dnd.ph; });
    for (var k = 0; k < rows.length; k++) if (y - top < rows[k].offsetTop + rows[k].offsetHeight / 2) return k;
    return rows.length;
  }
  function glide(list, change) {
    var rows = [].slice.call(list.children), before = rows.map(function (r) { return r.getBoundingClientRect().top; });
    change();
    if (reduced()) return;
    rows.forEach(function (r, n) {
      if (!r.isConnected || r === dnd.ph) return;
      var dy = before[n] - r.getBoundingClientRect().top;
      if (!dy) return;
      r.style.transition = 'none';
      r.style.transform = 'translateY(' + dy + 'px)';
      void r.offsetHeight;
      r.style.transition = 'transform .22s cubic-bezier(.2, .8, .2, 1)';
      r.style.transform = '';
    });
  }
  function track() {
    var d = dnd, z = zoneAt(d.x, d.y), drop = q('eoyDrop'), list = listEl();
    d.zone = z;
    drop.classList.toggle('is-over', z === 'drop');
    root.querySelector('.eoy-panel--tiles').classList.toggle('is-bin', z === 'tiles' && d.kind === 'move');
    d.ghost.classList.toggle('is-bin', z === 'tiles' && d.kind === 'move');
    d.ghost.classList.toggle('is-in', z === 'drop');
    if (!list) return;
    if (z === 'drop') {
      var k = gapIndex(list, d.y), rows = [].filter.call(list.children, function (x) { return x !== d.ph; });
      var cur = [].indexOf.call(list.children, d.ph);
      if (cur !== -1 && [].filter.call(list.children, function (x, n) { return n < cur && x !== d.ph; }).length === k) return;
      glide(list, function () { if (k < rows.length) list.insertBefore(d.ph, rows[k]); else list.appendChild(d.ph); });
      d.ph.classList.remove('is-away');
    } else if (d.kind === 'add' && d.ph.parentNode) {
      glide(list, function () { list.removeChild(d.ph); });
    } else if (d.kind === 'move') {
      d.ph.classList.toggle('is-away', z === 'tiles');
    }
  }
  function scrollLoop() {
    if (!dnd || !dnd.started) return;
    var d = dnd, edge = 56, boxes = [root.querySelector('.eoy-panel--drop'), root.querySelector('.eoy__scroll')];
    boxes.some(function (b) {
      if (!b || b.scrollHeight <= b.clientHeight + 1) return false;
      var r = b.getBoundingClientRect();
      if (d.x < r.left || d.x > r.right) return false;
      var v = d.y < r.top + edge ? -(r.top + edge - d.y) : d.y > r.bottom - edge ? d.y - (r.bottom - edge) : 0;
      if (!v) return false;
      var was = b.scrollTop;
      b.scrollTop += Math.max(-18, Math.min(18, v / 3));
      if (b.scrollTop !== was) { track(); return true; }
      return false;
    });
    requestAnimationFrame(scrollLoop);
  }
  function pointerUp(ev) {
    if (!dnd || ev.pointerId !== dnd.id) return;
    if (!dnd.started) { stopListening(); dnd = null; return; }
    swallowClick = Date.now();
    finishDrag();
  }
  function pointerCancel(ev) { if (dnd && ev.pointerId === dnd.id) { if (dnd.started) cancelDrag(); else { stopListening(); dnd = null; } } }
  function stopListening() {
    document.removeEventListener('pointermove', pointerMove);
    document.removeEventListener('pointerup', pointerUp);
    document.removeEventListener('pointercancel', pointerCancel);
    document.removeEventListener('keydown', escKey, true);
  }
  function cleanDrag() {
    stopListening();
    root.classList.remove('is-dnd', 'is-dnd-add', 'is-dnd-move');
    q('eoyDrop').classList.remove('is-over');
    root.querySelector('.eoy-panel--tiles').classList.remove('is-bin');
    [].forEach.call(root.querySelectorAll('.is-lifted'), function (x) { x.classList.remove('is-lifted', 'is-away'); });
    if (dnd && dnd.kind === 'add' && dnd.ph && dnd.ph.parentNode) dnd.ph.parentNode.removeChild(dnd.ph);
    [].forEach.call(root.querySelectorAll('.eoy-pick'), function (r) { r.style.transition = ''; r.style.transform = ''; });
  }
  function fly(g, rect, then) {
    if (!g) { if (then) then(); return; }
    if (!rect || reduced()) { g.remove(); if (then) then(); return; }
    g.classList.add('is-flying');
    g.style.transform = 'translate(' + rect.left + 'px,' + rect.top + 'px) rotate(0deg)';
    g.style.width = rect.width + 'px';
    setTimeout(function () { g.remove(); if (then) then(); }, 230);
  }
  function flyBack(d, g) {
    if (d.kind === 'move') drawBuilder();
    var back = d.kind === 'move' ? root.querySelector('.eoy-pick[data-pos="' + d.pos + '"] .eoy-pick__row') : root.querySelector('.eoy-tile[data-i="' + d.i + '"]');
    fly(g, back ? back.getBoundingClientRect() : null);
  }
  function cancelDrag() {
    var d = dnd, g = d.ghost;
    cleanDrag();
    dnd = null;
    flyBack(d, g);
    announce('Drag cancelled.');
  }
  function escKey(ev) { if (ev.key === 'Escape' && dnd && dnd.started) { ev.preventDefault(); ev.stopPropagation(); cancelDrag(); } }
  function finishDrag() {
    var d = dnd, g = d.ghost, list = listEl();
    var at = d.zone === 'drop' ? (list && d.ph.parentNode === list ? [].indexOf.call(list.children, d.ph) : picks.length) : -1;
    cleanDrag();
    dnd = null;
    var land = function (k, cls) {
      var row = root.querySelector('.eoy-pick[data-pos="' + k + '"]');
      fly(g, row && row.querySelector('.eoy-pick__row').getBoundingClientRect(), function () { if (row) { row.classList.remove('is-new', 'is-landed'); void row.offsetWidth; row.classList.add(cls || 'is-landed'); } });
    };
    if (d.kind === 'add' && at !== -1) {
      add(d.i, at);
      land(picks.indexOf(d.i), 'is-new');
    } else if (d.kind === 'move' && at !== -1) {
      if (at !== d.pos) { movePick(d.pos, at); announce('Moved ' + R()[d.i].title + ' to position ' + (at + 1) + ' of ' + picks.length + '.'); }
      else drawBuilder();
      land(at);
    } else if (d.kind === 'move' && d.zone === 'tiles') {
      var tileAt = root.querySelector('.eoy-tile[data-i="' + d.i + '"]');
      if (g) { g.classList.add('is-poof'); setTimeout(function () { g.remove(); }, 260); }
      removeAt(d.pos);
      if (tileAt) { var t2 = root.querySelector('.eoy-tile[data-i="' + d.i + '"]'); if (t2) t2.classList.add('is-returned'); }
    } else flyBack(d, g);
  }
  function movePick(from, to) {
    var i = picks.splice(from, 1)[0];
    picks.splice(to, 0, i);
    drawBuilder();
  }

  function showBuilder() {
    gen++;
    q('eoyOut').hidden = true;
    q('eoyBuild').hidden = false;
    root.querySelector('.eoy__scroll').scrollTop = 0;
    drawBuilder();
    q('eoyTitle').focus({ preventScroll: true });
  }

  function nm(id, def) { var v = built.names[id]; return v === undefined ? def : v; }
  function secTitle(k) { return nm(k + ':title', built.sections[k].r.title); }
  function hd(tag, id, def, extra) {
    var t = nm(id, def);
    return '<' + tag + '><span class="eoy-edit" contenteditable="true" spellcheck="false" role="textbox" aria-label="Heading, select to rename: ' + e(t) +
      '" data-name="' + e(id) + '" data-def="' + e(def) + '">' + e(t) + '</span>' + (extra || '') + '</' + tag + '>';
  }
  function xButton(id, what) {
    return '<button type="button" class="eoy-x" data-hide="' + e(id) + '" title="Remove ' + e(what) + '" aria-label="Remove ' + e(what) + '">' + ICON.x + '</button>';
  }
  var PART_OPT = { kpis: 'kpis', kpi: 'kpis', metrics: 'metrics', chart: 'chart', bd: 'tables', snap: 'snap', hl: 'hl', note: 'note' };
  function partOff(id) {
    if (built.hidden[id]) return true;
    var m = String(id).match(/^\d+:([a-z]+)/), key = m && PART_OPT[m[1]];
    return !!(key && built.opt.parts[key] === false);
  }
  function viewOf(id, def) { return built.view[id] || def; }
  function blk(id, html, what) {
    if (!html || partOff(id)) return '';
    return html.replace(/^<(\w+)/, '<$1 data-what="' + e(what) + '"');
  }
  function cardBlk(id, html, what) {
    if (!html || partOff(id)) return '';
    var at = html.indexOf('>') + 1;
    return html.slice(0, at) + xButton(id, what) + html.slice(at);
  }

  function layoutHTML(pg, parts) {
    var by = {};
    parts = parts.filter(function (p) { return p.html; });
    parts.forEach(function (p) { by[p.id] = p; });
    var saved = (built.order[pg] || []).filter(function (id) { return by[id]; });
    var list = saved.concat(parts.map(function (p) { return p.id; }).filter(function (id) { return saved.indexOf(id) === -1; })).map(function (id) { return by[id]; });
    var want = list.map(function (p) { return built.width[p.id] || p.span; }), col = 0;
    var spans = want.map(function (w, i) {
      if (w !== 'half') { col = 0; return 'full'; }
      if (col === 1) { col = 0; return 'half'; }
      if (want[i + 1] === 'half') { col = 1; return 'half'; }
      return 'full';
    });
    return '<div class="eoy-flow" data-page="' + e(pg) + '">' + list.map(function (p, i) {
      var what = (p.html.match(/^<\w+ data-what="([^"]*)"/) || [])[1] || 'this part';
      var wide = (built.width[p.id] || p.span) === 'full';
      var ctl = '<span class="eoy-ctl">' +
        '<button type="button" class="eoy-grip" draggable="true" data-move="' + e(p.id) + '" title="Drag to move ' + what + ' (or use the arrow keys)" aria-label="Move ' + what + ': drag, or press the arrow keys">' + ICON.grip + '</button>' +
        '<button type="button" class="eoy-wide" data-wide="' + e(p.id) + '" title="' + (wide ? 'Make half width' : 'Make full width') + '" aria-label="' + (wide ? 'Make ' + what + ' half width' : 'Make ' + what + ' full width') + '">' + (wide ? ICON.narrow : ICON.widen) + '</button>' +
        (p.noX ? '' : xButton(p.id, what)) + '</span>';
      var html = p.html.replace(/^<(\w+)([^>]*?) class="/, '<$1$2 data-part="' + e(p.id) + '" class="eoy-part eoy-part--' + spans[i] + ' ');
      var at = html.indexOf('>') + 1;
      return html.slice(0, at) + ctl + html.slice(at);
    }).join('') + '</div>';
  }
  function pageOf(id) { return id.split(':')[0]; }
  function redrawPage(pg) { if (pg === 'x') drawExec(); else if (pg === 'w') drawWatch(); else drawSection(Number(pg)); }
  function movePart(id, target, after) {
    var pg = pageOf(id), flow = root.querySelector('.eoy-flow[data-page="' + pg + '"]');
    if (!flow) return;
    var ids = [].map.call(flow.querySelectorAll(':scope > [data-part]'), function (x) { return x.getAttribute('data-part'); });
    var from = ids.indexOf(id);
    if (from === -1) return;
    ids.splice(from, 1);
    var to = typeof target === 'number' ? Math.max(0, Math.min(ids.length, from + target)) : ids.indexOf(target) + (after ? 1 : 0);
    ids.splice(to, 0, id);
    built.order[pg] = ids;
    redrawPage(pg);
    layoutButton();
    var g = root.querySelector('[data-move="' + id + '"]');
    if (g) g.focus({ preventScroll: true });
    announce('Moved to position ' + (to + 1) + ' of ' + ids.length + ' on this page.');
  }
  function layoutButton() {
    var b = root.querySelector('[data-eoy="relayout"]');
    if (b) b.hidden = !Object.keys(built.order).length && !Object.keys(built.width).length;
  }
  function busy(el, key) {
    var a = document.activeElement;
    if (a && a.isContentEditable && el.contains(a)) { built.pending[key] = true; return true; }
    return false;
  }
  function redrawPart(id) { if (/^[xw]:/.test(id)) redrawPage(id.charAt(0)); else if (/^\d+:/.test(id)) drawSection(Number(id.split(':')[0])); else drawDoc(); }
  function drawPages() { drawExec(); drawWatch(); built.sections.forEach(function (s, k) { drawSection(k); }); }
  function viewSwitch(id, opts, cur, label) {
    return '<div class="eoy-view seg" role="group" aria-label="' + e(label) + '">' + opts.map(function (o) {
      var on = o[0] === cur;
      return '<button type="button" data-view="' + e(id) + '|' + o[0] + '" aria-pressed="' + on + '"' + (on ? ' class="is-active"' : '') + '>' + e(o[1]) + '</button>';
    }).join('') + '</div>';
  }
  function restoreButton() {
    var n = Object.keys(built.hidden).length, btn = root.querySelector('[data-eoy="restore"]');
    btn.hidden = !n;
    btn.textContent = 'Restore removed (' + n + ')';
  }
  var READY = 'Ready. Point at a chart, table or box: drag its handle to move it, or use × to remove it. Select a heading to rename it, or type in a report\'s Notes.';
  var READY_KEPT = 'Ready. Your edits from the last build were kept (Reset layout and Restore removed undo them).';
  function setPreview(on) {
    var b = root.querySelector('[data-eoy="preview"]');
    q('eoyDoc').classList.toggle('is-preview', on);
    if (b) { b.setAttribute('aria-pressed', String(on)); b.classList.toggle('is-on', on); b.lastChild.textContent = on ? 'Back to editing' : 'Preview'; }
  }

  function carryEdits(prev, next) {
    var at = {};
    next.sections.forEach(function (s, k) { at[s.r.title] = k; });
    var page = function (p) {
      if (!/^\d+$/.test(p)) return p;
      var s = prev.sections[Number(p)], k = s ? at[s.r.title] : undefined;
      return k === undefined ? null : String(k);
    };
    var id = function (x) {
      if (x === 'title') return null;
      var m = String(x).match(/^([^:]+)(:.*)?$/), p = page(m[1]);
      return p === null ? null : p + (m[2] || '');
    };
    ['hidden', 'names', 'width', 'view'].forEach(function (key) {
      Object.keys(prev[key]).forEach(function (x) { var y = id(x); if (y !== null) next[key][y] = prev[key][x]; });
    });
    Object.keys(prev.order).forEach(function (p) {
      var np = page(p);
      if (np !== null) next.order[np] = prev.order[p].map(id).filter(function (y) { return y !== null; });
    });
    Object.keys(prev.secNotes).forEach(function (p) { var np = page(p); if (np !== null) next.secNotes[np] = prev.secNotes[p]; });
    return Object.keys(next.hidden).length + Object.keys(next.names).length + Object.keys(next.order).length +
      Object.keys(next.width).length + Object.keys(next.view).length + Object.keys(next.secNotes).length > 0;
  }

  function makeReport() {
    if (!picks.length) return;
    var my = ++gen, Y = set.year, all = specs(), hasDomo = window.domo && typeof window.domo.post === 'function';
    var now = new Date(), prev = built || (savedEdits ? editsAsPrev(savedEdits) : null);
    built = {
      year: Y, title: (set.title || '').trim() || defaultTitle(), by: (set.by || '').trim(), notes: (set.notes || '').trim(), made: now,
      opt: normOpt(set.opt),
      hidden: {}, names: {}, pending: {}, order: {}, width: {}, view: {}, secNotes: {},
      sections: picks.map(function (i) { var r = R()[i]; return { i: i, r: r, sp: all[keyOf(r)] || null, data: null, filters: { applied: fchosen(r), missing: [] } }; })
    };
    var kept = prev ? carryEdits(prev, built) : false;
    if (pop) closePop(false);
    q('eoyBuild').hidden = true;
    q('eoyOut').hidden = false;
    root.querySelector('.eoy__scroll').scrollTop = 0;
    restoreButton();
    layoutButton();
    setPreview(false);
    drawDoc();
    var left = built.sections.length;
    var status = function () { q('eoyStatus').textContent = left ? 'Loading ' + left + ' of ' + built.sections.length + ' reports…' : (kept ? READY_KEPT : READY); };
    status();
    built.sections.forEach(function (s, k) {
      var done = function (d) {
        if (my !== gen) return;
        if (!built.opt.pace && d && d.metrics) d.metrics.forEach(function (m) { m.est = null; });
        s.data = d; left--; status();
        drawSection(k); drawExec(); drawWatch();
      };
      if (!s.sp) { done({ error: 'Year-over-year figures for this report are not set up yet.' }); return; }
      if (!hasDomo) { done({ error: 'Live numbers load when this app runs in Domo.' }); return; }
      filterConds(s.r).then(function (f) {
        if (my !== gen) return null;
        s.filters = f;
        return loadSection(s.sp, Y, f.conds);
      }).then(function (d) { if (d) done(d); }, function (err) { console.error('Year-end report failed:', s.r.title, err); done({ error: 'This report\'s data could not load. Try again in a moment.' }); });
    });
    var h = root.querySelector('.eoy-cover h1');
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }

  function pageFoot(n) {
    return '<footer class="eoy-page__foot"><span>' + e(built.title) + '</span><span>' + (built.opt.conf ? '<b class="eoy-conf">Confidential</b> · ' : '') + 'ABC · Commercialization Reports</span>' + (n ? '<span>' + n + '</span>' : '') + '</footer>';
  }

  function drawDoc() {
    var b = built, Y = b.year, cat = window.CATEGORIES || {}, o = b.opt;
    var made = b.made.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    var toc = !o.contents ? '' : '<div class="eoy-cover__toc">' + hd('h2', 'toc', 'Contents') + '<ol>' +
      (o.exec ? '<li><span class="eoy-toc__n">—</span><a class="eoy-toc__go" href="#eoyExec" data-goto="eoyExec"><span data-toc="x">' + e(nm('x:title', 'Executive summary')) + '</span></a></li>' : '') +
      (o.watch ? '<li><span class="eoy-toc__n">—</span><a class="eoy-toc__go" href="#eoyWatch" data-goto="eoyWatch"><span data-toc="w">' + e(nm('w:title', 'Where to focus')) + '</span></a></li>' : '') +
      b.sections.map(function (s, k) {
        return '<li><span class="eoy-toc__n">' + (k + 1 < 10 ? '0' : '') + (k + 1) + '</span><a class="eoy-toc__go" href="#eoySec' + k + '" data-goto="eoySec' + k + '"><span data-toc="' + k + '">' + e(secTitle(k)) + '</span></a><em>' + e(cat[s.r.category] || '') + '</em></li>';
      }).join('') + '</ol></div>';
    var cover = '<section class="eoy-page eoy-cover" id="eoyCover">' +
      '<div class="eoy-cover__band"><span class="brand__plate"><img src="assets/logo.png" alt="ABC" width="188" height="48" /></span>' +
        (o.conf ? '<span class="eoy-conf eoy-conf--cover">Confidential</span>' : '') +
        '<span class="eoy-cover__tag">Commercialization Reports</span></div>' +
      '<div class="eoy-cover__main">' +
        '<div class="eoy-cover__eyebrow">Year-End Report</div>' +
        hd('h1', 'title', b.title) +
        (o.sub ? '<p class="eoy-cover__sub">' + e(o.sub) + '</p>' : '') +
        '<div class="eoy-cover__years"><b>' + Y + '</b><span>compared with</span><b class="is-ly">' + (Y - 1) + '</b></div>' +
        '<dl class="eoy-cover__meta"><div><dt>Prepared</dt><dd>' + made + '</dd></div>' +
          (b.by ? '<div><dt>Prepared by</dt><dd>' + e(b.by) + '</dd></div>' : '') +
          '<div><dt>Period</dt><dd>' + (Y === new Date().getFullYear() ? 'Jan 1 ' + Y + ' to date' : 'Calendar year ' + Y) + '</dd></div>' +
          '<div><dt>Reports</dt><dd>' + b.sections.length + '</dd></div></dl>' +
      '</div>' +
      toc +
    '</section>';
    var exec = (o.exec ? '<section class="eoy-page eoy-exec" id="eoyExec"></section>' : '') +
      (o.watch ? '<section class="eoy-page eoy-exec eoy-watch" id="eoyWatch"></section>' : '');
    var secs = b.sections.map(function (s, k) { return '<section class="eoy-page eoy-sec" id="eoySec' + k + '"></section>'; }).join('');
    q('eoyDoc').innerHTML = cover + exec + secs;
    drawPages();
    fillGoto();
  }
  function fillGoto() {
    var g = q('eoyGoto');
    if (!g || !built) return;
    var opts = [['eoyCover', 'Cover']]
      .concat(built.opt.exec ? [['eoyExec', nm('x:title', 'Executive summary')]] : [])
      .concat(built.opt.watch ? [['eoyWatch', nm('w:title', 'Where to focus')]] : [])
      .concat(built.sections.map(function (s, k) { return ['eoySec' + k, (k + 1) + '. ' + secTitle(k)]; }));
    g.innerHTML = '<option value="">Choose a page…</option>' + opts.map(function (o) { return '<option value="' + o[0] + '">' + e(o[1]) + '</option>'; }).join('');
  }
  function goTo(id) {
    var p = q(id);
    if (!p) return;
    p.scrollIntoView({ behavior: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    var h = p.querySelector('h1 .eoy-edit, h2 .eoy-edit');
    if (h) { h.parentNode.setAttribute('tabindex', '-1'); h.parentNode.focus({ preventScroll: true }); }
  }

  function watchData() {
    var behind = [], ahead = 0, total = 0, movers = { drops: [], gains: [] };
    built.sections.forEach(function (s, k) {
      var d = s.data;
      if (!d || !d.metrics) return;
      d.metrics.forEach(function (m) {
        var c = change(m.ty, m.lytd, m.fmt);
        if (!c || Math.abs(c.v) < 0.0005) return;
        total++;
        var good = m.good === 'down' ? c.v < 0 : c.v > 0;
        if (good) ahead++; else behind.push({ k: k, m: m, c: c });
      });
      (d.breakdowns || []).forEach(function (b) {
        if (b.error || b.fmt !== 'money' || !b.rows) return;
        var add = function (list, into) { list.forEach(function (r) { into.push({ k: k, group: b.group, name: r.name, ty: r.ty, ly: r.ly, diff: r.diff, fmt: b.fmt }); }); };
        add(b.decliners || [], movers.drops);
        add(b.gainers || [], movers.gains);
      });
    });
    movers.drops.sort(function (a, c) { return a.diff - c.diff; });
    movers.gains.sort(function (a, c) { return c.diff - a.diff; });
    return { behind: behind, ahead: ahead, total: total, movers: movers };
  }
  function drawWatch() {
    var b = built, el = q('eoyWatch');
    if (!el || busy(el, 'w')) return;
    var loading = b.sections.some(function (s) { return !s.data; }), w = watchData(), Y = b.year, cur = Y === new Date().getFullYear();
    var cmp = cur ? (Y - 1) + ' same days' : String(Y - 1), view = b.view['w:movers'] || 'drops';
    var head = '<header class="eoy-sec__head eoy-sec__head--plain"><div><div class="eoy-sec__cat">' + e(nm('w:title', 'Where to focus')) + '</div>' + hd('h2', 'w:head', 'What needs attention') +
      '<p class="eoy-sec__period">Pulled from every report in this document: measures behind ' + (cur ? 'the same days of ' + (Y - 1) : Y - 1) +
      ', and the names with the biggest dollar changes.' + (loading ? ' Still loading some reports…' : '') + '</p></div></header>';
    var count = w.total ? '<div data-what="the scorecard" class="eoy-kpis">' +
      '<div class="eoy-kpi"><div class="eoy-kpi__label">Measures ahead of ' + e(cmp) + '</div><div class="eoy-kpi__value">' + w.ahead + ' <small>of ' + w.total + '</small></div>' +
        '<div class="eoy-meter" aria-hidden="true"><i style="width:' + Math.round(w.ahead / w.total * 100) + '%"></i></div></div>' +
      '<div class="eoy-kpi"><div class="eoy-kpi__label">Measures behind ' + e(cmp) + '</div><div class="eoy-kpi__value eoy-kpi__value--bad">' + w.behind.length + ' <small>of ' + w.total + '</small></div>' +
        '<div class="eoy-kpi__cmp"><span>Listed below, by report</span></div></div>' +
      '<div class="eoy-kpi"><div class="eoy-kpi__label">Biggest dollar drop</div><div class="eoy-kpi__value eoy-kpi__value--bad">' + (w.movers.drops[0] ? '−' + short(Math.abs(w.movers.drops[0].diff), 'money') : '—') + '</div>' +
        '<div class="eoy-kpi__cmp"><span>' + (w.movers.drops[0] ? e(w.movers.drops[0].name) + ' · ' + e(secTitle(w.movers.drops[0].k)) : 'No drops') + '</span></div></div>' +
      '<div class="eoy-kpi"><div class="eoy-kpi__label">Biggest dollar gain</div><div class="eoy-kpi__value">' + (w.movers.gains[0] ? '+' + short(w.movers.gains[0].diff, 'money') : '—') + '</div>' +
        '<div class="eoy-kpi__cmp"><span>' + (w.movers.gains[0] ? e(w.movers.gains[0].name) + ' · ' + e(secTitle(w.movers.gains[0].k)) : 'No gains') + '</span></div></div>' +
      '</div>' : '';
    var behindH = blk('w:behind', '<div class="eoy-card">' + hd('h3', 'w:behind', 'Measures behind ' + cmp) +
      (w.behind.length ? '<table class="eoy-tbl"><thead><tr><th>Report</th><th>Measure</th><th class="num is-ty">' + Y + (cur ? ' YTD' : '') + '</th><th class="num">' + e(cmp) + '</th><th class="num">Change</th></tr></thead><tbody>' +
        w.behind.map(function (x) {
          return '<tr><th scope="row">' + e(secTitle(x.k)) + '</th><td>' + e(x.m.label) + '</td><td class="num is-ty">' + full(x.m.ty, x.m.fmt) + '</td><td class="num">' + full(x.m.lytd, x.m.fmt) + '</td><td class="num">' + badge(x.c, x.m.good) + '</td></tr>';
        }).join('') + '</tbody></table>'
        : '<p class="eoy-msg">' + (loading ? 'Waiting for the reports to load.' : 'Every measure is level with or ahead of ' + e(cmp) + '.') + '</p>') + '</div>', 'the measures behind');
    var list = (view === 'gains' ? w.movers.gains : w.movers.drops).slice(0, 15);
    var moversH = blk('w:movers', '<div class="eoy-card">' + hd('h3', 'w:movers', view === 'gains' ? 'Biggest dollar gains' : 'Biggest dollar drops', ' <small>by name, across every report\'s dollar tables</small>') +
      viewSwitch('w:movers', [['drops', 'Biggest drops'], ['gains', 'Biggest gains']], view, 'Show') +
      (list.length ? '<table class="eoy-tbl eoy-tbl--rank"><thead><tr><th>#</th><th>Name</th><th>Report</th><th class="num is-ty">' + Y + (cur ? ' YTD' : '') + '</th><th class="num">' + e(cmp) + '</th><th class="num">Change $</th><th class="num">Change</th></tr></thead><tbody>' +
        list.map(function (r, n) {
          return '<tr><td class="rk">' + (n + 1) + '</td><th scope="row" title="' + e(r.name) + '">' + e(r.name) + '</th><td class="eoy-muted">' + e(secTitle(r.k)) + ' · ' + e(r.group || '') + '</td>' +
            '<td class="num is-ty">' + full(r.ty, 'money') + '</td><td class="num">' + full(r.ly, 'money') + '</td><td class="num"><b class="' + (r.diff < 0 ? 'eoy-neg' : 'eoy-pos') + '">' + (r.diff < 0 ? '−' : '+') + full(Math.abs(r.diff), 'money') + '</b></td>' +
            '<td class="num">' + badge(change(r.ty, r.ly, 'money')) + '</td></tr>';
        }).join('') + '</tbody></table>'
        : '<p class="eoy-msg">' + (loading ? 'Waiting for the reports to load.' : 'None of the reports in this document has a dollar table with ' + (view === 'gains' ? 'gains' : 'drops') + '.') + '</p>') + '</div>', 'the biggest changes');
    el.innerHTML = head + '<div class="eoy-sec__body">' + layoutHTML('w', [
      { id: 'w:count', span: 'full', noX: true, html: count },
      { id: 'w:movers', span: 'full', html: moversH },
      { id: 'w:behind', span: 'full', html: behindH }
    ]) + '</div>' + pageFoot('');
  }

  function secHead(s, k) {
    var d = s.data, cat = window.CATEGORIES || {};
    var period = d && d.periods ? d.periods.tySub + ' vs. ' + d.periods.lytdSub : '';
    return '<header class="eoy-sec__head"><span class="eoy-sec__num">' + (k + 1 < 10 ? '0' : '') + (k + 1) + '</span>' + window.emblem(s.r.icon, 'emblem--eoyhead') +
      '<div><div class="eoy-sec__cat">' + e(cat[s.r.category] || '') + '</div>' + hd('h2', k + ':title', s.r.title) +
      '<p class="eoy-sec__period">' + e(period || s.r.summary) + '</p>' + filtersHTML(s) + '</div></header>';
  }
  function filtersHTML(s) {
    var f = s.filters || {}, on = f.applied || [], off = f.missing || [];
    if (!on.length && !off.length) return '';
    return '<p class="eoy-sec__filters">' + ICON.filter + (on.length ? '<b>Filtered:</b> ' + e(filterLine(on)) : '') +
      (off.length ? '<span class="eoy-sec__fmiss">Not applied (column not in the dataset): ' + e(off.join(', ')) + '</span>' : '') + '</p>';
  }
  function isFiltered(s) { return !!(s.filters && s.filters.applied && s.filters.applied.length); }

  function drawSection(k) {
    var s = built.sections[k], el = q('eoySec' + k);
    if (!el || busy(el, k)) return;
    var d = s.data, body, snapTitle = d && d.sp && d.sp.snapshot ? d.sp.snapshot.title : 'Today';
    if (!d) {
      body = '<div class="eoy-skel"><i></i><i></i><i></i><i></i></div><div class="eoy-skel eoy-skel--block"></div>';
    } else if (d.error) {
      body = '<p class="eoy-msg">' + e(d.error) + '</p>';
    } else if (d.empty) {
      body = '<p class="eoy-msg">' + e(d.empty) + '</p>' + layoutHTML(String(k), [{ id: k + ':snap', html: snapshotHTML(d.snapshot, snapTitle, k), span: 'full' }]);
    } else {
      var side = d.snapshot && d.snapshot.length && d.metrics.length <= 3;
      body = layoutHTML(String(k), [
        { id: k + ':kpis', html: kpisHTML(d, k), span: 'full', noX: true },
        { id: k + ':metrics', html: metricsHTML(d, k), span: side || hasPace(d) ? 'full' : 'half' },
        { id: k + ':chart', html: chartHTML(d, k), span: 'half' },
        { id: k + ':snap', html: snapshotHTML(d.snapshot, snapTitle, k), span: side ? 'half' : 'full' }
      ].concat(d.breakdowns.map(function (b, n) { return { id: k + ':bd' + n, html: breakdownHTML(b, d, k, n), span: 'half' }; }),
        [{ id: k + ':hl', html: highlightsHTML(s, d, k), span: 'full' },
         { id: k + ':note', html: noteHTML(s, k), span: 'full' }])) +
        (d.note || d.source ? '<p class="eoy-src">' + (d.note ? e(d.note) + ' ' : '') + (d.source ? '<b>Source:</b> ' + e(d.source) : '') + '</p>' : '');
    }
    el.innerHTML = secHead(s, k) + '<div class="eoy-sec__body">' + body + '</div>' + pageFoot(k + 1);
  }

  function secNote(k) { return (built.secNotes[k] || '').trim(); }
  function noteHTML(s, k) {
    var id = k + ':note', t = built.secNotes[k] || '';
    return blk(id, '<div class="eoy-note' + (t.trim() ? '' : ' is-empty') + '">' + hd('h3', id, 'Notes') +
      '<div class="eoy-note__text" contenteditable="true" role="textbox" aria-multiline="true" spellcheck="true" data-note="' + k + '"' +
        ' aria-label="Notes for ' + e(secTitle(k)) + '" data-ph="Add your notes for this report: what drove the numbers, what to do next.">' +
        e(t).replace(/\n/g, '<br>') + '</div></div>', 'the notes');
  }

  function kpisHTML(d, k) {
    if (partOff(k + ':kpis')) return '';
    var cards = d.metrics.slice(0, 4).map(function (m, n) {
      return cardBlk(k + ':kpi' + n, '<div class="eoy-kpi">' + hd('div', k + ':kpi' + n, m.label).replace('<div>', '<div class="eoy-kpi__label">') +
        '<div class="eoy-kpi__value">' + short(m.ty, m.fmt) + '</div>' +
        '<div class="eoy-kpi__cmp">' + badge(change(m.ty, m.lytd, m.fmt), m.good) + '<span>vs ' + short(m.lytd, m.fmt) + ' ' + e(d.partial ? 'same days ' + (built.year - 1) : String(built.year - 1)) + '</span></div>' +
        (m.est !== null && m.est !== undefined ? '<div class="eoy-kpi__pace" title="Estimate: this year so far, scaled by how ' + (built.year - 1) + ' finished from the same point">On pace for <b>' + short(m.est, m.fmt) + '</b> · ' + (built.year - 1) + ' full year ' + short(m.ly, m.fmt) + '</div>' : '') +
      '</div>', 'the ' + m.label + ' card');
    }).join('');
    return cards ? '<div data-what="the row of number cards" class="eoy-kpis">' + cards + '</div>' : '';
  }

  function hasPace(d) { return d.partial && d.metrics.some(function (m) { return m.est !== null && m.est !== undefined; }); }
  function metricsHTML(d, k) {
    var p = d.periods, pace = hasPace(d);
    return blk(k + ':metrics', '<div class="eoy-card eoy-card--metrics' + (pace ? ' eoy-card--pace' : '') + '">' + hd('h3', k + ':metrics', 'Key figures') + '<div class="eoy-tblwrap"><table class="eoy-tbl"><thead><tr><th>Measure</th>' +
      '<th class="num is-ty" title="' + e(p.tySub) + '">' + e(p.ty) + '</th><th class="num" title="' + e(p.lytdSub) + '">' + e(p.lytd) + '</th><th class="num">Change</th>' +
      (d.partial ? '<th class="num is-full" title="' + e(p.lySub) + '">' + e(p.ly) + '</th>' : '') +
      (pace ? '<th class="num is-pace" title="Estimate for the whole of ' + built.year + '">' + built.year + ' pace</th>' : '') + '</tr></thead><tbody>' +
      d.metrics.map(function (m) {
        var two = function (v) { return '<span class="v-full">' + full(v, m.fmt) + '</span><span class="v-short">' + short(v, m.fmt) + '</span>'; };
        return '<tr><th scope="row">' + e(m.label) + '</th><td class="num is-ty">' + two(m.ty) + '</td><td class="num">' + two(m.lytd) + '</td>' +
          '<td class="num">' + badge(change(m.ty, m.lytd, m.fmt), m.good) + '</td>' + (d.partial ? '<td class="num is-full">' + two(m.ly) + '</td>' : '') +
          (pace ? '<td class="num is-pace">' + (m.est === null ? '<span class="eoy-muted">—</span>' : two(m.est)) + '</td>' : '') + '</tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="eoy-tbl__note">' + e(p.ty + ': ' + p.tySub + '. ' + p.lytd + ': ' + p.lytdSub + '.') + (d.partial && p.lySub ? ' ' + e(p.ly + ': ' + p.lySub + '.') : '') +
        (pace ? ' ' + e('Full-year pace is an estimate: ' + p.ty + ' scaled by how ' + (built.year - 1) + ' finished from the same point (its full year ÷ its same days). Totals only; rates and counts of names have none.') : '') + '</p></div>', 'Key figures');
  }

  function canRun(c) { return c && c.cats.length === 12 && c.fmt !== 'pct'; }
  function chartShown(c, id) {
    if (!canRun(c) || viewOf(id, built.opt.chart) !== 'run') return c;
    return { title: c.title, fmt: c.fmt, cats: c.cats, series: c.series.map(function (s) {
      var t = 0;
      return { name: s.name, color: s.color, values: s.values.map(function (v) { if (v === null) return null; t += v; return t; }) };
    }) };
  }
  function chartHTML(d, k) {
    var id = k + ':chart', c = chartShown(d.chart, id), run = c !== d.chart;
    if (!c) return blk(id, '<div class="eoy-card">' + hd('h3', id, 'Trend') + '<p class="eoy-msg">The chart could not load.</p></div>', 'this chart');
    return blk(id, '<figure class="eoy-card eoy-chart">' + hd('h3', id, c.title, run ? ' <small>running total</small>' : '') +
      (canRun(c) ? viewSwitch(id, [['month', 'Monthly'], ['run', 'Running total']], run ? 'run' : 'month', 'Chart shows') : '') +
      '<div class="eoy-legend">' + c.series.map(function (s) { return '<span><i style="background:' + s.color + '"></i>' + e(s.name) + '</span>'; }).join('') + '</div>' +
      barsSVG(c, 960, 250, 'eoy-bars--wide') + barsSVG(c, 460, 250, 'eoy-bars--half') + barsSVG(c, 560, 200, 'eoy-bars--paper') + barsSVG(c, 1300, 230, 'eoy-bars--xwide') + '</figure>', 'the ' + nm(id, c.title) + ' chart');
  }

  function barsSVG(c, W, H, cls) {
    var L = 58, Rt = 6, T = 10, B = 28, n = c.series.length;
    var vals = [];
    c.series.forEach(function (s) { s.values.forEach(function (v) { if (v !== null) vals.push(v); }); });
    var max = Math.max.apply(null, [0].concat(vals)), min = Math.min.apply(null, [0].concat(vals));
    if (max === min) max = min + 1;
    var stepV = window.niceStep(max - min, 4), top = Math.ceil(max / stepV) * stepV, bot = Math.floor(min / stepV) * stepV;
    var y = function (v) { return T + (top - v) / (top - bot) * (H - T - B); };
    var out = '';
    for (var g = bot; g <= top + stepV / 2; g += stepV) {
      out += '<line x1="' + L + '" x2="' + (W - Rt) + '" y1="' + y(g).toFixed(1) + '" y2="' + y(g).toFixed(1) + '" class="' + (Math.abs(g) < stepV / 2 ? 'is-zero' : '') + '"/>' +
        '<text x="' + (L - 8) + '" y="' + (y(g) + 4).toFixed(1) + '" text-anchor="end">' + axis(g, c.fmt) + '</text>';
    }
    var gw = (W - L - Rt) / c.cats.length, gap = 3, bw = Math.min(26, (gw * 0.72 - gap * (n - 1)) / n);
    c.cats.forEach(function (cat, i) {
      var x0 = L + i * gw + (gw - (bw * n + gap * (n - 1))) / 2;
      c.series.forEach(function (s, k) {
        var v = s.values[i];
        if (v === null) return;
        var y1 = y(Math.max(v, 0)), y2 = y(Math.min(v, 0)), h = Math.max(y2 - y1, v ? 1 : 0);
        out += '<rect x="' + (x0 + k * (bw + gap)).toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2" fill="' + s.color + '">' +
          '<title>' + e(cat + ' · ' + s.name + ': ' + full(v, c.fmt)) + '</title></rect>';
      });
      out += '<text x="' + (L + i * gw + gw / 2).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + e(cat) + '</text>';
    });
    return '<svg class="eoy-bars ' + cls + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + e(c.title) + '">' + out + '</svg>';
  }

  function bdRows(b, id) {
    var v = viewOf(id, built.opt.table), n = built.opt.rows;
    return { v: v, rows: (v === 'gains' ? b.gainers || [] : v === 'drops' ? b.decliners || [] : b.rows).slice(0, n) };
  }
  function bdViews() { return [['top', 'Top ' + built.opt.rows], ['gains', 'Biggest gains'], ['drops', 'Biggest drops']]; }
  function breakdownHTML(b, d, k, n) {
    var id = k + ':bd' + n, what = 'the ' + nm(id, b.title) + ' table';
    if (b.error) return blk(id, '<div class="eoy-card">' + hd('h3', id, b.title) + '<p class="eoy-msg">This table could not load.</p></div>', what);
    if (!b.rows.length) return blk(id, '<div class="eoy-card">' + hd('h3', id, b.title) + '<p class="eoy-msg">Nothing to show for these years.</p></div>', what);
    var sh = bdRows(b, id), cmp = d.periods.lytd, moved = sh.v !== 'top';
    var sub = sh.v === 'gains' ? 'biggest increases vs ' + cmp : sh.v === 'drops' ? 'biggest decreases vs ' + cmp : 'top ' + sh.rows.length + ' of ' + b.count + ' by ' + d.periods.ty;
    var two = function (v) { return '<span class="v-full">' + full(v, b.fmt) + '</span><span class="v-short">' + short(v, b.fmt) + '</span>'; };
    return blk(id, '<div class="eoy-card eoy-card--rank">' + hd('h3', id, b.title, ' <small>' + e(sub) + '</small>') + viewSwitch(id, bdViews(), sh.v, 'Table shows') +
      (sh.rows.length
        ? '<div class="eoy-tblwrap"><table class="eoy-tbl eoy-tbl--rank"><thead><tr><th class="rk">#</th><th class="nm">' + e(b.group || 'Name') + '</th><th class="num is-ty">' + e(d.periods.ty) + '</th><th class="num">' + e(cmp) + '</th>' +
          (moved ? '<th class="num">Change $</th>' : '') + '<th class="num">Change</th></tr></thead><tbody>' +
          sh.rows.map(function (r, n) {
            var amt = moved ? '<td class="num"><b class="' + (r.diff < 0 ? 'eoy-neg' : 'eoy-pos') + '">' + (r.diff < 0 ? '−' : '+') + short(Math.abs(r.diff), b.fmt) + '</b></td>' : '';
            return '<tr><td class="rk">' + (n + 1) + '</td><th scope="row" class="nm" title="' + e(r.name) + '">' + e(r.name) + '</th><td class="num is-ty">' + two(r.ty) + '</td><td class="num">' + two(r.ly) + '</td>' + amt + '<td class="num">' + badge(change(r.ty, r.ly, b.fmt)) + '</td></tr>';
          }).join('') + '</tbody></table></div>'
        : '<p class="eoy-msg">No ' + (sh.v === 'gains' ? 'increases' : 'decreases') + ' vs ' + e(cmp) + '.</p>') + '</div>', what);
  }

  function snapshotHTML(list, title, k) {
    if (!list || !list.length) return '';
    var id = k + ':snap';
    return blk(id, '<div class="eoy-snap">' + hd('h3', id, title) + '<div class="eoy-snap__row">' + list.map(function (x) {
      return '<div><span>' + e(x.label) + '</span><strong>' + full(x.value, x.fmt) + '</strong></div>';
    }).join('') + '</div></div>', 'the ' + nm(id, title) + ' box');
  }

  function highlights(d, limit, k) {
    var out = [], cmp = d.partial ? 'the same days of ' + (built.year - 1) : String(built.year - 1);
    d.metrics.slice(0, limit || 3).forEach(function (m) {
      var c = change(m.ty, m.lytd, m.fmt);
      if (m.ty === null) return;
      if (!c) { out.push('**' + m.label + '**: ' + full(m.ty, m.fmt) + ' (no ' + cmp + ' figure to compare).'); return; }
      var flat = Math.abs(c.v) < 0.0005;
      out.push('**' + m.label + '** ' + (flat ? 'held level' : (c.v > 0 ? 'rose ' : 'fell ') + Math.abs(c.v * 100).toFixed(1) + (c.pts ? ' points' : '%')) +
        ' to ' + full(m.ty, m.fmt) + ', against ' + full(m.lytd, m.fmt) + ' in ' + cmp + '.' +
        (m.est !== null && m.est !== undefined ? ' On pace for about **' + short(m.est, m.fmt) + '** for the full year (' + (built.year - 1) + ': ' + short(m.ly, m.fmt) + ').' : ''));
    });
    (d.breakdowns || []).forEach(function (b, n) {
      if (b.error || !b.rows || (k !== undefined && partOff(k + ':bd' + n))) return;
      var parts = [];
      if (b.gainers[0]) parts.push('biggest increase **' + b.gainers[0].name + '** (+' + full(b.gainers[0].diff, b.fmt) + ')');
      if (b.decliners[0]) parts.push('biggest decrease **' + b.decliners[0].name + '** (−' + full(-b.decliners[0].diff, b.fmt) + ')');
      if (parts.length) out.push(b.title.replace(/^Top /, '').replace(/^./, function (x) { return x.toUpperCase(); }) + ': ' + parts.join('; ') + '.');
    });
    return out;
  }
  function bold(s) { return e(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); }
  function highlightsHTML(s, d, k) {
    var list = highlights(d, 3, k), id = k + ':hl';
    return list.length ? blk(id, '<div class="eoy-hl">' + hd('h3', id, 'Highlights') + '<ul>' + list.map(function (x) { return '<li>' + bold(x) + '</li>'; }).join('') + '</ul></div>', 'the highlights') : '';
  }

  function drawExec() {
    var b = built, el = q('eoyExec');
    if (!el || busy(el, 'x')) return;
    var Y = b.year, cur = Y === new Date().getFullYear();
    var anyF = b.sections.some(isFiltered);
    var paceCol = cur && b.sections.some(function (s) { return s.data && s.data.metrics && hasPace(s.data); }), span = paceCol ? 5 : 4;
    var rowsH = b.sections.map(function (s, k) {
      var d = s.data, t = e(secTitle(k)) + (isFiltered(s) ? ' <span class="eoy-ftag" title="' + e(filterLine(s.filters.applied)) + '">Filtered</span>' : '');
      if (!d) return '<tr class="is-loading"><th scope="row">' + t + '</th><td colspan="' + span + '"><i class="eoy-bar"></i></td></tr>';
      if (d.error || d.empty) return '<tr><th scope="row">' + t + '</th><td colspan="' + span + '" class="eoy-muted">' + e(d.error || d.empty) + '</td></tr>';
      return d.metrics.slice(0, 2).map(function (m, n) {
        return '<tr' + (n ? ' class="is-sub"' : '') + '><th scope="row">' + (n ? '' : t) + '</th><td>' + e(m.label) + '</td><td class="num is-ty">' + full(m.ty, m.fmt) + '</td><td class="num">' + full(m.lytd, m.fmt) + '</td><td class="num">' + badge(change(m.ty, m.lytd, m.fmt), m.good) + '</td>' +
          (paceCol ? '<td class="num is-pace">' + (m.est === null || m.est === undefined ? '<span class="eoy-muted">—</span>' : full(m.est, m.fmt)) + '</td>' : '') + '</tr>';
      }).join('');
    }).join('');
    var hl = [];
    b.sections.forEach(function (s, k) { if (s.data && s.data.metrics) { var h = highlights(s.data, 1)[0]; if (h) hl.push('<li><span class="eoy-hl__src">' + e(secTitle(k)) + '</span>' + bold(h) + '</li>'); } });
    el.innerHTML =
      '<header class="eoy-sec__head eoy-sec__head--plain"><div><div class="eoy-sec__cat">' + e(nm('x:title', 'Executive summary')) + '</div>' + hd('h2', 'x:head', Y + ' at a glance') +
        '<p class="eoy-sec__period">' + (cur
          ? 'Year to date: each report runs Jan 1 through its latest data and is compared with the same days of ' + (Y - 1) + '.'
          : 'Whole calendar year ' + Y + ' compared with ' + (Y - 1) + '.') +
          (anyF ? ' Reports marked Filtered follow the filters listed on their page; the rest are company-wide.' : ' Company-wide, with no report filters.') + '</p></div></header>' +
      '<div class="eoy-sec__body">' +
        layoutHTML('x', [
          { id: 'x:notes', span: 'full', html: b.notes ? blk('x:notes', '<blockquote class="eoy-notes">' + hd('h3', 'x:notes', 'Commentary') + e(b.notes).replace(/\n/g, '<br>') + (b.by ? '<cite>' + e(b.by) + '</cite>' : '') + '</blockquote>', 'the commentary') : '' },
          { id: 'x:table', span: 'full', html: blk('x:table', '<div class="eoy-card">' + hd('h3', 'x:table', 'Headline numbers') + '<table class="eoy-tbl eoy-tbl--exec"><thead><tr><th>Report</th><th>Measure</th><th class="num is-ty">' + Y + (cur ? ' YTD' : '') + '</th><th class="num">' + (Y - 1) + (cur ? ' same days' : '') + '</th><th class="num">Change</th>' + (paceCol ? '<th class="num is-pace" title="Estimate for the whole of ' + Y + ': this year so far, scaled by how ' + (Y - 1) + ' finished from the same point">Full-year pace</th>' : '') + '</tr></thead><tbody>' + rowsH + '</tbody></table></div>', 'the headline numbers') },
          { id: 'x:hl', span: 'full', html: hl.length ? blk('x:hl', '<div class="eoy-hl">' + hd('h3', 'x:hl', 'Highlights') + '<ul>' + hl.join('') + '</ul></div>', 'the highlights') : '' }
        ]) +
      '</div>' + pageFoot('');
  }

  var PAGE_CSS = '@page { size: letter landscape; margin: 12mm; }';
  function fitPaper(doc) {
    var SHEET = 712, WIDTH = 964;
    [].forEach.call(doc.querySelectorAll('.eoy-page'), function (p) {
      var sheet = p.parentNode.classList.contains('eoy-sheet') ? p.parentNode : null;
      if (!sheet) { sheet = document.createElement('div'); sheet.className = 'eoy-sheet'; p.parentNode.insertBefore(sheet, p); sheet.appendChild(p); }
      p.style.transform = ''; p.style.minHeight = '';
      var fits = function (z) { p.style.width = (WIDTH / z) + 'px'; return p.offsetHeight * z <= SHEET; };
      var z = 1;
      if (!fits(1)) {
        var lo = 0.45, hi = 1;
        for (var k = 0; k < 9; k++) { var mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
        z = lo;
        fits(z);
      }
      p.style.minHeight = (SHEET / z) + 'px';
      p.style.transform = 'scale(' + z + ')';
    });
  }
  function unfitPaper(doc) {
    doc.classList.remove('is-paper');
    [].forEach.call(doc.querySelectorAll('.eoy-sheet'), function (s) {
      var p = s.firstChild;
      p.style.transform = ''; p.style.minHeight = ''; p.style.width = '';
      s.parentNode.insertBefore(p, s); s.parentNode.removeChild(s);
    });
  }
  function printReport(mode) {
    if (!built) return;
    if (built.sections.some(function (s) { return !s.data; })) { q('eoyStatus').textContent = 'Wait until every report has loaded, then ' + (mode === 'pdf' ? 'save the PDF.' : 'print.'); return; }
    q('eoyStatus').textContent = mode === 'pdf' ? 'In the print window, choose Save as PDF (or Microsoft Print to PDF) as the printer.' : '';
    var page = document.createElement('style'), docEl = q('eoyDoc');
    page.textContent = PAGE_CSS;
    document.head.appendChild(page);
    docEl.classList.add('is-paper');
    fitPaper(docEl);
    var done = function () { if (page.parentNode) page.parentNode.removeChild(page); unfitPaper(docEl); window.removeEventListener('afterprint', done); };
    var shown = false, mark = function () { shown = true; };
    window.addEventListener('afterprint', done);
    window.addEventListener('beforeprint', mark);
    try { window.print(); } catch (x) {  }
    window.removeEventListener('beforeprint', mark);
    if (shown) return;
    done();
    downloadPrintable();
  }

  function xpItem(key, icon, label, sub) {
    return '<button type="button" class="eoy-xp__item" role="menuitem" tabindex="-1" data-eoy="xp-' + key + '">' + icon +
      '<span><b>' + label + '</b><small>' + sub + '</small></span></button>';
  }
  function xpOpen() { var m = root && q('eoyXpMenu'); return !!(m && !m.hidden); }
  function xpItems() { return [].slice.call(q('eoyXpMenu').querySelectorAll('.eoy-xp__item')); }
  function xpToggle() {
    if (xpOpen()) { xpClose(true); return; }
    q('eoyXpMenu').hidden = false;
    q('eoyXpBtn').setAttribute('aria-expanded', 'true');
    xpItems()[0].focus();
  }
  function xpClose(refocus) {
    if (!root || !q('eoyXpMenu')) return;
    q('eoyXpMenu').hidden = true;
    q('eoyXpBtn').setAttribute('aria-expanded', 'false');
    if (refocus) q('eoyXpBtn').focus();
  }
  function xpMove(key) {
    var list = xpItems(), at = list.indexOf(document.activeElement), n = list.length;
    var to = key === 'Home' ? 0 : key === 'End' ? n - 1 : key === 'ArrowDown' ? (at + 1) % n : (at - 1 + n) % n;
    list[to].focus();
  }

  var P = {
    NAVY: '14284B', DEEP: '0B1830', RED: 'E31E24', SKY: 'C3E3EB', SKY2: '8FC3D1', SOFT: 'EEF5F8', LINE: 'DBE6EA',
    INK: '23262B', MUTED: '5B6066', GOOD: '1A7F4B', BAD: 'C8102E', FLAT: '6B7378', WHITE: 'FFFFFF', FONT: 'Calibri'
  };
  function pHex(c) { return String(c || '').replace('#', '').toUpperCase(); }
  function pCut(s, n) { s = String(s === null || s === undefined ? '' : s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function pRuns(s, base) {
    return String(s).split('**').map(function (t, i) { return { text: t, options: Object.assign({}, base || {}, i % 2 ? { bold: true } : {}) }; }).filter(function (r) { return r.text; });
  }
  function pChange(c, good) {
    if (!c) return { text: 'no comparison', color: P.FLAT };
    if (Math.abs(c.v) < 0.0005) return { text: '● level', color: P.FLAT };
    var up = c.v > 0, ok = good === 'down' ? !up : up;
    return { text: (up ? '▲ ' : '▼ ') + Math.abs(c.v * 100).toFixed(1) + (c.pts ? ' pts' : '%'), color: ok ? P.GOOD : P.BAD };
  }
  function pptxReport(btn) {
    var status = q('eoyStatus');
    if (!built) return;
    if (built.sections.some(function (s) { return !s.data; })) { status.textContent = 'Wait until every report has loaded, then download the slides.'; return; }
    if (typeof window.loadPptx !== 'function') { status.textContent = 'PowerPoint isn\'t available here. Use Download Excel or Save as PDF.'; return; }
    btn.disabled = true;
    status.textContent = 'Preparing your slides…';
    Promise.all([window.loadPptx(), logoData()]).then(function (got) {
      var pptx = makeDeck(got[0], got[1]);
      var name = built.title.replace(/[^\w]+/g, '_').replace(/^_|_$/g, '') + '_' + new Date().toLocaleDateString('en-CA');
      return pptx.write({ outputType: 'blob' }).then(function (blob) {
        if (window.AbcExcel && window.AbcExcel.save) window.AbcExcel.save(blob, name, 'pptx');
        else return pptx.writeFile({ fileName: name + '.pptx' });
      }).then(function () { status.textContent = 'Downloaded ' + name + '.pptx.'; announce('Slides downloaded.'); });
    }).catch(function (err) {
      console.error('Year-end PowerPoint failed:', err);
      status.textContent = 'The slides could not be made. Check your connection (the PowerPoint tool loads from the web) and try again.';
    }).then(function () { btn.disabled = false; });
  }
  function makeDeck(PptxGenJS, logo) {
    var b = built, Y = b.year, cur = Y === new Date().getFullYear(), o = b.opt;
    var tyL = Y + (cur ? ' YTD' : ''), lyL = (Y - 1) + (cur ? ' same days' : '');
    var period = cur ? Y + ' year to date vs. the same days of ' + (Y - 1) : Y + ' full year vs. ' + (Y - 1);
    var stamp = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    var off = function (id) { if (/^x:/.test(id) && !o.exec) return true; if (/^w:/.test(id) && !o.watch) return true; return partOff(id); };
    var pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.title = b.title; pptx.company = 'ABC'; pptx.author = b.by || 'Commercialization Reports';
    var W = 13.333, F = P.FONT, slideNo = 0;
    var ok = b.sections.map(function (s, k) { return { s: s, k: k, d: s.data }; }).filter(function (x) { return x.d && x.d.metrics; });

    function frame(kicker, title, takeaway) {
      var s = pptx.addSlide(); slideNo++;
      s.background = { color: P.WHITE };
      s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: W, h: 0.09, fill: { color: P.NAVY }, line: { color: P.NAVY } });
      s.addShape(pptx.ShapeType.rect, { x: 0.55, y: 0.42, w: 0.42, h: 0.06, fill: { color: P.RED }, line: { color: P.RED } });
      if (kicker) s.addText(kicker.toUpperCase(), { x: 1.05, y: 0.3, w: 9, h: 0.3, fontFace: F, fontSize: 10.5, bold: true, color: P.RED, charSpacing: 1.5, margin: 0 });
      s.addText(title, { x: 0.55, y: 0.6, w: 12.2, h: 0.62, fontFace: F, fontSize: 28, bold: true, color: P.NAVY, fit: 'shrink', margin: 0 });
      if (takeaway) s.addText(pRuns(takeaway), { x: 0.55, y: 1.2, w: 12.2, h: 0.5, fontFace: F, fontSize: 15, color: P.MUTED, fit: 'shrink', valign: 'top', margin: 0 });
      s.addShape(pptx.ShapeType.line, { x: 0.55, y: 7.0, w: 12.23, h: 0, line: { color: P.LINE, width: 0.75 } });
      s.addText((o.conf ? 'CONFIDENTIAL  ·  ' : '') + pCut(b.title, 70) + '  ·  ' + period, { x: 0.55, y: 7.05, w: 10, h: 0.3, fontFace: F, fontSize: 9, color: P.MUTED, margin: 0, bold: false });
      s.addText(String(slideNo), { x: 11.8, y: 7.05, w: 0.98, h: 0.3, fontFace: F, fontSize: 9, color: P.MUTED, align: 'right', margin: 0 });
      return s;
    }
    function tile(s, x, y, w, h, top, m) {
      var c = change(m.ty, m.lytd, m.fmt), ch = pChange(c, m.good), pace = m.est !== null && m.est !== undefined && h - (top ? 0.27 : 0) >= 1.78;
      s.addShape(pptx.ShapeType.roundRect, { x: x, y: y, w: w, h: h, rectRadius: 0.08, fill: { color: P.WHITE }, line: { color: P.LINE, width: 1 }, shadow: { type: 'outer', blur: 4, offset: 1.5, angle: 90, color: '0B1830', opacity: 0.12 } });
      s.addShape(pptx.ShapeType.rect, { x: x, y: y + 0.12, w: 0.07, h: h - 0.24, fill: { color: ch.color }, line: { color: ch.color } });
      var yy = y + 0.16, iw = w - 0.45;
      if (top) { s.addText(pCut(top, 48).toUpperCase(), { x: x + 0.27, y: yy, w: iw, h: 0.26, fontFace: F, fontSize: 9, bold: true, color: P.MUTED, charSpacing: 0.8, margin: 0, fit: 'shrink' }); yy += 0.27; }
      s.addText(pCut(m.label, 60), { x: x + 0.27, y: yy, w: iw, h: 0.3, fontFace: F, fontSize: 12.5, bold: true, color: P.INK, margin: 0, fit: 'shrink' });
      var foot = pace ? 0.68 : 0.42, vh = Math.min(0.8, y + h - foot - (yy + 0.32) - 0.04);
      s.addText(short(m.ty, m.fmt), { x: x + 0.27, y: yy + 0.32, w: iw, h: vh, fontFace: F, fontSize: vh >= 0.66 ? 36 : vh >= 0.52 ? 28 : 22, bold: true, color: P.NAVY, margin: 0, fit: 'shrink', valign: 'middle' });
      s.addText([
        { text: ch.text, options: { bold: true, color: ch.color } },
        { text: '   vs ' + short(m.lytd, m.fmt) + ' in ' + lyL, options: { color: P.MUTED } }
      ], { x: x + 0.27, y: y + h - foot, w: iw, h: 0.28, fontFace: F, fontSize: 11, margin: 0, fit: 'shrink' });
      if (pace) s.addText('Full-year pace ≈ ' + short(m.est, m.fmt) + '  (' + (Y - 1) + ': ' + short(m.ly, m.fmt) + ')', { x: x + 0.27, y: y + h - 0.4, w: iw, h: 0.26, fontFace: F, fontSize: 10, italic: true, color: P.MUTED, margin: 0, fit: 'shrink' });
    }
    function rankTable(s, x, y, w, title, group, fmt, rows, maxRows) {
      var narrow = w < 8, yS = cur ? Y + ' YTD' : String(Y), lS = cur ? (Y - 1) + ' YTD' : String(Y - 1);
      s.addText(title, { x: x, y: y, w: w, h: 0.36, fontFace: F, fontSize: 14, bold: true, color: P.NAVY, margin: 0, fit: 'shrink' });
      var hdr = function (t, al) { return { text: t, options: { bold: true, color: P.WHITE, fill: { color: P.NAVY }, align: al || 'right', fontSize: 10.5 } }; };
      var data = [[hdr('#', 'center'), hdr(group || 'Name', 'left'), hdr(yS)].concat(narrow ? [] : [hdr(lS)], [hdr('Change'), hdr('%')])];
      var numW = narrow ? [1.0, 1.0, 0.75] : [1.15, 1.15, 1.15, 0.9], nameW = w - 0.38 - numW.reduce(function (a, v) { return a + v; }, 0);
      var maxName = Math.floor(nameW * 11.5);
      rows.slice(0, maxRows).forEach(function (r, i) {
        var diff = r.ty - r.ly, c = change(r.ty, r.ly, fmt), col = diff > 0 ? P.GOOD : diff < 0 ? P.BAD : P.FLAT, fill = { color: i % 2 ? P.SOFT : P.WHITE };
        var tag = r.tag ? '  ' + r.tag : '', name = pCut(r.name, Math.max(12, maxName - tag.length));
        data.push([
          { text: String(i + 1), options: { align: 'center', color: P.MUTED, fill: fill } },
          { text: [{ text: name, options: { bold: true, color: P.INK } }].concat(tag ? [{ text: tag, options: { color: P.MUTED, fontSize: 9 } }] : []), options: { align: 'left', fill: fill } },
          { text: short(r.ty, fmt), options: { align: 'right', color: P.INK, fill: fill } }
        ].concat(narrow ? [] : [{ text: short(r.ly, fmt), options: { align: 'right', color: P.MUTED, fill: fill } }], [
          { text: (diff > 0 ? '+' : diff < 0 ? '−' : '') + short(Math.abs(diff), fmt), options: { align: 'right', bold: true, color: col, fill: fill } },
          { text: c ? changeText(c) : '—', options: { align: 'right', color: col, fill: fill } }
        ]));
      });
      s.addTable(data, { x: x, y: y + 0.42, w: w, colW: [0.38, nameW].concat(numW), fontFace: F, fontSize: 10.5, rowH: 0.34, valign: 'middle',
        border: { type: 'solid', pt: 0.5, color: P.LINE }, margin: [0, 0.06, 0, 0.06], autoPage: false });
    }

    var amt = function (v, f) { return (v < 0 ? '−' : '+') + short(Math.abs(v), f); };
    var pctTxt = function (c) { return c ? (c.v >= 0 ? '+' : '−') + Math.abs(c.v * 100).toFixed(1) + (c.pts ? ' pts' : '%') : ''; };
    function deepSummary(s, d, k) {
      var left = [], right = [], trend = '';
      var verdict = function (m, c) { if (!c || Math.abs(c.v) < 0.0005) return 'level with'; return (m.good === 'down' ? c.v < 0 : c.v > 0) ? 'ahead of' : 'behind'; };
      left.push({ h: 'Results' });
      var ahead = 0, counted = 0;
      d.metrics.forEach(function (m) {
        if (m.ty === null) return;
        var c = change(m.ty, m.lytd, m.fmt), v = verdict(m, c);
        if (c && Math.abs(c.v) >= 0.0005) { counted++; if (v === 'ahead of') ahead++; }
        var line = '**' + m.label + '**: ' + short(m.ty, m.fmt);
        if (!c) line += ' (no ' + lyL + ' figure to compare).';
        else line += ', ' + (Math.abs(c.v) < 0.0005 ? 'level with ' + lyL : (m.fmt === 'pct' ? '' : amt(m.ty - m.lytd, m.fmt) + ', ') + pctTxt(c) + ' vs ' + short(m.lytd, m.fmt) + ' in ' + lyL) +
          (m.good === 'down' && Math.abs(c.v) >= 0.0005 ? ' (lower is better: ' + v + ' last year)' : '') + '.';
        if (m.est !== null && m.est !== undefined) { var pc = change(m.est, m.ly, m.fmt); line += ' On pace for about **' + short(m.est, m.fmt) + '** for the full year' + (pc ? ' (' + pctTxt(pc) + ' vs ' + short(m.ly, m.fmt) + ' in ' + (Y - 1) + ')' : '') + '.'; }
        left.push(line);
      });
      if (counted > 1) left.push(ahead + ' of ' + counted + ' measures are ahead of ' + lyL + '.');
      var c0 = d.chart, sTy = c0 && c0.series[c0.series.length - 1], sLy = c0 && c0.series[0];
      if (c0 && sTy && sLy && c0.cats.length === 12 && c0.fmt !== 'pct') {
        var last = d.partial && d.end ? d.end.getUTCMonth() : 11;
        var monthDone = !d.partial || !d.end || new Date(Date.UTC(d.end.getUTCFullYear(), d.end.getUTCMonth() + 1, 0)).getUTCDate() === d.end.getUTCDate();
        var upTo = monthDone ? last : last - 1;
        var mos = [];
        for (var i = 0; i <= upTo; i++) { var a = sTy.values[i], bb = sLy.values[i]; if (a !== null && a !== undefined && bb) mos.push({ i: i, ty: a, ly: bb, c: (a - bb) / Math.abs(bb) }); }
        if (mos.length >= 2) {
          var up = d.metrics[0].good === 'down' ? function (x) { return x.c < 0; } : function (x) { return x.c > 0; };
          var wins = mos.filter(up).length, byC = mos.slice().sort(function (p, q) { return q.c - p.c; }), byV = mos.slice().sort(function (p, q) { return q.ty - p.ty; });
          var lab = d.metrics[0].label.replace(/^./, function (ch) { return ch.toLowerCase(); });
          left.push({ h: 'Trend by month' });
          left.push('**' + Y + ' beat ' + (Y - 1) + ' in ' + wins + ' of ' + mos.length + '** full months on ' + lab + (d.metrics[0].good === 'down' ? ' (lower is better)' : '') + '.');
          left.push('Largest month: **' + MONTHS3[byV[0].i] + '** at ' + short(byV[0].ty, c0.fmt) + '. Best month vs last year: **' + MONTHS3[byC[0].i] + '** (' + pctTxt({ v: byC[0].c }) + '); weakest: **' + MONTHS3[byC[byC.length - 1].i] + '** (' + pctTxt({ v: byC[byC.length - 1].c }) + ').');
          if (mos.length >= 6) {
            var r3 = mos.slice(-3), sum = function (l, f) { return l.reduce(function (t, x) { return t + x[f]; }, 0); };
            var rc = (sum(r3, 'ty') - sum(r3, 'ly')) / Math.abs(sum(r3, 'ly')), yc = (sum(mos, 'ty') - sum(mos, 'ly')) / Math.abs(sum(mos, 'ly'));
            var gap = rc - yc, word = Math.abs(gap) < 0.01 ? 'in line with' : (gap > 0) === (d.metrics[0].good !== 'down') ? 'better than' : 'weaker than';
            var r3t = 'The last 3 full months (' + MONTHS3[r3[0].i] + '–' + MONTHS3[r3[2].i] + ') ran ' + pctTxt({ v: rc }) + ' vs ' + (Y - 1) + ', ' + word + ' the ' + pctTxt({ v: yc }) + ' for all full months so far.';
            left.push(r3t);
            trend = Y + ' beat ' + (Y - 1) + ' in ' + wins + ' of ' + mos.length + ' full months. ' + r3t;
          } else trend = Y + ' beat ' + (Y - 1) + ' in ' + wins + ' of ' + mos.length + ' full months.';
          if (!monthDone && d.end) left.push(MONTHS3[last] + ' is still under way (through ' + day(d.end, false) + '), so it is left out of the month comparisons.');
        }
      }
      var bds = (d.breakdowns || []).map(function (bd, i) { return { bd: bd, i: i }; }).filter(function (z) { return !z.bd.error && z.bd.rows && z.bd.rows.length; });
      if (bds.length) right.push({ h: 'What drove it' });
      bds.slice(0, 2).forEach(function (z) {
        var bd = z.bd, f = bd.fmt, what = String(bd.title).replace(/^Top /, ''), Wh = what.replace(/^./, function (c) { return c.toUpperCase(); });
        var mi = d.sp && d.sp.breakdowns && d.sp.breakdowns[z.i] ? d.sp.breakdowns[z.i].metric || 0 : 0, tot = d.metrics[mi] ? d.metrics[mi].ty : null;
        var lead = bd.rows[0], lc = change(lead.ty, lead.ly, f), top5 = bd.rows.slice(0, 5).reduce(function (t, r) { return t + r.ty; }, 0);
        var line = '**' + Wh + '**: ' + (bd.count ? bd.count.toLocaleString('en-US') + ' with activity. ' : '') + 'Largest is **' + lead.name + '** at ' + short(lead.ty, f) + (lc ? ' (' + pctTxt(lc) + ')' : '') + '.';
        if (tot && f !== 'pct' && top5 <= tot * 1.01 && bd.rows.length >= 5) line += ' The top 5 make up ' + Math.round(top5 / tot * 100) + '% of the total.';
        right.push(line);
        var g = (bd.gainers || []).slice(0, 3), dcl = (bd.decliners || []).slice(0, 3), nm2 = function (r) { return '**' + r.name + '** (' + amt(r.diff, f) + ')'; };
        if (g.length) right.push('Biggest gains: ' + g.map(nm2).join(', ') + '. Together ' + amt(g.reduce(function (t, r) { return t + r.diff; }, 0), f) + '.');
        if (dcl.length) right.push('Biggest drops: ' + dcl.map(nm2).join(', ') + '. Together ' + amt(dcl.reduce(function (t, r) { return t + r.diff; }, 0), f) + '.');
      });
      var watch = [];
      var behind = d.metrics.filter(function (m) { var c = change(m.ty, m.lytd, m.fmt); return c && Math.abs(c.v) >= 0.0005 && verdict(m, c) === 'behind'; });
      if (behind.length) watch.push('Behind ' + lyL + ': ' + behind.map(function (m) { return '**' + m.label + '** (' + pctTxt(change(m.ty, m.lytd, m.fmt)) + ')'; }).join(', ') + '.');
      else if (counted) watch.push('Every measure is level with or ahead of ' + lyL + '.');
      var worst = null;
      bds.forEach(function (z) { var r = (z.bd.decliners || [])[0]; if (r && z.bd.fmt === 'money' && (!worst || r.diff < worst.r.diff)) worst = { r: r, bd: z.bd }; });
      if (worst) { var wc = change(worst.r.ty, worst.r.ly, 'money'); watch.push('Largest single drop: **' + worst.r.name + '**, ' + amt(worst.r.diff, 'money') + (wc ? ' (' + pctTxt(wc) + ')' : '') + ' in ' + String(worst.bd.title).replace(/^Top /, '') + '. Worth a closer look.'); }
      (d.snapshot || []).forEach(function (x) { if (x.value !== null && x.value !== undefined) watch.push('Today: **' + x.label + '** ' + short(x.value, x.fmt) + '.'); });
      if (isFiltered(s)) watch.push('These figures are filtered: ' + filterLine(s.filters.applied) + '.');
      if (watch.length) { right.push({ h: 'What to watch' }); right = right.concat(watch); }
      if (secNote(k) && !off(k + ':note')) { right.push({ h: nm(k + ':note', 'Notes') }); right.push(secNote(k).replace(/\n+/g, ' ')); }
      return { left: left, right: right, trend: trend };
    }
    function colSize(items, w, h) {
      var bw = w - 0.5, bh = h - 0.65, size = 13;
      var height = function (pt) {
        var cpl = Math.floor((bw - 0.2) * 72 / (pt * 0.53));
        return items.reduce(function (t, it) {
          if (it.h) return t + ((pt - 2) * 1.3 + 12) / 72;
          var n = String(it).replace(/\*\*/g, '').length;
          return t + (Math.ceil(n / cpl) * pt * 1.25 + 5) / 72;
        }, 0) + 0.1;
      };
      while (size > 9 && height(size) > bh) size -= 0.5;
      return size;
    }
    function textCol(s, x, y, w, h, title, items, size) {
      s.addShape(pptx.ShapeType.roundRect, { x: x, y: y, w: w, h: h, rectRadius: 0.08, fill: { color: P.SOFT }, line: { color: P.LINE, width: 0.75 } });
      s.addText(title, { x: x + 0.25, y: y + 0.14, w: w - 0.5, h: 0.34, fontFace: F, fontSize: 14, bold: true, color: P.NAVY, margin: 0 });
      if (!items.length) { s.addText('Nothing more to add for this report.', { x: x + 0.25, y: y + 0.55, w: w - 0.5, h: 0.4, fontFace: F, fontSize: 12, italic: true, color: P.MUTED, margin: 0 }); return; }
      var bw = w - 0.5, bh = h - 0.65;
      size = size || colSize(items, w, h);
      var runs = [];
      items.forEach(function (it, i) {
        if (it.h) { runs.push({ text: String(it.h).toUpperCase(), options: { bold: true, color: P.RED, fontSize: size - 2, charSpacing: 1, breakLine: true, paraSpaceBefore: i ? 8 : 0, paraSpaceAfter: 2 } }); return; }
        var parts = pRuns(it, { color: P.INK, fontSize: size });
        Object.assign(parts[0].options, { bullet: { indent: 12 }, paraSpaceAfter: 4 });
        parts[parts.length - 1].options.breakLine = true;
        runs = runs.concat(parts);
      });
      s.addText(runs, { x: x + 0.25, y: y + 0.55, w: bw, h: bh, fontFace: F, valign: 'top', margin: 0 });
    }

    var c0 = pptx.addSlide(); slideNo++;
    c0.background = { color: P.DEEP };
    c0.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: W, h: 7.5, fill: { type: 'solid', color: P.NAVY }, line: { color: P.NAVY } });
    c0.addShape(pptx.ShapeType.rtTriangle, { x: 7.2, y: 0, w: 6.133, h: 7.5, flipH: true, fill: { color: P.DEEP }, line: { color: P.DEEP } });
    c0.addShape(pptx.ShapeType.rect, { x: 0, y: 7.32, w: W, h: 0.18, fill: { color: P.RED }, line: { color: P.RED } });
    if (logo) {
      c0.addShape(pptx.ShapeType.roundRect, { x: 0.8, y: 0.65, w: 2.1, h: 0.95, rectRadius: 0.1, fill: { color: P.WHITE }, line: { color: P.WHITE } });
      c0.addImage({ data: logo, x: 0.95, y: 0.72, w: 1.8, h: 0.81, sizing: { type: 'contain', w: 1.8, h: 0.81 } });
    }
    c0.addText('YEAR-END REPORT', { x: 0.8, y: 2.25, w: 8, h: 0.4, fontFace: F, fontSize: 14, bold: true, color: P.SKY2, charSpacing: 3, margin: 0 });
    c0.addText(b.title, { x: 0.8, y: 2.7, w: 9.5, h: 1.3, fontFace: F, fontSize: 46, bold: true, color: P.WHITE, fit: 'shrink', valign: 'top', margin: 0 });
    c0.addShape(pptx.ShapeType.rect, { x: 0.8, y: 4.15, w: 0.9, h: 0.07, fill: { color: P.RED }, line: { color: P.RED } });
    c0.addText((o.sub ? o.sub + '\n' : '') + period, { x: 0.8, y: 4.35, w: 9.5, h: 0.9, fontFace: F, fontSize: 18, color: P.SKY, valign: 'top', margin: 0, fit: 'shrink' });
    c0.addText((b.by ? 'Prepared by ' + b.by + '  ·  ' : '') + stamp + (o.conf ? '  ·  CONFIDENTIAL' : ''), { x: 0.8, y: 6.45, w: 11, h: 0.4, fontFace: F, fontSize: 12, color: P.WHITE, margin: 0 });
    c0.addText('ABC  ·  Commercialization Reports', { x: 0.8, y: 6.8, w: 11, h: 0.3, fontFace: F, fontSize: 10, color: P.SKY2, margin: 0 });

    if (o.contents && ok.length > 1) {
      var tc = frame('Contents', 'What\'s inside', ok.length + ' reports, ' + period + '.');
      var items = [];
      if (o.exec) items.push(nm('x:title', 'Executive summary'));
      if (o.watch) items.push(nm('w:title', 'Where to focus'));
      ok.forEach(function (x) { items.push(secTitle(x.k)); });
      var colN = items.length > 8 ? 2 : 1, per = Math.ceil(items.length / colN);
      items.forEach(function (t, i) {
        var col = Math.floor(i / per), row = i % per, x = 0.8 + col * 6.1, y = 2.0 + row * Math.min(0.55, 4.6 / per);
        tc.addShape(pptx.ShapeType.ellipse, { x: x, y: y + 0.02, w: 0.36, h: 0.36, fill: { color: i < (o.exec ? 1 : 0) + (o.watch ? 1 : 0) ? P.RED : P.NAVY }, line: { type: 'none' } });
        tc.addText(String(i + 1), { x: x, y: y + 0.02, w: 0.36, h: 0.36, fontFace: F, fontSize: 11, bold: true, color: P.WHITE, align: 'center', valign: 'middle', margin: 0 });
        tc.addText(pCut(t, 60), { x: x + 0.5, y: y, w: 5.4, h: 0.4, fontFace: F, fontSize: 16, color: P.INK, valign: 'middle', margin: 0, fit: 'shrink' });
      });
    }

    var w0 = watchData();
    if (o.exec && !off('x:kpis') && ok.length) {
      var score = w0.total ? w0.ahead + ' of ' + w0.total + ' measures are ahead of ' + lyL + '.' : '';
      for (var p = 0; p < ok.length; p += 8) {
        var page = ok.slice(p, p + 8), sx = frame(nm('x:title', 'Executive summary'), nm('x:head', Y + ' at a glance'), p ? '' : score);
        var cols = page.length <= 3 ? page.length : page.length <= 4 ? 2 : page.length <= 6 ? 3 : 4, rowsN = Math.ceil(page.length / cols);
        var gap = 0.25, tw = (12.23 - gap * (cols - 1)) / cols, th = Math.min(2.1, (4.9 - gap * (rowsN - 1)) / rowsN);
        page.forEach(function (x, i) {
          var m = x.d.metrics[0];
          tile(sx, 0.55 + (i % cols) * (tw + gap), 1.85 + Math.floor(i / cols) * (th + gap), tw, th, secTitle(x.k), m);
        });
      }
    }

    if (b.notes && !off('x:notes')) {
      var sc = frame(nm('x:title', 'Executive summary'), nm('x:notes', 'Commentary'), '');
      sc.addShape(pptx.ShapeType.rect, { x: 0.55, y: 1.6, w: 0.08, h: 4.9, fill: { color: P.RED }, line: { color: P.RED } });
      sc.addText('“', { x: 0.85, y: 1.35, w: 1, h: 1, fontFace: 'Georgia', fontSize: 72, color: P.SKY2, margin: 0 });
      sc.addText(b.notes, { x: 0.95, y: 2.1, w: 11.6, h: 3.9, fontFace: F, fontSize: b.notes.length > 700 ? 15 : 19, color: P.INK, valign: 'top', fit: 'shrink', margin: 0, paraSpaceAfter: 8 });
      if (b.by) sc.addText('— ' + b.by, { x: 0.95, y: 6.1, w: 11.6, h: 0.4, fontFace: F, fontSize: 13, italic: true, color: P.MUTED, margin: 0 });
    }

    if (o.watch) {
      if (!off('w:movers') && (w0.movers.drops.length || w0.movers.gains.length)) {
        var sw = frame(nm('w:title', 'Where to focus'), nm('w:head', 'What needs attention'), 'The largest dollar changes by name, across every report.');
        var mv = function (r) { return { name: r.name, tag: pCut(secTitle(r.k), 20), ty: r.ty, ly: r.ly }; };
        rankTable(sw, 0.55, 1.85, 6.0, 'Biggest dollar drops', 'Name (report)', 'money', w0.movers.drops.slice(0, 10).map(mv), 10);
        rankTable(sw, 6.78, 1.85, 6.0, 'Biggest dollar gains', 'Name (report)', 'money', w0.movers.gains.slice(0, 10).map(mv), 10);
      }
      if (!off('w:behind') && w0.behind.length) {
        var sb = frame(nm('w:title', 'Where to focus'), nm('w:behind', 'Measures behind ' + lyL), w0.behind.length + ' of ' + w0.total + ' measures are behind ' + lyL + '.');
        var bh = [[{ text: 'Report', options: { bold: true, color: P.WHITE, fill: { color: P.NAVY } } }, { text: 'Measure', options: { bold: true, color: P.WHITE, fill: { color: P.NAVY } } },
          { text: tyL, options: { bold: true, color: P.WHITE, fill: { color: P.NAVY }, align: 'right' } }, { text: lyL, options: { bold: true, color: P.WHITE, fill: { color: P.NAVY }, align: 'right' } },
          { text: 'Change', options: { bold: true, color: P.WHITE, fill: { color: P.NAVY }, align: 'right' } }]];
        w0.behind.slice(0, 13).forEach(function (x, i) {
          var fill = { color: i % 2 ? P.SOFT : P.WHITE };
          bh.push([{ text: pCut(secTitle(x.k), 40), options: { fill: fill, color: P.MUTED } }, { text: pCut(x.m.label, 44), options: { fill: fill, bold: true, color: P.INK } },
            { text: short(x.m.ty, x.m.fmt), options: { fill: fill, align: 'right' } }, { text: short(x.m.lytd, x.m.fmt), options: { fill: fill, align: 'right', color: P.MUTED } },
            { text: pChange(x.c, x.m.good).text, options: { fill: fill, align: 'right', bold: true, color: P.BAD } }]);
        });
        sb.addTable(bh, { x: 0.55, y: 1.85, w: 12.23, colW: [3.4, 4.43, 1.5, 1.5, 1.4], fontFace: F, fontSize: 11, rowH: 0.34, valign: 'middle', border: { type: 'solid', pt: 0.5, color: P.LINE }, margin: [0, 0.08, 0, 0.08], autoPage: false });
        if (w0.behind.length > 13) sb.addText('And ' + (w0.behind.length - 13) + ' more: see the Excel download.', { x: 0.55, y: 6.6, w: 12, h: 0.3, fontFace: F, fontSize: 10, italic: true, color: P.MUTED, margin: 0 });
      }
    }

    ok.forEach(function (x, n) {
      var s = x.s, d = x.d, k = x.k, kick = 'Report ' + (n + 1) + ' of ' + ok.length + (catName(s.r) ? '  ·  ' + catName(s.r) : '');
      var hl = off(k + ':hl') ? [] : highlights(d, 3, k);
      var take = (hl[0] || '') + (isFiltered(s) ? (hl[0] ? '  ' : '') + '(Filtered: ' + filterLine(s.filters.applied) + ')' : '');
      var sl = frame(kick, secTitle(k) + ': summary', take);
      var ms = off(k + ':kpis') && off(k + ':metrics') ? [] : d.metrics.slice(0, 4);
      var ch = d.chart && !off(k + ':chart') ? chartShown(d.chart, k + ':chart') : null;
      var top = 1.85, ds = deepSummary(s, d, k);
      var tilesHere = ms.length && !ch;
      if (tilesHere) {
        var g2 = 0.2, tw2 = Math.min(4.0, (12.23 - g2 * (ms.length - 1)) / ms.length);
        ms.forEach(function (m, i) { tile(sl, 0.55 + i * (tw2 + g2), top, tw2, 1.85, '', m); });
      }
      var ty0 = tilesHere ? 3.95 : top;
      var fs = Math.min(colSize(ds.left, 6.0, 6.85 - ty0), colSize(ds.right, 6.0, 6.85 - ty0));
      textCol(sl, 0.55, ty0, 6.0, 6.85 - ty0, 'What happened', ds.left, fs);
      textCol(sl, 6.78, ty0, 6.0, 6.85 - ty0, 'What drove it and what to watch', ds.right, fs);
      if (ch) {
        var avail = 4.95, cx = ms.length ? 4.7 : 0.55, cw = 13.333 - 0.55 - cx;
        sl = frame(kick, secTitle(k) + ': ' + nm(k + ':chart', ch.title || 'By month').replace(/^./, function (c) { return c.toLowerCase(); }), ds.trend || take);
        if (ms.length) {
          var g3 = 0.2, th3 = Math.min(1.85, (avail - g3 * (ms.length - 1)) / ms.length);
          ms.forEach(function (m, i) { tile(sl, 0.55, top + i * (th3 + g3), 3.9, th3, '', m); });
        }
        sl.addShape(pptx.ShapeType.roundRect, { x: cx, y: top, w: cw, h: avail, rectRadius: 0.08, fill: { color: P.WHITE }, line: { color: P.LINE, width: 1 } });
        sl.addText(nm(k + ':chart', ch.title || 'By month') + (ch !== d.chart ? ' (running total)' : ''), { x: cx + 0.25, y: top + 0.12, w: cw - 0.5, h: 0.34, fontFace: F, fontSize: 13, bold: true, color: P.NAVY, margin: 0, fit: 'shrink' });
        var code = ch.fmt === 'money' ? '$#,##0,,"M";-$#,##0,,"M"' : ch.fmt === 'pct' ? '0%' : '#,##0';
        var maxV = 0; ch.series.forEach(function (sr) { sr.values.forEach(function (v) { if (v > maxV) maxV = v; }); });
        if (ch.fmt === 'money' && maxV < 1e6) code = '$#,##0,"K"';
        if (ch.fmt === 'money' && maxV < 1e4) code = '$#,##0';
        sl.addChart(pptx.charts.BAR, ch.series.map(function (sr) { return { name: sr.name, labels: ch.cats, values: sr.values.map(function (v) { return v === null || isNaN(v) ? 0 : v; }) }; }), {
          x: cx + 0.15, y: top + 0.5, w: cw - 0.3, h: avail - 0.6, barDir: 'col', barGrouping: 'clustered', barGapWidthPct: 55, barOverlapPct: -10,
          chartColors: ch.series.map(function (sr) { return pHex(sr.color); }),
          catAxisLabelFontSize: 11, catAxisLabelColor: P.INK, catAxisLabelFontFace: F, catAxisLineShow: true, catAxisLineColor: 'B8C4CA',
          valAxisLabelFontSize: 10, valAxisLabelColor: P.MUTED, valAxisLabelFontFace: F, valAxisLineShow: false, valAxisLabelFormatCode: code,
          valGridLine: { color: 'E3EBEE', size: 0.75 }, showLegend: true, legendPos: 't', legendFontSize: 11, legendFontFace: F, legendColor: P.INK
        });
      }
      var bds = (d.breakdowns || []).map(function (bd, i) { return { bd: bd, i: i }; }).filter(function (z) { return !z.bd.error && z.bd.rows && z.bd.rows.length && !off(k + ':bd' + z.i); });
      for (var t = 0; t < bds.length; t += 2) {
        var two = bds.slice(t, t + 2), st = frame(kick, secTitle(k) + ': ' + (two.length > 1 ? 'who moved the numbers' : nm(k + ':bd' + two[0].i, two[0].bd.title)),
          hl.filter(function (h) { return h.indexOf('**') !== 0; }).slice(0, 2).join('  ') || '');
        two.forEach(function (z, j) {
          var sh = bdRows(z.bd, k + ':bd' + z.i), tag = { top: '', gains: ' (biggest gains)', drops: ' (biggest drops)' }[sh.v];
          var full2 = two.length === 1;
          rankTable(st, full2 ? 0.55 : 0.55 + j * 6.23, 1.85, full2 ? 12.23 : 6.0, nm(k + ':bd' + z.i, z.bd.title) + tag, z.bd.group, z.bd.fmt, sh.rows, 12);
        });
      }
    });

    var sa = frame('Notes', 'About these numbers', '');
    var lines = [
      { text: 'Period: ', options: { bold: true } }, { text: period + '. ' + (cur ? 'Each report runs Jan 1 through its latest data; last year covers the same days.' : 'Whole calendar years.'), options: { breakLine: true } },
      { text: 'Full-year pace: ', options: { bold: true } }, { text: 'an estimate. This year so far × (last year\'s whole year ÷ last year\'s same days).', options: { breakLine: true } },
      { text: 'Colors: ', options: { bold: true } }, { text: 'green is better than last year, red is worse (for measures where lower is better, a drop is green).', options: { breakLine: true } }
    ];
    sa.addText(lines, { x: 0.55, y: 1.6, w: 12.23, h: 1.4, fontFace: F, fontSize: 12.5, color: P.INK, valign: 'top', margin: 0, paraSpaceAfter: 6 });
    var src = [[{ text: 'Report', options: { bold: true, color: P.WHITE, fill: { color: P.NAVY } } }, { text: 'Filters', options: { bold: true, color: P.WHITE, fill: { color: P.NAVY } } }, { text: 'Source', options: { bold: true, color: P.WHITE, fill: { color: P.NAVY } } }]];
    b.sections.forEach(function (s, i) {
      var fill = { color: i % 2 ? P.SOFT : P.WHITE }, dd = s.data || {};
      src.push([{ text: pCut(secTitle(i), 50), options: { fill: fill, bold: true } },
        { text: pCut(isFiltered(s) ? filterLine(s.filters.applied) : 'None (company-wide)', 90), options: { fill: fill, color: P.MUTED } },
        { text: pCut(dd.source || (dd.error || dd.empty ? (dd.error || dd.empty) : ''), 70), options: { fill: fill, color: P.MUTED } }]);
    });
    sa.addTable(src.slice(0, 15), { x: 0.55, y: 3.1, w: 12.23, colW: [3.6, 5.13, 3.5], fontFace: F, fontSize: 10.5, rowH: 0.3, valign: 'middle', border: { type: 'solid', pt: 0.5, color: P.LINE }, margin: [0, 0.08, 0, 0.08], autoPage: false });
    return pptx;
  }

  function pageCSS() {
    var out = [];
    [].forEach.call(document.styleSheets, function (s) {
      try { [].forEach.call(s.cssRules, function (r) { out.push(r.cssText); }); } catch (x) {  }
    });
    return out.join('\n');
  }
  function logoData() {
    if (!window.fetch || !window.FileReader) return Promise.resolve(null);
    return fetch('assets/logo.png').then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) {
      if (!b) return null;
      return new Promise(function (res) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = function () { res(null); }; fr.readAsDataURL(b); });
    }).catch(function () { return null; });
  }
  function downloadPrintable() {
    var status = q('eoyStatus'), b = built;
    status.textContent = 'Printing is blocked inside Domo. Preparing a print-ready file…';
    logoData().then(function (logo) {
      var doc = q('eoyDoc').innerHTML.replace(/<span class="eoy-ctl">[\s\S]*?<\/span>/g, '').replace(/<button type="button" class="eoy-x"[\s\S]*?<\/button>/g, '')
        .replace(/<div class="eoy-view seg"[\s\S]*?<\/div>/g, '')
        .replace(/ contenteditable="true"| role="textbox"| aria-label="Heading, select to rename:[^"]*"/g, '');
      if (logo) doc = doc.split('src="assets/logo.png"').join('src="' + logo + '"');
      var html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
        '<title>' + e(b.title) + '</title><style>' + pageCSS().replace(/<\/style/gi, '<\\/style') + '</style><style>' +
        'html,body{margin:0;background:#f1f6f8;overflow:auto!important}' +
        '.eoy{position:static!important;display:block!important;inset:auto}.eoy__scroll{overflow:visible}' +
        '.eoy-printhint{max-width:1080px;box-sizing:border-box;margin:16px auto 0;padding:12px 16px;display:flex;align-items:center;gap:14px;border:1px solid #dbe6ea;border-radius:12px;background:#fff;font:14px "Segoe UI",Arial,sans-serif;color:#36393d}' +
        '.eoy-printhint button{margin-left:auto;padding:9px 16px;border:0;border-radius:10px;background:#e31e24;color:#fff;font:inherit;font-weight:700;cursor:pointer}' +
        PAGE_CSS + '@media print{.eoy-printhint{display:none!important}}</style></head>' +
        '<body class="is-eoy"><div class="eoy" id="eoy"><div class="eoy__scroll">' +
        '<div class="eoy-printhint"><span>To save a PDF, choose <b>Save as PDF</b> (or <b>Microsoft Print to PDF</b>) as the printer.</span><button type="button" onclick="window.print()">Print / Save as PDF</button></div>' +
        '<div class="eoy-doc is-paper">' + doc + '</div></div></div>' +
        '<script>' + fitPaper.toString() + 'window.addEventListener("load",function(){fitPaper(document.querySelector(".eoy-doc"));' +
          'setTimeout(function(){window.print();},600);});<\/script></body></html>';
      var name = b.title.replace(/[^\w]+/g, '_').replace(/^_|_$/g, '') + '_' + new Date().toLocaleDateString('en-CA');
      window.AbcExcel.save(new Blob([html], { type: 'text/html' }), name, 'html');
      status.textContent = 'Downloaded ' + name + '.html. Open it and the print dialog appears; choose Save as PDF.';
    }, function (err) {
      console.error('Year-end print file failed:', err);
      status.textContent = 'The print-ready file could not be made. Use Download Excel instead.';
    });
  }

  function summaryText() {
    var b = built, Y = b.year, cur = Y === new Date().getFullYear(), cmp = cur ? (Y - 1) + ' same days' : String(Y - 1);
    var out = [b.title, (cur ? Y + ' year to date vs. the same days of ' + (Y - 1) : Y + ' vs. ' + (Y - 1)) + (b.by ? ' · Prepared by ' + b.by : ''), ''];
    if (b.notes) out.push(b.notes, '');
    out.push('HEADLINE NUMBERS');
    b.sections.forEach(function (s, k) {
      var d = s.data;
      if (!d || !d.metrics) return;
      out.push(secTitle(k) + (isFiltered(s) ? ' (filtered: ' + filterLine(s.filters.applied) + ')' : ''));
      d.metrics.slice(0, 3).forEach(function (m) {
        out.push('  • ' + m.label + ': ' + full(m.ty, m.fmt) + ' (' + changeText(change(m.ty, m.lytd, m.fmt)) + ' vs ' + cmp + ')' +
          (m.est !== null && m.est !== undefined ? '; full-year pace about ' + short(m.est, m.fmt) : ''));
      });
      if (secNote(k) && !partOff(k + ':note')) out.push('  ' + nm(k + ':note', 'Notes') + ': ' + secNote(k).replace(/\n+/g, ' / '));
    });
    var hl = [];
    b.sections.forEach(function (s, k) { if (s.data && s.data.metrics) highlights(s.data, 1, k).filter(function (h) { return h.indexOf('**') !== 0; }).forEach(function (h) { hl.push(secTitle(k) + ': ' + h.replace(/\*\*/g, '')); }); });
    if (hl.length) { out.push('', 'BIGGEST MOVES BY NAME'); hl.forEach(function (h) { out.push('  • ' + h); }); }
    var w = watchData(), line = function (r) { return '  • ' + r.name + ' (' + secTitle(r.k) + (r.group ? ' · ' + r.group : '') + '): ' + (r.diff < 0 ? '−' : '+') + full(Math.abs(r.diff), 'money') + ' (' + changeText(change(r.ty, r.ly, 'money')) + ')'; };
    if (w.movers.drops.length) { out.push('', 'BIGGEST DOLLAR DROPS'); w.movers.drops.slice(0, 5).forEach(function (r) { out.push(line(r)); }); }
    if (w.movers.gains.length) { out.push('', 'BIGGEST DOLLAR GAINS'); w.movers.gains.slice(0, 5).forEach(function (r) { out.push(line(r)); }); }
    if (w.total) out.push('', w.ahead + ' of ' + w.total + ' measures are ahead of ' + cmp + '.');
    return out.join('\n');
  }
  function copySummary() {
    var status = q('eoyStatus');
    if (!built || built.sections.some(function (s) { return !s.data; })) { status.textContent = 'Wait until every report has loaded, then copy.'; return; }
    var text = summaryText();
    var ok = function () { status.textContent = 'Summary copied. Paste it into an email or a Teams message.'; announce('Summary copied.'); };
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0';
    root.appendChild(ta); ta.select();
    var done = false;
    try { done = document.execCommand('copy'); } catch (x) { done = false; }
    root.removeChild(ta);
    if (done) { ok(); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok, function () { status.textContent = 'Copying is blocked here. Use Export instead.'; });
    } else status.textContent = 'Copying is blocked here. Use Export instead.';
  }

  function xlType(f) { return f === 'money' ? 'money' : f === 'pct' ? 'pct' : 'int'; }
  function excelReport(btn) {
    if (!built || !window.AbcExcel) return;
    var b = built, Y = b.year, cur = Y === new Date().getFullYear();
    var tyL = Y + (cur ? ' YTD' : ''), lyL = (Y - 1) + (cur ? ' same days' : '');
    var off = function (id) {
      if (/^x:/.test(id) && !b.opt.exec) return true;
      if (/^w:/.test(id) && !b.opt.watch) return true;
      return partOff(id);
    };
    var execRows = [], paceX = cur && b.sections.some(function (s) { return s.data && s.data.metrics && hasPace(s.data); });
    b.sections.forEach(function (s, k) {
      var d = s.data, t = secTitle(k) + (isFiltered(s) ? ' (filtered)' : '');
      if (!d || !d.metrics) { execRows.push([t, d ? (d.error || d.empty || '') : 'Still loading', '', '', ''].concat(paceX ? [''] : [])); return; }
      d.metrics.forEach(function (m) {
        var c = change(m.ty, m.lytd, m.fmt);
        execRows.push([t, m.label, full(m.ty, m.fmt), full(m.lytd, m.fmt), changeText(c)].concat(paceX ? [m.est === null || m.est === undefined ? '' : full(m.est, m.fmt)] : []));
      });
    });
    var sheets = [{ name: 'Summary', blocks: off('x:table') ? [] : [{ title: nm('x:table', 'Headline numbers'),
      columns: [{ label: 'Report' }, { label: 'Measure' }, { label: tyL }, { label: lyL }, { label: 'Change' }].concat(paceX ? [{ label: 'Full-year pace (estimate)' }] : []), rows: execRows }] }];
    if (!sheets[0].blocks.length) sheets = [];
    var w = watchData(), wBlocks = [];
    if (!off('w:movers')) {
      var wv = b.view['w:movers'] || 'drops', wl = (wv === 'gains' ? w.movers.gains : w.movers.drops).slice(0, 15);
      if (wl.length) wBlocks.push({ title: nm('w:movers', wv === 'gains' ? 'Biggest dollar gains' : 'Biggest dollar drops'),
        columns: [{ label: 'Name' }, { label: 'Report' }, { label: 'Table' }, { label: tyL, type: 'money', decimals: 0 }, { label: lyL, type: 'money', decimals: 0 }, { label: 'Change $', type: 'money', decimals: 0 }, { label: 'Change', type: 'pct' }],
        rows: wl.map(function (r) { var c = change(r.ty, r.ly, 'money'); return [r.name, secTitle(r.k), r.group || '', r.ty, r.ly, r.diff, c ? c.v : null]; }) });
    }
    if (!off('w:behind') && w.behind.length) wBlocks.push({ title: nm('w:behind', 'Measures behind ' + lyL),
      columns: [{ label: 'Report' }, { label: 'Measure' }, { label: tyL }, { label: lyL }, { label: 'Change' }],
      rows: w.behind.map(function (x) { return [secTitle(x.k), x.m.label, full(x.m.ty, x.m.fmt), full(x.m.lytd, x.m.fmt), changeText(x.c)]; }) });
    if (wBlocks.length) sheets.push({ name: nm('w:title', 'Where to focus'), blocks: wBlocks });
    b.sections.forEach(function (s, k) {
      var d = s.data;
      if (!d || !d.metrics) return;
      var blocks = [];
      if (!off(k + ':metrics')) ['money', 'count', 'pct'].forEach(function (f) {
        var ms = d.metrics.filter(function (m) { return m.fmt === f; });
        if (!ms.length) return;
        var cols = [{ label: 'Measure' }, { label: d.periods.ty, type: xlType(f), decimals: f === 'money' ? 0 : undefined }, { label: d.periods.lytd, type: xlType(f), decimals: f === 'money' ? 0 : undefined }, { label: 'Change', type: 'pct' }];
        if (d.partial) cols.push({ label: d.periods.ly, type: xlType(f), decimals: f === 'money' ? 0 : undefined });
        var pc = d.partial && ms.some(function (m) { return m.est !== null && m.est !== undefined; });
        if (pc) cols.push({ label: Y + ' full-year pace (estimate)', type: xlType(f), decimals: f === 'money' ? 0 : undefined });
        blocks.push({ part: k + ':metrics', title: nm(k + ':metrics', 'Key figures') + ': ' + { money: 'dollars', count: 'counts', pct: 'rates' }[f], columns: cols, rows: ms.map(function (m) {
          var c = change(m.ty, m.lytd, m.fmt), row = [m.label, m.ty, m.lytd, c && !c.pts ? c.v : null];
          if (d.partial) row.push(m.ly);
          if (pc) row.push(m.est === undefined ? null : m.est);
          return row;
        }) });
      });
      if (d.chart && !off(k + ':chart')) {
        var ch = chartShown(d.chart, k + ':chart'), run = ch !== d.chart;
        blocks.push({ part: k + ':chart', title: nm(k + ':chart', ch.title) + (run ? ' (running total)' : ''), chart: 'column', format: xlType(ch.fmt), categoryLabel: ch.cats.length === 12 ? 'Month' : 'Year', categories: ch.cats,
          series: ch.series.map(function (x) { return { name: x.name, values: x.values.map(function (v) { return v === null ? null : v; }) }; }) });
      }
      d.breakdowns.forEach(function (bd, n) {
        if (bd.error || !bd.rows || !bd.rows.length || off(k + ':bd' + n)) return;
        var sh = bdRows(bd, k + ':bd' + n);
        if (!sh.rows.length) return;
        var xm = function (f) { return { label: f, type: xlType(bd.fmt), decimals: bd.fmt === 'money' ? 0 : undefined }; };
        blocks.push({ part: k + ':bd' + n, title: nm(k + ':bd' + n, bd.title) + { top: '', gains: ' (biggest gains)', drops: ' (biggest drops)' }[sh.v],
          columns: [{ label: bd.group || 'Name' }, xm(d.periods.ty), xm(d.periods.lytd), xm('Change'), { label: 'Change %', type: 'pct' }],
          rows: sh.rows.map(function (r) { var c = change(r.ty, r.ly, bd.fmt); return [r.name, r.ty, r.ly, r.ty - r.ly, c ? c.v : null]; }) });
      });
      if (d.snapshot && d.snapshot.length && !off(k + ':snap')) blocks.push({ part: k + ':snap', title: nm(k + ':snap', d.sp && d.sp.snapshot ? d.sp.snapshot.title : 'Today'), columns: [{ label: 'Measure' }, { label: 'Value' }], rows: d.snapshot.map(function (x) { return [x.label, full(x.value, x.fmt)]; }) });
      if (!blocks.length) return;
      var place = [].map.call(root.querySelectorAll('.eoy-flow[data-page="' + k + '"] > [data-part]'), function (x) { return x.getAttribute('data-part'); });
      blocks.forEach(function (x, n) { x.n = n; });
      blocks.sort(function (a, c) { var pa = place.indexOf(a.part), pc = place.indexOf(c.part); return pa === pc ? a.n - c.n : pa - pc; });
      sheets.push({ name: secTitle(k), blocks: blocks,
        notes: [d.periods.ty + ': ' + d.periods.tySub, d.periods.lytd + ': ' + d.periods.lytdSub]
          .concat(secNote(k) && !off(k + ':note') ? [nm(k + ':note', 'Notes') + ': ' + secNote(k).replace(/\n+/g, ' / ')] : [])
          .concat(isFiltered(s) ? ['Filtered: ' + filterLine(s.filters.applied)] : ['No report filters (company-wide)'])
          .concat(s.filters && s.filters.missing && s.filters.missing.length ? ['Not applied (column not in the dataset): ' + s.filters.missing.join(', ')] : [])
          .concat(d.source ? ['Source: ' + d.source] : []) });
    });
    btn.disabled = true;
    window.AbcExcel.download({
      fileName: b.title.replace(/[^\w]+/g, '_').replace(/^_|_$/g, '') + '_' + new Date().toLocaleDateString('en-CA'),
      title: b.title,
      notes: [(cur ? Y + ' year to date compared with the same days of ' + (Y - 1) : Y + ' compared with ' + (Y - 1)) + '. ' + (b.sections.some(isFiltered) ? 'Reports marked (filtered) follow the filters listed on their sheet; the rest are company-wide.' : 'Company-wide, no report filters.')].concat(b.by ? ['Prepared by ' + b.by] : []),
      sheets: sheets
    }).then(function () { btn.disabled = false; }, function (err) {
      btn.disabled = false;
      console.error('Year-end Excel failed:', err);
      if (typeof window.toast === 'function') window.toast('The Excel file could not be made.');
    });
  }

  function openEoy() {
    lastFocus = document.activeElement;
    if (!root) root = build();
    if (!picks.length) restorePicks();
    set.title = titleTouched ? set.title : defaultTitle();
    q('eoyName').value = set.title;
    q('eoyBy').value = set.by;
    q('eoyNotes').value = set.notes;
    root.hidden = false;
    root.classList.add('is-opening');
    setTimeout(function () { if (root) root.classList.remove('is-opening'); }, 500);
    document.body.classList.add('is-locked', 'is-eoy');
    if (built && !q('eoyOut').hidden) { var h = root.querySelector('.eoy-cover h1'); if (h) h.focus({ preventScroll: true }); }
    else showBuilder();
    if (window.AppActivity) AppActivity.visit('overlay', 'eoy', 'Year-End Report');
  }
  function closeEoy() {
    if (!root || root.hidden) return;
    root.hidden = true;
    if (window.AppActivity) AppActivity.leave('overlay');
    document.body.classList.remove('is-locked', 'is-eoy');
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }
  window.openEoy = openEoy;
  window.closeEoy = closeEoy;
})();
