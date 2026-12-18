SELECT
  COUNT(DISTINCT `Supplier Number`)
FROM CrossFunctional
WHERE `Supplier Number` NOT IN ('V00101', 'V00102')
  AND `Supplier Status` IN ('Active', 'Administrative', 'Warehouse');

SELECT
  COUNT(DISTINCT CASE WHEN (CASE WHEN `COI End Date` >= CURDATE() AND `Price List End Date` >= CURDATE() THEN 'Yes' ELSE 'No' END) = 'Yes' THEN `Supplier Number` END) / NULLIF(COUNT(DISTINCT `Supplier Number`), 0)
FROM CrossFunctional
WHERE `Supplier Number` NOT IN ('V00101', 'V00102')
  AND `Supplier Status` IN ('Active', 'Administrative', 'Warehouse');

SELECT
  `Supplier Category Manager`,
  COUNT(`Supplier Number`),
  SUM(CASE WHEN IFNULL(`COI End Date`, DATE('2000-01-01')) >= CURDATE() AND IFNULL(`Price List End Date`, DATE('2000-01-01')) >= CURDATE() THEN 2 WHEN IFNULL(`COI End Date`, DATE('2000-01-01')) >= CURDATE() THEN 1 WHEN IFNULL(`Price List End Date`, DATE('2000-01-01')) >= CURDATE() THEN 1 ELSE 0 END),
  SUM(CASE WHEN IFNULL(`COI End Date`, DATE('2000-01-01')) < CURDATE() AND IFNULL(`Price List End Date`, DATE('2000-01-01')) < CURDATE() THEN 2 WHEN IFNULL(`COI End Date`, DATE('2000-01-01')) < CURDATE() THEN 1 WHEN IFNULL(`Price List End Date`, DATE('2000-01-01')) < CURDATE() THEN 1 ELSE 0 END),
  SUM(CASE WHEN IFNULL(`COI End Date`, DATE('2000-01-01')) < CURDATE() AND IFNULL(`Price List End Date`, DATE('2000-01-01')) < CURDATE() THEN 2 WHEN IFNULL(`COI End Date`, DATE('2000-01-01')) < CURDATE() THEN 1 WHEN IFNULL(`Price List End Date`, DATE('2000-01-01')) < CURDATE() THEN 1 ELSE 0 END) / NULLIF(COUNT(DISTINCT `Supplier Number`) * 2, 0)
FROM CrossFunctional
WHERE `Line Type` IN ('Supplier Compliance')
  AND `Supplier Category Manager` NOT IN ('Manager A', 'Manager B', 'Manager C', 'Manager D')
  AND `Supplier Status` IN ('Active', 'Administrative', 'Warehouse')
GROUP BY
  `Supplier Category Manager`;

SELECT
  COUNT(`Supplier Number`),
  SUM(CASE WHEN IFNULL(`COI End Date`, DATE('2000-01-01')) >= CURDATE() AND IFNULL(`Price List End Date`, DATE('2000-01-01')) >= CURDATE() THEN 2 WHEN IFNULL(`COI End Date`, DATE('2000-01-01')) >= CURDATE() THEN 1 WHEN IFNULL(`Price List End Date`, DATE('2000-01-01')) >= CURDATE() THEN 1 ELSE 0 END),
  SUM(CASE WHEN IFNULL(`COI End Date`, DATE('2000-01-01')) < CURDATE() AND IFNULL(`Price List End Date`, DATE('2000-01-01')) < CURDATE() THEN 2 WHEN IFNULL(`COI End Date`, DATE('2000-01-01')) < CURDATE() THEN 1 WHEN IFNULL(`Price List End Date`, DATE('2000-01-01')) < CURDATE() THEN 1 ELSE 0 END),
  SUM(CASE WHEN IFNULL(`COI End Date`, DATE('2000-01-01')) < CURDATE() AND IFNULL(`Price List End Date`, DATE('2000-01-01')) < CURDATE() THEN 2 WHEN IFNULL(`COI End Date`, DATE('2000-01-01')) < CURDATE() THEN 1 WHEN IFNULL(`Price List End Date`, DATE('2000-01-01')) < CURDATE() THEN 1 ELSE 0 END) / NULLIF(COUNT(DISTINCT `Supplier Number`) * 2, 0)
