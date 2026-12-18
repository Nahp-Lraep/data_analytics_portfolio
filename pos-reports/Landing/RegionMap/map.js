
var RM_FIELDS = {
  member: "memberName",
  region: "region",
  state: "state",
  city: "city",
  storeName: "storeName",
  storeNumber: "storeNumber",
  lat: "latitude",
  lon: "longitude"
};
var RM_SALES = "retailDollarsSold";
var RM_DATE = "transactionDate";

var RM_PALETTE = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#e87ba4", "#4a3aa7", "#008300", "#e34948"];
var RM_OTHER = "#9aa6b8";
var RM_EMPTY = "#e9edf4";

var US_STATES = {
  "01": ["AL", "Alabama"], "02": ["AK", "Alaska"], "04": ["AZ", "Arizona"], "05": ["AR", "Arkansas"],
  "06": ["CA", "California"], "08": ["CO", "Colorado"], "09": ["CT", "Connecticut"], "10": ["DE", "Delaware"],
  "11": ["DC", "District of Columbia"], "12": ["FL", "Florida"], "13": ["GA", "Georgia"], "15": ["HI", "Hawaii"],
  "16": ["ID", "Idaho"], "17": ["IL", "Illinois"], "18": ["IN", "Indiana"], "19": ["IA", "Iowa"],
  "20": ["KS", "Kansas"], "21": ["KY", "Kentucky"], "22": ["LA", "Louisiana"], "23": ["ME", "Maine"],
  "24": ["MD", "Maryland"], "25": ["MA", "Massachusetts"], "26": ["MI", "Michigan"], "27": ["MN", "Minnesota"],
  "28": ["MS", "Mississippi"], "29": ["MO", "Missouri"], "30": ["MT", "Montana"], "31": ["NE", "Nebraska"],
  "32": ["NV", "Nevada"], "33": ["NH", "New Hampshire"], "34": ["NJ", "New Jersey"], "35": ["NM", "New Mexico"],
  "36": ["NY", "New York"], "37": ["NC", "North Carolina"], "38": ["ND", "North Dakota"], "39": ["OH", "Ohio"],
  "40": ["OK", "Oklahoma"], "41": ["OR", "Oregon"], "42": ["PA", "Pennsylvania"], "44": ["RI", "Rhode Island"],
  "45": ["SC", "South Carolina"], "46": ["SD", "South Dakota"], "47": ["TN", "Tennessee"], "48": ["TX", "Texas"],
  "49": ["UT", "Utah"], "50": ["VT", "Vermont"], "51": ["VA", "Virginia"], "53": ["WA", "Washington"],
  "54": ["WV", "West Virginia"], "55": ["WI", "Wisconsin"], "56": ["WY", "Wyoming"], "72": ["PR", "Puerto Rico"]
};

var STATE_LOOKUP = {};
Object.keys(US_STATES).forEach(function (id) {
  STATE_LOOKUP[US_STATES[id][0].toLowerCase()] = id;
  STATE_LOOKUP[US_STATES[id][1].toLowerCase()] = id;
});

function cityKey(name) {
  var s = String(name || "").toLowerCase().trim();
  s = s.replace(/,\s*[a-z]{2}$/, "");
  for (var i = 0; i < 3; i++) {
    s = s.replace(/\s*\(balance\)$/, "")
      .replace(/\s+(city and borough|consolidated government|metropolitan government|metro government|unified government|urban county|zona urbana|comunidad|corporation|municipality|borough|village|town|city|cdp)$/, "");
  }
  return s
    .replace(/[.'’]/g, "")
    .replace(/-/g, " ")
    .replace(/\bsaint\b/g, "st")
    .replace(/\bsainte\b/g, "ste")
    .replace(/\bmount\b/g, "mt")
    .replace(/\bfort\b/g, "ft")
    .replace(/\s+/g, " ")
    .trim();
}

var CITY_COORDS = null;

function cityCoords(stateFips, city) {
  if (!CITY_COORDS || !stateFips || !city) return null;
  var byState = CITY_COORDS[US_STATES[stateFips][0]];
  return (byState && byState[cityKey(city)]) || null;
}

function stateId(value) {
  return STATE_LOOKUP[String(value == null ? "" : value).trim().toLowerCase()] || null;
}

var rm = {
  loading: true,
  error: null,
  stores: [],
  unplaced: 0,
  missing: {},
  selState: null,
  selRegion: null,
  selCity: null,
  search: "",
  colors: {},
  colorOrder: []
};

var rmEls = {
  slot: document.getElementById("table-slot"),
  exportBtn: document.getElementById("export-csv")
};

var rmGeo = null;

function rmLower48Id(id) {
  var n = +id;
  return n >= 1 && n <= 56 && n !== 2 && n !== 15;
}

function rmStateKept(st) {
  return !st.state || rmLower48Id(st.state);
}

function rmInLower48(lon, lat) {
  return lon >= -126 && lon <= -65 && lat >= 23.5 && lat <= 50.5;
}
var rmNeighbors = null;

var RM_WEATHER_TZ = "America/Chicago";

function rmWeatherTime(v, timeOnly) {
  var d = v instanceof Date ? v : new Date(v);
  if (isNaN(d)) return "";
  var opts = timeOnly
    ? { hour: "numeric", minute: "2-digit", timeZone: RM_WEATHER_TZ, timeZoneName: "short" }
    : { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: RM_WEATHER_TZ, timeZoneName: "short" };
  return d.toLocaleString("en-US", opts);
}

var RM_STORMS = {
  asOf: "2026-10-07T18:00:00Z",
  maxAgeHours: 24,
  storms: [
    { name: "Isaias", cls: "TS", kt: 45, mb: 997, lat: 22.6, lon: -93.4, dir: 70, moveKt: 8, basin: "Atlantic" },
    { name: "Rachel", cls: "HU", kt: 70, mb: 979, lat: 20.9, lon: -121.8, dir: 285, moveKt: 7, basin: "Eastern Pacific" },
    { name: "Twenty-E", cls: "TD", kt: 30, mb: 1006, lat: 14.1, lon: -100.9, dir: 300, moveKt: 8, basin: "Eastern Pacific" }
  ]
};

var RM_STORM_CLASS = {
  HU: "Hurricane ", MH: "Hurricane ", TS: "Tropical Storm ", TD: "Tropical Depression ",
  STS: "Subtropical Storm ", SS: "Subtropical Storm ", STD: "Subtropical Depression ", SD: "Subtropical Depression ",
  PTC: "Potential Tropical Cyclone ", PC: "Post-Tropical Cyclone "
};

function rmStormTitle(s) {
  return (RM_STORM_CLASS[s.cls] || "") + s.name;
}

function rmActiveStorms() {
  if (typeof rhActiveStorms === "function") return rhActiveStorms();
  var age = (Date.now() - Date.parse(RM_STORMS.asOf)) / 36e5;
  return age >= 0 && age <= RM_STORMS.maxAgeHours ? RM_STORMS.storms : [];
}

function saffirSimpson(kt) {
  if (kt >= 137) return 5;
  if (kt >= 113) return 4;
  if (kt >= 96) return 3;
  if (kt >= 83) return 2;
  if (kt >= 64) return 1;
  return 0;
}


var RM_TRACKED = { HU: 1, MH: 1, TS: 1 };

function rmTrackedStorms(proj, W, H) {
  return rmActiveStorms().filter(function (s) {
    if (!RM_TRACKED[s.cls] || !s.track || s.track.length < 2) return false;
    return s.track.some(function (t) {
      var xy = proj([t.lon, t.lat]);
      return xy && xy[0] >= 0 && xy[0] <= W && xy[1] >= 0 && xy[1] <= H;
    });
  });
}

function rmTrackClass(cls) {
  return cls === "HU" || cls === "MH" ? "is-hu" : cls === "TS" ? "is-ts" : "is-weak";
}

function rmTrackStrength(t) {
  var mph = Math.round(t.kt * 1.15078 / 5) * 5;
  var cat = t.cls === "HU" || t.cls === "MH" ? saffirSimpson(t.kt) : 0;
  var kind = cat ? "Hurricane · Category " + cat : t.cls === "TS" ? "Tropical storm" : t.cls === "TD" ? "Tropical depression" :
    /^(STD|SD)$/.test(t.cls) ? "Subtropical depression" : /^(STS|SS)$/.test(t.cls) ? "Subtropical storm" : t.cls === "PTC" ? "Potential tropical cyclone" : "Weakening / remnant low";
  return kind + " · " + mph + " mph";
}

var rmStormBoxes = [];

function drawStormTracks(svg, proj, W, H) {
  var storms = rmTrackedStorms(proj, W, H);
  if (!storms.length) return;
  var path = d3.geoPath(proj);
  var tip = rmTip();
  var g = svg.insert("g", ".rm-storm-pins").attr("class", "rm-tracks");
  var taken = rmStormBoxes.slice();
  function labelFits(t) {
    var w = t.when.replace(/ [A-Z]{3}$/, "").length * 6.4 + 6;
    var box = rmBox(t.x + 6, t.y - 8, w, 16);
    if (box.x < 4 || box.y < 4 || box.x + box.w > W - 4 || box.y + box.h > H - 4) return false;
    if (taken.some(function (b) { return rmOverlap(box, b) > 0; })) return false;
    taken.push(box);
    return true;
  }
  storms.forEach(function (s) {
    var gs = g.append("g").attr("class", "rm-track");
    if (s.cone) gs.append("path").attr("class", "rm-track__cone").attr("d", path(s.cone));
    if (s.past) gs.append("path").attr("class", "rm-track__past").attr("d", path(s.past));
    gs.append("path").attr("class", "rm-track__fcst")
      .attr("d", path({ type: "LineString", coordinates: s.track.map(function (t) { return [t.lon, t.lat]; }) }));
    var title = rmStormTitle(s);
    var pts = s.track.filter(function (t) { return t.tau > 0; }).map(function (t) {
      var xy = proj([t.lon, t.lat]);
      return xy ? Object.assign({ x: xy[0], y: xy[1] }, t) : null;
    }).filter(Boolean);
    var marks = gs.selectAll("g.rm-track-pt").data(pts).join("g")
      .attr("class", function (t) { return "rm-track-pt " + rmTrackClass(t.cls); })
      .attr("transform", function (t) { return "translate(" + t.x + "," + t.y + ")"; });
    marks.append("circle").attr("class", "rm-track-pt__hit").attr("r", 9);
    marks.append("circle").attr("class", "rm-track-pt__dot").attr("r", function (t) { return t.cls === "HU" || t.cls === "MH" ? 5 : 4; });
    marks.filter(function (t) { return t.tau % 24 === 0 && labelFits(t); }).append("text").attr("class", "rm-track-pt__label")
      .attr("x", 8).attr("dy", "0.35em").text(function (t) { return t.when.replace(/ [A-Z]{3}$/, ""); });
    function trackTip(ev, t) {
      tip.innerHTML = "<strong>" + escapeHtml(title) + " · forecast</strong>" +
        '<span class="rm-tip__stat"><b>' + escapeHtml(t.when) + "</b> · in " + t.tau + " hours</span>" +
        '<span class="rm-tip__muted">' + escapeHtml(rmTrackStrength(t)) + "</span>" +
        '<span class="rm-tip__hint">NHC forecast position · the shaded cone shows where the center may go</span>';
      placeTip(ev, tip);
    }
    marks.on("mousemove", trackTip).on("mouseleave", function () {
      tip.hidden = true;
    }).on("click", function (ev, t) {
      if (rmPhone()) trackTip(ev, t);
    });
  });
}


var RM_PATH_MILES = 60;

function rmStormKey(s) {
  return s.name + "|" + s.basin;
}

function rmClosestApproach(track, lat, lon) {
  var kx = Math.cos(lat * Math.PI / 180) * 111.32, ky = 110.57;
  var best = null;
  for (var i = 0; i < track.length - 1; i++) {
    var a = track[i], b = track[i + 1];
    var ax = (a.lon - lon) * kx, ay = (a.lat - lat) * ky;
    var bx = (b.lon - lon) * kx, by = (b.lat - lat) * ky;
    var dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
    var t = len2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0;
    var x = ax + t * dx, y = ay + t * dy;
    var km = Math.sqrt(x * x + y * y);
    if (!best || km < best.km) {
      best = {
        km: km,
        time: a.time != null && b.time != null ? a.time + t * (b.time - a.time) : null,
        kt: a.kt + t * (b.kt - a.kt),
        cls: t < 0.5 ? a.cls : b.cls
      };
    }
  }
  return best;
}

function rmStoresInPath(s) {
  if (!s.track || s.track.length < 2) return null;
  var limitKm = RM_PATH_MILES * 1.609344;
  var out = [];
  rm.stores.forEach(function (st) {
    if (!st.coords) return;
    var c = rmClosestApproach(s.track, st.coords[0], st.coords[1]);
    var inCone = !!s.cone && d3.geoContains(s.cone, [st.coords[1], st.coords[0]]);
    if (inCone || (c && c.km <= limitKm)) out.push({ st: st, c: c, inCone: inCone });
  });
  return out.sort(function (a, b) {
    return (a.c.time || 0) - (b.c.time || 0) || a.c.km - b.c.km;
  });
}

function rmStrengthText(cls, kt) {
  var mph = Math.round(kt * 1.15078 / 5) * 5;
  var cat = cls === "HU" || cls === "MH" ? saffirSimpson(kt) : 0;
  return (cat ? "Cat " + cat : cls === "TS" ? "Trop. storm" : cls === "TD" ? "Trop. depression" : "Weakening") + " · " + mph + " mph";
}

function rmDayText(ms) {
  return new Date(ms).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: RM_WEATHER_TZ });
}

