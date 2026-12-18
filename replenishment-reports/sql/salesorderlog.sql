SELECT
  `Replenishment Status` AS c0
FROM salesorders
WHERE (`Site ID` IN ('10'))
GROUP BY
  `Replenishment Status`;

SELECT
  `Site ID` AS c0
FROM salesorders
WHERE (`Replenishment Status` IN ('Active', 'Launch'))
GROUP BY
  `Site ID`;

SELECT
  DISTINCT `ABC SO Number` AS f0,
  `Order Status` AS f1,
  `Line Status` AS f2,
  `Document Status` AS f3,
  `Order Class` AS f4,
  `Parent Member Name` AS f5,
  `Member PO Number` AS f6,
  `Business Unit` AS f7,
  `ABC PO Number` AS f8,
  `Supplier Name` AS f9,
  `Program Name` AS f10,
  `Brand Name` AS f11,
  `SO Line Number` AS f12,
  `ABC Item ID` AS f13,
  `Supplier Part Number` AS f14,
  `UPC` AS f15,
  `Item Description` AS f16,
  `Ordered Quantity` AS f17,
  `Sales Price` AS f18,
  `Sales Dollars Ordered` AS f19,
  `SSI EDI Quantity` AS f20,
  `Invoiced Qty` AS f21,
  `Invoiced Dollars` AS f22,
  `SSI EDI Price` AS f23,
  `Order Date` AS f24,
  `Site ID` AS f25,
  `Warehouse ID` AS f26,
  `Header Requested Ship Date` AS f27,
  `Header Due Date` AS f28,
  `First Invoice Date` AS f29,
  `Order Reference` AS f30,
  `Pallet Label` AS f31,
  `Order Taker` AS f32,
  `Inventory Planner` AS f33,
  `Item Load ID` AS f34,
  `Item Load Status` AS f35,
  `Delivery Address Location ID` AS f36,
  `Delivery Address Name` AS f37,
  `Delivery Address` AS f38
FROM salesorders
WHERE (`Site ID` IN ('10'))
  AND (`Replenishment Status` IN ('Active', 'Launch'))
ORDER BY
  `ABC SO Number`,
  `SO Line Number`
LIMIT 200
OFFSET 0;

SELECT
  COUNT(*) AS n
FROM (
    SELECT
      DISTINCT `ABC SO Number`,
      `SO Line Number`
    FROM salesorders
    WHERE (`Site ID` IN ('10'))
      AND (`Replenishment Status` IN ('Active', 'Launch'))
  ) t;

SELECT
  COUNT(*) AS n
FROM (
    SELECT
      DISTINCT `ABC SO Number` AS f0,
      `Order Status` AS f1,
      `Line Status` AS f2,
      `Document Status` AS f3,
      `Order Class` AS f4,
      `Parent Member Name` AS f5,
      `Member PO Number` AS f6,
      `Business Unit` AS f7,
      `ABC PO Number` AS f8,
      `Supplier Name` AS f9,
      `Program Name` AS f10,
      `Brand Name` AS f11,
      `SO Line Number` AS f12,
      `ABC Item ID` AS f13,
      `Supplier Part Number` AS f14,
      `UPC` AS f15,
      `Item Description` AS f16,
      `Ordered Quantity` AS f17,
      `Sales Price` AS f18,
      `Sales Dollars Ordered` AS f19,
      `SSI EDI Quantity` AS f20,
      `Invoiced Qty` AS f21,
      `Invoiced Dollars` AS f22,
      `SSI EDI Price` AS f23,
      `Order Date` AS f24,
      `Site ID` AS f25,
      `Warehouse ID` AS f26,
      `Header Requested Ship Date` AS f27,
      `Header Due Date` AS f28,
      `First Invoice Date` AS f29,
      `Order Reference` AS f30,
      `Pallet Label` AS f31,
      `Order Taker` AS f32,
      `Inventory Planner` AS f33,
      `Item Load ID` AS f34,
      `Item Load Status` AS f35,
      `Delivery Address Location ID` AS f36,
      `Delivery Address Name` AS f37,
      `Delivery Address` AS f38
    FROM salesorders
    WHERE (`Site ID` IN ('10'))
      AND (`Replenishment Status` IN ('Active', 'Launch'))
  ) t;
