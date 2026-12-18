SELECT
  DISTINCT `Business Unit`
FROM DailySalesRecap;

SELECT
  DISTINCT `Program Name`
FROM DailySalesRecap;

SELECT
  DISTINCT `Brand Name`
FROM DailySalesRecap;

SELECT
  `Business Unit`,
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' THEN `Margin Dollars` END),
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' AND `Replenishment Status` IN ('Close Out', 'Discontinued') AND `Site ID` = '10' THEN `Sales Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' AND `Replenishment Status` IN ('Close Out', 'Discontinued') AND `Site ID` = '10' THEN `Margin Dollars` ELSE 0 END)
FROM obsoletecloseoutrecap
GROUP BY
  `Business Unit`;

SELECT
  `Month Short Name`,
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' THEN `Sales Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' THEN `Margin Dollars` END),
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' AND `Replenishment Status` IN ('Close Out', 'Discontinued') AND `Site ID` = '10' THEN `Sales Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `TY YTD` = 'Yes' AND `Replenishment Status` IN ('Close Out', 'Discontinued') AND `Site ID` = '10' THEN `Margin Dollars` ELSE 0 END)
FROM obsoletecloseoutrecap
GROUP BY
  `Month Short Name`;

SELECT
  `Year`,
  NULL,
  NULL,
  NULL,
  NULL,
  SUM(CASE WHEN `Line Type` = 'Invoice' THEN `Sales Dollars` ELSE 0 END),
  SUM(CASE WHEN `Line Type` = 'Invoice' AND `Replenishment Status` IN ('Close Out', 'Discontinued', 'Delete') AND `Site ID` = '10' THEN `Sales Dollars` ELSE 0 END)
FROM obsoletecloseoutrecap
WHERE (`Year` IS NULL OR `Year` NOT IN ('2021'))
GROUP BY
  `Year`;
