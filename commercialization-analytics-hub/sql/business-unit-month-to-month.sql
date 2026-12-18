SELECT
  `Business Unit`,
  `ABC Private Brand` AS `Brand Flag`,
  SUM(`Units`) AS `Total Units`,
  SUM(`Sales $`) AS `Total Dollars`
FROM DailySalesRecap
WHERE `Line Type` = 'Invoice'
  AND `Date` >= '2025-12-19'
  AND `Date` < '2026-12-19'
GROUP BY
  `Business Unit`,
  `ABC Private Brand`;

SELECT
  `Program Name`,
  `ABC Item ID` AS `Item ID`,
  `Item Description` AS `Item Description`,
  `Month Short Name`,
  `ABC Private Brand` AS `Brand Flag`,
  SUM(`Units`) AS `Total Units`,
  SUM(`Sales $`) AS `Total Dollars`
FROM DailySalesRecap
WHERE `Business Unit` = 'Sporting Goods'
  AND `Line Type` = 'Invoice'
  AND `Date` >= '2025-12-19'
  AND `Date` < '2026-12-19'
GROUP BY
  `Program Name`,
  `ABC Item ID`,
  `Item Description`,
  `Month Short Name`,
  `ABC Private Brand`;
