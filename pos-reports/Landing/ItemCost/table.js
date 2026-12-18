
var FIELDS = {
  member: "memberName",
  memberId: "memberNumber",
  units: "qtySold",
  sc: "replacementCost",
  scDate: "transactionDate",
  lc: "costDollarsSold"
};
var ITEM_COLUMNS = [
  { key: "businessUnit", label: "POS\nBusiness Unit", field: "businessUnit", width: 100 },
  { key: "department", label: "POS\nDepartment", field: "department", width: 105 },
  { key: "class", label: "POS\nClass", field: "class", width: 85 },
  { key: "subclass", label: "POS\nSubclass", field: "subclass", width: 95 },
  { key: "programName", label: "Program\nName", field: "programName", width: 110 },
  { key: "abcItemId", label: "ABC Item ID", field: "abcItemId", width: 95, code: true },
  { key: "abcItemStatus", label: "ABC Item Status", field: "abcItemStatus", width: 90 },
  { key: "upc", label: "UPC", field: "upc", width: 120, code: true },
  { key: "itemDescription", label: "POS\nItem\nDescription", field: "itemDescription", width: 165 },
  { key: "brand", label: "POS\nBrand\nName", field: "brand", width: 105 },
  { key: "supplierItemNumber", label: "POS\nSupplier\nItem #", field: "supplierItemNumber", width: 95, code: true },
  { key: "onHand", label: "Main DC On Hand", field: "leesSummitOnHandUnits", width: 85, type: "units", agg: "max" },
  { key: "msrp", label: "MSRP", field: "MSRP", width: 85, type: "money", agg: "max" },
  { key: "whAvgPrice", label: "ABC WH\nMember Price", field: "ABC WH Member Price", width: 95, type: "money", agg: "max" }
];
var MEMBERS = [
  { label: "Member A", short: "Member A", id: "100101" },
  { label: "Member C", short: "Member C", id: "100103" },
  { label: "Member D", short: "Member D", id: "100104" },
  { label: "Member E", short: "Member E", id: "100105" },
  { label: "Member F", short: "Member F", id: "100106" },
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
    var byId = MEMBERS.filter(function (m) {
      return m.id && String(m.id).trim() === id;
    })[0];
    if (byId) return byId.value;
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
var SUMMARY_WIDTH = 120;
var PAGE_SIZE = 200;
var MIN_SCROLL_WIDTH = MEMBER_WIDTH * 2;

var table = {
  items: [],
  sortKey: "businessUnit",
  sortDir: "asc",
  shown: PAGE_SIZE,
  freeze: false,
  showSc: true,
  showLc: true,
  loading: false,
  error: null,
  scFailed: null,
  problems: {},
  partial: false,
  diagnosed: false,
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
  return ITEM_COLUMNS.map(function (c) {
    return Object.assign({ frozen: true }, c);
  })
    .concat([
      { key: "all", label: "ABC Member\nAvg Cost", width: SUMMARY_WIDTH, type: "price", frozen: true }
    ])
    .concat(
      MEMBERS.map(function (m) {
        return { key: "m:" + m.value, label: m.short, short: m.label, member: m.value, width: MEMBER_WIDTH, type: "price", problem: m.disabled };
      })
    );
}

function queriedColumns() {
  return ITEM_COLUMNS.filter(function (c) {
    return !c.blank && !table.problems[c.key];
  });
}

function measureFields() {
  return ["units", "sc", "lc"]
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
  return !!FIELDS.memberId && WIDE_MEMBERS.length === MEMBERS.length;
}
function isWideRows(rows) {
  return rows.length > 0 && "n0" in rows[0];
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
  var u = sqlName(FIELDS.units);
  var lc = sqlName(FIELDS.lc);
  var sale = lc + " > 0 AND " + u + " > 0";
  var cols = [];
  WIDE_MEMBERS.forEach(function (m, i) {
    var isM = sqlName(FIELDS.memberId) + " = " + sqlValue(String(m.id).trim());
    cols.push("COUNT(CASE WHEN " + isM + " THEN 1 END) AS n" + i);
    if (!table.problems.units) cols.push("SUM(CASE WHEN " + isM + " THEN " + u + " ELSE 0 END) AS u" + i);
    if (!table.problems.lc && !table.problems.units) {
      cols.push(
        "SUM(CASE WHEN " + isM + " AND " + sale + " THEN " + lc + " / " + u + " ELSE 0 END) AS ls" + i,
        "COUNT(CASE WHEN " + isM + " AND " + sale + " THEN 1 END) AS lc" + i
      );
    }
  });
  return (
    "SELECT " + groups.concat(aggs, cols).join(", ") +
    " FROM " + sqlName(DATASET) +
    sqlWhere(q) +
    " GROUP BY " + groups.join(", ")
  );
}

function buildMemberSql(q) {
  var m = memberFields().map(sqlName);
  return "SELECT " + m.join(", ") + " FROM " + sqlName(DATASET) + sqlWhere(q) + " GROUP BY " + m.join(", ");
}

function pivotWide(rows) {
  return rows.map(function (row) {
    var item = { values: {}, price: {} };
    ITEM_COLUMNS.forEach(function (c) {
      if (c.blank || table.problems[c.key]) item.values[c.key] = null;
      else if (c.agg) item.values[c.key] = row[c.field] == null ? null : toNumber(row[c.field]);
      else item.values[c.key] = row[c.field];
    });
    WIDE_MEMBERS.forEach(function (m, i) {
      if (!(toNumber(row["n" + i]) > 0)) return;
      var p = newPrice();
      addPrice(p, toNumber(row["u" + i]), toNumber(row["ls" + i]), toNumber(row["lc" + i]));
      item.price[m.value] = p;
    });
    return item;
  });
}

function buildSql(q) {
  if (canQueryWide()) return buildWideSql(q);
  var groups = groupFields().concat(memberFields()).map(sqlName);
  var aggs = queriedColumns()
    .filter(function (c) {
      return c.agg;
    })
    .map(function (c) {
      return c.agg.toUpperCase() + "(" + sqlName(c.field) + ") AS " + sqlName(c.field);
    });
  var sums = [];
  if (!table.problems.units) {
    sums.push("SUM(" + sqlName(FIELDS.units) + ") AS units");
  }
  if (!table.problems.lc && !table.problems.units) {
    var lc = sqlName(FIELDS.lc);
    var u = sqlName(FIELDS.units);
    var sale = lc + " > 0 AND " + u + " > 0";
    sums.push("SUM(CASE WHEN " + sale + " THEN " + lc + " / " + u + " ELSE 0 END) AS lcSum", "COUNT(CASE WHEN " + sale + " THEN 1 END) AS lcCount");
  }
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
        { key: "units", field: FIELDS.units, sql: "SELECT SUM(" + sqlName(FIELDS.units) + ") AS v FROM " + sqlName(DATASET) },
        { key: "sc", field: FIELDS.sc, sql: "SELECT SUM(" + sqlName(FIELDS.sc) + ") AS v FROM " + sqlName(DATASET) },
        { key: "lc", field: FIELDS.lc, sql: "SELECT SUM(" + sqlName(FIELDS.lc) + ") AS v FROM " + sqlName(DATASET) }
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

function addPrice(target, units, lcSum, lcCount) {
  target.units += units;
  target.lcSum += lcSum;
  target.lcCount += lcCount;
}

function newPrice() {
  return { units: 0, lcSum: 0, lcCount: 0, sc: null };
}

function numOrNull(v) {
  if (v == null || v === "") return null;
  var n = Number(v);
  return isFinite(n) ? n : null;
}

function pivot(rows) {
  if (isWideRows(rows)) return pivotWide(rows);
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
      item = { values: {}, price: {} };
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
    var units = toNumber("units" in row ? row.units : row[FIELDS.units]);
    var rawUnits = toNumber(row[FIELDS.units]);
    var rawCost = toNumber(row[FIELDS.lc]);
    var isSale = rawCost > 0 && rawUnits > 0;
    var lcSum = "lcSum" in row ? toNumber(row.lcSum) : isSale ? rawCost / rawUnits : 0;
    var lcCount = "lcCount" in row ? toNumber(row.lcCount) : isSale ? 1 : 0;
    addPrice(item.price[member] || (item.price[member] = newPrice()), units, lcSum, lcCount);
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
    var base = 5 + rand() * 60;
    MEMBERS.forEach(function (m) {
      if (rand() < 0.3) return;
      var memberPrice = base * (0.9 + rand() * 0.25);
      for (var r = 0; r < 4; r++) {
        var u = 1 + Math.round(rand() * 60);
        var row = Object.assign({}, item);
        row[FIELDS.member] = m.value;
        if (FIELDS.memberId) row[FIELDS.memberId] = m.id;
        row[FIELDS.units] = u;
        var unitSc = Math.round(base * 0.55 * (0.97 + rand() * 0.06) * 100) / 100;
        row[FIELDS.sc] = unitSc;
        row[FIELDS.lc] = Math.round(u * unitSc * (1.04 + (memberPrice / base - 0.9) * 0.6) * 100) / 100;
        row.leesSummitOnHandUnits = onHand;
        row["MSRP"] = Math.round(base * 1.3 * 100) / 100 - 0.01;
        row["ABC WH Member Price"] = Math.round(base * 0.68 * 100) / 100;
        var daysAgo = Math.floor(rand() * 300);
        row.transactionDate = new Date(Date.now() - daysAgo * 864e5).toISOString().slice(0, 10);
        row.lastWeek = daysAgo < 7 ? "Y" : "N";
        row.last90Days = daysAgo < 90 ? "Y" : "N";
        row.ytd = "Y";
        rows.push(row);
      }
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

function fetchRows(q) {
  if (!hasDomo()) {
    return Promise.resolve(
      sampleRows().filter(function (r) {
        return rowMatches(r, q);
      })
    );
  }
  if (loadMode === "raw") return fetchRaw(q);
  var sql = buildSql(q);
  if (resultCache[sql]) return Promise.resolve(resultCache[sql]);
  var names = canQueryWide()
    ? runSql(buildMemberSql(q)).then(toRows).then(checkMemberNames, function () {})
    : null;
  return Promise.all([
    runSql(sql).then(function (resp) {
      var rows = toRows(resp);
      checkRowCap(rows);
      remember(sql, rows);
      return rows;
    }, function (err) {
      if (window.console) console.error("Item Cost query failed", sql, err);
      throw err;
    }),
    names
  ]).then(function (res) {
    return res[0];
  });
}

var SQL_ROW_CAP = 1000000;
function checkRowCap(rows) {
  if (rows.length >= SQL_ROW_CAP) {
    var e = new Error("this selection has more than " + SQL_ROW_CAP.toLocaleString("en-US") +
      " rows. Pick fewer business units or a shorter POS Period");
    e.rowCap = true;
    throw e;
  }
}

var RESULT_CACHE_MAX = 12;
var resultCache = {};
var resultOrder = [];
function remember(sql, rows) {
  if (!resultCache[sql]) resultOrder.push(sql);
  resultCache[sql] = rows;
  while (resultOrder.length > RESULT_CACHE_MAX) delete resultCache[resultOrder.shift()];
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


function latestScSql(q, memberId) {
  var sc = sqlName(FIELDS.sc);
  var key = "CONCAT(CAST(" + sqlName(FIELDS.scDate) + " AS CHAR), '|', LPAD(CAST(CAST(ROUND(" + sc + " * 1000) AS BIGINT) AS CHAR), 12, '0'))";
  var where = sqlWhere({ filters: q.filters, computed: q.computed, period: null });
  where += (where ? " AND " : " WHERE ") + sc + " > 0 AND " + sqlName(FIELDS.memberId) + " = " + sqlValue(memberId);
  var groups = [sqlName("upc")].concat(memberFields().map(sqlName));
  return "SELECT " + groups.join(", ") + ", MAX(" + key + ") AS scLatest FROM " + sqlName(DATASET) + where + " GROUP BY " + groups.join(", ");
}

function scLatestCost(v) {
  var cost = String(v == null ? "" : v).split("|")[1];
  return cost ? Number(cost) / 1000 : null;
}

function latestScFromRows(rows) {
  var best = {};
  rows.forEach(function (r) {
    var cost = toNumber(r[FIELDS.sc]);
    if (!(cost > 0)) return;
    var member = resolveMember(r);
    if (!member) return;
    var k = r.upc + "|" + member;
    var d = String(r[FIELDS.scDate] || "");
    var b = best[k];
    if (!b || d > b.d || (d === b.d && cost > b.cost)) best[k] = { d: d, cost: cost };
  });
  var out = {};
  Object.keys(best).forEach(function (k) {
    out[k] = best[k].cost;
  });
  return out;
}

var scLatestCache = {};

function fetchLatestSc(q) {
  var noPeriod = { filters: q.filters, computed: q.computed, period: null };
  var cacheKey = JSON.stringify([q.filters, q.computed || [], loadMode]);
  if (scLatestCache[cacheKey]) return scLatestCache[cacheKey];
  var p;
  if (!hasDomo()) {
    p = Promise.resolve(latestScFromRows(sampleRows().filter(function (r) {
      return rowMatches(r, noPeriod);
    })));
  } else if (loadMode === "raw") {
    var url = "/data/v1/" + DATASET + "?fields=" + encodeURIComponent(requiredFields().concat(FIELDS.scDate).join(",")) + "&limit=" + RAW_LIMIT;
    p = domo.get(url).then(function (resp) {
      return latestScFromRows(toRows(resp).filter(function (r) {
        return rowMatches(r, noPeriod);
      }));
    });
  } else {
    p = Promise.all(MEMBERS.filter(function (m) {
      return m.id && !m.disabled;
    }).map(function (m) {
      return runSql(latestScSql(q, m.id)).then(toRows);
    })).then(function (parts) {
      var out = {};
      parts.forEach(function (rows) {
        rows.forEach(function (r) {
          var member = resolveMember(r);
          var cost = scLatestCost(r.scLatest);
          if (member && cost != null) out[r.upc + "|" + member] = cost;
        });
      });
      return out;
    });
  }
  scLatestCache[cacheKey] = p;
  p.catch(function () {
    delete scLatestCache[cacheKey];
  });
  return p;
}

function attachLatestSc(items, latest) {
  items.forEach(function (item) {
    Object.keys(item.price).forEach(function (member) {
      var cost = latest[item.values.upc + "|" + member];
      item.price[member].sc = cost == null ? null : cost;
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
  table.scFailed = null;
  renderTable();

  if (loadMode !== "raw" && !table.problems.sc && !table.problems.upc) {
    fetchLatestSc(s).catch(function () {
    });
  }

  fetchWithRecovery(s)
    .then(function (rows) {
      if (token !== tableToken) return;
      if (table.problems.sc || table.problems.upc) return [rows, {}];
      return fetchLatestSc(s).then(function (latest) {
        return [rows, latest];
      }, function (err) {
        if (window.console) console.error("Latest supplier cost query failed", err);
        table.scFailed = "Supplier Cost couldn’t load (" + errorText(err) + "); it’s tried again on the next change.";
        return [rows, {}];
      });
    })
    .then(function (res) {
      if (!res || token !== tableToken) return;
      var rows = res[0];
      if (!isWideRows(rows)) checkMemberNames(rows);
      table.items = pivot(rows);
      attachLatestSc(table.items, res[1]);
      table.partial = loadMode === "raw" && rows.length >= RAW_LIMIT;
      table.shown = PAGE_SIZE;
      table.loading = false;
      renderTable();
    })
    .catch(function (err) {
      if (token !== tableToken) return;
      if (window.console) console.error("Item Cost table could not load", err);
      table.loading = false;
      var text = errorText(err);
      if (text.indexOf("DA0008") !== -1) {
        text += " Fix: remove or correct that column in manifest.json → fields, then republish.";
      }
      table.error = "Couldn’t load the table: " + text;
      renderTable();
    });
}


function columnProblem(col) {
  if (col.problem) return col.problem;
  if (table.problems[col.key]) return table.problems[col.key];
  if (col.type === "price") {
    if (table.problems.units) return table.problems.units;
    if (table.problems.sc && table.problems.lc) return table.problems.sc + " " + table.problems.lc;
    return (col.member ? table.problems.member : null) || null;
  }
  return null;
}

function participating() {
  return MEMBERS.filter(function (m) {
    return !m.disabled;
  }).map(function (m) {
    return m.value;
  });
}

function priceStats(p) {
  if (!p || (p.lcCount <= 0 && p.sc == null)) return null;
  return {
    sc: table.problems.sc ? null : p.sc,
    lc: table.problems.lc || p.lcCount <= 0 ? null : p.lcSum / p.lcCount
  };
}

function mean(values) {
  if (!values.length) return null;
  return values.reduce(function (a, b) {
    return a + b;
  }, 0) / values.length;
}

function cellValue(item, col) {
  if (col.blank || columnProblem(col)) return null;
  if (col.member) return priceStats(item.price[col.member]);
  if (col.key === "all") {
    var sc = [];
    var lc = [];
    participating().forEach(function (m) {
      var v = priceStats(item.price[m]);
      if (!v) return;
      if (v.sc != null) sc.push(v.sc);
      if (v.lc != null) lc.push(v.lc);
    });
    if (!sc.length && !lc.length) return null;
    return { sc: mean(sc), lc: mean(lc), members: Math.max(sc.length, lc.length) };
  }
  return item.values[col.key];
}

function sortValue(item, col) {
  var v = cellValue(item, col);
  if (col.type !== "price") return v;
  if (!v) return null;
  return table.showLc ? v.lc : v.sc;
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
    var x = sortValue(a, col);
    var y = sortValue(b, col);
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

var EMPTY = '<span class="t-empty">–</span>';

function priceLine(label, v, cls, title) {
  return '<span class="pr-line ' + cls + '" title="' + title + '"><span class="pr-k">' + label + "</span>" +
    (v == null ? EMPTY : moneyFmt.format(v)) + "</span>";
}

function formatCell(value, col) {
  if (!col.type) return value == null || value === "" ? EMPTY : escapeHtml(value);
  if (col.type === "price") {
    if (!value) return EMPTY;
    return '<span class="pr">' +
      (table.showSc ? priceLine("SC", value.sc, "is-sc", "Supplier Cost: latest cost on record (doesn’t change with the POS Period)") : "") +
      (table.showLc ? priceLine("LC", value.lc, "is-lc", "Landed Cost: average cost per unit of the sales in the POS Period") : "") +
      "</span>";
  }
  if (value == null || value === 0) return EMPTY;
  if (col.type === "money") return moneyFmt.format(value);
  return numFmt.format(value);
}


var NO_FILTER_KEYS = ["abcItemId", "upc", "msrp", "whAvgPrice", "all"];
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
  if (col && col.type === "money") return moneyFmt.format(Number(key));
  if (col && col.type) return numFmt.format(Number(key));
  return key;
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
    return col.type ? Number(a) - Number(b) : a.localeCompare(b, undefined, { numeric: true });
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
  var cols = allColumns();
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
    return columnProblem(c);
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
    if (cols[i].key === "all") cls += " is-summary";
    if (cols[i].type === "price") cls += " is-price";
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
    items = sortedItems();
    body = items
      .slice(0, table.shown)
      .map(function (item) {
        return (
          "<tr>" +
          cols
            .map(function (c, i) {
              var v = cellValue(item, c);
              var title = !c.type && v != null ? ' title="' + escapeHtml(v) + '"' : "";
              return "<td" + stickyAttrs(i) + title + ">" + formatCell(v, c) + "</td>";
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
  if (table.scFailed && !table.loading) {
    problemNote += '<span class="t-note is-problem">' + escapeHtml(table.scFailed) + "</span>";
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
    '<span class="pr-toggles" role="group" aria-label="Cost lines">' +
    '<span class="pr-toggles__label">Show</span>' +
    '<button type="button" class="pr-toggle is-sc" data-action="toggle-sc" aria-pressed="' + table.showSc + '"' +
    ' title="Supplier Cost: each member’s latest replacement cost on record for the item. It doesn’t change with the POS Period.">Supplier Cost (SC)</button>' +
    '<button type="button" class="pr-toggle is-lc" data-action="toggle-lc" aria-pressed="' + table.showLc + '"' +
    ' title="Landed Cost: the average of each sale’s cost per unit (cost dollars ÷ units) in the POS Period; $0 costs and returns are left out.">Landed Cost (LC)</button>' +
    "</span>" +
    "</div>" +
    '<div class="t-wrap"><table class="t">' +
    "<thead><tr>" + head + "</tr></thead>" +
    "<tbody>" + body + "</tbody>" +
    "</table>" + status + "</div>" +
    more;

  tEls.exportBtn.disabled = table.loading || !!table.error || !items.length;

  var wrap = tEls.slot.querySelector(".t-wrap");
  wrap.scrollLeft = scrollLeft;
  wrap.scrollTop = scrollTop;
}


var filterTimer;
UPCReport.onChange(function (s, reason) {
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
  var header = [];
  cols.forEach(function (c) {
    var name = c.label.replace(/\n/g, " ");
    if (c.type === "price") {
      if (table.showSc) header.push(csvCell(name + " Supplier Cost", true));
      if (table.showLc) header.push(csvCell(name + " Landed Cost", true));
    }
    else header.push(csvCell(name, true));
  });
  var lines = [header.join(",")];
  function n(v) {
    return v == null ? "" : String(Math.round(toNumber(v) * 100) / 100);
  }
  items.forEach(function (item) {
    var out = [];
    cols.forEach(function (c) {
      var v = cellValue(item, c);
      if (c.type === "price") {
        if (table.showSc) out.push(v ? n(v.sc) : "");
        if (table.showLc) out.push(v ? n(v.lc) : "");
      }
      else if (c.type) out.push(v == null || v === 0 ? "" : n(v));
      else if (c.code && v != null && /^\d+$/.test(String(v))) out.push('"=""' + v + '"""');
      else out.push(csvCell(v, true));
    });
    lines.push(out.join(","));
  });
  var stamp = new Date().toISOString().slice(0, 10);
  var name = "Item-Cost_" + stamp + ".csv";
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
      table.sortDir = key === "all" || key.indexOf("m:") === 0 || key === "onHand" || key === "msrp" || key === "whAvgPrice" ? "desc" : "asc";
    }
    renderTable();
    return;
  }
  var action = e.target.closest("[data-action]");
  if (!action) return;
  var act = action.getAttribute("data-action");
  if (act === "more") {
    table.shown += PAGE_SIZE;
    renderTable();
  } else if (act === "clear-colfilters") {
    clearColFilters();
  } else if (act === "toggle-sc" || act === "toggle-lc") {
    var k = act === "toggle-sc" ? "showSc" : "showLc";
    var other = k === "showSc" ? "showLc" : "showSc";
    if (table[k] && !table[other]) {
      showToast("At least one of Supplier Cost or Landed Cost has to stay on.");
      return;
    }
    table[k] = !table[k];
    renderTable();
  }
});

var resizeTimer;
window.addEventListener("resize", function () {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(renderTable, 150);
});

UPCReport.ready.then(loadTable);
