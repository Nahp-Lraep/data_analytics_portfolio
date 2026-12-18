
var FIELDS = {
  member: "memberName",
  memberId: "memberNumber",
  store: "storeNumber",
  sales: "retailDollarsSold",
  units: "qtySold"
};

var MEMBERS = [
  { label: "Member A", id: "100101" },
  { label: "Member C", id: "100103" },
  { label: "Member D", id: "100104" },
  { label: "Member E", id: "100105" },
  { label: "Member F", id: "100106" },
  { label: "Member G", id: "100107" },
  { label: "Member N", id: "100114" },
  { label: "Member P", id: "100116" },
  { label: "Member Q", id: "100117" },
  { label: "Member T", id: "100120" },
  { label: "Member U", id: "100121" },
  { label: "Member W", id: "100123" }
];
var MEMBER_BY_ID = {};
MEMBERS.forEach(function (m) {
  MEMBER_BY_ID[m.id] = m.label;
});

function memberOf(row) {
  if (table.problems.memberId) return String(row[FIELDS.member] == null ? "" : row[FIELDS.member]);
  var id = String(row[FIELDS.memberId] == null ? "" : row[FIELDS.memberId]).trim().replace(/\.0+$/, "");
  return MEMBER_BY_ID[id] || null;
}

var ITEM_COLUMNS = [
  { key: "businessUnit", label: "POS\nBusiness Unit", field: "businessUnit", width: 100 },
  { key: "department", label: "POS\nDepartment", field: "department", width: 105 },
  { key: "class", label: "POS\nClass", field: "class", width: 85 },
  { key: "subclass", label: "POS\nSubclass", field: "subclass", width: 95 },
  { key: "programName", label: "Program\nName", field: "programName", width: 110 },
  { key: "abcItemId", label: "ABC Item ID", field: "abcItemId", width: 95, code: true },
  { key: "abcItemStatus", label: "ABC Item Status", field: "abcItemStatus", width: 90 },
  { key: "supplierItemNumber", label: "POS\nSupplier\nItem #", field: "supplierItemNumber", width: 95, code: true },
  { key: "upc", label: "UPC", field: "upc", width: 120, code: true },
  { key: "itemDescription", label: "POS\nItem\nDescription", field: "itemDescription", width: 165 },
  { key: "brand", label: "POS\nBrand\nName", field: "brand", width: 105 },
  { key: "supplierName", label: "POS\nSupplier\nName", field: "supplierName", width: 125 }
];

var MEASURE_COLUMNS = [
  { key: "abcSalesTy", label: "This Year", type: "money", width: 120, group: "sales" },
  { key: "abcSalesLy", label: "Last Year", type: "money", width: 120, group: "sales" },
  { key: "abcSalesPct", label: "% Change", type: "pct", width: 95, group: "sales", ty: "abcSalesTy", ly: "abcSalesLy" },
  { key: "membersTy", label: "This Year", type: "count", width: 90, group: "members" },
  { key: "membersLy", label: "Last Year", type: "count", width: 90, group: "members" },
  { key: "membersPct", label: "% Change", type: "pct", width: 95, group: "members", ty: "membersTy", ly: "membersLy" },
  { key: "storesTy", label: "This Year", type: "count", width: 100, group: "stores" },
  { key: "storesLy", label: "Last Year", type: "count", width: 100, group: "stores" },
  { key: "storesPct", label: "% Change", type: "pct", width: 95, group: "stores", ty: "storesTy", ly: "storesLy" },
  { key: "unitsTy", label: "This Year", type: "units", width: 105, group: "units" },
  { key: "unitsLy", label: "Last Year", type: "units", width: 105, group: "units" },
  { key: "unitsPct", label: "% Change", type: "pct", width: 95, group: "units", ty: "unitsTy", ly: "unitsLy" },
  { key: "retailTy", label: "This Year", type: "avg", width: 105, group: "retail" },
  { key: "retailLy", label: "Last Year", type: "avg", width: 105, group: "retail" }
];
var MEASURE_BY_KEY = {};
MEASURE_COLUMNS.forEach(function (c) {
  MEASURE_BY_KEY[c.key] = c;
});

var GROUPS = {
  sales: "ABC Member Total Sales",
  members: "Count of Members",
  stores: "Count of Store Locations",
  units: "Member Total Units",
  retail: "Average Retail"
};

function fullLabel(c) {
  return (c.group ? GROUPS[c.group] + " " : "") + c.label.replace(/\n/g, " ");
}

var PAGE_SIZE = 200;

