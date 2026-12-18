
var MP_FIELDS = {
  memberName: "memberName",
  memberNumber: "memberNumber",
  sales: "retailDollarsSold",
  date: DATE_FIELD,
  store: "storeNumber",
  partnercoKey: "itemBarcode"
};

var MP_COLUMNS = [
  { key: "member", label: "Member\nName", width: 230, text: true },
  { key: "stores", label: "Store\nCount", width: 90, fmt: "int", needs: "store" },
  { key: "pos", label: "POS\nSales $", width: 130, fmt: "money" },
  { key: "posShare", label: "% of\nTotal Sales", width: 110, fmt: "pct" },
  { key: "posStoreAvg", label: "POS\nStore Avg $", width: 120, fmt: "money", needs: "store" },
  { key: "posVsLy", label: "POS Sales\nvs Last Year", width: 120, fmt: "chg", needs: "date" },
  { key: "partnerco", label: "PartnerCo\nPOS Sales $", width: 130, fmt: "money" },
  { key: "partnercoShare", label: "% of Total PartnerCo\nPOS Sales", width: 130, fmt: "pct" },
  { key: "partnercoStoreAvg", label: "PartnerCo POS\nStore Avg $", width: 120, fmt: "money", needs: "store" },
  { key: "partnercoVsLy", label: "% PartnerCo POS Sales\nvs Last Year", width: 140, fmt: "chg", needs: "date" },
  { key: "partnercoMix", label: "% of PartnerCo Sales\nvs Total POS Sales", width: 150, fmt: "pct" }
];

var mp = {
  rows: [],
  totals: null,
  sortKey: "member",
  sortDir: "asc",
  loading: true,
  error: null,
  missing: {},
  lyRange: null
};

var mpEls = {
  slot: document.getElementById("table-slot"),
  exportBtn: document.getElementById("export-csv")
};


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

function baseConditions(s) {
  var parts = [];
  Object.keys(s.filters).forEach(function (field) {
    var vals = s.filters[field];
    if (vals.length) parts.push(q(field) + " IN (" + vals.map(lit).join(", ") + ")");
  });
  if (s.compFilter) parts.push(q(s.compFilter.field) + " = " + lit(s.compFilter.value));
  return parts;
}

function dateBetween(from, to) {
  return q(MP_FIELDS.date) + " >= " + lit(from) + " AND " + q(MP_FIELDS.date) + " < " + lit(nextDayYmd(to));
}

function periodCondition(p) {
  if (!p) return null;
  if (p.range) return dateBetween(p.from, p.to);
  return q(p.field) + " = " + lit(p.value);
}

function memberSql(conditions) {
  var cols = [
    q(MP_FIELDS.memberNumber),
    "MAX(" + q(MP_FIELDS.memberName) + ") AS " + q(MP_FIELDS.memberName),
    "SUM(" + q(MP_FIELDS.sales) + ") AS pos",
    "SUM(CASE WHEN " + q(MP_FIELDS.partnercoKey) + " IS NOT NULL THEN " + q(MP_FIELDS.sales) + " ELSE 0 END) AS partnerco"
  ];
  if (!mp.missing.store) cols.push("COUNT(DISTINCT " + q(MP_FIELDS.store) + ") AS stores");
  return (
    "SELECT " + cols.join(", ") + " FROM " + q(DATASET) +
    (conditions.length ? " WHERE " + conditions.join(" AND ") : "") +
    " GROUP BY " + q(MP_FIELDS.memberNumber)
  );
}

function runQuery(sql) {
  return domo.post("/sql/v1/" + DATASET, sql, { contentType: "text/plain" }).then(toRows, function (err) {
    if (window.console) console.error("Member Performance query failed", sql, err);
    throw err;
  });
}


