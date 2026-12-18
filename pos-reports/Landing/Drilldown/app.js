var DATASET = "TransactionsABCReports";

var LANDING_URL = /\/Drilldown\//i.test(window.location.pathname) ? "../index.html" : "";

var FILTERS = [
  { key: "memberName", label: "Member Name", field: "memberName", defaults: ["Member A"], allOption: "All Members" },
  { key: "businessUnit", label: "POS Business Unit", field: "businessUnit" },
  { key: "class", label: "POS Class", field: "class" },
  { key: "subclass", label: "POS SubClass", field: "subclass" }
];

var COMP_FIELD = "compFlag";

var PERIODS = [
  { key: "last7", label: "Last Week", week: true },
  { key: "last90", label: "Last 90 Days", days: 90 },
  { key: "thisYear", label: "This Year", ytd: true },
  { key: "custom", label: "Custom Range", range: true }
];
var PERIOD_DEFAULT = "last7";
var DATE_FIELD = "transactionDate";

var AS_OF_FIELD = "asOfDate";

var DESIGN_WIDTH = 1600;

function fitToScreen() {
  var available = document.documentElement.clientWidth || window.innerWidth;
  var zoom = Math.min(1, available / DESIGN_WIDTH);
  var root = document.documentElement.style;
  root.setProperty("--zoom", String(zoom));
  root.setProperty("--design-width", DESIGN_WIDTH + "px");
}

fitToScreen();
window.addEventListener("resize", fitToScreen);

var MAX_OPTIONS = 300;

var CHEVRON = '<svg class="dd__chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
var CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

var state = {
  comp: "all",
  ly: "off",
  selected: {},
  options: {},
  openKey: null,
  search: {},
  problem: {},
  draft: {},
  asOfYmd: "",
  period: {
    key: PERIOD_DEFAULT,
    from: "",
    to: "",
    draftKey: PERIOD_DEFAULT,
    draftFrom: "",
    draftTo: "",
    flags: {},
    problems: {}
  }
};

var PERIOD_KEY = "__period";

var listeners = [];
var els = {
  filters: document.getElementById("filters"),
  clearAll: document.getElementById("clear-all"),
  sampleBadge: document.getElementById("sample-badge"),
  toast: document.getElementById("toast"),
  asOf: document.getElementById("as-of"),
  asOfDate: document.getElementById("as-of-date"),
  periodRange: document.getElementById("period-range"),
  periodRangeText: document.getElementById("period-range-text")
};

FILTERS.forEach(function (f) {
  state.selected[f.key] = (f.defaults || []).slice();
  state.options[f.key] = [];
  state.search[f.key] = "";
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, function (ch) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
  });
}

var toastTimer;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    els.toast.classList.remove("is-visible");
  }, 3000);
}

function hasDomo() {
  return !!(window.domo && typeof domo.get === "function" && domo.env && domo.env.userId);
}


function activeSelections(skipKey) {
  return FILTERS.filter(function (f) {
    return f.key !== skipKey && state.selected[f.key].length;
  });
}

var MAX_NARROW_VALUES = 200;

function buildFilterParam(skipKey) {
  var parts = activeSelections(skipKey)
    .filter(function (f) {
      return state.selected[f.key].length <= MAX_NARROW_VALUES;
    })
    .map(function (f) {
      return f.field + " in " + JSON.stringify(state.selected[f.key]);
    });
  var p = periodState();
  if (p && !p.range) parts.push(p.field + " in " + JSON.stringify([p.value]));
  var comp = compState();
  if (comp) parts.push(comp.field + " in " + JSON.stringify([comp.value]));
  return parts.join(", ");
}

function toRows(resp) {
  if (typeof resp === "string") {
    try {
      resp = JSON.parse(resp);
    } catch (e) {
      throw new Error("Unexpected text response from Domo: " + resp.slice(0, 200));
    }
  }
  if (resp == null) return [];
  if (Array.isArray(resp)) return resp;
  if (Array.isArray(resp.rows) && Array.isArray(resp.columns)) {
    var names = resp.columns.map(function (c) {
      return typeof c === "string" ? c : c.name || c.alias || c.columnName;
    });
    return resp.rows.map(function (r) {
      if (!Array.isArray(r)) return r;
      var obj = {};
      names.forEach(function (n, i) {
        obj[n] = r[i];
      });
      return obj;
    });
  }
  if (Array.isArray(resp.rows)) return resp.rows;
  if (Array.isArray(resp.data)) return resp.data;
  throw new Error("Unexpected response from Domo: " + JSON.stringify(resp).slice(0, 300));
}

var domoSource = {
  distinct: function (filter, narrow) {
    var url = "/data/v1/" + DATASET + "?fields=" + encodeURIComponent(filter.field) +
      "&groupby=" + encodeURIComponent(filter.field);
    var where = narrow === false ? "" : buildFilterParam(filter.key);
    if (where) url += "&filter=" + encodeURIComponent(where);
    return domo.get(url).then(function (resp) {
      return toRows(resp).map(function (r) {
        return r[filter.field];
      });
    });
  }
};

