
var SHOW_SAMPLE_NOTICE = false;

var CATEGORIES = {
  sales: 'Sales',
  plan: 'Budget & Forecast',
  suppliers: 'Suppliers',
  orders: 'Orders & Fulfillment',
  inventory: 'Inventory & Items',
  profit: 'Profitability',
  customers: 'Customers',
  growth: 'Growth'
};

var DATASET = 'CrossFunctional';
var SUMMARY_FILTERS = [
  { label: 'Category Manager', column: 'Category Manager' },
  { label: 'Department',       column: 'Department' },
  { label: 'Supplier Name',    column: 'Supplier Name' },
  { label: 'Member Name',      column: 'Parent Member Name' }
];

var DISTRIBUTION_FILTERS = [
  { label: 'Category Manager', column: 'Category Manager' },
  { label: 'Business Unit',    column: 'Business Unit' },
  { label: 'Department',       column: 'Department', names: ['Primary Department'] },
  { label: 'Supplier Name',    column: 'Supplier Name', names: ['Item Primary Supplier Name'] },
  { label: 'Member Name',      column: 'Parent Member Name', names: ['Member Name'] },
  { label: 'Brand',            column: 'Brand Name', names: ['Brand'] },
  { label: 'Class',            column: 'Class', names: ['Item Class', 'Primary Class'] },
  { label: 'Subclass',         column: 'Subclass', names: ['Sub Class', 'Item Subclass', 'Primary Subclass'] },
  { label: 'Program Name',     column: 'Program Name' },
  { label: 'Direct/Warehouse', column: 'Direct/Warehouse', names: ['Order Class'] },
  { label: 'Item Status',      column: 'Replenishment Status' },
  { label: 'SKU',              column: 'SKU', names: ['ABC Item ID', 'Item ID', 'Item Number'] }
];

var FORECAST_REPORT_DATE = 'COALESCE(`Invoice Date`, `Forecast Date`)';
var FC_INCLUDE_TOGGLE = { key: 'forecastsToInclude', label: 'Forecasts to Include', def: 'From First Invoice Date', reload: true,
  options: [{ value: 'From First Invoice Date', label: 'From First Invoice Date' }, { value: 'All', label: 'All' }] };
function forecastUnitsExpr(include) {
  var v = include || toggleByKey('forecastsToInclude') || FC_INCLUDE_TOGGLE.def;
  return 'CASE WHEN ' + sqlString(v) + " = 'All' THEN `Forecast Units`" +
    ' WHEN ' + FORECAST_REPORT_DATE + " >= DATE(CONCAT(YEAR(`Item First Invoice Date`), '-', MONTH(`Item First Invoice Date`), '-01'))" +
    ' THEN `Forecast Units` ELSE 0 END';
}
function fcForecastedSQL() { return "SUM(CASE WHEN `Line Type` = 'Forecast' THEN (" + forecastUnitsExpr() + ') ELSE 0 END)'; }
var FC_INVOICED_SQL = "SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Quantity` ELSE 0 END)";
function fcVarianceUnitsSQL() { return fcForecastedSQL() + ' - ' + FC_INVOICED_SQL; }
function fcVariancePctSQL() { return '(' + fcVarianceUnitsSQL() + ') / ' + FC_INVOICED_SQL + ' * 100'; }
var FC_YTD_WHERE = 'YEAR(' + FORECAST_REPORT_DATE + ') = YEAR(CURDATE()) AND ' + FORECAST_REPORT_DATE + ' <= CURDATE()';

var FORECAST_FILTERS = DISTRIBUTION_FILTERS.map(function (f) {
  var label = { 'Department': 'Department Name', 'Brand': 'Brand Name' }[f.label] || f.label;
  var names = f.label === 'Department' ? [] : (f.names || []).slice();
  return { label: label, column: f.column, names: names };
});

var COMPLIANCE_FILTERS = [
  { label: 'Category Manager',  column: 'Category Manager', names: [] },
  { label: 'Primary Department', column: 'Primary Department', names: [] },
  { label: 'Supplier Name',     column: 'Supplier Name', names: [] },
  { label: 'Supplier Status',   column: 'Supplier Status', names: [] },
  { label: 'Sales Rep Agency',  column: 'Sales Rep Agency', names: [] }
];

var BUDGET_DATASET = 'salesrecapcategorybudget';

var BUDGET_FILTERS = [
  { label: 'Business Unit', column: 'Business Unit', names: [] },
  { label: 'Program',       column: 'Program Name', names: ['Program'] },
  { label: 'Order Class',   column: 'Order Class', names: [] },
  { label: 'Month', type: 'months', column: 'Month (Date)', expr: 'MONTH(`Date`)' }
];
var AF_BUDGET_FILTERS = [
  { label: 'Brand',       column: 'Brand', names: ['Brand Name'] },
  { label: 'Class',       column: 'Class', names: ['Class Name'] },
  { label: 'Subclass',    column: 'Subclass', names: ['Subclass Name'] },
  { label: 'Supplier',    column: 'Supplier', names: ['Supplier Name'] },
  { label: 'Order Class', column: 'Order Class', names: [] },
  { label: 'Month', type: 'months', column: 'Month (Date)', expr: 'MONTH(`Date`)' }
];
var AF_BU = "`Business Unit` = 'Apparel & Footwear'";
var OPEN_ORDER_COND = "`Line Type` = 'Open order' AND `Order Status` = 'Open Order' AND `Document Status` IN ('None', 'Confirmation') AND `Member Name` IS NOT NULL";
function budgetBva(where) {
  return { dataset: BUDGET_DATASET, dateColumn: 'Date', column: 'Sales Dollars', margin: 'Margin Dollars', where: where,
    actual: "`Line Type` = 'Invoice'", budget: "`Line Type` = 'Budget'", open: OPEN_ORDER_COND };
}
var OPEN_SALES_VALUE = "CASE WHEN `Line Type` = 'Open order' THEN `Sales Dollars` ELSE 0 END";
function budgetDrill(sheet, where, levels) {
  return { dataset: BUDGET_DATASET, sheet: sheet, levels: levels,
    month: 'MONTH(`Date`)', valueLabel: 'Open sales', totalLabel: 'Open Sales Total',
    value: OPEN_SALES_VALUE, where: where };
}
var MEMBER_NOT_BLANK = "(`Parent Member Name` IS NOT NULL AND `Parent Member Name` <> '')";
var OPEN_SALES_WHERE = ["`Document Status` IN ('Confirmation', 'None')", "`Line Status` = 'Open Order'", "`Order Status` = 'Open Order'", MEMBER_NOT_BLANK];
var AF_OPEN_SALES_WHERE = [AF_BU, "`Document Status` IN ('Confirmation', 'Invoice')", "`Line Status` = 'Open Order'",
  "`ABC Private Brand` = 'Yes'", MEMBER_NOT_BLANK, 'YEAR(`Date`) = YEAR(CURDATE())'];
var MONTH_VALUES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
var FILL_RATE_MONTH_FILTER = "(CASE" +
  " WHEN DAY(CURDATE()) = 1" +
  " AND MONTH(`Last Header Invoice Date`) = MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH))" +
  " AND YEAR(`Last Header Invoice Date`) = YEAR(DATE_SUB(CURDATE(), INTERVAL 1 MONTH))" +
  " THEN 1" +
  " WHEN DAY(CURDATE()) != 1" +
  " AND MONTH(`Last Header Invoice Date`) = MONTH(CURDATE())" +
  " AND YEAR(`Last Header Invoice Date`) = YEAR(CURDATE())" +
  " THEN 1" +
  " ELSE 0 END)";
var FILL_RATE_FILTERS = [
  { label: 'ABC Item ID',   column: 'ABC Item ID', names: [] },
  { label: 'Supplier Name', column: 'Supplier Name', names: [] }
];
var SCORECARD_FILTERS = [
  { label: 'Business Unit', column: 'Business Unit', names: [] },
  { label: 'Program Name',  column: 'Program Name', names: [] },
  { label: 'Supplier Name', column: 'Supplier Name', names: [] },
  { label: 'Import/Domestic', column: 'Import/Domestic', names: [] }
];
var FILL_RATE_WHERE = ["`Line Status` IN ('Canceled', 'Invoiced')", "`Order Class` = 'Warehouse'",
  "`Replenishment Status` = 'Active'", FILL_RATE_MONTH_FILTER + ' = 1'];

var FRANKENSTEIN_FILTERS = [
  { label: 'Supplier Name',      column: 'Supplier Name', names: [] },
  { label: 'Category Manager',   column: 'Category Manager', names: [] },
  { label: 'Primary Department', column: 'Primary Department', names: [] },
  { label: 'Supplier Status',    column: 'Supplier Status', names: [] }
];
var IN_COMPLIANCE = "(CASE WHEN `COI End Date` >= CURDATE() AND `Price List End Date` >= CURDATE() THEN 'Yes' ELSE 'No' END)";
var PRICE_LIST_STATUS = "(CASE WHEN `Price List End Date` > DATE_ADD(CURDATE(), INTERVAL 29 DAY) THEN 'Current'" +
  " WHEN `Price List End Date` > CURDATE() AND `Price List End Date` < DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN 'Expiring Soon'" +
  " ELSE 'Expired' END)";
var EMAIL_DISTRIBUTION = "(CASE WHEN `Sales Rep Admin Email` <> ''" +
  " THEN CONCAT(`Sales Rep Admin Email`," +
  " CASE WHEN `Sales Rep Agency Manager Email` <> '' THEN '; ' ELSE '' END, `Sales Rep Agency Manager Email`," +
  " CASE WHEN `Vendor Admin Email` <> '' THEN '; ' ELSE '' END, `Vendor Admin Email`," +
  " CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`)" +
  " WHEN `Sales Rep Agency Manager Email` <> ''" +
  " THEN CONCAT(`Sales Rep Agency Manager Email`," +
  " CASE WHEN `Vendor Admin Email` <> '' THEN '; ' ELSE '' END, `Vendor Admin Email`," +
  " CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`)" +
  " WHEN `Vendor Admin Email` <> ''" +
  " THEN CONCAT(`Vendor Admin Email`," +
  " CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`)" +
  " ELSE `Vendor Sales Manager Email` END)";
var COI_STATUS = PRICE_LIST_STATUS.replace(/`Price List End Date`/g, '`COI End Date`');
var PENDING_FIELDS = '(' + [
  'CASE WHEN `COI End Date` IS NULL OR `COI End Date` < CURDATE() THEN 0 ELSE 1 END',
  'CASE WHEN `New Price List End Date` IS NULL OR `New Price List End Date` < CURDATE() THEN 0 ELSE 1 END',
  'CASE WHEN `Blank Invoice` IS NULL OR `Blank Invoice` < CURDATE() THEN 0 ELSE 1 END',
  'CASE WHEN `Central Bill` IS NULL OR `Central Bill` = 0 THEN 0 ELSE 1 END',
  "CASE WHEN COALESCE(TRIM(`Co-Op Policy`), '') = '' THEN 0 ELSE 1 END",
  "CASE WHEN COALESCE(TRIM(`Payment Terms`), '') = '' THEN 0 ELSE 1 END",
  "CASE WHEN COALESCE(TRIM(`Shipping Method`), '') = '' THEN 0 ELSE 1 END",
  'CASE WHEN `Lead Time Days` IS NULL OR `Lead Time Days` = 0 THEN 0 ELSE 1 END',
  "CASE WHEN COALESCE(TRIM(`Defective Policy`), '') = '' THEN 0 ELSE 1 END"
].join(' + ') + ')';
var PENDING_OVER_6_MONTHS = "(CASE WHEN `Supplier Status` = 'Pending' AND" +
  " (CASE WHEN `Last Status Change Date` IS NOT NULL AND `Supplier Status` <> `Prior Supplier Status`" +
  " THEN `Last Status Change Date` ELSE `Supplier Created Date` END) <= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)" +
  " THEN 'Yes' ELSE 'No' END)";
var SHOW_CODES = ['AF', 'RF', 'HD', 'VS', 'RW', 'TE'];
var SHOW_COLUMNS = [26, 25, 24, 23, 22].reduce(function (out, yy) {
  return out.concat(SHOW_CODES.filter(function (code) { return !(yy === 26 && code === 'AF'); }).map(function (code) {
    return { label: code + '_' + yy, column: code + '_' + yy, fmt: 'flag', width: 62, band: 'Shows 20' + yy, view: 'Shows' };
  }));
}, []);
var COI_END ="IFNULL(`COI End Date`, DATE('2000-01-01'))", PRICE_LIST_END = "IFNULL(`Price List End Date`, DATE('2000-01-01'))";
var FILES_COMPLIANT = 'SUM(CASE WHEN ' + COI_END + ' >= CURDATE() AND ' + PRICE_LIST_END + ' >= CURDATE() THEN 2' +
  ' WHEN ' + COI_END + ' >= CURDATE() THEN 1 WHEN ' + PRICE_LIST_END + ' >= CURDATE() THEN 1 ELSE 0 END)';
var FILES_NOT_COMPLIANT = 'SUM(CASE WHEN ' + COI_END + ' < CURDATE() AND ' + PRICE_LIST_END + ' < CURDATE() THEN 2' +
  ' WHEN ' + COI_END + ' < CURDATE() THEN 1 WHEN ' + PRICE_LIST_END + ' < CURDATE() THEN 1 ELSE 0 END)';

var FILTERS = SUMMARY_FILTERS;
var FILTERS_DATASET = DATASET;
var SUPPLIER_DATA = 'supplierdataprod';

var MEMBERS_EXCLUDED =
  "(CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%'" +
  " OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END)";

var INVOICE_LINES = "`Line Type` IN ('Central Bill', 'Sales Invoice') AND " + MEMBERS_EXCLUDED + ' IN (0)';

var SUMMARY_CARDS = [
  {
    title: 'Invoices Year to Date vs 1 year ago',
    dateColumn: 'Invoice Date',
    value: 'SUM(`Invoiced Dollars`)',
    format: 'money',
    where: INVOICE_LINES
  },
  {
    title: 'Members Year to Date vs. 1 year ago',
    dateColumn: 'Invoice Date',
    value: 'COUNT(DISTINCT `Parent Member Number`)',
    format: 'count',
    where: INVOICE_LINES
  }
];

var SUMMARY_CHARTS = [
  {
    title: 'Year to Date vs 1 year ago, 2 years ago',
    dateColumn: 'Invoice Date',
    value: 'SUM(`Invoiced Dollars`)',
    format: 'money',
    axisLabel: 'Invoiced $',
    where: INVOICE_LINES
  },
  {
    title: 'Year to Date Members vs. 1 year ago, 2 years ago',
    dateColumn: 'Invoice Date',
    value: 'COUNT(DISTINCT `Parent Member Number`)',
    format: 'count',
    axisLabel: 'Members',
    where: INVOICE_LINES
  }
];
var RANK_TABLES = [
  {
    title: 'Supplier Power Ranking',
    noun: 'suppliers',
    groupBy: [{ column: 'Item Primary Supplier Number', width: '12%' }, { column: 'Item Primary Supplier Name' }],
    dateColumn: 'Invoice Date',
    valueColumn: 'Invoiced Dollars',
    where: INVOICE_LINES
  },
  {
    title: 'Member Power Ranking',
    noun: 'members',
    groupBy: [{ column: 'Parent Member Name' }],
    dateColumn: 'Invoice Date',
    valueColumn: 'Invoiced Dollars',
    where: INVOICE_LINES
  }
];

var CHANNEL_TABS = [
  {
    title: 'Sales by Channel - Supplier',
    noun: 'suppliers',
    groupBy: [{ column: 'Item Primary Supplier Number', width: '110px' }, { column: 'Item Primary Supplier Name', width: '240px' }]
  },
  {
    title: 'Sales by Channel - Member',
    noun: 'members',
    groupBy: [{ column: 'Parent Member Number', width: '110px' }, { column: 'Parent Member Name', width: '240px' }]
  }
];
var CHANNEL_TABLE = {
  channels: ['Sales Invoice', 'Central Bill'],
  dateColumn: 'Invoice Date',
  valueColumn: 'Invoiced Dollars',
  where: INVOICE_LINES
};

var CENTRAL_LINES = "`Line Type` = 'Central Bill' AND " + MEMBERS_EXCLUDED + ' IN (0)';
function withWhere(list, where) {
  return list.map(function (c) {
    var copy = {};
    for (var key in c) copy[key] = c[key];
    copy.where = where;
    return copy;
  });
}
var CENTRAL_CARDS = withWhere(SUMMARY_CARDS, CENTRAL_LINES);
var CENTRAL_CHARTS = withWhere(SUMMARY_CHARTS, CENTRAL_LINES);
var CENTRAL_TABLES = withWhere(RANK_TABLES, CENTRAL_LINES);

var DIST_INVOICE_LINES = "`Line Type` IN ('Sales Invoice') AND " + MEMBERS_EXCLUDED + ' IN (0)';
var DIST_MARGIN_DOLLARS = "SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Dollars` + `Inventory Cost Dollars` ELSE 0 END)";
var DIST_INVOICED_SALES = "SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Dollars` ELSE 0 END)";
var DIST_MARGIN_PCT = 'CASE WHEN ' + DIST_INVOICED_SALES + ' = 0 THEN 0 ELSE ' + DIST_MARGIN_DOLLARS + ' / ' + DIST_INVOICED_SALES + ' END';
var DIST_CARDS = [
  { title: 'Invoice Year to Date vs. 1 year ago', dateColumn: 'Invoice Date', value: 'SUM(`Invoiced Dollars`)', format: 'money', where: DIST_INVOICE_LINES },
  { title: 'Units Year to Date vs. 1 year ago', dateColumn: 'Invoice Date', value: 'SUM(`Invoiced Quantity`)', format: 'count', where: INVOICE_LINES },
  { title: 'Members Year to Date vs. 1 year ago', dateColumn: 'Invoice Date', value: 'COUNT(DISTINCT `Parent Member Number`)', format: 'count', where: DIST_INVOICE_LINES },
  { title: 'Margin Dollars Year to Date vs 1 year ago', dateColumn: 'Invoice Date', format: 'money', where: DIST_INVOICE_LINES, value: DIST_MARGIN_DOLLARS },
  { title: 'Margin % Year to Date vs. 1 year ago', dateColumn: 'Invoice Date', format: 'pct', where: DIST_INVOICE_LINES, value: DIST_MARGIN_PCT },
  {
    title: 'Progress to Forecast YTD', type: 'progress', format: 'count',
    dateNote: 'Invoice Date, else Forecast Date',
    actual: { label: 'Invoiced units', column: 'Invoiced Quantity', dateColumn: 'Invoice Date', where: "`Line Type` = 'Sales Invoice'",
      date: 'COALESCE(`Invoice Date`, `Forecast Date`)' },
    target: { label: 'Forecast units', column: 'Forecast Units', dateColumn: 'Forecast Date', where: "`Line Type` = 'Forecast'",
      date: 'COALESCE(`Invoice Date`, `Forecast Date`)' }
  }
];
var DIST_CHARTS = [
  { title: 'Year to Date vs 1 year ago, 2 years ago', dateColumn: 'Invoice Date', value: 'SUM(`Invoiced Dollars`)', format: 'money', axisLabel: 'Invoiced $', where: DIST_INVOICE_LINES, dayOfYear: true, sheet: 'Invoices by Month' },
  { title: 'Year to Date Units vs. 1 year ago, 2 years ago', dateColumn: 'Invoice Date', value: 'SUM(`Invoiced Quantity`)', format: 'count', axisLabel: 'Units', where: DIST_INVOICE_LINES, dayOfYear: true, sheet: 'Units by Month' },
  { title: 'Year to Date Members vs. 1 year ago, 2 years ago', dateColumn: 'Invoice Date', value: 'COUNT(DISTINCT `Parent Member Number`)', format: 'count', axisLabel: 'Members', where: DIST_INVOICE_LINES, dayOfYear: true, sheet: 'Members by Month' },
  { title: 'Year to Date Margin Dollars vs. 1 year ago, 2 years ago', dateColumn: 'Invoice Date', value: DIST_MARGIN_DOLLARS, format: 'money', axisLabel: 'Margin $', where: DIST_INVOICE_LINES, dayOfYear: true, sheet: 'Margin $ by Month' },
  { title: 'Year to Date Margin % vs. 1 year ago, 2 years ago', dateColumn: 'Invoice Date', value: DIST_MARGIN_PCT, format: 'pct', axisLabel: 'Margin %', where: DIST_INVOICE_LINES, dayOfYear: true, sheet: 'Margin % by Month' }
];

var CENTRAL_TAB_DATE = 'Invoice Date', CENTRAL_TAB_VALUE = 'Invoiced Dollars';
var CENTRAL_TABS = [
  {
    title: 'YTD vs LY - Total Year',
    tables: [
      {
        title: 'YTD Invoices by Supplier',
        noun: 'rows',
        groupBy: [
          { column: 'Item Primary Supplier Number', width: 110 },
          { column: 'Item Primary Supplier Name', width: 240 },
          { column: 'Primary Department', width: 170 },
          { column: 'Category Manager', width: 160 }
        ],
        uniqueMembers: true
      },
      {
        title: 'YTD Invoices by Member',
        noun: 'rows',
        groupBy: [
          { column: 'Parent Member Name', width: 260 },
          { column: 'Primary Department', width: 170 },
          { column: 'Category Manager', width: 160 }
        ]
      }
    ]
  },
  {
    title: 'Monthly Sales - YoY',
    tables: [
      {
        title: 'Monthly Invoices by Supplier',
        type: 'monthly',
        noun: 'suppliers',
        years: 5,
        groupBy: [
          { column: 'Item Primary Supplier Number', width: 104 },
          { column: 'Item Primary Supplier Name', width: 230 }
        ]
      },
      {
        title: 'Monthly Invoices by Member',
        type: 'monthly',
        noun: 'members',
        years: 5,
        groupBy: [{ column: 'Parent Member Name', width: 334 }]
      }
    ]
  },
  {
    title: 'YTD by Month',
    tables: [
      {
        title: 'Sales by Supplier',
        type: 'ytdmonth',
        noun: 'suppliers',
        groupBy: [
          { column: 'Item Primary Supplier Number', width: 110 },
          { column: 'Item Primary Supplier Name', width: 240 },
          { column: 'Primary Department', width: 170 },
          { column: 'Category Manager', width: 160 }
        ],
        measures: [{ key: 'dollars', label: 'Invoiced $' }, { key: 'members', label: 'Unique Members' }]
      },
      {
        title: 'Sales by Member',
        type: 'ytdmonth',
        noun: 'members',
        groupBy: [{ column: 'Parent Member Name', width: 300 }],
        measures: [{ key: 'dollars', label: 'Invoiced Dollars' }, { key: 'share', label: 'Member % of Total' }]
      }
    ]
  },
  {
    title: 'Rolling 52 Weeks',
    tables: [
      {
        title: 'Invoices by Supplier',
        type: 'r52',
        noun: 'rows',
        groupBy: [
          { column: 'Item Primary Supplier Number', width: 110 },
          { column: 'Item Primary Supplier Name', width: 240 },
          { column: 'Primary Department', width: 170 },
          { column: 'Category Manager', width: 160 }
        ],
        uniqueMembers: true
      },
      {
        title: 'Invoices by Member',
        type: 'r52',
        noun: 'rows',
        groupBy: [
          { column: 'Parent Member Name', width: 260 },
          { column: 'Primary Department', width: 170 },
          { column: 'Category Manager', width: 160 }
        ]
      }
    ]
  }
];

var TAB_FILTERS = [];
CENTRAL_TABS.forEach(function (tab, n) {
  (tab.filters || []).forEach(function (f) {
    TAB_FILTERS.push({ label: f.label, column: f.columns.join(' + '), columns: f.columns, tab: n });
  });
});
function filterDef(n) { return n < FILTERS.length ? FILTERS[n] : TAB_FILTERS[n - FILTERS.length]; }
function filterCount() { return FILTERS.length + TAB_FILTERS.length; }

var JAMES_DATASET = 'DailySalesRecap', JAMES_DATE = 'Date';
var SALES_ORDERS = 'salesorders';
var MONTHLY_INVENTORY = 'monthlyinventory';
var SURPLUS_INVENT = 'surplusinvent';
var SALES_ORDERS_MEMBER_EXCLUDED =
  "(CASE WHEN UPPER(`Member Number`) LIKE 'SHW%' OR UPPER(`Member Number`) LIKE 'REP%' OR `Member Number` LIKE '0%'" +
  " OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END)";
var INVOICE = "`Line Type` = 'Invoice'", BUDGET = "`Line Type` = 'Budget'";
var WAREHOUSE = " AND `Order Class` = 'Warehouse'", DIRECT = " AND `Order Class` = 'Direct'";
function caseWhen(cond, column, elseZero) { return 'CASE WHEN ' + cond + ' THEN `' + column + '`' + (elseZero ? ' ELSE 0' : '') + ' END'; }
function ratio(a, b) { return b === null ? null : b === 0 ? 0 : a === null ? null : a / b; }
function minus(a, b) { return a === null || b === null ? null : a - b; }
function contains(column, text) { return 'LOWER(`' + column + '`) LIKE ' + sqlString('%' + text.toLowerCase() + '%'); }
function buVsBudgetColumns(budget) {
  return [
    { key: 'sales', label: 'Sales $', format: 'money', tint: 'sales', sum: caseWhen(INVOICE, 'Sales Dollars', true) },
    { key: 'bud', label: budget.label, format: 'money', tint: 'sales', budget: true, span: budget.salesSpan || (budget.prorate ? 'toMonthEnd' : budget.span), prorate: budget.prorate && !budget.salesSpan, sum: caseWhen(BUDGET, 'Sales Dollars', true) },
    { label: budget.vsLabel, format: 'pct', tint: 'sales', budget: true, calc: function (v) { return ratio(minus(v.sales, v.bud), v.bud); } },
    { key: 'ly', label: 'LY Sales $', format: 'money', tint: 'sales', span: 'ly', sum: caseWhen(INVOICE, 'Sales Dollars', true) },
    { label: 'TY to LY Sales $ %', format: 'pct', tint: 'sales', calc: function (v) { return ratio(minus(v.sales, v.ly), v.ly); } },
    { label: 'Margin %', format: 'pct', tint: 'margin', num: caseWhen(INVOICE, 'Margin Dollars'), den: caseWhen(INVOICE, 'Sales Dollars') },
    { label: 'Margin % Budget', format: 'pct', tint: 'margin', budget: true, span: budget.prorate ? 'toMonthEnd' : budget.span, prorate: budget.prorate, num: caseWhen(BUDGET, 'Margin Dollars'), den: caseWhen(BUDGET, 'Sales Dollars') },
    { label: 'LY Margin %', format: 'pct', tint: 'margin', span: 'ly', num: caseWhen(INVOICE, 'Margin Dollars'), den: caseWhen(INVOICE, 'Sales Dollars') },
    { key: 'margin', label: 'Margin $', format: 'money', tint: 'margin', sum: caseWhen(INVOICE, 'Margin Dollars', true) },
    { key: 'mbud', label: 'Margin $ Budget', format: 'money', tint: 'margin', budget: true, span: budget.prorate ? 'toMonthEnd' : budget.span, prorate: budget.prorate, sum: caseWhen(BUDGET, 'Margin Dollars', true) },
    { label: 'Margin $ vs Budget', format: 'money', tint: 'margin', budget: true, calc: function (v) { return minus(v.margin, v.mbud); } }
  ];
}
var BU_VS_BUDGET_COLUMNS = buVsBudgetColumns({ label: 'MTD Budget $', vsLabel: 'Sales vs Budget %', prorate: true });
var BU_VS_MTD_BUDGET_COLUMNS = buVsBudgetColumns({ label: 'MTD Budget $', vsLabel: 'Sales vs Budget %', prorate: true, salesSpan: 'ty' });
var BU_VS_YTD_BUDGET_COLUMNS = buVsBudgetColumns({ label: 'Budget $', vsLabel: 'Sales vs Budget %', prorate: true, salesSpan: 'throughToday' });
var TY_YTD = " AND `TY YTD` = 'Yes'";
function totalBudgetColumns(span, label, vsLabel) {
  return buVsBudgetColumns({ span: span, label: label, vsLabel: vsLabel }).slice(0, -2).concat([
    { key: 'mbud', label: 'Margin $ Budget', format: 'money', tint: 'margin', budget: true, span: span, sum: caseWhen(BUDGET + TY_YTD, 'Margin Dollars') },
    { key: 'ytdMargin', label: 'YTD Actual Margin Dollars', format: 'money', span: span, hidden: true, sum: caseWhen(INVOICE + TY_YTD, 'Margin Dollars') },
    { label: 'Margin $ vs Budget', format: 'money', tint: 'margin', budget: true, calc: function (v) { return minus(v.ytdMargin, v.mbud); } }
  ]);
}
var BU_LEVEL_LABELS = {
  'MTD Budget $': 'Budget $', 'Full Month Budget $': 'Budget $',
  'Sales vs Budget %': 'Sales vs Bud %', 'Sales vs Full Budget %': 'Sales vs Bud %',
  'Margin $ vs Budget': 'Margin $ vs Bud'
};
var BU_DRILL = [
  { name: 'Business Unit', noun: ['business unit', 'business units'], group: [{ label: 'Business Unit', column: 'Business Unit' }] },
  { name: 'Program Name', noun: ['program', 'programs'], rename: BU_LEVEL_LABELS,
    group: [{ label: 'Program Name', column: 'Program Name' }] },
  { name: 'Parent Member Name', noun: ['parent member', 'parent members'], rename: BU_LEVEL_LABELS,
    group: [{ label: 'Parent Member Name', column: 'Parent Member Name' }] },
  { name: 'Item', noun: ['item', 'items'], rename: BU_LEVEL_LABELS, sortBy: { key: 'sales', desc: true },
    group: [
      { label: 'ABC Item ID', column: 'ABC Item ID' },
      { label: 'Item Desc.', column: 'Item Description', wide: true },
      { label: 'Brand', column: 'Brand Name', names: ['Brand'] },
      { label: 'Supplier Name', column: 'Supplier Name', names: ['Item Primary Supplier Name', 'Supplier'], wide: true }
    ] }
];
var BU_DRILL_ITEM_NO_BUDGET = BU_DRILL.slice(0, -1).concat([
  Object.assign({}, BU_DRILL[BU_DRILL.length - 1], { hideBudget: true })
]);
var BU_VS_FULL_BUDGET_COLUMNS = totalBudgetColumns('fullMonth', 'Full Month Budget $', 'Sales vs Full Budget %');
var BU_VS_YEAR_BUDGET_COLUMNS = totalBudgetColumns('fullYear', 'Budget $', 'Sales vs Budget %');
var ZEROED_DETAIL = [
  'Business Unit', 'Program Name', 'ABC Item ID', 'ABC SO Number', 'Order Status', 'Line Status', 'Document Status',
  'Order Class', 'Parent Member Number', 'Parent Member Name', 'Member Number', 'Member Name', 'Member PO Number',
  'ABC PO Number', 'Primary Supplier Number', 'Supplier Name', 'Item Description', 'Order Date',
  'Header Requested Ship Da…', 'Header Ship Date', 'Header Due Date', 'Order Reference', 'Order Taker', 'Sales Type',
  'Inventory Planner', 'Ship via Code', 'Site ID', 'Warehouse ID', 'Payment Terms', 'Business Unit Abbreviation',
  'Department', 'Class', 'Subclass', 'SO Modified By', 'Replenishment Status', 'Inventory Check Flag',
  'ABC Private Brand', 'Brand Name', 'Import/Domestic', 'Program Type', 'ABC PO Site ID', 'Supplier Part Number',
  'ABC PO Requested Deliver…', 'Pallet Label', 'Truckload Quantity', 'Container Quantity',
  'Delivery Postal Address ID', 'Item Net Weight', 'Pallet Quantity', '$Sales Price', 'Ordered Quantity',
  '$Sales Dollars Ordered', 'SSI EDI Quantity', '$SSI EDI Price', '$SSI Customer Price', 'SSI Customer Quantity',
  'Item Line Count', 'WH Current On Hand', '$WH Current Inventory Value', '$WH Landed Cost', 'First Invoice Date',
  'Last Invoice Date', 'Invoiced Quantity', '$Invoiced Dollars', 'First Header Invoice Date',
  'Last Header Invoice Date', 'Item Load ID', 'Item Last Load Ship Confir…', 'Item Load Status',
  'Item First Load Ship Confir…', 'Item First Load Scheduled…', 'Item Last Load Scheduled…', 'Load Count',
  'ABC PO Version', 'ADDRESSRECID', 'Delivery Address Name', 'Delivery Address', 'Delivery Address Location…',
  'Item Gross Weight', 'Canada Only', 'Discontinued Reason', 'USA Replacement Item', 'SO Consolidation',
  'PO Consolidation', 'Case Quantity', 'Port Location', 'Line Volume CBM', 'Line Weight (lbs)', 'UPC',
  'Site 10 Sales Minimum', 'Site 10 Sales Multiple', 'Site DS Sales Minimum', 'Site DS Sales Multiple',
  'Site NOB Sales Minimum', 'Site NOB Sales Multiple', 'Site I-DS Sales Minimum', 'Site I-DS Sales Multiple',
  'Current Month WH Forecast', 'Next Month WH Forecast', 'Inventory 7 Days Ago', 'Inventory 14 Days Ago',
  'Item Length', 'Item Height', 'Item Width', 'Case Length', 'Case Width', 'Case Height', 'Case Weight',
  'Yesterday or Last Week', 'Load Created Date', 'Core Item', 'Keep Remaining Sales Qua…', 'SO Line Number',
  'Longitude', 'Latitude', 'On Hand in QA Lost', 'Variable Date'
].map(function (x) {
  var money = x.charAt(0) === '$', name = money ? x.slice(1) : x, cut = name.slice(-1) === '…';
  if (cut) name = name.slice(0, -1).trim();
  return { label: cut ? name + '…' : name, column: name, prefix: cut, fmt: money ? 'money' : undefined };
});
var ZEROED_CARD = {
  title: 'Member Ordered $ Zeroed by ABC Last 7 Days',
  dataset: SALES_ORDERS,
  dateColumn: 'Order Date',
  period: 'last7',
  where: [
    contains('Document Status', 'Confirmation'),
    contains('Order Class', 'Warehouse'),
    '`Ordered Quantity` = 0',
    '`SSI EDI Quantity` >= 1',
    '`SSI EDI Quantity` <> `Ordered Quantity`'
  ],
  note: 'Warehouse confirmations, zero ordered, EDI quantity 1+',
  measure: { label: 'Zeroed $', format: 'money', sum: '`Sales Price` * `SSI EDI Quantity`' },
  opens: 'Member Ordered $ Zeroed by ABC by Business Unit', opensCue: 'See it by business unit'
};
var JAMES_ROWS = [
  {
    title: 'Order Class Sales, Margin, and Fill Rate by Day',
    table: {
      noun: 'days',
      groupBy: { column: JAMES_DATE, label: 'Date', date: true },
      weeks: true,
      order: 'desc',
      total: 'top',
      columns: [
        { label: 'Sales $', format: 'money', sum: caseWhen(INVOICE, 'Sales Dollars', true) },
        { label: 'Margin %', format: 'pct', num: caseWhen(INVOICE, 'Margin Dollars'), den: caseWhen(INVOICE, 'Sales Dollars') },
        { label: 'Margin % Budget', format: 'pct', num: caseWhen(BUDGET, 'Margin Dollars'), den: caseWhen(BUDGET, 'Sales Dollars') },
        { label: 'WH Sales $', format: 'money', sum: caseWhen(INVOICE + WAREHOUSE, 'Sales Dollars', true) },
        { label: 'WH Margin %', format: 'pct', num: caseWhen(INVOICE + WAREHOUSE, 'Margin Dollars'), den: caseWhen(INVOICE + WAREHOUSE, 'Sales Dollars', true) },
        { label: 'WH Budget Margin %', format: 'pct', num: caseWhen(BUDGET + WAREHOUSE, 'Margin Dollars'), den: caseWhen(BUDGET + WAREHOUSE, 'Sales Dollars', true) },
        { label: 'Direct Sales $', format: 'money', sum: caseWhen(INVOICE + DIRECT, 'Sales Dollars', true) },
        { label: 'Direct Margin %', format: 'pct', num: caseWhen(INVOICE + DIRECT, 'Margin Dollars'), den: caseWhen(INVOICE + DIRECT, 'Sales Dollars', true) },
        { label: 'Direct Budget Margin %', format: 'pct', num: caseWhen(BUDGET + DIRECT, 'Margin Dollars'), den: caseWhen(BUDGET + DIRECT, 'Sales Dollars', true) },
        { label: 'WH Fill Rate', format: 'pct', avg: '`WH Fill Rate`' },
        { label: 'Direct Fill Rate', format: 'pct', avg: '`Direct Fill Rate`' }
      ]
    }
  },
  {
    joinTitle: 'Business Unit Sales vs Budget',
    title: 'Month to Date, Full Month, and Last Month', sub: true,
    joinNext: true,
    tabs: [
      {
        title: 'MTD Sales vs MTD Budget', tag: 'Prorated budget',
        table: {
          tint: true,
          noun: 'business units',
          drill: BU_DRILL_ITEM_NO_BUDGET,
          budgetFlag: 'prorated',
          total: 'bottom',
          negativeRed: true,
          columns: BU_VS_MTD_BUDGET_COLUMNS
        }
      },
      {
        title: 'MTD Sales vs Total Budget', tag: 'Total budget',
        table: {
          tint: true,
          noun: 'business units',
          drill: BU_DRILL_ITEM_NO_BUDGET,
          budgetFlag: 'total',
          total: 'bottom',
          negativeRed: true,
          columns: BU_VS_FULL_BUDGET_COLUMNS
        }
      },
      {
        title: 'Last Month',
        table: {
          tint: true,
          period: 'lastMonth',
          noun: 'business units',
          drill: BU_DRILL_ITEM_NO_BUDGET,
          total: 'bottom',
          negativeRed: true,
          columns: BU_VS_BUDGET_COLUMNS
        }
      }
    ]
  },
  {
    title: 'Year to Date, Full Year, and Last Year', sub: true,
    tabs: [
      {
        title: 'YTD Sales vs YTD Budget', tag: 'Prorated budget',
        table: {
          tint: true,
          period: 'ytd',
          noun: 'business units',
          drill: BU_DRILL_ITEM_NO_BUDGET,
          budgetFlag: 'prorated',
          total: 'bottom',
          negativeRed: true,
          columns: BU_VS_YTD_BUDGET_COLUMNS
        }
      },
      {
        title: 'YTD Sales vs Total Budget', tag: 'Total budget',
        table: {
          tint: true,
          period: 'ytd',
          noun: 'business units',
          drill: BU_DRILL_ITEM_NO_BUDGET,
          budgetFlag: 'total',
          total: 'bottom',
          negativeRed: true,
          columns: BU_VS_YEAR_BUDGET_COLUMNS
        }
      },
      {
        title: 'Last Year',
        table: {
          tint: true,
          period: 'ytd',
          noun: 'business units',
          drill: BU_DRILL_ITEM_NO_BUDGET,
          total: 'bottom',
          negativeRed: true,
          columns: [
            { key: 'sales', label: 'TY YTD Sales $', format: 'money', hidden: true, sum: caseWhen(INVOICE, 'Sales Dollars', true) },
            { label: 'LY Sales $', format: 'money', tint: 'sales', span: 'lastYear', sum: caseWhen(INVOICE, 'Sales Dollars', true) },
            { key: 'ly', label: 'LY YTD Sales $', format: 'money', tint: 'sales', span: 'ly', sum: caseWhen(INVOICE, 'Sales Dollars', true) },
            { label: 'TY to LY Sales $ %', format: 'pct', tint: 'sales', calc: function (v) { return ratio(minus(v.sales, v.ly), v.ly); } },
            { label: 'LY Margin %', format: 'pct', tint: 'margin', span: 'lastYear', num: caseWhen(INVOICE, 'Margin Dollars'), den: caseWhen(INVOICE, 'Sales Dollars') }
          ]
        }
      }
    ]
  },
  {
    split: [1, 3],
    parts: [
      {
        title: 'YTD Sales $ vs Budget',
        gauge: {
          column: 'Sales Dollars', dateColumn: 'Date',
          actual: "`Line Type` = 'Invoice' AND `TY YTD` = 'Yes'",
          budget: "`Line Type` = 'Budget'",
          lines: "`Line Type` IN ('Invoice', 'Budget')"
        }
      },
      {
        title: 'Sales $ vs Budget by Month',
        combo: {
          column: 'Sales Dollars', dateColumn: 'Date', yearColumn: 'Year',
          lines: "`Line Type` IN ('Invoice', 'Budget')",
          filter: function (y) {
            return "(CASE WHEN YEAR(`Date`) = " + y + ' OR YEAR(`Date`) = ' + (y - 1) + ' OR YEAR(`Date`) = ' + (y - 2) + " THEN 'Include' ELSE 'Exclude' END) = 'Include'";
          },
          series: [
            { key: 'b',  type: 'line', label: function (y) { return y + ' Budget'; },  color: '#e31e24', cond: function (y) { return "`Line Type` = 'Budget' AND `Year` = " + y; } },
            { key: 'y2', type: 'bar',  label: function (y) { return (y - 2) + ' Sales'; }, color: '#8fb0d8', cond: function (y) { return "`Line Type` = 'Invoice' AND `Year` = " + (y - 2); } },
            { key: 'y1', type: 'bar',  label: function (y) { return (y - 1) + ' Sales'; }, color: '#3567a8', cond: function (y) { return "`Line Type` = 'Invoice' AND `Year` = " + (y - 1); } },
            { key: 'y0', type: 'bar',  label: function (y) { return y + ' YTD'; },    color: '#14284b', cond: function () { return "`Line Type` = 'Invoice' AND `TY YTD` = 'Yes'"; } }
          ]
        }
      }
    ]
  },
  {
    cards: [
      {
        title: 'MTD Warehouse Fill Rate %',
        dataset: SALES_ORDERS,
        dateColumn: 'Last Header Invoice Date',
        period: 'monthOr1st',
        where: ["`Line Status` IN ('Canceled', 'Invoiced')", "`Order Class` = 'Warehouse'", "`Replenishment Status` = 'Active'"],
        note: 'Warehouse orders, Active items, canceled and invoiced lines',
        measure: { label: 'Fill Rate', format: 'pct', decimals: 1, num: '`Invoiced Quantity`', den: '`Ordered Quantity`' },
        opens: 'MTD Warehouse Fill Rate % by Business Unit', opensCue: 'See it by business unit'
      },
      ZEROED_CARD,
      {
        title: 'Open Order $ Past Requested Ship Date',
        dataset: SALES_ORDERS,
        dateColumn: 'Header Requested Ship Date',
        period: 'beforeToday',
        where: ["`Document Status` = 'Confirmation'", "`Line Status` = 'Open Order'", "`Order Class` = 'Warehouse'",
          "`Replenishment Status` IN ('Active', 'Active Not Replenished', 'Close Out', 'Watch')", '`ABC Item ID` IS NOT NULL',
          SALES_ORDERS_MEMBER_EXCLUDED + ' = 0'],
        note: 'Open warehouse confirmations',
        measure: { label: 'Past due $', format: 'money', sum: '`Sales Dollars Ordered`' },
        colorRules: [
          { gt: 1500000, tone: 'red' },
          { min: 1000000, max: 1500000, tone: 'orange' },
          { lt: 1000000, tone: 'green' }
        ]
      },
      {
        title: "Average Days Behind at the main DC",
        dataset: SALES_ORDERS,
        dateColumn: 'Item Last Load Ship Confirm Date',
        period: 'last7',
        note: 'Shipped orders, ship confirm date vs. requested ship date',
        measure: { label: 'Days behind', format: 'days', avg: 'DATEDIFF(`Item Last Load Ship Confirm Date`, `Header Requested Ship Date`)' },
        colorRules: [
          { gt: 2.5, tone: 'red' },
          { min: 1.8, max: 2.5, tone: 'orange' },
          { lt: 1.8, tone: 'green' }
        ]
      }
    ]
  },
  {
    split: [3, 1],
    parts: [
      {
        title: 'Inventory Value by Month',
        dataset: MONTHLY_INVENTORY,
        chart: { dateColumn: 'Date', value: 'SUM(`Inventory Value`)', format: 'money', excludeToday: true }
      },
      { title: 'Current Inventory Value / Dead Stock Dollars', stack: [
        {
          title: 'Current Inventory Value',
          dataset: MONTHLY_INVENTORY,
          today: true,
          note: 'Inventory dated today (Current Date = Yes)',
          measure: { label: 'Inventory value', format: 'money', sum: '`Inventory Value`' }
        },
        {
          title: 'Dead Stock Dollars',
          dataset: SURPLUS_INVENT,
          allRows: true,
          where: ["(CASE WHEN `WH Member Price` IS NULL OR `WH Member Price` = 0 THEN 'Remove' ELSE 'Keep' END) = 'Keep'"],
          note: 'Surplus inventory, WH Member Price not blank or 0',
          measure: { label: 'Dead Stock dollars', format: 'money', sum: '`Total Dead Stock Dollars`' },
          colorRules: [{ tone: 'red' }]
        }
      ] }
    ]
  }
];

var OPEN_SALES = {
  title: 'Open Sales by Business Unit by Month',
  dataset: JAMES_DATASET,
  monthColumn: 'Month Name',
  yearColumn: 'Date',
  group: 'Business Unit',
  value: "CASE WHEN `Line Type` = 'Open order' THEN `Sales Dollars` ELSE 0 END",
  where: ["`Document Status` = 'Confirmation'", "(`Parent Member Name` IS NOT NULL AND `Parent Member Name` <> '')"],
  sheet: 'Open Sales by BU by Month'
};

var PO_DUE = "DATE_ADD(DATE(`Header Requested Delivery Date`), INTERVAL CASE WHEN `Import/Domestic` = 'Import' THEN 14" +
  " WHEN `Import/Domestic` = 'Domestic' THEN 3 ELSE 0 END DAY)";
var PO_LATE = '((`Header Received Date` IS NOT NULL AND DATE(`Header Received Date`) > ' + PO_DUE + ')' +
  ' OR (`Header Received Date` IS NULL AND CURDATE() > ' + PO_DUE + '))';
var INV_LATE = '(`Invoice Date` > `Header Received Date` OR (`Invoice Date` IS NULL AND `Header Received Date` < CURDATE()))';

var FRANKENSTEIN_COLUMNS = [
  { label: 'Supplier Number', column: 'Supplier Number', fmt: 'text', width: 100, stick: true },
  { label: 'Supplier Party Number', column: 'Supplier Party Number', fmt: 'text', width: 110, stick: true },
  { label: 'Supplier Name', column: 'Supplier Name', fmt: 'text', width: 220, stick: true },
  { label: 'Category Manager', column: 'Category Manager', fmt: 'text', width: 140 },
  { label: 'Primary Department', column: 'Primary Department', fmt: 'text', width: 140 },
  { label: 'ABC Rank', column: 'ABC Rank', fmt: 'count', width: 80 },
  { label: 'CM Rank', column: 'CM Rank', fmt: 'count', width: 80 },
  { label: 'Supplier Status', column: 'Supplier Status', fmt: 'text', width: 115 },
  { label: 'Supplier Created Date', column: 'Supplier Created Date', fmt: 'date', width: 110 },
  { label: 'CB Dollars TYTD', column: 'CB Dollars TYTD', fmt: 'money', width: 125, band: 'Year to Date', tint: 1 },
  { label: 'CB Dollars LYTD', column: 'CB Dollars LYTD', fmt: 'money', width: 125, band: 'Year to Date', tint: 1 },
  { label: 'CB YTD Var %', fmt: 'pct', width: 95, band: 'Year to Date', tint: 1,
    sql: '(CASE WHEN MAX(`CB Dollars LYTD`) = 0 THEN 0 ELSE (MAX(`CB Dollars TYTD`) - MAX(`CB Dollars LYTD`)) / MAX(`CB Dollars LYTD`) END) * 100' },
  { label: 'CB Member Count TYTD', column: 'CB Member Count TYTD', fmt: 'count', width: 105, band: 'Year to Date', tint: 2 },
  { label: 'CB Member Count LYTD', column: 'CB Member Count LYTD', fmt: 'count', width: 105, band: 'Year to Date', tint: 2 },
  { label: 'Distribution Dollars TYTD', column: 'Distribution Dollars TYTD', fmt: 'money', width: 125, band: 'Year to Date', tint: 3 },
  { label: 'Distribution Dollars LYTD', column: 'Distribution Dollars LYTD', fmt: 'money', width: 125, band: 'Year to Date', tint: 3 },
  { label: 'Distribution YTD Var %', fmt: 'pct', width: 105, band: 'Year to Date', tint: 3,
    sql: '(CASE WHEN MAX(`Distribution Dollars LYTD`) = 0 THEN 0 ELSE (MAX(`Distribution Dollars TYTD`) - MAX(`Distribution Dollars LYTD`))' +
      ' / MAX(`Distribution Dollars LYTD`) END) * 100' },
  { label: 'Distribution Member Count TYTD', column: 'Distribution Member Count TYTD', fmt: 'count', width: 115, band: 'Year to Date', tint: 4 },
  { label: 'Distribution Member Count LYTD', column: 'Distribution Member Count LYTD', fmt: 'count', width: 115, band: 'Year to Date', tint: 4 }
].concat([2025, 2024, 2023, 2022, 2021, 2020].reduce(function (out, yr, k) {
  var tint = 5 + k;
  return out.concat([
    { label: 'CB Dollars ' + yr, fmt: 'money', width: 125 },
    { label: 'CB Member Count ' + yr, fmt: 'count', width: 105 },
    { label: 'Distribution Dollars ' + yr, fmt: 'money', width: 125 },
    { label: 'Distribution Member Count ' + yr, fmt: 'count', width: 115 }
  ].map(function (c) { c.column = c.label; c.band = String(yr); c.head = c.label.replace(' ' + yr, ''); c.tint = tint; return c; }));
}, [])).concat([
  { label: 'Payment Terms', fmt: 'text', width: 130 },
  { label: 'CBA%', fmt: 'pct', width: 80 },
  { label: 'CBA Method', fmt: 'text', width: 130 },
  { label: 'Co-op%', fmt: 'pct', width: 80 },
  { label: 'Co-op Method', fmt: 'text', width: 130 },
  { label: 'Freight Terms', column: 'Shipping Method', fmt: 'text', width: 130 },
  { label: 'Prepaid Freight Minimum', fmt: 'money', width: 115 },
  { label: 'Pickup Allowance %', fmt: 'pct', width: 95 },
  { label: 'Defective %', fmt: 'pct', width: 90 },
  { label: 'Defective Method', fmt: 'text', width: 130 },
  { label: 'Defective Allowance Deducted By', fmt: 'text', width: 140 },
  { label: 'Growth Rebate', fmt: 'text', width: 130 },
  { label: 'Volume Rebate', fmt: 'text', width: 130 },
  { label: 'Other Allowance %', fmt: 'pct', width: 95 },
  { label: 'Other Allowance Deducted By', fmt: 'text', width: 140 },
  { label: 'New Store Method', fmt: 'text', width: 130 },
  { label: 'New Store Comments', fmt: 'text', width: 220 },
  { label: 'New Store Allowance %', sql: 'SUM(`New Store %`) * 100', fmt: 'pct', width: 130 }
].map(function (c) { if (!c.column && !c.sql) c.column = c.label; c.band = 'Terms & Allowances'; return c; }));

var COMMITTEE_ROWS = [
  ['CB Dollars 2025'], ['CB Dollars 2024'], ['CB Dollars 2023'], ['CB Dollars 2022'],
  ['CB Member Count LYTD'], ['CB Member Count TYTD'], ['Distribution Dollars TYTD'],
  ['Distribution Member Count LYTD'], ['Distribution YTD Var %'], ['Payment Terms'],
  ['CBA %', 'CBA%'], ['Co-op %', 'Co-op%'], ['Co-op Method'], ['Shipping Method', 'Freight Terms'],
  ['Prepaid Freight Minimum'], ['Defective %'], ['Defective Method'], ['Defective Allowance Deducted By'],
  ['Growth Rebate'], ['Volume Rebate'], ['New Store %', 'New Store Allowance %'], ['New Store Method'],
  ['New Store Comments']
].map(function (r) {
  var src = FRANKENSTEIN_COLUMNS.filter(function (c) { return c.label === (r[1] || r[0]); })[0];
  return { label: r[0], column: src.column, sql: src.sql, fmt: src.fmt };
});
var COMMITTEE_COLUMNS = [
  { label: 'Supplier Number', column: 'Supplier Number', fmt: 'text' },
  { label: 'Supplier Name', column: 'Supplier Name', fmt: 'text' }
].concat(COMMITTEE_ROWS);

var VIEWS = {
  summary: { cards: SUMMARY_CARDS, charts: SUMMARY_CHARTS, tables: RANK_TABLES, channel: CHANNEL_TABLE, tabs: false },
  central: { cards: CENTRAL_CARDS, charts: CENTRAL_CHARTS, tables: CENTRAL_TABLES, channel: false, tabs: true },
  executive: { cards: [], charts: [], tables: [], channel: false, tabs: false, rows: JAMES_ROWS, filters: false },
  opensales: { cards: [], charts: [], tables: [], channel: false, tabs: false, calendar: OPEN_SALES, filters: false },
  frankenstein: { cards: [], charts: [], tables: [], channel: false, tabs: false, filterList: FRANKENSTEIN_FILTERS,
    filterDataset: SUPPLIER_DATA, slots: [
      { title: 'Frankenstein Report', list: {
        dataset: SUPPLIER_DATA, sheet: 'Frankenstein Report', group: 'Supplier Number', noun: 'suppliers',
        sort: { col: 2, desc: false }, where: [], columns: FRANKENSTEIN_COLUMNS
      } },
      { title: 'Committee Report', needsFilter: 'Supplier Name',
        note: 'This report is generated for the suppliers you pick. Choose one or more in the Supplier Name filter at the top of the page.',
        list: { dataset: SUPPLIER_DATA, sheet: 'Committee Report', group: 'Supplier Number', noun: 'suppliers', where: [],
          perSupplier: true, columns: COMMITTEE_COLUMNS } }
    ] },
  forecast: { cards: [], charts: [], tables: [], channel: false, tabs: false, filterList: FORECAST_FILTERS, slots: [
    { title: 'Summary', split: [3, 7], cardsLook: true, toggles: [
      FC_INCLUDE_TOGGLE
    ], panels: [
      { title: 'Progress to Forecast YTD', card: {
        title: 'Progress to Forecast YTD', type: 'progress', format: 'count',
        actual: { label: 'Invoiced units', column: 'Invoiced Quantity', dateColumn: 'Invoice Date', where: "`Line Type` = 'Sales Invoice'" },
        target: { label: 'Forecast units', column: 'Forecast Units', dateColumn: 'Forecast Date', where: "`Line Type` = 'Forecast'",
          expr: forecastUnitsExpr }
      } },
      { title: 'Invoiced vs Forecast Month', fchart: {
        sheet: 'Invoiced vs Forecast Month',
        date: 'COALESCE(`Invoice Date`, `Forecast Date`)',
        where: ["`Line Type` IN ('Forecast', 'Sales Invoice')"],
        actual: 'SUM(`Invoiced Quantity`)',
        target: function () { return 'SUM(' + forecastUnitsExpr() + ')'; }
      } }
    ] },
    { title: 'Member + Supplier Highlights', tabs: [
      { title: 'Member', list: {
        title: 'Year to Date Variance to Forecast', sheet: 'YTD Member Var to Forecast',
        group: 'Parent Member Name', noun: 'members', sort: { col: 0, desc: false },
        where: ["`Line Type` IN ('Forecast', 'Sales Invoice')", MEMBERS_EXCLUDED + ' IN (0)', FC_YTD_WHERE],
        rankBy: { label: 'Forecast Variance Units', desc: true, abs: true },
        columns: [
          { label: 'Rank', rank: true, fmt: 'count', width: 64, stick: true },
          { label: 'Parent Member Name', column: 'Parent Member Name', fmt: 'text', width: 280, stick: true },
          { label: 'Forecasted Quantity', sql: fcForecastedSQL, fmt: 'count', width: 130 },
          { label: 'Invoiced Quantity', sql: FC_INVOICED_SQL, fmt: 'count', width: 130 },
          { label: 'Forecast Variance Units', sql: fcVarianceUnitsSQL, fmt: 'count', width: 130 },
          { label: 'Forecast Variance %', sql: fcVariancePctSQL, fmt: 'pct', width: 120 }
        ] } },
      { title: 'Supplier', list: {
        title: 'Year to Date Supplier Variance to Forecast', subtitle: 'Sorted Largest ABS Variance to Smallest',
        sheet: 'YTD Supplier Var to Forecast', group: 'Item Primary Supplier Number', noun: 'suppliers', sort: { col: 0, desc: false },
        where: ["`Line Type` IN ('Forecast', 'Sales Invoice')", MEMBERS_EXCLUDED + ' IN (0)', FC_YTD_WHERE],
        rankBy: { label: 'Forecast Variance Units', desc: true, abs: true },
        columns: [
          { label: 'Rank', rank: true, fmt: 'count', width: 64, stick: true },
          { label: 'Item Primary Supplier Number', column: 'Item Primary Supplier Number', fmt: 'text', width: 150, stick: true },
          { label: 'Item Primary Supplier Name', column: 'Item Primary Supplier Name', fmt: 'text', width: 280 },
          { label: 'Forecasted Quantity', sql: fcForecastedSQL, fmt: 'count', width: 130 },
          { label: 'Invoiced Quantity', sql: FC_INVOICED_SQL, fmt: 'count', width: 130 },
          { label: 'Forecast Variance Units', sql: fcVarianceUnitsSQL, fmt: 'count', width: 130, negRed: true },
          { label: 'Forecast Variance %', sql: fcVariancePctSQL, fmt: 'pct', width: 120, negRed: true }
        ] } },
      { title: 'SKU', list: {
        title: 'Year to Date SKU Variance to Forecast', subtitle: 'Sorted Largest ABS Variance to Smallest',
        sheet: 'YTD SKU Var to Forecast', group: 'ABC Item ID', noun: 'SKUs', sort: { col: 0, desc: false },
        where: ["`Line Type` IN ('Forecast', 'Sales Invoice')", MEMBERS_EXCLUDED + ' IN (0)', FC_YTD_WHERE],
        rankBy: { label: 'Forecast Variance Units', desc: true, abs: true },
        columns: [
          { label: 'Rank', rank: true, fmt: 'count', width: 64, stick: true },
          { label: 'ABC Item ID', column: 'ABC Item ID', fmt: 'text', width: 110, stick: true },
          { label: 'Item Description', column: 'Item Description', fmt: 'text', width: 300 },
          { label: 'Forecasted Quantity', sql: fcForecastedSQL, fmt: 'count', width: 130 },
          { label: 'Invoiced Quantity', sql: FC_INVOICED_SQL, fmt: 'count', width: 130 },
          { label: 'Forecast Variance Units', sql: fcVarianceUnitsSQL, fmt: 'count', width: 130, negRed: true },
          { label: 'Forecast Variance %', sql: fcVariancePctSQL, fmt: 'pct', width: 120, negRed: true }
        ] } }
    ], toggles: [FC_INCLUDE_TOGGLE] },
    { title: 'Details', tabs: [
      { title: 'Past Performance', perf: {
        where: ["`Line Type` IN ('Forecast', 'Sales Invoice')", MEMBERS_EXCLUDED + ' IN (0)'],
        views: [
          { label: 'Supplier', title: 'YTD Forecast vs. Actuals by Month by Supplier', sheet: 'Past Perf by Supplier', noun: 'suppliers',
            group: 'Item Primary Supplier Number', name: 'Item Primary Supplier Name' },
          { label: 'SKU', title: 'YTD Forecast vs Actuals by Month by SKU', sheet: 'Past Perf by SKU', noun: 'SKUs',
            group: 'ABC Item ID', name: 'Item Description',
            where: ["`ABC Item ID` NOT IN ('Damages', 'Defectives', 'OUTBOUND FREIGHT', 'OvrShort', 'PASS THRU MEMO', 'PRICING-SALES')"] },
          { label: 'Member', title: 'Year to Date Forecast vs Actuals by Month by Member', sheet: 'Past Perf by Member', noun: 'members',
            group: 'Parent Member Name' }
        ] } },
      { title: 'Upcoming Forecast', perf: {
        next12: true, only: 'fu', totalLabel: '12-Month Total', sub: 'Forecast Units for this month and the next 11 months',
        where: ["`Line Type` IN ('Forecast', 'Sales Invoice')", MEMBERS_EXCLUDED + ' IN (0)'],
        views: [
          { label: 'Supplier', title: 'Upcoming Forecast by Month by Supplier', sheet: 'Upcoming Fcst by Supplier', noun: 'suppliers',
            group: 'Item Primary Supplier Number', name: 'Item Primary Supplier Name' },
          { label: 'SKU', title: 'Upcoming Forecast by Month by SKU', sheet: 'Upcoming Fcst by SKU', noun: 'SKUs',
            group: 'ABC Item ID', name: 'Item Description',
            where: ["`ABC Item ID` NOT IN ('Damages', 'Defectives', 'OUTBOUND FREIGHT', 'OvrShort', 'PASS THRU MEMO', 'PRICING-SALES')"] },
          { label: 'Member', title: 'Upcoming Forecast by Month by Member', sheet: 'Upcoming Fcst by Member', noun: 'members',
            group: 'Parent Member Name' }
        ] } }
    ] }
  ] },
  scorecard: { cards: [], charts: [], tables: [], channel: false, tabs: false, filterList: SCORECARD_FILTERS,
    filterDataset: 'purchaseordersprod', slots: [
    { title: 'Supplier Scorecard', list: {
      dataset: 'purchaseordersprod', sheet: 'Supplier Scorecard',
      group: 'Supplier Number', noun: 'suppliers', sort: { col: 0, desc: false }, where: [],
      rank: {
        title: 'Rank Suppliers by Importance Factors on 1 - 20 Scale',
        start: 10,
        metrics: [
          { col: 'Purchase Dollars $', better: 'high' },
          { col: 'Invoiced Dollars $', better: 'high' },
          { col: '$ Var', better: 'zero' },
          { col: 'PO Qty', better: 'high' },
          { col: 'Invoiced Qty', better: 'high' },
          { col: 'Fill Rate %', better: 'high' },
          { col: 'PO Count', better: 'high' },
          { col: 'POs Not Due', better: 'high' },
          { col: 'POs Early', better: 'high' },
          { col: 'POs On Time', better: 'high' },
          { col: 'POs Late', better: 'low' },
          { col: 'Late PO %', better: 'low' },
          { col: 'Inv Count', better: 'high' },
          { col: 'Invoices Not Due', better: 'high' },
          { col: 'Invoiced Early', better: 'low' },
          { col: 'Invoiced On Time', better: 'high' },
          { col: 'Invoiced Late', better: 'low' },
          { col: 'Invoiced Early %', better: 'low' },
          { col: 'Import/Domestic', better: 'choice', choices: ['Import', 'Domestic'] },
          { col: 'EDI Compliance', better: 'value', value: 'Fully' }
        ]
      },
      columns: [
        { label: 'Rank', rank: true, fmt: 'count', width: 64, stick: true },
        { label: 'Supplier Number', column: 'Supplier Number', fmt: 'text', width: 100, stick: true },
        { label: 'Supplier Name', column: 'Supplier Name', fmt: 'text', width: 220, stick: true },
        { label: 'Import/Domestic', head: 'Import/\nDomestic', column: 'Import/Domestic', fmt: 'text', width: 105 },
        { label: 'Purchase Dollars $', band: 'Dollars', sql: 'SUM(`Purchase Dollars Ordered`)', fmt: 'money', width: 130 },
        { label: 'Invoiced Dollars $', band: 'Dollars', sql: 'SUM(`Invoiced Purchase Dollars`)', fmt: 'money', width: 130 },
        { label: '$ Var', band: 'Dollars', sql: 'SUM(`Invoiced Purchase Dollars`) - SUM(`Purchase Dollars Ordered`)', fmt: 'money', width: 120 },
        { label: 'PO Qty', band: 'Quantity', sql: 'SUM(`Ordered Quantity`)', fmt: 'count', width: 95 },
        { label: 'Invoiced Qty', band: 'Quantity', sql: 'SUM(`Invoiced Quantity`)', fmt: 'count', width: 95 },
        { label: 'Fill Rate %', band: 'Quantity', fmt: 'pct', width: 90,
          sql: '(CASE WHEN IFNULL(SUM(`Ordered Quantity`), 0) = 0 THEN 0 ELSE IFNULL(SUM(`Invoiced Quantity`), 0) / SUM(`Ordered Quantity`) END) * 100' },
        { label: 'PO Count', band: 'PO Delivery', sql: 'COUNT(DISTINCT `ABC PO Number`)', fmt: 'count', width: 85 },
        { label: 'POs Not Due', band: 'PO Delivery', fmt: 'count', width: 85,
          sql: 'COUNT(DISTINCT CASE WHEN `Header Received Date` IS NULL AND CURDATE() <= ' + PO_DUE + ' THEN `ABC PO Number` END)' },
        { label: 'POs Early', band: 'PO Delivery', fmt: 'count', width: 85,
          sql: 'COUNT(DISTINCT CASE WHEN `Header Received Date` IS NOT NULL AND DATE(`Header Received Date`) < DATE(`Header Requested Delivery Date`) THEN `ABC PO Number` END)' },
        { label: 'POs On Time', band: 'PO Delivery', fmt: 'count', width: 85,
          sql: 'COUNT(DISTINCT CASE WHEN `Header Received Date` IS NOT NULL AND DATE(`Header Received Date`) >= DATE(`Header Requested Delivery Date`)' +
            ' AND DATE(`Header Received Date`) <= ' + PO_DUE + ' THEN `ABC PO Number` END)' },
        { label: 'POs Late', band: 'PO Delivery', fmt: 'count', width: 85, sql: 'COUNT(DISTINCT CASE WHEN ' + PO_LATE + ' THEN `ABC PO Number` END)' },
        { label: 'Late PO %', band: 'PO Delivery', fmt: 'pct', width: 85,
          sql: 'IFNULL(COUNT(DISTINCT CASE WHEN ' + PO_LATE + ' THEN `ABC PO Number` END) / NULLIF(COUNT(DISTINCT CASE WHEN `Header Received Date` IS NOT NULL' +
            ' OR CURDATE() > ' + PO_DUE + ' THEN `ABC PO Number` END), 0), 0) * 100' },
        { label: 'Inv Count', band: 'Invoicing', sql: 'COUNT(DISTINCT `ABC Invoice Number`)', fmt: 'count', width: 85 },
        { label: 'Invoices Not Due', band: 'Invoicing', fmt: 'count', width: 90,
          sql: 'COUNT(DISTINCT CASE WHEN `Header Received Date` IS NULL AND CURDATE() <= ' + PO_DUE + ' THEN `ABC PO Number` END)' },
        { label: 'Invoiced Early', band: 'Invoicing', sql: 'COUNT(DISTINCT CASE WHEN `Invoice Date` < `Header Received Date` THEN `ABC Invoice Number` END)', fmt: 'count', width: 85 },
        { label: 'Invoiced On Time', band: 'Invoicing', sql: 'COUNT(DISTINCT CASE WHEN `Invoice Date` = `Header Received Date` THEN `ABC Invoice Number` END)', fmt: 'count', width: 90 },
        { label: 'Invoiced Late', band: 'Invoicing', sql: 'COUNT(DISTINCT CASE WHEN ' + INV_LATE + ' THEN `ABC Invoice Number` END)', fmt: 'count', width: 85 },
        { label: 'Invoiced Early %', band: 'Invoicing', fmt: 'pct', width: 90,
          sql: 'IFNULL(COUNT(DISTINCT CASE WHEN `Invoice Date` < `Header Received Date` THEN `ABC Invoice Number` END)' +
            ' / NULLIF(COUNT(DISTINCT `ABC Invoice Number`), 0), 0) * 100' },
        { label: 'EDI Compliance', column: 'EDI Compliance', fmt: 'text', width: 110, pills: { Fully: 'good', None: 'bad' } }
      ] } }] },
  compliance: { cards: [], charts: [], tables: [], channel: false, tabs: false, filterList: COMPLIANCE_FILTERS,
    slots: [
      { title: 'Row 1', cards: [
        { title: 'Compliance Total Suppliers Active, Administrative, Warehouse', value: 'COUNT(DISTINCT `Supplier Number`)',
          where: ["`Supplier Number` NOT IN ('V00101', 'V00102')", "`Supplier Status` IN ('Active', 'Administrative', 'Warehouse')"] },
        { title: 'Suppliers Fully Compliant Active, Administrative, Warehouse', format: 'pct',
          value: 'COUNT(DISTINCT CASE WHEN ' + IN_COMPLIANCE + " = 'Yes' THEN `Supplier Number` END) / NULLIF(COUNT(DISTINCT `Supplier Number`), 0)",
          where: ["`Supplier Number` NOT IN ('V00101', 'V00102')", "`Supplier Status` IN ('Active', 'Administrative', 'Warehouse')"] },
        { title: 'Suppliers Not Compliant Active, Administrative, Warehouse', format: 'pct', alert: true,
          value: 'COUNT(DISTINCT CASE WHEN ' + IN_COMPLIANCE + " = 'No' THEN `Supplier Number` END) / NULLIF(COUNT(DISTINCT `Supplier Number`), 0)",
          where: ["`Supplier Number` NOT IN ('V00101', 'V00102')", "`Supplier Status` IN ('Active', 'Administrative', 'Warehouse')"] }
      ] },
      { title: 'Supplier File Status', panels: [
        { title: 'Compliance Status', status: {
          subtitle: 'Active Supplier File Compliancy: Breakdown by Category Manager', sheet: 'Compliance Status',
          group: 'Supplier Category Manager', noun: 'category managers',
          where: ["`Line Type` IN ('Supplier Compliance')",
            "`Supplier Category Manager` NOT IN ('Manager A', 'Manager B', 'Manager C', 'Manager D')",
            "`Supplier Status` IN ('Active', 'Administrative', 'Warehouse')"],
          columns: [
            { label: 'Supplier Count', sql: 'COUNT(`Supplier Number`)', fmt: 'count' },
            { label: 'Total Compliant Files', sql: FILES_COMPLIANT, fmt: 'good' },
            { label: 'Total Files Not Compliant', sql: FILES_NOT_COMPLIANT, fmt: 'bad' },
            { label: '% Files out of Compliance', sql: FILES_NOT_COMPLIANT + ' / NULLIF(COUNT(DISTINCT `Supplier Number`) * 2, 0)', fmt: 'risk' }
          ] } },
        { title: 'Price List Status', status: {
          sheet: 'Price List Status', group: 'Supplier Category Manager', noun: 'category managers',
          where: ["`Line Type` IN ('Supplier Compliance')",
            "`Supplier Category Manager` NOT IN ('Manager A', 'Manager B', 'Manager C', 'Manager D')",
            "`Supplier Status` IN ('Active', 'Administrative', 'Warehouse')"],
          columns: [
            { label: 'Supplier Count', sql: 'COUNT(`Supplier Number`)', fmt: 'count' },
            { label: 'Total Current Price List', fmt: 'good',
              sql: "COUNT(CASE WHEN (`Price List End Date` >= CURDATE() OR `Price List End Date` IS NULL OR `Price List End Date` = '') THEN `Supplier Number` END)" },
            { label: 'Needs Action Price List', fmt: 'warn',
              sql: 'COUNT(DISTINCT CASE WHEN `Price List End Date` >= CURDATE() AND `Price List End Date` < DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN `Supplier Number` END)' },
            { label: 'Expired Price Lists', fmt: 'bad',
              sql: 'COUNT(DISTINCT CASE WHEN `Price List End Date` <= CURDATE() THEN `Supplier Number` END)' },
            { label: '% Expired Price List', fmt: 'risk',
              sql: 'COUNT(DISTINCT CASE WHEN ' + PRICE_LIST_STATUS + " = 'Expired' THEN `Supplier Number` END) / NULLIF(COUNT(DISTINCT `Supplier Number`), 0)" }
          ] } },
        { title: 'COI Status', status: {
          sheet: 'COI Status', group: 'Supplier Category Manager', noun: 'category managers', totalLabel: 'Grand Total',
          where: ["`Line Type` IN ('Supplier Compliance')",
            "`Supplier Category Manager` NOT IN ('Manager A', 'Manager B', 'Manager C', 'Manager D')",
            "`Supplier Status` IN ('Active', 'Administrative', 'Warehouse')"],
          columns: [
            { label: 'Supplier Count', sql: 'COUNT(`Supplier Number`)', fmt: 'count' },
            { label: 'Total Current COI', fmt: 'good',
              sql: "COUNT(CASE WHEN (`COI End Date` >= CURDATE() OR `COI End Date` IS NULL OR `COI End Date` = '') THEN `Supplier Number` END)" },
            { label: 'Needs Action COI', fmt: 'warn',
              sql: 'COUNT(DISTINCT CASE WHEN `COI End Date` >= CURDATE() AND `COI End Date` < DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN `Supplier Number` END)' },
            { label: 'Expired COI', fmt: 'bad',
              sql: 'COUNT(DISTINCT CASE WHEN `COI End Date` <= CURDATE() THEN `Supplier Number` END)' },
            { label: 'Percent Expired COI', fmt: 'risk',
              sql: 'COUNT(DISTINCT CASE WHEN `COI End Date` <= CURDATE() THEN `Supplier Number` END) / NULLIF(COUNT(DISTINCT `Supplier Number`), 0)' }
          ] } }] },
      { title: 'Needs Action/Expired', list: {
        title: 'Need Action or Expired Supplier: Certificates & Pricing', sheet: 'Needs Action or Expired',
        group: 'Supplier Number', noun: 'suppliers', sort: { col: 1, desc: false }, expiryNote: true,
        where: ["`Line Type` IN ('Supplier Compliance')",
          "`Supplier Category Manager` NOT IN ('Manager A', 'Manager B', 'Manager C', 'Manager D')",
          "`Supplier Status` IN ('Active', 'Administrative', 'Warehouse')",
          '(`Price List End Date` < DATE_ADD(CURDATE(), INTERVAL 30 DAY) OR `COI End Date` < DATE_ADD(CURDATE(), INTERVAL 30 DAY))'],
        columns: [
          { label: 'Supplier Number', column: 'Supplier Number', fmt: 'text', width: 100, stick: true },
          { label: 'Supplier Name', column: 'Supplier Name', fmt: 'text', width: 210, stick: true },
          { label: 'Supplier Created Date', column: 'Supplier Created Date', fmt: 'date', width: 105 },
          { label: 'Supplier Status', column: 'Supplier Status', fmt: 'text', width: 115 },
          { label: 'Category Manager', column: 'Category Manager', fmt: 'text', width: 140 },
          { label: 'Price List Expiration Status/Date', of: 'Price List End Date', fmt: 'expiry', width: 160 },
          { label: 'Price List End Date', column: 'Price List End Date', fmt: 'date', width: 105 },
          { label: 'COI Expiration Status/Date', of: 'COI End Date', fmt: 'expiry', width: 160 },
          { label: 'COI End Date', column: 'COI End Date', fmt: 'date', width: 105 },
          { label: 'Primary Department', column: 'Primary Department', fmt: 'text', width: 140 },
          { label: '# of Shows YTD + 2CY', sql: 'AVG(`Event Attendance Count`)', fmt: 'count', width: 95 },
          { label: 'Sales Rep Agency', column: 'Sales Rep Agency', fmt: 'text', width: 160 },
          { label: 'Email Distribution List', sql: 'MAX(' + EMAIL_DISTRIBUTION + ')', fmt: 'text', width: 260 }
        ] } },
      { title: 'Supplier Data', list: {
        title: 'Review for Potential Archive & All Supplier Data', sheet: 'Supplier Data',
        group: 'Supplier Number', noun: 'suppliers', sort: { col: 1, desc: false },
        views: [{ title: 'Status & Profile' }, { title: 'Compliance' }, { title: 'Sales & Balances' },
          { title: 'Rep Agency & Contacts' }, { title: 'Shows' }, { title: 'All Columns', all: true }],
        where: ["`Line Type` IN ('Central Bill', 'Supplier Compliance')",
          "(`Supplier Name` IS NULL OR (`Supplier Name` NOT IN ('test', 'Test Vendor 123', 'Test Vendor K', 'ZKO Test Vendor CCCC')" +
            " AND `Supplier Name` NOT LIKE 'World and Main (Cra%'" +
            " AND `Supplier Name` NOT LIKE 'ZKO Test Vendor AA%'" +
            " AND `Supplier Name` NOT LIKE 'ZKO Test Vendor BB%'))",
          "`Supplier Status` IN ('Active', 'Administrative', 'Pending', 'Warehouse')"],
        columns: [
          { label: 'Supplier Number', column: 'Supplier Number', fmt: 'text', width: 100, stick: true },
          { label: 'Supplier Name', column: 'Supplier Name', fmt: 'text', width: 210, stick: true },
          { label: 'Review for Archive', fmt: 'flag', width: 90, stick: true,
            sql: "(CASE WHEN SUM(CASE WHEN `Invoice Date` >= DATE(CONCAT(YEAR(CURDATE()) - 2, '-01-01'))" +
              " AND `Line Type` = 'Central Bill' THEN `Invoiced Dollars` ELSE 0 END) < 1000" +
              ' AND MIN(`Supplier Created Date`) < DATE_SUB(CURDATE(), INTERVAL 365 DAY)' +
              " AND MAX(CASE WHEN `Supplier Status` = 'Active' THEN 1 ELSE 0 END) = 1" +
              " AND MAX(CASE WHEN `ABC Sales Channel` <> 'Show Only' THEN 1 ELSE 0 END) = 1" +
              " THEN 'X' END)" },
          { label: 'Supplier Status', column: 'Supplier Status', fmt: 'text', width: 115, view: 'Status & Profile' },
          { label: 'Supplier Created Date', column: 'Supplier Created Date', fmt: 'date', width: 105, view: 'Status & Profile' },
          { label: 'Last Status Change Date', column: 'Last Status Change Date', fmt: 'date', width: 105, view: 'Status & Profile' },
          { label: 'Category Manager', column: 'Category Manager', fmt: 'text', width: 140, view: 'Status & Profile' },
          { label: 'Primary Department', column: 'Primary Department', fmt: 'text', width: 140, view: 'Status & Profile' },
          { label: 'ABC Sales Channel', column: 'ABC Sales Channel', fmt: 'text', width: 130, view: 'Status & Profile' },
          { label: 'Has Active Items in Distribution Channel', column: 'Has Active Items in Distribution Channel', fmt: 'text', width: 130, view: 'Status & Profile' },
          { label: 'Price List Status', sql: 'MAX(' + PRICE_LIST_STATUS + ')', fmt: 'text', width: 110, view: 'Compliance' },
          { label: 'Price List End Date', column: 'Price List End Date', fmt: 'date', width: 105, view: 'Compliance' },
          { label: 'COI Status', sql: 'MAX(' + COI_STATUS + ')', fmt: 'text', width: 110, view: 'Compliance' },
          { label: 'COI End Date', column: 'COI End Date', fmt: 'date', width: 105, view: 'Compliance' },
          { label: 'CB $ YTD', fmt: 'money', width: 120, view: 'Sales & Balances', band: 'Central Bill $',
            sql: 'SUM(CASE WHEN MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)) >= MONTH(`Invoice Date`)' +
              ' AND YEAR(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)) = YEAR(`Invoice Date`) THEN `Invoiced Dollars` ELSE 0 END)' },
          { label: 'CB $ CY25', fmt: 'money', width: 120, view: 'Sales & Balances', band: 'Central Bill $',
            sql: 'SUM(CASE WHEN YEAR(`Invoice Date`) = 2025 THEN `Invoiced Dollars` ELSE 0 END)' },
          { label: 'CB $ CY24', fmt: 'money', width: 120, view: 'Sales & Balances', band: 'Central Bill $',
            sql: 'SUM(CASE WHEN YEAR(`Invoice Date`) = 2024 THEN `Invoiced Dollars` ELSE 0 END)' },
          { label: 'CB $ CY23', fmt: 'money', width: 120, view: 'Sales & Balances', band: 'Central Bill $',
            sql: 'SUM(CASE WHEN YEAR(`Invoice Date`) = 2023 THEN `Invoiced Dollars` ELSE 0 END)' },
          { label: 'Member Count YTD', fmt: 'count', width: 95, view: 'Sales & Balances', band: 'Parent Members',
            sql: 'COUNT(DISTINCT CASE WHEN MONTH(CURDATE()) >= MONTH(`Invoice Date`)' +
              ' AND YEAR(CURDATE()) = YEAR(`Invoice Date`) THEN `Parent Member Number` END)' },
          { label: 'Member Count 2024', fmt: 'count', width: 95, view: 'Sales & Balances', band: 'Parent Members',
            sql: 'COUNT(DISTINCT CASE WHEN `Invoice Date` >= DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 1 YEAR), INTERVAL (MONTH(CURDATE()) - 1) MONTH)' +
              ' AND `Invoice Date` <= DATE_SUB(CURDATE(), INTERVAL 1 YEAR) THEN `Parent Member Number` END)' },
          { label: 'Member Count 2023', fmt: 'count', width: 95, view: 'Sales & Balances', band: 'Parent Members',
            sql: 'COUNT(DISTINCT CASE WHEN `Invoice Date` >= DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 2 YEAR), INTERVAL (MONTH(CURDATE()) - 1) MONTH)' +
              ' AND `Invoice Date` <= DATE_SUB(CURDATE(), INTERVAL 2 YEAR) THEN `Parent Member Number` END)' },
          { label: 'Supplier Balance', column: 'Supplier Balance', fmt: 'money', width: 120, view: 'Sales & Balances', band: 'Balances' },
          { label: 'Customer Balance', column: 'customer balance', fmt: 'money', width: 120, view: 'Sales & Balances', band: 'Balances' },
          { label: 'Sales Rep Agency', column: 'Sales Rep Agency', fmt: 'text', width: 160, view: 'Rep Agency & Contacts' },
          { label: 'Rep Agency Supplier Count', column: 'Rep Agency Supplier Count', fmt: 'count', width: 100, view: 'Rep Agency & Contacts' },
          { label: 'Email Distribution List', sql: 'MAX(' + EMAIL_DISTRIBUTION + ')', fmt: 'text', width: 320, view: 'Rep Agency & Contacts' },
          { label: 'Show Attendance', sql: 'MAX(CASE WHEN `Event Attendance Count` IS NULL THEN 0 ELSE `Event Attendance Count` END)', fmt: 'count', width: 95, view: 'Shows' }
        ].concat(SHOW_COLUMNS) } },
      { title: 'Pending Suppliers Progress', tabs: [
        { title: 'Pending Suppliers Ready for Activation', list: {
          title: "Supplier's Ready for Activation", subtitle: 'Activation-Ready Suppliers all Blue-Book requirements met',
          sheet: 'Ready for Activation',
          group: 'Supplier Number', noun: 'suppliers', sort: { col: 1, desc: false },
          where: ["`Line Type` IN ('Supplier Compliance')", "`Supplier Status` IN ('Pending')",
            '(' + PENDING_FIELDS + ' / 9) * 100 >= 100'],
          columns: [
            { label: 'Supplier Number', column: 'Supplier Number', fmt: 'text', width: 100, stick: true },
            { label: 'Supplier Name', column: 'Supplier Name', fmt: 'text', width: 230, stick: true },
            { label: 'Supplier Category Manager', column: 'Supplier Category Manager', fmt: 'text', width: 150 },
            { label: 'Pending to Active %', sql: 'MAX(' + PENDING_FIELDS + ') / 9 * 100', fmt: 'pct', width: 110 },
            { label: 'Email Distribution List', sql: 'MAX(' + EMAIL_DISTRIBUTION + ')', fmt: 'text', width: 320 }
          ] } },
        { title: 'Pending New Suppliers - Last 30 Days', list: {
          title: 'Newly Created Suppliers', sheet: 'Newly Created Suppliers',
          group: 'Supplier Number', noun: 'suppliers', sort: { col: 4, desc: true },
          where: ["`Line Type` IN ('Supplier Compliance')", "`Supplier Status` IN ('Pending')",
            '`Supplier Created Date` >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)'],
          columns: [
            { label: 'Supplier Number', column: 'Supplier Number', fmt: 'text', width: 100, stick: true },
            { label: 'Supplier Name', column: 'Supplier Name', fmt: 'text', width: 230, stick: true },
            { label: 'Supplier Category Manager', column: 'Supplier Category Manager', fmt: 'text', width: 150 },
            { label: 'Supplier Primary Department', column: 'Supplier Primary Department', fmt: 'text', width: 170 },
            { label: 'Supplier Created Date', column: 'Supplier Created Date', fmt: 'date', width: 115 }
          ] } },
        { title: 'All Pending Suppliers', list: {
          title: 'Pending Suppliers', sheet: 'Pending Suppliers',
          group: 'Supplier Number', noun: 'suppliers', sort: { col: 5, desc: true },
          where: ["`Line Type` IN ('Supplier Compliance')", "`Supplier Status` IN ('Pending')"],
          columns: [
            { label: 'Supplier Number', column: 'Supplier Number', fmt: 'text', width: 100, stick: true },
            { label: 'Supplier Name', column: 'Supplier Name', fmt: 'text', width: 230, stick: true },
            { label: 'Supplier Category Manager', column: 'Supplier Category Manager', fmt: 'text', width: 150 },
            { label: 'Prior Supplier Status', column: 'Prior Supplier Status', fmt: 'text', width: 120 },
            { label: 'Supplier Status', column: 'Supplier Status', fmt: 'text', width: 115 },
            { label: 'Pending to Active %', sql: 'MAX(' + PENDING_FIELDS + ') / 9 * 100', fmt: 'pct', width: 110 },
            { label: 'Supplier Created Date', column: 'Supplier Created Date', fmt: 'date', width: 115 },
            { label: 'Supplier Primary Department', column: 'Supplier Primary Department', fmt: 'text', width: 170 },
            { label: 'COI End Date Status', of: 'COI End Date', fmt: 'expiry', width: 150 },
            { label: 'Price List End Date Status', of: 'New Price List End Date', fmt: 'expiry', width: 150 },
            { label: 'Blank Invoice Status', of: 'Blank Invoice', fmt: 'expiry', width: 150 },
            { label: 'Central Bill', column: 'Central Bill', fmt: 'count', width: 90 },
            { label: 'Co-Op Policy', column: 'Co-Op Policy', fmt: 'text', width: 160 },
            { label: 'Payment Terms', column: 'Payment Terms', fmt: 'text', width: 130 },
            { label: 'Shipping Method', column: 'Shipping Method', fmt: 'text', width: 130 },
            { label: 'Lead Time Days', column: 'Lead Time Days', fmt: 'count', width: 90 },
            { label: 'Defective Policy', column: 'Defective Policy', fmt: 'text', width: 160 },
            { label: 'Email Distribution List', sql: 'MAX(' + EMAIL_DISTRIBUTION + ')', fmt: 'text', width: 320 }
          ] } }] },
      { title: 'Exceptions', split: [3, 1], panels: [
        { title: 'Pending Suppliers > 6 months', list: {
          title: 'Pending Suppliers > 6 months', sheet: 'Pending over 6 months',
          group: 'Supplier Number', noun: 'suppliers', sort: { col: 1, desc: false }, wrap: true,
          where: ["`Line Type` IN ('Supplier Compliance')",
            "(`Supplier Name` IS NULL OR `Supplier Name` NOT IN ('test', 'Test Vendor 123', 'Test Vendor K'))",
            "`Supplier Status` IN ('Pending')",
            PENDING_OVER_6_MONTHS + " IN ('Yes')"],
          columns: [
            { label: 'Supplier Number', column: 'Supplier Number', fmt: 'text', width: 100, stick: true },
            { label: 'Supplier Name', column: 'Supplier Name', fmt: 'text', width: 200, stick: true },
            { label: 'Supplier Category Manager', column: 'Supplier Category Manager', fmt: 'text', width: 140 },
            { label: 'Prior Supplier Status', column: 'Prior Supplier Status', fmt: 'text', width: 110 },
            { label: 'Supplier Status', column: 'Supplier Status', fmt: 'text', width: 105 },
            { label: 'Last Status Change Date', column: 'Last Status Change Date', fmt: 'date', width: 110 },
            { label: 'Pending Greater than', sql: 'MAX(' + PENDING_OVER_6_MONTHS + ')', fmt: 'text', width: 95 },
            { label: 'Pending to Active %', sql: 'MAX(' + PENDING_FIELDS + ') / 9 * 100', fmt: 'pct', width: 100 },
            { label: 'Supplier Created Date', column: 'Supplier Created Date', fmt: 'date', width: 110 },
            { label: 'Supplier Primary Department', column: 'Supplier Primary Department', fmt: 'text', width: 150 },
            { label: 'COI End Date Status', of: 'COI End Date', fmt: 'expiry', width: 140 },
            { label: 'Price List End Date Status', of: 'New Price List End Date', fmt: 'expiry', width: 140 },
            { label: 'Blank Invoice Status', of: 'Blank Invoice', fmt: 'expiry', width: 140 },
            { label: 'Central Bill', column: 'Central Bill', fmt: 'count', width: 85 },
            { label: 'Co-Op Policy', column: 'Co-Op Policy', fmt: 'text', width: 150 },
            { label: 'Payment Terms', column: 'Payment Terms', fmt: 'text', width: 120 },
            { label: 'Shipping Method', column: 'Shipping Method', fmt: 'text', width: 120 },
            { label: 'Lead Time Days', column: 'Lead Time Days', fmt: 'count', width: 85 },
            { label: 'Defective Policy', column: 'Defective Policy', fmt: 'text', width: 150 },
            { label: 'Email Distribution List', sql: 'MAX(' + EMAIL_DISTRIBUTION + ')', fmt: 'text', width: 280 }
          ] } },
        { title: 'Pending Suppliers > 6 months by Category Manager', donut: {
          title: 'Pending Suppliers > 6 months by Category Manager', subtitle: 'Suppliers Pending greater than 6 months',
          sheet: 'Pending over 6 mo by Cat Mgr', group: 'Supplier Category Manager', value: 'COUNT(`Supplier Name`)', noun: 'suppliers',
          where: ["`Line Type` IN ('Supplier Compliance')",
            "(`Supplier Name` IS NULL OR `Supplier Name` NOT IN ('test', 'Test Vendor 123', 'Test Vendor K'))",
            "`Supplier Status` IN ('Pending')",
            PENDING_OVER_6_MONTHS + " IN ('Yes')"] } }] },
      { title: 'Archived/Discontinued Suppliers List', list: {
        title: 'Archived/Discontinued Suppliers', sheet: 'Archived-Discontinued',
        group: 'Supplier Number', noun: 'suppliers', sort: { col: 5, desc: true },
        where: ["`Line Type` IN ('Supplier Compliance')", "`Supplier Status` IN ('Archived', 'Discontinued')"],
        columns: [
          { label: 'Supplier Number', column: 'Supplier Number', fmt: 'text', width: 100, stick: true },
          { label: 'Supplier Name', column: 'Supplier Name', fmt: 'text', width: 220, stick: true },
          { label: 'Supplier Created Date', column: 'Supplier Created Date', fmt: 'date', width: 110 },
          { label: 'Supplier Category Manager', column: 'Supplier Category Manager', fmt: 'text', width: 145 },
          { label: 'Supplier Status', column: 'Supplier Status', fmt: 'text', width: 115 },
          { label: 'Last Status Change Date', column: 'Last Status Change Date', fmt: 'date', width: 110 },
          { label: 'Prior Supplier Status', column: 'Prior Supplier Status', fmt: 'text', width: 115 },
          { label: '% to Active', sql: 'MAX(' + PENDING_FIELDS + ') / 9 * 100', fmt: 'pct', width: 90 },
          { label: 'Supplier Primary Department', column: 'Supplier Primary Department', fmt: 'text', width: 160 },
          { label: 'COI End Date Status', of: 'COI End Date', fmt: 'expiry', width: 145 },
          { label: 'COI End Date', column: 'COI End Date', fmt: 'date', width: 105 },
          { label: 'Price List End Date Status', of: 'New Price List End Date', fmt: 'expiry', width: 145 },
          { label: 'Price List End Date', column: 'Price List End Date', fmt: 'date', width: 105 },
          { label: 'Blank Invoice Status', of: 'Blank Invoice', fmt: 'expiry', width: 145 },
          { label: 'Central Bill', column: 'Central Bill', fmt: 'count', width: 85 },
          { label: 'Co-Op Policy', column: 'Co-Op Policy', fmt: 'text', width: 150 },
          { label: 'Shipping Method', column: 'Shipping Method', fmt: 'text', width: 125 },
          { label: 'Lead Time Days', column: 'Lead Time Days', fmt: 'count', width: 85 },
          { label: 'Defective Policy', column: 'Defective Policy', fmt: 'text', width: 150 },
          { label: 'Email Distribution List', sql: 'MAX(' + EMAIL_DISTRIBUTION + ')', fmt: 'text', width: 300 }
        ] },
        moreLists: [{ title: 'Archived & Discontinued Suppliers Previous Sales / Show Attendance' }] }] },
  budget: { cards: [], charts: [], tables: [], channel: false, tabs: false, filterList: BUDGET_FILTERS, filterDataset: BUDGET_DATASET,
    slots: [
      { title: '2025 vs 2026 Budget Revenue and Margin', bva: budgetBva([]) },
      { title: 'Open Sales Orders by Business Unit by Month', drill: budgetDrill('Open Sales by BU by Month', OPEN_SALES_WHERE, [
        { label: 'Business Unit', column: 'Business Unit', width: 190 },
        { label: 'Program Name', column: 'Program Name', width: 220, noun: ['program', 'programs'] }
      ]) }
    ] },
  afbudget: { cards: [], charts: [], tables: [], channel: false, tabs: false, filterList: AF_BUDGET_FILTERS, filterDataset: BUDGET_DATASET,
    slots: [
      { title: '2025 vs 2026 Budget Revenue and Margin Apparel & Footwear', bva: budgetBva([AF_BU]) },
      { title: 'Open Sales Orders by Business Unit by Month - Apparel & Footwear', drill: budgetDrill('Open Sales A&F by Month', AF_OPEN_SALES_WHERE, [
        { label: 'Brand Name', column: 'Brand Name', width: 190, noun: ['brand', 'brands'] },
        { label: 'Class', column: 'Class', width: 180, noun: ['class', 'classes'] },
        { label: 'Subclass', column: 'Subclass', width: 200, noun: ['subclass', 'subclasses'] }
      ]) }
    ] },
  surplus: { cards: [], charts: [], tables: [], channel: false, tabs: false, filters: false, slots: ['Row 1'] },
  zeroed: { cards: [], charts: [], tables: [], channel: false, tabs: false, filters: false,
    slots: [{ title: 'Member Ordered $ Zeroed by ABC by Business Unit', path: {
      dataset: SALES_ORDERS, sheet: 'Zeroed by BU',
      tall: true,
      where: function () { return [jamesSpanSQL(jamesPeriod(ZEROED_CARD).ty, ZEROED_CARD.dateColumn)].concat(ZEROED_CARD.where); },
      note: function () { return jamesPeriodText({ columns: [ZEROED_CARD.measure] }, jamesPeriod(ZEROED_CARD)); },
      emptyMsg: 'No zeroed warehouse lines in the last 7 days match the filters.',
      sums: ['`SSI EDI Quantity`', '`Sales Price` * `SSI EDI Quantity`'],
      columns: [
        { label: 'Customer Ordered QTY', fmt: 'count', value: function (s) { return s[0]; } },
        { label: 'Total $ ABC Zeroed Orders', fmt: 'money', value: function (s) { return s[1]; } }
      ],
      levels: [
        { name: 'Business Unit', noun: ['business unit', 'business units'], sheet: 'Zeroed by BU',
          group: [{ label: 'Business Unit', column: 'Business Unit' }], sort: { col: 0, dir: 1 } },
        { name: 'Program Name', noun: ['program name', 'program names'], sheet: 'Zeroed by Program',
          group: [{ label: 'Program Name', column: 'Program Name' }], sort: { col: 2, dir: -1 } },
        { name: 'Item', noun: ['item', 'items'], sheet: 'Zeroed by Item',
          group: [
            { label: 'ABC Item ID', column: 'ABC Item ID' },
            { label: 'Item Description', column: 'Item Description' },
            { label: 'Business Unit', column: 'Business Unit' },
            { label: 'Program Name', column: 'Program Name' },
            { label: 'Supplier Name', column: 'Supplier Name' }
          ],
          sums: ['`Ordered Quantity`', '`SSI EDI Quantity`', { agg: 'AVG', expr: '`Sales Price`' },
            '`Sales Price` * `SSI EDI Quantity`', { agg: 'MAX', expr: '`WH Current On Hand`' }],
          columns: [
            { label: 'Ordered Quantity', fmt: 'count', value: function (s) { return s[0]; } },
            { label: 'Customer Ordered QTY', fmt: 'count', value: function (s) { return s[1]; } },
            { label: 'Sales Price', fmt: 'money', noTotal: true, value: function (s) { return s[2]; } },
            { label: 'Total $ ABC Zeroed Orders', fmt: 'money', value: function (s) { return s[3]; } },
            { label: 'WH Current On Hand', fmt: 'count', value: function (s) { return s[4]; } }
          ],
          order: [0, 1, 5, 6, 7, 8, 9, 2, 3, 4],
          sort: { col: 8, dir: -1 } },
        { name: 'Item Details Last 7 Days', noun: ['line', 'lines'], hintNoun: 'order lines', sheet: 'Zeroed Item Details',
          hint: 'Order lines for item {path}.', detail: ZEROED_DETAIL, sort: { col: 17, dir: -1 } }
      ]
    } }] },
  fillrate: { cards: [], charts: [], tables: [], channel: false, tabs: false, filterList: FILL_RATE_FILTERS, filterDataset: SALES_ORDERS,
    slots: [{ title: 'MTD Warehouse Fill Rate % by Business Unit', path: {
      dataset: SALES_ORDERS, sheet: 'MTD WH Fill Rate by BU', where: FILL_RATE_WHERE,
      emptyMsg: 'No warehouse lines invoiced or canceled this month match the filters.',
      sums: ['`Invoiced Quantity`', '`Ordered Quantity`'],
      columns: [
        { label: 'Outbound Fill Rate %', fmt: 'pct', value: function (s) { return !s[1] || s[0] === null ? 0 : s[0] / s[1]; } },
        { label: 'Ordered Quantity', fmt: 'count', value: function (s) { return s[1]; } }
      ],
      levels: [
        { name: 'Business Unit', noun: ['business unit', 'business units'],
          group: [{ label: 'Business Unit', column: 'Business Unit' }], sort: { col: 0, dir: 1 } },
        { name: 'Program Name', noun: ['program', 'programs'], hintNoun: 'suppliers and items', sheet: 'Fill Rate by Program',
          emptyMsg: 'No lines for this business unit match the filters.',
          group: [{ label: 'Program Name', column: 'Program Name' }], sort: { col: 0, dir: 1 } },
        { name: 'Supplier', noun: ['item', 'items'], sheet: 'Fill Rate by Supplier',
          hint: 'Suppliers and items in {path}.', emptyMsg: 'No lines for this program match the filters.',
          group: [
            { label: 'Business Unit', column: 'Business Unit' },
            { label: 'Program Name', column: 'Program Name' },
            { label: 'Supplier Name', column: 'Supplier Name' },
            { label: 'ABC Item ID', column: 'ABC Item ID' },
            { label: 'Item Description', column: 'Item Description' }
          ],
          sort: { col: 5, dir: 1 } }
      ]
    } }] },
  distribution: { cards: DIST_CARDS, charts: DIST_CHARTS, tables: [], channel: false, tabs: false, filterList: DISTRIBUTION_FILTERS,
    cols: 3, slots: [{ title: 'Member + Supplier Movement', tabs: [
      { title: 'Member Movement', movement: { label: 'Member Movement', noun: 'members', sheet: 'Member Movement',
        groupBy: [{ column: 'Parent Member Name', width: '18%' }] } },
      { title: 'Supplier Movement', movement: { label: 'Supplier Movement', noun: 'suppliers', sheet: 'Supplier Movement',
        groupBy: [{ column: 'Item Primary Supplier Number', width: '8%' }, { column: 'Item Primary Supplier Name', width: '14%' }] } },
      { title: 'SKU Movement', movement: { label: 'SKU Movement', noun: 'SKUs', sheet: 'SKU Movement',
        groupBy: [{ column: 'ABC Item ID', width: '7%' }, { column: 'Item Description', width: '15%' }] } }
    ] }, { title: 'Invoice Details', toggle: true, tabs: [
      { title: 'YTD vs LY - Total Year', tables: [
        { title: 'YTD Invoices by Supplier', spec: { group: 'Item Primary Supplier Number', noun: 'rows', sheet: 'YTD Invoices by Supplier',
          where: "`Line Type` IN ('Forecast', 'Sales Invoice') AND " + MEMBERS_EXCLUDED + ' IN (0)', columns: [
          { key: 'name', label: 'Item Primary Supplier Name', column: 'Item Primary Supplier Name', agg: 'max', fmt: 'text', width: 220, stick: true },
          { key: 'dept', label: 'Department', column: 'Department', agg: 'group', fmt: 'text', width: 150 },
          { key: 'oc', label: 'Order Class', column: 'Order Class', agg: 'group', fmt: 'text', width: 110 }
        ] } },
        { title: 'YTD Invoices by SKU', spec: { group: 'ABC Item ID', noun: 'rows', sheet: 'YTD Invoices by SKU', metrics: 'sku', recent: true,
          where: "`Line Type` IN ('Forecast', 'Sales Invoice') AND " + MEMBERS_EXCLUDED + ' IN (0)', columns: [
          { key: 'desc', label: 'Item Description', column: 'Item Description', agg: 'max', fmt: 'text', width: 240, stick: true },
          { key: 'oc', label: 'Order Class', column: 'Order Class', agg: 'group', fmt: 'text', width: 110 },
          { key: 'rs', label: 'Replenishment Status', column: 'Replenishment Status', agg: 'max', fmt: 'text', width: 130 }
        ] } },
        { title: 'YTD Invoices by Member', spec: { group: 'Parent Member Name', groupWidth: 240, noun: 'rows', sheet: 'YTD Invoices by Member', metrics: 'member',
          where: "`Line Type` IN ('Forecast', 'Sales Invoice') AND " + MEMBERS_EXCLUDED + ' IN (0)', columns: [
          { key: 'oc', label: 'Order Class', column: 'Order Class', agg: 'group', fmt: 'text', width: 110 }
        ] } }] },
      { title: 'Monthly Sales - YoY', tables: [
        { title: 'Invoice Dollars by Month', grid: { group: 'Item Primary Supplier Number', noun: 'suppliers', sheet: 'Invoice Dollars by Month', from: 2020, to: 2028,
          where: "`Line Type` IN ('Forecast', 'Sales Invoice') AND " + MEMBERS_EXCLUDED + ' IN (0)', columns: [
          { key: 'name', label: 'Item Primary Supplier Name', column: 'Item Primary Supplier Name', agg: 'max' },
          { key: 'oc', label: 'Order Class', column: 'Order Class', agg: 'split' }
        ] } },
        { title: 'Invoice Dollars by Month - SKU', grid: { group: 'ABC Item ID', noun: 'SKUs', sheet: 'Invoice Dollars by Month - SKU', from: 2020, to: 2028,
          where: "`Line Type` IN ('Forecast', 'Sales Invoice') AND " + MEMBERS_EXCLUDED + ' IN (0)', columns: [
          { key: 'desc', label: 'Item Description', column: 'Item Description', agg: 'max' },
          { key: 'oc', label: 'Order Class', column: 'Order Class', agg: 'split' }
        ] } },
        { title: 'Invoice Dollars by Month - Member', grid: { group: 'Parent Member Name', noun: 'members', sheet: 'Invoice Dollars by Month - Member', from: 2020, to: 2028,
          where: "`Line Type` IN ('Forecast', 'Sales Invoice') AND " + MEMBERS_EXCLUDED + ' IN (0)', columns: [
          { key: 'oc', label: 'Order Class', column: 'Order Class', agg: 'split' }
        ] } }] },
      { title: 'YTD by Month', tables: [
        { title: 'Sales by Supplier - This Year by Month', grid: { group: 'Item Primary Supplier Number', noun: 'suppliers', sheet: 'Sales by Supplier - This Year',
          from: new Date().getFullYear(), to: new Date().getFullYear(),
          where: "`Line Type` IN ('Forecast', 'Sales Invoice') AND " + MEMBERS_EXCLUDED + ' IN (0)', columns: [
          { key: 'name', label: 'Item Primary Supplier Name', column: 'Item Primary Supplier Name', agg: 'max' },
          { key: 'dept', label: 'Department', column: 'Department', agg: 'group' },
          { key: 'cm', label: 'Item Category Manager', column: 'Item Category Manager', agg: 'group' },
          { key: 'oc', label: 'Order Class', column: 'Order Class', agg: 'split' }
        ] } },
        { title: 'Sales by SKU - This Year by Month', grid: { group: 'ABC Item ID', noun: 'SKUs', sheet: 'Sales by SKU - This Year',
          from: new Date().getFullYear(), to: new Date().getFullYear(),
          where: "`Line Type` IN ('Forecast', 'Sales Invoice') AND " + MEMBERS_EXCLUDED + ' IN (0)', columns: [
          { key: 'desc', label: 'Item Description', column: 'Item Description', agg: 'max' },
          { key: 'oc', label: 'Order Class', column: 'Order Class', agg: 'split' }
        ] } },
        { title: 'Sales by Member - This Year by Month', grid: { group: 'Parent Member Name', noun: 'members', sheet: 'Sales by Member - This Year',
          from: new Date().getFullYear(), to: new Date().getFullYear(),
          where: "`Line Type` IN ('Forecast', 'Sales Invoice') AND " + MEMBERS_EXCLUDED + ' IN (0)', columns: [
          { key: 'oc', label: 'Order Class', column: 'Order Class', agg: 'split' }
        ] } }] },
      { title: 'Rolling 52 Weeks', tables: [
        { title: 'R52 Invoices by Supplier', spec: { group: 'Item Primary Supplier Number', noun: 'rows', sheet: 'R52 Invoices by Supplier', period: 'r52', metrics: 'r52',
          where: "`Line Type` IN ('Forecast', 'Sales Invoice') AND " + MEMBERS_EXCLUDED + ' IN (0)', columns: [
          { key: 'name', label: 'Item Primary Supplier Name', column: 'Item Primary Supplier Name', agg: 'max', fmt: 'text', width: 220, stick: true },
          { key: 'dept', label: 'Department', column: 'Department', agg: 'group', fmt: 'text', width: 150 },
          { key: 'cm', label: 'Item Category Manager', column: 'Item Category Manager', agg: 'group', fmt: 'text', width: 160 },
          { key: 'oc', label: 'Order Class', column: 'Order Class', agg: 'group', fmt: 'text', width: 110 }
        ] } },
        { title: 'R52 Invoices by SKU', spec: { group: 'ABC Item ID', noun: 'rows', sheet: 'R52 Invoices by SKU', period: 'r52', metrics: 'r52',
          where: "`Line Type` IN ('Forecast', 'Sales Invoice') AND " + MEMBERS_EXCLUDED + ' IN (0)', columns: [
          { key: 'sup', label: 'Supplier Name', column: 'Supplier Name', agg: 'max', fmt: 'text', width: 200 },
          { key: 'brand', label: 'Brand Name', column: 'Brand Name', agg: 'max', fmt: 'text', width: 150 },
          { key: 'desc', label: 'Item Description', column: 'Item Description', agg: 'max', fmt: 'text', width: 240 },
          { key: 'oc', label: 'Order Class', column: 'Order Class', agg: 'group', fmt: 'text', width: 110 }
        ] } },
        { title: 'R52 Invoices by Member', spec: { group: 'Parent Member Name', groupWidth: 240, noun: 'rows', sheet: 'R52 Invoices by Member', period: 'r52', metrics: 'r52',
          where: "`Line Type` IN ('Forecast', 'Sales Invoice') AND " + MEMBERS_EXCLUDED + ' IN (0)', columns: [] } }] }
    ] }] }
};
(function () {
  var slots = VIEWS.compliance.slots;
  var find = function (title) { return slots.filter(function (s) { return s.title === title; })[0]; };
  var data = find('Supplier Data').list.columns;
  var pick = function (label) {
    var c = data.filter(function (x) { return x.label === label; })[0], o = {};
    if (!c) throw new Error('Supplier Data has no column "' + label + '"');
    Object.keys(c).forEach(function (k) { if (k !== 'view' && k !== 'band') o[k] = c[k]; });
    o.stick = ['Review for Archive', 'Supplier Number', 'Supplier Name'].indexOf(label) !== -1;
    return o;
  };
  var shows = { 26: ['RF', 'HD', 'VS', 'RW', 'TE'], 25: ['AF', 'RF', 'HD', 'VS', 'RW', 'TE'],
    24: ['AF', 'RF', 'VS', 'HD', 'RW', 'TE'], 23: ['AF', 'RF', 'HD', 'RW', 'TE'], 22: ['AF', 'RF', 'HD', 'RW', 'TE'] };
  var showCols = [26, 25, 24, 23, 22].reduce(function (out, yy) {
    return out.concat(shows[yy].map(function (code) { return { label: code + '_' + yy, column: code + '_' + yy, fmt: 'flag', width: 62, band: 'Shows 20' + yy }; }));
  }, []);
  var groups = [
    [null, ['Supplier Number', 'Supplier Name', 'Review for Archive']],
    ['Supplier Profile', ['Supplier Status', 'Supplier Created Date', 'Last Status Change Date', 'Category Manager',
      'Primary Department', 'ABC Sales Channel', 'Has Active Items in Distribution Channel']],
    ['Compliance', ['Price List Status', 'Price List End Date', 'COI Status', 'COI End Date']],
    ['Central Bill $', ['CB $ YTD', 'CB $ CY25', 'CB $ CY24', 'CB $ CY23']],
    ['Parent Members', ['Member Count YTD', 'Member Count 2024', 'Member Count 2023']],
    ['Balances', ['Supplier Balance', 'Customer Balance']],
    ['Rep Agency & Contacts', ['Sales Rep Agency', 'Rep Agency Supplier Count', 'Email Distribution List']],
    ['Shows', ['Show Attendance']]
  ];
  var cols = groups.reduce(function (out, g) {
    return out.concat(g[1].map(function (label) { var o = pick(label); if (g[0]) o.band = g[0]; return o; }));
  }, []);
  find('Archived/Discontinued Suppliers List').moreLists[0] = {
    title: 'Archived & Discontinued Suppliers Previous Sales / Show Attendance', sheet: 'Archived-Disc Sales & Shows',
    group: 'Supplier Number', noun: 'suppliers', sort: { col: 1, desc: false },
    where: ["`Line Type` IN ('Central Bill', 'Supplier Compliance')", "`Supplier Status` IN ('Archived', 'Discontinued')"],
    columns: cols.concat(showCols)
  };
})();
function currentView() { return VIEWS[REPORTS[state.page].view] || VIEWS.summary; }

var PAIRS = {
  budget: { title: 'Budget', stem: true },
  surplus: { title: 'Surplus', stem: true }
};
function pairMembers(key) { return REPORTS.map(function (r, i) { return i; }).filter(function (i) { return REPORTS[i].pair === key; }); }
function pairBarHTML() {
  var r = REPORTS[state.page], key = r && r.pair;
  if (!key) return '';
  return '<span class="pairbar__label">' + esc(PAIRS[key].title) + '</span><div class="seg pairbar__seg" role="group" aria-label="' + esc(PAIRS[key].title) + ' reports">' +
    pairMembers(key).map(function (i) {
      var on = i === state.page;
      return '<button type="button" data-pair-open="' + i + '" aria-pressed="' + on + '"' + (on ? ' class="is-active"' : '') + '>' + esc(REPORTS[i].title) + '</button>';
    }).join('') + '</div>';
}

var CHART_SERIES = [
  { key: 'y0', label: 'Year to Date',          type: 'bar',  color: '#14284b' },
  { key: 'y1', label: '1 year ago',            type: 'bar',  color: '#3567a8' },
  { key: 'y2', label: '2 years ago',           type: 'bar',  color: '#8fb0d8' },
  { key: 'v1', label: 'Variance - 1 year ago', type: 'line', color: '#e31e24' },
  { key: 'v2', label: 'Variance - 2 years ago', type: 'line', color: '#8a3ffc', dash: true }
];

var REPORTS = [
  {
    title: 'Executive Report',
    category: 'sales',
    icon: 'chart',
    view: 'executive',
    pulse: 'executive',
    bullets: ['See daily sales vs. budget', 'Spot business units missing budget', 'Catch fill rate & zeroed orders', 'Track inventory & YTD budget pace'],
    datasets: ['DailySalesRecap', 'salesorders', 'monthlyinventory', 'surplusinvent'],
    summary: 'Daily sales and margin vs. budget, operations, inventory and year-to-date progress to budget.',
    points: [
      '**Sales and margin vs. budget** by day and order class, and by business unit for the month and year.',
      '**Fill rate, zeroed and past-due orders**, and days behind at the main DC.',
      '**Inventory value** by month and today, and **YTD sales vs. budget** as a gauge and by month.'
    ],
    kpi: { label: 'Sales vs budget MTD', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  },
  {
    title: 'Commercialization Summary',
    category: 'sales',
    icon: 'chart',
    view: 'summary',
    pulse: 'summary',
    bullets: ['Compare YTD to last 2 years', 'Rank top suppliers & members', 'See who is gaining or slipping', 'Break down sales by channel'],
    datasets: ['CrossFunctional'],
    summary: 'Revenue vs. plan and prior year.',
    points: [
      'Revenue **4.2% ahead of plan** YTD.',
      'Q3 growth driven by **repeat orders**.',
      '**Two regions** below October plan.'
    ],
    kpi: { label: 'YTD vs plan', value: '+4.2%', change: '1.1 pts', up: true },
    trend: [42, 45, 44, 48, 51, 50, 54, 57, 56, 60, 63],
    cadence: 'Weekly', owner: 'Sales Ops', updated: 'Oct 28, 2026', link: ''
  },
  {
    title: 'Central Billing',
    category: 'sales',
    icon: 'bill',
    view: 'central',
    pulse: 'central',
    bullets: ['Isolate Central Bill performance', 'Compare YTD to last year', 'Rank Central Bill suppliers & members', 'Monthly & rolling 52-week trends'],
    datasets: ['CrossFunctional'],
    summary: 'Commercialization Summary for Central Bill lines only.',
    points: [
      '**Central Bill** lines only.',
      'Invoices, members, **rankings** and channel.',
      'Compared with the **same period last year**.'
    ],
    kpi: { label: 'Central Bill YTD', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  },
  {
    title: 'Sales & Inventory',
    category: 'inventory',
    icon: 'box',
    page: 'SalesInventory/index.html',
    pulse: 'salesinv',
    bullets: ['Every item\'s sales, stock & POs', 'Compare on hand to forecast', 'See incoming PO units', 'Check cost, price & supplier'],
    datasets: ['CrossFunctional'],
    summary: 'Item sales, forecast, on hand and open POs in one table.',
    points: [
      'One row per **item**, with cost, price and supplier.',
      '**Sales, forecast and PO units** by month.',
      'Opens on **Warehouse** order class.'
    ],
    kpi: { label: 'Warehouse units vs LY', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  },
  {
    title: 'Distribution',
    category: 'sales',
    icon: 'truck',
    view: 'distribution',
    pulse: 'distribution',
    bullets: ['Compare invoices & margin to LY', 'See which members are gaining', 'Track supplier & SKU rank moves', 'Drill invoices by month & 52 weeks'],
    datasets: ['CrossFunctional'],
    summary: 'Invoices, units, margin and forecast vs. last year, with movement and invoice detail tables.',
    points: [
      '**Invoices, units, members and margin** YTD vs. last year.',
      '**Member, supplier and SKU movement** by rank.',
      'Invoice details: **YTD, monthly and rolling 52 weeks**.'
    ],
    kpi: { label: 'Invoiced YTD vs LY', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  },
  {
    title: 'Open Sales Orders',
    category: 'orders',
    icon: 'bill',
    view: 'opensales',
    pulse: 'opensales',
    bullets: ['See what is still to ship', 'Open $ by business unit', 'Month-by-month calendar view', 'Pick any year to review'],
    datasets: ['DailySalesRecap'],
    summary: 'Open sales by business unit and month, as a calendar.',
    points: [
      '**Open sales** by business unit and month.',
      '**Calendar** of the 12 months, January to December.',
      'From the **Daily Sales Recap** data.'
    ],
    kpi: { label: 'TBD', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  },
  {
    title: 'Supplier Compliance',
    category: 'suppliers',
    icon: 'badge',
    view: 'compliance',
    pulse: 'compliance',
    bullets: ['Find non-compliant suppliers fast', 'Catch expiring price lists & COIs', 'Chase stalled supplier setups', 'Flag suppliers to archive'],
    datasets: ['CrossFunctional'],
    summary: 'Supplier file compliance, expiring price lists and COIs, pending setup and archive review.',
    points: [
      '**Compliance status** by category manager: files, price lists and COIs.',
      '**Expired or expiring** paperwork, and suppliers to **review for archive**.',
      '**Pending supplier** progress and suppliers **pending over 6 months**.'
    ],
    kpi: { label: 'Suppliers fully compliant', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  },
  {
    title: 'Supplier Scorecard',
    category: 'suppliers',
    icon: 'check',
    view: 'scorecard',
    pulse: 'scorecard',
    bullets: ['Rank suppliers by fill rate', 'See late POs & invoices', 'Check EDI compliance', 'Weight what matters to you'],
    datasets: ['purchaseordersprod'],
    summary: 'Purchase orders by supplier: dollars, fill rate, delivery and invoice timing, and EDI compliance.',
    points: [
      '**Fill rate** and **purchase vs. invoiced** dollars and quantities.',
      'POs and invoices **early, on time or late**, with grace days for import and domestic.',
      '**Rank suppliers your way**: weight each factor from 1 to 20.'
    ],
    kpi: { label: 'Fill rate', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  },
  {
    title: 'Frankenstein Report',
    category: 'suppliers',
    icon: 'grid',
    view: 'frankenstein',
    pulse: 'frankenstein',
    bullets: ['Every supplier on one page', 'Sales vs. LY back to 2020', 'Compare terms & allowances', 'One-page Committee Reports'],
    datasets: ['supplierdataprod'],
    summary: 'Every supplier on one page: Central Bill and Distribution sales, members, terms and allowances.',
    points: [
      '**Central Bill and Distribution** dollars and members, year to date vs. last year and each year back to 2020.',
      '**Terms and allowances**: payment and freight terms, CBA, co-op, defective, rebates and new store.',
      '**Committee Report**: a one-page summary table for each supplier you pick.'
    ],
    kpi: { label: 'CB dollars YTD vs LY', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  },
  {
    title: 'Forecast',
    category: 'plan',
    icon: 'chart',
    view: 'forecast',
    pulse: 'forecast',
    bullets: ['Track pace to forecast', 'Find the biggest forecast misses', 'Review past months\' accuracy', 'Preview the next 12 months'],
    datasets: ['CrossFunctional'],
    summary: 'Invoiced units vs. forecast: progress this year, the biggest variances, and month-by-month detail past and upcoming.',
    points: [
      '**Progress to forecast** year to date, with invoiced vs. forecast **by month**.',
      '**Member, supplier and SKU** variance to forecast, largest first.',
      '**Past performance** by month and the **next 12 months** of forecast.'
    ],
    kpi: { label: 'Invoiced vs forecast YTD', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  },
  {
    title: 'Commercialization Budget',
    category: 'plan',
    icon: 'percent',
    view: 'budget',
    pair: 'budget',
    pulse: 'budget',
    bullets: ['See monthly wins & misses vs. budget', 'Compare margin $ & % to plan', 'Track open orders each month', 'Drill open sales by program'],
    datasets: ['salesrecapcategorybudget'],
    summary: 'Sales and margin vs. budget and last year by month, with open orders by business unit and program.',
    points: [
      '**Revenue, margin $ and margin %** by month: this year vs. budget and last year, with variances in $ and %.',
      '**Open Order $** each month, on the chart and in the Month-by-Month table.',
      '**Open sales by business unit**, drilling down to each program, month by month.'
    ],
    kpi: { label: 'Sales vs budget YTD', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  },
  {
    title: 'A&F Private Brand Commercialization Budget',
    category: 'plan',
    icon: 'tag',
    view: 'afbudget',
    pair: 'budget',
    pulse: 'afbudget',
    bullets: ['A&F sales vs. budget & LY', 'Track A&F margin vs. plan', 'See private brand open orders', 'Drill brand to class to subclass'],
    datasets: ['salesrecapcategorybudget'],
    summary: 'Apparel & Footwear sales and margin vs. budget and last year, with private brand open orders by brand, class and subclass.',
    points: [
      '**Apparel & Footwear revenue, margin $ and margin %** by month vs. budget and last year.',
      '**Filter by** brand, class, subclass, supplier, order class and month.',
      '**Private brand open sales** this year, drilling from brand to class to subclass.'
    ],
    kpi: { label: 'A&F sales vs budget YTD', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  },
  {
    title: 'Business Unit Month-to-Month',
    category: 'sales',
    icon: 'repeat',
    page: 'Seasonality/index.html',
    pulse: 'bumonth',
    bullets: ['Spot peak & slow months', 'Plan buys around seasonality', 'Compare programs month to month', 'Drill to members & items'],
    datasets: ['DailySalesRecap'],
    summary: 'Invoiced units or sales $ by month for each business unit, colored to show its high and low months.',
    points: [
      'A tab per **business unit** (opens on Sporting Goods), with **every program** by month and quarter.',
      '**Member detail** by month, and a **member name** filter across the report.',
      '**Item detail** by month, filtered by program and ABC Item ID.',
      'Switch **units or sales $** and **all or private brands**; last 365 days by default.'
    ],
    kpi: { label: 'A&F units, last 12 months vs prior', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  },
  {
    title: 'Surplus Recap',
    category: 'inventory',
    icon: 'box',
    page: 'Surplus/index.html',
    pair: 'surplus',
    pulse: 'surplus',
    bullets: ['Size up surplus $ by bucket', 'Track Dead Stock $ exposure', 'Find programs holding surplus', 'Drill down to each item'],
    datasets: ['surplusinvent'],
    summary: 'Surplus inventory dollars by bucket, down to each item.',
    points: [
      '**Transitioning, Active/Overstock, New Discontinued and Dead Stock $**.',
      '**Drill table**: business unit, program, item, item details.',
      'Tiles for the four **Surplus reports**.'
    ],
    kpi: { label: 'Dead Stock $', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  },
  {
    title: 'Surplus Reports',
    category: 'inventory',
    icon: 'box',
    page: 'Surplus/index.html',
    pair: 'surplus',
    sublinks: 'SURPLUS_REPORTS',
    datasets: ['surplusinvent', 'DailySalesRecap', 'obsoletecloseoutrecap', 'obsoleteinvent', 'surplus2026membertracking'],
    summary: 'Go straight to one of the four Surplus reports.',
    points: ['**Potential Upcoming Dead Stock** and **Surplus Sales History**', '**Hodge Podge Recap**', '**Current Year Surplus Tracker**'],
    kpi: { label: 'TBD', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  },
  {
    title: 'Item Details',
    category: 'inventory',
    icon: 'tag',
    page: 'itemdetails/index.html',
    pulse: 'itemdetails',
    bullets: ['Any item\'s full picture', 'See which members buy it', '24-month sales trend & rank', 'Check pricing & on hand'],
    datasets: ['DailySalesRecap'],
    summary: 'One item at a glance: sales, buyers, pricing and inventory.',
    points: [
      '**Sales** by order class, 24-month trend and rank.',
      '**Members and stores** buying it.',
      '**Pricing, inventory and ordering**.'
    ],
    kpi: { label: 'Items sold, last 52 wks vs prior', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  },
  {
    title: 'MTD Warehouse Fill Rate % by Business Unit',
    category: 'orders',
    icon: 'percent',
    view: 'fillrate',
    pulse: 'fillrate',
    bullets: ['Spot business units & programs with low fill rate', 'Pinpoint problem suppliers & items', 'Warehouse, month to date', 'Filter by item or supplier'],
    datasets: ['salesorders'],
    summary: 'Warehouse outbound fill rate % this month, by business unit and program, down to each supplier and item.',
    points: [
      '**Outbound fill rate % and ordered quantity** by business unit, month to date.',
      'Click a business unit for its **programs**, then a program for its **suppliers and items**, lowest fill rate first.',
      'Filter by **ABC Item ID** and **Supplier Name**.'
    ],
    kpi: { label: 'Warehouse fill rate MTD', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  },
  {
    title: 'Member Ordered $ Zeroed by ABC by Business Unit',
    category: 'orders',
    icon: 'bill',
    view: 'zeroed',
    status: 'In progress',
    bullets: ['Catch orders zeroed by ABC', 'Compare business units', 'Covers the last 7 days', 'Drill to each order line'],
    datasets: ['salesorders'],
    summary: 'Member ordered dollars zeroed by ABC, by business unit.',
    points: [
      '**Member ordered $ zeroed** by ABC.',
      'By **business unit**.',
      'Being built: the report is not set up yet.'
    ],
    kpi: { label: 'TBD', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  },
  {
    title: 'Purchase Order Log',
    category: 'orders',
    icon: 'bill',
    page: 'purchaseorderlog/index.html',
    bullets: ['Every PO line in one log', 'Track order & line status', 'Compare ordered, received & invoiced', 'Filter by date, supplier & item'],
    datasets: ['purchaseordersprod'],
    summary: 'Every purchase order line: status, quantities, dollars, dates, member and shipping details.',
    points: [
      'One row per **PO line**, opening on **Warehouse** order class.',
      '**Ordered, received and invoiced** quantities and dollars, with receipt variance.',
      'Filter by **order or invoice date**, PO, supplier, item, program and status.'
    ],
    kpi: { label: 'TBD', value: 'TBD', change: 'n/a', up: true },
    trend: [1, 1, 1, 1, 1, 1, 1, 1],
    cadence: 'TBD', owner: 'TBD', updated: '', link: ''
  }
];

var C_NAVY = '#14284b', C_RED = '#e31e24', C_SKY = '#c3e3eb', C_CHAR = '#36393d', C_WHITE = '#ffffff';

function star(cx, cy, r, fill, stroke) {
  var pts = [];
  for (var k = 0; k < 10; k++) {
    var rad = k % 2 ? r * 0.45 : r, a = Math.PI / 5 * k - Math.PI / 2;
    pts.push((cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a)).toFixed(1));
  }
  return '<polygon points="' + pts.join(' ') + '" fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="1.5"' : '') + '/>';
}

var EMBLEMS = {
  chart:
    '<path d="M8 53h48" stroke="' + C_CHAR + '" stroke-width="2.5" stroke-linecap="round"/>' +
    '<rect x="11" y="42" width="8" height="10" rx="2" fill="' + C_SKY + '" stroke="' + C_NAVY + '" stroke-width="2"/>' +
    '<rect x="23" y="35" width="8" height="17" rx="2" fill="' + C_NAVY + '" fill-opacity=".55"/>' +
    '<rect x="35" y="28" width="8" height="24" rx="2" fill="' + C_NAVY + '" fill-opacity=".8"/>' +
    '<rect x="47" y="20" width="8" height="32" rx="2" fill="' + C_NAVY + '"/>' +
    '<path d="M9 33l12-9 8 5 18-17" fill="none" stroke="' + C_RED + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M40 9h11v11z" fill="' + C_RED + '" stroke="' + C_RED + '" stroke-width="2" stroke-linejoin="round"/>',

  bill:
    '<rect x="10" y="14" width="30" height="40" rx="3" fill="' + C_SKY + '" stroke="' + C_NAVY + '" stroke-width="2"/>' +
    '<rect x="18" y="8" width="30" height="42" rx="3" fill="' + C_WHITE + '" stroke="' + C_NAVY + '" stroke-width="3"/>' +
    '<rect x="18" y="8" width="30" height="9" rx="3" fill="' + C_NAVY + '"/>' +
    '<path d="M24 24h18M24 31h18M24 38h10" stroke="' + C_NAVY + '" stroke-width="2.5" stroke-linecap="round"/>' +
    '<circle cx="47" cy="47" r="10" fill="' + C_RED + '" stroke="' + C_WHITE + '" stroke-width="2.5"/>' +
    '<text x="47" y="52" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="800" fill="' + C_WHITE + '">$</text>',

  percent:
    '<path d="M29 35L47 35A18 18 0 1 1 29 17Z" fill="' + C_NAVY + '"/>' +
    '<circle cx="29" cy="35" r="7" fill="' + C_WHITE + '"/>' +
    '<path d="M35 29L35 11A18 18 0 0 1 53 29Z" fill="' + C_RED + '"/>' +
    '<text x="29" y="39" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="800" fill="' + C_NAVY + '">%</text>' +
    '<path d="M10 56h44" stroke="' + C_SKY + '" stroke-width="3" stroke-linecap="round"/>',

  tag:
    '<path d="M10 12C14 8 20 8 22 14" fill="none" stroke="' + C_RED + '" stroke-width="2.5" stroke-linecap="round"/>' +
    '<path d="M16 16h20l18 18-20 20-18-18z" fill="' + C_NAVY + '" stroke="' + C_NAVY + '" stroke-width="4" stroke-linejoin="round"/>' +
    '<circle cx="24" cy="24" r="3.5" fill="' + C_WHITE + '"/>' +
    '<text x="36" y="42" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="17" font-weight="800" fill="' + C_WHITE + '" transform="rotate(-45 36 36)">$</text>' +
    '<circle cx="50" cy="50" r="7" fill="' + C_RED + '" stroke="' + C_WHITE + '" stroke-width="2"/>' +
    '<path d="M47 50l2 2 4-4" fill="none" stroke="' + C_WHITE + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',

  truck:
    '<path d="M2 26h6M0 33h8M3 40h5" stroke="' + C_SKY + '" stroke-width="2.5" stroke-linecap="round"/>' +
    '<rect x="10" y="18" width="30" height="25" rx="3" fill="' + C_NAVY + '"/>' +
    '<path d="M40 25h10l8 10v8H40z" fill="' + C_RED + '" stroke="' + C_RED + '" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M43 28h6l5 6H43z" fill="' + C_WHITE + '"/>' +
    '<circle cx="25" cy="30.5" r="7" fill="' + C_SKY + '"/>' +
    '<text x="25" y="35" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="12" font-weight="800" fill="' + C_NAVY + '">$</text>' +
    '<circle cx="19" cy="46" r="6" fill="' + C_CHAR + '" stroke="' + C_WHITE + '" stroke-width="2.5"/>' +
    '<circle cx="48" cy="46" r="6" fill="' + C_CHAR + '" stroke="' + C_WHITE + '" stroke-width="2.5"/>' +
    '<path d="M8 55h50" stroke="' + C_SKY + '" stroke-width="3" stroke-linecap="round"/>',

  grid:
    '<rect x="8" y="8" width="28" height="28" rx="4" fill="' + C_NAVY + '"/>' +
    '<rect x="39" y="8" width="17" height="15" rx="4" fill="' + C_RED + '"/>' +
    '<rect x="39" y="26" width="17" height="10" rx="3" fill="' + C_SKY + '" stroke="' + C_NAVY + '" stroke-width="2"/>' +
    '<rect x="8" y="39" width="17" height="17" rx="4" fill="' + C_CHAR + '"/>' +
    '<rect x="28" y="39" width="28" height="17" rx="4" fill="' + C_NAVY + '" fill-opacity=".45"/>' +
    '<path d="M14 28l6-6 4 3 6-8" fill="none" stroke="' + C_WHITE + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',

  map:
    '<path d="M6 22l14-6 14 6 14-6v32l-14 6-14-6-14 6z" fill="' + C_SKY + '" stroke="' + C_NAVY + '" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<path d="M20 16v32M34 22v32" stroke="' + C_NAVY + '" stroke-width="2"/>' +
    '<path d="M10 46c6-10 12-4 18-10s8-2 12-2" fill="none" stroke="' + C_NAVY + '" stroke-width="2.5" stroke-dasharray="3 3" stroke-linecap="round"/>' +
    '<path d="M46 4c-7 0-12 5-12 11 0 9 12 19 12 19s12-10 12-19c0-6-5-11-12-11z" fill="' + C_RED + '"/>' +
    '<circle cx="46" cy="15" r="4.5" fill="' + C_WHITE + '"/>',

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

  repeat:
    '<path d="M47.6 23A18 18 0 1 0 49.4 36.7" fill="none" stroke="' + C_NAVY + '" stroke-width="4.5" stroke-linecap="round"/>' +
    '<path d="M44 38.5l6-10 6 9z" fill="' + C_NAVY + '" stroke="' + C_NAVY + '" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M32 44c-11-7-13-14-8-18 4-3 7-1 8 2 1-3 4-5 8-2 5 4 3 11-8 18z" fill="' + C_RED + '"/>' +
    '<circle cx="12" cy="52" r="3" fill="' + C_SKY + '"/><circle cx="54" cy="12" r="2.5" fill="' + C_SKY + '"/>',

  badge:
    '<rect x="13" y="11" width="38" height="47" rx="5" fill="' + C_WHITE + '" stroke="' + C_NAVY + '" stroke-width="3"/>' +
    '<rect x="23" y="6" width="18" height="9" rx="3" fill="' + C_NAVY + '"/>' +
    star(22, 26, 5, C_RED) + '<path d="M30 26h14" stroke="' + C_NAVY + '" stroke-width="3" stroke-linecap="round"/>' +
    star(22, 37, 5, C_RED) + '<path d="M30 37h10" stroke="' + C_NAVY + '" stroke-width="3" stroke-linecap="round"/>' +
    star(22, 48, 5, C_SKY, C_NAVY) + '<path d="M30 48h6" stroke="' + C_NAVY + '" stroke-width="3" stroke-linecap="round" stroke-opacity=".4"/>',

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

  check:
    '<path d="M10 44A22 22 0 0 1 54 44" fill="none" stroke="' + C_SKY + '" stroke-width="8" stroke-linecap="round"/>' +
    '<path d="M10 44A22 22 0 0 1 51.6 34" fill="none" stroke="' + C_NAVY + '" stroke-width="8" stroke-linecap="round"/>' +
    '<path d="M32 44L47 30" stroke="' + C_RED + '" stroke-width="4" stroke-linecap="round"/>' +
    '<circle cx="32" cy="44" r="5.5" fill="' + C_RED + '" stroke="' + C_WHITE + '" stroke-width="2"/>' +
    '<rect x="20" y="51" width="24" height="7" rx="3.5" fill="' + C_NAVY + '"/>' +
    '<path d="M27 54.5l3 2 6-4" fill="none" stroke="' + C_WHITE + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',

  rocket:
    '<g transform="rotate(40 32 32)">' +
      '<path d="M27 44q5 16 10 0z" fill="' + C_RED + '"/>' +
      '<path d="M29 44q3 8 6 0z" fill="' + C_SKY + '"/>' +
      '<path d="M32 4c9 8 11 21 9 38H23c-2-17 0-30 9-38z" fill="' + C_NAVY + '"/>' +
      '<circle cx="32" cy="21" r="5" fill="' + C_SKY + '" stroke="' + C_WHITE + '" stroke-width="2"/>' +
      '<path d="M23 31l-8 12h9zM41 31l8 12h-9z" fill="' + C_RED + '"/>' +
    '</g>' +
    '<circle cx="10" cy="14" r="2" fill="' + C_NAVY + '" fill-opacity=".5"/>' +
    '<circle cx="18" cy="6" r="1.5" fill="' + C_RED + '"/>' +
    '<circle cx="54" cy="44" r="2" fill="' + C_NAVY + '" fill-opacity=".5"/>',

  megaphone:
    '<path d="M18 39l4 13h6l-3-13z" fill="' + C_CHAR + '"/>' +
    '<path d="M10 25h9l22-12v38L19 39h-9z" fill="' + C_NAVY + '" stroke="' + C_NAVY + '" stroke-width="3" stroke-linejoin="round"/>' +
    '<rect x="7" y="25" width="6" height="14" rx="2" fill="' + C_RED + '"/>' +
    '<path d="M47 24q5 8 0 16M52 19q9 13 0 26" fill="none" stroke="' + C_RED + '" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="52" cy="10" r="7" fill="' + C_RED + '" stroke="' + C_WHITE + '" stroke-width="2"/>' +
    '<text x="52" y="14" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="800" fill="' + C_WHITE + '">$</text>'
};

function emblem(name, cls) {
  return '<span class="emblem ' + (cls || '') + '"><svg viewBox="0 0 64 64" aria-hidden="true" class="emblem__art">' + (EMBLEMS[name] || EMBLEMS.chart) + '</svg></span>';
}
var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

var state = { category: 'all', query: '', view: 'grid', openIndex: -1, lastFocus: null, filters: {}, page: -1, pageLoad: 0 };

var els = {
  grid: document.getElementById('grid'),
  chips: document.getElementById('chips'),
  search: document.getElementById('search'),
  count: document.getElementById('resultCount'),
  empty: document.getElementById('empty'),
  overlay: document.getElementById('overlay'),
  dialog: document.getElementById('dialog'),
  dlgBody: document.getElementById('dlgBody')
};

function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function rich(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); }
function plain(s) { return String(s).replace(/\*\*/g, ''); }
function pad(n) { return n < 10 ? '0' + n : String(n); }

function sparkline(values, opts) {
  var w = 120, h = 40, p = 3;
  var min = Math.min.apply(null, values), max = Math.max.apply(null, values);
  var range = max - min || 1;
  var pts = values.map(function (v, i) {
    return [p + (i * (w - p * 2)) / (values.length - 1), h - p - ((v - min) / range) * (h - p * 2)];
  });
  var line = pts.map(function (pt, i) { return (i ? 'L' : 'M') + pt[0].toFixed(1) + ' ' + pt[1].toFixed(1); }).join(' ');
  var area = line + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + h + ' L' + pts[0][0].toFixed(1) + ' ' + h + ' Z';
  var last = pts[pts.length - 1];
  var id = 'g' + Math.random().toString(36).slice(2, 8);
  return (
    '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="' + opts.fill + '" stop-opacity=".55"/>' +
        '<stop offset="1" stop-color="' + opts.fill + '" stop-opacity="0"/>' +
      '</linearGradient></defs>' +
      '<path d="' + area + '" fill="url(#' + id + ')" stroke="none"/>' +
      '<path class="line" d="' + line + '" stroke="' + opts.stroke + '" vector-effect="non-scaling-stroke"/>' +
      '<circle cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="3" fill="#e31e24" stroke="none"/>' +
    '</svg>'
  );
}

function trendBadge(kpi) {
  var good = kpi.good === undefined ? kpi.up : kpi.good;
  return '<span class="trend trend--' + (good ? 'up' : 'down') + '">' + (kpi.up ? '&#9650;' : '&#9660;') + ' ' + esc(kpi.change) + '</span>';
}

var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.3L12 17.1l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z"/></svg>';
var COPY = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>';

var RENAMED_REPORTS = { 'Surplus': 'Surplus Recap' };
function savedIndex(v) {
  if (typeof v === 'number') return REPORTS[v + 1] ? v + 1 : -1;
  if (RENAMED_REPORTS[v]) v = RENAMED_REPORTS[v];
  for (var i = 0; i < REPORTS.length; i++) if (REPORTS[i].title === v) return i;
  return -1;
}

var PIN_KEY = 'ms-commercialization-pins';
var pins = loadPins();

function loadPins() {
  try {
    var saved = JSON.parse(localStorage.getItem(PIN_KEY) || '[]');
    return Array.isArray(saved) ? saved.map(savedIndex).filter(function (n) { return n !== -1; }) : [];
  } catch (err) { return []; }
}
function isPinned(i) { return pins.indexOf(i) !== -1; }
function togglePin(i) {
  if (isPinned(i)) pins.splice(pins.indexOf(i), 1);
  else pins.push(i);
  try { localStorage.setItem(PIN_KEY, JSON.stringify(pins.map(function (n) { return REPORTS[n].title; }))); } catch (err) {  }
  toast(isPinned(i) ? 'Pinned ' + REPORTS[i].title : 'Unpinned ' + REPORTS[i].title);
  renderChips();
  render();
  if (state.openIndex === i) openReport(i);
}

var RECENT_KEY = 'ms-commercialization-recent';
var RECENT_MAX = 3;
var recent = loadRecent();

function loadRecent() {
  try {
    var saved = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    if (!Array.isArray(saved)) return [];
    return saved.map(function (x) { return x && x.t ? { i: savedIndex('r' in x ? x.r : x.i), t: x.t } : null; })
      .filter(function (x) { return x && x.i !== -1; }).slice(0, RECENT_MAX);
  } catch (err) { return []; }
}
function saveRecent() {
  var out = recent.map(function (x) { return { r: REPORTS[x.i].title, t: x.t }; });
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(out)); } catch (err) {  }
}
function recordView(i) {
  recent = recent.filter(function (x) { return x.i !== i; });
  recent.unshift({ i: i, t: Date.now() });
  recent = recent.slice(0, RECENT_MAX);
  saveRecent();
  renderRecent();
}
function timeAgo(t) {
  var m = Math.floor((Date.now() - t) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return m + 'm ago';
  var h = Math.floor(m / 60);
  if (h < 24) return h + 'h ago';
  var d = Math.floor(h / 24);
  return d === 1 ? 'yesterday' : d + 'd ago';
}
function renderRecent() {
  var list = document.getElementById('recentList');
  document.getElementById('recentClear').hidden = recent.length === 0;
  if (!recent.length) {
    list.innerHTML = '<p class="recent__empty">Reports you open will show up here. Press a number key, such as <kbd>3</kbd>, to open one.</p>';
    return;
  }
  list.innerHTML = recent.map(function (x) {
    var r = REPORTS[x.i];
    return '<button type="button" class="recent__item" data-index="' + x.i + '">' +
      emblem(r.icon, 'emblem--mini') +
      '<span class="recent__text"><span class="recent__name">' + esc(r.title) + '</span>' +
      '<span class="recent__meta">' + pad(x.i + 1) + ' · ' + esc(CATEGORIES[r.category]) + '</span></span>' +
      '<span class="recent__time">' + timeAgo(x.t) + '</span>' +
    '</button>';
  }).join('');
}

function reportText(i) {
  var r = REPORTS[i], d = r.pulse ? pulseData[r.pulse] : null;
  if (d && typeof d === 'object' && !d.empty) {
    return ['Report ' + pad(i + 1) + ': ' + r.title, r.summary, '', 'Live' + (d.asOf ? ', through ' + dayLabel(d.asOf, true) : '') + ':',
      d.stats.map(function (s) { return '- ' + s.label + ': ' + s.value + (s.change ? ' (' + (s.change.up ? '+' : '-') + s.change.text + ' ' + s.vs + ')' : ''); }).join('\n'),
      '', d.kpi.label + ': ' + d.kpi.value].join('\n');
  }
  return [
    'Report ' + pad(i + 1) + ': ' + r.title,
    r.summary,
    '',
    r.points.map(function (p) { return '- ' + plain(p); }).join('\n'),
    '',
    r.kpi.label + ': ' + r.kpi.value + ' (' + (r.kpi.up ? '+' : '-') + r.kpi.change + ')'
  ].join('\n');
}
function copyReport(i) {
  var text = reportText(i);
  var done = function () { toast('Copied takeaways for ' + REPORTS[i].title); };
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(done, function () { legacyCopy(text) ? done() : toast('Copy failed'); });
  } else {
    legacyCopy(text) ? done() : toast('Copy failed');
  }
}
function legacyCopy(text) {
  var ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  var ok = false;
  try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
  document.body.removeChild(ta);
  if (state.openIndex !== -1) els.dialog.focus();
  return ok;
}

var FILTER_CACHE_KEY = 'ms-commercialization-filter-options', FILTER_CACHE_TTL = 12 * 3600 * 1000;
function readFilterCache() {
  try { return JSON.parse(localStorage.getItem(FILTER_CACHE_KEY) || '{}') || {}; } catch (err) { return {}; }
}
function loadFilterOptions(f) {
  var ds = FILTERS_DATASET;
  var cacheKey = ds === DATASET ? f.column : ds + '|' + f.column;
  var saved = readFilterCache()[cacheKey];
  if (saved && Array.isArray(saved.v) && Date.now() - saved.t < FILTER_CACHE_TTL) return Promise.resolve(saved.v);
  return sqlTable('SELECT DISTINCT `' + f.column + '` FROM ' + ds, ds).then(function (res) {
    var values = res.rows.map(function (row) { return row[0]; })
      .filter(function (v) { return v !== null && v !== undefined && String(v).trim() !== ''; })
      .sort(function (a, b) { return String(a).localeCompare(String(b)); });
    var all = readFilterCache();
    all[cacheKey] = { t: Date.now(), v: values };
    try { localStorage.setItem(FILTER_CACHE_KEY, JSON.stringify(all)); } catch (err) {  }
    return values;
  });
}

var filterOptions = [];
var openFilter = null;
var FILTER_LIST_MAX = 300;
var CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

function mselHTML(f, n, value) {
  var ready = !!filterOptions[n];
  return '<div class="filter"><span class="filter__label" id="flabel-' + n + '">' + esc(f.label) + '</span>' +
      '<div class="filter__row">' +
        '<div class="msel" data-filter="' + n + '">' +
          '<button type="button" class="msel__btn' + (ready && (state.filters[f.column] || []).length ? ' is-set' : '') + '" aria-haspopup="true" aria-expanded="false" aria-labelledby="flabel-' + n + ' mval-' + n + '"' + (ready ? '' : ' disabled') + '>' +
            '<span class="msel__val" id="mval-' + n + '">' + esc(value) + '</span>' + CHEVRON + '</button>' +
          '<div class="msel__panel" hidden>' +
            '<input type="search" class="msel__search" placeholder="Search" aria-label="Search ' + esc(f.label) + '" autocomplete="off" />' +
            '<div class="msel__acts">' +
              '<button type="button" data-act="all">Select all</button>' +
              '<button type="button" data-act="contains" hidden></button>' +
              '<button type="button" data-act="clear">Clear all</button>' +
              '<button type="button" data-act="apply" class="msel__apply">Apply</button>' +
            '</div>' +
            '<div class="msel__list" role="group" aria-label="' + esc(f.label) + ' values"></div>' +
            '<p class="msel__more" hidden></p>' +
          '</div>' +
        '</div>' +
      '</div></div>';
}

function monthsFilterHTML(f, n) {
  return '<div class="filter filter--months"><span class="filter__label" id="flabel-' + n + '">' + esc(f.label) + '</span>' +
    '<div class="mbtns" role="group" aria-labelledby="flabel-' + n + '">' +
      '<button type="button" class="mbtn mbtn--all" data-mfilter="' + n + '" data-m="" aria-pressed="false">All</button>' +
      MONTHS.map(function (m, i) {
        return '<button type="button" class="mbtn" data-mfilter="' + n + '" data-m="' + (i + 1) + '" aria-pressed="false" aria-label="' +
          esc(CAL_MONTHS[i]) + '">' + m + '</button>';
      }).join('') +
    '</div></div>';
}
function monthNames(sel) { return (sel || []).slice().sort(function (a, b) { return a - b; }).map(function (v) { return MONTHS[Number(v) - 1]; }); }

var filtersLoaded = false;
function renderFilters() {
  if (filtersLoaded) return;
  filtersLoaded = true;
  var list = FILTERS;
  var el = document.getElementById('filters');
  var months = list.some(function (f) { return f.type === 'months'; });
  el.classList.toggle('filters--five', list.length === 5);
  el.classList.toggle('filters--wide', list.length > 5 && !months);
  el.classList.toggle('filters--months', months);
  el.innerHTML = list.map(function (f, n) { return f.type === 'months' ? monthsFilterHTML(f, n) : mselHTML(f, n, 'Loading…'); }).join('');
  list.forEach(function (f, n) { if (f.type === 'months') filterOptions[n] = MONTH_VALUES; });
  updateFilterUI();
  if (!window.domo || typeof domo.post !== 'function') {
    list.forEach(function (f, n) { if (f.type !== 'months') setFilterOptions(n, null, 'Open in Domo to load'); });
    return;
  }
  resolveFilterColumns(list).then(function () {
    if (FILTERS !== list) return;
    return Promise.all(list.map(function (f, n) {
      if (f.type === 'months') return;
      if (f.missing) { setFilterOptions(n, null, 'Not in dataset'); return; }
      return loadFilterOptions(f).then(
        function (values) { if (FILTERS === list) setFilterOptions(n, values.map(String)); },
        function () { if (FILTERS === list) setFilterOptions(n, null, 'Could not load'); }
      );
    }));
  }).then(function () {
    if (FILTERS === list) refreshFilterScopes();
  });
}

function resolveFilterColumns(list) {
  var todo = list.some(function (f) { return f.names; }) ? list.filter(function (f) { return !f.resolved && f.type !== 'months'; }) : [];
  if (!todo.length) return Promise.resolve();
  var key = function (s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); };
  var ds = FILTERS_DATASET;
  return sqlTable('SELECT * FROM ' + ds + ' LIMIT 1', ds).then(function (res) {
    var byKey = {};
    res.columns.forEach(function (c) { if (!byKey[key(c)]) byKey[key(c)] = c; });
    todo.forEach(function (f) {
      var tries = [f.column].concat(f.names || []);
      var hit = tries.map(function (name) { return byKey[key(name)]; }).filter(Boolean)[0];
      f.resolved = true;
      if (hit) f.column = hit;
      else {
        f.missing = true;
        console.warn('Filter "' + f.label + '": none of these columns is in ' + ds + ':', tries, 'Dataset columns:', res.columns);
      }
    });
  }, function () {
  });
}

function setFilterOptions(n, values, message) {
  var box = document.querySelector('.msel[data-filter="' + n + '"]');
  if (!values) {
    box.querySelector('.msel__val').textContent = message;
    return;
  }
  filterOptions[n] = values;
  box.querySelector('.msel__btn').disabled = false;
  updateFilterUI();
}

function selectedSet(list) {
  var s = {};
  (list || []).forEach(function (v) { s[v] = true; });
  return s;
}
function filterShown(n) { return (n < FILTERS.length && filterScope[n]) || filterOptions[n] || []; }
function filterMatches(n, q) {
  q = q.trim().toLowerCase();
  var opts = filterShown(n);
  return q ? opts.filter(function (v) { return v.toLowerCase().indexOf(q) !== -1; }) : opts;
}

var filterScope = [], scopeRun = 0;
function refreshFilterScopes() {
  if (!window.domo || typeof domo.post !== 'function') return;
  var list = FILTERS, ds = FILTERS_DATASET, run = ++scopeRun;
  var jobs = list.map(function (f, n) {
    if (f.type === 'months') { filterScope[n] = null; return Promise.resolve(); }
    if (f.missing || !filterOptions[n]) return Promise.resolve();
    var conds = filterSQL(n);
    if (!conds.length) { filterScope[n] = null; return Promise.resolve(); }
    return sqlTable('SELECT DISTINCT `' + f.column + '` FROM ' + ds + whereSQL(conds), ds).then(function (res) {
      if (run !== scopeRun || FILTERS !== list) return;
      var full = selectedSet(filterOptions[n]);
      filterScope[n] = res.rows.map(function (r) { return r[0]; })
        .filter(function (v) { return v !== null && v !== undefined && String(v).trim() !== ''; })
        .map(String).filter(function (v) { return full[v]; })
        .sort(function (a, b) { return a.localeCompare(b); });
    }, function () { filterScope[n] = null; });
  });
  return Promise.all(jobs).then(function () {
    if (run !== scopeRun || FILTERS !== list) return;
    var dropped = false;
    list.forEach(function (f, n) {
      var scope = filterScope[n], sel = state.filters[f.column];
      if (!scope || !sel) return;
      var ok = selectedSet(scope), keep = sel.filter(function (v) { return ok[v]; });
      if (keep.length === sel.length) return;
      dropped = true;
      if (keep.length) state.filters[f.column] = keep;
      else delete state.filters[f.column];
    });
    updateFilterUI();
    if (openFilter && openFilter.n < list.length) drawFilterList();
    if (dropped) {
      if (state.page !== -1) renderSummary();
      refreshFilterScopes();
    }
  });
}
function selectAllText(n) {
  if (n >= FILTERS.length || !filterScope[n]) return 'Select all';
  var parts = [];
  FILTERS.forEach(function (f, k) {
    var sel = state.filters[f.column], opts = filterOptions[k] || [];
    if (k === n || !sel || !sel.length || (opts.length && sel.length >= opts.length)) return;
    parts.push(f.label + ' - ' + (sel.length === 1 ? (f.type === 'months' ? monthNames(sel)[0] : sel[0]) : sel.length.toLocaleString('en-US') + ' selected'));
  });
  return parts.length ? 'Select all: ' + parts.join('; ') : 'Select all';
}

function filterLabel(n, sel) {
  var total = (filterOptions[n] || []).length;
  if (!sel || !sel.length) return 'All';
  if (sel.length === 1) return sel[0];
  if (total && sel.length >= total) return 'All selected';
  return sel.length.toLocaleString('en-US') + ' selected';
}

function updateFilterUI() {
  Array.prototype.forEach.call(document.querySelectorAll('#filters .mbtns'), function (g) {
    var b0 = g.querySelector('[data-mfilter]'), f = b0 && filterDef(+b0.getAttribute('data-mfilter'));
    if (!f) return;
    var sel = state.filters[f.column] || [];
    Array.prototype.forEach.call(g.querySelectorAll('.mbtn'), function (b) {
      var m = b.getAttribute('data-m'), on = m ? sel.indexOf(m) !== -1 : !sel.length;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on);
    });
  });
  for (var n = 0; n < filterCount(); n++) {
    var f = filterDef(n), box = document.querySelector('.msel[data-filter="' + n + '"]');
    if (!box || !filterOptions[n]) continue;
    var sel = state.filters[f.column];
    box.querySelector('.msel__val').textContent = filterLabel(n, sel);
    box.querySelector('.msel__btn').classList.toggle('is-set', !!(sel && sel.length));
  }
  var none = true;
  for (var k = 0; k < filterCount(); k++) if ((state.filters[filterDef(k).column] || []).length) none = false;
  document.getElementById('filtersReset').disabled = none && !pageRange();
  document.getElementById('filtersClearAll').disabled = none;
}

function drawFilterList() {
  if (!openFilter) return;
  var n = openFilter.n, box = document.querySelector('.msel[data-filter="' + n + '"]');
  var q = box.querySelector('.msel__search').value;
  var matches = filterMatches(n, q), shown = matches.slice(0, FILTER_LIST_MAX);
  box.querySelector('.msel__list').innerHTML = shown.length ? shown.map(function (v) {
    return '<label class="msel__opt"><input type="checkbox" value="' + esc(v) + '"' + (openFilter.draft[v] ? ' checked' : '') + ' /><span>' + esc(v) + '</span></label>';
  }).join('') : '<p class="msel__none">No values contain “' + esc(q.trim()) + '”</p>';
  var more = box.querySelector('.msel__more');
  more.hidden = matches.length <= FILTER_LIST_MAX;
  more.textContent = 'Showing ' + FILTER_LIST_MAX + ' of ' + matches.length.toLocaleString('en-US') + '. Type to narrow the list.';
  box.querySelector('[data-act="all"]').textContent = selectAllText(n);
  var contains = box.querySelector('[data-act="contains"]');
  contains.hidden = !q.trim() || !matches.length;
  contains.textContent = 'Select all that contain “' + q.trim() + '” (' + matches.length.toLocaleString('en-US') + ')';
}

function openFilterPanel(n) {
  if (openFilter) closeFilterPanel();
  var box = document.querySelector('.msel[data-filter="' + n + '"]');
  openFilter = { n: n, draft: selectedSet(state.filters[filterDef(n).column]) };
  box.querySelector('.msel__panel').hidden = false;
  box.querySelector('.msel__btn').setAttribute('aria-expanded', 'true');
  box.querySelector('.msel__search').value = '';
  drawFilterList();
  box.querySelector('.msel__search').focus();
}

function closeFilterPanel(returnFocus, discard) {
  if (!openFilter) return;
  var n = openFilter.n, col = filterDef(n).column, box = document.querySelector('.msel[data-filter="' + n + '"]');
  var next = (filterOptions[n] || []).filter(function (v) { return openFilter.draft[v]; });
  openFilter = null;
  box.querySelector('.msel__panel').hidden = true;
  box.querySelector('.msel__btn').setAttribute('aria-expanded', 'false');
  if (returnFocus) box.querySelector('.msel__btn').focus();
  if (discard) return;
  var prev = state.filters[col] || [];
  if (next.join('\u0000') === prev.join('\u0000')) return;
  if (next.length) state.filters[col] = next;
  else delete state.filters[col];
  updateFilterUI();
  if (n >= FILTERS.length) {
    drawCentralCard(true);
    if (returnFocus) document.querySelector('.msel[data-filter="' + n + '"] .msel__btn').focus();
  } else {
    if (state.page !== -1) renderSummary();
    refreshFilterScopes();
  }
}

function sqlString(v) { return "'" + String(v).replace(/'/g, "''") + "'"; }

function filterInUse(label) {
  return FILTERS.some(function (f, n) {
    var sel = state.filters[f.column], opts = filterOptions[n] || [];
    return f.label === label && sel && sel.length > 0 && !(opts.length && sel.length >= opts.length);
  });
}
function filterSQL(skip) {
  var out = [];
  FILTERS.forEach(function (f, n) {
    var sel = state.filters[f.column], opts = filterOptions[n] || [];
    if (n === skip || !sel || !sel.length) return;
    var col = f.expr || '`' + f.column + '`';
    if (f.type === 'months') { if (sel.length < 12) out.push(col + ' IN (' + sel.map(Number).join(', ') + ')'); return; }
    if (opts.length && sel.length >= opts.length) return;
    if (opts.length && sel.length > opts.length / 2) {
      var s = selectedSet(sel);
      var rest = opts.filter(function (v) { return !s[v]; });
      out.push('(' + col + ' NOT IN (' + rest.map(sqlString).join(', ') + ') AND ' + col + " <> '')");
      return;
    }
    out.push(col + ' IN (' + sel.map(sqlString).join(', ') + ')');
  });
  return out;
}

var QUERY_TTL = 10 * 60 * 1000, QUERY_MAX = 60;
var queryCache = {}, queryOrder = [];
function sqlTable(sql, dataset) {
  dataset = dataset || DATASET;
  var key = dataset + '\n' + sql;
  var hit = queryCache[key];
  if (hit && Date.now() - hit.t < QUERY_TTL) return hit.p;
  var p = domo.post('/sql/v1/' + dataset, sql, { contentType: 'text/plain' }).then(function (res) {
    return { columns: res && res.columns ? res.columns : [], rows: res && res.rows ? res.rows : [] };
  }, function (err) {
    if (queryCache[key] && queryCache[key].p === p) delete queryCache[key];
    console.error('Query failed:', sql, err);
    reportDataError(err, sql, dataset);
    throw err;
  });
  queryCache[key] = { t: Date.now(), p: p };
  queryOrder = queryOrder.filter(function (s) { return s !== key; }).concat(key);
  while (queryOrder.length > QUERY_MAX) delete queryCache[queryOrder.shift()];
  return p;
}
function sqlRows(sql) { return sqlTable(sql).then(function (res) { return res.rows; }); }

var REQUIRED_COLUMNS = ['Category Manager', 'Department', 'Supplier Name', 'Parent Member Name',
  'Line Type', 'Member Number', 'Parent Member Number', 'Invoice Date', 'Invoiced Dollars', 'Primary Department'];
var dataErrorShown = false;

function errText(err) {
  if (!err) return 'Unknown error';
  var parts = [];
  if (err.status) parts.push('HTTP ' + err.status + (err.statusText ? ' ' + err.statusText : ''));
  if (err.message) parts.push(err.message);
  var body = err.body || err.response || err.data;
  if (body) parts.push(typeof body === 'string' ? body : JSON.stringify(body));
  if (!parts.length) parts.push(String(err));
  return parts.join(' | ').slice(0, 600);
}

function reportDataError(err, sql, dataset) {
  if (dataErrorShown || state.page === -1) return;
  dataErrorShown = true;
  dataset = dataset || DATASET;
  var required = dataset === DATASET ? REQUIRED_COLUMNS : jamesColumns(dataset);
  var box = document.getElementById('rviewError');
  var base = '<p><strong>Data query failed.</strong> Domo returned: <code>' + esc(errText(err)) + '</code></p>' +
    '<p>Query: <code>' + esc(sql) + '</code></p>';
  box.innerHTML = base + '<p>Connection check: running…</p>';
  box.hidden = false;
  domo.get('/data/v1/' + dataset + '?limit=1').then(function (rows) {
    var cols = rows && rows[0] ? Object.keys(rows[0]) : [];
    var missing = required.filter(function (c) { return cols.indexOf(c) === -1; });
    box.innerHTML = base + '<p>Connection check: the app <strong>can</strong> read the ' + esc(dataset) + ' dataset (' + cols.length + ' columns returned). ' +
      (missing.length ? 'Columns not returned: <code>' + esc(missing.join(', ')) + '</code>' : 'All columns the report needs are present, so the SQL query itself is being rejected.') + '</p>';
  }, function (err2) {
    box.innerHTML = base + '<p>Connection check: the app <strong>cannot</strong> read the ' + esc(dataset) + ' dataset either: <code>' + esc(errText(err2)) + '</code>. ' +
      'Check that this card is wired to the ' + esc(dataset) + ' dataset and that you have access to it.</p>';
  });
}

function diagnoseChannels() {
  var p = lastMonthYTD(), fd = '`' + CHANNEL_TABLE.dateColumn + '`';
  var inYtd = fd + " >= '" + p.ytd.from + "' AND " + fd + " < '" + p.ytd.to + "'";
  return sqlRows('SELECT `Line Type`, COUNT(*), COUNT(' + fd + '), MIN(' + fd + '), MAX(' + fd + '),' +
    ' SUM(CASE WHEN ' + MEMBERS_EXCLUDED + ' = 1 THEN 1 ELSE 0 END),' +
    ' SUM(CASE WHEN ' + inYtd + ' THEN 1 ELSE 0 END),' +
    ' SUM(CASE WHEN ' + inYtd + ' THEN `Invoiced Dollars` ELSE 0 END),' +
    ' SUM(CASE WHEN ' + inYtd + ' AND ' + MEMBERS_EXCLUDED + ' = 0 THEN `Invoiced Dollars` ELSE 0 END)' +
    ' FROM ' + DATASET + ' GROUP BY `Line Type`').then(function (rows) {
    console.table(rows.map(function (r) {
      return {
        'Line Type (quoted)': '"' + r[0] + '"', 'Rows': r[1], 'Rows with date': r[2],
        'Min date': r[3], 'Max date': r[4], 'Rows Members Excluded = 1': r[5],
        'Rows in YTD': r[6], 'YTD $ (no member filter)': r[7], 'YTD $ (member filter)': r[8]
      };
    }));
  });
}
window.diagnoseChannels = diagnoseChannels;

function diagnoseMonthGrid(value, year, month, column) {
  var d = GRID_DATE, by = ['`Order Class`', '`Member Number`', '`Parent Member Name`', '`Business Unit`', MEMBERS_EXCLUDED];
  return sqlRows('SELECT ' + by.join(', ') + ', COUNT(*), SUM(`Invoiced Dollars`), SUM(`Invoiced Quantity`) FROM ' + DATASET +
    whereSQL(["`Line Type` = 'Sales Invoice'", '`' + (column || 'Item Primary Supplier Number') + '` = ' + sqlString(value),
      'YEAR(' + d + ') = ' + Number(year), 'MONTH(' + d + ') = ' + Number(month)]) +
    ' GROUP BY ' + by.join(', ')).then(function (rows) {
    console.table(rows.map(function (r) {
      return { 'Order Class': r[0], 'Member Number': r[1], 'Parent Member Name': r[2], 'Business Unit': r[3],
        'Members Excluded': r[4], 'Rows': r[5], 'Invoiced Dollars': Number(r[6]) || 0, 'Invoiced Quantity': Number(r[7]) || 0 };
    }));
  });
}
window.diagnoseMonthGrid = diagnoseMonthGrid;

function diagnoseMembers(supplierNumber) {
  var Y = new Date().getFullYear(), d = '`' + CENTRAL_TAB_DATE + '`', mo = 'MONTH(' + d + ')';
  var central = "`Line Type` = 'Central Bill'", kept = MEMBERS_EXCLUDED + ' IN (0)';
  var distinct = function (cond) { return 'COUNT(DISTINCT CASE WHEN ' + cond + ' THEN `Parent Member Number` END)'; };
  return sqlRows('SELECT ' + mo +
    ', ' + distinct(central + ' AND ' + kept) +
    ', ' + distinct(central) +
    ', ' + distinct(kept) +
    ', COUNT(DISTINCT `Parent Member Number`)' +
    ', COUNT(DISTINCT `Member Number`)' +
    ', COUNT(DISTINCT CONCAT(`Primary Department`, \'|\', `Category Manager`))' +
    ' FROM ' + DATASET + ' WHERE `Item Primary Supplier Number` = ' + sqlString(supplierNumber) +
    ' AND ' + d + " >= '" + Y + "-01-01' AND " + d + " < '" + (Y + 1) + "-01-01'" +
    ' GROUP BY ' + mo).then(function (rows) {
    console.table(rows.sort(function (a, b) { return a[0] - b[0]; }).map(function (r) {
      return {
        'Month': MONTHS[r[0] - 1],
        'App (Central Bill, excluded = 0)': r[1], 'Central Bill, all members': r[2],
        'All line types, excluded = 0': r[3], 'All line types, all members': r[4],
        'Distinct Member Number (not Parent)': r[5], 'Department / Cat Mgr combos': r[6]
      };
    }));
  });
}
window.diagnoseMembers = diagnoseMembers;

function sqlValue(sql) {
  return sqlRows(sql).then(function (rows) { return rows[0] ? rows[0][0] : null; });
}

function toDay(v) {
  var m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
  var d = m ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3])) : new Date(v);
  return isNaN(d) ? null : new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}
function isoDay(d) { return d.toISOString().slice(0, 10); }
function addDays(d, n) { return new Date(d.getTime() + n * 86400000); }
function yearAgo(d) {
  var r = new Date(Date.UTC(d.getUTCFullYear() - 1, d.getUTCMonth(), d.getUTCDate()));
  return r.getUTCMonth() === d.getUTCMonth() ? r : new Date(Date.UTC(d.getUTCFullYear() - 1, d.getUTCMonth() + 1, 0));
}

function cardConds(card) { return (card.where ? [card.where] : []).concat(card.noFilters ? [] : filterSQL()); }
function whereSQL(conds) { return conds.length ? ' WHERE ' + conds.join(' AND ') : ''; }

function loadYearToDate(card) {
  var conds = cardConds(card);
  var dateCol = '`' + card.dateColumn + '`';
  var span = function (from, to) {
    return '(' + dateCol + " >= '" + isoDay(from) + "' AND " + dateCol + " < '" + isoDay(addDays(to, 1)) + "')";
  };
  var r = activeRange();
  if (r) {
    var pr = priorRange(r);
    return Promise.all([
      sqlValue('SELECT ' + card.value + ' FROM ' + DATASET + whereSQL(conds.concat(span(r.start, r.end)))),
      sqlValue('SELECT ' + card.value + ' FROM ' + DATASET + whereSQL(conds.concat(span(pr.start, pr.end))))
    ]).then(function (v) {
      return { start: r.start, end: r.end, priorStart: pr.start, priorEnd: pr.end, current: Number(v[0]) || 0, prior: Number(v[1]) || 0 };
    });
  }
  return sqlValue('SELECT MAX(' + dateCol + ') FROM ' + DATASET + whereSQL(conds)).then(function (max) {
    var end = max === null ? null : toDay(max);
    if (!end) return null;
    var year = end.getUTCFullYear();
    var start = new Date(Date.UTC(year, 0, 1));
    var priorEnd = yearAgo(end);
    var priorStart = new Date(Date.UTC(year - 1, 0, 1));
    var yr = 'YEAR(' + dateCol + ')';
    return sqlRows('SELECT ' + yr + ', ' + card.value + ' FROM ' + DATASET +
      whereSQL(conds.concat('(' + span(start, end) + ' OR ' + span(priorStart, priorEnd) + ')')) + ' GROUP BY ' + yr).then(function (rows) {
      var by = {};
      rows.forEach(function (r) { by[Number(r[0])] = Number(r[1]) || 0; });
      return { start: start, end: end, priorStart: priorStart, priorEnd: priorEnd, current: by[year] || 0, prior: by[year - 1] || 0 };
    });
  });
}

function pctChange(cur, prior) { return prior ? (cur - prior) / Math.abs(prior) : null; }

function loadProgress(card) {
  var a = card.actual, t = card.target, filters = card.noFilters ? [] : filterSQL();
  var aDate = a.date || '`' + a.dateColumn + '`', tDate = t.date || '`' + t.dateColumn + '`';
  var r = activeRange();
  var getEnd = r ? Promise.resolve(r.end) : sqlValue('SELECT MAX(' + aDate + ') FROM ' + DATASET + whereSQL([a.where].concat(filters)))
    .then(function (max) { return max === null ? null : toDay(max); });
  return getEnd.then(function (end) {
    if (!end) return null;
    var year = end.getUTCFullYear(), from = "'" + (r ? isoDay(r.start) : year + '-01-01') + "'", next = "'" + isoDay(addDays(end, 1)) + "'";
    var sum = function (side, date, to, fromAt) {
      return 'SUM(CASE WHEN (' + side.where + ') AND ' + date + ' >= ' + (fromAt || from) + ' AND ' + date + ' < ' + to + ' THEN ' +
        (side.expr ? '(' + (typeof side.expr === 'function' ? side.expr() : side.expr) + ')' : '`' + side.column + '`') + ' ELSE 0 END)';
    };
    return sqlRows('SELECT ' + [sum(a, aDate, next), sum(t, tDate, next), sum(t, tDate, "'" + (year + 1) + "-01-01'", "'" + year + "-01-01'")].join(', ') +
      ' FROM ' + DATASET + whereSQL(['((' + a.where + ') OR (' + t.where + '))'].concat(filters))).then(function (rows) {
      var row = rows[0] || [];
      return { start: r ? r.start : new Date(Date.UTC(year, 0, 1)), end: end, actual: Number(row[0]) || 0, target: Number(row[1]) || 0, yearTarget: Number(row[2]) || 0 };
    });
  });
}

function loadMonthly(chart) {
  var conds = cardConds(chart);
  var dateCol = '`' + chart.dateColumn + '`';
  var r = activeRange();
  if (r) {
    var yrX = 'YEAR(' + dateCol + ')', moX = 'MONTH(' + dateCol + ')';
    var ranges = [r, priorRange(r), priorRange(priorRange(r))];
    return Promise.all(ranges.map(function (s) {
      return sqlRows('SELECT ' + yrX + ', ' + moX + ', ' + chart.value + ' FROM ' + DATASET +
        whereSQL(conds.concat('(' + dateCol + " >= '" + isoDay(s.start) + "' AND " + dateCol + " < '" + isoDay(addDays(s.end, 1)) + "')")) +
        ' GROUP BY ' + yrX + ', ' + moX);
    })).then(function (res) {
      var by = res.map(function (rows) { var o = {}; rows.forEach(function (x) { o[Number(x[0]) + '-' + Number(x[1])] = Number(x[2]) || 0; }); return o; });
      var months = [], y = r.start.getUTCFullYear(), m = r.start.getUTCMonth() + 1;
      var lastKey = r.end.getUTCFullYear() * 12 + r.end.getUTCMonth();
      while (y * 12 + (m - 1) <= lastKey) {
        var y0 = by[0][y + '-' + m] || 0, y1 = by[1][(y - 1) + '-' + m] || 0, y2 = by[2][(y - 2) + '-' + m] || 0;
        months.push({ m: m, y: y, y0: y0, y1: y1, y2: y2, v1: pctChange(y0, y1), v2: pctChange(y0, y2) });
        if (++m > 12) { m = 1; y++; }
      }
      return { year: r.end.getUTCFullYear(), end: r.end, ends: ranges.map(function (s) { return s.end; }), months: months, range: r };
    });
  }
  return sqlValue('SELECT MAX(' + dateCol + ') FROM ' + DATASET + whereSQL(conds)).then(function (max) {
    var end = max === null ? null : toDay(max);
    if (!end) return null;
    var year = end.getUTCFullYear();
    var ends = [end, yearAgo(end), yearAgo(yearAgo(end))];
    if (chart.dayOfYear) {
      var now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      var doy = Math.round((today - Date.UTC(now.getFullYear(), 0, 1)) / 86400000) + 1;
      year = now.getFullYear();
      ends = [0, 1, 2].map(function (k) { return new Date(Date.UTC(year - k, 0, doy)); });
      end = ends[0];
    }
    var spans = ends.map(function (e, k) {
      return '(' + dateCol + " >= '" + (year - k) + "-01-01' AND " + dateCol + " < '" + isoDay(addDays(e, 1)) + "')";
    });
    var yr = 'YEAR(' + dateCol + ')', mo = 'MONTH(' + dateCol + ')';
    return sqlRows('SELECT ' + yr + ', ' + mo + ', ' + chart.value + ' FROM ' + DATASET +
      whereSQL(conds.concat('(' + spans.join(' OR ') + ')')) + ' GROUP BY ' + yr + ', ' + mo).then(function (rows) {
      var total = {};
      rows.forEach(function (r) { total[Number(r[0]) + '-' + Number(r[1])] = Number(r[2]) || 0; });
      var months = [];
      for (var m = 1; m <= end.getUTCMonth() + 1; m++) {
        var y0 = total[year + '-' + m] || 0, y1 = total[(year - 1) + '-' + m] || 0, y2 = total[(year - 2) + '-' + m] || 0;
        months.push({ m: m, y0: y0, y1: y1, y2: y2, v1: pctChange(y0, y1), v2: pctChange(y0, y2) });
      }
      return { year: year, end: end, ends: ends, months: months };
    });
  });
}

var NUM_FORMATS = {
  money: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }),
  moneyShort: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }),
  whole: new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }),
  short: new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }),
  moneyTile: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  shortTile: new Intl.NumberFormat('en-US', { notation: 'compact', minimumFractionDigits: 2, maximumFractionDigits: 2 })
};
function tileMoney(v) { return (Math.abs(v) >= 1000 ? NUM_FORMATS.moneyTile : NUM_FORMATS.money).format(v); }
function tileCount(v) { return (Math.abs(v) >= 10000 ? NUM_FORMATS.shortTile : NUM_FORMATS.whole).format(v); }
function money(v, compact) { return (compact ? NUM_FORMATS.moneyShort : NUM_FORMATS.money).format(v); }
function count(v, compact) {
  return (compact && Math.abs(v) >= 10000 ? NUM_FORMATS.short : NUM_FORMATS.whole).format(v);
}
function ratioPct(v) { return (v * 100).toFixed(1) + '%'; }
function formatter(card) { return card.format === 'count' ? count : card.format === 'pct' ? ratioPct : money; }
function dayLabel(d, withYear) {
  return d.toLocaleDateString('en-US', withYear ? { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' } : { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

var GAUGE_RANGES = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2];
function gauge(change) {
  var cx = 110, cy = 108, R = 80;
  if (change === null) {
    return '<svg class="gauge" viewBox="0 0 220 140" role="img" aria-label="No prior-year value to compare">' +
      '<path d="M30 108A80 80 0 0 1 190 108" stroke="#edf2f4" stroke-width="16"/>' +
      '<text x="110" y="100" text-anchor="middle">No prior-year value</text></svg>';
  }
  var range = GAUGE_RANGES.filter(function (r) { return r >= Math.abs(change) * 1.2; })[0] || GAUGE_RANGES[GAUGE_RANGES.length - 1];
  var point = function (v, r) {
    var f = (Math.min(Math.max(v, -range), range) + range) / (2 * range);
    var a = Math.PI * (1 - f);
    return [(cx + r * Math.cos(a)).toFixed(1), (cy - r * Math.sin(a)).toFixed(1)];
  };
  var arc = function (from, to) {
    var a = point(from, R), b = point(to, R);
    return 'M' + a[0] + ' ' + a[1] + 'A' + R + ' ' + R + ' 0 0 1 ' + b[0] + ' ' + b[1];
  };
  var up = change >= 0, color = up ? '#14284b' : '#e31e24';
  var tip = point(change, R);
  var label = pct(Math.abs(change) < 0.0005 ? 0 : change);
  return '<svg class="gauge" viewBox="0 0 220 140" role="img" aria-label="' +
      esc(label + ' vs. last year, on a scale of ' + pct(-range, 0) + ' to ' + pct(range, 0)) + '">' +
    '<path d="' + arc(-range, range) + '" stroke="#edf2f4" stroke-width="16"/>' +
    (Math.abs(change) > 0 ? '<path d="' + (up ? arc(0, change) : arc(change, 0)) + '" stroke="' + color + '" stroke-width="16"/>' : '') +
    '<path d="M110 18V38" stroke="#36393d" stroke-width="2"/>' +
    '<text x="110" y="12" text-anchor="middle">Last year</text>' +
    '<circle cx="' + tip[0] + '" cy="' + tip[1] + '" r="7" fill="#fff" stroke="' + color + '" stroke-width="3"/>' +
    '<text x="110" y="96" text-anchor="middle" class="gauge__value">' + esc(label) + '</text>' +
    '<text x="110" y="113" text-anchor="middle">vs. last year</text>' +
    '<text x="30" y="134" text-anchor="middle">' + esc(pct(-range, 0)) + '</text>' +
    '<text x="190" y="134" text-anchor="middle">' + esc(pct(range, 0)) + '</text>' +
  '</svg>';
}

function kpiCardHTML(card, d) {
  var head = '<h2 class="kpicard__title">' + esc(card.title) + '</h2>';
  if (card.todo) return head + '<p class="kpicard__msg">Not set up yet.</p>';
  if (d === 'loading') return head + '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return head + '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return head + '<p class="kpicard__msg">Could not load this card. See the error details above.</p>';
  if (!d) return head + '<p class="kpicard__msg">No invoices match the current filters.</p>';
  if (card.type === 'progress') return head + progressBodyHTML(card, d);
  var fmt = formatter(card);
  var diff = d.current - d.prior;
  var pct = d.prior ? diff / Math.abs(d.prior) * 100 : null;
  var up = diff >= 0;
  var sameYear = d.start.getUTCFullYear() === d.end.getUTCFullYear();
  return head +
    '<p class="kpicard__period">' + esc(dayLabel(d.start, !sameYear) + ' – ' + dayLabel(d.end, true)) + ' vs. ' + esc(dayLabel(d.priorStart, !sameYear) + ' – ' + dayLabel(d.priorEnd, true)) + '</p>' +
    '<div class="kpicard__body">' +
      '<div>' +
        '<div class="kpicard__value">' + esc(fmt(d.current)) + '</div>' +
        '<p class="kpicard__compare">vs. <strong>' + esc(fmt(d.prior)) + '</strong> a year ago</p>' +
        (pct === null ? '' : '<span class="trend trend--' + (up ? 'up' : 'down') + '">' + (up ? '&#9650;' : '&#9660;') + ' ' +
          esc(Math.abs(pct).toFixed(1) + '% (' + (up ? '+' : '-') + (card.format === 'pct' ? (Math.abs(diff) * 100).toFixed(1) + ' pts' : fmt(Math.abs(diff), true)) + ')') + '</span>') +
      '</div>' +
      gauge(pctChange(d.current, d.prior)) +
    '</div>';
}

function progressGauge(p, word) {
  word = word || 'Forecast';
  var cx = 160, cy = 162, R = 124, top = 1;
  var point = function (v, r) {
    var a = Math.PI * (1 - Math.min(Math.max(v, 0), top) / top);
    return [(cx + r * Math.cos(a)).toFixed(1), (cy - r * Math.sin(a)).toFixed(1)];
  };
  var arc = function (to) {
    var a = point(0, R), b = point(to, R);
    return 'M' + a[0] + ' ' + a[1] + 'A' + R + ' ' + R + ' 0 0 1 ' + b[0] + ' ' + b[1];
  };
  var ahead = p >= 1, color = ahead ? '#14284b' : '#e31e24';
  var t0 = point(1, R - 22), t1 = point(1, R + 22), tl = point(1, R + 28), tip = point(p, R);
  var anchor = Math.abs(tl[0] - cx) < 12 ? 'middle' : tl[0] > cx ? 'start' : 'end';
  return '<svg class="progress__gauge" viewBox="-40 -10 400 210" role="img" aria-label="' + esc(pct(p).replace('+', '') + ' of ' + word.toLowerCase() + '; ' + word.toLowerCase() + ' is marked at 100%') + '">' +
    '<path d="' + arc(top) + '" stroke="#edf2f4" stroke-width="26"/>' +
    (p > 0 ? '<path d="' + arc(p) + '" stroke="' + color + '" stroke-width="26"/>' : '') +
    '<path d="M' + t0[0] + ' ' + t0[1] + 'L' + t1[0] + ' ' + t1[1] + '" stroke="#36393d" stroke-width="3"/>' +
    '<text x="' + tl[0] + '" y="' + tl[1] + '" text-anchor="' + anchor + '" class="progress__tick">' + esc(word) + '</text>' +
    (p > 0 ? '<circle cx="' + tip[0] + '" cy="' + tip[1] + '" r="9" fill="#fff" stroke="' + color + '" stroke-width="4"/>' : '') +
    '<text x="' + cx + '" y="' + (cy - 8) + '" text-anchor="middle" class="progress__pct">' + esc((p * 100).toFixed(1) + '%') + '</text>' +
    '<text x="' + cx + '" y="' + (cy + 16) + '" text-anchor="middle">of ' + esc(word.toLowerCase()) + '</text>' +
    '<text x="' + (cx - R) + '" y="' + (cy + 24) + '" text-anchor="middle">0%</text>' +
    '<text x="' + (cx + R) + '" y="' + (cy + 24) + '" text-anchor="middle">100%</text>' +
  '</svg>';
}

function progressBodyHTML(card, d) {
  var fmt = formatter(card);
  var p = d.target ? d.actual / d.target : null, gap = d.actual - d.target, ahead = gap >= 0;
  var period = '<p class="kpicard__period">' + esc(dayLabel(d.start, d.start.getUTCFullYear() !== d.end.getUTCFullYear()) + ' – ' + dayLabel(d.end, true)) + ' · ' +
    esc(card.dateNote || card.actual.dateColumn + ' and ' + card.target.dateColumn) + '</p>';
  if (p === null) return period + '<p class="kpicard__msg">No forecast for this period with the current filters.</p>';
  var stat = function (label, v) {
    return '<div class="progress__stat"><span class="progress__label">' + esc(label) + '</span>' +
      '<span class="progress__value">' + esc(fmt(v)) + '</span></div>';
  };
  var unit = card.actual.label.split(' ').pop();
  var yp = d.yearTarget ? Math.min(d.actual / d.yearTarget, 1) : null;
  return period +
    '<div class="progress__stats">' +
      stat(card.actual.label + ' YTD', d.actual) +
      stat(card.target.label + ' YTD', d.target) +
    '</div>' +
    '<div class="progress__body">' +
      progressGauge(p) +
      '<p class="progress__status ' + (ahead ? 'is-ahead' : 'is-behind') + '">' +
        esc((ahead ? '▲ Ahead of forecast by ' : '▼ Behind forecast by ') + fmt(Math.abs(gap)) + ' ' + unit) + '</p>' +
      (yp === null ? '' :
        '<div class="progress__year">' +
          '<div class="progress__yearhead"><span>Full-year forecast</span><strong>' + esc(fmt(d.actual) + ' of ' + fmt(d.yearTarget) + ' · ' + Math.round(yp * 100) + '%') + '</strong></div>' +
          '<div class="progress__bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(yp * 100) + '" aria-label="Share of the full-year forecast reached"><span style="width:' + (yp * 100).toFixed(1) + '%"></span></div>' +
        '</div>') +
    '</div>';
}

var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var chartData = [];

function pct(v, digits) {
  return v === null ? '—' : (v > 0 ? '+' : '') + (v * 100).toFixed(digits === undefined ? 1 : digits) + '%';
}
function niceStep(range, n) {
  var raw = range / n, p = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}
function barPath(x, y, w, h) {
  var r = Math.min(4, w / 2, h);
  return 'M' + x + ' ' + (y + h) + 'V' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y +
    'H' + (x + w - r) + 'Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r) + 'V' + (y + h) + 'Z';
}

function chartSVG(chart, d, width) {
  var H = 320, M = { t: 26, r: 58, b: 30, l: 66 }, fmt = formatter(chart);
  var w = Math.max(width - M.l - M.r, 100), h = H - M.t - M.b, n = d.months.length;
  var bars = CHART_SERIES.filter(function (s) { return s.type === 'bar'; });
  var lines = CHART_SERIES.filter(function (s) { return s.type === 'line'; });

  var barMax = Math.max.apply(null, d.months.map(function (m) { return Math.max(m.y0, m.y1, m.y2); })) || 1;
  var lStep = niceStep(barMax, 4);
  if (chart.format === 'count') lStep = Math.max(1, Math.ceil(lStep));
  var lTop = Math.ceil(barMax / lStep) * lStep;
  var yL = function (v) { return M.t + h - v / lTop * h; };
  var vs = [0];
  d.months.forEach(function (m) { lines.forEach(function (s) { if (m[s.key] !== null) vs.push(m[s.key]); }); });
  var vLo = Math.min.apply(null, vs), vHi = Math.max.apply(null, vs);
  if (vHi - vLo < 0.02) { vHi += 0.01; vLo -= 0.01; }
  var rStep = niceStep(vHi - vLo, 4);
  vLo = Math.floor(vLo / rStep) * rStep; vHi = Math.ceil(vHi / rStep) * rStep;
  var yR = function (v) { return M.t + h - (v - vLo) / (vHi - vLo) * h; };

  var band = w / n, groupW = Math.min(band * 0.72, 66), gap = 2;
  var barW = (groupW - gap * (bars.length - 1)) / bars.length;
  var cx = function (i) { return M.l + i * band + band / 2; };
  var out = [];

  for (var t = 0; t <= lTop + lStep / 2; t += lStep) {
    out.push('<line x1="' + M.l + '" x2="' + (M.l + w) + '" y1="' + yL(t).toFixed(1) + '" y2="' + yL(t).toFixed(1) + '" stroke="#e3ebee" stroke-width="1"/>');
    out.push('<text x="' + (M.l - 8) + '" y="' + (yL(t) + 4).toFixed(1) + '" text-anchor="end">' + esc(fmt(t, true)) + '</text>');
  }
  for (var r = vLo; r <= vHi + rStep / 2; r += rStep) {
    out.push('<text x="' + (M.l + w + 8) + '" y="' + (yR(r) + 4).toFixed(1) + '">' + esc(pct(Math.abs(r) < 1e-9 ? 0 : r, 0)) + '</text>');
  }
  if (vLo < 0) out.push('<line x1="' + M.l + '" x2="' + (M.l + w) + '" y1="' + yR(0).toFixed(1) + '" y2="' + yR(0).toFixed(1) + '" stroke="#9aa5ab" stroke-width="1" stroke-dasharray="3 3"/>');
  out.push('<text x="2" y="13" class="chart__axis">' + esc(chart.axisLabel) + '</text>');
  out.push('<text x="' + (width - 2) + '" y="13" text-anchor="end" class="chart__axis">Variance %</text>');

  out.push('<rect class="chart__hl" x="0" y="' + M.t + '" width="' + band.toFixed(1) + '" height="' + h + '" fill="#14284b" fill-opacity=".05" visibility="hidden"/>');

  d.months.forEach(function (m, i) {
    var x0 = cx(i) - groupW / 2;
    bars.forEach(function (s, k) {
      var v = m[s.key];
      if (v <= 0) return;
      var y = yL(v);
      out.push('<path d="' + barPath(+(x0 + k * (barW + gap)).toFixed(1), +y.toFixed(1), +barW.toFixed(1), +(M.t + h - y).toFixed(1)) + '" fill="' + s.color + '" stroke="none"/>');
    });
    out.push('<text x="' + cx(i).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + MONTHS[m.m - 1] + '</text>');
  });
  out.push('<line x1="' + M.l + '" x2="' + (M.l + w) + '" y1="' + (M.t + h) + '" y2="' + (M.t + h) + '" stroke="#9aa5ab" stroke-width="1"/>');

  lines.forEach(function (s) {
    var path = '', pen = false;
    d.months.forEach(function (m, i) {
      if (m[s.key] === null) { pen = false; return; }
      path += (pen ? 'L' : 'M') + cx(i).toFixed(1) + ' ' + yR(m[s.key]).toFixed(1);
      pen = true;
    });
    if (path) out.push('<path d="' + path + '" fill="none" stroke="' + s.color + '" stroke-width="2"' + (s.dash ? ' stroke-dasharray="6 4"' : '') + ' stroke-linejoin="round"/>');
  });
  lines.forEach(function (s) {
    d.months.forEach(function (m, i) {
      if (m[s.key] !== null) out.push('<circle cx="' + cx(i).toFixed(1) + '" cy="' + yR(m[s.key]).toFixed(1) + '" r="4" fill="' + s.color + '" stroke="#fff" stroke-width="2"/>');
    });
  });

  d.months.forEach(function (m, i) {
    out.push('<rect data-i="' + i + '" x="' + (M.l + i * band).toFixed(1) + '" y="' + M.t + '" width="' + band.toFixed(1) + '" height="' + h + '" fill="transparent" stroke="none"/>');
  });

  return '<svg viewBox="0 0 ' + width + ' ' + H + '" width="' + width + '" height="' + H + '" role="img" aria-label="' +
    esc(chart.title + ', by month. Use Show data table for the values.') + '">' + out.join('') + '</svg>';
}

function chartTipHTML(chart, m) {
  var fmt = formatter(chart);
  return '<div class="chart__tip-h">' + MONTHS[m.m - 1] + (m.y ? ' ' + m.y : '') + '</div>' + CHART_SERIES.map(function (s) {
    var v = s.type === 'bar' ? fmt(m[s.key]) : pct(m[s.key]);
    return '<div class="chart__tip-row"><span class="chart__key chart__key--' + s.type + (s.dash ? ' chart__key--dash' : '') + '" style="' +
      (s.type === 'bar' ? 'background:' : 'border-color:') + s.color + '"></span><span>' + esc(s.label) + '</span><strong>' + esc(v) + '</strong></div>';
  }).join('');
}

function chartTableHTML(chart, d) {
  var fmt = formatter(chart);
  return '<details class="chart__table"><summary>Show data table</summary><div class="chart__scroll"><table><thead><tr><th>Month</th>' +
    CHART_SERIES.map(function (s) { return '<th>' + esc(s.label) + '</th>'; }).join('') + '</tr></thead><tbody>' +
    d.months.map(function (m) {
      return '<tr><th>' + MONTHS[m.m - 1] + (m.y ? ' ' + m.y : '') + '</th>' + CHART_SERIES.map(function (s) {
        return '<td>' + esc(s.type === 'bar' ? fmt(m[s.key]) : pct(m[s.key])) + '</td>';
      }).join('') + '</tr>';
    }).join('') + '</tbody></table></div></details>';
}

function chartHTML(chart, d, n) {
  var head = '<h2 class="kpicard__title">' + esc(chart.title) + '</h2>';
  if (chart.todo) return head + '<p class="kpicard__msg">Not set up yet.</p>';
  if (d === 'loading') return head + '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return head + '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return head + '<p class="kpicard__msg">Could not load this chart. See the error details above.</p>';
  if (!d) return head + '<p class="kpicard__msg">No invoices match the current filters.</p>';
  return head +
    '<p class="kpicard__period">' + (d.range
      ? esc(rangeText(d.range)) + ', and the same dates 1 and 2 years earlier'
      : chart.dayOfYear
      ? 'Jan 1 – ' + d.ends.map(function (e) { return esc(dayLabel(e, true)); }).join(', ') + ' (same day of the year)'
      : 'Jan 1 – ' + esc(dayLabel(d.end)) + ' of ' + d.year + ', ' + (d.year - 1) + ' and ' + (d.year - 2)) + '</p>' +
    '<ul class="chart__legend">' + CHART_SERIES.map(function (s) {
      return '<li><span class="chart__key chart__key--' + s.type + (s.dash ? ' chart__key--dash' : '') + '" style="' +
        (s.type === 'bar' ? 'background:' : 'border-color:') + s.color + '"></span>' + esc(s.label) + '</li>';
    }).join('') + '</ul>' +
    '<div class="chart__plot" id="chartPlot-' + n + '"><div class="chart__tip" id="chartTip-' + n + '" hidden></div></div>' +
    chartTableHTML(chart, d);
}

function drawChart(n) {
  var plot = document.getElementById('chartPlot-' + n), d = chartData[n], chart = currentView().charts[n];
  if (!plot || !d) return;
  var tip = document.getElementById('chartTip-' + n);
  var old = plot.querySelector('svg');
  if (old) plot.removeChild(old);
  plot.insertAdjacentHTML('afterbegin', chartSVG(chart, d, Math.max(plot.clientWidth, 280)));
  var svg = plot.querySelector('svg'), hl = svg.querySelector('.chart__hl');
  svg.addEventListener('mousemove', function (e) {
    var hit = e.target.closest('[data-i]');
    if (!hit) return;
    var m = d.months[+hit.getAttribute('data-i')];
    hl.setAttribute('x', hit.getAttribute('x'));
    hl.setAttribute('visibility', 'visible');
    tip.innerHTML = chartTipHTML(chart, m);
    tip.hidden = false;
    var box = plot.getBoundingClientRect();
    var x = e.clientX - box.left + 14, y = e.clientY - box.top + 14;
    if (x + tip.offsetWidth > box.width) x = e.clientX - box.left - tip.offsetWidth - 14;
    if (y + tip.offsetHeight > box.height) y = box.height - tip.offsetHeight;
    tip.style.left = Math.max(0, x) + 'px';
    tip.style.top = Math.max(0, y) + 'px';
  });
  svg.addEventListener('mouseleave', function () {
    tip.hidden = true;
    hl.setAttribute('visibility', 'hidden');
  });
}

var rankData = [];
var rankModes = [];

var DATE_RANGE_VIEWS = {
  distribution: { compare: true, reset: 'Back to each part\'s own period',
    idle: 'Default periods: cards and charts Jan 1 – latest data; movement and invoice tables through the last complete month' },
  scorecard: { column: 'Header Requested Delivery Date', reset: 'Back to all dates',
    idle: 'All dates: every PO, by Header Requested Delivery Date' }
};
var viewRanges = {};
function pageView() { return state.page !== -1 && REPORTS[state.page] ? REPORTS[state.page].view : null; }
function rangeConfig() { return DATE_RANGE_VIEWS[pageView()] || null; }
function pageRange() { return rangeConfig() && viewRanges[pageView()] || null; }
function activeRange() {
  return pageView() === 'distribution' ? viewRanges.distribution || null : null;
}
function rangeCond(r, column) {
  var s = rangeSpan(r), c = '`' + column + '`';
  return c + " >= '" + s.from + "' AND " + c + " < '" + s.to + "'";
}
function rangeSpan(r) { return { from: isoDay(r.start), to: isoDay(addDays(r.end, 1)) }; }
function priorRange(r) { return { start: yearAgo(r.start), end: yearAgo(r.end) }; }
function rangeText(r) {
  var same = r.start.getUTCFullYear() === r.end.getUTCFullYear();
  return dayLabel(r.start, !same) + ' – ' + dayLabel(r.end, true);
}

function lastMonthYTD() {
  var r = activeRange();
  if (r) {
    var pr = priorRange(r);
    return { year: r.end.getUTCFullYear(), month: r.end.getUTCMonth() + 1, ytd: rangeSpan(r), lytd: rangeSpan(pr), range: r, priorRange: pr };
  }
  var now = new Date();
  var lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  var y = lm.getFullYear(), m = lm.getMonth() + 1;
  var span = function (yr) { return { from: yr + '-01-01', to: isoDay(new Date(Date.UTC(yr, m, 1))) }; };
  return { year: y, month: m, ytd: span(y), lytd: span(y - 1) };
}

function assignRank(rows, key, out) {
  var sorted = rows.slice().sort(function (a, b) { return b[key] - a[key]; });
  sorted.forEach(function (r, i) {
    r[out] = i > 0 && sorted[i - 1][key] === r[key] ? sorted[i - 1][out] : i + 1;
  });
}

function loadRanking(t) {
  var p = lastMonthYTD();
  var d = '`' + t.dateColumn + '`', v = '`' + t.valueColumn + '`';
  var inSpan = function (s) { return d + " >= '" + s.from + "' AND " + d + " < '" + s.to + "'"; };
  var groups = t.groupBy.map(function (g) { return '`' + g.column + '`'; }).join(', ');
  var k = t.groupBy.length;
  return sqlRows('SELECT ' + groups +
    ', SUM(CASE WHEN ' + inSpan(p.ytd) + ' THEN ' + v + ' ELSE 0 END)' +
    ', SUM(CASE WHEN ' + inSpan(p.lytd) + ' THEN ' + v + ' ELSE 0 END)' +
    ' FROM ' + DATASET + whereSQL(cardConds(t).concat('((' + inSpan(p.ytd) + ') OR (' + inSpan(p.lytd) + '))')) +
    ' GROUP BY ' + groups).then(function (rows) {
    var list = rows.map(function (r) {
      return { keys: r.slice(0, k).map(function (x) { return x === null ? '' : x; }), ytd: Number(r[k]) || 0, lytd: Number(r[k + 1]) || 0 };
    });
    assignRank(list, 'ytd', 'rYtd');
    assignRank(list, 'lytd', 'rLytd');
    list.sort(function (a, b) { return a.rYtd - b.rYtd || String(a.keys[k - 1]).localeCompare(String(b.keys[k - 1])); });
    return { period: p, rows: list };
  });
}

function rankVariance(r) {
  var diff = r.rLytd - r.rYtd;
  if (!diff) return '';
  var up = diff > 0, n = Math.abs(diff);
  return '<span class="rankvar rankvar--' + (up ? 'up' : 'down') + '" title="' + (up ? 'Up ' : 'Down ') + n + (n === 1 ? ' place' : ' places') + ' vs. last year">' +
    '<span aria-hidden="true">' + (up ? '&#9650;' : '&#9660;') + '</span> ' + n +
    '<span class="sr-only">' + (up ? ' up' : ' down') + '</span></span>';
}
function ytdChange(r, mode) {
  if (mode !== 'dollars') return (r.lytd ? (r.ytd - r.lytd) / r.lytd * 100 : 0).toFixed(2) + '%';
  var diff = Math.round(r.ytd - r.lytd);
  var digits = NUM_FORMATS.whole.format(Math.abs(diff));
  return diff > 0 ? '$' + digits : diff < 0 ? '$-' + digits : '';
}

function monthYear(y, m) { return MONTHS[m - 1] + ' ' + y; }

var ROW_PAGE = 200, rowLimits = {};

var FONT_SCALE = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--report-font')) || 1;
function fw(px) { return Math.round(px * FONT_SCALE); }
function shownRows(key, rows) { return rows.slice(0, rowLimits[key] || ROW_PAGE); }
function moreRowsHTML(key, total, noun) {
  var shown = Math.min(rowLimits[key] || ROW_PAGE, total);
  if (shown >= total) return '';
  return '<div class="morerows"><span>Showing ' + shown.toLocaleString('en-US') + ' of ' + total.toLocaleString('en-US') + ' ' + esc(noun) + '</span>' +
    '<button type="button" class="btn btn--ghost" data-more-rows="' + esc(key) + '" data-more-step="page">Show ' + Math.min(ROW_PAGE, total - shown) + ' more</button>' +
    '<button type="button" class="btn btn--ghost" data-more-rows="' + esc(key) + '" data-more-step="all">Show all</button></div>';
}

function rankTableHTML(n, d) {
  var t = currentView().tables[n], mode = rankModes[n] || 'percent';
  var segBtn = function (m, label) {
    return '<button type="button" data-rank-table="' + n + '" data-change-mode="' + m + '" aria-pressed="' + (mode === m) + '"' +
      (mode === m ? ' class="is-active"' : '') + '>' + label + '</button>';
  };
  var head = '<div class="tablecard__head"><h2 class="kpicard__title">' + esc(t.title) + '</h2>' +
    '<div class="seg" role="group" aria-label="YTD Change shows">' + segBtn('percent', '% change') + segBtn('dollars', '$ change') + '</div></div>';
  if (d === 'loading') return head + '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return head + '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return head + '<p class="kpicard__msg">Could not load this table. See the error details above.</p>';
  if (!d || !d.rows.length) return head + '<p class="kpicard__msg">No purchases match the current filters.</p>';
  var p = d.period;
  return head +
    '<p class="kpicard__period">' + d.rows.length.toLocaleString('en-US') + ' ' + esc(t.noun) + ' · Jan – ' + esc(monthYear(p.year, p.month)) +
      ' vs. Jan – ' + esc(monthYear(p.year - 1, p.month)) + ' (through last complete month)</p>' +
    '<div class="dtable-wrap"><table class="dtable">' +
      '<colgroup><col style="width:12%"><col style="width:9%"><col style="width:9%">' +
        t.groupBy.map(function (g) { return g.width ? '<col style="width:' + g.width + '">' : '<col>'; }).join('') +
        '<col style="width:15%"><col style="width:12%"></colgroup>' +
      '<thead><tr><th>Rank Variance</th><th class="num">Rank YTD</th><th class="num">Rank LYTD</th>' +
        t.groupBy.map(function (g) { return '<th>' + esc(g.column) + '</th>'; }).join('') +
        '<th class="num">Purchases YTD Last Month</th><th class="num">YTD Change</th></tr></thead>' +
      '<tbody>' + shownRows('rank-' + n, d.rows).map(function (r) {
        return '<tr><td>' + rankVariance(r) + '</td><td class="num">' + r.rYtd + '</td><td class="num">' + r.rLytd + '</td>' +
          r.keys.map(function (k) { return '<td>' + esc(k) + '</td>'; }).join('') +
          '<td class="num">' + esc(money(r.ytd)) + '</td><td class="num">' + esc(ytdChange(r, mode)) + '</td></tr>';
      }).join('') + '</tbody>' +
    '</table></div>' + moreRowsHTML('rank-' + n, d.rows.length, t.noun);
}

var channelData = [];
var channelTab = 0;
var channelMode = 'percent';

function loadChannel(tab) {
  var t = currentView().channel, p = lastMonthYTD();
  var ly = { from: (p.year - 1) + '-01-01', to: p.year + '-01-01' };
  var d = '`' + t.dateColumn + '`', v = '`' + t.valueColumn + '`';
  var inSpan = function (s) { return d + " >= '" + s.from + "' AND " + d + " < '" + s.to + "'"; };
  var groups = tab.groupBy.map(function (g) { return '`' + g.column + '`'; }).join(', ');
  var k = tab.groupBy.length;
  var sums = [];
  t.channels.forEach(function (c) {
    [p.ytd, p.lytd, ly].forEach(function (s) {
      sums.push('SUM(CASE WHEN `Line Type` = ' + sqlString(c) + ' AND ' + inSpan(s) + ' THEN ' + v + ' ELSE 0 END)');
    });
  });
  return sqlRows('SELECT ' + groups + ', ' + sums.join(', ') + ' FROM ' + DATASET +
    whereSQL(cardConds(t).concat(inSpan({ from: ly.from, to: p.ytd.to }))) + ' GROUP BY ' + groups).then(function (rows) {
    var list = rows.map(function (r) {
      var total = { ytd: 0, lytd: 0, ly: 0 };
      var ch = t.channels.map(function (c, i) {
        var s = { ytd: Number(r[k + i * 3]) || 0, lytd: Number(r[k + i * 3 + 1]) || 0, ly: Number(r[k + i * 3 + 2]) || 0 };
        total.ytd += s.ytd; total.lytd += s.lytd; total.ly += s.ly;
        return s;
      });
      return { keys: r.slice(0, k).map(function (x) { return x === null ? '' : x; }), ch: ch, total: total };
    });
    list.sort(function (a, b) { return b.total.ytd - a.total.ytd || String(a.keys[k - 1]).localeCompare(String(b.keys[k - 1])); });
    return { period: p, rows: list };
  });
}

var CHANNEL_MEASURES = ['Purchases YTD Last Month', 'Purchases LYTD Last Month', 'YTD Change', 'Purchases Last Year', 'YTD vs LY Change'];

function channelCells(s, mode) {
  return ['<td class="num gstart">' + esc(money(s.ytd)) + '</td>',
    '<td class="num">' + esc(money(s.lytd)) + '</td>',
    '<td class="num">' + esc(ytdChange(s, mode)) + '</td>',
    '<td class="num">' + esc(money(s.ly)) + '</td>',
    '<td class="num">' + esc(ytdChange({ ytd: s.ytd, lytd: s.ly }, mode)) + '</td>'].join('');
}

function channelCardHTML() {
  var tab = CHANNEL_TABS[channelTab], d = channelData[channelTab], mode = channelMode;
  var segBtn = function (m, label) {
    return '<button type="button" data-channel-mode="' + m + '" aria-pressed="' + (mode === m) + '"' +
      (mode === m ? ' class="is-active"' : '') + '>' + label + '</button>';
  };
  var head = '<div class="tablecard__head">' +
    '<div class="tabs" role="tablist" aria-label="Sales by Channel tables">' + CHANNEL_TABS.map(function (t, n) {
      var on = n === channelTab;
      return '<button type="button" role="tab" id="channelTab-' + n + '" aria-controls="channelPanel" aria-selected="' + on + '" tabindex="' + (on ? 0 : -1) + '"' +
        (on ? ' class="is-active"' : '') + ' data-channel-tab="' + n + '">' + esc(t.title) + '</button>';
    }).join('') + '</div>' +
    '<div class="seg" role="group" aria-label="Change columns show">' + segBtn('percent', '% change') + segBtn('dollars', '$ change') + '</div></div>';
  var body;
  if (d === 'loading' || d === undefined) body = '<p class="kpicard__msg">Loading…</p>';
  else if (d === 'nodomo') body = '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  else if (d === 'error') body = '<p class="kpicard__msg">Could not load this table. See the error details above.</p>';
  else if (!d || !d.rows.length) body = '<p class="kpicard__msg">No purchases match the current filters.</p>';
  else {
    var p = d.period, k = tab.groupBy.length, nMeasures = CHANNEL_MEASURES.length;
    var t = currentView().channel, withTotal = t.channels.length > 1;
    var nNum = (t.channels.length + (withTotal ? 1 : 0)) * nMeasures;
    var tableW = tab.groupBy.reduce(function (w, g) { return w + fw(parseInt(g.width, 10) || 200); }, 0) + nNum * fw(112);
    var measureHeads = CHANNEL_MEASURES.map(function (m, i) { return '<th class="num' + (i ? '' : ' gstart') + '">' + esc(m) + '</th>'; }).join('');
    var totalHeads = CHANNEL_MEASURES.map(function (m, i) { return '<th class="num' + (i ? '' : ' gstart') + '">' + esc(m) + ' Total</th>'; }).join('');
    body = '<p class="kpicard__period">' + d.rows.length.toLocaleString('en-US') + ' ' + esc(tab.noun) + ' · Jan – ' + esc(monthYear(p.year, p.month)) +
        ' vs. Jan – ' + esc(monthYear(p.year - 1, p.month)) + ' (through last complete month); Last Year = all of ' + (p.year - 1) + '</p>' +
      '<div class="dtable-wrap"><table class="dtable dtable--grouped" style="width:' + tableW + 'px">' +
        '<colgroup>' + tab.groupBy.map(function (g) { return '<col style="width:' + fw(parseInt(g.width, 10) || 200) + 'px">'; }).join('') +
          new Array(nNum + 1).join('<col style="width:' + fw(112) + 'px">') + '</colgroup>' +
        '<thead><tr class="grp"><th colspan="' + k + '">Channel</th>' +
          t.channels.map(function (c) { return '<th colspan="' + nMeasures + '" class="gstart">' + esc(c) + '</th>'; }).join('') +
          (withTotal ? '<th colspan="' + nMeasures + '" class="gstart"></th>' : '') + '</tr>' +
        '<tr>' + tab.groupBy.map(function (g) { return '<th>' + esc(g.column) + '</th>'; }).join('') +
          t.channels.map(function () { return measureHeads; }).join('') + (withTotal ? totalHeads : '') + '</tr></thead>' +
        '<tbody>' + shownRows('channel-' + channelTab, d.rows).map(function (r) {
          return '<tr>' + r.keys.map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') +
            r.ch.map(function (s) { return channelCells(s, mode); }).join('') + (withTotal ? channelCells(r.total, mode) : '') + '</tr>';
        }).join('') + '</tbody>' +
      '</table></div>' + moreRowsHTML('channel-' + channelTab, d.rows.length, tab.noun);
  }
  return head + '<div id="channelPanel" role="tabpanel" aria-labelledby="channelTab-' + channelTab + '">' + body + '</div>';
}

function drawChannelCard(keepScroll) {
  var box = document.getElementById('channelCard');
  if (!box) return;
  var scroll = box.querySelector('.dtable-wrap');
  var pos = keepScroll && scroll ? [scroll.scrollTop, scroll.scrollLeft] : [0, 0];
  box.innerHTML = channelCardHTML();
  scroll = box.querySelector('.dtable-wrap');
  if (scroll) { scroll.scrollTop = pos[0]; scroll.scrollLeft = pos[1]; }
}

var centralData = [];
var centralTab = 0;
var centralMode = 'percent';

function loadCentralTable(t) {
  if (t.type === 'monthly') return loadMonthlyTable(t);
  if (t.type === 'ytdmonth') return loadYtdMonthTable(t);
  if (t.type === 'r52') return loadR52Table(t);
  var p = lastMonthYTD();
  var ly = { from: (p.year - 1) + '-01-01', to: p.year + '-01-01' };
  var d = '`' + CENTRAL_TAB_DATE + '`', v = '`' + CENTRAL_TAB_VALUE + '`';
  var inSpan = function (s) { return d + " >= '" + s.from + "' AND " + d + " < '" + s.to + "'"; };
  var groups = t.groupBy.map(function (g) { return '`' + g.column + '`'; }).join(', ');
  var k = t.groupBy.length;
  return sqlRows('SELECT ' + groups +
    ', SUM(CASE WHEN ' + inSpan(p.ytd) + ' THEN ' + v + ' ELSE 0 END)' +
    ', SUM(CASE WHEN ' + inSpan(p.lytd) + ' THEN ' + v + ' ELSE 0 END)' +
    ', SUM(CASE WHEN ' + inSpan(ly) + ' THEN ' + v + ' ELSE 0 END)' +
    (t.uniqueMembers ? ', COUNT(DISTINCT CASE WHEN ' + inSpan(p.ytd) + ' THEN `Parent Member Number` END)' : '') +
    ' FROM ' + DATASET + whereSQL([CENTRAL_LINES].concat(filterSQL(), inSpan({ from: ly.from, to: p.ytd.to }))) +
    ' GROUP BY ' + groups).then(function (rows) {
    var list = rows.map(function (r) {
      return { keys: r.slice(0, k).map(function (x) { return x === null ? '' : x; }),
        ytd: Number(r[k]) || 0, lytd: Number(r[k + 1]) || 0, ly: Number(r[k + 2]) || 0, members: Number(r[k + 3]) || 0 };
    });
    assignRank(list, 'ytd', 'rank');
    list.sort(function (a, b) { return a.rank - b.rank || String(a.keys[0]).localeCompare(String(b.keys[0])); });
    return { period: p, rows: list };
  });
}

function centralColumns(t) {
  var cols = [
    { label: 'Rank', width: 70, cell: function (r) { return r.rank; } },
    { label: 'Purchases YTD Last Month', cell: function (r) { return money(r.ytd); } },
    { label: 'Purchases LYTD Last Month', cell: function (r) { return money(r.lytd); } },
    { label: 'YTD Change', cell: function (r, mode) { return ytdChange(r, mode); } },
    { label: 'Unique Members', members: true, cell: function (r) { return count(r.members); } },
    { label: 'Purchases Last Year', cell: function (r) { return money(r.ly); } },
    { label: 'YTD vs LY Change', cell: function (r, mode) { return ytdChange({ ytd: r.ytd, lytd: r.ly }, mode); } }
  ];
  return cols.filter(function (c) { return !c.members || t.uniqueMembers; });
}

function r52Period() {
  var now = new Date(), r = activeRange();
  var end = r ? addDays(r.end, 1) : new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  var start = addDays(end, -364), priorStart = addDays(start, -364);
  return { r52: { from: isoDay(start), to: isoDay(end) }, prior: { from: isoDay(priorStart), to: isoDay(start) },
    start: start, end: addDays(end, -1), priorStart: priorStart, priorEnd: addDays(start, -1) };
}
function r52PeriodText(p) {
  return dayLabel(p.start, true) + ' – ' + dayLabel(p.end, true) + ' vs. ' + dayLabel(p.priorStart, true) + ' – ' + dayLabel(p.priorEnd, true);
}

function loadR52Table(t) {
  var p = r52Period();
  var d = '`' + CENTRAL_TAB_DATE + '`', v = '`' + CENTRAL_TAB_VALUE + '`';
  var inSpan = function (s) { return d + " >= '" + s.from + "' AND " + d + " < '" + s.to + "'"; };
  var groups = t.groupBy.map(function (g) { return '`' + g.column + '`'; }).join(', ');
  var k = t.groupBy.length;
  return sqlRows('SELECT ' + groups +
    ', SUM(CASE WHEN ' + inSpan(p.r52) + ' THEN ' + v + ' ELSE 0 END)' +
    ', SUM(CASE WHEN ' + inSpan(p.prior) + ' THEN ' + v + ' ELSE 0 END)' +
    (t.uniqueMembers ? ', COUNT(DISTINCT CASE WHEN ' + inSpan(p.r52) + ' THEN `Parent Member Number` END)' : '') +
    ' FROM ' + DATASET + whereSQL([CENTRAL_LINES].concat(filterSQL(), inSpan({ from: p.prior.from, to: p.r52.to }))) +
    ' GROUP BY ' + groups).then(function (rows) {
    var list = rows.map(function (r) {
      return { keys: r.slice(0, k).map(function (x) { return x === null ? '' : x; }),
        r52: Number(r[k]) || 0, prior: Number(r[k + 1]) || 0, members: Number(r[k + 2]) || 0 };
    });
    assignRank(list, 'r52', 'rank');
    list.sort(function (a, b) { return a.rank - b.rank || String(a.keys[0]).localeCompare(String(b.keys[0])); });
    return { period: p, rows: list };
  });
}

function r52Columns(t) {
  var cols = [
    { label: 'Rank R52', width: 90, cell: function (r) { return r.rank; } },
    { label: 'Purchases R52', cell: function (r) { return money(r.r52); } },
    { label: 'Purchases Prior R52', cell: function (r) { return money(r.prior); } },
    { label: 'R52 Dollars Change', cell: function (r) { return ytdChange({ ytd: r.r52, lytd: r.prior }, 'dollars'); } },
    { label: 'Unique Members', members: true, cell: function (r) { return count(r.members); } }
  ];
  return cols.filter(function (c) { return !c.members || t.uniqueMembers; });
}

function centralTableHTML(t, d, mode) {
  var head = '<h3 class="subtable__title">' + esc(t.title) + '</h3>';
  if (d === 'loading' || d === undefined) return head + '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return head + '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return head + '<p class="kpicard__msg">Could not load this table. See the error details above.</p>';
  if (!d || !d.rows.length) return head + '<p class="kpicard__msg">No purchases match the current filters.</p>';
  if (t.type === 'monthly') return monthlyTableHTML(t, d, mode);
  if (t.type === 'ytdmonth') return ytdMonthTableHTML(t, d);
  var p = d.period, r52 = t.type === 'r52', cols = r52 ? r52Columns(t) : centralColumns(t);
  var minW = t.groupBy.reduce(function (w, g) { return w + fw(g.width || 200); }, 0) +
    cols.reduce(function (w, c) { return w + fw(c.width || 125); }, 0);
  return head +
    '<p class="kpicard__period">' + d.rows.length.toLocaleString('en-US') + ' ' + esc(t.noun) + ' · ' +
      (r52 ? esc(r52PeriodText(p)) + ' (52 weeks through yesterday)'
        : 'Jan – ' + esc(monthYear(p.year, p.month)) + ' vs. Jan – ' + esc(monthYear(p.year - 1, p.month)) +
          ' (through last complete month); Last Year = all of ' + (p.year - 1)) + '</p>' +
    '<div class="dtable-wrap"><table class="dtable" style="min-width:' + minW + 'px">' +
      '<colgroup>' + t.groupBy.map(function (g) { return '<col style="width:' + fw(g.width || 200) + 'px">'; }).join('') +
        cols.map(function (c) { return '<col style="width:' + fw(c.width || 125) + 'px">'; }).join('') + '</colgroup>' +
      '<thead><tr>' + t.groupBy.map(function (g) { return '<th>' + esc(g.label || g.column) + '</th>'; }).join('') +
        cols.map(function (c) { return '<th class="num">' + esc(c.label) + '</th>'; }).join('') + '</tr></thead>' +
      '<tbody>' + shownRows('central-' + t.title, d.rows).map(function (r) {
        return '<tr>' + r.keys.map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') +
          cols.map(function (c) { return '<td class="num">' + esc(c.cell(r, mode)) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody>' +
    '</table></div>' + moreRowsHTML('central-' + t.title, d.rows.length, t.noun);
}

var monthlyYears = {};
var monthlyOpen = {};
var monthlyKeys = {};
function yearsFor(t) { return monthlyYears[t.title] || (monthlyYears[t.title] = [new Date().getFullYear()]); }
function openFor(t) { return monthlyOpen[t.title] || (monthlyOpen[t.title] = {}); }
function monthlyButton(table, attr, value) {
  return Array.prototype.filter.call(document.querySelectorAll('[' + attr + '="' + value + '"]'), function (b) {
    return b.getAttribute('data-monthly-table') === table;
  })[0];
}
var HEAT_STEPS = 5;

function monthlyYearHTML(t) {
  var Y = new Date().getFullYear(), btns = '';
  for (var y = Y - t.years + 1; y <= Y; y++) {
    var on = yearsFor(t).indexOf(y) !== -1;
    btns += '<button type="button" data-monthly-table="' + esc(t.title) + '" data-monthly-year="' + y + '" aria-pressed="' + on + '"' + (on ? ' class="is-active"' : '') + '>' + y + '</button>';
  }
  return '<div class="seg" role="group" aria-label="' + esc(t.title) + ': years shown (one or more)">' + btns + '</div>';
}

function loadMonthlyTable(t) {
  var Y = new Date().getFullYear(), first = Y - t.years + 1;
  var d = '`' + CENTRAL_TAB_DATE + '`', v = '`' + CENTRAL_TAB_VALUE + '`';
  var groups = t.groupBy.map(function (g) { return '`' + g.column + '`'; }).join(', ');
  var k = t.groupBy.length, yr = 'YEAR(' + d + ')', mo = 'MONTH(' + d + ')';
  return sqlRows('SELECT ' + groups + ', ' + yr + ', ' + mo + ', SUM(' + v + ') FROM ' + DATASET +
    whereSQL([CENTRAL_LINES].concat(filterSQL(), d + " >= '" + first + "-01-01' AND " + d + " < '" + (Y + 1) + "-01-01'")) +
    ' GROUP BY ' + groups + ', ' + yr + ', ' + mo).then(function (rows) {
    var years = [];
    for (var y = first; y <= Y; y++) years.push(y);
    var byKey = {}, list = [];
    rows.forEach(function (r) {
      var keys = r.slice(0, k).map(function (x) { return x === null ? '' : x; }), id = keys.join('\u0000');
      var row = byKey[id];
      if (!row) {
        row = byKey[id] = { id: id, keys: keys, v: {}, max: 0 };
        years.forEach(function (yy) { row.v[yy] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; });
        list.push(row);
      }
      var val = Number(r[k + 2]) || 0, year = Number(r[k]), m = Number(r[k + 1]);
      if (row.v[year] && m >= 1 && m <= 12) row.v[year][m - 1] += val;
    });
    list.forEach(function (row) {
      years.forEach(function (yy) { row.v[yy].forEach(function (x) { if (x > row.max) row.max = x; }); });
    });
    return { years: years, thisYear: Y, thisMonth: new Date().getMonth() + 1, rows: list };
  });
}

function monthsIn(d, year) { return year === d.thisYear ? d.thisMonth : 12; }
function sumMonths(arr, n) { var s = 0; for (var i = 0; i < n; i++) s += arr[i]; return s; }

function changeBadge(cur, prior, mode) {
  if (prior === null || (!cur && !prior)) return '';
  var diff = cur - prior;
  if (mode !== 'dollars' && !prior) return '<span class="mbadge mbadge--up">new</span>';
  var up = diff >= 0;
  var text = mode === 'dollars' ? (up ? '+' : '-') + money(Math.abs(diff), true) : pct(diff / Math.abs(prior), 0);
  return '<span class="mbadge mbadge--' + (up ? 'up' : 'down') + '"><span aria-hidden="true">' + (up ? '&#9650;' : '&#9660;') + '</span><span class="sr-only">' + (up ? 'up ' : 'down ') + '</span> ' + esc(text.replace(/^[+-]/, '')) + '</span>';
}

function monthlyCells(d, row, year, mode) {
  var prior = row.v[year - 1] || null, n = monthsIn(d, year);
  var cells = row.v[year].map(function (val, i) {
    if (i >= n) return '<td class="mcell is-future" title="' + MONTHS[i] + ' ' + year + ': not yet">&ndash;</td>';
    var level = val > 0 && row.max > 0 ? Math.max(1, Math.ceil(val / row.max * HEAT_STEPS)) : 0;
    var pv = prior ? prior[i] : null;
    var tip = MONTHS[i] + ' ' + year + (year === d.thisYear && i === n - 1 ? ' (month to date)' : '') + ': ' + money(val) +
      (pv !== null ? ' | ' + MONTHS[i] + ' ' + (year - 1) + ': ' + money(pv) : '');
    return '<td class="mcell hm' + level + '" title="' + esc(tip) + '"><span class="mcell__v">' + (val ? esc(money(val, true)) : '&ndash;') + '</span>' +
      changeBadge(val, pv, mode) + '</td>';
  });
  var total = sumMonths(row.v[year], n), priorTotal = prior ? sumMonths(prior, n) : null;
  return cells.join('') + '<td class="num mtotal">' + esc(money(total)) + '</td>' +
    '<td class="num">' + changeBadge(total, priorTotal, mode) + '</td>';
}

function monthlyTableHTML(t, d, mode) {
  var ys = d.years.filter(function (y) { return yearsFor(t).indexOf(y) !== -1; }).reverse();
  if (!ys.length) ys = [d.thisYear];
  var year = ys[0], multi = ys.length > 1;
  var n = monthsIn(d, year), k = t.groupBy.length;
  var rows = d.rows.map(function (r) { return { r: r, total: sumMonths(r.v[year], n) }; })
    .filter(function (x) { return x.total || x.r.max; })
    .sort(function (a, b) { return b.total - a.total || String(a.r.keys[k - 1]).localeCompare(String(b.r.keys[k - 1])); });
  var total = rows.length, moreKey = 'central-' + t.title;
  rows = shownRows(moreKey, rows);
  monthlyKeys[t.title] = rows.map(function (x) { return x.r.id; });
  var legend = '<span class="mlegend" aria-hidden="true">Lower' + [1, 2, 3, 4, 5].map(function (s) { return '<i class="hm' + s + '"></i>'; }).join('') + 'Higher</span>';
  var stickW = t.groupBy.map(function (g) { return fw(g.width || 160); });
  var minW = stickW.reduce(function (a, b) { return a + b; }, 0) + 12 * fw(92) + fw(120) + fw(90);
  var stick = function (i) { return ' class="mstick" style="left:' + stickW.slice(0, i).reduce(function (a, b) { return a + b; }, 0) + 'px"'; };

  var grand = monthlyGrandTotal(t, d);
  var grandRows = ys.map(function (y, yi) {
    return '<tr class="mgrand' + (yi === ys.length - 1 ? ' mgrand--last' : '') + '">' + grand.keys.map(function (key, j) {
      return '<td' + stick(j) + '>' + (multi && j === k - 1 ? '<span class="msub__year">' + y + '</span>' : '') + (yi ? '' : esc(key)) + '</td>';
    }).join('') + monthlyCells(d, grand, y, mode) + '</tr>';
  }).join('');

  var multiBody = function () {
    return rows.map(function (x) {
      var r = x.r;
      return ys.map(function (y, yi) {
        return '<tr class="' + (yi ? 'msub' : 'mrow is-open') + '">' + r.keys.map(function (key, j) {
          return '<td' + stick(j) + '>' + (j === k - 1 ? '<span class="msub__year">' + y + '</span>' : '') + (yi ? '' : esc(key)) + '</td>';
        }).join('') + monthlyCells(d, r, y, mode) + '</tr>';
      }).join('');
    }).join('');
  };

  var body = multi ? multiBody() : rows.map(function (x, i) {
    var r = x.r, open = !!openFor(t)[r.id];
    var html = '<tr class="mrow' + (open ? ' is-open' : '') + '">' +
      r.keys.map(function (key, j) {
        return '<td' + stick(j) + '>' + (j === 0
          ? '<button type="button" class="mexpand" data-monthly-table="' + esc(t.title) + '" data-monthly-open="' + i + '" aria-expanded="' + open + '" aria-label="' + (open ? 'Hide' : 'Show') + ' all years for ' + esc(r.keys[k - 1]) + '">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>'
          : '') + esc(key) + '</td>';
      }).join('') + monthlyCells(d, r, year, mode) + '</tr>';
    if (open) {
      html += d.years.slice().reverse().map(function (y) {
        return '<tr class="msub' + (y === year ? ' is-current' : '') + '">' +
          r.keys.map(function (key, j) { return '<td' + stick(j) + '>' + (j === k - 1 ? '<span class="msub__year">' + y + '</span>' : '') + '</td>'; }).join('') +
          monthlyCells(d, r, y, mode) + '</tr>';
      }).join('');
    }
    return html;
  }).join('');

  return '<h3 class="subtable__title">' + esc(t.title) + '</h3>' +
    '<div class="mbar">' +
      '<p class="kpicard__period">' + total.toLocaleString('en-US') + ' ' + esc(t.noun) + ' · ' + (multi
        ? ys.slice().reverse().join(', ') + ', newest first, sorted by ' + year + ' total' +
          (ys.indexOf(d.thisYear) !== -1 ? ' · ' + d.thisYear + ' through ' + MONTHS[d.thisMonth - 1] + ' (month to date)' : '') +
          ' · badges compare with the same month a year earlier</p>'
        : year + (year === d.thisYear ? ' through ' + MONTHS[n - 1] + ' (month to date)' : '') + ' · badges compare with the same month of ' + (year - 1) +
          ' · select ▸ to see every year</p>') +
      '<div class="mbar__right">' + legend + monthlyYearHTML(t) + '</div>' +
    '</div>' +
    '<div class="dtable-wrap"><table class="dtable mtable" style="min-width:' + minW + 'px">' +
      '<colgroup>' + stickW.map(function (w) { return '<col style="width:' + w + 'px">'; }).join('') +
        new Array(13).join('<col style="width:' + fw(92) + 'px">') + '<col style="width:' + fw(120) + 'px"><col style="width:' + fw(90) + 'px"></colgroup>' +
      '<thead><tr>' + t.groupBy.map(function (g, j) { return '<th' + stick(j) + '>' + esc(g.label || g.column) + '</th>'; }).join('') +
        MONTHS.map(function (m) { return '<th class="num">' + m + '</th>'; }).join('') +
        (multi ? '<th class="num">Year total</th><th class="num">vs prior year</th>'
          : '<th class="num">Total ' + year + '</th><th class="num">vs ' + (year - 1) + '</th>') + '</tr></thead>' +
      '<tbody>' + grandRows + body + '</tbody>' +
    '</table></div>' + moreRowsHTML(moreKey, total, t.noun);
}

function hasMeasure(t, key) { return t.measures.some(function (m) { return m.key === key; }); }

function loadYtdMonthTable(t) {
  var Y = new Date().getFullYear(), M = new Date().getMonth() + 1;
  var d = '`' + CENTRAL_TAB_DATE + '`', v = 'SUM(`' + CENTRAL_TAB_VALUE + '`)', pm = 'COUNT(DISTINCT `Parent Member Number`)';
  var groups = t.groupBy.map(function (g) { return '`' + g.column + '`'; }).join(', ');
  var k = t.groupBy.length, mo = 'MONTH(' + d + ')', members = hasMeasure(t, 'members');
  var where = whereSQL([CENTRAL_LINES].concat(filterSQL(), d + " >= '" + Y + "-01-01' AND " + d + " < '" + (Y + 1) + "-01-01'"));
  var q = function (select, by) { return sqlRows('SELECT ' + select + ' FROM ' + DATASET + where + (by ? ' GROUP BY ' + by : '')); };
  return Promise.all([
    q(groups + ', ' + mo + ', ' + v + (members ? ', ' + pm : ''), groups + ', ' + mo),
    members ? q(groups + ', ' + pm, groups) : null,
    members ? q(mo + ', ' + pm, mo) : null,
    members ? q(pm) : null
  ]).then(function (res) {
    var blank = function () { return { dollars: 0, members: 0 }; };
    var months = function () { var a = []; for (var i = 0; i < 12; i++) a.push(blank()); return a; };
    var byKey = {}, list = [];
    var rowFor = function (r) {
      var keys = r.slice(0, k).map(function (x) { return x === null ? '' : x; }), id = keys.join('\u0000');
      if (!byKey[id]) list.push(byKey[id] = { keys: keys, m: months(), total: blank() });
      return byKey[id];
    };
    res[0].forEach(function (r) {
      var row = rowFor(r), m = Number(r[k]), val = Number(r[k + 1]) || 0;
      if (m < 1 || m > 12) return;
      row.m[m - 1].dollars += val;
      row.total.dollars += val;
      if (members) row.m[m - 1].members = Number(r[k + 2]) || 0;
    });
    if (res[1]) res[1].forEach(function (r) { rowFor(r).total.members = Number(r[k]) || 0; });
    var grand = { keys: t.groupBy.map(function (g, j) { return j ? '' : 'Grand total'; }), m: months(), total: blank() };
    list.forEach(function (row) {
      row.m.forEach(function (c, i) { grand.m[i].dollars += c.dollars; });
      grand.total.dollars += row.total.dollars;
    });
    if (res[2]) res[2].forEach(function (r) { var m = Number(r[0]); if (m >= 1 && m <= 12) grand.m[m - 1].members = Number(r[1]) || 0; });
    if (res[3] && res[3][0]) grand.total.members = Number(res[3][0][0]) || 0;
    list.sort(function (a, b) { return b.total.dollars - a.total.dollars || String(a.keys[k - 1]).localeCompare(String(b.keys[k - 1])); });
    return { year: Y, month: M, rows: list, grand: grand };
  });
}

var YTD_MEASURES = {
  dollars: { width: 116, cell: function (c) { return money(c.dollars); }, xl: function (c) { return { v: c.dollars, z: XL_MONEY }; } },
  members: { width: 96, cell: function (c) { return count(c.members); }, xl: function (c) { return { v: c.members, z: XL_INT }; } },
  share: {
    width: 96,
    cell: function (c, all) { return all.dollars ? (c.dollars / all.dollars * 100).toFixed(2) + '%' : ''; },
    xl: function (c, all) { return { v: all.dollars ? c.dollars / all.dollars : null, z: XL_PCT }; }
  }
};

function ytdGroups(d) {
  return MONTHS.slice(0, d.month).map(function (m, i) {
    return { label: m + (i === d.month - 1 ? ' (MTD)' : ''), get: function (r) { return r.m[i]; }, all: d.grand.m[i] };
  }).concat({ label: 'YTD Total', get: function (r) { return r.total; }, all: d.grand.total });
}

function ytdMonthTableHTML(t, d) {
  var k = t.groupBy.length, groups = ytdGroups(d), key = 'central-' + t.title;
  var groupW = t.measures.reduce(function (w, m) { return w + fw(YTD_MEASURES[m.key].width); }, 0);
  var minW = t.groupBy.reduce(function (w, g) { return w + fw(g.width || 160); }, 0) + groups.length * groupW;
  var cells = function (r) {
    return groups.map(function (g) {
      return t.measures.map(function (m, j) {
        return '<td class="num' + (j ? '' : ' gstart') + '">' + esc(YTD_MEASURES[m.key].cell(g.get(r), g.all)) + '</td>';
      }).join('');
    }).join('');
  };
  var row = function (r, cls) {
    return '<tr' + (cls ? ' class="' + cls + '"' : '') + '>' + r.keys.map(function (x) { return '<td>' + esc(x) + '</td>'; }).join('') + cells(r) + '</tr>';
  };
  return '<h3 class="subtable__title">' + esc(t.title) + '</h3>' +
    '<p class="kpicard__period">' + d.rows.length.toLocaleString('en-US') + ' ' + esc(t.noun) + ' · Jan – ' + esc(monthYear(d.year, d.month)) +
      ' (' + MONTHS[d.month - 1] + ' is month to date)' + (hasMeasure(t, 'members') ? ' · Unique Members = distinct Parent Member Number' : '') +
      (hasMeasure(t, 'share') ? ' · % of Total = share of the Grand total that month' : '') + '</p>' +
    '<div class="dtable-wrap"><table class="dtable dtable--grouped" style="min-width:' + minW + 'px">' +
      '<colgroup>' + t.groupBy.map(function (g) { return '<col style="width:' + fw(g.width || 160) + 'px">'; }).join('') +
        groups.map(function () { return t.measures.map(function (m) { return '<col style="width:' + fw(YTD_MEASURES[m.key].width) + 'px">'; }).join(''); }).join('') + '</colgroup>' +
      '<thead><tr class="grp"><th colspan="' + k + '"></th>' +
        groups.map(function (g) { return '<th colspan="' + t.measures.length + '" class="gstart">' + esc(g.label) + '</th>'; }).join('') + '</tr>' +
      '<tr>' + t.groupBy.map(function (g) { return '<th>' + esc(g.label || g.column) + '</th>'; }).join('') +
        groups.map(function () { return t.measures.map(function (m, j) { return '<th class="num' + (j ? '' : ' gstart') + '">' + esc(m.label) + '</th>'; }).join(''); }).join('') + '</tr></thead>' +
      '<tbody>' + row(d.grand, 'gtotal') + shownRows(key, d.rows).map(function (r) { return row(r); }).join('') + '</tbody>' +
    '</table></div>' + moreRowsHTML(key, d.rows.length, t.noun);
}

function monthlyGrandTotal(t, d) {
  var grand = { id: '', keys: t.groupBy.map(function () { return ''; }), v: {}, max: 0 };
  grand.keys[t.groupBy.length - 1] = 'Grand total';
  d.years.forEach(function (y) {
    var sum = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    d.rows.forEach(function (r) { r.v[y].forEach(function (x, m) { sum[m] += x; }); });
    sum.forEach(function (x) { if (x > grand.max) grand.max = x; });
    grand.v[y] = sum;
  });
  return grand;
}

function centralCardHTML() {
  var tab = CENTRAL_TABS[centralTab], mode = centralMode;
  var segBtn = function (m, label) {
    return '<button type="button" data-central-mode="' + m + '" aria-pressed="' + (mode === m) + '"' +
      (mode === m ? ' class="is-active"' : '') + '>' + label + '</button>';
  };
  var head = '<div class="tablecard__head">' +
    '<div class="tabs" role="tablist" aria-label="Central Billing tables">' + CENTRAL_TABS.map(function (t, n) {
      var on = n === centralTab;
      return '<button type="button" role="tab" id="centralTab-' + n + '" aria-controls="centralPanel" aria-selected="' + on + '" tabindex="' + (on ? 0 : -1) + '"' +
        (on ? ' class="is-active"' : '') + ' data-central-tab="' + n + '">' + esc(t.title) + '</button>';
    }).join('') + '</div>' +
    (tab.tables.some(function (t) { return t.type !== 'ytdmonth' && t.type !== 'r52'; }) ? '<div class="seg" role="group" aria-label="Change columns show">' + segBtn('percent', '% change') + segBtn('dollars', '$ change') + '</div>' : '') + '</div>';
  var loading = (centralData[centralTab] || []).some(function (d) { return d === 'loading'; });
  var filters = TAB_FILTERS.map(function (f, j) {
    if (f.tab !== centralTab) return '';
    var n = FILTERS.length + j;
    return mselHTML(f, n, filterOptions[n] ? filterLabel(n, state.filters[f.column]) : loading ? 'Loading…' : 'Not available');
  }).join('');
  var body = tab.tables.length
    ? tab.tables.map(function (t, i) { return '<div class="subtable">' + centralTableHTML(t, tabFilteredData(centralTab, i), mode) + '</div>'; }).join('')
    : '<p class="kpicard__msg">This tab is not set up yet.</p>';
  return head + '<div id="centralPanel" role="tabpanel" aria-labelledby="centralTab-' + centralTab + '">' +
    (filters ? '<div class="filters tabfilters">' + filters + '</div>' : '') + body + '</div>';
}

function columnIndex(t, column) {
  return (t.groupBy || []).map(function (g) { return g.column; }).indexOf(column);
}

function tabFilterCols(t, f) {
  var cs = f.columns.map(function (col) { return columnIndex(t, col); });
  return cs.indexOf(-1) === -1 ? cs : null;
}
function tabFilterValue(r, cs) {
  return cs.map(function (c) { return String(r.keys[c]).trim(); }).filter(Boolean).join(' - ');
}

function setTabFilterOptions() {
  TAB_FILTERS.forEach(function (f, j) {
    var seen = {}, loaded = false;
    CENTRAL_TABS[f.tab].tables.forEach(function (t, i) {
      var d = (centralData[f.tab] || [])[i], cs = tabFilterCols(t, f);
      if (!d || typeof d !== 'object' || !cs) return;
      loaded = true;
      d.rows.forEach(function (r) { var v = tabFilterValue(r, cs); if (v) seen[v] = true; });
    });
    filterOptions[FILTERS.length + j] = loaded ? Object.keys(seen).sort(function (a, b) { return a.localeCompare(b); }) : undefined;
  });
}

function tabFilterRows(tabN, t, rows) {
  var tests = TAB_FILTERS.map(function (f) {
    var sel = state.filters[f.column], cs = tabFilterCols(t, f);
    return f.tab === tabN && sel && sel.length && cs ? { cs: cs, s: selectedSet(sel) } : null;
  }).filter(Boolean);
  if (!tests.length) return rows;
  return rows.filter(function (r) { return tests.every(function (x) { return x.s[tabFilterValue(r, x.cs)]; }); });
}

function tabFilteredData(tabN, i) {
  var d = (centralData[tabN] || [])[i];
  if (!d || typeof d !== 'object') return d;
  var copy = {};
  for (var key in d) copy[key] = d[key];
  copy.rows = tabFilterRows(tabN, CENTRAL_TABS[tabN].tables[i], d.rows);
  return copy;
}

function drawCentralCard(keepScroll) {
  var box = document.getElementById('centralCard');
  if (!box) return;
  if (openFilter && openFilter.n >= FILTERS.length) closeFilterPanel(false, true);
  setTabFilterOptions();
  var pos = keepScroll ? Array.prototype.map.call(box.querySelectorAll('.dtable-wrap'), function (w) { return [w.scrollTop, w.scrollLeft]; }) : [];
  box.innerHTML = centralCardHTML();
  Array.prototype.forEach.call(box.querySelectorAll('.dtable-wrap'), function (w, i) {
    if (pos[i]) { w.scrollTop = pos[i][0]; w.scrollLeft = pos[i][1]; }
  });
}

var jamesData = [];
var jamesTab = [];

function jamesTables(row) {
  var card = function (c) { return (c.measure || c.chart || c.gauge || c.combo) && !c.todo ? c : null; };
  if (row.parts) return row.parts.map(function (p) { return p.stack ? (p.stack.some(card) ? p : null) : p.table || card(p); });
  if (row.cards) return row.cards.map(card);
  return row.tabs ? row.tabs.map(function (tab) { return tab.table || null; }) : [row.table || null];
}

function jamesColumns(dataset) {
  var out = [];
  var names = function (sql) { String(sql || '').replace(/`([^`]+)`/g, function (m, name) { out.push(name); }); };
  JAMES_ROWS.forEach(function (row) {
    [].concat.apply([], jamesTables(row).map(function (t) { return t && t.stack ? t.stack.filter(function (c) { return c.measure && !c.todo; }) : [t]; })).forEach(function (t) {
      if (!t || (t.dataset || JAMES_DATASET) !== dataset) return;
      (t.where || []).forEach(names);
      if (t.gauge) { [t.gauge.actual, t.gauge.budget, t.gauge.lines].forEach(names); out.push(t.gauge.column, t.gauge.dateColumn); return; }
      if (t.combo) { t.combo.series.forEach(function (s) { names(s.cond(new Date().getFullYear())); }); names(t.combo.lines); names(t.combo.filter(new Date().getFullYear())); out.push(t.combo.column, t.combo.dateColumn, t.combo.yearColumn); return; }
      if (t.chart) { out.push(t.chart.dateColumn); names(t.chart.value); return; }
      if (!t.allRows) out.push(t.dateColumn || JAMES_DATE);
      if (t.groupBy) out.push(t.groupBy.column);
      (t.drill || []).forEach(function (L) { L.group.forEach(function (g) { if (!g.names) out.push(g.column); }); });
      (t.measure ? [t.measure] : t.columns).forEach(function (c) { [c.sum, c.num, c.den, c.avg].forEach(names); });
    });
  });
  return out.filter(function (c, i) { return out.indexOf(c) === i; });
}

function jamesPeriod(t) {
  var now = new Date(), whole = t.period === 'monthOr1st', last7 = t.period === 'last7';
  var last = t.period === 'lastMonth' || (whole && now.getDate() === 1);
  var y = now.getFullYear(), m = now.getMonth() - (last ? 1 : 0);
  var monthStart = new Date(Date.UTC(y, m, 1)), monthEnd = new Date(Date.UTC(y, m + 1, 1));
  var tomorrow = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  var past = t.period === 'beforeToday';
  var from = t.period === 'ytd' ? new Date(Date.UTC(y, 0, 1)) : last7 ? addDays(tomorrow, -7) : past ? new Date(Date.UTC(1900, 0, 1)) : monthStart;
  var to = last || whole ? monthEnd : last7 ? tomorrow : new Date(Date.UTC(y, m, now.getDate()));
  var year = monthStart.getUTCFullYear(), jan1 = function (yr) { return new Date(Date.UTC(yr, 0, 1)); };
  return { year: from.getUTCFullYear(), month: from.getUTCMonth() + 1, last: last, wholeMonth: whole, last7: last7, beforeToday: past,
    ty: { from: from, to: to }, ly: { from: yearAgo(from), to: yearAgo(to) },
    fullMonth: { from: monthStart, to: monthEnd }, fullYear: { from: jan1(year), to: jan1(year + 1) }, lastYear: { from: jan1(year - 1), to: jan1(year) },
    throughToday: { from: from, to: tomorrow },
    toMonthEnd: { from: from, to: monthEnd } };
}
function jamesSpanSQL(s, dateColumn) {
  var d = '`' + (dateColumn || JAMES_DATE) + '`';
  return d + " >= '" + isoDay(s.from) + "' AND " + d + " < '" + isoDay(s.to) + "'";
}
function jamesPeriodText(t, p) {
  if (p.wholeMonth) return monthYear(p.year, p.month) + (p.last ? ' (today is the 1st, so last month)' : ', whole month');
  var span = function (s) { return dayLabel(s.from) + ' – ' + dayLabel(addDays(s.to, -1), true); };
  if (p.last7) return span(p.ty) + ' (last 7 days, including today)';
  if (p.beforeToday) return 'Requested ship date before ' + dayLabel(p.ty.to, true);
  var uses = function (s) { return t.columns.some(function (c) { return c.span === s && !c.prorate; }); };
  var proNote = '';
  if (t.columns.some(function (c) { return c.prorate; }) && !p.last) {
    var dd = function (a, b) { return Math.round((b - a) / 86400000); }, mon = p.fullMonth.from;
    var before = p.ty.from < mon ? monthYear(p.year, 1).split(' ')[0] + ' – ' + monthYear(p.year, mon.getUTCMonth()).split(' ')[0] + ' in full + ' : '';
    proNote = '; budget prorated = ' + before + dd(mon, p.ty.to) + ' of ' + dd(mon, p.fullMonth.to) + ' days of ' + monthYear(mon.getUTCFullYear(), mon.getUTCMonth() + 1);
  }
  var labels = function (s) { return t.columns.filter(function (c) { return c.span === s; }).map(function (c) { return c.label; }).join(' and '); };
  return span(p.ty) + (uses('ly') ? ' vs. ' + span(p.ly) + ' (LY)' : '') + (p.last ? '' : ', through yesterday') + proNote +
    (uses('fullMonth') && !p.last ? '; budget = all of ' + monthYear(p.year, p.month) : '') +
    (uses('fullYear') ? '; budget = all of ' + p.fullYear.from.getUTCFullYear() : '') +
    (uses('lastYear') ? '; ' + labels('lastYear') + ' = all of ' + p.lastYear.from.getUTCFullYear() : '') +
    (uses('throughToday') ? '; ' + labels('throughToday') + ' through today' : '');
}

function jamesParts(c, p, dateColumn) {
  var inSpan = function (e) { return 'CASE WHEN ' + jamesSpanSQL(p[c.span || 'ty'], dateColumn) + ' THEN ' + e + ' END'; };
  if (c.calc) return [];
  if (c.prorate) {
    var d = '`' + (dateColumn || JAMES_DATE) + '`', f = jamesProrate(p);
    inSpan = function (e) {
      return 'CASE WHEN ' + jamesSpanSQL(p.toMonthEnd, dateColumn) + ' THEN (' + e + ') * (CASE WHEN ' + d + " >= '" + isoDay(p.fullMonth.from) + "' THEN " + f + ' ELSE 1 END) END';
    };
  }
  if (c.sum) return ['SUM(' + inSpan(c.sum) + ')'];
  if (c.num) return ['SUM(' + inSpan(c.num) + ')', 'SUM(' + inSpan(c.den) + ')'];
  return ['SUM(' + inSpan(c.avg) + ')', 'COUNT(' + inSpan(c.avg) + ')'];
}
function jamesProrate(p) {
  var day = 86400000, m = p.fullMonth, days = function (a, b) { return Math.round((b - a) / day); };
  var n = days(m.from, m.to), f = n ? Math.max(0, Math.min(1, days(m.from, p.ty.to) / n)) : 0;
  return f.toFixed(6);
}
function jamesValues(t, sums) {
  var by = {};
  var vals = t.columns.map(function (c, i) {
    var s = sums[i];
    var v = c.calc ? null : c.sum ? s[0] : c.num ? ratio(s[0], s[1]) : s[1] ? s[0] / s[1] : null;
    if (c.key) by[c.key] = v;
    return v;
  });
  t.columns.forEach(function (c, i) {
    if (!c.calc) return;
    vals[i] = c.calc(by);
    if (c.key) by[c.key] = vals[i];
  });
  return vals;
}
function addNull(a, b) { return a === null ? b : b === null ? a : a + b; }

function jamesLevel(t, picks) {
  return t.drill ? t.drill[Math.min((picks || []).length, t.drill.length - 1)]
    : { group: [{ label: t.groupBy.label || t.groupBy.column, column: t.groupBy.column, date: t.groupBy.date }] };
}
function jamesAt(t, picks) {
  var L = jamesLevel(t, picks);
  if (!L.columns && !L.rename && !L.hideBudget) return t;
  var c = {};
  Object.keys(t).forEach(function (k) { c[k] = t[k]; });
  c.columns = (L.columns || t.columns).map(function (col) {
    var to = L.rename && L.rename[col.label], hide = L.hideBudget && col.budget;
    if (!to && !hide) return col;
    var x = {};
    Object.keys(col).forEach(function (k) { x[k] = col[k]; });
    if (to) x.label = to;
    if (hide) x.hidden = true;
    return x;
  });
  return c;
}
var jamesColCache = {};
function jamesResolve(group) {
  if (!group.some(function (g) { return g.names; })) return Promise.resolve(group.map(function (g) { return g.column; }));
  var ds = JAMES_DATASET;
  var p = jamesColCache[ds] || (jamesColCache[ds] = sqlTable('SELECT * FROM ' + ds + ' LIMIT 1', ds).then(function (r) { return r.columns; }, function () { delete jamesColCache[ds]; return null; }));
  var norm = function (s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); };
  return p.then(function (cols) {
    return group.map(function (g) {
      if (!g.names || !cols || !cols.length) return g.column;
      return [g.column].concat(g.names).map(function (n) { return cols.filter(function (c) { return norm(c) === norm(n); })[0]; }).filter(Boolean)[0] || null;
    });
  });
}
var jamesDrill = {};

function loadJamesTable(t, picks) {
  picks = (picks || []).slice();
  var L = jamesLevel(t, picks);
  return jamesResolve(L.group).then(function (found) { return loadJamesLevel(t, picks, found); });
}
function loadJamesLevel(t, picks, found) {
  var at0 = jamesAt(t, picks), L = jamesLevel(t, picks), G = L.group.length;
  var p = jamesPeriod(t), g = found.map(function (c) { return c ? '`' + c + '`' : 'NULL'; });
  var real = g.filter(function (x, j) { return found[j]; });
  var missing = L.group.filter(function (x, j) { return !found[j]; }).map(function (x) { return x.label; });
  var parts = at0.columns.map(function (c) { return jamesParts(c, p); });
  var spans = [];
  at0.columns.forEach(function (c) { var s = c.span || 'ty'; if (!c.calc && spans.indexOf(s) === -1) spans.push(s); });
  var selects = parts.filter(function (x) { return x.length; }).map(function (x) { return x.join(', '); });
  var conds = ['(' + spans.map(function (s) { return '(' + jamesSpanSQL(p[s]) + ')'; }).join(' OR ') + ')']
    .concat(picks.map(function (x) { return drillPickCond(x.column, x.value); }));
  return sqlTable('SELECT ' + g.join(', ') + ', ' + selects.join(', ') + ' FROM ' + JAMES_DATASET + whereSQL(conds) +
    ' GROUP BY ' + real.join(', ') + ' ORDER BY ' + real.join(', ') + (t.order === 'desc' ? ' DESC' : ''), JAMES_DATASET).then(function (res) {
    var totals = parts.map(function (x) { return x.map(function () { return null; }); });
    var rows = res.rows.map(function (r) {
      var at = G;
      var sums = parts.map(function (x, i) {
        var s = x.map(function (q, j) { var v = r[at + j]; return v === null ? null : Number(v); });
        at += s.length;
        totals[i] = totals[i].map(function (tv, j) { return addNull(tv, s[j]); });
        return s;
      });
      var keys = r.slice(0, G).map(function (v, j) { return !found[j] ? '' : v === null || v === undefined || String(v).trim() === '' ? '(Blank)' : String(v); });
      return { key: r[0], keys: keys, vals: jamesValues(at0, sums) };
    });
    if (t.drill && picks.length >= 1) {
      var shownIx = jamesShown(at0);
      rows = rows.filter(function (row) {
        return shownIx.some(function (j) { var v = row.vals[j]; return v !== null && !isNaN(v) && v !== 0; });
      });
    }
    if (L.sortBy) {
      var si = at0.columns.map(function (c) { return c.hidden ? null : c.key; }).indexOf(L.sortBy.key);
      if (si === -1) si = at0.columns.map(function (c) { return !c.hidden && c.format === 'money'; }).indexOf(true);
      if (si !== -1) rows.sort(function (a, b) {
        var x = a.vals[si], y = b.vals[si];
        if (x === y) return 0; if (x === null || isNaN(x)) return 1; if (y === null || isNaN(y)) return -1;
        return L.sortBy.desc ? y - x : x - y;
      });
    }
    return { period: p, rows: rows, total: jamesValues(at0, totals), level: t.drill ? picks.length : 0, picks: picks, missing: missing };
  });
}

function jamesCell(c, v) {
  if (v === null || isNaN(v)) return '';
  if (c.format === 'days') return v.toFixed(1) + (Math.abs(v) === 1 ? ' day' : ' days');
  return c.format === 'pct' ? (v * 100).toFixed(c.decimals != null ? c.decimals : 2) + '%' : money(v);
}
function jamesKey(t, v) {
  if (v === null) return '';
  var d = t.groupBy.date ? toDay(v) : null;
  return d ? dayLabel(d, true) : String(v);
}

function jamesShown(t) {
  return t.columns.map(function (c, i) { return c.hidden ? -1 : i; }).filter(function (i) { return i !== -1; });
}

function jamesBudgetFlag(t, p) {
  if (t.budgetFlag !== 'total') return '';
  var day = 86400000, mon = p.fullMonth.from, all = Math.round((p.fullMonth.to - mon) / day);
  var name = monthYear(mon.getUTCFullYear(), mon.getUTCMonth() + 1);
  if (t.period === 'ytd') {
    return '<div class="jflag jflag--total" role="note"><span class="jflag__tag">Total budget</span>' +
      '<span class="jflag__text"><strong>Budget = the whole of ' + p.fullYear.from.getUTCFullYear() + ' (all 12 months, 100% of the year\'s budget, not prorated)</strong></span></div>';
  }
  return '<div class="jflag jflag--total" role="note"><span class="jflag__tag">Total budget</span>' +
    '<span class="jflag__text"><strong>Budget = the whole of ' + esc(name) + ' (all ' + all + ' days, 100% of the month\'s budget, not prorated)</strong></span></div>';
}
function jamesColMark(t, c) {
  if (t.budgetFlag === 'prorated' && c.prorate) return 'prorated';
  if (t.budgetFlag === 'total' && (c.span === 'fullMonth' || c.span === 'fullYear')) return 'total';
  return '';
}
function jamesMarkText(c, m) { return m === 'prorated' ? 'Prorated' : m === 'total' ? (c.span === 'fullYear' ? 'Full year' : 'Full month') : ''; }
function jamesDrillNav(t, n, i) {
  var picks = jamesDrill[n + '-' + i] || [], at = picks.length, levels = t.drill;
  var go = function (k) { return ' data-jdrill-to="' + k + '" data-jrow="' + n + '" data-jtab="' + i + '"'; };
  var trail = ['<button type="button" class="sp-drill__crumb"' + (at ? go(0) : ' aria-current="true" disabled') + '>All ' + esc(levels[0].noun[1]) + '</button>']
    .concat(picks.map(function (x, j) {
      return '<button type="button" class="sp-drill__crumb"' + (j < at - 1 ? go(j + 1) : ' aria-current="true" disabled') + '>' + esc(x.value) + '</button>';
    }));
  var steps = '<div class="sp-steps"><span class="sp-steps__count">Level ' + (at + 1) + ' of ' + levels.length + '</span><ol aria-label="Drill levels">' +
    levels.map(function (x, k) {
      var inner = '<span class="sp-step__n" aria-hidden="true">' + (k + 1) + '</span>' + esc(x.name);
      if (k < at) return '<li class="is-done"><button type="button" class="sp-step"' + go(k) + ' title="Back to ' + esc(x.name) + '">' + inner + '</button></li>';
      return '<li><span class="sp-step' + (k === at ? ' is-current" aria-current="step' : '') + '">' + inner + '</span></li>';
    }).join('') + '</ol></div>';
  return '<div class="jdrill__nav"><nav class="sp-drill__trail" aria-label="Drill level">' + trail.join('<span class="sp-drill__sep" aria-hidden="true">›</span>') + '</nav>' + steps + '</div>';
}

function jamesTableHTML(t, d, what, n, i) {
  if (!t) return '<p class="kpicard__msg">This ' + what + ' is not set up yet.</p>';
  var drill = !!t.drill, head = (t.budgetFlag ? jamesBudgetFlag(t, jamesPeriod(t)) : '') + (drill ? jamesDrillNav(t, n, i) : '');
  if (d === 'loading' || d === undefined) return head + '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return head + '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return head + '<p class="kpicard__msg">Could not load this table. See the error details above.</p>';
  var L = jamesLevel(t, d.picks), G = L.group.length, next = drill && t.drill[d.level + 1];
  if (!d.rows.length) return head + '<p class="kpicard__msg">' + (drill && d.level ? 'No ' + esc(L.noun[1]) + ' for this selection in this period.' : 'No data yet for ' + esc(monthYear(d.period.year, d.period.month)) + '.') + '</p>';
  var tt = jamesAt(t, d.picks), shown = jamesShown(tt), rkey = 'executive-' + n + '-' + i;
  var tintClass = function (j) { return tt.tint && tt.columns[j].tint ? ' jtint--' + tt.columns[j].tint : ''; };
  var markClass = function (j) { var m = jamesColMark(tt, tt.columns[j]); return m ? ' jcol--' + m : ''; };
  var cells = function (vals) {
    return shown.map(function (j) {
      var text = jamesCell(tt.columns[j], vals[j]);
      var neg = tt.negativeRed && text.charAt(0) === '-' && /[1-9]/.test(text);
      return '<td class="num' + (neg ? ' neg' : '') + tintClass(j) + markClass(j) + '">' + esc(text) + '</td>';
    }).join('');
  };
  var keyWs = L.group.map(function (g) {
    return PHONE ? fw(g.date ? 96 : g.wide ? 170 : 120) : fw(g.date ? 130 : g.wide ? 280 : drill && G > 1 ? 130 : 200);
  }), colW = fw(PHONE ? 88 : 120);
  var total = '<tr class="gtotal"><td>Grand Total</td>' + new Array(G).join('<td></td>') + cells(d.total) + '</tr>';
  var rows = drill ? shownRows(rkey, d.rows) : d.rows;
  var lastWeek = null;
  var body = rows.map(function (r) {
    var keys = drill ? r.keys : [jamesKey(t, r.key)];
    var band = '';
    if (!drill && t.weeks && t.groupBy.date) {
      var wd = toDay(r.key), wk = wd ? jamesWeek(wd) : null;
      if (wk && wk.id !== lastWeek) { band = jamesWeekRow(wk, shown.length + G); lastWeek = wk.id; }
    }
    return band + '<tr>' + keys.map(function (v, k) {
      if (k === 0 && next) return '<td><button type="button" class="sp-drill__link" data-jdrill-pick="' + esc(v) + '" data-jrow="' + n + '" data-jtab="' + i + '" title="See the ' + esc(next.noun[1]) + ' in ' + esc(v) + '">' + esc(v) + '</button></td>';
      return '<td>' + esc(v) + '</td>';
    }).join('') + cells(r.vals) + '</tr>';
  }).join('');
  var where = (d.picks || []).map(function (x) { return x.value; }).reverse().join(', ');
  var hint = !drill ? '' : (d.level ? ' · ' + L.noun[1].charAt(0).toUpperCase() + L.noun[1].slice(1) + ' in ' + where + '.' : ' · By ' + L.noun[0] + '.') +
    (next ? ' Select one to see its ' + next.noun[1] + '.' : '');
  return head + '<p class="kpicard__period">' + d.rows.length.toLocaleString('en-US') + ' ' + esc(drill ? L.noun[d.rows.length === 1 ? 0 : 1] : t.noun) + ' · ' + esc(jamesPeriodText(tt, d.period)) + esc(hint) + '</p>' +
    '<p class="jswipe">Swipe the table sideways to see all ' + (shown.length + G) + ' columns. The first column stays put.</p>' +
    '<div class="dtable-wrap"><table class="dtable' + (tt.tint ? ' dtable--tint' : '') + '" style="min-width:' + (keyWs.reduce(function (a, b) { return a + b; }, 0) + shown.length * colW) + 'px">' +
      '<colgroup>' + keyWs.map(function (w) { return '<col style="width:' + w + 'px">'; }).join('') + new Array(shown.length + 1).join('<col style="width:' + colW + 'px">') + '</colgroup>' +
      '<thead><tr>' + L.group.map(function (g) { return '<th>' + esc(g.label || g.column) + '</th>'; }).join('') +
        shown.map(function (j) {
          var m = jamesColMark(tt, tt.columns[j]);
          return '<th class="num' + tintClass(j) + markClass(j) + '">' + esc(tt.columns[j].label) +
            (m ? '<span class="jcolmark jcolmark--' + m + '">' + jamesMarkText(tt.columns[j], m) + '</span>' : '') + '</th>';
        }).join('') + '</tr></thead>' +
      '<tbody>' + (tt.total === 'bottom' ? body + total : total + body) + '</tbody>' +
    '</table></div>' + (drill ? moreRowsHTML(rkey, d.rows.length, L.noun[1]) : '') +
    (d.missing && d.missing.length ? '<p class="kpicard__period">Not in the dataset, so blank: ' + esc(d.missing.join(', ')) + '.</p>' : '');
}
function jamesWeek(d) {
  var y = d.getUTCFullYear(), start = addDays(d, -d.getUTCDay()), jan1 = new Date(Date.UTC(y, 0, 1));
  var num = 1 + Math.round((start - addDays(jan1, -jan1.getUTCDay())) / 604800000);
  return { id: y + '-' + num, year: y, num: num, start: start, end: addDays(start, 6) };
}
function jamesWeekRow(wk, cols) {
  var opt = { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' };
  var today = new Date(), todayUTC = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  var range = wk.start.toLocaleDateString('en-US', opt) + ' – ' + wk.end.toLocaleDateString('en-US', opt) +
    (wk.end.getTime() >= todayUTC ? ' (in progress)' : '');
  return '<tr class="jweek"><td><span class="jweek__num">Week ' + wk.num + '</span></td><td colspan="' + (cols - 1) + '">' + esc(range) + '</td></tr>';
}
function jamesDrillGo(n, i, k, value) {
  var t = jamesTables(JAMES_ROWS[n])[i], key = n + '-' + i, picks = (jamesDrill[key] || []).slice(0, k);
  if (value !== undefined) picks.push({ column: t.drill[k].group[0].column, value: value });
  jamesDrill[key] = picks;
  delete rowLimits['executive-' + key];
  var box = document.getElementById('jamesRow-' + n), wrap = box && box.querySelector('.dtable-wrap');
  if (wrap) { wrap.scrollTop = 0; wrap.scrollLeft = 0; }
  if (!(window.domo && typeof domo.post === 'function')) { jamesData[n][i] = 'nodomo'; drawJamesRow(n); return; }
  jamesData[n][i] = 'loading';
  drawJamesRow(n);
  var load = state.pageLoad, mine = JSON.stringify(picks);
  var put = function (d) {
    if (load !== state.pageLoad || JSON.stringify(jamesDrill[key] || []) !== mine) return;
    jamesData[n][i] = d;
    drawJamesRow(n);
    var b = document.getElementById('jamesRow-' + n);
    var f = b && (b.querySelector('[data-jdrill-pick]') || b.querySelector('.sp-drill__trail [data-jdrill-to]'));
    if (f) f.focus({ preventScroll: true });
  };
  loadJamesTable(t, picks).then(put, function () { put('error'); });
}

function loadJamesCard(card) {
  var m = card.measure, p = jamesPeriod(card), ds = card.dataset || JAMES_DATASET;
  var span = jamesSpanSQL(p[m.span || 'ty'], card.dateColumn), parts = jamesParts(m, p, card.dateColumn);
  if (card.today || card.allRows) {
    var now = new Date();
    span = card.allRows ? null : '`' + (card.dateColumn || 'Date') + "` = '" + isoDay(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))) + "'";
    parts = m.sum ? ['SUM(' + m.sum + ')'] : m.num ? ['SUM(' + m.num + ')', 'SUM(' + m.den + ')'] : ['SUM(' + m.avg + ')', 'COUNT(' + m.avg + ')'];
  }
  return sqlTable('SELECT ' + parts.join(', ') + ' FROM ' + ds +
    whereSQL((span ? [span] : []).concat(card.where || [])), ds).then(function (res) {
    var r = res.rows[0] || [];
    var sums = parts.map(function (q, j) { return r[j] === null || r[j] === undefined ? null : Number(r[j]); });
    return { period: p, value: jamesValues({ columns: [m] }, [sums])[0] };
  });
}

function jamesCardTone(rules, v) {
  if (!rules || v === null || v === undefined || isNaN(Number(v))) return '';
  v = Number(v);
  for (var i = 0; i < rules.length; i++) {
    var r = rules[i];
    if ((r.gt === undefined || v > r.gt) && (r.lt === undefined || v < r.lt) &&
        (r.min === undefined || v >= r.min) && (r.max === undefined || v <= r.max)) return r.tone;
  }
  return '';
}
function jamesCardHTML(c, d) {
  var inner = jamesCardInner(c, d);
  if (!c.opens) return inner;
  return inner.replace('<h2 class="kpicard__title">' + esc(c.title) + '</h2>',
    '<h2 class="kpicard__title"><button type="button" class="jcard__open" data-open-report="' + esc(c.opens) + '" title="Open ' + esc(c.opens) + '">' + esc(c.title) + '</button></h2>') +
    '<p class="jcard__cue" aria-hidden="true">' + esc(c.opensCue || 'Open report') + ' ›</p>';
}
function jamesCardInner(c, d) {
  var head = '<h2 class="kpicard__title">' + esc(c.title) + '</h2>';
  if (!c.measure || c.todo) return head + '<p class="kpicard__msg">' + esc(c.todo || 'Not set up yet.') + '</p>';
  if (d === 'loading' || d === undefined) return head + '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return head + '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return head + '<p class="kpicard__msg">Could not load. See the error details above.</p>';
  var text = jamesCell(c.measure, d.value), tone = text ? jamesCardTone(c.colorRules, d.value) : '';
  var isMoney = text && c.measure.format === 'money', exact = text;
  if (isMoney) text = money(d.value, true);
  return head + '<p class="kpicard__period">' + esc(jamesCardPeriod(c, d)) + '</p>' +
    '<p class="jcard__value' + (tone ? ' jcard__value--' + tone : '') + '"' + (isMoney ? ' title="' + esc(exact) + '"' : '') + '>' + esc(text || '—') + '</p>' +
    (c.today && !text ? '<p class="kpicard__msg">No rows dated today yet.</p>' : '');
}
function loadJamesGauge(part) {
  var g = part.gauge, now = new Date(), y = now.getFullYear();
  var today = isoDay(new Date(Date.UTC(y, now.getMonth(), now.getDate()))), d = '`' + g.dateColumn + '`', col = '`' + g.column + '`';
  var sum = function (cond) { return 'SUM(CASE WHEN ' + cond + ' THEN ' + col + ' ELSE 0 END)'; };
  return sqlTable('SELECT ' + [
    sum(g.actual),
    sum('(' + g.budget + ') AND ' + d + " >= '" + y + "-01-01' AND " + d + " <= '" + today + "'"),
    sum('(' + g.budget + ') AND ' + d + " >= '" + y + "-01-01' AND " + d + " < '" + (y + 1) + "-01-01'")
  ].join(', ') + ' FROM ' + (part.dataset || JAMES_DATASET) + whereSQL([g.lines]), part.dataset || JAMES_DATASET).then(function (res) {
    var r = res.rows[0] || [], n = function (v) { return v === null || v === undefined ? 0 : Number(v) || 0; };
    var actual = n(r[0]), budget = n(r[1]);
    return { year: y, today: today, actual: actual, budget: budget, yearBudget: n(r[2]),
      left: actual < budget ? budget - actual : 0 };
  });
}
function jamesGaugeHTML(part, d) {
  var head = '<h2 class="kpicard__title">' + esc(part.title) + '</h2>';
  if (d === 'loading' || d === undefined) return head + '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return head + '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return head + '<p class="kpicard__msg">Could not load. See the error details above.</p>';
  var period = '<p class="kpicard__period">' + esc('Jan 1 – ' + dayLabel(toDay(d.today), true) + ' · Invoice lines (TY YTD) vs. Budget lines') + '</p>';
  if (!d.budget) return head + period + '<p class="kpicard__msg">No budget for this year to date.</p>';
  var p = d.actual / d.budget, ahead = d.left === 0;
  var stat = function (label, v) {
    return '<div class="progress__stat" title="' + esc(money(v)) + '"><span class="progress__label">' + esc(label) + '</span>' +
      '<span class="progress__value">' + esc(tileMoney(v)) + '</span></div>';
  };
  var yp = d.yearBudget ? Math.min(d.actual / d.yearBudget, 1) : null;
  return head + period +
    '<div class="progress__stats">' + stat('Actual sales YTD', d.actual) + stat('Budget YTD', d.budget) + '</div>' +
    '<div class="progress__body">' +
      progressGauge(p, 'Budget') +
      '<p class="progress__status ' + (ahead ? 'is-ahead' : 'is-behind') + '" title="' + esc(money(ahead ? d.actual - d.budget : d.left)) + '">' +
        esc(ahead ? '▲ Ahead of budget by ' + tileMoney(d.actual - d.budget) : '▼ ' + tileMoney(d.left) + ' to reach budget') + '</p>' +
      (yp === null ? '' :
        '<div class="progress__year">' +
          '<div class="progress__yearhead"><span>Full-year budget</span><strong>' + esc(tileMoney(d.actual) + ' of ' + tileMoney(d.yearBudget) + ' · ' + Math.round(yp * 100) + '%') + '</strong></div>' +
          '<div class="progress__bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(yp * 100) + '" aria-label="Share of the full-year budget reached"><span style="width:' + (yp * 100).toFixed(1) + '%"></span></div>' +
        '</div>') +
    '</div>';
}

function loadJamesCombo(part) {
  var c = part.combo, y = new Date().getFullYear(), ds = part.dataset || JAMES_DATASET, mo = 'MONTH(`' + c.dateColumn + '`)';
  return sqlTable('SELECT ' + mo + ', ' + c.series.map(function (s) {
    return 'SUM(CASE WHEN ' + s.cond(y) + ' THEN `' + c.column + '` ELSE 0 END)';
  }).join(', ') + ' FROM ' + ds + whereSQL([c.lines, c.filter(y)]) + ' GROUP BY ' + mo, ds).then(function (res) {
    var by = {};
    res.rows.forEach(function (r) { by[Number(r[0])] = r; });
    return { year: y, months: MONTHS.map(function (name, i) {
      var r = by[i + 1] || [], o = { m: i + 1 };
      c.series.forEach(function (s, k) { var v = r[k + 1]; o[s.key] = v === null || v === undefined ? 0 : Number(v) || 0; });
      return o;
    }) };
  });
}
function comboSeries(part, d) { return part.combo.series.map(function (s) { return { key: s.key, type: s.type, color: s.color, label: s.label(d.year) }; }); }
function comboKey(s) {
  return '<span class="chart__key chart__key--' + s.type + '" style="' + (s.type === 'bar' ? 'background:' : 'border-color:') + s.color + '"></span>';
}
function jamesComboHTML(part, d, id) {
  var head = '<h2 class="kpicard__title">' + esc(part.title) + '</h2>';
  if (d === 'loading' || d === undefined) return head + '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return head + '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return head + '<p class="kpicard__msg">Could not load this chart. See the error details above.</p>';
  var ss = comboSeries(part, d);
  if (!d.months.some(function (m) { return ss.some(function (s) { return m[s.key]; }); })) {
    return head + '<p class="kpicard__msg">No sales or budget for ' + (d.year - 2) + ' to ' + d.year + '.</p>';
  }
  return head +
    '<p class="kpicard__period">By month, ' + d.year + ' · sales on the left axis, budget on the right</p>' +
    '<ul class="chart__legend">' + ss.map(function (s) { return '<li>' + comboKey(s) + esc(s.label) + '</li>'; }).join('') + '</ul>' +
    '<div class="chart__plot" id="jamesPlot-' + id + '"><div class="chart__tip" id="jamesTip-' + id + '" hidden></div></div>' +
    '<details class="chart__table"><summary>Show data table</summary><div class="chart__scroll"><table><thead><tr><th>Month</th>' +
      ss.map(function (s) { return '<th>' + esc(s.label) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      d.months.map(function (m) {
        return '<tr><th>' + MONTHS[m.m - 1] + '</th>' + ss.map(function (s) { return '<td>' + esc(money(m[s.key])) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div></details>';
}
function comboFmt(part) { return part.combo.fmt || function (v, compact) { return money(v, compact); }; }
function jamesComboSVG(part, d, width) {
  var c = part.combo, fmt = comboFmt(part), shared = !!c.shared, compact = width < CHART_COMPACT_WIDTH;
  var H = compact ? 260 : 320, ss = comboSeries(part, d);
  var M = compact ? { t: 24, r: shared ? 10 : 48, b: 26, l: 48 } : { t: 26, r: shared ? 16 : 66, b: 30, l: 66 };
  var w = Math.max(width - M.l - M.r, 100), h = H - M.t - M.b, n = d.months.length;
  var bars = ss.filter(function (s) { return s.type === 'bar'; }), lines = ss.filter(function (s) { return s.type === 'line'; });
  var scale = function (list) {
    var max = Math.max.apply(null, [0].concat([].concat.apply([], d.months.map(function (m) { return list.map(function (s) { return m[s.key] || 0; }); })))) || 1;
    var step = niceStep(max, 4), top = Math.ceil(max / step) * step;
    return { step: step, top: top, y: function (v) { return M.t + h - Math.max(v, 0) / top * h; } };
  };
  var L = scale(shared ? ss : bars), R = shared ? L : scale(lines);
  var band = w / n, groupW = Math.min(band * 0.76, 66), gap = 2, barW = (groupW - gap * (bars.length - 1)) / bars.length;
  var cx = function (i) { return M.l + i * band + band / 2; };
  var out = [];
  for (var t = 0; t <= L.top + L.step / 2; t += L.step) {
    out.push('<line x1="' + M.l + '" x2="' + (M.l + w) + '" y1="' + L.y(t).toFixed(1) + '" y2="' + L.y(t).toFixed(1) + '" stroke="#e3ebee" stroke-width="1"/>');
    out.push('<text x="' + (M.l - 8) + '" y="' + (L.y(t) + 4).toFixed(1) + '" text-anchor="end">' + esc(fmt(t, true)) + '</text>');
  }
  out.push('<text x="2" y="13" class="chart__axis">' + esc(c.axis || 'Sales $') + '</text>');
  if (!shared) {
    for (var r = 0; r <= R.top + R.step / 2; r += R.step) {
      out.push('<text x="' + (M.l + w + 8) + '" y="' + (R.y(r) + 4).toFixed(1) + '" fill="' + lines[0].color + '">' + esc(fmt(r, true)) + '</text>');
    }
    out.push('<text x="' + (width - 2) + '" y="13" text-anchor="end" class="chart__axis">Budget $</text>');
  }
  out.push('<rect class="chart__hl" x="0" y="' + M.t + '" width="' + band.toFixed(1) + '" height="' + h + '" fill="#14284b" fill-opacity=".05" visibility="hidden"/>');
  d.months.forEach(function (m, i) {
    var x0 = cx(i) - groupW / 2;
    bars.forEach(function (s, k) {
      var v = m[s.key];
      if (v === null || v <= 0) return;
      var yv = L.y(v);
      out.push('<path d="' + barPath(+(x0 + k * (barW + gap)).toFixed(1), +yv.toFixed(1), +barW.toFixed(1), +(M.t + h - yv).toFixed(1)) + '" fill="' + s.color + '" stroke="none"/>');
    });
    out.push('<text x="' + cx(i).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + chartMonthLabel(m.m - 1, compact) + '</text>');
  });
  out.push('<line x1="' + M.l + '" x2="' + (M.l + w) + '" y1="' + (M.t + h) + '" y2="' + (M.t + h) + '" stroke="#9aa5ab" stroke-width="1"/>');
  lines.forEach(function (s) {
    var path = '', pen = false;
    d.months.forEach(function (m, i) {
      if (m[s.key] === null) { pen = false; return; }
      path += (pen ? 'L' : 'M') + cx(i).toFixed(1) + ' ' + R.y(m[s.key]).toFixed(1);
      pen = true;
    });
    if (path) out.push('<path d="' + path + '" fill="none" stroke="' + s.color + '" stroke-width="2.5" stroke-linejoin="round"/>');
    d.months.forEach(function (m, i) { if (m[s.key] !== null) out.push('<circle cx="' + cx(i).toFixed(1) + '" cy="' + R.y(m[s.key]).toFixed(1) + '" r="4" fill="' + s.color + '" stroke="#fff" stroke-width="2"/>'); });
  });
  d.months.forEach(function (m, i) {
    out.push('<rect data-i="' + i + '" x="' + (M.l + i * band).toFixed(1) + '" y="' + M.t + '" width="' + band.toFixed(1) + '" height="' + h + '" fill="transparent" stroke="none"/>');
  });
  return '<svg viewBox="0 0 ' + width + ' ' + H + '" width="' + width + '" height="' + H + '" role="img" aria-label="' +
    esc(part.title + ': ' + ss.map(function (s) { return s.label; }).join(', ') + ', by month. Use Show data table for the values.') + '">' + out.join('') + '</svg>';
}
function drawJamesCombo(n, i) {
  var id = n + '-' + i;
  drawComboInto(document.getElementById('jamesPlot-' + id), document.getElementById('jamesTip-' + id), JAMES_ROWS[n].parts[i], (jamesData[n] || [])[i]);
}
function drawComboInto(plot, tip, part, d) {
  if (!plot || !d || typeof d !== 'object') return;
  var old = plot.querySelector('svg'), ss = comboSeries(part, d), fmt = comboFmt(part);
  if (old) plot.removeChild(old);
  plot.insertAdjacentHTML('afterbegin', jamesComboSVG(part, d, Math.max(plot.clientWidth, 260)));
  var svg = plot.querySelector('svg'), hl = svg.querySelector('.chart__hl');
  svg.addEventListener('mousemove', function (e) {
    var hit = e.target.closest('[data-i]');
    if (!hit) return;
    var m = d.months[+hit.getAttribute('data-i')];
    hl.setAttribute('x', hit.getAttribute('x'));
    hl.setAttribute('visibility', 'visible');
    tip.innerHTML = '<div class="chart__tip-h">' + MONTHS[m.m - 1] + ' ' + d.year + '</div>' + ss.map(function (s) {
      return '<div class="chart__tip-row">' + comboKey(s) + '<span>' + esc(s.label) + '</span><strong>' + esc(m[s.key] === null ? '—' : fmt(m[s.key])) + '</strong></div>';
    }).join('');
    tip.hidden = false;
    var box = plot.getBoundingClientRect(), x = e.clientX - box.left + 14, y = e.clientY - box.top + 14;
    if (x + tip.offsetWidth > box.width) x = e.clientX - box.left - tip.offsetWidth - 14;
    if (y + tip.offsetHeight > box.height) y = box.height - tip.offsetHeight;
    tip.style.left = Math.max(0, x) + 'px';
    tip.style.top = Math.max(0, y) + 'px';
  });
  svg.addEventListener('mouseleave', function () { tip.hidden = true; hl.setAttribute('visibility', 'hidden'); });
}

var bvaMode = {};
var BVA_MODES = [{ key: 'rev', label: 'Revenue' }, { key: 'mar', label: 'Margin $' }, { key: 'pct', label: 'Margin %' }];
function loadBva(b) {
  var y = new Date().getFullYear(), ds = b.dataset, d = '`' + b.dateColumn + '`', yr = 'YEAR(' + d + ')', mo = 'MONTH(' + d + ')';
  var ty = yr + ' = ' + y, ly = yr + ' = ' + (y - 1);
  var sums = [
    ['ts', b.actual, ty, b.column], ['tb', b.budget, ty, b.column], ['ls', b.actual, ly, b.column], ['lb', b.budget, ly, b.column],
    ['oo', b.open, '1 = 1', b.column], ['tm', b.actual, ty, b.margin], ['tbm', b.budget, ty, b.margin], ['lm', b.actual, ly, b.margin]
  ];
  return sqlTable('SELECT ' + mo + ', ' + sums.map(function (x) { return 'SUM(CASE WHEN (' + x[1] + ') AND ' + x[2] + ' THEN `' + x[3] + '` ELSE 0 END)'; }).join(', ') +
    ' FROM ' + ds + whereSQL((b.noFilters ? [] : filterSQL()).concat('(' + yr + ' IN (' + y + ', ' + (y - 1) + ') OR (' + b.open + '))', b.where || [])) + ' GROUP BY ' + mo, ds).then(function (res) {
    var by = {};
    res.rows.forEach(function (r) { by[Number(r[0])] = r; });
    return { year: y, months: MONTH_VALUES.map(function (v, i) {
      var r = by[i + 1] || [], o = { m: i + 1 };
      sums.forEach(function (x, k) { var c = r[k + 1]; o[x[0]] = c === null || c === undefined ? 0 : Number(c) || 0; });
      return bvaDerive(o);
    }) };
  });
}
function bvaDerive(o, varParts) {
  var add = function (k) { var vs = varParts.map(function (m) { return m[k]; }).filter(function (v) { return v !== null; }); return vs.length ? vs.reduce(function (s, v) { return s + v; }, 0) : null; };
  o.sv = varParts ? add('sv') : o.ts ? o.ts - o.tb : null;
  o.mv = varParts ? add('mv') : o.ts ? o.tm - o.tbm : null;
  o.svb = varParts ? add('svb') : o.ts ? o.tb : null;
  o.mvb = varParts ? add('mvb') : o.ts ? o.tbm : null;
  o.tmp = o.ts ? o.tm / o.ts : null; o.tbmp = o.tb ? o.tbm / o.tb : null; o.lmp = o.ls ? o.lm / o.ls : null;
  return o;
}
function bvaShown(d) {
  var mf = FILTERS.filter(function (f) { return f.type === 'months'; })[0], sel = mf ? state.filters[mf.column] : null;
  var months = sel && sel.length ? d.months.filter(function (m) { return sel.indexOf(String(m.m)) !== -1; }) : d.months;
  var sum = function (list) {
    var t = { m: 0 };
    ['ts', 'tb', 'ls', 'lb', 'oo', 'tm', 'tbm', 'lm'].forEach(function (k) { t[k] = list.reduce(function (s, m) { return s + m[k]; }, 0); });
    return bvaDerive(t, list);
  };
  var withSales = months.filter(function (m) { return m.ts; }), cmpMonths = withSales.length ? withSales : months;
  var now = new Date(), partial = d.year === now.getFullYear() && cmpMonths.some(function (m) { return m.m === now.getMonth() + 1; });
  return { months: months, total: sum(months), cmp: sum(cmpMonths), cmpMonths: cmpMonths, partial: partial, picked: !!(sel && sel.length) };
}
function bvaMonthSpan(list) {
  if (!list.length) return '';
  var run = list.every(function (m, i) { return !i || m.m === list[i - 1].m + 1; });
  return run && list.length > 2 ? MONTHS[list[0].m - 1] + ' – ' + MONTHS[list[list.length - 1].m - 1] : list.map(function (m) { return MONTHS[m.m - 1]; }).join(', ');
}
function bvaPct(v, digits) { return v === null || v === undefined || isNaN(v) ? '—' : (v * 100).toFixed(digits === undefined ? 1 : digits) + '%'; }
function bvaChip(v, text) { return '<span class="bva__chip ' + (v > 0 ? 'is-up' : v < 0 ? 'is-down' : '') + '">' + (v > 0 ? '▲ ' : v < 0 ? '▼ ' : '') + esc(text) + '</span>'; }
function bvaHTML(s, n) {
  var mode = bvaMode[n] || 'rev', d = slotData[n + '-bva'];
  var head = '<div class="tablecard__head slot__head"><div class="slot__left"><h2 class="kpicard__title">' + esc(slotTitle(s)) + '</h2></div></div>';
  if (d === 'loading' || d === undefined) return head + '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return head + '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return head + '<p class="kpicard__msg">Could not load. See the error details above.</p>';
  var y = d.year, sh = bvaShown(d), ms = sh.months;
  var span = sh.picked ? bvaMonthSpan(ms) : 'Jan – Dec';
  var chartPart = bvaChartPart(s, mode), ss = comboSeries(chartPart, d);
  return head +
    '<p class="kpicard__period">' + esc(span + ' · ' + y + ' vs. ' + (y - 1) + ' · follows the filters above') + '</p>' +
    '<div class="bva__charthead"><ul class="chart__legend">' + ss.map(function (x) { return '<li>' + comboKey(x) + esc(x.label) + '</li>'; }).join('') + '</ul>' +
      '<div class="seg" role="group" aria-label="Chart shows">' + BVA_MODES.map(function (m) {
        return '<button type="button" data-bva-mode="' + m.key + '" data-slot="' + n + '" aria-pressed="' + (mode === m.key) + '"' + (mode === m.key ? ' class="is-active"' : '') + '>' + m.label + '</button>';
      }).join('') + '</div></div>' +
    '<div class="chart__plot" id="bvaPlot-' + n + '"><div class="chart__tip" id="bvaTip-' + n + '" hidden></div></div>' +
    bvaTableHTML(d, sh, n);
}
function bvaChartPart(s, mode) {
  var k = { rev: ['ls', 'ts', 'tb', 'sales', 'Budget revenue'], mar: ['lm', 'tm', 'tbm', 'margin $', 'Budget margin'], pct: ['lmp', 'tmp', 'tbmp', 'margin %', 'Budget margin %'] }[mode];
  return { title: slotTitle(s), combo: {
    shared: true, axis: { rev: 'Sales $', mar: 'Margin $', pct: 'Margin %' }[mode],
    fmt: mode === 'pct' ? function (v, compact) { return bvaPct(v, compact ? 0 : 1); } : function (v, compact) { return money(v, compact); },
    series: [
      { key: k[0], type: 'bar', color: '#8fb0d8', label: function (y) { return (y - 1) + ' actual ' + k[3]; } },
      { key: k[1], type: 'bar', color: '#14284b', label: function (y) { return y + ' actual ' + k[3]; } },
      { key: k[2], type: 'line', color: '#e31e24', label: function (y) { return y + ' ' + k[4].charAt(0).toLowerCase() + k[4].slice(1); } }
    ] } };
}
function drawBvaChart(n) {
  var s = currentView().slots[n], d = slotData[n + '-bva'];
  if (!s || !s.bva || !d || typeof d !== 'object') return;
  var sh = bvaShown(d);
  drawComboInto(document.getElementById('bvaPlot-' + n), document.getElementById('bvaTip-' + n), bvaChartPart(s, bvaMode[n] || 'rev'), { year: d.year, months: sh.months });
}
function bvaRows(y) {
  return [
    ['Revenue', [[y + ' Actual Sales $', 'ts', '$'], [y + ' Budget Revenue', 'tb', '$'], [(y - 1) + ' Actual Sales $', 'ls', '$'], [(y - 1) + ' Budget Revenue', 'lb', '$'],
      ['Open Order $', 'oo', '$'], ['Sales to Budget Var.', 'sv', 'var', 'svb']]],
    ['Margin $', [[y + ' Actual Margin $', 'tm', '$'], [y + ' Budget Margin', 'tbm', '$'], [(y - 1) + ' Actual Margin $', 'lm', '$'], ['Margin to Budget Variance', 'mv', 'var', 'mvb']]],
    ['Margin %', [[y + ' Actual Margin %', 'tmp', '%'], [y + ' Budget Margin %', 'tbmp', '%'], [(y - 1) + ' Actual Margin %', 'lmp', '%']]]
  ];
}
function bvaTableHTML(d, sh, n) {
  var cols = sh.months.concat([sh.total]);
  var cell = function (row, m, total) {
    var v = m[row[1]], cls = ' class="num' + (total ? ' bva__total' : '') + '"';
    if (row[2] === '%') return '<td' + cls + '>' + esc(bvaPct(v)) + '</td>';
    if (row[2] === 'var') return v === null ? '<td' + cls + ' title="No ' + d.year + ' sales yet"><span class="bva__zero">—</span></td>' :
      '<td' + cls + '>' + (v ? bvaChip(v, money(Math.abs(v)) + (m[row[3]] ? ' (' + bvaPct(Math.abs(v) / Math.abs(m[row[3]])) + ')' : '')) : '—') + '</td>';
    return '<td' + cls + '>' + (v ? esc(money(v)) : '<span class="bva__zero">—</span>') + '</td>';
  };
  return '<div class="bva__table"><h3 class="subtable__title">Month-by-Month</h3><div class="dtable-wrap">' +
    '<table class="dtable" style="min-width:' + (fw(170) + cols.length * fw(128)) + 'px"><colgroup><col style="width:' + fw(170) + 'px">' + new Array(cols.length + 1).join('<col style="width:' + fw(128) + 'px">') + '</colgroup>' +
    '<thead><tr><th>Month Name</th>' + sh.months.map(function (m) { return '<th class="num">' + CAL_MONTHS[m.m - 1] + '</th>'; }).join('') + '<th class="num bva__total">Grand Total</th></tr></thead>' +
    bvaRows(d.year).map(function (g) {
      return '<tbody><tr class="bva__group"><th colspan="' + (cols.length + 1) + '">' + esc(g[0]) + '</th></tr>' + g[1].map(function (row) {
        return '<tr><th scope="row">' + esc(row[0]) + '</th>' + cols.map(function (m, i) { return cell(row, m, i === cols.length - 1); }).join('') + '</tr>';
      }).join('') + '</tbody>';
    }).join('') + '</table></div></div>';
}

var drillOpen = {};
var DRILL_SEP = '\u001f';
function loadDrill(dr) {
  var ds = dr.dataset, cols = dr.levels.map(function (l) { return '`' + l.column + '`'; }), L = cols.length;
  var group = cols.concat(dr.month).join(', ');
  return sqlTable('SELECT ' + group + ', SUM(' + dr.value + ') FROM ' + ds + whereSQL(filterSQL().concat(dr.where || [])) +
    ' GROUP BY ' + group, ds).then(function (res) {
    var blank = function (v) { return v === null || v === undefined || String(v).trim() === '' ? '(Blank)' : String(v); };
    var zero = function () { return MONTH_VALUES.map(function () { return 0; }); };
    var root = { kids: {} };
    res.rows.forEach(function (r) {
      var m = Number(r[L]), v = Number(r[L + 1]) || 0;
      if (!(m >= 1 && m <= 12) || !v) return;
      var node = root, path = [];
      for (var k = 0; k < L; k++) {
        var name = blank(r[k]);
        path.push(name);
        node = node.kids[name] || (node.kids[name] = { name: name, depth: k, path: path.join(DRILL_SEP), m: zero(), kids: {} });
        node.m[m - 1] += v;
      }
    });
    var order = function (x, y) { return (x.name === '(Blank)') - (y.name === '(Blank)') || x.name.localeCompare(y.name); };
    var list = function (kids) {
      return Object.keys(kids).map(function (k) { var c = kids[k]; c.kids = list(c.kids); return c; }).sort(order);
    };
    return { rows: list(root.kids) };
  });
}
var drillPick = {}, drillSort = {};
function drillPickCond(column, name) {
  var col = '`' + column + '`';
  return name === '(Blank)' ? '(' + col + ' IS NULL OR TRIM(' + col + ") = '')" : col + ' = ' + sqlString(name);
}
function pathPicks(s) { return drillPick[slotTitle(s)] || []; }
function pathNoun(L) { return L.noun || [L.name.toLowerCase(), L.name.toLowerCase() + 's']; }
function pathSums(p, L) { return L.sums || p.sums; }
function pathColumns(p, L) { return L.todo || L.detail ? [] : L.columns || p.columns; }
function pathAgg(x) { return typeof x === 'string' ? 'SUM(' + x + ')' : x.agg + '(' + x.expr + ')'; }
function loadPathLevel(p, k, picks) {
  var L = p.levels[k];
  var conds = (currentView().filters === false ? [] : filterSQL())
    .concat(typeof p.where === 'function' ? p.where() : p.where || [], picks.map(function (x) { return drillPickCond(x.column, x.value); }));
  if (L.detail) return loadPathDetail(p, L, conds);
  var cols = L.group.map(function (g) { return '`' + g.column + '`'; }), G = cols.length, sums = pathSums(p, L);
  return sqlTable('SELECT ' + cols.join(', ') + ', ' + sums.map(pathAgg).join(', ') +
    ' FROM ' + p.dataset + whereSQL(conds) + ' GROUP BY ' + cols.join(', '), p.dataset).then(function (res) {
    var num = function (v) { return v === null || v === undefined || isNaN(Number(v)) ? null : Number(v); };
    var add = function (a, b) { return b === null ? a : (a === null ? 0 : a) + b; };
    var rows = res.rows.map(function (r) {
      return { t: r.slice(0, G).map(function (v) { return v === null || v === undefined || String(v).trim() === '' ? '(Blank)' : String(v); }),
        s: sums.map(function (x, j) { return num(r[G + j]); }) };
    });
    return { rows: rows, total: sums.map(function (x, j) { return rows.reduce(function (t, r) { return add(t, r.s[j]); }, null); }) };
  });
}
function loadPathDetail(p, L, conds) {
  var norm = function (s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); };
  return sqlTable('SELECT * FROM ' + p.dataset + ' LIMIT 1', p.dataset).then(function (res) { return res.columns; }, function () { return null; }).then(function (cols) {
    var find = function (c) {
      if (!cols) return c.prefix ? null : c.column;
      if (cols.indexOf(c.column) !== -1) return c.column;
      var key = norm(c.column);
      return cols.filter(function (x) { return c.prefix ? norm(x).indexOf(key) === 0 : norm(x) === key; })[0] || null;
    };
    var found = L.detail.map(find);
    var missing = L.detail.filter(function (c, i) { return !found[i]; }).map(function (c) { return c.label; });
    if (missing.length) console.warn('"' + L.name + '": not in ' + p.dataset + ':', missing, 'Dataset columns:', cols);
    var sel = found.map(function (f) { return f ? '`' + f + '`' : 'NULL'; });
    return sqlTable('SELECT ' + sel.join(', ') + ' FROM ' + p.dataset + whereSQL(conds), p.dataset).then(function (res) {
      return {
        detail: true, missing: missing, total: [],
        labels: L.detail.map(function (c, i) { return c.prefix && found[i] ? found[i] : c.label; }),
        rows: res.rows.map(function (r) { return { t: r.map(function (v, i) { return detailText(L.detail[i], v); }), v: r, s: [] }; })
      };
    });
  });
}
function detailText(c, v) {
  if (v === null || v === undefined || String(v).trim() === '') return '';
  if (c.fmt === 'money' && !isNaN(Number(v))) return MONEY_CENTS.format(Number(v));
  var m = typeof v === 'string' && v.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
  if (m) {
    var day = +m[2] + '/' + +m[3] + '/' + m[1];
    if (!m[4] || (m[4] === '00' && m[5] === '00')) return day;
    var h = +m[4];
    return day + ' ' + ((h % 12) || 12) + ':' + m[5] + (h < 12 ? ' AM' : ' PM');
  }
  return String(v);
}
function pathLoad(n, k) {
  var s = currentView().slots[n], p = s.path, picks = pathPicks(s).slice(), key = n + '-p' + k, load = state.pageLoad;
  if (p.levels[k].todo || slotData[key]) return;
  slotData[key] = 'loading';
  var same = function () { return load === state.pageLoad && JSON.stringify(pathPicks(s)) === JSON.stringify(picks); };
  loadPathLevel(p, k, picks).then(function (d) { if (same()) { slotData[key] = d; drawSlot(n); } },
    function () { if (same()) { slotData[key] = 'error'; drawSlot(n); } });
}
function pathGo(n, k, value) {
  var s = currentView().slots[n], p = s.path, picks = pathPicks(s).slice(0, k);
  if (value !== undefined) {
    var L = p.levels[k];
    picks.push({ column: L.group[L.key || 0].column, value: value });
  }
  drillPick[slotTitle(s)] = picks;
  var at = picks.length;
  for (var j = value !== undefined ? at : at + 1; j < p.levels.length; j++) delete slotData[n + '-p' + j];
  delete rowLimits['list-' + n + '-p' + at];
  var wrap = document.querySelector('#slot-' + n + ' .dtable-wrap');
  if (wrap) { wrap.scrollTop = 0; wrap.scrollLeft = 0; }
  pathLoad(n, at);
  drawSlot(n);
}
function pathLevel(s, n) {
  var p = s.path, at = pathPicks(s).length, L = p.levels[at], d = slotData[n + '-p' + at];
  var text = L.todo ? [] : L.detail ? (d && d.labels) || L.detail.map(function (c) { return c.label; }) : L.group.map(function (g) { return g.label; });
  var cols = pathColumns(p, L), order = L.order || text.concat(cols).map(function (x, i) { return i; });
  return { at: at, L: L, d: d, text: text, cols: cols, order: order, sort: drillSort[n + '-' + at] || L.sort || { col: 0, dir: 1 }, key: 'list-' + n + '-p' + at };
}
function pathRows(s, lv) {
  var T = lv.text.length, c = lv.sort.col, dir = lv.sort.dir;
  if (lv.d.detail) {
    var raw = function (r) { var v = r.v[c]; return v === null || v === undefined || String(v).trim() === '' ? null : v; };
    return lv.d.rows.slice().sort(function (a, b) {
      var x = raw(a), y = raw(b);
      if (x === y) return 0; if (x === null) return 1; if (y === null) return -1;
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'en-US', { numeric: true })) * dir;
    });
  }
  var cmp = function (x, y) { return (x === '(Blank)') - (y === '(Blank)') || x.localeCompare(y, 'en-US', { numeric: true }); };
  var byText = function (a, b) { for (var k = 0; k < T; k++) { var o = cmp(a.t[k], b.t[k]); if (o) return o; } return 0; };
  var num = function (r) { var v = lv.cols[c - T].value(r.s); return v === null || v === undefined || isNaN(v) ? null : v; };
  return lv.d.rows.slice().sort(function (a, b) {
    if (c < T) {
      var x = a.t[c], y = b.t[c];
      return (x === '(Blank)') - (y === '(Blank)') || x.localeCompare(y, 'en-US', { numeric: true }) * dir || byText(a, b);
    }
    var va = num(a), vb = num(b);
    if (va !== vb) { if (va === null) return 1; if (vb === null) return -1; return (va - vb) * dir; }
    return byText(a, b);
  });
}
function pathDrillHTML(s, n) {
  var p = s.path, picks = pathPicks(s), lv = pathLevel(s, n), at = lv.at, L = lv.L, d = lv.d, T = lv.text.length;
  var levels = p.levels, next = levels[at + 1], top = pathNoun(levels[0]);
  var trail = ['<button type="button" class="sp-drill__crumb"' + (at ? ' data-path-to="0" data-slot="' + n + '"' : ' aria-current="true" disabled') + '>All ' + esc(top[1]) + '</button>']
    .concat(picks.map(function (x, j) {
      return '<button type="button" class="sp-drill__crumb"' + (j < at - 1 ? ' data-path-to="' + (j + 1) + '" data-slot="' + n + '"' : ' aria-current="true" disabled') + '>' + esc(x.value) + '</button>';
    }));
  var nextNoun = next ? next.hintNoun || pathNoun(next)[1] : '';
  var where = picks.map(function (x) { return x.value; }).reverse().join(', ');
  var hint = at === 0 ? 'By ' + top[0] + '.' : L.hint ? L.hint.replace('{path}', where)
    : pathNoun(L)[1].charAt(0).toUpperCase() + pathNoun(L)[1].slice(1) + ' in ' + where + '.';
  if (next && !(L.hint && at)) hint += ' Select one to see its ' + nextNoun + '.';
  var note = typeof p.note === 'function' ? p.note() : p.note;
  var steps = '<div class="sp-steps"><span class="sp-steps__count">Level ' + (at + 1) + ' of ' + levels.length + '</span><ol aria-label="Drill levels">' +
    levels.map(function (x, k) {
      var inner = '<span class="sp-step__n" aria-hidden="true">' + (k + 1) + '</span>' + esc(x.name);
      if (k < at) return '<li class="is-done"><button type="button" class="sp-step" data-path-to="' + k + '" data-slot="' + n + '" title="Back to ' + esc(x.name) + '">' + inner + '</button></li>';
      return '<li><span class="sp-step' + (k === at ? ' is-current" aria-current="step' : '') + '">' + inner + '</span></li>';
    }).join('') + '</ol></div>';
  var head = '<div class="tablecard__head"><h2 class="kpicard__title">' + esc(slotTitle(s)) + '</h2>' +
    '<nav class="sp-drill__trail" aria-label="Drill level">' + trail.join('<span class="sp-drill__sep" aria-hidden="true">›</span>') + '</nav></div>' +
    '<p class="kpicard__period">' + esc((note ? note + ' · ' : '') + hint) + '</p>' + steps;
  if (L.todo) return head + '<p class="kpicard__msg">' + esc(L.todo) + '</p>';
  if (d === 'loading' || d === undefined) return head + '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return head + '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return head + '<p class="kpicard__msg">Could not load. See the error details above.</p>';
  if (!d.rows.length) return head + '<p class="kpicard__msg">' + esc(L.emptyMsg || p.emptyMsg || 'No rows match the filters.') + '</p>';
  var rows = pathRows(s, lv), shown = shownRows(lv.key, rows), link = next ? L.key || 0 : -1, cols = lv.cols, order = lv.order;
  var cell = function (c, sums) {
    var t = sums ? drillColText(c, c.value(sums)) : '';
    return '<td class="num">' + (t ? esc(t) : '<span class="bva__zero">—</span>') + '</td>';
  };
  var labels = lv.text.concat(cols.map(function (c) { return c.label; }));
  var isNum = function (i) {
    if (i >= T) return true;
    if (!d.detail) return false;
    var first = d.rows.filter(function (r) { return r.v[i] !== null && r.v[i] !== undefined && r.v[i] !== ''; })[0];
    return !!first && (typeof first.v[i] === 'number' || L.detail[i].fmt === 'money');
  };
  var numCol = order.map(isNum);
  var th = order.map(function (i, pos) {
    var on = lv.sort.col === i, arrow = on ? (lv.sort.dir < 0 ? ' ↓' : ' ↑') : '';
    return '<th scope="col"' + (numCol[pos] ? ' class="num"' : '') + ' aria-sort="' + (on ? (lv.sort.dir < 0 ? 'descending' : 'ascending') : 'none') + '">' +
      '<button type="button" class="sp-sort" data-dsort="' + i + '" data-slot="' + n + '">' + esc(labels[i]) + arrow + '</button></th>';
  }).join('');
  var total = d.detail ? '' : '<tr class="gtotal">' + order.map(function (i, pos) {
    if (pos === 0) return '<th scope="row">Grand Total</th>';
    return i < T ? '<td></td>' : cell(cols[i - T], cols[i - T].noTotal ? null : d.total);
  }).join('') + '</tr>';
  var body = shown.map(function (r) {
    return '<tr>' + order.map(function (i, pos) {
      if (i >= T) return cell(cols[i - T], r.s);
      var v = r.t[i];
      var inner = i === link ? '<button type="button" class="sp-drill__link" data-path-pick="' + esc(v) + '" data-slot="' + n + '">' + esc(v) + '</button>' : esc(v);
      if (pos === 0) return '<th scope="row">' + inner + '</th>';
      return '<td' + (lv.text[i] === 'Item Description' ? ' class="sp-desc"' : numCol[pos] ? ' class="num"' : '') + '>' + inner + '</td>';
    }).join('') + '</tr>';
  }).join('');
  var wide = lv.text.indexOf('Item Description');
  if (wide < 0) wide = 0;
  var gaps = d.missing && d.missing.length ? '<p class="kpicard__period">Not in the dataset, so blank: ' + esc(d.missing.join(', ')) + '.</p>' : '';
  return head + '<div class="dtable-wrap' + (p.tall ? ' dtable-wrap--tall' : '') + '"><table class="dtable sp-drill' + (T > 2 ? ' sp-drill--detail' : '') + '"><colgroup>' +
      order.map(function (i) { return '<col' + (i === wide ? ' class="sp-col-wide"' : '') + '>'; }).join('') + '</colgroup>' +
    '<thead><tr>' + th + '</tr></thead><tbody>' + total + body + '</tbody></table></div>' +
    moreRowsHTML(lv.key, rows.length, pathNoun(L)[1]) + gaps;
}
var MONEY_CENTS = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
function drillColText(c, v) {
  if (v === null || v === undefined || isNaN(v)) return '';
  return c.fmt === 'pct' ? (v * 100).toFixed(2) + '%' : c.fmt === 'money' ? MONEY_CENTS.format(v) : count(v);
}
function drillPaths(rows, out) {
  out = out || [];
  rows.forEach(function (g) { if (g.kids.length) { out.push(g.path); drillPaths(g.kids, out); } });
  return out;
}
function drillNoun(level, k) { var w = level.noun || [level.label.toLowerCase(), level.label.toLowerCase() + 's']; return k + ' ' + w[k === 1 ? 0 : 1]; }
function drillMonths() {
  var mf = FILTERS.filter(function (f) { return f.type === 'months'; })[0], sel = mf ? state.filters[mf.column] : null;
  return MONTH_VALUES.map(function (v, i) { return i; }).filter(function (i) { return !(sel && sel.length) || sel.indexOf(String(i + 1)) !== -1; });
}
function drillSum(m, months) { return months.reduce(function (s, i) { return s + m[i]; }, 0); }
function drillHTML(s, n) {
  var dr = s.drill, d = slotData[n + '-drill'], open = drillOpen[slotTitle(s)] || {}, L = dr.levels.length;
  var ready = d && typeof d === 'object';
  var btn = function (act, label) { return '<button type="button" class="btn btn--ghost" data-drill-all="' + act + '" data-slot="' + n + '"' + (ready && d.rows.length ? '' : ' disabled') + '>' + label + '</button>'; };
  var head = '<div class="tablecard__head slot__head"><div class="slot__left"><h2 class="kpicard__title">' + esc(slotTitle(s)) + '</h2></div>' +
    '<div class="slot__controls slot__controls--row">' + btn('open', 'Expand all') + btn('close', 'Collapse all') + '</div></div>';
  if (d === 'loading' || d === undefined) return head + '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return head + '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return head + '<p class="kpicard__msg">Could not load. See the error details above.</p>';
  if (!d.rows.length) return head + '<p class="kpicard__msg">No open sales match the filters.</p>';
  var months = drillMonths(), wl = dr.levels.map(function (l) { return fw(l.width || 200); }), wm = fw(112), wt = fw(140);
  var amt = function (v, cls) { return '<td class="num' + (cls ? ' ' + cls : '') + '"' + (v ? ' title="' + esc(money(v)) + '">' + esc(money(v)) : '><span class="bva__zero">—</span>') + '</td>'; };
  var cells = function (m) { return months.map(function (i) { return amt(m[i]); }).join('') + amt(drillSum(m, months), 'drill__tot'); };
  var all = MONTH_VALUES.map(function (v, i) { return d.rows.reduce(function (s, g) { return s + g.m[i]; }, 0); });
  var empty = function (k) { return new Array(k + 1).join('<td></td>'); };
  var rowsHTML = function (g) {
    var k = g.depth, cls = 'drill__row drill__d' + k;
    if (!g.kids.length || k === L - 1) return '<tr class="' + cls + '">' + empty(k) + '<td><span class="drill__leaf">' + esc(g.name) + '</span></td>' + empty(L - k - 1) + cells(g.m) + '</tr>';
    var on = !!open[g.path], noun = drillNoun(dr.levels[k + 1], g.kids.length);
    var attrs = ' data-drill="' + esc(g.path) + '" data-slot="' + n + '" aria-expanded="' + on + '"';
    return '<tr class="' + cls + (on ? ' is-open' : '') + '">' + empty(k) +
      '<td><button type="button" class="drill__tog"' + attrs + ' title="Click to ' + (on ? 'hide' : 'show') + ' the ' + esc(noun.replace(/^\d+ /, '')) + ' in ' + esc(g.name) + '">' +
        '<span class="drill__caret" aria-hidden="true">▶</span><span class="drill__name">' + esc(g.name) + '</span></button></td>' +
      '<td><button type="button" class="drill__more"' + attrs + ' tabindex="-1" aria-hidden="true">' +
        '<span class="drill__more-show">Show ' + esc(noun) + ' ▾</span><span class="drill__more-hide">Hide ' + esc(noun) + ' ▴</span></button></td>' +
      empty(L - k - 2) + cells(g.m) + '</tr>' +
      (on ? g.kids.map(rowsHTML).join('') : '');
  };
  var anyOpen = Object.keys(open).length > 0;
  var labels = dr.levels.map(function (l) { return l.label; });
  var path = labels.length > 2 ? labels.slice(1, -1).join(', ') + ' rows, then ' + labels[labels.length - 1] : labels[1];
  return head +
    '<p class="drill__hint' + (anyOpen ? ' is-used' : '') + '"><span class="drill__hint-icon" aria-hidden="true">▶</span>' +
      '<span><strong>Click the arrow</strong> next to a ' + esc(labels[0]) + ' to drill down to its ' + esc(path) +
      ' rows. Click it again to close them, or use <strong>Expand all</strong> to open every one.</span></p>' +
    '<div class="dtable-wrap"><table class="dtable dtable--grouped drill" style="min-width:' + (wl.reduce(function (a, b) { return a + b; }, 0) + months.length * wm + wt) + 'px">' +
    '<colgroup>' + wl.map(function (w) { return '<col style="width:' + w + 'px">'; }).join('') + new Array(months.length + 1).join('<col style="width:' + wm + 'px">') + '<col style="width:' + wt + 'px"></colgroup>' +
    '<thead><tr class="drill__months">' + new Array(L).join('<th></th>') + '<th class="num">Month Name</th>' + months.map(function (i) { return '<th>' + CAL_MONTHS[i] + '</th>'; }).join('') + '<th></th></tr>' +
      '<tr>' + labels.map(function (l) { return '<th>' + esc(l) + '</th>'; }).join('') + months.map(function () { return '<th class="num">' + esc(dr.valueLabel) + '</th>'; }).join('') +
      '<th class="num drill__tot">' + esc(dr.totalLabel.toUpperCase()) + '</th></tr></thead>' +
    '<tbody>' + d.rows.map(rowsHTML).join('') + '</tbody>' +
    '<tbody><tr class="gtotal"><td>Total</td>' + empty(L - 1) + cells(all) + '</tr></tbody></table></div>';
}

function jamesCardPeriod(c, d) {
  var t = new Date();
  var when = c.today ? 'Today, ' + dayLabel(new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())), true)
    : c.allRows ? '' : jamesPeriodText({ columns: [c.measure] }, d.period);
  return when && c.note ? when + ' · ' + c.note : when || c.note || '';
}

function jamesRowHTML(n) {
  var row = JAMES_ROWS[n], data = jamesData[n] || [];
  if (row.cards) {
    return row.cards.map(function (c, i) { return '<section class="kpicard' + (c.opens ? ' kpicard--link' : '') + '">' + jamesCardHTML(c, data[i]) + '</section>'; }).join('');
  }
  if (row.parts) {
    return row.parts.map(function (p, i) {
      if (p.stack) {
        var sd = data[i];
        return '<div class="jstack">' + p.stack.map(function (c, j) { return '<section class="kpicard">' + jamesCardHTML(c, Array.isArray(sd) ? sd[j] : sd) + '</section>'; }).join('') + '</div>';
      }
      if (p.combo && !p.todo) return '<section class="kpicard chartcard">' + jamesComboHTML(p, data[i], n + '-' + i) + '</section>';
      if (p.gauge && !p.todo) return '<section class="kpicard kpicard--progress">' + jamesGaugeHTML(p, data[i]) + '</section>';
      if (p.chart && !p.todo) return '<section class="kpicard chartcard">' + yearLinesHTML(p, data[i], n + '-' + i) + '</section>';
      return p.table
        ? '<section class="kpicard tablecard"><div class="tablecard__head"><h2 class="kpicard__title">' + esc(p.title) + '</h2></div>' + jamesTableHTML(p.table, data[i], 'part') + '</section>'
        : '<section class="kpicard' + (p.opens ? ' kpicard--link' : '') + '">' + jamesCardHTML(p, data[i]) + '</section>';
    }).join('');
  }
  if (!row.tabs) {
    return '<div class="tablecard__head"><h2 class="kpicard__title">' + esc(row.title) + '</h2></div>' + jamesTableHTML(row.table, data[0], 'row');
  }
  var open = jamesTab[n] || 0;
  return '<div class="tablecard__head">' + (row.title ? (row.sub ? '<h3 class="jjoined__sub">' + esc(row.title) + '</h3>' : '<h2 class="kpicard__title">' + esc(row.title) + '</h2>') : '') +
    '<div class="tabs" role="tablist" aria-label="' + esc(row.title || 'Row ' + (n + 1)) + ' tables">' + row.tabs.map(function (tab, i) {
      var on = i === open;
      return '<button type="button" role="tab" id="jamesTab-' + n + '-' + i + '" aria-controls="jamesPanel-' + n + '" aria-selected="' + on + '" tabindex="' + (on ? 0 : -1) + '"' +
        (on ? ' class="is-active"' : '') + ' data-executive-row="' + n + '" data-executive-tab="' + i + '">' + esc(tab.title) +
        (tab.tag ? '<span class="jtab__tag jtab__tag--' + esc(tab.table && tab.table.budgetFlag || 'plain') + '">' + esc(tab.tag) + '</span>' : '') + '</button>';
    }).join('') + '</div></div>' +
    '<div id="jamesPanel-' + n + '" role="tabpanel" aria-labelledby="jamesTab-' + n + '-' + open + '">' + jamesTableHTML(row.tabs[open].table, data[open], 'tab', n, open) + '</div>';
}

var YEAR_LINES = [
  { color: '#14284b' },
  { color: '#3567a8' },
  { color: '#8fb0d8', dash: true }
];

function loadYearLines(part) {
  var c = part.chart, ds = part.dataset || JAMES_DATASET, d = '`' + c.dateColumn + '`';
  var now = new Date(), y = now.getFullYear(), years = YEAR_LINES.map(function (s, k) { return y - k; });
  var yr = 'YEAR(' + d + ')', mo = 'MONTH(' + d + ')';
  var conds = [d + " >= '" + (y - 2) + "-01-01' AND " + d + " < '" + (y + 1) + "-01-01'"];
  if (c.excludeToday) conds.push(d + " <> '" + isoDay(new Date(Date.UTC(y, now.getMonth(), now.getDate()))) + "'");
  return sqlTable('SELECT ' + yr + ', ' + mo + ', ' + c.value + ' FROM ' + ds + whereSQL(conds.concat(part.where || [])) +
    ' GROUP BY ' + yr + ', ' + mo, ds).then(function (res) {
    var v = {};
    years.forEach(function (yy) { v[yy] = MONTHS.map(function () { return null; }); });
    res.rows.forEach(function (r) {
      var yy = Number(r[0]), m = Number(r[1]);
      if (v[yy] && m >= 1 && m <= 12 && r[2] !== null) v[yy][m - 1] = Number(r[2]);
    });
    return { years: years, v: v };
  });
}

function yearLinesFmt(part) { return part.chart.format === 'count' ? count : money; }

var CHART_COMPACT_WIDTH = 520;
function chartMonthLabel(i, compact) { return compact ? MONTHS[i].charAt(0) : MONTHS[i]; }
function yearLinesSVG(part, d, width) {
  var compact = width < CHART_COMPACT_WIDTH;
  var H = compact ? 240 : 300, M = compact ? { t: 12, r: 40, b: 26, l: 48 } : { t: 16, r: 54, b: 30, l: 66 }, fmt = yearLinesFmt(part);
  var w = Math.max(width - M.l - M.r, 120), h = H - M.t - M.b, band = w / 12;
  var all = [];
  d.years.forEach(function (y) { d.v[y].forEach(function (x) { if (x !== null) all.push(x); }); });
  var max = all.length ? Math.max.apply(null, all) : 1, min = all.length ? Math.min.apply(null, all) : 0;
  var step = niceStep(max - min || Math.abs(max) * 0.1 || 1, 4);
  var lo = Math.floor(min / step) * step, top = Math.ceil(max / step) * step;
  if (min >= 0 && lo < 0) lo = 0;
  if (top === lo) top = lo + step;
  var cx = function (i) { return M.l + i * band + band / 2; };
  var cy = function (v) { return M.t + h - (v - lo) / (top - lo) * h; };
  var out = [];
  for (var t = lo; t <= top + step / 2; t += step) {
    out.push('<line x1="' + M.l + '" x2="' + (M.l + w) + '" y1="' + cy(t).toFixed(1) + '" y2="' + cy(t).toFixed(1) + '" stroke="#e3ebee" stroke-width="1"/>');
    out.push('<text x="' + (M.l - 8) + '" y="' + (cy(t) + 4).toFixed(1) + '" text-anchor="end">' + esc(fmt(t, true)) + '</text>');
  }
  MONTHS.forEach(function (m, i) { out.push('<text x="' + cx(i).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + chartMonthLabel(i, compact) + '</text>'); });
  out.push('<line x1="' + M.l + '" x2="' + (M.l + w) + '" y1="' + (M.t + h) + '" y2="' + (M.t + h) + '" stroke="#9aa5ab" stroke-width="1"/>');
  out.push('<line class="chart__cross" x1="0" x2="0" y1="' + M.t + '" y2="' + (M.t + h) + '" stroke="#5b6066" stroke-width="1" visibility="hidden"/>');
  var ends = [];
  d.years.slice().reverse().forEach(function (y) {
    var k = d.years.indexOf(y), s = YEAR_LINES[k], path = '', pen = false, last = -1;
    d.v[y].forEach(function (x, i) {
      if (x === null) { pen = false; return; }
      path += (pen ? 'L' : 'M') + cx(i).toFixed(1) + ' ' + cy(x).toFixed(1);
      pen = true; last = i;
    });
    if (!path) return;
    out.push('<path d="' + path + '" fill="none" stroke="' + s.color + '" stroke-width="2"' + (s.dash ? ' stroke-dasharray="6 4"' : '') + ' stroke-linejoin="round" stroke-linecap="round"/>');
    out.push('<circle cx="' + cx(last).toFixed(1) + '" cy="' + cy(d.v[y][last]).toFixed(1) + '" r="4" fill="' + s.color + '" stroke="#fff" stroke-width="2"/>');
    ends.push({ y: y, x: cx(last) + 8, ty: cy(d.v[y][last]) + 4 });
  });
  ends.sort(function (a, b) { return a.ty - b.ty; });
  ends.forEach(function (e, i) { if (i && e.ty - ends[i - 1].ty < 14) e.ty = ends[i - 1].ty + 14; });
  ends.forEach(function (e) { out.push('<text x="' + e.x.toFixed(1) + '" y="' + e.ty.toFixed(1) + '" class="chart__axis">' + e.y + '</text>'); });
  d.years.forEach(function (y, k) {
    out.push('<circle class="chart__dot" data-k="' + k + '" r="4" fill="' + YEAR_LINES[k].color + '" stroke="#fff" stroke-width="2" visibility="hidden"/>');
  });
  MONTHS.forEach(function (m, i) {
    out.push('<rect data-i="' + i + '" x="' + (M.l + i * band).toFixed(1) + '" y="' + M.t + '" width="' + band.toFixed(1) + '" height="' + h + '" fill="transparent" stroke="none"/>');
  });
  return { svg: '<svg viewBox="0 0 ' + width + ' ' + H + '" width="' + width + '" height="' + H + '" role="img" aria-label="' +
    esc(part.title + ', by month for ' + d.years.join(', ') + '. Use Show data table for the values.') + '">' + out.join('') + '</svg>', cx: cx, cy: cy };
}

function yearKey(k) {
  var s = YEAR_LINES[k];
  return '<span class="chart__key chart__key--line' + (s.dash ? ' chart__key--dash' : '') + '" style="border-color:' + s.color + '"></span>';
}

function yearLinesHTML(part, d, id) {
  var head = '<h2 class="kpicard__title">' + esc(part.title) + '</h2>';
  if (d === 'loading' || d === undefined) return head + '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return head + '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return head + '<p class="kpicard__msg">Could not load this chart. See the error details above.</p>';
  var fmt = yearLinesFmt(part);
  return head +
    '<p class="kpicard__period">By month, ' + d.years.slice().reverse().join(', ') + (part.chart.excludeToday ? ' · today\'s rows left out' : '') + '</p>' +
    '<ul class="chart__legend">' + d.years.map(function (y, k) { return '<li>' + yearKey(k) + y + '</li>'; }).join('') + '</ul>' +
    '<div class="chart__plot" id="jamesPlot-' + id + '"><div class="chart__tip" id="jamesTip-' + id + '" hidden></div></div>' +
    '<details class="chart__table"><summary>Show data table</summary><div class="chart__scroll"><table><thead><tr><th>Month</th>' +
      d.years.map(function (y) { return '<th>' + y + '</th>'; }).join('') + '</tr></thead><tbody>' +
      MONTHS.map(function (m, i) {
        return '<tr><th>' + m + '</th>' + d.years.map(function (y) { var x = d.v[y][i]; return '<td>' + (x === null ? '—' : esc(fmt(x))) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div></details>';
}

function drawYearLines(n, i) {
  var part = JAMES_ROWS[n].parts[i], d = (jamesData[n] || [])[i], id = n + '-' + i;
  var plot = document.getElementById('jamesPlot-' + id);
  if (!plot || !d || typeof d !== 'object') return;
  var tip = document.getElementById('jamesTip-' + id), fmt = yearLinesFmt(part);
  var old = plot.querySelector('svg');
  if (old) plot.removeChild(old);
  var g = yearLinesSVG(part, d, Math.max(plot.clientWidth, 260));
  plot.insertAdjacentHTML('afterbegin', g.svg);
  var svg = plot.querySelector('svg'), cross = svg.querySelector('.chart__cross'), dots = svg.querySelectorAll('.chart__dot');
  svg.addEventListener('mousemove', function (e) {
    var hit = e.target.closest('[data-i]');
    if (!hit) return;
    var m = +hit.getAttribute('data-i'), x = g.cx(m).toFixed(1);
    cross.setAttribute('x1', x); cross.setAttribute('x2', x); cross.setAttribute('visibility', 'visible');
    Array.prototype.forEach.call(dots, function (dot) {
      var v = d.v[d.years[+dot.getAttribute('data-k')]][m];
      dot.setAttribute('visibility', v === null ? 'hidden' : 'visible');
      if (v !== null) { dot.setAttribute('cx', x); dot.setAttribute('cy', g.cy(v).toFixed(1)); }
    });
    tip.innerHTML = '<div class="chart__tip-h">' + MONTHS[m] + '</div>' + d.years.map(function (y, k) {
      var v = d.v[y][m];
      return '<div class="chart__tip-row">' + yearKey(k) + '<span>' + y + '</span><strong>' + (v === null ? '—' : esc(fmt(v))) + '</strong></div>';
    }).join('');
    tip.hidden = false;
    var box = plot.getBoundingClientRect();
    var tx = e.clientX - box.left + 14, ty = e.clientY - box.top + 14;
    if (tx + tip.offsetWidth > box.width) tx = e.clientX - box.left - tip.offsetWidth - 14;
    if (ty + tip.offsetHeight > box.height) ty = box.height - tip.offsetHeight;
    tip.style.left = Math.max(0, tx) + 'px';
    tip.style.top = Math.max(0, ty) + 'px';
  });
  svg.addEventListener('mouseleave', function () {
    tip.hidden = true;
    cross.setAttribute('visibility', 'hidden');
    Array.prototype.forEach.call(dots, function (dot) { dot.setAttribute('visibility', 'hidden'); });
  });
}

function drawJamesRow(n) {
  var box = document.getElementById('jamesRow-' + n);
  if (!box) return;
  var scroll = box.querySelector('.dtable-wrap'), pos = scroll ? [scroll.scrollTop, scroll.scrollLeft] : [0, 0];
  box.innerHTML = jamesRowHTML(n);
  scroll = box.querySelector('.dtable-wrap');
  if (scroll) { scroll.scrollTop = pos[0]; scroll.scrollLeft = pos[1]; }
  (JAMES_ROWS[n].parts || []).forEach(function (p, i) { if (p.chart && !p.todo) drawYearLines(n, i); if (p.combo && !p.todo) drawJamesCombo(n, i); });
}

var MOVEMENT_COLUMNS = [
  { key: 'move',   label: null, width: '6%', fmt: 'move' },
  { key: 'rYtd',   label: 'Rank YTD', width: '6%', fmt: 'rank', sorted: true },
  { key: 'rLytd',  label: 'Rank LYTD', width: '6%', fmt: 'rank' },
  { key: 'groups' },
  { key: 'ytd',    label: 'Purchases YTD Last Month', fmt: 'money' },
  { key: 'dChg',   label: 'YTD Dollars Change', fmt: 'chg', varKey: 'dVar', varFmt: 'money' },
  { key: 'units',  label: 'Units YTD Last Month', fmt: 'count' },
  { key: 'uChg',   label: 'YTD Units Change', fmt: 'chg', varKey: 'uVar', varFmt: 'count' },
  { key: 'margin', label: 'YTD Last Month Margin Dollars', fmt: 'money' },
  { key: 'mChg',   label: 'YTD Margin Dollars Change', fmt: 'chg', varKey: 'mVar', varFmt: 'money' },
  { key: 'mPct',   label: 'YTD Last Month Margin %', fmt: 'pct2' },
  { key: 'bps',    label: 'YTD Margin Variance (Basis Points)', fmt: 'bps' }
];

function movementColumns(m) {
  var out = [];
  MOVEMENT_COLUMNS.forEach(function (c) {
    if (c.key !== 'groups') { out.push(c.key === 'move' ? { key: 'move', label: m.label, width: c.width, fmt: 'move' } : c); return; }
    m.groupBy.forEach(function (g, i) { out.push({ key: 'g' + i, label: g.column, width: g.width, fmt: 'text' }); });
  });
  return out;
}

function movementChange(cur, prior) { return prior ? (cur - prior) / prior : 0; }

function loadMovement(m) {
  var p = lastMonthYTD(), d = '`Invoice Date`', k = m.groupBy.length;
  var groups = m.groupBy.map(function (g) { return '`' + g.column + '`'; }).join(', ');
  var inSpan = function (s) { return d + " >= '" + s.from + "' AND " + d + " < '" + s.to + "'"; };
  var sum = function (s, expr) { return 'SUM(CASE WHEN ' + inSpan(s) + ' THEN ' + expr + ' ELSE 0 END)'; };
  var exprs = ['`Invoiced Dollars`', '`Invoiced Quantity`', '`Invoiced Dollars` + `Inventory Cost Dollars`'];
  var sums = [];
  [p.ytd, p.lytd].forEach(function (s) { exprs.forEach(function (e) { sums.push(sum(s, e)); }); });
  return sqlRows('SELECT ' + groups + ', ' + sums.join(', ') + ' FROM ' + DATASET +
    whereSQL([DIST_INVOICE_LINES].concat(filterSQL(), '((' + inSpan(p.ytd) + ') OR (' + inSpan(p.lytd) + '))')) +
    ' GROUP BY ' + groups).then(function (rows) {
    var list = rows.map(function (r) {
      var v = r.slice(k).map(function (x) { return Number(x) || 0; });
      var o = { ytd: v[0], units: v[1], margin: v[2], lytd: v[3], lUnits: v[4], lMargin: v[5] };
      r.slice(0, k).forEach(function (x, i) { o['g' + i] = x === null ? '' : x; });
      o.name = o['g' + (k - 1)];
      var mPct = o.ytd ? o.margin / o.ytd : 0, lPct = o.lytd ? o.lMargin / o.lytd : 0;
      o.dChg = movementChange(o.ytd, o.lytd);
      o.uChg = movementChange(o.units, o.lUnits);
      o.mChg = movementChange(o.margin, o.lMargin);
      o.dVar = o.ytd - o.lytd;
      o.uVar = o.units - o.lUnits;
      o.mVar = o.margin - o.lMargin;
      o.mPct = mPct;
      o.bps = (mPct - lPct) * 100;
      return o;
    });
    assignRank(list, 'ytd', 'rYtd');
    assignRank(list, 'lytd', 'rLytd');
    list.forEach(function (o) { o.move = o.rLytd - o.rYtd; });
    list.sort(function (a, b) { return a.rYtd - b.rYtd || String(a.name).localeCompare(String(b.name)); });
    return { period: p, rows: list };
  });
}

function movementCell(c, r, mode) {
  if (c.varKey && mode === 'variance') c = { key: c.varKey, fmt: c.varFmt };
  var v = r[c.key];
  if (c.fmt === 'count') return '<td class="num' + (v < 0 ? ' neg' : '') + '">' + esc(NUM_FORMATS.whole.format(v)) + '</td>';
  if (c.fmt === 'move') return '<td>' + rankVariance(r) + '</td>';
  if (c.fmt === 'text') return '<td>' + esc(v) + '</td>';
  if (c.fmt === 'rank') return '<td class="num">' + v + '</td>';
  if (c.fmt === 'money') return '<td class="num' + (v < 0 ? ' neg' : '') + '">' + esc(money(v)) + '</td>';
  if (c.fmt === 'pct2') return '<td class="num">' + (v * 100).toFixed(2) + '%</td>';
  if (v === null) return '<td class="num">—</td>';
  var text = c.fmt === 'bps' ? v.toFixed(2) : (v * 100).toFixed(2) + '%';
  return '<td class="num' + (v < 0 ? ' neg' : '') + '">' + esc(text) + '</td>';
}

function movementTableHTML(tab, d, key, mode, query) {
  var m = tab.movement, cols = movementColumns(m);
  if (d === 'loading' || d === undefined) return '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return '<p class="kpicard__msg">Could not load this table. See the error details above.</p>';
  if (!d.rows.length) return '<p class="kpicard__msg">No purchases match the current filters.</p>';
  var p = d.period, q = (query || '').trim().toLowerCase();
  var rows = !q ? d.rows : d.rows.filter(function (r) {
    return m.groupBy.some(function (g, i) { return String(r['g' + i]).toLowerCase().indexOf(q) !== -1; });
  });
  var span = p.range ? ' · ' + esc(rangeText(p.range)) + ' vs. ' + esc(rangeText(p.priorRange)) + ' (date range)'
    : ' · Jan – ' + esc(monthYear(p.year, p.month)) + ' vs. Jan – ' + esc(monthYear(p.year - 1, p.month)) + ' (through last complete month)';
  if (!rows.length) return '<p class="kpicard__period">No ' + esc(m.noun) + ' contain “' + esc(query.trim()) + '”' + span + '</p>';
  return '<p class="kpicard__period">' + (q ? rows.length.toLocaleString('en-US') + ' of ' : '') + d.rows.length.toLocaleString('en-US') + ' ' + esc(m.noun) +
      (q ? ' contain “' + esc(query.trim()) + '”' : '') + span + '</p>' +
    '<div class="dtable-wrap"><table class="dtable dtable--movement">' +
      '<colgroup>' + cols.map(function (c) { return c.width ? '<col style="width:' + c.width + '">' : '<col>'; }).join('') + '</colgroup>' +
      '<thead><tr>' + cols.map(function (c) {
        return '<th' + (c.fmt === 'text' || c.fmt === 'move' ? '' : ' class="num"') + (c.sorted ? ' aria-sort="ascending"' : '') + '>' +
          esc(c.label) + (c.sorted ? ' <span aria-hidden="true">&#8593;</span>' : '') + '</th>';
      }).join('') + '</tr></thead>' +
      '<tbody>' + shownRows(key, rows).map(function (r) {
        return '<tr>' + cols.map(function (c) { return movementCell(c, r, mode); }).join('') + '</tr>';
      }).join('') + '</tbody>' +
    '</table></div>' + moreRowsHTML(key, rows.length, m.noun);
}

var INVOICE_METRICS = [
  { key: 'rYtd', label: 'Rank YTD', fmt: 'rank', sorted: true, width: 80 },
  { key: 'ytd', label: 'Purchases YTD Last Month', fmt: 'money' },
  { key: 'lytd', label: 'Purchases LYTD Last Month', fmt: 'money' },
  { label: 'YTD Dollars Change', fmt: 'toggle', pct: 'dPct', v: 'dVar', vf: 'dollars' },
  { key: 'units', label: 'Units YTD Last Month', fmt: 'count' },
  { key: 'lUnits', label: 'Units LYTD Last Month', fmt: 'count' },
  { label: 'YTD Units Change', fmt: 'toggle', pct: 'uPct', v: 'uVar', vf: 'units' },
  { key: 'fcst', label: 'Forecast Units YTD Last Month', fmt: 'count' },
  { label: 'YTD Forecast Variance', fmt: 'toggle', pct: 'fPct', v: 'fVar', vf: 'units' },
  { key: 'margin', label: 'YTD Last Month Margin Dollars', fmt: 'money' },
  { key: 'lMargin', label: 'LYTD Last Month Margin Dollars', fmt: 'money' },
  { label: 'YTD Margin Dollar Change', fmt: 'toggle', pct: 'mChg', v: 'mVar', vf: 'dollars' },
  { key: 'mPct', label: 'YTD Last Month Margin %', fmt: 'pct' },
  { key: 'lPct', label: 'LYTD Last Month Margin %', fmt: 'pct' },
  { key: 'mPctVar', label: 'YTD Margin % Variance', fmt: 'pts' },
  { label: 'YTD vs. LY Dollar Change', fmt: 'toggle', pct: 'lyDPct', v: 'lyDVar', vf: 'dollars' },
  { key: 'members', label: 'Unique Members', fmt: 'count' },
  { key: 'lyD', label: 'Purchases Last Year', fmt: 'money' },
  { label: 'YTD vs. LY Units Change', fmt: 'toggle', pct: 'lyUPct', v: 'lyUVar', vf: 'units' },
  { key: 'lyU', label: 'Units Last Year', fmt: 'count' },
  { label: 'YTD vs. LY Margin Dollar Change', fmt: 'toggle', pct: 'lyMPct', v: 'lyMVar', vf: 'dollars' },
  { key: 'lyM', label: 'Last Year Margin Dollars', fmt: 'money' },
  { key: 'lyPct', label: 'Last Year Margin Percent', fmt: 'pct' },
  { key: 'lyMPctVar', label: 'YTD vs LY Margin % Variance', fmt: 'pts' }
];
var INVOICE_COL_W = 112;

function domoDollars(v) {
  var n = Math.round(v), digits = NUM_FORMATS.whole.format(Math.abs(n));
  return n > 0 ? '$' + digits : n < 0 ? '$-' + digits : '';
}
function domoUnits(v) {
  var n = Math.round(v);
  return n ? NUM_FORMATS.whole.format(n) : '';
}

var SKU_METRICS = [
  { key: 'rYtd', label: 'Rank YTD', fmt: 'rank', sorted: true, width: 80 },
  { key: 'cyUnits', label: 'YTD Invoiced Units', fmt: 'count' },
  { key: 'isUnits', label: 'Invoiced Sales Units', fmt: 'count' },
  { key: 'r52Units', label: 'Units R52', fmt: 'count' },
  { key: 'ytd', label: 'Purchases YTD Last Month', fmt: 'money' },
  { key: 'lytd', label: 'Purchases LYTD Last Month', fmt: 'money' },
  { label: 'YTD Dollars Change', fmt: 'toggle', pct: 'dPct', v: 'dVar', vf: 'dollars' },
  { key: 'units', label: 'Units YTD Last Month', fmt: 'count' },
  { key: 'lUnits', label: 'Units LYTD Last Month', fmt: 'count' },
  { label: 'YTD Units Change', fmt: 'toggle', pct: 'uPct', v: 'uVar', vf: 'units' },
  { key: 'fcst', label: 'Forecast Units YTD Last Month', fmt: 'count' },
  { label: 'YTD Forecast Variance', fmt: 'toggle', pct: 'fPct', v: 'fVar', vf: 'units' },
  { key: 'margin', label: 'YTD Last Month Margin Dollars', fmt: 'money' },
  { key: 'lMargin', label: 'LYTD Last Month Margin Dollars', fmt: 'money' },
  { label: 'YTD Margin Dollars Change', fmt: 'toggle', pct: 'mChg', v: 'mVar', vf: 'dollars' },
  { key: 'mPct', label: 'YTD Last Month Margin %', fmt: 'pct' },
  { key: 'lPct', label: 'LYTD Last Month Margin %', fmt: 'pct' },
  { key: 'mPctVar', label: 'YTD Margin Change (Basis Points)', fmt: 'pts' },
  { key: 'members', label: 'Unique Members', fmt: 'count' },
  { key: 'lyD', label: 'Purchases Last Year', fmt: 'money' },
  { label: 'YTD vs. LY Dollars Change', fmt: 'toggle', pct: 'lyDPct', v: 'lyDVar', vf: 'dollars' },
  { key: 'lyU', label: 'Units Last Year', fmt: 'count' },
  { label: 'Units Compare to LY', fmt: 'toggle', pct: 'lyUPct', v: 'lyUVar', vf: 'units' },
  { key: 'lyM', label: 'Last Year Margin Dollars', fmt: 'money' },
  { label: 'YTD vs. LY Margin Dollar Change', fmt: 'toggle', pct: 'lyMPct', v: 'lyMVar', vf: 'dollars' },
  { key: 'lyPct', label: 'Last Year Margin %', fmt: 'pct' },
  { key: 'lyMPctVar', label: 'YTD vs. LY Margin % Variance (Basis Points)', fmt: 'pts' }
];
var R52_METRICS = [
  { key: 'rYtd', label: 'Rank R52', fmt: 'rank', sorted: true, width: 80 },
  { key: 'ytd', label: 'Purchases R52', fmt: 'money', group: 'purchases' },
  { key: 'lytd', label: 'Purchases Prior R52', fmt: 'money', group: 'purchases' },
  { label: 'R52 Purchases Change', fmt: 'toggle', pct: 'dPct', v: 'dVar', vf: 'dollars', group: 'purchases' },
  { key: 'units', label: 'Units R52', fmt: 'count', group: 'units' },
  { key: 'lUnits', label: 'Units Prior R52', fmt: 'count', group: 'units' },
  { label: 'R52 Units Change', fmt: 'toggle', pct: 'uPct', v: 'uVar', vf: 'units', group: 'units' },
  { key: 'fcst', label: 'Forecast Units R52', fmt: 'count', group: 'forecast' },
  { label: 'R52 Forecast Variance', fmt: 'toggle', pct: 'fPct', v: 'fVar', vf: 'units', group: 'forecast' },
  { key: 'margin', label: 'Margin Dollars R52', fmt: 'money', group: 'margin' },
  { key: 'lMargin', label: 'Margin Dollars Prior R52', fmt: 'money', group: 'margin' },
  { label: 'R52 Margin Dollars Variance', fmt: 'toggle', pct: 'mChg', v: 'mVar', vf: 'dollars', group: 'margin' },
  { key: 'mPct', label: 'R52 Margin %', fmt: 'pct', group: 'mpct' },
  { key: 'lPct', label: 'Prior R52 Margin %', fmt: 'pct', group: 'mpct' },
  { key: 'mPctVar', label: 'R52 Margin % Variance', fmt: 'pts', group: 'mpct' },
  { key: 'members', label: 'Unique Members', fmt: 'count' }
];
var INVOICE_GROUPS = { purchases: 'Purchases', units: 'Units', forecast: 'Forecast', margin: 'Margin Dollars', mpct: 'Margin %' };
var INVOICE_METRIC_SETS = { sku: SKU_METRICS, r52: R52_METRICS, member: SKU_METRICS.filter(function (c) {
  return ['cyUnits', 'isUnits', 'r52Units'].indexOf(c.key) === -1;
}) };

var RECENT_UNITS = [{ key: 'cyUnits' }, { key: 'isUnits' }, { key: 'r52Units' }];
function recentUnitPeriods() {
  var now = new Date(), y = now.getFullYear();
  var today = isoDay(new Date(Date.UTC(y, now.getMonth(), now.getDate())));
  var r = activeRange();
  return { cyUnits: r ? rangeSpan(r) : { from: y + '-01-01', to: today }, isUnits: null, r52Units: r52Period().r52 };
}

var REPORT_DATE = 'COALESCE(`Invoice Date`, `Forecast Date`)';

function loadInvoiceTable(spec) {
  var r52 = spec.period === 'r52' ? r52Period() : null;
  var p = r52 ? { ytd: r52.r52, lytd: r52.prior, r52: r52 } : lastMonthYTD();
  var ly = r52 ? r52.prior : { from: (p.year - 1) + '-01-01', to: p.year + '-01-01' };
  var S = DIST_INVOICE_LINES, F = "`Line Type` = 'Forecast'", d = REPORT_DATE, fd = REPORT_DATE, g = '`' + spec.group + '`';
  var span = function (col, s) { return col + " >= '" + s.from + "' AND " + col + " < '" + s.to + "'"; };
  var sum = function (s, expr) { return 'SUM(CASE WHEN (' + S + ') AND ' + span(d, s) + ' THEN ' + expr + ' ELSE 0 END)'; };
  var DOL = '`Invoiced Dollars`', QTY = '`Invoiced Quantity`', MAR = '`Invoiced Dollars` + `Inventory Cost Dollars`';
  var maxCols = spec.columns.filter(function (c) { return c.agg === 'max'; });
  var listCols = spec.columns.filter(function (c) { return c.agg === 'list'; });
  var groupCols = spec.columns.filter(function (c) { return c.agg === 'group'; });
  var gs = [g].concat(groupCols.map(function (c) { return '`' + c.column + '`'; })).join(', ');
  var n = 1 + groupCols.length;
  var rowId = function (r) { return r.slice(0, n).map(function (x) { return x === null ? '' : String(x); }).join('\u0001'); };
  var recent = spec.recent ? recentUnitPeriods() : null;
  var selects = [p.ytd, p.lytd, ly].map(function (s) { return sum(s, DOL); })
    .concat([p.ytd, p.lytd, ly].map(function (s) { return sum(s, QTY); }))
    .concat([p.ytd, p.lytd, ly].map(function (s) { return sum(s, MAR); }))
    .concat(['SUM(CASE WHEN (' + F + ') AND ' + span(fd, p.ytd) + ' THEN `Forecast Units` ELSE 0 END)',
      r52 ? "COUNT(DISTINCT CASE WHEN `Line Type` = 'Sales Invoice' THEN `Parent Member Number` END)"
        : 'COUNT(DISTINCT CASE WHEN (' + S + ') AND ' + span(d, p.ytd) + ' THEN `Parent Member Number` END)'])
    .concat(maxCols.map(function (c) { return 'MAX(`' + c.column + '`)'; }))
    .concat(recent ? RECENT_UNITS.map(function (u) {
      return recent[u.key] ? sum(recent[u.key], QTY) : 'SUM(CASE WHEN (' + S + ') THEN ' + QTY + ' ELSE 0 END)';
    }) : []);
  var lo = [ly.from, p.ytd.from, p.lytd.from].sort()[0];
  var salesRows = recent || r52 ? '(' + S + ')' :'(' + S + ') AND ' + d + " >= '" + lo + "' AND " + d + " < '" + p.ytd.to + "'";
  var tableFilter = spec.where ? ['(' + spec.where + ')'] : [];
  var rowsCond = '((' + salesRows + ') OR ((' + F + ')' + (r52 ? '' : ' AND ' + span(fd, p.ytd)) + '))', filters = filterSQL();
  var where = whereSQL([rowsCond].concat(tableFilter, filters));
  var main = sqlRows('SELECT ' + gs + ', ' + selects.join(', ') + ' FROM ' + DATASET + where + ' GROUP BY ' + gs);
  var full = filters.length ? sqlRows('SELECT ' + gs + ', ' + sum(p.ytd, DOL) + ' FROM ' + DATASET +
    whereSQL([rowsCond].concat(tableFilter)) + ' GROUP BY ' + gs) : Promise.resolve(null);
  var lists = listCols.length ? sqlRows('SELECT ' + [gs].concat(listCols.map(function (c) { return '`' + c.column + '`'; })).join(', ') + ' FROM ' + DATASET +
    whereSQL([salesRows].concat(tableFilter, filters)) + ' GROUP BY ' + [gs].concat(listCols.map(function (c) { return '`' + c.column + '`'; })).join(', ')) : Promise.resolve([]);
  return Promise.all([main, lists, full]).then(function (res) {
    var vals = {};
    res[1].forEach(function (r) {
      var id = rowId(r), o = vals[id] || (vals[id] = {});
      listCols.forEach(function (c, i) {
        var v = r[n + i];
        if (v === null || String(v).trim() === '') return;
        (o[c.key] = o[c.key] || {})[v] = true;
      });
    });
    var list = res[0].map(function (r) {
      var v = r.slice(n, n + 11).map(function (x) { return Number(x) || 0; });
      var o = { g: r[0] === null ? '' : r[0], id: rowId(r), ytd: v[0], lytd: v[1], lyD: v[2], units: v[3], lUnits: v[4], lyU: v[5],
        margin: v[6], lMargin: v[7], lyM: v[8], fcst: v[9], members: v[10] };
      groupCols.forEach(function (c, i) { o[c.key] = r[1 + i] === null ? '' : r[1 + i]; });
      maxCols.forEach(function (c, i) { o[c.key] = r[n + 11 + i] === null ? '' : r[n + 11 + i]; });
      if (recent) RECENT_UNITS.forEach(function (u, i) { o[u.key] = Number(r[n + 11 + maxCols.length + i]) || 0; });
      listCols.forEach(function (c) { o[c.key] = Object.keys((vals[o.id] || {})[c.key] || {}).sort().join(', '); });
      var pctOf = function (m, s) { return s ? m / s : 0; };
      o.dPct = movementChange(o.ytd, o.lytd); o.dVar = o.ytd - o.lytd;
      o.uPct = movementChange(o.units, o.lUnits); o.uVar = o.units - o.lUnits;
      o.fPct = movementChange(o.units, o.fcst); o.fVar = o.units - o.fcst;
      o.mChg = movementChange(o.margin, o.lMargin); o.mVar = o.margin - o.lMargin;
      o.mPct = pctOf(o.margin, o.ytd); o.lPct = pctOf(o.lMargin, o.lytd); o.lyPct = pctOf(o.lyM, o.lyD);
      o.mPctVar = (o.mPct - o.lPct) * 100;
      o.lyDPct = movementChange(o.ytd, o.lyD); o.lyDVar = o.ytd - o.lyD;
      o.lyUPct = movementChange(o.units, o.lyU); o.lyUVar = o.units - o.lyU;
      o.lyMPct = movementChange(o.margin, o.lyM); o.lyMVar = o.margin - o.lyM;
      o.lyMPctVar = (o.mPct - o.lyPct) * 100;
      return o;
    });
    if (res[2]) {
      var all = res[2].map(function (r) { return { id: rowId(r), ytd: Number(r[n]) || 0 }; }), rank = {};
      assignRank(all, 'ytd', 'rYtd');
      all.forEach(function (o) { rank[o.id] = o.rYtd; });
      list.forEach(function (o) { o.rYtd = rank[o.id] || all.length + 1; });
    } else assignRank(list, 'ytd', 'rYtd');
    list.sort(function (a, b) { return a.rYtd - b.rYtd || a.id.localeCompare(b.id); });
    return { period: p, lastYear: p.year - 1, rows: list };
  });
}

function r52InvoiceText(p) { return 'Rolling 52 weeks: R52 = ' + r52PeriodText(p.r52).replace(' vs. ', ', Prior R52 = ') + ', Unique Members = all dates'; }
function invoicePeriodText(spec, d) {
  var p = d.period;
  if (p.r52) return r52InvoiceText(p);
  if (p.range) return 'Date range: YTD = ' + rangeText(p.range) + ', LYTD = ' + rangeText(p.priorRange) + ', Last Year = all of ' + d.lastYear +
    (spec.recent ? '. YTD Invoiced Units = the date range, Invoiced Sales Units = all dates, Units R52 = 52 weeks through ' + dayLabel(p.range.end, true) : '');
  return 'Data through the last complete month (' + monthYear(p.year, p.month) + '): YTD = Jan – ' + monthYear(p.year, p.month) +
    ', LYTD = Jan – ' + monthYear(p.year - 1, p.month) + ', Last Year = all of ' + d.lastYear +
    (spec.recent ? '. YTD Invoiced Units = Jan 1 – yesterday, Invoiced Sales Units = all dates, Units R52 = 52 weeks through yesterday' : '');
}

function invoiceColumns(spec) {
  return [{ key: 'g', label: spec.group, fmt: 'text', width: spec.groupWidth || 110, stick: true }]
    .concat(spec.columns, INVOICE_METRIC_SETS[spec.metrics] || INVOICE_METRICS);
}

function invoiceCell(c, r, mode) {
  var v, text, neg = false;
  if (c.fmt === 'toggle') {
    if (mode === 'variance') {
      v = r[c.v]; neg = v < 0;
      text = c.vf === 'dollars' ? domoDollars(v) : domoUnits(v);
    } else { v = r[c.pct]; neg = v < 0; text = (v * 100).toFixed(2) + '%'; }
    return { text: text, cls: 'num' + (neg ? ' neg' : '') };
  }
  v = r[c.key];
  if (c.fmt === 'text') return { text: String(v), cls: '' };
  if (c.fmt === 'rank') return { text: String(v), cls: 'num' };
  if (c.fmt === 'money') return { text: money(v), cls: 'num' + (v < 0 ? ' neg' : '') };
  if (c.fmt === 'count') return { text: NUM_FORMATS.whole.format(v), cls: 'num' + (v < 0 ? ' neg' : '') };
  if (c.fmt === 'pts') return { text: v.toFixed(2), cls: 'num' + (v < 0 ? ' neg' : '') };
  return { text: (v * 100).toFixed(2) + '%', cls: 'num' + (v < 0 ? ' neg' : '') };
}

function invoiceTableHTML(spec, d, key, mode) {
  if (d === 'loading' || d === undefined) return '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return '<p class="kpicard__msg">Could not load this table. See the error details above.</p>';
  var p = d.period;
  var period = '<p class="kpicard__period">' + d.rows.length.toLocaleString('en-US') + ' ' + esc(spec.noun) + ' · ' + esc(invoicePeriodText(spec, d)) + '</p>';
  if (!d.rows.length) return period + '<p class="kpicard__msg">No purchases match the current filters.</p>';
  var cols = invoiceColumns(spec), left = 0, total = 0;
  cols.forEach(function (c) {
    c.w = c.width || INVOICE_COL_W;
    if (c.stick) { c.left = left; left += c.w; }
    total += c.w;
  });
  var lastStick = cols.filter(function (c) { return c.stick; }).pop();
  var cellAttrs = function (c, cls) {
    var all = [cls].concat(c.stick ? ['stick'] : [], c === lastStick ? ['stick-last'] : []).filter(Boolean).join(' ');
    return (all ? ' class="' + all + '"' : '') + (c.stick ? ' style="left:' + c.left + 'px"' : '');
  };
  var colHead = function (c, extra, cls) {
    return '<th' + cellAttrs(c, [c.fmt === 'text' ? '' : 'num'].concat(cls || []).filter(Boolean).join(' ')) + (extra || '') + (c.sorted ? ' aria-sort="ascending"' : '') + '>' +
      esc(c.label) + (c.sorted ? ' <span aria-hidden="true">&#8593;</span>' : '') + '</th>';
  };
  var grouped = cols.some(function (c) { return c.group; }), head;
  if (grouped) {
    var band = '', sub = '';
    cols.forEach(function (c, i) {
      if (!c.group) { band += colHead(c, ' rowspan="2"'); return; }
      var first = c.gfirst = i === 0 || cols[i - 1].group !== c.group;
      if (first) {
        var span = 1;
        while (cols[i + span] && cols[i + span].group === c.group) span++;
        band += '<th colspan="' + span + '" scope="colgroup" class="ghead gstart g-' + c.group + '">' + esc(INVOICE_GROUPS[c.group]) + '</th>';
      }
      sub += colHead(c, '', ['g-' + c.group].concat(first ? ['gstart'] : []));
    });
    head = '<tr>' + band + '</tr><tr>' + sub + '</tr>';
  } else head = '<tr>' + cols.map(function (c) { return colHead(c); }).join('') + '</tr>';
  return period +
    '<div class="dtable-wrap"><table class="dtable dtable--wide' + (grouped ? ' dtable--grouped' : '') + '" style="width:' + total + 'px">' +
      '<colgroup>' + cols.map(function (c) { return '<col style="width:' + c.w + 'px">'; }).join('') + '</colgroup>' +
      '<thead>' + head + '</thead>' +
      '<tbody>' + shownRows(key, d.rows).map(function (r) {
        return '<tr>' + cols.map(function (c) {
          var x = invoiceCell(c, r, mode), cls = [x.cls].concat(c.group ? ['g-' + c.group] : [], c.gfirst ? ['gstart'] : []).join(' ');
          return '<td' + cellAttrs(c, cls) + '>' + esc(x.text) + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</tbody>' +
    '</table></div>' + moreRowsHTML(key, d.rows.length, spec.noun);
}

var MG_METRICS = [
  { key: 'dol', label: 'Invoiced Dollars', fmt: 'money' },
  { key: 'qty', label: 'Invoiced Quantity', fmt: 'count' },
  { key: 'fc', label: 'Forecast Units', fmt: 'count' },
  { key: 'mar', label: 'Margin Dollars', fmt: 'money' },
  { key: 'mp', label: 'Margin %', fmt: 'pct' }
];
var gridMetric = {}, gridChosen = {}, gridPick = {}, gridView = {}, mgOpen = null;
var gridAuto = {};
var GRID_DATE = 'COALESCE(`Forecast Date`, `Invoice Date`)';

function mgQuery(g, prior) {
  var S = DIST_INVOICE_LINES, F = "`Line Type` = 'Forecast'", d = GRID_DATE;
  var groupCols = g.columns.filter(function (c) { return c.agg === 'group'; });
  return { S: S, F: F, d: d, gc: '`' + g.group + '`', groupCols: groupCols, n: 1 + groupCols.length,
    gs: ['`' + g.group + '`'].concat(groupCols.map(function (c) { return '`' + c.column + '`'; })).join(', '),
    maxCols: g.columns.filter(function (c) { return c.agg === 'max'; }),
    split: g.columns.filter(function (c) { return c.agg === 'split'; })[0],
    base: ['((' + S + ') OR (' + F + '))', d + " >= '" + (g.from - (prior ? 1 : 0)) + "-01-01' AND " + d + " < '" + (g.to + 1) + "-01-01'"]
      .concat(g.where ? ['(' + g.where + ')'] : [], filterSQL()) };
}
function mgRowId(r, n) { return r.slice(0, n).map(function (x) { return x === null ? '' : String(x); }).join('\u0001'); }

function loadMonthGrid(g) {
  var q = mgQuery(g), now = new Date(), Y = now.getFullYear();
  return sqlRows('SELECT ' + q.gs + q.maxCols.map(function (c) { return ', MAX(`' + c.column + '`)'; }).join('') +
    ', SUM(CASE WHEN (' + q.S + ') AND YEAR(' + q.d + ') = ' + Y + ' THEN `Invoiced Dollars` ELSE 0 END)' +
    ' FROM ' + DATASET + whereSQL(q.base) + ' GROUP BY ' + q.gs).then(function (rows) {
    var byId = {}, n = q.n, k = q.maxCols.length, list = [];
    rows.forEach(function (r) {
      var id = mgRowId(r, n), sortV = Number(r[n + k]) || 0;
      if (byId[id]) { byId[id].sortV += sortV; return; }
      var o = byId[id] = { id: id, g: r[0] === null ? '' : r[0], cells: {}, splits: {}, sortV: sortV };
      q.groupCols.forEach(function (c, i) { o[c.key] = r[1 + i] === null ? '' : r[1 + i]; });
      q.maxCols.forEach(function (c, i) { o[c.key] = r[n + i] === null ? '' : r[n + i]; });
      list.push(o);
    });
    assignRank(list, 'sortV', 'rank');
    list.sort(function (a, b) { return a.rank - b.rank || a.id.localeCompare(b.id); });
    var years = [];
    for (var y = g.from; y <= g.to; y++) years.push(y);
    return { years: years, thisYear: Y, thisMonth: now.getMonth() + 1, rows: list, byId: byId };
  });
}

var MG_BATCH = 200;
function mgLoadCards(key, d, cards) {
  var todo = cards.filter(function (o) { return !o.loaded && !o.loading && !o.failed; });
  if (!todo.length) return;
  var mine = {};
  todo.forEach(function (o) { o.loading = true; mine[o.id] = true; });
  var q = mgQuery(mgGrid(key), true), n = q.n, b = n + (q.split ? 1 : 0), yr = 'YEAR(' + q.d + ')', mo = 'MONTH(' + q.d + ')';
  var gs = q.gs + (q.split ? ', `' + q.split.column + '`' : '');
  var when = function (cond, expr) { return 'SUM(CASE WHEN (' + cond + ') THEN ' + expr + ' ELSE 0 END)'; };
  var sums = [when(q.S, '`Invoiced Dollars`'), when(q.S, '`Invoiced Quantity`'), when(q.F, '`Forecast Units`'),
    when(q.S, '`Invoiced Dollars` + `Inventory Cost Dollars`')];
  var batches = [];
  for (var i = 0; i < todo.length; i += MG_BATCH) batches.push(todo.slice(i, i + MG_BATCH));
  var redraw = function () {
    var box = document.getElementById('mgrid-' + key);
    if (slotData[key] === d && box) box.innerHTML = mgCardsHTML(mgGrid(key), d, key);
  };
  Promise.all(batches.map(function (batch) {
    var inList = '(' + q.gc + ' IN (' + batch.map(function (o) { return sqlString(o.g); }).join(', ') + ')' +
      (batch.some(function (o) { return o.g === ''; }) ? ' OR ' + q.gc + ' IS NULL' : '') + ')';
    return sqlRows('SELECT ' + gs + ', ' + yr + ', ' + mo + ', ' + sums.join(', ') + ' FROM ' + DATASET +
      whereSQL(q.base.concat(inList)) + ' GROUP BY ' + gs + ', ' + yr + ', ' + mo);
  })).then(function (results) {
    results.forEach(function (rows) {
      rows.forEach(function (r) {
        var id = mgRowId(r, n), o = d.byId[id], y = Number(r[b]), m = Number(r[b + 1]);
        if (!o || !mine[id] || !(m >= 1 && m <= 12)) return;
        var v = r.slice(b + 2, b + 6).map(function (x) { return Number(x) || 0; });
        mgAdd(o.cells, y, m - 1, v);
        if (q.split) {
          var sv = r[n] === null ? '' : String(r[n]);
          mgAdd(o.splits[sv] = o.splits[sv] || {}, y, m - 1, v);
        }
      });
    });
    todo.forEach(function (o) { o.loading = false; o.loaded = true; });
    redraw();
  }, function () {
    todo.forEach(function (o) { o.loading = false; o.failed = true; });
    redraw();
  });
}

function mgAdd(cells, y, m, v) {
  var c = (cells[y] = cells[y] || [])[m] || (cells[y][m] = { dol: 0, qty: 0, fc: 0, mar: 0 });
  c.dol += v[0]; c.qty += v[1]; c.fc += v[2]; c.mar += v[3];
}
function mgTotal(cells, year, months) {
  var t = { dol: 0, qty: 0, fc: 0, mar: 0 }, row = cells[year] || [];
  for (var i = 0; i < months; i++) if (row[i]) ['dol', 'qty', 'fc', 'mar'].forEach(function (k) { t[k] += row[i][k]; });
  return t;
}
function mgCells(key, o) {
  var v = (gridView[key] || {})[o.id];
  return v === undefined ? o.cells : o.splits[v] || {};
}
function mgFollowFilters(key, d) {
  if (filterSQL().length) {
    gridChosen[key] = d.rows.map(function (o) { return o.id; });
    gridAuto[key] = true;
  } else if (gridAuto[key]) {
    gridChosen[key] = [];
    gridAuto[key] = false;
  }
  delete rowLimits['inv-' + key];
}
function mgGrid(key) {
  var p = key.split('-').map(Number);
  return slotTabs(currentView().slots[p[0]])[p[1]].tables[p[2]].grid;
}
function mgValue(c, key) {
  if (!c) return null;
  return key === 'mp' ? (c.dol ? c.mar / c.dol : null) : c[key];
}
function mgText(m, v, compact) {
  if (v === null) return '–';
  return m.fmt === 'money' ? money(v, compact) : m.fmt === 'count' ? count(v, compact) : ratioPct(v);
}
function mgMetric(key) { return MG_METRICS.filter(function (m) { return m.key === key; })[0]; }

function monthGridHTML(g, d, key) {
  if (d === 'loading' || d === undefined) return '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return '<p class="kpicard__msg">Could not load this table. See the error details above.</p>';
  var metric = gridMetric[key] || 'dol';
  var pills = MG_METRICS.map(function (m) {
    var on = m.key === metric;
    return '<button type="button" class="mg__pill' + (on ? ' is-active' : '') + '" aria-pressed="' + on + '" data-mg-key="' + key + '" data-mg-metric="' + m.key + '">' + esc(m.label) + '</button>';
  }).join('');
  var legend = '<span class="mlegend" aria-hidden="true">Lower' + [1, 2, 3, 4, 5].map(function (s) { return '<i class="hm' + s + '"></i>'; }).join('') + 'Higher</span>';
  return '<p class="kpicard__period">' + d.rows.length.toLocaleString('en-US') + ' ' + esc(g.noun) + ' · ' + (g.from === g.to ? g.from : g.from + ' – ' + g.to) +
      ' by month · each card\'s tiles are shaded against its own highest month · click a month for all five numbers</p>' +
    '<div class="mg__bar">' + mgSelHTML(g, d, key) +
      '<div class="mg__pills" role="group" aria-label="Tiles show">' + pills + '</div>' + legend +
    '</div>' +
    '<div id="mgrid-' + key + '">' + mgCardsHTML(g, d, key) + '</div>';
}

function mgCardsHTML(g, d, key) {
  var M = mgMetric(gridMetric[key] || 'dol'), chosen = selectedSet(gridChosen[key]);
  if (!d.rows.length) return '<p class="kpicard__msg">No sales match the current filters.</p>';
  var rows = d.rows.filter(function (o) { return chosen[o.id]; });
  if (!rows.length) return '<p class="mg__empty">Pick one or more ' + esc(g.noun) + ' in the dropdown above to see their heat maps.</p>';
  var shown = shownRows('inv-' + key, rows);
  mgLoadCards(key, d, shown);
  var cards = shown.map(function (o) { return mgCardHTML(g, d, key, o, M); }).join('');
  return '<div class="mg__cards">' + cards + '</div>' + moreRowsHTML('inv-' + key, rows.length, g.noun);
}

function mgCardHTML(g, d, key, o, M) {
  var Y = d.thisYear, span = 'Jan' + (d.thisMonth > 1 ? '–' + MONTHS[d.thisMonth - 1] : '');
  var tagCol = g.columns.filter(function (c) { return c.agg === 'group'; }), nameCol = g.columns.filter(function (c) { return c.agg === 'max'; })[0];
  var idHTML = '<div class="mgcard__id">' + (nameCol ? '<span class="mgcard__num">' + esc(o.g) + '</span><span class="mgcard__name">' + esc(o[nameCol.key]) + '</span>'
    : '<span class="mgcard__name">' + esc(o.g === '' ? '(blank)' : o.g) + '</span>') + '</div>';
  if (!o.loaded) {
    return '<article class="mgcard" data-mg-cardid="' + esc(o.id) + '"><header class="mgcard__head"><span class="mgcard__rank">#' + o.rank + '</span>' +
      idHTML + '</header>' +
      '<p class="kpicard__msg">' + (o.failed ? 'Could not load this heat map. See the error details above.' : 'Loading…') + '</p></article>';
  }
  var cells = mgCells(key, o), view = (gridView[key] || {})[o.id], splits = Object.keys(o.splits).sort();
  var label = function (s) { return s === '' ? '(blank)' : s; };
  var viewBtn = function (v, text) {
    var on = v === view;
    return '<button type="button" data-mg-card="' + key + '" data-mg-view-id="' + esc(o.id) + '"' + (v === undefined ? '' : ' data-mg-view="' + esc(v) + '"') +
      ' aria-pressed="' + on + '"' + (on ? ' class="is-active"' : '') + '>' + esc(text) + '</button>';
  };
  var switcher = splits.length > 1
    ? '<div class="seg mgcard__seg" role="group" aria-label="Order class shown">' + viewBtn(undefined, 'Total') + splits.map(function (s) { return viewBtn(s, label(s)); }).join('') + '</div>'
    : splits.length ? '<span class="mgcard__tag">' + esc(label(splits[0])) + '</span>' : '';
  var max = 0;
  d.years.forEach(function (y) { (cells[y] || []).forEach(function (c) { var v = mgValue(c, M.key); if (v > max) max = v; }); });
  var cur = mgValue(mgTotal(cells, Y, d.thisMonth), M.key), prev = mgValue(mgTotal(cells, Y - 1, d.thisMonth), M.key);
  var pick = (gridPick[key] || {})[o.id];
  var yearTotal = function (y) {
    if (!cells[y]) return '<span class="mgtotal is-empty"></span>';
    var t = mgValue(mgTotal(cells, y, 12), M.key);
    return '<span class="mgtotal' + (t < 0 ? ' is-neg' : '') + '" title="' + esc(y + ' total: ' + mgText(M, t)) + '">' + esc(mgText(M, t, true)) + '</span>';
  };
  var quilt = '<span></span>' + MONTHS.map(function (m) { return '<span class="mg__mon">' + m + '</span>'; }).join('') + '<span class="mg__mon">Total</span>' +
      d.years.map(function (y) {
        return '<span class="mg__yr">' + y + '</span>' + MONTHS.map(function (mn, i) {
          var c = (cells[y] || [])[i], v = mgValue(c, M.key), picked = pick && pick.y === y && pick.m === i;
          var level = v > 0 && max > 0 ? Math.max(1, Math.ceil(v / max * HEAT_STEPS)) : 0;
          var cls = 'mgtile' + (!c ? ' is-empty' : level ? ' hm' + level : '') + (v < 0 ? ' is-neg' : '') +
            (y === Y && i === d.thisMonth - 1 ? ' is-now' : '') + (picked ? ' is-picked' : '');
          return '<button type="button" class="' + cls + '"' + (c ? '' : ' disabled') + ' aria-pressed="' + !!picked + '"' +
            ' data-mg-card="' + key + '" data-mg-id="' + esc(o.id) + '" data-mg-y="' + y + '" data-mg-m="' + i + '"' +
            ' aria-label="' + esc(mn + ' ' + y + ', ' + M.label + ': ' + (c ? mgText(M, v) : 'no data')) + '" title="' + esc(mn + ' ' + y + ': ' + (c ? mgText(M, v) : 'no data')) + '">' +
            '<span>' + (c && v !== null && v !== 0 ? esc(mgText(M, v, true)) : '') + '</span></button>';
        }).join('') + yearTotal(y);
      }).join('');
  return '<article class="mgcard" data-mg-cardid="' + esc(o.id) + '">' +
      '<header class="mgcard__head"><span class="mgcard__rank" title="Rank by ' + Y + ' Invoiced Dollars (total)">#' + o.rank + '</span>' +
        idHTML +
        tagCol.map(function (c) { return o[c.key] ? '<span class="mgcard__tag">' + esc(o[c.key]) + '</span>' : ''; }).join('') + switcher + '</header>' +
      '<p class="mgcard__sum">' + esc(M.label) + (view !== undefined ? ' (' + esc(label(view)) + ')' : splits.length > 1 ? ' (total)' : '') + ', ' + span + ': <strong>' + esc(mgText(M, cur)) + '</strong> ' + Y +
        ' vs. ' + esc(mgText(M, prev)) + ' ' + (Y - 1) + (M.fmt !== 'pct' ? ' ' + changeBadge(cur || 0, prev || 0, 'percent') : '') + '</p>' +
      '<div class="mgquilt">' + quilt + '</div>' +
      '<div class="mg__detail" aria-live="polite">' + mgDetailHTML(cells, pick) + '</div>' +
    '</article>';
}

function mgDetailHTML(cells, pick) {
  if (!pick) return '<p class="mg__hint">Click a month to see all five numbers.</p>';
  var c = (cells[pick.y] || [])[pick.m], p = (cells[pick.y - 1] || [])[pick.m];
  return '<p class="mg__dtitle">' + MONTHS[pick.m] + ' ' + pick.y + '</p><div class="mg__chips">' + MG_METRICS.map(function (m) {
    return '<div class="mg__chip"><span class="mg__clabel">' + esc(m.label) + '</span><span class="mg__cval">' + esc(mgText(m, mgValue(c, m.key))) + '</span>' +
      '<span class="mg__cprev">' + MONTHS[pick.m] + ' ' + (pick.y - 1) + ': ' + esc(p ? mgText(m, mgValue(p, m.key)) : '–') + '</span></div>';
  }).join('') + '</div>';
}

document.getElementById('kpiRow').addEventListener('click', function (e) {
  var pill = e.target.closest('[data-mg-metric]');
  if (pill) {
    var key = pill.getAttribute('data-mg-key'), metric = pill.getAttribute('data-mg-metric');
    gridMetric[key] = metric;
    drawSlot(+key.split('-')[0]);
    var again = document.querySelector('[data-mg-key="' + key + '"][data-mg-metric="' + metric + '"]');
    if (again) again.focus();
    return;
  }
  var vb = e.target.closest('[data-mg-view-id]');
  if (vb) {
    var vk = vb.getAttribute('data-mg-card'), vid = vb.getAttribute('data-mg-view-id'), views = gridView[vk] = gridView[vk] || {};
    if (vb.hasAttribute('data-mg-view')) views[vid] = vb.getAttribute('data-mg-view');
    else delete views[vid];
    var old = vb.closest('.mgcard'), wrap = document.createElement('div'), vd = slotData[vk];
    wrap.innerHTML = mgCardHTML(mgGrid(vk), vd, vk, vd.byId[vid], mgMetric(gridMetric[vk] || 'dol'));
    old.parentNode.replaceChild(wrap.firstChild, old);
    var btns = document.querySelectorAll('[data-mg-card="' + vk + '"][data-mg-view-id]');
    for (var bi = 0; bi < btns.length; bi++) {
      if (btns[bi].getAttribute('data-mg-view-id') === vid && btns[bi].getAttribute('aria-pressed') === 'true') { btns[bi].focus(); break; }
    }
    return;
  }
  var tile = e.target.closest('[data-mg-id]');
  if (!tile) return;
  var k = tile.getAttribute('data-mg-card'), id = tile.getAttribute('data-mg-id'), d = slotData[k];
  var pick = { y: +tile.getAttribute('data-mg-y'), m: +tile.getAttribute('data-mg-m') }, picks = gridPick[k] = gridPick[k] || {};
  var card = tile.closest('.mgcard'), same = picks[id] && picks[id].y === pick.y && picks[id].m === pick.m;
  card.querySelectorAll('.mgtile.is-picked').forEach(function (b) { b.classList.remove('is-picked'); b.setAttribute('aria-pressed', 'false'); });
  if (same) delete picks[id];
  else { picks[id] = pick; tile.classList.add('is-picked'); tile.setAttribute('aria-pressed', 'true'); }
  card.querySelector('.mg__detail').innerHTML = mgDetailHTML(mgCells(k, d.byId[id]), picks[id]);
});
function mgOptLabel(g, o) {
  var name = g.columns.filter(function (c) { return c.agg === 'max'; })[0];
  var tags = g.columns.filter(function (c) { return c.agg === 'group' && o[c.key] !== ''; }).map(function (c) { return o[c.key]; });
  return (o.g === '' ? '(blank)' : o.g) + (name && o[name.key] ? ' – ' + o[name.key] : '') + (tags.length ? ' · ' + tags.join(' · ') : '');
}
function mgSelHTML(g, d, key) {
  var chosen = (gridChosen[key] || []).filter(function (id) { return d.byId[id]; }), open = mgOpen && mgOpen.key === key;
  var text = !chosen.length ? 'Choose ' + g.noun : chosen.length === 1 ? mgOptLabel(g, d.byId[chosen[0]])
    : chosen.length === d.rows.length ? 'All ' + chosen.length.toLocaleString('en-US') + ' ' + g.noun : chosen.length.toLocaleString('en-US') + ' ' + g.noun + ' selected';
  return '<div class="mg__pick"><div class="msel" data-mgsel="' + key + '">' +
    '<button type="button" class="msel__btn' + (chosen.length ? ' is-set' : '') + '" data-mgsel-btn="' + key + '" aria-haspopup="true" aria-expanded="' + !!open + '">' +
      '<span class="msel__val">' + esc(text) + '</span>' + CHEVRON + '</button>' +
    '<div class="msel__panel"' + (open ? '' : ' hidden') + '>' +
      '<input type="search" class="msel__search" data-mgsel-find="' + key + '" placeholder="Search ' + esc(g.noun) + '" aria-label="Search ' + esc(g.noun) + '" autocomplete="off" />' +
      '<div class="msel__acts">' +
        '<button type="button" data-mgact="all">Select all</button>' +
        '<button type="button" data-mgact="contains" hidden></button>' +
        '<button type="button" data-mgact="clear">Clear all</button>' +
        '<button type="button" data-mgact="apply" class="msel__apply">Apply</button>' +
      '</div>' +
      '<div class="msel__list" role="group" aria-label="' + esc(g.noun) + '"></div>' +
      '<p class="msel__more" hidden></p>' +
    '</div></div></div>';
}
function mgMatches(key, q) {
  var g = mgGrid(key), d = slotData[key];
  q = q.trim().toLowerCase();
  return d.rows.filter(function (o) { return !q || mgOptLabel(g, o).toLowerCase().indexOf(q) !== -1; });
}
function mgDrawList() {
  if (!mgOpen) return;
  var box = document.querySelector('[data-mgsel="' + mgOpen.key + '"]'), g = mgGrid(mgOpen.key);
  var q = box.querySelector('.msel__search').value, matches = mgMatches(mgOpen.key, q), shown = matches.slice(0, FILTER_LIST_MAX);
  box.querySelector('.msel__list').innerHTML = shown.length ? shown.map(function (o) {
    return '<label class="msel__opt"><input type="checkbox" value="' + esc(o.id) + '"' + (mgOpen.draft[o.id] ? ' checked' : '') + ' /><span>' + esc(mgOptLabel(g, o)) + '</span></label>';
  }).join('') : '<p class="msel__none">No ' + esc(g.noun) + ' contain “' + esc(q.trim()) + '”</p>';
  var more = box.querySelector('.msel__more');
  more.hidden = matches.length <= FILTER_LIST_MAX;
  more.textContent = 'Showing ' + FILTER_LIST_MAX + ' of ' + matches.length.toLocaleString('en-US') + '. Type to narrow the list.';
  var contains = box.querySelector('[data-mgact="contains"]');
  contains.hidden = !q.trim() || !matches.length;
  contains.textContent = 'Select all that contain “' + q.trim() + '” (' + matches.length.toLocaleString('en-US') + ')';
}
function mgOpenSel(key) {
  if (openFilter) closeFilterPanel();
  mgOpen = { key: key, draft: selectedSet(gridChosen[key]) };
  var box = document.querySelector('[data-mgsel="' + key + '"]');
  box.querySelector('.msel__panel').hidden = false;
  box.querySelector('.msel__btn').setAttribute('aria-expanded', 'true');
  mgDrawList();
  box.querySelector('.msel__search').focus();
}
function mgCloseSel(returnFocus) {
  if (!mgOpen) return;
  var key = mgOpen.key, draft = mgOpen.draft;
  mgOpen = null;
  if (!slotData[key] || typeof slotData[key] !== 'object') return;
  var next = slotData[key].rows.filter(function (o) { return draft[o.id]; }).map(function (o) { return o.id; });
  var changed = next.join('\u0000') !== (gridChosen[key] || []).join('\u0000');
  gridChosen[key] = next;
  if (changed) { gridAuto[key] = false; delete rowLimits['inv-' + key]; drawSlot(+key.split('-')[0]); }
  var box = document.querySelector('[data-mgsel="' + key + '"]');
  if (!box) return;
  box.querySelector('.msel__panel').hidden = true;
  box.querySelector('.msel__btn').setAttribute('aria-expanded', 'false');
  if (returnFocus) box.querySelector('.msel__btn').focus();
}
document.getElementById('kpiRow').addEventListener('click', function (e) {
  var btn = e.target.closest('[data-mgsel-btn]');
  if (btn) {
    var key = btn.getAttribute('data-mgsel-btn');
    if (mgOpen && mgOpen.key === key) mgCloseSel(true);
    else { mgCloseSel(); mgOpenSel(key); }
    return;
  }
  var act = e.target.closest('[data-mgact]');
  if (!act || !mgOpen) return;
  var a = act.getAttribute('data-mgact');
  if (a === 'apply') { mgCloseSel(true); return; }
  if (a === 'clear') mgOpen.draft = {};
  else {
    var q = act.closest('.msel').querySelector('.msel__search').value;
    mgMatches(mgOpen.key, a === 'all' ? '' : q).forEach(function (o) { mgOpen.draft[o.id] = true; });
  }
  mgDrawList();
});
document.getElementById('kpiRow').addEventListener('change', function (e) {
  if (!mgOpen || e.target.type !== 'checkbox' || !e.target.closest('[data-mgsel]')) return;
  if (e.target.checked) mgOpen.draft[e.target.value] = true;
  else delete mgOpen.draft[e.target.value];
});
document.getElementById('kpiRow').addEventListener('input', function (e) {
  if (e.target.hasAttribute('data-mgsel-find')) mgDrawList();
});
document.getElementById('kpiRow').addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && mgOpen && e.target.closest('[data-mgsel]')) { e.stopPropagation(); mgCloseSel(true); }
});
['mousedown', 'focusin'].forEach(function (type) {
  document.addEventListener(type, function (e) {
    if (mgOpen && !e.target.closest('[data-mgsel="' + mgOpen.key + '"]')) mgCloseSel();
  });
});

var HIDDEN_KEY = 'ms-commercialization-hidden', hiddenMem = null;
function hiddenSet() {
  if (!hiddenMem) {
    try { hiddenMem = JSON.parse(localStorage.getItem(HIDDEN_KEY) || '{}') || {}; } catch (err) { hiddenMem = {}; }
  }
  return hiddenMem;
}
function hideKey(parts) { return [REPORTS[state.page].title].concat(parts).join('|'); }
function isHidden(k) {
  var v = hiddenSet()[k];
  return v === undefined ? true : !!v;
}
function setHidden(k, on) {
  hiddenSet()[k] = on ? 1 : 0;
  try { localStorage.setItem(HIDDEN_KEY, JSON.stringify(hiddenSet())); } catch (err) {  }
}
function tableHead(k, name) {
  var shown = !isHidden(k);
  return '<div class="subtable__head"><button type="button" class="tabletoggle" data-hide="' + esc(k) + '" aria-expanded="' + shown + '" title="' + (shown ? 'Hide' : 'Show') + ' this table">' +
    '<span class="hidebtn" aria-hidden="true">' + CHEVRON + '</span><span class="subtable__title">' + esc(name) + '</span></button>' +
    (shown ? '' : '<span class="slot__hiddennote">Hidden · click to show</span>') + '</div>';
}
function tablesToolbar(keys) {
  var hidden = keys.filter(isHidden).length, k = esc(keys.join('\n'));
  return '<p class="slot__toolbar">' + (hidden ? hidden + ' of ' + keys.length + ' tables hidden' : 'All tables shown') +
    (hidden ? ' · <button type="button" class="linkbtn" data-show-all="' + k + '">Show all</button>' : '') +
    (hidden < keys.length ? ' · <button type="button" class="linkbtn" data-hide-all="' + k + '">Hide all</button>' : '') + '</p>';
}

var slotTab = {}, slotData = {}, slotMode = {}, slotSearch = {};
function slotTabs(s) { return typeof s === 'string' || !s.tabs ? null : s.tabs.map(function (t) { return typeof t === 'string' ? { title: t } : t; }); }

function loadSlotCard(card) {
  return sqlRows('SELECT ' + card.value + ' FROM ' + DATASET + whereSQL((card.where || []).concat(filterSQL()))).then(function (rows) {
    var v = (rows[0] || [])[0];
    return { value: v === null || v === undefined ? null : Number(v) };
  });
}
var STATUS_RISK_LOW = 0.10, STATUS_RISK_HIGH = 0.25;
var statusSort = {};
function loadStatusTable(spec) {
  var built = spec.columns.filter(function (c) { return c.sql; });
  var cols = built.map(function (c) { return c.sql; }).join(', '), g = '`' + spec.group + '`';
  var where = whereSQL(spec.where.concat(filterSQL()));
  var num = function (v) { return v === null || v === undefined || v === '' ? null : Number(v); };
  var spread = function (vals) { var j = 0; return spec.columns.map(function (c) { return c.sql ? num(vals[j++]) : null; }); };
  return Promise.all([
    sqlRows('SELECT ' + g + ', ' + cols + ' FROM ' + DATASET + where + ' GROUP BY ' + g),
    sqlRows('SELECT ' + cols + ' FROM ' + DATASET + where)
  ]).then(function (res) {
    return {
      rows: res[0].map(function (r) { return { name: r[0], vals: spread(r.slice(1)) }; }),
      total: spread(res[1][0] || [])
    };
  });
}
function statusRows(spec, d, key) {
  var last = spec.columns.length - 1;
  while (last > 0 && !spec.columns[last].sql) last--;
  var sort = statusSort[key] || (statusSort[key] = { col: last, desc: true });
  return d.rows.slice().sort(function (a, b) {
    var x = sort.col < 0 ? a.name : a.vals[sort.col], y = sort.col < 0 ? b.name : b.vals[sort.col];
    var xBlank = x === null || x === undefined, yBlank = y === null || y === undefined;
    if (xBlank && yBlank) return 0;
    if (xBlank) return 1;
    if (yBlank) return -1;
    var r = sort.col < 0 ? String(x).localeCompare(String(y)) : x - y;
    return sort.desc ? -r : r;
  });
}
function statusTier(v) { return v === null ? 'none' : v < STATUS_RISK_LOW ? 'low' : v < STATUS_RISK_HIGH ? 'mid' : 'high'; }
function statusCell(c, v) {
  if (!c.sql) return '<td class="num ctable__pending" title="Not set up yet">—</td>';
  if (v === null || isNaN(v)) return '<td class="num">—</td>';
  var n = esc(NUM_FORMATS.whole.format(v));
  if (c.fmt === 'good') return '<td class="num"><span class="cpill cpill--good"><span aria-hidden="true">&#10003;</span>' + n + '</span></td>';
  if (c.fmt === 'warn') return '<td class="num"><span class="cpill ' + (v > 0 ? 'cpill--warn' : 'cpill--zero') + '"><span aria-hidden="true">' + (v > 0 ? '&#9203;' : '&#10003;') + '</span>' + n + '</span></td>';
  if (c.fmt === 'bad') return '<td class="num"><span class="cpill ' + (v > 0 ? 'cpill--bad' : 'cpill--zero') + '"><span aria-hidden="true">' + (v > 0 ? '!' : '&#10003;') + '</span>' + n + '</span></td>';
  if (c.fmt === 'risk') return '<td><div class="crisk crisk--' + statusTier(v) + '"><span class="crisk__track"><i style="width:' +
    Math.max(0, Math.min(100, v * 100)).toFixed(1) + '%"></i></span><b>' + ratioPct(v) + '</b></div></td>';
  return '<td class="num">' + n + '</td>';
}
function statusLegendHTML() {
  return '<div class="ctable__legend" aria-label="% bar colors"><span class="crisk--low">Under ' + STATUS_RISK_LOW * 100 + '%</span>' +
    '<span class="crisk--mid">' + STATUS_RISK_LOW * 100 + '–' + STATUS_RISK_HIGH * 100 + '%</span><span class="crisk--high">' + STATUS_RISK_HIGH * 100 + '% and over</span></div>';
}
var slotToggle = {};
function toggleValue(t) { return slotToggle[t.key] || t.def; }
function toggleByKey(key) {
  var hit = null;
  (currentView().slots || []).forEach(function (s) { (s.toggles || []).forEach(function (t) { if (t.key === key) hit = t; }); });
  return hit ? toggleValue(hit) : null;
}
function rowTogglesHTML(s, n, c) {
  var cc = c === undefined ? '' : String(c);
  return '<div class="rtoggles">' + s.toggles.map(function (t) {
    var on = toggleValue(t), id = 'rtog-' + n + '-' + cc + '-' + t.key;
    return '<div class="rtoggle"><span class="rtoggle__label" id="' + id + '">' + esc(t.label) + '</span>' +
      '<div class="seg" role="group" aria-labelledby="' + id + '">' + t.options.map(function (o) {
        var act = o.value === on;
        return '<button type="button" data-rtoggle="' + n + '" data-c="' + cc + '" data-key="' + esc(t.key) + '" data-v="' + esc(o.value) + '" aria-pressed="' + act + '"' +
          (act ? ' class="is-active"' : '') + '>' + esc(o.label) + '</button>';
      }).join('') + '</div></div>';
  }).join('') + '</div>';
}
document.getElementById('kpiRow').addEventListener('click', function (e) {
  var b = e.target.closest('[data-rtoggle]');
  if (!b) return;
  var n = +b.getAttribute('data-rtoggle'), key = b.getAttribute('data-key'), v = b.getAttribute('data-v'), c = b.getAttribute('data-c') || '';
  var s = currentView().slots[n], t = s.toggles.filter(function (x) { return x.key === key; })[0];
  if (toggleValue(t) === v) return;
  slotToggle[key] = v;
  if (t.reload) {
    slotData = {};
    var hasDomo = window.domo && typeof domo.post === 'function';
    currentView().slots.forEach(function (x, m) { loadSlot(m, state.pageLoad, hasDomo); if (m !== n) drawSlot(m); });
  }
  drawSlot(n);
  var again = document.querySelector('[data-rtoggle="' + n + '"][data-c="' + c + '"][data-key="' + key + '"][data-v="' + v.replace(/"/g, '\\"') + '"]');
  if (again) again.focus();
});

function panelCardHTML(card, d) {
  if (d === 'loading' || d === undefined) return '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return '<p class="kpicard__msg">Could not load this card. See the error details above.</p>';
  if (d === 'none') return '<p class="kpicard__msg">No invoices match the current filters.</p>';
  return progressBodyHTML(card, d);
}
var FC_SERIES = [
  { key: 'a', label: 'Invoiced units', color: '#14284b', type: 'bar' },
  { key: 't', label: 'Forecast units', color: '#e31e24', type: 'arrow' }
];
function fcVsText(m) {
  if (!m.t) return '—';
  var diff = m.a - m.t;
  return diff > 0 ? 'Surpassed by ' + count(diff) : diff < 0 ? 'Needs ' + count(-diff) + ' more' : 'Met';
}
function fcKey(s) {
  if (s.type === 'arrow') {
    return '<svg class="chart__key" width="20" height="10" viewBox="0 0 20 10" aria-hidden="true">' +
      '<path d="M19 5H6" stroke="' + s.color + '" stroke-width="2" stroke-linecap="round"/><path d="M1 5L7 1.5V8.5Z" fill="' + s.color + '" stroke="none"/></svg>';
  }
  return '<span class="chart__key chart__key--' + s.type + '" style="' + (s.type === 'bar' ? 'background:' : 'border-color:') + s.color + '"></span>';
}
function loadForecastMonthly(spec) {
  var year = new Date().getFullYear(), d = spec.date;
  var target = typeof spec.target === 'function' ? spec.target() : spec.target;
  var conds = spec.where.concat(d + " >= '" + year + "-01-01' AND " + d + " < '" + (year + 1) + "-01-01'", filterSQL());
  return sqlRows('SELECT MONTH(' + d + '), ' + spec.actual + ', ' + target + ' FROM ' + DATASET + whereSQL(conds) +
    ' GROUP BY MONTH(' + d + ')').then(function (rows) {
    var by = {};
    rows.forEach(function (r) { by[Number(r[0])] = { a: Number(r[1]) || 0, t: Number(r[2]) || 0 }; });
    return {
      year: year,
      months: MONTHS.map(function (name, i) { var v = by[i + 1] || { a: 0, t: 0 }; return { m: i + 1, a: v.a, t: v.t }; })
    };
  });
}
function forecastChartSVG(d, key, W, Hh) {
  var H = Math.max(320, Math.round(Hh || 0)), M = { t: 26, r: 16, b: 30, l: 66 }, w = Math.max(W - M.l - M.r, 100), h = H - M.t - M.b;
  var max = Math.max.apply(null, d.months.map(function (m) { return Math.max(m.a, m.t); })) || 1;
  var step = Math.max(1, Math.ceil(niceStep(max, 4))), top = Math.ceil(max / step) * step;
  var y = function (v) { return M.t + h - v / top * h; };
  var band = w / 12, barW = Math.min(band * 0.4, 36), arrowL = Math.min(26, band * 0.3), pairW = barW + 2 + arrowL;
  var cx = function (i) { return M.l + i * band + band / 2; };
  var out = [];
  for (var t = 0; t <= top + step / 2; t += step) {
    out.push('<line x1="' + M.l + '" x2="' + (M.l + w) + '" y1="' + y(t).toFixed(1) + '" y2="' + y(t).toFixed(1) + '" stroke="#e3ebee" stroke-width="1"/>');
    out.push('<text x="' + (M.l - 8) + '" y="' + (y(t) + 4).toFixed(1) + '" text-anchor="end">' + esc(count(t, true)) + '</text>');
  }
  out.push('<text x="2" y="13" class="chart__axis">Units</text>');
  out.push('<rect class="fc__hl" x="0" y="' + M.t + '" width="' + band.toFixed(1) + '" height="' + h + '" fill="#14284b" fill-opacity=".05" stroke="none" visibility="hidden"/>');
  var bar = FC_SERIES[0], mark = FC_SERIES[1];
  var ax = function (i) { return +(cx(i) - pairW / 2).toFixed(1); }, bw = +barW.toFixed(1);
  d.months.forEach(function (m, i) {
    if (m.a > 0) out.push('<path d="' + barPath(ax(i), +y(m.a).toFixed(1), bw, +(M.t + h - y(m.a)).toFixed(1)) + '" fill="' + bar.color + '" stroke="none"/>');
    out.push('<text x="' + cx(i).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + MONTHS[i] + '</text>');
  });
  out.push('<line x1="' + M.l + '" x2="' + (M.l + w) + '" y1="' + (M.t + h) + '" y2="' + (M.t + h) + '" stroke="#9aa5ab" stroke-width="1"/>');
  d.months.forEach(function (m, i) {
    if (m.t <= 0) return;
    var tip = ax(i) + bw + 2, tail = tip + arrowL, yy = +y(m.t).toFixed(1);
    out.push('<path d="M' + tail.toFixed(1) + ' ' + yy + 'H' + (tip + 8).toFixed(1) + '" stroke="' + mark.color + '" stroke-width="3" stroke-linecap="round" fill="none"/>');
    out.push('<path d="M' + tip.toFixed(1) + ' ' + yy + 'L' + (tip + 10).toFixed(1) + ' ' + (yy - 6) + 'V' + (yy + 6) + 'Z" fill="' + mark.color + '" stroke="none"/>');
  });
  d.months.forEach(function (m, i) {
    out.push('<rect data-fc="' + key + '" data-i="' + i + '" x="' + (M.l + i * band).toFixed(1) + '" y="' + M.t + '" width="' + band.toFixed(1) + '" height="' + h + '" fill="transparent" stroke="none"/>');
  });
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Invoiced vs forecast units by month, ' + d.year + '. Use Show data table for the values.">' + out.join('') + '</svg>';
}
function drawForecastCharts(el) {
  (el || document).querySelectorAll('.fc__plot').forEach(function (plot) {
    var key = plot.getAttribute('data-key'), d = slotData[key];
    if (!d || typeof d !== 'object') return;
    var old = plot.querySelector('svg');
    if (old) plot.removeChild(old);
    plot.insertAdjacentHTML('afterbegin', forecastChartSVG(d, key, Math.max(plot.clientWidth, 280), plot.clientHeight));
  });
}
function forecastChartHTML(spec, d, key) {
  if (d === 'loading' || d === undefined) return '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return '<p class="kpicard__msg">Could not load this chart. See the error details above.</p>';
  return '<p class="kpicard__period">Jan – Dec ' + d.year + ' · Invoice Date, else Forecast Date</p>' +
    '<ul class="chart__legend">' + FC_SERIES.map(function (s) { return '<li>' + fcKey(s) + esc(s.label) + '</li>'; }).join('') + '</ul>' +
    '<div class="chart__plot fc__plot" id="fcPlot-' + key + '" data-key="' + key + '"><div class="chart__tip" id="fcTip-' + key + '" hidden></div></div>' +
    '<details class="chart__table"><summary>Show data table</summary><div class="chart__scroll"><table><thead><tr><th>Month</th>' +
      FC_SERIES.map(function (s) { return '<th>' + esc(s.label) + '</th>'; }).join('') + '<th>Vs. forecast</th></tr></thead><tbody>' +
      d.months.map(function (m) {
        return '<tr><th>' + MONTHS[m.m - 1] + '</th><td>' + esc(count(m.a)) + '</td><td>' + esc(count(m.t)) + '</td>' +
          '<td>' + esc(fcVsText(m)) + '</td></tr>';
      }).join('') + '</tbody></table></div></details>';
}
document.getElementById('kpiRow').addEventListener('mousemove', function (e) {
  var hit = e.target.closest('[data-fc]');
  document.querySelectorAll('.fc__plot').forEach(function (plot) {
    if (hit && plot.contains(hit)) return;
    var tp = plot.querySelector('.chart__tip'), hl0 = plot.querySelector('.fc__hl');
    if (tp) tp.hidden = true;
    if (hl0) hl0.setAttribute('visibility', 'hidden');
  });
  if (!hit) return;
  var key = hit.getAttribute('data-fc'), d = slotData[key];
  if (!d || typeof d !== 'object') return;
  var m = d.months[+hit.getAttribute('data-i')], plot = document.getElementById('fcPlot-' + key), tip = document.getElementById('fcTip-' + key);
  var hl = plot.querySelector('.fc__hl');
  hl.setAttribute('x', hit.getAttribute('x'));
  hl.setAttribute('visibility', 'visible');
  tip.innerHTML = '<div class="chart__tip-h">' + MONTHS[m.m - 1] + ' ' + d.year + '</div>' + FC_SERIES.map(function (s) {
    return '<div class="chart__tip-row">' + fcKey(s) + '<span>' + esc(s.label) + '</span><strong>' + esc(count(m[s.key])) + '</strong></div>';
  }).join('');
  tip.hidden = false;
  var box = plot.getBoundingClientRect();
  var x = e.clientX - box.left + 14, yy = e.clientY - box.top + 14;
  if (x + tip.offsetWidth > box.width) x = e.clientX - box.left - tip.offsetWidth - 14;
  if (yy + tip.offsetHeight > box.height) yy = box.height - tip.offsetHeight;
  tip.style.left = Math.max(0, x) + 'px';
  tip.style.top = Math.max(0, yy) + 'px';
});

function panelBodyHTML(p, key) {
  return p.status ? statusTableHTML(p.status, slotData[key], key, true)
    : p.list ? listTableHTML(p.list, slotData[key], key)
    : p.donut ? donutHTML(p.donut, slotData[key], key)
    : p.card ? panelCardHTML(p.card, slotData[key])
    : p.fchart ? forecastChartHTML(p.fchart, slotData[key], key)
    : '<p class="cpanel__empty">Not set up yet.</p>';
}
function slotCardsLookHTML(s, n) {
  var cols = s.split ? ' style="--split: ' + s.split.map(function (w) { return 'minmax(0, ' + w + 'fr)'; }).join(' ') + '"' : '';
  return '<div class="fsplit__head"><h2 class="fsplit__title">' + esc(slotTitle(s)) + '</h2></div>' +
    '<div class="fsplit__grid"' + cols + '>' + s.panels.map(function (p, i) {
      return '<section class="kpicard' + (p.card && p.card.type === 'progress' ? ' kpicard--progress' : '') + '">' +
        '<div class="fcard__head"><h2 class="kpicard__title">' + esc(p.title) + '</h2>' + (s.toggles ? rowTogglesHTML(s, n, i) : '') + '</div>' +
        panelBodyHTML(p, n + '-p-' + i) + '</section>';
    }).join('') + '</div>';
}
function slotPanelsHTML(s, n) {
  if (s.cardsLook) return slotCardsLookHTML(s, n);
  var hasStatus = s.panels.some(function (p) { return p.status; });
  var cols = s.split ? ' style="--cpanel-cols: ' + s.split.map(function (w) { return 'minmax(0, ' + w + 'fr)'; }).join(' ') + '"' : '';
  return '<div class="cpanels__head"><h2 class="kpicard__title cpanels__title">' + esc(slotTitle(s)) + '</h2>' +
    (hasStatus ? '<span class="cpanels__key">% bar colors</span>' + statusLegendHTML() : '') +
    (s.toggles ? rowTogglesHTML(s, n) : '') + '</div><div class="cpanels"' + cols + '>' +
    s.panels.map(function (p, i) {
      var key = n + '-p-' + i, sub = (p.status || p.list || p.donut || {}).subtitle;
      return '<section class="cpanel"><h3 class="kpicard__title cpanel__title">' + esc(p.title) + '</h3>' +
        '<p class="ctable__sub">' + (sub ? esc(sub) : '') + '</p>' +
        '<div class="cpanel__body">' + panelBodyHTML(p, key) + '</div></section>';
    }).join('') + '</div>';
}
var DONUT_COLORS = ['#2b4f8f', '#e31e24', '#0090a8', '#8a3ffc', '#d4a017', '#b03a6e', '#5d9be0', '#6f8a12'];
var DONUT_OTHER = '#aab4ba';
function loadDonut(spec) {
  var q = function (conds) {
    return sqlRows('SELECT `' + spec.group + '`, ' + spec.value + ' FROM ' + DATASET + whereSQL(conds) + ' GROUP BY `' + spec.group + '`')
      .then(function (rows) {
        return rows.map(function (r) { return { name: r[0] === null || r[0] === '' ? '(Blank)' : String(r[0]), v: Number(r[1]) || 0 }; })
          .filter(function (r) { return r.v > 0; })
          .sort(function (a, b) { return b.v - a.v || a.name.localeCompare(b.name); });
      });
  };
  return Promise.all([q(spec.where.concat(filterSQL())), q(spec.where)]).then(function (res) {
    var rank = res[1].map(function (r) { return r.name; }), many = rank.length > DONUT_COLORS.length;
    var color = function (name) {
      var k = rank.indexOf(name);
      return k === -1 || (many && k >= DONUT_COLORS.length - 1) ? DONUT_OTHER : DONUT_COLORS[k];
    };
    var rows = res[0].map(function (r) { return { name: r.name, v: r.v, color: color(r.name) }; });
    var total = rows.reduce(function (s, r) { return s + r.v; }, 0);
    var slices = rows.filter(function (r) { return r.color !== DONUT_OTHER; }).map(function (r) { return { name: r.name, v: r.v, color: r.color }; });
    var other = rows.filter(function (r) { return r.color === DONUT_OTHER; });
    if (other.length) slices.push({ name: 'Other (' + other.length + ')', v: other.reduce(function (s, r) { return s + r.v; }, 0), color: DONUT_OTHER, other: true });
    return { rows: rows, slices: slices, total: total };
  });
}
function donutPct(v, total) { return total ? (v / total * 100).toLocaleString('en-US', { maximumFractionDigits: 1 }) + '%' : ''; }
function donutHTML(spec, d, key) {
  if (d === 'loading' || d === undefined) return '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return '<p class="kpicard__msg">Could not load this chart. See the error details above.</p>';
  if (!d.total) return '<p class="kpicard__msg">No ' + esc(spec.noun) + ' match the current filters.</p>';
  var R = 96, r = 58, C = 100, gap = 0.014, a0 = -Math.PI / 2, POP = 5;
  var pt = function (rad, a) { return (C + rad * Math.cos(a)).toFixed(2) + ' ' + (C + rad * Math.sin(a)).toFixed(2); };
  var arc = function (s, e) {
    var big = e - s > Math.PI ? 1 : 0;
    return 'M' + pt(R, s) + 'A' + R + ' ' + R + ' 0 ' + big + ' 1 ' + pt(R, e) + 'L' + pt(r, e) + 'A' + r + ' ' + r + ' 0 ' + big + ' 0 ' + pt(r, s) + 'Z';
  };
  var one = d.slices.length === 1, labels = '';
  var paths = d.slices.map(function (s, i) {
    var span = s.v / d.total * 2 * Math.PI, start = a0, end = a0 + span, mid = start + span / 2;
    a0 = end;
    var pop = one ? '' : ' style="--dx:' + (POP * Math.cos(mid)).toFixed(2) + 'px;--dy:' + (POP * Math.sin(mid)).toFixed(2) + 'px"';
    if (s.v / d.total >= 0.08) {
      var at = pt((R + r) / 2, mid).split(' ');
      labels += '<text class="donut__pct donut__pct--' + (s.color === '#d4a017' || s.color === DONUT_OTHER ? 'dark' : 'light') + '" x="' + at[0] + '" y="' + at[1] + '">' +
        Math.round(s.v / d.total * 100) + '%</text>';
    }
    var shape = one ? '<circle cx="' + C + '" cy="' + C + '" r="' + (R + r) / 2 + '" fill="none" stroke="' + s.color + '" stroke-width="' + (R - r) + '"' :
      '<path d="' + arc(start + (span > 2 * gap ? gap / 2 : 0), end - (span > 2 * gap ? gap / 2 : 0)) + '" fill="' + s.color + '"';
    return shape + pop + ' class="donut__slice" data-dkey="' + key + '" data-dn="' + i + '" tabindex="0" role="img" aria-label="' +
      esc(s.name + ': ' + s.v.toLocaleString('en-US') + ' ' + spec.noun + ', ' + donutPct(s.v, d.total)) + '"/>';
  }).join('');
  var slotOf = function (row) {
    if (row.color !== DONUT_OTHER) return d.slices.findIndex(function (s) { return s.name === row.name; });
    return d.slices.length - 1;
  };
  var sweep = donutPlayed[key] !== d;
  donutPlayed[key] = d;
  var max = d.rows.length ? d.rows[0].v : 1;
  return '<div class="donut" data-donut="' + key + '" data-total="' + d.total + '" data-noun="' + esc(spec.noun) + '">' +
    '<div class="donut__chart">' +
      '<svg viewBox="-8 -8 216 216" aria-label="' + esc(spec.title || '') + '">' +
        (sweep ? '<defs><mask id="dmask-' + key + '"><circle class="donut__sweep" cx="' + C + '" cy="' + C + '" r="' + (R + POP + 2) / 2 + '" pathLength="100"' +
          ' fill="none" stroke="#fff" stroke-width="' + (R + POP + 2) + '" transform="rotate(-90 ' + C + ' ' + C + ')"/></mask></defs>' : '') +
        '<g' + (sweep ? ' mask="url(#dmask-' + key + ')"' : '') + '>' + paths + labels + '</g></svg>' +
      '<div class="donut__center" aria-live="polite"><b>' + d.total.toLocaleString('en-US') + '</b><span>Total ' + esc(spec.noun) + '</span></div></div>' +
    '<table class="donut__legend"><thead><tr><th>' + esc(spec.group) + '</th><th class="num">Count</th><th class="num">%</th></tr></thead><tbody>' +
      d.rows.map(function (row) {
        return '<tr data-dkey="' + key + '" data-dn="' + slotOf(row) + '" data-dname="' + esc(row.name) + '" data-dv="' + row.v + '">' +
          '<td><span class="donut__name"><i class="donut__swatch" style="background:' + row.color + '" aria-hidden="true"></i>' + esc(row.name) + '</span>' +
            '<span class="donut__bar" aria-hidden="true"><i style="width:' + (row.v / max * 100).toFixed(1) + '%;background:' + row.color + '"></i></span></td>' +
          '<td class="num">' + row.v.toLocaleString('en-US') + '</td><td class="num donut__share">' + donutPct(row.v, d.total) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
}
var donutPlayed = {};
(function () {
  var show = function (el) {
    var box = el.closest('.donut'); if (!box) return;
    var key = el.getAttribute('data-dkey'), n = el.getAttribute('data-dn'), d = slotData[key], total = +box.getAttribute('data-total');
    var name, v;
    if (el.hasAttribute('data-dname')) { name = el.getAttribute('data-dname'); v = +el.getAttribute('data-dv'); }
    else if (d && d.slices && d.slices[n]) { name = d.slices[n].name; v = d.slices[n].v; }
    else return;
    box.classList.add('is-hover');
    box.querySelectorAll('[data-dn]').forEach(function (x) { x.classList.toggle('is-on', x.getAttribute('data-dn') === n); });
    box.querySelector('.donut__center').innerHTML = '<b>' + v.toLocaleString('en-US') + '</b><span class="donut__who">' + esc(name) + '</span><em>' + donutPct(v, total) + '</em>';
  };
  var hide = function (el) {
    var box = el.closest('.donut'); if (!box) return;
    box.classList.remove('is-hover');
    box.querySelectorAll('.is-on').forEach(function (x) { x.classList.remove('is-on'); });
    box.querySelector('.donut__center').innerHTML = '<b>' + (+box.getAttribute('data-total')).toLocaleString('en-US') + '</b><span>Total ' + esc(box.getAttribute('data-noun')) + '</span>';
  };
  var row = document.getElementById('kpiRow');
  ['mouseover', 'focusin'].forEach(function (ev) { row.addEventListener(ev, function (e) { var el = e.target.closest && e.target.closest('[data-dn]'); if (el) show(el); }); });
  ['mouseout', 'focusout'].forEach(function (ev) { row.addEventListener(ev, function (e) {
    var el = e.target.closest && e.target.closest('[data-dn]'), to = e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('[data-dn]');
    if (el && !to) hide(el);
  }); });
})();
var listSort = {};
var listView = {};
var LIST_NEEDS_ACTION_DAYS = 30;
function loadListTable(spec) {
  var norm = function (s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ''); };
  var ds = spec.dataset || DATASET, bar = !spec.dataset || spec.dataset === FILTERS_DATASET ? filterSQL() : [];
  var rc = rangeConfig(), rr = pageRange(), range = rc && rc.column && rr ? rangeCond(rr, rc.column) : [];
  var report = bar.concat(range);
  var names = [], exprs = [], todo = [];
  spec.columns.forEach(function (c) {
    var nm = listKey(c);
    if (c.rank) return;
    if (c.todo) { if (todo.indexOf(c.label) === -1) todo.push(c.label); return; }
    if (names.indexOf(nm) === -1) { names.push(nm); exprs.push((typeof c.sql === 'function' ? c.sql() : c.sql) || null); }
  });
  var needs = function (nm, i) {
    return exprs[i] ? (exprs[i].match(/`[^`]+`/g) || []).map(function (s) { return s.slice(1, -1); }) : [nm];
  };
  return sqlTable('SELECT * FROM ' + ds + ' LIMIT 1', ds).then(function (res) { return res.columns; }, function () { return null; }).then(function (cols) {
    var byKey = {}, found = {};
    (cols || []).forEach(function (c) { if (!byKey[norm(c)]) byKey[norm(c)] = c; });
    var find = function (col) { return cols ? (cols.indexOf(col) !== -1 ? col : byKey[norm(col)] || null) : col; };
    var gaps = {};
    names.forEach(function (nm, i) { gaps[nm] = needs(nm, i).filter(function (col) { return !find(col); }); });
    var missing = names.filter(function (nm) { return gaps[nm].length; });
    if (missing.length) console.warn('"' + (spec.title || spec.sheet) + '": not in ' + ds + ':', missing.map(function (nm) { return gaps[nm].join(', '); }), 'Dataset columns:', cols);
    var sel = names.map(function (nm, i) {
      if (gaps[nm].length) return 'NULL';
      return exprs[i] ? exprs[i].replace(/`([^`]+)`/g, function (m, col) { return '`' + find(col) + '`'; }) : 'MAX(`' + find(nm) + '`)';
    });
    var query = function (conds) {
      return sqlTable('SELECT ' + sel.join(', ') + ' FROM ' + ds + whereSQL((spec.where || []).concat(conds)) + ' GROUP BY `' + (find(spec.group) || spec.group) + '`', ds).then(function (res) {
        return res.rows.map(function (r) { var o = {}; names.forEach(function (nm, i) { o[nm] = r[i]; }); return o; });
      });
    };
    var full = spec.rank && bar.length ? query(range) : Promise.resolve(null);
    return Promise.all([query(report), full]).then(function (got) {
      var missingCols = [];
      missing.forEach(function (nm) { gaps[nm].forEach(function (col) { if (missingCols.indexOf(col) === -1) missingCols.push(col); }); });
      var out = { missing: missing, missingCols: missingCols, todo: todo, rows: got[0] };
      if (got[1]) out.rankRows = got[1];
      if (spec.rankBy) rankByColumn(spec, out);
      return out;
    });
  });
}
function rankByColumn(spec, d) {
  var c = spec.columns.filter(function (x) { return x.label === spec.rankBy.label; })[0];
  var val = function (r) {
    var v = c ? listRaw(c, r) : null;
    if (v === null || v === undefined || v === '' || isNaN(Number(v))) return null;
    return spec.rankBy.abs ? Math.abs(Number(v)) : Number(v);
  };
  var order = d.rows.filter(function (r) { return val(r) !== null; })
    .sort(function (a, b) { return spec.rankBy.desc ? val(b) - val(a) : val(a) - val(b); });
  d.rows.forEach(function (r) { r.rank = null; });
  order.forEach(function (r, i) { r.rank = i && val(order[i - 1]) === val(r) ? order[i - 1].rank : i + 1; });
}
function listDay(v) {
  var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v === null || v === undefined ? '' : String(v));
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}
function listExpiry(v) {
  var d = listDay(v);
  if (!d) return null;
  var now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var days = Math.round((d - today) / 86400000), s = function (k) { return k + ' day' + (k === 1 ? '' : 's'); };
  if (days <= 0) return { days: days, label: 'Expired', cls: 'bad', note: days === 0 ? 'today' : s(-days) + ' ago' };
  if (days < LIST_NEEDS_ACTION_DAYS) return { days: days, label: 'Needs Action', cls: 'warn', note: 'in ' + s(days) };
  return { days: days, label: 'Current', cls: 'good', note: '' };
}
function listKey(c) { return c.rank ? 'rank' : c.sql ? 'sql:' + c.label : c.todo ? 'todo:' + c.label : c.column || c.of; }
function listRaw(c, r) { return r[listKey(c)]; }
function listSortValue(c, r) {
  var v = listRaw(c, r);
  if (v === null || v === undefined || String(v).trim() === '') return null;
  if (c.fmt === 'expiry') { var x = listExpiry(v); return x ? x.days : null; }
  if (c.fmt === 'date') { var d = listDay(v); return d ? d.getTime() : null; }
  if (c.fmt === 'count' || c.fmt === 'money' || c.fmt === 'pct') return isNaN(Number(v)) ? String(v).toLowerCase() : Number(v);
  return String(v).toLowerCase();
}
function listText(c, r) {
  var v = listRaw(c, r);
  if (v === null || v === undefined || String(v).trim() === '') return '';
  if (c.fmt === 'expiry') { var x = listExpiry(v); return x ? x.label + (x.note ? ' (' + x.note + ')' : '') : String(v); }
  if (c.fmt === 'date') { var d = listDay(v); return d ? ('0' + (d.getMonth() + 1)).slice(-2) + '/' + ('0' + d.getDate()).slice(-2) + '/' + d.getFullYear() : String(v); }
  if (c.fmt === 'count') return isNaN(Number(v)) ? String(v) : Number(v).toLocaleString('en-US', { maximumFractionDigits: 1 });
  if (c.fmt === 'money') return isNaN(Number(v)) ? String(v) : money(Number(v));
  if (c.fmt === 'pct') return isNaN(Number(v)) ? String(v) : Number(v).toLocaleString('en-US', { maximumFractionDigits: 1 }) + '%';
  return String(v);
}
function listRows(spec, d, n) {
  var sort = listSort[n] || (listSort[n] = spec.sort || { col: 0, desc: false }), c = spec.columns[sort.col];
  return d.rows.slice().sort(function (a, b) {
    var x = listSortValue(c, a), y = listSortValue(c, b);
    if (x === null && y === null) return 0;
    if (x === null) return 1;
    if (y === null) return -1;
    var r = typeof x === 'string' ? x.localeCompare(y) : x - y;
    return sort.desc ? -r : r;
  });
}
var listRank = {}, RANK_KEY = 'commercialization.rankw.', RANK_MAX = 20;
var rankOpen = {};
var RANK_BETTER = { high: 'Higher is better', low: 'Lower is better', zero: 'Closest to $0 is better' };
function rankStart(spec) {
  var st = { weights: {}, prefer: {} };
  spec.rank.metrics.forEach(function (m) { st.weights[m.col] = spec.rank.start; if (m.better === 'choice') st.prefer[m.col] = m.choices[0]; });
  return st;
}
function rankCriteria(spec, n) {
  if (listRank[n]) return listRank[n];
  var st = rankStart(spec), saved = null;
  try { saved = JSON.parse(localStorage.getItem(RANK_KEY + spec.sheet) || 'null'); } catch (err) { saved = null; }
  if (saved && saved.weights) spec.rank.metrics.forEach(function (m) {
    var w = Math.round(Number(saved.weights[m.col]));
    if (w >= 1 && w <= RANK_MAX) st.weights[m.col] = w;
    if (m.better === 'choice' && saved.prefer && m.choices.indexOf(saved.prefer[m.col]) !== -1) st.prefer[m.col] = saved.prefer[m.col];
  });
  return (listRank[n] = st);
}
function saveRank(spec, n) {
  try { localStorage.setItem(RANK_KEY + spec.sheet, JSON.stringify(listRank[n])); } catch (err) {  }
}
function rankBetterText(m, st) {
  return m.better === 'value' ? m.value + ' is better' : m.better === 'choice' ? 'Prefer ' + st.prefer[m.col] : RANK_BETTER[m.better];
}
function rankSummary(spec, n) {
  var st = rankCriteria(spec, n);
  return 'importance 1-20 (20 = most): ' + spec.rank.metrics.map(function (m) {
    return m.col + ' ' + st.weights[m.col] + ' (' + rankBetterText(m, st) + ')';
  }).join('; ');
}
function applyRanks(spec, d, n) {
  if (d.rankRows) {
    rankRowsBy(spec, d.rankRows, d.missing, n);
    var byGroup = {};
    d.rankRows.forEach(function (r) { byGroup[String(r[spec.group])] = r; });
    d.rows.forEach(function (r) {
      var f = byGroup[String(r[spec.group])];
      r.rank = f ? f.rank : null;
      r.rankBlend = f ? f.rankBlend : null;
    });
    return;
  }
  rankRowsBy(spec, d.rows, d.missing, n);
}
function rankRowsBy(spec, rows, missing, n) {
  var st = rankCriteria(spec, n);
  var col = function (label) { return spec.columns.filter(function (c) { return c.label === label; })[0]; };
  var stand = rows.map(function () { return { sum: 0, w: 0 }; });
  spec.rank.metrics.forEach(function (m) {
    var c = col(m.col), w = st.weights[m.col];
    if (!c || missing.indexOf(listKey(c)) !== -1) return;
    var raw = rows.map(function (r) { var v = listRaw(c, r); return v === null || v === undefined || String(v).trim() === '' ? null : v; });
    var s;
    if (m.better === 'value' || m.better === 'choice') {
      var good = m.better === 'value' ? m.value : st.prefer[m.col];
      s = raw.map(function (v) { return v === null ? null : String(v) === good ? 1 : 0; });
    } else {
      var g = raw.map(function (v) {
        if (v === null || isNaN(Number(v))) return null;
        var x = Number(v);
        return m.better === 'low' ? -x : m.better === 'zero' ? -Math.abs(x) : x;
      });
      var have = g.filter(function (x) { return x !== null; }).sort(function (a, b) { return a - b; });
      s = g.map(function (x) {
        if (x === null) return null;
        if (have.length < 2) return 1;
        var lo = 0, eq = 0;
        have.forEach(function (y) { if (y < x) lo++; else if (y === x) eq++; });
        return (lo + (eq - 1) / 2) / (have.length - 1);
      });
    }
    s.forEach(function (v, i) { if (v !== null) { stand[i].sum += w * v; stand[i].w += w; } });
  });
  rows.forEach(function (r, i) { r.rankBlend = stand[i].w ? stand[i].sum / stand[i].w * 100 : null; });
  var key = function (r) { return r.rankBlend === null ? null : Math.round(r.rankBlend * 1e6); };
  var order = rows.slice().sort(function (a, b) {
    var x = key(a), y = key(b);
    if (x === null && y === null) return 0;
    if (x === null) return 1;
    if (y === null) return -1;
    return y - x;
  });
  order.forEach(function (r, i) { r.rank = r.rankBlend === null ? null : i && key(order[i - 1]) === key(r) ? order[i - 1].rank : i + 1; });
}
function rankBuilderHTML(spec, n) {
  var st = rankCriteria(spec, n);
  var ticks = '';
  for (var t = 1; t <= RANK_MAX; t++) ticks += '<option value="' + t + '"></option>';
  var items = spec.rank.metrics.map(function (m, i) {
    var w = st.weights[m.col], id = 'rankw-' + n + '-' + i;
    var dir = m.better === 'choice'
      ? '<span class="rankw__prefer" role="group" aria-label="' + esc(m.col) + ': preferred">' + m.choices.map(function (ch) {
          var on = st.prefer[m.col] === ch;
          return '<button type="button" data-rank-prefer="' + n + '" data-k="' + i + '" data-v="' + esc(ch) + '" aria-pressed="' + on + '"' + (on ? ' class="is-active"' : '') + '>Prefer ' + esc(ch) + '</button>';
        }).join('') + '</span>'
      : '<span class="rankw__dir rankw__dir--' + (m.better === 'low' ? 'low' : 'high') + '">' + esc(rankBetterText(m, st)) + '</span>';
    return '<li class="rankw__item">' +
      '<div class="rankw__top"><label class="rankw__name" for="' + id + '-v">' + esc(m.col) + '</label>' +
        '<input type="number" class="rankw__val" id="' + id + '-v" min="1" max="' + RANK_MAX + '" step="1" value="' + w + '" inputmode="numeric"' +
        ' data-rank-num="' + n + '" data-k="' + i + '" aria-label="' + esc(m.col) + ' importance, 1 to ' + RANK_MAX + '" /></div>' +
      dir +
      '<input type="range" class="rankw__line" id="' + id + '" min="1" max="' + RANK_MAX + '" step="1" value="' + w + '" list="rankw-ticks-' + n + '"' +
        ' data-rank-w="' + n + '" data-k="' + i + '" aria-valuetext="' + esc(m.col) + ' importance ' + w + ' of ' + RANK_MAX + '" style="--p:' + ((w - 1) / (RANK_MAX - 1) * 100).toFixed(1) + '%" />' +
      '<div class="rankw__ends" aria-hidden="true"><span>1</span><span>' + RANK_MAX + '</span></div></li>';
  }).join('');
  return '<details class="rankw" data-rank-panel="' + n + '"' + (rankOpen[n] ? ' open' : '') + '><summary class="rankw__head"><span class="rankw__title">' + esc(spec.rank.title || 'Rank ' + spec.noun + ' by importance') + '</span>' +
      '</summary>' +
    '<ul class="rankw__how">' +
      '<li>For each factor, <strong>type a number or drag its line</strong>: ' + RANK_MAX + ' = matters most, 1 = matters least.</li>' +
      '<li>For <strong>Import/Domestic</strong>, also choose the value you prefer. <strong>EDI Compliance</strong>: Fully always ranks above None.</li>' +
      '<li><strong>Bad measures always count against a ' + esc(spec.noun.replace(/s$/, '')) + '.</strong> For example, the higher the importance on POs Late, ' +
        'the more a high late count hurts the ' + esc(spec.noun.replace(/s$/, '')) + '\'s rank.</li>' +
      '<li>The <strong>Rank</strong> column updates when you let go of a line or press Enter.</li>' +
    '</ul>' +
    '<datalist id="rankw-ticks-' + n + '">' + ticks + '</datalist>' +
    '<ul class="rankw__list">' + items + '</ul>' +
    '<div class="rankby__foot"><button type="button" class="rankby__reset" data-rank-reset="' + n + '">Reset all to ' + spec.rank.start + '</button></div></details>';
}
function rankChanged(n, focusSel) {
  var s = currentView().slots[parseInt(n, 10)], spec = s && s.list;
  if (!spec) return;
  saveRank(spec, n);
  listSort[n] = { col: spec.columns.map(function (c) { return !!c.rank; }).indexOf(true), desc: false };
  drawSlot(parseInt(n, 10));
  var again = focusSel && document.querySelector(focusSel);
  if (again) again.focus();
}
function rankLineSet(line, v) {
  line.value = v;
  line.style.setProperty('--p', ((v - 1) / (RANK_MAX - 1) * 100).toFixed(1) + '%');
}
document.getElementById('kpiRow').addEventListener('input', function (e) {
  var s = e.target.closest('[data-rank-w]'), box = e.target.closest('[data-rank-num]');
  if (s) {
    var out = document.getElementById(s.id + '-v');
    if (out) out.value = s.value;
    rankLineSet(s, +s.value);
  } else if (box) {
    var v = Math.round(Number(box.value)), line = document.getElementById(box.id.replace(/-v$/, ''));
    if (line && v >= 1 && v <= RANK_MAX) rankLineSet(line, v);
  }
});
document.getElementById('kpiRow').addEventListener('change', function (e) {
  var s = e.target.closest('[data-rank-w]'), box = e.target.closest('[data-rank-num]');
  if (!s && !box) return;
  var el = s || box, n = el.getAttribute(s ? 'data-rank-w' : 'data-rank-num'), k = +el.getAttribute('data-k');
  var spec = currentView().slots[parseInt(n, 10)].list, weights = rankCriteria(spec, n).weights, col = spec.rank.metrics[k].col;
  var v = Math.round(Number(el.value));
  if (!(v >= 1)) v = isNaN(v) || el.value === '' ? weights[col] : 1;
  weights[col] = Math.min(RANK_MAX, v);
  rankChanged(n, '#' + el.id);
});
document.getElementById('kpiRow').addEventListener('toggle', function (e) {
  var d = e.target;
  if (d && d.matches && d.matches('details[data-rank-panel]')) rankOpen[d.getAttribute('data-rank-panel')] = d.open;
}, true);
document.getElementById('kpiRow').addEventListener('keydown', function (e) {
  if (e.key === 'Enter' && e.target.closest('[data-rank-num]')) { e.preventDefault(); e.target.blur(); }
});
document.getElementById('kpiRow').addEventListener('click', function (e) {
  var p = e.target.closest('[data-rank-prefer]'), r = e.target.closest('[data-rank-reset]');
  if (p) {
    var n = p.getAttribute('data-rank-prefer'), k = +p.getAttribute('data-k'), spec = currentView().slots[parseInt(n, 10)].list;
    rankCriteria(spec, n).prefer[spec.rank.metrics[k].col] = p.getAttribute('data-v');
    rankChanged(n, '[data-rank-prefer="' + n + '"][data-k="' + k + '"][data-v="' + p.getAttribute('data-v').replace(/"/g, '\\"') + '"]');
  } else if (r) {
    var rn = r.getAttribute('data-rank-reset'), rspec = currentView().slots[parseInt(rn, 10)].list;
    listRank[rn] = rankStart(rspec);
    rankChanged(rn, '[data-rank-reset="' + rn + '"]');
  }
});
function slotListHTML(s, n) {
  var spec = s.list, d = slotData[n + '-l'];
  var waiting = s.needsFilter && !filterInUse(s.needsFilter);
  return '<h2 class="kpicard__title">' + esc(slotTitle(s)) + '</h2>' +
    (s.note ? '<p class="slot__note">' + esc(s.note) + '</p>' : '') +
    (spec.title ? '<h3 class="subtable__title">' + esc(spec.title) + '</h3>' : '') +
    (waiting ? '<div class="slot__needs" role="note">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4-2v-4z"/></svg>' +
        '<p><strong>Pick a supplier to generate this report.</strong> Open the <strong>' + esc(s.needsFilter) +
        '</strong> filter at the top of the page and select one or more suppliers. The report appears here once you apply it.</p></div>'
      : spec.perSupplier ? committeeHTML(spec, d)
      : spec.columns ? listTableHTML(spec, d, n) : '<p class="kpicard__msg">Not set up yet.</p>') +
    (s.moreLists || []).map(function (m, j) {
      var id = n + '-l-' + j;
      return '<h3 class="subtable__title subtable__title--next">' + esc(m.title) + '</h3>' +
        (m.columns ? listTableHTML(m, slotData[id], id) : '<p class="kpicard__msg">Not set up yet.</p>');
    }).join('');
}
function committeeHTML(spec, d) {
  if (d === 'loading' || d === undefined) return '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return '<p class="kpicard__msg">Could not load this report. See the error details above.</p>';
  if (!d.rows.length) return '<p class="kpicard__msg">No suppliers match the current filters.</p>';
  var col = function (label) { return spec.columns.filter(function (c) { return c.label === label; })[0]; };
  var num = col('Supplier Number'), name = col('Supplier Name');
  var rows = spec.columns.slice(2);
  var sorted = d.rows.slice().sort(function (a, b) { return listText(name, a).localeCompare(listText(name, b)); });
  var line = '<p class="kpicard__period">' + sorted.length.toLocaleString('en-US') + ' ' + (sorted.length === 1 ? 'supplier' : 'suppliers') +
    (d.missingCols.length ? ' · <strong>Not in dataset (shows —):</strong> ' + esc(d.missingCols.join(', ')) : '') + '</p>';
  return line + '<div class="committee">' + sorted.map(function (r) {
    var title = listText(name, r) || '(No name)', no = listText(num, r);
    return '<section class="committee__card" aria-label="' + esc(title) + '">' +
      '<h3 class="committee__name">' + esc(title) + (no ? ' <span class="committee__no">' + esc(no) + '</span>' : '') + '</h3>' +
      '<table class="dtable committee__table"><thead><tr><th scope="col">Field</th><th scope="col" class="num">Value</th></tr></thead><tbody>' +
      rows.map(function (c) {
        var gone = d.missing.indexOf(listKey(c)) !== -1;
        var isNum = c.fmt === 'count' || c.fmt === 'money' || c.fmt === 'pct';
        return '<tr><th scope="row">' + esc(c.label) + '</th><td class="' + (isNum ? 'num' : 'committee__text') + (gone ? ' lcell--none' : '') + '"' +
          (gone ? ' title="Not in dataset">—' : '>' + esc(listText(c, r))) + '</td></tr>';
      }).join('') + '</tbody></table></section>';
  }).join('') + '</div>';
}
function listTableHTML(spec, d, n) {
  if (d === 'loading' || d === undefined) return '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return '<p class="kpicard__msg">Could not load this table. See the error details above.</p>';
  var key = 'list-' + n, sort = listSort[n] || (listSort[n] = spec.sort || { col: 0, desc: false });
  var line = '<p class="kpicard__period">' + d.rows.length.toLocaleString('en-US') + ' ' + esc(spec.noun) +
    (spec.expiryNote ? ' · price list or COI expired, or ending in the next ' + LIST_NEEDS_ACTION_DAYS + ' days' : '') +
    (d.missingCols.length ? ' · <strong>Not in dataset (shows —):</strong> ' + esc(d.missingCols.join(', ')) : '') +
    (d.todo && d.todo.length ? ' · <strong>Beast Mode not given yet (shows —):</strong> ' + esc(d.todo.join(', ')) : '') + '</p>';
  if (!d.rows.length) return line + '<p class="kpicard__msg">No ' + esc(spec.noun) + ' match the current filters.</p>';
  if (spec.rank) line += '<p class="rankw__tip"><span aria-hidden="true">&#9660;</span> Select the arrow beside the ranking title to hide or show the importance factors.</p>' + rankBuilderHTML(spec, n);
  var views = spec.views, vi = views ? Math.min(listView[n] || 0, views.length - 1) : 0, view = views && views[vi];
  var cols = spec.columns.filter(function (c) { return !view || view.all || c.stick || c.view === view.title; });
  var picker = views ? '<div class="tabs lviews" role="group" aria-label="Columns to show">' + views.map(function (v, i) {
    return '<button type="button" data-lview="' + n + '" data-view="' + i + '" aria-pressed="' + (i === vi) + '"' +
      (i === vi ? ' class="is-active"' : '') + '>' + esc(v.title) + '</button>';
  }).join('') + '</div>' : '';
  line += picker;
  cols.forEach(function (c) { c.bandFirst = false; });
  var left = 0, total = 0;
  cols.forEach(function (c) { c.w = fw(c.width || 130); if (c.stick) { c.left = left; left += c.w; } total += c.w; });
  var lastStick = cols.filter(function (c) { return c.stick; }).pop();
  var attrs = function (c, cls) {
    var all = [cls].concat(c.stick ? ['stick'] : [], c === lastStick ? ['stick-last'] : [], c.tint ? ['ltint--' + c.tint] : []).filter(Boolean).join(' ');
    return (all ? ' class="' + all + '"' : '') + (c.stick ? ' style="left:' + c.left + 'px"' : '');
  };
  var gone = function (c) { return c.todo || d.missing.indexOf(listKey(c)) !== -1; };
  var isNum = function (c) { return c.fmt === 'count' || c.fmt === 'money' || c.fmt === 'pct'; };
  var th = function (c, ignore, extra) {
    var i = spec.columns.indexOf(c), on = sort.col === i;
    return '<th' + attrs(c, [isNum(c) ? 'num' : ''].concat(c.band && c.bandFirst ? ['gstart'] : []).filter(Boolean).join(' ')) + (extra || '') +
      (on ? ' aria-sort="' + (sort.desc ? 'descending' : 'ascending') + '"' : '') + '>' +
      '<button type="button" data-lsort="' + n + '" data-col="' + i + '">' + esc(c.head || c.label).replace(/\n/g, '<br>') +
      '<span class="lsort__arrow" aria-hidden="true">' + (on ? (sort.desc ? '&#9660;' : '&#9650;') : '') + '</span></button></th>';
  };
  var banded = cols.some(function (c) { return c.band; }), head;
  if (banded) {
    var top = '', sub = '';
    cols.forEach(function (c, i) {
      if (!c.band) { top += th(c, i, ' rowspan="2"'); return; }
      c.bandFirst = i === 0 || cols[i - 1].band !== c.band;
      if (c.bandFirst) {
        var span = 1;
        while (cols[i + span] && cols[i + span].band === c.band) span++;
        top += '<th colspan="' + span + '" scope="colgroup" class="gstart lband">' + esc(c.band) + '</th>';
      }
      sub += th(c, i);
    });
    head = '<tr>' + top + '</tr><tr>' + sub + '</tr>';
  } else head = '<tr>' + cols.map(function (c, i) { return th(c, i); }).join('') + '</tr>';
  if (spec.rank) applyRanks(spec, d, n);
  var all = listRows(spec, d, n);
  var body = shownRows(key, all).map(function (r) {
    return '<tr>' + cols.map(function (c) {
      if (gone(c)) return '<td' + attrs(c, 'lcell--none') + ' title="' + (c.todo ? 'Beast Mode not given yet' : 'Not in dataset') + '">—</td>';
      var t = listText(c, r);
      if (c.pills && c.pills[t]) return '<td' + attrs(c, 'lflag' + (c.bandFirst ? ' gstart' : '')) + '><span class="cpill cpill--' + c.pills[t] + '">' + esc(t) + '</span></td>';
      if (c.fmt === 'expiry') {
        var x = listExpiry(listRaw(c, r));
        return '<td' + attrs(c, '') + '>' + (x ? '<span class="cpill cpill--' + x.cls + '">' + esc(x.label) + '</span>' +
          (x.note ? '<span class="lnote">' + esc(x.note) + '</span>' : '') : esc(t)) + '</td>';
      }
      var neg = c.negRed && Number(listRaw(c, r)) < 0;
      var cls = [isNum(c) ? 'num' : c.fmt === 'date' ? 'ldate' : c.fmt === 'flag' ? 'lflag' : ''].concat(c.bandFirst ? ['gstart'] : [], neg ? ['neg'] : []).filter(Boolean).join(' ');
      return '<td' + attrs(c, cls) + '>' + esc(t) + '</td>';
    }).join('') + '</tr>';
  }).join('');
  return line + '<div class="dtable-wrap"><table class="dtable dtable--wide dtable--list' + (banded ? ' dtable--grouped' : '') + (spec.wrap ? ' dtable--wrap' : '') + '" style="width:' + total + 'px">' +
    '<colgroup>' + cols.map(function (c) { return '<col style="width:' + c.w + 'px">'; }).join('') + '</colgroup>' +
    '<thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' + moreRowsHTML(key, all.length, spec.noun);
}
document.getElementById('kpiRow').addEventListener('click', function (e) {
  var b = e.target.closest('[data-lsort]');
  if (!b) return;
  var n = b.getAttribute('data-lsort'), col = +b.getAttribute('data-col'), cur = listSort[n];
  listSort[n] = cur && cur.col === col ? { col: col, desc: !cur.desc } : { col: col, desc: false };
  drawSlot(parseInt(n, 10));
  var again = document.querySelector('[data-lsort="' + n + '"][data-col="' + col + '"]');
  if (again) again.focus();
});
document.getElementById('kpiRow').addEventListener('click', function (e) {
  var b = e.target.closest('[data-lview]');
  if (!b) return;
  var n = b.getAttribute('data-lview'), v = +b.getAttribute('data-view');
  listView[n] = v;
  drawSlot(parseInt(n, 10));
  var wrap = document.querySelector('#slot-' + parseInt(n, 10) + ' .dtable-wrap');
  if (wrap) wrap.scrollLeft = 0;
  var again = document.querySelector('[data-lview="' + n + '"][data-view="' + v + '"]');
  if (again) again.focus();
});

function statusTableHTML(spec, d, key, bare) {
  var head = spec.subtitle && !bare ? '<p class="ctable__sub">' + esc(spec.subtitle) + '</p>' : '';
  if (d === 'loading' || d === undefined) return head + '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return head + '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return head + '<p class="kpicard__msg">Could not load. See the error details above.</p>';
  if (!d.rows.length) return head + '<p class="kpicard__msg">No suppliers match the current filters.</p>';
  var rows = statusRows(spec, d, key), sort = statusSort[key];
  var th = function (label, col, cls) {
    var on = sort.col === col;
    return '<th' + (cls ? ' class="' + cls + '"' : '') + (on ? ' aria-sort="' + (sort.desc ? 'descending' : 'ascending') + '"' : '') + '>' +
      '<button type="button" data-csort="' + key + '" data-col="' + col + '">' + esc(label) +
      '<span class="ctable__arrow" aria-hidden="true">' + (on ? (sort.desc ? '&#9660;' : '&#9650;') : '') + '</span></button></th>';
  };
  var initials = function (s) { return String(s).split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase(); };
  var top = head + (bare ? '' : statusLegendHTML());
  return (top ? '<div class="ctable__top">' + top + '</div>' : '') +
    '<div class="ctable-wrap"><table class="ctable"><thead><tr>' + th(spec.group, -1, 'ctable__name') +
      spec.columns.map(function (c, i) { return th(c.label, i, c.fmt === 'risk' ? 'ctable__risk' : 'num'); }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) {
        var name = r.name === null || r.name === '' ? '(Blank)' : r.name;
        return '<tr><td class="ctable__name"><span class="ctable__badge" aria-hidden="true">' + esc(initials(name)) + '</span>' + esc(name) + '</td>' +
          spec.columns.map(function (c, i) { return statusCell(c, r.vals[i]); }).join('') + '</tr>';
      }).join('') + '</tbody>' +
      '<tfoot><tr><td class="ctable__name">' + esc(spec.totalLabel || 'Total') + '</td>' + spec.columns.map(function (c, i) { return statusCell(c, d.total[i] === undefined ? null : d.total[i]); }).join('') + '</tr></tfoot>' +
    '</table></div>';
}
document.getElementById('kpiRow').addEventListener('click', function (e) {
  var b = e.target.closest('[data-csort]'), box = b && b.closest('.slotcard');
  if (!box) return;
  var key = b.getAttribute('data-csort'), col = +b.getAttribute('data-col'), cur = statusSort[key];
  statusSort[key] = cur && cur.col === col ? { col: col, desc: !cur.desc } : { col: col, desc: col >= 0 };
  drawSlot(+box.id.slice(5));
  var again = document.querySelector('[data-csort="' + key + '"][data-col="' + col + '"]');
  if (again) again.focus();
});

function slotCardsHTML(s, n) {
  return s.cards.map(function (c, i) {
    var d = slotData[n + '-c-' + i], head = '<h2 class="kpicard__title">' + esc(c.title) + '</h2>', body;
    if (!c.value) body = '<p class="kpicard__msg">Not set up yet.</p>';
    else if (d === 'loading' || d === undefined) body = '<p class="kpicard__msg">Loading…</p>';
    else if (d === 'nodomo') body = '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
    else if (d === 'error') body = '<p class="kpicard__msg">Could not load. See the error details above.</p>';
    else {
      var light = c.alert ? '<img class="jcard__alert" src="assets/alert-light.png" alt="" width="51" height="40" />' : '';
      body = '<p class="jcard__value jcard__value--center">' + light + '<span>' +
        (d.value === null ? '—' : esc(c.format === 'pct' ? ratioPct(d.value) : NUM_FORMATS.whole.format(d.value))) + '</span>' + light + '</p>';
    }
    return '<section class="kpicard">' + head + body + '</section>';
  }).join('');
}
function slotTitle(s) { return typeof s === 'string' ? s : s.title; }

function tableTitle(t) { return typeof t === 'string' ? t : t.title; }
function tableHideKey(s, tab, t) { return hideKey([slotTitle(s), tab.title, tableTitle(t)]); }
function slotTablesHTML(s, tab, n, i) {
  var keys = tab.tables.map(function (t) { return tableHideKey(s, tab, t); });
  return tablesToolbar(keys) +
    tab.tables.map(function (t, j) {
      var off = isHidden(keys[j]), key = n + '-' + i + '-' + j;
      return '<section class="subtable' + (off ? ' is-hidden' : '') + '">' + tableHead(keys[j], tableTitle(t)) +
        (off ? '' : t.spec ? invoiceTableHTML(t.spec, slotData[key], 'inv-' + key, slotMode[n] || 'percent')
          : t.grid ? monthGridHTML(t.grid, slotData[key], key) : '<p class="kpicard__msg">Not set up yet.</p>') + '</section>';
    }).join('');
}
var PERF_MEASURES = [
  { key: 'var', label: 'Forecast Variance', short: 'Variance' },
  { key: 'inv', label: 'Invoiced Quantity', short: 'Invoiced' },
  { key: 'fc', label: 'Forecasted Quantity', short: 'Forecasted' }
];
var PERF_SHOW = [{ key: 'var', label: 'Forecast Variance' }, { key: 'inv', label: 'Invoiced' }, { key: 'fc', label: 'Forecasted' }, { key: 'all', label: 'All three' }];
var PERF_MODES = [{ key: 'pct', label: 'Percent Change' }, { key: 'units', label: 'Metric Variance' }];
var perfView = {}, perfShow = {}, perfMode = {}, perfSort = {}, perfOpen = {};
function perfModeOf(key) { return perfMode[key] || 'units'; }
function perfSpans(spec) {
  var now = new Date(), Y = now.getFullYear(), M0 = now.getMonth(), out = [];
  if (spec.next12) for (var k = 0; k < 12; k++) { var t = new Date(Y, M0 + k, 1); out.push({ y: t.getFullYear(), m: t.getMonth() }); }
  else for (var m = 0; m <= M0; m++) out.push({ y: Y, m: m });
  return out;
}
function perfDay(y, m) { var t = new Date(y, m, 1); return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-01'; }
function loadPerf(spec, view) {
  var spans = perfSpans(spec), d = FORECAST_REPORT_DATE, last = spans[spans.length - 1];
  var at = {}; spans.forEach(function (s, i) { at[s.y * 12 + s.m] = i; });
  var gc = '`' + view.group + '`';
  var sql = 'SELECT ' + gc + (view.name ? ', MAX(`' + view.name + '`)' : ', NULL') + ', `Order Class`, YEAR(' + d + '), MONTH(' + d + '), ' +
    'SUM(' + forecastUnitsExpr() + '), SUM(`Invoiced Quantity`), SUM(`Forecast Units`) FROM ' + DATASET +
    whereSQL(spec.where.concat(view.where || [], d + " >= '" + perfDay(spans[0].y, spans[0].m) + "' AND " + d + " < '" + perfDay(last.y, last.m + 1) + "'", filterSQL())) +
    ' GROUP BY ' + gc + ', `Order Class`, YEAR(' + d + '), MONTH(' + d + ')';
  return sqlRows(sql).then(function (rows) {
    var byId = {}, list = [];
    var blank = function () { return spans.map(function () { return { fc: 0, inv: 0, fu: 0 }; }); };
    rows.forEach(function (r) {
      var id = r[0] === null ? '' : String(r[0]), m = at[Number(r[3]) * 12 + Number(r[4]) - 1];
      if (m === undefined) return;
      var o = byId[id] || (byId[id] = list[list.push({ id: id, name: '', months: blank(), classes: {} }) - 1]);
      if (!o.name && r[1] !== null && r[1] !== '') o.name = String(r[1]);
      var oc = r[2] === null || r[2] === '' ? '(Blank)' : String(r[2]);
      var cm = o.classes[oc] || (o.classes[oc] = blank());
      var v = { fc: Number(r[5]) || 0, inv: Number(r[6]) || 0, fu: Number(r[7]) || 0 };
      ['fc', 'inv', 'fu'].forEach(function (k) { o.months[m][k] += v[k]; cm[m][k] += v[k]; });
    });
    return { spans: spans, rows: list };
  });
}
function perfSums(months, m) {
  if (m !== -1) return months[m];
  var c = { fc: 0, inv: 0, fu: 0 };
  months.forEach(function (x) { c.fc += x.fc; c.inv += x.inv; c.fu += x.fu; });
  return c;
}
function perfVariance(c, mode) {
  var diff = c.inv - c.fu;
  return mode === 'units' ? diff : c.fu === 0 ? 0 : Math.round(diff / c.fu * 10000) / 100;
}
function perfVal(months, m, k, mode) {
  var c = perfSums(months, m);
  return k === 'var' ? perfVariance(c, mode) : c[k];
}
function perfText(k, mode, v) {
  return k === 'var' && mode === 'pct' ? v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%' : count(v);
}
function perfTabOf(key) { var p = key.split('-').map(Number); return slotTabs(currentView().slots[p[0]])[p[1]]; }
function perfShowOf(key) { var only = perfTabOf(key).perf.only; return only || perfShow[key] || 'var'; }
var PERF_FU = { key: 'fu', label: 'Forecast Units', short: 'Forecast Units' };
function perfSortOf(dkey, show) {
  var s = perfSort[dkey];
  if (s && (s.k === 'id' || s.k === 'name' || show === 'all' || s.k === show)) return s;
  return { k: show === 'all' ? 'var' : show, m: -1, desc: true };
}
function perfRows(view, d, dkey, show) {
  var s = perfSortOf(dkey, show), mode = perfModeOf(dkey.split('-').slice(0, 2).join('-'));
  var rows = d.rows.slice();
  var val = function (o) {
    if (s.k === 'id' || s.k === 'name') return String(o[s.k] || '').toLowerCase();
    var v = perfVal(o.months, s.m, s.k, mode);
    return s.k === 'var' ? Math.abs(v) : v;
  };
  return rows.sort(function (a, b) {
    var x = val(a), y = val(b), r = typeof x === 'string' ? x.localeCompare(y) : x - y;
    return (s.desc ? -r : r) || a.id.localeCompare(b.id);
  });
}
function perfControlsHTML(tab, n, i) {
  var key = n + '-' + i, spec = tab.perf, v = Math.min(perfView[key] || 0, spec.views.length - 1), show = perfShowOf(key);
  var ctl = function (attr, label, items, on) {
    var id = 'perfctl-' + key + '-' + attr;
    return '<div class="rtoggle"><span class="rtoggle__label" id="' + id + '">' + label + '</span>' +
      '<div class="seg" role="group" aria-labelledby="' + id + '">' + items.map(function (x, j) {
        var val = x.key === undefined ? String(j) : x.key, act = val === String(on);
        return '<button type="button" ' + attr + '="' + val + '" data-perf="' + key + '" aria-pressed="' + act + '"' + (act ? ' class="is-active"' : '') + '>' + esc(x.label) + '</button>';
      }).join('') + '</div></div>';
  };
  return '<div class="rtoggles">' + ctl('data-perf-view', 'View by', spec.views, v) +
    (spec.only ? '' : ctl('data-perf-show', 'Show', PERF_SHOW, show)) +
    (show === 'var' || show === 'all' ? ctl('data-perf-mode', 'Variance as', PERF_MODES, perfModeOf(key)) : '') + '</div>';
}
function perfHTML(tab, n, i) {
  var key = n + '-' + i, spec = tab.perf, v = Math.min(perfView[key] || 0, spec.views.length - 1), view = spec.views[v];
  var dkey = key + '-' + v, show = perfShowOf(key), d = slotData[dkey];
  return '<div class="slot__table perf">' +
    '<h3 class="subtable__title">' + esc(view.title) + '</h3>' +
    '<p class="ctable__sub">' + (spec.sub ? esc(spec.sub) : 'Forecast Variance = ' + (perfModeOf(key) === 'pct' ? '(Invoiced − Forecast) ÷ Forecast' : 'Invoiced − Forecast')) + '</p>' +
    '<div id="perftable-' + dkey + '">' + perfTableHTML(view, d, dkey, show) + '</div>' +
  '</div>';
}
function perfTableHTML(view, d, dkey, show) {
  if (d === 'loading' || d === undefined) return '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return '<p class="kpicard__msg">Could not load this table. See the error details above.</p>';
  if (!d.rows.length) return '<p class="kpicard__msg">No ' + esc(view.noun) + ' match the current filters.</p>';
  var all = perfRows(view, d, dkey, show), sort = perfSortOf(dkey, show), open = perfOpen[dkey] || {};
  var mode = perfModeOf(dkey.split('-').slice(0, 2).join('-'));
  var ms = show === 'all' ? ['inv', 'fc', 'var'].map(function (k) { return PERF_MEASURES.filter(function (x) { return x.key === k; })[0]; })
    : show === 'fu' ? [PERF_FU] : PERF_MEASURES.filter(function (x) { return x.key === show; });
  var spec = perfTabOf(dkey).perf;
  var months = d.spans.map(function (x, i) { return i; });
  var spans = months.concat(-1), banded = ms.length > 1;
  var idW = fw(view.name ? 130 : 280), nameW = fw(260), numW = fw(banded ? 96 : 92);
  var total = idW + (view.name ? nameW : 0) + spans.length * ms.length * numW;
  var sortBtn = function (k, m, text) {
    var on = sort.k === k && sort.m === m;
    return '<button type="button" data-perf-sort="' + dkey + '" data-k="' + k + '" data-m="' + m + '">' + esc(text) +
      '<span class="lsort__arrow" aria-hidden="true">' + (on ? (sort.desc ? '&#9660;' : '&#9650;') : '') + '</span></button>';
  };
  var ariaSort = function (k, m) { return sort.k === k && sort.m === m ? ' aria-sort="' + (sort.desc ? 'descending' : 'ascending') + '"' : ''; };
  var spanName = function (m) { return m === -1 ? spec.totalLabel || 'YTD Total' : MONTHS[d.spans[m].m] + ' ' + d.spans[m].y; };
  var idHead = function (extra) {
    return '<th class="stick' + (view.name ? '' : ' stick-last') + '" style="left:0"' + extra + ariaSort('id', -1) + '>' + sortBtn('id', -1, view.groupLabel || view.group) + '</th>' +
      (view.name ? '<th class="stick stick-last" style="left:' + idW + 'px"' + extra + ariaSort('name', -1) + '>' + sortBtn('name', -1, view.nameLabel || view.name) + '</th>' : '');
  };
  var head;
  if (banded) {
    head = '<tr>' + idHead(' rowspan="2"') + spans.map(function (m) {
      return '<th colspan="' + ms.length + '" scope="colgroup" class="gstart lband' + (m === -1 ? ' perf__totband' : '') + '">' + spanName(m) + '</th>';
    }).join('') + '</tr><tr>' + spans.map(function (m) {
      return ms.map(function (x, j) { return '<th class="num' + (j ? '' : ' gstart') + (m === -1 ? ' perf__tot' : '') + '"' + ariaSort(x.key, m) + '>' + sortBtn(x.key, m, x.short) + '</th>'; }).join('');
    }).join('') + '</tr>';
  } else {
    head = '<tr>' + idHead('') + spans.map(function (m) {
      return '<th class="num' + (m === -1 ? ' gstart perf__tot' : '') + '"' + ariaSort(ms[0].key, m) + '>' + sortBtn(ms[0].key, m, spanName(m)) + '</th>';
    }).join('') + '</tr>';
  }
  var cells = function (mo) {
    return spans.map(function (m) {
      var c = perfSums(mo, m), none = show === 'fu' ? !c.fu : !c.fc && !c.inv && !c.fu;
      var tip = show === 'fu' ? spanName(m) + ': ' + count(c.fu) + ' forecast units'
        : spanName(m) + ': invoiced ' + count(c.inv) + ' · forecasted ' + count(c.fc) +
          ' · variance ' + count(perfVariance(c, 'units')) + ' (' + perfText('var', 'pct', perfVariance(c, 'pct')) + ')';
      return ms.map(function (x, j) {
        var v = x.key === 'var' ? perfVariance(c, mode) : c[x.key];
        var cls = ['num'].concat(j === 0 && (banded || m === -1) ? ['gstart'] : [], m === -1 ? ['perf__tot'] : [], v < 0 ? ['neg'] : [], none ? ['perf__none'] : []);
        return '<td class="' + cls.join(' ') + '" title="' + esc(tip) + '">' + (none ? '–' : esc(perfText(x.key, mode, v))) + '</td>';
      }).join('');
    }).join('');
  };
  var tot = months.map(function () { return { fc: 0, inv: 0, fu: 0 }; });
  all.forEach(function (o) { o.months.forEach(function (x, m) { tot[m].fc += x.fc; tot[m].inv += x.inv; tot[m].fu += x.fu; }); });
  var labelCells = function (first, second, cls) {
    return '<td class="stick' + (view.name ? '' : ' stick-last') + (cls ? ' ' + cls : '') + '" style="left:0">' + first + '</td>' +
      (view.name ? '<td class="stick stick-last' + (cls ? ' ' + cls : '') + '" style="left:' + idW + 'px">' + second + '</td>' : '');
  };
  var body = '<tr class="gtotal">' + labelCells('Total', all.length.toLocaleString('en-US') + ' ' + esc(view.noun)) + cells(tot) + '</tr>';
  body += shownRows('perf-' + dkey, all).map(function (o) {
    var classes = Object.keys(o.classes).sort(), many = classes.length > 1, isOpen = many && open[o.id];
    var tag = !many && classes.length ? ' <span class="perf__oc">' + esc(classes[0]) + '</span>' : '';
    var who = esc(o.id === '' ? '(Blank)' : o.id);
    var btn = many ? '<button type="button" class="perf__exp" data-perf-exp="' + dkey + '" data-id="' + esc(o.id) + '" aria-expanded="' + !!isOpen + '"' +
        ' aria-label="' + (isOpen ? 'Hide' : 'Show') + ' order classes for ' + who + '">' + CHEVRON + '</button>' : '<span class="perf__expgap"></span>';
    var first = '<span class="perf__id">' + btn + '<span>' + who + (view.name ? '' : tag) + '</span></span>';
    var row = '<tr' + (isOpen ? ' class="perf__open"' : '') + '>' + labelCells(first, esc(o.name) + tag) + cells(o.months) + '</tr>';
    if (isOpen) row += classes.map(function (oc) {
      return '<tr class="perf__sub">' + labelCells('<span class="perf__id"><span class="perf__expgap"></span><span>' + (view.name ? '' : esc(oc)) + '</span></span>', view.name ? esc(oc) : '') + cells(o.classes[oc]) + '</tr>';
    }).join('');
    return row;
  }).join('');
  var line = '<p class="kpicard__period">' + all.length.toLocaleString('en-US') + ' ' + esc(view.noun) +
    ' · <span class="perf__hint">Click the arrow <span class="perf__chev" aria-hidden="true">' + CHEVRON + '</span> beside a name to see its Direct and Warehouse rows</span></p>';
  return line + '<div class="dtable-wrap"><table class="dtable dtable--wide dtable--list perf__table' + (banded ? ' dtable--grouped' : '') + '" style="width:' + total + 'px">' +
    '<colgroup><col style="width:' + idW + 'px">' + (view.name ? '<col style="width:' + nameW + 'px">' : '') +
      spans.map(function () { return ms.map(function () { return '<col style="width:' + numW + 'px">'; }).join(''); }).join('') + '</colgroup>' +
    '<thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' + moreRowsHTML('perf-' + dkey, all.length, view.noun);
}
function perfRedraw(dkey) {
  var box = document.getElementById('perftable-' + dkey);
  if (!box) return;
  var p = dkey.split('-').map(Number), tab = slotTabs(currentView().slots[p[0]])[p[1]], wrap = box.querySelector('.dtable-wrap');
  var top = wrap ? wrap.scrollTop : 0, left = wrap ? wrap.scrollLeft : 0;
  box.innerHTML = perfTableHTML(tab.perf.views[p[2]], slotData[dkey], dkey, perfShowOf(p[0] + '-' + p[1]));
  wrap = box.querySelector('.dtable-wrap');
  if (wrap) { wrap.scrollTop = top; wrap.scrollLeft = left; }
}
document.getElementById('kpiRow').addEventListener('click', function (e) {
  var b = e.target.closest('[data-perf-view], [data-perf-show], [data-perf-mode], [data-perf-sort], [data-perf-exp]');
  if (!b) return;
  if (b.hasAttribute('data-perf-sort') || b.hasAttribute('data-perf-exp')) {
    var dkey = b.getAttribute(b.hasAttribute('data-perf-sort') ? 'data-perf-sort' : 'data-perf-exp'), p = dkey.split('-');
    if (b.hasAttribute('data-perf-sort')) {
      var k = b.getAttribute('data-k'), m = +b.getAttribute('data-m'), cur = perfSortOf(dkey, perfShowOf(p[0] + '-' + p[1]));
      perfSort[dkey] = cur.k === k && cur.m === m ? { k: k, m: m, desc: !cur.desc } : { k: k, m: m, desc: k !== 'id' && k !== 'name' };
    } else {
      var id = b.getAttribute('data-id'), op = perfOpen[dkey] = perfOpen[dkey] || {};
      if (op[id]) delete op[id]; else op[id] = true;
    }
    perfRedraw(dkey);
    var sel = b.hasAttribute('data-perf-sort')
      ? '[data-perf-sort="' + dkey + '"][data-k="' + b.getAttribute('data-k') + '"][data-m="' + b.getAttribute('data-m') + '"]'
      : '[data-perf-exp="' + dkey + '"][data-id="' + b.getAttribute('data-id').replace(/"/g, '\\"') + '"]';
    var again = document.querySelector(sel);
    if (again) again.focus();
    return;
  }
  var key = b.getAttribute('data-perf'), n = +key.split('-')[0];
  var attr = ['data-perf-view', 'data-perf-show', 'data-perf-mode'].filter(function (a) { return b.hasAttribute(a); })[0];
  if (attr === 'data-perf-view') {
    perfView[key] = +b.getAttribute(attr);
    loadSlot(n, state.pageLoad, window.domo && typeof domo.post === 'function');
  } else if (attr === 'data-perf-show') perfShow[key] = b.getAttribute(attr);
  else perfMode[key] = b.getAttribute(attr);
  drawSlot(n);
  var again2 = document.querySelector('[' + attr + '="' + b.getAttribute(attr) + '"][data-perf="' + key + '"]');
  if (again2) again2.focus();
});
function slotHTML(s, n) {
  if (s.bva) return bvaHTML(s, n);
  if (s.drill) return drillHTML(s, n);
  if (s.path) return pathDrillHTML(s, n);
  if (s.cards) return slotCardsHTML(s, n);
  if (s.panels) return slotPanelsHTML(s, n);
  if (s.list) return slotListHTML(s, n);
  var title = slotTitle(s), tabs = slotTabs(s);
  var msg = '<p class="kpicard__msg">Not set up yet.</p>';
  var titleBar = '<h2 class="kpicard__title">' + esc(title) + '</h2>';
  if (!tabs && s.toggles) return '<div class="cpanels__head"><h2 class="kpicard__title cpanels__title">' + esc(title) + '</h2>' + rowTogglesHTML(s, n) + '</div>' + msg;
  if (!tabs) return titleBar + msg;
  var open = slotTab[n] || 0, tab = tabs[open], key = n + '-' + open, mode = slotMode[n] || 'percent';
  var segBtn = function (m, label) {
    return '<button type="button" data-slot-mode="' + m + '" data-slot="' + n + '" aria-pressed="' + (mode === m) + '"' + (mode === m ? ' class="is-active"' : '') + '>' + label + '</button>';
  };
  var hasMovement = s.toggle || tabs.some(function (t) { return t.movement; });
  var search = tab.movement
    ? '<div class="slot__search">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
        '<input type="search" data-find="' + key + '" value="' + esc(slotSearch[key] || '') + '" placeholder="Search ' + esc(tab.movement.noun) + '" aria-label="Search ' + esc(tab.title) + '" autocomplete="off" /></div>'
    : '';
  var body = tab.movement
    ? '<div class="slot__table"><div id="movetable-' + key + '">' + movementTableHTML(tab, slotData[key], 'move-' + key, mode, slotSearch[key]) + '</div></div>'
    : tab.status ? '<div class="slot__table">' + statusTableHTML(tab.status, slotData[key], key) + '</div>'
    : tab.list ? '<div class="slot__table"><h3 class="subtable__title">' + esc(tab.list.title) + '</h3>' +
        (tab.list.subtitle ? '<p class="ctable__sub">' + esc(tab.list.subtitle) + '</p>' : '') + listTableHTML(tab.list, slotData[key], key) + '</div>'
    : tab.tables ? '<div class="slot__table">' + slotTablesHTML(s, tab, n, open) + '</div>'
    : tab.perf ? perfHTML(tab, n, open) : msg;
  return '<div class="tablecard__head slot__head"><div class="slot__left">' + titleBar + search + '</div>' +
    '<div class="slot__controls' + (s.toggles || tab.perf ? ' slot__controls--row' : '') + '">' +
      (s.toggles ? rowTogglesHTML(s, n) : '') +
      (tab.perf ? perfControlsHTML(tab, n, open) : '') +
      (hasMovement ?'<div class="seg" role="group" aria-label="Change columns show">' + segBtn('percent', 'Percent Change') + segBtn('variance', 'Metric Variance') + '</div>' : '') +
      '<div class="tabs" role="tablist" aria-label="' + esc(title) + '">' + tabs.map(function (t, i) {
        var on = i === open;
        return '<button type="button" role="tab" id="slotTab-' + n + '-' + i + '" aria-controls="slotPanel-' + n + '" aria-selected="' + on + '" tabindex="' + (on ? 0 : -1) + '"' +
          (on ? ' class="is-active"' : '') + ' data-slot="' + n + '" data-slot-tab="' + i + '">' + esc(t.title) + '</button>';
      }).join('') + '</div>' +
    '</div></div>' +
    '<div id="slotPanel-' + n + '" class="slot__panel" role="tabpanel" aria-labelledby="slotTab-' + n + '-' + open + '">' + body + '</div>';
}
function drawSlot(n) {
  var box = document.getElementById('slot-' + n), s = currentView().slots[n], wrap = box.querySelector('.dtable-wrap');
  var top = wrap ? wrap.scrollTop : 0, left = wrap ? wrap.scrollLeft : 0;
  box.innerHTML = slotHTML(s, n);
  drawForecastCharts(box);
  if (s.bva) drawBvaChart(n);
  wrap = box.querySelector('.dtable-wrap');
  if (wrap) { wrap.scrollTop = top; wrap.scrollLeft = left; }
}
function loadSlots(view, load, hasDomo) {
  slotData = {};
  (view.slots || []).forEach(function (s, n) { loadSlot(n, load, hasDomo); });
}
function loadSlot(n, load, hasDomo) {
  var s = currentView().slots[n];
  var start = function (key, i, loader) {
    if (slotData[key]) return;
    var put = function (d) {
      if (load !== state.pageLoad) return;
      slotData[key] = d;
      if ((slotTab[n] || 0) === i) drawSlot(n);
    };
    if (!hasDomo) { put('nodomo'); return; }
    slotData[key] = 'loading';
    loader().then(put, function () { put('error'); });
  };
  if (s.bva) start(n + '-bva', 0, function () { return loadBva(s.bva); });
  if (s.drill) start(n + '-drill', 0, function () { return loadDrill(s.drill); });
  if (s.path) {
    var pk = pathPicks(s).slice(), pat = pk.length;
    if (!s.path.levels[pat].todo) start(n + '-p' + pat, 0, function () { return loadPathLevel(s.path, pat, pk); });
  }
  if (s.cards) s.cards.forEach(function (c, i) {
    if (c.value) start(n + '-c-' + i, 0, function () { return loadSlotCard(c); });
  });
  if (s.panels) s.panels.forEach(function (p, i) {
    if (p.status) start(n + '-p-' + i, 0, function () { return loadStatusTable(p.status); });
    if (p.list) start(n + '-p-' + i, 0, function () { return loadListTable(p.list); });
    if (p.donut) start(n + '-p-' + i, 0, function () { return loadDonut(p.donut); });
    if (p.card) start(n + '-p-' + i, 0, function () { return loadProgress(p.card).then(function (d) { return d || 'none'; }); });
    if (p.fchart) start(n + '-p-' + i, 0, function () { return loadForecastMonthly(p.fchart); });
  });
  if (s.list && s.list.columns && !(s.needsFilter && !filterInUse(s.needsFilter))) start(n + '-l', 0, function () { return loadListTable(s.list); });
  (s.moreLists || []).forEach(function (m, j) {
    if (m.columns) start(n + '-l-' + j, 0, function () { return loadListTable(m); });
  });
  (slotTabs(s) || []).forEach(function (tab, i) {
    if (tab.movement) start(n + '-' + i, i, function () { return loadMovement(tab.movement); });
    if (tab.status) start(n + '-' + i, i, function () { return loadStatusTable(tab.status); });
    if (tab.list) start(n + '-' + i, i, function () { return loadListTable(tab.list); });
    if (tab.perf) {
      var pv = Math.min(perfView[n + '-' + i] || 0, tab.perf.views.length - 1);
      start(n + '-' + i + '-' + pv, i, function () { return loadPerf(tab.perf, tab.perf.views[pv]); });
    }
    (tab.tables || []).forEach(function (t, j) {
      if ((t.spec || t.grid) && !isHidden(tableHideKey(s, tab, t))) {
        var key = n + '-' + i + '-' + j;
        start(key, i, function () {
          return t.spec ? loadInvoiceTable(t.spec) : loadMonthGrid(t.grid).then(function (d) { mgFollowFilters(key, d); return d; });
        });
      }
    });
  });
}

document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-open-report]');
  if (!b) return;
  var t = b.getAttribute('data-open-report');
  for (var i = 0; i < REPORTS.length; i++) if (REPORTS[i].title === t) { openReport(i); return; }
  toast(t + ' was not found');
});
document.getElementById('kpiRow').addEventListener('click', function (e) {
  var b = e.target.closest('[data-dsort]');
  if (!b) return;
  var n = +b.getAttribute('data-slot'), s = currentView().slots[n], lv = pathLevel(s, n), col = +b.getAttribute('data-dsort');
  drillSort[n + '-' + lv.at] = { col: col, dir: lv.sort.col === col ? -lv.sort.dir : (col < lv.text.length ? 1 : -1) };
  drawSlot(n);
  var again = document.querySelector('#slot-' + n + ' [data-dsort="' + col + '"]');
  if (again) again.focus({ preventScroll: true });
});
document.getElementById('kpiRow').addEventListener('click', function (e) {
  var pick = e.target.closest('[data-path-pick]'), to = e.target.closest('[data-path-to]');
  if (!pick && !to) return;
  var n = +(pick || to).getAttribute('data-slot'), s = currentView().slots[n], picks = pathPicks(s), at = picks.length;
  var k = pick ? at : +to.getAttribute('data-path-to'), was = !pick && picks[k] ? picks[k].value : null;
  pathGo(n, k, pick ? pick.getAttribute('data-path-pick') : undefined);
  var box = document.getElementById('slot-' + n);
  if (box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: 'start' });
  var again = pick ? box.querySelector('.sp-drill__trail [data-path-to]')
    : Array.prototype.filter.call(box.querySelectorAll('[data-path-pick]'), function (t) { return t.getAttribute('data-path-pick') === was; })[0];
  if (again) again.focus({ preventScroll: true });
});
document.getElementById('kpiRow').addEventListener('click', function (e) {
  var b = e.target.closest('[data-drill], [data-drill-all]');
  if (!b) return;
  var n = +b.getAttribute('data-slot'), s = currentView().slots[n], d = slotData[n + '-drill'];
  var key = slotTitle(s), open = drillOpen[key] || (drillOpen[key] = {}), path = null;
  if (b.hasAttribute('data-drill-all')) {
    if (b.getAttribute('data-drill-all') === 'open' && d && typeof d === 'object') drillPaths(d.rows).forEach(function (p) { open[p] = true; });
    else drillOpen[key] = {};
  } else {
    path = b.getAttribute('data-drill');
    if (open[path]) delete open[path]; else open[path] = true;
  }
  drawSlot(n);
  var box = document.getElementById('slot-' + n);
  var again = path === null ? box.querySelector('[data-drill-all="' + b.getAttribute('data-drill-all') + '"]')
    : Array.prototype.filter.call(box.querySelectorAll('.drill__tog'), function (t) { return t.getAttribute('data-drill') === path; })[0];
  if (again) again.focus();
});

document.getElementById('kpiRow').addEventListener('click', function (e) {
  var b = e.target.closest('[data-bva-mode]');
  if (!b) return;
  var n = +b.getAttribute('data-slot');
  bvaMode[n] = b.getAttribute('data-bva-mode');
  drawSlot(n);
  var again = document.querySelector('#slot-' + n + ' [data-bva-mode="' + bvaMode[n] + '"]');
  if (again) again.focus();
});

document.getElementById('kpiRow').addEventListener('click', function (e) {
  var b = e.target.closest('[data-hide], [data-show-all], [data-hide-all]'), box = b && b.closest('.slotcard');
  if (!box) return;
  var n = +box.id.slice(5), k = b.getAttribute('data-hide'), all = b.getAttribute('data-show-all') || b.getAttribute('data-hide-all');
  if (k !== null) setHidden(k, !isHidden(k));
  else all.split('\n').forEach(function (key) { setHidden(key, b.hasAttribute('data-hide-all')); });
  drawSlot(n);
  loadSlot(n, state.pageLoad, window.domo && typeof domo.post === 'function');
  var again = k !== null && box.querySelector('[data-hide="' + k.replace(/"/g, '\\"') + '"]');
  if (again) again.focus();
});
document.getElementById('kpiRow').addEventListener('input', function (e) {
  var key = e.target.getAttribute('data-find');
  if (key === null) return;
  var n = +key.split('-')[0], i = +key.split('-')[1], s = currentView().slots[n];
  slotSearch[key] = e.target.value;
  delete rowLimits['move-' + key];
  document.getElementById('movetable-' + key).innerHTML =
    movementTableHTML(slotTabs(s)[i], slotData[key], 'move-' + key, slotMode[n] || 'percent', e.target.value);
});
function openSlotTab(n, i) {
  slotTab[n] = i;
  drawSlot(n);
  document.getElementById('slotTab-' + n + '-' + i).focus();
}
document.getElementById('kpiRow').addEventListener('click', function (e) {
  var b = e.target.closest('[data-slot-tab]');
  if (b) openSlotTab(+b.getAttribute('data-slot'), +b.getAttribute('data-slot-tab'));
  var sw = e.target.closest('[data-slot-mode]');
  if (!sw) return;
  var n = +sw.getAttribute('data-slot'), mode = sw.getAttribute('data-slot-mode');
  if ((slotMode[n] || 'percent') === mode) return;
  slotMode[n] = mode;
  drawSlot(n);
  document.getElementById('slot-' + n).querySelector('[data-slot-mode="' + mode + '"]').focus();
});
document.getElementById('kpiRow').addEventListener('keydown', function (e) {
  var b = e.target.closest('[data-slot-tab]');
  if (!b || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  e.preventDefault();
  var n = +b.getAttribute('data-slot'), count = slotTabs(currentView().slots[n]).length;
  openSlotTab(n, ((slotTab[n] || 0) + (e.key === 'ArrowRight' ? 1 : -1) + count) % count);
});

function openJamesTab(n, i) {
  jamesTab[n] = i;
  drawJamesRow(n);
  document.getElementById('jamesTab-' + n + '-' + i).focus();
}
document.getElementById('kpiRow').addEventListener('click', function (e) {
  var b = e.target.closest('[data-executive-tab]');
  if (b) openJamesTab(+b.getAttribute('data-executive-row'), +b.getAttribute('data-executive-tab'));
  var pick = e.target.closest('[data-jdrill-pick]'), to = e.target.closest('[data-jdrill-to]');
  if (pick) {
    var pn = +pick.getAttribute('data-jrow'), pi = +pick.getAttribute('data-jtab');
    jamesDrillGo(pn, pi, (jamesDrill[pn + '-' + pi] || []).length, pick.getAttribute('data-jdrill-pick'));
  } else if (to) jamesDrillGo(+to.getAttribute('data-jrow'), +to.getAttribute('data-jtab'), +to.getAttribute('data-jdrill-to'));
});
document.getElementById('kpiRow').addEventListener('keydown', function (e) {
  var b = e.target.closest('[data-executive-tab]');
  if (!b || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  e.preventDefault();
  var n = +b.getAttribute('data-executive-row'), count = JAMES_ROWS[n].tabs.length;
  openJamesTab(n, ((jamesTab[n] || 0) + (e.key === 'ArrowRight' ? 1 : -1) + count) % count);
});

var kpiData = [];
var XL_MONEY = '$#,##0', XL_PCT = '0.00%', XL_INT = '#,##0';
var PPTX_URLS = ['https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js',
  'https://unpkg.com/pptxgenjs@3.12.0/dist/pptxgen.bundle.js'];
var pptxLoading = null;
function loadPptx() {
  if (window.PptxGenJS) return Promise.resolve(window.PptxGenJS);
  if (!pptxLoading) {
    pptxLoading = PPTX_URLS.reduce(function (p, url) {
      return p.catch(function () {
        return new Promise(function (resolve, reject) {
          var s = document.createElement('script');
          s.src = url;
          s.onload = function () { window.PptxGenJS ? resolve(window.PptxGenJS) : reject(new Error('PowerPoint library did not load')); };
          s.onerror = function () { reject(new Error('Could not load the PowerPoint library')); };
          document.head.appendChild(s);
        });
      });
    }, Promise.reject(new Error('start'))).catch(function (err) { pptxLoading = null; throw err; });
  }
  return pptxLoading;
}


function xpTypeOf(z) {
  if (!z) return null;
  var base = String(z).split(';')[0], dec = (base.split('.')[1] || '').replace(/[^0]/g, '').length;
  if (base.indexOf('$') !== -1) return { type: 'money', decimals: dec };
  if (/"%"$/.test(base)) return { type: 'pct', decimals: dec, scale: 0.01 };
  if (base.indexOf('%') !== -1) return { type: 'pct', decimals: dec };
  return dec ? { type: 'num', decimals: dec } : { type: 'int' };
}
var XP_RED = 'C8102E';
function xpNegRed(v) { var n = Number(v); return v !== null && v !== '' && v !== undefined && !isNaN(n) && n < 0 ? { color: XP_RED } : null; }
var XP_PILLS = { good: ['E3F4EA', '1A7F4B'], bad: ['FDE8EA', 'C8102E'], warn: ['FDF0DC', '96500A'], zero: ['EEF2F4', '5B6066'] };
function xpPill(cls) { var p = XP_PILLS[cls]; return p ? { fill: p[0], color: p[1], bold: true } : null; }

function xpTable(rows, meta) {
  meta = meta || {};
  var head = meta.head === undefined ? 2 : meta.head;
  var header = rows[head] || [], data = rows.slice(head + 1);
  var notes = rows.slice(1, meta.band ? head - 1 : head).map(function (r) {
    return r.filter(function (x) { return x !== '' && x !== null && x !== undefined; }).join(': ');
  }).filter(Boolean);
  var loaded = !(data.length === 1 && data[0].length === 1 && typeof data[0][0] === 'string' && /^Not loaded/.test(data[0][0]));
  if (!loaded) data = [];
  var band = meta.band ? rows[head - 1] || [] : null, cur = '';
  var columns = header.map(function (h, ci) {
    if (band && band[ci]) cur = band[ci];
    var label = String(h === null || h === undefined ? '' : h);
    if (band && cur) label = cur + ' · ' + label;
    var t = null;
    for (var r = 0; r < data.length && !t; r++) { var c = data[r][ci]; if (c && typeof c === 'object') t = xpTypeOf(c.z); }
    if (!t) {
      var nums = data.some(function (row) { return typeof row[ci] === 'number'; }) &&
        data.every(function (row) { var v = row[ci]; return v === null || v === undefined || v === '' || typeof v === 'number'; });
      t = nums ? { type: 'num', decimals: 0 } : { type: 'text' };
    }
    var col = { label: label || '(blank)', type: t.type };
    if (t.scale) col.scale = t.scale;
    if (t.decimals !== undefined) col.decimals = t.decimals;
    if (t.type !== 'text') col.style = xpNegRed;
    if (meta.fills && meta.fills[ci]) col.fill = meta.fills[ci];
    if (meta.headFills && meta.headFills[ci]) col.headFill = meta.headFills[ci];
    if (meta.headColors && meta.headColors[ci]) col.headColor = meta.headColors[ci];
    if (meta.styles && meta.styles[ci]) col.style = meta.styles[ci];
    return col;
  });
  var body = data.map(function (row) {
    return columns.map(function (col, ci) {
      var c = row[ci], v = c && typeof c === 'object' ? c.v : c;
      if (v === undefined || (typeof v === 'number' && isNaN(v))) v = null;
      if (col.scale && v !== null && v !== '' && !isNaN(Number(v))) v = Number(v) * col.scale;
      return v;
    });
  });
  return { title: String((rows[0] || [])[0] || ''), notes: notes, columns: columns, rows: body };
}
function xpChartTable(item) {
  var c = item.chart, series = (c.bars || []).concat(c.lines || []);
  var typeOf = function (f) { return f === 'money' ? 'money' : f === 'pct' ? 'pct' : 'int'; };
  return {
    title: item.title, notes: c.sub ? [c.sub] : [],
    columns: [{ label: c.catLabel || 'Category', type: 'text' }].concat(series.map(function (s) {
      var f = (c.lines || []).indexOf(s) !== -1 ? c.lineFormat || c.format : c.format;
      return { label: s.name, type: typeOf(f), decimals: f === 'pct' ? 1 : 0, style: xpNegRed };
    })),
    rows: c.categories.map(function (cat, i) { return [cat].concat(series.map(function (s) { return s.values[i]; })); })
  };
}
var XP_KPI_COLUMNS = [{ label: 'KPI card', type: 'text' }, { label: 'Value', type: 'text' }, { label: 'Compared with', type: 'text' },
  { label: 'Change', type: 'text' }, { label: 'Period', type: 'text' }];
function xpKpiRow(item) {
  var k = item.kpi;
  return [item.title, k.text, k.compare || '', k.change ? (k.change.up ? '▲ ' : '▼ ') + k.change.text : '', k.period || ''];
}
var XP_INVOICE_FILLS = { purchases: ['DFE5EF', '14284B'], units: ['DDE8F5', '3567A8'], forecast: ['DBECEF', '2F6F82'], margin: ['E6E7E9', '5B6066'], mpct: ['F6DFE1', 'B8141A'] };
var XP_TINTS = { 1: ['EDF4FC', 'D3E3F8'], 2: ['EDF8F1', 'D2EEDB'], 3: ['FDF5E7', 'F8E2BD'], 4: ['F4F0FB', 'E3D9F5'], 5: ['FCEDF0', 'F5D3DB'],
  6: ['EBF7F6', 'C9EBE8'], 7: ['FDF0E9', 'F9D8C6'], 8: ['F4F8E6', 'E0EBBD'], 9: ['F6F2EC', 'E7DCCD'], 10: ['EFF2F6', 'D6DDE6'] };
function xpHex(c) { return String(c || '').replace('#', '').toUpperCase(); }

function xpCollect() {
  var view = currentView(), items = [], seen = {};
  var ok = function (d) { return d && typeof d === 'object'; };
  var add = function (o) {
    var id = o.group + '|' + o.title, k = 2;
    while (seen[id]) id = o.group + '|' + o.title + ' (' + k++ + ')';
    seen[id] = true;
    o.id = id;
    items.push(o);
    return o;
  };
  var table = function (group, name, rows, sheet, meta, why) {
    var t = xpTable(rows, meta), loaded = !!t.rows.length || !(rows.length && /^Not loaded/.test(String((rows[rows.length - 1] || [])[0])));
    return add({ group: group, kind: 'table', title: name, sheet: sheet || name, table: t, loaded: loaded && !why, why: why || (loaded ? '' : 'Not loaded yet') });
  };
  var notLoaded = function (group, name, kind, why) { return add({ group: group, kind: kind, title: name, sheet: name, loaded: false, why: why }); };
  var kpi = function (group, name, k, why) {
    return k ? add({ group: group, kind: 'kpi', title: name, sheet: name, kpi: k, loaded: true }) : notLoaded(group, name, 'kpi', why || 'Not loaded yet');
  };
  var chart = function (group, name, c, why) {
    if (!c) return notLoaded(group, name, 'chart', why || 'Not loaded yet');
    var it = add({ group: group, kind: 'chart', title: name, sheet: name, chart: c, loaded: true });
    it.table = xpChartTable(it);
    return it;
  };
  var fmtCell = function (f, v) { return { v: v, z: f === 'count' ? XL_INT : f === 'pct' ? XL_PCT : XL_MONEY }; };

  view.cards.forEach(function (card, n) {
    if (card.todo) return;
    var d = kpiData[n], fmt = formatter(card);
    if (!ok(d)) { kpi('KPI cards', card.title, null); return; }
    if (card.type === 'progress') {
      var share = d.target ? d.actual / d.target : null;
      kpi('KPI cards', card.title, { text: fmt(d.actual), compare: 'vs. ' + fmt(d.target) + ' ' + card.target.label.toLowerCase(),
        change: share === null ? null : { up: d.actual >= d.target, text: (share * 100).toFixed(1) + '% of ' + card.target.label.toLowerCase() },
        period: dayLabel(d.start) + ' – ' + dayLabel(d.end, true) });
      return;
    }
    var pc = pctChange(d.current, d.prior), sameYear = d.start.getUTCFullYear() === d.end.getUTCFullYear();
    kpi('KPI cards', card.title, { text: fmt(d.current), compare: 'vs. ' + fmt(d.prior) + ' a year ago',
      change: pc === null ? null : { up: pc >= 0, text: Math.abs(pc * 100).toFixed(1) + '%' },
      period: dayLabel(d.start, !sameYear) + ' – ' + dayLabel(d.end, true) + ' vs. ' + dayLabel(d.priorStart, !sameYear) + ' – ' + dayLabel(d.priorEnd, true) });
  });

  view.charts.forEach(function (c, n) {
    if (c.todo) return;
    var d = chartData[n];
    if (!ok(d)) { chart('Charts', c.title, null); return; }
    var bars = CHART_SERIES.filter(function (s) { return s.type === 'bar'; }), lines = CHART_SERIES.filter(function (s) { return s.type === 'line'; });
    chart('Charts', c.title, {
      type: 'combo', catLabel: 'Month', format: c.format === 'count' ? 'count' : 'money', lineFormat: 'pct',
      categories: d.months.map(function (m) { return MONTHS[m.m - 1] + (m.y && d.range && d.range.start.getUTCFullYear() !== d.range.end.getUTCFullYear() ? ' ' + m.y : ''); }),
      bars: bars.map(function (s) { return { name: s.label + ' (' + (d.year - +s.key.slice(1)) + ')', color: xpHex(s.color), values: d.months.map(function (m) { return m[s.key]; }) }; }),
      lines: lines.map(function (s) { return { name: s.label, color: xpHex(s.color), values: d.months.map(function (m) { return m[s.key]; }) }; })
    });
  });

  view.tables.forEach(function (t, n) {
    var d = rankData[n];
    var rows = [[t.title + (d ? ' (Jan - ' + monthYear(d.period.year, d.period.month) + ' vs. Jan - ' + monthYear(d.period.year - 1, d.period.month) + ')' : '')], [],
      ['Rank Variance (+ up / - down)', 'Rank YTD', 'Rank LYTD'].concat(t.groupBy.map(function (g) { return g.column; }),
        ['Purchases YTD Last Month', 'Purchases LYTD Last Month', 'YTD Change $', 'YTD Change %'])];
    if (ok(d)) d.rows.forEach(function (r) {
      rows.push([r.rLytd - r.rYtd, r.rYtd, r.rLytd].concat(r.keys, [
        { v: r.ytd, z: XL_MONEY }, { v: r.lytd, z: XL_MONEY }, { v: r.ytd - r.lytd, z: XL_MONEY }, { v: r.lytd ? (r.ytd - r.lytd) / r.lytd : null, z: XL_PCT }]));
    });
    else rows.push(['Not loaded']);
    table('Rankings', t.title, rows, t.title);
  });

  if (view.channel) CHANNEL_TABS.forEach(function (tab, n) {
    var d = channelData[n], dok = ok(d);
    var measures = ['Purchases YTD Last Month', 'Purchases LYTD Last Month', 'YTD Change $', 'YTD Change %', 'Purchases Last Year', 'YTD vs LY Change $', 'YTD vs LY Change %'];
    var cells = function (s) {
      return [{ v: s.ytd, z: XL_MONEY }, { v: s.lytd, z: XL_MONEY }, { v: s.ytd - s.lytd, z: XL_MONEY }, { v: s.lytd ? (s.ytd - s.lytd) / s.lytd : null, z: XL_PCT },
        { v: s.ly, z: XL_MONEY }, { v: s.ytd - s.ly, z: XL_MONEY }, { v: s.ly ? (s.ytd - s.ly) / s.ly : null, z: XL_PCT }];
    };
    var chs = view.channel.channels, withTotal = chs.length > 1;
    var groupRow = tab.groupBy.map(function () { return ''; });
    chs.concat(withTotal ? ['Total'] : []).forEach(function (c) { groupRow = groupRow.concat([c], measures.slice(1).map(function () { return ''; })); });
    var rows = [[tab.title + (dok ? ' (Jan - ' + monthYear(d.period.year, d.period.month) + ' vs. Jan - ' + monthYear(d.period.year - 1, d.period.month) + '; Last Year = ' + (d.period.year - 1) + ')' : '')], [],
      groupRow, tab.groupBy.map(function (g) { return g.column; }).concat(chs.concat(withTotal ? ['Total'] : []).reduce(function (a) { return a.concat(measures); }, []))];
    if (dok) d.rows.forEach(function (r) {
      rows.push(r.keys.concat(r.ch.reduce(function (a, s) { return a.concat(cells(s)); }, []), withTotal ? cells(r.total) : []));
    });
    else rows.push(['Not loaded']);
    table('Sales by Channel', tab.title, rows, tab.title, { head: 3, band: true });
  });

  if (view.tabs) CENTRAL_TABS.forEach(function (tab, n) {
    var group = 'Central Billing · ' + tab.title;
    tab.tables.forEach(function (t, i) {
      var d = tabFilteredData(n, i), dok = ok(d);
      if (t.type === 'monthly') {
        var head1 = t.groupBy.map(function () { return ''; }), head2 = t.groupBy.map(function (g) { return g.label || g.column; });
        var yrs = dok ? d.years : [];
        MONTHS.forEach(function (m) { yrs.forEach(function (y, j) { head1.push(j ? '' : m); head2.push(String(y)); }); });
        var mrows = [[t.title + ' (Invoiced Dollars by month and year)'], [], head1, head2];
        if (dok) [monthlyGrandTotal(t, d)].concat(d.rows).forEach(function (r) {
          var line = r.keys.slice();
          MONTHS.forEach(function (m, mi) { yrs.forEach(function (y) { line.push({ v: r.v[y][mi], z: XL_MONEY }); }); });
          mrows.push(line);
        });
        else mrows.push(['Not loaded']);
        table(group, t.title, mrows, t.title, { head: 3, band: true });
        return;
      }
      if (t.type === 'ytdmonth') {
        var groups = dok ? ytdGroups(d) : [];
        var yh1 = t.groupBy.map(function () { return ''; }), yh2 = t.groupBy.map(function (g) { return g.label || g.column; });
        groups.forEach(function (g) { t.measures.forEach(function (m, j) { yh1.push(j ? '' : g.label); yh2.push(m.label); }); });
        var yrows = [[t.title + (dok ? ' (Jan - ' + monthYear(d.year, d.month) + ', ' + MONTHS[d.month - 1] + ' month to date)' : '')], [], yh1, yh2];
        if (dok) [d.grand].concat(d.rows).forEach(function (r) {
          yrows.push(r.keys.concat(groups.reduce(function (a, g) {
            return a.concat(t.measures.map(function (m) { return YTD_MEASURES[m.key].xl(g.get(r), g.all); }));
          }, [])));
        });
        else yrows.push(['Not loaded']);
        table(group, t.title, yrows, t.title, { head: 3, band: true });
        return;
      }
      if (t.type === 'r52') {
        var rrows = [[t.title + (dok ? ' (Rolling 52 Weeks: ' + r52PeriodText(d.period) + ')' : '')], [],
          t.groupBy.map(function (g) { return g.label || g.column; }).concat(['Rank R52', 'Purchases R52', 'Purchases Prior R52', 'R52 Dollars Change'],
            t.uniqueMembers ? ['Unique Members'] : [])];
        if (dok) d.rows.forEach(function (r) {
          rrows.push(r.keys.concat([r.rank, { v: r.r52, z: XL_MONEY }, { v: r.prior, z: XL_MONEY }, { v: r.r52 - r.prior, z: XL_MONEY }],
            t.uniqueMembers ? [{ v: r.members, z: XL_INT }] : []));
        });
        else rrows.push(['Not loaded']);
        table(group, t.title, rrows, 'R52 ' + t.title);
        return;
      }
      var rows = [[t.title + (dok ? ' (Jan - ' + monthYear(d.period.year, d.period.month) + ' vs. Jan - ' + monthYear(d.period.year - 1, d.period.month) + '; Last Year = ' + (d.period.year - 1) + ')' : '')], [],
        t.groupBy.map(function (g) { return g.label || g.column; }).concat(['Rank', 'Purchases YTD Last Month', 'Purchases LYTD Last Month', 'YTD Change $', 'YTD Change %'],
          t.uniqueMembers ? ['Unique Members'] : [], ['Purchases Last Year', 'YTD vs LY Change $', 'YTD vs LY Change %'])];
      if (dok) d.rows.forEach(function (r) {
        rows.push(r.keys.concat([r.rank, { v: r.ytd, z: XL_MONEY }, { v: r.lytd, z: XL_MONEY }, { v: r.ytd - r.lytd, z: XL_MONEY }, { v: r.lytd ? (r.ytd - r.lytd) / r.lytd : null, z: XL_PCT }],
          t.uniqueMembers ? [{ v: r.members, z: XL_INT }] : [],
          [{ v: r.ly, z: XL_MONEY }, { v: r.ytd - r.ly, z: XL_MONEY }, { v: r.ly ? (r.ytd - r.ly) / r.ly : null, z: XL_PCT }]));
      });
      else rows.push(['Not loaded']);
      table(group, t.title, rows, t.title);
    });
  });

  (view.slots || []).forEach(function (s, n) {
    var group = slotTitle(s), variance = slotMode[n] === 'variance';
    if (s.path) {
      var pp = s.path, plv = pathLevel(s, n);
      var pcell = function (lv, r, i, total) {
        var T = lv.text.length;
        if (i < T) {
          if (total) return '';
          if (lv.d.detail) { var raw = r.v[i], c0 = lv.L.detail[i]; return typeof raw === 'number' ? (c0.fmt === 'money' ? { v: raw, z: '$#,##0.00' } : raw) : r.t[i]; }
          return r.t[i];
        }
        var c = lv.cols[i - T], v = total && c.noTotal ? null : c.value(total ? lv.d.total : r.s);
        return { v: v === null || v === undefined || isNaN(v) ? null : v, z: c.fmt === 'pct' ? XL_PCT : c.fmt === 'money' ? '$#,##0.00' : XL_INT };
      };
      var ptable = function (lv, title) {
        if (lv.L.todo) { notLoaded(group, title, 'table', 'Not set up yet'); return; }
        if (!ok(lv.d)) { notLoaded(group, title, 'table', 'Not loaded yet'); return; }
        var labels = lv.text.concat(lv.cols.map(function (c) { return c.label; }));
        var prow = [[title], [], lv.order.map(function (i) { return labels[i]; })];
        if (!lv.d.detail) prow.push(lv.order.map(function (i, pos) { return pos === 0 ? 'Grand Total' : pcell(lv, null, i, true); }));
        pathRows(s, lv).forEach(function (r) { prow.push(lv.order.map(function (i) { return pcell(lv, r, i); })); });
        table(group, title, prow, lv.L.sheet || pp.sheet);
      };
      var ppicks = pathPicks(s);
      if (plv.at > 0) {
        var l0 = pp.levels[0], c0s = pathColumns(pp, l0), t0 = l0.group.map(function (g) { return g.label; });
        ptable({ at: 0, L: l0, d: slotData[n + '-p0'], text: t0, cols: c0s, order: l0.order || t0.concat(c0s).map(function (x, i) { return i; }),
          sort: drillSort[n + '-0'] || l0.sort || { col: 0, dir: 1 } }, group);
      }
      ptable(plv, plv.at ? group + ' - ' + ppicks.map(function (x) { return x.value; }).join(' > ') + ' (' + plv.L.name + ')' : group);
      return;
    }
    if (s.drill) {
      var dd = slotData[n + '-drill'], dr = s.drill, DL = dr.levels.length;
      if (!ok(dd)) { notLoaded(group, group, 'table', 'Not loaded yet'); return; }
      var dm = drillMonths(), dv = function (m) { return dm.map(function (i) { return { v: m[i], z: XL_MONEY }; }).concat([{ v: drillSum(m, dm), z: XL_MONEY }]); };
      var blanks = function (k) { var a = []; for (var i = 0; i < k; i++) a.push(''); return a; };
      var drows = [[group], [], blanks(DL - 1).concat(['Month Name'], dm.map(function (i) { return CAL_MONTHS[i]; }), ['']),
        dr.levels.map(function (l) { return l.label; }).concat(dm.map(function () { return dr.valueLabel; }), [dr.totalLabel.toUpperCase()])];
      var walk = function (g) {
        drows.push(blanks(g.depth).concat([g.name], blanks(DL - g.depth - 1), dv(g.m)));
        g.kids.forEach(walk);
      };
      dd.rows.forEach(walk);
      drows.push(['Total'].concat(blanks(DL - 1), dv(MONTH_VALUES.map(function (v, i) { return dd.rows.reduce(function (t, g) { return t + g.m[i]; }, 0); }))));
      table(group, group, drows, dr.sheet);
      return;
    }
    if (s.bva) {
      var bd = slotData[n + '-bva'];
      if (!ok(bd)) { notLoaded(group, group, 'table', 'Not loaded yet'); return; }
      var sh = bvaShown(bd), cols = sh.months.concat([sh.total]);
      var brows = [[group + ' (' + bd.year + ' vs. ' + (bd.year - 1) + ')'], [], ['Month Name'].concat(sh.months.map(function (m) { return CAL_MONTHS[m.m - 1]; }), ['Grand Total'])];
      bvaRows(bd.year).forEach(function (g) {
        g[1].forEach(function (row) {
          brows.push([row[0]].concat(cols.map(function (m) {
            var v = m[row[1]];
            return { v: v === null || isNaN(v) ? null : v, z: row[2] === '%' ? XL_PCT : XL_MONEY };
          })));
        });
      });
      table(group, group, brows, 'Budget vs Actual');
      var cp = bvaChartPart(s, bvaMode[n] || 'rev'), cs = comboSeries(cp, bd);
      chart(group, cp.combo.axis + ' by month', {
        type: 'combo', catLabel: 'Month', format: (bvaMode[n] || 'rev') === 'pct' ? 'pct' : 'money', lineFormat: (bvaMode[n] || 'rev') === 'pct' ? 'pct' : 'money',
        categories: sh.months.map(function (m) { return MONTHS[m.m - 1]; }),
        bars: cs.filter(function (x) { return x.type === 'bar'; }).map(function (x) { return { name: x.label, color: xpHex(x.color), values: sh.months.map(function (m) { return m[x.key]; }) }; }),
        lines: cs.filter(function (x) { return x.type === 'line'; }).map(function (x) { return { name: x.label, color: xpHex(x.color), values: sh.months.map(function (m) { return m[x.key]; }) }; })
      });
      return;
    }
    (s.cards || []).forEach(function (c, i) {
      var kd = slotData[n + '-c-' + i];
      if (!c.value) return;
      kpi(group, c.title, ok(kd) ? { text: kd.value === null || kd.value === undefined ? '—' : c.format === 'pct' ? ratioPct(kd.value) : count(kd.value) } : null);
    });
    var statusTable = function (g, title, sp, key) {
      var sd = slotData[key], sz = function (c) { return c.fmt === 'risk' ? XL_PCT : XL_INT; };
      var srows = [[title + (sp.subtitle ? ': ' + sp.subtitle : '')], [], [sp.group].concat(sp.columns.map(function (c) { return c.label; }))];
      if (ok(sd)) {
        statusRows(sp, sd, key).forEach(function (r) {
          srows.push([r.name === null || r.name === '' ? '(Blank)' : r.name].concat(sp.columns.map(function (c, j) { return { v: r.vals[j], z: sz(c) }; })));
        });
        srows.push([sp.totalLabel || 'Total'].concat(sp.columns.map(function (c, j) { return { v: sd.total[j] === undefined ? null : sd.total[j], z: sz(c) }; })));
      } else srows.push(['Not loaded']);
      table(g, title, srows, sp.sheet || title);
    };
    var listTable = function (g, ls, ld, id, why) {
      var lrows = [[ls.title || ls.sheet], ls.rank ? ['Ranked by: ' + rankSummary(ls, id)] : [], ls.columns.map(function (c) { return c.label; })];
      if (ls.rank && ok(ld)) applyRanks(ls, ld, id);
      if (ok(ld)) listRows(ls, ld, id).forEach(function (r) {
        lrows.push(ls.columns.map(function (c) {
          if (c.todo) return '';
          if (ld.missing.indexOf(listKey(c)) !== -1) return 'Not in dataset';
          var v = listRaw(c, r);
          if (v === null || v === '' || isNaN(Number(v))) return listText(c, r);
          if (c.fmt === 'money') return { v: Number(v), z: XL_MONEY };
          if (c.fmt === 'pct') return { v: Number(v), z: '0.0"%"' };
          return c.fmt === 'count' ? { v: Number(v), z: Number(v) % 1 ? '#,##0.0' : XL_INT } : listText(c, r);
        }));
      });
      else lrows.push(['Not loaded']);
      var tint = function (c, k) { return c.tint && XP_TINTS[c.tint] ? XP_TINTS[c.tint][k] : null; };
      table(g, ls.title || ls.sheet, lrows, ls.sheet || ls.title, {
        fills: ls.columns.map(function (c) { return tint(c, 0); }),
        headFills: ls.columns.map(function (c) { return tint(c, 1); }),
        headColors: ls.columns.map(function (c) { return c.tint ? '14284B' : null; }),
        styles: ls.columns.map(function (c) {
          if (c.pills) return function (v) { return v === null || v === undefined ? null : xpPill(c.pills[String(v)]); };
          if (c.fmt === 'expiry') return function (v) { var t = String(v || ''); return xpPill(/^Expired/.test(t) ? 'bad' : /^Needs Action/.test(t) ? 'warn' : /^Current/.test(t) ? 'good' : ''); };
          return c.negRed || c.fmt === 'count' || c.fmt === 'money' || c.fmt === 'pct' ? xpNegRed : null;
        })
      }, why);
    };
    (s.panels || []).forEach(function (p, i) {
      var key = n + '-p-' + i, pd = slotData[key];
      if (p.status) statusTable(group, p.title, p.status, key);
      if (p.list) listTable(group, p.list, pd, key);
      if (p.card) {
        var fmt = formatter(p.card);
        kpi(group, p.title, ok(pd) ? { text: pd.target ? (pd.actual / pd.target * 100).toFixed(1) + '%' : '—',
          compare: fmt(pd.actual) + ' ' + p.card.actual.label.toLowerCase() + ' of ' + fmt(pd.target) + ' ' + p.card.target.label.toLowerCase(),
          change: pd.target ? { up: pd.actual >= pd.target, text: (pd.actual >= pd.target ? 'Ahead of ' : 'Behind ') + 'forecast by ' + fmt(Math.abs(pd.actual - pd.target)) } : null,
          period: dayLabel(pd.start) + ' – ' + dayLabel(pd.end, true) } : null, pd === 'none' ? 'No data for this period' : '');
      }
      if (p.fchart) chart(group, p.title, ok(pd) ? {
        type: 'bar', catLabel: 'Month', format: 'count', sub: 'By month, ' + pd.year,
        categories: pd.months.map(function (m) { return MONTHS[m.m - 1]; }),
        bars: FC_SERIES.map(function (fs) { return { name: fs.label, color: xpHex(fs.color), values: pd.months.map(function (m) { return m[fs.key]; }) }; })
      } : null);
      if (p.donut) chart(group, p.title, ok(pd) && pd.rows.length ? {
        type: 'doughnut', catLabel: p.donut.group, format: 'count', sub: pd.total.toLocaleString('en-US') + ' total',
        categories: pd.rows.map(function (r) { return r.name === '' || r.name === null ? '(Blank)' : String(r.name); }),
        bars: [{ name: 'Count', values: pd.rows.map(function (r) { return r.v; }), colors: pd.rows.map(function (r) { return xpHex(r.color); }) }]
      } : null);
    });
    if (s.list && s.list.columns) {
      var waiting = s.needsFilter && !filterInUse(s.needsFilter);
      listTable(group, s.list, slotData[n + '-l'], n, waiting ? 'Pick a ' + s.needsFilter + ' in the filters first' : '');
    }
    (s.moreLists || []).forEach(function (m, j) { if (m.columns) listTable(group, m, slotData[n + '-l-' + j], n + '-l-' + j); });

    (slotTabs(s) || []).forEach(function (tab, i) {
      var tg = group + ' · ' + tab.title;
      if (tab.status) { statusTable(tg, tab.title, tab.status, n + '-' + i); return; }
      if (tab.list) { listTable(tg, tab.list, slotData[n + '-' + i], n + '-' + i); return; }
      (tab.tables || []).forEach(function (t, j) {
        var td = slotData[n + '-' + i + '-' + j];
        if (!(t.spec || t.grid)) return;
        if (isHidden(tableHideKey(s, tab, t))) { notLoaded(tg, t.title, 'table', 'Hidden on the page: show it there to export it'); return; }
        if (!ok(td)) { notLoaded(tg, t.title, 'table', 'Not loaded yet'); return; }
        if (t.grid) {
          var g = t.grid, hasSplit = g.columns.some(function (c) { return c.agg === 'split'; });
          var grows = [[t.title + ' (' + g.from + ' – ' + g.to + ', by month; the ' + g.noun + ' chosen on screen)'], [],
            [g.group].concat(g.columns.map(function (c) { return c.label; }), ['Year', 'Month'], MG_METRICS.map(function (m) { return m.label; }))];
          td.rows.forEach(function (o) {
            (hasSplit ? Object.keys(o.splits).sort() : [null]).forEach(function (sv) {
              var cells = sv === null ? o.cells : o.splits[sv];
              td.years.forEach(function (y) {
                (cells[y] || []).forEach(function (c, mi) {
                  if (!c) return;
                  grows.push([o.g].concat(g.columns.map(function (gc) { return gc.agg === 'split' ? sv : o[gc.key]; }), [y, MONTHS[mi]], MG_METRICS.map(function (m) {
                    return { v: mgValue(c, m.key), z: m.fmt === 'money' ? XL_MONEY : m.fmt === 'count' ? XL_INT : XL_PCT };
                  })));
                });
              });
            });
          });
          table(tg, t.title, grows, g.sheet || t.title);
          return;
        }
        var cols = invoiceColumns(t.spec), grouped = cols.some(function (c) { return c.group; });
        var rows = [[t.title + (variance ? ' (change columns: Metric Variance)' : ' (change columns: Percent Change)')],
          [invoicePeriodText(t.spec, td)], []]
          .concat(grouped ? [cols.map(function (c, ci) { return c.group && (ci === 0 || cols[ci - 1].group !== c.group) ? INVOICE_GROUPS[c.group] : ''; })] : [],
            [cols.map(function (c) { return c.label; })]);
        td.rows.forEach(function (r) {
          rows.push(cols.map(function (c) {
            if (c.fmt === 'toggle') return variance ? { v: r[c.v], z: c.vf === 'dollars' ? XL_MONEY : XL_INT } : { v: r[c.pct], z: XL_PCT };
            var v = r[c.key];
            if (c.fmt === 'text' || c.fmt === 'rank') return v;
            if (c.fmt === 'money') return { v: v, z: XL_MONEY };
            if (c.fmt === 'count') return { v: v, z: XL_INT };
            if (c.fmt === 'pts') return { v: v, z: '0.00' };
            return { v: v, z: XL_PCT };
          }));
        });
        var gf = function (c, k) { return c.group && XP_INVOICE_FILLS[c.group] ? XP_INVOICE_FILLS[c.group][k] : null; };
        table(tg, t.title, rows, t.spec.sheet || t.title, { head: grouped ? 4 : 3, band: grouped,
          fills: cols.map(function (c) { return gf(c, 0); }), headFills: cols.map(function (c) { return gf(c, 1); }) });
      });
      if (tab.perf) {
        tab.perf.views.forEach(function (pvw, v) {
          var pkey = n + '-' + i + '-' + v, pd = slotData[pkey];
          var name = pvw.title;
          if (!ok(pd)) { notLoaded(tg, name, 'table', 'Not loaded: pick ' + pvw.label + ' in View by on the page first'); return; }
          var pm = pd.spans.map(function (x, k) { return k; });
          var pcols = tab.perf.only ? [['Forecast Units', 'fu']] : [['Invoiced', 'inv'], ['Forecasted', 'fc'], ['Variance', 'units'], ['Variance %', 'pct']];
          var band = ['', ''].slice(0, pvw.name ? 2 : 1).concat(['']), phead = [pvw.groupLabel || pvw.group].concat(pvw.name ? [pvw.nameLabel || pvw.name] : [], ['Order Class']);
          var fills = phead.map(function () { return null; });
          pm.concat(-1).forEach(function (mm) {
            var span = mm === -1 ? tab.perf.totalLabel || 'YTD Total' : MONTHS[pd.spans[mm].m] + ' ' + pd.spans[mm].y;
            pcols.forEach(function (x, k) {
              band.push(pcols.length > 1 && !k ? span : '');
              phead.push(pcols.length > 1 ? x[0] : span);
              fills.push(mm === -1 ? 'F1F6F8' : null);
            });
          });
          var prows = [[name], [], pcols.length > 1 ? band : [], phead];
          var line = function (o, oc, mo) {
            var r = [o.id].concat(pvw.name ? [o.name] : [], [oc]);
            pm.concat(-1).forEach(function (mm) {
              var c = perfSums(mo, mm);
              pcols.forEach(function (x) {
                r.push(x[1] === 'pct' ? { v: perfVariance(c, 'pct'), z: '0.00"%"' } : { v: x[1] === 'units' ? perfVariance(c, 'units') : c[x[1]], z: XL_INT });
              });
            });
            return r;
          };
          perfRows(pvw, pd, pkey, perfShowOf(n + '-' + i)).forEach(function (o) {
            var cls = Object.keys(o.classes).sort();
            prows.push(line(o, cls.length > 1 ? 'All' : cls[0] || '', o.months));
            if (cls.length > 1) cls.forEach(function (oc) { prows.push(line(o, oc, o.classes[oc])); });
          });
          table(tg, name, prows, pvw.sheet, { head: 3, band: pcols.length > 1, fills: fills });
        });
        return;
      }
      if (!tab.movement) return;
      var md = slotData[n + '-' + i], mcols = movementColumns(tab.movement);
      var mp = ok(md) ? md.period : null;
      var mperiod = !mp ? '' : mp.range ? 'YTD = ' + rangeText(mp.range) + ', LYTD = ' + rangeText(mp.priorRange) + ' (date range)'
        : 'YTD = Jan – ' + monthYear(mp.year, mp.month) + ', LYTD = Jan – ' + monthYear(mp.year - 1, mp.month) + ' (through last complete month)';
      var mrows = [[tab.title + (variance ? ' (change columns: Metric Variance)' : ' (change columns: Percent Change)')], [mperiod], mcols.map(function (c) { return c.label; })];
      if (ok(md)) md.rows.forEach(function (r) {
        mrows.push(mcols.map(function (c) {
          if (c.varKey && variance) c = { key: c.varKey, fmt: c.varFmt };
          var v = r[c.key];
          if (c.fmt === 'move') return v || null;
          if (c.fmt === 'text' || c.fmt === 'rank') return v;
          if (c.fmt === 'money') return { v: v, z: XL_MONEY };
          if (c.fmt === 'count') return { v: v, z: XL_INT };
          if (c.fmt === 'bps') return { v: v, z: '0.00' };
          return { v: v, z: XL_PCT };
        }));
      });
      else mrows.push(['Not loaded']);
      table(tg, tab.title, mrows, tab.movement.sheet);
    });
  });

  (view.rows || []).forEach(function (row, n) {
    var group = row.title || 'Row ' + (n + 1);
    if (row.sub) {
      var jt = row.joinTitle || (view.rows[n - 1] || {}).joinTitle;
      if (jt) group = jt + ' - ' + group;
    }
    if (row.cards) {
      row.cards.forEach(function (c, i) {
        if (!c.measure || c.todo) return;
        var d = (jamesData[n] || [])[i];
        kpi(group, c.title, ok(d) ? { text: jamesCell(c.measure, d.value), period: jamesPeriodText({ columns: [c.measure] }, d.period) } : null);
      });
      return;
    }
    jamesTables(row).forEach(function (t, i) {
      if (!t) return;
      var d = (jamesData[n] || [])[i], dok = ok(d);
      if (t.combo) {
        var cs = dok ? comboSeries(t, d) : [];
        chart(group, t.title, dok ? {
          type: 'combo', catLabel: 'Month', format: 'money', lineFormat: 'money', categories: MONTHS.slice(),
          bars: cs.filter(function (s) { return s.type === 'bar'; }).map(function (s) { return { name: s.label, color: xpHex(s.color), values: d.months.map(function (m) { return m[s.key]; }) }; }),
          lines: cs.filter(function (s) { return s.type === 'line'; }).map(function (s) { return { name: s.label, color: xpHex(s.color), values: d.months.map(function (m) { return m[s.key]; }) }; })
        } : null);
        return;
      }
      if (t.gauge) {
        kpi(group, t.title, dok ? { text: money(d.actual) + ' of ' + money(d.budget) + ' budget (' + (d.budget ? (d.actual / d.budget * 100).toFixed(1) + '%' : '—') + ')' +
          (d.left ? '; ' + money(d.left) + ' to reach budget' : '; ahead by ' + money(d.actual - d.budget)),
          period: 'Jan 1 – ' + dayLabel(toDay(d.today), true) } : null);
        return;
      }
      if (t.stack) {
        t.stack.forEach(function (c, j) {
          if (!c.measure || c.todo) return;
          var cd = Array.isArray(d) ? d[j] : null;
          kpi(group, c.title, ok(cd) ? { text: jamesCell(c.measure, cd.value), period: jamesCardPeriod(c, cd) } : null);
        });
        return;
      }
      if (t.chart) {
        chart(group, t.title, dok ? {
          type: 'line', catLabel: 'Month', format: t.chart.format === 'count' ? 'count' : 'money', categories: MONTHS.slice(),
          lines: d.years.map(function (y, k) { return { name: String(y), color: xpHex((YEAR_LINES[k] || YEAR_LINES[0]).color), values: d.v[y].slice() }; })
        } : null);
        return;
      }
      if (t.measure) {
        kpi(group, t.title, dok ? { text: jamesCell(t.measure, d.value), period: jamesPeriodText({ columns: [t.measure] }, d.period) } : null);
        return;
      }
      var name = row.tabs ? row.tabs[i].title : row.parts ? row.parts[i].title : row.title;
      var jp = dok ? d.picks : jamesDrill[n + '-' + i], JL = jamesLevel(t, jp), tt = jamesAt(t, jp);
      var path = t.drill && jp && jp.length ? ' – ' + jp.map(function (x) { return x.value; }).join(' › ') + ' – by ' + JL.name : t.drill ? ' – by ' + JL.name : '';
      var shown = jamesShown(tt);
      var fmtPct = t.negativeRed ? XL_PCT + ';[Red]-' + XL_PCT : XL_PCT, fmtMoney = t.negativeRed ? XL_MONEY + ';[Red]-' + XL_MONEY : XL_MONEY;
      var xl = function (vals) {
        return shown.map(function (j) { var v = vals[j]; return { v: v === null || isNaN(v) ? null : v, z: tt.columns[j].format === 'pct' ? fmtPct : fmtMoney }; });
      };
      var flagText = t.budgetFlag === 'prorated' ? ' Margin budget columns are PRORATED to the days so far; the sales budget column is not (budget lines dated ' + (t.period === 'ytd' ? 'Jan 1 through today' : 'the 1st through yesterday') + ').' : t.budgetFlag === 'total' ? ' Budget columns are the TOTAL (whole ' + (t.period === 'ytd' ? 'year' : 'month') + ') budget, not prorated.' : '';
      var jrows = [[name + path + (dok ? ' (' + jamesPeriodText(tt, d.period) + ')' : '') + flagText], [],
        JL.group.map(function (g) { return g.label || g.column; }).concat(shown.map(function (j) { var mk = jamesMarkText(tt.columns[j], jamesColMark(tt, tt.columns[j])); return tt.columns[j].label + (mk ? ' (' + mk + ')' : ''); }))];
      if (dok) {
        var total = [['Grand Total'].concat(JL.group.slice(1).map(function () { return ''; }), xl(d.total))];
        var body = d.rows.map(function (r) {
          if (t.drill) return r.keys.concat(xl(r.vals));
          var day = t.groupBy.date ? toDay(r.key) : null;
          return [day ? isoDay(day) : r.key].concat(xl(r.vals));
        });
        jrows = jrows.concat(t.total === 'bottom' ? body.concat(total) : total.concat(body));
      } else jrows.push(['Not loaded']);
      table(group, name, jrows, 'Row ' + (n + 1) + ' ' + name);
    });
  });

  if (view.calendar) {
    var oc = view.calendar, od = calData;
    var orows = [[oc.title],
      ['Open Sales = SUM(CASE WHEN Line Type = \'Open order\' THEN Sales Dollars ELSE 0 END), by ' + oc.monthColumn +
        (calYear ? ' (' + calYear + ' only, by YEAR of ' + oc.yearColumn + ')' : ' (all years together)') +
        '; Document Status = Confirmation, Parent Member Name not blank'], [],
      [oc.group].concat(CAL_MONTHS, ['Open Sales Total'])];
    var xm = function (v) { return { v: v, z: XL_MONEY }; };
    if (ok(od)) {
      od.rows.forEach(function (r) { orows.push([calName(r.name)].concat(r.months.map(xm), [xm(r.total)])); });
      var colSums = MONTHS.map(function (m, i) { return od.rows.reduce(function (s2, r) { return s2 + r.months[i]; }, 0); });
      orows.push(['Grand Total'].concat(colSums.map(xm), [xm(colSums.reduce(function (s2, v) { return s2 + v; }, 0))]));
    } else orows.push(['Not loaded']);
    table(oc.title, oc.title, orows, oc.sheet, { head: 3 });
  }
  return items;
}

function xpFilters(full) {
  var view = currentView(), out = [];
  if (view.filters === false && !view.calendar) return out;
  var one = function (label, sel) {
    if (!sel || !sel.length) return;
    out.push({ label: label, value: full || sel.length <= 8 ? sel.join(', ') : sel.slice(0, 8).join(', ') + ' and ' + (sel.length - 8) + ' more' });
  };
  if (view.filters !== false) FILTERS.forEach(function (f, n) {
    var sel = state.filters[f.column], opts = filterOptions[n] || [];
    if (sel && sel.length && !(opts.length && sel.length >= opts.length)) one(f.label, f.type === 'months' ? monthNames(sel) : sel);
  });
  if (view.tabs) TAB_FILTERS.forEach(function (f) { one(CENTRAL_TABS[f.tab].title + ': ' + f.label, state.filters[f.column]); });
  if (view.calendar && calYear) out.push({ label: 'Year', value: String(calYear) });
  var dr = pageRange(), drc = rangeConfig();
  if (dr) out.push({ label: 'Date range', value: rangeText(dr) + (drc.compare ? ' (compared with ' + rangeText(priorRange(dr)) + ')' : ' (' + drc.column + ')') });
  return out;
}
function xpSettings() {
  var out = [], seen = {};
  (currentView().slots || []).forEach(function (s) {
    (s.toggles || []).forEach(function (t) {
      if (seen[t.key]) return;
      seen[t.key] = true;
      out.push(t.label + ': ' + toggleValue(t));
    });
  });
  return out;
}

var XP_FORMAT_KEY = 'commercialization-export-format';
var XP_KINDS = { table: 'Table', chart: 'Chart', kpi: 'KPI card' };
var xp = null;
var xpPicks = {};
function xpFormatSaved() {
  var v = null;
  try { v = localStorage.getItem(XP_FORMAT_KEY); } catch (e) {  }
  return v === 'csv' || v === 'pptx' ? v : 'xlsx';
}
function xpEligible(item, format) { return item.loaded && (format !== 'pptx' || item.kind !== 'table'); }
function xpColsOn(item) {
  var off = (xp.cols[item.id] || {});
  return item.table.columns.map(function (c, ci) { return ci; }).filter(function (ci) { return !off[ci]; });
}
function xpOpen() {
  var btn = document.getElementById('reportExport');
  var title = REPORTS[state.page].title, items = xpCollect(), last = xpPicks[title];
  xp = { items: items, title: title, format: xpFormatSaved(), picked: {}, cols: last ? last.cols : {}, open: {} };
  items.forEach(function (it) { if (it.loaded && (!last || last.picked[it.id] !== false)) xp.picked[it.id] = true; });
  var box = document.getElementById('xp');
  if (!box) {
    box = document.createElement('div');
    box.id = 'xp';
    box.className = 'xp';
    document.body.appendChild(box);
    xpWire(box);
  }
  box.hidden = false;
  document.body.classList.add('is-locked');
  xpDraw();
  var first = box.querySelector('.xp__fmt input:checked');
  if (first) first.focus();
  xp.returnTo = btn;
}
function xpClose() {
  var box = document.getElementById('xp');
  if (!box || box.hidden) return;
  var picked = {};
  xp.items.forEach(function (it) { picked[it.id] = !!xp.picked[it.id]; });
  xpPicks[xp.title] = { picked: picked, cols: xp.cols };
  box.hidden = true;
  document.body.classList.remove('is-locked');
  if (xp.returnTo) xp.returnTo.focus();
}
function xpFilterNote() {
  var view = currentView(), f = xpFilters(false), settings = xpSettings();
  var where = { xlsx: 'They are listed at the top of every sheet and on the About sheet.',
    csv: 'CSV files hold the filtered rows only; the filter list is not written into them.',
    pptx: 'They are listed on the title slide and at the bottom of every slide.' }[xp.format];
  var html;
  if (!f.length) html = '<p class="xp__ftitle">' + (view.filters === false && !view.calendar ? 'This report has no filters.' : 'No filters are set.') +
    '</p><p>The export includes all of the report\'s data.</p>';
  else html = '<p class="xp__ftitle">Your filters go with the export</p>' +
    '<p>Everything you export shows only the data these filters allow. ' + esc(where) + '</p>' +
    '<ul class="xp__chips">' + f.map(function (x) { return '<li><strong>' + esc(x.label) + ':</strong> ' + esc(x.value) + '</li>'; }).join('') + '</ul>';
  if (settings.length) html += '<p class="xp__settings">Settings used: ' + settings.map(esc).join(' · ') + '</p>';
  return '<div class="xp__filters' + (f.length ? ' is-on' : '') + '" role="note">' + html + '</div>';
}
function xpDraw() {
  var box = document.getElementById('xp'), fmt = xp.format;
  var fmts = [
    { v: 'xlsx', label: 'Excel', sub: 'A tab per item, named in full words. A filter on every column, sized to fit, long text wrapped, charts included' },
    { v: 'csv', label: 'CSV', sub: 'Plain values for other tools; a .zip when you pick more than one' },
    { v: 'pptx', label: 'PowerPoint', sub: 'Charts and KPI cards only, as editable slides' }
  ];
  var groups = [], byGroup = {};
  xp.items.forEach(function (it) {
    if (!byGroup[it.group]) { byGroup[it.group] = []; groups.push(it.group); }
    byGroup[it.group].push(it);
  });
  var list = groups.map(function (g) {
    return '<section class="xp__group"><h3 class="xp__gtitle">' + esc(g) + '</h3>' + byGroup[g].map(function (it) {
      var can = xpEligible(it, fmt), on = can && !!xp.picked[it.id], id = 'xpi-' + xp.items.indexOf(it);
      var why = !it.loaded ? it.why : !can ? 'Tables can\'t go in PowerPoint. Choose Excel or CSV for tables.' : '';
      var cols = '';
      if (it.kind === 'table' && it.loaded) {
        var colsOn = xpColsOn(it), open = !!xp.open[it.id] && can;
        cols = '<button type="button" class="xp__colbtn" data-xp-cols="' + esc(it.id) + '" aria-expanded="' + open + '"' + (can ? '' : ' disabled') + '>' +
            'Columns <span>' + colsOn.length + ' of ' + it.table.columns.length + '</span>' + CHEVRON + '</button>' +
          (open ? '<div class="xp__cols"><div class="xp__colacts"><button type="button" class="linkbtn" data-xp-colall="' + esc(it.id) + '">Select all</button>' +
              '<button type="button" class="linkbtn" data-xp-colnone="' + esc(it.id) + '">Clear</button></div>' +
            '<div class="xp__colgrid">' + it.table.columns.map(function (c, ci) {
              return '<label><input type="checkbox" data-xp-col="' + esc(it.id) + '" data-ci="' + ci + '"' + (colsOn.indexOf(ci) !== -1 ? ' checked' : '') + '><span>' + esc(c.label) + '</span></label>';
            }).join('') + '</div></div>' : '');
      }
      return '<div class="xp__item' + (can ? '' : ' is-off') + '">' +
        '<div class="xp__line"><label class="xp__pick" for="' + id + '"><input type="checkbox" id="' + id + '" data-xp-item="' + esc(it.id) + '"' + (on ? ' checked' : '') + (can ? '' : ' disabled') + '>' +
          '<span class="xp__kind xp__kind--' + it.kind + '">' + XP_KINDS[it.kind] + '</span><span class="xp__name">' + esc(it.title) + '</span></label>' + cols + '</div>' +
        (why ? '<p class="xp__why">' + esc(why) + '</p>' : '') + '</div>';
    }).join('') + '</section>';
  }).join('');
  var sel = xp.items.filter(function (it) { return xpEligible(it, fmt) && xp.picked[it.id]; });
  var noCols = sel.filter(function (it) { return it.kind === 'table' && !xpColsOn(it).length; });
  var n = { table: 0, chart: 0, kpi: 0 };
  sel.forEach(function (it) { n[it.kind]++; });
  var parts = [['table', 'table'], ['chart', 'chart'], ['kpi', 'KPI card']].filter(function (k) { return n[k[0]]; })
    .map(function (k) { return n[k[0]] + ' ' + k[1] + (n[k[0]] === 1 ? '' : 's'); });
  var status = !sel.length ? 'Pick at least one item to export.' : noCols.length ? 'Pick at least one column for ' + noCols[0].title + '.' : parts.join(', ') + ' selected';
  box.innerHTML = '<div class="xp__box" role="dialog" aria-modal="true" aria-labelledby="xpTitle">' +
    '<header class="xp__head"><div><h2 id="xpTitle">Export</h2><p>' + esc(xp.title) + '</p></div>' +
      '<button type="button" class="iconbtn" data-xp="close" aria-label="Close export"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>' +
    '<div class="xp__body">' +
      xpFilterNote() +
      '<fieldset class="xp__fmt"><legend>File type</legend>' + fmts.map(function (f) {
        return '<label class="xp__fmtopt' + (f.v === fmt ? ' is-on' : '') + '"><input type="radio" name="xp-format" value="' + f.v + '"' + (f.v === fmt ? ' checked' : '') + '>' +
          '<span class="xp__fmtname">' + f.label + '</span><span class="xp__fmtsub">' + f.sub + '</span></label>';
      }).join('') + '</fieldset>' +
      '<div class="xp__tools"><span class="xp__ttitle">What to export</span>' +
        '<button type="button" class="linkbtn" data-xp="all">Select all</button><button type="button" class="linkbtn" data-xp="none">Clear</button></div>' +
      '<div class="xp__list">' + (list || '<p class="kpicard__msg">Nothing on this report can be exported yet.</p>') + '</div>' +
    '</div>' +
    '<footer class="xp__foot"><p class="xp__status' + (!sel.length || noCols.length ? ' is-warn' : '') + '" aria-live="polite">' + esc(status) + '</p>' +
      '<button type="button" class="btn btn--ghost" data-xp="close">Cancel</button>' +
      '<button type="button" class="btn btn--primary" data-xp="go"' + (!sel.length || noCols.length ? ' disabled' : '') + '>' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>Download</button></footer>' +
  '</div>';
}
function xpRedraw(focusSel) {
  var box = document.getElementById('xp'), list = box.querySelector('.xp__list'), top = list ? list.scrollTop : 0;
  xpDraw();
  list = box.querySelector('.xp__list');
  if (list) list.scrollTop = top;
  var again = focusSel && box.querySelector(focusSel);
  if (again) again.focus();
}
function xpAttr(v) { return String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"'); }
function xpWire(box) {
  box.addEventListener('click', function (e) {
    if (e.target === box) { xpClose(); return; }
    var a = e.target.closest('[data-xp]'), c = e.target.closest('[data-xp-cols]'), all = e.target.closest('[data-xp-colall]'), none = e.target.closest('[data-xp-colnone]');
    if (a) {
      var act = a.getAttribute('data-xp');
      if (act === 'close') { xpClose(); return; }
      if (act === 'go') { xpDownload(); return; }
      xp.items.forEach(function (it) { if (xpEligible(it, xp.format)) { if (act === 'all') xp.picked[it.id] = true; else delete xp.picked[it.id]; } });
      xpRedraw('[data-xp="' + act + '"]');
      return;
    }
    if (c) { var id = c.getAttribute('data-xp-cols'); xp.open[id] = !xp.open[id]; xpRedraw('[data-xp-cols="' + xpAttr(id) + '"]'); return; }
    if (all || none) {
      var cid = (all || none).getAttribute(all ? 'data-xp-colall' : 'data-xp-colnone'), it = xp.items.filter(function (x) { return x.id === cid; })[0];
      xp.cols[cid] = {};
      if (none) it.table.columns.forEach(function (col, ci) { xp.cols[cid][ci] = true; });
      xpRedraw(all ? '[data-xp-colall="' + xpAttr(cid) + '"]' : '[data-xp-colnone="' + xpAttr(cid) + '"]');
    }
  });
  box.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'xp-format') {
      xp.format = t.value;
      try { localStorage.setItem(XP_FORMAT_KEY, t.value); } catch (err) {  }
      xpRedraw('input[name="xp-format"][value="' + t.value + '"]');
      return;
    }
    if (t.hasAttribute('data-xp-item')) {
      var id = t.getAttribute('data-xp-item');
      if (t.checked) xp.picked[id] = true; else delete xp.picked[id];
      xpRedraw('[data-xp-item="' + xpAttr(id) + '"]');
      return;
    }
    if (t.hasAttribute('data-xp-col')) {
      var cid = t.getAttribute('data-xp-col'), ci = t.getAttribute('data-ci'), off = xp.cols[cid] = xp.cols[cid] || {};
      if (t.checked) delete off[ci]; else off[ci] = true;
      xpRedraw('[data-xp-col="' + xpAttr(cid) + '"][data-ci="' + ci + '"]');
    }
  });
  box.addEventListener('keydown', function (e) {
    e.stopPropagation();
    if (e.key === 'Escape') { xpClose(); return; }
    if (e.key !== 'Tab') return;
    var f = [].filter.call(box.querySelectorAll('button, input'), function (x) { return !x.disabled && x.offsetParent !== null; });
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });
}

function xpPicked(it) {
  var keep = xpColsOn(it), t = it.table;
  return { title: t.title, notes: t.notes, columns: keep.map(function (ci) { return t.columns[ci]; }),
    rows: t.rows.map(function (r) { return keep.map(function (ci) { return r[ci]; }); }) };
}
function xpFileName(title, ext) { return title.replace(/[^\w]+/g, '_').replace(/^_|_$/g, '') + '_' + new Date().toLocaleDateString('en-CA') + (ext ? '.' + ext : ''); }
function xpDownload() {
  var fmt = xp.format, title = xp.title;
  var sel = xp.items.filter(function (it) { return xpEligible(it, fmt) && xp.picked[it.id]; });
  if (!sel.length) return;
  var filters = xpFilters(true), settings = xpSettings();
  xpClose();
  var btn = document.getElementById('reportExport');
  btn.disabled = true;
  toast('Preparing your ' + { xlsx: 'Excel file', csv: 'CSV', pptx: 'PowerPoint' }[fmt] + '…');
  var run = fmt === 'pptx' ? xpPptx(sel, title, filters, settings) : fmt === 'csv' ? xpCsv(sel, title) : xpExcel(sel, title, filters, settings);
  Promise.resolve(run).then(function () { toast('Export downloaded'); }, function (err) {
    console.error('Export failed:', err);
    toast('Export failed: ' + (err && err.message ? err.message : 'unknown error'));
  }).then(function () { btn.disabled = false; });
}

function xpExcel(sel, title, filters, settings) {
  if (!window.AbcExcel) return Promise.reject(new Error('The Excel writer (abc-excel.js) did not load'));
  var sheets = [], kpis = sel.filter(function (it) { return it.kind === 'kpi'; }), charts = sel.filter(function (it) { return it.kind === 'chart'; });
  if (kpis.length) sheets.push({ name: 'KPI cards', title: title + ' · KPI cards', blocks: [{ title: 'KPI cards', columns: XP_KPI_COLUMNS, rows: kpis.map(xpKpiRow) }] });
  if (charts.length) {
    var blocks = [];
    charts.forEach(function (it) {
      var c = it.chart, xf = function (f) { return f === 'money' ? 'money' : f === 'pct' ? 'pct' : 'int'; };
      if (c.bars && c.bars.length) blocks.push({ title: it.title + (c.sub ? ' (' + c.sub + ')' : ''), chart: c.type === 'doughnut' ? 'bar' : 'column', format: xf(c.format),
        categoryLabel: c.catLabel, categories: c.categories, series: c.bars.map(function (s) { return { name: s.name, values: s.values.map(function (v) { return v === null || v === undefined ? null : v; }) }; }) });
      if (c.lines && c.lines.length) blocks.push({ title: it.title + (c.bars && c.bars.length ? ' · ' + c.lines.map(function (s) { return s.name; }).join(', ') : ''), chart: 'line', format: xf(c.lineFormat || c.format),
        decimals: (c.lineFormat || c.format) === 'pct' ? 1 : 0, categoryLabel: c.catLabel, categories: c.categories, series: c.lines.map(function (s) { return { name: s.name, values: s.values }; }) });
    });
    sheets.push({ name: 'Charts', title: title + ' · Charts', blocks: blocks });
  }
  sel.filter(function (it) { return it.kind === 'table'; }).forEach(function (it) {
    var t = xpPicked(it);
    sheets.push({ name: it.sheet, title: t.title || it.title, notes: t.notes, columns: t.columns, rows: t.rows });
  });
  return AbcExcel.download({ fileName: xpFileName(title), title: title, filters: filters, notes: settings, sheets: sheets });
}

function xpCsvCell(v) {
  if (v === null || v === undefined) return '';
  var s = String(v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function xpCsvText(t) {
  var lines = [t.columns.map(function (c) { return xpCsvCell(c.type === 'pct' ? c.label + ' (%)' : c.label); }).join(',')];
  t.rows.forEach(function (r) {
    lines.push(t.columns.map(function (c, ci) {
      var v = r[ci];
      if (c.type === 'pct' && v !== null && v !== '' && !isNaN(Number(v))) v = Math.round(Number(v) * 1e6) / 1e4;
      return xpCsvCell(v);
    }).join(','));
  });
  return '﻿' + lines.join('\r\n');
}
function xpCsv(sel, title) {
  var files = [], used = {};
  var name = function (s) {
    var base = String(s).replace(/[\\\/:*?"<>|]+/g, '-').slice(0, 80), n = base, k = 2;
    while (used[n.toLowerCase()]) n = base + ' (' + k++ + ')';
    used[n.toLowerCase()] = true;
    return n + '.csv';
  };
  var kpis = sel.filter(function (it) { return it.kind === 'kpi'; });
  if (kpis.length) files.push({ name: name('KPI cards'), text: xpCsvText({ columns: XP_KPI_COLUMNS, rows: kpis.map(xpKpiRow) }) });
  sel.forEach(function (it) {
    if (it.kind === 'chart') files.push({ name: name(it.title), text: xpCsvText(it.table) });
    if (it.kind === 'table') files.push({ name: name(it.sheet), text: xpCsvText(xpPicked(it)) });
  });
  if (files.length === 1) {
    AbcExcel.save(new Blob([files[0].text], { type: 'text/csv;charset=utf-8' }), xpFileName(title) + '_' + files[0].name.replace(/\.csv$/, ''), 'csv');
    return Promise.resolve();
  }
  return AbcExcel.zip(files.map(function (f) { return { name: f.name, chunks: [f.text] }; }), new Date()).then(function (blob) {
    AbcExcel.save(new Blob([blob], { type: 'application/zip' }), xpFileName(title), 'zip');
  });
}

function xpPptx(sel, title, filters, settings) {
  return loadPptx().then(function (PptxGenJS) {
    var pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE';
    pptx.title = title;
    pptx.company = 'ABC';
    var NAVY = '14284B', MUTED = '5B6066', LINE = 'DBE6EA', INK = '36393D', FONT = 'Calibri';
    var stamp = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    var filterLine = filters.length ? filters.map(function (f) { return f.label + ' = ' + f.value; }).join('  ·  ') : 'none (all data)';
    var foot = 'Filters: ' + filterLine + (settings.length ? '  ·  ' + settings.join('  ·  ') : '');
    var frame = function (s, heading, sub) {
      s.background = { color: 'FFFFFF' };
      s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 13.333, h: 0.14, fill: { color: NAVY }, line: { color: NAVY } });
      s.addText(heading, { x: 0.5, y: 0.32, w: 12.3, h: 0.62, fontFace: FONT, fontSize: 26, bold: true, color: NAVY, fit: 'shrink' });
      if (sub) s.addText(sub, { x: 0.5, y: 0.92, w: 12.3, h: 0.36, fontFace: FONT, fontSize: 13, color: MUTED });
      s.addShape(pptx.ShapeType.line, { x: 0.5, y: 6.92, w: 12.33, h: 0, line: { color: LINE, width: 1 } });
      s.addText(foot.length > 260 ? foot.slice(0, 250) + '…' : foot, { x: 0.5, y: 6.98, w: 9.6, h: 0.4, fontFace: FONT, fontSize: 9, color: MUTED, valign: 'top' });
      s.addText(title + '  ·  ' + stamp, { x: 10.2, y: 6.98, w: 2.63, h: 0.4, fontFace: FONT, fontSize: 9, color: MUTED, align: 'right', valign: 'top' });
    };
    var t = pptx.addSlide();
    t.background = { color: NAVY };
    t.addText(title, { x: 0.8, y: 2.0, w: 11.7, h: 1.1, fontFace: FONT, fontSize: 40, bold: true, color: 'FFFFFF' });
    t.addText('Exported ' + stamp, { x: 0.8, y: 3.1, w: 11.7, h: 0.5, fontFace: FONT, fontSize: 18, color: 'C3E3EB' });
    t.addText((filters.length ? ['Filters'].concat(filters.map(function (f) { return f.label + ': ' + f.value; })) : ['Filters: none (all data)']).concat(settings)
      .map(function (line, i) { return { text: line.length > 300 ? line.slice(0, 290) + '…' : line, options: { breakLine: true, bold: i === 0 && filters.length > 0 } }; }),
      { x: 0.8, y: 4.0, w: 11.7, h: 2.9, fontFace: FONT, fontSize: 14, color: 'FFFFFF', valign: 'top', fit: 'shrink' });

    var kpis = sel.filter(function (it) { return it.kind === 'kpi'; }), byGroup = {}, order = [];
    kpis.forEach(function (it) { if (!byGroup[it.group]) { byGroup[it.group] = []; order.push(it.group); } byGroup[it.group].push(it); });
    order.forEach(function (g) {
      for (var p = 0; p < byGroup[g].length; p += 6) {
        var page = byGroup[g].slice(p, p + 6), s = pptx.addSlide();
        frame(s, g, page.length && page[0].kpi.period && page.every(function (x) { return x.kpi.period === page[0].kpi.period; }) ? page[0].kpi.period : '');
        var cw = 3.95, ch = 2.55, gap = 0.22, x0 = 0.5, y0 = 1.5;
        page.forEach(function (it, i) {
          var x = x0 + (i % 3) * (cw + gap), y = y0 + Math.floor(i / 3) * (ch + gap), k = it.kpi;
          s.addShape(pptx.ShapeType.roundRect, { x: x, y: y, w: cw, h: ch, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: LINE, width: 1.25 } });
          s.addShape(pptx.ShapeType.rect, { x: x + 0.25, y: y + 0.18, w: 0.5, h: 0.06, fill: { color: 'E31E24' }, line: { color: 'E31E24' } });
          s.addText(it.title, { x: x + 0.25, y: y + 0.3, w: cw - 0.5, h: 0.5, fontFace: FONT, fontSize: 14, bold: true, color: INK, fit: 'shrink', valign: 'top' });
          s.addText(k.text, { x: x + 0.25, y: y + 0.82, w: cw - 0.5, h: 0.8, fontFace: FONT, fontSize: 34, bold: true, color: NAVY, fit: 'shrink' });
          var yy = y + 1.62;
          if (k.compare) { s.addText(k.compare, { x: x + 0.25, y: yy, w: cw - 0.5, h: 0.32, fontFace: FONT, fontSize: 11.5, color: MUTED, fit: 'shrink' }); yy += 0.32; }
          if (k.change) { s.addText((k.change.up ? '▲ ' : '▼ ') + k.change.text, { x: x + 0.25, y: yy, w: cw - 0.5, h: 0.32, fontFace: FONT, fontSize: 12.5, bold: true, color: k.change.up ? '1A7F4B' : 'C8102E', fit: 'shrink' }); yy += 0.32; }
          if (k.period && !(page.every(function (q) { return q.kpi.period === k.period; }))) s.addText(k.period, { x: x + 0.25, y: Math.min(yy, y + ch - 0.36), w: cw - 0.5, h: 0.3, fontFace: FONT, fontSize: 9.5, color: MUTED, fit: 'shrink' });
        });
      }
    });

    var fmtCode = function (f) { return f === 'money' ? '$#,##0' : f === 'pct' ? '0%' : '#,##0'; };
    var zero = function (vals) { return vals.map(function (v) { return v === null || v === undefined || isNaN(v) ? 0 : v; }); };
    var box = { x: 0.5, y: 1.4, w: 12.33, h: 5.4 };
    sel.filter(function (it) { return it.kind === 'chart'; }).forEach(function (it) {
      var c = it.chart, s = pptx.addSlide();
      frame(s, it.title, c.sub || (it.group !== it.title ? it.group : ''));
      var axis = { catAxisLabelFontSize: 11, catAxisLabelColor: INK, valAxisLabelFontSize: 11, valAxisLabelColor: MUTED, valGridLine: { color: 'E3EBEE', size: 1 },
        catAxisLineShow: true, catAxisLineColor: 'B8C4CA', valAxisLineShow: false, fontFace: FONT };
      var legend = { showLegend: true, legendPos: 'b', legendFontSize: 12, legendColor: INK };
      var data = function (series) { return series.map(function (x) { return { name: x.name, labels: c.categories, values: zero(x.values) }; }); };
      if (c.type === 'combo') {
        s.addChart([
          { type: pptx.charts.BAR, data: data(c.bars), options: { barDir: 'col', barGrouping: 'clustered', barGapWidthPct: 60, chartColors: c.bars.map(function (x) { return x.color; }) } },
          { type: pptx.charts.LINE, data: data(c.lines), options: { chartColors: c.lines.map(function (x) { return x.color; }), lineSize: 2.5, lineDataSymbol: 'circle', lineDataSymbolSize: 7, secondaryValAxis: true, secondaryCatAxis: true } }
        ], Object.assign({}, box, legend, {
          valAxes: [{ showValAxisTitle: false, valAxisLabelFormatCode: fmtCode(c.format), valAxisLabelFontSize: 11, valGridLine: { color: 'E3EBEE', size: 1 } },
            { showValAxisTitle: true, valAxisTitle: 'Variance', valAxisTitleFontSize: 11, valAxisLabelFormatCode: '0%', valAxisLabelFontSize: 11, valGridLine: { style: 'none' } }],
          catAxes: [{ catAxisTitle: c.catLabel, showCatAxisTitle: false, catAxisLabelFontSize: 11 }, { catAxisHidden: true }]
        }));
      } else if (c.type === 'doughnut') {
        s.addChart(pptx.charts.DOUGHNUT, data(c.bars), Object.assign({}, box, {
          holeSize: 55, chartColors: c.bars[0].colors, showLegend: true, legendPos: 'r', legendFontSize: 12, legendColor: INK,
          showPercent: true, showValue: false, dataLabelColor: 'FFFFFF', dataLabelFontSize: 11, dataLabelFontBold: true
        }));
      } else if (c.type === 'line') {
        s.addChart(pptx.charts.LINE, data(c.lines), Object.assign({}, box, axis, legend, {
          chartColors: c.lines.map(function (x) { return x.color; }), lineSize: 2.5, lineDataSymbol: 'circle', lineDataSymbolSize: 6,
          valAxisLabelFormatCode: fmtCode(c.format)
        }));
      } else {
        var few = c.categories.length * c.bars.length <= 24;
        s.addChart(pptx.charts.BAR, data(c.bars), Object.assign({}, box, axis, legend, {
          barDir: 'col', barGrouping: 'clustered', barGapWidthPct: 60, chartColors: c.bars.map(function (x) { return x.color; }),
          valAxisLabelFormatCode: fmtCode(c.format), showValue: few, dataLabelFormatCode: fmtCode(c.format), dataLabelFontSize: 9, dataLabelColor: INK, dataLabelPosition: 'outEnd'
        }));
      }
    });
    return pptx.writeFile({ fileName: xpFileName(title, 'pptx') });
  });
}

var topbarEl = document.querySelector('.topbar');
function syncTopbarHeight() { document.documentElement.style.setProperty('--topbar-h', topbarEl.offsetHeight + 'px'); }
if (window.ResizeObserver) new ResizeObserver(syncTopbarHeight).observe(topbarEl);
else window.addEventListener('resize', syncTopbarHeight);
syncTopbarHeight();

var resizeTimer = null;
window.addEventListener('resize', function () {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(function () {
    var phoneChanged = syncPhone();
    if (state.page === -1) return;
    if (phoneChanged) (currentView().rows || []).forEach(function (r, n) { drawJamesRow(n); });
    currentView().charts.forEach(function (c, n) { drawChart(n); });
    drawForecastCharts();
    (currentView().slots || []).forEach(function (s, n) { if (s.bva) drawBvaChart(n); });
    (currentView().rows || []).forEach(function (r, n) {
      (r.parts || []).forEach(function (p, i) { if (p.chart && !p.todo) drawYearLines(n, i); if (p.combo && !p.todo) drawJamesCombo(n, i); });
    });
  }, 150);
});

var calFocus = null, calData;
var calYear = '', calYears = null, calToken = 0;
var CAL_MONTHS = MONTHS.map(function (m, i) { return new Date(2000, i, 1).toLocaleString('en-US', { month: 'long' }); });

function calMonthIndex(name) {
  var s = String(name === null ? '' : name).trim().toLowerCase();
  for (var i = 0; i < 12; i++) if (s === CAL_MONTHS[i].toLowerCase() || s === MONTHS[i].toLowerCase()) return i;
  return -1;
}

function loadCalendar(c, year) {
  var g = '`' + c.group + '`', mo = '`' + c.monthColumn + '`';
  var conds = (c.where || []).concat(year ? ['YEAR(`' + c.yearColumn + '`) = ' + Number(year)] : []);
  return sqlTable('SELECT ' + g + ', ' + mo + ', SUM(' + c.value + ') FROM ' + c.dataset +
    whereSQL(conds) + ' GROUP BY ' + g + ', ' + mo, c.dataset).then(function (res) {
    var by = {}, list = [], odd = {};
    res.rows.forEach(function (r) {
      var name = r[0] === null ? '' : String(r[0]), m = calMonthIndex(r[1]), v = Number(r[2]) || 0;
      var o = by[name];
      if (!o) { o = by[name] = { name: name, months: MONTHS.map(function () { return 0; }), total: 0 }; list.push(o); }
      if (m !== -1) { o.months[m] += v; o.total += v; } else if (v) odd[String(r[1])] = true;
    });
    if (Object.keys(odd).length) console.warn(c.monthColumn + ' values that are not month names (left out):', Object.keys(odd));
    list.sort(function (a, b) { return a.name.localeCompare(b.name); });
    return { rows: list };
  });
}

function loadCalendarYears(c) {
  var y = 'YEAR(`' + c.yearColumn + '`)';
  return sqlTable('SELECT ' + y + ' FROM ' + c.dataset + whereSQL((c.where || []).concat("`Line Type` = 'Open order'", '`' + c.yearColumn + '` IS NOT NULL')) +
    ' GROUP BY ' + y, c.dataset).then(function (res) {
    return res.rows.map(function (r) { return Number(r[0]); }).filter(function (v) { return v > 0; }).sort(function (a, b) { return b - a; });
  });
}
var calYearDraft = null;
function fillCalendarYears() {
  document.getElementById('calYearVal').textContent = calYear || 'All years';
  document.getElementById('calYearBtn').classList.toggle('is-set', !!calYear);
  if (calYearDraft !== null) drawCalendarYearList();
}
function drawCalendarYearList() {
  var years = calYears || [];
  if (calYear && years.indexOf(Number(calYear)) === -1) years = [Number(calYear)].concat(years);
  var opt = function (v, label) {
    return '<label class="msel__opt"><input type="radio" name="calYear" value="' + v + '"' + (String(calYearDraft) === String(v) ? ' checked' : '') + ' /><span>' + label + '</span></label>';
  };
  document.getElementById('calYearList').innerHTML = opt('', 'All years') + years.map(function (y) { return opt(y, y); }).join('') +
    (calYears ? '' : '<p class="msel__none">Loading years…</p>');
}
function openCalendarYears() {
  calYearDraft = calYear;
  drawCalendarYearList();
  document.getElementById('calYearPanel').hidden = false;
  document.getElementById('calYearBtn').setAttribute('aria-expanded', 'true');
  var on = document.querySelector('#calYearList input:checked');
  if (on) on.focus();
}
function closeCalendarYears(returnFocus) {
  if (calYearDraft === null) return;
  var pick = calYearDraft;
  calYearDraft = null;
  document.getElementById('calYearPanel').hidden = true;
  document.getElementById('calYearBtn').setAttribute('aria-expanded', 'false');
  if (returnFocus) document.getElementById('calYearBtn').focus();
  if (pick !== calYear) {
    calYear = pick;
    loadCalendarView(state.pageLoad, !!(window.domo && typeof domo.post === 'function'));
  }
}
(function () {
  var box = document.getElementById('calYearBox');
  document.getElementById('calYearBtn').addEventListener('click', function () {
    if (calYearDraft !== null) closeCalendarYears(true); else openCalendarYears();
  });
  box.addEventListener('click', function (e) {
    var act = e.target.closest('[data-yact]');
    if (!act || calYearDraft === null) return;
    if (act.getAttribute('data-yact') === 'all') { calYearDraft = ''; drawCalendarYearList(); }
    else closeCalendarYears(true);
  });
  box.addEventListener('change', function (e) { if (e.target.name === 'calYear') calYearDraft = e.target.value; });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && calYearDraft !== null) { e.stopPropagation(); closeCalendarYears(true); }
  });
  var outside = function (e) { if (calYearDraft !== null && !box.contains(e.target)) closeCalendarYears(false); };
  document.addEventListener('mousedown', outside);
  document.addEventListener('focusin', outside);
})();

function calName(name) { return name === '' ? '(blank)' : name; }

function calendarHTML(c, d) {
  var head = '<div class="tablecard__head cal__head"><h2 class="kpicard__title">' + esc(c.title) + '</h2>' +
    '<span class="cal__year">' + (calYear ? esc(calYear) : 'All years') + '</span></div>';
  if (d === 'loading' || d === undefined) return head + '<p class="kpicard__msg">Loading…</p>';
  if (d === 'nodomo') return head + '<p class="kpicard__msg">Open this app in Domo to load data.</p>';
  if (d === 'error') return head + '<p class="kpicard__msg">Could not load this report. See the error details above.</p>';
  var rows = d.rows;
  if (!rows.length) return head + '<p class="kpicard__msg">No open sales match the filters.</p>';
  var totals = MONTHS.map(function (m, i) { return rows.reduce(function (s, r) { return s + r.months[i]; }, 0); });
  var yearTotal = totals.reduce(function (s, v) { return s + v; }, 0), peak = 0;
  totals.forEach(function (v, i) { if (v > totals[peak]) peak = i; });
  var now = new Date(), thisMonth = now.getMonth();
  var nowShown = !calYear || Number(calYear) === now.getFullYear();
  var stat = function (label, value) {
    return '<div class="cal__stat"><span class="cal__slabel">' + esc(label) + '</span><span class="cal__sval">' + esc(value) + '</span></div>';
  };
  var stats = '<div class="cal__stats">' +
    stat(calYear ? 'Open sales ' + calYear : 'Open sales total', money(yearTotal)) +
    stat('Busiest month', totals[peak] > 0 ? CAL_MONTHS[peak] + ' · ' + money(totals[peak]) : '–') +
    stat(c.group + 's', String(rows.length)) + '</div>';
  var chips = '<div class="cal__units" role="group" aria-label="Highlight a ' + esc(c.group.toLowerCase()) + '">' + rows.map(function (r) {
    var on = calFocus === r.name;
    return '<button type="button" class="cal__unit' + (on ? ' is-active' : '') + '" aria-pressed="' + on + '" data-cal-unit="' + esc(r.name) + '">' + esc(calName(r.name)) + '</button>';
  }).join('') + '</div>';
  var order = MONTHS.map(function (m, k) { return (thisMonth + k) % 12; });
  var pages = order.map(function (i) {
    var t = totals[i], isNow = i === thisMonth, max = rows.reduce(function (s, r) { return Math.max(s, r.months[i]); }, 0);
    return '<article class="calpage' + (isNow ? ' is-now' : '') + (t ? '' : ' is-empty') + '" aria-label="' + esc(CAL_MONTHS[i] + (calYear ? ' ' + calYear : '') + ': ' + money(t) + ' open sales') + '">' +
      '<header class="calpage__head"><span class="calpage__month">' + CAL_MONTHS[i] + '</span>' +
        '<span class="calpage__yr">' + (isNow && nowShown ? 'This month' : calYear ? esc(calYear) : '&nbsp;') + '</span></header>' +
      '<div class="calpage__total"><span class="calpage__big">' + (t ? esc(money(t)) : '–') + '</span>' +
        '<span class="calpage__lbl">' + (t ? 'open sales' : 'no open sales') + '</span></div>' +
      '<ul class="calpage__list">' + rows.map(function (r) {
        var v = r.months[i], w = max > 0 && v > 0 ? Math.max(3, v / max * 100) : 0, share = t > 0 && v > 0 ? v / t : 0;
        return '<li class="calrow' + (calFocus === r.name ? ' is-focus' : '') + (v ? '' : ' is-zero') + '">' +
          '<span class="calrow__name">' + esc(calName(r.name)) + '</span>' +
          '<span class="calrow__val' + (v < 0 ? ' neg' : '') + '">' + (v ? esc(money(v)) : '–') + '</span>' +
          '<span class="calrow__bar" aria-hidden="true"><i style="width:' + w.toFixed(1) + '%"></i></span>' +
          '<span class="calrow__pct" title="Share of ' + CAL_MONTHS[i] + '\'s open sales">' + (share ? (share * 100).toFixed(0) + '%' : '') + '</span></li>';
      }).join('') + '</ul></article>';
  }).join('');
  return head + '<div class="cal' + (calFocus !== null ? ' has-focus' : '') + '">' + stats + chips + '<div class="cal__grid">' + pages + '</div></div>';
}

function drawCalendar() {
  var box = document.getElementById('calendar');
  if (box) box.innerHTML = calendarHTML(currentView().calendar, calData);
}
function loadCalendarView(load, hasDomo) {
  var c = currentView().calendar, token = ++calToken;
  calData = 'loading';
  drawCalendar();
  fillCalendarYears();
  if (!hasDomo) { calData = 'nodomo'; drawCalendar(); return; }
  var put = function (d) {
    if (load !== state.pageLoad || token !== calToken) return;
    calData = d;
    drawCalendar();
  };
  loadCalendar(c, calYear).then(put, function () { put('error'); });
  if (!calYears) loadCalendarYears(c).then(function (ys) { calYears = ys; fillCalendarYears(); }, function () {  });
}
document.getElementById('kpiRow').addEventListener('click', function (e) {
  var ub = e.target.closest('[data-cal-unit]');
  if (ub) {
    var name = ub.getAttribute('data-cal-unit');
    calFocus = calFocus === name ? null : name;
    drawCalendar();
    var again = document.querySelectorAll('[data-cal-unit]');
    for (var k = 0; k < again.length; k++) if (again[k].getAttribute('data-cal-unit') === name) { again[k].focus(); break; }
  }
});

function renderSummary() {
  var row = document.getElementById('kpiRow');
  var load = ++state.pageLoad;
  rowLimits = {};
  var view = currentView();
  row.className = 'kpirow' + (view.cols === 3 ? ' kpirow--3' : '');
  slotData = {};
  var cardSec = function (card, n) {
    return '<section class="kpicard' + (card.type === 'progress' ? ' kpicard--progress' : '') + '" id="kpicard-' + n + '">' + kpiCardHTML(card, 'loading') + '</section>';
  };
  var chartSec = function (chart, n) {
    return '<section class="kpicard chartcard" id="chart-' + n + '">' + chartHTML(chart, 'loading', n) + '</section>';
  };
  row.innerHTML = (view.cols === 3
    ? view.cards.map(function (card, n) {
        return '<div class="kpipart">' + cardSec(card, n) + (view.charts[n] ? chartSec(view.charts[n], n) : '') + '</div>';
      }).join('')
    : view.cards.map(cardSec).join('') + view.charts.map(chartSec).join('')) + view.tables.map(function (t, n) {
    return '<section class="kpicard tablecard" id="rankTable-' + n + '">' + rankTableHTML(n, 'loading') + '</section>';
  }).join('') + (view.channel ? '<section class="kpicard tablecard channelcard" id="channelCard"></section>' : '') +
    (view.tabs ? '<section class="kpicard tablecard channelcard" id="centralCard"></section>' : '') +
    (view.rows || []).map(function (r, n) {
      if (r.parts) {
        return '<section class="fullrow jcards jcards--split" style="--split: ' + r.split.map(function (w) { return w + 'fr'; }).join(' ') + '" id="jamesRow-' + n + '"></section>';
      }
      var prev = view.rows[n - 1];
      if (r.joinNext) return '<section class="kpicard tablecard fullrow jjoined">' +
        (r.joinTitle ? '<h2 class="kpicard__title jjoined__title">' + esc(r.joinTitle) + '</h2>' : '') +
        '<div class="jjoined__part" id="jamesRow-' + n + '"></div>';
      if (prev && prev.joinNext) return '<div class="jjoined__part" id="jamesRow-' + n + '"></div></section>';
      return '<section class="' + (r.cards ? 'fullrow jcards' : 'kpicard tablecard fullrow') + '" id="jamesRow-' + n + '"></section>';
    }).join('') +
    (view.slots || []).map(function (s, n) {
      if (s.cards) return '<section class="fullrow jcards jcards--row" style="--cards: ' + s.cards.length + '" id="slot-' + n + '">' + slotHTML(s, n) + '</section>';
      if (s.cardsLook) return '<section class="fullrow fsplit" id="slot-' + n + '">' + slotHTML(s, n) + '</section>';
      return '<section class="kpicard fullrow slotcard" id="slot-' + n + '">' + slotHTML(s, n) + '</section>';
    }).join('') +
    (view.calendar ? '<section class="kpicard tablecard fullrow calcard" id="calendar"></section>' : '');
  channelData = view.channel ? CHANNEL_TABS.map(function () { return 'loading'; }) : [];
  drawChannelCard();
  centralData = view.tabs ? CENTRAL_TABS.map(function (tab) { return tab.tables.map(function () { return 'loading'; }); }) : [];
  drawCentralCard();
  var hasDomo = window.domo && typeof domo.post === 'function';
  kpiData = [];
  view.cards.forEach(function (card, n) {
    var put = function (d) {
      if (load !== state.pageLoad) return;
      kpiData[n] = d && typeof d === 'object' ? d : null;
      document.getElementById('kpicard-' + n).innerHTML = kpiCardHTML(card, d);
    };
    if (card.todo) return;
    if (!hasDomo) { put('nodomo'); return; }
    (card.type === 'progress' ? loadProgress(card) : loadYearToDate(card)).then(put, function () { put('error'); });
  });
  chartData = [];
  view.charts.forEach(function (chart, n) {
    var put = function (d) {
      if (load !== state.pageLoad) return;
      chartData[n] = d && typeof d === 'object' ? d : null;
      document.getElementById('chart-' + n).innerHTML = chartHTML(chart, d, n);
      drawChart(n);
    };
    if (chart.todo) return;
    if (!hasDomo) { put('nodomo'); return; }
    loadMonthly(chart).then(put, function () { put('error'); });
  });
  rankData = [];
  view.tables.forEach(function (t, n) {
    var put = function (d) {
      if (load !== state.pageLoad) return;
      rankData[n] = d && typeof d === 'object' ? d : null;
      document.getElementById('rankTable-' + n).innerHTML = rankTableHTML(n, d);
    };
    if (!hasDomo) { put('nodomo'); return; }
    loadRanking(t).then(put, function () { put('error'); });
  });
  if (view.channel) CHANNEL_TABS.forEach(function (tab, n) {
    var put = function (d) {
      if (load !== state.pageLoad) return;
      channelData[n] = d;
      if (n === channelTab) drawChannelCard();
    };
    if (!hasDomo) { put('nodomo'); return; }
    loadChannel(tab).then(put, function () { put('error'); });
  });
  centralRequested = {};
  if (view.tabs) {
    loadCentralTab(centralTab).then(function () {
      if (load === state.pageLoad) CENTRAL_TABS.forEach(function (tab, n) { loadCentralTab(n); });
    });
  }
  loadSlots(view, load, hasDomo);
  if (view.calendar) loadCalendarView(load, hasDomo);
  jamesData = (view.rows || []).map(function (row) {
    return jamesTables(row).map(function (t) { return t ? 'loading' : null; });
  });
  (view.rows || []).forEach(function (row, n) {
    drawJamesRow(n);
    jamesTables(row).forEach(function (t, i) {
      if (!t) return;
      var put = function (d) {
        if (load !== state.pageLoad) return;
        jamesData[n][i] = d;
        drawJamesRow(n);
      };
      if (!hasDomo) { put('nodomo'); return; }
      if (t.stack) {
        Promise.all(t.stack.map(function (c) {
          return c.measure && !c.todo ? loadJamesCard(c).then(null, function () { return 'error'; }) : null;
        })).then(put);
        return;
      }
      (t.chart ? loadYearLines(t) : t.combo ? loadJamesCombo(t) : t.gauge ? loadJamesGauge(t) : t.measure ? loadJamesCard(t) : loadJamesTable(t, jamesDrill[n + '-' + i])).then(put, function () { put('error'); });
    });
  });
}

var centralRequested = {};
function loadCentralTab(n) {
  if (centralRequested[n]) return centralRequested[n];
  var load = state.pageLoad, hasDomo = window.domo && typeof domo.post === 'function';
  return (centralRequested[n] = Promise.all(CENTRAL_TABS[n].tables.map(function (t, i) {
    var put = function (d) {
      if (load !== state.pageLoad) return;
      centralData[n][i] = d;
      if (n === centralTab) drawCentralCard(true);
    };
    if (!hasDomo) { put('nodomo'); return null; }
    return loadCentralTable(t).then(put, function () { put('error'); });
  })));
}

document.getElementById('kpiRow').addEventListener('click', function (e) {
  var tab = e.target.closest('[data-central-tab]'), seg = e.target.closest('[data-central-mode]');
  var yearBtn = e.target.closest('[data-monthly-year]'), openBtn = e.target.closest('[data-monthly-open]');
  var mt = (yearBtn || openBtn || { getAttribute: function () { return null; } }).getAttribute('data-monthly-table');
  if (yearBtn) {
    var ys = yearsFor({ title: mt }), y = +yearBtn.getAttribute('data-monthly-year'), at = ys.indexOf(y);
    if (at === -1) ys.push(y);
    else if (ys.length > 1) ys.splice(at, 1);
    else return;
    drawCentralCard(true);
    monthlyButton(mt, 'data-monthly-year', y).focus();
  } else if (openBtn) {
    var i = +openBtn.getAttribute('data-monthly-open'), id = monthlyKeys[mt][i], open = openFor({ title: mt });
    if (open[id]) delete open[id];
    else open[id] = true;
    drawCentralCard(true);
    monthlyButton(mt, 'data-monthly-open', i).focus();
  } else if (tab && +tab.getAttribute('data-central-tab') !== centralTab) {
    centralTab = +tab.getAttribute('data-central-tab');
    loadCentralTab(centralTab);
    drawCentralCard();
    document.getElementById('centralTab-' + centralTab).focus();
  } else if (seg && seg.getAttribute('data-central-mode') !== centralMode) {
    centralMode = seg.getAttribute('data-central-mode');
    drawCentralCard(true);
    document.querySelector('[data-central-mode="' + centralMode + '"]').focus();
  }
});
document.getElementById('kpiRow').addEventListener('keydown', function (e) {
  if (!e.target.closest('[data-central-tab]') || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  e.preventDefault();
  centralTab = (centralTab + (e.key === 'ArrowRight' ? 1 : -1) + CENTRAL_TABS.length) % CENTRAL_TABS.length;
  loadCentralTab(centralTab);
  drawCentralCard();
  document.getElementById('centralTab-' + centralTab).focus();
});

document.getElementById('kpiRow').addEventListener('click', function (e) {
  var b = e.target.closest('[data-change-mode]');
  if (!b) return;
  var n = +b.getAttribute('data-rank-table'), mode = b.getAttribute('data-change-mode');
  if ((rankModes[n] || 'percent') === mode) return;
  rankModes[n] = mode;
  drawRankTable(n);
  document.getElementById('rankTable-' + n).querySelector('[data-change-mode="' + mode + '"]').focus();
});

function drawRankTable(n) {
  var box = document.getElementById('rankTable-' + n);
  var scroll = box.querySelector('.dtable-wrap'), top = scroll ? scroll.scrollTop : 0;
  box.innerHTML = rankTableHTML(n, rankData[n] || 'loading');
  if (box.querySelector('.dtable-wrap')) box.querySelector('.dtable-wrap').scrollTop = top;
}

document.getElementById('kpiRow').addEventListener('click', function (e) {
  var b = e.target.closest('[data-more-rows]');
  if (!b) return;
  var key = b.getAttribute('data-more-rows');
  rowLimits[key] = b.getAttribute('data-more-step') === 'all' ? Infinity : (rowLimits[key] || ROW_PAGE) + ROW_PAGE;
  if (key.indexOf('rank-') === 0) drawRankTable(+key.slice(5));
  else if (key.indexOf('channel-') === 0) drawChannelCard(true);
  else if (key.indexOf('perf-') === 0) perfRedraw(key.slice(5));
  else if (key.indexOf('executive-') === 0) drawJamesRow(+key.split('-')[1]);
  else if (key.indexOf('move-') === 0 || key.indexOf('inv-') === 0 || key.indexOf('list-') === 0) {
    drawSlot(+key.split('-')[1]);
  }
  else drawCentralCard(true);
  var again = document.querySelector('[data-more-rows="' + key.replace(/"/g, '\\"') + '"][data-more-step="page"]');
  if (again) again.focus();
});

document.getElementById('kpiRow').addEventListener('click', function (e) {
  var tab = e.target.closest('[data-channel-tab]'), seg = e.target.closest('[data-channel-mode]');
  if (tab && +tab.getAttribute('data-channel-tab') !== channelTab) {
    channelTab = +tab.getAttribute('data-channel-tab');
    drawChannelCard();
    document.getElementById('channelTab-' + channelTab).focus();
  } else if (seg && seg.getAttribute('data-channel-mode') !== channelMode) {
    channelMode = seg.getAttribute('data-channel-mode');
    drawChannelCard(true);
    document.querySelector('[data-channel-mode="' + channelMode + '"]').focus();
  }
});
document.getElementById('kpiRow').addEventListener('keydown', function (e) {
  if (!e.target.closest('[data-channel-tab]') || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  e.preventDefault();
  channelTab = (channelTab + (e.key === 'ArrowRight' ? 1 : -1) + CHANNEL_TABS.length) % CHANNEL_TABS.length;
  drawChannelCard();
  document.getElementById('channelTab-' + channelTab).focus();
});

function showView(i) {
  state.page = i;
  document.body.classList.add('is-report');
  document.querySelector('.hero').hidden = true;
  document.querySelector('.main').hidden = true;
  document.getElementById('rview').hidden = false;
  document.getElementById('rviewTitle').textContent = REPORTS[i].title;
  var pairBar = document.getElementById('pairBar');
  pairBar.innerHTML = pairBarHTML();
  pairBar.hidden = !REPORTS[i].pair;
  var list = currentView().filterList || SUMMARY_FILTERS;
  var listDs = currentView().filterDataset || DATASET;
  if (list !== FILTERS || listDs !== FILTERS_DATASET) {
    if (openFilter) closeFilterPanel(false, true);
    FILTERS = list;
    FILTERS_DATASET = listDs;
    filterOptions = [];
    filterScope = [];
    scopeRun++;
    filtersLoaded = false;
  }
  var withFilters = currentView().filters !== false;
  document.querySelector('.filterbar').hidden = !withFilters;
  document.getElementById('filtersReset').hidden = !withFilters;
  document.getElementById('dateRange').hidden = !DATE_RANGE_VIEWS[REPORTS[i].view];
  drCalClose(false);
  syncDateRange();
  document.getElementById('calYearWrap').hidden = !currentView().calendar;
  if (withFilters) renderFilters();
  renderSummary();
  window.scrollTo(0, 0);
  document.getElementById('rviewTitle').focus();
  if (window.AppActivity) AppActivity.visit('report', 'view:' + REPORTS[i].view, REPORTS[i].title);
}
function closeView() {
  if (window.AppActivity) AppActivity.leave('report');
  state.page = -1;
  state.pageLoad++;
  document.body.classList.remove('is-report');
  document.getElementById('rview').hidden = true;
  document.querySelector('.hero').hidden = false;
  document.querySelector('.main').hidden = false;
  loadUpdated();
}

var toastTimer = null;
function toast(msg) {
  var t = document.getElementById('toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.hidden = true; }, 2200);
}

var MOBILE_REPORTS = ['Executive Report'];
var MOBILE_DEVICE = (function () {
  var ua = navigator.userAgent || '';
  if (/Mobi|Android|iPhone|iPad|iPod|Tablet|Silk|Kindle|PlayBook|BlackBerry|Opera Mini|IEMobile/i.test(ua)) return true;
  return /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
})();
var MOBILE = MOBILE_DEVICE || (function () {
  try { return /[?&]mobile=1(&|$)/.test(window.location.search); } catch (err) { return false; }
})();

var PHONE = false, PHONE_MAX_WIDTH = 760;
function syncPhone() {
  var on = MOBILE && (!MOBILE_DEVICE || window.innerWidth <= PHONE_MAX_WIDTH);
  document.body.classList.toggle('is-phone', on);
  document.body.classList.toggle('is-phone-preview', on && !MOBILE_DEVICE);
  var changed = on !== PHONE;
  PHONE = on;
  return changed;
}

function setMobile(on) {
  if (MOBILE_DEVICE) on = true;
  MOBILE = on;
  syncPhone();
  document.body.classList.toggle('is-mobile', on);
  document.getElementById('mobileNote').hidden = !on;
  Array.prototype.forEach.call(document.querySelectorAll('#layoutToggle [data-layout]'), function (b) {
    b.setAttribute('aria-pressed', String((b.getAttribute('data-layout') === 'mobile') === on));
  });
  if (state.openIndex !== -1 && !mobileAllowed(state.openIndex)) closeReport();
  if (state.page !== -1 && !mobileAllowed(state.page)) closeView();
  stopSift();
  renderChips();
  render();
  updatedAt = 0;
  loadUpdated();
}
var MOBILE_BLOCKED_MSG = 'This report is on the desktop version. Open the app on a computer to see it.';
function mobileAllowed(i) { return !MOBILE || (REPORTS[i] && MOBILE_REPORTS.indexOf(REPORTS[i].title) !== -1); }

function searchTerms() {
  var t = { pos: [], neg: [] };
  state.query.toLowerCase().split(/\s+/).forEach(function (w) {
    if (w.charAt(0) === '-' && w.length > 1) t.neg.push(w.slice(1));
    else if (w && w !== '-') t.pos.push(w);
  });
  return t;
}

function inCategory(i) {
  if (state.category === 'pinned') return isPinned(i);
  return state.category === 'all' || REPORTS[i].category === state.category;
}

function filtered() {
  var t = searchTerms();
  return REPORTS.map(function (r, i) { return { r: r, i: i }; }).filter(function (x) {
    if (MOBILE) return mobileAllowed(x.i);
    if (!inCategory(x.i)) return false;
    if (!t.pos.length && !t.neg.length) return true;
    var hay = plain([x.r.title, x.r.summary, CATEGORIES[x.r.category], x.r.owner].concat(x.r.points, x.r.bullets || []).join(' ')).toLowerCase();
    return t.pos.every(function (w) { return hay.indexOf(w) !== -1; }) &&
      !t.neg.some(function (w) { return hay.indexOf(w) !== -1; });
  });
}

function highlightHits(root) {
  var words = searchTerms().pos;
  if (!words.length) return;
  var re = new RegExp('(' + words.slice().sort(function (a, b) { return b.length - a.length; })
    .map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'gi');
  Array.prototype.forEach.call(root.querySelectorAll('.card__title, .card__summary, .card__cat, .points li, .card__bullets li'), function (el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], node;
    while ((node = walker.nextNode())) nodes.push(node);
    nodes.forEach(function (n) {
      var parts = n.nodeValue.split(re);
      if (parts.length < 2) return;
      var frag = document.createDocumentFragment();
      parts.forEach(function (p, k) {
        if (!p) return;
        if (k % 2) {
          var m = document.createElement('mark');
          m.className = 'hit';
          m.textContent = p;
          frag.appendChild(m);
        } else frag.appendChild(document.createTextNode(p));
      });
      n.parentNode.replaceChild(frag, n);
    });
  });
}

function renderChips() {
  var counts = { all: REPORTS.length, pinned: pins.length };
  REPORTS.forEach(function (r) { counts[r.category] = (counts[r.category] || 0) + 1; });
  var keys = ['all', 'pinned'].concat(Object.keys(CATEGORIES).filter(function (k) { return counts[k]; }));
  els.chips.innerHTML = keys.map(function (k) {
    var active = state.category === k;
    var label = k === 'all' ? 'All' : k === 'pinned' ? STAR + 'Pinned' : esc(CATEGORIES[k]);
    return '<button type="button" role="tab" class="chip' + (k === 'pinned' ? ' chip--pinned' : '') + (active ? ' is-active' : '') + '" aria-selected="' + active + '" data-cat="' + k + '">' +
      label + '<span class="chip__count">' + (counts[k] || 0) + '</span></button>';
  }).join('');
}

function pinButton(i, cls) {
  var on = isPinned(i);
  return '<button type="button" class="' + cls + (on ? ' is-on' : '') + '" data-pin="' + i + '" aria-pressed="' + on + '" title="' + (on ? 'Unpin' : 'Pin') + ' (P)" aria-label="' + (on ? 'Unpin ' : 'Pin ') + esc(REPORTS[i].title) + '">' + STAR + '</button>';
}

function inUse(r) { return !!(r.view || r.page || r.link); }

var PULSES = {
  executive: loadJamesPulse,
  summary: function () { return loadInvoicePulse(INVOICE_LINES); },
  central: function () { return loadInvoicePulse(CENTRAL_LINES); },
  distribution: loadDistPulse,
  salesinv: loadSalesInvPulse,
  opensales: loadOpenSalesPulse,
  compliance: loadCompliancePulse,
  scorecard: loadScorecardPulse,
  frankenstein: loadFrankensteinPulse,
  forecast: loadForecastPulse,
  bumonth: loadBuMonthPulse,
  itemdetails: loadItemDetailsPulse,
  surplus: loadSurplusPulse,
  fillrate: loadFillRatePulse,
  budget: function () { return loadBudgetPulse(VIEWS.budget, 'Sales'); },
  afbudget: function () { return loadBudgetPulse(VIEWS.afbudget, 'A&F sales'); }
};

var BUMONTH_UNIT = 'Apparel & Footwear';
function loadBuMonthPulse() {
  var now = new Date(), y = now.getFullYear(), m = now.getMonth(), d = '`Date`';
  var first = function (yy, mm) { return isoDay(new Date(Date.UTC(yy, mm, 1))); };
  return sqlTable('SELECT YEAR(' + d + '), MONTH(' + d + '), SUM(`Units`) FROM ' + JAMES_DATASET +
    whereSQL(["`Business Unit` = " + sqlString(BUMONTH_UNIT), "`Line Type` = 'Invoice'", d + " >= '" + first(y, m - 24) + "'", d + " < '" + first(y, m) + "'"]) +
    ' GROUP BY YEAR(' + d + '), MONTH(' + d + ')', JAMES_DATASET).then(function (res) {
    var by = {};
    res.rows.forEach(function (r) { by[Number(r[0]) + '-' + Number(r[1])] = Number(r[2]) || 0; });
    var at = function (k) { var x = new Date(Date.UTC(y, m - k, 1)); return { y: x.getUTCFullYear(), m: x.getUTCMonth(), v: by[x.getUTCFullYear() + '-' + (x.getUTCMonth() + 1)] || 0 }; };
    var last12 = [], prior = 0;
    for (var k = 12; k >= 1; k--) last12.push(at(k));
    for (var j = 24; j >= 13; j--) prior += at(j).v;
    var total = last12.reduce(function (s, x) { return s + x.v; }, 0);
    if (!total) return { empty: 'No ' + BUMONTH_UNIT + ' invoice units in the last 12 months.', stats: [], kpi: { value: '—', label: 'A&F units, last 12 months vs prior' }, trend: [] };
    var hi = last12.reduce(function (a, x) { return x.v > a.v ? x : a; }), lo = last12.reduce(function (a, x) { return x.v < a.v ? x : a; });
    var name = function (x) { return MONTHS[x.m] + ' ' + String(x.y).slice(2); };
    var change = pctChange(total, prior);
    return {
      asOf: new Date(Date.UTC(y, m, 0)),
      stats: [
        { label: 'A&F units, last 12 mo.', value: tileCount(total), change: pctBadge(change), vs: 'vs prior 12' },
        { label: 'Peak month (' + name(hi) + ')', value: tileCount(hi.v), change: null, vs: '' },
        { label: 'Lowest month (' + name(lo) + ')', value: tileCount(lo.v), change: null, vs: '' }
      ],
      kpi: { value: pct(change), label: 'A&F units, last 12 months vs prior' },
      trend: last12.map(function (x) { return x.v; })
    };
  });
}

function loadSurplusPulse() {
  var ds = SURPLUS_INVENT, keep = "(CASE WHEN `WH Member Price` IS NULL OR `WH Member Price` = 0 THEN 'Remove' ELSE 'Keep' END) = 'Keep'";
  return sqlTable('SELECT SUM(`Transition Dollars`), SUM(`Active / Overstock Dollars`), SUM(`New Discontinued Dollars`), ' +
    'SUM(CASE WHEN ' + keep + ' THEN `Total Dead Stock Dollars` ELSE 0 END), COUNT(*) FROM ' + ds, ds).then(function (res) {
    var h = res.rows[0] || [], v = function (i) { return Number(h[i]) || 0; };
    if (!v(4)) return { empty: 'No surplus inventory yet.', stats: [], kpi: { value: '—', label: 'Dead Stock $' }, trend: [] };
    return {
      asOf: null,
      stats: [
        { label: 'Transitioning $', value: tileMoney(v(0)), change: null, vs: '' },
        { label: 'Active/Overstock $', value: tileMoney(v(1)), change: null, vs: '' },
        { label: 'New Discontinued $', value: tileMoney(v(2)), change: null, vs: '' }
      ],
      kpi: { value: tileMoney(v(3)), label: 'Dead Stock $' },
      trend: []
    };
  });
}

function loadFillRatePulse() {
  var label = 'Warehouse fill rate MTD';
  return sqlTable('SELECT `Program Name`, SUM(`Invoiced Quantity`), SUM(`Ordered Quantity`), MAX(`Last Header Invoice Date`) FROM ' +
    SALES_ORDERS + whereSQL(FILL_RATE_WHERE) + ' GROUP BY `Program Name`', SALES_ORDERS).then(function (res) {
    var inv = 0, ord = 0, last = null, low = null;
    res.rows.forEach(function (r) {
      var i = Number(r[1]) || 0, o = Number(r[2]) || 0, d = r[3] !== null ? toDay(r[3]) : null;
      inv += i; ord += o;
      if (d && (!last || d > last)) last = d;
      var rate = o ? i / o : 0;
      if (o && (!low || rate < low.rate)) low = { name: r[0] === null || String(r[0]).trim() === '' ? 'Blank' : String(r[0]), rate: rate };
    });
    if (!res.rows.length) return { empty: 'No warehouse lines invoiced or canceled this month yet.', stats: [], kpi: { value: '—', label: label }, trend: [] };
    return {
      asOf: last,
      stats: [
        { label: 'Ordered qty MTD', value: tileCount(ord), change: null, vs: '' },
        low ? { label: 'Lowest program (' + low.name + ')', value: ratioPct(low.rate), change: null, vs: '' } : null,
        { label: 'Programs', value: tileCount(res.rows.length), change: null, vs: '' }
      ].filter(Boolean),
      kpi: { value: ratioPct(ord ? inv / ord : 0), label: label },
      trend: []
    };
  });
}

function loadItemDetailsPulse() {
  var d = '`Date`', item = '`ABC Item ID`', inv = "`Line Type` = 'Invoice'";
  var q = function (sql) { return sqlTable(sql, JAMES_DATASET).then(function (res) { return res.rows; }); };
  return q('SELECT MAX(' + d + ') FROM ' + JAMES_DATASET + whereSQL([inv])).then(function (rows) {
    var end = rows[0] && rows[0][0] !== null ? toDay(rows[0][0]) : null;
    if (!end) return { empty: 'No invoices yet.', stats: [], kpi: { value: '—', label: 'Items sold, last 52 wks vs prior' }, trend: [] };
    var r52 = isoDay(addDays(end, -363)), p52 = isoDay(addDays(end, -727)), stop = isoDay(addDays(end, 1));
    var y = end.getUTCFullYear(), m = end.getUTCMonth();
    var first = function (yy, mm) { return isoDay(new Date(Date.UTC(yy, mm, 1))); };
    var inSpan = function (a, b) { return d + " >= '" + a + "' AND " + d + " < '" + b + "'"; };
    return Promise.all([
      q('SELECT COUNT(DISTINCT CASE WHEN ' + inSpan(r52, stop) + ' THEN ' + item + ' END), ' +
        'COUNT(DISTINCT CASE WHEN ' + inSpan(p52, r52) + ' THEN ' + item + ' END) FROM ' + JAMES_DATASET +
        whereSQL([inv, inSpan(p52, stop)])),
      q('SELECT ' + item + ', SUM(`Sales Dollars`) FROM ' + JAMES_DATASET + whereSQL([inv, "`TY YTD` = 'Yes'"]) +
        ' GROUP BY ' + item + ' ORDER BY SUM(`Sales Dollars`) DESC LIMIT 1'),
      q('SELECT COUNT(DISTINCT ' + item + ') FROM ' + JAMES_DATASET),
      q('SELECT YEAR(' + d + '), MONTH(' + d + '), COUNT(DISTINCT ' + item + ') FROM ' + JAMES_DATASET +
        whereSQL([inv, inSpan(first(y, m - 12), first(y, m))]) + ' GROUP BY YEAR(' + d + '), MONTH(' + d + ')')
    ]).then(function (res) {
      var c = res[0][0] || [], cur = Number(c[0]) || 0, prior = Number(c[1]) || 0, top = res[1][0];
      var by = {};
      res[3].forEach(function (r) { by[Number(r[0]) + '-' + Number(r[1])] = Number(r[2]) || 0; });
      var trend = [];
      for (var k = 12; k >= 1; k--) { var x = new Date(Date.UTC(y, m - k, 1)); trend.push(by[x.getUTCFullYear() + '-' + (x.getUTCMonth() + 1)] || 0); }
      var change = pctChange(cur, prior);
      return {
        asOf: end,
        stats: [
          { label: 'Items sold, last 52 wks', value: tileCount(cur), change: pctBadge(change), vs: 'vs prior 52' },
          top ? { label: 'Top item YTD (#' + top[0] + ')', value: tileMoney(Number(top[1]) || 0), change: null, vs: '' } : null,
          { label: 'Items on file', value: tileCount(Number(res[2][0] && res[2][0][0]) || 0), change: null, vs: '' }
        ].filter(Boolean),
        kpi: { value: pct(change), label: 'Items sold, last 52 wks vs prior' },
        trend: trend
      };
    });
  });
}

function loadBudgetPulse(view, noun) {
  var b = view.slots.filter(function (s) { return s.bva; })[0].bva, copy = {};
  for (var k in b) copy[k] = b[k];
  copy.noFilters = true;
  return loadBva(copy).then(function (d) {
    var done = d.months.filter(function (m) { return m.ts; });
    if (!done.length) return { empty: 'No ' + d.year + ' sales yet.', stats: [], kpi: { value: '—', label: noun + ' vs budget YTD' }, trend: [] };
    var sum = function (list, key) { return list.reduce(function (s, m) { return s + m[key]; }, 0); };
    var ts = sum(done, 'ts'), tb = sum(done, 'tb'), tm = sum(done, 'tm'), tbm = sum(done, 'tbm'), oo = sum(d.months, 'oo');
    var change = pctChange(ts, tb), now = new Date();
    return {
      asOf: new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())),
      stats: [
        { label: noun + ' YTD', value: tileMoney(ts), change: pctBadge(change), vs: 'vs budget' },
        { label: 'Margin % YTD', value: ts ? (tm / ts * 100).toFixed(1) + '%' : '—', change: ptsBadge(minus(ratio(tm, ts), ratio(tbm, tb))), vs: 'vs budget' },
        { label: 'Open Order $', value: tileMoney(oo), change: null, vs: '' }
      ],
      kpi: { value: pct(change), label: noun + ' vs budget YTD' },
      trend: done.map(function (m) { return m.ts; })
    };
  });
}

function loadForecastPulse() {
  var view = VIEWS.forecast, card = view.slots[0].panels[0].card, a = card.actual, t = card.target;
  var up = view.slots.filter(function (s) { return s.title === 'Details'; })[0].tabs
    .filter(function (x) { return x.title === 'Upcoming Forecast'; })[0].perf;
  var fu = forecastUnitsExpr(FC_INCLUDE_TOGGLE.def), now = new Date(), Y = now.getFullYear();
  var ad = '`' + a.dateColumn + '`', td = '`' + t.dateColumn + '`', from = "'" + Y + "-01-01'";
  var spans = perfSpans(up), last = spans[spans.length - 1], rd = FORECAST_REPORT_DATE;
  var ytd = sqlValue('SELECT MAX(' + ad + ') FROM ' + DATASET + whereSQL([a.where])).then(function (max) {
    var end = max === null ? null : toDay(max);
    if (!end) return null;
    var next = "'" + isoDay(addDays(end, 1)) + "'";
    return sqlRows('SELECT SUM(CASE WHEN (' + a.where + ') AND ' + ad + ' >= ' + from + ' AND ' + ad + ' < ' + next + ' THEN `' + a.column + '` ELSE 0 END), ' +
      'SUM(CASE WHEN (' + t.where + ') AND ' + td + ' >= ' + from + ' AND ' + td + ' < ' + next + ' THEN (' + fu + ') ELSE 0 END) FROM ' + DATASET +
      whereSQL(['((' + a.where + ') OR (' + t.where + '))'])).then(function (rows) {
      var r = rows[0] || [];
      return { end: end, actual: Number(r[0]) || 0, target: Number(r[1]) || 0 };
    });
  });
  var months = sqlRows('SELECT MONTH(' + ad + '), SUM(`' + a.column + '`) FROM ' + DATASET +
    whereSQL([a.where, 'YEAR(' + ad + ') = ' + Y]) + ' GROUP BY MONTH(' + ad + ')');
  var ahead = sqlRows('SELECT SUM(`Forecast Units`) FROM ' + DATASET +
    whereSQL(up.where.concat(rd + " >= '" + perfDay(spans[0].y, spans[0].m) + "' AND " + rd + " < '" + perfDay(last.y, last.m + 1) + "'")));
  return Promise.all([ytd, months, ahead]).then(function (res) {
    var p = res[0];
    if (!p) return { empty: 'No invoices yet this year.', stats: [], kpi: { value: '—', label: 'Invoiced vs forecast YTD' }, trend: [] };
    var by = {};
    res[1].forEach(function (r) { by[Number(r[0])] = Number(r[1]) || 0; });
    var trend = [];
    for (var m = 1; m <= now.getMonth() + 1; m++) trend.push(by[m] || 0);
    var share = p.target ? (p.actual / p.target * 100).toFixed(1) + '%' : '—';
    return {
      asOf: p.end,
      stats: [
        { label: 'Invoiced units YTD', value: tileCount(p.actual), change: null, vs: '' },
        { label: 'Forecast units YTD', value: tileCount(p.target), change: null, vs: '' },
        { label: 'Next 12 months forecast', value: tileCount(Number((res[2][0] || [])[0]) || 0), change: null, vs: '' }
      ],
      kpi: { value: share, label: 'Invoiced vs forecast YTD' },
      trend: trend
    };
  });
}

function loadFrankensteinPulse() {
  var ds = SUPPLIER_DATA, years = [2020, 2021, 2022, 2023, 2024, 2025];
  var cols = ['CB Dollars TYTD', 'CB Dollars LYTD', 'Distribution Dollars TYTD', 'Distribution Dollars LYTD']
    .concat(years.map(function (yr) { return 'CB Dollars ' + yr; }));
  return sqlTable('SELECT COUNT(DISTINCT `Supplier Number`), ' + cols.map(function (c) { return 'SUM(`' + c + '`)'; }).join(', ') + ' FROM ' + ds, ds).then(function (res) {
    var h = res.rows[0] || [], sup = Number(h[0]) || 0, v = function (i) { return Number(h[i + 1]) || 0; };
    if (!sup) return { empty: 'No suppliers yet.', stats: [], kpi: { value: '—', label: 'CB dollars YTD vs LY' }, trend: [] };
    var vsLy = function (ty, ly) { return ly === 0 ? 0 : (ty - ly) / ly; };
    var cb = vsLy(v(0), v(1));
    return {
      asOf: null,
      stats: [
        { label: 'Suppliers', value: tileCount(sup), change: null, vs: '' },
        { label: 'CB dollars YTD', value: tileMoney(v(0)), change: pctBadge(cb), vs: 'vs LY' },
        { label: 'Distribution YTD', value: tileMoney(v(2)), change: v(3) ? pctBadge(vsLy(v(2), v(3))) : null, vs: 'vs LY' }
      ],
      kpi: { value: pct(cb), label: 'CB dollars YTD vs LY' },
      trend: years.map(function (yr, k) { return v(4 + k); })
    };
  });
}

function loadScorecardPulse() {
  var ds = 'purchaseordersprod', now = new Date(), y = now.getFullYear(), m = now.getMonth();
  var first = function (yy, mm) { return isoDay(new Date(Date.UTC(yy, mm, 1))); };
  var lateN = 'COUNT(DISTINCT CASE WHEN ' + PO_LATE + ' THEN `ABC PO Number` END)';
  var dueN = 'COUNT(DISTINCT CASE WHEN `Header Received Date` IS NOT NULL OR CURDATE() > ' + PO_DUE + ' THEN `ABC PO Number` END)';
  var head = sqlTable('SELECT COUNT(DISTINCT `Supplier Number`), SUM(`Invoiced Quantity`), SUM(`Ordered Quantity`), ' + lateN + ', ' + dueN + ', ' +
    "COUNT(DISTINCT CASE WHEN `EDI Compliance` = 'Fully' THEN `Supplier Number` END) FROM " + ds, ds);
  var rd = '`Header Requested Delivery Date`';
  var months = sqlTable('SELECT YEAR(' + rd + '), MONTH(' + rd + '), ' + lateN + ', ' + dueN + ' FROM ' + ds +
    whereSQL([rd + " >= '" + first(y, m - 12) + "' AND " + rd + " < '" + first(y, m) + "'"]) + ' GROUP BY YEAR(' + rd + '), MONTH(' + rd + ')', ds);
  return Promise.all([head, months]).then(function (res) {
    var h = res[0].rows[0] || [], sup = Number(h[0]) || 0;
    if (!sup) return { empty: 'No purchase orders yet.', stats: [], kpi: { value: '—', label: 'Fill rate' }, trend: [] };
    var share = function (a, b) { return b ? (a / b * 100).toFixed(1) + '%' : '—'; };
    var by = {};
    res[1].rows.forEach(function (r) { by[Number(r[0]) + '-' + Number(r[1])] = Number(r[3]) ? Number(r[2]) / Number(r[3]) * 100 : 0; });
    var trend = [];
    for (var k = 12; k >= 1; k--) { var x = new Date(Date.UTC(y, m - k, 1)); trend.push(by[x.getUTCFullYear() + '-' + (x.getUTCMonth() + 1)] || 0); }
    return {
      asOf: new Date(Date.UTC(y, m, now.getDate())),
      stats: [
        { label: 'Suppliers', value: tileCount(sup), change: null, vs: '' },
        { label: 'Late PO %', value: share(Number(h[3]) || 0, Number(h[4]) || 0), change: null, vs: '' },
        { label: 'EDI Fully', value: share(Number(h[5]) || 0, sup), change: null, vs: '' }
      ],
      kpi: { value: share(Number(h[1]) || 0, Number(h[2]) || 0), label: 'Fill rate' },
      trend: trend
    };
  });
}

function loadCompliancePulse() {
  var now = new Date(), y = now.getFullYear(), m = now.getMonth();
  var first = function (yy, mm) { return isoDay(new Date(Date.UTC(yy, mm, 1))); };
  var cards = VIEWS.compliance.slots[0].cards, active = whereSQL(cards[0].where);
  var head = sqlRows('SELECT ' + cards.map(function (c) { return c.value; }).join(', ') + ' FROM ' + DATASET + active);
  var ex = VIEWS.compliance.slots.filter(function (s) { return s.title === 'Exceptions'; })[0].panels[0].list;
  var pending = sqlRows('SELECT COUNT(DISTINCT `Supplier Number`) FROM ' + DATASET + whereSQL(ex.where));
  var cd = '`Supplier Created Date`';
  var made = sqlRows('SELECT YEAR(' + cd + '), MONTH(' + cd + '), COUNT(DISTINCT `Supplier Number`) FROM ' + DATASET +
    whereSQL(["`Line Type` IN ('Supplier Compliance')", cd + " >= '" + first(y, m - 12) + "' AND " + cd + " < '" + first(y, m) + "'"]) +
    ' GROUP BY YEAR(' + cd + '), MONTH(' + cd + ')');
  return Promise.all([head, pending, made]).then(function (res) {
    var h = res[0][0] || [], total = Number(h[0]) || 0;
    if (!total) return { empty: 'No active suppliers yet.', stats: [], kpi: { value: '—', label: 'Suppliers fully compliant' }, trend: [] };
    var share = function (v) { return v === null || v === undefined || isNaN(Number(v)) ? '—' : (Number(v) * 100).toFixed(1) + '%'; };
    var by = {};
    res[2].forEach(function (r) { by[Number(r[0]) + '-' + Number(r[1])] = Number(r[2]) || 0; });
    var trend = [];
    for (var k = 12; k >= 1; k--) { var x = new Date(Date.UTC(y, m - k, 1)); trend.push(by[x.getUTCFullYear() + '-' + (x.getUTCMonth() + 1)] || 0); }
    return {
      asOf: new Date(Date.UTC(y, m, now.getDate())),
      stats: [
        { label: 'Active suppliers', value: tileCount(total), change: null, vs: '' },
        { label: 'Not compliant', value: share(h[2]), change: null, vs: '' },
        { label: 'Pending over 6 months', value: tileCount(Number((res[1][0] || [])[0]) || 0), change: null, vs: '' }
      ],
      kpi: { value: share(h[1]), label: 'Suppliers fully compliant' },
      trend: trend
    };
  });
}

function loadOpenSalesPulse() {
  var now = new Date(), m = now.getMonth(), next = (m + 1) % 12;
  return loadCalendar(OPEN_SALES).then(function (d) {
    var totals = MONTHS.map(function (x, i) { return d.rows.reduce(function (s, r) { return s + r.months[i]; }, 0); });
    var all = totals.reduce(function (s, v) { return s + v; }, 0);
    if (!d.rows.length) return { empty: 'No open sales match the filters.', stats: [], kpi: { value: '—', label: 'Open sales total' }, trend: [] };
    return {
      asOf: new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())),
      stats: [
        { label: CAL_MONTHS[m] + ' open sales', value: tileMoney(totals[m]), change: null, vs: '' },
        { label: CAL_MONTHS[next] + ' open sales', value: tileMoney(totals[next]), change: null, vs: '' },
        { label: 'Business units', value: String(d.rows.length), change: null, vs: '' }
      ],
      kpi: { value: tileMoney(all), label: 'Open sales total' },
      trend: totals
    };
  });
}
var pulseData = {};

function pctBadge(f) { return f === null || isNaN(f) ? null : { up: f >= 0, text: (Math.abs(f) * 100).toFixed(1) + '%' }; }
function ptsBadge(d) { return d === null || isNaN(d) ? null : { up: d >= 0, text: (Math.abs(d) * 100).toFixed(1) + ' pts' }; }

function loadInvoicePulse(where) {
  var dollars = { dateColumn: 'Invoice Date', value: 'SUM(`Invoiced Dollars`)', where: where, noFilters: true };
  var members = { dateColumn: 'Invoice Date', value: 'COUNT(DISTINCT `Parent Member Number`)', where: where, noFilters: true };
  return Promise.all([loadYearToDate(dollars), loadYearToDate(members), loadMonthly(dollars)]).then(function (res) {
    var inv = res[0], mem = res[1], mo = res[2];
    if (!inv) return { empty: 'No invoices yet.', stats: [], kpi: { value: '—', label: 'Invoiced YTD vs LY' }, trend: [] };
    var change = pctChange(inv.current, inv.prior), last = mo && mo.months[mo.months.length - 1];
    return {
      asOf: inv.end,
      stats: [
        { label: 'Invoiced YTD', value: tileMoney(inv.current), change: pctBadge(change), vs: 'vs LY' },
        mem ? { label: 'Members YTD', value: count(mem.current), change: pctBadge(pctChange(mem.current, mem.prior)), vs: 'vs LY' } : null,
        last ? { label: MONTHS[last.m - 1] + ' to date', value: tileMoney(last.y0), change: pctBadge(last.v1), vs: 'vs LY' } : null
      ].filter(Boolean),
      kpi: { value: pct(change), label: 'Invoiced YTD vs LY' },
      trend: mo ? mo.months.slice(0, mo.months.length > 2 ? -1 : undefined).map(function (m) { return m.y0; }) : []
    };
  });
}

function loadSalesInvPulse() {
  var now = new Date(), y = now.getFullYear(), m = now.getMonth();
  var first = function (yy, mm) { return isoDay(new Date(Date.UTC(yy, mm, 1))); };
  var d = '`Invoice Date`', base = ["`Order Class` = 'Warehouse'",
    "(CASE WHEN `ABC Invoice ID` LIKE 'FIT%' AND IFNULL(`ABC Item ID`, '') = '' THEN 'Yes' ELSE 'No' END) = 'No'"];
  var sales = sqlRows('SELECT YEAR(' + d + '), MONTH(' + d + '), SUM(`Invoiced Quantity`) FROM ' + DATASET +
    whereSQL(base.concat("`Line Type` = 'Sales Invoice'", d + " >= '" + first(y - 1, m - 1) + "' AND " + d + " < '" + first(y, m) + "'")) +
    ' GROUP BY YEAR(' + d + '), MONTH(' + d + ')');
  var fd = '`Forecast Date`';
  var other = sqlRows('SELECT SUM(CASE WHEN `Line Type` = \'Forecast\' AND ' + fd + " >= '" + first(y, m) + "' AND " + fd + " < '" + first(y, m + 1) + "' THEN `Forecast Units` ELSE 0 END), " +
    "SUM(CASE WHEN `Line Type` = 'Purchase Order' AND `Order Status` = 'Open Order' AND `Line Status` = 'Open Order' THEN `Ordered Quantity` ELSE 0 END) FROM " + DATASET +
    whereSQL(base.concat("`Line Type` IN ('Forecast', 'Purchase Order')")));
  return Promise.all([sales, other]).then(function (res) {
    var by = {};
    res[0].forEach(function (r) { by[Number(r[0]) + '-' + Number(r[1])] = Number(r[2]) || 0; });
    var at = function (k) { var x = new Date(Date.UTC(y, m - k, 1)); return by[x.getUTCFullYear() + '-' + (x.getUTCMonth() + 1)] || 0; };
    var lm = new Date(Date.UTC(y, m - 1, 1)), lmName = MONTHS[lm.getUTCMonth()];
    var cur = at(1), prior = at(13), change = pctChange(cur, prior), o = res[1][0] || [];
    var trend = [];
    for (var k = 12; k >= 1; k--) trend.push(at(k));
    return {
      asOf: new Date(Date.UTC(y, m, 0)),
      stats: [
        { label: lmName + ' units sold', value: tileCount(cur), change: pctBadge(change), vs: 'vs LY' },
        { label: MONTHS[m] + ' forecast units', value: tileCount(Number(o[0]) || 0), change: null, vs: '' },
        { label: 'Open PO units', value: tileCount(Number(o[1]) || 0), change: null, vs: '' }
      ],
      kpi: { value: pct(change), label: 'Warehouse units ' + lmName + ' vs LY' },
      trend: trend
    };
  });
}

function loadDistPulse() {
  var bare = function (c) { var copy = {}; for (var k in c) copy[k] = c[k]; copy.noFilters = true; return copy; };
  return Promise.all([loadYearToDate(bare(DIST_CARDS[0])), loadYearToDate(bare(DIST_CARDS[1])),
    loadYearToDate(bare(DIST_CARDS[4])), loadMonthly(bare(DIST_CHARTS[0]))]).then(function (res) {
    var inv = res[0], units = res[1], mp = res[2], mo = res[3];
    if (!inv) return { empty: 'No invoices yet.', stats: [], kpi: { value: '—', label: 'Invoiced YTD vs LY' }, trend: [] };
    var change = pctChange(inv.current, inv.prior);
    return {
      asOf: inv.end,
      stats: [
        { label: 'Invoiced YTD', value: tileMoney(inv.current), change: pctBadge(change), vs: 'vs LY' },
        units ? { label: 'Units YTD', value: tileCount(units.current), change: pctBadge(pctChange(units.current, units.prior)), vs: 'vs LY' } : null,
        mp ? { label: 'Margin % YTD', value: (mp.current * 100).toFixed(1) + '%', change: ptsBadge(mp.current - mp.prior), vs: 'vs LY' } : null
      ].filter(Boolean),
      kpi: { value: pct(change), label: 'Invoiced YTD vs LY' },
      trend: mo ? mo.months.slice(0, mo.months.length > 2 ? -1 : undefined).map(function (m) { return m.y0; }) : []
    };
  });
}

function loadJamesPulse() {
  var p = jamesPeriod({}), d = '`' + JAMES_DATE + '`';
  var sums = [caseWhen(INVOICE, 'Sales Dollars', true), caseWhen(BUDGET, 'Sales Dollars', true),
    caseWhen(INVOICE, 'Margin Dollars', true), caseWhen(BUDGET, 'Margin Dollars', true)];
  return sqlTable('SELECT ' + d + ', ' + sums.map(function (s) { return 'SUM(' + s + ')'; }).join(', ') + ' FROM ' + JAMES_DATASET +
    whereSQL([jamesSpanSQL(p.ty)]) + ' GROUP BY ' + d + ' ORDER BY ' + d, JAMES_DATASET).then(function (res) {
    var days = res.rows.map(function (r) { return { date: r[0], s: Number(r[1]) || 0, b: Number(r[2]) || 0, m: Number(r[3]) || 0, mb: Number(r[4]) || 0 }; });
    if (!days.length) return { empty: 'No sales yet for ' + monthYear(p.year, p.month) + '.', stats: [], kpi: { value: '—', label: 'Sales vs budget MTD' }, trend: [] };
    var t = days.reduce(function (a, x) { return { s: a.s + x.s, b: a.b + x.b, m: a.m + x.m, mb: a.mb + x.mb }; }, { s: 0, b: 0, m: 0, mb: 0 });
    var last = days[days.length - 1], lastDay = toDay(last.date);
    var margin = ratio(t.m, t.s), change = pctChange(t.s, t.b);
    return {
      asOf: lastDay,
      stats: [
        { label: 'Sales MTD', value: tileMoney(t.s), change: pctBadge(change), vs: 'vs budget' },
        { label: 'Margin % MTD', value: margin === null ? '—' : (margin * 100).toFixed(1) + '%', change: ptsBadge(minus(margin, ratio(t.mb, t.b))), vs: 'vs budget' },
        { label: lastDay ? 'Sales ' + dayLabel(lastDay) : 'Last day', value: tileMoney(last.s), change: pctBadge(pctChange(last.s, last.b)), vs: 'vs budget' }
      ],
      kpi: { value: pct(change), label: 'Sales vs budget MTD' },
      trend: days.map(function (x) { return x.s; })
    };
  });
}

function loadPulses() {
  var hasDomo = window.domo && typeof domo.post === 'function';
  var keys = Object.keys(PULSES).filter(function (key) {
    return !MOBILE || REPORTS.some(function (r, i) { return r.pulse === key && mobileAllowed(i); });
  });
  keys.forEach(function (key) {
    var put = function (d) { pulseData[key] = d; drawPulse(key); };
    if (!hasDomo) { put('nodomo'); return; }
    PULSES[key]().then(put, function (err) { console.error('Tile numbers failed:', key, err); put('error'); });
  });
}

var DU = window.DatasetUpdated || null;
var datasetUpdated = {}, updatedAt = 0, UPDATED_TTL = 5 * 60 * 1000, updatedRun = 0;
function formatCentral(d) { return DU ? DU.format(d) : d.toLocaleString(); }

function loadUpdated() {
  if (!DU || !DU.available()) { drawUpdated(); return; }
  if (Date.now() - updatedAt < UPDATED_TTL) { drawUpdated(); return; }
  updatedAt = Date.now();
  DU.reset();
  var run = ++updatedRun, aliases = {};
  REPORTS.forEach(function (r, i) {
    if (mobileAllowed(i)) (r.datasets || []).forEach(function (a) { aliases[a] = true; });
  });
  datasetUpdated = {};
  drawUpdated();
  Object.keys(aliases).forEach(function (a) {
    DU.load(a).then(function (d) {
      if (run !== updatedRun) return;
      datasetUpdated[a] = d;
      drawUpdated();
    });
  });
}

function tileUpdated(r) {
  var list = r.datasets || [];
  if (!list.length) return { text: '—', title: 'No dataset listed for this report' };
  if (!DU) return { text: 'Update time unavailable', title: 'dataset-updated.js did not load' };
  if (!DU.available()) return { text: 'Shows in Domo', title: 'Update times show when this app runs in Domo' };
  var latest = null, pending = false;
  var lines = list.map(function (a) {
    var d = datasetUpdated[a];
    if (d === undefined) { pending = true; return a + ': checking…'; }
    if (d && (!latest || d > latest)) latest = d;
    return a + ': ' + (d ? formatCentral(d) : 'not available');
  });
  var title = 'Latest update of ' + (list.length === 1 ? 'its dataset' : 'its ' + list.length + ' datasets') + ':\n' + lines.join('\n');
  if (latest) return { text: formatCentral(latest), title: title, partial: pending };
  return { text: pending ? 'Checking…' : 'Update time unavailable', title: title };
}
function stampHTML(text) {
  var m = /^(\d{2}\/\d{2}\/\d{4}) (.+)$/.exec(text);
  return m ? '<span class="card__updated-date">' + esc(m[1]) + '</span><span class="card__updated-clock">' + esc(m[2]) + '</span>'
    : '<span class="card__updated-date">' + esc(text) + '</span>';
}
function updatedHTML(r, i) {
  var u = tileUpdated(r);
  return '<div class="card__updated" data-updated="' + i + '" title="' + esc(u.title) + '">' +
    '<span class="card__updated-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span>' +
    '<span class="card__updated-label">Data updated</span><span class="card__updated-time">' + stampHTML(u.text) + '</span></div>';
}
function drawUpdated() {
  Array.prototype.forEach.call(els.grid.querySelectorAll('.card__updated[data-updated]'), function (el) {
    var u = tileUpdated(REPORTS[+el.getAttribute('data-updated')]);
    el.title = u.title;
    el.querySelector('.card__updated-time').innerHTML = stampHTML(u.text);
  });
}

function pulseBodyHTML(r) {
  var d = pulseData[r.pulse];
  if (d === 'nodomo') return '<p class="pulse__note">Live numbers show when this app runs in Domo.</p>';
  if (d === 'error') return '<p class="pulse__note">Live numbers could not load. Open the report for details.</p>';
  if (!d) {
    return '<ul class="pulse is-loading" aria-label="Loading live numbers">' +
      new Array(4).join('<li><span class="pulse__label">&nbsp;</span><span class="pulse__value">&nbsp;</span></li>') + '</ul>';
  }
  if (d.empty) return '<p class="pulse__note">' + esc(d.empty) + '</p>';
  return '<ul class="pulse">' + d.stats.map(function (s) {
      return '<li><span class="pulse__label">' + esc(s.label) + '</span><span class="pulse__value">' + esc(s.value) + '</span>' +
        (s.change ? '<span class="pulse__chg">' + trendBadge({ up: s.change.up, change: s.change.text }) + '<span class="pulse__vs">' + esc(s.vs) + '</span></span>' : '') + '</li>';
    }).join('') + '</ul>';
}

function cardKpiHTML(r) {
  var d = r.pulse ? pulseData[r.pulse] : null;
  if (!r.pulse) return '<div class="kpi"><div class="kpi__value">' + esc(r.kpi.value) + '</div><div class="kpi__label">' + esc(r.kpi.label) + trendBadge(r.kpi) + '</div></div>';
  var kpi = d && typeof d === 'object' ? d.kpi : { value: '—', label: 'Live' };
  return '<div class="kpi"><div class="kpi__value">' + esc(kpi.value) + '</div><div class="kpi__label">' + esc(kpi.label) + '</div></div>';
}
function cardSparkHTML(r) {
  var d = r.pulse ? pulseData[r.pulse] : null;
  var values = !r.pulse ? r.trend : d && typeof d === 'object' && d.trend.length > 1 ? d.trend : [0, 0];
  return sparkline(values, { stroke: '#14284b', fill: '#c3e3eb' });
}

function drawPulse(key) {
  REPORTS.forEach(function (r, i) {
    if (r.pulse !== key) return;
    var card = els.grid.querySelector('.card[data-index="' + i + '"]');
    if (!card) return;
    card.querySelector('.pulse-wrap').innerHTML = pulseBodyHTML(r);
    card.querySelector('.kpi').outerHTML = cardKpiHTML(r);
    card.querySelector('.spark').outerHTML = cardSparkHTML(r);
  });
}

function subLinks(r) { var l = r.sublinks && window[r.sublinks]; return l && l.length ? l : null; }
function subLinksHTML(r) {
  var dir = r.page.replace(/[^/]*$/, '');
  return '<ul class="points points--links" aria-label="' + esc(r.title) + ' reports">' + subLinks(r).map(function (s, n) {
    var href = s.page ? dir + s.page : r.page + '#' + encodeURIComponent(s.id);
    return '<li><a class="card__sublink" href="' + esc(href) + '" data-sublink>' +
      '<span class="card__sublink-n" aria-hidden="true">' + (n + 1) + '</span>' +
      '<span class="card__sublink-t">' + esc(s.title) + '</span>' +
      '<span class="card__sublink-go" aria-hidden="true">' + ARROW + '</span></a></li>';
  }).join('') + '</ul>';
}

function cardHTML(r, i) {
  var on = inUse(r);
  var linksOnly = !!subLinks(r), live = on && !linksOnly;
  return (
    '<article class="card card--' + esc(r.category) + (on ? '' : ' is-off') + (linksOnly ? ' card--links' : '') + '"' +
      (linksOnly ? '' : ' tabindex="' + (on ? 0 : -1) + '"') + ' data-index="' + i + '"' +
      (linksOnly ? ' aria-label="' + esc(r.title) + '"' : ' aria-labelledby="card-title-' + i + '"') + (on ? '' : ' aria-disabled="true"') + '>' +
      '<div class="card__band">' +
        (live ? pinButton(i, 'pin') : '') +
        '<span class="card__cat">' + esc(CATEGORIES[r.category]) + '</span>' +
        '<span class="card__num" aria-hidden="true">' + pad(i + 1) + '</span>' +
        emblem(r.icon, 'emblem--card') +
      '</div>' +
      '<div class="card__body">' +
        (linksOnly ? '' : '<h2 class="card__title" id="card-title-' + i + '">' + esc(r.title) +
          (r.status ? ' <span class="card__status">' + esc(r.status) + '</span>' : '') + '</h2>') +
        (subLinks(r) ? subLinksHTML(r)
          : '<ul class="card__bullets">' + (r.bullets || []).map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>') +
      '</div>' +
      '<div class="card__foot">' +
        updatedHTML(r, i) +
        (linksOnly ? ''
          : on
          ? '<button type="button" class="card__copy" data-copy="' + i + '" title="Copy takeaways" aria-label="Copy takeaways for ' + esc(r.title) + '">' + COPY + '</button>' +
            '<span class="card__open" aria-hidden="true">' + ARROW + '</span>'
          : '<span class="card__soon">Not in use</span>') +
      '</div>' +
    '</article>'
  );
}

var GUIDE_WORDS = ['user', 'guide', 'help', 'start', 'here', 'tour', 'how', 'tutorial', 'getting', 'started', 'manual', 'instructions'];
function guideWord(w) { return GUIDE_WORDS.some(function (g) { return g.indexOf(w) === 0; }); }
function showGuideTile() {
  if (MOBILE || typeof window.guideTileHTML !== 'function' || state.category !== 'all') return false;
  var t = searchTerms();
  if (!t.pos.length) return !t.neg.some(guideWord);
  return t.pos.every(guideWord);
}

function tilesHTML(list) {
  var done = {};
  return list.map(function (x) {
    var key = x.r.pair;
    if (!key) return cardHTML(x.r, x.i);
    if (done[key]) return '';
    done[key] = true;
    var mates = list.filter(function (y) { return y.r.pair === key; });
    if (mates.length < 2) return cardHTML(x.r, x.i);
    var p = PAIRS[key];
    return '<div class="pairgroup' + (p.stem ? ' pairgroup--stem' : '') + '" role="group" aria-labelledby="pair-' + key + '">' +
      '<div class="pairgroup__head"><span class="pairgroup__title" id="pair-' + key + '">' + esc(p.title) + '</span>' +
        (p.note ? '<span class="pairgroup__note">' + esc(p.note) + '</span>' : '') + '</div>' +
      '<div class="pairgroup__cards">' + mates.map(function (y) { return cardHTML(y.r, y.i); }).join('') +
        (p.stem ? '<span class="pairgroup__stem" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>' : '') +
      '</div>' +
    '</div>';
  }).join('');
}

function render(sift) {
  var again = !!siftState.layer;
  var from = sift && canSift() ? siftCapture() : null;
  stopSift();
  var list = filtered(), guide = showGuideTile();
  els.grid.className = 'grid' + (state.view === 'list' ? ' is-list' : '');
  els.grid.innerHTML = (guide ? window.guideTileHTML() : '') + tilesHTML(list);
  highlightHits(els.grid);
  els.empty.hidden = list.length > 0 || guide;
  els.empty.querySelector('p').textContent = state.category === 'pinned' && !state.query ? 'No pinned reports yet. Select the star on a report to pin it.' : 'No matches';
  els.count.innerHTML = '<strong>' + list.length + '</strong> of ' + REPORTS.length + ' reports';
  if (from) runSift(from, list, again);
}

var siftState = { layer: null, timers: [] };

function canSift() {
  return typeof Element.prototype.animate === 'function' &&
    !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function stopSift() {
  siftState.timers.forEach(clearTimeout);
  siftState.timers = [];
  if (siftState.layer) siftState.layer.remove();
  siftState.layer = null;
  Array.prototype.forEach.call(els.grid.querySelectorAll('.is-sifting'), function (c) { c.classList.remove('is-sifting'); });
}

function siftCapture() {
  var from = {};
  Array.prototype.forEach.call(els.grid.querySelectorAll('.card[data-index]:not(.is-sifting)'), function (c) {
    var r = c.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    from[c.getAttribute('data-index')] = { rect: r, el: c.cloneNode(true) };
  });
  return from;
}

function runSift(from, list, again) {
  var pool = REPORTS.map(function (r, i) { return i; }).filter(inCategory);
  if (!pool.length) return;
  var hits = {};
  list.forEach(function (x) { hits[x.i] = true; });

  var layer = document.createElement('div');
  layer.className = 'sift';
  layer.setAttribute('aria-hidden', 'true');
  layer.inert = true;
  layer.innerHTML = '<div class="sift__back"></div><div class="' + els.grid.className + ' sift__cards"></div>' +
    '<div class="sift__front"><span class="sift__label"></span><span class="sift__count"></span></div>';
  document.body.appendChild(layer);
  siftState.layer = layer;

  var FW = 280, BACK_H = 236, FRONT_H = 150;
  var tb = document.querySelector('.toolbar').getBoundingClientRect();
  var g = els.grid.getBoundingClientRect();
  var top = Math.max(tb.bottom, 0) + 24;
  var cx = Math.min(Math.max((g.left + g.right) / 2, FW / 2 + 8), window.innerWidth - FW / 2 - 8);
  var bottom = Math.max(top + BACK_H + 20, (top + window.innerHeight) / 2 + BACK_H / 2);
  var back = layer.querySelector('.sift__back'), front = layer.querySelector('.sift__front');
  back.style.cssText = 'left:' + (cx - FW / 2) + 'px;top:' + (bottom - BACK_H) + 'px';
  front.style.cssText = 'left:' + (cx - FW / 2) + 'px;top:' + (bottom - FRONT_H) + 'px';
  var q = state.query.trim(), countEl = layer.querySelector('.sift__count'), found = 0;
  layer.querySelector('.sift__label').textContent = q ? '“' + q + '”' : 'All reports';
  countEl.textContent = 'Sifting ' + pool.length + ' report' + (pool.length === 1 ? '' : 's');

  var box = layer.querySelector('.sift__cards');
  var first = els.grid.querySelector('.card[data-index]');
  var stdW = first ? first.offsetWidth : 260;
  var n = pool.length, STEP = Math.max(60, Math.min(130, 1000 / n));
  var GATHER = 420, T0 = GATHER + 120, PEAK = 170, HOLD = 70, DEAL = 460, SINK = 240;
  var finish = 0;

  pool.forEach(function (i, k) {
    var real = hits[i] ? els.grid.querySelector('.card[data-index="' + i + '"]') : null;
    var src = from[i];
    var el = real ? real.cloneNode(true) : src ? src.el : cardFromHTML(i);
    Array.prototype.forEach.call(el.querySelectorAll('[id]'), function (x) { x.removeAttribute('id'); });
    var w = real ? real.offsetWidth : src ? src.rect.width : stdW;
    el.style.width = w + 'px';
    box.appendChild(el);
    var h = el.offsetHeight;
    var s = Math.min(200 / w, 230 / h, 1);
    var op = el.classList.contains('is-off') ? 0.5 : 1;
    var tf = function (x, y, rot, sc) {
      return 'translate(' + (x - w / 2) + 'px,' + (y - h / 2) + 'px) rotate(' + rot + 'deg) scale(' + sc + ')';
    };
    var px = cx + ((k % 3) - 1) * 4, py = bottom - 22 - h * s / 2 + (k % 2) * 3;
    var rot = ((k * 7) % 9 - 4) * 0.7, z = n - k;
    var pile = tf(px, py, rot, s), lift = tf(px, py - h * s * 0.6, 0, s * 1.06);
    var start = src
      ? { transform: tf(src.rect.left + src.rect.width / 2, src.rect.top + src.rect.height / 2, 0, src.rect.width / w), opacity: op }
      : { transform: tf(px, py + 60, rot, s), opacity: 0 };
    var gs = k * 18, ls = T0 + k * STEP, lp = ls + PEAK;
    var frames = [
      [0, start.transform, start.opacity, z],
      [gs, start.transform, start.opacity, z, 'cubic-bezier(.5,0,.2,1)'],
      [gs + GATHER, pile, op, z],
      [ls, pile, op, z, 'cubic-bezier(.3,0,.2,1)']
    ];
    if (real) {
      var r = real.getBoundingClientRect();
      frames.push([lp, lift, op, 500], [lp + HOLD, lift, op, 500, 'cubic-bezier(.4,0,.1,1)'],
        [lp + HOLD + DEAL, tf(r.left + r.width / 2, r.top + r.height / 2, 0, 1), op, 500]);
      real.classList.add('is-sifting');
      siftState.timers.push(setTimeout(function () {
        found++;
        countEl.textContent = found + ' found';
      }, lp));
    } else {
      frames.push([lp, lift, op, z, 'ease-in'], [lp + SINK, tf(px, py + 50, rot, s), 0, z]);
    }
    var total = frames[frames.length - 1][0];
    finish = Math.max(finish, total);
    var anim = el.animate(frames.map(function (f) {
      var kf = { offset: f[0] / total, transform: f[1], opacity: f[2], zIndex: String(f[3]) };
      if (f[4]) kf.easing = f[4];
      return kf;
    }), { duration: total, fill: 'forwards' });
    anim.onfinish = function () {
      if (real) real.classList.remove('is-sifting');
      el.remove();
    };
  });

  var out = T0 + (n - 1) * STEP + PEAK + SINK, folderEnd = out + 300;
  [back, front].forEach(function (f) {
    f.animate([
      { offset: 0, opacity: again ? 1 : 0, transform: again ? 'none' : 'translateY(24px)' },
      { offset: again ? 0 : 260 / folderEnd, opacity: 1, transform: 'none' },
      { offset: out / folderEnd, opacity: 1, transform: 'none' },
      { offset: 1, opacity: 0, transform: 'translateY(16px)' }
    ], { duration: folderEnd, fill: 'forwards' });
  });
  siftState.timers.push(setTimeout(stopSift, Math.max(finish, folderEnd) + 50));
}

function cardFromHTML(i) {
  var tmp = document.createElement('div');
  tmp.innerHTML = cardHTML(REPORTS[i], i);
  return tmp.firstChild;
}

function renderHeroStats() {
  var stats = [
    { v: REPORTS.length, l: 'Reports' },
    { v: Object.keys(CATEGORIES).filter(function (k) { return REPORTS.some(function (r) { return r.category === k; }); }).length, l: 'Categories' }
  ];
  document.getElementById('heroStats').innerHTML = stats.map(function (s) {
    return '<li><strong>' + esc(s.v) + '</strong><span>' + esc(s.l) + '</span></li>';
  }).join('');
  document.getElementById('today').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

function openReport(i) {
  var r = REPORTS[i];
  if (!r) return;
  if (!mobileAllowed(i)) { toast(MOBILE_BLOCKED_MSG); return; }
  stopSift();
  if (!inUse(r)) { toast(r.title + ' is not in use yet'); return; }
  if (r.view) {
    if (state.openIndex !== -1) closeReport();
    recordView(i);
    showView(i);
    return;
  }
  if (r.page) {
    recordView(i);
    window.location.href = r.page;
    return;
  }
  if (state.openIndex === -1) state.lastFocus = document.activeElement;
  if (state.openIndex !== i) recordView(i);
  state.openIndex = i;
  els.dlgBody.innerHTML =
    '<div class="dlg__hero card--' + esc(r.category) + '">' +
      emblem(r.icon, 'emblem--dialog') +
      '<div>' +
        '<div class="dlg__meta"><span class="tag tag--num">' + pad(i + 1) + ' / ' + REPORTS.length + '</span><span class="tag">' + esc(CATEGORIES[r.category]) + '</span></div>' +
        '<h2 class="dlg__title" id="dlgTitle">' + esc(r.title) + '</h2>' +
        '<p class="dlg__summary">' + esc(r.summary) + '</p>' +
      '</div>' +
    '</div>' +
    '<div class="dlg__grid">' +
      '<div><h3 class="dlg__h">Takeaways</h3><ul class="points">' +
        r.points.map(function (p, n) { return '<li data-n="' + (n + 1) + '">' + rich(p) + '</li>'; }).join('') +
      '</ul></div>' +
      '<aside class="kpi-panel">' +
        '<div class="kpi__label">' + esc(r.kpi.label) + '</div>' +
        '<div class="kpi__value">' + esc(r.kpi.value) + ' ' + trendBadge(r.kpi) + '</div>' +
        sparkline(r.trend, { stroke: '#c3e3eb', fill: '#c3e3eb' }) +
        '<dl><dt>Cadence</dt><dd>' + esc(r.cadence) + '</dd><dt>Owner</dt><dd>' + esc(r.owner) + '</dd><dt>Updated</dt><dd>' + esc(r.updated) + '</dd></dl>' +
      '</aside>' +
    '</div>' +
    '<div class="dlg__actions">' +
      (r.link ? '<button type="button" class="btn btn--primary" data-action="go">Open ' + ARROW + '</button>' : '') +
      '<button type="button" class="btn btn--ghost" data-action="copy" title="Copy takeaways (C)">' + COPY + 'Copy takeaways</button>' +
      '<button type="button" class="btn btn--ghost' + (isPinned(i) ? ' is-pinned' : '') + '" data-action="pin" aria-pressed="' + isPinned(i) + '" title="Pin (P)">' + STAR + (isPinned(i) ? 'Pinned' : 'Pin') + '</button>' +
      '<div class="dlg__nav">' +
        '<button type="button" class="btn btn--ghost" data-action="prev" aria-label="Previous report">&larr; Prev</button>' +
        '<button type="button" class="btn btn--ghost" data-action="next" aria-label="Next report">Next &rarr;</button>' +
      '</div>' +
    '</div>';
  els.overlay.hidden = false;
  document.body.classList.add('is-locked');
  els.dialog.scrollTop = 0;
  els.dialog.focus();
}

function closeReport() {
  els.overlay.hidden = true;
  document.body.classList.remove('is-locked');
  state.openIndex = -1;
  if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
}

function step(dir) {
  openReport((state.openIndex + dir + REPORTS.length) % REPORTS.length);
}

function goToReport(r) {
  if (window.domo && typeof domo.navigate === 'function') domo.navigate(r.link, false);
  else window.open(r.link, '_blank', 'noopener');
}

els.chips.addEventListener('click', function (e) {
  var b = e.target.closest('.chip');
  if (!b) return;
  state.category = b.getAttribute('data-cat');
  renderChips();
  render();
});

var searchTimer = null;
els.search.addEventListener('input', function () {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(function () {
    var before = filtered().map(function (x) { return x.i; }).join();
    state.query = els.search.value;
    render(filtered().map(function (x) { return x.i; }).join() !== before);
  }, 250);
});

document.querySelector('.viewtoggle').addEventListener('click', function (e) {
  var b = e.target.closest('button');
  if (!b) return;
  state.view = b.getAttribute('data-view');
  Array.prototype.forEach.call(this.querySelectorAll('button'), function (btn) {
    var on = btn === b;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', on);
  });
  render();
});

els.grid.addEventListener('click', function (e) {
  var pin = e.target.closest('[data-pin]');
  if (pin) { togglePin(Number(pin.getAttribute('data-pin'))); return; }
  var copy = e.target.closest('[data-copy]');
  if (copy) { copyReport(Number(copy.getAttribute('data-copy'))); return; }
  if (e.target.closest('[data-sublink]')) return;
  var c = e.target.closest('.card');
  if (c && c.classList.contains('card--links')) return;
  if (c && c.hasAttribute('data-guide')) { window.openGuide(); return; }
  if (c) openReport(Number(c.getAttribute('data-index')));
});
els.grid.addEventListener('keydown', function (e) {
  var c = e.target.closest('.card');
  if (c && e.target === c && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    if (c.hasAttribute('data-guide')) window.openGuide();
    else openReport(Number(c.getAttribute('data-index')));
  }
});

document.getElementById('recentList').addEventListener('click', function (e) {
  var b = e.target.closest('.recent__item');
  if (b) openReport(Number(b.getAttribute('data-index')));
});
document.getElementById('recentClear').addEventListener('click', function () {
  recent = [];
  saveRecent();
  renderRecent();
  toast('Cleared recently viewed');
});

document.getElementById('clearSearch').addEventListener('click', function () {
  clearTimeout(searchTimer);
  state.query = '';
  state.category = 'all';
  els.search.value = '';
  renderChips();
  render(true);
});

function bindFilterEvents(filtersEl) {
  filtersEl.addEventListener('click', function (e) {
    var btn = e.target.closest('.msel__btn');
    if (btn && btn.closest('[data-mgsel]')) return;
    if (btn) {
      var n = +btn.parentNode.getAttribute('data-filter');
      if (openFilter && openFilter.n === n) closeFilterPanel(true);
      else openFilterPanel(n);
      return;
    }
    var act = e.target.closest('[data-act]');
    if (act && openFilter && act.getAttribute('data-act') === 'apply') {
      closeFilterPanel(true);
      return;
    }
    if (act && openFilter && act.getAttribute('data-act') === 'clear') {
      openFilter.draft = {};
      drawFilterList();
      return;
    }
    if (act && openFilter) {
      var q = act.closest('.msel').querySelector('.msel__search').value;
      var vals = act.getAttribute('data-act') === 'all' ? filterShown(openFilter.n) : filterMatches(openFilter.n, q);
      vals.forEach(function (v) { openFilter.draft[v] = true; });
      drawFilterList();
    }
  });
  filtersEl.addEventListener('change', function (e) {
    if (!openFilter || e.target.type !== 'checkbox') return;
    if (e.target.checked) openFilter.draft[e.target.value] = true;
    else delete openFilter.draft[e.target.value];
  });
  filtersEl.addEventListener('input', function (e) {
    if (e.target.classList.contains('msel__search')) drawFilterList();
  });
  filtersEl.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openFilter) { e.stopPropagation(); closeFilterPanel(true); }
  });
}
bindFilterEvents(document.getElementById('filters'));
bindFilterEvents(document.getElementById('kpiRow'));
document.getElementById('filters').addEventListener('click', function (e) {
  var b = e.target.closest('.mbtn');
  if (!b) return;
  if (openFilter) closeFilterPanel(false);
  var col = filterDef(+b.getAttribute('data-mfilter')).column, m = b.getAttribute('data-m');
  var sel = (state.filters[col] || []).slice(), at = sel.indexOf(m);
  if (!m) sel = [];
  else if (at === -1) sel.push(m);
  else sel.splice(at, 1);
  sel.sort(function (a, c) { return a - c; });
  if (sel.length && sel.length < 12) state.filters[col] = sel;
  else delete state.filters[col];
  updateFilterUI();
  if (state.page !== -1) renderSummary();
  refreshFilterScopes();
});
function outsideOpenFilter(target) {
  return !target.closest('.msel[data-filter="' + openFilter.n + '"]') && !target.closest('#filtersReset, #filtersClearAll');
}
document.addEventListener('mousedown', function (e) {
  if (openFilter && outsideOpenFilter(e.target)) closeFilterPanel();
});
document.addEventListener('focusin', function (e) {
  if (openFilter && outsideOpenFilter(e.target)) closeFilterPanel();
});
function clearAllFilters() {
  if (openFilter) closeFilterPanel(false, true);
  state.filters = {};
  filterScope = [];
  scopeRun++;
  updateFilterUI();
  if (state.page !== -1) renderSummary();
  toast('Filters cleared');
}
document.getElementById('filtersReset').addEventListener('click', function () {
  if (pageRange()) { viewRanges[pageView()] = null; syncDateRange(); }
  clearAllFilters();
});
document.getElementById('filtersClearAll').addEventListener('click', clearAllFilters);

var drEl = { box: document.getElementById('dateRange'), from: document.getElementById('drFrom'), to: document.getElementById('drTo'),
  status: document.getElementById('drStatus'), apply: document.getElementById('drApply'), reset: document.getElementById('drReset') };
function drToday() { var n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())); }
function drPresetRange(key) {
  var t = drToday(), y = t.getUTCFullYear(), m = t.getUTCMonth();
  if (key === 'ytd') return { start: new Date(Date.UTC(y, 0, 1)), end: t };
  if (key === 'mtd') return { start: new Date(Date.UTC(y, m, 1)), end: t };
  if (key === 'lastMonth') return { start: new Date(Date.UTC(y, m - 1, 1)), end: new Date(Date.UTC(y, m, 0)) };
  if (key === 'lastQuarter') { var q = Math.floor(m / 3) * 3; return { start: new Date(Date.UTC(y, q - 3, 1)), end: new Date(Date.UTC(y, q, 0)) }; }
  if (key === 'last12') return { start: addDays(yearAgo(t), 1), end: t };
  if (key === 'lastYear') return { start: new Date(Date.UTC(y - 1, 0, 1)), end: new Date(Date.UTC(y - 1, 11, 31)) };
  return null;
}
function syncDateRange() {
  var cfg = rangeConfig(), r = pageRange();
  if (!cfg) return;
  var show = r || { start: new Date(Date.UTC(drToday().getUTCFullYear(), 0, 1)), end: drToday() };
  drSetPick(drEl.from, show.start);
  drSetPick(drEl.to, show.end);
  Array.prototype.forEach.call(drEl.box.querySelectorAll('[data-dr]'), function (b) {
    b.setAttribute('aria-pressed', String(!!r && b.getAttribute('data-dr') === r.preset));
  });
  drEl.reset.disabled = !r;
  drEl.reset.title = cfg.reset;
  drEl.status.classList.remove('is-error');
  drEl.status.innerHTML = !r ? esc(cfg.idle)
    : cfg.compare ? 'Showing <strong>' + esc(rangeText(r)) + '</strong>, compared with ' + esc(rangeText(priorRange(r)))
    : 'Showing POs with ' + esc(cfg.column) + ' <strong>' + esc(rangeText(r)) + '</strong>';
  if (state.page !== -1) updateFilterUI();
}
function applyDateRange(r, preset) {
  if (!rangeConfig()) return;
  viewRanges[pageView()] = r ? { start: r.start, end: r.end, preset: preset || null } : null;
  syncDateRange();
  if (state.page !== -1) renderSummary();
}
function drError(msg) { drEl.status.classList.add('is-error'); drEl.status.textContent = msg; }
function drApplyInputs() {
  var a = drPickDate(drEl.from), b = drPickDate(drEl.to);
  if (!a || !b) { drError('Pick both a From and a To date.'); return; }
  if (a > b) { drError('The From date must be on or before the To date.'); return; }
  applyDateRange({ start: a, end: b }, null);
}

var DOW = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
var MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
var drCal = { el: null, target: null, view: null, focus: null };
function mdy(d) { return d ? String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + String(d.getUTCDate()).padStart(2, '0') + '/' + d.getUTCFullYear() : ''; }
function drSetPick(btn, d) {
  btn.setAttribute('data-iso', d ? isoDay(d) : '');
  btn.querySelector('.drpick__val').textContent = d ? mdy(d) : 'Pick a date';
}
function drPickDate(btn) { var v = btn.getAttribute('data-iso'); return v ? toDay(v) : null; }
function sameDay(a, b) { return !!a && !!b && a.getTime() === b.getTime(); }
function drCalOpen(btn) {
  if (!drCal.el) {
    drCal.el = document.createElement('div');
    drCal.el.className = 'drcal';
    drCal.el.setAttribute('role', 'dialog');
    drCal.el.hidden = true;
    drCal.el.addEventListener('click', drCalClick);
    drCal.el.addEventListener('keydown', drCalKey);
  }
  drCal.target = btn;
  btn.parentNode.appendChild(drCal.el);
  drCal.focus = drPickDate(btn) || drToday();
  drCal.view = new Date(Date.UTC(drCal.focus.getUTCFullYear(), drCal.focus.getUTCMonth(), 1));
  drCal.el.setAttribute('aria-label', (btn === drEl.from ? 'From' : 'To') + ' date');
  [drEl.from, drEl.to].forEach(function (b) { b.setAttribute('aria-expanded', String(b === btn)); });
  drCal.el.hidden = false;
  drCalDraw(true);
}
function drCalClose(refocus) {
  if (!drCal.el || drCal.el.hidden) return;
  drCal.el.hidden = true;
  [drEl.from, drEl.to].forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
  if (refocus && drCal.target) drCal.target.focus();
}
function drCalDraw(focusDay) {
  var v = drCal.view, y = v.getUTCFullYear(), m = v.getUTCMonth(), today = drToday();
  var from = drPickDate(drEl.from), to = drPickDate(drEl.to), picked = drPickDate(drCal.target);
  var first = new Date(Date.UTC(y, m, 1)), start = addDays(first, -first.getUTCDay());
  var days = [];
  for (var k = 0; k < 42; k++) {
    var d = addDays(start, k), cls = ['drcal__day'];
    if (d.getUTCMonth() !== m) cls.push('is-out');
    if (from && to && d > from && d < to) cls.push('is-between');
    if (sameDay(d, from) || sameDay(d, to)) cls.push('is-edge');
    if (sameDay(d, picked)) cls.push('is-picked');
    if (sameDay(d, today)) cls.push('is-today');
    days.push('<button type="button" class="' + cls.join(' ') + '" data-day="' + isoDay(d) + '" tabindex="' + (sameDay(d, drCal.focus) ? 0 : -1) + '"' +
      ' aria-label="' + esc(d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })) + '"' +
      (sameDay(d, picked) ? ' aria-pressed="true"' : '') + '>' + d.getUTCDate() + '</button>');
  }
  drCal.el.innerHTML =
    '<div class="drcal__head">' +
      '<button type="button" class="drcal__nav" data-cal="-12" aria-label="Previous year">«</button>' +
      '<button type="button" class="drcal__nav" data-cal="-1" aria-label="Previous month">‹</button>' +
      '<span class="drcal__title" aria-live="polite">' + MONTH_NAMES[m] + ' ' + y + '</span>' +
      '<button type="button" class="drcal__nav" data-cal="1" aria-label="Next month">›</button>' +
      '<button type="button" class="drcal__nav" data-cal="12" aria-label="Next year">»</button>' +
    '</div>' +
    '<div class="drcal__grid" role="grid">' + DOW.map(function (w) { return '<span class="drcal__dow" aria-hidden="true">' + w + '</span>'; }).join('') + days.join('') + '</div>' +
    '<div class="drcal__foot"><span class="drcal__hint">' + (drCal.target === drEl.from ? 'Pick the first day' : 'Pick the last day') + '</span>' +
      '<button type="button" class="drcal__today" data-day="' + isoDay(today) + '">Today</button></div>';
  if (focusDay) {
    var f = drCal.el.querySelector('.drcal__day[tabindex="0"]');
    if (f) f.focus();
  }
}
function drCalMove(d) {
  drCal.focus = d;
  drCal.view = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  drCalDraw(true);
}
function drCalPick(d) {
  var isFrom = drCal.target === drEl.from;
  drSetPick(drCal.target, d);
  var other = isFrom ? drEl.to : drEl.from, od = drPickDate(other);
  if (od && (isFrom ? d > od : d < od)) drSetPick(other, d);
  drCalClose(false);
  (isFrom ? drEl.to : drEl.apply).focus();
}
function drCalClick(e) {
  var nav = e.target.closest('[data-cal]');
  if (nav) {
    var n = Number(nav.getAttribute('data-cal'));
    drCal.view = new Date(Date.UTC(drCal.view.getUTCFullYear(), drCal.view.getUTCMonth() + n, 1));
    drCal.focus = new Date(Date.UTC(drCal.view.getUTCFullYear(), drCal.view.getUTCMonth(), Math.min(drCal.focus.getUTCDate(), 28)));
    drCalDraw(false);
    return;
  }
  var day = e.target.closest('[data-day]');
  if (day) drCalPick(toDay(day.getAttribute('data-day')));
}
function drCalKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); drCalClose(true); return; }
  if (!e.target.classList.contains('drcal__day')) return;
  var d = drCal.focus, y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate();
  var month = function (n) { var t = new Date(Date.UTC(y, m + n, 1)); return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), Math.min(day, new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate()))); };
  var to = { ArrowLeft: addDays(d, -1), ArrowRight: addDays(d, 1), ArrowUp: addDays(d, -7), ArrowDown: addDays(d, 7),
    Home: addDays(d, -d.getUTCDay()), End: addDays(d, 6 - d.getUTCDay()),
    PageUp: month(e.shiftKey ? -12 : -1), PageDown: month(e.shiftKey ? 12 : 1) }[e.key];
  if (to) { e.preventDefault(); drCalMove(to); }
}

drEl.box.addEventListener('click', function (e) {
  var p = e.target.closest('[data-dr]');
  if (p) { drCalClose(false); applyDateRange(drPresetRange(p.getAttribute('data-dr')), p.getAttribute('data-dr')); return; }
  var pick = e.target.closest('.drpick');
  if (pick) { if (drCal.el && !drCal.el.hidden && drCal.target === pick) drCalClose(false); else drCalOpen(pick); return; }
  if (e.target.closest('#drApply')) drApplyInputs();
  else if (e.target.closest('#drReset')) applyDateRange(null);
});
document.addEventListener('mousedown', function (e) {
  if (drCal.el && !drCal.el.hidden && !e.target.closest('.drcal') && !e.target.closest('.drpick')) drCalClose(false);
});
document.getElementById('reportExport').addEventListener('click', xpOpen);
document.getElementById('rviewBack').addEventListener('click', closeView);

document.getElementById('dlgClose').addEventListener('click', closeReport);
els.overlay.addEventListener('click', function (e) { if (e.target === els.overlay) closeReport(); });
els.dlgBody.addEventListener('click', function (e) {
  var b = e.target.closest('[data-action]');
  if (!b) return;
  var a = b.getAttribute('data-action');
  if (a === 'prev') step(-1);
  else if (a === 'next') step(1);
  else if (a === 'go') goToReport(REPORTS[state.openIndex]);
  else if (a === 'copy') copyReport(state.openIndex);
  else if (a === 'pin') togglePin(state.openIndex);
});

var jump = { digits: '', timer: null };

function handleDigit(d) {
  clearTimeout(jump.timer);
  jump.digits += d;
  var n = Number(jump.digits);
  var finish = function () {
    var target = Number(jump.digits);
    jump.digits = '';
    if (target >= 1 && target <= REPORTS.length) openReport(target - 1);
    else toast('No report ' + target + '. Reports run 1 to ' + REPORTS.length + '.');
  };
  if (n * 10 > REPORTS.length || jump.digits.length >= String(REPORTS.length).length) finish();
  else {
    toast('Report ' + jump.digits + '…');
    jump.timer = setTimeout(finish, 650);
  }
}

function isTyping(el) {
  return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
}

document.addEventListener('keydown', function (e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!isTyping(document.activeElement) && /^[0-9]$/.test(e.key)) {
    e.preventDefault();
    handleDigit(e.key);
    return;
  }
  if (state.openIndex !== -1) {
    if (e.key === 'Escape') closeReport();
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'c' || e.key === 'C') copyReport(state.openIndex);
    else if (e.key === 'p' || e.key === 'P') togglePin(state.openIndex);
    else if (e.key === 'Tab') {
      var f = els.dialog.querySelectorAll('button');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === els.dialog)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    return;
  }
  if (state.page !== -1) {
    if (e.key === 'Escape') closeView();
    return;
  }
  if (e.key === '?' && !MOBILE && !isTyping(document.activeElement) && typeof window.openGuide === 'function') {
    e.preventDefault();
    window.openGuide();
    return;
  }
  if (e.key === '/' && document.activeElement !== els.search) {
    e.preventDefault();
    els.search.focus();
  }
});

document.getElementById('pairBar').addEventListener('click', function (e) {
  var o = e.target.closest('[data-pair-open]');
  if (o && Number(o.getAttribute('data-pair-open')) !== state.page) openReport(Number(o.getAttribute('data-pair-open')));
  var on = document.querySelector('#pairBar .is-active');
  if (on) on.focus();
});

document.body.classList.toggle('is-mobile', MOBILE);
syncPhone();
document.getElementById('mobileNote').hidden = !MOBILE;
var eoyOpen = document.getElementById('eoyOpen');
eoyOpen.hidden = typeof window.openEoy !== 'function';
eoyOpen.addEventListener('click', function () { if (typeof window.openEoy === 'function') window.openEoy(); });
var layoutToggle = document.getElementById('layoutToggle');
layoutToggle.hidden = MOBILE_DEVICE;
Array.prototype.forEach.call(layoutToggle.querySelectorAll('[data-layout]'), function (b) {
  b.setAttribute('aria-pressed', String((b.getAttribute('data-layout') === 'mobile') === MOBILE));
});
layoutToggle.addEventListener('click', function (e) {
  var b = e.target.closest('[data-layout]');
  if (!b) return;
  var on = b.getAttribute('data-layout') === 'mobile';
  if (on === MOBILE) return;
  setMobile(on);
  toast(on ? 'Showing the mobile version (Executive Report only)' : 'Showing the desktop version');
});
document.getElementById('sampleNote').hidden = !SHOW_SAMPLE_NOTICE;
document.getElementById('lastKey').textContent = REPORTS.length;
renderHeroStats();
renderRecent();
renderChips();
render();
loadUpdated();

(function () {
  var el = document.getElementById('today'), clicks = [];
  if (!el) return;
  el.addEventListener('click', function () {
    var t = Date.now();
    clicks = clicks.filter(function (c) { return t - c < 3000; });
    clicks.push(t);
    if (clicks.length < 5) return;
    clicks = [];
    if (window.AppActivity) AppActivity.openLog(); else window.location.href = 'activity.html';
  });
})();
