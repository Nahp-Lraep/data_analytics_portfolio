
var RI_LEVELS = ["Low", "Moderate", "High", "Extreme"];

function riLevel(i) {
  return RI_LEVELS[Math.max(0, Math.min(3, i))];
}

function riParam(a, name) {
  var v = a.params && a.params[name];
  return Array.isArray(v) ? String(v[0] || "") : String(v || "");
}


function riAlert(a) {
  var e = a.event;
  var r;
  if (e === "Tornado Warning") {
    var seen = /OBSERVED/i.test(riParam(a, "tornadoDetection"));
    var dmg = riParam(a, "tornadoDamageThreat");
    r = {
      sev: seen || /CONSIDERABLE|CATASTROPHIC/i.test(dmg) ? 3 : 2,
      why: (seen ? "Tornado observed" : "Radar-indicated rotation") + (dmg ? " · damage threat " + dmg.toLowerCase() : ""),
      customer: ["Major", "People should be sheltering, not driving. Expect little store traffic until the warning ends, and blocked roads afterwards if a tornado touches down."],
      logistics: ["Major", "Hold trucks out of the warned area until it expires (usually 30–60 minutes). Expect debris and power outages along any damage path."]
    };
  } else if (e === "Tornado Watch") {
    r = {
      sev: 1,
      why: "Conditions favor tornadoes; none warned yet",
      customer: ["Some", "Travel is still possible, but plans can change quickly. Traffic often thins as storms approach."],
      logistics: ["Some", "Keep drivers informed and ready to stop and shelter if a warning is issued for their route."]
    };
  } else if (e === "Severe Thunderstorm Warning") {
    var gust = parseFloat(riParam(a, "maxWindGust")) || 0;
    var hail = parseFloat(riParam(a, "maxHailSize")) || 0;
    var destructive = /DESTRUCTIVE/i.test(riParam(a, "thunderstormDamageThreat"));
    r = {
      sev: destructive || gust >= 80 || hail >= 2 ? 2 : 1,
      why: [gust ? "gusts to " + gust + " mph" : "", hail ? hail + " in hail" : "", destructive ? "destructive" : ""].filter(Boolean).join(" · ") || "Damaging wind or hail possible",
      customer: [destructive ? "Major" : "Some", "Short-lived heavy rain, hail and gusts. Brief travel disruption; downed trees and power lines are possible."],
      logistics: [destructive || gust >= 70 ? "Major" : "Some", "Short delays. High-profile trucks and trailers are at risk in strong gusts; pull over until the storm passes."]
    };
  } else if (e === "Extreme Wind Warning") {
    r = {
      sev: 3,
      why: "Extreme sustained winds (115+ mph) imminent",
      customer: ["Major", "Travel is unsafe. Customers should be sheltering."],
      logistics: ["Major", "Stop all truck movement in the area. Expect widespread damage, debris and outages afterwards."]
    };
  } else if (e === "Hurricane Warning" || e === "Storm Surge Warning") {
    r = {
      sev: 3,
      why: e === "Storm Surge Warning" ? "Life-threatening coastal flooding expected" : "Hurricane conditions expected within 36 hours",
      customer: ["Major", "Evacuations and closures are likely. Customers will be preparing or leaving, then unable to travel during the storm."],
      logistics: ["Major", "Expect interstate contraflow or closures, coastal roads and ports shut, fuel shortages, and multi-day delays. Stage supplies before landfall."]
    };
  } else if (e === "Tropical Storm Warning") {
    r = {
      sev: 2,
      why: "Tropical-storm-force winds expected within 36 hours",
      customer: ["Some", "Heavy rain and flooded roads. Store traffic drops during the storm; pre-storm shopping rises before it."],
      logistics: ["Some", "Delays and flood detours. Wind is a risk for empty trailers; avoid low-lying routes."]
    };
  } else if (e === "Winter Storm Warning") {
    r = {
      sev: 2,
      why: "Heavy snow and/or ice expected",
      customer: ["Major", "Snow and ice make roads hazardous. Expect much lower store traffic, with a rush beforehand."],
      logistics: ["Major", "Slow travel, possible chain requirements and interstate closures. Add transit time or move deliveries ahead of the storm."]
    };
  } else if (e === "Blizzard Warning") {
    r = {
      sev: 3,
      why: "Whiteout conditions from blowing snow",
      customer: ["Major", "Travel is dangerous to impossible. Stores may need to close."],
      logistics: ["Major", "Interstate closures are common. Do not dispatch into the warned area."]
    };
  } else if (e === "Ice Storm Warning") {
    r = {
      sev: 3,
      why: "Significant ice accumulation expected",
      customer: ["Major", "Ice-covered roads and widespread power outages. Expect very low store traffic."],
      logistics: ["Major", "Roads, bridges and overpasses ice over first. Expect long delays; consider holding deliveries."]
    };
  } else if (e === "Flash Flood Warning") {
    var ff = riParam(a, "flashFloodDamageThreat");
    r = {
      sev: /CATASTROPHIC/i.test(ff) ? 3 : 2,
      why: /CATASTROPHIC/i.test(ff) ? "Flash flood emergency" : ff ? "Damage threat " + ff.toLowerCase() : "Flash flooding in progress or imminent",
      customer: ["Major", "Flooded roads and low-water crossings. Customers should not drive through water (“turn around, don’t drown”)."],
      logistics: ["Major", "Road closures and detours. Keep trucks out of the warned area until it expires."]
    };
  } else if (e === "Flood Warning") {
    r = {
      sev: 1,
      why: "River or areal flooding",
      customer: ["Some", "Roads near rivers and creeks may close; most routes stay open."],
      logistics: ["Some", "Detours around flooded roads and bridges. River floods can last several days."]
    };
  } else if (e === "Coastal Flood Warning" || e === "Lakeshore Flood Warning") {
    var shore = e === "Coastal Flood Warning" ? "Coastal" : "Lakeshore";
    r = {
      sev: 1,
      why: shore + " flooding, worst around high water",
      customer: ["Some", shore + " roads may flood for a few hours at a time."],
      logistics: ["Some", "Time " + shore.toLowerCase() + " deliveries away from peak water levels."]
    };
  } else {
    r = { sev: 1, why: "", customer: ["Some", "Check local conditions."], logistics: ["Some", "Check local conditions."] };
  }
  if (a.severity === "Extreme") r.sev = Math.max(r.sev, 3);
  return r;
}

