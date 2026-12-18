# Vendor Tracking Report

Tracks one vendor's purchase orders through their shipping milestones for every member, and measures on-time performance against requested ship dates.

> Anonymized portfolio copy. Vendor, member and company names are placeholders; dataset mappings are removed; no data is included.

## Features

- **Condensed and Full views** of order lines: member and distributor PO numbers, item, style / color / size, ordered vs shipped quantity, requested ship date, milestone, pallet label and delivery location.
- **Searchable multi-select filters** (parent member, PO numbers, part numbers, milestone) shown as removable chips.
- **On-time %**, overall and by member.
- **Export** of the filtered rows, and a "data last updated" stamp.

## How it works

The dataset has 400k+ rows, too many to load in a browser. Filtering, sorting and paging all run in Domo through the Data API's query parameters (`fields`, `filter`, `orderby`, `groupby`, `limit`, `offset`), so only the visible page of rows is fetched. Filter strings are kept under URL length limits, and blank values are handled explicitly.

## Tech

Vanilla JavaScript, HTML and CSS · Domo App Framework (`ryuu.js`) · Domo Data API query syntax.

## Running it

**Demo mode (no Domo needed).** Outside Domo, the app answers its own data requests with made-up data, so every page shows numbers. Purchase orders and their milestones are generated for one placeholder vendor. Serve the repository root with any static web server and open the app:

```
npx serve .            # or: python -m http.server 8000
```

Then open `http://localhost:8000/vendor-tracking-report/` (use the port your server prints). Opening the HTML file directly from disk will not work, because the demo engine loads a WebAssembly file.

How it works: [`demo/domo-demo.js`](demo/domo-demo.js) stands in for the Domo data calls. It builds a fake company (members, stores, items, suppliers) and runs each report's own SQL against it in the browser with [sql.js](https://github.com/sql-js/sql.js) (SQLite compiled to WebAssembly). A "Demo data" badge marks every page. Inside Domo the demo files switch themselves off; add `?demo=0` to the URL to turn them off anywhere.

**In Domo.** The Domo publishing files (`manifest.json` and publish scripts) are not included in this repository, only the code that runs the reports.
