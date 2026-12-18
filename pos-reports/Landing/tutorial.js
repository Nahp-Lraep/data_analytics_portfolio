

var TUTORIAL_SEEN_KEY = "posreports.tutorialSeen";
var GUIDE_READ_KEY = "posreports.guideRead";
var GUIDE_SIZE_KEY = "posreports.guideTextSize";

var TUT_ICON = {
  filter: '<path d="M3 5h18l-7 8v6l-4-2v-4L3 5z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v4h-4"/>',
  clear: '<path d="M3 5h18l-7 8v6l-4-2v-4L3 5z"/><path d="M16 16l5 5M21 16l-5 5"/>',
  download: '<path d="M12 4v11"/><path d="M7 10l5 5 5-5"/><path d="M5 20h14"/>',
  warn: '<path d="M12 3.5L2.5 20h19L12 3.5z"/><path d="M12 10v4.5"/><path d="M12 17.2v.3"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v3"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/>',
  desk: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  load: '<path d="M12 3v4M12 17v4M4.6 6.6l2.8 2.8M16.6 16.6l2.8 2.8M3 12h4M17 12h4"/>',
  hash: '<path d="M9 4L7 20M17 4l-2 16M4 9h16M3 15h16"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 8.5a4.5 4.5 0 0 1 0 9.5z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  abc: '<path d="M4 18l4-12 4 12M5.5 14h5"/><path d="M14 6h3.5a2.5 2.5 0 0 1 0 5H14zM14 11h4a2.5 2.5 0 0 1 0 5h-4z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7"/><path d="M12 17v.3"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  print: '<path d="M7 9V3.5h10V9"/><rect x="3.5" y="9" width="17" height="8" rx="2"/><path d="M7 14h10v6.5H7z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  play: '<path d="M8 5.5l11 6.5-11 6.5z"/>',
  right: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
  left: '<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>',
  up: '<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  expand: '<path d="M14 4h6v6"/><path d="M20 4l-7 7"/><path d="M10 20H4v-6"/><path d="M4 20l7-7"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'
};

function tutSvg(name, cls) {
  return '<svg class="' + (cls || "tut-ico") + '" viewBox="0 0 24 24" aria-hidden="true">' + TUT_ICON[name] + "</svg>";
}

function tutOpt(label, on, extra) {
  return '<li class="tdemo-opt' + (on ? " is-on" : "") + (extra ? " " + extra : "") + '"><span class="tdemo-box">' +
    (on ? tutSvg("check") : "") + "</span>" + label + "</li>";
}


var GUIDE_WORDS = {
  apply: { word: "Apply", def: "The button you press to say “I’m done choosing, use these choices now.” In a filter list nothing changes until you press Apply." },
  browser: { word: "Browser", def: "The program you use to look at websites, for example Google Chrome, Microsoft Edge or Safari. POS Reports opens in your browser (or in the Domo app on a phone)." },
  button: { word: "Button", def: "A word or picture on the screen that does something when you click or tap it, like “Apply” or “Export”." },
  checkbox: { word: "Tick box", def: "A small square next to a choice. Click it to put a tick ✓ in it (chosen); click again to take the tick away. Also called a checkbox." },
  click: { word: "Click", def: "Press and let go of the left button on your mouse while the pointer (the little arrow) is over something. On a phone or tablet, you tap it with your finger instead." },
  column: { word: "Column", def: "One up-and-down strip of a table, with its name at the top, for example “Member Name” or “POS Sales $”." },
  colfilter: { word: "Column filter", def: "A filter on one column of the table, opened with the small funnel next to the column’s name. It hides rows whose value in that column you didn’t tick." },
  comp: { word: "Comp sales", def: "Short for “comparable” sales: sales from stores that can be fairly compared with last year (generally stores that were open in both periods). “All sales” counts every store. Ask your manager if you need the exact rule used." },
  csv: { word: "CSV file", def: "A simple file of rows and columns that almost any program can open, including Excel. The letters stand for “comma-separated values”." },
  drill: { word: "Drill down", def: "Click a row in the Drilldown Report to see what’s inside it, one level more detailed. It starts as member, then store, business unit, class, subclass and finally items. With Customize your drill order you can change that order, skip levels, or add the extra Supplier and Brand levels." },
  default: { word: "Default", def: "The setting a report starts with before you change anything, for example POS Business Unit = Farm & Ranch." },
  domo: { cap: true, word: "Domo", def: "The website (and phone app) where POS Reports lives. You sign in to Domo, then open POS Reports inside it." },
  download: { word: "Download", def: "Saving a copy of a file from the screen onto your computer or phone. Downloaded files usually go to your Downloads folder." },
  downloads: { cap: true, word: "Downloads folder", def: "The folder where your computer keeps files you download. On a Windows computer, open File Explorer and click “Downloads” on the left. In most browsers you can also press Ctrl + J to see recent downloads." },
  drag: { word: "Drag", def: "Hold the left mouse button down, move the mouse, then let go. On a phone, press with one finger and slide it. On the Region Map this moves the map around." },
  dropdown: { word: "Drop-down list", def: "A box that opens a list of choices when you click it, and closes again when you’re done. The small ⌄ arrow on the box is the clue." },
  enter: { cap: true, word: "Enter key", def: "The large key on the right side of the keyboard (sometimes marked Return or ↵). It usually means “go” or “yes”." },
  esc: { cap: true, word: "Esc key", def: "The key in the top-left corner of the keyboard marked “Esc” (escape). It closes whatever just opened, like this guide." },
  excel: { cap: true, word: "Excel file", def: "A spreadsheet file (it ends in .xlsx) that opens in Microsoft Excel with the columns already set up." },
  export: { word: "Export", def: "Taking the rows you see in a report out of POS Reports as a file (CSV or Excel) that you keep on your computer." },
  filter: { word: "Filter", def: "A way to show only some of the data, for example only one member or only one program. Everything else is hidden from the table until you change or clear the filter." },
  hover: { word: "Hover", def: "Rest the mouse pointer over something without clicking. Small boxes with extra details often appear when you do. (Phones can’t hover; tap instead.)" },
  icon: { word: "Icon", def: "A small picture that stands for something, like the house picture that means “home”." },
  member: { word: "Member", def: "A retail company in the group whose stores send in sales, for example Member A or Member D." },
  abc: { word: "ABC", def: "Short for ABC Distributing." },
  abcid: { word: "ABC Item ID", def: "The item number ABC uses for a product. It’s a different number from the UPC barcode." },
  panel: { word: "Panel", def: "A box or area of the screen that groups related things together, like the Recent filters panel." },
  pos: { word: "POS", def: "Short for “point of sale”: the cash registers in stores. POS data is what stores actually rang up and sold." },
  period: { word: "POS Period", def: "The dates a report looks at, for example Last Week, Last 90 Days, This Year, or a Custom Range you pick yourself." },
  refresh: { word: "Refresh (reload)", def: "Telling the browser to load the page again from scratch, with the circular-arrow button near the top of the browser, the F5 key, or pulling the page down on a phone. In POS Reports this takes you back to the home page." },
  region: { word: "POS region", def: "A group of states used to organize stores. On the Region Map each region has its own color." },
  row: { word: "Row", def: "One side-to-side line of a table, usually one member, store or item." },
  scroll: { word: "Scroll", def: "Move up or down a page to see more. Turn the wheel on your mouse, use the arrow keys, or on a phone slide your finger up or down the screen." },
  search: { word: "Search box", def: "A box you click into and type a few letters or numbers; the list shortens to only what matches." },
  swipe: { word: "Swipe", def: "On a phone or tablet: put a finger on the screen and slide it left, right, up or down." },
  tab: { word: "Browser tab", def: "Browsers can show several pages at once; each one has a little tab along the top of the window. Closing the tab closes that page." },
  tile: { word: "Tile", def: "One of the boxes on the home page. Each tile is a report (or this User Guide); click it to open it." },
  colorpicker: { word: "Color picker", def: "A small window for choosing a color. Click a colored square to open it, then click or drag inside the color area until you like what you see." },
  hex: { word: "Color code (hex code)", def: "A # followed by 6 letters and numbers, like #1F3A5F, that names one exact color. Marketing teams and brand style guides list their colors this way." },
  eyedropper: { word: "Pick (eyedropper)", def: "A tool that copies a color from anything on your screen, such as a logo. Click Pick, then click the color you want. Press Esc to cancel." },
  toggle: { word: "Toggle", def: "A switch with two settings side by side, like Desktop | Phone. Click the side you want." },
  upc: { word: "UPC", def: "The number under the barcode on a product’s package (Universal Product Code)." },
  zoom: { word: "Zoom", def: "Make the view bigger (zoom in) to see detail, or smaller (zoom out) to see more at once." },
  lastyear: { word: "vs Last Year", def: "Compares the dates you picked with the same dates one year earlier (Nov 22 – 28 this year vs Nov 22 – 28 last year), to show growth or decline." },
  msrp: { word: "MSRP", def: "Manufacturer’s suggested retail price: the shelf price the maker recommends." },
  landed: { word: "Landed cost", def: "What an item costs once it has arrived, generally the item price plus costs to get it there such as freight. Check with your team for the exact formula behind the report." },
  onhand: { word: "On hand", def: "How many units are in stock at a location right now. “Main DC On Hand” is the stock at the main DC." },
  cogs: { word: "COGS", def: "Cost of goods sold: what the items that were sold cost the store." },
  margin: { word: "Margin", def: "The part of the sale price left after the cost of the item (sales minus COGS), often shown as a percent." },
  nws: { word: "NWS", def: "The National Weather Service, the U.S. government’s official source for weather warnings." }
};

function W(key, text) {
  var w = GUIDE_WORDS[key];
  var show = text || (w.cap || /^.[A-Z]/.test(w.word) ? w.word : w.word.charAt(0).toLowerCase() + w.word.slice(1));
  return '<button type="button" class="gd-term" data-term="' + key + '" aria-expanded="false">' + show + "</button>";
}


function gdSteps(items) {
  return '<ol class="gd-steps">' + items.map(function (t, i) {
    return '<li><span class="gd-steps__n" aria-hidden="true">' + (i + 1) + "</span><div>" + t + "</div></li>";
  }).join("") + "</ol>";
}

function gdList(items) {
  return '<ul class="gd-list">' + items.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>";
}

function gdTip(html) {
  return '<div class="gd-box gd-box--tip">' + tutSvg("bulb", "tut-ico gd-box__icon") + "<div><b>Good to know</b><p>" + html + "</p></div></div>";
}

function gdWarn(html) {
  return '<div class="gd-box gd-box--warn">' + tutSvg("warn", "tut-ico gd-box__icon") + "<div><b>Careful</b><p>" + html + "</p></div></div>";
}

function gdGo(id, text) {
  return '<button type="button" class="gd-inlink" data-gd-go="' + id + '">' + text + "</button>";
}


var GUIDE_GROUPS = [
  { id: "start", title: "Getting started", icon: "book" },
  { id: "filters", title: "Choosing what you see", icon: "filter" },
  { id: "mine", title: "Your filters, kept for you", icon: "star" },
  { id: "out", title: "Help & taking data with you", icon: "download" },
  { id: "map", title: "Region Map", icon: "map" },
  { id: "ref", title: "Look it up", icon: "abc" }
];

