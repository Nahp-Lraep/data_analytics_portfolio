var unitOptions = document.getElementById('unit-options');
var reportTitle = document.getElementById('report-title');
var programOptions = document.getElementById('program-options');
var programMessage = document.getElementById('program-message');
var programFilter = document.getElementById('program-filter');
var programFilterToggle = document.getElementById('program-filter-toggle');
var programFilterPanel = document.getElementById('program-filter-panel');
var programFilterSummary = document.getElementById('program-filter-summary');
var programSelectAll = document.getElementById('program-select-all');
var programClearAll = document.getElementById('program-clear-all');
var programOnlyMatches = document.getElementById('program-only-matches');
var programSearch = document.getElementById('program-search');
var programSearchResult = document.getElementById('program-search-result');
var programDraftSummary = document.getElementById('program-draft-summary');
var programApply = document.getElementById('program-apply');
var filterStatus = document.getElementById('filter-status');
var tableContainer = document.getElementById('table-container');
var itemsContainer = document.getElementById('items-container');
var itemsScope = document.getElementById('items-scope');
var dateFilter = document.getElementById('date-filter');
var dateStart = document.getElementById('date-start');
var dateEnd = document.getElementById('date-end');
var dateReset = document.getElementById('date-reset');
var itemFilter = document.getElementById('item-filter');
var itemFilterToggle = document.getElementById('item-filter-toggle');
var itemFilterPanel = document.getElementById('item-filter-panel');
var itemFilterSummary = document.getElementById('item-filter-summary');
var itemFilterOptions = document.getElementById('item-filter-options');
var itemSelectAll = document.getElementById('item-select-all');
var itemClearAll = document.getElementById('item-clear-all');
var itemOnlyMatches = document.getElementById('item-only-matches');
var itemSearchResult = document.getElementById('item-search-result');
var itemDraftSummary = document.getElementById('item-draft-summary');
var itemSearch = document.getElementById('item-search');
var itemApply = document.getElementById('item-apply');
var resetFiltersButton = document.getElementById('reset-filters');
var exportMenu = document.getElementById('export-menu');
var exportToggle = document.getElementById('export-toggle');
var exportPanel = document.getElementById('export-panel');
var exportFilters = document.getElementById('export-filters');
var exportBadge = document.getElementById('export-badge');
var exportProgramAlert = document.getElementById('export-program-alert');
var exportStatus = document.getElementById('export-status');
var exportDownload = document.getElementById('export-download');
var exportTableInputs = document.querySelectorAll('input[name="export-table"]');
var exportFormatInputs = document.querySelectorAll('input[name="export-format"]');
var measureInputs = document.querySelectorAll('input[name="measure"]');
var brandInputs = document.querySelectorAll('input[name="brand-scope"]');
var viewStatus = document.getElementById('view-status');
var unitsTitle = document.getElementById('units-title');
var itemsTitle = document.getElementById('items-title');
var membersTitle = document.getElementById('members-title');
var membersContainer = document.getElementById('members-container');
var memberMessage = document.getElementById('member-message');
var memberFilter = document.getElementById('member-filter');
var memberFilterToggle = document.getElementById('member-filter-toggle');
var memberFilterPanel = document.getElementById('member-filter-panel');
var memberFilterSummary = document.getElementById('member-filter-summary');
var memberOptions = document.getElementById('member-options');
var memberSelectAll = document.getElementById('member-select-all');
var memberClearAll = document.getElementById('member-clear-all');
var memberOnlyMatches = document.getElementById('member-only-matches');
var memberSearch = document.getElementById('member-search');
var memberSearchResult = document.getElementById('member-search-result');
var memberDraftSummary = document.getElementById('member-draft-summary');
var memberApply = document.getElementById('member-apply');
var membersSection = document.getElementById('members-section');
var membersToggle = document.getElementById('members-toggle');
var membersToggleText = document.getElementById('members-toggle-text');
var membersBody = document.getElementById('members-body');
var exportMembersHint = document.getElementById('export-members-hint');
var itemsSection = document.getElementById('items-section');
var itemsToggle = document.getElementById('items-toggle');
var itemsToggleText = document.getElementById('items-toggle-text');
var itemsBody = document.getElementById('items-body');
var exportItemsHint = document.getElementById('export-items-hint');
var itemsOpen = false;

var LANDING_URL = '../index.html';
document.getElementById('home').addEventListener('click', function() {
  window.location.href = LANDING_URL;
});

var REQUEST_TIMEOUT_MS = 30000;
var MONTH_ORDER = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
var LINE_FILTER = "`Line Type` = 'Invoice'";
var DEFAULT_BUSINESS_UNIT = 'Sporting Goods';

var itemIdField;
var itemDescriptionField;
var DOLLAR_FIELD_NAMES = ['sales', 'netsales', 'totalsales', 'salesamount', 'salesdollars', 'extendedsales',
  'extendedprice', 'extprice', 'extendedamount', 'extamount', 'invoiceamount', 'netamount', 'lineamount',
  'linetotal', 'revenue', 'netrevenue', 'dollars', 'amount'];
var PRIVATE_BRAND_FIELD_NAMES = ['abcprivatebrand'];
var dollarField = null;
var privateBrandField = null;

var valuesByProgram = {};
var programEntries = [];
var itemEntries = [];
var unitEntries = [];
var businessUnits = [];
var selectedUnit = DEFAULT_BUSINESS_UNIT;
var unitRequestId = 0;
var dataLoaded = false;
var measure = 'units';
var brandScope = 'all';
var months = [];
var programs = [];
var programSelection = null;
var programDraft = null;
var programSort = { direction: 'desc' };
var itemSort = { direction: 'desc' };
var itemSelection = null;
var draftSelection = null;
var availableItems = [];
var requestId = 0;

var MEMBER_FIELD = 'Parent Member Name';
var MEMBER_TRIMMED_SQL = 'TRIM(`Parent Member Name`)';
var MEMBER_BLANK_SQL = "(`Parent Member Name` IS NULL OR TRIM(`Parent Member Name`) = '')";
var memberFieldPresent = true;
var memberNames = [];
var memberSelection = null;
var memberDraft = null;
var memberOptionsBuilt = false;
var memberOptionsRequestId = 0;
var memberOptionsSql = null;
var memberOptionsReady = false;
var memberOptionsPromise = Promise.resolve(false);
var memberEntries = [];
var memberMonths = [];
var memberDataLoaded = false;
var memberRowsRequestId = 0;
var membersOpen = false;
var memberRowsSql = null;
var memberSort = { direction: 'desc' };

var tableExports = {};
function measureLabel(m) {
  return (m || measure) === 'dollars' ? 'Sales $' : 'Units';
}

function tableTitle(containerId, m) {
  return measureLabel(m) + (containerId === 'items-container' ? ' by Month by Item'
    : containerId === 'members-container' ? ' by Month by Member' : ' by Month');
}

function sheetName(containerId, m) {
  return measureLabel(m) + (containerId === 'items-container' ? ' by Item'
    : containerId === 'members-container' ? ' by Member' : ' by Month');
}

function memberLabel(name) {
  return name || '(blank)';
}

function rangeLabel(m) {
  return ((m || measure) === 'dollars' ? '$' : 'Unit') + ' Range in Row (Low → High)';
}

function brandLabel() {
  return brandScope === 'private' ? 'Private brands' : 'All brands';
}
var EXCELJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
var excelJsPromise = null;
var exporting = false;

function formatIsoDate(date) {
  var month = String(date.getMonth() + 1).padStart(2, '0');
  var day = String(date.getDate()).padStart(2, '0');
  return date.getFullYear() + '-' + month + '-' + day;
}

function addDays(isoDate, days) {
  var parts = isoDate.split('-').map(Number);
  return formatIsoDate(new Date(parts[0], parts[1] - 1, parts[2] + days));
}

function setLast365Days() {
  var today = formatIsoDate(new Date());
  dateEnd.value = today;
  dateStart.value = addDays(today, -364);
}

var HEAT_STOPS = [
  [242, 139, 130],
  [251, 188, 113],
  [253, 230, 138],
  [134, 209, 154]
];

function heatRgb(ratio) {
  var scaled = Math.min(Math.max(ratio, 0), 1) * (HEAT_STOPS.length - 1);
  var index = Math.min(Math.floor(scaled), HEAT_STOPS.length - 2);
  var t = scaled - index;
  var from = HEAT_STOPS[index];
  var to = HEAT_STOPS[index + 1];
  return from.map(function(channel, i) {
    return Math.round(channel + (to[i] - channel) * t);
  });
}

function heatColor(ratio) {
  return 'rgb(' + heatRgb(ratio).join(', ') + ')';
}

function toArgb(rgb) {
  return 'FF' + rgb.map(function(channel) {
    return channel.toString(16).padStart(2, '0');
  }).join('').toUpperCase();
}

function formatUnits(value) {
  return Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function formatValue(value, m) {
  if ((m || measure) === 'dollars') {
    return Number(value || 0).toLocaleString(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  }
  return formatUnits(value);
}

function isPrivateBrandValue(value) {
  var text = String(value == null ? '' : value).trim().toLowerCase();
  return text === 'yes' || text === 'y';
}

function monthRank(month) {
  var index = MONTH_ORDER.indexOf(month.slice(0, 3));
  return index === -1 ? MONTH_ORDER.length : index;
}

function compareMonths(a, b) {
  return monthRank(a) - monthRank(b) || a.localeCompare(b);
}

function showMessage(container, message, isError) {
  delete tableExports[container.id];
  syncExportMenu();
  container.replaceChildren();
  var element = document.createElement('p');
  element.className = 'filter-message';
  element.textContent = message;
  if (isError) {
    element.setAttribute('role', 'alert');
  }
  container.appendChild(element);
}

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise(function(resolve, reject) {
      setTimeout(function() {
        reject(new Error('Timed out after ' + ms / 1000 + ' seconds waiting for DailySalesRecap.'));
      }, ms);
    })
  ]);
}

function runSql(sql) {
  return withTimeout(domo.post('/sql/v1/DailySalesRecap', sql, { contentType: 'text/plain' }), REQUEST_TIMEOUT_MS)
    .then(function(result) {
      if (!result || !Array.isArray(result.columns) || !Array.isArray(result.rows)) {
        throw new Error('Unexpected response from the Domo SQL API.');
      }
      return result;
    });
}

