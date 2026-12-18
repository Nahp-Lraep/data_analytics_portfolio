# Commercialization Analytics Hub

A single Domo app that gives the commercialization team one place to find and open about 37 reports on sales, margin, forecast, budget, supplier performance and surplus inventory.

> Anonymized portfolio copy. Company, member, supplier, brand and people names are placeholders; dataset mappings are removed; no data is included.

## What it does

- **Report catalog.** Every report is a tile with an emblem, four "what you can do with it" bullets and a "last updated" time read from its datasets. Search, category chips and a Recently Viewed list help people find what they need.
- **In-app reports.** Many reports render inside the hub: YTD vs prior years, power rankings, sales by channel, rolling 52 weeks, month-to-month by business unit, budget vs actual, supplier compliance and scorecards, forecast, fill rate and more.
- **Sub-apps** for larger workflows:
  - `SalesInventory/` – sales and inventory by item, with Excel export
  - `Seasonality/` – monthly and quarterly seasonality by business unit and program
  - `Surplus/` – four surplus and dead-stock reports (recap, sales history, mixed-lot recap, current-year tracker)
  - `itemdetails/` – item lookup
  - `purchaseorderlog/` – purchase order log
- **Excel export without libraries.** `abc-excel.js` writes real `.xlsx` files in the browser: Excel tables with filters, typed numbers and dates, the active filters above the table, an About sheet and native Excel charts.
- **Year-end page** (`eoy.*`), an illustrated **user guide** (`guide.*`) and a **usage activity log** (`activity*`) that records report opens and exports to a Domo collection.

## Tech

Vanilla JavaScript, HTML and CSS · Domo App Framework (`ryuu.js`) · Domo SQL API and Data API · Domo AppDB collections for the activity log.

## Structure

```
commercialization-analytics-hub/
  index.html, app.js, app.css   hub: catalog, search, in-app report views
  abc-excel.js                  shared .xlsx writer
  activity-log.js, activity.*   usage log and its viewer
  eoy.*, guide.*                year-end page, user guide
  dataset-updated.js            "last updated" times per dataset
  SalesInventory/ Seasonality/ Surplus/ itemdetails/ purchaseorderlog/
```

## Running it

**Demo mode (no Domo needed).** Outside Domo, the app answers its own data requests with made-up data, so every page shows numbers. Every report in the hub reads from the same made-up data set, so drill-downs and totals line up across reports. Serve the repository root with any static web server and open the app:

```
npx serve .            # or: python -m http.server 8000
```

Then open `http://localhost:8000/commercialization-analytics-hub/` (use the port your server prints). Opening the HTML file directly from disk will not work, because the demo engine loads a WebAssembly file.

How it works: [`demo/domo-demo.js`](demo/domo-demo.js) stands in for the Domo data calls. It builds a fake company (members, stores, items, suppliers) and runs each report's own SQL against it in the browser with [sql.js](https://github.com/sql-js/sql.js) (SQLite compiled to WebAssembly). A "Demo data" badge marks every page. Inside Domo the demo files switch themselves off; add `?demo=0` to the URL to turn them off anywhere.

**In Domo.** The Domo publishing files (`manifest.json` and publish scripts) are not included in this repository, only the code that runs the reports.
