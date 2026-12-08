// Morocco Trip Map v6: canvas map engine (+ Mapbox satellite where allowed), layers, sidebar pages, place cards. Exposes window.APP for pages.js.
(() => {
const VERSION = { n: 'v13', date: 'Tue 2026-12-08 13:20' };
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AR = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿ⴰ-⵿]+/g;
const clean = s => String(s || '').replace(AR, '').replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').replace(/^[\s\-–/|;,·]+|[\s\-–/|;,·]+$/g, '').trim();
const norm = s => clean(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const C = { red: '#ff453a', orange: '#ff9f0a', yellow: '#ffd60a', green: '#30d158', mint: '#63e6e2', teal: '#40c8e0', cyan: '#64d2ff', blue: '#0a84ff', indigo: '#5e5ce6', purple: '#bf5af2', pink: '#ff375f', brown: '#ac8e68', gray: '#8e8e93' };
// public transit shares one cool-blue family (roads stay warm): high-speed brightest, trains solid blue, buses lighter, taxis palest
const TC = { hs: '#5ac8fa', train: '#3d8bff', bus: '#86b6f6', taxi: '#c0d4f0', tram: '#6f7dff', cbus: '#a3c4ff', lab: '#bcd6ff' };
const AREA = { 'MA-01': 15090, 'MA-02': 90127, 'MA-03': 40075, 'MA-04': 18194, 'MA-05': 28374, 'MA-06': 20166, 'MA-07': 39167, 'MA-08': 88836, 'MA-09': 53789, 'MA-10': 46108 };
const STAYD = {};
let D = null, LN = null, L0 = null, L1 = null, PT = null, PH = {}, GAL = {}, TR = null, TO = null, LGX = null, MASK = null, OUT = null, RL = null, CLIM = null, loadingL1 = false, loadingOut = false;
let M3 = null, M3ON = false, m3Ready = false, m3Sig = '', m3L1 = false, m3Busy = false; const m3Can = () => !/claude(usercontent)?\.(ai|com)$/.test(location.hostname) && navigator.onLine;
const IMG = {}, Q = {};
const cv = $('cv'), ctx = cv.getContext('2d');
let dpr = Math.min(2, devicePixelRatio || 1), W = 0, H = 0, view = { k: 1, x: 0, y: 0 };
const unproj = (x, y) => { const P = D.proj, S = P.scale, [TX, TY] = P.translate; return [(x - TX) / S * 180 / Math.PI, (2 * Math.atan(Math.exp((TY - y) / S)) - Math.PI / 2) * 180 / Math.PI]; };
const proj = (lon, lat) => { const P = D.proj, S = P.scale, [TX, TY] = P.translate; return [S * lon * Math.PI / 180 + TX, -S * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) + TY]; };
const hav = (a, b, c, d) => { const r = Math.PI / 180, dl = (c - a) * r, dp = (d - b) * r, h = Math.sin(dp / 2) ** 2 + Math.cos(b * r) * Math.cos(d * r) * Math.sin(dl / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
const fmt = n => n == null || isNaN(n) ? '—' : Math.round(n).toLocaleString('en-CA');
const gm = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const gpin = (lat, lon) => 'https://www.google.com/maps/search/?api=1&query=' + lat.toFixed(6) + '%2C' + lon.toFixed(6);
const gdir = (lat, lon) => 'https://www.google.com/maps/dir/?api=1&destination=' + lat.toFixed(6) + '%2C' + lon.toFixed(6);
const gsearch = q => 'https://www.google.com/search?q=' + encodeURIComponent(q);
const wiki = n => 'https://en.wikipedia.org/wiki/Special:Search?search=' + encodeURIComponent(n + ' Morocco');
const SVG = { pin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>', dir: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.7 11.3l-9-9a1 1 0 0 0-1.4 0l-9 9a1 1 0 0 0 0 1.4l9 9a1 1 0 0 0 1.4 0l9-9a1 1 0 0 0 0-1.4zM14 14.5V12h-4v3H8v-4a1 1 0 0 1 1-1h5V7.5l3.5 3.5z"/></svg>', ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>', side: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/></svg>', sider: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M15 4v16"/></svg>', chevL: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><path d="M15 6l-6 6 6 6"/></svg>', chevR: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16"><path d="M9 6l6 6-6 6"/></svg>', chevD: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" width="11" height="11"><path d="M6 9l6 6 6-6"/></svg>', x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" width="13" height="13"><path d="M6 6l12 12M18 6L6 18"/></svg>', play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>', ruler: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 16.5l13-13 4 4-13 13z"/><path d="M7 13l2 2M10 10l1.5 1.5M13 7l2 2"/></svg>', globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>' };

// ================= state =================
const ROADS = [ // key, label, colour, width px, minK, dash, default
  ['motorway', 'Autoroute (toll)', '#ff6b3d', 3, 0, null, 1], ['trunk', 'Expressway / major national', '#ff8a3d', 2.4, 0, null, 1], ['primary', 'National road (N)', '#ffa64d', 1.9, 0, null, 1],
  ['secondary', 'Regional road (R)', '#ffc266', 1.4, 1.6, null, 1], ['tertiary', 'Provincial road (P)', '#e9d3a6', 1.1, 4, null, 0], ['unpaved', 'Unpaved road', '#c9a27a', 1.2, 3.5, [4, 3], 0],
  ['track', 'Track / piste (4x4)', '#a98d70', 1, 6, [2, 3], 0], ['minor', 'City streets', '#77736d', .9, 13, null, 1], ['unpaved_minor', 'Unpaved streets', '#8a6a48', .9, 13, [3, 2], 0], ['walk', 'Medina lanes + paths', '#a8a49c', .8, 32, [1, 2.2], 1]];
const OSMK = { // kind: label, colour, minK, emoji, default
  car_rental: ['Car rental', C.blue, 10, '🚗', 1], station: ['Train station (OSM)', TC.train, 9, '🚆', 0], bus_station: ['Bus station', TC.bus, 12, '🚌', 1], stay: ['Hotels, riads, hostels', C.pink, 20, '🛏️', 1],
  attraction: ['Attractions + viewpoints', C.yellow, 16, '⭐', 1], fuel: ['Fuel', C.indigo, 18, '⛽', 1], food: ['Restaurants + cafés', C.orange, 40, '🍽️', 1], shop: ['Supermarkets + markets', C.cyan, 30, '🛒', 0],
  money: ['ATMs + banks', C.green, 30, '🏧', 0], hospital: ['Hospitals + clinics', C.red, 22, '🏥', 0], pharmacy: ['Pharmacies', '#32d74b', 34, '💊', 0], police: ['Police', C.blue, 26, '👮', 0],
  park: ['Parks + gardens', '#30d158', 24, '🌳', 0], tram_stop: ['Tram stops', TC.tram, 30, '🚋', 0] };
const OSUB = { cafe: '☕', fast_food: '🥙', restaurant: '🍽️', viewpoint: '🔭', museum: '🖼️', ruins: '🏺', castle: '🏰', archaeological_site: '🏺', hotel: '🏨', hostel: '🛏️', guest_house: '🏠', camp_site: '⛺', supermarket: '🛒', marketplace: '🧺', clinic: '🩺', bank: '🏦', atm: '🏧' };
const CATS = { heritage: ['Heritage, medinas, palaces', C.orange, '🏛️'], religious: ['Mosques + madrasas', '#a2d729', '🕌'], ruins: ['Ancient ruins', C.purple, '🏺'], nature: ['Gorges, falls, parks', C.teal, '🏞️'],
  desert: ['Dunes + desert', C.yellow, '🏜️'], view: ['Viewpoints + passes', C.cyan, '🔭'], garden: ['Gardens', C.green, '🌺'], museum: ['Museums', C.indigo, '🖼️'] };
const TIERS = { 1: 'Major cities (500k+)', 2: 'Cities (100k–500k)', 3: 'Towns (10k–100k)', 4: 'Villages + tour stops' };
const TIERK = { 1: 0, 2: 1.3, 3: 3.6, 4: 5.5 };
const POPB = [[25e3, '#2c3e8f', '< 25k'], [1e5, '#3f63d8', '25k–100k'], [25e4, '#5e8cff', '100k–250k'], [1e6, '#93b4ff', '250k–1M'], [1e12, '#e1e9ff', '1M+']];
const SCH = {
  pop: { l: 'Population', f: c => c.pop ? POPB.find(b => c.pop < b[0])[1] : C.gray, leg: [...POPB.map(b => [b[1], b[2]]), [C.gray, 'village']] },
  cold: { l: 'Dec night low', f: c => { const t = c.clim ? c.clim.lo : null; return t == null ? C.gray : t <= 0 ? C.blue : t <= 4 ? C.cyan : t <= 8 ? C.yellow : C.orange; }, leg: [[C.blue, '≤ 0 °C'], [C.cyan, '1–4 °C'], [C.yellow, '5–8 °C'], [C.orange, '≥ 9 °C']] },
  safety: { l: 'Safety', f: c => !c.sc ? C.gray : c.sc.safety >= 75 ? C.green : c.sc.safety >= 65 ? C.yellow : C.red, leg: [[C.green, '75+'], [C.yellow, '65–74'], [C.red, '< 65'], [C.gray, 'not scored']] },
  hassle: { l: 'Tourist hassle', f: c => !c.sc ? C.gray : c.sc.hassle >= 60 ? C.red : c.sc.hassle >= 35 ? C.yellow : C.green, leg: [[C.red, 'high'], [C.yellow, 'moderate'], [C.green, 'low'], [C.gray, 'not scored']] },
  english: { l: 'English', f: c => !c.eng ? C.gray : c.eng[0] >= 50 ? C.green : c.eng[0] >= 30 ? C.yellow : C.red, leg: [[C.green, '50+'], [C.yellow, '30–49'], [C.red, '< 30']] },
  cost: { l: 'Room price', f: c => !c.room ? C.gray : c.room >= 100 ? C.red : c.room >= 75 ? C.yellow : C.green, leg: [[C.red, 'C$100+'], [C.yellow, 'C$75–99'], [C.green, '< C$75'], [C.gray, 'no estimate']] },
  crowd: { l: 'Holiday crowds', f: c => !c.crowd ? C.gray : [0, C.green, C.yellow, C.red][c.crowd], leg: [[C.green, 'quiet'], [C.yellow, 'busy'], [C.red, 'peak'], [C.gray, 'no data']] } };
const CHIPS = [['sights', 'Sights', { cats: ['heritage', 'religious', 'ruins', 'nature', 'desert', 'view', 'garden'], osm: ['attraction'] }], ['museums', 'Museums', { cats: ['museum'] }], ['stay', 'Stays', { osm: ['stay'] }],
  ['car', 'Car rental', { osm: ['car_rental'] }], ['food', 'Food', { osm: ['food', 'shop'] }], ['transit', 'Transit', { osm: ['bus_station', 'tram_stop'], svc: ['bus', 'tram'] }], ['fuel', 'Fuel', { osm: ['fuel'] }],
  ['money', 'ATMs', { osm: ['money'] }], ['health', 'Health', { osm: ['hospital', 'pharmacy', 'police'] }], ['parks', 'Parks', { osm: ['park'] }]];
const GEO_LABELS = [['Rif', -4.6, 35.0, 'mtn'], ['Middle Atlas', -4.9, 33.15, 'mtn'], ['High Atlas', -6.4, 31.6, 'mtn'], ['Anti-Atlas', -8.2, 30.0, 'mtn'], ['Jbel Saghro', -5.6, 31.15, 'mtn'], ['Erg Chebbi', -3.98, 31.15, 'erg'], ['Erg Chigaga', -6.25, 29.85, 'erg'],
  ['Hamada du Draa', -6.8, 28.9, 'reg'], ['Tafilalet oasis', -4.3, 31.35, 'oasis'], ['Draa valley', -6.0, 30.5, 'oasis'], ['Haouz plain', -7.9, 31.8, 'plain'], ['Saïss plain', -5.3, 33.95, 'plain'], ['Gharb plain', -6.2, 34.55, 'plain'],
  ['Souss valley', -8.9, 30.5, 'plain'], ['High plateaus', -2.6, 33.4, 'reg'], ['Tadla plain', -6.7, 32.4, 'plain'], ['Atlantic Meseta', -7.4, 32.9, 'plain'], ['Dadès valley', -5.95, 31.35, 'oasis'], ['Ziz valley', -4.35, 32.1, 'oasis']];
const LCN = { reg: 'Stony desert (reg / hamada)', steppe: 'Semi-arid steppe', rock: 'Rocky mountains / bare rock', scrub: 'Scrubland', grass: 'Grassland', farm: 'Farmland', forest: 'Forest', oasis: 'Oasis / orchards', wetland: 'Wetland', erg: 'Sand sea (dunes)', beach: 'Beach', urban: 'Built-up', water: 'Water' };
const SVCL = { boraq: ['Al Boraq high-speed', TC.hs], intercity: ['Intercity trains', TC.train], bus: ['Intercity buses', TC.bus], taxi: ['Shared grand-taxi routes', TC.taxi], tram: ['Trams', TC.tram], citybus: ['City bus lines', TC.cbus], railbase: ['All rail track', 'rgba(229,229,234,.6)'], air: ['Airports', '#e5e5ea'] };
const MOBILE = () => innerWidth <= 760;
const st = { v: 7, type: 'sat', color: 'pop', cur: 'CAD', master: { roads: 1, svc: 1, osm: 1, cats: 1, cities: 1 }, base: { density: 0, geo: 0, elev: 0, relief: 1, georg: 1, regions: 0, rivers: 1, shields: 1, streets: 1 },
  roads: {}, svc: { boraq: 1, intercity: 1, bus: 1, taxi: 0, tram: 1, citybus: 0, railbase: 0, air: 0 }, osm: {}, cats: {}, tiers: { 1: 1, 2: 1, 3: 1, 4: 1 }, labels: 1,
  ui: { lcol: innerWidth > 760 ? 0 : 1, rpin: 0, rcol: 0, keyMode: 'layers', desc: 0, open: {}, keySec: {}, recent: [], chips: 0, presets: 1, preset: {}, wheel: 'zoom', tod: 'day', wx: 'clear' } };
ROADS.forEach(r => st.roads[r[0]] = r[6]); Object.entries(OSMK).forEach(([k, v]) => st.osm[k] = v[4]); Object.keys(CATS).forEach(k => st.cats[k] = 1);
try { let s = JSON.parse(localStorage.getItem('mtm6') || 'null'), mig = false; if (!s) { s = JSON.parse(localStorage.getItem('mtm5') || 'null'); mig = !!s; }
  if (s && (s.v === 6 || s.v === 7 || mig)) { const old = s.v !== 7; for (const k in s) { if (k === 'v' || k === 'legend') continue; if (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) && st[k] && typeof st[k] === 'object') Object.assign(st[k], s[k]); else if (k in st) st[k] = s[k]; }
    delete st.base.itin; delete st.ui.lpin; if (mig) { st.base.density = 0; st.svc.air = 0; st.ui.lcol = MOBILE() ? 1 : 0; } if (old || mig) { st.base.geo = 0; st.type = 'sat'; st.ui.wheel = 'zoom'; } st.v = 7; } } catch (e) { }
if (MOBILE()) st.ui.lcol = 1;
const save = () => { try { localStorage.setItem('mtm6', JSON.stringify(st)); } catch (e) { } };
let ECON = null, sel = null, hits = [], selOutline = null, selRegion = null, page = 'map', fromPage = null, measure = null;
const overlays = {};
const applyBody = () => { const b = document.body.classList; b.toggle('m3d', M3ON); b.toggle('lcol', !!st.ui.lcol); b.toggle('keyfloat', st.ui.keyMode === 'key'); b.toggle('rpin', !!st.ui.rpin && !MOBILE()); b.toggle('rcol', !!st.ui.rcol);
  $('sbBtn').setAttribute('aria-label', st.ui.lcol ? 'Show sidebar' : 'Hide sidebar'); $('sbBtn').title = st.ui.lcol ? 'Show sidebar' : 'Hide sidebar'; };

// ================= view, bounds, springs =================
let BB = [330, 60, 1000, 730]; // Morocco proper (map units), refined after load
const pads = () => { if (MOBILE()) { const pn = $('panel'), b = st.ui.lcol ? 0 : pn.getBoundingClientRect().height; return { l: 0, r: 0, t: 60, b: Math.min(H * .7, b + 62) }; }
  return { l: st.ui.lcol ? 0 : $('panel').offsetWidth + 20, r: document.body.classList.contains('rpin') && !st.ui.rcol ? $('sheet').offsetWidth + 20 : 0, t: 0, b: 0 }; };
const kMin = () => { const p = pads(); return Math.min((W - p.l - p.r - 20) / (BB[2] - BB[0]), Math.max(120, H - p.t - p.b - (MOBILE() ? 30 : 70)) / (BB[3] - BB[1])); };
const KMAX = 22000; // ~zoom 19.8: street level with Mapbox imagery
function clampView(v, ax = W / 2, ay = H / 2, keepK) { const p = pads(), k = keepK ? v.k : Math.max(kMin(), Math.min(KMAX, v.k)), cw = (BB[2] - BB[0]) * k, ch = (BB[3] - BB[1]) * k, aw = W - p.l - p.r, ah = Math.max(120, H - p.t - p.b);
  let x = ax - (ax - v.x) * (k / v.k), y = ay - (ay - v.y) * (k / v.k);
  if (cw <= aw) x = p.l + (aw - cw) / 2 - BB[0] * k; else x = Math.min(p.l + 40 - BB[0] * k, Math.max(W - p.r - 40 - BB[2] * k, x));
  if (ch <= ah) y = p.t + (ah - ch) / 2 - BB[1] * k; else y = Math.min(p.t + 40 - BB[1] * k, Math.max(p.t + ah - 40 - BB[3] * k, y));
  return { k, x, y }; }
// Apple-style rubber band: resistance grows with distance (UIScrollView formula), zoom anchored where you zoom so the map never slides away.
const band = (x, d, c = .5) => (1 - 1 / (Math.abs(x) * c / d + 1)) * d * Math.sign(x);
let anchor = null;
const rubber = (raw) => { const kmin = kMin(); let k = raw.k; if (k < kmin) k = kmin * Math.pow(k / kmin, .22); if (k > KMAX) k = KMAX * Math.pow(k / KMAX, .22);
  const ax = anchor ? anchor[0] : W / 2, ay = anchor ? anchor[1] : H / 2, r = k / raw.k, x = ax - (ax - raw.x) * r, y = ay - (ay - raw.y) * r, c2 = clampView({ k, x, y }, ax, ay, true); // pan limits checked at this same zoom
  return { k, x: c2.x + band(x - c2.x, W * .22), y: c2.y + band(y - c2.y, H * .22) }; };
let raw = { ...view }, springT = 0;
const setRaw = (v, ax, ay) => { raw = v; anchor = ax != null ? [ax, ay] : null; view = rubber(v); req(); clearTimeout(springT); };
const settle = (delay = 140) => { clearTimeout(springT); if (M3ON) return; springT = setTimeout(() => { const t = anchor ? clampView(view, anchor[0], anchor[1]) : clampView(view); if (Math.abs(t.k - view.k) / t.k > 1e-4 || Math.abs(t.x - view.x) > .5 || Math.abs(t.y - view.y) > .5) go(t, 1, 420, anchor); raw = { ...t }; anchor = null; }, delay); };
const resize = () => { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr | 0; cv.height = H * dpr | 0; applyBody(); if (D) { view = clampView(view); raw = { ...view }; } req(); };
addEventListener('resize', resize);
let anim = null;
const go = (t, a, dur = 520, an) => { t = an ? clampView(t, an[0], an[1]) : clampView(t); if (M3ON && M3) { view = t; raw = { ...t }; m3Go(t, a); return; } if (!a) { view = t; raw = { ...t }; req(); return; } const f = { ...view }, t0 = performance.now(); anim = () => { const p = Math.min(1, (performance.now() - t0) / dur), e = 1 - Math.pow(1 - p, 4);
  // interpolate around the fixed screen point of the zoom (anchor) when there is one, otherwise the centre
  const k = Math.exp(Math.log(f.k) + (Math.log(t.k) - Math.log(f.k)) * e), cx = an ? an[0] : W / 2, cy = an ? an[1] : H / 2, fw = [(cx - f.x) / f.k, (cy - f.y) / f.k], tw = [(cx - t.x) / t.k, (cy - t.y) / t.k], w = [fw[0] + (tw[0] - fw[0]) * e, fw[1] + (tw[1] - fw[1]) * e];
  view = { k, x: cx - w[0] * k, y: cy - w[1] * k }; raw = { ...view }; if (p < 1) req(); else anim = null; }; req(); };
const fit = (x0, y0, x1, y1, a) => { const p = pads(), mb = MOBILE(), w = W - p.l - p.r - 80, h = Math.max(100, H - p.t - p.b - (mb ? 40 : 160)), k = Math.min(w / Math.max(x1 - x0, .01), h / Math.max(y1 - y0, .01), 400); go({ k, x: p.l + 40 + (w - k * (x1 - x0)) / 2 - k * x0, y: p.t + (mb ? 20 : 70) + (h - k * (y1 - y0)) / 2 - k * y0 }, a); };
const fitPts = (pts, a = 1) => { if (!pts.length) return; fit(Math.min(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[0])), Math.max(...pts.map(p => p[1])), a); };
const flyTo = (x, y, k) => { const p = pads(), cx = p.l + (W - p.l - p.r) / 2, cy = MOBILE() ? (H - p.b) * .45 : H / 2; k = Math.max(view.k, k); go({ k, x: cx - k * x, y: cy - k * y }, 1); };
const zoomAnim = (f, sx, sy) => { const k = Math.max(kMin(), Math.min(view.k * f, KMAX)); go({ k, x: sx - (sx - view.x) * k / view.k, y: sy - (sy - view.y) * k / view.k }, 1, 320, [sx, sy]); };
const home = () => go(clampView({ k: 0.001, x: 0, y: 0 }), 1, 650);
let raf = 0; const req = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (anim) anim(); draw(); }); };

// ================= interaction: wheel = zoom, drag (left or right button) = pan =================
let ptrs = new Map(), pinch = null, moved = 0, vel = [0, 0], lastT = 0, lastTap = 0, tapUp = { t: 0, x: 0, y: 0 }, dtz = null, dtzEnd = 0;
cv.addEventListener('contextmenu', e => e.preventDefault());
// Mac trackpad: two-finger scroll pans, pinch (ctrlKey) zooms. A notched mouse wheel still zooms. Gestures stay classified for 450 ms so one odd event can't flip them.
let wheelKind = null, wheelT = 0;
// mouse wheel vs trackpad: a Mac mouse reports multiples of 4.000244140625 (Chrome, Firefox, Safari), Windows mice 100 or 120, line mode on Firefox; trackpads report small, uneven steps and sideways movement
const wheelKindOf = e => { if (e.ctrlKey) return 'pinch'; const now = performance.now(), dy = e.deltaY, r4 = Math.abs(dy / 4.000244140625);
  const mouseish = e.deltaX === 0 && (e.deltaMode !== 0 || (dy !== 0 && Math.abs(r4 - Math.round(r4)) < 1e-4) || (e.wheelDeltaY && Math.abs(e.wheelDeltaY) % 120 === 0) || (Number.isInteger(dy) && Math.abs(dy) >= 50));
  if (now - wheelT > 450 || !wheelKind) wheelKind = mouseish ? 'mouse' : 'pad'; wheelT = now; return wheelKind; };
// one rule for the flat map and 3D: returns { z } (zoom, natural-log units; step = a wheel click) or { pan: [dx, dy] }
let wheelLast = 0;
const wheelAct = e => { const now = performance.now(), gap = now - wheelLast; wheelLast = now; const u = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1, dy = e.deltaY * u, dx = e.deltaX * u, kind = wheelKindOf(e);
  if (kind === 'pinch') return { z: -Math.max(-60, Math.min(60, dy)) * .012 };
  if (kind === 'pad' && st.ui.wheel === 'auto') return { pan: [dx, dy] };
  if (kind === 'mouse' || (gap > 120 && dx === 0 && Math.abs(dy) >= 4)) return { z: -Math.sign(dy) * Math.min(.6, Math.max(.2, Math.abs(dy) * .003)), step: 1 };
  return { z: -Math.max(-60, Math.min(60, Math.abs(dy) >= Math.abs(dx) ? dy : 0)) * .0065 }; };
cv.addEventListener('wheel', e => { e.preventDefault(); anim = null; const w = wheelAct(e);
  if (w.pan) { setRaw({ k: raw.k, x: raw.x - w.pan[0], y: raw.y - w.pan[1] }); settle(160); return; }
  let f = Math.exp(w.z); const k = Math.max(kMin() * .55, Math.min(KMAX * 1.8, raw.k * f)); f = k / raw.k; /* cap overshoot: an unbounded target caused the zoom jump */ setRaw({ k, x: e.clientX - (e.clientX - raw.x) * f, y: e.clientY - (e.clientY - raw.y) * f }, e.clientX, e.clientY); settle(180); }, { passive: false });
cv.addEventListener('pointerdown', e => { if (e.button === 1) return; cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); moved = 0; anim = null; vel = [0, 0]; lastT = performance.now(); cv.classList.add('drag'); raw = { ...view }; clearTimeout(springT);
  /* double-tap, hold and drag = one-finger zoom (down zooms in, up zooms out) */
  if (e.pointerType === 'touch' && ptrs.size === 1 && !measure && lastT - tapUp.t < 320 && Math.hypot(e.clientX - tapUp.x, e.clientY - tapUp.y) < 42) dtz = { x: e.clientX, y0: e.clientY, k0: raw.k, wx: (e.clientX - raw.x) / raw.k, wy: (e.clientY - raw.y) / raw.k, moved: 0 };
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), k: raw.k, wx: (mx - raw.x) / raw.k, wy: (my - raw.y) / raw.k }; } });
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) { if (e.pointerType === 'mouse') onHover(e.clientX, e.clientY); return; }
  const p = ptrs.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (dtz) { const dd = e.clientY - dtz.y0; dtz.moved = Math.max(dtz.moved, Math.abs(dd)); if (dtz.moved > 6) { const k = Math.max(kMin() * .55, Math.min(KMAX * 1.8, dtz.k0 * Math.exp(dd * .011))); setRaw({ k, x: dtz.x - dtz.wx * k, y: dtz.y0 - dtz.wy * k }, dtz.x, dtz.y0); moved = 99; $('tip').style.display = 'none'; } return; }
  if (ptrs.size === 1 && !pinch) { moved += Math.abs(dx) + Math.abs(dy); setRaw({ ...raw, x: raw.x + dx, y: raw.y + dy }); const t = performance.now(), dt = Math.max(1, t - lastT); vel = [dx / dt * 16, dy / dt * 16]; lastT = t; $('tip').style.display = 'none'; }
  else if (ptrs.size >= 2 && pinch) { moved = 99; const [a, b] = [...ptrs.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, d = Math.hypot(a.x - b.x, a.y - b.y), k = Math.max(kMin() * .55, Math.min(KMAX * 1.8, pinch.k * d / pinch.d)); setRaw({ k, x: mx - pinch.wx * k, y: my - pinch.wy * k }, mx, my); } });
const up = e => { const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId);
  if (dtz) { const z = dtz; dtz = null; dtzEnd = performance.now(); cv.classList.remove('drag'); if (z.moved <= 6 && e.type === 'pointerup') zoomAnim(2, z.x, z.y0); else settle(0); tapUp.t = 0; return; }
  if (e.pointerType === 'touch' && e.type === 'pointerup' && moved < 6) tapUp = { t: performance.now(), x: e.clientX, y: e.clientY }; if (ptrs.size < 2 && pinch) { pinch = null; vel = [0, 0]; lastT = performance.now(); raw = { ...view }; }
  if (!ptrs.size) { cv.classList.remove('drag'); if (moved < 6 && e.type === 'pointerup' && (!p || p.b === 0)) onTap(e.clientX, e.clientY, e.pointerType);
    else if (Math.hypot(...vel) > 1.2 && performance.now() - lastT < 140) { let v = [...vel]; const step = () => { if (ptrs.size) return; setRaw({ ...raw, x: raw.x + v[0], y: raw.y + v[1] }); v = [v[0] * .91, v[1] * .91]; if (Math.hypot(...v) > .35) requestAnimationFrame(step); else settle(0); }; step(); }
    else settle(0); } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('pointerleave', () => { $('tip').style.display = 'none'; });
cv.addEventListener('dblclick', e => { e.preventDefault(); if (!measure && performance.now() - dtzEnd > 500) zoomAnim(2, e.clientX, e.clientY); });
cv.addEventListener('click', e => { if (e.detail === 3 && !measure) { anim = null; home(); } }); // triple-click: whole of Morocco
addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const s = { '+': 1.6, '=': 1.6, '-': 1 / 1.6 }[e.key]; if (s) zoomAnim(s, W / 2, H / 2);
  const m = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key]; if (m) go({ ...view, x: view.x + m[0], y: view.y + m[1] }, 1, 200); if (e.key === 'Escape') closePanel(); });

// ================= data =================
const readBin = buf => { const h = new Uint32Array(buf, 0, 2), nf = h[0], np = h[1]; let o = 8; const co = new Float32Array(buf, o, nf); o += nf * 4;
  const start = new Uint32Array(buf, o, np); o += np * 4; const len = new Uint32Array(buf, o, np); o += np * 4; const nm = new Uint32Array(buf, o, np); o += np * 4; const col = new Uint16Array(buf, o, np); o += np * 2; if (np % 2) o += 2;
  return { co, start, len, nm, col, bb: new Float32Array(buf, o, np * 4) }; };
const prog = t => { const p = $('prog'); if (t) { p.textContent = t; p.style.display = 'block'; } else p.style.display = 'none'; };
const fetchBin = async (url, label) => { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const total = +r.headers.get('content-length') || 0, rd = r.body.getReader(); let got = 0, parts = [];
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (label) prog(`${label} ${(got / 1048576).toFixed(1)}${total ? ' / ' + (total / 1048576).toFixed(1) : ''} MB`); }
  const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  if (!/\.txt$/.test(url)) return out.buffer; if (label) prog(label + ': unpacking');
  const bin = atob(new TextDecoder().decode(out)), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
const loadL1 = async () => { if (L1 || loadingL1) return; loadingL1 = true; try { L1 = readBin(await fetchBin('L1.txt', 'Loading detailed roads')); } catch (e) { prog('Detailed roads failed to load'); setTimeout(() => prog(), 3000); return; } prog(); req(); };
const loadOut = async () => { if (OUT || loadingOut) return OUT; loadingOut = true; try { OUT = await (await fetch('outlines.json')).json(); OUT.forEach((f, i) => { f.i = i; f.nk = norm(f.n); }); } catch (e) { OUT = []; } return OUT; };
const img = src => new Promise(r => { const im = new Image(); im.onload = () => { r(im); req(); }; im.onerror = () => r(null); im.src = src; });
const imgData = async src => { const im = await img(src); if (!im) return null; const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return { w: im.width, h: im.height, d: g.getImageData(0, 0, im.width, im.height).data }; };
const satImg = new Map(); const getSat = s => { let im = satImg.get(s.f); if (!im) { im = new Image(); im.onload = () => req(); im.src = s.f; satImg.set(s.f, im); if (satImg.size > 48) { const [k0, i0] = satImg.entries().next().value; i0.src = ''; satImg.delete(k0); } } else { satImg.delete(s.f); satImg.set(s.f, im); } return im; };
const P2 = {};
(async () => {
  try {
    prog('Loading map…');
    const [core, lines, b0, tr, mask, sat] = await Promise.all([fetch('core.json').then(r => r.json()), fetch('lines.json').then(r => r.json()), fetchBin('L0.txt', 'Loading roads'), fetch('transit.json').then(r => r.json()), fetch('mask.json').then(r => r.json()), fetch('sat5.json').then(r => r.ok ? r.json() : null).catch(() => null)]);
    D = core; LN = lines; L0 = readBin(b0); TR = tr; MASK = mask; if (sat) D.sat = sat; prog();
    P2.country = new Path2D(LN.base.country); P2.ma = new Path2D(MASK.ma); P2.ws = new Path2D(MASK.ws); P2.nbr = D.nbr.map(d => new Path2D(d));
    P2.regions = LN.base.regions.filter(r => !['MA-11', 'MA-12'].includes(r.iso)).map(r => { const n = (r.d.match(/-?\d+(\.\d+)?/g) || []).map(Number); let sx = 0, sy = 0, c = 0; for (let i = 0; i + 1 < n.length; i += 2) { sx += n[i]; sy += n[i + 1]; c++; }
      const cs = [].sort((a, b) => (b.pop || 0) - (a.pop || 0)); const lx = c ? sx / c : 0, ly = c ? sy / c : 0;
      return { ...r, p: new Path2D(r.d), dens: r.pop / AREA[r.iso], lx, ly }; });
    D.cities.forEach((c, i) => { c.i = i; c.t = 'c'; }); D.pois.forEach((p, i) => { p.i = i; p.t = 'p'; });
    const xs = D.cities.map(c => c.x).concat(D.pois.map(p => p.x)), ys = D.cities.map(c => c.y).concat(D.pois.map(p => p.y)); BB = [Math.min(...xs) - 30, Math.min(...ys) - 25, Math.max(...xs) + 30, Math.max(...ys) + 25];
    GEO_LABELS.forEach(g => { [g.x, g.y] = proj(g[1], g[2]); });
    resize(); { let sv = null; try { sv = JSON.parse(localStorage.getItem('mtm:view') || 'null'); } catch (e) { } if (sv && isFinite(sv.k) && sv.k > 0 && isFinite(sv.cx)) go(clampView({ k: sv.k, x: W / 2 - sv.cx * sv.k, y: H / 2 - sv.cy * sv.k }), 0); else go(clampView({ k: 0.001, x: 0, y: 0 }), 0); }
    setInterval(() => { if (!view || !isFinite(view.k)) return; const v = { k: +view.k.toFixed(4), cx: +((W / 2 - view.x) / view.k).toFixed(2), cy: +((H / 2 - view.y) / view.k).toFixed(2) }, j = JSON.stringify(v); if (j !== APP._lastView) { APP._lastView = j; try { localStorage.setItem('mtm:view', j); } catch (e) { } } }, 1500);
    applyBody(); ui(); req(); setTimeout(moveInd, 50); setTimeout(moveInd, 600);
    APP.ready = true; dispatchEvent(new Event('app-ready')); renderHome(); $('b3n').onclick = m3North; if (st.ui.m3d && m3Can()) setTimeout(() => set3D(1), 300);
    fetch('pts.json').then(r => r.json()).then(p => { PT = p; PT.pts.forEach((q, i) => { q.i = i; if (q[3].n) q[3].n = clean(q[3].n); }); req(); buildSearch(); if (sel) openSel(sel); });
    fetch('gallery.json').then(r => r.ok ? r.json() : {}).then(g => { GAL = g || {}; if (m3Can()) fetch('gallery_web.json').then(r => r.ok ? r.json() : {}).then(w => { for (const k in w) { const e = GAL[k] || (GAL[k] = { ph: [] }); e.ph.push(...w[k]); } if (sel) openSel(sel, { keepBack: true }); }).catch(() => { }); if (sel) openSel(sel); renderHome(); }).catch(() => { });
    fetch('photos.json').then(r => r.ok ? r.json() : {}).then(p => { PH = p || {}; }).catch(() => { });
    fetch('roadlabels.json').then(r => r.json()).then(j => { RL = j; req(); }).catch(() => { });
    fetch('climate.json').then(r => r.json()).then(j => { CLIM = j.pts; D.cities.forEach(c => c.clim = climAt(c.lat, c.lon, c.elev)); ui(); }).catch(() => { });
    fetch('tours.json').then(r => r.json()).then(t => { TO = t; APP.TO = t; dispatchEvent(new Event('tours-ready')); });
    fetch('logistics.json').then(r => r.json()).then(t => { LGX = t; APP.LGX = t; dispatchEvent(new Event('logi-ready')); });
    fetch('econ.json').then(r => r.json()).then(t => { ECON = t; APP.ECON = t; dispatchEvent(new Event('econ-ready')); if (sel) openSel(sel, { keepBack: true }); });
    const ip = { density: img('density.png'), geo: img('landcover.png'), relief: img('hillshade.png') };
    imgData('density_q.png').then(d => Q.den = d); imgData('landcover_q.png').then(d => Q.lc = d); imgData('elev.png').then(d => { Q.el = d; if (st.base.elev) buildElev(); if (CLIM) D.cities.forEach(c => c.clim = climAt(c.lat, c.lon, c.elev)); });
    fetch('landcover.json').then(r => r.json()).then(j => Q.lcmeta = j);
    for (const k of ['density', 'geo', 'relief']) ip[k].then(im => { IMG[k] = im; req(); });
    buildSearch(); req();
  } catch (e) { prog('Map failed to load: ' + e.message); console.error(e); }
})();
// elevation + climate lookups
const elevAt = (lat, lon) => { const q = Q.el; if (!q) return null; const [x, y] = proj(lon, lat), i = (Math.floor(y * 2) * q.w + Math.floor(x * 2)) * 4; if (x < 0 || y < 0 || x * 2 >= q.w || y * 2 >= q.h) return null; return q.d[i] * 256 + q.d[i + 1] - 500; };
function climAt(lat, lon, el) { if (!CLIM) return null; if (el == null) el = elevAt(lat, lon); const near = CLIM.map(p => [((p.lon - lon) * Math.cos(lat * Math.PI / 180)) ** 2 + (p.lat - lat) ** 2, p]).sort((a, b) => a[0] - b[0]).slice(0, 4);
  let w = 0, hi = 0, lo = 0, av = 0, rd = 0, mm = 0, cold = 0; for (const [d, p] of near) { const ww = 1 / Math.max(d, 1e-4), adj = el == null ? 0 : (el - p.el) * .0065; w += ww; hi += (p.hi - adj) * ww; lo += (p.lo - adj) * ww; av += (p.av - adj) * ww; rd += p.rd * ww; mm += p.mm * ww; cold += (p.cold - adj) * ww; }
  return { hi: hi / w, lo: lo / w, av: av / w, rd: rd / w, mm: mm / w, cold: cold / w, el }; }

