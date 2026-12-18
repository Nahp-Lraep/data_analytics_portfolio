var REPORTS = [
  {
    id: "member-performance",
    title: "Member Performance: POS and PartnerCo",
    description: "Each member's sales, store averages, share of total and change vs last year.",
    points: [
      "POS sales and store averages by member",
      "PartnerCo POS sales and share of total",
      "Change vs last year, comp or all sales"
    ],
    themes: ["Members"],
    icon: "users",
    url: "MemberPerformance/index.html"
  },
  {
    id: "partnerco-pct",
    title: "PartnerCo Item Sales %",
    description: "PartnerCo Item Sales as a share of total POS sales over the last 30, 90 and 365 days.",
    points: [
      "PartnerCo item sales as a % of total POS",
      "Last 30, 90 and 365 days side by side",
      "Filter by department, class or core item"
    ],
    themes: ["Members"],
    icon: "percent",
    url: "PartnerCoItemSalesPct/index.html"
  },
  {
    id: "upc-by-member",
    title: "UPC Sales & Units by Member",
    description: "Sales dollars and units for each UPC, broken out by member.",
    points: [
      "Sales $ or units for each UPC",
      "Split by member, with the ABC total",
      "the main DC on-hand units"
    ],
    themes: ["Members", "Sales Trends"],
    icon: "barcode",
    url: "UPCSalesUnitsbyMember/index.html"
  },

  {
    id: "partnerco-trend",
    title: "PartnerCo Sales Trend",
    description: "Member sales of PartnerCo items vs ABC purchases, by month or week, 2025 through last month.",
    points: [
      "Member PartnerCo item sales vs ABC purchases",
      "By month or week, Jan 2025 to last month",
      "Track year-over-year performance"
    ],
    themes: ["Sales Trends"],
    icon: "trend",
    url: "PartnerCoSalesTrend/index.html"
  },
  {
    id: "pos-trend",
    title: "POS Sales Trend",
    isNew: true,
    description: "POS sales over time by day, week or month, with last year as a second line and plain-English readings of the trend.",
    points: [
      "POS sales by day, week or month",
      "Retail $, units, COGS, margin and more",
      "Last year on the same chart"
    ],
    themes: ["Sales Trends"],
    icon: "trend",
    url: "POSSalesTrend/index.html"
  },
  {
    id: "upc-vs-ly",
    title: "UPC Sales vs Last Year",
    description: "UPC-level sales compared with the same period last year.",
    points: [
      "Item-level POS sales, units and members",
      "Selected period vs same dates last year",
      "Filter by program, brand or region"
    ],
    themes: ["Sales Trends"],
    icon: "compare",
    url: "UPCSalesvsLY/index.html"
  },
  {
    id: "drilldown",
    title: "Drilldown Report",
    isNew: true,
    description: "Drill from member to store, business unit, class, subclass and item, sorted by the KPI that matters most.",
    points: [
      "Drill from member down to item",
      "Sales, COGS, margin and units",
      "Compare to last year, comp or all sales"
    ],
    themes: ["Sales Trends", "Members"],
    icon: "drill",
    url: "Drilldown/index.html"
  },
  {
    id: "category-overview",
    title: "Category Overview",
    isNew: true,
    description: "Sales this year vs last year by business unit, daily sales pulse, region map, top 10 leaderboards and member share.",
    points: [
      "TY vs LY sales and business unit growth",
      "Daily sales pulse and sales by region",
      "Top 10 suppliers, brands and items"
    ],
    themes: ["Sales Trends", "Members"],
    icon: "chart",
    url: "CategoryOverview/index.html#page=overview"
  },
  {
    id: "program-one-pagers",
    title: "Trade Show Program Summary",
    isNew: true,
    description: "A printable one-page summary for each PartnerCo program and brand.",
    points: [
      "One page for each program and brand",
      "Search by program or brand name",
      "Print or save it as a PDF"
    ],
    themes: ["Programs"],
    icon: "print",
    url: "CategoryOverview/index.html#page=onepagers"
  },
  {
    id: "diy-program-summary",
    title: "DIY Program Summary",
    isNew: true,
    description: "Build your own printable one-pager for a program and brand: pick the colors, add a banner picture, then print.",
    points: [
      "Program and brand purchases, last 52 weeks",
      "Your own colors and banner picture",
      "Print or save it as a PDF"
    ],
    themes: ["Programs"],
    icon: "clipboard",
    url: "MarketingItemOnePager/index.html"
  },

  {
    id: "member-gaps",
    title: "Member Purchase Gaps",
    description: "PartnerCo items members sell in store but don't buy from PartnerCo.",
    points: [
      "PartnerCo items members sell but don't buy",
      "PartnerCo purchases vs in-store sales",
      "the main DC on-hand units per item"
    ],
    themes: ["Gap Analysis", "Members"],
    icon: "gap",
    url: "MemberPurchaseGaps/index.html"
  },
  {
    id: "partnerco-gaps",
    title: "PartnerCo Sales Gaps",
    description: "PartnerCo items a member doesn't buy through PartnerCo or sell in stores, while other members do.",
    points: [
      "PartnerCo items a member doesn't buy or sell",
      "Compared with what all members buy",
      "the main DC on-hand units per item"
    ],
    themes: ["Gap Analysis", "Sales Trends"],
    icon: "search",
    url: "PartnerCoSalesGap/index.html"
  },

  {
    id: "item-retail",
    title: "Item Retail",
    description: "Average, max and min retail price by item, across PartnerCo members.",
    points: [
      "Average, max and min retail by item",
      "Each member's retail side by side",
      "MSRP and ABC WH member price"
    ],
    themes: ["Item Pricing"],
    icon: "tag",
    url: "ItemRetail/index.html"
  },
  {
    id: "item-cost",
    title: "Item Cost",
    description: "Supplier cost and landed cost by item, across PartnerCo members.",
    points: [
      "Landed cost by item over the POS period",
      "Each member's latest supplier cost",
      "MSRP and ABC WH member price"
    ],
    themes: ["Item Pricing"],
    icon: "receipt",
    url: "ItemCost/index.html"
  },

  {
    id: "region-map",
    title: "Region Map",
    description: "Member stores by city and POS region, with live weather hazards and the stores near them.",
    points: [
      "Member stores by city and POS region",
      "Live weather hazards on the map",
      "Stores within 25 miles of a hazard"
    ],
    themes: ["Regional", "Weather"],
    icon: "map",
    url: "RegionMap/index.html"
  }
];