var GUIDE_TOPICS = [
  {
    id: "basics",
    group: "start",
    icon: "mouse",
    title: "Computer basics for this guide",
    summary: "Clicking, scrolling, drop-down lists and tick boxes, explained in plain words.",
    time: "2 min",
    keywords: "mouse click tap scroll hover keyboard beginner new basics how computer",
    sections: [
      ["Using the mouse (or your finger)",
        gdList([
          "<b>" + W("click", "Click") + "</b>: press and let go of the left mouse button. On a phone or tablet, <b>tap</b> with one finger instead.",
          "<b>" + W("hover", "Hover") + "</b>: rest the pointer over something without clicking. Extra details often pop up.",
          "<b>" + W("scroll", "Scroll") + "</b>: roll the wheel on the mouse to move the page up or down. On a phone, slide your finger up or down.",
          "<b>" + W("drag", "Drag") + "</b>: hold the mouse button down while you move the mouse. Used to move the Region Map."
        ])],
      ["Things you’ll see on the screen",
        gdList([
          "A " + W("button") + " does something when you click it, for example <b>Apply</b> or <b>Export</b>.",
          "A " + W("dropdown") + " opens a list of choices. Look for the small ⌄ arrow.",
          "A " + W("checkbox") + " puts a tick ✓ next to a choice.",
          "A " + W("search") + " lets you type a few letters to shorten a long list.",
          "A " + W("tile") + " is one of the boxes on the home page. Each one opens a report."
        ])],
      ["Handy keys",
        gdList([
          "The " + W("enter") + " usually means “go”.",
          "The " + W("esc") + " closes what just opened, including this guide."
        ]) +
        gdTip("Any word with a <b>dotted underline</b>, like " + W("filter") + ", can be clicked to see what it means. All of them are listed on the " + gdGo("glossary", "Words to know") + " page.")]
    ]
  },
  {
    id: "open",
    group: "start",
    icon: "home",
    title: "Open a report and get back home",
    summary: "Pick a report from the home page, and use the house icon to come back.",
    time: "1 min",
    keywords: "open report start home house back library find tile return confidential message popup pop-up notice understand",
    demo:
      '<div class="tdemo tdemo--welcome">' +
      '<div class="tdemo-tile is-glow"><span class="tdemo-tile__icon">' + tutSvg("filter") + "</span><b>Pick a report</b><span>Click any tile</span></div>" +
      '<div class="tdemo-arrow" aria-hidden="true">→</div>' +
      '<div class="tdemo-tile"><span class="tdemo-tile__icon">' + tutSvg("home") + "</span><b>Filter, read, export</b><span>House icon = back here</span></div>" +
      "</div>",
    sections: [
      ["The Confidential message",
        "<p>When you open POS Reports, a <b>Confidential</b> message reminds you that these reports must not be shared, copied or distributed.</p>" +
        gdSteps([
          "Read the message.",
          W("click", "Click") + " <b>I understand</b>."
        ]) +
        gdTip("The message shows every time you open POS Reports. It does not show again when you come back to the home page from a report.")],
      ["Open a report",
        gdSteps([
          W("scroll", "Scroll") + " down the home page to the <b>Report Library</b>, or click <b>Reports</b> in the dark bar at the very top.",
          "Optional: click a category, such as <b>Item Pricing</b>, to show only those reports.",
          W("click", "Click") + " the " + W("tile") + " for the report you want. It opens on the same screen."
        ])],
      ["Come back to the home page",
        "<p>Inside a report, click the <b>house " + W("icon") + "</b> in the <b>top-left corner</b>. You’re back on the home page, with your Recent filters waiting.</p>" +
        gdWarn("Don’t use the browser’s reload button to get home or to start over. See " + gdGo("clear", "Start over with Clear all") + ".")],
      ["Not sure which report you need?",
        "<p>Search the Report Library on the home page (for example “retail prices”), or browse the " + gdGo("reports", "Reports at a glance") + " page.</p>"]
    ]
  },
  {
    id: "view",
    group: "start",
    icon: "phone",
    title: "Phone or Desktop view",
    summary: "Make the screen easier to read on a phone, or see everything on a computer.",
    time: "1 min",
    keywords: "phone desktop mobile view toggle small text big screen tablet layout",
    demo:
      '<div class="tdemo tdemo--view">' +
      '<div class="tview-bar"><b>POS Reports</b>' +
      '<span class="tview-toggle"><span class="tview-opt tview-opt--desk">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>Desktop</span>' +
      '<span class="tview-opt tview-opt--phone">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/></svg>Phone</span></span></div>' +
      '<div class="tview-devices">' +
      '<div class="tview-desk"><span class="tview-screen">' +
      '<i class="tview-side"></i><span class="tview-grid"><i></i><i></i><i></i><i></i><i></i><i></i></span></span>' +
      '<span class="tview-stand"></span><span class="tview-cap">Desktop</span></div>' +
      '<div class="tview-phone"><span class="tview-screen">' +
      '<i class="tview-filters"></i><i class="tview-card"></i><i class="tview-card"></i><i class="tview-card"></i></span>' +
      '<span class="tview-cap">Phone</span></div>' +
      "</div></div>",
    sections: [
      ["Where the switch is",
        "<p>The <b>Desktop | Phone</b> " + W("toggle") + " is in the <b>top-right corner</b> of the home page. Click the side you want. Every report follows the view you pick.</p>"],
      ["Which one should I use?",
        gdList([
          "<b>Desktop view</b>: the full layout, with wide tables showing every " + W("column") + ", the Recent &amp; Saved filters " + W("panel") + ", and the Region Map with its panels beside it. Best on a computer or a large tablet. On a phone it shows the whole desktop page shrunk to fit, so the text gets small.",
          "<b>Phone view</b>: built for small screens. One column, larger text and buttons, filters tucked behind a <b>Filters</b> button (with a count of filters in use), tables you " + W("swipe") + " sideways, and the Region Map’s panels under the map. The Recent &amp; Saved filters panel is hidden to save room."
        ])],
      ["Does it remember my choice?",
        gdList([
          "<b>On a phone</b>, the app always opens in Phone view. If you switch to Desktop, that lasts until you close the app.",
          "<b>On a computer</b>, your choice is remembered. Phone view shows a phone-sized preview in the middle of the screen, handy for checking what phone users see."
        ])]
    ]
  },
  {
    id: "loading",
    group: "start",
    icon: "load",
    title: "Waiting for a report to load",
    summary: "What the red bar and “Loading data” percentage mean, and why the second visit is faster.",
    time: "1 min",
    keywords: "loading slow wait spinning percent bar progress stuck taking long speed fast",
    demo:
      '<div class="tdemo gdemo-load">' +
      '<span class="gdemo-load__bar"><i></i></span>' +
      '<div class="gdemo-load__page"><i></i><i></i><i></i><i></i></div>' +
      '<div class="gdemo-load__card"><span class="gdemo-load__spin"></span><b>Loading data</b><span class="gdemo-load__pct"></span></div>' +
      "</div>",
    sections: [
      ["What you’ll see",
        "<p>While a report gathers its numbers, a <b>thin red bar</b> runs across the very top of the page and a small card says <b>Loading data</b> with a percentage. The percentage goes up as each part of the data arrives, and reaches 100% when everything is in.</p>"],
      ["What to do",
        gdSteps([
          "Wait for the bar to finish. Big reports and long " + W("period", "POS Periods") + " take longer.",
          "Please don’t click " + W("refresh", "refresh") + ": it sends you back to the home page and starts over."
        ])],
      ["Faster the second time",
        "<p>If you open the same report again with the same choices (for example you go home and come back within about 15 minutes), it usually appears much faster because the answers were kept for you.</p>" +
        gdTip("If a report stays stuck for several minutes, go back home with the house icon and open it again. If it still won’t load, let the person who looks after POS Reports know.")]
    ]
  },
  {
    id: "filter",
    group: "filters",
    icon: "filter",
    title: "Filter a report",
    summary: "Show only the members, programs or items you care about.",
    time: "2 min",
    keywords: "filter choose select pick narrow program member dropdown apply select all search only show hide period dates",
    demo:
      '<div class="tdemo tdemo--filter">' +
      '<div class="tdemo-dd is-open"><span class="tdemo-dd__label">ABC Program Name</span>' +
      '<span class="tdemo-dd__btn">2 selected ' + tutSvg("chev") + "</span></div>" +
      '<div class="tdemo-panel">' +
      '<div class="tdemo-search">Search ABC Program Name</div>' +
      '<div class="tdemo-pills"><span class="tdemo-pill">Select all (12)</span><span class="tdemo-pill">Clear</span>' +
      '<span class="tdemo-apply is-pulse">Apply (2)</span></div>' +
      '<ul class="tdemo-opts">' +
      tutOpt("Bird &amp; Wildlife", true, "tdemo-anim-1") +
      tutOpt("Pet Food - Blue Buffalo", true, "tdemo-anim-2") +
      tutOpt("Lawn &amp; Garden", false) +
      tutOpt("Fencing", false) +
      "</ul>" +
      "</div></div>",
    sections: [
      ["What a filter does",
        "<p>A " + W("filter") + " hides everything except what you pick. For example, picking one " + W("member") + " shows only that member’s rows.</p>"],
      ["How to filter",
        gdSteps([
          W("click", "Click") + " a filter in the bar at the top of the report (for example <i>ABC Program Name</i>). A " + W("dropdown") + " opens.",
          "<b>Tick the values</b> you want (" + W("checkbox", "tick boxes") + "). To find one in a long list, type part of its name in the " + W("search") + ".",
          "<b>Select all (n)</b> ticks everything in the list, or everything matching your search. <b>Clear</b> takes all the ticks away.",
          "Press <b>" + W("apply", "Apply") + "</b>. Nothing changes until you do, so you can pick several values first."
        ])],
      ["Choosing dates",
        "<p>The <b>" + W("period") + "</b> filter sets the dates: Last Week, Last 90 Days, This Year, or a Custom Range you pick yourself.</p>" +
        gdTip("A filter that’s in use shows how many values are picked, like “2 selected”. To undo all of them at once, use " + gdGo("clear", "Clear all") + ".")]
    ]
  },
  {
    id: "prefix",
    group: "filters",
    icon: "hash",
    title: "Pick many item numbers at once",
    summary: "“Select all starting with…” ticks every ABC Item ID that begins with the digits you type.",
    time: "1 min",
    keywords: "select all starting with prefix abc item id digits range many items numbers begin",
    demo:
      '<div class="tdemo tdemo--prefix">' +
      '<div class="tdemo-dd is-open"><span class="tdemo-dd__label">ABC Item ID</span>' +
      '<span class="tdemo-dd__btn">All ' + tutSvg("chev") + "</span></div>" +
      '<div class="tdemo-panel">' +
      '<div class="tdemo-search is-typing"><span class="tdemo-type">1000</span><span class="tdemo-caret"></span></div>' +
      '<div class="tdemo-pills"><span class="tdemo-pill">Select all (251)</span>' +
      '<span class="tdemo-pill is-primary is-pulse">Select all starting with “1000” (248)</span></div>' +
      '<ul class="tdemo-opts">' +
      tutOpt("10000065", true, "tdemo-hit") +
      tutOpt("10000112", true, "tdemo-hit") +
      tutOpt("10000187", true, "tdemo-hit") +
      '<li class="tdemo-more">…and 245 more</li>' +
      "</ul>" +
      "</div></div>",
    sections: [
      ["Where you’ll find it",
        "<p>The <b>" + W("abcid") + "</b> filter has a shortcut for picking a whole range of items at once. It’s in <i>Item Retail</i>, <i>Item Cost</i>, <i>UPC Sales vs Last Year</i> and <i>UPC Sales &amp; Units by Member</i>.</p>"],
      ["How to use it",
        gdSteps([
          "Open <b>ABC Item ID</b> and <b>type the first digits</b> in Search, for example <code>1000</code>.",
          "Click <b>Select all starting with “1000”</b> (or just press the " + W("enter") + ").",
          "Every ABC Item ID that <b>begins with</b> those digits is ticked, including ones too far down the list to show.",
          "Press <b>Apply</b>."
        ])],
      ["“Select all” vs “starting with”",
        gdTip("Plain <b>Select all</b> ticks IDs that <i>contain</i> your digits anywhere. <b>Starting with</b> only takes IDs that <i>begin</i> with them.")]
    ]
  },
  {
    id: "colfilter",
    group: "filters",
    icon: "filter",
    title: "Sort and filter the table",
    summary: "Click a column’s name to sort it. Click the small funnel beside it to show only some of its values.",
    time: "2 min",
    keywords: "column filter funnel table header sort order narrow brand class department supplier status blanks clear column filters hide hierarchy item details",
    demo:
      '<div class="tdemo tdemo--filter">' +
      '<div class="tdemo-dd is-open"><span class="tdemo-dd__label">Column: POS Brand Name</span>' +
      '<span class="tdemo-dd__btn">' + tutSvg("filter") + " Filter</span></div>" +
      '<div class="tdemo-panel">' +
      '<div class="tdemo-pills"><span class="tdemo-pill">Filter: POS Brand Name</span>' +
      '<span class="tdemo-apply is-pulse">Apply</span></div>' +
      '<div class="tdemo-search">Search</div>' +
      '<ul class="tdemo-opts">' +
      tutOpt("Brand East (42)", true, "tdemo-anim-1") +
      tutOpt("Brand North (17)", true, "tdemo-anim-2") +
      tutOpt("Brand South (35)", false) +
      tutOpt("(Blanks) (3)", false) +
      "</ul>" +
      "</div></div>",
    sections: [
      ["Sort the table",
        "<p>In most reports, " + W("click") + " the name at the top of a " + W("column") + " to put the rows in order by it. Click it again to flip the order. A small ▲ or ▼ shows which column the table is sorted by.</p>"],
      ["Filter one column",
        gdSteps([
          "Find the small <b>funnel</b> " + W("button") + " on the right side of a column’s name, for example <i>POS Brand Name</i>.",
          "Click it. A list of that column’s values opens, each with the number of rows that have it. Empty cells are listed as <b>(Blanks)</b>.",
          "<b>Untick the values you don’t want</b>, or untick <b>Select all</b> and then tick only the ones you want. To find a value quickly, type part of it in the " + W("search") + ".",
          "Press the navy <b>" + W("apply", "Apply") + "</b> button at the <b>top</b> of the list (or the " + W("enter") + ")."
        ])],
      ["How to tell a column is filtered",
        gdList([
          "Its funnel turns <b>solid white on a lighter strip</b>.",
          "Above the table, the count changes to, for example, <b>“120 of 850 items”</b>, next to <b>“1 column filter on”</b>.",
          "Filters on several columns work together: each column’s list only shows values left by the other column filters."
        ])],
      ["Take a column filter off",
        gdList([
          "One column: open its funnel and click <b>Clear filter</b>.",
          "All of them: click <b>Clear column filters</b> above the table, or " + gdGo("clear", "Clear all") + " at the top of the report."
        ])],
      ["Where you’ll find it",
        "<p>Column filters are in <i>UPC Sales &amp; Units by Member</i>, <i>UPC Sales vs Last Year</i>, <i>Member Purchase Gaps</i>, <i>PartnerCo Sales Gaps</i>, <i>Item Retail</i> and <i>Item Cost</i>. Most item columns have one, such as Business Unit, Department, Class, Brand and Supplier. Number columns such as sales, costs and prices don’t, and neither do <b>" + W("abcid") + "</b> and <b>" + W("upc") + "</b>: use the ABC Item ID filter at the top of the report for those.</p>" +
        "<p>In <i>UPC Sales &amp; Units by Member</i>, the <b>Hide:</b> buttons above the table also tuck away the Hierarchy or Item Details columns to save room. Your exported file still has every column.</p>"],
      ["Good to know",
        gdTip("Column filters only narrow the rows that are already loaded, and they stay on when you change the filters at the top. They’re <b>not</b> kept in " + gdGo("recent", "Recent filters") + " and they’re cleared when you leave the report. " + gdGo("export", "Exports") + " only use the rows the column filters leave showing.")]
    ]
  },
  {
    id: "drilldown",
    group: "filters",
    icon: "grid",
    title: "Use the Drilldown Report",
    summary: "Click your way down from members to items, and set the drill order you like.",
    time: "3 min",
    keywords: "drilldown drill down member store business unit class subclass items sales cogs margin units avg retail avg cost brand supplier order customize drag drop reorder levels not used extra apply reset compare last year",
    demo:
      '<div class="tdemo tdemo--filter">' +
      '<div class="tdemo-dd"><span class="tdemo-dd__label">Customize your drill order</span>' +
      '<span class="tdemo-dd__btn">Drag and drop the cards</span></div>' +
      '<div class="tdemo-pills"><span class="tdemo-pill is-on">1 Supplier · EXTRA</span><span class="tdemo-pill">2 Member</span>' +
      '<span class="tdemo-pill">3 Business Unit</span><span class="tdemo-pill">🔒 Items</span></div>' +
      '<div class="tdemo-pills"><span class="tdemo-pill">Not used: Store</span><span class="tdemo-pill">Extra: Brand</span><span class="tdemo-apply is-pulse">Apply</span></div>' +
      "</div>",
    sections: [
      ["What it shows",
        "<p>The Drilldown Report starts at the <b>Member</b> level, one row per member. Each row shows <b>Sales $</b>, <b>" + W("cogs", "COGS") + " $</b>, <b>" + W("margin", "Margin") + " $</b>, <b>Margin %</b>, <b>Units Sold</b>, <b>Avg Retail</b> and <b>Avg Cost</b>.</p>"],
      ["Drill down",
        gdSteps([
          W("click", "Click") + " a row’s underlined name to " + W("drill", "drill down") + " into it. The table moves one level down. The starting order is Member → Store → Business Unit → Class → SubClass → Items.",
          "A red chip next to the steps shows what you drilled into. Click its <b>×</b> to undo that step, or click a step in the bar to jump back to that level.",
          "The red hint under the steps (for example <i>Click a Member Name</i>) tells you what to click next."
        ])],
      ["Choose your own drill order",
        "<p>Under the steps is a box called <b>Customize your drill order</b>. Each level is a card with a number.</p>" +
        gdSteps([
          "<b>Change the order:</b> " + W("drag", "drag") + " a card by its dotted handle and drop it where you want it in the <b>Drill path</b> box. While you drag, a striped <b>Drop here</b> space shows where it will land. You can also click a card and use the arrow keys.",
          "<b>Skip a level:</b> drag its card into the <b>Not used</b> box, or click the card’s <b>×</b>. To bring it back, drag it into the Drill path or click its <b>+</b>.",
          "<b>Add Supplier or Brand:</b> these two aren’t part of the original drill, so they wait in the yellow <b>Extra levels</b> box with an <b>EXTRA</b> tag. Drag one into the Drill path (or click its <b>+</b>) to drill by supplier or brand. They keep their yellow look and tag in the Drill path, and a gold line under their step above the table.",
          "Press <b>" + W("apply", "Apply") + "</b>. The steps change to your order and the table starts again at your first level. Until you press Apply, the box has a gold outline to show you have changes not used yet.",
          "<b>Reset</b> puts back the original order and takes out any extra levels (then press Apply)."
        ]) +
        gdTip("<b>Items</b> is always the last level, because there’s nothing below it. Your order is remembered in this " + W("browser") + " for next time, and <b>Clear all</b> doesn’t change it.")],
      ["Compare with last year",
        "<p>Turn on <b>Compare to Last Year</b> in the filter bar. Each measure then gets four columns: This Period, Last Year, Change and % Change. See " + W("lastyear", "vs Last Year") + " for which dates it compares.</p>"]
    ]
  },
  {
    id: "clear",
    group: "filters",
    icon: "clear",
    title: "Start over with Clear all (not refresh)",
    summary: "Reset a report’s filters the right way, without losing your place.",
    time: "1 min",
    keywords: "reset start over clear all refresh reload f5 undo defaults lost filters back to normal",
    warn: true,
    demo:
      '<div class="tdemo tdemo--clear">' +
      '<div class="tdemo-refresh">' + tutSvg("refresh", "tut-ico tdemo-refresh__icon") +
      "<span><b>Refresh</b> sends you back to the home page</span></div>" +
      '<div class="tdemo-band"><b class="tdemo-band__title">Item Cost</b>' +
      '<span class="tdemo-band__btns"><span class="tdemo-hdr is-pulse">' + tutSvg("clear") + "Clear all</span>" +
      '<span class="tdemo-hdr is-primary">' + tutSvg("download") + "Export</span></span></div>" +
      '<div class="tdemo-callout">Resets every filter and the POS Period to the report’s defaults</div>' +
      "</div>",
    sections: [
      ["Why not refresh?",
        gdWarn("<b>" + W("refresh", "Refreshing") + " the page</b> (the browser’s reload button, the F5 key, or pulling down on a phone) reloads the whole app. It sends you <b>back to the home page</b>, and the report’s filters are gone.")],
      ["How to start over inside a report",
        gdSteps([
          "Find the <b>Clear all</b> button at the top of the report, in the dark title band. On a computer it’s at the <b>top right</b>; on a phone it’s <b>under the report’s description</b>.",
          "Click it. Every filter and the POS Period go back to the report’s " + W("default", "defaults") + " (for example POS Business Unit = Farm &amp; Ranch). Any " + gdGo("colfilter", "column filters") + " in the table are taken off too.",
          "The data reloads and you stay in the report."
        ])],
      ["Good to know",
        gdTip("Clear all is greyed out when nothing at the top has changed from the defaults. If only column filters are on, use <b>Clear column filters</b> above the table instead. Lost a filter after a refresh? It’s still in " + gdGo("recent", "Recent filters") + "; click it to get back.")]
    ]
  },
  {
    id: "recent",
    group: "mine",
    icon: "clock",
    title: "Go back to a filter you used",
    summary: "The Recent filters panel remembers the filters you applied, so you can reopen them in one click.",
    time: "1 min",
    keywords: "recent filters history last used reopen again my filters panel lost",
    demo:
      '<div class="tdemo tdemo--recent">' +
      '<div class="tdemo-side"><div class="tdemo-side__head">' + tutSvg("clock", "tut-ico tdemo-side__icon") + "<b>Recent filters</b><span class=\"tdemo-count\">3</span></div>" +
      '<div class="tdemo-recent is-glow"><b>ABC Program Name (2)</b><span>Bird &amp; Wildlife, Pet Food - Blue…</span><i>Item Cost · just now</i><em class="tdemo-star">☆</em><em class="tdemo-x">×</em></div>' +
      '<div class="tdemo-recent"><b>POS Business Unit</b><span>Farm &amp; Ranch</span><i>Item Retail · 2 hr ago</i><em class="tdemo-star">☆</em><em class="tdemo-x">×</em></div>' +
      '<div class="tdemo-recent"><b>Member Name</b><span>Member A</span><i>PartnerCo Sales Gaps · yesterday</i><em class="tdemo-star">☆</em><em class="tdemo-x">×</em></div>' +
      "</div></div>",
    sections: [
      ["Where it is",
        "<p>On the home page, in the <b>My filters</b> section below the Report Library. You can also click <b>My filters</b> in the dark bar at the top of the home page.</p>"],
      ["How it works",
        gdSteps([
          "Every filter you <b>apply</b> in a report is added there automatically, newest first (your last 12).",
          "<b>Click a filter</b> in the list to reopen that report with the filter already applied. No need to pick the values again.",
          "<b>×</b> removes one. <b>Clear</b> empties the whole list."
        ])],
      ["Good to know",
        gdTip("Your lists are kept in this " + W("browser") + " on this device, just for you. The panel shows in <b>Desktop</b> view; it’s hidden in <b>Phone</b> view to save room. Only the filters at the top of a report are kept here, not " + gdGo("colfilter", "column filters") + " in the table.")]
    ]
  },
  {
    id: "saved",
    group: "mine",
    icon: "star",
    title: "Save your favorite filters",
    summary: "Star a filter you use often so it stays until you remove it.",
    time: "1 min",
    keywords: "save saved favorite favourite star pin keep bookmark",
    demo:
      '<div class="tdemo tdemo--saved">' +
      '<div class="tdemo-side"><div class="tdemo-side__head">' + tutSvg("clock", "tut-ico tdemo-side__icon") + "<b>Recent filters</b></div>" +
      '<div class="tdemo-recent"><b>ABC Program Name (2)</b><span>Bird &amp; Wildlife, Pet Food - Blue…</span><i>Item Cost · just now</i><em class="tdemo-star tdemo-star--anim">☆</em><em class="tdemo-x">×</em></div>' +
      '<div class="tdemo-side__head tdemo-side__head--saved">' + tutSvg("star", "tut-ico tdemo-side__icon is-saved") + "<b>Saved filters</b></div>" +
      '<div class="tdemo-recent is-saved tdemo-drop"><b>ABC Program Name (2)</b><span>Bird &amp; Wildlife, Pet Food - Blue…</span><i>Item Cost · saved just now</i><em class="tdemo-x">×</em></div>' +
      "</div></div>",
    sections: [
      ["Save a filter",
        gdSteps([
          "In <b>Recent filters</b>, click the <b>☆ star</b> on a filter you use often.",
          "It’s copied to <b>Saved filters</b> (below Recent filters) and the star turns gold <b>★</b>.",
          "Click a saved filter any time to open the report with it."
        ])],
      ["Remove a saved filter",
        "<p>Click the gold <b>★</b> again, or the <b>×</b> on the saved filter.</p>"],
      ["Good to know",
        gdTip("Saved filters <b>stay until you remove them</b>, even after the Recent list moves on. You can keep up to 30.")]
    ]
  },
  {
    id: "export",
    group: "out",
    icon: "download",
    title: "Get the data into Excel",
    summary: "Download what you see in a report as an Excel or CSV file.",
    time: "2 min",
    keywords: "export excel csv download spreadsheet file save xlsx columns copy print data out",
    demo:
      '<div class="tdemo gdemo-export">' +
      '<div class="tdemo-band"><b class="tdemo-band__title">Item Cost</b>' +
      '<span class="tdemo-band__btns"><span class="tdemo-hdr is-primary is-pulse">' + tutSvg("download") + "Export</span></span></div>" +
      '<div class="tdemo-panel">' +
      '<div class="gdemo-export__head">Columns</div>' +
      '<ul class="tdemo-opts">' +
      tutOpt("UPC", true) + tutOpt("Item Description", true) + tutOpt("Landed Cost", true, "tdemo-anim-1") + tutOpt("MSRP", false) +
      "</ul>" +
      '<div class="gdemo-export__head">File type</div>' +
      '<div class="gdemo-export__fmts"><span>CSV</span><span class="is-on">Excel</span></div>' +
      '<span class="gdemo-export__go">' + tutSvg("download") + "Download Excel file</span>" +
      "</div></div>",
    sections: [
      ["Before you start",
        "<p>The file holds what the report is showing right now. Set your " + W("filter", "filters") + " first, so the file has only the rows you want. Any " + gdGo("colfilter", "column filters") + " in the table count too: rows they hide are left out of the file.</p>"],
      ["Download the file",
        gdSteps([
          "Click <b>Export</b> in the dark title band at the top of the report.",
          "Under <b>Columns</b>, keep the " + W("checkbox", "ticks") + " on the " + W("column", "columns") + " you want in the file. <b>All</b> and <b>None</b> tick or untick every one.",
          "Check the note <b>“Your filters carry over to the file”</b>. It lists, in plain words, the filters the file will follow, including column filters (marked “column filter”).",
          "Under <b>File type</b>, pick <b>Excel</b> (" + W("excel", "an Excel file") + ") or <b>CSV</b> (" + W("csv", "a CSV file") + ").",
          "Click <b>Download Excel file</b> (or <b>Download CSV file</b>)."
        ])],
      ["Where did my file go?",
        "<p>It goes to your " + W("downloads") + ". Open it from there, or from the list of downloads in your " + W("browser") + ".</p>" +
        gdTip("The report remembers which columns you left out and which file type you chose, so next time it’s already set up.") +
        gdWarn("These reports are confidential. Don’t share or forward exported files outside the people who should see them.")]
    ]
  },
  {
    id: "diy",
    group: "out",
    icon: "print",
    title: "Use the DIY Program Summary tile",
    summary: "Build a one-page program sheet with your own colors and banner picture, then print it or save a PDF.",
    time: "3 min",
    keywords: "diy program summary tile how to use one pager one-pager tradeshow print pdf banner picture logo colors brand program flyer handout full screen fullscreen present presentation meeting",
    demo:
      '<div class="tdemo tdiy">' +
      '<div class="tdiy-app">' +
      '<div class="tdiy-side">' +
      '<span class="tdiy-search">' + tutSvg("search") + "</span>" +
      '<span class="tdiy-row">Bird &amp; Wildlife</span>' +
      '<span class="tdiy-row tdiy-row--pick">Pet Food</span>' +
      '<span class="tdiy-row">Lawn &amp; Garden</span>' +
      '<span class="tdiy-swatches"><i></i><i class="tdiy-sw--pick"></i><i></i></span>' +
      "</div>" +
      '<div class="tdiy-page">' +
      '<div class="tdiy-banner"><span class="tdiy-pic"></span><b class="tdiy-print">' + tutSvg("print") + "Print</b></div>" +
      '<div class="tdiy-kpis"><i></i><i></i><i></i><i></i></div>' +
      '<div class="tdiy-body">' +
      '<span class="tdiy-chart"><i></i><i></i><i></i></span>' +
      '<span class="tdiy-table"><i class="tdiy-th"></i><i></i><i class="tdiy-gap"></i><i></i></span>' +
      "</div>" +
      "</div>" +
      '<span class="tdiy-sheet">' + tutSvg("print") + "PDF</span>" +
      "</div>" +
      '<div class="tdiy-steps">' +
      "<span><b>1</b>Pick a program, then a brand</span>" +
      "<span><b>2</b>Choose your colors</span>" +
      "<span><b>3</b>Add a banner picture</span>" +
      "<span><b>4</b>Print or save a PDF</span>" +
      "</div>" +
      "</div>",
    demos: [{
      label: "Color picker",
      html:
        '<div class="tdemo tcp">' +
        '<div class="tcp-stage">' +
        '<div class="tcp-panel"><b class="tcp-title">Colors</b><span class="tcp-label">Custom</span>' +
        '<span class="tcp-row tcp-row--main"><span class="tcp-name">Main</span><i class="tcp-sq tcp-main"></i>' +
        '<span class="tcp-hex"><span class="tcp-hex1">#3D434B</span><span class="tcp-hex2">#2B5DA8</span>' +
        '<span class="tcp-hexo">#E07A1F</span><span class="tcp-hex3">#1F8A5C</span></span>' +
        '<b class="tcp-pick tcp-pick--main">Pick</b></span>' +
        '<span class="tcp-row tcp-row--acc"><span class="tcp-name">Accent</span><i class="tcp-sq tcp-acc"></i>' +
        '<span class="tcp-hex"><span>#C3C8CF</span></span><b class="tcp-pick">Pick</b></span>' +
        "</div>" +
        '<div class="tcp-page"><i class="tcp-main tcp-pbanner"><b class="tcp-logo"></b></i><i class="tcp-pline"></i>' +
        '<span class="tcp-pkpis"><i class="tcp-main-line"></i><i class="tcp-main-line"></i><i class="tcp-main-line"></i></span>' +
        '<i class="tcp-main tcp-phead"></i><i class="tcp-prow"></i><i class="tcp-prow"></i></div>' +
        '<div class="tcp-picker"><span class="tcp-field"><i class="tcp-dot"></i></span><span class="tcp-hue"><i></i></span></div>' +
        '<span class="tcp-cursor"><svg class="tcp-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 8-6 1.5L10 19z"/></svg>' +
        '<i class="tcp-loupe"></i></span>' +
        "</div>" +
        '<div class="tdiy-steps tcp-steps">' +
        "<span><b>1</b>Click the colored square</span>" +
        "<span><b>2</b>Click or drag to choose a color</span>" +
        "<span><b>3</b>Or click Pick, then a color on screen</span>" +
        "<span><b>4</b>Click outside to close it</span>" +
        "<span><b>5</b>Or type an exact color code</span>" +
        "</div>" +
        "</div>"
    }],
    sections: [
      ["Start to finish",
        gdSteps([
          "On the home page, click <b>Programs</b> in the Report Library, then click the <b>DIY Program Summary</b> " + W("tile") + ".",
          "In the list on the left, click a <b>program</b>, then one of its <b>brands</b>.",
          "Optional: change the <b>Colors</b> on the left, and add a <b>banner picture</b> across the top.",
          "Click <b>Print one-pager</b> on the left, just under the <b>DIY Program Summary</b> title.",
          "When you’re done, click the <b>house " + W("icon") + "</b> at the top of the left panel to go back to the home page."
        ]) +
        "<p>The sections below explain each step in more detail.</p>"],
      ["Two program summary reports",
        gdList([
          "<b>Trade Show Program Summary</b>: a ready-made one-page summary for each program and brand. Open it, pick one, print.",
          "<b>DIY Program Summary</b>: the same kind of page, but you choose the colors and the picture across the top before you print."
        ]) +
        "<p>Both are under <b>Programs</b> in the Report Library. Both have a <b>Full screen</b> button next to <b>Print one-pager</b> for showing the page in a meeting (see below).</p>"],
      ["Pick a program and brand",
        gdSteps([
          "Open the <b>DIY Program Summary</b> " + W("tile") + ".",
          "In the list on the left, type a few letters of the program or brand in the " + W("search") + ", or " + W("scroll") + " the list.",
          W("click", "Click") + " a program, then one of its brands. The one-pager fills in on the right."
        ])],
      ["What’s on the page",
        gdList([
          "Four boxes across the top: <b>Total Membership Purchases</b> for the last 52 weeks, <b>Average Gross Margin Potential</b>, <b>Number of Participating Members</b> and <b>% of Participating Members</b>.",
          "On the left: core items vs the total program, a pie chart, and the ABC contact with the items available.",
          "On the right: the <b>Members</b> table. Click a " + W("column") + " heading to sort it. Members who bought nothing in the program are shaded in the <b>no-buy</b> colors.",
          "A note under the table lists the few members this report leaves out."
        ])],
      ["Choose the colors: the quick way",
        "<p>The color settings are in the <b>Colors</b> section of the left " + W("panel") + ". Every change shows on the one-pager right away and is saved for next time.</p>" +
        gdSteps([
          "Under <b>Combos</b>, each small square is a ready-made color pair: the left half is the <b>Main</b> color, the right half is the <b>Accent</b>.",
          W("hover", "Hover") + " over a square to see its name, such as <i>Navy &amp; Gold</i>.",
          W("click", "Click") + " the square you want. The one-pager changes to those colors."
        ])],
      ["Which color goes where",
        gdList([
          "<b>Main</b>: the page’s main color, used for the larger colored areas such as the section headings.",
          "<b>Accent</b>: the second color, used for the small touches: icons, thin stripes, labels and some chart bars. Unless you change the Banner background, it’s also the color behind the brand logo.",
          "<b>No-buy rows</b>: <b>Text</b> and <b>Fill</b> are the text and shading for members in the table who bought nothing in the program.",
          "<b>Banner</b>: <b>Background</b> is the color behind the brand logo at the top of the page."
        ]) +
        gdTip("You don’t need to worry about text being hard to read: the report automatically makes text white or dark, whichever is easier to read on the colors you pick.")],
      ["Use the color picker",
        "<p>Under <b>Custom</b>, each color has a row: its name, a <b>colored square</b>, and a box with its color code. " +
        '<button type="button" class="gd-inlink" data-gd-demo="1">Watch the color picker animation</button></p>' +
        gdSteps([
          W("click", "Click") + " the <b>colored square</b> next to the color you want to change, for example <b>Main</b>. A " + W("colorpicker") + " opens.",
          "Click inside the large color area, or " + W("drag") + " the small circle around it. Slide the rainbow bar to change the shade.",
          "Watch the one-pager: it changes as you move.",
          "When you like it, click anywhere outside the color picker to close it."
        ]) +
        gdTip("The color picker looks a little different in each " + W("browser") + ", but it always works the same way: click or drag until the color looks right.")],
      ["Type an exact color code",
        "<p>If marketing or the brand’s style guide gives you an exact color, type it in instead of hunting for it.</p>" +
        gdSteps([
          W("click", "Click") + " in the box next to the colored square (it shows something like <b>#3D434B</b>).",
          "Delete what’s there and type the " + W("hex") + ", for example <b>#1F3A5F</b>. The # is optional.",
          "The color changes as soon as you finish typing all 6 characters. (A short 3-character code, like #FC0, is used when you press " + W("enter", "Enter") + " or click away.)"
        ]) +
        gdWarn("If the box turns <b>red</b>, the code isn’t a real color code. Check for a typo: only the numbers 0–9 and letters A–F are allowed. Click away and the box goes back to the last good color.")],
      ["Copy a color from your screen (Pick)",
        "<p>In <b>Microsoft Edge</b> and <b>Google Chrome</b>, each color row also has a <b>Pick</b> button with a small " + W("eyedropper") + ". It copies a color from anything on your screen, for example the brand’s logo on the one-pager, or the brand’s website open in another window.</p>" +
        gdSteps([
          "Put what you want to copy on the screen where you can see it.",
          "Click <b>Pick</b> next to the color you want to change.",
          "The pointer becomes a small magnifying circle. Move it over the color you want and " + W("click") + ".",
          "That color is used right away. To cancel without picking, press " + W("esc") + "."
        ]) +
        gdTip("Don’t see <b>Pick</b>? Your browser doesn’t support it. Use the color picker or type the color code instead.")],
      ["Start the colors over",
        gdList([
          "<b>Reset</b> (under the color rows) puts every color back to the starting gray.",
          "Clicking a <b>Combo</b> changes only Main and Accent. Your No-buy row colors and any Banner background you chose stay as they are."
        ])],
      ["Add a banner picture",
        "<p>If the brand has its own logo, it shows in the banner automatically. For other brands, use the switch in the banner: <b>ABC logo</b> or <b>Upload picture</b>.</p>" +
        gdSteps([
          "Click <b>Upload picture</b>.",
          W("drag", "Drag") + " a picture onto the banner, or click <b>choose a file</b>.",
          "To change it later, use <b>Replace picture</b> or <b>Remove</b>."
        ]) +
        gdTip("Use a wide picture: at least 1,600 pixels wide and at least 4 times as wide as it is tall. 3,000 × 300 fills the strip edge to edge. PNG, JPG or WebP, under 20 MB. The banner shows these sizes too.")],
      ["Print it or save a PDF",
        gdSteps([
          "Click <b>Print one-pager</b> on the left, just under the <b>DIY Program Summary</b> title. (In the Trade Show Program Summary it’s in the top-right corner of the banner.)",
          "In the print window, pick your printer, or choose <b>Save as PDF</b> to keep a file."
        ]) +
        gdWarn("Your colors and pictures are kept only in this " + W("browser") + " on this computer. Someone else, or you on another computer, sees the starting colors. These pages are confidential: don’t share them outside the people who should see them.")],
      ["Show it full screen (for a meeting)",
        gdSteps([
          "Pick the program and brand, and set your colors and picture first.",
          "Click <b>Full screen</b> on the left, next to <b>Print one-pager</b> under the title. (In the Trade Show Program Summary it’s in the top-right corner of the banner.)",
          "The whole one-pager fills the screen, with the list, search and colors hidden. To leave, press the " + W("esc") + " or click <b>Exit full screen</b> in the top-right corner (it shows when you move the pointer there)."
        ]) +
        gdTip("If Domo doesn’t let the page take over the whole screen, the one-pager still fills the report area. Press <b>F11</b> to hide the browser’s own bars too.")]
    ]
  },
  {
    id: "map",
    group: "map",
    icon: "map",
    title: "Reading the Region Map",
    summary: "Stores by city, sales for each place, zooming and moving the map.",
    time: "2 min",
    keywords: "region map stores city state dots zoom drag move hover sales nearest",
    demo:
      '<div class="tdemo tdemo--map">' +
      '<div class="tmap">' +
      '<span class="tmap__state tmap__state--a"></span><span class="tmap__state tmap__state--b"></span><span class="tmap__state tmap__state--c"></span>' +
      '<span class="tmap__dot" style="left:22%;top:30%;width:10px;height:10px"></span>' +
      '<span class="tmap__dot" style="left:40%;top:58%;width:16px;height:16px"></span>' +
      '<span class="tmap__dot tmap__dot--b" style="left:70%;top:38%;width:8px;height:8px"></span>' +
      '<span class="tmap__dot tmap__dot--c is-hover" style="left:60%;top:66%;width:22px;height:22px"><i>3</i></span>' +
      '<span class="tmap__zoom"><i>+</i><i>−</i><i>↺</i></span>' +
      '<span class="tmap__tip"><b>Fort Smith, AR</b><span>3 stores</span>' +
      '<span class="tmap__tiplabel">Retail $ sold · Last Week</span>' +
      '<svg viewBox="0 0 120 30" aria-hidden="true"><path class="tmap__line" d="M2 22 L20 18 L38 20 L56 12 L74 14 L92 8 L118 10"/>' +
      '<path class="tmap__line tmap__line--near" d="M2 20 L20 21 L38 17 L56 18 L74 15 L92 16 L118 13"/></svg>' +
      '<span class="tmap__key"><i></i>This store <i class="is-near"></i>3 nearby</span></span>' +
      "</div></div>",
    sections: [
      ["What the colors and dots mean",
        gdList([
          "<b>States are shaded by " + W("region", "POS region") + "</b>.",
          "Each <b>dot is a city</b> with member stores. A bigger dot means more stores."
        ])],
      ["See a city’s stores and sales",
        gdSteps([
          W("hover", "Hover") + " over a city for its stores and a <b>retail $ sales line</b> for the POS Period. A one-store city also compares that store with the <b>3 nearest member stores</b> (dashed line).",
          W("click", "Click") + " a city or state to list its stores on the right.",
          "Hover a store in that list for its own line. Use the list’s " + W("search") + " to find a store, store number, city or member."
        ])],
      ["Move around the map",
        gdList([
          "<b>+</b> " + W("zoom", "zooms") + " in, <b>−</b> zooms out, <b>↺</b> resets.",
          W("drag", "Drag") + " the map to move around. Zooming in pulls crowded dots apart."
        ])],
      ["Narrow it down or take it with you",
        gdTip("The filters at the top (Member Name, POS Region, State, Business Unit, Program Name) narrow which stores show. <b>Export</b> downloads the store list as a CSV or Excel file (see " + gdGo("export", "Get the data into Excel") + ").")]
    ]
  },
  {
    id: "weather",
    group: "map",
    icon: "cloud",
    title: "Weather and stores at risk",
    summary: "See which stores are near storms, tornadoes, floods or fires, and when weather may reach them.",
    time: "2 min",
    keywords: "weather storm hurricane tornado flood winter snow wildfire fire earthquake risk warning watch hazard 25 miles",
    demo:
      '<div class="tdemo tdemo--watch">' +
      '<div class="twatch"><span class="twatch__eyebrow"><i></i>Live weather watch</span>' +
      '<span class="twatch__big"><b>20</b><span>of 166 member stores<br>are near active weather</span></span><span class="twatch__bar"><i></i></span></div>' +
      '<div class="twatch__rows">' +
      '<span class="twatch__row is-glow"><em class="twatch__icon is-red"><svg viewBox="-26 -26 52 52" aria-hidden="true"><path d="M0 -9 C 10 -9 14 -18 6 -24 C 18 -20 20 -6 9 0 M0 9 C -10 9 -14 18 -6 24 C -18 20 -20 6 -9 0" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle r="10" fill="currentColor"/><circle r="3.5" fill="#fff"/></svg></em><span><b>Hurricane Isaias</b><span>first store ~Sat 11 PM</span></span><i class="is-red">8</i></span>' +
      '<span class="twatch__row"><em class="twatch__icon is-red"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16M6 9h12M8 13h8M10 17h4M11 21h2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></em><span><b>Tornado warning</b><span>Arrives ~2:14 PM</span></span><i class="is-red">2</i></span>' +
      '<span class="twatch__row"><em class="twatch__icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L5 14h6l-1 8 8-12h-6z" fill="currentColor"/></svg></em><span><b>Near storm warnings</b><span>Within 25 mi</span></span><i>5</i></span>' +
      "</div>" +
      '<div class="tdemo-pills tdemo-chips"><span class="tdemo-pill is-on">Storm warnings 181</span><span class="tdemo-pill">Tornadoes 3</span><span class="tdemo-pill">Wildfires 57</span></div>' +
      "</div>",
    sections: [
      ["Live Weather Watch",
        "<p>At the top of the right side of the Region Map, <b>Live Weather Watch</b> counts your stores near active weather. <b>Click a row</b> to list those stores and <b>when the weather reaches each one</b>.</p>"],
      ["Weather on the map",
        gdList([
          "<b>Click a hurricane swirl</b>, a <b>tornado warning</b> marker or a <b>snowflake</b> for the same list of stores.",
          "Hurricanes show their past track, forecast path and cone (the area the storm’s center will likely pass through). Tornado warnings show the storm’s projected path.",
          "A <b>number badge</b> means several markers close together; click it to zoom in.",
          "The <b>Map key</b> under the map explains every symbol."
        ])],
      ["Show only stores near one kind of weather",
        gdSteps([
          "Click a <b>weather button</b> above the map: Storm warnings, Tornadoes, Floods, Winter, Wildfires or Earthquakes.",
          "The map shows <b>only the stores within 25 miles</b> of that hazard.",
          "<b>Impact details</b> opens a table of how serious it is and what it means for transportation. Click outside it to tuck it under the map.",
          "Click the same button again (or <b>Show all stores</b>) to go back."
        ])],
      ["Before acting on it",
        gdWarn("Forecast times are estimates and change as storms move. Before closing a store or rerouting trucks, check the " + W("nws") + " and local officials.")]
    ]
  },
  {
    id: "past",
    group: "map",
    icon: "calendar",
    title: "Past weather on the map",
    summary: "Look back at the weather during the dates you picked, for example to explain a sales dip.",
    time: "1 min",
    keywords: "past weather history dates last week sales dip explain 31 days",
    demo:
      '<div class="tdemo tdemo--past">' +
      '<div class="tdemo-dd"><span class="tdemo-dd__label">POS Period</span>' +
      '<span class="tdemo-dd__btn">Last Week ' + tutSvg("chev") + "</span>" +
      '<span class="tdemo-hint">ⓘ Weather history: up to 31 days</span></div>' +
      '<div class="tdemo-status is-glow"><i></i>Weather for Sep 27 – Oct 3, 2026</div>' +
      '<div class="tdemo-note">Weather during <b>Sep 27 – Oct 3</b> · warnings issued, tornadoes reported, wildfires burning and earthquakes in those dates.</div>' +
      "</div>",
    sections: [
      ["How to see past weather",
        gdSteps([
          "On the Region Map, open the <b>" + W("period") + "</b> filter.",
          "Pick <b>31 days or less</b>: Last Week, or a Custom Range (even months back).",
          "The map now shows the <b>weather from those dates</b>: warnings issued, tornadoes reported, wildfires burning and earthquakes."
        ])],
      ["What stays live",
        gdList([
          "Longer periods (Last 90 Days, This Year, All Dates) show <b>today’s live weather</b>.",
          "Hurricanes, weather fronts and the winter storm forecast are <b>live only</b>."
        ])],
      ["How to tell which you’re seeing",
        gdTip("The top-right corner always says it: <b>Live weather · updated …</b> or <b>Weather for &lt;dates&gt;</b>.")]
    ]
  },
  {
    id: "reports",
    group: "ref",
    icon: "grid",
    title: "Reports at a glance",
    summary: "Every report in one list, with what each one is for.",
    time: "2 min",
    keywords: "reports list which report all reports what is library overview",
    page: "reports"
  },
  {
    id: "glossary",
    group: "ref",
    icon: "abc",
    title: "Words to know",
    summary: "Plain-English meanings for computer words and report terms.",
    time: "Look up",
    keywords: "glossary words meaning definition terms dictionary what does mean",
    page: "glossary"
  },
  {
    id: "faq",
    group: "ref",
    icon: "help",
    title: "Questions & answers",
    summary: "Quick fixes for the most common problems.",
    time: "Look up",
    keywords: "faq questions answers problem help trouble stuck fix wrong not working",
    page: "faq"
  }
];

