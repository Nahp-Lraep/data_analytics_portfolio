SELECT
  `Supplier Name`,
  `ABC PO Number`,
  DATE(`Header Requested Delivery Date`),
  COUNT(`ABC PO Number`) AS po_lines
FROM purchaseorders
WHERE `Import/Domestic` IN ('Domestic')
  AND `Line Status` IN ('Open Order')
  AND `Order Class` IN ('Warehouse')
  AND `Supplier Name` NOT IN ('Vendor Co')
GROUP BY
  `Supplier Name`,
  `ABC PO Number`,
  DATE(`Header Requested Delivery Date`);
