SELECT
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END),
  SUM(CASE WHEN (`Line Type` = 'Budget') AND `Date` >= '2026-01-01' AND `Date` <= '2026-12-18' THEN `Sales Dollars` ELSE 0 END),
  SUM(CASE WHEN (`Line Type` = 'Budget') AND `Date` >= '2026-01-01' AND `Date` < '2027-01-01' THEN `Sales Dollars` ELSE 0 END)
FROM DailySalesRecap
WHERE `Line Type` IN ('Invoice', 'Budget');

SELECT
  MONTH(`Date`),
  SUM(CASE WHEN `Line Type` = 'Budget' AND `Year` = 2026 THEN `Sales Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `Year` = 2024 THEN `Sales Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `Year` = 2025 THEN `Sales Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END)
FROM DailySalesRecap
WHERE `Line Type` IN ('Invoice', 'Budget')
  AND (CASE WHEN YEAR(`Date`) = 2026 OR YEAR(`Date`) = 2025 OR YEAR(`Date`) = 2024 THEN 'Include' ELSE 'Exclude' END) = 'Include'
GROUP BY
  MONTH(`Date`);

SELECT
  SUM(CASE WHEN `Last Header Invoice Date` >= '2026-12-01' AND `Last Header Invoice Date` < '2027-01-01' THEN `Invoiced Quantity` END),
  SUM(CASE WHEN `Last Header Invoice Date` >= '2026-12-01' AND `Last Header Invoice Date` < '2027-01-01' THEN `Ordered Quantity` END)
FROM salesorders
WHERE `Last Header Invoice Date` >= '2026-12-01'
  AND `Last Header Invoice Date` < '2027-01-01'
  AND `Line Status` IN ('Canceled', 'Invoiced')
  AND `Order Class` = 'Warehouse'
  AND `Replenishment Status` = 'Active';

SELECT
  SUM(CASE WHEN `Order Date` >= '2026-12-12' AND `Order Date` < '2026-12-19' THEN `Sales Price` * `SSI EDI Quantity` END)
FROM salesorders
WHERE `Order Date` >= '2026-12-12'
  AND `Order Date` < '2026-12-19'
  AND LOWER(`Document Status`) LIKE '%confirmation%'
  AND LOWER(`Order Class`) LIKE '%warehouse%'
  AND `Ordered Quantity` = 0
  AND `SSI EDI Quantity` >= 1
  AND `SSI EDI Quantity` <> `Ordered Quantity`;

SELECT
  SUM(CASE WHEN `Header Requested Ship Date` >= '1900-01-01' AND `Header Requested Ship Date` < '2026-12-18' THEN `Sales Dollars Ordered` END)
FROM salesorders
WHERE `Header Requested Ship Date` >= '1900-01-01'
  AND `Header Requested Ship Date` < '2026-12-18'
  AND `Document Status` = 'Confirmation'
  AND `Line Status` = 'Open Order'
  AND `Order Class` = 'Warehouse'
  AND `Replenishment Status` IN ('Active', 'Active Not Replenished', 'Close Out', 'Watch')
  AND `ABC Item ID` IS NOT NULL
  AND (CASE WHEN UPPER(`Member Number`) LIKE 'SHW%' OR UPPER(`Member Number`) LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) = 0;

SELECT
  SUM(CASE WHEN `Item Last Load Ship Confirm Date` >= '2026-12-12' AND `Item Last Load Ship Confirm Date` < '2026-12-19' THEN DATEDIFF(`Item Last Load Ship Confirm Date`, `Header Requested Ship Date`) END),
  COUNT(CASE WHEN `Item Last Load Ship Confirm Date` >= '2026-12-12' AND `Item Last Load Ship Confirm Date` < '2026-12-19' THEN DATEDIFF(`Item Last Load Ship Confirm Date`, `Header Requested Ship Date`) END)
FROM salesorders
WHERE `Item Last Load Ship Confirm Date` >= '2026-12-12'
  AND `Item Last Load Ship Confirm Date` < '2026-12-19';

SELECT
  YEAR(`Date`),
  MONTH(`Date`),
  SUM(`Inventory Value`)
FROM monthlyinventory
WHERE `Date` >= '2024-01-01'
  AND `Date` < '2027-01-01'
  AND `Date` <> '2026-12-18'
GROUP BY
  YEAR(`Date`),
  MONTH(`Date`);

SELECT
  SUM(`Inventory Value`)
FROM monthlyinventory
WHERE `Date` = '2026-12-18';

SELECT
  SUM(`Total Dead Stock Dollars`)
FROM surplusinvent
WHERE (CASE WHEN `WH Member Price` IS NULL OR `WH Member Price` = 0 THEN 'Remove' ELSE 'Keep' END) = 'Keep';

SELECT
  `Date`,
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Margin Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Budget' THEN `Margin Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Budget' THEN `Sales Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' AND `Order Class` = 'Warehouse' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' AND `Order Class` = 'Warehouse' THEN `Margin Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' AND `Order Class` = 'Warehouse' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Budget' AND `Order Class` = 'Warehouse' THEN `Margin Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Budget' AND `Order Class` = 'Warehouse' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' AND `Order Class` = 'Direct' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' AND `Order Class` = 'Direct' THEN `Margin Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' AND `Order Class` = 'Direct' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Budget' AND `Order Class` = 'Direct' THEN `Margin Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Budget' AND `Order Class` = 'Direct' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN `WH Fill Rate` END),
  COUNT(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN `WH Fill Rate` END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN `Direct Fill Rate` END),
  COUNT(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN `Direct Fill Rate` END)
FROM DailySalesRecap
WHERE ((`Date` >= '2026-12-01' AND `Date` < '2026-12-18'))
GROUP BY
  `Date`
ORDER BY
  `Date` DESC;

SELECT
  `Business Unit`,
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Budget' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2025-12-01' AND `Date` < '2025-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Margin Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2027-01-01' THEN (CASE WHEN `Line Type` = 'Budget' THEN `Margin Dollars` END) *(CASE WHEN `Date` >= '2026-12-01' THEN 0.548387 ELSE 1 END) END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2027-01-01' THEN (CASE WHEN `Line Type` = 'Budget' THEN `Sales Dollars` END) *(CASE WHEN `Date` >= '2026-12-01' THEN 0.548387 ELSE 1 END) END),
  SUM(CASE WHEN `Date` >= '2025-12-01' AND `Date` < '2025-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Margin Dollars` END END),
  SUM(CASE WHEN `Date` >= '2025-12-01' AND `Date` < '2025-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Margin Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2027-01-01' THEN (CASE WHEN `Line Type` = 'Budget' THEN `Margin Dollars` ELSE 0 END) *(CASE WHEN `Date` >= '2026-12-01' THEN 0.548387 ELSE 1 END) END)
FROM DailySalesRecap
WHERE ((`Date` >= '2026-12-01' AND `Date` < '2026-12-18') OR (`Date` >= '2025-12-01' AND `Date` < '2025-12-18') OR (`Date` >= '2026-12-01' AND `Date` < '2027-01-01'))
GROUP BY
  `Business Unit`
ORDER BY
  `Business Unit`;

SELECT
  `Business Unit`,
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2027-01-01' THEN CASE WHEN `Line Type` = 'Budget' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2025-12-01' AND `Date` < '2025-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Margin Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2027-01-01' THEN CASE WHEN `Line Type` = 'Budget' THEN `Margin Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2027-01-01' THEN CASE WHEN `Line Type` = 'Budget' THEN `Sales Dollars` END END),
  SUM(CASE WHEN `Date` >= '2025-12-01' AND `Date` < '2025-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Margin Dollars` END END),
  SUM(CASE WHEN `Date` >= '2025-12-01' AND `Date` < '2025-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Margin Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2027-01-01' THEN CASE WHEN `Line Type` = 'Budget' AND `TY YTD` = 'Yes' THEN `Margin Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-12-01' AND `Date` < '2027-01-01' THEN CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' THEN `Margin Dollars` END END)
FROM DailySalesRecap
WHERE ((`Date` >= '2026-12-01' AND `Date` < '2026-12-18') OR (`Date` >= '2026-12-01' AND `Date` < '2027-01-01') OR (`Date` >= '2025-12-01' AND `Date` < '2025-12-18'))
GROUP BY
  `Business Unit`
ORDER BY
  `Business Unit`;

SELECT
  `Business Unit`,
  SUM(CASE WHEN `Date` >= '2026-11-01' AND `Date` < '2026-12-01' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-11-01' AND `Date` < '2026-12-01' THEN (CASE WHEN `Line Type` = 'Budget' THEN `Sales Dollars` ELSE 0 END) *(CASE WHEN `Date` >= '2026-11-01' THEN 1.000000 ELSE 1 END) END),
  SUM(CASE WHEN `Date` >= '2025-11-01' AND `Date` < '2025-12-01' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-11-01' AND `Date` < '2026-12-01' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Margin Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-11-01' AND `Date` < '2026-12-01' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-11-01' AND `Date` < '2026-12-01' THEN (CASE WHEN `Line Type` = 'Budget' THEN `Margin Dollars` END) *(CASE WHEN `Date` >= '2026-11-01' THEN 1.000000 ELSE 1 END) END),
  SUM(CASE WHEN `Date` >= '2026-11-01' AND `Date` < '2026-12-01' THEN (CASE WHEN `Line Type` = 'Budget' THEN `Sales Dollars` END) *(CASE WHEN `Date` >= '2026-11-01' THEN 1.000000 ELSE 1 END) END),
  SUM(CASE WHEN `Date` >= '2025-11-01' AND `Date` < '2025-12-01' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Margin Dollars` END END),
  SUM(CASE WHEN `Date` >= '2025-11-01' AND `Date` < '2025-12-01' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-11-01' AND `Date` < '2026-12-01' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Margin Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-11-01' AND `Date` < '2026-12-01' THEN (CASE WHEN `Line Type` = 'Budget' THEN `Margin Dollars` ELSE 0 END) *(CASE WHEN `Date` >= '2026-11-01' THEN 1.000000 ELSE 1 END) END)
FROM DailySalesRecap
WHERE ((`Date` >= '2026-11-01' AND `Date` < '2026-12-01') OR (`Date` >= '2026-11-01' AND `Date` < '2026-12-01') OR (`Date` >= '2025-11-01' AND `Date` < '2025-12-01'))
GROUP BY
  `Business Unit`
ORDER BY
  `Business Unit`;

SELECT
  `Business Unit`,
  SUM(CASE WHEN `Date` >= '2026-01-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-01-01' AND `Date` < '2026-12-19' THEN CASE WHEN `Line Type` = 'Budget' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2025-01-01' AND `Date` < '2025-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-01-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Margin Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-01-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-01-01' AND `Date` < '2027-01-01' THEN (CASE WHEN `Line Type` = 'Budget' THEN `Margin Dollars` END) *(CASE WHEN `Date` >= '2026-12-01' THEN 0.548387 ELSE 1 END) END),
  SUM(CASE WHEN `Date` >= '2026-01-01' AND `Date` < '2027-01-01' THEN (CASE WHEN `Line Type` = 'Budget' THEN `Sales Dollars` END) *(CASE WHEN `Date` >= '2026-12-01' THEN 0.548387 ELSE 1 END) END),
  SUM(CASE WHEN `Date` >= '2025-01-01' AND `Date` < '2025-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Margin Dollars` END END),
  SUM(CASE WHEN `Date` >= '2025-01-01' AND `Date` < '2025-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` END END),
  SUM(CASE WHEN `Date` >= '2026-01-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Margin Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2026-01-01' AND `Date` < '2027-01-01' THEN (CASE WHEN `Line Type` = 'Budget' THEN `Margin Dollars` ELSE 0 END) *(CASE WHEN `Date` >= '2026-12-01' THEN 0.548387 ELSE 1 END) END)
FROM DailySalesRecap
WHERE ((`Date` >= '2026-01-01' AND `Date` < '2026-12-18') OR (`Date` >= '2026-01-01' AND `Date` < '2026-12-19') OR (`Date` >= '2025-01-01' AND `Date` < '2025-12-18') OR (`Date` >= '2026-01-01' AND `Date` < '2027-01-01'))
GROUP BY
  `Business Unit`
ORDER BY
  `Business Unit`;

SELECT
  `Business Unit`,
  SUM(CASE WHEN `Date` >= '2026-01-01' AND `Date` < '2026-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2025-01-01' AND `Date` < '2026-01-01' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2025-01-01' AND `Date` < '2025-12-18' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` ELSE 0 END END),
  SUM(CASE WHEN `Date` >= '2025-01-01' AND `Date` < '2026-01-01' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Margin Dollars` END END),
  SUM(CASE WHEN `Date` >= '2025-01-01' AND `Date` < '2026-01-01' THEN CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` END END)
FROM DailySalesRecap
WHERE ((`Date` >= '2026-01-01' AND `Date` < '2026-12-18') OR (`Date` >= '2025-01-01' AND `Date` < '2026-01-01') OR (`Date` >= '2025-01-01' AND `Date` < '2025-12-18'))
GROUP BY
  `Business Unit`
ORDER BY
  `Business Unit`;
