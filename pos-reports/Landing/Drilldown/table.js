
var DT_FIELDS = {
  memberNumber: "memberNumber",
  memberName: "memberName",
  sales: "retailDollarsSold",
  cogs: "costDollarsSold",
  units: "qtySold",
  date: DATE_FIELD
};

var DT_ALL_LEVELS = [
  {
    key: "member",
    label: "Member",
    plural: ["member", "members"],
    dims: [],
    drill: "memberNumber",
    link: "memberName",
    hint: "Click a Member Name",
    chip: function (r) {
      return "Member: " + blankText(r.memberName);
    }
  },
  {
    key: "store",
    label: "Store",
    plural: ["store", "stores"],
    dims: [
      { key: "storeNumber", label: "Store\nNumber", width: 90 },
      { key: "storeName", label: "Store\nName", width: 230, max: true }
    ],
    drill: "storeNumber",
    hint: "Click a Store Number",
    chip: function (r) {
      var num = blankText(r.storeNumber);
      var name = r.storeName ? String(r.storeName) : "";
      if (!name) return "Store #" + num;
      return name.indexOf(num) !== -1 ? "Store: " + name : "Store #" + num + " – " + name;
    }
  },
  {
    key: "businessUnit",
    label: "Business Unit",
    plural: ["business unit", "business units"],
    dims: [{ key: "businessUnit", label: "Business\nUnit", width: 210 }],
    drill: "businessUnit",
    hint: "Click a Business Unit",
    chip: function (r) {
      return "Business Unit: " + blankText(r.businessUnit);
    }
  },
  {
    key: "class",
    label: "Class",
    plural: ["class", "classes"],
    dims: [{ key: "class", label: "Class", width: 210 }],
    drill: "class",
    hint: "Click a Class",
    chip: function (r) {
      return "Class: " + blankText(r["class"]);
    }
  },
  {
    key: "subclass",
    label: "SubClass",
    plural: ["subclass", "subclasses"],
    dims: [{ key: "subclass", label: "SubClass", width: 210 }],
    drill: "subclass",
    hint: "Click a SubClass",
    chip: function (r) {
      return "SubClass: " + blankText(r.subclass);
    }
  },
  {
    key: "supplierName",
    label: "Supplier",
    extra: true,
    plural: ["supplier", "suppliers"],
    dims: [{ key: "supplierName", label: "Supplier\nName", width: 220 }],
    drill: "supplierName",
    hint: "Click a Supplier Name",
    chip: function (r) {
      return "Supplier: " + blankText(r.supplierName);
    }
  },
  {
    key: "brand",
    label: "Brand",
    extra: true,
    plural: ["brand", "brands"],
    dims: [{ key: "brand", label: "Brand\nName", width: 200 }],
    drill: "brand",
    hint: "Click a Brand Name",
    chip: function (r) {
      return "Brand: " + blankText(r.brand);
    }
  },
  {
    key: "items",
    label: "Items",
    plural: ["item", "items"],
    cents: true,
    hint: "Lowest level: item detail",
    dims: [
      { key: "upc", label: "UPC", width: 130 },
      { key: "itemDescription", label: "Item\nDescription", width: 260 },
      { key: "brand", label: "Brand\nName", width: 160 },
      { key: "supplierName", label: "Supplier\nName", width: 200 }
    ]
  }
];

var DT_MEMBER_COL = { key: "memberName", label: "Member\nName", width: 170 };


var DT_LAST_LEVEL = "items";

function dtLevelDef(key) {
  return DT_ALL_LEVELS.filter(function (l) {
    return l.key === key;
  })[0];
}

function dtDefaultOrder() {
  return DT_ALL_LEVELS.filter(function (l) {
    return l.key !== DT_LAST_LEVEL && !l.extra;
  }).map(function (l) {
    return l.key;
  });
}

function dtExtraKeys() {
  return DT_ALL_LEVELS.filter(function (l) {
    return l.extra;
  }).map(function (l) {
    return l.key;
  });
}

function dtOrderKey() {
  var user = window.domo && domo.env && domo.env.userId ? domo.env.userId : "local";
  return "posreports.drillOrder." + user;
}

function dtSavedOrder() {
  try {
    var saved = JSON.parse(localStorage.getItem(dtOrderKey()) || "null");
    if (Array.isArray(saved)) {
      var seen = {};
      var ok = saved.filter(function (k) {
        var good = typeof k === "string" && k !== DT_LAST_LEVEL && dtLevelDef(k) && !seen[k];
        seen[k] = true;
        return good;
      });
      if (ok.length) return ok;
    }
  } catch (e) {
  }
  return dtDefaultOrder();
}

function dtLevelsFor(order) {
  return order.map(dtLevelDef).concat(dtLevelDef(DT_LAST_LEVEL));
}

var DT_LEVELS = dtLevelsFor(dtSavedOrder());

function dtLevelIndex(key) {
  for (var i = 0; i < DT_LEVELS.length; i++) if (DT_LEVELS[i].key === key) return i;
  return -1;
}

var DT_METRICS = [
  { key: "sales", label: "Sales $", head: "Sales $", fmt: "money" },
  { key: "cogs", label: "COGS $", head: "COGS $", fmt: "money" },
  { key: "margin", label: "Margin $", head: "Margin $", fmt: "money" },
  { key: "marginPct", label: "Margin %", head: "Margin %", fmt: "pct" },
  { key: "units", label: "Units Sold", head: "Units\nSold", fmt: "int" },
  { key: "avgRetail", label: "Avg Retail", head: "Avg\nRetail", fmt: "cents" },
  { key: "avgCost", label: "Avg Cost", head: "Avg\nCost", fmt: "cents" }
];
var DT_METRIC_WIDTH = 112;

var dt = {
  level: 0,
  path: [],
  rows: [],
  totals: null,
  compare: false,
  sortKey: "memberName",
  sortDir: "asc",
  loading: true,
  error: null,
  lyRange: null,
  lyProblem: null
};

var dtEls = {
  slot: document.getElementById("table-slot"),
  exportBtn: document.getElementById("export-csv")
};