var GUIDE_TASKS = [
  { text: "Find the right report", to: "reports", icon: "search" },
  { text: "Show only certain members or items", to: "filter", icon: "filter" },
  { text: "Sort or filter a column in the table", to: "colfilter", icon: "filter" },
  { text: "Change the order I drill down in", to: "drilldown", icon: "grid" },
  { text: "Get the numbers into Excel", to: "export", icon: "download" },
  { text: "Start a report over", to: "clear", icon: "clear" },
  { text: "Reopen a filter I used before", to: "recent", icon: "clock" },
  { text: "Make the screen easier to read on my phone", to: "view", icon: "phone" },
  { text: "Pick a range of item numbers", to: "prefix", icon: "hash" },
  { text: "Use the DIY Program Summary tile", to: "diy", icon: "print" },
  { text: "See which stores bad weather may hit", to: "weather", icon: "cloud" }
];

var GUIDE_FAQ = [
  ["I refreshed the page and my report disappeared.",
    "Refreshing reloads the whole app and takes you to the home page. Your filters aren’t lost: open " + gdGo("recent", "Recent filters") + " on the home page and click the one you were using. Next time, use " + gdGo("clear", "Clear all") + " to start over instead."],
  ["How do I get back to the home page?",
    "Click the <b>house icon</b> in the top-left corner of any report. See " + gdGo("open", "Open a report and get back home") + "."],
  ["The text is too small on my phone.",
    "Switch to <b>Phone view</b> with the Desktop | Phone switch at the top right of the home page. See " + gdGo("view", "Phone or Desktop view") + "."],
  ["I don’t see the Recent filters panel.",
    "It’s on the home page under the Report Library, and only in <b>Desktop view</b>. Your list is kept in the browser you used, so a different computer or browser has its own list."],
  ["The report is taking a long time.",
    "Watch the red bar and the “Loading data” percentage at the top; large reports and long date ranges take longer. See " + gdGo("loading", "Waiting for a report to load") + "."],
  ["I exported a file. Where is it?",
    "In your Downloads folder. On Windows, open File Explorer and click <b>Downloads</b>; in most browsers you can also press <b>Ctrl + J</b>. See " + gdGo("export", "Get the data into Excel") + "."],
  ["My exported file has the wrong rows.",
    "The file follows the filters on the page, including any column filters in the table. Close the Export panel, change the filters, then export again."],
  ["The table shows fewer rows than I expected.",
    "A column filter may be on. Look above the table for “column filter on”, and click <b>Clear column filters</b>. See " + gdGo("colfilter", "Sort and filter the table") + "."],
  ["How do I change the order of the Drilldown levels?",
    "Drag the cards in <b>Customize your drill order</b> (under the steps), then press <b>Apply</b>. <b>Reset</b> then <b>Apply</b> gives you the starting order back. See " + gdGo("drilldown", "Use the Drilldown Report") + "."],
  ["Can I drill down by supplier or brand?",
    "Yes. In <b>Customize your drill order</b>, drag <b>Supplier</b> or <b>Brand</b> from the yellow <b>Extra levels</b> box into the Drill path, then press <b>Apply</b>. They’re marked <b>EXTRA</b> because they aren’t part of the original drill. See " + gdGo("drilldown", "Use the Drilldown Report") + "."],
  ["My Drilldown order changed back on another computer.",
    "Your drill order is kept in the browser you set it in. Each computer or browser has its own, so set it again there."],
  ["The Clear all button is grey and won’t click.",
    "That means nothing at the top of the report has changed from its starting settings. If column filters are on, click <b>Clear column filters</b> above the table."],
  ["A filter list is too long to scroll through.",
    "Type a few letters in the list’s Search box. For ABC Item IDs, use " + gdGo("prefix", "Select all starting with") + "."],
  ["Which report should I use?",
    "Search the Report Library on the home page, or read " + gdGo("reports", "Reports at a glance") + "."],
  ["My one-pager colors or banner picture are gone.",
    "DIY Program Summary keeps them only in the browser and computer you used. A different computer or browser, or clearing your browsing data, starts fresh. See " + gdGo("diy", "Use the DIY Program Summary tile") + "."],
  ["Can I share a report or an exported file?",
    "These reports are confidential and must not be shared, copied or distributed outside the people who should see them."],
  ["Why does the screen go full screen when I click?",
    "POS Reports fills your whole screen the first time you click, so you get more room for the numbers. It stays that way while you open reports and go back home with the house " + W("icon") + ". Don’t want it? Press the " + W("esc") + " once and it stays off until you close the browser tab."],
  ["Can I stop the Confidential message from popping up?",
    "No. It shows every time you open POS Reports, as a reminder that the reports are confidential. Click I understand to close it. It does not show again when you come back to the home page from a report."],
  ["A number looks wrong to me.",
    "Check the filters and the POS Period first; they change every number on the page. If it still looks wrong, let the person who looks after POS Reports know."]
];

