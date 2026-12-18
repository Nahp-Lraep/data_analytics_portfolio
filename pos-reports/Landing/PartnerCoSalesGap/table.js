
var MEMBER_DATASET = "SalesandPurchaseGapsScaffold";
var ALL_DATASET = "AllABCPurchasesScaffold";

var ITEM_ID = "Item Barcode";
var MEMBER_ID = "Member Number";
var ACTIVITY_DATE = "Activity Date";

var FIELDS = {
  member: "Member Name",
  onHand: "Main DC On Hand Units",
  purchases: "Member ABC Invoiced Dollars",
  sales: "POS Retail Dollars",
  allPurchases: "All ABC Invoiced Dollars"
};

function gapMemberName(mem) {
  return window.POSMemberNames ? POSMemberNames.short(mem.name, mem.id) || mem.name : mem.name;
}

var MEMBER_FILTER_FIELD = "Member Name";

var ITEM_COLUMNS = [
  { key: "businessUnit", label: "ABC\nBusiness Unit", field: "ABC Business Unit", width: 100 },
  { key: "department", label: "ABC\nDepartment", field: "ABC Department", width: 105 },
  { key: "class", label: "ABC\nClass", field: "ABC Class", width: 85 },
  { key: "subclass", label: "ABC\nSubclass", field: "ABC Subclass", width: 95 },
  { key: "programName", label: "Program\nName", field: "Program Name", width: 110 },
  { key: "upc", label: "UPC", field: "UPC", width: 120, code: true },
  { key: "abcItemId", label: "ABC Item ID", field: "ABC Item ID", width: 95, code: true },
  { key: "itemDescription", label: "ABC\nItem\nDescription", field: "ABC Item Description", width: 165 },
  { key: "abcItemStatus", label: "ABC Item Status", field: "ABC Item Status", width: 90 },
  { key: "brand", label: "Brand\nName", field: "Brand Name", width: 105 },
  { key: "supplierName", label: "Supplier\nName", field: "Supplier Name", width: 125 }
];

var COLUMNS = [{ key: "member", label: "Member\nName", width: 160 }]
  .concat(ITEM_COLUMNS)
  .concat([
    { key: "onHand", label: "the main DC\nOn Hand Units", type: "units", width: 105 },
    { key: "purchases", label: "Member\nPurchases\nfrom PartnerCo", type: "money", width: 115, zero: true },
    { key: "sales", label: "Member\nSales\nin Store", type: "money", width: 110, zero: true },
    { key: "allPurchases", label: "All Membership\nPurchases\nfrom PartnerCo", type: "money", width: 130, wholeDollars: true }
  ]);

var PAGE_SIZE = 200;

var table = {
  items: [],
  members: [],
  activity: {},
  stats: null,
  sortKey: "allPurchases",
  sortDir: "desc",
  shown: PAGE_SIZE,
  loading: false,
  error: null,
  problems: {},
  range: null,
  colFilters: {}
};

var tEls = {
  slot: document.getElementById("table-slot"),
  exportBtn: document.getElementById("export-csv")
};

function headerLabel(label) {
  return escapeHtml(label).replace(/\n/g, "<br>");
}

function sqlName(name) {
  return "`" + String(name).replace(/`/g, "``") + "`";
}

function sqlValue(value) {
  return "'" + String(value).replace(/'/g, "''") + "'";
}

function nextDay(ymd) {
  var p = ymd.split("-");
  return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + 1)).toISOString().slice(0, 10);
}

function sqlPeriod(q) {
  var p = q.period;
  if (!p || !p.range) return "";
  return sqlName(ACTIVITY_DATE) + " >= " + sqlValue(p.from) + " AND " + sqlName(ACTIVITY_DATE) + " < " + sqlValue(nextDay(p.to));
}

function where(parts) {
  parts = parts.filter(Boolean);
  return parts.length ? " WHERE " + parts.join(" AND ") : "";
}

function itemFilterParts(q) {
  var filters = q.filters;
  return Object.keys(filters).filter(function (field) {
    return field !== MEMBER_FILTER_FIELD && filters[field].length;
  }).map(function (field) {
    return sqlName(field) + " IN (" + filters[field].map(sqlValue).join(", ") + ")";
  });
}

function itemsSql(q) {
  var cols = ITEM_COLUMNS.filter(function (c) {
    return !table.problems[c.key];
  }).map(function (c) {
    return "MAX(" + sqlName(c.field) + ") AS " + sqlName(c.field);
  });
  if (!table.problems.onHand) cols.push("MAX(" + sqlName(FIELDS.onHand) + ") AS onHand");
  return "SELECT " + [sqlName(ITEM_ID) + " AS id"].concat(cols).join(", ") + " FROM " + sqlName(DATASET) +
    where([sqlName(ITEM_ID) + " IS NOT NULL"].concat(itemFilterParts(q))) + " GROUP BY " + sqlName(ITEM_ID);
}

function membersSql() {
  return "SELECT " + sqlName(MEMBER_ID) + " AS id, MAX(" + sqlName(FIELDS.member) + ") AS name FROM " + sqlName(DATASET) +
    " GROUP BY " + sqlName(MEMBER_ID);
}

