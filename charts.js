// Small SVG chart helpers (no libraries). All return SVG strings; colours come from the Health palette.
window.CH = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T = (x, y, s, a = 'start', c = 'rgba(235,235,245,.64)', fs = 11, w = 600) => `<text x="${x}" y="${y}" fill="${c}" font-size="${fs}" font-weight="${w}" text-anchor="${a}" font-family="Inter,-apple-system,sans-serif">${esc(s)}</text>`;
  // horizontal bars: rows [{l, v, c, s}] ; v numeric ; s = value label
  function hbars(rows, { w = 340, rh = 26, max, lw = 120, unit = '' } = {}) {
    const vw = Math.min(w * .42, Math.max(52, ...rows.map(r => String(r.s ?? (r.v + unit)).length * 7.2 + 6))), m = max ?? Math.max(...rows.map(r => r.v), 1), h = rows.length * rh + 4, bw = Math.max(40, w - lw - vw - 8); // value column sized to its text so nothing is cut off
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img">${rows.map((r, i) => {
      const y = i * rh + 4, L = Math.max(2, (r.v / m) * bw);
      return T(0, y + rh / 2 + 4, r.l, 'start', 'rgba(235,235,245,.85)', 12) + `<rect x="${lw}" y="${y + 5}" width="${bw}" height="${rh - 12}" rx="${(rh - 12) / 2}" fill="rgba(255,255,255,.07)"/><rect x="${lw}" y="${y + 5}" width="${L}" height="${rh - 12}" rx="${(rh - 12) / 2}" fill="${r.c || '#0a84ff'}"/>` + T(lw + bw + 8, y + rh / 2 + 4, r.s ?? (r.v + unit), 'start', '#fff', 12, 700);
    }).join('')}</svg>`;
  }
  // range bars (low-high): rows [{l, a, b, c, s}]
  function ranges(rows, { w = 340, rh = 26, lw = 120, max, vw } = {}) {
    vw = vw ?? Math.max(70, ...rows.map(r => String(r.s || '').length * 7 + 10));
    const m = max ?? Math.max(...rows.map(r => r.b), 1), h = rows.length * rh + 4, bw = w - lw - vw;
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img">${rows.map((r, i) => {
      const y = i * rh + 4, x0 = lw + (r.a / m) * bw, x1 = lw + Math.max((r.b / m) * bw, (r.a / m) * bw + 6);
      return T(0, y + rh / 2 + 4, r.l, 'start', 'rgba(235,235,245,.85)', 12) + `<rect x="${lw}" y="${y + 9}" width="${bw}" height="${rh - 18}" rx="3" fill="rgba(255,255,255,.07)"/><rect x="${x0}" y="${y + 5}" width="${x1 - x0}" height="${rh - 10}" rx="${(rh - 10) / 2}" fill="${r.c || '#0a84ff'}"/>` + T(lw + bw + 8, y + rh / 2 + 4, r.s, 'start', '#fff', 11.5, 700);
    }).join('')}</svg>`;
  }
  // donut: parts [{l, v, c}]
  function donut(parts, { size = 150, label = '', sub = '' } = {}) {
    const tot = parts.reduce((a, p) => a + p.v, 0) || 1, r = size / 2 - 12, cx = size / 2, cy = size / 2, C = 2 * Math.PI * r; let off = 0;
    const segs = parts.map(p => { const L = (p.v / tot) * C; const s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${p.c}" stroke-width="18" stroke-dasharray="${Math.max(0, L - 2)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 ${cx} ${cy})"><title>${esc(p.l)}: ${p.v}</title></circle>`; off += L; return s; }).join('');
    return `<div style="display:flex;gap:14px;align-items:center"><svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" style="flex:none">${segs}${T(cx, cy + 4, label, 'middle', '#fff', 20, 800)}${T(cx, cy + 20, sub, 'middle', 'rgba(235,235,245,.6)', 10)}</svg><div style="display:grid;gap:5px;font-size:12.5px">${parts.filter(p => p.v).map(p => `<span style="display:flex;gap:7px;align-items:center"><i style="width:10px;height:10px;border-radius:3px;background:${p.c};flex:none"></i>${esc(p.l)} <b style="margin-left:auto;padding-left:8px">${Math.round(p.v / tot * 100)}%</b></span>`).join('')}</div></div>`;
  }
  // radar: axes [{l, v (0-100)}]
  function radar(axes, { size = 230, c = '#30d158' } = {}) {
    const n = axes.length, cx = size / 2, cy = size / 2 + 4, R = size / 2 - 38;
    const pt = (i, f) => [cx + Math.sin(i / n * 2 * Math.PI) * R * f, cy - Math.cos(i / n * 2 * Math.PI) * R * f];
    let g = '';
    for (const f of [.25, .5, .75, 1]) g += `<polygon points="${axes.map((_, i) => pt(i, f).join(',')).join(' ')}" fill="none" stroke="rgba(255,255,255,${f === 1 ? .18 : .08})"/>`;
    axes.forEach((a, i) => { const [x, y] = pt(i, 1.22); g += `<line x1="${cx}" y1="${cy}" x2="${pt(i, 1)[0]}" y2="${pt(i, 1)[1]}" stroke="rgba(255,255,255,.08)"/>` + T(x, y + 4, a.l, 'middle', 'rgba(235,235,245,.75)', 10.5) + T(x, y + 16, a.v ?? '—', 'middle', '#fff', 10.5, 800); });
    g += `<polygon points="${axes.map((a, i) => pt(i, (a.v ?? 0) / 100).join(',')).join(' ')}" fill="${c}33" stroke="${c}" stroke-width="2"/>`;
    return `<svg viewBox="0 0 ${size} ${size + 8}" width="100%" style="max-width:${size + 40}px;display:block;margin:auto">${g}</svg>`;
  }
  // grouped columns: cats [l], series [{n, c, v:[...]}]
  function columns(cats, series, { w = 360, h = 170, unit = '', zero = true, line } = {}) {
    const all = series.flatMap(s => s.v).filter(v => v != null), mx = Math.max(...all, 1), mn = zero ? Math.min(0, ...all) : Math.min(...all), pad = 26, cw = (w - pad) / cats.length, bw = Math.min(16, (cw - 6) / series.length);
    const Y = v => 8 + (h - 36) * (1 - (v - mn) / (mx - mn || 1));
    let g = `<line x1="${pad}" x2="${w}" y1="${Y(0)}" y2="${Y(0)}" stroke="rgba(255,255,255,.15)"/>`;
    for (const t of [mx, (mx + mn) / 2]) g += T(pad - 4, Y(t) + 4, Math.round(t) + unit, 'end', 'rgba(235,235,245,.45)', 9.5);
    cats.forEach((c, i) => {
      const x0 = pad + i * cw + (cw - bw * series.length) / 2;
      series.forEach((s, j) => { const v = s.v[i]; if (v == null) return; const y = Y(Math.max(v, 0)), y0 = Y(Math.min(v, 0)); g += `<rect x="${x0 + j * bw}" y="${y}" width="${bw - 2}" height="${Math.max(1, y0 - y)}" rx="3" fill="${s.c}"><title>${esc(c)} · ${esc(s.n)}: ${v}${unit}</title></rect>`; });
      g += T(pad + i * cw + cw / 2, h - 12, c.length > 9 ? c.slice(0, 8) + '…' : c, 'middle', 'rgba(235,235,245,.6)', 9.5);
    });
    if (line) { g += `<polyline points="${line.v.map((v, i) => v == null ? '' : `${pad + i * cw + cw / 2},${Y(v)}`).join(' ')}" fill="none" stroke="${line.c}" stroke-width="2"/>` + line.v.map((v, i) => v == null ? '' : `<circle cx="${pad + i * cw + cw / 2}" cy="${Y(v)}" r="3" fill="${line.c}"/>`).join(''); }
    const leg = series.concat(line ? [line] : []).map(s => `<span style="display:inline-flex;gap:6px;align-items:center;margin-right:12px;font-size:11.5px;color:rgba(235,235,245,.75)"><i style="width:10px;height:10px;border-radius:3px;background:${s.c}"></i>${esc(s.n)}</span>`).join('');
    return `<div>${leg}</div><svg viewBox="0 0 ${w} ${h}" width="100%">${g}</svg>`;
  }
  // scatter: pts [{x,y,r,c,l,id}]
  function scatter(pts, { w = 520, h = 320, xl = '', yl = '', xr, yr } = {}) {
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y), x0 = xr ? xr[0] : Math.min(...xs), x1 = xr ? xr[1] : Math.max(...xs), y0 = yr ? yr[0] : Math.min(...ys), y1 = yr ? yr[1] : Math.max(...ys), pad = 34;
    const X = v => pad + (w - pad - 10) * (v - x0) / ((x1 - x0) || 1), Y = v => h - pad - (h - pad - 10) * (v - y0) / ((y1 - y0) || 1);
    let g = `<rect x="${pad}" y="10" width="${w - pad - 10}" height="${h - pad - 10}" fill="rgba(255,255,255,.03)" rx="8"/>`;
    for (let i = 0; i <= 4; i++) { const vx = x0 + (x1 - x0) * i / 4, vy = y0 + (y1 - y0) * i / 4; g += T(X(vx), h - pad + 14, Math.round(vx), 'middle', 'rgba(235,235,245,.45)', 9.5) + T(pad - 5, Y(vy) + 3, Math.round(vy), 'end', 'rgba(235,235,245,.45)', 9.5); }
    g += T(w / 2, h - 4, xl, 'middle', 'rgba(235,235,245,.7)', 10.5) + `<text transform="translate(10 ${h / 2}) rotate(-90)" fill="rgba(235,235,245,.7)" font-size="10.5" text-anchor="middle" font-family="Inter,sans-serif">${esc(yl)}</text>`;
    g += pts.map(p => `<g class="sp" data-id="${esc(p.id)}" style="cursor:pointer"><circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${p.r || 6}" fill="${p.c}" fill-opacity=".8" stroke="#000"/><title>${esc(p.l)}</title></g>`).join('');
    g += pts.filter(p => p.lab).map(p => T(X(p.x) + (p.r || 6) + 3, Y(p.y) + 4, p.l, 'start', '#fff', 10, 700)).join('');
    return `<svg viewBox="0 0 ${w} ${h}" width="100%">${g}</svg>`;
  }
  const dots = (n, c = '#30d158', max = 5) => `<span aria-label="${n} of ${max}" style="display:inline-flex;gap:3px">${Array.from({ length: max }, (_, i) => `<i style="width:8px;height:8px;border-radius:4px;background:${i < n ? c : 'rgba(255,255,255,.14)'}"></i>`).join('')}</span>`;
  return { hbars, ranges, donut, radar, columns, scatter, dots, esc };
})();
