(function () {
  var FORMAT_KEY = "posreports.exportFormat";
  var COLS_KEY = "posreports.exportCols.";
  var EXCEL_MAX_ROWS = 1048576;
  var pending = null;
  var releasing = false;
  var peekLines = null;

  var CSS = [
    ".xp{position:relative;display:flex;flex-direction:column}",
    ".xp>.hdr-btn{width:100%}",
    'html[data-view="phone"] .xp{flex:1;min-width:0;position:static}',
    'html[data-view="phone"] .titlebar__actions{position:relative}',
    'html[data-view="phone"] .xp-panel{left:0;right:0;width:auto;max-width:none}',
    ".hdr-btn .xp-chev{width:14px;height:14px;margin-left:2px;stroke-width:2.5}",
    ".xp.is-open .xp-chev{transform:rotate(180deg)}",
    ".xp-panel{position:absolute;top:calc(100% + 6px);right:0;z-index:80;width:540px;max-width:calc(100vw - 24px);border:1px solid #dfe5ef;border-radius:14px;background:#fff;color:#0b1f3f;box-shadow:0 18px 40px -16px rgba(11,31,63,.45),0 4px 10px -4px rgba(11,31,63,.15);text-align:left;font-size:13px;line-height:1.4}",
    ".xp-panel[hidden]{display:none}",
    ".xp-sec{padding:12px 14px;border-bottom:1px solid #dfe5ef}",
    ".xp-sec__head{display:flex;align-items:center;gap:8px;margin-bottom:8px}",
    ".xp-sec__title{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#5a6b85}",
    ".xp-count{font-size:12px;color:#5a6b85}",
    ".xp-links{margin-left:auto;display:flex;gap:4px}",
    ".xp-link{padding:2px 8px;border:1px solid #dfe5ef;border-radius:999px;background:#fff;color:#12305e;font:inherit;font-size:12px;font-weight:600;cursor:pointer}",
    ".xp-link:hover{border-color:#12305e}",
    ".xp-cols{display:grid;grid-template-columns:1fr 1fr;column-gap:8px;max-height:220px;overflow-y:auto;margin:0 -6px;padding:0 6px}",
    'html[data-view="phone"] .xp-cols{grid-template-columns:1fr}',
    ".xp-col{display:flex;align-items:center;gap:9px;padding:5px 6px;border-radius:6px;cursor:pointer}",
    ".xp-col:hover{background:#f2f5fa}",
    ".xp-col input{width:16px;height:16px;margin:0;accent-color:#0b1f3f;flex:none;cursor:pointer}",
    ".xp-col span{min-width:0;overflow-wrap:anywhere}",
    ".xp-note{background:#f2f5fa}",
    ".xp-note__title{display:flex;align-items:center;gap:7px;margin:0 0 4px;font-size:13.5px;font-weight:700}",
    ".xp-note__title svg{width:16px;height:16px;fill:none;stroke:#c13420;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}",
    ".xp-note p{margin:0;color:#3b4b66}",
    ".xp-filters{margin:8px 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:4px}",
    ".xp-filters li{padding:6px 9px;border:1px solid #dfe5ef;border-radius:8px;background:#fff;overflow-wrap:anywhere}",
    ".xp-filters b{font-weight:700;margin-right:4px}",
    ".xp-note .xp-hint{margin-top:6px;font-size:12px;color:#5a6b85}",
    ".xp-formats{display:grid;grid-template-columns:1fr 1fr;gap:8px}",
    ".xp-fmt{display:flex;align-items:center;gap:9px;padding:8px 10px;border:1px solid #dfe5ef;border-radius:10px;background:#fff;color:inherit;font:inherit;text-align:left;cursor:pointer}",
    ".xp-fmt:hover{border-color:#12305e}",
    '.xp-fmt[aria-checked="true"]{border-color:#0b1f3f;box-shadow:0 0 0 2px rgba(11,31,63,.18)}',
    ".xp-fmt__icon{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:7px;font-size:9.5px;font-weight:800;color:#fff}",
    ".xp-fmt__icon.is-csv{background:#1b4280}",
    ".xp-fmt__icon.is-xlsx{background:#1d7a46}",
    ".xp-fmt b{display:block;font-size:13px}",
    ".xp-fmt small{display:block;font-size:11.5px;color:#5a6b85}",
    ".xp-foot{display:flex;gap:8px;padding:12px 14px}",
    ".xp-btn{flex:1;height:38px;border:1px solid #dfe5ef;border-radius:10px;background:#fff;color:#0b1f3f;font:inherit;font-weight:700;cursor:pointer}",
    ".xp-btn--go{flex:2;border-color:#0b1f3f;background:#0b1f3f;color:#fff}",
    ".xp-btn--go:hover:not(:disabled){border-color:#c13420;background:#c13420}",
    ".xp-btn:disabled{opacity:.45;cursor:default}"
  ].join("");

  var CHEVRON = '<svg class="xp-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>';
  var FUNNEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4-2v-4L3 5z" /></svg>';

  function escapeText(v) {
    return String(v).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function readStore(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function writeStore(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
    }
  }

  function lastFormat() {
    return readStore(FORMAT_KEY) === "xlsx" ? "xlsx" : "csv";
  }

  function colsKey() {
    return COLS_KEY + (document.title || location.pathname);
  }

  function leftOutColumns() {
    try {
      var list = JSON.parse(readStore(colsKey()) || "[]");
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }


  function valuesText(values) {
    var shown = values.slice(0, 3).map(String).join(", ");
    return values.length > 3 ? shown + " + " + (values.length - 3) + " more" : shown;
  }

  function textOf(el) {
    return el ? el.textContent.replace(/\s+/g, " ").trim() : "";
  }

  function activeFilters() {
    var out = [];
    var w = window;
    var period = document.querySelector(".filterbar .dd--period");
    if (period) {
      var ptext = "";
      try {
        if (typeof w.periodSummary === "function") ptext = w.periodSummary().text;
      } catch (e) {
      }
      out.push({ label: textOf(period.querySelector(".dd__label")) || "POS Period", value: ptext || textOf(period.querySelector(".dd__value")) });
    }
    var st = w.state;
    if (Array.isArray(w.FILTERS) && st && st.selected) {
      w.FILTERS.forEach(function (f) {
        var sel = st.selected[f.key] || [];
        if (typeof w.optionLabel === "function") sel = sel.map(function (v) { return w.optionLabel(f, v); });
        if (sel.length && !(st.problem && st.problem[f.key])) out.push({ label: f.label, value: valuesText(sel) });
      });
    } else {
      Array.prototype.forEach.call(document.querySelectorAll(".filterbar .dd.is-active:not(.dd--period)"), function (dd) {
        out.push({ label: textOf(dd.querySelector(".dd__label")), value: textOf(dd.querySelector(".dd__value")) });
      });
    }
    Array.prototype.forEach.call(document.querySelectorAll('.filterbar .measure[role="radiogroup"]'), function (g) {
      var on = g.querySelector('[aria-checked="true"]');
      if (!on) return;
      var labelEl = g.getAttribute("aria-labelledby") && document.getElementById(g.getAttribute("aria-labelledby"));
      var value = textOf(on);
      out.push({ label: textOf(labelEl) || g.getAttribute("aria-label") || "Showing", value: value === "$" ? "Dollars ($)" : value });
    });
    if (typeof w.posExportFilters === "function") {
      try {
        out = out.concat(w.posExportFilters() || []);
      } catch (e) {
      }
    }
    return out.filter(function (f) {
      return f && f.label && f.value;
    });
  }


  var btn, wrap, panel;
  var headers = [];
  var format = "csv";

  function init() {
    btn = document.getElementById("export-csv");
    if (!btn || btn.closest(".xp")) return;

    var style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    Array.prototype.slice.call(btn.childNodes).forEach(function (n) {
      if (n.nodeType === 3 && n.nodeValue.trim()) n.nodeValue = " Export ";
    });
    btn.insertAdjacentHTML("beforeend", CHEVRON);
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-expanded", "false");
    btn.title = "Choose columns and export as CSV or Excel";

    wrap = document.createElement("span");
    wrap.className = "xp";
    btn.parentNode.insertBefore(wrap, btn);
    wrap.appendChild(btn);

    panel = document.createElement("div");
    panel.className = "xp-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Export");
    panel.hidden = true;
    wrap.appendChild(panel);

    panel.addEventListener("click", onPanelClick);
    panel.addEventListener("change", function (e) {
      if (e.target.matches("input[data-col]")) updateCounts();
    });
  }

  function fireClick() {
    btn.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
  }

  function reportHeaders() {
    if (typeof window.posExportColumns !== "function") return null;
    try {
      var list = window.posExportColumns();
      return Array.isArray(list) && list.length ? list.map(String) : null;
    } catch (e) {
      return null;
    }
  }

  function peekHeaders() {
    var toast = window.showToast;
    peekLines = null;
    pending = { peek: true };
    releasing = true;
    if (typeof toast === "function") window.showToast = function () {};
    try {
      fireClick();
    } catch (e) {
    } finally {
      releasing = false;
      pending = null;
      if (typeof toast === "function") window.showToast = toast;
    }
    var first = peekLines && peekLines.length ? parseCsv(peekLines[0])[0] || [] : [];
    peekLines = null;
    return first.map(function (h) {
      return h.charAt(0) === "'" && /^[=+\-@\t\r]/.test(h.slice(1)) ? h.slice(1) : h;
    });
  }

  function renderPanel() {
    var leftOut = leftOutColumns();
    var cols = headers.map(function (h, i) {
      var on = leftOut.indexOf(h) === -1;
      return '<label class="xp-col"><input type="checkbox" data-col="' + i + '"' + (on ? " checked" : "") + " /><span>" + escapeText(h) + "</span></label>";
    }).join("");

    var filters = activeFilters();
    var note = filters.length
      ? "<p>The file will only include what you're seeing on this page right now, using these choices:</p>" +
        '<ul class="xp-filters">' + filters.map(function (f) {
          return "<li><b>" + escapeText(f.label) + ":</b>" + escapeText(f.value) + "</li>";
        }).join("") + "</ul>"
      : '<p>No filters are set, so the file will include everything in this report.</p>';

    panel.innerHTML =
      (headers.length
        ? '<div class="xp-sec">' +
          '<div class="xp-sec__head"><span class="xp-sec__title">Columns</span><span class="xp-count" id="xp-count"></span>' +
          '<span class="xp-links"><button type="button" class="xp-link" data-xp="all">All</button>' +
          '<button type="button" class="xp-link" data-xp="none">None</button></span></div>' +
          '<div class="xp-cols">' + cols + "</div></div>"
        : "") +
      '<div class="xp-sec xp-note">' +
      '<p class="xp-note__title">' + FUNNEL + "Your filters carry over to the file</p>" + note +
      '<p class="xp-hint">Want different rows? Close this, change the filters, then export again.</p></div>' +
      '<div class="xp-sec"><div class="xp-sec__head"><span class="xp-sec__title">File type</span></div>' +
      '<div class="xp-formats" role="radiogroup" aria-label="File type">' +
      '<button type="button" class="xp-fmt" role="radio" data-format="csv"><span class="xp-fmt__icon is-csv">CSV</span>' +
      "<span><b>CSV</b><small>Opens anywhere</small></span></button>" +
      '<button type="button" class="xp-fmt" role="radio" data-format="xlsx"><span class="xp-fmt__icon is-xlsx">XLS</span>' +
      "<span><b>Excel</b><small>.xlsx workbook</small></span></button>" +
      "</div></div>" +
      '<div class="xp-foot"><button type="button" class="xp-btn" data-xp="cancel">Cancel</button>' +
      '<button type="button" class="xp-btn xp-btn--go" data-xp="go"></button></div>';

    setFormat(lastFormat());
    updateCounts();
  }

  function checkboxes() {
    return Array.prototype.slice.call(panel.querySelectorAll("input[data-col]"));
  }

  function updateCounts() {
    var boxes = checkboxes();
    var on = boxes.filter(function (b) { return b.checked; }).length;
    var count = panel.querySelector("#xp-count");
    if (count) count.textContent = on + " of " + boxes.length;
    var go = panel.querySelector('[data-xp="go"]');
    go.disabled = boxes.length > 0 && on === 0;
    go.title = go.disabled ? "Pick at least one column" : "";
  }

  function setFormat(fmt) {
    format = fmt;
    Array.prototype.forEach.call(panel.querySelectorAll(".xp-fmt"), function (b) {
      b.setAttribute("aria-checked", String(b.getAttribute("data-format") === fmt));
    });
    panel.querySelector('[data-xp="go"]').textContent = fmt === "xlsx" ? "Download Excel file" : "Download CSV file";
  }

  function onPanelClick(e) {
    var fmt = e.target.closest(".xp-fmt");
    if (fmt) {
      setFormat(fmt.getAttribute("data-format"));
      return;
    }
    var act = e.target.closest("[data-xp]");
    if (!act) return;
    var what = act.getAttribute("data-xp");
    if (what === "all" || what === "none") {
      checkboxes().forEach(function (b) { b.checked = what === "all"; });
      updateCounts();
    } else if (what === "cancel") closePanel(true);
    else if (what === "go") runExport();
  }

  function openPanel() {
    headers = reportHeaders() || peekHeaders();
    renderPanel();
    panel.hidden = false;
    wrap.classList.add("is-open");
    btn.setAttribute("aria-expanded", "true");
    var go = panel.querySelector('[data-xp="go"]');
    if (go && !go.disabled) go.focus();
  }

  function closePanel(refocus) {
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    wrap.classList.remove("is-open");
    btn.setAttribute("aria-expanded", "false");
    if (refocus) btn.focus();
  }

  function runExport() {
    var boxes = checkboxes();
    var chosen = boxes.filter(function (b) { return b.checked; }).map(function (b) { return headers[+b.getAttribute("data-col")]; });
    var leftOut = boxes.filter(function (b) { return !b.checked; }).map(function (b) { return headers[+b.getAttribute("data-col")]; });
    if (boxes.length && !chosen.length) return;
    writeStore(FORMAT_KEY, format);
    writeStore(colsKey(), JSON.stringify(leftOut));
    closePanel(true);
    if (btn.disabled) return;
    pending = { format: format, cols: leftOut.length ? chosen : null };
    releasing = true;
    try {
      fireClick();
    } finally {
      releasing = false;
      pending = null;
    }
  }

  document.addEventListener("click", function (e) {
    if (releasing || !btn) return;
    var t = e.target;
    if (t.closest && t.closest("#export-csv") === btn) {
      e.preventDefault();
      e.stopPropagation();
      if (panel.hidden) openPanel();
      else closePanel(false);
      return;
    }
    if (!panel.hidden && !panel.contains(t)) closePanel(false);
  }, true);

  document.addEventListener("keydown", function (e) {
    if (panel && !panel.hidden && e.key === "Escape") {
      e.preventDefault();
      closePanel(true);
    }
  });


  function parseCsv(text) {
    var rows = [];
    var row = [];
    var field = "";
    var i = 0;
    var inQuotes = false;
    var n = text.length;
    while (i < n) {
      var ch = text.charAt(i);
      if (inQuotes) {
        if (ch === '"') {
          if (text.charAt(i + 1) === '"') {
            field += '"';
            i += 2;
            continue;
          }
          inQuotes = false;
        } else field += ch;
        i++;
      } else if (ch === '"') {
        inQuotes = true;
        i++;
      } else if (ch === ",") {
        row.push(field);
        field = "";
        i++;
      } else if (ch === "\r" || ch === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        i += ch === "\r" && text.charAt(i + 1) === "\n" ? 2 : 1;
      } else {
        field += ch;
        i++;
      }
    }
    if (field !== "" || row.length) {
      row.push(field);
      rows.push(row);
    }
    return rows;
  }

  var NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?(e[-+]?\d+)?$/i;

  function toCell(v) {
    if (v === "") return null;
    var code = /^="(.*)"$/.exec(v);
    if (code) return { s: code[1] };
    if (v.charAt(0) === "'" && /^[=+\-@\t\r]/.test(v.slice(1))) return { s: v.slice(1) };
    if (NUMBER.test(v) && v.replace(/[^\d]/g, "").length <= 15) return { n: v };
    return { s: v };
  }


  function xmlText(s) {
    return String(s)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function colName(i) {
    var s = "";
    i++;
    while (i > 0) {
      var m = (i - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      i = Math.floor((i - 1) / 26);
    }
    return s;
  }

  function sheetXml(rows) {
    var width = 0;
    rows.forEach(function (r) {
      if (r.length > width) width = r.length;
    });
    width = Math.max(width, 1);

    var lens = [];
    for (var c = 0; c < width; c++) lens.push(8);
    rows.slice(0, 2000).forEach(function (r, ri) {
      r.forEach(function (v, ci) {
        var cell = toCell(v);
        var len = cell ? String(cell.s != null ? cell.s : cell.n).length + (ri === 0 ? 3 : 1) : 0;
        if (len > lens[ci]) lens[ci] = len;
      });
    });
    var cols = lens.map(function (l, ci) {
      return '<col min="' + (ci + 1) + '" max="' + (ci + 1) + '" width="' + Math.min(60, l + 1) + '" customWidth="1"/>';
    }).join("");

    var body = rows.map(function (r, ri) {
      var cells = "";
      for (var ci = 0; ci < r.length; ci++) {
        var cell = toCell(r[ci]);
        if (!cell) continue;
        if (ri === 0 && cell.n != null) cell = { s: r[ci] };
        var ref = colName(ci) + (ri + 1);
        var st = ri === 0 ? ' s="1"' : "";
        cells += cell.n != null
          ? '<c r="' + ref + '"' + st + "><v>" + cell.n + "</v></c>"
          : '<c r="' + ref + '"' + st + ' t="inlineStr"><is><t xml:space="preserve">' + xmlText(cell.s) + "</t></is></c>";
      }
      return '<row r="' + (ri + 1) + '">' + cells + "</row>";
    }).join("");

    var last = colName(width - 1) + Math.max(rows.length, 1);
    return (
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<dimension ref="A1:' + last + '"/>' +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' +
      '<selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="15"/>' +
      "<cols>" + cols + "</cols>" +
      "<sheetData>" + body + "</sheetData>" +
      (rows.length > 1 ? '<autoFilter ref="A1:' + last + '"/>' : "") +
      "</worksheet>"
    );
  }

  function workbookFiles(rows, sheetName) {
    var last = colName(Math.max(1, rows.reduce(function (w, r) { return Math.max(w, r.length); }, 0)) - 1);
    var ref = "'" + sheetName.replace(/'/g, "''") + "'!$A$1:$" + last + "$" + Math.max(rows.length, 1);
    return [
      ["[Content_Types].xml",
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        "</Types>"],
      ["_rels/.rels",
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        "</Relationships>"],
      ["xl/workbook.xml",
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        '<sheets><sheet name="' + xmlText(sheetName) + '" sheetId="1" r:id="rId1"/></sheets>' +
        (rows.length > 1 ? '<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">' + xmlText(ref) + "</definedName></definedNames>" : "") +
        "</workbook>"],
      ["xl/_rels/workbook.xml.rels",
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
        "</Relationships>"],
      ["xl/styles.xml",
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        '<fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font>' +
        '<font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font></fonts>' +
        '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
        '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
        '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
        '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
        "</styleSheet>"],
      ["xl/worksheets/sheet1.xml", sheetXml(rows)]
    ];
  }


  var CRC_TABLE = (function () {
    var t = [];
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function deflate(bytes) {
    if (typeof CompressionStream === "undefined") return Promise.resolve(null);
    try {
      var stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"));
      return new Response(stream).arrayBuffer().then(function (buf) {
        return new Uint8Array(buf);
      }, function () {
        return null;
      });
    } catch (e) {
      return Promise.resolve(null);
    }
  }

  function zip(files) {
    var enc = new TextEncoder();
    var now = new Date();
    var dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    var dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

    return Promise.all(files.map(function (f) {
      var name = enc.encode(f[0]);
      var raw = enc.encode(f[1]);
      return deflate(raw).then(function (packed) {
        var useDeflate = packed && packed.length < raw.length;
        return { name: name, crc: crc32(raw), size: raw.length, data: useDeflate ? packed : raw, method: useDeflate ? 8 : 0 };
      });
    })).then(function (entries) {
      var parts = [];
      var central = [];
      var offset = 0;
      entries.forEach(function (e) {
        var local = new DataView(new ArrayBuffer(30));
        local.setUint32(0, 0x04034b50, true);
        local.setUint16(4, 20, true);
        local.setUint16(6, 0x0800, true);
        local.setUint16(8, e.method, true);
        local.setUint16(10, dosTime, true);
        local.setUint16(12, dosDate, true);
        local.setUint32(14, e.crc, true);
        local.setUint32(18, e.data.length, true);
        local.setUint32(22, e.size, true);
        local.setUint16(26, e.name.length, true);
        local.setUint16(28, 0, true);
        parts.push(local.buffer, e.name, e.data);

        var cen = new DataView(new ArrayBuffer(46));
        cen.setUint32(0, 0x02014b50, true);
        cen.setUint16(4, 20, true);
        cen.setUint16(6, 20, true);
        cen.setUint16(8, 0x0800, true);
        cen.setUint16(10, e.method, true);
        cen.setUint16(12, dosTime, true);
        cen.setUint16(14, dosDate, true);
        cen.setUint32(16, e.crc, true);
        cen.setUint32(20, e.data.length, true);
        cen.setUint32(24, e.size, true);
        cen.setUint16(28, e.name.length, true);
        cen.setUint32(42, offset, true);
        central.push(cen.buffer, e.name);

        offset += 30 + e.name.length + e.data.length;
      });
      var cenSize = central.reduce(function (s, p) { return s + p.byteLength; }, 0);
      var end = new DataView(new ArrayBuffer(22));
      end.setUint32(0, 0x06054b50, true);
      end.setUint16(8, entries.length, true);
      end.setUint16(10, entries.length, true);
      end.setUint32(12, cenSize, true);
      end.setUint32(16, offset, true);
      return new Blob(parts.concat(central, [end.buffer]), {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      });
    });
  }


  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function saveCsv(lines, name) {
    download(new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }), name);
    return name;
  }

  function csvField(s) {
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function pickColumns(lines, names) {
    var rows = parseCsv(lines.join("\r\n"));
    if (!rows.length) return lines;
    var want = names.slice();
    var keep = [];
    rows[0].forEach(function (h, i) {
      var plain = h.charAt(0) === "'" && /^[=+\-@\t\r]/.test(h.slice(1)) ? h.slice(1) : h;
      var at = want.indexOf(plain);
      if (at !== -1) {
        keep.push(i);
        want.splice(at, 1);
      }
    });
    if (!keep.length) return lines;
    return rows.map(function (r) {
      return keep.map(function (i) {
        return csvField(r[i] == null ? "" : r[i]);
      }).join(",");
    });
  }

  function sheetNameFrom(name) {
    var s = name.replace(/\.[^.]+$/, "").split("_")[0].replace(/-/g, " ").replace(/[\[\]:*?\/\\]/g, "").trim();
    return (s || "Export").slice(0, 31);
  }

  function logExport(format, file, lines) {
    if (!window.POSActivity || typeof window.POSActivity.logExport !== "function") return;
    try {
      var header = lines.length ? parseCsv(lines[0])[0] || [] : [];
      window.POSActivity.logExport({
        format: format,
        file: file,
        rows: Math.max(0, lines.length - 1),
        columns: header.length,
        filters: activeFilters().map(function (f) { return f.label + ": " + f.value; }).join(" | ")
      });
    } catch (e) {
    }
  }

  function save(lines, name) {
    if (pending && pending.peek) {
      peekLines = lines;
      return name;
    }
    var opts = pending || { format: "csv" };
    if (opts.cols) lines = pickColumns(lines, opts.cols);
    if (opts.format !== "xlsx") {
      logExport("CSV", name, lines);
      return saveCsv(lines, name);
    }
    var rows = parseCsv(lines.join("\r\n"));
    if (rows.length > EXCEL_MAX_ROWS) {
      logExport("CSV", name, lines);
      return saveCsv(lines, name);
    }
    var xlsxName = name.replace(/\.csv$/i, "") + ".xlsx";
    logExport("Excel", xlsxName, lines);
    zip(workbookFiles(rows, sheetNameFrom(name))).then(function (blob) {
      download(blob, xlsxName);
    }, function () {
      saveCsv(lines, name);
    });
    return xlsxName;
  }

  window.POSExport = {
    save: save,
    filters: function () {
      return activeFilters().map(function (f) { return f.label + ": " + f.value; }).join(" | ");
    }
  };

  if (document.getElementById("export-csv")) init();
  else document.addEventListener("DOMContentLoaded", init);
})();
