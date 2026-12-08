// Explore: a full-screen tab (not a sheet) with every region, city, town, village and landscape area,
// sortable and filterable by stats and by my scores; a vector map coloured by any metric; the Wikipedia reading list; country facts.
// Its DOM is built once and only hidden when you leave, so you come back exactly where you were.
(() => {
const A = () => window.APP, $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = { get: (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const ST = Object.assign({ seg: 'places', q: '', types: [], regs: [], sort: 'score', dir: -1, mix: ['hist', 'cult', 'scen', 'food'], f: [], open: [], mm: 'score', mc: 1, mcm: 'score', msel: null, rf: 'all', rsec: 'all' }, LS.get('mtm:xp', {}));
const save = () => LS.set('mtm:xp', ST);
const READ = LS.get('mtm:read', {}); const saveRead = () => LS.set('mtm:read', READ);
let X = null, RL = null, built = false, byId = {}, ranks = {};
const FL = { hist: 'Historical depth', cult: 'Cultural depth', scen: 'Scenery', nature: 'Nature & outdoors', food: 'Food', auth: 'Authenticity', ease: 'Ease for visitors', value: 'Value for money' };
const TYPES = [['region', 'Regions'], ['city', 'Cities'], ['town', 'Towns'], ['village', 'Villages'], ['area', 'Areas']];
const TYPE1 = { region: 'Region', city: 'City', town: 'Town', village: 'Village', area: 'Area' };
const int = v => v == null ? '—' : Math.round(v).toLocaleString();
const mixOf = o => { const k = ST.mix.length ? ST.mix : Object.keys(FL); return k.reduce((s, f) => s + (o.sc[f] || 0), 0) / k.length; };
// metric: key, label, getter, formatter, lower-is-better, applies-to-regions
const MET = [
  ['score', 'Overall (my score)', o => o.score, v => v.toFixed(1)],
  ['mix', 'Your mix of scores', o => mixOf(o), v => v.toFixed(1)],
  ...Object.entries(FL).map(([k, l]) => [k, l + ' (my score)', o => o.sc[k], v => String(v)]),
  ['pop', 'Population (2024)', o => o.pop, int], ['dens', 'Density (people / km²)', o => o.dens, int], ['area', 'Area (km²)', o => o.area, int],
  ['growth', 'Population growth (% / yr)', o => o.growth != null ? parseFloat(o.growth) : null, v => v.toFixed(2) + '%'],
  ['gdppc', 'GDP per person (MAD, regional)', o => o.gdppc, v => int(v)], ['hdi', 'HDI (regional zone)', o => o.hdi, v => v.toFixed(3)],
  ['unemp', 'Unemployment % (regional)', o => o.unemp, v => v.toFixed(1) + '%', 1],
  ['safety', 'Safety (0–100)', o => o.safety, int], ['clean', 'Cleanliness (0–100)', o => o.clean, int], ['hassle', 'Tourist hassle (0–100)', o => o.hassle, int, 1],
  ['english', 'English spoken (0–100)', o => o.english, int], ['night', 'Nightlife (0–100)', o => o.night, int], ['room', 'Room price (C$ / night)', o => o.room, v => 'C$' + int(v), 1],
  ['elev', 'Elevation (m)', o => o.elev, int], ['decHi', 'December daytime high (°C)', o => o.dec ? o.dec[0] : null, v => v + '°'], ['decLo', 'December night low (°C)', o => o.dec ? o.dec[1] : null, v => v + '°'],
  ['name', 'Name (A–Z)', o => o.name, v => v]];
const M = Object.fromEntries(MET.map(m => [m[0], { k: m[0], l: m[1], g: m[2], f: m[3], low: !!m[4] }]));
// ---------- data
function load() { return Promise.all([fetch('explore.json').then(r => r.json()), fetch('reading.json').then(r => r.json())]).then(([x, r]) => { X = x; RL = r; X.items.forEach(o => byId[o.id] = o); computeRanks(); }); }
function computeRanks() { ranks = {}; for (const k of [...Object.keys(FL), 'score']) { const arr = X.items.filter(o => o.type !== 'region').map(o => [o.id, k === 'score' ? o.score : o.sc[k]]).sort((a, b) => b[1] - a[1]); ranks[k] = {}; arr.forEach(([id, v], i) => { let j = i; while (j > 0 && arr[j - 1][1] === v) j--; ranks[k][id] = j + 1; }); ranks[k].n = arr.length; } }
// ---------- mini map (SVG symbols defined once)
let VB = null, VBALL = null;
function defs() { const R = X.regions; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, a0 = 1e9, b0 = 1e9, a1 = -1e9, b1 = -1e9;
  for (const [iso, r] of Object.entries(R)) { const n = r.d.match(/-?\d+(\.\d+)?/g).map(Number); for (let i = 0; i + 1 < n.length; i += 2) { const x = n[i], y = n[i + 1]; a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y); if (!/MA-1[12]/.test(iso)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } }
  VB = [x0 - 8, y0 - 8, x1 - x0 + 16, y1 - y0 + 16]; VBALL = [a0 - 8, b0 - 8, a1 - a0 + 16, b1 - b0 + 16];
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(R).map(([iso, r]) => `<path id="xr-${iso}" d="${r.d}"/>`).join('')}<g id="xr-all">${Object.keys(R).map(iso => `<use href="#xr-${iso}"/>`).join('')}</g>
   <pattern id="xhatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#2a2a2e"/><line x1="0" y1="0" x2="0" y2="6" stroke="#4a4a50" stroke-width="2"/></pattern></defs></svg>`; }
function mini(o, big) { const ws = o.reg === 'MA-11' || o.reg === 'MA-12', vb = ws ? VBALL : VB, s = vb[2] / 80;
  let mark = '';
  if (o.type === 'region') mark = `<use href="#xr-${o.reg}" class="mhl"/>`;
  else if (o.type === 'area') mark = `<circle cx="${o.x}" cy="${o.y}" r="${Math.max(6 * s, o.r * .6333)}" class="marea"/><circle cx="${o.x}" cy="${o.y}" r="${2.2 * s}" class="mpin"/>`;
  else mark = `<use href="#xr-${o.reg}" class="mreg"/><circle cx="${o.x}" cy="${o.y}" r="${3.4 * s}" class="mpin"/>`;
  return `<svg class="mini${big ? ' big' : ''}" viewBox="${vb.join(' ')}" aria-hidden="true"><use href="#xr-all" class="mall"/>${mark}</svg>`; }
// ---------- list
function visible() { const q = ST.q.trim().toLowerCase(); let L = X.items.filter(o => (!ST.types.length || ST.types.includes(o.type)) && (!ST.regs.length || ST.regs.includes(o.reg)) && (!q || (o.name + ' ' + (o.of || '') + ' ' + (o.analog || []).join(' ') + ' ' + (o.kind || '')).toLowerCase().includes(q)));
  for (const f of ST.f) { const m = M[f.k]; if (!m || f.v === '' || f.v == null || isNaN(+f.v)) continue; L = L.filter(o => { const v = m.g(o); return v != null && (f.op === '>=' ? v >= +f.v : v <= +f.v); }); }
  const m = M[ST.sort] || M.score; L.sort((a, b) => { const va = m.g(a), vb = m.g(b); if (va == null && vb == null) return 0; if (va == null) return 1; if (vb == null) return -1; return (typeof va === 'string' ? va.localeCompare(vb) : va - vb) * (ST.sort === 'name' ? -ST.dir : ST.dir); });
  return L; }
const RNAME = iso => X.regions[iso] ? X.regions[iso].name : '';
const scol = v => v >= 8 ? '#30d158' : v >= 6.5 ? '#a7d65a' : v >= 5 ? '#ffd60a' : v >= 3.5 ? '#ff9f0a' : '#ff6b5e';
function card(o, L, idx, force) { const m = M[ST.sort] || M.score, v = m.g(o), open = force || ST.open.includes(o.id), n = L.length;
  const pct = n > 1 && v != null && ST.sort !== 'name' ? Math.round((1 - idx / (n - 1)) * 100) : null;
  const chips = [o.pop ? `👥 ${int(o.pop)}` : '', o.type === 'area' ? esc(o.kind) : '', o.elev != null ? `⛰ ${int(o.elev)} m` : '', o.safety != null ? `🛡 ${o.safety}` : ''].filter(Boolean).map(s => `<span>${s}</span>`).join('');
  return `<article class="xc${open ? ' on' : ''}" data-id="${esc(o.id)}">
   <div class="xh" role="button" tabindex="0" aria-expanded="${open}">${mini(o)}<div class="xt"><div class="xn">${esc(o.name)}</div><div class="xk">${TYPE1[o.type]}${o.type !== 'region' ? ' · ' + esc(RNAME(o.reg)) : ''}${o.disputed ? ' · disputed' : ''}</div>${o.of ? `<div class="xo">${esc(o.of[0].toUpperCase() + o.of.slice(1))}</div>` : ''}<div class="xchips">${chips}</div></div>
   <div class="xs"><b style="background:${scol(o.score)}">${o.score.toFixed(1)}</b><small>overall</small>${ST.sort !== 'score' && ST.sort !== 'name' ? `<em>${v == null ? '—' : esc(m.f(v))}</em><small>${esc(m.l.replace(/ \(.*/, ''))}${pct != null ? ` · #${idx + 1}` : ''}</small>` : `<small>#${idx + 1} of ${n}</small>`}</div></div>
   ${open ? detail(o) : ''}</article>`; }
function statRows(o) { const keys = ['pop', 'dens', 'area', 'growth', 'gdppc', 'hdi', 'unemp', 'safety', 'clean', 'hassle', 'english', 'night', 'room', 'elev', 'decHi', 'decLo'];
  return keys.map(k => { const m = M[k], v = m.g(o); if (v == null || (typeof v === 'number' && isNaN(v))) return ''; const same = X.items.filter(x => x.type === o.type && m.g(x) != null), rk = same.filter(x => m.low ? m.g(x) < v : m.g(x) > v).length + 1;
    const note = (k === 'gdppc' && o.gdppcEst ? ' ≈' : '') + (o.inherit && ['gdppc', 'hdi', 'unemp'].includes(k) ? ' (region)' : '');
    return `<div class="row"><span>${esc(m.l.replace(/ \((regional|regional zone|MAD, regional)\)/, ''))}</span><span><b>${esc(m.f(v))}</b>${esc(note)}${same.length > 2 ? `<small> · #${rk} of ${same.length} ${TYPE1[o.type].toLowerCase()}s</small>` : ''}</span></div>`; }).join(''); }
function bars(o) { return Object.entries(FL).map(([k, l]) => { const v = o.sc[k], r = o.type !== 'region' && ranks[k] ? ranks[k][o.id] : null; return `<div class="sbar"><span>${l}</span><i><b style="width:${v * 10}%;background:${scol(v)}"></b></i><em>${v}</em><small>${r ? `#${r}/${ranks[k].n}` : ''}</small></div>`; }).join(''); }
function photoOf(o) { const G = A() && A().GAL; if (!o.photo || !G) return ''; const g = G[o.photo]; const p = g && g.ph && g.ph[0]; return p ? `<div class="xph"><img ${A().gsrc(p.f)} alt="${esc(o.name)}" loading="lazy"><small>${esc(p.by || '')} · Wikimedia Commons</small></div>` : ''; }
function detail(o) { const ll = o.lat != null ? [o.lat, o.lon] : null, gq = ll ? `${ll[0]},${ll[1]}` : encodeURIComponent(o.name + ', Morocco');
  return `<div class="xd">${photoOf(o)}<div class="xd2">${mini(o, true)}<div>${o.summ ? `<p class="xsum">${esc(o.summ)}</p>` : ''}${o.note ? `<p class="xsum">${esc(o.note)}</p>` : ''}
   <div class="links"><button data-show="${esc(o.id)}">📍 Show on map</button><a href="https://www.google.com/maps/search/?api=1&query=${gq}" target="_blank" rel="noopener">Google Maps</a><a href="https://en.wikipedia.org/wiki/Special:Search?go=Go&search=${encodeURIComponent((o.type === 'region' ? o.name + ' region' : o.name.replace(/ \(.*\)| village/, '')) + (o.type === 'area' ? '' : ', Morocco'))}" target="_blank" rel="noopener">Wikipedia</a></div></div></div>
   ${o.conf === 'rough' ? '<p class="warnl">Short entry: I only have census and map data here, so the scores below are rough guesses.</p>' : ''}
   <h4>My scores <small>(1–10; rank among all places)</small></h4>${bars(o)}
   <h4>Numbers</h4>${statRows(o)}
   ${o.analog || o.of ? `<h4>What it's like</h4>${o.of ? `<p><b>${esc(o.of[0].toUpperCase() + o.of.slice(1))}.</b></p>` : ''}${o.analog ? `<p>Abroad, think: ${o.analog.map(esc).join(' · ')}.</p>` : ''}` : ''}
   ${o.hist ? `<h4>Brief history</h4><p>${esc(o.hist)}</p>` : ''}${o.geo ? `<h4>Geography and geology</h4><p>${esc(o.geo)}</p>` : ''}${o.econ ? `<h4>Economy</h4><p>${esc(o.econ)}</p>` : ''}
   ${o.locals ? `<h4>What other Moroccans say</h4><p>${esc(o.locals)}</p>` : ''}${o.joke ? `<h4>The joke version</h4><p class="joke">${esc(o.joke)}</p>` : ''}
   ${o.caution ? `<p class="warnl">${esc(o.caution)}</p>` : ''}</div>`; }
function placesHTML() { const L = visible(), R = Object.entries(X.regions).sort((a, b) => a[1].name.localeCompare(b[1].name));
  return `<div class="xbar"><input class="inp" id="xq" placeholder="Search places, 'the X of Morocco', look-alikes…" value="${esc(ST.q)}" aria-label="Search places">
   <div class="fchips">${TYPES.map(([k, l]) => `<button data-ty="${k}" aria-pressed="${ST.types.includes(k)}">${l} <small>${X.items.filter(o => o.type === k).length}</small></button>`).join('')}</div>
   <div class="xsort"><label>Sort by <select id="xsort">${MET.map(m => `<option value="${m[0]}" ${ST.sort === m[0] ? 'selected' : ''}>${esc(m[1])}</option>`).join('')}</select></label><button id="xdir" class="btn small" aria-label="Reverse order">${ST.dir < 0 ? '↓ High first' : '↑ Low first'}</button></div>
   <details class="cs" id="xfd" ${ST.f.length || ST.regs.length ? 'open' : ''}><summary>Filters, regions and your own score${ST.f.length + ST.regs.length ? ` <span class="pill">${ST.f.length + ST.regs.length}</span>` : ''}</summary><div class="card">
    <h4>Regions</h4><div class="fchips small">${R.map(([iso, r]) => `<button data-rg="${iso}" aria-pressed="${ST.regs.includes(iso)}">${esc(r.name)}</button>`).join('')}</div>
    <h4>Conditions <small>(all must be true)</small></h4><div id="xflist">${ST.f.map((f, i) => `<div class="frow"><select data-fk="${i}">${MET.filter(m => m[0] !== 'name').map(m => `<option value="${m[0]}" ${f.k === m[0] ? 'selected' : ''}>${esc(m[1])}</option>`).join('')}</select><select data-fo="${i}"><option ${f.op === '>=' ? 'selected' : ''}>&gt;=</option><option ${f.op === '<=' ? 'selected' : ''}>&lt;=</option></select><input data-fv="${i}" inputmode="decimal" value="${esc(f.v)}" aria-label="Value"><button data-fx="${i}" aria-label="Remove">✕</button></div>`).join('')}</div>
    <div class="links"><button id="xfadd">+ Add condition</button>${ST.f.length || ST.regs.length || ST.types.length || ST.q ? '<button id="xfclr">Clear all</button>' : ''}</div>
    <h4>Your mix <small>(sort by "Your mix of scores" to use it)</small></h4><div class="fchips small">${Object.entries(FL).map(([k, l]) => `<button data-mx="${k}" aria-pressed="${ST.mix.includes(k)}">${l}</button>`).join('')}</div>
    <p class="src">${esc(X.notes.scores)}</p></div></details>
   <div class="xcount">${L.length} of ${X.items.length} places</div></div>
   <div class="xlist">${L.map((o, i) => card(o, L, i)).join('') || '<p class="src" style="padding:20px">Nothing matches. Loosen a filter.</p>'}</div>
   <div class="card"><p class="src" style="margin:0">${[X.notes.pop, X.notes.gdp, X.notes.hdi, X.notes.unemp, X.notes.locals].map(esc).join('<br>')}</p></div>`; }
// ---------- choropleth map
const RAMP = ['#0e3d7e', '#0f4a96', '#1757ac', '#1b64be', '#2370cd', '#257de0', '#338ced', '#519ced', '#6aabf1', '#84b9f3', '#9dc8f7', '#b6d5f8', '#cce3fd'];
const rampAt = t => RAMP[Math.max(0, Math.min(RAMP.length - 1, Math.round(t * (RAMP.length - 1))))];
const RMET = ['score', 'mix', ...Object.keys(FL), 'pop', 'dens', 'area', 'gdppc', 'hdi', 'unemp', 'cityAvg'];
function regVal(iso, k) { const r = X.items.find(o => o.id === 'r:' + iso); if (k === 'cityAvg') { const cs = X.items.filter(o => o.reg === iso && o.type !== 'region' && o.conf === 'full'); return cs.length ? cs.reduce((s, o) => s + o.score, 0) / cs.length : null; } return M[k].g(r); }
function mapHTML() { const k = ST.mm, vals = Object.keys(X.regions).map(iso => regVal(iso, k)).filter(v => v != null), lo = Math.min(...vals), hi = Math.max(...vals);
  const cm = M[ST.mcm] || M.score, cities = X.items.filter(o => (o.type === 'city' || o.type === 'town' || o.type === 'village') && cm.g(o) != null), cv = cities.map(o => cm.g(o)), clo = Math.min(...cv), chi = Math.max(...cv);
  const lab = k === 'cityAvg' ? 'Average of my scores for places in the region' : M[k].l, fmtv = v => v == null ? 'no data' : k === 'cityAvg' ? v.toFixed(1) : M[k].f(v), vb = VBALL;
  const sel = ST.msel && byId[ST.msel];
  return `<div class="xbar"><label class="xsort">Colour regions by <select id="xmm">${RMET.map(m => `<option value="${m}" ${k === m ? 'selected' : ''}>${esc(m === 'cityAvg' ? 'Average score of its places' : M[m].l)}</option>`).join('')}</select></label>
   <label class="xsort"><input type="checkbox" id="xmc" ${ST.mc ? 'checked' : ''}> Show cities and towns, coloured by <select id="xmcm">${MET.filter(m => !['name', 'dens', 'area', 'gdppc', 'hdi', 'unemp', 'mix'].includes(m[0])).map(m => `<option value="${m[0]}" ${ST.mcm === m[0] ? 'selected' : ''}>${esc(m[1])}</option>`).join('')}</select></label></div>
   <div class="xmapw"><svg class="xmap" viewBox="${vb.join(' ')}" role="img" aria-label="Map of Moroccan regions coloured by ${esc(lab)}">
    ${Object.entries(X.regions).map(([iso, r]) => { const v = regVal(iso, k), t = v == null || hi === lo ? null : (M[k] && M[k].low ? (hi - v) / (hi - lo) : (v - lo) / (hi - lo)); return `<path d="${r.d}" data-reg="${iso}" class="xrp${ST.msel === 'r:' + iso ? ' on' : ''}" fill="${t == null ? 'url(#xhatch)' : rampAt(t)}"><title>${esc(r.name)}: ${esc(fmtv(v))}</title></path>`; }).join('')}
    ${Object.entries(X.regions).map(([iso, r]) => `<text x="${r.cx}" y="${r.cy}" class="xrl">${esc(r.name.replace('-Sakia El Hamra', '').replace('-Oued Ed-Dahab', '').replace('Tangier-Tetouan-Al Hoceima', 'Tangier-Tétouan').replace('Béni Mellal-Khénifra', 'Béni Mellal'))}</text>`).join('')}
    ${ST.mc ? cities.sort((a, b) => (b.pop || 0) - (a.pop || 0)).map(o => { const v = cm.g(o), t = chi === clo ? .5 : (cm.low ? (chi - v) / (chi - clo) : (v - clo) / (chi - clo)), r = 2.2 + Math.sqrt((o.pop || 8000) / 3.2e6) * 9; return `<circle cx="${o.x}" cy="${o.y}" r="${r.toFixed(1)}" class="xcd${ST.msel === o.id ? ' on' : ''}" data-id="${esc(o.id)}" fill="${scol(2 + t * 7)}"><title>${esc(o.name)}: ${esc(cm.f(v))}</title></circle>`; }).join('') : ''}
   </svg><div class="xleg"><b>${esc(lab)}</b><div class="xgrad" style="background:linear-gradient(90deg,${(M[k] && M[k].low ? [...RAMP].reverse() : RAMP).join(',')})"></div><div class="xgl"><span>${esc(fmtv(M[k] && M[k].low ? hi : lo))}</span><span>${esc(fmtv(M[k] && M[k].low ? lo : hi))}</span></div>${M[k] && M[k].low ? '<small>Lighter = better (lower)</small>' : '<small>Lighter = higher</small>'}<small><svg width="12" height="12"><rect width="12" height="12" fill="url(#xhatch)"/></svg> no data</small>
    ${ST.mc ? `<b style="margin-top:6px">Dots: ${esc(cm.l)}</b><div class="xgrad" style="background:linear-gradient(90deg,${scol(2)},${scol(4)},${scol(5.5)},${scol(7)},${scol(9)})"></div><div class="xgl"><span>${esc(cm.f(cm.low ? chi : clo))}</span><span>${esc(cm.f(cm.low ? clo : chi))}</span></div><small>Dot size = population</small>` : ''}</div></div>
   <p class="src">Tap a region or a dot for its details. Laâyoune-Sakia El Hamra and Dakhla-Oued Ed-Dahab lie in the disputed Western Sahara (UN non-self-governing territory).</p>
   <div id="xmsel">${sel ? `<div class="xlist">${card(sel, [sel], 0, true)}</div>` : ''}</div>
   <h3 class="h3s">Regions ranked</h3><div class="tblwrap"><table class="tbl"><thead><tr><th>#</th><th>Region</th><th class="num">${esc(k === 'cityAvg' ? 'Avg score' : M[k].l.replace(/ \(.*/, ''))}</th></tr></thead><tbody>${Object.keys(X.regions).map(iso => [iso, regVal(iso, k)]).sort((a, b) => (b[1] ?? -1e9) - (a[1] ?? -1e9)).map(([iso, v], i) => `<tr data-reg="${iso}" style="cursor:pointer"><td>${v == null ? '—' : i + 1}</td><td>${esc(X.regions[iso].name)}</td><td class="num">${esc(fmtv(v))}</td></tr>`).join('')}</tbody></table></div>`; }
// ---------- reading list
const RCACHE = LS.get('mtm:wthumb', {});
function readHTML() { const I = RL.items, st = id => READ[id] || 'unread', cnt = s => I.filter(x => st(x.t) === s).length, secs = [...new Set(I.map(x => x.sec))];
  const vis = I.filter(x => (ST.rf === 'all' || (ST.rf === 'sug' ? x.sug : st(x.t) === ST.rf)) && (ST.rsec === 'all' || x.sec === ST.rsec));
  const done = cnt('read'), sk = cnt('skip');
  return `<div class="xbar"><div class="rprog"><div><b>${done}</b> read · <b>${sk}</b> skipped · <b>${I.length - done - sk}</b> to go</div><i><b style="width:${done / I.length * 100}%"></b><em style="width:${sk / I.length * 100}%"></em></i></div>
   <div class="fchips">${[['all', 'All ' + I.length], ['unread', 'To read'], ['read', 'Read'], ['skip', 'Skipped'], ['sug', 'My suggestions ' + I.filter(x => x.sug).length]].map(([k, l]) => `<button data-rf="${k}" aria-pressed="${ST.rf === k}">${esc(l)}</button>`).join('')}</div>
   <div class="fchips small">${['all', ...secs].map(s => `<button data-rs="${esc(s)}" aria-pressed="${ST.rsec === s}">${esc(s === 'all' ? 'All sections' : s)}</button>`).join('')}</div>
   <p class="src">${esc(RL.note)} Ticks are saved on this device.</p></div>
   <div class="rlist">${vis.map((x, i) => { const s = st(x.t), first = i === 0 || vis[i - 1].sec !== x.sec; return `${first ? `<h3 class="h3s">${esc(x.sec)}</h3>` : ''}<div class="ritem ${s}" data-rt="${esc(x.t)}"><div class="rn">${x.n}</div><a class="rth" href="${esc(x.u)}" target="_blank" rel="noopener" aria-label="Open ${esc(x.t)} on Wikipedia">${RCACHE[x.t] ? `<img src="${esc(RCACHE[x.t])}" alt="" loading="lazy">` : `<span>${esc(x.t[0])}</span>`}</a>
    <div class="rb"><a href="${esc(x.u)}" target="_blank" rel="noopener" class="rt">${esc(x.t)}</a>${x.sug ? ' <span class="pill sug">My suggestion</span>' : ''}<p>${esc(x.d)}</p></div>
    <div class="rst" role="group" aria-label="Status">${[['unread', '○', 'To read'], ['read', '✓', 'Read'], ['skip', '⤼', 'Skipped']].map(([k, ic, l]) => `<button data-rs2="${k}" aria-pressed="${s === k}" title="${l}" aria-label="${l}">${ic}</button>`).join('')}</div></div>`; }).join('')}</div>`; }
let thumbQ = [], thumbBusy = false, thumbFail = 0;
function wantThumbs(root) { if (/claude|claudeusercontent/.test(location.hostname)) return; root.querySelectorAll('.ritem').forEach(el => { const t = el.dataset.rt; if (RCACHE[t] !== undefined || thumbQ.some(q => q[0] === t)) return; thumbQ.push([t, el]); }); pump(); }
function pump() { if (thumbBusy || !thumbQ.length || thumbFail > 3) return; thumbBusy = true; const [t, el] = thumbQ.shift();
  fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(t.replace(/ /g, '_'))).then(r => { if (r.ok) thumbFail = 0; else if (r.status !== 404) thumbFail++; return r.ok ? r.json() : (r.status === 404 ? {} : null); }).then(j => { if (j === null) return; const u = j && j.thumbnail ? j.thumbnail.source : ''; RCACHE[t] = u; LS.set('mtm:wthumb', RCACHE); if (u) document.querySelectorAll(`.ritem[data-rt="${CSS.escape(t)}"] .rth`).forEach(a => a.innerHTML = `<img src="${esc(u)}" alt="" loading="lazy">`); }).catch(() => { thumbFail++; }).finally(() => { thumbBusy = false; setTimeout(pump, 150); }); }
// ---------- country
function countryHTML() { const E = A().ECON; if (!E) return '<p class="src">Loading…</p>'; return `<div class="card">${E.country.rows.map(r => `<div class="row"><span>${esc(r[0])}</span><span style="text-align:left;max-width:64%">${esc(r[1])}<br><small style="color:var(--sub2)">${esc(r[2])}</small></span></div>`).join('')}</div><p class="src">${esc(E.asof)}. ${esc(E.regionsNote)}</p>`; }
// ---------- shell
const SEGS = [['places', 'Places'], ['map', 'Map view'], ['read', 'Reading list'], ['country', 'Country']];
function build() { const el = $('explore'); if (!el) return;
  el.innerHTML = `${defs()}<header class="xhd"><div><h1>Background</h1><p class="lede">Regions, cities, towns, villages and landscapes: numbers, my scores, history, comparisons with places you know, and a bit of teasing.</p></div>
   <div class="seg2" role="tablist">${SEGS.map(([k, l]) => `<button role="tab" data-seg="${k}" aria-selected="${ST.seg === k}">${l}</button>`).join('')}</div></header>
   ${SEGS.map(([k]) => `<section class="xpane" id="xp-${k}" ${ST.seg === k ? '' : 'hidden'}></section>`).join('')}`;
  el.querySelectorAll('[data-seg]').forEach(b => b.onclick = () => { ST.seg = b.dataset.seg; save(); el.querySelectorAll('[data-seg]').forEach(x => x.setAttribute('aria-selected', x.dataset.seg === ST.seg)); SEGS.forEach(([k]) => $('xp-' + k).hidden = k !== ST.seg); paint(ST.seg, true); });
  built = true; SEGS.forEach(([k]) => paint(k)); }
const painted = {};
function paint(k, ifNeeded) { if (ifNeeded && painted[k]) return; const p = $('xp-' + k); if (!p) return; const y = p.scrollTop; painted[k] = 1;
  p.innerHTML = k === 'places' ? placesHTML() : k === 'map' ? mapHTML() : k === 'read' ? readHTML() : countryHTML(); p.scrollTop = y; wire(k, p); }
function rerender(k) { painted[k] = 0; paint(k); }
function toggleOpen(id, p) { const i = ST.open.indexOf(id); if (i >= 0) ST.open.splice(i, 1); else ST.open.push(id); if (ST.open.length > 30) ST.open.shift(); save();
  const art = p.querySelector(`.xc[data-id="${CSS.escape(id)}"]`); if (!art) return rerender(ST.seg); const L = visible(), idx = L.findIndex(o => o.id === id); const tmp = document.createElement('div'); tmp.innerHTML = card(byId[id], L, Math.max(0, idx)); const nu = tmp.firstElementChild; art.replaceWith(nu); wireCard(nu, p); }
function wireCard(a, p) { const h = a.querySelector('.xh'); if (h) { h.onclick = () => toggleOpen(a.dataset.id, p); h.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleOpen(a.dataset.id, p); } }; } a.querySelectorAll('[data-show]').forEach(b => b.onclick = e => { e.stopPropagation(); showOnMap(byId[b.dataset.show]); }); }
function wire(k, p) {
  if (k === 'places') { const q = p.querySelector('#xq'); let t; q.oninput = () => { clearTimeout(t); t = setTimeout(() => { ST.q = q.value; save(); const pos = q.selectionStart; rerender('places'); const q2 = $('xq'); q2.focus(); q2.setSelectionRange(pos, pos); }, 180); };
    p.querySelectorAll('[data-ty]').forEach(b => b.onclick = () => { const v = b.dataset.ty, i = ST.types.indexOf(v); i >= 0 ? ST.types.splice(i, 1) : ST.types.push(v); save(); rerender('places'); });
    p.querySelectorAll('[data-rg]').forEach(b => b.onclick = () => { const v = b.dataset.rg, i = ST.regs.indexOf(v); i >= 0 ? ST.regs.splice(i, 1) : ST.regs.push(v); save(); rerender('places'); });
    p.querySelectorAll('[data-mx]').forEach(b => b.onclick = () => { const v = b.dataset.mx, i = ST.mix.indexOf(v); i >= 0 ? ST.mix.splice(i, 1) : ST.mix.push(v); save(); rerender('places'); });
    p.querySelector('#xsort').onchange = e => { ST.sort = e.target.value; ST.dir = ST.sort === 'name' ? 1 : (M[ST.sort] && M[ST.sort].low ? 1 : -1); save(); rerender('places'); };
    p.querySelector('#xdir').onclick = () => { ST.dir = -ST.dir; save(); rerender('places'); };
    const fd = p.querySelector('#xfd'); fd.ontoggle = () => { };
    p.querySelector('#xfadd').onclick = () => { ST.f.push({ k: 'safety', op: '>=', v: 65 }); save(); rerender('places'); };
    const clr = p.querySelector('#xfclr'); if (clr) clr.onclick = () => { ST.f = []; ST.regs = []; ST.types = []; ST.q = ''; save(); rerender('places'); };
    p.querySelectorAll('[data-fk]').forEach(s => s.onchange = () => { ST.f[+s.dataset.fk].k = s.value; save(); rerender('places'); });
    p.querySelectorAll('[data-fo]').forEach(s => s.onchange = () => { ST.f[+s.dataset.fo].op = s.value.replace('&gt;', '>').replace('&lt;', '<'); save(); rerender('places'); });
    p.querySelectorAll('[data-fv]').forEach(s => s.onchange = () => { ST.f[+s.dataset.fv].v = s.value; save(); rerender('places'); });
    p.querySelectorAll('[data-fx]').forEach(s => s.onclick = () => { ST.f.splice(+s.dataset.fx, 1); save(); rerender('places'); });
    p.querySelectorAll('.xc').forEach(a => wireCard(a, p)); }
  if (k === 'map') { p.querySelector('#xmm').onchange = e => { ST.mm = e.target.value; save(); rerender('map'); }; p.querySelector('#xmcm').onchange = e => { ST.mcm = e.target.value; save(); rerender('map'); };
    p.querySelector('#xmc').onchange = e => { ST.mc = e.target.checked ? 1 : 0; save(); rerender('map'); };
    p.querySelectorAll('[data-reg]').forEach(r => r.onclick = () => { ST.msel = 'r:' + r.dataset.reg; save(); rerender('map'); setTimeout(() => { const s = $('xmsel'); s && s.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 30); });
    p.querySelectorAll('circle[data-id]').forEach(c => c.onclick = e => { e.stopPropagation(); ST.msel = c.dataset.id; save(); rerender('map'); setTimeout(() => { const s = $('xmsel'); s && s.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 30); });
    p.querySelectorAll('#xmsel .xc').forEach(a => { a.querySelectorAll('[data-show]').forEach(b => b.onclick = () => showOnMap(byId[b.dataset.show])); const h = a.querySelector('.xh'); if (h) h.onclick = () => { ST.seg = 'places'; ST.q = byId[a.dataset.id].name; if (!ST.open.includes(a.dataset.id)) ST.open.push(a.dataset.id); save(); build(); }; }); }
  if (k === 'read') { p.querySelectorAll('[data-rf]').forEach(b => b.onclick = () => { ST.rf = b.dataset.rf; save(); rerender('read'); }); p.querySelectorAll('[data-rs]').forEach(b => b.onclick = () => { ST.rsec = b.dataset.rs; save(); rerender('read'); });
    p.querySelectorAll('.ritem').forEach(el => el.querySelectorAll('[data-rs2]').forEach(b => b.onclick = () => { const t = el.dataset.rt, v = b.dataset.rs2; if (v === 'unread') delete READ[t]; else READ[t] = v; saveRead(); rerender('read'); }));
    wantThumbs(p); } }
// ---------- show on map (keeps this tab exactly as it is; Back on the map card returns here)
function showOnMap(o) { const a = A(); if (!a || !a.D) return;
  if (o.type === 'region') { const r = a.P2.regions && a.P2.regions.find(r => r.iso === o.reg); if (r) { a.openSel({ t: 'g', o: r }); a.fitReg(r); } else { a.showPage('map'); a.flyTo(o.x, o.y, 2.2); } return; }
  if (o.id.startsWith('c:')) { const c = a.D.cities.find(c => c.name === o.name); if (c) { a.openSel({ t: 'c', o: c }); a.flyTo(c.x, c.y, o.type === 'city' ? 7 : 9); return; } }
  if (o.type === 'area') { const p = o.photo && a.D.pois.find(p => 'p:' + p.name === o.photo); const k = Math.max(3, Math.min(10, 70 / (o.r || 10))); if (p) { a.openSel({ t: 'p', o: p }); a.flyTo(o.x, o.y, k); return; } a.showPage('map'); a.flyTo(o.x, o.y, k); } }
// ---------- page hook
let ready = null;
function show() { document.body.classList.add('xpon'); if (built) return; const el = $('explore'); if (el) el.innerHTML = '<p class="src" style="padding:24px">Loading Background…</p>'; ready = ready || load(); ready.then(() => { build(); }).catch(e => { if (el) el.innerHTML = `<p class="src" style="padding:24px">Could not load Explore data (${esc(e.message)}).</p>`; }); }
function hide() { document.body.classList.remove('xpon'); }
addEventListener('econ-ready', () => { if (built) rerender('country'); });
window.EXPLORE = { show, hide, get built() { return built; } };
})();
