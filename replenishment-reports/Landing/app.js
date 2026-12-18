
var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];
var WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function $(id) {
  return document.getElementById(id);
}

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

var DESIGN_WIDTH = 1280;
var PHONE_MAX = 700;

function fitToScreen() {
  var w = document.documentElement.clientWidth;
  var z = w < DESIGN_WIDTH && w > PHONE_MAX ? w / DESIGN_WIDTH : 1;
  document.body.style.zoom = z === 1 ? '' : String(z);
}

fitToScreen();
window.addEventListener('resize', fitToScreen);

function openReport(url) {
  var reports = window.REPORTS || [];
  for (var i = 0; i < reports.length; i++) {
    if (reports[i].url === url) { recordRecent(reports[i]); break; }
  }
  if (!/^[a-z]+:|^\//i.test(url)) {
    var h = url.indexOf('#');
    window.location.href = (h < 0 ? url : url.slice(0, h)) + window.location.search + (h < 0 ? '' : url.slice(h));
    return;
  }
  if (typeof domo !== 'undefined' && typeof domo.navigate === 'function') {
    domo.navigate(url);
    return;
  }
  window.open(url, '_blank', 'noopener');
}

function isOpenable(r) {
  return !r.comingSoon && !!(r.url && String(r.url).trim());
}


function renderToday() {
  var now = new Date();
  $('today').innerHTML =
    '<div class="today-label">Today</div>' +
    '<div class="today-date">' + WEEKDAYS[now.getDay()] + '</div>' +
    '<div class="today-sub">' + MONTHS[now.getMonth()] + ' ' + now.getDate() + ', ' + now.getFullYear() + '</div>';
}


var ICON_CHART =
  '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">' +
    '<path fill="currentColor" d="M4 19h16v2H2V3h2v16zm3-2V10h3v7H7zm5 0V6h3v11h-3zm5 0v-4h3v4h-3z"/>' +
  '</svg>';
var CATEGORY_ICONS = {
  'forecast & sales': '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M3 17l5-5 4 3 8-8M15 7h5v5"/>',
  purchasing: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M3 4h2l2.2 10.2a1 1 0 0 0 1 .8H18a1 1 0 0 0 1-.8L20.5 8H6.2"/><circle cx="9" cy="19" r="1.6" fill="currentColor"/><circle cx="17" cy="19" r="1.6" fill="currentColor"/>',
  sales: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M9 8h6M9 12h6M9 16h3"/>',
  inventory: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  'member services': '<circle cx="9" cy="8" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M16 4.6a3.2 3.2 0 0 1 0 6.3M18 14.4c1.8.8 3 2.8 3 5.6"/>',
  'order logs': '<rect x="5" y="4" width="14" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M9 2.5h6v3H9z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M8.5 10h7M8.5 14h7M8.5 18h4"/>'
};

function categoryIcon(r) {
  var path = CATEGORY_ICONS[String(r.category || '').toLowerCase()];
  return path ? '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">' + path + '</svg>' : ICON_CHART;
}

var ICON_SOON =
  '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">' +
    '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 5v14M5 12h14"/>' +
  '</svg>';
var ARROW =
  '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">' +
    '<path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-5-5 5 5-5 5"/>' +
  '</svg>';


var visible = [];

function searchQuery() {
  var raw = $('search').value.trim().toLowerCase();
  var m = /^filters?:\s*/.exec(raw);
  return m ? { text: raw.slice(m[0].length), filterOnly: true, raw: raw }
           : { text: raw, filterOnly: false, raw: raw };
}

function matchedFilters(r, q) {
  if (!q.text) return [];
  return (r.filters || []).filter(function (f) { return f.toLowerCase().indexOf(q.text) !== -1; });
}

function matchedGroups(r, q) {
  if (!q.text || q.filterOnly) return [];
  return (r.groups || []).filter(function (g) { return g.toLowerCase().indexOf(q.text) !== -1; });
}

