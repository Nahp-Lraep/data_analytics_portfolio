(function () {
  'use strict';

  var ROUTE = '#upcoming-wh-receipts';
  var DATASET = 'purchaseorders';
  var DATASET_ID = 'YOUR-DATASET-ID';

  var report = document.getElementById('wh-receipts-report');
  if (!report || !WR.createDataTable || !WR.tableSource) return;

  var T = WR.dataTable;
  var S = WR.tableSource;
  var esc = WR.esc;
  var whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

  var RECEIPT_FILTERS = [
    { col: 'Line Status', values: ['Open Order'] },
    { col: 'Order Class', values: ['Warehouse'] },
    { col: 'Order Status', values: ['Open Order'] }
  ];

  function orderedCases(r) {
    var divisor = r.caseQty == null || r.caseQty === 0 ? 1 : r.caseQty;
    r.orderedCases = r.orderedQty == null ? null : r.orderedQty / divisor;
  }

  var dayFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  var filters = WR.createReportFilters({ route: ROUTE, root: document.getElementById('uwr-filters'), id: 'uwr-f', filters: [
    { key: 'reqDate', label: 'Requested Delivery Date', tables: ['receipts'],
      value: function (r) { return r.reqDate ? T.isoLocal(r.reqDate) : ''; },
      format: function (v) { return dayFmt.format(T.parseIso(v)); } },
    { key: 'lineStatus', label: 'Line Status', tables: ['status'] },
    { key: 'po', label: 'ABC PO Number', tables: ['receipts', 'status'] },
    { key: 'supplier', label: 'Supplier Name', tables: ['receipts', 'status'] },
    { key: 'item', label: 'ABC Item ID', tables: ['receipts', 'status'] }
  ] });

  function createReceiptsTable(opts) {
    var first = opts.first;
    var key = first.source[0];
    function cardOrder(a, b) {
      return first.compare(a, b) || T.textCompare(a.po, b.po) || T.textCompare(a.item, b.item);
    }
    return WR.createDataTable({
      root: report.querySelector('[data-table="' + opts.table + '"]'),
      prefix: opts.prefix,
      route: ROUTE,
      dataset: DATASET,
      noun: 'open warehouse receipts',
      autoLoad: false,
      noRange: true,
      label: opts.label,
      regionLabelId: opts.regionLabelId,
      rangeLabel: '',
      defaultSort: { key: key, dir: 'asc' },
      tieBreak: cardOrder,
      columns: [
        first.col,
        T.textCol('po', 'ABC PO Number'),
        T.textCol('supplier', 'Supplier Name'),
        T.textCol('item', 'ABC Item ID'),
        T.textCol('desc', 'Item Description', { wide: true }),
        S.numberCol('caseQty', 'Case Quantity', S.qtyFmt),
        S.numberCol('palletQty', 'Pallet Quantity', S.qtyFmt),
        S.numberCol('orderedCases', 'Ordered Cases', S.qtyFmt)
      ],
      noSearch: true,
      search: function () { return ''; },
      searchPlaceholder: '',
      rowFilter: filters.rowFilter(opts.name),
      onRows: filters.onRows(opts.name),
      summary: function (rows) {
        var pos = new Set();
        rows.forEach(function (r) { if (r.po) pos.add(r.po); });
        return whole.format(pos.size) + (pos.size === 1 ? ' PO' : ' POs') +
          ' &middot; Ordered Cases <strong>' + esc(S.qtyFmt.format(S.sum(rows, 'orderedCases'))) + '</strong>';
      },
      attempts: S.makeSource({
        dataset: DATASET,
        filters: RECEIPT_FILTERS,
        columns: [
          first.source,
          ['po', 'ABC PO Number', 'text'],
          ['supplier', 'Supplier Name', 'text'],
          ['item', 'ABC Item ID', 'text'],
          ['desc', 'Item Description', 'text'],
          ['caseQty', 'Case Quantity', 'number'],
          ['palletQty', 'Pallet Quantity', 'number']
        ],
        sums: [['orderedQty', 'Ordered Quantity']],
        derive: orderedCases
      })
    });
  }

  var receipts = createReceiptsTable({
    name: 'receipts',
    table: 'wh-receipts',
    prefix: 'uwr',
    label: 'Upcoming Warehouse Receipts',
    regionLabelId: 'uwr-sec-receipts-title',
    first: {
      col: T.dateCol('reqDate', 'Requested Delivery Date', false),
      source: ['reqDate', 'Header Requested Delivery Date', 'date'],
      compare: function (a, b) {
        var da = a.reqDate ? a.reqDate.getTime() : Infinity;
        var db = b.reqDate ? b.reqDate.getTime() : Infinity;
        return da - db;
      }
    }
  });

  var byStatus = createReceiptsTable({
    name: 'status',
    table: 'wh-receipts-status',
    prefix: 'uwrs',
    label: 'Upcoming Warehouse Receipts - Line Status',
    regionLabelId: 'uwr-sec-status-title',
    first: {
      col: T.textCol('lineStatus', 'Line Status'),
      source: ['lineStatus', 'Line Status', 'text'],
      compare: function (a, b) { return T.textCompare(a.lineStatus, b.lineStatus); }
    }
  });
  filters.addTable('receipts', receipts);
  filters.addTable('status', byStatus);

  WR.showDatasetUpdated('uwr-tile-updated', DATASET, DATASET_ID);
  WR.registerReport(ROUTE, {
    main: report,
    title: 'Upcoming WH Receipts',
    onOpen: function () { receipts.ensureLoaded(); byStatus.ensureLoaded(); }
  });
})();