FROM CrossFunctional
WHERE `Line Type` IN ('Supplier Compliance')
  AND `Supplier Category Manager` NOT IN ('Manager A', 'Manager B', 'Manager C', 'Manager D')
  AND `Supplier Status` IN ('Active', 'Administrative', 'Warehouse');

SELECT
  `Supplier Category Manager`,
  COUNT(`Supplier Number`),
  COUNT(CASE WHEN (`Price List End Date` >= CURDATE() OR `Price List End Date` IS NULL OR `Price List End Date` = '') THEN `Supplier Number` END),
  COUNT(DISTINCT CASE WHEN `Price List End Date` >= CURDATE() AND `Price List End Date` < DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN `Supplier Number` END),
  COUNT(DISTINCT CASE WHEN `Price List End Date` <= CURDATE() THEN `Supplier Number` END),
  COUNT(DISTINCT CASE WHEN (CASE WHEN `Price List End Date` > DATE_ADD(CURDATE(), INTERVAL 29 DAY) THEN 'Current' WHEN `Price List End Date` > CURDATE() AND `Price List End Date` < DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN 'Expiring Soon' ELSE 'Expired' END) = 'Expired' THEN `Supplier Number` END) / NULLIF(COUNT(DISTINCT `Supplier Number`), 0)
FROM CrossFunctional
WHERE `Line Type` IN ('Supplier Compliance')
  AND `Supplier Category Manager` NOT IN ('Manager A', 'Manager B', 'Manager C', 'Manager D')
  AND `Supplier Status` IN ('Active', 'Administrative', 'Warehouse')
GROUP BY
  `Supplier Category Manager`;

SELECT
  COUNT(`Supplier Number`),
  COUNT(CASE WHEN (`Price List End Date` >= CURDATE() OR `Price List End Date` IS NULL OR `Price List End Date` = '') THEN `Supplier Number` END),
  COUNT(DISTINCT CASE WHEN `Price List End Date` >= CURDATE() AND `Price List End Date` < DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN `Supplier Number` END),
  COUNT(DISTINCT CASE WHEN `Price List End Date` <= CURDATE() THEN `Supplier Number` END),
  COUNT(DISTINCT CASE WHEN (CASE WHEN `Price List End Date` > DATE_ADD(CURDATE(), INTERVAL 29 DAY) THEN 'Current' WHEN `Price List End Date` > CURDATE() AND `Price List End Date` < DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN 'Expiring Soon' ELSE 'Expired' END) = 'Expired' THEN `Supplier Number` END) / NULLIF(COUNT(DISTINCT `Supplier Number`), 0)
FROM CrossFunctional
WHERE `Line Type` IN ('Supplier Compliance')
  AND `Supplier Category Manager` NOT IN ('Manager A', 'Manager B', 'Manager C', 'Manager D')
  AND `Supplier Status` IN ('Active', 'Administrative', 'Warehouse');

SELECT
  `Supplier Category Manager`,
  COUNT(`Supplier Number`),
  COUNT(CASE WHEN (`COI End Date` >= CURDATE() OR `COI End Date` IS NULL OR `COI End Date` = '') THEN `Supplier Number` END),
  COUNT(DISTINCT CASE WHEN `COI End Date` >= CURDATE() AND `COI End Date` < DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN `Supplier Number` END),
  COUNT(DISTINCT CASE WHEN `COI End Date` <= CURDATE() THEN `Supplier Number` END),
  COUNT(DISTINCT CASE WHEN `COI End Date` <= CURDATE() THEN `Supplier Number` END) / NULLIF(COUNT(DISTINCT `Supplier Number`), 0)
FROM CrossFunctional
WHERE `Line Type` IN ('Supplier Compliance')
  AND `Supplier Category Manager` NOT IN ('Manager A', 'Manager B', 'Manager C', 'Manager D')
  AND `Supplier Status` IN ('Active', 'Administrative', 'Warehouse')
GROUP BY
  `Supplier Category Manager`;

