SELECT
  YEAR(`Received Date`) AS y,
  MONTH(`Received Date`) AS mo,
  SUM(`Received Quantity`) AS n,
  SUM(`Ordered Quantity`) AS d
FROM purchaseordersprod
WHERE `Order Status` IN ('Received', 'Recieved', 'Invoiced')
  AND (`Replenishment Status` IN ('Active', 'Watch'))
  AND (`Order Class` IN ('Warehouse'))
  AND `Received Date` >= '2025-01-01'
  AND `Received Date` < '2027-01-01'
GROUP BY
  YEAR(`Received Date`),
  MONTH(`Received Date`);

SELECT
  YEAR(`First Header Invoice Date`) AS y,
  MONTH(`First Header Invoice Date`) AS mo,
  SUM(`Invoiced Quantity`) AS n,
  SUM(`Ordered Quantity`) AS d
FROM salesorders
WHERE `Line Status` IN ('Canceled', 'Cancelled', 'Invoiced')
  AND `Sales Type` IN ('Sales Order')
  AND (`Replenishment Status` IN ('Active', 'Watch'))
  AND (`Order Class` IN ('Warehouse'))
  AND `First Header Invoice Date` >= '2025-01-01'
  AND `First Header Invoice Date` < '2027-01-01'
GROUP BY
  YEAR(`First Header Invoice Date`),
  MONTH(`First Header Invoice Date`);

SELECT
  `Import/Domestic` AS k,
  YEAR(`First Header Invoice Date`) AS y,
  MONTH(`First Header Invoice Date`) AS mo,
  SUM(`Invoiced Quantity`) AS n,
  SUM(`Ordered Quantity`) AS d
FROM salesorders
WHERE `Line Status` IN ('Canceled', 'Cancelled', 'Invoiced')
  AND `Sales Type` IN ('Sales Order')
  AND (`Replenishment Status` IN ('Active', 'Watch'))
  AND (`Order Class` IN ('Warehouse'))
  AND `First Header Invoice Date` >= '2025-01-01'
  AND `First Header Invoice Date` < '2027-01-01'
GROUP BY
  `Import/Domestic`,
  YEAR(`First Header Invoice Date`),
  MONTH(`First Header Invoice Date`);

SELECT
  `Program Name`,
  `Supplier Name`,
  `ABC Item ID`,
  `Item Description`,
  SUM(`Received Quantity`) AS n,
  SUM(`Ordered Quantity`) AS d
FROM purchaseordersprod
WHERE `Order Status` IN ('Received', 'Recieved', 'Invoiced')
  AND (`Replenishment Status` IN ('Active', 'Watch'))
  AND (`Order Class` IN ('Warehouse'))
  AND `Received Date` >= '2026-11-01'
  AND `Received Date` < '2026-12-01'
GROUP BY
  `Program Name`,
  `Supplier Name`,
  `ABC Item ID`,
  `Item Description`
LIMIT 50000;

SELECT
  `Replenishment Status` AS c0
FROM purchaseordersprod
WHERE `Order Status` IN ('Received', 'Recieved', 'Invoiced')
  AND (`Order Class` IN ('Warehouse'))
GROUP BY
  `Replenishment Status`;

SELECT
  `Order Class` AS c0
FROM purchaseordersprod
WHERE `Order Status` IN ('Received', 'Recieved', 'Invoiced')
  AND (`Replenishment Status` IN ('Active', 'Watch'))
GROUP BY
  `Order Class`;

SELECT
  `Business Unit`,
  `Program Name`,
  `Supplier Name`,
  `ABC Item ID`,
  `Item Description`,
  SUM(`Invoiced Quantity`) AS n,
  SUM(`Ordered Quantity`) AS d
FROM salesorders
WHERE `Line Status` IN ('Canceled', 'Cancelled', 'Invoiced')
  AND `Sales Type` IN ('Sales Order')
  AND (`Replenishment Status` IN ('Active', 'Watch'))
  AND (`Order Class` IN ('Warehouse'))
  AND `First Header Invoice Date` >= '2026-11-01'
  AND `First Header Invoice Date` < '2026-12-01'
GROUP BY
  `Business Unit`,
  `Program Name`,
  `Supplier Name`,
  `ABC Item ID`,
  `Item Description`
LIMIT 50000;
