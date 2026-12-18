(function () {
  'use strict';

  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var DL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M5 21h14"/></svg>';

  function csvCell(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'number') return isFinite(v) ? String(Math.round(v * 10000) / 10000) : '';
    var s = String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function csvText(columns, rows) {
    return '﻿' + [columns.map(function (c) { return csvCell(c.label); }).join(',')]
      .concat(rows.map(function (r) { return r.map(csvCell).join(','); })).join('\r\n');
  }
  function safeName(s) { return String(s).replace(/[\\\/:*?"<>|\[\]]+/g, '-').slice(0, 31); }

  function init(o) {
    var bar = document.querySelector('.topbar__inner');
    var acts = document.createElement('div');
    acts.className = 'rview__actions report-only';
    acts.innerHTML =
      '<button type="button" class="btn topbar__btn" data-tool="reset" disabled>' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>Reset filters</button>' +
      '<button type="button" class="btn btn--primary" data-tool="export" disabled>' + DL + 'Export</button>';
    bar.appendChild(acts);
    var resetBtn = acts.querySelector('[data-tool="reset"]'), exportBtn = acts.querySelector('[data-tool="export"]');

    var box = document.createElement('div');
    box.className = 'xp ep-backdrop';
    box.hidden = true;
    box.innerHTML =
      '<div class="xp__box" role="dialog" aria-modal="true" aria-labelledby="sx-title">' +
        '<header class="xp__head"><div><h2 id="sx-title">Export</h2><p>' + esc(o.title) + '</p></div>' +
          '<button type="button" class="iconbtn" data-xp="cancel" aria-label="Close export"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>' +
        '<div class="xp__body">' +
          '<div class="xp__filters" role="note" data-sx="filters"></div>' +
          '<fieldset class="xp__fmt xp__fmt--2"><legend>File type</legend>' +
            '<label class="xp__fmtopt"><input type="radio" name="ep-format" value="xlsx" checked><span class="xp__fmtname">Excel</span><span class="xp__fmtsub">A tab per table, named in full words. A filter on every column, sized to fit, long text wrapped</span></label>' +
            '<label class="xp__fmtopt"><input type="radio" name="ep-format" value="csv"><span class="xp__fmtname">CSV</span><span class="xp__fmtsub">Plain values for other tools; a .zip when you pick more than one</span></label>' +
          '</fieldset>' +
          '<div class="xp__tools"><span class="xp__ttitle">What to include</span>' +
            '<button type="button" class="linkbtn" data-xp="all">Select all</button><button type="button" class="linkbtn" data-xp="none">Clear</button></div>' +
          '<div class="xp__list" data-sx="list"></div>' +
        '</div>' +
        '<footer class="xp__foot"><p class="xp__status" aria-live="polite" data-sx="status"></p>' +
          '<button type="button" class="btn btn--ghost" data-xp="cancel">Cancel</button>' +
          '<button type="button" class="btn btn--primary" data-xp="download">' + DL + 'Download</button></footer>' +
      '</div>';
    document.body.appendChild(box);
    function part(sel) { return box.querySelector('[data-sx="' + sel + '"]'); }
    var dlBtn = box.querySelector('[data-xp="download"]');

    var picked = {};
    var busy = false, lastFocus = null;
    function ready() { return o.parts().filter(function (p) { return p.ready !== false; }); }
    function isPicked(p) { return picked[p.key] === undefined ? !p.off : picked[p.key]; }
    function chosen() { return ready().filter(isPicked); }

    function sync() {
      var can = o.canReset();
      resetBtn.disabled = !can;
      resetBtn.title = can ? o.resetHint : 'Already the default view';
      var n = ready().length;
      exportBtn.disabled = !n;
      exportBtn.title = n ? 'Download as Excel or CSV' : 'Nothing to export yet';
    }

    function draw() {
      var f = o.filters(), on = f.some(function (x) { return x.value !== 'All'; });
      var filtersBox = part('filters');
      filtersBox.classList.toggle('is-on', on);
      filtersBox.innerHTML = '<p class="xp__ftitle">' + (on ? 'This file follows the filters on screen' : 'No filters: everything') + '</p>' +
        (f.length ? '<ul class="xp__chips">' + f.map(function (x) { return '<li>' + esc(x.label) + ': ' + esc(x.value) + '</li>'; }).join('') + '</ul>' : '');
      part('list').innerHTML = '<div class="xp__group">' + o.parts().map(function (p) {
        var can = p.ready !== false, isOn = can && isPicked(p);
        return '<div class="xp__item' + (isOn ? '' : ' is-off') + '"><div class="xp__line"><label class="xp__pick"><input type="checkbox" data-part="' + esc(p.key) + '"' +
          (isOn ? ' checked' : '') + (can ? '' : ' disabled') + '><span class="xp__name">' + esc(p.name) + '</span></label><span class="xp__kind xp__kind--table">Table</span></div>' +
          '<p class="xp__why">' + esc(can ? p.why : 'Not built yet') + '</p></div>';
      }).join('') + '</div>';
      status();
    }
    function status(msg, warn) {
      var n = chosen().length, all = ready().length;
      var s = part('status');
      s.textContent = msg || (n ? n + ' of ' + all + (all === 1 ? ' table' : ' tables') : 'Pick at least one table');
      s.classList.toggle('is-warn', !!warn || !n);
      dlBtn.disabled = busy || !n;
    }
    function open() {
      if (exportBtn.disabled) return;
      lastFocus = document.activeElement;
      draw();
      box.hidden = false;
      var r = box.querySelector('input[name="ep-format"]:checked');
      if (r) r.focus();
    }
    function close() {
      box.hidden = true;
      if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    }

    function download() {
      var parts = chosen();
      if (!parts.length || !window.AbcExcel) { if (!window.AbcExcel) status('The Excel writer did not load. Reload the page.', true); return; }
      var fmt = AbcExcel.pickedFormat(box), name = o.fileBase + '_' + new Date().toISOString().slice(0, 10);
      busy = true;
      status('Preparing the file…');
      Promise.all(parts.map(function (p) { return o.partData(p.key); })).then(function (data) {
        if (fmt === 'csv') {
          var files = data.map(function (d, k) { return { name: safeName(parts[k].name) + '.csv', text: csvText(d.columns, d.rows) }; });
          if (files.length === 1) {
            AbcExcel.save(new Blob([files[0].text], { type: 'text/csv;charset=utf-8' }), name, 'csv');
            return 'csv';
          }
          return AbcExcel.zip(files.map(function (f) { return { name: f.name, chunks: [f.text] }; }), new Date()).then(function (blob) {
            AbcExcel.save(new Blob([blob], { type: 'application/zip' }), name, 'zip');
            return 'zip';
          });
        }
        return AbcExcel.download({
          fileName: name, title: o.title, filters: o.filters(), notes: o.notes ? o.notes() : [],
          sheets: data.map(function (d, k) {
            return { name: parts[k].sheet || parts[k].name, columns: d.columns,
              rows: d.rows.length ? d.rows : [['No rows'].concat(d.columns.slice(1).map(function () { return null; }))] };
          })
        }).then(function () { return 'xlsx'; });
      }).then(function (ext) {
        busy = false;
        status('Downloaded ' + name + '.' + ext + '.');
      }, function (err) {
        console.error(o.title + ' export failed:', err);
        busy = false;
        status('The file could not be made. Try again, or pick the other file type.', true);
      });
    }

    resetBtn.addEventListener('click', function () { if (!resetBtn.disabled) o.onReset(); });
    exportBtn.addEventListener('click', open);
    box.addEventListener('click', function (e) {
      if (e.target === box) { close(); return; }
      var b = e.target.closest('[data-xp]');
      if (!b) return;
      var act = b.getAttribute('data-xp');
      if (act === 'cancel') close();
      else if (act === 'download') download();
      else { ready().forEach(function (p) { picked[p.key] = act === 'all'; }); draw(); }
    });
    box.addEventListener('change', function (e) {
      var k = e.target.getAttribute && e.target.getAttribute('data-part');
      if (!k) return;
      picked[k] = e.target.checked;
      e.target.closest('.xp__item').classList.toggle('is-off', !e.target.checked);
      status();
    });
    box.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = Array.prototype.filter.call(box.querySelectorAll('button:not([disabled]), input:not([disabled])'), function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });

    sync();
    return { sync: sync, isOpen: function () { return !box.hidden; } };
  }

  window.SurplusTools = { init: init };
})();