var tut = { page: "home", layer: null, el: null, main: null, opener: null, scrollY: 0, lastTouchPress: 0, hits: [], hit: -1 };

function tutorialSeen() {
  try {
    return localStorage.getItem(TUTORIAL_SEEN_KEY) === "1";
  } catch (e) {
    return true;
  }
}

function tutPhone() {
  return document.documentElement.getAttribute("data-view") === "phone";
}

function gdEsc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (ch) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
  });
}

function gdTopic(id) {
  for (var i = 0; i < GUIDE_TOPICS.length; i++) if (GUIDE_TOPICS[i].id === id) return GUIDE_TOPICS[i];
  return null;
}

function gdGroup(id) {
  for (var i = 0; i < GUIDE_GROUPS.length; i++) if (GUIDE_GROUPS[i].id === id) return GUIDE_GROUPS[i];
  return null;
}

function gdRead() {
  try {
    return JSON.parse(localStorage.getItem(GUIDE_READ_KEY) || "[]") || [];
  } catch (e) {
    return [];
  }
}

function gdMarkRead(id) {
  var read = gdRead();
  if (read.indexOf(id) !== -1) return;
  read.push(id);
  try {
    localStorage.setItem(GUIDE_READ_KEY, JSON.stringify(read));
  } catch (e) {
  }
}

