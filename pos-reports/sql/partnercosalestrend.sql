SELECT
  `Date Month-Year` AS m,
  `Monday` AS w,
  SUM(`POS Retail Dollars`) AS sales,
  SUM(`ABC Invoiced Dollars`) AS purchases
FROM `PartnerCoSalesTrend`
WHERE `Date Month-Year` >= '2025-01-01'
  AND `Date Month-Year` <= '2026-11-30'
GROUP BY
  `Date Month-Year`,
  `Monday`;

SELECT
  DISTINCT `Member Name` AS v
FROM `PartnerCoSalesTrend`;

SELECT
  DISTINCT `POS Business Unit` AS v
FROM `PartnerCoSalesTrend`;

SELECT
  DISTINCT `Program Name` AS v
FROM `PartnerCoSalesTrend`;

SELECT
  DISTINCT `Core Item` AS v
FROM `PartnerCoSalesTrend`;