function normalizeFieldName(fieldName) {
  return fieldName.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function findColumn(columns, acceptedNames) {
  for (var n = 0; n < acceptedNames.length; n += 1) {
    for (var i = 0; i < columns.length; i += 1) {
      if (normalizeFieldName(columns[i]) === acceptedNames[n] && columns[i].indexOf('`') === -1) {
        return columns[i];
      }
    }
  }
  return null;
}

function fetchFields() {
  return runSql('SELECT * FROM DailySalesRecap LIMIT 1').then(function(result) {
    var fields = {
      columns: result.columns,
      itemIdField: findColumn(result.columns, ['abcitemid', 'abciitemid']),
      itemDescriptionField: findColumn(result.columns, ['itemdescription']),
      dollarField: findColumn(result.columns, DOLLAR_FIELD_NAMES),
      privateBrandField: findColumn(result.columns, PRIVATE_BRAND_FIELD_NAMES)
    };
    if (!fields.itemIdField || !fields.itemDescriptionField) {
      throw new Error('The dataset must include ABC Item ID and Item Description fields. Found: ' +
        result.columns.join(', '));
    }
    return fields;
  });
}

function applyFields(fields) {
  itemIdField = fields.itemIdField;
  itemDescriptionField = fields.itemDescriptionField;
  dollarField = fields.dollarField;
  privateBrandField = fields.privateBrandField;
  memberFieldPresent = fields.columns.indexOf(MEMBER_FIELD) !== -1;
  console.info('AutoSeasonality columns: $ = ' + (dollarField || '(none)') +
    ', private brand = ' + (privateBrandField || '(none)'));
  syncViewToggles(fields.columns);
}

function sameFields(a, b) {
  return ['itemIdField', 'itemDescriptionField', 'dollarField', 'privateBrandField'].every(function(key) {
    return a[key] === b[key];
  });
}

var FIELD_CACHE_KEY = 'autoseasonality.fields.v1';

function readCachedFields() {
  try {
    var fields = JSON.parse(localStorage.getItem(FIELD_CACHE_KEY));
    return fields && fields.itemIdField && fields.itemDescriptionField && Array.isArray(fields.columns) ? fields : null;
  } catch (error) {
    return null;
  }
}

function writeCachedFields(fields) {
  try {
    localStorage.setItem(FIELD_CACHE_KEY, JSON.stringify(fields));
  } catch (error) {
  }
}

function syncViewToggles(columns) {
  measureInputs.forEach(function(input) {
    input.disabled = input.value === 'dollars' && !dollarField;
  });
  brandInputs.forEach(function(input) {
    input.disabled = input.value === 'private' && !privateBrandField;
  });
  measureInputs[0].closest('fieldset').title = dollarField ? '$ from column: ' + dollarField : '';
  brandInputs[0].closest('fieldset').title = privateBrandField ? 'Private brand from column: ' + privateBrandField : '';

  var missing = [];
  if (!dollarField) {
    missing.push('a sales $ column');
  }
  if (!privateBrandField) {
    missing.push('a private brand column');
  }
  viewStatus.hidden = missing.length === 0;
  viewStatus.textContent = missing.length === 0 ? '' : 'Could not find ' + missing.join(' or ') +
    ' in DailySalesRecap. Columns: ' + columns.join(', ');
}

function quoteField(field) {
  return '`' + field + '`';
}

function measureSelect() {
  return 'SUM(`Units`) AS `Total Units`' +
    (dollarField ? ', SUM(' + quoteField(dollarField) + ') AS `Total Dollars`' : '');
}

function brandSelect() {
  return privateBrandField ? quoteField(privateBrandField) + ' AS `Brand Flag`, ' : '';
}

function brandGroup() {
  return privateBrandField ? ', ' + quoteField(privateBrandField) : '';
}

function dateCondition(start, end) {
  if (!ISO_DATE.test(start) || !ISO_DATE.test(end)) {
    throw new Error('Invalid date range.');
  }
  return "`Date` >= '" + start + "' AND `Date` < '" + addDays(end, 1) + "'";
}

function unitCondition() {
  return '`Business Unit` = \'' + selectedUnit.replace(/'/g, "''") + '\'';
}

function sqlString(text) {
  return "'" + String(text).replace(/'/g, "''") + "'";
}

function memberMatchSql(names) {
  var named = names.filter(function(name) {
    return name !== '';
  });
  var parts = [];
  if (named.length > 0) {
    parts.push(MEMBER_TRIMMED_SQL + ' IN (' + named.map(sqlString).join(', ') + ')');
  }
  if (names.indexOf('') !== -1) {
    parts.push(MEMBER_BLANK_SQL);
  }
  return '(' + parts.join(' OR ') + ')';
}

function memberCondition() {
  if (memberSelection === null) {
    return '';
  }
  var picked = Array.from(memberSelection);
  var left = memberNames.filter(function(name) {
    return !memberSelection.has(name);
  });
  if (picked.length <= left.length || left.length === 0) {
    return ' AND ' + memberMatchSql(picked);
  }
  return left.indexOf('') !== -1
    ? ' AND NOT ' + memberMatchSql(left)
    : ' AND (' + MEMBER_BLANK_SQL + ' OR NOT ' + memberMatchSql(left) + ')';
}

function buildItemSql(start, end) {
  var id = quoteField(itemIdField);
  var description = quoteField(itemDescriptionField);
  return 'SELECT `Program Name`, ' + id + ' AS `Item ID`, ' + description + ' AS `Item Description`, ' +
    '`Month Short Name`, ' + brandSelect() + measureSelect() + ' ' +
    'FROM DailySalesRecap ' +
    'WHERE ' + unitCondition() + ' AND ' + LINE_FILTER + ' AND ' + dateCondition(start, end) + memberCondition() + ' ' +
    'GROUP BY `Program Name`, ' + id + ', ' + description + ', `Month Short Name`' + brandGroup();
}

function buildUnitSql(start, end) {
  return 'SELECT `Business Unit`, ' + brandSelect() + measureSelect() + ' ' +
    'FROM DailySalesRecap ' +
    'WHERE ' + LINE_FILTER + ' AND ' + dateCondition(start, end) + memberCondition() + ' ' +
    'GROUP BY `Business Unit`' + brandGroup();
}

function buildMemberSql(start, end) {
  return 'SELECT `Parent Member Name` AS `Member Name`, `Month Short Name`, ' + brandSelect() + measureSelect() + ' ' +
    'FROM DailySalesRecap ' +
    'WHERE ' + unitCondition() + ' AND ' + LINE_FILTER + ' AND ' + dateCondition(start, end) + ' ' +
    'GROUP BY `Parent Member Name`, `Month Short Name`' + brandGroup();
}

function buildMemberOptionsSql(start, end) {
  return 'SELECT `Parent Member Name` FROM DailySalesRecap ' +
    'WHERE ' + LINE_FILTER + ' AND ' + dateCondition(start, end) + ' ' +
    'GROUP BY `Parent Member Name`';
}

function entryValue(entry) {
  return measure === 'dollars' ? entry.dollars : entry.units;
}

function inBrandScope(entry) {
  return brandScope === 'all' || entry.isPrivate;
}

function rowTotal(byMonth, monthList) {
  return (monthList || months).reduce(function(sum, month) {
    return sum + (byMonth[month] || 0);
  }, 0);
}

function updateFilterStatus() {
  var visible = selectedPrograms();
  var total = visible.reduce(function(sum, program) {
    return sum + rowTotal(valuesByProgram[program]);
  }, 0);
  filterStatus.textContent = 'Showing ' + formatValue(total) +
    (measure === 'dollars' ? ' in ' + selectedUnit + ' Invoice sales' : ' ' + selectedUnit + ' Invoice units') +
    (brandScope === 'private' ? ' (private brands only)' : '') +
    (programSelection === null ? ' across ' + programs.length + ' programs'
      : visible.length === 1 ? ' for ' + visible[0] : ' for ' + visible.length + ' of ' + programs.length + ' programs') +
    (memberSelection === null ? '' : ', member: ' + memberFilterText()) +
    ', ' + dateStart.value + ' to ' + dateEnd.value + '.';
}

function formatCompact(value) {
  var options = { notation: 'compact', maximumFractionDigits: 1 };
  if (measure === 'dollars') {
    options.style = 'currency';
    options.currency = 'USD';
  }
  return Number(value || 0).toLocaleString(undefined, options);
}

function syncUnitText() {
  reportTitle.textContent = selectedUnit + ' Month-by-Month Performance';
  document.title = reportTitle.textContent;
}

function selectUnit(unit) {
  selectedUnit = unit;
  programSelection = null;
  programDraft = null;
  itemSelection = null;
  draftSelection = null;
  syncUnitText();
  loadUnits();
  loadMemberRows();
}

function addUnitTab(unit, total) {
  var label = document.createElement('label');
  label.className = 'unit-tab';
  label.title = unit + ': ' + formatValue(total) + (measure === 'dollars' ? '' : ' units');

  var input = document.createElement('input');
  input.type = 'radio';
  input.name = 'business-unit';
  input.value = unit;
  input.checked = unit === selectedUnit;
  input.addEventListener('change', function() {
    if (input.checked) {
      selectUnit(unit);
    }
  });

  var face = document.createElement('span');
  face.className = 'tab-face';
  face.appendChild(createCell('span', unit, 'tab-name'));
  face.appendChild(createCell('span', formatCompact(total), 'tab-value'));
  label.appendChild(input);
  label.appendChild(face);
  unitOptions.appendChild(label);
}

function renderUnitTabs() {
  var totals = {};
  businessUnits.forEach(function(unit) {
    totals[unit] = 0;
  });
  unitEntries.forEach(function(entry) {
    if (inBrandScope(entry)) {
      totals[entry.unit] += entryValue(entry);
    }
  });
  unitOptions.replaceChildren();
  businessUnits.forEach(function(unit) {
    addUnitTab(unit, totals[unit]);
  });
}

function isProgramSelected(program) {
  return isSelectedIn(programSelection, program);
}

function selectedPrograms(selection) {
  var current = selection === undefined ? programSelection : selection;
  return programs.filter(function(program) {
    return isSelectedIn(current, program);
  });
}

function programFilterText() {
  if (programSelection === null) {
    return 'All programs';
  }
  var list = selectedPrograms();
  return list.length === 1 ? list[0] : list.length + ' programs';
}

function showProgramMessage(message, isError) {
  setProgramFilterOpen(false);
  programFilter.hidden = true;
  programMessage.hidden = false;
  programMessage.textContent = message;
  programMessage.toggleAttribute('role', false);
  if (isError) {
    programMessage.setAttribute('role', 'alert');
  }
}

function renderProgramFilter() {
  var fragment = document.createDocumentFragment();
  programs.forEach(function(program) {
    var label = document.createElement('label');
    label.className = 'dropdown-option';
    label.dataset.search = program.toLowerCase();

    var checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = program;
    checkbox.addEventListener('change', function() {
      var next = programDraft === null ? new Set(programs) : new Set(programDraft);
      if (checkbox.checked) {
        next.add(program);
      } else {
        next.delete(program);
      }
      setProgramDraft(next);
    });

    label.appendChild(checkbox);
    label.appendChild(createCell('span', program, 'option-text'));
    fragment.appendChild(label);
  });
  var emptyMessage = createCell('p', 'No programs match your search.', 'filter-message dropdown-empty');
  emptyMessage.hidden = true;
  fragment.appendChild(emptyMessage);
  programOptions.replaceChildren(fragment);

  programMessage.hidden = true;
  programFilter.hidden = false;
  programDraft = programSelection;
  applyProgramSearch();
  syncProgramFilter();
}

function programQuery() {
  return programSearch.value.trim().toLowerCase();
}

function visiblePrograms() {
  var query = programQuery();
  return query
    ? programs.filter(function(program) {
        return program.toLowerCase().indexOf(query) !== -1;
      })
    : programs;
}

function applyProgramSearch() {
  var query = programQuery();
  var anyVisible = false;
  programOptions.querySelectorAll('.dropdown-option').forEach(function(option) {
    var match = !query || option.dataset.search.indexOf(query) !== -1;
    option.hidden = !match;
    anyVisible = anyVisible || match;
  });
  var emptyMessage = programOptions.querySelector('.dropdown-empty');
  if (emptyMessage) {
    emptyMessage.hidden = anyVisible;
  }
  programSelectAll.textContent = query ? 'Select matches' : 'Select all';
  programClearAll.textContent = query ? 'Clear matches' : 'Clear';
  programOnlyMatches.hidden = !query;
  var matchCount = query ? visiblePrograms().length : 0;
  programSearchResult.textContent = query
    ? matchCount + ' program' + (matchCount === 1 ? '' : 's') + ' match "' + programSearch.value.trim() + '"'
    : '';
}

function selectOnlyMatchingPrograms() {
  var matches = visiblePrograms();
  if (!programQuery() || matches.length === 0) {
    return;
  }
  setProgramDraft(new Set(matches));
  programSearchResult.textContent = 'Selected only the ' + matches.length + ' matching program' +
    (matches.length === 1 ? '' : 's') + '. Click Apply to update the table.';
}

function setProgramDraft(selection) {
  if (selection !== null && programs.every(function(program) {
    return selection.has(program);
  })) {
    selection = null;
  }
  programDraft = selection;
  syncProgramFilter();
}

function syncProgramFilter() {
  var filtered = programSelection !== null;
  programFilterSummary.textContent = programFilterText();
  programFilterToggle.title = filtered ? selectedPrograms().join(', ') : '';
  programFilterToggle.classList.toggle('is-filtered', filtered);

  var draftCount = selectedPrograms(programDraft).length;
  programDraftSummary.textContent = programDraft === null
    ? 'All programs (' + programs.length + ')'
    : draftCount === 0 ? 'Choose at least one program' : draftCount + ' of ' + programs.length + ' selected';
  programApply.disabled = draftCount === 0;
  programOptions.querySelectorAll('input[type="checkbox"]').forEach(function(checkbox) {
    checkbox.checked = isSelectedIn(programDraft, checkbox.value);
  });
}

function setProgramFilterOpen(open) {
  programDraft = programSelection;
  programSearch.value = '';
  applyProgramSearch();
  syncProgramFilter();
  programFilterPanel.hidden = !open;
  programFilterToggle.setAttribute('aria-expanded', String(open));
  if (open) {
    programSearch.focus();
  }
}

function applyProgramSelection() {
  programSelection = programDraft;
  setProgramFilterOpen(false);
  programFilterToggle.focus();
  updateFilterStatus();
  refreshItemFilter();
  renderItemTable();
  syncExportMenu();
}

function createCell(tag, text, className) {
  var cell = document.createElement(tag);
  cell.textContent = text;
  if (className) {
    cell.className = className;
  }
  return cell;
}

function createLegendEnd(caption, value, className) {
  var end = createCell('span', '', 'row-legend-end ' + className);
  end.appendChild(createCell('span', caption, 'row-legend-caption'));
  end.appendChild(createCell('span', formatValue(value), 'row-legend-value'));
  return end;
}

function createRowLegend(rowMin, rowMax) {
  var legend = document.createElement('span');
  legend.className = 'row-legend';
  if (rowMax > rowMin) {
    var noun = measure === 'dollars' ? '' : ' units';
    legend.setAttribute('aria-label', 'Color scale from ' + formatValue(rowMin) + noun +
      ' (red) to ' + formatValue(rowMax) + noun + ' (green)');
    legend.appendChild(createLegendEnd('Low', rowMin, 'row-legend-low'));
    var bar = createCell('span', '', 'heat-legend-bar row-legend-bar');
    bar.setAttribute('aria-hidden', 'true');
    legend.appendChild(bar);
    legend.appendChild(createLegendEnd('High', rowMax, 'row-legend-high'));
  } else {
    legend.appendChild(createCell('span', 'Same every month', 'row-legend-value'));
  }
  return legend;
}

function quarterOf(month) {
  var index = MONTH_ORDER.indexOf(month);
  return index === -1 ? '' : 'Q' + (Math.floor(index / 3) + 1);
}

function quarterGroups(monthList) {
  var groups = [];
  monthList.forEach(function(month) {
    var label = quarterOf(month);
    var last = groups[groups.length - 1];
    if (last && last.label === label) {
      last.count += 1;
    } else {
      groups.push({ label: label, count: 1 });
    }
  });
  return groups;
}

function startsQuarter(index, monthList) {
  var list = monthList || months;
  return index > 0 && quarterOf(list[index]) !== quarterOf(list[index - 1]);
}

function createTotalHeader(container, sortState, rerender) {
  var th = document.createElement('th');
  th.className = 'number total';
  th.setAttribute('aria-sort', sortState.direction === 'desc' ? 'descending' : 'ascending');

  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'sort-button';
  button.textContent = 'Total ' + (sortState.direction === 'desc' ? '▼' : '▲');
  button.title = 'Sort by Total, ' + (sortState.direction === 'desc' ? 'switch to ascending' : 'switch to descending');
  button.addEventListener('click', function() {
    sortState.direction = sortState.direction === 'desc' ? 'asc' : 'desc';
    rerender();
    var nextButton = container.querySelector('.sort-button');
    if (nextButton) {
      nextButton.focus();
    }
  });
  th.appendChild(button);
  return th;
}

function renderPivotTable(options) {
  var monthList = options.months || months;
  var direction = options.sortState.direction === 'desc' ? -1 : 1;
  var rows = options.rows.map(function(row) {
    return { labels: row.labels, byMonth: row.byMonth, total: rowTotal(row.byMonth, monthList) };
  }).sort(function(a, b) {
    return direction * (a.total - b.total) || a.labels.join(' ').localeCompare(b.labels.join(' '));
  });

  var table = document.createElement('table');
  table.className = 'units-table';

  var caption = document.createElement('caption');
  caption.className = 'visually-hidden';
  caption.textContent = options.caption;
  table.appendChild(caption);

  var quarterRow = document.createElement('tr');
  quarterRow.className = 'quarter-row';
  var headRow = document.createElement('tr');
  options.labelHeaders.forEach(function(label, i) {
    quarterRow.appendChild(createCell('th', label, i === 0 ? 'row-header' : 'label-col'));
  });
  quarterRow.appendChild(createCell('th', rangeLabel(), 'legend-col'));
  quarterGroups(monthList).forEach(function(group, i) {
    var th = createCell('th', group.label, 'quarter' + (i > 0 ? ' q-start' : ''));
    th.colSpan = group.count;
    th.scope = 'colgroup';
    quarterRow.appendChild(th);
  });
  quarterRow.appendChild(createTotalHeader(options.container, options.sortState, options.rerender));
  quarterRow.querySelectorAll('th:not(.quarter)').forEach(function(th) {
    th.rowSpan = 2;
    th.scope = 'col';
  });
  monthList.forEach(function(month, i) {
    var th = createCell('th', month, 'number' + (startsQuarter(i, monthList) ? ' q-start' : ''));
    th.scope = 'col';
    headRow.appendChild(th);
  });
  var thead = table.appendChild(document.createElement('thead'));
  thead.appendChild(quarterRow);
  thead.appendChild(headRow);

  var body = table.appendChild(document.createElement('tbody'));
  var monthTotals = {};
  rows.forEach(function(rowData) {
    var row = document.createElement('tr');

    var values = monthList.map(function(month) {
      return rowData.byMonth[month] || 0;
    });
    var rowMin = Math.min.apply(null, values);
    var rowMax = Math.max.apply(null, values);

    rowData.labels.forEach(function(label, i) {
      if (i === 0) {
        var header = createCell('th', label, 'row-header');
        header.scope = 'row';
        row.appendChild(header);
      } else {
        row.appendChild(createCell('td', label, 'label-col'));
      }
    });

    var legendCell = document.createElement('td');
    legendCell.className = 'legend-col';
    legendCell.appendChild(createRowLegend(rowMin, rowMax));
    row.appendChild(legendCell);

    monthList.forEach(function(month, i) {
      var value = values[i];
      monthTotals[month] = (monthTotals[month] || 0) + value;
      var cell = createCell('td', formatValue(value), 'number heat' + (startsQuarter(i, monthList) ? ' q-start' : ''));
      if (rowMax > rowMin) {
        cell.style.backgroundColor = heatColor((value - rowMin) / (rowMax - rowMin));
        var extreme = value === rowMax ? 'high' : value === rowMin ? 'low' : '';
        if (extreme) {
          cell.classList.add('is-row-' + extreme);
          cell.title = (extreme === 'high' ? 'Highest' : 'Lowest') + ' month in this row';
          cell.appendChild(createCell('span', extreme === 'high' ? ' (row high)' : ' (row low)', 'visually-hidden'));
        }
      }
      row.appendChild(cell);
    });
    row.appendChild(createCell('td', formatValue(rowData.total), 'number total'));
    body.appendChild(row);
  });

  if (rows.length > 1) {
    var footRow = document.createElement('tr');
    var footHeader = createCell('th', 'Total', 'row-header');
    footHeader.scope = 'row';
    footRow.appendChild(footHeader);
    for (var i = 1; i < options.labelHeaders.length; i += 1) {
      footRow.appendChild(createCell('td', '', 'label-col'));
    }
    footRow.appendChild(createCell('td', '', 'legend-col'));
    var grandTotal = 0;
    monthList.forEach(function(month, monthIndex) {
      grandTotal += monthTotals[month] || 0;
      footRow.appendChild(createCell('td', formatValue(monthTotals[month]),
        'number' + (startsQuarter(monthIndex, monthList) ? ' q-start' : '')));
    });
    footRow.appendChild(createCell('td', formatValue(grandTotal), 'number total'));
    table.appendChild(document.createElement('tfoot')).appendChild(footRow);
  }

  options.container.replaceChildren(table);

  tableExports[options.container.id] = {
    filename: options.filename,
    measure: measure,
    labelHeaders: options.labelHeaders,
    months: monthList.slice(),
    sortDirection: options.sortState.direction,
    rows: rows.map(function(rowData) {
      var values = monthList.map(function(month) {
        return rowData.byMonth[month] || 0;
      });
      return {
        labels: rowData.labels,
        values: values,
        total: rowData.total,
        min: Math.min.apply(null, values),
        max: Math.max.apply(null, values)
      };
    }),
    footer: rows.length > 1
      ? {
          values: monthList.map(function(month) {
            return monthTotals[month] || 0;
          }),
          total: grandTotal
        }
      : null
  };
  syncExportMenu();
}

function isDefaultDateRange() {
  var today = formatIsoDate(new Date());
  return dateEnd.value === today && dateStart.value === addDays(today, -364);
}

function exportFilterList(containerId) {
  var data = tableExports[containerId];
  var dateDefault = isDefaultDateRange();
  var list = [{
    text: 'Note: Data reflects member shipments only',
    custom: false
  }, {
    text: 'Business Unit: ' + selectedUnit,
    custom: selectedUnit !== DEFAULT_BUSINESS_UNIT
  }, {
    text: 'Date: ' + dateRangeText() + (dateDefault ? ' (last 365 days)' : ''),
    custom: !dateDefault
  }, {
    text: 'Measure: ' + measureLabel(),
    custom: measure !== 'units'
  }, {
    text: 'Brands: ' + brandLabel(),
    custom: brandScope !== 'all'
  }, {
    text: 'Member Name: ' + memberFilterDetail(),
    custom: memberSelection !== null
  }];
  if (containerId === 'items-container') {
    list.push({
      text: 'Program Name: ' + (programSelection === null ? 'All programs' : selectedPrograms().join(', ')),
      custom: programSelection !== null
    });
    list.push({
      text: 'ABC Item ID: ' + (itemSelection === null ? 'All items' : selectionSummary(itemSelection)),
      custom: itemSelection !== null
    });
  } else {
    list.push({ text: 'Program: All programs (the Program filter does not apply to this table)', custom: false });
  }
  if (data) {
    list.push({
      text: 'Sorted by Total, ' + (data.sortDirection === 'desc' ? 'highest first' : 'lowest first'),
      custom: false
    });
  }
  return list;
}

function selectedRadioValue(inputs) {
  var value = '';
  inputs.forEach(function(input) {
    if (input.checked) {
      value = input.value;
    }
  });
  return value;
}

var EXPORT_TABLE_IDS = ['table-container', 'items-container', 'members-container'];

function selectedExportTables() {
  var choice = selectedRadioValue(exportTableInputs);
  var ids = choice === 'all' ? EXPORT_TABLE_IDS : [choice];
  return ids.filter(function(id) {
    return tableExports[id];
  });
}

function setExportStatus(message, isError) {
  exportStatus.textContent = message;
  exportStatus.toggleAttribute('data-error', !!isError);
}

function renderExportFilters(ids) {
  exportFilters.replaceChildren();
  if (ids.length === 0) {
    exportFilters.appendChild(createCell('p', 'This table has no data to export yet.'));
    return;
  }
  var anyCustom = ids.some(function(id) {
    return exportFilterList(id).some(function(filter) {
      return filter.custom;
    });
  });
  exportFilters.appendChild(createCell('p', anyCustom
    ? 'Your filters will carry over to this export. It will match what you see on screen:'
    : 'No filters have been changed. The export will use the report defaults:'));
  ids.forEach(function(id) {
    if (ids.length > 1) {
      exportFilters.appendChild(createCell('h3', tableTitle(id)));
    }
    var list = document.createElement('ul');
    exportFilterList(id).forEach(function(filter) {
      list.appendChild(createCell('li', filter.text, filter.custom ? 'custom-filter' : ''));
    });
    exportFilters.appendChild(list);
  });
}

function syncProgramNotice(ids) {
  var filtered = programSelection !== null;
  var filterText = programFilterText();
  var fullList = selectedPrograms().join(', ');
  exportBadge.hidden = !filtered;
  exportBadge.textContent = filtered ? 'Program: ' + filterText : '';
  exportBadge.title = filtered ? 'The program filter (' + fullList + ') applies to the item export' : '';

  var includesItems = ids.indexOf('items-container') !== -1;
  var allProgramTitles = ids.filter(function(id) {
    return id !== 'items-container';
  }).map(function(id) {
    return tableTitle(id);
  });
  var includes = allProgramTitles.length === 1 ? ' always includes' : ' always include';
  exportProgramAlert.hidden = !filtered || ids.length === 0;
  if (exportProgramAlert.hidden) {
    exportProgramAlert.textContent = '';
    return;
  }
  var message = 'Program filter is on: ' + fullList + '. ';
  var itemTitle = tableTitle('items-container');
  if (includesItems && allProgramTitles.length > 0) {
    message += 'The ' + itemTitle + ' sheet will only include the selected programs. ' +
      allProgramTitles.join(' and ') + includes + ' every program.';
  } else if (includesItems) {
    message += 'This export will only include the selected programs.';
  } else {
    message += allProgramTitles.join(' and ') + includes + ' every program, so this export will too. ' +
      'Choose ' + itemTitle + ' to export the selected programs only.';
  }
  exportProgramAlert.textContent = message;
}

function syncExportMenu() {
  exportTableInputs.forEach(function(input) {
    input.disabled = input.value === 'all'
      ? EXPORT_TABLE_IDS.filter(function(id) { return tableExports[id]; }).length < 2
      : !tableExports[input.value];
  });
  var checked = Array.prototype.find.call(exportTableInputs, function(input) {
    return input.checked;
  });
  if (checked && checked.disabled) {
    var firstEnabled = Array.prototype.find.call(exportTableInputs, function(input) {
      return !input.disabled;
    });
    if (firstEnabled) {
      firstEnabled.checked = true;
    }
  }
  exportMembersHint.textContent = membersOpen ? '' : '(show the table to export it)';
  exportItemsHint.textContent = itemsOpen ? '' : '(show the table to export it)';
  var ids = selectedExportTables();
  exportDownload.disabled = exporting || ids.length === 0;
  syncProgramNotice(ids);
  if (!exportPanel.hidden) {
    renderExportFilters(ids);
  }
}

function setExportOpen(open) {
  exportPanel.hidden = !open;
  exportToggle.setAttribute('aria-expanded', String(open));
  if (open) {
    if (!exporting) {
      setExportStatus('', false);
    }
    syncExportMenu();
  }
}

function roundUnits(value) {
  return Math.round(value * 100) / 100;
}

function csvField(value) {
  if (typeof value === 'number') {
    return String(roundUnits(value));
  }
  var text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function fileSafe(text) {
  return text.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function totalLabels(labelCount) {
  var labels = ['Total'];
  for (var i = 1; i < labelCount; i += 1) {
    labels.push('');
  }
  return labels;
}

function csvBlob(entry) {
  var data = entry.data;
  var lines = [data.labelHeaders.concat(data.months, ['Total'])];
  data.rows.forEach(function(row) {
    lines.push(row.labels.concat(row.values, [row.total]));
  });
  if (data.footer) {
    lines.push(totalLabels(data.labelHeaders.length).concat(data.footer.values, [data.footer.total]));
  }
  var csv = lines.map(function(line) {
    return line.map(csvField).join(',');
  }).join('\r\n');
  var blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  return blob;
}

function saveBlob(blob, filename) {
  var url = URL.createObjectURL(blob);
  var link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(function() {
    URL.revokeObjectURL(url);
  }, 0);
}

function loadExcelJs() {
  if (window.ExcelJS) {
    return Promise.resolve(window.ExcelJS);
  }
  if (!excelJsPromise) {
    excelJsPromise = new Promise(function(resolve, reject) {
      var timer = setTimeout(function() {
        reject(new Error('Timed out loading the Excel library.'));
      }, REQUEST_TIMEOUT_MS);
      var script = document.createElement('script');
      script.src = EXCELJS_URL;
      script.onload = function() {
        clearTimeout(timer);
        if (window.ExcelJS) {
          resolve(window.ExcelJS);
        } else {
          reject(new Error('The Excel library loaded but is unavailable.'));
        }
      };
      script.onerror = function() {
        clearTimeout(timer);
        reject(new Error('Could not load the Excel library from ' + EXCELJS_URL));
      };
      document.head.appendChild(script);
    }).catch(function(error) {
      excelJsPromise = null;
      throw error;
    });
  }
  return excelJsPromise;
}

var XLSX_COLORS = {
  text: 'FF36393D',
  muted: 'FF5B6066',
  headerFill: 'FF14284B',
  totalFill: 'FFF4F8FA',
  navy: 'FF14284B',
  rowBorder: 'FFDBE6EA',
  white: 'FFFFFFFF'
};

function solidFill(argb) {
  return { type: 'pattern', pattern: 'solid', fgColor: { argb: argb } };
}

function legendFill() {
  return {
    type: 'gradient',
    gradient: 'angle',
    degree: 0,
    stops: HEAT_STOPS.map(function(rgb, i) {
      return { position: i / (HEAT_STOPS.length - 1), color: { argb: toArgb(rgb) } };
    })
  };
}

function excelNumberFormat(value, m) {
  if (m === 'dollars') {
    return '$#,##0.00';
  }
  return Number.isInteger(value) ? '#,##0' : '#,##0.00';
}

function setNumber(cell, value, m) {
  cell.value = roundUnits(value);
  cell.numFmt = excelNumberFormat(cell.value, m);
  cell.alignment = { horizontal: 'center', vertical: 'top' };
}

function addWorksheet(workbook, entry) {
  var data = entry.data;
  var sheet = workbook.addWorksheet(sheetName(entry.id, data.measure));
  var labelCount = data.labelHeaders.length;
  var legendColumn = labelCount + 1;
  var firstMonthColumn = labelCount + 2;
  var totalColumn = firstMonthColumn + data.months.length;
  var rowBorder = { style: 'thin', color: { argb: XLSX_COLORS.rowBorder } };

  sheet.addRow([tableTitle(entry.id, data.measure)]).font = { bold: true, size: 14, color: { argb: XLSX_COLORS.text } };
  sheet.addRow([selectedUnit + ' Business Unit · Invoice lines']).font = { color: { argb: XLSX_COLORS.muted } };
  entry.filters.forEach(function(filter) {
    sheet.addRow([filter.text]).font = { bold: filter.custom, color: { argb: XLSX_COLORS.muted } };
  });
  sheet.addRow([]);

  var quarterRow = sheet.addRow([]);
  for (var quarterColumn = 1; quarterColumn <= totalColumn; quarterColumn += 1) {
    var quarterCell = quarterRow.getCell(quarterColumn);
    quarterCell.fill = solidFill(XLSX_COLORS.headerFill);
    quarterCell.font = { bold: true, color: { argb: XLSX_COLORS.white } };
    quarterCell.alignment = { horizontal: 'center' };
  }
  var groupStart = firstMonthColumn;
  quarterGroups(data.months).forEach(function(group) {
    quarterRow.getCell(groupStart).value = group.label;
    if (group.count > 1) {
      sheet.mergeCells(quarterRow.number, groupStart, quarterRow.number, groupStart + group.count - 1);
    }
    groupStart += group.count;
  });

  var header = sheet.addRow(data.labelHeaders.concat([rangeLabel(data.measure)], data.months, ['Total']));
  header.eachCell(function(cell, column) {
    cell.font = { bold: true, color: { argb: XLSX_COLORS.white } };
    cell.fill = solidFill(XLSX_COLORS.headerFill);
    cell.alignment = { horizontal: column <= labelCount ? 'left' : 'center' };
  });

  data.rows.forEach(function(rowData) {
    var row = sheet.addRow([]);
    rowData.labels.forEach(function(label, i) {
      var cell = row.getCell(i + 1);
      cell.value = label;
      cell.font = { bold: i === 0 };
      cell.alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
    });

    var legend = row.getCell(legendColumn);
    legend.alignment = { horizontal: 'center', vertical: 'top' };
    legend.font = { size: 9, color: { argb: XLSX_COLORS.text } };
    if (rowData.max > rowData.min) {
      legend.value = 'Low ' + formatValue(rowData.min, data.measure) + ' → High ' + formatValue(rowData.max, data.measure);
      legend.fill = legendFill();
    } else {
      legend.value = 'Same every month';
      legend.font = { size: 9, color: { argb: XLSX_COLORS.muted } };
    }

    rowData.values.forEach(function(value, i) {
      var cell = row.getCell(firstMonthColumn + i);
      setNumber(cell, value, data.measure);
      if (rowData.max > rowData.min) {
        cell.fill = solidFill(toArgb(heatRgb((value - rowData.min) / (rowData.max - rowData.min))));
        if (value === rowData.max || value === rowData.min) {
          cell.font = { bold: true };
        }
      }
      cell.border = { left: { style: 'thin', color: { argb: XLSX_COLORS.white } }, bottom: rowBorder };
    });

    var total = row.getCell(totalColumn);
    setNumber(total, rowData.total, data.measure);
    total.font = { bold: true, color: { argb: XLSX_COLORS.navy } };
    total.fill = solidFill(XLSX_COLORS.totalFill);

    for (var column = 1; column <= totalColumn; column += 1) {
      if (column < firstMonthColumn || column === totalColumn) {
        row.getCell(column).border = { bottom: rowBorder };
      }
    }
  });

  if (data.footer) {
    var footer = sheet.addRow(totalLabels(labelCount).concat(['']));
    data.footer.values.forEach(function(value, i) {
      setNumber(footer.getCell(firstMonthColumn + i), value, data.measure);
    });
    setNumber(footer.getCell(totalColumn), data.footer.total, data.measure);
    for (var footerColumn = 1; footerColumn <= totalColumn; footerColumn += 1) {
      var cell = footer.getCell(footerColumn);
      cell.font = { bold: true, color: { argb: XLSX_COLORS.navy } };
      cell.fill = solidFill(XLSX_COLORS.totalFill);
      cell.border = { top: { style: 'medium', color: { argb: XLSX_COLORS.navy } } };
    }
  }

  var headers = data.labelHeaders.concat([rangeLabel(data.measure)], data.months, ['Total']);
  var longestWord = function(text) { return String(text).split(/\s+/).reduce(function(m, w) { return Math.max(m, w.length); }, 0); };
  var shown = function(v) { return excelText(v, data.measure).length; };
  var footerValues = data.footer ? data.footer.values.concat([data.footer.total]) : [];
  var widthFor = function(col, values, headerText, extra) {
    var longest = values.reduce(function(m, v) { return Math.max(m, v); }, 0);
    return Math.max(9, longestWord(headerText) * 1.15 + 4, longest + (extra || 2));
  };
  var LABEL_MAX = 50;
  data.labelHeaders.forEach(function(label, i) {
    var lens = data.rows.map(function(r) { return String(r.labels[i] === null || r.labels[i] === undefined ? '' : r.labels[i]).length; });
    sheet.getColumn(i + 1).width = Math.min(LABEL_MAX, widthFor(i + 1, lens, label, 3));
  });
  var legendLens = data.rows.map(function(r) {
    return r.max > r.min ? Math.ceil(('Low ' + formatValue(r.min, data.measure) + ' → High ' + formatValue(r.max, data.measure)).length * 0.85) : 16;
  });
  sheet.getColumn(legendColumn).width = Math.min(48, widthFor(legendColumn, legendLens, rangeLabel(data.measure), 3));
  data.months.forEach(function(month, i) {
    var lens = data.rows.map(function(r) { return shown(r.values[i]); });
    if (footerValues.length) lens.push(shown(footerValues[i]) + 1);
    sheet.getColumn(firstMonthColumn + i).width = widthFor(firstMonthColumn + i, lens, month, 3);
  });
  var totalLens = data.rows.map(function(r) { return shown(r.total) + 1; });
  if (footerValues.length) totalLens.push(shown(data.footer.total) + 1);
  sheet.getColumn(totalColumn).width = widthFor(totalColumn, totalLens, 'Total', 3);

  var headerLines = 1;
  headers.forEach(function(text, i) {
    var width = sheet.getColumn(i + 1).width || 10;
    headerLines = Math.max(headerLines, Math.min(3, Math.ceil(String(text).length * 1.15 / Math.max(1, width - 1))));
  });
  header.eachCell(function(cell, column) {
    cell.alignment = { horizontal: column <= labelCount ? 'left' : 'center', vertical: 'middle', wrapText: true };
  });
  header.height = Math.max(20, headerLines * 15 + 4);

  data.rows.forEach(function(rowData, k) {
    var lines = 1;
    rowData.labels.forEach(function(label, i) {
      var width = sheet.getColumn(i + 1).width;
      lines = Math.max(lines, Math.min(5, Math.ceil(String(label === null || label === undefined ? '' : label).length / Math.max(1, width - 2))));
    });
    if (lines > 1) sheet.getRow(header.number + 1 + k).height = lines * 15;
  });

  sheet.autoFilter = {
    from: { row: header.number, column: 1 },
    to: { row: header.number + Math.max(1, data.rows.length), column: totalColumn }
  };

  sheet.views = [{ state: 'frozen', xSplit: labelCount, ySplit: header.number }];
}

function excelText(value, m) {
  var v = roundUnits(Number(value) || 0);
  var digits = m === 'dollars' || !Number.isInteger(v) ? 2 : 0;
  return (v < 0 ? '-' : '') + (m === 'dollars' ? '$' : '') +
    Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function runExport() {
  var ids = selectedExportTables();
  if (exporting || ids.length === 0) {
    return;
  }
  var entries = ids.map(function(id) {
    return { id: id, data: tableExports[id], filters: exportFilterList(id) };
  });

  if (selectedRadioValue(exportFormatInputs) === 'csv') {
    entries.forEach(function(entry) {
      saveBlob(csvBlob(entry), entry.data.filename + '.csv');
    });
    setExportStatus(entries.length > 1 ? 'Downloaded ' + entries.length + ' CSV files.' : 'Downloaded CSV file.', false);
    return;
  }

  var filename = entries.length > 1
    ? 'business-unit-month-by-month-performance_' + dateStart.value + '_to_' + dateEnd.value
    : entries[0].data.filename;
  exporting = true;
  syncExportMenu();
  setExportStatus('Preparing Excel file…', false);

  loadExcelJs()
    .then(function(ExcelJS) {
      var workbook = new ExcelJS.Workbook();
      entries.forEach(function(entry) {
        addWorksheet(workbook, entry);
      });
      return workbook.xlsx.writeBuffer();
    })
    .then(function(buffer) {
      saveBlob(new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      }), filename + '.xlsx');
      setExportStatus('Downloaded Excel file.', false);
    })
    .catch(function(error) {
      console.error('Excel export failed', error);
      setExportStatus('Could not create the Excel file. Try again, or choose CSV.', true);
    })
    .then(function() {
      exporting = false;
      syncExportMenu();
    });
}

function dateRangeText() {
  return dateStart.value + ' to ' + dateEnd.value;
}

function renderProgramTable() {
  renderPivotTable({
    container: tableContainer,
    caption: 'Sum of ' + measureLabel() + ' by program and month, ' + brandLabel().toLowerCase() + ', ' + dateRangeText(),
    labelHeaders: ['Program Name'],
    rows: programs.map(function(program) {
      return { labels: [program], byMonth: valuesByProgram[program] };
    }),
    sortState: programSort,
    rerender: renderProgramTable,
    filename: fileSafe(selectedUnit.toLowerCase()) + '-' + fileSafe(measureLabel().toLowerCase()) + '-by-month_' + fileBrandPart() +
      dateStart.value + '_to_' + dateEnd.value
  });
}

function fileProgramPart() {
  if (programSelection === null) {
    return 'all-programs';
  }
  var list = selectedPrograms();
  return list.length === 1 ? fileSafe(list[0]) : list.length + '-programs';
}

function fileBrandPart() {
  return brandScope === 'private' ? 'private-brands_' : '';
}

function entriesForProgram() {
  return itemEntries.filter(function(entry) {
    return inBrandScope(entry) && isProgramSelected(entry.program);
  });
}

function isSelectedIn(selection, id) {
  return selection === null || selection.has(id);
}

function isItemSelected(id) {
  return isSelectedIn(itemSelection, id);
}

function selectionSummary(selection) {
  if (selection === null) {
    return 'All items (' + availableItems.length + ')';
  }
  var selectedCount = availableItems.filter(function(item) {
    return selection.has(item.id);
  }).length;
  return selectedCount + ' of ' + availableItems.length + ' selected';
}

function setDraftSelection(selection) {
  if (selection !== null && availableItems.length > 0 && availableItems.every(function(item) {
    return selection.has(item.id);
  })) {
    selection = null;
  }
  draftSelection = selection;
  syncItemFilter();
}

function applyItemSelection() {
  itemSelection = draftSelection;
  syncItemFilter();
  renderItemTable();
  setItemFilterOpen(false);
  itemFilterToggle.focus();
}

function syncItemFilter() {
  itemFilterSummary.textContent = selectionSummary(itemSelection);
  itemDraftSummary.textContent = selectionSummary(draftSelection);
  itemFilterOptions.querySelectorAll('input[type="checkbox"]').forEach(function(checkbox) {
    checkbox.checked = isSelectedIn(draftSelection, checkbox.value);
  });
}

function refreshItemFilter() {
  var descriptions = {};
  entriesForProgram().forEach(function(entry) {
    if (!(entry.itemId in descriptions)) {
      descriptions[entry.itemId] = entry.description;
    }
  });
  availableItems = Object.keys(descriptions).sort(function(a, b) {
    return a.localeCompare(b, undefined, { numeric: true });
  }).map(function(id) {
    var description = descriptions[id];
    var text = (id || '(blank)') + (description ? ' - ' + description : '');
    return { id: id, description: description, text: text, searchText: text.toLowerCase() };
  });

  itemOptionsBuilt = false;
  itemFilterOptions.replaceChildren();
  if (!itemFilterPanel.hidden) {
    buildItemOptions();
  }

  draftSelection = itemSelection;
  applyItemSearch();
  syncItemFilter();
}

var itemOptionsBuilt = false;

function buildItemOptions() {
  var fragment = document.createDocumentFragment();
  availableItems.forEach(function(item) {
    var label = document.createElement('label');
    label.className = 'dropdown-option';
    label.dataset.search = item.searchText;

    var checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = item.id;
    checkbox.addEventListener('change', function() {
      var next = draftSelection === null
        ? new Set(availableItems.map(function(available) { return available.id; }))
        : new Set(draftSelection);
      if (checkbox.checked) {
        next.add(item.id);
      } else {
        next.delete(item.id);
      }
      setDraftSelection(next);
    });

    label.appendChild(checkbox);
    label.appendChild(createCell('span', item.text, 'option-text'));
    fragment.appendChild(label);
  });

  var emptyMessage = createCell('p', availableItems.length === 0 ? 'No items available.' : 'No items match your search.',
    'filter-message dropdown-empty');
  emptyMessage.hidden = availableItems.length > 0;
  fragment.appendChild(emptyMessage);
  itemFilterOptions.replaceChildren(fragment);
  itemOptionsBuilt = true;
}

function searchQuery() {
  return itemSearch.value.trim().toLowerCase();
}

function visibleItems() {
  var query = searchQuery();
  return query
    ? availableItems.filter(function(item) {
        return item.searchText.indexOf(query) !== -1;
      })
    : availableItems;
}

function applyItemSearch() {
  var query = searchQuery();
  var anyVisible = false;
  itemFilterOptions.querySelectorAll('.dropdown-option').forEach(function(option) {
    var match = !query || option.dataset.search.indexOf(query) !== -1;
    option.hidden = !match;
    anyVisible = anyVisible || match;
  });
  var emptyMessage = itemFilterOptions.querySelector('.dropdown-empty');
  if (emptyMessage && availableItems.length > 0) {
    emptyMessage.hidden = anyVisible;
  }
  itemSelectAll.textContent = query ? 'Select matches' : 'Select all';
  itemClearAll.textContent = query ? 'Clear matches' : 'Clear all';
  itemOnlyMatches.hidden = !query;
  var matchCount = query ? visibleItems().length : 0;
  itemSearchResult.textContent = query
    ? matchCount + ' item' + (matchCount === 1 ? '' : 's') + ' match "' + itemSearch.value.trim() + '"'
    : '';
}

function setItemFilterOpen(open) {
  draftSelection = itemSelection;
  itemSearch.value = '';
  if (open && !itemOptionsBuilt) {
    buildItemOptions();
  }
  applyItemSearch();
  syncItemFilter();
  itemFilterPanel.hidden = !open;
  itemFilterToggle.setAttribute('aria-expanded', String(open));
}

function renderItemTable() {
  itemsScope.textContent = (programSelection === null ? 'All programs' : selectedPrograms().join(', ')) +
    (memberSelection === null ? '' : ' · Member: ' + memberFilterText()) + ' · ' + brandLabel() + ' · ' + dateRangeText();
  if (!itemsOpen) {
    delete tableExports['items-container'];
    syncExportMenu();
    return;
  }

  var itemsByKey = {};
  entriesForProgram().forEach(function(entry) {
    if (!isItemSelected(entry.itemId)) {
      return;
    }
    var key = entry.itemId + '\u0000' + entry.description;
    if (!itemsByKey[key]) {
      itemsByKey[key] = { labels: [entry.itemId, entry.description], byMonth: {} };
    }
    var byMonth = itemsByKey[key].byMonth;
    byMonth[entry.month] = (byMonth[entry.month] || 0) + entryValue(entry);
  });

  var rows = Object.keys(itemsByKey).map(function(key) {
    return itemsByKey[key];
  });
  if (rows.length === 0) {
    showMessage(itemsContainer, availableItems.length > 0
      ? 'No ABC Item IDs are selected. Use the ABC Item ID filter to choose items.'
      : 'No items to show for ' + (programSelection === null ? selectedUnit : 'the selected programs') + ' between ' + dateRangeText() + '.', false);
    return;
  }

  renderPivotTable({
    container: itemsContainer,
    caption: 'Sum of ' + measureLabel() + ' by item and month for ' + (programSelection === null ? 'all programs' : selectedPrograms().join(', ')) + ', ' +
      brandLabel().toLowerCase() + ', ' + dateRangeText(),
    labelHeaders: ['ABC Item ID', 'Item Description'],
    rows: rows,
    sortState: itemSort,
    rerender: renderItemTable,
    filename: fileSafe(selectedUnit.toLowerCase()) + '-' + fileSafe(measureLabel().toLowerCase()) + '-by-item_' +
      fileProgramPart() + '_' + fileBrandPart() +
      dateStart.value + '_to_' + dateEnd.value
  });
}


function selectedMembers(selection) {
  var current = selection === undefined ? memberSelection : selection;
  return memberNames.filter(function(name) {
    return isSelectedIn(current, name);
  });
}

function memberFilterText() {
  if (memberSelection === null) {
    return 'All members';
  }
  var list = selectedMembers();
  return list.length === 1 ? memberLabel(list[0]) : list.length + ' members';
}

function memberFilterDetail() {
  if (memberSelection === null) {
    return 'All members';
  }
  var list = selectedMembers();
  return list.length <= 10 ? list.map(memberLabel).join(', ') : list.length + ' of ' + memberNames.length + ' members';
}

function showMemberMessage(message, isError) {
  setMemberFilterOpen(false);
  memberFilter.hidden = true;
  memberMessage.hidden = false;
  memberMessage.textContent = message;
  memberMessage.toggleAttribute('role', false);
  if (isError) {
    memberMessage.setAttribute('role', 'alert');
  }
}

function buildMemberOptions() {
  var fragment = document.createDocumentFragment();
  memberNames.forEach(function(name) {
    var label = document.createElement('label');
    label.className = 'dropdown-option';
    label.dataset.search = memberLabel(name).toLowerCase();

    var checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = name;
    checkbox.addEventListener('change', function() {
      var next = memberDraft === null ? new Set(memberNames) : new Set(memberDraft);
      if (checkbox.checked) {
        next.add(name);
      } else {
        next.delete(name);
      }
      setMemberDraft(next);
    });

    label.appendChild(checkbox);
    label.appendChild(createCell('span', memberLabel(name), 'option-text'));
    fragment.appendChild(label);
  });
  var emptyMessage = createCell('p', 'No members match your search.', 'filter-message dropdown-empty');
  emptyMessage.hidden = true;
  fragment.appendChild(emptyMessage);
  memberOptions.replaceChildren(fragment);
  memberOptionsBuilt = true;
}

function renderMemberFilter() {
  memberOptionsBuilt = false;
  memberOptions.replaceChildren();
  if (!memberFilterPanel.hidden) {
    buildMemberOptions();
  }
  memberMessage.hidden = true;
  memberFilter.hidden = false;
  memberDraft = memberSelection;
  applyMemberSearch();
  syncMemberFilter();
}

function memberQuery() {
  return memberSearch.value.trim().toLowerCase();
}

function visibleMembers() {
  var query = memberQuery();
  return query
    ? memberNames.filter(function(name) {
        return memberLabel(name).toLowerCase().indexOf(query) !== -1;
      })
    : memberNames;
}

function applyMemberSearch() {
  var query = memberQuery();
  var anyVisible = false;
  memberOptions.querySelectorAll('.dropdown-option').forEach(function(option) {
    var match = !query || option.dataset.search.indexOf(query) !== -1;
    option.hidden = !match;
    anyVisible = anyVisible || match;
  });
  var emptyMessage = memberOptions.querySelector('.dropdown-empty');
  if (emptyMessage) {
    emptyMessage.hidden = anyVisible;
  }
  memberSelectAll.textContent = query ? 'Select matches' : 'Select all';
  memberClearAll.textContent = query ? 'Clear matches' : 'Clear';
  memberOnlyMatches.hidden = !query;
  var matchCount = query ? visibleMembers().length : 0;
  memberSearchResult.textContent = query
    ? matchCount + ' member' + (matchCount === 1 ? '' : 's') + ' match "' + memberSearch.value.trim() + '"'
    : '';
}

function setMemberDraft(selection) {
  if (selection !== null && memberNames.length > 0 && memberNames.every(function(name) {
    return selection.has(name);
  })) {
    selection = null;
  }
  memberDraft = selection;
  syncMemberFilter();
}

function syncMemberFilter() {
  var filtered = memberSelection !== null;
  memberFilterSummary.textContent = memberFilterText();
  memberFilterToggle.title = filtered ? memberFilterDetail() : '';
  memberFilterToggle.classList.toggle('is-filtered', filtered);

  var draftCount = selectedMembers(memberDraft).length;
  memberDraftSummary.textContent = !memberOptionsReady ? ''
    : memberDraft === null ? 'All members (' + memberNames.length + ')'
    : draftCount === 0 ? 'Choose at least one member' : draftCount + ' of ' + memberNames.length + ' selected';
  memberApply.disabled = !memberOptionsReady || draftCount === 0;
  memberOptions.querySelectorAll('input[type="checkbox"]').forEach(function(checkbox) {
    checkbox.checked = isSelectedIn(memberDraft, checkbox.value);
  });
}

function setMemberFilterOpen(open) {
  memberDraft = memberSelection;
  memberSearch.value = '';
  if (open) {
    loadMemberOptions();
    if (memberOptionsReady && !memberOptionsBuilt) {
      buildMemberOptions();
    }
  }
  applyMemberSearch();
  syncMemberFilter();
  memberFilterPanel.hidden = !open;
  memberFilterToggle.setAttribute('aria-expanded', String(open));
  if (open) {
    memberSearch.focus();
  }
}

function selectOnlyMatchingMembers() {
  var matches = visibleMembers();
  if (!memberQuery() || matches.length === 0) {
    return;
  }
  setMemberDraft(new Set(matches));
  memberSearchResult.textContent = 'Selected only the ' + matches.length + ' matching member' +
    (matches.length === 1 ? '' : 's') + '. Click Apply to update the tables.';
}

function sameSelection(a, b) {
  if (a === null || b === null) {
    return a === b;
  }
  return a.size === b.size && Array.from(a).every(function(name) {
    return b.has(name);
  });
}

function applyMemberSelection() {
  var changed = !sameSelection(memberSelection, memberDraft);
  memberSelection = memberDraft;
  setMemberFilterOpen(false);
  memberFilterToggle.focus();
  if (!changed) {
    return;
  }
  renderMemberTable();
  reloadForMembers();
}

function reloadForMembers() {
  if (dateStart.value && dateEnd.value && dateStart.value <= dateEnd.value) {
    loadBusinessUnits();
  }
  loadUnits();
  syncExportMenu();
}

function pruneMemberSelection() {
  if (memberSelection === null) {
    return false;
  }
  var still = selectedMembers();
  var next = still.length > 0 && still.length < memberNames.length ? new Set(still) : null;
  var changed = !sameSelection(memberSelection, next);
  memberSelection = next;
  return changed;
}

function applyMemberOptions(result) {
  var set = {};
  result.rows.forEach(function(row) {
    set[String(row[0] == null ? '' : row[0]).trim()] = true;
  });
  memberNames = Object.keys(set).sort(function(a, b) {
    return (a === '') - (b === '') || a.localeCompare(b);
  });
  memberOptionsReady = true;
  var changed = pruneMemberSelection();
  renderMemberFilter();
  if (memberNames.length === 0) {
    showMemberListMessage('No members have Invoice lines between ' + dateRangeText() + '.', false);
  }
  return changed;
}

function showMemberListMessage(text, isError) {
  var message = createCell('p', text, 'filter-message member-list-msg');
  if (isError) {
    message.setAttribute('role', 'alert');
  }
  memberOptions.replaceChildren(message);
  memberOptionsBuilt = false;
  syncMemberFilter();
}

function loadMemberOptions() {
  if (!memberFieldPresent) {
    showMemberMessage('The dataset has no ' + MEMBER_FIELD + ' column.', true);
    return Promise.resolve(false);
  }
  var sql;
  try {
    sql = buildMemberOptionsSql(dateStart.value, dateEnd.value);
  } catch (error) {
    return Promise.resolve(false);
  }
  if (sql === memberOptionsSql) {
    return memberOptionsPromise;
  }
  var currentRequest = ++memberOptionsRequestId;
  memberOptionsSql = sql;
  memberOptionsReady = false;
  showMemberListMessage('Loading members…', false);
  memberOptionsPromise = runSql(sql)
    .then(function(result) {
      return currentRequest === memberOptionsRequestId ? applyMemberOptions(result) : false;
    })
    .catch(function(error) {
      if (currentRequest === memberOptionsRequestId) {
        memberOptionsSql = null;
        showMemberListMessage('Unable to load members. Close and reopen this list to try again.', true);
        console.error('Unable to load members from DailySalesRecap', error);
      }
      return false;
    });
  return memberOptionsPromise;
}

function invalidateMemberOptions() {
  ++memberOptionsRequestId;
  memberOptionsSql = null;
  memberOptionsReady = false;
}


function renderMemberTable() {
  if (!membersOpen) {
    delete tableExports['members-container'];
    syncExportMenu();
    return;
  }
  if (!memberDataLoaded) {
    return;
  }
  var byMember = {};
  memberEntries.forEach(function(entry) {
    if (!inBrandScope(entry) || !isSelectedIn(memberSelection, entry.member)) {
      return;
    }
    var byMonth = byMember[entry.member] = byMember[entry.member] || {};
    byMonth[entry.month] = (byMonth[entry.month] || 0) + entryValue(entry);
  });
  var names = Object.keys(byMember);
  if (names.length === 0) {
    showMessage(membersContainer, memberSelection === null
      ? 'No ' + (brandScope === 'private' ? 'private brand ' : '') + 'member sales to show for ' + selectedUnit + ' between ' + dateRangeText() + '.'
      : 'The selected members have no ' + (brandScope === 'private' ? 'private brand ' : '') + selectedUnit + ' Invoice lines between ' + dateRangeText() + '.', false);
    return;
  }
  renderPivotTable({
    container: membersContainer,
    months: memberMonths,
    caption: 'Sum of ' + measureLabel() + ' by member and month, ' + brandLabel().toLowerCase() + ', ' + dateRangeText(),
    labelHeaders: ['Member Name'],
    rows: names.map(function(name) {
      return { labels: [memberLabel(name)], byMonth: byMember[name] };
    }),
    sortState: memberSort,
    rerender: renderMemberTable,
    filename: fileSafe(selectedUnit.toLowerCase()) + '-' + fileSafe(measureLabel().toLowerCase()) + '-by-member_' +
      fileMemberPart() + '_' + fileBrandPart() + dateStart.value + '_to_' + dateEnd.value
  });
}

function fileMemberPart() {
  if (memberSelection === null) {
    return 'all-members';
  }
  var list = selectedMembers();
  return list.length === 1 ? fileSafe(memberLabel(list[0])) || 'member' : list.length + '-members';
}

function applyMemberRows(result) {
  var columns = result.columns;
  var memberIndex = columns.indexOf('Member Name');
  var readRow = readMeasures(columns);
  var monthSet = {};
  memberEntries = [];
  result.rows.forEach(function(row) {
    var entry = readRow(row);
    if (!entry.month) {
      return;
    }
    entry.member = String(row[memberIndex] == null ? '' : row[memberIndex]).trim();
    memberEntries.push(entry);
    monthSet[entry.month] = true;
  });
  memberMonths = Object.keys(monthSet).sort(compareMonths);
  memberDataLoaded = true;
  renderMemberTable();
}

function loadMemberRows() {
  if (!membersOpen) {
    ++memberRowsRequestId;
    memberRowsSql = null;
    memberDataLoaded = false;
    delete tableExports['members-container'];
    syncExportMenu();
    return;
  }
  if (!memberFieldPresent) {
    showMessage(membersContainer, 'The dataset has no ' + MEMBER_FIELD + ' column, so the member table cannot be shown.', true);
    return;
  }
  if (!(dateStart.value && dateEnd.value && dateStart.value <= dateEnd.value)) {
    showMessage(membersContainer, 'Choose a From date that is on or before the To date.', true);
    return;
  }
  var sql;
  try {
    sql = buildMemberSql(dateStart.value, dateEnd.value);
  } catch (error) {
    showMessage(membersContainer, error.message, true);
    return;
  }
  if (sql === memberRowsSql) {
    renderMemberTable();
    return;
  }
  var currentRequest = ++memberRowsRequestId;
  memberRowsSql = sql;
  memberDataLoaded = false;
  showMessage(membersContainer, 'Loading members…', false);
  runSql(sql)
    .then(function(result) {
      if (currentRequest === memberRowsRequestId) {
        applyMemberRows(result);
      }
    })
    .catch(function(error) {
      if (currentRequest === memberRowsRequestId) {
        memberRowsSql = null;
        showMessage(membersContainer, 'Unable to load member units. Hide and show the table to try again.', true);
        console.error('Unable to load member rows from DailySalesRecap', error);
      }
    });
}

function setMembersOpen(open) {
  membersOpen = open;
  membersBody.hidden = !open;
  membersSection.classList.toggle('bum-card--collapsed', !open);
  membersToggle.setAttribute('aria-expanded', String(open));
  membersToggleText.textContent = open ? 'Hide table' : 'Show table';
  if (open) {
    loadMemberRows();
  } else {
    renderMemberTable();
  }
}

function setItemsOpen(open) {
  itemsOpen = open;
  itemsBody.hidden = !open;
  itemFilter.hidden = !open;
  if (!open) {
    setItemFilterOpen(false);
  }
  itemsSection.classList.toggle('bum-card--collapsed', !open);
  itemsToggle.setAttribute('aria-expanded', String(open));
  itemsToggleText.textContent = open ? 'Hide table' : 'Show table';
  if (!open || dataLoaded) {
    renderItemTable();
  }
}

function readMeasures(columns) {
  var monthIndex = columns.indexOf('Month Short Name');
  var unitsIndex = columns.indexOf('Total Units');
  var dollarsIndex = columns.indexOf('Total Dollars');
  var brandIndex = columns.indexOf('Brand Flag');
  return function(row) {
    return {
      month: String(row[monthIndex] || '').trim(),
      isPrivate: brandIndex !== -1 && isPrivateBrandValue(row[brandIndex]),
      units: Number(row[unitsIndex]) || 0,
      dollars: dollarsIndex === -1 ? 0 : Number(row[dollarsIndex]) || 0
    };
  };
}

function applyResults(itemResult) {
  var columns = itemResult.columns;
  var itemProgramIndex = columns.indexOf('Program Name');
  var itemIdIndex = columns.indexOf('Item ID');
  var descriptionIndex = columns.indexOf('Item Description');
  var readItemRow = readMeasures(columns);
  var monthSet = {};

  programEntries = [];
  itemEntries = [];
  itemResult.rows.forEach(function(row) {
    var entry = readItemRow(row);
    entry.program = String(row[itemProgramIndex] || '').trim();
    if (!entry.program || !entry.month) {
      return;
    }
    programEntries.push(entry);
    monthSet[entry.month] = true;
    entry.itemId = String(row[itemIdIndex] == null ? '' : row[itemIdIndex]).trim();
    entry.description = String(row[descriptionIndex] || '').trim();
    if (entry.itemId || entry.description) {
      itemEntries.push(entry);
    }
  });

  months = Object.keys(monthSet).sort(compareMonths);
  dataLoaded = true;
  rebuildViews();
}

function rebuildViews() {
  valuesByProgram = {};
  programEntries.forEach(function(entry) {
    if (!inBrandScope(entry)) {
      return;
    }
    var byMonth = valuesByProgram[entry.program] = valuesByProgram[entry.program] || {};
    byMonth[entry.month] = (byMonth[entry.month] || 0) + entryValue(entry);
  });

  programs = Object.keys(valuesByProgram).sort(function(a, b) {
    return a.localeCompare(b);
  });

  if (programSelection !== null) {
    var stillShown = selectedPrograms();
    programSelection = stillShown.length > 0 ? new Set(stillShown) : null;
  }

  if (programs.length === 0) {
    var privateOnly = brandScope === 'private';
    var emptyMessage = 'No ' + (privateOnly ? 'private brand ' : '') + 'sales to show for ' + dateRangeText() + '.';
    showProgramMessage('No programs were found for ' + selectedUnit + ' Invoice lines' +
      (privateOnly ? ' with private brands' : '') + (memberSelection === null ? '' : ' for the selected members') +
      ' in this date range.', false);
    showMessage(tableContainer, emptyMessage, false);
    showMessage(itemsContainer, emptyMessage, false);
    itemsScope.textContent = '';
    filterStatus.textContent = '';
    refreshItemFilter();
    return;
  }

  renderProgramFilter();
  renderProgramTable();
  refreshItemFilter();
  renderItemTable();
  updateFilterStatus();
}

function syncMeasureLabels() {
  unitsTitle.textContent = tableTitle('table-container');
  itemsTitle.textContent = tableTitle('items-container');
  membersTitle.textContent = tableTitle('members-container');
  document.querySelectorAll('[data-table-title]').forEach(function(element) {
    element.textContent = tableTitle(element.dataset.tableTitle);
  });
}

function onViewChange() {
  measure = selectedRadioValue(measureInputs) || 'units';
  brandScope = selectedRadioValue(brandInputs) || 'all';
  syncMeasureLabels();
  if (dataLoaded) {
    rebuildViews();
  }
  renderMemberTable();
  if (businessUnits.length > 0) {
    renderUnitTabs();
  }
  syncExportMenu();
}

function showLoadError(error) {
  showProgramMessage('Unable to load ' + selectedUnit + ' programs. Please try again.', true);
  showMessage(tableContainer, 'Unable to load units. Please try again.', true);
  showMessage(itemsContainer, error && error.message && error.message.indexOf('ABC Item ID') !== -1
    ? error.message
    : 'Unable to load item units. Please try again.', true);
  console.error('Unable to load units from DailySalesRecap', error);
}

function loadUnits() {
  if (!dateStart.value || !dateEnd.value || dateStart.value > dateEnd.value) {
    var rangeMessage = 'Choose a From date that is on or before the To date.';
    showMessage(tableContainer, rangeMessage, true);
    showMessage(itemsContainer, rangeMessage, true);
    return;
  }

  var currentRequest = ++requestId;
  dataLoaded = false;
  showProgramMessage('Loading programs…', false);
  filterStatus.textContent = '';
  showMessage(tableContainer, 'Loading…', false);
  showMessage(itemsContainer, 'Loading items…', false);

  var itemSql;
  try {
    itemSql = buildItemSql(dateStart.value, dateEnd.value);
  } catch (error) {
    showMessage(tableContainer, error.message, true);
    showMessage(itemsContainer, error.message, true);
    return;
  }

  var startedAt = performance.now();
  runSql(itemSql)
    .then(function(result) {
      if (currentRequest === requestId) {
        var queriedAt = performance.now();
        applyResults(result);
        console.info('AutoSeasonality load: query ' + Math.round(queriedAt - startedAt) + ' ms (' +
          result.rows.length + ' rows), render ' + Math.round(performance.now() - queriedAt) + ' ms');
      }
    })
    .catch(function(error) {
      if (currentRequest === requestId) {
        showLoadError(error);
      }
    });
}

function applyUnitResults(result) {
  var unitIndex = result.columns.indexOf('Business Unit');
  var readUnitRow = readMeasures(result.columns);
  var unitSet = {};
  unitEntries = [];
  result.rows.forEach(function(row) {
    var entry = readUnitRow(row);
    entry.unit = String(row[unitIndex] || '').trim();
    if (entry.unit) {
      unitEntries.push(entry);
      unitSet[entry.unit] = true;
    }
  });
  businessUnits = Object.keys(unitSet).sort(function(a, b) {
    return a.localeCompare(b);
  });

  if (businessUnits.length === 0) {
    showMessage(unitOptions, 'No business units have Invoice lines between ' + dateRangeText() + '.', false);
    return;
  }
  if (businessUnits.indexOf(selectedUnit) === -1) {
    selectUnit(businessUnits.indexOf(DEFAULT_BUSINESS_UNIT) === -1 ? businessUnits[0] : DEFAULT_BUSINESS_UNIT);
  }
  renderUnitTabs();
}

function loadBusinessUnits() {
  var currentRequest = ++unitRequestId;
  var unitSql;
  try {
    unitSql = buildUnitSql(dateStart.value, dateEnd.value);
  } catch (error) {
    return;
  }
  runSql(unitSql)
    .then(function(result) {
      if (currentRequest === unitRequestId) {
        applyUnitResults(result);
      }
    })
    .catch(function(error) {
      if (currentRequest === unitRequestId) {
        showMessage(unitOptions, 'Unable to load business units. Please try again.', true);
        console.error('Unable to load business units from DailySalesRecap', error);
      }
    });
}

function resetFilters() {
  setItemFilterOpen(false);
  setExportOpen(false);
  setProgramFilterOpen(false);
  setMemberFilterOpen(false);
  var memberWasFiltered = memberSelection !== null;
  programSelection = null;
  programDraft = null;
  memberSelection = null;
  memberDraft = null;
  syncMemberFilter();
  itemSelection = null;
  draftSelection = null;
  programSort.direction = 'desc';
  memberSort.direction = 'desc';
  itemSort.direction = 'desc';
  measureInputs.forEach(function(input) {
    input.checked = input.value === 'units';
  });
  brandInputs.forEach(function(input) {
    input.checked = input.value === 'all';
  });

  if (isDefaultDateRange()) {
    onViewChange();
    if (memberWasFiltered) {
      reloadForMembers();
    }
  } else {
    measure = 'units';
    brandScope = 'all';
    syncMeasureLabels();
    setLast365Days();
    loadAll();
  }
}

function loadAll() {
  if (!(dateStart.value && dateEnd.value && dateStart.value <= dateEnd.value)) {
    loadUnits();
    ++memberRowsRequestId;
    memberRowsSql = null;
    memberDataLoaded = false;
    delete tableExports['members-container'];
    showMessage(membersContainer, 'Choose a From date that is on or before the To date.', true);
    return;
  }
  loadMemberRows();
  if (memberSelection === null) {
    if (memberFilterPanel.hidden) {
      invalidateMemberOptions();
    } else {
      loadMemberOptions();
    }
    loadBusinessUnits();
    loadUnits();
    return;
  }
  ++requestId;
  ++unitRequestId;
  showProgramMessage('Loading programs…', false);
  filterStatus.textContent = '';
  showMessage(tableContainer, 'Loading…', false);
  showMessage(itemsContainer, 'Loading items…', false);
  loadMemberOptions().then(function(changed) {
    if (changed) {
      renderMemberTable();
    }
    loadBusinessUnits();
    loadUnits();
  });
}

dateFilter.addEventListener('change', loadAll);
dateFilter.addEventListener('submit', function(event) {
  event.preventDefault();
});
dateReset.addEventListener('click', function() {
  setLast365Days();
  loadAll();
});

itemFilterToggle.addEventListener('click', function() {
  setItemFilterOpen(itemFilterPanel.hidden);
});
function draftAsSet() {
  return draftSelection === null
    ? new Set(availableItems.map(function(item) { return item.id; }))
    : new Set(draftSelection);
}

itemSearch.addEventListener('input', applyItemSearch);
itemSelectAll.addEventListener('click', function() {
  if (!searchQuery()) {
    setDraftSelection(null);
    return;
  }
  var next = draftAsSet();
  visibleItems().forEach(function(item) {
    next.add(item.id);
  });
  setDraftSelection(next);
});
itemClearAll.addEventListener('click', function() {
  if (!searchQuery()) {
    setDraftSelection(new Set());
    return;
  }
  var next = draftAsSet();
  visibleItems().forEach(function(item) {
    next.delete(item.id);
  });
  setDraftSelection(next);
});
itemApply.addEventListener('click', applyItemSelection);
measureInputs.forEach(function(input) {
  input.addEventListener('change', onViewChange);
});
brandInputs.forEach(function(input) {
  input.addEventListener('change', onViewChange);
});
resetFiltersButton.addEventListener('click', resetFilters);
programFilterToggle.addEventListener('click', function() {
  setProgramFilterOpen(programFilterPanel.hidden);
});
programSelectAll.addEventListener('click', function() {
  if (!programQuery()) {
    setProgramDraft(null);
    return;
  }
  var next = programDraft === null ? new Set(programs) : new Set(programDraft);
  visiblePrograms().forEach(function(program) {
    next.add(program);
  });
  setProgramDraft(next);
});
programClearAll.addEventListener('click', function() {
  if (!programQuery()) {
    setProgramDraft(new Set());
    return;
  }
  var next = programDraft === null ? new Set(programs) : new Set(programDraft);
  visiblePrograms().forEach(function(program) {
    next.delete(program);
  });
  setProgramDraft(next);
});
programOnlyMatches.addEventListener('click', selectOnlyMatchingPrograms);
programSearch.addEventListener('input', applyProgramSearch);
programSearch.addEventListener('keydown', function(event) {
  if (event.key === 'Enter') {
    event.preventDefault();
    selectOnlyMatchingPrograms();
  }
});
programApply.addEventListener('click', applyProgramSelection);
document.addEventListener('click', function(event) {
  if (!programFilterPanel.hidden && !programFilter.contains(event.target)) {
    setProgramFilterOpen(false);
  }
});
programFilter.addEventListener('keydown', function(event) {
  if (event.key === 'Escape' && !programFilterPanel.hidden) {
    setProgramFilterOpen(false);
    programFilterToggle.focus();
  }
});
itemsToggle.addEventListener('click', function() {
  setItemsOpen(!itemsOpen);
});
membersToggle.addEventListener('click', function() {
  setMembersOpen(!membersOpen);
});
memberFilterToggle.addEventListener('click', function() {
  setMemberFilterOpen(memberFilterPanel.hidden);
});
memberSelectAll.addEventListener('click', function() {
  if (!memberQuery()) {
    setMemberDraft(null);
    return;
  }
  var next = memberDraft === null ? new Set(memberNames) : new Set(memberDraft);
  visibleMembers().forEach(function(name) {
    next.add(name);
  });
  setMemberDraft(next);
});
memberClearAll.addEventListener('click', function() {
  if (!memberQuery()) {
    setMemberDraft(new Set());
    return;
  }
  var next = memberDraft === null ? new Set(memberNames) : new Set(memberDraft);
  visibleMembers().forEach(function(name) {
    next.delete(name);
  });
  setMemberDraft(next);
});
memberOnlyMatches.addEventListener('click', selectOnlyMatchingMembers);
memberSearch.addEventListener('input', applyMemberSearch);
memberSearch.addEventListener('keydown', function(event) {
  if (event.key === 'Enter') {
    event.preventDefault();
    selectOnlyMatchingMembers();
  }
});
memberApply.addEventListener('click', applyMemberSelection);
document.addEventListener('click', function(event) {
  if (!memberFilterPanel.hidden && !memberFilter.contains(event.target)) {
    setMemberFilterOpen(false);
  }
});
memberFilter.addEventListener('keydown', function(event) {
  if (event.key === 'Escape' && !memberFilterPanel.hidden) {
    setMemberFilterOpen(false);
    memberFilterToggle.focus();
  }
});
exportToggle.addEventListener('click', function() {
  setExportOpen(exportPanel.hidden);
});
exportTableInputs.forEach(function(input) {
  input.addEventListener('change', function() {
    setExportStatus('', false);
    syncExportMenu();
  });
});
exportFormatInputs.forEach(function(input) {
  input.addEventListener('change', function() {
    setExportStatus('', false);
  });
});
exportDownload.addEventListener('click', runExport);
document.addEventListener('click', function(event) {
  if (!exportPanel.hidden && !exportMenu.contains(event.target)) {
    setExportOpen(false);
  }
});
exportMenu.addEventListener('keydown', function(event) {
  if (event.key === 'Escape' && !exportPanel.hidden) {
    setExportOpen(false);
    exportToggle.focus();
  }
});
function selectOnlyMatches() {
  var matches = visibleItems();
  if (!searchQuery() || matches.length === 0) {
    return;
  }
  setDraftSelection(new Set(matches.map(function(item) { return item.id; })));
  itemSearchResult.textContent = 'Selected only the ' + matches.length + ' matching item' +
    (matches.length === 1 ? '' : 's') + '. Click Apply to update the table.';
}

itemOnlyMatches.addEventListener('click', selectOnlyMatches);
itemSearch.addEventListener('keydown', function(event) {
  if (event.key === 'Enter') {
    event.preventDefault();
    selectOnlyMatches();
  }
});
document.addEventListener('click', function(event) {
  if (!itemFilterPanel.hidden && !itemFilter.contains(event.target)) {
    setItemFilterOpen(false);
  }
});
itemFilter.addEventListener('keydown', function(event) {
  if (event.key === 'Escape' && !itemFilterPanel.hidden) {
    setItemFilterOpen(false);
    itemFilterToggle.focus();
  }
});

setLast365Days();
syncUnitText();
syncExportMenu();

if (typeof domo === 'undefined') {
  var libraryError = 'The Domo library (ryuu.js) did not load, so data cannot be retrieved.';
  showMessage(unitOptions, libraryError, true);
  showProgramMessage(libraryError, true);
  showMemberMessage(libraryError, true);
  showMessage(tableContainer, libraryError, true);
  showMessage(membersContainer, libraryError, true);
  showMessage(itemsContainer, libraryError, true);
} else {
  var cachedFields = readCachedFields();
  if (cachedFields) {
    applyFields(cachedFields);
    loadAll();
    fetchFields()
      .then(function(fields) {
        writeCachedFields(fields);
        if (!sameFields(fields, cachedFields)) {
          applyFields(fields);
          loadAll();
        }
      })
      .catch(function(error) {
        console.warn('Could not re-check DailySalesRecap columns', error);
      });
  } else {
    fetchFields()
      .then(function(fields) {
        writeCachedFields(fields);
        applyFields(fields);
        loadAll();
      })
      .catch(function(error) {
        showMessage(unitOptions, 'Unable to load business units. Please try again.', true);
        showMemberMessage('Unable to load members. Please try again.', true);
        showMessage(membersContainer, 'Unable to load member units. Please try again.', true);
        showLoadError(error);
      });
  }
}
