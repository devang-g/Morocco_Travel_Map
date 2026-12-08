// Saved places (your Google Maps lists: Need to go, Want to go, Browse), suggestions, and the Food section.
// Two full-screen pages (like Explore): 'saved' and 'food'. Pins are drawn on the map through the overlay system.
(() => {
const A = () => window.APP, $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = { get: (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const ST = Object.assign({ seg: 'over', list: 'all', q: '', reg: 'all', city: 'all', stype: 'all', sreg: 'all', open: [], pins: { need: 1, want: 1, browse: 1, sugg: 0, food: 0 }, fseg: 'dishes', fkind: 'all', fq: '', fopen: [] }, LS.get('mtm:sv', {}));
ST.pins = Object.assign({ need: 1, want: 1, browse: 1, sugg: 0, food: 0 }, ST.pins);
const save = () => LS.set('mtm:sv', ST);
const LISTS = [['need', 'Need to go', '💥', '#ff6b3d'], ['want', 'Want to go', 'flag', '#30d158'], ['browse', 'Browse', '🔭', '#a0a0ab']];
const LI = Object.fromEntries(LISTS.map(l => [l[0], l]));
const FLAG = '<svg class="svflag" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4M6 5h12l-2.6 4L18 13H6" fill="none" stroke="#30d158" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ico = k => k === 'want' ? FLAG : k === 'food' ? '🥣' : k === 'sugg' ? '✨' : LI[k][2];
const TYPES = [['historical', 'Historical'], ['cultural', 'Cultural'], ['contemporary', 'Contemporary'], ['natural', 'Natural'], ['other', 'Other']];
const FX = 6.979;
let D = null, X = null, loading = null, built = {};
const RN = iso => X && X.regions[iso] ? X.regions[iso].name : iso;
const gm = (name, city) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(name + ', ' + city + ', Morocco');
const gmq = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q + ', Morocco');
const cad = m => { const v = m / FX; return v < 10 ? v.toFixed(1) : String(Math.round(v)); };
const price = (a) => `MAD ${a[0]}–${a[1]} · C$${cad(a[0])}–${cad(a[1])}`;
const hav = (a, b, c, d) => { const p = Math.PI / 180, x = Math.sin((c - a) * p / 2) ** 2 + Math.cos(a * p) * Math.cos(c * p) * Math.sin((d - b) * p / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
function load() { if (loading) return loading; loading = Promise.all([fetch('saved.json').then(r => r.json()), fetch('explore.json').then(r => r.json())]).then(([d, x]) => { D = d; X = x; D.saved.forEach(o => { o.k = o.list; }); D.sugg.forEach(o => { o.k = 'sugg'; o.near = nearest(o); }); return D; }); return loading; }
function nearest(o) { let b = null, bd = 1e9; for (const s of D.saved) { const d = hav(o.lat, o.lon, s.lat, s.lon); if (d < bd) { bd = d; b = s; } } return b && bd < 60 ? { n: b.name, d: bd } : null; }

// ---------- sprites (shared with the map)
const sprites = {};
function sprite(k) { if (sprites[k]) return sprites[k]; const c = document.createElement('canvas'); c.width = c.height = 72; const g = c.getContext('2d'); const ex = (window.SVEXTRA || {})[k]; const col = ex ? ex[0] : k === 'food' ? '#4aa3ff' : k === 'sugg' ? '#ffd60a' : LI[k][3];
  g.beginPath(); g.arc(36, 36, 31, 0, 7); g.fillStyle = 'rgba(22,22,28,.94)'; g.fill(); g.lineWidth = 4.5; g.strokeStyle = col; g.stroke();
  if (k === 'want') { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#30d158'; g.lineWidth = 4.2; g.beginPath(); g.moveTo(26, 52); g.lineTo(26, 20); g.moveTo(26, 22); g.lineTo(50, 22); g.lineTo(44.5, 31); g.lineTo(50, 40); g.lineTo(26, 40); g.stroke(); }
  else { g.font = '34px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ex ? ex[1] : ico(k), 36, 39); }
  return sprites[k] = c; }
window.SVSPRITE = sprite;

// ---------- map overlay
function pinLayers() { if (!D) return []; const out = [], pins = ST.pins;
  for (const [k, name] of [['need', 'Need to go'], ['want', 'Want to go'], ['browse', 'Browse']]) { if (!pins[k]) continue; const L = D.saved.filter(o => o.list === k);
    out.push({ pts: L.map(o => [o.x, o.y]), ico: k, names: L.map(o => o.name), lab: L.map(() => ''), c: LI[k][3], r: 11, nameK: 9, namePr: 7, minK: 1.4, kind: 'Saved · ' + name, pick: i => card(L[i]) }); }
  if (pins.sugg) { const L = D.sugg; out.push({ pts: L.map(o => [o.x, o.y]), ico: 'sugg', names: L.map(o => o.name), lab: L.map(() => ''), c: '#ffd60a', r: 10, nameK: 10, namePr: 8, minK: 1.8, kind: 'Suggested', pick: i => card(L[i]) }); }
  if (pins.food) { const cs = Object.entries(foodCities()); out.push({ pts: cs.map(([c]) => D.cities[c].xy), ico: 'food', names: cs.map(([c, n]) => `${c} · ${n} food picks`), lab: cs.map(() => ''), c: '#4aa3ff', r: 11, nameK: 5, namePr: 6, minK: 1.4, kind: 'Food', pick: i => { ST.fkind = 'all'; ST.fq = cs[i][0]; ST.fseg = 'places'; save(); closeCard(); A().showPage('food'); } }); }
  return out; }
function foodCities() { const m = {}; for (const d of D.food.dishes) for (const s of d.stand) if (D.cities[s.c]) m[s.c] = (m[s.c] || 0) + 1; return m; }
function draw() { const a = A(); if (!a || !a.overlays) return; if (!D) { load().then(draw); return; } if (a.page !== 'map') { delete a.overlays.saved; a.req(); return; } const L = pinLayers(); if (L.length) a.overlays.saved = L; else delete a.overlays.saved; a.req(); }
function togglePin(k) { ST.pins[k] = ST.pins[k] ? 0 : 1; save(); draw(); }
// Layers-sheet chips
function layersChips() { const S = $('shb'); if (!S || S.querySelector('.svlay')) return; if (!D) { load().then(layersChips); return; }
  const n = k => k === 'sugg' ? D.sugg.length : k === 'food' ? Object.keys(foodCities()).length : D.saved.filter(o => o.list === k).length;
  const el = document.createElement('div'); el.className = 'svlay';
  el.innerHTML = `<b>My saved places on the map</b><div>${[...LISTS.map(l => [l[0], l[1]]), ['sugg', 'Suggested'], ['food', 'Food']].filter(([k]) => n(k) > 0).map(([k, l]) => `<button data-sk="${k}" aria-pressed="${!!ST.pins[k]}">${ico(k)} ${l} <small>${n(k)}</small></button>`).join('')}</div>`;
  S.insertBefore(el, S.firstChild); el.querySelectorAll('[data-sk]').forEach(b => b.onclick = () => { togglePin(b.dataset.sk); b.setAttribute('aria-pressed', !!ST.pins[b.dataset.sk]); }); }
addEventListener('ui-change', () => layersChips());
// ---------- map card
let cardO = null;
function closeCard() { const c = $('svcard'); if (c) c.classList.remove('on'); cardO = null; }
function card(o) { cardO = o; let c = $('svcard'); if (!c) { c = document.createElement('div'); c.id = 'svcard'; document.body.appendChild(c); }
  c.innerHTML = `<button class="svx" aria-label="Close">×</button>${o.ph ? `<img src="${esc(o.ph.f)}" alt="">` : `<div class="svnoimg">${ico(o.k)}</div>`}<div class="svct"><b>${esc(o.name)}</b><small>${ico(o.k)} ${o.k === 'sugg' ? 'Suggested · ' + (TYPES.find(t => t[0] === o.type) || [0, ''])[1] : LI[o.k][1]} · ${esc(o.city)}</small><p>${esc(o.desc)}</p><div class="svb"><a class="svbtn" target="_blank" rel="noopener" href="${gm(o.name, o.city)}">Google Maps</a><button data-more>Details</button></div></div>`;
  c.classList.add('on'); c.querySelector('.svx').onclick = closeCard; c.querySelector('[data-more]').onclick = () => { closeCard(); if (o.k === 'sugg') ST.seg = 'sugg'; else { ST.seg = 'list'; ST.list = 'all'; ST.q = o.name; ST.reg = 'all'; ST.city = 'all'; } if (!ST.open.includes(o.id)) ST.open.push(o.id); save(); A().showPage('saved'); }; }
function showOnMap(o) { const a = A(); ST.pins[o.k] = 1; save(); closeCard(); a.showPage('map'); draw(); setTimeout(() => { a.flyTo(o.x, o.y, 10); card(o); }, 60); }

// ---------- shared UI bits
const seg = (arr, cur, attr) => `<div class="seg2" role="tablist">${arr.map(([k, l]) => `<button role="tab" ${attr}="${k}" aria-selected="${cur === k}">${l}</button>`).join('')}</div>`;
const credit = p => p ? `<small class="svcr">Photo: ${esc(p.by)} · <a href="${esc(p.src)}" target="_blank" rel="noopener">${esc(p.lic)}</a></small>` : '';
const bar = (n, w, b, t) => t ? `<div class="svbar" title="${n} need · ${w} want · ${b} browse"><i style="flex:${n};background:#ff6b3d"></i><i style="flex:${w};background:#30d158"></i><i style="flex:${b};background:#8e8e93"></i></div>` : '<div class="svbar"></div>';
const cnt = L => ({ t: L.length, n: L.filter(o => o.list === 'need').length, w: L.filter(o => o.list === 'want').length, b: L.filter(o => o.list === 'browse').length });
const chips = (c) => `<span class="svc n">${ico('need')} ${c.n}</span><span class="svc w">${FLAG} ${c.w}</span><span class="svc b">🔭 ${c.b}</span>`;
let VB = null;
function mapDefs() { const R = X.regions; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [iso, r] of Object.entries(R)) { if (/MA-1[12]/.test(iso)) continue; const n = r.d.match(/-?\d+(\.\d+)?/g).map(Number); for (let i = 0; i + 1 < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); } }
  VB = [x0 - 8, y0 - 8, x1 - x0 + 16, y1 - y0 + 16]; return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(R).map(([iso, r]) => `<path id="svr-${iso}" d="${r.d}"/>`).join('')}<g id="svr-all">${Object.keys(R).filter(i => !/MA-1[12]/.test(i)).map(iso => `<use href="#svr-${iso}"/>`).join('')}</g></defs></svg>`; }
function miniMap(iso, pts, big) { const s = VB[2] / 80; const ord={browse:0,want:1,need:2}; const dots = pts.slice().sort((a,b)=>(ord[a.list]??3)-(ord[b.list]??3)).map(o => `<circle cx="${o.x}" cy="${o.y}" r="${(big ? 2.1 : 2.8) * s * (big ? 1 : .8)}" fill="${LI[o.list] ? LI[o.list][3] : '#ffd60a'}" stroke="#000" stroke-width="${.4 * s}"/>`).join('');
  return `<svg class="svmini${big ? ' big' : ''}" viewBox="${VB.join(' ')}" aria-hidden="true"><use href="#svr-all" class="svall"/>${iso ? `<use href="#svr-${iso}" class="svhl"/>` : ''}${dots}</svg>`; }

// ---------- Saved: overview
function overHTML() { const c = cnt(D.saved), byReg = {}, byCity = {};
  D.saved.forEach(o => { (byReg[o.reg] = byReg[o.reg] || []).push(o); (byCity[o.city] = byCity[o.city] || []).push(o); });
  const regs = Object.keys(X.regions).filter(i => byReg[i]).sort((a, b) => byReg[b].length - byReg[a].length);
  const cities = Object.keys(byCity).sort((a, b) => byCity[b].length - byCity[a].length || a.localeCompare(b));
  return `<div class="svtop"><div class="svhero"><div class="svbig"><b>${c.t}</b><span>places saved in Morocco</span></div><div class="svsplit"><div class="svsp n"><b>${c.n}</b><span>${ico('need')} Need to go</span></div><div class="svsp w"><b>${c.w}</b><span>${FLAG} Want to go</span></div><div class="svsp b"><b>${c.b}</b><span>🔭 Browse</span></div></div>${bar(c.n, c.w, c.b, c.t)}</div>${miniMap(null, D.saved, true)}</div>
   <h3 class="svh">By region <small>${regs.length} of ${Object.keys(X.regions).length} regions have saved places</small></h3>
   <div class="svgrid">${regs.map(iso => { const L = byReg[iso], k = cnt(L), cs = [...new Set(L.map(o => o.city))].sort((a, b) => byCity[b].length - byCity[a].length);
     return `<button class="svreg" data-reg="${iso}">${miniMap(iso, L)}<span class="svrt"><b>${esc(RN(iso))}</b><em>${k.t} saved</em><span class="svcs">${chips(k)}</span>${bar(k.n, k.w, k.b, k.t)}<small>${cs.slice(0, 4).map(c2 => esc(c2) + ' ' + byCity[c2].length).join(' · ')}${cs.length > 4 ? ' …' : ''}</small></span></button>`; }).join('')}</div>
   <h3 class="svh">By city <small>tap a row to see its places</small></h3>
   <div class="card svtb"><div class="svth"><span>City</span><span>Total</span><span>${ico('need')}</span><span>${FLAG}</span><span>🔭</span></div>${cities.map(ci => { const k = cnt(byCity[ci]); return `<button class="svrow" data-city="${esc(ci)}"><span>${esc(ci)}<small>${esc(RN(D.cities[ci].reg))}</small></span><b>${k.t}</b><span>${k.n || '·'}</span><span>${k.w || '·'}</span><span>${k.b || '·'}</span></button>`; }).join('')}</div>
   <p class="src">${esc(D.asof)}. ${D.saved.filter(o => o.approx).length} pins are approximate (Google's name was ambiguous); the Google Maps button searches by the saved name. Lists also hold places in other countries; only Morocco is shown here.</p>`; }
// ---------- Saved: my places list
function placeCard(o, sug) { const open = ST.open.includes(o.id); const tag = sug ? `<span class="svtag t-${o.type}">${(TYPES.find(t => t[0] === o.type) || [0, ''])[1]}</span>` : `<span class="svtag l-${o.list}">${ico(o.list)} ${LI[o.list][1]}</span>`;
  return `<article class="svcardx${open ? ' open' : ''}" data-id="${o.id}"><div class="svh2" role="button" tabindex="0" aria-expanded="${open}">${o.ph ? `<img src="${esc(o.ph.f)}" alt="" loading="lazy">` : `<div class="svnoimg s">${ico(o.k)}</div>`}<div class="svt"><b>${esc(o.name)}</b><small>${esc(o.city)} · ${esc(RN(o.reg))}${o.approx ? ' · approx. pin' : ''}</small>${tag}</div><span class="svch">⌄</span></div>
   ${open ? `<div class="svbody">${o.ph ? `<img class="svpic" src="${esc(o.ph.f)}" alt="${esc(o.name)}">${credit(o.ph)}` : ''}<p>${esc(o.desc)}</p>${sug && o.near ? `<p class="svnear">Near your saved <b>${esc(o.near.n)}</b> (${o.near.d < 1 ? Math.round(o.near.d * 1000) + ' m' : o.near.d.toFixed(o.near.d < 10 ? 1 : 0) + ' km'}).</p>` : ''}${o.approx ? '<p class="svwarn">Pin is approximate. Google Maps below searches by name.</p>' : ''}<div class="svb"><button data-show="${o.id}">Show on map</button><a class="svbtn" target="_blank" rel="noopener" href="${gm(o.name, o.city)}">Google Maps</a>${o.wurl ? `<a class="svbtn" target="_blank" rel="noopener" href="${esc(o.wurl)}">Wikipedia</a>` : ''}</div></div>` : ''}</article>`; }
function filt(arr, reg, city, q) { q = q.trim().toLowerCase(); return arr.filter(o => (reg === 'all' || o.reg === reg) && (city === 'all' || o.city === city) && (!q || (o.name + ' ' + o.city + ' ' + o.desc).toLowerCase().includes(q))); }
function selects(arr, reg, city, rk, ck) { const regs = [...new Set(arr.map(o => o.reg))].sort((a, b) => RN(a).localeCompare(RN(b))), cs = [...new Set(arr.filter(o => reg === 'all' || o.reg === reg).map(o => o.city))].sort();
  return `<select data-sel="${rk}"><option value="all">All regions</option>${regs.map(r => `<option value="${r}"${reg === r ? ' selected' : ''}>${esc(RN(r))}</option>`).join('')}</select><select data-sel="${ck}"><option value="all">All cities</option>${cs.map(c => `<option${city === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select>`; }
function listHTML() { let L = D.saved; const c = cnt(L); if (ST.list !== 'all') L = L.filter(o => o.list === ST.list); const F = filt(L, ST.reg, ST.city, ST.q);
  const order = { need: 0, want: 1, browse: 2 }; F.sort((a, b) => order[a.list] - order[b.list] || a.city.localeCompare(b.city) || a.name.localeCompare(b.name));
  return `<div class="svfil"><div class="svch2">${[['all', 'All ' + c.t], ['need', '💥 ' + c.n], ['want', 'Want ' + c.w], ['browse', '🔭 ' + c.b]].map(([k, l]) => `<button data-list="${k}" aria-pressed="${ST.list === k}">${k === 'want' ? FLAG + ' ' + c.w : l}</button>`).join('')}</div>
   <input type="search" placeholder="Search saved places" value="${esc(ST.q)}" data-q="q">${selects(D.saved, ST.reg, ST.city, 'reg', 'city')}</div><p class="src">${F.length} places. Sorted: Need, Want, Browse, then by city.</p>${F.map(o => placeCard(o)).join('') || '<p class="src">Nothing matches.</p>'}`; }
function suggHTML() { const typeC = t => D.sugg.filter(o => o.type === t).length; let F = filt(D.sugg.filter(o => ST.stype === 'all' || o.type === ST.stype), ST.sreg, 'all', ST.q); F.sort((a, b) => (a.near ? a.near.d : 99) - (b.near ? b.near.d : 99) || a.name.localeCompare(b.name));
  return `<p class="lede2">${D.sugg.length} places ${D.saved.length ? 'that are <b>not</b> on your lists: in your cities, close to places you saved, or notable detours.' : 'worth considering: in the main cities, or notable detours.'} They are my picks from general knowledge, so check hours and access in Google Maps before you save them.</p><div class="svfil"><div class="svch2"><button data-st="all" aria-pressed="${ST.stype === 'all'}">All ${D.sugg.length}</button>${TYPES.map(([k, l]) => `<button data-st="${k}" aria-pressed="${ST.stype === k}">${l} ${typeC(k)}</button>`).join('')}</div><input type="search" placeholder="Search suggestions" value="${esc(ST.q)}" data-q="q">${selects(D.sugg, ST.sreg, 'all', 'sreg', 'x').replace(/<select data-sel="x">.*?<\/select>/, '')}</div><p class="src">${F.length} suggestions, nearest to your saved places first. “Show on map” pins them with ✨.</p>${F.map(o => placeCard(o, true)).join('')}`; }
function wireList(p) { p.querySelectorAll('.svh2').forEach(h => { const a = h.closest('.svcardx'), tg = () => { const i = ST.open.indexOf(a.dataset.id); if (i >= 0) ST.open.splice(i, 1); else ST.open.push(a.dataset.id); if (ST.open.length > 25) ST.open.shift(); save(); const y = p.scrollTop; paint(ST.seg); p.scrollTop = y; }; h.onclick = tg; h.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tg(); } }; });
  p.querySelectorAll('[data-show]').forEach(b => b.onclick = () => showOnMap([...D.saved, ...D.sugg].find(o => o.id === b.dataset.show)));
  p.querySelectorAll('[data-list]').forEach(b => b.onclick = () => { ST.list = b.dataset.list; save(); paint('list'); });
  p.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { ST.stype = b.dataset.st; save(); paint('sugg'); });
  p.querySelectorAll('[data-q]').forEach(i => i.oninput = () => { ST.q = i.value; save(); clearTimeout(i._t); i._t = setTimeout(() => { const pos = i.selectionStart; paint(ST.seg); const n = p.querySelector('[data-q]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 220); });
  p.querySelectorAll('[data-sel]').forEach(s => s.onchange = () => { const k = s.dataset.sel; ST[k] = s.value; if (k === 'reg') ST.city = 'all'; save(); paint(ST.seg); }); }
function wireOver(p) { p.querySelectorAll('[data-reg]').forEach(b => b.onclick = () => { ST.seg = 'list'; ST.list = 'all'; ST.reg = b.dataset.reg; ST.city = 'all'; ST.q = ''; save(); syncSeg(); }); p.querySelectorAll('[data-city]').forEach(b => b.onclick = () => { ST.seg = 'list'; ST.list = 'all'; const c = b.dataset.city; ST.reg = D.cities[c].reg; ST.city = c; ST.q = ''; save(); syncSeg(); }); }
const SSEG = [['over', 'Overview'], ['list', 'My places'], ['sugg', 'Suggested']];
function paint(k) { const p = $('svp-' + k); if (!p) return; const y = p.scrollTop; p.innerHTML = k === 'over' ? overHTML() : k === 'list' ? listHTML() : suggHTML(); if (k === 'over') wireOver(p); else wireList(p); p.scrollTop = y; }
function syncSeg() { const el = $('saved'); el.querySelectorAll('[data-seg]').forEach(x => x.setAttribute('aria-selected', x.dataset.seg === ST.seg)); SSEG.forEach(([k]) => $('svp-' + k).hidden = k !== ST.seg); paint(ST.seg); $('svp-' + ST.seg).scrollTop = 0; }
function buildSaved() { const el = $('saved'); if (!el) return; el.innerHTML = `${mapDefs()}<header class="xhd"><div><h1>Saved places</h1><p class="lede">Your Google Maps lists for Morocco: ${ico('need')} Need to go, ${FLAG} Want to go, 🔭 Browse. Plus places you have not saved yet.</p></div>${seg(SSEG, ST.seg, 'data-seg')}</header>${SSEG.map(([k]) => `<section class="xpane" id="svp-${k}" ${ST.seg === k ? '' : 'hidden'}></section>`).join('')}`;
  el.querySelectorAll('[data-seg]').forEach(b => b.onclick = () => { ST.seg = b.dataset.seg; ST.q = ''; save(); syncSeg(); }); paint(ST.seg); built.saved = 1; }

// ---------- Food page
const FSEG = [['dishes', 'Dishes'], ['places', 'Standout places'], ['regions', 'By region']];
function dishCard(d) { const open = ST.fopen.includes(d.id);
  return `<article class="svcardx${open ? ' open' : ''}" data-fid="${d.id}"><div class="svh2" role="button" tabindex="0" aria-expanded="${open}">${d.ph ? `<img src="${esc(d.ph.f)}" alt="" loading="lazy">` : '<div class="svnoimg s">🥣</div>'}<div class="svt"><b>${esc(d.name)}</b><small>${esc(d.kind)} · ${esc(d.cuisine)}</small><span class="svprice">${price(d.mad)} <em>${esc(d.unit)}</em></span></div><span class="svch">⌄</span></div>
  ${open ? `<div class="svbody">${d.ph ? `<img class="svpic" src="${esc(d.ph.f)}" alt="${esc(d.name)}">${credit(d.ph)}` : ''}<p>${esc(d.desc)}</p><table class="svkv"><tr><th>Cuisine</th><td>${esc(d.cuisine)}</td></tr><tr><th>Regional</th><td>${esc(d.regional)}</td></tr><tr><th>Price</th><td>${price(d.mad)} ${esc(d.unit)}</td></tr></table>
  ${d.stand.length ? `<h4>Standout places</h4>${d.stand.map(s => `<div class="svst"><span><b>${esc(s.n)}</b><small>${esc(s.c)} · ${esc(s.note)}</small></span><a class="svbtn" target="_blank" rel="noopener" href="${gm(s.n, s.c)}">Google Maps</a></div>`).join('')}` : ''}
  <div class="svb"><a class="svbtn" target="_blank" rel="noopener" href="${gmq(d.name + ' restaurant')}">Find ${esc(d.name.split(' (')[0])} on Maps</a>${d.ph && d.ph.art ? `<a class="svbtn" target="_blank" rel="noopener" href="${esc(d.ph.art)}">Wikipedia</a>` : ''}</div></div>` : ''}</article>`; }
function foodDishes() { const kinds = [...new Set(D.food.dishes.map(d => d.kind.split(' / ')[0]))]; const q = ST.fq.trim().toLowerCase();
  const F = D.food.dishes.filter(d => (ST.fkind === 'all' || d.kind.split(' / ')[0] === ST.fkind) && (!q || (d.name + ' ' + d.kind + ' ' + d.cuisine + ' ' + d.regional + ' ' + d.stand.map(s => s.n + ' ' + s.c).join(' ')).toLowerCase().includes(q)));
  return `<p class="lede2">${D.food.dishes.length} dishes and drinks across Morocco. Prices are typical <b>per person</b> in MAD with Canadian dollars at ${FX} MAD per C$1 (the app's rate). They are my estimates for 2026 (tourist-area cafés to mid-range), not live menu prices.</p>
   <div class="svfil"><div class="svch2"><button data-fk="all" aria-pressed="${ST.fkind === 'all'}">All</button>${kinds.map(k => `<button data-fk="${esc(k)}" aria-pressed="${ST.fkind === k}">${esc(k)}</button>`).join('')}</div><input type="search" placeholder="Search dishes, cities, places" value="${esc(ST.fq)}" data-fq="1"></div>
   <p class="src">${F.length} items</p>${F.map(dishCard).join('') || '<p class="src">Nothing matches.</p>'}`; }
function foodPlaces() { const q = ST.fq.trim().toLowerCase(), rows = []; D.food.dishes.forEach(d => d.stand.forEach(s => rows.push({ ...s, dish: d.name, mad: d.mad, unit: d.unit, id: d.id }))); const by = {}; rows.filter(r => !q || (r.n + r.c + r.dish + r.note).toLowerCase().includes(q)).forEach(r => (by[r.c] = by[r.c] || []).push(r));
  const cs = Object.keys(by).sort((a, b) => by[b].length - by[a].length);
  return `<p class="lede2">Standout places from my general knowledge. I could not check them live, so look at hours and recent reviews on Google Maps first.</p><div class="svfil"><input type="search" placeholder="Search city, place or dish" value="${esc(ST.fq)}" data-fq="1"></div>${cs.map(c => `<h3 class="svh">${esc(c)} <small>${by[c].length}</small></h3><div class="card">${by[c].map(r => `<div class="svst"><span><b>${esc(r.n)}</b><small>${esc(r.dish)} · ${esc(r.note)}<br>${price(r.mad)} ${esc(r.unit)}</small></span><a class="svbtn" target="_blank" rel="noopener" href="${gm(r.n, r.c)}">Google Maps</a></div>`).join('')}</div>`).join('') || '<p class="src">Nothing matches.</p>'}`; }
function foodRegions() { return `<p class="lede2">Cuisine changes with the region. Tap a region to see its dishes.</p><div class="svgrid">${D.food.cuisines.map(c => `<button class="svreg" data-fr="${esc(c.n)}">${miniMap(c.reg, [])}<span class="svrt"><b>${esc(c.n)}</b><small style="display:block;margin-top:4px;color:var(--sub)">${esc(c.d)}</small></span></button>`).join('')}</div>`; }
function paintFood() { const p = $('fdp'); if (!p) return; const y = p.scrollTop; p.innerHTML = ST.fseg === 'dishes' ? foodDishes() : ST.fseg === 'places' ? foodPlaces() : foodRegions();
  p.querySelectorAll('[data-fid]').forEach(a => { const h = a.querySelector('.svh2'), tg = () => { const i = ST.fopen.indexOf(a.dataset.fid); if (i >= 0) ST.fopen.splice(i, 1); else ST.fopen.push(a.dataset.fid); save(); paintFood(); }; h.onclick = tg; h.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tg(); } }; });
  p.querySelectorAll('[data-fk]').forEach(b => b.onclick = () => { ST.fkind = b.dataset.fk; save(); paintFood(); });
  p.querySelectorAll('[data-fq]').forEach(i => i.oninput = () => { ST.fq = i.value; save(); clearTimeout(i._t); i._t = setTimeout(() => { const pos = i.selectionStart; paintFood(); const n = p.querySelector('[data-fq]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 220); });
  p.querySelectorAll('[data-fr]').forEach(b => b.onclick = () => { const c = D.food.cuisines.find(x => x.n === b.dataset.fr); ST.fseg = 'places'; ST.fq = ''; save(); syncFood(); });
  p.scrollTop = y; }
function syncFood() { $('food').querySelectorAll('[data-fs]').forEach(x => x.setAttribute('aria-selected', x.dataset.fs === ST.fseg)); paintFood(); $('fdp').scrollTop = 0; }
function buildFood() { const el = $('food'); if (!el) return; el.innerHTML = `${mapDefs()}<header class="xhd"><div><h1>🥣 Food &amp; cuisine</h1><p class="lede">What to eat across Morocco: the type of cuisine, regional variations, standout places, and prices in MAD and Canadian dollars.</p></div>${seg(FSEG, ST.fseg, 'data-fs')}</header><section class="xpane" id="fdp"></section>`;
  el.querySelectorAll('[data-fs]').forEach(b => b.onclick = () => { ST.fseg = b.dataset.fs; save(); syncFood(); }); paintFood(); built.food = 1; }

function show(kind) { document.body.classList.toggle('svon', kind === 'saved'); document.body.classList.toggle('fdon', kind === 'food'); closeCard(); const el = $(kind); if (!el) return; if (built[kind]) { if (kind === 'saved') paint(ST.seg); else paintFood(); return; } el.innerHTML = '<p class="src" style="padding:24px">Loading…</p>'; load().then(() => kind === 'saved' ? buildSaved() : buildFood()).catch(e => { el.innerHTML = `<p class="src" style="padding:24px">Could not load saved places (${esc(e.message)}).</p>`; }); }
function hide() { document.body.classList.remove('svon', 'fdon'); }
window.SAVED = { show, hide, draw, closeCard };
addEventListener('load', () => setTimeout(() => load().then(draw).catch(() => { }), 800));
})();
