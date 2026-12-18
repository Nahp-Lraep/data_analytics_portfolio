
var TR_FIELDS = {
  month: "Date Month-Year",
  week: "Monday",
  sales: "POS Retail Dollars",
  purchases: "ABC Invoiced Dollars"
};

var TR_START = "2025-01-01";

var SERIES = [
  { key: "sales", label: "Sales", note: "POS retail $", color: "#3b74d1" },
  { key: "purchases", label: "Purchases", note: "ABC invoiced $", color: "#d9442e" }
];

var tr = {
  view: "month",
  loading: true,
  error: null,
  end: "",
  rows: [],
  missingPurchases: null,
  hover: -1,
  marks: [],
  compare: null
};

var trEls = {
  slot: document.getElementById("table-slot"),
  exportBtn: document.getElementById("export-csv"),
  toggle: document.getElementById("view-toggle")
};


function ymdParts(ymd) {
  var p = ymd.split("-");
  return { y: +p[0], m: +p[1], d: +p[2] };
}

function utc(ymd) {
  var p = ymdParts(ymd);
  return new Date(Date.UTC(p.y, p.m - 1, p.d));
}

function iso(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(ymd, n) {
  var d = utc(ymd);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
}

function lastMonthEnd(asOf) {
  var p = ymdParts(asOf);
  return iso(new Date(Date.UTC(p.y, p.m - 1, 0)));
}

function weekStart(ymd) {
  var d = utc(ymd);
  var dow = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - dow);
  return iso(d);
}

var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function bucketKey(ymd) {
  return tr.view === "month" ? ymd.slice(0, 7) : weekStart(ymd);
}

function bucketLabel(key, long) {
  if (tr.view === "month") {
    var p = key.split("-");
    return MONTHS[+p[1] - 1] + " " + p[0];
  }
  var w = ymdParts(key);
  var label = MONTHS[w.m - 1] + " " + w.d;
  return long ? "Week of " + label + ", " + w.y : label;
}

function allBuckets() {
  var keys = [];
  if (tr.view === "month") {
    var s = ymdParts(TR_START);
    var e = ymdParts(tr.end);
    for (var y = s.y, m = s.m; y < e.y || (y === e.y && m <= e.m); m++) {
      if (m > 12) {
        m = 1;
        y++;
        if (y > e.y || (y === e.y && m > e.m)) break;
      }
      keys.push(y + "-" + String(m).padStart(2, "0"));
    }
  } else {
    for (var k = weekStart(TR_START); addDays(k, 6) <= tr.end; k = addDays(k, 7)) keys.push(k);
  }
  return keys;
}

function bucketYear(key) {
  return tr.view === "month" ? key.slice(0, 4) : addDays(key, 6).slice(0, 4);
}

function buckets() {
  var map = {};
  var keys = allBuckets();
  var series = currentSeries();
  keys.forEach(function (k) {
    var b = { key: k };
    series.forEach(function (s) {
      b[s.key] = 0;
    });
    map[k] = b;
  });
  if (tr.compare) {
    tr.compare.rows.forEach(function (r) {
      var b = map[tr.view === "month" ? r.month : r.week];
      if (!b) return;
      Object.keys(r.values).forEach(function (k) {
        if (k in b) b[k] += r.values[k];
      });
    });
  } else {
    tr.rows.forEach(function (r) {
      var b = map[tr.view === "month" ? r.month : r.week];
      if (b) {
        b.sales += r.sales;
        b.purchases += r.purchases;
      }
    });
  }
  return keys.map(function (k) {
    return map[k];
  });
}

function currentSeries() {
  return tr.compare ? tr.compare.series : visibleSeries();
}