SELECT
  COUNT(`Supplier Number`),
  COUNT(CASE WHEN (`COI End Date` >= CURDATE() OR `COI End Date` IS NULL OR `COI End Date` = '') THEN `Supplier Number` END),
  COUNT(DISTINCT CASE WHEN `COI End Date` >= CURDATE() AND `COI End Date` < DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN `Supplier Number` END),
  COUNT(DISTINCT CASE WHEN `COI End Date` <= CURDATE() THEN `Supplier Number` END),
  COUNT(DISTINCT CASE WHEN `COI End Date` <= CURDATE() THEN `Supplier Number` END) / NULLIF(COUNT(DISTINCT `Supplier Number`), 0)
FROM CrossFunctional
WHERE `Line Type` IN ('Supplier Compliance')
  AND `Supplier Category Manager` NOT IN ('Manager A', 'Manager B', 'Manager C', 'Manager D')
  AND `Supplier Status` IN ('Active', 'Administrative', 'Warehouse');

SELECT
  `Supplier Category Manager`,
  COUNT(`Supplier Name`)
FROM CrossFunctional
WHERE `Line Type` IN ('Supplier Compliance')
  AND (`Supplier Name` IS NULL OR `Supplier Name` NOT IN ('test', 'Test Vendor 123', 'Test Vendor K'))
  AND `Supplier Status` IN ('Pending')
  AND (CASE WHEN `Supplier Status` = 'Pending' AND (CASE WHEN `Last Status Change Date` IS NOT NULL AND `Supplier Status` <> `Prior Supplier Status` THEN `Last Status Change Date` ELSE `Supplier Created Date` END) <= DATE_SUB(CURDATE(), INTERVAL 6 MONTH) THEN 'Yes' ELSE 'No' END) IN ('Yes')
GROUP BY
  `Supplier Category Manager`;

SELECT
  DISTINCT `Primary Department`
FROM CrossFunctional;

SELECT
  DISTINCT `Supplier Status`
FROM CrossFunctional;

SELECT
  DISTINCT `Sales Rep Agency`
FROM CrossFunctional;

