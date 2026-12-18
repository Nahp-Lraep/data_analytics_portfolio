(function () {
  'use strict';

  var esc = WR.esc;
  var FORMAT_KEY = 'warehouseApp.exportFormat';
  var registry = {};

  function entry(route) {
    return registry[route] || (registry[route] = { sources: [], resettables: [] });
  }
  WR.addExportSource = function (route, source) { if (source) entry(route).sources.push(source); };
  WR.addResettable = function (route, r) { if (r) entry(route).resettables.push(r); };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function isoDateTime(d) { return isoDate(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  function isBlank(v) { return v == null || v === '' || (typeof v === 'number' && !isFinite(v)); }
  function slug(s) {
    return String(s).toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  }
  var whole = new Intl.NumberFormat('en-US');

  function saveBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  function csvCell(v, type) {
    var s;
    if (isBlank(v)) return '';
    if (v instanceof Date) s = type === 'datetime' ? isoDateTime(v) : isoDate(v);
    else if (type === 'percent' && typeof v === 'number') s = Math.round(v * 100) + '%';
    else if (typeof v === 'number') s = String(Math.round(v));
    else {
      s = String(v);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    }
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function buildCsv(columns, rows) {
    var lines = [columns.map(function (c) { return csvCell(c.label, 'text'); }).join(',')];
    rows.forEach(function (r) {
      lines.push(r.map(function (v, i) { return csvCell(v, columns[i].type); }).join(','));
    });
    return new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  }

  var XF = { header: 1, date: 2, datetime: 3, int: 4, dec: 5, currency: 6, percent: 7 };
  var STYLES =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="4">' +
      '<numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0"/>' +
      '<numFmt numFmtId="165" formatCode="0%"/>' +
      '<numFmt numFmtId="166" formatCode="yyyy-mm-dd"/>' +
      '<numFmt numFmtId="167" formatCode="yyyy-mm-dd h:mm AM/PM"/>' +
    '</numFmts>' +
    '<fonts count="2">' +
      '<font><sz val="11"/><name val="Calibri"/><family val="2"/></font>' +
      '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>' +
    '</fonts>' +
    '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FF16264A"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="8">' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
      '<xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
      '<xf numFmtId="167" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
      '<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
      '<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
      '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
      '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
    '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>';

  function xmlText(s) {
    return String(s)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function colName(i) {
    var s = '';
    for (var n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s;
    return s;
  }
  function excelDate(d) {
    return (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()) -
      Date.UTC(1899, 11, 30)) / 864e5;
  }
  function sheetName(s) { return (String(s).replace(/[:\\\/?*\[\]]/g, ' ').trim() || 'Export').slice(0, 31); }

  function buildSheet(columns, rows) {
    var styles = columns.map(function (c) {
      if (c.type === 'number') return XF.int;
      return XF[c.type] || 0;
    });
    var widths = columns.map(function (c, ci) {
      var w = c.label.length + 4;
      for (var i = 0; i < rows.length && i < 300; i++) {
        var v = rows[i][ci];
        var len = isBlank(v) ? 0 : v instanceof Date ? (c.type === 'datetime' ? 19 : 11)
          : typeof v === 'number' ? whole.format(Math.round(v)).length + 4 : String(v).length;
        if (len > w) w = len;
      }
      return Math.min(60, Math.max(9, w + 1));
    });
    var out = [];
    out.push('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="15"/><cols>');
    widths.forEach(function (w, i) {
      out.push('<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>');
    });
    out.push('</cols><sheetData><row r="1">');
    columns.forEach(function (c, i) {
      out.push('<c r="' + colName(i) + '1" t="inlineStr" s="' + XF.header + '"><is><t xml:space="preserve">' + xmlText(c.label) + '</t></is></c>');
    });
    out.push('</row>');
    var letters = columns.map(function (c, i) { return colName(i); });
    rows.forEach(function (r, ri) {
      var rn = ri + 2;
      var cells = '<row r="' + rn + '">';
      r.forEach(function (v, ci) {
        if (isBlank(v)) return;
        var ref = letters[ci] + rn;
        if (v instanceof Date) {
          if (isNaN(v)) return;
          cells += '<c r="' + ref + '" s="' + (columns[ci].type === 'datetime' ? XF.datetime : XF.date) + '"><v>' + excelDate(v) + '</v></c>';
        } else if (typeof v === 'number') {
          var t = columns[ci].type;
          cells += '<c r="' + ref + '" s="' + styles[ci] + '"><v>' + (t === 'percent' ? Math.round(v * 100) / 100 : Math.round(v)) + '</v></c>';
        } else {
          cells += '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + xmlText(v) + '</t></is></c>';
        }
      });
      out.push(cells + '</row>');
    });
    var lastCol = colName(Math.max(0, columns.length - 1));
    var ref = 'A1:' + lastCol + (rows.length + 1);
    out.push('</sheetData><autoFilter ref="' + ref + '"/></worksheet>');
    return { xml: out.join(''), filterRef: '$A$1:$' + lastCol + '$' + (rows.length + 1) };
  }

  function buildXlsx(name, columns, rows) {
    var sheet = buildSheet(columns, rows);
    var sName = sheetName(name);
    var enc = new TextEncoder();
    var files = [
      ['[Content_Types].xml',
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        '</Types>'],
      ['_rels/.rels',
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>'],
      ['xl/workbook.xml',
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        '<sheets><sheet name="' + xmlText(sName) + '" sheetId="1" r:id="rId1"/></sheets>' +
        '<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">' +
          "'" + xmlText(sName.replace(/'/g, "''")) + "'!" + sheet.filterRef + '</definedName></definedNames>' +
        '</workbook>'],
      ['xl/_rels/workbook.xml.rels',
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
        '</Relationships>'],
      ['xl/styles.xml', STYLES],
      ['xl/worksheets/sheet1.xml', sheet.xml]
    ].map(function (f) { return { name: f[0], data: enc.encode(f[1]) }; });
    return zipStore(files, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }

  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function zipStore(files, mime) {
    var enc = new TextEncoder();
    var now = new Date();
    var dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    var dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    var parts = [], central = [], offset = 0, centralSize = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name);
      var crc = crc32(f.data);
      var size = f.data.length;
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0, true); h.setUint16(8, 0, true);
      h.setUint16(10, dosTime, true); h.setUint16(12, dosDate, true); h.setUint32(14, crc, true);
      h.setUint32(18, size, true); h.setUint32(22, size, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, f.data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0, true);
      c.setUint16(10, 0, true); c.setUint16(12, dosTime, true); c.setUint16(14, dosDate, true); c.setUint32(16, crc, true);
      c.setUint32(20, size, true); c.setUint32(24, size, true); c.setUint16(28, name.length, true);
      c.setUint16(30, 0, true); c.setUint16(32, 0, true); c.setUint16(34, 0, true); c.setUint16(36, 0, true);
      c.setUint32(38, 0, true); c.setUint32(42, offset, true);
      central.push(new Uint8Array(c.buffer), name);
      centralSize += 46 + name.length;
      offset += 30 + name.length + size;
    });
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(4, 0, true); e.setUint16(6, 0, true);
    e.setUint16(8, files.length, true); e.setUint16(10, files.length, true);
    e.setUint32(12, centralSize, true); e.setUint32(16, offset, true); e.setUint16(20, 0, true);
    return new Blob(parts.concat(central, [new Uint8Array(e.buffer)]), { type: mime });
  }

  var toastEl = null, toastTimer = null;
  function toast(message) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'rt-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-shown'); }, 3500);
  }

  var ICON = {
    download: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    reset: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>',
    table: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 10v10"/></svg>',
    chart: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20V11M9.5 20V6M15 20v-8M20.5 20V4M2 20h20"/></svg>',
    excel: '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><rect x="3" y="4" width="26" height="24" rx="4" fill="#1d6f42"/><path d="M11 10l10 12M21 10L11 22" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>',
    csv: '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><path d="M8 3h11l7 7v17a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="#5b6475"/><path d="M19 3v7h7" fill="#8a93a5"/><text x="16" y="24" text-anchor="middle" font-size="7.5" font-weight="700" fill="#fff" font-family="Arial, sans-serif">CSV</text></svg>',
    close: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };

  var dlg = null;
  var dEl = {};
  var current = null;
  var deselected = new Map();

  function storedFormat() {
    try { return localStorage.getItem(FORMAT_KEY) === 'csv' ? 'csv' : 'xlsx'; } catch (e) { return 'xlsx'; }
  }

  function buildDialog() {
    dlg = document.createElement('dialog');
    dlg.className = 'xp-dialog';
    dlg.setAttribute('aria-labelledby', 'xp-title');
    dlg.innerHTML =
      '<div class="xp-head">' +
        '<div><h2 class="xp-title" id="xp-title">Export data</h2><p class="xp-report"></p></div>' +
        '<button type="button" class="xp-close" aria-label="Close">' + ICON.close + '</button>' +
      '</div>' +
      '<div class="xp-body">' +
        '<section class="xp-step" data-step="source" aria-labelledby="xp-s1">' +
          '<h3 class="xp-step-title" id="xp-s1"><span class="xp-num"></span>What do you want to export?</h3>' +
          '<div class="xp-sources" role="radiogroup" aria-labelledby="xp-s1"></div>' +
        '</section>' +
        '<section class="xp-step" data-step="columns" aria-labelledby="xp-s2">' +
          '<h3 class="xp-step-title" id="xp-s2"><span class="xp-num"></span>Which columns?</h3>' +
          '<div class="xp-col-bar">' +
            '<div class="xp-col-actions"><button type="button" data-cols="all">Select all</button><button type="button" data-cols="none">Clear all</button></div>' +
            '<span class="xp-col-count" aria-live="polite"></span>' +
          '</div>' +
          '<input type="search" class="xp-col-search" placeholder="Find a column&hellip;" aria-label="Find a column" hidden />' +
          '<div class="xp-cols" role="group" aria-labelledby="xp-s2"></div>' +
          '<p class="xp-col-empty" hidden></p>' +
        '</section>' +
        '<section class="xp-step" data-step="format" aria-labelledby="xp-s3">' +
          '<h3 class="xp-step-title" id="xp-s3"><span class="xp-num"></span>Which file type?</h3>' +
          '<div class="xp-formats" role="radiogroup" aria-labelledby="xp-s3">' +
            '<label class="xp-format"><input type="radio" name="xp-format" value="xlsx" />' +
              '<span class="xp-card">' + ICON.excel + '<span><span class="xp-card-title">Excel <span class="xp-ext">.xlsx</span></span>' +
              '<span class="xp-card-sub">Ready to sort and filter, with numbers, dates and dollars formatted</span></span></span></label>' +
            '<label class="xp-format"><input type="radio" name="xp-format" value="csv" />' +
              '<span class="xp-card">' + ICON.csv + '<span><span class="xp-card-title">CSV <span class="xp-ext">.csv</span></span>' +
              '<span class="xp-card-sub">Plain text that opens in any spreadsheet or system</span></span></span></label>' +
          '</div>' +
        '</section>' +
      '</div>' +
      '<div class="xp-foot">' +
        '<p class="xp-summary" aria-live="polite"></p>' +
        '<div class="xp-btns">' +
          '<button type="button" class="btn-text xp-cancel">Cancel</button>' +
          '<button type="button" class="btn-apply xp-download">' + ICON.download + '<span>Download</span></button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(dlg);
    dEl = {
      report: dlg.querySelector('.xp-report'),
      sourceStep: dlg.querySelector('[data-step="source"]'),
      sources: dlg.querySelector('.xp-sources'),
      cols: dlg.querySelector('.xp-cols'),
      colCount: dlg.querySelector('.xp-col-count'),
      colSearch: dlg.querySelector('.xp-col-search'),
      colEmpty: dlg.querySelector('.xp-col-empty'),
      colActions: dlg.querySelector('.xp-col-actions'),
      summary: dlg.querySelector('.xp-summary'),
      download: dlg.querySelector('.xp-download'),
      downloadText: dlg.querySelector('.xp-download span')
    };

    dlg.querySelector('.xp-close').addEventListener('click', closeDialog);
    dlg.querySelector('.xp-cancel').addEventListener('click', closeDialog);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDialog(); });

    dEl.sources.addEventListener('change', function (e) {
      if (e.target.name !== 'xp-source') return;
      current.index = +e.target.value;
      dEl.colSearch.value = '';
      renderColumns();
      renderSummary();
    });
    dEl.cols.addEventListener('change', function (e) {
      if (e.target.type !== 'checkbox') return;
      var set = deselectedFor(currentSource());
      if (e.target.checked) set.delete(e.target.value); else set.add(e.target.value);
      renderSummary();
    });
    dEl.colActions.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cols]');
      if (!b) return;
      var all = b.getAttribute('data-cols') === 'all';
      var set = deselectedFor(currentSource());
      dEl.cols.querySelectorAll('.xp-col:not([hidden]) input').forEach(function (box) {
        box.checked = all;
        if (all) set.delete(box.value); else set.add(box.value);
      });
      renderSummary();
    });
    dEl.colSearch.addEventListener('input', filterColumns);
    dlg.querySelector('.xp-formats').addEventListener('change', function () {
      try { localStorage.setItem(FORMAT_KEY, selectedFormat()); } catch (e) {  }
      renderSummary();
    });
    dEl.download.addEventListener('click', download);
  }

  function closeDialog() {
    if (dlg.open) dlg.close();
  }
  function currentSource() { return current.sources[current.index]; }
  function currentData() { return current.data[current.index]; }
  function deselectedFor(src) {
    if (!deselected.has(src)) deselected.set(src, new Set());
    return deselected.get(src);
  }
  function selectedFormat() {
    var r = dlg.querySelector('input[name="xp-format"]:checked');
    return r ? r.value : 'xlsx';
  }

  function groupOf(src) {
    var panel = src.el && src.el.closest('.report-tabpanel');
    var tab = panel && document.getElementById(panel.getAttribute('aria-labelledby'));
    return tab ? tab.textContent.trim() : '';
  }
  function isVisible(src) { return src.el && !src.el.closest('[hidden]'); }
  function rowText(n) { return whole.format(n) + (n === 1 ? ' row' : ' rows'); }

  function renderSources() {
    var multi = current.sources.length > 1;
    dEl.sourceStep.hidden = !multi;
    var lastGroup = null;
    var html = '';
    var groups = current.sources.map(groupOf);
    var groupSize = {};
    groups.forEach(function (g) { groupSize[g] = (groupSize[g] || 0) + 1; });
    current.sources.forEach(function (src, i) {
      var data = current.data[i];
      var ok = data && data.rows.length > 0;
      var group = groups[i];
      var heading = group && groupSize[group] > 1;
      if (heading && group !== lastGroup) html += '<p class="xp-group">' + esc(group) + ' tab</p>';
      lastGroup = group;
      var where = group && !heading && group.toLowerCase() !== src.title.toLowerCase() ? group + ' tab · ' : '';
      var meta = where + (!data ? 'Still loading, or could not be loaded' : !data.rows.length ? 'No rows to export' :
        rowText(data.rows.length) + ' · ' + data.columns.length + ' columns');
      html += '<label class="xp-source' + (ok ? '' : ' is-disabled') + '">' +
        '<input type="radio" name="xp-source" value="' + i + '"' + (i === current.index ? ' checked' : '') + (ok ? '' : ' disabled') + ' />' +
        '<span class="xp-source-icon">' + (src.kind === 'chart' ? ICON.chart : ICON.table) + '</span>' +
        '<span class="xp-source-text"><span class="xp-source-title">' + esc(src.title) +
          (isVisible(src) ? ' <span class="xp-badge">On screen</span>' : '') + '</span>' +
        '<span class="xp-source-meta">' + (src.kind === 'chart' ? 'Chart data · ' : '') + esc(meta) + '</span></span>' +
      '</label>';
    });
    dEl.sources.innerHTML = html;
  }

  function renderColumns() {
    var data = currentData();
    var off = deselectedFor(currentSource());
    if (!data) {
      dEl.cols.innerHTML = '';
      dEl.colSearch.hidden = true;
      dEl.colEmpty.hidden = false;
      dEl.colEmpty.textContent = 'This data is still loading or could not be loaded. Close this window and try again in a moment.';
      return;
    }
    dEl.colEmpty.hidden = true;
    dEl.colSearch.hidden = data.columns.length <= 12;
    dEl.cols.innerHTML = data.columns.map(function (c) {
      return '<label class="xp-col"><input type="checkbox" value="' + esc(c.label) + '"' + (off.has(c.label) ? '' : ' checked') + ' />' +
        '<span>' + esc(c.label) + '</span></label>';
    }).join('');
    filterColumns();
  }

  function filterColumns() {
    var q = dEl.colSearch.hidden ? '' : dEl.colSearch.value.trim().toLowerCase();
    var shown = 0;
    dEl.cols.querySelectorAll('.xp-col').forEach(function (l) {
      var match = !q || l.textContent.toLowerCase().indexOf(q) !== -1;
      l.hidden = !match;
      if (match) shown++;
    });
    if (currentData()) {
      dEl.colEmpty.hidden = shown > 0;
      if (!shown) dEl.colEmpty.textContent = 'No columns match “' + dEl.colSearch.value.trim() + '”.';
    }
  }

  function chosenColumns() {
    var data = currentData();
    if (!data) return [];
    var off = deselectedFor(currentSource());
    var idx = [];
    data.columns.forEach(function (c, i) { if (!off.has(c.label)) idx.push(i); });
    return idx;
  }

  function renderSummary() {
    var data = currentData();
    var cols = chosenColumns();
    var fmt = selectedFormat();
    if (data) dEl.colCount.textContent = cols.length + ' of ' + data.columns.length + ' selected';
    else dEl.colCount.textContent = '';
    var ready = data && data.rows.length && cols.length;
    dEl.download.disabled = !ready;
    dEl.downloadText.textContent = fmt === 'csv' ? 'Download CSV' : 'Download Excel';
    if (!data) dEl.summary.textContent = 'Nothing to export yet.';
    else if (!data.rows.length) dEl.summary.textContent = 'There are no rows to export with the current filters.';
    else if (!cols.length) dEl.summary.innerHTML = '<span class="xp-warn">Select at least one column.</span>';
    else dEl.summary.innerHTML = '<strong>' + rowText(data.rows.length) + '</strong> &times; <strong>' + cols.length +
      (cols.length === 1 ? ' column' : ' columns') + '</strong>, with the filters, search and sort shown on screen.';
  }

  function stepNumbers() {
    var n = 0;
    dlg.querySelectorAll('.xp-step').forEach(function (s) {
      if (!s.hidden) s.querySelector('.xp-num').textContent = ++n;
    });
  }

  function openDialog(route) {
    if (!dlg) buildDialog();
    var cfg = WR.reportConfig(route);
    var sources = entry(route).sources;
    var data = sources.map(function (s) {
      try { return s.exportData(); } catch (e) { console.error('Export: could not read ' + s.title + '.', e); return null; }
    });
    var index = -1;
    sources.forEach(function (s, i) { if (index === -1 && data[i] && data[i].rows.length && isVisible(s)) index = i; });
    if (index === -1) data.forEach(function (d, i) { if (index === -1 && d && d.rows.length) index = i; });
    current = { route: route, title: cfg.title, sources: sources, index: Math.max(0, index), data: data };

    dEl.report.textContent = cfg.title;
    dlg.querySelector('input[name="xp-format"][value="' + storedFormat() + '"]').checked = true;
    dEl.colSearch.value = '';
    renderSources();
    renderColumns();
    renderSummary();
    stepNumbers();
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    var focus = dlg.querySelector('input[name="xp-source"]:checked:not(:disabled)') || dEl.download;
    if (dEl.sourceStep.hidden || !focus) focus = dEl.download.disabled ? dlg.querySelector('.xp-close') : dEl.download;
    focus.focus();
  }

  function download() {
    var src = currentSource();
    var data = currentData();
    var idx = chosenColumns();
    if (!data || !data.rows.length || !idx.length) return;
    var columns = idx.map(function (i) { return data.columns[i]; });
    var rows = data.rows.map(function (r) { return idx.map(function (i) { return r[i]; }); });
    var fmt = selectedFormat();
    var reportSlug = slug(current.title);
    var srcSlug = slug(src.title);
    if (srcSlug.indexOf(reportSlug + '-') === 0) srcSlug = srcSlug.slice(reportSlug.length + 1);
    var base = reportSlug + (srcSlug && srcSlug !== reportSlug ? '_' + srcSlug : '');
    var filename = base + '_' + isoDate(new Date()) + '.' + fmt;
    try {
      saveBlob(fmt === 'csv' ? buildCsv(columns, rows) : buildXlsx(src.title, columns, rows), filename);
    } catch (e) {
      console.error('Export failed.', e);
      dEl.summary.innerHTML = '<span class="xp-warn">The file could not be created: ' + esc(WR.describeError(e)) + '</span>';
      return;
    }
    try { if (window.WRActivity) window.WRActivity.logExport(fmt === 'csv' ? 'CSV' : 'Excel', current.title, src.title); } catch (e) {  }
    closeDialog();
    toast('Downloaded ' + filename);
  }

  function build(route) {
    var cfg = WR.reportConfig(route);
    var head = cfg && cfg.main.querySelector('.report-head');
    if (!head) return;
    var resettables = entry(route).resettables;

    var back = head.querySelector('.back-link');
    var bar = document.createElement('div');
    bar.className = 'report-head-top';
    head.insertBefore(bar, head.firstChild);
    if (back) bar.appendChild(back);
    var actions = document.createElement('div');
    actions.className = 'report-actions';
    actions.innerHTML =
      '<button type="button" class="btn-ghost rt-reset">' + ICON.reset + '<span>Reset filters</span><span class="rt-dot" aria-hidden="true"></span></button>' +
      '<button type="button" class="btn-apply rt-export" aria-haspopup="dialog">' + ICON.download + '<span>Export</span></button>';
    bar.appendChild(actions);
    var resetBtn = actions.querySelector('.rt-reset');
    var exportBtn = actions.querySelector('.rt-export');

    function changed() {
      return resettables.some(function (r) { try { return r.isChanged(); } catch (e) { return false; } });
    }
    function syncReset() {
      var on = changed();
      resetBtn.classList.toggle('has-changes', on);
      resetBtn.title = on ? 'Put every filter, search box and date range in this report back to its default'
        : 'Filters are at their defaults';
      resetBtn.setAttribute('aria-label', on ? 'Reset filters (some filters are changed)' : 'Reset filters');
    }
    var syncTimer;
    function scheduleSync() { clearTimeout(syncTimer); syncTimer = setTimeout(syncReset, 250); }
    ['click', 'change', 'input', 'keyup'].forEach(function (t) { cfg.main.addEventListener(t, scheduleSync); });

    resetBtn.addEventListener('click', function () {
      if (!changed()) { toast('Filters are already at their defaults'); return; }
      resettables.forEach(function (r) { if (r.isChanged()) r.reset(); });
      syncReset();
      toast('Filters reset to their defaults');
    });
    if (!resettables.length) resetBtn.hidden = true;

    exportBtn.addEventListener('click', function () { openDialog(route); });
    if (!entry(route).sources.length) exportBtn.hidden = true;

    cfg.onOpenTools = syncReset;
    syncReset();
  }

  WR.onStart(function () {
    WR.reportRoutes().forEach(build);
    window.addEventListener('hashchange', function () { if (dlg) closeDialog(); });
  });
})();
