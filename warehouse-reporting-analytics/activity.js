(function () {
  'use strict';

  var APP = 'WarehouseApp';
  var COLLECTION = 'ActivityLog';
  var NEVER_LOG = ['App Owner'];
  var TITLES = {
    '#warehouse-orders-overview': 'Warehouse Orders Overview',
    '#pick-results': 'Pick Results',
    '#late-order-tracking': 'Order Tracking',
    '#domestic-inbound-schedule': 'Domestic Inbound Estimated Schedule',
    '#inventory-adjustments': 'Inventory Adjustments',
    '#upcoming-wh-receipts': 'Upcoming WH Receipts',
    '#employee-receiving-results': 'Employee Receiving Results',
    '#warehouse-inventory': 'Warehouse Inventory',
    '#user-guide': 'User Guide'
  };

  var DOCS = '/domo/datastores/v1/collections/' + COLLECTION + '/documents/';
  var SESSION_GAP = 10 * 60 * 1000;
  var IDLE_AFTER = 5 * 60 * 1000;
  var HEARTBEAT = 30 * 1000;
  var SEARCH_IDLE = 2000;
  var SEARCH_REFINE = 60 * 1000;
  var SNIP_WINDOW = 4000;
  var OUTBOX_KEY = APP + '.activity.outbox';
  var OUTBOX_MAX = 50;
  var SESSION_KEY = APP + '.activity.session';

  function safe(fn) {
    return function () { try { return fn.apply(this, arguments); } catch (e) {  } };
  }
  function nowIso() { return new Date().toISOString(); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {  } }

  function decodeName(s) {
    if (!s) return '';
    try { return decodeURIComponent(String(s).replace(/\+/g, ' ')).trim(); } catch (e) { return String(s).replace(/\+/g, ' ').trim(); }
  }
  var hasDomo = typeof window.domo === 'object' && window.domo && typeof domo.post === 'function';
  var env = (hasDomo && domo.env) || {};
  var me = { id: env.userId ? String(env.userId) : '', name: decodeName(env.userName) };
  function nameListHas(list, name, id) {
    function norm(s) { return String(s || '').trim().replace(/\s+/g, ' ').toLowerCase(); }
    var n = norm(name), i = norm(id);
    return list.some(function (e) {
      e = norm(e);
      return !!e && (e === n || e === i);
    });
  }
  var neverLog = nameListHas(NEVER_LOG, me.name, me.id);
  function resolveName(done) {
    if (!hasDomo || typeof domo.get !== 'function') { done(); return; }
    var finished = false;
    function finish() { if (finished) return; finished = true; neverLog = nameListHas(NEVER_LOG, me.name, me.id); done(); }
    Promise.resolve(domo.get('/domo/environment/v1/')).then(function (e) {
      e = e || {};
      if (!e.userId) return;
      var id = String(e.userId);
      if (id !== me.id) me.name = '';
      me.id = id;
      me.name = decodeName(e.userName || e.userDisplayName || '') || me.name;
    }, function (err) {
      try { console.warn('Activity log: /domo/environment/v1/ failed; using the page URL.', err); } catch (x) {  }
    }).then(function () {
      if (me.name || !me.id) { finish(); return; }
      return Promise.resolve(domo.get('/domo/users/v1/' + encodeURIComponent(me.id))).then(safe(function (u) {
        me.name = (u && (u.displayName || u.name)) || '';
        finish();
      }), safe(finish));
    }).then(null, safe(finish));
    setTimeout(safe(finish), 6000);
  }

  function send(rec) {
    if (!hasDomo || !me.id || neverLog) return;
    if (rec.busy) { rec.again = true; return; }
    rec.busy = true;
    rec.again = false;
    var p = rec.id ? domo.put(DOCS + rec.id, { content: rec.content }) : domo.post(DOCS, { content: rec.content });
    Promise.resolve(p).then(safe(function (res) {
      if (!rec.id && res && res.id) rec.id = res.id;
      rec.busy = false;
      outboxRemove(rec.key);
      if (rec.again) send(rec);
    }), safe(function (err) {
      rec.busy = false;
      if (!send.warned) { send.warned = true; console.warn('Activity log: saving to the ' + COLLECTION + ' collection failed.', err); }
    }));
  }
  function outboxRead() { var o = lsGet(OUTBOX_KEY); return Array.isArray(o) ? o : []; }
  function outboxPut(rec) {
    var o = outboxRead().filter(function (e) { return e.k !== rec.key; });
    o.push({ k: rec.key, id: rec.id || null, c: rec.content });
    lsSet(OUTBOX_KEY, o.slice(-OUTBOX_MAX));
  }
  function outboxRemove(key) {
    var o = outboxRead();
    var rest = o.filter(function (e) { return e.k !== key; });
    if (rest.length !== o.length) lsSet(OUTBOX_KEY, rest);
  }
  function outboxFlush() {
    var o = outboxRead();
    if (!o.length) return;
    lsSet(OUTBOX_KEY, []);
    o.forEach(function (e) {
      if (!e || !e.c) return;
      send({ key: e.k || uid(), id: e.id, content: e.c });
    });
  }

  function newRecord(type, extra) {
    var c = { type: type, userId: me.id, userName: me.name, time: nowIso(), report: currentTitle() };
    for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) c[k] = extra[k];
    return { key: uid(), id: null, content: c, busy: false, again: false };
  }

  function currentRoute() { return TITLES[location.hash] ? location.hash : ''; }
  function currentTitle() { return TITLES[location.hash] || 'Home'; }

  function readFilters() {
    var main = document.querySelector('main.report:not([hidden])');
    if (!main) return '';
    var parts = [];
    function visible(el) { return !!(el && el.offsetParent !== null); }
    function text(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
    var tab = main.querySelector('[role="tab"][aria-selected="true"]');
    if (tab) parts.push('Tab: ' + text(tab));
    Array.prototype.forEach.call(main.querySelectorAll('.pd-range, .month-filter, .sn-month'), function (r) {
      if (!visible(r)) return;
      var dates = r.querySelectorAll('input[type="date"]');
      var label = text(r.querySelector('.qf-label')) || 'Dates';
      if (dates.length === 2 && dates[0].value) parts.push(label + ': ' + dates[0].value + ' to ' + dates[1].value);
    });
    Array.prototype.forEach.call(main.querySelectorAll('.segmented'), function (s) {
      if (!visible(s)) return;
      var on = s.querySelector('input:checked');
      var label = s.getAttribute('aria-labelledby') ? text(document.getElementById(s.getAttribute('aria-labelledby'))) : '';
      if (on) parts.push((label || 'Option') + ': ' + on.value);
    });
    Array.prototype.forEach.call(main.querySelectorAll('.quick-filter'), function (q) {
      if (!visible(q) || !q.classList.contains('is-changed')) return;
      parts.push(text(q.querySelector('.qf-label')) + ': ' + text(q.querySelector('.qf-value')));
    });
    var weeks = Array.prototype.filter.call(main.querySelectorAll('.dis-bar input[type="checkbox"]'), function (c) { return c.checked; })
      .map(function (c) { return text(c.closest('label')); });
    if (weeks.length) parts.push('Weeks: ' + weeks.join(', '));
    return parts.join('; ').slice(0, 600);
  }

  var lastInput = Date.now();
  function markInput() { lastInput = Date.now(); }
  function isActive() { return !document.hidden && Date.now() - lastInput < IDLE_AFTER; }

  var session = null;
  function sessionTick(seconds) {
    var now = Date.now();
    var s = lsGet(SESSION_KEY);
    if (!s || !s.userId || s.userId !== me.id || now - s.lastMs > SESSION_GAP) {
      s = { key: uid(), id: null, userId: me.id, startMs: now, lastMs: now, active: 0 };
      session = null;
    }
    if (!session || session.key !== s.key) {
      session = newRecord('session', { start: new Date(s.startMs).toISOString(), last: nowIso(), active: 0 });
      session.key = s.key;
      session.id = s.id;
      session.content.report = '';
    }
    if (!session.id && s.id) session.id = s.id;
    s.lastMs = now;
    s.active += seconds;
    session.content.last = new Date(now).toISOString();
    session.content.active = s.active;
    session.dirty = true;
    lsSet(SESSION_KEY, s);
  }
  function saveSession() {
    if (!session || !session.dirty) return;
    session.dirty = false;
    var wasNew = !session.id;
    send(session);
    if (wasNew) {
      var poll = setInterval(safe(function () {
        if (session && session.id) {
          var s = lsGet(SESSION_KEY);
          if (s && s.key === session.key && !s.id) { s.id = session.id; lsSet(SESSION_KEY, s); }
          clearInterval(poll);
        } else if (!session || !session.busy) clearInterval(poll);
      }), 500);
    }
  }

  var visit = null;
  function startVisit() {
    endVisit();
    var route = currentRoute();
    if (!route) return;
    visit = newRecord('visit', { route: route, last: nowIso(), active: 0, filters: '' });
    visit.dirty = true;
    setTimeout(safe(function () { if (visit) { visit.content.filters = readFilters(); saveVisit(); } }), 1500);
  }
  function endVisit() {
    if (!visit) return;
    visit.content.filters = readFilters() || visit.content.filters;
    visit.dirty = true;
    saveVisit();
    visit = null;
  }
  function saveVisit() {
    if (!visit || !visit.dirty) return;
    visit.dirty = false;
    send(visit);
  }

  var tick = safe(function () {
    if (!isActive()) return;
    sessionTick(1);
    if (visit) {
      visit.content.active += 1;
      visit.content.last = nowIso();
      visit.dirty = true;
    }
  });
  var heartbeat = safe(function () {
    if (visit && visit.dirty) visit.content.filters = readFilters() || visit.content.filters;
    saveVisit();
    saveSession();
  });
  var onLeave = safe(function () {
    if (visit) { visit.content.filters = readFilters() || visit.content.filters; outboxPut(visit); }
    if (session) outboxPut(session);
    if (visit) { visit.dirty = true; saveVisit(); }
    if (session) { session.dirty = true; saveSession(); }
  });

  function logEvent(type, extra) {
    if (!hasDomo || !me.id || neverLog) return null;
    var rec = newRecord(type, extra || {});
    send(rec);
    return rec;
  }

  var api = {
    logExport: safe(function (format, report, table) {
      logEvent('export', { format: String(format || ''), report: report || currentTitle(), table: table || '' });
    })
  };
  window.WRActivity = api;

  function searchBoxName(input) {
    return (input.getAttribute('aria-label') || input.getAttribute('placeholder') || input.name || 'Search')
      .replace(/…|\.\.\.$/g, '').trim();
  }
  function commitSearch(input) {
    var st = input.__wrAct || (input.__wrAct = {});
    clearTimeout(st.timer);
    var term = (input.value || '').trim();
    if (!term || term === st.lastTerm) return;
    st.lastTerm = term;
    var now = Date.now();
    if (st.rec && now - st.lastAt < SEARCH_REFINE) {
      st.rec.content.term = term;
      st.rec.content.last = nowIso();
      send(st.rec);
    } else {
      st.rec = logEvent('search', { box: searchBoxName(input), term: term });
    }
    st.lastAt = now;
  }
  function isSearch(el) { return el && el.tagName === 'INPUT' && el.type === 'search'; }

  var lastShot = 0;
  var pendingShot = null;
  function armShot(how) { pendingShot = { how: how, at: Date.now() }; }
  function nameShot(how) { if (pendingShot && Date.now() - pendingShot.at < SNIP_WINDOW) pendingShot.how = how; }
  function onFocusLost() {
    var p = pendingShot;
    pendingShot = null;
    if (!p || Date.now() - p.at >= SNIP_WINDOW) return;
    var now = Date.now();
    if (now - lastShot < 3000) return;
    lastShot = now;
    logEvent('screenshot', { how: p.how });
  }
  function screenshotKey(e) {
    var k = String(e.key).toLowerCase();
    if (e.key === 'PrintScreen') { armShot('Print Screen key'); return; }
    var digit = e.code === 'Digit3' || e.code === 'Digit4' || e.code === 'Digit5';
    if (e.type === 'keydown' && e.metaKey && e.shiftKey) {
      if (k === 's') armShot('Snipping shortcut (Win+Shift+S)');
      else if (digit) armShot('Mac screenshot shortcut (Cmd+Shift+' + e.code.slice(-1) + ')');
      else if (!pendingShot || Date.now() - pendingShot.at >= SNIP_WINDOW) armShot('Snipping shortcut (Win+Shift)');
      return;
    }
    if (e.type === 'keyup' && (e.code === 'KeyS' || k === 's')) nameShot('Snipping shortcut (Win+Shift+S)');
    else if (e.type === 'keyup' && digit) nameShot('Mac screenshot shortcut (Cmd+Shift+' + e.code.slice(-1) + ')');
  }

  function openLog() { location.href = 'activity.html' + location.search; }

  function cleanOwnRecords() {
    try { if (sessionStorage.getItem(APP + '.activity.cleaned')) return; sessionStorage.setItem(APP + '.activity.cleaned', '1'); } catch (e) { return; }
    if (!hasDomo || !me.id || typeof domo['delete'] !== 'function') return;
    Promise.resolve(domo.post(DOCS + 'query', { 'content.userId': me.id })).then(safe(function (docs) {
      (docs || []).forEach(function (d) { if (d && d.id) Promise.resolve(domo['delete'](DOCS + d.id)).catch(function () {}); });
    }), function () {});
    try { localStorage.removeItem(OUTBOX_KEY); localStorage.removeItem(SESSION_KEY); } catch (e) {  }
  }

  safe(function () {
    window.addEventListener('keydown', safe(function (e) {
      if (!(e.ctrlKey && e.shiftKey && e.altKey)) return;
      if (e.code === 'KeyL' || String(e.key).toLowerCase() === 'l' || e.keyCode === 76) {
        e.preventDefault();
        e.stopPropagation();
        openLog();
      }
    }), true);
    var yearClicks = [];
    document.addEventListener('click', safe(function (e) {
      if (!e.target.closest || !e.target.closest('#year')) return;
      var now = Date.now();
      yearClicks = yearClicks.filter(function (t) { return now - t < 3000; });
      yearClicks.push(now);
      if (yearClicks.length >= 5) { yearClicks = []; openLog(); }
    }));

    if (!hasDomo) return;
    resolveName(safe(function () { if (me.id) begin(); }));
  })();

  function begin() {
    if (neverLog) { cleanOwnRecords(); return; }

    outboxFlush();

    ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(function (t) {
      window.addEventListener(t, markInput, { passive: true, capture: true });
    });
    var lastMove = 0;
    window.addEventListener('mousemove', function () {
      var now = Date.now();
      if (now - lastMove > 1000) { lastMove = now; markInput(); }
    }, { passive: true });

    setInterval(tick, 1000);
    setInterval(heartbeat, HEARTBEAT);
    window.addEventListener('hashchange', safe(startVisit));
    window.addEventListener('pagehide', onLeave);
    document.addEventListener('visibilitychange', safe(function () {
      if (document.hidden) { onFocusLost(); onLeave(); }
    }));
    window.addEventListener('beforeprint', safe(function () { api.logExport('Print', currentTitle(), ''); }));

    document.addEventListener('input', safe(function (e) {
      if (!isSearch(e.target)) return;
      var input = e.target;
      var st = input.__wrAct || (input.__wrAct = {});
      clearTimeout(st.timer);
      st.timer = setTimeout(safe(function () { commitSearch(input); }), SEARCH_IDLE);
    }), true);
    document.addEventListener('keydown', safe(function (e) { if (e.key === 'Enter' && isSearch(e.target)) commitSearch(e.target); }), true);
    document.addEventListener('focusout', safe(function (e) { if (isSearch(e.target)) commitSearch(e.target); }), true);

    document.addEventListener('keydown', safe(screenshotKey), true);
    document.addEventListener('keyup', safe(screenshotKey), true);
    window.addEventListener('blur', safe(onFocusLost));

    startVisit();
  }
})();