function trQ(name) {
  return "`" + String(name).replace(/`/g, "``") + "`";
}

function trLit(v) {
  return "'" + String(v).replace(/'/g, "''") + "'";
}

function trendSql(s) {
  var mo = trQ(TR_FIELDS.month);
  var wk = trQ(TR_FIELDS.week);
  var cols = [mo + " AS m", wk + " AS w", "SUM(" + trQ(TR_FIELDS.sales) + ") AS sales"];
  if (!tr.missingPurchases) cols.push("SUM(" + trQ(TR_FIELDS.purchases) + ") AS purchases");
  var where = [mo + " >= " + trLit(TR_START), mo + " <= " + trLit(tr.end)];
  Object.keys(s.filters).forEach(function (field) {
    var vals = s.filters[field];
    if (vals.length) where.push(trQ(field) + " IN (" + vals.map(trLit).join(", ") + ")");
  });
  return "SELECT " + cols.join(", ") + " FROM " + trQ(DATASET) + " WHERE " + where.join(" AND ") +
    " GROUP BY " + mo + ", " + wk;
}


function trSampleRows() {
  var seed = 23;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  var out = [];
  for (var d = TR_START; d <= tr.end; d = addDays(d, 1)) {
    var p = ymdParts(d);
    var season = 1 + 0.45 * Math.sin(((p.m - 3) / 12) * Math.PI * 2);
    var growth = p.y === 2026 ? 1.08 : 1;
    var sales = 9000 * season * growth * (0.75 + rand() * 0.5);
    out.push({ month: d.slice(0, 7), week: weekStart(d), sales: Math.round(sales), purchases: Math.round(sales * (0.62 + rand() * 0.2)) });
  }
  return out;
}


function trNum(v) {
  var n = Number(v);
  return isFinite(n) ? n : 0;
}

var trSchemaChecked = false;
function trCheckSchema() {
  if (trSchemaChecked) return Promise.resolve();
  trSchemaChecked = true;
  return probeSchema().then(function (columns) {
    if (columns && columns.indexOf(TR_FIELDS.purchases) === -1) {
      tr.missingPurchases = "Column “" + TR_FIELDS.purchases + "” isn’t in " + DATASET + ", so Purchases can’t be drawn.";
    }
  });
}

var trToken = 0;
function loadTrend() {
  var token = ++trToken;
  tr.loading = true;
  tr.error = null;
  renderTrend();

  UPCReport.asOf()
    .then(function (asOf) {
      tr.end = lastMonthEnd(asOf || iso(new Date()));
      if (!hasDomo()) return trSampleRows();
      return trCheckSchema().then(function () {
        var sql = trendSql(UPCReport.getState());
        return domo.post("/sql/v1/" + DATASET, sql, { contentType: "text/plain" }).then(
          function (resp) {
            return toRows(resp).map(function (r) {
              return {
                month: String(r.m).slice(0, 7),
                week: String(r.w).slice(0, 10),
                sales: trNum(r.sales),
                purchases: trNum(r.purchases)
              };
            });
          },
          function (err) {
            if (window.console) console.error("PartnerCo Sales Trend query failed", sql, err);
            throw err;
          }
        );
      });
    })
    .then(function (rows) {
      if (token !== trToken) return;
      tr.rows = rows;
      tr.loading = false;
      renderTrend();
    })
    .catch(function (err) {
      if (token !== trToken) return;
      tr.loading = false;
      tr.error = "Couldn’t load the chart: " + errorText(err);
      renderTrend();
    });
}


var trMoney = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function compactMoney(v) {
  var a = Math.abs(v);
  if (a >= 1e6) return "$" + (v / 1e6).toFixed(a >= 1e7 ? 0 : 1) + "M";
  if (a >= 1e3) return "$" + (v / 1e3).toFixed(a >= 1e4 ? 0 : 1) + "K";
  return "$" + Math.round(v);
}

function niceMax(v) {
  if (v <= 0) return 1;
  var p = Math.pow(10, Math.floor(Math.log10(v)));
  var steps = [1, 2, 2.5, 5, 10];
  for (var i = 0; i < steps.length; i++) if (steps[i] * p >= v) return steps[i] * p;
  return 10 * p;
}

function visibleSeries() {
  return SERIES.filter(function (s) {
    return !(s.key === "purchases" && tr.missingPurchases);
  });
}

function ytdStats() {
  var end = ymdParts(tr.end);
  var stats = {};
  visibleSeries().forEach(function (s) {
    var cur = 0;
    var prev = 0;
    tr.rows.forEach(function (r) {
      var y = +r.month.slice(0, 4);
      if (+r.month.slice(5, 7) > end.m) return;
      if (y === end.y) cur += r[s.key];
      else if (y === end.y - 1) prev += r[s.key];
    });
    stats[s.key] = { cur: cur, prev: prev, chg: prev ? (cur - prev) / prev : null };
  });
  return stats;
}

function legendHtml() {
  if (tr.compare) {
    return (
      '<div class="tr-legend tr-legend--compare" role="list" aria-label="Legend">' +
      tr.compare.series.map(function (s) {
        return '<span class="tr-legend__item" role="listitem">' +
          '<span class="tr-legend__swatch' + (s.dash ? " is-dashed" : "") + '" style="' +
          (s.dash ? "border-top-color:" + s.color : "background:" + s.color) + '"></span>' +
          "<strong>" + escapeHtml(s.label) + "</strong></span>";
      }).join("") +
      "</div>"
    );
  }
  return (
    '<div class="tr-legend" role="list" aria-label="Legend">' +
    SERIES.map(function (s) {
      var off = s.key === "purchases" && tr.missingPurchases;
      return (
        '<span class="tr-legend__item' + (off ? " is-off" : "") + '" role="listitem"' +
        (off ? ' title="' + escapeHtml(tr.missingPurchases) + '"' : "") + ">" +
        '<span class="tr-legend__swatch" style="background:' + s.color + '"></span>' +
        "<strong>" + escapeHtml(s.label) + "</strong>" +
        '<span class="tr-legend__note">' + escapeHtml(off ? "unavailable" : s.note) + "</span>" +
        "</span>"
      );
    }).join("") +
    "</div>"
  );
}

function monthTotals() {
  var out = {};
  tr.rows.forEach(function (r) {
    var m = out[r.month] || (out[r.month] = { sales: 0, purchases: 0 });
    m.sales += r.sales;
    m.purchases += r.purchases;
  });
  return out;
}

function chgBadge(chg, vs) {
  if (chg == null) return "";
  return '<span class="tr-chg ' + (chg >= 0 ? "is-up" : "is-down") + '">' +
    (chg >= 0 ? "▲ " : "▼ ") + Math.abs(chg * 100).toFixed(1) + "% " + escapeHtml(vs) + "</span>";
}

function monthLabel(key) {
  return MONTHS[+key.slice(5, 7) - 1] + " " + key.slice(0, 4);
}

function sparkline(totals, s, end) {
  var cur = [];
  var prev = [];
  for (var m = 1; m <= end.m; m++) {
    var mm = String(m).padStart(2, "0");
    cur.push((totals[end.y + "-" + mm] || {})[s.key] || 0);
    prev.push((totals[end.y - 1 + "-" + mm] || {})[s.key] || 0);
  }
  var max = Math.max.apply(null, cur.concat(prev)) || 1;
  var w = 220;
  var h = 46;
  function path(vals) {
    return vals.map(function (v, i) {
      var x = vals.length <= 1 ? w / 2 : (i / (vals.length - 1)) * w;
      var y = h - 4 - (v / max) * (h - 8);
      return (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
    }).join(" ");
  }
  return '<svg class="tr-spark" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none" aria-hidden="true">' +
    '<path d="' + path(prev) + '" stroke="#b9c6dc" stroke-dasharray="3 3"/>' +
    '<path d="' + path(cur) + '" stroke="' + s.color + '"/></svg>';
}

function statsHtml() {
  if (!tr.rows.length) return "";
  var end = ymdParts(tr.end);
  var stats = ytdStats();
  var totals = monthTotals();
  var lastKey = tr.end.slice(0, 7);
  var lyKey = end.y - 1 + "-" + lastKey.slice(5);
  return (
    '<div class="tr-stats">' +
    visibleSeries().map(function (s) {
      var st = stats[s.key];

      var lm = (totals[lastKey] || {})[s.key] || 0;
      var ly = (totals[lyKey] || {})[s.key] || 0;
      var lmChg = ly ? (lm - ly) / ly : null;

      var bestKey = null;
      var bestVal = -1;
      for (var m = 1; m <= end.m; m++) {
        var k = end.y + "-" + String(m).padStart(2, "0");
        var v = (totals[k] || {})[s.key] || 0;
        if (v > bestVal) {
          bestVal = v;
          bestKey = k;
        }
      }

      return (
        '<div class="tr-stat">' +
        '<div class="tr-stat__main">' +
        '<span class="tr-stat__label"><span class="tr-legend__swatch" style="background:' + s.color + '"></span>' +
        escapeHtml(s.label) + " · " + end.y + " YTD (Jan–" + MONTHS[end.m - 1] + ")</span>" +
        '<span class="tr-stat__value">' + trMoney.format(st.cur) + "</span>" +
        chgBadge(st.chg, "vs " + (end.y - 1)) +
        sparkline(totals, s, end) +
        '<span class="tr-spark__key">' + end.y + ' <i style="background:' + s.color + '"></i> vs ' + (end.y - 1) + " <i></i></span>" +
        "</div>" +
        '<div class="tr-stat__facts">' +
        '<div class="tr-fact"><span class="tr-fact__label">Last month · ' + escapeHtml(monthLabel(lastKey)) + "</span>" +
        '<span class="tr-fact__value">' + trMoney.format(lm) + "</span>" +
        chgBadge(lmChg, "vs " + monthLabel(lyKey)) + "</div>" +
        '<div class="tr-fact"><span class="tr-fact__label">Best month ' + end.y + "</span>" +
        '<span class="tr-fact__value">' + (bestKey ? escapeHtml(monthLabel(bestKey)) : "–") + "</span>" +
        '<span class="tr-fact__sub">' + (bestKey ? trMoney.format(bestVal) : "") + "</span></div>" +
        "</div>" +
        "</div>"
      );
    }).join("") +
    "</div>"
  );
}

function endLabel(text) {
  return text.length > 26 ? text.slice(0, 25) + "…" : text;
}

function chartSvg(data, width) {
  var height = 400;
  var m = { top: 20, right: tr.compare ? 190 : 92, bottom: 44, left: 64 };
  var w = width - m.left - m.right;
  var h = height - m.top - m.bottom;
  var series = currentSeries();
  var max = 0;
  data.forEach(function (b) {
    series.forEach(function (s) {
      max = Math.max(max, b[s.key]);
    });
  });
  var top = niceMax(max * 1.05);
  var n = data.length;
  function x(i) {
    return m.left + (n <= 1 ? w / 2 : (i / (n - 1)) * w);
  }
  function y(v) {
    return m.top + h - (v / top) * h;
  }

  var parts = [];
  for (var g = 0; g <= 4; g++) {
    var gv = (top / 4) * g;
    var gy = y(gv);
    parts.push('<line class="tr-grid" x1="' + m.left + '" x2="' + (m.left + w) + '" y1="' + gy + '" y2="' + gy + '"/>');
    parts.push('<text class="tr-axis" x="' + (m.left - 10) + '" y="' + (gy + 4) + '" text-anchor="end">' + compactMoney(gv) + "</text>");
  }

  var every = tr.view === "month" ? 1 : Math.ceil(n / 14);
  data.forEach(function (b, i) {
    var isYearStart = i > 0 && bucketYear(b.key) !== bucketYear(data[i - 1].key);
    if (isYearStart) {
      parts.push('<line class="tr-year" x1="' + x(i) + '" x2="' + x(i) + '" y1="' + m.top + '" y2="' + (m.top + h) + '"/>');
      parts.push('<text class="tr-year-label" x="' + (x(i) + 6) + '" y="' + (m.top + 12) + '">' + bucketYear(b.key) + "</text>");
    }
    if (i % every === 0) {
      var label = tr.view === "month" ? MONTHS[+b.key.slice(5, 7) - 1] : bucketLabel(b.key);
      parts.push('<text class="tr-axis" x="' + x(i) + '" y="' + (m.top + h + 18) + '" text-anchor="middle">' + label + "</text>");
      if (tr.view === "month" && (i === 0 || b.key.slice(5) === "01")) {
        parts.push('<text class="tr-axis tr-axis--year" x="' + x(i) + '" y="' + (m.top + h + 34) + '" text-anchor="middle">' + b.key.slice(0, 4) + "</text>");
      }
    }
  });
  if (data.length) {
    parts.push('<text class="tr-year-label" x="' + (m.left + 6) + '" y="' + (m.top + 12) + '">' + bucketYear(data[0].key) + "</text>");
  }
  parts.push('<line class="tr-base" x1="' + m.left + '" x2="' + (m.left + w) + '" y1="' + (m.top + h) + '" y2="' + (m.top + h) + '"/>');

  series.forEach(function (s) {
    var d = data.map(function (b, i) {
      return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(b[s.key]).toFixed(1);
    }).join(" ");
    parts.push('<path class="tr-line" d="' + d + '" stroke="' + s.color + '"' + (s.dash ? ' stroke-dasharray="7 5"' : "") + "/>");
    if (n) {
      var last = data[n - 1];
      parts.push('<circle class="tr-end" cx="' + x(n - 1) + '" cy="' + y(last[s.key]) + '" r="4" fill="' + s.color + '"/>');
    }
  });
  if (n) {
    var ends = series.map(function (s) {
      return { s: s, y: y(data[n - 1][s.key]) };
    }).sort(function (a, b) {
      return a.y - b.y;
    });
    for (var k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 16) ends[k].y = ends[k - 1].y + 16;
    ends.forEach(function (e) {
      parts.push('<text class="tr-end-label" x="' + (x(n - 1) + 10) + '" y="' + (e.y + 4) + '"' + (tr.compare ? ' fill="' + e.s.color + '"' : "") + ">" +
        escapeHtml(endLabel(e.s.label)) + "</text>");
    });
  }

  var keyIndex = {};
  data.forEach(function (b, i) {
    keyIndex[b.key] = i;
  });
  var marked = {};
  tr.marks.forEach(function (ymd) {
    var i = keyIndex[bucketKey(ymd)];
    if (i == null || marked[i]) return;
    marked[i] = true;
    var mx = x(i);
    var band = n <= 1 ? 24 : Math.max(10, Math.min(28, w / (n - 1)));
    parts.push('<rect class="tr-mark" x="' + (mx - band / 2) + '" y="' + m.top + '" width="' + band + '" height="' + h + '"/>');
    parts.push('<line class="tr-mark-line" x1="' + mx + '" x2="' + mx + '" y1="' + m.top + '" y2="' + (m.top + h) + '"/>');
    series.forEach(function (s) {
      parts.push('<circle class="tr-mark-dot" cx="' + mx + '" cy="' + y(data[i][s.key]) + '" r="5.5" fill="' + s.color + '"/>');
    });
    var flag = bucketLabel(data[i].key);
    parts.push('<text class="tr-mark-label" x="' + mx + '" y="' + (m.top + h - 6) + '" text-anchor="middle">' + escapeHtml(flag) + "</text>");
  });

  parts.push('<g class="tr-hover" id="tr-hover" style="display:none">' +
    '<line class="tr-cross" id="tr-cross" y1="' + m.top + '" y2="' + (m.top + h) + '"/>' +
    series.map(function (s) {
      return '<circle class="tr-dot" data-series="' + s.key + '" r="5" fill="' + s.color + '"/>';
    }).join("") + "</g>");
  parts.push('<rect class="tr-overlay" id="tr-overlay" x="' + m.left + '" y="' + m.top + '" width="' + w + '" height="' + h + '"/>');

  trGeom = { x: x, y: y, n: n, left: m.left, w: w, data: data, series: series };
  return '<svg class="tr-svg" viewBox="0 0 ' + width + " " + height + '" width="' + width + '" height="' + height +
    '" role="img" aria-label="Line chart of Sales and Purchases by ' + tr.view + '">' + parts.join("") + "</svg>";
}

var trGeom = null;

function renderTrend() {
  var body;
  var data = [];
  if (tr.loading) body = '<div class="t-status">Loading…</div>';
  else if (tr.error) body = '<div class="t-status is-error">' + escapeHtml(tr.error) + "</div>";
  else {
    data = buckets();
    var width = Math.max(600, (trEls.slot.clientWidth || 1200) - 48);
    body = '<div class="tr-plot" id="tr-plot">' + chartSvg(data, width) +
      '<div class="tr-tip" id="tr-tip" hidden></div></div>';
  }

  var range = tr.end ? formatDate(TR_START) + " – " + formatDate(tr.end) : "";
  var byWhat = tr.view === "month" ? "Month" : "Week";
  var chips = "";
  if (tr.compare) {
    chips += '<button type="button" class="tr-chip" data-tr-clear="compare" title="Go back to the usual Sales and Purchases lines">' +
      "Comparing " + escapeHtml(tr.compare.title) + " <span aria-hidden=\"true\">×</span><span class=\"tr-chip__sr\"> Show the usual chart</span></button>";
  }
  if (tr.marks.length) {
    chips += '<button type="button" class="tr-chip" data-tr-clear="marks" title="Remove the marked dates">' +
      tr.marks.length + " marked date" + (tr.marks.length === 1 ? "" : "s") + ' <span aria-hidden="true">×</span><span class="tr-chip__sr"> Clear marks</span></button>';
  }
  trEls.slot.innerHTML =
    (tr.loading || tr.error ? "" : statsHtml()) +
    '<article class="tr-card">' +
    '<header class="tr-head">' +
    '<div class="tr-head__text"><h2 class="tr-title">' +
    (tr.compare ? escapeHtml(tr.compare.title) + ": Sales vs Purchases by " + byWhat : "Sales vs Purchases by " + byWhat) + "</h2>" +
    '<span class="tr-range">' + escapeHtml(range) + "</span>" + (chips ? '<span class="tr-chips">' + chips + "</span>" : "") + "</div>" +
    legendHtml() +
    "</header>" +
    body +
    "</article>";

  var series = currentSeries();
  var hasData = data.some(function (b) {
    return series.some(function (s) { return b[s.key]; });
  });
  trEls.exportBtn.disabled = tr.loading || !!tr.error || !hasData;
}


function showHover(clientX) {
  if (!trGeom || !trGeom.n) return;
  var svg = trEls.slot.querySelector(".tr-svg");
  var rect = svg.getBoundingClientRect();
  var scale = rect.width / svg.viewBox.baseVal.width;
  var px = (clientX - rect.left) / scale;
  var i = trGeom.n <= 1 ? 0 : Math.round(((px - trGeom.left) / trGeom.w) * (trGeom.n - 1));
  i = Math.max(0, Math.min(trGeom.n - 1, i));
  var b = trGeom.data[i];
  var hx = trGeom.x(i);

  var g = document.getElementById("tr-hover");
  g.style.display = "";
  var cross = document.getElementById("tr-cross");
  cross.setAttribute("x1", hx);
  cross.setAttribute("x2", hx);
  g.querySelectorAll(".tr-dot").forEach(function (dot) {
    dot.setAttribute("cx", hx);
    dot.setAttribute("cy", trGeom.y(b[dot.getAttribute("data-series")]));
  });

  var tip = document.getElementById("tr-tip");
  tip.innerHTML =
    "<strong>" + escapeHtml(bucketLabel(b.key, true)) + "</strong>" +
    trGeom.series.map(function (s) {
      return '<span class="tr-tip__row"><span class="tr-legend__swatch" style="background:' + s.color + '"></span>' +
        escapeHtml(s.label) + "<b>" + trMoney.format(b[s.key]) + "</b></span>";
    }).join("");
  tip.hidden = false;
  var plot = document.getElementById("tr-plot");
  var left = hx * scale + 14;
  if (left + tip.offsetWidth > plot.clientWidth) left = hx * scale - tip.offsetWidth - 14;
  tip.style.left = left + "px";
  tip.style.top = "24px";
}

function hideHover() {
  var g = document.getElementById("tr-hover");
  if (g) g.style.display = "none";
  var tip = document.getElementById("tr-tip");
  if (tip) tip.hidden = true;
}


function exportTrend() {
  var series = currentSeries();
  var lines = [[tr.view === "month" ? "Month" : "Week of"].concat(series.map(function (s) { return s.label + " $"; })).join(",")];
  buckets().forEach(function (b) {
    lines.push([tr.view === "month" ? b.key : b.key].concat(series.map(function (s) { return Math.round(b[s.key] * 100) / 100; })).join(","));
  });
  var name = "PartnerCo-Sales-Trend_" + tr.view + "_" + new Date().toISOString().slice(0, 10) + ".csv";
  name = POSExport.save(lines, name);
  showToast("Exported " + name + ".");
}


trEls.exportBtn.addEventListener("click", exportTrend);

function setView(view) {
  if (view === tr.view) return;
  tr.view = view;
  trEls.toggle.querySelectorAll("[data-view]").forEach(function (b) {
    b.setAttribute("aria-checked", String(b.getAttribute("data-view") === tr.view));
  });
  renderTrend();
}

trEls.toggle.addEventListener("click", function (e) {
  var opt = e.target.closest("[data-view]");
  if (opt) setView(opt.getAttribute("data-view"));
});

trEls.slot.addEventListener("click", function (e) {
  var chip = e.target.closest("[data-tr-clear]");
  if (!chip) return;
  if (chip.getAttribute("data-tr-clear") === "compare") tr.compare = null;
  else tr.marks = [];
  renderTrend();
});

window.TRChart = {
  state: tr,
  buckets: buckets,
  bucketKey: bucketKey,
  bucketLabel: bucketLabel,
  setView: setView,
  setMarks: function (dates) {
    tr.marks = dates.slice();
    renderTrend();
  },
  setCompare: function (compare) {
    tr.compare = compare;
    renderTrend();
  },
  card: function () {
    return trEls.slot.querySelector(".tr-card");
  }
};

trEls.slot.addEventListener("mousemove", function (e) {
  if (e.target.id === "tr-overlay") showHover(e.clientX);
});
trEls.slot.addEventListener("mouseleave", hideHover, true);
trEls.slot.addEventListener("mouseout", function (e) {
  if (e.target.id === "tr-overlay") hideHover();
});

var trResize;
window.addEventListener("resize", function () {
  clearTimeout(trResize);
  trResize = setTimeout(renderTrend, 150);
});

var trTimer;
UPCReport.onChange(function () {
  tr.compare = null;
  clearTimeout(trTimer);
  trTimer = setTimeout(loadTrend, 250);
});

UPCReport.ready.then(loadTrend);