function rmHourText(ms) {
  return new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", timeZone: RM_WEATHER_TZ, timeZoneName: "short" });
}


var rmPanel = null;

function rmStoreLines(st) {
  var name = st.name || (st.number ? "Store #" + st.number : "Store");
  var where = [st.number && st.name ? "#" + st.number : "", st.city ? st.city + (st.stateRaw ? ", " + st.stateRaw : "") : st.stateRaw].filter(Boolean).join(" · ");
  return '<span class="rm-hurr__store"><b>' + escapeHtml(name) + "</b>" +
    '<span class="rm-hurr__sub">' + escapeHtml(where) + "</span>" +
    (st.member ? '<span class="rm-hurr__sub">' + escapeHtml(st.memberLabel) + "</span>" : "") + "</span>";
}

function rmGroupedList(rows) {
  var groups = [];
  rows.forEach(function (r) {
    var g = groups[groups.length - 1];
    if (!g || g.name !== r.group) groups.push(g = { name: r.group, rows: [] });
    g.rows.push(r);
  });
  return '<div class="ri-scroll rm-hurr__scroll">' + groups.map(function (g) {
    return '<h3 class="rm-hurr__day">' + escapeHtml(g.name) + ' <span class="rm-count">' + g.rows.length + "</span></h3>" +
      '<ul class="rm-hurr__list">' + g.rows.map(function (r) {
        return '<li class="rm-hurr__row">' + rmStoreLines(r.st) +
          '<span class="rm-hurr__eta"><b>' + escapeHtml(r.eta[0]) + "</b>" +
          r.eta.slice(1).filter(Boolean).map(function (s) { return '<span class="rm-hurr__sub">' + escapeHtml(s) + "</span>"; }).join("") +
          "</span></li>";
      }).join("") + "</ul>";
  }).join("") + "</div>";
}

function rmPanelEl(title, summaryHtml, bodyHtml, foot) {
  var el = document.createElement("section");
  el.className = "ri-dialog is-docked rm-hurr";
  el.id = "rm-hurr";
  el.setAttribute("aria-labelledby", "rm-hurr-title");
  el.innerHTML =
    '<header class="ri-head"><div><h2 id="rm-hurr-title">' + escapeHtml(title) + "</h2>" +
    '<p class="ri-summary">' + summaryHtml + "</p></div>" +
    '<div class="ri-actions"><button type="button" class="ri-btn ri-close" data-hurr-close aria-label="Close" title="Close">×</button></div></header>' +
    bodyHtml + '<footer class="ri-foot">' + escapeHtml(foot) + "</footer>";
  return el;
}

function rmMinuteText(ms) {
  return new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: RM_WEATHER_TZ, timeZoneName: "short" });
}

function rmEmpty(text) {
  return '<p class="rm-hurr__empty">' + escapeHtml(text) + "</p>";
}

function rmCount(n) {
  return "<b>" + n + "</b> member " + (n === 1 ? "store" : "stores");
}

function rmHurrPanel(s) {
  var hits = rmStoresInPath(s);
  var asOf = s.asOf ? rmWeatherTime(s.asOf) : "";
  var body = !hits
    ? rmEmpty("NHC hasn’t published a forecast track for this storm, so its path can’t be checked.")
    : !hits.length
    ? rmEmpty("No member stores on the map (with the current filters) are in the forecast cone or within " + RM_PATH_MILES + " mi of the forecast track.")
    : rmGroupedList(hits.map(function (h) {
        var miles = Math.round(h.c.km / 1.609344);
        return {
          group: h.c.time != null ? rmDayText(h.c.time) : "Time not forecast",
          st: h.st,
          eta: [h.c.time != null ? "~" + rmHourText(h.c.time) : "—", miles < 1 ? "Center overhead" : "Center " + miles + " mi away",
            rmStrengthText(h.c.cls, h.c.kt) + (h.inCone ? " · in cone" : "")]
        };
      }));
  return rmPanelEl(rmStormTitle(s) + ": stores in its path",
    (hits ? rmCount(hits.length) + " · " : "") + "in NHC’s forecast cone or within " + RM_PATH_MILES + " mi of the track" +
      (asOf ? " · forecast " + escapeHtml(asOf) : ""),
    body,
    "Times are when the storm’s center is forecast to pass closest (Central time); strong winds and rain arrive hours earlier and reach well beyond the center. " +
      "Forecasts change every 6 hours - check the latest NHC advisory and local officials before acting.");
}

var RM_TOR_PATH_MILES = 5;

function rmTornadoHits(a, sp) {
  var limitKm = RM_TOR_PATH_MILES * 1.609344;
  var track = sp ? sp.points.map(function (p) { return { lat: p.lat, lon: p.lon, time: p.time, kt: 0, cls: "" }; }) : null;
  var hits = [];
  rm.stores.forEach(function (st) {
    if (!st.coords) return;
    var inside = !!a.geom && d3.geoContains(a.geom, [st.coords[1], st.coords[0]]);
    var c = track ? rmClosestApproach(track, st.coords[0], st.coords[1]) : null;
    if (inside || (c && c.km <= limitKm)) hits.push({ st: st, c: c, inside: inside });
  });
  return hits.sort(function (x, y) {
    return (x.c && x.c.time || 0) - (y.c && y.c.time || 0) || (x.c ? x.c.km : 0) - (y.c ? y.c.km : 0);
  });
}

function rmTornadoPanel(a) {
  var sp = rhStormPath(a);
  var hits = rmTornadoHits(a, sp);
  var now = Date.now();
  var body = !hits.length
    ? rmEmpty("No member stores on the map (with the current filters) are in the warning area" + (sp ? " or within " + RM_TOR_PATH_MILES + " mi of the projected path." : "."))
    : rmGroupedList(hits.map(function (h) {
        var miles = h.c ? h.c.km / 1.609344 : null;
        var t = h.c && h.c.time;
        return {
          group: t ? rmDayText(t) : "In the warning area",
          st: h.st,
          eta: [t ? (t < now ? "Passed ~" : "~") + rmMinuteText(t) : "In the warning area",
            miles == null ? "" : miles < 0.5 ? "On the projected path" : miles.toFixed(1) + " mi from the path",
            h.inside ? "Inside the warning area" : ""]
        };
      }));
  var dir = sp ? ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(sp.heading / 45) % 8] : "";
  return rmPanelEl(a.event + ": stores in its path",
    rmCount(hits.length) + " · in the warning area" + (sp ? " or within " + RM_TOR_PATH_MILES + " mi of the projected path · storm moving " + dir + " at " + sp.mph + " mph" : "") +
      (a.until ? " · until " + escapeHtml(rmMinuteText(Date.parse(a.until))) : ""),
    body,
    sp ? "Times assume the storm keeps the heading and speed in the warning (NWS storm motion at issue); real tornadoes turn and change speed. Take shelter guidance from local officials."
      : "This warning has no storm motion, so only stores inside the warning area are listed. Take shelter guidance from local officials.");
}

var rmWinterCache = null;
function rmWinterHits() {
  var w = rh.winter || { days: [], all: [] };
  var at = rh.fetchedAt ? rh.fetchedAt.getTime() : 0;
  var c = rmWinterCache;
  if (c && c.stores === rm.stores && c.winter === w && c.at === at) return c.hits.slice();
  var boxed = typeof rhOutsideBox === "function";
  var hits = [];
  rm.stores.forEach(function (st) {
    if (!st.coords) return;
    var p = [st.coords[1], st.coords[0]];
    var byDay = [0, 0, 0, 0];
    var first = 0;
    for (var d = 1; d <= 3; d++) {
      (w.days[d] || []).forEach(function (area) {
        if (area.level > byDay[d] && !(boxed && rhOutsideBox(p, area.geom, 0)) && d3.geoContains(area.geom, p)) byDay[d] = area.level;
      });
      if (byDay[d] && !first) first = d;
    }
    if (first) hits.push({ st: st, byDay: byDay, first: first, worst: Math.max(byDay[1], byDay[2], byDay[3]) });
  });
  hits.sort(function (x, y) { return x.first - y.first || y.worst - x.worst; });
  rmWinterCache = { stores: rm.stores, winter: w, at: at, hits: hits };
  return hits.slice();
}

function rmWinterPanel() {
  var w = rh.winter || { days: [], all: [] };
  var hits = rmWinterHits();
  function dayName(d) {
    var a = (w.days[d] || [])[0];
    return "Day " + d + (a && a.start ? " · from " + rmDayText(a.start) + " " + rmHourText(a.start) : "");
  }
  var body = !w.all.length
    ? rmEmpty("WPC isn’t forecasting winter storm impacts (Minor or worse) anywhere in the next 3 days.")
    : !hits.length
    ? rmEmpty("No member stores on the map (with the current filters) are in WPC’s forecast winter impact areas for the next 3 days.")
    : rmGroupedList(hits.map(function (h) {
        return {
          group: dayName(h.first),
          st: h.st,
          eta: [RH_WSSI_NAME[h.worst] + " impacts",
            [1, 2, 3].filter(function (d) { return h.byDay[d]; }).map(function (d) { return "Day " + d + ": " + RH_WSSI_NAME[h.byDay[d]]; }).join(" · ")]
        };
      }));
  var issued = (w.all[0] && w.all[0].issued) || "";
  return rmPanelEl("Winter storm forecast: impacted member stores",
    (w.all.length ? rmCount(hits.length) + " · " : "") + "in WPC’s forecast impact areas (Minor or worse) over the next 3 days" +
      (issued ? " · issued " + escapeHtml(issued) : ""),
    body,
    "WPC Winter Storm Severity Index: expected impacts from snow, ice and blowing snow - Minor (some disruption), Moderate (disruptions to travel and daily life), " +
      "Major (widespread, dangerous), Extreme (severe, life-threatening). Grouped by the first day impacts are forecast. Updated several times a day.");
}

function rmBuildPanel(key) {
  if (/^hurr:/.test(key)) {
    var s = rmActiveStorms().filter(function (x) { return "hurr:" + rmStormKey(x) === key; })[0];
    return s ? rmHurrPanel(s) : null;
  }
  if (/^tor:/.test(key)) {
    var a = rh.tornadoes.filter(function (x) { return "tor:" + x.id === key; })[0];
    return a ? rmTornadoPanel(a) : null;
  }
  if (key === "winter") return rhHistoryMode() ? null : rmWinterPanel();
  return null;
}

function rmPanelShow() {
  var old = document.getElementById("rm-hurr");
  if (old) old.parentNode.removeChild(old);
  if (!rmPanel) return;
  var side = document.querySelector(".rm-side");
  var el = side && rmBuildPanel(rmPanel);
  if (!el) {
    rmPanel = null;
    return;
  }
  var watch = side.querySelector(".rw-card");
  side.insertBefore(el, watch ? watch.nextSibling : side.firstChild);
}

