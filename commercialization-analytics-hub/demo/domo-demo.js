(function () {
  'use strict';

  var host = location.hostname || '';
  var params = new URLSearchParams(location.search);
  if (/(^|\.)domo(apps)?\.(com|io)$|domoapps|domotech/i.test(host) || params.get('demo') === '0') return;

  var SCRIPT = document.currentScript;
  var BASE = SCRIPT ? SCRIPT.src.replace(/[^\/]*(\?.*)?$/, '') : 'demo/';
  var SCHEMA = window.DEMO_SCHEMA || { datasets: {}, hints: {} };
  var ROWS_DEFAULT = SCHEMA.rows || 8000;
  var LOG = params.get('demolog') === '1';

  function hash(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15;
    return h >>> 0;
  }
  function rnd(s) { return hash(s) / 4294967296; }
  function pick(list, u) { return list[Math.min(list.length - 1, Math.floor(u * list.length))]; }
  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1, 2) + '-' + pad(d.getDate(), 2); }
  function isoTime(d) { return iso(d) + 'T' + pad(d.getHours(), 2) + ':' + pad(d.getMinutes(), 2) + ':' + pad(d.getSeconds(), 2); }
  function parseD(s) {
    if (s == null) return null;
    if (typeof s === 'number') { var dn = new Date(s); return isNaN(dn) ? null : dn; }
    var m = String(s).match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (!m) { var d2 = new Date(s); return isNaN(d2) ? null : d2; }
    return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  }
  function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes(), d.getSeconds()); return x; }
  function addMonths(d, n) {
    var y = d.getFullYear(), m = d.getMonth() + n, day = d.getDate();
    var last = new Date(y, m + 1, 0).getDate();
    return new Date(y, m, Math.min(day, last), d.getHours(), d.getMinutes(), d.getSeconds());
  }
  var NOW = new Date();
  var TODAY = new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate());
  var SPAN_DAYS = 1150;

  var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  function letterName(i) { return i < 26 ? LETTERS[i] : LETTERS[Math.floor(i / 26) - 1] + LETTERS[i % 26]; }

  var STATES = [
    ['KS', ['Salina', 'Hays', 'Emporia', 'Garden City', 'Manhattan']], ['MO', ['Joplin', 'Sedalia', 'Springfield', 'Columbia']],
    ['NE', ['Kearney', 'Grand Island', 'Norfolk', 'Hastings']], ['IA', ['Ames', 'Ottumwa', 'Mason City', 'Sioux City']],
    ['OK', ['Enid', 'Ardmore', 'Stillwater', 'Shawnee']], ['TX', ['Amarillo', 'Lubbock', 'Abilene', 'Tyler', 'Waco']],
    ['CO', ['Greeley', 'Pueblo', 'Montrose', 'Durango']], ['WY', ['Casper', 'Gillette', 'Riverton', 'Sheridan']],
    ['MT', ['Billings', 'Bozeman', 'Kalispell']], ['SD', ['Rapid City', 'Watertown', 'Aberdeen']], ['ND', ['Minot', 'Bismarck', 'Fargo']],
    ['MN', ['Mankato', 'Bemidji']], ['WI', ['Wausau', 'Eau Claire']], ['IL', ['Peoria', 'Champaign']], ['IN', ['Muncie', 'Lafayette']],
    ['TN', ['Cookeville', 'Jackson']], ['AR', ['Jonesboro', 'Conway']], ['ID', ['Nampa', 'Pocatello']], ['OR', ['Bend', 'Medford']],
    ['WA', ['Yakima', 'Wenatchee']], ['NM', ['Roswell', 'Farmington', 'Clovis']]
  ];
  var REGION_OF = { KS: 'Central', MO: 'Central', NE: 'Central', IA: 'North', OK: 'South', TX: 'South', CO: 'West', WY: 'West', MT: 'North',
    SD: 'North', ND: 'North', MN: 'North', WI: 'North', IL: 'East', IN: 'East', TN: 'South', AR: 'South', ID: 'West', OR: 'West', WA: 'West', NM: 'South' };

  var MEMBER_IDS = ['100101', '100102', '100103', '100104', '100105', '100106', '100107', '100108', '100109', '100110', '100111', '100112',
    '100113', '100114', '100115', '100116', '100117', '100118', '100119', '100120', '100121', '100122', '100123', '100124', '100125', '100126', '100127', '100128'];
  var MEMBERS = [];
  for (var mi = 0; mi < 28; mi++) {
    var home = (mi * 7 + 3) % STATES.length, span = 1 + (hash('span' + mi) % (mi < 8 ? 4 : 2)), states = [];
    for (var si = 0; si < span; si++) states.push(STATES[(home + si * 3) % STATES.length]);
    MEMBERS.push({
      i: mi, name: 'Member ' + letterName(mi), id: MEMBER_IDS[mi], states: states,
      stores: 3 + Math.floor(rnd('stores' + mi) * (mi < 6 ? 55 : 18)),
      weight: 1 / Math.pow(mi + 1.5, 0.85), growth: -0.08 + rnd('growth' + mi) * 0.24
    });
  }
  var MEMBER_CUM = (function () { var t = 0, c = []; MEMBERS.forEach(function (m) { t += m.weight; c.push(t); }); return c.map(function (x) { return x / t; }); })();
  var POS_MEMBERS = (SCHEMA.posMembers || []).map(function (id) {
    return MEMBERS.filter(function (m) { return m.id === String(id); })[0];
  }).filter(Boolean);
  if (!POS_MEMBERS.length) POS_MEMBERS = null;
  function memberFor(u) { for (var i = 0; i < MEMBER_CUM.length; i++) if (u <= MEMBER_CUM[i]) return MEMBERS[i]; return MEMBERS[0]; }

  var TAXONOMY = [
    ['Farm & Ranch', [['Livestock', 'Livestock Health', ['Livestock Halter', 'Hoof Pick', 'Mineral Block 50 lb', 'Calf Bottle 2 qt', 'Stock Tank Heater']],
      ['Poultry', 'Poultry Supplies', ['Poultry Waterer 3 gal', 'Layer Feed 50 lb', 'Chick Brooder Lamp', 'Nesting Box']],
      ['Fencing', 'Fencing & Gates', ['Fence Charger 10 mi', 'Electric Fence Insulator 25 ct', 'T-Post 6 ft', 'Barbed Wire 1320 ft', 'Tube Gate 12 ft']]]],
    ['Pet Supplies', [['Dog', 'Pet Food', ['Dry Dog Food 40 lb', 'Puppy Food 30 lb', 'Dog Treats 2 lb']],
      ['Cat', 'Pet Accessories', ['Cat Litter 25 lb', 'Dog Collar Medium', 'Dog Bed Large', 'Chew Toy']],
      ['Bird & Wildlife', 'Bird & Wildlife', ['Wild Bird Seed 20 lb', 'Suet Cake 11 oz', 'Hummingbird Feeder', 'Squirrel Corn 25 lb']]]],
    ['Sporting Goods', [['Hunting', 'Hunting', ['Trail Camera 20MP', 'Tree Stand Strap', 'Game Call', 'Blaze Orange Vest']],
      ['Fishing', 'Fishing', ['Fishing Line 12 lb', 'Spinning Reel', 'Tackle Box', 'Crankbait 3 pk']],
      ['Camping', 'Camping', ['Camp Chair', 'Headlamp 300 lm', 'Cooler 48 qt', 'Sleeping Bag 20F']]]],
    ['Apparel & Footwear', [['Workwear', 'Workwear', ['Canvas Work Jacket', 'Denim Work Jeans', 'Insulated Bib Overall', 'Work Gloves Leather']],
      ['Boots', 'Work Boots', ['Work Boot 8 in', 'Rubber Boot 15 in', 'Western Boot']],
      ['Western', 'Western Wear', ['Western Shirt', 'Felt Hat', 'Wool Socks 3 pk', 'Ball Cap']]]],
    ['Automotive', [['Batteries', 'Batteries', ['Battery Group 65', 'Battery Group 24', 'Battery Charger 10A']],
      ['Lubricants', 'Lubricants', ['Motor Oil 5W-30 5 qt', 'Hydraulic Fluid 5 gal', 'Grease Cartridge 14 oz']],
      ['Towing', 'Towing & Hitches', ['Trailer Hitch Ball 2 in', 'Tie Down Strap 4 pk', 'Tow Chain 20 ft', 'Trailer Light Kit']]]],
    ['Hardware', [['Power Tools', 'Power Tools', ['18V Cordless Drill', 'Random Orbital Sander', 'Circular Saw 7.25 in']],
      ['Hand Tools', 'Hand Tools', ['Claw Hammer 16 oz', 'Socket Set 40 pc', 'Tape Measure 25 ft', 'Wrench Set 10 pc']],
      ['Fasteners', 'Fasteners', ['Deck Screws 5 lb', 'Fence Staples 5 lb', 'Lag Bolts 50 ct']]]],
    ['Lawn & Garden', [['Garden', 'Garden Seed', ['Grass Seed 20 lb', 'Vegetable Seed Pack', 'Potting Soil 2 cu ft']],
      ['Watering', 'Watering', ['Garden Hose 50 ft', 'Hose Nozzle', 'Oscillating Sprinkler']],
      ['Lawn Care', 'Lawn Care', ['Lawn Fertilizer 5M', 'Pruning Shears', 'Garden Rake', 'Wheelbarrow 6 cu ft']]]],
    ['Home & Seasonal', [['Holiday', 'Holiday', ['LED Holiday Lights', 'Wreath 24 in', 'Gift Tin']],
      ['Toys', 'Toys', ['Toy Tractor 1:16', 'Kids Ride-On', 'Puzzle 500 pc', 'Plush Calf']],
      ['Heating', 'Heating', ['Space Heater', 'Wood Pellets 40 lb', 'Propane Heater']]]]
  ];
  var THEMES = {
    toys: [['Home & Seasonal', [['Toys', 'Farm Toys', ['Toy Tractor 1:16', 'Toy Combine 1:32', 'Toy Grain Truck', 'Barn Play Set', 'Toy Horse Trailer']],
      ['Toys', 'Ride-On Toys', ['Kids Ride-On Tractor', 'Pedal Tractor', 'Balance Bike', 'Push Wagon']],
      ['Toys', 'Plush & Games', ['Plush Calf', 'Plush Puppy', 'Puzzle 500 pc', 'Board Game', 'Building Blocks 200 pc']],
      ['Toys', 'Outdoor Play', ['Kids Fishing Kit', 'Sand Box Set', 'Kids Garden Tools', 'Bubble Machine']]]]],
    apparel: [['Apparel & Footwear', [['Workwear', 'Workwear', ['Canvas Work Jacket', 'Denim Work Jeans', 'Insulated Bib Overall', 'Work Shirt']],
      ['Boots', 'Footwear', ['Work Boot 8 in', 'Rubber Boot 15 in', 'Western Boot', 'Barn Shoe']],
      ['Western', 'Western Wear', ['Western Shirt', 'Felt Hat', 'Riding Vest', 'Fleece Pullover']],
      ['Accessories', 'Accessories', ['Wool Socks 3 pk', 'Ball Cap', 'Work Gloves Leather', 'Belt']]]]]
  };
  if (SCHEMA.itemTheme && THEMES[SCHEMA.itemTheme]) TAXONOMY = THEMES[SCHEMA.itemTheme];
  var BU_NAMES = TAXONOMY.map(function (b) { return b[0]; });
  var BRANDS = ['Prairie Pro', 'Red Barn', 'Iron Creek', 'Sun + Sky', 'Trailhead', 'Northfield', 'PowerMax', 'SandPro', 'Blue Heron', 'Cedar Ridge', 'High Plains', 'Stockman'];
  var PRIVATE_BRANDS = { 'Prairie Pro': 1, 'Red Barn': 1, 'Iron Creek': 1, 'Sun + Sky': 1 };
  var SUPPLIER_COUNT = 24, ITEM_COUNT = 480;
  var VARIANTS = ['', ' - Black', ' - Brown', ' - Large', ' - Small', ' - 2 pk', ' - Value'];

  var ITEMS = [];
  (function () {
    for (var i = 0; i < ITEM_COUNT; i++) {
      var bu = TAXONOMY[i % TAXONOMY.length], dep = bu[1][Math.floor(i / TAXONOMY.length) % bu[1].length];
      var noun = dep[2][Math.floor(i / (TAXONOMY.length * bu[1].length)) % dep[2].length];
      var variant = VARIANTS[Math.floor(i / 72) % VARIANTS.length];
      var brand = BRANDS[hash('brand' + i) % BRANDS.length];
      var cost = Math.round((3 + Math.pow(rnd('cost' + i), 2.2) * 140) * 100) / 100;
      var retail = Math.round(cost * (1.32 + rnd('markup' + i) * 0.45) * 100) / 100;
      var supplier = hash('sup' + dep[1] + (i % 5)) % SUPPLIER_COUNT;
      var upc = pad(String(700000000000 + hash('upc' + i) % 99999999999), 12);
      ITEMS.push({
        i: i, bu: bu[0], dept: dep[0], program: dep[1], cls: noun.replace(/\s+[\d.]+\s*(lb|oz|gal|qt|ft|in|ct|pk|pc|mi|A|MP|lm|F|cu ft).*$/i, ''),
        subcls: dep[0] + (variant ? variant.replace(' - ', ' ') : ' Standard'), desc: brand + ' ' + noun + variant, brand: brand,
        privateBrand: !!PRIVATE_BRANDS[brand], cost: cost, retail: retail, supplier: supplier, upc: upc, id: String(200100 + i * 7),
        partNo: letterName(supplier) + '-' + pad(1000 + (hash('part' + i) % 9000), 4), status: pick(['Active', 'Active', 'Active', 'Active', 'Active', 'Active', 'Closeout', 'Discontinued', 'New'], rnd('st' + i)),
        manager: 'Manager ' + letterName(hash('mgr' + dep[0]) % 8), planner: 'Planner ' + letterName(hash('pl' + bu[0]) % 5),
        forecaster: 'Forecaster ' + letterName(hash('fc' + dep[1]) % 4), buyer: 'Buyer ' + letterName(hash('by' + dep[0]) % 6),
        pack: pick([1, 2, 4, 6, 12, 24], rnd('pack' + i)), weight: Math.round((0.5 + rnd('wt' + i) * 55) * 10) / 10,
        seasonal: { 'Lawn & Garden': 3, 'Home & Seasonal': 11, 'Sporting Goods': 9, 'Farm & Ranch': 4, 'Apparel & Footwear': 10 }[bu[0]] || 0,
        popularity: 1 / Math.pow(i % 97 + 1, 0.55)
      });
    }
  })();
  var PEOPLE = ['Avery Sample', 'Jordan Placeholder', 'Riley Example', 'Casey Demo', 'Morgan Test', 'Taylor Mock', 'Quinn Sample', 'Drew Example'];

  var ITEM_LEVEL = /itemtransition|itemdata|catalog|itemdetail|onepager|exception|surplusinvent|obsoleteinvent|warehouseinvent|itemstatus|ladder/i;
  var latentCache = {};
  function latent(alias, r) {
    var c = latentCache[alias] || (latentCache[alias] = {});
    return c[r] || (c[r] = makeLatent(alias, r));
  }
  var LINE_TYPES = (function () {
    var h = null;
    Object.keys(SCHEMA.hints || {}).forEach(function (k) { if (/^line ?type$/i.test(k)) h = SCHEMA.hints[k]; });
    return h && h.length ? h : null;
  })();
  var GRID = /calculatedforecast/i;
  function hintPick(list, u) { return list[Math.min(list.length - 1, Math.floor(Math.pow(u, 1.6) * list.length))]; }
  function makeLatent(alias, r) {
    var k = alias + '|' + r;
    var u = function (s) { return rnd(k + '|' + s); };
    var types = SCHEMA.lineTypeAliases && !SCHEMA.lineTypeAliases.some(function (a) { return a.toLowerCase() === String(alias).toLowerCase(); }) ? null
      : LINE_TYPES && /order|review|ladder|log/i.test(alias)
      ? LINE_TYPES.filter(function (t) { return !/budget|forecast/i.test(t); }) : LINE_TYPES;
    var lineType = types && types.length ? types[Math.floor(rnd(k + '|Line Type|hint') * types.length)] : null;
    if (GRID.test(alias)) lineType = null;
    var back = Math.floor(Math.pow(u('d'), 1.05) * SPAN_DAYS);
    var date = addDays(TODAY, -back - (u('y') < 0.15 ? 0 : 1));
    var scale = 1;
    if (/budget|forecast/i.test(lineType || '')) {
      date = new Date(TODAY.getFullYear() - 1, 0, 1 + Math.floor(u('bd') * 730));
      if (/forecast/i.test(lineType)) date = monthStart(addMonths(TODAY, -12 + Math.floor(u('bd') * 24)));
      back = Math.round((TODAY - date) / 864e5);
      scale = (0.95 + u('bs') * 0.2) * 730 / SPAN_DAYS;
    } else if (/open|order$/i.test(lineType || '') || /review|ladder/i.test(alias)) {
      date = /review|ladder/i.test(alias) ? addDays(TODAY, -45 + Math.floor(u('od') * 45)) : addDays(TODAY, -30 + Math.floor(u('od') * 60));
      back = Math.round((TODAY - date) / 864e5);
    } else if (GRID.test(alias)) {
      date = monthStart(addMonths(TODAY, (r - 1) % 19));
      back = Math.round((TODAY - date) / 864e5);
      lineType = null;
    } else if (/snapshot|monthlyinvent/i.test(alias)) {
      date = u('sn') < 0.5 ? new Date(TODAY) : new Date(TODAY.getFullYear(), TODAY.getMonth() - Math.floor(u('sm') * 24), 0);
      back = Math.round((TODAY - date) / 864e5);
    }
    var pu = GRID.test(alias) ? function (s) { return rnd(alias + '|pair' + Math.floor((r - 1) / 19) + '|' + s); } : u;
    var member = POS_MEMBERS && /transaction|pos|partnerco|scaffold|gap/i.test(alias)
      ? POS_MEMBERS[Math.floor(Math.pow(pu('m'), 1.3) * POS_MEMBERS.length)] : memberFor(pu('m'));
    var itemIdx = ITEM_LEVEL.test(alias) ? (r - 1) % ITEM_COUNT : Math.floor(Math.pow(pu('i'), 1.6) * ITEM_COUNT);
    var item = ITEMS[itemIdx];
    var month = date.getMonth();
    var season = item.seasonal ? 1 + 0.6 * Math.cos((month - item.seasonal) / 12 * 2 * Math.PI) : 1;
    var yearsAgo = back / 365;
    var trend = (1 + member.growth) / Math.pow(1 + member.growth, yearsAgo + 1) * (1 - 0.03 * yearsAgo);
    var qty = Math.max(1, Math.round((1 + -Math.log(1 - u('q') * 0.999) * 9) * season * trend));
    if (scale !== 1) qty = Math.max(1, Math.round(qty * scale));
    var fill = u('f') < 0.82 ? 1 : 0.55 + u('f2') * 0.44;
    var store = 1 + Math.floor(u('s') * member.stores);
    var st = member.states[hash('st' + member.i + '-' + store) % member.states.length];
    var city = st[1][hash('ct' + member.i + '-' + store) % st[1].length];
    return {
      k: k, u: u, pu: pu, date: date, back: back, member: member, item: item, qty: qty, ordered: qty, shipped: Math.round(qty * fill), lineType: lineType, scale: scale,
      store: store, city: city, state: st[0],
      employee: 'Employee ' + letterName(Math.floor(u('e') * 24)), hour: 6 + Math.floor(u('h') * 11)
    };
  }

  var wordsCache = {};
  function words(name) {
    var c = wordsCache[name]; if (c) return c.slice();
    c = wordsCache[name] = wordsRaw(name); return c.slice();
  }
  function wordsRaw(name) {
    return String(name).replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .toLowerCase().replace(/%/g, ' pct ').replace(/\$/g, ' dollars ').replace(/#/g, ' number ').split(/[^a-z0-9]+/).filter(Boolean);
  }
  var squashCache = {};
  function squash(s) { var c = squashCache[s]; if (c === undefined) c = squashCache[s] = String(s).toLowerCase().replace(/[^a-z0-9]+/g, ''); return c; }
  var HINTS = {};
  Object.keys(SCHEMA.hints || {}).forEach(function (k) {
    var key = squash(k), cur = HINTS[key] || [];
    HINTS[key] = cur.concat(SCHEMA.hints[k].filter(function (v) { return cur.indexOf(v) < 0; }));
  });
  function hintsFor(col) {
    var s = squash(col);
    return HINTS[s] || HINTS[s + 'code'] || HINTS[s + 'id'] || HINTS[s.replace(/(code|id)$/, '')] || null;
  }
  var RARE = {};
  Object.keys(SCHEMA.rareHints || {}).forEach(function (k) { RARE[squash(k)] = SCHEMA.rareHints[k]; });

  var kindCache = {};
  function kindOf(col) {
    if (kindCache[col]) return kindCache[col];
    var w = words(col), s = ' ' + w.join(' ') + ' ';
    var has = function (x) { return s.indexOf(' ' + x + ' ') >= 0; };
    var any = function (list) { for (var i = 0; i < list.length; i++) if (has(list[i])) return true; return false; };
    var k;
    var MONTH_OR_DAY = /^ (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december|sunday|monday|tuesday|wednesday|thursday|friday|saturday) $/;
    if (/^ (physical ?invent\w*|physicalinvent\w*) /.test(s) && !any(['dollars', 'cost', 'value'])) { kindCache[col] = 'onhand'; return 'onhand'; }
    if (MONTH_OR_DAY.test(s) || /^ (open (so|po)|on ?order|onorder|fcst next \d+|order moq|moq) $/.test(s)) { kindCache[col] = 'units'; return 'units'; }
    if (/ count of | (count|number) of /.test(s) && !/ date /.test(s)) { kindCache[col] = 'units'; return 'units'; }
    if (/ (on time|on order|early|late) /.test(s) && !/ date /.test(s) || /^ new \w+ created $/.test(s)) { kindCache[col] = 'units'; return 'units'; }
    if (/ variance /.test(s) && !any(['pct', 'percent', 'name', 'type'])) { kindCache[col] = 'variance'; return 'variance'; }
    if (/ (requested ship|requested delivery) $/.test(s)) { kindCache[col] = 'date'; return 'date'; }
    if (/ (cbm|volumne) /.test(s)) { kindCache[col] = 'measure'; return 'measure'; }
    if (/ palet /.test(s)) { kindCache[col] = 'palletLabel'; return 'palletLabel'; }
    var isId = any(['id', 'number', 'num', 'no', 'nbr', 'code', 'sku', 'upc', 'gtin', 'barcode', 'key']);
    if (any(['year']) && !any(['date', 'pct', 'sales', 'dollars', 'units', 'qty', 'to', 'ytd', 'over', 'last', 'week', 'month', 'ago', 'name'])) k = 'year';
    else if (any(['yyyymm', 'yearmonth']) || (has('year') && has('month') && !has('date'))) k = 'yearmonth';
    else if (has('month') && has('name')) k = 'monthname';
    else if ((has('month') && any(['number', 'num', 'no'])) || s === ' month ' || s === ' mo ' || s === ' fiscal month ') k = 'monthnum';
    else if (has('week') && any(['number', 'num', 'no', 'of']) && !has('date')) k = 'weeknum';
    else if (any(['weekday', 'dow']) || (has('day') && has('week') && !has('ending'))) k = 'dayname';
    else if (any(['date', 'dt', 'timestamp', 'datetime', 'eta', 'ata', 'etd', 'atd', 'tendered', 'updated', 'modified', 'created', 'time']) && !any(['days', 'hours', 'minutes', 'lead', 'times', 'count', 'flag', 'pct', 'zone', 'utc offset', 'units', 'qty', 'quantity', 'dollars', 'all']) && (has('date') || !any(['type', 'status']))) k = 'date';
    else if ((has('month') || has('week') || has('period')) && !any(['units', 'qty', 'sales', 'dollars', 'pct', 'count', 'avg', 'total', 'mtd', 'to', 'last', 'ly', 'ty', 'budget', 'forecast', 'cost'])) k = 'date';
    else if ((has('business') && has('unit')) || s === ' bu ') k = 'bu';
    else if (has('upc') || has('gtin') || has('barcode')) k = 'upc';
    else if (any(['zip', 'postal'])) k = 'zip';
    else if (has('po') && any(['member', 'customer', 'vendor']) && !any(['units', 'qty', 'dollars', 'count', 'date'])) k = 'memberPo';
    else if (has('planner')) k = 'planner';
    else if (isId && any(['member', 'customer', 'account', 'parent'])) k = 'memberId';
    else if (isId && any(['store', 'location', 'site']) && !any(['warehouse', 'bin'])) k = has('location') && !has('store') ? 'location' : 'storeNo';
    else if (isId && any(['supplier', 'vendor', 'manufacturer']) && any(['part', 'item', 'style', 'sku'])) k = 'partNo';
    else if (isId && any(['supplier', 'vendor', 'manufacturer'])) k = 'supplierNo';
    else if (isId && has('po') || has('purchase order') || (has('purchase') && has('order'))) k = 'poNo';
    else if (isId && any(['so', 'order', 'sales order'])) k = 'soNo';
    else if (isId && has('invoice')) k = 'invoiceNo';
    else if (any(['license', 'lp', 'lpn', 'pallet']) && !any(['count', 'qty', 'quantity', 'pallets', 'weight', 'height'])) k = has('pallet') && has('label') ? 'palletLabel' : 'lp';
    else if (isId && any(['employee', 'user', 'worker', 'picker', 'operator'])) k = 'employeeId';
    else if (isId && any(['item', 'product', 'sku', 'abc', 'part', 'catalog'])) k = 'itemId';
    else if (isId && any(['work', 'line', 'transaction', 'doc', 'document', 'shipment', 'load', 'receipt', 'record'])) k = 'docNo';
    else if (any(['pct', 'percent', 'percentage', 'rate', 'ratio', 'accuracy', 'share', 'mix']) && !any(['name', 'type', 'status'])) k = has('margin') ? 'marginPct' : 'pct';
    else if (has('margin') || has('gp') || has('profit')) k = 'margin';
    else if (any(['budget', 'plan', 'target', 'goal']) && !any(['name', 'type'])) k = any(['units', 'qty']) ? 'units' : 'budget';
    else if (any(['price', 'msrp', 'srp']) || (any(['retail', 'cost']) && any(['unit', 'each', 'avg', 'average', 'per', 'landed', 'min', 'max']))) k = any(['cost', 'landed']) ? 'unitCost' : 'unitPrice';
    else if (any(['cost', 'cogs', 'landed'])) k = 'extCost';
    else if (any(['dollars', 'sales', 'revenue', 'amount', 'amt', 'retail', 'value', 'spend', 'extended', 'purchases', 'invoiced', 'billing', 'gross', 'net', 'surplus', 'inventory value']) && !any(['units', 'qty', 'quantity', 'count', 'channel', 'type', 'status', 'name', 'class', 'rep', 'person'])) k = 'money';
    else if (any(['on hand', 'onhand', 'available', 'avail', 'inventory', 'stock', 'oh']) && !any(['date', 'name', 'status', 'type'])) k = 'onhand';
    else if (any(['weeks', 'days', 'hours', 'minutes', 'lead', 'age', 'aging', 'behind', 'late']) && !any(['name', 'status', 'type', 'flag'])) k = 'days';
    else if (any(['backorder', 'backordered', 'short', 'zeroed', 'cut', 'unfilled', 'open', 'remaining']) && any(['qty', 'quantity', 'units', 'cases', 'lines', 'dollars'])) k = 'shortQty';
    else if (any(['shipped', 'filled', 'received', 'picked', 'invoiced', 'delivered', 'sold'])) k = 'shippedQty';
    else if (any(['qty', 'quantity', 'units', 'unit', 'count', 'cases', 'case', 'eaches', 'each', 'pieces', 'pcs', 'picks', 'lines', 'transactions', 'orders', 'ordered', 'stores', 'items', 'skus', 'forecast', 'demand', 'pallets', 'cartons', 'tickets', 'volume', 'total', 'sum'])) k = any(['stores']) ? 'storeCount' : 'units';
    else if (any(['weight', 'lbs', 'cube', 'volume', 'width', 'height', 'length', 'depth'])) k = 'measure';
    else if (any(['member', 'customer', 'account', 'retailer', 'dealer', 'parent']) && !any(['type', 'status', 'class'])) k = 'member';
    else if (has('store')) k = 'storeName';
    else if (any(['supplier', 'vendor', 'manufacturer', 'mfg'])) k = 'supplier';
    else if (has('brand')) k = has('private') || has('type') ? 'brandType' : 'brand';
    else if (has('program')) k = 'program';
    else if ((has('business') && has('unit')) || s === ' bu ' || has('division')) k = 'bu';
    else if (any(['subclass', 'sub'])) k = 'subclass';
    else if (has('class') && !any(['order', 'work', 'freight', 'unit'])) k = 'class';
    else if (any(['department', 'dept'])) k = 'dept';
    else if (has('category') && !any(['manager', 'director', 'mgr'])) k = 'dept';
    else if (any(['manager', 'mgr', 'director'])) k = 'manager';
    else if (has('planner')) k = 'planner';
    else if (has('forecaster')) k = 'forecaster';
    else if (has('buyer')) k = 'buyer';
    else if (any(['employee', 'worker', 'picker', 'operator', 'user', 'associate', 'rep', 'salesperson', 'person', 'owner', 'contact'])) k = 'employee';
    else if (any(['description', 'desc', 'item', 'product', 'title']) && !any(['status', 'type', 'flag'])) k = 'desc';
    else if (has('region') || has('territory')) k = 'region';
    else if (has('state') && !has('status')) k = 'state';
    else if (has('city')) k = 'city';
    else if (any(['address', 'street'])) k = 'address';
    else if (any(['warehouse', 'dc', 'branch', 'facility', 'site'])) k = 'warehouse';
    else if (has('country')) k = 'country';
    else if (any(['uom', 'measure']) || (has('unit') && has('id'))) k = 'uom';
    else if (has('color')) k = 'color';
    else if (has('size')) k = 'size';
    else if (has('style')) k = 'style';
    else if (any(['zone', 'aisle', 'bin', 'slot'])) k = 'zone';
    else if (any(['flag', 'is', 'has', 'core', 'yes', 'active', 'valid', 'exclude', 'include'])) k = 'yesno';
    else k = 'text';
    if (isId && k === 'text') k = 'docNo';
    kindCache[col] = k;
    return k;
  }

  function monthStart(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
  function dateFor(col, L) {
    var w = ' ' + words(col).join(' ') + ' ', u = L.u, d = L.date;
    var has = function (x) { return w.indexOf(' ' + x + ' ') >= 0; };
    if (/ (updated|modified|refresh|last|loaded|snapshot) /.test(w)) d = addDays(TODAY, -Math.floor(u('upd') * 3));
    else if (/ (expiration|expire|expires|expiry) /.test(w)) d = addDays(TODAY, -60 + Math.floor(u('x') * 560));
    else if (/ (aging|aged) /.test(w)) d = addDays(TODAY, -Math.floor(Math.pow(u('ag'), 1.4) * 1100));
    else if (/ (estimated|expected|eta|upcoming|due|arrival|scheduled|promise|promised) /.test(w)) d = addDays(TODAY, -12 + Math.floor(u('eta') * 75));
    else if (has('forecast')) d = monthStart(L.date);
    else if (/ (launch|effective|start|begin) /.test(w)) d = addDays(L.date, -Math.floor(u('st') * 30));
    else if (/ (end|close|closed|completed|complete) /.test(w)) d = addDays(L.date, Math.floor(u('en') * 10));
    else if (/ (requested|request|need|needed|cancel) /.test(w)) d = addDays(L.date, 5 + Math.floor(u('rq') * 12));
    else if (/ (ship|shipped|pick|picked|delivery|delivered|deliver|receipt|received|receive|invoice|invoiced) /.test(w)) d = addDays(L.date, has('invoice') || has('invoiced') ? 0 : 1 + Math.floor(u('sh') * 6));
    else if (/ (first|introduced|setup|created|entered|order|ordered) /.test(w)) d = addDays(L.date, -Math.floor(u('or') * 4));
    if (/ (month|period) /.test(w) && !has('date')) d = monthStart(d);
    if (has('week') && !has('day')) d = addDays(d, -((d.getDay() + 6) % 7));
    if (/ (timestamp|datetime|time|updated|modified|created) /.test(w)) {
      d = new Date(d.getFullYear(), d.getMonth(), d.getDate(), L.hour, Math.floor(u('mi') * 60), Math.floor(u('se') * 60));
      return isoTime(d);
    }
    return iso(d);
  }

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function round2(x) { return Math.round(x * 100) / 100; }

  var MILESTONES = ['Booked', 'Departed Origin', 'Arrived at Port', 'US Rail Transit', 'Delivered to Member', 'Delivered to Member', null];
  var STATE_CENTER = { KS: [38.5, -98.4], MO: [38.4, -92.5], NE: [41.5, -99.8], IA: [42.0, -93.5], OK: [35.6, -97.5], TX: [32.0, -99.0],
    CO: [39.0, -105.5], WY: [43.0, -107.5], MT: [46.9, -109.6], SD: [44.4, -100.2], ND: [47.5, -100.5], MN: [46.0, -94.5], WI: [44.6, -89.9],
    IL: [40.0, -89.2], IN: [39.9, -86.3], TN: [35.9, -86.4], AR: [34.9, -92.4], ID: [44.2, -114.6], OR: [44.0, -120.5], WA: [47.4, -120.5], NM: [34.4, -106.1] };
  function storeGeo(L) {
    var c = STATE_CENTER[L.state] || [38.5, -98.4], key = 'geo' + L.member.i + '-' + L.store;
    return [Math.round((c[0] + (rnd(key + 'a') - 0.5) * 3) * 10000) / 10000, Math.round((c[1] + (rnd(key + 'o') - 0.5) * 5) * 10000) / 10000];
  }
  function wholesale(it) { return Math.round(it.cost * (1.18 + rnd('ws' + it.i) * 0.12) * 100) / 100; }
  function memberRetail(L) { return Math.round(L.item.retail * (0.88 + rnd('mr' + L.member.i + '-' + L.item.i) * 0.22) * 100) / 100; }
  function shipState(L) {
    if (L.back > 21) return 'delivered';
    if (L.u('late') < 0.08) return 'delayed';
    return L.back > 6 ? 'transit' : 'pending';
  }
  function sameDayOfYearOrEarlier(d) { return d.getMonth() < TODAY.getMonth() || (d.getMonth() === TODAY.getMonth() && d.getDate() <= TODAY.getDate()); }
  function semantic(col, L, cu) {
    var s = squash(col), d = L.date, ty = TODAY.getFullYear(), yn = function (b) { return b ? 'Yes' : 'No'; };
    switch (s) {
      case 'linetype': return L.lineType || undefined;
      case 'tyytd': case 'ytd': return yn(d.getFullYear() === ty && d <= TODAY);
      case 'lyytd': return yn(d.getFullYear() === ty - 1 && sameDayOfYearOrEarlier(d));
      case 'tymtd': case 'mtd': return yn(d.getFullYear() === ty && d.getMonth() === TODAY.getMonth() && d <= TODAY);
      case 'lymtd': return yn(d.getFullYear() === ty - 1 && d.getMonth() === TODAY.getMonth() && d.getDate() <= TODAY.getDate());
      case 'tmorlm': return TODAY.getDate() > 3 ? 'TM' : 'LM';
      case 'currentmonth': return yn(d.getFullYear() === ty && d.getMonth() === TODAY.getMonth());
      case 'currentyear': case 'ty': return yn(d.getFullYear() === ty);
      case 'ly': case 'lastyear': return yn(d.getFullYear() === ty - 1);
      case 'isbusinessday': case 'businessday': return d.getDay() === 0 || d.getDay() === 6 ? 0 : 1;
      case 'milestone': return MILESTONES[Math.floor(cu('ms') * MILESTONES.length)];
      case 'vessel': return pick(['Pacific Star', 'Ocean Harmony', 'Blue Horizon', 'Northern Light', 'Coral Bay'], cu('v'));
      case 'voyage': return pad(100 + Math.floor(cu('vy') * 400), 3) + pick(['E', 'W', 'N'], cu('vd'));
      case 'portofloading': return pick(['Shanghai', 'Ningbo', 'Yantian', 'Ho Chi Minh City'], cu('pl'));
      case 'portofdischarge': case 'portofdestination': return pick(['Los Angeles', 'Long Beach', 'Seattle', 'Houston'], cu('pd'));
      case 'containersize': return pick(['40HC', '40HC', '20GP', '45HC'], cu('cs'));
      case 'containercode': case 'container': case 'containernumber': return pick(['MSKU', 'TGHU', 'CMAU', 'OOLU'], cu('cc')) + pad(1000000 + hash(L.k + 'cn') % 8999999, 7);
      case 'mbl': case 'mblnumber': return 'MBL' + pad(hash(L.k + 'mbl') % 100000000, 8);
      case 'vendorcoo': case 'countrycode': case 'coo': return pick(['CN', 'VN', 'IN', 'BD'], cu('co'));
      case 'factory': return 'Factory ' + letterName(Math.floor(cu('fa') * 6));
      case 'destination': return pick(['Main DC', 'Member Direct'], cu('de'));
      case 'remark': case 'notes': case 'note': case 'comment': case 'comments': return cu('rm') < 0.8 ? '' : pick(['Rolled to next vessel', 'Partial shipment', 'Customs hold cleared'], cu('rm2'));
      case 'deliveryaddressname': return L.member.name + ' DC - ' + L.city;
      case 'latitude': case 'lat': case 'storelatitude': return storeGeo(L)[0];
      case 'longitude': case 'lng': case 'lon': case 'long': case 'storelongitude': return storeGeo(L)[1];
      case 'shipmentstatus': case 'shippingstatus': case 'deliverystatus': return { delivered: 'Delivered', transit: 'In Transit', pending: 'Pending', delayed: 'Delayed' }[shipState(L)];
      case 'shipdate': case 'shippeddate': return shipState(L) === 'pending' ? null : iso(addDays(L.date, 3));
      case 'delivereddate': case 'deliverydate': return shipState(L) === 'delivered' ? iso(addDays(L.date, 12 + Math.floor(L.u('dl') * 6))) : null;
    }
    if (/itemstatus$|^itemstatus/.test(s) || (s === 'status' && !hintsFor(col))) return L.item.status;
    if (/^import.{0,4}domestic$/.test(s)) return rnd('imp' + L.item.i) < 0.35 ? 'Import' : 'Domestic';
    if (/^(hazmat|watch|launch|\w*issues?|isnew|newitem|backordered)$/.test(s)) return cu('yn') < 0.12 ? 'Yes' : 'No';
    if (/^(dist(ribution)?source|channel|fulfillmentchannel)$/.test(s) && !hintsFor(col)) return pick(['Warehouse', 'Warehouse', 'Warehouse', 'Direct'], cu('ch'));
    if (s === 'siteid' || s === 'site') return cu('site') < 0.85 ? '10' : '20';
    if (s === 'warehouseid' && !hintsFor(col)) return cu('site') < 0.85 ? '10' : '20';
    if (s === 'conveyableflag') return rnd('conv' + L.item.i) < 0.68 ? 'Yes' : 'No';
    if (s === 'inventstatusid') { var iv = L.u('ist'); return iv < 0.3 ? null : iv < 0.42 ? 'Check' : iv < 0.88 ? 'Available' : iv < 0.95 ? 'Hold' : 'Damaged'; }
    if (s === 'locprofileid') return ['PL Rack-Std', 'PL Rack-Tall', 'Carton Flow-13FT', 'MOD1 Shelf A', 'MOD1 Shelf B', 'PTL Shelf A', 'Pallet Flow-2', 'Bulk', 'Metal Shelving', 'EAPick'][Math.floor(Math.pow(L.u('lp'), 1.3) * 10)];
    if (s === 'wmslocationid' && L.u('qal') < 0.04) return 'QALOST';
    if (/^physicalinvent/.test(s) && L.u('neg') < 0.04) return -(1 + Math.floor(L.u('negq') * 12));
    if (s === 'quartermax' || s === 'quartervariance') {
      var qmax = Math.round(L.qty * 3 * 1.2) + 2;
      return s === 'quartermax' ? qmax : Math.round(qmax * (0.06 + cu('qv') * 0.3));
    }
    if (/^monthsrepresented/.test(s)) return 3;
    if (/^(wh|warehouse)locationid$|^binlocation$|^locationid$/.test(s)) {
      var lh = hintsFor(col);
      if (lh && lh.length && L.u('lh') < 0.5) return lh[Math.floor(L.u('lh2') * lh.length)];
      return String.fromCharCode(65 + Math.floor(L.u('loc') * 12)) + '-' + pad(1 + Math.floor(L.u('aisle') * 40), 2) + '-' + pad(1 + Math.floor(L.u('lvl') * 6), 2);
    }
    if (/^(adjustmentquantity|adjustmentqty|adjqty)$|^(originalonhand|newonhand|postedcost)$/.test(s)) {
      var adj = Math.round((L.u('adjq') - 0.55) * 24) || -1;
      var orig = Math.round(8 + L.item.popularity * 300 * (0.3 + L.u('ooh')));
      if (s === 'originalonhand') return orig;
      if (s === 'newonhand') return Math.max(0, orig + adj);
      if (s === 'postedcost') return Math.round(adj * L.item.cost * 100) / 100;
      return adj;
    }
    if (s === 'countingreasoncode' || s === 'reasoncode') return ['CYCLE COUNT', 'DAMAGED', 'FOUND', 'MISPICK', 'RECOUNT', 'RECEIVING ERROR'][Math.floor(Math.pow(L.u('rc'), 1.5) * 6)];
    if (s === 'inventorystatus') return L.u('is') < 0.78 ? 'Available' : ['On Hold', 'Damaged', 'Quarantine'][Math.floor(L.u('is2') * 3)];
    if (/^onordernext\d+days$/.test(s)) return L.u('oo') < 0.6 ? 0 : L.item.pack * (1 + Math.floor(L.u('oo2') * 6));
    if (/^(member|customer)count/.test(s)) return 2 + Math.floor(L.item.popularity * 18 + cu('mc') * 5);
    if (/^(order)?moq$|minimumorder/.test(s)) return L.item.pack * (1 + Math.floor(cu('mq') * 4));
    if (/^containerq(ty|uantity)$/.test(s)) return L.item.pack * (40 + Math.floor(cu('cq') * 160));
    if (/adjwh/.test(s)) return Math.round((0.6 + L.pu('wh' + s) * 0.38) * 10000) / 10000;
    if (s === 'quarter') return 'Q' + (Math.floor(L.date.getMonth() / 3) + 1);
    if (/^(core|coreitem|iscore|iscoreitem|coreflag)$/.test(s)) return rnd('core' + L.item.i) < 0.45 ? 'Yes' : 'No';
    return undefined;
  }

  function replacementOf(it) {
    var same = ITEMS.filter(function (x) { return x.dept === it.dept && x.i !== it.i; });
    return same.length ? same[hash('rep' + it.i) % same.length] : it;
  }
  function bucketOf(it) {
    var x = rnd('bucket' + it.i);
    return x < 0.3 ? 'transition' : x < 0.62 ? 'active' : x < 0.82 ? 'discontinued' : 'dead';
  }

  function valueFor(alias, col, r) {
    var L = latent(alias, r), m = /^(rep|replacement)\s+(.+)$/i.exec(col);
    if (m && !/^(rep|replacement) (status|reason|type|date)$/i.test(col) && !/new or old/i.test(col)) {
      var R = Object.create(L); R.item = replacementOf(L.item);
      return valueOfL(R, alias, m[2], r, col);
    }
    return valueOfL(L, alias, col, r, col);
  }

  function valueOfL(L, alias, col, r, key) {
    var k = kindOf(col), it = L.item, u = L.u, h = hintsFor(col);
    var cu = function (s) { return u(key + '|' + s); };
    var sv = semantic(col, L, cu);
    if (sv !== undefined) return sv;
    if (/barcode/i.test(col) && /transaction|pos/i.test(alias) && hash('pc' + it.id) % 10 >= 4) return null;
    if (k === 'bu' && h && h.length) {
      if (h.indexOf(it.bu) >= 0) return it.bu;
      var foreign = h.filter(function (v) { return BU_NAMES.indexOf(v) < 0; });
      var bi = BU_NAMES.indexOf(it.bu);
      return bi >= 0 && bi < foreign.length ? foreign[bi] : it.bu;
    }
    if (L.lineType && !/forecast|order|review|ladder|log/i.test(alias) && /^(units|shippedQty|money|budget|margin|extCost)$/.test(k)) {
      var lw2 = ' ' + words(col).join(' ') + ' ', lt = L.lineType.toLowerCase();
      if (/ (forecast|fcst) /.test(lw2) && lt.indexOf('forecast') < 0) return 0;
      if (/ budget /.test(lw2) && lt.indexOf('budget') < 0) return 0;
    }
    var winding = it.status === 'Discontinued' || it.status === 'Closeout';
    if (winding && k === 'onhand') return Math.floor(rnd('oh' + it.i + col) * 14);
    if (winding && k === 'units' && /sales|sold|last 12|invoiced/i.test(col) && rnd('ns' + it.i) < 0.5) return 0;
    var identifying = { memberId: 1, member: 1, supplier: 1, supplierNo: 1, itemId: 1, upc: 1, partNo: 1, poNo: 1, soNo: 1, memberPo: 1, invoiceNo: 1,
      date: 1, year: 1, monthnum: 1, monthname: 1, desc: 1, storeNo: 1, storeName: 1, employee: 1, manager: 1, program: 1, brand: 1, bu: 1 };
    if (h && h.length && /replen\w*status|replenishment$/.test(squash(col))) {
      var want = { Closeout: /^close ?out$/i, Discontinued: /^discontinued$/i, New: /^(new|launch)$/i }[it.status];
      var hit = want && h.filter(function (v) { return want.test(v); })[0];
      if (hit) return hit;
      var rest = h.filter(function (v) { return !/^(close ?out|discontinued|launch|new)$/i.test(v); });
      if (rest.length) return rest[Math.min(rest.length - 1, Math.floor(Math.pow(cu('rs'), 1.8) * rest.length))];
    }
    if (!(h && h.length) && /^replen\w*status$|^replenishment$/.test(squash(col))) {
      if (it.status === 'Closeout') return 'Close Out';
      if (it.status === 'Discontinued') return 'Discontinued';
      if (it.status === 'New') return 'Launch';
      var rv = hash('rp' + it.id) % 20;
      return rv < 15 ? 'Active' : rv < 18 ? 'Active Not Replenished' : 'Watch';
    }
    var rare = RARE[squash(col)];
    if (rare && h && h.length) {
      if (cu('rare') < 0.06) return rare[Math.floor(cu('rare2') * rare.length)];
      var keep = h.filter(function (v) { return rare.indexOf(v) < 0; });
      if (keep.length) h = keep;
      else if (/status$/.test(squash(col))) return cu('st') < 0.82 ? 'Closed' : 'Open';
      else h = null;
    }
    if (h && h.length && /(line|order|header|po)status$/.test(squash(col)) && h.some(function (v) { return /open/i.test(v); })) {
      var openV = h.filter(function (v) { return /open/i.test(v); })[0];
      if (L.back <= 30) return openV;
      var closedV = h.filter(function (v) { return !/open|cancel/i.test(v); });
      if (closedV.length) return closedV[Math.floor(cu('cs') * closedV.length)];
      return /line/.test(squash(col)) ? (L.u('rcv') < 0.9 ? 'Received' : 'Canceled') : 'Closed';
    }
    if (h && h.length && !identifying[k]) {
      var hu = cu('hint');
      return h[Math.min(h.length - 1, Math.floor(Math.pow(hu, 1.6) * h.length))];
    }
    switch (k) {
      case 'year': return L.date.getFullYear();
      case 'yearmonth': return L.date.getFullYear() + '-' + pad(L.date.getMonth() + 1, 2);
      case 'monthname': return MONTHS[L.date.getMonth()];
      case 'monthnum': return L.date.getMonth() + 1;
      case 'weeknum': return Math.ceil((((L.date - new Date(L.date.getFullYear(), 0, 1)) / 86400000) + new Date(L.date.getFullYear(), 0, 1).getDay() + 1) / 7);
      case 'dayname': return DAYS[L.date.getDay()];
      case 'date': return dateFor(col, L);
      case 'upc': return it.upc;
      case 'zip': return pad(String(66000 + hash('zip' + L.member.i + L.store) % 30000), 5);
      case 'memberId': return L.member.id;
      case 'storeNo': return String(L.store);
      case 'location': return pick(['A', 'B', 'C', 'D', 'E'], cu('a')) + '-' + pad(1 + Math.floor(cu('b') * 40), 2) + '-' + pad(1 + Math.floor(cu('c') * 6), 2);
      case 'partNo': return it.partNo;
      case 'supplierNo': return 'V' + pad(101 + it.supplier, 5);
      case 'poNo': return 'PO' + pad(410000 + Math.floor(r / 3), 6);
      case 'memberPo': return (/vendor/i.test(col) ? 'VPO-' : L.member.id.slice(-2) + '-') + pad(52000 + Math.floor(r / 4), 6);
      case 'soNo': return 'SO' + pad(5200000 + Math.floor(r / 2), 7);
      case 'invoiceNo': return 'INV' + pad(880000 + r, 7);
      case 'palletLabel': return 'PLT-' + pad(30000 + Math.floor(r / 4), 6);
      case 'lp': return 'LP' + pad(100000 + r, 7);
      case 'employeeId': return 'E' + pad(1000 + (hash(L.employee) % 500), 4);
      case 'itemId': return it.id;
      case 'docNo': return pad(100000 + r * 3 + Math.floor(cu('d') * 3), 7);
      case 'pct': return round2((0.62 + cu('p') * 0.37) * 100) / 100;
      case 'marginPct': return round2((wholesale(it) - it.cost) / wholesale(it) * 100) / 100;
      case 'margin': return round2(L.shipped * (wholesale(it) - it.cost) * (0.9 + cu('mg') * 0.2));
      case 'budget': return round2(L.qty * wholesale(it) * (0.88 + cu('b') * 0.3));
      case 'unitCost': return it.cost;
      case 'unitPrice': return /msrp|srp/i.test(col) ? it.retail : /member|wh|abc|wholesale|net/i.test(col) ? wholesale(it) : memberRetail(L);
      case 'extCost': return round2(L.shipped * it.cost);
      case 'money': {
        var w = ' ' + words(col).join(' ') + ' ';
        var bk = / transition /.test(w) ? 'transition' : / (overstock|active) /.test(w) ? 'active' : / (discontinued|discontinue|closeout) /.test(w) ? 'discontinued' : / (dead|obsolete|deadstock) /.test(w) ? 'dead' : null;
        if (bk && !/ (total|all) /.test(w) && bucketOf(it) !== bk) return 0;
        if (/gap|scaffold/i.test(alias) && / (invoiced|purchase|purchases|purchased) /.test(w) && rnd('gap' + L.member.i + '-' + it.i) < 0.3) return 0;
        var price = / (pos|retail|msrp|store) /.test(w) ? memberRetail(L) : wholesale(it);
        var base = L.shipped * price * (0.94 + cu('nz') * 0.12);
        if (/ (open|backorder|backordered|pending) /.test(w) && !/ total /.test(w)) base *= 0.06;
        if (/ (ly|last|prior|py) /.test(w)) base *= 0.9 + cu('ly') * 0.15;
        if (/ forecast /.test(w)) base *= 0.85 + cu('fc') * 0.3;
        if (/ (credit|return|returns|adjustment) /.test(w)) base *= -0.05;
        return round2(base);
      }
      case 'onhand': return Math.round(20 + it.popularity * 900 * (0.4 + cu('oh') * 1.2));
      case 'days': return Math.round(cu('dd') * 21 * 10) / 10;
      case 'shortQty': return Math.max(0, L.ordered - L.shipped);
      case 'variance': return Math.round((cu('va') - 0.55) * L.qty * 0.6);
      case 'shippedQty': return L.shipped;
      case 'storeCount': return L.member.stores;
      case 'units': {
        var w2 = ' ' + words(col).join(' ') + ' ';
        if (/ forecast /.test(w2)) return Math.round(L.qty * (0.8 + cu('fq') * 0.45));
        if (/ (cases|case) /.test(w2)) return Math.max(1, Math.round(L.qty / it.pack));
        if (/ (lines|orders|transactions|tickets|count) /.test(w2)) return 1;
        return L.ordered;
      }
      case 'measure': return Math.round(it.weight * (0.5 + cu('m')) * 10) / 10;
      case 'member': return L.member.name;
      case 'storeName': return L.member.name + ' #' + L.store + ' - ' + L.city + ', ' + L.state;
      case 'supplier': return 'Supplier ' + letterName(it.supplier);
      case 'brand': return it.brand;
      case 'brandType': return it.privateBrand ? 'Private Brand' : 'National Brand';
      case 'program': return it.program;
      case 'bu': return it.bu;
      case 'subclass': return it.subcls;
      case 'class': return it.cls;
      case 'dept': return it.dept;
      case 'manager': return it.manager;
      case 'planner': return it.planner;
      case 'forecaster': return it.forecaster;
      case 'buyer': return it.buyer;
      case 'employee': return L.employee;
      case 'desc': return it.desc;
      case 'region': return REGION_OF[L.state] || 'Central';
      case 'state': return L.state;
      case 'city': return L.city;
      case 'address': return (100 + hash('ad' + L.member.i + L.store) % 9800) + ' ' + pick(['Main St', 'Highway 50', 'Commerce Dr', 'Industrial Pkwy', 'Elm St'], cu('st'));
      case 'warehouse': return pick(['Main DC', 'Main DC', 'Main DC', 'West DC'], cu('w'));
      case 'country': return 'US';
      case 'uom': return pick(['EA', 'EA', 'CS', 'PL', 'IP'], cu('u'));
      case 'color': return pick(['Black', 'Brown', 'Tan', 'Olive', 'Navy', 'Gray'], cu('c'));
      case 'size': return pick(['S', 'M', 'L', 'XL', '2XL', '8', '9', '10', '11', '12'], cu('s'));
      case 'style': return 'ST-' + pad(100 + it.i % 60, 4);
      case 'zone': return pick(['Zone 1', 'Zone 2', 'Zone 3', 'Zone 4'], cu('z'));
      case 'yesno': return cu('y') < 0.7 ? 'Yes' : 'No';
      default: {
        if (h && h.length) return h[Math.floor(cu('t') * h.length)];
        var lw = ' ' + words(col).join(' ') + ' ';
        if (/ status /.test(lw)) return pick(/ load /.test(lw) ? ['Planned', 'Loaded', 'Shipped', 'Shipped'] : ['Open', 'Open', 'In Progress', 'Closed', 'Closed'], cu('t'));
        if (/ type /.test(lw)) return pick(['Standard', 'Standard', 'Standard', 'Special Order', 'Promo'], cu('t'));
        if (/ (reference|ref) /.test(lw)) return 'REF-' + pad(hash(L.k + col) % 1000000, 6);
        if (/ port /.test(lw)) return pick(['Los Angeles', 'Long Beach', 'Seattle', 'Houston'], cu('t'));
        if (/ (consolidation|group|batch) /.test(lw)) return 'C-' + pad(3000 + Math.floor(r / 6), 5);
        if (/ (reason|exception) /.test(lw)) return pick(['Supplier delay', 'Quantity change', 'Item discontinued', 'Damaged in transit', 'Pricing review'], cu('t'));
        if (/ name /.test(lw)) return col.replace(/\s*name\s*/i, ' ').trim() + ' ' + letterName(Math.floor(cu('t') * 8));
        return col + ' ' + letterName(Math.floor(cu('t') * 5));
      }
    }
  }

  var db = null;
  var tables = {};
  var ready = window.initSqlJs({ locateFile: function (f) { return BASE + f; } }).then(function (SQL) {
    db = new SQL.Database();
    db.run('PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF; PRAGMA temp_store=MEMORY; PRAGMA cache_size=-262144;');
    registerFunctions(db);
    return db;
  });

  function q(name) { return '"' + String(name).replace(/"/g, '""') + '"'; }
  function datasetInfo(alias) {
    var ds = SCHEMA.datasets || {};
    var key = Object.keys(ds).filter(function (a) { return a.toLowerCase() === String(alias).toLowerCase(); })[0];
    return key ? ds[key] : null;
  }
  function ensureTable(alias) {
    var key = String(alias).toLowerCase();
    if (tables[key]) return tables[key];
    var info = datasetInfo(alias) || {};
    var rows = info.rows || (ITEM_LEVEL.test(alias) ? ITEM_COUNT : /transaction|dailysales|salesrecap/i.test(alias) ? 30000 : ROWS_DEFAULT);
    var t = { name: alias, cols: {}, rows: rows, fields: info.fields || {} };
    db.run('CREATE TABLE ' + q(alias) + ' (__r INTEGER PRIMARY KEY)');
    db.run('WITH RECURSIVE c(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM c WHERE x < ' + t.rows + ') INSERT INTO ' + q(alias) + ' (__r) SELECT x FROM c');
    tables[key] = t;
    return t;
  }
  function knownColumns(t) {
    var seen = {}, out = [];
    var add = function (c) { var k = String(c).toLowerCase(); if (!seen[k]) { seen[k] = 1; out.push(c); } };
    Object.keys(t.fields).forEach(function (a) { add(a); });
    columnsOf(t).forEach(add);
    (SCHEMA.columns || []).forEach(add);
    return out;
  }
  function probeRows(t, n) {
    var cols = knownColumns(t), rows = [];
    for (var r = 1; r <= Math.min(n, 500, t.rows); r++) rows.push(cols.map(function (c) { return valueFor(t.name, t.fields[c] || c, r); }));
    return { columns: cols, rows: rows };
  }
  function ensureColumn(t, col) { ensureColumns(t, [col]); }
  function ensureColumns(t, list) {
    var add = [], seen = {};
    list.forEach(function (col) {
      var key = String(col).toLowerCase();
      if (t.cols[key] || key === '__r' || seen[key]) return;
      seen[key] = 1; add.push(col);
    });
    if (!add.length) return;
    var tc0 = Date.now();
    add.forEach(function (col) {
      var type = 'TEXT', ints = true, nums = 0;
      for (var s = 1; s <= 12; s++) {
        var v = valueFor(t.name, col, s);
        if (typeof v === 'number') { nums++; if (Math.round(v) !== v) ints = false; }
      }
      if (nums >= 10) type = ints ? 'INTEGER' : 'REAL';
      db.run('ALTER TABLE ' + q(t.name) + ' ADD COLUMN ' + q(col) + ' ' + type);
    });
    for (var i = 0; i < add.length; i += 40) {
      var part = add.slice(i, i + 40), args = [];
      var sets = part.map(function (col) { args.push(t.name, col); return q(col) + ' = __demo_gen(__r, ?, ?)'; });
      db.run('UPDATE ' + q(t.name) + ' SET ' + sets.join(', '), args);
    }
    add.forEach(function (col) {
      t.cols[String(col).toLowerCase()] = col;
      if (LOG) console.log('[demo] ' + t.name + ': + column "' + col + '" (' + kindOf(col) + ')');
    });
    if (window.__DEMO_TIMING) console.log('[demo-time] ' + (Date.now() - tc0) + 'ms +' + add.length + ' cols on ' + t.name + ' (' + t.rows + ' rows): ' + add.join(', ').slice(0, 300));
  }
  function prescanColumns(t, sql) {
    var known = {}; knownColumns(t).forEach(function (c) { known[String(c).toLowerCase()] = t.fields[c] || c; });
    var out = [], re = /`([^`]+)`|"([^"]+)"/g, m;
    while ((m = re.exec(sql))) { var nm = (m[1] || m[2] || '').toLowerCase(); if (known[nm]) out.push(known[nm]); }
    return out;
  }
  function columnsOf(t) { return Object.keys(t.cols).map(function (k) { return t.cols[k]; }); }

  function splitTopLevel(s, sep) {
    var out = [], depth = 0, cur = '', quote = null;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (quote) { cur += c; if (c === quote) { if (s[i + 1] === quote) { cur += s[++i]; } else quote = null; } continue; }
      if (c === "'" || c === '"' || c === '`') { quote = c; cur += c; continue; }
      if (c === '(' || c === '[') depth++;
      if (c === ')' || c === ']') depth--;
      if (depth === 0 && s.substr(i, sep.length) === sep) { out.push(cur); cur = ''; i += sep.length - 1; continue; }
      cur += c;
    }
    out.push(cur);
    return out;
  }
  function outsideStrings(sql, fn) {
    var out = '', buf = '', quote = null;
    for (var i = 0; i < sql.length; i++) {
      var c = sql[i];
      if (quote) {
        out += c;
        if (c === '\\' && quote !== '`') { out += sql[++i] || ''; continue; }
        if (c === quote) { if (sql[i + 1] === quote) { out += sql[++i]; } else quote = null; }
        continue;
      }
      if (c === "'" || c === '"' || c === '`') { out += fn(buf); buf = ''; quote = c; out += c; continue; }
      buf += c;
    }
    return out + fn(buf);
  }
  function rewriteCalls(sql, name, fn) {
    var re = new RegExp('\\b' + name + '\\s*\\(', 'i'), guard = 0, from = 0;
    while (guard++ < 500) {
      var rest = sql.slice(from), m = rest.match(re);
      if (!m) break;
      var start = from + m.index, open = start + m[0].length - 1, depth = 0, quote = null, end = -1;
      for (var i = open; i < sql.length; i++) {
        var c = sql[i];
        if (quote) { if (c === quote) quote = null; continue; }
        if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
        if (c === '(') depth++;
        else if (c === ')') { depth--; if (depth === 0) { end = i; break; } }
      }
      if (end < 0) break;
      var inner = sql.slice(open + 1, end), rep = fn(inner);
      if (rep == null) { from = end + 1; continue; }
      sql = sql.slice(0, start) + rep + sql.slice(end + 1);
      from = start + 1;
    }
    return sql;
  }
  var UNITS = 'MICROSECOND|SECOND|MINUTE|HOUR|DAY|WEEK|MONTH|QUARTER|YEAR';
  function translate(sql) {
    sql = String(sql).replace(/('(?:[^']|'')*'|"(?:[^"]|"")*"|`[^`]*`)|\/\*[\s\S]*?\*\/|--[^\n]*/g, function (m, quoted) { return quoted || ' '; })
      .replace(/;\s*$/, '');
    sql = outsideStrings(sql, function (t) {
      return t
        .replace(/\bCURRENT_DATE\s*\(\s*\)|\bCURRENT_DATE\b/gi, 'CURDATE()')
        .replace(/\bCURRENT_TIMESTAMP\s*\(\s*\)|\bCURRENT_TIMESTAMP\b|\bLOCALTIMESTAMP\s*\(\s*\)|\bSYSDATE\s*\(\s*\)/gi, 'NOW()')
        .replace(/\bIF\s*\(/gi, 'IIF(')
        .replace(/\bSEPARATOR\b/gi, ',')
        .replace(/\bDIV\b/gi, '/')
        .replace(/\bREGEXP\b/gi, 'REGEXP')
        .replace(/<=>/g, ' IS ')
        .replace(new RegExp('\\bEXTRACT\\s*\\(\\s*(' + UNITS + ')\\s+FROM\\b', 'gi'), "__EXTRACT('$1',")
        .replace(new RegExp('\\b(TIMESTAMPDIFF|TIMESTAMPADD)\\s*\\(\\s*(' + UNITS + ')\\s*,', 'gi'), "$1('$2',")
        .replace(new RegExp('INTERVAL\\s+(-?\\d+(?:\\.\\d+)?|\\([^()]*\\)|[\\w.]+)\\s+(' + UNITS + ')S?\\b', 'gi'), "__IV($1,'$2')")
        .replace(/\//g, '*1.0/');
    });
    var guard = 0;
    while (/[+-]\s*__IV\(/i.test(sql) && guard++ < 50) {
      sql = sql.replace(/((?:\b\w+\s*\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\))|`[^`]+`|'[^']*'|"[^"]*"|\b[\w.]+)\s*([+-])\s*(__IV\((?:[^()]|\([^()]*\))*\))/i,
        function (m, left, op, iv) { return (op === '-' ? '__DATE_SUB(' : '__DATE_ADD(') + left + ', ' + iv + ')'; });
    }
    sql = rewriteCalls(sql, 'CAST', function (inner) {
      var parts = inner.split(/\s+AS\s+/i);
      if (parts.length < 2) return null;
      var type = parts.pop().trim().toUpperCase(), expr = parts.join(' AS ');
      if (/^DATE$/.test(type)) return 'DATE(' + expr + ')';
      if (/^(DATETIME|TIMESTAMP)/.test(type)) return "STRFTIME('%Y-%m-%dT%H:%M:%S', " + expr + ')';
      if (/CHAR|TEXT|STRING/.test(type)) return '__CAST_TEXT(' + expr + ')';
      if (/SIGNED|INT/.test(type)) return 'CAST(' + expr + ' AS INTEGER)';
      if (/DEC|NUM|FLOAT|DOUBLE|REAL/.test(type)) return 'CAST(' + expr + ' AS REAL)';
      return 'CAST(' + expr + ' AS ' + type + ')';
    });
    sql = rewriteCalls(sql, 'CONVERT', function (inner) {
      var p = splitTopLevel(inner, ',');
      if (p.length !== 2) return null;
      return 'CAST(' + p[0] + ' AS ' + (/DATE/i.test(p[1]) ? 'TEXT' : /CHAR/i.test(p[1]) ? 'TEXT' : /INT|SIGNED/i.test(p[1]) ? 'INTEGER' : 'REAL') + ')';
    });
    sql = sql.replace(/\b(FROM|JOIN)\s+(\d\w*)/gi, '$1 "$2"');
    return sql;
  }

  function ivDays(n, unit) { return { unit: String(unit).toUpperCase(), n: Number(n) }; }
  function applyIv(d, iv, sign) {
    var x = parseD(d); if (!x) return null;
    var hasTime = /[ T]\d/.test(String(d));
    var m = /^__iv:(-?[\d.]+):(\w+)$/.exec(iv);
    if (!m) { var nd = Number(iv); m = [null, isNaN(nd) ? 0 : nd, 'DAY']; }
    var n = Number(m[1]) * sign, unit = m[2].toUpperCase(), out;
    if (unit === 'DAY') out = addDays(x, n);
    else if (unit === 'WEEK') out = addDays(x, 7 * n);
    else if (unit === 'MONTH') out = addMonths(x, n);
    else if (unit === 'QUARTER') out = addMonths(x, 3 * n);
    else if (unit === 'YEAR') out = addMonths(x, 12 * n);
    else { var ms = { HOUR: 3600e3, MINUTE: 60e3, SECOND: 1e3, MICROSECOND: 1e-3 }[unit] || 0; out = new Date(x.getTime() + n * ms); hasTime = true; }
    return hasTime ? isoTime(out).replace('T', ' ') : iso(out);
  }
  function mysqlFormat(d, f) {
    var x = parseD(d); if (!x) return null;
    var jan1 = new Date(x.getFullYear(), 0, 1);
    var doy = Math.round((new Date(x.getFullYear(), x.getMonth(), x.getDate()) - jan1) / 86400000) + 1;
    return String(f).replace(/%([a-zA-Z%])/g, function (m, c) {
      switch (c) {
        case 'Y': return x.getFullYear(); case 'y': return String(x.getFullYear()).slice(2);
        case 'm': return pad(x.getMonth() + 1, 2); case 'c': return x.getMonth() + 1;
        case 'd': return pad(x.getDate(), 2); case 'e': return x.getDate();
        case 'M': return MONTHS[x.getMonth()]; case 'b': return MONTHS[x.getMonth()].slice(0, 3);
        case 'W': return DAYS[x.getDay()]; case 'a': return DAYS[x.getDay()].slice(0, 3);
        case 'H': return pad(x.getHours(), 2); case 'i': return pad(x.getMinutes(), 2); case 's': case 'S': return pad(x.getSeconds(), 2);
        case 'j': return pad(doy, 3); case 'w': return x.getDay();
        case 'U': case 'u': case 'V': case 'v': return pad(weekOf(x, c === 'u' || c === 'v' ? 1 : 0), 2);
        case 'p': return x.getHours() < 12 ? 'AM' : 'PM';
        case '%': return '%';
        default: return m;
      }
    });
  }
  function weekOf(x, mode) {
    var jan1 = new Date(x.getFullYear(), 0, 1);
    var doy = Math.round((new Date(x.getFullYear(), x.getMonth(), x.getDate()) - jan1) / 86400000);
    var first = mode ? (jan1.getDay() + 6) % 7 : jan1.getDay();
    return Math.floor((doy + first) / 7);
  }
  function variadic(fn) { Object.defineProperty(fn, 'length', { value: -1 }); return fn; }
  function registerFunctions(db) {
    db.create_function('__demo_gen', function (r, alias, col) { return valueFor(alias, col, r); });
    db.create_function('CURDATE', function () { return iso(new Date()); });
    db.create_function('NOW', function () { return isoTime(new Date()).replace('T', ' '); });
    db.create_function('UTC_DATE', function () { return new Date().toISOString().slice(0, 10); });
    db.create_function('__IV', function (n, unit) { return '__iv:' + Number(n) + ':' + String(unit).toUpperCase(); });
    db.create_function('__DATE_ADD', function (d, iv) { return applyIv(d, iv, 1); });
    db.create_function('__DATE_SUB', function (d, iv) { return applyIv(d, iv, -1); });
    db.create_function('DATE_ADD', function (d, iv) { return applyIv(d, iv, 1); });
    db.create_function('DATE_SUB', function (d, iv) { return applyIv(d, iv, -1); });
    db.create_function('ADDDATE', function (d, iv) { return applyIv(d, iv, 1); });
    db.create_function('SUBDATE', function (d, iv) { return applyIv(d, iv, -1); });
    var dateFn = function (d) {
      var x = parseD(d);
      if (!x) return null;
      for (var i = 1; i < arguments.length; i++) {
        var md = /^\s*([+-]?\d+)\s+days?\s*$/i.exec(String(arguments[i]));
        if (!md) return null;
        x = addDays(x, +md[1]);
      }
      return iso(x);
    };
    Object.defineProperty(dateFn, 'length', { value: -1 });
    db.create_function('DATE', dateFn);
    var part = function (f) { return function (d) { var x = parseD(d); return x ? f(x) : null; }; };
    db.create_function('YEAR', part(function (x) { return x.getFullYear(); }));
    db.create_function('MONTH', part(function (x) { return x.getMonth() + 1; }));
    db.create_function('DAY', part(function (x) { return x.getDate(); }));
    db.create_function('DAYOFMONTH', part(function (x) { return x.getDate(); }));
    db.create_function('HOUR', part(function (x) { return x.getHours(); }));
    db.create_function('MINUTE', part(function (x) { return x.getMinutes(); }));
    db.create_function('QUARTER', part(function (x) { return Math.floor(x.getMonth() / 3) + 1; }));
    db.create_function('DAYOFWEEK', part(function (x) { return x.getDay() + 1; }));
    db.create_function('WEEKDAY', part(function (x) { return (x.getDay() + 6) % 7; }));
    db.create_function('DAYOFYEAR', part(function (x) { return Math.round((new Date(x.getFullYear(), x.getMonth(), x.getDate()) - new Date(x.getFullYear(), 0, 1)) / 86400000) + 1; }));
    db.create_function('MONTHNAME', part(function (x) { return MONTHS[x.getMonth()]; }));
    db.create_function('DAYNAME', part(function (x) { return DAYS[x.getDay()]; }));
    db.create_function('LAST_DAY', part(function (x) { return iso(new Date(x.getFullYear(), x.getMonth() + 1, 0)); }));
    db.create_function('TO_DAYS', part(function (x) { return Math.round(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 86400000) + 719528; }));
    db.create_function('UNIX_TIMESTAMP', variadic(function (d) { var x = d == null ? new Date() : parseD(d); return x ? Math.floor(x.getTime() / 1000) : null; }));
    db.create_function('WEEK', variadic(function (d, mode) { var x = parseD(d); return x ? weekOf(x, mode ? 1 : 0) : null; }));
    db.create_function('WEEKOFYEAR', part(function (x) { var t = new Date(x.getFullYear(), x.getMonth(), x.getDate()); t.setDate(t.getDate() + 3 - (t.getDay() + 6) % 7); var w1 = new Date(t.getFullYear(), 0, 4); return 1 + Math.round(((t - w1) / 86400000 - 3 + (w1.getDay() + 6) % 7) / 7); }));
    db.create_function('YEARWEEK', variadic(function (d, mode) { var x = parseD(d); return x ? x.getFullYear() * 100 + weekOf(x, mode ? 1 : 0) : null; }));
    db.create_function('DATEDIFF', function (a, b) { var x = parseD(a), y = parseD(b); if (!x || !y) return null; return Math.round((Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) - Date.UTC(y.getFullYear(), y.getMonth(), y.getDate())) / 86400000); });
    db.create_function('TIMESTAMPDIFF', function (unit, a, b) {
      var x = parseD(a), y = parseD(b); if (!x || !y) return null;
      var ms = y - x, u = String(unit).toUpperCase();
      if (u === 'MONTH' || u === 'QUARTER' || u === 'YEAR') { var mo = (y.getFullYear() - x.getFullYear()) * 12 + y.getMonth() - x.getMonth() - (y.getDate() < x.getDate() ? 1 : 0); return u === 'MONTH' ? mo : u === 'QUARTER' ? Math.trunc(mo / 3) : Math.trunc(mo / 12); }
      return Math.trunc(ms / ({ WEEK: 6048e5, DAY: 864e5, HOUR: 36e5, MINUTE: 6e4, SECOND: 1e3 }[u] || 864e5));
    });
    db.create_function('TIMESTAMPADD', function (unit, n, d) { return applyIv(d, '__iv:' + n + ':' + unit, 1); });
    db.create_function('__EXTRACT', function (unit, d) { var x = parseD(d); if (!x) return null; var u = String(unit).toUpperCase(); return u === 'YEAR' ? x.getFullYear() : u === 'MONTH' ? x.getMonth() + 1 : u === 'DAY' ? x.getDate() : u === 'QUARTER' ? Math.floor(x.getMonth() / 3) + 1 : u === 'WEEK' ? weekOf(x, 0) : u === 'HOUR' ? x.getHours() : null; });
    db.create_function('DATE_FORMAT', function (d, f) { return mysqlFormat(d, f); });
    db.create_function('STR_TO_DATE', function (s, f) {
      if (s == null) return null;
      var fmt = String(f), str = String(s), y = 1970, mo = 1, dd = 1, re = '', order = [];
      fmt.replace(/%([a-zA-Z])|([^%]+)/g, function (m, c, lit) {
        if (lit) { re += lit.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return m; }
        order.push(c); re += c === 'Y' ? '(\\d{4})' : c === 'M' || c === 'b' ? '([A-Za-z]+)' : '(\\d{1,2})'; return m;
      });
      var mm = new RegExp('^' + re).exec(str); if (!mm) return null;
      order.forEach(function (c, i) { var v = mm[i + 1]; if (c === 'Y') y = +v; else if (c === 'y') y = 2000 + +v; else if (c === 'm' || c === 'c') mo = +v; else if (c === 'd' || c === 'e') dd = +v; else if (c === 'M' || c === 'b') mo = MONTHS.map(function (n) { return n.slice(0, 3).toLowerCase(); }).indexOf(v.slice(0, 3).toLowerCase()) + 1; });
      return iso(new Date(y, mo - 1, dd));
    });
    var ym = function (p) { p = Number(p); var y = Math.floor(p / 100), m = p % 100; if (y < 100) y += y < 70 ? 2000 : 1900; return y * 12 + m - 1; };
    db.create_function('PERIOD_DIFF', function (a, b) { return a == null || b == null ? null : ym(a) - ym(b); });
    db.create_function('PERIOD_ADD', function (p, n) { if (p == null) return null; var t = ym(p) + Number(n); return Math.floor(t / 12) * 100 + (t % 12) + 1; });
    db.create_function('MAKEDATE', function (y, doy) { return iso(new Date(y, 0, doy)); });
    db.create_function('CONCAT', variadic(function () { var a = [].slice.call(arguments); for (var i = 0; i < a.length; i++) if (a[i] == null) return null; return a.map(fmtNum).join(''); }));
    db.create_function('CONCAT_WS', variadic(function (sep) { return [].slice.call(arguments, 1).filter(function (x) { return x != null; }).map(fmtNum).join(sep); }));
    db.create_function('LEFT', function (s, n) { return s == null ? null : String(fmtNum(s)).slice(0, Math.max(0, n)); });
    db.create_function('RIGHT', function (s, n) { return s == null ? null : (n > 0 ? String(fmtNum(s)).slice(-n) : ''); });
    db.create_function('LPAD', function (s, n, p) { if (s == null) return null; s = String(fmtNum(s)); p = String(p); while (s.length < n) s = p + s; return s.slice(s.length - n); });
    db.create_function('RPAD', function (s, n, p) { if (s == null) return null; s = String(fmtNum(s)); p = String(p); while (s.length < n) s += p; return s.slice(0, n); });
    db.create_function('LOCATE', variadic(function (sub, s, pos) { if (s == null) return null; return String(s).indexOf(String(sub), (pos || 1) - 1) + 1; }));
    db.create_function('SUBSTRING_INDEX', function (s, d, n) { if (s == null) return null; var p = String(s).split(String(d)); return n > 0 ? p.slice(0, n).join(d) : p.slice(n).join(d); });
    db.create_function('CHAR_LENGTH', function (s) { return s == null ? null : String(s).length; });
    db.create_function('GREATEST', variadic(function () { var a = [].slice.call(arguments); if (a.some(function (x) { return x == null; })) return null; return a.reduce(function (m, x) { return x > m ? x : m; }); }));
    db.create_function('LEAST', variadic(function () { var a = [].slice.call(arguments); if (a.some(function (x) { return x == null; })) return null; return a.reduce(function (m, x) { return x < m ? x : m; }); }));
    db.create_function('ISNULL', function (x) { return x == null ? 1 : 0; });
    db.create_function('MOD', function (a, b) { return a == null || !b ? null : a % b; });
    db.create_function('TRUNCATE', function (x, d) { if (x == null) return null; var f = Math.pow(10, d || 0); return Math.trunc(x * f) / f; });
    db.create_function('FORMAT', variadic(function (x, d) { if (x == null) return null; return Number(x).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }));
    db.create_function('REGEXP', function (re, s) { if (s == null || re == null) return null; try { return new RegExp(re, 'i').test(String(s)) ? 1 : 0; } catch (e) { return 0; } });
    db.create_function('__CAST_TEXT', function (x) { return x == null ? null : String(fmtNum(x)); });
    db.create_function('SPACE', function (n) { return new Array((n || 0) + 1).join(' '); });
  }
  function fmtNum(x) { return typeof x === 'number' && Math.round(x) === x ? String(x) : x; }

  function execSql(alias, sql) {
    if (window.__DEMO_SQLLOG) console.log('[demo-sql]' + alias + '\u0001' + sql);
    var t = ensureTable(alias);
    var probe = /^\s*SELECT\s+\*\s+FROM\s+[`"]?[\w.]+[`"]?\s+LIMIT\s+(\d+)\s*;?\s*$/i.exec(sql);
    if (probe) {
      var pr = probeRows(t, +probe[1]);
      return { columns: pr.columns, rows: pr.rows, numRows: pr.rows.length, numColumns: pr.columns.length };
    }
    var star = /\bSELECT\s+(DISTINCT\s+)?\*/i.test(sql);
    if (star) ensureColumns(t, knownColumns(t).map(function (c) { return t.fields[c] || c; }));
    else ensureColumns(t, prescanColumns(t, sql));
    var text = translate(sql);
    for (var attempt = 0; attempt < 120; attempt++) {
      try {
        var t0 = Date.now();
        var res = db.exec(text);
        if (window.__DEMO_TIMING) console.log('[demo-time] ' + (Date.now() - t0) + 'ms rows=' + (res.length ? res[res.length - 1].values.length : 0) + ' ' + alias + ' :: ' + (function (x) { var w = x.search(/ WHERE /i); return w < 0 ? x.slice(0, 300) : x.slice(w, w + 700); })(text.replace(/\s+/g, ' ')));
        var last = res.length ? res[res.length - 1] : { columns: [], values: [] };
        var cols = last.columns.slice(), drop = cols.indexOf('__r');
        var rows = last.values;
        if (drop >= 0) { cols.splice(drop, 1); rows = rows.map(function (r) { r = r.slice(); r.splice(drop, 1); return r; }); }
        return { columns: cols, rows: rows, numRows: rows.length, numColumns: cols.length, metadata: cols.map(function (c) { return { type: 'STRING' }; }) };
      } catch (e) {
        var msg = String(e && e.message || e), m;
        if ((m = /no such column: (.+)$/.exec(msg))) {
          var name = m[1].trim().replace(/^["`]|["`]$/g, '');
          if (name.indexOf('.') > 0 && !t.cols[name.toLowerCase()] && /^\w+\./.test(name)) name = name.replace(/^\w+\./, '');
          if (t.cols[name.toLowerCase()]) throw e;
          ensureColumn(t, name);
          continue;
        }
        if ((m = /no such table: (.+)$/.exec(msg))) { ensureTable(m[1].trim()); continue; }
        console.warn('[demo] SQL failed on ' + alias + ': ' + msg + '\n' + sql + '\n-> ' + text);
        throw e;
      }
    }
    throw new Error('too many columns');
  }

  function parseValue(v) {
    v = v.trim();
    if (/^"(.*)"$/.test(v) || /^'(.*)'$/.test(v)) return v.slice(1, -1).replace(/\\"/g, '"');
    if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
    if (/^(null|undefined)$/i.test(v)) return null;
    return v;
  }
  function sqlLit(v) { return v == null ? 'NULL' : typeof v === 'number' ? String(v) : "'" + String(v).replace(/'/g, "''") + "'"; }
  function dataQuery(alias, url) {
    var t = ensureTable(alias);
    var qs = url.indexOf('?') >= 0 ? url.slice(url.indexOf('?') + 1) : '';
    var p = {};
    qs.split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('='), k = decodeURIComponent((i < 0 ? kv : kv.slice(0, i)).replace(/\+/g, ' ')).toLowerCase();
      p[k] = i < 0 ? '' : decodeURIComponent(kv.slice(i + 1).replace(/\+/g, '%20'));
    });
    var fieldsMap = t.fields || {};
    var col = function (name) { name = String(name).trim().replace(/^['"`]|['"`]$/g, ''); var real = fieldsMap[name] || name; ensureColumn(t, real); return real; };
    var list = function (s) { return s ? splitTopLevel(s, ',').map(function (x) { return x.trim(); }).filter(Boolean) : []; };
    var fields = list(p.fields);
    if (!fields.length && !p.filter && !p.groupby && !p.orderby && !p.offset && p.limit && +p.limit <= 500) {
      var pr = probeRows(t, +p.limit);
      return pr.rows.map(function (row) { var o = {}; pr.columns.forEach(function (c, i) { o[c] = row[i]; }); return o; });
    }
    var group = list(p.groupby);
    var aggs = {};
    ['sum', 'count', 'avg', 'min', 'max', 'unique'].forEach(function (a) { list(p[a]).forEach(function (f) { aggs[f] = a; }); });
    var grain = null;
    if (p.dategrain) { var g = /^(.*?)\s+by\s+(\w+)$/i.exec(p.dategrain); if (g) grain = { field: g[1].trim(), unit: g[2].toLowerCase() }; }
    if (!fields.length) fields = knownColumns(t);
    Object.keys(aggs).forEach(function (f) { if (fields.indexOf(f) < 0) fields.push(f); });
    ensureColumns(t, fields.concat(group).map(function (f) { f = String(f).trim().replace(/^['"`]|['"`]$/g, ''); return fieldsMap[f] || f; }));
    var grained = function (f) {
      var c = q(col(f));
      if (!grain || grain.field !== f) return c;
      return { day: 'DATE(' + c + ')', week: "DATE(" + c + ", '-' || ((CAST(STRFTIME('%w', " + c + ") AS INTEGER) + 6) % 7) || ' days')", month: "STRFTIME('%Y-%m-01', " + c + ')',
        quarter: "STRFTIME('%Y-', " + c + ") || PRINTF('%02d', ((CAST(STRFTIME('%m', " + c + ") AS INTEGER) - 1) / 3) * 3 + 1) || '-01'", year: "STRFTIME('%Y-01-01', " + c + ')' }[grain.unit] || c;
    };
    var grouping = group.length || Object.keys(aggs).length || grain;
    if (grain && grouping && group.indexOf(grain.field) < 0 && !aggs[grain.field]) group.push(grain.field);
    var sel = fields.map(function (f) {
      var a = aggs[f], c = q(col(f));
      var expr = a === 'sum' ? 'SUM(' + c + ')' : a === 'count' ? 'COUNT(' + c + ')' : a === 'avg' ? 'AVG(' + c + ')' : a === 'min' ? 'MIN(' + c + ')' : a === 'max' ? 'MAX(' + c + ')' : a === 'unique' ? 'COUNT(DISTINCT ' + c + ')'
        : grouping && group.indexOf(f) < 0 ? 'MAX(' + c + ')' : grained(f);
      return expr + ' AS ' + q(f);
    });
    var where = [];
    if (p.filter) splitTopLevel(p.filter, ',').forEach(function (cl) {
      cl = cl.trim(); if (!cl) return;
      var m = /^('([^']*)'|"([^"]*)"|`([^`]*)`|(.+?))\s*((?:!in|in|!contains|contains|between|!like|like|isnotnull|isnull)(?=\s|\[|$)|==|!=|>=|<=|=|>|<)\s*([\s\S]*)$/i.exec(cl);
      if (!m) { console.warn('[demo] unparsed filter', cl); return; }
      var c = q(col(m[2] != null ? m[2] : m[3] != null ? m[3] : m[4] != null ? m[4] : m[5])), op = m[6].toLowerCase(), raw = m[7].trim();
      if (op === 'in' || op === '!in') {
        var vals = splitTopLevel(raw.replace(/^\[|\]$/g, ''), ',').map(parseValue).filter(function (v) { return v !== ''; });
        var hasBlank = splitTopLevel(raw.replace(/^\[|\]$/g, ''), ',').some(function (v) { return parseValue(v) === '' || parseValue(v) == null; });
        var inList = vals.length ? c + ' IN (' + vals.map(sqlLit).join(',') + ')' : '0';
        if (op === 'in') where.push('(' + inList + (hasBlank ? ' OR ' + c + " IS NULL OR " + c + " = ''" : '') + ')');
        else where.push('(' + c + ' IS NULL OR NOT (' + inList + ')' + ')');
      } else if (op === 'contains' || op === '!contains' || op === 'like' || op === '!like') {
        var v = String(parseValue(raw)), pat = op.indexOf('contains') >= 0 ? '%' + v + '%' : v;
        where.push((op[0] === '!' ? 'NOT ' : '') + c + ' LIKE ' + sqlLit(pat));
      } else if (op === 'between') {
        var bv = splitTopLevel(raw.replace(/^\[|\]$/g, ''), ',').map(parseValue);
        where.push(c + ' BETWEEN ' + sqlLit(bv[0]) + ' AND ' + sqlLit(bv[1]));
      } else if (op === 'isnull') where.push(c + ' IS NULL');
      else if (op === 'isnotnull') where.push(c + ' IS NOT NULL');
      else {
        var val = parseValue(raw);
        if (val === '' || val == null) where.push(op === '==' || op === '=' ? '(' + c + " IS NULL OR " + c + " = '')" : '(' + c + " IS NOT NULL AND " + c + " <> '')");
        else where.push(c + ' ' + (op === '==' || op === '=' ? '=' : op === '!=' ? '<>' : op) + ' ' + sqlLit(val));
      }
    });
    var sql = 'SELECT ' + sel.join(', ') + ' FROM ' + q(t.name) + (where.length ? ' WHERE ' + where.join(' AND ') : '');
    if (grouping && group.length) sql += ' GROUP BY ' + group.map(function (f) { return grained(f); }).join(', ');
    if (p.orderby) {
      var ob = list(p.orderby).map(function (o) {
        var m2 = /^(.*?)(\s+(asc|desc))?$/i.exec(o), f = m2[1].trim().replace(/^['"`]|['"`]$/g, '');
        var ref = fields.indexOf(f) >= 0 ? q(f) : q(col(f));
        return ref + (m2[3] ? ' ' + m2[3].toUpperCase() : '');
      });
      if (ob.length) sql += ' ORDER BY ' + ob.join(', ');
    }
    if (p.limit) sql += ' LIMIT ' + parseInt(p.limit, 10);
    if (p.offset) sql += (p.limit ? '' : ' LIMIT -1') + ' OFFSET ' + parseInt(p.offset, 10);
    var res = execRaw(sql);
    return res.values.map(function (row) { var o = {}; res.columns.forEach(function (c, i) { o[c] = row[i]; }); return o; });
  }
  function execRaw(sql) {
    try { var r = db.exec(sql); return r.length ? r[0] : { columns: [], values: [] }; }
    catch (e) { console.warn('[demo] Data API query failed: ' + e.message + '\n' + sql); throw e; }
  }

  var STORE_PREFIX = 'demo-appdb:' + location.pathname.split('/').slice(0, 3).join('/') + ':';
  function collection(name) { try { return JSON.parse(localStorage.getItem(STORE_PREFIX + name)) || []; } catch (e) { return []; } }
  function saveCollection(name, docs) { try { localStorage.setItem(STORE_PREFIX + name, JSON.stringify(docs.slice(-3000))); } catch (e) {  } }
  function getPath(o, path) { return String(path).split('.').reduce(function (x, k) { return x == null ? undefined : x[k]; }, o); }
  function matches(doc, query) {
    if (!query || typeof query !== 'object') return true;
    return Object.keys(query).every(function (k) {
      var want = query[k];
      if (k === '$and') return want.every(function (qq) { return matches(doc, qq); });
      if (k === '$or') return want.some(function (qq) { return matches(doc, qq); });
      var have = getPath(doc, k);
      if (want && typeof want === 'object' && !Array.isArray(want)) {
        return Object.keys(want).every(function (op) {
          var v = want[op];
          switch (op) {
            case '$eq': return have === v; case '$ne': return have !== v;
            case '$gt': return have > v; case '$gte': return have >= v; case '$lt': return have < v; case '$lte': return have <= v;
            case '$in': return v.indexOf(have) >= 0; case '$nin': return v.indexOf(have) < 0;
            case '$exists': return (have !== undefined) === !!v;
            case '$regex': return new RegExp(v, want.$options || '').test(String(have));
            default: return true;
          }
        });
      }
      return have === want;
    });
  }
  function appdb(method, path, body) {
    var m = /\/collections\/([^\/?]+)\/documents\/?([^?]*)(\?.*)?$/.exec(path);
    if (!m) return [];
    var name = decodeURIComponent(m[1]), rest = m[2], docs = collection(name);
    var qp = new URLSearchParams(m[3] || '');
    if (rest === 'query') {
      var out = docs.filter(function (d) { return matches(d, body); });
      var lim = parseInt(qp.get('limit') || '0', 10), off = parseInt(qp.get('offset') || '0', 10);
      return lim ? out.slice(off, off + lim) : out.slice(off);
    }
    if (rest === 'bulk') {
      if (method === 'post') { (body || []).forEach(function (c) { docs.push({ id: newId(), content: c.content || c }); }); saveCollection(name, docs); return { Created: (body || []).length }; }
      return {};
    }
    if (!rest) {
      if (method === 'get') return docs;
      if (method === 'post') { var doc = { id: newId(), content: body && body.content !== undefined ? body.content : body, createdOn: new Date().toISOString() }; docs.push(doc); saveCollection(name, docs); return doc; }
      return [];
    }
    var id = decodeURIComponent(rest.replace(/\/$/, '')), idx = -1;
    docs.forEach(function (d, i) { if (d.id === id) idx = i; });
    if (method === 'get') return idx >= 0 ? docs[idx] : Promise.reject(new Error('Not found'));
    if (method === 'put') { var updated = { id: id, content: body && body.content !== undefined ? body.content : body }; if (idx >= 0) docs[idx] = updated; else docs.push(updated); saveCollection(name, docs); return updated; }
    if (method === 'delete') { if (idx >= 0) docs.splice(idx, 1); saveCollection(name, docs); return {}; }
    return {};
  }
  function newId() { return 'demo-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e9).toString(36); }

  var ENV = { userId: '1001', userName: 'Demo User', userEmail: 'demo.user@example.com', customer: 'demo', locale: 'en-US', platform: 'desktop',
    environment: 'demo', pageId: '1', instance: 'demo', role: 'Admin' };
  function user(id) {
    var n = String(id) === ENV.userId ? 'Demo User' : PEOPLE[hash(String(id)) % PEOPLE.length];
    var title = pick(['Category Manager', 'Director', 'Analyst', 'Planner', 'Manager'], rnd('title' + id));
    return { id: Number(id) || id, displayName: n, userName: n, name: n, emailAddress: n.toLowerCase().replace(/\s+/g, '.') + '@example.com', title: title, role: 'Participant', detail: { title: title, department: 'Demo' } };
  }
  function datasource(id) {
    var updated = Date.now() - (1 + hash(String(id)) % 5) * 3600e3;
    return { id: id, name: 'Demo dataset', rows: ROWS_DEFAULT, columns: 40, lastUpdated: updated, dataLastUpdated: updated, lastTouched: updated, updated: new Date(updated).toISOString(), lastSuccessfulExecution: updated, dataUpdatedAt: new Date(updated).toISOString() };
  }

  function route(method, url, body) {
    url = String(url);
    var path = url.replace(/^https?:\/\/[^\/]+/, '');
    var m;
    if ((m = /^\/?sql\/v1\/([^\/?]+)/i.exec(path))) return execSql(decodeURIComponent(m[1]), typeof body === 'string' ? body : (body && body.sql) || String(body || ''));
    if ((m = /^\/?data\/v\d\/([^\/?]+)/i.exec(path))) return dataQuery(decodeURIComponent(m[1]), path);
    if (/\/domo\/datastores\/v\d\//i.test(path)) return appdb(method, path, body);
    if ((m = /\/domo\/users\/v\d\/([^\/?]+)/i.exec(path))) return user(decodeURIComponent(m[1]));
    if (/\/domo\/users\/v\d\/?(\?|$)/i.test(path)) return [user(ENV.userId)];
    if (/\/domo\/environment\/v\d/i.test(path)) return ENV;
    if ((m = /\/(?:domo\/)?(?:datasources|datasets|data\/v\d\/datasets)\/v?\d*\/?([^\/?]*)/i.exec(path))) return datasource(m[1] || 'demo');
    console.warn('[demo] no demo answer for ' + method.toUpperCase() + ' ' + url);
    return Promise.reject(new Error('Not available in demo mode: ' + url));
  }
  function request(method, url, body, options) {
    return ready.then(function () {
      var out = route(method, url, typeof body === 'string' && /^\s*[\[{]/.test(body) && !/sql\/v1/i.test(url) ? safeJson(body) : body);
      if (LOG) console.log('[demo] ' + method.toUpperCase() + ' ' + url, out);
      return out;
    }).then(function (x) {
      if (options && /array-of-arrays/.test(options.format || '') && Array.isArray(x) && x.length && !Array.isArray(x[0])) {
        var cols = Object.keys(x[0]);
        return { columns: cols, rows: x.map(function (o) { return cols.map(function (c) { return o[c]; }); }) };
      }
      return x;
    });
  }
  function safeJson(s) { try { return JSON.parse(s); } catch (e) { return s; } }

  var demo = {
    __demo: true,
    __kind: kindOf,
    __value: function (alias, col, r) { return valueFor(alias, col, r); },
    env: ENV,
    get: function (url, options) { return request('get', url, null, options); },
    post: function (url, body, options) { return request('post', url, body, options); },
    put: function (url, body, options) { return request('put', url, body, options); },
    'delete': function (url, options) { return request('delete', url, null, options); },
    getAll: function (urls, options) { return Promise.all(urls.map(function (u) { return demo.get(u, options); })); },
    navigate: function (url, newWindow) {
      if (/^https?:/i.test(url) || newWindow) window.open(url, '_blank', 'noopener'); else location.href = url;
    },
    onDataUpdate: function () { }, onFiltersUpdate: function () { }, onAppDataUpdate: function () { }, onVariablesUpdate: function () { },
    filterContainer: function () { }, requestFiltersUpdate: function () { }, requestVariablesUpdate: function () { }, sendVariables: function () { },
    requestAppDataUpdate: function () { }, listen: function () { }, connect: function () { }
  };
  window.domo = typeof Proxy === 'function'
    ? new Proxy(demo, { get: function (t, k) { return k in t ? t[k] : (typeof k === 'string' ? function () { return Promise.resolve(null); } : undefined); } })
    : demo;

  function homeUrl() {
    try {
      var u = new URL('../', BASE);
      if (/\/landing\/$/i.test(u.pathname)) u = new URL('../', u);
      return new URL('../index.html', u).href;
    } catch (e) { return null; }
  }
  function badge() {
    if (window.top !== window.self) return;
    var wrap = document.createElement('div');
    wrap.className = 'demo-portfolio-bar';
    wrap.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:2147483647;display:flex;gap:8px;align-items:center;pointer-events:none;' +
      'font:600 12px/1.2 system-ui,Segoe UI,sans-serif';
    var home = homeUrl();
    if (home) {
      var a = document.createElement('a');
      a.href = home;
      a.title = 'Back to all projects';
      a.setAttribute('aria-label', 'Portfolio home');
      a.innerHTML = '<svg width="24" height="24" viewBox="0 0 64 64" aria-hidden="true" focusable="false" style="flex:none;display:block">' +
        '<rect x="1" y="1" width="62" height="62" rx="15" fill="#ffffff"/>' +
        '<rect x="42" y="12" width="8" height="14" rx="1.5" fill="#166534"/>' +
        '<path d="M15 31 L32 17 L49 31 V52 H15 Z" fill="#e5f4ea"/>' +
        '<path d="M9 32 L32 12 L55 32" fill="none" stroke="#15803d" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<rect x="25" y="26" width="14" height="10" rx="1.5" fill="#166534"/>' +
        '<path d="M32 26 V36 M25 31 H39" stroke="#e5f4ea" stroke-width="1.8"/>' +
        '<rect x="27" y="39" width="10" height="13" rx="1" fill="#166534"/>' +
        '<path d="M8 53 C8 47 15 46 17 50 C19 48 22 50 22 53 Z M56 53 C56 47 49 46 47 50 C45 48 42 50 42 53 Z" fill="#4ade80"/>' +
        '</svg><span>Portfolio home</span>';
      a.style.cssText = 'pointer-events:auto;text-decoration:none;background:#15803d;color:#fff;padding:5px 12px 5px 8px;border-radius:999px;' +
        'box-shadow:0 4px 14px rgba(0,0,0,.25);font:inherit;display:inline-flex;align-items:center;gap:7px';
      a.onmouseenter = function () { a.style.background = '#166534'; };
      a.onmouseleave = function () { a.style.background = '#15803d'; };
      wrap.appendChild(a);
    }
    var b = document.createElement('span');
    b.setAttribute('role', 'note');
    b.textContent = 'Demo data \u00b7 all names and numbers are made up';
    b.style.cssText = 'background:#1f3a5f;color:#fff;padding:7px 11px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.25);opacity:.92';
    wrap.appendChild(b);
    document.body.appendChild(wrap);
    var pad = function () {
      var de = document.documentElement;
      if (de.scrollHeight > innerHeight + 4 && !document.body.getAttribute('data-demo-pad')) {
        var cur = parseFloat(getComputedStyle(document.body).paddingBottom) || 0;
        if (cur < 56) document.body.style.paddingBottom = '56px';
        document.body.setAttribute('data-demo-pad', '1');
      }
    };
    pad(); setTimeout(pad, 1500); setTimeout(pad, 5000);
  }
  if (document.body) badge(); else document.addEventListener('DOMContentLoaded', badge);
})();