function blankText(v) {
  return v == null || v === "" ? "(blank)" : String(v);
}


function q(name) {
  return "`" + String(name).replace(/`/g, "``") + "`";
}

function lit(value) {
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return "'" + String(value).replace(/'/g, "''") + "'";
}

function lastYearYmd(ymd) {
  var p = ymd.split("-");
  var y = +p[0] - 1, m = +p[1], d = +p[2];
  var last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return y + "-" + p[1] + "-" + (d > last ? String(last) : p[2]);
}

function lastYearRange(from, to, week) {
  if (week) return { from: addDaysYmd(from.slice(0, 10), -364), to: addDaysYmd(to.slice(0, 10), -364) };
  return { from: lastYearYmd(from), to: lastYearYmd(to) };
}

function nextDayYmd(ymd) {
  var p = ymd.split("-");
  return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + 1)).toISOString().slice(0, 10);
}

function dateBetween(from, to) {
  return q(DT_FIELDS.date) + " >= " + lit(from) + " AND " + q(DT_FIELDS.date) + " < " + lit(nextDayYmd(to));
}

function periodCondition(p) {
  if (!p) return null;
  if (p.range) return dateBetween(p.from, p.to);
  return q(p.field) + " = " + lit(p.value);
}

function baseConditions(s, path) {
  var parts = [];
  Object.keys(s.filters).forEach(function (field) {
    var vals = s.filters[field];
    if (vals.length) parts.push(q(field) + " IN (" + vals.map(lit).join(", ") + ")");
  });
  if (s.compFilter) parts.push(q(s.compFilter.field) + " = " + lit(s.compFilter.value));
  path.forEach(function (e) {
    parts.push(e.value == null || e.value === "" ? "(" + q(e.field) + " IS NULL OR " + q(e.field) + " = '')" : q(e.field) + " = " + lit(e.value));
    if (e.memberNumber != null) parts.push(q(DT_FIELDS.memberNumber) + " = " + lit(e.memberNumber));
  });
  return parts;
}

var DT_ALL_MEMBERS = "All Members";

function dtMemberName(r) {
  var name = r.memberName || "";
  return window.POSMemberNames ? POSMemberNames.short(name, r.memberNumber) || "" : name;
}

function combinesMembers(s, levelIndex, path) {
  var key = DT_LEVELS[levelIndex].key;
  if (key === "member" || key === "store") return false;
  if ((s.filters[DT_FIELDS.memberName] || []).length) return false;
  return !path.some(function (e) {
    return e.field === "memberNumber" || e.memberNumber != null;
  });
}

function levelSql(level, conditions, combined) {
  var cols = combined ? [] : [q(DT_FIELDS.memberNumber) + " AS memberNumber", "MAX(" + q(DT_FIELDS.memberName) + ") AS memberName"];
  var group = combined ? [] : [q(DT_FIELDS.memberNumber)];
  level.dims.forEach(function (d) {
    if (d.max) cols.push("MAX(" + q(d.key) + ") AS " + q(d.key));
    else {
      cols.push(q(d.key) + " AS " + q(d.key));
      group.push(q(d.key));
    }
  });
  cols.push(
    "SUM(" + q(DT_FIELDS.sales) + ") AS sales",
    "SUM(" + q(DT_FIELDS.cogs) + ") AS cogs",
    "SUM(" + q(DT_FIELDS.units) + ") AS units"
  );
  return (
    "SELECT " + cols.join(", ") + " FROM " + q(DATASET) +
    (conditions.length ? " WHERE " + conditions.join(" AND ") : "") +
    " GROUP BY " + group.join(", ")
  );
}

function runQuery(sql) {
  return domo.post("/sql/v1/" + DATASET, sql, { contentType: "text/plain" }).then(toRows, function (err) {
    if (window.console) console.error("POS Drilldown query failed", sql, err);
    throw err;
  });
}


var DT_SAMPLE_MEMBERS = [["100101", "Member A"], ["100104", "Member D"], ["100123", "Member W"]];
var DT_SAMPLE_VALUES = {
  businessUnit: ["Farm & Ranch", "Hardware", "Lawn & Garden", "Apparel", "Sporting Goods"],
  "class": ["Power Tools", "Hand Tools", "Fasteners", "Paint"],
  subclass: ["Cordless Drills", "Circular Saws", "Sanders", "Wrenches"],
  supplierName: ["Acme Tool Supply", "Midwest Hardware Distributors"],
  brand: ["PowerMax", "SandPro", "GripTight"]
};
var DT_SAMPLE_ITEMS = [
  ["036800410379", "18V Cordless Drill", "PowerMax", "Acme Tool Supply"],
  ["036800410386", "7-1/4\" Circular Saw", "PowerMax", "Acme Tool Supply"],
  ["071649201234", "Random Orbital Sander", "SandPro", "Midwest Hardware Distributors"],
  ["071649205678", "Adjustable Wrench Set", "GripTight", "Midwest Hardware Distributors"]
];

function sampleLevelRows(level, seed) {
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  var scale = Math.pow(0.6, activePath().length);
  var rows = [];
  var members = UPCReport.getState().filters.memberName || [];
  DT_SAMPLE_MEMBERS.forEach(function (m, mi) {
    if (members.length && members.indexOf(m[1]) === -1) return;
    var pinned = activePath().filter(function (e) {
      return e.memberNumber != null;
    })[0];
    if (pinned && pinned.memberNumber !== m[0]) return;
    var keys;
    if (level.key === "member") keys = [{}];
    else if (level.key === "store") keys = [0, 1, 2, 3].map(function (i) { return { storeNumber: String(10 + mi * 20 + i * 3), storeName: "#" + (10 + mi * 20 + i * 3) + " " + m[1].toUpperCase() + " SAMPLE " + (i + 1) }; });
    else if (level.key === "items") keys = DT_SAMPLE_ITEMS.map(function (it) { return { upc: it[0], itemDescription: it[1], brand: it[2], supplierName: it[3] }; });
    else keys = DT_SAMPLE_VALUES[level.key].map(function (v) { var o = {}; o[level.key] = v; return o; });
    keys.forEach(function (k) {
      var units = Math.round((200 + rand() * 1800) * scale);
      var sales = units * (12 + rand() * 40);
      var row = { memberNumber: m[0], memberName: m[1], sales: sales, cogs: sales * (0.55 + rand() * 0.2), units: units };
      Object.keys(k).forEach(function (f) {
        row[f] = k[f];
      });
      rows.push(row);
    });
  });
  return rows;
}


