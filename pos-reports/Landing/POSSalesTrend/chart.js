
var ST_FIELDS = {
  date: DATE_FIELD,
  retail: "retailDollarsSold",
  cost: "costDollarsSold",
  units: "qtySold",
  count: "upc"
};

var ST_TY_COLOR = "#1f5fc4";
var ST_LY_COLOR = "#c77700";

var ST_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
var ST_MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
var ST_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
var ST_DAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];


var stMoneyWhole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
var stMoneyCents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });

function stCompactMoney(v) {
  var a = Math.abs(v);
  var sign = v < 0 ? "-" : "";
  var trim = function (s) { return s.replace(/\.0+$/, ""); };
  if (a >= 1e9) return sign + "$" + trim((a / 1e9).toFixed(2)) + "B";
  if (a >= 1e6) return sign + "$" + trim((a / 1e6).toFixed(a >= 1e8 ? 0 : 1)) + "M";
  if (a >= 1e3) return sign + "$" + trim((a / 1e3).toFixed(a >= 1e5 ? 0 : 1)) + "K";
  return sign + "$" + a.toFixed(0);
}

function stCompactCount(v) {
  var a = Math.abs(v);
  if (a >= 1e6) return (v / 1e6).toFixed(1) + "M";
  if (a >= 1e4) return (v / 1e3).toFixed(0) + "K";
  if (a >= 1e3) return (v / 1e3).toFixed(1) + "K";
  return Math.round(v).toLocaleString("en-US");
}

function stWhole(v) {
  return Math.round(v).toLocaleString("en-US");
}

function stCents(v) {
  return (v < 0 ? "-$" : "$") + Math.abs(v).toFixed(2);
}

function stPct(v) {
  return (v >= 0 ? "+" : "−") + Math.abs(v * 100).toFixed(1) + "%";
}


var ST_METRICS = {
  retail: {
    label: "Retail $", title: "POS Retail $", group: "Sales", sum: true,
    of: function (t) { return t.retail; }, axis: stCompactMoney, exact: function (v) { return stMoneyWhole.format(v); },
    what: "Retail dollars sold at the register."
  },
  units: {
    label: "Units", title: "Units Sold", group: "Sales", sum: true, needsUnits: true,
    of: function (t) { return t.units; }, axis: stCompactCount, exact: stWhole,
    what: "How many units were sold."
  },
  tx: {
    label: "Transaction Count", title: "Transaction Count", group: "Sales", sum: true,
    of: function (t) { return t.n; }, axis: stCompactCount, exact: stWhole,
    what: "How many POS transaction lines were recorded."
  },
  cost: {
    label: "COGS $", title: "COGS $", group: "Profit", sum: true,
    of: function (t) { return t.cost; }, axis: stCompactMoney, exact: function (v) { return stMoneyWhole.format(v); },
    what: "Cost of goods sold: what the items sold cost."
  },
  margin: {
    label: "Margin $", title: "Margin $", group: "Profit", sum: true,
    of: function (t) { return t.retail - t.cost; }, axis: stCompactMoney, exact: function (v) { return stMoneyWhole.format(v); },
    what: "Retail $ minus COGS $: what was kept after the cost of the items."
  },
  avgRetail: {
    label: "Avg Retail Trend", title: "Avg Retail per Unit", group: "Per unit", needsUnits: true,
    of: function (t) { return t.units ? t.retail / t.units : null; }, axis: stCents, exact: stCents,
    what: "Retail $ ÷ units sold: the average price paid per unit.",
    formula: "Avg Retail = Retail $ (" + ST_FIELDS.retail + ") ÷ Units (" + ST_FIELDS.units + ")"
  },
  avgCost: {
    label: "Avg Cost Trend", title: "Avg Cost per Unit", group: "Per unit", needsUnits: true,
    of: function (t) { return t.units ? t.cost / t.units : null; }, axis: stCents, exact: stCents,
    what: "COGS $ ÷ units sold: the average cost per unit.",
    formula: "Avg Cost = COGS $ (" + ST_FIELDS.cost + ") ÷ Units (" + ST_FIELDS.units + ")"
  }
};
var ST_METRIC_ORDER = ["retail", "units", "tx", "cost", "margin", "avgRetail", "avgCost"];
var ST_DEFAULT_METRIC = "retail";


var st = {
  metric: ST_DEFAULT_METRIC,
  loading: true,
  error: null,
  range: null,
  ty: null,
  ly: undefined,
  lyRange: null,
  hover: -1,
  marks: []
};

var stEls = {
  slot: document.getElementById("table-slot"),
  exportBtn: document.getElementById("export-csv")
};


function stParts(ymd) {
  var p = ymd.split("-");
  return { y: +p[0], m: +p[1], d: +p[2] };
}

function stWeekday(ymd) {
  return new Date(ymd + "T00:00:00Z").getUTCDay();
}

function stDaysInMonth(y, m) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function stShiftYear(ymd, by) {
  var p = stParts(ymd);
  var y = p.y + by;
  var d = Math.min(p.d, stDaysInMonth(y, p.m));
  return y + "-" + String(p.m).padStart(2, "0") + "-" + String(d).padStart(2, "0");
}

function stLyOf(ymd) {
  return st.range && st.range.week ? addDaysYmd(ymd, -364) : stShiftYear(ymd, -1);
}

function stTyOf(lyYmd) {
  return st.range && st.range.week ? addDaysYmd(lyYmd, 364) : stShiftYear(lyYmd, 1);
}

function stShort(ymd, withYear) {
  var p = stParts(ymd);
  return ST_MONTHS[p.m - 1] + " " + p.d + (withYear ? ", " + p.y : "");
}

function stSpan(a, b) {
  if (a === b) return stShort(a, true);
  return stShort(a, a.slice(0, 4) !== b.slice(0, 4)) + " – " + stShort(b, true);
}

function stDayName(ymd) {
  return ST_DAYS[stWeekday(ymd)] + ", " + stShort(ymd, true);
}

function stYears(from, to) {
  var a = from.slice(0, 4);
  var b = to.slice(0, 4);
  return a === b ? a : a + "–" + b.slice(2);
}


