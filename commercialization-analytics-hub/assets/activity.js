(function () {
  'use strict';
  if (window.AppActivity) return;

  var NEVER_LOG = ['App Owner'];
  var SESSION_GAP_MS = 10 * 60 * 1000;
  var IDLE_MS = 5 * 60 * 1000;
  var SAVE_MS = 30 * 1000;
  var COLL = '/domo/datastores/v1/collections/ActivityLog/documents/';

  var TITLES = {
    'Seasonality/index.html': 'Business Unit Month-to-Month',
    'itemdetails/index.html': 'Item Details',
    'SalesInventory/index.html': 'Sales & Inventory',
    'purchaseorderlog/index.html': 'Purchase Order Log',
    'Surplus/index.html': 'Surplus Recap',
    'Surplus/history.html': 'Surplus Sales History',
    'Surplus/hodge.html': 'Hodge Podge Recap',
    'Surplus/deadstock.html': 'Potential Upcoming Dead Stock',
    'Surplus/tracker.html': 'Current Year Surplus Tracker'
  };
  var K_SESSION = 'abcActivity.session', K_ME = 'abcActivity.me', K_PURGED = 'abcActivity.purged', K_OUTBOX = 'abcActivity.outbox';
  var FORMATS = { xlsx: 'Excel', xls: 'Excel', csv: 'CSV', pptx: 'PowerPoint', pdf: 'PDF', html: 'Print file', png: 'Image', jpg: 'Image' };

  var script = document.currentScript;
  var IS_HOME = !!(script && script.hasAttribute('data-home'));
  var LOG_URL = 'activity.html';
  try { if (script && script.src) LOG_URL = new URL('../activity.html', script.src).href; } catch (x) {  }

  function store(name) { try { var s = window[name]; s.getItem('x'); return s; } catch (x) { return null; } }
  var ss = store('sessionStorage'), ls = store('localStorage');
  function readJSON(s, k) { try { var v = s && s.getItem(k); return v ? JSON.parse(v) : null; } catch (x) { return null; } }
  function writeJSON(s, k, v) { try { if (s) s.setItem(k, JSON.stringify(v)); } catch (x) {  } }
  function now() { return Date.now(); }
  function iso(t) { return new Date(t).toISOString(); }
  function uid() { return now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function noop() {}
  function cleanName(s) {
    if (!s) return '';
    s = String(s).replace(/\+/g, ' ');
    try { s = decodeURIComponent(s); } catch (x) {  }
    return s.trim();
  }
  function excluded(name) {
    var n = String(name || '').trim().toLowerCase();
    return !!n && NEVER_LOG.some(function (x) { return x.toLowerCase() === n; });
  }
  function pageKey() { return location.pathname.split('/').filter(Boolean).slice(-2).join('/'); }
  function pageTitle() { return TITLES[pageKey()] || document.title || pageKey(); }

  var hasDomo = !!(window.domo && typeof window.domo.post === 'function') && location.protocol !== 'file:';

  var me = null, ready = false, off = !hasDomo, session = null;
  var stack = [];
  var queue = [];
  var inflight = {};
  var lastInput = now(), lastTick = now(), lastSave = now(), lastTouch = 0, pendingMeta = null;

  function create(content, key) {
    inflight[key] = content;
    return domo.post(COLL, { content: content }).then(function (doc) { delete inflight[key]; return doc; });
  }
  function stamp(c) {
    c.userId = me.userId;
    c.userName = me.userName;
    c.userTitle = me.userTitle || '';
    if (session) c.sessionId = session.id;
    return c;
  }
  function save(v) {
    if (!ready || off) return;
    v.changed = false;
    stamp(v.content);
    if (v.id) { domo.put(COLL + v.id, { content: copy(v.content) }).then(noop, noop); return; }
    if (v.posting) { v.again = true; return; }
    v.posting = true;
    create(copy(v.content), v.content.visitId).then(function (doc) {
      v.posting = false;
      v.id = doc && doc.id;
      if (v.again && v.id) { v.again = false; save(v); }
    }, function () { v.posting = false; });
  }

  function toOutbox(items) {
    if (!ls || !items.length) return;
    writeJSON(ls, K_OUTBOX, (readJSON(ls, K_OUTBOX) || []).concat(items).slice(-200));
  }
  function drain() {
    var box = readJSON(ls, K_OUTBOX);
    if (!box || !box.length) return;
    try { ls.removeItem(K_OUTBOX); } catch (x) {  }
    box.forEach(function (it) {
      var p = it.id ? domo.put(COLL + it.id, { content: it.content }) : domo.post(COLL, { content: it.content });
      p.then(noop, function () { toOutbox([it]); });
    });
  }

  function entryName() {
    var top = stack[stack.length - 1];
    return top ? top.content.reportTitle : (IS_HOME ? 'Home' : pageTitle());
  }
  function startSession() {
    session = { id: uid(), userId: me.userId, last: now() };
    writeJSON(ss, K_SESSION, session);
    var c = { kind: 'session', sessionId: session.id, userId: me.userId, userName: me.userName, userTitle: me.userTitle || '', at: iso(session.last), entry: entryName() };
    create(c, c.sessionId).then(noop, noop);
  }
  function touch() {
    if (!ready || off) return;
    var t = now();
    if (!session || t - session.last > SESSION_GAP_MS) { startSession(); return; }
    session.last = t;
    writeJSON(ss, K_SESSION, session);
  }
  function markInput() {
    var t = now();
    lastInput = t;
    if (t - lastTouch < 5000) return;
    lastTouch = t;
    touch();
  }

  function visit(slot, report, title) {
    if (off) return;
    for (var i = stack.length - 1; i >= 0; i--) if (stack[i].slot === slot) { finish(stack[i]); stack.splice(i, 1); }
    var top = stack[stack.length - 1];
    if (top && top.changed) save(top);
    var t = now();
    var v = { slot: slot, id: null, changed: false, content: {
      kind: 'visit', visitId: uid(), report: String(report), reportTitle: title || TITLES[report] || String(report),
      at: iso(t), last: iso(t), activeMs: 0
    } };
    stack.push(v);
    lastInput = t;
    touch();
    save(v);
  }
  function leave(slot) {
    for (var i = stack.length - 1; i >= 0; i--) if (stack[i].slot === slot) { finish(stack[i]); stack.splice(i, 1); }
  }
  function finish(v) { if (v.changed || !v.id) save(v); }

  setInterval(function () {
    var t = now(), dt = t - lastTick;
    lastTick = t;
    if (dt < 0 || dt > 60000) dt = 0;
    var top = stack[stack.length - 1];
    if (!top || off) return;
    if (document.visibilityState === 'visible' && t - lastInput < IDLE_MS) {
      top.content.activeMs += dt;
      top.content.last = iso(t);
      top.changed = true;
    }
    if (top.changed && t - lastSave >= SAVE_MS) { lastSave = t; save(top); }
  }, 1000);

  document.addEventListener('visibilitychange', function () {
    var top = stack[stack.length - 1];
    if (document.visibilityState === 'hidden' && top && top.changed) save(top);
  });
  window.addEventListener('pagehide', function () {
    if (!ready || off) return;
    if (searchTimer) commitSearch(searchEl);
    var items = stack.map(function (v) { return { id: v.id, content: copy(stamp(v.content)) }; });
    Object.keys(inflight).forEach(function (k) {
      if (!stack.some(function (v) { return v.content.visitId === k; })) items.push({ content: inflight[k] });
    });
    toOutbox(items);
  });
  ['pointerdown', 'keydown', 'wheel', 'scroll', 'mousemove', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, markInput, { capture: true, passive: true });
  });

  function logExport(meta) {
    if (off || !meta) return;
    var top = stack[stack.length - 1], f = meta.filters;
    if (f && typeof f !== 'string') f = [].concat(f).map(function (x) { return x && x.label ? x.label + ': ' + x.value : String(x); }).join('; ');
    var c = {
      kind: 'export', exportId: uid(), format: String(meta.format || ''), file: String(meta.file || ''),
      rows: meta.rows == null ? null : Number(meta.rows), columns: meta.columns == null ? null : Number(meta.columns), filters: f || '',
      report: top ? top.content.report : (IS_HOME ? 'home' : pageKey()),
      reportTitle: top ? top.content.reportTitle : (IS_HOME ? 'Home' : pageTitle()),
      at: iso(now())
    };
    if (!ready) { queue.push(c); return; }
    send(c);
  }
  function send(c) { touch(); create(stamp(c), c.exportId || c.searchId).then(noop, noop); }

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[download]') : null;
    if (!a) return;
    try {
      var file = a.getAttribute('download') || '', ext = (file.match(/\.([a-z0-9]+)$/i) || [])[1] || '';
      var meta = { format: FORMATS[ext.toLowerCase()] || (ext ? ext.toUpperCase() : 'Download'), file: file };
      if (ext.toLowerCase() === 'xlsx' && pendingMeta && now() - pendingMeta.t < 120000) {
        meta.rows = pendingMeta.rows; meta.columns = pendingMeta.columns; meta.filters = pendingMeta.filters;
        pendingMeta = null;
      }
      logExport(meta);
    } catch (x) {  }
  }, true);

  function wrapExcel() {
    var X = window.AbcExcel;
    if (!X || typeof X.download !== 'function' || X.download.activityWrapped) return;
    var orig = X.download;
    var wrapped = function (spec) {
      try {
        var rows = 0, cols = 0;
        (spec && spec.sheets || []).forEach(function (sh) {
          if (sh.rows) { rows += sh.rows.length; cols = Math.max(cols, (sh.columns || []).length); }
        });
        pendingMeta = { t: now(), rows: rows, columns: cols, filters: spec && spec.filters || '' };
      } catch (x) { pendingMeta = null; }
      return orig.apply(this, arguments).then(null, function (err) { pendingMeta = null; throw err; });
    };
    wrapped.activityWrapped = true;
    X.download = wrapped;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrapExcel); else wrapExcel();

  var SEARCH_IDLE_MS = 1500, SEARCH_MERGE_MS = 30 * 1000;
  var searchTimer = null, searchEl = null, lastSearch = null;
  function isSearchBox(el) { return !!el && el.tagName === 'INPUT' && String(el.type).toLowerCase() === 'search'; }
  function boxLabel(el) { return String(el.getAttribute('aria-label') || el.placeholder || el.id || 'Search').trim(); }
  function commitSearch(el) {
    clearTimeout(searchTimer);
    searchTimer = null;
    if (!el || off) return;
    var term = String(el.value || '').trim();
    if (term.length < 2) return;
    var t = now(), p = lastSearch;
    if (p && p.el === el && t - p.t < SEARCH_MERGE_MS && (term.indexOf(p.c.term) === 0 || p.c.term.indexOf(term) === 0)) {
      p.t = t;
      if (term === p.c.term) return;
      p.c.term = term;
      if (p.id) domo.put(COLL + p.id, { content: copy(p.c) }).then(noop, noop);
      else p.dirty = true;
      return;
    }
    var top = stack[stack.length - 1];
    var c = {
      kind: 'search', searchId: uid(), term: term, box: boxLabel(el),
      report: top ? top.content.report : (IS_HOME ? 'home' : pageKey()),
      reportTitle: top ? top.content.reportTitle : (IS_HOME ? 'Home' : pageTitle()),
      at: iso(t)
    };
    var s = lastSearch = { el: el, c: c, id: null, t: t, dirty: false };
    if (!ready) { queue.push(c); return; }
    touch();
    create(stamp(c), c.searchId).then(function (doc) {
      s.id = doc && doc.id;
      if (s.dirty && s.id) { s.dirty = false; domo.put(COLL + s.id, { content: copy(s.c) }).then(noop, noop); }
    }, noop);
  }
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!isSearchBox(el) || off) return;
    searchEl = el;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { commitSearch(el); }, SEARCH_IDLE_MS);
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && isSearchBox(e.target)) commitSearch(e.target); }, true);
  document.addEventListener('focusout', function (e) { if (searchTimer && e.target === searchEl) commitSearch(searchEl); }, true);

  var lastPrint = 0;
  window.addEventListener('beforeprint', function () {
    var t = now();
    if (t - lastPrint < 5000) return;
    lastPrint = t;
    logExport({ format: 'Print', file: document.title });
  });

  var lastShot = 0, snipTimer = null;
  function shot(label) {
    clearTimeout(snipTimer);
    var t = now();
    if (t - lastShot < 4000) return;
    lastShot = t;
    logExport({ format: 'Screenshot', file: label });
  }
  document.addEventListener('keyup', function (e) { if (e.key === 'PrintScreen' || e.code === 'PrintScreen') shot('Print Screen'); }, true);
  document.addEventListener('keydown', function (e) {
    var k = String(e.key || '').toLowerCase();
    if (e.key === 'PrintScreen') { shot('Print Screen'); return; }
    if (!e.metaKey || !e.shiftKey) return;
    if (e.code === 'KeyS' || k === 's') shot('Win+Shift+S');
    else if (/^Digit[345]$/.test(e.code)) shot('Cmd+Shift+' + e.code.slice(-1));
    else if (k === 'shift' || k === 'meta' || k === 'os') {
      clearTimeout(snipTimer);
      snipTimer = setTimeout(function () { shot('Possible snip'); }, 800);
    }
  }, true);

  var LIVE = '/domo/datastores/v1/collections/LiveView/documents/';
  var LIVE_CHECK_MS = 15000, LIVE_FRESH_MS = 45000, SHOT_EVERY_MS = 20000, SHOT_WIDTH = 960, SHOT_QUALITY = 0.6;
  var H2C_URL = 'https://unpkg.com/html2canvas@1.4.1/dist/html2canvas.min.js';
  var K_SHOT = 'abcActivity.shotDoc';
  var lastShotAt = 0, shooting = false, h2cLoad = null;
  function loadH2C() {
    if (window.html2canvas) return Promise.resolve(window.html2canvas);
    if (h2cLoad) return h2cLoad;
    h2cLoad = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = H2C_URL;
      s.onload = function () { if (window.html2canvas) res(window.html2canvas); else rej(new Error('html2canvas missing')); };
      s.onerror = function () { h2cLoad = null; rej(new Error('html2canvas failed to load')); };
      document.head.appendChild(s);
    });
    return h2cLoad;
  }
  function liveWatched() {
    return domo.post(LIVE + 'query', { 'content.kind': 'watch' }).then(function (docs) {
      var t = now();
      return (docs || []).some(function (d) { var a = Date.parse(d.content && d.content.at); return a && t - a < LIVE_FRESH_MS; });
    }, function () { return false; });
  }
  function saveShot(c) {
    var post = function () { return domo.post(LIVE, { content: c }).then(function (d) { if (d && d.id) writeJSON(ss, K_SHOT, d.id); }); };
    var id = readJSON(ss, K_SHOT);
    if (id) return domo.put(LIVE + id, { content: c }).then(noop, function () { writeJSON(ss, K_SHOT, null); return post(); });
    return domo.post(LIVE + 'query', { 'content.kind': 'shot', 'content.userId': me.userId }).then(function (docs) {
      if (!docs || !docs.length) return post();
      writeJSON(ss, K_SHOT, docs[0].id);
      return domo.put(LIVE + docs[0].id, { content: c });
    }, post);
  }
  function takeShot() {
    shooting = true;
    return loadH2C().then(function (h2c) {
      var w = document.documentElement.clientWidth || window.innerWidth || 1280, h = window.innerHeight || 800;
      return h2c(document.body, {
        scale: Math.min(1, SHOT_WIDTH / w), x: window.pageXOffset, y: window.pageYOffset, width: w, height: h,
        windowWidth: w, windowHeight: h, backgroundColor: '#ffffff', logging: false, useCORS: true
      });
    }).then(function (canvas) {
      var top = stack[stack.length - 1];
      lastShotAt = now();
      return saveShot({
        kind: 'shot', userId: me.userId, userName: me.userName, userTitle: me.userTitle || '',
        report: top ? top.content.reportTitle : (IS_HOME ? 'Home' : pageTitle()),
        at: iso(lastShotAt), w: canvas.width, h: canvas.height, img: canvas.toDataURL('image/jpeg', SHOT_QUALITY)
      });
    }).then(function () { shooting = false; }, function (err) {
      shooting = false; lastShotAt = now();
      if (window.console) console.warn('Live view picture failed:', err);
    });
  }
  function liveTick() {
    if (!ready || off || shooting || document.visibilityState !== 'visible') return;
    var t = now();
    if (t - lastInput > IDLE_MS || t - lastShotAt < SHOT_EVERY_MS) return;
    liveWatched().then(function (on) { if (on && !shooting) takeShot(); });
  }
  if (hasDomo) setInterval(liveTick, LIVE_CHECK_MS);

  var holdingL = false, lastOpen = 0, OPEN_PAUSE_MS = 700;
  function isL(e) { return e.code === 'KeyL' || String(e.key || '').toLowerCase() === 'l' || e.keyCode === 76; }
  function mods(e) { return (e.ctrlKey || e.metaKey) && e.shiftKey && e.altKey; }
  function comboHit(e) { e.preventDefault(); e.stopPropagation(); openLog(); }
  window.addEventListener('keydown', function (e) {
    if (isL(e)) holdingL = true;
    if ((holdingL || isL(e)) && mods(e)) comboHit(e);
  }, true);
  window.addEventListener('keyup', function (e) {
    if (!isL(e)) return;
    holdingL = false;
    if (mods(e)) comboHit(e);
  }, true);
  window.addEventListener('blur', function () { holdingL = false; });
  window.addEventListener('pageshow', function () { lastOpen = 0; holdingL = false; });

  function openLog() {
    var t = now();
    if (t - lastOpen < OPEN_PAUSE_MS) return;
    lastOpen = t;
    try { location.assign(LOG_URL); } catch (x) { location.href = LOG_URL; }
  }

  function profileTitle(u) {
    var t = u && (u.title || (u.detail && u.detail.title));
    return t ? String(t).trim() : '';
  }
  function withName(m) {
    if (m.userName && m.userTitle !== undefined) return Promise.resolve(m);
    return domo.get('/domo/users/v1/' + encodeURIComponent(m.userId) + '?includeDetails=true').then(function (u) {
      if (!m.userName) m.userName = cleanName(u && (u.displayName || u.name));
      m.userTitle = profileTitle(u);
      return m;
    }, function () { return m; });
  }
  function whoAmI() {
    var env = window.domo && domo.env || {};
    var p;
    if (env.userId) p = withName({ userId: String(env.userId), userName: cleanName(env.userName) });
    else {
      var cached = readJSON(ss, K_ME);
      p = cached && cached.userId ? withName(cached)
        : domo.get('/domo/environment/v1/').then(function (e) {
          return e && e.userId ? withName({ userId: String(e.userId), userName: cleanName(e.userName) }) : null;
        }, function () { return null; });
    }
    return p.then(function (m) { if (m && m.userId) writeJSON(ss, K_ME, m); return m; });
  }

  function deleteOwnEntries() {
    if (readJSON(ss, K_PURGED) === me.userId) return;
    writeJSON(ss, K_PURGED, me.userId);
    domo.post(COLL + 'query', { 'content.userId': me.userId }).then(function (docs) {
      (docs || []).reduce(function (p, d) {
        return p.then(function () { return domo['delete'](COLL + d.id).then(noop, noop); });
      }, Promise.resolve());
    }, noop);
  }

  function init() {
    if (!hasDomo) return;
    drain();
    whoAmI().then(function (m) {
      if (!m || !m.userId) { off = true; stack = []; queue = []; return; }
      me = m;
      if (excluded(m.userName)) { off = true; stack = []; queue = []; deleteOwnEntries(); return; }
      ready = true;
      var s = readJSON(ss, K_SESSION);
      if (s && s.userId === me.userId && now() - s.last <= SESSION_GAP_MS) { session = s; touch(); }
      else startSession();
      stack.forEach(save);
      queue.splice(0).forEach(send);
    }, function () { off = true; });
  }

  window.AppActivity = { visit: visit, leave: leave, logExport: logExport, openLog: openLog };
  if (!IS_HOME) visit('page', pageKey(), pageTitle());
  init();
})();