function matches(r, q) {
  if (!q.text) return !q.filterOnly || !!(r.filters && r.filters.length);
  if (matchedFilters(r, q).length) return true;
  if (q.filterOnly) return false;
  if (matchedGroups(r, q).length) return true;
  var text = [r.title, r.description, r.category, (r.topics || []).join(' '), (r.highlights || []).join(' ')].join(' ').toLowerCase();
  return text.indexOf(q.text) !== -1;
}

var activeCategory = '';

function realReports() {
  return (window.REPORTS || []).filter(function (r) { return !r.comingSoon; });
}

function renderCategoryChips() {
  var el = $('cat-chips');
  if (!el) return;
  var counts = {}, order = [];
  realReports().forEach(function (r) {
    var c = r.category || 'Other';
    if (!counts[c]) { counts[c] = 0; order.push(c); }
    counts[c]++;
  });
  var chip = function (value, label, n) {
    var on = activeCategory === value;
    return '<button type="button" class="cat-chip' + (on ? ' on' : '') + '" data-cat="' + esc(value) + '" aria-pressed="' + on + '">' +
      (value ? '<span class="cat-ico" aria-hidden="true">' + categoryIcon({ category: value }).replace(/width="24" height="24"/, 'width="15" height="15"') + '</span>' : '') +
      esc(label) + '<span class="cat-n">' + n + '</span></button>';
  };
  el.innerHTML = chip('', 'All reports', realReports().length) + order.map(function (c) { return chip(c, c, counts[c]); }).join('');
}

$('cat-chips').addEventListener('click', function (e) {
  var b = e.target.closest('[data-cat]');
  if (!b) return;
  var v = b.getAttribute('data-cat');
  activeCategory = activeCategory === v ? '' : v;
  render();
});


function render() {
  var reports = window.REPORTS || [];
  var q = searchQuery();
  var term = q.raw;
  visible = [];
  reports.forEach(function (r, i) {
    if (!matches(r, q)) return;
    if (activeCategory && (r.comingSoon || r.category !== activeCategory)) return;
    visible.push(i);
  });
  renderCategoryChips();

  var total = realReports().length;
  var shown = visible.filter(function (i) { return !reports[i].comingSoon; }).length;
  $('report-count').textContent = term || activeCategory
    ? shown + ' of ' + total
    : total + ' report' + (total === 1 ? '' : 's');

  $('report-grid').innerHTML = visible.length
    ? visible.map(function (i) { return gridCardHtml(reports[i], i); }).join('')
    : '<div class="empty">' +
        (reports.length ? 'No reports match "' + esc(term) + '".' : 'No reports yet. Add them in reports.js.') +
      '</div>';
}

var PILL_SKIP_WORDS = { by: 1, vs: 1, and: 1, of: 1, the: 1, for: 1, a: 1, in: 1, on: 1, to: 1 };

function pillWords(s) {
  return String(s).toLowerCase().replace(/&/g, ' ').split(/[^a-z0-9]+/).filter(function (w) { return w && !PILL_SKIP_WORDS[w]; })
    .map(function (w) { return w.replace(/(ies)$/, 'y').replace(/s$/, ''); });
}

function cardPills(r) {
  var nameWords = {};
  [r.title].concat(r.aliases || []).forEach(function (n) { pillWords(n).forEach(function (w) { nameWords[w] = true; }); });
  var seen = {}, out = [], used = [];
  (r.topics || []).concat(r.highlights || []).forEach(function (p) {
    if (out.length >= 3) return;
    var words = pillWords(p);
    var key = words.join(' ');
    if (!words.length || seen[key]) return;
    if (words.every(function (w) { return nameWords[w]; })) return;
    if (used.some(function (u) { return words.filter(function (w) { return u.indexOf(w) !== -1; }).length >= 2; })) return;
    seen[key] = true;
    used.push(words);
    out.push(p);
  });
  return out;
}

