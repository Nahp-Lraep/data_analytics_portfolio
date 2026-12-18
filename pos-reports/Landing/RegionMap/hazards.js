
var RH_STORM_EVENTS = [
  "Severe Thunderstorm Warning",
  "Extreme Wind Warning",
  "Hurricane Warning",
  "Tropical Storm Warning",
  "Storm Surge Warning",
  "Winter Storm Warning",
  "Blizzard Warning",
  "Ice Storm Warning"
];
var RH_WINTER = { "Winter Storm Warning": 1, "Blizzard Warning": 1, "Ice Storm Warning": 1 };
var RH_TORNADO_EVENTS = ["Tornado Warning", "Tornado Watch"];
var RH_FLOOD_EVENTS = ["Flash Flood Warning", "Flood Warning", "Coastal Flood Warning", "Lakeshore Flood Warning"];

var RH_NWS_URL = "https://api.weather.gov/alerts/active?status=actual&message_type=alert,update&event=" +
  encodeURIComponent(RH_STORM_EVENTS.concat(RH_TORNADO_EVENTS, RH_FLOOD_EVENTS).join(","));
var RH_SPC_URLS = [
  "https://www.spc.noaa.gov/climo/reports/today_torn.csv",
  "https://www.spc.noaa.gov/climo/reports/yesterday_torn.csv"
];
var RH_FIRE_URL = "https://services3.arcgis.com/T4QMspbfLg3qTGWY/arcgis/rest/services/WFIGS_Incident_Locations_Current/FeatureServer/0/query" +
  "?where=" + encodeURIComponent("IncidentTypeCategory='WF' AND IncidentSize>=100 AND (PercentContained<100 OR PercentContained IS NULL)") +
  "&outFields=IncidentName,IncidentSize,PercentContained,POOState,POOCounty,FireDiscoveryDateTime" +
  "&returnGeometry=true&outSR=4326&f=geojson&resultRecordCount=2000";
var RH_QUAKE_URL = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson";
var RH_NHC_URL = "https://mapservices.weather.noaa.gov/tropical/rest/services/tropical/NHC_tropical_weather/MapServer/";
var RH_NHC_LAYERS = [6, 32, 58, 84, 110, 136, 162, 188, 214, 240, 266, 292, 318, 344, 370];
var RH_NHC_QUERY = "/query?where=1%3D1&outFields=stormname,stormtype,tcdvlp,basin,maxwind,mslp,tcdir,tcspd,idp_filedate,tau,datelbl,timezone,ssnum,validtime" +
  "&returnGeometry=true&outSR=4326&f=json";
var RH_NHC_SHAPE_QUERY = "/query?where=1%3D1&outFields=objectid&returnGeometry=true&outSR=4326&geometryPrecision=2&f=json";
var RH_NHC_CONE = 2;
var RH_NHC_PAST = 6;
var RH_TRACKED = { HU: 1, MH: 1, TS: 1 };
var RH_NHC_BASINS = { AL: "Atlantic", AT: "Atlantic", EP: "Eastern Pacific", CP: "Central Pacific" };
var RH_REFRESH_MS = 10 * 60 * 1000;
var RH_REPORT_HOURS = 24;

var RH_LAYERS = ["storms", "tornadoes", "floods", "winter", "fires", "quakes"];
var RH_LABELS = { storms: "Storm warnings", tornadoes: "Tornadoes", floods: "Flood warnings", winter: "Winter storms", fires: "Wildfires", quakes: "Earthquakes" };

var RH_WSSI_URL = "https://mapservices.weather.noaa.gov/vector/rest/services/outlooks/wpc_wssi/MapServer/";
var RH_WSSI_LAYERS = { 1: 1, 2: 2, 3: 3, all: 4 };
var RH_WSSI_LEVEL = { MINOR: 1, MODERATE: 2, MAJOR: 3, EXTREME: 4 };
var RH_WSSI_NAME = ["", "Minor", "Moderate", "Major", "Extreme"];

var rh = {
  focus: null,
  storms: [],
  tornadoes: [],
  tornadoReports: [],
  floods: [],
  fires: [],
  quakes: [],
  winter: { days: [], all: [] },
  hurricanes: null,
  err: {},
  loaded: false,
  fetchedAt: null
};
var rhCounties = null;

var RH_GLYPHS = {
  bolt: "M1.6 -7 L-4.2 1 H-0.4 L-1.6 7 L4.2 -1 H0.4 Z",
  flame: "M0.4 -7.2 C 3.6 -4.2 5.2 -1.4 5.2 1.6 A5.2 5.2 0 0 1 -5.2 1.6 C -5.2 -0.8 -3.8 -2.4 -2.4 -4.2 C -1.8 -2.4 -0.8 -1.6 0.4 -1.6 C 1.2 -3.4 1 -5.4 0.4 -7.2 Z",
  waves: "M-5.5 -1.5 q 1.4 -2.2 2.75 0 t 2.75 0 t 2.75 0 t 2.75 0 M-5.5 2.8 q 1.4 -2.2 2.75 0 t 2.75 0 t 2.75 0 t 2.75 0",
  snow: "M0 -6.5 V6.5 M-5.6 -3.25 L5.6 3.25 M-5.6 3.25 L5.6 -3.25",
  funnel: "M-6 -5 H6 M-4.6 -2 H4 M-3 1 H2.2 M-1.2 4 H0.8 M0 6.4 H0.2",
  quake: "M-7 0.5 H-4 L-2.4 -5 L0 6 L2.2 -3.4 L3.6 0.5 H7"
};
var RH_LINE_GLYPH = { waves: 1, snow: 1, funnel: 1, quake: 1 };

var RH_NEIGHBOR_MILES = 25;
var RH_KM_PER_MILE = 1.609344;
var RH_FOCUS_TEXT = {
  storms: "storm warnings",
  tornadoes: "tornadoes",
  floods: "flood warnings",
  winter: "winter storm forecast areas",
  fires: "wildfires",
  quakes: "earthquakes"
};

function rhLayerOn(k) {
  return !rh.focus || rh.focus === k;
}

function rhFetchJson(url, headers) {
  return fetch(url, { headers: headers || {}, cache: "no-store" }).then(function (r) {
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  });
}

function rhFetchText(url) {
  return fetch(url, { cache: "no-store" }).then(function (r) {
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.text();
  });
}

function rhErrMsg(e) {
  return e && e.message ? e.message : "network error";
}

function rhRewind(geom) {
  if (!geom || (geom.type !== "Polygon" && geom.type !== "MultiPolygon")) return geom;
  var area = d3.geoArea({ type: "Feature", geometry: geom });
  if (area <= 2 * Math.PI) return geom;
  function rev(rings) {
    return rings.map(function (r) { return r.slice().reverse(); });
  }
  return geom.type === "Polygon"
    ? { type: "Polygon", coordinates: rev(geom.coordinates) }
    : { type: "MultiPolygon", coordinates: geom.coordinates.map(rev) };
}