var sampleSource = {
  rows: null,
  build: function () {
    var rows = [];
    var units = ["Business Unit A", "Business Unit B", "Business Unit C"];
    var programs = ["Program 1", "Program 2", "Program 3", "Program 4"];
    var brands = ["Brand North", "Brand South", "Brand East", "Brand West", "Brand Central"];
    var statuses = ["Active", "Discontinued", "Seasonal"];
    for (var i = 0; i < 60; i++) {
      rows.push({
        businessUnit: units[i % units.length],
        programName: programs[i % programs.length],
        brand: brands[i % brands.length],
        abcItemStatus: statuses[i % statuses.length],
        upc: String(100000000000 + i * 7919),
        partnercoItem: "Sample Item " + (i + 1),
        itemBarcode: "ABC-" + String(10000 + i * 37),
        lastWeek: i % 4 === 0 ? "Y" : "N",
        last90Days: i % 2 === 0 ? "Y" : "N",
        ytd: "Y",
        department: "Department " + ((i % 4) + 1),
        class: "Class " + ((i % 6) + 1),
        subclass: "SubClass " + ((i % 9) + 1),
        memberName: ["Member A", "Member D", "Member W"][i % 3],
        region: ["North", "South", "East", "West"][i % 4],
        compFlag: i % 3 === 0 ? "N" : "Y"
      });
    }
    return rows;
  },
  values: function (field) {
    if (!this.rows) this.rows = this.build();
    var seen = [];
    this.rows.forEach(function (row) {
      if (seen.indexOf(row[field]) === -1) seen.push(row[field]);
    });
    return Promise.resolve(seen);
  },
  distinct: function (filter) {
    if (!this.rows) this.rows = this.build();
    var others = activeSelections(filter.key);
    var seen = {};
    this.rows.forEach(function (row) {
      var keep = others.every(function (f) {
        return state.selected[f.key].indexOf(row[f.field]) !== -1;
      });
      if (keep) seen[row[filter.field]] = true;
    });
    return Promise.resolve(Object.keys(seen));
  }
};

domoSource.values = function (field) {
  var url = "/data/v1/" + DATASET + "?fields=" + encodeURIComponent(field) + "&groupby=" + encodeURIComponent(field);
  return domo.get(url).then(function (resp) {
    return toRows(resp).map(function (r) {
      return r[field];
    });
  });
};

var source = hasDomo() ? domoSource : sampleSource;


function findPeriod(key) {
  return PERIODS.filter(function (p) {
    return p.key === key;
  })[0];
}

var FALSY_FLAGS = ["0", "n", "no", "false", "f"];
var TRUTHY_FLAGS = ["y", "yes", "1", "true", "t"];

function pickFlagValue(values) {
  var truthy = values.filter(function (v) {
    if (v === null || v === undefined || v === "" || v === false || v === 0) return false;
    return FALSY_FLAGS.indexOf(String(v).trim().toLowerCase()) === -1;
  });
  if (truthy.length === 1) return { ok: true, value: truthy[0] };
  var preferred = truthy.filter(function (v) {
    return TRUTHY_FLAGS.indexOf(String(v).trim().toLowerCase()) !== -1;
  });
  return preferred.length === 1 ? { ok: true, value: preferred[0] } : { ok: false };
}

function detectPeriods() {
  return probeSchema().then(function (columns) {
    return Promise.all(
      PERIODS.map(function (p) {
        var dated = p.range || p.days || p.ytd || p.week;
        var field = dated ? DATE_FIELD : p.field;
        if (columns && columns.indexOf(field) === -1) {
          return { key: p.key, problem: "Column “" + field + "” isn’t in " + DATASET + "." };
        }
        if (dated) return { key: p.key };
        return source
          .values(p.field)
          .then(function (values) {
            var pick = pickFlagValue(values);
            return pick.ok
              ? { key: p.key, value: pick.value }
              : { key: p.key, problem: "Couldn’t tell which value of “" + p.field + "” marks rows in the period (values: " + values.slice(0, 6).join(", ") + ")." };
          })
          .catch(function (err) {
            return { key: p.key, problem: "Couldn’t read “" + p.field + "” (" + errorText(err) + ")." };
          });
      })
    ).then(function (results) {
      results.forEach(function (r) {
        if (r.problem) state.period.problems[r.key] = r.problem;
        else if ("value" in r) state.period.flags[r.key] = r.value;
      });
      var current = state.period.key;
      if (current && state.period.problems[current]) {
        var fallback = PERIODS.filter(function (p) {
          return !p.range && !state.period.problems[p.key];
        })[0];
        state.period.key = fallback ? fallback.key : null;
        showToast(
          findPeriod(current).label + " isn’t available; showing " + (fallback ? fallback.label : "all dates") + " instead."
        );
      }
    });
  });
}

function periodState() {
  var p = findPeriod(state.period.key);
  if (!p || state.period.problems[p.key]) return null;
  if (p.range) {
    if (!state.period.from || !state.period.to) return null;
    return { key: p.key, label: p.label, range: true, field: DATE_FIELD, from: state.period.from, to: state.period.to };
  }
  if (p.days || p.ytd || p.week) {
    var to = state.asOfYmd || toYmd(new Date(Date.now() - 864e5));
    if (p.week) to = addDaysYmd(to, -((new Date(to + "T00:00:00Z").getUTCDay() + 1) % 7));
    var from = p.week ? addDaysYmd(to, -6) : p.ytd ? to.slice(0, 4) + "-01-01" : addDaysYmd(to, -(p.days - 1));
    return { key: p.key, label: p.label, range: true, rolling: true, field: DATE_FIELD, from: from, to: to };
  }
  if (!(p.key in state.period.flags)) return null;
  return { key: p.key, label: p.label, field: p.field, value: state.period.flags[p.key] };
}

function addDaysYmd(ymd, n) {
  var q = ymd.split("-");
  return new Date(Date.UTC(+q[0], +q[1] - 1, +q[2] + n)).toISOString().slice(0, 10);
}