// ================= drawing =================
const W2S = (x, y) => [x * view.k + view.x, y * view.k + view.y];
const VB = () => { const k = view.k; return [(-view.x) / k, (-view.y) / k, (W - view.x) / k, (H - view.y) / k]; };
const setWorld = () => ctx.setTransform(dpr * view.k, 0, 0, dpr * view.k, dpr * view.x, dpr * view.y);
const setScreen = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
const grow = () => Math.min(2.6, Math.max(.85, Math.sqrt(view.k / 4)));
function polyPath(B, s, n) { const [x0, y0, x1, y1] = VB(), { co, start, len } = B, b = B.bb; ctx.beginPath();
  for (let i = s; i < s + n; i++) { const j = i * 4; if (b[j] > x1 || b[j + 2] < x0 || b[j + 1] > y1 || b[j + 3] < y0) continue; let o = start[i] * 2; const m = len[i]; ctx.moveTo(co[o], co[o + 1]); for (let q = 1; q < m; q++) { o += 2; ctx.lineTo(co[o], co[o + 1]); } } }
function strokeClass(B, meta, key, color, w, dash, glow, alpha = 1) { const m = meta[key]; if (!m || !m[1]) return; const k = view.k, g = grow();
  if (key === 'tram' || key === 'bus') { const { co, start, len, col } = B, b = B.bb, bb = VB(), groups = {};
    for (let i = m[0]; i < m[0] + m[1]; i++) { const j = i * 4; if (b[j] > bb[2] || b[j + 2] < bb[0] || b[j + 1] > bb[3] || b[j + 3] < bb[1]) continue; (groups[col[i]] || (groups[col[i]] = [])).push(i); }
    for (const c in groups) { let cs = LN.cols[c] || ''; if (!/^#?[0-9a-f]{3,6}$/i.test(cs) && !/^[a-z]+$/i.test(cs)) cs = ''; ctx.strokeStyle = cs ? (cs[0] === '#' || /^[a-z]+$/i.test(cs) ? cs : '#' + cs) : color; ctx.globalAlpha = (key === 'bus' ? .6 : 1) * alpha; ctx.lineWidth = w * g / k; ctx.setLineDash([]);
      ctx.beginPath(); for (const i of groups[c]) { let o = start[i] * 2; ctx.moveTo(co[o], co[o + 1]); for (let q = 1; q < len[i]; q++) { o += 2; ctx.lineTo(co[o], co[o + 1]); } } ctx.stroke(); }
    ctx.globalAlpha = 1; return; }
  polyPath(B, m[0], m[1]);
  if (glow) { ctx.strokeStyle = color; ctx.globalAlpha = .22 * alpha; ctx.lineWidth = (w * g + 4) / k; ctx.stroke(); }
  ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = w * g / k; ctx.setLineDash(dash ? dash.map(d => d / k) : []); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
function geoLine(geo, color, w, { dash, alpha = 1, glow } = {}) { if (!geo || geo.length < 2) return; const k = view.k; ctx.beginPath(); ctx.moveTo(geo[0][0], geo[0][1]); for (let i = 1; i < geo.length; i++) ctx.lineTo(geo[i][0], geo[i][1]);
  if (glow) { ctx.globalAlpha = .25 * alpha; ctx.strokeStyle = color; ctx.lineWidth = (w + 6) / k; ctx.setLineDash([]); ctx.stroke(); }
  ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = w / k; ctx.setLineDash(dash ? dash.map(d => d / k) : []); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
const freqW = n => 1.2 + Math.log2(1 + n) * .75;
const TRAINP = new Path2D('M-4-6h8a1 1 0 0 1 1 1v8l-1.5 1H-3.5L-5 3v-8a1 1 0 0 1 1-1zM-3.4-4.4v3.6h6.8v-3.6zM-4 6.8l1.6-2.4h1.6L-2.4 6.8zM4 6.8L2.4 4.4H.8l1.6 2.4z');
const roadAlpha = () => { const k = view.k; return st.type === 'sat' ? Math.max(.66, Math.min(1, 1.12 - (k - 5) / 34)) : Math.max(.78, Math.min(1, 1.08 - (k - 14) / 80)); };
const SHC = { A: ['#1f5fd1', '#fff'], N: ['#c8322b', '#fff'], R: ['#f2c230', '#000'], P: ['#f2f2f2', '#000'] };
const SHK = { A: 3, N: 5, R: 10, P: 20 };

// ===== Mapbox satellite underlay. Loads only where the page may reach api.mapbox.com (GitHub site); inside a Claude artifact it fails quietly and the bundled Sentinel-2 imagery is used. =====
const MBTOKEN = 'pk.eyJ1IjoiZ25hd2VkIiwiYSI6ImNteDV1aDVxMDBicXIyenBueTFrdTdnNjAifQ.yIcdRcW2Crie6Gql6njnTw', MBVER = 'v3.9.0';
let MB = null, mbReady = false, mbFail = /claude(usercontent)?\.(ai|com)$/.test(location.hostname), mbBusy = false;
function mbInit() {
  if (MB || mbBusy || mbFail) return; mbBusy = true;
  const bad = () => { mbFail = true; mbReady = false; mbBusy = false; $('mb').classList.remove('on'); req(); };
  if (!navigator.onLine) { bad(); return; }
  const to = setTimeout(() => { if (!mbReady) bad(); }, 12000);
  mbLib().then(() => { try {
    mapboxgl.accessToken = MBTOKEN;
    MB = new mapboxgl.Map({ container: 'mb', style: 'mapbox://styles/mapbox/satellite-v9', interactive: false, attributionControl: true, logoPosition: 'bottom-right', fadeDuration: 0, maxZoom: 22, renderWorldCopies: false, center: [-6, 31.5], zoom: 5, trackResize: false });
    MB.on('load', () => { clearTimeout(to); try { MB.addSource('dem2', { type: 'raster-dem', url: 'mapbox://mapbox.mapbox-terrain-dem-v1', tileSize: 512, maxzoom: 14 }); MB.addLayer({ id: 'hill2', type: 'hillshade', source: 'dem2', paint: { 'hillshade-exaggeration': .32, 'hillshade-shadow-color': '#2a1c10', 'hillshade-highlight-color': 'rgba(255,244,225,.35)', 'hillshade-accent-color': '#3b2b1b', 'hillshade-illumination-direction': 315 } }); } catch (e) { } const cc = document.querySelector('#mb .mapboxgl-control-container'); if (cc) $('mbc').appendChild(cc); mbReady = true; mbBusy = false; req(); });
    let nbad = 0; MB.on('error', e => { const er = e && e.error || {}, s = er.status, m = String(er.message || ''); if (s === 401 || s === 403 || /401|403|Forbidden|Unauthorized/i.test(m)) { if (++nbad >= 2 || !mbReady) bad(); } else if (!mbReady) bad(); });
  } catch (e) { bad(); } }, bad);
}
let mbLast = '';
function mbSync() { const wx = (W / 2 - view.x) / view.k, wy = (H / 2 - view.y) / view.k, [lon, lat] = unproj(wx, wy), z = Math.log2(2 * Math.PI * D.proj.scale * view.k / 512), key = W + 'x' + H + ':' + lon.toFixed(7) + ',' + lat.toFixed(7) + ',' + z.toFixed(4);
  if (key === mbLast) return; mbLast = key; const c = MB.getCanvas(); if (c.width !== Math.round(W * devicePixelRatio) || c.height !== Math.round(H * devicePixelRatio)) MB.resize(); MB.jumpTo({ center: [lon, lat], zoom: z }); }
// hypsometric elevation tint (built once from the elevation grid)
const ELEVC = [[-100, [74, 140, 92]], [200, [96, 160, 98]], [500, [148, 176, 104]], [900, [204, 190, 120]], [1400, [196, 150, 92]], [2000, [160, 108, 74]], [2700, [128, 96, 86]], [3300, [210, 205, 205]], [4200, [255, 255, 255]]];
function buildElev() { const q = Q.el; if (!q || IMG.elev) return; const c = document.createElement('canvas'); c.width = q.w; c.height = q.h; const g = c.getContext('2d'), im = g.createImageData(q.w, q.h), o = im.data;
  for (let i = 0; i < q.w * q.h; i++) { const j = i * 4; if (!q.d[j + 3]) continue; const e = q.d[j] * 256 + q.d[j + 1] - 500; let k = 1; while (k < ELEVC.length - 1 && ELEVC[k][0] < e) k++; const [e0, c0] = ELEVC[k - 1], [e1, c1] = ELEVC[k], t = Math.max(0, Math.min(1, (e - e0) / (e1 - e0)));
    o[j] = c0[0] + (c1[0] - c0[0]) * t; o[j + 1] = c0[1] + (c1[1] - c0[1]) * t; o[j + 2] = c0[2] + (c1[2] - c0[2]) * t; o[j + 3] = 255; }
  g.putImageData(im, 0, 0); IMG.elev = c; req(); }
let naT = 0;
function draw() {
  if (!D) return; if (M3ON) { m3Data(); return; } const k = view.k, sat = st.type === 'sat'; hits = [];
  setScreen(); ctx.fillStyle = '#04122a'; ctx.fillRect(0, 0, W, H);
  setWorld(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  P2.nbr.forEach(p => { ctx.fillStyle = '#1b1d22'; ctx.fill(p); ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1 / k; ctx.stroke(p); });
  ctx.fillStyle = '#111113'; ctx.fill(P2.country);
  const mbOn = sat && !mbFail; if (mbOn && !MB) mbInit(); $('mb').classList.toggle('on', mbOn && mbReady);
  if (mbOn && mbReady) { mbSync(); ctx.save(); ctx.clip(P2.country); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000'; ctx.fillRect(-500, -500, 2000, 2200); ctx.restore(); }
  else if (sat) { const vb = VB(), lv = [8]; if (k >= 6) lv.push(11); if (k >= 20) lv.push(13); if (k >= 48) lv.push(14); ctx.save(); ctx.clip(P2.country); ctx.imageSmoothingQuality = 'high';
    const fade = Math.min(1, Math.max(0, (k - kMin() * .9) / (kMin() * .5))); ctx.globalAlpha = .55 + .45 * fade;
    for (const z of lv) for (const s of D.sat) { if (s.z !== z || s.x0 > vb[2] || s.x1 < vb[0] || s.y0 > vb[3] || s.y1 < vb[1]) continue; const im = getSat(s); if (im.complete && im.naturalWidth) ctx.drawImage(im, s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(-500, -500, 2000, 2200); ctx.globalCompositeOperation = 'source-over'; ctx.restore(); }
  ctx.save(); ctx.clip(P2.country);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  if (st.base.elev && IMG.elev) { ctx.globalAlpha = sat ? .55 : .9; ctx.drawImage(IMG.elev, 0, 0, 1000, 1150); ctx.globalAlpha = 1; } else if (st.base.elev) buildElev();
  if (st.base.relief && IMG.relief && k < 11) { ctx.globalAlpha = (sat ? .16 : .75) * Math.min(1, Math.max(0, (11 - k) / 6)); ctx.drawImage(IMG.relief, 0, 0, 1000, 1150); ctx.globalAlpha = 1; }
  if (st.base.geo && IMG.geo) { const fz = Math.max(.35, Math.min(1, 1 - (k - 14) / 40)); ctx.globalAlpha = (sat ? .42 : .8) * fz; ctx.drawImage(IMG.geo, 0, 0, 1000, 1150); ctx.globalAlpha = 1; }
  if (st.base.density && IMG.density) { ctx.globalAlpha = sat ? .85 : .9; if (sat) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(-500, -500, 2000, 2200); } ctx.drawImage(IMG.density, 0, 0, 1000, 1150); ctx.globalAlpha = 1; }
  if (window.EXTRA) window.EXTRA.base(ctx, sat);
  ctx.restore();
  ctx.fillStyle = 'rgba(6,8,12,.82)'; ctx.fill(P2.ws);
  if (st.base.regions) { ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1 / k; ctx.setLineDash([4 / k, 3 / k]); P2.regions.forEach(r => ctx.stroke(r.p)); ctx.setLineDash([]); }
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.4 / k; ctx.stroke(P2.country); ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1 / k; ctx.setLineDash([5 / k, 4 / k]); ctx.stroke(P2.ws); ctx.setLineDash([]);
  const useL1 = L1 && k >= 4.2; if (k >= 3.6 && !L1) loadL1();
  const B = useL1 ? L1 : L0, meta = useL1 ? LN.L1 : LN.L0, ra = roadAlpha();
  if (st.base.rivers && k >= 1.4) strokeClass(B, meta, 'river', 'rgba(64,140,255,.6)', 1, null);
  if (st.master.roads) for (let i = ROADS.length - 1; i >= 0; i--) { const [key, , c, w, mk, dash] = ROADS[i]; if (!st.roads[key] || k < mk || !meta[key]) continue; strokeClass(B, meta, key, c, w * (sat ? 1.1 : 1), dash, i < 2 && k > 6 && !sat, ra); }
  if (st.master.svc) {
    if (st.svc.railbase) { strokeClass(B, meta, 'rail', 'rgba(229,229,234,.4)', 1, null); strokeClass(B, meta, 'rail_construction', C.cyan, 1.4, [6, 5]); }
    if (TR) { if (st.svc.taxi) for (const t of TR.taxis) geoLine(t.geo, TC.taxi, 1.6, { dash: [2, 4], alpha: .85 });
      if (st.svc.bus) for (const b of TR.buses) geoLine(b.geo, TC.bus, freqW(b.perDay) * .9, { alpha: .55 });
      for (const t of TR.trains) { const hs = t.kind === 'hs'; if (hs ? !st.svc.boraq : !st.svc.intercity) continue; geoLine(t.geo, hs ? TC.hs : TC.train, hs ? 4 : freqW(t.perDay), { glow: hs, alpha: hs ? 1 : .9 }); } }
    if (st.svc.tram && k >= 6) { if (L1) strokeClass(L1, LN.L1, 'tram', TC.tram, 3, null); else loadL1(); }
    if (st.svc.citybus && k >= 12) { if (L1) strokeClass(L1, LN.L1, 'bus', TC.cbus, 1.3, null); else loadL1(); } }
  for (const name in overlays) for (const o of overlays[name]) geoLine(o.geo, o.c, o.w || 4, { dash: o.dash, alpha: o.alpha ?? 1, glow: o.glow });
  if (selRegion) { ctx.fillStyle = 'rgba(100,210,255,.12)'; ctx.fill(selRegion.p); ctx.strokeStyle = 'rgba(100,210,255,.9)'; ctx.lineWidth = 2.2 / k; ctx.stroke(selRegion.p); }
  if (selOutline) { ctx.beginPath(); for (const ring of selOutline.p) { ctx.moveTo(ring[0][0], ring[0][1]); for (let i = 1; i < ring.length; i++) ctx.lineTo(ring[i][0], ring[i][1]); ctx.closePath(); }
    ctx.fillStyle = 'rgba(100,210,255,.25)'; ctx.fill('evenodd'); ctx.strokeStyle = C.cyan; ctx.lineWidth = 2.8 / k; ctx.stroke();
    const b = selOutline.b; if ((b[2] - b[0]) * k < 36) { ctx.beginPath(); ctx.arc((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, 24 / k, 0, 7); ctx.setLineDash([4 / k, 3 / k]); ctx.lineWidth = 2 / k; ctx.stroke(); ctx.setLineDash([]); } }
  // ---------- screen space ----------
  setScreen(); const labels = [], vb = VB(), pad = 30 / k, inV = (x, y) => x > vb[0] - pad && x < vb[2] + pad && y > vb[1] - pad && y < vb[3] + pad;
  if (P2.regions && k < 4.5) for (const r of P2.regions) { if (!ctx.isPointInPath || !inV(r.lx, r.ly)) continue; const [sx, sy] = W2S(r.lx, r.ly), on = selRegion === r; labels.push({ x: sx, y: sy, t: r.name.toUpperCase(), pr: on ? 0 : 7, fs: 10.5, fw: 700, col: on ? '#64d2ff' : 'rgba(255,255,255,.62)', c: 1, sp: 1, hit: { o: r, t: 'g', x: sx, y: sy } }); }
  if (st.base.georg && k < 9) for (const g of GEO_LABELS) { if (!inV(g.x, g.y)) continue; const [sx, sy] = W2S(g.x, g.y); labels.push({ x: sx, y: sy, t: g[0], pr: 9, fs: 11 + Math.min(3, k / 2), fw: 600, col: { mtn: 'rgba(220,180,140,.75)', erg: 'rgba(255,200,110,.8)', reg: 'rgba(220,190,150,.6)', oasis: 'rgba(120,230,160,.75)', plain: 'rgba(200,220,150,.55)' }[g[3]], c: 1, it: 1 }); }
  if (k < 6) { const [sx, sy] = W2S(330, 760); if (sx > -200 && sx < W + 200) labels.push({ x: sx, y: sy, t: 'Western Sahara · not covered', pr: 1, fs: 11.5, fw: 600, col: 'rgba(235,235,245,.3)', c: 1 }); }
  // shields + street names
  if (RL && st.master.roads) { const cls = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'];
    if (st.base.shields) for (const s of RL.shields) { const L = s[2][0], ck = cls[s[3]]; if (k < SHK[L] || !st.roads[ck] || !inV(s[0], s[1])) continue; const [sx, sy] = W2S(s[0], s[1]); labels.push({ x: sx, y: sy, t: s[2], pr: 3.5 + s[3] * .3, shield: L, fs: 10, c: 1 }); }
    if (st.base.streets && k >= 40) for (const s of RL.streets) { const minK = s[4] === 3 ? 90 : s[4] === 2 ? 60 : 40; if (k < minK || !inV(s[0], s[1])) continue; const [sx, sy] = W2S(s[0], s[1]); labels.push({ x: sx, y: sy, t: s[2], pr: 7, fs: 10.5, fw: 500, col: 'rgba(235,235,245,.75)', c: 1, rot: s[3] * Math.PI / 180 }); } }
  if (PT && st.master.osm) { for (const q of PT.pts) { const kind = PT.kinds[q[2]]; if (kind === 'place') { if (!st.labels || !q[3].n) continue; const pl = q[3].pl, mk = { city: 4, town: 5, village: 9, suburb: 12, hamlet: 22, neighbourhood: 22, quarter: 20, locality: 26 }[pl] || 30; if (k < mk || !inV(q[0], q[1])) continue;
      const [sx, sy] = W2S(q[0], q[1]); labels.push({ x: sx, y: sy, t: q[3].n, pr: 6 + (mk / 10), fs: pl === 'town' ? 12 : 11, col: 'rgba(235,235,245,.72)', c: 1 }); continue; }
    const cfg = OSMK[kind]; if (!cfg || !st.osm[kind] || k < cfg[2] || !inV(q[0], q[1])) continue; const [sx, sy] = W2S(q[0], q[1]), isS = sel && sel.o === q, r = k > cfg[2] * 3 ? 11 : 9;
    badge(sx, sy, r, cfg[1], emo(q, kind), isS); const h = { x: sx, y: sy, r: r + 5, o: q, t: 'o' }; hits.push(h);
    if ((k > cfg[2] * 1.8 && q[3].n) || isS) labels.push({ x: sx, y: sy, t: q[3].n || cfg[0], pr: isS ? 0 : 8, fs: 11, col: cfg[1], dx: r + 4, hit: h }); } }
  if (st.master.svc && st.svc.air) for (const a of D.airports) { if (unproj(...a.xy)[1] < 27.6667) continue; const [sx, sy] = W2S(...a.xy); badge(sx, sy, 10, '#e5e5ea', '✈️', sel && sel.o === a); const h = { x: sx, y: sy, r: 14, o: a, t: 'a' }; hits.push(h); if (k > 1.2) labels.push({ x: sx, y: sy, t: a.code, pr: 3, fs: 11, col: '#e5e5ea', dx: 13, hit: h }); }
  if (TR && st.master.svc && st.svc.intercity && k >= 2.2) for (const s of Object.values(TR.stations)) { const [sx, sy] = W2S(...s.xy); if (sx < -20 || sy < -20 || sx > W + 20 || sy > H + 20) continue; const big = k > 5, rr = big ? 9 : 5; ctx.beginPath(); ctx.arc(sx, sy, rr, 0, 7); ctx.fillStyle = 'rgba(10,10,14,.9)'; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = TC.train; ctx.stroke(); if (big) { ctx.save(); ctx.translate(sx, sy); ctx.scale(.95, .95); ctx.fillStyle = TC.lab; ctx.fill(TRAINP); ctx.restore(); } const h = { x: sx, y: sy, r: rr + 6, o: s, t: 's' }; hits.push(h); if (k > 5) labels.push({ x: sx, y: sy, t: s.n, pr: 5, fs: 11, col: TC.lab, dx: rr + 4, hit: h }); }
  if (st.master.cats) for (const p of D.pois) { if (!st.cats[p.cat]) continue; const mk = p.kind === 'museum' ? 11 : p.urban ? 4.5 : 0, isS = sel && sel.o === p; if ((k < mk && !isS) || !inV(p.x, p.y)) continue; const [sx, sy] = W2S(p.x, p.y), r = isS ? 14 : 11.5;
    badge(sx, sy, r, CATS[p.cat][1], CATS[p.cat][2], isS, p.kind === 'museum'); const h = { x: sx, y: sy, r: r + 5, o: p, t: 'p' }; hits.push(h);
    if (k > (p.urban ? 16 : 3.2) || isS) labels.push({ x: sx, y: sy, t: p.name, pr: isS ? 0 : 4, fs: 12, col: CATS[p.cat][1], dx: r + 5, hit: h }); }
  if (st.master.cities) { const f = SCH[st.color].f; for (const c of D.cities) { if (!st.tiers[c.tier]) continue; const isS = sel && sel.o === c; if ((k < TIERK[c.tier] && !(c.tier === 4 && k >= 2 && c.dec)) && !isS) continue; if (!inV(c.x, c.y)) continue;
    const [sx, sy] = W2S(c.x, c.y), r = [0, 8, 6, 4.5, 3.6][c.tier] * (isS ? 1.4 : 1);
    if (c.capital) { ctx.beginPath(); ctx.arc(sx, sy, r + 4, 0, 7); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fillStyle = f(c); ctx.fill(); ctx.lineWidth = isS ? 2.5 : 1.6; ctx.strokeStyle = isS ? '#fff' : '#000'; ctx.stroke();
    const h = { x: sx, y: sy, r: r + 6, o: c, t: 'c' }; hits.push(h); const lk = c.tier === 1 ? 0 : c.tier === 2 ? 1.7 : c.tier === 3 ? 5 : 6.5;
    if (k >= lk || isS) labels.push({ x: sx, y: sy, t: c.name, pr: isS ? 0 : c.capital ? .5 : c.tier, fs: [0, 15, 13, 12, 11.5][c.tier], fw: [0, 700, 600, 600, 500][c.tier], col: '#fff', dx: r + 5, hit: h }); } }
  for (const name in overlays) for (const o of overlays[name]) if (o.pts && (o.minK == null || k >= o.minK) && (o.maxK == null || k < o.maxK)) o.pts.forEach((p, i) => { if (!p || !isFinite(p[0])) return; const [sx, sy] = W2S(p[0], p[1]); if (sx < -30 || sy < -30 || sx > W + 30 || sy > H + 30) return; const r = o.r || 9, hi = o.hi === i;
    if (o.ico && window.SVSPRITE) { const sz = (hi ? r + 3 : r) * 2.3; ctx.drawImage(window.SVSPRITE(o.ico), sx - sz / 2, sy - sz / 2, sz, sz); } else {
    ctx.beginPath(); ctx.arc(sx, sy, hi ? r + 3 : r, 0, 7); ctx.fillStyle = o.c; ctx.fill(); ctx.lineWidth = hi ? 3 : 2; ctx.strokeStyle = hi ? '#fff' : '#000'; ctx.stroke(); ctx.fillStyle = o.ink || '#000'; ctx.font = `700 ${Math.round(r * 1.1)}px -apple-system,Inter,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.lab ? o.lab[i] : i + 1, sx, sy + .5); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }
    if (o.names && o.names[i] && (o.nameK == null || k >= o.nameK)) labels.push({ x: sx, y: sy, dx: r + 4, t: o.names[i], pr: o.namePr ?? 3, fs: 12, fw: 650, col: o.nameCol || '#fff' });
    if (o.pick) hits.push({ x: sx, y: sy, r: r + 6, o: { name: o.names ? o.names[i] : String(i + 1), pick: () => o.pick(i), kind: o.kind || 'Itinerary' }, t: 'ov' }); });
  if (false) for (const w of WILD) { const [x, y] = proj(w.lon, w.lat); if (!inV(x, y)) continue; const [sx, sy] = W2S(x, y); badge(sx, sy, 10, w.c, w.e); if (k > 5) labels.push({ x: sx, y: sy, t: w.n, pr: 6.5, fs: 11, col: '#ffe7a8', dx: 14 }); }
  labels.sort((a, b) => a.pr - b.pr); const placed = [], shSeen = {}; let shN = 0;
  for (const L of labels) { const t = clean(L.t); if (!t) continue;
    if (L.shield) { ctx.font = `700 ${L.fs}px -apple-system,Inter,sans-serif`; const w = ctx.measureText(t).width + 9, h = 15, x = L.x - w / 2, y = L.y - h / 2, bx = [x - 2, y - 2, x + w + 2, y + h + 2];
      if (placed.some(q => bx[0] < q[2] && bx[2] > q[0] && bx[1] < q[3] && bx[3] > q[1])) continue; const seen = shSeen[t] || (shSeen[t] = []); if (seen.some(p => Math.hypot(p[0] - L.x, p[1] - L.y) < 260)) continue; if (shN++ > 26) continue; seen.push([L.x, L.y]); placed.push(bx); const [bg, fg] = SHC[L.shield];
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 4) : ctx.rect(x, y, w, h); ctx.fillStyle = bg; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.stroke(); ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, L.x, L.y + .5); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; continue; }
    ctx.font = `${L.it ? 'italic ' : ''}${L.fw || 500} ${L.fs}px -apple-system,BlinkMacSystemFont,Inter,sans-serif`; const w = ctx.measureText(t).width;
    if (L.rot) { const c = Math.abs(Math.cos(L.rot)), s = Math.abs(Math.sin(L.rot)), bw = w * c + L.fs * s, bh = w * s + L.fs * c, bx = [L.x - bw / 2, L.y - bh / 2, L.x + bw / 2, L.y + bh / 2];
      if (placed.some(q => bx[0] < q[2] && bx[2] > q[0] && bx[1] < q[3] && bx[3] > q[1])) continue; placed.push(bx); ctx.save(); ctx.translate(L.x, L.y); ctx.rotate(L.rot); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(t, -w / 2, 3.5); ctx.fillStyle = L.col; ctx.fillText(t, -w / 2, 3.5); ctx.restore(); continue; }
    const x = L.x + (L.c ? -w / 2 : L.dx), y = L.y + (L.c ? 4 : L.fs * .36), bx = [x - 2, y - L.fs, x + w + 2, y + 4];
    if (placed.some(q => bx[0] < q[2] && bx[2] > q[0] && bx[1] < q[3] && bx[3] > q[1])) continue; placed.push(bx);
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(0,0,0,.9)'; ctx.lineJoin = 'round'; ctx.strokeText(t, x, y); ctx.fillStyle = L.col; ctx.fillText(t, x, y);
    if (L.hit) hits.push({ rect: bx, o: L.hit.o, t: L.hit.t, x: L.hit.x, y: L.hit.y }); }
  if (measure && measure.pts.length) { const P = measure.pts.map(p => W2S(p[0], p[1])); ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff'; ctx.setLineDash([7, 5]); ctx.stroke(); ctx.setLineDash([]);
    let acc = 0; P.forEach((p, i) => { if (i) acc += mkm(measure.pts[i - 1], measure.pts[i]); ctx.beginPath(); ctx.arc(p[0], p[1], 5, 0, 7); ctx.fillStyle = i ? '#fff' : C.blue; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#000'; ctx.stroke();
      if (i) { const t = acc < 1 ? Math.round(acc * 1000) + ' m' : acc.toFixed(acc < 10 ? 2 : 1) + ' km'; ctx.font = '600 11.5px -apple-system,Inter,sans-serif'; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(0,0,0,.9)'; ctx.strokeText(t, p[0] + 9, p[1] - 8); ctx.fillStyle = '#fff'; ctx.fillText(t, p[0] + 9, p[1] - 8); } }); }
  const now = performance.now(); if (now - naT > 250) { naT = now; markNA(); }
}
const emo = (q, kind) => { const d = q[3]; return OSUB[d.tt] || OSUB[d.am] || OSUB[d.sh] || OSMK[kind][3]; };
function badge(x, y, r, col, e, isSel, square) { const R = isSel ? r * 1.3 : r; ctx.beginPath(); if (square) { const s = R * .95; ctx.roundRect ? ctx.roundRect(x - s, y - s, 2 * s, 2 * s, 5) : ctx.rect(x - s, y - s, 2 * s, 2 * s); } else ctx.arc(x, y, R, 0, 7);
  ctx.fillStyle = 'rgba(20,20,22,.78)'; ctx.fill(); ctx.lineWidth = isSel ? 2.6 : 1.6; ctx.strokeStyle = isSel ? '#fff' : col; ctx.stroke();
  ctx.font = `${Math.round(R * 1.1)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, x, y + 1); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; }

// ================= hover / tap =================
const hitAt = (x, y) => { let best = null, bd = 1e9; for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (h.rect) { const b = h.rect; if (x >= b[0] - 2 && x <= b[2] + 2 && y >= b[1] - 2 && y <= b[3] + 2 && bd > 50) { bd = 50; best = h; } continue; } const d = Math.hypot(h.x - x, h.y - y); if (d <= h.r && d < bd) { bd = d; best = h; } } return best; };
const regionAt = (wx, wy) => { if (!P2.regions) return null; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); let f = null; for (const r of P2.regions) if (ctx.isPointInPath(r.p, wx, wy)) { f = r; break; } ctx.restore(); return f; };
const qAt = (q, wx, wy) => { if (!q) return null; const x = Math.floor(wx / 1000 * q.w), y = Math.floor(wy / 1150 * q.h); if (x < 0 || y < 0 || x >= q.w || y >= q.h) return null; const i = (y * q.w + x) * 4; return [q.d[i], q.d[i + 1], q.d[i + 2], q.d[i + 3]]; };
const densAt = (wx, wy) => { const v = qAt(Q.den, wx, wy); if (!v || !v[0]) return null; return Math.pow(10, v[0] / 255 * 6 - 1); };
const lcAt = (wx, wy) => { const v = qAt(Q.lc, wx, wy); if (!v || !v[0] || !Q.lcmeta) return null; return { a: Q.lcmeta.cls[v[0] - 1], b: v[2] ? Q.lcmeta.cls[v[2] - 1] : null, s: Math.round(v[1] / 255 * 100) }; };
const nameOf = h => clean(h.t === 'o' ? (h.o[3].n || OSMK[PT.kinds[h.o[2]]][0]) : h.t === 'a' ? h.o.name + ' Airport (' + h.o.code + ')' : h.t === 's' ? h.o.n + ' station' : h.o.name);
const kindOf = h => h.t === 'c' ? TIERS[h.o.tier].replace(/s? \(.*|s$/, '') : h.t === 'p' ? CATS[h.o.cat][0] : h.t === 'o' ? OSMK[PT.kinds[h.o[2]]][0] : h.t === 'a' ? 'Airport' : h.t === 's' ? 'ONCF train station' : 'Your itinerary · ' + h.o.when;
const llOf = h => { const o = h.o; if (h.t === 'o') { const [lon, lat] = unproj(o[0], o[1]); return [lat, lon]; } if (h.t === 's') return [o.ll[1], o.ll[0]]; if (o.lat != null) return [o.lat, o.lon]; if (o.xy) { const [lon, lat] = unproj(...o.xy); return [lat, lon]; } return null; };
const xyOf = h => { const o = h.o; return h.t === 'o' ? [o[0], o[1]] : (h.t === 'a' || h.t === 's' || h.t === 'r') ? o.xy : [o.x, o.y]; };
const altOf = h => { if (h.t === 'c' && h.o.elev != null) return h.o.elev; if (h.t === 'o' && h.o[3].ele) return +h.o[3].ele; const ll = llOf(h); return ll ? elevAt(ll[0], ll[1]) : null; };
const ft = m => m == null ? null : Math.round(m * 3.281);
const mkm = (p, q) => { const [a, b] = unproj(p[0], p[1]), [c, d] = unproj(q[0], q[1]); return hav(a, b, c, d); };
const onHover = (x, y) => { if (measure) { $('tip').style.display = 'none'; return; } const h = hitAt(x, y), tip = $('tip');
  if (h && h.t === 'ov') { tip.innerHTML = `<b>${esc(h.o.name)}</b><span>${esc(h.o.kind)}</span>`; tip.style.display = 'block'; tip.style.left = Math.min(x + 14, W - 280) + 'px'; tip.style.top = (y + 14) + 'px'; cv.style.cursor = 'pointer'; return; }
  if (h && h.t !== 'r') { const ll = llOf(h), el = altOf(h), cl = ll ? climAt(ll[0], ll[1], el) : null;
    tip.innerHTML = `<b>${esc(nameOf(h))}</b><span>${esc(kindOf(h))}</span><br><span>${el != null ? fmt(ft(Math.max(0, el))) + ' ft' : ''}${cl ? ` · Dec ${Math.round(cl.hi)}° / ${Math.round(cl.lo)}° · avg ${Math.round(cl.av)}°C` : ''}</span>`;
    tip.style.display = 'block'; tip.style.left = Math.min(x + 14, W - 280) + 'px'; tip.style.top = (y + 14) + 'px'; cv.style.cursor = 'pointer'; }
  else { tip.style.display = 'none'; cv.style.cursor = ''; } };
let tapN = 0;
const onTap = (x, y, pt) => { const now = performance.now(); if (measure) { measure.pts.push([(x - view.x) / view.k, (y - view.y) / view.k]); measureUI(); req(); return; }
  if (pt !== 'mouse') { tapN = now - lastTap < 320 ? tapN + 1 : 1; lastTap = now; if (tapN === 3) { home(); tapN = 0; return; } if (tapN === 2) { zoomAnim(2, x, y); return; } }
  const h = hitAt(x, y); if (h && h.t === 'ov') { h.o.pick(); return; } if (h) { if (h.t === 'r') { const c = D.cities.find(c => h.o.name.startsWith(c.name.split(' ')[0])); if (c) { openSel({ t: 'c', o: c }); return; } } openSel(h); return; }
  const wx = (x - view.x) / view.k, wy = (y - view.y) / view.k;
  if (OUT && view.k > 8) { const f = outlineAt(wx, wy); if (f) { openSel({ t: 'f', o: f }); return; } } else if (view.k > 8) loadOut();
  const inMA = (() => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const r = P2.country ? ctx.isPointInPath(P2.country, wx, wy) : true; ctx.restore(); return r; })();
  if (!inMA && !MOBILE()) { if (sel) { sel = null; selOutline = null; selRegion = null; fromPage = null; renderHome(); } setLcol(1); return; } // outside Morocco: tuck the sidebar away
  if (sel) closePanel(); }; // empty map just dismisses the card; regions open from their name labels

// ================= outlines =================
const inPoly = (x, y, ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const outlineAt = (x, y, maxA = 60) => { let best = null; for (const f of OUT) { const b = f.b; if (x < b[0] || x > b[2] || y < b[1] || y > b[3] || f.a > maxA) continue; if (f.p.some(r => inPoly(x, y, r)) && (!best || f.a < best.a)) best = f; } return best; };
async function findOutline(h) { await loadOut(); if (!OUT) return null; const [x, y] = xyOf(h), nm = norm(nameOf(h).replace(/ \(.*\)$/, '').replace(/ (station|airport)$/i, ''));
  const cand = OUT.filter(f => x >= f.b[0] - .6 && x <= f.b[2] + .6 && y >= f.b[1] - .6 && y <= f.b[3] + .6);
  if (h.t === 'c') { const ok = cand.filter(f => /^(p:|adm)/.test(f.k) && (f.nk.includes(nm.slice(0, 5)) || nm.includes(f.nk.slice(0, 5))) && f.a > .3); ok.sort((a, b) => Math.abs(Math.log(a.a / (h.o.pop ? h.o.pop / 4000 : 5))) - Math.abs(Math.log(b.a / (h.o.pop ? h.o.pop / 4000 : 5)))); return ok[0] || null; }
  const byName = cand.filter(f => f.nk && nm && (f.nk.includes(nm.slice(0, 7)) || nm.includes(f.nk.slice(0, 7))) && !/^(p:|adm)/.test(f.k));
  const contain = cand.filter(f => !/^(adm|p:city|p:town)/.test(f.k) && f.a < 40 && f.p.some(r => inPoly(x, y, r)));
  const pool = byName.length ? byName : contain; pool.sort((a, b) => a.a - b.a); return pool[0] || null; }

// ================= sun =================
function sun(lat, lon, date = new Date(Date.UTC(2026, 11, 21))) { const rad = Math.PI / 180, n = Math.floor((date - Date.UTC(date.getUTCFullYear(), 0, 0)) / 864e5), g = 2 * Math.PI / 365 * (n - 1);
  const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2 * g) - .040849 * Math.sin(2 * g)), dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec)) / rad, rise = 720 - 4 * (lon + ha) - eq + 60, set = 720 - 4 * (lon - ha) - eq + 60;
  const f = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`; return { rise: f(rise), set: f(set), day: (set - rise) / 60 }; }

// ================= money =================
const money = (mad, { per = '', lo } = {}) => { if (mad == null || isNaN(mad)) return '—'; const fx = TR ? TR.fx : 6.979, cad = mad / fx, both = st.cur === 'BOTH';
  const c = v => 'C$' + (v >= 100 ? Math.round(v).toLocaleString('en-CA') : v.toFixed(v < 10 ? 2 : 0));
  if (lo != null) { const a = c(lo / fx).replace('C$', ''); return `C$${a}–${c(cad).replace('C$', '')}${per}` + (both ? ` · ${fmt(lo)}–${fmt(mad)} MAD` : ''); }
  return c(cad) + per + (both ? ` · ${fmt(mad)} MAD` : ''); };
const cadRange = (a, b, per = '') => { const fx = TR ? TR.fx : 6.979; return `C$${fmt(a)}–${fmt(b)}${per}` + (st.cur === 'BOTH' ? ` · ${fmt(a * fx)}–${fmt(b * fx)} MAD` : ''); };

// ================= panel =================
const scoreCol = n => n >= 75 ? C.green : n >= 62 ? C.yellow : C.red;
const LAYIC = '<svg class="lay" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/></svg>';
// lay = state path the tile switches on the map (population → density map, altitude → elevation map, landscape → zones)
const tile = (label, col, val, unit, sub, pct, lay) => { const inner = `<div class="tl" style="color:${col}">${esc(label)}</div><div class="tv">${val}${unit ? `<small>${esc(unit)}</small>` : ''}</div>${sub ? `<div class="ts">${esc(sub)}</div>` : ''}${pct != null ? `<div class="bar"><i style="width:${Math.max(3, Math.min(100, pct))}%;background:${col}"></i></div>` : ''}`;
  return lay ? `<button class="tile" data-tl="${lay}" aria-pressed="${!!getP(lay)}" title="Show or hide this layer on the map">${LAYIC}${inner}</button>` : `<div class="tile">${inner}</div>`; };
const act = (href, icon, label, p) => `<a class="act${p === 1 ? ' p' : p ? ' ' + p : ''}" href="${href}" target="_blank" rel="noopener">${icon || ''}${esc(label)}</a>`;
const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);
const galKey = h => h.t === 'c' ? 'c:' + h.o.name : h.t === 'p' ? 'p:' + h.o.name : h.t === 's' ? 's:' + h.o.n : h.t === 'a' ? 'a:' + h.o.code : h.t === 'o' ? 'o:' + h.o.i : null;
// Gallery photos ship as base64 packs (gp/NN.json) to stay under the artifact file cap; resolved to blob URLs on demand.
const GPK = new Map(), GURL = new Map(), GBLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
function gsrc(f) { if (!/^g\/\d\d_/.test(f)) return `src="${esc(f)}"`; const u = GURL.get(f); return u ? `src="${u}"` : `data-gp="${esc(f)}" src="${GBLANK}"`; }
function gpack(n) { let p = GPK.get(n); if (!p) { p = fetch(`gp/${n}.json`).then(r => r.json()).then(d => { for (const [k, b] of Object.entries(d)) { const s = atob(b), u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); GURL.set(k, URL.createObjectURL(new Blob([u8], { type: 'image/jpeg' }))); } }).catch(() => GPK.delete(n)); GPK.set(n, p); } return p; }
function ghydrate(root) { const imgs = (root || document).querySelectorAll('img[data-gp]'); for (const im of imgs) { const f = im.dataset.gp; const u = GURL.get(f); if (u) { im.src = u; im.removeAttribute("data-gp"); continue; } gpack(f.slice(2, 4)).then(() => { const v = GURL.get(f); if (v && im.dataset.gp === f) { im.src = v; im.removeAttribute("data-gp"); } }); } }
new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches && n.matches('img[data-gp]')) ghydrate(n.parentNode); else if (n.querySelector && n.querySelector('img[data-gp]')) ghydrate(n); } }).observe(document.documentElement, { childList: true, subtree: true });
function gallery(h) { const k = galKey(h), g = k && GAL[k]; let ph = g ? g.ph : []; if (!ph.length && k && PH[k]) ph = [{ f: PH[k].f, by: PH[k].by, lic: PH[k].lic, src: PH[k].src }]; if (!ph.length) return '';
  return `<div class="gal"><div class="gtrack" id="gtr">${ph.map((p, i) => `<img ${gsrc(p.f)} alt="${esc(p.d || '')}" loading="${i ? 'lazy' : 'eager'}" data-i="${i}">`).join('')}</div>${ph.length > 1 ? `<button class="gnav l" data-g="-1" aria-label="Previous photo">${SVG.chevL}</button><button class="gnav r" data-g="1" aria-label="Next photo">${SVG.chevR}</button><div class="gdots">${ph.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}</div>
  <div class="pcred" id="gcred">Photo 1/${ph.length}: ${esc(ph[0].by)} · ${esc(ph[0].lic)} · <a href="${esc(ph[0].src)}" target="_blank" rel="noopener">Wikimedia Commons</a></div>`; }
function wireGallery(h) { const tr = $('gtr'); if (!tr) return; const k = galKey(h), ph = (GAL[k] && GAL[k].ph) || [PH[k]]; const upd = () => { const i = Math.round(tr.scrollLeft / tr.clientWidth); tr.parentElement.querySelectorAll('.gdots i').forEach((d, j) => d.classList.toggle('on', j === i)); const p = ph[i]; if (p) $('gcred').innerHTML = `Photo ${i + 1}/${ph.length}: ${esc(p.by)} · ${esc(p.lic)} · <a href="${esc(p.src)}" target="_blank" rel="noopener">Wikimedia Commons</a>`; };
  tr.addEventListener('scroll', () => { clearTimeout(tr._t); tr._t = setTimeout(upd, 80); }); tr.parentElement.querySelectorAll('[data-g]').forEach(b => b.onclick = () => tr.scrollBy({ left: +b.dataset.g * tr.clientWidth, behavior: 'smooth' })); }
const bookingURL = (q, dates, cheap = true) => { const [ci, co] = dates || ['2026-12-20', '2026-12-21']; const f = cheap ? '&nflt=' + encodeURIComponent('price=CAD-min-50-1;review_score=70') : ''; return `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(q)}&checkin=${ci}&checkout=${co}&group_adults=2&no_rooms=1&group_children=0&selected_currency=CAD${f}`; };
const bookLinks = (city, dates) => { const [ci, co] = dates || ['2026-12-20', '2026-12-21']; return `<div class="links"><a href="${bookingURL(city + ', Morocco', dates)}" target="_blank" rel="noopener">Booking.com · under C$50 · 7+ score</a><a href="${bookingURL(city + ', Morocco', dates, false)}" target="_blank" rel="noopener">All Booking.com</a><a href="https://www.google.com/travel/hotels?q=${encodeURIComponent('hotels in ' + city + ' Morocco')}" target="_blank" rel="noopener">Google Hotels</a><a href="https://www.airbnb.com/s/${encodeURIComponent(city + '--Morocco')}/homes?checkin=${ci}&checkout=${co}&adults=2&min_bedrooms=1&min_beds=2" target="_blank" rel="noopener">Airbnb · 1 bedroom · 2 beds</a></div><div class="src">Prefilled: 2 adults, 1 room, ${ci} → ${co}, C$. Tick "Twin beds" on Booking.com.</div>`; };
const reddit = n => `<div class="links"><a href="${gsearch(n + ' Morocco reddit')}" target="_blank" rel="noopener">${esc(n)} reddit</a><a href="${gsearch(n + ' travel tips reddit')}" target="_blank" rel="noopener">Travel tips</a><a href="${gsearch(n + ' things to do reddit')}" target="_blank" rel="noopener">Things to do</a><a href="${gsearch(n + ' Morocco food reddit')}" target="_blank" rel="noopener">Food</a><a href="${gsearch(n + ' Morocco tripadvisor')}" target="_blank" rel="noopener">Tripadvisor</a></div>`;
const nearby = (x, y, radKm, kinds) => { if (!PT) return []; const r = radKm * D.unitsPerKm, out = []; for (const q of PT.pts) { const kind = PT.kinds[q[2]]; if (!kinds.includes(kind)) continue; const d = Math.hypot(q[0] - x, q[1] - y); if (d < r) out.push([d / D.unitsPerKm, q]); } return out.sort((a, b) => a[0] - b[0]); };
const nearList = (arr, max) => `<div class="near">${arr.slice(0, max).map(([d, q]) => { const k = PT.kinds[q[2]], dd = q[3]; return `<button data-oi="${q.i}"><span>${emo(q, k)} ${esc(dd.n || OSMK[k][0])}${dd.intl ? ' <span class="pill" style="background:rgba(10,132,255,.25);color:#64d2ff">' + esc(dd.intl.replace(/^./, c => c.toUpperCase())) + '</span>' : ''}${dd.apt ? ' <span class="pill">' + esc(dd.apt) + ' airport</span>' : ''}</span><small>${d.toFixed(1)} km</small></button>`; }).join('')}</div>`;
const nearestCity = (x, y) => { let b = null, bd = 1e9; for (const c of D.cities) { const d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; b = c; } } return bd < 40 * D.unitsPerKm ? b : null; };
const SECDEF = { wild: 1, scores: 1, stay: 1, trans: 1, food: 0, rev: 0, car: 0, near: 0, svc: 1, book: 1, hist: 1, econ: 0 };
// region economy block (HCP regional accounts + Global Data Lab HDI); used on region and city cards
const regOfC = c => { if (c._reg === undefined && P2.regions) c._reg = regionAt(c.x, c.y) || null; return c._reg; };
const inReg = (c, r) => regOfC(c) === r;
const econRows = r => { if (!ECON || !r) return ''; const e = ECON.regions[r.iso]; if (!e) return ''; const pc = e.gdppc || (e.share ? Math.round(e.share / 100 * 1479.76e9 / r.pop) : null), natl = 40508;
  const pcc = pc == null ? '#fff' : pc >= natl * 1.15 ? C.green : pc >= natl * .8 ? C.yellow : C.red, hc = e.hdi[0] >= .72 ? C.green : e.hdi[0] >= .70 ? C.yellow : C.red;
  return `<div class="card">${e.share ? `<div class="row"><span>Share of Morocco's GDP</span><span><b>${e.share}%</b></span></div>` : ''}${pc ? `<div class="row"><span>GDP per person (2023)</span><span><b style="color:${pcc}">${e.gdppc ? '' : '≈ '}MAD ${fmt(pc)}</b><br><small style="color:var(--sub)">≈ ${money(pc).split(' ·')[0]} · national MAD 40,508</small></span></div>` : ''}
   <div class="row"><span>Human Development Index</span><span><b style="color:${hc}">≈ ${e.hdi[0].toFixed(3)}</b><br><small style="color:var(--sub)">${esc(e.hdi[1])} zone · Morocco 0.710</small></span></div>${e.cons ? `<div class="row"><span>Household spending / person</span><span>MAD ${fmt(e.cons)} / yr<br><small style="color:var(--sub)">national MAD 24,092</small></span></div>` : ''}
   <div class="row"><span>Economy</span><span style="max-width:64%;text-align:left">${esc(e.econ)}</span></div><div class="row"><span>Politics</span><span style="max-width:64%;text-align:left">Elected regional council; wali appointed by the King</span></div></div><p class="src">${esc(ECON.regionsNote)}</p>`; };
const histBlock = (name, extra) => { const t = ECON && (ECON.cities[name] || ECON.cities[Object.keys(ECON.cities).find(k => norm(k).slice(0, 7) === norm(name).slice(0, 7))]); return t || extra ? `<p style="margin:6px 0 4px;font-size:13.5px;line-height:1.5">${esc(t || extra)}</p><p class="src">Short summary by Claude from well-established history; <a href="${wiki(name)}" target="_blank" rel="noopener">read more on Wikipedia</a>.</p>` : ''; };
const sec = (id, title, body) => body ? `<details class="cs" data-sec="${id}" ${(st.ui.open[id] ?? SECDEF[id]) ? 'open' : ''}><summary>${esc(title)}</summary>${body}</details>` : '';
const descBlock = t => t ? `<p class="desc ${st.ui.desc ? '' : 'clamp'}">${t}</p><button class="more" data-desc>${st.ui.desc ? 'Show less' : 'More'}</button>` : '';
const transportHere = c => { if (!TR) return ''; const nm = norm(c.name).slice(0, 5), trs = [], bs = [];
  for (const t of TR.trains) for (const [s] of t.stops) { const S = TR.stations[s]; if (Math.hypot(S.xy[0] - c.x, S.xy[1] - c.y) < 12 * D.unitsPerKm) { trs.push(t); break; } }
  for (const b of TR.buses) if (norm(b.a).startsWith(nm) || norm(b.b).startsWith(nm)) bs.push(b);
  if (!trs.length && !bs.length) return '';
  return `${trs.map(t => `<div class="row"><span>${esc(t.name)}</span><span>${t.perDay}/day</span></div>`).join('')}${bs.map(b => `<div class="row"><span>Bus ${esc(b.a)} ↔ ${esc(b.b)}</span><span>${money(b.fare[1], { lo: b.fare[0] })} · ${Math.floor(b.min / 60)}h${String(b.min % 60).padStart(2, '0')} · ${b.perDay}/day</span></div>`).join('')}
   <div class="links"><button data-plan="from">Plan a trip from here</button><button data-plan="to">Plan a trip to here</button></div>`; };
const foodFor = c => { if (!LGX) return ''; const reg = LGX.food.regions[c.region] || LGX.food.regions[Object.keys(LGX.food.regions).find(k => norm(k).slice(0, 6) === norm(c.region || '').slice(0, 6))] || [];
  let donut = ''; if (PT) { const cnt = {}; for (const [, q] of nearby(c.x, c.y, 6, ['food'])) { const cu = (q[3].cu || (q[3].am === 'cafe' ? 'café' : q[3].am === 'fast_food' ? 'fast food' : 'Moroccan / unlabelled')).split(';')[0].replace(/_/g, ' '); cnt[cu] = (cnt[cu] || 0) + 1; }
    const arr = Object.entries(cnt).sort((a, b) => b[1] - a[1]), cols = [C.orange, C.yellow, C.green, C.teal, C.blue, C.purple, C.pink, C.gray];
    if (arr.length) { const top = arr.slice(0, 7).map(([l, v], i) => ({ l, v, c: cols[i] })); const rest = arr.slice(7).reduce((a, x) => a + x[1], 0); if (rest) top.push({ l: 'other', v: rest, c: C.gray }); donut = `<div class="card" style="margin-top:8px">${CH.donut(top, { size: 120, label: arr.reduce((a, x) => a + x[1], 0), sub: 'places' })}<div class="src">Restaurants + cafés within 6 km by cuisine tag.</div></div>`; } }
  return `<div class="links">${reg.map(d => `<a href="${gsearch(d + ' ' + c.name)}" target="_blank" rel="noopener">${esc(d)}</a>`).join('')}</div>${donut}<p class="src">${esc(LGX.food.veg)}</p>`; };
const climTiles = (lat, lon, el, wr) => { const cl = climAt(lat, lon, el); if (!cl || !isFinite(cl.hi) || !isFinite(cl.lo) || !isFinite(cl.av)) return ''; return tile('Late December', C.orange, `${Math.round(cl.hi)}° / ${Math.round(cl.lo)}°`, 'C', `high / low · average ${Math.round(cl.av)}°C · coldest night ${Math.round(cl.cold)}°`, null) +
  tile('Rain, Dec 15–31', C.cyan, cl.rd.toFixed(1), 'days', `${Math.round(cl.mm)} mm in those 17 days`, cl.rd / 8 * 100); };
const layerToggle = h => { let lab, on, fn; const o = h.o;
  if (h.t === 'c') { lab = TIERS[o.tier]; on = st.tiers[o.tier] && st.master.cities; fn = () => { st.master.cities = 1; st.tiers[o.tier] = on ? 0 : 1; }; }
  else if (h.t === 'p') { lab = CATS[o.cat][0]; on = st.cats[o.cat] && st.master.cats; fn = () => { st.master.cats = 1; st.cats[o.cat] = on ? 0 : 1; }; }
  else if (h.t === 'o') { const k = PT.kinds[o[2]]; lab = OSMK[k][0]; on = st.osm[k] && st.master.osm; fn = () => { st.master.osm = 1; st.osm[k] = on ? 0 : 1; }; }
  else if (h.t === 's') { lab = 'Intercity trains + stations'; on = st.svc.intercity; fn = () => { st.svc.intercity = on ? 0 : 1; }; }
  else if (h.t === 'a') { lab = 'Airports'; on = st.svc.air; fn = () => { st.svc.air = on ? 0 : 1; }; }
  else return ''; APP._lt = fn; return `<div class="lt"><span>Show <b>${esc(lab)}</b> on map</span><button class="sw2" role="switch" aria-checked="${!!on}" data-lt aria-label="Toggle ${esc(lab)}"></button></div>`; };
async function openSel(h, opts = {}) { if (page !== 'map') { fromPage = page; setPage('map'); } else if (!opts.keepBack) fromPage = null;
  sel = h; const p = $('panel'); let html = ''; const o = h.o; selOutline = null; selRegion = null; if (st.ui.lcol) { st.ui.lcol = 0; save(); applyBody(); }
  const ll = llOf(h), el = h.t === 'g' ? null : altOf(h), hdr = (title, kick) => `${back}<div class="ph"><div><h1>${esc(title)}</h1><div class="kicker">${kick}</div></div><button class="x" data-close aria-label="Close">${SVG.x}</button></div>`;
  const altTile = el != null ? tile('Altitude', C.indigo, fmt(ft(Math.max(0, el))), 'ft', `${fmt(Math.max(0, el))} m`, Math.max(0, el) / 2400 * 100, 'base.elev') : '';
  const ytq = h.t === 'g' ? o.name + ' Morocco' : nameOf(h) + ' Morocco';
  const acts = (q, extra = '') => ll ? `<div class="acts"><button class="act p" data-dir>${SVG.dir}Directions</button>${act(gm(q), SVG.pin, 'Google Maps')}${act(yt(ytq), SVG.play, 'YouTube', 'yt')}${extra}${act(gpin(ll[0], ll[1]), '', 'Exact pin')}</div>` : '';
  const back = fromPage && fromPage !== 'map' ? `<button class="back" data-back>${SVG.chevL}${esc(PAGEN[fromPage] || 'Back')}</button>` : '';
  if (h.t === 'c') { const c = o, hot = D.hotels[c.name], dates = STAYD[c.name], sc = c.sc, sn = sun(c.lat, c.lon), g = GAL['c:' + c.name], art = (g && g.art) || (PH['c:' + c.name] && PH['c:' + c.name].article) || wiki(c.name);
    const desc = [c.known && `<b>Known for</b> ${esc(c.known)}.`, c.vibe && `<b>Vibe</b> ${esc(c.vibe)}.`, c.note && esc(c.note), c.caution && c.caution !== '—' && `<b>Watch for</b> ${esc(c.caution)}.`].filter(Boolean).join(' ');
    html = gallery(h) + `<div class="pin">${hdr(c.name, `${esc(TIERS[c.tier].replace(/ \(.*/, ''))}${c.region ? ' · ' + esc(c.region) : ''}${c.capital ? ' · Capital' : ''}`)}${descBlock(desc)}
    <div class="tiles">${c.pop ? tile('Population', C.blue, fmt(c.pop), '', `#${c.rank} of ${D.popCount} towns`, Math.log10(c.pop) / 6.6 * 100, 'base.density') : ''}${altTile}${(() => { const lc = lcAt(c.x, c.y); return lc ? tile('Landscape', C.green, esc(LCN[lc.a].split(' (')[0]), '', lc.b && lc.s < 85 ? 'edging into ' + LCN[lc.b].split(' (')[0].toLowerCase() : 'around the town', null, 'base.geo') : ''; })()}${climTiles(c.lat, c.lon, el)}
    ${tile('Daylight, Dec 21', C.yellow, sn.day.toFixed(1), 'h', `sunrise ${sn.rise} · sunset ${sn.set}`, sn.day / 14 * 100)}${c.eng ? tile('English', scoreCol(c.eng[0]), c.eng[0], '/100', c.eng[1], c.eng[0]) : ''}
    ${c.room ? tile('Twin room', c.room >= 100 ? C.red : c.room >= 75 ? C.yellow : C.green, money(c.room * TR.fx).split(' ·')[0], '/night', 'mid-range estimate', c.room / 150 * 100) : ''}${c.crowd ? tile('Holiday crowds', [0, C.green, C.yellow, C.red][c.crowd], ['', 'Quiet', 'Busy', 'Peak'][c.crowd], '', 'Dec 24 – Jan 1', c.crowd / 3 * 100) : ''}</div>
    ${acts(c.name + ', Morocco', act(art, SVG.ext, 'Wikipedia') + act(bookingURL(c.name + ', Morocco', dates), SVG.ext, 'Hotels < C$50') + act(gsearch(c.name + ' Morocco reddit'), SVG.ext, 'Reddit'))}
    ${sec('scores', 'Scores', sc ? `<div class="card">${CH.radar([{ l: 'Safety', v: sc.safety }, { l: 'Clean', v: sc.clean }, { l: 'Getting around', v: sc.around }, { l: 'English', v: sc.english }, { l: 'OK at night', v: sc.night }, { l: 'Low hassle', v: 100 - sc.hassle }], { c: scoreCol(sc.safety) })}<div class="src">Judgement scores 0-100 (hassle inverted).</div></div>` : '')}
    ${sec('stay', 'Where to stay · 2 adults, 1 room', (hot ? `<div class="card">${CH.ranges([{ l: 'Budget', a: hot.b[0], b: hot.b[1], c: C.green, s: cadRange(hot.b[0], hot.b[1]).split(' ·')[0] }, { l: 'Mid-range', a: hot.m[0], b: hot.m[1], c: C.yellow, s: cadRange(hot.m[0], hot.m[1]).split(' ·')[0] }, { l: 'Upscale', a: hot.u[0], b: hot.u[1], c: C.orange, s: cadRange(hot.u[0], hot.u[1]).split(' ·')[0] }], { lw: 80 })}${st.cur === 'BOTH' ? `<div class="src">MAD: ${fmt(hot.b[0] * TR.fx)}–${fmt(hot.b[1] * TR.fx)} · ${fmt(hot.m[0] * TR.fx)}–${fmt(hot.m[1] * TR.fx)} · ${fmt(hot.u[0] * TR.fx)}–${fmt(hot.u[1] * TR.fx)}</div>` : ''}${hot.note ? `<p class="src" style="color:#ffd60a">${esc(hot.note)}</p>` : ''}<div class="src">Researched estimate per night: ${hot.src.map(s => `<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join(' · ')}</div></div>` : c.room ? `<p>Mid-range twin about <b>${money(c.room * TR.fx)}</b>/night (sheet estimate).</p>` : '') + bookLinks(c.name.replace(' village', ''), dates))}
    ${sec('trans', 'Getting here and away', transportHere(c))}${sec('food', 'Food', foodFor(c))}${sec('rev', 'Reviews and tips', reddit(c.name) + '<p class="src">Reviews open in Google, Reddit or Tripadvisor; I can\'t embed them.</p>')}
    ${sec('hist', 'History', histBlock(c.name, (() => { const r = regOfC(c); return r && ECON && ECON.regions[r.iso] ? ECON.regions[r.iso].hist : ''; })()))}${sec('econ', `Economy and society · ${c.region || 'region'}`, econRows(regOfC(c)))}
    ${sec('car', 'Car rental nearby', '<div id="ncar"><p class="src">Loading…</p></div>')}${sec('near', 'Nearby', '<div id="nmisc"></div>')}${layerToggle(h)}</div>`; }
  else if (h.t === 'p') { const q = o, m = q.kind === 'museum', g = GAL['p:' + q.name], art = q.wiki ? 'https://en.wikipedia.org/wiki/' + q.wiki : (g && g.art) || (PH['p:' + q.name] && PH['p:' + q.name].article) || wiki(q.name);
    html = gallery(h) + `<div class="pin">${hdr(q.name, `${esc(CATS[q.cat][0])}${m ? ' · ' + esc(q.city) : ''}`)}${descBlock(esc(q.desc) + (q.season ? ` <b>Best time</b> ${esc(q.season)}.` : ''))}
    <div class="tiles">${tile('Entry', q.fee === 0 ? C.green : q.fee > 15 ? C.orange : C.yellow, q.fee == null ? '—' : q.fee === 0 ? 'Free' : money(q.fee * TR.fx).split(' ·')[0], '', 'approx. per adult', null)}${m ? tile('Museum score', scoreCol(q.score), q.score, '/100', 'tier ' + q.tier, q.score) : tile('Era', C.purple, esc(String(q.era).split(/[;(]/)[0].slice(0, 18)), '', esc(q.type || ''), null)}
    ${altTile}${climTiles(q.lat, q.lon, el)}${(() => { const s = sun(q.lat, q.lon); return tile('Light, Dec 21', C.yellow, s.set, '', 'sunset · sunrise ' + s.rise, null); })()}${q.listing ? tile('Listing', C.teal, esc(q.listing.split(' (')[0]), '', '', null) : ''}</div>
    ${acts(q.name + (m ? ', ' + q.city : '') + ', Morocco', act(art, SVG.ext, 'Wikipedia') + act(gsearch(q.name + ' reddit'), SVG.ext, 'Reddit'))}
    ${sec('rev', 'Reviews and tips', reddit(q.name))}${sec('near', 'Nearby', '<div id="nmisc"></div>')}${layerToggle(h)}</div>`; }
  else if (h.t === 'o') { const q = o, kind = PT.kinds[q[2]], d = q[3], cfg = OSMK[kind], nm = d.n || cfg[0], city = nearestCity(q[0], q[1]);
    html = gallery(h) + `<div class="pin">${hdr(nm, `${esc(cfg[0])}${city ? ' · near ' + esc(city.name) : ''}`)}
    <div class="tiles">${kind === 'bus_station' ? tile('Intercity buses', C.green, TR.buses.filter(b => city && (norm(b.a).startsWith(norm(city.name).slice(0, 5)) || norm(b.b).startsWith(norm(city.name).slice(0, 5)))).length || '—', 'routes', city ? 'CTM / Supratours from ' + city.name : '', null, 'svc.bus') : kind === 'station' ? tile('Rail lines', C.cyan, 'Show', '', 'intercity trains on the map', null, 'svc.intercity') : ''}${altTile}${climTiles(ll[0], ll[1], el)}${d.s ? tile('Stars', C.yellow, esc(d.s), '★', '', null) : ''}${d.cu ? tile('Cuisine', C.orange, esc(d.cu.replace(/_/g, ' ').split(';')[0]), '', esc(d.cu.replace(/_/g, ' ').split(';').slice(1).join(', ')), null) : ''}</div>
    ${acts(nm + (city ? ', ' + city.name : '') + ', Morocco', (d.w ? act(d.w.startsWith('http') ? d.w : 'https://' + d.w, SVG.ext, 'Website') : '') + act(gm(nm + (city ? ' ' + city.name : '')), SVG.ext, 'Reviews + photos') + act(`https://commons.wikimedia.org/wiki/Special:Nearby#/coord/${ll[0].toFixed(5)},${ll[1].toFixed(5)}`, SVG.ext, 'Free photos nearby'))}
    ${sec('svc', 'Details', `<div class="card">${d.b || d.o ? `<div class="row"><span>Brand / operator</span><span>${esc(clean(d.b || d.o))}</span></div>` : ''}${d.tt ? `<div class="row"><span>Type</span><span>${esc(d.tt.replace('_', ' '))}</span></div>` : ''}${d.h ? `<div class="row"><span>Hours</span><span>${esc(d.h)}</span></div>` : ''}${d.p ? `<div class="row"><span>Phone</span><span><a href="tel:${esc(d.p.replace(/\s/g, ''))}">${esc(d.p)}</a></span></div>` : ''}<div class="row"><span>Coordinates</span><span>${ll[0].toFixed(5)}, ${ll[1].toFixed(5)}</span></div></div>`)}
    ${kind === 'car_rental' ? sec('car', 'Before you rent', `<div class="tiles">${tile('Brand', d.intl ? C.blue : C.yellow, d.intl ? 'International' : 'Local', '', d.intl ? 'known global brand' : 'check recent reviews', null)}${tile('Location', d.apt ? C.green : C.gray, d.apt ? d.apt + ' airport' : 'Town office', '', '', null)}${tile('Economy car, Dec', C.orange, money(TR.car.dayRate.economy_manual[1], { lo: TR.car.dayRate.economy_manual[0], per: '/day' }).split(' ·')[0], '', 'typical incl. basic cover', null)}${tile('Deposit hold', C.red, money(30000, { lo: 10000 }).split(' ·')[0], '', 'credit card, without full cover', null)}</div><ul style="padding-left:18px;margin:10px 0;font-size:12.5px;color:rgba(255,255,255,.86)">${TR.car.notes.slice(1).map(n => `<li>${esc(n)}</li>`).join('')}</ul>`) : ''}
    ${kind === 'stay' ? sec('book', 'Book', bookLinks(nm + (city ? ' ' + city.name : ''), city && STAYD[city.name])) : ''}${layerToggle(h)}</div>`; }
  else if (h.t === 'a' || h.t === 's') { const a = o, isS = h.t === 's', art = (GAL[galKey(h)] || {}).art;
    const svcs = isS ? TR.trains.filter(t => t.stops.some(s => s[0] === a.n)) : [];
    html = gallery(h) + `<div class="pin">${hdr(isS ? a.n + ' station' : a.name + ' Airport', isS ? 'ONCF train station' : 'Airport · ' + esc(a.code))}<div class="tiles">${isS ? tile('Trains', C.cyan, svcs.reduce((s, t) => s + t.perDay, 0), '/day', svcs.length + ' services stop here', null, 'svc.intercity') : tile('Airports layer', '#e5e5ea', st.svc.air ? 'Shown' : 'Hidden', '', 'tap to toggle', null, 'svc.air')}${altTile}${climTiles(ll[0], ll[1], el)}</div>
    ${acts((isS ? a.n + ' train station' : a.name + ' Airport') + ' Morocco', (isS ? act('https://www.oncf-voyages.ma/', SVG.ext, 'ONCF tickets') : '') + (art ? act(art, SVG.ext, 'Wikipedia') : ''))}
    ${isS ? sec('trans', 'Train services', TR.trains.filter(t => t.stops.some(s => s[0] === a.n)).map(t => `<div class="row"><span>${esc(t.name)}</span><span>${t.perDay}/day</span></div>`).join('')) : sec('car', 'Car rental at this airport', '<div id="ncar"></div>')}${layerToggle(h)}</div>`; }
  else if (h.t === 'g') { const r = o, rank = [...P2.regions].sort((a, b) => b.dens - a.dens).indexOf(r) + 1, dn = h.wx != null ? densAt(h.wx, h.wy) : null, lc = h.wx != null ? lcAt(h.wx, h.wy) : null, [lon, lat] = unproj(h.wx, h.wy), e2 = elevAt(lat, lon);
    selRegion = r; const big = D.cities.filter(c => inReg(c, r)).sort((a, b) => (b.pop || 0) - (a.pop || 0)).slice(0, 6);
    html = `<div class="pin">${hdr(r.name, 'Region · highlighted on the map')}<div class="tiles">${tile('Population', C.blue, fmt(r.pop), '', 'HCP 2024', null, 'base.density')}${tile('Average density', C.orange, r.dens.toFixed(r.dens < 10 ? 1 : 0), '/km²', 'rank ' + rank + ' of 10', null, 'base.density')}${dn != null ? tile('Density at this spot', C.pink, dn < 10 ? dn.toFixed(1) : fmt(dn), '/km²', 'WorldPop 2020, 1 km grid', null, 'base.density') : ''}${lc ? tile('Landscape here', C.green, esc(LCN[lc.a].split(' (')[0]), '', lc.b && lc.s < 85 ? `transition: ${lc.s}% → ${LCN[lc.b]}` : '', null, 'base.geo') : ''}${e2 != null ? tile('Altitude here', C.indigo, fmt(ft(Math.max(0, e2))), 'ft', '', null, 'base.elev') : ''}${climTiles(lat, lon, e2)}</div>
    <div class="acts"><button class="act" data-fitreg>Zoom to region</button>${act(yt(r.name + ' Morocco travel'), SVG.play, 'YouTube', 'yt')}${act(wiki(r.name), SVG.ext, 'Wikipedia')}</div>
    ${ECON && ECON.regions[r.iso] ? `<h3 class="h3s">History</h3><p style="margin:4px 0;font-size:13.5px;line-height:1.5">${esc(ECON.regions[r.iso].hist)}</p><h3 class="h3s">Economy and society</h3>${econRows(r)}` : ''}
    ${big.length ? `<h3 class="h3s">Main towns</h3><div class="near">${big.map(c => `<button data-city="${c.i}"><span>${esc(c.name)}</span><small>${c.pop ? fmt(c.pop) : ''}</small></button>`).join('')}</div>` : ''}</div>`; }
  else if (h.t === 'f') { const f = o, [lon, lat] = unproj(...f.p[0][0]);
    html = `<div class="pin">${hdr(clean(f.n) || 'Unnamed', `${esc((f.k.split(':')[1] || f.k).replace(/_/g, ' '))} · ${f.a < 1 ? fmt(f.a * 100) + ' ha' : f.a.toFixed(1) + ' km²'}`)}<div class="acts">${act(gm(clean(f.n) + ' Morocco'), SVG.pin, 'Maps', 1)}${act(gpin(lat, lon), '', 'Pin')}${f.n ? act(wiki(clean(f.n)), SVG.ext, 'Wikipedia') : ''}</div></div>`; selOutline = f; }
  $('pbody').innerHTML = html; $('pbody').scrollTop = 0; req(); if (MOBILE()) sheetTo(h.t === 'g' ? 'peek' : 'half');
  if (h.t !== 'g' && h.t !== 'f') { const key = galKey(h) || (h.t === 'o' ? 'o:' + o.i : null); if (key) { st.ui.recent = [key, ...st.ui.recent.filter(x => x !== key)].slice(0, 8); save(); } }
  wireGallery(h); wirePanel(h);
  const [x, y] = xyOf(h);
  if (PT && $('ncar')) { const R = h.t === 'a' ? 4 : 25, cars = nearby(x, y, R, ['car_rental']); $('ncar').innerHTML = cars.length ? `<p class="src">${cars.length} agencies within ${R} km · ${cars.filter(c => c[1][3].intl).length} international brands · ${cars.filter(c => c[1][3].apt).length} at airports.</p>` + nearList(cars.sort((a, b) => (b[1][3].intl ? 1 : 0) - (a[1][3].intl ? 1 : 0) || (b[1][3].apt ? 1 : 0) - (a[1][3].apt ? 1 : 0) || a[0] - b[0]), 8) : '<p class="src">No agencies mapped nearby.</p>'; }
  if (PT && $('nmisc')) { const ks = ['stay', 'food', 'fuel', 'money', 'attraction', 'station', 'bus_station'], cnt = ks.map(k => [k, nearby(x, y, 5, [k]).length]).filter(a => a[1]);
    $('nmisc').innerHTML = cnt.length ? `<div class="card">${CH.hbars(cnt.map(([k, v]) => ({ l: OSMK[k][0].split(/ [+(]/)[0], v, c: OSMK[k][1] })), { lw: 150 })}<div class="src">Mapped within 5 km.</div></div>` + nearList(nearby(x, y, 15, ['station', 'bus_station', 'attraction']), 5) : '<p class="src">Nothing mapped within 5 km.</p>'; }
  p.querySelectorAll('[data-city]').forEach(b => b.onclick = () => goTo({ t: 'c', o: D.cities[+b.dataset.city] }));
  p.querySelectorAll('[data-oi]').forEach(b => b.onclick = () => { const q = PT.pts[+b.dataset.oi], k = PT.kinds[q[2]]; st.osm[k] = 1; st.master.osm = 1; ui(); openSel({ t: 'o', o: q }); flyTo(q[0], q[1], Math.max(OSMK[k][2] * 1.4, 14)); });
  if (h.t !== 'f' && h.t !== 'g' && h.t !== 'r') findOutline(h).then(f => { if (sel === h && f) { selOutline = f; req(); const a = p.querySelector('.acts'); if (a && !a.querySelector('[data-zo]')) { const bt = document.createElement('button'); bt.className = 'act'; bt.dataset.zo = 1; bt.textContent = `Outline · ${f.a < 1 ? fmt(f.a * 100) + ' ha' : f.a.toFixed(1) + ' km²'}`; bt.onclick = () => fit(f.b[0], f.b[1], f.b[2], f.b[3], 1); a.appendChild(bt); } } }); }
function wirePanel(h) { const p = $('panel');
  p.querySelectorAll('[data-close]').forEach(b => b.onclick = closePanel);
  p.querySelectorAll('[data-back]').forEach(b => b.onclick = () => { const pg = fromPage; sel = null; selOutline = null; selRegion = null; fromPage = null; showPage(pg); });
  p.querySelectorAll('[data-dir]').forEach(b => b.onclick = () => APP.planWith && APP.planWith('to', h, true));
  p.querySelectorAll('[data-fitreg]').forEach(b => b.onclick = () => { const r = h.o, pts = D.cities.filter(c => inReg(c, r)).map(c => [c.x, c.y]); if (pts.length) fitPts(pts); });
  p.querySelectorAll('[data-tl]').forEach(b => b.onclick = () => { const lp = b.dataset.tl, on = !getP(lp); setP(lp, on ? 1 : 0); if (on && lp === 'base.density') st.base.elev = 0; if (on && lp === 'base.elev') { st.base.density = 0; buildElev(); } save(); ui(); req(); p.querySelectorAll('[data-tl]').forEach(x => x.setAttribute('aria-pressed', !!getP(x.dataset.tl))); });
  p.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => APP.planWith && APP.planWith(b.dataset.plan, h));
  p.querySelectorAll('[data-desc]').forEach(b => b.onclick = () => { st.ui.desc = st.ui.desc ? 0 : 1; save(); p.querySelectorAll('.desc').forEach(d => d.classList.toggle('clamp', !st.ui.desc)); b.textContent = st.ui.desc ? 'Show less' : 'More'; });
  p.querySelectorAll('details.cs').forEach(d => d.addEventListener('toggle', () => { st.ui.open[d.dataset.sec] = d.open ? 1 : 0; save(); }));
  p.querySelectorAll('[data-lt]').forEach(b => b.onclick = () => { APP._lt && APP._lt(); save(); ui(); req(); b.setAttribute('aria-checked', b.getAttribute('aria-checked') !== 'true'); }); }
const closePanel = () => { sel = null; selOutline = null; selRegion = null; req(); if (fromPage && fromPage !== 'map') { const pg = fromPage; fromPage = null; showPage(pg); return; } fromPage = null; if (MOBILE()) { st.ui.lcol = 1; applyBody(); settle(0); } renderHome(); };
// ================= search =================
let SIDX = [];
const buildSearch = () => { if (!D) return; SIDX = [...D.cities.map(c => ({ n: c.name, s: TIERS[c.tier].replace(/ \(.*/, ''), e: '', h: { t: 'c', o: c }, r: 0 })), ...D.pois.map(p => ({ n: p.name, s: CATS[p.cat][0], e: CATS[p.cat][2], h: { t: 'p', o: p }, r: 1 })), ...D.airports.filter(a => unproj(...a.xy)[1] >= 27.6667).map(a => ({ n: a.name + ' Airport ' + a.code, s: 'Airport', e: '✈️', h: { t: 'a', o: a }, r: 1 }))];
  if (TR) for (const s of Object.values(TR.stations)) SIDX.push({ n: s.n + ' station', s: 'ONCF train station', e: '🚆', h: { t: 's', o: s }, r: 1 });
  if (PT) for (const q of PT.pts) { const k = PT.kinds[q[2]]; if (!q[3].n || ['money', 'pharmacy', 'tram_stop'].includes(k)) continue; SIDX.push({ n: q[3].n, s: k === 'place' ? 'Place' : OSMK[k][0], e: k === 'place' ? '' : emo(q, k), h: { t: 'o', o: q }, r: k === 'place' ? 3 : k === 'food' ? 4 : 2 }); }
  SIDX.forEach(e => e.k = norm(e.n)); APP.SIDX = SIDX; };
const searchIdx = q => { q = norm(q.trim()); if (q.length < 2) return []; return SIDX.filter(e => e.k.includes(q)).sort((a, b) => (a.k.startsWith(q) ? 0 : 1) - (b.k.startsWith(q) ? 0 : 1) || a.r - b.r || a.n.length - b.n.length).slice(0, 10); };
const goTo = h => { const o = h.o; if (h.t === 'c') { st.tiers[o.tier] = 1; st.master.cities = 1; } else if (h.t === 'p') { st.cats[o.cat] = 1; st.master.cats = 1; } else if (h.t === 'o' && OSMK[PT.kinds[o[2]]]) { st.osm[PT.kinds[o[2]]] = 1; st.master.osm = 1; }
  const [x, y] = xyOf(h), z = h.t === 'c' ? [0, 6, 8, 12, 16][o.tier] : h.t === 'p' ? (o.urban ? 22 : 9) : h.t === 'o' ? (PT.kinds[o[2]] === 'place' ? 14 : Math.max(14, (OSMK[PT.kinds[o[2]]] || [0, 0, 10])[2] * 1.3)) : 10;
  ui(); openSel(h); flyTo(x, y, z); };
const acBox = (input, box, onPick) => { let cur = [], hl = -1; const render = () => { box.innerHTML = cur.length ? cur.map((e, i) => `<button data-i="${i}" class="${i === hl ? 'hl' : ''}"><span class="em">${e.e}</span><span>${esc(e.n)}<small>${esc(e.s)}</small></span></button>`).join('') : '<p style="padding:10px;margin:0;color:var(--sub)">No match</p>'; box.classList.add('on'); box.querySelectorAll('button').forEach(b => b.onmousedown = ev => { ev.preventDefault(); pick(cur[+b.dataset.i]); }); };
  const pick = e => { if (!e) return; box.classList.remove('on'); onPick(e); };
  input.addEventListener('input', () => { cur = searchIdx(input.value); hl = -1; if (input.value.trim().length < 2) { box.classList.remove('on'); return; } render(); });
  input.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { hl = Math.min(cur.length - 1, hl + 1); render(); e.preventDefault(); } else if (e.key === 'ArrowUp') { hl = Math.max(0, hl - 1); render(); e.preventDefault(); } else if (e.key === 'Enter') pick(cur[Math.max(0, hl)]); else if (e.key === 'Escape') { box.classList.remove('on'); input.blur(); } });
  input.addEventListener('blur', () => setTimeout(() => box.classList.remove('on'), 150)); };


// ================= layers sheet + key =================
const swLine = (c, w = 3, dash) => `<svg class="sw" viewBox="0 0 26 12"><line x1="2" y1="6" x2="24" y2="6" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${dash ? `stroke-dasharray="${dash}"` : ''}/></svg>`;
const swFill = c => `<svg class="sw" viewBox="0 0 26 12"><rect x="2" y="1" width="22" height="10" rx="3" fill="${c}"/></svg>`;
const swDot = (c, r = 4) => `<svg class="sw" viewBox="0 0 26 12"><circle cx="13" cy="6" r="${r}" fill="${c}" stroke="#000"/></svg>`;
const swEm = e => `<span class="sw" style="font-size:12px;text-align:center;line-height:12px">${e}</span>`;
const swShield = (L, t) => `<svg class="sw" viewBox="0 0 26 12"><rect x="2" y="0.5" width="22" height="11" rx="3" fill="${SHC[L][0]}"/><text x="13" y="9" text-anchor="middle" font-size="8" font-weight="700" fill="${SHC[L][1]}" font-family="-apple-system,Inter">${t}</text></svg>`;
const swGrad = stops => `<svg class="sw" viewBox="0 0 26 12"><defs><linearGradient id="g${stops[1].slice(1)}"><stop offset="0" stop-color="${stops[0]}"/>${stops.slice(1).map((s, i) => `<stop offset="${(i + 1) / (stops.length - 1)}" stop-color="${s}"/>`).join('')}</linearGradient></defs><rect x="2" y="1" width="22" height="10" rx="3" fill="url(#g${stops[1].slice(1)})"/></svg>`;
const DENS = ['#140a3c', '#32146e', '#781e8c', '#d23c6e', '#ff823c', '#ffc85a', '#fffac8'];
// item model: [path, label, swatch, minK]
const layerModel = () => [
  ['base', 'Land', null, [['base.relief', 'Terrain relief (hill shading)', swGrad(['#000', '#777', '#fff'])], ['base.geo', 'Landscape zones', swGrad(['#d6b278', '#a88c5c', '#28824a', '#f0aa46'])], ['base.density', 'Population density', swGrad(DENS)], ['base.elev', 'Elevation (altitude tint)', swGrad(['#4a8c5c', '#94b068', '#ccbe78', '#a06c4a', '#fff'])], ['base.georg', 'Geography names', swEm('A'), 0, 9], ['base.regions', 'Region borders', swLine('rgba(255,255,255,.6)', 1.5, '4 3')], ['base.rivers', 'Rivers', swLine('#408cff', 2), 1.4]]],
  ['roads', 'Roads', 'master.roads', [...ROADS.map(r => ['roads.' + r[0], r[1], swLine(r[2], Math.max(1.5, r[3] * 1.2), r[5] ? r[5].join(' ') : null), r[4]]), ['base.shields', 'Road numbers', swShield('N', 'N8'), 2.2], ['base.streets', 'Street names', swEm('Aa'), 40]]],
  ['svc', 'Rail + transit', 'master.svc', Object.entries(SVCL).map(([k, [l, c]]) => ['svc.' + k, l, k === 'air' ? swEm('✈️') : swLine(c, k === 'boraq' ? 4 : 2.5, k === 'taxi' ? '2 4' : null), k === 'tram' ? 6 : k === 'citybus' ? 12 : 0])],
  ['cities', 'Cities', 'master.cities', [...Object.entries(TIERS).map(([k, l]) => ['tiers.' + k, l, swDot('#5e8cff', [0, 5, 4, 3.2, 2.6][k]), TIERK[k]]), ['labels', 'Village + district names', swEm('A'), 5]]],
  ['cats', 'Sights', 'master.cats', Object.entries(CATS).map(([k, [l, c, e]]) => ['cats.' + k, l, swEm(e), k === 'museum' ? 11 : 0])],
  ['osm', 'Services', 'master.osm', Object.entries(OSMK).map(([k, [l, c, mk, e]]) => ['osm.' + k, l, swEm(e), mk])]];
const getP = p => p.split('.').reduce((o, k) => o[k], st), setP = (p, v) => { const ks = p.split('.'); ks.slice(0, -1).reduce((o, k) => o[k], st)[ks.at(-1)] = v; };
function markNA() { const k = view.k; document.querySelectorAll('[data-av]').forEach(el => { const mk = +el.dataset.mk || 0, mx = +el.dataset.mx || 1e9, par = el.dataset.par; const parOff = par && !getP(par);
  el.classList.toggle('off2', !!parOff); const na = !parOff && (k < mk || k >= mx); el.classList.toggle('na', na); el.title = parOff ? 'Group is switched off' : na ? (k < mk ? 'Zoom in to see this' : 'Zoom out to see this') : ''; }); }
function layersHTML() { return layerModel().map(([id, title, mpath, items]) => `<div class="grp ${st.ui.keySec['L' + id] ? 'closed' : ''}" data-sec="L${id}"><div class="gh"><span data-tog>${SVG.chevD}</span><span data-tog>${esc(title)}</span><span class="sp" data-tog></span>${mpath ? `<button class="sw2" role="switch" aria-checked="${!!getP(mpath)}" data-m="${mpath}" aria-label="All ${esc(title)}"></button>` : ''}</div><div class="gb"><div class="tgrid">${items.map(([p, l, sw, mk = 0, mx]) => `<button class="tg" data-p="${p}" data-av data-mk="${mk}" ${mx ? `data-mx="${mx}"` : ''} ${mpath ? `data-par="${mpath}"` : ''} aria-pressed="${!!getP(p)}">${sw}<span>${esc(l)}</span></button>`).join('')}</div></div></div>`).join('')
  + `<div class="grp"><div class="gh"><span>Colour cities by</span></div><div class="fchips" style="margin:0">${Object.entries(SCH).map(([k, s]) => `<button data-col="${k}" aria-pressed="${st.color === k}">${esc(s.l)}</button>`).join('')}</div><div style="display:flex;flex-wrap:wrap;gap:4px 12px;margin:8px 4px;font-size:11.5px;color:var(--sub)">${SCH[st.color].leg.map(([c, l]) => `<span style="display:flex;gap:5px;align-items:center"><i style="width:9px;height:9px;border-radius:5px;background:${c}"></i>${esc(l)}</span>`).join('')}</div></div>`; }
function keyHTML() { return layerModel().map(([id, title, mpath, items]) => `<div class="grp ${st.ui.keySec['K' + id] ? 'closed' : ''}" data-sec="K${id}"><div class="gh"><span data-tog>${SVG.chevD}</span><span data-tog>${esc(title)}</span><span class="sp" data-tog></span>${mpath ? `<button class="sw2" role="switch" aria-checked="${!!getP(mpath)}" data-m="${mpath}" aria-label="All ${esc(title)}" style="transform:scale(.8)"></button>` : ''}</div><div class="gb">${items.map(([p, l, sw, mk = 0, mx]) => `<button class="ki ${getP(p) ? '' : 'off'}" data-p="${p}" data-av data-mk="${mk}" ${mx ? `data-mx="${mx}"` : ''} ${mpath ? `data-par="${mpath}"` : ''}>${sw}<span>${esc(l)}</span>${mk > 1 ? `<span class="z">${mk}×+</span>` : ''}</button>`).join('')}</div></div>`).join('')
  + `<div class="grp"><div class="gh"><span>Cities · ${esc(SCH[st.color].l)}</span></div>${SCH[st.color].leg.map(([c, l]) => `<div class="ki" style="cursor:default">${swDot(c)}<span>${esc(l)}</span></div>`).join('')}<div class="ki" style="cursor:default"><svg class="sw" viewBox="0 0 26 12"><circle cx="13" cy="6" r="4.5" fill="none" stroke="#fff" stroke-width="1.5"/></svg><span>Capital</span></div></div>
  <div class="grp"><div class="gh"><span>Road numbers</span></div><div class="ki" style="cursor:default">${swShield('A', 'A1')}<span>Autoroute (toll)</span></div><div class="ki" style="cursor:default">${swShield('N', 'N8')}<span>National road</span></div><div class="ki" style="cursor:default">${swShield('R', 'R5')}<span>Regional road</span></div><div class="ki" style="cursor:default">${swShield('P', 'P2')}<span>Provincial road</span></div></div>
  ${st.base.density ? `<div class="grp"><div class="gh"><span>Population density</span></div><div class="ki" style="cursor:default">${swGrad(DENS)}<span>1 → 20,000+ people/km²</span></div></div>` : ''}
  ${st.base.elev ? `<div class="grp"><div class="gh"><span>Elevation</span></div><div class="ki" style="cursor:default">${swGrad(['#4a8c5c', '#94b068', '#ccbe78', '#a06c4a', '#80605a', '#fff'])}<span>sea level → 4,167 m Toubkal (13,671 ft)</span></div>${[[0, 'Coast, plains'], [900, '~3,000 ft: Fès, Marrakech foothills'], [1400, '~4,600 ft: Ifrane, Midelt'], [2000, '~6,500 ft: High Atlas villages'], [3300, '~10,800 ft+: snowline peaks']].map(([e, l]) => `<div class="ki" style="cursor:default">${swFill('rgb(' + ELEVC.reduce((b, c) => c[0] <= e ? c : b)[1].join(',') + ')')}<span>${esc(l)}</span></div>`).join('')}</div>` : ''}
  ${st.base.geo && Q.lcmeta ? `<div class="grp"><div class="gh"><span>Landscape · soft edges = transitions</span></div>${Q.lcmeta.cls.map(c => `<div class="ki" style="cursor:default">${swFill(Q.lcmeta.col[c])}<span>${esc(LCN[c])}</span></div>`).join('')}</div>` : ''}
  <div class="grp"><div class="gh"><span>Boundaries</span></div><div class="ki" style="cursor:default">${swLine('rgba(255,255,255,.8)', 2)}<span>Morocco border</span></div><div class="ki" style="cursor:default">${swFill('#1b1d22')}<span>Neighbouring countries</span></div><div class="ki" style="cursor:default">${swFill('#0b0d12')}<span>Western Sahara (not covered)</span></div><div class="ki" style="cursor:default">${swFill('#04122a')}<span>Sea</span></div></div>`; }
function wireToggles(root) {
  root.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const p = b.dataset.p; setP(p, getP(p) ? 0 : 1); if (/svc\.(tram|citybus)/.test(p) && getP(p)) loadL1(); const par = b.dataset.par; if (par && getP(p) && !getP(par)) setP(par, 1); save(); ui(); req(); });
  root.querySelectorAll('[data-m]').forEach(b => b.onclick = e => { e.stopPropagation(); setP(b.dataset.m, getP(b.dataset.m) ? 0 : 1); save(); ui(); req(); });
  root.querySelectorAll('[data-col]').forEach(b => b.onclick = () => { st.color = b.dataset.col; save(); ui(); req(); });
  root.querySelectorAll('[data-tog]').forEach(t => t.onclick = () => { const g = t.closest('.grp'), id = g.dataset.sec; st.ui.keySec[id] = st.ui.keySec[id] ? 0 : 1; g.classList.toggle('closed'); save(); }); }
// ================= sidebar home =================
const PAGEN = { map: 'Map', plan: 'Get around', tours: 'Itinerary', logistics: 'Logistics', places: 'Places', explore: 'Background', sources: 'Sources', settings: 'Settings' };
function renderHome() { if (!D || sel || page !== 'map') return; const rec = st.ui.recent.map(k => { const [t, ...r] = k.split(':'), n = r.join(':');
    if (t === 'c') { const o = D.cities.find(c => c.name === n); return o && { t: 'c', o }; } if (t === 'p') { const o = D.pois.find(c => c.name === n); return o && { t: 'p', o }; } if (t === 's') { const o = TR && TR.stations[n]; return o && { t: 's', o }; } if (t === 'a') { const o = D.airports.find(a => a.code === n); return o && { t: 'a', o }; } if (t === 'o' && PT) { const o = PT.pts[+n]; return o && { t: 'o', o }; } return null; }).filter(Boolean);
  const stops = Object.keys(STAYD).map(n => D.cities.find(c => c.name === n)).filter(Boolean);
  $('pbody').innerHTML = `<div class="home">${st.ui.chips ? `<div class="chips" id="hchips" style="margin:2px -4px 4px"></div>` : ''}<p style="color:var(--sub);margin:4px 2px 0;font-size:13px">Tap anything on the map for photos, stats and links. Tap empty map for the region. Triple-click zooms out to all of Morocco.</p><div id="nearT" class="near">${APP.nearHTML ? APP.nearHTML() : ''}</div>
   ${stops.length ? `<h3>Your stops</h3>` : ''}<div class="links">${stops.map(c => `<button data-stop="${c.i}">${esc(c.name.replace(' Dadès', ''))} <small style="color:var(--sub)">${STAYD[c.name][0].slice(8)}–${STAYD[c.name][1].slice(8)} Dec</small></button>`).join('')}</div>
   <h3>Pages</h3>${[['plan', 'Get around', 'Compare train, bus, taxi and driving'], ['tours', 'Itinerary', 'Day-by-day plans, self-booked activities, guided tours'], ['logistics', 'Logistics', 'Budget, money, data, safety, weather, winter roads'], ['food', 'Food', 'Cuisine, regional dishes, standout places, prices'], ['explore', 'Background', 'Regions, cities and landscapes: stats, comparisons, reading list']].map(([p, t, s]) => `<button class="lnk" data-go="${p}"><span>${t}<small>${s}</small></span></button>`).join('')}
   ${rec.length ? `<h3>Recently viewed</h3>${rec.map((h, i) => `<button class="lnk" data-rec="${i}"><span>${esc(nameOf(h))}<small>${esc(kindOf(h))}</small></span></button>`).join('')}` : ''}</div>`;
  const pb = $('pbody'); pb.querySelectorAll('[data-go]').forEach(b => b.onclick = () => showPage(b.dataset.go)); pb.querySelectorAll('[data-rec]').forEach(b => b.onclick = () => goTo(rec[+b.dataset.rec])); pb.querySelectorAll('[data-stop]').forEach(b => b.onclick = () => goTo({ t: 'c', o: D.cities[+b.dataset.stop] }));
  if ($('hchips')) renderChips($('hchips')); }
$('pbody').addEventListener('scroll', () => $('pbody').classList.toggle('scrolled', $('pbody').scrollTop > 2), { passive: true });

// ================= sidebar open / close (same button, same place) =================
const setLcol = v => { st.ui.lcol = v ? 1 : 0; save(); applyBody(); setTimeout(moveInd, 30); setTimeout(moveInd, 300); if (!v) { if (page === 'map' && !sel) renderHome(); if (MOBILE()) sheetTo(sheetState === 'full' ? 'full' : 'half'); } settle(0); req(); };
$('sbBtn').onclick = () => setLcol(!st.ui.lcol);

// ================= phone sheets: detents + fast, finger-following drag =================
let sheetState = 'half';
const SAT = (() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top,0px);visibility:hidden'; document.body.appendChild(d); return () => d.offsetHeight; })();
const availH = () => innerHeight - $('dock').offsetHeight - SAT() - 4;
function sheetTo(s) { if (!MOBILE()) return; sheetState = s; const av = availH(), h = s === 'full' ? av : s === 'peek' ? Math.min(260, av * .36) : av * .5; $('panel').style.setProperty('--ph', Math.round(h) + 'px'); if (st.ui.lcol) { st.ui.lcol = 0; applyBody(); } setTimeout(() => settle(0), 260); }
function dragSheet(el, { body, get, set, close, handleSel }) { let y0 = null, x0 = 0, h0 = 0, mode = null, ly = 0, lt = 0, v = 0;
  el.addEventListener('touchstart', e => { if (!MOBILE()) return; const t = e.touches[0]; y0 = ly = t.clientY; x0 = t.clientX; lt = performance.now(); h0 = el.getBoundingClientRect().height; v = 0; mode = e.target.closest(handleSel) ? 'drag' : null; }, { passive: true });
  el.addEventListener('touchmove', e => { if (y0 == null) return; const t = e.touches[0], dy = t.clientY - y0, dx = t.clientX - x0;
    if (!mode) { if (Math.abs(dy) < 5 && Math.abs(dx) < 5) return; if (Math.abs(dx) > Math.abs(dy)) { mode = 'x'; return; } const atTop = !body || body.scrollTop <= 0; mode = (dy > 0 && atTop) || (dy < 0 && get() !== 'full') ? 'drag' : 'scroll'; }
    if (mode !== 'drag') return; e.preventDefault(); el.classList.add('dragging'); const av = availH(); set(Math.max(40, Math.min(av, h0 - dy)) + 'px');
    const now = performance.now(); v = (t.clientY - ly) / Math.max(1, now - lt) * .6 + v * .4; ly = t.clientY; lt = now; }, { passive: false });
  const end = () => { if (mode === 'drag') { el.classList.remove('dragging'); const f = el.getBoundingClientRect().height / availH(), cur = get(); let to;
      if (v > .45) to = cur === 'full' && f > .55 ? 'half' : 'close'; else if (v < -.45) to = 'full'; else to = f > .74 ? 'full' : f > .28 ? 'half' : 'close';
      if (to === 'close') close(); else set(null, to); } y0 = null; mode = null; };
  el.addEventListener('touchend', end); el.addEventListener('touchcancel', end); }
dragSheet($('panel'), { body: $('pbody'), handleSel: '#handle', get: () => sheetState, set: (px, to) => { if (to) sheetTo(to); else $('panel').style.setProperty('--ph', px); }, close: () => { if (sel) closePanel(); else { st.ui.lcol = 1; applyBody(); settle(0); } } });
let layState = 'half';
function layTo(s) { layState = s; const av = availH(); $('sheet').style.setProperty('--sh', Math.round(s === 'full' ? av : av * .46) + 'px'); }

// ================= search: icon → bar, quick filters only while searching =================
{ const top = $('topbar'), drop = $('drop'), q = $('q'); let t = 0;
  const open = () => { clearTimeout(t); top.classList.add('open'); drop.classList.add('on'); renderChips($('chips')); };
  const shut = () => { t = setTimeout(() => { if (document.activeElement === q) return; top.classList.remove('open'); drop.classList.remove('on'); }, 160); };
  $('search').addEventListener('click', () => { open(); q.focus(); });
  q.addEventListener('focus', open); q.addEventListener('blur', shut);
  drop.addEventListener('mousedown', e => { if (!e.target.closest('input')) e.preventDefault(); });
  acBox(q, $('res'), e => { q.value = ''; $('res').innerHTML = ''; q.blur(); top.classList.remove('open'); drop.classList.remove('on'); goTo(e.h); });
  q.addEventListener('input', () => { if (q.value.trim().length < 2) $('res').innerHTML = ''; });
  addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); open(); q.focus(); } }); }
function renderChips(el) { const sl = el.scrollLeft; el.innerHTML = CHIPS.map(c => { const g = c[2], on = (g.osm || []).some(k => st.osm[k]) || (g.cats || []).some(k => st.cats[k]) || (g.svc || []).some(k => st.svc[k]); return `<button class="chip" data-chip="${c[0]}" aria-pressed="${on}">${esc(c[1])}</button>`; }).join(''); el.scrollLeft = sl;
  el.querySelectorAll('[data-chip]').forEach(b => b.onclick = () => { if (el._drag) return; const c = CHIPS.find(x => x[0] === b.dataset.chip), g = c[2], on = b.getAttribute('aria-pressed') !== 'true'; (g.osm || []).forEach(k => st.osm[k] = on ? 1 : 0); (g.cats || []).forEach(k => st.cats[k] = on ? 1 : 0); (g.svc || []).forEach(k => st.svc[k] = on ? 1 : 0); if (on) { if (g.osm) st.master.osm = 1; if (g.cats) st.master.cats = 1; if (g.svc) st.master.svc = 1; } save(); ui(); req(); });
  if (!el._wired) { el._wired = 1; let dn = null; el.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); el.scrollLeft += e.deltaY; } }, { passive: false });
    el.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; dn = { x: e.clientX, s: el.scrollLeft }; el._drag = false; });
    addEventListener('pointermove', e => { if (!dn) return; const d = e.clientX - dn.x; if (Math.abs(d) > 4) { el._drag = true; el.scrollLeft = dn.s - d; } });
    addEventListener('pointerup', () => { dn = null; setTimeout(() => el._drag = false, 0); }); } }

// ================= Layers panel (satellite + key inside) =================
const HOVER = matchMedia('(hover: hover) and (pointer: fine)');
function ui() {
  if ($('drop').classList.contains('on')) renderChips($('chips')); if ($('hchips')) renderChips($('hchips'));
  const pinned = document.body.classList.contains('rpin'), mode = st.ui.keyMode === 'key' ? 'key' : 'layers', S = $('sheet'), old = $('shb'), sc = old ? old.scrollTop : 0;
  S.innerHTML = `<div class="handle" id="shandle"></div><div class="shh" id="shh"><div class="shrow"><h2>Layers</h2><button class="ib satb ${st.type === 'sat' ? '' : 'off'}" id="satBtn" aria-pressed="${st.type === 'sat'}" title="${st.type === 'sat' ? 'Satellite on: tap for plain map' : 'Satellite off: tap to turn on'}">${SVG.globe}<span>Satellite</span></button><button class="ib satb ${M3ON ? '' : 'off'} ${m3Can() ? '' : 'dis'}" id="m3Btn" aria-pressed="${M3ON}" title="${m3Can() ? (M3ON ? '3D terrain on: tap for flat map' : 'Tilt into 3D terrain') : '3D works on the website version (github.io), not inside Claude'}"><b style="font-size:11.5px;letter-spacing:.02em">3D</b></button><button class="ib ${measure ? 'on' : ''} ${M3ON ? 'dis' : ''}" id="measBtn" title="${M3ON ? 'Measuring works in the flat map' : 'Measure distance'}" aria-label="Measure distance">${SVG.ruler}</button><button class="ib ${pinned ? 'on' : ''}" id="rpinBtn" title="${pinned ? 'Unpin sidebar' : 'Pin as sidebar'}" aria-label="${pinned ? 'Unpin sidebar' : 'Pin as sidebar'}">${SVG.sider}</button><button class="ib" id="sheetX" aria-label="Close">${pinned ? SVG.chevR : SVG.x}</button></div>
   <div class="seg" style="margin-top:9px"><button data-km="layers" aria-pressed="${mode === 'layers'}">Layers</button><button data-km="key" aria-pressed="${mode === 'key'}">Key</button></div></div>
   <div class="shb" id="shb">${M3ON ? m3Row() : ''}${mode === 'key' ? keyHTML() : layersHTML()}<p class="note">Dimmed with a magnifier = zoom in to see it. Striped = its group is off.</p></div>`;
  $('shb').scrollTop = sc; $('shb').addEventListener('scroll', () => $('shh').classList.toggle('scrolled', $('shb').scrollTop > 2), { passive: true });
  $('measBtn').onclick = toggleMeasure; $('m3Btn').onclick = () => set3D(!M3ON); const nb = S.querySelector('[data-m3n]'); if (nb) nb.onclick = m3North;
  $('satBtn').onclick = () => { st.type = st.type === 'sat' ? 'map' : 'sat'; save(); ui(); req(); };
  S.querySelectorAll('[data-km]').forEach(b => b.onclick = () => { st.ui.keyMode = b.dataset.km; save(); applyBody(); ui(); });
  $('rpinBtn').onclick = () => { st.ui.rpin = st.ui.rpin ? 0 : 1; st.ui.rcol = 0; save(); applyBody(); S.classList.remove('on'); $('bLayers').classList.remove('on'); ui(); settle(0); };
  $('sheetX').onclick = () => { if (pinned) { st.ui.rcol = 1; save(); applyBody(); settle(0); } else { S.classList.remove('on'); $('bLayers').classList.remove('on'); } };
  wireToggles(S); markNA(); dispatchEvent(new Event('ui-change')); }
dragSheet($('sheet'), { body: null, handleSel: '#shandle,#shh', get: () => layState, set: (px, to) => { if (to) layTo(to); else $('sheet').style.setProperty('--sh', px); }, close: () => { $('sheet').classList.remove('on'); $('bLayers').classList.remove('on'); } });
{ const b = $('bLayers'), S = $('sheet'); let t = 0; const open = () => { clearTimeout(t); if (document.body.classList.contains('rpin') && st.ui.rcol) { st.ui.rcol = 0; save(); applyBody(); settle(0); return; } if (!document.body.classList.contains('rpin')) { S.classList.add('on'); b.classList.add('on'); if (MOBILE()) layTo(layState); } };
  const close = () => { clearTimeout(t); t = setTimeout(() => { if (!document.body.classList.contains('rpin') && !S.matches(':hover') && !b.matches(':hover') && !S.contains(document.activeElement)) { S.classList.remove('on'); b.classList.remove('on'); } }, 380); };
  b.addEventListener('mouseenter', () => { if (HOVER.matches) open(); }); b.addEventListener('mouseleave', () => { if (HOVER.matches) close(); });
  S.addEventListener('mouseenter', () => clearTimeout(t)); S.addEventListener('mouseleave', () => { if (HOVER.matches) close(); });
  b.onclick = () => { if (S.classList.contains('on') && !HOVER.matches) { S.classList.remove('on'); b.classList.remove('on'); } else open(); }; }

// ================= measure distance =================
function measureUI() { const m = $('mpill'); if ($('measBtn')) $('measBtn').classList.toggle('on', !!measure); cv.classList.toggle('measure', !!measure); if (!measure) { m.classList.remove('on'); return; }
  let km = 0; for (let i = 1; i < measure.pts.length; i++) km += mkm(measure.pts[i - 1], measure.pts[i]);
  m.innerHTML = measure.pts.length < 2 ? `<small>${measure.pts.length ? 'Add another point' : (MOBILE() ? 'Tap' : 'Click') + ' the map to start measuring'}</small>` : `<span>${km < 1 ? Math.round(km * 1000) + ' m' : km.toFixed(km < 10 ? 2 : 1) + ' km'}</span><small>${(km * .621371).toFixed(km < 10 ? 2 : 1)} mi · straight line</small>`;
  m.innerHTML += `${measure.pts.length ? '<button id="mUndo">Undo</button>' : ''}<button id="mDone">Done</button>`; m.classList.add('on');
  if ($('mUndo')) $('mUndo').onclick = () => { measure.pts.pop(); measureUI(); req(); }; $('mDone').onclick = () => { measure = null; measureUI(); req(); }; }
const toggleMeasure = () => { if (M3ON) { prog('Measuring works in the flat map: switch 3D off first'); setTimeout(() => prog(), 2600); return; } measure = measure ? null : { pts: [] }; $('tip').style.display = 'none'; if (measure && !document.body.classList.contains('rpin')) { $('sheet').classList.remove('on'); $('bLayers').classList.remove('on'); } measureUI(); req(); ui(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && measure) { measure = null; measureUI(); req(); } });
// ---- keyboard navigation: W A S D move, Q / E zoom out / in, Z / X tilt up / down (3D), 1 / 2 turn left / right (3D) ----
const NAVK = { KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, KeyQ: 1, KeyE: 1, KeyZ: 1, KeyX: 1, Digit1: 1, Digit2: 1, Numpad1: 1, Numpad2: 1 }, NK = {}; let navRaf = 0, navT = 0;
addEventListener('keydown', e => { if (FL || e.metaKey || e.ctrlKey || e.altKey || !NAVK[e.code] || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') || document.activeElement?.isContentEditable || $('fmenu')?.classList.contains('on')) return;
  e.preventDefault(); if (!M3ON && /KeyZ|KeyX|Digit|Numpad/.test(e.code)) { if (!e.repeat) { prog('Tilt and turn work in 3D (Layers → 3D)'); setTimeout(() => prog(), 1800); } return; }
  NK[e.code] = 1; if (!navRaf) { navT = performance.now(); navRaf = requestAnimationFrame(navStep); } });
addEventListener('keyup', e => { if (NAVK[e.code]) NK[e.code] = 0; }); addEventListener('blur', () => { for (const k in NK) NK[k] = 0; });
function navStep(now) { const dt = Math.min(.1, (now - navT) / 1000); navT = now; const K = NK, mx = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0), my = (K.KeyS ? 1 : 0) - (K.KeyW ? 1 : 0), zz = (K.KeyE ? 1 : 0) - (K.KeyQ ? 1 : 0), tl = (K.KeyZ ? 1 : 0) - (K.KeyX ? 1 : 0), rt = (K.Digit2 || K.Numpad2 ? 1 : 0) - (K.Digit1 || K.Numpad1 ? 1 : 0);
  if (!mx && !my && !zz && !tl && !rt) { navRaf = 0; if (!M3ON) settle(60); return; }
  const sp = Math.min(W, H) * .85 * dt; // about 85% of the screen per second
  if (M3ON && M3) { if (mx || my) M3.panBy([mx * sp, my * sp], { duration: 0 }); const c = {}; if (zz) c.zoom = Math.max(4.3, Math.min(19, M3.getZoom() + zz * 1.4 * dt)); if (tl) c.pitch = Math.max(0, Math.min(85, M3.getPitch() + tl * 45 * dt)); if (rt) c.bearing = M3.getBearing() + rt * 70 * dt; if (Object.keys(c).length) M3.jumpTo(c); }
  else { anim = null; let k = raw.k, x = raw.x - mx * sp, y = raw.y - my * sp; if (zz) { const p = pads(), cx = p.l + (W - p.l - p.r) / 2, cy = H / 2, nk = Math.max(kMin() * .55, Math.min(KMAX, k * Math.exp(zz * 1.1 * dt))), f = nk / k; x = cx - (cx - x) * f; y = cy - (cy - y) * f; k = nk; } setRaw({ k, x, y }); }
  navRaf = requestAnimationFrame(navStep); }

// ================= pages live in the sidebar; map layers follow the page (presets) =================
const PRESETS = {
  plan: { master: { roads: 1, svc: 1, osm: 1, cats: 1, cities: 1 }, base: { density: 0, elev: 0 }, roads: { motorway: 1, trunk: 1, primary: 1, secondary: 1, tertiary: 0, unpaved: 0, track: 0 }, svc: { boraq: 1, intercity: 1, bus: 1, taxi: 1, tram: 1, air: 0 }, osm: Object.fromEntries(Object.keys(OSMK).map(k => [k, ['station', 'bus_station', 'car_rental'].includes(k) ? 1 : 0])) },
  tours: { master: { roads: 1, svc: 0, osm: 1, cats: 1, cities: 1 }, base: { geo: 0, relief: 1, density: 0, elev: 0, georg: 1 }, roads: { motorway: 1, trunk: 1, primary: 1, secondary: 1, tertiary: 0, minor: 0, walk: 0 }, cats: Object.fromEntries(Object.keys(CATS).map(k => [k, 1])), osm: Object.fromEntries(Object.keys(OSMK).map(k => [k, k === 'attraction' ? 1 : 0])) },
  logistics: { master: { roads: 1, svc: 1, osm: 1, cats: 0, cities: 1 }, base: { density: 0, elev: 0 }, svc: { boraq: 1, intercity: 1, bus: 1, taxi: 0, tram: 0, air: 0 }, osm: Object.fromEntries(Object.keys(OSMK).map(k => [k, ['money', 'pharmacy', 'hospital', 'police', 'car_rental'].includes(k) ? 1 : 0])) } };
const LKEYS = ['master', 'base', 'roads', 'svc', 'osm', 'cats', 'tiers'];
const snapL = () => { const o = {}; LKEYS.forEach(k => o[k] = JSON.parse(JSON.stringify(st[k]))); o.type = st.type; return o; };
const loadL = o => { LKEYS.forEach(k => { if (o[k]) Object.assign(st[k], o[k]); }); };
const hasPreset = p => !!(PRESETS[p] || st.ui.preset[p]);
function applyPreset(prev, p) { if (!st.ui.presets || prev === p) return;
  if (hasPreset(p)) { if (!hasPreset(prev) || !st.ui.userLayers) st.ui.userLayers = snapL(); loadL(st.ui.userLayers); loadL(st.ui.preset[p] || PRESETS[p]); }
  else if (st.ui.userLayers && (p === 'map' || !hasPreset(p))) { loadL(st.ui.userLayers); st.ui.userLayers = null; }
  save(); }
const presetBar = p => !st.ui.presets || !hasPreset(p) ? '' : `<div class="preset"><span>Map layers set for ${esc(PAGEN[p])}${st.ui.preset[p] ? ' (yours)' : ''}.</span><button data-pre="save">Save current as mine</button>${st.ui.preset[p] ? '<button data-pre="reset">Use default</button>' : ''}<button data-pre="off">Stop doing this</button></div>`;
function wirePreset(root, p) { root.querySelectorAll('[data-pre]').forEach(b => b.onclick = () => { const a = b.dataset.pre;
  if (a === 'save') { const s = snapL(); delete s.type; st.ui.preset[p] = s; } else if (a === 'reset') { delete st.ui.preset[p]; if (st.ui.userLayers) loadL(st.ui.userLayers); loadL(PRESETS[p]); } else if (a === 'off') { st.ui.presets = 0; if (st.ui.userLayers) { loadL(st.ui.userLayers); st.ui.userLayers = null; } }
  save(); ui(); req(); showPage(p); }); }
const moveInd = () => requestAnimationFrame(() => { const d = $('dock'), i = $('dind'); if (!d || !i) return; const b = d.querySelector('[aria-current=page]'); if (!b) { i.style.opacity = 0; return; } i.style.opacity = 1; i.style.width = b.offsetWidth + 'px'; i.style.transform = `translateX(${b.offsetLeft}px)`; });
function setPage(p) { page = p; document.body.classList.toggle('xpon', p === 'explore'); if (p === 'explore' && window.EXPLORE) EXPLORE.show(); if (window.SAVED) { if (p === 'saved' || p === 'food') SAVED.show(p); else SAVED.hide(); SAVED.draw(); } if (window.EXTRA) { EXTRA.draw(); if (p !== 'map' && p !== 'tours') EXTRA.closeCard(); } document.querySelectorAll('#dock [data-pg]').forEach(b => { if (b.dataset.pg === p) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); applyBody(); moveInd(); }
const PSCR = {};
function showPage(p) { const prev = page; if (prev && prev !== 'explore' && prev !== 'saved' && prev !== 'food' && $('pbody')) PSCR[prev + (sel ? ':sel' : '')] = $('pbody').scrollTop; if (p === 'explore' || p === 'saved' || p === 'food') { setPage(p); ui(); return; } if (p !== 'map') { sel = null; selOutline = null; selRegion = null; fromPage = null; }
  setPage(p); if (st.ui.lcol) { st.ui.lcol = 0; save(); applyBody(); }
  if (p !== 'plan') delete overlays.plan; if (p !== 'tours') { delete overlays.tour; delete overlays.itin; }
  applyPreset(prev, p);
  if (p === 'map') { if (sel) openSel(sel, { keepBack: true }); else renderHome(); } else { $('pbody').innerHTML = ''; $('pbody').scrollTop = 0; APP.onPage && APP.onPage(p); const y = PSCR[p]; if (y) requestAnimationFrame(() => { $('pbody').scrollTop = y; }); }
  if (MOBILE()) sheetTo(p === 'map' ? (sel ? 'half' : 'half') : (p === 'plan' || p === 'tours') ? 'half' : 'full');
  ui(); setTimeout(() => settle(0), 280); req(); }
document.querySelectorAll('#dock [data-pg]').forEach(b => b.onclick = () => { if (b.dataset.pg === page && !st.ui.lcol && !MOBILE() && page !== 'map') { setLcol(1); return; } showPage(b.dataset.pg); });
addEventListener('resize', () => { applyBody(); moveInd(); if (MOBILE()) { sheetTo(sheetState); layTo(layState); } else { $('panel').style.removeProperty('--ph'); } });

// ---------- 3D terrain mode (Mapbox GL + terrain-DEM; website version only) ----------
const R5 = v => Math.round(v * 1e5) / 1e5;
const ll5 = (x, y) => { const [a, b] = unproj(x, y); return [R5(a), R5(b)]; };
const zOfK = k => Math.log2(2 * Math.PI * D.proj.scale * k / 512), kOfZ = z => Math.pow(2, z) * 512 / (2 * Math.PI * D.proj.scale);
const zK = k => Math.max(0, zOfK(k) - .25); // pitched views read a little "further out" than the flat map
const dRings = d => d.split(/(?=M)/).map(s => s.replace(/^M/, '').replace(/Z\s*$/i, '').split(/L|Z/i).map(p => { const [x, y] = p.split(',').map(Number); return [x, y]; }).filter(p => isFinite(p[0]) && isFinite(p[1])).map(p => ll5(p[0], p[1]))).filter(r => r.length > 2).map(r => { r.push(r[0]); return r; });
const binLines = (B, m) => { const out = []; if (!B || !m || !m[1]) return out; const { co, start, len } = B; for (let i = m[0]; i < m[0] + m[1]; i++) { let o = start[i] * 2; const l = []; for (let q = 0; q < len[i]; q++, o += 2) l.push(ll5(co[o], co[o + 1])); if (l.length > 1) out.push(l); } return out; };
const geoLL = g => g.map(p => ll5(p[0], p[1]));
const FC = f => ({ type: 'FeatureCollection', features: f });
const ML = (c, props = {}) => ({ type: 'Feature', properties: props, geometry: { type: 'MultiLineString', coordinates: c } });
const PTF = (x, y, props) => ({ type: 'Feature', properties: props, geometry: { type: 'Point', coordinates: ll5(x, y) } });
const m3W = w => ['interpolate', ['exponential', 1.6], ['zoom'], 5, w * .55, 9, w * 1.1, 13, w * 2.2, 17, w * 5];
const FONT = ['DIN Pro Medium', 'Arial Unicode MS Regular'], FONTB = ['DIN Pro Bold', 'Arial Unicode MS Bold'], FONTI = ['DIN Pro Italic', 'Arial Unicode MS Regular'];
const HALO = { 'text-halo-color': 'rgba(0,0,0,.88)', 'text-halo-width': 1.5 };
let mbLibP = null;
const mbLib = () => mbLibP || (mbLibP = new Promise((ok, no) => { if (window.mapboxgl) return ok();
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = `https://api.mapbox.com/mapbox-gl-js/${MBVER}/mapbox-gl.css`; document.head.appendChild(css);
  const sc = document.createElement('script'); sc.src = `https://api.mapbox.com/mapbox-gl-js/${MBVER}/mapbox-gl.js`; sc.onload = () => ok(); sc.onerror = () => { mbLibP = null; no(new Error('lib')); }; document.head.appendChild(sc); }));
const M3B = [[-21, 19], [2.5, 38]]; // camera stays over Morocco + margin
const uniq = a => [...new Set(a)];
// round emoji badges (same look as the flat map), drawn on demand as map icons: id = b|colour|emoji|square
function m3Icon(id) { const [, col, e, sq] = id.split('|'), R = 11, P = 2, S = (R + 3) * 2 * P, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.scale(P, P); const m = S / P / 2;
  g.beginPath(); if (sq === '1') { const s = R * .95; g.roundRect ? g.roundRect(m - s, m - s, 2 * s, 2 * s, 5) : g.rect(m - s, m - s, 2 * s, 2 * s); } else g.arc(m, m, R, 0, 7);
  g.fillStyle = 'rgba(20,20,22,.82)'; g.fill(); g.lineWidth = 1.7; g.strokeStyle = col; g.stroke();
  g.font = `${Math.round(R * 1.1)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, m, m + 1);
  return { img: g.getImageData(0, 0, S, S), pr: P }; }
const icon = (col, e, sq) => `b|${col}|${e}|${sq ? 1 : 0}`;
// flat-map image layers, placed on the same Mercator rectangle the canvas uses (0,0 → 1000,1150)
const m3Corners = () => [ll5(0, 0), ll5(1000, 0), ll5(1000, 1150), ll5(0, 1150)];
function m3ElevURL() { if (!IMG.elev) return null; const c = document.createElement('canvas'); c.width = IMG.elev.width; c.height = IMG.elev.height; const g = c.getContext('2d'); g.scale(c.width / 1000, c.height / 1150); g.clip(P2.country); g.drawImage(IMG.elev, 0, 0, 1000, 1150); return c.toDataURL('image/png'); }
const absURL = u => new URL(u, location.href).href;
// buckets: one layer per "appears from this zoom" value, since Mapbox can't take a per-feature minzoom
const BK = (arr, f) => uniq(arr.map(f)).sort((a, b) => a - b);
function m3Static() {
  const ma = dRings(LN.base.country), S = (id, data) => M3.addSource(id, { type: 'geojson', data: data || FC([]) }), L = o => M3.addLayer(o);
  M3.addSource('m3ms', { type: 'vector', url: 'mapbox://mapbox.mapbox-streets-v8' });
  S('m3land', { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: ma } });
  S('m3mask', { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[-179, -80], [179, -80], [179, 84], [-179, 84], [-179, -80]], ...ma.map(r => r.slice().reverse())] } });
  S('m3ws', { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: dRings(MASK.ws) } });
  S('m3ctry', ML(ma)); S('m3reg', FC(P2.regions.map(r => ML(dRings(r.d), { iso: r.iso }))));
  M3.addSource('m3roads', { type: 'geojson', data: FC([]), tolerance: .6 });
  for (const id of ['m3svc', 'm3city', 'm3ov', 'm3ovp', 'm3sel', 'm3out', 'm3selp', 'm3cities', 'm3pois', 'm3pt', 'm3place', 'm3sta', 'm3air', 'm3shield', 'm3street', 'm3reglab', 'm3geo']) S(id);
  const C4 = m3Corners();
  for (const [id, url] of [['density', 'density.png'], ['geo', 'landcover.png'], ['relief', 'hillshade.png'], ['temp', 'temp_hi.png']]) M3.addSource('im-' + id, { type: 'image', url: absURL(url), coordinates: C4 });
  // --- area layers (under everything else)
  M3.addSource('demh', { type: 'raster-dem', url: 'mapbox://mapbox.mapbox-terrain-dem-v1', tileSize: 512, maxzoom: 14 });
  L({ id: 'm3-hill', type: 'hillshade', source: 'demh', paint: { 'hillshade-exaggeration': .38, 'hillshade-shadow-color': '#24170c', 'hillshade-highlight-color': 'rgba(255,244,225,.3)', 'hillshade-accent-color': '#3a2a1a', 'hillshade-illumination-direction': 315, 'hillshade-illumination-anchor': 'map' } });
  L({ id: 'm3-land', type: 'fill', source: 'm3land', paint: { 'fill-color': '#111113' } });
  // night: NASA Black Marble city lights (VIIRS), kept only where it is bright, plus glowing streets once zoomed in
  M3.addSource('m3lights', { type: 'raster', tiles: ['https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png'], tileSize: 256, maxzoom: 8, attribution: 'Night lights: NASA Black Marble' });
  L({ id: 'm3-lights', type: 'raster', source: 'm3lights', layout: { visibility: 'none' }, paint: { 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 9, 1, 13, .35], 'raster-color-mix': [.6, .8, .3, 0], 'raster-color-range': [0, 1.7], 'raster-color': ['interpolate', ['linear'], ['raster-value'], 0, 'rgba(0,0,0,0)', .22, 'rgba(0,0,0,0)', .35, 'rgba(255,170,70,.45)', .7, 'rgba(255,205,120,.85)', 1.2, 'rgba(255,240,200,1)'], 'raster-fade-duration': 0 } });
  for (const [id, cls, w, mz, col] of [['m3-glow-a', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'], 2.2, 8.5, '#ffb347'], ['m3-glow-b', ['street', 'street_limited'], 1.3, 11, '#ffc36b']]) {
    L({ id: id + 'h', type: 'line', source: 'm3ms', 'source-layer': 'road', minzoom: mz, layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' }, filter: ['match', ['get', 'class'], cls, true, false], paint: { 'line-color': col, 'line-opacity': .28, 'line-blur': 6, 'line-width': m3W(w * 4) } });
    L({ id, type: 'line', source: 'm3ms', 'source-layer': 'road', minzoom: mz, layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' }, filter: ['match', ['get', 'class'], cls, true, false], paint: { 'line-color': '#ffe2a8', 'line-opacity': .8, 'line-width': m3W(w * .6) } }); }
  L({ id: 'm3-elev', type: 'background', layout: { visibility: 'none' }, paint: { 'background-opacity': 0 } }); // placeholder so elevation slots in at the right depth
  L({ id: 'm3-im-relief', type: 'raster', source: 'im-relief', paint: { 'raster-opacity': 0, 'raster-fade-duration': 0 } });
  L({ id: 'm3-im-geo', type: 'raster', source: 'im-geo', paint: { 'raster-opacity': 0, 'raster-fade-duration': 0 } });
  L({ id: 'm3-dens-wash', type: 'fill', source: 'm3land', paint: { 'fill-color': '#000', 'fill-opacity': .35 } });
  L({ id: 'm3-im-density', type: 'raster', source: 'im-density', paint: { 'raster-opacity': .85, 'raster-fade-duration': 0 } });
  L({ id: 'm3-im-temp', type: 'raster', source: 'im-temp', paint: { 'raster-opacity': 0, 'raster-fade-duration': 0 } });
  L({ id: 'm3-mask', type: 'fill', source: 'm3mask', paint: { 'fill-color': '#25272c', 'fill-opacity': .93 } });
  L({ id: 'm3-ws', type: 'fill', source: 'm3ws', paint: { 'fill-color': 'rgba(6,8,12,.7)' } });
  L({ id: 'm3-reg', type: 'line', source: 'm3reg', paint: { 'line-color': 'rgba(255,255,255,.45)', 'line-width': 1.1, 'line-dasharray': [3, 2] } });
  L({ id: 'm3-ctry', type: 'line', source: 'm3ctry', paint: { 'line-color': 'rgba(255,255,255,.8)', 'line-width': 1.6 } });
  // --- lines
  L({ id: 'm3-river', type: 'line', source: 'm3roads', filter: ['==', ['get', 'c'], 'river'], minzoom: zK(1.4), paint: { 'line-color': 'rgba(64,140,255,.75)', 'line-width': m3W(1) } });
  const MS = (id, cls, c, w, mz, dash) => L({ id, type: 'line', source: 'm3ms', 'source-layer': 'road', minzoom: mz, filter: ['match', ['get', 'class'], cls, true, false], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c, 'line-opacity': .85, 'line-width': m3W(w), ...(dash ? { 'line-dasharray': dash } : {}) } });
  MS('m3-r-minor', ['street', 'street_limited', 'service'], '#c9c4bb', .9, zK(13));
  MS('m3-r-unpaved_minor', ['track'], '#a07a52', .9, zK(13), [3 / .9, 2 / .9]);
  MS('m3-r-walk', ['path', 'pedestrian'], '#e8e4dc', .8, zK(32), [1, 2.2]);
  for (let i = ROADS.length - 1; i >= 0; i--) { const [key, , c, w, mk, dash] = ROADS[i]; if (key === 'minor' || key === 'walk' || key === 'unpaved_minor') continue;
    const o = { id: 'm3-r-' + key, type: 'line', source: 'm3roads', filter: ['==', ['get', 'c'], key], minzoom: mk > 0 ? zK(mk) : 0, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': c, 'line-width': m3W(w) } };
    if (dash) o.paint['line-dasharray'] = dash.map(d => d / w); L(o); }
  L({ id: 'm3-rail', type: 'line', source: 'm3roads', filter: ['match', ['get', 'c'], ['rail', 'rail_hs'], true, false], paint: { 'line-color': 'rgba(229,229,234,.55)', 'line-width': m3W(1) } });
  L({ id: 'm3-railc', type: 'line', source: 'm3roads', filter: ['==', ['get', 'c'], 'rail_construction'], paint: { 'line-color': C.cyan, 'line-width': m3W(1.4), 'line-dasharray': [4, 3] } });
  L({ id: 'm3-citybus', type: 'line', source: 'm3city', filter: ['==', ['get', 'k'], 'bus'], minzoom: zK(12), paint: { 'line-color': ['get', 'col'], 'line-opacity': .65, 'line-width': m3W(1.3) } });
  L({ id: 'm3-tram', type: 'line', source: 'm3city', filter: ['==', ['get', 'k'], 'tram'], minzoom: zK(6), paint: { 'line-color': ['get', 'col'], 'line-opacity': .95, 'line-width': m3W(3) } });
  L({ id: 'm3-svc-glow', type: 'line', source: 'm3svc', filter: ['==', ['get', 'glow'], 1], paint: { 'line-color': ['get', 'col'], 'line-opacity': .25, 'line-width': ['+', 5, ['*', ['get', 'w'], 1.4]], 'line-blur': 3 } });
  L({ id: 'm3-svc', type: 'line', source: 'm3svc', filter: ['!=', ['get', 'dash'], 1], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'col'], 'line-opacity': ['get', 'a'], 'line-width': ['interpolate', ['linear'], ['zoom'], 5, ['*', ['get', 'w'], .7], 12, ['*', ['get', 'w'], 1.6]] } });
  L({ id: 'm3-svc-d', type: 'line', source: 'm3svc', filter: ['==', ['get', 'dash'], 1], paint: { 'line-color': ['get', 'col'], 'line-opacity': ['get', 'a'], 'line-width': ['get', 'w'], 'line-dasharray': [1.2, 2.4] } });
  L({ id: 'm3-ov-glow', type: 'line', source: 'm3ov', paint: { 'line-color': ['get', 'col'], 'line-opacity': .3, 'line-width': ['+', 6, ['get', 'w']], 'line-blur': 4 } });
  L({ id: 'm3-ov', type: 'line', source: 'm3ov', filter: ['!=', ['get', 'dash'], 1], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'col'], 'line-opacity': ['get', 'a'], 'line-width': ['get', 'w'] } });
  L({ id: 'm3-ov-d', type: 'line', source: 'm3ov', filter: ['==', ['get', 'dash'], 1], paint: { 'line-color': ['get', 'col'], 'line-opacity': ['get', 'a'], 'line-width': ['get', 'w'], 'line-dasharray': [2, 1.6] } });
  L({ id: 'm3-selreg-f', type: 'fill', source: 'm3sel', paint: { 'fill-color': 'rgba(100,210,255,.14)' } });
  L({ id: 'm3-selreg', type: 'line', source: 'm3sel', paint: { 'line-color': 'rgba(100,210,255,.95)', 'line-width': 2.4 } });
  L({ id: 'm3-out-f', type: 'fill', source: 'm3out', paint: { 'fill-color': 'rgba(100,210,255,.25)' } });
  L({ id: 'm3-out', type: 'line', source: 'm3out', paint: { 'line-color': C.cyan, 'line-width': 2.8 } });
  // --- labels and markers (later layers sit on top and win label collisions)
  const T = (o, paint = {}) => L({ type: 'symbol', ...o, paint: { 'text-color': '#fff', ...HALO, ...paint } });
  T({ id: 'm3-geo', source: 'm3geo', maxzoom: zK(9), layout: { 'text-field': ['get', 'n'], 'text-font': FONTI, 'text-size': ['interpolate', ['linear'], ['zoom'], 5, 11.5, 8.5, 14], 'text-letter-spacing': .04, 'text-max-width': 8 } }, { 'text-color': ['get', 'col'], 'text-halo-width': 1.2 });
  T({ id: 'm3-wslab', source: 'm3geo', filter: ['==', ['get', 'ws'], 1], maxzoom: zK(6), layout: { 'text-field': ['get', 'n'], 'text-font': FONT, 'text-size': 11.5 } }, { 'text-color': 'rgba(235,235,245,.4)' });
  for (const z of [40, 60, 90]) T({ id: 'm3-street-' + z, source: 'm3street', filter: ['==', ['get', 'mk'], z], minzoom: zK(z), layout: { 'text-field': ['get', 'n'], 'text-font': FONT, 'text-size': 10.5, 'text-rotate': ['get', 'a'], 'text-rotation-alignment': 'map', 'text-pitch-alignment': 'map', 'text-max-angle': 90 } }, { 'text-color': 'rgba(235,235,245,.8)' });
  for (const [Lt, [bg, fg]] of Object.entries(SHC)) T({ id: 'm3-sh-' + Lt, source: 'm3shield', filter: ['==', ['get', 'L'], Lt], minzoom: zK(SHK[Lt]), layout: { 'text-field': ['get', 'n'], 'text-font': FONTB, 'text-size': 10, 'text-padding': 40, 'symbol-sort-key': ['get', 'r'] } }, { 'text-color': fg, 'text-halo-color': bg, 'text-halo-width': 3.5, 'text-halo-blur': 0 });
  for (const mk of BK(Object.values({ city: 4, town: 5, village: 9, suburb: 12, hamlet: 22, neighbourhood: 22, quarter: 20, locality: 26, x: 30 }), v => v)) T({ id: 'm3-place-' + mk, source: 'm3place', filter: ['==', ['get', 'mk'], mk], minzoom: zK(mk), layout: { 'text-field': ['get', 'n'], 'text-font': FONT, 'text-size': ['get', 'fs'], 'text-max-width': 8 } }, { 'text-color': 'rgba(235,235,245,.78)' });
  for (const mk of BK(Object.values(OSMK), v => v[2])) { L({ id: 'm3-pt-' + mk, type: 'symbol', source: 'm3pt', filter: ['==', ['get', 'mk'], mk], minzoom: zK(mk), layout: { 'icon-image': ['get', 'ic'], 'icon-size': ['interpolate', ['linear'], ['zoom'], zK(mk), .82, zK(mk * 3), 1], 'icon-allow-overlap': true, 'symbol-sort-key': ['get', 'r'] } });
    T({ id: 'm3-ptl-' + mk, source: 'm3pt', filter: ['all', ['==', ['get', 'mk'], mk], ['!=', ['get', 'n'], '']], minzoom: zK(mk * 1.8), layout: { 'text-field': ['get', 'n'], 'text-font': FONT, 'text-size': 11, 'text-anchor': 'left', 'text-offset': [1.3, 0], 'text-optional': true, 'text-max-width': 9 } }, { 'text-color': ['get', 'col'] }); }
  L({ id: 'm3-air', type: 'symbol', source: 'm3air', layout: { 'icon-image': ['get', 'ic'], 'icon-allow-overlap': true, 'text-field': ['get', 'n'], 'text-font': FONTB, 'text-size': 11, 'text-anchor': 'left', 'text-offset': [1.3, 0], 'text-optional': true }, paint: { 'text-color': '#e5e5ea', ...HALO } });
  L({ id: 'm3-sta', type: 'symbol', source: 'm3sta', minzoom: zK(2.2), layout: { 'icon-image': ['get', 'ic'], 'icon-size': ['interpolate', ['linear'], ['zoom'], zK(2.2), .55, zK(5), .9], 'icon-allow-overlap': true } });
  T({ id: 'm3-sta-l', source: 'm3sta', minzoom: zK(5), layout: { 'text-field': ['get', 'n'], 'text-font': FONT, 'text-size': 11, 'text-anchor': 'left', 'text-offset': [1.2, 0], 'text-optional': true } }, { 'text-color': TC.lab });
  for (const mk of [0, 4.5, 11]) L({ id: 'm3-poi-' + mk, type: 'symbol', source: 'm3pois', filter: ['==', ['get', 'mk'], mk], minzoom: mk ? zK(mk) : 0, layout: { 'icon-image': ['get', 'ic'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 5, .85, 10, 1.05], 'icon-allow-overlap': true, 'symbol-sort-key': ['get', 'r'] } });
  for (const lk of [3.2, 16]) T({ id: 'm3-poil-' + lk, source: 'm3pois', filter: ['==', ['get', 'lk'], lk], minzoom: zK(lk), layout: { 'text-field': ['get', 'n'], 'text-font': FONTB, 'text-size': 12, 'text-anchor': 'left', 'text-offset': [1.35, 0], 'text-optional': true, 'text-max-width': 10, 'symbol-sort-key': ['get', 'r'] } }, { 'text-color': ['get', 'col'] });
  for (const mk of uniq([2, ...Object.values(TIERK)])) L({ id: 'm3-city-' + mk, type: 'circle', source: 'm3cities', filter: ['==', ['get', 'mk'], mk], minzoom: mk ? zK(mk) : 0, paint: { 'circle-radius': ['get', 'rad'], 'circle-color': ['get', 'col'], 'circle-stroke-color': ['case', ['==', ['get', 'cap'], 1], '#fff', '#000'], 'circle-stroke-width': ['case', ['==', ['get', 'cap'], 1], 3, 1.6], 'circle-pitch-alignment': 'viewport', 'circle-pitch-scale': 'viewport' } });
  for (const lk of [0, 1.7, 5, 6.5]) T({ id: 'm3-cityl-' + lk, source: 'm3cities', filter: ['==', ['get', 'lk'], lk], minzoom: lk ? zK(lk) : 0, layout: { 'text-field': ['get', 'n'], 'text-font': ['step', ['get', 'tier'], ['literal', FONTB], 3, ['literal', FONT]], 'text-size': ['get', 'fs'], 'text-anchor': 'left', 'text-offset': [.85, 0], 'symbol-sort-key': ['get', 'tier'] } });
  T({ id: 'm3-reglab', source: 'm3reglab', maxzoom: zK(4.5) + .3, layout: { 'text-field': ['get', 'n'], 'text-font': FONTB, 'text-size': 10.5, 'text-letter-spacing': .1, 'text-max-width': 9, 'text-allow-overlap': false } }, { 'text-color': ['case', ['==', ['get', 'on'], 1], '#64d2ff', 'rgba(255,255,255,.72)'] });
  const OVZ = ['all', ['>=', ['zoom'], ['get', 'mz']], ['<', ['zoom'], ['get', 'xz']]];
  L({ id: 'm3-ovp', type: 'circle', source: 'm3ovp', filter: ['all', OVZ, ['==', ['get', 'ic'], '']], paint: { 'circle-radius': ['get', 'r'], 'circle-color': ['get', 'col'], 'circle-stroke-color': '#000', 'circle-stroke-width': 2, 'circle-pitch-alignment': 'viewport', 'circle-pitch-scale': 'viewport' } });
  if (window.SVSPRITE) for (const k of ['need', 'want', 'browse', 'food', 'sugg', ...Object.keys(window.SVEXTRA || {})]) { const c = window.SVSPRITE(k); if (!M3.hasImage('svi-' + k)) M3.addImage('svi-' + k, c.getContext('2d').getImageData(0, 0, c.width, c.height), { pixelRatio: 2.4 }); }
  L({ id: 'm3-ovp-i', type: 'symbol', source: 'm3ovp', filter: ['all', OVZ, ['!=', ['get', 'ic'], '']], layout: { 'icon-image': ['concat', 'svi-', ['get', 'ic']], 'icon-allow-overlap': true, 'icon-ignore-placement': true } });
  L({ id: 'm3-ovp-n', type: 'symbol', source: 'm3ovp', filter: ['all', OVZ, ['>=', ['zoom'], ['get', 'nz']]], layout: { 'text-field': ['get', 'nm'], 'text-font': FONTB, 'text-size': 12, 'text-anchor': 'left', 'text-offset': [1.3, 0], 'text-optional': true, 'text-max-width': 12 }, paint: { 'text-color': '#fff', ...HALO } });
  L({ id: 'm3-ovp-l', type: 'symbol', source: 'm3ovp', filter: OVZ, layout: { 'text-field': ['get', 'lab'], 'text-font': FONTB, 'text-size': 11, 'text-allow-overlap': true, 'text-ignore-placement': true }, paint: { 'text-color': '#000' } });
  L({ id: 'm3-selp', type: 'circle', source: 'm3selp', paint: { 'circle-radius': 15, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2.6, 'circle-pitch-alignment': 'viewport', 'circle-pitch-scale': 'viewport' } });
  T({ id: 'm3-selp-l', source: 'm3selp', layout: { 'text-field': ['get', 'n'], 'text-font': FONTB, 'text-size': 13, 'text-anchor': 'left', 'text-offset': [1.6, 0], 'text-allow-overlap': true } });
}
// layers that can be tapped, and what each tap opens
let m3HitL = null; const M3HIT = () => m3HitL || (m3HitL = M3.getStyle().layers.map(l => l.id).filter(id => /^m3-(city-|cityl-|poi-|poil-|pt-|ptl-|sta|air|reglab)/.test(id)));
const m3Hit = q => q.t === 'c' ? { t: 'c', o: D.cities[q.i] } : q.t === 'p' ? { t: 'p', o: D.pois[q.i] } : q.t === 'o' ? PT && { t: 'o', o: PT.pts[q.i] } : q.t === 'a' ? { t: 'a', o: D.airports[q.i] } : q.t === 's' ? { t: 's', o: TR.stations[q.k] } : q.t === 'g' ? { t: 'g', o: P2.regions[q.i] } : null;
let m3ElevOn = false;
function m3Images() { // flat-map image layers with the same strengths the canvas uses
  const sat = st.type === 'sat', op = (id, v) => M3.getLayer(id) && M3.setPaintProperty(id, 'raster-opacity', v), vis = (id, on) => M3.getLayer(id) && M3.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
  if (M3.getLayer('satellite')) vis('satellite', sat); vis('m3-land', !sat);
  op('m3-im-relief', st.base.relief ? ['interpolate', ['linear'], ['zoom'], zOfK(5), sat ? .16 : .75, zOfK(11), 0] : 0);
  op('m3-im-geo', st.base.geo ? ['interpolate', ['linear'], ['zoom'], zOfK(14), sat ? .42 : .8, zOfK(54), (sat ? .42 : .8) * .35] : 0);
  vis('m3-im-density', st.base.density); vis('m3-dens-wash', st.base.density && sat); op('m3-im-density', sat ? .85 : .9);
  if (st.base.elev && !IMG.elev) buildElev();
  if (st.base.elev && IMG.elev && !m3ElevOn) { const u = m3ElevURL(); if (u) { M3.addSource('im-elev', { type: 'image', url: u, coordinates: m3Corners() }); M3.addLayer({ id: 'm3-im-elev', type: 'raster', source: 'im-elev', paint: { 'raster-opacity': 0, 'raster-fade-duration': 0 } }, 'm3-elev'); m3ElevOn = true; } }
  if (m3ElevOn) op('m3-im-elev', st.base.elev ? (sat ? .55 : .9) : 0);
  const tk = window.EXTRA && window.EXTRA.temp(); op('m3-im-temp', tk ? (sat ? .62 : .72) : 0); if (tk && tk !== m3TempK && M3.getSource('im-temp')) { M3.getSource('im-temp').updateImage({ url: absURL('temp_' + tk + '.png'), coordinates: m3Corners() }); m3TempK = tk; } }
let m3TempK = 'hi';
function m3Data() { // rebuild what depends on toggles / selection / overlays
  if (!M3 || !m3Ready) return; const s = id => M3.getSource(id), B = L1 || L0, meta = L1 ? LN.L1 : LN.L0;
  const sig = JSON.stringify([window.EXTRA && window.EXTRA.sig(), st.ui.tod, st.ui.nightCol, st.type, st.color, st.master, st.roads, st.svc, st.base, st.cats, st.osm, st.tiers, st.labels, !!L1, !!PT, !!RL, !!IMG.elev, sel && (sel.t + (sel.o.name || sel.o.n || (sel.o[3] && sel.o[3].n) || sel.o.i || sel.o.code)), selRegion && selRegion.iso, selOutline && selOutline.i, Object.keys(overlays).map(k => k + overlays[k].map(o => [o.geo ? o.geo.length : 0, o.c, o.w, o.alpha, o.pts && o.pts.map(String).join('/'), o.minK, o.maxK, o.hi, o.names && o.names.join('/')].join(':')).join())]);
  if (sig === m3Sig) return; setTimeout(m3Night, 0); const roadsChanged = !m3Sig || m3L1 !== !!L1; m3Sig = sig; m3Images();
  if (roadsChanged) { m3L1 = !!L1; const f = []; for (const key of ['river', 'motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unpaved', 'track', 'rail', 'rail_hs', 'rail_construction']) if (meta[key]) f.push(ML(binLines(B, meta[key]), { c: key })); s('m3roads').setData(FC(f));
    if (L1) { const cf = [], { col } = L1, colOf = i => { let cs = LN.cols[col[i]] || ''; if (!/^#?[0-9a-f]{3,6}$/i.test(cs) && !/^[a-z]+$/i.test(cs)) return null; return cs[0] === '#' || /^[a-z]+$/i.test(cs) ? cs : '#' + cs; };
      for (const [kk, def] of [['bus', TC.cbus], ['tram', TC.tram]]) { const m = LN.L1[kk]; if (!m) continue; for (let i = m[0]; i < m[0] + m[1]; i++) { const l = binLines(L1, [i, 1]); if (l.length) cf.push(ML(l, { k: kk, col: def })); } } s('m3city').setData(FC(cf)); } }
  const vis = (id, on) => { if (M3.getLayer(id)) M3.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'); };
  for (const [key] of ROADS) vis('m3-r-' + key, st.master.roads && st.roads[key]);
  vis('m3-river', st.base.rivers); vis('m3-reg', st.base.regions); vis('m3-rail', st.master.svc && st.svc.railbase); vis('m3-railc', st.master.svc && st.svc.railbase);
  vis('m3-tram', st.master.svc && st.svc.tram); vis('m3-citybus', st.master.svc && st.svc.citybus); vis('m3-geo', st.base.georg);
  const sv = [];
  if (TR && st.master.svc) { if (st.svc.taxi) for (const t of TR.taxis) sv.push(ML([geoLL(t.geo)], { col: TC.taxi, w: 1.6, a: .85, dash: 1 }));
    if (st.svc.bus) for (const b of TR.buses) sv.push(ML([geoLL(b.geo)], { col: TC.bus, w: freqW(b.perDay) * .9, a: .6 }));
    for (const t of TR.trains) { const hs = t.kind === 'hs'; if (hs ? !st.svc.boraq : !st.svc.intercity) continue; sv.push(ML([geoLL(t.geo)], { col: hs ? TC.hs : TC.train, w: hs ? 4 : freqW(t.perDay), a: hs ? 1 : .9, glow: hs ? 1 : 0 })); } }
  s('m3svc').setData(FC(sv));
  const ov = []; for (const n in overlays) for (const o of overlays[n]) if (o.geo && o.geo.length > 1) ov.push(ML([geoLL(o.geo)], { col: o.c, w: o.w || 4, a: o.alpha ?? 1, dash: o.dash ? 1 : 0 })); s('m3ov').setData(FC(ov));
  const op = []; for (const n in overlays) overlays[n].forEach((o, j) => { if (o.pts) o.pts.forEach((q, i) => { if (q && isFinite(q[0])) op.push(PTF(q[0], q[1], { col: o.c || '#fff', lab: o.lab ? String(o.lab[i] ?? '') : String(i + 1), r: (o.r || 9) + 1, mz: o.minK != null ? zOfK(o.minK) : 0, xz: o.maxK != null ? zOfK(o.maxK) : 30, nz: o.nameK != null ? zOfK(o.nameK) : 0, nm: o.names ? String(o.names[i] || '') : '', ic: o.ico || '', pk: o.pick ? n + '|' + j + '|' + i : '' })); }); }); s('m3ovp').setData(FC(op));
  s('m3sel').setData(selRegion ? { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: dRings(selRegion.d) } } : FC([]));
  s('m3out').setData(selOutline ? { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: selOutline.p.map(r => { const q = r.map(p => ll5(p[0], p[1])); q.push(q[0]); return q; }) } } : FC([]));
  // labels + markers
  s('m3reglab').setData(FC(P2.regions.map((r, i) => PTF(r.lx, r.ly, { t: 'g', i, n: r.name.toUpperCase(), on: selRegion === r ? 1 : 0 }))));
  const GC = { mtn: 'rgba(220,180,140,.85)', erg: 'rgba(255,200,110,.9)', reg: 'rgba(220,190,150,.7)', oasis: 'rgba(120,230,160,.85)', plain: 'rgba(200,220,150,.65)' };
  s('m3geo').setData(FC([...GEO_LABELS.map(g => PTF(g.x, g.y, { n: g[0], col: GC[g[3]] || '#ddd' })), PTF(330, 760, { n: 'Western Sahara · not covered', ws: 1, col: 'rgba(235,235,245,.4)' })]));
  const clsK = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'];
  s('m3shield').setData(FC(RL && st.master.roads && st.base.shields ? RL.shields.filter(q => st.roads[clsK[q[3]]] && SHC[q[2][0]]).map(q => PTF(q[0], q[1], { n: q[2], L: q[2][0], r: q[3] })) : []));
  s('m3street').setData(FC(RL && st.master.roads && st.base.streets ? RL.streets.map(q => PTF(q[0], q[1], { n: clean(q[2]), a: q[3], mk: q[4] === 3 ? 90 : q[4] === 2 ? 60 : 40 })) : []));
  const PLK = { city: 4, town: 5, village: 9, suburb: 12, hamlet: 22, neighbourhood: 22, quarter: 20, locality: 26 }, pl = [], pt = [];
  if (PT && st.master.osm) PT.pts.forEach((q, i) => { const kind = PT.kinds[q[2]], d = q[3];
    if (kind === 'place') { if (st.labels && d.n) pl.push(PTF(q[0], q[1], { n: d.n, mk: PLK[d.pl] || 30, fs: d.pl === 'town' ? 12 : 11 })); return; }
    const cfg = OSMK[kind]; if (!cfg || !st.osm[kind]) return; pt.push(PTF(q[0], q[1], { t: 'o', i, n: d.n || '', mk: cfg[2], col: cfg[1], ic: icon(cfg[1], emo(q, kind)), r: d.n ? 0 : 1 })); });
  s('m3place').setData(FC(pl)); s('m3pt').setData(FC(pt));
  s('m3air').setData(FC(st.master.svc && st.svc.air ? D.airports.map((a, i) => [a, i]).filter(([a]) => unproj(...a.xy)[1] >= 27.6667).map(([a, i]) => PTF(a.xy[0], a.xy[1], { t: 'a', i, n: a.code, ic: icon('#e5e5ea', '✈️') })) : []));
  s('m3sta').setData(FC(TR && st.master.svc && st.svc.intercity ? Object.entries(TR.stations).map(([k, v]) => PTF(v.xy[0], v.xy[1], { t: 's', k, n: v.n, ic: icon(TC.train, '🚆') })) : []));
  s('m3pois').setData(FC(st.master.cats ? D.pois.filter(p => st.cats[p.cat]).map(p => PTF(p.x, p.y, { t: 'p', i: p.i, n: p.name, col: CATS[p.cat][1], ic: icon(CATS[p.cat][1], CATS[p.cat][2], p.kind === 'museum'), mk: p.kind === 'museum' ? 11 : p.urban ? 4.5 : 0, lk: p.urban ? 16 : 3.2, r: p.onRoute === 'Yes' ? 0 : 1 })) : []));
  const f = SCH[st.color].f;
  s('m3cities').setData(FC(st.master.cities ? D.cities.filter(c => st.tiers[c.tier]).map(c => { const t = c.tier, mk = t === 4 && c.dec ? 2 : TIERK[t];
    return PTF(c.x, c.y, { t: 'c', i: c.i, n: c.name, tier: t, col: f(c), cap: c.capital ? 1 : 0, rad: [0, 8, 6, 4.5, 3.6][t], mk, lk: Math.max([0, 0, 1.7, 5, 6.5][t], 0), fs: [0, 15, 13, 12, 11.5][t] }); }) : []));
  const so = sel && sel.o, sx = so && (so.x ?? (so.xy ? so.xy[0] : so[0])), sy = so && (so.y ?? (so.xy ? so.xy[1] : so[1]));
  s('m3selp').setData(sx != null && isFinite(sx) && sel.t !== 'g' && sel.t !== 'f' ? FC([PTF(sx, sy, { n: sel.t === 'c' ? '' : (so.name || so.n || (so[3] && so[3].n) || so.code || '') })]) : FC([]));
}

// ---- camera controls: right-drag, Ctrl-drag or Space + drag tilts and turns; wheel zooms; two fingers on a trackpad pan
let m3Space = false, m3Spin = null;
const typing = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable); };
addEventListener('keydown', e => { if (e.code !== 'Space' || !M3ON || typing()) return; e.preventDefault(); if (m3Space) return; m3Space = true; if (M3) { M3.dragPan.disable(); M3.getCanvas().style.cursor = 'grab'; } });
const m3SpaceUp = () => { if (!m3Space) return; m3Space = false; if (M3) { M3.dragPan.enable(); M3.getCanvas().style.cursor = ''; } };
addEventListener('keyup', e => { if (e.code === 'Space') m3SpaceUp(); }); addEventListener('blur', m3SpaceUp);
function m3Ctl() {
  const el = M3.getCanvasContainer();
  M3.dragRotate.disable(); // replaced below, so right-drag, Ctrl-drag and Space-drag all behave the same
  const zoomAt = (dz, pt, dur) => { const z = Math.max(4.3, Math.min(19, M3.getZoom() + dz)); M3.easeTo({ zoom: z, around: M3.unproject(pt), duration: dur, easing: t => 1 - Math.pow(1 - t, 3) }); };
  el.addEventListener('wheel', e => { e.preventDefault(); if (FL) return; const r = el.getBoundingClientRect(), pt = [e.clientX - r.left, e.clientY - r.top], w = wheelAct(e);
    if (w.pan) { M3.panBy(w.pan, { duration: 0 }); return; } zoomAt(w.z / Math.LN2, pt, w.step ? 180 : 0); }, { passive: false });
  el.addEventListener('mousedown', e => { const turn = e.button === 2 || (e.button === 0 && (m3Space || e.ctrlKey)); if (e.button === 1) { e.preventDefault(); return; } if (!turn) return;
    e.preventDefault(); e.stopPropagation(); m3Spin = null; let lx = e.clientX, ly = e.clientY, lt = performance.now(), vb = 0, vp = 0; M3.getCanvas().style.cursor = 'grabbing';
    const mv = ev => { const t = performance.now(), dt = Math.max(1, t - lt), db = (ev.clientX - lx) * .45, dp = -(ev.clientY - ly) * .35; vb = vb * .5 + db / dt * .5; vp = vp * .5 + dp / dt * .5; lx = ev.clientX; ly = ev.clientY; lt = t;
      M3.jumpTo({ bearing: M3.getBearing() + db, pitch: Math.max(0, Math.min(85, M3.getPitch() + dp)) }); };
    const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); M3.getCanvas().style.cursor = m3Space ? 'grab' : '';
      if (performance.now() - lt < 120 && Math.hypot(vb, vp) > .02) { let t0 = performance.now(); const sp = m3Spin = () => { if (m3Spin !== sp) return; const t = performance.now(), dt = Math.min(40, t - t0); t0 = t; vb *= Math.pow(.94, dt / 16); vp *= Math.pow(.94, dt / 16);
        M3.jumpTo({ bearing: M3.getBearing() + vb * dt, pitch: Math.max(0, Math.min(85, M3.getPitch() + vp * dt)) }); if (Math.hypot(vb, vp) > .004) requestAnimationFrame(sp); else m3Spin = null; }; requestAnimationFrame(sp); } };
    addEventListener('mousemove', mv); addEventListener('mouseup', up); }, true);
  /* one-finger zoom: double-tap, hold and drag (down = in, up = out) */
  { let tu = { t: 0, x: 0, y: 0 }, z = null, dn = { x: 0, y: 0 };
    el.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || FL) return; dn = { x: e.clientX, y: e.clientY }; const now = performance.now(); if (now - tu.t < 320 && Math.hypot(e.clientX - tu.x, e.clientY - tu.y) < 42) { const r = el.getBoundingClientRect(); z = { y0: e.clientY, pt: [e.clientX - r.left, e.clientY - r.top], z0: M3.getZoom(), moved: 0 }; z.ll = M3.unproject(z.pt); M3.dragPan.disable(); M3.touchZoomRotate.disable(); M3.doubleClickZoom.disable(); } }, true);
    el.addEventListener('pointermove', e => { if (!z) return; const dd = e.clientY - z.y0; z.moved = Math.max(z.moved, Math.abs(dd)); if (z.moved > 6) M3.easeTo({ zoom: Math.max(4.3, Math.min(19, z.z0 + dd * .016)), around: z.ll, duration: 0 }); }, true);
    const end = e => { if (e.pointerType === 'touch' && !z) { if (e.type === 'pointerup' && Math.hypot(e.clientX - dn.x, e.clientY - dn.y) < 10) tu = { t: performance.now(), x: e.clientX, y: e.clientY }; return; } if (!z) return; const was = z; z = null; tu.t = 0; M3.dragPan.enable(); M3.touchZoomRotate.enable(); setTimeout(() => M3.doubleClickZoom.enable(), 400); if (was.moved <= 6 && e.type === 'pointerup') zoomAt(1, was.pt, 220); };
    el.addEventListener('pointerup', end, true); el.addEventListener('pointercancel', end, true); }
  M3.on('movestart', e => { if (e.originalEvent && e.originalEvent.type !== 'mousemove') m3Spin = null; });
  el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('auxclick', e => { if (e.button === 1) e.preventDefault(); });
  M3.on('styleimagemissing', e => { if (!e.id.startsWith('b|') || M3.hasImage(e.id)) return; const { img, pr } = m3Icon(e.id); M3.addImage(e.id, img, { pixelRatio: pr }); });
  M3.on('click', e => { if (m3Space) return; const p = e.point; { const ov = M3.queryRenderedFeatures([[p.x - 10, p.y - 10], [p.x + 10, p.y + 10]], { layers: ['m3-ovp', 'm3-ovp-i'] }).find(f => f.properties.pk); if (ov) { const [n, j, i] = ov.properties.pk.split('|'), o = overlays[n] && overlays[n][+j]; if (o && o.pick) { o.pick(+i); return; } } } const f = M3.queryRenderedFeatures([[p.x - 9, p.y - 9], [p.x + 9, p.y + 9]], { layers: M3HIT() }).find(f => f.properties.t);
    if (f) { const h = m3Hit(f.properties); if (h && h.o) { m3Fly = h.t === 'g'; openSel(h); if (h.t === 'g') APP.fitReg(h.o); m3Fly = true; } return; }
    const [wx, wy] = proj(e.lngLat.lng, e.lngLat.lat);
    if (M3.getZoom() > zOfK(8)) { if (OUT) { const fo = outlineAt(wx, wy); if (fo) { m3Fly = false; openSel({ t: 'f', o: fo }); m3Fly = true; return; } } else loadOut(); }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const inMA = P2.country ? ctx.isPointInPath(P2.country, wx, wy) : true; ctx.restore();
    if (!inMA && !MOBILE()) { if (sel) { sel = null; selOutline = null; selRegion = null; fromPage = null; renderHome(); } setLcol(1); req(); return; }
    if (sel) closePanel(); });
  M3.on('mousemove', e => { if (m3Space) return; const p = e.point, f = M3.queryRenderedFeatures([[p.x - 7, p.y - 7], [p.x + 7, p.y + 7]], { layers: M3HIT() }).some(f => f.properties.t); M3.getCanvas().style.cursor = f ? 'pointer' : ''; });
  M3.on('rotate', m3Compass); M3.on('pitch', m3Compass);
}
function m3Compass() { const b = $('b3n'); if (!b || !M3) return; b.querySelector('svg').style.transform = `rotate(${-M3.getBearing()}deg)`; b.title = `Bearing ${Math.round(M3.getBearing())}°, tilt ${Math.round(M3.getPitch())}°: tap to face north`; }
let m3Fly = true;
const m3Pad = () => { const p = pads(); return { top: p.t || 0, bottom: p.b || 0, left: p.l || 0, right: p.r || 0 }; };
const m3C = t => { const p = pads(), cx = (p.l || 0) + (W - (p.l || 0) - (p.r || 0)) / 2, cy = (p.t || 0) + (H - (p.t || 0) - (p.b || 0)) / 2; return { cx, cy, ll: unproj((cx - t.x) / t.k, (cy - t.y) / t.k) }; };
const m3P = z => z < 6.2 ? 42 : z < 8 ? 52 : 58;
const m3Go = (t, a) => { if (!M3) return; const [lon, lat] = m3C(t).ll, z = zOfK(t.k) - (M3.getPitch() > 30 ? .35 : 0), padding = m3Pad(); if (!m3Fly) { M3.easeTo({ center: [lon, lat], padding, duration: 600 }); return; } a ? M3.flyTo({ center: [lon, lat], zoom: z, padding, duration: 1400, essential: true }) : M3.jumpTo({ center: [lon, lat], zoom: z, padding }); };
async function set3D(on) {
  if (on && !m3Can()) { prog('3D terrain works on the website version (github.io), not inside Claude'); setTimeout(() => prog(), 3800); return; }
  st.ui.m3d = on ? 1 : 0; save();
  if (!on) { if (FL) flyStop(true); m3SpaceUp(); if (M3 && M3ON) { const c = M3.getCenter(), k = kOfZ(M3.getZoom() + (M3.getPitch() > 30 ? .35 : 0)), [wx, wy] = proj(c.lng, c.lat), { cx, cy } = m3C(view); view = clampView({ k, x: cx - wx * k, y: cy - wy * k }); raw = { ...view }; }
    M3ON = false; applyBody(); ui(); req(); return; }
  if (M3ON || m3Busy) return; if (measure) toggleMeasure(); M3ON = true; applyBody(); ui();
  const [lon, lat] = m3C(view).ll, z = zOfK(view.k), padding = m3Pad();
  if (M3) { M3.resize(); M3.jumpTo({ center: [lon, lat], zoom: z, pitch: 0, bearing: 0, padding }); M3.easeTo({ pitch: m3P(z), zoom: z - .2, duration: 1100 }); m3Sig = ''; m3Data(); return; }
  m3Busy = true; prog('Loading 3D terrain…');
  try { await mbLib(); } catch (e) { m3Busy = false; M3ON = false; st.ui.m3d = 0; save(); applyBody(); ui(); prog('3D needs an internet connection'); setTimeout(() => prog(), 3000); return; }
  mapboxgl.accessToken = MBTOKEN;
  M3 = new mapboxgl.Map({ container: 'm3', style: 'mapbox://styles/mapbox/satellite-v9', center: [lon, lat], zoom: z, pitch: 0, bearing: 0, maxPitch: 85, minZoom: 4.3, maxZoom: 19, maxBounds: M3B, scrollZoom: false, dragRotate: true, touchPitch: true, attributionControl: true, logoPosition: 'bottom-right', antialias: true, renderWorldCopies: false, projection: 'mercator' });
  const to = setTimeout(() => { if (!m3Ready) { prog('3D map could not load (Mapbox)'); setTimeout(() => prog(), 3500); } }, 15000);
  M3.on('error', e => { const er = e && e.error || {}; if (!m3Ready && (er.status === 401 || er.status === 403)) { clearTimeout(to); prog('3D map key refused on this address'); setTimeout(() => prog(), 3500); } });
  M3.on('load', () => { clearTimeout(to); m3Busy = false;
    M3.addSource('dem', { type: 'raster-dem', url: 'mapbox://mapbox.mapbox-terrain-dem-v1', tileSize: 512, maxzoom: 14 });
    M3.setTerrain({ source: 'dem', exaggeration: 1 });
    if (M3.getLayer('background')) M3.setPaintProperty('background', 'background-color', '#1b1d22');
    m3Static(); m3Extra(); m3Ready = true; m3Sig = ''; m3Ctl(); m3Data(); m3Sky(); prog(); M3.jumpTo({ center: [lon, lat], padding }); M3.easeTo({ pitch: m3P(z), zoom: z - .2, bearing: 0, duration: 1400 });
    M3.on('moveend', () => { if (!M3ON) return; if (M3.getZoom() > 7.2 && !L1) loadL1(); const c = M3.getCenter(), k = kOfZ(M3.getZoom() + (M3.getPitch() > 30 ? .35 : 0)), [wx, wy] = proj(c.lng, c.lat), { cx, cy } = m3C(view); view = { k, x: cx - wx * k, y: cy - wy * k }; raw = { ...view }; m3Data(); }); });
}
const m3North = () => { if (M3) M3.easeTo({ bearing: 0, pitch: M3.getPitch() < 5 ? 58 : M3.getPitch(), duration: 700 }); };
const m3Row = () => `<div class="grp m3row"><div class="gh"><span>3D view</span></div><p class="note" style="margin:2px 0 4px"><b>Keys:</b> W A S D move · Q / E zoom out / in · Z / X tilt up / down · 1 / 2 turn left / right. <b>Mouse:</b> right-drag or Space + drag tilts and turns. Time of day, weather and flying are in Settings. <button class="lnk" data-m3n>Face north</button></p></div>`;
// 3D extras live in Settings: time of day, weather, sound, night colours, flying
const m3SetHTML = () => { const seg = (attr, obj, cur) => `<div class="seg m3seg" style="margin:4px 0 8px">${Object.entries(obj).map(([k, l]) => `<button data-${attr}="${k}" aria-pressed="${cur === k}">${l}</button>`).join('')}</div>`;
  const tg = (k, l, on, sub) => `<div class="row" style="align-items:center"><span><b style="color:#fff;font-weight:500">${l}</b>${sub ? `<br><small>${sub}</small>` : ''}</span><button class="sw2" role="switch" aria-checked="${!!on}" data-m3t="${k}" aria-label="${l}"></button></div>`;
  return `${m3Can() ? '' : '<p class="note" style="color:#ffd60a">3D and these extras work on the website version (github.io), not inside Claude.</p>'}<div class="m3lab">Time of day</div>${seg('tod', TOD, st.ui.tod || 'day')}<div class="m3lab">Weather</div>${seg('wx', WX, st.ui.wx || 'clear')}<div class="note" id="m3live" style="margin:0 0 6px">${st.ui.wx === 'live' ? 'Checking live weather…' : ''}</div>
  ${tg('nightCol', 'Map colours at night', st.ui.nightCol, 'Off = only lights at night')}${tg('snd', 'Sound', st.ui.snd, 'Weather, night and engine sounds')}
  <button class="lnk m3fly" data-fly><span style="font-size:18px">✈️</span><span><b>Fly over Morocco</b><small>Opens 3D if needed · Cessna, pusher, fighter or airliner · chase or cockpit view</small></span></button>`; };
const m3SetWire = el => { const press = (sel, b) => { el.querySelectorAll(sel).forEach(x => x.setAttribute('aria-pressed', x === b)); };
  el.querySelectorAll('[data-tod]').forEach(b => b.onclick = () => { st.ui.tod = b.dataset.tod; save(); press('[data-tod]', b); m3Sig = ''; m3Data(); m3Sky(); });
  el.querySelectorAll('[data-wx]').forEach(b => b.onclick = () => { st.ui.wx = b.dataset.wx; save(); press('[data-wx]', b); const n = $('m3live'); if (n) n.textContent = st.ui.wx === 'live' ? (M3ON ? 'Checking live weather…' : 'Turn on 3D to see live weather') : ''; m3Sky(); });
  el.querySelectorAll('[data-m3t]').forEach(b => b.onclick = () => { const k = b.dataset.m3t; st.ui[k] = st.ui[k] ? 0 : 1; save(); b.setAttribute('aria-checked', !!st.ui[k]); if (k === 'snd') { if (st.ui.snd) ac(); sndAmb(); } if (k === 'nightCol') { m3Sig = ''; m3Data(); } });
  const fb = el.querySelector('[data-fly]'); if (fb) fb.onclick = async () => { if (!m3Can()) { prog('Flying works on the website version (github.io)'); setTimeout(() => prog(), 3000); return; } if (!M3ON) await set3D(1);
    if (MOBILE()) setLcol(1); const t0 = performance.now(), go = () => { if (m3Ready && M3ON) flyMenu(); else if (performance.now() - t0 < 20000) setTimeout(go, 300); }; go(); }; };
// ================= v8: sky, weather, life, buildings, trees, flight =================
// ---- sun + moon positions (after SunCalc, V. Agafonkin, BSD) ----
const AS = (() => { const rad = Math.PI / 180, dayMs = 864e5, J1970 = 2440588, J2000 = 2451545, e = rad * 23.4397;
  const toDays = d => d.valueOf() / dayMs - .5 + J1970 - J2000;
  const RA = (l, b) => Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)), DEC = (l, b) => Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  const AZ = (H, phi, dec) => Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)), ALT = (H, phi, dec) => Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const sid = (d, lw) => rad * (280.16 + 360.9856235 * d) - lw;
  const sunC = d => { const M = rad * (357.5291 + .98560028 * d), C = rad * (1.9148 * Math.sin(M) + .02 * Math.sin(2 * M) + .0003 * Math.sin(3 * M)), L = M + C + rad * 102.9372 + Math.PI; return { dec: DEC(L, 0), ra: RA(L, 0) }; };
  const moonC = d => { const L = rad * (218.316 + 13.176396 * d), M = rad * (134.963 + 13.064993 * d), F = rad * (93.272 + 13.22935 * d), l = L + rad * 6.289 * Math.sin(M), b = rad * 5.128 * Math.sin(F); return { ra: RA(l, b), dec: DEC(l, b), dist: 385001 - 20905 * Math.cos(M) }; };
  const pos = (c, date, lat, lng) => { const d = toDays(date), H = sid(d, rad * -lng) - c.ra, phi = rad * lat; return { az: (AZ(H, phi, c.dec) / rad + 180 + 360) % 360, alt: ALT(H, phi, c.dec) / rad }; };
  return { sun: (date, lat, lng) => pos(sunC(toDays(date)), date, lat, lng), moon: (date, lat, lng) => pos(moonC(toDays(date)), date, lat, lng),
    illum: date => { const d = toDays(date), s = sunC(d), m = moonC(d), sd = 149598000, phi = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra)), inc = Math.atan2(sd * Math.sin(phi), m.dist - sd * Math.cos(phi)), ang = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - m.ra), Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra));
      return { frac: (1 + Math.cos(inc)) / 2, phase: .5 + .5 * inc * (ang < 0 ? -1 : 1) / Math.PI }; } }; })();
// the moment each "time of day" choice shows (Morocco time, today): day 13:00, sunset when the sun sits ~3° up, night 23:00, or now
const MAoff = () => { const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Casablanca', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date()), h = +p.find(x => x.type === 'hour').value % 24, m = +p.find(x => x.type === 'minute').value, n = new Date(); return ((h * 60 + m) - (n.getUTCHours() * 60 + n.getUTCMinutes()) + 1440 + 720) % 1440 - 720; };
const maAt = (h, m = 0) => { const n = new Date(), off = MAoff(); return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), h, m) - off * 6e4); };
function todDate(tod, lat, lng) { if (tod === 'now') return new Date(); if (tod === 'day') return maAt(13); if (tod === 'night') return maAt(23);
  let t = maAt(15); for (let i = 0; i < 72; i++) { if (AS.sun(t, lat, lng).alt < 3) break; t = new Date(t.getTime() + 5 * 6e4); } return t; }
const todKind = tod => { if (tod !== 'now') return tod; const c = M3 ? M3.getCenter() : { lat: 31.8, lng: -7 }, a = AS.sun(new Date(), c.lat, c.lng).alt; return a > 8 ? 'day' : a > -4 ? 'gold' : 'night'; };
// ---- overlay canvases: sky (stars, moon, sun glare, shooting stars, lightning) + weather particles (dust) ----
const SKY = { stars: null, shoot: null, nextShoot: 0, flash: 0, bolt: null, nextBolt: 0, dust: null, clouds: null, t0: performance.now() };
const FOV = .6435011087932844; // Mapbox's vertical field of view
function camBasis() { const b = M3.getBearing() * Math.PI / 180, el = (M3.getPitch() - 90) * Math.PI / 180, cb = Math.cos(el);
  const f = [Math.sin(b) * cb, Math.cos(b) * cb, Math.sin(el)], r = [Math.cos(b), -Math.sin(b), 0], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const p = M3.getPadding ? M3.getPadding() : { left: 0, right: 0, top: 0, bottom: 0 }, cx = (p.left || 0) + (W - (p.left || 0) - (p.right || 0)) / 2, cy = (p.top || 0) + (H - (p.top || 0) - (p.bottom || 0)) / 2;
  return { f, r, u, cx, cy, F: (H / 2) / Math.tan(FOV / 2) }; }
const skyXY = (B, az, alt) => { const A = az * Math.PI / 180, L = alt * Math.PI / 180, d = [Math.cos(L) * Math.sin(A), Math.cos(L) * Math.cos(A), Math.sin(L)], z = d[0] * B.f[0] + d[1] * B.f[1] + d[2] * B.f[2]; if (z < .03) return null;
  return [B.cx + (d[0] * B.r[0] + d[1] * B.r[1] + d[2] * B.r[2]) / z * B.F, B.cy - (d[0] * B.u[0] + d[1] * B.u[1] + d[2] * B.u[2]) / z * B.F]; };
function skyInit() { const R = (a, b) => a + Math.random() * (b - a); SKY.stars = Array.from({ length: 1100 }, () => ({ az: R(0, 360), alt: Math.asin(R(0, 1)) * 180 / Math.PI, m: Math.pow(Math.random(), 3.2), w: R(1.2, 4.5), ph: R(0, 7), c: Math.random() < .12 ? '255,214,180' : Math.random() < .2 ? '190,210,255' : '255,255,255' }));
  SKY.dust = Array.from({ length: 1400 }, () => ({ x: Math.random(), y: Math.random(), z: R(.25, 1), s: R(.6, 2.6), a: R(.15, .6) })); SKY.clouds = Array.from({ length: 9 }, () => ({ x: Math.random(), y: R(.15, 1), r: R(.18, .5), a: R(.08, .2), v: R(.6, 1.4) })); }
function skyDraw(now) { const cv2 = $('m3sky'); if (!cv2 || !M3) return false; const dpr = Math.min(2, devicePixelRatio || 1); if (cv2.width !== Math.round(W * dpr)) { cv2.width = Math.round(W * dpr); cv2.height = Math.round(H * dpr); }
  const g = cv2.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); if (!SKY.stars) skyInit();
  const tod = todKind(st.ui.tod || 'day'), wx = m3WxNow(), night = tod === 'night', clearSky = wx === 'clear' || wx === 'haze', c = M3.getCenter(), date = todDate(st.ui.tod || 'day', c.lat, c.lng), B = camBasis(), t = (now - SKY.t0) / 1000; let busy = false;
  if (night && clearSky) { busy = true;
    for (const s of SKY.stars) { if (s.alt < 1.5) continue; const p = skyXY(B, s.az, s.alt); if (!p || p[1] < -4 || p[1] > H) continue; const tw = .55 + .45 * Math.sin(t * s.w + s.ph) * Math.sin(t * s.w * .37 + s.ph * 2), a = (.18 + .82 * s.m) * tw * Math.min(1, (s.alt - 1.5) / 9) * (wx === 'haze' ? .45 : 1);
      g.fillStyle = `rgba(${s.c},${a.toFixed(3)})`; const r = .45 + s.m * 1.25; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); if (s.m > .7) { g.fillStyle = `rgba(${s.c},${(a * .18).toFixed(3)})`; g.beginPath(); g.arc(p[0], p[1], r * 3.2, 0, 7); g.fill(); } }
    if (now > SKY.nextShoot) { SKY.nextShoot = now + 18000 + Math.random() * 50000; SKY.shoot = { az: Math.random() * 360, alt: 25 + Math.random() * 45, daz: (Math.random() < .5 ? -1 : 1) * (14 + Math.random() * 16), dalt: -(6 + Math.random() * 10), t: now }; }
    if (SKY.shoot) { const k = (now - SKY.shoot.t) / 750; if (k > 1) SKY.shoot = null; else { const S = SKY.shoot, a = skyXY(B, S.az + S.daz * k, S.alt + S.dalt * k), b = skyXY(B, S.az + S.daz * Math.max(0, k - .28), S.alt + S.dalt * Math.max(0, k - .28));
      if (a && b) { const gr = g.createLinearGradient(b[0], b[1], a[0], a[1]); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(255,250,235,${(.9 * Math.sin(k * Math.PI)).toFixed(3)})`); g.strokeStyle = gr; g.lineWidth = 1.6; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(a[0], a[1]); g.stroke(); } } } }
  if (night) { const mo = AS.moon(date, c.lat, c.lng), il = AS.illum(date), p = mo.alt > -1 ? skyXY(B, mo.az, mo.alt) : null; if (p) { busy = true; const R = 15, so = AS.sun(date, c.lat, c.lng); let dAz = ((so.az - mo.az + 540) % 360) - 180; const ang = Math.atan2(-(so.alt - mo.alt), dAz * Math.cos(mo.alt * Math.PI / 180)), dim = clearSky ? 1 : .35;
      const gl = g.createRadialGradient(p[0], p[1], R * .8, p[0], p[1], R * 7); gl.addColorStop(0, `rgba(220,230,255,${(.22 * il.frac * dim).toFixed(3)})`); gl.addColorStop(1, 'rgba(220,230,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(p[0], p[1], R * 7, 0, 7); g.fill();
      g.save(); g.translate(p[0], p[1]); g.rotate(ang); g.globalAlpha = dim; g.fillStyle = '#2a2f3a'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.fillStyle = '#f3f1e6';
      const k = 1 - 2 * il.frac; g.beginPath(); g.arc(0, 0, R, -Math.PI / 2, Math.PI / 2, false); g.ellipse(0, 0, Math.abs(k) * R, R, 0, Math.PI / 2, -Math.PI / 2, k > 0); g.fill(); g.restore(); } }
  if (tod === 'gold' || tod === 'day') { const so = AS.sun(date, c.lat, c.lng), p = so.alt > -2 ? skyXY(B, so.az, Math.max(so.alt, .3)) : null; if (p && clearSky) { busy = true; const R = tod === 'gold' ? 26 : 18, gl = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], R * 9);
      gl.addColorStop(0, tod === 'gold' ? 'rgba(255,214,150,.95)' : 'rgba(255,255,240,.9)'); gl.addColorStop(.08, tod === 'gold' ? 'rgba(255,170,90,.55)' : 'rgba(255,250,230,.4)'); gl.addColorStop(1, 'rgba(255,160,80,0)'); g.fillStyle = gl; g.beginPath(); g.arc(p[0], p[1], R * 9, 0, 7); g.fill(); } }
  // weather overlays: dust storm particles + drifting dust clouds, lightning
  if (wx === 'sand') { busy = true; const b = M3.getBearing() * Math.PI / 180, wTo = 250 * Math.PI / 180, vx = Math.sin(wTo - b), dt = Math.min(.05, (now - (SKY.lt || now)) / 1000);
    for (const C of SKY.clouds) { C.x += vx * C.v * dt * .05; if (C.x > 1.4) C.x = -.4; if (C.x < -.4) C.x = 1.4; const x = C.x * W, y = C.y * H, r = C.r * Math.max(W, H), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(196,150,92,${C.a})`); gr.addColorStop(1, 'rgba(196,150,92,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    for (const P of SKY.dust) { P.x += vx * (.25 + P.z * .9) * dt + Math.sin(t * 2 + P.y * 9) * .0006; P.y += Math.sin(t * 1.3 + P.x * 7) * .0008 * P.z; if (P.x > 1.02) P.x = -.02; if (P.x < -.02) P.x = 1.02; if (P.y > 1) P.y = 0; if (P.y < 0) P.y = 1;
      g.strokeStyle = `rgba(214,172,112,${P.a * P.z})`; g.lineWidth = P.s * P.z; g.beginPath(); g.moveTo(P.x * W, P.y * H); g.lineTo(P.x * W - vx * 14 * P.z, P.y * H); g.stroke(); } }
  if (wx === 'storm') { busy = true; if (now > SKY.nextBolt) { SKY.nextBolt = now + 3500 + Math.random() * 9000; const x0 = W * (.15 + Math.random() * .7), pts = [[x0, -10]]; let x = x0, y = -10; const yEnd = H * (.35 + Math.random() * .35); while (y < yEnd) { y += 12 + Math.random() * 26; x += (Math.random() - .5) * 38; pts.push([x, y]); }
      SKY.bolt = { pts, t: now }; SKY.flash = now; setTimeout(() => sndThunder(Math.random()), 600 + Math.random() * 2600); }
    const k = (now - SKY.flash) / 1000; if (k < .6) { const a = (k < .08 ? .55 : k < .16 ? .1 : k < .24 ? .4 : Math.max(0, .3 - k * .5)); g.fillStyle = `rgba(225,232,255,${a.toFixed(3)})`; g.fillRect(0, 0, W, H);
      if (SKY.bolt && k < .35) { g.strokeStyle = `rgba(245,248,255,${(1 - k * 2.5).toFixed(3)})`; g.lineWidth = 2.4; g.shadowColor = '#bcd0ff'; g.shadowBlur = 18; g.beginPath(); SKY.bolt.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.shadowBlur = 0; } } }
  SKY.lt = now; return busy; }
// ---- sound: synthesized ambience (no files), off until switched on ----
let AC = null, SG = null, AMB = {}; const sndOn = () => !!st.ui.snd;
function ac() { if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); SG = AC.createGain(); SG.gain.value = .9; SG.connect(AC.destination); } if (AC.state === 'suspended') AC.resume(); return AC; }
let NB = null; const noiseBuf = () => { if (NB) return NB; const a = ac(), b = a.createBuffer(1, a.sampleRate * 3, a.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = (l + .02 * w) / 1.02; d[i] = w * .5 + l * 3; } return NB = b; };
function noiseNode(type, f, q, gain) { const a = ac(), s = a.createBufferSource(); s.buffer = noiseBuf(); s.loop = true; const fl = a.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const gn = a.createGain(); gn.gain.value = 0; s.connect(fl); fl.connect(gn); gn.connect(SG); s.start(); gn.gain.setTargetAtTime(gain, a.currentTime, .8); return { s, fl, gn }; }
function sndAmb() { const want = sndOn() && M3ON ? m3WxNow() + '|' + todKind(st.ui.tod || 'day') : ''; if (want === AMB.k) return; for (const n of AMB.n || []) { try { n.gn.gain.setTargetAtTime(0, AC.currentTime, .5); setTimeout(() => n.s.stop(), 2500); } catch (e) { } } AMB = { k: want, n: [] }; if (!want) return;
  const [wx, tod] = want.split('|'), N = (...a) => AMB.n.push(noiseNode(...a));
  if (wx === 'rain' || wx === 'storm') { N('lowpass', 5200, .3, .22); N('bandpass', 900, .7, .1); if (wx === 'storm') N('lowpass', 140, .7, .2); }
  else if (wx === 'sand') { const n = noiseNode('bandpass', 500, .8, .28); AMB.n.push(n); const l = ac().createOscillator(), lg = ac().createGain(); l.frequency.value = .13; lg.gain.value = 320; l.connect(lg); lg.connect(n.fl.frequency); l.start(); AMB.n.push({ s: l, gn: lg }); N('highpass', 2600, .5, .05); }
  else if (wx === 'snow' || wx === 'fog') N('lowpass', 420, .5, .08);
  else N('lowpass', 600, .4, .03);
  if (tod === 'night' && (wx === 'clear' || wx === 'haze')) { const a = ac(), o = a.createOscillator(), g2 = a.createGain(), am = a.createOscillator(), amg = a.createGain(); o.frequency.value = 4300; am.type = 'square'; am.frequency.value = 22; amg.gain.value = .5; g2.gain.value = 0; am.connect(amg); amg.connect(g2.gain); o.connect(g2); g2.connect(SG); o.start(); am.start();
    const pulse = () => { if (AMB.k !== want) return; g2.gain.setValueAtTime(.012, a.currentTime); g2.gain.setValueAtTime(0, a.currentTime + .25); setTimeout(pulse, 600 + Math.random() * 900); }; pulse(); AMB.n.push({ s: o, gn: g2 }, { s: am, gn: amg }); } }
function sndThunder(far) { if (!sndOn() || !AC) return; const a = ac(), s = a.createBufferSource(); s.buffer = noiseBuf(); const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 260 - far * 140; const g2 = a.createGain(), t = a.currentTime;
  g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(.9 - far * .5, t + .05); g2.gain.exponentialRampToValueAtTime(.4, t + .7); g2.gain.exponentialRampToValueAtTime(.001, t + 3.5 + far * 2); s.connect(f); f.connect(g2); g2.connect(SG); s.start(); s.stop(t + 6); }
const m3WxNow = () => { const w = st.ui.wx || 'clear'; return w === 'live' ? (m3Live ? m3Live.k : 'clear') : w; };
// ---- snow cover from the elevation grid (snowline drops when it snows) ----
let snowURL = null, snowAt = null;
function snowImage(line) { if (!Q.el) return null; if (snowAt === line && snowURL) return snowURL; const q = Q.el, c = document.createElement('canvas'); c.width = q.w; c.height = q.h; const g = c.getContext('2d'), im = g.createImageData(q.w, q.h), o = im.data;
  for (let y = 0; y < q.h; y++) for (let x = 0; x < q.w; x++) { const i = (y * q.w + x) * 4, e = q.d[i] * 256 + q.d[i + 1] - 500; if (e < line - 300) continue; const n = Math.sin(x * .9) * Math.sin(y * 1.1) * 60 + Math.sin(x * .23 + y * .31) * 90, k = Math.max(0, Math.min(1, (e + n - line) / 380)); if (!k) continue; o[i] = 246; o[i + 1] = 249; o[i + 2] = 255; o[i + 3] = Math.round(235 * Math.pow(k, .7)); }
  g.putImageData(im, 0, 0); const c2 = document.createElement('canvas'); c2.width = q.w; c2.height = q.h; const g2 = c2.getContext('2d'); g2.scale(q.w / 1000, q.h / 1150); g2.clip(P2.country); g2.setTransform(1, 0, 0, 1, 0, 0); g2.filter = 'blur(1.2px)'; g2.drawImage(c, 0, 0); snowAt = line; return snowURL = c2.toDataURL('image/png'); }
// ---- time of day + weather, v8 (replaces the earlier version) ----
const TOD = { day: 'Day', gold: 'Sunset', night: 'Night', now: 'Now' }, WX = { clear: 'Clear', haze: 'Haze', fog: 'Fog', rain: 'Rain', storm: 'Storm', snow: 'Snow', sand: 'Sand', live: 'Live' };
let m3Live = null, m3LiveT = 0;
async function m3LiveWx() { if (!M3) return null; if (m3Live && performance.now() - m3LiveT < 6e5) return m3Live; const c = M3.getCenter();
  try { const j = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat.toFixed(2)}&longitude=${c.lng.toFixed(2)}&current=weather_code,wind_speed_10m,visibility,temperature_2m`)).json(), q = j.current, w = q.weather_code;
    m3Live = { k: w >= 95 ? 'storm' : w >= 71 && w <= 77 || w === 85 || w === 86 ? 'snow' : w >= 51 && w <= 67 || w >= 80 && w <= 82 ? 'rain' : w === 45 || w === 48 ? 'fog' : q.wind_speed_10m > 40 && q.visibility < 6000 ? 'sand' : w >= 2 || q.visibility < 10000 ? 'haze' : 'clear', t: q.temperature_2m }; m3LiveT = performance.now(); } catch (e) { m3Live = { k: 'clear', err: 1 }; }
  return m3Live; }
