SELECT
  `Order Class` AS c0
FROM crossfunctional
WHERE (`Line Type` IS NULL OR `Line Type` NOT IN ('Central Bill', 'Supplier Compliance'))
  AND (CASE WHEN `ABC Invoice ID` LIKE 'FIT%' AND IFNULL(`ABC Item ID`, '') = '' THEN 'Yes' ELSE 'No' END) = 'No'
GROUP BY
  `Order Class`;