SELECT
  MAX(`Supplier Number`),
  MAX(`Supplier Name`),
  MAX(`Supplier Created Date`),
  MAX(`Supplier Status`),
  MAX(`Category Manager`),
  MAX(`Price List End Date`),
  MAX(`COI End Date`),
  MAX(`Primary Department`),
  AVG(`Event Attendance Count`),
  MAX(`Sales Rep Agency`),
  MAX((CASE WHEN `Sales Rep Admin Email` <> '' THEN CONCAT(`Sales Rep Admin Email`, CASE WHEN `Sales Rep Agency Manager Email` <> '' THEN '; ' ELSE '' END, `Sales Rep Agency Manager Email`, CASE WHEN `Vendor Admin Email` <> '' THEN '; ' ELSE '' END, `Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) WHEN `Sales Rep Agency Manager Email` <> '' THEN CONCAT(`Sales Rep Agency Manager Email`, CASE WHEN `Vendor Admin Email` <> '' THEN '; ' ELSE '' END, `Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) WHEN `Vendor Admin Email` <> '' THEN CONCAT(`Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) ELSE `Vendor Sales Manager Email` END))
FROM CrossFunctional
WHERE `Line Type` IN ('Supplier Compliance')
  AND `Supplier Category Manager` NOT IN ('Manager A', 'Manager B', 'Manager C', 'Manager D')
  AND `Supplier Status` IN ('Active', 'Administrative', 'Warehouse')
  AND (`Price List End Date` < DATE_ADD(CURDATE(), INTERVAL 30 DAY) OR `COI End Date` < DATE_ADD(CURDATE(), INTERVAL 30 DAY))
GROUP BY
  `Supplier Number`;

SELECT
  MAX(`Supplier Number`),
  MAX(`Supplier Name`),
  (CASE WHEN SUM(CASE WHEN `Invoice Date` >= DATE(CONCAT(YEAR(CURDATE()) - 2, '-01-01')) AND `Line Type` = 'Central Bill' THEN `Invoiced Dollars` ELSE 0 END) < 1000 AND MIN(`Supplier Created Date`) < DATE_SUB(CURDATE(), INTERVAL 365 DAY) AND MAX(CASE WHEN `Supplier Status` = 'Active' THEN 1 ELSE 0 END) = 1 AND MAX(CASE WHEN `ABC Sales Channel` <> 'Show Only' THEN 1 ELSE 0 END) = 1 THEN 'X' END),
  MAX(`Supplier Status`),
  MAX(`Supplier Created Date`),
  MAX(`Last Status Change Date`),
  MAX(`Category Manager`),
  MAX(`Primary Department`),
  MAX(`ABC Sales Channel`),
  MAX(`Has Active Items in Distribution Channel`),
  MAX((CASE WHEN `Price List End Date` > DATE_ADD(CURDATE(), INTERVAL 29 DAY) THEN 'Current' WHEN `Price List End Date` > CURDATE() AND `Price List End Date` < DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN 'Expiring Soon' ELSE 'Expired' END)),
  MAX(`Price List End Date`),
  MAX((CASE WHEN `COI End Date` > DATE_ADD(CURDATE(), INTERVAL 29 DAY) THEN 'Current' WHEN `COI End Date` > CURDATE() AND `COI End Date` < DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN 'Expiring Soon' ELSE 'Expired' END)),
  MAX(`COI End Date`),
  SUM(CASE WHEN MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)) >= MONTH(`Invoice Date`) AND YEAR(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)) = YEAR(`Invoice Date`) THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN YEAR(`Invoice Date`) = 2025 THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN YEAR(`Invoice Date`) = 2024 THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN YEAR(`Invoice Date`) = 2023 THEN `Invoiced Dollars` ELSE 0 END),
  COUNT(DISTINCT CASE WHEN MONTH(CURDATE()) >= MONTH(`Invoice Date`) AND YEAR(CURDATE()) = YEAR(`Invoice Date`) THEN `Parent Member Number` END),
  COUNT(DISTINCT CASE WHEN `Invoice Date` >= DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 1 YEAR), INTERVAL(MONTH(CURDATE()) - 1) MONTH) AND `Invoice Date` <= DATE_SUB(CURDATE(), INTERVAL 1 YEAR) THEN `Parent Member Number` END),
  COUNT(DISTINCT CASE WHEN `Invoice Date` >= DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 2 YEAR), INTERVAL(MONTH(CURDATE()) - 1) MONTH) AND `Invoice Date` <= DATE_SUB(CURDATE(), INTERVAL 2 YEAR) THEN `Parent Member Number` END),
  MAX(`Supplier Balance`),
  MAX(`customer balance`),
  MAX(`Sales Rep Agency`),
  MAX(`Rep Agency Supplier Count`),
  MAX((CASE WHEN `Sales Rep Admin Email` <> '' THEN CONCAT(`Sales Rep Admin Email`, CASE WHEN `Sales Rep Agency Manager Email` <> '' THEN '; ' ELSE '' END, `Sales Rep Agency Manager Email`, CASE WHEN `Vendor Admin Email` <> '' THEN '; ' ELSE '' END, `Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) WHEN `Sales Rep Agency Manager Email` <> '' THEN CONCAT(`Sales Rep Agency Manager Email`, CASE WHEN `Vendor Admin Email` <> '' THEN '; ' ELSE '' END, `Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) WHEN `Vendor Admin Email` <> '' THEN CONCAT(`Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) ELSE `Vendor Sales Manager Email` END)),
  MAX(CASE WHEN `Event Attendance Count` IS NULL THEN 0 ELSE `Event Attendance Count` END),
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL
FROM CrossFunctional
WHERE `Line Type` IN ('Central Bill', 'Supplier Compliance')
  AND (`Supplier Name` IS NULL OR (`Supplier Name` NOT IN ('test', 'Test Vendor 123', 'Test Vendor K', 'ZKO Test Vendor CCCC') AND `Supplier Name` NOT LIKE 'World and Main (Cra%' AND `Supplier Name` NOT LIKE 'ZKO Test Vendor AA%' AND `Supplier Name` NOT LIKE 'ZKO Test Vendor BB%'))
  AND `Supplier Status` IN ('Active', 'Administrative', 'Pending', 'Warehouse')