var ICONS = {
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0"/><path d="M16 4.5a3.5 3.5 0 010 7"/><path d="M18 14a6.5 6.5 0 013.5 6"/>',
  percent: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  barcode: '<path d="M3 5v14"/><path d="M7 5v14"/><path d="M10 5v14"/><path d="M14 5v14"/><path d="M17 5v14"/><path d="M21 5v14"/>',
  compare: '<path d="M5 20V11"/><path d="M9 20V6"/><path d="M15 20v-6"/><path d="M19 20V9"/><path d="M3 20h18"/>',
  gap: '<path d="M3 12h5"/><path d="M16 12h5"/><path d="M8 7v10"/><path d="M16 7v10"/><path d="M11 12h2" stroke-dasharray="1 2"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/><path d="M8.5 11h5"/>',
  tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z"/><path d="M9 8h6"/><path d="M9 12h6"/><path d="M9 16h3"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14"/><path d="M15 6v14"/>',
  drill: '<path d="M12 3l9 4.5-9 4.5-9-4.5z"/><path d="M3 12l9 4.5 9-4.5"/><path d="M3 16.5L12 21l9-4.5"/>',
  chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M9 10h6"/><path d="M9 14h6"/><path d="M9 18h3"/>',
  print: '<path d="M7 8V3h10v5"/><rect x="3" y="8" width="18" height="9" rx="2"/><path d="M7 14h10v7H7z"/><path d="M17.5 11h.01"/>'
};

var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>';

var state = { query: "", category: "All" };

var els = {
  grid: document.getElementById("grid"),
  chips: document.getElementById("chips"),
  count: document.getElementById("count"),
  empty: document.getElementById("empty"),
  emptyTerm: document.getElementById("empty-term"),
  reset: document.getElementById("reset"),
  toast: document.getElementById("toast"),
  recentList: document.getElementById("recent-list"),
  recentClear: document.getElementById("recent-clear"),
  savedList: document.getElementById("saved-list"),
  recentCount: document.getElementById("recent-count"),
  savedCount: document.getElementById("saved-count"),
  statSaved: document.getElementById("stat-saved")
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, function (ch) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
  });
}

function themesOf(report) {
  if (Array.isArray(report.themes)) return report.themes;
  var single = report.theme || report.category;
  return single ? [single] : [];
}

