
var FIELDS = {
  member: "memberName",
  memberId: "memberNumber",
  sales: "retailDollarsSold",
  units: "qtySold"
};

var ITEM_COLUMNS = [
  { key: "businessUnit", label: "POS\nBusiness Unit", field: "businessUnit", width: 100 },
  { key: "department", label: "POS\nDepartment", field: "department", width: 105 },
  { key: "class", label: "POS\nClass", field: "class", width: 85 },
  { key: "subclass", label: "POS\nSubclass", field: "subclass", width: 95 },
  { key: "programName", label: "Program\nName", field: "programName", width: 110 },
  { key: "abcItemId", label: "ABC Item ID", field: "abcItemId", width: 95, code: true },
  { key: "abcItemStatus", label: "ABC Item Status", field: "abcItemStatus", width: 90 },
  { key: "onHand", label: "Main DC On Hand Units", field: "leesSummitOnHandUnits", width: 80, type: "units", agg: "max" },
  { key: "supplierItemNumber", label: "POS\nSupplier\nItem #", field: "supplierItemNumber", width: 95, code: true },
  { key: "upc", label: "UPC", field: "upc", width: 120, code: true },
  { key: "itemDescription", label: "POS\nItem\nDescription", field: "itemDescription", width: 165 },
  { key: "brand", label: "POS\nBrand\nName", field: "brand", width: 105 },
  { key: "supplierName", label: "POS\nSupplier\nName", field: "supplierName", width: 125 }
];

var HIERARCHY_GROUPS = [
  { key: "hierarchy", label: "Hierarchy", title: "Business Unit, Department, Class, Subclass" },
  { key: "item", label: "Item Details", title: "Supplier Name, Supplier Item #, Brand Name, Item Description" }
];
var HIERARCHY_PARTS = [
  { key: "businessUnit", label: "Business Unit", group: "hierarchy" },
  { key: "department", label: "Department", group: "hierarchy" },
  { key: "class", label: "Class", group: "hierarchy" },
  { key: "subclass", label: "Subclass", group: "hierarchy" },
  { key: "supplierName", label: "Supplier Name", group: "item" },
  { key: "supplierItemNumber", label: "Supplier Item #", group: "item" },
  { key: "brand", label: "Brand Name", group: "item" },
  { key: "itemDescription", label: "Item Description", group: "item" }
];

var MEMBERS = [
  { label: "Member A", short: "Member A", id: "100101" },
  { label: "Member C", short: "Member C", id: "100103" },
  { label: "Member D", short: "Member D", id: "100104" },
  { label: "Member E", short: "Member E", id: "100105" },
  { label: "Member F", short: "Country\nSupplier", id: "100106" },
  { label: "Member G", short: "Member G", id: "100107" },
  { label: "Member N", short: "Member N", id: "100114" },
  { label: "Member P", short: "Member P", id: "100116" },
  { label: "Member Q", short: "Member Q", id: "100117" },
  { label: "Member T", short: "Member T", id: "100120" },
  { label: "Member U", short: "Member U", id: "100121" },
  { label: "Member W", short: "Member W", id: "100123" }
].map(function (m) {
  return { label: m.label, short: m.short || m.label, id: m.id, value: m.label, disabled: m.disabled || null };
}).sort(function (a, b) {
  return a.label.localeCompare(b.label, "en", { sensitivity: "base" });
});

var MEMBER_BY_ID = {};
MEMBERS.forEach(function (m) {
  if (m.id) MEMBER_BY_ID[String(m.id).trim()] = m.value;
});


var NAME_NOISE = ["inc", "llc", "lp", "llp", "co", "company", "corp", "corporation", "ltd", "the", "and"];

function nameTokens(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(function (t) {
      return t && NAME_NOISE.indexOf(t) === -1;
    });
}

function tokenMatches(a, b) {
  if (a === b) return true;
  if (a.length < 3 || b.length < 3) return false;
  return a.indexOf(b) === 0 || b.indexOf(a) === 0;
}

var memberCache = {};