function activitySql(q, memberId) {
  return "SELECT " + sqlName(MEMBER_ID) + " AS m, " + sqlName(ITEM_ID) + " AS i, SUM(" + sqlName(FIELDS.purchases) +
    ") AS p, SUM(" + sqlName(FIELDS.sales) + ") AS s FROM " + sqlName(MEMBER_DATASET) +
    where([sqlName(MEMBER_ID) + " = " + sqlValue(memberId), sqlPeriod(q)]) +
    " GROUP BY " + sqlName(MEMBER_ID) + ", " + sqlName(ITEM_ID) +
    " HAVING SUM(" + sqlName(FIELDS.purchases) + ") <> 0 OR SUM(" + sqlName(FIELDS.sales) + ") <> 0";
}

function allSql(q) {
  return "SELECT " + sqlName(ITEM_ID) + " AS i, SUM(" + sqlName(FIELDS.allPurchases) + ") AS p FROM " + sqlName(ALL_DATASET) +
    where([sqlPeriod(q)]) + " GROUP BY " + sqlName(ITEM_ID) + " HAVING SUM(" + sqlName(FIELDS.allPurchases) + ") > 0";
}

var SQL_ROW_CAP = 1000000;

function runSql(dataset, sql) {
  return domo.post("/sql/v1/" + dataset, sql, { contentType: "text/plain" }).then(toRows).then(function (rows) {
    if (rows.length >= SQL_ROW_CAP) {
      throw new Error("A query on " + dataset + " hit Domo’s " + SQL_ROW_CAP.toLocaleString() + "-row limit, so results would be incomplete. Pick fewer members or a shorter POS Period.");
    }
    return rows;
  });
}

function markProblem(key, reason) {
  if (!table.problems[key]) {
    table.problems[key] = reason;
    if (window.console) console.warn("Table column disabled: " + key + " – " + reason);
  }
}

var COLUMNS_OK_KEY = "posreports.columnsOk.";

function columnExists(dataset, field) {
  var key = COLUMNS_OK_KEY + dataset + "." + field;
  var known = false;
  try {
    known = localStorage.getItem(key) === "1";
  } catch (e) {}
  var check = runSql(dataset, "SELECT " + sqlName(field) + " FROM " + sqlName(dataset) + " LIMIT 1").then(function () {
    try {
      localStorage.setItem(key, "1");
    } catch (e) {}
    return true;
  }, function () {
    try {
      localStorage.removeItem(key);
    } catch (e) {}
    return false;
  });
  return known ? Promise.resolve(true) : check;
}

var REQUIRED = [
  { dataset: "scaffold", field: ITEM_ID },
  { dataset: "scaffold", field: MEMBER_ID },
  { dataset: "scaffold", field: FIELDS.member },
  { dataset: MEMBER_DATASET, field: MEMBER_ID },
  { dataset: MEMBER_DATASET, field: ITEM_ID },
  { dataset: MEMBER_DATASET, field: ACTIVITY_DATE },
  { dataset: MEMBER_DATASET, field: FIELDS.purchases },
  { dataset: MEMBER_DATASET, field: FIELDS.sales },
  { dataset: ALL_DATASET, field: ITEM_ID },
  { dataset: ALL_DATASET, field: ACTIVITY_DATE },
  { dataset: ALL_DATASET, field: FIELDS.allPurchases }
];

var schemaCheck = null;
function checkSchema() {
  if (!hasDomo()) return Promise.resolve([]);
  if (schemaCheck) return schemaCheck;
  schemaCheck = probeSchema().then(function (columns) {
    columns = columns || [];
    var optional = ITEM_COLUMNS.map(function (c) {
      return { key: c.key, field: c.field };
    }).concat([{ key: "onHand", field: FIELDS.onHand }]);
    var checks = optional.map(function (c) {
      if (columns.indexOf(c.field) !== -1) return null;
      return columnExists(DATASET, c.field).then(function (ok) {
        if (!ok) markProblem(c.key, "Column “" + c.field + "” isn’t in " + DATASET + "." + columnHint(c.field, columns));
      });
    });
    var missing = [];
    REQUIRED.forEach(function (r) {
      var ds = r.dataset === "scaffold" ? DATASET : r.dataset;
      if (ds === DATASET && columns.indexOf(r.field) !== -1) return;
      checks.push(columnExists(ds, r.field).then(function (ok) {
        if (!ok) missing.push("“" + r.field + "” in " + ds);
      }));
    });
    return Promise.all(checks.filter(Boolean)).then(function () {
      return missing;
    });
  });
  return schemaCheck;
}

function toNumber(v) {
  var n = Number(v);
  return isFinite(n) ? n : 0;
}

function idOf(v) {
  return v == null ? "" : String(v).trim();
}

function build(data) {
  var all = {};
  data.all.forEach(function (r) {
    all[idOf(r.i)] = toNumber(r.p);
  });
  var items = [];
  var stats = { allPurchases: 0, allItems: data.all.length, listedItems: 0, scaffoldItems: data.items.length };
  data.all.forEach(function (r) {
    stats.allPurchases += toNumber(r.p);
  });
  data.items.forEach(function (row) {
    var id = idOf(row.id);
    if (!(all[id] > 0)) return;
    var item = { id: id, values: {}, others: {}, onHand: null, allPurchases: all[id] };
    ITEM_COLUMNS.forEach(function (c) {
      var v = table.problems[c.key] ? null : row[c.field];
      item.values[c.key] = typeof v === "string" ? v.trim() : v;
    });
    if (row.onHand != null && row.onHand !== "") item.onHand = toNumber(row.onHand);
    items.push(item);
  });
  stats.listedItems = items.length;
  var activity = {};
  data.activity.forEach(function (r) {
    var m = idOf(r.m).replace(/\.0+$/, "");
    var byItem = activity[m] || (activity[m] = {});
    byItem[idOf(r.i)] = { purchases: toNumber(r.p), sales: toNumber(r.s) };
  });
  table.items = items;
  table.activity = activity;
  table.members = data.members.map(function (r) {
    return { id: idOf(r.id).replace(/\.0+$/, ""), name: String(r.name == null ? "" : r.name) };
  }).filter(function (m) {
    return m.id && m.name;
  }).sort(function (a, b) {
    return a.name.localeCompare(b.name);
  });
  table.stats = stats;
}