function categories() {
  var seen = ["All"];
  REPORTS.forEach(function (r) {
    themesOf(r).forEach(function (t) {
      if (seen.indexOf(t) === -1) seen.push(t);
    });
  });
  return seen;
}

function tagsFor(report) {
  var themes = themesOf(report).slice();
  var i = themes.indexOf(state.category);
  if (i > 0) themes.unshift(themes.splice(i, 1)[0]);
  return themes;
}

function renderChips() {
  els.chips.innerHTML = categories()
    .map(function (cat) {
      return (
        '<button type="button" class="chip" role="tab" data-category="' + escapeHtml(cat) + '" aria-selected="' +
        (cat === state.category) + '">' + escapeHtml(cat) + "</button>"
      );
    })
    .join("");
}

function matches(report) {
  var themes = themesOf(report);
  if (state.category !== "All" && themes.indexOf(state.category) === -1) return false;
  if (!state.query) return true;
  var haystack = (report.title + " " + report.description + " " + (report.points || []).join(" ") + " " + themes.join(" ")).toLowerCase();
  return haystack.indexOf(state.query.toLowerCase()) !== -1;
}

var WARN_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5L2.5 20h19L12 3.5z"/><path d="M12 10v4.5"/><path d="M12 17.2v.3"/></svg>';

var TUTORIAL_WORDS = "user guide user tutorial help guidehow to filters select all starting with recent saved favorites clear all refresh start here region map weather phone desktop view toggle mobile export excel csv download words glossary questions answers faq";

function tutorialTileHtml() {
  if (state.query && TUTORIAL_WORDS.indexOf(state.query.toLowerCase()) === -1) return "";
  var seen = false;
  try {
    seen = localStorage.getItem("posreports.tutorialSeen") === "1";
  } catch (e) {}
  return (
    '<button type="button" class="card card--tutorial" data-tutorial>' +
    (seen ? "" : '<span class="card__new">New</span>') +
    '<div class="card__top">' +
    '<span class="card__icon"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M10 8.5l5.5 3.5-5.5 3.5z"/></svg></span>' +
    '<span class="card__heading"><h3 class="card__title">User Guide</h3>' +
    '<span class="card__tags"><span class="card__tag">Start here</span></span></span>' +
    "</div>" +
    '<p class="card__desc">Step-by-step help in plain words: filters, exporting to Excel, Recent &amp; Saved filters, the Region Map, a list of words explained, and answers to common questions.</p>' +
    '<span class="card__cta">Open the guide ' + ARROW + "</span>" +
    "</button>"
  );
}

function renderGrid() {
  var visible = REPORTS.filter(matches);

  els.grid.innerHTML = tutorialTileHtml() + visible
    .map(function (r, i) {
      var index = REPORTS.indexOf(r);
      return (
        '<button type="button" class="card' + (r.url ? "" : " is-disabled") + (r.needsFix ? " has-warn" : "") + (r.isNew ? " is-new" : "") + '" data-index="' + index + '"' +
        (r.url ? (r.needsFix ? ' title="' + escapeHtml(r.needsFix) + '"' : "") : ' aria-disabled="true" title="Coming soon"') +
        ' style="animation-delay:' + i * 40 + 'ms">' +
        (r.isNew ? '<span class="card__new">New</span>' : "") +
        (r.needsFix
          ? '<span class="card__warn" role="img" aria-label="Needs fix: ' + escapeHtml(r.needsFix) + '">' + WARN_ICON + "</span>"
          : "") +
        '<div class="card__top">' +
        '<span class="card__icon"><svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[r.icon] || ICONS.chart) + "</svg></span>" +
        '<span class="card__heading">' +
        '<h3 class="card__title">' + escapeHtml(r.title) + "</h3>" +
        '<span class="card__tags">' +
        tagsFor(r)
          .map(function (t, ti) {
            return '<span class="card__tag' + (ti ? " card__tag--secondary" : "") + '">' + escapeHtml(t) + "</span>";
          })
          .join("") +
        "</span>" +
        "</span>" +
        "</div>" +
        (r.points && r.points.length
          ? '<ul class="card__points">' +
            r.points
              .map(function (p) {
                return "<li>" + escapeHtml(p) + "</li>";
              })
              .join("") +
            "</ul>"
          : '<p class="card__desc">' + escapeHtml(r.description) + "</p>") +
        (r.url
          ? '<span class="card__cta">Open report ' + ARROW + "</span>"
          : '<span class="card__cta card__cta--soon">Coming soon</span>') +
        "</button>"
      );
    })
    .join("");

  els.count.textContent = visible.length + " of " + REPORTS.length + " reports";
  els.empty.hidden = visible.length > 0;
  els.emptyTerm.textContent = state.query ? "“" + state.query + "”" : "this filter";
}