function stQuote(v) {
  return "'" + String(v).replace(/'/g, "\\'") + "'";
}

function stEnc(list) {
  return list.map(encodeURIComponent).join(",");
}

function stFilterParam(from, to, filters) {
  var parts = [ST_FIELDS.date + " >= " + stQuote(from), ST_FIELDS.date + " <= " + stQuote(to)];
  Object.keys(filters).forEach(function (field) {
    var vals = filters[field];
    if (vals.length > 1) parts.push(field + " in " + JSON.stringify(vals.map(String)));
    else if (vals.length) parts.push(field + " = " + stQuote(vals[0]));
  });
  return "&filter=" + encodeURIComponent(parts.join(", "));
}

function stNum(v) {
  var n = Number(v);
  return isFinite(n) ? n : 0;
}

function stAgg(r, agg, field) {
  if (r[agg + "(" + field + ")"] != null) return stNum(r[agg + "(" + field + ")"]);
  return stNum(r[field]);
}

function stDateOf(r) {
  var v = r[ST_FIELDS.date];
  if (v == null) {
    for (var k in r) if (/date|day/i.test(k)) { v = r[k]; break; }
  }
  if (v == null || v === "") return null;
  var m = String(v).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + "-" + m[2].padStart(2, "0") + "-" + m[3].padStart(2, "0");
  var d = new Date(v);
  return isNaN(d.getTime()) ? null : toYmd(d);
}

var stInRejected = false;

function stMultiField(filters) {
  return Object.keys(filters).filter(function (f) {
    return filters[f].length > 1;
  })[0];
}

function stQueryDays(kind, from, to, filters) {
  var multi = stMultiField(filters);
  if (!multi) return stQueryOnce(kind, from, to, filters);
  if (stInRejected) return stSplit(kind, from, to, filters, multi);
  return stQueryOnce(kind, from, to, filters).catch(function (err) {
    if (err && err.status >= 400 && err.status < 500) stInRejected = true;
    return stSplit(kind, from, to, filters, multi);
  });
}

function stSplit(kind, from, to, filters, multi) {
  return Promise.all(filters[multi].map(function (v) {
    var f = {};
    Object.keys(filters).forEach(function (k) {
      f[k] = k === multi ? [v] : filters[k];
    });
    return stQueryDays(kind, from, to, f);
  })).then(function (parts) {
    var out = {};
    parts.forEach(function (rows) {
      rows.forEach(function (r) {
        var o = out[r.day] || (out[r.day] = { day: r.day, retail: 0, cost: 0, n: 0, units: 0 });
        o.retail += r.retail;
        o.cost += r.cost;
        o.n += r.n;
        o.units += r.units;
      });
    });
    return Object.keys(out).map(function (k) {
      return out[k];
    });
  });
}

function stQueryOnce(kind, from, to, filters) {
  var F = ST_FIELDS;
  var grain = "&dategrain=" + encodeURIComponent(F.date + " by day");
  var url = kind === "units"
    ? "/data/v1/" + DATASET + "?fields=" + stEnc([F.date, F.units]) + grain + "&sum=" + encodeURIComponent(F.units)
    : "/data/v1/" + DATASET + "?fields=" + stEnc([F.date, F.count, F.retail, F.cost]) + grain +
      "&count=" + encodeURIComponent(F.count) + "&sum=" + stEnc([F.retail, F.cost]);
  url += stFilterParam(from, to, filters);
  return domo.get(url).then(function (resp) {
    return toRows(resp).map(function (r) {
      return kind === "units"
        ? { day: stDateOf(r), retail: 0, cost: 0, n: 0, units: stAgg(r, "sum", F.units) }
        : { day: stDateOf(r), retail: stAgg(r, "sum", F.retail), cost: stAgg(r, "sum", F.cost), n: stAgg(r, "count", F.count), units: 0 };
    }).filter(function (r) {
      return r.day;
    });
  }, function (err) {
    if (window.console) console.error("POS Sales Trend query failed", decodeURIComponent(url), err);
    throw err;
  });
}


function stHash(s) {
  var h = 2166136261;
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function stSampleRows(kind, from, to, filters) {
  var scale = 1;
  var sig = "";
  Object.keys(filters).forEach(function (f) {
    if (!filters[f].length) return;
    var share = filters[f].reduce(function (s, v) { return s + 0.12 + stHash(f + v) * 0.3; }, 0);
    scale *= Math.min(1, share);
    sig += f + filters[f].join("|");
  });
  var WD = [0.62, 0.93, 0.96, 0.98, 1.03, 1.14, 1.34];
  var out = [];
  for (var d = from; d <= to; d = addDaysYmd(d, 1)) {
    var p = stParts(d);
    var doy = (Date.UTC(p.y, p.m - 1, p.d) - Date.UTC(p.y, 0, 1)) / 864e5;
    var season = 1 + 0.28 * Math.sin(((doy - 80) / 365) * Math.PI * 2);
    var growth = Math.pow(1.055, p.y - 2025 + doy / 365);
    var noise = 0.82 + stHash(d + sig) * 0.36;
    var retail = 420000 * scale * WD[stWeekday(d)] * season * growth * noise;
    var price = 21 + stHash("p" + d) * 4;
    out.push(kind === "units"
      ? { day: d, retail: 0, cost: 0, n: 0, units: Math.round(retail / price) }
      : { day: d, retail: retail, cost: retail * (0.64 + stHash("c" + d) * 0.06), n: Math.round(retail / 46), units: 0 });
  }
  return Promise.resolve(out);
}

function stFetch(kind, from, to, filters) {
  return hasDomo() ? stQueryDays(kind, from, to, filters) : stSampleRows(kind, from, to, filters);
}


var stUnitsColumn = null;
function stCheckUnits() {
  if (stUnitsColumn !== null) return Promise.resolve(stUnitsColumn);
  return probeSchema().then(function (columns) {
    stUnitsColumn = columns ? columns.indexOf(ST_FIELDS.units) !== -1 : true;
    return stUnitsColumn;
  });
}

function stLoadRange(from, to, filters, mapDay) {
  return stCheckUnits().then(function (hasUnits) {
    return Promise.all([
      stFetch("sales", from, to, filters),
      hasUnits
        ? stFetch("units", from, to, filters).catch(function (err) {
            if (window.console) console.warn("POS Sales Trend: units (" + ST_FIELDS.units + ") unavailable", err);
            return null;
          })
        : Promise.resolve(null)
    ]);
  }).then(function (res) {
    var days = {};
    function put(r) {
      var key = mapDay ? mapDay(r.day) : r.day;
      var t = days[key] || (days[key] = { retail: 0, cost: 0, n: 0, units: 0 });
      t.retail += r.retail;
      t.cost += r.cost;
      t.n += r.n;
      t.units += r.units;
    }
    res[0].forEach(put);
    if (res[1]) res[1].forEach(put);
    return { days: days, unitsOk: !!res[1], any: res[0].length > 0 };
  });
}

function stFilters(s) {
  return s.filters;
}

var stToken = 0;
function stLoad() {
  var token = ++stToken;
  var s = UPCReport.getState();
  st.loading = true;
  st.error = null;
  st.ly = undefined;
  st.hover = -1;
  stRender();
  UPCReport.periodRange()
    .then(function (r) {
      if (!r) throw new Error("Pick a Time Frame to draw the chart.");
      st.range = { from: r.from, to: r.to, week: !!r.week };
      st.lyRange = { from: stLyOf(r.from), to: stLyOf(r.to) };
      var jobs = [stLoadRange(r.from, r.to, stFilters(s))];
      if (s.compareLy) jobs.push(stLoadRange(st.lyRange.from, st.lyRange.to, stFilters(s), stTyOf).catch(function () { return null; }));
      return Promise.all(jobs);
    })
    .then(function (res) {
      if (token !== stToken) return;
      st.ty = res[0];
      if (res.length > 1) st.ly = res[1];
      st.loading = false;
      stRender();
    })
    .catch(function (err) {
      if (token !== stToken) return;
      st.loading = false;
      st.error = "Couldn’t load the chart: " + (err && err.message && !err.status ? err.message : errorText(err));
      stRender();
    });
}

function stLoadLy() {
  if (st.ly !== undefined || !st.range || st.loading) return;
  var token = stToken;
  st.ly = "loading";
  stRender();
  stLoadRange(st.lyRange.from, st.lyRange.to, stFilters(UPCReport.getState()), stTyOf).then(function (ly) {
    if (token !== stToken) return;
    st.ly = ly;
    stRender();
  }, function (err) {
    if (token !== stToken) return;
    if (window.console) console.error("POS Sales Trend: last year failed", err);
    st.ly = null;
    stRender();
  });
}


function stView() {
  return UPCReport.getState().view;
}

function stLyOn() {
  return UPCReport.getState().compareLy;
}

function stLyReady() {
  return !!(stLyOn() && st.ly && st.ly !== "loading" && st.ly.any && (!ST_METRICS[st.metric].needsUnits || st.ly.unitsOk));
}

function stBucketKey(ymd, view) {
  if (view === "week") return weekStartYmd(ymd);
  if (view === "month") return ymd.slice(0, 7);
  return ymd;
}

function stBuckets() {
  if (!st.range || !st.ty) return [];
  var view = stView();
  var m = ST_METRICS[st.metric];
  var withLy = stLyReady();
  var out = [];
  var cur = null;
  for (var d = st.range.from; d <= st.range.to; d = addDaysYmd(d, 1)) {
    var key = stBucketKey(d, view);
    if (!cur || cur.key !== key) {
      var p = stParts(d);
      cur = {
        key: key, from: d, to: d, days: 0,
        full: view === "week" ? 7 : view === "month" ? stDaysInMonth(p.y, p.m) : 1,
        t: { retail: 0, cost: 0, n: 0, units: 0 },
        l: { retail: 0, cost: 0, n: 0, units: 0 }
      };
      out.push(cur);
    }
    cur.to = d;
    cur.days++;
    stAdd(cur.t, st.ty.days[d]);
    if (withLy) stAdd(cur.l, st.ly.days[d]);
  }
  out.forEach(function (b) {
    b.partial = b.days < b.full;
    b.ty = m.of(b.t);
    b.ly = withLy ? m.of(b.l) : null;
  });
  return out;
}

function stAdd(t, x) {
  if (!x) return;
  t.retail += x.retail;
  t.cost += x.cost;
  t.n += x.n;
  t.units += x.units;
}

function stTotals(list, side) {
  var t = { retail: 0, cost: 0, n: 0, units: 0 };
  list.forEach(function (b) {
    stAdd(t, b[side]);
  });
  return t;
}


var ST_UNIT = { day: "day", week: "week", month: "month" };

function stAxisLabel(b, view) {
  if (view === "month") return ST_MONTHS[stParts(b.key + "-01").m - 1];
  return stShort(b.from);
}

function stName(b, view) {
  if (view === "day") return stDayName(b.key);
  if (view === "week") return "Week of " + stShort(b.key, true);
  var p = stParts(b.key + "-01");
  return ST_MONTHS_LONG[p.m - 1] + " " + p.y;
}

function stNameShort(b, view) {
  if (view === "day") return ST_DAYS[stWeekday(b.key)] + ", " + stShort(b.key);
  if (view === "week") return "the week of " + stShort(b.key);
  return ST_MONTHS_LONG[stParts(b.key + "-01").m - 1];
}


function stStats(data, view) {
  var m = ST_METRICS[st.metric];
  var unit = ST_UNIT[view];
  var vals = data.filter(function (b) {
    return b.ty != null;
  });
  var whole = vals.filter(function (b) {
    return !b.partial;
  });
  var pool = whole.length >= 2 ? whole : vals;
  var avg = pool.length ? pool.reduce(function (s, b) { return s + b.ty; }, 0) / pool.length : 0;
  var best = null;
  var low = null;
  pool.forEach(function (b) {
    if (!best || b.ty > best.ty) best = b;
    if (!low || b.ty < low.ty) low = b;
  });
  var tot = stTotals(data, "t");
  var out = { m: m, unit: unit, avg: avg, best: best, low: low, total: m.of(tot), pool: pool, partial: vals.length !== whole.length };
  if (stLyReady()) {
    var lyTot = stTotals(data, "l");
    out.lyTotal = m.of(lyTot);
    var both = vals.filter(function (b) { return b.ly != null; });
    out.beat = both.filter(function (b) { return b.ty > b.ly; }).length;
    out.compared = both.length;
  }
  return out;
}

function stInsights(data, view, s) {
  var m = s.m;
  var unit = s.unit;
  var items = [];
  var fmt = m.exact;
  var perUnit = !m.sum;

  var pool = s.pool;
  if (pool.length >= 4) {
    var half = Math.floor(pool.length / 2);
    var avgOf = function (list) { return list.reduce(function (a, b) { return a + b.ty; }, 0) / list.length; };
    var first = avgOf(pool.slice(0, half));
    var second = avgOf(pool.slice(pool.length - half));
    var chg = first ? (second - first) / Math.abs(first) : 0;
    var flat = Math.abs(chg) < 0.02;
    items.push({
      icon: flat ? "flat" : chg > 0 ? "up" : "down",
      tone: flat ? "" : chg > 0 ? "is-up" : "is-down",
      head: flat ? "Holding steady" : chg > 0 ? "Trending up" : "Trending down",
      text: flat
        ? "The second half of this period averaged about the same " + m.title + " per " + unit + " as the first half (" + stPct(chg) + ")."
        : "The second half of this period averaged <b>" + Math.abs(chg * 100).toFixed(1) + "% " + (chg > 0 ? "more" : "less") + "</b> " +
          m.title + " per " + unit + " than the first half (" + fmt(second) + " vs " + fmt(first) + ")."
    });
  }

  if (s.best && s.low && s.best !== s.low) {
    var up = s.avg ? (s.best.ty - s.avg) / Math.abs(s.avg) : 0;
    var dn = s.avg ? (s.avg - s.low.ty) / Math.abs(s.avg) : 0;
    items.push({
      icon: "star",
      head: "Best " + unit,
      text: "<b>" + escapeHtml(stNameShort(s.best, view)) + "</b> at " + fmt(s.best.ty) +
        (s.avg ? ", " + Math.round(up * 100) + "% above a typical " + unit + "." : ".") +
        " Slowest: <b>" + escapeHtml(stNameShort(s.low, view)) + "</b> at " + fmt(s.low.ty) +
        (s.avg ? " (" + Math.round(dn * 100) + "% below)." : ".")
    });
  }

  if (view === "day" && data.length >= 14) {
    var sums = [0, 0, 0, 0, 0, 0, 0];
    var counts = [0, 0, 0, 0, 0, 0, 0];
    data.forEach(function (b) {
      if (b.ty == null) return;
      var w = stWeekday(b.key);
      sums[w] += b.ty;
      counts[w]++;
    });
    var avgs = sums.map(function (x, i) { return counts[i] ? x / counts[i] : null; });
    var hi = -1;
    var lo = -1;
    avgs.forEach(function (v, i) {
      if (v == null) return;
      if (hi < 0 || v > avgs[hi]) hi = i;
      if (lo < 0 || v < avgs[lo]) lo = i;
    });
    if (hi >= 0 && lo >= 0 && hi !== lo) {
      items.push({
        icon: "calendar",
        head: "Weekly rhythm",
        text: "<b>" + ST_DAYS_LONG[hi] + "s</b> are usually the strongest day (" + fmt(avgs[hi]) + " on average); <b>" +
          ST_DAYS_LONG[lo] + "s</b> the slowest (" + fmt(avgs[lo]) + ")."
      });
    }
  }

  if (s.lyTotal != null && s.total != null) {
    var diff = s.total - s.lyTotal;
    var g = s.lyTotal ? diff / Math.abs(s.lyTotal) : null;
    var same = g != null && Math.abs(g) < 0.005;
    items.push({
      icon: "compare",
      tone: same || g == null ? "" : g > 0 ? "is-up" : "is-down",
      head: "Versus last year",
      text: (perUnit
        ? "Over the whole period, " + m.title + " is <b>" + fmt(s.total) + "</b> vs " + fmt(s.lyTotal) + " last year"
        : "This period is <b>" + (g == null ? "new" : same ? "even" : (g > 0 ? "up " : "down ") + stPct(g).replace(/^[+−]/, "")) + "</b>" +
          " (" + (diff >= 0 ? "+" : "−") + fmt(Math.abs(diff)) + ") vs the same dates last year") +
        (s.compared ? ". This year came out ahead on <b>" + s.beat + " of " + s.compared + "</b> " + unit + "s." : ".")
    });
  }

  var notes = [];
  if (s.partial) {
    notes.push("The first or last " + unit + " is <b>partial</b> (only the days inside the Time Frame), so it's a hollow dot on a dotted link and is left out of best, slowest and typical.");
  }
  if (m.formula) notes.push(escapeHtml(m.formula) + ", worked out for each " + unit + ".");
  if (st.metric === "margin" && data.some(function (b) { return b.ty < 0; })) {
    notes.push("Margin $ dips below $0 on some " + unit + "s: COGS was higher than retail sales then (often returns or markdowns).");
  }
  return { items: items, notes: notes };
}


function stIcon(name) {
  var paths = {
    up: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    down: '<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
    flat: '<path d="M3 12h18"/><path d="M15 6l6 6-6 6"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    compare: '<path d="M5 20V10"/><path d="M12 20V4"/><path d="M19 20v-7"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.5h.01"/>'
  };
  return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (paths[name] || paths.info) + "</svg>";
}

function stChip(g) {
  if (g == null || !isFinite(g)) return "";
  var cls = Math.abs(g) < 0.0005 ? "" : g > 0 ? " is-up" : " is-down";
  return '<span class="st-chip' + cls + '">' + (g > 0.0005 ? "▲ " : g < -0.0005 ? "▼ " : "") + stPct(g).replace(/^[+−]/, "") + "</span>";
}

function stKpis(data, view, s) {
  var m = s.m;
  var unit = s.unit;
  var lyLine = "";
  if (s.lyTotal != null && s.total != null) {
    var g = s.lyTotal ? (s.total - s.lyTotal) / Math.abs(s.lyTotal) : null;
    lyLine = '<span class="st-kpi__sub">' + stChip(g) + " vs last year (" + escapeHtml(m.exact(s.lyTotal)) + ")</span>";
  } else if (stLyOn() && st.ly === "loading") {
    lyLine = '<span class="st-kpi__sub">Loading last year…</span>';
  } else {
    lyLine = '<span class="st-kpi__sub">' + escapeHtml(stSpan(st.range.from, st.range.to)) + "</span>";
  }
  var tiles = [
    {
      label: m.sum ? "Total " + m.title : m.title + " (whole period)",
      value: s.total == null ? "–" : m.exact(s.total),
      sub: lyLine,
      lead: true
    },
    {
      label: "Typical " + unit,
      value: s.pool.length ? m.exact(s.avg) : "–",
      sub: '<span class="st-kpi__sub">Average of ' + s.pool.length + " " + (s.partial ? "whole " : "") + unit + (s.pool.length === 1 ? "" : "s") + "</span>"
    },
    {
      label: "Best " + unit,
      value: s.best ? m.exact(s.best.ty) : "–",
      sub: '<span class="st-kpi__sub">' + (s.best ? escapeHtml(stName(s.best, view)) : "") + "</span>",
      tone: "is-best"
    },
    {
      label: "Slowest " + unit,
      value: s.low ? m.exact(s.low.ty) : "–",
      sub: '<span class="st-kpi__sub">' + (s.low ? escapeHtml(stName(s.low, view)) : "") + "</span>",
      tone: "is-low"
    }
  ];
  return '<div class="st-kpis">' + tiles.map(function (t) {
    return '<div class="st-kpi' + (t.lead ? " is-lead" : "") + (t.tone ? " " + t.tone : "") + '">' +
      '<span class="st-kpi__label">' + escapeHtml(t.label) + "</span>" +
      '<span class="st-kpi__value">' + escapeHtml(t.value) + "</span>" + t.sub + "</div>";
  }).join("") + "</div>";
}

function stMetricPicker() {
  var unitsOff = st.ty && !st.ty.unitsOk && !st.loading;
  var group = "";
  var html = '<div class="st-metrics" role="radiogroup" aria-labelledby="st-metric-label">' +
    '<span class="st-metrics__title" id="st-metric-label">Metric</span>';
  ST_METRIC_ORDER.forEach(function (k) {
    var m = ST_METRICS[k];
    if (m.group !== group) {
      group = m.group;
      html += '<span class="st-metrics__group" aria-hidden="true">' + escapeHtml(group) + "</span>";
    }
    var off = m.needsUnits && unitsOff;
    html += '<button type="button" class="st-metric" role="radio" data-metric="' + k + '" aria-checked="' + (st.metric === k) + '"' +
      (off ? ' disabled title="Units sold (' + escapeHtml(ST_FIELDS.units) + ') couldn’t be read, so this isn’t available."' :
        m.formula ? ' title="' + escapeHtml(m.formula) + '"' : "") + ">" + escapeHtml(m.label) + "</button>";
  });
  html += '<p class="st-metrics__what">' + escapeHtml(ST_METRICS[st.metric].what) + "</p></div>";
  return html;
}

function stLegend(view) {
  var r = st.range;
  var html = '<div class="st-legend" role="list" aria-label="Legend">' +
    '<span class="st-legend__item" role="listitem"><span class="st-legend__swatch" style="background:' + ST_TY_COLOR + '"></span>' +
    "<strong>This year</strong><span class=\"st-legend__note\">" + escapeHtml(stYears(r.from, r.to)) + "</span></span>";
  if (stLyOn()) {
    var lyNote = st.ly === "loading" ? "loading…" : st.ly === null ? "couldn’t load" : st.ly && !st.ly.any ? "no sales" :
      stLyReady() ? stYears(st.lyRange.from, st.lyRange.to) : "not available";
    html += '<span class="st-legend__item' + (stLyReady() ? "" : " is-off") + '" role="listitem">' +
      '<span class="st-legend__swatch is-dashed" style="border-top-color:' + ST_LY_COLOR + '"></span>' +
      "<strong>Last year</strong><span class=\"st-legend__note\">" + escapeHtml(lyNote) + "</span></span>";
  }
  return html + "</div>";
}

function stNiceMax(v) {
  if (v <= 0) return 1;
  var p = Math.pow(10, Math.floor(Math.log10(v)));
  var steps = [1, 2, 2.5, 5, 10];
  for (var i = 0; i < steps.length; i++) if (steps[i] * p >= v) return steps[i] * p;
  return 10 * p;
}

var stGeom = null;

function stChartSvg(data, view, width) {
  var phone = window.POSView && POSView.isPhone();
  var height = phone ? 300 : 420;
  var mg = phone ? { top: 18, right: 16, bottom: 40, left: 54 } : { top: 22, right: 92, bottom: 48, left: 76 };
  var w = width - mg.left - mg.right;
  var h = height - mg.top - mg.bottom;
  var m = ST_METRICS[st.metric];
  var withLy = stLyReady();
  var vals = [];
  data.forEach(function (b) {
    if (b.ty != null) vals.push(b.ty);
    if (withLy && b.ly != null) vals.push(b.ly);
  });
  var hiV = Math.max.apply(null, vals.concat([0]));
  var loV = Math.min.apply(null, vals.concat([0]));
  var step = stNiceMax(((hiV - Math.min(0, loV)) * 1.06) / 4);
  var bottom = loV < 0 ? -Math.ceil((-loV * 1.06) / step) * step : 0;
  var top = Math.max(step, Math.ceil((hiV * 1.06) / step) * step);
  if (!m.sum && vals.length) {
    hiV = Math.max.apply(null, vals);
    loV = Math.min.apply(null, vals);
    var span = hiV - loV || hiV * 0.1 || 1;
    step = stNiceMax(span / 4);
    bottom = Math.max(0, Math.floor((loV - span * 0.25) / step) * step);
    top = Math.ceil((hiV + span * 0.15) / step) * step;
  }
  var ticks = Math.max(1, Math.round((top - bottom) / step));
  var n = data.length;
  function x(i) {
    return mg.left + (n <= 1 ? w / 2 : (i / (n - 1)) * w);
  }
  function y(v) {
    return mg.top + h - ((v - bottom) / (top - bottom || 1)) * h;
  }

  var parts = [];
  parts.push('<defs><linearGradient id="st-area" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0%" stop-color="' + ST_TY_COLOR + '" stop-opacity="0.20"/>' +
    '<stop offset="100%" stop-color="' + ST_TY_COLOR + '" stop-opacity="0"/></linearGradient></defs>');

  for (var g = 0; g <= ticks; g++) {
    var gv = bottom + step * g;
    var gy = y(gv);
    parts.push('<line class="st-grid" x1="' + mg.left + '" x2="' + (mg.left + w) + '" y1="' + gy + '" y2="' + gy + '"/>');
    parts.push('<text class="st-axis" x="' + (mg.left - 10) + '" y="' + (gy + 4) + '" text-anchor="end">' + escapeHtml(m.axis(gv)) + "</text>");
  }
  if (bottom < 0) parts.push('<line class="st-zero" x1="' + mg.left + '" x2="' + (mg.left + w) + '" y1="' + y(0) + '" y2="' + y(0) + '"/>');

  var markIdx = {};
  st.marks.forEach(function (ymd) {
    data.forEach(function (b, i) {
      if (ymd >= b.from && ymd <= b.to) markIdx[i] = true;
    });
  });
  Object.keys(markIdx).forEach(function (k) {
    var i = +k;
    var band = n <= 1 ? 28 : Math.max(10, Math.min(36, w / (n - 1)));
    parts.push('<rect class="st-mark" x="' + (x(i) - band / 2) + '" y="' + mg.top + '" width="' + band + '" height="' + h + '" rx="6"/>');
  });

  var every = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(w / (phone ? 56 : 70)))));
  data.forEach(function (b, i) {
    var yr = b.from.slice(0, 4);
    if (i > 0 && yr !== data[i - 1].from.slice(0, 4)) {
      var yx = (x(i) + x(i - 1)) / 2;
      parts.push('<line class="st-year" x1="' + yx + '" x2="' + yx + '" y1="' + mg.top + '" y2="' + (mg.top + h) + '"/>');
      parts.push('<text class="st-year-label" x="' + (yx + 6) + '" y="' + (mg.top + 12) + '">' + yr + "</text>");
    }
    if (i % every === 0 || (i === n - 1 && n - 1 - (Math.floor((n - 1) / every) * every) >= every / 2)) {
      parts.push('<text class="st-axis" x="' + x(i) + '" y="' + (mg.top + h + 20) + '" text-anchor="middle">' + escapeHtml(stAxisLabel(b, view)) + "</text>");
      if (view === "month" && (i === 0 || b.key.slice(5) === "01")) {
        parts.push('<text class="st-axis st-axis--year" x="' + x(i) + '" y="' + (mg.top + h + 36) + '" text-anchor="middle">' + b.key.slice(0, 4) + "</text>");
      }
    }
  });
  parts.push('<line class="st-base" x1="' + mg.left + '" x2="' + (mg.left + w) + '" y1="' + (mg.top + h) + '" y2="' + (mg.top + h) + '"/>');

  function path(key) {
    var d = "";
    var pen = false;
    data.forEach(function (b, i) {
      if (b[key] == null || b.partial) {
        pen = false;
        return;
      }
      d += (pen ? "L" : "M") + x(i).toFixed(1) + " " + y(b[key]).toFixed(1);
      pen = true;
    });
    return d;
  }
  function partialLinks(key) {
    var d = "";
    for (var i = 1; i < n; i++) {
      var a = data[i - 1];
      var b = data[i];
      if ((a.partial || b.partial) && a[key] != null && b[key] != null) {
        d += "M" + x(i - 1).toFixed(1) + " " + y(a[key]).toFixed(1) + "L" + x(i).toFixed(1) + " " + y(b[key]).toFixed(1);
      }
    }
    return d;
  }
  var tyPath = path("ty");
  var whole = [];
  data.forEach(function (b, i) {
    if (!b.partial) whole.push(i);
  });
  var contiguous = whole.length > 1 && whole[whole.length - 1] - whole[0] === whole.length - 1;
  if (tyPath && m.sum && contiguous && whole.every(function (i) { return data[i].ty != null; })) {
    var base = y(Math.max(0, bottom));
    parts.push('<path class="st-area" d="' + tyPath + "L" + x(whole[whole.length - 1]).toFixed(1) + " " + base + "L" + x(whole[0]).toFixed(1) + " " + base +
      'Z" fill="url(#st-area)"/>');
  }
  if (withLy) {
    parts.push('<path class="st-line st-line--partial" d="' + partialLinks("ly") + '" stroke="' + ST_LY_COLOR + '"/>');
    parts.push('<path class="st-line st-line--ly" d="' + path("ly") + '" stroke="' + ST_LY_COLOR + '"/>');
  }
  parts.push('<path class="st-line st-line--partial" d="' + partialLinks("ty") + '" stroke="' + ST_TY_COLOR + '"/>');
  parts.push('<path class="st-line st-line--ty" d="' + tyPath + '" stroke="' + ST_TY_COLOR + '"/>');

  var showDots = n <= (phone ? 31 : 62);
  data.forEach(function (b, i) {
    if (b.ty == null) return;
    if (showDots || b.partial || markIdx[i]) {
      parts.push('<circle class="st-dot' + (b.partial ? " is-partial" : "") + (markIdx[i] ? " is-marked" : "") + '" cx="' + x(i) + '" cy="' + y(b.ty) +
        '" r="' + (n > 40 ? 3.5 : 4.5) + '" style="--c:' + ST_TY_COLOR + '"/>');
    }
  });

  if (!phone && n) {
    var ends = [];
    var lastTy = null;
    var lastLy = null;
    for (var k = n - 1; k >= 0; k--) {
      if (lastTy === null && data[k].ty != null) lastTy = k;
      if (lastLy === null && withLy && data[k].ly != null) lastLy = k;
    }
    if (lastTy !== null) ends.push({ text: "This year", y: y(data[lastTy].ty), x: x(lastTy) });
    if (lastLy !== null) ends.push({ text: "Last year", y: y(data[lastLy].ly), x: x(lastLy) });
    ends.sort(function (a, b) { return a.y - b.y; });
    for (var e = 1; e < ends.length; e++) if (ends[e].y - ends[e - 1].y < 16) ends[e].y = ends[e - 1].y + 16;
    ends.forEach(function (lab) {
      parts.push('<text class="st-end-label" x="' + (lab.x + 10) + '" y="' + (lab.y + 4) + '">' + lab.text + "</text>");
    });
  }

  parts.push('<g class="st-hover" id="st-hover" style="display:none">' +
    '<line class="st-cross" id="st-cross" y1="' + mg.top + '" y2="' + (mg.top + h) + '"/>' +
    (withLy ? '<circle class="st-ring" id="st-ring-ly" r="6" stroke="' + ST_LY_COLOR + '"/>' : "") +
    '<circle class="st-ring" id="st-ring-ty" r="6.5" stroke="' + ST_TY_COLOR + '"/></g>');
  parts.push('<rect class="st-overlay" id="st-overlay" x="' + (mg.left - 12) + '" y="' + mg.top + '" width="' + (w + 24) + '" height="' + h + '"/>');

  stGeom = { x: x, y: y, n: n, left: mg.left, w: w, top: mg.top, data: data, view: view };
  return '<svg class="st-svg" viewBox="0 0 ' + width + " " + height + '" width="' + width + '" height="' + height +
    '" role="img" aria-label="' + escapeHtml(m.title + " by " + ST_UNIT[view] + (withLy ? ", this year and last year" : "")) + '">' +
    parts.join("") + "</svg>";
}