function rhAlert(f) {
  var p = f.properties || {};
  var counties = ((p.geocode && p.geocode.SAME) || []).map(function (c) {
    return String(c).slice(-5);
  });
  return {
    id: p.id || f.id,
    kind: RH_FLOOD_EVENTS.indexOf(p.event) !== -1 ? "floods" : RH_TORNADO_EVENTS.indexOf(p.event) !== -1 ? "tornadoes" : "storms",
    event: p.event,
    area: p.areaDesc || "",
    severity: p.severity || "",
    until: p.ends || p.expires || null,
    sender: p.senderName || "National Weather Service",
    params: p.parameters || {},
    geom: rhRewind(f.geometry),
    counties: counties,
    motion: rhParseMotion((p.parameters || {}).eventMotionDescription)
  };
}

function rhParseMotion(v) {
  var s = Array.isArray(v) ? v[0] : v;
  var m = String(s || "").match(/^(\S+?)\.\.\.[^.]*\.\.\.(\d+)DEG\.\.\.(\d+)KT\.\.\.\s*(-?[\d.]+),\s*(-?[\d.]+)/);
  if (!m) return null;
  var time = Date.parse(m[1].replace(/-00:00$/, "Z"));
  var lat = +m[4], lon = +m[5];
  if (!isFinite(time) || !isFinite(lat) || !isFinite(lon)) return null;
  return { time: time, fromDeg: +m[2], kt: +m[3], lat: lat, lon: lon };
}

function rhDestination(lat, lon, deg, km) {
  var R = 6371.0088, d = km / R, b = deg * Math.PI / 180;
  var p1 = lat * Math.PI / 180, l1 = lon * Math.PI / 180;
  var p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b));
  var l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2));
  return [p2 * 180 / Math.PI, l2 * 180 / Math.PI];
}

function rhStormPath(a) {
  var mo = a.motion;
  var end = a.until ? Date.parse(a.until) : null;
  if (!mo || !end || end <= mo.time) return null;
  var heading = (mo.fromDeg + 180) % 360;
  var kmPerMs = mo.kt * 1.852 / 36e5;
  var pts = [];
  for (var t = mo.time; t < end; t += 5 * 6e4) {
    var p = rhDestination(mo.lat, mo.lon, heading, kmPerMs * (t - mo.time));
    pts.push({ lat: p[0], lon: p[1], time: t });
  }
  var last = rhDestination(mo.lat, mo.lon, heading, kmPerMs * (end - mo.time));
  pts.push({ lat: last[0], lon: last[1], time: end });
  return { points: pts, heading: heading, mph: Math.round(mo.kt * 1.15078) };
}

function rhWssiTime(v) {
  var m = String(v || "").match(/^(\d{1,2})Z (\d{2})\/(\d{2})\/(\d{2})/);
  return m ? Date.UTC(2000 + +m[4], +m[2] - 1, +m[3], +m[1]) : null;
}

function rhWssiArea(f, day) {
  var p = f.properties || {};
  var level = RH_WSSI_LEVEL[String(p.impact || "").toUpperCase()];
  if (!level || !f.geometry) return null;
  return { day: day, level: level, impact: RH_WSSI_NAME[level], geom: rhRewind(f.geometry),
    start: rhWssiTime(p.start_time), end: rhWssiTime(p.end_time), issued: p.issue_time || "" };
}

function rhLoadWssi() {
  var days = ["1", "2", "3", "all"];
  return Promise.all(days.map(function (d) {
    return rhFetchJson(RH_WSSI_URL + RH_WSSI_LAYERS[d] + "/query?where=1%3D1&outFields=impact,start_time,end_time,issue_time" +
      "&returnGeometry=true&outSR=4326&geometryPrecision=3&f=geojson").then(function (j) {
      if (j.error) throw new Error(j.error.message || "query error");
      return (j.features || []).map(function (f) { return rhWssiArea(f, d === "all" ? 0 : +d); }).filter(Boolean);
    });
  })).then(function (res) {
    return { days: [null, res[0], res[1], res[2]], all: res[3] };
  });
}

function rhFire(f) {
  var p = f.properties || {};
  var c = f.geometry && f.geometry.coordinates;
  if (!c) return null;
  return {
    name: p.IncidentName || "Wildfire",
    acres: +p.IncidentSize || 0,
    contained: p.PercentContained == null ? null : +p.PercentContained,
    state: String(p.POOState || "").replace(/^US-/, ""),
    county: p.POOCounty || "",
    discovered: p.FireDiscoveryDateTime || null,
    lon: c[0],
    lat: c[1]
  };
}

function rhQuake(f) {
  var p = f.properties || {};
  var c = f.geometry && f.geometry.coordinates;
  if (!c || p.mag == null) return null;
  return {
    mag: +p.mag,
    place: p.place || "",
    time: p.time,
    depth: c[2],
    tsunami: p.tsunami === 1,
    url: p.url || "",
    lon: c[0],
    lat: c[1]
  };
}

function rhNhcNum(v) {
  return v == null || +v >= 9999 ? null : +v;
}

function rhNhcStorm(f) {
  var p = f.attributes || {};
  var c = f.geometry;
  if (!c || !isFinite(c.x) || !isFinite(c.y)) return null;
  var cls = String(p.stormtype || "").toUpperCase();
  var name = String(p.stormname || "").replace(
    /^(major\s+)?(hurricane|(sub)?tropical (storm|depression)|post-tropical cyclone|potential tropical cyclone|remnants of)\s+/i, "");
  return {
    name: name || "Unnamed",
    cls: cls,
    kt: rhNhcNum(p.maxwind) || 0,
    mb: rhNhcNum(p.mslp),
    lat: Math.round(c.y * 10) / 10,
    lon: Math.round(c.x * 10) / 10,
    dir: rhNhcNum(p.tcdir),
    moveKt: rhNhcNum(p.tcspd),
    basin: RH_NHC_BASINS[String(p.basin || "").toUpperCase()] || p.basin || "",
    asOf: p.idp_filedate ? new Date(+p.idp_filedate).toISOString() : null
  };
}

function rhNhcWhen(datelbl, tz) {
  var m = String(datelbl || "").match(/^(\d{1,2}):(\d{2})\s*(AM|PM)\s+(\w+)/i);
  if (!m) return String(datelbl || "");
  return m[4] + " " + m[1] + (m[2] === "00" ? "" : ":" + m[2]) + " " + m[3].toUpperCase() + (tz ? " " + tz : "");
}

function rhNhcValid(v, fileMs) {
  var m = String(v || "").match(/^(\d{1,2})\/(\d{2})(\d{2})$/);
  if (!m) return null;
  var base = new Date(fileMs ? +fileMs : Date.now());
  var y = base.getUTCFullYear(), mo = base.getUTCMonth(), day = +m[1];
  if (day < base.getUTCDate() - 15) mo += 1;
  else if (day > base.getUTCDate() + 15) mo -= 1;
  return Date.UTC(y, mo, day, +m[2], +m[3]);
}

