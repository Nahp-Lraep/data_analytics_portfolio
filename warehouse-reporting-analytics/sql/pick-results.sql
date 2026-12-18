SELECT
  DATE(`Line Close Date Time`),
  SUM(`Cases Processed`),
  SUM(`Eaches Processed`),
  SUM(`Pallets Processed`),
  COUNT(*)
FROM WarehouseWorkDEV
WHERE `Line Work Type` IN ('Pick')
  AND `workclassid` IN ('Conveyor', 'PTL Convey', 'SOCS', 'SOFullPL')
GROUP BY
  DATE(`Line Close Date Time`);

SELECT
  `ABC Item ID`,
  `Item Description`,
  `userid`,
  `workclassid`,
  `Line Close Date Time`,
  SUM(`Cases Processed`),
  SUM(`Eaches Processed`),
  SUM(`Pallets Processed`)
FROM WarehouseWorkDEV
WHERE `Line Work Type` IN ('Pick')
  AND `workclassid` IN ('Conveyor', 'PTL Convey', 'SOCS', 'SOFullPL')
  AND `Line Close Date Time` >= '2026-12-01'
  AND `Line Close Date Time` < '2026-12-19'
GROUP BY
  `ABC Item ID`,
  `Item Description`,
  `userid`,
  `workclassid`,
  `Line Close Date Time`;

SELECT
  `ABC Item ID`,
  `userid`,
  `workclassid`,
  `Line Close Date Time`,
  SUM(`Cases Processed`)
FROM WarehouseWorkDEV
WHERE `Line Work Type` IN ('Pick')
  AND `workclassid` IN ('Conveyor', 'PTL Convey', 'SOCS', 'SOFullPL')
  AND `Line Close Date Time` >= '2026-12-01'
  AND `Line Close Date Time` < '2026-12-19'
GROUP BY
  `ABC Item ID`,
  `userid`,
  `workclassid`,
  `Line Close Date Time`;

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
  DATE_FORMAT(`Line Close Date Time`, '%v'),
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
  DATE_FORMAT(`Line Close Date Time`, '%v');
