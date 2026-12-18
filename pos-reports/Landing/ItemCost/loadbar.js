(function () {
  if (window.POSLoad) return;

  var CACHE_MAX = 40;
  var cache = {};
  var cacheOrder = [];
  var batch = null;
  var inflight = 0;
  var idleWaiters = [];
  var bar = null;
  var timer = null;

  function now() {
    return Date.now();
  }


  function ensureBar() {
    if (bar) return bar;
    var style = document.createElement("style");
    style.textContent =
      ".posload{position:fixed;inset:0 0 auto 0;height:3px;z-index:2000;pointer-events:none;opacity:0;transition:opacity .3s}" +
      ".posload.is-on{opacity:1}" +
      ".posload__fill{height:100%;width:0;background:linear-gradient(90deg,#d9442e,#c13420);transition:width .25s ease}" +
      ".posload__card{position:fixed;right:16px;bottom:16px;z-index:2000;display:flex;align-items:center;gap:10px;" +
      "padding:8px 12px;border-radius:10px;background:#0b1f3f;color:#fff;font:600 12px/1.2 Inter,'Segoe UI',system-ui,sans-serif;" +
      "box-shadow:0 10px 24px -12px rgba(6,18,41,.6);opacity:0;transform:translateY(6px);transition:opacity .3s,transform .3s;pointer-events:none}" +
      ".posload__card.is-on{opacity:1;transform:none}" +
      ".posload__track{display:inline-block;width:90px;height:6px;border-radius:999px;background:rgba(255,255,255,.18);overflow:hidden}" +
      ".posload__trackfill{display:block;height:100%;width:0;border-radius:999px;background:#d9442e;transition:width .25s ease}" +
      ".posload__pct{min-width:34px;text-align:right;font-variant-numeric:tabular-nums}" +
      "@media (prefers-reduced-motion:reduce){.posload,.posload__fill,.posload__card,.posload__trackfill{transition:none}}";
    document.head.appendChild(style);
    var top = document.createElement("div");
    top.className = "posload";
    top.innerHTML = '<div class="posload__fill"></div>';
    var card = document.createElement("div");
    card.className = "posload__card";
    card.setAttribute("role", "progressbar");
    card.setAttribute("aria-label", "Loading data");
    card.setAttribute("aria-valuemin", "0");
    card.setAttribute("aria-valuemax", "100");
    card.innerHTML = '<span>Loading data</span><span class="posload__track"><span class="posload__trackfill"></span></span><span class="posload__pct">0%</span>';
    document.documentElement.appendChild(top);
    document.documentElement.appendChild(card);
    bar = {
      top: top,
      fill: top.firstChild,
      card: card,
      trackFill: card.querySelector(".posload__trackfill"),
      pct: card.querySelector(".posload__pct")
    };
    return bar;
  }

  function percent() {
    if (!batch || !batch.started) return 0;
    var t = now();
    var partial = batch.inflight.reduce(function (s, r) {
      return s + 0.9 * (1 - Math.exp(-(t - r.t0) / 3500));
    }, 0);
    var p = Math.floor(((batch.done + partial) / batch.started) * 100);
    p = Math.min(inflight ? 99 : 100, Math.max(batch.shown, p));
    batch.shown = p;
    return p;
  }

  function paint() {
    if (!document.body) return;
    var b = ensureBar();
    var p = percent();
    b.fill.style.width = p + "%";
    b.trackFill.style.width = p + "%";
    b.pct.textContent = p + "%";
    b.card.setAttribute("aria-valuenow", String(p));
    var on = inflight > 0 && now() - batch.startedAt > 150;
    b.top.classList.toggle("is-on", on || (p === 100 && batch.showedOn));
    b.card.classList.toggle("is-on", on);
    if (on) batch.showedOn = true;
  }

  function start(req) {
    if (!batch || inflight === 0) batch = { started: 0, done: 0, startedAt: now(), inflight: [], shown: 0, showedOn: false };
    inflight++;
    batch.started++;
    batch.inflight.push(req);
    if (!timer) timer = setInterval(paint, 200);
    paint();
  }

  function finish(req) {
    inflight = Math.max(0, inflight - 1);
    if (batch) {
      batch.done++;
      var i = batch.inflight.indexOf(req);
      if (i !== -1) batch.inflight.splice(i, 1);
    }
    paint();
    if (!inflight) {
      clearInterval(timer);
      timer = null;
      setTimeout(function () {
        if (!inflight && bar) bar.top.classList.remove("is-on");
      }, 400);
      var waiters = idleWaiters;
      idleWaiters = [];
      waiters.forEach(function (fn) {
        setTimeout(fn, 0);
      });
    }
  }

  function track(promise) {
    var req = { t0: now() };
    start(req);
    return promise.then(function (v) {
      finish(req);
      return v;
    }, function (e) {
      finish(req);
      throw e;
    });
  }


  var SAVE_MINUTES = 15;
  var SAVE_MAX_ROWS = 20000;
  var SAVE_MAX_CHARS = 1500000;
  var SAVE_PREFIX = "posload.a.";
  var SAVE_INDEX = "posload.index";
  var FRESH_PREFIX = "posload.fresh.";
  var FRESHNESS_SQL = /^\s*select\s+max\s*\(/i;

  function tabStore() {
    try {
      return window.sessionStorage || null;
    } catch (e) {
      return null;
    }
  }

  function shortKey(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36) + "." + s.length.toString(36);
  }

  function readIndex(ss) {
    try {
      var idx = JSON.parse(ss.getItem(SAVE_INDEX) || "[]");
      return Array.isArray(idx) ? idx : [];
    } catch (e) {
      return [];
    }
  }

  function loadSaved(reqKey) {
    var ss = tabStore();
    if (!ss) return undefined;
    var id = SAVE_PREFIX + shortKey(reqKey);
    try {
      var raw = ss.getItem(id);
      if (!raw) return undefined;
      var entry = JSON.parse(raw);
      if (entry.k !== reqKey) return undefined;
      if (now() - entry.t > SAVE_MINUTES * 60000) {
        ss.removeItem(id);
        return undefined;
      }
      return entry.v;
    } catch (e) {
      return undefined;
    }
  }

  function tooBig(value) {
    var rows = value && (value.rows || value.data);
    return Array.isArray(rows) && rows.length > SAVE_MAX_ROWS;
  }

  function save(reqKey, value) {
    var ss = tabStore();
    if (!ss || value === undefined || tooBig(value)) return;
    var text;
    try {
      text = JSON.stringify({ k: reqKey, t: now(), v: value });
    } catch (e) {
      return;
    }
    if (text.length > SAVE_MAX_CHARS) return;
    var id = SAVE_PREFIX + shortKey(reqKey);
    var cutoff = now() - SAVE_MINUTES * 60000;
    var idx = readIndex(ss).filter(function (x) {
      if (x[0] === id) return false;
      if (x[1] >= cutoff) return true;
      ss.removeItem(x[0]);
      return false;
    });
    for (var tries = 0; tries < 60; tries++) {
      try {
        ss.setItem(id, text);
        idx.push([id, now()]);
        ss.setItem(SAVE_INDEX, JSON.stringify(idx));
        return;
      } catch (e) {
        var oldest = idx.shift();
        if (!oldest) return;
        ss.removeItem(oldest[0]);
      }
    }
  }

  function dropSaved() {
    var ss = tabStore();
    if (!ss) return;
    readIndex(ss).forEach(function (x) {
      ss.removeItem(x[0]);
    });
    ss.removeItem(SAVE_INDEX);
    cache = {};
    cacheOrder = [];
  }

  function checkFreshness(reqKey, value) {
    var ss = tabStore();
    if (!ss) return;
    var id = FRESH_PREFIX + shortKey(reqKey);
    var text;
    try {
      text = JSON.stringify(value);
      var before = ss.getItem(id);
      if (before !== null && before !== text) dropSaved();
      ss.setItem(id, text);
    } catch (e) {}
  }


  function cacheKey(url, body) {
    return String(url) + "\u0001" + (typeof body === "string" ? body : JSON.stringify(body));
  }

  function wrapDomo() {
    var d = window.domo;
    if (!d || d.__posload) return;
    d.__posload = true;
    ["get", "post", "put", "delete"].forEach(function (m) {
      var orig = d[m];
      if (typeof orig !== "function") return;
      d[m] = function (url, body) {
        var args = arguments;
        var isSql = m === "post" && /\/sql\/v1\//.test(String(url));
        var isData = m === "get" && /\/data\/v1\//.test(String(url));
        if (isSql || isData) {
          var key = cacheKey(url, body);
          if (cache[key]) return cache[key];
          var live = isSql && typeof body === "string" && FRESHNESS_SQL.test(body);
          var saved = live ? undefined : loadSaved(key);
          var p = saved !== undefined
            ? Promise.resolve(saved)
            : track(orig.apply(d, args)).then(function (v) {
                if (live) checkFreshness(key, v);
                else save(key, v);
                return v;
              });
          p = p.catch(function (e) {
            delete cache[key];
            throw e;
          });
          cache[key] = p;
          cacheOrder.push(key);
          while (cacheOrder.length > CACHE_MAX) delete cache[cacheOrder.shift()];
          return p;
        }
        return track(orig.apply(d, args));
      };
    });
  }

  function wrapFetch() {
    var orig = window.fetch;
    if (typeof orig !== "function" || orig.__posload) return;
    var wrapped = function (input) {
      var url = typeof input === "string" ? input : input && input.url;
      var same = false;
      try {
        same = new URL(url, window.location.href).origin === window.location.origin;
      } catch (e) {}
      var p = orig.apply(this, arguments);
      return same ? track(p) : p;
    };
    wrapped.__posload = true;
    window.fetch = wrapped;
  }

  wrapDomo();
  wrapFetch();

  window.POSLoad = {
    whenIdle: function (fn) {
      setTimeout(function () {
        if (!inflight) fn();
        else idleWaiters.push(fn);
      }, 60);
    },
    inflight: function () {
      return inflight;
    }
  };
})();
