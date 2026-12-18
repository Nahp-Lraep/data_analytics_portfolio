SELECT
  DISTINCT (CASE WHEN `ABC Item Status` = 'Discontinued' THEN 'New' ELSE 'Old' END) AS f0,
  `ABC Item ID` AS f1,
  `Item Barcode` AS f2,
  `Item Description` AS f3,
  `Open Order Next 10 Days` AS f4,
  `Supplier Part #` AS f5,
  `Business Unit` AS f6,
  `Program Name` AS f7,
  `Supplier Name` AS f8,
  `Brand Name` AS f9,
  `ABC WH Member Price` AS f10,
  `WH Current On Hand` AS f11,
  `Replacement ID` AS f12,
  `Rep Open Orders Next 10 Days` AS f13,
  `Rep Item Barcode` AS f14,
  `Rep Supplier Part Number` AS f15,
  `Rep Business Unit` AS f16,
  `Rep Program Name` AS f17,
  `Rep Supplier Name` AS f18,
  `Rep Brand Name` AS f19,
  `Rep Item Description` AS f20,
  `Rep ABC WH Member Price` AS f21,
  `Rep Available on Hand` AS f22
FROM itemtransitions
WHERE (`Replacement Item Status` IS NULL OR `Replacement Item Status` NOT IN ('Discontinued'))
  AND (CASE WHEN `Sell End Date` IS NULL THEN 'Show' WHEN `Sell End Date` >= DATE_SUB(CURRENT_DATE(), INTERVAL 3 MONTH) THEN 'Show' ELSE 'Hide' END) IN ('Show')
ORDER BY
  `ABC Item ID`
LIMIT 200
OFFSET 0;

SELECT
  COUNT(*) AS n
FROM (
    SELECT
      DISTINCT (CASE WHEN `ABC Item Status` = 'Discontinued' THEN 'New' ELSE 'Old' END) AS f0,
      `ABC Item ID` AS f1,
      `Item Barcode` AS f2,
      `Item Description` AS f3,
      `Open Order Next 10 Days` AS f4,
      `Supplier Part #` AS f5,
      `Business Unit` AS f6,
      `Program Name` AS f7,
      `Supplier Name` AS f8,
      `Brand Name` AS f9,
      `ABC WH Member Price` AS f10,
      `WH Current On Hand` AS f11,
      `Replacement ID` AS f12,
      `Rep Open Orders Next 10 Days` AS f13,
      `Rep Item Barcode` AS f14,
      `Rep Supplier Part Number` AS f15,
      `Rep Business Unit` AS f16,
      `Rep Program Name` AS f17,
      `Rep Supplier Name` AS f18,
      `Rep Brand Name` AS f19,
      `Rep Item Description` AS f20,
      `Rep ABC WH Member Price` AS f21,
      `Rep Available on Hand` AS f22
    FROM itemtransitions
    WHERE (`Replacement Item Status` IS NULL OR `Replacement Item Status` NOT IN ('Discontinued'))
      AND (CASE WHEN `Sell End Date` IS NULL THEN 'Show' WHEN `Sell End Date` >= DATE_SUB(CURRENT_DATE(), INTERVAL 3 MONTH) THEN 'Show' ELSE 'Hide' END) IN ('Show')
  ) t;
