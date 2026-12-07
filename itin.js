// Itineraries: four 16-day loops from Casablanca, each in three variants (public transit / rental car / guided tours).
// Rendered inside the Tours page (Tours → Itineraries). Draws numbered destinations and per-day activities on the map.
(() => {
const A = () => window.APP, esc = s => A().esc(s);
const ST = (() => { try { return JSON.parse(localStorage.getItem('mtm:itin') || '{}'); } catch (e) { return {}; } })();
const save = () => { try { localStorage.setItem('mtm:itin', JSON.stringify(ST)); } catch (e) { } };
ST.v = ST.v || 'transit'; if (ST.cur === undefined) ST.cur = null; if (ST.day === undefined) ST.day = null;
let DATA = null, loading = null, root = null;
const COL = { classic: '#ff9f0a', sahara: '#ff6b3d', history: '#bf5af2', nature: '#30d158' };
const VAR = [['transit', 'Public transit', 'Trains, CTM / Supratours buses and grand taxis'], ['car', 'Rental car', 'Economy manual car from day 2; you drive every leg'], ['tour', 'Guided', 'Trains and buses, local guides, and a multi-day desert tour']];
const ICON = { train: '🚆', bus: '🚌', taxi: '🚕', '4x4': '🚙', car: '🚗', tour: '🧭' };
const LEAN = [['history', 'History'], ['desert', 'Desert'], ['nature', 'Nature'], ['coast', 'Coast'], ['relax', 'Downtime']];
const hm = m => m == null ? '—' : m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}`;
const C$ = (a, b) => b == null || Math.round(a) === Math.round(b) ? `C$${Math.round(a).toLocaleString()}` : `C$${Math.round(a).toLocaleString()}–${Math.round(b).toLocaleString()}`;
const fmtDate = d => { if (!d.date) return ''; const t = new Date(d.date + 'T12:00:00'); return t.toLocaleDateString('en-CA', { weekday: 'short', day: 'numeric', month: 'short' }); };
function load() { if (DATA) return Promise.resolve(DATA); if (loading) return loading; loading = fetch('itins.json').then(r => r.json()).then(d => { DATA = d; return d; }); return loading; }
const itOf = id => DATA.items.find(i => i.id === id);
const inPkg = (it, d) => ST.v === 'tour' && it.tour.days.includes(d.d);
const isCampAct = a => /camp|camel/i.test(a.name);
function legCost(it, d) { const l = d.leg; if (!l) return [0, 0]; if (inPkg(it, d)) return [0, 0]; if (ST.v === 'car' && !/airport/i.test(l.fr + l.to)) return l.carCost; return l.tCost; }
function actCost(it, d, a) { if (inPkg(it, d) && isCampAct(a)) return [0, 0]; if (ST.v === 'tour' && a.g) return [a.cost[0] + a.g[0], a.cost[1] + a.g[1]]; return a.cost; }
function dayCost(it, d) { const out = [0, 0], add = c => { out[0] += c[0]; out[1] += c[1]; };
  add(legCost(it, d)); if (d.stay && !inPkg(it, d)) add([d.stay.lo / 2, d.stay.hi / 2]); d.acts.forEach(a => add(actCost(it, d, a))); add(inPkg(it, d) ? [d.food[0] * .6, d.food[1] * .6] : d.food);
  if (ST.v === 'tour' && it.tour.days[0] === d.d) add([it.tour.lo, it.tour.hi]); return out; }
// ---------------- map overlays
function draw() { const ov = A().overlays; if (A().page !== 'tours' || ST.tab !== 'itin' || !DATA) { delete ov.itin; A().req(); return; }
  const list = ST.cur ? [itOf(ST.cur)] : DATA.items; const layers = [];
  for (const it of list) { const c = COL[it.id] || '#ff9f0a', one = !!ST.cur;
    for (const d of it.days) { const l = d.leg; if (!l) continue; const g = ST.v === 'transit' && l.tgeo ? l.tgeo : l.geo; if (!g || g.length < 2) continue;
      const on = one && ST.day === d.d; layers.push({ geo: g, c, w: on ? 6 : one ? 4 : 3, alpha: one ? (ST.day && !on ? .45 : 1) : .8, glow: on, dash: ST.v === 'transit' && !l.tgeo && l.transit.some(t => t[0] === 'taxi') && !l.transit.some(t => t[0] === 'bus') ? [7, 5] : null }); }
    if (one) { const pts = it.stops.map(s => s.xy);
      // activities: all days visible when zoomed in; the open day always visible
      it.days.forEach(d => { if (!d.acts.length) return; const open = ST.day === d.d;
        layers.push({ pts: d.acts.map(a => a.xy), lab: d.acts.map(a => a.n), names: d.acts.map(a => a.name), c: open ? '#fff' : 'rgba(255,255,255,.86)', ink: '#111', r: open ? 9 : 7, minK: open ? null : 9, nameK: open ? 6 : 11, namePr: open ? 2 : 8, kind: `Day ${d.d} · ${d.title}`, pick: i => openDay(it, d.d, i) }); });
      layers.push({ pts, lab: it.stops.map(s => s.n), names: it.stops.map(s => s.name.replace(' village', '')), c, r: 12, nameK: 0, namePr: 1, kind: 'Destination', pick: i => { const s = it.stops[i]; openDay(it, s.days[0]); } });
    } else layers.push({ pts: it.stops.map(s => s.xy), lab: it.stops.map(s => s.n), c, r: 8, kind: it.name, pick: () => open(it.id) }); }
  ov.itin = layers; A().req(); }
function fitDay(it, d) { const pts = []; if (d.leg) { const g = ST.v === 'transit' && d.leg.tgeo ? d.leg.tgeo : d.leg.geo; for (let i = 0; i < g.length; i += Math.max(1, g.length >> 5)) pts.push(g[i]); pts.push(g[g.length - 1]); }
  d.acts.forEach(a => pts.push(a.xy)); if (!pts.length) { const s = it.stops.find(s => s.n === d.stop); if (s) pts.push(s.xy); } if (!pts.length) return;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, m = 2.2; pts.push([cx - m, cy - m], [cx + m, cy + m]); A().fitPts(pts); }
function fitAll(it) { const pts = []; (it ? [it] : DATA.items).forEach(t => t.stops.forEach(s => pts.push(s.xy))); A().fitPts(pts); }
// ---------------- UI
function seg(id, opts, cur, attr) { return `<div class="seg2" id="${id}" role="tablist">${opts.map(([k, l]) => `<button role="tab" ${attr}="${k}" aria-selected="${cur === k}">${esc(l)}</button>`).join('')}</div>`; }
function leanBars(it) { return `<div class="lean">${LEAN.map(([k, l]) => `<div><span>${l}</span><i><b style="width:${it.lean[k] * 10}%"></b></i></div>`).join('')}</div>`; }
function chain(it) { const seen = new Set(); return it.days.filter(d => d.stop && !seen.has(d.stop) && seen.add(d.stop)).map(d => { const s = it.stops[d.stop - 1]; return `<span class="ch"><b style="background:${COL[it.id]}">${s.n}</b>${esc(s.name.replace(' village', ''))} <small>${s.nights}n</small></span>`; }).join('<span class="arr">→</span>') + `<span class="arr">→</span><span class="ch"><b style="background:${COL[it.id]}">1</b>Casablanca ✈</span>`; }
function overview() { const v = ST.v;
  return `<p class="lede" style="margin-top:2px">Four 16-day loops from Casablanca${DATA.start ? ' (15–30 Dec)' : ''}. Two run clockwise, two anti-clockwise. Pick how you want to travel; costs are per person for two people sharing.</p>
  ${seg('ivar', VAR.map(x => [x[0], x[1]]), v, 'data-iv')}<p class="src" style="margin:4px 2px 10px">${esc(VAR.find(x => x[0] === v)[2])}</p>
  <div class="tblwrap"><table class="tbl itbl"><thead><tr><th>Itinerary</th><th>Way</th><th class="num">Total pp</th></tr></thead><tbody>${DATA.items.map(it => { const t = it.totals[v].total; return `<tr data-open="${it.id}" style="cursor:pointer"><td><b style="color:${COL[it.id]}">●</b> ${esc(it.name)}</td><td>${esc(it.dir)}</td><td class="num">${C$(t[0])}+</td></tr>`; }).join('')}</tbody></table></div>
  ${DATA.items.map(it => { const t = it.totals; return `<div class="mode icard" style="--c:${COL[it.id]}" data-open="${it.id}"><div class="mh"><div><div class="mt">${esc(it.name)} <span class="pill" style="background:${COL[it.id]}33;color:${COL[it.id]}">${esc(it.dir)}</span></div><div class="ms">${esc(it.theme)} · ${it.km.toLocaleString()} km</div></div><div class="mv" style="color:${COL[it.id]}">${C$(t[v].total[0])}<small>from, pp</small></div></div>
    <p style="margin:6px 0 8px;font-size:13px;line-height:1.45;color:var(--sub)">${esc(it.blurb)}</p><div class="chain">${chain(it)}</div>${leanBars(it)}
    <div class="vcomp">${VAR.map(([k, l]) => `<div class="${k === v ? 'on' : ''}"><small>${l}</small><b>${C$(t[k].total[0], t[k].total[1])}</b></div>`).join('')}</div>
    <button class="btn" data-open="${it.id}" style="margin-top:8px;width:100%">Open day by day ›</button></div>`; }).join('')}
  <p class="src">${esc(DATA.notes.costs)}</p>`; }
function legHTML(it, d) { const l = d.leg; if (!l) return ''; if (inPkg(it, d)) return `<div class="leg"><div><span>${ICON.tour}</span><span>Included in <b>${esc(it.tour.name)}</b></span></div></div>`;
  if (ST.v === 'car' && !/airport/i.test(l.fr + l.to)) return `<div class="leg"><div><span>${ICON.car}</span><span><b>${l.km} km</b> · about ${hm(l.carMin)} driving${l.day ? ' (round trip)' : ''} · fuel + tolls ≈ ${C$(l.carCost[0], l.carCost[1])} pp${l.carNote ? `<br><small>${esc(l.carNote)}</small>` : ''}</span></div></div>`;
  return `<div class="leg">${l.transit.map(t => `<div><span>${ICON[t[0]] || '•'}</span><span>${esc(t[1])} · ${hm(t[2])}${t[3] || t[4] ? ` · MAD ${t[3]}${t[4] !== t[3] ? '–' + t[4] : ''}` : ''}</span></div>`).join('')}${l.tnote ? `<small class="warnl">${esc(l.tnote)}</small>` : ''}</div>`; }
function photo(key) { const G = A().GAL; if (!key || !G) return ''; const g = G[key] || G[Object.keys(G).find(x => A().norm(x).startsWith(A().norm(key).slice(0, 10)))]; const p = g && g.ph && g.ph[0]; return p ? `<img ${A().gsrc(p.f)} alt="" loading="lazy">` : ''; }
function detail() { const it = itOf(ST.cur), v = ST.v, T = it.totals[v], c = COL[it.id];
  const rows = [['Transport between cities', T.transport], ['Rooms (half a double room)', T.stay], ['Activities and entry fees', T.acts], ['Food (estimate)', T.food], ...(v === 'tour' ? [['Desert tour package', T.package]] : []), ...(v === 'car' ? [['Car: rental, fuel, tolls, parking', T.car]] : [])];
  return `<button class="lnk back" id="iback">‹ All itineraries</button>
  <h2 style="margin:6px 0 2px;color:${c}">${esc(it.name)}</h2><p class="lede" style="margin:0 0 8px">${esc(it.dir)} · ${esc(it.theme)}</p>
  ${seg('ivar', VAR.map(x => [x[0], x[1]]), v, 'data-iv')}
  <div class="card itot"><div class="big"><small>Total per person</small><b>${C$(T.total[0], T.total[1])}</b><small>For two: ${C$(T.total[0] * 2, T.total[1] * 2)}</small></div>${rows.map(([l, r]) => `<div class="row"><span>${l}</span><span>${C$(r[0], r[1])}</span></div>`).join('')}
   <div class="vcomp" style="margin-top:8px">${VAR.map(([k, l]) => `<div class="${k === v ? 'on' : ''}" data-iv="${k}"><small>${l}</small><b>${C$(it.totals[k].total[0], it.totals[k].total[1])}</b></div>`).join('')}</div>
   <p class="src" style="margin:8px 0 0">${esc(v === 'car' ? DATA.notes.car : v === 'tour' ? DATA.notes.tour + ' Desert part: ' + it.tour.name + ' (days ' + it.tour.days.join(', ') + '). ' + it.tour.note : 'Book trains on oncf-voyages.ma or the ONCF Trafic app; CTM on ctm.ma; Supratours at the station or supratours.ma.')}</p></div>
  <h3 class="h3s">Destinations</h3><div class="chain">${chain(it)}</div>
  <h3 class="h3s">Day by day <small style="color:var(--sub);font-weight:500">(tap a day for its plan)</small></h3>
  ${it.days.map(d => { const open = ST.day === d.d, dc = dayCost(it, d); return `<div class="iday ${open ? 'on' : ''}" data-day="${d.d}" style="--c:${c}">
    <div class="dh"><div class="dn"><b>Day ${d.d}</b><small>${esc(fmtDate(d))}</small></div><div class="dt"><div>${esc(d.title)}</div><small>${d.stop ? `<b class="sn" style="background:${c}">${d.stop}</b> ${esc(it.stops[d.stop - 1].name.replace(' village', ''))}` : 'Departure'}${d.acts.length ? ` · ${d.acts.length} thing${d.acts.length > 1 ? 's' : ''} to do` : ''}</small></div><div class="dc">${C$(dc[0], dc[1])}<small>pp</small></div></div>
    ${legHTML(it, d)}
    ${open ? `<div class="iacts">${d.acts.map(a => { const ac = actCost(it, d, a); return `<div class="iact" data-act="${a.n}"><div class="ai"><b>${a.n}</b></div><div class="ab"><div class="at">${esc(a.name)}</div><div class="am">⏱ ${esc(a.dur)} · ${ac[1] ? C$(ac[0], ac[1]) + ' pp' : 'Free'}${ST.v === 'tour' && a.g ? ' (with guide)' : ''}</div><p>${esc(a.desc)}</p><div class="links"><button data-fly="${a.n}">Show on map</button><a href="https://www.google.com/maps/search/?api=1&query=${a.ll[1]},${a.ll[0]}" target="_blank" rel="noopener">Google Maps</a></div></div><div class="ap">${photo(a.photo)}</div></div>`; }).join('') || '<p class="src">Travel day.</p>'}
     ${d.stay ? `<div class="row" style="margin-top:6px"><span>Tonight</span><span>${d.stay.kind === 'camp' ? 'Desert camp (in the price above)' : `${esc(d.base.replace(' village', ''))} · room ${C$(d.stay.lo, d.stay.hi)} / night`}</span></div>` : ''}</div>` : ''}</div>`; }).join('')}
  <p class="src">${esc(DATA.notes.costs)}</p>`; }
function render(el) { root = el || root; if (!root) return; if (!DATA) { root.querySelector('#itinbody') && (root.querySelector('#itinbody').innerHTML = '<p class="src">Loading itineraries…</p>'); load().then(() => { if (A().page === 'tours' && ST.tab === 'itin') { render(); draw(); if (!ST.cur) fitAll(); } }); return; }
  const b = root.querySelector('#itinbody'); if (!b) return; b.innerHTML = ST.cur ? detail() : overview(); wire(b); }
function wire(b) {
  b.querySelectorAll('[data-iv]').forEach(x => x.onclick = e => { e.stopPropagation(); ST.v = x.dataset.iv; save(); render(); draw(); });
  b.querySelectorAll('[data-open]').forEach(x => x.onclick = e => { e.stopPropagation(); open(x.dataset.open); });
  const bk = b.querySelector('#iback'); if (bk) bk.onclick = () => { ST.cur = null; ST.day = null; save(); render(); draw(); fitAll(); A().getP && 0; scrollTop(); };
  b.querySelectorAll('.iday').forEach(x => x.onclick = e => { if (e.target.closest('a,button')) return; const n = +x.dataset.day; const it = itOf(ST.cur); ST.day = ST.day === n ? null : n; save(); render(); draw(); if (ST.day) { fitDay(it, it.days[n - 1]); setTimeout(() => { const q = root.querySelector(`.iday[data-day="${n}"]`); q && q.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 40); } });
  b.querySelectorAll('[data-fly]').forEach(x => x.onclick = e => { e.stopPropagation(); const it = itOf(ST.cur), d = it.days[ST.day - 1], a = d.acts[+x.dataset.fly - 1]; A().flyTo(a.xy[0], a.xy[1], 13); if (A().MOBILE()) A().sheetTo('half'); }); }
function scrollTop() { const p = document.getElementById('pbody'); if (p) p.scrollTop = 0; }
function open(id) { ST.cur = id; ST.day = null; save(); render(); draw(); fitAll(itOf(id)); scrollTop(); }
function openDay(it, n, ai) { if (ST.cur !== it.id) ST.cur = it.id; ST.day = n; save(); render(); draw(); const d = it.days[n - 1]; if (ai == null) fitDay(it, d);
  if (A().MOBILE()) A().sheetTo('half'); setTimeout(() => { const q = root && root.querySelector(ai != null ? `.iday[data-day="${n}"] .iact[data-act="${d.acts[ai].n}"]` : `.iday[data-day="${n}"]`); if (q) { q.scrollIntoView({ block: 'start', behavior: 'smooth' }); q.classList.add('flash'); setTimeout(() => q.classList.remove('flash'), 1200); } }, 60); }
window.ITIN = { render, draw, load, get tab() { return ST.tab; }, set tab(v) { ST.tab = v; save(); }, fitAll: () => DATA && fitAll(ST.cur ? itOf(ST.cur) : null) };
})();
