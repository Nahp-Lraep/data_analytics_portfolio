SELECT
  `Replenishment Status` AS c0
FROM crossfunctional
WHERE `Line Type` IN ('Forecast', 'Sales Invoice')
  AND (`Parent Member Name` IS NULL OR `Parent Member Name` NOT IN ('Member AM', 'Member AI', 'Member AJ', 'Member AC', 'Member AK', 'Member AL'))
  AND (`Replenishment Status` IS NULL OR `Replenishment Status` NOT IN ('Discontinued'))
  AND `Program Name` IS NOT NULL
  AND `Program Name` <> ''
  AND `Replenishment Status` IS NOT NULL
  AND `Replenishment Status` <> ''
  AND `Parent Member Name` IS NOT NULL
  AND `Parent Member Name` <> ''
GROUP BY
  `Replenishment Status`;

SELECT
  `Parent Member Name` AS c0
FROM crossfunctional
WHERE `Line Type` IN ('Forecast', 'Sales Invoice')
  AND (`Parent Member Name` IS NULL OR `Parent Member Name` NOT IN ('Member AM', 'Member AI', 'Member AJ', 'Member AC', 'Member AK', 'Member AL'))
  AND (`Replenishment Status` IS NULL OR `Replenishment Status` NOT IN ('Discontinued'))
  AND `Program Name` IS NOT NULL
  AND `Program Name` <> ''
  AND `Replenishment Status` IS NOT NULL
  AND `Replenishment Status` <> ''
  AND `Parent Member Name` IS NOT NULL
  AND `Parent Member Name` <> ''
GROUP BY
  `Parent Member Name`;

SELECT
  `Order Class` AS c0
FROM crossfunctional
WHERE `Line Type` IN ('Forecast', 'Sales Invoice')
  AND (`Parent Member Name` IS NULL OR `Parent Member Name` NOT IN ('Member AM', 'Member AI', 'Member AJ', 'Member AC', 'Member AK', 'Member AL'))
  AND (`Replenishment Status` IS NULL OR `Replenishment Status` NOT IN ('Discontinued'))
  AND `Program Name` IS NOT NULL
  AND `Program Name` <> ''
  AND `Replenishment Status` IS NOT NULL
  AND `Replenishment Status` <> ''
  AND `Parent Member Name` IS NOT NULL
  AND `Parent Member Name` <> ''
GROUP BY
  `Order Class`;

SELECT
  `Program Name` AS c0
FROM crossfunctional
WHERE `Line Type` IN ('Forecast', 'Sales Invoice')
  AND (`Parent Member Name` IS NULL OR `Parent Member Name` NOT IN ('Member AM', 'Member AI', 'Member AJ', 'Member AC', 'Member AK', 'Member AL'))
  AND (`Replenishment Status` IS NULL OR `Replenishment Status` NOT IN ('Discontinued'))
  AND `Program Name` IS NOT NULL
  AND `Program Name` <> ''
  AND `Replenishment Status` IS NOT NULL
  AND `Replenishment Status` <> ''
  AND `Parent Member Name` IS NOT NULL
  AND `Parent Member Name` <> ''
GROUP BY
  `Program Name`;

SELECT
  `ABC Item ID` AS c0,
  `Parent Member Name` AS c1,
  SUM(`On Hand Units`) AS u,
  COUNT(`On Hand Units`) AS n
FROM crossfunctional
WHERE `Line Type` IN ('Forecast', 'Sales Invoice')
  AND (`Parent Member Name` IS NULL OR `Parent Member Name` NOT IN ('Member AM', 'Member AI', 'Member AJ', 'Member AC', 'Member AK', 'Member AL'))
  AND (`Replenishment Status` IS NULL OR `Replenishment Status` NOT IN ('Discontinued'))
  AND `Program Name` IS NOT NULL
  AND `Program Name` <> ''
  AND `Replenishment Status` IS NOT NULL
  AND `Replenishment Status` <> ''
  AND `Parent Member Name` IS NOT NULL
  AND `Parent Member Name` <> ''
  AND (`Replenishment Status` IN ('Active'))
  AND (`Order Class` IN ('Warehouse'))
GROUP BY
  `ABC Item ID`,
  `Parent Member Name`;

