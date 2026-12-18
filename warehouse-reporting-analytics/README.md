# Warehouse Reporting & Analytics

About 30 warehouse operations reports in one Domo app: picking productivity, receiving, order timeliness, inbound schedules and inventory exceptions, for warehouse managers and operations leadership.

> Anonymized portfolio copy. Company names are placeholders; dataset mappings are removed; no data is included.

## Reports

- **Picking:** pick work quantity and % breakdowns by month, weekly picking volume, cases picked, picks vs lines, unit ID picking volume, picks year over year (inbound and outbound), picks per license plate.
- **People:** employee pick results by day and month, with export.
- **Orders:** late order tracking and on-time tracking by member ship date.
- **Inbound:** domestic inbound estimated schedule, upcoming warehouse receipts and line status, cases received by supplier.
- **Inventory:** warehouse inventory, inventory adjustments (last 30 days), warehouse exception locations.

## How it's built

- One page with **hash routing** (`report-common.js`): each report script registers itself, and the landing page shows tiles with "updated" times.
- Each report is its own module (`pick-data.js`, `late-orders.js`, `warehouse-inventory.js`, ...) with shared table, export and scroll tools (`report-tools.js`, `table-source.js`, `top-scroll.js`).
- Heavy datasets are filtered and grouped server-side (SQL and Data API group-bys) before they reach the browser.
- A usage **activity log** (`activity.js`, `activity.html`).

## Tech

Vanilla JavaScript, HTML and CSS · Domo App Framework (`ryuu.js`) · Domo SQL API, Data API and AppDB collections.

## Running it

**Demo mode (no Domo needed).** Outside Domo, the app answers its own data requests with made-up data, so every page shows numbers. Picks, receiving, orders, inbound schedules and inventory adjustments are all generated. Serve the repository root with any static web server and open the app:

```
npx serve .            # or: python -m http.server 8000
```

Then open `http://localhost:8000/warehouse-reporting-analytics/` (use the port your server prints). Opening the HTML file directly from disk will not work, because the demo engine loads a WebAssembly file.

How it works: [`demo/domo-demo.js`](demo/domo-demo.js) stands in for the Domo data calls. It builds a fake company (members, stores, items, suppliers) and runs each report's own SQL against it in the browser with [sql.js](https://github.com/sql-js/sql.js) (SQLite compiled to WebAssembly). A "Demo data" badge marks every page. Inside Domo the demo files switch themselves off; add `?demo=0` to the URL to turn them off anywhere.

**In Domo.** The Domo publishing files (`manifest.json` and publish scripts) are not included in this repository, only the code that runs the reports.
