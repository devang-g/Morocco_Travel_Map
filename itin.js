// Itineraries: four 16-day loops from Casablanca, each in three variants (public transit / rental car / guided tours).
// Rendered inside the Tours page (Tours → Itineraries). Draws numbered destinations and per-day activities on the map.
(() => {
const A = () => window.APP, esc = s => A().esc(s);
const ST = (() => { try { return JSON.parse(localStorage.getItem('mtm:itin') || '{}'); } catch (e) { return {}; } })();
const save = () => { try { localStorage.setItem('mtm:itin', JSON.stringify(ST)); } catch (e) { } };
ST.v = ST.v || 'transit'; if (ST.cur === undefined) ST.cur = null; if (ST.day === undefined) ST.day = null; if (!ST.v13) { ST.v13 = 1; ST.tab = 'itin'; ST.cur = null; ST.day = null; save(); }
let DATA = null, loading = null, root = null;
const COL = { drive: '#ff375f', bus: '#5e9bff', plan: '#ff9f0a', rif: '#64d2ff', sahara: '#ff6b3d', nature: '#30d158' };
const VAR = [['transit', 'Public transit', 'Trains, CTM / Supratours buses and grand taxis'], ['car', 'Rental car', 'You drive an automatic rental on the days marked 🚗; trains, buses and taxis on the others'], ['tour', 'Guided desert leg', 'Trains and buses, local guides, and one private multi-day desert tour in place of the car']];
const ICON = { train: '🚆', bus: '🚌', taxi: '🚕', '4x4': '🚙', car: '🚗', tour: '🧭' };
const LEAN = [['history', 'History'], ['desert', 'Desert'], ['nature', 'Nature'], ['coast', 'Coast'], ['relax', 'Downtime']];
const hm = m => m == null ? '—' : m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}`;
const C$ = (a, b) => b == null || Math.round(a) === Math.round(b) ? `C$${Math.round(a).toLocaleString()}` : `C$${Math.round(a).toLocaleString()}–${Math.round(b).toLocaleString()}`;
const fmtDate = d => { if (!d.date) return ''; const t = new Date(d.date + 'T12:00:00'); return t.toLocaleDateString('en-CA', { weekday: 'short', day: 'numeric', month: 'short' }); };
let SV = null; fetch('saved.json').then(r => r.json()).then(j => { SV = j; if (root && DATA && ST.cur) render(); }).catch(() => { });
function load() { if (DATA) return Promise.resolve(DATA); if (loading) return loading; loading = fetch('itins.json').then(r => r.json()).then(d => { DATA = d; return d; }); return loading; }
const itOf = id => DATA.items.find(i => i.id === id);
const inPkg = (it, d) => ST.v === 'tour' && it.tour.days.includes(d.d);
const carDay = (it, d) => ST.v === 'car' && d.car;
const isCampAct = a => /camp|camel/i.test(a.name);
function legCost(it, d) { const l = d.leg; if (!l) return [0, 0]; if (inPkg(it, d)) return [0, 0]; if (ST.v === 'car' && d.car && !/airport/i.test(l.fr + l.to) && !l.day) return l.carCost; return l.tCost; }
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
function card1(it, v) { const t = it.totals; return `<div class="mode icard" style="--c:${COL[it.id]}" data-open="${it.id}"><div class="mh"><div><div class="mt">${esc(it.name)} <span class="pill" style="background:${COL[it.id]}33;color:${COL[it.id]}">${esc(it.dir)}</span></div><div class="ms">${esc(it.theme)} · ${it.km.toLocaleString()} km</div></div><div class="mv" style="color:${COL[it.id]}">${C$(t[v].total[0])}<small>from, pp</small></div></div>
    <p style="margin:6px 0 8px;font-size:13px;line-height:1.45;color:var(--sub)">${esc(it.blurb)}</p><div class="chain">${chain(it)}</div>${v === 'car' ? `<p class="src" style="margin:8px 0 0">🚗 Rental days ${it.car.days[0]}–${it.car.days[1]}: ${esc(it.car.pick)} → ${esc(it.car.drop)}, ${it.car.nd} days, about ${C$(it.car.pp[0], it.car.pp[1])} pp for the car</p>` : v === 'tour' ? `<p class="src" style="margin:8px 0 0">🧭 ${esc(it.tour.name)}, days ${it.tour.days[0]}–${it.tour.days[it.tour.days.length - 1]}</p>` : ''}${winterLine(it)}${leanBars(it)}
    <div class="vcomp">${VAR.map(([k, l]) => `<div class="${k === v ? 'on' : ''}"><small>${l}</small><b>${C$(t[k].total[0], t[k].total[1])}</b></div>`).join('')}</div>
    <button class="btn" data-open="${it.id}" style="margin-top:8px;width:100%">Open day by day ›</button></div>`; }
function winterLine(it) { const ds = it.days.filter(d => d.wr && d.wr.length && (ST.v !== 'car' || d.car || it.mode === 'transit')); return ds.length ? `<p class="src" style="margin:6px 0 0;color:#ffb1aa">❄️ Winter-road days: ${ds.map(d => 'day ' + d.d).join(', ')} (snow can close the passes; keep a spare day).</p>` : ''; }
function overview() { const v = ST.v, main = DATA.items.filter(i => i.main), rest = DATA.items.filter(i => !i.main);
  return `<p class="lede" style="margin-top:2px">Tentative 16-day plans, Casablanca to Casablanca. <b>Main plans:</b> a self-drive loop clockwise and a bus, train and grand-taxi loop anti-clockwise. Four older variants are below. Costs are per person, two sharing.</p>
  <h3 class="h3s">Main plans</h3>${main.map(it => { const vv = it.mode || v; return card1(it, vv); }).join('')}
  <h3 class="h3s">More routes</h3><p class="src" style="margin:0 0 6px">Older plans with the desert by one-way rental, public transport or a guided tour. Pick how you'd travel:</p>
  ${seg('ivar', VAR.map(x => [x[0], x[1]]), v, 'data-iv')}<p class="src" style="margin:4px 2px 10px">${esc(VAR.find(x => x[0] === v)[2])}</p>
  <div class="tblwrap"><table class="tbl itbl"><thead><tr><th>Itinerary</th><th>Way</th><th class="num">Total pp</th></tr></thead><tbody>${rest.map(it => { const t = it.totals[v].total; return `<tr data-open="${it.id}" style="cursor:pointer"><td><b style="color:${COL[it.id]}">●</b> ${esc(it.name)}</td><td>${esc(it.dir)}</td><td class="num">${C$(t[0])}+</td></tr>`; }).join('')}</tbody></table></div>
  ${rest.map(it => card1(it, v)).join('')}
  <p class="src">${esc(DATA.notes.costs)}</p>`; }
function legHTML(it, d) { const l = d.leg; if (!l) return ''; if (inPkg(it, d)) return `<div class="leg"><div><span>${ICON.tour}</span><span>Included in <b>${esc(it.tour.name)}</b></span></div></div>`;
  if (ST.v === 'car' && d.car && !/airport/i.test(l.fr + l.to) && !l.day) return `<div class="leg"><div><span>${ICON.car}</span><span><b>${l.carKm || l.km} km</b> · about ${hm(l.carMin)} driving · fuel ≈ ${C$(l.carCost[0], l.carCost[1])} pp${l.carPre ? `<br><small>First: grand taxi to collect the car (MAD ${l.carPre[0]}–${l.carPre[1]} a seat).</small>` : ''}${l.carNote ? `<br><small>${esc(l.carNote)}</small>` : ''}</span></div></div>${d.tip ? `<small class="warnl">${esc(d.tip)}</small>` : ''}`;
  return `<div class="leg">${l.transit.map(t => `<div><span>${ICON[t[0]] || '•'}</span><span>${esc(t[1])} · ${hm(t[2])}${t[3] || t[4] ? ` · MAD ${t[3]}${t[4] !== t[3] ? '–' + t[4] : ''}` : ''}</span></div>`).join('')}${l.tnote ? `<small class="warnl">${esc(l.tnote)}</small>` : ''}</div>`; }
function carCard(it) { const c = it.car; return `<div class="card" style="margin-top:8px"><h3 class="h3s" style="margin:0 0 4px">Rental car: days ${c.days[0]}–${c.days[1]}</h3><p class="src" style="margin:0 0 6px">${esc(c.pick)} → ${esc(c.drop)}, one-way, automatic, about ${c.km.toLocaleString()} km. One car for two; rows show the car's cost, then the per-person share.</p>
  ${c.rows.map(r => `<div class="row"><span>${esc(r.label)}<br><small style="color:var(--sub)">${esc(r.note)}</small></span><span>${C$(r.cad2[0], r.cad2[1])}</span></div>`).join('')}
  <div class="row" style="font-weight:700"><span>Car total, both of you</span><span>${C$(c.two[0], c.two[1])}</span></div><div class="row" style="font-weight:700"><span>Per person</span><span>${C$(c.pp[0], c.pp[1])}</span></div>
  <h3 class="h3s" style="margin:10px 0 2px">Rental logistics</h3>${DATA.logistics.map(l => `<details class="cs"><summary>${esc(l.h)}</summary><p style="margin:4px 0 2px;font-size:12.5px;line-height:1.5;color:rgba(235,235,245,.85)">${esc(l.t)}</p><p class="src" style="margin:0 0 6px">Source: ${esc(l.src)}</p></details>`).join('')}</div>`; }
function galOf(key) { const G = A().GAL; if (!key || !G) return []; const g = G[key] || G[Object.keys(G).find(x => A().norm(x).startsWith(A().norm(key).slice(0, 10)))]; return (g && g.ph) || []; }
function photo(key) { const G = A().GAL; if (!key || !G) return ''; const g = G[key] || G[Object.keys(G).find(x => A().norm(x).startsWith(A().norm(key).slice(0, 10)))]; const p = g && g.ph && g.ph[0]; return p ? `<img ${A().gsrc(p.f)} alt="" loading="lazy">` : ''; }
function detail() { const it = itOf(ST.cur), v = ST.v, T = it.totals[v], c = COL[it.id];
  const rows = [['Transport between cities', T.transport], ['Rooms (half a double room)', T.stay], ['Activities and entry fees', T.acts], ['Food (estimate)', T.food], ...(v === 'tour' ? [['Desert tour package', T.package]] : []), ...(v === 'car' ? [['Rental car, insurance, fuel, parking', T.car]] : [])];
  return `<button class="lnk back" id="iback">‹ All itineraries</button>
  <h2 style="margin:6px 0 2px;color:${c}">${esc(it.name)}</h2><p class="lede" style="margin:0 0 8px">${esc(it.dir)} · ${esc(it.theme)}</p>
  ${seg('ivar', VAR.map(x => [x[0], x[1]]), v, 'data-iv')}
  <div class="card itot"><div class="big"><small>Total per person</small><b>${C$(T.total[0], T.total[1])}</b><small>For two: ${C$(T.total[0] * 2, T.total[1] * 2)}</small></div>${rows.map(([l, r]) => `<div class="row"><span>${l}</span><span>${C$(r[0], r[1])}</span></div>`).join('')}
   <div class="vcomp" style="margin-top:8px">${VAR.map(([k, l]) => `<div class="${k === v ? 'on' : ''}" data-iv="${k}"><small>${l}</small><b>${C$(it.totals[k].total[0], it.totals[k].total[1])}</b></div>`).join('')}</div>
   <p class="src" style="margin:8px 0 0">${esc(v === 'car' ? DATA.notes.car : v === 'tour' ? DATA.notes.tour + ' Desert part: ' + it.tour.name + ' (days ' + it.tour.days.join(', ') + '). ' + it.tour.note : 'Book trains on oncf-voyages.ma or the ONCF Trafic app; CTM on ctm.ma; Supratours at the station or supratours.ma.')}</p></div>
  ${v === 'car' ? carCard(it) : ''}
  <h3 class="h3s">Destinations</h3><div class="chain">${chain(it)}</div>
  <h3 class="h3s">Day by day <small style="color:var(--sub);font-weight:500">(tap a day for its plan)</small></h3>
  ${it.days.map(d => { const open = ST.day === d.d, dc = dayCost(it, d); return `<div class="iday ${open ? 'on' : ''}" data-day="${d.d}" style="--c:${c}">
    <div class="dh"><div class="dn"><b>Day ${d.d}</b><small>${esc(fmtDate(d)) || (ST.v === 'car' && d.car ? '🚗' : ST.v === 'tour' && it.tour.days.includes(d.d) ? '🧭' : '')}</small></div><div class="dt"><div>${esc(d.title)}${ST.v === 'car' && d.d === it.car.days[0] ? ' <span class="pill" style="background:#0a84ff33;color:#64b5ff">🚗 collect car</span>' : ''}${ST.v === 'car' && d.d === it.car.days[1] ? ' <span class="pill" style="background:#0a84ff33;color:#64b5ff">🚗 drop car</span>' : ''}</div><small>${d.stop ? `<b class="sn" style="background:${c}">${d.stop}</b> ${esc(it.stops[d.stop - 1].name.replace(' village', ''))}` : 'Departure'}${d.acts.length ? ` · ${d.acts.length} thing${d.acts.length > 1 ? 's' : ''} to do` : ''}</small></div><div class="dc">${C$(dc[0], dc[1])}<small>pp</small></div></div>
    ${legHTML(it, d)}${!open && d.wr && d.wr.length ? '<small class="warnl" style="color:#ffb1aa">❄️ Winter-road risk on this leg (open the day)</small>' : ''}
    ${open ? `<div class="iacts">${d.acts.map(a => actHTML(it, d, a)).join('') || '<p class="src">Travel day.</p>'}
     ${dayMore(it, d)}${d.stay ? `<div class="row" style="margin-top:6px"><span>Tonight</span><span>${d.stay.kind === 'camp' ? 'Desert camp (in the price above)' : `${esc(d.base.replace(' village', ''))} · room ${C$(d.stay.lo, d.stay.hi)} / night`}</span></div>` : ''}</div>` : ''}</div>`; }).join('')}
  <p class="src">${esc(DATA.notes.costs)}</p>`; }
const LICO = { need: '💥', want: '🏳️', browse: '🔭' };
function savedNear(it, d) { if (!SV || !SV.saved || !SV.saved.length) return []; const pts = []; const s = d.stop && it.stops[d.stop - 1]; if (s) pts.push(s.ll); d.acts.forEach(a => pts.push(a.ll));
  const near = o => pts.some(([lo, la]) => Math.hypot((o.lon - lo) * 111 * Math.cos(la * Math.PI / 180), (o.lat - la) * 111) < 12); const ord = { need: 0, want: 1, browse: 2 };
  return SV.saved.filter(near).sort((a, b) => ord[a.list] - ord[b.list]); }
function foodNear(it, d) { if (!SV || !SV.food) return []; const b = (d.base || '').replace(' village', ''); const out = []; for (const x of SV.food.dishes) for (const p of x.stand) if (p.c === b) out.push([p, x]); return out; }
function cuisineOf(d) { if (!SV || !SV.food || !SV.cities) return null; const c = SV.cities[(d.base || '').replace(' village', '')]; return c ? SV.food.cuisines.find(q => q.reg === c.reg) : null; }
function dayMore(it, d) { const sv = savedNear(it, d), fd = foodNear(it, d), cu = cuisineOf(d), s = d.stop && it.stops[d.stop - 1]; let h = '';
  if (window.EXTRA) h += window.EXTRA.dayExtras(d, s);
  if (sv.length) { const by = k => sv.filter(o => o.list === k); h += `<div class="exday">📍 <span><b>From your Google Maps lists here:</b> ${['need', 'want', 'browse'].filter(k => by(k).length).map(k => `${LICO[k]} ${by(k).map(o => `<a class="exlink" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.name + ', ' + o.city + ', Morocco')}">${esc(o.name)}</a>`).join(', ')}`).join(' · ')}${by('browse').length ? '<br><small>🔭 Browse = wander past these on foot.</small>' : ''}</span></div>`; }
  if (fd.length || cu) h += `<div class="exday">🥣 <span><b>Eat:</b> ${fd.slice(0, 5).map(([p, x]) => `<a class="exlink" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.n + ', ' + p.c + ', Morocco')}">${esc(p.n)}</a> <small>(${esc(x.name)})</small>`).join(', ')}${cu ? `${fd.length ? '<br>' : ''}<small>Regional cooking: ${esc(cu.n)}. ${esc(cu.d)}</small>` : ''}</span></div>`;
  return h; }
