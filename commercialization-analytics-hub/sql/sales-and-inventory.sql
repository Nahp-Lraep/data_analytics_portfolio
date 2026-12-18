SELECT
  `Order Class` AS c0
FROM CrossFunctional
WHERE (`Line Type` IS NULL OR `Line Type` NOT IN ('Central Bill', 'Supplier Compliance'))
  AND (CASE WHEN `ABC Invoice ID` LIKE 'FIT%' AND IFNULL(`ABC Item ID`, '') = '' THEN 'Yes' ELSE 'No' END) = 'No'
GROUP BY
  `Order Class`;

SELECT
  `ABC Item ID` AS f0,
  `Item Description` AS f1,
  `Supplier Part #` AS f2,
  `Item Barcode` AS f3,
  `Business Unit` AS f4,
  `Program Name` AS f5,
  `Supplier Name` AS f6,
  `Brand Name` AS f7,
  `ABC Private Brand` AS f8,
  `Replenishment Status` AS f9,
  `Replenishment Type` AS f10,
  `Distribution Source` AS f11,
  `Inventory Check Flag` AS f12,
  `Pallet Quantity` AS f13,
  `WH ABC Cost` AS f14,
  `WH Landed Cost` AS f15,
  `WH Member Price` AS f16,
  `MSRP` AS f17,
  `Import/Domestic` AS f18,
  `Country of Origin ID` AS f19,
  `WH Purch Lead Time` AS f20,
  (COUNT(DISTINCT CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= DATE(CONCAT(YEAR(DATE_SUB(CURDATE(), INTERVAL 12 MONTH)), '-', MONTH(DATE_SUB(CURDATE(), INTERVAL 12 MONTH)), '-01')) AND `Invoice Date` < DATE(CONCAT(YEAR(CURDATE()), '-', MONTH(CURDATE()), '-01')) THEN `Parent Member Number` END)) AS f21,
  (SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= DATE(CONCAT(YEAR(DATE_SUB(CURDATE(), INTERVAL 12 MONTH)), '-', MONTH(DATE_SUB(CURDATE(), INTERVAL 12 MONTH)), '-01')) AND `Invoice Date` < DATE(CONCAT(YEAR(CURDATE()), '-', MONTH(CURDATE()), '-01')) THEN `Invoiced Quantity` ELSE 0 END)) AS f22,
  (SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL -3 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL -3 MONTH)), '-01')) AND `Invoice Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL -2 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL -2 MONTH)), '-01')) THEN `Invoiced Quantity` ELSE 0 END)) AS f23,
  (SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL -2 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL -2 MONTH)), '-01')) AND `Invoice Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL -1 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL -1 MONTH)), '-01')) THEN `Invoiced Quantity` ELSE 0 END)) AS f24,
  (SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL -1 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL -1 MONTH)), '-01')) AND `Invoice Date` < DATE(CONCAT(YEAR(CURDATE()), '-', MONTH(CURDATE()), '-01')) THEN `Invoiced Quantity` ELSE 0 END)) AS f25,
  (SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= DATE(CONCAT(YEAR(CURDATE()), '-', MONTH(CURDATE()), '-01')) AND `Invoice Date` <= CURDATE() THEN `Invoiced Quantity` ELSE 0 END)) AS f26,
  (SUM(CASE WHEN `Line Type` = 'Forecast' AND MONTH(`Forecast Date`) = MONTH(CURDATE()) AND YEAR(`Forecast Date`) = YEAR(CURDATE()) THEN `Forecast Units` ELSE 0 END)) AS f27,
  (SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 1 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 1 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-01')) THEN `Forecast Units` ELSE 0 END)) AS f28,
  (SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-01')) THEN `Forecast Units` ELSE 0 END)) AS f29,
  (SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-01')) THEN `Forecast Units` ELSE 0 END)) AS f30,
  (SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-01')) AND `Forecast Date` >= DATE(CONCAT(YEAR(CURDATE()), '-', MONTH(CURDATE()), '-01')) THEN `Forecast Units` ELSE 0 END)) AS f31,
  (AVG(`On Hand Units`)) AS f32,
  (CASE WHEN SUM(`On Hand Units`) = 0 THEN 0 WHEN AVG(`On Hand Units`) <(SUM(CASE WHEN `Line Type` = 'Sales Order' AND `Site ID` = '10' AND `Line Status` = 'Open Order' AND `Requested Ship Date` <= DATE_ADD(CURDATE(), INTERVAL 10 DAY) THEN `Ordered Quantity` ELSE 0 END)) THEN 0 ELSE AVG(`On Hand Units`) -(SUM(CASE WHEN `Line Type` = 'Sales Order' AND `Site ID` = '10' AND `Line Status` = 'Open Order' AND `Requested Ship Date` <= DATE_ADD(CURDATE(), INTERVAL 10 DAY) THEN `Ordered Quantity` ELSE 0 END)) END) AS f33,
  (AVG(CASE WHEN `Order Class` != 'Direct' THEN `On Hand Units` END) /(SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= DATE(CONCAT(YEAR(DATE_SUB(CURDATE(), INTERVAL 3 MONTH)), '-', MONTH(DATE_SUB(CURDATE(), INTERVAL 3 MONTH)), '-01')) AND `Invoice Date` < DATE(CONCAT(YEAR(CURDATE()), '-', MONTH(CURDATE()), '-01')) THEN `Invoiced Quantity` ELSE 0 END) / 13)) AS f34,
  (SUM(CASE WHEN `Line Type` = 'Sales Order' AND `Site ID` = '10' AND `Line Status` = 'Open Order' AND `Requested Ship Date` <= DATE_ADD(CURDATE(), INTERVAL 10 DAY) THEN `Ordered Quantity` ELSE 0 END)) AS f35,
  (SUM(CASE WHEN `Line Type` = 'Purchase Order' AND `Order Status` = 'Open Order' AND `Line Status` = 'Open Order' AND `Requested Delivery Date` <= LAST_DAY(CURDATE()) THEN `Ordered Quantity` ELSE 0 END)) AS f36,
  (SUM(CASE WHEN `Line Type` = 'Purchase Order' AND `Order Status` = 'Open Order' AND `Line Status` = 'Open Order' AND `Requested Delivery Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 1 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 1 MONTH)), '-01')) AND `Requested Delivery Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-01')) THEN `Ordered Quantity` ELSE 0 END)) AS f37,
  (SUM(CASE WHEN `Line Type` = 'Purchase Order' AND `Order Status` = 'Open Order' AND `Line Status` = 'Open Order' AND `Requested Delivery Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-01')) AND `Requested Delivery Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-01')) THEN `Ordered Quantity` ELSE 0 END)) AS f38,
  (SUM(CASE WHEN `Line Type` = 'Purchase Order' AND `Order Status` = 'Open Order' AND `Line Status` = 'Open Order' AND `Requested Delivery Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-01')) AND `Requested Delivery Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-01')) THEN `Ordered Quantity` ELSE 0 END)) AS f39,
  (SUM(CASE WHEN `Line Type` = 'Purchase Order' AND `Order Status` = 'Open Order' AND `Line Status` = 'Open Order' AND `Requested Delivery Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-01')) AND `Requested Delivery Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 5 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 5 MONTH)), '-01')) THEN `Ordered Quantity` ELSE 0 END)) AS f40,
  (SUM(CASE WHEN `Line Type` = 'Purchase Order' AND `Order Status` = 'Open Order' AND `Line Status` = 'Open Order' AND `Requested Delivery Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 5 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 5 MONTH)), '-01')) AND `Requested Delivery Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 6 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 6 MONTH)), '-01')) THEN `Ordered Quantity` ELSE 0 END)) AS f41,
  `Item First Invoice Date` AS f42
FROM CrossFunctional
WHERE (`Line Type` IS NULL OR `Line Type` NOT IN ('Central Bill', 'Supplier Compliance'))
  AND (CASE WHEN `ABC Invoice ID` LIKE 'FIT%' AND IFNULL(`ABC Item ID`, '') = '' THEN 'Yes' ELSE 'No' END) = 'No'
  AND (`Order Class` IN ('Warehouse'))
GROUP BY
  `ABC Item ID`,
  `Item Description`,
  `Supplier Part #`,
  `Item Barcode`,
  `Business Unit`,
  `Program Name`,
  `Supplier Name`,
  `Brand Name`,
  `ABC Private Brand`,
  `Replenishment Status`,
  `Replenishment Type`,
  `Distribution Source`,
  `Inventory Check Flag`,
  `Pallet Quantity`,
  `WH ABC Cost`,
  `WH Landed Cost`,
  `WH Member Price`,
  `MSRP`,
  `Import/Domestic`,
  `Country of Origin ID`,
  `WH Purch Lead Time`,
  `Item First Invoice Date`
ORDER BY
  `ABC Item ID`
LIMIT 200
OFFSET 0;

SELECT
  COUNT(*) AS n
FROM (
    SELECT
      `ABC Item ID` AS f0,
      `Item Description` AS f1,
      `Supplier Part #` AS f2,
      `Item Barcode` AS f3,
      `Business Unit` AS f4,
      `Program Name` AS f5,
      `Supplier Name` AS f6,
      `Brand Name` AS f7,
      `ABC Private Brand` AS f8,
      `Replenishment Status` AS f9,
      `Replenishment Type` AS f10,
      `Distribution Source` AS f11,
      `Inventory Check Flag` AS f12,
      `Pallet Quantity` AS f13,
      `WH ABC Cost` AS f14,
      `WH Landed Cost` AS f15,
      `WH Member Price` AS f16,
      `MSRP` AS f17,
      `Import/Domestic` AS f18,
      `Country of Origin ID` AS f19,
      `WH Purch Lead Time` AS f20,
      (COUNT(DISTINCT CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= DATE(CONCAT(YEAR(DATE_SUB(CURDATE(), INTERVAL 12 MONTH)), '-', MONTH(DATE_SUB(CURDATE(), INTERVAL 12 MONTH)), '-01')) AND `Invoice Date` < DATE(CONCAT(YEAR(CURDATE()), '-', MONTH(CURDATE()), '-01')) THEN `Parent Member Number` END)) AS f21,
      (SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= DATE(CONCAT(YEAR(DATE_SUB(CURDATE(), INTERVAL 12 MONTH)), '-', MONTH(DATE_SUB(CURDATE(), INTERVAL 12 MONTH)), '-01')) AND `Invoice Date` < DATE(CONCAT(YEAR(CURDATE()), '-', MONTH(CURDATE()), '-01')) THEN `Invoiced Quantity` ELSE 0 END)) AS f22,
      (SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL -3 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL -3 MONTH)), '-01')) AND `Invoice Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL -2 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL -2 MONTH)), '-01')) THEN `Invoiced Quantity` ELSE 0 END)) AS f23,
      (SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL -2 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL -2 MONTH)), '-01')) AND `Invoice Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL -1 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL -1 MONTH)), '-01')) THEN `Invoiced Quantity` ELSE 0 END)) AS f24,
      (SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL -1 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL -1 MONTH)), '-01')) AND `Invoice Date` < DATE(CONCAT(YEAR(CURDATE()), '-', MONTH(CURDATE()), '-01')) THEN `Invoiced Quantity` ELSE 0 END)) AS f25,
      (SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= DATE(CONCAT(YEAR(CURDATE()), '-', MONTH(CURDATE()), '-01')) AND `Invoice Date` <= CURDATE() THEN `Invoiced Quantity` ELSE 0 END)) AS f26,
      (SUM(CASE WHEN `Line Type` = 'Forecast' AND MONTH(`Forecast Date`) = MONTH(CURDATE()) AND YEAR(`Forecast Date`) = YEAR(CURDATE()) THEN `Forecast Units` ELSE 0 END)) AS f27,
      (SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 1 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 1 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-01')) THEN `Forecast Units` ELSE 0 END)) AS f28,
      (SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-01')) THEN `Forecast Units` ELSE 0 END)) AS f29,
      (SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-01')) THEN `Forecast Units` ELSE 0 END)) AS f30,
      (SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-01')) AND `Forecast Date` >= DATE(CONCAT(YEAR(CURDATE()), '-', MONTH(CURDATE()), '-01')) THEN `Forecast Units` ELSE 0 END)) AS f31,
      (AVG(`On Hand Units`)) AS f32,
      (CASE WHEN SUM(`On Hand Units`) = 0 THEN 0 WHEN AVG(`On Hand Units`) <(SUM(CASE WHEN `Line Type` = 'Sales Order' AND `Site ID` = '10' AND `Line Status` = 'Open Order' AND `Requested Ship Date` <= DATE_ADD(CURDATE(), INTERVAL 10 DAY) THEN `Ordered Quantity` ELSE 0 END)) THEN 0 ELSE AVG(`On Hand Units`) -(SUM(CASE WHEN `Line Type` = 'Sales Order' AND `Site ID` = '10' AND `Line Status` = 'Open Order' AND `Requested Ship Date` <= DATE_ADD(CURDATE(), INTERVAL 10 DAY) THEN `Ordered Quantity` ELSE 0 END)) END) AS f33,
      (AVG(CASE WHEN `Order Class` != 'Direct' THEN `On Hand Units` END) /(SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= DATE(CONCAT(YEAR(DATE_SUB(CURDATE(), INTERVAL 3 MONTH)), '-', MONTH(DATE_SUB(CURDATE(), INTERVAL 3 MONTH)), '-01')) AND `Invoice Date` < DATE(CONCAT(YEAR(CURDATE()), '-', MONTH(CURDATE()), '-01')) THEN `Invoiced Quantity` ELSE 0 END) / 13)) AS f34,
      (SUM(CASE WHEN `Line Type` = 'Sales Order' AND `Site ID` = '10' AND `Line Status` = 'Open Order' AND `Requested Ship Date` <= DATE_ADD(CURDATE(), INTERVAL 10 DAY) THEN `Ordered Quantity` ELSE 0 END)) AS f35,
      (SUM(CASE WHEN `Line Type` = 'Purchase Order' AND `Order Status` = 'Open Order' AND `Line Status` = 'Open Order' AND `Requested Delivery Date` <= LAST_DAY(CURDATE()) THEN `Ordered Quantity` ELSE 0 END)) AS f36,
      (SUM(CASE WHEN `Line Type` = 'Purchase Order' AND `Order Status` = 'Open Order' AND `Line Status` = 'Open Order' AND `Requested Delivery Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 1 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 1 MONTH)), '-01')) AND `Requested Delivery Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-01')) THEN `Ordered Quantity` ELSE 0 END)) AS f37,
      (SUM(CASE WHEN `Line Type` = 'Purchase Order' AND `Order Status` = 'Open Order' AND `Line Status` = 'Open Order' AND `Requested Delivery Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-01')) AND `Requested Delivery Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-01')) THEN `Ordered Quantity` ELSE 0 END)) AS f38,
      (SUM(CASE WHEN `Line Type` = 'Purchase Order' AND `Order Status` = 'Open Order' AND `Line Status` = 'Open Order' AND `Requested Delivery Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-01')) AND `Requested Delivery Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-01')) THEN `Ordered Quantity` ELSE 0 END)) AS f39,
      (SUM(CASE WHEN `Line Type` = 'Purchase Order' AND `Order Status` = 'Open Order' AND `Line Status` = 'Open Order' AND `Requested Delivery Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-01')) AND `Requested Delivery Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 5 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 5 MONTH)), '-01')) THEN `Ordered Quantity` ELSE 0 END)) AS f40,
      (SUM(CASE WHEN `Line Type` = 'Purchase Order' AND `Order Status` = 'Open Order' AND `Line Status` = 'Open Order' AND `Requested Delivery Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 5 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 5 MONTH)), '-01')) AND `Requested Delivery Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 6 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 6 MONTH)), '-01')) THEN `Ordered Quantity` ELSE 0 END)) AS f41,
      `Item First Invoice Date` AS f42
    FROM CrossFunctional
    WHERE (`Line Type` IS NULL OR `Line Type` NOT IN ('Central Bill', 'Supplier Compliance'))
      AND (CASE WHEN `ABC Invoice ID` LIKE 'FIT%' AND IFNULL(`ABC Item ID`, '') = '' THEN 'Yes' ELSE 'No' END) = 'No'
      AND (`Order Class` IN ('Warehouse'))
    GROUP BY
      `ABC Item ID`,
      `Item Description`,
      `Supplier Part #`,
      `Item Barcode`,
      `Business Unit`,
      `Program Name`,
      `Supplier Name`,
      `Brand Name`,
      `ABC Private Brand`,
      `Replenishment Status`,
      `Replenishment Type`,
      `Distribution Source`,
      `Inventory Check Flag`,
      `Pallet Quantity`,
      `WH ABC Cost`,
      `WH Landed Cost`,
      `WH Member Price`,
      `MSRP`,
      `Import/Domestic`,
      `Country of Origin ID`,
      `WH Purch Lead Time`,
      `Item First Invoice Date`
  ) t;