function gridCardHtml(r, i) {
  var openable = isOpenable(r);
  var soon = !!r.comingSoon;
  if (soon) {
    return '<article class="g-card g-soon-row is-soon is-disabled" data-idx="' + i + '" aria-disabled="true">' +
      '<span class="tile-icon soon">' + ICON_SOON + '</span>' +
      '<div class="g-soon-text"><span class="tile-category">' + esc(r.category || 'In development') + '</span>' +
        '<b>' + esc(r.title) + '</b><span>' + esc(r.description || '') + '</span></div>' +
      '<span class="tile-soon">Coming soon</span></article>';
  }
  var chips = cardPills(r);
  return '<article class="g-card' + (openable ? '' : ' is-disabled') + '" data-idx="' + i + '"' +
      (openable ? ' tabindex="0" role="link" aria-label="Open ' + esc(r.title) + '"' : ' aria-disabled="true"') + '>' +
    '<span class="tile-accent" aria-hidden="true"></span>' +
    '<div class="g-head">' +
      '<span class="tile-icon">' + categoryIcon(r) + '</span>' +
      '<div class="g-info">' +
        '<div class="tile-meta">' +
          (r.category ? '<span class="tile-category">' + esc(r.category) + '</span>' : '') +
          (r.tag ? '<span class="tile-tag">' + esc(r.tag) + '</span>' : '') +
        '</div>' +
        '<h3 class="g-title">' + esc(r.title) + '</h3>' +
      '</div>' +
    '</div>' +
    (chips.length ? '<ul class="g-chips">' + chips.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>' : '') +
    '<div class="g-foot">' + (openable
      ? '<span class="g-cta">Open report <span class="arrow">' + ARROW + '</span></span>'
      : '<span class="tile-soon">Link not set yet</span>') + '</div>' +
  '</article>';
}

function cardReport(e) {
  var card = e.target.closest('.g-card');
  return card ? (window.REPORTS || [])[parseInt(card.getAttribute('data-idx'), 10)] : null;
}

$('report-grid').addEventListener('click', function (e) {
  var r = cardReport(e);
  if (r && isOpenable(r)) openReport(r.url);
});

$('report-grid').addEventListener('keydown', function (e) {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  var r = cardReport(e);
  if (r && isOpenable(r)) { e.preventDefault(); openReport(r.url); }
});

function showCard(reportIdx) {
  var cards = $('report-grid').children || [];
  var target = null;
  for (var c = 0; c < cards.length; c++) {
    var on = parseInt(cards[c].getAttribute('data-idx'), 10) === reportIdx;
    cards[c].classList.toggle('is-current', on);
    if (on) target = cards[c];
  }
  if (target && target.scrollIntoView) target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}


var menuItems = [];
var menuActive = -1;

function highlightMatch(text, term) {
  var s = String(text);
  var at = term ? s.toLowerCase().indexOf(term) : -1;
  if (at === -1) return esc(s);
  return esc(s.slice(0, at)) + '<mark>' + esc(s.slice(at, at + term.length)) + '</mark>' + esc(s.slice(at + term.length));
}

function renderMenu() {
  var reports = window.REPORTS || [];
  var q = searchQuery();
  var term = q.raw;
  menuItems = [];
  reports.forEach(function (r, i) { if (matches(r, q)) menuItems.push(i); });
  if (menuActive >= menuItems.length) menuActive = menuItems.length - 1;

  var rows = menuItems.map(function (i, k) {
    var r = reports[i];
    var status = r.comingSoon ? '<span class="opt-status soon">Coming soon</span>'
      : isOpenable(r) ? '<span class="opt-status">Open</span>'
      : '<span class="opt-status soon">Link not set</span>';
    var hits = matchedFilters(r, q);
    var groupHits = matchedGroups(r, q);
    return '<div class="search-opt' + (k === menuActive ? ' active' : '') + '" role="option" id="opt-' + k + '"' +
        ' data-report="' + i + '" aria-selected="' + (k === menuActive ? 'true' : 'false') + '">' +
      '<span class="opt-icon' + (r.comingSoon ? ' soon' : '') + '">' + (r.comingSoon ? ICON_SOON : categoryIcon(r)) + '</span>' +
      '<span class="opt-text">' +
        '<span class="opt-title">' + highlightMatch(r.title, q.filterOnly ? '' : q.text) + '</span>' +
        (r.category || (r.topics && r.topics.length)
          ? '<span class="opt-cat">' +
              [r.category ? esc(r.category) : ''].concat((r.topics || []).map(function (t) {
                return highlightMatch(t, q.filterOnly ? '' : q.text);
              })).filter(Boolean).join(' &middot; ') +
            '</span>'
          : '') +
        (hits.length
          ? '<span class="opt-filters">' + (hits.length === 1 ? 'Filter:' : 'Filters:') +
              hits.map(function (f) { return '<span class="opt-filter">' + highlightMatch(f, q.text) + '</span>'; }).join('') +
            '</span>'
          : '') +
        (groupHits.length
          ? '<span class="opt-filters">' + (groupHits.length === 1 ? 'Group:' : 'Groups:') +
              groupHits.map(function (g) { return '<span class="opt-filter opt-group">' + highlightMatch(g, q.text) + '</span>'; }).join('') +
            '</span>'
          : '') +
      '</span>' +
      status +
    '</div>';
  }).join('');

  $('search-menu').innerHTML =
    '<div class="menu-head">' + (q.filterOnly ? 'Reports with a matching filter' : term ? 'Matching reports' : 'All reports') + '</div>' +
    (rows || '<div class="menu-empty">No reports match "' + esc(term) + '".</div>') +
    '<div class="menu-hint">Tip: type a filter name, e.g. <code>Order Class</code>, or start with <code>filter:</code> to search filters only.</div>' +
    '<div class="menu-hint"><kbd>&uarr;</kbd><kbd>&darr;</kbd> to move &middot; <kbd>Enter</kbd> to choose &middot; <kbd>Esc</kbd> to close</div>';

  var input = $('search');
  if (input.setAttribute) {
    input.setAttribute('aria-activedescendant', menuActive >= 0 ? 'opt-' + menuActive : '');
  }
}

function openMenu() {
  renderMenu();
  $('search-menu').hidden = false;
  if ($('search').setAttribute) $('search').setAttribute('aria-expanded', 'true');
}

function closeMenu() {
  $('search-menu').hidden = true;
  menuActive = -1;
  if ($('search').setAttribute) $('search').setAttribute('aria-expanded', 'false');
}

function chooseReport(reportIdx) {
  var r = (window.REPORTS || [])[reportIdx];
  closeMenu();
  if (r && isOpenable(r)) { openReport(r.url); return; }
  $('search').value = '';
  activeCategory = '';
  render();
  showCard(reportIdx);
  if ($('search').blur) $('search').blur();
}

$('search').addEventListener('input', function () {
  menuActive = -1;
  render();
  openMenu();
});

$('search').addEventListener('focus', openMenu);

$('search').addEventListener('keydown', function (e) {
  var isOpen = !$('search-menu').hidden;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!isOpen) openMenu();
    if (!menuItems.length) return;
    var step = e.key === 'ArrowDown' ? 1 : -1;
    menuActive = (menuActive + step + menuItems.length) % menuItems.length;
    renderMenu();
  } else if (e.key === 'Enter') {
    if (!menuItems.length) return;
    e.preventDefault();
    chooseReport(menuItems[menuActive >= 0 ? menuActive : 0]);
  } else if (e.key === 'Escape') {
    closeMenu();
  }
});