var toastTimer;
function hideToast() {
  els.toast.classList.remove("is-visible");
}

function showToast(message, actionLabel, action) {
  els.toast.textContent = message;
  if (actionLabel && action) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toast__action";
    btn.textContent = actionLabel;
    btn.addEventListener("click", function () {
      action();
      hideToast();
    });
    els.toast.appendChild(btn);
  }
  els.toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, actionLabel ? 5000 : 2600);
}


var SAVED_MAX = 30;

function storageKey(kind) {
  var user = window.domo && domo.env && domo.env.userId ? domo.env.userId : "local";
  return "posreports." + kind + "." + user;
}

function readList(kind) {
  try {
    var list = JSON.parse(localStorage.getItem(storageKey(kind)) || "[]");
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function writeList(kind, list) {
  try {
    localStorage.setItem(storageKey(kind), JSON.stringify(list));
  } catch (e) {}
}

var RECENT = "recentFilters";
var SAVED = "savedFilters";

function findReportById(id) {
  return REPORTS.filter(function (r) {
    return r.id === id;
  })[0];
}

function timeAgo(ms) {
  var s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return "just now";
  var m = Math.round(s / 60);
  if (m < 60) return m + " min ago";
  var h = Math.round(m / 60);
  if (h < 24) return h + " hr ago";
  var d = Math.round(h / 24);
  return d === 1 ? "yesterday" : d + " days ago";
}

function valuesSummary(values) {
  if (values.length === 1) return values[0];
  if (values.length <= 3) return values.join(", ");
  return values.slice(0, 2).join(", ") + " +" + (values.length - 2) + " more";
}

function usable(list) {
  return list.filter(function (r) {
    var rep = findReportById(r.reportId);
    return rep && rep.url && Array.isArray(r.values) && r.values.length;
  });
}

function savedSigs() {
  var sigs = {};
  readList(SAVED).forEach(function (r) {
    sigs[r.sig] = true;
  });
  return sigs;
}

function filterTile(r, kind, isSaved) {
  var count = r.values.length > 1 ? " (" + r.values.length + ")" : "";
  var when = kind === SAVED ? "saved " + timeAgo(r.savedAt || r.at) : timeAgo(r.at);
  var star =
    kind === RECENT
      ? '<button type="button" class="recent__star' + (isSaved ? " is-on" : "") + '" data-star="' + escapeHtml(r.id) + '"' +
        ' aria-pressed="' + isSaved + '" title="' + (isSaved ? "Saved – click to unsave" : "Save this filter") + '">' +
        (isSaved ? "★" : "☆") + "</button>"
      : "";
  return (
    '<li class="recent__item' + (kind === SAVED ? " is-saved" : "") + '">' +
    '<button type="button" class="recent__open" data-open="' + escapeHtml(r.id) + '" data-kind="' + kind + '" title="' +
    escapeHtml(r.filterLabel + ": " + r.values.join(", ")) + '">' +
    '<span class="recent__label">' + escapeHtml(r.filterLabel) + escapeHtml(count) + "</span>" +
    '<span class="recent__values">' + escapeHtml(valuesSummary(r.values)) + "</span>" +
    '<span class="recent__meta">' + escapeHtml(r.reportTitle) + " · " + escapeHtml(when) + "</span>" +
    "</button>" +
    star +
    '<button type="button" class="recent__remove" data-remove="' + escapeHtml(r.id) + '" data-kind="' + kind + '" aria-label="Remove">×</button>' +
    "</li>"
  );
}

function emptyState(icon, title, text) {
  var svg = icon === "star"
    ? '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>'
    : '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>';
  return (
    '<li class="recent__empty">' +
    '<span class="recent__empty-icon" aria-hidden="true"><svg viewBox="0 0 24 24">' + svg + "</svg></span>" +
    '<strong>' + escapeHtml(title) + "</strong>" +
    "<span>" + escapeHtml(text) + "</span>" +
    "</li>"
  );
}

function renderFilterLists() {
  var recent = usable(readList(RECENT));
  var saved = usable(readList(SAVED));
  var sigs = savedSigs();

  els.recentClear.hidden = !recent.length;
  els.recentList.innerHTML = recent.length
    ? recent.map(function (r) {
        return filterTile(r, RECENT, !!sigs[r.sig]);
      }).join("")
    : emptyState("clock", "No recent filters yet", "Filters you apply in a report show up here, so you can jump back with one click.");

  els.savedList.innerHTML = saved.length
    ? saved.map(function (r) {
        return filterTile(r, SAVED, true);
      }).join("")
    : emptyState("star", "Nothing saved yet", "Click ☆ on a recent filter to keep it here.");
  els.recentCount.textContent = recent.length || "";
  els.savedCount.textContent = saved.length || "";
  els.statSaved.textContent = saved.length;
}

function toggleSaved(id) {
  var entry = readList(RECENT).filter(function (r) {
    return r.id === id;
  })[0];
  if (!entry) return;
  var saved = readList(SAVED);
  var exists = saved.some(function (r) {
    return r.sig === entry.sig;
  });
  if (exists) {
    saved = saved.filter(function (r) {
      return r.sig !== entry.sig;
    });
    showToast("Removed from saved filters.");
  } else {
    if (saved.length >= SAVED_MAX) {
      showToast("You can keep up to " + SAVED_MAX + " saved filters. Remove one first.");
      return;
    }
    saved.unshift(Object.assign({}, entry, { savedAt: Date.now() }));
    showToast("Filter saved.");
  }
  writeList(SAVED, saved);
  renderFilterLists();
}

function openFilter(id, kind) {
  var entry = readList(kind).filter(function (r) {
    return r.id === id;
  })[0];
  var report = entry && findReportById(entry.reportId);
  if (!report || !report.url) {
    showToast("That report isn’t available.");
    return;
  }
  goToBundledReport(bundledHref(report.url, "recent=" + encodeURIComponent(id)));
}

function goToBundledReport(href) {
  if (window.POSFullscreen && window.POSFullscreen.openInFrame &&
      window.POSFullscreen.openInFrame(href, renderFilterLists)) return;
  markOpeningReport();
  window.location.href = href;
}

function bundledHref(url, hash) {
  var i = url.indexOf("#");
  var base = i < 0 ? url : url.slice(0, i);
  var h = i < 0 ? "" : url.slice(i + 1);
  if (hash) h = h ? h + "&" + hash : hash;
  return base + window.location.search + (h ? "#" + h : "");
}

function wireFilterLists() {
  renderFilterLists();
  function onClick(e) {
    var remove = e.target.closest("[data-remove]");
    if (remove) {
      var kind = remove.getAttribute("data-kind");
      var id = remove.getAttribute("data-remove");
      writeList(kind, readList(kind).filter(function (r) {
        return r.id !== id;
      }));
      renderFilterLists();
      return;
    }
    var star = e.target.closest("[data-star]");
    if (star) {
      toggleSaved(star.getAttribute("data-star"));
      return;
    }
    var open = e.target.closest("[data-open]");
    if (open) openFilter(open.getAttribute("data-open"), open.getAttribute("data-kind"));
  }
  els.recentList.addEventListener("click", onClick);
  els.savedList.addEventListener("click", onClick);
  els.recentClear.addEventListener("click", function () {
    writeList(RECENT, []);
    renderFilterLists();
  });
  window.addEventListener("storage", function (e) {
    if (e.key === storageKey(RECENT) || e.key === storageKey(SAVED)) renderFilterLists();
  });
}

function openReport(report) {
  if (!report.url) {
    showToast("“" + report.title + "” isn’t linked yet.");
    return;
  }
  if (!/^[a-z]+:|^\//i.test(report.url)) {
    goToBundledReport(bundledHref(report.url));
    return;
  }
  if (window.domo && typeof domo.navigate === "function") {
    domo.navigate(report.url);
  } else {
    window.open(report.url, "_blank", "noopener");
  }
}

function setGreeting() {
  var el = document.getElementById("greeting");
  if (!window.domo || !domo.env || !domo.env.userId) return;

  var name = domo.env.userName ? String(domo.env.userName).replace(/\+/g, " ") : "";
  try {
    name = decodeURIComponent(name);
  } catch (e) {}
  if (name) {
    el.textContent = "Welcome, " + String(name).split(" ")[0];
    return;
  }
  domo
    .get("/domo/users/v1/" + domo.env.userId + "?includeDetails=true")
    .then(function (user) {
      if (user && user.displayName) el.textContent = "Welcome, " + user.displayName.split(" ")[0];
    })
    .catch(function () {});
}


var PREVIEW_DELAY = 350;
var PREVIEW_SCALE = 0.75;

var preview = {
  el: null,
  frames: {},
  timer: null,
  index: -1
};

function isBundled(report) {
  return !!report.url && !/^[a-z]+:|^\//i.test(report.url);
}

function buildPreview() {
  var el = document.createElement("div");
  el.className = "preview";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML =
    '<div class="preview__head">' +
    '<span class="preview__icon"></span>' +
    '<span class="preview__heading"><span class="preview__title"></span><span class="preview__tags"></span></span>' +
    '<span class="preview__hint">Click the tile to open</span>' +
    "</div>" +
    '<div class="preview__body"><div class="preview__empty"></div></div>';
  document.body.appendChild(el);
  preview.el = el;
}

function frameFor(report) {
  var f = preview.frames[report.url];
  if (!f) {
    f = document.createElement("iframe");
    f.className = "preview__frame";
    f.title = report.title + " preview";
    f.setAttribute("tabindex", "-1");
    f.setAttribute("loading", "eager");
    f.src = bundledHref(report.url);
    preview.el.querySelector(".preview__body").appendChild(f);
    preview.frames[report.url] = f;
  }
  return f;
}

function showPreview(card) {
  var report = REPORTS[Number(card.getAttribute("data-index"))];
  if (!report) return;
  if (!preview.el) buildPreview();
  var el = preview.el;
  preview.index = Number(card.getAttribute("data-index"));

  el.querySelector(".preview__icon").innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[report.icon] || ICONS.chart) + "</svg>";
  el.querySelector(".preview__title").textContent = report.title;
  el.querySelector(".preview__tags").innerHTML = themesOf(report)
    .map(function (t, i) {
      return '<span class="card__tag' + (i ? " card__tag--secondary" : "") + '">' + escapeHtml(t) + "</span>";
    })
    .join("");

  var frames = el.querySelectorAll(".preview__frame");
  for (var i = 0; i < frames.length; i++) frames[i].hidden = true;
  var empty = el.querySelector(".preview__empty");
  if (isBundled(report)) {
    empty.hidden = true;
    frameFor(report).hidden = false;
  } else {
    empty.hidden = false;
    empty.innerHTML =
      '<span class="preview__empty-icon"><svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[report.icon] || ICONS.chart) + "</svg></span>" +
      "<p>" + escapeHtml(report.description) + "</p>" +
      '<span class="preview__note">Preview available once this report is linked.</span>';
  }

  var r = card.getBoundingClientRect();
  var vw = document.documentElement.clientWidth;
  var vh = document.documentElement.clientHeight;
  var minLeft = 16;
  var w =Math.min(Math.round((vw - 32) * PREVIEW_SCALE), vw - minLeft - 16);
  var h = Math.round((vh - 32) * PREVIEW_SCALE);
  var left = r.right + 14 + w <= vw - 16 ? r.right + 14 : r.left - 14 - w;
  left = Math.max(minLeft, Math.min(left, vw - w - 16));
  var top = Math.max(16, Math.min(r.top + r.height / 2 - h / 2, vh - h - 16));
  el.style.width = w + "px";
  el.style.height = h + "px";
  el.style.left = left + "px";
  el.style.top = top + "px";
  el.classList.add("is-visible");
}

function hidePreview() {
  clearTimeout(preview.timer);
  preview.index = -1;
  if (preview.el) preview.el.classList.remove("is-visible");
}

function wirePreview() {
  if (window.matchMedia && window.matchMedia("(hover: none)").matches) return;

  els.grid.addEventListener("mouseover", function (e) {
    var card = e.target.closest(".card");
    if (!card || card.classList.contains("is-disabled") || card.hasAttribute("data-tutorial") ||
      Number(card.getAttribute("data-index")) === preview.index) return;
    clearTimeout(preview.timer);
    preview.timer = setTimeout(function () {
      showPreview(card);
    }, PREVIEW_DELAY);
  });
  els.grid.addEventListener("mouseout", function (e) {
    var card = e.target.closest(".card");
    if (!card || card.contains(e.relatedTarget)) return;
    hidePreview();
  });
  window.addEventListener("scroll", hidePreview, { passive: true });
  els.grid.addEventListener("click", hidePreview);
}

function wireNav() {
  var links = [].slice.call(document.querySelectorAll('.nav__link[href^="#"]'));
  if (!links.length || !("IntersectionObserver" in window)) return;
  var io = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (en) {
        var href = "#" + en.target.id;
        links.forEach(function (a) {
          if (a.getAttribute("href") === href) a.classList.toggle("is-active", en.isIntersecting);
          else if (en.isIntersecting) a.classList.remove("is-active");
        });
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  links.forEach(function (a) {
    var section = document.getElementById(a.getAttribute("href").slice(1));
    if (section) io.observe(section);
  });
}

function init() {
  var now = new Date();
  document.getElementById("today").textContent = now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric"
  });
  document.getElementById("year").textContent = now.getFullYear();

  document.getElementById("stat-reports").textContent = REPORTS.length;
  document.getElementById("stat-themes").textContent = categories().length - 1;

  renderChips();
  renderGrid();
  setGreeting();

  els.chips.addEventListener("click", function (e) {
    var chip = e.target.closest(".chip");
    if (!chip) return;
    state.category = chip.getAttribute("data-category");
    renderChips();
    renderGrid();
  });

  els.grid.addEventListener("click", function (e) {
    var card = e.target.closest(".card");
    if (card && !card.hasAttribute("data-tutorial") && !card.classList.contains("is-disabled")) {
      openReport(REPORTS[Number(card.getAttribute("data-index"))]);
    }
  });

  wirePreview();
  wireFilterLists();
  wireNav();

  els.reset.addEventListener("click", function () {
    state.query = "";
    state.category = "All";
    renderChips();
    renderGrid();
  });
}