function actHTML(it, d, a) { const ac = actCost(it, d, a), on = ST.act === `${d.d}.${a.n}`;
  return `<div class="iact ${on ? 'open' : ''}" data-act="${a.n}"><div class="ai"><b>${a.n}</b></div><div class="ab"><div class="at">${esc(a.name)}</div><div class="am">⏱ ${esc(a.dur)} · ${ac[1] ? C$(ac[0], ac[1]) + ' pp' : 'Free'}${ST.v === 'tour' && a.g ? ' (with guide)' : ''}</div>${on ? '' : `<p>${esc(a.desc)}</p>`}</div><div class="ap">${on ? '<span class="chev">⌃</span>' : photo(a.photo)}</div>${on ? actMore(it, d, a, ac) : ''}</div>`; }
function actMore(it, d, a, ac) { const ph = galOf(a.photo).slice(0, 4), i = a.n, N = d.acts.length, wp = 'https://en.wikipedia.org/wiki/Special:Search?search=' + encodeURIComponent(a.at);
  return `<div class="amore">${ph.length ? `<div class="aph">${ph.map(p => `<img ${A().gsrc(p.f)} alt="" loading="lazy">`).join('')}</div>` : ''}<p class="adesc">${esc(a.desc)}</p>
  <div class="agrid"><div><small>Time</small><b>${esc(a.dur)}</b></div><div><small>Cost per person</small><b>${ac[1] ? C$(ac[0], ac[1]) : 'Free'}</b>${a.mad && a.mad[1] ? `<i>MAD ${a.mad[0] === a.mad[1] ? a.mad[1] : a.mad[0] + '–' + a.mad[1]}</i>` : ''}</div>${a.g ? `<div><small>Guide</small><b>${C$(a.g[0], a.g[1])}</b><i>${ST.v === 'tour' ? 'included above' : 'optional, pp'}</i></div>` : ''}<div><small>Stop</small><b>${i} of ${N}</b><i>Day ${d.d}</i></div></div>
  <div class="links"><button data-fly="${a.n}">Show on map</button><a href="https://www.google.com/maps/search/?api=1&query=${a.ll[1]},${a.ll[0]}" target="_blank" rel="noopener">Google Maps</a><a href="https://www.google.com/maps/dir/?api=1&destination=${a.ll[1]},${a.ll[0]}" target="_blank" rel="noopener">Directions</a><a href="${wp}" target="_blank" rel="noopener">Wikipedia</a></div>
  <div class="anav">${i > 1 ? `<button data-anav="${i - 1}">‹ ${esc(d.acts[i - 2].name)}</button>` : '<span></span>'}${i < N ? `<button data-anav="${i + 1}">${esc(d.acts[i].name)} ›</button>` : ''}</div></div>`; }
