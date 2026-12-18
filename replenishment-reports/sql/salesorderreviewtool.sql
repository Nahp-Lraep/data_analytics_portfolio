SELECT
  `Forecast Issue` AS c0
FROM SalesOrderReviewTool
GROUP BY
  `Forecast Issue`;

SELECT
  DISTINCT `ABC SO Number` AS f0,
  `Member PO` AS f1,
  `Order Date` AS f2,
  `Requested Ship Date` AS f3,
  `Parent Member Name` AS f4,
  `Supplier Name` AS f5,
  `ABC Item ID` AS f6,
  `Item Description` AS f7,
  `Approved Ordered MTD` AS f8,
  `Member Requested QTY MTD` AS f9,
  `Available Inventory` AS f10,
  `Current Month WH Forecast` AS f11,
  `Next Month WH Forecast` AS f12,
  `Ordered Quantity` AS f13,
  `Inventory Planner` AS f14,
  `Import/Domestic` AS f15,
  `Country of Origin` AS f16,
  `Port Location` AS f17,
  `Replenishment Status` AS f18,
  `Replen Type` AS f19,
  `Distribution Source` AS f20,
  `Hazmat` AS f21,
  `Order Reference` AS f22,
  `Program Name` AS f23,
  `Brand Name` AS f24,
  `Forecaster` AS f25
FROM SalesOrderReviewTool
WHERE (`Forecast Issue` IN ('Yes'))
ORDER BY
  `ABC SO Number`,
  `ABC Item ID`
LIMIT 200
OFFSET 0;

SELECT
  COUNT(*) AS n
FROM (
    SELECT
      DISTINCT `ABC SO Number` AS f0,
      `Member PO` AS f1,
      `Order Date` AS f2,
      `Requested Ship Date` AS f3,
      `Parent Member Name` AS f4,
      `Supplier Name` AS f5,
      `ABC Item ID` AS f6,
      `Item Description` AS f7,
      `Approved Ordered MTD` AS f8,
      `Member Requested QTY MTD` AS f9,
      `Available Inventory` AS f10,
      `Current Month WH Forecast` AS f11,
      `Next Month WH Forecast` AS f12,
      `Ordered Quantity` AS f13,
      `Inventory Planner` AS f14,
      `Import/Domestic` AS f15,
      `Country of Origin` AS f16,
      `Port Location` AS f17,
      `Replenishment Status` AS f18,
      `Replen Type` AS f19,
      `Distribution Source` AS f20,
      `Hazmat` AS f21,
      `Order Reference` AS f22,
      `Program Name` AS f23,
      `Brand Name` AS f24,
      `Forecaster` AS f25
    FROM SalesOrderReviewTool
    WHERE (`Forecast Issue` IN ('Yes'))
  ) t;
