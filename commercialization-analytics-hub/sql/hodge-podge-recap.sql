SELECT
  `Business Unit`,
  COUNT(DISTINCT CASE WHEN `Replenishment Status` IN ('Close Out', 'Discontinued') AND `Available On Hand Units All Time` > 0 AND `Available On Hand Units All Time` <= 10 AND IFNULL(`Sum of Last 12 Months Sales Units`, 0) <= 0 AND (IFNULL(`WH Landed Cost`, 0) * IFNULL(`Available On Hand Units All Time`, 0)) <= 500 THEN `ABC Item ID` END),
  SUM(CASE WHEN `Replenishment Status` IN ('Close Out', 'Discontinued') AND `Available On Hand Units All Time` > 0 AND `Available On Hand Units All Time` <= 10 AND IFNULL(`Sum of Last 12 Months Sales Units`, 0) <= 0 AND (IFNULL(`WH Landed Cost`, 0) * IFNULL(`Available On Hand Units All Time`, 0)) <= 500 THEN `Available On Hand Units All Time` ELSE 0 END),
  SUM(CASE WHEN `Replenishment Status` IN ('Close Out', 'Discontinued') AND `Available On Hand Units All Time` > 0 AND `Available On Hand Units All Time` <= 10 AND IFNULL(`Sum of Last 12 Months Sales Units`, 0) <= 0 AND (IFNULL(`WH Landed Cost`, 0) * IFNULL(`Available On Hand Units All Time`, 0)) <= 500 THEN IFNULL(`WH Landed Cost`, 0) * IFNULL(`Available On Hand Units All Time`, 0) ELSE 0 END)
FROM obsoleteinvent
WHERE (`Replenishment Status` IN ('Close Out', 'Discontinued') AND `Available On Hand Units All Time` > 0 AND `Available On Hand Units All Time` <= 10 AND IFNULL(`Sum of Last 12 Months Sales Units`, 0) <= 0 AND (IFNULL(`WH Landed Cost`, 0) * IFNULL(`Available On Hand Units All Time`, 0)) <= 500)
  AND (`Business Unit` IS NOT NULL AND TRIM(`Business Unit`) <> '' AND `Business Unit` NOT IN ('Farm & Agriculture', 'Pet Supplies'))
GROUP BY
  `Business Unit`
HAVING COUNT(DISTINCT CASE WHEN `Replenishment Status` IN ('Close Out', 'Discontinued') AND `Available On Hand Units All Time` > 0 AND `Available On Hand Units All Time` <= 10 AND IFNULL(`Sum of Last 12 Months Sales Units`, 0) <= 0 AND (IFNULL(`WH Landed Cost`, 0) * IFNULL(`Available On Hand Units All Time`, 0)) <= 500 THEN `ABC Item ID` END) > 0;

SELECT
  COUNT(DISTINCT CASE WHEN `Replenishment Status` IN ('Close Out', 'Discontinued') AND `Available On Hand Units All Time` > 0 AND `Available On Hand Units All Time` <= 10 AND IFNULL(`Sum of Last 12 Months Sales Units`, 0) <= 0 AND (IFNULL(`WH Landed Cost`, 0) * IFNULL(`Available On Hand Units All Time`, 0)) <= 500 THEN `ABC Item ID` END),
  SUM(CASE WHEN `Replenishment Status` IN ('Close Out', 'Discontinued') AND `Available On Hand Units All Time` > 0 AND `Available On Hand Units All Time` <= 10 AND IFNULL(`Sum of Last 12 Months Sales Units`, 0) <= 0 AND (IFNULL(`WH Landed Cost`, 0) * IFNULL(`Available On Hand Units All Time`, 0)) <= 500 THEN `Available On Hand Units All Time` ELSE 0 END),
  SUM(CASE WHEN `Replenishment Status` IN ('Close Out', 'Discontinued') AND `Available On Hand Units All Time` > 0 AND `Available On Hand Units All Time` <= 10 AND IFNULL(`Sum of Last 12 Months Sales Units`, 0) <= 0 AND (IFNULL(`WH Landed Cost`, 0) * IFNULL(`Available On Hand Units All Time`, 0)) <= 500 THEN IFNULL(`WH Landed Cost`, 0) * IFNULL(`Available On Hand Units All Time`, 0) ELSE 0 END)
FROM obsoleteinvent;