function rhNhcBin(features) {
  var now = null;
  var track = [];
  features.forEach(function (f) {
    var p = f.attributes || {};
    var g = f.geometry;
    if (!g || !isFinite(g.x) || !isFinite(g.y)) return;
    if (+p.tau === 0) now = rhNhcStorm(f);
    track.push({
      tau: +p.tau || 0,
      lon: g.x,
      lat: g.y,
      kt: rhNhcNum(p.maxwind) || 0,
      cls: String(p.stormtype || "").toUpperCase(),
      when: rhNhcWhen(p.datelbl, p.timezone),
      time: rhNhcValid(p.validtime, p.idp_filedate)
    });
  });
  if (!now) return null;
  track.sort(function (a, b) { return a.tau - b.tau; });
  now.track = track;
  return now;
}

function rhNhcShapes(storm, layerId) {
  function shape(offset) {
    return rhFetchJson(RH_NHC_URL + (layerId + offset) + RH_NHC_SHAPE_QUERY).then(function (d) {
      if (d.error) throw new Error(d.error.message || "query error");
      return d.features || [];
    }).catch(function () {
      return [];
    });
  }
  return Promise.all([shape(RH_NHC_PAST), shape(RH_NHC_CONE)]).then(function (res) {
    var lines = [];
    res[0].forEach(function (f) {
      ((f.geometry && f.geometry.paths) || []).forEach(function (path) {
        if (path.length > 1) lines.push(path);
      });
    });
    storm.past = lines.length ? { type: "MultiLineString", coordinates: lines } : null;
    var rings = [];
    res[1].forEach(function (f) {
      ((f.geometry && f.geometry.rings) || []).forEach(function (ring) {
        if (ring.length > 3) rings.push(ring);
      });
    });
    storm.cone = rings.length ? rhRewind({ type: "MultiPolygon", coordinates: rings.map(function (r) { return [r]; }) }) : null;
    return storm;
  });
}

function rhLoadNhc() {
  return Promise.all(RH_NHC_LAYERS.map(function (id) {
    return rhFetchJson(RH_NHC_URL + id + RH_NHC_QUERY).then(function (d) {
      if (d.error) throw new Error(d.error.message || "query error");
      var storm = rhNhcBin(d.features || []);
      if (!storm) return [];
      return RH_TRACKED[storm.cls] ? rhNhcShapes(storm, id).then(function (s) { return [s]; }) : [storm];
    });
  })).then(function (bins) {
    rh.hurricanes = [].concat.apply([], bins);
    delete rh.err.nhc;
  }).catch(function (e) {
    rh.err.nhc = "Hurricane feed unavailable (" + rhErrMsg(e) + ")";
  });
}

function rhSpcReports(csv, dayOffset) {
  var lines = String(csv || "").split(/\r?\n/).slice(1);
  var now = new Date();
  var start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (now.getUTCHours() < 12) start.setUTCDate(start.getUTCDate() - 1);
  start.setUTCDate(start.getUTCDate() + dayOffset);
  var out = [];
  lines.forEach(function (line) {
    var c = line.split(",");
    if (c.length < 7 || !/^\d{3,4}$/.test(c[0])) return;
    var hhmm = ("0" + c[0]).slice(-4);
    var hh = +hhmm.slice(0, 2);
    var t = new Date(start.getTime());
    if (hh < 12) t.setUTCDate(t.getUTCDate() + 1);
    t.setUTCHours(hh, +hhmm.slice(2), 0, 0);
    var lat = parseFloat(c[5]);
    var lon = parseFloat(c[6]);
    if (!isFinite(lat) || !isFinite(lon)) return;
    if (lon > 0) lon = -lon;
    out.push({
      time: t.getTime(),
      scale: c[1] && c[1] !== "UNK" ? c[1] : "",
      location: c[2],
      county: c[3],
      state: c[4],
      lat: lat,
      lon: lon,
      comments: c.slice(7).join(",").trim()
    });
  });
  return out;
}

function rhLower48Fips(code) {
  var st = +String(code).slice(0, 2);
  return st >= 1 && st <= 56 && st !== 2 && st !== 15;
}

function rhAlertInLower48(a) {
  a.counties = a.counties.filter(rhLower48Fips);
  if (a.geom) {
    var c = d3.geoCentroid(a.geom);
    return rmInLower48(c[0], c[1]);
  }
  return a.counties.length > 0;
}


var RH_HISTORY_MAX_DAYS = 31;
var RH_FIRE_HISTORY_DAYS = 60;
var RH_IEM_URL = "https://mesonet.agron.iastate.edu/geojson/";
var RH_FIRE_YTD_URL = "https://services3.arcgis.com/T4QMspbfLg3qTGWY/arcgis/rest/services/WFIGS_Incident_Locations_YearToDate/FeatureServer/0/query";
var RH_QUAKE_QUERY_URL = "https://earthquake.usgs.gov/fdsnws/event/1/query";
var RH_SBW_KIND = { TO: "tornadoes", SV: "storms", EW: "storms", FF: "floods", FL: "floods", FA: "floods" };
var rhHistoryCache = {};

function rhDaysBetween(from, to) {
  return Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 864e5) + 1;
}

function rhWantedHistory() {
  if (typeof UPCReport === "undefined") return null;
  var p = UPCReport.getState().period;
  if (!p || !p.range || !p.from || !p.to) return null;
  return rhDaysBetween(p.from, p.to) <= RH_HISTORY_MAX_DAYS ? { from: p.from, to: p.to, label: p.label } : null;
}

function rhPeriodTooLong() {
  if (typeof UPCReport === "undefined") return null;
  var p = UPCReport.getState().period;
  return p && p.range && p.from && p.to && rhDaysBetween(p.from, p.to) > RH_HISTORY_MAX_DAYS ? p : null;
}

function rhHistoryMode() {
  return !!rh.history;
}

function rhCentralMidnight(ymd) {
  var p = ymd.split("-");
  var t = Date.UTC(+p[0], +p[1] - 1, +p[2], 5);
  var hour = +new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", hourCycle: "h23" }).format(new Date(t));
  return new Date(hour === 0 ? t : t + 36e5);
}

function rhIemTime(d) {
  return d.toISOString().slice(0, 16) + "Z";
}

function rhSbwAlert(f) {
  var p = f.properties || {};
  var kind = RH_SBW_KIND[p.phenomena];
  if (!kind || p.significance !== "W" || !f.geometry) return null;
  var params = {};
  var dmg = String(p.damagetag || p.floodtag_damage || "").toUpperCase();
  if (p.phenomena === "TO") {
    if (p.tornadotag) params.tornadoDetection = [String(p.tornadotag).toUpperCase()];
    if (dmg) params.tornadoDamageThreat = [dmg];
  }
  if (p.phenomena === "SV" && dmg) params.thunderstormDamageThreat = [dmg];
  if (p.phenomena === "FF" && dmg) params.flashFloodDamageThreat = [dmg];
  if (p.windtag) params.maxWindGust = [p.windtag + " MPH"];
  if (p.hailtag) params.maxHailSize = [String(p.hailtag)];
  return {
    id: p.product_id || p.href,
    kind: kind,
    event: p.ps || "Warning",
    area: "Issued by the NWS " + (p.wfo || "") + " office",
    severity: "",
    issued: p.issue || p.polygon_begin || null,
    until: p.expire_utc || p.polygon_end || null,
    sender: "NWS " + (p.wfo || "") + " · archived by the Iowa Environmental Mesonet",
    params: params,
    geom: rhRewind(f.geometry),
    counties: []
  };
}