function toNum(v) {
  var n = Number(v);
  return isFinite(n) ? n : 0;
}

function activePath() {
  return dt.path.filter(function (e) {
    return e.level < dt.level;
  });
}

function rowKey(level, r, combined) {
  return [combined ? "" : r.memberNumber].concat(level.dims.filter(function (d) {
    return !d.max;
  }).map(function (d) {
    return r[d.key];
  })).join("\u0001");
}

function metricsOf(sales, cogs, units) {
  return {
    sales: sales,
    cogs: cogs,
    margin: sales - cogs,
    marginPct: sales ? (sales - cogs) / sales : null,
    units: units,
    avgRetail: units ? sales / units : null,
    avgCost: units ? cogs / units : null
  };
}

function levelRequests(s, levelIndex, path) {
  var level = DT_LEVELS[levelIndex];
  var combined = combinesMembers(s, levelIndex, path);
  var base = baseConditions(s, path);
  var tyCond = periodCondition(s.period);
  var ty = runQuery(levelSql(level, tyCond ? base.concat(tyCond) : base, combined));
  var ly = !s.compareLy
    ? Promise.resolve(null)
    : UPCReport.periodRange()
        .then(function (r) {
          var range = r ? lastYearRange(r.from, r.to, r.week) : null;
          if (!range) return { rows: null, range: null, problem: "Pick a Time Frame to compare with last year." };
          return runQuery(levelSql(level, base.concat(dateBetween(range.from, range.to)), combined)).then(function (rows) {
            return { rows: rows, range: range };
          });
        })
        .catch(function (err) {
          return { rows: null, range: null, problem: "Couldn’t load last year (" + errorText(err) + ")." };
        });
  return { ty: ty, ly: ly };
}

var DT_SQL_CAP = 1000000;

var dtToken = 0;
function loadDrillTable() {
  var token = ++dtToken;
  var s = UPCReport.getState();
  var level = DT_LEVELS[dt.level];
  dt.loading = true;
  dt.error = null;
  dt.lyProblem = null;
  renderDrillTable();

  var thisYear, lastYear;
  if (!hasDomo()) {
    thisYear = Promise.resolve(sampleLevelRows(level, 11 + dt.level * 7 + activePath().length));
    lastYear = Promise.resolve(s.compareLy ? { rows: sampleLevelRows(level, 29 + dt.level * 7 + activePath().length), range: null } : null);
  } else {
    var req = levelRequests(s, dt.level, activePath());
    thisYear = req.ty;
    lastYear = req.ly;
  }

  Promise.all([thisYear, lastYear])
    .then(function (res) {
      if (token !== dtToken) return;
      var ly = res[1];
      if ((res[0] || []).length >= DT_SQL_CAP || (ly && ly.rows && ly.rows.length >= DT_SQL_CAP)) {
        throw new Error("more than " + dtInt.format(DT_SQL_CAP) + " " + level.plural[1] + " match. Pick a member, business unit or shorter Time Frame to narrow it");
      }
      dt.lyRange = ly ? ly.range : null;
      dt.lyProblem = ly ? ly.problem || null : null;
      buildRows(level, res[0], s.compareLy && ly ? ly.rows : null, s.compareLy, combinesMembers(s, dt.level, activePath()));
      dt.loading = false;
      renderDrillTable();
      allMembersWarm(token);
    })
    .catch(function (err) {
      if (token !== dtToken) return;
      dt.loading = false;
      dt.error = "Couldn’t load the table: " + errorText(err);
      renderDrillTable();
    });
}

function buildRows(level, tyRows, lyRows, compare, combined) {
  dt.compare = compare;
  dt.combined = combined;
  var byKey = {};
  var order = [];
  function add(r, side) {
    var k = rowKey(level, r, combined);
    if (!byKey[k]) {
      var label = combined
        ? { memberNumber: "", memberName: DT_ALL_MEMBERS }
        : { memberNumber: String(r.memberNumber == null ? "" : r.memberNumber), memberName: dtMemberName(r) };
      level.dims.forEach(function (d) {
        label[d.key] = r[d.key] == null ? "" : r[d.key];
      });
      byKey[k] = { label: label, ty: [0, 0, 0], ly: [0, 0, 0] };
      order.push(k);
    }
    var acc = byKey[k][side];
    acc[0] += toNum(r.sales);
    acc[1] += toNum(r.cogs);
    acc[2] += toNum(r.units);
  }
  (tyRows || []).forEach(function (r) {
    add(r, "ty");
  });
  (lyRows || []).forEach(function (r) {
    add(r, "ly");
  });

  var sumTy = [0, 0, 0];
  var sumLy = [0, 0, 0];
  dt.rows = order.map(function (k) {
    var e = byKey[k];
    for (var i = 0; i < 3; i++) {
      sumTy[i] += e.ty[i];
      sumLy[i] += e.ly[i];
    }
    return rowValues(e.label, e.ty, compare && lyRows ? e.ly : null);
  });
  dt.totals = rowValues({ memberName: "Total" }, sumTy, compare && lyRows ? sumLy : null);
}

function rowValues(label, ty, ly) {
  var r = {};
  Object.keys(label).forEach(function (k) {
    r[k] = label[k];
  });
  var a = metricsOf(ty[0], ty[1], ty[2]);
  DT_METRICS.forEach(function (m) {
    r[m.key] = a[m.key];
  });
  if (ly) {
    var b = metricsOf(ly[0], ly[1], ly[2]);
    DT_METRICS.forEach(function (m) {
      r[m.key + "__ly"] = b[m.key];
      r[m.key + "__d"] = a[m.key] == null || b[m.key] == null ? null : a[m.key] - b[m.key];
      if (m.fmt !== "pct") r[m.key + "__p"] = b[m.key] ? (a[m.key] - b[m.key]) / Math.abs(b[m.key]) : null;
    });
  }
  return r;
}


