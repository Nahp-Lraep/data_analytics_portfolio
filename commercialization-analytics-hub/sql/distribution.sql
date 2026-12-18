SELECT
  `Business Unit`,
  `Month Name`,
  SUM(CASE WHEN `Line Type` = 'Open order' THEN `Sales Dollars` ELSE 0 END)
FROM DailySalesRecap
WHERE `Document Status` = 'Confirmation'
  AND (`Parent Member Name` IS NOT NULL AND `Parent Member Name` <> '')
GROUP BY
  `Business Unit`,
  `Month Name`;

SELECT
  YEAR(`Date`)
FROM DailySalesRecap
WHERE `Document Status` = 'Confirmation'
  AND (`Parent Member Name` IS NOT NULL AND `Parent Member Name` <> '')
  AND `Line Type` = 'Open order'
  AND `Date` IS NOT NULL
GROUP BY
  YEAR(`Date`);
