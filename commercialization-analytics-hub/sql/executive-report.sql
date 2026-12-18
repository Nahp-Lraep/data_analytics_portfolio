SELECT
  MAX(`Invoice Date`)
FROM CrossFunctional
WHERE `Line Type` IN ('Central Bill', 'Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0);

SELECT
  `Item Primary Supplier Number`,
  `Item Primary Supplier Name`,
  SUM(CASE WHEN `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Dollars` ELSE 0 END)
FROM CrossFunctional
WHERE `Line Type` IN ('Central Bill', 'Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01'))
GROUP BY
  `Item Primary Supplier Number`,
  `Item Primary Supplier Name`;

SELECT
  `Parent Member Name`,
  SUM(CASE WHEN `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Dollars` ELSE 0 END)
FROM CrossFunctional
WHERE `Line Type` IN ('Central Bill', 'Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01'))
GROUP BY
  `Parent Member Name`;

SELECT
  `Item Primary Supplier Number`,
  `Item Primary Supplier Name`,
  SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2026-01-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Central Bill' AND `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Central Bill' AND `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Central Bill' AND `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2026-01-01' THEN `Invoiced Dollars` ELSE 0 END)
FROM CrossFunctional
WHERE `Line Type` IN ('Central Bill', 'Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND `Invoice Date` >= '2025-01-01'
  AND `Invoice Date` < '2026-12-01'
GROUP BY
  `Item Primary Supplier Number`,
  `Item Primary Supplier Name`;

SELECT
  `Parent Member Number`,
  `Parent Member Name`,
  SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2026-01-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Central Bill' AND `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Central Bill' AND `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Central Bill' AND `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2026-01-01' THEN `Invoiced Dollars` ELSE 0 END)
FROM CrossFunctional
WHERE `Line Type` IN ('Central Bill', 'Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND `Invoice Date` >= '2025-01-01'
  AND `Invoice Date` < '2026-12-01'
GROUP BY
  `Parent Member Number`,
  `Parent Member Name`;

SELECT
  DISTINCT `Category Manager`
FROM CrossFunctional;

SELECT
  DISTINCT `Department`
FROM CrossFunctional;

SELECT
  DISTINCT `Supplier Name`
FROM CrossFunctional;

SELECT
  DISTINCT `Parent Member Name`
FROM CrossFunctional;

SELECT
  YEAR(`Invoice Date`),
  SUM(`Invoiced Dollars`)
FROM CrossFunctional
WHERE `Line Type` IN ('Central Bill', 'Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-18') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-18'))
GROUP BY
  YEAR(`Invoice Date`);

SELECT
  YEAR(`Invoice Date`),
  COUNT(DISTINCT `Parent Member Number`)
FROM CrossFunctional
WHERE `Line Type` IN ('Central Bill', 'Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-18') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-18'))
GROUP BY
  YEAR(`Invoice Date`);

SELECT
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`),
  SUM(`Invoiced Dollars`)
FROM CrossFunctional
WHERE `Line Type` IN ('Central Bill', 'Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-18') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-18') OR (`Invoice Date` >= '2024-01-01' AND `Invoice Date` < '2024-12-18'))
GROUP BY
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`);

SELECT
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`),
  COUNT(DISTINCT `Parent Member Number`)
FROM CrossFunctional
WHERE `Line Type` IN ('Central Bill', 'Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-18') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-18') OR (`Invoice Date` >= '2024-01-01' AND `Invoice Date` < '2024-12-18'))
GROUP BY
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`);