var table = {
  items: [],
  sortKey: "abcSalesTy",
  sortDir: "desc",
  shown: PAGE_SIZE,
  loading: false,
  error: null,
  problems: {},
  partial: false,
  diagnosed: false,
  ranges: null,
  colFilters: {}
};

var RAW_LIMIT = 50000;

var tEls = {
  slot: document.getElementById("table-slot"),
  exportBtn: document.getElementById("export-csv")
};

function headerLabel(label) {
  return escapeHtml(label).replace(/\n/g, "<br>");
}

function allColumns() {
  return ITEM_COLUMNS.concat(MEASURE_COLUMNS);
}


function periodRanges(period) {
  if (!period || !period.range) return null;
  return {
    ty: { from: period.from, to: period.to },
    ly: lastYearRange(period.from, period.to, period.key === "last7")
  };
}


function queriedColumns() {
  return ITEM_COLUMNS.filter(function (c) {
    return !c.blank && !table.problems[c.key];
  });
}

function groupFields() {
  return queriedColumns().map(function (c) {
    return c.field;
  });
}

function sqlName(name) {
  return "`" + String(name).replace(/`/g, "``") + "`";
}

function sqlValue(value) {
  return "'" + String(value).replace(/'/g, "''") + "'";
}

function nextDay(ymd) {
  var p = ymd.split("-");
  var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + 1));
  return d.toISOString().slice(0, 10);
}

function sqlInRange(field, r) {
  return "(" + sqlName(field) + " >= " + sqlValue(r.from) + " AND " + sqlName(field) + " < " + sqlValue(nextDay(r.to)) + ")";
}

function sqlWhere(q, ranges) {
  var filters = q.filters;
  var parts = Object.keys(filters)
    .filter(function (field) {
      return filters[field].length;
    })
    .map(function (field) {
      return sqlName(field) + " IN (" + filters[field].map(sqlValue).join(", ") + ")";
    });
  if (ranges) {
    parts.push("(" + sqlInRange(DATE_FIELD, ranges.ty) + " OR " + sqlInRange(DATE_FIELD, ranges.ly) + ")");
  }
  return parts.length ? " WHERE " + parts.join(" AND ") : "";
}

function buildSql(q, ranges) {
  var groups = groupFields().concat([FIELDS.member, FIELDS.memberId]).map(sqlName);
  function sumIn(field, r, alias) {
    return "SUM(CASE WHEN " + sqlInRange(DATE_FIELD, r) + " THEN " + sqlName(field) + " ELSE 0 END) AS " + alias;
  }
  var sums = [];
  if (!table.problems.sales) sums.push(sumIn(FIELDS.sales, ranges.ty, "salesTy"), sumIn(FIELDS.sales, ranges.ly, "salesLy"));
  if (!table.problems.units) sums.push(sumIn(FIELDS.units, ranges.ty, "unitsTy"), sumIn(FIELDS.units, ranges.ly, "unitsLy"));
  if (!table.problems.stores) {
    sums.push(
      "COUNT(DISTINCT CASE WHEN " + sqlInRange(DATE_FIELD, ranges.ty) + " THEN " + sqlName(FIELDS.store) + " END) AS storesTy",
      "COUNT(DISTINCT CASE WHEN " + sqlInRange(DATE_FIELD, ranges.ly) + " THEN " + sqlName(FIELDS.store) + " END) AS storesLy"
    );
  }
  return (
    "SELECT " + groups.concat(sums).join(", ") +
    " FROM " + sqlName(DATASET) +
    sqlWhere(q, ranges) +
    " GROUP BY " + groups.join(", ")
  );
}

function runSql(sql) {
  return domo.post("/sql/v1/" + DATASET, sql, { contentType: "text/plain" });
}

function fetchRaw(q, ranges) {
  var fields = queriedColumns().map(function (c) {
    return c.field;
  }).concat([FIELDS.member, FIELDS.memberId, FIELDS.sales, FIELDS.units, DATE_FIELD], table.problems.stores ? [] : [FIELDS.store]);
  var url = "/data/v1/" + DATASET + "?fields=" + encodeURIComponent(fields.join(",")) + "&limit=" + RAW_LIMIT;
  return domo.get(url).then(function (resp) {
    return toRows(resp).filter(function (r) {
      return rowMatches(r, q, ranges);
    });
  });
}

function markProblem(key, reason) {
  if (!table.problems[key]) {
    table.problems[key] = reason;
    if (window.console) console.warn("Table column disabled: " + key + " – " + reason);
  }
}