function targetMembers() {
  var sel = UPCReport.getState().filters[MEMBER_FILTER_FIELD] || [];
  return sel.length ? table.members.filter(function (m) {
    return sel.indexOf(m.name) !== -1;
  }) : table.members;
}

var NO_ACTIVITY = { purchases: 0, sales: 0 };

var gapCache = null;
function gapRows() {
  var sel = (UPCReport.getState().filters[MEMBER_FILTER_FIELD] || []).join("\u0001");
  var c = gapCache;
  if (c && c.items === table.items && c.activity === table.activity && c.members === table.members && c.sel === sel) {
    return c.rows;
  }
  var out = [];
  var targets = targetMembers();
  table.items.forEach(function (item) {
    targets.forEach(function (mem) {
      var a = (table.activity[mem.id] || {})[item.id] || NO_ACTIVITY;
      if (a.purchases <= 0 && a.sales <= 0) out.push({ member: gapMemberName(mem), item: item, m: a });
    });
  });
  gapCache = { items: table.items, activity: table.activity, members: table.members, sel: sel, rows: out };
  return out;
}

function sampleData() {
  var seed = 5;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  var units = ["Business Unit A", "Business Unit B", "Business Unit C"];
  var programs = ["Program 1", "Program 2", "Program 3", "Program 4"];
  var brands = ["Brand North", "Brand South", "Brand East", "Brand West", "Brand Central"];
  var statuses = ["Active", "Discontinued", "Seasonal"];
  var members = [["Sample Member A", "1001"], ["Sample Member B", "1002"], ["Sample Member C", "1003"], ["Sample Member D", "1004"]];
  var data = { items: [], members: [], activity: [], all: [] };
  members.forEach(function (m) {
    data.members.push({ id: m[1], name: m[0] });
  });
  for (var i = 0; i < 80; i++) {
    var id = String(100000000000 + i * 7919);
    var row = { id: id, onHand: Math.round(rand() * 900) };
    row["ABC Business Unit"] = units[i % 3];
    row["ABC Department"] = "Department " + ((i % 4) + 1);
    row["ABC Class"] = "Class " + ((i % 6) + 1);
    row["ABC Subclass"] = "Subclass " + ((i % 9) + 1);
    row["Program Name"] = programs[i % 4];
    row["UPC"] = id;
    row["ABC Item ID"] = String(60000000 + i);
    row["ABC Item Description"] = "Sample Item " + (i + 1) + " Description";
    row["ABC Item Status"] = statuses[i % 3];
    row["Brand Name"] = brands[i % 5];
    row["Supplier Name"] = "Sample Supplier " + ((i % 7) + 1);
    data.items.push(row);
    var total = 0;
    members.forEach(function (m) {
      if (rand() < 0.45) return;
      var p = rand() < 0.6 ? Math.round(rand() * 2000 * 100) / 100 : 0;
      var s = rand() < 0.6 ? Math.round(rand() * 1500 * 100) / 100 : 0;
      total += p;
      if (p || s) data.activity.push({ m: m[1], i: id, p: p, s: s });
    });
    if (total > 0) data.all.push({ i: id, p: Math.round(total * 1.3 * 100) / 100 });
  }
  return data;
}

function sampleFor(q) {
  var d = sampleData();
  var filters = q.filters;
  d.items = d.items.filter(function (row) {
    return Object.keys(filters).every(function (field) {
      var sel = filters[field];
      return field === MEMBER_FILTER_FIELD || !sel.length || sel.indexOf(String(row[field])) !== -1;
    });
  });
  return d;
}

var RESULT_CACHE_MAX = 32;
var resultCache = {};
var resultOrder = [];
function cachedSql(dataset, sql) {
  var key = dataset + "\u0001" + sql;
  if (resultCache[key]) return Promise.resolve(resultCache[key]);
  return runSql(dataset, sql).then(function (rows) {
    if (!resultCache[key]) resultOrder.push(key);
    resultCache[key] = rows;
    while (resultOrder.length > RESULT_CACHE_MAX) delete resultCache[resultOrder.shift()];
    return rows;
  }, function (err) {
    if (window.console) console.error("PartnerCo Sales Gaps query failed", dataset, sql, err);
    throw err;
  });
}

