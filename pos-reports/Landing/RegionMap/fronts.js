
var RF_URL = "https://mapservices.weather.noaa.gov/vector/rest/services/outlooks/natl_fcst_wx_chart/MapServer/2/query" +
  "?where=1%3D1&outFields=feat,popupconte,idp_filedate&returnGeometry=true&outSR=4326&f=geojson";
var RF_REFRESH_MS = 30 * 60 * 1000;
var RF_SPACING = 28;

var RF_TYPES = {
  cold: { label: "Cold front", match: /^cold/i },
  warm: { label: "Warm front", match: /^warm/i },
  occluded: { label: "Occluded front", match: /^occluded/i },
  stationary: { label: "Stationary front", match: /^stationary/i },
  trough: { label: "Trough", match: /^trough/i }
};
var RF_ORDER = ["cold", "warm", "occluded", "stationary", "trough"];

var rf = {
  fronts: [],
  error: null,
  loaded: false
};

function rfType(feat) {
  for (var i = 0; i < RF_ORDER.length; i++) {
    if (RF_TYPES[RF_ORDER[i]].match.test(String(feat || ""))) return RF_ORDER[i];
  }
  return null;
}

function loadFronts() {
  return fetch(RF_URL, { cache: "no-store" })
    .then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then(function (d) {
      if (d.error) throw new Error(d.error.message || "query error");
      rf.fronts = (d.features || []).map(function (f) {
        var g = f.geometry || {};
        var p = f.properties || {};
        var type = rfType(p.feat);
        if (!type || !g.coordinates) return null;
        return {
          type: type,
          parts: g.type === "MultiLineString" ? g.coordinates : [g.coordinates],
          valid: String(p.popupconte || "").split(":").slice(1).join(":").trim()
        };
      }).filter(Boolean);
      rf.error = null;
    })
    .catch(function (e) {
      rf.error = "Weather fronts unavailable (" + (e && e.message ? e.message : "network error") + ")";
      if (window.console) console.warn(rf.error);
    })
    .then(function () {
      rf.loaded = true;
      if (typeof rhRedraw === "function") rhRedraw();
    });
}

var RF_TRIANGLE = "M-6 0 L6 0 L0 -9 Z";
var RF_HALF_CIRCLE = "M-6 0 A6 6 0 0 1 6 0 Z";

function drawFronts(svg, proj, W, H, tip) {
  rf.shown = [];
  if (!rf.fronts.length) return;
  var g = svg.append("g").attr("class", "rf-fronts");
  var line = d3.line().curve(d3.curveCatmullRom.alpha(0.5));
  var present = {};

  rf.fronts.forEach(function (front) {
    front.parts.forEach(function (part) {
      var pts = part.map(function (ll) {
        return proj(ll);
      }).filter(Boolean);
      if (pts.length < 2) return;
      if (pts.some(function (p) { return p[0] >= 0 && p[1] >= 0 && p[0] <= W && p[1] <= H; })) present[front.type] = true;
      var gf = g.append("g").attr("class", "rf-front rf--" + front.type);
      var d = line(pts);
      var visible = gf.append("path").attr("class", "rf-line").attr("d", d);
      if (front.type === "stationary") {
        gf.append("path").attr("class", "rf-line rf-line--red").attr("d", d)
          .attr("stroke-dasharray", RF_SPACING + " " + RF_SPACING);
      }
      gf.append("path").attr("class", "rf-hit").attr("d", d);

      if (front.type !== "trough") {
        var node = visible.node();
        var len = node.getTotalLength();
        var count = Math.floor(len / RF_SPACING);
        for (var i = 0; i < count; i++) {
          var at = RF_SPACING / 2 + i * RF_SPACING;
          if (at > len) break;
          var p0 = node.getPointAtLength(Math.max(0, at - 1));
          var p1 = node.getPointAtLength(Math.min(len, at + 1));
          var pt = node.getPointAtLength(at);
          if (pt.x < 0 || pt.y < 0 || pt.x > W || pt.y > H) continue;
          var ang = Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180 / Math.PI;
          var shape;
          var flip = false;
          var cls = "rf-sym";
          if (front.type === "cold") shape = RF_TRIANGLE;
          else if (front.type === "warm") shape = RF_HALF_CIRCLE;
          else if (front.type === "occluded") shape = i % 2 ? RF_HALF_CIRCLE : RF_TRIANGLE;
          else {
            shape = i % 2 ? RF_HALF_CIRCLE : RF_TRIANGLE;
            flip = i % 2 === 1;
            cls += i % 2 ? " rf-sym--red" : " rf-sym--blue";
          }
          gf.append("path").attr("class", cls).attr("d", shape)
            .attr("transform", "translate(" + pt.x + "," + pt.y + ") rotate(" + (ang + (flip ? 180 : 0)) + ")");
        }
      }

      gf.on("mousemove", function (ev) {
        tip.innerHTML = "<strong>" + RF_TYPES[front.type].label + "</strong>" +
          (front.valid ? '<span class="rm-tip__muted">Forecast position for ' + front.valid + "</span>" : "") +
          '<span class="rm-tip__hint">NOAA Weather Prediction Center</span>';
        placeTip(ev, tip);
      }).on("mouseleave", function () {
        tip.hidden = true;
      });
    });
  });

  rf.shown = RF_ORDER.filter(function (t) { return present[t]; });
}

function rfKeySwatch(t) {
  var s = '<svg class="rw-key__svg" viewBox="-3 -10 40 14" aria-hidden="true"><g class="rf-front rf--' + t + '">' +
    '<path class="rf-line" d="M0 0 H34"/>';
  if (t === "stationary") s += '<path class="rf-line rf-line--red" d="M17 0 H34"/>';
  if (t === "cold" || t === "occluded") s += '<path class="rf-sym" d="' + RF_TRIANGLE + '" transform="translate(10,0) scale(0.7)"/>';
  if (t === "warm" || t === "occluded") s += '<path class="rf-sym" d="' + RF_HALF_CIRCLE + '" transform="translate(' + (t === "warm" ? 17 : 25) + ',0) scale(0.7)"/>';
  if (t === "stationary") {
    s += '<path class="rf-sym rf-sym--blue" d="' + RF_TRIANGLE + '" transform="translate(8,0) scale(0.7)"/>' +
      '<path class="rf-sym rf-sym--red" d="' + RF_HALF_CIRCLE + '" transform="translate(25,0) rotate(180) scale(0.7)"/>';
  }
  return s + "</g></svg>";
}

if (typeof UPCReport !== "undefined") {
  UPCReport.ready.then(function () {
    (window.POSLoad ? POSLoad.whenIdle : function (fn) { fn(); })(loadFronts);
  });
} else {
  loadFronts();
}
setInterval(loadFronts, RF_REFRESH_MS);
