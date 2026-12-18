SELECT
  `abcItemId`,
  `upc`,
  `supplierItemNumber`,
  `itemDescription`,
  MAX(`transactionDate`) AS `transactionDate`
FROM TransactionsABCReports
WHERE REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(UPPER(`supplierItemNumber`), '-', ''), ' ', ''), '.', ''), '/', ''), '_', '') LIKE '%352100%'
GROUP BY
  `abcItemId`,
  `upc`,
  `supplierItemNumber`,
  `itemDescription`
LIMIT 200;
