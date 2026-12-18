

var RW_NEAR_LAYERS = ["storms", "tornadoes", "floods", "fires", "quakes"];
var RW_MAX_TORNADO_ROWS = 6;
var rwCache = null;

function rwThreats() {
  var at = rh.fetchedAt ? rh.fetchedAt.getTime() : 0;
  var storms = rmActiveStorms();
  var c = rwCache;
  if (c && c.stores === rm.stores && c.at === at && c.storms === storms && c.loaded === rh.loaded && c.mode === rhModeKey) return c;
  var out = { stores: rm.stores, at: at, storms: storms, loaded: rh.loaded, mode: rhModeKey, rows: [], quiet: [], path: new Set(), any: new Set() };
  var now = Date.now();

  storms.filter(function (s) { return RM_TRACKED[s.cls] && s.track && s.track.length > 1; }).forEach(function (s) {
    var hits = rmStoresInPath(s) || [];
    hits.forEach(function (h) { out.path.add(h.st); out.any.add(h.st); });
    var first = hits.filter(function (h) { return h.c && h.c.time != null; })[0];
    out.rows.push({
      icon: "hurr", sev: "red", open: "hurr:" + rmStormKey(s), n: hits.length,
      title: rmStormTitle(s),
      sub: rmStrengthText(s.cls, s.kt) + (first ? " · first store ~" + rmDayText(first.c.time).replace(/,.*/, "") + " " + rmHourText(first.c.time) : hits.length ? "" : " · no member stores in its path")
    });
  });

  var warnings = rh.tornadoes.filter(function (a) { return a.event === "Tornado Warning"; });
  var torRows = [];
  warnings.forEach(function (a) {
    var hits = rmTornadoHits(a, rhStormPath(a));
    if (!hits.length) return;
    hits.forEach(function (h) { out.path.add(h.st); out.any.add(h.st); });
    var t = hits[0].c && hits[0].c.time;
    var st = hits[0].st;
    var where = st.city ? st.city + (st.stateRaw ? ", " + st.stateRaw : "") : st.stateRaw;
    var issued = a.issued ? Date.parse(a.issued) : null;
    torRows.push({
      icon: "tornadoes", sev: "red", open: "tor:" + a.id, n: hits.length, at: t || issued || 0,
      title: "Tornado warning" + (where ? " · " + where : ""),
      sub: t ? (t < now ? "Passed " + rwDate(t) + "~" : "Arrives ~") + rmMinuteText(t)
        : rh.history && issued ? "Stores inside the warning area · " + rwDate(issued) + rmMinuteText(issued)
        : a.until ? "Stores inside the warning area · until " + rmMinuteText(Date.parse(a.until)) : "Stores inside the warning area"
    });
  });
  torRows.sort(function (x, y) { return x.at - y.at; });
  out.rows = out.rows.concat(torRows.slice(0, RW_MAX_TORNADO_ROWS));
  if (torRows.length > RW_MAX_TORNADO_ROWS) {
    out.rows.push({ icon: "tornadoes", sev: "red", focus: "tornadoes", n: null,
      title: "+ " + (torRows.length - RW_MAX_TORNADO_ROWS) + " more tornado warnings", sub: "Show stores near all tornado warnings" });
  }
  var torQuiet = warnings.length - torRows.length;

  if (!rh.history && rh.winter.all.length) {
    var wHits = rmWinterHits();
    var worst = 0;
    wHits.forEach(function (h) {
      worst = Math.max(worst, h.worst);
      out.any.add(h.st);
      if (h.worst >= 2) out.path.add(h.st);
    });
    out.rows.push({
      icon: "winter", sev: "blue", open: "winter", n: wHits.length,
      title: "Winter storm forecast",
      sub: wHits.length ? "Up to " + RH_WSSI_NAME[worst] + " impacts · next 3 days" : "No member stores in the impact areas"
    });
  }

  RW_NEAR_LAYERS.forEach(function (k) {
    var zones = rhImpactZones(k);
    if (!zones.length) return;
    var n = 0;
    rhNearMap(k).forEach(function (yes, st) {
      if (!yes) return;
      n++;
      out.any.add(st);
    });
    if (n) {
      out.rows.push({ icon: k, sev: "", focus: k, n: n, title: "Near " + RH_LABELS[k].toLowerCase(), sub: "Within " + RH_NEIGHBOR_MILES + " mi" + (rh.history ? " during these dates" : "") });
    } else {
      out.quiet.push(RH_LABELS[k].toLowerCase());
    }
  });
  if (torQuiet > 0 && !torRows.length) out.quietNote = plural(torQuiet, "tornado warning", "tornado warnings") + " active, none near member stores.";
  rwCache = out;
  return out;
}