function gdSize() {
  try {
    var saved = localStorage.getItem(GUIDE_SIZE_KEY);
    var n = Number(saved);
    return saved !== null && (n === 0 || n === 1) ? n : 2;
  } catch (e) {
    return 2;
  }
}

function gdSetSize(n) {
  tut.el.classList.remove("is-size1", "is-size2");
  if (n) tut.el.classList.add("is-size" + n);
  [].forEach.call(tut.el.querySelectorAll("[data-gd-size]"), function (b) {
    b.setAttribute("aria-pressed", String(Number(b.getAttribute("data-gd-size")) === n));
  });
  try {
    localStorage.setItem(GUIDE_SIZE_KEY, String(n));
  } catch (e) {}
}

function buildTutorial() {
  var layer = document.createElement("div");
  layer.className = "gd-layer";
  layer.id = "tutorial-layer";
  layer.hidden = true;
  layer.innerHTML =
    '<div class="gd" id="tutorial" role="dialog" aria-modal="true" aria-label="POS Reports User Guide" tabindex="-1">' +
    '<header class="gd-top">' +
    '<button type="button" class="gd-menu" data-gd="menu" aria-expanded="false">' + tutSvg("menu") + "<span>Menu</span></button>" +
    '<button type="button" class="gd-brand" data-gd-go="home" title="User Guide home">' +
    '<img src="assets/logo-mark.png" alt="" width="30" height="30" /><span><b>POS Reports</b><small>User Guide</small></span></button>' +
    '<div class="gd-search" role="search">' + tutSvg("search", "tut-ico gd-search__icon") +
    '<label class="gd-sr" for="gd-q">Search the guide</label>' +
    '<input id="gd-q" type="search" autocomplete="off" placeholder="Search the guide, e.g. excel, reset, weather" aria-controls="gd-results" />' +
    '<div class="gd-results" id="gd-results" role="listbox" hidden></div></div>' +
    '<div class="gd-size" role="group" aria-label="Text size"><span class="gd-size__label">Text size</span>' +
    '<button type="button" data-gd-size="0" aria-label="Normal text">A</button>' +
    '<button type="button" data-gd-size="1" aria-label="Larger text">A</button>' +
    '<button type="button" data-gd-size="2" aria-label="Largest text">A</button></div>' +
    '<button type="button" class="gd-close" data-gd="close" title="Close the guide (Esc)">' + tutSvg("left") + "<span>Back to POS Reports</span></button>" +
    "</header>" +
    '<div class="gd-body">' +
    '<nav class="gd-side" id="gd-side" aria-label="Guide topics"></nav>' +
    '<main class="gd-main" id="gd-main" tabindex="-1"></main>' +
    "</div></div>";
  document.body.appendChild(layer);
  var el = layer.querySelector(".gd");
  tut.layer = layer;
  tut.el = el;
  tut.main = el.querySelector("#gd-main");

  function act(t) {
    var go = t.getAttribute("data-gd-go");
    if (go) return gdShow(go, t.getAttribute("data-gd-anchor"));
    var size = t.getAttribute("data-gd-size");
    if (size !== null) return gdSetSize(Number(size));
    var term = t.getAttribute("data-term");
    if (term) return gdToggleWord(t, term);
    var hit = t.getAttribute("data-gd-hit");
    if (hit !== null) return gdOpenHit(Number(hit));
    var toc = t.getAttribute("data-gd-toc");
    if (toc) return gdScrollTo(document.getElementById(toc));
    var demo = t.getAttribute("data-gd-demo");
    if (demo !== null) return gdDemoTab(Number(demo));
    var letter = t.getAttribute("data-gd-letter");
    if (letter) return gdScrollTo(document.getElementById("gd-l-" + letter));
    var name = t.getAttribute("data-gd");
    if (name === "close") closeTutorial();
    else if (name === "menu") gdMenu(!el.classList.contains("is-menu"));
    else if (name === "replay") gdReplay(t);
    else if (name === "enlarge") gdZoomOpen(t);
    else if (name === "zoom-replay") gdZoomPlay();
    else if (name === "zoom-close") gdZoomClose();
    else if (name === "print") window.print();
    else if (name === "top") gdScrollTo(el);
    else if (name === "library") {
      closeTutorial();
      var lib = document.getElementById("reports");
      if (lib) lib.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (name === "word-x") {
      var def = t.closest(".gd-def");
      var btn = def && tut.main.querySelector('.gd-term[aria-expanded="true"][data-term="' + def.getAttribute("data-for") + '"]');
      if (btn) gdToggleWord(btn, def.getAttribute("data-for"));
    }
  }

  var ACTIONS = "[data-gd-go],[data-gd],[data-gd-size],[data-term],[data-gd-hit],[data-gd-toc],[data-gd-letter],[data-gd-demo]";

  layer.addEventListener("click", function (e) {
    var t = e.target.closest(ACTIONS);
    if (!t || !layer.contains(t)) {
      if (!e.target.closest(".gd-search")) gdHideResults();
      if (el.classList.contains("is-menu") && !tutPhone() && e.target.closest(".gd-main")) gdMenu(false);
      return;
    }
    e.preventDefault();
    if (Date.now() - tut.lastTouchPress < 700) return;
    act(t);
  });
  var start = null;
  layer.addEventListener("touchstart", function (e) {
    var p = e.changedTouches[0];
    start = { x: p.clientX, y: p.clientY };
  }, { passive: true });
  layer.addEventListener("touchend", function (e) {
    var p = e.changedTouches[0];
    var s = start;
    start = null;
    var t = e.target.closest && e.target.closest(ACTIONS);
    if (!t || !s || Math.abs(p.clientX - s.x) > 12 || Math.abs(p.clientY - s.y) > 12) return;
    tut.lastTouchPress = Date.now();
    if (e.cancelable) e.preventDefault();
    act(t);
  });

  var q = el.querySelector("#gd-q");
  q.addEventListener("input", function () {
    gdSearch(q.value);
  });
  q.addEventListener("focus", function () {
    if (q.value.trim()) gdSearch(q.value);
  });
  q.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!tut.hits.length) return;
      tut.hit = (tut.hit + (e.key === "ArrowDown" ? 1 : -1) + tut.hits.length) % tut.hits.length;
      gdMarkHit();
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (tut.hits.length) gdOpenHit(Math.max(0, tut.hit));
    }
  });

  document.addEventListener("keydown", function (e) {
    if (layer.hidden || e.key !== "Escape") return;
    if (tut.zoom) gdZoomClose();
    else if (!el.querySelector("#gd-results").hidden) gdHideResults();
    else if (el.classList.contains("is-menu")) gdMenu(false);
    else closeTutorial();
  });

  gdSetSize(gdSize());
  return el;
}


