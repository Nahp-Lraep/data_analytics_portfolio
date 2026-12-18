# Replenishment Reports

Thirteen replenishment and supply-planning reports in one Domo app: forecast vs sales, member recap, purchase order ladder and log, sales and inventory, sales order log and review, item status and transition-SKU exceptions, fill rate, new program launches, direct vs warehouse forecast accuracy, and a calculated forecast export. The landing page includes **"Ask the data"**, a rules-based assistant that turns plain-English questions into SQL without any AI service.

> Anonymized portfolio copy. Company, member and supplier names are placeholders (*ABC Distributing*, *Member A*, *Supplier B*); app IDs are fake, dataset mappings are removed; no data is included.

**Tech:** vanilla JavaScript, HTML and CSS · Domo App Framework (`ryuu.js`, loaded from unpkg) · Domo SQL API · IndexedDB query cache · in-browser `.xlsx` writer.

---

## Developer notes

Custom Domo app (Domo App Framework) for ABC Distributing. The landing page and every report are **one Domo app**, in `Landing/`. Reports open inside the app, and their home button comes back to the landing page.

## Layout

```
replenishment-reports/
  README.md
  Landing/                     <- the Domo app (the only one)
    index.html, app.js, app.css   <- the landing page
    reports.js                 <- the list of reports (cards, search, category chips)
    assets/                    <- shared by the landing page and every report (one copy)
      logo.png, logo-mark.png  <- ABC logos
      abc-fast.js              <- shared load speed-ups (saved column names, query result cache)
      abc-excel.js, abc-excel.css   <- the Excel / CSV export
      abc-assistant.js, abc-assistant.css   <- the "Ask the data" assistant (landing page)
    ForecastvSales/            <- one folder per report: index.html, app.js, app.css
    MemberRecap/
    purchaseorderladder/
    purchaseorderlog/
    SalesInventory/
    SalesOrderLog/
    itemstatusexception/
    TransitionSKUs/
    FillRate/
    NewProgramLaunch/
    DirectWarehouse/
    ABCCalculatedForecast/
    SalesOrderReviewTool/
```

A report folder holds only its own code. It loads the shared files from `../assets/`, so a change in `assets/` reaches every report at once. Nothing needs to be copied or synced.

Every page loads Domo's `ryuu.js` (6.0.11, from unpkg) then `assets/abc-fast.js` before its own `app.js`. In a report, read the dataset's column names with `abcColumns(alias)` (not a `SELECT * ... LIMIT 1` query): they're kept in the browser for a day, checked again in the background, and the page reloads once if they changed. `abcSql(alias, sql)` runs a query with a 30-minute result cache (memory + IndexedDB). The landing page fetches every dataset's column names in the background, so the first report opened starts faster.

## Landing page

