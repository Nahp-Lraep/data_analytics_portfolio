SELECT
  MAX(`Activity Date`) AS v
FROM `SalesandPurchaseGapsScaffold`;

SELECT
  DISTINCT `Member Name` AS v
FROM `PartnerCoItemsScaffoldSalesGaps`;

SELECT
  `UPC`
FROM `PartnerCoItemsScaffoldSalesGaps`
LIMIT 1;

SELECT
  `Item Barcode`
FROM `PartnerCoItemsScaffoldSalesGaps`
LIMIT 1;

SELECT
  `Member Number`
FROM `PartnerCoItemsScaffoldSalesGaps`
LIMIT 1;

SELECT
  `Member Number`
FROM `SalesandPurchaseGapsScaffold`
LIMIT 1;

SELECT
  `Item Barcode`
FROM `SalesandPurchaseGapsScaffold`
LIMIT 1;

SELECT
  `Activity Date`
FROM `SalesandPurchaseGapsScaffold`
LIMIT 1;

SELECT
  `Member ABC Invoiced Dollars`
FROM `SalesandPurchaseGapsScaffold`
LIMIT 1;

SELECT
  `POS Retail Dollars`
FROM `SalesandPurchaseGapsScaffold`
LIMIT 1;

SELECT
  `Item Barcode`
FROM `AllABCPurchasesScaffold`
LIMIT 1;

SELECT
  `Activity Date`
FROM `AllABCPurchasesScaffold`
LIMIT 1;

SELECT
  `All ABC Invoiced Dollars`
FROM `AllABCPurchasesScaffold`
LIMIT 1;

SELECT
  `Member Number` AS id,
  MAX(`Member Name`) AS name
FROM `PartnerCoItemsScaffoldSalesGaps`
GROUP BY
  `Member Number`;

SELECT
  `Item Barcode` AS id,
  MAX(`ABC Business Unit`) AS `ABC Business Unit`,
  MAX(`ABC Department`) AS `ABC Department`,
  MAX(`ABC Class`) AS `ABC Class`,
  MAX(`ABC Subclass`) AS `ABC Subclass`,
  MAX(`Program Name`) AS `Program Name`,
  MAX(`UPC`) AS `UPC`,
  MAX(`ABC Item ID`) AS `ABC Item ID`,
  MAX(`ABC Item Description`) AS `ABC Item Description`,
  MAX(`ABC Item Status`) AS `ABC Item Status`,
  MAX(`Brand Name`) AS `Brand Name`,
  MAX(`Supplier Name`) AS `Supplier Name`,
  MAX(`Main DC On Hand Units`) AS onHand
FROM `PartnerCoItemsScaffoldSalesGaps`
WHERE `Item Barcode` IS NOT NULL
GROUP BY
  `Item Barcode`;

SELECT
  `Item Barcode` AS i,
  SUM(`All ABC Invoiced Dollars`) AS p
FROM `AllABCPurchasesScaffold`
WHERE `Activity Date` >= '2026-12-06'
  AND `Activity Date` < '2026-12-13'
GROUP BY
  `Item Barcode`
HAVING SUM(`All ABC Invoiced Dollars`) > 0;

SELECT
  `Member Number` AS m,
  `Item Barcode` AS i,
  SUM(`Member ABC Invoiced Dollars`) AS p,
  SUM(`POS Retail Dollars`) AS s
FROM `SalesandPurchaseGapsScaffold`
WHERE `Member Number` = '100101'
  AND `Activity Date` >= '2026-12-06'
  AND `Activity Date` < '2026-12-13'
GROUP BY
  `Member Number`,
  `Item Barcode`
HAVING SUM(`Member ABC Invoiced Dollars`) <> 0
  OR SUM(`POS Retail Dollars`) <> 0;