function labelColumns(level) {
  var lead = level === DT_LEVELS[0] && level.key !== "member" && level.dims.length;
  return (lead ? level.dims.concat([DT_MEMBER_COL]) : [DT_MEMBER_COL].concat(level.dims)).map(function (d) {
    return { key: d.key, label: d.label, width: d.width, text: true };
  });
}

function metricColumns(level) {
  var money = level.cents ? "cents" : "money";
  var cols = [];
  DT_METRICS.forEach(function (m) {
    var fmt = m.fmt === "money" ? money : m.fmt;
    if (!dt.compare) {
      cols.push({ key: m.key, label: m.head, fmt: fmt, width: DT_METRIC_WIDTH });
      return;
    }
    cols.push({ key: m.key, label: m.label + "\nThis Period", fmt: fmt, width: DT_METRIC_WIDTH });
    cols.push({ key: m.key + "__ly", label: m.label + "\nLast Year", fmt: fmt, width: DT_METRIC_WIDTH });
    cols.push({ key: m.key + "__d", label: m.label + "\nChange", fmt: m.fmt === "pct" ? "pts" : fmt, signed: true, width: DT_METRIC_WIDTH });
    if (m.fmt !== "pct") cols.push({ key: m.key + "__p", label: m.label + "\n% Change", fmt: "chg", width: DT_METRIC_WIDTH });
  });
  return cols;
}

function allColumns(level) {
  return labelColumns(level).concat(metricColumns(level));
}


var dtMoney = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
var dtCents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
var dtInt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
var DT_RENDER_MAX = 1000;
var dtCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

function fmtValue(v, col) {
  if (col.fmt === "money") return dtMoney.format(v);
  if (col.fmt === "cents") return dtCents.format(v);
  if (col.fmt === "int") return dtInt.format(v);
  if (col.fmt === "pct") return (v * 100).toFixed(1) + "%";
  if (col.fmt === "pts") return (v * 100).toFixed(1) + " pts";
  if (col.fmt === "chg") return (v * 100).toFixed(1) + "%";
  return String(v);
}

function fmtCell(v, col) {
  if (col.text) return escapeHtml(v == null ? "" : v);
  if (v == null) return '<span class="t-empty">–</span>';
  if (col.fmt === "chg" || col.signed) {
    var cls = v > 0 ? "is-up" : v < 0 ? "is-down" : "";
    return '<span class="dt-chg ' + cls + '">' + (v > 0 ? "+" : v < 0 ? "-" : "") + fmtValue(Math.abs(v), col) + "</span>";
  }
  return fmtValue(v, col);
}

function sortedRows(level) {
  var col = allColumns(level).filter(function (c) {
    return c.key === dt.sortKey;
  })[0];
  if (!col) return dt.rows.slice();
  var dir = dt.sortDir === "asc" ? 1 : -1;
  return dt.rows.slice().sort(function (a, b) {
    var x = a[dt.sortKey];
    var y = b[dt.sortKey];
    if (col.text) {
      var bx = x == null || x === "";
      var by = y == null || y === "";
      if (bx || by) return bx - by;
      return dtCollator.compare(String(x), String(y)) * dir;
    }
    if (x == null) return 1;
    if (y == null) return -1;
    return (x - y) * dir;
  });
}

function headerLabelHtml(label) {
  return escapeHtml(label).replace(/\n/g, "<br>");
}