function diagnoseColumns() {
  table.diagnosed = true;
  return probeSchema().then(function (columns) {
    var checks = ITEM_COLUMNS.filter(function (c) {
      return !c.blank;
    })
      .map(function (c) {
        return { key: c.key, field: c.field, sql: "SELECT " + sqlName(c.field) + " FROM " + sqlName(DATASET) + " LIMIT 1" };
      })
      .concat([
        { key: "member", field: FIELDS.member, sql: "SELECT " + sqlName(FIELDS.member) + " FROM " + sqlName(DATASET) + " LIMIT 1" },
        { key: "stores", field: FIELDS.store, sql: "SELECT " + sqlName(FIELDS.store) + " FROM " + sqlName(DATASET) + " LIMIT 1" },
        { key: "memberId", field: FIELDS.memberId, sql: "SELECT " + sqlName(FIELDS.memberId) + " FROM " + sqlName(DATASET) + " LIMIT 1" },
        { key: "sales", field: FIELDS.sales, sql: "SELECT SUM(" + sqlName(FIELDS.sales) + ") AS v FROM " + sqlName(DATASET) },
        { key: "units", field: FIELDS.units, sql: "SELECT SUM(" + sqlName(FIELDS.units) + ") AS v FROM " + sqlName(DATASET) }
      ]);

    var toTest = checks.filter(function (c) {
      if (columns && columns.indexOf(c.field) === -1) {
        markProblem(c.key, "Column “" + c.field + "” isn’t in " + DATASET + ".");
        return false;
      }
      return true;
    });

    return Promise.all(
      toTest.map(function (c) {
        return runSql(c.sql)
          .then(function (resp) {
            toRows(resp);
            return null;
          })
          .catch(function (err) {
            return { key: c.key, reason: "Query on “" + c.field + "” failed (" + errorText(err) + ")." };
          });
      })
    ).then(function (failures) {
      failures = failures.filter(Boolean);
      if (toTest.length && failures.length === toTest.length) return false;
      failures.forEach(function (f) {
        markProblem(f.key, f.reason);
      });
      return true;
    });
  });
}

function toNumber(v) {
  var n = Number(v);
  return isFinite(n) ? n : 0;
}

function inRange(row, r) {
  var d = String(row[DATE_FIELD] || "").slice(0, 10);
  return d >= r.from && d <= r.to;
}

function itemKey(row, dims) {
  var upc = row.upc == null ? "" : String(row.upc).trim();
  if (upc && !table.problems.upc) return "upc\u0001" + upc;
  return "row\u0001" + dims.map(function (f) {
    return row[f] == null ? "" : String(row[f]);
  }).join("\u0001");
}

function pivot(rows, ranges) {
  var dims = groupFields();
  var map = {};
  var list = [];
  table.excluded = {};
  rows.forEach(function (row) {
    var member = memberOf(row);
    if (!member) {
      var who = String(row[FIELDS.member] == null ? "(no member name)" : row[FIELDS.member]) +
        " (#" + (row[FIELDS.memberId] == null ? "none" : row[FIELDS.memberId]) + ")";
      var ex = table.excluded[who] || (table.excluded[who] = { salesTy: 0, salesLy: 0 });
      ex.salesTy += "salesTy" in row ? toNumber(row.salesTy) : inRange(row, ranges.ty) ? toNumber(row[FIELDS.sales]) : 0;
      ex.salesLy += "salesLy" in row ? toNumber(row.salesLy) : inRange(row, ranges.ly) ? toNumber(row[FIELDS.sales]) : 0;
      return;
    }
    var key = itemKey(row, dims);
    var item = map[key];
    if (!item) {
      item = { values: {}, others: {}, tally: {}, byMember: {} };
      map[key] = item;
      list.push(item);
    }
    var m = item.byMember[member] ||
      (item.byMember[member] = { salesTy: 0, salesLy: 0, unitsTy: 0, unitsLy: 0, storesTy: 0, storesLy: 0, storeSet: { Ty: {}, Ly: {} } });
    var add = { salesTy: 0, salesLy: 0, unitsTy: 0, unitsLy: 0 };
    if ("salesTy" in row || "unitsTy" in row) {
      add.salesTy = toNumber(row.salesTy);
      add.salesLy = toNumber(row.salesLy);
      add.unitsTy = toNumber(row.unitsTy);
      add.unitsLy = toNumber(row.unitsLy);
      m.storesTy += toNumber(row.storesTy);
      m.storesLy += toNumber(row.storesLy);
    } else {
      var sales = toNumber(row[FIELDS.sales]);
      var units = toNumber(row[FIELDS.units]);
      var store = row[FIELDS.store];
      if (inRange(row, ranges.ty)) {
        add.salesTy = sales;
        add.unitsTy = units;
        if (store != null && store !== "") m.storeSet.Ty[store] = 1;
      }
      if (inRange(row, ranges.ly)) {
        add.salesLy = sales;
        add.unitsLy = units;
        if (store != null && store !== "") m.storeSet.Ly[store] = 1;
      }
    }
    Object.keys(add).forEach(function (k) {
      m[k] += add[k];
    });
    var weight = Math.abs(add.salesTy) + Math.abs(add.salesLy) + 0.001;
    ITEM_COLUMNS.forEach(function (c) {
      if (c.blank || table.problems[c.key]) return;
      var v = row[c.field];
      if (v == null || v === "") return;
      var t = item.tally[c.key] || (item.tally[c.key] = {});
      t[v] = (t[v] || 0) + weight;
    });
  });
  list.forEach(function (item) {
    ITEM_COLUMNS.forEach(function (c) {
      var t = item.tally[c.key];
      if (!t) {
        item.values[c.key] = null;
        return;
      }
      var vals = Object.keys(t).sort(function (a, b) {
        return t[b] - t[a];
      });
      item.values[c.key] = vals[0];
      if (vals.length > 1) item.others[c.key] = vals.slice(1);
    });
    delete item.tally;
  });
  return list;
}