SELECT
  MAX(`Invoice Date`)
FROM CrossFunctional
WHERE `Line Type` IN ('Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0);

SELECT
  MAX(`Invoice Date`)
FROM CrossFunctional
WHERE `Line Type` IN ('Central Bill', 'Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0);

SELECT
  MAX(COALESCE(`Invoice Date`, `Forecast Date`))
FROM CrossFunctional
WHERE `Line Type` = 'Sales Invoice';

SELECT
  `Parent Member Name`,
  SUM(CASE WHEN `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Quantity` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Dollars` + `Inventory Cost Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Quantity` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Dollars` + `Inventory Cost Dollars` ELSE 0 END)
FROM CrossFunctional
WHERE `Line Type` IN ('Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01'))
GROUP BY
  `Parent Member Name`;

SELECT
  `Item Primary Supplier Number`,
  `Item Primary Supplier Name`,
  SUM(CASE WHEN `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Quantity` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Dollars` + `Inventory Cost Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Quantity` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Dollars` + `Inventory Cost Dollars` ELSE 0 END)
FROM CrossFunctional
WHERE `Line Type` IN ('Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01'))
GROUP BY
  `Item Primary Supplier Number`,
  `Item Primary Supplier Name`;

SELECT
  `ABC Item ID`,
  `Item Description`,
  SUM(CASE WHEN `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Quantity` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Dollars` + `Inventory Cost Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Quantity` ELSE 0 END),
  SUM(CASE WHEN `Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01' THEN `Invoiced Dollars` + `Inventory Cost Dollars` ELSE 0 END)
FROM CrossFunctional
WHERE `Line Type` IN ('Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-01'))
GROUP BY
  `ABC Item ID`,
  `Item Description`;

