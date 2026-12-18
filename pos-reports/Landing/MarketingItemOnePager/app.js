
(function () {
  'use strict';


  var DS_GAP = 'Membergapreport';
  var DS_ITEMS = 'programonepageritemdata';

  var EXCLUDED_MEMBER_PATTERNS = [
    'member o%',
    'member s%',
    'member k%',
    'member h%',
    'member ab%'
  ];
  var EXCLUDED_NOTE = "*Note: These members are not included in this report: Member O, " +
    "Member S, Member K Member H, & Member AB.";

  var MEMBER_SHARE_OF = 24;
  var PURCHASE_YEAR = 2026;
  var WINDOW_DAYS = 371;

  var NO_PURCHASES = 'No member purchases for this program-brand.';
  var STORAGE_KEY = 'programOnePagers.selection';
  var PRINT_HASH_KEY = 'op-print=';
  var PAIR_SEP = ' – ';

  var PRINT_W = 1017;
  var PRINT_H = 777;
  var PRINT_H_SPARE = 0.97;
  var PRINT_MAX_LAYOUT_W = 6000;

  var BANNER_MIN_WIDTH = 1600;
  var BANNER_MIN_RATIO = 4;
  var BANNER_RATIO = 10;
  var BANNER_IDEAL_WIDTH = 3000;
  var BANNER_MAX_BYTES = 20 * 1024 * 1024;
  var BANNER_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
  var BANNER_DB = 'programOnePagers';
  var BANNER_STORE = 'banners';

  var BRAND_LOGOS = {
  };
  var ABC_LOGO = { src: '../assets/logo-full.png', alt: 'Company logo' };
  BRAND_LOGOS.abc = ABC_LOGO;
  var BANNER_CHOICE_KEY = 'programOnePagers.bannerChoice';

  var COLORS = {
    primary: 'var(--primary)',
    accent: 'var(--accent)',
    other: 'var(--other-gray)'
  };


  var THEME_KEY = 'programOnePagers.theme';
  var THEME_HASH_KEY = 'op-theme=';
  var THEME_PRESETS = [
    { name: 'Neutral', primary: '#3d434b', accent: '#c3c8cf' },
    { name: 'Green & Gold', primary: '#3f742e', accent: '#f4b400' },
    { name: 'Navy & Gold', primary: '#1f3a5f', accent: '#e0a100' },
    { name: 'Burgundy & Tan', primary: '#7a1f2b', accent: '#d9b38c' },
    { name: 'Teal & Coral', primary: '#11666b', accent: '#f2795b' },
    { name: 'Slate & Sky', primary: '#334155', accent: '#7cc4f2' },
    { name: 'Navy & Red', primary: '#14213d', accent: '#e63946' },
    { name: 'Black & Red', primary: '#1f1f1f', accent: '#d62828' },
    { name: 'Charcoal & Orange', primary: '#2f3640', accent: '#f28c28' },
    { name: 'Steel & Yellow', primary: '#37474f', accent: '#ffd54f' },
    { name: 'Royal & Silver', primary: '#233d91', accent: '#c0c7d1' },
    { name: 'Ocean & Aqua', primary: '#0b4f6c', accent: '#5fd3c7' },
    { name: 'Forest & Lime', primary: '#234d20', accent: '#a4c639' },
    { name: 'Hunter & Orange', primary: '#1b4332', accent: '#f4a261' },
    { name: 'Olive & Rust', primary: '#4b5320', accent: '#d2691e' },
    { name: 'Brick & Sand', primary: '#8b2e16', accent: '#e9c46a' },
    { name: 'Maroon & Gray', primary: '#6d1a36', accent: '#b8bec6' },
    { name: 'Chocolate & Cream', primary: '#4a2e1f', accent: '#e8d3a9' },
    { name: 'Purple & Gold', primary: '#4b2a7b', accent: '#f2c14e' },
    { name: 'Plum & Peach', primary: '#4b2c5e', accent: '#f6b38e' }
  ];
  var DEFAULT_GAP = { gapText: '#8f1d12', gapBg: '#fbd9d6' };
  var DEFAULT_THEME = {
    primary: THEME_PRESETS[0].primary, accent: THEME_PRESETS[0].accent,
    gapText: DEFAULT_GAP.gapText, gapBg: DEFAULT_GAP.gapBg,
    bannerBg: null
  };
  var THEME_KEYS = ['primary', 'accent', 'gapText', 'gapBg', 'bannerBg'];
  var NAVY = '#0b1f3f';
  var WHITE = '#ffffff';

  function isHex(v) { return /^#[0-9a-f]{6}$/i.test(String(v || '')); }

  function hexToRgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgbToHex(rgb) {
    return '#' + rgb.map(function (c) { return Math.round(c).toString(16).padStart(2, '0'); }).join('');
  }

  function mixHex(a, b, weight) {
    var ra = hexToRgb(a), rb = hexToRgb(b);
    return rgbToHex(ra.map(function (c, i) { return c * weight + rb[i] * (1 - weight); }));
  }

  function luminance(hex) {
    var c = hexToRgb(hex).map(function (v) {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  function contrast(a, b) {
    var la = luminance(a), lb = luminance(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }

  function readableOn(bg) {
    return contrast(WHITE, bg) >= contrast(NAVY, bg) ? WHITE : NAVY;
  }

  function applyTheme(theme) {
    var primary = theme.primary.toLowerCase();
    var accent = theme.accent.toLowerCase();
    var prev = state.theme || DEFAULT_GAP;
    var gapText = (isHex(theme.gapText) ? theme.gapText : prev.gapText).toLowerCase();
    var gapBg = (isHex(theme.gapBg) ? theme.gapBg : prev.gapBg).toLowerCase();
    var bannerBg = theme.bannerBg === undefined ? prev.bannerBg : theme.bannerBg;
    bannerBg = isHex(bannerBg) ? bannerBg.toLowerCase() : null;
    var root = document.documentElement.style;

    var primaryDark = mixHex(primary, '#000000', 0.7);
    var onPrimary = Math.min(contrast(WHITE, primary), contrast(WHITE, primaryDark)) >= 4.5 ? WHITE : readableOn(primary);
    var accentOnPrimary = Math.min(contrast(accent, primary), contrast(accent, primaryDark)) >= 3 ? accent : onPrimary;

    var readableText = function (hex) {
      for (var i = 0; i < 12 && contrast(hex, WHITE) < 4.5; i++) hex = mixHex(hex, '#000000', 0.85);
      return hex;
    };
    var accentText = readableText(accent);
    var primaryText = readableText(primaryDark);

    root.setProperty('--primary', primary);
    root.setProperty('--accent', accent);
    root.setProperty('--on-primary', onPrimary);
    root.setProperty('--on-accent', readableOn(accent));
    root.setProperty('--accent-on-primary', accentOnPrimary);
    root.setProperty('--accent-text', accentText);
    root.setProperty('--primary-text', primaryText);
    root.setProperty('--gap-text', gapText);
    root.setProperty('--gap-bg', gapBg);
    root.setProperty('--banner-fill', bannerBg || accent);

    state.theme = { primary: primary, accent: accent, gapText: gapText, gapBg: gapBg, bannerBg: bannerBg };
    syncThemeControls();
  }

  function saveTheme(theme) {
    try { localStorage.setItem(THEME_KEY, JSON.stringify(theme)); } catch (e) {  }
  }

  function loadTheme() {
    try {
      var t = JSON.parse(localStorage.getItem(THEME_KEY) || 'null');
      return t && isHex(t.primary) && isHex(t.accent) ? t : null;
    } catch (e) {
      return null;
    }
  }

  function themeFromHash() {
    var m = /op-theme=([0-9a-f]{6})-([0-9a-f]{6})(?:-([0-9a-f]{6})-([0-9a-f]{6})(?:-([0-9a-f]{6}))?)?/i
      .exec(window.location.hash || '');
    if (!m) return null;
    var t = { primary: '#' + m[1], accent: '#' + m[2], bannerBg: m[5] ? '#' + m[5] : null };
    if (m[3]) { t.gapText = '#' + m[3]; t.gapBg = '#' + m[4]; }
    return t;
  }

  function themeToHash(t) {
    var parts = [t.primary, t.accent, t.gapText, t.gapBg];
    if (t.bannerBg) parts.push(t.bannerBg);
    return THEME_HASH_KEY + parts.map(function (h) { return h.slice(1); }).join('-');
  }

  function setTheme(theme) {
    applyTheme(theme);
    saveTheme(state.theme);
  }

  function setThemeKey(key, hex) {
    var t = {};
    THEME_KEYS.forEach(function (k) { t[k] = state.theme[k]; });
    t[key] = hex;
    setTheme(t);
  }

  function buildThemeControls() {
    var wrap = $('theme-presets');
    wrap.replaceChildren.apply(wrap, THEME_PRESETS.map(function (p) {
      var btn = el('button', {
        type: 'button',
        className: 'swatch',
        title: p.name,
        'aria-label': p.name + ' colors',
        'aria-pressed': 'false'
      }, [
        el('span', { className: 'swatch-half', style: 'background:' + p.primary }),
        el('span', { className: 'swatch-half', style: 'background:' + p.accent })
      ]);
      btn.dataset.primary = p.primary;
      btn.dataset.accent = p.accent;
      btn.addEventListener('click', function () { setTheme(p); });
      return btn;
    }));

    $('theme-primary').addEventListener('input', function (e) {
      setThemeKey('primary', e.target.value);
    });
    $('theme-accent').addEventListener('input', function (e) {
      setThemeKey('accent', e.target.value);
    });
    $('theme-gap-text').addEventListener('input', function (e) {
      setThemeKey('gapText', e.target.value);
    });
    $('theme-gap-bg').addEventListener('input', function (e) {
      setThemeKey('gapBg', e.target.value);
    });
    $('theme-banner-bg').addEventListener('input', function (e) {
      setThemeKey('bannerBg', e.target.value);
    });
    wireHexInput('theme-banner-bg-hex', 'bannerBg');
    wireHexInput('theme-primary-hex', 'primary');
    wireHexInput('theme-accent-hex', 'accent');
    wireHexInput('theme-gap-text-hex', 'gapText');
    wireHexInput('theme-gap-bg-hex', 'gapBg');
    $('theme-reset').addEventListener('click', function () { setTheme(DEFAULT_THEME); });
    addEyedropButtons();
  }

  var EYEDROP_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2 22 1-1h3l9-9M3 21v-3l9-9M15 6l3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4z"/></svg>';
  function addEyedropButtons() {
    if (!window.EyeDropper) return;
    var rows = [
      ['theme-primary', 'primary', 'Main'],
      ['theme-accent', 'accent', 'Accent'],
      ['theme-gap-text', 'gapText', 'No-buy row text'],
      ['theme-gap-bg', 'gapBg', 'No-buy row fill'],
      ['theme-banner-bg', 'bannerBg', 'Banner background']
    ];
    document.querySelector('.theme-custom').classList.add('has-eyedrop');
    rows.forEach(function (r) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'eyedrop-btn';
      btn.title = 'Pick the ' + r[2].toLowerCase() + ' color from anywhere on screen';
      btn.setAttribute('aria-label', 'Pick ' + r[2].toLowerCase() + ' color from screen');
      btn.innerHTML = EYEDROP_SVG + '<span>Pick</span>';
      btn.addEventListener('click', function () {
        new window.EyeDropper().open().then(function (res) {
          var hex = parseHex(res && res.sRGBHex, false);
          if (hex) setThemeKey(r[1], hex);
        }).catch(function () {  });
      });
      var hexBox = $(r[0] + '-hex');
      hexBox.parentNode.insertBefore(btn, hexBox.nextSibling);
    });
  }

  function parseHex(v, allowShort) {
    var s = String(v || '').trim().replace(/^#/, '').toLowerCase();
    if (allowShort && /^[0-9a-f]{3}$/.test(s)) s = s.replace(/(.)/g, '$1$1');
    return /^[0-9a-f]{6}$/.test(s) ? '#' + s : null;
  }

  function wireHexInput(id, key) {
    var input = $(id);
    var apply = function (hex) { setThemeKey(key, hex); };
    input.addEventListener('input', function () {
      var hex = parseHex(input.value, false);
      input.classList.toggle('invalid', !hex && input.value.replace(/^#/, '').length >= 6);
      if (hex) apply(hex);
    });
    input.addEventListener('change', function () {
      var hex = parseHex(input.value, true);
      if (hex) apply(hex);
      input.classList.remove('invalid');
      input.value = themeValue(key);
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') input.blur();
    });
  }

  function themeValue(key) {
    return key === 'bannerBg' ? (state.theme.bannerBg || state.theme.accent) : state.theme[key];
  }

  function syncThemeControls() {
    if (!state.theme) return;
    $('theme-primary').value = state.theme.primary;
    $('theme-accent').value = state.theme.accent;
    $('theme-gap-text').value = state.theme.gapText;
    $('theme-gap-bg').value = state.theme.gapBg;
    $('theme-banner-bg').value = themeValue('bannerBg');
    [['theme-primary-hex', 'primary'], ['theme-accent-hex', 'accent'],
     ['theme-gap-text-hex', 'gapText'], ['theme-gap-bg-hex', 'gapBg'],
     ['theme-banner-bg-hex', 'bannerBg']].forEach(function (p) {
      var box = $(p[0]);
      if (document.activeElement !== box) box.value = themeValue(p[1]);
    });
    Array.prototype.forEach.call(document.querySelectorAll('#theme-presets .swatch'), function (b) {
      var on = b.dataset.primary === state.theme.primary && b.dataset.accent === state.theme.accent;
      b.setAttribute('aria-pressed', String(on));
    });
  }


  function sqlStr(v) {
    return "'" + String(v).replace(/'/g, "''") + "'";
  }

  function ymd(d) {
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function matchClause(p) {
    return '`Program Name` = ' + sqlStr(p.program) + ' AND `Brand` = ' + sqlStr(p.brand);
  }

  function dateClause() {
    var today = new Date();
    var start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - WINDOW_DAYS);
    return "`Invoice Date` >= '" + ymd(start) + "' AND `Invoice Date` <= '" + ymd(today) + "'";
  }

  function notExcludedClause() {
    return EXCLUDED_MEMBER_PATTERNS.map(function (x) {
      return "LOWER(COALESCE(`Member Name`, '')) NOT LIKE " + sqlStr(x);
    }).join(' AND ');
  }

  function likeToRegExp(pattern) {
    var body = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.');
    return new RegExp('^' + body + '$', 'i');
  }
  var EXCLUDED_MEMBER_RES = EXCLUDED_MEMBER_PATTERNS.map(likeToRegExp);

  function isExcludedMember(name) {
    var n = String(name || '').trim();
    return EXCLUDED_MEMBER_RES.some(function (re) { return re.test(n); });
  }

  var ITEM_PURCHASES =
    "SUM(CASE WHEN `Line Type` = 'Actuals' AND `Member Type` <> 'Total ABC' AND `Summary Type` = 'Item' " +
    'THEN `Retail Dollars` END)';
  var CORE_PURCHASES =
    "SUM(CASE WHEN `Line Type` = 'Actuals' AND `Member Type` <> 'Total ABC' AND `Core Item` = 'Yes' " +
    'THEN `Retail Dollars` END)';
  var MSRP = "SUM(CASE WHEN `Line Type` = 'Actuals' AND `Summary Type` = 'Program' THEN `MSRP Retail Dollars` ELSE 0 END)";
  var COST = "SUM(CASE WHEN `Line Type` = 'Actuals' AND `Summary Type` = 'Program' THEN `Member Cost` ELSE 0 END)";

  function runSql(alias, sql) {
    return domo.post('/sql/v1/' + alias, sql, { contentType: 'text/plain' }).then(function (res) {
      if (res && Array.isArray(res.rows)) return res.rows;
      if (Array.isArray(res)) {
        return res.map(function (r) { return Array.isArray(r) ? r : Object.keys(r).map(function (k) { return r[k]; }); });
      }
      throw new Error('Unexpected response from the Domo SQL API.');
    });
  }

  function errorReason(err) {
    if (!err) return 'Query failed.';
    if (typeof err === 'string') return err;
    return err.message || err.statusText || 'Query failed.';
  }


  function num(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }

  function cleanText(v) {
    if (v === null || v === undefined) return '';
    var s = String(v).trim();
    return s.toLowerCase() === 'null' ? '' : s;
  }

  var DASH = '–';

  function fmtDollars(n) {
    if (n === null || n === undefined) return DASH;
    var r = Math.round(n);
    if (r === 0) return '$0';
    return (r < 0 ? '-$' : '$') + Math.abs(r).toLocaleString('en-US');
  }

  function fmtCents(n) {
    if (n === null || n === undefined) return '';
    return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtPct(x, decimals) {
    if (x === null || x === undefined || !isFinite(x)) return DASH;
    return (x * 100).toFixed(decimals) + '%';
  }

  function fmtInt(n) {
    if (n === null || n === undefined) return DASH;
    return Math.round(n).toLocaleString('en-US');
  }

  function el(tag, props, children) {
    var node = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (k) {
        if (k === 'style') node.setAttribute('style', props[k]);
        else if (k in node) node[k] = props[k];
        else node.setAttribute(k, props[k]);
      });
    }
    [].concat(children === undefined ? [] : children).forEach(function (c) {
      if (c === null || c === undefined) return;
      node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
    return node;
  }

  function setMessage(container, text, cls) {
    container.replaceChildren(el('p', { className: cls || 'muted' }, text));
  }

  function $(id) { return document.getElementById(id); }


  function saveSelection(p) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); } catch (e) {  }
  }

  function loadSelection() {
    try {
      var v = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      return v && v.program && v.brand ? v : null;
    } catch (e) {
      return null;
    }
  }


  var state = {
    programs: [],
    openProgram: null,
    query: '',
    selected: null,
    loadSeq: 0,
    members: null,
    coreInProgram: null,
    sort: { key: 'perStore', dir: 'desc' },
    theme: null,
    bannerUrl: null,
    bannerRec: null
  };


  function bannerKey(p) { return p.program + '\u0000' + p.brand; }

  function brandKey(brand) {
    return String(brand || '').toLowerCase().replace(/\s*[+&]\s*/g, ' and ').replace(/[^a-z0-9]/g, '');
  }

  function brandLogo(brand) {
    var k = brandKey(brand);
    return Object.prototype.hasOwnProperty.call(BRAND_LOGOS, k) ? BRAND_LOGOS[k] : null;
  }

  function loadBannerChoices() {
    try { return JSON.parse(localStorage.getItem(BANNER_CHOICE_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveBannerChoice(p, choice) {
    try {
      var all = loadBannerChoices();
      all[bannerKey(p)] = choice;
      localStorage.setItem(BANNER_CHOICE_KEY, JSON.stringify(all));
    } catch (e) {  }
  }

  var sessionChoices = {};
  function bannerMode(p) {
    if (!p) return 'upload';
    if (brandLogo(p.brand)) return 'brand';
    var k = bannerKey(p);
    var c = Object.prototype.hasOwnProperty.call(sessionChoices, k) ? sessionChoices[k] : loadBannerChoices()[k];
    return c === 'upload' ? 'upload' : 'abc';
  }

  function setBannerChoice(choice) {
    var p = state.selected;
    if (!p || bannerMode(p) === 'brand') return;
    sessionChoices[bannerKey(p)] = choice;
    saveBannerChoice(p, choice);
    bannerMessage('');
    renderBanner();
  }

  function dropDisabled() { return bannerMode(state.selected) !== 'upload'; }

  var logoTransparency = {};
  function isTransparentLogo(src) {
    if (!logoTransparency[src]) {
      logoTransparency[src] = new Promise(function (resolve) {
        var probe = new Image();
        probe.crossOrigin = 'anonymous';
        probe.onload = function () {
          try {
            var w = probe.naturalWidth, h = probe.naturalHeight;
            var c = document.createElement('canvas');
            c.width = w; c.height = h;
            var ctx = c.getContext('2d');
            ctx.drawImage(probe, 0, 0);
            var corners = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]];
            resolve(corners.some(function (pt) { return ctx.getImageData(pt[0], pt[1], 1, 1).data[3] < 250; }));
          } catch (e) {
            resolve(true);
          }
        };
        probe.onerror = function () { resolve(true); };
        probe.src = src;
      });
    }
    return logoTransparency[src];
  }

  function showLogo(logo) {
    var img = $('banner-logo');
    var banner = $('banner');
    if (logo && img.getAttribute('src') === logo.src && !img.hidden) return;
    banner.classList.toggle('has-logo', !!logo);
    banner.classList.remove('logo-fill');
    if (logo) {
      img.onerror = function () {
        img.hidden = true;
        banner.classList.remove('has-logo', 'logo-fill');
      };
      img.src = logo.src;
      img.alt = logo.alt;
      img.hidden = false;
      isTransparentLogo(logo.src).then(function (transparent) {
        if (transparent && !img.hidden && img.getAttribute('src') === logo.src) banner.classList.add('logo-fill');
      });
    } else {
      img.onerror = null;
      img.removeAttribute('src');
      img.alt = '';
      img.hidden = true;
    }
  }

  function renderBanner() {
    var p = state.selected;
    var mode = bannerMode(p);
    var banner = $('banner');
    banner.classList.toggle('has-choice', mode !== 'brand');
    banner.classList.toggle('no-drop', mode !== 'upload');
    Array.prototype.forEach.call(document.querySelectorAll('#banner-choice .banner-choice-btn'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.choice === mode));
    });
    if (mode === 'upload') {
      showLogo(null);
      showBanner(state.bannerRec);
    } else {
      showBanner(null);
      showLogo(mode === 'brand' ? brandLogo(p.brand) : ABC_LOGO);
    }
  }

  function samePair(a, b) {
    return !!a && !!b && a.program === b.program && a.brand === b.brand;
  }

  var bannerDbPromise = null;
  function openBannerDb() {
    if (!bannerDbPromise) {
      bannerDbPromise = new Promise(function (resolve, reject) {
        var req = indexedDB.open(BANNER_DB, 1);
        req.onupgradeneeded = function () { req.result.createObjectStore(BANNER_STORE); };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      }).catch(function (err) {
        bannerDbPromise = null;
        throw err;
      });
    }
    return bannerDbPromise;
  }

  function bannerStore(mode, fn) {
    return openBannerDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(BANNER_STORE, mode);
        var req = fn(tx.objectStore(BANNER_STORE));
        tx.oncomplete = function () { resolve(req.result); };
        tx.onerror = tx.onabort = function () { reject(tx.error); };
      });
    });
  }

  function getBanner(p) {
    return bannerStore('readonly', function (s) { return s.get(bannerKey(p)); });
  }
  function putBanner(p, rec) {
    return bannerStore('readwrite', function (s) { return s.put(rec, bannerKey(p)); });
  }
  function deleteBanner(p) {
    return bannerStore('readwrite', function (s) { return s.delete(bannerKey(p)); });
  }

  function px(n) { return Math.round(n).toLocaleString('en-US'); }

  function bannerInstructions() {
    var idealH = BANNER_IDEAL_WIDTH / BANNER_RATIO;
    var minW = BANNER_MIN_WIDTH;
    return [
      el('p', null, [
        el('strong', null, 'Best size: ' + px(BANNER_IDEAL_WIDTH) + ' × ' + px(idealH) + ' px'),
        ' (' + BANNER_RATIO + ' times as wide as tall). This fills the banner strip edge to edge.'
      ]),
      el('p', null, 'Any size with the same shape works, for example ' + px(minW * 1.5) + ' × ' +
        px(minW * 1.5 / BANNER_RATIO) + ' or ' + px(minW) + ' × ' + px(minW / BANNER_RATIO) + '.'),
      el('p', null, 'Minimum: ' + px(minW) + ' px wide and ' + BANNER_MIN_RATIO + ' times as wide as tall. ' +
        'Narrower pictures are centered with blurred sides.'),
      el('p', null, 'PNG, JPG or WebP, under ' + (BANNER_MAX_BYTES / 1048576) + ' MB.')
    ];
  }

  function bannerFitNote(size) {
    var ratio = size.width / size.height;
    if (Math.abs(ratio - BANNER_RATIO) / BANNER_RATIO <= 0.1) return '';
    var idealH = BANNER_IDEAL_WIDTH / BANNER_RATIO;
    return 'Banner added. This picture is ' + px(size.width) + ' × ' + px(size.height) + ' px (about ' +
      ratio.toFixed(1) + ' : 1), so ' + (ratio < BANNER_RATIO ? 'the sides' : 'the top and bottom') +
      ' show a blurred fill. For edge to edge, use ' + px(BANNER_IDEAL_WIDTH) + ' × ' + px(idealH) + ' px.';
  }

  function bannerMessage(text, isError) {
    var m = $('banner-msg');
    m.textContent = text || '';
    m.className = 'banner-msg' + (isError ? ' error' : '');
    m.hidden = !text;
  }

  function readImageSize(blob) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(blob);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('That file could not be opened as a picture.'));
      };
      img.src = url;
    });
  }

  function bannerSizeProblem(size) {
    var dims = size.width.toLocaleString('en-US') + ' × ' + size.height.toLocaleString('en-US') + ' px';
    if (size.width < BANNER_MIN_WIDTH) {
      return 'That picture is ' + dims + '. Banner pictures must be at least ' +
        BANNER_MIN_WIDTH.toLocaleString('en-US') + ' px wide, or they print blurry.';
    }
    if (!size.height || size.width / size.height < BANNER_MIN_RATIO) {
      return 'That picture is ' + dims + ' (about ' + (size.width / size.height).toFixed(1) +
        ' : 1), which is not wide enough. Banner pictures must be at least ' + BANNER_MIN_RATIO +
        ' times as wide as they are tall. Crop it to a wider strip and try again.';
    }
    return null;
  }

  function showBanner(rec) {
    var img = $('banner-img');
    if (state.bannerUrl) {
      URL.revokeObjectURL(state.bannerUrl);
      state.bannerUrl = null;
    }
    var has = !!(rec && rec.blob);
    var banner = $('banner');
    banner.style.removeProperty('--banner-bg');
    if (has) {
      var url = URL.createObjectURL(rec.blob);
      state.bannerUrl = url;
      banner.style.setProperty('--banner-bg', 'url("' + url + '")');
      img.src = url;
      img.alt = state.selected ? 'Banner: ' + state.selected.program + PAIR_SEP + state.selected.brand : 'Banner';
    } else {
      img.removeAttribute('src');
      img.alt = '';
    }
    img.hidden = !has;
    $('banner').classList.toggle('has-image', has);
  }

  function handleBannerFile(file) {
    var p = state.selected;
    if (!p || !file || dropDisabled()) return;
    if (BANNER_TYPES.indexOf(file.type) === -1) {
      bannerMessage('That file is not a PNG, JPG or WebP picture.', true);
      return;
    }
    if (file.size > BANNER_MAX_BYTES) {
      bannerMessage('That picture is ' + (file.size / 1048576).toFixed(1) + ' MB. Use one under ' +
        (BANNER_MAX_BYTES / 1048576) + ' MB.', true);
      return;
    }
    bannerMessage('Checking picture…');
    readImageSize(file).then(function (size) {
      var problem = bannerSizeProblem(size);
      if (problem) {
        bannerMessage(problem, true);
        return;
      }
      var rec = { blob: file, width: size.width, height: size.height, name: file.name };
      if (samePair(p, state.selected)) {
        state.bannerRec = rec;
        renderBanner();
      }
      return putBanner(p, rec).then(function () {
        if (samePair(p, state.selected)) bannerMessage(bannerFitNote(size));
      }, function (err) {
        console.warn('Banner could not be saved.', err);
        if (samePair(p, state.selected)) {
          bannerMessage('Banner is showing, but this browser could not save it. It will be gone after a reload, ' +
            'and Print may not include it.', true);
        }
      });
    }, function (err) {
      bannerMessage(err.message, true);
    });
  }

  function removeBanner() {
    var p = state.selected;
    if (!p) return;
    state.bannerRec = null;
    renderBanner();
    bannerMessage('');
    deleteBanner(p).catch(function (err) {
      console.warn('Banner could not be removed from storage.', err);
      bannerMessage('Banner hidden, but this browser could not delete the saved copy. It may come back after a reload.', true);
    });
  }

  function hasFiles(e) {
    var types = e.dataTransfer && e.dataTransfer.types;
    return !!types && Array.prototype.indexOf.call(types, 'Files') !== -1;
  }

  function wireBanner() {
    var zone = $('banner');
    var fileInput = $('banner-file');
    var depth = 0;

    zone.style.setProperty('--banner-ratio', String(BANNER_RATIO));
    var req = $('banner-req');
    req.replaceChildren.apply(req, bannerInstructions());

    var refuseDrop = function (e) {
      if (!hasFiles(e) || !dropDisabled()) return false;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'none';
      if (e.type === 'drop' && bannerMode(state.selected) === 'abc') {
        bannerMessage('To use your own picture, switch the banner toggle to "Upload picture" first.', true);
      }
      return true;
    };

    Array.prototype.forEach.call(document.querySelectorAll('#banner-choice .banner-choice-btn'), function (b) {
      b.addEventListener('click', function () { setBannerChoice(b.dataset.choice); });
    });

    zone.addEventListener('dragenter', function (e) {
      if (!hasFiles(e) || refuseDrop(e)) return;
      e.preventDefault();
      depth++;
      zone.classList.add('drag-over');
    });
    zone.addEventListener('dragover', function (e) {
      if (!hasFiles(e) || refuseDrop(e)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    });
    zone.addEventListener('dragleave', function () {
      depth = Math.max(0, depth - 1);
      if (!depth) zone.classList.remove('drag-over');
    });
    zone.addEventListener('drop', function (e) {
      if (!hasFiles(e) || refuseDrop(e)) return;
      e.preventDefault();
      depth = 0;
      zone.classList.remove('drag-over');
      var files = e.dataTransfer.files;
      if (files.length > 1) {
        bannerMessage('Drop one picture at a time.', true);
        return;
      }
      handleBannerFile(files[0]);
    });

    window.addEventListener('dragover', function (e) {
      if (!hasFiles(e) || zone.contains(e.target)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'none';
    });
    window.addEventListener('drop', function (e) {
      if (hasFiles(e) && !zone.contains(e.target)) e.preventDefault();
    });

    var browse = function () { fileInput.click(); };
    $('banner-browse').addEventListener('click', browse);
    $('banner-replace').addEventListener('click', browse);
    $('banner-remove').addEventListener('click', removeBanner);
    fileInput.addEventListener('change', function () {
      handleBannerFile(fileInput.files[0]);
      fileInput.value = '';
    });
  }


  function loadPrograms() {
    var q1 = 'SELECT `Program Name`, `Brand` FROM ' + DS_GAP + ' GROUP BY `Program Name`, `Brand`';
    var q2 = 'SELECT `Program Name`, `Brand` FROM ' + DS_ITEMS + ' GROUP BY `Program Name`, `Brand` ' +
      "HAVING SUM(CASE WHEN `Core Item` = 'Yes' THEN 1 ELSE 0 END) > 0";

    return Promise.all([
      runSql(DS_GAP, q1),
      runSql(DS_ITEMS, q2).catch(function (err) {
        console.warn('Core-item program list failed; showing every program.', err);
        return null;
      })
    ]).then(function (results) {
      var key = function (p, b) { return p + '\u0000' + b; };
      var allowed = null;
      if (results[1]) {
        allowed = new Set(results[1].map(function (r) { return key(cleanText(r[0]), cleanText(r[1])); }));
      }

      var seen = new Set();
      var pairs = [];
      results[0].forEach(function (r) {
        var p = cleanText(r[0]);
        var b = cleanText(r[1]);
        if (!p || !b) return;
        var k = key(p, b);
        if (seen.has(k)) return;
        if (allowed && !allowed.has(k)) return;
        seen.add(k);
        pairs.push({ program: p, brand: b });
      });

      pairs.sort(function (a, b) {
        return a.program.localeCompare(b.program) || a.brand.localeCompare(b.brand);
      });

      var byProgram = new Map();
      pairs.forEach(function (pr) {
        if (!byProgram.has(pr.program)) byProgram.set(pr.program, []);
        byProgram.get(pr.program).push(pr.brand);
      });
      state.programs = Array.from(byProgram, function (entry) { return { name: entry[0], brands: entry[1] }; });
      renderList();
    });
  }

  function visiblePrograms() {
    var q = state.query.trim().toLowerCase();
    if (!q) {
      return state.programs.map(function (pr) { return { program: pr, brands: pr.brands }; });
    }
    var out = [];
    state.programs.forEach(function (pr) {
      if (pr.name.toLowerCase().indexOf(q) !== -1) {
        out.push({ program: pr, brands: pr.brands });
        return;
      }
      var brands = pr.brands.filter(function (b) { return b.toLowerCase().indexOf(q) !== -1; });
      if (brands.length) out.push({ program: pr, brands: brands });
    });
    return out;
  }

  function renderList() {
    var searching = state.query.trim() !== '';
    var visible = visiblePrograms();
    var total = state.programs.length;

    $('count').className = 'count';
    $('count').textContent = searching
      ? visible.length + ' of ' + total + ' programs match'
      : total + ' programs';

    var list = $('program-list');
    var frag = document.createDocumentFragment();

    visible.forEach(function (v) {
      var name = v.program.name;
      var open = searching || state.openProgram === name;
      var li = el('li');

      var row = el('button', { type: 'button', className: 'program-row', 'aria-expanded': String(open) }, [
        el('span', { className: 'program-name' }, name),
        el('span', { className: 'program-brands' }, v.brands.length + (v.brands.length === 1 ? ' brand' : ' brands')),
        el('span', { className: 'caret', 'aria-hidden': 'true' }, '›')
      ]);
      row.addEventListener('click', function () {
        state.openProgram = state.openProgram === name ? null : name;
        renderList();
      });
      li.appendChild(row);

      if (open) {
        var ul = el('ul', { className: 'brand-list' });
        v.brands.forEach(function (brand) {
          var isCurrent = !!state.selected && state.selected.program === name && state.selected.brand === brand;
          var b = el('button', { type: 'button', className: 'brand-row', 'aria-current': String(isCurrent) }, brand);
          b.addEventListener('click', function () { selectPair({ program: name, brand: brand }); });
          ul.appendChild(el('li', null, b));
        });
        li.appendChild(ul);
      }
      frag.appendChild(li);
    });

    list.replaceChildren(frag);
  }

  function pairExists(p) {
    return state.programs.some(function (pr) {
      return pr.name === p.program && pr.brands.indexOf(p.brand) !== -1;
    });
  }

  function selectPair(p) {
    state.selected = p;
    state.openProgram = p.program;
    saveSelection(p);
    renderList();
    var loading = loadOnePager(p);
    loading.then(function () { queueScreenFit(); }, function () { queueScreenFit(); });
    return loading;
  }


  function loadOnePager(p) {
    var seq = ++state.loadSeq;
    var current = function () { return seq === state.loadSeq; };

    $('empty').hidden = true;
    $('onepager').hidden = false;
    $('screen-meta').hidden = false;
    $('print-btn').disabled = false;
    $('present-btn').disabled = false;

    $('banner-title').textContent = p.program + PAIR_SEP + p.brand;
    state.bannerRec = null;
    renderBanner();
    bannerMessage('');
    var pBanner = brandLogo(p.brand) ? Promise.resolve() : getBanner(p).then(function (rec) {
      if (!current()) return;
      state.bannerRec = rec || null;
      if (bannerMode(p) === 'upload') renderBanner();
    }, function (err) {
      console.warn('Saved banner could not be read.', err);
    });
    $('id-program').textContent = p.program;
    $('id-brand').textContent = p.brand;
    $('screen-bu').textContent = '…';
    ['kpi-purchases', 'kpi-gm', 'kpi-members', 'kpi-members-pct'].forEach(function (id) {
      $(id).textContent = '…';
      $(id + '-note').textContent = '';
    });
    $('pie-title').textContent = PURCHASE_YEAR + ' Sales: Direct vs Warehouse';
    ['bars', 'pie', 'contact', 'members'].forEach(function (id) { setMessage($(id), 'Loading…', 'loading'); });
    $('excluded-note').textContent = EXCLUDED_NOTE;

    var match = matchClause(p);
    var windowed = match + ' AND ' + dateClause();
    var windowedExcl = windowed + ' AND ' + notExcludedClause();

    var qMatchOnly = 'SELECT MIN(`Business Unit`), CASE WHEN ' + MSRP + ' = 0 THEN 0 ELSE (' + MSRP + ' - ' + COST + ') / ' + MSRP +
      ' END FROM ' + DS_GAP + ' WHERE ' + match;

    var qTotals = 'SELECT ' + ITEM_PURCHASES + ', ' + CORE_PURCHASES + ' FROM ' + DS_GAP + ' WHERE ' + windowedExcl;

    var qPie = 'SELECT `Order Class`, ' + ITEM_PURCHASES + ' FROM ' + DS_GAP + ' WHERE ' + windowedExcl +
      ' GROUP BY `Order Class`';

    var qContact = "SELECT MIN(`Category Manager`), SUM(CASE WHEN `Core Item` = 'Yes' THEN 1 ELSE 0 END), " +
      'COUNT(DISTINCT `ABC Item Number`) FROM ' + DS_ITEMS + ' WHERE ' + match;

    var qMembers = 'SELECT `Member Name`, ' + ITEM_PURCHASES + ', ' +
      "AVG(CASE WHEN `Member Type` <> 'Total ABC' THEN `Comp Store Count` END), " +
      "COUNT(DISTINCT CASE WHEN `Line Type` = 'Opportunity' AND `Member Type` <> 'Total ABC' AND `Summary Type` = 'Item' " +
      "AND `Core Item` = 'Yes' AND `Retail Dollars` = 0 THEN `Gap Report Item Number` END), " +
      "COUNT(DISTINCT CASE WHEN `Line Type` = 'Opportunity' AND `Member Type` <> 'Total ABC' AND `Summary Type` = 'Item' " +
      "AND `Core Item` = 'Yes' THEN `Gap Report Item Number` END) " +
      'FROM ' + DS_GAP + ' WHERE ' + windowedExcl + " AND `Member Type` <> 'Total ABC' GROUP BY `Member Name`";

    var pMatchOnly = runSql(DS_GAP, qMatchOnly).then(function (rows) {
      if (current()) renderMatchOnly(rows[0] || []);
    }, function (err) {
      if (current()) renderMatchOnlyError(err);
    });

    var pTotals = runSql(DS_GAP, qTotals).then(function (rows) {
      if (current()) renderTotals(rows[0] || []);
    }, function (err) {
      if (current()) renderTotalsError(err);
    });

    var pPie = runSql(DS_GAP, qPie).then(function (rows) {
      if (current()) renderPie(rows);
    }, function (err) {
      if (current()) setMessage($('pie'), errorReason(err), 'error-text');
    });

    var pContact = runSql(DS_ITEMS, qContact).then(function (rows) {
      if (current()) renderContact(rows[0] || []);
    }, function (err) {
      if (current()) {
        state.coreInProgram = null;
        setMessage($('contact'), errorReason(err), 'error-text');
      }
    });

    var pMembersRaw = runSql(DS_GAP, qMembers);

    var pMembers = Promise.all([pMembersRaw, pContact]).then(function (res) {
      if (current()) renderMembers(res[0]);
    }, function (err) {
      if (!current()) return;
      setMessage($('members'), errorReason(err), 'error-text');
      ['kpi-members', 'kpi-members-pct'].forEach(function (id) {
        $(id).textContent = DASH;
        $(id + '-note').textContent = errorReason(err);
      });
    });

    return Promise.all([pMatchOnly, pTotals, pPie, pContact, pMembers, pBanner]);
  }

  function renderMatchOnly(row) {
    $('screen-bu').textContent = cleanText(row[0]) || DASH;
    var gm = num(row[1]);
    $('kpi-gm').textContent = fmtPct(gm === null ? 0 : gm, 1);
  }

  function renderMatchOnlyError(err) {
    $('screen-bu').textContent = DASH;
    $('kpi-gm').textContent = DASH;
    $('kpi-gm-note').textContent = errorReason(err);
  }

  function renderTotals(row) {
    var total = num(row[0]) || 0;
    var core = num(row[1]) || 0;

    $('kpi-purchases').textContent = fmtDollars(total);
    $('kpi-purchases').title = fmtCents(total);

    var bars = $('bars');
    if (total === 0 && core === 0) {
      setMessage(bars, NO_PURCHASES);
      return;
    }

    var max = Math.max(total, core);
    var coreShare = total ? fmtPct(core / total, 0) + ' of total' : '';

    var wrap = el('div', { className: 'bars' }, [
      barRow('Total Program', total, max, 'accent', fmtCents(total)),
      barRow('Core Items', core, max, 'primary', fmtCents(core) + (coreShare ? ' · ' + coreShare : ''))
    ]);
    bars.replaceChildren(wrap);
  }

  function barRow(label, value, max, color, tooltip) {
    var content;
    if (value > 0 && max > 0) {
      var pct = Math.min(100, (value / max) * 100);
      content = el('div', { className: 'bar-fill ' + color, style: 'width:' + pct.toFixed(2) + '%', title: tooltip },
        fmtDollars(value));
    } else {
      content = el('span', { className: 'bar-zero', title: tooltip }, fmtDollars(value));
    }
    return el('div', { className: 'bar-row' }, [
      el('span', { className: 'bar-label' }, label),
      el('div', { className: 'bar-track' }, content)
    ]);
  }

  function renderTotalsError(err) {
    $('kpi-purchases').textContent = DASH;
    $('kpi-purchases').title = '';
    $('kpi-purchases-note').textContent = errorReason(err);
    setMessage($('bars'), errorReason(err), 'error-text');
  }

  function renderPie(rows) {
    var sums = { WH: 0, DS: 0, Other: 0 };
    rows.forEach(function (r) {
      var cls = r[0];
      var v = num(r[1]) || 0;
      if (cls === 'Warehouse') sums.WH += v;
      else if (cls === 'Direct') sums.DS += v;
      else sums.Other += v;
    });

    var slices = [
      { name: 'WH · Warehouse', value: sums.WH, color: COLORS.primary },
      { name: 'DS · Direct', value: sums.DS, color: COLORS.accent },
      { name: 'Other order class', value: sums.Other, color: COLORS.other }
    ].filter(function (s) { return s.value > 0; });

    var container = $('pie');
    if (!slices.length) {
      setMessage(container, NO_PURCHASES);
      return;
    }

    var sum = slices.reduce(function (a, s) { return a + s.value; }, 0);
    var svg = pieSvg(slices, sum);

    var legend = el('ul', { className: 'legend' }, slices.map(function (s) {
      return el('li', null, [
        el('span', { className: 'legend-key', style: 'background:' + s.color }),
        el('span', { className: 'legend-name' }, [s.name, el('b', null, fmtPct(s.value / sum, 0))]),
        el('span', { className: 'legend-dollars', title: fmtCents(s.value) }, fmtDollars(s.value))
      ]);
    }));

    container.replaceChildren(el('div', { className: 'pie-wrap' }, [svg, legend]));
  }

  function pieSvg(slices, sum) {
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('class', 'pie-svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', slices.map(function (s) { return s.name + ' ' + fmtPct(s.value / sum, 0); }).join(', '));

    var cx = 50, cy = 50, r = 48;
    var stroke = '1.33';

    if (slices.length === 1) {
      var c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', cx);
      c.setAttribute('cy', cy);
      c.setAttribute('r', r);
      c.style.fill = slices[0].color;
      svg.appendChild(c);
      return svg;
    }

    var angle = -Math.PI / 2;
    slices.forEach(function (s) {
      var sweep = (s.value / sum) * Math.PI * 2;
      var a1 = angle + sweep;
      var x0 = cx + r * Math.cos(angle), y0 = cy + r * Math.sin(angle);
      var x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      var large = sweep > Math.PI ? 1 : 0;
      var path = document.createElementNS(NS, 'path');
      path.setAttribute('d', 'M' + cx + ' ' + cy + ' L' + x0.toFixed(3) + ' ' + y0.toFixed(3) +
        ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x1.toFixed(3) + ' ' + y1.toFixed(3) + ' Z');
      path.style.fill = s.color;
      path.setAttribute('stroke', '#fff');
      path.setAttribute('stroke-width', stroke);
      path.setAttribute('stroke-linejoin', 'round');
      svg.appendChild(path);
      angle = a1;
    });
    return svg;
  }

  function renderContact(row) {
    var manager = cleanText(row[0]);
    var coreCount = num(row[1]);
    var itemCount = num(row[2]);
    state.coreInProgram = coreCount;

    var table = el('table', { className: 'contact-table' }, el('tbody', null, [
      contactRow('ABC Category Manager', manager || DASH),
      contactRow('# of Core Items in Program', coreCount === null ? DASH : fmtInt(coreCount)),
      contactRow('Total # of Items in Program', itemCount === null ? DASH : fmtInt(itemCount))
    ]));

    var parts = [table];
    if (!manager && !itemCount) {
      parts.push(el('p', { className: 'contact-note' },
        'No rows in programonepageritemdata matched this program and brand.'));
    }
    $('contact').replaceChildren.apply($('contact'), parts);
  }

  function contactRow(label, value) {
    return el('tr', null, [el('th', { scope: 'row' }, label), el('td', null, value)]);
  }

  var MEMBER_COLUMNS = [
    { key: 'name', label: ['Member Name'] },
    { key: 'perStore', label: ['Member Purchases', 'Per Store'] },
    { key: 'purchases', label: ['Total', 'Member Purchases'] },
    { key: 'stores', label: ['Active', 'Store Count'] },
    { key: 'coreCarried', label: ['# of Core', 'Items Carried'] },
    { key: 'corePct', label: ['% of Core', 'Items Carried'] }
  ];

  function renderMembers(rows) {
    var members = rows.map(function (r) {
      var name = String(r[0] === null || r[0] === undefined ? '' : r[0]).trim() || 'Unknown member';
      var purchases = num(r[1]);
      var stores = num(r[2]);
      var coreCarried = num(r[3]) || 0;
      var coreTotal = num(r[4]) || 0;
      var perStore = (purchases === null || !stores) ? null : purchases / stores;
      return {
        name: name,
        purchases: purchases,
        stores: stores,
        coreCarried: coreCarried,
        corePct: coreTotal ? coreCarried / coreTotal : null,
        perStore: perStore,
        gap: perStore === null
      };
    }).filter(function (m) { return !isExcludedMember(m.name); }).map(function (m) {
      if (window.POSMemberNames) m.name = POSMemberNames.short(m.name);
      return m;
    });

    state.members = members;

    var participating = members.filter(function (m) { return !m.gap; }).length;
    $('kpi-members').textContent = fmtInt(participating);
    $('kpi-members-pct').textContent = fmtPct(participating / MEMBER_SHARE_OF, 0);

    drawMembersTable();
  }

  function sortMembers(list) {
    var key = state.sort.key;
    var dir = state.sort.dir === 'asc' ? 1 : -1;
    return list.slice().sort(function (a, b) {
      var va = a[key], vb = b[key];
      var blankA = va === null || va === undefined || va === '';
      var blankB = vb === null || vb === undefined || vb === '';
      if (blankA && blankB) return 0;
      if (blankA) return 1;
      if (blankB) return -1;
      if (key === 'name') return dir * String(va).localeCompare(String(vb));
      return dir * (va - vb);
    });
  }

  function drawMembersTable() {
    var container = $('members');
    var members = state.members || [];
    if (!members.length) {
      setMessage(container, NO_PURCHASES);
      container.firstChild.classList.add('members-empty');
      return;
    }

    var coreN = state.coreInProgram === null || state.coreInProgram === undefined ? DASH : fmtInt(state.coreInProgram);

    var headRow = el('tr', null, MEMBER_COLUMNS.map(function (c) {
      var active = state.sort.key === c.key;
      var parts = [];
      c.label.forEach(function (line, i) {
        if (i) parts.push(el('br'));
        parts.push(line);
      });
      parts.push(el('span', { className: 'sort-ind', 'aria-hidden': 'true' }, active ? (state.sort.dir === 'asc' ? '▲' : '▼') : ''));
      var btn = el('button', { type: 'button', className: 'sort-btn' }, parts);
      btn.addEventListener('click', function () { onSort(c.key); });
      return el('th', {
        scope: 'col',
        'aria-sort': active ? (state.sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'
      }, btn);
    }));

    var body = el('tbody', null, sortMembers(members).map(function (m) {
      return el('tr', { className: m.gap ? 'gap-row' : '' }, [
        el('td', { className: 'member-name' }, m.name),
        el('td', { title: fmtCents(m.perStore) }, m.perStore === null ? '' : fmtDollars(m.perStore)),
        el('td', { title: fmtCents(m.purchases) }, m.purchases === null ? '' : fmtDollars(m.purchases)),
        el('td', null, m.stores === null ? '' : fmtInt(m.stores)),
        el('td', { className: 'nowrap' }, [String(m.coreCarried), el('span', { className: 'of' }, ' / ' + coreN)]),
        el('td', null, m.corePct === null ? '' : fmtPct(m.corePct, 0))
      ]);
    }));

    var nonGap = members.filter(function (m) { return !m.gap; });
    var totalPurchases = nonGap.reduce(function (a, m) { return a + (m.purchases || 0); }, 0);
    var totalStores = nonGap.reduce(function (a, m) { return a + Math.round(m.stores || 0); }, 0);

    var foot = el('tfoot', null, el('tr', null, [
      el('td', null, 'Grand Total'),
      el('td', null, DASH),
      el('td', { title: fmtCents(totalPurchases) }, fmtDollars(totalPurchases)),
      el('td', null, fmtInt(totalStores)),
      el('td', null, DASH),
      el('td', null, DASH)
    ]));

    container.replaceChildren(el('table', { className: 'members-table' }, [el('thead', null, headRow), body, foot]));
  }

  function onSort(key) {
    if (state.sort.key === key) {
      state.sort.dir = state.sort.dir === 'asc' ? 'desc' : 'asc';
    } else {
      state.sort = { key: key, dir: key === 'name' ? 'asc' : 'desc' };
    }
    drawMembersTable();
  }


  function inDomoFrame() {
    try { return window.self !== window.top; } catch (e) { return true; }
  }

  function onPrintClick() {
    if (!state.selected) return;
    if (inDomoFrame()) {
      var url = window.location.href.split('#')[0] + '#' +
        themeToHash(state.theme) + '&' +
        PRINT_HASH_KEY + encodeURIComponent(state.selected.program + PAIR_SEP + state.selected.brand);
      domo.navigate(url, true);
    } else {
      printNow();
    }
  }

  function fitOnePager(boxW, boxH) {
    var op = $('onepager');
    document.body.classList.add('print-mode');
    op.style.zoom = '1';

    var heightAt = function (w) {
      op.style.width = w + 'px';
      return op.getBoundingClientRect().height;
    };
    var ratio = boxH / boxW;
    var fits = function (w) { return heightAt(w) / w <= ratio; };

    var width = PRINT_W;
    if (!fits(PRINT_W)) {
      if (fits(PRINT_MAX_LAYOUT_W)) {
        var lo = PRINT_W, hi = PRINT_MAX_LAYOUT_W;
        while (hi - lo > 4) {
          var mid = Math.floor((lo + hi) / 2);
          if (fits(mid)) hi = mid; else lo = mid;
        }
        width = hi;
      } else {
        width = PRINT_MAX_LAYOUT_W;
      }
    }

    var h = heightAt(width);
    var zoom = Math.min(boxW / width, boxH / h);
    op.style.zoom = String(Math.floor(zoom * 1000) / 1000);
  }

  function fitForPrint() {
    fitOnePager(PRINT_W, PRINT_H * PRINT_H_SPARE);
  }

  function clearPrintLayout() {
    var op = $('onepager');
    document.body.classList.remove('print-mode');
    op.style.width = '';
    op.style.zoom = '';
    if (presenting) fitForScreen();
  }


  var PRESENT_MARGIN = 16;
  var presenting = false;
  var presentFitQueued = false;

  function fitForScreen() {
    if (!presenting || $('onepager').hidden) return;
    var w = Math.max(200, window.innerWidth - PRESENT_MARGIN * 2);
    var h = Math.max(200, window.innerHeight - PRESENT_MARGIN * 2);
    fitOnePager(w, h);
  }

  function queueScreenFit() {
    if (!presenting || presentFitQueued) return;
    presentFitQueued = true;
    requestAnimationFrame(function () {
      presentFitQueued = false;
      fitForScreen();
    });
  }

  function fullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  var presentOwnsFullscreen = false;

  function enterPresent() {
    if (presenting || !state.selected || $('onepager').hidden) return;
    presenting = true;
    document.body.classList.add('present-mode');
    $('present-exit').hidden = false;
    fitForScreen();

    var root = document.documentElement;
    var req = root.requestFullscreen || root.webkitRequestFullscreen;
    var appWide = window.POSFullscreen && window.POSFullscreen.active();
    presentOwnsFullscreen = !!req && !appWide;
    if (presentOwnsFullscreen) {
      try {
        var r = req.call(root);
        if (r && r.catch) r.catch(function () {  });
      } catch (e) {  }
    }
    Promise.resolve(document.fonts ? document.fonts.ready : null)
      .then(function () { return waitForImages($('onepager')); })
      .then(queueScreenFit);
  }

  function exitPresent() {
    if (!presenting) return;
    presenting = false;
    document.body.classList.remove('present-mode');
    $('present-exit').hidden = true;
    clearPrintLayout();
    var owned = presentOwnsFullscreen;
    presentOwnsFullscreen = false;
    if (fullscreenElement() && owned) {
      var exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) {
        try {
          var r = exit.call(document);
          if (r && r.catch) r.catch(function () {});
        } catch (e) {  }
      }
    }
  }

  window.addEventListener('resize', queueScreenFit);
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
    document.addEventListener(ev, function () {
      if (!fullscreenElement()) exitPresent();
      else queueScreenFit();
    });
  });
  document.addEventListener('keydown', function (e) {
    if (presenting && (e.key === 'Escape' || e.key === 'Esc')) exitPresent();
  });

  function printNow() {
    fitForPrint();
    window.print();
  }

  window.addEventListener('beforeprint', function () {
    if (!$('onepager').hidden) fitForPrint();
  });
  window.addEventListener('afterprint', clearPrintLayout);

  function waitForImages(root) {
    var imgs = Array.prototype.slice.call(root.querySelectorAll('img'));
    return Promise.all(imgs.map(function (img) {
      if (img.complete) return null;
      return new Promise(function (resolve) {
        img.addEventListener('load', resolve, { once: true });
        img.addEventListener('error', resolve, { once: true });
      });
    }));
  }

  function printPairFromHash() {
    var h = window.location.hash || '';
    var i = h.indexOf(PRINT_HASH_KEY);
    if (i === -1) return null;
    var label;
    try { label = decodeURIComponent(h.slice(i + PRINT_HASH_KEY.length)); } catch (e) { return null; }
    for (var p = 0; p < state.programs.length; p++) {
      var pr = state.programs[p];
      for (var b = 0; b < pr.brands.length; b++) {
        if (pr.name + PAIR_SEP + pr.brands[b] === label) return { program: pr.name, brand: pr.brands[b] };
      }
    }
    return null;
  }


  buildThemeControls();
  wireBanner();
  applyTheme(themeFromHash() || loadTheme() || DEFAULT_THEME);

  $('search').addEventListener('input', function (e) {
    state.query = e.target.value;
    renderList();
  });
  $('print-btn').addEventListener('click', onPrintClick);
  $('present-btn').addEventListener('click', enterPresent);
  $('present-exit').addEventListener('click', exitPresent);

  loadPrograms().then(function () {
    var printPair = printPairFromHash();
    if (printPair) {
      selectPair(printPair)
        .then(function () { return document.fonts ? document.fonts.ready : null; })
        .then(function () { return waitForImages($('onepager')); })
        .then(printNow);
      return;
    }
    var saved = loadSelection();
    if (saved && pairExists(saved)) selectPair(saved);
  }, function (err) {
    console.error('Program list failed to load', err);
    $('count').className = 'count error';
    $('count').textContent = 'Could not load programs: ' + errorReason(err);
  });
})();