function rwDate(ms) {
  return rh.history ? new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: RM_WEATHER_TZ }) + " " : "";
}

function rwPathStores() {
  if (typeof rh === "undefined" || rh.history || !rh.loaded && !rmActiveStorms().length) return null;
  return rwThreats().path;
}

var RW_HURR_ICON = '<svg class="rw-ico__svg" viewBox="-26 -26 52 52" aria-hidden="true"><g class="rm-storm__spin">' +
  '<path class="rm-storm__arms" d="M0 -9 C 10 -9 14 -18 6 -24 C 18 -20 20 -6 9 0 M0 9 C -10 9 -14 18 -6 24 C -18 20 -20 6 -9 0"/>' +
  '<circle class="rm-storm__body" r="10"/><circle class="rm-storm__eye" r="3.5"/></g></svg>';

var RW_CHEVRON = '<svg class="rw-row__chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';

function rwRowHtml(r) {
  var on = r.open ? rmPanel === r.open : rh.focus === r.focus;
  var attr = r.open ? ' data-rw-open="' + escapeHtml(r.open) + '"' : ' data-rw-focus="' + r.focus + '"';
  return '<li><button type="button" class="rw-row' + (r.sev ? " is-" + r.sev : "") + (on ? " is-on" : "") + (r.n === 0 ? " is-zero" : "") + '"' + attr +
    ' aria-pressed="' + on + '">' +
    '<span class="rw-ico">' + (r.icon === "hurr" ? RW_HURR_ICON : rhIconSvg(r.icon)) + "</span>" +
    '<span class="rw-row__text"><b>' + escapeHtml(r.title) + "</b><span>" + escapeHtml(r.sub) + "</span></span>" +
    (r.n != null ? '<span class="rw-row__n" title="Member stores">' + rmNum.format(r.n) + "</span>" : "") +
    RW_CHEVRON + "</button></li>";
}

function rwCardHtml() {
  var total = rm.stores.filter(function (st) { return st.coords; }).length;
  var when = rh.history ? "Weather during " + formatDate(rh.history.from) + " – " + formatDate(rh.history.to) : "Live weather watch";
  if (!rh.loaded) {
    return '<section class="rw-card is-loading" aria-busy="true"><header class="rw-head">' +
      '<div class="rw-head__eyebrow"><span class="rw-live" aria-hidden="true"></span>' + escapeHtml(when) + "</div>" +
      '<div class="rw-head__big"><b>…</b><span>Checking the weather around ' + plural(total, "member store", "member stores") + "</span></div>" +
      '<div class="rw-meter"><i class="is-indeterminate"></i></div></header></section>';
  }
  var t = rwThreats();
  var n = t.any.size;
  var share = total ? Math.max(n ? 2 : 0, Math.round(n / total * 100)) : 0;
  var head = '<header class="rw-head">' +
    '<div class="rw-head__eyebrow"><span class="rw-live' + (rh.history ? " is-past" : "") + '" aria-hidden="true"></span>' + escapeHtml(when) + "</div>" +
    '<div class="rw-head__big"><b>' + rmNum.format(n) + "</b><span>of " + plural(total, "member store", "member stores") + "<br>" +
    (rh.history ? (n === 1 ? "was" : "were") + " near hazardous weather" : (n === 1 ? "is" : "are") + " near active weather") + "</span></div>" +
    '<div class="rw-meter" role="img" aria-label="' + share + '% of member stores"><i style="width:' + share + '%"></i></div>' +
    (n ? '<p class="rw-head__sub"><b>' + rmNum.format(t.path.size) + "</b> in a storm’s path · <b>" + rmNum.format(n - t.path.size) +
      "</b> within " + RH_NEIGHBOR_MILES + " mi of warnings or hazards</p>" : "") +
    "</header>";
  var body = t.rows.length
    ? '<ul class="rw-list">' + t.rows.map(rwRowHtml).join("") + "</ul>"
    : '<p class="rw-clear"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7 12.5l3.2 3.2L17 9"/></svg>' +
      (rh.history ? "No member stores were near warnings, tornadoes, wildfires or earthquakes in these dates." : "All clear: no member stores are near active weather right now.") + "</p>";
  var quiet = t.quiet.length && t.rows.length
    ? '<p class="rw-quiet">No member stores near ' + t.quiet.join(", ").replace(/, ([^,]*)$/, " or $1") + "." + (t.quietNote ? " " + t.quietNote : "") + "</p>"
    : t.quietNote ? '<p class="rw-quiet">' + t.quietNote + "</p>" : "";
  return '<section class="rw-card' + (n ? "" : " is-clear") + '" aria-label="Member stores near weather">' + head + body + quiet +
    (t.rows.length ? '<p class="rw-foot">Click a row to list the stores and when the weather reaches them.</p>' : "") + "</section>";
}

