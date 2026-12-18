
(function () {
  'use strict';


  var DATA_ALIAS = 'vendortacking';
  var DATASET_ID = 'YOUR-DATASET-ID'; 

  var PO_LIST_LIMIT = 300;      
  var CHIP_LIMIT = 12;          
  var MAX_FILTER_CHARS = 6000;  
  var CHUNK_SIZE = 100;         
  var LOAD_AHEAD_PX = 600;      
  var EXPORT_BATCH = 10000;      

  var COLUMNS = {
    abcSoNumber:           { label: 'ABC SO Number',                type: 'text' },
    parentMemberName:      { label: 'Parent Member Name',           type: 'text', wraps: true },
    memberPoNumber:        { label: 'Member PO Number',             type: 'text' },
    abcPoNumber:           { label: 'ABC PO Number',                type: 'text' },
    abcItemId:             { label: 'ABC Item ID',                  type: 'id' },
    itemDescription:       { label: 'Item Description',             type: 'wrap' },
    supplierPartNumber:    { label: 'Supplier Part Number',         type: 'text' },
    orderedQuantity:       { label: 'Ordered Quantity',             type: 'qty' },
    shippedQuantity:       { label: 'Shipped Quantity',             type: 'qty' },
    headerReqShipDate:     { label: 'Header Requested Ship Date',   type: 'date' },
    palletLabel:           { label: 'Pallet Label',                 type: 'text' },
    deliveryLocationId:    { label: 'Delivery Address Location ID', type: 'id' },
    upc:                   { label: 'UPC',                          type: 'id' },
    style:                 { label: 'Style',                        type: 'text' },
    color:                 { label: 'Color',                        type: 'text' },
    size:                  { label: 'Size',                         type: 'text' },
    dimension:             { label: 'Dimension',                    type: 'text' },
    vendorCoo:              { label: 'Vendor COO',                    type: 'text' },
    factory:               { label: 'Factory',                      type: 'text' },
    masterCaseQuantity:    { label: 'MASTER CASE Quantity',         type: 'qty' },
    pairsPerInnerPack:     { label: 'Pairs per Inner Pack',         type: 'qty' },
    ctns:                  { label: 'CTNS',                         type: 'dec' },
    totalCbm:              { label: 'TOTAL CBM',                    type: 'dec' },
    breakPack:             { label: 'Break Pack',                   type: 'dec' },
    packPieces:            { label: 'Pack Pieces',                  type: 'qty' },
    breakPackCartonNumber: { label: 'Break Pack Carton Number',     type: 'text' },
    fullCartonNumber:      { label: 'Full Carton Number',           type: 'text' },
    destination:           { label: 'Destination',                  type: 'text' },
    remark:                { label: 'Remark',                       type: 'wrap' },
    l:                     { label: 'L',                            type: 'dec' },
    w:                     { label: 'W',                            type: 'dec' },
    h:                     { label: 'H',                            type: 'dec' },
    containerCode:         { label: 'Container Code',               type: 'id' },
    countryCode:           { label: 'Country Code',                 type: 'text' },
    vp:                    { label: 'VP',                           type: 'text' },
    containerNumber:       { label: 'Container#',                   type: 'text' },
    containerSize:         { label: 'Container Size',               type: 'text' },
    portOfLoading:         { label: 'Port of Loading',              type: 'text' },
    portOfDischarge:       { label: 'Port of Discharge',            type: 'text' },
    portOfDestination:     { label: 'Port of Destination',          type: 'text' },
    mblNumber:             { label: 'MBL#',                         type: 'text' },
    vessel:                { label: 'Vessel',                       type: 'text' },
    voyage:                { label: 'Voyage',                       type: 'text' },
    originEtd:             { label: 'Origin ETD',                   type: 'date' },
    originAtd:             { label: 'ORIGIN ATD',                   type: 'date' },
    etaDischargePort:      { label: 'ETA to Discharge Port',        type: 'date' },
    ataDischargePort:      { label: 'ATA to Discharge Port',        type: 'date' },
    etaDestinationPort:    { label: 'ETA to Destination Port',      type: 'date' },
    ataDestinationPort:    { label: 'ATA to Destination Port',      type: 'date' },
    milestone:             { label: 'Milestone',                    type: 'badge' },
    overagePcs:            { label: 'Overage (PCS)',                type: 'text' },
    tendered:              { label: 'Tendered',                     type: 'date' },
    eta:                   { label: 'ETA',                          type: 'date' },
    ata:                   { label: 'ATA',                          type: 'date' }
  };

  var VIEWS = {
    condensed: {
      title: 'Condensed Vendor Tracking Report',
      fit: true, 
      fileName: 'vendor-tracking-condensed',
      columns: [
        'parentMemberName', 'memberPoNumber', 'abcItemId', 'upc', 'supplierPartNumber',
        'itemDescription', 'orderedQuantity', 'shippedQuantity', 'headerReqShipDate', 'milestone',
        'tendered', 'eta', 'ata'
      ]
    },
    full: {
      title: 'Full Vendor Tracking Report',
      fileName: 'vendor-tracking-full',
      columns: [
        'abcSoNumber', 'parentMemberName', 'memberPoNumber', 'abcPoNumber', 'abcItemId',
        'itemDescription', 'supplierPartNumber', 'orderedQuantity', 'shippedQuantity',
        'headerReqShipDate', 'palletLabel', 'deliveryLocationId', 'upc', 'style', 'color', 'size', 'dimension',
        'vendorCoo', 'factory', 'masterCaseQuantity', 'pairsPerInnerPack', 'ctns', 'totalCbm',
        'breakPack', 'packPieces', 'breakPackCartonNumber', 'fullCartonNumber',
        'destination', 'remark', 'l', 'w', 'h', 'containerCode', 'countryCode', 'vp',
        'containerNumber', 'containerSize', 'portOfLoading', 'portOfDischarge',
        'portOfDestination', 'mblNumber', 'vessel', 'voyage', 'originEtd', 'originAtd',
        'etaDischargePort', 'ataDischargePort', 'etaDestinationPort', 'ataDestinationPort',
        'milestone', 'overagePcs', 'tendered', 'eta', 'ata'
      ]
    }
  };

  var MS_BLANK = '__blank__'; 


  var state = {
    milestoneValues: [],    
    milestones: new Set(),  
    msBlank: false,         
    msHasBlank: true,       
    msBlankKind: 'null',    
    notInKeepsBlanks: null, 
    view: 'condensed',
    sort: { key: null, dir: 1 },
    page: 0,
    rows: [],               
    hasMore: false,         
    loadingMore: false,     
    moreError: null,        
    total: null,            
    loading: false,
    error: null,
    exportFormat: 'xlsx',                        
    exportQuery: '',                             
    exportCols: { condensed: null, full: null }  
  };

  var requestSeq = 0; 


  var $ = function (id) { return document.getElementById(id); };

  function esc(v) {
    return String(v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function isBlank(v) { return v === null || v === undefined || v === ''; }

  var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
  var qtyFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  var decFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });

  function formatDate(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
    return m ? m[2] + '/' + m[3] + '/' + m[1] : String(v);
  }

  function formatCell(v, type) {
    if (isBlank(v)) return '';
    switch (type) {
      case 'qty': return isFinite(v) ? qtyFmt.format(Number(v)) : esc(v);
      case 'dec': return isFinite(v) ? decFmt.format(Number(v)) : esc(v);
      case 'date': return esc(formatDate(v));
      case 'badge': return '<span class="badge' + milestoneTone(v) + '">' + esc(v) + '</span>';
      default: return esc(v);
    }
  }

  function milestoneTone(v) {
    var s = String(v).toLowerCase();
    if (s.indexOf('deliver') >= 0) return ' badge--delivered';
    if (s.indexOf('rail') >= 0) return ' badge--rail';
    if (s.indexOf('arriv') >= 0) return ' badge--arrived';
    return '';
  }

  function highlight(text, query) {
    if (!query) return esc(text);
    var i = text.toLowerCase().indexOf(query.toLowerCase());
    if (i < 0) return esc(text);
    return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + query.length)) + '</mark>' +
      esc(text.slice(i + query.length));
  }


  function quoteValue(v) { return typeof v === 'number' ? String(v) : '"' + String(v) + '"'; }
  function quoteColumn(c) { return "'" + c + "'"; }

  function buildUrl(opts) {
    var params = [];
    if (opts.fields) params.push('fields=' + encodeURIComponent(opts.fields.join(', ')));
    if (opts.filters && opts.filters.length) params.push('filter=' + encodeURIComponent(opts.filters.join(', ')));
    if (opts.groupby) params.push('groupby=' + encodeURIComponent([].concat(opts.groupby).map(quoteColumn).join(', ')));
    if (opts.orderby) params.push('orderby=' + encodeURIComponent(quoteColumn(opts.orderby.key) + ' ' + opts.orderby.dir));
    if (opts.count) params.push('count=' + encodeURIComponent(quoteColumn(opts.count)));
    if (opts.max) params.push('max=' + encodeURIComponent(quoteColumn(opts.max)));
    if (opts.offset) params.push('offset=' + opts.offset);
    if (opts.limit) params.push('limit=' + opts.limit);
    return '/data/v2/' + DATA_ALIAS + (params.length ? '?' + params.join('&') : '');
  }

  function query(opts) {
    var url = buildUrl(opts);
    return domo.get(url).then(function (rows) {
      if (rows === '' || rows === null || rows === undefined) {
        throw new Error('Domo returned an empty response. This card is probably not connected to the "' +
          DATA_ALIAS + '" dataset; open the card editor and map it.');
      }
      if (!Array.isArray(rows)) throw new Error('Unexpected response: ' + JSON.stringify(rows).slice(0, 200));
      return normalizeRows(rows);
    });
  }

  function normalizeRows(rows) {
    if (!rows.length) return rows;
    var sample = rows[0];
    var renames = Object.keys(COLUMNS).filter(function (alias) {
      return !(alias in sample) && (COLUMNS[alias].label in sample);
    });
    if (!renames.length) return rows;
    rows.forEach(function (r) {
      renames.forEach(function (alias) { r[alias] = r[COLUMNS[alias].label]; });
    });
    return rows;
  }

  function blankMilestoneExpr() {
    return state.msBlankKind === 'empty'
      ? quoteColumn('milestone') + ' == ""'
      : quoteColumn('milestone') + ' is null';
  }

  function milestoneFilter() {
    var total = state.milestoneValues.length + (state.msHasBlank ? 1 : 0);
    var selected = state.milestones.size + (state.msBlank ? 1 : 0);
    if (selected === 0 || selected >= total) return null;
    var col = quoteColumn('milestone');
    if (!state.msBlank) return col + ' in [' + Array.from(state.milestones).map(quoteValue).join(',') + ']';
    if (!state.milestones.size) return blankMilestoneExpr();
    var unchecked = state.milestoneValues.filter(function (m) { return !state.milestones.has(m); });
    return col + ' !in [' + unchecked.map(quoteValue).join(',') + ']';
  }

  function currentFilters() {
    var filters = [];

    var msExpr = milestoneFilter();
    if (msExpr) filters.push(msExpr);

    var anyStale = multiSelects.some(function (ms) { return !ms.isFresh(); });
    for (var i = 0; i < multiSelects.length; i++) {
      var ms = multiSelects[i];
      var expr = ms.filterExpr();
      if (!expr) continue;
      if (encodeURIComponent(expr).length > MAX_FILTER_CHARS) {
        if (!ms.isFresh()) return { pending: true };
        return { tooLarge: true, message: qtyFmt.format(ms.selected.size) + ' ' + ms.noun + ' are selected, which is too many ' +
          'to send to Domo in one query. Narrow the selection, or use Select all / Clear to show every value.' };
      }
      filters.push(expr);
    }
    if (encodeURIComponent(filters.join(', ')).length > MAX_FILTER_CHARS) {
      if (anyStale) return { pending: true };
      return { tooLarge: true, message: 'The current filter selections are too large to send to Domo in one query. ' +
        'Select fewer parent members, PO numbers or part numbers.' };
    }
    return { filters: filters };
  }

  function optionFilters(self) {
    var filters = [];
    var m = milestoneFilter();
    if (m) filters.push(m);
    multiSelects.forEach(function (ms) {
      if (ms === self) return;
      var e = ms.inExpr();
      if (e && encodeURIComponent(e).length <= MAX_FILTER_CHARS) filters.push(e);
    });
    return filters;
  }

  var optionsTimer = null;
  function scheduleOptionLoads() {
    clearTimeout(optionsTimer);
    optionsTimer = setTimeout(function () {
      multiSelects.forEach(function (ms) { ms.load(); });
    }, 250);
  }

  var tableWaitingOnOptions = false;
  function onOptionsLoaded() {
    if (tableWaitingOnOptions && multiSelects.every(function (ms) { return ms.isFresh(); })) {
      tableWaitingOnOptions = false;
      refresh({ recount: true });
    }
  }


  function MultiSelect(prefix, field, noun, bulkMode) {
    this.prefix = prefix;
    this.field = field;
    this.noun = noun;           
    this.bulkMode = bulkMode;
    this.values = [];           
    this.selected = new Set();
    this.query = '';
    this.loaded = false;
    this.loadedKey = null;      
    this.loadingKey = null;     
    this.loadSeq = 0;
  }

  MultiSelect.prototype.isFresh = function () {
    return this.loadedKey !== null && this.loadedKey === JSON.stringify(optionFilters(this));
  };

  MultiSelect.prototype.inExpr = function () {
    if (!this.selected.size) return null;
    return quoteColumn(this.field) + ' in [' + Array.from(this.selected).map(quoteValue).join(',') + ']';
  };

  MultiSelect.prototype.el = function (name) { return $(this.prefix + '-' + name); };

  MultiSelect.prototype.bulkMatches = function (term) {
    var t = term.toLowerCase();
    var contains = this.bulkMode === 'contains';
    return this.values.filter(function (v) {
      var i = v.toLowerCase().indexOf(t);
      return contains ? i >= 0 : i === 0;
    });
  };

  MultiSelect.prototype.isActive = function () { return this.selected.size > 0; };

  MultiSelect.prototype.filterExpr = function () {
    var self = this;
    var n = this.selected.size, total = this.values.length;
    if (n === 0) return null;
    if (!this.isFresh()) return this.inExpr();
    if (n >= total) return null;
    var useIn = n <= total - n;
    var list = useIn
      ? Array.from(this.selected)
      : this.values.filter(function (v) { return !self.selected.has(v); });
    return quoteColumn(this.field) + (useIn ? ' in ' : ' !in ') + '[' + list.map(quoteValue).join(',') + ']';
  };

  MultiSelect.prototype.renderTrigger = function () {
    var n = this.selected.size;
    var el = this.el('trigger-text');
    if (n === 0) el.textContent = 'All ' + this.noun;
    else if (n === 1) el.textContent = Array.from(this.selected)[0];
    else if (n === this.values.length) el.textContent = 'All ' + qtyFmt.format(n) + ' ' + this.noun + ' selected';
    else el.textContent = qtyFmt.format(n) + ' ' + this.noun + ' selected';
    el.classList.toggle('has-value', n > 0);
    this.el('clear-all').hidden = n === 0;
  };

  MultiSelect.prototype.renderChips = function () {
    var box = this.el('chips');
    var n = this.selected.size;
    if (n === 0 || n === this.values.length) { box.innerHTML = ''; return; }
    var selected = Array.from(this.selected).sort(collator.compare);
    var html = selected.slice(0, CHIP_LIMIT).map(function (v) {
      return '<span class="po-chip">' + esc(v) +
        '<button type="button" data-remove="' + esc(v) + '" aria-label="Remove ' + esc(v) + '">×</button></span>';
    }).join('');
    if (n > CHIP_LIMIT) html += '<span class="po-chip po-chip--more">+' + qtyFmt.format(n - CHIP_LIMIT) + ' more</span>';
    box.innerHTML = html;
  };

  MultiSelect.prototype.renderPanel = function () {
    var self = this;
    var q = this.query.trim();
    var ql = q.toLowerCase();
    var matches = q
      ? this.values.filter(function (v) { return v.toLowerCase().indexOf(ql) >= 0; })
      : this.values;

    var allBtn = this.el('select-all');
    allBtn.textContent = 'Select all (' + qtyFmt.format(this.values.length) + ')';
    allBtn.disabled = this.values.length === 0;

    var prefixBtn = this.el('select-prefix');
    if (q) {
      var bulk = this.bulkMatches(q);
      prefixBtn.hidden = false;
      prefixBtn.disabled = bulk.length === 0;
      prefixBtn.textContent = 'Select all ' + (this.bulkMode === 'contains' ? 'containing' : 'starting with') +
        ' "' + q + '" (' + qtyFmt.format(bulk.length) + ')';
    } else {
      prefixBtn.hidden = true;
    }

    var list = this.el('list');
    if (!this.loaded) {
      list.innerHTML = '<li class="po-empty">Loading ' + esc(this.noun) + '…</li>';
    } else if (!matches.length) {
      list.innerHTML = '<li class="po-empty">No ' + esc(this.noun) + (q ? ' match "' + esc(q) + '"' : ' found') + '</li>';
    } else {
      list.innerHTML = matches.slice(0, PO_LIST_LIMIT).map(function (v) {
        var on = self.selected.has(v);
        return '<li class="po-item" role="option" aria-selected="' + on + '" data-value="' + esc(v) + '">' +
          '<input type="checkbox" tabindex="-1"' + (on ? ' checked' : '') + ' />' +
          '<span>' + highlight(v, q) + '</span>' +
          '</li>';
      }).join('');
    }

    this.el('foot').textContent = this.loaded && this.loadingKey ? 'Updating list for the other filters…'
      : matches.length > PO_LIST_LIMIT
        ? 'Showing ' + PO_LIST_LIMIT + ' of ' + qtyFmt.format(matches.length) + ' matches — keep typing to narrow the list.'
        : '';
  };

  MultiSelect.prototype.open = function () {
    multiSelects.forEach(function (ms) { if (ms !== this) ms.close(); }, this);
    this.el('panel').hidden = false;
    this.el('trigger').setAttribute('aria-expanded', 'true');
    this.renderPanel();
    this.el('search').focus();
  };

  MultiSelect.prototype.close = function () {
    this.el('panel').hidden = true;
    this.el('trigger').setAttribute('aria-expanded', 'false');
  };

  MultiSelect.prototype.changed = function () {
    this.renderTrigger();
    this.renderChips();
    if (!this.el('panel').hidden) this.renderPanel();
    refresh({ recount: true });
  };

  MultiSelect.prototype.reset = function () {
    this.selected.clear();
    this.query = '';
    this.el('search').value = '';
    this.close();
    this.renderTrigger();
    this.renderChips();
  };

  MultiSelect.prototype.load = function () {
    var self = this;
    var filters = optionFilters(this);
    var key = JSON.stringify(filters);
    if (key === this.loadingKey || (key === this.loadedKey && !this.loadingKey)) return;
    this.loadingKey = key;
    var seq = ++this.loadSeq;
    if (!this.el('panel').hidden) this.renderPanel();
    return distinctValues(this.field, filters)
      .then(function (values) {
        if (seq !== self.loadSeq) return;
        var have = new Set(values);
        var missing = Array.from(self.selected).filter(function (v) { return !have.has(v); });
        self.values = missing.length ? values.concat(missing).sort(collator.compare) : values;
        self.loaded = true;
        self.loadedKey = key;
        self.loadingKey = null;
        self.renderTrigger();
        self.renderChips();
        if (!self.el('panel').hidden) self.renderPanel();
        onOptionsLoaded();
      })
      .catch(function (err) {
        if (seq !== self.loadSeq) return;
        self.loadingKey = null;
        if (!self.el('panel').hidden) self.renderPanel();
        console.error('[VendorTracking] Failed to load ' + self.noun, err);
      });
  };

  MultiSelect.prototype.bind = function () {
    var self = this;
    this.el('trigger').addEventListener('click', function () {
      if (self.el('panel').hidden) self.open(); else self.close();
    });
    document.addEventListener('mousedown', function (e) {
      if (!self.el('select').contains(e.target)) self.close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !self.el('panel').hidden) { self.close(); self.el('trigger').focus(); }
    });

    this.el('search').addEventListener('input', function (e) {
      self.query = e.target.value;
      self.renderPanel();
    });
    this.el('search').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && self.query.trim()) {
        e.preventDefault();
        self.el('select-prefix').click();
      }
    });

    this.el('select-all').addEventListener('click', function () {
      self.selected = new Set(self.values);
      self.changed();
    });
    this.el('select-prefix').addEventListener('click', function () {
      var q = self.query.trim();
      if (!q) return;
      self.bulkMatches(q).forEach(function (v) { self.selected.add(v); });
      self.changed();
    });
    this.el('clear').addEventListener('click', function () { self.selected.clear(); self.changed(); });
    this.el('clear-all').addEventListener('click', function () { self.selected.clear(); self.changed(); });

    this.el('list').addEventListener('click', function (e) {
      var item = e.target.closest('.po-item');
      if (!item) return;
      var v = item.dataset.value;
      if (self.selected.has(v)) self.selected.delete(v); else self.selected.add(v);
      self.changed();
    });

    this.el('chips').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-remove]');
      if (!btn) return;
      self.selected.delete(btn.dataset.remove);
      self.changed();
    });
  };

  var pmnFilter = new MultiSelect('pmn', 'parentMemberName', 'parent members', 'contains');
  var poFilter = new MultiSelect('po', 'memberPoNumber', 'PO numbers', 'contains');
  var spnFilter = new MultiSelect('spn', 'supplierPartNumber', 'part numbers', 'contains');
  var multiSelects = [pmnFilter, poFilter, spnFilter];


  function renderHead() {
    var cols = VIEWS[state.view].columns;
    $('grid-head').innerHTML = '<tr>' + cols.map(function (key) {
      var c = COLUMNS[key];
      var sorted = state.sort.key === key;
      var arrow = sorted ? (state.sort.dir === 1 ? '▲' : '▼') : '↕';
      var numeric = c.type === 'qty' || c.type === 'dec';
      var filterBtn = key === 'milestone'
        ? '<button type="button" class="th-filter' + (state.milestones.size || state.msBlank ? ' is-active' : '') + '" ' +
          'aria-label="Filter Milestone" aria-haspopup="dialog" title="Filter Milestone">' +
          '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" ' +
          'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4 2v-8L3 5z"/></svg></button>'
        : '';
      return '<th data-key="' + key + '" class="' + (numeric ? 'num ' : '') + (sorted ? 'is-sorted' : '') + '"' +
        ' aria-sort="' + (sorted ? (state.sort.dir === 1 ? 'ascending' : 'descending') : 'none') + '">' +
        esc(c.label) + '<span class="sort" aria-hidden="true">' + arrow + '</span>' + filterBtn + '</th>';
    }).join('') + '</tr>';
  }

  function rowsHtml(rows) {
    var cols = VIEWS[state.view].columns;
    return rows.map(function (r) {
      return '<tr>' + cols.map(function (key) {
        var type = COLUMNS[key].type;
        var cls = type === 'qty' || type === 'dec' ? 'num'
          : type === 'wrap' ? 'wrap'
          : COLUMNS[key].wraps ? '' : 'nowrap';
        return '<td' + (cls ? ' class="' + cls + '"' : '') + '>' + formatCell(r[key], type) + '</td>';
      }).join('') + '</tr>';
    }).join('');
  }

  var SKELETON_ROWS = 8;
  function skeletonHtml() {
    var cols = VIEWS[state.view].columns.length;
    var row = '<tr class="skeleton-row">' + new Array(cols + 1).join('<td><span class="skel"></span></td>') + '</tr>';
    return new Array(SKELETON_ROWS + 1).join(row);
  }

  function renderTable() {
    $('table-title').textContent = VIEWS[state.view].title;
    if (!$('export-panel').hidden) renderExportPanel();
    renderHead();
    $('grid-body').innerHTML = state.rows.length ? rowsHtml(state.rows)
      : state.loading && !state.error ? skeletonHtml() : '';
    $('grid').classList.toggle('is-loading', state.loading && state.rows.length > 0);
    $('grid').classList.toggle('grid--fit', !!VIEWS[state.view].fit);
    renderStatus();
  }

  function appendRows(rows) {
    $('grid-body').insertAdjacentHTML('beforeend', rowsHtml(rows));
    renderStatus();
  }

  function renderStatus() {
    var n = state.rows.length;
    $('table-count').textContent = state.total === null ? ''
      : qtyFmt.format(state.total) + ' row' + (state.total === 1 ? '' : 's');

    var stateEl = $('grid-state');
    stateEl.classList.toggle('is-error', !!state.error);
    stateEl.classList.remove('is-empty');
    if (state.error) stateEl.textContent = state.error;
    else if (!state.loading && !n) {
      stateEl.classList.add('is-empty');
      stateEl.innerHTML = '<strong>No rows match the current filters.</strong>' +
        (hasActiveFilters()
          ? '<span>Try removing a filter, or start over.</span>' +
            '<button type="button" id="grid-reset" class="chip-btn chip-btn--accent">Reset filters</button>'
          : '');
    } else stateEl.textContent = '';

    var info = $('scroll-info');
    info.classList.toggle('is-error', !!state.moreError);
    if (!n) info.textContent = '';
    else if (state.moreError) info.textContent = 'Could not load more rows. Scroll down to try again.';
    else if (state.loadingMore) info.textContent = 'Loading more rows…';
    else if (!state.hasMore) info.textContent = 'All rows loaded.';
    else info.textContent = 'Scroll down to load more rows.';

    $('loaded-info').textContent = n
      ? 'Showing ' + qtyFmt.format(n) + (state.total !== null ? ' of ' + qtyFmt.format(state.total) : '') + ' rows'
      : '';
  }


  function currentOrderby() {
    return state.sort.key ? { key: state.sort.key, dir: state.sort.dir === 1 ? 'ascending' : 'descending' } : null;
  }

  function fetchChunk(filters, offset) {
    return query({
      fields: VIEWS[state.view].columns,
      filters: filters,
      orderby: currentOrderby(),
      offset: offset,
      limit: CHUNK_SIZE + 1
    }).then(function (rows) {
      return { rows: rows.slice(0, CHUNK_SIZE), hasMore: rows.length > CHUNK_SIZE };
    });
  }

  function refresh(opts) {
    var seq = ++requestSeq; 
    scheduleOptionLoads();  
    var f = currentFilters();
    if (!exporting) setExportMsg('');
    updateMemberKpi();
    updateResetBtn();
    renderActiveFilters();
    state.loadingMore = false;
    state.moreError = null;
    tableWaitingOnOptions = false;

    if (f.pending) {
      tableWaitingOnOptions = true;
      state.rows = [];
      state.total = null;
      state.hasMore = false;
      state.loading = true;
      state.error = null;
      renderTable();
      return;
    }

    if (f.tooLarge) {
      state.rows = [];
      state.total = null;
      state.hasMore = false;
      state.loading = false;
      state.error = f.message;
      renderTable();
      return;
    }

    state.loading = true;
    state.error = null;
    if (opts && opts.recount) state.total = null;
    renderTable();

    var pageQuery = fetchChunk(f.filters, 0);

    var countQuery = (opts && opts.recount) || state.total === null
      ? query({ fields: ['memberPoNumber'], filters: f.filters, count: 'memberPoNumber' })
          .then(function (rows) {
            var n = rows.length ? Number(rows[0].memberPoNumber) : 0;
            return isNaN(n) ? null : n;
          })
          .catch(function (err) {
            console.warn('[VendorTracking] Row count query failed; scrolling still works without a total.', err);
            return state.total;
          })
      : Promise.resolve(state.total);

    Promise.all([pageQuery, countQuery])
      .then(function (res) {
        if (seq !== requestSeq) return;
        state.rows = res[0].rows;
        state.hasMore = res[0].hasMore;
        state.total = res[1];
        state.loading = false;
        renderTable();
        $('table-scroll').scrollTop = 0; 
        maybeLoadMore(); 
      })
      .catch(function (err) {
        if (seq !== requestSeq) return;
        console.error('[VendorTracking] Failed to load rows', err);
        state.rows = [];
        state.hasMore = false;
        state.loading = false;
        state.error = 'Could not load tracking data. ' + (err && err.message ? err.message : '');
        renderTable();
      });
  }

  function loadMore() {
    if (state.loading || state.loadingMore || !state.hasMore) return;
    var f = currentFilters();
    if (f.tooLarge || f.pending) return;
    var seq = requestSeq;
    state.loadingMore = true;
    state.moreError = null;
    renderStatus();

    fetchChunk(f.filters, state.rows.length)
      .then(function (chunk) {
        if (seq !== requestSeq) return; 
        state.rows = state.rows.concat(chunk.rows);
        state.hasMore = chunk.hasMore;
        state.loadingMore = false;
        appendRows(chunk.rows);
        maybeLoadMore();
      })
      .catch(function (err) {
        if (seq !== requestSeq) return;
        console.error('[VendorTracking] Failed to load more rows', err);
        state.loadingMore = false;
        state.moreError = err;
        renderStatus();
      });
  }

  function maybeLoadMore() {
    var box = $('table-scroll');
    if (box.scrollHeight - box.scrollTop - box.clientHeight < LOAD_AHEAD_PX) loadMore();
  }

  function distinctValues(field, filters) {
    return query({ fields: [field], filters: filters, groupby: field }).then(function (rows) {
      return rows
        .map(function (r) { return r[field]; })
        .filter(function (v) { return !isBlank(v); })
        .map(String)
        .sort(collator.compare);
    });
  }

  function loadFilterOptions() {
    multiSelects.forEach(function (ms) { ms.load(); });
    loadMilestoneOptions();
  }

  function loadMilestoneOptions() {
    query({ fields: ['milestone'], groupby: 'milestone' })
      .then(function (rows) {
        var values = [], hasNull = false, hasEmpty = false;
        rows.forEach(function (r) {
          var v = r.milestone;
          if (v === null || v === undefined) hasNull = true;
          else if (v === '') hasEmpty = true;
          else values.push(String(v));
        });
        state.milestoneValues = values.sort(collator.compare);
        state.msBlankKind = hasEmpty && !hasNull ? 'empty' : 'null';
        console.log('[VendorTracking] Milestone values:', values.length, '| blank stored as null:', hasNull, '| as "":', hasEmpty);
        if (!$('ms-filter').hidden) renderMsList();
        checkNotInKeepsBlanks();
      })
      .catch(function (err) { console.error('[VendorTracking] Failed to load Milestone values', err); });
  }

  function checkNotInKeepsBlanks() {
    function count(filters) {
      return query({ fields: ['memberPoNumber'], filters: filters, count: 'memberPoNumber' })
        .then(function (rows) { return rows.length ? Number(rows[0].memberPoNumber) : NaN; });
    }
    Promise.all([count([]), count([quoteColumn('milestone') + ' !in ["__vendor_no_such_value__"]'])])
      .then(function (res) {
        state.notInKeepsBlanks = res[0] === res[1];
        console.log('[VendorTracking] !in keeps blank milestones:', state.notInKeepsBlanks, res);
        if (!$('ms-filter').hidden) renderMsList();
      })
      .catch(function (err) { console.warn('[VendorTracking] Could not check blank-milestone handling', err); });
  }


  function dayKey(v) {
    var s = String(v).trim();
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (m) return m[1] + '-' + m[2] + '-' + m[3];
    m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
    if (m) return m[3] + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2);
    return null;
  }

  var ON_TIME_GRACE_DAYS = 14;

  function addDays(key, days) {
    var p = key.split('-');
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + days));
    return d.toISOString().slice(0, 10);
  }

  function onTimeStats(filters) {
    return query({
      fields: ['headerReqShipDate', 'ata', 'memberPoNumber'],
      filters: filters,
      groupby: ['headerReqShipDate', 'ata'],
      count: 'memberPoNumber'
    }).then(function (rows) {
      var total = 0, onTime = 0, early = 0, late = 0, noAta = 0, textAta = 0, noReq = 0, textValues = {};
      rows.forEach(function (r) {
        var n = Number(r.memberPoNumber) || 0;
        var req = isBlank(r.headerReqShipDate) ? null : dayKey(r.headerReqShipDate);
        var ata = isBlank(r.ata) ? null : dayKey(r.ata);
        if (!req) { noReq += n; return; } 
        if (isBlank(r.ata)) { noAta += n; return; } 
        if (!ata) { textAta += n; textValues[r.ata] = (textValues[r.ata] || 0) + n; return; } 
        total += n;
        if (ata < addDays(req, -ON_TIME_GRACE_DAYS)) early += n;
        else if (ata > addDays(req, ON_TIME_GRACE_DAYS)) late += n;
        else onTime += n;
      });
      console.log('[VendorTracking] On-time breakdown', {
        filters: filters, groups: rows.length, sample: rows.slice(0, 3),
        graceDays: ON_TIME_GRACE_DAYS, counted: total, onTime: onTime, tooEarly: early, late: late, skippedNoReqDate: noReq, skippedNoAta: noAta,
        skippedAtaNotDate: textAta, ataTextValues: textValues
      });
      return { total: total, onTime: onTime };
    });
  }

  function renderKpi(n, label, stats, emptyText) {
    $('kpi-' + n + '-label').textContent = label;
    var value = $('kpi-' + n + '-value');
    var sub = $('kpi-' + n + '-sub');
    var bar = $('kpi-' + n + '-bar');
    var card = value.closest('.kpi-card');
    value.classList.remove('is-muted');
    card.classList.toggle('is-loading', stats === 'loading');
    bar.style.width = '0%';
    if (stats === 'loading') { value.textContent = '…'; sub.textContent = ''; return; }
    if (stats === 'error') { value.textContent = '—'; sub.textContent = 'Could not load'; return; }
    if (!stats) { value.textContent = '—'; value.classList.add('is-muted'); sub.textContent = emptyText || ''; return; }
    if (!stats.total) { value.textContent = '—'; sub.textContent = 'No lines with both a requested ship date and an ATA'; return; }
    var pct = stats.onTime / stats.total * 100;
    bar.style.width = pct.toFixed(1) + '%';
    value.textContent = (pct >= 99.95 || pct < 0.05 ? pct.toFixed(0) : pct.toFixed(1)) + '%';
    sub.textContent = qtyFmt.format(stats.onTime) + ' of ' + qtyFmt.format(stats.total) + ' lines on time';
  }

  var OVERALL_LABEL = 'On-Time Shipping · Overall';

  var KPIS_ENABLED = false;

  function loadOverallKpi() {
    if (!KPIS_ENABLED) return;
    renderKpi(1, OVERALL_LABEL, 'loading');
    onTimeStats([])
      .then(function (s) { renderKpi(1, OVERALL_LABEL, s); })
      .catch(function (err) {
        console.error('[VendorTracking] Failed to load overall on-time %', err);
        renderKpi(1, OVERALL_LABEL, 'error');
      });
  }

  var memberKpiKey = null, memberKpiSeq = 0;

  function memberKpiLabel() {
    var n = pmnFilter.selected.size;
    if (n === 1) return 'On-Time Shipping · ' + Array.from(pmnFilter.selected)[0];
    return 'On-Time Shipping · ' + qtyFmt.format(n) + ' members';
  }

  function updateMemberKpi() {
    if (!KPIS_ENABLED) return;
    var expr = pmnFilter.inExpr();
    var key = expr || '';
    if (key === memberKpiKey) return;
    memberKpiKey = key;
    var seq = ++memberKpiSeq;
    if (!expr) {
      renderKpi(2, 'On-Time Shipping · Member', null, 'Select a parent member to see their rate');
      return;
    }
    if (encodeURIComponent(expr).length > MAX_FILTER_CHARS) {
      renderKpi(2, memberKpiLabel(), null, 'Too many members selected');
      return;
    }
    var label = memberKpiLabel();
    renderKpi(2, label, 'loading');
    onTimeStats([expr])
      .then(function (s) { if (seq === memberKpiSeq) renderKpi(2, label, s); })
      .catch(function (err) {
        if (seq !== memberKpiSeq) return;
        console.error('[VendorTracking] Failed to load member on-time %', err);
        renderKpi(2, label, 'error');
      });
  }


  function renderMsList() {
    var list = $('ms-list');
    if (!state.milestoneValues.length) {
      list.innerHTML = '<li class="po-empty">Loading milestones…</li>';
      return;
    }
    function item(key, label, on, cls) {
      return '<li class="po-item' + (cls ? ' ' + cls : '') + '" role="option" aria-selected="' + on + '" data-ms="' + esc(key) + '">' +
        '<input type="checkbox" tabindex="-1"' + (on ? ' checked' : '') + ' />' +
        '<span>' + esc(label) + '</span></li>';
    }
    list.innerHTML = (state.msHasBlank ? item(MS_BLANK, '(Blank)', state.msBlank, 'po-item--blank') : '') +
      state.milestoneValues.map(function (m) { return item(m, m, state.milestones.has(m)); }).join('');

    var warn = state.msBlank && state.milestones.size > 0 && state.notInKeepsBlanks === false;
    $('ms-note').textContent = warn
      ? 'Domo drops blank rows when (Blank) is combined with other milestones. Select (Blank) on its own to see them.'
      : '';
  }

  function positionMsFilter() {
    var btn = document.querySelector('#grid-head .th-filter');
    var pop = $('ms-filter');
    if (!btn) { closeMsFilter(); return; }
    var r = btn.getBoundingClientRect();
    var left = Math.min(r.left, window.innerWidth - pop.offsetWidth - 8);
    pop.style.left = Math.max(8, left) + 'px';
    pop.style.top = (r.bottom + 6) + 'px';
  }

  function openMsFilter() {
    renderMsList();
    $('ms-filter').hidden = false;
    positionMsFilter();
  }

  function closeMsFilter() { $('ms-filter').hidden = true; }

  function onMilestonesChanged() {
    renderMsList();
    refresh({ recount: true });
    if (!$('ms-filter').hidden) positionMsFilter(); 
  }


  function hasActiveFilters() {
    return multiSelects.some(function (ms) { return ms.isActive(); }) ||
      state.milestones.size > 0 || state.msBlank;
  }

  function updateResetBtn() { $('reset-filters').disabled = !hasActiveFilters(); }


  function describeValues(values) {
    if (values.length <= 3) return values.join(', ');
    return values.slice(0, 2).join(', ') + ' +' + qtyFmt.format(values.length - 2) + ' more';
  }

  function activeFilters() {
    var list = [];
    multiSelects.forEach(function (ms) {
      if (!ms.isActive()) return;
      var values = Array.from(ms.selected).sort(collator.compare);
      list.push({
        id: ms.prefix,
        label: ms.el('trigger').closest('.filter-card').querySelector('.filter-title').textContent,
        value: values.length === ms.values.length ? 'All ' + qtyFmt.format(values.length) : describeValues(values),
        clear: function () { ms.selected.clear(); ms.changed(); }
      });
    });
    if (state.milestones.size || state.msBlank) {
      var ms = Array.from(state.milestones).sort(collator.compare);
      if (state.msBlank) ms.unshift('(Blank)');
      list.push({
        id: 'milestone', label: 'Milestone', value: describeValues(ms),
        clear: function () { state.milestones.clear(); state.msBlank = false; onMilestonesChanged(); }
      });
    }
    return list;
  }

  function filterChipsHtml(filters, removable) {
    return filters.map(function (f) {
      return '<span class="po-chip filter-chip"><span class="filter-chip-name">' + esc(f.label) + ':</span> ' + esc(f.value) +
        (removable ? '<button type="button" data-clear="' + f.id + '" aria-label="Remove ' + esc(f.label) + ' filter">×</button>' : '') +
        '</span>';
    }).join('');
  }

  function renderActiveFilters() {
    var filters = activeFilters();
    $('active-filters').innerHTML = filters.length
      ? '<span class="active-filters-label">Active filters:</span>' + filterChipsHtml(filters, true) +
        '<span class="active-filters-note">These filters also apply to your export.</span>'
      : '<span class="active-filters-label">No filters applied. Showing all rows. Exports will include every row.</span>';
  }

  function resetFilters() {
    multiSelects.forEach(function (ms) { ms.reset(); });
    state.milestones.clear();
    state.msBlank = false;
    closeMsFilter();
    refresh({ recount: true });
  }


  function exportColumnOrder() {
    var viewCols = VIEWS[state.view].columns;
    return viewCols.concat(VIEWS.full.columns.filter(function (k) { return viewCols.indexOf(k) < 0; }));
  }

  function exportSelection() {
    if (!state.exportCols[state.view]) state.exportCols[state.view] = new Set(VIEWS[state.view].columns);
    return state.exportCols[state.view];
  }

  function normName(s) { return String(s).toLowerCase().replace(/\s+/g, ' ').trim(); }

  function currentExportToken() {
    var parts = state.exportQuery.split(',');
    return parts[parts.length - 1].trim();
  }

  function matchExportColumn(token) {
    var t = normName(token);
    var keys = VIEWS.full.columns;
    var exact = keys.filter(function (k) { return normName(COLUMNS[k].label) === t || k.toLowerCase() === t; });
    if (exact.length) return { key: exact[0] };
    var partial = keys.filter(function (k) { return normName(COLUMNS[k].label).indexOf(t) >= 0; });
    return partial.length === 1 ? { key: partial[0] } : { matches: partial };
  }

  function setExportAddMsg(text, isError) {
    var el = $('export-add-msg');
    el.textContent = text || '';
    el.classList.toggle('is-error', !!isError);
  }

  function addTypedColumns() {
    var tokens = state.exportQuery.split(',').map(function (t) { return t.trim(); }).filter(Boolean);
    if (!tokens.length) return;
    var sel = exportSelection();
    var added = 0, unresolved = [], problems = [];
    tokens.forEach(function (t) {
      var m = matchExportColumn(t);
      if (m.key) {
        if (!sel.has(m.key)) { sel.add(m.key); added++; }
        return;
      }
      unresolved.push(t);
      problems.push(m.matches.length
        ? '"' + t + '" matches ' + m.matches.length + ' columns; type the full name'
        : '"' + t + '" not found');
    });
    state.exportQuery = unresolved.join(', ');
    $('export-col-input').value = state.exportQuery;
    var msg = added ? 'Added ' + added + ' column' + (added === 1 ? '' : 's') + '.' : 'No new columns added.';
    setExportAddMsg(problems.length ? msg + ' ' + problems.join('. ') + '.' : msg, problems.length > 0);
    renderExportPanel();
  }

  function renderExportPanel() {
    var sel = exportSelection();
    var order = exportColumnOrder();
    var token = currentExportToken();
    var shown = token
      ? order.filter(function (k) { return normName(COLUMNS[k].label).indexOf(normName(token)) >= 0; })
      : order;
    $('export-cols').innerHTML = shown.length ? shown.map(function (key) {
      var on = sel.has(key);
      return '<li class="po-item" role="option" aria-selected="' + on + '" data-col="' + key + '">' +
        '<input type="checkbox" tabindex="-1"' + (on ? ' checked' : '') + ' />' +
        '<span>' + highlight(COLUMNS[key].label, token) + '</span></li>';
    }).join('') : '<li class="po-empty">No columns match "' + esc(token) + '"</li>';
    $('export-col-count').textContent = sel.size + ' of ' + order.length + ' selected';
    $('export-go').disabled = sel.size === 0;

    document.querySelectorAll('#export-format .radio').forEach(function (label) {
      var input = label.querySelector('input');
      input.checked = input.value === state.exportFormat;
      label.classList.toggle('is-checked', input.checked);
    });

    var rowsText = state.total === null ? '' : qtyFmt.format(state.total) + ' row' + (state.total === 1 ? '' : 's');
    if (state.exportFormat === 'xlsx' && state.total !== null && state.total > XLSX_MAX_ROWS) {
      rowsText += ' (too many for Excel; use CSV)';
    }
    $('export-rows').textContent = rowsText;

    var filters = activeFilters();
    var sortText = state.sort.key
      ? 'Sorted by ' + COLUMNS[state.sort.key].label + (state.sort.dir === 1 ? ' (ascending).' : ' (descending).')
      : '';
    $('export-filters').innerHTML = filters.length
      ? filterChipsHtml(filters, false)
      : '<span class="export-filters-none">None. The export includes every row.</span>';
    $('export-filters-note').textContent = (filters.length
      ? 'Only rows matching these filters are exported. Change the filters on the page to export different rows. '
      : '') + sortText;
  }

  function openExportPanel() {
    setExportAddMsg('');
    renderExportPanel();
    $('export-panel').hidden = false;
    $('export-btn').setAttribute('aria-expanded', 'true');
  }

  function closeExportPanel() {
    $('export-panel').hidden = true;
    $('export-btn').setAttribute('aria-expanded', 'false');
  }


  var exporting = false;
  var XLSX_MAX_ROWS = 1048575; 

  function setExportMsg(text, isError) {
    var el = $('export-msg');
    el.textContent = text || '';
    el.classList.toggle('is-error', !!isError);
  }

  function downloadBlob(fileName, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }


  function csvCell(v, type) {
    if (isBlank(v)) return '';
    var s = type === 'date' ? formatDate(v) : String(v);
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s) && isNaN(Number(s))) s = "'" + s;
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function csvWriter(cols) {
    var parts = ['﻿' + cols.map(function (k) { return csvCell(COLUMNS[k].label, 'text'); }).join(',') + '\r\n']; 
    return {
      ext: '.csv',
      rows: function (batch) {
        if (!batch.length) return;
        parts.push(batch.map(function (r) {
          return cols.map(function (k) { return csvCell(r[k], COLUMNS[k].type); }).join(',');
        }).join('\r\n') + '\r\n');
      },
      finish: function () { return new Blob(parts, { type: 'text/csv;charset=utf-8' }); }
    };
  }


  var encoder = new TextEncoder();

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
    for (var i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ -1) >>> 0;
  }

  function ZipEntry(name, compress) {
    this.name = name;
    this.crc = 0;
    this.size = 0;
    this.csize = 0;
    this.chunks = [];
    this.method = 0;
    if (compress && typeof CompressionStream !== 'undefined') {
      var cs = new CompressionStream('deflate-raw');
      var reader = cs.readable.getReader();
      var self = this;
      this.method = 8;
      this.writer = cs.writable.getWriter();
      this.drained = (function pump() {
        return reader.read().then(function (r) {
          if (r.done) return;
          self.chunks.push(r.value);
          self.csize += r.value.length;
          return pump();
        });
      })();
    }
  }

  ZipEntry.prototype.write = function (text) {
    var bytes = encoder.encode(text);
    this.crc = crc32(this.crc, bytes);
    this.size += bytes.length;
    if (this.size > 0xFFFFFFFF) return Promise.reject(new Error('The Excel file is too large. Export fewer columns or rows, or use CSV.'));
    if (!this.writer) {
      this.chunks.push(bytes);
      this.csize += bytes.length;
      return Promise.resolve();
    }
    return this.writer.write(bytes);
  };

  ZipEntry.prototype.close = function () {
    return this.writer ? this.writer.close().then(function () { return this.drained; }.bind(this)) : Promise.resolve();
  };

  function zipBlob(entries, type) {
    var parts = [], central = [], offset = 0;
    entries.forEach(function (e) {
      var name = encoder.encode(e.name);
      var local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);         
      local.setUint16(8, e.method, true);
      local.setUint16(12, 0x0021, true);    
      local.setUint32(14, e.crc, true);
      local.setUint32(18, e.csize, true);
      local.setUint32(22, e.size, true);
      local.setUint16(26, name.length, true);
      parts.push(local, name);
      parts.push.apply(parts, e.chunks);

      var cd = new DataView(new ArrayBuffer(46));
      cd.setUint32(0, 0x02014b50, true);
      cd.setUint16(4, 20, true);            
      cd.setUint16(6, 20, true);            
      cd.setUint16(10, e.method, true);
      cd.setUint16(14, 0x0021, true);
      cd.setUint32(16, e.crc, true);
      cd.setUint32(20, e.csize, true);
      cd.setUint32(24, e.size, true);
      cd.setUint16(28, name.length, true);
      cd.setUint32(42, offset, true);
      central.push(cd, name);

      offset += 30 + name.length + e.csize;
    });
    var cdSize = central.reduce(function (n, p) { return n + p.byteLength; }, 0);
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, entries.length, true);
    end.setUint16(10, entries.length, true);
    end.setUint32(12, cdSize, true);
    end.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [end]), { type: type });
  }

  function xmlText(v) {
    return String(v)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '') 
      .slice(0, 32767)                                                        
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  var XF_DATE = 1, XF_INT = 2, XF_HEADER = 3;

  function xlsxCell(v, type) {
    if (isBlank(v)) return '<c/>';
    if (type === 'date') {
      var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
      if (m) return '<c s="' + XF_DATE + '"><v>' + (Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000 + 25569) + '</v></c>';
    } else if (type === 'qty' || type === 'dec') {
      if (v !== '' && isFinite(v)) return '<c><v>' + Number(v) + '</v></c>';
    } else if (type === 'id') {
      if (typeof v === 'number' && Number.isSafeInteger(v)) return '<c s="' + XF_INT + '"><v>' + v + '</v></c>';
    }
    return '<c t="inlineStr"><is><t xml:space="preserve">' + xmlText(v) + '</t></is></c>';
  }

  var XLSX_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  var XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

  function xlsxStaticParts(sheetName) {
    var rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    return {
      '[Content_Types].xml': XML_HEAD +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        '</Types>',
      '_rels/.rels': XML_HEAD +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="' + rel + '/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>',
      'xl/workbook.xml': XML_HEAD +
        '<workbook xmlns="' + XLSX_NS + '" xmlns:r="' + rel + '">' +
        '<sheets><sheet name="' + xmlText(sheetName) + '" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels': XML_HEAD +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="' + rel + '/worksheet" Target="worksheets/sheet1.xml"/>' +
        '<Relationship Id="rId2" Type="' + rel + '/styles" Target="styles.xml"/>' +
        '</Relationships>',
      'xl/styles.xml': XML_HEAD +
        '<styleSheet xmlns="' + XLSX_NS + '">' +
        '<numFmts count="1"><numFmt numFmtId="164" formatCode="mm/dd/yyyy"/></numFmts>' +
        '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
        '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
        '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
        '<cellXfs count="4">' +
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
        '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
        '<xf numFmtId="1" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
        '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
        '</cellXfs>' +
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
        '</styleSheet>'
    };
  }

  function xlsxWriter(cols) {
    var sheet = new ZipEntry('xl/worksheets/sheet1.xml', true);
    var rowCount = 0;
    var MIN_WIDTH = { date: 12, id: 15 }; 
    var widths = cols.map(function (k, i) {
      var w = Math.min(50, Math.max(MIN_WIDTH[COLUMNS[k].type] || 10, COLUMNS[k].label.length + 3));
      return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>';
    });

    var started = sheet.write(XML_HEAD +
      '<worksheet xmlns="' + XLSX_NS + '">' +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      '<cols>' + widths.join('') + '</cols><sheetData>' +
      '<row r="1">' + cols.map(function (k) {
        return '<c s="' + XF_HEADER + '" t="inlineStr"><is><t>' + xmlText(COLUMNS[k].label) + '</t></is></c>';
      }).join('') + '</row>');

    return {
      ext: '.xlsx',
      rows: function (batch) {
        rowCount += batch.length;
        if (rowCount > XLSX_MAX_ROWS) {
          return Promise.reject(new Error('Excel holds at most ' + qtyFmt.format(XLSX_MAX_ROWS) + ' rows. Narrow the filters or export as CSV.'));
        }
        if (!batch.length) return started;
        var first = rowCount - batch.length + 2; 
        var xml = batch.map(function (r, i) {
          return '<row r="' + (first + i) + '">' + cols.map(function (k) { return xlsxCell(r[k], COLUMNS[k].type); }).join('') + '</row>';
        }).join('');
        return started.then(function () { return sheet.write(xml); });
      },
      finish: function () {
        return started
          .then(function () { return sheet.write('</sheetData></worksheet>'); })
          .then(function () { return sheet.close(); })
          .then(function () {
            var statics = xlsxStaticParts('Vendor Tracking');
            var entries = Object.keys(statics).map(function (name) {
              var e = new ZipEntry(name, false);
              e.write(statics[name]);
              return e;
            });
            entries.splice(4, 0, sheet); 
            return zipBlob(entries, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
          });
      }
    };
  }


  function exportReport() {
    if (exporting) return;
    var view = VIEWS[state.view];
    var cols = exportColumnOrder().filter(function (k) { return exportSelection().has(k); });
    if (!cols.length) return;
    var format = state.exportFormat;
    var f = currentFilters();
    if (f.tooLarge) { setExportMsg('Too many values selected to export. Narrow the selection.', true); return; }
    if (f.pending) { setExportMsg('Filters are still updating. Try again in a moment.', true); return; }
    if (format === 'xlsx' && state.total !== null && state.total > XLSX_MAX_ROWS) {
      setExportMsg(qtyFmt.format(state.total) + ' rows is more than Excel can hold. Narrow the filters or use CSV.', true);
      return;
    }

    closeExportPanel();
    exporting = true;
    $('export-btn').disabled = true;
    setExportMsg('Preparing export…');

    var orderby = state.sort.key ? { key: state.sort.key, dir: state.sort.dir === 1 ? 'ascending' : 'descending' } : null;
    var total = state.total;
    var writer = format === 'xlsx' ? xlsxWriter(cols) : csvWriter(cols);
    var exported = 0;

    function fetchBatch(offset) {
      return query({ fields: cols, filters: f.filters, orderby: orderby, offset: offset, limit: EXPORT_BATCH })
        .then(function (batch) {
          return Promise.resolve(writer.rows(batch)).then(function () {
            exported += batch.length;
            setExportMsg('Exporting… ' + qtyFmt.format(exported) +
              (total ? ' of ' + qtyFmt.format(total) : '') + ' rows');
            if (batch.length < EXPORT_BATCH) return;
            return fetchBatch(offset + EXPORT_BATCH);
          });
        });
    }

    fetchBatch(0)
      .then(function () {
        if (format === 'xlsx') setExportMsg('Building Excel file…');
        return writer.finish();
      })
      .then(function (blob) {
        var stamp = new Date().toISOString().slice(0, 10);
        downloadBlob(view.fileName + '-' + stamp + writer.ext, blob);
        var nFilters = activeFilters().length;
        setExportMsg('Exported ' + qtyFmt.format(exported) + ' rows' + (nFilters
          ? ' matching ' + nFilters + ' filter' + (nFilters === 1 ? '' : 's') + '.'
          : ' (no filters).'));
      })
      .catch(function (err) {
        console.error('[VendorTracking] Export failed', err);
        setExportMsg('Export failed. ' + (err && err.message ? err.message : ''), true);
      })
      .then(function () {
        exporting = false;
        $('export-btn').disabled = false;
      });
  }


  function bindEvents() {
    document.querySelectorAll('.tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        if (state.view === tab.dataset.view) return;
        state.view = tab.dataset.view;
        if (state.sort.key && VIEWS[state.view].columns.indexOf(state.sort.key) < 0) state.sort.key = null;
        document.querySelectorAll('.tab').forEach(function (t) {
          var on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', String(on));
        });
        $('table-scroll').scrollLeft = 0;
        state.rows = [];
        refresh();
      });
    });

    multiSelects.forEach(function (ms) { ms.bind(); });

    $('grid-head').addEventListener('click', function (e) {
      if (e.target.closest('.th-filter')) {
        if ($('ms-filter').hidden) openMsFilter(); else closeMsFilter();
        return; 
      }
      var th = e.target.closest('th[data-key]');
      if (!th) return;
      var key = th.dataset.key;
      if (state.sort.key === key) {
        if (state.sort.dir === 1) state.sort.dir = -1;
        else state.sort.key = null; 
      } else {
        state.sort = { key: key, dir: 1 };
      }
      refresh();
    });

    $('ms-list').addEventListener('click', function (e) {
      var item = e.target.closest('.po-item');
      if (!item) return;
      var m = item.dataset.ms;
      if (m === MS_BLANK) state.msBlank = !state.msBlank;
      else if (state.milestones.has(m)) state.milestones.delete(m);
      else state.milestones.add(m);
      onMilestonesChanged();
    });
    $('ms-select-all').addEventListener('click', function () {
      state.milestones = new Set(state.milestoneValues);
      state.msBlank = state.msHasBlank;
      onMilestonesChanged();
    });
    $('ms-clear').addEventListener('click', function () {
      state.milestones.clear();
      state.msBlank = false;
      onMilestonesChanged();
    });
    document.addEventListener('mousedown', function (e) {
      if ($('ms-filter').hidden) return;
      if ($('ms-filter').contains(e.target) || e.target.closest('.th-filter')) return;
      closeMsFilter();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('ms-filter').hidden) closeMsFilter();
    });
    function followMsFilter() { if (!$('ms-filter').hidden) positionMsFilter(); }
    $('table-scroll').addEventListener('scroll', followMsFilter);              
    window.addEventListener('scroll', followMsFilter, { passive: true });      
    window.addEventListener('resize', function () {
      if (!$('ms-filter').hidden) positionMsFilter();
    });

    $('reset-filters').addEventListener('click', resetFilters);

    $('active-filters').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-clear]');
      if (!btn) return;
      activeFilters().forEach(function (f) { if (f.id === btn.dataset.clear) f.clear(); });
    });

    $('export-btn').addEventListener('click', function () {
      if ($('export-panel').hidden) openExportPanel(); else closeExportPanel();
    });
    $('export-format').addEventListener('change', function (e) {
      if (e.target.name !== 'export-format') return;
      state.exportFormat = e.target.value;
      renderExportPanel();
    });
    $('export-col-input').addEventListener('input', function (e) {
      state.exportQuery = e.target.value;
      renderExportPanel();
    });
    $('export-col-input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); addTypedColumns(); }
    });
    $('export-col-add').addEventListener('click', addTypedColumns);
    $('export-cols').addEventListener('click', function (e) {
      var item = e.target.closest('.po-item');
      if (!item) return;
      var sel = exportSelection();
      var key = item.dataset.col;
      if (sel.has(key)) sel.delete(key); else sel.add(key);
      renderExportPanel();
    });
    $('export-cols-all').addEventListener('click', function () {
      state.exportCols[state.view] = new Set(exportColumnOrder());
      renderExportPanel();
    });
    $('export-cols-view').addEventListener('click', function () {
      state.exportCols[state.view] = new Set(VIEWS[state.view].columns);
      renderExportPanel();
    });
    $('export-cols-clear').addEventListener('click', function () {
      state.exportCols[state.view] = new Set();
      renderExportPanel();
    });
    $('export-cancel').addEventListener('click', function () { closeExportPanel(); $('export-btn').focus(); });
    $('export-go').addEventListener('click', exportReport);
    document.addEventListener('mousedown', function (e) {
      if ($('export-panel').hidden) return;
      if ($('export-panel').contains(e.target) || $('export-btn').contains(e.target)) return;
      closeExportPanel();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('export-panel').hidden) { closeExportPanel(); $('export-btn').focus(); }
    });

    $('table-scroll').addEventListener('scroll', maybeLoadMore, { passive: true });
    window.addEventListener('resize', maybeLoadMore);

    $('grid-state').addEventListener('click', function (e) {
      if (e.target.closest('#grid-reset')) resetFilters();
    });
  }


  var METADATA_URLS = [
    '/domo/datasources/v1/' + DATASET_ID,
    '/domo/datasets/v1/' + DATASET_ID
  ];
  var UPDATED_FIELDS = ['lastUpdated', 'dataLastUpdated', 'lastTouched', 'updatedAt'];

  function parseUpdated(meta) {
    if (!meta || typeof meta !== 'object') return null;
    for (var i = 0; i < UPDATED_FIELDS.length; i++) {
      var v = meta[UPDATED_FIELDS[i]];
      if (v === null || v === undefined || v === '') continue;
      var d = new Date(typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : v);
      if (!isNaN(d.getTime())) return d;
    }
    return null;
  }

  function loadDataUpdated(i) {
    i = i || 0;
    if (i >= METADATA_URLS.length) return;
    domo.get(METADATA_URLS[i]).then(function (meta) {
      var d = parseUpdated(meta);
      if (!d) return loadDataUpdated(i + 1);
      var el = $('data-updated-time');
      el.dateTime = d.toISOString();
      el.textContent = d.toLocaleString(undefined, {
        month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit'
      });
      el.title = d.toString();
      $('data-updated').hidden = false;
    }, function () { loadDataUpdated(i + 1); });
  }

  bindEvents();
  loadDataUpdated();
  loadOverallKpi();
  multiSelects.forEach(function (ms) { ms.renderTrigger(); });
  loadFilterOptions();
  refresh({ recount: true });
})();