SELECT
  DISTINCT `Business Unit`
FROM CrossFunctional;

SELECT
  DISTINCT `Brand Name`
FROM CrossFunctional;

SELECT
  DISTINCT `Class`
FROM CrossFunctional;

SELECT
  DISTINCT `Subclass`
FROM CrossFunctional;

SELECT
  DISTINCT `Program Name`
FROM CrossFunctional;

SELECT
  DISTINCT `Direct/Warehouse`
FROM CrossFunctional;

SELECT
  DISTINCT `Replenishment Status`
FROM CrossFunctional;

SELECT
  DISTINCT `SKU`
FROM CrossFunctional;

SELECT
  YEAR(`Invoice Date`),
  SUM(`Invoiced Dollars`)
FROM CrossFunctional
WHERE `Line Type` IN ('Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-18') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-18'))
GROUP BY
  YEAR(`Invoice Date`);

SELECT
  YEAR(`Invoice Date`),
  COUNT(DISTINCT `Parent Member Number`)
FROM CrossFunctional
WHERE `Line Type` IN ('Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-18') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-18'))
GROUP BY
  YEAR(`Invoice Date`);

SELECT
  YEAR(`Invoice Date`),
  SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Dollars` + `Inventory Cost Dollars` ELSE 0 END)
FROM CrossFunctional
WHERE `Line Type` IN ('Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-18') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-18'))
GROUP BY
  YEAR(`Invoice Date`);

SELECT
  YEAR(`Invoice Date`),
  CASE WHEN SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Dollars` ELSE 0 END) = 0 THEN 0 ELSE SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Dollars` + `Inventory Cost Dollars` ELSE 0 END) / SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Dollars` ELSE 0 END) END