function rhLsrTornado(f) {
  var p = f.properties || {};
  var c = f.geometry && f.geometry.coordinates;
  if (String(p.typetext || "").toUpperCase() !== "TORNADO") return null;
  var lon = c ? c[0] : +p.lon;
  var lat = c ? c[1] : +p.lat;
  if (!isFinite(lon) || !isFinite(lat)) return null;
  return {
    time: Date.parse(p.valid),
    scale: "",
    location: p.city || "",
    county: p.county || "",
    state: p.st || p.state || "",
    lat: lat,
    lon: lon,
    comments: String(p.remark || "").trim(),
    source: "NWS local storm report"
  };
}

function rhLoadHistory(h) {
  var key = h.from + "|" + h.to;
  if (rhHistoryCache[key]) return rhHistoryCache[key];
  var start = rhCentralMidnight(h.from);
  var end = rhCentralMidnight(rhAddDay(h.to));
  var range = "?sts=" + rhIemTime(start) + "&ets=" + rhIemTime(end);
  var out = { storms: [], tornadoes: [], floods: [], tornadoReports: [], fires: [], quakes: [], err: {} };
  var warnings = rhFetchJson(RH_IEM_URL + "sbw.geojson" + range).then(function (d) {
    (d.features || []).map(rhSbwAlert).filter(Boolean).filter(rhAlertInLower48).forEach(function (a) {
      out[a.kind].push(a);
    });
  }).catch(function (e) {
    out.err.nws = "Weather warning history unavailable (" + rhErrMsg(e) + ")";
  });
  var reports = rhFetchJson(RH_IEM_URL + "lsr.geojson" + range).then(function (d) {
    out.tornadoReports = (d.features || []).map(rhLsrTornado).filter(function (r) {
      return r && rmInLower48(r.lon, r.lat);
    });
  }).catch(function (e) {
    out.err.spc = "Tornado report history unavailable (" + rhErrMsg(e) + ")";
  });
  var ts = function (d) {
    return d.toISOString().slice(0, 19).replace("T", " ");
  };
  var since = new Date(end.getTime() - RH_FIRE_HISTORY_DAYS * 864e5);
  var fireUrl = RH_FIRE_YTD_URL + "?where=" + encodeURIComponent(
    "IncidentTypeCategory='WF' AND IncidentSize>=100" +
    " AND FireDiscoveryDateTime < TIMESTAMP '" + ts(end) + "' AND FireDiscoveryDateTime >= TIMESTAMP '" + ts(since) + "'" +
    " AND (ContainmentDateTime IS NULL OR ContainmentDateTime >= TIMESTAMP '" + ts(start) + "')" +
    " AND (FireOutDateTime IS NULL OR FireOutDateTime >= TIMESTAMP '" + ts(start) + "')") +
    "&outFields=IncidentName,IncidentSize,PercentContained,POOState,POOCounty,FireDiscoveryDateTime" +
    "&returnGeometry=true&outSR=4326&f=geojson&resultRecordCount=4000";
  var fires = rhFetchJson(fireUrl).then(function (d) {
    if (d.error) throw new Error(d.error.message || "query error");
    out.fires = (d.features || []).map(rhFire).filter(function (f) {
      return f && f.state !== "AK" && f.state !== "HI" && rmInLower48(f.lon, f.lat);
    });
  }).catch(function (e) {
    out.err.fires = "Wildfire history unavailable (" + rhErrMsg(e) + ")";
  });
  var quakeUrl = RH_QUAKE_QUERY_URL + "?format=geojson&minmagnitude=2.5&orderby=time" +
    "&starttime=" + start.toISOString() + "&endtime=" + end.toISOString() +
    "&minlatitude=23.5&maxlatitude=50.5&minlongitude=-126&maxlongitude=-65";
  var quakes = rhFetchJson(quakeUrl).then(function (d) {
    out.quakes = (d.features || []).map(rhQuake).filter(Boolean);
  }).catch(function (e) {
    out.err.quakes = "Earthquake history unavailable (" + rhErrMsg(e) + ")";
  });
  rhHistoryCache[key] = Promise.all([warnings, reports, fires, quakes]).then(function () {
    if (Object.keys(out.err).length) delete rhHistoryCache[key];
    return out;
  });
  return rhHistoryCache[key];
}

function rhAddDay(ymd) {
  var p = ymd.split("-");
  return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + 1)).toISOString().slice(0, 10);
}

var rhModeKey = null;

function loadHazards() {
  var h = rhWantedHistory();
  var modeKey = h ? h.from + "|" + h.to : "live";
  if (modeKey !== rhModeKey) {
    rhModeKey = modeKey;
    rh.loaded = false;
    rh.history = h;
    rh.storms = [];
    rh.tornadoes = [];
    rh.floods = [];
    rh.tornadoReports = [];
    rh.fires = [];
    rh.quakes = [];
    rh.winter = { days: [], all: [] };
    rh.err = {};
    rhRedraw();
  }
  if (h) {
    return rhLoadHistory(h).then(function (out) {
      if (rhModeKey !== modeKey) return;
      ["storms", "tornadoes", "floods", "tornadoReports", "fires", "quakes"].forEach(function (k) {
        rh[k] = out[k];
      });
      rh.err = out.err;
      rh.loaded = true;
      rh.fetchedAt = new Date();
      rhRedraw();
    });
  }
  return loadLiveHazards(modeKey);
}