function formatDate(value, long) {
  if (value == null || value === "") return "";
  var m = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  var d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(value);
  if (isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-US", { month: long ? "long" : "short", day: "numeric", year: "numeric" });
}

function periodSummary() {
  var p = findPeriod(state.period.key);
  if (!p) return { text: "All dates", placeholder: true };
  if (p.range) {
    return state.period.from && state.period.to
      ? { text: formatDate(state.period.from) + " – " + formatDate(state.period.to), placeholder: false }
      : { text: "Custom Range", placeholder: true };
  }
  return { text: p.label, placeholder: false };
}

function defaultPeriodKey() {
  if (!state.period.problems[PERIOD_DEFAULT]) return PERIOD_DEFAULT;
  var p = PERIODS.filter(function (x) {
    return !x.range && !state.period.problems[x.key];
  })[0];
  return p ? p.key : null;
}

function periodDraftChanged() {
  var pd = state.period;
  if (pd.draftKey !== pd.key) return true;
  return pd.draftKey === "custom" && (pd.draftFrom !== pd.from || pd.draftTo !== pd.to);
}

function renderPeriodDropdown() {
  var open = state.openKey === PERIOD_KEY;
  var s = periodSummary();
  var draftKey = open ? state.period.draftKey : state.period.key;

  var options = PERIODS.map(function (p) {
    var problem = state.period.problems[p.key];
    return (
      '<li><button type="button" class="dd__option dd__radio' + (problem ? " is-problem" : "") + '" role="option" ' +
      'data-role="period-option" data-period="' + p.key + '" aria-selected="' + (draftKey === p.key) + '"' +
      (problem ? ' disabled title="' + escapeHtml(problem) + '"' : "") + ">" +
      '<span class="dd__check dd__check--radio">' + CHECK + "</span>" +
      '<span class="dd__option-text">' + escapeHtml(p.label) + "</span>" +
      (problem ? '<span class="dd__warn" aria-hidden="true">!</span>' : "") +
      "</button></li>"
    );
  }).join("");

  var custom = "";
  if (open && draftKey === "custom" && !state.period.problems.custom) {
    var from = state.period.draftFrom || "";
    var to = state.period.draftTo || "";
    var maxAttr = state.asOfYmd ? ' max="' + state.asOfYmd + '"' : "";
    custom =
      '<div class="dd__range">' +
      '<label>From<input type="date" data-role="period-from" value="' + escapeHtml(from) + '"' + maxAttr + " /></label>" +
      '<label>To<input type="date" data-role="period-to" value="' + escapeHtml(to) + '"' + maxAttr + " /></label>" +
      (state.asOfYmd ? '<span class="dd__range-note">Latest date: ' + escapeHtml(formatDate(state.asOfYmd)) + "</span>" : "") +
      '<div class="dd__range-actions">' +
      '<button type="button" class="dd__pill" data-role="period-clear"' + (from || to ? "" : " disabled") + ">Clear dates</button>" +
      "</div>" +
      "</div>";
  }

  return (
    '<div class="dd dd--period dd--right' + (open ? " is-open" : "") + (state.period.key ? " is-active" : "") + '" data-key="' + PERIOD_KEY + '">' +
    '<span class="dd__label" id="dd-label-period">Time Frame</span>' +
    '<button type="button" class="dd__button" data-role="toggle" aria-haspopup="listbox" aria-expanded="' + open +
    '" aria-labelledby="dd-label-period dd-value-period">' +
    '<span class="dd__value' + (s.placeholder ? " is-placeholder" : "") + '" id="dd-value-period" title="' + escapeHtml(s.text) + '">' +
    escapeHtml(s.text) + "</span>" +
    CHEVRON +
    "</button>" +
    (open
      ? '<div class="dd__panel"><ul class="dd__list dd__list--plain" role="listbox">' + options + "</ul>" + custom +
        renderFooter(periodDraftChanged(), "Apply") + "</div>"
      : "") +
    "</div>"
  );
}

function choosePeriod(key) {
  var p = findPeriod(key);
  if (!p || state.period.problems[key]) return;
  state.period.draftKey = key;
  renderFilters();
  if (p.range) {
    var input = els.filters.querySelector('[data-role="period-from"]');
    if (input) input.focus();
  }
}

function applyPeriod() {
  var pd = state.period;
  if (pd.draftKey === "custom") {
    var from = pd.draftFrom;
    var to = pd.draftTo;
    if (!from || !to) {
      showToast("Pick both a From and a To date.");
      return;
    }
    if (state.asOfYmd && (from > state.asOfYmd || to > state.asOfYmd)) {
      showToast("Dates can’t be after " + formatDate(state.asOfYmd, true) + ", the latest date in the data.");
      return;
    }
    if (from > to) {
      var swap = from;
      from = to;
      to = swap;
    }
    pd.from = from;
    pd.to = to;
  }
  pd.key = pd.draftKey;
  state.openKey = null;
  filtersChanged();
}

function clearCustomRange() {
  state.period.draftFrom = "";
  state.period.draftTo = "";
  if (state.period.key === "custom") state.period.draftKey = defaultPeriodKey();
  renderFilters();
}


function toYmd(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

function flagLiteral(value) {
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return "'" + String(value).replace(/'/g, "''") + "'";
}

var rangeCache = {};
function flagPeriodRange(p) {
  if (rangeCache[p.key]) return rangeCache[p.key];
  var request;
  if (!hasDomo()) {
    var end = new Date(Date.now() - 864e5);
    var start = new Date(end);
    if (p.key === "lastWeek") start.setDate(end.getDate() - 6);
    else if (p.key === "last90Days") start.setDate(end.getDate() - 89);
    else start = new Date(end.getFullYear(), 0, 1);
    request = Promise.resolve({ from: toYmd(start), to: toYmd(end) });
  } else {
    var sql =
      "SELECT MIN(`" + DATE_FIELD + "`) AS fromDate, MAX(`" + DATE_FIELD + "`) AS toDate FROM `" + DATASET +
      "` WHERE `" + p.field + "` = " + flagLiteral(p.value);
    request = domo.post("/sql/v1/" + DATASET, sql, { contentType: "text/plain" }).then(function (resp) {
      var row = toRows(resp)[0] || {};
      return { from: row.fromDate, to: row.toDate };
    });
  }
  rangeCache[p.key] = request.catch(function (err) {
    delete rangeCache[p.key];
    throw err;
  });
  return rangeCache[p.key];
}

var rangeToken = 0;
function updatePeriodRange() {
  var token = ++rangeToken;
  var p = periodState();
  if (!p) {
    els.periodRange.hidden = true;
    return;
  }
  function show(from, to) {
    if (token !== rangeToken) return;
    els.periodRangeText.textContent =
      from && to ? formatDate(from) + " – " + formatDate(to) + (p.range && !p.rolling ? "" : " (" + p.label + ")") : p.label;
    els.periodRange.hidden = false;
  }
  if (p.range) {
    show(p.from, p.to);
    return;
  }
  if (state.period.problems.custom) {
    show(null, null);
    return;
  }
  flagPeriodRange(p).then(
    function (r) {
      show(r.from, r.to);
    },
    function (err) {
      if (window.console) console.warn("Couldn’t read the date range for " + p.label, err);
      show(null, null);
    }
  );
}


function asOfCacheKey() {
  return "posreports.asOf." + DATASET + "." + AS_OF_FIELD;
}

function fetchLatestAsOf() {
  var sql = "SELECT MAX(`" + AS_OF_FIELD + "`) AS v FROM `" + DATASET + "`";
  return domo.post("/sql/v1/" + DATASET, sql, { contentType: "text/plain" })
    .then(function (resp) {
      var v = (toRows(resp)[0] || {}).v;
      if (v == null || v === "") throw new Error("no value");
      return v;
    })
    .catch(function () {
      return domoSource.values(AS_OF_FIELD).then(function (values) {
        var dates = values.filter(function (v) {
          return v != null && v !== "";
        }).map(String).sort();
        return dates[dates.length - 1];
      });
    });
}

function showAsOfValue(latest) {
  var ymd = String(latest).match(/^\d{4}-\d{2}-\d{2}/);
  if (ymd) state.asOfYmd = ymd[0];
  else if (!isNaN(new Date(latest).getTime())) state.asOfYmd = toYmd(new Date(latest));
  els.asOfDate.textContent = formatDate(latest, true);
  els.asOf.hidden = false;
}

function latestAsOfValues() {
  if (!hasDomo()) return Promise.resolve([new Date(Date.now() - 864e5).toISOString().slice(0, 10)]);
  var cached = null;
  try {
    cached = localStorage.getItem(asOfCacheKey());
  } catch (e) {}
  var fresh = fetchLatestAsOf().then(function (v) {
    if (v != null && v !== "") {
      try {
        localStorage.setItem(asOfCacheKey(), String(v));
      } catch (e) {}
    }
    return v;
  });
  if (!cached) return fresh.then(function (v) { return v == null ? [] : [v]; });
  fresh.then(function (v) {
    if (v == null || String(v).slice(0, 10) === String(cached).slice(0, 10)) return;
    showAsOfValue(v);
    filtersChanged();
  }, function () {});
  return Promise.resolve([cached]);
}


function loadAsOf() {
  var request = latestAsOfValues();
  return request
    .then(function (values) {
      var dates = values.filter(function (v) {
        return v != null && v !== "";
      }).map(String).sort();
      if (!dates.length) return;
      var latest = dates[dates.length - 1];
      var ymd = String(latest).match(/^\d{4}-\d{2}-\d{2}/);
      if (ymd) state.asOfYmd = ymd[0];
      else if (!isNaN(new Date(latest).getTime())) state.asOfYmd = toYmd(new Date(latest));
      els.asOfDate.textContent = formatDate(latest, true);
      els.asOf.hidden = false;
    })
    .catch(function (err) {
      if (window.console) console.warn("Couldn’t read " + AS_OF_FIELD, err);
    });
}

function sortValues(values) {
  return values
    .filter(function (v) {
      return v !== null && v !== undefined && v !== "";
    })
    .map(String)
    .sort(function (a, b) {
      return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
    });
}

var schemaPromise = null;
function cachedSchema(fresh) {
  var key = "posreports.schema." + DATASET;
  var cached = null;
  try {
    cached = JSON.parse(localStorage.getItem(key) || "null");
  } catch (e) {}
  var saved = fresh.then(function (columns) {
    if (columns) {
      try {
        localStorage.setItem(key, JSON.stringify(columns));
      } catch (e) {}
    }
    return columns;
  });
  if (!Array.isArray(cached) || !cached.length) return saved;
  saved.then(function (columns) {
    schemaPromise = Promise.resolve(columns);
  });
  return Promise.resolve(cached);
}

function probeSchema() {
  if (!schemaPromise) {
    schemaPromise = !hasDomo()
      ? Promise.resolve(null)
      : cachedSchema(domo
          .get("/data/v1/" + DATASET + "?limit=1")
          .then(function (resp) {
            var rows = toRows(resp);
            return rows.length ? Object.keys(rows[0]) : null;
          })
          .catch(function (err) {
            if (window.console) console.error("Schema probe failed", err);
            return null;
          }));
  }
  return schemaPromise;
}

function errorText(err) {
  if (!err) return "unknown error";
  return [err.status ? "HTTP " + err.status : "", err.message || err.statusText || ""]
    .filter(Boolean)
    .join(" – ") || String(err);
}

var cascadeSupported = true;

function loadFilterValues(f) {
  return source.distinct(f, cascadeSupported).catch(function (err) {
    if (!cascadeSupported || !buildFilterParam(f.key)) throw err;
    return source.distinct(f, false).then(function (values) {
      if (err && err.status >= 400 && err.status < 500) cascadeSupported = false;
      if (window.console) console.warn("Cascading filters disabled; Domo rejected the filter param.", err);
      return values;
    });
  });
}

var defaultsChecked = false;

function looseName(s) {
  return String(s == null ? "" : s).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
}

function matchDefaults(defaults, options) {
  var result = [];
  defaults.forEach(function (d) {
    var want = looseName(d);
    var hits = options.filter(function (o) {
      return looseName(o) === want;
    });
    if (!hits.length) {
      var words = want.split(" ");
      hits = options.filter(function (o) {
        var have = " " + looseName(o) + " ";
        return words.every(function (w) {
          return have.indexOf(" " + w) !== -1;
        });
      });
      if (hits.length !== 1) hits = [];
    }
    if (hits[0] && result.indexOf(hits[0]) === -1) result.push(hits[0]);
  });
  return result;
}

var DEFAULTS_KEY = "posreports.defaults." + DATASET + ".";

function savedDefaults(f) {
  try {
    var v = JSON.parse(localStorage.getItem(DEFAULTS_KEY + f.field) || "null");
    return Array.isArray(v) && v.length ? v : null;
  } catch (e) {
    return null;
  }
}

function saveDefaults(f, values) {
  if (source !== domoSource || !values.length) return;
  try {
    localStorage.setItem(DEFAULTS_KEY + f.field, JSON.stringify(values));
  } catch (e) {
  }
}

function resolveDefaults() {
  function use(f, values) {
    f.resolvedDefaults = values;
    state.selected[f.key] = values.slice();
  }
  return Promise.all(FILTERS.map(function (f) {
    if (!f.defaults || f.keepSelection) return null;
    var saved = savedDefaults(f);
    if (saved) {
      use(f, saved);
      return null;
    }
    return source.distinct(f, false).then(function (values) {
      var fixed = matchDefaults(f.defaults, values);
      if (!fixed.length) return;
      use(f, fixed);
      saveDefaults(f, fixed);
    }, function () {
    });
  }));
}
var loadToken = 0;
var optionsLoaded = false;
var optionsRequested = false;
var optionsStale = false;
function loadOptions() {
  var token = ++loadToken;
  optionsRequested = true;
  optionsStale = false;
  return probeSchema().then(function (columns) {
    return Promise.all(
      FILTERS.map(function (f) {
        if (f.disabled) return { problem: "Disabled until the dataset column is confirmed." };
        if (state.problem[f.key]) return { problem: state.problem[f.key] };
        if (columns && columns.indexOf(f.field) === -1) {
          return { problem: "Column “" + f.field + "” isn’t in " + DATASET + "." };
        }
        return loadFilterValues(f)
          .then(function (values) {
            return { values: sortValues(values) };
          })
          .catch(function (err) {
            if (window.console) console.error("Filter values failed for " + f.field, err);
            if (defaultsChecked) {
              if (state.optionsStale) state.optionsStale[f.key] = true;
              showToast("Couldn’t refresh the " + f.label + " list (" + errorText(err) + "); showing the previous values.");
              return { values: state.options[f.key] };
            }
            return { problem: "Couldn’t load values for “" + f.field + "” (" + errorText(err) + ")." };
          });
      })
    ).then(function (results) {
      if (token !== loadToken) return;
      optionsLoaded = true;
      var changed = false;
      var missingDefaults = [];
      FILTERS.forEach(function (f, i) {
        var r = results[i];
        state.options[f.key] = r.values || [];
        if (r.problem && !state.problem[f.key]) {
          state.problem[f.key] = r.problem;
          if (state.selected[f.key].length) {
            state.selected[f.key] = [];
            changed = true;
          }
        }
        if (!defaultsChecked && f.defaults && !r.problem) {
          var fixed = matchDefaults(f.defaults, state.options[f.key]);
          if (fixed.length < f.defaults.length) missingDefaults.push(f.label);
          f.resolvedDefaults = fixed;
          saveDefaults(f, fixed);
          if (!f.keepSelection && fixed.join("\u0001") !== state.selected[f.key].join("\u0001")) {
            state.selected[f.key] = fixed;
            changed = true;
          }
        }
      });
      defaultsChecked = true;
      renderFilters();
      if (changed) {
        loadOptions();
        notify("filters");
      }
      if (missingDefaults.length) {
        showToast("Default not found in " + missingDefaults.join(", ") + "; showing all values instead.");
      }
    });
  });
}


function optionLabel(filter, v) {
  return filter.key === "memberName" && window.POSMemberNames ? POSMemberNames.short(v) : v;
}

function summary(filter) {
  var sel = state.selected[filter.key];
  if (!sel.length) return { text: filter.allOption || "All", placeholder: !filter.allOption };
  if (sel.length === 1) return { text: optionLabel(filter, sel[0]), placeholder: false };
  return { text: sel.length + " selected", placeholder: false };
}

function renderFilters() {
  var active = document.activeElement;
  var focusRole = active && active.closest && active.closest(".dd.is-open") && active.matches("input")
    ? active.getAttribute("data-role")
    : null;
  var openList = els.filters.querySelector(".dd.is-open .dd__list");
  var scrollTop = openList ? openList.scrollTop : 0;

  els.filters.innerHTML = FILTERS.map(function (f, i) {
    var problem = state.problem[f.key];
    var s = problem ? { text: "Unavailable", placeholder: true } : summary(f);
    var open = state.openKey === f.key && !problem;
    var count = state.selected[f.key].length;
    return (
      '<div class="dd' + (open ? " is-open" : "") + (count ? " is-active" : "") + (problem ? " is-problem" : "") +
      (f.prefixSelect ? " dd--prefix" : "") +
      (i >= FILTERS.length - 2 ? " dd--right" : "") + '" data-key="' + f.key + '"' +
      (problem ? ' title="' + escapeHtml(problem) + '"' : "") + ">" +
      '<span class="dd__label" id="dd-label-' + f.key + '">' + escapeHtml(f.label) + "</span>" +
      '<button type="button" class="dd__button" data-role="toggle" aria-haspopup="listbox" aria-expanded="' + open +
      '" aria-labelledby="dd-label-' + f.key + " dd-value-" + f.key + '"' + (problem ? " disabled" : "") + ">" +
      (problem ? '<span class="dd__warn" aria-hidden="true">!</span>' : "") +
      '<span class="dd__value' + (s.placeholder ? " is-placeholder" : "") + '" id="dd-value-' + f.key + '">' +
      escapeHtml(s.text) + "</span>" +
      (count > 1 ? '<span class="dd__badge">' + count + "</span>" : "") +
      CHEVRON +
      "</button>" +
      (open ? renderPanel(f) : "") +
      "</div>"
    );
  }).join("") + renderPeriodDropdown();

  var changedFromDefault = FILTERS.some(function (f) {
    var def = (f.resolvedDefaults || f.defaults || []).slice().sort().join("\u0001");
    return state.selected[f.key].slice().sort().join("\u0001") !== def;
  }) || state.period.key !== defaultPeriodKey();
  els.clearAll.disabled = !changedFromDefault && state.comp === "all" && state.ly === "off" &&
    !(window.DrillTable && DrillTable.isDrilled());

  if (state.openKey) {
    var list = els.filters.querySelector(".dd.is-open .dd__list");
    if (list) list.scrollTop = scrollTop;
    if (focusRole) {
      var input = els.filters.querySelector('.dd.is-open [data-role="' + focusRole + '"]');
      if (input) {
        input.focus();
        if (input.type === "text" || input.type === "search") {
          input.setSelectionRange(input.value.length, input.value.length);
        }
      }
    }
  }
}

function highlight(value, term) {
  var i = term ? value.toLowerCase().indexOf(term) : -1;
  if (i === -1) return escapeHtml(value);
  return (
    escapeHtml(value.slice(0, i)) +
    '<mark class="dd__hit">' + escapeHtml(value.slice(i, i + term.length)) + "</mark>" +
    escapeHtml(value.slice(i + term.length))
  );
}

function fmtCount(n) {
  return n.toLocaleString("en-US");
}

function renderPanel(filter) {
  var raw = state.search[filter.key];
  var term = raw.trim().toLowerCase();
  var selected = draftOf(filter.key);
  var all = state.options[filter.key];
  var allSet = new Set(all);
  var selSet = new Set(selected);

  var pool = selected
    .filter(function (v) {
      return !allSet.has(v);
    })
    .concat(all);

  var matches = term
    ? pool.filter(function (v) {
        return optionLabel(filter, v).toLowerCase().indexOf(term) !== -1 || v.toLowerCase().indexOf(term) !== -1;
      })
    : pool;
  var shown = matches.slice(0, MAX_OPTIONS);

  var items = shown
    .map(function (v) {
      var isSel = selSet.has(v);
      return (
        '<li><button type="button" class="dd__option" role="option" data-role="option" data-value="' +
        escapeHtml(v) + '" aria-selected="' + isSel + '">' +
        '<span class="dd__check">' + CHECK + "</span>" +
        '<span class="dd__option-text">' + highlight(optionLabel(filter, v), term) + "</span>" +
        "</button></li>"
      );
    })
    .join("");

  if (filter.allOption) {
    items =
      '<li><button type="button" class="dd__option dd__option--all" role="option" data-role="all-option" aria-selected="' +
      !selected.length + '">' +
      '<span class="dd__check">' + CHECK + "</span>" +
      '<span class="dd__option-text">' + escapeHtml(filter.allOption) + "</span>" +
      "</button></li>" + items;
  }

  var note = "";
  if (!matches.length) note = '<div class="dd__note">' + (optionsLoaded ? "No matches." : "Loading values…") + "</div>";
  else if (matches.length > shown.length) {
    note = '<div class="dd__note">Showing ' + fmtCount(shown.length) + " of " + fmtCount(matches.length) + ". Type to narrow the list.</div>";
  }

  var prefixBtn = "";
  if (filter.prefixSelect && term) {
    var starts = prefixMatches(filter.key).length;
    prefixBtn =
      '<button type="button" class="dd__pill is-primary" data-role="select-prefix"' + (starts ? "" : " disabled") + ">" +
      "Select all starting with “" + escapeHtml(raw.trim()) + "” (" + fmtCount(starts) + ")</button>";
  }

  return (
    '<div class="dd__panel">' +
    '<input class="dd__search" type="search" data-role="search" placeholder="Search ' + escapeHtml(filter.label) +
    '" value="' + escapeHtml(raw) + '" aria-label="Search ' + escapeHtml(filter.label) + '" autocomplete="off" />' +
    '<div class="dd__actions">' +
    (filter.allOption
      ? ""
      : '<button type="button" class="dd__pill" data-role="select-matches"' + (matches.length ? "" : " disabled") + ">" +
        "Select all (" + fmtCount(matches.length) + ")</button>") +
    prefixBtn +
    '<button type="button" class="dd__pill" data-role="clear"' + (selected.length ? "" : " disabled") + ">Clear</button>" +
    renderApply(filterDraftChanged(filter.key), "Apply" + (selected.length ? " (" + fmtCount(selected.length) + ")" : filter.allOption ? " (All)" : "")) +
    "</div>" +
    '<ul class="dd__list" role="listbox" aria-multiselectable="true">' + items + "</ul>" +
    note +
    "</div>"
  );
}

function prefixMatches(key) {
  var prefix = state.search[key].trim().toLowerCase();
  if (!prefix) return [];
  return state.options[key].filter(function (v) {
    return v.toLowerCase().indexOf(prefix) === 0;
  });
}

function selectPrefix(key) {
  var matches = prefixMatches(key);
  if (!matches.length) return;
  var sel = draftOf(key);
  var added = 0;
  matches.forEach(function (v) {
    if (sel.indexOf(v) === -1) {
      sel.push(v);
      added++;
    }
  });
  showToast(
    "Selected " + fmtCount(matches.length) + " value" + (matches.length === 1 ? "" : "s") +
    " starting with “" + state.search[key].trim() + "”" + (added < matches.length ? " (" + fmtCount(added) + " new)" : "") + ". Click Apply to use them."
  );
  renderFilters();
}


var comp = { value: null, problem: null };

function compState() {
  if (state.comp !== "comp" || comp.problem || comp.value === null) return null;
  return { field: COMP_FIELD, value: comp.value };
}

function compCacheKey() {
  return "posreports.compValue." + DATASET + "." + COMP_FIELD;
}

try {
  var cachedComp = JSON.parse(localStorage.getItem(compCacheKey()) || "null");
  if (cachedComp != null && cachedComp !== "") comp.value = cachedComp;
} catch (e) {}

function detectComp() {
  return probeSchema().then(function (columns) {
    if (columns && columns.indexOf(COMP_FIELD) === -1) {
      comp.problem = "Column “" + COMP_FIELD + "” isn’t in " + DATASET + ".";
      return;
    }
    return source.values(COMP_FIELD).then(
      function (values) {
        var pick = pickFlagValue(values);
        if (pick.ok) {
          comp.value = pick.value;
          try {
            localStorage.setItem(compCacheKey(), JSON.stringify(pick.value));
          } catch (e) {}
        } else comp.problem = "Couldn’t tell which value of “" + COMP_FIELD + "” marks comp sales.";
      },
      function (err) {
        comp.problem = "Couldn’t read “" + COMP_FIELD + "” (" + errorText(err) + ").";
      }
    );
  });
}

var compPromise = null;
function ensureComp() {
  if (!compPromise) compPromise = detectComp();
  return compPromise;
}

function renderComp() {
  var card = document.getElementById("comp");
  card.classList.toggle("is-problem", !!comp.problem);
  card.title = comp.problem || "";
  var opts = card.querySelectorAll(".measure__opt");
  for (var i = 0; i < opts.length; i++) {
    opts[i].disabled = !!comp.problem;
    opts[i].setAttribute("aria-checked", String(opts[i].getAttribute("data-comp") === state.comp));
  }
}


function renderLy() {
  var opts = document.getElementById("ly").querySelectorAll(".measure__opt");
  for (var i = 0; i < opts.length; i++) {
    opts[i].setAttribute("aria-checked", String(opts[i].getAttribute("data-ly") === state.ly));
  }
}


function notify(reason) {
  var snapshot = getState();
  listeners.forEach(function (fn) {
    fn(snapshot, reason);
  });
}

function filtersChanged() {
  renderFilters();
  optionsStale = true;
  (window.POSLoad ? POSLoad.whenIdle : function (fn) { fn(); })(function () {
    if (optionsStale) loadOptions();
  });
  updatePeriodRange();
  notify("filters");
}

function openDropdown(key) {
  state.openKey = state.openKey === key ? null : key;
  if (state.openKey && (!optionsRequested || optionsStale)) loadOptions();
  if (key === PERIOD_KEY) {
    state.period.draftKey = state.period.key;
    state.period.draftFrom = state.period.from;
    state.period.draftTo = state.period.to;
  } else if (state.openKey === key) {
    state.draft[key] = state.selected[key].slice();
  }
  renderFilters();
  var input = els.filters.querySelector(".dd.is-open .dd__search");
  if (input) input.focus();
}

function closeDropdown() {
  if (!state.openKey) return;
  var key = state.openKey;
  state.openKey = null;
  renderFilters();
  var btn = els.filters.querySelector('.dd[data-key="' + key + '"] .dd__button');
  if (btn) btn.focus();
}

function toggleValue(key, value) {
  var sel = draftOf(key);
  var i = sel.indexOf(value);
  if (i === -1) sel.push(value);
  else sel.splice(i, 1);
  renderFilters();
}

function selectMatches(key) {
  var term = state.search[key].toLowerCase();
  var sel = draftOf(key);
  var have = new Set(sel);
  state.options[key].forEach(function (v) {
    if ((!term || v.toLowerCase().indexOf(term) !== -1) && !have.has(v)) {
      sel.push(v);
      have.add(v);
    }
  });
  renderFilters();
}

function clearFilter(key) {
  state.draft[key] = [];
  renderFilters();
}

function draftOf(key) {
  if (!state.draft[key]) state.draft[key] = state.selected[key].slice();
  return state.draft[key];
}

function filterDraftChanged(key) {
  var a = draftOf(key).slice().sort();
  var b = state.selected[key].slice().sort();
  return a.join("\u0001") !== b.join("\u0001");
}

function renderApply(changed, applyLabel) {
  return (
    '<button type="button" class="dd__pill is-primary dd__apply" data-role="apply"' + (changed ? "" : " disabled") + ">" +
    escapeHtml(applyLabel) + "</button>"
  );
}

function renderFooter(changed, applyLabel) {
  return '<div class="dd__footer">' + renderApply(changed, applyLabel) + "</div>";
}

function applyFilter(key) {
  state.selected[key] = draftOf(key).slice();
  FILTERS.forEach(function (f) {
    if (f.key === key) f.keepSelection = true;
  });
  state.openKey = null;
  recordRecent(key, state.selected[key]);
  filtersChanged();
}


var REPORT_ID = "drilldown";
var REPORT_TITLE = "Drilldown Report";
var RECENT_MAX = 12;

function recentStorageKey() {
  var user = window.domo && domo.env && domo.env.userId ? domo.env.userId : "local";
  return "posreports.recentFilters." + user;
}

function readRecent() {
  try {
    var list = JSON.parse(localStorage.getItem(recentStorageKey()) || "[]");
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function writeRecent(list) {
  try {
    localStorage.setItem(recentStorageKey(), JSON.stringify(list.slice(0, RECENT_MAX)));
  } catch (e) {}
}

function recordRecent(key, values) {
  if (!values.length) return;
  var f = FILTERS.filter(function (x) {
    return x.key === key;
  })[0];
  if (!f) return;
  var sig = REPORT_ID + "|" + key + "|" + values.slice().sort().join("\u0001");
  var list = readRecent().filter(function (r) {
    return r.sig !== sig;
  });
  list.unshift({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    sig: sig,
    reportId: REPORT_ID,
    reportTitle: REPORT_TITLE,
    filterKey: key,
    filterLabel: f.label,
    values: values.slice(),
    at: Date.now()
  });
  writeRecent(list);
}

function applyRecentFromHash() {
  var m = window.location.hash.match(/recent=([\w-]+)/);
  if (!m) return;
  var saved = [];
  try {
    var user = window.domo && domo.env && domo.env.userId ? domo.env.userId : "local";
    saved = JSON.parse(localStorage.getItem("posreports.savedFilters." + user) || "[]");
    if (!Array.isArray(saved)) saved = [];
  } catch (e) {}
  var entry = readRecent().concat(saved).filter(function (r) {
    return r.id === m[1] && r.reportId === REPORT_ID;
  })[0];
  if (history.replaceState) history.replaceState(null, "", window.location.pathname + window.location.search);
  if (!entry) return;
  var f = FILTERS.filter(function (x) {
    return x.key === entry.filterKey;
  })[0];
  if (!f || f.disabled) return;
  state.selected[f.key] = entry.values.slice();
  f.keepSelection = true;
}


function getState() {
  var selected = {};
  FILTERS.forEach(function (f) {
    selected[f.field] = state.selected[f.key].slice();
  });
  return {
    comp: state.comp,
    compFilter: compState(),
    compareLy: state.ly === "on",
    filters: selected,
    period: periodState(),
    where: buildFilterParam(null)
  };
}

var readyResolve;
window.UPCReport = {
  getState: getState,
  ready: new Promise(function (resolve) {
    readyResolve = resolve;
  }),
  onChange: function (fn) {
    listeners.push(fn);
  },
  periodRange: function () {
    var p = periodState();
    if (!p) return Promise.resolve(null);
    if (p.range) return Promise.resolve({ from: p.from, to: p.to, week: p.key === "last7" });
    return flagPeriodRange(p).then(function (r) {
      return r && r.from && r.to ? { from: String(r.from).slice(0, 10), to: String(r.to).slice(0, 10) } : null;
    });
  }
};


function init() {
  applyRecentFromHash();
  els.sampleBadge.hidden = source !== sampleSource;

  var homeBtn = document.getElementById("home-btn");
  if (LANDING_URL) {
    homeBtn.addEventListener("click", function (e) {
      e.preventDefault();
      if (!/^[a-z]+:|^\//i.test(LANDING_URL)) window.location.href = LANDING_URL + window.location.search;
      else if (window.domo && typeof domo.navigate === "function") domo.navigate(LANDING_URL);
      else window.location.href = LANDING_URL;
    });
  } else {
    homeBtn.hidden = true;
  }

  els.filters.addEventListener("click", function (e) {
    var dd = e.target.closest(".dd");
    if (!dd) return;
    var key = dd.getAttribute("data-key");
    var role = e.target.closest("[data-role]");
    if (!role) return;

    switch (role.getAttribute("data-role")) {
      case "toggle":
        openDropdown(key);
        break;
      case "option":
        toggleValue(key, role.getAttribute("data-value"));
        break;
      case "select-matches":
        selectMatches(key);
        break;
      case "all-option":
        clearFilter(key);
        break;
      case "clear":
        clearFilter(key);
        break;
      case "select-prefix":
        selectPrefix(key);
        break;
      case "period-option":
        choosePeriod(role.getAttribute("data-period"));
        break;
      case "apply":
        if (key === PERIOD_KEY) applyPeriod();
        else applyFilter(key);
        break;
      case "period-clear":
        clearCustomRange();
        break;
    }
  });

  els.filters.addEventListener("input", function (e) {
    var dateRole = e.target.getAttribute("data-role");
    if (dateRole === "period-from" || dateRole === "period-to") {
      state.period[dateRole === "period-from" ? "draftFrom" : "draftTo"] = e.target.value;
      var clearBtn = els.filters.querySelector('[data-role="period-clear"]');
      if (clearBtn) clearBtn.disabled = !(state.period.draftFrom || state.period.draftTo);
      var applyBtn = els.filters.querySelector('.dd--period [data-role="apply"]');
      if (applyBtn) applyBtn.disabled = !periodDraftChanged();
      return;
    }
    if (e.target.getAttribute("data-role") !== "search") return;
    var key = e.target.closest(".dd").getAttribute("data-key");
    state.search[key] = e.target.value;
    renderFilters();
  });

  els.filters.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      e.preventDefault();
      closeDropdown();
      return;
    }
    if (e.key === "Enter" && e.target.getAttribute("data-role") === "search") {
      var dd = e.target.closest(".dd");
      var f = FILTERS.filter(function (x) {
        return x.key === dd.getAttribute("data-key");
      })[0];
      if (f && f.prefixSelect) {
        e.preventDefault();
        selectPrefix(f.key);
      }
      return;
    }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    var panel = e.target.closest(".dd__panel");
    if (!panel) return;
    var opts = Array.prototype.slice.call(panel.querySelectorAll(".dd__option"));
    if (!opts.length) return;
    e.preventDefault();
    var i = opts.indexOf(document.activeElement);
    var next = e.key === "ArrowDown" ? Math.min(i + 1, opts.length - 1) : i - 1;
    var searchBox = panel.querySelector(".dd__search");
    if (next < 0) {
      if (searchBox) searchBox.focus();
    } else opts[next].focus();
  });

  document.addEventListener("click", function (e) {
    if (state.openKey && !e.target.closest(".dd")) {
      state.openKey = null;
      renderFilters();
    }
  });

  els.clearAll.addEventListener("click", function () {
    FILTERS.forEach(function (f) {
      state.selected[f.key] = (f.resolvedDefaults || f.defaults || []).slice();
      f.keepSelection = false;
      state.search[f.key] = "";
    });
    state.period.key = defaultPeriodKey() || state.period.key;
    state.comp = "all";
    state.ly = "off";
    renderComp();
    renderLy();
    if (window.DrillTable) DrillTable.reset();
    state.openKey = null;
    filtersChanged();
  });

  document.getElementById("ly").addEventListener("click", function (e) {
    var opt = e.target.closest(".measure__opt");
    if (!opt || opt.getAttribute("data-ly") === state.ly) return;
    state.ly = opt.getAttribute("data-ly");
    renderLy();
    renderFilters();
    notify("compare");
  });

  document.getElementById("comp").addEventListener("click", function (e) {
    var opt = e.target.closest(".measure__opt");
    if (!opt || opt.disabled || opt.getAttribute("data-comp") === state.comp) return;
    state.comp = opt.getAttribute("data-comp");
    renderComp();
    if (state.comp === "comp" && comp.value === null && !comp.problem) {
      ensureComp().then(function () {
        renderComp();
        filtersChanged();
      });
      return;
    }
    filtersChanged();
  });

  renderFilters();
  renderComp();
  renderLy();
  var asOfLoaded = loadAsOf();
  Promise.all([detectPeriods(), asOfLoaded, resolveDefaults()])
    .catch(function (err) {
      if (window.console) console.error("POS Period setup failed", err);
    })
    .then(function () {
      renderFilters();
      readyResolve();
      (window.POSLoad ? POSLoad.whenIdle : function (fn) { fn(); })(function () {
        if (!optionsRequested) loadOptions();
        ensureComp().then(renderComp);
      });
      updatePeriodRange();
    });
}

init();
