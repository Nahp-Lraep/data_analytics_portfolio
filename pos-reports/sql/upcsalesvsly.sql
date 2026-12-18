SELECT
  MAX(`asOfDate`) AS v
FROM `TransactionsABCReports`;

SELECT
  `businessUnit`,
  `department`,
  `class`,
  `subclass`,
  `programName`,
  `abcItemId`,
  `abcItemStatus`,
  `supplierItemNumber`,
  `upc`,
  `itemDescription`,
  `brand`,
  `supplierName`,
  `memberName`,
  `memberNumber`,
  SUM(CASE WHEN (`transactionDate` >= '2026-12-06' AND `transactionDate` < '2026-12-13') THEN `retailDollarsSold` ELSE 0 END) AS salesTy,
  SUM(CASE WHEN (`transactionDate` >= '2025-12-07' AND `transactionDate` < '2025-12-14') THEN `retailDollarsSold` ELSE 0 END) AS salesLy,
  SUM(CASE WHEN (`transactionDate` >= '2026-12-06' AND `transactionDate` < '2026-12-13') THEN `qtySold` ELSE 0 END) AS unitsTy,
  SUM(CASE WHEN (`transactionDate` >= '2025-12-07' AND `transactionDate` < '2025-12-14') THEN `qtySold` ELSE 0 END) AS unitsLy,
  COUNT(DISTINCT CASE WHEN (`transactionDate` >= '2026-12-06' AND `transactionDate` < '2026-12-13') THEN `storeNumber` END) AS storesTy,
  COUNT(DISTINCT CASE WHEN (`transactionDate` >= '2025-12-07' AND `transactionDate` < '2025-12-14') THEN `storeNumber` END) AS storesLy
FROM `TransactionsABCReports`
WHERE `businessUnit` IN ('Farm & Ranch')
  AND ((`transactionDate` >= '2026-12-06' AND `transactionDate` < '2026-12-13') OR (`transactionDate` >= '2025-12-07' AND `transactionDate` < '2025-12-14'))
GROUP BY
  `businessUnit`,
  `department`,
  `class`,
  `subclass`,
  `programName`,
  `abcItemId`,
  `abcItemStatus`,
  `supplierItemNumber`,
  `upc`,
  `itemDescription`,
  `brand`,
  `supplierName`,
  `memberName`,
  `memberNumber`;