function sampleRows() {
  var seed = 11;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  var units = ["Farm & Ranch", "Business Unit B", "Business Unit C"];
  var depts = ["Department 1", "Department 2", "Department 3", "Department 4"];
  var programs = ["Program 1", "Program 2", "Program 3", "Program 4"];
  var brands = ["Brand North", "Brand South", "Brand East", "Brand West", "Brand Central"];
  var statuses = ["Active", "Discontinued", "Seasonal"];
  var members = [["Member A", "100101"], ["Member C", "100103"], ["Member D", "100104"],
    ["Member W", "100123"], ["Sample Warehouse Transfers", "99999"]];
  var regions = ["Central Plains", "Mountain West", "Northern Plains", "Southwest"];
  var asOf = new Date(Date.now() - 864e5);
  var rows = [];
  for (var i = 0; i < 80; i++) {
    var item = {
      businessUnit: units[i % 3],
      department: depts[i % 4],
      class: "Class " + ((i % 6) + 1),
      subclass: "Subclass " + ((i % 9) + 1),
      programName: programs[i % 4],
      abcItemId: String(60000000 + i),
      abcItemStatus: statuses[i % 3],
      upc: String(100000000000 + i * 7919),
      itemDescription: "Sample Item " + (i + 1) + " Description",
      brand: brands[i % 5],
      supplierName: "Sample Supplier " + ((i % 7) + 1),
      supplierItemNumber: "SUP-" + (5000 + i * 13)
    };
    var price = 5 + rand() * 60;
    members.forEach(function (mem, mi) {
      if (rand() < 0.3) return;
      var trend = 0.75 + rand() * 0.6;
      for (var r = 0; r < 14; r++) {
        var lastYear = r % 2 === 1;
        var daysAgo = Math.floor(rand() * (r < 8 ? 10 : 280)) + (lastYear ? 365 : 0);
        var u = Math.max(1, Math.round((1 + rand() * 12) * (lastYear ? 1 : trend)));
        var row = Object.assign({}, item);
        row[FIELDS.member] = mem[0];
        row[FIELDS.memberId] = mem[1];
        row[FIELDS.store] = String(1 + Math.floor(rand() * 25));
        row.region = regions[mi % regions.length];
        row[FIELDS.units] = u;
        row[FIELDS.sales] = Math.round(u * price * 100) / 100;
        row[DATE_FIELD] = new Date(asOf.getTime() - daysAgo * 864e5).toISOString().slice(0, 10);
        rows.push(row);
      }
    });
  }
  return rows;
}

function rowMatches(row, q, ranges) {
  var ok = Object.keys(q.filters).every(function (field) {
    var sel = q.filters[field];
    return !sel.length || sel.indexOf(String(row[field])) !== -1;
  });
  return ok && (!ranges || inRange(row, ranges.ty) || inRange(row, ranges.ly));
}

var loadMode = "sql";
var SQL_ROW_CAP = 1000000;

function fetchRows(q, ranges) {
  if (!hasDomo()) {
    return Promise.resolve(
      sampleRows().filter(function (r) {
        return rowMatches(r, q, ranges);
      })
    );
  }
  if (loadMode === "raw") return fetchRaw(q, ranges);
  var sql = buildSql(q, ranges);
  if (resultCache[sql]) return Promise.resolve(resultCache[sql]);
  return runSql(sql).then(function (resp) {
    var rows = toRows(resp);
    remember(sql, rows);
    return rows;
  }, function (err) {
    if (window.console) console.error("UPC Sales vs Last Year query failed", sql, err);
    throw err;
  });
}