function rmOpenPanel(key, keep) {
  rmPanel = !keep && rmPanel === key ? null : key;
  rmPanelShow();
  var el = document.getElementById("rm-hurr");
  if (el) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

document.addEventListener("click", function (ev) {
  if (!ev.target.closest) return;
  if (ev.target.closest("[data-hurr-close]")) {
    rmPanel = null;
    return rmPanelShow();
  }
  var g = ev.target.closest("[data-storm]");
  if (g) rmOpenPanel("hurr:" + g.getAttribute("data-storm"));
});

document.addEventListener("keydown", function (ev) {
  var g = ev.target.closest && ev.target.closest("[data-storm]");
  if (g && (ev.key === "Enter" || ev.key === " ")) {
    ev.preventDefault();
    rmOpenPanel("hurr:" + g.getAttribute("data-storm"));
  }
});

function drawStorms(svg, proj, W, H) {
  rmStormBoxes = [];
  var storms = rmActiveStorms();
  if (!storms.length) return;
  var pad = 34;
  var items = storms.map(function (s) {
    var xy = proj([s.lon, s.lat]);
    if (!xy) return null;
    return {
      s: s,
      off: xy[0] < pad || xy[0] > W - pad || xy[1] < pad || xy[1] > H - pad,
      x: Math.max(pad, Math.min(W - pad, xy[0])),
      y: Math.max(pad, Math.min(H - pad, xy[1])),
      rx: xy[0],
      ry: xy[1]
    };
  }).filter(Boolean);
  items.sort(function (a, b) { return a.off - b.off; });
  var placed = rmStormBoxes;
  var gPins = svg.append("g").attr("class", "rm-storm-pins");
  var g = svg.append("g").attr("class", "rm-storms");
  items.forEach(function (it, i) {
    var s = it.s, off = it.off, x = it.x, y = it.y;
    var ahead = items.slice(i + 1).map(function (o) { return rmBox(o.x - 24, o.y - 24, 48, 48); });
    var asOfText = rmWeatherTime(s.asOf || RM_STORMS.asOf);
    var cat = s.cls === "HU" || s.cls === "MH" ? saffirSimpson(s.kt) : 0;
    var mph = Math.round(s.kt * 1.15078 / 5) * 5;
    var title = rmStormTitle(s);
    var gs = g.append("g").attr("class", "rm-storm").attr("transform", "translate(" + x + "," + y + ")");
    gs.attr("data-storm", rmStormKey(s)).attr("role", "button").attr("tabindex", 0)
      .attr("aria-label", title + ": show member stores in its path");
    gs.append("title").text("Click to see member stores in its path\n" + title + (cat ? " (Category " + cat + ")" : "") + "\n" + mph + " mph winds" + (s.mb ? ", " + s.mb + " mb" : "") + "\n" +
      s.lat + "°N " + Math.abs(s.lon) + "°W, " + s.basin + (s.moveKt != null ? "\nMoving " + Math.round(s.moveKt * 1.15078) + " mph" : "") +
      "\nNHC advisory as of " + asOfText);
    gs.append("circle").attr("class", "rm-storm__halo").attr("r", 22);
    var spin = gs.append("g").attr("class", "rm-storm__spin");
    spin.append("path").attr("class", "rm-storm__arms")
      .attr("d", "M0 -9 C 10 -9 14 -18 6 -24 C 18 -20 20 -6 9 0 M0 9 C -10 9 -14 18 -6 24 C -18 20 -20 6 -9 0");
    spin.append("circle").attr("class", "rm-storm__body").attr("r", 10);
    spin.append("circle").attr("class", "rm-storm__eye").attr("r", 3.5);
    if (s.dir != null) {
      var rad = s.dir * Math.PI / 180;
      var ax = Math.sin(rad), ay = -Math.cos(rad);
      gs.append("line").attr("class", "rm-storm__move")
        .attr("x1", ax * 28).attr("y1", ay * 28).attr("x2", ax * 44).attr("y2", ay * 44);
    }
    var leader = gs.append("line").attr("class", "rm-storm__leader");
    var t = gs.append("text").attr("class", "rm-storm__label");
    var lines = [
      t.append("tspan").attr("class", "rm-storm__name").text(title),
      t.append("tspan").attr("dy", 15).text((cat ? "Cat " + cat + " · " : "") + mph + " mph"),
      t.append("tspan").attr("class", "rm-storm__src").attr("dy", 14)
        .text((off ? "Off map: " + s.lat + "°N " + Math.abs(s.lon) + "°W · " : "") + "NHC " + asOfText)
    ];
    var lw = d3.max(lines, function (ln) {
      var n = ln.node();
      var w = n.getComputedTextLength ? n.getComputedTextLength() : 0;
      return w || ln.text().length * 6.6;
    });
    var spot = rmStormSpot(x, y, off, lw, W, H, pad, placed.concat(ahead));
    x = spot.x;
    y = spot.y;
    gs.attr("transform", "translate(" + x + "," + y + ")");
    if (!off) {
      gPins.node().appendChild(gs.node());
      gs.classed("rm-storm-pin", true).datum({ x: x, y: y });
    } else {
      var tg = gPins.append("g").attr("class", "rm-storm rm-storm-pin rm-storm-true").datum({ x: it.rx, y: it.ry })
        .attr("transform", "translate(" + it.rx + "," + it.ry + ")")
        .attr("data-storm", rmStormKey(s)).attr("role", "button").attr("tabindex", 0)
        .attr("aria-label", title + ": show member stores in its path");
      tg.append("title").text(gs.select("title").text());
      tg.append("circle").attr("class", "rm-storm__halo").attr("r", 22);
      var tspin = tg.append("g").attr("class", "rm-storm__spin");
      tspin.append("path").attr("class", "rm-storm__arms")
        .attr("d", "M0 -9 C 10 -9 14 -18 6 -24 C 18 -20 20 -6 9 0 M0 9 C -10 9 -14 18 -6 24 C -18 20 -20 6 -9 0");
      tspin.append("circle").attr("class", "rm-storm__body").attr("r", 10);
      tspin.append("circle").attr("class", "rm-storm__eye").attr("r", 3.5);
      var tt = tg.append("text").attr("class", "rm-storm__label").attr("x", 28).attr("y", -4);
      tt.append("tspan").attr("class", "rm-storm__name").text(title);
      tt.append("tspan").attr("x", 28).attr("dy", 15).text((cat ? "Cat " + cat + " · " : "") + mph + " mph");
    }
    var tx = spot.left ? -30 : 30;
    t.attr("x", tx).attr("y", spot.dy - 10).attr("text-anchor", spot.left ? "end" : "start");
    lines.forEach(function (ln) { ln.attr("x", tx); });
    if (spot.dy) {
      leader.attr("x1", spot.left ? -18 : 18).attr("y1", spot.dy > 0 ? 14 : -14)
        .attr("x2", tx + (spot.left ? 4 : -4)).attr("y2", spot.dy - 4);
    } else {
      leader.remove();
    }
    placed.push(rmBox(x - 24, y - 24, 48, 48), rmLabelBox(x, y, spot, lw));
  });
}

function rmBox(x, y, w, h) {
  return { x: x, y: y, w: w, h: h };
}

function rmLabelBox(x, y, spot, lw) {
  return rmBox(spot.left ? x - 30 - lw : x + 30, y + spot.dy - 23, lw, 47);
}

function rmOverlap(a, b) {
  var w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  var h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return w > 0 && h > 0 ? w * h : 0;
}

function rmStormSpot(x0, y0, off, lw, W, H, pad, placed) {
  var shifts = [0];
  if (off) {
    var alongX = y0 <= pad || y0 >= H - pad;
    var step = alongX ? lw + 70 : 64;
    for (var i = 1; i <= 4; i++) shifts.push(-i * step, i * step);
  }
  var best = null;
  shifts.forEach(function (sh) {
    var x = off && alongX ? Math.max(pad, Math.min(W - pad, x0 + sh)) : x0;
    var y = off && !alongX ? Math.max(pad, Math.min(H - pad, y0 + sh)) : y0;
    var pref = x > W / 2;
    [pref, !pref].forEach(function (left) {
      [0, -50, 50, -100, 100].forEach(function (dy) {
        var spot = { x: x, y: y, left: left, dy: dy };
        var boxes = [rmBox(x - 24, y - 24, 48, 48), rmLabelBox(x, y, spot, lw)];
        var cost = 0;
        boxes.forEach(function (b) {
          placed.forEach(function (p) { cost += rmOverlap(b, p) * 10; });
          cost += b.w * b.h - rmOverlap(b, rmBox(0, 0, W, H));
        });
        cost += Math.abs(sh) * 0.01 + Math.abs(dy) * 0.02 + (left !== pref ? 0.5 : 0);
        if (!best || cost < best.cost) best = { cost: cost, spot: spot };
      });
    });
  });
  return best.spot;
}


function regionColor(region) {
  if (!region) return RM_OTHER;
  if (!(region in rm.colors)) {
    var i = rm.colorOrder.length;
    rm.colors[region] = i < RM_PALETTE.length ? RM_PALETTE[i] : RM_OTHER;
    rm.colorOrder.push(region);
  }
  return rm.colors[region];
}


function rmQ(name) {
  return "`" + String(name).replace(/`/g, "``") + "`";
}

function rmLit(v) {
  return "'" + String(v).replace(/'/g, "''") + "'";
}

function storeFields() {
  return ["member", "region", "state", "city", "storeName", "storeNumber"].filter(function (k) {
    return !rm.missing[k];
  });
}

function rmNextDay(ymd) {
  var p = ymd.split("-");
  return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + 1)).toISOString().slice(0, 10);
}

function storesSql(s) {
  var cols = storeFields().map(function (k) {
    return rmQ(RM_FIELDS[k]);
  });
  var coordCols = ["lat", "lon"].filter(function (k) {
    return !rm.missing[k];
  }).map(function (k) {
    return "MAX(" + rmQ(RM_FIELDS[k]) + ") AS " + rmQ(RM_FIELDS[k]);
  });
  var where = [];
  Object.keys(s.filters).forEach(function (field) {
    var vals = s.filters[field];
    if (vals.length) where.push(rmQ(field) + " IN (" + vals.map(rmLit).join(", ") + ")");
  });
  var p = s.period;
  if (p && p.range && p.from && p.to) {
    where.push(rmQ(p.field) + " >= " + rmLit(p.from) + " AND " + rmQ(p.field) + " < " + rmLit(rmNextDay(p.to)));
  }
  return "SELECT " + cols.concat(coordCols).join(", ") + " FROM " + rmQ(DATASET) +
    (where.length ? " WHERE " + where.join(" AND ") : "") + " GROUP BY " + cols.join(", ");
}

var SAMPLE_TOWNS = {
  KS: ["Wichita", "Hays", "Salina", "Garden City", "Dodge City", "Manhattan"], NE: ["Kearney", "North Platte", "Grand Island", "Norfolk"],
  OK: ["Ardmore", "Enid", "Stillwater", "Shawnee", "Durant"], MO: ["Kansas City", "Joplin", "Sedalia", "St. Joseph"], IA: ["Ames", "Sioux City", "Mason City", "Ottumwa"],
  CO: ["Greeley", "Pueblo", "Grand Junction", "Montrose", "Durango", "Sterling"], WY: ["Casper", "Gillette", "Riverton", "Sheridan"],
  MT: ["Billings", "Bozeman", "Kalispell", "Great Falls"], ID: ["Twin Falls", "Idaho Falls", "Nampa", "Pocatello"], UT: ["Logan", "Cedar City", "St. George"],
  TX: ["Amarillo", "Lubbock", "Abilene", "Tyler", "San Angelo", "Waco", "Fort Worth"], NM: ["Roswell", "Farmington", "Clovis", "Las Cruces"],
  AZ: ["Prescott", "Yuma", "Flagstaff", "Casa Grande"], ND: ["Minot", "Bismarck", "Fargo"], SD: ["Rapid City", "Watertown", "Aberdeen"],
  MN: ["St. Cloud", "Mankato", "Bemidji"], WI: ["Eau Claire", "Wausau", "Green Bay"], WA: ["Yakima", "Wenatchee", "Spokane Valley"],
  OR: ["Bend", "Redmond", "Hermiston", "Medford"], AR: ["Jonesboro", "Conway", "Fort Smith"], TN: ["Cookeville", "Jackson", "Cleveland", "Columbia"],
  LA: ["Monroe", "Ruston", "Alexandria"], MS: ["Tupelo", "Hattiesburg", "Meridian"]
};

window.RM_SAMPLE_STORES = function () {
  var seed = 31;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  var plan = [
    ["Central Plains", ["KS", "NE", "OK", "MO", "IA"]],
    ["Mountain West", ["CO", "WY", "MT", "ID", "UT"]],
    ["Southwest", ["TX", "NM", "AZ"]],
    ["Northern Plains", ["ND", "SD", "MN", "WI"]],
    ["Pacific Northwest", ["WA", "OR"]],
    ["Southeast", ["AR", "TN", "LA", "MS"]]
  ];
  var members = ["Member A", "Member C", "Member D", "Member P",
    "Member Q", "Member W", "Member G", "Member F"];
  var rows = [];
  var n = 1000;
  plan.forEach(function (p, pi) {
    p[1].forEach(function (st) {
      var count = 2 + Math.round(rand() * (st === "TX" || st === "KS" || st === "CO" ? 26 : 12));
      for (var i = 0; i < count; i++) {
        var row = {};
        row[RM_FIELDS.region] = p[0];
        row[RM_FIELDS.state] = st;
        var towns = SAMPLE_TOWNS[st] || ["Springfield"];
        row[RM_FIELDS.city] = towns[Math.floor(rand() * towns.length)];
        row[RM_FIELDS.member] = members[(pi * 3 + i) % members.length];
        row[RM_FIELDS.storeNumber] = String(n++);
        row[RM_FIELDS.storeName] = row[RM_FIELDS.member].split(/[ ,']/)[0] + " #" + (i + 1);
        row.memberName = row[RM_FIELDS.member];
        row.region = p[0];
        row.state = st;
        row.businessUnit = ["Business Unit A", "Business Unit B", "Business Unit C"][(n + i) % 3];
        row.programName = ["Program 1", "Program 2", "Program 3", "Program 4"][(n + pi) % 4];
        rows.push(row);
      }
    });
  });
  return rows;
};

if (!hasDomo() && typeof loadOptions === "function") {
  sampleSource.rows = null;
  loadOptions();
}

function sampleMatch(row, filters) {
  return Object.keys(filters).every(function (f) {
    return !filters[f].length || filters[f].indexOf(String(row[f])) !== -1;
  });
}

var rmSchemaCheck = null;
function rmCheckSchema() {
  if (rmSchemaCheck) return rmSchemaCheck;
  rmSchemaCheck = probeSchema().then(function (columns) {
    if (!columns) return;
    ["storeName", "storeNumber", "city", "member", "lat", "lon"].forEach(function (k) {
      if (columns.indexOf(RM_FIELDS[k]) === -1) {
        rm.missing[k] = "Column “" + RM_FIELDS[k] + "” isn’t in " + DATASET + ".";
      }
    });
    if (rm.missing.lat || rm.missing.lon) loadCities();
    ["state", "region"].forEach(function (k) {
      if (columns.indexOf(RM_FIELDS[k]) === -1) {
        throw new Error("The map needs the “" + RM_FIELDS[k] + "” column, which isn’t in " + DATASET + ".");
      }
    });
  });
  return rmSchemaCheck;
}

function needsCityLookup(r) {
  return !storeCoords(r) && !!stateId(r[RM_FIELDS.state]) && !!r[RM_FIELDS.city];
}

function storeCoords(r) {
  if (rm.missing.lat || rm.missing.lon) return null;
  var lat = r[RM_FIELDS.lat], lon = r[RM_FIELDS.lon];
  if (lat == null || lon == null || lat === "" || lon === "") return null;
  lat = Number(lat);
  lon = Number(lon);
  if (!isFinite(lat) || !isFinite(lon) || (lat === 0 && lon === 0)) return null;
  return lat >= 15 && lat <= 72 && lon >= -180 && lon <= -50 ? [lat, lon] : null;
}

function toStore(r) {
  var raw = r[RM_FIELDS.state];
  var st = stateId(raw);
  var city = r[RM_FIELDS.city] || "";
  var own = storeCoords(r);
  return {
    member: r[RM_FIELDS.member] || "",
    memberLabel: window.POSMemberNames ? POSMemberNames.short(r[RM_FIELDS.member] || "") || "" : r[RM_FIELDS.member] || "",
    region: r[RM_FIELDS.region] || "(No region)",
    stateRaw: raw,
    state: st,
    city: city,
    coords: st ? own || cityCoords(st, city) : null,
    exact: !!(st && own),
    name: r[RM_FIELDS.storeName] || "",
    number: r[RM_FIELDS.storeNumber] == null ? "" : String(r[RM_FIELDS.storeNumber])
  };
}


var rmRegionStats = {};
var rmStatsKey = null;

function loadRegionStats(s) {
  var filters = {};
  Object.keys(s.filters).forEach(function (f) {
    if (f !== RM_FIELDS.region) filters[f] = s.filters[f];
  });
  var key = JSON.stringify([filters, s.period]);
  if (key === rmStatsKey) return;
  rmStatsKey = key;
  var rows = !hasDomo()
    ? Promise.resolve(RM_SAMPLE_STORES().filter(function (r) {
        return sampleMatch(r, filters);
      }))
    : rmCheckSchema().then(function () {
        return domo.post("/sql/v1/" + DATASET, storesSql({ filters: filters, period: s.period }), { contentType: "text/plain" }).then(toRows);
      });
  rows.then(function (list) {
    if (key !== rmStatsKey) return;
    var acc = {};
    list.map(toStore).filter(rmStateKept).forEach(function (st) {
      var a = acc[st.region] || (acc[st.region] = { stores: 0, states: {}, members: {} });
      a.stores++;
      if (st.state) a.states[st.state] = true;
      if (st.member) a.members[st.member] = true;
    });
    rmRegionStats = {};
    Object.keys(acc).forEach(function (r) {
      rmRegionStats[r] = { stores: acc[r].stores, states: Object.keys(acc[r].states).length, members: Object.keys(acc[r].members).length };
      regionColor(r);
    });
    if (typeof renderFilters === "function" && state.openKey) renderFilters();
  }).catch(function (err) {
    rmStatsKey = null;
    if (window.console) console.warn("Region counts couldn’t load", err);
  });
}

window.filterOptionMeta = function (key, value) {
  if (key !== "region") return "";
  var s = rmRegionStats[value];
  var swatch = '<span class="rm-swatch dd__swatch" style="background:' + regionColor(value) + '"></span>';
  if (!s) return swatch;
  return swatch + '<span class="dd__option-meta">' + plural(s.stores, "store", "stores") + " · " +
    plural(s.states, "state", "states") + " · " + plural(s.members, "member", "members") + "</span>";
};

var rmToken = 0;
function loadStores() {
  var token = ++rmToken;
  var s = UPCReport.getState();
  rm.loading = true;
  rm.error = null;
  renderRegionMap();

  var request = !hasDomo()
    ? Promise.resolve(RM_SAMPLE_STORES().filter(function (r) {
        return sampleMatch(r, s.filters);
      }))
    : rmCheckSchema().then(function () {
        var sql = storesSql(s);
        return domo.post("/sql/v1/" + DATASET, sql, { contentType: "text/plain" }).then(toRows, function (err) {
          if (window.console) console.error("Region Map query failed", sql, err);
          throw err;
        });
      });

  loadRegionStats(s);

  Promise.all([request, loadGeo()])
    .then(function (res) {
      var rows = res[0];
      return rows.some(needsCityLookup) ? loadCities().then(function () { return rows; }) : rows;
    })
    .then(function (rows) {
      if (token !== rmToken) return;
      rm.stores = rows.map(toStore).filter(rmStateKept);
      rm.unplaced = rm.stores.filter(function (st) {
        return !st.state;
      }).length;
      uniq(rm.stores.map(function (st) {
        return st.region;
      })).sort().forEach(regionColor);
      if (rm.selState && !rm.stores.some(function (st) { return st.state === rm.selState; })) rm.selState = null;
      if (rm.selRegion && !rm.stores.some(function (st) { return st.region === rm.selRegion; })) rm.selRegion = null;
      if (rm.selCity && !rm.stores.some(function (st) { return st.coords && cityId(st) === rm.selCity; })) rm.selCity = null;
      rm.loading = false;
      renderRegionMap();
    })
    .catch(function (err) {
      if (token !== rmToken) return;
      rm.loading = false;
      rm.error = "Couldn’t load the map: " + errorText(err);
      renderRegionMap();
    });
}

var citiesPromise = null;
function loadCities() {
  if (!citiesPromise) {
    citiesPromise = fetch("assets/us-cities.json")
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (json) {
        CITY_COORDS = json;
      })
      .catch(function (err) {
        if (window.console) console.warn("City coordinates unavailable", err);
      });
  }
  return citiesPromise;
}

var geoPromise = null;
setTimeout(loadGeo, 0);
function loadGeo() {
  if (!geoPromise) {
    var world = fetch("assets/countries-110m.json")
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .catch(function () {
        return null;
      });
    geoPromise = Promise.all([fetch("assets/states-10m.json"), world])
      .then(function (res) {
        var r = res[0];
        var w = res[1];
        rmNeighbors = w
          ? { type: "FeatureCollection", features: topojson.feature(w, w.objects.countries).features.filter(function (f) {
              return f.id === "124" || f.id === "484";
            }) }
          : null;
        if (!r.ok) throw new Error("map shapes HTTP " + r.status);
        return r.json();
      })
      .then(function (topo) {
        var obj = {
          type: "GeometryCollection",
          geometries: topo.objects.states.geometries.filter(function (g) { return rmLower48Id(g.id); })
        };
        rmGeo = {
          topo: topo,
          statesObj: obj,
          states: topojson.feature(topo, obj),
          nation: topojson.mesh(topo, obj, function (a, b) { return a === b; })
        };
      });
  }
  return geoPromise;
}


function uniq(list) {
  var seen = {};
  return list.filter(function (v) {
    if (seen[v]) return false;
    seen[v] = true;
    return true;
  });
}

function rmStores() {
  return rmWeather && typeof rhStoreFilter === "function" ? rm.stores.filter(rhStoreFilter()) : rm.stores;
}


var RM_WEATHER_DEFAULT = false;
var rmWeather = RM_WEATHER_DEFAULT;

function rmRenderWeatherToggle() {
  var opts = document.querySelectorAll("#wx .measure__opt");
  for (var i = 0; i < opts.length; i++) {
    opts[i].setAttribute("aria-checked", String((opts[i].getAttribute("data-wx") === "on") === rmWeather));
  }
}

function rmSetWeather(on) {
  rmWeather = on;
  if (!on) {
    if (typeof rh !== "undefined") rh.focus = null;
    rmPanel = null;
    if (typeof rhCloseImpact === "function") rhCloseImpact();
    var status = document.getElementById("live-status");
    if (status) status.hidden = true;
  }
  rmRenderWeatherToggle();
  if (!rm.loading && !rm.error) renderRegionMap();
  if (typeof refreshClearAll === "function") refreshClearAll();
}

document.addEventListener("click", function (ev) {
  var b = ev.target.closest && ev.target.closest("[data-wx]");
  if (!b) return;
  var on = b.getAttribute("data-wx") === "on";
  if (on !== rmWeather) rmSetWeather(on);
});

function byState() {
  var out = {};
  rmStores().forEach(function (st) {
    if (!st.state) return;
    var s = out[st.state] || (out[st.state] = { stores: [], regions: {}, cities: {} });
    s.stores.push(st);
    s.regions[st.region] = (s.regions[st.region] || 0) + 1;
    if (st.city) s.cities[st.city] = (s.cities[st.city] || 0) + 1;
  });
  Object.keys(out).forEach(function (id) {
    var s = out[id];
    s.region = Object.keys(s.regions).sort(function (a, b) {
      return s.regions[b] - s.regions[a] || a.localeCompare(b);
    })[0];
  });
  return out;
}

function byRegion() {
  var out = {};
  rmStores().forEach(function (st) {
    var r = out[st.region] || (out[st.region] = { stores: 0, states: {} });
    r.stores++;
    if (st.state) r.states[st.state] = true;
  });
  return out;
}


var rmNum = new Intl.NumberFormat("en-US");

function plural(n, one, many) {
  return rmNum.format(n) + " " + (n === 1 ? one : many);
}

function legendHtml(regions) {
  var names = Object.keys(regions).sort(function (a, b) {
    return regions[b].stores - regions[a].stores || a.localeCompare(b);
  });
  return (
    '<section class="rm-panel"><header class="rm-panel__head"><h3>POS Regions</h3>' +
    (rm.selRegion ? '<button type="button" class="rm-link" data-rm="clear-region">Show all</button>' : "") +
    "</header>" +
    '<ul class="rm-legend">' + names.map(function (n) {
      var r = regions[n];
      var on = rm.selRegion === n;
      return '<li><button type="button" class="rm-legend__item' + (on ? " is-on" : "") + (rm.selRegion && !on ? " is-dim" : "") +
        '" data-region="' + escapeHtml(n) + '" aria-pressed="' + on + '">' +
        '<span class="rm-swatch" style="background:' + regionColor(n) + '"></span>' +
        '<span class="rm-legend__name">' + escapeHtml(n) + "</span>" +
        '<span class="rm-legend__meta">' + plural(r.stores, "store", "stores") + " · " +
        plural(Object.keys(r.states).length, "state", "states") + "</span>" +
        "</button></li>";
    }).join("") + "</ul></section>"
  );
}

function cityId(st) {
  var key = cityKey(st.city);
  if (!key && st.coords) key = "@" + st.coords[0].toFixed(3) + "," + st.coords[1].toFixed(3);
  return st.state + "|" + key;
}

function byCity() {
  var out = {};
  rmStores().forEach(function (st) {
    if (!st.coords) return;
    var id = cityId(st);
    var c = out[id] || (out[id] = { id: id, name: st.city || "(no city)", state: st.state, lat: 0, lon: 0, stores: [], regions: {} });
    c.stores.push(st);
    c.lat += (st.coords[0] - c.lat) / c.stores.length;
    c.lon += (st.coords[1] - c.lon) / c.stores.length;
    c.regions[st.region] = (c.regions[st.region] || 0) + 1;
  });
  Object.keys(out).forEach(function (id) {
    var c = out[id];
    c.region = Object.keys(c.regions).sort(function (a, b) {
      return c.regions[b] - c.regions[a] || a.localeCompare(b);
    })[0];
  });
  return out;
}

function listStores() {
  var list = rmStores().filter(function (st) {
    if (rm.selCity && (!st.coords || cityId(st) !== rm.selCity)) return false;
    if (rm.selState && st.state !== rm.selState) return false;
    if (rm.selRegion && st.region !== rm.selRegion) return false;
    return true;
  });
  var term = rm.search.trim().toLowerCase();
  if (term) {
    list = list.filter(function (st) {
      return (st.name + " " + st.number + " " + st.city + " " + st.member + " " + st.memberLabel).toLowerCase().indexOf(term) !== -1;
    });
  }
  return list.sort(function (a, b) {
    return (a.stateRaw + "").localeCompare(b.stateRaw + "") || a.city.localeCompare(b.city) ||
      a.name.localeCompare(b.name, undefined, { numeric: true });
  });
}

var STORE_LIST_MAX = 300;

function selectionTitle() {
  if (rm.selCity) {
    var parts = rm.selCity.split("|");
    var any = rm.stores.filter(function (st) {
      return st.coords && cityId(st) === rm.selCity;
    })[0];
    return (any ? any.city : parts[1]) + ", " + US_STATES[parts[0]][0];
  }
  if (rm.selState) return US_STATES[rm.selState][1];
  if (rm.selRegion) return rm.selRegion;
  if (typeof rhFocusTitle === "function" && rhFocusTitle()) return rhFocusTitle();
  return "All member stores";
}

var rmStoresOpen = (function () {
  try {
    return localStorage.getItem("posreports.regionMap.storesOpen") !== "0";
  } catch (e) {
    return true;
  }
})();

function storesPanelHtml() {
  var list = listStores();
  var shown = list.slice(0, STORE_LIST_MAX);
  rmListedStores = shown;
  var items = shown.map(function (st, i) {
    var title = st.name || (st.number ? "Store #" + st.number : "Store");
    var sub = [st.number && st.name ? "#" + st.number : "", st.city ? st.city + (st.stateRaw ? ", " + st.stateRaw : "") : st.stateRaw]
      .filter(Boolean).join(" · ");
    return '<li class="rm-store" data-store="' + i + '"><span class="rm-swatch rm-swatch--dot" style="background:' + regionColor(st.region) + '"></span>' +
      '<span class="rm-store__text"><span class="rm-store__name">' + escapeHtml(title) + "</span>" +
      '<span class="rm-store__sub">' + escapeHtml(sub) + "</span>" +
      (st.member ? '<span class="rm-store__member">' + escapeHtml(st.memberLabel) + "</span>" : "") +
      "</span></li>";
  }).join("");
  var note = list.length > shown.length ? '<p class="rm-note">Showing ' + shown.length + " of " + rmNum.format(list.length) + ". Search to narrow the list.</p>" : "";
  if (!list.length) note = '<p class="rm-note">No stores match.</p>';
  var clear = rm.selCity ? "Clear city" : rm.selState ? "Clear state" : "";
  return (
    '<section class="rm-panel rm-panel--stores' + (rmStoresOpen ? "" : " is-collapsed") + '"><header class="rm-panel__head">' +
    '<button type="button" class="rm-collapse" data-rm="toggle-stores" aria-expanded="' + rmStoresOpen + '" aria-controls="rm-stores-body">' +
    '<svg class="rm-collapse__chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>' +
    '<h3>' + escapeHtml(selectionTitle()) + ' <span class="rm-count">' + rmNum.format(list.length) + "</span></h3></button>" +
    (clear ? '<button type="button" class="rm-link" data-rm="clear-place">' + clear + "</button>" : "") +
    "</header>" +
    '<div class="rm-panel__body" id="rm-stores-body"' + (rmStoresOpen ? "" : " hidden") + ">" +
    '<input class="rm-search" type="search" id="rm-search" placeholder="Search store, number, city or member" value="' +
    escapeHtml(rm.search) + '" autocomplete="off" />' +
    '<ul class="rm-stores">' + items + "</ul>" + note + "</div></section>"
  );
}

function renderRegionMap() {
  var states = byState();
  var regions = byRegion();
  var cities = byCity();
  var notes = Object.keys(rm.missing).map(function (k) {
    return rm.missing[k];
  });
  if (typeof rhFocusNote === "function" && rhFocusNote()) notes.push(rhFocusNote());
  if (rm.unplaced) notes.push(plural(rm.unplaced, "store has", "stores have") + " a state the map doesn’t recognize.");
  var noCoords = rm.stores.filter(function (st) {
    return st.state && !st.coords;
  });
  if (noCoords.length && CITY_COORDS) {
    var names = uniq(noCoords.map(function (st) {
      return (st.city || "(no city)") + ", " + US_STATES[st.state][0];
    }));
    notes.push(plural(noCoords.length, "store", "stores") + " in " + plural(names.length, "city", "cities") +
      " couldn’t be matched to coordinates, so they show in their state but not as a dot: " +
      names.slice(0, 8).join("; ") + (names.length > 8 ? "; …" : "") + ".");
  }

  var mapBody = rm.loading
    ? '<div class="t-status">Loading map…</div>'
    : rm.error
      ? '<div class="t-status is-error">' + escapeHtml(rm.error) + "</div>"
      : '<div class="rm-map" id="rm-map">' +
        '<div class="rm-zoom" role="group" aria-label="Map zoom">' +
        '<button type="button" class="rm-zoom__btn" data-zoom="in" aria-label="Zoom in" title="Zoom in">+</button>' +
        '<button type="button" class="rm-zoom__btn" data-zoom="out" aria-label="Zoom out" title="Zoom out">−</button>' +
        '<button type="button" class="rm-zoom__btn rm-zoom__btn--reset" data-zoom="reset" aria-label="Reset zoom" title="Reset zoom">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.6"/><path d="M4 4v4h4"/></svg></button>' +
        "</div></div>";

  var searching = document.activeElement && document.activeElement.id === "rm-search";

  rmEls.slot.innerHTML =
    '<div class="rm-body">' +
    '<div class="rm-main">' +
    '<article class="rm-card">' +
    '<header class="rm-card__head"><div><h2 class="rm-card__title">Member Stores by POS Region</h2>' +
    '<span class="rm-card__hint rm-for-desktop">Hover anything for details · click a city, state, hurricane or tornado warning to list its stores · drag to pan</span>' +
    '<span class="rm-card__hint rm-for-phone">Tap a city, state, hurricane or tornado warning for details · pinch with two fingers to zoom</span></div>' +
    '<span class="rm-key"><span class="rm-key__dots"><i></i><i></i><i></i></span>City · size = number of stores</span></header>' +
    (rmWeather && typeof rhBarHtml === "function" && !rm.loading && !rm.error ? rhBarHtml() : "") +
    mapBody +
    (rmWeather && !rm.loading && !rm.error ? '<div class="rw-key" id="rw-key"></div>' : "") +
    (notes.length && !rm.loading ? '<p class="rm-foot">' + escapeHtml(notes.join(" ")) + "</p>" : "") +
    "</article></div>" +
    '<aside class="rm-side">' + (rm.loading || rm.error ? "" :
      (rmWeather && typeof rwCardHtml === "function" ? rwCardHtml() : "") + storesPanelHtml()) + "</aside>" +
    "</div>";

  if (!rm.loading && !rm.error) drawMap(states, cities);
  if (rmWeather) {
    if (!rm.loading && !rm.error && typeof rwFillKey === "function") rwFillKey();
    if (!rm.loading && !rm.error && typeof riAfterRender === "function") riAfterRender();
    if (!rm.loading && !rm.error) rmPanelShow();
  }
  if (searching) {
    var box = document.getElementById("rm-search");
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  }
  rmEls.exportBtn.disabled = rm.loading || !!rm.error || !rm.stores.length;
}

var rmShapes = null;
function rmShapeCache(W, H) {
  if (rmShapes && rmShapes.geo === rmGeo && rmShapes.W === W && rmShapes.H === H) return rmShapes;
  var paths = new WeakMap();
  rmShapes = {
    geo: rmGeo, W: W, H: H,
    projection: d3.geoAlbers().fitExtent([[6, 6], [W - 6, H - 6]], rmGeo.states),
    borders: null,
    centroids: {},
    d: function (obj, path) {
      var s = paths.get(obj);
      if (s === undefined) {
        s = path(obj);
        paths.set(obj, s);
      }
      return s;
    }
  };
  return rmShapes;
}

function drawMap(states, cities) {
  rmTip().hidden = true;
  var W = 975;
  var H = 610;
  var drawn = rmGeo.states;
  var sc = rmShapeCache(W, H);
  var projection = sc.projection;
  var path = d3.geoPath(projection);
  var svg = d3.select("#rm-map").append("svg")
    .attr("viewBox", "0 0 " + W + " " + H)
    .attr("class", "rm-svg")
    .attr("role", "img")
    .attr("aria-label", "Map of the United States: states shaded by POS region, dots for cities with member stores, with live storm, flood and wildfire markers");

  var lower48 = projection;
  var lpath = d3.geoPath(lower48);
  var defs = svg.append("defs");
  var oceanGrad = defs.append("linearGradient").attr("id", "rm-ocean").attr("x1", "0").attr("y1", "0").attr("x2", "0").attr("y2", "1");
  oceanGrad.append("stop").attr("offset", "0%").attr("stop-color", "#e3eff9");
  oceanGrad.append("stop").attr("offset", "100%").attr("stop-color", "#c9dff2");
  var waves = defs.append("pattern").attr("id", "rm-waves").attr("width", 46).attr("height", 18).attr("patternUnits", "userSpaceOnUse");
  waves.append("path").attr("d", "M0 9 q 5.75 -5 11.5 0 t 11.5 0 t 11.5 0 t 11.5 0").attr("class", "rm-wave");
  var back = svg.append("g").attr("class", "rm-backdrop").attr("aria-hidden", "true");
  back.append("rect").attr("x", -W).attr("y", -H).attr("width", 3 * W).attr("height", 3 * H).attr("fill", "url(#rm-ocean)");
  back.append("rect").attr("x", -W).attr("y", -H).attr("width", 3 * W).attr("height", 3 * H).attr("fill", "url(#rm-waves)").attr("opacity", 0.55);
  if (rmNeighbors) {
    back.selectAll("path.rm-neighbor").data(rmNeighbors.features).join("path")
      .attr("class", "rm-neighbor").attr("d", function (f) { return sc.d(f, lpath); });
    [["CANADA", -100, 51.2], ["MEXICO", -100.6, 25.4]].forEach(function (n) {
      var xy = lower48([n[1], n[2]]);
      if (xy) back.append("text").attr("class", "rm-country").attr("x", xy[0]).attr("y", xy[1]).text(n[0]);
    });
  }
  back.append("path").datum(rmGeo.nation).attr("class", "rm-land").attr("d", sc.d(rmGeo.nation, path));

  function dimState(s) {
    return rm.selRegion && (!s || !s.regions[rm.selRegion]);
  }

  var gStates = svg.append("g");
  gStates.selectAll("path")
    .data(drawn.features)
    .join("path")
    .attr("class", function (f) {
      var s = states[f.id];
      var cls = "rm-state" + (s ? " has-stores" : "");
      if (rm.selState === f.id) cls += " is-selected";
      if (dimState(s)) cls += " is-dim";
      return cls;
    })
    .attr("d", function (f) { return sc.d(f, path); })
    .attr("fill", function (f) {
      return states[f.id] ? regionColor(states[f.id].region) : RM_EMPTY;
    })
    .attr("fill-opacity", function (f) {
      return states[f.id] ? 0.32 : 1;
    });

  if (!sc.borders) sc.borders = path(topojson.mesh(rmGeo.topo, rmGeo.statesObj, function (a, b) { return a !== b; }));
  svg.append("path").attr("class", "rm-borders").attr("d", sc.borders);
  svg.append("path").attr("class", "rm-nation").attr("d", sc.d(rmGeo.nation, path));

  if (rmWeather && typeof drawHazardAreas === "function") drawHazardAreas(svg, path);

  var historyMode = typeof rhHistoryMode === "function" && rhHistoryMode();
  if (rmWeather && typeof drawFronts === "function" && !historyMode) drawFronts(svg, lower48, W, H, rmTip());

  if (rmWeather && typeof drawHazardMarkers === "function") drawHazardMarkers(svg, path, projection, rmTip());
  if (rmWeather && (typeof rhLayerOn !== "function" || rhLayerOn("storms"))) {
    drawStorms(svg, lower48, W, H);
    drawStormTracks(svg, lower48, W, H);
  } else {
    rmStormBoxes = [];
  }
  rmOceanLabels(back, lower48, W, H);

  var list = Object.keys(cities).map(function (id) {
    var c = cities[id];
    var xy = projection([c.lon, c.lat]);
    return xy ? Object.assign({ x: xy[0], y: xy[1] }, c) : null;
  }).filter(Boolean).sort(function (a, b) {
    return b.stores.length - a.stores.length;
  });
  var r = d3.scaleSqrt().domain([0, d3.max(list, function (c) { return c.stores.length; }) || 1]).range([0, 15]);
  function radius(c) {
    return Math.max(4, r(c.stores.length));
  }
  var gCities = svg.append("g").attr("class", "rm-cities");
  var dots = gCities.selectAll("g").data(list).join("g")
    .attr("class", function (c) {
      var cls = "rm-city";
      if (rm.selCity === c.id) cls += " is-selected";
      if (rm.selRegion && !c.regions[rm.selRegion]) cls += " is-dim";
      if (rm.selState && c.state !== rm.selState) cls += " is-dim";
      return cls;
    })
    .attr("transform", function (c) {
      return "translate(" + c.x + "," + c.y + ")";
    });
  var risk = rmWeather && typeof rwPathStores === "function" ? rwPathStores() : null;
  if (risk && risk.size) {
    dots.filter(function (c) {
      return c.stores.some(function (st) { return risk.has(st); });
    }).classed("is-risk", true).append("circle").attr("class", "rm-city__pulse").attr("r", radius);
  }
  dots.append("circle").attr("class", "rm-city__dot").attr("r", radius).attr("fill", function (c) {
    return regionColor(c.region);
  });
  dots.filter(function (c) {
    return radius(c) >= 10;
  }).append("text").attr("dy", "0.35em").text(function (c) {
    return c.stores.length;
  });

  var regionStates = {};
  Object.keys(states).forEach(function (id) {
    (regionStates[states[id].region] = regionStates[states[id].region] || []).push(id);
  });
  var geoms = rmGeo.statesObj.geometries;
  var labels = Object.keys(regionStates).map(function (name) {
    var ids = regionStates[name];
    var key = ids.slice().sort().join(",");
    var c = sc.centroids[key] || (sc.centroids[key] = path.centroid(topojson.merge(rmGeo.topo, geoms.filter(function (g) {
      return ids.indexOf(g.id) !== -1;
    }))));
    return { name: name, x: c[0], y: c[1] };
  }).filter(function (l) {
    return isFinite(l.x) && isFinite(l.y);
  });
  labels.forEach(function (l) {
    var w = l.name.length * 7.6 + 10;
    var spots = [[0, 0], [0, -26], [0, 26], [-w / 2 - 12, 0], [w / 2 + 12, 0], [0, -48], [0, 48]];
    var best = null;
    spots.forEach(function (s, i) {
      var cx = l.x + s[0];
      var cy = l.y + s[1];
      var hit = 0;
      list.forEach(function (d) {
        var rad = radius(d) + 2;
        var dx = Math.max(Math.abs(d.x - cx) - w / 2, 0);
        var dy = Math.max(Math.abs(d.y - cy) - 9, 0);
        if (dx * dx + dy * dy < rad * rad) hit += d.stores.length;
      });
      var score = hit * 100 + i;
      if (!best || score < best.score) best = { score: score, x: cx, y: cy };
    });
    l.x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, best.x));
    l.y = Math.max(14, Math.min(H - 14, best.y));
  });
  var lab = svg.append("g").attr("class", "rm-labels").selectAll("g").data(labels).join("g")
    .attr("class", function (l) {
      return "rm-label" + (rm.selRegion && rm.selRegion !== l.name ? " is-dim" : "");
    })
    .attr("transform", function (l) {
      return "translate(" + l.x + "," + l.y + ")";
    });
  lab.append("text").attr("class", "rm-label__halo").attr("dy", "0.35em").text(function (l) { return l.name; });
  lab.append("text").attr("class", "rm-label__text").attr("dy", "0.35em").text(function (l) { return l.name; });

  var tip = rmTip();
  gStates.selectAll("path")
    .on("mousemove", function (ev, f) {
      showStateTip(ev, f, states[f.id], tip);
    })
    .on("mouseleave", function () {
      tip.hidden = true;
    })
    .on("click", function (ev, f) {
      if (!states[f.id]) {
        if (rmPhone()) showStateTip(ev, f, null, rmTip());
        return;
      }
      rm.selState = rm.selState === f.id ? null : f.id;
      rm.selCity = null;
      rm.search = "";
      renderRegionMap();
      if (rmPhone()) showStateTip(ev, f, states[f.id], rmTip());
    });
  setupZoom(svg, W, H);

  dots
    .on("mousemove", function (ev, c) {
      showCityTip(ev, c, tip);
    })
    .on("mouseleave", function () {
      tip.hidden = true;
    })
    .on("click", function (ev, c) {
      ev.stopPropagation();
      rm.selCity = rm.selCity === c.id ? null : c.id;
      rm.search = "";
      renderRegionMap();
      if (rmPhone()) showCityTip(ev, c, rmTip());
    });
}

