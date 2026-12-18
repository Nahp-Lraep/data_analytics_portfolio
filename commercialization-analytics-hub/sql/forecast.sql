SELECT
  MONTH(`Date`),
  SUM(CASE WHEN (`Line Type` = 'Invoice') AND YEAR(`Date`) = 2026 THEN `Sales Dollars` ELSE 0 END),
  SUM(CASE WHEN (`Line Type` = 'Budget') AND YEAR(`Date`) = 2026 THEN `Sales Dollars` ELSE 0 END),
  SUM(CASE WHEN (`Line Type` = 'Invoice') AND YEAR(`Date`) = 2025 THEN `Sales Dollars` ELSE 0 END),
  SUM(CASE WHEN (`Line Type` = 'Budget') AND YEAR(`Date`) = 2025 THEN `Sales Dollars` ELSE 0 END),
  SUM(CASE WHEN (`Line Type` = 'Open order' AND `Order Status` = 'Open Order' AND `Document Status` IN ('None', 'Confirmation') AND `Member Name` IS NOT NULL) AND 1 = 1 THEN `Sales Dollars` ELSE 0 END),
  SUM(CASE WHEN (`Line Type` = 'Invoice') AND YEAR(`Date`) = 2026 THEN `Margin Dollars` ELSE 0 END),
  SUM(CASE WHEN (`Line Type` = 'Budget') AND YEAR(`Date`) = 2026 THEN `Margin Dollars` ELSE 0 END),
  SUM(CASE WHEN (`Line Type` = 'Invoice') AND YEAR(`Date`) = 2025 THEN `Margin Dollars` ELSE 0 END)
FROM salesrecapcategorybudget
WHERE (YEAR(`Date`) IN (2026, 2025) OR (`Line Type` = 'Open order' AND `Order Status` = 'Open Order' AND `Document Status` IN ('None', 'Confirmation') AND `Member Name` IS NOT NULL))
GROUP BY
  MONTH(`Date`);

SELECT
  `Business Unit`,
  `Program Name`,
  MONTH(`Date`),
  SUM(CASE WHEN `Line Type` = 'Open order' THEN `Sales Dollars` ELSE 0 END)
FROM salesrecapcategorybudget
WHERE `Document Status` IN ('Confirmation', 'None')
  AND `Line Status` = 'Open Order'
  AND `Order Status` = 'Open Order'
  AND (`Parent Member Name` IS NOT NULL AND `Parent Member Name` <> '')
GROUP BY
  `Business Unit`,
  `Program Name`,
  MONTH(`Date`);

SELECT
  DISTINCT `Business Unit`
FROM salesrecapcategorybudget;

SELECT
  DISTINCT `Program Name`
FROM salesrecapcategorybudget;

SELECT
  DISTINCT `Order Class`
FROM salesrecapcategorybudget;