var RESULT_CACHE_MAX = 12;
var resultCache = {};
var resultOrder = [];
function remember(sql, rows) {
  if (!resultCache[sql]) resultOrder.push(sql);
  resultCache[sql] = rows;
  while (resultOrder.length > RESULT_CACHE_MAX) delete resultCache[resultOrder.shift()];
}

function fetchWithRecovery(q, ranges) {
  return fetchRows(q, ranges).catch(function (err) {
    if (!hasDomo() || table.diagnosed) throw err;
    if (!table.problems.stores) {
      table.problems.stores = "Store counts couldn’t be calculated (" + errorText(err) + ").";
      table.storesGuess = true;
      return fetchRows(q, ranges).catch(function () {
        delete table.problems.stores;
        table.storesGuess = false;
        return recoverColumns(q, ranges);
      });
    }
    return recoverColumns(q, ranges);
  });
}

function recoverColumns(q, ranges) {
  return diagnoseColumns().then(function (sqlWorks) {
    if (!sqlWorks) loadMode = "raw";
    if (table.problems.member) {
      throw new Error("The member column “" + FIELDS.member + "” can’t be read, so member totals can’t be worked out.");
    }
    return fetchRows(q, ranges).catch(function (retryErr) {
      if (loadMode === "raw") throw retryErr;
      throw new Error(
        "Domo couldn’t return this selection (" + errorText(retryErr) + "). " +
        "Try a shorter POS Period or fewer filter values."
      );
    });
  });
}

var tableToken = 0;
function loadTable() {
  var s = UPCReport.getState();
  var ranges = periodRanges(s.period);
  var token = ++tableToken;
  closeFilter(false);
  if (table.storesGuess) {
    delete table.problems.stores;
    table.storesGuess = false;
  }
  table.loading = true;
  table.error = null;
  renderTable();

  if (!ranges) {
    table.loading = false;
    table.items = [];
    table.error = "Pick a POS Period to compare with last year.";
    renderTable();
    return;
  }

  fetchWithRecovery(s, ranges)
    .then(function (rows) {
      if (token !== tableToken) return;
      if (loadMode === "sql" && hasDomo() && rows.length >= SQL_ROW_CAP) {
        throw new Error("this selection has more than " + SQL_ROW_CAP.toLocaleString("en-US") +
          " item-and-member rows. Pick fewer business units or a shorter POS Period");
      }
      table.items = pivot(rows, ranges);
      table.ranges = ranges;
      table.partial = loadMode === "raw" && rows.length >= RAW_LIMIT;
      table.shown = PAGE_SIZE;
      table.loading = false;
      renderTable();
    })
    .catch(function (err) {
      if (token !== tableToken) return;
      if (window.console) console.error("UPC Sales vs Last Year table could not load", err);
      table.loading = false;
      var text = errorText(err);
      if (text.indexOf("DA0008") !== -1) {
        text += " Fix: remove or correct that column in manifest.json → fields, then republish.";
      }
      table.error = "Couldn’t load the table: " + text;
      renderTable();
    });
}


function active(m, sfx) {
  return m["sales" + sfx] !== 0 || m["units" + sfx] !== 0;
}
function columnProblem(col) {
  if (table.problems[col.key]) return table.problems[col.key];
  if (/^abcSales/.test(col.key)) return table.problems.sales || table.problems.member || null;
  if (/^units/.test(col.key)) return table.problems.units || table.problems.member || null;
  if (/^members/.test(col.key)) return table.problems.member || null;
  if (/^stores/.test(col.key)) return table.problems.stores || table.problems.member || null;
  if (/^retail/.test(col.key)) return table.problems.sales || table.problems.units || table.problems.member || null;
  return null;
}

