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
  `upc`,
  `itemDescription`,
  `brand`,
  `supplierItemNumber`,
  MAX(`leesSummitOnHandUnits`) AS `leesSummitOnHandUnits`,
  MAX(`MSRP`) AS `MSRP`,
  MAX(`ABC WH Member Price`) AS `ABC WH Member Price`,
  COUNT(CASE WHEN `memberNumber` = '100101' THEN 1 END) AS n0,
  SUM(CASE WHEN `memberNumber` = '100101' AND `retailDollarsSold` <> 0 THEN `retailDollarsSold` ELSE 0 END) AS d0,
  SUM(CASE WHEN `memberNumber` = '100101' AND `retailDollarsSold` <> 0 THEN `qtySold` ELSE 0 END) AS q0,
  MAX(CASE WHEN `memberNumber` = '100101' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mx0,
  MIN(CASE WHEN `memberNumber` = '100101' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mn0,
  COUNT(CASE WHEN `memberNumber` = '100103' THEN 1 END) AS n1,
  SUM(CASE WHEN `memberNumber` = '100103' AND `retailDollarsSold` <> 0 THEN `retailDollarsSold` ELSE 0 END) AS d1,
  SUM(CASE WHEN `memberNumber` = '100103' AND `retailDollarsSold` <> 0 THEN `qtySold` ELSE 0 END) AS q1,
  MAX(CASE WHEN `memberNumber` = '100103' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mx1,
  MIN(CASE WHEN `memberNumber` = '100103' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mn1,
  COUNT(CASE WHEN `memberNumber` = '100104' THEN 1 END) AS n2,
  SUM(CASE WHEN `memberNumber` = '100104' AND `retailDollarsSold` <> 0 THEN `retailDollarsSold` ELSE 0 END) AS d2,
  SUM(CASE WHEN `memberNumber` = '100104' AND `retailDollarsSold` <> 0 THEN `qtySold` ELSE 0 END) AS q2,
  MAX(CASE WHEN `memberNumber` = '100104' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mx2,
  MIN(CASE WHEN `memberNumber` = '100104' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mn2,
  COUNT(CASE WHEN `memberNumber` = '100105' THEN 1 END) AS n3,
  SUM(CASE WHEN `memberNumber` = '100105' AND `retailDollarsSold` <> 0 THEN `retailDollarsSold` ELSE 0 END) AS d3,
  SUM(CASE WHEN `memberNumber` = '100105' AND `retailDollarsSold` <> 0 THEN `qtySold` ELSE 0 END) AS q3,
  MAX(CASE WHEN `memberNumber` = '100105' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mx3,
  MIN(CASE WHEN `memberNumber` = '100105' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mn3,
  COUNT(CASE WHEN `memberNumber` = '100106' THEN 1 END) AS n4,
  SUM(CASE WHEN `memberNumber` = '100106' AND `retailDollarsSold` <> 0 THEN `retailDollarsSold` ELSE 0 END) AS d4,
  SUM(CASE WHEN `memberNumber` = '100106' AND `retailDollarsSold` <> 0 THEN `qtySold` ELSE 0 END) AS q4,
  MAX(CASE WHEN `memberNumber` = '100106' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mx4,
  MIN(CASE WHEN `memberNumber` = '100106' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mn4,
  COUNT(CASE WHEN `memberNumber` = '100107' THEN 1 END) AS n5,
  SUM(CASE WHEN `memberNumber` = '100107' AND `retailDollarsSold` <> 0 THEN `retailDollarsSold` ELSE 0 END) AS d5,
  SUM(CASE WHEN `memberNumber` = '100107' AND `retailDollarsSold` <> 0 THEN `qtySold` ELSE 0 END) AS q5,
  MAX(CASE WHEN `memberNumber` = '100107' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mx5,
  MIN(CASE WHEN `memberNumber` = '100107' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mn5,
  COUNT(CASE WHEN `memberNumber` = '100114' THEN 1 END) AS n6,
  SUM(CASE WHEN `memberNumber` = '100114' AND `retailDollarsSold` <> 0 THEN `retailDollarsSold` ELSE 0 END) AS d6,
  SUM(CASE WHEN `memberNumber` = '100114' AND `retailDollarsSold` <> 0 THEN `qtySold` ELSE 0 END) AS q6,
  MAX(CASE WHEN `memberNumber` = '100114' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mx6,
  MIN(CASE WHEN `memberNumber` = '100114' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mn6,
  COUNT(CASE WHEN `memberNumber` = '100116' THEN 1 END) AS n7,
  SUM(CASE WHEN `memberNumber` = '100116' AND `retailDollarsSold` <> 0 THEN `retailDollarsSold` ELSE 0 END) AS d7,
  SUM(CASE WHEN `memberNumber` = '100116' AND `retailDollarsSold` <> 0 THEN `qtySold` ELSE 0 END) AS q7,
  MAX(CASE WHEN `memberNumber` = '100116' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mx7,
  MIN(CASE WHEN `memberNumber` = '100116' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mn7,
  COUNT(CASE WHEN `memberNumber` = '100117' THEN 1 END) AS n8,
  SUM(CASE WHEN `memberNumber` = '100117' AND `retailDollarsSold` <> 0 THEN `retailDollarsSold` ELSE 0 END) AS d8,
  SUM(CASE WHEN `memberNumber` = '100117' AND `retailDollarsSold` <> 0 THEN `qtySold` ELSE 0 END) AS q8,
  MAX(CASE WHEN `memberNumber` = '100117' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mx8,
  MIN(CASE WHEN `memberNumber` = '100117' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mn8,
  COUNT(CASE WHEN `memberNumber` = '100120' THEN 1 END) AS n9,
  SUM(CASE WHEN `memberNumber` = '100120' AND `retailDollarsSold` <> 0 THEN `retailDollarsSold` ELSE 0 END) AS d9,
  SUM(CASE WHEN `memberNumber` = '100120' AND `retailDollarsSold` <> 0 THEN `qtySold` ELSE 0 END) AS q9,
  MAX(CASE WHEN `memberNumber` = '100120' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mx9,
  MIN(CASE WHEN `memberNumber` = '100120' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mn9,
  COUNT(CASE WHEN `memberNumber` = '100121' THEN 1 END) AS n10,
  SUM(CASE WHEN `memberNumber` = '100121' AND `retailDollarsSold` <> 0 THEN `retailDollarsSold` ELSE 0 END) AS d10,
  SUM(CASE WHEN `memberNumber` = '100121' AND `retailDollarsSold` <> 0 THEN `qtySold` ELSE 0 END) AS q10,
  MAX(CASE WHEN `memberNumber` = '100121' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mx10,
  MIN(CASE WHEN `memberNumber` = '100121' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mn10,
  COUNT(CASE WHEN `memberNumber` = '100123' THEN 1 END) AS n11,
  SUM(CASE WHEN `memberNumber` = '100123' AND `retailDollarsSold` <> 0 THEN `retailDollarsSold` ELSE 0 END) AS d11,
  SUM(CASE WHEN `memberNumber` = '100123' AND `retailDollarsSold` <> 0 THEN `qtySold` ELSE 0 END) AS q11,
  MAX(CASE WHEN `memberNumber` = '100123' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mx11,
  MIN(CASE WHEN `memberNumber` = '100123' AND `qtySold` > 0 AND `retailDollarsSold` > 0 THEN `retailDollarsSold` / `qtySold` END) AS mn11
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