function loadLiveHazards(modeKey) {
  var counties = rhCounties
    ? Promise.resolve(rhCounties)
    : rhFetchJson("assets/us-county-centroids.json").then(function (d) {
        return (rhCounties = d);
      }).catch(function () {
        return (rhCounties = {});
      });
  var nws = rhFetchJson(RH_NWS_URL, { Accept: "application/geo+json" }).then(function (d) {
    if (rhModeKey !== modeKey) return;
    var alerts = (d.features || []).map(rhAlert).filter(rhAlertInLower48);
    ["storms", "tornadoes", "floods"].forEach(function (k) {
      rh[k] = alerts.filter(function (a) { return a.kind === k; });
    });
    delete rh.err.nws;
  }).catch(function (e) {
    rh.err.nws = "Weather warnings unavailable (" + rhErrMsg(e) + ")";
  });
  var since = Date.now() - RH_REPORT_HOURS * 36e5;
  var spc = Promise.all(RH_SPC_URLS.map(rhFetchText)).then(function (files) {
    return rhSpcReports(files[0], 0).concat(rhSpcReports(files[1], -1));
  }).catch(function () {
    var range = "?sts=" + rhIemTime(new Date(since)) + "&ets=" + rhIemTime(new Date(Date.now() + 36e5));
    return rhFetchJson(RH_IEM_URL + "lsr.geojson" + range).then(function (d) {
      return (d.features || []).map(rhLsrTornado).filter(Boolean);
    });
  }).then(function (reports) {
    if (rhModeKey !== modeKey) return;
    rh.tornadoReports = reports.filter(function (r) {
      return r.time >= since && rmInLower48(r.lon, r.lat);
    });
    delete rh.err.spc;
  }).catch(function (e) {
    rh.err.spc = "Tornado reports unavailable (" + rhErrMsg(e) + ")";
  });
  var fires = rhFetchJson(RH_FIRE_URL).then(function (d) {
    if (rhModeKey !== modeKey) return;
    if (d.error) throw new Error(d.error.message || "query error");
    rh.fires = (d.features || []).map(rhFire).filter(function (f) {
      return f && f.state !== "AK" && f.state !== "HI" && rmInLower48(f.lon, f.lat);
    });
    delete rh.err.fires;
  }).catch(function (e) {
    rh.err.fires = "Wildfire data unavailable (" + rhErrMsg(e) + ")";
  });
  var quakes = rhFetchJson(RH_QUAKE_URL).then(function (d) {
    if (rhModeKey !== modeKey) return;
    rh.quakes = (d.features || []).map(rhQuake).filter(function (q) {
      return q && rmInLower48(q.lon, q.lat);
    });
    delete rh.err.quakes;
  }).catch(function (e) {
    rh.err.quakes = "Earthquake data unavailable (" + rhErrMsg(e) + ")";
  });
  var winter = rhLoadWssi().then(function (w) {
    if (rhModeKey !== modeKey) return;
    rh.winter = w;
    delete rh.err.wssi;
  }).catch(function (e) {
    rh.err.wssi = "Winter storm forecast unavailable (" + rhErrMsg(e) + ")";
  });
  return Promise.all([counties, nws, spc, fires, quakes, winter, rhLoadNhc()]).then(function () {
    if (rhModeKey !== modeKey) return;
    rh.loaded = true;
    rh.fetchedAt = new Date();
    rhRedraw();
  });
}

function rhRedraw() {
  try {
    if (typeof rm !== "undefined" && !rm.loading && !rm.error && document.getElementById("rm-map")) renderRegionMap();
  } catch (e) {
  }
}

function rhActiveStorms() {
  if (rh.history) return [];
  if (rh.hurricanes) return rh.hurricanes;
  if (typeof RM_STORMS === "undefined") return [];
  var age = (Date.now() - Date.parse(RM_STORMS.asOf)) / 36e5;
  return age >= 0 && age <= RM_STORMS.maxAgeHours ? RM_STORMS.storms : [];
}

function rhStormsLive() {
  return !!rh.hurricanes;
}

function rhTime(v) {
  if (!v) return "";
  return rmWeatherTime(v);
}

function rhEsc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

var RH_CHIP_GLYPH = { storms: "bolt", tornadoes: "funnel", floods: "waves", winter: "snow", fires: "flame", quakes: "quake" };

function rhIconSvg(kind) {
  var g = RH_CHIP_GLYPH[kind];
  return '<svg class="rh-chip__icon rh--' + kind + '" viewBox="-10 -10 20 20" aria-hidden="true"><circle r="9.5"/>' +
    '<path class="rh-glyph' + (RH_LINE_GLYPH[g] ? " rh-glyph--line" : "") + '" d="' + RH_GLYPHS[g] + '"/></svg>';
}

function rhBarHtml() {
  var counts = {
    storms: rh.storms.length + rhActiveStorms().length,
    tornadoes: rh.tornadoes.length + rh.tornadoReports.length,
    floods: rh.floods.length,
    winter: rh.winter.all.length,
    fires: rh.fires.length,
    quakes: rh.quakes.length
  };
  var failedFor = {
    storms: rh.err.nws,
    tornadoes: rh.err.nws && rh.err.spc,
    floods: rh.err.nws,
    winter: rh.err.wssi || (rh.history ? "Forecast only - not available for a past POS Period" : null),
    fires: rh.err.fires,
    quakes: rh.err.quakes
  };
  var chips = RH_LAYERS.map(function (k) {
    var n = !rh.loaded ? "…" : failedFor[k] && !(k === "storms" && counts.storms) ? "–" : counts[k];
    var on = rh.focus === k;
    return '<button type="button" class="rh-chip' + (on ? " is-on" : "") + (rh.focus && !on ? " is-off" : "") + '" data-rh="' + k + '" aria-pressed="' + on + '"' +
      ' title="' + (on ? "Show all stores and hazards" : "Show only stores near " + RH_FOCUS_TEXT[k]) + '">' +
      rhIconSvg(k) + "<span>" + RH_LABELS[k] + '</span><b class="rh-chip__n">' + n + "</b></button>";
  }).join("");
  var errs = [rh.err.nws, rh.err.spc, rh.err.fires, rh.err.quakes, rh.history ? null : rh.err.nhc, rh.history ? null : rh.err.wssi].filter(Boolean);
  var status = rh.history
    ? (!rh.loaded ? "Loading weather history…" : "History · NWS warnings &amp; storm reports (Iowa Environmental Mesonet), NIFC &amp; USGS")
    : !rh.loaded
    ? "Loading live hazards…"
    : "Live · NWS, SPC, NHC, NIFC &amp; USGS · updated " + rhEsc(rmWeatherTime(rh.fetchedAt, true)) +
      (!rhStormsLive() && rhActiveStorms().length ? " · hurricanes: NHC snapshot " + rhEsc(rhTime(RM_STORMS.asOf)) : "");
  var long = !rh.history && rhPeriodTooLong();
  var periodNote = rh.history
    ? '<div class="rh-period">Weather during <b>' + rhEsc(formatDate(rh.history.from) + " – " + formatDate(rh.history.to)) + "</b>" +
      " · warnings issued, tornadoes reported, wildfires burning and earthquakes in those dates. Hurricanes and fronts show live only; winter and tropical warnings aren’t archived.</div>"
    : long
    ? '<div class="rh-period">Showing <b>current</b> weather: history is available for POS Periods of up to ' + RH_HISTORY_MAX_DAYS +
      " days (e.g. Last Week or a Custom Range).</div>"
    : "";
  var focus = rh.focus
    ? '<div class="rh-focus">Showing <b>' + rmNum.format(rmStores().length) + "</b> " + (rmStores().length === 1 ? "store" : "stores") +
      " within " + RH_NEIGHBOR_MILES + " mi of " + RH_FOCUS_TEXT[rh.focus] +
      (rmStores().length ? ' · <button type="button" class="rm-link" data-rh-impact="' + rh.focus + '">Impact details</button>' : "") +
      ' · <button type="button" class="rm-link" data-rh="' + rh.focus + '">Show all stores</button></div>'
    : "";
  rhUpdateStatus(status, errs);
  return '<div class="rh-bar">' +
    '<div class="rh-chips" role="group" aria-label="Weather filters - pick one to show only nearby stores">' + chips + "</div>" + periodNote + focus +
    "</div>";
}