function rmPhone() {
  return document.documentElement.getAttribute("data-view") === "phone";
}

var RM_OCEANS = [
  ["Pacific", "Ocean", [[-122.5, 31.5], [-125.6, 38.5], [-125.2, 43.5], [-119.5, 29.2]]],
  ["Atlantic", "Ocean", [[-71, 30.5], [-67.5, 37.5], [-75, 27.5], [-64, 33]]],
  ["Gulf of", "Mexico", [[-89.5, 26.4], [-92.6, 26.3], [-86.3, 25.4], [-94.6, 25.2]]]
];

function rmOceanLabels(back, proj, W, H) {
  var land = [rmGeo.nation].concat(rmNeighbors ? rmNeighbors.features : []);
  function onLand(x, y) {
    var ll = proj.invert([x, y]);
    return ll && land.some(function (f) { return d3.geoContains(f, ll); });
  }
  RM_OCEANS.forEach(function (o) {
    var t = back.append("text").attr("class", "rm-ocean-label");
    var a = t.append("tspan").text(o[0]);
    var b = t.append("tspan").attr("dy", 19).text(o[1]);
    var ok = o[2].some(function (spot) {
      var xy = proj(spot);
      if (!xy) return false;
      t.attr("x", xy[0]).attr("y", xy[1] - 9);
      a.attr("x", xy[0]);
      b.attr("x", xy[0]);
      var bb = t.node().getBBox();
      var box = rmBox(bb.x - 4, bb.y - 2, bb.width + 8, bb.height + 4);
      if (box.x < 4 || box.y < 4 || box.x + box.w > W - 4 || box.y + box.h > H - 4) return false;
      if (rmStormBoxes.some(function (s) { return rmOverlap(box, s) > 0; })) return false;
      for (var i = 0; i <= 4; i++) {
        for (var j = 0; j <= 2; j++) {
          if (onLand(box.x + box.w * i / 4, box.y + box.h * j / 2)) return false;
        }
      }
      return true;
    });
    if (!ok) t.remove();
  });
}


