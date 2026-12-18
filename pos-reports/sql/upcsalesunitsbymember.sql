SELECT
  MAX(`asOfDate`) AS v
FROM `TransactionsABCReports`;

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
  `supplierItemNumber`,
  `upc`,
  `itemDescription`,
  `brand`,
  `supplierName`,
  MAX(`leesSummitOnHandUnits`) AS `leesSummitOnHandUnits`,
  SUM(CASE WHEN `memberNumber` = '100101' THEN `retailDollarsSold` ELSE 0 END) AS s0,
  SUM(CASE WHEN `memberNumber` = '100103' THEN `retailDollarsSold` ELSE 0 END) AS s1,
  SUM(CASE WHEN `memberNumber` = '100104' THEN `retailDollarsSold` ELSE 0 END) AS s2,
  SUM(CASE WHEN `memberNumber` = '100105' THEN `retailDollarsSold` ELSE 0 END) AS s3,
  SUM(CASE WHEN `memberNumber` = '100106' THEN `retailDollarsSold` ELSE 0 END) AS s4,
  SUM(CASE WHEN `memberNumber` = '100107' THEN `retailDollarsSold` ELSE 0 END) AS s5,
  SUM(CASE WHEN `memberNumber` = '100114' THEN `retailDollarsSold` ELSE 0 END) AS s6,
  SUM(CASE WHEN `memberNumber` = '100116' THEN `retailDollarsSold` ELSE 0 END) AS s7,
  SUM(CASE WHEN `memberNumber` = '100117' THEN `retailDollarsSold` ELSE 0 END) AS s8,
  SUM(CASE WHEN `memberNumber` = '100120' THEN `retailDollarsSold` ELSE 0 END) AS s9,
  SUM(CASE WHEN `memberNumber` = '100121' THEN `retailDollarsSold` ELSE 0 END) AS s10,
  SUM(CASE WHEN `memberNumber` = '100123' THEN `retailDollarsSold` ELSE 0 END) AS s11,
  SUM(CASE WHEN `memberNumber` = '100101' THEN `qtySold` ELSE 0 END) AS u0,
  SUM(CASE WHEN `memberNumber` = '100103' THEN `qtySold` ELSE 0 END) AS u1,
  SUM(CASE WHEN `memberNumber` = '100104' THEN `qtySold` ELSE 0 END) AS u2,
  SUM(CASE WHEN `memberNumber` = '100105' THEN `qtySold` ELSE 0 END) AS u3,
  SUM(CASE WHEN `memberNumber` = '100106' THEN `qtySold` ELSE 0 END) AS u4,
  SUM(CASE WHEN `memberNumber` = '100107' THEN `qtySold` ELSE 0 END) AS u5,
  SUM(CASE WHEN `memberNumber` = '100114' THEN `qtySold` ELSE 0 END) AS u6,
  SUM(CASE WHEN `memberNumber` = '100116' THEN `qtySold` ELSE 0 END) AS u7,
  SUM(CASE WHEN `memberNumber` = '100117' THEN `qtySold` ELSE 0 END) AS u8,
  SUM(CASE WHEN `memberNumber` = '100120' THEN `qtySold` ELSE 0 END) AS u9,
  SUM(CASE WHEN `memberNumber` = '100121' THEN `qtySold` ELSE 0 END) AS u10,
  SUM(CASE WHEN `memberNumber` = '100123' THEN `qtySold` ELSE 0 END) AS u11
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
  `supplierItemNumber`,
  `upc`,
  `itemDescription`,
  `brand`,
  `supplierName`;