function gdRenderSide() {
  var read = gdRead();
  var topics = GUIDE_TOPICS.filter(function (t) { return !t.page; });
  var done = topics.filter(function (t) { return read.indexOf(t.id) !== -1; }).length;
  function link(id, label, mark, isRead) {
    var on = tut.page === id;
    return '<button type="button" class="gd-link' + (on ? " is-on" : "") + (isRead && !on ? " is-read" : "") + '" data-gd-go="' + id + '"' +
      (on ? ' aria-current="page"' : "") + '><span class="gd-link__n" aria-hidden="true">' + mark + '</span><span class="gd-link__t">' + label +
      (isRead ? '<span class="gd-sr"> (read)</span>' : "") + "</span></button>";
  }
  var html =
    '<p class="gd-side__label">In this guide</p>' +
    '<div class="gd-prog"><span class="gd-prog__bar"><i style="width:' + Math.round(done / topics.length * 100) + '%"></i></span>' +
    "<span>" + done + " of " + topics.length + " read</span></div>" +
    link("home", "Guide home", tutSvg("home"), false);
  GUIDE_GROUPS.forEach(function (g) {
    html += '<div class="gd-navgroup"><h3>' + gdEsc(g.title) + "</h3>";
    GUIDE_TOPICS.forEach(function (t) {
      if (t.group !== g.id) return;
      var isRead = !t.page && read.indexOf(t.id) !== -1;
      var mark = t.page ? tutSvg(t.icon) : isRead && tut.page !== t.id ? tutSvg("check") : String(topics.indexOf(t) + 1);
      html += link(t.id, gdEsc(t.title), mark, isRead);
    });
    html += "</div>";
  });
  tut.el.querySelector("#gd-side").innerHTML = html;
}

function gdMenu(open) {
  tut.el.classList.toggle("is-menu", open);
  tut.el.querySelector('[data-gd="menu"]').setAttribute("aria-expanded", String(open));
}