var RM_ZOOM_MIN = 0.5;
var rmZoom = null;
var rmZoomT = null;

function setupZoom(svg, W, H) {
  var layer = svg.insert("g", ":first-child").attr("class", "rm-zoom-layer");
  var node = layer.node();
  [].slice.call(svg.node().childNodes).forEach(function (child) {
    if (child === node || child.tagName === "defs") return;
    var cls = child.getAttribute && child.getAttribute("class") || "";
    if (/\b(rf-key|rm-storms)\b/.test(cls)) return;
    node.appendChild(child);
  });
  layer.selectAll(".rm-tracks, .rm-storm-pins").raise();
  svg.selectAll(".rm-storms, .rf-key").raise();
  function place(sel, k) {
    sel.attr("transform", function (d) {
      return "translate(" + d.x + "," + d.y + ") scale(" + 1 / k + ")";
    });
  }
  var reach = (1 / RM_ZOOM_MIN - 1) / 2;
  var behavior = d3.zoom()
    .scaleExtent([RM_ZOOM_MIN, 8])
    .translateExtent([[-W * reach, -H * reach], [W * (1 + reach), H * (1 + reach)]])
    .extent([[0, 0], [W, H]])
    .filter(function (ev) {
      if (/^touch/.test(ev.type)) return false;
      return ev.type !== "wheel" && ev.type !== "dblclick" && !ev.button;
    })
    .on("zoom", function (ev) {
      rmZoomT = ev.transform;
      layer.attr("transform", ev.transform);
      var k = ev.transform.k;
      place(layer.selectAll(".rm-city"), k);
      place(layer.selectAll(".rh-mark"), k);
      place(layer.selectAll(".rm-label"), k);
      place(layer.selectAll(".rm-track-pt"), k);
      place(layer.selectAll(".rm-storm-pin"), k);
      var t = ev.transform;
      svg.classed("is-zoomed", Math.abs(k - 1) > 0.001 || Math.abs(t.x) > 0.5 || Math.abs(t.y) > 0.5);
      svg.classed("is-zoomed-out", k < 0.999);
      var outBtn = document.querySelector('[data-zoom="out"]');
      if (outBtn) outBtn.disabled = k <= RM_ZOOM_MIN + 0.001;
    })
    .on("end", function (ev) {
      if (rmPinching) return;
      if (typeof rhDrawMarks === "function") rhDrawMarks(ev.transform.k);
    });
  svg.call(behavior);
  rmZoom = { svg: svg, behavior: behavior };
  svg.call(behavior.transform, rmZoomT || d3.zoomIdentity);
  rmPinch(svg, behavior);
}