function riFire(f) {
  var c = f.contained;
  var sev = f.acres >= 100000 && (c == null || c < 50) ? 3 : f.acres >= 10000 ? 2 : f.acres >= 1000 ? 1 : 0;
  if (c != null && c >= 90) sev = Math.max(0, sev - 1);
  var texts = [
    ["Minimal", "Small fire; closures, if any, are local.", "Minimal", "Little effect on routes."],
    ["Some", "Local road closures near the fire; smoke possible.", "Some", "Check the state DOT (511) for closures near the fire before routing."],
    ["Some", "Possible evacuations and road closures near the fire. Smoke can cut visibility and keep people home.", "Some", "Highways near the fire can close without notice; check 511 before routing. Smoke reduces visibility."],
    ["Major", "Evacuations and road closures are likely near the fire. Heavy smoke can affect a wide area.", "Major", "Expect highway closures and detours; check 511 before every run. Plan alternate routes and extra time."]
  ][sev];
  return {
    sev: sev,
    why: Math.round(f.acres).toLocaleString("en-US") + " acres" + (c != null ? " · " + c + "% contained" : " · containment unknown"),
    customer: [texts[0], texts[1]],
    logistics: [texts[2], texts[3]]
  };
}

function riQuake(q) {
  var m = q.mag;
  var sev = m >= 7 ? 3 : m >= 6 ? 2 : m >= 5 ? 1 : 0;
  var deep = q.depth != null && q.depth >= 70;
  if (deep) sev = Math.max(0, sev - 1);
  var texts = [
    ["Minimal", m >= 4 ? "Felt nearby; minor damage at most." : "May be felt nearby; no damage expected.",
      "Minimal", m >= 4 ? "Routine bridge checks are possible; little effect on routes." : "No effect on routes expected."],
    ["Some", "Possible damage near the epicenter; brief closures while roads and bridges are checked.",
      "Some", "Bridge and overpass inspections can cause short closures. Expect aftershocks."],
    ["Major", "Damaged roads and power outages likely near the epicenter.",
      "Major", "Bridge and highway closures likely near the epicenter; reroute and expect aftershocks."],
    ["Major", "Widespread damage likely; travel severely limited near the epicenter.",
      "Major", "Major highway and bridge closures; regional delays for days or longer."]
  ][sev];
  return {
    sev: sev,
    why: "M" + m.toFixed(1) + (q.depth != null ? " · " + Math.round(q.depth) + " km deep" + (deep ? " (deep, less shaking)" : "") : "") +
      (q.tsunami ? " · tsunami flag set" : ""),
    customer: [texts[0], texts[1] + (q.tsunami ? " Coastal areas: follow tsunami.gov guidance." : "")],
    logistics: [texts[2], texts[3]]
  };
}

