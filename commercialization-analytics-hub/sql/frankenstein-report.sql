SELECT
  MAX(`Invoice Date`)
FROM CrossFunctional
WHERE `Line Type` = 'Sales Invoice';

SELECT
  MONTH(COALESCE(`Invoice Date`, `Forecast Date`)),
  SUM(`Invoiced Quantity`),
  SUM(CASE WHEN 'From First Invoice Date' = 'All' THEN `Forecast Units` WHEN COALESCE(`Invoice Date`, `Forecast Date`) >= DATE(CONCAT(YEAR(`Item First Invoice Date`), '-', MONTH(`Item First Invoice Date`), '-01')) THEN `Forecast Units` ELSE 0 END)
FROM CrossFunctional
WHERE `Line Type` IN ('Forecast', 'Sales Invoice')
  AND COALESCE(`Invoice Date`, `Forecast Date`) >= '2026-01-01'
  AND COALESCE(`Invoice Date`, `Forecast Date`) < '2027-01-01'
GROUP BY
  MONTH(COALESCE(`Invoice Date`, `Forecast Date`));

SELECT
  `Item Primary Supplier Number`,
  MAX(`Item Primary Supplier Name`),
  `Order Class`,
  YEAR(COALESCE(`Invoice Date`, `Forecast Date`)),
  MONTH(COALESCE(`Invoice Date`, `Forecast Date`)),
  SUM(CASE WHEN 'From First Invoice Date' = 'All' THEN `Forecast Units` WHEN COALESCE(`Invoice Date`, `Forecast Date`) >= DATE(CONCAT(YEAR(`Item First Invoice Date`), '-', MONTH(`Item First Invoice Date`), '-01')) THEN `Forecast Units` ELSE 0 END),
  SUM(`Invoiced Quantity`),
  SUM(`Forecast Units`)