function stTitle(view) {
  return ST_METRICS[st.metric].title + " by " + { day: "Day", week: "Week", month: "Month" }[view];
}

function stHowTo(view, withLy, dots) {
  var unit = ST_UNIT[view];
  return "Each " + (dots ? "dot" : "point on the line") + " is one " + unit + "’s " + (ST_METRICS[st.metric].sum ? "total" : "figure") +
    (view === "week" ? " (Sunday–Saturday)" : "") + ". " +
    (withLy ? "The dashed line is the same dates last year: where the solid line is higher, this year is ahead. " : "") +
    "Point at the chart for exact numbers.";
}

function stRender() {
  var slot = stEls.slot;
  var view = stView();
  if (st.loading || st.error || !st.range || !st.ty) {
    slot.innerHTML =
      '<article class="st-card"><header class="st-head"><div class="st-head__text"><h2 class="st-title">' +
      escapeHtml(stTitle(view)) + "</h2></div></header>" +
      '<div class="t-status' + (st.error ? " is-error" : "") + '">' + escapeHtml(st.error || "Loading…") + "</div></article>";
    stEls.exportBtn.disabled = true;
    stGeom = null;
    return;
  }
  if (stLyOn() && st.ly === undefined) stLoadLy();

  var m = ST_METRICS[st.metric];
  var data = stBuckets();
  var noUnits = m.needsUnits && !st.ty.unitsOk;
  var hasData = !noUnits && data.some(function (b) { return b.ty; });
  var withLy = stLyReady();
  var range = stSpan(st.range.from, st.range.to);
  var p = UPCReport.getState().period;

  var body;
  var s = null;
  if (noUnits) {
    body = '<div class="t-status">Units sold (' + escapeHtml(ST_FIELDS.units) + ") couldn’t be read, so " + escapeHtml(m.title) + " can’t be drawn. Pick another metric.</div>";
  } else if (!hasData) {
    body = '<div class="t-status">No ' + escapeHtml(m.title) + " for these filters in this Time Frame. Try All in one of the filters or a longer Time Frame.</div>";
  } else {
    s = stStats(data, view);
    var width = Math.max(300, (slot.clientWidth || 1200) - (window.POSView && POSView.isPhone() ? 28 : 284));
    body = '<div class="st-plot" id="st-plot" tabindex="0" aria-describedby="st-howto">' + stChartSvg(data, view, width) +
      '<div class="st-tip" id="st-tip" hidden></div></div>';
  }

  var lyNote = "";
  if (stLyOn()) {
    if (st.ly === "loading") lyNote = "Loading last year…";
    else if (st.ly === null) lyNote = "Last year couldn’t be loaded.";
    else if (st.ly && !st.ly.any) lyNote = "No sales last year (" + stSpan(st.lyRange.from, st.lyRange.to) + ") for these filters.";
    else if (st.ly && m.needsUnits && !st.ly.unitsOk) lyNote = "Last year’s units couldn’t be read.";
    else if (withLy) lyNote = "Last year: " + stSpan(st.lyRange.from, st.lyRange.to) + (st.range.week ? " (same weekdays)" : " (same dates)");
  }

  var chips = st.marks.length
    ? '<button type="button" class="st-tagchip" data-st-clear="marks" title="Remove the marked dates">' + st.marks.length +
      " marked date" + (st.marks.length === 1 ? "" : "s") + ' <span aria-hidden="true">×</span></button>'
    : "";

  var insights = s ? stInsights(data, view, s) : null;
  slot.innerHTML =
    (insights && (insights.items.length || insights.notes.length) ? stInsightsHtml(insights) : "") +
    (s ? stKpis(data, view, s) : "") +
    '<article class="st-card">' +
    '<header class="st-head"><div class="st-head__text"><h2 class="st-title">' + escapeHtml(stTitle(view)) + "</h2>" +
    '<span class="st-range">' + escapeHtml(range) + (p ? " · " + escapeHtml(p.label) : "") + (lyNote ? " · " + escapeHtml(lyNote) : "") + "</span>" +
    (chips ? '<span class="st-tagchips">' + chips + "</span>" : "") + "</div>" + stLegend(view) + "</header>" +
    '<div class="st-body"><div class="st-main">' + body +
    (s ? '<p class="st-howto" id="st-howto">' + stIcon("info") + "<span>" + escapeHtml(stHowTo(view, withLy, data.length <= (window.POSView && POSView.isPhone() ? 31 : 62))) + "</span></p>" : "") +
    "</div>" + stMetricPicker() + "</div>" +
    "</article>";

  stEls.exportBtn.disabled = !hasData;
}