const isNight = () => todKind(st.ui.tod || 'day') === 'night';
async function m3Sky() { if (!M3 || !m3Ready) return; if ((st.ui.wx || 'clear') === 'live') { const l = await m3LiveWx(), n = $('m3live'); if (n && l) n.textContent = l.err ? 'Live weather unavailable' : `Live: ${WX[l.k]}, ${Math.round(l.t)} °C at the map centre`; }
  const tod = todKind(st.ui.tod || 'day'), wx = m3WxNow(), night = tod === 'night', gold = tod === 'gold', c = M3.getCenter(), date = todDate(st.ui.tod || 'day', c.lat, c.lng), sun = AS.sun(date, c.lat, c.lng), moon = AS.moon(date, c.lat, c.lng), il = AS.illum(date);
  const P = (id, k, v) => { if (M3.getLayer(id)) try { M3.setPaintProperty(id, k, v); } catch (e) { } }, V = (id, on) => { if (M3.getLayer(id)) M3.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'); };
  const wet = wx === 'rain' || wx === 'storm', dim = wx === 'fog' || wx === 'sand' || wet, moonUp = night && moon.alt > 0, moonK = moonUp ? il.frac * Math.min(1, moon.alt / 25) : 0;
  P('satellite', 'raster-brightness-max', night ? .1 + .14 * moonK : gold ? .84 : wx === 'storm' ? .62 : dim ? .8 : 1); P('satellite', 'raster-brightness-min', 0);
  P('satellite', 'raster-saturation', night ? -.7 : gold ? .14 : wx === 'snow' ? -.35 : wx === 'sand' ? -.15 : wet ? .12 : .06); P('satellite', 'raster-contrast', night ? .12 : gold ? .14 : wet ? .12 : dim ? -.08 : .06);
  P('satellite', 'raster-hue-rotate', gold ? -8 : night ? 14 : 0);
  // terrain shading lit by the real sun (or moon) for that time and place
  const lightAz = night ? moon.az : sun.az, lowSun = Math.max(0, 1 - Math.max(0, sun.alt) / 40);
  P('m3-hill', 'hillshade-illumination-direction', Math.round(lightAz) % 360); P('m3-hill', 'hillshade-exaggeration', night ? .15 + .45 * moonK : dim ? .2 : .3 + .35 * lowSun);
  P('m3-hill', 'hillshade-highlight-color', night ? `rgba(190,205,255,${(.05 + .3 * moonK).toFixed(2)})` : gold ? 'rgba(255,186,110,.5)' : 'rgba(255,244,225,.3)'); P('m3-hill', 'hillshade-shadow-color', gold ? '#1d0f08' : night ? '#000' : '#24170c');
  P('m3-mask', 'fill-color', night ? '#0b0c0f' : '#25272c');
  for (const id of ['m3-lights', 'm3-glow-a', 'm3-glow-ah', 'm3-glow-b', 'm3-glow-bh', 'm3-lamps']) V(id, night);
  V('m3-wx-tint', wx === 'sand' || wet || wx === 'snow'); P('m3-wx-tint', 'fill-color', wx === 'sand' ? '#c79a5c' : wx === 'snow' ? '#e9eef5' : '#1c2a36'); P('m3-wx-tint', 'fill-opacity', wx === 'sand' ? .28 : wx === 'snow' ? .12 : .18);
  // snow on the ground: everywhere above the snowline (lower when it snows), mountains only in clear December weather
  const line = wx === 'snow' ? 1350 : 2900, su = snowImage(line); if (su) { const s = M3.getSource('im-snow'); if (s) s.updateImage({ url: su, coordinates: m3Corners() }); else { M3.addSource('im-snow', { type: 'image', url: su, coordinates: m3Corners() }); M3.addLayer({ id: 'm3-snow', type: 'raster', source: 'im-snow', paint: { 'raster-opacity': .9, 'raster-fade-duration': 0 } }, 'm3-elev'); } P('m3-snow', 'raster-opacity', night ? .25 + .4 * moonK : .9); }
  const F = { clear: { range: [1, 14], color: '#d7e3ee', 'horizon-blend': .06 }, haze: { range: [.4, 7], color: '#e6dcc8', 'horizon-blend': .18 }, fog: { range: [-.6, 2.2], color: '#cfd4d8', 'horizon-blend': .35 },
    rain: { range: [0, 5], color: '#9aa3ab', 'horizon-blend': .25 }, storm: { range: [-.3, 3.5], color: '#5d6670', 'horizon-blend': .3 }, snow: { range: [0, 5], color: '#e9eef3', 'horizon-blend': .22 }, sand: { range: [-1, 1.4], color: '#c49a5e', 'horizon-blend': .45 } }[wx] || {};
  const sky = night ? { 'high-color': '#08102a', 'space-color': '#01020a', 'star-intensity': 0, color: wx === 'clear' ? '#141a28' : '#22262e' } : gold ? { 'high-color': '#d9733a', 'space-color': '#24193a', 'star-intensity': 0, color: wx === 'clear' ? '#f0ad78' : F.color } : { 'high-color': wx === 'sand' ? '#a77d45' : wx === 'storm' ? '#3b444f' : dim ? '#8b97a3' : '#3a6fd8', 'space-color': '#05070c', 'star-intensity': 0 };
  M3.setFog({ range: [1, 14], 'horizon-blend': .06, color: '#d7e3ee', ...F, ...sky });
  if (M3.setRain) M3.setRain(wet ? { density: wx === 'storm' ? .9 : .55, intensity: wx === 'storm' ? 1 : .8, opacity: night ? .3 : .55, vignette: .3, color: night ? '#8a96b0' : '#c9d2dc' } : null);
  if (M3.setSnow) M3.setSnow(wx === 'snow' ? { density: .75, intensity: .7, opacity: .95, vignette: .25, color: '#ffffff' } : null);
  try { M3.setLights([{ id: 'amb', type: 'ambient', properties: { color: night ? '#5a6a9a' : gold ? '#ffd2b0' : '#ffffff', intensity: night ? .18 + .15 * moonK : gold ? .45 : dim ? .55 : .5 } },
    { id: 'sun', type: 'directional', properties: { direction: [lightAz, Math.max(5, 90 - Math.max(night ? moon.alt : sun.alt, 3))], color: night ? '#b9c8ff' : gold ? '#ffb070' : '#fff8ee', intensity: night ? .25 * moonK : dim ? .35 : .75, 'cast-shadows': true, 'shadow-intensity': night ? .4 : .75 } }]); } catch (e) { }
  m3Night(); sndAmb(); fxKick(); }
// ---- night: lights only (map colours optional), lit buildings, street lamps ----
function m3Night() { if (!M3 || !m3Ready) return; const n = isNight(), keep = !n || st.ui.nightCol, V = (id, on) => { if (M3.getLayer(id)) M3.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'); };
  for (const [key] of ROADS) V('m3-r-' + key, keep && st.master.roads && st.roads[key]); for (const id of ['m3-rail', 'm3-railc']) V(id, keep && st.master.svc && st.svc.railbase);
  for (const id of ['m3-svc', 'm3-svc-d', 'm3-svc-glow', 'm3-citybus', 'm3-tram']) V(id, keep);
 }
let bldCity = '';
function bldPal() { const c = M3.getCenter(), [wx, wy] = proj(c.lng, c.lat); let best = null, bd = 1e9; for (const t of D.cities) { const d = Math.hypot(t.x - wx, t.y - wy); if (d < bd) { bd = d; best = t; } }
  const nm = best && bd < 25 * D.unitsPerKm ? best.name : ''; bldCity = nm; const hsh = ['%', ['to-number', ['coalesce', ['id'], 7]], 5];
  const pal = /Marrakech/.test(nm) ? ['#c9805a', '#d08d63', '#b9714d', '#d9a07a', '#c27a55'] : /Chefchaouen/.test(nm) ? ['#7fa8d6', '#9cbde3', '#e8edf2', '#6f9bd0', '#b5cdea'] : /Fès|Meknès|Rabat|Salé|Tétouan|Essaouira|Asilah|Tangier|Casablanca/.test(nm) ? ['#ece6da', '#e2d7c2', '#f3efe6', '#d8c9ac', '#e9e1cf'] : ['#c9a77d', '#b98d63', '#d2b48c', '#a97f57', '#c49a6c'];
  return ['match', hsh, 0, pal[0], 1, pal[1], 2, pal[2], 3, pal[3], pal[4]]; }
// ---- extra layers: buildings, trees, traffic, trains, animals, flowing rivers, plane ----
const MODELS = ['cessna', 'pusher', 'fighter', 'airliner', 'car', 'train', 'palm', 'tree', 'cedar', 'camel'];
function m3Extra() { const L = o => M3.addLayer(o), S = id => M3.addSource(id, { type: 'geojson', data: FC([]) }); // lean: only effects that cost nothing while idle
  M3.addSource('m3wxt', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[[-21, 19], [2.5, 19], [2.5, 38], [-21, 38], [-21, 19]]] } } });
  L({ id: 'm3-wx-tint', type: 'fill', source: 'm3wxt', layout: { visibility: 'none' }, paint: { 'fill-color': '#c79a5c', 'fill-opacity': .25 } });
  M3.addSource('m3ms2', { type: 'vector', url: 'mapbox://mapbox.mapbox-streets-v8' });
  L({ id: 'm3-lamps', type: 'line', source: 'm3ms2', 'source-layer': 'road', minzoom: 13, layout: { visibility: 'none', 'line-cap': 'round' }, filter: ['match', ['get', 'class'], ['primary', 'secondary', 'tertiary', 'street', 'street_limited', 'trunk'], true, false],
    paint: { 'line-color': '#fff1c9', 'line-width': ['interpolate', ['linear'], ['zoom'], 13, 1.6, 17, 5], 'line-dasharray': [0, 9], 'line-blur': .6, 'line-emissive-strength': 1 } });
  for (const id of ['m3wild', 'm3boom']) S(id);
  L({ id: 'm3-wild', type: 'symbol', source: 'm3wild', minzoom: 7.5, layout: { 'icon-image': ['get', 'ic'], 'icon-allow-overlap': true, 'text-field': ['get', 'n'], 'text-font': FONTB, 'text-size': 11, 'text-anchor': 'left', 'text-offset': [1.35, 0], 'text-optional': true, 'text-max-width': 10 }, paint: { 'text-color': '#ffe7a8', ...HALO } });
  L({ id: 'm3-boom', type: 'circle', source: 'm3boom', paint: { 'circle-radius': ['get', 'r'], 'circle-color': ['get', 'c'], 'circle-opacity': ['get', 'a'], 'circle-blur': .6, 'circle-pitch-alignment': 'viewport', 'circle-emissive-strength': 1 } });
  M3.getSource('m3wild').setData(FC([]));
  m3Night(); fxKick(); }
