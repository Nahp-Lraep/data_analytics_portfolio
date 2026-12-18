# POS Reports

Point-of-sale analytics for a distributor's member retailers: a landing page and 15 reports on store sales, item pricing and cost, purchase gaps, sales trends and regional performance. Built as one Domo app with each report in its own folder.

> Anonymized portfolio copy. Member, supplier, brand and people names are placeholders (*Member A*, *PartnerCo*, ...); dataset mappings are removed; no data is included.

## Reports

| Report | Purpose |
|---|---|
| Member Performance | Member store sales, store averages and comp-store growth |
| PartnerCo Item Sales %, Sales Trend, Sales Gaps | Share, trend and gaps for the distributor's own item line |
| UPC Sales & Units by Member, UPC Sales vs Last Year | Item-level sales by member, this year vs last |
| POS Sales Trend | Daily / weekly / monthly POS trend with comparison periods |
| Drilldown Report | Configurable drill path (business unit > program > item > store) |
| Category Overview | Dashboard: TY vs LY, business unit and program growth, daily gains and drops, region map, top-10 leaderboards, member mix |
| Program One-Pagers (Trade Show, DIY) | Printable one-page summaries per program and brand, with custom banners and themes |
| Member Purchase Gaps | Items members sell in store but don't buy through the distributor |
| Item Retail, Item Cost | Retail price and landed cost by item across members |
| Region Map | Store footprint by region with live weather hazard overlays |

## Highlights

- **Hand-built SVG charts** (line, bar, donut, leaderboards, drill-downs) with tooltips, keyboard support and phone layouts.
- **Region Map** in D3 + TopoJSON, overlaying National Weather Service alerts, SPC storm outlooks, NHC tropical systems and USGS earthquakes on member store locations.
- **Recent and Saved filters** shared across reports, a **guided tour** and a searchable **User Guide** with glossary and FAQ.
- **Usage analytics** (`Landing/activity.html`): who opened what, time on report, exports and searches, live "active now" view, built on a Domo collection.
- **Excel / CSV export** on every report, and a confidentiality notice on open.

## Tech

Vanilla JavaScript, HTML and CSS · SVG · D3 v7 and TopoJSON · Domo App Framework (`ryuu.js`) · Domo SQL API, Data API and AppDB collections · public NOAA / NWS / USGS feeds for the map.

## Structure

```
pos-reports/Landing/
  index.html, app.js, app.css      landing page: report library, filters, hero
  tutorial.js, tour.js, scrollfx.js user guide, guided tour, scroll effects
  activity.html, assets/activity.js usage analytics page and logger
  assets/                          shared logo, export, load bar, view mode, member short names
  <Report>/                        one folder per report (index.html, app.js, table.js or chart.js, app.css)
```

## Running it

**Demo mode (no Domo needed).** Outside Domo, the app answers its own data requests with made-up data, so every page shows numbers. All 15 reports run on generated point-of-sale data for a set of placeholder members and stores. Serve the repository root with any static web server and open the app:

```
npx serve .            # or: python -m http.server 8000
```

Then open `http://localhost:8000/pos-reports/Landing/` (use the port your server prints). Opening the HTML file directly from disk will not work, because the demo engine loads a WebAssembly file.

How it works: [`demo/domo-demo.js`](Landing/demo/domo-demo.js) stands in for the Domo data calls. It builds a fake company (members, stores, items, suppliers) and runs each report's own SQL against it in the browser with [sql.js](https://github.com/sql-js/sql.js) (SQLite compiled to WebAssembly). A "Demo data" badge marks every page. Inside Domo the demo files switch themselves off; add `?demo=0` to the URL to turn them off anywhere.

**In Domo.** The Domo publishing files (`manifest.json` and publish scripts) are not included in this repository, only the code that runs the reports.
