SELECT
  MAX(`asOfDate`) AS v
FROM `TransactionsABCReports`;

SELECT
  `memberNumber` AS memberNumber,
  MAX(`memberName`) AS memberName,
  SUM(`retailDollarsSold`) AS sales,
  SUM(`costDollarsSold`) AS cogs,
  SUM(`qtySold`) AS units
FROM `TransactionsABCReports`
WHERE `memberName` IN ('Member A')
  AND `transactionDate` >= '2026-12-06'
  AND `transactionDate` < '2026-12-13'
GROUP BY
  `memberNumber`;

SELECT
  `memberNumber` AS memberNumber,
  MAX(`memberName`) AS memberName,
  SUM(`retailDollarsSold`) AS sales,
  SUM(`costDollarsSold`) AS cogs,
  SUM(`qtySold`) AS units
FROM `TransactionsABCReports`
WHERE `transactionDate` >= '2026-12-06'
  AND `transactionDate` < '2026-12-13'
GROUP BY
  `memberNumber`;