// ---- wildlife and people-with-animals, where they are typically seen (not live tracking) ----
const WILD = [
  { n: 'Camel caravans', e: '🐪', c: '#e3b76a', lat: 31.135, lon: -3.985, r: 2600, k: 4, g: 5, v: 1.25, cara: 1, note: 'Dromedary caravans walk guests into the Erg Chebbi dunes around sunset and back at sunrise.' },
  { n: 'Camel caravans', e: '🐪', c: '#e3b76a', lat: 29.84, lon: -6.2, r: 3500, k: 3, g: 5, v: 1.2, cara: 1, note: 'Erg Chigaga camps are reached by 4x4 or camel from M\'Hamid; caravans cross the dunes morning and evening.' },
  { n: 'Camel rides', e: '🐪', c: '#e3b76a', lat: 31.44, lon: -8.18, r: 1800, k: 2, g: 4, v: 1.2, cara: 1, note: 'Agafay\'s stony desert has camel rides and camps 40 minutes from Marrakech.' },
  { n: 'Camel and horse rides on the beach', e: '🐎', c: '#d9a066', lat: 31.488, lon: -9.763, r: 900, k: 3, g: 1, v: 1.4, note: 'Camels and horses walk the sands south of Essaouira; agree the price before getting on.' },
  { n: 'Barbary macaques', e: '🐒', c: '#a2d729', lat: 33.43, lon: -5.18, r: 700, k: 14, v: .35, note: 'Wild Barbary macaques (endangered) live in the Middle Atlas cedar forest; Cèdre Gouraud is the usual stop. Don\'t feed them.' },
  { n: 'Barbary macaques', e: '🐒', c: '#a2d729', lat: 35.2, lon: -5.18, r: 1500, k: 8, v: .3, note: 'Macaques also live in the Talassemtane National Park forests near Chefchaouen and Akchour.' },
  { n: 'Goats in argan trees', e: '🐐', c: '#c7e07a', lat: 31.49, lon: -9.52, r: 300, k: 9, v: .05, tree: 1, note: 'Goats climbing argan trees along the Marrakech–Essaouira road; some are staged for tips.' },
  { n: 'Northern bald ibis', e: '🐦', c: '#9ad1ff', lat: 30.06, lon: -9.66, r: 2500, k: 10, v: .6, note: 'Souss-Massa National Park shelters most of the world\'s wild northern bald ibis.' },
  { n: 'Flamingos', e: '🦩', c: '#ff9ac0', lat: 34.85, lon: -6.27, r: 2200, k: 18, v: .25, note: 'Greater flamingos winter on the Merja Zerga lagoon at Moulay Bousselham.' },
  { n: 'Flamingos', e: '🦩', c: '#ff9ac0', lat: 28.03, lon: -12.25, r: 3000, k: 12, v: .25, note: 'Khnifiss lagoon (Naila) hosts flamingos and other waterbirds.' },
  { n: 'Storks on the walls', e: '🐦', c: '#9ad1ff', lat: 31.6185, lon: -7.9855, r: 150, k: 8, v: .02, nest: 1, note: 'White storks nest on the walls of El Badi Palace, Marrakech.' },
  { n: 'Storks on the walls', e: '🐦', c: '#9ad1ff', lat: 34.007, lon: -6.821, r: 150, k: 8, v: .02, nest: 1, note: 'White storks nest on the ruins of the Chellah, Rabat.' },
  { n: 'Mules and donkeys', e: '🫏', c: '#cfb08a', lat: 34.064, lon: -4.976, r: 500, k: 10, v: .9, note: 'Mules and donkeys still carry goods through the car-free lanes of the Fès medina.' },
  { n: 'Mules on the trails', e: '🫏', c: '#cfb08a', lat: 31.135, lon: -7.918, r: 1500, k: 6, v: 1.0, note: 'Mules carry bags between Imlil and the Toubkal refuge.' },
  { n: 'Horse carriages', e: '🐎', c: '#d9a066', lat: 31.6245, lon: -7.9935, r: 600, k: 6, v: 2.2, note: 'Calèches (horse carriages) wait near the Koutoubia for city tours.' },
  { n: 'Snake charmers', e: '🐍', c: '#7fd17a', lat: 31.6259, lon: -7.9891, r: 60, k: 4, v: .02, note: 'Snake charmers and monkey handlers work Jemaa el-Fna; animal-welfare groups advise against paying for photos.' },
  { n: 'Cats of Chefchaouen', e: '🐈', c: '#9cbde3', lat: 35.1688, lon: -5.2636, r: 350, k: 12, v: .4, note: 'Street cats are everywhere in the blue medina.' },
  { n: 'Dolphins in the Strait', e: '🐬', c: '#7ec8ff', lat: 35.95, lon: -5.6, r: 6000, k: 8, v: 3, note: 'Dolphins are often seen in the Strait of Gibraltar, including from the Tangier ferries.' },
  { n: 'Sheep and goat herds', e: '🐑', c: '#e8e8e8', lat: 32.15, lon: -5.64, r: 2500, k: 14, v: .5, note: 'Amazigh herders move flocks across the plateaus around Imilchil.' }];