function resolveMember(row) {
  if (FIELDS.memberId) {
    var id = String(row[FIELDS.memberId] == null ? "" : row[FIELDS.memberId]).trim();
    if (MEMBER_BY_ID.hasOwnProperty(id)) return MEMBER_BY_ID[id];
  }
  var name = row[FIELDS.member];
  var cacheKey = String(name);
  if (cacheKey in memberCache) return memberCache[cacheKey];

  var dataTokens = nameTokens(name);
  var candidates = MEMBERS.filter(function (m) {
    return !m.id && !m.disabled;
  });
  function covers(outer, inner) {
    return inner.length && inner.every(function (w) {
      return outer.some(function (d) {
        return tokenMatches(w, d);
      });
    });
  }

  var best = null;
  var bestSize = 0;
  candidates.forEach(function (m) {
    var want = nameTokens(m.label);
    if (covers(dataTokens, want) && want.length > bestSize) {
      best = m.value;
      bestSize = want.length;
    }
  });

  if (!best) {
    var short = candidates.filter(function (m) {
      return covers(nameTokens(m.label), dataTokens);
    });
    if (short.length === 1) best = short[0].value;
  }

  memberCache[cacheKey] = best;
  return best;
}

function memberFields() {
  return FIELDS.memberId ? [FIELDS.member, FIELDS.memberId] : [FIELDS.member];
}

var MEMBER_WIDTH = 120;
var SUMMARY_WIDTH = 105;
var PAGE_SIZE = 200;
var MIN_SCROLL_WIDTH = MEMBER_WIDTH * 2;

var table = {
  items: [],
  sortKey: "businessUnit",
  sortDir: "asc",
  shown: PAGE_SIZE,
  freeze: false,
  hiddenGroups: {},
  version: 0,
  sorted: null,
  colFilters: {},
  filterVersion: 0,
  filtered: null,
  loading: false,
  error: null,
  problems: {},
  partial: false,
  diagnosed: false
};

var RAW_LIMIT = 50000;

var tEls = {
  slot: document.getElementById("table-slot"),
  exportBtn: document.getElementById("export-csv")
};

function headerLabel(label) {
  return escapeHtml(label).replace(/\n/g, "<br>");
}

function measureWord(measure) {
  return measure === "units" ? "Units" : "Sales";
}

function allColumns(measure) {
  var word = measureWord(measure);
  return ITEM_COLUMNS.map(function (c) {
    return Object.assign({ frozen: true }, c);
  })
    .concat([
      { key: "total", label: "ABC Member Total " + word, width: SUMMARY_WIDTH, type: "measure", frozen: true },
      { key: "memberCount", label: "Count of Member Contributing to ABC Total " + word, width: SUMMARY_WIDTH, type: "count", frozen: true }
    ])
    .concat(
      MEMBERS.map(function (m) {
        return { key: "m:" + m.value, label: m.short, member: m.value, width: MEMBER_WIDTH, type: "measure", problem: m.disabled };
      })
    );
}

function columnGroup(key) {
  var part = HIERARCHY_PARTS.filter(function (p) {
    return p.key === key;
  })[0];
  return part ? part.group : null;
}

function screenColumns(measure) {
  return allColumns(measure).filter(function (c) {
    var g = columnGroup(c.key);
    return !g || !table.hiddenGroups[g];
  });
}


function queriedColumns() {
  return ITEM_COLUMNS.filter(function (c) {
    return !c.blank && !table.problems[c.key];
  });
}

function measureFields() {
  return ["sales", "units"]
    .filter(function (k) {
      return !table.problems[k];
    })
    .map(function (k) {
      return FIELDS[k];
    });
}

function groupFields() {
  return queriedColumns().filter(function (c) {
    return !c.agg;
  }).map(function (c) {
    return c.field;
  });
}

function requiredFields() {
  return queriedColumns().map(function (c) {
    return c.field;
  }).concat(memberFields(), measureFields());
}

function sqlName(name) {
  return "`" + String(name).replace(/`/g, "``") + "`";
}

function sqlValue(value) {
  return "'" + String(value).replace(/'/g, "''") + "'";
}

function sqlLiteral(value) {
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return sqlValue(value);
}

function nextDay(ymd) {
  var p = ymd.split("-");
  var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + 1));
  return d.toISOString().slice(0, 10);
}

