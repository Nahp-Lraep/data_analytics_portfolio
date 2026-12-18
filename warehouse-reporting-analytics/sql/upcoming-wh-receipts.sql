SELECT
  `Header Requested Delivery Date`,
  `ABC PO Number`,
  `Supplier Name`,
  `ABC Item ID`,
  `Item Description`,
  `Case Quantity`,
  `Pallet Quantity`,
  SUM(`Ordered Quantity`)
FROM purchaseorders
WHERE `Line Status` IN ('Open Order')
  AND `Order Class` IN ('Warehouse')
  AND `Order Status` IN ('Open Order')
GROUP BY
  `Header Requested Delivery Date`,
  `ABC PO Number`,
  `Supplier Name`,
  `ABC Item ID`,
  `Item Description`,
  `Case Quantity`,
  `Pallet Quantity`;

SELECT
  `Line Status`,
  `ABC PO Number`,
  `Supplier Name`,
  `ABC Item ID`,
  `Item Description`,
  `Case Quantity`,
  `Pallet Quantity`,
  SUM(`Ordered Quantity`)
FROM purchaseorders
WHERE `Line Status` IN ('Open Order')
  AND `Order Class` IN ('Warehouse')
  AND `Order Status` IN ('Open Order')
GROUP BY
  `Line Status`,
  `ABC PO Number`,
  `Supplier Name`,
  `ABC Item ID`,
  `Item Description`,
  `Case Quantity`,
  `Pallet Quantity`;