const WINIT = () => WILD.forEach((w, i) => { w.i = i; const m = Math.cos(w.lat * Math.PI / 180) * 111320; w.m = m; w.a = [];
  for (let j = 0; j < w.k * (w.g || 1); j++) { const r = w.r * Math.sqrt(Math.random()), t = Math.random() * 7; w.a.push({ x: Math.cos(t) * r, y: Math.sin(t) * r, h: Math.random() * 360, gi: Math.floor(j / (w.g || 1)), slot: j % (w.g || 1) }); }
  if (w.cara) w.lead = Array.from({ length: w.k }, (_, gi) => ({ ang: Math.random() * 7, dir: gi % 2 ? 1 : -1, rad: w.r * (.45 + Math.random() * .45), trail: [] })); });
function wildStep(dt) { for (const w of WILD) { if (!w.a) WINIT();
  if (w.cara) { const cur = (L, a) => [Math.cos(a) * L.rad + Math.sin(a * 3) * 80, Math.sin(a) * L.rad * .7]; w.lead.forEach(L => { L.ang += L.dir * w.v * dt / L.rad; });
    for (const A of w.a) { const L = w.lead[A.gi], a = L.ang - L.dir * A.slot * 5 / L.rad, p = cur(L, a), q = cur(L, a - L.dir * .002); A.x = p[0]; A.y = p[1]; A.h = (Math.atan2(p[0] - q[0], p[1] - q[1]) * 180 / Math.PI + 360) % 360; } }
  else for (const A of w.a) { A.h += (Math.random() - .5) * 40 * dt; const d = w.v * dt * (w.nest ? (Math.random() < .002 ? 400 : 0) : 1), h = A.h * Math.PI / 180; A.x += Math.sin(h) * d; A.y += Math.cos(h) * d; if (Math.hypot(A.x, A.y) > w.r) { A.h = (Math.atan2(-A.x, -A.y) * 180 / Math.PI + 360) % 360; } } } }