function stepsHtml() {
  var level = DT_LEVELS[dt.level];
  var hint = level.hint
    ? '<span class="dt-hint' + (level.drill ? "" : " is-end") + '">' +
      (level.drill ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3v10.5l-2.6-2.6a1.6 1.6 0 0 0-2.3 2.3L9.5 19a5 5 0 0 0 3.5 1.5h1.5a5 5 0 0 0 5-5V11a1.5 1.5 0 0 0-3 0v-.5a1.5 1.5 0 0 0-3 0V10a1.5 1.5 0 0 0-3 0V3a1.5 1.5 0 0 0-3 0z"/></svg>' : "") +
      escapeHtml(level.hint) + "</span>"
    : "";
  return '<div class="dt-nav">' + stepsBar() + hint + "</div>";
}

function stepsBar() {
  return (
    '<nav class="dt-steps" aria-label="Drill level">' +
    DT_LEVELS.map(function (l, i) {
      return (
        (i ? '<span class="dt-steps__sep" aria-hidden="true">›</span>' : "") +
        '<button type="button" class="dt-step' + (l.extra ? " is-extra" : "") + '" data-level="' + i + '" aria-current="' + (i === dt.level ? "step" : "false") + '"' +
        (l.extra ? ' title="Extra level you added (not part of the original drill)"' : "") + ">" +
        escapeHtml(l.label) + "</button>"
      );
    }).join("") +
    "</nav>"
  );
}

function chipsHtml() {
  var path = activePath();
  if (!path.length) return "";
  return (
    '<div class="dt-chips">' +
    path.map(function (e, i) {
      return (
        '<span class="dt-chip" title="' + escapeHtml(e.chip) + '"><span class="dt-chip__text">' + escapeHtml(e.chip) + "</span>" +
        '<button type="button" class="dt-chip__x" data-unpin="' + i + '" aria-label="Remove ' + escapeHtml(e.chip) + ' and the drills after it">×</button></span>'
      );
    }).join("") +
    "</div>"
  );
}

function renderDrillTable() {
  var level = DT_LEVELS[dt.level];
  var cols = allColumns(level);
  var labels = labelColumns(level).length;
  var lefts = [];
  var left = 0;
  cols.forEach(function (c, i) {
    lefts[i] = left;
    if (i < labels) left += c.width;
  });

  function cellAttrs(c, i, tag) {
    var cls = (c.text ? "" : "is-num") + (i < labels ? " is-frozen" : "") + (i === labels - 1 ? " is-frozen-last" : "");
    var style = tag === "th" ? "width:" + c.width + "px;min-width:" + c.width + "px;" : "";
    if (i < labels) style += "left:" + lefts[i] + "px;";
    return ' class="' + cls + '"' + (style ? ' style="' + style + '"' : "");
  }

  var head = cols.map(function (c, i) {
    var sorted = dt.sortKey === c.key;
    return (
      "<th" + cellAttrs(c, i, "th") + ' aria-sort="' + (sorted ? (dt.sortDir === "asc" ? "ascending" : "descending") : "none") + '">' +
      '<button type="button" class="t-sort" data-sort="' + c.key + '">' +
      '<span class="t-sort__label">' + headerLabelHtml(c.label) + "</span>" +
      '<span class="t-sort__icon" aria-hidden="true">' + (sorted ? (dt.sortDir === "asc" ? "▲" : "▼") : "") + "</span>" +
      "</button></th>"
    );
  }).join("");

  var drillable = !!level.drill;
  var shown = [];
  function rowHtml(r, index) {
    return (
      "<tr" +
      (drillable ? ' class="dt-row" data-row="' + index + '" tabindex="0" title="Drill into this ' + escapeHtml(level.plural[0]) + '"' : "") +
      ">" +
      cols.map(function (c, i) {
        var content = fmtCell(r[c.key], c);
        if (drillable && c.key === (level.link || level.drill)) content = '<span class="dt-link">' + (content || "(blank)") + "</span>";
        else if (dt.combined && c.key === DT_MEMBER_COL.key) content = '<span class="dt-all">' + content + "</span>";
        return "<td" + cellAttrs(c, i, "td") + ">" + content + "</td>";
      }).join("") +
      "</tr>"
    );
  }

  function totalBarHtml(t) {
    var html = "";
    var allMembers = level.key === "member" && !(UPCReport.getState().filters.memberName || []).length;
    cols.forEach(function (c, i) {
      if (i === 0) html += '<th class="t-total t-total__label is-frozen' + (labels === 1 ? " is-frozen-last" : "") + '" style="left:0;">' +
        (allMembers ? "All Members" : "Grand total") + "</th>";
      else if (i === 1 && labels > 1) {
        html += '<th colspan="' + (labels - 1) + '" class="t-total t-total__counts is-frozen is-frozen-last" style="left:' + lefts[1] + 'px;">' +
          escapeHtml(dtInt.format(dt.rows.length) + " " + level.plural[dt.rows.length === 1 ? 0 : 1]) + "</th>";
      } else if (i >= labels) html += '<th class="t-total is-num">' + fmtCell(t[c.key], c) + "</th>";
    });
    return '<tr class="t-total-row">' + html + "</tr>";
  }

  var body = "";
  var totalBar = "";
  var status = "";
  if (dt.loading) status = '<div class="t-status">Loading…</div>';
  else if (dt.error) status = '<div class="t-status is-error">' + escapeHtml(dt.error) + "</div>";
  else if (!dt.rows.length) status = '<div class="t-status">No ' + escapeHtml(level.plural[1]) + " match these filters.</div>";
  else {
    shown = sortedRows(level);
    body = shown.slice(0, DT_RENDER_MAX).map(function (r, i) { return rowHtml(r, i); }).join("");
    totalBar = totalBarHtml(dt.totals);
    if (shown.length > DT_RENDER_MAX) {
      status = '<div class="t-status">Showing the first ' + dtInt.format(DT_RENDER_MAX) + " of " + dtInt.format(shown.length) + " " +
        escapeHtml(level.plural[1]) + " in the current sort. Sort a column or narrow the filters to see others; Export includes all " +
        dtInt.format(shown.length) + ".</div>";
    }
  }
  dt.shown = shown;

  var note = "";
  if (dt.lyProblem) note = '<span class="t-note is-problem">' + escapeHtml(dt.lyProblem) + "</span>";
  else if (dt.compare && dt.lyRange) {
    note = '<span class="t-note">Last year compares ' + escapeHtml(formatDate(dt.lyRange.from)) + " – " +
      escapeHtml(formatDate(dt.lyRange.to)) + "</span>";
  }

  var count = dt.loading ? "" : dtInt.format(dt.rows.length) + " " + level.plural[dt.rows.length === 1 ? 0 : 1];

  dtEls.slot.className = "table-card";
  dtEls.slot.innerHTML =
    '<div class="t-toolbar dt-toolbar"><div class="dt-toolbar__main"><div class="dt-toolbar__top">' + stepsHtml() + chipsHtml() + "</div>" +
    '<span class="dtb-slot"></span></div>' +
    '<span class="dt-toolbar__end"><span class="t-count">' + count + "</span>" + note + "</span></div>" +
    '<div class="t-wrap"><table class="t dt-table"><thead><tr>' + head + "</tr>" + totalBar + "</thead><tbody>" + body + "</tbody></table>" +
    status + "</div>";

  var slotEl = dtEls.slot.querySelector(".dtb-slot");
  if (slotEl) slotEl.replaceWith(dtb.drag && dtb.drag.ghost ? dtb.el : dtbRender());

  var headRow = dtEls.slot.querySelector(".dt-table thead tr");
  if (headRow) dtEls.slot.querySelector(".dt-table").style.setProperty("--t-head-h", headRow.offsetHeight + "px");

  dtEls.exportBtn.disabled = dt.loading || !!dt.error || !dt.rows.length;
}


function keepSortValid() {
  var level = DT_LEVELS[dt.level];
  var ok = allColumns(level).some(function (c) {
    return c.key === dt.sortKey;
  });
  if (!ok) {
    dt.sortKey = (level.dims[0] || DT_MEMBER_COL).key;
    dt.sortDir = "asc";
  }
}

function goToLevel(i) {
  if (i === dt.level) return;
  dt.level = i;
  dt.path = dt.path.filter(function (e) {
    return e.level < i;
  });
  keepSortValid();
  drillChanged();
}

function entryFor(r) {
  var level = DT_LEVELS[dt.level];
  var entry = { level: dt.level, field: level.drill, value: r[level.drill], chip: level.chip(r) };
  if (level.key === "store") entry.memberNumber = r.memberNumber;
  return entry;
}

function drillInto(r) {
  if (!DT_LEVELS[dt.level].drill) return;
  dt.path = activePath().concat(entryFor(r));
  dt.level += 1;
  keepSortValid();
  drillChanged();
}

var PREFETCH_DELAY = 250;
var prefetchTimer = 0;
var prefetched = {};

function prefetchRow(r) {
  if (!DT_LEVELS[dt.level].drill) return;
  prefetchLevel(dt.level + 1, activePath().concat(entryFor(r)));
}

function prefetchStep(i) {
  if (i === dt.level) return;
  prefetchLevel(i, dt.path.filter(function (e) {
    return e.level < i;
  }));
}

var prefetchBusy = false;

function prefetchLevel(levelIndex, path, s) {
  if (!hasDomo() || dt.loading || prefetchBusy) return;
  s = s || UPCReport.getState();
  var key = JSON.stringify([s.filters, s.compFilter, s.period, s.compareLy, levelIndex, path, dtLevelKeys()]);
  if (prefetched[key]) return;
  prefetched[key] = true;
  prefetchBusy = true;
  var req = levelRequests(s, levelIndex, path);
  var ty = req.ty.catch(function () { delete prefetched[key]; });
  var ly = Promise.resolve(req.ly).catch(function () {});
  Promise.all([ty, ly]).then(function () {
    prefetchBusy = false;
  });
}

function allMembersWarm(token) {
  var s = UPCReport.getState();
  if (!hasDomo() || !(s.filters[DT_FIELDS.memberName] || []).length) return;
  (window.POSLoad ? POSLoad.whenIdle : function (fn) { fn(); })(function () {
    if (token !== dtToken) return;
    var all = {};
    Object.keys(s).forEach(function (k) {
      all[k] = s[k];
    });
    all.filters = {};
    Object.keys(s.filters).forEach(function (f) {
      all.filters[f] = f === DT_FIELDS.memberName ? [] : s.filters[f];
    });
    prefetchLevel(dt.level, activePath(), all);
  });
}

function unpin(index) {
  var path = activePath();
  dt.path = path.slice(0, index);
  drillChanged();
}

function drillChanged() {
  renderFilters();
  loadDrillTable();
}

window.DrillTable = {
  isDrilled: function () {
    return dt.level > 0 || dt.path.length > 0;
  },
  reset: function () {
    dt.level = 0;
    dt.path = [];
    keepSortValid();
  }
};

function dtLevelKeys() {
  return DT_LEVELS.map(function (l) {
    return l.key;
  }).filter(function (k) {
    return k !== DT_LAST_LEVEL;
  });
}

var dtb = {
  el: null,
  draft: dtLevelKeys(),
  drag: null
};

function dtbSame(a, b) {
  return a.length === b.length && a.every(function (k, i) {
    return k === b[i];
  });
}

function dtbUnused() {
  return dtDefaultOrder().filter(function (k) {
    return dtb.draft.indexOf(k) === -1;
  });
}

function dtbExtrasOut() {
  return dtExtraKeys().filter(function (k) {
    return dtb.draft.indexOf(k) === -1;
  });
}

var DTB_GRIP = '<span class="dtb-chip__grip" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" /></svg></span>';
var DTB_MOVE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18" /><path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" /></svg>';
var DTB_PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></svg>';
var DTB_HIDE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18" /><path d="M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a16 16 0 0 1-2.6 3.2M6.6 6.6C4.3 8.1 3 12 3 12s4 6 9 6a8.7 8.7 0 0 0 4.4-1.2" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>';

function dtbChipHtml(key, i, on) {
  var l = dtLevelDef(key);
  var name = escapeHtml(l.label);
  return (
    '<li class="dtb-chip' + (on ? "" : " is-off") + (l.extra ? " is-extra" : "") + '" data-key="' + key + '" tabindex="0"' +
    ' title="' + (l.extra ? "Extra level, not part of the original drill. Drag to move" : "Drag to move") + '"' +
    ' aria-label="' + name + (l.extra ? " (extra level, not in the original drill)" : "") +
    (on ? ", level " + (i + 1) + ". Drag, or use arrow keys to move; Delete to leave out." : ", not used. Drag it into the drill path, or press Enter.") + '">' +
    DTB_GRIP +
    (on ? '<span class="dtb-chip__n" aria-hidden="true">' + (i + 1) + "</span>" : "") +
    '<span class="dtb-chip__label">' + name + "</span>" +
    (l.extra ? '<span class="dtb-chip__tag" aria-hidden="true">Extra</span>' : "") +
    (on
      ? '<button type="button" class="dtb-chip__btn" data-dtb="remove" tabindex="-1" title="Leave out" aria-hidden="true">×</button>'
      : '<button type="button" class="dtb-chip__btn is-add" data-dtb="add" tabindex="-1" title="Add back" aria-hidden="true">+</button>') +
    "</li>"
  );
}

function dtbRender(focusKey) {
  if (!dtb.el) {
    dtb.el = document.createElement("div");
    dtb.el.className = "dtb";
    dtb.el.setAttribute("role", "group");
    dtb.el.setAttribute("aria-label", "Your drill order");
    dtbBind(dtb.el);
    dtb.el.classList.add("is-hint");
    setTimeout(function () {
      dtb.el.classList.remove("is-hint");
    }, 2600);
  }
  var applied = dtLevelKeys();
  var dirty = !dtbSame(dtb.draft, applied);
  var unused = dtbUnused();
  var extrasOut = dtbExtrasOut();
  var canApply = dirty && dtb.draft.length > 0;
  dtb.el.classList.toggle("is-dirty", dirty);
  dtb.el.innerHTML =
    '<div class="dtb__head"><span class="dtb__title">Customize your drill order</span>' +
    '<span class="dtb__how">' + DTB_MOVE + "Drag and drop the cards to change the order</span></div>" +
    '<div class="dtb__row">' +
    '<div class="dtb__lane" data-zone="on">' +
    '<span class="dtb__cap"><span class="dtb__cap-idle">Drill path · drop cards here, in the order you want</span>' +
    '<span class="dtb__cap-drag">Drop to place it in the drill path</span></span>' +
    '<div class="dtb__lane-row">' +
    '<ol class="dtb__list">' +
    dtb.draft.map(function (k, i) {
      return dtbChipHtml(k, i, true);
    }).join("") +
    (dtb.draft.length ? "" : '<li class="dtb__lane-empty" aria-hidden="true">Drag at least one level here</li>') +
    "</ol>" +
    '<span class="dtb__end" title="Items is always the last level"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>Items</span>' +
    "</div></div>" +
    '<div class="dtb__off" data-zone="off">' +
    '<span class="dtb__cap">' + DTB_HIDE + '<span class="dtb__cap-idle">Not used · drop a card here to skip it</span>' +
    '<span class="dtb__cap-drag">Drop here to skip this level</span></span>' +
    '<ul class="dtb__offlist">' +
    unused.map(function (k, i) {
      return dtbChipHtml(k, i, false);
    }).join("") +
    (unused.length ? "" : '<li class="dtb__off-empty" aria-hidden="true">Empty</li>') +
    "</ul></div>" +
    '<div class="dtb__off dtb__extra" data-zone="off">' +
    '<span class="dtb__cap">' + DTB_PLUS + '<span class="dtb__cap-idle">Extra levels · not in the original drill · drag in to add</span>' +
    '<span class="dtb__cap-drag">Drop here to remove it</span></span>' +
    '<ul class="dtb__offlist dtb__extralist">' +
    extrasOut.map(function (k, i) {
      return dtbChipHtml(k, i, false);
    }).join("") +
    (extrasOut.length ? "" : '<li class="dtb__off-empty" aria-hidden="true">All added</li>') +
    "</ul></div>" +
    '<div class="dtb__actions">' +
    '<button type="button" class="dtb__reset" data-dtb="reset"' + (dtbSame(dtb.draft, dtDefaultOrder()) ? " disabled" : "") + ">Reset</button>" +
    '<button type="button" class="dtb__apply" data-dtb="apply"' + (canApply ? "" : " disabled") + ">Apply</button>" +
    "</div></div>";
  if (focusKey) {
    var chip = dtb.el.querySelector('.dtb-chip[data-key="' + focusKey + '"]');
    if (chip) chip.focus();
  }
  return dtb.el;
}

function dtbApply() {
  if (!dtb.draft.length || dtbSame(dtb.draft, dtLevelKeys())) return;
  DT_LEVELS = dtLevelsFor(dtb.draft);
  try {
    localStorage.setItem(dtOrderKey(), JSON.stringify(dtb.draft));
  } catch (e) {
  }
  dt.level = 0;
  dt.path = [];
  keepSortValid();
  drillChanged();
  showToast("Drill order applied: " + DT_LEVELS.map(function (l) { return l.label; }).join(" › "));
}

function dtbMove(key, delta) {
  var i = dtb.draft.indexOf(key);
  var j = i + delta;
  if (i === -1 || j < 0 || j >= dtb.draft.length) return;
  dtb.draft.splice(i, 1);
  dtb.draft.splice(j, 0, key);
  dtbRender(key);
}

function dtbRemove(key) {
  dtb.draft = dtb.draft.filter(function (k) {
    return k !== key;
  });
  dtbRender();
}

function dtbAdd(key) {
  if (dtb.draft.indexOf(key) === -1) dtb.draft.push(key);
  dtbRender(key);
}

function dtbReadDom() {
  dtb.draft = [].map.call(dtb.el.querySelectorAll(".dtb__list .dtb-chip"), function (c) {
    return c.getAttribute("data-key");
  });
}

function dtbBind(el) {
  el.addEventListener("click", function (e) {
    var b = e.target.closest("[data-dtb]");
    if (!b || b.disabled) return;
    var act = b.getAttribute("data-dtb");
    var chip = b.closest(".dtb-chip");
    if (act === "apply") dtbApply();
    else if (act === "reset") {
      dtb.draft = dtDefaultOrder();
      dtbRender();
    } else if (act === "remove" && chip) dtbRemove(chip.getAttribute("data-key"));
    else if (act === "add" && chip) dtbAdd(chip.getAttribute("data-key"));
  });

  el.addEventListener("keydown", function (e) {
    var chip = e.target.closest && e.target.closest(".dtb-chip");
    if (!chip || e.target !== chip) return;
    var key = chip.getAttribute("data-key");
    var on = !chip.classList.contains("is-off");
    if (on && (e.key === "ArrowLeft" || e.key === "ArrowUp")) dtbMove(key, -1);
    else if (on && (e.key === "ArrowRight" || e.key === "ArrowDown")) dtbMove(key, 1);
    else if (on && (e.key === "Delete" || e.key === "Backspace")) dtbRemove(key);
    else if (!on && (e.key === "Enter" || e.key === " ")) dtbAdd(key);
    else return;
    e.preventDefault();
  });

  el.addEventListener("pointerdown", function (e) {
    var chip = e.target.closest(".dtb-chip");
    if (!chip || e.target.closest("button") || (e.pointerType === "mouse" && e.button !== 0)) return;
    dtb.drag = { chip: chip, x: e.clientX, y: e.clientY, ghost: null, id: e.pointerId };
  });
}

function dtbDragStart(d) {
  var r = d.chip.getBoundingClientRect();
  var ghost = d.chip.cloneNode(true);
  ghost.className += " is-ghost";
  ghost.removeAttribute("tabindex");
  ghost.style.left = r.left + "px";
  ghost.style.top = r.top + "px";
  ghost.style.width = r.width + "px";
  document.body.appendChild(ghost);
  d.ghost = ghost;
  d.chip.classList.add("is-placeholder");
  document.documentElement.classList.add("dtb-dragging");
}

function dtbDragOver(d, x, y) {
  var hit = document.elementFromPoint(x, y);
  var zone = hit && dtb.el.contains(hit) ? hit.closest("[data-zone]") : null;
  [].forEach.call(dtb.el.querySelectorAll("[data-zone]"), function (z) {
    z.classList.toggle("is-over", z === zone);
  });
  if (!zone) return;
  var list = zone.querySelector(zone.getAttribute("data-zone") === "off" ? ".dtb__offlist" : ".dtb__list");
  var empty = list.querySelector(".dtb__off-empty, .dtb__lane-empty");
  if (empty) empty.remove();
  if (zone.getAttribute("data-zone") === "off") {
    if (d.chip.parentNode !== list) list.appendChild(d.chip);
    return;
  }
  var over = hit.closest(".dtb-chip");
  if (over && over !== d.chip && over.parentNode === list) {
    var r = over.getBoundingClientRect();
    list.insertBefore(d.chip, x < r.left + r.width / 2 ? over : over.nextSibling);
  } else if (!over && d.chip.parentNode !== list) {
    list.appendChild(d.chip);
  }
  dtbRenumber();
}

function dtbRenumber() {
  [].forEach.call(dtb.el.querySelectorAll(".dtb__list .dtb-chip"), function (c, i) {
    var n = c.querySelector(".dtb-chip__n");
    if (n) n.textContent = i + 1;
  });
}

document.addEventListener("pointermove", function (e) {
  var d = dtb.drag;
  if (!d || e.pointerId !== d.id) return;
  if (!d.ghost) {
    if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) < 5) return;
    dtbDragStart(d);
  }
  e.preventDefault();
  d.ghost.style.transform = "translate(" + (e.clientX - d.x) + "px," + (e.clientY - d.y) + "px) rotate(-2deg)";
  dtbDragOver(d, e.clientX, e.clientY);
});