function fetchData(q) {
  if (!hasDomo()) return Promise.resolve(sampleFor(q));
  return checkSchema().then(function (missing) {
    if (missing.length) throw new Error("Missing column " + missing.join(", ") + ". Check the dataset mapping in manifest.json.");
    var activity = cachedSql(DATASET, membersSql()).then(function (members) {
      var sel = q.filters[MEMBER_FILTER_FIELD] || [];
      var ids = members.filter(function (m) {
        return !sel.length || sel.indexOf(String(m.name)) !== -1;
      }).map(function (m) {
        return idOf(m.id);
      });
      return Promise.all(ids.map(function (id) {
        return cachedSql(MEMBER_DATASET, activitySql(q, id));
      })).then(function (lists) {
        return { members: members, activity: [].concat.apply([], lists) };
      });
    });
    return Promise.all([cachedSql(DATASET, itemsSql(q)), activity, cachedSql(ALL_DATASET, allSql(q))]);
  }).then(function (res) {
    return { items: res[0], members: res[1].members, activity: res[1].activity, all: res[2] };
  });
}

var tableToken = 0;
function loadTable() {
  var s = UPCReport.getState();
  var token = ++tableToken;
  closeFilter(false);
  table.loading = true;
  table.error = null;
  renderTable();
  fetchData(s)
    .then(function (data) {
      if (token !== tableToken) return;
      build(data);
      if (window.console) console.info("PartnerCo Sales Gaps loaded", table.stats);
      table.range = s.period && s.period.range ? { from: s.period.from, to: s.period.to } : null;
      table.shown = PAGE_SIZE;
      table.loading = false;
      renderTable();
    })
    .catch(function (err) {
      if (token !== tableToken) return;
      if (window.console) console.error("PartnerCo Sales Gaps table could not load", err);
      table.loading = false;
      var text = errorText(err);
      if (text.indexOf("DA0004") !== -1) {
        text += " Fix: map this alias to its dataset on the card (or in manifest.json), then reload.";
      }
      table.error = "Couldn’t load the table: " + text;
      renderTable();
    });
}


function columnProblem(col) {
  return table.problems[col.key] || null;
}

function cellValue(row, col) {
  if (columnProblem(col)) return null;
  if (col.key === "member") return row.member;
  if (col.key === "purchases") return row.m.purchases;
  if (col.key === "sales") return row.m.sales;
  if (col.key === "allPurchases") return row.item.allPurchases;
  if (col.key === "onHand") return row.item.onHand;
  return row.item.values[col.key];
}

var sortCache = null;
function sortedRows() {
  var base = gapRows();
  var sig = table.sortKey + "|" + table.sortDir + "|" + JSON.stringify(table.colFilters);
  if (sortCache && sortCache.base === base && sortCache.sig === sig) return sortCache.rows;
  var sorted = sortRows(applyColFilters(base, null).slice());
  sortCache = { base: base, sig: sig, rows: sorted };
  return sorted;
}

function sortRows(rows) {
  var col = COLUMNS.filter(function (c) {
    return c.key === table.sortKey;
  })[0];
  if (!col) return rows;
  var dir = table.sortDir === "asc" ? 1 : -1;
  return rows.sort(function (a, b) {
    var x = cellValue(a, col);
    var y = cellValue(b, col);
    if (col.type) {
      if (x == null && y == null) return 0;
      if (x == null) return 1;
      if (y == null) return -1;
      return (toNumber(x) - toNumber(y)) * dir;
    }
    return String(x == null ? "" : x).localeCompare(String(y == null ? "" : y), undefined, { numeric: true }) * dir;
  });
}

var moneyFmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
var moneyWholeFmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 0 });
var numFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
var EMPTY = '<span class="t-empty">–</span>';

function formatCell(value, col) {
  if (!col.type) return value == null || value === "" ? EMPTY : escapeHtml(value);
  if (value == null) return EMPTY;
  if (value === 0 && !col.zero) return EMPTY;
  if (col.type === "money") return (col.wholeDollars ? moneyWholeFmt : moneyFmt).format(value);
  return numFmt.format(value);
}

function emptyMessage() {
  var s = table.stats;
  var period = table.range ? " for " + formatDate(table.range.from) + " – " + formatDate(table.range.to) : "";
  if (s && !s.allItems) {
    return "No PartnerCo purchases (" + FIELDS.allPurchases + ") were found" + period + ", so there is nothing to compare against. Try a longer POS Period.";
  }
  if (s && !s.scaffoldItems) return "No PartnerCo items match these filters.";
  if (s && !s.listedItems) return "None of the items bought through PartnerCo" + period + " match these filters.";
  if (!targetMembers().length) return "The selected member isn’t in " + DATASET + ".";
  return "No gaps: for these filters, the selected members buy or sell every PartnerCo item bought through PartnerCo" + period + ".";
}


var ITEM_LEVEL = { onHand: true, allPurchases: true };

function grandTotals(rows) {
  var sums = {};
  var items = {};
  var members = {};
  COLUMNS.forEach(function (c) {
    if (c.type) sums[c.key] = 0;
  });
  rows.forEach(function (row) {
    var first = !items[row.item.id];
    items[row.item.id] = true;
    members[row.member] = true;
    COLUMNS.forEach(function (c) {
      if (!c.type || columnProblem(c) || (ITEM_LEVEL[c.key] && !first)) return;
      sums[c.key] += toNumber(cellValue(row, c));
    });
  });
  return { sums: sums, gaps: rows.length, items: Object.keys(items).length, members: Object.keys(members).length };
}

