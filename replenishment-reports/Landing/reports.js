window.REPORTS = [
  {
    title: 'Member & Item Forecast vs Sales',
    description: 'This table shows forecast units vs invoiced sales by program, supplier, ABC Item ID, and member for the current month and the prior 12 months. The report has data on forecast accuracy % and available on hand units.',
    url: 'ForecastvSales/index.html',
    category: 'Forecast & Sales',
    highlights: [
      'Member forecast vs sales',
      'Item forecast vs sales',
      'Available on hand units',
      '13-month forecast units',
      '13-month invoiced units',
      'Variance by month',
      'Forecast accuracy %',
      'Filter by forecaster',
      'Filter by inventory planner',
      'Replenishment status',
      'Group by UPC'
    ],
    topics: ['Over/Under Forecast', 'Monthly Variance', 'Available On Hand'],
    filters: [
      'Parent Member Name',
      'Forecaster',
      'Inventory Planner',
      'Business Unit',
      'Program Name',
      'Supplier Name',
      'Replenishment Status',
      'ABC Item ID',
      'Order Class'
    ],
    columns: [
      'Business Unit',
      'Program Name',
      'Supplier Name',
      'ABC Item ID',
      'Item Description',
      'Replenishment Status',
      'Parent Member Name',
      'Forecaster',
      'Available On Hand',
      'Total Forecast Units Prior 12 Months',
      'Total Invoiced Sales Units Prior 12 Months',
      'Total Variance Units Prior 12 Months',
      'Forecast Accuracy %',
      'Forecast Units (by month)',
      'Invoiced Sales Units (by month)',
      'Invoiced Sales Units MTD',
      'Difference (by month)'
    ],
    aliases: ['Forecast vs Sales', 'FvS', 'Forecast accuracy report'],
    defaults: 'Business Unit = Farm & Ranch, Replenishment Status = Active, and Order Class = Warehouse; every other filter is set to All.',
    folder: 'ForecastvSales',
    formulas: [
      {
        name: 'Available On Hand',
        formula:
          'CASE WHEN SUM(`On Hand Units`) = 0\n' +
          '       THEN 0\n' +
          '     WHEN AVG(`On Hand Units`) < `Open WH Sales Orders All Time`\n' +
          '       THEN 0\n' +
          '     ELSE AVG(`On Hand Units`) - `Open WH Sales Orders All Time`\n' +
          'END',
        plain:
          'How many units of the item are available in the warehouse. It takes the item\'s ' +
          'average on-hand quantity and subtracts the units already promised on open warehouse ' +
          'sales orders. If nothing is on hand, or more is promised than is on hand, it shows 0. ' +
          'It\'s worked out once per ABC Item ID, so every member under the same item shows the ' +
          'same number. Note: this report only includes Forecast and Sales Invoice lines, so no ' +
          'sales order lines are subtracted and the number shown is the average on-hand quantity.'
      },
      {
        name: 'Open WH Sales Orders All Time',
        formula:
          'SUM(\n' +
          '  CASE WHEN `Line Type` = \'Sales Order\'\n' +
          '        AND `Site ID` = \'10\'\n' +
          '        AND `Line Status` = \'Open Order\'\n' +
          '  THEN `Ordered Quantity`\n' +
          '  ELSE 0 END\n' +
          ')',
        plain:
          'The total units on sales orders that are still open at the warehouse (Site 10), ' +
          'meaning stock that has been promised to members but not shipped yet. It feeds into ' +
          'Available On Hand Units.'
      }
    ]
  },
  {
    title: 'Member Recap for Forecast',
    description: 'This report recaps forecast units vs invoiced sales as a drill-down: by program, member or business unit, then down to the SKU, with the same filters and columns as Member & Item Forecast vs Sales.',
    url: 'MemberRecap/index.html',
    category: 'Forecast & Sales',
    highlights: [
      'Program > Member > SKU',
      'Member > Program > SKU',
      'Business Unit > Member > SKU',
      'Click to drill down',
      'Forecast vs invoiced by member',
      'Forecast accuracy by program',
      'Prior 12 months totals',
      'Monthly forecast and invoiced units'
    ],
    topics: ['Program & Member Drill-Down', 'Accuracy Alerts', 'Business Unit Rollup'],
    aliases: ['Member Recap', 'Member Forecast Recap', 'Forecast Member Recap'],
    filters: ['Parent Member Name', 'Forecaster', 'Inventory Planner', 'Business Unit', 'Program Name', 'Supplier Name', 'Replenishment Status', 'ABC Item ID'],
    defaults: 'Replenishment Status = Active; every other filter is set to All. Opens on the Program > Member > SKU tab at the program level.',
    folder: 'MemberRecap',
    tag: 'New'
  },
  {
    title: 'Purchase Order Ladder',
    description: 'This report shows month-by-month forecast units, PO deliveries and projected end-of-month inventory for each item, from the current month through 12 months ahead.',
    url: 'purchaseorderladder/index.html',
    category: 'Purchasing',
    highlights: [
      '12-month PO ladder',
      'Projected EOM inventory',
      'PO delivered by month',
      'Next 12 months forecast units',
      'Weeks of supply (WOS)',
      'Site 10 purchase lead time',
      'Order MOQ',
      'Available on hand units',
      'Filter by supplier'
    ],
    topics: ['Projected Inventory', 'Incoming Purchase Orders', 'Lead Times & Minimum Orders'],
    filters: [
      'Business Unit',
      'Program Name',
      'Supplier Name',
      'Replenishment Status',
      'ABC Item ID'
    ],
    columns: [
      'ABC Item ID',
      'Item Description',
      'Supplier Part #',
      'Program Name',
      'Brand Name',
      'Supplier Name',
      'Replenishment Status',
      'Replenishment Type',
      'Distribution Source',
      'Import/Domestic',
      'COO',
      'Container Qty',
      'Site 10 Purchase Lead Time',
      'Member Count L12M',
      'Order MOQ',
      'Sales Units Last 12 Months',
      'Physical On Hand',
      'Available On Hand Units',
      'WOS On Hand (3 months sales)',
      'WOS On Hand (3 months FCST)',
      'Forecast Units (by month)',
      'PO Delivered (by month)',
      'EOM (by month)',
      'Next 12 Months Forecast Units'
    ],
    aliases: ['PO Ladder', 'Ladder'],
    defaults: 'Replenishment Status = Active; every other filter is set to All.',
    folder: 'purchaseorderladder',
    formulas: [
      {
        name: 'WOS On Hand (3 Months Sales)',
        formula:
          'CASE\n' +
          '    WHEN `Prior 3 Months Inv Qty` = 0 THEN 0\n' +
          '    ELSE `WH On Hand Units`\n' +
          '         / (`Prior 3 Months Inv Qty` / 13.0)\n' +
          'END',
        plain:
          'How many weeks the warehouse stock would last if the item keeps selling the way it ' +
          'did over the last 3 months. It divides the 3 months of invoiced units by 13 (about ' +
          '13 weeks in 3 months) to get average weekly sales, then divides the warehouse on-hand ' +
          'units by that. If nothing was invoiced in the last 3 months, it shows 0.'
      },
      {
        name: 'WOS On Hand (3 Months FCST)',
        formula:
          'CASE WHEN `Sum On Hand Units` = 0\n' +
          '    THEN 0\n' +
          '    WHEN `Sum of Next 3 Months Warehouse Forecast Units` > 0\n' +
          '    THEN `Average On Hand Units` / (`Sum of Next 3 Months Warehouse Forecast Units` / 13) END',
        plain:
          'How many weeks the on-hand stock would last if the item sells what is forecast for ' +
          'the next 3 months. It divides the next 3 months of warehouse forecast by 13 (about ' +
          '13 weeks in 3 months) to get forecast weekly demand, then divides the average on-hand ' +
          'units by that. If nothing is on hand, it shows 0. If there is stock but no forecast ' +
          'for the next 3 months, it is left blank.'
      }
    ]
  },
  {
    title: 'Purchase Order Log',
    description: 'This report lists purchase order lines with their order and line status, quantities ordered, received and invoiced, purchase dollars, key dates, member and load details, and case dimensions.',
    url: 'purchaseorderlog/index.html',
    category: 'Order Logs',
    highlights: [
      'Purchase Order Log',
      'PO Log',
      'Order Status',
      'Line Status',
      'Receipt Variance',
      'Purchase Dollars Ordered',
      'Case Dimensions',
      'Invoice Date',
      'PO Consolidation',
      'Port',
      'ABC PO Number',
      'Received vs. Invoiced Qty',
      'Order Class',
      'Inventory'
    ],
    topics: ['Purchase Order Line Status', 'Received vs Invoiced', 'Ports & Loads'],
    filters: [
      'Date Field',
      'Invoice Date',
      'ABC PO Number',
      'Order Class',
      'Order Status',
      'Line Status',
      'PO Consolidation',
      'Business Unit',
      'Supplier Name',
      'ABC Item ID',
      'Program Name',
      'Replenishment Status'
    ],
    columns: [
      'ABC PO Number',
      'Line Number',
      'Order Status',
      'Line Status',
      'Order Class',
      'Program Name',
      'Supplier Number',
      'Supplier Name',
      'ABC Item ID',
      'Item Description',
      'Supplier Part #',
      'Ordered Qty',
      'Purchase Price',
      'Purchase Dollars Ordered',
      'Receipt Variance',
      'Received Qty',
      'Invoiced Qty',
      'Invoiced Purchase Dollars',
      'Order Date',
      'Header Requested Ship Date',
      'Header Requested Delivery Date',
      'Header Received Date',
      'Invoiced Date',
      'Site ID',
      'Warehouse ID',
      'PO Consolidation',
      'Inventory Planner',
      'ABC SO Number',
      'Member PO',
      'Customer Reference',
      'Parent Member Name',
      'Member Location Name',
      'Member Address',
      'Port',
      'Load ID',
      'Load Status',
      'Line Weight (lbs)',
      'Line Volume CBM',
      'Case Quantity',
      'Case Length',
      'Case Width',
      'Case Height',
      'Case Weight'
    ],
    aliases: ['PO Log'],
    defaults: 'Order Class = Warehouse, and Date Field on Order Date with all dates; every other filter is set to All.',
    folder: 'purchaseorderlog',
    formulas: [
      {
        name: 'Receipt Variance',
        formula: '`Ordered Quantity`- `Received Quantity`',
        plain:
          'How many units on the PO line have not been received yet: the quantity ordered ' +
          'minus the quantity received. 0 means the line was received in full; a negative ' +
          'number means more was received than ordered.'
      }
    ]
  },
  {
    title: 'Sales & Inventory',
    description: 'This report shows one row per item with its item details, warehouse cost and prices, sales units for the last 12 months and each recent month, forecast units ahead, on-hand and available units, weeks of supply, open warehouse sales orders and PO units on order by month.',
    url: 'SalesInventory/index.html',
    category: 'Sales',
    highlights: [
      'Item details & costs',
      'Sales units by month',
      'Sales last 12 months',
      'Member count L12M',
      'Forecast units ahead',
      'Next 12 months forecast',
      'Physical on hand',
      'Available on hand units',
      'WOS (3 months sales)',
      'Open WH sales orders next 10 days',
      'PO on order by month',
      'First sales date',
      'WH ABC Cost',
      'WH Landed Cost',
      'WH Member Price',
      'MSRP',
      'Country of Origin',
      'Item Barcode',
      'Weeks of supply'
    ],
    topics: ['Costs & Prices', 'Monthly Sales History', 'Weeks of Supply'],
    groups: ['Cost/Price', 'Sales Units', 'Forecast Units', 'On Hand', 'PO On Order'],
    filters: [
      'Inventory Planner',
      'Business Unit',
      'Program Name',
      'Supplier Name',
      'Brand Name',
      'Replenishment Status',
      'Replenishment Type',
      'ABC Item ID',
      'Order Class',
      'Available On Hand Units'
    ],
    formulas: [
      {
        name: 'Available On Hand Units',
        formula:
          'CASE WHEN SUM(`On Hand Units`) = 0\n' +
          '  THEN 0\n' +
          '  WHEN AVG(`On Hand Units`) < `Open WH Sales Orders Next 10 Days`\n' +
          '  THEN 0\n' +
          '  ELSE AVG(`On Hand Units`) - `Open WH Sales Orders Next 10 Days` END',
        plain:
          'On-hand units not already promised to warehouse sales orders shipping in the next 10 days: the average On Hand Units minus Open WH Sales Orders Next 10 Days. It shows 0 if nothing is on hand, or if more is promised than is on hand.'
      },
      {
        name: 'Open WH Sales Orders Next 10 Days',
        formula:
          'SUM(\n' +
          '  CASE WHEN `Line Type` = \'Sales Order\'\n' +
          '    AND `Site ID` = \'10\'\n' +
          '    AND `Line Status` = \'Open Order\'\n' +
          '    AND `Requested Ship Date` <= DATE_ADD(CURDATE(), INTERVAL 10 DAY)\n' +
          '  THEN `Ordered Quantity`\n' +
          '  ELSE 0 END\n' +
          ')',
        plain:
          'Units on open warehouse (Site 10) sales order lines with a requested ship date up to 10 days from today. Orders already past their requested ship date are included too.'
      },
      {
        name: 'WOS On Hand (3 Months Sales)',
        formula:
          'AVG(CASE WHEN `Order Class` != \'Direct\' THEN `On Hand Units` END)\n' +
          '  /\n' +
          '  (\n' +
          '    SUM(CASE WHEN `Line Type` = \'Sales Invoice\'\n' +
          '          AND `Invoice Date` >= DATE(CONCAT(YEAR(DATE_SUB(CURDATE(), INTERVAL 3 MONTH)), \'-\', MONTH(DATE_SUB(CURDATE(), INTERVAL 3 MONTH)), \'-01\'))\n' +
          '          AND `Invoice Date` < DATE(CONCAT(YEAR(CURDATE()), \'-\', MONTH(CURDATE()), \'-01\'))\n' +
          '      THEN `Invoiced Quantity`\n' +
          '      ELSE 0 END)\n' +
          '    / 13\n' +
          '  )',
        plain:
          'How many weeks the on-hand stock would last at the last 3 months\' sales pace. It takes the average On Hand Units (leaving out Direct order class rows) and divides it by weekly sales, where weekly sales are the last 3 full months of invoiced units divided by 13 (about 13 weeks in 3 months). Blank if nothing was invoiced in those 3 months.'
      },
      {
        name: 'Next 12 Months Forecast Units',
        formula:
          'SUM(CASE WHEN `Line Type` = \'Forecast\'\n' +
          '    AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), \'-\', MONTH(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), \'-01\'))\n' +
          '    AND `Forecast Date` >= DATE(CONCAT(YEAR(CURDATE()), \'-\', MONTH(CURDATE()), \'-01\'))\n' +
          '  THEN `Forecast Units`\n' +
          '  ELSE 0 END)',
        plain:
          'Forecast units for this month and the 11 months after it. This is the corrected version: the original Domo Beast Mode took the end date\'s year from 15 months ahead (INTERVAL 15 MONTH), which made October through December cover 24 months.'
      }
    ],
    columns: [
      'ABC Item ID',
      'Item Description',
      'Supplier Part #',
      'Item Barcode',
      'Business Unit',
      'Program Name',
      'Supplier Name',
      'Brand Name',
      'ABC Private Brand',
      'Replenishment Status',
      'Replenishment Type',
      'Distribution Source',
      'Inventory Check Flag',
      'Pallet Quantity',
      'WH ABC Cost',
      'WH Landed Cost',
      'WH Member Price',
      'MSRP',
      'Import/Domestic',
      'Country of Origin',
      'WH Purch Lead Time',
      'Member Count L12M',
      'Sales Last 12 Months',
      'Sales Units 3 Months Ago',
      'Sales Units 2 Months Ago',
      'Sales Units 1 Month Ago',
      'Sales Units MTD',
      'Forecast Units This Month',
      'Forecast Units 1 Month Ahead',
      'Forecast Units 2 Months Ahead',
      'Forecast Units 3 Months Ahead',
      'Next 12 Months Forecast Units',
      'Physical On Hand',
      'Available On Hand Units',
      'WOS On Hand (3 Months Sales)',
      'Open WH Sales Orders Next 10 Days',
      'PO On Order This Month',
      'PO On Order 1 Month Ahead',
      'PO On Order 2 Months Ahead',
      'PO On Order 3 Months Ahead',
      'PO On Order 4 Months Ahead',
      'PO On Order 5 Months Ahead',
      'First Sales Date'
    ],
    aliases: ['Sales and Inventory', 'S&I', 'Inventory report'],
    defaults: 'Order Class = Warehouse; every other filter is set to All. The table always leaves out the Central Bill and Supplier Compliance line types and free-text invoices without items (these can\'t be turned off).',
    tableFilters: ['Line Type not in Central Bill, Supplier Compliance (blank line types are kept)',
      'Free Text Invoice Without Items = No (leaves out FIT invoices that have no ABC Item ID)'],
    folder: 'SalesInventory'
  },
  {
    title: 'Sales Order Log',
    description: 'This report lists sales order lines with their order, line and document status, member and PO details, quantities and dollars ordered and invoiced, customer (EDI) quantity and price, key dates, load details and delivery address.',
    url: 'SalesOrderLog/index.html',
    category: 'Order Logs',
    highlights: [
      'SO Log',
      'ABC SO Number',
      'Member PO Number',
      'Order Status',
      'Line Status',
      'Document Status',
      'Sales Dollars Ordered',
      'Invoiced Dollars',
      'Customer Ordered Qty (EDI)',
      'Customer Sales Price (EDI)',
      'Pallet Label',
      'Delivery Address',
      'First Invoice Date',
      'Item Load Status',
      'Created By',
      'UPC'
    ],
    topics: ['Sales Order Line Status', 'Ordered vs Invoiced', 'Customer Orders & Delivery'],
    filters: [
      'Parent Member Name',
      'Member PO #',
      'Site ID',
      'Warehouse ID',
      'Business Unit',
      'Program Name',
      'Supplier Name',
      'Brand Name',
      'Replenishment Status',
      'ABC Item ID',
      'Supplier Part #',
      'Order Class',
      'Order Status',
      'Document Status',
      'Line Status',
      'Keep Remaining Sales Quantity',
      'ABC SO #',
      'Date Field'
    ],
    columns: [
      'ABC SO Number',
      'Order Status',
      'Line Status',
      'Document Status',
      'Order Class',
      'Parent Member Name',
      'Member PO Number',
      'Business Unit',
      'ABC PO Number',
      'Supplier Name',
      'Program Name',
      'Brand Name',
      'SO Line Number',
      'ABC Item ID',
      'Supplier Part Number',
      'UPC',
      'Item Description',
      'Ordered Quantity',
      'Sales Price',
      'Sales Dollars Ordered',
      'Customer Ordered Qty',
      'Invoiced Qty',
      'Invoiced Dollars',
      'Customer Sales Price',
      'Order Date',
      'Site ID',
      'Warehouse ID',
      'Header Requested Ship Date',
      'Header Due Date',
      'First Invoice Date',
      'Order Reference',
      'Pallet Label',
      'Created By',
      'Inventory Planner',
      'Item Load ID',
      'Item Load Status',
      'Delivery Address Location ID',
      'Delivery Address Name',
      'Delivery Address'
    ],
    aliases: ['SO Log'],
    defaults: 'Replenishment Status = Active and Launch, Site ID = 10, and Date Field = Order Date with all dates; every other filter is set to All.',
    folder: 'SalesOrderLog'
  },
  {
    title: 'Item Status Exception',
    description: 'This report lists items whose replenishment status doesn\'t match their stock, by business unit, program and supplier, with the inventory planner, last change date, physical inventory, on order, ordered and available ordered quantities.',
    url: 'itemstatusexception/index.html',
    category: 'Inventory',
    highlights: [
      'Item status exceptions',
      'Flagged items',
      'Close Out with no stock',
      'Discontinued with stock',
      'Launch with stock',
      'Active Direct with stock',
      'Vendor Stockout over 100 available',
      'Physical inventory',
      'On order',
      'Available ordered',
      'Last change date',
      'Group by business unit',
      'Status exception',
      'Replenishment status check',
      'Vendor Co excluded'
    ],
    topics: ['Status vs Stock Mismatch', 'Discontinued with Stock', 'Stock Cleanup'],
    filters: ['Inventory Planner', 'Business Unit', 'Program Name', 'Supplier Name', 'ABC Item ID'],
    columns: ['Business Unit', 'Program Name', 'Supplier Name', 'ABC Item ID', 'Item Description', 'Replenishment Status',
      'Inventory Planner', 'Last Change Date', 'Physical Inventory', 'On Order', 'Ordered', 'Available Ordered'],
    defaults: 'No filters set; every filter is set to All. The table always leaves out Vendor Co and shows only rows where Item Status Exception is Flag (these can\'t be turned off).',
    aliases: ['Item Status Exceptions', 'Item Status Exception Report', 'Exception Report'],
    tableFilters: ['Supplier Name not in Vendor Co (blank supplier names are kept)',
      'Item Status Exception in Flag (the Item Status Exception Beast Mode)'],
    folder: 'itemstatusexception'
  },
  {
    title: 'Transition SKUs Exception',
    description: 'This report lists items that are being replaced, side by side with their replacement item: whether to buy new or old, open orders in the next 10 days, barcodes, supplier part numbers, program, supplier, brand, member price and on-hand units for both.',
    url: 'TransitionSKUs/index.html',
    category: 'Inventory',
    highlights: [
      'Transition SKUs',
      'Replacement items',
      'Buy new or old',
      'Old item vs. replacement',
      'Discontinued items',
      'Replacement ID',
      'Open orders next 10 days',
      'Item barcode / UPC',
      'Supplier part number',
      'Member price comparison',
      'On hand vs. replacement on hand',
      'Sell end date',
      'SKU transition',
      'Item replacement',
      'Superseded items',
      'Replacement Information',
      'Replacement barcode',
      'Replacement on hand'
    ],
    topics: ['Buy New or Old', 'Replacement Side by Side', 'Remaining Old Stock'],
    aliases: ['Transition SKUs', 'Transition SKU', 'Item Transitions', 'SKU Transitions', 'Replacement Items'],
    filters: ['Buy New or Old', 'Old ABC Item ID', 'New ABC Item ID', 'Business Unit', 'Program Name', 'ABC Item ID'],
    groups: ['Replacement Information'],
    columns: ['Buy New or Old', 'ABC Item ID', 'Item Barcode', 'Item Description', 'Open Order Next 10 Days', 'Supplier Part #',
      'Business Unit', 'Program Name', 'Supplier Name', 'Brand Name', 'ABC WH Member Price', 'WH Current On Hand',
      'Replacement ID', 'Rep Open Orders Next 10 Days', 'Rep Item Barcode', 'Rep Supplier Part Number', 'Rep Business Unit',
      'Rep Program Name', 'Rep Supplier Name', 'Rep Brand Name', 'Rep Item Description', 'Rep ABC WH Member Price',
      'Rep Available on Hand'],
    defaults: 'No filters set; every filter is set to All. The table always leaves out rows whose Replacement Item Status is Discontinued, and items whose sell end date is more than 3 months ago (these can\'t be turned off).',
    tableFilters: ['Replacement Item Status not in Discontinued (blank statuses are kept)',
      'Sell Date Filter in Show (no sell end date, or one within the last 3 months)'],
    folder: 'TransitionSKUs'
  },
  {
    title: 'Fill Rate Recap',
    description: 'This report recaps fill rates by month: purchase fill rate by program and supplier, and sales order fill rate by supplier, program and member, plus import vs domestic warehouse fill rates, with headline cards and 12-month trends.',
    url: 'FillRate/index.html',
    category: 'Purchasing',
    highlights: [
      'Purchase fill rate',
      'Sales order fill rate',
      'Import vs Domestic',
      'Poor fill rate items',
      'Fill rate by supplier',
      'Fill rate by program',
      'Fill rate by member',
      '12-month fill rate trend',
      'Received vs ordered',
      'Invoiced vs ordered',
      'Month picker',
      'Headline fill rate cards'
    ],
    topics: ['Supplier Performance', 'Import vs Domestic', 'Poor-Fill Items'],
    aliases: ['Fill Rate', 'Fill Rates', 'Fill Rate Report'],
    filters: ['Parent Member Name', 'Inventory Planner', 'Business Unit', 'Program Name', 'Supplier Name', 'Brand Name', 'Replenishment Status', 'ABC Item ID', 'Order Class'],
    groups: ['Purchase Fill Rate by Month', 'Supplier Sales Order Fill Rate by Month', 'Program Sales Order Fill Rate by Month',
      'Member Sales Order Fill Rate by Month', 'Import vs Domestic Warehouse Fill Rates by Month', 'Poor Item Fill Rate from the main DC'],
    columns: ['Program Name', 'Supplier Name', 'Business Unit', 'Member', 'Import/Domestic', 'ABC Item ID', 'Item Description', 'Fill Rate %', 'Received Qty', 'Ordered Qty'],
    defaults: 'Last month (pick one or more months in the Months bar, or the year button for all of last year; Shift+click picks a range; or set any From / To dates in the Custom range bar under it), with Replenishment Status set to Active and Watch and Order Class set to Warehouse; every other filter is set to All. Opens on the Purchase table with its programs collapsed.',
    tableFilters: [
      'Purchase Fill Rate (its card and table): Order Status in Received, Invoiced',
      'Sales Order Fill Rate, Import vs Domestic and Poor Items (and their cards): Line Status in Canceled, Invoiced',
      'Sales Order Fill Rate, Import vs Domestic and Poor Items (and their cards): Sales Type in Sales Order',
      'Poor Items: Order Class in Warehouse (always, whatever the Order Class filter says)',
      'Poor Items: only items whose Sum of Ordered Quantity is 100 or more',
      'Poor Items: only items whose Fill Rate % is at or below the bad fill rate picked under the KPI cards (80%, 85% or 90%; 90% by default)'
    ],
    formulas: [
      {
        name: 'Purchase Fill Rate',
        formula:
          'CASE WHEN SUM(`Ordered Quantity`) = 0 THEN 0\n' +
          '    ELSE SUM(`Received Quantity`) / SUM(`Ordered Quantity`) END',
        plain:
          'The share of ordered units that were received: total received quantity divided by ' +
          'total ordered quantity, for each program and supplier in the month shown. If nothing ' +
          'was ordered, it shows 0%. Only purchase order lines with an Order Status of Received ' +
          'or Invoiced are counted.'
      },
      {
        name: 'Sales Order Fill Rate',
        formula:
          'CASE WHEN SUM(`Ordered Quantity`) = 0 THEN 0\n' +
          '    ELSE SUM(`Invoiced Quantity`) / SUM(`Ordered Quantity`) END',
        plain:
          'The share of ordered units that were invoiced: total invoiced quantity divided by ' +
          'total ordered quantity, for each supplier, program, member or import / domestic ' +
          'group in the month shown. If nothing was ordered, it shows 0%. Only sales order ' +
          'lines with a Line Status of Canceled or Invoiced and a Sales Type of Sales Order ' +
          'are counted.'
      }
    ],
    folder: 'FillRate'
  },
  {
    title: 'New Program Launch',
    description: 'This report shows open orders (in dollars or units) and the next 12 months of forecast units, month by month, for new program launches: by item, by member, and by member and item.',
    url: 'NewProgramLaunch/index.html',
    category: 'Inventory',
    highlights: [
      'New program launches',
      'Open orders in $ or units',
      'Next 12 months forecast',
      'Forecast units by month',
      'Forecast 1 to 12 months ahead',
      'Item forecast',
      'Member forecast',
      'Member item forecast',
      'Launch items by program',
      'Forecast by supplier and brand',
      'Forecast by member',
      '$ / Units toggle',
      'Program launch',
      'Launch forecast',
      'Open sales orders',
      'Parent member',
      'New items',
      'Monthly forecast'
    ],
    topics: ['Open Orders (Dollars or Units)', '12-Month Launch Forecast', 'Forecast by Member'],
    aliases: ['Program Launch', 'New Programs', 'Program Launches', 'Launch Report'],
    filters: ['Parent Member Name', 'Inventory Planner', 'Business Unit', 'Program Name', 'Supplier Name', 'Item Primary Supplier Name', 'Brand Name',
      'Replenishment Status', 'Replenishment Type', 'ABC Item ID', 'Order Class', 'Site ID', '$ / Units'],
    groups: ['Item Forecast', 'Member Forecast', 'Member Item Forecast', 'Forecast Units'],
    columns: ['Program Name', 'Supplier Name', 'Brand Name', 'ABC Item ID', 'Item Description', 'Parent Member Name', 'Open Orders',
      'Next 12 Months Forecast Units', 'Forecast Units 1 Month Ahead', 'Forecast Units 2 Months Ahead', 'Forecast Units 3 Months Ahead',
      'Forecast Units 4 Months Ahead', 'Forecast Units 5 Months Ahead', 'Forecast Units 6 Months Ahead', 'Forecast Units 7 Months Ahead',
      'Forecast Units 8 Months Ahead', 'Forecast Units 9 Months Ahead', 'Forecast Units 10 Months Ahead', 'Forecast Units 11 Months Ahead',
      'Forecast Units 12 Months Ahead'],
    defaults: 'No filters set; every filter is set to All, with Open Orders shown in units. Opens on the Item Forecast table.',
    formulas: [
      {
        name: 'Next 12 Months Forecast Units',
        formula:
          "SUM(CASE WHEN `Line Type` = 'Forecast'\n" +
          "    AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-01'))\n" +
          "    AND `Forecast Date` >= DATE(CONCAT(YEAR(CURDATE()), '-', MONTH(CURDATE()), '-01'))\n" +
          "  THEN `Forecast Units`\n" +
          "  ELSE 0 END)",
        plain:
          'All forecast units for 12 whole calendar months: from the 1st of this month through the end of the ' +
          'month 11 months from now (in October 2026: Oct 2026 to Sep 2027). This month counts in full. It moves ' +
          'forward on the 1st of each month. It starts with this month, so it covers different months than the ' +
          'Forecast Units 1 to 12 Months Ahead columns, which start next month.'
      },
      {
        name: 'Forecast Units 1 Month Ahead',
        formula:
          "SUM(\n" +
          "  CASE WHEN `Line Type` = 'Forecast'\n" +
          "    AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 1 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 1 MONTH)), '-01'))\n" +
          "    AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-01'))\n" +
          "  THEN `Forecast Units`\n" +
          "  ELSE 0 END\n" +
          ")",
        plain:
          'The forecast units for next month only (in October 2026: November 2026), from its 1st day to its last. ' +
          'The other month columns work the same way, one month further out each: 2 Months Ahead uses 2 and 3, ' +
          'up to 12 Months Ahead with 12 and 13.'
      }
    ],
    tableFilters: ['Parent Member Name not in a fixed list of members, on all three tables: Supplier A, Supplier B, Supplier C, Supplier J, Member K Supplier D, Supplier E, Supplier K, Supplier F, Supplier G, Supplier H, Member AJ, ABC Distributing, ABC Donations, PartnerCo, Supplier I, Vendor Co, Supplier L, Supplier M and others; blank member names are left out too'],
    folder: 'NewProgramLaunch'
  },
  {
    title: 'Direct/Warehouse Forecast Accuracy % Change',
    description: 'This report shows quarterly forecast accuracy for each item (warehouse, direct and total, grouped by item primary supplier), and this year\'s invoiced quantity, forecast units and forecast variance for direct, warehouse and total.',
    url: 'DirectWarehouse/index.html',
    category: 'Inventory',
    highlights: [
      'Quarterly forecast accuracy',
      'Warehouse vs Direct',
      'Total forecast accuracy',
      'By item primary supplier',
      'Accuracy by item',
      'Pick a quarter',
      'Forecast accuracy %',
      'Forecaster',
      'Forecast variance',
      'Invoiced vs forecast',
      'Invoiced quantity',
      'Forecast units',
      'Year to date totals'
    ],
    topics: ['Quarter over Quarter', 'Accuracy by Supplier', 'Year-to-Date Invoiced vs Forecast'],
    aliases: ['Direct/Warehouse % Change', 'Direct Warehouse Forecast Accuracy', 'Direct Warehouse % Change', 'Direct vs Warehouse', 'Direct/Warehouse Change', 'Warehouse % Change', 'Forecast Accuracy'],
    filters: ['Forecaster', 'Inventory Planner', 'Business Unit', 'Program Name', 'Supplier Name'],
    columns: ['Item Primary Supplier Name', 'ABC Item ID', 'Item Description', 'Warehouse Quarterly Forecast Accuracy %',
      'Direct Quarterly Forecast Accuracy %', 'Total Quarterly Forecast Accuracy %',
      'Invoiced Qty', 'Forecast Units', 'Forecast Variance'],
    defaults: 'Opens on the Item Forecast Accuracy table for last quarter (on Forecast Date; pick one or more quarters, Shift+click for a range); every filter is set to All. The Item Invoiced vs Forecast table always covers this year so far, from January through the last full month.',
    tableFilters: ['Item Forecast Accuracy: Replenishment Status in Active'],
    formulas: [
      {
        name: 'Quarterly Forecast Accuracy %',
        formula: 'CASE WHEN SUM(`Quarter Max`/`Months Represented in Quarter`) <= 0\n' +
          '  THEN 0\n' +
          '  ELSE 1 - SUM(`Quarter Variance`/`Months Represented in Quarter`) / SUM(`Quarter Max`/`Months Represented in Quarter`) END',
        plain: 'One minus the quarter\'s forecast variance as a share of its Quarter Max (so 100% means no variance). ' +
          'Each month carries its quarter\'s totals, so dividing by the months in the quarter counts each quarter once. ' +
          'Warehouse uses only Warehouse rows, Direct only Direct rows, and Total uses every row. It shows 0% when Quarter Max is 0.'
      },
      {
        name: 'Invoiced Qty (Item Invoiced vs Forecast)',
        formula: 'SUM(CASE WHEN `Line Type` = \'Sales Invoice\' AND `Invoice Date` in Jan 1 - end of last month THEN `Invoiced Quantity` END)',
        plain: 'Units invoiced this year through the last full month, from the cross functional dataset. Direct and Warehouse count only lines with that Order Class; Total counts all.'
      },
      {
        name: 'Forecast Units (Item Invoiced vs Forecast)',
        formula: 'SUM(CASE WHEN `Line Type` = \'Forecast\' AND `Forecast Date` in Jan 1 - end of last month THEN `Forecast Units` END)',
        plain: 'Units forecast for the same months, from the cross functional dataset, split the same way.'
      },
      {
        name: 'Forecast Variance (Item Invoiced vs Forecast)',
        formula: 'Invoiced Qty - Forecast Units',
        plain: 'How far invoiced units ran over (+) or under (-) the forecast, the same direction as Forecast vs Sales.'
      }
    ],
    folder: 'DirectWarehouse'
  },
  {
    title: 'ABC Calculated Forecast for Export',
    description: 'This report shows the calculated warehouse forecast units by member and ABC Item ID for the current month and the next 18 months, with the member item sup-class adjusted warehouse %. It is built to be exported.',
    url: 'ABCCalculatedForecast/index.html',
    category: 'Forecast & Sales',
    highlights: [
      'Warehouse forecast units',
      '19-month forecast',
      'Current month + 18 months',
      'By member and item',
      'Sup-class adjusted WH %',
      'Sup-class adjusted forecast',
      'Months by Forecast Date',
      'Filter by Member ID',
      'Filter by Parent Member Number',
      'Filter by ABC Item ID',
      'Export to Excel or CSV'
    ],
    topics: ['Warehouse Forecast', 'Sup-Class Adjustment', 'Forecast Export'],
    aliases: ['ABC Calculated Forecast', 'Calculated Forecast', 'Forecast Export'],
    filters: ['Member ID', 'Parent Member Number', 'ABC Item ID'],
    groups: ['WH Forecast Units'],
    columns: ['Member ID', 'Parent Member Number', 'ABC Item ID', 'Member Item Sup-Class Adj WH %',
      'Current Month WH Fcst', 'Current Month + 1 to + 18 WH Fcst (by month)'],
    defaults: 'No filters set; every filter is set to All. Months count forward from this month on Forecast Date, so the columns move on the 1st.',
    tableFilters: [],
    formulas: [
      {
        name: 'Current Month WH Fcst',
        formula: 'ROUND(SUM(CASE WHEN PERIOD_DIFF(`Current Period`, `Forecast Period`) = 0\n' +
          '  THEN `Sup-Class Adj Forecast Units` ELSE 0 END))',
        plain: 'Sup-class adjusted forecast units for this month, added up for each member and item and rounded to a whole unit.'
      },
      {
        name: 'Current Month + 1 to + 18 WH Fcst',
        formula: 'ROUND(SUM(CASE WHEN PERIOD_DIFF(`Forecast Period`, `Current Period`) = 1\n' +
          '  THEN `Sup-Class Adj Forecast Units` ELSE 0 END))',
        plain: 'The same for each month ahead: + 1 is next month, + 2 the month after, up to + 18 (the 1 in the formula becomes 2 ... 18).'
      },
      {
        name: 'Current Period',
        formula: 'YEAR(CURDATE()) * 100 + MONTH(CURDATE())',
        plain: 'This month as a year-month number, e.g. 202612 for December 2026.'
      },
      {
        name: 'Forecast Period',
        formula: 'YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)',
        plain: 'The month of each row\'s Forecast Date, as the same kind of year-month number, so it can be compared with Current Period.'
      }
    ],
    folder: 'ABCCalculatedForecast'
  },
  {
    title: 'Sales Order Review Tool',
    description: 'This table lists sales order lines for review, with the member PO, order and requested ship dates, approved and requested quantities month to date, available inventory, this and next month\'s warehouse forecast, and the item\'s sourcing, replenishment and planner details.',
    url: 'SalesOrderReviewTool/index.html',
    category: 'Member Services',
    tag: 'New',
    highlights: [
      'Sales order review',
      'Forecast issues',
      'Multiple issues',
      'Look up by ABC SO number',
      'Approved vs requested MTD',
      'Available inventory',
      'Warehouse forecast',
      'Requested ship date'
    ],
    topics: ['Sales Order Review', 'Forecast Issues', 'Multiple Issues'],
    filters: ['Inventory Planner', 'Parent Member Name', 'Forecast Issue', 'Multiple Issue', 'ABC SO Number'],
    columns: ['ABC SO Number', 'Member PO', 'Order Date', 'Requested Ship Date', 'Parent Member Name', 'Supplier Name', 'ABC Item ID',
      'Item Description', 'Approved Ordered MTD', 'Member Requested QTY MTD', 'Available Inventory', 'Current Month WH Forecast',
      'Next Month WH Forecast', 'Ordered Quantity', 'Inventory Planner', 'Import/Domestic', 'Country of Origin', 'Port Location',
      'Replenishment Status', 'Replen Type', 'Distribution Source', 'Hazmat', 'Order Reference', 'Program Name', 'Brand Name', 'Forecaster'],
    defaults: 'Forecast Issue is set to Yes; every other filter is set to All.',
    aliases: ['SO Review Tool', 'Sales Order Review'],
    folder: 'SalesOrderReviewTool'
  }
];