var MP_SAMPLE_MEMBERS = [
  ["100101", "Member A"], ["100103", "Member C"], ["100104", "Member D"], ["100105", "Member E"],
  ["100106", "Member F"], ["100107", "Member G"], ["100116", "Member P"], ["100117", "Member Q"],
  ["100120", "Member T"], ["100121", "Member U"], ["100123", "Member W"]
];

function sampleMemberRows(seed) {
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  return MP_SAMPLE_MEMBERS.map(function (m) {
    var pos = Math.round(80000 + rand() * 900000);
    var row = { pos: pos, partnerco: Math.round(pos * (0.15 + rand() * 0.45)), stores: Math.round(8 + rand() * 120) };
    row[MP_FIELDS.memberNumber] = m[0];
    row[MP_FIELDS.memberName] = m[1];
    return row;
  });
}


function toNum(v) {
  var n = Number(v);
  return isFinite(n) ? n : 0;
}

var mpSchemaChecked = false;
function checkSchema() {
  if (mpSchemaChecked) return Promise.resolve();
  mpSchemaChecked = true;
  return probeSchema().then(function (columns) {
    if (!columns) return;
    if (columns.indexOf(MP_FIELDS.store) === -1) {
      mp.missing.store = "Column “" + MP_FIELDS.store + "” isn’t in " + DATASET + ", so stores can’t be counted.";
    }
    if (columns.indexOf(MP_FIELDS.date) === -1) {
      mp.missing.date = "Column “" + MP_FIELDS.date + "” isn’t in " + DATASET + ", so last year can’t be found.";
    }
  });
}

var mpToken = 0;
function loadMemberTable() {
  var token = ++mpToken;
  var s = UPCReport.getState();
  mp.loading = true;
  mp.error = null;
  renderMemberTable();

  var thisYear, lastYear;
  if (!hasDomo()) {
    thisYear = Promise.resolve(sampleMemberRows(11));
    lastYear = Promise.resolve(sampleMemberRows(29));
    mp.lyRange = null;
  } else {
    mp.missing.ly = null;
    var base = baseConditions(s);
    var tyCond = periodCondition(s.period);
    thisYear = checkSchema().then(function () {
      return runQuery(memberSql(tyCond ? base.concat(tyCond) : base));
    });
    lastYear = checkSchema()
      .then(function () {
        return mp.missing.date ? null : UPCReport.periodRange();
      })
      .then(function (r) {
        mp.lyRange = r ? lastYearRange(r.from, r.to, r.week) : null;
        if (!mp.lyRange) return null;
        return runQuery(memberSql(base.concat(dateBetween(mp.lyRange.from, mp.lyRange.to))));
      })
      .catch(function (err) {
        mp.missing.ly = "Couldn’t load last year (" + errorText(err) + ").";
        return null;
      });
  }

  Promise.all([thisYear, lastYear])
    .then(function (res) {
      if (token !== mpToken) return;
      buildRows(res[0], res[1]);
      mp.loading = false;
      renderMemberTable();
    })
    .catch(function (err) {
      if (token !== mpToken) return;
      mp.loading = false;
      mp.error = "Couldn’t load the table: " + errorText(err);
      renderMemberTable();
    });
}

