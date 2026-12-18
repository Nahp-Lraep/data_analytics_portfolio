SELECT
  YEAR(`Line Close Date Time`),
  MONTH(`Line Close Date Time`),
  SUM(`Cases Processed`),
  SUM(`Eaches Processed`),
  SUM(`Pallets Processed`)
FROM WarehouseWorkDEV
WHERE `Line Close Date Time` >= '2024-01-01'
  AND `Line Close Date Time` < '2027-01-01'
  AND `Line Work Status` IN ('Closed')
  AND `Line Work Type` IN ('Pick')
  AND `workclassid` IN ('Conveyor', 'PTL Convey', 'SOCS', 'SOFullPL')
GROUP BY
  YEAR(`Line Close Date Time`),
  MONTH(`Line Close Date Time`);

SELECT
  YEAR(`Line Close Date Time`),
  MONTH(`Line Close Date Time`),
  SUM(`Cases Processed`),
  SUM(`Eaches Processed`),
  SUM(`Pallets Processed`)
FROM WarehouseWorkDEV
WHERE `Line Close Date Time` >= '2024-01-01'
  AND `Line Close Date Time` < '2027-01-01'
  AND `Line Work Status` IN ('Closed')
  AND `Line Work Type` IN ('Pick')
  AND `workclassid` IN ('PORec')
GROUP BY
  YEAR(`Line Close Date Time`),
  MONTH(`Line Close Date Time`);

SELECT
  DATE(`Work Header Created Date and Time`),
  `WorkTemplateCode`,
  SUM(`Work Quantity`)
FROM WarehouseWorkPROD
WHERE `Work Header Created Date and Time` >= '2025-12-01'
  AND `Work Header Created Date and Time` < '2026-12-19'
  AND (`Line Work Status` IS NULL OR `Line Work Status` NOT IN ('Canceled'))
  AND `Line Work Type` IN ('Pick')
  AND `Work Class ID` IN ('Conveyor', 'SOCS', 'SOFullPL')
  AND (`WorkTemplateCode` IS NULL OR `WorkTemplateCode` NOT IN ('Apparel', 'FedEx bulk', 'PTL V2', 'Upper picks', 'work around'))
GROUP BY
  DATE(`Work Header Created Date and Time`),
  `WorkTemplateCode`;

SELECT
  DATE(`Work Header Created Date and Time`),
  `WorkTemplateCode`,
  COUNT(`Work ID`)
FROM WarehouseWorkPROD
WHERE `Work Header Created Date and Time` >= '2025-12-01'
  AND `Work Header Created Date and Time` < '2026-12-19'
  AND (`Line Work Status` IS NULL OR `Line Work Status` NOT IN ('Canceled'))
  AND `Line Work Type` IN ('Pick')
  AND `Work Class ID` IN ('PORec')
GROUP BY
  DATE(`Work Header Created Date and Time`),
  `WorkTemplateCode`;

SELECT
  `ABC Item ID`,
  `WorkTemplateCode`,
  SUM(`Work Quantity`)
FROM WarehouseWorkPROD
WHERE `Work Line Created Date` >= '2026-01-01'
  AND `Work Line Created Date` < '2026-12-19'
  AND (`Line Work Status` IS NULL OR `Line Work Status` NOT IN ('Canceled'))
  AND `Line Work Type` IN ('Pick')
  AND `Work Class ID` IN ('Conveyor', 'SOCS', 'SOFullPL')
  AND `WorkTemplateCode` IN ('BULK HTP', 'Blue', 'Brown', 'Cages', 'Case Pick Mod', 'FULL PL Pick - AIR', 'Food', 'Full PL Pick OB', 'Green', 'HTP', 'M1 Orange', 'M1 White', 'M3 White', 'M4 White', 'PF NONCON', 'Pink', 'Red', 'SO MOD', 'SO Pick', 'Tote Case')
GROUP BY
  `ABC Item ID`,
  `WorkTemplateCode`;