function sqlWhere(q) {
  var filters = q.filters;
  var parts = Object.keys(filters)
    .filter(function (field) {
      return filters[field].length;
    })
    .map(function (field) {
      return sqlName(field) + " IN (" + filters[field].map(sqlValue).join(", ") + ")";
    });
  (q.computed || []).forEach(function (c) {
    if (c.rule === "notNull" && c.values.length === 1) {
      parts.push(sqlName(c.field) + (c.values[0] === "Yes" ? " IS NOT NULL" : " IS NULL"));
    }
  });
  var p = q.period;
  if (p && p.range) {
    parts.push(sqlName(p.field) + " >= " + sqlValue(p.from) + " AND " + sqlName(p.field) + " < " + sqlValue(nextDay(p.to)));
  } else if (p) {
    parts.push(sqlName(p.field) + " = " + sqlLiteral(p.value));
  }
  return parts.length ? " WHERE " + parts.join(" AND ") : "";
}

var WIDE_MEMBERS = MEMBERS.filter(function (m) {
  return m.id;
});
function canQueryWide() {
  return !!FIELDS.memberId && !table.problems.memberId && WIDE_MEMBERS.length === MEMBERS.length;
}

function wideAlias(measureKey, i) {
  return (measureKey === "sales" ? "s" : "u") + i;
}

function buildWideSql(q) {
  var groups = groupFields().map(sqlName);
  var aggs = queriedColumns()
    .filter(function (c) {
      return c.agg;
    })
    .map(function (c) {
      return c.agg.toUpperCase() + "(" + sqlName(c.field) + ") AS " + sqlName(c.field);
    });
  var sums = [];
  ["sales", "units"].forEach(function (k) {
    if (table.problems[k]) return;
    WIDE_MEMBERS.forEach(function (m, i) {
      sums.push(
        "SUM(CASE WHEN " + sqlName(FIELDS.memberId) + " = " + sqlValue(String(m.id).trim()) +
        " THEN " + sqlName(FIELDS[k]) + " ELSE 0 END) AS " + wideAlias(k, i)
      );
    });
  });
  return (
    "SELECT " + groups.concat(aggs, sums).join(", ") +
    " FROM " + sqlName(DATASET) +
    sqlWhere(q) +
    " GROUP BY " + groups.join(", ")
  );
}

function buildMemberSql(q) {
  var m = memberFields().map(sqlName);
  return "SELECT " + m.join(", ") + " FROM " + sqlName(DATASET) + sqlWhere(q) + " GROUP BY " + m.join(", ");
}

function itemsFromWide(rows) {
  return rows.map(function (row) {
    var item = { values: {}, sales: {}, units: {} };
    ITEM_COLUMNS.forEach(function (c) {
      if (c.blank || table.problems[c.key]) item.values[c.key] = null;
      else if (c.agg) item.values[c.key] = row[c.field] == null ? null : toNumber(row[c.field]);
      else item.values[c.key] = row[c.field];
    });
    WIDE_MEMBERS.forEach(function (m, i) {
      item.sales[m.value] = toNumber(row[wideAlias("sales", i)]);
      item.units[m.value] = toNumber(row[wideAlias("units", i)]);
    });
    return item;
  });
}

function buildSql(q) {
  var groups = groupFields().concat(memberFields()).map(sqlName);
  var aggs = queriedColumns()
    .filter(function (c) {
      return c.agg;
    })
    .map(function (c) {
      return c.agg.toUpperCase() + "(" + sqlName(c.field) + ") AS " + sqlName(c.field);
    });
  var sums = measureFields().map(function (f) {
    return "SUM(" + sqlName(f) + ") AS " + sqlName(f);
  });
  return (
    "SELECT " + groups.concat(aggs, sums).join(", ") +
    " FROM " + sqlName(DATASET) +
    sqlWhere(q) +
    " GROUP BY " + groups.join(", ")
  );
}

function runSql(sql) {
  return domo.post("/sql/v1/" + DATASET, sql, { contentType: "text/plain" });
}

