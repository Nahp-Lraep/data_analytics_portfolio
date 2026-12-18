SELECT
  `Business Unit`,
  SUM(`SSI EDI Quantity`),
  SUM(`Sales Price` * `SSI EDI Quantity`)
FROM salesorders
WHERE `Order Date` >= '2026-12-12'
  AND `Order Date` < '2026-12-19'
  AND LOWER(`Document Status`) LIKE '%confirmation%'
  AND LOWER(`Order Class`) LIKE '%warehouse%'
  AND `Ordered Quantity` = 0
  AND `SSI EDI Quantity` >= 1
  AND `SSI EDI Quantity` <> `Ordered Quantity`
GROUP BY
  `Business Unit`;
