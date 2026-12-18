SELECT
  `Business Unit`,
  SUM(`Upcoming Count of ABC Item ID`),
  SUM(`Upcoming Active Dead Stock Dollars`),
  SUM(`Upcoming Discontinue Dead Stock Dollars`),
  SUM(`Upcoming Transition Dead Stock Dollars`),
  (SUM(IFNULL(`Upcoming Active Dead Stock Dollars`, 0)) + SUM(IFNULL(`Upcoming Transition Dead Stock Dollars`, 0)) + SUM(IFNULL(`Upcoming Discontinue Dead Stock Dollars`, 0)))
FROM surplusinvent
WHERE (`Business Unit` IS NOT NULL AND TRIM(`Business Unit`) <> '' AND `Business Unit` NOT IN ('Farm & Agriculture', 'Pet Supplies'))
GROUP BY
  `Business Unit`;