FROM CrossFunctional
WHERE `Line Type` IN ('Forecast', 'Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND COALESCE(`Invoice Date`, `Forecast Date`) >= '2026-01-01'
  AND COALESCE(`Invoice Date`, `Forecast Date`) < '2027-01-01'
GROUP BY
  `Item Primary Supplier Number`,
  `Order Class`,
  YEAR(COALESCE(`Invoice Date`, `Forecast Date`)),
  MONTH(COALESCE(`Invoice Date`, `Forecast Date`));

SELECT
  MAX(`Parent Member Name`),
  SUM(CASE WHEN `Line Type` = 'Forecast' THEN (CASE WHEN 'From First Invoice Date' = 'All' THEN `Forecast Units` WHEN COALESCE(`Invoice Date`, `Forecast Date`) >= DATE(CONCAT(YEAR(`Item First Invoice Date`), '-', MONTH(`Item First Invoice Date`), '-01')) THEN `Forecast Units` ELSE 0 END) ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Quantity` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Forecast' THEN (CASE WHEN 'From First Invoice Date' = 'All' THEN `Forecast Units` WHEN COALESCE(`Invoice Date`, `Forecast Date`) >= DATE(CONCAT(YEAR(`Item First Invoice Date`), '-', MONTH(`Item First Invoice Date`), '-01')) THEN `Forecast Units` ELSE 0 END) ELSE 0 END) - SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Quantity` ELSE 0 END),
  (SUM(CASE WHEN `Line Type` = 'Forecast' THEN (CASE WHEN 'From First Invoice Date' = 'All' THEN `Forecast Units` WHEN COALESCE(`Invoice Date`, `Forecast Date`) >= DATE(CONCAT(YEAR(`Item First Invoice Date`), '-', MONTH(`Item First Invoice Date`), '-01')) THEN `Forecast Units` ELSE 0 END) ELSE 0 END) - SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Quantity` ELSE 0 END)) / SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Quantity` ELSE 0 END) * 100
FROM CrossFunctional
WHERE `Line Type` IN ('Forecast', 'Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND YEAR(COALESCE(`Invoice Date`, `Forecast Date`)) = YEAR(CURDATE())
  AND COALESCE(`Invoice Date`, `Forecast Date`) <= CURDATE()
GROUP BY
  `Parent Member Name`;

SELECT
  MAX(`Item Primary Supplier Number`),
  MAX(`Item Primary Supplier Name`),
  SUM(CASE WHEN `Line Type` = 'Forecast' THEN (CASE WHEN 'From First Invoice Date' = 'All' THEN `Forecast Units` WHEN COALESCE(`Invoice Date`, `Forecast Date`) >= DATE(CONCAT(YEAR(`Item First Invoice Date`), '-', MONTH(`Item First Invoice Date`), '-01')) THEN `Forecast Units` ELSE 0 END) ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Quantity` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Forecast' THEN (CASE WHEN 'From First Invoice Date' = 'All' THEN `Forecast Units` WHEN COALESCE(`Invoice Date`, `Forecast Date`) >= DATE(CONCAT(YEAR(`Item First Invoice Date`), '-', MONTH(`Item First Invoice Date`), '-01')) THEN `Forecast Units` ELSE 0 END) ELSE 0 END) - SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Quantity` ELSE 0 END),
  (SUM(CASE WHEN `Line Type` = 'Forecast' THEN (CASE WHEN 'From First Invoice Date' = 'All' THEN `Forecast Units` WHEN COALESCE(`Invoice Date`, `Forecast Date`) >= DATE(CONCAT(YEAR(`Item First Invoice Date`), '-', MONTH(`Item First Invoice Date`), '-01')) THEN `Forecast Units` ELSE 0 END) ELSE 0 END) - SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Quantity` ELSE 0 END)) / SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Quantity` ELSE 0 END) * 100
FROM CrossFunctional
WHERE `Line Type` IN ('Forecast', 'Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND YEAR(COALESCE(`Invoice Date`, `Forecast Date`)) = YEAR(CURDATE())
  AND COALESCE(`Invoice Date`, `Forecast Date`) <= CURDATE()
GROUP BY
  `Item Primary Supplier Number`;

SELECT
  MAX(`ABC Item ID`),
  MAX(`Item Description`),
  SUM(CASE WHEN `Line Type` = 'Forecast' THEN (CASE WHEN 'From First Invoice Date' = 'All' THEN `Forecast Units` WHEN COALESCE(`Invoice Date`, `Forecast Date`) >= DATE(CONCAT(YEAR(`Item First Invoice Date`), '-', MONTH(`Item First Invoice Date`), '-01')) THEN `Forecast Units` ELSE 0 END) ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Quantity` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Forecast' THEN (CASE WHEN 'From First Invoice Date' = 'All' THEN `Forecast Units` WHEN COALESCE(`Invoice Date`, `Forecast Date`) >= DATE(CONCAT(YEAR(`Item First Invoice Date`), '-', MONTH(`Item First Invoice Date`), '-01')) THEN `Forecast Units` ELSE 0 END) ELSE 0 END) - SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Quantity` ELSE 0 END),
  (SUM(CASE WHEN `Line Type` = 'Forecast' THEN (CASE WHEN 'From First Invoice Date' = 'All' THEN `Forecast Units` WHEN COALESCE(`Invoice Date`, `Forecast Date`) >= DATE(CONCAT(YEAR(`Item First Invoice Date`), '-', MONTH(`Item First Invoice Date`), '-01')) THEN `Forecast Units` ELSE 0 END) ELSE 0 END) - SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Quantity` ELSE 0 END)) / SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Quantity` ELSE 0 END) * 100
FROM CrossFunctional
WHERE `Line Type` IN ('Forecast', 'Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND YEAR(COALESCE(`Invoice Date`, `Forecast Date`)) = YEAR(CURDATE())
  AND COALESCE(`Invoice Date`, `Forecast Date`) <= CURDATE()
GROUP BY
  `ABC Item ID`;

SELECT
  SUM(CASE WHEN (`Line Type` = 'Sales Invoice') AND `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-18' THEN `Invoiced Quantity` ELSE 0 END),
  SUM(CASE WHEN (`Line Type` = 'Forecast') AND `Forecast Date` >= '2026-01-01' AND `Forecast Date` < '2026-12-18' THEN (CASE WHEN 'From First Invoice Date' = 'All' THEN `Forecast Units` WHEN COALESCE(`Invoice Date`, `Forecast Date`) >= DATE(CONCAT(YEAR(`Item First Invoice Date`), '-', MONTH(`Item First Invoice Date`), '-01')) THEN `Forecast Units` ELSE 0 END) ELSE 0 END),
  SUM(CASE WHEN (`Line Type` = 'Forecast') AND `Forecast Date` >= '2026-01-01' AND `Forecast Date` < '2027-01-01' THEN (CASE WHEN 'From First Invoice Date' = 'All' THEN `Forecast Units` WHEN COALESCE(`Invoice Date`, `Forecast Date`) >= DATE(CONCAT(YEAR(`Item First Invoice Date`), '-', MONTH(`Item First Invoice Date`), '-01')) THEN `Forecast Units` ELSE 0 END) ELSE 0 END)
FROM CrossFunctional
WHERE ((`Line Type` = 'Sales Invoice') OR (`Line Type` = 'Forecast'));
