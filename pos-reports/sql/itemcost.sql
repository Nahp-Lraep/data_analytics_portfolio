SELECT
  MAX(`asOfDate`) AS v
FROM `TransactionsABCReports`;

SELECT
  `upc`,
  `memberName`,
  `memberNumber`,
  MAX(CONCAT(CAST(`transactionDate` AS CHAR), '|', LPAD(CAST(CAST(ROUND(`replacementCost` * 1000) AS BIGINT) AS CHAR), 12, '0'))) AS scLatest
FROM `TransactionsABCReports`
WHERE `businessUnit` IN ('Farm & Ranch')
  AND `replacementCost` > 0
  AND `memberNumber` = '100101'
GROUP BY
  `upc`,
  `memberName`,
  `memberNumber`;

SELECT
  `memberName`,
  `memberNumber`
FROM `TransactionsABCReports`
WHERE `businessUnit` IN ('Farm & Ranch')
  AND `transactionDate` >= '2026-12-06'
  AND `transactionDate` < '2026-12-13'
GROUP BY
  `memberName`,
  `memberNumber`;

SELECT
  `businessUnit`,
  `department`,
  `class`,
  `subclass`,
  `programName`,
  `abcItemId`,
  `abcItemStatus`,
  `upc`,
  `itemDescription`,
  `brand`,
  `supplierItemNumber`,
  MAX(`leesSummitOnHandUnits`) AS `leesSummitOnHandUnits`,
  MAX(`MSRP`) AS `MSRP`,
  MAX(`ABC WH Member Price`) AS `ABC WH Member Price`,
  COUNT(CASE WHEN `memberNumber` = '100101' THEN 1 END) AS n0,
  SUM(CASE WHEN `memberNumber` = '100101' THEN `qtySold` ELSE 0 END) AS u0,
  SUM(CASE WHEN `memberNumber` = '100101' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN `costDollarsSold` / `qtySold` ELSE 0 END) AS ls0,
  COUNT(CASE WHEN `memberNumber` = '100101' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN 1 END) AS lc0,
  COUNT(CASE WHEN `memberNumber` = '100103' THEN 1 END) AS n1,
  SUM(CASE WHEN `memberNumber` = '100103' THEN `qtySold` ELSE 0 END) AS u1,
  SUM(CASE WHEN `memberNumber` = '100103' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN `costDollarsSold` / `qtySold` ELSE 0 END) AS ls1,
  COUNT(CASE WHEN `memberNumber` = '100103' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN 1 END) AS lc1,
  COUNT(CASE WHEN `memberNumber` = '100104' THEN 1 END) AS n2,
  SUM(CASE WHEN `memberNumber` = '100104' THEN `qtySold` ELSE 0 END) AS u2,
  SUM(CASE WHEN `memberNumber` = '100104' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN `costDollarsSold` / `qtySold` ELSE 0 END) AS ls2,
  COUNT(CASE WHEN `memberNumber` = '100104' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN 1 END) AS lc2,
  COUNT(CASE WHEN `memberNumber` = '100105' THEN 1 END) AS n3,
  SUM(CASE WHEN `memberNumber` = '100105' THEN `qtySold` ELSE 0 END) AS u3,
  SUM(CASE WHEN `memberNumber` = '100105' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN `costDollarsSold` / `qtySold` ELSE 0 END) AS ls3,
  COUNT(CASE WHEN `memberNumber` = '100105' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN 1 END) AS lc3,
  COUNT(CASE WHEN `memberNumber` = '100106' THEN 1 END) AS n4,
  SUM(CASE WHEN `memberNumber` = '100106' THEN `qtySold` ELSE 0 END) AS u4,
  SUM(CASE WHEN `memberNumber` = '100106' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN `costDollarsSold` / `qtySold` ELSE 0 END) AS ls4,
  COUNT(CASE WHEN `memberNumber` = '100106' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN 1 END) AS lc4,
  COUNT(CASE WHEN `memberNumber` = '100107' THEN 1 END) AS n5,
  SUM(CASE WHEN `memberNumber` = '100107' THEN `qtySold` ELSE 0 END) AS u5,
  SUM(CASE WHEN `memberNumber` = '100107' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN `costDollarsSold` / `qtySold` ELSE 0 END) AS ls5,
  COUNT(CASE WHEN `memberNumber` = '100107' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN 1 END) AS lc5,
  COUNT(CASE WHEN `memberNumber` = '100114' THEN 1 END) AS n6,
  SUM(CASE WHEN `memberNumber` = '100114' THEN `qtySold` ELSE 0 END) AS u6,
  SUM(CASE WHEN `memberNumber` = '100114' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN `costDollarsSold` / `qtySold` ELSE 0 END) AS ls6,
  COUNT(CASE WHEN `memberNumber` = '100114' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN 1 END) AS lc6,
  COUNT(CASE WHEN `memberNumber` = '100116' THEN 1 END) AS n7,
  SUM(CASE WHEN `memberNumber` = '100116' THEN `qtySold` ELSE 0 END) AS u7,
  SUM(CASE WHEN `memberNumber` = '100116' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN `costDollarsSold` / `qtySold` ELSE 0 END) AS ls7,
  COUNT(CASE WHEN `memberNumber` = '100116' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN 1 END) AS lc7,
  COUNT(CASE WHEN `memberNumber` = '100117' THEN 1 END) AS n8,
  SUM(CASE WHEN `memberNumber` = '100117' THEN `qtySold` ELSE 0 END) AS u8,
  SUM(CASE WHEN `memberNumber` = '100117' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN `costDollarsSold` / `qtySold` ELSE 0 END) AS ls8,
  COUNT(CASE WHEN `memberNumber` = '100117' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN 1 END) AS lc8,
  COUNT(CASE WHEN `memberNumber` = '100120' THEN 1 END) AS n9,
  SUM(CASE WHEN `memberNumber` = '100120' THEN `qtySold` ELSE 0 END) AS u9,
  SUM(CASE WHEN `memberNumber` = '100120' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN `costDollarsSold` / `qtySold` ELSE 0 END) AS ls9,
  COUNT(CASE WHEN `memberNumber` = '100120' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN 1 END) AS lc9,
  COUNT(CASE WHEN `memberNumber` = '100121' THEN 1 END) AS n10,
  SUM(CASE WHEN `memberNumber` = '100121' THEN `qtySold` ELSE 0 END) AS u10,
  SUM(CASE WHEN `memberNumber` = '100121' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN `costDollarsSold` / `qtySold` ELSE 0 END) AS ls10,
  COUNT(CASE WHEN `memberNumber` = '100121' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN 1 END) AS lc10,
  COUNT(CASE WHEN `memberNumber` = '100123' THEN 1 END) AS n11,
  SUM(CASE WHEN `memberNumber` = '100123' THEN `qtySold` ELSE 0 END) AS u11,
  SUM(CASE WHEN `memberNumber` = '100123' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN `costDollarsSold` / `qtySold` ELSE 0 END) AS ls11,
  COUNT(CASE WHEN `memberNumber` = '100123' AND `costDollarsSold` > 0 AND `qtySold` > 0 THEN 1 END) AS lc11
FROM `TransactionsABCReports`
WHERE `businessUnit` IN ('Farm & Ranch')
  AND `transactionDate` >= '2026-12-06'
  AND `transactionDate` < '2026-12-13'
GROUP BY
  `businessUnit`,
  `department`,
  `class`,
  `subclass`,
  `programName`,
  `abcItemId`,
  `abcItemStatus`,
  `upc`,
  `itemDescription`,
  `brand`,
  `supplierItemNumber`;