var rmPinching = false;

function rmPinch(svg, behavior) {
  var node = svg.node();
  var start = null;
  function pts(ev) {
    return [d3.pointer(ev.touches[0], node), d3.pointer(ev.touches[1], node)];
  }
  function mid(p) {
    return [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2];
  }
  function dist(p) {
    return Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) || 1;
  }
  node.addEventListener("touchstart", function (ev) {
    if (ev.touches.length !== 2) return;
    ev.preventDefault();
    var p = pts(ev);
    var t = d3.zoomTransform(node);
    start = { t: t, d: dist(p), anchor: t.invert(mid(p)) };
    rmPinching = true;
    rmTip().hidden = true;
  }, { passive: false });
  node.addEventListener("touchmove", function (ev) {
    if (!start || ev.touches.length !== 2) return;
    ev.preventDefault();
    var p = pts(ev);
    var k = Math.max(RM_ZOOM_MIN, Math.min(8, start.t.k * dist(p) / start.d));
    var m = mid(p);
    svg.call(behavior.transform, d3.zoomIdentity.translate(m[0] - start.anchor[0] * k, m[1] - start.anchor[1] * k).scale(k));
  }, { passive: false });
  function done(ev) {
    if (!start || ev.touches.length >= 2) return;
    start = null;
    rmPinching = false;
    if (typeof rhDrawMarks === "function") rhDrawMarks(d3.zoomTransform(node).k);
  }
  node.addEventListener("touchend", done);
  node.addEventListener("touchcancel", done);
}

