# Toy Tracking Report

Tracks a seasonal toy program's orders from vendor to member: one tab lists every order line with filters, the other maps the same filtered orders by destination state.

> Anonymized portfolio copy. Company names are placeholders; dataset mappings are removed; no data is included.

## Features

- **Table tab:** every column of the dataset, with dropdown filters for Parent Member Name, Member PO Number and Vendor Part Number.
- **Map tab:** a US state map of the filtered rows (TopoJSON), shaded by quantity, with status and date breakdowns.
- **Schema-tolerant:** columns are read from the data itself, and the map finds location, status, date and quantity columns by name, then says which ones it used. New or renamed columns don't break the app.
- Playful toy-icon theme (sprite sheet in `toys.jpg`) and a "data last updated" stamp.

## Tech

Vanilla JavaScript, HTML and CSS · SVG map from `states-10m.json` (TopoJSON) · Domo App Framework (`ryuu.js`) and Data API.

## Running it

**Demo mode (no Domo needed).** Outside Domo, the app answers its own data requests with made-up data, so every page shows numbers. Toy orders, shipments and the state map are generated. Serve the repository root with any static web server and open the app:

```
npx serve .            # or: python -m http.server 8000
```

Then open `http://localhost:8000/toy-tracking-report/` (use the port your server prints). Opening the HTML file directly from disk will not work, because the demo engine loads a WebAssembly file.

How it works: [`demo/domo-demo.js`](demo/domo-demo.js) stands in for the Domo data calls. It builds a fake company (members, stores, items, suppliers) and runs each report's own SQL against it in the browser with [sql.js](https://github.com/sql-js/sql.js) (SQLite compiled to WebAssembly). A "Demo data" badge marks every page. Inside Domo the demo files switch themselves off; add `?demo=0` to the URL to turn them off anywhere.

**In Domo.** The Domo publishing files (`manifest.json` and publish scripts) are not included in this repository, only the code that runs the reports.
