window.DEMO_SCHEMA = {
 "columns": [
  "Line Close Date Time",
  "Eaches Processed",
  "Cases Processed",
  "Pallets Processed",
  "Unit of Measure",
  "Header Work Status",
  "Line Work Type",
  "WH Location ID",
  "Supplier Name",
  "ABC Item ID",
  "Item Description",
  "ABC Order Number",
  "Weekday",
  "workclassid",
  "userid",
  "Case Quantity",
  "Pallet Quantity",
  "Order Status",
  "Work Complete Date",
  "Work Complete Date Time",
  "Total Eaches",
  "Total Cases",
  "Total Pallets",
  "Rounded Pallets",
  "Week Of",
  "ABC PO Number",
  "Row Type",
  "Total PO Line Count",
  "Total Truck Count",
  "Header Requested Delivery Date",
  "Import/Domestic",
  "Line Status",
  "Order Class",
  "WH Landed Cost",
  "Physical Inventory",
  "Warehouse Location ID",
  "License Plate ID",
  "Original On Hand",
  "Adjustment Quantity",
  "New On Hand",
  "Posted Cost",
  "Adjustment Date",
  "Journal ID",
  "Employee Name",
  "Counting Reason Code",
  "Item Name",
  "Inventory Status",
  "On Order Next 10 Days",
  "True Available",
  "Landed EXT Cost",
  "Header Requested Ship Date",
  "Sales Dollars Ordered",
  "Item Load ID",
  "Member Number",
  "Parent Member Name",
  "Total",
  "Document Status",
  "Replenishment Status",
  "Item Load Status",
  "SO Line Number",
  "Total Sales $",
  "Total Line Count",
  "All time",
  "User ID",
  "Work Class ID",
  "cases",
  "eaches",
  "pallets",
  "To",
  "Date",
  "Day of Week",
  "pick results",
  "pick lines",
  "Line Work Status",
  "exceptZero",
  "Closed",
  "Pick",
  "PORec",
  "Conveyor",
  "PTL Convey",
  "SOCS",
  "SOFullPL",
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
  "On Hand Units",
  "Line Type",
  "Site ID",
  "Requested Ship Date",
  "Ordered Quantity",
  "Requested Delivery Date",
  "Invoiced Quantity",
  "Invoice Date",
  "Forecast Units",
  "Forecast Date",
  "WH ABC Cost",
  "ABC Invoice ID",
  "ZoneId",
  "PHYSICALINVENT",
  "AvailPhysical",
  "Site 10 Sales Minimum",
  "Conveyable Flag",
  "Case Length",
  "Case Width",
  "Case Height",
  "Item Weight",
  "ABC Item Status",
  "ReservPhysical",
  "Expiration Date",
  "AgingDate",
  "Calculated shelf life",
  "Shelf Life Days",
  "ABC WH Cost",
  "Case Weight",
  "Arrival",
  "wMSLocationId",
  "Location Line Type",
  "In Use Locations",
  "LocProfileId",
  "AdditionalZone1",
  "AdditionalZone2",
  "AdditionalZone3",
  "Aisle Location Level",
  "Warehouse ID",
  "InventStatusId",
  "Update Date",
  "wMSLocation",
  "InputBlockingCauseId",
  "OutputBlockingCauseId",
  "Loc Profile ID",
  "Additional Zone 1",
  "Additional Zone 2",
  "Additional Zone 3",
  "Zone ID",
  "AisleLocationLevel",
  "Invent Status ID",
  "UpdateDate",
  "ItemId",
  "Location Status",
  "Distribution Source",
  "Program Name",
  "MOD Pick Type",
  "Hazmat",
  "Site 10 Purchase Stop Flag",
  "Pallet Stackable",
  "PHYSICALDIMENSIONGROUPID",
  "Code 3",
  "Code 4",
  "Code 1",
  "LicensePlateId",
  "LastCountedUTCDateTime",
  "sortCode",
  "inventBatchId",
  "Inventory Check Flag",
  "ABC WH Member Price",
  "SSIWHSReplenishmentCategoryId",
  "Site 10 Sales Stop Flag",
  "WHSLP_DataLakeModified_DateTime",
  "Coverage Group",
  "Forecaster",
  "Category Manager",
  "Open WHS SOs Next 10 Days",
  "POs This Month",
  "POs Next Month",
  "Sales MTD",
  "Forecasted Sales MTD",
  "Sales Last Month",
  "Forecasted Sales Next Month",
  "Sales L12M",
  "Forecast Sales N12M",
  "Past Ship Date?",
  "Open WHS SOs Next 45 Days",
  "Open Sales Order Pallets",
  "MOD1 INV",
  "MOD2 INV",
  "MOD3 INV",
  "MOD4 INV",
  "MODMEZ INV",
  "TOTAL Physical INV in Warehouse",
  "TOTAL Available INV",
  "Toteable",
  "Distinct Items",
  "Locations",
  "Empty Locations",
  "Utilization",
  "Work ID",
  "Work Header Created Date and Time",
  "Work Quantity",
  "WorkTemplateCode",
  "Work Line Closed Date Time",
  "Target License Plate ID",
  "Original Work Quantity",
  "PL Qty",
  "Case QTY",
  "IP Qty",
  "EA Qty",
  "UnitId",
  "Work Template",
  "ABC SO Number",
  "SO Created Month-Year",
  "SO Created Year",
  "Created Month-Year",
  "Work Template Break",
  "% of Month",
  "Unit ID",
  "EQC Grouping",
  "Work Header Created Date Time",
  "Work Line Created Date",
  "Work Line Created Date and Time",
  "Work Line Created Date Time",
  "Work Order Type",
  "Sum Work Qty",
  "Pick Location Count",
  "Distinct License Plate",
  "Line Close Date Formatted",
  "Picks",
  "Lines",
  "Ordered Cases"
 ],
 "datasets": {
  "WarehouseWorkDEV": {
   "fields": {}
  },
  "purchaseorders": {
   "fields": {}
  },
  "InventoryAdjustments": {
   "fields": {}
  },
  "SalesOrders": {
   "fields": {}
  },
  "WHExceptionLocations": {
   "fields": {}
  },
  "WarehouseWorkPROD": {
   "fields": {}
  },
  "crossfunctional": {
   "fields": {}
  },
  "warehouseinventprod": {
   "fields": {}
  }
 },
 "hints": {
  "Unit of Measure": [
   "Cases",
   "Eaches",
   "Pallets"
  ],
  "Header Work Status": [
   "Closed"
  ],
  "Line Work Type": [
   "Pick"
  ],
  "WH Location ID": [
   "RECV"
  ],
  "workclassid": [
   "PORec",
   "Conveyor",
   "PTL Convey",
   "SOCS",
   "SOFullPL"
  ],
  "Import/Domestic": [
   "Domestic"
  ],
  "Line Status": [
   "Open Order"
  ],
  "Order Class": [
   "Warehouse",
   "Direct"
  ],
  "Document Status": [
   "Confirmation"
  ],
  "Line Type": [
   "Sales Order",
   "Purchase Order"
  ],
  "Item Load Status": [
   "In Progress"
  ],
  "Order Status": [
   "Open Order"
  ],
  "ZoneId": [
   "MOD1",
   "MOD2",
   "MOD3",
   "MOD4",
   "MODMEZ"
  ],
  "Conveyable Flag": [
   "No"
  ],
  "ABC Item Status": [
   "Discontinued"
  ],
  "Location Line Type": [
   "Location without Items",
   "Location with Items"
  ],
  "Distribution Source": [
   "ABC WH and Supplier Direct",
   "ABC WHSE"
  ],
  "InputBlockingCauseId": [
   "Do not use",
   "Inactive"
  ],
  "WorkTemplateCode": [
   "M1 White",
   "M1 Orange",
   "Tote Case",
   "Case Pick Mod",
   "Food",
   "SO Pick",
   "BULK HTP",
   "Cages",
   "HTP",
   "PF NONCON",
   "M3 White",
   "M4 White",
   "FULL PL Pick - AIR",
   "Full PL Pick OB",
   "SO MOD"
  ],
  "UnitId": [
   "CS",
   "EA",
   "IP",
   "PL"
  ],
  "Work Class ID": [
   "Conveyor",
   "SOCS",
   "SOFullPL"
  ],
  "Line Work Status": [
   "Closed",
   "Canceled"
  ],
  "Work Order Type": [
   "Sales Orders"
  ],
  "Supplier Name": [
   "Vendor Co"
  ]
 },
 "rareHints": {
  "Supplier Name": [
   "Vendor Co"
  ],
  "Line Work Status": [
   "Canceled"
  ]
 },
 "lineTypeAliases": [
  "crossfunctional",
  "warehouseinventprod"
 ]
};
