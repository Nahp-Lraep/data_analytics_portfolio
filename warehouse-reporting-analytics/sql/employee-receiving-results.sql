SELECT
  `Supplier Name`,
  DATE(`Line Close Date Time`),
  SUM(`Cases Processed`),
  SUM(`Eaches Processed`),
  SUM(`Pallets Processed`)
FROM WarehouseWorkDEV
WHERE `Header Work Status` IN ('Closed')
  AND `Line Work Type` IN ('Pick')
  AND `WH Location ID` IN ('RECV')
  AND `workclassid` IN ('PORec')
  AND `Line Close Date Time` >= '2026-12-01'
  AND `Line Close Date Time` < '2026-12-19'
GROUP BY
  `Supplier Name`,
  DATE(`Line Close Date Time`);

SELECT
  `userid`,
  DATE(`Line Close Date Time`),
  SUM(`Cases Processed`),
  SUM(`Eaches Processed`),
  SUM(`Pallets Processed`)
FROM WarehouseWorkDEV
WHERE `Header Work Status` IN ('Closed')
  AND `Line Work Type` IN ('Pick')
  AND `WH Location ID` IN ('RECV')
  AND `workclassid` IN ('PORec')
  AND `Line Close Date Time` >= '2026-12-01'
  AND `Line Close Date Time` < '2026-12-19'
GROUP BY
  `userid`,
  DATE(`Line Close Date Time`);

SELECT
  `Supplier Name`,
  `ABC Item ID`,
  `Item Description`,
  DATE(`Line Close Date Time`),
  SUM(`Cases Processed`),
  SUM(`Eaches Processed`),
  SUM(`Pallets Processed`)
FROM WarehouseWorkDEV
WHERE `Line Close Date Time` >= '2026-12-01'
  AND `Line Close Date Time` < '2026-12-19'
GROUP BY
  `Supplier Name`,
  `ABC Item ID`,
  `Item Description`,
  DATE(`Line Close Date Time`);

SELECT
  `ABC Order Number`,
  `Supplier Name`,
  `ABC Item ID`,
  `Item Description`,
  `Case Quantity`,
  `Pallet Quantity`,
  `userid`,
  `workclassid`,
  `Line Close Date Time`,
  `Order Status`,
  SUM(`Eaches Processed`),
  SUM(`Cases Processed`),
  SUM(`Pallets Processed`)
FROM WarehouseWorkDEV
WHERE `Header Work Status` IN ('Closed')
  AND `Line Work Type` IN ('Pick')
  AND `WH Location ID` IN ('RECV')
  AND `workclassid` IN ('PORec')
  AND `Line Close Date Time` >= '2026-12-01'
  AND `Line Close Date Time` < '2026-12-19'
GROUP BY
  `ABC Order Number`,
  `Supplier Name`,
  `ABC Item ID`,
  `Item Description`,
  `Case Quantity`,
  `Pallet Quantity`,
  `userid`,
  `workclassid`,
  `Line Close Date Time`,
  `Order Status`;
