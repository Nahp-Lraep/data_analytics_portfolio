(function () {
  'use strict';

  var ICON = {
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>',
    chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.3L12 17.1l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
    filter: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4-2v-4z"/></svg>',
    table: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/></svg>',
    down2: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>',
    eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    keyb: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg>',
    doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
  };
  function e(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function strong(s) { return e(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); }
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  var BOOK = '<span class="emblem emblem--card"><svg viewBox="0 0 64 64" aria-hidden="true" class="emblem__art">' +
    '<path d="M6 16c8-3 17-3 26 3v34c-9-6-18-6-26-3z" fill="#c3e3eb" stroke="#14284b" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M58 16c-8-3-17-3-26 3v34c9-6 18-6 26-3z" fill="#ffffff" stroke="#14284b" stroke-width="2" stroke-linejoin="round"/>' +
    '<path class="gtile__page" d="M32 19c6-4 13-5 20-4v31c-7-1-14 0-20 4z" fill="#e31e24" opacity=".9"/>' +
    '<path d="M12 24c5-1 10-1 15 2M12 31c5-1 10-1 15 2M12 38c5-1 10-1 15 2" stroke="#14284b" stroke-width="2" stroke-linecap="round" fill="none"/>' +
    '</svg></span>';
  window.guideTileHTML = function () {
    return '<article class="card card--guide" tabindex="0" data-guide="1" aria-labelledby="card-title-guide">' +
      '<div class="card__band">' +
        '<span class="gtile__spark"></span><span class="gtile__spark"></span><span class="gtile__spark"></span><span class="gtile__spark"></span>' +
        '<span class="gtile__start"><i></i>Start here</span>' +
        '<span class="gtile__q" aria-hidden="true">?</span>' + BOOK +
      '</div>' +
      '<div class="card__body">' +
        '<h2 class="card__title" id="card-title-guide">User Guide</h2>' +
        '<p class="card__summary">New here, or need a refresher? A friendly tour of everything these reports can do.</p>' +
        '<ul class="points">' +
          '<li data-n="1"><strong>Find and open</strong> the report you need.</li>' +
          '<li data-n="2"><strong>Filter, sort</strong> and read the tables and charts.</li>' +
          '<li data-n="3"><strong>Export</strong> to Excel, CSV or PowerPoint.</li>' +
        '</ul>' +
      '</div>' +
      '<div class="card__foot"><span class="gtile__time">About 5 minutes</span>' +
        '<span class="gtile__kbd">Press <kbd>?</kbd></span><span class="card__open" aria-hidden="true">' + ICON.arrow + '</span></div>' +
    '</article>';
  };

  function tip(icon, html) { return '<li class="gd-rv"><i>' + ICON[icon] + '</i>' + html + '</li>'; }
  function sec(id, n, title, intro, body) {
    return '<section class="gd__sec gd-rv" id="gd-' + id + '" aria-labelledby="gd-' + id + '-h">' +
      '<div class="gd__sechead"><span class="gd__num">' + n + '</span><h2 id="gd-' + id + '-h">' + title + '</h2></div>' +
      (intro ? '<p class="gd__intro">' + intro + '</p>' : '') + body + '</section>';
  }
  function demo(cap, inner) { return '<div class="gd-demo" aria-hidden="true">' + inner + '<span class="gd-demo__cap">' + cap + '</span></div>'; }

  var SECTIONS = [
    { id: 'find', label: 'Find a report' },
    { id: 'tiles', label: 'Read a tile' },
    { id: 'keys', label: 'Keyboard shortcuts' },
    { id: 'inside', label: 'Inside a report' },
    { id: 'filters', label: 'Filters' },
    { id: 'cards', label: 'KPI cards & charts' },
    { id: 'tables', label: 'Tables' },
    { id: 'export', label: 'Export' },
    { id: 'eoy', label: 'Year-End Report builder' },
    { id: 'surplus', label: 'Surplus Recap & drill tables' },
    { id: 'mobile', label: 'Phones & tablets' },
    { id: 'reports', label: 'The reports' },
    { id: 'faq', label: 'Tips & answers' }
  ];

  function findSection() {
    var d = demo('Search, then sift',
      '<div class="gd-search">' + ICON.search + '<span class="gd-type">forecast</span></div>' +
      '<div class="gd-chips"><span>All</span><span>Pinned</span><span>Sales</span><span>Suppliers</span></div>' +
      '<div class="gd-minis"><div class="gd-mini is-miss"><b></b><span></span><span></span></div>' +
        '<div class="gd-mini"><b></b><mark>Forecast</mark><span></span><span></span></div>' +
        '<div class="gd-mini is-miss"><b></b><span></span><span></span></div></div>');
    return sec('find', 1, 'Find a report', 'Every report lives on the landing page as a tile. Here are the quickest ways to get to the one you need.',
      '<div class="gd__two">' + d + '<ul class="gd__tips">' +
        tip('search', '<strong>Search</strong> by any word on a tile or about the report: its title, its bullets or what it covers. Every word must match. Put a minus in front of a word to leave it out, like <kbd>-supplier</kbd>. Press <kbd>/</kbd> to jump to the search box.') +
        tip('filter', '<strong>Categories</strong> (All, Sales, Suppliers…) narrow the tiles to one area. The number on each chip is how many reports it holds.') +
        tip('star', '<strong>Pin</strong> the reports you use most with the star on a tile, then pick <strong>Pinned</strong> to see only those. Pins are saved in this browser.') +
        tip('eye', '<strong>Recently viewed</strong> (top right) lists the last <strong>3</strong> reports you opened, newest first. Use <strong>Clear</strong> to empty it.') +
        tip('table', 'The two buttons at the end of the white bar switch between a <strong>grid</strong> of tiles and a <strong>list</strong>, one report per line.') +
        tip('doc', 'The red <strong>Build a report</strong> button in the white bar opens the Year-End Report builder (section 9). The white bar stays at the top of the screen as you scroll the tiles.') +
      '</ul></div>' +
      '<div class="gd__callout gd-rv">' + ICON.bulb + '<span>A grayed-out tile says <strong>Not in use</strong>: that report isn\'t set up yet. A red <strong>In progress</strong> badge means it is still being built, so some parts may change.</span></div>');
  }

  function tilesSection() {
    var d = demo('A report tile',
      '<div class="gd-anat">' +
        '<span class="gd-dot" style="left:-8px;top:6px">1</span><span class="gd-dot" style="right:56px;top:-8px">2</span>' +
        '<span class="gd-dot" style="right:-8px;top:44px">3</span><span class="gd-dot" style="left:-8px;top:120px">4</span>' +
        '<span class="gd-dot" style="left:30%;bottom:-8px">5</span><span class="gd-dot" style="right:-8px;bottom:6px">6</span>' +
        '<div class="gd-anat__band"><span class="gd-anat__star">' + ICON.star + '</span><span class="gd-anat__cat">SALES</span><span class="gd-anat__num">05</span></div>' +
        '<div class="gd-anat__body"><div class="gd-anat__title">Distribution</div>' +
          '<ul class="gd-anat__bullets"><li>Compare invoices &amp; margin to LY</li><li>See which members are gaining</li>' +
            '<li>Track supplier &amp; SKU rank moves</li><li>Drill invoices by month &amp; 52 weeks</li></ul></div>' +
        '<div class="gd-anat__foot"><span class="gd-anat__stamp"><small>DATA UPDATED</small><b>11/23/2026</b><em>4:45 AM CST</em></span>' +
          '<span class="gd-anat__btn gd-anat__btn--copy">' + ICON.doc + '</span><span class="gd-anat__btn">' + ICON.arrow + '</span></div>' +
      '</div>');
    var swatch = function (a, b, name) { return '<li><i style="background:linear-gradient(125deg,' + a + ',' + b + ')"></i>' + name + '</li>'; };
    return sec('tiles', 2, 'Read a tile', 'Each tile tells you, in four short lines, what its report helps you do, and how fresh its data is.',
      '<div class="gd__two">' + d + '<ol class="gd-legend">' +
        '<li class="gd-rv"><strong>Star:</strong> pin or unpin the report.</li>' +
        '<li class="gd-rv"><strong>Category</strong> the report belongs to. Each category has its own band color (below).</li>' +
        '<li class="gd-rv"><strong>Number:</strong> press that number on your keyboard to open the report.</li>' +
        '<li class="gd-rv"><strong>Four bullets:</strong> what you can find out or do in the report.</li>' +
        '<li class="gd-rv"><strong>Data updated:</strong> when the report\'s data last refreshed, in Central time (CST or CDT). A report that reads several datasets shows the one that updated most recently; hover over the time to see each dataset\'s own.</li>' +
        '<li class="gd-rv"><strong>Copy and open:</strong> the small copy button copies the report\'s takeaways to paste into an email or chat. Click anywhere else on the tile, or tab to it and press <kbd>Enter</kbd>, to open it.</li>' +
      '</ol></div>' +
      '<div class="gd__callout gd-rv">' + ICON.bulb + '<span><strong>Category colors:</strong></span><ul class="gd-swatches">' +
        swatch('#14284b', '#e31e24', 'Sales') + swatch('#d4ebf1', '#8fc3d1', 'Budget &amp; Forecast') + swatch('#1f5a43', '#378058', 'Suppliers') +
        swatch('#2a2c30', '#5b6066', 'Orders &amp; Fulfillment') + swatch('#0b1830', '#2a4f8a', 'Inventory &amp; Items') + '</ul></div>' +
      '<div class="gd__callout gd-rv">' + ICON.bulb + '<span>The <strong>Surplus Reports</strong> tile works differently: only its four blue buttons are clickable, each going straight to that report.</span></div>');
  }

  function keysSection() {
    var k = function (key, title, text) { return '<div class="gd-key gd-rv"><kbd>' + key + '</kbd><span><strong>' + title + '</strong>' + text + '</span></div>'; };
    return sec('keys', 3, 'Keyboard shortcuts', 'Prefer the keyboard? These work whenever you are not typing in a box.',
      '<div class="gd-keys">' +
        k('1–9', 'Open a report', 'Its tile number. For 10 and up, type both digits quickly.') +
        k('/', 'Search', 'Jump to the search box on the landing page.') +
        k('?', 'This guide', 'Open the User Guide from the landing page.') +
        k('Esc', 'Go back', 'Leave a report and return home, close a box, or close this guide. In a Surplus report it goes back to Surplus Recap.') +
        k('Tab', 'Move around', 'Reach every tile, button and box in order.') +
        k('Enter', 'Open / press', 'Open the tile you are on, or press the button you are on.') +
      '</div>');
  }

  function insideSection() {
    var d = demo('A report page',
      '<div class="gd-page"><div class="gd-page__bar"><i>' + ICON.home + '</i><em>Distribution</em><u>Reset filters</u><u class="is-red">Export</u></div>' +
        '<div class="gd-page__filters"><span></span><span></span><span></span><span></span></div>' +
        '<div class="gd-page__rows"><div class="gd-page__scroll">' +
          '<div class="gd-page__row"><div></div><div></div><div></div></div>' +
          '<div class="gd-page__row is-chart"><div></div></div>' +
          '<div class="gd-page__row is-table"><div></div></div>' +
        '</div></div></div>');
    return sec('inside', 4, 'Inside a report', 'Reports open right here, in the same window. Each one reads top to bottom: filters, then headline cards, charts and detailed tables.',
      '<div class="gd__two">' + d + '<ul class="gd__tips">' +
        tip('home', '<strong>Home</strong> (the house at the top left) is on every report and takes you back to all reports, as does <kbd>Esc</kbd>. The four Surplus reports also have <strong>‹ Surplus Recap</strong> beside it, back to their parent page.') +
        tip('filter', 'The <strong>filter bar</strong> stays under the top bar as you scroll, so you can change filters from anywhere on the page.') +
        tip('check', '<strong>Reset filters</strong> puts every filter back to All in one click.') +
        tip('down2', '<strong>Export</strong> (red, top right) downloads what you see. See section 8.') +
        tip('eye', 'Some reports have <strong>switches</strong> in a row\'s top right, such as <em>Percent Change / Metric Variance</em> or <em>Forecasts to Include</em>. They change the numbers in that row right away.') +
      '</ul></div>');
  }

  function filtersSection() {
    var d = demo('Pick values, then Apply',
      '<div class="gd-flt"><div class="gd-flt__label">Supplier Name</div>' +
        '<div class="gd-flt__btn"><span class="gd-flt__val"><span>All<br>2 selected</span></span>' + ICON.chev + '</div>' +
        '<div class="gd-flt__panel"><div class="gd-flt__find">' + '<b>acme</b></div>' +
          '<div class="gd-flt__acts"><u>Select all</u><u>Clear all</u><u>Apply</u></div>' +
          '<div class="gd-flt__opt"><i></i>Acme Corp</div><div class="gd-flt__opt is-no"><i></i>Acme Feed (closed)</div><div class="gd-flt__opt"><i></i>Acme Tools</div>' +
        '</div></div>');
    return sec('filters', 5, 'Filters', 'Filters decide which data every part of the report uses: cards, charts and tables all follow them.',
      '<div class="gd__two">' + d + '<ul class="gd__tips">' +
        tip('filter', '<strong>Open a dropdown</strong> and tick one or more values. Nothing reloads until you press <strong>Apply</strong> or click away, so picking several is quick.') +
        tip('search', '<strong>Type in the box</strong> at the top of the dropdown to find a value fast. <strong>Select all that contain…</strong> ticks every match at once.') +
        tip('check', '<strong>Linked filters:</strong> pick a Category Manager and the Supplier list shows only that manager\'s suppliers. The other dropdowns follow your picks.') +
        tip('arrow', 'The <strong>×</strong> at the end of the filter bar, or <strong>Reset filters</strong> at the top, clears them all.') +
        tip('clock', '<strong>Distribution\'s date range:</strong> the second red band under its filters (it stays at the top as you scroll). Pick a quick range such as <em>Last quarter</em>, or set From and To and press <strong>Apply</strong>. Cards, charts and the movement and YTD invoice tables then cover those dates, compared with the same dates a year earlier. <strong>Default dates</strong> or <strong>Reset filters</strong> goes back.') +
        tip('down2', 'Your filters <strong>go with your exports</strong>: the file holds only the filtered data and lists the filters used.') +
      '</ul></div>' +
      '<div class="gd__callout gd-rv">' + ICON.bulb + '<span>A dropdown with a very long list shows the first few hundred values. Type a few letters to narrow it down.</span></div>');
  }

  function cardsSection() {
    var d = demo('A headline card and its chart',
      '<div class="gd-kc"><div class="gd-kpi"><small>Invoiced YTD</small><strong>$4,218,560</strong><span>▲ 4.2% vs. last year</span>' +
          '<svg class="gd-gauge" viewBox="0 0 100 56"><path d="M8 52a42 42 0 0 1 84 0" fill="none" stroke="#dbe6ea" stroke-width="9" stroke-linecap="round"/>' +
          '<path class="gd-gauge__fill" d="M8 52a42 42 0 0 1 84 0" fill="none" stroke="#14284b" stroke-width="9" stroke-linecap="round"/></svg></div>' +
        '<div class="gd-chart"><i></i><i></i><i></i><i></i><i></i><i></i><span class="gd-tip"><b>Jun</b><br>2026: $512K<br>2025: $468K</span></div></div>');
    return sec('cards', 6, 'KPI cards & charts', 'The top of most reports gives you the headline numbers and how they compare.',
      '<div class="gd__two">' + d + '<ul class="gd__tips">' +
        tip('check', '<strong>KPI cards</strong> show this year to date next to the same days last year. <span style="color:#14284b;font-weight:700">▲ navy</span> is up, <span style="color:#c8102e;font-weight:700">▼ red</span> is down. The date range is printed on every card.') +
        tip('eye', '<strong>Progress gauges</strong> (like Progress to Forecast) fill toward a target; the 100% mark is the target itself.') +
        tip('arrow', '<strong>Hover over a chart</strong> (or tap it) to see the exact values for that month.') +
        tip('table', 'Charts have a <strong>Show data table</strong> button for the numbers behind the bars, which is handy for copying.') +
      '</ul></div>');
  }

  function tablesSection() {
    var d = demo('Sort, switch, open a row',
      '<div class="gd-tbl"><div class="gd-tbl__top"><span class="gd-tbl__seg"><span>% Change</span><span>Variance</span></span>' +
          '<span class="gd-tbl__tabs"><span>Supplier</span><span>SKU</span><span>Member</span></span></div>' +
        '<div class="gd-tbl__head"><span>Supplier</span><span>Order class</span><span>Variance</span></div>' +
        '<div class="gd-tbl__body">' +
          '<div class="gd-tbl__row r1"><b><i>›</i>Acme Corp</b><span>All</span><span>1,210</span></div>' +
          '<div class="gd-tbl__row r2"><b><i>›</i>Vendor Co</b><span>All</span><span class="neg">-4,825</span></div>' +
          '<div class="gd-tbl__row r3"><b><i>›</i>Western Tools</b><span>All</span><span>2,940</span></div>' +
          '<div class="gd-tbl__row sub"><b>Warehouse</b><span></span><span class="neg">-3,100</span></div>' +
        '</div></div>');
    return sec('tables', 7, 'Tables', 'Tables hold the detail. They all work the same way, so once you know one you know them all.',
      '<div class="gd__two">' + d + '<ul class="gd__tips">' +
        tip('arrow', '<strong>Click a column header</strong> to sort by it; click again to flip the order. The small arrow shows which way it is sorted.') +
        tip('table', '<strong>Tabs</strong> at a row\'s top right switch between related tables, such as Supplier, SKU and Member.') +
        tip('eye', '<strong>Switches</strong> change what the columns show: <em>Percent Change</em> or <em>Metric Variance</em>, <em>View by</em>, <em>Show</em>, and more.') +
        tip('chev', '<strong>Arrows beside a name</strong> open its detail rows, such as Direct and Warehouse, right under it.') +
        tip('check', 'Long tables show 200 rows at first. Use <strong>Show more</strong> or <strong>Show all</strong> under the table. Exports always include every row.') +
        tip('filter', 'Some tables start <strong>hidden</strong> so the report opens faster: Distribution\'s Invoice Details (click the table name; your choice is remembered in this browser), and Business Unit Month-to-Month\'s item and member tables (use <strong>Show table</strong>).') +
        tip('table', 'In the Executive Report\'s <strong>Business Unit Sales vs Budget</strong> tables, the <strong>Item</strong> level has no budget columns (Budget $, Sales vs Bud %, Margin % Budget, Margin $ Budget, Margin $ vs Bud), because budgets aren\'t set by item. Business Unit, Program Name and Parent Member Name still show them.') +
        tip('search', 'In the Surplus tables, a <strong>program with 0 in every column</strong> is left out. It comes back as soon as any of its numbers isn\'t 0.') +
        tip('keyb', 'Scroll sideways in wide tables: the first columns stay pinned so you never lose your place. Negative numbers show in <span style="color:#c8102e;font-weight:700">red</span>.') +
      '</ul></div>');
  }

  function exportSection() {
    var d = demo('Pick, choose a format, download',
      '<div class="gd-xp"><div class="gd-xp__head">Export</div><div class="gd-xp__body">' +
        '<div class="gd-xp__note"><b>Your filters go with the export</b> · Business Unit: Farm</div>' +
        '<div class="gd-xp__fmts"><span>Excel</span><span>CSV</span><span>PowerPoint</span></div>' +
        '<div class="gd-xp__item k"><i></i>Invoiced YTD<em>KPI card</em></div>' +
        '<div class="gd-xp__item c"><i></i>Invoices by Month<em>Chart</em></div>' +
        '<div class="gd-xp__item t"><i></i>Supplier Movement<em>Table</em></div>' +
      '</div><div class="gd-xp__foot"><span>Download</span></div></div><span class="gd-file"></span>');
    var card = function (bg, tag, title, text) {
      return '<div class="gd-fmtcard gd-rv"><h3><i style="background:' + bg + '">' + tag + '</i>' + title + '</h3><p>' + text + '</p></div>';
    };
    return sec('export', 8, 'Export', 'Press the red <strong>Export</strong> button at the top of any report to take its data with you.',
      '<div class="gd__two">' + d + '<ul class="gd__tips">' +
        tip('check', '<strong>Pick what you want:</strong> every table, chart and KPI card is listed by row. Tick the ones you need.') +
        tip('table', '<strong>Choose columns:</strong> open <strong>Columns</strong> on any table to leave out the ones you don\'t need.') +
        tip('filter', '<strong>Your filters come along.</strong> The box shows which filters are on, and the file holds only that data.') +
        tip('eye', 'Something grayed out? It hasn\'t loaded yet. The box says why, such as a hidden table or a view you haven\'t opened. Show it on the page, then export again. (Business Unit Month-to-Month\'s item and member tables export while they are shown.)') +
        tip('doc', 'On <strong>Surplus Recap</strong>, Export can also give you <strong>every item</strong> under your current drill, or the <strong>complete surplus dataset</strong> (every row and column, no filters). That one starts unticked because it can be large.') +
      '</ul></div>' +
      '<div class="gd-fmtcards">' +
        card('#1d7a46', 'XLSX', 'Excel', 'One tab per item, named in full words. <strong>Every column has a filter button</strong>, on every table, summary tables included. Columns are sized to their contents, long text wraps instead of being cut off, the header row stays in view, and charts are real Excel charts. Your filters are listed at the top of each tab and on the About tab.') +
        card('#5b6066', 'CSV', 'CSV', 'Plain values for other tools. One item gives one file; several come together in a .zip, one file each.') +
        card('#c43e1c', 'PPTX', 'PowerPoint', 'Charts and KPI cards as ready-to-present slides. The charts are real PowerPoint charts you can edit, and every slide notes the filters.') +
      '</div>');
  }

  function eoySection() {
    var d = demo('Drag tiles into your report',
      '<div class="gd-eoy"><div class="gd-eoy__tiles">' +
          '<div class="gd-eoy__tile is-added"><i></i>Executive Report</div>' +
          '<div class="gd-eoy__tile is-red is-gone"><i></i>Central Billing</div>' +
          '<div class="gd-eoy__tile is-sky"><i></i>Distribution</div>' +
          '<div class="gd-eoy__tile"><i></i>Forecast</div>' +
        '</div>' +
        '<div class="gd-eoy__doc"><div class="gd-eoy__cover"><small>COVER</small><b>2026 Year-End Report</b></div>' +
          '<div class="gd-eoy__rows"><div class="gd-eoy__row"><em>1</em>Executive Report</div><div class="gd-eoy__gap"></div>' +
            '<div class="gd-eoy__row"><em>2</em>Open Sales Orders</div></div>' +
          '<div class="gd-eoy__build">Build report</div></div>' +
        '<div class="gd-eoy__ghost"><i></i>Central Billing</div></div>');
    return sec('eoy', 9, 'Year-End Report builder', 'The red <strong>Build a report</strong> button (Year-End Report) in the white bar at the top of the landing page opens a drag-and-drop tool. Pick the reports you want and it builds one professional report with <strong>this year next to last year</strong>.',
      '<div class="gd__two">' + d + '<ul class="gd__tips">' +
        tip('arrow', '<strong>Add reports:</strong> drag a tile into <em>Reports in order</em>, or click it, or press <kbd>Enter</kbd> on it. A <strong>quick start</strong> (Leadership overview, Sales &amp; budget, Supplier health, Everything) fills it in one click.') +
        tip('search', '<strong>Find a tile</strong> by its name or by a figure it adds, like <em>margin</em>, or pick a category. Each tile lists the figures it brings.') +
        tip('table', '<strong>Set the order:</strong> drag a report up or down (on a touch screen, by its <strong>⋮⋮</strong> handle). Or select the handle and use the up and down arrow keys. Drag one back onto the tiles to remove it.') +
        tip('check', '<strong>Changed your mind?</strong> After removing, clearing or replacing reports, press <strong>Undo</strong> at the bottom of the screen, or <kbd>Ctrl</kbd>+<kbd>Z</kbd>.') +
        tip('filter', '<strong>Filters:</strong> a report\'s <strong>Filters</strong> button narrows just that report. Reports without filters are company-wide.') +
        tip('star', '<strong>Save as quick start</strong> keeps your own set of reports and filters (up to 8), in this browser.') +
      '</ul></div>' +
      '<div class="gd__two" style="margin-top:16px">' +
        '<ul class="gd__tips">' +
          tip('doc', '<strong>The cover:</strong> type the title, pick the years and add your name. <em>Commentary</em> appears on the summary page.') +
          tip('eye', '<strong>Years:</strong> the current year runs from January 1 to the latest data, compared with the same days last year. A past year is compared whole.') +
        '</ul>' +
        '<ul class="gd__tips">' +
          tip('down2', '<strong>Build report</strong> makes Contents, a one-page Summary and <em>Where to focus</em>, then a page for each report. Then use <strong>Export</strong> (Save as PDF, Print, Download Excel, or Download PowerPoint for ready-to-present slides), or <strong>Copy summary</strong> for an email.') +
          tip('keyb', '<strong>Edit the pages:</strong> select a heading to rename it, use <strong>×</strong> to remove a part, drag its handle to move it, or type in Notes. <strong>Preview</strong> shows the pages as they will print.') +
        '</ul></div>' +
      '<div class="gd__callout gd-rv">' + ICON.bulb + '<span>Your picks, title and saved quick starts stay in this browser, so the builder opens where you left it.</span></div>');
  }

  function surplusSection() {
    var d = demo('Click a card: its own drill table',
      '<div class="gd-sp">' +
        '<div class="gd-sp__total"><small>TOTAL SURPLUS $</small><b>$2,029,221</b><u>See it by business unit ›</u></div>' +
        '<div class="gd-sp__cards"><span class="t">Transitioning $</span><span class="a">Active/Overstock $</span><span class="n">New Discontinued $</span><span class="m is-on">Dead Stock $</span></div>' +
        '<div class="gd-sp__screen"><div class="gd-sp__head">Dead Stock $ by business unit, program and item <i>×</i></div>' +
          '<div class="gd-dr__tbl"><div class="gd-dr__r is-head"><span>Business Unit</span><span class="m">Total Dead Stock $</span></div>' +
            '<div class="gd-dr__r is-total"><span>Total</span><span>$762,922</span></div>' +
            '<div class="gd-dr__r"><u>Farm &amp; Ranch</u><span class="m">$315,484</span></div>' +
            '<div class="gd-dr__r"><u>Automotive</u><span class="m">$161,597</span></div></div></div>' +
      '</div>');
    return sec('surplus', 10, 'Surplus Recap & drill tables', 'The <strong>Surplus Recap</strong> tile opens its own page: the four Surplus reports at the top, then <em>Surplus at a glance</em> with the total, four colored bucket cards and a drill table. The <strong>Surplus Reports</strong> tile beside it goes straight to any one of the four reports.',
      '<div class="gd__two">' + d + '<ul class="gd__tips">' +
        tip('check', '<strong>Total Surplus $</strong> (the navy strip) adds up the four buckets with the table\'s filters, so it matches the table\'s Total row. Click it to jump to the table.') +
        tip('eye', '<strong>Each bucket has its own color</strong> (Transitioning teal, Active/Overstock navy, New Discontinued charcoal, Dead Stock red), and its column in the table uses the same color, so it is easy to match a card to its column.') +
        tip('arrow', '<strong>Click a card</strong> (anywhere on it) to open a screen with only that bucket\'s drill table: its rows and its column, from business unit down to item details. Close it with <strong>×</strong> or <kbd>Esc</kbd>.') +
        tip('table', '<strong>Drill down</strong> by clicking an underlined name; <strong>go back up</strong> with the trail at the table\'s top right or an earlier step in the <em>Level</em> bar. The navy Total row sits at the top; click a header to sort.') +
        tip('search', 'A <strong>program with 0 in every column</strong> isn\'t shown, in this table and in all four Surplus reports. It comes back as soon as it has a value.') +
        tip('down2', '<strong>Reset filters</strong> and <strong>Export</strong> sit at the top right, here and on each Surplus report. Export can include the complete surplus dataset (section 8).') +
      '</ul></div>' +
      '<div class="gd__two" style="margin-top:16px"><ul class="gd__tips">' +
        tip('clock', '<strong>The four report tiles</strong> at the top show when each one\'s data last updated, in Central time.') +
        tip('filter', '<strong>Hodge Podge Recap:</strong> pick the <strong>Inventory Unit</strong>, <strong>Sales Unit</strong> and <strong>Landed Cost</strong> thresholds with the toggles. <strong>Surplus Sales History:</strong> filter by Business Unit, Program and Brand, then use <strong>Jump to</strong>.') +
      '</ul><ul class="gd__tips">' +
        tip('home', 'In a Surplus report, <strong>‹ Surplus Recap</strong> or <kbd>Esc</kbd> goes back to this page; the house button goes to all reports.') +
      '</ul></div>' +
      '<div class="gd__callout gd-rv">' + ICON.bulb + '<span>The table and Total Surplus $ leave out a few business units (blank, Farm &amp; Agriculture, Pet Supplies) and items with no member price, as the original report does. The bucket cards don\'t leave out those business units (only the Dead Stock card skips items with no member price), so the cards can add up to a little more than the table\'s Total.</span></div>');
  }

  function mobileSection() {
    var d = demo('The mobile version',
      '<div class="gd-ph"><div class="gd-ph__bar"></div>' +
        '<div class="gd-ph__note">You\'re on the mobile version, which shows the Executive Report only.</div>' +
        '<div class="gd-ph__tile"><b></b><span>Executive Report</span><i></i><i></i></div>' +
        '<div class="gd-ph__tbl"><span>Business Unit</span><span>Sales $</span><span>Budget $</span></div></div>');
    return sec('mobile', 11, 'Phones & tablets', 'On a phone or tablet the app opens in its <strong>mobile version</strong>, built for a small screen.',
      '<div class="gd__two">' + d + '<ul class="gd__tips">' +
        tip('eye', '<strong>The Executive Report only.</strong> A note at the top says so. For every other report, open the app on a computer.') +
        tip('table', '<strong>Tables:</strong> swipe a table sideways to see every column; the first column stays in place.') +
        tip('check', '<strong>Charts</strong> fit the screen, with months as single letters. Tap a month to see its values, or use <strong>Show data table</strong>.') +
        tip('keyb', '<strong>On a computer</strong>, the <strong>Desktop / Mobile</strong> switch at the top right of the landing page previews the mobile version. It isn\'t shown on phones and tablets.') +
      '</ul></div>');
  }

  function reportsSection() {
    var R = window.REPORTS || [], CAT = window.CATEGORIES || {};
    var cards = R.map(function (r, i) {
      var on = !!(r.view || r.page || r.link);
      var art = typeof window.emblem === 'function' ? window.emblem(r.icon, '') : '';
      return '<article class="gd-rep gd-rv' + (on ? '' : ' is-off') + '">' +
        '<div class="gd-rep__top">' + art + '<div><div class="gd-rep__cat">' + e(CAT[r.category] || '') + ' · ' + (i < 9 ? 'press ' + (i + 1) : 'type ' + (i + 1)) + '</div>' +
          '<h3>' + e(r.title) + (r.status ? ' <span class="card__status">' + e(r.status) + '</span>' : '') + '</h3></div></div>' +
        '<p>' + e(r.summary) + '</p>' +
        (r.bullets && r.bullets.length ? '<ul>' + r.bullets.map(function (b) { return '<li>' + e(b) + '</li>'; }).join('') + '</ul>'
          : r.points && r.points.some(function (p) { return p && p !== 'TBD'; }) ? '<ul>' + r.points.filter(function (p) { return p && p !== 'TBD'; }).map(function (p) { return '<li>' + strong(p) + '</li>'; }).join('') + '</ul>' : '') +
        (on ? '<button type="button" class="gd-rep__open" data-gd-open="' + i + '">Open report ' + ICON.arrow + '</button>' : '<span class="gd-rep__off">Not in use yet</span>') +
      '</article>';
    }).join('');
    return sec('reports', 12, 'The reports', 'Here is every report, what it is for and what you will find inside. Open one straight from here.',
      '<div class="gd-dir">' + cards + '</div>');
  }

  function faqSection() {
    var q = function (question, answer) { return '<details class="gd-rv"><summary>' + question + '</summary><div class="gd__ans">' + answer + '</div></details>'; };
    return sec('faq', 13, 'Tips & answers', '',
      '<div class="gd__faq">' +
        q('A report says "Open this app in Domo to load data."', 'The reports read their data through Domo. Open the app from its Domo page (not a saved file or a preview) and the numbers will load.') +
        q('A card or table says "Could not load"', 'The data source didn\'t answer. Wait a moment and reload the page. If it keeps happening, the details are printed in a box at the top of the report: share a screenshot of it with your report owner.') +
        q('Where did the numbers on the tiles go?', 'Tiles now show four short lines about what each report is for, and when its data last updated, so the landing page opens faster. Open a report for its numbers; the Executive Report has the day\'s headline figures.') +
        q('What does "Data updated" on a tile mean?', 'When the report\'s data last refreshed in Domo, in Central time (CST in winter, CDT in summer). A report that reads several datasets shows the most recent one; hover over the time to see each. <em>Update time unavailable</em> means Domo didn\'t share the time for that dataset.') +
        q('Why doesn\'t a Surplus table\'s Total match the bucket cards?', 'The tables and the Total Surplus $ strip carry filters built in from the original report: a few business units, and items with no member price, are left out. The bucket cards don\'t leave out those business units (only the Dead Stock card skips items with no member price). Both are right for what they measure, and Total Surplus $ always matches the table.') +
        q('A program I expected isn\'t in a Surplus table', 'Programs with 0 in every column are left out of the Surplus tables. As soon as a program has a value in any column, it shows again.') +
        q('Where are the budget columns at the Item level in the Executive Report?', 'Left out on purpose. Budgets aren\'t set by item, so they showed $0 and 0.00% on every item row. At the Item level of all six Business Unit Sales vs Budget tabs (MTD Sales vs MTD Budget, MTD Sales vs Total Budget, Last Month, YTD Sales vs YTD Budget, YTD Sales vs Total Budget and Last Year), Budget $, Sales vs Bud %, Margin % Budget, Margin $ Budget and Margin $ vs Bud are hidden, on screen and in Export. Go up a level (Parent Member Name, Program Name or Business Unit) to see them.') +
        q('Why do I only see the Executive Report on my phone?', 'Phones and tablets get the mobile version, which has the Executive Report only (section 11). Open the app on a computer for every report.') +
        q('Where did my Year-End Report picks go?', 'They are kept in this browser, on this computer. Another browser or computer starts with an empty report. To keep a set, use <strong>Save as quick start</strong>. You can also remove one by mistake and get it back with <strong>Undo</strong> or <kbd>Ctrl</kbd>+<kbd>Z</kbd>, for a few seconds.') +
        q('Why is something grayed out in Export?', 'It hasn\'t loaded yet. For example, a hidden table or a View by choice you haven\'t opened. Show it on the page, then open Export again. Tables are also grayed out for PowerPoint, which takes charts and KPI cards only.') +
        q('Where are my pins, recently viewed list and hidden tables saved?', 'In this browser, on this computer. A different browser or computer starts fresh, and clearing your browser data clears them too. Recently viewed keeps your last 3 reports.') +
        q('How current is the data?', 'Each report reads the latest data each time it opens. The <strong>Data updated</strong> time on its tile says when that data last refreshed. Dates on the KPI cards and in the table notes show the period each number covers.') +
        q('My Excel file\'s tab names look shortened', 'Excel allows 31 characters in a tab name. Longer names are shortened with common abbreviations (YTD, LY, $, BU, Mbr…), never cut in the middle of a word. The full name is at the top of the tab.') +
        q('Why doesn\'t anything move or animate?', 'On purpose: this app keeps motion off for everyone, so pages, tiles and the pictures in this guide hold still. Dragging in the Year-End Report builder still follows your pointer.') +
        q('Something looks wrong or is missing', 'Note the report, the filters you had on and what you expected, then tell your report owner. The Export file is a good way to show exactly what you saw, since it lists the filters.') +
      '</div>');
  }

  function build() {
    var root = document.createElement('div');
    root.className = 'guide';
    root.id = 'guide';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'gdTitle');
    root.innerHTML =
      '<div class="gd__bar"><button type="button" class="gd__back" data-gd="close">' + ICON.back + 'Back to reports</button>' +
        '<span class="gd__brand">User Guide <span>· Commercialization Reports</span></span>' +
        '<span class="gd__barhint">Press <kbd>Esc</kbd> to close</span><span class="gd__progress"></span></div>' +
      '<div class="gd__scroll" tabindex="-1">' +
        '<header class="gd__hero"><span class="gd__glow gd__glow--red"></span><span class="gd__glow gd__glow--sky"></span>' +
          '<div class="gd__heroin"><span class="gd__eyebrow">' + ICON.bulb.replace('<svg', '<svg width="14" height="14"') + ' User Guide</span>' +
            '<h1 id="gdTitle" tabindex="-1">Get the most from your <em>reports</em></h1>' +
            '<p class="gd__lead">Everything you need to find a report, filter it to what matters, read it with confidence and take the data with you, plus the Year-End Report builder, Surplus Recap and the mobile version. Thirteen short sections, most with a picture.</p>' +
            '<div class="gd__steps">' +
              '<div class="gd__step"><strong>Find</strong><span>Search, browse by category or pin your favorites.</span></div>' +
              '<div class="gd__step"><strong>Focus</strong><span>Filter the report, sort tables and switch views.</span></div>' +
              '<div class="gd__step"><strong>Share</strong><span>Export to Excel, CSV or PowerPoint, with your filters.</span></div>' +
            '</div>' +
            '<button type="button" class="gd__go" data-gd-jump="find">Start the tour ' + ICON.down + '</button>' +
          '</div></header>' +
        '<div class="gd__layout">' +
          '<nav class="gd__toc" aria-label="Guide contents"><p>Contents</p>' + SECTIONS.map(function (s, i) {
            return '<a href="#gd-' + s.id + '" data-gd-jump="' + s.id + '"><b>' + (i + 1) + '</b>' + s.label + '</a>';
          }).join('') + '</nav>' +
          '<main class="gd__main">' +
            findSection() + tilesSection() + keysSection() + insideSection() + filtersSection() +
            cardsSection() + tablesSection() + exportSection() + eoySection() + surplusSection() + mobileSection() + reportsSection() + faqSection() +
            '<div class="gd__end gd-rv"><svg class="gd__check" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29"/><path d="M19 33l9 9 17-19"/></svg>' +
              '<h2>You\'re all set</h2><p>You can come back to this guide any time from the first tile on the landing page, or by pressing <kbd>?</kbd>.</p>' +
              '<button type="button" class="gd__go" data-gd="close">' + ICON.back + 'Back to reports</button></div>' +
          '</main>' +
        '</div>' +
      '</div>';
    document.body.appendChild(root);
    wire(root);
    return root;
  }

  var root = null, lastFocus = null, observer = null, demoObserver = null;
  function wire(r) {
    var scroller = r.querySelector('.gd__scroll'), bar = r.querySelector('.gd__progress');
    var links = [].slice.call(r.querySelectorAll('.gd__toc a'));
    r.addEventListener('click', function (ev) {
      var c = ev.target.closest('[data-gd="close"]'), j = ev.target.closest('[data-gd-jump]'), o = ev.target.closest('[data-gd-open]');
      if (c) { closeGuide(); return; }
      if (j) {
        ev.preventDefault();
        var t = r.querySelector('#gd-' + j.getAttribute('data-gd-jump'));
        if (t) { t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); var h = t.querySelector('h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
        return;
      }
      if (o) {
        var i = Number(o.getAttribute('data-gd-open'));
        closeGuide(true);
        if (typeof window.openReport === 'function') window.openReport(i);
      }
    });
    r.addEventListener('keydown', function (ev) {
      ev.stopPropagation();
      if (ev.key === 'Escape') { closeGuide(); return; }
      if (ev.key !== 'Tab') return;
      var f = [].filter.call(r.querySelectorAll('button, a[href], summary, [tabindex="0"]'), function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      if (ev.shiftKey && document.activeElement === f[0]) { ev.preventDefault(); f[f.length - 1].focus(); }
      else if (!ev.shiftKey && document.activeElement === f[f.length - 1]) { ev.preventDefault(); f[0].focus(); }
    });
    var tick = false;
    scroller.addEventListener('scroll', function () {
      if (tick) return;
      tick = true;
      requestAnimationFrame(function () {
        tick = false;
        var max = scroller.scrollHeight - scroller.clientHeight;
        bar.style.width = (max > 0 ? scroller.scrollTop / max * 100 : 0) + '%';
        var cur = null, line = scroller.getBoundingClientRect().top + scroller.clientHeight * 0.3;
        SECTIONS.forEach(function (s) { var el = r.querySelector('#gd-' + s.id); if (el && el.getBoundingClientRect().top <= line) cur = s.id; });
        links.forEach(function (a) { a.classList.toggle('is-on', a.getAttribute('data-gd-jump') === cur); });
      });
    });
  }
  function watch(r) {
    var scroller = r.querySelector('.gd__scroll');
    if (!('IntersectionObserver' in window) || reduce) {
      [].forEach.call(r.querySelectorAll('.gd-rv'), function (x) { x.classList.add('is-in'); });
      [].forEach.call(r.querySelectorAll('.gd-demo'), function (x) { x.classList.add('is-live'); });
      return;
    }
    observer = new IntersectionObserver(function (list) {
      list.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); observer.unobserve(en.target); } });
    }, { root: scroller, threshold: 0.12 });
    [].forEach.call(r.querySelectorAll('.gd-rv'), function (x) { observer.observe(x); });
    demoObserver = new IntersectionObserver(function (list) {
      list.forEach(function (en) { en.target.classList.toggle('is-live', en.isIntersecting); });
    }, { root: scroller, threshold: 0.25 });
    [].forEach.call(r.querySelectorAll('.gd-demo'), function (x) { demoObserver.observe(x); });
  }
  function openGuide() {
    lastFocus = document.activeElement;
    if (root) { if (observer) observer.disconnect(); if (demoObserver) demoObserver.disconnect(); root.remove(); }
    root = build();
    root.hidden = false;
    root.classList.add('is-opening');
    setTimeout(function () { if (root) root.classList.remove('is-opening'); }, 500);
    document.body.classList.add('is-locked');
    watch(root);
    var h = root.querySelector('#gdTitle');
    if (h) h.focus({ preventScroll: true });
    if (window.AppActivity) AppActivity.visit('overlay', 'guide', 'User Guide');
  }
  function closeGuide(toReport) {
    if (!root || root.hidden) return;
    root.hidden = true;
    document.body.classList.remove('is-locked');
    if (window.AppActivity) AppActivity.leave('overlay');
    if (!toReport && lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }
  window.openGuide = openGuide;
  window.closeGuide = closeGuide;
})();
