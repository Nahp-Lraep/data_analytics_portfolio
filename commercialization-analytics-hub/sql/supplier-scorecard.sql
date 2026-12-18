SELECT
  DISTINCT `Supplier Name`
FROM supplierdataprod;

SELECT
  DISTINCT `Category Manager`
FROM supplierdataprod;

SELECT
  DISTINCT `Primary Department`
FROM supplierdataprod;

SELECT
  DISTINCT `Supplier Status`
FROM supplierdataprod;

SELECT
  MAX(`Supplier Number`),
  MAX(`Supplier Party Number`),
  MAX(`Supplier Name`),
  MAX(`Category Manager`),
  MAX(`Primary Department`),
  MAX(`ABC Rank`),
  MAX(`CM Rank`),
  MAX(`Supplier Status`),
  MAX(`Supplier Created Date`),
  MAX(`CB Dollars TYTD`),
  MAX(`CB Dollars LYTD`),
  (CASE WHEN MAX(`CB Dollars LYTD`) = 0 THEN 0 ELSE (MAX(`CB Dollars TYTD`) - MAX(`CB Dollars LYTD`)) / MAX(`CB Dollars LYTD`) END) * 100,
  MAX(`CB Member Count TYTD`),
  MAX(`CB Member Count LYTD`),
  MAX(`Distribution Dollars TYTD`),
  MAX(`Distribution Dollars LYTD`),
  (CASE WHEN MAX(`Distribution Dollars LYTD`) = 0 THEN 0 ELSE (MAX(`Distribution Dollars TYTD`) - MAX(`Distribution Dollars LYTD`)) / MAX(`Distribution Dollars LYTD`) END) * 100,
  MAX(`Distribution Member Count TYTD`),
  MAX(`Distribution Member Count LYTD`),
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
  MAX(`Payment Terms`),
  MAX(`CBA%`),
  MAX(`CBA Method`),
  MAX(`Co-op%`),
  MAX(`Co-op Method`),
  MAX(`Shipping Method`),
  MAX(`Prepaid Freight Minimum`),
  MAX(`Pickup Allowance %`),
  MAX(`Defective %`),
  MAX(`Defective Method`),
  MAX(`Defective Allowance Deducted By`),
  MAX(`Growth Rebate`),
  MAX(`Volume Rebate`),
  MAX(`Other Allowance %`),
  MAX(`Other Allowance Deducted By`),
  MAX(`New Store Method`),
  MAX(`New Store Comments`),
  SUM(`New Store %`) * 100
FROM supplierdataprod
GROUP BY
  `Supplier Number`;