function totalsRowHtml(cols, rows, attrs) {
  var t = grandTotals(rows);
  var counts = numFmt.format(t.gaps) + (t.gaps === 1 ? " gap" : " gaps") + " · " +
    numFmt.format(t.items) + (t.items === 1 ? " item" : " items") + " · " +
    numFmt.format(t.members) + (t.members === 1 ? " member" : " members");
  var html = "";
  var span = 0;
  cols.forEach(function (c, i) {
    if (c.key === "member") {
      html += "<th" + attrs(i, "t-total t-total__label") + ">Grand total</th>";
    } else if (!c.type) {
      if (span++ === 0) {
        var n = cols.filter(function (x) { return !x.type && x.key !== "member"; }).length;
        html += '<th colspan="' + n + '" class="t-total t-total__counts">' + escapeHtml(counts) + "</th>";
      }
    } else if (c.key === "onHand") {
      html += "<th" + attrs(i, "t-total") + "></th>";
    } else {
      var v = columnProblem(c) ? null : t.sums[c.key];
      var tip = ITEM_LEVEL[c.key] ? ' title="Each item counted once"' : "";
      html += "<th" + attrs(i, "t-total") + tip + ">" + formatCell(v, c) + "</th>";
    }
  });
  return '<tr class="t-total-row">' + html + "</tr>";
}


var NO_FILTER_KEYS = ["abcItemId", "upc"];
var BLANK_TEXT = "(Blanks)";
var FILTER_LIST_MAX = 300;
var FUNNEL_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8.5V19l-4 2v-7.5z" /></svg>';

function isFilterable(c) {
  return !c.type && NO_FILTER_KEYS.indexOf(c.key) === -1;
}

function filterKey(v) {
  return v == null || v === "" ? "" : String(v);
}

function filterLabel(key) {
  return key === "" ? BLANK_TEXT : key;
}

function columnByKey(key) {
  return COLUMNS.filter(function (c) {
    return c.key === key;
  })[0];
}

function activeFilterKeys() {
  return Object.keys(table.colFilters);
}

function applyColFilters(rows, skipKey) {
  var checks = activeFilterKeys()
    .filter(function (k) {
      return k !== skipKey;
    })
    .map(function (k) {
      var allowed = Object.create(null);
      table.colFilters[k].forEach(function (v) {
        allowed[v] = true;
      });
      return { col: columnByKey(k), allowed: allowed };
    });
  if (!checks.length) return rows;
  return rows.filter(function (row) {
    for (var i = 0; i < checks.length; i++) {
      if (checks[i].allowed[filterKey(cellValue(row, checks[i].col))] !== true) return false;
    }
    return true;
  });
}

function setColFilter(key, values) {
  if (values) table.colFilters[key] = values;
  else delete table.colFilters[key];
  table.shown = PAGE_SIZE;
  renderTable();
}

function clearColFilters() {
  if (!activeFilterKeys().length) return;
  table.colFilters = {};
  table.shown = PAGE_SIZE;
  renderTable();
}

function filterButton(c) {
  var on = !!table.colFilters[c.key];
  var name = c.label.replace(/\n/g, " ");
  return (
    '<button type="button" class="t-filt' + (on ? " is-on" : "") + '" data-filter="' + escapeHtml(c.key) + '"' +
    ' aria-haspopup="dialog" aria-expanded="' + (cf.key === c.key) + '"' +
    ' aria-label="' + escapeHtml((on ? "Change filter on " : "Filter ") + name) + '"' +
    ' title="' + (on ? "Filtered. Click to change." : "Filter this column") + '">' + FUNNEL_SVG + "</button>"
  );
}

var cf = { el: null, key: null, col: null, values: [], shown: [], checked: null, search: "" };

function filterValues(col) {
  var counts = Object.create(null);
  var keys = [];
  applyColFilters(gapRows(), col.key).forEach(function (row) {
    var k = filterKey(cellValue(row, col));
    if (!(k in counts)) {
      counts[k] = 0;
      keys.push(k);
    }
    counts[k]++;
  });
  keys.sort(function (a, b) {
    if (a === "" || b === "") return (a === "") - (b === "");
    return a.localeCompare(b, undefined, { numeric: true });
  });
  return keys.map(function (k) {
    return { key: k, label: filterLabel(k), count: counts[k] };
  });
}

function visibleFilterValues() {
  if (!cf.search) return cf.values;
  var q = cf.search.toLowerCase();
  return cf.values.filter(function (v) {
    return v.label.toLowerCase().indexOf(q) !== -1;
  });
}

function chosenFilterKeys() {
  return visibleFilterValues()
    .filter(function (v) {
      return cf.checked[v.key];
    })
    .map(function (v) {
      return v.key;
    });
}

