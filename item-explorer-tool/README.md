# Item Explorer Tool

Answers a common customer-service question: *"Which stores near me carry this item?"* Search by UPC, item ID, supplier part number or description, then see every member store that sold the item, ranked by distance from the caller and shown on a map.

> Anonymized portfolio copy. Company names are placeholders; dataset mappings are removed; no data is included.

## Features

- **Flexible item search:** UPC, distributor item ID, supplier part number (separators ignored, so `352100` finds `35-2100-T24`) or description.
- **Distance ranking:** enter a ZIP code or city and state; stores are geocoded and sorted by distance.
- **Map** with street, satellite and detailed basemaps (Leaflet), color-coded by how recently each store sold the item (30 / 90 days / older).
- **Category manager contact** for the item, with a drafted Teams message to copy and paste (Domo's sandboxed frame blocks opening Teams directly).
- Only the ZIP or city is sent to the geocoding service; no item or customer data leaves Domo.

## How it works

The transactions dataset is large, so every query is aggregated server-side (`GROUP BY` store with `MAX(transactionDate)`) and filtered to a single item. The browser only receives one row per store.

## Tech

Vanilla JavaScript, HTML and CSS · Leaflet 1.9 · Esri basemap tiles · Zippopotam.us geocoding · Domo App Framework (`ryuu.js`) and SQL API.

## Running it

**Demo mode (no Domo needed).** Outside Domo, the app answers its own data requests with made-up data, so every page shows numbers. Search any item number shown in the demo (for example `200100`) and enter a ZIP or state to rank the stores that sold it. Serve the repository root with any static web server and open the app:

```
npx serve .            # or: python -m http.server 8000
```

Then open `http://localhost:8000/item-explorer-tool/` (use the port your server prints). Opening the HTML file directly from disk will not work, because the demo engine loads a WebAssembly file.

How it works: [`demo/domo-demo.js`](demo/domo-demo.js) stands in for the Domo data calls. It builds a fake company (members, stores, items, suppliers) and runs each report's own SQL against it in the browser with [sql.js](https://github.com/sql-js/sql.js) (SQLite compiled to WebAssembly). A "Demo data" badge marks every page. Inside Domo the demo files switch themselves off; add `?demo=0` to the URL to turn them off anywhere.

**In Domo.** The Domo publishing files (`manifest.json` and publish scripts) are not included in this repository, only the code that runs the reports.
