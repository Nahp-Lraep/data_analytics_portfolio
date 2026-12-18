SELECT
  `Member ID` AS f0,
  `Parent Member Number` AS f1,
  `ABC Item ID` AS f2,
  `Member Item Sup-Class Adj WH %V2` AS f3,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(CURDATE()) * 100 + MONTH(CURDATE())), (YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`))) = 0 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f4,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 1 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f5,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 2 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f6,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 3 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f7,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 4 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f8,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 5 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f9,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 6 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f10,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 7 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f11,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 8 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f12,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 9 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f13,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 10 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f14,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 11 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f15,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 12 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f16,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 13 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f17,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 14 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f18,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 15 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f19,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 16 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f20,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 17 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f21,
  (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 18 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f22
FROM ABCCalculatedForecastINT
GROUP BY
  `Member ID`,
  `Parent Member Number`,
  `ABC Item ID`,
  `Member Item Sup-Class Adj WH %V2`
ORDER BY
  `Member ID`,
  `Parent Member Number`,
  `ABC Item ID`
LIMIT 200
OFFSET 0;

SELECT
  COUNT(*) AS n
FROM (
    SELECT
      `Member ID` AS f0,
      `Parent Member Number` AS f1,
      `ABC Item ID` AS f2,
      `Member Item Sup-Class Adj WH %V2` AS f3,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(CURDATE()) * 100 + MONTH(CURDATE())), (YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`))) = 0 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f4,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 1 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f5,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 2 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f6,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 3 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f7,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 4 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f8,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 5 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f9,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 6 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f10,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 7 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f11,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 8 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f12,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 9 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f13,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 10 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f14,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 11 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f15,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 12 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f16,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 13 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f17,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 14 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f18,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 15 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f19,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 16 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f20,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 17 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f21,
      (ROUND(SUM(CASE WHEN PERIOD_DIFF((YEAR(`Forecast Date`) * 100 + MONTH(`Forecast Date`)), (YEAR(CURDATE()) * 100 + MONTH(CURDATE()))) = 18 THEN `Sup-Class Adj Forecast Units` ELSE 0 END))) AS f22
    FROM ABCCalculatedForecastINT
    GROUP BY
      `Member ID`,
      `Parent Member Number`,
      `ABC Item ID`,
      `Member Item Sup-Class Adj WH %V2`
  ) t;