function openFilter(btn) {
  var key = btn.getAttribute("data-filter");
  if (cf.el && cf.key === key) {
    closeFilter(true);
    return;
  }
  closeFilter(false);
  var col = columnByKey(key);
  if (!col) return;
  var current = table.colFilters[key];
  var ticked = Object.create(null);
  if (current) {
    current.forEach(function (v) {
      ticked[v] = true;
    });
  }
  cf.key = key;
  cf.col = col;
  cf.search = "";
  cf.values = filterValues(col);
  cf.checked = Object.create(null);
  cf.values.forEach(function (v) {
    if (!current || ticked[v.key]) cf.checked[v.key] = true;
  });

  var name = col.label.replace(/\n/g, " ");
  cf.el = document.createElement("div");
  cf.el.className = "cf-pop";
  cf.el.setAttribute("role", "dialog");
  cf.el.setAttribute("aria-label", "Filter " + name);
  cf.el.innerHTML =
    '<div class="cf-top"><span class="cf-title">Filter: ' + escapeHtml(name) + "</span>" +
    '<button type="button" class="cf-btn is-primary" data-cf="apply">Apply</button></div>' +
    '<input type="search" class="cf-search" placeholder="Search" aria-label="Search ' + escapeHtml(name) + ' values" autocomplete="off">' +
    '<label class="cf-opt cf-all"><input type="checkbox" data-cf="all"><span class="cf-opt__text"></span></label>' +
    '<ul class="cf-list"></ul>' +
    '<div class="cf-more"></div>' +
    '<div class="cf-foot">' +
    '<button type="button" class="cf-btn" data-cf="clear"' + (current ? "" : " disabled") + ">Clear filter</button>" +
    '<span class="cf-gap"></span>' +
    '<button type="button" class="cf-btn" data-cf="cancel">Cancel</button>' +
    "</div>";
  document.body.appendChild(cf.el);
  cf.el.addEventListener("change", onFilterChange);
  cf.el.addEventListener("input", onFilterInput);
  cf.el.addEventListener("click", onFilterClick);
  cf.el.addEventListener("keydown", onFilterKey);
  btn.setAttribute("aria-expanded", "true");
  renderFilterList();
  placeFilter(btn);
  cf.el.querySelector(".cf-search").focus();
}

function renderFilterList() {
  var vis = visibleFilterValues();
  cf.shown = vis.slice(0, FILTER_LIST_MAX);
  cf.el.querySelector(".cf-list").innerHTML = cf.shown.length
    ? cf.shown
        .map(function (v, i) {
          return (
            '<li><label class="cf-opt"><input type="checkbox" data-cf-i="' + i + '"' + (cf.checked[v.key] ? " checked" : "") + ">" +
            '<span class="cf-opt__text' + (v.key === "" ? " is-blank" : "") + '">' + escapeHtml(v.label) + "</span>" +
            '<span class="cf-opt__n">' + numFmt.format(v.count) + "</span></label></li>"
          );
        })
        .join("")
    : '<li class="cf-none">' + (cf.values.length ? "No values match your search." : "No values to filter on.") + "</li>";
  cf.el.querySelector(".cf-more").textContent =
    vis.length > cf.shown.length
      ? "Showing the first " + numFmt.format(cf.shown.length) + " of " + numFmt.format(vis.length) + ". Type in Search to find others."
      : "";
  updateFilterControls();
}

function updateFilterControls() {
  var vis = visibleFilterValues();
  var on = vis.filter(function (v) {
    return cf.checked[v.key];
  }).length;
  var all = cf.el.querySelector('[data-cf="all"]');
  all.checked = vis.length > 0 && on === vis.length;
  all.indeterminate = on > 0 && on < vis.length;
  all.disabled = !vis.length;
  all.nextElementSibling.textContent = cf.search ? "Select all search results (" + numFmt.format(vis.length) + ")" : "Select all";
  cf.el.querySelector('[data-cf="apply"]').disabled = !on;
}

function onFilterChange(e) {
  var box = e.target;
  if (box.getAttribute("data-cf") === "all") {
    visibleFilterValues().forEach(function (v) {
      if (box.checked) cf.checked[v.key] = true;
      else delete cf.checked[v.key];
    });
    renderFilterList();
    return;
  }
  var i = box.getAttribute("data-cf-i");
  if (i == null) return;
  var v = cf.shown[+i];
  if (box.checked) cf.checked[v.key] = true;
  else delete cf.checked[v.key];
  updateFilterControls();
}

function onFilterInput(e) {
  if (!e.target.classList.contains("cf-search")) return;
  cf.search = e.target.value.trim();
  renderFilterList();
}

function onFilterClick(e) {
  var btn = e.target.closest("[data-cf]");
  if (!btn || btn.tagName !== "BUTTON") return;
  var what = btn.getAttribute("data-cf");
  if (what === "cancel") closeFilter(true);
  else if (what === "clear") applyColumnFilter(null);
  else if (what === "apply") applyColumnFilter(chosenFilterKeys());
}

function onFilterKey(e) {
  if (e.key === "Escape") {
    e.preventDefault();
    e.stopPropagation();
    closeFilter(true);
  } else if (e.key === "Enter" && e.target.classList.contains("cf-search")) {
    e.preventDefault();
    var keys = chosenFilterKeys();
    if (keys.length) applyColumnFilter(keys);
  }
}

function applyColumnFilter(keys) {
  var key = cf.key;
  if (keys && !cf.search && keys.length === cf.values.length) keys = null;
  closeFilter(false);
  setColFilter(key, keys);
  var again = tEls.slot.querySelector('[data-filter="' + key + '"]');
  if (again) again.focus();
}

function closeFilter(refocus) {
  if (!cf.el) return;
  var key = cf.key;
  cf.el.parentNode.removeChild(cf.el);
  cf.el = null;
  cf.key = null;
  var btn = tEls.slot.querySelector('[data-filter="' + key + '"]');
  if (btn) {
    btn.setAttribute("aria-expanded", "false");
    if (refocus) btn.focus();
  }
}