document.addEventListener("click", function (ev) {
  if (!ev.target.closest) return;
  var b = ev.target.closest("[data-rw-open]");
  if (b) {
    var key = b.getAttribute("data-rw-open");
    rmOpenPanel(key);
    [].forEach.call(document.querySelectorAll(".rw-row[data-rw-open]"), function (r) {
      var on = r.getAttribute("data-rw-open") === rmPanel;
      r.classList.toggle("is-on", on);
      r.setAttribute("aria-pressed", on);
    });
    return;
  }
  var f = ev.target.closest("[data-rw-focus]");
  if (f) {
    var chip = document.querySelector('.rh-chip[data-rh="' + f.getAttribute("data-rw-focus") + '"]');
    if (chip) chip.click();
  }
});


var rwKeyOpen = (function () {
  var phone = document.documentElement.getAttribute("data-view") === "phone";
  try {
    var saved = localStorage.getItem("posreports.regionMap.keyOpen");
    return saved === null ? !phone : saved !== "0";
  } catch (e) {
    return !phone;
  }
})();

function rwSw(inner, vb) {
  return '<svg class="rw-key__svg" viewBox="' + (vb || "0 0 28 14") + '" aria-hidden="true">' + inner + "</svg>";
}

function rwItem(sw, text) {
  return '<span class="rw-key__item">' + sw + "<span>" + text + "</span></span>";
}

function rwGroup(title, items) {
  return items.length ? '<div class="rw-key__group"><h4>' + title + "</h4>" + items.join("") + "</div>" : "";
}

