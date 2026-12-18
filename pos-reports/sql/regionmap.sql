SELECT
  MAX(`asOfDate`) AS v
FROM `TransactionsABCReports`;

SELECT
  `memberName`,
  `region`,
  `state`,
  `city`,
  `storeName`,
  `storeNumber`,
  MAX(`latitude`) AS `latitude`,
  MAX(`longitude`) AS `longitude`
FROM `TransactionsABCReports`
GROUP BY
  `memberName`,
  `region`,
  `state`,
  `city`,
  `storeName`,
  `storeNumber`;