$('search-menu').addEventListener('mousedown', function (e) {
  var opt = e.target.closest('.search-opt');
  e.preventDefault();
  if (opt) chooseReport(parseInt(opt.getAttribute('data-report'), 10));
});

$('search-menu').addEventListener('mousemove', function (e) {
  var opt = e.target.closest('.search-opt');
  if (!opt) return;
  var k = menuItems.indexOf(parseInt(opt.getAttribute('data-report'), 10));
  if (k !== menuActive) { menuActive = k; renderMenu(); }
});

$('search').addEventListener('blur', function () {
  setTimeout(closeMenu, 120);
});


var RECENT_MAX = 5;
var RECENT_KEY = 'abc-replenishment-landing-recent';

function reportKey(r) {
  return r.folder || r.title;
}

function reportIndexByKey(key) {
  var reports = window.REPORTS || [];
  for (var i = 0; i < reports.length; i++) if (reportKey(reports[i]) === key) return i;
  return -1;
}

function loadRecent() {
  var saved = [];
  try {
    var v = JSON.parse(window.localStorage.getItem(RECENT_KEY));
    if (Array.isArray(v)) saved = v;
  } catch (e) {  }
  return saved.filter(function (x) { return x && reportIndexByKey(x.key) !== -1; }).slice(0, RECENT_MAX);
}

