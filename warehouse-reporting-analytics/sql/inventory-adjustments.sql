SELECT
  `ABC Item ID`,
  `Supplier Name`,
  `Item Description`,
  `Warehouse Location ID`,
  `License Plate ID`,
  `Original On Hand`,
  `Adjustment Quantity`,
  `New On Hand`,
  `Posted Cost`,
  `Adjustment Date`,
  `Journal ID`,
  `Employee Name`,
  `Counting Reason Code`
FROM InventoryAdjustments
WHERE `Adjustment Date` >= '2026-11-19'
  AND `Adjustment Date` < '2026-12-19';

SELECT
  `ABC Item ID`,
  `Supplier Name`,
  `Item Name`,
  `Warehouse Location ID`,
  `License Plate ID`,
  `Inventory Status`,
  `Physical Inventory`,
  `On Order Next 10 Days`,
  `True Available`,
  `WH Landed Cost`
FROM WHExceptionLocations;