function stInsightsHtml(ins) {
  return '<section class="st-insights" aria-label="What the chart shows">' +
    '<h3 class="st-insights__title">What the chart is telling you</h3>' +
    '<ol class="st-insights__list">' + ins.items.map(function (it) {
      return '<li class="st-insight ' + (it.tone || "") + '"><span class="st-insight__icon">' + stIcon(it.icon) + "</span>" +
        '<div><strong class="st-insight__head">' + escapeHtml(it.head) + "</strong><p>" + it.text + "</p></div></li>";
    }).join("") + "</ol>" +
    (ins.notes.length ? '<ul class="st-notes">' + ins.notes.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>" : "") +
    "</section>";
}


function stShowHover(i) {
  if (!stGeom || !stGeom.n) return;
  i = Math.max(0, Math.min(stGeom.n - 1, i));
  st.hover = i;
  var b = stGeom.data[i];
  var view = stGeom.view;
  var m = ST_METRICS[st.metric];
  var svg = stEls.slot.querySelector(".st-svg");
  var plot = document.getElementById("st-plot");
  if (!svg || !plot) return;
  var scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
  var hx = stGeom.x(i);

  document.getElementById("st-hover").style.display = "";
  var cross = document.getElementById("st-cross");
  cross.setAttribute("x1", hx);
  cross.setAttribute("x2", hx);
  var ringTy = document.getElementById("st-ring-ty");
  ringTy.style.display = b.ty == null ? "none" : "";
  if (b.ty != null) {
    ringTy.setAttribute("cx", hx);
    ringTy.setAttribute("cy", stGeom.y(b.ty));
  }
  var ringLy = document.getElementById("st-ring-ly");
  if (ringLy) {
    ringLy.style.display = b.ly == null ? "none" : "";
    if (b.ly != null) {
      ringLy.setAttribute("cx", hx);
      ringLy.setAttribute("cy", stGeom.y(b.ly));
    }
  }

  var rows = "";
  var unit = ST_UNIT[view];
  if (b.ly != null) {
    var g = b.ly ? (b.ty - b.ly) / Math.abs(b.ly) : null;
    rows += '<span class="st-tip__row"><span class="st-legend__swatch is-dashed" style="border-top-color:' + ST_LY_COLOR + '"></span>Last year<b>' +
      escapeHtml(b.ly == null ? "–" : m.exact(b.ly)) + "</b></span>";
    rows += '<span class="st-tip__sub">' + escapeHtml(view === "day" ? stDayName(stLyOf(b.key)) : stSpan(stLyOf(b.from), stLyOf(b.to))) + "</span>";
    if (b.ty != null) {
      rows += '<span class="st-tip__row st-tip__row--chg">vs last year<b>' + (b.ty - b.ly >= 0 ? "+" : "−") + escapeHtml(m.exact(Math.abs(b.ty - b.ly))) + " " + stChip(g) + "</b></span>";
    }
  }
  var prev = i > 0 ? stGeom.data[i - 1] : null;
  if (prev && prev.ty != null && b.ty != null) {
    var pg = prev.ty ? (b.ty - prev.ty) / Math.abs(prev.ty) : null;
    rows += '<span class="st-tip__row st-tip__row--chg">vs previous ' + unit + "<b>" + (b.ty - prev.ty >= 0 ? "+" : "−") + escapeHtml(m.exact(Math.abs(b.ty - prev.ty))) + " " + stChip(pg) + "</b></span>";
  }

  var tip = document.getElementById("st-tip");
  tip.innerHTML =
    "<strong>" + escapeHtml(stName(b, view)) + "</strong>" +
    (view !== "day" ? '<span class="st-tip__sub">' + escapeHtml(stSpan(b.from, b.to)) + (b.partial ? " · partial " + unit + " (" + b.days + " of " + b.full + " days)" : "") + "</span>" : "") +
    '<span class="st-tip__row st-tip__row--main"><span class="st-legend__swatch" style="background:' + ST_TY_COLOR + '"></span>' + escapeHtml(m.title) +
    "<b>" + escapeHtml(b.ty == null ? "–" : m.exact(b.ty)) + "</b></span>" + rows;
  tip.hidden = false;
  var left = hx * scale + 16;
  if (left + tip.offsetWidth > plot.clientWidth - 4) left = hx * scale - tip.offsetWidth - 16;
  tip.style.left = Math.max(4, left) + "px";
  tip.style.top = Math.max(6, stGeom.top * scale) + "px";
}

function stHideHover() {
  st.hover = -1;
  var g = document.getElementById("st-hover");
  if (g) g.style.display = "none";
  var tip = document.getElementById("st-tip");
  if (tip) tip.hidden = true;
}

function stIndexAt(clientX) {
  var svg = stEls.slot.querySelector(".st-svg");
  if (!svg || !stGeom) return -1;
  var rect = svg.getBoundingClientRect();
  var px = (clientX - rect.left) / (rect.width / svg.viewBox.baseVal.width);
  return stGeom.n <= 1 ? 0 : Math.round(((px - stGeom.left) / stGeom.w) * (stGeom.n - 1));
}


function stCsvCell(v) {
  if (v == null) return "";
  var s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function stExport() {
  var view = stView();
  var data = stBuckets();
  var withLy = stLyReady();
  var keys = ST_METRIC_ORDER.filter(function (k) {
    return !ST_METRICS[k].needsUnits || st.ty.unitsOk;
  });
  var head = [view === "day" ? "Date" : view === "week" ? "Week of" : "Month", "From", "To", "Days"];
  keys.forEach(function (k) {
    head.push(ST_METRICS[k].title + " This Year");
    if (withLy) head.push(ST_METRICS[k].title + " Last Year", ST_METRICS[k].title + " % Change");
  });
  var lines = [head.map(stCsvCell).join(",")];
  data.forEach(function (b) {
    var row = [view === "month" ? b.key : b.key, b.from, b.to, b.days];
    keys.forEach(function (k) {
      var m = ST_METRICS[k];
      var t = m.of(b.t);
      row.push(t == null ? "" : Math.round(t * 100) / 100);
      if (withLy) {
        var l = m.of(b.l);
        row.push(l == null ? "" : Math.round(l * 100) / 100);
        row.push(t == null || !l ? "" : Math.round(((t - l) / Math.abs(l)) * 10000) / 100);
      }
    });
    lines.push(row.map(stCsvCell).join(","));
  });
  var name = "POS-Sales-Trend_" + { day: "Daily", week: "Weekly", month: "Monthly" }[view] + "_" + new Date().toISOString().slice(0, 10) + ".csv";
  name = POSExport.save(lines, name);
  showToast("Exported " + data.length + " " + ST_UNIT[view] + (data.length === 1 ? "" : "s") + " to " + name + (withLy ? " (% change as a number, e.g. 12.5)." : "."));
}

window.posExportFilters = function () {
  return [{ label: "Metric on the chart", value: ST_METRICS[st.metric].title }];
};


stEls.exportBtn.addEventListener("click", stExport);

function stSetMetric(k) {
  if (!ST_METRICS[k] || k === st.metric) return;
  st.metric = k;
  stRender();
  renderFilters();
}

stEls.slot.addEventListener("click", function (e) {
  var btn = e.target.closest("[data-metric]");
  if (btn && !btn.disabled) {
    stSetMetric(btn.getAttribute("data-metric"));
    return;
  }
  if (e.target.closest("[data-st-clear]")) {
    st.marks = [];
    stRender();
  }
});

stEls.slot.addEventListener("mousemove", function (e) {
  if (e.target.id === "st-overlay") stShowHover(stIndexAt(e.clientX));
});
stEls.slot.addEventListener("mouseout", function (e) {
  if (e.target.id === "st-overlay" && !(e.relatedTarget && e.relatedTarget.id === "st-tip")) stHideHover();
});
stEls.slot.addEventListener("touchstart", function (e) {
  if (e.target.id === "st-overlay" && e.touches[0]) stShowHover(stIndexAt(e.touches[0].clientX));
}, { passive: true });

stEls.slot.addEventListener("keydown", function (e) {
  if (e.target.id !== "st-plot" || !stGeom) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault();
    var i = st.hover < 0 ? (e.key === "ArrowRight" ? 0 : stGeom.n - 1) : st.hover + (e.key === "ArrowRight" ? 1 : -1);
    stShowHover(i);
  } else if (e.key === "Escape") stHideHover();
});
stEls.slot.addEventListener("focusout", function (e) {
  if (e.target.id === "st-plot") stHideHover();
});

var stResize;
window.addEventListener("resize", function () {
  clearTimeout(stResize);
  stResize = setTimeout(stRender, 150);
});

var stTimer;
UPCReport.onChange(function (s, reason) {
  if (reason === "view" || reason === "compare") {
    stHideHover();
    stRender();
    return;
  }
  clearTimeout(stTimer);
  stTimer = setTimeout(stLoad, 30);
});

window.STChart = {
  state: st,
  metrics: ST_METRICS,
  buckets: stBuckets,
  setMetric: stSetMetric,
  setMarks: function (dates) {
    st.marks = dates.slice();
    stRender();
  },
  isChanged: function () {
    return st.metric !== ST_DEFAULT_METRIC || st.marks.length > 0;
  },
  reset: function () {
    st.metric = ST_DEFAULT_METRIC;
    st.marks = [];
  },
  card: function () {
    return stEls.slot.querySelector(".st-card");
  }
};

UPCReport.ready.then(stLoad);
