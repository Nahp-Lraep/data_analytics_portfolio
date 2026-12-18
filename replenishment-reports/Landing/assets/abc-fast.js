
(function () {
  var COLS_TTL_MS = 24 * 60 * 60 * 1000;
  var CACHE_TTL_MS = 30 * 60 * 1000;
  var IDB_TIMEOUT_MS = 300;

  function post(alias, sql) {
    return domo.post('/sql/v1/' + alias, sql, { contentType: 'text/plain' });
  }


  function lsGet(key) {
    try { return JSON.parse(window.localStorage.getItem(key)); } catch (e) { return null; }
  }

  function lsSet(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) {  }
  }

  var probes = {};

  function probe(alias) {
    if (!probes[alias]) {
      probes[alias] = post(alias, 'SELECT * FROM ' + alias + ' LIMIT 1').then(function (res) {
        var cols = (res && res.columns) || [];
        if (cols.length) lsSet('abc-cols:' + alias, { at: Date.now(), cols: cols });
        return res;
      });
    }
    return probes[alias];
  }

  window.abcColumns = function (alias) {
    var saved = lsGet('abc-cols:' + alias);
    if (saved && saved.cols && saved.cols.length && Date.now() - saved.at < COLS_TTL_MS) {
      probe(alias).then(function (res) {
        var now = (res && res.columns) || [];
        if (now.length && now.join('\u0001') !== saved.cols.join('\u0001')) {
          console.log('[abc-fast] ' + alias + ': the dataset\'s columns changed; reloading with the new names.');
          window.location.reload();
        }
      }).catch(function () {  });
      return Promise.resolve({ columns: saved.cols.slice() });
    }
    return probe(alias);
  };

  window.abcWarmColumns = function (aliases) {
    if (typeof domo === 'undefined') return;
    aliases.forEach(function (alias) {
      var saved = lsGet('abc-cols:' + alias);
      if (saved && saved.cols && saved.cols.length && Date.now() - saved.at < COLS_TTL_MS) return;
      probe(alias).catch(function () {});
    });
  };


  var mem = {}, memOrder = [];
  var MEM_MAX = 40;

  function memPut(key, entry) {
    if (!mem[key]) memOrder.push(key);
    mem[key] = entry;
    while (memOrder.length > MEM_MAX) delete mem[memOrder.shift()];
  }

  function fresh(entry) {
    return !!entry && Date.now() - entry.at < CACHE_TTL_MS;
  }

  var dbPromise = null;
  function db() {
    if (!dbPromise) {
      dbPromise = new Promise(function (resolve, reject) {
        try {
          var req = indexedDB.open('abc-sql-cache', 1);
          req.onupgradeneeded = function () { req.result.createObjectStore('results'); };
          req.onsuccess = function () { resolve(req.result); };
          req.onerror = function () { reject(req.error); };
        } catch (e) { reject(e); }
      });
    }
    return dbPromise;
  }

  function idbGet(key) {
    var lookup = db().then(function (d) {
      return new Promise(function (resolve) {
        try {
          var r = d.transaction('results', 'readonly').objectStore('results').get(key);
          r.onsuccess = function () { resolve(r.result || null); };
          r.onerror = function () { resolve(null); };
        } catch (e) { resolve(null); }
      });
    }).catch(function () { return null; });
    var timeout = new Promise(function (resolve) { setTimeout(function () { resolve(null); }, IDB_TIMEOUT_MS); });
    return Promise.race([lookup, timeout]);
  }

  function idbPut(key, entry) {
    db().then(function (d) {
      try {
        var store = d.transaction('results', 'readwrite').objectStore('results');
        store.put(entry, key);
        var cur = store.openCursor();
        cur.onsuccess = function () {
          var c = cur.result;
          if (!c) return;
          if (c.key !== key && !fresh(c.value)) c.delete();
          c.continue();
        };
      } catch (e) {  }
    }).catch(function () {});
  }

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  var inFlight = {};

  window.abcSql = function (alias, sql) {
    var key = alias + '|' + today() + '|' + sql;
    if (fresh(mem[key])) return Promise.resolve(mem[key].res);
    if (inFlight[key]) return inFlight[key];
    var p = idbGet(key).then(function (saved) {
      if (fresh(saved)) { memPut(key, saved); return saved.res; }
      return post(alias, sql).then(function (res) {
        var entry = { at: Date.now(), res: res };
        memPut(key, entry);
        idbPut(key, entry);
        return res;
      });
    });
    inFlight[key] = p;
    var done = function () { delete inFlight[key]; };
    p.then(done, done);
    return p;
  };
})();