function fetchRaw(q) {
  var fields = requiredFields();
  if (q.period) fields = fields.concat(q.period.field);
  var url = "/data/v1/" + DATASET + "?fields=" + encodeURIComponent(fields.join(",")) + "&limit=" + RAW_LIMIT;
  return domo.get(url).then(function (resp) {
    return toRows(resp).filter(function (r) {
      return rowMatches(r, q);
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

function checkMemberNames(rows) {
  var matched = {};
  var unmatched = {};
  var mapping = {};
  rows.forEach(function (r) {
    var name = r[FIELDS.member];
    var label = resolveMember(r);
    var shown = String(name) + (FIELDS.memberId ? " (#" + r[FIELDS.memberId] + ")" : "");
    if (label) matched[label] = true;
    else if (name != null && name !== "") unmatched[shown] = true;
    mapping[shown] = label || "(no column)";
  });
  if (window.console && console.table) console.table(mapping);

  var leftovers = Object.keys(unmatched);
  if (!leftovers.length) return;
  MEMBERS.forEach(function (m) {
    if (!matched[m.value]) {
      markProblem(
        "m:" + m.value,
        "No member in the data matched “" + m.label + "”. Unmatched members in the data: " + leftovers.join("; ") + "."
      );
    }
  });
}

function toNumber(v) {
  var n = Number(v);
  return isFinite(n) ? n : 0;
}

function pivot(rows) {
  var dims = groupFields();
  var map = {};
  var list = [];
  rows.forEach(function (row) {
    var key = dims
      .map(function (f) {
        return row[f] == null ? "" : String(row[f]);
      })
      .join("\u0001");
    var item = map[key];
    if (!item) {
      item = { values: {}, sales: {}, units: {} };
      ITEM_COLUMNS.forEach(function (c) {
        item.values[c.key] = c.agg || c.blank || table.problems[c.key] ? null : row[c.field];
      });
      map[key] = item;
      list.push(item);
    }
    ITEM_COLUMNS.forEach(function (c) {
      if (c.agg && !table.problems[c.key] && row[c.field] != null) {
        var v = toNumber(row[c.field]);
        item.values[c.key] = item.values[c.key] == null ? v : Math.max(item.values[c.key], v);
      }
    });
    var member = resolveMember(row) || "?" + row[FIELDS.member];
    item.sales[member] = (item.sales[member] || 0) + toNumber(row[FIELDS.sales]);
    item.units[member] = (item.units[member] || 0) + toNumber(row[FIELDS.units]);
  });
  return list;
}

function sampleRows() {
  var seed = 7;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  var units = ["Business Unit A", "Business Unit B", "Business Unit C"];
  var depts = ["Department 1", "Department 2", "Department 3", "Department 4"];
  var programs = ["Program 1", "Program 2", "Program 3", "Program 4"];
  var brands = ["Brand North", "Brand South", "Brand East", "Brand West", "Brand Central"];
  var statuses = ["Active", "Discontinued", "Seasonal"];
  var rows = [];
  for (var i = 0; i < 80; i++) {
    var item = {
      businessUnit: units[i % 3],
      department: depts[i % 4],
      class: "Class " + ((i % 6) + 1),
      subclass: "Subclass " + ((i % 9) + 1),
      programName: programs[i % 4],
      itemBarcode: i % 5 === 4 ? null : "ABC-" + (10000 + i * 37),
      abcItemId: i % 5 === 4 ? null : String(60000000 + i),
      abcItemStatus: statuses[i % 3],
      supplierItemNumber: "SUP-" + (5000 + i * 13),
      upc: String(100000000000 + i * 7919),
      itemDescription: "Sample Item " + (i + 1) + " Description",
      brand: brands[i % 5],
      supplierName: "Sample Supplier " + ((i % 7) + 1)
    };
    var onHand = Math.round(rand() * 900);
    MEMBERS.forEach(function (m) {
      if (rand() < 0.3) return;
      var u = Math.round(rand() * 400);
      var row = Object.assign({}, item);
      row[FIELDS.member] = m.value;
      if (FIELDS.memberId) row[FIELDS.memberId] = m.id;
      row[FIELDS.units] = u;
      row[FIELDS.sales] = Math.round(u * (5 + rand() * 40));
      row.leesSummitOnHandUnits = onHand;
      var daysAgo = Math.floor(rand() * 300);
      row.transactionDate = new Date(Date.now() - daysAgo * 864e5).toISOString().slice(0, 10);
      row.lastWeek = daysAgo < 7 ? "Y" : "N";
      row.last90Days = daysAgo < 90 ? "Y" : "N";
      row.ytd = "Y";
      rows.push(row);
    });
  }
  return rows;
}

function rowMatches(row, q) {
  var ok = Object.keys(q.filters).every(function (field) {
    var sel = q.filters[field];
    return !sel.length || sel.indexOf(String(row[field])) !== -1;
  });
  ok = ok && (q.computed || []).every(function (c) {
    if (c.rule !== "notNull" || c.values.length !== 1) return true;
    var present = row[c.field] != null;
    return c.values[0] === "Yes" ? present : !present;
  });
  var p = q.period;
  if (!ok || !p) return ok;
  if (p.range) {
    var d = String(row[p.field] || "").slice(0, 10);
    return d >= p.from && d <= p.to;
  }
  return String(row[p.field]) === String(p.value);
}

var loadMode = "sql";

var SQL_ROW_CAP = 1000000;
function checkRowCap(rows) {
  if (rows.length >= SQL_ROW_CAP) {
    var e = new Error("this selection has more than " + SQL_ROW_CAP.toLocaleString("en-US") +
      " rows. Pick fewer business units or a shorter POS Period");
    e.rowCap = true;
    throw e;
  }
}

function itemsFromLong(rows, partial) {
  checkMemberNames(rows);
  return { items: pivot(rows), partial: !!partial };
}

function fetchRows(q) {
  if (!hasDomo()) {
    return Promise.resolve(
      itemsFromLong(sampleRows().filter(function (r) {
        return rowMatches(r, q);
      }))
    );
  }
  if (loadMode === "raw") {
    return fetchRaw(q).then(function (rows) {
      return itemsFromLong(rows, rows.length >= RAW_LIMIT);
    });
  }
  if (canQueryWide()) {
    var wideSql = buildWideSql(q);
    var names = runSql(buildMemberSql(q)).then(toRows).then(checkMemberNames, function () {});
    return Promise.all([
      runSql(wideSql).then(toRows, function (err) {
        if (window.console) console.error("UPC table query failed", wideSql, err);
        throw err;
      }),
      names
    ]).then(function (res) {
      checkRowCap(res[0]);
      return { items: itemsFromWide(res[0]), partial: false };
    });
  }
  var sql = buildSql(q);
  return runSql(sql).then(function (resp) {
    var rows = toRows(resp);
    checkRowCap(rows);
    return itemsFromLong(rows);
  }, function (err) {
    if (window.console) console.error("UPC table query failed", sql, err);
    throw err;
  });
}

function fetchWithRecovery(q) {
  return fetchRows(q).catch(function (err) {
    if (!hasDomo() || table.diagnosed || err.rowCap) throw err;
    return diagnoseColumns().then(function (sqlWorks) {
      if (!sqlWorks) loadMode = "raw";
      if (table.problems.member) {
        throw new Error("The member column “" + FIELDS.member + "” can’t be read, so members can’t be split into columns.");
      }
      return fetchRows(q).catch(function (retryErr) {
        if (loadMode === "raw") throw retryErr;
        throw new Error(
          "Domo couldn’t return this selection (" + errorText(retryErr) + "). " +
          "Try a shorter POS Period or fewer filter values."
        );
      });
    });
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

  fetchWithRecovery(s)
    .then(function (res) {
      if (token !== tableToken) return;
      table.items = res.items;
      table.version++;
      table.partial = res.partial;
      table.shown = PAGE_SIZE;
      table.loading = false;
      renderTable();
    })
    .catch(function (err) {
      if (token !== tableToken) return;
      if (window.console) console.error("UPC table could not load", err);
      table.loading = false;
      var text = errorText(err);
      if (text.indexOf("DA0008") !== -1) {
        text += " Fix: remove or correct that column in manifest.json → fields, then republish.";
      }
      table.error = "Couldn’t load the table: " + text;
      renderTable();
    });
}


function columnProblem(col, measure) {
  if (col.problem) return col.problem;
  if (table.problems[col.key]) return table.problems[col.key];
  if ((col.member || col.key === "total" || col.key === "memberCount") && !col.blank) {
    return table.problems[measure] || table.problems.member || null;
  }
  return null;
}

var PARTICIPATING = MEMBERS.filter(function (m) {
  return !m.disabled;
}).map(function (m) {
  return m.value;
});

function participating() {
  return PARTICIPATING;
}

function cellValue(item, col, measure) {
  if (col.blank || columnProblem(col, measure)) return null;
  var byMember = item[measure];
  if (col.member) return byMember[col.member] || 0;
  if (col.key === "total") {
    return participating().reduce(function (sum, m) {
      return sum + (byMember[m] || 0);
    }, 0);
  }
  if (col.key === "memberCount") {
    return participating().filter(function (m) {
      return (byMember[m] || 0) > 0;
    }).length;
  }
  return item.values[col.key];
}

function textCompare(x, y) {
  return String(x == null ? "" : x).localeCompare(String(y == null ? "" : y), undefined, { numeric: true });
}

function sortedItems(measure) {
  var sig = table.version + "|" + table.sortKey + "|" + table.sortDir + "|" + measure;
  if (!table.sorted || table.sorted.sig !== sig) table.sorted = { sig: sig, items: sortItems(measure) };
  var fsig = sig + "|" + table.filterVersion;
  if (table.filtered && table.filtered.sig === fsig) return table.filtered.items;
  var items = applyColFilters(table.sorted.items, null);
  table.filtered = { sig: fsig, items: items };
  return items;
}

function sortItems(measure) {
  var col = allColumns(measure).filter(function (c) {
    return c.key === table.sortKey;
  })[0];
  if (!col) return table.items.slice();
  var dir = table.sortDir === "asc" ? 1 : -1;
  var numeric = !!col.type;
  return table.items
    .map(function (item) {
      var v = cellValue(item, col, measure);
      return { item: item, v: numeric ? toNumber(v) : v };
    })
    .sort(function (a, b) {
      return (numeric ? a.v - b.v : textCompare(a.v, b.v)) * dir;
    })
    .map(function (x) {
      return x.item;
    });
}

var moneyFmt = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
var numFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

function formatCell(value, col, measure) {
  if (!col.type) return value == null || value === "" ? '<span class="t-empty">–</span>' : escapeHtml(value);
  if (value == null || value === 0) return '<span class="t-empty">–</span>';
  if (col.type === "measure" && measure === "sales") return moneyFmt.format(value);
  return numFmt.format(value);
}

function groupToggles() {
  return '<div class="t-hide" role="group" aria-label="Hide item columns">' +
    '<span class="t-hide__label">Hide:</span>' +
    HIERARCHY_GROUPS.map(function (g) {
      var hidden = !!table.hiddenGroups[g.key];
      return '<button type="button" class="t-hide__btn" data-hide="' + g.key + '" aria-pressed="' + hidden + '"' +
        ' title="' + escapeHtml((hidden ? "Show " : "Hide ") + g.title) + '">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        (hidden
          ? '<path d="M3 3l18 18" /><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6 0 10 7 10 7a17.6 17.6 0 0 1-3.2 3.9M6.6 6.6C3.9 8.4 2 12 2 12s4 7 10 7a9.7 9.7 0 0 0 5.4-1.6" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />'
          : '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />') +
        "</svg>" + escapeHtml(g.label) + "</button>";
    }).join("") +
    "</div>";
}


var NO_FILTER_KEYS = ["abcItemId", "upc", "total", "memberCount"];
var BLANK_TEXT = "(Blanks)";
var FILTER_LIST_MAX = 300;
var FUNNEL_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8.5V19l-4 2v-7.5z" /></svg>';

function isFilterable(c) {
  return !!c.frozen && !c.blank && NO_FILTER_KEYS.indexOf(c.key) === -1;
}

function filterKey(v) {
  return v == null || v === "" ? "" : String(v);
}

function filterLabel(key, col) {
  if (key === "") return BLANK_TEXT;
  return col.type ? numFmt.format(toNumber(key)) : key;
}

function columnByKey(key) {
  return allColumns(UPCReport.getState().measure).filter(function (c) {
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
  table.filterVersion++;
  table.shown = PAGE_SIZE;
  renderTable();
}

function clearColFilters() {
  if (!activeFilterKeys().length) return;
  table.colFilters = {};
  table.filterVersion++;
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
    return col.type ? toNumber(a) - toNumber(b) : textCompare(a, b);
  });
  return keys.map(function (k) {
    return { key: k, label: filterLabel(k, col), count: counts[k] };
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
    var labels = table.colFilters[k].map(function (v) {
      return filterLabel(v, col);
    });
    var text = labels.slice(0, 3).join(", ") + (labels.length > 3 ? " +" + (labels.length - 3) + " more" : "");
    return { label: col.label.replace(/\n/g, " ") + " (column filter)", value: text };
  });
};


function frozenCount(cols, available) {
  if (!table.freeze) return 0;
  var limit = available - MIN_SCROLL_WIDTH;
  var used = 0;
  var count = 0;
  for (var i = 0; i < cols.length && cols[i].frozen; i++) {
    if (used + cols[i].width > limit) break;
    used += cols[i].width;
    count++;
  }
  return count;
}


function renderTable() {
  var s = UPCReport.getState();
  var measure = s.measure;
  var cols = screenColumns(measure);
  var totalFrozen = cols.filter(function (c) {
    return c.frozen;
  }).length;
  var available = tEls.slot.clientWidth || window.innerWidth;
  var frozen = frozenCount(cols, available);

  var left = 0;
  var offsets = cols.map(function (c, i) {
    var x = left;
    if (i < frozen) left += c.width;
    return x;
  });

  var problems = cols.map(function (c) {
    return columnProblem(c, measure);
  });
  var problemCount = problems.filter(Boolean).length;

  function stickyAttrs(i, extraClass) {
    var cls = extraClass || "";
    var style = "width:" + cols[i].width + "px;min-width:" + cols[i].width + "px;";
    if (i < frozen) {
      cls += " is-frozen" + (i === frozen - 1 ? " is-frozen-last" : "");
      style += "left:" + offsets[i] + "px;";
    }
    if (cols[i].type) cls += " is-num";
   if (cols[i].key === "total" || cols[i].key === "memberCount") cls += " is-summary";
    if (problems[i]) cls += " is-problem";
    return ' class="' + cls.trim() + '" style="' + style + '"';
  }

  var head = cols
    .map(function (c, i) {
      var sorted = table.sortKey === c.key;
      var aria = sorted ? (table.sortDir === "asc" ? "ascending" : "descending") : "none";
      if (problems[i]) {
        return (
          "<th" + stickyAttrs(i) + ' title="' + escapeHtml(problems[i]) + '">' +
          '<span class="t-sort is-static"><span class="t-warn" aria-hidden="true">!</span>' +
          '<span class="t-sort__label">' + headerLabel(c.label) + "</span></span></th>"
        );
      }
      if (c.blank) {
        return (
          "<th" + stickyAttrs(i) + '><span class="t-sort is-static"><span class="t-sort__label">' +
          headerLabel(c.label) + "</span></span></th>"
        );
      }
      var sortBtn =
        '<button type="button" class="t-sort" data-sort="' + escapeHtml(c.key) + '">' +
        '<span class="t-sort__label">' + headerLabel(c.label) + "</span>" +
        '<span class="t-sort__icon" aria-hidden="true">' + (sorted ? (table.sortDir === "asc" ? "▲" : "▼") : "") + "</span>" +
        "</button>";
      return (
        "<th" + stickyAttrs(i, c.member ? "is-member" : "") + ' aria-sort="' + aria + '">' +
        (isFilterable(c) ? '<div class="t-head">' + sortBtn + filterButton(c) + "</div>" : sortBtn) +
        "</th>"
      );
    })
    .join("");

  var body = "";
  var items = [];
  if (!table.loading && !table.error) {
    items = sortedItems(measure);
    var cellAttrs = cols.map(function (c, i) {
      return stickyAttrs(i, c.member ? "is-member" : "");
    });
    body = items
      .slice(0, table.shown)
      .map(function (item) {
        return (
          "<tr>" +
          cols
            .map(function (c, i) {
              var v = cellValue(item, c, measure);
              var title = !c.type && v != null ? ' title="' + escapeHtml(v) + '"' : "";
              return "<td" + cellAttrs[i] + title + ">" + formatCell(v, c, measure) + "</td>";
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

  var freezeNote = "";
  if (table.freeze && frozen < totalFrozen) {
    freezeNote = '<span class="t-note">' + frozen + " of " + totalFrozen + " columns frozen. Widen the window to freeze more.</span>";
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
    problemNote +
    freezeNote +
    groupToggles() +
    "</div>" +
    '<div class="t-wrap"><table class="t">' +
    "<thead><tr>" + head + "</tr></thead>" +
    "<tbody>" + body + "</tbody>" +
    "</table>" + status + "</div>" +
    more;

  tEls.exportBtn.disabled = table.loading || !!table.error || !items.length;
  renderedWidth = available;

  var wrap = tEls.slot.querySelector(".t-wrap");
  wrap.scrollLeft = scrollLeft;
  wrap.scrollTop = scrollTop;
}


var filterTimer;
UPCReport.onChange(function (s, reason) {
  if (reason === "measure") {
    renderTable();
    return;
  }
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
  var measure = UPCReport.getState().measure;
  var cols = allColumns(measure);
  var items = sortedItems(measure);
  var lines = [
    cols.map(function (c) {
      return csvCell(c.label.replace(/\n/g, " "), true);
    }).join(",")
  ];
  items.forEach(function (item) {
    lines.push(
      cols.map(function (c) {
        var v = cellValue(item, c, measure);
        if (c.type) return v == null || v === 0 ? "" : String(Math.round(toNumber(v) * 100) / 100);
        if (c.code && v != null && /^\d+$/.test(String(v))) return '"=""' + v + '"""';
        return csvCell(v, true);
      }).join(",")
    );
  });

  var stamp = new Date().toISOString().slice(0, 10);
  var name = "UPC-Sales-Units-by-Member_" + (measure === "units" ? "Units" : "Sales") + "_" + stamp + ".csv";
  name = POSExport.save(lines, name);
  showToast("Exported " + numFmt.format(items.length) + (items.length === 1 ? " row" : " rows") + " to " + name);
}

window.posExportColumns = function () {
  return allColumns(UPCReport.getState().measure).map(function (c) {
    return c.label.replace(/\n/g, " ");
  });
};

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
      table.sortDir = key === "total" || key === "memberCount" || key.indexOf("m:") === 0 || key === "onHand" ? "desc" : "asc";
    }
    renderTable();
    return;
  }
  var hideBtn = e.target.closest("[data-hide]");
  if (hideBtn) {
    toggleGroup(hideBtn.getAttribute("data-hide"));
    return;
  }
  var action = e.target.closest("[data-action]");
  if (!action) return;
  if (action.getAttribute("data-action") === "more") {
    table.shown += PAGE_SIZE;
    renderTable();
  } else if (action.getAttribute("data-action") === "clear-colfilters") {
    clearColFilters();
  }
});

function toggleGroup(group) {
  table.hiddenGroups[group] = !table.hiddenGroups[group];
  renderTable();
  var again = tEls.slot.querySelector('[data-hide="' + group + '"]');
  if (again) again.focus();
}

var resizeTimer;
var renderedWidth = 0;
window.addEventListener("resize", function () {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(function () {
    if ((tEls.slot.clientWidth || window.innerWidth) !== renderedWidth) renderTable();
  }, 150);
});

UPCReport.ready.then(loadTable);