function dtbDragEnd(e) {
  var d = dtb.drag;
  if (!d || e.pointerId !== d.id) return;
  dtb.drag = null;
  if (!d.ghost) return;
  d.ghost.remove();
  document.documentElement.classList.remove("dtb-dragging");
  dtbReadDom();
  dtbRender(d.chip.getAttribute("data-key"));
}
document.addEventListener("pointerup", dtbDragEnd);
document.addEventListener("pointercancel", dtbDragEnd);


window.posExportFilters = function () {
  var out = [
    { label: "Drill order", value: DT_LEVELS.map(function (l) { return l.label; }).join(" > ") },
    { label: "Drill level", value: DT_LEVELS[dt.level].label }
  ];
  activePath().forEach(function (e) {
    out.push({ label: "Drilled into", value: e.chip });
  });
  return out;
};

function dtCsvCell(v) {
  if (v == null) return "";
  var s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function exportDrillCsv() {
  var level = DT_LEVELS[dt.level];
  var cols = allColumns(level);
  var lines = [cols.map(function (c) { return dtCsvCell(c.label.replace(/\n/g, " ")); }).join(",")];
  sortedRows(level).concat([dt.totals]).forEach(function (r) {
    lines.push(cols.map(function (c) {
      var v = r[c.key];
      if (c.text) return dtCsvCell(v);
      if (v == null) return "";
      return String(c.fmt === "pct" || c.fmt === "pts" || c.fmt === "chg" ? Math.round(v * 10000) / 100 : Math.round(v * 100) / 100);
    }).join(","));
  });
  var name = "Drilldown-Report_" + level.label.replace(/[^a-z0-9]+/gi, "-") + "_" + new Date().toISOString().slice(0, 10) + ".csv";
  name = POSExport.save(lines, name);
  showToast("Exported " + dt.rows.length + " " + level.plural[dt.rows.length === 1 ? 0 : 1] + " to " + name + " (percentages as numbers, e.g. 12.5).");
}


dtEls.exportBtn.addEventListener("click", exportDrillCsv);

dtEls.slot.addEventListener("click", function (e) {
  var sortBtn = e.target.closest("[data-sort]");
  if (sortBtn) {
    var key = sortBtn.getAttribute("data-sort");
    var col = allColumns(DT_LEVELS[dt.level]).filter(function (c) {
      return c.key === key;
    })[0];
    if (dt.sortKey === key) dt.sortDir = dt.sortDir === "asc" ? "desc" : "asc";
    else {
      dt.sortKey = key;
      dt.sortDir = col && col.text ? "asc" : "desc";
    }
    renderDrillTable();
    return;
  }
  var step = e.target.closest("[data-level]");
  if (step) {
    goToLevel(Number(step.getAttribute("data-level")));
    return;
  }
  var x = e.target.closest("[data-unpin]");
  if (x) {
    unpin(Number(x.getAttribute("data-unpin")));
    return;
  }
  var tr = e.target.closest("tr[data-row]");
  if (tr && dt.shown) drillInto(dt.shown[Number(tr.getAttribute("data-row"))]);
});

dtEls.slot.addEventListener("mouseover", function (e) {
  var tr = e.target.closest("tr[data-row]");
  var step = e.target.closest(".dt-step[data-level]");
  clearTimeout(prefetchTimer);
  if (step) {
    prefetchTimer = setTimeout(function () { prefetchStep(Number(step.getAttribute("data-level"))); }, PREFETCH_DELAY);
    return;
  }
  if (!tr || !dt.shown) return;
  var r = dt.shown[Number(tr.getAttribute("data-row"))];
  if (r) prefetchTimer = setTimeout(function () { prefetchRow(r); }, PREFETCH_DELAY);
});

dtEls.slot.addEventListener("mouseleave", function () {
  clearTimeout(prefetchTimer);
});

dtEls.slot.addEventListener("keydown", function (e) {
  if (e.key !== "Enter" && e.key !== " ") return;
  var tr = e.target.closest("tr[data-row]");
  if (!tr || e.target !== tr) return;
  e.preventDefault();
  drillInto(dt.shown[Number(tr.getAttribute("data-row"))]);
});

var dtTimer;
UPCReport.onChange(function () {
  clearTimeout(dtTimer);
  dtTimer = setTimeout(loadDrillTable, 30);
});

UPCReport.ready.then(loadDrillTable);
