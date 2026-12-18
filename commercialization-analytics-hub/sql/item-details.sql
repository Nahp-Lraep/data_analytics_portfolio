SELECT
  MAX(`Date`) AS `maxDate`,
  MAX(`Update Date`) AS `updateDate`
FROM DailySalesRecap
WHERE `Line Type` = 'Invoice';

SELECT
  `Business Unit`
FROM DailySalesRecap
GROUP BY
  `Business Unit`;

SELECT
  `ABC Item ID`,
  MAX(`Item Description`) AS `desc`,
  MAX(`Item Barcode`) AS `upc`,
  MAX(`Business Unit`) AS `bu`,
  MAX(`Replenishment Status`) AS `status`,
  MAX(`Supplier Part Number`) AS `part`
FROM DailySalesRecap
WHERE `Business Unit` IN ('Automotive')
GROUP BY
  `ABC Item ID`;

SELECT
  `ABC Item ID`,
  `Program Name`
FROM DailySalesRecap
WHERE `Business Unit` IN ('Automotive')
GROUP BY
  `ABC Item ID`,
  `Program Name`;

SELECT
  `ABC Item ID`,
  MAX(`Program Name`) AS `program`,
  SUM(CASE WHEN `TY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END) AS `ytd`,
  SUM(CASE WHEN `Date` >= '2025-12-19' THEN `Sales Dollars` ELSE 0 END) AS `r52`
FROM DailySalesRecap
WHERE `Line Type` = 'Invoice'
  AND `Business Unit` = 'Automotive'
  AND `Date` >= '2025-12-19'
GROUP BY
  `ABC Item ID`;

SELECT
  `Business Unit`,
  SUM(`Invoiced Quantity`),
  SUM(`Ordered Quantity`)
FROM salesorders
WHERE `Line Status` IN ('Canceled', 'Invoiced')
  AND `Order Class` = 'Warehouse'
  AND `Replenishment Status` = 'Active'
  AND (CASE WHEN DAY(CURDATE()) = 1 AND MONTH(`Last Header Invoice Date`) = MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)) AND YEAR(`Last Header Invoice Date`) = YEAR(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)) THEN 1 WHEN DAY(CURDATE()) != 1 AND MONTH(`Last Header Invoice Date`) = MONTH(CURDATE()) AND YEAR(`Last Header Invoice Date`) = YEAR(CURDATE()) THEN 1 ELSE 0 END) = 1
GROUP BY
  `Business Unit`;

SELECT
  DISTINCT `ABC Item ID`
FROM salesorders;

SELECT
  DISTINCT `Supplier Name`
FROM salesorders;
