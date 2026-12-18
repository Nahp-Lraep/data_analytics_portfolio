
var MS_FIELDS = {
  memberName: "memberName",
  memberNumber: "memberNumber",
  sales: "retailDollarsSold",
  date: DATE_FIELD,
  partnercoKey: "itemBarcode"
};

var WINDOWS = [
  { key: "d30", label: "Last 30 Days", days: 30 },
  { key: "d90", label: "Last 90 Days", days: 90 },
  { key: "d365", label: "Last 365 Days", days: 365 }
];

var ms = {
  loading: true,
  error: null,
  asOf: "",
  members: [],
  sortKey: "name",
  sortDir: "asc"
};

var msEls = {
  slot: document.getElementById("table-slot"),
  exportBtn: document.getElementById("export-csv")
};


function msAddDays(ymd, days) {
  var p = ymd.split("-");
  return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + days)).toISOString().slice(0, 10);
}

function windowStart(w) {
  return msAddDays(ms.asOf, -(w.days - 1));
}


function msQ(name) {
  return "`" + String(name).replace(/`/g, "``") + "`";
}

function msLit(v) {
  return "'" + String(v).replace(/'/g, "''") + "'";
}

var MS_PARTNERCO_ONLY_FILTERS = ["coreItem"];

function msInList(field, vals) {
  return msQ(field) + " IN (" + vals.map(msLit).join(", ") + ")";
}

function windowsSql(s) {
  var d = msQ(MS_FIELDS.date);
  var sales = msQ(MS_FIELDS.sales);
  var partnercoParts = [msQ(MS_FIELDS.partnercoKey) + " IS NOT NULL"];
  MS_PARTNERCO_ONLY_FILTERS.forEach(function (field) {
    var vals = s.filters[field] || [];
    if (vals.length) partnercoParts.push(msInList(field, vals));
  });
  var partnerco = partnercoParts.join(" AND ");
  var cols = [msQ(MS_FIELDS.memberNumber), "MAX(" + msQ(MS_FIELDS.memberName) + ") AS " + msQ(MS_FIELDS.memberName)];
  WINDOWS.forEach(function (w) {
    var inWin = d + " >= " + msLit(windowStart(w));
    cols.push("SUM(CASE WHEN " + inWin + " THEN " + sales + " ELSE 0 END) AS " + w.key + "_total");
    cols.push("SUM(CASE WHEN " + inWin + " AND " + partnerco + " THEN " + sales + " ELSE 0 END) AS " + w.key + "_partnerco");
  });
  var where = [
    d + " >= " + msLit(windowStart(WINDOWS[WINDOWS.length - 1])),
    d + " < " + msLit(msAddDays(ms.asOf, 1))
  ];
  Object.keys(s.filters).forEach(function (field) {
    var vals = s.filters[field];
    if (vals.length && MS_PARTNERCO_ONLY_FILTERS.indexOf(field) === -1) where.push(msInList(field, vals));
  });
  return (
    "SELECT " + cols.join(", ") + " FROM " + msQ(DATASET) +
    " WHERE " + where.join(" AND ") +
    " GROUP BY " + msQ(MS_FIELDS.memberNumber)
  );
}


function msSampleRows() {
  var seed = 17;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  var names = ["Member A", "Member C", "Member D", "Member E", "Member F", "Member G", "Member P",
    "Member Q", "Member T", "Member U", "Member W"];
  return names.map(function (n, i) {
    var row = {};
    row[MS_FIELDS.memberNumber] = String(i);
    row[MS_FIELDS.memberName] = n;
    var base = 40000 + rand() * 260000;
    WINDOWS.forEach(function (w) {
      var total = Math.round(base * (w.days / 30) * (0.85 + rand() * 0.3));
      row[w.key + "_total"] = total;
      row[w.key + "_partnerco"] = Math.round(total * (0.18 + rand() * 0.4));
    });
    return row;
  });
}


function msNum(v) {
  var n = Number(v);
  return isFinite(n) ? n : 0;
}

var msToken = 0;
function loadWindows() {
  var token = ++msToken;
  ms.loading = true;
  ms.error = null;
  renderWindows();

  UPCReport.asOf()
    .then(function (asOf) {
      ms.asOf = asOf || new Date(Date.now() - 864e5).toISOString().slice(0, 10);
      if (!hasDomo()) return msSampleRows();
      var sql = windowsSql(UPCReport.getState());
      return domo.post("/sql/v1/" + DATASET, sql, { contentType: "text/plain" }).then(toRows, function (err) {
        if (window.console) console.error("PartnerCo Item Sales % query failed", sql, err);
        throw err;
      });
    })
    .then(function (rows) {
      if (token !== msToken) return;
      ms.members = rows.map(function (r) {
        var name = r[MS_FIELDS.memberName];
        if (window.POSMemberNames) name = POSMemberNames.short(name, r[MS_FIELDS.memberNumber]);
        var m = { name: name || String(r[MS_FIELDS.memberNumber]) };
        WINDOWS.forEach(function (w) {
          m[w.key] = { partnerco: msNum(r[w.key + "_partnerco"]), total: msNum(r[w.key + "_total"]) };
        });
        return m;
      });
      ms.loading = false;
      renderWindows();
    })
    .catch(function (err) {
      if (token !== msToken) return;
      ms.loading = false;
      ms.error = "Couldn’t load the tables: " + errorText(err);
      renderWindows();
    });
}


var msMoney = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function pct(partnerco, total) {
  return total ? partnerco / total : null;
}

function fmtPct(v) {
  return v == null ? '<span class="t-empty">–</span>' : (v * 100).toFixed(1) + "%";
}

function sortValue(m, w) {
  if (ms.sortKey === "name") return m.name;
  var c = m[w.key];
  return ms.sortKey === "pct" ? pct(c.partnerco, c.total) : c[ms.sortKey];
}

function sortedFor(w) {
  var dir = ms.sortDir === "asc" ? 1 : -1;
  return ms.members.slice().sort(function (a, b) {
    var x = sortValue(a, w);
    var y = sortValue(b, w);
    if (ms.sortKey === "name") return String(x).localeCompare(String(y)) * dir;
    if (x == null) return 1;
    if (y == null) return -1;
    return (x - y) * dir;
  });
}

var MS_COLS = [
  { key: "name", label: "Member\nName" },
  { key: "partnerco", label: "PartnerCo Item\nSales $" },
  { key: "total", label: "Total\nSales $" },
  { key: "pct", label: "PartnerCo Item\nSales %" }
];

function windowCard(w) {
  var head = MS_COLS.map(function (c) {
    var sorted = ms.sortKey === c.key;
    return (
      '<th class="' + (c.key === "name" ? "ms-name" : "is-num") + '" aria-sort="' +
      (sorted ? (ms.sortDir === "asc" ? "ascending" : "descending") : "none") + '">' +
      '<button type="button" class="t-sort" data-sort="' + c.key + '">' +
      '<span class="t-sort__label">' + escapeHtml(c.label).replace(/\n/g, "<br>") + "</span>" +
      '<span class="t-sort__icon" aria-hidden="true">' + (sorted ? (ms.sortDir === "asc" ? "▲" : "▼") : "") + "</span>" +
      "</button></th>"
    );
  }).join("");

  var totPartnerCo = 0;
  var totAll = 0;
  var rows = sortedFor(w).map(function (m) {
    var c = m[w.key];
    totPartnerCo += c.partnerco;
    totAll += c.total;
    var p = pct(c.partnerco, c.total);
    return (
      "<tr>" +
      '<td class="ms-name">' + escapeHtml(m.name) + "</td>" +
      "<td>" + msMoney.format(c.partnerco) + "</td>" +
      "<td>" + msMoney.format(c.total) + "</td>" +
      '<td><span class="ms-pct">' + fmtPct(p) + "</span>" +
      '<span class="ms-bar" aria-hidden="true"><span style="width:' + Math.min(100, Math.max(0, (p || 0) * 100)) + '%"></span></span></td>' +
      "</tr>"
    );
  }).join("");

  var totalRow =
    '<tr class="ms-total"><td class="ms-name">Grand Total</td>' +
    "<td>" + msMoney.format(totPartnerCo) + "</td>" +
    "<td>" + msMoney.format(totAll) + "</td>" +
    '<td><span class="ms-pct">' + fmtPct(pct(totPartnerCo, totAll)) + "</span></td></tr>";

  var body = "";
  if (ms.loading) body = '<div class="t-status">Loading…</div>';
  else if (ms.error) body = '<div class="t-status is-error">' + escapeHtml(ms.error) + "</div>";
  else if (!ms.members.length) body = '<div class="t-status">No members match these filters.</div>';
  else body = '<table class="t ms-table"><thead><tr>' + head + "</tr></thead><tbody>" + rows + totalRow + "</tbody></table>";

  var range = ms.asOf ? formatDate(windowStart(w)) + " – " + formatDate(ms.asOf) : "";
  return (
    '<article class="win">' +
    '<header class="win__head">' +
    '<span class="win__label">' + escapeHtml(w.label) + "</span>" +
    '<span class="win__range">' + escapeHtml(range) + "</span>" +
    "</header>" +
    '<div class="win__body">' + body + "</div>" +
    "</article>"
  );
}

function renderWindows() {
  msEls.slot.innerHTML = WINDOWS.map(windowCard).join("");
  msEls.exportBtn.disabled = ms.loading || !!ms.error || !ms.members.length;
}


function msCsv(v) {
  var s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function exportWindows() {
  var lines = ["Window,Member Name,PartnerCo Item Sales $,Total Sales $,PartnerCo Item Sales %"];
  WINDOWS.forEach(function (w) {
    var tm = 0;
    var tt = 0;
    sortedFor(w).forEach(function (m) {
      var c = m[w.key];
      tm += c.partnerco;
      tt += c.total;
      var p = pct(c.partnerco, c.total);
      lines.push([w.label, msCsv(m.name), c.partnerco, c.total, p == null ? "" : Math.round(p * 10000) / 100].join(","));
    });
    var tp = pct(tm, tt);
    lines.push([w.label, "Grand Total", tm, tt, tp == null ? "" : Math.round(tp * 10000) / 100].join(","));
  });
  var name = "PartnerCo-Item-Sales-Pct_" + new Date().toISOString().slice(0, 10) + ".csv";
  name = POSExport.save(lines, name);
  showToast("Exported all three windows to " + name + ".");
}


msEls.exportBtn.addEventListener("click", exportWindows);

msEls.slot.addEventListener("click", function (e) {
  var btn = e.target.closest("[data-sort]");
  if (!btn) return;
  var key = btn.getAttribute("data-sort");
  if (ms.sortKey === key) ms.sortDir = ms.sortDir === "asc" ? "desc" : "asc";
  else {
    ms.sortKey = key;
    ms.sortDir = key === "name" ? "asc" : "desc";
  }
  renderWindows();
});

var msTimer;
UPCReport.onChange(function () {
  clearTimeout(msTimer);
  msTimer = setTimeout(loadWindows, 250);
});

UPCReport.ready.then(loadWindows);