FROM CrossFunctional
WHERE `Line Type` IN ('Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-18') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-18'))
GROUP BY
  YEAR(`Invoice Date`);

SELECT
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`),
  SUM(`Invoiced Dollars`)
FROM CrossFunctional
WHERE `Line Type` IN ('Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-19') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-19') OR (`Invoice Date` >= '2024-01-01' AND `Invoice Date` < '2024-12-18'))
GROUP BY
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`);

SELECT
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`),
  SUM(`Invoiced Quantity`)
FROM CrossFunctional
WHERE `Line Type` IN ('Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-19') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-19') OR (`Invoice Date` >= '2024-01-01' AND `Invoice Date` < '2024-12-18'))
GROUP BY
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`);

SELECT
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`),
  COUNT(DISTINCT `Parent Member Number`)
FROM CrossFunctional
WHERE `Line Type` IN ('Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-19') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-19') OR (`Invoice Date` >= '2024-01-01' AND `Invoice Date` < '2024-12-18'))
GROUP BY
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`);

SELECT
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`),
  SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Dollars` + `Inventory Cost Dollars` ELSE 0 END)
FROM CrossFunctional
WHERE `Line Type` IN ('Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-19') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-19') OR (`Invoice Date` >= '2024-01-01' AND `Invoice Date` < '2024-12-18'))
GROUP BY
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`);

SELECT
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`),
  CASE WHEN SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Dollars` ELSE 0 END) = 0 THEN 0 ELSE SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Dollars` + `Inventory Cost Dollars` ELSE 0 END) / SUM(CASE WHEN `Line Type` = 'Sales Invoice' THEN `Invoiced Dollars` ELSE 0 END) END