GROUP BY
  `Supplier Number`;

SELECT
  MAX(`Supplier Number`),
  MAX(`Supplier Name`),
  MAX(`Supplier Category Manager`),
  MAX((CASE WHEN `COI End Date` IS NULL OR `COI End Date` < CURDATE() THEN 0 ELSE 1 END + CASE WHEN `New Price List End Date` IS NULL OR `New Price List End Date` < CURDATE() THEN 0 ELSE 1 END + CASE WHEN `Blank Invoice` IS NULL OR `Blank Invoice` < CURDATE() THEN 0 ELSE 1 END + CASE WHEN `Central Bill` IS NULL OR `Central Bill` = 0 THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Co-Op Policy`), '') = '' THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Payment Terms`), '') = '' THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Shipping Method`), '') = '' THEN 0 ELSE 1 END + CASE WHEN `Lead Time Days` IS NULL OR `Lead Time Days` = 0 THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Defective Policy`), '') = '' THEN 0 ELSE 1 END)) / 9 * 100,
  MAX((CASE WHEN `Sales Rep Admin Email` <> '' THEN CONCAT(`Sales Rep Admin Email`, CASE WHEN `Sales Rep Agency Manager Email` <> '' THEN '; ' ELSE '' END, `Sales Rep Agency Manager Email`, CASE WHEN `Vendor Admin Email` <> '' THEN '; ' ELSE '' END, `Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) WHEN `Sales Rep Agency Manager Email` <> '' THEN CONCAT(`Sales Rep Agency Manager Email`, CASE WHEN `Vendor Admin Email` <> '' THEN '; ' ELSE '' END, `Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) WHEN `Vendor Admin Email` <> '' THEN CONCAT(`Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) ELSE `Vendor Sales Manager Email` END))
FROM CrossFunctional
WHERE `Line Type` IN ('Supplier Compliance')
  AND `Supplier Status` IN ('Pending')
  AND ((CASE WHEN `COI End Date` IS NULL OR `COI End Date` < CURDATE() THEN 0 ELSE 1 END + CASE WHEN `New Price List End Date` IS NULL OR `New Price List End Date` < CURDATE() THEN 0 ELSE 1 END + CASE WHEN `Blank Invoice` IS NULL OR `Blank Invoice` < CURDATE() THEN 0 ELSE 1 END + CASE WHEN `Central Bill` IS NULL OR `Central Bill` = 0 THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Co-Op Policy`), '') = '' THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Payment Terms`), '') = '' THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Shipping Method`), '') = '' THEN 0 ELSE 1 END + CASE WHEN `Lead Time Days` IS NULL OR `Lead Time Days` = 0 THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Defective Policy`), '') = '' THEN 0 ELSE 1 END) / 9) * 100 >= 100
GROUP BY
  `Supplier Number`;

SELECT
  MAX(`Supplier Number`),
  MAX(`Supplier Name`),
  MAX(`Supplier Category Manager`),
  MAX(`Supplier Primary Department`),
  MAX(`Supplier Created Date`)
FROM CrossFunctional
WHERE `Line Type` IN ('Supplier Compliance')
  AND `Supplier Status` IN ('Pending')
  AND `Supplier Created Date` >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
GROUP BY
  `Supplier Number`;

SELECT
  MAX(`Supplier Number`),
  MAX(`Supplier Name`),
  MAX(`Supplier Category Manager`),
  MAX(`Prior Supplier Status`),
  MAX(`Supplier Status`),
  MAX((CASE WHEN `COI End Date` IS NULL OR `COI End Date` < CURDATE() THEN 0 ELSE 1 END + CASE WHEN `New Price List End Date` IS NULL OR `New Price List End Date` < CURDATE() THEN 0 ELSE 1 END + CASE WHEN `Blank Invoice` IS NULL OR `Blank Invoice` < CURDATE() THEN 0 ELSE 1 END + CASE WHEN `Central Bill` IS NULL OR `Central Bill` = 0 THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Co-Op Policy`), '') = '' THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Payment Terms`), '') = '' THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Shipping Method`), '') = '' THEN 0 ELSE 1 END + CASE WHEN `Lead Time Days` IS NULL OR `Lead Time Days` = 0 THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Defective Policy`), '') = '' THEN 0 ELSE 1 END)) / 9 * 100,
  MAX(`Supplier Created Date`),
  MAX(`Supplier Primary Department`),
  MAX(`COI End Date`),
  MAX(`New Price List End Date`),
  MAX(`Blank Invoice`),
  MAX(`Central Bill`),
  MAX(`Co-Op Policy`),
  MAX(`Payment Terms`),
  MAX(`Shipping Method`),
  MAX(`Lead Time Days`),
  MAX(`Defective Policy`),
  MAX((CASE WHEN `Sales Rep Admin Email` <> '' THEN CONCAT(`Sales Rep Admin Email`, CASE WHEN `Sales Rep Agency Manager Email` <> '' THEN '; ' ELSE '' END, `Sales Rep Agency Manager Email`, CASE WHEN `Vendor Admin Email` <> '' THEN '; ' ELSE '' END, `Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) WHEN `Sales Rep Agency Manager Email` <> '' THEN CONCAT(`Sales Rep Agency Manager Email`, CASE WHEN `Vendor Admin Email` <> '' THEN '; ' ELSE '' END, `Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) WHEN `Vendor Admin Email` <> '' THEN CONCAT(`Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) ELSE `Vendor Sales Manager Email` END))
