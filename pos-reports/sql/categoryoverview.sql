SELECT
  `Program Name`,
  `Brand`
FROM Membergapreport
GROUP BY
  `Program Name`,
  `Brand`;

SELECT
  `Program Name`,
  `Brand`
FROM programonepageritemdata
GROUP BY
  `Program Name`,
  `Brand`
HAVING SUM(CASE WHEN `Core Item` = 'Yes' THEN 1 ELSE 0 END) > 0;