function riTornadoReport(t) {
  var ef = parseInt(String(t.scale).replace(/\D/g, ""), 10);
  return {
    sev: ef >= 2 ? 3 : 2,
    why: "Tornado reported" + (t.scale ? " · " + t.scale : "") + " (preliminary)",
    customer: ["Some", "Debris, downed power lines and closed roads are likely along the tornado's path; nearby areas are usually passable."],
    logistics: ["Some", "Expect detours and power outages near the path. Confirm the store is open and accessible before delivering."]
  };
}

function riHurricane(s) {
  var cat = s.cls === "HU" || s.cls === "MH" ? saffirSimpson(s.kt) : 0;
  return {
    sev: cat >= 3 ? 3 : cat >= 1 ? 2 : 1,
    why: (cat ? "Category " + cat + " · " : "") + Math.round(s.kt * 1.15078 / 5) * 5 + " mph winds · " + s.basin,
    customer: ["Some", "Impacts depend on landfall. Within the storm's path expect evacuations and closures; elsewhere, none."],
    logistics: ["Some", "Watch the NHC forecast track. If a US landfall is forecast, stage supplies early and plan for port and coastal-road closures."]
  };
}


function riItems(k) {
  var items = [];
  if (k === "storms" || k === "tornadoes" || k === "floods") {
    rh[k].forEach(function (a) {
      var zones = a.geom ? [{ geom: a.geom }] : a.counties.map(function (fips) {
        var cc = rhCounties && rhCounties[fips];
        return cc ? { pt: [cc[0], cc[1]] } : null;
      }).filter(Boolean);
      items.push(Object.assign({
        title: a.event,
        where: a.area.length > 110 ? a.area.slice(0, 107) + "…" : a.area,
        when: a.issued ? "Issued " + rhTime(a.issued) : a.until ? "Until " + rhTime(a.until) : "",
        zones: zones
      }, riAlert(a)));
    });
  }
  if (k === "storms") {
    rhActiveStorms().forEach(function (s) {
      items.push(Object.assign({
        title: rmStormTitle(s),
        where: s.lat + "°N " + Math.abs(s.lon) + "°W",
        when: (rhStormsLive() ? "NHC advisory " : "NHC snapshot ") + rhTime(s.asOf || RM_STORMS.asOf),
        zones: [{ pt: [s.lon, s.lat] }]
      }, riHurricane(s)));
    });
  }
  if (k === "tornadoes") {
    rh.tornadoReports.forEach(function (t) {
      items.push(Object.assign({
        title: "Tornado report",
        where: [t.location, t.county ? t.county + " County" : "", t.state].filter(Boolean).join(", "),
        when: "Reported " + rhTime(t.time),
        zones: [{ pt: [t.lon, t.lat] }]
      }, riTornadoReport(t)));
    });
  }
  if (k === "fires") {
    rh.fires.forEach(function (f) {
      items.push(Object.assign({
        title: f.name + " Fire",
        where: [f.county ? f.county + " County" : "", f.state].filter(Boolean).join(", "),
        when: f.discovered ? "Since " + rhTime(f.discovered) : "",
        zones: [{ pt: [f.lon, f.lat] }]
      }, riFire(f)));
    });
  }
  if (k === "quakes") {
    rh.quakes.forEach(function (q) {
      items.push(Object.assign({
        title: "M" + q.mag.toFixed(1) + " earthquake",
        where: q.place,
        when: rhTime(q.time),
        zones: [{ pt: [q.lon, q.lat] }]
      }, riQuake(q)));
    });
  }
  var km = RH_NEIGHBOR_MILES * RH_KM_PER_MILE;
  items.forEach(function (it) {
    it.stores = rm.stores.filter(function (st) {
      if (!st.coords) return false;
      var p = [st.coords[1], st.coords[0]];
      return it.zones.some(function (z) {
        return z.pt ? rhKm(p, z.pt) <= km : rhNearGeom(p, z.geom, km);
      });
    });
  });
  return items.sort(function (a, b) {
    return b.stores.length - a.stores.length || b.sev - a.sev || a.title.localeCompare(b.title);
  });
}