function rmZoomBy(what) {
  if (!rmZoom) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var target = reduce ? rmZoom.svg : rmZoom.svg.transition().duration(250);
  if (what === "reset") target.call(rmZoom.behavior.transform, d3.zoomIdentity);
  else target.call(rmZoom.behavior.scaleBy, what === "in" ? 1.6 : 1 / 1.6);
}

function rmZoomAt(x, y, k) {
  if (!rmZoom) return;
  k = Math.max(1, Math.min(8, k));
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var target = reduce ? rmZoom.svg : rmZoom.svg.transition().duration(450);
  target.call(rmZoom.behavior.transform, d3.zoomIdentity.translate(975 / 2 - k * x, 610 / 2 - k * y).scale(k));
}

function rmTip() {
  var tip = document.getElementById("rm-tip");
  if (!tip) {
    tip = document.createElement("div");
    tip.className = "rm-tip";
    tip.id = "rm-tip";
    tip.setAttribute("role", "tooltip");
    tip.hidden = true;
    document.documentElement.appendChild(tip);
    window.addEventListener("scroll", function () { tip.hidden = true; }, { passive: true });
  }
  return tip;
}

function placeTip(ev, tip) {
  tip.hidden = false;
  var gap = 16;
  var edge = 8;
  var w = tip.offsetWidth;
  var h = tip.offsetHeight;
  var vw = document.documentElement.clientWidth;
  var vh = document.documentElement.clientHeight;
  var x = ev.clientX + gap;
  var y = ev.clientY + gap;
  if (x + w > vw - edge) x = ev.clientX - w - gap;
  if (y + h > vh - edge) y = ev.clientY - h - gap;
  tip.style.left = Math.max(edge, x) + "px";
  tip.style.top = Math.max(edge, y) + "px";
}
function regionChips(counts) {
  var names = Object.keys(counts).sort(function (a, b) {
    return counts[b] - counts[a];
  });
  return names.map(function (rg) {
    return '<span class="rm-tip__region"><span class="rm-swatch" style="background:' + regionColor(rg) + '"></span>' +
      escapeHtml(rg) + (names.length > 1 ? " (" + counts[rg] + ")" : "") + "</span>";
  }).join("");
}

function showCityTip(ev, c, tip) {
  var key = "city|" + c.id;
  if (salesShown(tip, key)) return placeTip(ev, tip);
  var names = c.stores.map(function (st) {
    return st.name || (st.number ? "#" + st.number : "Store");
  });
  var one = c.stores.length === 1;
  tip.innerHTML =
    "<strong>" + escapeHtml(c.name + ", " + US_STATES[c.state][0]) + "</strong>" + regionChips(c.regions) +
    '<span class="rm-tip__stat"><b>' + rmNum.format(c.stores.length) + "</b> " + (one ? "store" : "stores") + "</span>" +
    '<span class="rm-tip__muted">' + escapeHtml(names.slice(0, 5).join(", ")) + (names.length > 5 ? ", …" : "") + "</span>" +
    salesSlotHtml(key, one ? "" : "All " + c.stores.length + " stores combined") +
    (one ? compareSlotHtml(key) : "") +
    '<span class="rm-tip__hint">' + (one ? "Click to list the store" : "Click to list stores · hover one in the list for its own line and nearby comparison") + "</span>";
  placeTip(ev, tip);
  fillSales(tip, key, c.stores, ev);
  if (one) fillCompare(tip, key, c.stores[0], ev);
}


var RM_SALES_MAX_STORES = 60;
var RM_WEEKLY_AFTER_DAYS = 120;
var rmSalesCache = {};
var rmMoney = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
var rmMoneyShort = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

function salesSlot(tip, key) {
  var slot = tip.querySelector('[data-role="sales"]');
  return slot && slot.getAttribute("data-key") === key ? slot : null;
}

function salesShown(tip, key) {
  return !tip.hidden && !!salesSlot(tip, key);
}

function salesSlotHtml(key, caption) {
  return '<span class="rm-spark" data-role="sales" data-key="' + escapeHtml(key) + '"><span class="rm-spark__head">Retail $ sold · ' + escapeHtml(salesPeriodLabel()) +
    (caption ? '<span class="rm-spark__cap">' + escapeHtml(caption) + "</span>" : "") + "</span>" +
    '<span class="rm-spark__msg">Loading sales…</span></span>';
}

function salesPeriodLabel() {
  var p = UPCReport.getState().period;
  return p ? p.label : "All Dates";
}

function storeMatchSql(st) {
  var parts = [rmQ(RM_FIELDS.member) + " = " + rmLit(st.member)];
  if (!rm.missing.storeNumber && st.number) parts.push(rmQ(RM_FIELDS.storeNumber) + " = " + rmLit(st.number));
  else if (!rm.missing.storeName && st.name) parts.push(rmQ(RM_FIELDS.storeName) + " = " + rmLit(st.name));
  return "(" + parts.join(" AND ") + ")";
}

var RM_ITEM_FILTERS = ["businessUnit", "programName"];

function itemFilterParts(filters) {
  return RM_ITEM_FILTERS.filter(function (f) {
    return filters[f] && filters[f].length;
  }).map(function (f) {
    return rmQ(f) + " IN (" + filters[f].map(rmLit).join(", ") + ")";
  });
}

function salesSql(stores, p, filters) {
  var where = ["(" + stores.map(storeMatchSql).join(" OR ") + ")"].concat(itemFilterParts(filters || {}));
  if (p && p.range && p.from && p.to) {
    where.push(rmQ(RM_DATE) + " >= " + rmLit(p.from) + " AND " + rmQ(RM_DATE) + " < " + rmLit(rmNextDay(p.to)));
  }
  return "SELECT " + rmQ(RM_DATE) + " AS d, SUM(" + rmQ(RM_SALES) + ") AS v FROM " + rmQ(DATASET) +
    " WHERE " + where.join(" AND ") + " GROUP BY " + rmQ(RM_DATE);
}

function sampleSales(key, p) {
  var seed = 7;
  for (var i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) % 2147483647;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  var to = p && p.to ? p.to : toYmd(new Date(Date.now() - 864e5));
  var from = p && p.from ? p.from : addDaysYmd(to, -364);
  var base = 800 + rand() * 4000;
  var rows = [];
  for (var d = from; d <= to; d = addDaysYmd(d, 1)) {
    var dow = new Date(d + "T12:00:00").getDay();
    rows.push({ d: d, v: Math.round(base * (dow === 6 ? 1.5 : dow === 0 ? 0.7 : 1) * (0.7 + rand() * 0.6)) });
  }
  return rows;
}

function loadSalesRows(stores, key) {
  var s = UPCReport.getState();
  var p = s.period;
  var items = {};
  RM_ITEM_FILTERS.forEach(function (f) {
    items[f] = s.filters[f] || [];
  });
  var cacheKey = key + "|" + JSON.stringify([p, items]);
  if (!rmSalesCache[cacheKey]) {
    rmSalesCache[cacheKey] = (!hasDomo()
      ? Promise.resolve(sampleSales(cacheKey, p))
      : domo.post("/sql/v1/" + DATASET, salesSql(stores, p, items), { contentType: "text/plain" }).then(toRows)
    ).catch(function (err) {
      delete rmSalesCache[cacheKey];
      throw err;
    });
  }
  return rmSalesCache[cacheKey];
}

function loadSales(stores, key) {
  var p = UPCReport.getState().period;
  return loadSalesRows(stores, key).then(function (rows) {
    return salesSeries(rows, p);
  });
}

function salesSeries(rows, p) {
  var byDay = {};
  rows.forEach(function (r) {
    var d = String(r.d == null ? "" : r.d).slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) byDay[d] = (byDay[d] || 0) + (Number(r.v) || 0);
  });
  var days = Object.keys(byDay).sort();
  var from = p && p.range && p.from ? p.from : days[0];
  var to = p && p.range && p.to ? p.to : days[days.length - 1];
  if (!from || !to) return { points: [], total: 0 };
  var points = [];
  for (var d = from; d <= to; d = addDaysYmd(d, 1)) points.push({ d: d, v: byDay[d] || 0 });
  var total = 0;
  points.forEach(function (pt) {
    total += pt.v;
  });
  var weekly = points.length > RM_WEEKLY_AFTER_DAYS;
  if (weekly) {
    var weeks = [];
    for (var end = points.length; end - 7 >= 0; end -= 7) {
      var wk = { d: points[end - 7].d, v: 0 };
      for (var k = end - 7; k < end; k++) wk.v += points[k].v;
      weeks.unshift(wk);
    }
    points = weeks;
  }
  var peak = points[0];
  points.forEach(function (pt) {
    if (pt.v > peak.v) peak = pt;
  });
  return { points: points, weekly: weekly, total: total, peak: peak, from: from, to: to };
}

function fillSales(tip, key, stores, ev) {
  var slot = salesSlot(tip, key);
  if (!slot) return;
  var msg = slot.querySelector(".rm-spark__msg");
  if (stores.length > RM_SALES_MAX_STORES) {
    msg.textContent = "Too many stores to chart together; click to list them.";
    return;
  }
  loadSales(stores, key).then(function (s) {
    if (!salesShown(tip, key)) return;
    msg.outerHTML = sparkHtml(s);
    placeTip(ev, tip);
  }, function (err) {
    if (window.console) console.warn("Store sales couldn’t load", err);
    if (salesSlot(tip, key)) msg.textContent = "Sales couldn’t load.";
  });
}

var rmSparkYears = false;
function shortDate(ymd) {
  return rmSparkYears ? formatDate(ymd) : formatDate(ymd).replace(/, \d{4}$/, "");
}

function sparkHtml(s) {
  if (!s.points.length || !s.total) {
    return '<span class="rm-spark__msg">No retail sales in this period.</span>';
  }
  rmSparkYears = String(s.from).slice(0, 4) !== String(s.to).slice(0, 4);
  var W = 248, H = 64, padT = 6, padB = 4, padX = 3;
  var max = Math.max.apply(null, s.points.map(function (p) { return p.v; })) || 1;
  var n = s.points.length;
  function x(i) { return padX + (n === 1 ? (W - 2 * padX) / 2 : (i * (W - 2 * padX)) / (n - 1)); }
  function y(v) { return padT + (1 - Math.max(0, v) / max) * (H - padT - padB); }
  var line = s.points.map(function (p, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(p.v).toFixed(1); }).join(" ");
  var area = line + " L" + x(n - 1).toFixed(1) + " " + (H - padB) + " L" + x(0).toFixed(1) + " " + (H - padB) + " Z";
  var last = s.points[n - 1];
  var unit = s.weekly ? "week of " : "";
  return (
    '<svg class="rm-spark__svg" viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Retail dollars sold, ' +
    escapeHtml(shortDate(s.from) + " to " + shortDate(s.to)) + ", total " + escapeHtml(rmMoney.format(s.total)) + '">' +
    '<line class="rm-spark__base" x1="0" x2="' + W + '" y1="' + (H - padB) + '" y2="' + (H - padB) + '"/>' +
    '<path class="rm-spark__area" d="' + area + '"/>' +
    '<path class="rm-spark__line" d="' + line + '"/>' +
    '<circle class="rm-spark__dot" r="3" cx="' + x(n - 1).toFixed(1) + '" cy="' + y(last.v).toFixed(1) + '"/>' +
    "</svg>" +
    '<span class="rm-spark__axis"><span>' + escapeHtml(shortDate(s.points[0].d)) + "</span><span>" + escapeHtml(shortDate(s.to)) + "</span></span>" +
    '<span class="rm-spark__stats"><span>Total <b>' + escapeHtml(rmMoney.format(s.total)) + "</b></span>" +
    "<span>Peak <b>" + escapeHtml(rmMoneyShort.format(s.peak.v)) + "</b> " + escapeHtml(unit + shortDate(s.peak.d)) + "</span></span>" +
    (s.weekly ? '<span class="rm-spark__note">Weekly totals</span>' : "")
  );
}


