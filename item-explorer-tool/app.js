(function () {
  'use strict';

  const CONFIG = {
    alias: 'TransactionsABCReports',
    numericFields: [],
    maxStoreRows: 10000,   
    listPageSize: 100,     
    maxMarkers: 1000,      
    freshDays: 30,         
    recentDays: 90,        
    idSeparators: ['-', ' ', '.', '/', '_'],
    minNormalizedLength: 4, 
    categoryManager: {
      alias: 'itemdata',
      managerField: 'categoryManager',
      emailField: null,
      upcField: 'itemBarcode',
      abcField: 'abcItemId',
      emailDomain: 'example.com',
      emailFormat: 'flast',
      directory: {
      },
    },
    zipLookupUrl: (zip) => `https://api.zippopotam.us/us/${zip}`,
    cityLookupUrl: (st, city) => `https://api.zippopotam.us/us/${st.toLowerCase()}/${encodeURIComponent(city)}`,
    defaultView: { center: [39.5, -92.5], zoom: 5 },
  };

  const F = {
    upc: 'upc',
    supplier: 'supplierItemNumber',
    abc: 'abcItemId',
    desc: 'itemDescription',
    member: 'memberName',
    storeNum: 'storeNumber',
    storeName: 'storeName',
    lat: 'latitude',
    lng: 'longitude',
    date: 'transactionDate',
  };
  const MODE_FIELD = { upc: F.upc, supplier: F.supplier, abc: F.abc };

  const DEMO = location.protocol === 'file:' || /[?&]demo=1\b/.test(location.search);

  const $ = (id) => document.getElementById(id);
  const DAY = 864e5;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const normId = (s) => String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const uniq = (arr) => Array.from(new Set(arr.filter((v) => v != null && v !== '').map(String)));

  function parseDate(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return new Date(v);
    const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    const d = new Date(v);
    return isNaN(d) ? null : d;
  }
  function today() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function daysAgo(d) { return d ? Math.max(0, Math.round((today() - d) / DAY)) : null; }
  function fmtDate(d) { return d ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—'; }
  function relDays(d) {
    const n = daysAgo(d);
    if (n == null) return 'No sale date';
    if (n === 0) return 'Today';
    if (n === 1) return 'Yesterday';
    if (n < 60) return `${n} days ago`;
    if (n < 730) return `${Math.round(n / 30.4)} months ago`;
    return `${(n / 365).toFixed(1)} years ago`;
  }
  function recency(d) {
    const n = daysAgo(d);
    if (n == null) return 'stale';
    if (n <= CONFIG.freshDays) return 'fresh';
    if (n <= CONFIG.recentDays) return 'recent';
    return 'stale';
  }
  function hasCoords(s) { return Number.isFinite(s.lat) && Number.isFinite(s.lng) && !(s.lat === 0 && s.lng === 0); }
  function miles(a, b) {
    const R = 3958.8, toR = Math.PI / 180;
    const dLat = (b.lat - a.lat) * toR, dLng = (b.lng - a.lng) * toR;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function fmtMiles(m) { return m == null ? '' : m < 10 ? `${m.toFixed(1)} mi` : `${Math.round(m)} mi`; }
  const delay = (ms) => new Promise((r) => setTimeout(r, ms));

  function lit(field, v) {
    const clean = String(v).replace(/['"\\]/g, '');
    return CONFIG.numericFields.includes(field) && /^-?\d+(\.\d+)?$/.test(clean) ? clean : `'${clean}'`;
  }

  async function settle(promises) {
    const res = await Promise.allSettled(promises);
    const ok = res.filter((r) => r.status === 'fulfilled');
    if (!ok.length && res.length) throw res[0].reason;
    return ok.flatMap((r) => r.value);
  }

  const aggVal = (row, f) => (row[f] !== undefined ? row[f] : row[`max(${f})`] !== undefined ? row[`max(${f})`] : row[`max_${f}`]);

  function mergeItems(rows) {
    const map = new Map();
    const str = (v) => (v == null ? '' : String(v).trim());
    rows.forEach((r) => {
      const abc = str(r[F.abc]), sup = str(r[F.supplier]), upc = str(r[F.upc]);
      const by = abc ? { field: F.abc, value: abc } : sup ? { field: F.supplier, value: sup } : upc ? { field: F.upc, value: upc } : null;
      if (!by) return;
      const id = abc || `${by.field}:${by.value}`;
      let it = map.get(id);
      if (!it) { it = { id, abc, by, desc: '', upcs: [], suppliers: [], last: null }; map.set(id, it); }
      if (!it.desc && r[F.desc]) it.desc = String(r[F.desc]);
      it.upcs = uniq(it.upcs.concat(r[F.upc]));
      it.suppliers = uniq(it.suppliers.concat(r[F.supplier]));
      const d = parseDate(aggVal(r, F.date));
      if (d && (!it.last || d > it.last)) it.last = d;
    });
    return Array.from(map.values()).sort((a, b) => (b.last || 0) - (a.last || 0));
  }

  function normStores(rows) {
    const map = new Map();
    rows.forEach((r) => {
      const member = r[F.member] == null ? '' : String(r[F.member]);
      const num = r[F.storeNum] == null ? '' : String(r[F.storeNum]);
      const name = r[F.storeName] == null ? '' : String(r[F.storeName]);
      const key = `${member}|${num}|${num ? '' : name}`;
      const s = { key, member, num, name: name || `Store ${num}`, lat: parseFloat(r[F.lat]), lng: parseFloat(r[F.lng]), last: parseDate(aggVal(r, F.date)) };
      const prev = map.get(key);
      if (!prev) { map.set(key, s); return; }
      if (s.last && (!prev.last || s.last > prev.last)) prev.last = s.last;
      if (!hasCoords(prev) && hasCoords(s)) { prev.lat = s.lat; prev.lng = s.lng; }
    });
    return Array.from(map.values());
  }

  const itemKey = (it) => it.by || { field: F.abc, value: it.id };
  const abcOf = (it) => (it.abc !== undefined ? it.abc : it.id);
  const idLabel = (it) => {
    if (abcOf(it)) return `ABC ${abcOf(it)}`;
    const k = itemKey(it);
    return `${k.field === F.upc ? 'UPC' : 'Supplier #'} ${k.value}`;
  };
  const MODE_OF_FIELD ={ [F.abc]: 'abc', [F.supplier]: 'supplier', [F.upc]: 'upc' };

  function variants(term, field) {
    const out = [term];
    if (field === F.upc) {
      const d = term.replace(/\D/g, '');
      if (d) {
        out.push(d, d.replace(/^0+/, ''));
        if (d.length < 12) out.push(d.padStart(12, '0'));
      }
    }
    if (field === F.supplier) out.push(normId(term));
    return uniq(out.filter(Boolean));
  }

  const queryLog = [];
  function logged(label, promise) {
    const t0 = Date.now();
    const entry = { label, rows: null, error: null, ms: 0 };
    queryLog.push(entry);
    return promise.then((r) => { entry.ms = Date.now() - t0; entry.rows = Array.isArray(r) ? r.length : null; return r; },
      (e) => { entry.ms = Date.now() - t0; entry.error = errText(e); throw e; });
  }
  function errText(e) {
    if (!e) return 'Unknown error';
    const parts = [e.status && `HTTP ${e.status}`, e.message || e.statusText, e.response && String(e.response).slice(0, 300)];
    return parts.filter(Boolean).join(' — ') || String(e);
  }

  const Data = {
    query(params) {
      const qs = Object.keys(params)
        .filter((k) => params[k] !== undefined && params[k] !== '')
        .map((k) => `${k}=${encodeURIComponent(params[k])}`)
        .join('&');
      const label = params.filter ? `filter: ${params.filter}` : `fields: ${params.fields}`;
      return logged(label, domo.get(`/data/v1/${CONFIG.alias}?${qs}`).then((r) => {
        if (!Array.isArray(r)) throw new Error(`Unexpected data API response: ${JSON.stringify(r).slice(0, 300)}`);
        return r;
      }));
    },
    itemRows(filter, limit) {
      const g = [F.abc, F.upc, F.supplier, F.desc];
      return this.query({ fields: g.concat(F.date).join(','), max: F.date, groupby: g.join(','), filter, limit: limit || 200 });
    },
    async findByDesc(term) {
      const words = term.toLowerCase().split(/\s+/).filter(Boolean);
      const key = words.reduce((a, b) => (b.length > a.length ? b : a), '');
      const rows = await settle(uniq([key, key.toUpperCase()]).map((w) => this.itemRows(`${F.desc} contains '${w}'`, 1000)));
      const items = mergeItems(rows).filter((it) => words.every((w) => it.desc.toLowerCase().includes(w)));
      return { items, fuzzy: false };
    },
    storeRows(filter) {
      const g = [F.member, F.storeNum, F.storeName, F.lat, F.lng];
      return this.query({ fields: g.concat(F.date).join(','), max: F.date, groupby: g.join(','), filter, limit: CONFIG.maxStoreRows })
        .then(normStores);
    },
    async findItems(term, mode) {
      const fields = mode === 'any' ? [F.upc, F.supplier, F.abc] : [MODE_FIELD[mode]];
      const exact = [];
      fields.forEach((f) => variants(term, f).forEach((v) => exact.push(`${f} = ${lit(f, v)}`)));
      let rows = await settle(exact.map((fl) => this.itemRows(fl)));
      if (rows.length) return { items: mergeItems(rows), fuzzy: false };
      const cf = fields.filter((f) => !CONFIG.numericFields.includes(f));
      if (mode === 'any') cf.push(F.desc);
      const safe = term.replace(/['"\\]/g, '');
      const queries = cf.map((f) => this.itemRows(`${f} contains '${safe}'`));
      const norm = normId(term);
      if (fields.includes(F.supplier) && norm.length >= CONFIG.minNormalizedLength) queries.push(this.suppliersByNormalized(norm));
      rows = await settle(queries);
      return { items: mergeItems(rows), fuzzy: true };
    },
    sqlUnavailable: false,
    async suppliersByNormalized(norm) {
      if (!this.sqlUnavailable) {
        try { return await this.sqlNormalized(F.supplier, norm); } catch (e) {
          this.sqlUnavailable = true;
          console.warn('Domo SQL API unavailable; using separator variants for supplier search', e);
        }
      }
      const sep = CONFIG.idSeparators[0];
      const filters = [];
      for (let i = 1; i < norm.length && i <= 15; i++) filters.push(`${F.supplier} contains '${norm.slice(0, i)}${sep}${norm.slice(i)}'`);
      return settle(filters.map((fl) => this.itemRows(fl)));
    },
    async sqlNormalized(field, norm) {
      if (!/^[A-Z0-9]+$/.test(norm)) throw new Error('Invalid normalized term');
      let expr = `UPPER(\`${field}\`)`;
      CONFIG.idSeparators.forEach((s) => { expr = `REPLACE(${expr}, '${s}', '')`; });
      const g = [F.abc, F.upc, F.supplier, F.desc].map((f) => `\`${f}\``).join(', ');
      const sql = `SELECT ${g}, MAX(\`${F.date}\`) AS \`${F.date}\` FROM ${CONFIG.alias} WHERE ${expr} LIKE '%${norm}%' GROUP BY ${g} LIMIT 200`;
      const r = await logged(`SQL: supplier without separators contains '${norm}'`,
        domo.post(`/sql/v1/${CONFIG.alias}`, sql, { contentType: 'text/plain' }));
      return sqlRows(r);
    },
    storesForItem(item) {
      const by = itemKey(item);
      return this.storeRows(`${by.field} = ${lit(by.field, by.value)}`);
    },
    _all: null,
    allStores() {
      if (!this._all) this._all = this.storeRows('').catch((e) => { this._all = null; throw e; });
      return this._all;
    },
    lastDate() {
      return this.query({ fields: F.date, max: F.date }).then((r) => (r[0] ? parseDate(aggVal(r[0], F.date)) : null));
    },
  };

  const CM = CONFIG.categoryManager;
  const normKey = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const str = (v) => (v == null ? '' : String(v).trim());

  function sqlRows(r) {
    if (Array.isArray(r)) return r;
    if (r && Array.isArray(r.columns) && Array.isArray(r.rows)) {
      const names = r.columns.map((col) => (col && typeof col === 'object' ? col.name || col.alias || col.columnName : col));
      return r.rows.map((row) => Object.fromEntries(names.map((n, i) => [n, row[i]])));
    }
    throw new Error(`Unexpected SQL API response: ${JSON.stringify(r).slice(0, 200)}`);
  }

  const ItemData = {
    get(params) {
      const qs = Object.keys(params).filter((k) => params[k] !== undefined && params[k] !== '')
        .map((k) => `${k}=${encodeURIComponent(params[k])}`).join('&');
      return domo.get(`/data/v1/${CM.alias}?${qs}`).then((r) => {
        if (!Array.isArray(r)) throw new Error(`Unexpected itemdata response: ${JSON.stringify(r).slice(0, 200)}`);
        return r;
      });
    },
    _cols: null,
    columns() {
      if (this._cols) return this._cols;
      this._cols = this.get({ limit: 1 }).then((rows) => {
        if (!rows[0]) throw new Error('itemdata returned no rows');
        const keys = Object.keys(rows[0]);
        const pick = (configured, test) => {
          if (configured) {
            const hit = keys.find((k) => normKey(k) === normKey(configured));
            if (!hit) throw new Error(`Column "${configured}" not found in itemdata. Columns: ${keys.join(', ')}`);
            return hit;
          }
          return keys.find((k) => test(normKey(k))) || null;
        };
        const isPerson = (k) => k.includes('manager') || k.includes('director');
        return {
          manager: pick(CM.managerField, (k) => k === 'categorymanager' || (k.includes('category') && isPerson(k) && !k.includes('email'))),
          email: pick(CM.emailField, (k) => k.includes('email') && (isPerson(k) || k.includes('category'))),
          upc: pick(CM.upcField, (k) => k === 'upc' || k === 'upccode' || k === 'itemupc' || k === 'upcnumber'),
          abc: pick(CM.abcField, (k) => k.includes('abc') && (k.includes('item') || k.includes('id') || k.includes('number'))),
          numeric: Object.fromEntries(keys.map((k) => [k, typeof rows[0][k] === 'number'])),
        };
      }).catch((e) => {
        this._cols = null;
        throw new Error(`Reading itemdata failed: ${errText(e)}`);
      });
      return this._cols;
    },
    async managersFor(item) {
      const c = await this.columns();
      if (!c.manager && !c.email) throw new Error('No Category Manager column found in itemdata');
      const cols = uniq([c.manager, c.email, c.upc, c.abc].filter(Boolean));
      const literal = (col, v) => {
        if (!c.numeric[col]) return `'${String(v).replace(/['"\\`]/g, '')}'`;
        const d = String(v).replace(/\D/g, '').replace(/^0+(?=\d)/, '');
        return d ? d : null;
      };
      const plain = (name) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(name);
      const bt = (name) => `\`${name.replace(/`/g, '')}\``;
      const byCol = async (col, values) => {
        const lits = uniq(values.map((v) => literal(col, v)).filter(Boolean));
        if (!lits.length) return [];
        try {
          if (cols.every(plain)) {
            return await settle(lits.map((lv) => this.get({ fields: cols.join(','), filter: `${col} = ${lv}`, limit: 25 })));
          }
          const sql = `SELECT ${cols.map(bt).join(', ')} FROM ${CM.alias} WHERE ${bt(col)} IN (${lits.join(', ')}) LIMIT 25`;
          return sqlRows(await domo.post(`/sql/v1/${CM.alias}`, sql, { contentType: 'text/plain' }));
        } catch (e) {
          throw new Error(`Looking up by "${col}" failed: ${errText(e)}`);
        }
      };
      let rows = [], matchedBy = null;
      if (c.upc && item.upcs && item.upcs.length) {
        const codes = item.upcs.flatMap((u) => {
          const d = String(u).replace(/\D/g, '').replace(/^0+/, '');
          return variants(u, F.upc).concat(d ? [d.padStart(13, '0'), d.padStart(14, '0')] : []);
        });
        rows = await byCol(c.upc, codes);
        if (rows.length) matchedBy = 'UPC';
      }
      if (!rows.length && c.abc && abcOf(item)) {
        rows = await byCol(c.abc, [abcOf(item)]);
        if (rows.length) matchedBy = 'ABC item ID';
      }
      const seen = new Map();
      rows.forEach((r) => {
        const name = c.manager ? str(r[c.manager]) : '';
        const email = c.email ? str(r[c.email]) : '';
        const key = (name || email).toLowerCase();
        if (key && !seen.has(key)) seen.set(key, { name: name || email, ...resolveEmail(name, email) });
      });
      return { managers: Array.from(seen.values()), matchedBy };
    },
  };

  function nameParts(name) {
    let n = name.trim();
    if (n.includes(',')) { const [last, first] = n.split(',', 2); n = `${first} ${last}`; }
    const words = n.split(/\s+/).map((w) => w.toLowerCase().replace(/[^a-z]/g, ''))
      .filter((w) => w && !['jr', 'sr', 'ii', 'iii', 'iv'].includes(w));
    return words.length ? { first: words[0], last: words.length > 1 ? words[words.length - 1] : '' } : null;
  }
  function resolveEmail(name, email) {
    if (email.includes('@')) return { email, guessed: false };
    if (name.includes('@')) return { email: name, guessed: false };
    const dir = Object.keys(CM.directory || {}).find((k) => k.toLowerCase() === name.toLowerCase());
    if (dir) return { email: CM.directory[dir], guessed: false };
    const p = nameParts(name);
    if (!p || !p.last || !CM.emailDomain) return { email: null, guessed: false };
    const local = { flast: p.first[0] + p.last, 'first.last': `${p.first}.${p.last}`, firstlast: p.first + p.last, firstl: p.first + p.last[0] }[CM.emailFormat];
    return local ? { email: `${local}@${CM.emailDomain}`, guessed: true } : { email: null, guessed: false };
  }
  function firstName(m) {
    const p = nameParts(m.name || '');
    return p ? p.first.charAt(0).toUpperCase() + p.first.slice(1) : '';
  }
  function initials(name) {
    const p = nameParts(name || '');
    return p ? (p.first[0] + (p.last ? p.last[0] : '')).toUpperCase() : '?';
  }
  function teamsMessage(m, store) {
    const it = S.item;
    const ids = [abcOf(it) && `ABC ${abcOf(it)}`, it.upcs && it.upcs[0] && `UPC ${it.upcs[0]}`, !abcOf(it) && it.suppliers && it.suppliers[0] && `Supplier # ${it.suppliers[0]}`].filter(Boolean).join(', ');
    const where = S.caller && S.caller.kind !== 'point' ? ` The caller is in ${S.caller.label}.` : '';
    const at = store ? ` Store that has sold it: ${store.name}${store.num ? ` (Store #${store.num})` : ''}.` : '';
    return `Hi ${firstName(m) || 'there'}, I have a caller asking about ${it.desc || 'an item'}${ids ? ` (${ids})` : ''}.${where}${at} Can you help?`;
  }

  if (DEMO) {
    let seed = 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    const cities = [['Indianapolis', 39.77, -86.16], ['Columbus', 39.96, -83.0], ['Chicago', 41.88, -87.63], ['St. Louis', 38.63, -90.2],
      ['Louisville', 38.25, -85.76], ['Des Moines', 41.59, -93.62], ['Grand Rapids', 42.96, -85.67], ['Nashville', 36.16, -86.78],
      ['Madison', 43.07, -89.4], ['Kansas City', 39.1, -94.58], ['Fort Wayne', 41.08, -85.14], ['Peoria', 40.69, -89.59], ['Lafayette', 40.42, -86.88]];
    const members = ['Sample Farm & Home', 'Example Hardware Co-op', 'Test Ag Supply', 'Placeholder Outdoor'];
    const stores = [];
    let n = 101;
    cities.forEach(([c, lat, lng]) => {
      const k = 2 + Math.floor(rnd() * 3);
      for (let i = 0; i < k; i++) {
        const m = members[Math.floor(rnd() * members.length)];
        const num = String(n++);
        stores.push({ key: `${m}|${num}|`, member: m, num, name: `${m} - ${c}${i ? ' ' + (i + 1) : ''}`, lat: lat + (rnd() - 0.5) * 0.5, lng: lng + (rnd() - 0.5) * 0.6, last: null });
      }
    });
    const items = [
      { id: '100245', desc: 'GARDEN HOSE 5/8IN X 50FT (DEMO)', upcs: ['012345678905'], suppliers: ['GH-5850'] },
      { id: '204518', desc: 'POULTRY WATERER 3 GAL (DEMO)', upcs: ['098765432109'], suppliers: ['PW-300'] },
      { id: '318872', desc: 'WORK GLOVE LEATHER LARGE (DEMO)', upcs: ['011122233344'], suppliers: ['WG-L-01'] },
      { id: '318873', desc: 'WORK GLOVE LEATHER XL (DEMO)', upcs: ['011122233351'], suppliers: ['WG-XL-01'] },
      { id: '402210', desc: 'FENCE INSULATOR T-POST 25PK (DEMO)', upcs: ['033344455566'], suppliers: ['35-2100-T24'] },
      { id: 'supplierItemNumber:35-7735-BL', abc: '', by: { field: 'supplierItemNumber', value: '35-7735-BL' }, desc: 'LEATHER HALTER BROWN (DEMO)', upcs: [], suppliers: ['35-7735-BL'] },
    ];
    const tx = {};
    items.forEach((it) => {
      tx[it.id] = stores.filter(() => rnd() < 0.55).map((s) => ({ ...s, last: new Date(today() - Math.floor(rnd() * rnd() * 300) * DAY) }));
      it.last = tx[it.id].reduce((m, s) => (s.last > m ? s.last : m), null);
    });
    stores.forEach((s) => {
      s.last = Object.values(tx).flat().filter((t) => t.key === s.key).reduce((m, t) => (!m || t.last > m ? t.last : m), null);
    });
    Object.assign(Data, {
      async findItems(term, mode) {
        await delay(250);
        const t = term.toLowerCase();
        const get = (it) => (mode === 'upc' ? it.upcs : mode === 'supplier' ? it.suppliers : mode === 'abc' ? [abcOf(it)] : [...it.upcs, ...it.suppliers, abcOf(it)]).filter(Boolean);
        const n = normId(term);
        let hits = items.filter((it) => get(it).some((v) => v.toLowerCase() === t || v.replace(/^0+/, '') === t.replace(/^0+/, ''))
          || ((mode === 'any' || mode === 'supplier') && it.suppliers.some((v) => normId(v) === n)));
        if (hits.length) return { items: hits.map((i) => ({ ...i })), fuzzy: false };
        hits = items.filter((it) => get(it).some((v) => v.toLowerCase().includes(t)) || (mode === 'any' && it.desc.toLowerCase().includes(t))
          || ((mode === 'any' || mode === 'supplier') && n.length >= CONFIG.minNormalizedLength && it.suppliers.some((v) => normId(v).includes(n))));
        return { items: hits.map((i) => ({ ...i })), fuzzy: true };
      },
      async findByDesc(term) {
        await delay(250);
        const words = term.toLowerCase().split(/\s+/).filter(Boolean);
        return { items: items.filter((it) => words.every((w) => it.desc.toLowerCase().includes(w))).map((i) => ({ ...i })), fuzzy: false };
      },
      async storesForItem(item) { await delay(300); return (tx[item.id] || []).map((s) => ({ ...s })); },
      async allStores() { await delay(300); return stores.map((s) => ({ ...s })); },
      async lastDate() { return today(); },
    });
    const demoManagers = { '100245': 'Avery Sample', '204518': 'Jordan Placeholder', '318872': 'Riley Example', '318873': 'Riley Example', '402210': 'Avery Sample' };
    ItemData.managersFor = async (item) => {
      await delay(350);
      const name = demoManagers[abcOf(item)];
      if (!name) return { managers: [], matchedBy: null };
      const p = nameParts(name);
      return { managers: [{ name, email: `${p.first[0]}${p.last}@example.com`, guessed: true }], matchedBy: 'UPC' };
    };
  }

  const STATES = {
    AL: ['Alabama', 32.8, -86.8, 7], AK: ['Alaska', 61.4, -150.0, 4], AZ: ['Arizona', 34.3, -111.7, 6], AR: ['Arkansas', 34.9, -92.4, 7],
    CA: ['California', 37.2, -119.5, 5], CO: ['Colorado', 39.0, -105.5, 6], CT: ['Connecticut', 41.6, -72.7, 8], DE: ['Delaware', 39.0, -75.5, 8],
    DC: ['District of Columbia', 38.9, -77.03, 11], FL: ['Florida', 28.6, -82.4, 6], GA: ['Georgia', 32.7, -83.4, 7], HI: ['Hawaii', 20.8, -156.3, 7],
    ID: ['Idaho', 44.4, -114.6, 6], IL: ['Illinois', 40.0, -89.2, 6], IN: ['Indiana', 39.9, -86.3, 7], IA: ['Iowa', 42.1, -93.5, 7],
    KS: ['Kansas', 38.5, -98.4, 7], KY: ['Kentucky', 37.5, -85.3, 7], LA: ['Louisiana', 31.1, -92.0, 7], ME: ['Maine', 45.4, -69.2, 6],
    MD: ['Maryland', 39.0, -76.8, 8], MA: ['Massachusetts', 42.3, -71.8, 8], MI: ['Michigan', 44.3, -85.4, 6], MN: ['Minnesota', 46.3, -94.3, 6],
    MS: ['Mississippi', 32.7, -89.7, 7], MO: ['Missouri', 38.4, -92.5, 7], MT: ['Montana', 47.0, -109.6, 6], NE: ['Nebraska', 41.5, -99.8, 6],
    NV: ['Nevada', 39.3, -116.6, 6], NH: ['New Hampshire', 43.7, -71.6, 7], NJ: ['New Jersey', 40.2, -74.7, 8], NM: ['New Mexico', 34.4, -106.1, 6],
    NY: ['New York', 42.9, -75.5, 6], NC: ['North Carolina', 35.6, -79.4, 7], ND: ['North Dakota', 47.5, -100.5, 7], OH: ['Ohio', 40.3, -82.8, 7],
    OK: ['Oklahoma', 35.6, -97.5, 7], OR: ['Oregon', 43.9, -120.6, 6], PA: ['Pennsylvania', 40.9, -77.8, 7], RI: ['Rhode Island', 41.7, -71.5, 9],
    SC: ['South Carolina', 33.9, -80.9, 7], SD: ['South Dakota', 44.4, -100.2, 7], TN: ['Tennessee', 35.9, -86.4, 7], TX: ['Texas', 31.5, -99.3, 5],
    UT: ['Utah', 39.3, -111.7, 6], VT: ['Vermont', 44.1, -72.7, 7], VA: ['Virginia', 37.5, -78.9, 7], WA: ['Washington', 47.4, -120.5, 6],
    WV: ['West Virginia', 38.6, -80.6, 7], WI: ['Wisconsin', 44.6, -89.9, 6], WY: ['Wyoming', 43.0, -107.6, 6],
  };
  function findState(t) {
    const u = t.trim().toUpperCase().replace(/\./g, '');
    if (STATES[u]) return u;
    return Object.keys(STATES).find((k) => STATES[k][0].toUpperCase() === u) || null;
  }
  const geoCache = new Map();

  async function lookup(url, what) {
    if (geoCache.has(url)) return geoCache.get(url);
    let res;
    try { res = await fetch(url); } catch (e) {
      throw new Error('Location lookup is unreachable. Enter just the state, or right-click the map to set the caller location.');
    }
    if (res.status === 404) throw new Error(`${what} was not found.`);
    if (!res.ok) throw new Error(`Location lookup failed (HTTP ${res.status}). Try just the state instead.`);
    const j = await res.json();
    if (!j.places || !j.places.length) throw new Error(`${what} was not found.`);
    geoCache.set(url, j);
    return j;
  }

  async function resolveLocation({ city, state, zip }) {
    city = city.trim().replace(/\s+/g, ' ');
    state = state.trim();
    zip = zip.trim();
    let m;
    if (zip) {
      if (!(m = zip.match(/^(\d{5})(?:-?\d{4})?$/))) throw new Error('ZIP code must be 5 digits (e.g. 76107).');
      const z = m[1];
      const p = (await lookup(CONFIG.zipLookupUrl(z), `ZIP ${z}`)).places[0];
      const name = p['place name'], st = p['state abbreviation'];
      return { lat: +p.latitude, lng: +p.longitude, kind: 'zip', zoom: 10, city: name, state: st, zip: z, label: `${name}, ${st} ${z}`, origin: z };
    }
    if ((m = city.match(/^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/))) {
      const lat = +m[1], lng = +m[2];
      return { lat, lng, kind: 'point', zoom: 11, label: `Map point ${lat.toFixed(4)}, ${lng.toFixed(4)}`, origin: `${lat},${lng}` };
    }
    const st = state ? findState(state) : null;
    if (state && !st) throw new Error(`"${state}" is not a US state. Use the 2-letter code (e.g. TX) or full name.`);
    if (city && !st) throw new Error('Add the state for that city (e.g. Fort Worth, TX), or enter a ZIP code.');
    if (city) {
      const j = await lookup(CONFIG.cityLookupUrl(st, city), `${city}, ${st}`);
      const lat = j.places.reduce((a, p) => a + +p.latitude, 0) / j.places.length;
      const lng = j.places.reduce((a, p) => a + +p.longitude, 0) / j.places.length;
      const name = j['place name'] || city;
      return { lat, lng, kind: 'city', zoom: 11, city: name, state: st, label: `${name}, ${st}`, origin: `${name}, ${st}` };
    }
    if (st) {
      const [name, lat, lng, zoom] = STATES[st];
      return { lat, lng, kind: 'state', zoom, state: st, label: name, origin: name };
    }
    throw new Error('Enter the caller\'s city and state, or a ZIP code.');
  }

  const S = {
    mode: 'any',
    view: 'home',           
    loadingMsg: '',
    items: [], fuzzy: false, term: '',
    searchKind: 'number',   
    item: null,             
    stores: [],
    visible: [],
    caller: null,
    filters: { radius: 0, recency: 'all', member: '' },
    selected: null,         
    limit: CONFIG.listPageSize,
    error: null,
    seq: 0,                 
    listScroll: 0,
    cm: null,               
  };

  const el = { content: $('content'), desc: $('descInput'), item: $('itemInput'),
    city: $('cityInput'), state: $('stateInput'), zip: $('zipInput'), locField: $('locField'), toast: $('toast'), asOf: $('dataAsOf') };

  const map = L.map('map', { zoomControl: false, worldCopyJump: true }).setView(CONFIG.defaultView.center, CONFIG.defaultView.zoom);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  const ESRI_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
  const ESRI_ATTR = 'Tiles &copy; Esri &mdash; Sources: Esri, HERE, Garmin, USGS, NGA, EPA, USDA, NPS';
  const IMAGERY_ATTR = 'Imagery &copy; Esri, Maxar, Earthstar Geographics, and the GIS User Community';
  const esriTiles = (svc, attribution) =>
    L.tileLayer(`${ESRI_URL}${svc}/MapServer/tile/{z}/{y}/{x}`, { maxZoom: 19, attribution: attribution || ESRI_ATTR });
  const BASEMAPS = [
    { name: 'Detailed', icon: 'map-detailed.png', layers: () => [esriTiles('World_Topo_Map')] },
    { name: 'Streets', icon: 'map-streets.png', layers: () => [esriTiles('World_Street_Map')] },
    { name: 'Satellite', icon: 'map-satellite.png', layers: () => [esriTiles('World_Imagery', IMAGERY_ATTR), esriTiles('Reference/World_Transportation'), esriTiles('Reference/World_Boundaries_and_Places')] },
  ];
  const BKEY = 'itemExplorer.basemap';
  const basemaps = BASEMAPS.map((b) => ({ name: b.name, icon: b.icon, group: L.layerGroup(b.layers()), errors: 0 }));
  const tried = new Set();
  basemaps.forEach((b) => {
    const main = b.group.getLayers()[0];
    main.on('tileload', () => { b.errors = 0; }).on('tileerror', () => {
      if (++b.errors < 6 || !map.hasLayer(b.group)) return;
      tried.add(b.name);
      const next = basemaps.find((x) => !tried.has(x.name));
      if (!next) return;
      console.warn(`Basemap "${b.name}" failing, switching to "${next.name}"`);
      map.removeLayer(b.group);
      next.group.addTo(map);
    });
  });
  let startName = 'Detailed';
  try { startName = localStorage.getItem(BKEY) || startName; } catch (e) {  }
  (basemaps.find((b) => b.name === startName) || basemaps[0]).group.addTo(map);
  const switcherLabel = (b) => `<img class="bm-icon" src="${b.icon}" alt="" title="${b.name} map" width="40" height="40"><span class="sr-only">${b.name} map</span>`;
  L.control.layers(Object.fromEntries(basemaps.map((b) => [switcherLabel(b), b.group])), null, { position: 'topright', collapsed: false }).addTo(map);
  map.on('baselayerchange', (e) => {
    tried.clear();
    const b = basemaps.find((x) => x.group === e.layer);
    try { if (b) localStorage.setItem(BKEY, b.name); } catch (err) {  }
  });
  const storeLayer = L.layerGroup().addTo(map);
  const markers = new Map();
  let callerMarker = null;
  let hotKey = null;

  function pinIcon(cls, label) {
    return L.divIcon({ className: 'pin-icon', html: `<div class="pin ${cls}"><span>${label}</span></div>`, iconSize: [28, 28], iconAnchor: [14, 34], tooltipAnchor: [0, -30] });
  }

  function drawMarkers() {
    storeLayer.clearLayers();
    markers.clear();
    S.visible.filter(hasCoords).slice(0, CONFIG.maxMarkers).forEach((s) => {
      const m = L.marker([s.lat, s.lng], { icon: pinIcon(recency(s.last) + (s.key === S.selected ? ' sel' : ''), s.rank <= 99 ? s.rank : ''), keyboard: false, riseOnHover: true })
        .bindTooltip(`${esc(s.name)}${s.dist != null ? ' · ' + fmtMiles(s.dist) : ''}`, { direction: 'top' })
        .on('click', () => openStore(s.key))
        .on('mouseover', () => setHot(s.key, true))
        .on('mouseout', () => setHot(null, true));
      if (s.key === S.selected) m.setZIndexOffset(1000);
      m.addTo(storeLayer);
      markers.set(s.key, m);
    });
  }

  function setHot(key, fromMap) {
    if (hotKey && markers.has(hotKey)) {
      const p = markers.get(hotKey).getElement();
      if (p) p.querySelector('.pin').classList.remove('hot');
    }
    el.content.querySelectorAll('.row.hot').forEach((r) => r.classList.remove('hot'));
    hotKey = key;
    if (!key) return;
    const mk = markers.get(key);
    if (mk && mk.getElement()) { mk.getElement().querySelector('.pin').classList.add('hot'); mk.setZIndexOffset(900); }
    if (fromMap) {
      const row = el.content.querySelector(`.row[data-key="${cssEsc(key)}"]`);
      if (row) row.classList.add('hot');
    }
  }
  const cssEsc = (s) => (window.CSS && CSS.escape ? CSS.escape(s) : s.replace(/"/g, '\\"'));

  function drawCaller() {
    if (callerMarker) { map.removeLayer(callerMarker); callerMarker = null; }
    if (!S.caller) return;
    callerMarker = L.marker([S.caller.lat, S.caller.lng], {
      icon: L.divIcon({ className: 'me-icon', html: '<div class="me"></div>', iconSize: [26, 26], iconAnchor: [13, 13] }),
      zIndexOffset: 2000, keyboard: false,
    }).bindTooltip(`Caller: ${esc(S.caller.label)}`, { direction: 'top', offset: [0, -12] }).addTo(map);
  }

  function fitMap() {
    const pts = S.visible.filter(hasCoords);
    if (S.caller) {
      const near = pts.slice(0, 8).map((p) => [p.lat, p.lng]);
      if (!near.length) { map.setView([S.caller.lat, S.caller.lng], S.caller.zoom || 9); return; }
      near.push([S.caller.lat, S.caller.lng]);
      map.fitBounds(L.latLngBounds(near).pad(0.15), { maxZoom: 13 });
    } else if (pts.length) {
      map.fitBounds(L.latLngBounds(pts.map((p) => [p.lat, p.lng])).pad(0.1), { maxZoom: 12 });
    }
  }

  map.on('contextmenu', (e) => {
    const { lat, lng } = e.latlng;
    el.city.value = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    el.state.value = ''; el.zip.value = '';
    syncClear();
    setCaller({ lat, lng, kind: 'point', zoom: map.getZoom(), label: `Map point ${lat.toFixed(4)}, ${lng.toFixed(4)}`, origin: `${lat},${lng}` }, false);
    toast('Caller location set from map');
  });

  function computeVisible() {
    const f = S.filters;
    let list = S.stores.map((s) => ({ ...s, dist: S.caller && hasCoords(s) ? miles(S.caller, s) : null }));
    if (f.member) list = list.filter((s) => s.member === f.member);
    if (f.recency !== 'all') { const d = +f.recency; list = list.filter((s) => s.last && daysAgo(s.last) <= d); }
    if (S.caller && f.radius) list = list.filter((s) => s.dist != null && s.dist <= f.radius);
    if (S.caller) list.sort((a, b) => (a.dist == null) - (b.dist == null) || a.dist - b.dist || (b.last || 0) - (a.last || 0));
    else list.sort((a, b) => (b.last || 0) - (a.last || 0) || a.name.localeCompare(b.name));
    list.forEach((s, i) => { s.rank = i + 1; });
    S.visible = list;
  }

  function memberCounts() {
    const c = new Map();
    S.stores.forEach((s) => c.set(s.member, (c.get(s.member) || 0) + 1));
    return Array.from(c.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }

  const ICON = {
    pin: '<svg viewBox="0 0 24 24"><path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>',
    info: '<svg viewBox="0 0 24 24"><path d="M11 7h2v2h-2zm0 4h2v6h-2zm1-9a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16z"/></svg>',
    copy: '<svg viewBox="0 0 24 24"><path d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z"/></svg>',
    cal: '<svg viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V9h14v11z"/></svg>',
    store: '<svg viewBox="0 0 24 24"><path d="M20 4H4v2h16V4zm1 10v-2l-1-5H4l-1 5v2h1v6h10v-6h4v6h2v-6h1zm-9 4H6v-4h6v4z"/></svg>',
    tag: '<svg viewBox="0 0 24 24"><path d="M21.4 11.6l-9-9A2 2 0 0 0 11 2H4a2 2 0 0 0-2 2v7c0 .6.2 1.1.6 1.4l9 9a2 2 0 0 0 2.8 0l7-7a2 2 0 0 0 0-2.8zM5.5 7A1.5 1.5 0 1 1 7 5.5 1.5 1.5 0 0 1 5.5 7z"/></svg>',
  };

  function render() {
    const v = S.view;
    let html = '';
    if (v === 'home') html = viewHome();
    else if (v === 'loading') html = `<div class="loading-msg">${esc(S.loadingMsg)}</div><div class="skeleton"><div></div><div></div><div></div><div></div></div>`;
    else if (v === 'items') html = viewItems();
    else if (v === 'noitems') html = (S.searchKind === 'desc'
      ? `<div class="state"><h3>No item descriptions match “${esc(S.term)}”</h3>Try fewer or shorter words (e.g. “hose” instead of “garden hoses”), or search by item number.</div>`
      : `<div class="state"><h3>No items match “${esc(S.term)}”</h3>Check the number with the caller, or switch the search type above (UPC, Supplier #, ABC #).</div>`)
      + viewQueryLog();
    else if (v === 'stores') html = viewStores();
    else if (v === 'detail') html = viewDetail();
    else if (v === 'error') html = `<div class="state error"><h3>${esc(S.error.title)}</h3>${esc(S.error.hint || 'Please try again.')}<pre>${esc(S.error.detail)}</pre></div>`;
    el.content.innerHTML = html;
  }

  function viewQueryLog() {
    if (!queryLog.length) return '';
    const failed = queryLog.filter((q) => q.error).length;
    return `<details class="qlog"${failed ? ' open' : ''}>
        <summary>Search details: ${queryLog.length} quer${queryLog.length === 1 ? 'y' : 'ies'}${failed ? `, <b>${failed} failed</b>` : ''}</summary>
        <ul>${queryLog.map((q) => `<li class="${q.error ? 'bad' : ''}"><code>${esc(q.label)}</code>
          <span>${q.error ? `Error: ${esc(q.error)}` : q.rows == null ? 'response received' : `${q.rows} rows`} · ${q.ms} ms</span></li>`).join('')}</ul>
      </details>`;
  }

  function viewHome() {
    const rec = getRecents();
    return `<div class="empty">
        <h2>Who carries it, and where?</h2>
        <ol class="steps">
          <li>Type the <b>item number</b> the caller gives you (UPC, Supplier Part #, or ABC #) and press <b>Enter</b>.</li>
          <li>Type the <b>caller's ZIP code</b> or state and press <b>Enter</b>.</li>
          <li>Stores that sold the item are listed <b>nearest first</b>. Click one for store details.</li>
        </ol>
      </div>
      ${rec.length ? `<div class="section-title">Recent items</div><div class="recent-list">${rec.map((r) =>
        `<button class="recent-chip" data-nav data-act="recent" data-id="${esc(r.id)}" title="${esc(r.desc)}">${esc(r.desc || itemKey(r).value)}<small>${esc(idLabel(r))}</small></button>`).join('')}</div>` : ''}`;
  }

  function viewItems() {
    return `<div class="section-title"><span>${S.items.length} items match “${esc(S.term)}”</span>${S.searchKind === 'desc' ? '<span class="note">description match</span>' : S.fuzzy ? '<span class="note">partial matches</span>' : ''}</div>
      <ul class="list">${S.items.map((it) => `<li><button class="row" data-nav data-act="pick-item" data-id="${esc(it.id)}">
        <div class="body">
          <div class="name">${esc(it.desc || '(no description)')}</div>
          <div class="sub"><span class="code">${abcOf(it) ? `ABC ${esc(abcOf(it))}` : 'No ABC #'}</span>${it.upcs.length ? ` · UPC <span class="code">${esc(it.upcs.join(', '))}</span>` : ''}</div>
          <div class="sub">${it.suppliers.length ? `Supplier # <span class="code">${esc(it.suppliers.join(', '))}</span>` : ''}</div>
          <div class="meta"><span class="pill ${recency(it.last)}">Last sold ${esc(relDays(it.last).toLowerCase())}</span></div>
        </div></button></li>`).join('')}</ul>`;
  }

  function callerLine() {
    const c = S.caller;
    if (!c) return `<div class="caller-line muted">${ICON.info}<span>Enter the caller's city, state and ZIP above to rank stores by distance.</span></div>`;
    if (c.kind === 'state') return `<div class="caller-line warn">${ICON.pin}<span>Ranked from the <b>center of ${esc(c.label)}</b> (approximate). Ask for the city or ZIP code for better accuracy.</span></div>`;
    if (c.kind === 'city') return `<div class="caller-line">${ICON.pin}<span>Nearest to caller in <b>${esc(c.label)}</b> (city center)</span></div>`;
    return `<div class="caller-line">${ICON.pin}<span>Nearest to caller in <b>${esc(c.label)}</b></span></div>`;
  }

  function viewStores() {
    const list = S.visible;
    const shown = list.slice(0, S.limit);
    const members = memberCounts();
    const f = S.filters;
    const it = S.item;
    const fresh = S.stores.filter((s) => recency(s.last) === 'fresh').length;
    const nearest = S.caller ? list.find((s) => s.dist != null) : null;

    const header = it
      ? `<div class="item-card">
          <button class="close" data-act="clear-item" title="Clear item" aria-label="Clear item">&times;</button>
          <h2>${esc(it.desc || '(no description)')}</h2>
          <div class="ids">
            ${abcOf(it) ? `<span class="id-chip"><small>ABC</small><span class="code">${esc(abcOf(it))}</span></span>` : ''}
            ${it.upcs.length ? `<span class="id-chip"><small>UPC</small><span class="code">${esc(it.upcs.join(', '))}</span></span>` : ''}
            ${it.suppliers.length ? `<span class="id-chip"><small>Supplier</small><span class="code">${esc(it.suppliers.join(', '))}</span></span>` : ''}
          </div>
          <div class="last-sold">Last sold <b>${fmtDate(it.last)}</b> <span>(${esc(relDays(it.last).toLowerCase())}, any member)</span></div>
          ${viewManagers()}
        </div>`
      : `<div class="item-card"><h2>All member stores</h2><div class="kv"><span style="color:var(--muted)">No item selected — showing every member store. Search an item above to see only stores that sell it.</span></div></div>`;

    const stats = `<div class="summary">
        <div class="stat"><b>${S.stores.length}</b><span>${it ? 'stores sell it' : 'stores'}</span></div>
        <div class="stat"><b>${members.length}</b><span>members</span></div>
        ${it ? `<div class="stat"><b>${fresh}</b><span>sold ≤ ${CONFIG.freshDays}d</span></div>` : ''}
        ${nearest ? `<div class="stat"><b>${fmtMiles(nearest.dist)}</b><span>nearest store</span></div>` : ''}
      </div>`;

    const filters = `<div class="filters">
        <select data-act="radius" aria-label="Distance" ${S.caller ? '' : 'disabled title="Enter a caller ZIP first"'}>
          ${[[0, 'Any distance'], [25, 'Within 25 mi'], [50, 'Within 50 mi'], [100, 'Within 100 mi'], [250, 'Within 250 mi']]
            .map(([v, l]) => `<option value="${v}" ${f.radius === v ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
        <div class="seg" role="group" aria-label="Last sold">
          ${[['all', 'Any time'], ['90', `Sold ≤ ${CONFIG.recentDays}d`], ['30', `≤ ${CONFIG.freshDays}d`]]
            .map(([v, l]) => `<button data-act="recency" data-v="${v}" class="${f.recency === v ? 'active' : ''}">${l}</button>`).join('')}
        </div>
      </div>
      ${members.length > 1 ? `<div class="member-chips" aria-label="Filter by member">
        <button data-act="member" data-m="" class="${f.member ? '' : 'active'}">All members</button>
        ${members.map(([m, c]) => `<button data-act="member" data-m="${esc(m)}" class="${f.member === m ? 'active' : ''}">${esc(m || '(unknown)')}<small>${c}</small></button>`).join('')}
      </div>` : ''}`;

    const rows = shown.map((s) => {
      const r = recency(s.last);
      return `<li><button class="row" data-nav data-act="store" data-key="${esc(s.key)}">
          <span class="rank ${r}">${s.rank}</span>
          <div class="body">
            <div class="name">${esc(s.name)}</div>
            <div class="sub has-num">${s.num ? `<span class="store-num">Store #${esc(s.num)}</span>` : ''}<span>${esc(s.member)}</span></div>
            <div class="meta"><span class="pill ${r}">${s.last ? `Sold ${esc(relDays(s.last).toLowerCase())}` : 'No sale date'}</span>${hasCoords(s) ? '' : '<span class="pill plain">No map location</span>'}</div>
          </div>
          ${s.dist != null ? `<div class="dist">${fmtMiles(s.dist)}</div>` : ''}
        </button></li>`;
    }).join('');

    const empty = !list.length
      ? `<div class="state"><h3>${S.stores.length ? 'No stores match these filters' : it ? 'No member stores have sold this item' : 'No stores found'}</h3>${S.stores.length ? 'Try a wider distance or “Any time”.' : ''}</div>`
      : '';

    return `${header}${callerLine()}${stats}${filters}
      <div class="section-title"><span>${S.caller ? 'Nearest first' : 'Most recent sale first'}</span><span class="note">${list.length} shown${list.length !== S.stores.length ? ` of ${S.stores.length}` : ''}</span></div>
      ${empty}<ul class="list">${rows}</ul>
      ${list.length > S.limit ? `<button class="more-btn" data-act="more">Show ${Math.min(CONFIG.listPageSize, list.length - S.limit)} more</button>` : ''}`;
  }

  function viewManagers() {
    const c = S.cm;
    if (!S.item || !c || c.id !== S.item.id) return '<div id="cmSlot"></div>';
    let inner;
    if (c.status === 'loading') {
      inner = '<div class="cm-row muted"><span class="cm-avatar skel"></span><span>Finding category manager…</span></div>';
    } else if (c.status === 'error') {
      inner = `<div class="cm-row muted">${ICON.info}<span>Category manager lookup unavailable
        <small class="cm-error">${esc(c.error)}</small></span></div>`;
    } else if (!c.managers.length) {
      inner = `<div class="cm-row muted">${ICON.info}<span>No category manager on file for this item</span></div>`;
    } else {
      inner = c.managers.map((m, i) => `<div class="cm-person"><div class="cm-row">
          <span class="cm-avatar" aria-hidden="true">${esc(initials(m.name))}</span>
          <div class="cm-who">
            <div class="lbl">Category manager</div>
            <b>${esc(m.name)}</b>
            ${m.email ? `<small title="${m.guessed ? 'Built from the name. If Teams can\'t find this person, add them to the directory in CONFIG.' : ''}">${esc(m.email)}</small>` : ''}
          </div>
          <button type="button" class="teams-btn" data-act="cm-copy" data-what="message" data-cm="${i}" title="Copy a drafted message to paste into a Teams chat with ${esc(m.name)}">${ICON.copy}Copy message</button>
        </div>
        ${m.email ? `<div class="cm-copy">
          <button type="button" data-act="cm-copy" data-what="email" data-cm="${i}">${ICON.copy}Copy email</button>
        </div>` : ''}</div>`).join('');
    }
    return `<div id="cmSlot" class="cm">${inner}</div>`;
  }

  function detailManagers(s) {
    const c = S.cm;
    const ms = S.item && c && c.id === S.item.id && c.status === 'ok' ? c.managers : [];
    return `<span id="cmDetail" class="cm-actions">${ms.map((m, i) =>
      `<button type="button" class="action teams" data-act="cm-copy" data-what="message" data-cm="${i}" data-store="1" title="Copy a drafted message for ${esc(m.name)}, category manager, to paste into Teams">${ICON.copy}Copy message for ${esc(firstName(m) || m.name)}</button>`).join('')}</span>`;
  }

  function storeLinks(s) {
    const dest = `${s.lat},${s.lng}`;
    return { view: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(dest)}` };
  }

  function viewDetail() {
    const s = S.visible.find((x) => x.key === S.selected) || S.stores.find((x) => x.key === S.selected);
    if (!s) return '<div class="state">Store not found.</div>';
    const r = recency(s.last);
    const alts = S.caller ? S.visible.filter((x) => x.key !== s.key && x.dist != null).slice(0, 3) : [];
    return `<button class="back" data-act="back">&larr; Back to ${S.visible.length} stores</button>
      <div class="detail-head">
        <h2>${esc(s.name)}</h2>
        <div class="sub has-num">${s.num ? `<span class="store-num">Store #${esc(s.num)}</span>` : ''}<span>${esc(s.member)}</span></div>
        <div class="meta">
          <span class="pill ${r}">${s.last ? `Sold ${esc(relDays(s.last).toLowerCase())}` : 'No sale date'}</span>
          ${s.dist != null ? `<span class="pill plain">${fmtMiles(s.dist)} from caller</span>` : ''}
        </div>
      </div>
      <div class="actions">
        <button class="action" data-act="copy">${ICON.copy}Copy details</button>
        ${detailManagers(s)}
      </div>
      <ul class="facts">
        <li>${ICON.store}<div><div class="lbl">Member</div>${esc(s.member || '—')}${s.num ? `<br><span class="lbl">Store #</span> ${esc(s.num)}` : ''}</div></li>
        ${S.item ? `<li>${ICON.tag}<div><div class="lbl">Item</div>${esc(S.item.desc)}<br><span class="code">${esc(idLabel(S.item))}</span></div></li>` : ''}
        <li>${ICON.cal}<div><div class="lbl">${S.item ? 'Last sold this item' : 'Last sale on record'}</div>${fmtDate(s.last)} (${esc(relDays(s.last).toLowerCase())})</div></li>
        <li>${ICON.pin}<div><div class="lbl">Location</div>${hasCoords(s) ? `<span class="code">${s.lat.toFixed(5)}, ${s.lng.toFixed(5)}</span><br><span class="lbl">"Copy details" includes a Google Maps link you can paste into your browser for the address and phone.</span>` : 'No coordinates on file'}</div></li>
      </ul>
      ${alts.length ? `<div class="section-title">Next nearest</div><ul class="list">${alts.map((a) => `<li><button class="row" data-nav data-act="store" data-key="${esc(a.key)}">
          <span class="rank ${recency(a.last)}">${a.rank}</span>
          <div class="body"><div class="name">${esc(a.name)}</div><div class="sub has-num">${a.num ? `<span class="store-num">Store #${esc(a.num)}</span>` : ''}<span>${esc(a.member)} · sold ${esc(relDays(a.last).toLowerCase())}</span></div></div>
          <div class="dist">${fmtMiles(a.dist)}</div></button></li>`).join('')}</ul>` : ''}`;
  }

  function refresh(fit) {
    computeVisible();
    render();
    drawMarkers();
    if (fit) fitMap();
  }

  function setView(v, msg) {
    S.view = v;
    if (msg) S.loadingMsg = msg;
    render();
  }

  function showError(title, e, hint) {
    console.error(title, e);
    let detail = e && (e.message || e.statusText || e.toString());
    if (e && e.status) detail = `HTTP ${e.status} ${detail || ''}`;
    S.error = { title, detail: detail || 'Unknown error', hint };
    setView('error');
  }

  async function runItemSearch() {
    return runSearch('number');
  }

  async function runSearch(kind) {
    const input = kind === 'desc' ? el.desc : el.item;
    const other = kind === 'desc' ? el.item : el.desc;
    const term = input.value.trim().replace(/\s+/g, ' ').replace(/['"\\]/g, '');
    if (!term) { clearItem(); return; }
    other.value = ''; 
    syncClear();
    const seq = ++S.seq;
    queryLog.length = 0;
    S.term = term;
    S.searchKind = kind;
    setView('loading', kind === 'desc' ? `Searching descriptions for “${term}”…` : `Searching for “${term}”…`);
    try {
      const { items, fuzzy } = kind === 'desc' ? await Data.findByDesc(term) : await Data.findItems(term, S.mode);
      if (seq !== S.seq) return;
      S.items = items; S.fuzzy = fuzzy;
      if (items.length === 1) return selectItem(items[0]);
      setView(items.length ? 'items' : 'noitems');
      const first = el.content.querySelector('[data-nav]');
      if (first) first.focus();
    } catch (e) {
      if (seq === S.seq) showError('Item search failed', e, 'The data service did not respond as expected. Check the dataset connection and try again.');
    }
  }

  function loadManagers(item) {
    const id = item.id;
    S.cm = { id, status: 'loading', managers: [] };
    ItemData.managersFor(item).then(
      (r) => { if (S.cm && S.cm.id === id) { S.cm = { id, status: 'ok', ...r }; updateManagers(); } },
      (e) => {
        console.warn('Category manager lookup failed', e);
        if (S.cm && S.cm.id === id) { S.cm = { id, status: 'error', managers: [], error: errText(e) }; updateManagers(); }
      });
  }
  function updateManagers() {
    const slot = el.content.querySelector('#cmSlot');
    if (slot && S.view === 'stores') slot.outerHTML = viewManagers();
    const dslot = el.content.querySelector('#cmDetail');
    if (dslot && S.view === 'detail') {
      const s = S.visible.find((x) => x.key === S.selected) || S.stores.find((x) => x.key === S.selected);
      dslot.outerHTML = detailManagers(s);
    }
  }

  async function selectItem(item) {
    const seq = ++S.seq;
    S.item = item;
    S.filters.member = '';
    S.selected = null;
    S.limit = CONFIG.listPageSize;
    saveRecent(item);
    loadManagers(item);
    setView('loading', 'Finding member stores that sell this item…');
    try {
      const stores = await Data.storesForItem(item);
      if (seq !== S.seq) return;
      S.stores = stores;
      S.view = 'stores';
      refresh(true);
      if (!S.caller && !el.city.value.trim() && !el.state.value.trim() && !el.zip.value.trim()) el.city.focus();
    } catch (e) {
      if (seq === S.seq) showError('Could not load stores for this item', e);
    }
  }

  async function loadAllStores() {
    const seq = ++S.seq;
    S.item = null;
    S.selected = null;
    S.limit = CONFIG.listPageSize;
    setView('loading', 'Loading member stores…');
    try {
      const stores = await Data.allStores();
      if (seq !== S.seq) return;
      S.stores = stores;
      S.view = 'stores';
      refresh(true);
    } catch (e) {
      if (seq === S.seq) showError('Could not load member stores', e);
    }
  }

  function clearItem() {
    S.seq++;
    S.item = null; S.items = []; S.selected = null;
    el.item.value = '';
    el.desc.value = '';
    syncClear();
    if (S.caller) { loadAllStores(); return; }
    S.stores = []; S.view = 'home';
    refresh(false);
    el.item.focus();
  }

  async function runLocation() {
    const parts = { city: el.city.value, state: el.state.value, zip: el.zip.value };
    if (!(parts.city + parts.state + parts.zip).trim()) { setCaller(null, true); return; }
    try {
      const c = await resolveLocation(parts);
      if (c.city) el.city.value = c.city;
      if (c.state) el.state.value = c.state;
      if (c.zip) el.zip.value = c.zip;
      syncClear();
      setCaller(c, true);
    } catch (e) {
      toast(e.message, true);
    }
  }

  function setCaller(c, fit) {
    S.caller = c;
    if (!c) S.filters.radius = 0;
    drawCaller();
    if (c && !S.item && (S.view === 'home' || S.view === 'noitems' || S.view === 'error')) { loadAllStores(); return; }
    if (S.view === 'stores' || S.view === 'detail') {
      if (S.view === 'detail') S.view = 'stores';
      refresh(fit !== false);
    } else if (c) {
      map.setView([c.lat, c.lng], c.zoom || 9);
    }
  }

  function openStore(key) {
    const s = S.visible.find((x) => x.key === key);
    if (!s) return;
    if (S.view === 'stores') S.listScroll = el.content.scrollTop;
    S.selected = key;
    S.view = 'detail';
    render();
    drawMarkers();
    el.content.scrollTop = 0;
    if (hasCoords(s)) map.flyTo([s.lat, s.lng], Math.max(map.getZoom(), 12), { duration: 0.6 });
    const back = el.content.querySelector('.back');
    if (back) back.focus({ preventScroll: true });
  }

  function backToList() {
    const key = S.selected;
    S.selected = null;
    S.view = 'stores';
    render();
    drawMarkers();
    el.content.scrollTop = S.listScroll;
    const row = key && el.content.querySelector(`.row[data-key="${cssEsc(key)}"]`);
    if (row) row.focus({ preventScroll: true });
  }

  function copyDetails() {
    const s = S.visible.find((x) => x.key === S.selected);
    if (!s) return;
    const lines = [
      `${s.name}${s.num ? ` (Store #${s.num})` : ''}`,
      `Member: ${s.member}`,
      S.item ? `Item: ${S.item.desc} (${idLabel(S.item)})` : null,
      S.cm && S.item && S.cm.id === S.item.id && S.cm.managers.length ? `Category manager: ${S.cm.managers.map((m) => m.name).join(', ')}` : null,
      `Last sold: ${fmtDate(s.last)} (${relDays(s.last).toLowerCase()})`,
      s.dist != null ? `Distance: ${fmtMiles(s.dist)} from ${S.caller.label}` : null,
      hasCoords(s) ? `Map: ${storeLinks(s).view}` : null,
    ].filter(Boolean).join('\n');
    copyText(lines).then((ok) => toast(ok ? 'Store details copied' : 'Copy failed — select the text manually', !ok));
  }

  function copyText(text) {
    const legacy = () => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      return ok;
    };
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).then(() => true, () => legacy());
    return Promise.resolve(legacy());
  }


  const RKEY = 'itemExplorer.recentItems';
  function getRecents() {
    try { return JSON.parse(localStorage.getItem(RKEY) || '[]').slice(0, 8); } catch (e) { return []; }
  }
  function saveRecent(item) {
    try {
      const list = getRecents().filter((r) => r.id !== item.id);
      list.unshift({ id: item.id, desc: item.desc, abc: abcOf(item), by: itemKey(item) });
      localStorage.setItem(RKEY, JSON.stringify(list.slice(0, 8)));
    } catch (e) {  }
  }

  let toastTimer;
  function toast(msg, isError) {
    el.toast.textContent = msg;
    el.toast.className = `show${isError ? ' error' : ''}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.className = ''; }, isError ? 5000 : 2200);
  }

  function syncClear() {
    [el.desc, el.item].forEach((i) => i.parentElement.classList.toggle('has-value', !!i.value));
    el.locField.classList.toggle('has-value', !!(el.city.value || el.state.value || el.zip.value));
  }
  [el.city, el.state, el.zip].forEach((i) => {
    i.addEventListener('input', syncClear);
    i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); runLocation(); } });
  });
  el.desc.addEventListener('input', syncClear);
  el.desc.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); runSearch('desc'); } });
  $('descGo').addEventListener('click', () => runSearch('desc'));
  el.item.addEventListener('input', syncClear);
  el.item.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); runItemSearch(); } });
  $('itemGo').addEventListener('click', runItemSearch);
  $('locGo').addEventListener('click', runLocation);
  $('fitBtn').addEventListener('click', () => (S.caller || S.visible.length ? fitMap() : map.setView(CONFIG.defaultView.center, CONFIG.defaultView.zoom)));

  document.querySelectorAll('[data-clear]').forEach((b) => b.addEventListener('click', () => {
    const id = b.getAttribute('data-clear');
    if (id === 'itemInput' || id === 'descInput') clearItem();
    else { el.city.value = ''; el.state.value = ''; el.zip.value = ''; syncClear(); setCaller(null, true); el.city.focus(); }
  }));

  document.querySelectorAll('.modes button').forEach((b) => b.addEventListener('click', () => {
    S.mode = b.getAttribute('data-mode');
    document.querySelectorAll('.modes button').forEach((x) => {
      const on = x === b;
      x.classList.toggle('active', on);
      x.setAttribute('aria-checked', String(on));
    });
    el.item.focus();
    if (el.item.value.trim() && !S.item) runItemSearch();
  }));

  el.content.addEventListener('click', (e) => {
    const cmManager = (node) => (S.cm && S.cm.managers ? S.cm.managers[+node.getAttribute('data-cm')] : null);
    const copyBtn = e.target.closest('[data-act="cm-copy"]');
    if (copyBtn) {
      const m = cmManager(copyBtn);
      if (!m) return;
      const isEmail = copyBtn.getAttribute('data-what') === 'email';
      const store = copyBtn.hasAttribute('data-store') ? S.visible.find((x) => x.key === S.selected) : null;
      copyText(isEmail ? m.email : teamsMessage(m, store)).then((ok) => toast(ok
        ? (isEmail ? `Copied ${m.email}. In Teams, start a new chat and paste it in the "To" box.` : `Message copied. In Teams, open a chat with ${m.name} and paste it (Ctrl+V).`)
        : 'Copy failed. Select the text manually.', !ok));
      return;
    }
    const t = e.target.closest('[data-act]');
    if (!t || t.tagName === 'SELECT') return;
    const act = t.getAttribute('data-act');
    if (act === 'pick-item') { const it = S.items.find((i) => i.id === t.getAttribute('data-id')); if (it) selectItem(it); }
    else if (act === 'recent') {
      const id = t.getAttribute('data-id');
      const r = getRecents().find((x) => x.id === id) || { id };
      const by = itemKey(r);
      el.item.value = by.value; el.desc.value = ''; syncClear();
      S.term = by.value; S.searchKind = 'number';
      selectItem({ id, abc: abcOf(r) || '', by, desc: r.desc || '', upcs: [], suppliers: [], last: null });
      Data.findItems(by.value, MODE_OF_FIELD[by.field] || 'abc').then(({ items }) => {
        const full = items.find((i) => i.id === id);
        if (full && S.item && S.item.id === id) {
          const hadUpc = S.item.upcs && S.item.upcs.length;
          S.item = full;
          if (!hadUpc && full.upcs.length) loadManagers(full); 
          if (S.view === 'stores') render();
        }
      }).catch(() => {});
    }
    else if (act === 'store') openStore(t.getAttribute('data-key'));
    else if (act === 'back') backToList();
    else if (act === 'clear-item') clearItem();
    else if (act === 'more') { S.limit += CONFIG.listPageSize; render(); }
    else if (act === 'member') { S.filters.member = t.getAttribute('data-m'); S.limit = CONFIG.listPageSize; refresh(true); }
    else if (act === 'recency') { S.filters.recency = t.getAttribute('data-v'); S.limit = CONFIG.listPageSize; refresh(true); }
    else if (act === 'copy') copyDetails();
  });
  el.content.addEventListener('change', (e) => {
    if (e.target.getAttribute('data-act') === 'radius') { S.filters.radius = +e.target.value; S.limit = CONFIG.listPageSize; refresh(true); }
  });

  const rowKey = (e) => { const r = e.target.closest && e.target.closest('.row[data-key]'); return r ? r.getAttribute('data-key') : null; };
  el.content.addEventListener('mouseover', (e) => { const k = rowKey(e); if (k !== hotKey) setHot(k, false); });
  el.content.addEventListener('mouseleave', () => setHot(null, false));
  el.content.addEventListener('focusin', (e) => {
    const k = rowKey(e);
    setHot(k, false);
    const s = k && S.visible.find((x) => x.key === k);
    if (s && hasCoords(s) && !map.getBounds().pad(-0.1).contains([s.lat, s.lng])) map.panTo([s.lat, s.lng]);
  });

  function moveFocus(dir, e) {
    const nav = Array.from(el.content.querySelectorAll('[data-nav]'));
    if (!nav.length) return;
    const i = nav.indexOf(document.activeElement);
    let next = i < 0 ? (dir > 0 ? 0 : -1) : i + dir;
    if (next < 0) { if (i === 0) { e.preventDefault(); el.item.focus(); } return; }
    if (next >= nav.length) return;
    e.preventDefault();
    nav[next].focus();
    nav[next].scrollIntoView({ block: 'nearest' });
  }

  document.addEventListener('keydown', (e) => {
    const tag = e.target.tagName;
    const typing = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
    if (e.key === '/' && !typing) { e.preventDefault(); el.item.focus(); el.item.select(); }
    else if (e.key === 'Escape') {
      if (S.view === 'detail') { e.preventDefault(); backToList(); }
      else if (typing) e.target.blur();
    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && (tag !== 'SELECT' && tag !== 'TEXTAREA')) {
      moveFocus(e.key === 'ArrowDown' ? 1 : -1, e);
    }
  });

  if (DEMO) {
    $('demoBadge').hidden = false;
    el.asOf.textContent = 'Sample data only — not real members or stores';
    el.asOf.classList.add('demo');
  } else {
    Data.lastDate().then((d) => { if (d) el.asOf.textContent = `Sales data through ${fmtDate(d)}`; }).catch(() => {});
  }
  render();
  setTimeout(() => map.invalidateSize(), 0);
  el.item.focus();
})();