var riLastFocus = null;
var riState = { k: null, docked: false };

function riCell(pair) {
  return '<span class="ri-impact ri-impact--' + pair[0].toLowerCase() + '">' + rhEsc(pair[0]) + "</span>" +
    '<span class="ri-text">' + rhEsc(pair[1]) + "</span>";
}

function riBuild(k) {
  var all = riItems(k);
  var items = all.filter(function (it) { return it.stores.length; });
  if (!items.length) return null;
  var rows = items.map(function (it) {
    var names = it.stores.map(function (st) {
      return (st.name || "Store #" + st.number) + (st.city ? " (" + st.city + ")" : "");
    });
    return "<tr>" +
      '<th scope="row"><span class="ri-title">' + rhEsc(it.title) + "</span>" +
      (it.where ? '<span class="ri-sub">' + rhEsc(it.where) + "</span>" : "") +
      (it.when ? '<span class="ri-sub">' + rhEsc(it.when) + "</span>" : "") + "</th>" +
      '<td data-label="Severity"><span class="ri-sev ri-sev--' + riLevel(it.sev).toLowerCase() + '">' + riLevel(it.sev) + "</span>" +
      (it.why ? '<span class="ri-sub">' + rhEsc(it.why) + "</span>" : "") + "</td>" +
      '<td class="ri-num" data-label="Member stores nearby"><b>' + it.stores.length + "</b>" +
      (names.length ? '<span class="ri-sub">' + rhEsc(names.slice(0, 3).join(", ")) + (names.length > 3 ? ", +" + (names.length - 3) + " more" : "") + "</span>" : "") + "</td>" +
      '<td data-label="Customer access">' + riCell(it.customer) + "</td>" +
      '<td data-label="Logistics">' + riCell(it.logistics) + "</td>" +
      "</tr>";
  }).join("");
  var el = document.createElement("section");
  el.className = "ri-dialog";
  el.setAttribute("aria-labelledby", "ri-title");
  el.innerHTML =
    '<header class="ri-head"><div><h2 id="ri-title">' + rhEsc(RH_LABELS[k]) + ": severity &amp; transportation impact</h2>" +
    '<p class="ri-summary">' + items.length + " of " + all.length + " active " + rhEsc(RH_FOCUS_TEXT[k]) + " " + (items.length === 1 ? "has" : "have") +
    " member stores within " + RH_NEIGHBOR_MILES + " mi · as of " +
    rhEsc(rh.fetchedAt ? rmWeatherTime(rh.fetchedAt, true) : "—") + "</p></div>" +
    '<div class="ri-actions">' +
    '<button type="button" class="ri-btn ri-btn--expand" data-ri-expand aria-label="Expand" title="Expand">' +
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg></button>' +
    '<button type="button" class="ri-btn ri-close" data-ri-close aria-label="Close" title="Close">×</button></div></header>' +
    '<div class="ri-scroll"><table class="ri-table"><thead><tr><th scope="col">Hazard</th><th scope="col">Severity</th>' +
    '<th scope="col">Member stores nearby</th><th scope="col">Customer access to stores</th><th scope="col">Transportation &amp; logistics</th>' +
    "</tr></thead><tbody>" + rows + "</tbody></table></div>" +
    '<footer class="ri-foot">Automated estimate from the hazard type and size (NWS warning tags, fire acres and containment, quake magnitude and depth). ' +
    "Not an official forecast. Before routing trucks or changing store hours, check NWS, the state DOT (511) and local officials.</footer>";
  return el;
}