function rwFillKey() {
  var el = document.getElementById("rw-key");
  if (!el) return;
  var history = rh.history;
  var groups = [];
  var risk = rwPathStores();
  groups.push(rwGroup("Member stores", [
    rwItem(rwSw('<circle cx="5" cy="7" r="3" class="rw-key__city"/><circle cx="18" cy="7" r="6" class="rw-key__city"/>'), "City · size = number of stores"),
    rwItem(rwSw('<rect x="1" y="2" width="12" height="10" rx="2" style="fill:' + RM_PALETTE[0] + ';fill-opacity:.32"/><rect x="15" y="2" width="12" height="10" rx="2" style="fill:' + RM_PALETTE[1] + ';fill-opacity:.32"/>'), "State color = POS region")
  ].concat(risk && risk.size ? [rwItem(rwSw('<circle cx="14" cy="7" r="6" class="rw-key__pulse"/><circle cx="14" cy="7" r="3.5" class="rw-key__city"/>'), "Pulsing ring = store in a hurricane, tornado or winter storm path")] : [])));

  if (!history && rhLayerOn("storms") && rmActiveStorms().length) {
    var tracked = rmActiveStorms().some(function (s) { return RM_TRACKED[s.cls] && s.track && s.track.length > 1; });
    groups.push(rwGroup("Hurricanes", [
      rwItem('<span class="rw-key__hurr">' + RW_HURR_ICON + "</span>", "Hurricane / tropical storm · click for stores in its path")
    ].concat(tracked ? [
      rwItem(rwSw('<path class="rm-track__past" d="M2 7H26"/>'), "Where it has been"),
      rwItem(rwSw('<path class="rm-track__fcst" d="M2 7H26"/><g class="rm-track-pt is-hu"><circle class="rm-track-pt__dot" cx="14" cy="7" r="4"/></g>'), "Forecast path · dots = forecast times"),
      rwItem(rwSw('<path class="rm-track__cone" d="M2 7 L26 1 L26 13 Z"/>'), "Forecast cone (where the center may go)")
    ] : [])));
  }

  var warn = [];
  if (rhLayerOn("tornadoes") && rh.tornadoes.length) {
    warn.push(rwItem(rwSw('<rect class="rh-area rh-area--tornadoes" x="2" y="2" width="24" height="10" rx="2"/>'), "Tornado warning area · click its marker for stores"));
    if (rh.tornadoes.some(rhStormPath)) {
      warn.push(rwItem(rwSw('<path class="rh-tpath" d="M2 7H20"/><path class="rh-tpath__head" d="M19 2 L27 7 L19 12 z"/>'), "Projected tornado storm path"));
    }
  }
  if (rhLayerOn("tornadoes") && rh.tornadoReports.length) {
    warn.push(rwItem(rwSw('<g class="rh-mark rh--tornadoes is-report"><circle cx="14" cy="7" r="5"/></g>'), "Dashed ring = tornado report (touched down)"));
  }
  if (rhLayerOn("storms") && rh.storms.length) warn.push(rwItem(rwSw('<rect class="rh-area rh-area--storms" x="2" y="2" width="24" height="10" rx="2"/>'), "Storm warning area"));
  if (rhLayerOn("floods") && rh.floods.length) warn.push(rwItem(rwSw('<rect class="rh-area rh-area--floods" x="2" y="2" width="24" height="10" rx="2"/>'), "Flood warning area"));
  if (rhMarkSet && rhMarkSet.marks.length) {
    warn.push(rwItem(rwSw('<g class="rh-mark rh--storms"><circle cx="12" cy="7" r="5.5"/></g><g class="rh-mark__count"><rect x="15" y="0" width="12" height="10" rx="5"/><text x="21" y="5" dy="0.35em">9</text></g>'),
      "Number badge = several nearby · click to zoom in"));
  }
  groups.push(rwGroup(history ? "Warnings & reports" : "Warnings", warn));

  if (!history && rhLayerOn("winter") && rh.winter.all.length) {
    groups.push(rwGroup("Winter storm forecast", [1, 2, 3, 4].map(function (l) {
      return rwItem(rwSw('<rect class="rh-area rh-area--winter is-lvl' + l + '" x="2" y="2" width="16" height="10" rx="2"/>', "0 0 20 14"), RH_WSSI_NAME[l]);
    })));
  }

  if (!history && typeof rf !== "undefined" && rf.shown && rf.shown.length) {
    groups.push(rwGroup("Fronts · today", rf.shown.map(function (t) {
      return rwItem(rfKeySwatch(t), RF_TYPES[t].label);
    })));
  }

  el.innerHTML =
    '<button type="button" class="rw-key__toggle" data-rw-key aria-expanded="' + rwKeyOpen + '" aria-controls="rw-key-body">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>Map key</button>' +
    '<div class="rw-key__body" id="rw-key-body"' + (rwKeyOpen ? "" : " hidden") + ">" + groups.join("") + "</div>";
  el.classList.toggle("is-collapsed", !rwKeyOpen);
}

document.addEventListener("click", function (ev) {
  if (!ev.target.closest || !ev.target.closest("[data-rw-key]")) return;
  rwKeyOpen = !rwKeyOpen;
  try {
    localStorage.setItem("posreports.regionMap.keyOpen", rwKeyOpen ? "1" : "0");
  } catch (e) {
  }
  rwFillKey();
});