function gdShow(id, anchor) {
  gdZoomClose();
  var t = id === "home" ? null : gdTopic(id);
  if (id !== "home" && !t) id = "home";
  tut.page = id;
  gdHideResults();
  gdMenu(false);
  if (t && !t.page) gdMarkRead(id);
  var html = id === "home" ? gdHomeHtml() : t.page === "glossary" ? gdGlossaryHtml(t) : t.page === "faq" ? gdFaqHtml(t) :
    t.page === "reports" ? gdReportsHtml(t) : gdTopicHtml(t);
  tut.main.innerHTML = '<div class="gd-page' + (t && t.warn ? " is-warn" : "") + '">' + html + "</div>";
  gdRenderSide();
  if (t && t.page === "glossary") gdWireGlossary();
  tut.main.scrollTop = 0;
  if (tutPhone()) window.scrollTo(0, 0);
  if (anchor) {
    var target = document.getElementById(anchor);
    if (target) {
      setTimeout(function () {
        gdScrollTo(target);
        target.classList.add("is-flash");
      }, 60);
    }
  }
  try {
    tut.main.focus({ preventScroll: true });
  } catch (e) {}
}

function gdScrollTo(target) {
  if (!target) return;
  try {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (e) {
    target.scrollIntoView();
  }
}

function gdHomeHtml() {
  var read = gdRead();
  var first = GUIDE_TOPICS[0];
  return (
    '<section class="gd-hero">' +
    '<span class="gd-hero__orb gd-hero__orb--a" aria-hidden="true"></span><span class="gd-hero__orb gd-hero__orb--b" aria-hidden="true"></span>' +
    '<div class="gd-hero__copy"><p class="gd-eyebrow">' + tutSvg("book") + "User Guide</p>" +
    "<h1>How can we help you today?</h1>" +
    "<p>Everything you need to use POS Reports, explained step by step in plain words. Pick a task below, search at the top, or read from the beginning.</p>" +
    '<div class="gd-hero__actions">' +
    '<button type="button" class="gd-btn gd-btn--primary" data-gd-go="' + (read.length ? gdNextUnread() : first.id) + '">' +
    (read.length ? "Continue where I left off" : "Start from the beginning") + tutSvg("right") + "</button>" +
    '<button type="button" class="gd-btn gd-btn--ghost" data-gd-go="faq">' + tutSvg("help") + "Questions &amp; answers</button>" +
    "</div></div>" +
    "</section>" +

    '<section class="gd-howto" aria-label="How to use this guide">' +
    '<div class="gd-howto__item">' + tutSvg("menu", "tut-ico gd-howto__icon") + "<p><b>Topics</b> are listed on the left" + (tutPhone() ? " (tap <b>Menu</b>)" : "") + ". A green tick means you’ve read it.</p></div>" +
    '<div class="gd-howto__item">' + tutSvg("abc", "tut-ico gd-howto__icon") + "<p>Words with a <b>dotted underline</b>, like " + W("filter") + ", show their meaning when clicked.</p></div>" +
    '<div class="gd-howto__item">' + tutSvg("play", "tut-ico gd-howto__icon") + "<p>Each topic has a <b>moving picture</b> of the screen. Press <b>Play again</b> to rewatch.</p></div>" +
    '<div class="gd-howto__item"><span class="gd-howto__aa" aria-hidden="true">A<b>A</b></span><p>Make the words bigger with <b>Text size</b> at the top.</p></div>' +
    "</section>" +

    '<h2 class="gd-h2">I want to…</h2>' +
    '<div class="gd-tasks">' +
    GUIDE_TASKS.map(function (k, i) {
      return '<button type="button" class="gd-task" data-gd-go="' + k.to + '" style="animation-delay:' + (i * 60) + 'ms">' +
        '<span class="gd-task__icon">' + tutSvg(k.icon) + "</span><span class=\"gd-task__text\">" + k.text + "</span>" +
        '<span class="gd-task__go">' + tutSvg("right") + "</span></button>";
    }).join("") +
    "</div>" +

    '<h2 class="gd-h2">All topics</h2>' +
    '<div class="gd-groups">' +
    GUIDE_GROUPS.map(function (g, i) {
      return '<section class="gd-group" style="animation-delay:' + (200 + i * 70) + 'ms"><h3><span class="gd-group__icon">' + tutSvg(g.icon) + "</span>" + gdEsc(g.title) + "</h3><ul>" +
        GUIDE_TOPICS.filter(function (t) { return t.group === g.id; }).map(function (t) {
          return '<li><button type="button" data-gd-go="' + t.id + '"><span><b>' + gdEsc(t.title) + "</b><small>" + t.summary + "</small></span>" +
            (read.indexOf(t.id) !== -1 ? '<span class="gd-group__tick" title="Read">' + tutSvg("check") + "</span>" : "") + "</button></li>";
        }).join("") +
        "</ul></section>";
    }).join("") +
    "</div>"
  );
}

function gdNextUnread() {
  var read = gdRead();
  for (var i = 0; i < GUIDE_TOPICS.length; i++) {
    if (!GUIDE_TOPICS[i].page && read.indexOf(GUIDE_TOPICS[i].id) === -1) return GUIDE_TOPICS[i].id;
  }
  return GUIDE_TOPICS[0].id;
}

function gdHeadHtml(t) {
  var reading = GUIDE_TOPICS.filter(function (x) { return !x.page; });
  var i = reading.indexOf(t);
  var g = gdGroup(t.group);
  return (
    '<nav class="gd-crumbs" aria-label="You are here"><button type="button" data-gd-go="home">' + tutSvg("home") + "Guide home</button>" +
    '<span aria-hidden="true">›</span><span>' + gdEsc(g.title) + '</span><span aria-hidden="true">›</span><b>' + gdEsc(t.title) + "</b></nav>" +
    '<header class="gd-head">' +
    '<p class="gd-eyebrow">' + (t.page ? gdEsc(g.title) : "Step " + (i + 1) + " of " + reading.length + " · About " + t.time + " to read") + "</p>" +
    "<h1>" + gdEsc(t.title) + "</h1>" +
    '<p class="gd-lede">' + t.summary + "</p></header>"
  );
}

function gdPagerHtml(t) {
  var i = GUIDE_TOPICS.indexOf(t);
  var prev = GUIDE_TOPICS[i - 1];
  var next = GUIDE_TOPICS[i + 1];
  return (
    '<nav class="gd-pager" aria-label="Previous and next topic">' +
    (prev
      ? '<button type="button" class="gd-pager__btn" data-gd-go="' + prev.id + '">' + tutSvg("left") + "<span><small>Previous</small><b>" + gdEsc(prev.title) + "</b></span></button>"
      : '<button type="button" class="gd-pager__btn" data-gd-go="home">' + tutSvg("left") + "<span><small>Back to</small><b>Guide home</b></span></button>") +
    (next
      ? '<button type="button" class="gd-pager__btn gd-pager__btn--next" data-gd-go="' + next.id + '"><span><small>Next</small><b>' + gdEsc(next.title) + "</b></span>" + tutSvg("right") + "</button>"
      : '<button type="button" class="gd-pager__btn gd-pager__btn--next is-done" data-gd="close"><span><small>All done</small><b>Back to POS Reports</b></span>' + tutSvg("check") + "</button>") +
    "</nav>" +
    '<div class="gd-help">' + tutSvg("help", "tut-ico gd-help__icon") + "<p><b>Still stuck?</b> Try " + gdGo("faq", "Questions &amp; answers") +
    ", look up a word in " + gdGo("glossary", "Words to know") + ", or search at the top of this page.</p>" +
    '<button type="button" class="gd-totop" data-gd="print">' + tutSvg("print") + "Print this page</button>" +
    '<button type="button" class="gd-totop" data-gd="top">' + tutSvg("up") + "Top of page</button></div>"
  );
}

function gdTopicHtml(t) {
  var secs = t.sections.map(function (s, k) {
    return '<section class="gd-sec" id="gd-s-' + t.id + "-" + k + '" style="animation-delay:' + (120 + k * 90) + 'ms">' +
      "<h2>" + s[0] + "</h2>" + s[1] + "</section>";
  }).join("");
  var words = [];
  var re = /data-term="([a-z]+)"/g;
  var m;
  while ((m = re.exec(secs))) if (words.indexOf(m[1]) === -1) words.push(m[1]);
  var toc =
    '<nav class="gd-toc" aria-label="On this page"><b>On this page</b><ol>' +
    t.sections.map(function (s, k) {
      return '<li><button type="button" data-gd-toc="gd-s-' + t.id + "-" + k + '">' + s[0] + "</button></li>";
    }).join("") + "</ol></nav>";
  return (
    gdHeadHtml(t) +
    '<div class="gd-layout' + (t.demo ? " has-demo" : "") + '">' +
    (t.demo ? gdDemosHtml(t) : "") +
    '<div class="gd-content">' + toc + secs +
    (words.length
      ? '<section class="gd-words"><h2>Words on this page</h2><p>Click a word to see what it means.</p><div class="gd-words__list">' +
        words.map(function (k) { return W(k); }).join("") + "</div></section>"
      : "") +
    "</div></div>" +
    gdPagerHtml(t)
  );
}

function gdDemoList(t) {
  if (!t || !t.demo) return [];
  return [{ label: "Start to finish", html: t.demo }].concat(t.demos || []);
}

function gdDemosHtml(t) {
  var list = gdDemoList(t);
  var multi = list.length > 1;
  return '<div class="gd-demos' + (multi ? " is-multi" : "") + '">' + list.map(function (d, i) {
    var title = multi ? d.label : "Watch how it works";
    return '<aside class="gd-demo" data-gd-box="' + i + '" aria-label="Animated example: ' + gdEsc(title) + '" style="animation-delay:' + (150 + i * 120) + 'ms">' +
      '<div class="gd-demo__head"><span>' + tutSvg("play") + title + "</span>" +
      '<button type="button" class="gd-demo__replay" data-gd="replay">' + tutSvg("refresh") + "Play again</button></div>" +
      '<div class="gd-demo__view">' +
      '<div class="gd-demo__stage" aria-hidden="true">' + d.html + "</div>" +
      '<button type="button" class="gd-demo__enlarge" data-gd="enlarge" title="Watch it bigger">' + tutSvg("expand") + "Enlarge</button>" +
      "</div>" +
      '<p class="gd-demo__note">This is a moving picture of the screen, not the real report. Clicking it won’t change anything.</p></aside>';
  }).join("") + "</div>";
}

function gdDemoBox(from) {
  if (typeof from === "number") return tut.main.querySelector('.gd-demo[data-gd-box="' + from + '"]');
  return (from && from.closest && from.closest(".gd-demo")) || tut.main.querySelector(".gd-demo");
}

function gdDemoTab(n) {
  var box = gdDemoBox(n);
  if (!box) return;
  gdReplay(box);
  var r = box.getBoundingClientRect();
  if (r.top < 0 || r.bottom > window.innerHeight) gdScrollTo(box);
}

function gdReplay(from) {
  var box = gdDemoBox(from);
  var stage = box && box.querySelector(".gd-demo__stage");
  if (!stage) return;
  var html = stage.innerHTML;
  stage.innerHTML = "";
  void stage.offsetWidth;
  stage.innerHTML = html;
}

function gdZoomOpen(opener) {
  var box = gdDemoBox(opener);
  var stage = box && box.querySelector(".gd-demo__stage");
  if (!stage) return;
  var title = box.querySelector(".gd-demo__head > span").textContent;
  gdZoomClose();
  var z = document.createElement("div");
  z.className = "gd-zoom";
  z.setAttribute("role", "dialog");
  z.setAttribute("aria-modal", "true");
  z.setAttribute("aria-label", "Animated example, enlarged");
  z.innerHTML =
    '<div class="gd-zoom__box">' +
    '<div class="gd-demo__head"><span>' + tutSvg("play") + gdEsc(title) + "</span>" +
    '<div class="gd-demo__btns">' +
    '<button type="button" class="gd-demo__replay" data-gd="zoom-replay">' + tutSvg("refresh") + "Play again</button>" +
    '<button type="button" class="gd-demo__replay gd-zoom__close" data-gd="zoom-close">' + tutSvg("x") + "Close</button></div></div>" +
    '<div class="gd-zoom__stage" aria-hidden="true"><div class="gd-zoom__fit">' + stage.innerHTML + "</div></div>" +
    '<p class="gd-demo__note">This is a moving picture of the screen, not the real report. Clicking it won’t change anything.</p>' +
    "</div>";
  z.addEventListener("click", function (e) {
    if (!e.target.closest(".gd-zoom__box")) gdZoomClose();
  });
  tut.el.appendChild(z);
  tut.zoom = { el: z, opener: opener };
  gdZoomFit();
  window.addEventListener("resize", gdZoomFit);
  var btn = z.querySelector(".gd-zoom__close");
  if (btn) btn.focus();
}

function gdZoomFit() {
  if (!tut.zoom) return;
  var fit = tut.zoom.el.querySelector(".gd-zoom__fit");
  fit.style.zoom = "1";
  var w = fit.offsetWidth || 1;
  var h = fit.offsetHeight || 1;
  var scale = Math.min((window.innerWidth - 120) / w, (window.innerHeight - 230) / h, 3);
  fit.style.zoom = String(Math.max(1, Math.round(scale * 100) / 100));
}

function gdZoomPlay() {
  if (!tut.zoom) return;
  var fit = tut.zoom.el.querySelector(".gd-zoom__fit");
  var html = fit.innerHTML;
  fit.innerHTML = "";
  void fit.offsetWidth;
  fit.innerHTML = html;
}

function gdZoomClose() {
  if (!tut.zoom) return;
  var z = tut.zoom;
  tut.zoom = null;
  window.removeEventListener("resize", gdZoomFit);
  if (z.el.parentNode) z.el.parentNode.removeChild(z.el);
  if (z.opener && document.body.contains(z.opener)) z.opener.focus();
}

function gdGlossaryHtml(t) {
  var keys = Object.keys(GUIDE_WORDS).sort(function (a, b) {
    return GUIDE_WORDS[a].word.localeCompare(GUIDE_WORDS[b].word);
  });
  var letters = [];
  var list = "";
  keys.forEach(function (k) {
    var L = GUIDE_WORDS[k].word.charAt(0).toUpperCase();
    if (letters.indexOf(L) === -1) {
      if (letters.length) list += "</dl></div>";
      letters.push(L);
      list += '<div class="gd-gl__letter" id="gd-l-' + L + '"><h2>' + L + "</h2><dl>";
    }
    list += '<div class="gd-gl__item" id="gd-w-' + k + '" data-text="' + gdEsc((GUIDE_WORDS[k].word + " " + GUIDE_WORDS[k].def).toLowerCase()) + '">' +
      "<dt>" + gdEsc(GUIDE_WORDS[k].word) + "</dt><dd>" + gdEsc(GUIDE_WORDS[k].def) + "</dd></div>";
  });
  list += "</dl></div>";
  return (
    gdHeadHtml(t) +
    '<div class="gd-gl__tools">' +
    '<label class="gd-gl__find">' + tutSvg("search") + '<span class="gd-sr">Find a word</span><input id="gd-gl-q" type="search" autocomplete="off" placeholder="Type a word, e.g. UPC" /></label>' +
    '<div class="gd-az" aria-label="Jump to a letter">' +
    letters.map(function (L) { return '<button type="button" data-gd-letter="' + L + '">' + L + "</button>"; }).join("") +
    "</div></div>" +
    '<p class="gd-gl__none" id="gd-gl-none" hidden>No word matches that. Try fewer letters.</p>' +
    '<div class="gd-gl">' + list + "</div>" +
    gdPagerHtml(t)
  );
}

function gdWireGlossary() {
  var q = tut.main.querySelector("#gd-gl-q");
  q.addEventListener("input", function () {
    var v = q.value.trim().toLowerCase();
    var any = false;
    [].forEach.call(tut.main.querySelectorAll(".gd-gl__letter"), function (box) {
      var shown = 0;
      [].forEach.call(box.querySelectorAll(".gd-gl__item"), function (item) {
        var on = !v || item.getAttribute("data-text").indexOf(v) !== -1;
        item.hidden = !on;
        if (on) shown++;
      });
      box.hidden = !shown;
      if (shown) any = true;
    });
    tut.main.querySelector("#gd-gl-none").hidden = any;
  });
}

function gdFaqHtml(t) {
  return (
    gdHeadHtml(t) +
    '<div class="gd-faq">' +
    GUIDE_FAQ.map(function (f, i) {
      return '<details class="gd-faq__item" id="gd-faq-' + i + '" style="animation-delay:' + (i * 40) + 'ms"><summary><span>' + f[0] + "</span>" + tutSvg("chev", "tut-ico gd-faq__chev") + "</summary>" +
        '<div class="gd-faq__a"><p>' + f[1] + "</p></div></details>";
    }).join("") +
    "</div>" +
    gdPagerHtml(t)
  );
}

function gdReportsHtml(t) {
  var list = typeof REPORTS !== "undefined" ? REPORTS : [];
  return (
    gdHeadHtml(t) +
    '<div class="gd-box gd-box--tip">' + tutSvg("bulb", "tut-ico gd-box__icon") + "<div><b>How to open one</b><p>Go to the Report Library on the home page and click the report’s tile. Not sure which you need? Search the library by topic or column name.</p>" +
    '<button type="button" class="gd-btn gd-btn--primary gd-btn--sm" data-gd="library">Go to the Report Library' + tutSvg("right") + "</button></div></div>" +
    '<div class="gd-reports">' +
    list.map(function (r, i) {
      return '<article class="gd-report" style="animation-delay:' + (i * 50) + 'ms"><h3>' + gdEsc(r.title) + "</h3>" +
        '<p class="gd-report__tags">' + (r.themes || []).map(function (th) { return "<span>" + gdEsc(th) + "</span>"; }).join("") + "</p>" +
        "<p>" + gdEsc(r.description) + "</p>" +
        (r.points ? "<ul>" + r.points.map(function (p) { return "<li>" + gdEsc(p) + "</li>"; }).join("") + "</ul>" : "") +
        "</article>";
    }).join("") +
    "</div>" +
    gdPagerHtml(t)
  );
}


function gdToggleWord(btn, key) {
  var block = btn.closest("li, p, .gd-words__list, dd") || btn.parentNode;
  var open = btn.getAttribute("aria-expanded") === "true";
  [].forEach.call(tut.main.querySelectorAll(".gd-def"), function (d) {
    d.parentNode.removeChild(d);
  });
  [].forEach.call(tut.main.querySelectorAll('.gd-term[aria-expanded="true"]'), function (b) {
    b.setAttribute("aria-expanded", "false");
  });
  if (open) return;
  var w = GUIDE_WORDS[key];
  if (!w) return;
  var def = document.createElement("div");
  def.className = "gd-def";
  def.setAttribute("data-for", key);
  def.setAttribute("role", "note");
  def.innerHTML =
    '<span class="gd-def__icon">' + tutSvg("abc") + "</span>" +
    "<div><b>" + gdEsc(w.word) + "</b><p>" + gdEsc(w.def) + "</p>" +
    (tut.page !== "glossary" ? '<button type="button" class="gd-inlink" data-gd-go="glossary">See all words</button>' : "") + "</div>" +
    '<button type="button" class="gd-def__x" data-gd="word-x" aria-label="Close meaning">×</button>';
  block.parentNode.insertBefore(def, block.nextSibling);
  btn.setAttribute("aria-expanded", "true");
}


function gdPlain(html) {
  var d = document.createElement("div");
  d.innerHTML = html;
  return (d.textContent || "").replace(/\s+/g, " ").trim();
}

var gdIndex = null;

function gdBuildIndex() {
  gdIndex = [];
  GUIDE_TOPICS.forEach(function (t) {
    var body = t.sections ? t.sections.map(function (s) { return s[0] + ". " + s[1]; }).join(" ") : "";
    if (t.page === "faq") body = GUIDE_FAQ.map(function (f) { return f[0] + " " + f[1]; }).join(" ");
    gdIndex.push({
      to: t.id, title: t.title, where: gdGroup(t.group).title, kw: (t.keywords || "").toLowerCase(),
      text: gdPlain(t.summary + " " + body)
    });
  });
  GUIDE_FAQ.forEach(function (f, i) {
    gdIndex.push({ to: "faq", anchor: "gd-faq-" + i, title: f[0], where: "Questions & answers", kw: "", text: gdPlain(f[1]) });
  });
  Object.keys(GUIDE_WORDS).forEach(function (k) {
    gdIndex.push({ to: "glossary", anchor: "gd-w-" + k, title: GUIDE_WORDS[k].word, where: "Words to know", kw: "", text: GUIDE_WORDS[k].def });
  });
}

function gdSearch(raw) {
  if (!gdIndex) gdBuildIndex();
  var box = tut.el.querySelector("#gd-results");
  var words = raw.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return gdHideResults();
  var hits = [];
  gdIndex.forEach(function (it) {
    var title = it.title.toLowerCase();
    var text = it.text.toLowerCase();
    var score = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var s = (title.indexOf(w) !== -1 ? 10 : 0) + (it.kw.indexOf(w) !== -1 ? 6 : 0) + (text.indexOf(w) !== -1 ? 1 : 0);
      if (!s) return;
      score += s;
    }
    hits.push({ it: it, score: score + (it.to === "glossary" ? -2 : 0) });
  });
  hits.sort(function (a, b) { return b.score - a.score; });
  tut.hits = hits.slice(0, 8).map(function (h) { return h.it; });
  tut.hit = -1;
  box.hidden = false;
  if (!tut.hits.length) {
    box.innerHTML = '<p class="gd-results__none">Nothing found for “' + gdEsc(raw.trim()) + "”. Try a simpler word, like <b>excel</b>, <b>reset</b>, <b>filter</b> or <b>weather</b>, or open " +
      '<button type="button" class="gd-inlink" data-gd-go="faq">Questions &amp; answers</button>.</p>';
    return;
  }
  box.innerHTML = tut.hits.map(function (it, i) {
    return '<button type="button" class="gd-hit" role="option" data-gd-hit="' + i + '"><b>' + gdMark(it.title, words) + "</b>" +
      "<small>" + gdEsc(it.where) + "</small><span>" + gdSnippet(it.text, words) + "</span></button>";
  }).join("");
}