const wildLL = (w, A) => [w.lon + A.x / w.m, w.lat + A.y / 111320];
const wildNear = (lat, lon, km = 20) => WILD.filter(w => Math.hypot((w.lat - lat) * 111, (w.lon - lon) * 111 * Math.cos(lat * Math.PI / 180)) < km);
function wildHTML(h) { const ll = llOf(h); if (!ll) return ''; const ws = wildNear(ll[0], ll[1], h.t === 'c' ? 30 : 15); if (!ws.length) return '';
  return ws.map(w => `<div class="row" style="align-items:flex-start"><span style="font-size:20px;line-height:1">${w.e}</span><span><b style="color:#fff">${esc(w.n)}</b><br><small>${esc(w.note)}</small></span></div>`).join('') + '<p class="src">Typical sightings, not live tracking. On the map they move at real walking/flying speeds.</p>'; }
// ---- trains on the tracks, running to a simple timetable (evenly spaced departures 06:00–21:30, Morocco time) ----
let TRS = null;
function trainsInit() { if (!TR) return; TRS = TR.trains.map(t => { const pts = [], cum = [], tm = []; let dk = 0, tt = 0;
  t.segs.forEach(([a, b, km, min, g], si) => { const seg = g.map(p => unproj(p[0], p[1])); let L = 0; for (let i = 1; i < seg.length; i++) L += havLL(seg[i - 1], seg[i]); seg.forEach((p, i) => { if (si && !i) return; let l = 0; for (let j = 1; j <= i; j++) l += havLL(seg[j - 1], seg[j]); pts.push(p); cum.push(dk + l); tm.push(tt + (L ? l / L : 0) * min); }); dk += L; tt += min + 2; });
  return { t, pts, cum, tm, T: tt - 2 }; }); }