function cellValue(item, col) {
  if (col.blank || columnProblem(col)) return null;
  if (!col.type) return item.values[col.key];
  if (col.type === "pct") {
    var ty = cellValue(item, MEASURE_BY_KEY[col.ty]);
    var ly = cellValue(item, MEASURE_BY_KEY[col.ly]);
    if (ty == null || ly == null || !ly) return null;
    return ((ty - ly) / Math.abs(ly)) * 100;
  }
  var sfx = /Ty$/.test(col.key) ? "Ty" : "Ly";
  var keys = Object.keys(item.byMember);
  if (col.type === "avg") {
    var s = 0;
    var u = 0;
    keys.forEach(function (k) {
      s += item.byMember[k]["sales" + sfx];
      u += item.byMember[k]["units" + sfx];
    });
    return u > 0 ? s / u : null;
  }
  if (/^stores/.test(col.key)) {
    return keys.reduce(function (sum, k) {
      var m = item.byMember[k];
      return sum + m["stores" + sfx] + Object.keys(m.storeSet[sfx]).length;
    }, 0);
  }
  if (col.type === "count") {
    return keys.filter(function (k) {
      return active(item.byMember[k], sfx);
    }).length;
  }
  var field = col.type === "money" ? "sales" + sfx : "units" + sfx;
  return keys.reduce(function (sum, k) {
    return sum + item.byMember[k][field];
  }, 0);
}

function sortedItems() {
  var col = allColumns().filter(function (c) {
    return c.key === table.sortKey;
  })[0];
  var items = applyColFilters(table.items, null).slice();
  if (!col) return items;
  var dir = table.sortDir === "asc" ? 1 : -1;
  var numeric = !!col.type;
  return items.sort(function (a, b) {
    var x = cellValue(a, col);
    var y = cellValue(b, col);
    if (numeric) {
      if (x == null && y == null) return 0;
      if (x == null) return 1;
      if (y == null) return -1;
      return (toNumber(x) - toNumber(y)) * dir;
    }
    return String(x == null ? "" : x).localeCompare(String(y == null ? "" : y), undefined, { numeric: true }) * dir;
  });
}

var moneyFmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
var numFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
var pctFmt = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

var EMPTY = '<span class="t-empty">–</span>';

function formatCell(value, col) {
  if (!col.type) return value == null || value === "" ? EMPTY : escapeHtml(value);
  if (col.type === "pct") {
    if (value == null) return EMPTY;
    var r = Math.round(value * 10) / 10;
    if (r === 0) return '<span class="t-pct">0.0%</span>';
    return '<span class="t-pct ' + (r > 0 ? "is-up" : "is-down") + '">' + (r > 0 ? "+" : "−") + pctFmt.format(Math.abs(r)) + "%</span>";
  }
  if (value == null || value === 0) return EMPTY;
  if (col.type === "money" || col.type === "avg") return moneyFmt.format(value);
  return numFmt.format(value);
}

function breakdown(item, col) {
  var field = /Ty$/.test(col.key) ? "salesTy" : "salesLy";
  return Object.keys(item.byMember)
    .filter(function (k) {
      return item.byMember[k][field] !== 0;
    })
    .sort(function (a, b) {
      return item.byMember[b][field] - item.byMember[a][field];
    })
    .map(function (k) {
      return k + ": " + moneyFmt.format(item.byMember[k][field]);
    })
    .join("\n");
}

function shortRange(r) {
  return formatDate(r.from) + " – " + formatDate(r.to);
}


var NO_FILTER_KEYS = ["abcItemId", "upc"];
var BLANK_TEXT = "(Blanks)";
var FILTER_LIST_MAX = 300;
var FUNNEL_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8.5V19l-4 2v-7.5z" /></svg>';

function isFilterable(c) {
  return !c.type && !c.blank && NO_FILTER_KEYS.indexOf(c.key) === -1;
}

function filterKey(v) {
  return v == null || v === "" ? "" : String(v);
}

function filterLabel(key) {
  return key === "" ? BLANK_TEXT : key;
}

function columnByKey(key) {
  return allColumns().filter(function (c) {
    return c.key === key;
  })[0];
}

function activeFilterKeys() {
  return Object.keys(table.colFilters);
}

