(function () {
  'use strict';

  var META_URL = '/domo/datasources/v1/';
  var IDS = {
    CrossFunctional: 'YOUR-DATASET-ID',
    DailySalesRecap: 'YOUR-DATASET-ID',
    salesorders: 'YOUR-DATASET-ID',
    monthlyinventory: 'YOUR-DATASET-ID',
    purchaseordersprod: 'YOUR-DATASET-ID',
    supplierdataprod: 'YOUR-DATASET-ID',
    surplusinvent: 'YOUR-DATASET-ID',
    obsoletecloseoutrecap: 'YOUR-DATASET-ID',
    surplus2026membertracking: 'YOUR-DATASET-ID',
    obsoleteinvent: 'YOUR-DATASET-ID',
    salesrecapcategorybudget: 'YOUR-DATASET-ID'
  };
  var asked = {};

  function available() { return !!(window.domo && typeof window.domo.get === 'function'); }

  function metaTime(m) {
    var t = m && (m.lastUpdated || m.lastTouched || m.dataLastUpdated || m.updatedAt);
    if (t === undefined || t === null || t === '') return null;
    var d = new Date(typeof t === 'number' || /^\d+$/.test(String(t)) ? Number(t) : t);
    return isNaN(d) ? null : d;
  }

  function load(alias) {
    if (asked[alias]) return asked[alias];
    var id = IDS[alias];
    if (!id || !available()) return Promise.resolve(null);
    asked[alias] = Promise.resolve(window.domo.get(META_URL + id)).then(function (m) {
      var d = metaTime(m);
      if (!d) console.warn('No last-updated time in the metadata for ' + alias + ':', m);
      return d;
    }, function (err) {
      console.warn('Could not read when ' + alias + ' last updated (' + META_URL + id + '):', err);
      delete asked[alias];
      return null;
    });
    return asked[alias];
  }

  function latest(dates) {
    return (dates || []).reduce(function (a, d) { return d && (!a || d > a) ? d : a; }, null);
  }

  var CT = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago', month: '2-digit', day: '2-digit', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true, timeZoneName: 'short'
  });
  function format(d) {
    var p = {};
    CT.formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    return p.month + '/' + p.day + '/' + p.year + ' ' + p.hour + ':' + p.minute + ' ' + (p.dayPeriod || '').toUpperCase() + ' ' + (p.timeZoneName || 'CT');
  }

  function reset() { asked = {}; }

  window.DatasetUpdated = { load: load, latest: latest, format: format, available: available, reset: reset };
})();
