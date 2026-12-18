SELECT
  `Parent Member Name`,
  `Member Number`,
  `Header Requested Ship Date`,
  `Replenishment Status`,
  `Order Class`,
  `Supplier Name`,
  CASE WHEN `Item Load ID` IS NULL THEN 'No' WHEN `Item Load ID` = '' THEN 'No' ELSE 'Yes' END,
  `Item Load Status`,
  SUM(`Sales Dollars Ordered`) AS sales_total,
  COUNT(`ABC Item ID`) AS item_count
FROM SalesOrders
WHERE `Document Status` IN ('Confirmation')
  AND `Line Status` IN ('Open Order')
GROUP BY
  `Parent Member Name`,
  `Member Number`,
  `Header Requested Ship Date`,
  `Replenishment Status`,
  `Order Class`,
  `Supplier Name`,
  CASE WHEN `Item Load ID` IS NULL THEN 'No' WHEN `Item Load ID` = '' THEN 'No' ELSE 'Yes' END,
  `Item Load Status`;

SELECT
  `Parent Member Name`,
  `Member Number`,
  `Header Requested Ship Date`,
  `Replenishment Status`,
  `Document Status`,
  CASE WHEN `Item Load ID` IS NULL THEN 'No' WHEN `Item Load ID` = '' THEN 'No' ELSE 'Yes' END,
  SUM(`Sales Dollars Ordered`),
  COUNT(`ABC Item ID`),
  COUNT(`SO Line Number`)
FROM SalesOrders
WHERE `Line Status` IN ('Open Order')
  AND `Order Class` IN ('Warehouse')
  AND `Header Requested Ship Date` >= '2026-12-18'
GROUP BY
  `Parent Member Name`,
  `Member Number`,
  `Header Requested Ship Date`,
  `Replenishment Status`,
  `Document Status`,
  CASE WHEN `Item Load ID` IS NULL THEN 'No' WHEN `Item Load ID` = '' THEN 'No' ELSE 'Yes' END;
