# Daily Sales Report

A one-page, newspaper-style daily sales briefing for leadership: where the month and year stand against budget and forecast, how fast sales are pacing per business day, and the operational numbers behind them.

> Anonymized portfolio copy. Company names are placeholders; dataset mappings are removed; no data is included.

## What it shows

- **Month to date and year to date** sales vs budget and forecast, with status chips and percent complete.
- **Pacing by business day:** what the rest of the month needs per business day to reach plan.
- **Daily sales table** grouped by week, plus month and year summaries by business unit.
- **Trend chart** with comparison years, **fill rate**, **inventory value** (from monthly snapshots) and **past-due orders**.
- A business unit filter, and layouts for desktop, phone and email.
- **Print and PDF export** that keeps the paper layout and page breaks.

## How it works

Queries are aggregated in Domo with SQL (grouped by day and category), so the browser receives one row per day and category instead of every invoice line. Business-day counts, pacing and period math run in the browser (`app.js`).

## Tech

Vanilla JavaScript, HTML and CSS · SVG charts · Domo App Framework (`ryuu.js`) · Domo SQL API.

## Files

```
index.html     page layout and styles
app.js         queries, calculations, rendering, print / PDF export
```

## Running it

**Demo mode (no Domo needed).** Outside Domo, the app answers its own data requests with made-up data, so every page shows numbers. Sales, budget, pacing, fill rate and past-due orders are all generated, with the report date set to today. Serve the repository root with any static web server and open the app:

```
npx serve .            # or: python -m http.server 8000
```

Then open `http://localhost:8000/daily-sales-report/` (use the port your server prints). Opening the HTML file directly from disk will not work, because the demo engine loads a WebAssembly file.

How it works: [`demo/domo-demo.js`](demo/domo-demo.js) stands in for the Domo data calls. It builds a fake company (members, stores, items, suppliers) and runs each report's own SQL against it in the browser with [sql.js](https://github.com/sql-js/sql.js) (SQLite compiled to WebAssembly). A "Demo data" badge marks every page. Inside Domo the demo files switch themselves off; add `?demo=0` to the URL to turn them off anywhere.

**In Domo.** The Domo publishing files (`manifest.json` and publish scripts) are not included in this repository, only the code that runs the reports.