function saveRecent(list) {
  try { window.localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch (e) {  }
}

function recordRecent(r) {
  var key = reportKey(r);
  var list = loadRecent().filter(function (x) { return x.key !== key; });
  list.unshift({ key: key, at: Date.now() });
  saveRecent(list.slice(0, RECENT_MAX));
  renderRecent();
}

function agoText(at) {
  var mins = Math.round((Date.now() - at) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return mins + ' min ago';
  var hrs = Math.round(mins / 60);
  var then = new Date(at), today = new Date();
  var days = Math.round((new Date(today.getFullYear(), today.getMonth(), today.getDate()) - new Date(then.getFullYear(), then.getMonth(), then.getDate())) / 86400000);
  if (days === 0) return hrs + ' hr ago';
  if (days === 1) return 'Yesterday';
  return MONTHS[then.getMonth()].slice(0, 3) + ' ' + then.getDate();
}

var ICON_CLOCK =
  '<svg class="recent-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
  '</svg>';

function renderRecent() {
  var el = $('recent');
  if (!el) return;
  var reports = window.REPORTS || [];
  var list = loadRecent();
  var slots = '';
  for (var s = 0; s < RECENT_MAX; s++) {
    var item = list[s];
    var idx = item ? reportIndexByKey(item.key) : -1;
    if (idx === -1) {
      slots += '<li class="pin-slot empty"><span class="slot-num">' + (s + 1) + '</span><span>' + (s === 0 && !list.length ? 'No reports opened yet' : 'Empty slot') + '</span></li>';
      continue;
    }
    var r = reports[idx];
    slots += '<li class="pin-slot">' +
      '<button type="button" class="pin-open" data-open="' + idx + '" title="Open ' + esc(r.title) + '">' +
        '<span class="pin-mini">' + ICON_CHART + '</span>' +
        '<span class="pin-text"><span class="pin-title">' + esc(r.title) + '</span>' +
          '<span class="pin-sub">Opened ' + esc(agoText(item.at).replace(/^Just now$/, 'just now').replace(/^Yesterday$/, 'yesterday')) + '</span></span>' +
      '</button>' +
      '<button type="button" class="pin-remove" data-forget="' + esc(item.key) + '" aria-label="Remove ' + esc(r.title) + ' from Recently Opened" title="Remove">&times;</button>' +
    '</li>';
  }
  el.innerHTML =
    '<div class="pins-head">' + ICON_CLOCK +
      '<span class="pins-title">Recently Opened</span>' +
      '<span class="pins-count">' + list.length + '/' + RECENT_MAX + '</span>' +
    '</div>' +
    '<ol class="pins-list">' + slots + '</ol>';
}

$('recent').addEventListener('click', function (e) {
  var rm = e.target.closest('[data-forget]');
  if (rm) {
    var key = rm.getAttribute('data-forget');
    saveRecent(loadRecent().filter(function (x) { return x.key !== key; }));
    renderRecent();
    return;
  }
  var open = e.target.closest('.pin-open');
  if (!open) return;
  var r = (window.REPORTS || [])[parseInt(open.getAttribute('data-open'), 10)];
  if (r && isOpenable(r)) openReport(r.url);
});

renderToday();
render();
renderRecent();

setTimeout(function () {
  if (window.abcWarmColumns) {
    window.abcWarmColumns(['crossfunctional', 'salesorders', 'purchaseordersprod', 'forecastaccuracy',
      'poladder', 'inventoryexceptions', 'itemtransitions', 'ABCCalculatedForecastINT', 'SalesOrderReviewTool']);
  }
}, 1000);
setInterval(renderRecent, 60000);