SELECT
  `Program Name` AS c0,
  `Supplier Name` AS c1,
  `ABC Item ID` AS c2,
  `Item Description` AS c3,
  `Replenishment Status` AS c4,
  `Parent Member Name` AS c5,
  `Inventory Planner` AS c6,
  `Business Unit` AS c7,
  YEAR(`Forecast Date`) AS y,
  MONTH(`Forecast Date`) AS m,
  SUM(`Forecast Units`) AS u
FROM crossfunctional
WHERE `Line Type` = 'Forecast'
  AND `Forecast Date` >= '2025-12-01'
  AND `Forecast Date` < '2027-12-01'
  AND (`Parent Member Name` IS NULL OR `Parent Member Name` NOT IN ('Member AM', 'Member AI', 'Member AJ', 'Member AC', 'Member AK', 'Member AL'))
  AND (`Replenishment Status` IS NULL OR `Replenishment Status` NOT IN ('Discontinued'))
  AND `Program Name` IS NOT NULL
  AND `Program Name` <> ''
  AND `Replenishment Status` IS NOT NULL
  AND `Replenishment Status` <> ''
  AND `Parent Member Name` IS NOT NULL
  AND `Parent Member Name` <> ''
  AND (`Replenishment Status` IN ('Active'))
  AND (`Order Class` IN ('Warehouse'))
GROUP BY
  `Program Name`,
  `Supplier Name`,
  `ABC Item ID`,
  `Item Description`,
  `Replenishment Status`,
  `Parent Member Name`,
  `Inventory Planner`,
  `Business Unit`,
  YEAR(`Forecast Date`),
  MONTH(`Forecast Date`);

SELECT
  `Program Name` AS c0,
  `Supplier Name` AS c1,
  `ABC Item ID` AS c2,
  `Item Description` AS c3,
  `Replenishment Status` AS c4,
  `Parent Member Name` AS c5,
  `Inventory Planner` AS c6,
  `Business Unit` AS c7,
  YEAR(`Invoice Date`) AS y,
  MONTH(`Invoice Date`) AS m,
  SUM(`Invoiced Quantity`) AS u
FROM crossfunctional
WHERE `Line Type` = 'Sales Invoice'
  AND `Invoice Date` >= '2025-12-01'
  AND `Invoice Date` < '2026-12-19'
  AND (`Parent Member Name` IS NULL OR `Parent Member Name` NOT IN ('Member AM', 'Member AI', 'Member AJ', 'Member AC', 'Member AK', 'Member AL'))
  AND (`Replenishment Status` IS NULL OR `Replenishment Status` NOT IN ('Discontinued'))
  AND `Program Name` IS NOT NULL
  AND `Program Name` <> ''
  AND `Replenishment Status` IS NOT NULL
  AND `Replenishment Status` <> ''
  AND `Parent Member Name` IS NOT NULL
  AND `Parent Member Name` <> ''
  AND (`Replenishment Status` IN ('Active'))
  AND (`Order Class` IN ('Warehouse'))
GROUP BY
  `Program Name`,
  `Supplier Name`,
  `ABC Item ID`,
  `Item Description`,
  `Replenishment Status`,
  `Parent Member Name`,
  `Inventory Planner`,
  `Business Unit`,
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`);

SELECT
  `ABC Item ID` AS c0,
  `Forecaster` AS c1
FROM crossfunctional
WHERE `Line Type` = 'Forecast'
  AND (`Parent Member Name` IS NULL OR `Parent Member Name` NOT IN ('Member AM', 'Member AI', 'Member AJ', 'Member AC', 'Member AK', 'Member AL'))
  AND (`Replenishment Status` IS NULL OR `Replenishment Status` NOT IN ('Discontinued'))
  AND `Program Name` IS NOT NULL
  AND `Program Name` <> ''
  AND `Replenishment Status` IS NOT NULL
  AND `Replenishment Status` <> ''
  AND `Parent Member Name` IS NOT NULL
  AND `Parent Member Name` <> ''
  AND (`Replenishment Status` IN ('Active'))
  AND (`Order Class` IN ('Warehouse'))
GROUP BY
  `ABC Item ID`,
  `Forecaster`;
