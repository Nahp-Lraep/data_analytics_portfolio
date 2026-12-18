SELECT
  `Business Unit` AS f0,
  `Program Name` AS f1,
  `Supplier Name` AS f2,
  `ABC Item ID` AS f3,
  `Item Description` AS f4,
  `Replenishment Status` AS f5,
  `Inventory Planner` AS f6,
  `Last Change Date` AS f7,
  (MIN(`PhysicalInvent`)) AS f8,
  (MIN(`OnOrder`)) AS f9,
  (MIN(`Ordered`)) AS f10,
  (MIN(`AvailOrdered`)) AS f11
FROM inventoryexceptions
WHERE (`Supplier Name` IS NULL OR `Supplier Name` NOT IN ('Vendor Co'))
  AND (CASE WHEN `Replenishment Status` = 'Close Out' AND IFNULL(`Avail Physical`, 0) = 0 THEN 'Flag' WHEN `Replenishment Status` = 'Discontinued' AND IFNULL(`Avail Physical`, 0) > 0 THEN 'Flag' WHEN `Replenishment Status` = 'Launch' AND IFNULL(`Avail Physical`, 0) > 0 THEN 'Flag' WHEN `Replenishment Status` = 'Active Direct' AND IFNULL(`Avail Physical`, 0) > 0 THEN 'Flag' WHEN `Replenishment Status` = 'Vendor Stockout' AND IFNULL(`Avail Physical`, 0) > 100 THEN 'Flag' ELSE 'No Flag' END) IN ('Flag')
GROUP BY
  `Business Unit`,
  `Program Name`,
  `Supplier Name`,
  `ABC Item ID`,
  `Item Description`,
  `Replenishment Status`,
  `Inventory Planner`,
  `Last Change Date`
ORDER BY
  `Business Unit`,
  `Program Name`,
  `Supplier Name`,
  `ABC Item ID`
LIMIT 200
OFFSET 0;

SELECT
  COUNT(*) AS n
FROM (
    SELECT
      `Business Unit` AS f0,
      `Program Name` AS f1,
      `Supplier Name` AS f2,
      `ABC Item ID` AS f3,
      `Item Description` AS f4,
      `Replenishment Status` AS f5,
      `Inventory Planner` AS f6,
      `Last Change Date` AS f7,
      (MIN(`PhysicalInvent`)) AS f8,
      (MIN(`OnOrder`)) AS f9,
      (MIN(`Ordered`)) AS f10,
      (MIN(`AvailOrdered`)) AS f11
    FROM inventoryexceptions
    WHERE (`Supplier Name` IS NULL OR `Supplier Name` NOT IN ('Vendor Co'))
      AND (CASE WHEN `Replenishment Status` = 'Close Out' AND IFNULL(`Avail Physical`, 0) = 0 THEN 'Flag' WHEN `Replenishment Status` = 'Discontinued' AND IFNULL(`Avail Physical`, 0) > 0 THEN 'Flag' WHEN `Replenishment Status` = 'Launch' AND IFNULL(`Avail Physical`, 0) > 0 THEN 'Flag' WHEN `Replenishment Status` = 'Active Direct' AND IFNULL(`Avail Physical`, 0) > 0 THEN 'Flag' WHEN `Replenishment Status` = 'Vendor Stockout' AND IFNULL(`Avail Physical`, 0) > 100 THEN 'Flag' ELSE 'No Flag' END) IN ('Flag')
    GROUP BY
      `Business Unit`,
      `Program Name`,
      `Supplier Name`,
      `ABC Item ID`,
      `Item Description`,
      `Replenishment Status`,
      `Inventory Planner`,
      `Last Change Date`
  ) t;
