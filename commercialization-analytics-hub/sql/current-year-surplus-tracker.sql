SELECT
  `Business Unit`,
  SUM(`Surplus 2026 Invoice Units`),
  SUM(`Surplus 2026 Invoice Dollars`),
  SUM(`Surplus 2026 Open Order Units`),
  SUM(`Surplus 2026 Open Order Dollars`),
  SUM(`Total Obsolete 2026 Dollars`)
FROM surplus2026membertracking
WHERE (`Business Unit` IS NOT NULL AND TRIM(`Business Unit`) <> '' AND `Business Unit` NOT IN ('Farm & Agriculture', 'Pet Supplies'))
GROUP BY
  `Business Unit`;

SELECT
  `Parent Member Name`,
  SUM(`Surplus 2026 Invoice Units`),
  SUM(`Surplus 2026 Invoice Dollars`),
  SUM(`Surplus 2026 Open Order Units`),
  SUM(`Surplus 2026 Open Order Dollars`),
  SUM(`Total Obsolete 2026 Dollars`)
FROM surplus2026membertracking
WHERE (TRIM(`Parent Member Name`) IN ('Member A', 'Member B', 'Member C', 'Member D', 'Member E', 'Member F', 'Member G', 'Member H', 'Member I', 'Member AH', 'Member J', 'Member K', 'Member L', 'Member M', 'Member N', 'Member AF', 'Member O', 'Member P', 'Member Q', 'Member R', 'Member S', 'Member T', 'Member AC', 'Member AG', 'Member U', 'Member V', 'Member W', 'Member X', 'Member Y', 'Member AD', 'Member Z', 'Member AA', 'Member AB', 'Member AE'))
GROUP BY
  `Parent Member Name`;