const havLL = (a, b) => hav(a[0], a[1], b[0], b[1]);
function trainsNow() { if (!TRS) trainsInit(); if (!TRS) return []; const n = new Date(), mins = ((n.getUTCHours() * 60 + n.getUTCMinutes() + MAoff() + 1440) % 1440) + n.getUTCSeconds() / 60, out = [];
  for (const R of TRS) { const k = R.t.perDay || 4, span = 930; for (let dir = 0; dir < 2; dir++) for (let i = 0; i < k; i++) { const dep = 360 + (k > 1 ? i * span / (k - 1) : 0) + dir * 7, el = mins - dep; if (el < 0 || el > R.T) continue;
      const tq = dir ? R.T - el : el; let j = 1; while (j < R.tm.length - 1 && R.tm[j] < tq) j++; const f = R.tm[j] > R.tm[j - 1] ? (tq - R.tm[j - 1]) / (R.tm[j] - R.tm[j - 1]) : 0, a = R.pts[j - 1], b = R.pts[j], p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      let hd = Math.atan2((b[0] - a[0]) * Math.cos(p[1] * Math.PI / 180), b[1] - a[1]) * 180 / Math.PI; if (dir) hd += 180; out.push({ p, hd: (hd + 360) % 360, hs: R.t.kind === 'hs', n: R.t.name, to: dir ? R.t.stops[0][0] : R.t.stops[R.t.stops.length - 1][0] }); } }
  return out; }
// ---- the effects loop (runs only while 3D is open and something moves) ----
let fxRaf = 0, fxLast = 0, fxData = 0, flowStep = 0, flowT = 0;
const FLOW = [[0, 4, 3], [.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5], [2, 4, 1], [2.5, 4, .5], [3, 4, 0], [0, .5, 3, 3.5], [0, 1, 3, 3], [0, 1.5, 3, 2.5], [0, 2, 3, 2], [0, 2.5, 3, 1.5], [0, 3, 3, 1], [0, 3.5, 3, .5]];
const fxKick = () => { if (!fxRaf && M3ON) fxRaf = requestAnimationFrame(fxLoop); };
function fxLoop(now) { fxRaf = 0; if (!M3ON || !M3 || !m3Ready) { const c = $('m3sky'); if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height); return; }
  fxLast = now; let busy = skyDraw(now); if (FL) busy = true; if (busy) fxRaf = requestAnimationFrame(fxLoop); else { const c = $('m3sky'); if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height); } }
// ================= flight simulator =================
// Simplified real physics: lift and drag from speed, air density and angle of attack, thrust per engine type, gravity; stalls, landings and crashes on the real terrain.
const PLANES = {
  cessna: { n: 'Cessna 172', e: '🛩️', m: 1000, S: 16.2, CLa: 5.1, CL0: .3, CLmax: 1.55, CD0: .032, k: .055, P: 120e3, T0: 2600, eng: 'prop', roll: 65, pitch: 26, yaw: 16, vr: 28, vmax: 75, vsi: 3.5, gear: 1.25, chase: 22, rpm: [700, 2700] },
  pusher: { n: 'Pusher ultralight', e: '🪂', m: 450, S: 15, CLa: 4.8, CL0: .35, CLmax: 1.5, CD0: .05, k: .06, P: 60e3, T0: 1500, eng: 'prop', roll: 75, pitch: 32, yaw: 20, vr: 17, vmax: 45, vsi: 3, gear: 1.0, chase: 16, rpm: [900, 5800] },
  fighter: { n: 'Fighter jet', e: '✈️', m: 12000, S: 28, CLa: 3.6, CL0: .05, CLmax: 1.4, CD0: .021, k: .12, Tmax: 125e3, eng: 'jet', roll: 230, pitch: 30, yaw: 12, vr: 75, vmax: 600, vsi: 5, gear: 1.6, chase: 40, rpm: [60, 105] },
  airliner: { n: 'Passenger jet (A320-like)', e: '🛫', m: 64000, S: 122, CLa: 5.2, CL0: .25, CLmax: 2.3, CD0: .024, k: .045, Tmax: 230e3, eng: 'airliner', roll: 22, pitch: 5, yaw: 4, vr: 74, vmax: 250, vsi: 3.5, gear: 3.8, chase: 95, rpm: [20, 100] } };
const RWY = { CMN: 175, RAK: 100, FEZ: 90, TNG: 100, AGA: 90, RBA: 30, ESU: 160, OZZ: 120, NDR: 80, OUD: 130, ERH: 90, TTU: 100, AHU: 60, VIL: 20, EUN: 180, GLN: 90, TTA: 90, BEM: 90, SII: 90 };
let FL = null; const KEY = {};
addEventListener('keydown', e => { if (!FL || typing()) return; if (e.code === 'Escape') { flyStop(); return; } KEY[e.code] = 1;
  if (e.code === 'KeyV') FL.view = FL.view === 'chase' ? 'pilot' : 'chase'; if (e.code === 'KeyG') FL.gearUp = !FL.gearUp; if (e.code === 'KeyF') FL.flaps = (FL.flaps + 1) % 3; if (e.code === 'KeyR') flyRespawn(); if (e.code === 'KeyM') { st.ui.snd = st.ui.snd ? 0 : 1; save(); engSnd(); sndAmb(); }
  if (/^Arrow|^Key[WASDQEZXB]$|ShiftLeft|ControlLeft|Space|Equal|Minus/.test(e.code)) e.preventDefault(); }, true);
