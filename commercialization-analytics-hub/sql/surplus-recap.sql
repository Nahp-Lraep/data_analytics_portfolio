SELECT
  SUM(`Transition Dollars`)
FROM surplusinvent;

SELECT
  SUM(`Active / Overstock Dollars`)
FROM surplusinvent;

SELECT
  SUM(`New Discontinued Dollars`)
FROM surplusinvent;

SELECT
  SUM(`Total Dead Stock Dollars`)
FROM surplusinvent
WHERE (CASE WHEN `WH Member Price` IS NULL OR `WH Member Price` = 0 THEN 'Remove' ELSE 'Keep' END) = 'Keep';

SELECT
  SUM(`Transition Dollars`),
  SUM(`Active Overstock Dollars`),
  SUM(`New Discontinued Dollars`),
  SUM(`Total Dead Stock Dollars`)
FROM surplusinvent
WHERE (`Business Unit` IS NOT NULL AND TRIM(`Business Unit`) <> '' AND `Business Unit` NOT IN ('Farm & Agriculture', 'Pet Supplies'))
  AND ((CASE WHEN `WH Member Price` IS NULL OR `WH Member Price` = 0 THEN 'Remove' ELSE 'Keep' END) = 'Keep');

SELECT
  `Business Unit`,
  `Program Name`,
  `Replenishment Status`,
  `Bucket Name`,
  `ABC Item ID`,
  `Item Description`,
  MAX(`WH Landed Cost`),
  MAX(`WH Member Price`),
  SUM(`Total Bucket Units`),
  SUM(`Total Bucket Dollars`),
  SUM(`Transition Dollars`),
  SUM(`Active Overstock Dollars`),
  SUM(`New Discontinued Dollars`),
  SUM(`Total Dead Stock Dollars`)
FROM surplusinvent
WHERE (`Business Unit` IS NOT NULL AND TRIM(`Business Unit`) <> '' AND `Business Unit` NOT IN ('Farm & Agriculture', 'Pet Supplies'))
  AND ((CASE WHEN `WH Member Price` IS NULL OR `WH Member Price` = 0 THEN 'Remove' ELSE 'Keep' END) = 'Keep')
GROUP BY
  `Business Unit`,
  `Program Name`,
  `Replenishment Status`,
  `Bucket Name`,
  `ABC Item ID`,
  `Item Description`;

SELECT
  `Business Unit`,
  SUM(`Count of ABC Item ID`),
  SUM(`Transition Dollars`),
  SUM(`Active Overstock Dollars`),
  SUM(`New Discontinued Dollars`),
  SUM(`Total Dead Stock Dollars`),
  SUM(`On Hand Inventory Dollars`)
FROM surplusinvent
WHERE (`Business Unit` IS NOT NULL AND TRIM(`Business Unit`) <> '' AND `Business Unit` NOT IN ('Farm & Agriculture', 'Pet Supplies'))
  AND ((CASE WHEN `WH Member Price` IS NULL OR `WH Member Price` = 0 THEN 'Remove' ELSE 'Keep' END) = 'Keep')
GROUP BY
  `Business Unit`;