function buildRows(tyRows, lyRows) {
  var ly = {};
  (lyRows || []).forEach(function (r) {
    ly[String(r[MP_FIELDS.memberNumber])] = r;
  });
  var totalPos = 0;
  var totalPartnerCo = 0;
  tyRows.forEach(function (r) {
    totalPos += toNum(r.pos);
    totalPartnerCo += toNum(r.partnerco);
  });

  mp.rows = tyRows.map(function (r) {
    var id = String(r[MP_FIELDS.memberNumber]);
    var l = ly[id];
    return rowValues({
      member: (window.POSMemberNames ? POSMemberNames.short(r[MP_FIELDS.memberName], id) : r[MP_FIELDS.memberName]) || id,
      pos: toNum(r.pos),
      partnerco: toNum(r.partnerco),
      stores: mp.missing.store ? null : toNum(r.stores),
      lyPos: lyRows ? (l ? toNum(l.pos) : 0) : null,
      lyPartnerCo: lyRows ? (l ? toNum(l.partnerco) : 0) : null
    }, totalPos, totalPartnerCo);
  });

  var sum = { member: "Total", pos: totalPos, partnerco: totalPartnerCo, stores: null, lyPos: null, lyPartnerCo: null };
  if (!mp.missing.store) sum.stores = mp.rows.reduce(function (a, r) { return a + (r.stores || 0); }, 0);
  if (lyRows) {
    sum.lyPos = (lyRows || []).reduce(function (a, r) { return a + toNum(r.pos); }, 0);
    sum.lyPartnerCo = (lyRows || []).reduce(function (a, r) { return a + toNum(r.partnerco); }, 0);
  }
  mp.totals = rowValues(sum, totalPos, totalPartnerCo);
}

function ratio(a, b) {
  return b ? a / b : null;
}

function change(now, before) {
  if (before == null) return null;
  return before ? (now - before) / before : null;
}

function rowValues(r, totalPos, totalPartnerCo) {
  return {
    member: r.member,
    stores: r.stores,
    pos: r.pos,
    posShare: ratio(r.pos, totalPos),
    posStoreAvg: r.stores ? r.pos / r.stores : null,
    posVsLy: change(r.pos, r.lyPos),
    partnerco: r.partnerco,
    partnercoShare: ratio(r.partnerco, totalPartnerCo),
    partnercoStoreAvg: r.stores ? r.partnerco / r.stores : null,
    partnercoVsLy: change(r.partnerco, r.lyPartnerCo),
    partnercoMix: ratio(r.partnerco, r.pos)
  };
}


var mpMoney = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
var mpInt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

function columnIssue(col) {
  if (col.needs === "store") return mp.missing.store || null;
  if (col.needs === "date") return mp.missing.date || mp.missing.ly || null;
  return null;
}

function fmtCell(v, col) {
  if (col.text) return escapeHtml(v == null ? "" : v);
  if (v == null) return '<span class="t-empty">–</span>';
  if (col.fmt === "money") return mpMoney.format(v);
  if (col.fmt === "int") return mpInt.format(v);
  if (col.fmt === "pct") return (v * 100).toFixed(1) + "%";
  if (col.fmt === "chg") {
    var cls = v > 0 ? "is-up" : v < 0 ? "is-down" : "";
    return '<span class="mp-chg ' + cls + '">' + (v > 0 ? "+" : "") + (v * 100).toFixed(1) + "%</span>";
  }
  return escapeHtml(v);
}

function sortedRows() {
  var col = MP_COLUMNS.filter(function (c) {
    return c.key === mp.sortKey;
  })[0];
  var dir = mp.sortDir === "asc" ? 1 : -1;
  return mp.rows.slice().sort(function (a, b) {
    var x = a[mp.sortKey];
    var y = b[mp.sortKey];
    if (col && col.text) return String(x).localeCompare(String(y)) * dir;
    if (x == null) return 1;
    if (y == null) return -1;
    return (x - y) * dir;
  });
}

function headerLabelHtml(label) {
  return escapeHtml(label).replace(/\n/g, "<br>");
}

