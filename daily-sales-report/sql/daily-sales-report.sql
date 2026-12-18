SELECT
  `Business Unit`,
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END) AS `TY Sales`,
  SUM(CASE WHEN `Line Type` = 'Budget' AND `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN `Sales Dollars` ELSE 0 END) AS `MTD Budget`,
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `LY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END) AS `LY Sales`,
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' THEN `Margin Dollars` ELSE 0 END) AS `TY Margin`,
  SUM(CASE WHEN `Line Type` = 'Budget' AND `TY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END) AS `Budget Sales YTD`,
  SUM(CASE WHEN `Line Type` = 'Budget' AND `TY YTD` = 'Yes' THEN `Margin Dollars` ELSE 0 END) AS `Budget Margin`,
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `LY YTD` = 'Yes' THEN `Margin Dollars` ELSE 0 END) AS `LY Margin`
FROM DailySalesRecapPROD
WHERE ((`TM or LM` = 'TM' AND MONTH(`Date`) = 12) OR ((`TM or LM` IS NULL OR `TM or LM` <> 'TM') AND MONTH(`Date`) = 11))
GROUP BY
  `Business Unit`;

SELECT
  `Business Unit`,
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END) AS `TY Sales`,
  SUM(CASE WHEN `Line Type` = 'Budget' AND `TY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END) AS `YTD Budget`,
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `LY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END) AS `LY Sales`,
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' THEN `Margin Dollars` ELSE 0 END) AS `TY Margin`,
  SUM(CASE WHEN `Line Type` = 'Budget' AND `TY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END) AS `Budget Sales YTD`,
  SUM(CASE WHEN `Line Type` = 'Budget' AND `TY YTD` = 'Yes' THEN `Margin Dollars` ELSE 0 END) AS `Budget Margin`,
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `LY YTD` = 'Yes' THEN `Margin Dollars` ELSE 0 END) AS `LY Margin`
FROM DailySalesRecapPROD
GROUP BY
  `Business Unit`;

SELECT
  `Date`,
  `Line Type`,
  `TY YTD`,
  SUM(`Sales Dollars`) AS `Sales Dollars`
FROM DailySalesRecapPROD
WHERE `Line Type` IN ('Invoice', 'Budget')
  AND `Date` >= '2024-01-01'
  AND `Date` < '2027-01-01'
GROUP BY
  `Date`,
  `Line Type`,
  `TY YTD`;

SELECT
  `Date`,
  `Order Class`,
  SUM(CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` ELSE 0 END) AS `Actual Sales Dollars`
FROM ViewABCDailySalesRecap
WHERE `Date` >= '2026-12-01'
  AND `Date` < '2027-01-01'
GROUP BY
  `Date`,
  `Order Class`;

SELECT
  SUM(`Invoiced Quantity`) AS `Invoiced`,
  SUM(`Ordered Quantity`) AS `Ordered`
FROM salesorderprod
WHERE `Line Status` IN ('Canceled', 'Invoiced')
  AND `Order Class` IN ('Warehouse')
  AND `Replenishment Status` IN ('Active')
  AND `Last Header Invoice Date` >= '2026-12-01'
  AND `Last Header Invoice Date` < '2027-01-01';

SELECT
  SUM(`Inventory Value`) AS `Inventory Value`,
  COUNT(*) AS `Rows`,
  MAX(`Date`) AS `Taken`
FROM monthlyinventsnapshots
WHERE `Date` >= '2026-12-18'
  AND `Date` < '2026-12-19';

SELECT
  SUM(`Sales Dollars Ordered`) AS `Past Due Sales Dollars`,
  COUNT(*) AS `Lines`
FROM salesorderprod
WHERE `Document Status` IN ('Confirmation')
  AND `Line Status` IN ('Open Order')
  AND `Order Class` IN ('Warehouse')
  AND `Replenishment Status` IN ('Active', 'Active Not Replenished', 'Close Out', 'Watch')
  AND `Header Requested Ship Date` < '2026-12-18'
  AND (`Member Number` IS NULL OR NOT (UPPER(`Member Number`) LIKE 'SHW%' OR UPPER(`Member Number`) LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%'));
