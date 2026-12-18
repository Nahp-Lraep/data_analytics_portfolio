SELECT
  `Program Name`,
  `Supplier Name`,
  `Brand Name`,
  `ABC Item ID`,
  `Item Description`,
  SUM(CASE WHEN `Line Type` = 'Sales Order' AND `Order Status` = 'Open Order' THEN `Ordered Quantity` END) AS ou,
  SUM(CASE WHEN `Line Type` = 'Sales Order' AND `Order Status` = 'Open Order' THEN `Ordered Dollars` END) AS od,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 0 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 0 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS n12,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 1 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 1 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f1,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f2,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f3,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 5 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 5 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f4,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 5 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 5 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 6 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 6 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f5,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 6 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 6 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 7 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 7 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f6,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 7 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 7 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 8 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 8 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f7,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 8 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 8 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 9 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 9 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f8,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 9 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 9 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 10 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 10 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f9,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 10 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 10 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 11 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 11 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f10,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 11 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 11 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f11,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 13 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 13 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f12
FROM crossfunctional
WHERE (`Parent Member Name` IS NOT NULL AND `Parent Member Name` <> '' AND `Parent Member Name` NOT IN ('Supplier A', 'Supplier B', 'Supplier C', 'Supplier D', 'Supplier E', 'Supplier F', 'Supplier G', 'Supplier H', 'ABC Donations', 'PartnerCo', 'Supplier I', 'Vendor Co') AND `Parent Member Name` NOT LIKE 'Supplier J%' AND `Parent Member Name` NOT LIKE 'Member K%' AND `Parent Member Name` NOT LIKE 'Supplier K%' AND `Parent Member Name` NOT LIKE 'Member AJ%' AND `Parent Member Name` NOT LIKE 'ABC Distributi%' AND `Parent Member Name` NOT LIKE 'Supplier L%' AND `Parent Member Name` NOT LIKE 'Supplier M%')
GROUP BY
  `Program Name`,
  `Supplier Name`,
  `Brand Name`,
  `ABC Item ID`,
  `Item Description`
LIMIT 50000;

SELECT
  `Parent Member Name`,
  `Program Name`,
  `Supplier Name`,
  `Brand Name`,
  SUM(CASE WHEN `Line Type` = 'Sales Order' AND `Order Status` = 'Open Order' THEN `Ordered Quantity` END) AS ou,
  SUM(CASE WHEN `Line Type` = 'Sales Order' AND `Order Status` = 'Open Order' THEN `Ordered Dollars` END) AS od,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 0 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 0 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS n12,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 1 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 1 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f1,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 2 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f2,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 3 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f3,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 4 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 5 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 5 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f4,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 5 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 5 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 6 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 6 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f5,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 6 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 6 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 7 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 7 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f6,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 7 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 7 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 8 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 8 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f7,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 8 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 8 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 9 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 9 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f8,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 9 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 9 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 10 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 10 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f9,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 10 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 10 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 11 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 11 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f10,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 11 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 11 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f11,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 12 MONTH)), '-01')) AND `Forecast Date` < DATE(CONCAT(YEAR(DATE_ADD(CURDATE(), INTERVAL 13 MONTH)), '-', MONTH(DATE_ADD(CURDATE(), INTERVAL 13 MONTH)), '-01')) THEN `Forecast units` ELSE 0 END) AS f12
FROM crossfunctional
WHERE (`Parent Member Name` IS NOT NULL AND `Parent Member Name` <> '' AND `Parent Member Name` NOT IN ('Supplier A', 'Supplier B', 'Supplier C', 'Supplier D', 'Supplier E', 'Supplier F', 'Supplier G', 'Supplier H', 'ABC Donations', 'PartnerCo', 'Supplier I', 'Vendor Co') AND `Parent Member Name` NOT LIKE 'Supplier J%' AND `Parent Member Name` NOT LIKE 'Member K%' AND `Parent Member Name` NOT LIKE 'Supplier K%' AND `Parent Member Name` NOT LIKE 'Member AJ%' AND `Parent Member Name` NOT LIKE 'ABC Distributi%' AND `Parent Member Name` NOT LIKE 'Supplier L%' AND `Parent Member Name` NOT LIKE 'Supplier M%')
GROUP BY
  `Parent Member Name`,
  `Program Name`,
  `Supplier Name`,
  `Brand Name`
LIMIT 50000;
