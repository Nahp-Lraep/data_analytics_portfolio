SELECT
  DISTINCT `Business Unit`
FROM purchaseordersprod;

SELECT
  DISTINCT `Program Name`
FROM purchaseordersprod;

SELECT
  DISTINCT `Supplier Name`
FROM purchaseordersprod;

SELECT
  DISTINCT `Import/Domestic`
FROM purchaseordersprod;

SELECT
  MAX(`Supplier Number`),
  MAX(`Supplier Name`),
  MAX(`Import/Domestic`),
  SUM(`Purchase Dollars Ordered`),
  SUM(`Invoiced Purchase Dollars`),
  SUM(`Invoiced Purchase Dollars`) - SUM(`Purchase Dollars Ordered`),
  SUM(`Ordered Quantity`),
  SUM(`Invoiced Quantity`),
  (CASE WHEN IFNULL(SUM(`Ordered Quantity`), 0) = 0 THEN 0 ELSE IFNULL(SUM(`Invoiced Quantity`), 0) / SUM(`Ordered Quantity`) END) * 100,
  COUNT(DISTINCT `ABC PO Number`),
  COUNT(DISTINCT CASE WHEN `Header Received Date` IS NULL AND CURDATE() <= DATE_ADD(DATE(`Header Requested Delivery Date`), INTERVAL CASE WHEN `Import/Domestic` = 'Import' THEN 14 WHEN `Import/Domestic` = 'Domestic' THEN 3 ELSE 0 END DAY) THEN `ABC PO Number` END),
  COUNT(DISTINCT CASE WHEN `Header Received Date` IS NOT NULL AND DATE(`Header Received Date`) < DATE(`Header Requested Delivery Date`) THEN `ABC PO Number` END),
  COUNT(DISTINCT CASE WHEN `Header Received Date` IS NOT NULL AND DATE(`Header Received Date`) >= DATE(`Header Requested Delivery Date`) AND DATE(`Header Received Date`) <= DATE_ADD(DATE(`Header Requested Delivery Date`), INTERVAL CASE WHEN `Import/Domestic` = 'Import' THEN 14 WHEN `Import/Domestic` = 'Domestic' THEN 3 ELSE 0 END DAY) THEN `ABC PO Number` END),
  COUNT(DISTINCT CASE WHEN ((`Header Received Date` IS NOT NULL AND DATE(`Header Received Date`) > DATE_ADD(DATE(`Header Requested Delivery Date`), INTERVAL CASE WHEN `Import/Domestic` = 'Import' THEN 14 WHEN `Import/Domestic` = 'Domestic' THEN 3 ELSE 0 END DAY)) OR (`Header Received Date` IS NULL AND CURDATE() > DATE_ADD(DATE(`Header Requested Delivery Date`), INTERVAL CASE WHEN `Import/Domestic` = 'Import' THEN 14 WHEN `Import/Domestic` = 'Domestic' THEN 3 ELSE 0 END DAY))) THEN `ABC PO Number` END),
  IFNULL(COUNT(DISTINCT CASE WHEN ((`Header Received Date` IS NOT NULL AND DATE(`Header Received Date`) > DATE_ADD(DATE(`Header Requested Delivery Date`), INTERVAL CASE WHEN `Import/Domestic` = 'Import' THEN 14 WHEN `Import/Domestic` = 'Domestic' THEN 3 ELSE 0 END DAY)) OR (`Header Received Date` IS NULL AND CURDATE() > DATE_ADD(DATE(`Header Requested Delivery Date`), INTERVAL CASE WHEN `Import/Domestic` = 'Import' THEN 14 WHEN `Import/Domestic` = 'Domestic' THEN 3 ELSE 0 END DAY))) THEN `ABC PO Number` END) / NULLIF(COUNT(DISTINCT CASE WHEN `Header Received Date` IS NOT NULL OR CURDATE() > DATE_ADD(DATE(`Header Requested Delivery Date`), INTERVAL CASE WHEN `Import/Domestic` = 'Import' THEN 14 WHEN `Import/Domestic` = 'Domestic' THEN 3 ELSE 0 END DAY) THEN `ABC PO Number` END), 0), 0) * 100,
  COUNT(DISTINCT `ABC Invoice Number`),
  COUNT(DISTINCT CASE WHEN `Header Received Date` IS NULL AND CURDATE() <= DATE_ADD(DATE(`Header Requested Delivery Date`), INTERVAL CASE WHEN `Import/Domestic` = 'Import' THEN 14 WHEN `Import/Domestic` = 'Domestic' THEN 3 ELSE 0 END DAY) THEN `ABC PO Number` END),
  COUNT(DISTINCT CASE WHEN `Invoice Date` < `Header Received Date` THEN `ABC Invoice Number` END),
  COUNT(DISTINCT CASE WHEN `Invoice Date` = `Header Received Date` THEN `ABC Invoice Number` END),
  COUNT(DISTINCT CASE WHEN (`Invoice Date` > `Header Received Date` OR (`Invoice Date` IS NULL AND `Header Received Date` < CURDATE())) THEN `ABC Invoice Number` END),
  IFNULL(COUNT(DISTINCT CASE WHEN `Invoice Date` < `Header Received Date` THEN `ABC Invoice Number` END) / NULLIF(COUNT(DISTINCT `ABC Invoice Number`), 0), 0) * 100,
  MAX(`EDI Compliance`)
FROM purchaseordersprod
GROUP BY
  `Supplier Number`;
