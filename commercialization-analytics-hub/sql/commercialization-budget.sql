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
  AND `Business Unit` = 'Apparel & Footwear'
GROUP BY
  MONTH(`Date`);

SELECT
  `Brand Name`,
  `Class`,
  `Subclass`,
  MONTH(`Date`),
  SUM(CASE WHEN `Line Type` = 'Open order' THEN `Sales Dollars` ELSE 0 END)
FROM salesrecapcategorybudget
WHERE `Business Unit` = 'Apparel & Footwear'
  AND `Document Status` IN ('Confirmation', 'Invoice')
  AND `Line Status` = 'Open Order'
  AND `ABC Private Brand` = 'Yes'
  AND (`Parent Member Name` IS NOT NULL AND `Parent Member Name` <> '')
  AND YEAR(`Date`) = YEAR(CURDATE())
GROUP BY
  `Brand Name`,
  `Class`,
  `Subclass`,
  MONTH(`Date`);

SELECT
  DISTINCT `Brand`
FROM salesrecapcategorybudget;

SELECT
  DISTINCT `Class`
FROM salesrecapcategorybudget;

SELECT
  DISTINCT `Subclass`
FROM salesrecapcategorybudget;

SELECT
  DISTINCT `Supplier`
FROM salesrecapcategorybudget;
