SELECT
  SUM(CASE WHEN `Forecast Date` >= '2025-04-01' AND `Forecast Date` < '2025-07-01' AND LOWER(`Order Class`) LIKE '%warehouse%' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q0_wh_m,
  SUM(CASE WHEN `Forecast Date` >= '2025-04-01' AND `Forecast Date` < '2025-07-01' AND LOWER(`Order Class`) LIKE '%warehouse%' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q0_wh_v,
  SUM(CASE WHEN `Forecast Date` >= '2025-04-01' AND `Forecast Date` < '2025-07-01' AND LOWER(`Order Class`) LIKE '%direct%' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q0_di_m,
  SUM(CASE WHEN `Forecast Date` >= '2025-04-01' AND `Forecast Date` < '2025-07-01' AND LOWER(`Order Class`) LIKE '%direct%' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q0_di_v,
  SUM(CASE WHEN `Forecast Date` >= '2025-04-01' AND `Forecast Date` < '2025-07-01' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q0_tot_m,
  SUM(CASE WHEN `Forecast Date` >= '2025-04-01' AND `Forecast Date` < '2025-07-01' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q0_tot_v,
  SUM(CASE WHEN `Forecast Date` >= '2025-07-01' AND `Forecast Date` < '2025-10-01' AND LOWER(`Order Class`) LIKE '%warehouse%' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q1_wh_m,
  SUM(CASE WHEN `Forecast Date` >= '2025-07-01' AND `Forecast Date` < '2025-10-01' AND LOWER(`Order Class`) LIKE '%warehouse%' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q1_wh_v,
  SUM(CASE WHEN `Forecast Date` >= '2025-07-01' AND `Forecast Date` < '2025-10-01' AND LOWER(`Order Class`) LIKE '%direct%' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q1_di_m,
  SUM(CASE WHEN `Forecast Date` >= '2025-07-01' AND `Forecast Date` < '2025-10-01' AND LOWER(`Order Class`) LIKE '%direct%' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q1_di_v,
  SUM(CASE WHEN `Forecast Date` >= '2025-07-01' AND `Forecast Date` < '2025-10-01' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q1_tot_m,
  SUM(CASE WHEN `Forecast Date` >= '2025-07-01' AND `Forecast Date` < '2025-10-01' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q1_tot_v,
  SUM(CASE WHEN `Forecast Date` >= '2025-10-01' AND `Forecast Date` < '2026-01-01' AND LOWER(`Order Class`) LIKE '%warehouse%' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q2_wh_m,
  SUM(CASE WHEN `Forecast Date` >= '2025-10-01' AND `Forecast Date` < '2026-01-01' AND LOWER(`Order Class`) LIKE '%warehouse%' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q2_wh_v,
  SUM(CASE WHEN `Forecast Date` >= '2025-10-01' AND `Forecast Date` < '2026-01-01' AND LOWER(`Order Class`) LIKE '%direct%' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q2_di_m,
  SUM(CASE WHEN `Forecast Date` >= '2025-10-01' AND `Forecast Date` < '2026-01-01' AND LOWER(`Order Class`) LIKE '%direct%' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q2_di_v,
  SUM(CASE WHEN `Forecast Date` >= '2025-10-01' AND `Forecast Date` < '2026-01-01' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q2_tot_m,
  SUM(CASE WHEN `Forecast Date` >= '2025-10-01' AND `Forecast Date` < '2026-01-01' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q2_tot_v,
  SUM(CASE WHEN `Forecast Date` >= '2026-01-01' AND `Forecast Date` < '2026-04-01' AND LOWER(`Order Class`) LIKE '%warehouse%' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q3_wh_m,
  SUM(CASE WHEN `Forecast Date` >= '2026-01-01' AND `Forecast Date` < '2026-04-01' AND LOWER(`Order Class`) LIKE '%warehouse%' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q3_wh_v,
  SUM(CASE WHEN `Forecast Date` >= '2026-01-01' AND `Forecast Date` < '2026-04-01' AND LOWER(`Order Class`) LIKE '%direct%' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q3_di_m,
  SUM(CASE WHEN `Forecast Date` >= '2026-01-01' AND `Forecast Date` < '2026-04-01' AND LOWER(`Order Class`) LIKE '%direct%' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q3_di_v,
  SUM(CASE WHEN `Forecast Date` >= '2026-01-01' AND `Forecast Date` < '2026-04-01' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q3_tot_m,
  SUM(CASE WHEN `Forecast Date` >= '2026-01-01' AND `Forecast Date` < '2026-04-01' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q3_tot_v,
  SUM(CASE WHEN `Forecast Date` >= '2026-04-01' AND `Forecast Date` < '2026-07-01' AND LOWER(`Order Class`) LIKE '%warehouse%' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q4_wh_m,
  SUM(CASE WHEN `Forecast Date` >= '2026-04-01' AND `Forecast Date` < '2026-07-01' AND LOWER(`Order Class`) LIKE '%warehouse%' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q4_wh_v,
  SUM(CASE WHEN `Forecast Date` >= '2026-04-01' AND `Forecast Date` < '2026-07-01' AND LOWER(`Order Class`) LIKE '%direct%' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q4_di_m,
  SUM(CASE WHEN `Forecast Date` >= '2026-04-01' AND `Forecast Date` < '2026-07-01' AND LOWER(`Order Class`) LIKE '%direct%' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q4_di_v,
  SUM(CASE WHEN `Forecast Date` >= '2026-04-01' AND `Forecast Date` < '2026-07-01' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q4_tot_m,
  SUM(CASE WHEN `Forecast Date` >= '2026-04-01' AND `Forecast Date` < '2026-07-01' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q4_tot_v,
  SUM(CASE WHEN `Forecast Date` >= '2026-07-01' AND `Forecast Date` < '2026-10-01' AND LOWER(`Order Class`) LIKE '%warehouse%' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q5_wh_m,
  SUM(CASE WHEN `Forecast Date` >= '2026-07-01' AND `Forecast Date` < '2026-10-01' AND LOWER(`Order Class`) LIKE '%warehouse%' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q5_wh_v,
  SUM(CASE WHEN `Forecast Date` >= '2026-07-01' AND `Forecast Date` < '2026-10-01' AND LOWER(`Order Class`) LIKE '%direct%' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q5_di_m,
  SUM(CASE WHEN `Forecast Date` >= '2026-07-01' AND `Forecast Date` < '2026-10-01' AND LOWER(`Order Class`) LIKE '%direct%' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q5_di_v,
  SUM(CASE WHEN `Forecast Date` >= '2026-07-01' AND `Forecast Date` < '2026-10-01' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q5_tot_m,
  SUM(CASE WHEN `Forecast Date` >= '2026-07-01' AND `Forecast Date` < '2026-10-01' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q5_tot_v,
  SUM(CASE WHEN `Forecast Date` >= '2026-10-01' AND `Forecast Date` < '2027-01-01' AND LOWER(`Order Class`) LIKE '%warehouse%' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q6_wh_m,
  SUM(CASE WHEN `Forecast Date` >= '2026-10-01' AND `Forecast Date` < '2027-01-01' AND LOWER(`Order Class`) LIKE '%warehouse%' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q6_wh_v,
  SUM(CASE WHEN `Forecast Date` >= '2026-10-01' AND `Forecast Date` < '2027-01-01' AND LOWER(`Order Class`) LIKE '%direct%' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q6_di_m,
  SUM(CASE WHEN `Forecast Date` >= '2026-10-01' AND `Forecast Date` < '2027-01-01' AND LOWER(`Order Class`) LIKE '%direct%' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q6_di_v,
  SUM(CASE WHEN `Forecast Date` >= '2026-10-01' AND `Forecast Date` < '2027-01-01' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS q6_tot_m,
  SUM(CASE WHEN `Forecast Date` >= '2026-10-01' AND `Forecast Date` < '2027-01-01' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS q6_tot_v
FROM forecastaccuracy
WHERE LOWER(TRIM(`Replenishment Status`)) = 'active'
  AND `Forecast Date` >= '2025-04-01'
  AND `Forecast Date` < '2027-01-01';

SELECT
  `Item Primary Supplier Name`,
  `ABC Item ID`,
  `Item Description`,
  SUM(CASE WHEN LOWER(`Order Class`) LIKE '%warehouse%' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS wh_m,
  SUM(CASE WHEN LOWER(`Order Class`) LIKE '%warehouse%' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS wh_v,
  SUM(CASE WHEN LOWER(`Order Class`) LIKE '%direct%' THEN `Quarter Max` / NULLIF(`Months Represented in Quarter`, 0) END) AS di_m,
  SUM(CASE WHEN LOWER(`Order Class`) LIKE '%direct%' THEN `Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0) END) AS di_v,
  SUM(`Quarter Max` / NULLIF(`Months Represented in Quarter`, 0)) AS tot_m,
  SUM(`Quarter Variance` / NULLIF(`Months Represented in Quarter`, 0)) AS tot_v
FROM forecastaccuracy
WHERE LOWER(TRIM(`Replenishment Status`)) = 'active'
  AND `Forecast Date` >= '2026-07-01'
  AND `Forecast Date` < '2026-10-01'
GROUP BY
  `Item Primary Supplier Name`,
  `ABC Item ID`,
  `Item Description`
LIMIT 50000;

SELECT
  `Order Class` AS c0,
  COUNT(*) AS n
FROM forecastaccuracy
GROUP BY
  `Order Class`;

SELECT
  `Order Class` AS c0,
  COUNT(*) AS n
FROM crossfunctional
GROUP BY
  `Order Class`;

SELECT
  `ABC Item ID`,
  `Item Description`,
  SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' AND LOWER(`Order Class`) LIKE '%direct%' THEN `Invoiced Quantity` END) AS di_inv,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= '2026-01-01' AND `Forecast Date` < '2026-12-01' AND LOWER(`Order Class`) LIKE '%direct%' THEN `Forecast units` END) AS di_fu,
  SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' AND LOWER(`Order Class`) LIKE '%warehouse%' THEN `Invoiced Quantity` END) AS wh_inv,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= '2026-01-01' AND `Forecast Date` < '2026-12-01' AND LOWER(`Order Class`) LIKE '%warehouse%' THEN `Forecast units` END) AS wh_fu,
  SUM(CASE WHEN `Line Type` = 'Sales Invoice' AND `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01' THEN `Invoiced Quantity` END) AS tot_inv,
  SUM(CASE WHEN `Line Type` = 'Forecast' AND `Forecast Date` >= '2026-01-01' AND `Forecast Date` < '2026-12-01' THEN `Forecast units` END) AS tot_fu
FROM crossfunctional
WHERE ((`Line Type` = 'Forecast' AND `Forecast Date` >= '2026-01-01' AND `Forecast Date` < '2026-12-01') OR (`Line Type` = 'Sales Invoice' AND `Invoice Date` >= '2026-01-01' AND `Invoice Date` < '2026-12-01'))
GROUP BY
  `ABC Item ID`,
  `Item Description`
LIMIT 50000;
