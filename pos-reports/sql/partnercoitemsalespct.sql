SELECT
  MAX(`asOfDate`) AS v
FROM `TransactionsABCReports`;

SELECT
  `memberNumber`,
  MAX(`memberName`) AS `memberName`,
  SUM(CASE WHEN `transactionDate` >= '2026-11-19' THEN `retailDollarsSold` ELSE 0 END) AS d30_total,
  SUM(CASE WHEN `transactionDate` >= '2026-11-19' AND `itemBarcode` IS NOT NULL THEN `retailDollarsSold` ELSE 0 END) AS d30_partnerco,
  SUM(CASE WHEN `transactionDate` >= '2026-09-20' THEN `retailDollarsSold` ELSE 0 END) AS d90_total,
  SUM(CASE WHEN `transactionDate` >= '2026-09-20' AND `itemBarcode` IS NOT NULL THEN `retailDollarsSold` ELSE 0 END) AS d90_partnerco,
  SUM(CASE WHEN `transactionDate` >= '2025-12-19' THEN `retailDollarsSold` ELSE 0 END) AS d365_total,
  SUM(CASE WHEN `transactionDate` >= '2025-12-19' AND `itemBarcode` IS NOT NULL THEN `retailDollarsSold` ELSE 0 END) AS d365_partnerco
FROM `TransactionsABCReports`
WHERE `transactionDate` >= '2025-12-19'
  AND `transactionDate` < '2026-12-19'
GROUP BY
  `memberNumber`;