function placeFilter(btn) {
  var slot = tEls.slot;
  var sr = slot.getBoundingClientRect();
  var br = btn.getBoundingClientRect();
  var scale = sr.width ? slot.offsetWidth / sr.width : 1;
  var x = 0;
  var y = 0;
  for (var el = slot; el && el !== document.body; el = el.offsetParent) {
    x += el.offsetLeft;
    y += el.offsetTop;
  }
  var w = cf.el.offsetWidth;
  var left = x + (br.right - sr.left) * scale - w;
  left = Math.max(x + 8, Math.min(left, x + slot.offsetWidth - w - 8));
  cf.el.style.left = Math.round(left) + "px";
  cf.el.style.top = Math.round(y + (br.bottom - sr.top) * scale + 4) + "px";
}

function onFilterOutside(e) {
  if (cf.el && !cf.el.contains(e.target) && !(e.target.closest && e.target.closest("[data-filter]"))) closeFilter(false);
}
document.addEventListener("mousedown", onFilterOutside, true);
document.addEventListener("touchstart", onFilterOutside, true);

function refloatFilter(e) {
  if (!cf.el || (e && e.target && e.target.nodeType === 1 && cf.el.contains(e.target))) return;
  var btn = tEls.slot.querySelector('[data-filter="' + cf.key + '"]');
  if (btn) placeFilter(btn);
  else closeFilter(false);
}
document.addEventListener("scroll", refloatFilter, true);
window.addEventListener("resize", function () {
  refloatFilter(null);
});

var clearAllBtn = document.getElementById("clear-all");
if (clearAllBtn) clearAllBtn.addEventListener("click", clearColFilters);

window.POSColumnFilters = {
  list: function () {
    return activeFilterKeys().map(function (k) {
      var col = columnByKey(k);
      return { key: k, label: col.label.replace(/\n/g, " "), values: table.colFilters[k].map(function (v) {
        return filterLabel(v, col);
      }) };
    });
  },
  clear: function (key) {
    if (key) setColFilter(key, null);
    else clearColFilters();
  }
};

window.posExportFilters = function () {
  return activeFilterKeys().map(function (k) {
    var col = columnByKey(k);
    var labels = table.colFilters[k].map(filterLabel);
    var text = labels.slice(0, 3).join(", ") + (labels.length > 3 ? " +" + (labels.length - 3) + " more" : "");
    return { label: col.label.replace(/\n/g, " ") + " (column filter)", value: text };
  });
};


function renderTable() {
  var cols = COLUMNS;
  var problems = cols.map(columnProblem);
  var problemCount = problems.filter(Boolean).length;

  function attrs(i, extra) {
    var c = cols[i];
    var cls = extra ? " " + extra : "";
    if (c.type) cls += " is-num";
    if (c.key === "onHand" || c.key === "purchases" || c.key === "allPurchases") cls += " is-group-start";
    if (c.key === "purchases" || c.key === "sales") cls += " is-gap";
    if (c.key === "allPurchases") cls += " is-opportunity";
    if (problems[i]) cls += " is-problem";
    return ' class="' + cls.trim() + '" style="width:' + c.width + "px;min-width:" + c.width + 'px;"';
  }

  var head = cols.map(function (c, i) {
    var sorted = table.sortKey === c.key;
    var aria = sorted ? (table.sortDir === "asc" ? "ascending" : "descending") : "none";
    if (problems[i]) {
      return "<th" + attrs(i) + ' title="' + escapeHtml(problems[i]) + '">' +
        '<span class="t-sort is-static"><span class="t-warn" aria-hidden="true">!</span>' +
        '<span class="t-sort__label">' + headerLabel(c.label) + "</span></span></th>";
    }
    var sortBtn = '<button type="button" class="t-sort" data-sort="' + escapeHtml(c.key) + '">' +
      '<span class="t-sort__label">' + headerLabel(c.label) + "</span>" +
      '<span class="t-sort__icon" aria-hidden="true">' + (sorted ? (table.sortDir === "asc" ? "▲" : "▼") : "") + "</span>" +
      "</button>";
    return "<th" + attrs(i) + ' aria-sort="' + aria + '">' +
      (isFilterable(c) ? '<div class="t-head">' + sortBtn + filterButton(c) + "</div>" : sortBtn) +
      "</th>";
  }).join("");

  var body = "";
  var rows = [];
  var filterCount = activeFilterKeys().length;
  var allCount = 0;
  if (!table.loading && !table.error) {
    rows = sortedRows();
    allCount = filterCount ? gapRows().length : rows.length;
    body = rows.slice(0, table.shown).map(function (row) {
      return "<tr>" + cols.map(function (c, i) {
        var v = cellValue(row, c);
        var other = !c.type && c.key !== "member" && row.item.others[c.key];
        var tip = v == null ? "" : String(v) + (other ? "\nAlso recorded as: " + other.slice(0, 8).join("; ") + (other.length > 8 ? "; …" : "") : "");
        var title = !c.type && v != null ? ' title="' + escapeHtml(tip) + '"' : "";
        return "<td" + attrs(i) + title + ">" + formatCell(v, c) +
          (other ? '<span class="t-more-vals" aria-hidden="true">+' + other.length + "</span>" : "") + "</td>";
      }).join("") + "</tr>";
    }).join("");
  }

  var status = "";
  if (table.loading) status = '<div class="t-status">Loading…</div>';
  else if (table.error) status = '<div class="t-status is-error">' + escapeHtml(table.error) + "</div>";
  else if (!rows.length && allCount) status = '<div class="t-status">No gaps match the column filters.</div>';
  else if (!rows.length) status = '<div class="t-status">' + escapeHtml(emptyMessage()) + "</div>";

  var notes = "";
  if (filterCount) {
    notes +=
      '<span class="t-note">' + filterCount + (filterCount === 1 ? " column filter" : " column filters") + " on</span>" +
      '<button type="button" class="t-clearf" data-action="clear-colfilters">Clear column filters</button>';
  }
  if (!table.loading && !table.error) {
    var memberCount = {};
    rows.forEach(function (r) {
      memberCount[r.member] = true;
    });
    if (table.range) {
      notes += '<span class="t-note">' + escapeHtml(formatDate(table.range.from)) + " – " + escapeHtml(formatDate(table.range.to)) + "</span>";
    }
    if (Object.keys(memberCount).length > 1) notes += '<span class="t-note">' + Object.keys(memberCount).length + " members</span>";
  }
  if (problemCount) {
    notes += '<span class="t-note is-problem"><span class="t-warn" aria-hidden="true">!</span>' + problemCount +
      (problemCount === 1 ? " column is" : " columns are") + " unavailable. Hover a red header for the reason.</span>";
  }

  var more = "";
  if (rows.length > table.shown) {
    more = '<div class="t-more"><button type="button" class="t-more__btn" data-action="more">Show ' +
      numFmt.format(Math.min(PAGE_SIZE, rows.length - table.shown)) + " more</button>" +
      '<span class="t-more__count">Showing ' + numFmt.format(table.shown) + " of " + numFmt.format(rows.length) + "</span></div>";
  }

  var oldWrap = tEls.slot.querySelector(".t-wrap");
  var scrollLeft = oldWrap ? oldWrap.scrollLeft : 0;
  var scrollTop = oldWrap ? oldWrap.scrollTop : 0;

  tEls.slot.className = "table-card";
  tEls.slot.innerHTML =
    '<div class="t-toolbar"><span class="t-count">' +
    (table.loading ? "" :
      numFmt.format(rows.length) + (filterCount ? " of " + numFmt.format(allCount) : "") +
      (rows.length === 1 && !filterCount ? " gap" : " gaps")) + "</span>" + notes + "</div>" +
    '<div class="t-wrap"><table class="t"><thead><tr>' + head + "</tr>" +
    (rows.length ? totalsRowHtml(cols, rows, attrs) : "") +
    "</thead><tbody>" + body + "</tbody></table>" + status + "</div>" +
    more;

  tEls.exportBtn.disabled = table.loading || !!table.error || !rows.length;
  var wrap = tEls.slot.querySelector(".t-wrap");
  var headRow = wrap.querySelector("thead tr");
  if (headRow) wrap.querySelector(".t").style.setProperty("--t-head-h", headRow.offsetHeight + "px");
  wrap.scrollLeft = scrollLeft;
  wrap.scrollTop = scrollTop;
}