SELECT
  YEAR(`Work Header Created Date and Time`),
  MONTH(`Work Header Created Date and Time`),
  SUM(`Work Quantity`),
  COUNT(`Warehouse Location ID`),
  COUNT(DISTINCT `Target License Plate ID`)
FROM WarehouseWorkPROD
WHERE `Line Work Status` IN ('Closed')
  AND `Line Work Type` IN ('Pick')
  AND `Work Class ID` IN ('SOCS')
  AND `Work Order Type` IN ('Sales Orders')
  AND `WorkTemplateCode` IN ('SO MOD')
GROUP BY
  YEAR(`Work Header Created Date and Time`),
  MONTH(`Work Header Created Date and Time`);

SELECT
  DATE(`Line Close Date Time`),
  SUM(`Cases Processed`)
FROM WarehouseWorkDEV
WHERE `Line Close Date Time` >= '2024-01-01'
  AND `Line Close Date Time` < '2027-01-01'
  AND `Line Work Status` IN ('Closed')
  AND `Line Work Type` IN ('Pick')
  AND `Work Class ID` IN ('Conveyor', 'SOCS', 'SOFullPL')
GROUP BY
  DATE(`Line Close Date Time`);

SELECT
  DISTINCT `Unit ID`
FROM WarehouseWorkDEV
WHERE `Line Close Date Time` IS NOT NULL
  AND `Line Work Type` IN ('Pick')
  AND `Work Class ID` IN ('Conveyor', 'SOCS', 'SOFullPL');

SELECT
  DATE(`Line Close Date Time`),
  SUM(`Original Work Quantity`),
  COUNT(`Original Work Quantity`)
FROM WarehouseWorkDEV
WHERE `Line Close Date Time` IS NOT NULL
  AND `Line Work Type` IN ('Pick')
  AND `Work Class ID` IN ('Conveyor', 'SOCS', 'SOFullPL')
  AND (`Unit ID` IN ('CS', 'EA', 'IP', 'PL'))
GROUP BY
  DATE(`Line Close Date Time`);

SELECT
  DATE(`Line Close Date Time`),
  `Unit ID`,
  SUM(`Original Work Quantity`)
FROM WarehouseWorkDEV
WHERE `Line Close Date Time` IS NOT NULL
  AND `Line Work Type` IN ('Pick')
  AND `Work Class ID` IN ('Conveyor', 'SOCS', 'SOFullPL')
  AND `Unit ID` IN ('CS', 'EA', 'IP', 'PL')
  AND (`Unit ID` IN ('CS', 'EA', 'IP', 'PL'))
GROUP BY
  DATE(`Line Close Date Time`),
  `Unit ID`;

SELECT
  DATE(`Line Close Date Time`),
  `Unit ID`,
  SUM(`Original Work Quantity`),
  COUNT(`Original Work Quantity`)
FROM WarehouseWorkDEV
WHERE `Line Close Date Time` >= '2025-01-01'
  AND `Line Close Date Time` < '2027-01-01'
  AND `Line Work Type` IN ('Pick')
  AND `Work Class ID` IN ('Conveyor', 'SOCS', 'SOFullPL')
  AND `Unit ID` IN ('CS', 'EA', 'IP', 'PL')
GROUP BY
  DATE(`Line Close Date Time`),
  `Unit ID`;

SELECT
  `Work Template`,
  `Unit ID`,
  `ABC Item ID`,
  SUM(`Original Work Quantity`),
  COUNT(`Original Work Quantity`)
FROM WarehouseWorkDEV
WHERE `Line Close Date Time` >= '2026-01-01'
  AND `Line Close Date Time` < '2027-01-01'
  AND `Line Work Type` IN ('Pick')
  AND `Work Class ID` IN ('Conveyor', 'SOCS', 'SOFullPL')
  AND `Unit ID` IN ('CS', 'EA', 'IP', 'PL')
GROUP BY
  `Work Template`,
  `Unit ID`,
  `ABC Item ID`;