function rhUpdateStatus(status, errs) {
  var el = document.getElementById("live-status");
  var text = document.getElementById("live-status-text");
  if (!el || !text) return;
  if (typeof rmWeather !== "undefined" && !rmWeather) {
    el.hidden = true;
    return;
  }
  if (typeof rf !== "undefined" && rf.error) errs = errs.concat([rf.error]);
  var tmp = document.createElement("span");
  tmp.innerHTML = status;
  var plain = tmp.textContent;
  var unavailable = errs.length ? " · " + errs.length + (errs.length === 1 ? " feed" : " feeds") + " unavailable" : "";
  if (rh.history) {
    text.textContent = !rh.loaded ? "Loading weather history…" :
      "Weather for " + formatDate(rh.history.from) + " – " + formatDate(rh.history.to) + unavailable;
    el.title = plain.replace(/^History · /, "Sources: ") + (errs.length ? "\n" + errs.join("\n") : "");
  } else {
    text.textContent = !rh.loaded ? "Loading live weather…" :
      "Live weather · updated " + rmWeatherTime(rh.fetchedAt, true) + unavailable;
    el.title = plain.replace(/^Live · /, "Sources: ") + ", NOAA WPC fronts" + (errs.length ? "\n" + errs.join("\n") : "");
  }
  el.classList.toggle("is-error", errs.length > 0);
  el.hidden = false;
}

document.addEventListener("click", function (ev) {
  var b = ev.target.closest && ev.target.closest("[data-rh]");
  if (!b) return;
  var k = b.getAttribute("data-rh");
  rh.focus = rh.focus === k ? null : k;
  document.querySelectorAll(".rh-chip[data-rh]").forEach(function (c) {
    var on = rh.focus === c.getAttribute("data-rh");
    c.classList.toggle("is-on", on);
    c.classList.toggle("is-off", !!rh.focus && !on);
    c.setAttribute("aria-pressed", on);
  });
  if (rhPending) return;
  rhPending = true;
  requestAnimationFrame(function () {
    setTimeout(function () {
      rhPending = false;
      rhAfterPick();
    }, 0);
  });
});

var rhPending = false;

function rhAfterPick() {
  rhRedraw();
  if (typeof refreshClearAll === "function") refreshClearAll();
  if (rh.focus === "winter") {
    if (typeof rmOpenPanel === "function") rmOpenPanel("winter", true);
  } else if (rh.focus && rmStores().length && typeof rhOpenImpact === "function") {
    rhOpenImpact(rh.focus);
  }
}

function drawHazardAreas(svg, path) {
  var g = svg.append("g").attr("class", "rh-areas").attr("aria-hidden", "true");
  var defs = svg.select("defs");
  var hatch = defs.append("pattern").attr("id", "rh-hatch").attr("width", 6).attr("height", 6)
    .attr("patternUnits", "userSpaceOnUse").attr("patternTransform", "rotate(45)");
  hatch.append("line").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 6).attr("class", "rh-hatch");
  if (rhLayerOn("winter")) {
    g.selectAll("path.rh-area--winter").data(rh.winter.all.slice().sort(function (a, b) { return a.level - b.level; })).join("path")
      .attr("class", function (a) { return "rh-area rh-area--winter is-lvl" + a.level; })
      .attr("d", function (a) { return path(a.geom); });
  }
  ["floods", "storms", "tornadoes"].forEach(function (k) {
    if (!rhLayerOn(k)) return;
    var withGeom = rh[k].filter(function (a) { return a.geom; });
    g.selectAll("path.rh-area--" + k).data(withGeom).join("path")
      .attr("class", "rh-area rh-area--" + k)
      .attr("d", function (a) { return path(a.geom); });
  });
  if (rhLayerOn("tornadoes")) {
    var arrow = defs.append("marker").attr("id", "rh-arrow").attr("viewBox", "0 0 10 10").attr("refX", 6).attr("refY", 5)
      .attr("markerWidth", 7).attr("markerHeight", 7).attr("orient", "auto-start-reverse");
    arrow.append("path").attr("d", "M0 0 L10 5 L0 10 z").attr("class", "rh-tpath__head");
    var paths = rh.tornadoes.map(rhStormPath).filter(Boolean);
    g.selectAll("path.rh-tpath").data(paths).join("path")
      .attr("class", "rh-tpath")
      .attr("marker-end", "url(#rh-arrow)")
      .attr("d", function (sp) {
        return path({ type: "LineString", coordinates: sp.points.map(function (p) { return [p.lon, p.lat]; }) });
      });
  }
  if (rh.focus) {
    var circle = d3.geoCircle().radius(RH_NEIGHBOR_MILES * RH_KM_PER_MILE / 111.195);
    var rings = rhImpactZones(rh.focus).filter(function (z) { return z.pt; }).map(function (z) {
      return circle.center(z.pt)();
    });
    g.selectAll("path.rh-ring").data(rings).join("path")
      .attr("class", "rh-ring rh-ring--" + rh.focus)
      .attr("d", path);
  }
}


function rhImpactZones(k) {
  var zones = [];
  if (k === "storms" || k === "tornadoes" || k === "floods") {
    rh[k].forEach(function (a) {
      if (a.geom) {
        zones.push({ geom: a.geom });
      } else {
        a.counties.forEach(function (fips) {
          var cc = rhCounties && rhCounties[fips];
          if (cc) zones.push({ pt: [cc[0], cc[1]] });
        });
      }
    });
  }
  if (k === "winter") rh.winter.all.forEach(function (w) { zones.push({ geom: w.geom }); });
  if (k === "storms") rhActiveStorms().forEach(function (s) { zones.push({ pt: [s.lon, s.lat] }); });
  if (k === "tornadoes") rh.tornadoReports.forEach(function (t) { zones.push({ pt: [t.lon, t.lat] }); });
  if (k === "fires") rh.fires.forEach(function (f) { zones.push({ pt: [f.lon, f.lat] }); });
  if (k === "quakes") rh.quakes.forEach(function (q) { zones.push({ pt: [q.lon, q.lat] }); });
  return zones;
}

function rhKm(a, b) {
  return d3.geoDistance(a, b) * 6371.0088;
}

function rhSegKm(p, a, b) {
  var k = Math.cos(p[1] * Math.PI / 180) * 111.32;
  var ax = (a[0] - p[0]) * k, ay = (a[1] - p[1]) * 110.57;
  var bx = (b[0] - p[0]) * k, by = (b[1] - p[1]) * 110.57;
  var dx = bx - ax, dy = by - ay;
  var len2 = dx * dx + dy * dy;
  var t = len2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0;
  var x = ax + t * dx, y = ay + t * dy;
  return Math.sqrt(x * x + y * y);
}

var rhBoxes = new WeakMap();
function rhGeomBox(geom) {
  var b = rhBoxes.get(geom);
  if (b) return b;
  b = [Infinity, Infinity, -Infinity, -Infinity];
  var polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
  polys.forEach(function (rings) {
    rings.forEach(function (ring) {
      for (var i = 0; i < ring.length; i++) {
        var x = ring[i][0], y = ring[i][1];
        if (x < b[0]) b[0] = x;
        if (y < b[1]) b[1] = y;
        if (x > b[2]) b[2] = x;
        if (y > b[3]) b[3] = y;
      }
    });
  });
  rhBoxes.set(geom, b);
  return b;
}