Below the header, the Reports row holds the title and the search bar. Under it, every report from `Landing/reports.js` shows as a card in one grid; the search and the category chips narrow it. Each entry's `url` is the report's page in this app, `'Folder/index.html'`. Clicking a card opens the report in place of the landing page (keeping Domo's session details in the address), and the report's home button goes back to `../index.html`. `comingSoon: true` shows a "Coming soon" placeholder row.

The left panel lists each viewer's **Recently Opened** reports, saved in their own browser and keyed by the report's `folder`, so keep `folder` unique and unchanged for each report.

## Data Assistant ("Ask the data")

The red **Ask the data** button at the top of the landing page (in the header, next to the Today card) opens a chat panel for plain-English questions such as "top 10 suppliers by sales last 12 months", "forecast accuracy by program", "open POs for item 123456" or "how is Available On Hand calculated?".

It does **not** use Domo AI or any other AI service, so it costs nothing extra. `assets/abc-assistant.js` reads the question with fixed rules in the browser, writes a SQL query and runs it with `abcSql` against the datasets above, the same way the reports query their data. Viewers only see the data their own Domo access allows.

- **Measures:** sales units and dollars, forecast units, forecast accuracy, on hand, available, weeks of supply, open sales orders, open POs, purchase and sales order fill rate, item status exceptions, transition SKUs, and member and item counts. Each uses the same formula as its report; the definitions are in `METRICS` in the file.
- **Filters:** any member, supplier, program, business unit, brand, planner, forecaster, replenishment status or order class name typed in the question (matched to the values in `crossfunctional`), and ABC Item IDs.
- **Grouping and periods:** "by supplier", "top 10 members", "by month"; "last month", "last 6 months", "YTD", "Q3 2026", "March to June" and so on. Follow-ups such as "what about last year?" or "by program instead" build on the last question.
- **Checking an answer:** every answer shows what it measured and for which period and filters, with a **How this was worked out** section holding the definition and the exact SQL, a **Download CSV** button and a link to the matching report.

It only answers what those rules cover. Anything else gets the matching reports and example questions instead. To test from the browser console, run `abcAssistant.plan('question')` to see how a question was read, or `abcAssistant.run('question')` to see the answer and its SQL.

## Running the demo

**Demo mode (no Domo needed).** Outside Domo, the app answers its own data requests with made-up data, so every page shows numbers. Forecasts, purchase orders, sales orders and item statuses are all generated and consistent with each other. Serve the repository root with any static web server and open the app:

```
npx serve .            # or: python -m http.server 8000
```

Then open `http://localhost:8000/replenishment-reports/Landing/` (use the port your server prints). Opening the HTML file directly from disk will not work, because the demo engine loads a WebAssembly file.

How it works: [`demo/domo-demo.js`](Landing/demo/domo-demo.js) stands in for the Domo data calls. It builds a fake company (members, stores, items, suppliers) and runs each report's own SQL against it in the browser with [sql.js](https://github.com/sql-js/sql.js) (SQLite compiled to WebAssembly). A "Demo data" badge marks every page. Inside Domo the demo files switch themselves off; add `?demo=0` to the URL to turn them off anywhere.

**In Domo.** The Domo publishing files (`manifest.json` and publish scripts) are not included in this repository, only the code that runs the reports.

## Datasets

In production, every dataset is mapped in the Domo app settings (not included here). Each alias below is used by name in the reports' `app.js`:

| Alias | Used by |
|---|---|
| `crossfunctional` | Forecast vs Sales, Member Recap, Sales & Inventory, New Program Launch, Direct/Warehouse |
| `salesorders` | Sales Order Log, Fill Rate |
| `purchaseordersprod` | Purchase Order Log, Fill Rate |
| `forecastaccuracy` | Direct/Warehouse |
| `poladder` | Purchase Order Ladder |
| `inventoryexceptions` | Item Status Exception |
| `itemtransitions` | Transition SKUs |
| `ABCCalculatedForecastINT` | ABC Calculated Forecast |
| `SalesOrderReviewTool` | Sales Order Review Tool |

An alias can only point at one dataset, so a new report that needs a dataset already listed uses the existing alias.

## Export (Excel or CSV)

Every report's **Export** button (under Reset filters) opens the export box: pick the columns (and the table, in reports with tabs), then the file type, **Excel** (the default) or **CSV**. The Excel file is built in the browser by `assets/abc-excel.js` (no outside libraries): an Excel Table with filters on every column, real number/date values, the filters above the table, and an **About** sheet. Fill Rate and Direct/Warehouse also get a **Summary** sheet with charts.

## Adding a report

1. Copy an existing report folder inside `Landing/` (for example `Landing/ForecastvSales`) to a new name, for example `Landing/InventoryAging`.
2. Change its `index.html` title.
3. Map any new dataset in Domo and use its alias in the report's `app.js`.
4. Add an entry to `Landing/reports.js` with `url: 'InventoryAging/index.html'` and `folder: 'InventoryAging'`.
5. Publish with the Domo CLI (`domo publish` inside `Landing/`).