FROM CrossFunctional
WHERE `Line Type` IN ('Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-19') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-19') OR (`Invoice Date` >= '2024-01-01' AND `Invoice Date` < '2024-12-18'))
GROUP BY
  YEAR(`Invoice Date`),
  MONTH(`Invoice Date`);

SELECT
  YEAR(`Invoice Date`),
  SUM(`Invoiced Quantity`)
FROM CrossFunctional
WHERE `Line Type` IN ('Central Bill', 'Sales Invoice')
  AND (CASE WHEN `Member Number` LIKE 'SHW%' OR `Member Number` LIKE 'REP%' OR `Member Number` LIKE '0%' OR UPPER(`Member Number`) LIKE 'MID%' THEN 1 ELSE 0 END) IN (0)
  AND ((`Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-18') OR (`Invoice Date` >= '2025-01-01' AND `Invoice Date` < '2025-12-18'))
GROUP BY
  YEAR(`Invoice Date`);

SELECT
  SUM(CASE WHEN (`Line Type` = 'Sales Invoice') AND COALESCE(`Invoice Date`, `Forecast Date`) >= '2026-01-01' AND COALESCE(`Invoice Date`, `Forecast Date`) < '2026-12-18' THEN `Invoiced Quantity` ELSE 0 END),
  SUM(CASE WHEN (`Line Type` = 'Forecast') AND COALESCE(`Invoice Date`, `Forecast Date`) >= '2026-01-01' AND COALESCE(`Invoice Date`, `Forecast Date`) < '2026-12-18' THEN `Forecast Units` ELSE 0 END),
  SUM(CASE WHEN (`Line Type` = 'Forecast') AND COALESCE(`Invoice Date`, `Forecast Date`) >= '2026-01-01' AND COALESCE(`Invoice Date`, `Forecast Date`) < '2027-01-01' THEN `Forecast Units` ELSE 0 END)
FROM CrossFunctional
WHERE ((`Line Type` = 'Sales Invoice') OR (`Line Type` = 'Forecast'));