(function () {
  var clicks = [];
  document.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest("#year")) return;
    var now = Date.now();
    clicks = clicks.filter(function (t) { return now - t < 3000; });
    clicks.push(now);
    if (clicks.length < 5) return;
    clicks = [];
    if (window.POSActivity && window.POSActivity.openLog) window.POSActivity.openLog();
    else goToBundledReport(bundledHref("activity.html"));
  });
})();

var IN_APP_KEY = "posreports.openedReportAt";
var IN_APP_MAX_MS = 2 * 60 * 60 * 1000;

function cameFromInsideApp() {
  var ref = "";
  try {
    ref = document.referrer ? new URL(document.referrer).origin : "";
  } catch (e) {}
  if (ref) return ref === window.location.origin;
  try {
    var at = +sessionStorage.getItem(IN_APP_KEY);
    sessionStorage.removeItem(IN_APP_KEY);
    return at > 0 && Date.now() - at < IN_APP_MAX_MS;
  } catch (e) {
    return false;
  }
}

function markOpeningReport() {
  try {
    sessionStorage.setItem(IN_APP_KEY, String(Date.now()));
  } catch (e) {}
}

function showNotice() {
  try {
    localStorage.removeItem("posreports.noticeDismissed");
  } catch (e) {}
  if (cameFromInsideApp()) return;
  var dialog = document.getElementById("notice");
  if (!dialog || typeof dialog.showModal !== "function") return;
  dialog.showModal();
}


var PAGE_DESIGN_WIDTH = 1180;

function fitLandingPage() {
  var page = document.querySelector(".page");
  if (!page || !window.POSView) return;
  var w = document.documentElement.clientWidth || window.innerWidth;
  var fit = POSView.get() === "desktop" && w < 760;
  page.classList.toggle("is-fit", fit);
  document.documentElement.style.setProperty("--page-zoom", fit ? String(w / PAGE_DESIGN_WIDTH) : "1");
}

function syncViewToggle() {
  var mode = window.POSView ? POSView.get() : "desktop";
  [].forEach.call(document.querySelectorAll("[data-view-set]"), function (b) {
    b.setAttribute("aria-pressed", String(b.getAttribute("data-view-set") === mode));
  });
  fitLandingPage();
}

document.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest("[data-view-set]");
  if (!b || !window.POSView) return;
  var mode = b.getAttribute("data-view-set");
  if (mode === POSView.get()) return;
  POSView.set(mode);
  syncViewToggle();
  window.scrollTo(0, 0);
  showToast(mode === "phone" ? "Phone view: reports open in their phone layout." : "Desktop view: reports open in their full desktop layout.");
});

window.addEventListener("resize", syncViewToggle);

syncViewToggle();
init();
showNotice();
