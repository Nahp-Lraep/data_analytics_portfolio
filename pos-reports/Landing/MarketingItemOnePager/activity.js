(function () {
  if (window.POSActivity) return;

  var BASE = "/domo/datastores/v1/collections/ActivityLog/documents/";
  var SESSION_KEY = "posreports.activity.session";
  var OUTBOX_KEY = "posreports.activity.outbox";
  var NAME_KEY = "posreports.activity.userName";
  var BEAT_MS = 30 * 1000;
  var IDLE_MS = 5 * 60 * 1000;
  var SESSION_GAP_MS = 10 * 60 * 1000;
  var OUTBOX_MAX = 50;

  var NEVER_LOG = ["App Owner"];
  var excluded = false;

  var TITLES = {
    MemberPerformance: "Member Performance: POS and PartnerCo",
    PartnerCoItemSalesPct: "PartnerCo Item Sales %",
    UPCSalesUnitsbyMember: "UPC Sales & Units by Member",
    PartnerCoSalesTrend: "PartnerCo Sales Trend",
    POSSalesTrend: "POS Sales Trend",
    UPCSalesvsLY: "UPC Sales vs Last Year",
    Drilldown: "Drilldown Report",
    CategoryOverview: "Category Overview",
    MarketingItemOnePager: "DIY Program Summary",
    MemberPurchaseGaps: "Member Purchase Gaps",
    PartnerCoSalesGap: "PartnerCo Sales Gaps",
    ItemRetail: "Item Retail",
    ItemCost: "Item Cost",
    RegionMap: "Region Map"
  };

  var isHome = !!(document.currentScript && document.currentScript.hasAttribute("data-home"));
  var printTab = /op-print=/.test(location.hash);

  function noop() {}

  window.POSActivity = { logExport: noop, drain: noop, openLog: openLog };
  if (printTab) return;

  function openLog() {
    var href = (isHome ? "" : "../") + "activity.html" + location.search;
    if (isHome && typeof window.goToBundledReport === "function") window.goToBundledReport(href);
    else location.href = href;
  }

  window.addEventListener("keydown", function (e) {
    if (!(e.ctrlKey && e.shiftKey && e.altKey)) return;
    if (e.code !== "KeyL" && String(e.key).toLowerCase() !== "l") return;
    e.preventDefault();
    openLog();
  }, true);

  function domoOk() {
    return !!(window.domo && typeof domo.post === "function" && typeof domo.put === "function" &&
      domo.env && domo.env.userId);
  }

  function readJson(store, key) {
    try {
      return JSON.parse(store.getItem(key) || "null");
    } catch (e) {
      return null;
    }
  }

  function writeJson(store, key, value) {
    try {
      store.setItem(key, JSON.stringify(value));
    } catch (e) {
    }
  }

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }


  function folder() {
    var parts = location.pathname.split("/");
    return parts.length > 1 ? parts[parts.length - 2] : "";
  }

  function currentReport() {
    if (isHome) return { key: "home", title: "Home page" };
    var f = folder();
    if (f === "CategoryOverview" && document.documentElement.classList.contains("page-onepagers")) {
      return { key: "CategoryOverview/onepagers", title: "Trade Show Program Summary" };
    }
    return { key: f, title: TITLES[f] || document.title || f };
  }


  function create(content) {
    return domo.post(BASE, { content: content });
  }

  function update(id, content) {
    return domo.put(BASE + id, { content: content });
  }

  function outboxAdd(item) {
    var box = readJson(localStorage, OUTBOX_KEY);
    box = Array.isArray(box) ? box : [];
    box = box.filter(function (b) {
      return !(item.content.type === "visit" && b.content && b.content.type === "visit" &&
        b.content.visitId === item.content.visitId);
    });
    box.push(item);
    writeJson(localStorage, OUTBOX_KEY, box.slice(-OUTBOX_MAX));
  }

  function drain() {
    if (excluded || !domoOk()) return;
    var box = readJson(localStorage, OUTBOX_KEY);
    if (!Array.isArray(box) || !box.length) return;
    writeJson(localStorage, OUTBOX_KEY, []);
    box.forEach(function (item) {
      if (!item || !item.content || item.content.userId !== domo.env.userId) return;
      var send = item.id ? update(item.id, item.content) : create(item.content);
      send.catch(function () {
        outboxAdd(item);
      });
    });
  }


  var userName = "";

  function cleanName(name) {
    var s = String(name || "").replace(/\+/g, " ");
    try {
      s = decodeURIComponent(s);
    } catch (e) {
    }
    return s.trim();
  }

  function lookUpName() {
    if (domo.env.userName) return Promise.resolve(cleanName(domo.env.userName));
    try {
      var saved = sessionStorage.getItem(NAME_KEY);
      if (saved) return Promise.resolve(saved);
    } catch (e) {
    }
    return domo.get("/domo/users/v1/" + domo.env.userId + "?includeDetails=false").then(function (u) {
      var name = (u && (u.displayName || u.name)) || "";
      try {
        sessionStorage.setItem(NAME_KEY, name);
      } catch (e) {
      }
      return name;
    }, function () {
      return "";
    });
  }


  var sessionId = "";

  function startSession(now) {
    var s = readJson(sessionStorage, SESSION_KEY);
    var fresh = !s || s.userId !== domo.env.userId || now - (s.last || 0) > SESSION_GAP_MS;
    if (fresh) s = { id: newId(), userId: domo.env.userId };
    s.last = now;
    writeJson(sessionStorage, SESSION_KEY, s);
    sessionId = s.id;
    return fresh;
  }

  function touchSession() {
    var s = readJson(sessionStorage, SESSION_KEY);
    if (s && s.id === sessionId) {
      s.last = Date.now();
      writeJson(sessionStorage, SESSION_KEY, s);
    }
  }

  function base(type, at) {
    return { type: type, sessionId: sessionId, userId: domo.env.userId, userName: userName, at: at };
  }


  var visit = null;
  var tickAt = 0;
  var lastInput = 0;
  var visible = document.visibilityState !== "hidden";

  function tick() {
    var now = Date.now();
    if (visit && visible) {
      var end = Math.min(now, lastInput + IDLE_MS);
      if (end > tickAt) visit.content.activeMs += end - tickAt;
    }
    tickAt = now;
    if (visit) visit.content.last = now;
  }

  function currentFilters() {
    if (!window.POSExport || typeof window.POSExport.filters !== "function") return "";
    try {
      return String(window.POSExport.filters() || "").slice(0, 1000);
    } catch (e) {
      return "";
    }
  }

  function saveVisit() {
    if (!visit) return;
    var v = visit;
    if (v.posting) return;
    v.content.filters = currentFilters();
    if (v.id && v.sentMs === v.content.activeMs && v.sentFilters === v.content.filters) return;
    var snapshot = JSON.parse(JSON.stringify(v.content));
    if (!v.id) {
      v.posting = true;
      create(snapshot).then(function (doc) {
        v.posting = false;
        v.id = doc && doc.id;
        v.sentMs = snapshot.activeMs;
        v.sentFilters = snapshot.filters;
        if (v === visit) saveVisit();
      }, function () {
        v.posting = false;
      });
    } else {
      update(v.id, snapshot).then(function () {
        v.sentMs = snapshot.activeMs;
        v.sentFilters = snapshot.filters;
      }, noop);
    }
  }

  function startVisit(report) {
    var now = Date.now();
    tickAt = now;
    lastInput = now;
    var c = base("visit", now);
    c.visitId = newId();
    c.report = report.key;
    c.reportTitle = report.title;
    c.last = now;
    c.activeMs = 0;
    visit = { id: null, posting: false, sentMs: -1, content: c };
    saveVisit();
  }

  function endVisit() {
    if (!visit) return;
    tick();
    var v = visit;
    visit = null;
    v.content.filters = currentFilters();
    outboxAdd({ id: v.id, content: v.content });
    var home = homeActivity();
    if (home) home.drain();
    else if (v.id) update(v.id, v.content).catch(noop);
  }

  function homeActivity() {
    try {
      if (window.parent === window) return null;
      var p = window.parent.POSActivity;
      return p && typeof p.drain === "function" ? p : null;
    } catch (e) {
      return null;
    }
  }

  function onInput() {
    var now = Date.now();
    if (now - lastInput < 1000) return;
    tick();
    lastInput = now;
    touchSession();
  }


  var lastPrintAt = 0;

  function logExport(info) {
    if (excluded || !domoOk() || !sessionId) return;
    info = info || {};
    var now = Date.now();
    if (info.format === "Print") lastPrintAt = now;
    var report = currentReport();
    var c = base("export", now);
    c.visitId = visit ? visit.content.visitId : "";
    c.report = report.key;
    c.reportTitle = report.title;
    c.format = String(info.format || "CSV");
    c.file = String(info.file || "").slice(0, 200);
    c.rows = typeof info.rows === "number" ? info.rows : null;
    c.columns = typeof info.columns === "number" ? info.columns : null;
    c.filters = info.filters == null ? currentFilters() : String(info.filters || "").slice(0, 1000);
    create(c).catch(function () {
      outboxAdd({ id: null, content: c });
    });
  }


  function pageEntry(type) {
    if (excluded || !domoOk() || !sessionId) return null;
    var report = currentReport();
    var c = base(type, Date.now());
    c.visitId = visit ? visit.content.visitId : "";
    c.report = report.key;
    c.reportTitle = report.title;
    return c;
  }

  function saveEntry(c, held) {
    held = held || { c: c, p: null };
    held.c = c;
    var snapshot = JSON.parse(JSON.stringify(c));
    if (!held.p) {
      held.p = create(snapshot).then(function (doc) {
        return doc && doc.id;
      }, function () {
        outboxAdd({ id: null, content: snapshot });
        return null;
      });
    } else {
      held.p = held.p.then(function (id) {
        if (!id) return null;
        return update(id, snapshot).then(function () { return id; }, function () { return id; });
      });
    }
    return held;
  }

  var SEARCH_IDLE_MS = 2000;
  var SEARCH_MERGE_MS = 60 * 1000;
  var searchTimer = 0;
  var searchPending = null;
  var lastSearch = null;

  function searchBoxName(el) {
    if (el.id === "gd-q") return "User Guide search";
    if (el.id === "gd-gl-q") return "User Guide word list";
    var label = el.getAttribute("aria-label") || "";
    if (!label && el.labels && el.labels[0]) label = el.labels[0].textContent;
    if (!label) label = el.getAttribute("placeholder") || "Search";
    return label.replace(/,?\s*e\.g\..*$/i, "").replace(/\s+/g, " ").trim().slice(0, 80);
  }

  function commitSearch() {
    clearTimeout(searchTimer);
    var s = searchPending;
    searchPending = null;
    if (!s || s.term.length < 2) return;
    var now = Date.now();
    var L = lastSearch;
    if (L && L.box === s.box && L.term === s.term) return;
    var refining = L && L.box === s.box && now - L.at < SEARCH_MERGE_MS &&
      (s.term.indexOf(L.term) === 0 || L.term.indexOf(s.term) === 0);
    var c;
    if (refining) {
      c = L.held.c;
      c.term = s.term;
      c.at = now;
    } else {
      c = pageEntry("search");
      if (!c) return;
      c.box = s.box;
      c.term = s.term;
    }
    lastSearch = { box: s.box, term: s.term, at: now, held: saveEntry(c, refining ? L.held : null) };
  }

  document.addEventListener("input", function (e) {
    var el = e.target;
    if (!el || el.tagName !== "INPUT" || el.type !== "search") return;
    searchPending = { box: searchBoxName(el), term: String(el.value || "").replace(/\s+/g, " ").trim().slice(0, 200) };
    clearTimeout(searchTimer);
    searchTimer = setTimeout(commitSearch, SEARCH_IDLE_MS);
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && e.target && e.target.type === "search") commitSearch();
  }, true);
  document.addEventListener("focusout", function (e) {
    if (e.target && e.target.type === "search") commitSearch();
  }, true);
  window.addEventListener("pagehide", commitSearch);


  var CLEANUP_KEY = "posreports.activity.cleanedUp";

  function deleteOwnEntries() {
    try {
      if (sessionStorage.getItem(CLEANUP_KEY) === "1") return;
      sessionStorage.setItem(CLEANUP_KEY, "1");
    } catch (e) {
    }
    if (typeof domo.delete !== "function") return;
    var me = domo.env.userId;
    var mine = function (docs) {
      return (docs || []).filter(function (d) {
        return d && d.id && d.content && d.content.userId === me;
      });
    };
    domo.post(BASE + "query", { "content.userId": me }).then(mine, function () {
      return domo.get(BASE).then(mine);
    }).then(function (docs) {
      var i = 0;
      function next() {
        var batch = docs.slice(i, i + 5);
        i += 5;
        if (!batch.length) return null;
        return Promise.all(batch.map(function (d) {
          return domo.delete(BASE + d.id).catch(noop);
        })).then(next);
      }
      return next();
    }).catch(function () {
      try {
        sessionStorage.removeItem(CLEANUP_KEY);
      } catch (e) {
      }
    });
  }

  function start() {
    if (!domoOk()) return;
    lookUpName().then(function (name) {
      userName = name;
      var key = name.toLowerCase().replace(/\s+/g, " ");
      excluded = NEVER_LOG.some(function (n) {
        return n.toLowerCase().replace(/\s+/g, " ") === key;
      });
      if (excluded) {
        writeJson(localStorage, OUTBOX_KEY, []);
        deleteOwnEntries();
        return;
      }
      drain();
      var now = Date.now();
      if (startSession(now)) {
        var s = base("session", now);
        s.entry = isHome ? "Home" : currentReport().title;
        create(s).catch(function () {
          outboxAdd({ id: null, content: s });
        });
      }
      window.POSActivity.logExport = logExport;
      if (isHome) return;

      startVisit(currentReport());
      setInterval(function () {
        tick();
        saveVisit();
        if (visible && Date.now() - lastInput < IDLE_MS) touchSession();
      }, BEAT_MS);

      window.addEventListener("pagetab", function () {
        var next = currentReport();
        if (visit && next.key === visit.content.report) return;
        tick();
        saveVisit();
        visit = null;
        startVisit(next);
      });
    });
  }

  window.POSActivity.drain = drain;

  document.addEventListener("visibilitychange", function () {
    tick();
    visible = document.visibilityState !== "hidden";
    if (!visible) saveVisit();
    else lastInput = Date.now();
  });
  window.addEventListener("pagehide", endVisit);
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted || isHome || visit || !sessionId || !domoOk()) return;
    startSession(Date.now());
    startVisit(currentReport());
  });
  ["pointerdown", "keydown", "wheel", "touchstart", "mousemove"].forEach(function (ev) {
    window.addEventListener(ev, onInput, { passive: true, capture: true });
  });
  window.addEventListener("scroll", onInput, { passive: true, capture: true });

  var SNIP_WINDOW_MS = 4000;
  var lastShotAt = 0;
  var snip = null;

  function logShot(how) {
    var now = Date.now();
    if (now - lastShotAt < 3000) return;
    lastShotAt = now;
    logExport({ format: "Screenshot", file: how });
  }

  function isPrintScreen(e) {
    return e.key === "PrintScreen" || e.code === "PrintScreen" || e.keyCode === 44;
  }

  function isMeta(e) {
    return e.key === "Meta" || e.key === "OS" || e.code === "MetaLeft" || e.code === "MetaRight";
  }

  function snipEnded() {
    if (snip && !snip.other && Date.now() - snip.at < SNIP_WINDOW_MS) logShot("Snipping shortcut (likely)");
    snip = null;
  }

  window.addEventListener("keydown", function (e) {
    if (isPrintScreen(e)) {
      logShot("Print Screen key");
      return;
    }
    var meta = e.metaKey || isMeta(e);
    var shift = e.shiftKey || e.key === "Shift";
    if (meta && shift && (isMeta(e) || e.key === "Shift")) {
      if (!snip) snip = { at: Date.now(), other: false };
      return;
    }
    if (!snip) return;
    if (meta && shift && (e.code === "KeyS" || /^Digit[345]$/.test(e.code))) {
      logShot(e.code === "KeyS" ? "Snipping shortcut (Win+Shift+S)" : "Screenshot shortcut (Cmd+Shift+" + e.code.slice(5) + ")");
      snip = null;
      return;
    }
    snip.other = true;
  }, true);

  window.addEventListener("keyup", function (e) {
    if (isPrintScreen(e)) logShot("Print Screen key");
    else if (snip && (isMeta(e) || e.key === "Shift")) snipEnded();
  }, true);

  window.addEventListener("blur", snipEnded);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") snipEnded();
  });

  window.addEventListener("beforeprint", function () {
    if (Date.now() - lastPrintAt < 5000) return;
    logExport({ format: "Print", file: document.title });
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
