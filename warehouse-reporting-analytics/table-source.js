(function () {
  'use strict';
  if (!WR.dataTable) return;

  var T = WR.dataTable;
  var esc = WR.esc;

  var qtyFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  var money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 });

  var datasetColumns = {};
  function readColumns(alias) {
    if (!datasetColumns[alias]) {
      datasetColumns[alias] = WR.listColumns(alias).catch(function (err) {
        console.warn(alias + ': column check skipped.', err);
        delete datasetColumns[alias];
        return null;
      });
    }
    return datasetColumns[alias];
  }
  function checkColumns(alias, names) {
    return readColumns(alias).then(function (cols) {
      if (!cols) return;
      var missing = names.filter(function (name) { return cols.indexOf(name) === -1; });
      if (!missing.length) return;
      delete datasetColumns[alias];
      var e = new Error('These columns were not found in the ' + alias + ' dataset: ' + missing.join(', ') +
        '. They may be beast modes on the Domo card; send their formulas so they can be added.' +
        '\n\nColumns available in ' + alias + ': ' + cols.join(', '));
      e.isFatal = true;
      e.isColumnCheck = true;
      throw e;
    });
  }

  function toNum(v) { return v == null || v === '' || !isFinite(Number(v)) ? null : Number(v); }

  function makeSource(spec) {
    var alias = spec.dataset;
    var names = spec.columns.map(function (c) { return c[1]; });
    var sums = spec.sums || [];
    var sumNames = sums.map(function (s) { return s[1]; });
    var dateCol = spec.dateKey ? spec.columns.filter(function (c) { return c[0] === spec.dateKey; })[0][1] : null;
    var filters = spec.filters || [];
    var filterCols = filters.map(function (f) { return f.col; }).filter(function (c) {
      return names.indexOf(c) === -1 && sumNames.indexOf(c) === -1;
    });

    function makeRow(values) {
      var r = {};
      spec.columns.forEach(function (c, i) {
        var v = values[i];
        if (c[2] === 'number') r[c[0]] = toNum(v);
        else if (c[2] === 'date') r[c[0]] = T.toTime(v);
        else r[c[0]] = T.text(v);
      });
      sums.forEach(function (s, i) { r[s[0]] = toNum(values[names.length + i]); });
      if (spec.derive) spec.derive(r);
      var d = spec.dateKey && r[spec.dateKey];
      r.sortTie = d ? d.getTime() : 0;
      return r;
    }

    function where(range) {
      var conds = filters.map(function (f) {
        return WR.sqlName(f.col) + ' IN (' + f.values.map(WR.sqlText).join(', ') + ')';
      });
      if (dateCol && !range.all) {
        var end = T.isoLocal(T.addDays(T.parseIso(range.to), 1));
        conds.push(WR.sqlName(dateCol) + ' >= ' + WR.sqlText(range.from));
        conds.push(WR.sqlName(dateCol) + ' < ' + WR.sqlText(end));
      }
      return conds.length ? ' WHERE ' + conds.join(' AND ') : '';
    }

    function viaSql(range) {
      var dims = names.map(WR.sqlName);
      var sql = 'SELECT ' + dims.concat(sumNames.map(function (n) { return 'SUM(' + WR.sqlName(n) + ')'; })).join(', ') +
        ' FROM ' + alias + where(range) + (sums.length ? ' GROUP BY ' + dims.join(', ') : '');
      return WR.sqlRows(alias, sql).then(function (rows) { return rows.map(makeRow); });
    }

    function groupRows(rows) {
      if (!sums.length) return rows.map(function (row) { return names.map(function (n) { return row[n]; }); });
      var groups = new Map();
      rows.forEach(function (row) {
        var dimVals = names.map(function (n) { return row[n]; });
        var key = JSON.stringify(dimVals);
        var g = groups.get(key);
        if (!g) { g = dimVals.concat(sumNames.map(function () { return null; })); groups.set(key, g); }
        sumNames.forEach(function (n, i) {
          var v = toNum(row[n]);
          if (v != null) g[names.length + i] = (g[names.length + i] || 0) + v;
        });
      });
      return Array.from(groups.values());
    }

    function viaDataApi(range) {
      var url = '/data/v1/' + alias + '?fields=' + names.concat(sumNames, filterCols).map(encodeURIComponent).join(',');
      var useRange = dateCol && !range.all;
      var fromMs = useRange ? T.parseIso(range.from).getTime() : 0;
      var endMs = useRange ? T.addDays(T.parseIso(range.to), 1).getTime() : 0;
      return WR.withTimeout(domo.get(url)).then(function (rows) {
        if (!Array.isArray(rows)) throw new Error('unexpected response (not a list of rows)');
        return groupRows(rows.filter(function (row) {
          return filters.every(function (f) { return f.values.indexOf(row[f.col]) !== -1; });
        })).map(makeRow).filter(function (r) {
          if (!useRange) return true;
          var d = r[spec.dateKey];
          return d && d.getTime() >= fromMs && d.getTime() < endMs;
        });
      });
    }

    return function attempts(range) {
      return [
        { name: 'SQL query', run: function () {
          return checkColumns(alias, names.concat(sumNames, filterCols)).then(function () { return viaSql(range); });
        } },
        { name: 'row-level query', run: function () { return viaDataApi(range); } }
      ];
    };
  }

  function numberCol(key, label, fmt) {
    return {
      key: key, label: label, type: 'number', exportType: fmt === money ? 'currency' : 'number',
      value: function (r) { return r[key] == null ? -Infinity : r[key]; },
      display: function (r) {
        var v = r[key];
        if (v == null) return '<span class="pd-blank">(blank)</span>';
        return '<span class="' + (v < 0 ? 'pd-neg' : '') + '">' + esc(fmt.format(v)) + '</span>';
      },
      csv: function (r) { return r[key] == null ? '' : r[key]; }
    };
  }
  function sum(rows, key) {
    var t = 0;
    rows.forEach(function (r) { if (r[key] != null) t += r[key]; });
    return t;
  }
  WR.tableSource = {
    makeSource: makeSource, numberCol: numberCol, sum: sum, checkColumns: checkColumns,
    qtyFmt: qtyFmt, money: money
  };
})();