function riShowCentered(el) {
  var x = el.querySelector(".ri-close");
  x.setAttribute("aria-label", "Move under the map");
  x.setAttribute("title", "Move under the map");
  var wrap = document.createElement("div");
  wrap.className = "ri-modal";
  wrap.id = "ri-modal";
  wrap.innerHTML = '<div class="ri-backdrop" data-ri-dock></div>';
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  wrap.appendChild(el);
  document.body.appendChild(wrap);
  el.querySelector(".ri-close").focus();
}

function riShowDocked(el) {
  var main = document.querySelector(".rm-main");
  if (!main) return false;
  el.classList.add("is-below");
  if (typeof rmPhone === "function" && rmPhone()) el.classList.add("is-docked");
  el.id = "ri-docked";
  el.removeAttribute("role");
  el.removeAttribute("aria-modal");
  var x = el.querySelector(".ri-close");
  x.setAttribute("aria-label", "Close");
  x.setAttribute("title", "Close");
  main.appendChild(el);
  return true;
}

function riRemove() {
  var m = document.getElementById("ri-modal");
  if (m) m.parentNode.removeChild(m);
  var d = document.getElementById("ri-docked");
  if (d) d.parentNode.removeChild(d);
}

function rhOpenImpact(k) {
  rhCloseImpact();
  var el = riBuild(k);
  if (!el) return;
  riLastFocus = document.activeElement;
  if (typeof rmPhone === "function" && rmPhone()) {
    riState = { k: k, docked: true };
    if (riShowDocked(el)) {
      el.scrollIntoView({ block: "start", behavior: "smooth" });
      return;
    }
    riState.docked = false;
  }
  riState = { k: k, docked: false };
  riShowCentered(el);
}

function riDock(on) {
  if (!riState.k) return;
  var el = riBuild(riState.k);
  riRemove();
  if (!el) return rhCloseImpact();
  riState.docked = on;
  if (on) {
    if (!riShowDocked(el)) {
      riState.docked = false;
      riShowCentered(el);
    } else if (el.getBoundingClientRect().top > document.documentElement.clientHeight - 80) {
      el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  } else {
    riShowCentered(el);
  }
}

function rhCloseImpact() {
  var open = riState.k;
  riRemove();
  riState = { k: null, docked: false };
  if (open && riLastFocus && document.contains(riLastFocus)) riLastFocus.focus();
  riLastFocus = null;
}

function riAfterRender() {
  if (!riState.k) return;
  if (rh.focus !== riState.k) return rhCloseImpact();
  if (!riState.docked) return;
  var el = riBuild(riState.k);
  if (!el) return rhCloseImpact();
  riShowDocked(el);
}

document.addEventListener("click", function (ev) {
  if (!ev.target.closest) return;
  if (ev.target.closest("[data-ri-close]")) return riState.docked ? rhCloseImpact() : riDock(true);
  if (ev.target.closest("[data-ri-dock]")) return riDock(true);
  if (ev.target.closest("[data-ri-expand]")) return riDock(false);
  var b = ev.target.closest("[data-rh-impact]");
  if (b) rhOpenImpact(b.getAttribute("data-rh-impact"));
});

document.addEventListener("keydown", function (ev) {
  if (ev.key === "Escape" && document.getElementById("ri-modal")) riDock(true);
});