var lastQueryKey = null;
function queryKey(s) {
  return JSON.stringify([s.filters, s.period]);
}

var filterTimer;
UPCReport.onChange(function (s) {
  if (queryKey(s) === lastQueryKey && !table.loading && !table.error) {
    table.shown = PAGE_SIZE;
    renderTable();
    return;
  }
  clearTimeout(filterTimer);
  filterTimer = setTimeout(function () {
    lastQueryKey = queryKey(UPCReport.getState());
    loadTable();
  }, 250);
});


function csvCell(value, isText) {
  if (value == null) return "";
  var s = String(value);
  if (isText && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function exportCsv() {
  var rows = sortedRows();
  var lines = [COLUMNS.map(function (c) {
    return csvCell(c.label.replace(/\n/g, " "), true);
  }).join(",")];
  rows.forEach(function (row) {
    lines.push(COLUMNS.map(function (c) {
      var v = cellValue(row, c);
      if (c.type) return v == null ? "" : String(Math.round(toNumber(v) * 100) / 100);
      if (c.code && v != null && /^\d+$/.test(String(v))) return '"=""' + v + '"""';
      return csvCell(v, true);
    }).join(","));
  });
  var name = "PartnerCo-Sales-Gaps_" + new Date().toISOString().slice(0, 10) + ".csv";
  name = POSExport.save(lines, name);
  showToast("Exported " + numFmt.format(rows.length) + (rows.length === 1 ? " row" : " rows") + " to " + name);
}

tEls.exportBtn.addEventListener("click", exportCsv);

tEls.slot.addEventListener("click", function (e) {
  var filterBtn = e.target.closest("[data-filter]");
  if (filterBtn) {
    openFilter(filterBtn);
    return;
  }
  var sortBtn = e.target.closest("[data-sort]");
  if (sortBtn) {
    var key = sortBtn.getAttribute("data-sort");
    if (table.sortKey === key) table.sortDir = table.sortDir === "asc" ? "desc" : "asc";
    else {
      table.sortKey = key;
      var col = COLUMNS.filter(function (c) { return c.key === key; })[0];
      table.sortDir = col && col.type ? "desc" : "asc";
    }
    renderTable();
    return;
  }
  var action = e.target.closest("[data-action]");
  if (action && action.getAttribute("data-action") === "more") {
    table.shown += PAGE_SIZE;
    renderTable();
  } else if (action && action.getAttribute("data-action") === "clear-colfilters") {
    clearColFilters();
  }
});

UPCReport.ready.then(function () {
  lastQueryKey = queryKey(UPCReport.getState());
  loadTable();
});
