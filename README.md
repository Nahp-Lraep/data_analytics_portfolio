# BI & Analytics Apps Portfolio

Eight production reporting applications I designed and built as a BI Analyst for a wholesale distributor. Each one is a custom **Domo app**: plain HTML, CSS and JavaScript on top of the Domo App Framework, querying company datasets with SQL and the Domo Data API.

> **About this repository.** These are anonymized copies of the real apps. The code, layouts and logic are the same as in production; every company, member (customer), supplier, brand and person name has been replaced with placeholders such as *ABC Distributing*, *Member A*, *Supplier B* and *Manager C*. The Domo publishing files (`manifest.json` and publish scripts) are not included. No business data is included. In production the apps read live Domo datasets; in this copy a built-in **demo mode** fills every report with made-up data instead (see below).

## Projects

| Project | What it does | Highlights |
|---|---|---|
| [Commercialization Analytics Hub](commercialization-analytics-hub/) | A searchable hub of ~37 sales, margin, forecast, budget, supplier and surplus reports for the commercialization team. | Report catalog with search and categories, in-app report views, a no-library Excel (.xlsx) writer with charts, usage activity log |
| [POS Reports](pos-reports/) | Point-of-sale analytics for member retailers: 15 reports on store sales, item pricing, sales gaps and regional trends. | SVG dashboards (TY vs LY, leaderboards, drill-downs), D3 region map with live NOAA weather hazards, printable program one-pagers, guided tour and user guide |
| [ETL Showcase](etl-showcase/) | Three data pipelines (Domo Magic ETL) I built and a fourth I extended, turning raw point-of-sale transactions into report-ready benchmark datasets. | 10 precalculated time windows, network-wide benchmarks joined beside each retailer, interactive dataflow diagrams redrawn from the ETL canvas |
| [Daily Sales Report](daily-sales-report/) | A one-page, newspaper-style daily sales briefing: MTD and YTD sales vs budget and forecast, pacing by business day, fill rate, inventory and past-due orders. | Server-side aggregation, business-day pacing math, print / PDF export, phone and email-friendly layouts |
| [Item Explorer Tool](item-explorer-tool/) | Finds which member stores carry an item and ranks them by distance from a caller's location. | Leaflet map with street / satellite tiles, ZIP and city geocoding, server-side aggregation over a large transactions dataset |
| [Replenishment Reports](replenishment-reports/) | 13 replenishment and supply-planning reports: forecast vs sales, fill rate, PO ladder, item status exceptions, new program launches. | Rules-based "Ask the data" assistant that turns plain-English questions into SQL (no AI service), query result caching in IndexedDB, Excel export |
| [Toy Tracking Report](toy-tracking-report/) | Tracks seasonal toy orders by member and vendor part, in a table and on a US state map. | Schema-tolerant column detection, filterable table, choropleth map |
| [Vendor Tracking Report](vendor-tracking-report/) | Order milestone and on-time tracking for one vendor's purchase orders across members. | Filtering, sorting and paging run server-side over 400k+ rows, condensed and full views, on-time % breakdowns |
| [Warehouse Reporting & Analytics](warehouse-reporting-analytics/) | ~30 warehouse operations reports: pick productivity, receiving, late and on-time orders, inbound schedule, inventory adjustments. | Single-page app with hash routing, year-over-year comparisons, employee productivity views, export tools |

## Trying the apps

Every app runs in a browser with made-up demo data, no Domo account needed. From the repository root, start any static web server and open an app's folder:

```
npx serve .            # or: python -m http.server 8000
```

| App | Open |
|---|---|
| Commercialization Analytics Hub | `/commercialization-analytics-hub/` |
| Daily Sales Report | `/daily-sales-report/` |
| Item Explorer Tool | `/item-explorer-tool/` |
| POS Reports | `/pos-reports/Landing/` |
| ETL Showcase | `/etl-showcase/` |
| Replenishment Reports | `/replenishment-reports/Landing/` |
| Toy Tracking Report | `/toy-tracking-report/` |
| Vendor Tracking Report | `/vendor-tracking-report/` |
| Warehouse Reporting & Analytics | `/warehouse-reporting-analytics/` |

The demo engine (`demo/domo-demo.js` in each app) stands in for the Domo data API. It generates a consistent fake company (28 members, their stores, 480 items, 24 suppliers, three years of history plus budget and forecast) and runs each report's own SQL against it in the browser with sql.js (SQLite in WebAssembly). Pages are marked with a "Demo data" badge; all names and numbers are made up.

## SQL samples

Each app that queries with SQL has a `sql/` folder holding the queries its reports send, one `.sql` file per report, formatted for reading:

| App | SQL |
|---|---|
| Commercialization Analytics Hub | [`commercialization-analytics-hub/sql/`](commercialization-analytics-hub/sql/) |
| Daily Sales Report | [`daily-sales-report/sql/`](daily-sales-report/sql/) |
| Item Explorer Tool | [`item-explorer-tool/sql/`](item-explorer-tool/sql/) |
| POS Reports | [`pos-reports/sql/`](pos-reports/sql/) |
| Replenishment Reports | [`replenishment-reports/sql/`](replenishment-reports/sql/) |
| Warehouse Reporting & Analytics | [`warehouse-reporting-analytics/sql/`](warehouse-reporting-analytics/sql/) |

The apps build these queries at run time from the filters a user picks. The files show them with sample filter values filled in. Toy Tracking and Vendor Tracking use the Domo Data API rather than SQL, and the ETL Showcase pipelines are built in Domo's visual Magic ETL editor.

## Skills shown

- **Front end:** vanilla JavaScript (ES5/ES2015+), HTML5, responsive CSS, hand-built SVG charts, D3 and TopoJSON maps, Leaflet maps, accessibility (ARIA roles, keyboard support)
- **Data:** SQL written for the Domo SQL API (window-style period comparisons, CASE pivots, scaffolds for gap analysis), Domo Data API filtering and paging, client-side caching
- **Data pipelines (ETL):** Domo Magic ETL dataflows with split filters, parallel group-bys, appends and joins; verified-record filtering, null handling and name standardization; precalculated time windows and benchmarks
- **BI practice:** KPI design (TY vs LY, YTD, rolling 12/52 weeks, budget and forecast pacing), drill-downs, Excel exports built for business users, user guides and usage analytics
- **Delivery:** Domo App Framework (`ryuu.js`, AppDB collections)

## Repository layout

Each folder is a self-contained Domo app (or a set of them) with a `demo/` folder for demo mode, a `sql/` folder of report queries where the app uses SQL, and a README describing its reports and structure. Third-party libraries (D3, TopoJSON, Leaflet, `ryuu.js`) load from public CDNs; a few are vendored next to the app that uses them.

## License

Copyright (c) 2026 the owner of this repository. All rights reserved. The code is shared for viewing and evaluation only; see [LICENSE](LICENSE).