function gdMark(text, words) {
  var out = gdEsc(text);
  words.forEach(function (w) {
    var safe = gdEsc(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp("(" + safe + ")(?![^<]*>)", "gi"), "<mark>$1</mark>");
  });
  return out;
}

function gdSnippet(text, words) {
  var low = text.toLowerCase();
  var at = -1;
  for (var i = 0; i < words.length && at === -1; i++) at = low.indexOf(words[i]);
  if (at === -1) at = 0;
  var from = Math.max(0, at - 40);
  var s = text.slice(from, from + 120);
  return (from ? "…" : "") + gdMark(s, words) + (from + 120 < text.length ? "…" : "");
}

function gdMarkHit() {
  [].forEach.call(tut.el.querySelectorAll(".gd-hit"), function (b, i) {
    b.classList.toggle("is-on", i === tut.hit);
    b.setAttribute("aria-selected", String(i === tut.hit));
    if (i === tut.hit) b.scrollIntoView({ block: "nearest" });
  });
}

function gdOpenHit(i) {
  var it = tut.hits[i];
  if (!it) return;
  tut.el.querySelector("#gd-q").value = "";
  gdShow(it.to, it.anchor);
  if (it.anchor && it.anchor.indexOf("gd-faq-") === 0) {
    var d = document.getElementById(it.anchor);
    if (d) d.open = true;
  }
}

function gdHideResults() {
  if (!tut.el) return;
  var box = tut.el.querySelector("#gd-results");
  box.hidden = true;
  box.innerHTML = "";
  tut.hits = [];
  tut.hit = -1;
}


function closeTutorial() {
  if (!tut.layer || tut.layer.hidden) return;
  gdZoomClose();
  tut.layer.hidden = true;
  document.documentElement.classList.remove("is-tutorial");
  if (tutPhone()) window.scrollTo(0, tut.scrollY);
  if (tut.opener && document.contains(tut.opener)) {
    try {
      tut.opener.focus({ preventScroll: true });
    } catch (e) {
      tut.opener.focus();
    }
  }
}

function openTutorial(opener) {
  if (!tut.el) buildTutorial();
  tut.opener = opener || null;
  tut.scrollY = window.pageYOffset || 0;
  document.documentElement.classList.add("is-tutorial");
  tut.layer.hidden = false;
  var want = opener && opener.getAttribute && opener.getAttribute("data-tutorial");
  gdShow(want && gdTopic(want) ? want : "home");
  window.scrollTo(0, tutPhone() ? 0 : tut.scrollY);
  try {
    localStorage.setItem(TUTORIAL_SEEN_KEY, "1");
  } catch (e) {
  }
  var badge = document.querySelector(".card--tutorial .card__new");
  if (badge && badge.parentNode) badge.parentNode.removeChild(badge);
}

document.addEventListener("click", function (e) {
  var t = e.target.closest && e.target.closest("[data-tutorial]");
  if (t) openTutorial(t);
});
