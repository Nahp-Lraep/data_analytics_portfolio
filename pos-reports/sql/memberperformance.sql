SELECT
  MAX(`asOfDate`) AS v
FROM `TransactionsABCReports`;

SELECT
  `memberNumber`,
  MAX(`memberName`) AS `memberName`,
  SUM(`retailDollarsSold`) AS pos,
  SUM(CASE WHEN `itemBarcode` IS NOT NULL THEN `retailDollarsSold` ELSE 0 END) AS partnerco,
  COUNT(DISTINCT `storeNumber`) AS stores
FROM `TransactionsABCReports`
WHERE `transactionDate` >= '2026-12-06'
  AND `transactionDate` < '2026-12-13'
GROUP BY
  `memberNumber`;