addEventListener('keyup', e => { KEY[e.code] = 0; }, true); addEventListener('blur', () => { for (const k in KEY) KEY[k] = 0; });
function flyMenu() { const P = $('fmenu'); if (!M3 || !m3Ready) return; const cur = st.ui.plane || 'cessna', ap = D.airports.filter(a => unproj(...a.xy)[1] > 27.6), c = M3.getCenter();
  ap.sort((a, b) => { const [la, lo] = [unproj(...a.xy)[1], unproj(...a.xy)[0]], [lb, lob] = [unproj(...b.xy)[1], unproj(...b.xy)[0]]; return Math.hypot(la - c.lat, lo - c.lng) - Math.hypot(lb - c.lat, lob - c.lng); });
  P.innerHTML = `<div class="fmh"><b>Fly over Morocco</b><button class="ib" id="fmx" aria-label="Close">${SVG.x}</button></div><div class="m3lab">Aircraft</div><div class="fpl">${Object.entries(PLANES).map(([k, p]) => `<button data-pl="${k}" aria-pressed="${k === cur}"><span>${p.e}</span>${esc(p.n)}</button>`).join('')}</div>
    <div class="m3lab">View</div><div class="seg m3seg"><button data-fv="chase" aria-pressed="${(st.ui.fview || 'chase') === 'chase'}">Behind the plane</button><button data-fv="pilot" aria-pressed="${st.ui.fview === 'pilot'}">Cockpit (as before)</button></div>
    <div class="m3lab">Start</div><div class="seg m3seg"><button data-fs="air" aria-pressed="${(st.ui.fstart || 'air') === 'air'}">In the air, here</button><button data-fs="rwy" aria-pressed="${st.ui.fstart === 'rwy'}">On a runway</button></div>
    <select id="fap" style="${st.ui.fstart === 'rwy' ? '' : 'display:none'}">${ap.map(a => `<option value="${esc(a.code)}">${esc(a.code)} · ${esc(a.name)}</option>`).join('')}</select>
    <div class="m3lab">Sound</div><div class="seg m3seg"><button data-fsnd="1" aria-pressed="${!!st.ui.snd}">On</button><button data-fsnd="0" aria-pressed="${!st.ui.snd}">Off</button></div>
    <button class="lnk fgo" id="fgo"><b>Take off</b></button><p class="note">${MOBILE() ? 'Left pad: pitch and roll. Right slider: throttle.' : 'Arrows or W/S, A/D: pitch and roll · Q/E: rudder · Shift/Ctrl: throttle · F: flaps · G: gear · B: brakes · V: view · R: restart · M: sound · Esc: exit'}</p>`;
  P.classList.add('on'); $('fmx').onclick = () => P.classList.remove('on');
  P.querySelectorAll('[data-pl]').forEach(b => b.onclick = () => { st.ui.plane = b.dataset.pl; save(); flyMenu(); }); P.querySelectorAll('[data-fv]').forEach(b => b.onclick = () => { st.ui.fview = b.dataset.fv; save(); flyMenu(); });
  P.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { st.ui.fstart = b.dataset.fs; save(); flyMenu(); }); P.querySelectorAll('[data-fsnd]').forEach(b => b.onclick = () => { st.ui.snd = +b.dataset.fsnd; save(); if (st.ui.snd) ac(); flyMenu(); sndAmb(); });
  $('fgo').onclick = () => { const code = $('fap').value; P.classList.remove('on'); flyStart(st.ui.fstart === 'rwy' ? code : null); }; }
const ENU = (lng, lat) => ({ x0: lng, y0: lat, mx: 111320 * Math.cos(lat * Math.PI / 180) });

// the plane itself is drawn with three.js (proper metal/glass materials and reflections), anchored to the map at its real altitude
let P3 = null;
// the map's near clipping plane grows with height above ground, so the chase camera sits further back and the plane is drawn proportionally larger (same picture, never clipped)
const CHK = () => !FL ? 1 : Math.max(1, Math.min(6, (FL.alt - (M3.queryTerrainElevation([FL.lng, FL.lat]) ?? 0)) / 160));
async function plane3() { if (P3) return P3; const THREE = await import('three'), { GLTFLoader } = await import('./lib/jsm/loaders/GLTFLoader.js'), { RoomEnvironment } = await import('./lib/jsm/environments/RoomEnvironment.js');
  return P3 = { THREE, loader: new GLTFLoader(), Room: RoomEnvironment, models: {} }; }
const planeLayer = () => ({ id: 'm3-plane3', type: 'custom', renderingMode: '3d',
  onAdd(map, gl) { const T = P3.THREE; this.cam = new T.Camera(); this.scene = new T.Scene(); this.r = new T.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true }); this.r.autoClear = false;
    try { const pm = new T.PMREMGenerator(this.r); this.scene.environment = pm.fromScene(new P3.Room(), .04).texture; } catch (e) { }
    this.sun = new T.DirectionalLight(0xffffff, 2.4); this.scene.add(this.sun); this.hemi = new T.HemisphereLight(0xdde8ff, 0x6b5a45, 1.0); this.scene.add(this.hemi);
    this.g = new T.Group(); this.g.rotation.order = 'ZXY'; this.scene.add(this.g); this.cur = null; },
  render(gl, matrix) { if (!FL || !P3) return; const T = P3.THREE, id = st.ui.plane || 'cessna', rd = Math.PI / 180;
    if (this.cur !== id) { this.cur = id; this.g.clear(); const add = o => { const c = o.clone(); c.rotation.x = Math.PI / 2; this.g.add(c); };
      if (P3.models[id]) add(P3.models[id]); else P3.loader.load(absURL('m/' + id + '.glb'), r => { P3.models[id] = r.scene; if (this.cur === id) add(r.scene); }); }
    this.g.visible = FL.view === 'chase' && !(FL.crashed && performance.now() - FL.crashed > 1200); if (!this.g.visible) return;
    this.g.rotation.set(FL.pitch * rd, FL.roll * rd, -FL.hdg * rd); const k = CHK(); this.g.scale.set(k, k, k);
    const c = M3.getCenter(), dt = todDate(st.ui.tod || 'day', c.lat, c.lng), night = isNight(), sp = night ? AS.moon(dt, c.lat, c.lng) : AS.sun(dt, c.lat, c.lng), az = sp.az * rd, al = Math.max(.05, sp.alt * rd);
    this.sun.position.set(Math.sin(az) * Math.cos(al), Math.cos(az) * Math.cos(al), Math.sin(al)); this.sun.intensity = night ? .35 : 2.4; this.hemi.intensity = night ? .25 : 1.0; this.sun.color.set(todKind(st.ui.tod || 'day') === 'gold' ? 0xffb070 : 0xffffff);
    const mc = mapboxgl.MercatorCoordinate.fromLngLat([FL.lng, FL.lat], FL.alt), s = mc.meterInMercatorCoordinateUnits();
    this.cam.projectionMatrix = new T.Matrix4().fromArray(matrix).multiply(new T.Matrix4().makeTranslation(mc.x, mc.y, mc.z).scale(new T.Vector3(s, -s, s)));
    this.r.resetState(); this.r.clearDepth(); this.r.render(this.scene, this.cam); } }); // the map's own depth (terrain) would hide the plane, so it is drawn on top with its own depth
async function flyStart(apCode) { try { await plane3(); if (M3 && !M3.getLayer('m3-plane3')) M3.addLayer(planeLayer()); } catch (e) { console.warn('3D plane unavailable', e); }
  flyStart2(apCode); }
function flyStart2(apCode) { if (!M3 || !m3Ready) return; if (FL) flyStop(true); m3Spin = null; ac && st.ui.snd && ac(); const A = PLANES[st.ui.plane || 'cessna'];
  let lng, lat, alt, hdg, v, ground = false; const c = M3.getCenter();
  if (apCode) { const a = D.airports.find(x => x.code === apCode); [lng, lat] = unproj(...a.xy); hdg = RWY[apCode] ?? 90; v = 0; ground = true; alt = 0; }
  else { hdg = M3.getBearing(); const hb = hdg * Math.PI / 180; lng = c.lng - 4000 * Math.sin(hb) / (111320 * Math.cos(c.lat * Math.PI / 180)); lat = c.lat - 4000 * Math.cos(hb) / 111320; alt = null; v = A.vr * 1.8; }
  FL = { A, lng, lat, alt, hdg, pitch: 0, roll: 0, vel: null, v, thr: ground ? 0 : .75, flaps: 0, gearUp: !ground, brake: 0, ground, crashed: 0, view: st.ui.fview || 'chase', t: performance.now(), msg: '', msgT: 0, camH: hdg, stall: 0, aoa: 0, vs: 0, start: apCode, fixed: 0, rpm: 0 };
  M3.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); for (const h of ['dragPan', 'touchZoomRotate', 'keyboard', 'doubleClickZoom', 'touchPitch', 'scrollZoom']) M3[h].disable();
  document.body.classList.add('flying'); $('fhud').classList.add('on'); flyHudInit(); flyDeclutter(1); engSnd(); requestAnimationFrame(flyStep); }
function flyRespawn() { if (!FL) return; const s = FL.start, keep = { lng: FL.lng, lat: FL.lat, hdg: FL.hdg }; flyStop(true); if (s) flyStart(s); else { M3.jumpTo({ center: [keep.lng, keep.lat], bearing: keep.hdg }); flyStart(null); } }
const flyDeclutter = on => { for (const l of M3.getStyle().layers) if (/^m3-(pt|ptl|place|street|sh)-/.test(l.id)) M3.setLayoutProperty(l.id, 'visibility', on ? 'none' : 'visible'); };
function flyStep(now) { if (!FL) return; const F = FL, A = F.A, dtAll = Math.min(.06, (now - F.t) / 1000); F.t = now; const g = 9.81;
  const gr = M3.queryTerrainElevation([F.lng, F.lat]) ?? 0; if (F.alt === null) F.alt = gr + 900; if (F.ground && F.alt < gr + A.gear) F.alt = gr + A.gear;
  // controls (keyboard + touch)
  const tc = F.touch || { x: 0, y: 0 }; const pin = (KEY.ArrowDown || KEY.KeyS ? 1 : 0) - (KEY.ArrowUp || KEY.KeyW ? 1 : 0) + tc.y * -1, rin = (KEY.ArrowRight || KEY.KeyD ? 1 : 0) - (KEY.ArrowLeft || KEY.KeyA ? 1 : 0) + tc.x, yin = (KEY.KeyE || KEY.KeyX ? 1 : 0) - (KEY.KeyQ || KEY.KeyZ ? 1 : 0);
  if (KEY.ShiftLeft || KEY.ShiftRight || KEY.Equal) F.thr = Math.min(1, F.thr + .5 * dtAll); if (KEY.ControlLeft || KEY.ControlRight || KEY.Minus) F.thr = Math.max(0, F.thr - .5 * dtAll); if (F.tthr != null) F.thr = F.tthr; F.brake = KEY.KeyB || KEY.Space ? 1 : 0;
  const steps = Math.max(1, Math.ceil(dtAll / .008)), dt = dtAll / steps;
  for (let s = 0; s < steps && !F.crashed; s++) { const rho = 1.225 * Math.exp(-F.alt / 8500), h = F.hdg * Math.PI / 180, th = F.pitch * Math.PI / 180, ph = F.roll * Math.PI / 180;
    const fw = [Math.sin(h) * Math.cos(th), Math.cos(h) * Math.cos(th), Math.sin(th)], u0 = [-Math.sin(h) * Math.sin(th), -Math.cos(h) * Math.sin(th), Math.cos(th)], r0 = [Math.cos(h), -Math.sin(h), 0], up = u0.map((v, i) => v * Math.cos(ph) + r0[i] * Math.sin(ph));
    if (!F.vel) F.vel = fw.map(x => x * F.v); const V = F.vel, v = Math.hypot(...V) || .001, vh = V.map(x => x / v), q = .5 * rho * v * v;
    F.aoa = Math.atan2(-(V[0] * up[0] + V[1] * up[1] + V[2] * up[2]), V[0] * fw[0] + V[1] * fw[1] + V[2] * fw[2]); const aStall = (A.CLmax - A.CL0) / A.CLa + .03;
    let CL = A.CL0 + A.CLa * F.aoa + F.flaps * .35; F.stall = F.aoa > aStall && !F.ground ? 1 : 0; if (F.stall) CL = Math.max(.2, A.CLmax - (F.aoa - aStall) * 4); CL = Math.max(-1.2, Math.min(A.CLmax + F.flaps * .35, CL));
    const CD = A.CD0 + A.k * CL * CL + F.flaps * .025 + (F.gearUp ? 0 : .012), Lm = q * A.S * CL, Dm = q * A.S * CD;
    let lh = up.map((x, i) => x - (up[0] * vh[0] + up[1] * vh[1] + up[2] * vh[2]) * vh[i]); const ll = Math.hypot(...lh) || 1; lh = lh.map(x => x / ll);
    const T = A.eng === 'prop' ? Math.min(A.T0, A.P * .8 / Math.max(v, 8)) * F.thr : A.Tmax * F.thr * Math.pow(rho / 1.225, .7);
    const acc = [0, 1, 2].map(i => (lh[i] * Lm - vh[i] * Dm + fw[i] * T) / A.m - (i === 2 ? g : 0));
    const auth = Math.max(.12, Math.min(1.25, q / (.5 * 1.225 * A.vr * A.vr)));
    if (F.ground) { // rolling on the runway / ground: steer with roll keys or rudder, rotate at Vr
      const sp = Math.hypot(V[0], V[1]), fr = (.025 + F.brake * .45) * g; let along = (T - Dm) / A.m - fr * Math.sign(sp || 1); let ns = Math.max(0, sp + along * dt);
      F.hdg = (F.hdg + (rin + yin) * 22 * Math.min(1, sp / 6) * dt + 360) % 360; const hh = F.hdg * Math.PI / 180; F.vel = [Math.sin(hh) * ns, Math.cos(hh) * ns, 0];
      F.pitch = Math.max(0, Math.min(14, F.pitch + (-pin) * A.pitch * .6 * auth * dt - (ns < A.vr * .9 ? 8 * dt : 0))); F.roll *= .9;
      if (Lm > A.m * g * 1.02 && ns > A.vr * .9) { F.ground = false; F.vel[2] = 1; F.msg = 'Airborne'; F.msgT = now; }
      F.alt = (M3.queryTerrainElevation([F.lng, F.lat]) ?? F.alt) + A.gear; }
    else { F.vel = V.map((x, i) => x + acc[i] * dt);
      F.pitch = Math.max(-80, Math.min(80, F.pitch + (-pin) * A.pitch * auth * dt - F.stall * 18 * dt)); F.roll = F.roll + rin * A.roll * auth * dt; if (!rin) F.roll *= (1 - .25 * dt); if (F.roll > 180) F.roll -= 360; if (F.roll < -180) F.roll += 360;
      const vhd = (Math.atan2(F.vel[0], F.vel[1]) * 180 / Math.PI + 360) % 360; let dh = ((vhd - F.hdg + 540) % 360) - 180; F.hdg = (F.hdg + dh * Math.min(1, 2.2 * dt) * Math.min(1, v / A.vr) + yin * A.yaw * dt + 360) % 360; }
    const mx = 111320 * Math.cos(F.lat * Math.PI / 180); F.lng += F.vel[0] * dt / mx; F.lat += F.vel[1] * dt / 111320; if (!F.ground) F.alt += F.vel[2] * dt; F.vs = F.vel[2];
    F.lng = Math.max(M3B[0][0], Math.min(M3B[1][0], F.lng)); F.lat = Math.max(M3B[0][1], Math.min(M3B[1][1], F.lat));
    // touching the ground: land or crash
    if (!F.ground) { const ge = M3.queryTerrainElevation([F.lng, F.lat]) ?? 0; if (F.alt <= ge + A.gear) { const [wx, wy] = proj(F.lng, F.lat); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const land = ctx.isPointInPath(P2.country, wx, wy) || ge > 2; ctx.restore();
      const ok = land && !F.gearUp && F.vs > -A.vsi && Math.abs(F.roll) < 12 && F.pitch > -5 && F.pitch < 20 && Math.hypot(F.vel[0], F.vel[1]) < A.vmax * .6;
      if (ok) { F.ground = true; F.alt = ge + A.gear; F.vel[2] = 0; F.roll = 0; F.msg = `Landed · ${Math.round(-F.vs * 196.85)} ft/min · ${-F.vs < 1 ? 'butter!' : -F.vs < 2 ? 'smooth' : 'firm'}`; F.msgT = now; sndHit(.4); }
      else { F.crashed = now; F.msg = !land ? 'Ditched in the sea · R to restart' : F.gearUp ? 'Belly landing: gear was up · R to restart' : 'Crashed · R to restart'; F.msgT = now; F.alt = ge + 1; sndHit(1); } } } }
  if (F.crashed) { const k = (now - F.crashed) / 1000; M3.getSource('m3boom').setData(FC(k < 6 ? [0, 1, 2, 3, 4].map(i => PTF(...proj(F.lng + Math.sin(i * 2.1) * .00015 * k, F.lat + Math.cos(i * 1.7) * .00012 * k), { r: 20 + i * 14 + k * 30, c: i < 2 ? '#ffb347' : '#3a3530', a: Math.max(0, (i < 2 ? .9 - k * .3 : .6 - k * .08)) })) : [])); }
  F.v = Math.hypot(...(F.vel || [0, 0, 0]));
  // the plane model (chase view) and the camera
  const ge2 = M3.queryTerrainElevation([F.lng, F.lat]) ?? 0, mid = st.ui.plane || 'cessna';
  const cam = M3.getFreeCameraOptions(); let rollCss = 0;
  if (F.view === 'pilot') { cam.position = mapboxgl.MercatorCoordinate.fromLngLat([F.lng, F.lat], F.alt + A.gear * .8); cam.setPitchBearing(Math.max(0, Math.min(85, 90 + F.pitch)), F.hdg); rollCss = F.roll; }
  else { let dh = ((F.hdg - F.camH + 540) % 360) - 180; F.camH = (F.camH + dh * Math.min(1, 3 * dtAll) + 360) % 360; const d = A.chase * (1 + Math.min(1.5, F.v / 300)) * CHK(), hb = F.camH * Math.PI / 180, up = d * .32, mx = 111320 * Math.cos(F.lat * Math.PI / 180);
    let cl = F.lng - d * Math.sin(hb) / mx, ca = F.lat - d * Math.cos(hb) / 111320, cz = Math.max(F.alt + up, (M3.queryTerrainElevation([cl, ca]) ?? 0) + 6); cam.position = mapboxgl.MercatorCoordinate.fromLngLat([cl, ca], cz);
    cam.setPitchBearing(Math.max(0, Math.min(85, 90 - Math.atan2(cz - (F.alt - d * .22), d) * 180 / Math.PI)), F.camH); }
  M3.setFreeCameraOptions(cam); for (const id of ['m3', 'm3sky']) { const el = $(id); el.style.transform = rollCss ? `rotate(${-rollCss}deg) scale(1.45)` : ''; }
  flyHud(now); engSnd(); fxKick(); requestAnimationFrame(flyStep); }
function flyStop(silent) { if (!FL) return; FL = null; for (const k in KEY) KEY[k] = 0; for (const id of ['m3', 'm3sky']) $(id).style.transform = ''; $('fhud').classList.remove('on'); document.body.classList.remove('flying'); flyDeclutter(0);
  M3.getSource('m3plane').setData(FC([])); M3.getSource('m3boom').setData(FC([])); for (const h of ['dragPan', 'touchZoomRotate', 'keyboard', 'doubleClickZoom', 'touchPitch']) M3[h].enable(); engSnd(); if (!silent) M3.easeTo({ pitch: Math.min(M3.getPitch(), 70), padding: m3Pad(), duration: 600 }); }
// ---- glass instruments ----
function flyHudInit() { const h = $('fhud'); h.innerHTML = `<canvas id="fg" aria-label="Flight instruments"></canvas><div class="fmsg" id="fmsg"></div><div class="fbtns"><button id="fview">View</button><button id="fflap">Flaps</button><button id="fgear">Gear</button><button id="fbrk">Brake</button><button id="fsnd">${st.ui.snd ? '🔊' : '🔇'}</button><button id="frs">Restart</button><button id="fexit">Exit</button></div>
  <div class="fstick" id="fstick"><i></i></div><input class="fthr" id="fthr" type="range" min="0" max="100" value="${Math.round((FL.thr || 0) * 100)}" aria-label="Throttle">`;
  $('fview').onclick = () => FL.view = FL.view === 'chase' ? 'pilot' : 'chase'; $('fflap').onclick = () => FL.flaps = (FL.flaps + 1) % 3; $('fgear').onclick = () => FL.gearUp = !FL.gearUp; $('frs').onclick = flyRespawn; $('fexit').onclick = () => flyStop();
  $('fbrk').onpointerdown = () => KEY.KeyB = 1; $('fbrk').onpointerup = $('fbrk').onpointerleave = () => KEY.KeyB = 0; $('fsnd').onclick = e => { st.ui.snd = st.ui.snd ? 0 : 1; save(); e.target.textContent = st.ui.snd ? '🔊' : '🔇'; engSnd(); sndAmb(); };
  $('fthr').oninput = e => { FL.tthr = e.target.value / 100; }; $('fthr').onchange = () => { FL.tthr = null; };
  const sk = $('fstick'), dot = sk.querySelector('i'); let id = null; const mv = e => { const r = sk.getBoundingClientRect(), x = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width / 2))), y = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (r.height / 2))); FL.touch = { x, y: -y }; dot.style.transform = `translate(${x * 28}px,${y * 28}px)`; };
  sk.onpointerdown = e => { id = e.pointerId; sk.setPointerCapture(id); mv(e); }; sk.onpointermove = e => { if (e.pointerId === id) mv(e); }; sk.onpointerup = sk.onpointercancel = () => { id = null; FL.touch = null; dot.style.transform = ''; }; }
function flyHud(now) { const F = FL, A = F.A, c = $('fg'); if (!c) return; const dpr = Math.min(2, devicePixelRatio || 1), Wc = c.clientWidth, Hc = c.clientHeight; if (c.width !== Math.round(Wc * dpr)) { c.width = Math.round(Wc * dpr); c.height = Math.round(Hc * dpr); }
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, Wc, Hc); const n = 6, R = Math.min(Hc / 2 - 6, (Wc / n) / 2 - 6), sp = Wc / n;
  const dial = (i, draw, lab) => { const x = sp * i + sp / 2, y = Hc / 2; g.save(); g.translate(x, y);
    const bz = g.createLinearGradient(0, -R, 0, R); bz.addColorStop(0, 'rgba(255,255,255,.55)'); bz.addColorStop(.5, 'rgba(255,255,255,.08)'); bz.addColorStop(1, 'rgba(255,255,255,.3)'); g.fillStyle = 'rgba(12,14,20,.55)'; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = bz; g.stroke();
    draw(g, R); const gl = g.createLinearGradient(0, -R, 0, 0); gl.addColorStop(0, 'rgba(255,255,255,.22)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.beginPath(); g.ellipse(0, -R * .45, R * .78, R * .42, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(235,235,245,.7)'; g.font = `600 ${Math.max(8, R * .18)}px -apple-system,Inter,sans-serif`; g.textAlign = 'center'; g.fillText(lab, 0, R * .78); g.restore(); };
  const ticks = (g, R, n2, f) => { for (let i = 0; i <= n2; i++) { const a = f(i); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = i % 2 ? 1 : 1.6; g.beginPath(); g.moveTo(Math.cos(a) * R * .82, Math.sin(a) * R * .82); g.lineTo(Math.cos(a) * R * (i % 2 ? .74 : .68), Math.sin(a) * R * (i % 2 ? .74 : .68)); g.stroke(); } };
  const needle = (g, R, a, col = '#fff', L = .7) => { g.strokeStyle = col; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * R * L, Math.sin(a) * R * L); g.stroke(); g.fillStyle = '#ddd'; g.beginPath(); g.arc(0, 0, 3, 0, 7); g.fill(); };
  const big = (g, R, t, y = -R * .12) => { g.fillStyle = '#fff'; g.font = `700 ${Math.max(10, R * .3)}px -apple-system,Inter,sans-serif`; g.textAlign = 'center'; g.fillText(t, 0, y + R * .5); };
  const kt = F.v * 1.944, vmx = A.vmax * 1.944;
  dial(0, (g, R) => { const a0 = Math.PI * .75, span = Math.PI * 1.5, A2 = v => a0 + span * Math.min(1, v / vmx); g.lineWidth = 4; [[0, A.vr * .8 * 1.944, '#ffffff55'], [A.vr * .8 * 1.944, A.vmax * .7 * 1.944, '#30d158'], [A.vmax * .7 * 1.944, vmx * .9, '#ffd60a'], [vmx * .9, vmx, '#ff453a']].forEach(([a, b, c]) => { g.strokeStyle = c; g.beginPath(); g.arc(0, 0, R * .86, A2(a), A2(b)); g.stroke(); });
    ticks(g, R, 10, i => a0 + span * i / 10); needle(g, R, A2(kt)); big(g, R, Math.round(kt), R * .1); }, 'KNOTS');
  dial(1, (g, R) => { g.save(); g.beginPath(); g.arc(0, 0, R * .9, 0, 7); g.clip(); g.rotate(-F.roll * Math.PI / 180); const py = F.pitch * R / 40; g.fillStyle = '#3a7bd5'; g.fillRect(-R * 2, -R * 3 + py, R * 4, R * 3); g.fillStyle = '#8a5a2b'; g.fillRect(-R * 2, py, R * 4, R * 3);
    g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-R, py); g.lineTo(R, py); g.stroke(); for (const p of [-20, -10, 10, 20]) { g.beginPath(); g.moveTo(-R * .2, py - p * R / 40); g.lineTo(R * .2, py - p * R / 40); g.stroke(); } g.restore();
    g.strokeStyle = '#ffd60a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-R * .5, 0); g.lineTo(-R * .15, 0); g.lineTo(0, R * .1); g.lineTo(R * .15, 0); g.lineTo(R * .5, 0); g.stroke(); }, 'ATTITUDE');
  const ft = F.alt * 3.281; dial(2, (g, R) => { ticks(g, R, 10, i => -Math.PI / 2 + i * Math.PI / 5); needle(g, R, -Math.PI / 2 + (ft % 1000) / 1000 * Math.PI * 2, '#fff', .75); needle(g, R, -Math.PI / 2 + (ft % 10000) / 10000 * Math.PI * 2, '#ffd60a', .45); big(g, R, Math.round(ft).toLocaleString(), R * .1); }, 'ALT FT');
  dial(3, (g, R) => { const fpm = F.vs * 196.85, a = Math.PI + Math.max(-1, Math.min(1, fpm / 2000)) * Math.PI * .85; ticks(g, R, 8, i => Math.PI - Math.PI * .85 + i * Math.PI * .85 / 4); needle(g, R, a, Math.abs(fpm) > 1500 ? '#ff9f0a' : '#fff'); big(g, R, (fpm > 0 ? '+' : '') + Math.round(fpm / 10) * 10, R * .1); }, 'FT/MIN');
  dial(4, (g, R) => { g.save(); g.rotate(-F.hdg * Math.PI / 180); for (let d = 0; d < 360; d += 30) { const a = d * Math.PI / 180 - Math.PI / 2; g.fillStyle = d % 90 ? 'rgba(255,255,255,.75)' : '#fff'; g.font = `700 ${Math.max(8, R * .2)}px -apple-system,Inter,sans-serif`; g.textAlign = 'center'; g.save(); g.translate(Math.cos(a) * R * .66, Math.sin(a) * R * .66); g.rotate(d * Math.PI / 180); g.fillText(['N', '3', '6', 'E', '12', '15', 'S', '21', '24', 'W', '30', '33'][d / 30], 0, 4); g.restore(); } g.restore();
    g.fillStyle = '#ffd60a'; g.beginPath(); g.moveTo(0, -R * .4); g.lineTo(-R * .12, R * .1); g.lineTo(R * .12, R * .1); g.fill(); }, 'HDG ' + Math.round(F.hdg) + '°');
  const rp = A.rpm, rv = rp[0] + (rp[1] - rp[0]) * F.thr * (A.eng === 'prop' ? Math.min(1, .7 + F.v / A.vmax * .4) : 1); F.rpm = rv;
  dial(5, (g, R) => { const a0 = Math.PI * .75, span = Math.PI * 1.5; ticks(g, R, 10, i => a0 + span * i / 10); g.lineWidth = 4; g.strokeStyle = '#30d158'; g.beginPath(); g.arc(0, 0, R * .86, a0 + span * .55, a0 + span * .9); g.stroke(); g.strokeStyle = '#ff453a'; g.beginPath(); g.arc(0, 0, R * .86, a0 + span * .93, a0 + span); g.stroke();
    needle(g, R, a0 + span * (rv - rp[0] * .0) / rp[1] * .98); big(g, R, A.eng === 'prop' ? Math.round(rv / 10) * 10 : Math.round(rv) + '%', R * .1); }, A.eng === 'prop' ? 'RPM' : 'N1 %');
  const agl = F.alt - (M3.queryTerrainElevation([F.lng, F.lat]) ?? 0); const m = $('fmsg'), warn = F.crashed ? F.msg : F.stall ? 'STALL — lower the nose' : !F.ground && agl < 150 && F.gearUp ? 'TOO LOW — GEAR' : !F.ground && agl < 300 && F.vs < -A.vsi * 2 ? 'SINK RATE — PULL UP' : now - F.msgT < 4000 ? F.msg : '';
  m.textContent = warn || `${A.n} · throttle ${Math.round(F.thr * 100)}% · flaps ${['up', '10°', '30°'][F.flaps]} · gear ${F.gearUp ? 'up' : 'down'}${F.brake ? ' · brakes' : ''} · ${Math.round(agl * 3.281).toLocaleString()} ft above ground`; m.classList.toggle('warn', !!(F.crashed || F.stall || /TOO|SINK/.test(warn))); if (F.stall) stallHorn(); }
// ---- engine + wind sound (synthesized) ----
let ENG = null, STH = 0;
function engSnd() { const on = sndOn() && FL && !FL.crashed; if (!on) { if (ENG) { const E = ENG; ENG = null; E.g.gain.setTargetAtTime(0, AC.currentTime, .2); setTimeout(() => { try { E.o.stop(); E.o2.stop(); E.n.stop(); E.w.stop(); } catch (e) { } }, 800); } return; }
  const a = ac(), A = FL.A; if (!ENG || ENG.type !== A.eng) { if (ENG) { try { ENG.o.stop(); ENG.o2.stop(); ENG.n.stop(); ENG.w.stop(); } catch (e) { } }
    const g2 = a.createGain(); g2.gain.value = 0; g2.connect(SG); const o = a.createOscillator(), o2 = a.createOscillator(), lp = a.createBiquadFilter(), og = a.createGain(), n = a.createBufferSource(), nf = a.createBiquadFilter(), ng = a.createGain(), w = a.createBufferSource(), wf = a.createBiquadFilter(), wg = a.createGain();
    o.type = A.eng === 'prop' ? 'sawtooth' : 'sine'; o2.type = A.eng === 'prop' ? 'square' : 'sine'; lp.type = 'lowpass'; lp.frequency.value = A.eng === 'prop' ? 900 : 7000; o.connect(lp); o2.connect(lp); lp.connect(og); og.connect(g2); og.gain.value = A.eng === 'prop' ? .22 : .035;
    n.buffer = noiseBuf(); n.loop = true; nf.type = A.eng === 'prop' ? 'lowpass' : 'bandpass'; nf.frequency.value = A.eng === 'prop' ? 300 : 1800; nf.Q.value = .6; n.connect(nf); nf.connect(ng); ng.connect(g2); ng.gain.value = A.eng === 'prop' ? .3 : .45;
    w.buffer = noiseBuf(); w.loop = true; wf.type = 'highpass'; wf.frequency.value = 700; w.connect(wf); wf.connect(wg); wg.connect(g2); wg.gain.value = 0; o.start(); o2.start(); n.start(); w.start(); g2.gain.setTargetAtTime(.8, a.currentTime, .3);
    ENG = { type: A.eng, g: g2, o, o2, lp, og, n, nf, ng, w, wg }; }
  const F = FL, t = a.currentTime, r = F.rpm || 0;
  if (A.eng === 'prop') { const f = r / 60 * 2; ENG.o.frequency.setTargetAtTime(f, t, .08); ENG.o2.frequency.setTargetAtTime(f * .5, t, .08); ENG.lp.frequency.setTargetAtTime(400 + r * .35, t, .1); ENG.ng.gain.setTargetAtTime(.12 + F.thr * .35, t, .1); }
  else { ENG.o.frequency.setTargetAtTime(2200 + r * 55, t, .2); ENG.o2.frequency.setTargetAtTime(900 + r * 20, t, .2); ENG.nf.frequency.setTargetAtTime(600 + r * 22, t, .2); ENG.ng.gain.setTargetAtTime(.1 + F.thr * (A.eng === 'jet' ? .75 : .5), t, .15); }
  ENG.wg.gain.setTargetAtTime(Math.min(.5, Math.pow(F.v / Math.max(60, A.vmax), 2) * .6), t, .2); }
function stallHorn() { if (!sndOn() || !AC || performance.now() - STH < 450) return; STH = performance.now(); const a = AC, o = a.createOscillator(), g2 = a.createGain(); o.type = 'square'; o.frequency.value = 620; g2.gain.value = .05; o.connect(g2); g2.connect(SG); o.start(); o.stop(a.currentTime + .3); }
function sndHit(k) { if (!sndOn() || !AC) return; const a = AC, s = a.createBufferSource(); s.buffer = noiseBuf(); const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = k > .5 ? 500 : 2500; const g2 = a.createGain(), t = a.currentTime; g2.gain.setValueAtTime(k, t); g2.gain.exponentialRampToValueAtTime(.001, t + (k > .5 ? 2.5 : .35)); s.connect(f); f.connect(g2); g2.connect(SG); s.start(); s.stop(t + 3); }

window.APP = { m3SetHTML: () => m3SetHTML(), m3SetWire: el => m3SetWire(el), flyMenu: () => flyMenu(), flyStart: c => flyStart(c), get FL() { return FL; }, trainsNow: () => trainsNow(), WILD, set3D: v => set3D(v), get M3() { return M3; }, get M3ON() { return M3ON; }, get P2() { return P2; }, get ECON() { return ECON; }, fitReg: r => { const pts = D.cities.filter(c => inReg(c, r)).map(c => [c.x, c.y]); if (pts.length) fitPts(pts); }, _view: () => ({ ...view, under: unproj((1000 - view.x) / view.k, (300 - view.y) / view.k), W, H }), get MB() { return MB; }, get mbState() { return { mbReady, mbFail }; }, gsrc, VERSION, nearby, mapCenter: () => { if (M3ON && M3) { const c = M3.getCenter(); return proj(c.lng, c.lat); } const p = pads(), sx = (p.l + W - p.r) / 2, sy = ((p.t || 0) + H - (p.b || 0)) / 2; return [(sx - view.x) / view.k, (sy - view.y) / view.k]; }, get D() { return D; }, get TR() { return TR; }, get PT() { return PT; }, get st() { return st; }, get GAL() { return GAL; }, get PH() { return PH; }, set PH(v) { }, get page() { return page; }, C, CATS, OSMK, TIERS, LCN, SVG, PAGEN, esc, clean, norm, fmt, money, cadRange, gm, gpin, gdir, gsearch, wiki, yt, bookingURL, unproj, proj, hav, sun, climAt, elevAt, overlays, req, fit, fitPts, flyTo, home, openSel, goTo, showPage, setPage, acBox, searchIdx, xyOf, llOf, nameOf, fetchBin, emo, save, ui, closePanel, scoreCol, tile, applyBody, settle, presetBar, wirePreset, sheetTo, getP, setP, MOBILE };
applyBody();
})();