function renderMemberTable() {
  var head = MP_COLUMNS.map(function (c) {
    var issue = columnIssue(c);
    var sorted = mp.sortKey === c.key;
    var cls = (c.text ? "" : "is-num") + (issue ? " is-problem" : "");
    return (
      '<th class="' + cls + '" style="width:' + c.width + "px;min-width:" + c.width + 'px"' +
      (issue ? ' title="' + escapeHtml(issue) + '"' : "") +
      ' aria-sort="' + (sorted ? (mp.sortDir === "asc" ? "ascending" : "descending") : "none") + '">' +
      '<button type="button" class="t-sort" data-sort="' + c.key + '">' +
      (issue ? '<span class="t-warn" aria-hidden="true">!</span>' : "") +
      '<span class="t-sort__label">' + headerLabelHtml(c.label) + "</span>" +
      '<span class="t-sort__icon" aria-hidden="true">' + (sorted ? (mp.sortDir === "asc" ? "▲" : "▼") : "") + "</span>" +
      "</button></th>"
    );
  }).join("");

  function rowHtml(r, extra) {
    return (
      "<tr" + (extra ? ' class="' + extra + '"' : "") + ">" +
      MP_COLUMNS.map(function (c) {
        var issue = columnIssue(c);
        return '<td class="' + (c.text ? "" : "is-num") + (issue ? " is-problem" : "") + '">' +
          (issue && !c.text ? '<span class="t-empty">–</span>' : fmtCell(r[c.key], c)) + "</td>";
      }).join("") +
      "</tr>"
    );
  }

  var body = "";
  var status = "";
  if (mp.loading) status = '<div class="t-status">Loading…</div>';
  else if (mp.error) status = '<div class="t-status is-error">' + escapeHtml(mp.error) + "</div>";
  else if (!mp.rows.length) status = '<div class="t-status">No members match these filters.</div>';
  else body = sortedRows().map(function (r) { return rowHtml(r); }).join("") + rowHtml(mp.totals, "mp-total");

  var note = mp.lyRange
    ? '<span class="t-note">Last year compares ' + escapeHtml(formatDate(mp.lyRange.from)) + " – " +
      escapeHtml(formatDate(mp.lyRange.to)) + "</span>"
    : "";

  mpEls.slot.className = "table-card";
  mpEls.slot.innerHTML =
    '<div class="t-toolbar"><span class="t-count">' +
    (mp.loading ? "" : mpInt.format(mp.rows.length) + (mp.rows.length === 1 ? " member" : " members")) +
    "</span>" + note + "</div>" +
    '<div class="t-wrap"><table class="t mp-table"><thead><tr>' + head + "</tr></thead><tbody>" + body + "</tbody></table>" +
    status + "</div>";

  mpEls.exportBtn.disabled = mp.loading || !!mp.error || !mp.rows.length;
}


function mpCsvCell(v) {
  if (v == null) return "";
  var s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function exportMemberCsv() {
  var lines = [MP_COLUMNS.map(function (c) { return mpCsvCell(c.label.replace(/\n/g, " ")); }).join(",")];
  sortedRows().concat([mp.totals]).forEach(function (r) {
    lines.push(MP_COLUMNS.map(function (c) {
      var v = r[c.key];
      if (c.text) return mpCsvCell(v);
      if (v == null || columnIssue(c)) return "";
      return String(c.fmt === "pct" || c.fmt === "chg" ? Math.round(v * 10000) / 100 : Math.round(v * 100) / 100);
    }).join(","));
  });
  var name = "Member-Performance_" + new Date().toISOString().slice(0, 10) + ".csv";
  name = POSExport.save(lines, name);
  showToast("Exported " + mp.rows.length + " members to " + name + " (percentages as numbers, e.g. 12.5).");
}


mpEls.exportBtn.addEventListener("click", exportMemberCsv);

mpEls.slot.addEventListener("click", function (e) {
  var btn = e.target.closest("[data-sort]");
  if (!btn) return;
  var key = btn.getAttribute("data-sort");
  if (mp.sortKey === key) mp.sortDir = mp.sortDir === "asc" ? "desc" : "asc";
  else {
    mp.sortKey = key;
    mp.sortDir = key === "member" ? "asc" : "desc";
  }
  renderMemberTable();
});

var mpTimer;
UPCReport.onChange(function () {
  clearTimeout(mpTimer);
  mpTimer = setTimeout(loadMemberTable, 250);
});

UPCReport.ready.then(loadMemberTable);
