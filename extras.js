// v13: winter road risk, December temperature overlay, self-booked activities (map pins, cards, list)
(() => {
const A = () => window.APP, $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
window.SVEXTRA = { camel: ['#ffb340', '🐪'], quad: ['#ff6b3d', '🏍️'], '4x4': ['#ff9f0a', '🚙'], balloon: ['#ff375f', '🎈'], hike: ['#30d158', '🥾'], water: ['#40c8e0', '💧'], snow: ['#64d2ff', '⛷️'], guide: ['#bf5af2', '🧭'] };
const KIND = [['camel', 'Camel'], ['quad', 'Quad / ATV'], ['4x4', '4x4'], ['balloon', 'Balloon'], ['hike', 'Hikes'], ['water', 'Waterfalls'], ['snow', 'Snow'], ['guide', 'Local guides']];
const RISK = { often: ['#ff453a', 'Closes often after snow', 'Closed several times last winter; can stay shut for up to 2 days'], sometimes: ['#ff9f0a', 'Can close for hours to a day', 'Cleared quickly; short closures or chains needed'], seasonal: ['#bf5af2', 'High pass, often shut for days', 'Remote high road; assume closed after any snowfall'] };
const TK = [['hi', 'Daytime high'], ['lo', 'Night low'], ['av', 'Average']];
const SAFE = ['', 'Low risk', 'Some care', 'Higher risk'];
const ST = (() => { try { return Object.assign({ win: 1, temp: '', act: 0, ak: 'all', route: 'all', open: [] }, JSON.parse(localStorage.getItem('mtm:ex') || '{}')); } catch (e) { return { win: 1, temp: '', act: 0, ak: 'all', route: 'all', open: [] }; } })();
const save = () => { try { localStorage.setItem('mtm:ex', JSON.stringify(ST)); } catch (e) { } };
let D = null, loading = null; const IMG = {};
function load() { if (D) return Promise.resolve(D); if (loading) return loading; loading = fetch('extras.json').then(r => r.json()).then(j => { D = j; return j; }); return loading; }
const gm = (q) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const gmll = (la, lo) => `https://www.google.com/maps/search/?api=1&query=${la},${lo}`;
const tempCol = v => { const S = D.temps.stops; let a = S[0], b = S[S.length - 1]; for (let i = 0; i < S.length - 1; i++) if (v >= S[i][0] && v <= S[i + 1][0]) { a = S[i]; b = S[i + 1]; break; } if (v < S[0][0]) b = a; const t = b[0] === a[0] ? 0 : (v - a[0]) / (b[0] - a[0]); return `rgb(${a[1].map((c, i) => Math.round(c + (b[1][i] - c) * t)).join(',')})`; };
const C$ = a => a[0] === a[1] ? `C$${a[0]}` : `C$${a[0]}–${a[1]}`;
const MAD = a => a[0] === a[1] ? `MAD ${a[0].toLocaleString()}` : `MAD ${a[0].toLocaleString()}–${a[1].toLocaleString()}`;
const onPages = () => { const p = A() && A().page; return p === 'map' || p === 'tours'; };
const diyOpen = () => A() && A().page === 'tours' && window.ITIN && ITIN.tab === 'diy';
// ---------- 2D base raster
function base(ctx, sat) { if (!ST.temp || !onPages()) return; const im = IMG[ST.temp]; if (!im) { loadImg(ST.temp); return; } ctx.globalAlpha = sat ? .64 : .74; ctx.drawImage(im, 0, 0, 1000, 1150); ctx.globalAlpha = 1; }
function loadImg(k) { if (IMG[k] || IMG['_' + k]) return; IMG['_' + k] = 1; const im = new Image(); im.onload = () => { IMG[k] = im; A() && A().req(); }; im.src = 'temp_' + k + '.png'; }
// ---------- overlays
function draw() { const a = A(); if (!a || !a.overlays) return; const ov = a.overlays; if (!D) { load().then(draw); return; }
  delete ov.exw; delete ov.ext; delete ov.exa;
  if (onPages()) {
    if (ST.win) { const L = []; for (const r of D.winter) for (const g of r.segs) L.push({ geo: g, c: RISK[r.risk][0], w: 5, alpha: .95, glow: true, dash: r.risk === 'seasonal' ? [6, 4] : null });
      for (const rk of Object.keys(RISK)) { const rs = D.winter.filter(r => r.risk === rk); if (rs.length) L.push({ pts: rs.map(r => r.lab), lab: rs.map(() => '❄'), names: rs.map(r => `${r.ref} · ${r.name.split(':')[0].replace(/ → .*/, '')}`), c: RISK[rk][0], ink: '#fff', r: 8, nameK: 2.6, namePr: 5, nameCol: '#ffd9d6', kind: 'Winter road risk', pick: i => card({ road: rs[i] }) }); }
      ov.exw = L; }
    if (ST.temp) { const k = ST.temp, MAJ = ['Tangier', 'Rabat', 'Casablanca', 'Fès', 'Ifrane', 'Midelt', 'Marrakech', 'Ouarzazate', 'Merzouga', 'Agadir', 'Oujda', 'Zagora', "Tizi n'Tichka"];
      ov.ext = [MAJ, null].map(set => { const cs = D.temps.cities.filter(c => set ? set.includes(c.n) : !MAJ.includes(c.n)); return { pts: cs.map(c => [c.x, c.y]), lab: cs.map(c => Math.round(c[k]) + '°'), names: cs.map(c => `${c.n} ${Math.round(c.hi)}° / ${Math.round(c.lo)}°`), c: '#fff', ink: '#111', r: 11, minK: set ? null : 3, nameK: set ? 4 : 5, namePr: 6, kind: 'December temperature', pick: i => card({ city: cs[i] }) }; }); }
    if (ST.act || diyOpen()) { const L = []; for (const [k] of KIND) { const as = D.acts.filter(x => x.k === k && (ST.ak === 'all' || ST.ak === k)); if (!as.length) continue; L.push({ pts: as.map(x => x.xy || (x.xy = a.proj ? a.proj(x.lon, x.lat) : null)), ico: k, names: as.map(x => x.name.replace(/ \(.*\)/, '')), c: window.SVEXTRA[k][0], r: 11, nameK: 4.5, namePr: 7, kind: 'Self-booked activity', pick: i => card({ act: as[i] }) }); } ov.exa = L; }
  }
  a.req(); }
// ---------- card
function closeCard() { const c = $('excard'); if (c) c.classList.remove('on'); }
function actBody(x, full) { return `<div class="exgrid">
   <div><small>Cost per person</small><b>${MAD(x.mad)}</b><i>${C$(x.cad)} · ${esc(x.unit)}</i></div>
   <div><small>Duration</small><b>${esc(x.dur)}</b></div>
   <div class="w"><small>Timing in December</small><span>${esc(x.times)}</span></div>
   <div class="w"><small>How to book</small><span>${esc(x.book)}</span></div>
   <div><small>Book ahead?</small><span>${esc(x.adv)}</span></div>
   <div><small>Online</small><span>${esc(x.web)}</span></div>
   <div><small>English</small><span>${esc(x.eng)}</span></div>
   <div><small>Safety</small><span><b class="exs s${x.safe}">${SAFE[x.safe]}</b> ${esc(x.safety)}</span></div>
   <div class="w"><small>Getting there yourself</small><span>${esc(x.access)}</span></div>
   <div class="w"><small>December conditions</small><span>${esc(x.dec)}</span></div></div>
   <p class="src" style="margin:6px 0 0">${x.conf === 'listed' ? 'Prices from booking-site listings: ' : 'My estimate, not a quote: '}${esc(x.src)}.</p>
   <div class="svb"><button data-exshow="${x.id}">Show on map</button><a class="svbtn" target="_blank" rel="noopener" href="${gmll(x.lat, x.lon)}">Google Maps</a><a class="svbtn" target="_blank" rel="noopener" href="${gm(x.name.replace(/\(.*\)/, '') + ' ' + x.place + ' Morocco booking')}">Search reviews</a></div>`; }
function roadBody(r) { const R = RISK[r.risk]; return `<p style="margin:4px 0"><b class="exr" style="background:${R[0]}">${R[1]}</b></p><p>${esc(r.note)}</p><p class="src">Highest point on this stretch about ${r.maxel.toLocaleString()} m. Marked where the road is above about ${r.thr.toLocaleString()} m. Sources: ${esc(r.src)}.</p>
   <p class="src">Live status: the Ministry of Equipment publishes a daily road bulletin (bulletin de viabilité routière); Moroccan news sites repost it, and the road-safety agency (NARSA) posts alerts. Search "routes coupées" plus the road number the night before.</p>
   <div class="svb"><a class="svbtn" target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent('routes coupées ' + r.ref + ' ' + r.name.split(':')[0])}">Search today's status</a></div>`; }
function card(o) { let c = $('excard'); if (!c) { c = document.createElement('div'); c.id = 'excard'; document.body.appendChild(c); }
  let h = '';
  if (o.act) { const x = o.act; h = `<div class="exh"><span class="exi" style="background:${window.SVEXTRA[x.k][0]}">${x.e}</span><div><b>${esc(x.name)}</b><small>${esc(x.place)} · near ${esc(x.near)}${x.on.length ? ' · on your ' + x.on.map(i => i === 'drive' ? 'self-drive' : 'transit').join(' and ') + ' plan' : ''}</small></div></div>${actBody(x)}`; }
  else if (o.road) { const r = o.road; h = `<div class="exh"><span class="exi" style="background:${RISK[r.risk][0]}">❄</span><div><b>${esc(r.ref)} · ${esc(r.name)}</b><small>Winter road risk, late December</small></div></div>${roadBody(r)}`; }
  else if (o.city) { const t = o.city; h = `<div class="exh"><span class="exi" style="background:${tempCol(t.av)}">🌡</span><div><b>${esc(t.n)} · 15–31 December</b><small>About ${t.el.toLocaleString()} m above sea level</small></div></div><div class="exgrid"><div><small>Daytime high</small><b>${Math.round(t.hi)} °C</b><i>${Math.round(t.hi * 9 / 5 + 32)} °F</i></div><div><small>Night low</small><b>${Math.round(t.lo)} °C</b><i>${Math.round(t.lo * 9 / 5 + 32)} °F</i></div><div><small>Average</small><b>${Math.round(t.av)} °C</b></div></div><p class="src">${esc(D.temps.note)}</p>`; }
  c.innerHTML = `<button class="svx" aria-label="Close">×</button><div class="exb">${h}</div>`; c.classList.add('on'); c.querySelector('.svx').onclick = closeCard; wireShow(c); }
function wireShow(root) { root.querySelectorAll('[data-exshow]').forEach(b => b.onclick = e => { e.stopPropagation(); const x = D.acts.find(a => a.id === b.dataset.exshow); if (!x) return; const a = A(); if (a.page !== 'map' && a.page !== 'tours') a.showPage('map'); ST.act = 1; save(); draw(); const p = x.xy || a.proj(x.lon, x.lat); a.flyTo(p[0], p[1], 11); if (a.MOBILE()) a.sheetTo('peek'); setTimeout(() => card({ act: x }), 80); }); }
// ---------- Layers sheet block
function layersBlock() { const S = $('shb'); if (!S || S.querySelector('.exlay')) return; if (!D) { load().then(layersBlock); return; }
  const el = document.createElement('div'); el.className = 'exlay';
  el.innerHTML = `<b>Winter trip (late Dec)</b><div><button data-ex="win" aria-pressed="${!!ST.win}">❄️ Winter road risk <small>${D.winter.length}</small></button><button data-ex="act" aria-pressed="${!!ST.act}">🐪 Self-booked activities <small>${D.acts.length}</small></button></div>
   <div style="margin-top:6px"><span class="exlbl">🌡️ Temperature</span><button data-tk="" aria-pressed="${!ST.temp}">Off</button>${TK.map(([k, l]) => `<button data-tk="${k}" aria-pressed="${ST.temp === k}">${l}</button>`).join('')}</div>
   ${ST.win ? `<div class="exleg">${Object.values(RISK).map(r => `<span><i style="background:${r[0]}"></i>${r[1]}</span>`).join('')}</div>` : ''}
   ${ST.temp ? `<div class="exleg"><span class="exramp" style="background:linear-gradient(90deg,${D.temps.stops.map(s => `rgb(${s[1].join(',')})`).join(',')})"></span><span>${D.temps.stops[0][0]}°</span><span style="margin-left:auto">${D.temps.stops[D.temps.stops.length - 1][0]}° C</span></div>` : ''}`;
  const sv = S.querySelector('.svlay'); if (sv) sv.after(el); else S.insertBefore(el, S.firstChild);
  el.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { const k = b.dataset.ex; ST[k] = ST[k] ? 0 : 1; save(); refreshBlock(); draw(); });
  el.querySelectorAll('[data-tk]').forEach(b => b.onclick = () => { ST.temp = b.dataset.tk; if (ST.temp) loadImg(ST.temp); save(); refreshBlock(); draw(); A().req(); }); }
function refreshBlock() { const o = document.querySelector('.exlay'); if (o) o.remove(); layersBlock(); }
addEventListener('ui-change', () => layersBlock());
// ---------- DIY list (Itinerary tab → Do it yourself)
function diyHTML() { const on = x => ST.route === 'all' || x.on.includes(ST.route); const L = D.acts.filter(x => on(x) && (ST.ak === 'all' || x.k === ST.ak));
  const cnt = k => D.acts.filter(x => on(x) && x.k === k).length;
  return `<p class="lede" style="margin-top:2px">Activities you can reach on your own (rental car or bus and taxi) and book directly, without a multi-day tour. Prices are per person in MAD and C$ (6.98 MAD = C$1). Tap one for booking, timing, English, safety and access.</p>
  <div class="seg2" role="tablist" id="exroute">${[['all', 'All'], ['drive', 'Self-drive plan'], ['bus', 'Transit plan']].map(([k, l]) => `<button role="tab" data-rt="${k}" aria-selected="${ST.route === k}">${l}</button>`).join('')}</div>
  <div class="fchips" style="margin:8px 0">${[['all', 'All ' + D.acts.filter(on).length], ...KIND.filter(([k]) => cnt(k)).map(([k, l]) => [k, `${window.SVEXTRA[k][1]} ${l} ${cnt(k)}`])].map(([k, l]) => `<button data-ak="${k}" aria-pressed="${ST.ak === k}">${esc(l)}</button>`).join('')}</div>
  <div class="tblwrap"><table class="tbl"><thead><tr><th>Activity</th><th class="num">pp</th><th>Book</th></tr></thead><tbody>${L.map(x => `<tr data-exo="${x.id}" style="cursor:pointer"><td>${x.e} ${esc(x.name.replace(/ \(.*\)/, ''))}<br><small style="color:var(--sub)">${esc(x.near)} · ${esc(x.dur)}</small></td><td class="num">${C$(x.cad)}</td><td><small>${esc(x.adv.split(/[;.]/)[0])}</small></td></tr>`).join('')}</tbody></table></div>
  ${L.map(x => { const op = ST.open.includes(x.id); return `<article class="excard2 ${op ? 'open' : ''}" data-exid="${x.id}"><div class="exh" role="button" tabindex="0"><span class="exi" style="background:${window.SVEXTRA[x.k][0]}">${x.e}</span><div><b>${esc(x.name)}</b><small>${esc(x.place)} · ${MAD(x.mad)} (${C$(x.cad)}) · ${esc(x.dur)}</small></div><span class="svch">⌄</span></div>${op ? actBody(x) : ''}</article>`; }).join('')}
  <p class="src">Safety scale: Low risk / Some care / Higher risk is my judgement for a careful adult. Rental-car insurance never covers quads or off-road driving.</p>`; }
function renderDIY(el) { if (!el) return; if (!D) { el.innerHTML = '<p class="src">Loading…</p>'; load().then(() => { renderDIY(el); draw(); }); return; }
  el.innerHTML = diyHTML();
  el.querySelectorAll('[data-rt]').forEach(b => b.onclick = () => { ST.route = b.dataset.rt; save(); renderDIY(el); draw(); });
  el.querySelectorAll('[data-ak]').forEach(b => b.onclick = () => { ST.ak = b.dataset.ak; save(); renderDIY(el); draw(); });
  el.querySelectorAll('[data-exo]').forEach(r => r.onclick = () => { const id = r.dataset.exo; if (!ST.open.includes(id)) ST.open.push(id); save(); renderDIY(el); const q = el.querySelector(`[data-exid="${id}"]`); q && q.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  el.querySelectorAll('.excard2 .exh').forEach(h => { const id = h.closest('.excard2').dataset.exid; h.onclick = () => { const i = ST.open.indexOf(id); if (i >= 0) ST.open.splice(i, 1); else ST.open.push(id); save(); const y = el.closest('#pbody') ? el.closest('#pbody').scrollTop : 0; renderDIY(el); if (el.closest('#pbody')) el.closest('#pbody').scrollTop = y; }; });
  wireShow(el); }
// ---------- helpers for itinerary days
const roadById = id => D && D.winter.find(r => r.id === id);
function nearActs(ll, km = 60) { if (!D || !ll) return []; const [lo, la] = ll; return D.acts.filter(x => Math.hypot((x.lon - lo) * 111 * Math.cos(la * Math.PI / 180), (x.lat - la) * 111) < km); }
function dayExtras(d, stop) { if (!D) return ''; let h = '';
  if (d.wr && d.wr.length) h += `<div class="exday w">❄️ <span><b>Winter road risk on this leg:</b> ${d.wr.map(id => { const r = roadById(id); return r ? `<button class="exlink" data-exroad="${id}" style="color:${RISK[r.risk][0]}">${esc(r.ref)} ${esc(r.name.split(':')[0])}</button>` : ''; }).join(', ')}. Check the road bulletin the night before.</span></div>`;
  if (d.tmp) h += `<div class="exday">🌡️ <span>${esc((stop && stop.name || d.base || '').replace(' village', ''))}: about <b>${d.tmp[0]}°</b> by day, <b>${d.tmp[1]}°</b> at night (°C, late-December average).</span></div>`;
  const na = stop ? nearActs(stop.ll, d.camp ? 40 : 35) : []; if (na.length) h += `<div class="exday">🧭 <span><b>Book it yourself nearby:</b> ${na.map(x => `<button class="exlink" data-exact="${x.id}">${x.e} ${esc(x.name.replace(/ \(.*\)/, ''))}</button>`).join(' · ')}</span></div>`;
  return h; }
function wireDay(root) { root.querySelectorAll('[data-exroad]').forEach(b => b.onclick = e => { e.stopPropagation(); const r = roadById(b.dataset.exroad); if (!r) return; ST.win = 1; save(); draw(); A().flyTo(r.lab[0], r.lab[1], 6); if (A().MOBILE()) A().sheetTo('peek'); card({ road: r }); });
  root.querySelectorAll('[data-exact]').forEach(b => b.onclick = e => { e.stopPropagation(); const x = D.acts.find(a => a.id === b.dataset.exact); if (x) card({ act: x }); }); }
// ---------- Logistics block
function logiBlock() { if (!D) return '<p class="src">Loading…</p>'; return `<h3 class="h3s">❄️ Winter roads (late December)</h3><p class="src" style="margin:0 0 6px">Paved highways and regional roads only. Coloured on the map when "Winter road risk" is on in Layers.</p>
  ${D.winter.map(r => `<details class="cs"><summary><b style="color:${RISK[r.risk][0]}">●</b> ${esc(r.ref)} · ${esc(r.name)} <small style="color:var(--sub)">${RISK[r.risk][1]}</small></summary><div style="font-size:12.5px;line-height:1.5;padding:4px 2px">${roadBody(r)}</div></details>`).join('')}
  <h3 class="h3s">🌡️ Late-December temperatures</h3><div class="tblwrap"><table class="tbl"><thead><tr><th>Place</th><th class="num">High</th><th class="num">Low</th><th class="num">m</th></tr></thead><tbody>${D.temps.cities.slice().sort((a, b) => b.av - a.av).map(c => `<tr><td>${esc(c.n)}</td><td class="num" style="color:${tempCol(c.hi)}">${Math.round(c.hi)}°</td><td class="num" style="color:${tempCol(c.lo)}">${Math.round(c.lo)}°</td><td class="num">${c.el.toLocaleString()}</td></tr>`).join('')}</tbody></table></div><p class="src">${esc(D.temps.note)} Desert nights in the dunes run colder than the grid shows (often 0–3 °C).</p>`; }
window.EXTRA = { base, draw, load, card, closeCard, renderDIY, dayExtras, wireDay, logiBlock, ready: () => !!D, temp: () => (onPages() && ST.temp) || '', sig: () => [ST.win, ST.temp, ST.act, ST.ak, ST.route, onPages(), diyOpen()].join() };
load().then(() => { if (ST.temp) loadImg(ST.temp); draw(); const L = $('exlogi'); if (L) L.innerHTML = logiBlock(); });
})();
