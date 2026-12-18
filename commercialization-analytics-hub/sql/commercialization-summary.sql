SELECT
  MAX(`Invoice Date`)
FROM CrossFunctional
WHERE `Line Type` = 'Central Bill'
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0);

SELECT
  `Item Primary Supplier Number`,
  `Item Primary Supplier Name`,
  SUM(CASE WHEN `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Dollars` ELSE 0 END)
FROM CrossFunctional
WHERE `Line Type` = 'Central Bill'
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
WHERE `Line Type` = 'Central Bill'
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01'))
GROUP BY
  `Parent Member Name`;

SELECT
  `Item Primary Supplier Number`,
  `Item Primary Supplier Name`,
  `Primary Department`,
  `Category Manager`,
  SUM(CASE WHEN `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2026-01-01' THEN `Invoiced Dollars` ELSE 0 END),
  COUNT(DISTINCT CASE WHEN `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Parent Member Number` END)
FROM CrossFunctional
WHERE `Line Type` = 'Central Bill'
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND `Invoice Date` >= '2025-01-01'
  AND `Invoice Date` < '2026-12-01'
GROUP BY
  `Item Primary Supplier Number`,
  `Item Primary Supplier Name`,
  `Primary Department`,
  `Category Manager`;

SELECT
  `Parent Member Name`,
  `Primary Department`,
  `Category Manager`,
  SUM(CASE WHEN `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2026-01-01' THEN `Invoiced Dollars` ELSE 0 END)
FROM CrossFunctional
WHERE `Line Type` = 'Central Bill'
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND `Invoice Date` >= '2025-01-01'
  AND `Invoice Date` < '2026-12-01'
GROUP BY
  `Parent Member Name`,
  `Primary Department`,
  `Category Manager`;

SELECT
  YEAR(`Invoice Date`),
  SUM(`Invoiced Dollars`)
FROM CrossFunctional
WHERE `Line Type` = 'Central Bill'
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-18') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-18'))
GROUP BY
  YEAR(`Invoice Date`);

SELECT
  YEAR(`Invoice Date`),
  COUNT(DISTINCT `Parent Member Number`)
FROM CrossFunctional
WHERE `Line Type` = 'Central Bill'
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-18') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-18'))
GROUP BY
  YEAR(`Invoice Date`);

SELECT
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`),
  SUM(`Invoiced Dollars`)
FROM CrossFunctional
WHERE `Line Type` = 'Central Bill'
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
WHERE `Line Type` = 'Central Bill'
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-18') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-18') OR (`Invoice Date` >= '2024-01-01' AND `Invoice Date` < '2024-12-18'))
GROUP BY
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`);

SELECT
  `Item Primary Supplier Number`,
  `Item Primary Supplier Name`,
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`),
  SUM(`Invoiced Dollars`)
FROM CrossFunctional
WHERE `Line Type` = 'Central Bill'
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND `Invoice Date` >= '2022-01-01'
  AND `Invoice Date` < '2027-01-01'
GROUP BY
  `Item Primary Supplier Number`,
  `Item Primary Supplier Name`,
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`);

SELECT
  `Parent Member Name`,
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`),
  SUM(`Invoiced Dollars`)
FROM CrossFunctional
WHERE `Line Type` = 'Central Bill'
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND `Invoice Date` >= '2022-01-01'
  AND `Invoice Date` < '2027-01-01'
GROUP BY
  `Parent Member Name`,
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`);

SELECT
  `Item Primary Supplier Number`,
  `Item Primary Supplier Name`,
  `Primary Department`,
  `Category Manager`,
  MONTH(`Invoice Date`),
  SUM(`Invoiced Dollars`),
  COUNT(DISTINCT `Parent Member Number`)
FROM CrossFunctional
WHERE `Line Type` = 'Central Bill'
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND `Invoice Date` >= '2026-01-01'
  AND `Invoice Date` < '2027-01-01'
GROUP BY
  `Item Primary Supplier Number`,
  `Item Primary Supplier Name`,
  `Primary Department`,
  `Category Manager`,
  MONTH(`Invoice Date`);

SELECT
  `Item Primary Supplier Number`,
  `Item Primary Supplier Name`,
  `Primary Department`,
  `Category Manager`,
  COUNT(DISTINCT `Parent Member Number`)
FROM CrossFunctional
WHERE `Line Type` = 'Central Bill'
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND `Invoice Date` >= '2026-01-01'
  AND `Invoice Date` < '2027-01-01'
GROUP BY
  `Item Primary Supplier Number`,
  `Item Primary Supplier Name`,
  `Primary Department`,
  `Category Manager`;

SELECT
  MONTH(`Invoice Date`),
  COUNT(DISTINCT `Parent Member Number`)
FROM CrossFunctional
WHERE `Line Type` = 'Central Bill'
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND `Invoice Date` >= '2026-01-01'
  AND `Invoice Date` < '2027-01-01'
GROUP BY
  MONTH(`Invoice Date`);

SELECT
  COUNT(DISTINCT `Parent Member Number`)
FROM CrossFunctional
WHERE `Line Type` = 'Central Bill'
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND `Invoice Date` >= '2026-01-01'
  AND `Invoice Date` < '2027-01-01';

SELECT
  `Parent Member Name`,
  MONTH(`Invoice Date`),
  SUM(`Invoiced Dollars`)
FROM CrossFunctional
WHERE `Line Type` = 'Central Bill'
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND `Invoice Date` >= '2026-01-01'
  AND `Invoice Date` < '2027-01-01'
GROUP BY
  `Parent Member Name`,
  MONTH(`Invoice Date`);

SELECT
  `Item Primary Supplier Number`,
  `Item Primary Supplier Name`,
  `Primary Department`,
  `Category Manager`,
  SUM(CASE WHEN `Invoice Date` >= '2025-12-19' AND `Invoice Date` < '2026-12-18' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2024-12-20' AND `Invoice Date` < '2025-12-19' THEN `Invoiced Dollars` ELSE 0 END),
  COUNT(DISTINCT CASE WHEN `Invoice Date` >= '2025-12-19' AND `Invoice Date` < '2026-12-18' THEN `Parent Member Number` END)
FROM CrossFunctional
WHERE `Line Type` = 'Central Bill'
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND `Invoice Date` >= '2024-12-20'
  AND `Invoice Date` < '2026-12-18'
GROUP BY
  `Item Primary Supplier Number`,
  `Item Primary Supplier Name`,
  `Primary Department`,
  `Category Manager`;

SELECT
  `Parent Member Name`,
  `Primary Department`,
  `Category Manager`,
  SUM(CASE WHEN `Invoice Date` >= '2025-12-19' AND `Invoice Date` < '2026-12-18' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2024-12-20' AND `Invoice Date` < '2025-12-19' THEN `Invoiced Dollars` ELSE 0 END)
FROM CrossFunctional
WHERE `Line Type` = 'Central Bill'
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND `Invoice Date` >= '2024-12-20'
  AND `Invoice Date` < '2026-12-18'
GROUP BY
  `Parent Member Name`,
  `Primary Department`,
  `Category Manager`;
