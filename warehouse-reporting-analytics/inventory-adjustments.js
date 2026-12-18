(function () {
  'use strict';

  var ROUTE = '#inventory-adjustments';
  var DATASET = 'InventoryAdjustments';
  var DATASET_ID = 'YOUR-DATASET-ID';

  var report = document.getElementById('inventory-adjustments-report');
  if (!report || !WR.createDataTable || !WR.tableSource) return;

  var T = WR.dataTable;
  var esc = WR.esc;

  var S = WR.tableSource;
  var makeSource = S.makeSource, numberCol = S.numberCol, sum = S.sum;
  var qtyFmt = S.qtyFmt, money = S.money;

  var EXCEPTIONS_DATASET = 'WHExceptionLocations';

  var dayFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  var filters = WR.createReportFilters({ route: ROUTE, root: document.getElementById('ia-filters'), id: 'ia-f', filters: [
    { key: 'item', label: 'ABC Item ID', tables: ['adj', 'exc'] },
    { key: 'status', label: 'Inventory Status', tables: ['exc'] },
    { key: 'supplier', label: 'Supplier Name', tables: ['adj', 'exc'] },
    { key: 'location', label: 'Warehouse Location ID', tables: ['adj', 'exc'] },
    { key: 'lp', label: 'License Plate ID', tables: ['adj', 'exc'] },
    { key: 'adjDate', label: 'Adjustment Date', tables: ['adj'], descending: true,
      value: function (r) { return r.adjDate ? T.isoLocal(r.adjDate) : ''; },
      format: function (v) { return dayFmt.format(T.parseIso(v)); } },
    { key: 'journal', label: 'Journal ID', tables: ['adj'] },
    { key: 'employee', label: 'Employee Name', tables: ['adj'] },
    { key: 'reason', label: 'Counting Reason Code', tables: ['adj'] }
  ] });

  var adjustments = WR.createDataTable({
    root: report.querySelector('[data-table="inventory-adjustments"]'),
    prefix: 'ia',
    route: ROUTE,
    dataset: DATASET,
    noun: 'inventory adjustments',
    autoLoad: false,
    label: 'Inventory Adjustments Last 30 Days',
    regionLabelId: 'ia-sec-adjustments-title',
    rangeLabel: 'Adjustment Date',
    presets: ['today', 'yesterday', 'last7', 'last30', 'month', 'lastMonth', 'all'],
    defaultPreset: 'last30',
    defaultSort: { key: 'adjDate', dir: 'desc' },
    columns: [
      T.textCol('item', 'ABC Item ID'),
      T.textCol('supplier', 'Supplier Name'),
      T.textCol('desc', 'Item Description', { wide: true }),
      T.textCol('location', 'Warehouse Location ID'),
      T.textCol('lp', 'License Plate ID'),
      numberCol('origOnHand', 'Original On Hand', qtyFmt),
      numberCol('adjQty', 'Adjustment Quantity', qtyFmt),
      numberCol('newOnHand', 'New On Hand', qtyFmt),
      numberCol('cost', 'Posted Cost', money),
      T.dateCol('adjDate', 'Adjustment Date', false),
      T.textCol('journal', 'Journal ID'),
      T.textCol('employee', 'Employee Name'),
      T.textCol('reason', 'Counting Reason Code')
    ],
    noSearch: true,
    search: function () { return ''; },
    searchPlaceholder: '',
    rowFilter: filters.rowFilter('adj'),
    onRows: filters.onRows('adj'),
    summary: function (rows) {
      var cost = sum(rows, 'cost');
      return 'Adjustment Quantity <strong>' + esc(qtyFmt.format(sum(rows, 'adjQty'))) + '</strong>' +
        ' &middot; Posted Cost <strong class="' + (cost < 0 ? 'pd-neg' : '') + '">' + esc(money.format(cost)) + '</strong>';
    },
    attempts: makeSource({
      dataset: DATASET,
      dateKey: 'adjDate',
      columns: [
        ['item', 'ABC Item ID', 'text'],
        ['supplier', 'Supplier Name', 'text'],
        ['desc', 'Item Description', 'text'],
        ['location', 'Warehouse Location ID', 'text'],
        ['lp', 'License Plate ID', 'text'],
        ['origOnHand', 'Original On Hand', 'number'],
        ['adjQty', 'Adjustment Quantity', 'number'],
        ['newOnHand', 'New On Hand', 'number'],
        ['cost', 'Posted Cost', 'number'],
        ['adjDate', 'Adjustment Date', 'date'],
        ['journal', 'Journal ID', 'text'],
        ['employee', 'Employee Name', 'text'],
        ['reason', 'Counting Reason Code', 'text']
      ]
    })
  });

  var EXCEPTION_FILTERS = [];

  var exceptions = WR.createDataTable({
    root: report.querySelector('[data-table="wh-exceptions"]'),
    prefix: 'iex',
    route: ROUTE,
    dataset: EXCEPTIONS_DATASET,
    noun: 'exception locations',
    autoLoad: false,
    noRange: true,
    label: 'WH Exception Locations',
    regionLabelId: 'ia-sec-exceptions-title',
    rangeLabel: '',
    defaultSort: { key: 'location', dir: 'asc' },
    columns: [
      T.textCol('item', 'ABC Item ID'),
      T.textCol('supplier', 'Supplier Name'),
      T.textCol('itemName', 'Item Name', { wide: true }),
      T.textCol('location', 'Warehouse Location ID'),
      T.textCol('lp', 'License Plate ID'),
      T.textCol('status', 'Inventory Status'),
      numberCol('physical', 'Physical Inventory', qtyFmt),
      numberCol('onOrder10', 'On Order Next 10 Days', qtyFmt),
      numberCol('trueAvail', 'True Available', qtyFmt),
      numberCol('landedCost', 'WH Landed Cost', money),
      numberCol('extCost', 'Landed EXT Cost', money)
    ],
    noSearch: true,
    search: function () { return ''; },
    searchPlaceholder: '',
    rowFilter: filters.rowFilter('exc'),
    onRows: filters.onRows('exc'),
    summary: function (rows) {
      var ext = sum(rows, 'extCost');
      return 'Physical Inventory <strong>' + esc(qtyFmt.format(sum(rows, 'physical'))) + '</strong>' +
        ' &middot; Landed EXT Cost <strong class="' + (ext < 0 ? 'pd-neg' : '') + '">' + esc(money.format(ext)) + '</strong>';
    },
    attempts: makeSource({
      dataset: EXCEPTIONS_DATASET,
      filters: EXCEPTION_FILTERS,
      columns: [
        ['item', 'ABC Item ID', 'text'],
        ['supplier', 'Supplier Name', 'text'],
        ['itemName', 'Item Name', 'text'],
        ['location', 'Warehouse Location ID', 'text'],
        ['lp', 'License Plate ID', 'text'],
        ['status', 'Inventory Status', 'text'],
        ['physical', 'Physical Inventory', 'number'],
        ['onOrder10', 'On Order Next 10 Days', 'number'],
        ['trueAvail', 'True Available', 'number'],
        ['landedCost', 'WH Landed Cost', 'number']
      ],
      derive: function (r) {
        r.extCost = r.landedCost == null || r.physical == null ? null : r.landedCost * r.physical;
      }
    })
  });

  filters.addTable('adj', adjustments);
  filters.addTable('exc', exceptions);

  WR.showDatasetUpdated('ia-tile-updated', DATASET, DATASET_ID);
  WR.registerReport(ROUTE, {
    main: report,
    title: 'Inventory Adjustments',
    onOpen: function () { adjustments.ensureLoaded(); exceptions.ensureLoaded(); }
  });
})();