function render(el) { root = el || root; if (!root) return; if (!DATA) { root.querySelector('#itinbody') && (root.querySelector('#itinbody').innerHTML = '<p class="src">Loading itineraries…</p>'); load().then(() => { if (A().page === 'tours' && ST.tab === 'itin') { render(); draw(); if (!ST.cur) fitAll(); } }); return; }
  const b = root.querySelector('#itinbody'); if (!b) return; b.innerHTML = ST.cur ? detail() : overview(); wire(b); }
function wire(b) { if (window.EXTRA) window.EXTRA.wireDay(b);
  b.querySelectorAll('[data-iv]').forEach(x => x.onclick = e => { e.stopPropagation(); ST.v = x.dataset.iv; save(); render(); draw(); });
  b.querySelectorAll('[data-open]').forEach(x => x.onclick = e => { e.stopPropagation(); open(x.dataset.open); });
  const bk = b.querySelector('#iback'); if (bk) bk.onclick = () => { ST.cur = null; ST.day = null; save(); render(); draw(); fitAll(); A().getP && 0; scrollTop(); };
  b.querySelectorAll('.iday').forEach(x => x.onclick = e => { if (e.target.closest('a,button')) return; const n = +x.dataset.day; const it = itOf(ST.cur); ST.day = ST.day === n ? null : n; ST.act = null; save(); render(); draw(); if (ST.day) { fitDay(it, it.days[n - 1]); setTimeout(() => { const q = root.querySelector(`.iday[data-day="${n}"]`); q && q.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 40); } });
  b.querySelectorAll('.iact').forEach(x => x.onclick = e => { if (e.target.closest('a,button')) return; e.stopPropagation(); const k = `${ST.day}.${x.dataset.act}`; ST.act = ST.act === k ? null : k; render(); if (ST.act) { const it = itOf(ST.cur), a = it.days[ST.day - 1].acts[+x.dataset.act - 1]; A().flyTo(a.xy[0], a.xy[1], 13); setTimeout(() => { const q = root.querySelector('.iact.open'); q && q.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 40); } });
  b.querySelectorAll('[data-anav]').forEach(x => x.onclick = e => { e.stopPropagation(); ST.act = `${ST.day}.${x.dataset.anav}`; render(); const it = itOf(ST.cur), a = it.days[ST.day - 1].acts[+x.dataset.anav - 1]; A().flyTo(a.xy[0], a.xy[1], 13); setTimeout(() => { const q = root.querySelector('.iact.open'); q && q.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 40); });
  b.querySelectorAll('[data-fly]').forEach(x => x.onclick = e => { e.stopPropagation(); const it = itOf(ST.cur), d = it.days[ST.day - 1], a = d.acts[+x.dataset.fly - 1]; A().flyTo(a.xy[0], a.xy[1], 13); if (A().MOBILE()) A().sheetTo('half'); }); }
function scrollTop() { const p = document.getElementById('pbody'); if (p) p.scrollTop = 0; }
function open(id) { ST.cur = id; ST.day = null; const it0 = itOf(id); if (it0 && it0.mode) ST.v = it0.mode; save(); render(); draw(); fitAll(itOf(id)); scrollTop(); }
function openDay(it, n, ai) { if (ST.cur !== it.id) ST.cur = it.id; ST.day = n; ST.act = ai != null ? `${n}.${it.days[n - 1].acts[ai].n}` : null; save(); render(); draw(); const d = it.days[n - 1]; if (ai == null) fitDay(it, d);
  if (A().MOBILE()) A().sheetTo('half'); setTimeout(() => { const q = root && root.querySelector(ai != null ? `.iday[data-day="${n}"] .iact[data-act="${d.acts[ai].n}"]` : `.iday[data-day="${n}"]`); if (q) { q.scrollIntoView({ block: 'start', behavior: 'smooth' }); q.classList.add('flash'); setTimeout(() => q.classList.remove('flash'), 1200); } }, 60); }
window.ITIN = { render, draw, load, get tab() { return ST.tab || 'itin'; }, set tab(v) { ST.tab = v; save(); }, fitAll: () => DATA && fitAll(ST.cur ? itOf(ST.cur) : null) };
})();