function rhOutsideBox(p, geom, km) {
  var b = rhGeomBox(geom);
  var padLat = km / 110.57 + 0.5;
  var padLon = km / (111.32 * Math.max(0.2, Math.cos(p[1] * Math.PI / 180))) + 0.5;
  return p[0] < b[0] - padLon || p[0] > b[2] + padLon || p[1] < b[1] - padLat || p[1] > b[3] + padLat;
}

function rhNearGeom(p, geom, km) {
  if (rhOutsideBox(p, geom, km)) return false;
  if (d3.geoContains(geom, p)) return true;
  var polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
  return polys.some(function (rings) {
    return rings.some(function (ring) {
      for (var i = 1; i < ring.length; i++) {
        if (rhSegKm(p, ring[i - 1], ring[i]) <= km) return true;
      }
      return false;
    });
  });
}

var rhImpactCache = {};

function rhNearMap(k) {
  var at = rh.fetchedAt ? rh.fetchedAt.getTime() : 0;
  var c = rhImpactCache[k];
  if (c && c.stores === rm.stores && c.at === at) return c.hits;
  var zones = rhImpactZones(k);
  var km = RH_NEIGHBOR_MILES * RH_KM_PER_MILE;
  var hits = new Map();
  rm.stores.forEach(function (st) {
    if (!st.coords || !zones.length) return hits.set(st, false);
    var p = [st.coords[1], st.coords[0]];
    hits.set(st, zones.some(function (z) {
      return z.pt ? rhKm(p, z.pt) <= km : rhNearGeom(p, z.geom, km);
    }));
  });
  rhImpactCache[k] = { stores: rm.stores, at: at, hits: hits };
  return hits;
}

function rhStoreFilter() {
  if (!rh.focus) return function () { return true; };
  var map = rhNearMap(rh.focus);
  return function (st) { return map.get(st) === true; };
}

function rhFocusTitle() {
  return rh.focus ? "Stores near " + RH_FOCUS_TEXT[rh.focus] : "";
}

function rhFocusNote() {
  if (!rh.focus) return "";
  var n = rm.stores.filter(function (st) { return !st.coords; }).length;
  return n ? plural(n, "store has", "stores have") + " no city coordinates, so " + (n === 1 ? "it isn't" : "they aren't") +
    " checked against " + RH_FOCUS_TEXT[rh.focus] + "." : "";
}

function drawHazardMarkers(svg, path, projection, tip) {
  var marks = [];
  ["floods", "storms", "tornadoes"].forEach(function (k) {
    if (!rhLayerOn(k)) return;
    var seen = {};
    rh[k].forEach(function (a) {
      var pts = [];
      if (a.geom) {
        var c = path.centroid(a.geom);
        if (isFinite(c[0]) && isFinite(c[1])) pts.push(c);
      } else {
        var xys = a.counties.map(function (fips) {
          var cc = rhCounties && rhCounties[fips];
          return cc ? projection([cc[0], cc[1]]) : null;
        }).filter(Boolean);
        if (xys.length > 8) {
          pts.push([d3.mean(xys, function (p) { return p[0]; }), d3.mean(xys, function (p) { return p[1]; })]);
        } else {
          a.counties.forEach(function (fips) {
            var key = a.event + "|" + fips;
            if (seen[key]) return;
            seen[key] = 1;
            var cc = rhCounties && rhCounties[fips];
            var xy = cc && projection([cc[0], cc[1]]);
            if (xy) pts.push(xy);
          });
        }
      }
      var open = k === "tornadoes" && a.event === "Tornado Warning" ? "tor:" + a.id : null;
      pts.forEach(function (xy) {
        var glyph = k === "floods" ? "waves" : k === "tornadoes" ? "funnel" : RH_WINTER[a.event] ? "snow" : "bolt";
        marks.push({ layer: k, x: xy[0], y: xy[1], r: 7.5, glyph: glyph, open: open, label: a.event,
          tip: rhAlertTip(a) + (open ? '<span class="rm-tip__hint">Click to see member stores in its path</span>' : "") });
      });
    });
  });
  if (rhLayerOn("tornadoes")) {
    rh.tornadoReports.forEach(function (t) {
      var xy = projection([t.lon, t.lat]);
      if (xy) marks.push({ layer: "tornadoes", x: xy[0], y: xy[1], r: 6.5, glyph: "funnel", report: true, label: "Tornado report", tip: rhTornadoTip(t) });
    });
  }
  if (rhLayerOn("winter")) {
    var areas = rh.winter.all.filter(function (w) { return w.level >= 2; });
    if (!areas.length) areas = rh.winter.all;
    areas.forEach(function (w) {
      var c = path.centroid(w.geom);
      if (!isFinite(c[0]) || !isFinite(c[1])) return;
      marks.push({ layer: "winter", x: c[0], y: c[1], r: 7 + w.level, glyph: "snow", open: "winter", label: "Winter impact area",
        tip: "<strong>Winter storm forecast · " + rhEsc(w.impact) + " impacts</strong>" +
          '<span class="rm-tip__muted">Worst forecast impact over the next 3 days in this area</span>' +
          '<span class="rm-tip__hint">WPC Winter Storm Severity Index · click to see impacted member stores</span>' });
    });
  }
  if (rhLayerOn("fires")) {
    var maxAcres = d3.max(rh.fires, function (f) { return f.acres; }) || 1;
    var rs = d3.scaleSqrt().domain([0, maxAcres]).range([4.5, 10]);
    rh.fires.slice().sort(function (a, b) { return b.acres - a.acres; }).forEach(function (f) {
      var xy = projection([f.lon, f.lat]);
      if (xy) marks.push({ layer: "fires", x: xy[0], y: xy[1], r: rs(f.acres), glyph: "flame", label: "Wildfire", tip: rhFireTip(f) });
    });
  }
  if (rhLayerOn("quakes")) {
    rh.quakes.slice().sort(function (a, b) { return b.mag - a.mag; }).forEach(function (q) {
      var xy = projection([q.lon, q.lat]);
      if (xy) marks.push({ layer: "quakes", x: xy[0], y: xy[1], r: Math.min(13, 4.5 + Math.max(0, q.mag - 2.5) * 2.2), glyph: "quake", label: "Earthquake", tip: rhQuakeTip(q) });
    });
  }
  rhMarkSet = { g: svg.append("g").attr("class", "rh-marks"), marks: marks, tip: tip, k: null };
  rhDrawMarks(rmZoomT ? rmZoomT.k : 1);
}


var RH_CLUSTER_PX = 26;
var rhMarkSet = null;

function rhClusters(marks, k) {
  var out = [];
  var limit = RH_CLUSTER_PX / k;
  marks.forEach(function (m) {
    if (!m.open) {
      for (var i = 0; i < out.length; i++) {
        var c = out[i];
        if (c.layer === m.layer && !c.open && Math.abs(c.x - m.x) < limit && Math.abs(c.y - m.y) < limit) {
          c.members.push(m);
          return;
        }
      }
    }
    out.push(Object.assign({}, m, { members: [m] }));
  });
  out.forEach(function (c) {
    if (c.members.length < 2) return;
    c.x = d3.mean(c.members, function (m) { return m.x; });
    c.y = d3.mean(c.members, function (m) { return m.y; });
    c.r = Math.min(13, 9 + Math.log2(c.members.length));
    c.report = c.members.every(function (m) { return m.report; });
    c.tip = rhClusterTip(c);
  });
  return out;
}