FROM CrossFunctional
WHERE `Line Type` IN ('Supplier Compliance')
  AND `Supplier Status` IN ('Pending')
GROUP BY
  `Supplier Number`;

SELECT
  MAX(`Supplier Number`),
  MAX(`Supplier Name`),
  MAX(`Supplier Category Manager`),
  MAX(`Prior Supplier Status`),
  MAX(`Supplier Status`),
  MAX(`Last Status Change Date`),
  MAX((CASE WHEN `Supplier Status` = 'Pending' AND (CASE WHEN `Last Status Change Date` IS NOT NULL AND `Supplier Status` <> `Prior Supplier Status` THEN `Last Status Change Date` ELSE `Supplier Created Date` END) <= DATE_SUB(CURDATE(), INTERVAL 6 MONTH) THEN 'Yes' ELSE 'No' END)),
  MAX((CASE WHEN `COI End Date` IS NULL OR `COI End Date` < CURDATE() THEN 0 ELSE 1 END + CASE WHEN `New Price List End Date` IS NULL OR `New Price List End Date` < CURDATE() THEN 0 ELSE 1 END + CASE WHEN `Blank Invoice` IS NULL OR `Blank Invoice` < CURDATE() THEN 0 ELSE 1 END + CASE WHEN `Central Bill` IS NULL OR `Central Bill` = 0 THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Co-Op Policy`), '') = '' THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Payment Terms`), '') = '' THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Shipping Method`), '') = '' THEN 0 ELSE 1 END + CASE WHEN `Lead Time Days` IS NULL OR `Lead Time Days` = 0 THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Defective Policy`), '') = '' THEN 0 ELSE 1 END)) / 9 * 100,
  MAX(`Supplier Created Date`),
  MAX(`Supplier Primary Department`),
  MAX(`COI End Date`),
  MAX(`New Price List End Date`),
  MAX(`Blank Invoice`),
  MAX(`Central Bill`),
  MAX(`Co-Op Policy`),
  MAX(`Payment Terms`),
  MAX(`Shipping Method`),
  MAX(`Lead Time Days`),
  MAX(`Defective Policy`),
  MAX((CASE WHEN `Sales Rep Admin Email` <> '' THEN CONCAT(`Sales Rep Admin Email`, CASE WHEN `Sales Rep Agency Manager Email` <> '' THEN '; ' ELSE '' END, `Sales Rep Agency Manager Email`, CASE WHEN `Vendor Admin Email` <> '' THEN '; ' ELSE '' END, `Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) WHEN `Sales Rep Agency Manager Email` <> '' THEN CONCAT(`Sales Rep Agency Manager Email`, CASE WHEN `Vendor Admin Email` <> '' THEN '; ' ELSE '' END, `Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) WHEN `Vendor Admin Email` <> '' THEN CONCAT(`Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) ELSE `Vendor Sales Manager Email` END))
FROM CrossFunctional
WHERE `Line Type` IN ('Supplier Compliance')
  AND (`Supplier Name` IS NULL OR `Supplier Name` NOT IN ('test', 'Test Vendor 123', 'Test Vendor K'))
  AND `Supplier Status` IN ('Pending')
  AND (CASE WHEN `Supplier Status` = 'Pending' AND (CASE WHEN `Last Status Change Date` IS NOT NULL AND `Supplier Status` <> `Prior Supplier Status` THEN `Last Status Change Date` ELSE `Supplier Created Date` END) <= DATE_SUB(CURDATE(), INTERVAL 6 MONTH) THEN 'Yes' ELSE 'No' END) IN ('Yes')
GROUP BY
  `Supplier Number`;

SELECT
  MAX(`Supplier Number`),
  MAX(`Supplier Name`),
  MAX(`Supplier Created Date`),
  MAX(`Supplier Category Manager`),
  MAX(`Supplier Status`),
  MAX(`Last Status Change Date`),
  MAX(`Prior Supplier Status`),
  MAX((CASE WHEN `COI End Date` IS NULL OR `COI End Date` < CURDATE() THEN 0 ELSE 1 END + CASE WHEN `New Price List End Date` IS NULL OR `New Price List End Date` < CURDATE() THEN 0 ELSE 1 END + CASE WHEN `Blank Invoice` IS NULL OR `Blank Invoice` < CURDATE() THEN 0 ELSE 1 END + CASE WHEN `Central Bill` IS NULL OR `Central Bill` = 0 THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Co-Op Policy`), '') = '' THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Payment Terms`), '') = '' THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Shipping Method`), '') = '' THEN 0 ELSE 1 END + CASE WHEN `Lead Time Days` IS NULL OR `Lead Time Days` = 0 THEN 0 ELSE 1 END + CASE WHEN COALESCE(TRIM(`Defective Policy`), '') = '' THEN 0 ELSE 1 END)) / 9 * 100,
  MAX(`Supplier Primary Department`),
  MAX(`COI End Date`),
  MAX(`New Price List End Date`),
  MAX(`Price List End Date`),
  MAX(`Blank Invoice`),
  MAX(`Central Bill`),
  MAX(`Co-Op Policy`),
  MAX(`Shipping Method`),
  MAX(`Lead Time Days`),
  MAX(`Defective Policy`),
  MAX((CASE WHEN `Sales Rep Admin Email` <> '' THEN CONCAT(`Sales Rep Admin Email`, CASE WHEN `Sales Rep Agency Manager Email` <> '' THEN '; ' ELSE '' END, `Sales Rep Agency Manager Email`, CASE WHEN `Vendor Admin Email` <> '' THEN '; ' ELSE '' END, `Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) WHEN `Sales Rep Agency Manager Email` <> '' THEN CONCAT(`Sales Rep Agency Manager Email`, CASE WHEN `Vendor Admin Email` <> '' THEN '; ' ELSE '' END, `Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) WHEN `Vendor Admin Email` <> '' THEN CONCAT(`Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) ELSE `Vendor Sales Manager Email` END))
FROM CrossFunctional
WHERE `Line Type` IN ('Supplier Compliance')
  AND `Supplier Status` IN ('Archived', 'Discontinued')
GROUP BY
  `Supplier Number`;

SELECT
  MAX(`Supplier Number`),
  MAX(`Supplier Name`),
  (CASE WHEN SUM(CASE WHEN `Invoice Date` >= DATE(CONCAT(YEAR(CURDATE()) - 2, '-01-01')) AND `Line Type` = 'Central Bill' THEN `Invoiced Dollars` ELSE 0 END) < 1000 AND MIN(`Supplier Created Date`) < DATE_SUB(CURDATE(), INTERVAL 365 DAY) AND MAX(CASE WHEN `Supplier Status` = 'Active' THEN 1 ELSE 0 END) = 1 AND MAX(CASE WHEN `ABC Sales Channel` <> 'Show Only' THEN 1 ELSE 0 END) = 1 THEN 'X' END),
  MAX(`Supplier Status`),
  MAX(`Supplier Created Date`),
  MAX(`Last Status Change Date`),
  MAX(`Category Manager`),
  MAX(`Primary Department`),
  MAX(`ABC Sales Channel`),
  MAX(`Has Active Items in Distribution Channel`),
  MAX((CASE WHEN `Price List End Date` > DATE_ADD(CURDATE(), INTERVAL 29 DAY) THEN 'Current' WHEN `Price List End Date` > CURDATE() AND `Price List End Date` < DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN 'Expiring Soon' ELSE 'Expired' END)),
  MAX(`Price List End Date`),
  MAX((CASE WHEN `COI End Date` > DATE_ADD(CURDATE(), INTERVAL 29 DAY) THEN 'Current' WHEN `COI End Date` > CURDATE() AND `COI End Date` < DATE_ADD(CURDATE(), INTERVAL 30 DAY) THEN 'Expiring Soon' ELSE 'Expired' END)),
  MAX(`COI End Date`),
  SUM(CASE WHEN MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)) >= MONTH(`Invoice Date`) AND YEAR(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)) = YEAR(`Invoice Date`) THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN YEAR(`Invoice Date`) = 2025 THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN YEAR(`Invoice Date`) = 2024 THEN `Invoiced Dollars` ELSE 0 END),
  SUM(CASE WHEN YEAR(`Invoice Date`) = 2023 THEN `Invoiced Dollars` ELSE 0 END),
  COUNT(DISTINCT CASE WHEN MONTH(CURDATE()) >= MONTH(`Invoice Date`) AND YEAR(CURDATE()) = YEAR(`Invoice Date`) THEN `Parent Member Number` END),
  COUNT(DISTINCT CASE WHEN `Invoice Date` >= DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 1 YEAR), INTERVAL(MONTH(CURDATE()) - 1) MONTH) AND `Invoice Date` <= DATE_SUB(CURDATE(), INTERVAL 1 YEAR) THEN `Parent Member Number` END),
  COUNT(DISTINCT CASE WHEN `Invoice Date` >= DATE_SUB(DATE_SUB(CURDATE(), INTERVAL 2 YEAR), INTERVAL(MONTH(CURDATE()) - 1) MONTH) AND `Invoice Date` <= DATE_SUB(CURDATE(), INTERVAL 2 YEAR) THEN `Parent Member Number` END),
  MAX(`Supplier Balance`),
  MAX(`customer balance`),
  MAX(`Sales Rep Agency`),
  MAX(`Rep Agency Supplier Count`),
  MAX((CASE WHEN `Sales Rep Admin Email` <> '' THEN CONCAT(`Sales Rep Admin Email`, CASE WHEN `Sales Rep Agency Manager Email` <> '' THEN '; ' ELSE '' END, `Sales Rep Agency Manager Email`, CASE WHEN `Vendor Admin Email` <> '' THEN '; ' ELSE '' END, `Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) WHEN `Sales Rep Agency Manager Email` <> '' THEN CONCAT(`Sales Rep Agency Manager Email`, CASE WHEN `Vendor Admin Email` <> '' THEN '; ' ELSE '' END, `Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) WHEN `Vendor Admin Email` <> '' THEN CONCAT(`Vendor Admin Email`, CASE WHEN `Vendor Sales Manager Email` <> '' THEN '; ' ELSE '' END, `Vendor Sales Manager Email`) ELSE `Vendor Sales Manager Email` END)),
  MAX(CASE WHEN `Event Attendance Count` IS NULL THEN 0 ELSE `Event Attendance Count` END),
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL
FROM CrossFunctional
WHERE `Line Type` IN ('Central Bill', 'Supplier Compliance')
  AND `Supplier Status` IN ('Archived', 'Discontinued')
GROUP BY
  `Supplier Number`;