var RM_NEIGHBORS = 3;
var RM_MILES_PER_RADIAN = 3958.8;
var rmAllStoresPromise = null;

function storeKey(st) {
  return st.member + "|" + (st.number || st.name);
}

function allStores() {
  if (!rmAllStoresPromise) {
    rmAllStoresPromise = (!hasDomo()
      ? Promise.resolve(RM_SAMPLE_STORES())
      : rmCheckSchema().then(function () {
          return domo.post("/sql/v1/" + DATASET, storesSql({ filters: {} }), { contentType: "text/plain" }).then(toRows);
        })
    ).then(function (rows) {
      return rows.map(toStore).filter(function (st) { return st.coords && rmStateKept(st); });
    }).catch(function (err) {
      rmAllStoresPromise = null;
      throw err;
    });
  }
  return rmAllStoresPromise;
}

function nearestStores(st, pool) {
  if (!st.coords) return [];
  var here = [st.coords[1], st.coords[0]];
  var me = storeKey(st);
  return pool.filter(function (o) {
    return storeKey(o) !== me;
  }).map(function (o) {
    return { st: o, miles: d3.geoDistance(here, [o.coords[1], o.coords[0]]) * RM_MILES_PER_RADIAN };
  }).sort(function (a, b) {
    return a.miles - b.miles;
  }).slice(0, RM_NEIGHBORS);
}

function compareSlotHtml(key) {
  return '<span class="rm-spark" data-role="compare" data-key="' + escapeHtml(key) + '"><span class="rm-spark__head">vs 3 nearby member stores' +
    '<span class="rm-spark__cap">' + escapeHtml(salesPeriodLabel()) + "</span></span>" +
    '<span class="rm-spark__msg">Finding nearby stores…</span></span>';
}

function compareSlot(tip, key) {
  var slot = tip.querySelector('[data-role="compare"]');
  return slot && slot.getAttribute("data-key") === key ? slot : null;
}

function fillCompare(tip, key, st, ev) {
  var slot = compareSlot(tip, key);
  if (!slot) return;
  var msg = slot.querySelector(".rm-spark__msg");
  if (!st.coords) {
    msg.textContent = "This store’s city isn’t on the map, so nearby stores can’t be found.";
    return;
  }
  var p = UPCReport.getState().period;
  allStores().then(function (pool) {
    var near = nearestStores(st, pool);
    if (!near.length) throw new Error("no nearby stores");
    var nKey = "near|" + near.map(function (n) { return storeKey(n.st); }).sort().join(",");
    return Promise.all([loadSalesRows([st], key), loadSalesRows(near.map(function (n) { return n.st; }), nKey)]).then(function (res) {
      if (!compareSlot(tip, key) || tip.hidden) return;
      var span = p;
      if (!p || !p.range) {
        var days = res[0].concat(res[1]).map(function (r) { return String(r.d == null ? "" : r.d).slice(0, 10); })
          .filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d); }).sort();
        span = days.length ? { range: true, from: days[0], to: days[days.length - 1] } : null;
      }
      var mine = salesSeries(res[0], span);
      var theirs = salesSeries(res[1].map(function (r) { return { d: r.d, v: (Number(r.v) || 0) / near.length }; }), span);
      msg.outerHTML = compareHtml(mine, theirs, near);
      placeTip(ev, tip);
    });
  }).catch(function (err) {
    if (window.console) console.warn("Nearby store comparison couldn’t load", err);
    if (compareSlot(tip, key)) msg.textContent = "Nearby comparison couldn’t load.";
  });
}

function compareHtml(mine, theirs, near) {
  if (!mine.points.length || (!mine.total && !theirs.total)) {
    return '<span class="rm-spark__msg">No retail sales here or nearby in this period.</span>';
  }
  rmSparkYears = String(mine.from).slice(0, 4) !== String(mine.to).slice(0, 4);
  var W = 248, H = 72, padT = 6, padB = 4, padX = 3;
  var all = mine.points.concat(theirs.points).map(function (p) { return p.v; });
  var max = Math.max.apply(null, all) || 1;
  var n = mine.points.length;
  function x(i) { return padX + (n === 1 ? (W - 2 * padX) / 2 : (i * (W - 2 * padX)) / (n - 1)); }
  function y(v) { return padT + (1 - Math.max(0, v) / max) * (H - padT - padB); }
  function line(s) {
    return s.points.map(function (p, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(p.v).toFixed(1); }).join(" ");
  }
  var diff = theirs.total ? (mine.total - theirs.total) / theirs.total : null;
  var diffText = diff == null ? "" : (diff >= 0 ? "+" : "−") + Math.abs(Math.round(diff * 100)) + "% vs nearby average";
  var names = near.map(function (o) {
    var nm = o.st.name || (o.st.number ? "#" + o.st.number : "Store");
    return nm + " (" + (o.miles < 1 ? "<1" : Math.round(o.miles)) + " mi)";
  }).join(", ");
  return (
    '<svg class="rm-spark__svg rm-spark__svg--compare" viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H +
    '" role="img" aria-label="This store ' + escapeHtml(rmMoney.format(mine.total)) + " versus nearby average " + escapeHtml(rmMoney.format(theirs.total)) + '">' +
    '<line class="rm-spark__base" x1="0" x2="' + W + '" y1="' + (H - padB) + '" y2="' + (H - padB) + '"/>' +
    '<path class="rm-cmp__near" d="' + line(theirs) + '"/>' +
    '<path class="rm-cmp__mine" d="' + line(mine) + '"/>' +
    "</svg>" +
    '<span class="rm-spark__axis"><span>' + escapeHtml(shortDate(mine.points[0].d)) + "</span><span>" + escapeHtml(shortDate(mine.to)) + "</span></span>" +
    '<span class="rm-cmp__legend">' +
    '<span><i class="rm-cmp__key rm-cmp__key--mine"></i>This store <b>' + escapeHtml(rmMoney.format(mine.total)) + "</b></span>" +
    '<span><i class="rm-cmp__key rm-cmp__key--near"></i>Nearby avg <b>' + escapeHtml(rmMoney.format(theirs.total)) + "</b></span></span>" +
    (diffText ? '<span class="rm-cmp__diff ' + (diff >= 0 ? "is-up" : "is-down") + '">' + escapeHtml(diffText) + "</span>" : "") +
    '<span class="rm-spark__note">Nearby: ' + escapeHtml(names) + (mine.weekly ? " · weekly totals" : "") + "</span>"
  );
}

function showStoreTip(ev, st, tip) {
  var key = "store|" + storeKey(st);
  if (salesShown(tip, key)) return placeTip(ev, tip);
  var title = st.name || (st.number ? "Store #" + st.number : "Store");
  var sub = [st.number && st.name ? "#" + st.number : "", st.city ? st.city + (st.stateRaw ? ", " + st.stateRaw : "") : st.stateRaw]
    .filter(Boolean).join(" · ");
  tip.innerHTML =
    "<strong>" + escapeHtml(title) + "</strong>" +
    (sub ? '<span class="rm-tip__muted">' + escapeHtml(sub) + "</span>" : "") +
    (st.member ? '<span class="rm-tip__muted">' + escapeHtml(st.memberLabel) + "</span>" : "") +
    salesSlotHtml(key, "") + compareSlotHtml(key);
  placeTip(ev, tip);
  fillSales(tip, key, [st], ev);
  fillCompare(tip, key, st, ev);
}

var rmListedStores = [];

document.addEventListener("mousemove", function (ev) {
  var li = ev.target.closest && ev.target.closest(".rm-store[data-store]");
  if (!li) return;
  var st = rmListedStores[+li.getAttribute("data-store")];
  if (st) showStoreTip(ev, st, rmTip());
});

document.addEventListener("mouseout", function (ev) {
  var li = ev.target.closest && ev.target.closest(".rm-store[data-store]");
  if (li && !li.contains(ev.relatedTarget)) rmTip().hidden = true;
});

document.addEventListener("click", function (ev) {
  if (!rmPhone()) return;
  var li = ev.target.closest && ev.target.closest(".rm-store[data-store]");
  if (!li) return;
  var st = rmListedStores[+li.getAttribute("data-store")];
  if (st) showStoreTip(ev, st, rmTip());
});

document.addEventListener("pointerdown", function (ev) {
  if (!rmPhone()) return;
  var tip = document.getElementById("rm-tip");
  if (tip && !tip.contains(ev.target)) tip.hidden = true;
}, true);

function showStateTip(ev, f, s, tip) {
  var info = US_STATES[f.id];
  var name = info ? info[1] : f.properties.name;
  if (!s) {
    tip.innerHTML = "<strong>" + escapeHtml(name) + '</strong><span class="rm-tip__muted">No member stores</span>';
  } else {
    var cities = Object.keys(s.cities);
    tip.innerHTML =
      "<strong>" + escapeHtml(name) + "</strong>" + regionChips(s.regions) +
      '<span class="rm-tip__stat"><b>' + rmNum.format(s.stores.length) + "</b> " + (s.stores.length === 1 ? "store" : "stores") +
      (rm.missing.city ? "" : " · <b>" + rmNum.format(cities.length) + "</b> " + (cities.length === 1 ? "city" : "cities")) + "</span>" +
      '<span class="rm-tip__hint">Click to list stores</span>';
  }
  placeTip(ev, tip);
}


function rmCsv(v) {
  var s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

window.posExportFilters = function () {
  var out = [];
  var sel = selectionTitle();
  if (sel !== "All member stores") out.push({ label: "Map selection", value: sel });
  if (rm.search.trim()) out.push({ label: "Store search", value: "“" + rm.search.trim() + "”" });
  return out;
};

function exportStores() {
  var lines = ["POS Region,State,City,Store Name,Store Number,Member Name"];
  listStores().forEach(function (st) {
    lines.push([st.region, st.stateRaw, st.city, st.name, st.number, st.memberLabel].map(rmCsv).join(","));
  });
  var name = "Region-Map-Stores_" + new Date().toISOString().slice(0, 10) + ".csv";
  name = POSExport.save(lines, name);
  showToast("Exported " + (lines.length - 1) + " stores to " + name + ".");
}


rmEls.exportBtn.addEventListener("click", exportStores);

rmEls.slot.addEventListener("click", function (e) {
  var reg = e.target.closest("[data-region]");
  if (reg) {
    var n = reg.getAttribute("data-region");
    rm.selRegion = rm.selRegion === n ? null : n;
    rm.selState = null;
    rm.selCity = null;
    rm.search = "";
    renderRegionMap();
    return;
  }
  var zb = e.target.closest("[data-zoom]");
  if (zb) {
    rmZoomBy(zb.getAttribute("data-zoom"));
    return;
  }
  var act = e.target.closest("[data-rm]");
  if (!act) return;
  if (act.getAttribute("data-rm") === "toggle-stores") {
    rmStoresOpen = !rmStoresOpen;
    try {
      localStorage.setItem("posreports.regionMap.storesOpen", rmStoresOpen ? "1" : "0");
    } catch (err) {}
    var panel = act.closest(".rm-panel--stores");
    panel.classList.toggle("is-collapsed", !rmStoresOpen);
    act.setAttribute("aria-expanded", rmStoresOpen);
    panel.querySelector(".rm-panel__body").hidden = !rmStoresOpen;
    return;
  }
  if (act.getAttribute("data-rm") === "clear-region") rm.selRegion = null;
  if (act.getAttribute("data-rm") === "clear-place") {
    rm.selCity = null;
    rm.selState = null;
  }
  renderRegionMap();
});

rmEls.slot.addEventListener("input", function (e) {
  if (e.target.id !== "rm-search") return;
  rm.search = e.target.value;
  var panel = rmEls.slot.querySelector(".rm-panel--stores");
  if (panel) {
    var wrap = document.createElement("div");
    wrap.innerHTML = storesPanelHtml();
    panel.replaceWith(wrap.firstChild);
    var box = document.getElementById("rm-search");
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  }
});

var rmTimer;
UPCReport.onChange(function () {
  clearTimeout(rmTimer);
  rmTimer = setTimeout(loadStores, 250);
});

UPCReport.ready.then(loadStores);
