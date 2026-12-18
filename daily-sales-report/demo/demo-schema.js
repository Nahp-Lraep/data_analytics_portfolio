window.DEMO_SCHEMA = {
 "columns": [
  "Date",
  "Line Type",
  "Sales Dollars",
  "TY YTD",
  "LY YTD",
  "TY MTD",
  "Is Business Day",
  "TM or LM",
  "Ordered Quantity",
  "Invoiced Quantity",
  "Inventory Value",
  "Business Unit",
  "Month",
  "Order Class",
  "Actual Sales Dollars",
  "Current Month",
  "TY Sales",
  "MTD Budget",
  "LY Sales",
  "Margin Dollars",
  "TY Margin",
  "Budget Sales YTD",
  "Budget Margin",
  "LY Margin",
  "YTD Budget",
  "Year",
  "Last Header Invoice Date",
  "Invoiced",
  "Ordered",
  "Line Status",
  "Replenishment Status",
  "Rows",
  "Taken",
  "Header Requested Ship Date",
  "Sales Dollars Ordered",
  "Excluded Member Number",
  "Member Number",
  "ABC Item ID",
  "Past Due Sales Dollars",
  "Lines",
  "Document Status",
  "Tracking ahead of budget",
  "Tracking slightly behind budget",
  "Tracking behind budget"
 ],
 "datasets": {
  "ViewABCDailySalesRecap": {
   "fields": {
    "date": "Date",
    "lineType": "Line Type",
    "salesDollars": "Sales Dollars"
   }
  },
  "DailySalesRecapPROD": {
   "fields": {
    "date": "Date",
    "lineType": "Line Type",
    "tyYtd": "TY YTD",
    "lyYtd": "LY YTD",
    "tyMtd": "TY MTD",
    "isBusinessDay": "Is Business Day",
    "tmOrLm": "TM or LM",
    "salesDollars": "Sales Dollars"
   }
  },
  "salesorderprod": {
   "fields": {
    "orderedQuantity": "Ordered Quantity",
    "invoicedQuantity": "Invoiced Quantity"
   }
  },
  "monthlyinventsnapshots": {
   "fields": {
    "inventoryValue": "Inventory Value"
   }
  }
 },
 "hints": {
  "TM or LM": [
   "TM"
  ],
  "Line Type": [
   "Invoice",
   "Budget"
  ],
  "Current Month": [
   "Yes"
  ],
  "TY YTD": [
   "Yes"
  ],
  "LY YTD": [
   "Yes"
  ],
  "Line Status": [
   "Open Order",
   "Canceled",
   "Invoiced"
  ],
  "Order Class": [
   "Warehouse"
  ],
  "Replenishment Status": [
   "Active",
   "Active Not Replenished",
   "Close Out",
   "Watch"
  ],
  "Document Status": [
   "Confirmation"
  ]
 },
 "lineTypeAliases": [
  "ViewABCDailySalesRecap",
  "DailySalesRecapPROD",
  "salesorderprod",
  "monthlyinventsnapshots"
 ]
};