function applyColFilters(items, skipKey) {
  var checks = activeFilterKeys()
    .filter(function (k) {
      return k !== skipKey;
    })
    .map(function (k) {
      var allowed = Object.create(null);
      table.colFilters[k].forEach(function (v) {
        allowed[v] = true;
      });
      return { key: k, allowed: allowed };
    });
  if (!checks.length) return items;
  return items.filter(function (item) {
    for (var i = 0; i < checks.length; i++) {
      if (checks[i].allowed[filterKey(item.values[checks[i].key])] !== true) return false;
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
  applyColFilters(table.items, col.key).forEach(function (item) {
    var k = filterKey(item.values[col.key]);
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
  var cols = allColumns();
  var problems = cols.map(function (c) {
    return columnProblem(c);
  });
  var problemCount = problems.filter(Boolean).length;

  function attrs(i) {
    var c = cols[i];
    var cls = "";
    if (c.type) cls += " is-num";
    if (c.group) cls += " grp-" + c.group;
    if (/Ty$/.test(c.key) && c.group) cls += " is-group-start";
    if (problems[i]) cls += " is-problem";
    return ' class="' + cls.trim() + '" style="width:' + c.width + "px;min-width:" + c.width + 'px;"';
  }

  function headCell(c, i, span) {
    var sorted = table.sortKey === c.key;
    var aria = sorted ? (table.sortDir === "asc" ? "ascending" : "descending") : "none";
    if (problems[i]) {
      return (
        "<th" + attrs(i) + span + ' title="' + escapeHtml(problems[i]) + '">' +
        '<span class="t-sort is-static"><span class="t-warn" aria-hidden="true">!</span>' +
        '<span class="t-sort__label">' + headerLabel(c.label) + "</span></span></th>"
      );
    }
    if (c.blank) {
      return "<th" + attrs(i) + span + '><span class="t-sort is-static"><span class="t-sort__label">' + headerLabel(c.label) + "</span></span></th>";
    }
    var sortBtn =
      '<button type="button" class="t-sort" data-sort="' + escapeHtml(c.key) + '">' +
      '<span class="t-sort__label">' + headerLabel(c.label) + "</span>" +
      '<span class="t-sort__icon" aria-hidden="true">' + (sorted ? (table.sortDir === "asc" ? "▲" : "▼") : "") + "</span>" +
      "</button>";
    return (
      "<th" + attrs(i) + span + ' aria-sort="' + aria + '">' +
      (isFilterable(c) ? '<div class="t-head">' + sortBtn + filterButton(c) + "</div>" : sortBtn) +
      "</th>"
    );
  }

  var row1 = "";
  var row2 = "";
  cols.forEach(function (c, i) {
    if (!c.group) {
      row1 += headCell(c, i, ' rowspan="2"');
      return;
    }
    if (!cols[i - 1] || cols[i - 1].group !== c.group) {
      var span = cols.filter(function (x) { return x.group === c.group; }).length;
      row1 += '<th class="t-group grp-' + c.group + ' is-group-start" colspan="' + span + '" scope="colgroup">' +
        escapeHtml(GROUPS[c.group]) + "</th>";
    }
    row2 += headCell(c, i, "");
  });

  var body = "";
  var items = [];
  if (!table.loading && !table.error) {
    items = sortedItems();
    body = items
      .slice(0, table.shown)
      .map(function (item) {
        return (
          "<tr>" +
          cols
            .map(function (c, i) {
              var v = cellValue(item, c);
              var other = !c.type && item.others[c.key];
              var tipText = v == null ? "" : String(v) + (other ? "\nAlso recorded as: " + other.slice(0, 8).join("; ") + (other.length > 8 ? "; …" : "") : "");
              var title = !c.type && v != null ? ' title="' + escapeHtml(tipText) + '"' : "";
              if (c.type === "money" && v) title = ' title="' + escapeHtml(breakdown(item, c)) + '"';
              if (c.type === "pct" && v == null && cellValue(item, MEASURE_BY_KEY[c.ty])) title = ' title="No last-year value to compare with"';
              return "<td" + attrs(i) + title + ">" + formatCell(v, c) + (other ? '<span class="t-more-vals" aria-hidden="true">+' + other.length + "</span>" : "") + "</td>";
            })
            .join("") +
          "</tr>"
        );
      })
      .join("");
  }

  var status = "";
  if (table.loading) status = '<div class="t-status">Loading…</div>';
  else if (table.error) status = '<div class="t-status is-error">' + escapeHtml(table.error) + "</div>";
  else if (!items.length && table.items.length) status = '<div class="t-status">No items match the column filters.</div>';
  else if (!items.length) status = '<div class="t-status">No items match these filters.</div>';

  var filterCount = activeFilterKeys().length;
  var filterNote = "";
  if (filterCount) {
    filterNote =
      '<span class="t-note">' + filterCount + (filterCount === 1 ? " column filter" : " column filters") + " on</span>" +
      '<button type="button" class="t-clearf" data-action="clear-colfilters">Clear column filters</button>';
  }

  var problemNote = "";
  if (problemCount) {
    problemNote =
      '<span class="t-note is-problem"><span class="t-warn" aria-hidden="true">!</span>' + problemCount +
      (problemCount === 1 ? " column is" : " columns are") +
      " unavailable. Hover a red header for the reason.</span>";
  }
  if (table.partial) {
    problemNote += '<span class="t-note is-problem">Showing the first ' + numFmt.format(RAW_LIMIT) +
      " rows only; totals may be incomplete.</span>";
  }

  var excludedNote = "";
  var exNames = Object.keys(table.excluded || {});
  if (!table.loading && !table.error && exNames.length) {
    var exTy = 0;
    var exLy = 0;
    exNames.forEach(function (n) {
      exTy += table.excluded[n].salesTy;
      exLy += table.excluded[n].salesLy;
    });
    var exTip = exNames.map(function (n) {
      return n + ": " + moneyFmt.format(table.excluded[n].salesTy) + " this year, " + moneyFmt.format(table.excluded[n].salesLy) + " last year";
    }).join("\n");
    excludedNote = '<span class="t-note" title="' + escapeHtml(exTip) + '">Not counted (not one of the ' + MEMBERS.length + " members): " +
      moneyFmt.format(exTy) + " this year, " + moneyFmt.format(exLy) + " last year from " + exNames.length +
      (exNames.length === 1 ? " other name" : " other names") + " – hover for the list</span>";
  }
  if (table.problems.memberId && !table.loading) {
    excludedNote = '<span class="t-note is-problem">Member number column unavailable, so totals include every member name in the data.</span>';
  }

  var periodNote = "";
  if (table.ranges && !table.loading && !table.error) {
    periodNote = '<span class="t-note">This Year: ' + escapeHtml(shortRange(table.ranges.ty)) +
      " · Last Year: " + escapeHtml(shortRange(table.ranges.ly)) + "</span>";
  }

  var more = "";
  if (items.length > table.shown) {
    more =
      '<div class="t-more"><button type="button" class="t-more__btn" data-action="more">Show ' +
      numFmt.format(Math.min(PAGE_SIZE, items.length - table.shown)) + " more</button>" +
      '<span class="t-more__count">Showing ' + numFmt.format(table.shown) + " of " + numFmt.format(items.length) + "</span></div>";
  }

  var oldWrap = tEls.slot.querySelector(".t-wrap");
  var scrollLeft = oldWrap ? oldWrap.scrollLeft : 0;
  var scrollTop = oldWrap ? oldWrap.scrollTop : 0;

  tEls.slot.className = "table-card";
  tEls.slot.innerHTML =
    '<div class="t-toolbar">' +
    '<span class="t-count">' + (table.loading ? "" :
      numFmt.format(items.length) + (filterCount ? " of " + numFmt.format(table.items.length) : "") +
      (items.length === 1 && !filterCount ? " item" : " items")) + "</span>" +
    filterNote +
    periodNote +
    excludedNote +
    problemNote +
    "</div>" +
    '<div class="t-wrap"><table class="t">' +
    "<thead><tr>" + row1 + '</tr><tr class="t-subhead">' + row2 + "</tr></thead>" +
    "<tbody>" + body + "</tbody>" +
    "</table>" + status + "</div>" +
    more;

  tEls.exportBtn.disabled = table.loading || !!table.error || !items.length;

  var wrap = tEls.slot.querySelector(".t-wrap");
  wrap.scrollLeft = scrollLeft;
  wrap.scrollTop = scrollTop;
  var group = wrap.querySelector("th.t-group");
  if (group) {
    var top = group.offsetHeight;
    [].forEach.call(wrap.querySelectorAll(".t-subhead th"), function (th) {
      th.style.top = top + "px";
    });
  }
}


var filterTimer;
UPCReport.onChange(function () {
  clearTimeout(filterTimer);
  filterTimer = setTimeout(loadTable, 250);
});

function csvCell(value, isText) {
  if (value == null) return "";
  var s = String(value);
  if (isText && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function exportCsv() {
  var cols = allColumns();
  var items = sortedItems();
  var header = cols.map(function (c) {
    return csvCell(fullLabel(c), true);
  });
  var lines = [header.join(",")];
  items.forEach(function (item) {
    var out = cols.map(function (c) {
      var v = cellValue(item, c);
      if (c.type === "pct") return v == null ? "" : String(Math.round(toNumber(v) * 10) / 10);
      if (c.type) return v == null ? "" : String(Math.round(toNumber(v) * 100) / 100);
      if (c.code && v != null && /^\d+$/.test(String(v))) return '"=""' + v + '"""';
      return csvCell(v, true);
    });
    lines.push(out.join(","));
  });
  var stamp = new Date().toISOString().slice(0, 10);
  var name = "UPC-Sales-vs-Last-Year_" + stamp + ".csv";
  name = POSExport.save(lines, name);
  showToast("Exported " + numFmt.format(items.length) + (items.length === 1 ? " row" : " rows") + " to " + name);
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
      var col = allColumns().filter(function (c) { return c.key === key; })[0];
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

UPCReport.ready.then(loadTable);