function rhClusterTip(c) {
  var counts = {};
  c.members.forEach(function (m) { counts[m.label] = (counts[m.label] || 0) + 1; });
  var rows = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
  return "<strong>" + c.members.length + " " + RH_LABELS[c.layer].toLowerCase() + " here</strong>" +
    rows.slice(0, 5).map(function (r) {
      return '<span class="rm-tip__stat"><b>' + counts[r] + "</b> " + rhEsc(r) + "</span>";
    }).join("") +
    (rows.length > 5 ? '<span class="rm-tip__muted">+ ' + (rows.length - 5) + " more kinds</span>" : "") +
    '<span class="rm-tip__hint">Click to zoom in and see each one</span>';
}

function rhDrawMarks(k) {
  var set = rhMarkSet;
  if (!set || !set.g.node().isConnected || set.k === k) return;
  set.k = k;
  var tip = set.tip;
  var data = rhClusters(set.marks, k);
  set.g.selectAll("*").remove();
  var m = set.g.selectAll("g").data(data).join("g")
    .attr("class", function (d) {
      return "rh-mark rh--" + d.layer + (d.report ? " is-report" : "") + (d.open || d.members.length > 1 ? " is-clickable" : "") +
        (d.members.length > 1 ? " is-cluster" : "");
    })
    .attr("transform", function (d) { return "translate(" + d.x + "," + d.y + ") scale(" + 1 / k + ")"; })
    .attr("data-open", function (d) { return d.open || null; });
  m.append("circle").attr("class", "rh-mark__hit").attr("r", function (d) { return d.r + 4; });
  m.append("circle").attr("r", function (d) { return d.r; });
  m.append("path")
    .attr("class", function (d) { return "rh-glyph" + (RH_LINE_GLYPH[d.glyph] ? " rh-glyph--line" : ""); })
    .attr("transform", function (d) { return "scale(" + (d.r / 9.5) + ")"; })
    .attr("d", function (d) { return RH_GLYPHS[d.glyph]; });
  var badge = m.filter(function (d) { return d.members.length > 1; }).append("g").attr("class", "rh-mark__count")
    .attr("transform", function (d) { return "translate(" + d.r * 0.8 + "," + -d.r * 0.8 + ")"; });
  badge.append("rect")
    .attr("x", function (d) { return -(String(d.members.length).length * 3.4 + 4); })
    .attr("width", function (d) { return 2 * (String(d.members.length).length * 3.4 + 4); })
    .attr("y", -7).attr("height", 14).attr("rx", 7);
  badge.append("text").attr("dy", "0.35em").text(function (d) { return d.members.length; });
  m.on("mousemove", function (ev, d) {
    tip.innerHTML = d.tip;
    placeTip(ev, tip);
  }).on("mouseleave", function () {
    tip.hidden = true;
  }).on("click", function (ev, d) {
    if (d.members.length > 1) {
      ev.stopPropagation();
      tip.hidden = true;
      if (typeof rmZoomAt === "function") rmZoomAt(d.x, d.y, k * 2.5);
      return;
    }
    if (!d.open || typeof rmOpenPanel !== "function") {
      if (typeof rmPhone === "function" && rmPhone()) {
        ev.stopPropagation();
        tip.innerHTML = d.tip;
        placeTip(ev, tip);
      }
      return;
    }
    ev.stopPropagation();
    tip.hidden = true;
    rmOpenPanel(d.open);
  });
}

function rhAlertTip(a) {
  var area = a.area.length > 160 ? a.area.slice(0, 157) + "…" : a.area;
  return "<strong>" + rhEsc(a.event) + "</strong>" +
    '<span class="rm-tip__muted">' + rhEsc(area) + "</span>" +
    (a.issued ? '<span class="rm-tip__stat">Issued <b>' + rhEsc(rhTime(a.issued)) + "</b></span>" : "") +
    (a.until ? '<span class="rm-tip__stat">' + (a.issued ? "Expired" : "Until") + " <b>" + rhEsc(rhTime(a.until)) + "</b></span>" : "") +
    '<span class="rm-tip__hint">' + rhEsc(a.sender) + "</span>";
}

function rhTornadoTip(t) {
  var where = [t.location, t.county ? t.county + " County" : "", t.state].filter(Boolean).join(", ");
  var note = t.comments.length > 160 ? t.comments.slice(0, 157) + "…" : t.comments;
  return "<strong>Tornado report" + (t.scale ? " (" + rhEsc(t.scale) + ")" : "") + "</strong>" +
    '<span class="rm-tip__muted">' + rhEsc(where) + "</span>" +
    '<span class="rm-tip__stat">Reported <b>' + rhEsc(rhTime(t.time)) + "</b></span>" +
    (note ? '<span class="rm-tip__muted">' + rhEsc(note) + "</span>" : "") +
    '<span class="rm-tip__hint">' + (t.source ? rhEsc(t.source) + " · archived by the Iowa Environmental Mesonet" : "NOAA Storm Prediction Center · preliminary report") + "</span>";
}

function rhFireTip(f) {
  var where = [f.county ? f.county + " County" : "", f.state].filter(Boolean).join(", ");
  return "<strong>" + rhEsc(f.name) + " Fire</strong>" +
    (where ? '<span class="rm-tip__muted">' + rhEsc(where) + "</span>" : "") +
    '<span class="rm-tip__stat"><b>' + rhEsc(Math.round(f.acres).toLocaleString()) + "</b> acres" +
    (f.contained != null ? " · <b>" + rhEsc(f.contained) + "%</b> contained" : "") + "</span>" +
    (f.discovered ? '<span class="rm-tip__muted">Discovered ' + rhEsc(rhTime(f.discovered)) + "</span>" : "") +
    '<span class="rm-tip__hint">NIFC wildfire incident</span>';
}

function rhQuakeTip(q) {
  return "<strong>M" + rhEsc(q.mag.toFixed(1)) + " earthquake</strong>" +
    '<span class="rm-tip__muted">' + rhEsc(q.place) + "</span>" +
    '<span class="rm-tip__stat"><b>' + rhEsc(rhTime(q.time)) + "</b>" +
    (q.depth != null ? " · " + rhEsc(Math.round(q.depth)) + " km deep" : "") + "</span>" +
    (q.tsunami ? '<span class="rm-tip__stat"><b>Tsunami flag set</b> - check tsunami.gov</span>' : "") +
    '<span class="rm-tip__hint">USGS · ' + (rh.history ? "M2.5+ in the POS Period" : "past 24 hours, M2.5+") + "</span>";
}

setInterval(loadHazards, RH_REFRESH_MS);

if (typeof UPCReport !== "undefined") {
  UPCReport.onChange(function () {
    var h = rhWantedHistory();
    if ((h ? h.from + "|" + h.to : "live") !== rhModeKey) loadHazards();
    else rhRedraw();
  });
  UPCReport.ready.then(function () {
    (window.POSLoad ? POSLoad.whenIdle : function (fn) { fn(); })(loadHazards);
  });
} else {
  loadHazards();
}
