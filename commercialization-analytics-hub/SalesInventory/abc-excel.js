
(function () {
  'use strict';

  var NAVY = '1E3A5F', BRAND = 'C3321C', MUTED = '64748B', BORDER = 'E2E8F0', BAND = 'F6F9FC', INK = '0F172A';
  var CHART_COLORS = ['1E3A5F', 'C3321C', '2E8B8B', 'D99A1E', '7C8BA1', '1D7A46', '6B4FA3', '4A90C2'];
  var MAX_ROWS = 1048576;
  var MAX_TEXT = 32767;
  var FORMAT_KEY = 'abc-export-format';


  function xml(s) {
    return String(s)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function colName(i) {
    var s = '';
    for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s;
    return s;
  }

  function ref(c, r) { return colName(c) + (r + 1); }
  function absRef(c, r) { return '$' + colName(c) + '$' + (r + 1); }

  function sheetRef(name) { return "'" + String(name).replace(/'/g, "''") + "'"; }

  function oneLine(s) { return String(s === null || s === undefined ? '' : s).replace(/\s+/g, ' ').trim(); }

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function stamp(d) {
    var h = d.getHours(), m = d.getMinutes();
    return DAYS[d.getDay()] + ', ' + MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() + ' at ' +
      ((h + 11) % 12 + 1) + ':' + (m < 10 ? '0' : '') + m + ' ' + (h < 12 ? 'AM' : 'PM');
  }

  function isoNoMs(d) { return d.toISOString().replace(/\.\d{3}Z$/, 'Z'); }


  function toNumber(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    var s = String(v).replace(/[$,\s]/g, '');
    if (s === '' || !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
    var n = Number(s);
    return isFinite(n) ? n : null;
  }

  var EPOCH = Date.UTC(1899, 11, 30);

  function toSerial(v) {
    if (v === null || v === undefined || v === '') return null;
    var y, m, d;
    if (v instanceof Date) {
      if (isNaN(v.getTime())) return null;
      y = v.getFullYear(); m = v.getMonth() + 1; d = v.getDate();
    } else if (typeof v === 'number' || /^\d{11,}$/.test(String(v))) {
      var t = new Date(Number(v));
      if (isNaN(t.getTime())) return null;
      y = t.getUTCFullYear(); m = t.getUTCMonth() + 1; d = t.getUTCDate();
    } else {
      var s = String(v).trim(), k;
      if ((k = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) { y = +k[1]; m = +k[2]; d = +k[3]; }
      else if ((k = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s))) { y = +k[3]; m = +k[1]; d = +k[2]; }
      else return null;
    }
    if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1900) return null;
    return (Date.UTC(y, m - 1, d) - EPOCH) / 86400000;
  }

  function numFormat(type, decimals) {
    var dec = decimals > 0 ? '.' + new Array(decimals + 1).join('0') : '';
    if (type === 'money') return '"$"#,##0' + dec + ';[Red]-"$"#,##0' + dec;
    if (type === 'pct') return '0' + dec + '%';
    if (type === 'date') return 'mm/dd/yyyy';
    if (type === 'int' || type === 'num') return '#,##0' + dec;
    return null;
  }

  function hex(c) {
    if (!c) return null;
    var s = String(c).trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(s)) s = s.replace(/./g, function (x) { return x + x; });
    return /^[0-9a-f]{6}$/i.test(s) ? s.toUpperCase() : null;
  }

  var SHADE_DARKEN = 0.09;

  function shade(c) {
    if (!c) return c;
    var r = parseInt(c.slice(0, 2), 16) / 255, g = parseInt(c.slice(2, 4), 16) / 255, b = parseInt(c.slice(4, 6), 16) / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    if (min > 0.995) return c;
    var h = 0, s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    if (d) h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    l = Math.max(0, l - SHADE_DARKEN);
    s = Math.min(s, 0.7);
    var q = (1 - Math.abs(2 * l - 1)) * s, x = q * (1 - Math.abs(h % 2 - 1)), m = l - q / 2;
    var rgb = h < 1 ? [q, x, 0] : h < 2 ? [x, q, 0] : h < 3 ? [0, q, x] : h < 4 ? [0, x, q] : h < 5 ? [x, 0, q] : [q, 0, x];
    return rgb.map(function (v) { var n = Math.round((v + m) * 255); return (n < 16 ? '0' : '') + n.toString(16); }).join('').toUpperCase();
  }

  function prepColumns(columns, rows) {
    return columns.map(function (c, ci) {
      var type = c.type || 'text';
      if (type === 'number') type = 'num';
      if (type === 'percent') type = 'pct';
      if (type === 'currency' || type === 'dollars') type = 'money';
      var decimals = c.decimals;
      if (decimals === undefined || decimals === null) {
        if (type === 'money') decimals = 2;
        else if (type === 'pct') decimals = 1;
        else if (type === 'int') decimals = 0;
        else if (type === 'num') {
          decimals = 0;
          for (var r = 0; r < rows.length; r++) {
            var n = toNumber(rows[r][ci]);
            if (n !== null && Math.abs(n - Math.round(n)) > 1e-9) { decimals = 2; break; }
          }
        } else decimals = 0;
      }
      return { label: oneLine(c.label) || 'Column ' + (ci + 1), type: type, decimals: decimals, fmt: numFormat(type, decimals), width: c.width,
        fill: shade(hex(c.fill)), color: hex(c.color), bold: !!c.bold, headFill: hex(c.headFill), headColor: hex(c.headColor), style: typeof c.style === 'function' ? c.style : null };
    });
  }

  var NO_VALUE = /^\s*(–|—|-|n\/a)\s*$/i;

  function cellValue(col, v) {
    if (v === null || v === undefined || v === '') return null;
    if (col.type !== 'text' && typeof v === 'string' && NO_VALUE.test(v)) return null;
    if (col.type === 'date') {
      var serial = toSerial(v);
      return serial === null ? textCell(v) : { t: 'n', v: serial };
    }
    if (col.type !== 'text') {
      var n = toNumber(v);
      return n === null ? textCell(v) : { t: 'n', v: n };
    }
    return textCell(v);
  }

  function textCell(v) {
    var s = String(v);
    if (s.length > MAX_TEXT) s = s.slice(0, MAX_TEXT - 1) + '…';
    return { t: 's', v: s };
  }

  function shownLength(col, v) {
    if (v === null || v === undefined || v === '') return 0;
    if (col.type === 'date') return 10;
    if (col.type !== 'text') {
      var n = toNumber(v);
      if (n !== null) {
        if (col.type === 'pct') n *= 100;
        var whole = String(Math.floor(Math.abs(n))).length;
        return whole + Math.floor((whole - 1) / 3) + (col.decimals ? col.decimals + 1 : 0) +
          (n < 0 ? 1 : 0) + (col.type === 'money' ? 1 : 0) + (col.type === 'pct' ? 1 : 0);
      }
    }
    return String(v).length;
  }


  function StyleBook() {
    this.fonts = ['<font><sz val="11"/><color rgb="FF' + INK + '"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font>'];
    this.fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'];
    this.borders = ['<border><left/><right/><top/><bottom/><diagonal/></border>'];
    this.numFmts = [];
    this.xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'];
    this.keys = { '{}': 0 };
    this.fmtIds = {};
  }

  StyleBook.prototype.add = function (list, xmlText) {
    var i = list.indexOf(xmlText);
    if (i === -1) { list.push(xmlText); i = list.length - 1; }
    return i;
  };

  StyleBook.prototype.xf = function (o) {
    var key = JSON.stringify(o || {});
    if (this.keys[key] !== undefined) return this.keys[key];
    o = o || {};
    var font = '<font>' + (o.b ? '<b/>' : '') + (o.i ? '<i/>' : '') + '<sz val="' + (o.sz || 11) + '"/><color rgb="FF' + (o.color || INK) +
      '"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font>';
    var fontId = this.add(this.fonts, font);
    var fillId = o.fill ? this.add(this.fills, '<fill><patternFill patternType="solid"><fgColor rgb="FF' + o.fill + '"/><bgColor indexed="64"/></patternFill></fill>') : 0;
    var borderId = 0;
    if (o.border) {
      var line = '<color rgb="FF' + (o.borderColor || BORDER) + '"/>';
      var side = function (name, on) { return on ? '<' + name + ' style="thin">' + line + '</' + name + '>' : '<' + name + '/>'; };
      var box = o.border === 'box';
      borderId = this.add(this.borders, '<border>' + side('left', box) + side('right', box) + side('top', box || o.border === 'top') +
        side('bottom', box || o.border === 'bottom') + '<diagonal/></border>');
    }
    var numFmtId = 0;
    if (o.fmt) {
      if (this.fmtIds[o.fmt] === undefined) {
        this.fmtIds[o.fmt] = 164 + this.numFmts.length;
        this.numFmts.push('<numFmt numFmtId="' + this.fmtIds[o.fmt] + '" formatCode="' + xml(o.fmt) + '"/>');
      }
      numFmtId = this.fmtIds[o.fmt];
    }
    var align = (o.h || o.v || o.wrap || o.indent)
      ? '<alignment' + (o.h ? ' horizontal="' + o.h + '"' : '') + (o.v ? ' vertical="' + o.v + '"' : '') +
        (o.wrap ? ' wrapText="1"' : '') + (o.indent ? ' indent="' + o.indent + '"' : '') + '/>'
      : '';
    var xfText = '<xf numFmtId="' + numFmtId + '" fontId="' + fontId + '" fillId="' + fillId + '" borderId="' + borderId + '" xfId="0"' +
      (numFmtId ? ' applyNumberFormat="1"' : '') + (fontId ? ' applyFont="1"' : '') + (fillId ? ' applyFill="1"' : '') +
      (borderId ? ' applyBorder="1"' : '') + (align ? ' applyAlignment="1">' + align + '</xf>' : '/>');
    this.xfs.push(xfText);
    this.keys[key] = this.xfs.length - 1;
    return this.keys[key];
  };

  var DXFS = [
    '<dxf><font><color rgb="FF' + INK + '"/></font><border><left/><right/><top style="thin"><color rgb="FF' + BORDER + '"/></top>' +
      '<bottom style="thin"><color rgb="FF' + BORDER + '"/></bottom><horizontal style="thin"><color rgb="FF' + BORDER + '"/></horizontal></border></dxf>',
    '<dxf><font><b/><color rgb="FFFFFFFF"/></font><fill><patternFill patternType="solid"><fgColor rgb="FF' + NAVY + '"/><bgColor rgb="FF' + NAVY + '"/></patternFill></fill></dxf>',
    '<dxf><fill><patternFill patternType="solid"><fgColor rgb="FF' + BAND + '"/><bgColor rgb="FF' + BAND + '"/></patternFill></fill></dxf>'
  ];
  var TABLE_STYLE = 'ABC Report';

  StyleBook.prototype.toXml = function () {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      (this.numFmts.length ? '<numFmts count="' + this.numFmts.length + '">' + this.numFmts.join('') + '</numFmts>' : '') +
      '<fonts count="' + this.fonts.length + '">' + this.fonts.join('') + '</fonts>' +
      '<fills count="' + this.fills.length + '">' + this.fills.join('') + '</fills>' +
      '<borders count="' + this.borders.length + '">' + this.borders.join('') + '</borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="' + this.xfs.length + '">' + this.xfs.join('') + '</cellXfs>' +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
      '<dxfs count="' + DXFS.length + '">' + DXFS.join('') + '</dxfs>' +
      '<tableStyles count="1" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16">' +
      '<tableStyle name="' + TABLE_STYLE + '" pivot="0" count="3">' +
      '<tableStyleElement type="wholeTable" dxfId="0"/><tableStyleElement type="headerRow" dxfId="1"/>' +
      '<tableStyleElement type="firstRowStripe" dxfId="2"/></tableStyle></tableStyles>' +
      '</styleSheet>';
  };


  function StringTable() { this.list = []; this.index = Object.create(null); this.uses = 0; }
  StringTable.prototype.id = function (s) {
    this.uses++;
    var i = this.index[s];
    if (i === undefined) { i = this.index[s] = this.list.length; this.list.push(s); }
    return i;
  };
  StringTable.prototype.toChunks = function () {
    var out = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="' +
      this.uses + '" uniqueCount="' + this.list.length + '">'];
    var buf = [];
    for (var i = 0; i < this.list.length; i++) {
      var s = this.list[i];
      buf.push('<si><t' + (/^\s|\s$|\n/.test(s) ? ' xml:space="preserve"' : '') + '>' + xml(s) + '</t></si>');
      if (buf.length === 5000) { out.push(buf.join('')); buf = []; }
    }
    out.push(buf.join('') + '</sst>');
    return out;
  };


  function SheetWriter(book, name) {
    this.book = book;
    this.name = name;
    this.rows = [];
    this.chunks = [];
    this.colWidths = [];
    this.maxCol = 0;
    this.maxRow = 0;
    this.extra = {};
  }

  SheetWriter.prototype.cell = function (c, r, value, style) {
    var cv = value && typeof value === 'object' && value.t ? value : (value === null || value === undefined || value === '' ? null
      : typeof value === 'number' ? { t: 'n', v: value } : textCell(value));
    var row = this.rows[r] || (this.rows[r] = { cells: [] });
    var a = ref(c, r);
    if (!cv) { if (style) row.cells.push('<c r="' + a + '" s="' + style + '"/>'); }
    else if (cv.t === 'n') row.cells.push('<c r="' + a + '"' + (style ? ' s="' + style + '"' : '') + '><v>' + cv.v + '</v></c>');
    else row.cells.push('<c r="' + a + '"' + (style ? ' s="' + style + '"' : '') + ' t="s"><v>' + this.book.strings.id(cv.v) + '</v></c>');
    if (c > this.maxCol) this.maxCol = c;
    if (r > this.maxRow) this.maxRow = r;
  };

  SheetWriter.prototype.height = function (r, pt) {
    (this.rows[r] || (this.rows[r] = { cells: [] })).ht = pt;
  };

  SheetWriter.prototype.width = function (c, w) {
    this.colWidths[c] = Math.max(this.colWidths[c] || 0, w);
  };

  SheetWriter.prototype.flush = function () {
    var buf = [];
    for (var r = 0; r < this.rows.length; r++) {
      var row = this.rows[r];
      if (!row) continue;
      buf.push('<row r="' + (r + 1) + '"' + (row.ht ? ' ht="' + row.ht + '" customHeight="1"' : '') + '>' + row.cells.join('') + '</row>');
      if (buf.length >= 2000) { this.chunks.push(buf.join('')); buf = []; }
    }
    if (buf.length) this.chunks.push(buf.join(''));
    this.rows = [];
  };

  SheetWriter.prototype.toChunks = function (o) {
    this.flush();
    var cols = '';
    for (var c = 0; c <= this.maxCol; c++) {
      var w = this.colWidths[c] || 10;
      cols += '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + w.toFixed(2) + '" customWidth="1"/>';
    }
    var pane = o.freezeRow
      ? '<pane ySplit="' + o.freezeRow + '" topLeftCell="A' + (o.freezeRow + 1) + '" activePane="bottomLeft" state="frozen"/>' +
        '<selection pane="bottomLeft" activeCell="A' + (o.freezeRow + 1) + '" sqref="A' + (o.freezeRow + 1) + '"/>'
      : '<selection activeCell="A1" sqref="A1"/>';
    var head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheetPr><tabColor rgb="FF' + (o.tabColor || NAVY) + '"/><pageSetUpPr fitToPage="1"/></sheetPr>' +
      '<dimension ref="A1:' + ref(this.maxCol, this.maxRow) + '"/>' +
      '<sheetViews><sheetView' + (o.gridLines === false ? ' showGridLines="0"' : '') + (o.tabSelected ? ' tabSelected="1"' : '') +
      ' zoomScaleNormal="100" workbookViewId="0">' + pane + '</sheetView></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="15"/>' +
      '<cols>' + cols + '</cols><sheetData>';
    var tail = '</sheetData>' +
      '<printOptions horizontalCentered="1"/>' +
      '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.6" header="0.3" footer="0.3"/>' +
      '<pageSetup orientation="' + (o.landscape === false ? 'portrait' : 'landscape') + '" fitToWidth="1" fitToHeight="0"/>' +
      '<headerFooter><oddFooter>' + xml('&L&8&K' + MUTED + (o.footer || '') + '&R&8&K' + MUTED + 'Page &P of &N') + '</oddFooter></headerFooter>' +
      (o.ignoreRange ? '<ignoredErrors><ignoredError sqref="' + o.ignoreRange + '" numberStoredAsText="1"/></ignoredErrors>' : '') +
      (o.drawingRid ? '<drawing r:id="' + o.drawingRid + '"/>' : '') +
      (o.tableRids && o.tableRids.length ? '<tableParts count="' + o.tableRids.length + '">' +
        o.tableRids.map(function (id) { return '<tablePart r:id="' + id + '"/>'; }).join('') + '</tableParts>' : '') +
      '</worksheet>';
    return [head].concat(this.chunks, [tail]);
  };


  var SHEET_ABBR = [
    [/\bYear to Date\b/gi, 'YTD'], [/\bMonth to Date\b/gi, 'MTD'], [/\bRolling 52 Weeks\b/gi, 'R52'],
    [/\bvs\.(?=\s)/gi, 'vs'], [/\b1 year ago\b/gi, 'LY'], [/\b2 years ago\b/gi, '2 Yrs Ago'], [/\blast year\b/gi, 'LY'],
    [/\bDollars\b/gi, '$'], [/\bBusiness Units?\b/gi, 'BU'], [/\bParent Member Name\b/gi, 'Member'],
    [/\bProgram Name\b/gi, 'Program'], [/\bCategory Managers?\b/gi, 'Cat Mgr'], [/\bForecast\b/gi, 'Fcst'],
    [/\bPerformance\b/gi, 'Perf'], [/\bDiscontinued\b/gi, 'Disc'], [/\bInventory\b/gi, 'Inv'],
    [/\bDescription\b/gi, 'Desc'], [/\bNumber\b/gi, 'No'], [/\s+and\s+/gi, ' & '], [/\bCommercialization\b/gi, 'Comm'],
    [/\bSuppliers\b/gi, 'Suppl'], [/\bSupplier\b/gi, 'Suppl'], [/\bMembers\b/gi, 'Mbrs'], [/\bMember\b/gi, 'Mbr'],
    [/\bPercent(age)?\b/gi, '%'], [/\bTotal\b/gi, 'Tot'], [/\bAverage\b/gi, 'Avg'], [/\bQuantity\b/gi, 'Qty'],
    [/\s*\([^)]*\)/g, '']
  ];
  function fitSheetName(s, max) {
    max = max || 31;
    for (var i = 0; i < SHEET_ABBR.length && s.length > max; i++) s = s.replace(SHEET_ABBR[i][0], SHEET_ABBR[i][1]).replace(/\s+/g, ' ').trim();
    if (s.length <= max) return s;
    var cut = s.slice(0, max + 1), sp = cut.lastIndexOf(' ');
    cut = sp > 12 ? cut.slice(0, sp) : cut.slice(0, max);
    return cut.replace(/(\s+(by|of|vs|to|the|for|in|on|with|&|-|–|·))+$/i, '').replace(/[\s,;:\-–·&(]+$/, '').trim();
  }

  function cleanSheetName(name, used) {
    var base = oneLine(name).replace(/\bw\/\s*/gi, 'with ').replace(/\s*[\/\\]\s*/g, ' & ').replace(/[\[\]:*?]/g, ' ')
      .replace(/\s+/g, ' ').replace(/^'+|'+$/g, '').trim() || 'Sheet';
    base = fitSheetName(base);
    var n = base, k = 2;
    while (used.indexOf(n.toLowerCase()) !== -1) { var sfx = ' (' + k++ + ')'; n = fitSheetName(base, 31 - sfx.length) + sfx; }
    used.push(n.toLowerCase());
    return n;
  }

  function Book(spec) {
    this.spec = spec;
    this.styles = new StyleBook();
    this.strings = new StringTable();
    this.sheets = [];
    this.tables = [];
    this.drawings = [];
    this.charts = [];
    this.now = spec.now || new Date();
    var s = this.styles;
    this.st = {
      title: s.xf({ b: true, sz: 16, color: BRAND }),
      sub: s.xf({ sz: 10, color: MUTED }),
      note: s.xf({ sz: 10, i: true, color: MUTED }),
      head: s.xf({ b: true, color: 'FFFFFF', fill: NAVY, v: 'center', wrap: true, border: 'box', borderColor: NAVY }),
      headNum: s.xf({ b: true, color: 'FFFFFF', fill: NAVY, v: 'center', h: 'right', wrap: true, border: 'box', borderColor: NAVY }),
      block: s.xf({ b: true, sz: 12, color: NAVY }),
      label: s.xf({ b: true, color: NAVY, v: 'top' }),
      wrapTop: s.xf({ v: 'top', wrap: true }),
      plain: s.xf({ v: 'top' })
    };
  }

  Book.prototype.body = function (col, boxed, extra) {
    var o = { fmt: col.fmt || undefined, v: 'top' };
    if (col.type === 'date') o.h = 'center';
    if (col.wrap) o.wrap = true;
    if (boxed) o.border = 'bottom';
    var fill = (extra && hex(extra.fill)) || col.fill;
    var color = (extra && hex(extra.color)) || col.color;
    if (fill) o.fill = fill;
    if (color) o.color = color;
    if ((extra && extra.bold) || col.bold) o.b = true;
    return this.styles.xf(o);
  };

  Book.prototype.headStyle = function (col, right) {
    var o = { b: true, color: col.headColor || 'FFFFFF', fill: col.headFill || NAVY, v: 'center', wrap: true, border: 'box', borderColor: col.headFill || NAVY };
    if (right) o.h = 'right';
    return this.styles.xf(o);
  };

  Book.prototype.filterText = function () {
    var f = this.spec.filters || [];
    if (!f.length) return 'Filters: none (all rows)';
    var s = 'Filters: ' + f.map(function (x) { return x.label + ' = ' + x.value; }).join('  ·  ');
    return s.length > 400 ? s.slice(0, 380) + '…  (full list on the About sheet)' : s;
  };

  Book.prototype.header = function (w, heading, rowsText, own) {
    w.cell(0, 0, heading, this.st.title);
    w.height(0, 24);
    w.cell(0, 1, 'Exported ' + stamp(this.now) + (rowsText ? '  ·  ' + rowsText : ''), this.st.sub);
    w.cell(0, 2, this.filterText(), this.st.sub);
    var r = 3;
    (this.spec.notes || []).concat(own || []).forEach(function (n) { w.cell(0, r++, n, this.st.note); }, this);
    return r + 1;
  };

  Book.prototype.addDataSheet = function (sh, index) {
    var name = sh.name;
    var rows = sh.rows || [];
    var cols = prepColumns(sh.columns, rows);
    var w = new SheetWriter(this, name);
    var dropped = 0;
    var headRow = this.header(w, sh.title || this.spec.title, rows.length.toLocaleString('en-US') + ' row' + (rows.length === 1 ? '' : 's'), sh.notes);
    if (headRow + 1 + rows.length > MAX_ROWS) { dropped = rows.length - (MAX_ROWS - headRow - 1); rows = rows.slice(0, MAX_ROWS - headRow - 1); }
    if (dropped) w.cell(0, headRow - 1, 'Only the first ' + rows.length.toLocaleString('en-US') + ' rows fit in Excel; ' + dropped.toLocaleString('en-US') + ' more were left out. Use CSV or narrow the filters.', this.styles.xf({ b: true, color: BRAND }));

    var seen = {};
    cols.forEach(function (c) {
      var n = c.label, k = 2;
      while (seen[n.toLowerCase()]) n = c.label + ' (' + k++ + ')';
      seen[n.toLowerCase()] = true;
      c.name = n;
    });

    var sample = Math.min(rows.length, 3000);
    var headLines = 1;
    cols.forEach(function (c, ci) {
      var longest = 0;
      for (var r = 0; r < sample; r++) longest = Math.max(longest, shownLength(c, rows[r][ci]));
      var words = c.name.split(' ').reduce(function (m, x) { return Math.max(m, x.length); }, 0);
      var width = c.width || Math.min(60, Math.max(9, longest + 3, Math.min(c.name.length, 20) * 1.15 + 5, words * 1.15 + 5));
      if (c.type === 'text' && longest + 3 > width) { c.wrap = true; c.wrapAt = Math.max(8, Math.floor(width - 2)); }
      headLines = Math.max(headLines, Math.min(4, Math.ceil(c.name.length * 1.15 / Math.max(1, width - 5) - 0.05)));
      w.width(ci, width);
    }, this);

    var st = this.st;
    cols.forEach(function (c, ci) { w.cell(ci, headRow, c.name, this.headStyle(c)); }, this);
    w.height(headRow, Math.max(22, headLines * 15 + 7));

    var self = this;
    var filled = {};
    var styles = cols.map(function (c) {
      var id = this.body(c, false);
      if (c.fill) filled[id] = true;
      return id;
    }, this);
    var cellStyles = cols.map(function () { return {}; });
    function styleFor(ci, v, vals) {
      var c = cols[ci];
      var x = c.style ? c.style(v, vals) : null;
      if (!x) return styles[ci];
      var key = (x.fill || '') + '|' + (x.color || '') + '|' + (x.bold ? 1 : 0);
      var cache = cellStyles[ci];
      if (cache[key] === undefined) {
        cache[key] = self.body(c, false, x);
        if (c.fill || hex(x.fill)) filled[cache[key]] = true;
      }
      return cache[key];
    }
    var nCols = cols.length;
    var wrapCols = cols.filter(function (c) { return c.wrap; }).length;
    for (var r = 0; r < rows.length; r++) {
      var vals = rows[r] || [];
      var rr = headRow + 1 + r;
      var lines = 1;
      for (var ci = 0; ci < nCols; ci++) {
        var cv = cellValue(cols[ci], vals[ci]);
        var s = styleFor(ci, vals[ci], vals);
        if (cv || filled[s]) w.cell(ci, rr, cv, s);
        if (wrapCols && cols[ci].wrap && cv && cv.t === 's') lines = Math.max(lines, Math.min(6, Math.ceil(cv.v.length / cols[ci].wrapAt)));
      }
      if (lines > 1) w.height(rr, lines * 15);
      if (r % 2000 === 1999) w.flush();
    }
    var lastRow = headRow + Math.max(1, rows.length);
    if (!rows.length) w.cell(0, headRow + 1, null, styles[0]);

    var tableId = this.tables.length + 1;
    var tableRef = 'A' + (headRow + 1) + ':' + ref(nCols - 1, lastRow);
    var tname = 'Report' + tableId;
    this.tables.push({
      xml: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
        '<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="' + tableId + '" name="' + tname + '" displayName="' + tname +
        '" ref="' + tableRef + '" totalsRowShown="0"><autoFilter ref="' + tableRef + '"/>' +
        '<tableColumns count="' + nCols + '">' + cols.map(function (c, i) {
          return '<tableColumn id="' + (i + 1) + '" name="' + xml(c.name) + '"/>';
        }).join('') + '</tableColumns>' +
        '<tableStyleInfo name="' + TABLE_STYLE + '" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>'
    });

    var sheet = { name: name, rels: [{ type: 'table', target: '../tables/table' + tableId + '.xml' }] };
    sheet.printTitles = sheetRef(name) + '!$' + (headRow + 1) + ':$' + (headRow + 1);
    sheet.chunks = w.toChunks({
      freezeRow: headRow + 1, tabSelected: index === 0, footer: this.spec.title, gridLines: false,
      ignoreRange: 'A' + (headRow + 2) + ':' + ref(nCols - 1, lastRow), tableRids: ['rId1']
    });
    this.sheets.push(sheet);
    return { rows: rows.length, dropped: dropped };
  };

  function uniqueNames(labels) {
    var seen = {};
    return labels.map(function (l) {
      var n = l, k = 2;
      while (seen[n.toLowerCase()]) n = l + ' (' + k++ + ')';
      seen[n.toLowerCase()] = true;
      return n;
    });
  }
  function fitColumn(name, longest) {
    var words = name.split(' ').reduce(function (m, x) { return Math.max(m, x.length); }, 0);
    var width = Math.min(60, Math.max(12, longest + 3, Math.min(name.length, 20) * 1.15 + 5, words * 1.15 + 5));
    return { width: width, lines: Math.min(4, Math.max(1, Math.ceil(name.length * 1.15 / Math.max(1, width - 5) - 0.05))) };
  }
  Book.prototype.blockTable = function (headR, names, nRows) {
    var id = this.tables.length + 1, tname = 'Report' + id;
    var tref = 'A' + (headR + 1) + ':' + ref(names.length - 1, headR + Math.max(1, nRows));
    this.tables.push({
      xml: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
        '<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="' + id + '" name="' + tname + '" displayName="' + tname +
        '" ref="' + tref + '" totalsRowShown="0"><autoFilter ref="' + tref + '"/><tableColumns count="' + names.length + '">' +
        names.map(function (n, i) { return '<tableColumn id="' + (i + 1) + '" name="' + xml(n) + '"/>'; }).join('') + '</tableColumns>' +
        '<tableStyleInfo name="' + TABLE_STYLE + '" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>'
    });
    return id;
  };

  Book.prototype.addSummarySheet = function (sh, index) {
    var w = new SheetWriter(this, sh.name);
    var st = this.st;
    var r = this.header(w, sh.title || this.spec.title + ' · ' + sh.name, '', sh.notes);
    var anchors = [];
    var tableIds = [];
    var self = this;
    w.width(0, 14);

    (sh.blocks || []).forEach(function (b) {
      w.cell(0, r, b.title || '', st.block);
      w.height(r, 20);
      r++;
      if (b.chart) {
        var fmtType = b.format || 'num';
        var catCol = { label: b.categoryLabel || 'Category', type: 'text' };
        var serCols = b.series.map(function (s) { return { label: s.name, type: fmtType, decimals: b.decimals }; });
        var prepped = prepColumns([catCol].concat(serCols), b.categories.map(function (cat, i) {
          return [cat].concat(b.series.map(function (s) { return s.values[i]; }));
        }));
        var headR = r;
        var cNames = uniqueNames(prepped.map(function (c) { return c.label; }));
        var cLines = 1;
        cNames.forEach(function (n, ci) {
          var longest = 0;
          b.categories.forEach(function (cat, i) {
            longest = Math.max(longest, ci === 0 ? String(cat).length : shownLength(prepped[ci], b.series[ci - 1].values[i]));
          });
          var fit = fitColumn(n, longest);
          w.cell(ci, headR, n, ci === 0 ? st.head : st.headNum);
          w.width(ci, fit.width);
          cLines = Math.max(cLines, fit.lines);
        });
        w.height(headR, Math.max(22, cLines * 15 + 7));
        var catStyle = self.styles.xf({ border: 'bottom', v: 'top' });
        var numStyles = prepped.map(function (c) { return self.body(c, true); });
        b.categories.forEach(function (cat, i) {
          w.cell(0, headR + 1 + i, String(cat), catStyle);
          b.series.forEach(function (s, si) {
            var cv = cellValue(prepped[si + 1], s.values[i]);
            w.cell(si + 1, headR + 1 + i, cv, numStyles[si + 1]);
          });
        });
        if (!b.categories.length) w.cell(0, headR + 1, null, catStyle);
        tableIds.push(self.blockTable(headR, cNames, b.categories.length));
        var chartCol = b.series.length + 2;
        var chartRows = 18;
        anchors.push({ col: chartCol, row: headR - 1, cx: b.width || 620, cy: b.height || 340,
          chart: self.chartXml(b, sh.name, headR, prepped[1] ? prepped[1].fmt : null) });
        r = headR + Math.max(chartRows, b.categories.length + 2) + 1;
      } else {
        var cols = prepColumns(b.columns, b.rows);
        var bNames = uniqueNames(cols.map(function (c) { return c.label; }));
        var bLines = 1;
        cols.forEach(function (c, ci) {
          var longest = b.rows.reduce(function (m, row) { return Math.max(m, shownLength(c, row[ci])); }, 0);
          var fit = fitColumn(bNames[ci], longest);
          if (c.type === 'text' && longest + 3 > fit.width) { c.wrap = true; c.wrapAt = Math.max(8, Math.floor(fit.width - 2)); }
          w.cell(ci, r, bNames[ci], c.type === 'text' || c.type === 'date' ? st.head : st.headNum);
          w.width(ci, fit.width);
          bLines = Math.max(bLines, fit.lines);
        });
        w.height(r, Math.max(22, bLines * 15 + 7));
        var bodyStyles = cols.map(function (c) { return self.body(c, true); });
        b.rows.forEach(function (row, ri) {
          var lines = 1;
          cols.forEach(function (c, ci) {
            var cv = cellValue(c, row[ci]);
            w.cell(ci, r + 1 + ri, cv, bodyStyles[ci]);
            if (c.wrap && cv && cv.t === 's') lines = Math.max(lines, Math.min(6, Math.ceil(cv.v.length / c.wrapAt)));
          });
          if (lines > 1) w.height(r + 1 + ri, lines * 15);
        });
        if (!b.rows.length) w.cell(0, r + 1, null, bodyStyles[0]);
        tableIds.push(self.blockTable(r, bNames, b.rows.length));
        r += Math.max(1, b.rows.length) + 3;
      }
    });

    var sheet = { name: sh.name, rels: [] };
    var tableRids = tableIds.map(function (id) {
      sheet.rels.push({ type: 'table', target: '../tables/table' + id + '.xml' });
      return 'rId' + sheet.rels.length;
    });
    var drawingRid = null;
    if (anchors.length) {
      drawingRid = 'rId' + (sheet.rels.length + 1);
      var d = this.drawings.length + 1;
      sheet.rels.push({ type: 'drawing', target: '../drawings/drawing' + d + '.xml' });
      var drawRels = [];
      var parts = anchors.map(function (a, i) {
        var chartId = self.charts.length + 1;
        self.charts.push({ xml: a.chart });
        drawRels.push({ type: 'chart', target: '../charts/chart' + chartId + '.xml' });
        return '<xdr:oneCellAnchor><xdr:from><xdr:col>' + a.col + '</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>' + a.row +
          '</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:ext cx="' + a.cx * 9525 + '" cy="' + a.cy * 9525 + '"/>' +
          '<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="' + (i + 2) + '" name="Chart ' + (i + 1) + '"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>' +
          '<xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart">' +
          '<c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" r:id="rId' + (i + 1) + '"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:oneCellAnchor>';
      });
      this.drawings.push({
        xml: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" ' +
          'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' + parts.join('') + '</xdr:wsDr>',
        rels: drawRels
      });
    }
    sheet.chunks = w.toChunks({ gridLines: false, tabSelected: index === 0, footer: this.spec.title, drawingRid: drawingRid, tableRids: tableRids, tabColor: BRAND });
    this.sheets.push(sheet);
  };


  function rich(text, sz, color, bold) {
    return '<c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="' + sz + '"' + (bold ? ' b="1"' : ' b="0"') + '><a:solidFill><a:srgbClr val="' + color +
      '"/></a:solidFill></a:defRPr></a:pPr><a:r><a:rPr lang="en-US" sz="' + sz + '"' + (bold ? ' b="1"' : ' b="0"') + '><a:solidFill><a:srgbClr val="' + color +
      '"/></a:solidFill></a:rPr><a:t>' + xml(text) + '</a:t></a:r></a:p></c:rich>';
  }

  function txPr(sz, color) {
    return '<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="' + sz + '"><a:solidFill><a:srgbClr val="' + color +
      '"/></a:solidFill></a:defRPr></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr>';
  }

  Book.prototype.chartXml = function (b, sheetName, headR, fmt) {
    var type = b.chart === 'line' ? 'line' : 'bar';
    var dir = b.chart === 'bar' ? 'bar' : 'col';
    var n = b.categories.length;
    var sref = sheetRef(sheetName);
    var catF = sref + '!' + absRef(0, headR + 1) + ':' + absRef(0, headR + n);
    var catCache = '<c:strCache><c:ptCount val="' + n + '"/>' + b.categories.map(function (c, i) {
      return '<c:pt idx="' + i + '"><c:v>' + xml(c) + '</c:v></c:pt>';
    }).join('') + '</c:strCache>';
    var fmtCode = fmt || 'General';
    var oneSeries = b.series.length === 1;
    var labels = b.labels !== undefined ? b.labels : (type === 'bar' && oneSeries && n <= 14);

    var sers = b.series.map(function (s, si) {
      var color = s.color || CHART_COLORS[((b.colorOffset || 0) + si) % CHART_COLORS.length];
      var valF = sref + '!' + absRef(si + 1, headR + 1) + ':' + absRef(si + 1, headR + n);
      var pts = s.values.map(function (v, i) { var x = toNumber(v); return x === null ? '' : '<c:pt idx="' + i + '"><c:v>' + x + '</c:v></c:pt>'; }).join('');
      var look = type === 'line'
        ? '<c:spPr><a:ln w="28575" cap="rnd"><a:solidFill><a:srgbClr val="' + color + '"/></a:solidFill><a:round/></a:ln></c:spPr>' +
          '<c:marker><c:symbol val="circle"/><c:size val="6"/><c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill>' +
          '<a:ln w="19050"><a:solidFill><a:srgbClr val="' + color + '"/></a:solidFill></a:ln></c:spPr></c:marker>'
        : '<c:spPr><a:solidFill><a:srgbClr val="' + color + '"/></a:solidFill></c:spPr><c:invertIfNegative val="0"/>';
      var dl = labels
        ? '<c:dLbls><c:numFmt formatCode="' + xml(fmtCode) + '" sourceLinked="0"/><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>' + txPr(800, '334155') +
          '<c:dLblPos val="' + (type === 'line' ? 't' : 'outEnd') + '"/><c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/>' +
          '<c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>'
        : '';
      return '<c:ser><c:idx val="' + si + '"/><c:order val="' + si + '"/>' +
        '<c:tx><c:strRef><c:f>' + sref + '!' + absRef(si + 1, headR) + '</c:f><c:strCache><c:ptCount val="1"/><c:pt idx="0"><c:v>' + xml(s.name) + '</c:v></c:pt></c:strCache></c:strRef></c:tx>' +
        look + dl +
        '<c:cat><c:strRef><c:f>' + catF + '</c:f>' + catCache + '</c:strRef></c:cat>' +
        '<c:val><c:numRef><c:f>' + valF + '</c:f><c:numCache><c:formatCode>' + xml(fmtCode) + '</c:formatCode><c:ptCount val="' + n + '"/>' + pts + '</c:numCache></c:numRef></c:val>' +
        (type === 'line' ? '<c:smooth val="0"/>' : '') + '</c:ser>';
    }).join('');

    var plot = type === 'line'
      ? '<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>' + sers + '<c:marker val="1"/><c:axId val="5001"/><c:axId val="5002"/></c:lineChart>'
      : '<c:barChart><c:barDir val="' + dir + '"/><c:grouping val="clustered"/><c:varyColors val="0"/>' + sers +
        '<c:gapWidth val="' + (oneSeries ? 55 : 80) + '"/>' + (oneSeries ? '' : '<c:overlap val="-10"/>') + '<c:axId val="5001"/><c:axId val="5002"/></c:barChart>';
    var horiz = dir === 'bar' && type === 'bar';
    var axisLine = '<c:spPr><a:ln w="9525"><a:solidFill><a:srgbClr val="CBD5E1"/></a:solidFill></a:ln></c:spPr>';
    var catAx = '<c:catAx><c:axId val="5001"/><c:scaling><c:orientation val="' + (horiz ? 'maxMin' : 'minMax') + '"/></c:scaling><c:delete val="0"/>' +
      '<c:axPos val="' + (horiz ? 'l' : 'b') + '"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/>' +
      '<c:tickLblPos val="low"/>' + axisLine + txPr(900, MUTED) +
      '<c:crossAx val="5002"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>';
    var valAx = '<c:valAx><c:axId val="5002"/><c:scaling><c:orientation val="minMax"/>' +
      (b.min !== undefined ? '<c:min val="' + b.min + '"/>' : '') + (b.max !== undefined ? '<c:max val="' + b.max + '"/>' : '') + '</c:scaling><c:delete val="0"/>' +
      '<c:axPos val="' + (horiz ? 'b' : 'l') + '"/><c:majorGridlines><c:spPr><a:ln w="6350"><a:solidFill><a:srgbClr val="' + BORDER + '"/></a:solidFill></a:ln></c:spPr></c:majorGridlines>' +
      '<c:numFmt formatCode="' + xml(fmtCode.replace(/\.0+(?=%|;|$)/g, '')) + '" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/>' +
      '<c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr>' + txPr(900, MUTED) +
      '<c:crossAx val="5001"/>' + (horiz ? '<c:crosses val="max"/>' : '<c:crosses val="autoZero"/>') + '<c:crossBetween val="between"/></c:valAx>';

    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><c:roundedCorners val="0"/>' +
      '<c:chart><c:title><c:tx>' + rich(b.chartTitle || b.title || '', 1300, NAVY, true) + '</c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/>' +
      '<c:plotArea><c:layout/>' + plot + catAx + valAx + '<c:spPr><a:noFill/></c:spPr></c:plotArea>' +
      (oneSeries ? '' : '<c:legend><c:legendPos val="b"/><c:overlay val="0"/>' + txPr(900, '334155') + '</c:legend>') +
      '<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart>' +
      '<c:spPr><a:solidFill><a:srgbClr val="FFFFFF"/></a:solidFill><a:ln w="9525"><a:solidFill><a:srgbClr val="' + BORDER + '"/></a:solidFill></a:ln></c:spPr>' +
      txPr(1000, INK) +
      '</c:chartSpace>';
  };


  Book.prototype.addAboutSheet = function (counts) {
    var w = new SheetWriter(this, 'About');
    var st = this.st;
    w.width(0, 22);
    w.width(1, 90);
    w.cell(0, 0, this.spec.title, st.title);
    w.height(0, 24);
    w.cell(0, 1, 'About this export', st.sub);
    var r = 3;
    var line = function (label, value) { w.cell(0, r, label, st.label); w.cell(1, r, value, st.wrapTop); r++; };
    line('Report', this.spec.title);
    line('Exported', stamp(this.now));
    counts.forEach(function (c) {
      line(c.name, c.rows.toLocaleString('en-US') + ' row' + (c.rows === 1 ? '' : 's') + (c.dropped ? ' (' + c.dropped.toLocaleString('en-US') + ' more did not fit)' : ''));
    });
    r++;
    w.cell(0, r, 'Filters', st.block); w.height(r, 20); r++;
    var f = this.spec.filters || [];
    if (!f.length) line('', 'None: every row the report shows is included.');
    f.forEach(function (x) {
      var v = String(x.value);
      line(x.label, v);
      var lines = Math.min(15, Math.ceil(v.length / 95));
      if (lines > 1) w.height(r - 1, lines * 15);
    });
    if ((this.spec.notes || []).length) {
      r++;
      w.cell(0, r, 'Notes', st.block); w.height(r, 20); r++;
      this.spec.notes.forEach(function (n) { line('', n); });
    }
    r++;
    w.cell(0, r, 'Filtering in Excel', st.block); w.height(r, 20); r++;
    line('Filter or sort', 'Click the ▼ button on any column header. Tick the values to show, type in Search to find one, or use Text / Number / Date Filters.');
    line('Clear', 'Data tab > Clear (or the ▼ button > Clear Filter) shows every row again.');
    line('Totals', 'Select cells in a number column: the sum, average and count of the selected cells show in the status bar at the bottom of Excel.');
    var sheet = { name: 'About', rels: [] };
    sheet.chunks = w.toChunks({ gridLines: false, footer: this.spec.title, landscape: false, tabColor: MUTED });
    this.sheets.push(sheet);
  };


  function relsXml(rels) {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      rels.map(function (r, i) {
        return '<Relationship Id="rId' + (i + 1) + '" Type="' + (r.full || 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/' + r.type) +
          '" Target="' + r.target + '"/>';
      }).join('') + '</Relationships>';
  }

  Book.prototype.files = function () {
    var files = [];
    var add = function (name, content) { files.push({ name: name, chunks: Array.isArray(content) ? content : [content] }); };
    var sheets = this.sheets;
    var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') +
      this.tables.map(function (t, i) { return '<Override PartName="/xl/tables/table' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml"/>'; }).join('') +
      this.drawings.map(function (t, i) { return '<Override PartName="/xl/drawings/drawing' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>'; }).join('') +
      this.charts.map(function (t, i) { return '<Override PartName="/xl/charts/chart' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>'; }).join('') +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>' +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
      '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>';
    add('[Content_Types].xml', ct);
    add('_rels/.rels', relsXml([
      { type: 'officeDocument', target: 'xl/workbook.xml' },
      { full: 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', target: 'docProps/core.xml' },
      { type: 'extended-properties', target: 'docProps/app.xml' }
    ]));
    add('docProps/core.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" ' +
      'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
      '<dc:title>' + xml(this.spec.title) + '</dc:title><dc:creator>ABC Replenishment</dc:creator>' +
      '<dcterms:created xsi:type="dcterms:W3CDTF">' + isoNoMs(this.now) + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + isoNoMs(this.now) + '</dcterms:modified></cp:coreProperties>');
    add('docProps/app.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">' +
      '<Application>Microsoft Excel</Application><Company>ABC Distributing</Company></Properties>');
    var names = sheets.map(function (s, i) {
      return s.printTitles ? '<definedName name="_xlnm.Print_Titles" localSheetId="' + i + '">' + xml(s.printTitles) + '</definedName>' : '';
    }).join('');
    add('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>' +
      sheets.map(function (s, i) { return '<sheet name="' + xml(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets>' +
      (names ? '<definedNames>' + names + '</definedNames>' : '') + '<calcPr calcId="191029"/></workbook>');
    add('xl/_rels/workbook.xml.rels', relsXml(sheets.map(function (s, i) { return { type: 'worksheet', target: 'worksheets/sheet' + (i + 1) + '.xml' }; })
      .concat([{ type: 'styles', target: 'styles.xml' }, { type: 'sharedStrings', target: 'sharedStrings.xml' }])));
    sheets.forEach(function (s, i) {
      add('xl/worksheets/sheet' + (i + 1) + '.xml', s.chunks);
      if (s.rels.length) add('xl/worksheets/_rels/sheet' + (i + 1) + '.xml.rels', relsXml(s.rels));
    });
    this.tables.forEach(function (t, i) { add('xl/tables/table' + (i + 1) + '.xml', t.xml); });
    this.drawings.forEach(function (d, i) {
      add('xl/drawings/drawing' + (i + 1) + '.xml', d.xml);
      add('xl/drawings/_rels/drawing' + (i + 1) + '.xml.rels', relsXml(d.rels));
    });
    this.charts.forEach(function (c, i) { add('xl/charts/chart' + (i + 1) + '.xml', c.xml); });
    add('xl/styles.xml', this.styles.toXml());
    add('xl/sharedStrings.xml', this.strings.toChunks());
    return files;
  };


  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(crc, bytes) {
    crc = crc ^ -1;
    for (var i = 0; i < bytes.length; i++) crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ bytes[i]) & 0xFF];
    return (crc ^ -1) >>> 0;
  }

  function canDeflate() {
    try { return typeof CompressionStream === 'function' && !!new CompressionStream('deflate-raw'); } catch (e) { return false; }
  }

  function deflate(parts) {
    var cs = new CompressionStream('deflate-raw');
    var writer = cs.writable.getWriter();
    var done = (function () {
      var p = Promise.resolve();
      parts.forEach(function (b) { p = p.then(function () { return writer.write(b); }); });
      return p.then(function () { return writer.close(); });
    })();
    var out = new Response(cs.readable).arrayBuffer();
    return Promise.all([out, done]).then(function (r) { return new Uint8Array(r[0]); });
  }

  function u16(v) { return [v & 0xFF, (v >>> 8) & 0xFF]; }
  function u32(v) { return [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF]; }

  function zip(files, now) {
    var enc = new TextEncoder();
    var useDeflate = canDeflate();
    var dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    var dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    var out = [], central = [], offset = 0;
    var seq = Promise.resolve();
    files.forEach(function (f) {
      seq = seq.then(function () {
        var parts = f.chunks.map(function (s) { return enc.encode(s); });
        f.chunks = null;
        var crc = 0, size = 0;
        parts.forEach(function (p) { crc = crc32(crc, p); size += p.length; });
        return (useDeflate ? deflate(parts) : Promise.resolve(null)).then(function (packed) {
          var name = enc.encode(f.name);
          var method = packed ? 8 : 0;
          var csize = packed ? packed.length : size;
          var common = [].concat(u16(20), u16(0x0800), u16(method), u16(dosTime), u16(dosDate), u32(crc), u32(csize), u32(size), u16(name.length), u16(0));
          var local = new Uint8Array([].concat(u32(0x04034b50), common));
          out.push(local, name);
          if (packed) out.push(packed); else parts.forEach(function (p) { out.push(p); });
          central.push(new Uint8Array([].concat(u32(0x02014b50), u16(20), common, u16(0), u16(0), u16(0), u32(0), u32(offset))), name);
          offset += local.length + name.length + csize;
        });
      });
    });
    return seq.then(function () {
      var cdSize = central.reduce(function (s, p) { return s + p.length; }, 0);
      var end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cdSize), u32(offset), u16(0)));
      return new Blob(out.concat(central, [end]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    });
  }


  function build(spec) {
    var book = new Book(spec);
    var used = [];
    var counts = [];
    (spec.sheets || []).forEach(function (sh, i) {
      sh = Object.assign({}, sh, { name: cleanSheetName(sh.name || (sh.blocks ? 'Summary' : 'Data'), used) });
      if (sh.blocks) book.addSummarySheet(sh, i);
      else {
        var res = book.addDataSheet(sh, i);
        counts.push({ name: sh.name, rows: res.rows, dropped: res.dropped });
      }
    });
    used.push('about');
    book.addAboutSheet(counts);
    return zip(book.files(), book.now);
  }

  function save(blob, fileName, ext) {
    ext = ext || 'xlsx';
    var name = String(fileName || 'export').replace(/[\\\/:*?"<>|]+/g, '-').replace(new RegExp('\\.' + ext + '$', 'i'), '') + '.' + ext;
    if (window.navigator && window.navigator.msSaveOrOpenBlob) { window.navigator.msSaveOrOpenBlob(blob, name); return; }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 20000);
  }

  function pageFilters(selected, root) {
    var out = [];
    var els = (root || document).querySelectorAll('.filter[data-filter]');
    Array.prototype.forEach.call(els, function (el) {
      var id = el.getAttribute('data-filter');
      var labelEl = el.querySelector('.filter-label');
      var label = labelEl ? oneLine(labelEl.textContent) : id;
      var shownEl = el.querySelector('.filter-toggle .value') || el.querySelector('.filter-toggle');
      var shown = shownEl ? oneLine(shownEl.textContent.replace(/▾/g, '')) : '';
      var sel = selected && selected[id];
      var picked = sel && typeof sel === 'object' ? Object.keys(sel).filter(function (k) { return sel[k]; }) : [];
      var value = picked.length ? picked.join(', ') : shown;
      if (!value || /^all\b/i.test(value) || /^any\b/i.test(value)) return;
      out.push({ label: label, value: value });
    });
    return out;
  }

  function pickedFormat(root) {
    var x = (root || document).querySelector('input[name="ep-format"]:checked');
    return x ? x.value : 'xlsx';
  }

  function restoreFormat(root) {
    var v = null;
    try { v = window.localStorage.getItem(FORMAT_KEY); } catch (e) {  }
    var x = (root || document).querySelector('input[name="ep-format"][value="' + (v === 'csv' ? 'csv' : 'xlsx') + '"]');
    if (x) x.checked = true;
  }

  function rememberFormat(root) {
    try { window.localStorage.setItem(FORMAT_KEY, pickedFormat(root)); } catch (e) {  }
  }

  function wireFormat(box) {
    if (!box || box.__abcFormat) return;
    box.__abcFormat = true;
    restoreFormat(box);
    box.addEventListener('change', function (e) { if (e.target && e.target.name === 'ep-format') rememberFormat(box); });
    if (window.MutationObserver) new MutationObserver(function () { if (!box.hidden) restoreFormat(box); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
  }

  function wireAll() {
    Array.prototype.forEach.call(document.querySelectorAll('.ep-backdrop'), wireFormat);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireAll); else wireAll();

  window.AbcExcel = {
    download: function (spec) {
      return new Promise(function (res) { setTimeout(res, 0); })
        .then(function () { return build(spec); })
        .then(function (blob) { save(blob, spec.fileName || spec.title); return blob; });
    },
    build: build,
    zip: zip,
    save: save,
    pageFilters: pageFilters,
    pickedFormat: pickedFormat,
    toSerial: toSerial
  };
})();
