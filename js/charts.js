/* SOS 110 Mastery: hand-drawn SVG charts (ink line, watercolor wash, a little pen wobble), built from the
   same data as the Chapter 11 deck. Every chart returns {svg, f, hit} so the "pick" questions can turn a click
   into a data point. Charts whose values can be read also return pts: every point from left to right, for the keyboard. */
const CH = (function () {
  const D = window.CH11_DATA;
  const INK = '#3b3222', RED = '#a8483f', NAVY = '#2c3c50', SEA = '#4f7488', GOLD = '#8a6a2f', GRN = '#2f7a40';
  const STRIPES = ['#2f4a66', '#3f5d7b', '#587793', '#7f97ad', '#b3c0c8', '#dcd5cb', '#d6b29a', '#c58b72', '#aa6553', '#86433d'];
  let uid = 0;
  const id = p => p + (++uid);
  const r1 = v => Math.round(v * 10) / 10;

  function mix(a, b, t) {
    const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
    return '#' + pa.map((x, i) => Math.round(x + (pb[i] - x) * t).toString(16).padStart(2, '0')).join('');
  }
  function stripe(t) { t = Math.max(0, Math.min(1, t)) * (STRIPES.length - 1); const i = Math.min(Math.floor(t), STRIPES.length - 2); return mix(STRIPES[i], STRIPES[i + 1], t - i); }

  // a frame maps data to SVG coordinates
  function frame(o) {
    const f = { W: o.W, H: o.H, l: o.l, r: o.W - o.r, t: o.t, b: o.H - o.b, x0: o.x[0], x1: o.x[1], y0: o.y[0], y1: o.y[1] };
    f.X = v => f.l + (f.r - f.l) * (v - f.x0) / (f.x1 - f.x0);
    f.Y = v => f.b - (f.b - f.t) * (v - f.y0) / (f.y1 - f.y0);
    f.ix = x => f.x0 + (x - f.l) / (f.r - f.l) * (f.x1 - f.x0);
    f.iy = y => f.y0 + (f.b - y) / (f.b - f.t) * (f.y1 - f.y0);
    return f;
  }
  function defs(p) {
    return `<defs><filter id="${p}N" filterUnits="userSpaceOnUse" x="-20" y="-20" width="1200" height="700"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2"/></filter>`
      + `<filter id="${p}W" x="-4%" y="-6%" width="108%" height="112%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="2.4"/></filter>`
      + `<pattern id="${p}H" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0V6" stroke="#fff" stroke-width="1" opacity=".28"/></pattern></defs>`;
  }
  const T = (x, y, s, cls, a) => `<text class="${cls}" x="${r1(x)}" y="${r1(y)}" text-anchor="${a || 'start'}">${s}</text>`;
  const path = (pts, f) => pts.map((p, i) => (i ? 'L' : 'M') + r1(f.X(p[0])) + ',' + r1(f.Y(p[1]))).join('');
  function grid(f, ys, fmt, unit) {
    let s = '';
    ys.forEach(v => { s += `<path class="ch-grid" d="M${f.l} ${r1(f.Y(v))}H${f.r}"/>` + T(f.l - 8, f.Y(v) + 4, fmt ? fmt(v) : v, 'ch-tick', 'end'); });
    if (unit) s += T(f.l - 8, f.t - 10, unit, 'ch-tick', 'end');
    return s;
  }
  function xaxis(f, xs, fmt) {
    let s = `<path class="ch-axis" d="M${f.l} ${f.b}H${f.r}"/>`;
    xs.forEach(v => { s += `<path d="M${r1(f.X(v))} ${f.b}v5" stroke="${INK}" stroke-width="1.1"/>` + T(f.X(v), f.b + 19, fmt ? fmt(v) : v, 'ch-tick', 'middle'); });
    return s;
  }
  const wrap = (f, p, body, label) => `<svg viewBox="0 0 ${f.W} ${f.H}" role="img" aria-label="${label}">${defs(p)}${body}</svg>`;
  // nearest item by x
  function nearest(arr, x, key) { let best = null, bd = Infinity; arr.forEach(p => { const d = Math.abs((key ? key(p) : p[0]) - x); if (d < bd) { bd = d; best = p; } }); return best; }

  /* ── CO2 over 800,000 years ── */
  function co2(o) {
    o = o || {};
    const p = id('co'), f = frame({ W: 640, H: 360, l: 54, r: 22, t: 34, b: 46, x: [D.co2[0][0], 2025], y: [150, 450] });
    const ice = D.co2.filter(q => q[0] < 1750), mod = D.co2.filter(q => q[0] >= 1750);
    const hi = ice.reduce((a, q) => q[1] > a[1] ? q : a), now = D.co2[D.co2.length - 1];
    let s = grid(f, [200, 300, 400], null, 'ppm');
    const ln = path(ice, f);
    s += `<path d="${ln}L${r1(f.X(ice[ice.length - 1][0]))},${f.b}L${r1(f.X(ice[0][0]))},${f.b}Z" fill="#b3c0c8" opacity=".5"/>`;
    s += `<path d="${ln}" fill="none" stroke="#3f5d7b" stroke-width="1.6" stroke-linejoin="round" filter="url(#${p}N)"/>`;
    if (!o.hideModern) {
      s += `<path d="M${r1(f.X(mod[0][0]))} ${r1(f.Y(mod[0][1]))}V${r1(f.Y(now[1]))}" stroke="${RED}" stroke-width="4" stroke-linecap="round" filter="url(#${p}N)"/>`;
      s += `<circle cx="${r1(f.X(now[0]))}" cy="${r1(f.Y(now[1]))}" r="5" fill="${RED}" stroke="#fffdf6" stroke-width="2"/>` + T(f.X(now[0]) - 12, f.Y(now[1]) + 5, `${now[0]}: ${Math.round(now[1])} ppm`, 'ch-big', 'end');
    } else {
      s += `<path d="M${r1(f.X(2025))} ${f.t + 4}V${f.b}" stroke="${RED}" stroke-width="1.4" stroke-dasharray="4 4"/>` + T(f.X(2025) - 6, f.t + 14, 'today: ?', 'ch-big', 'end');
    }
    if (!o.hideCeiling) {
      s += `<path d="M${f.l} ${r1(f.Y(hi[1]))}H${f.r}" stroke="#86433d" stroke-width="1.4" stroke-dasharray="6 5"/>` + T(f.l + 6, f.Y(hi[1]) - 8, `Highest level in the ice-core record: ${Math.round(hi[1])} ppm`, 'ch-ann');
    }
    s += xaxis(f, [-800000, -600000, -400000, -200000, 2025], v => v > 0 ? 'today' : (-v).toLocaleString());
    s += T((f.l + f.r) / 2, f.H - 6, 'years ago', 'ch-lab', 'middle');
    const read = q => ({ x: q[0], y: q[1], label: (q[0] < 0 ? Math.round(-q[0] / 1000).toLocaleString() + ',000 years ago' : q[0]) + ': ' + Math.round(q[1]) + ' ppm' });
    return {
      svg: wrap(f, p, s, 'Atmospheric carbon dioxide over the last 800,000 years'), f,
      pts: D.co2.map(read), hit: x => read(nearest(D.co2, f.ix(x))),
      mark: (t) => ({ x: f.X(t.x), y: f.Y(t.y) }),
    };
  }

  /* ── yearly fossil CO2 emissions ── */
  function emis() {
    const p = id('em'), f = frame({ W: 640, H: 340, l: 50, r: 22, t: 30, b: 42, x: [1750, 2024], y: [0, 42] });
    let s = grid(f, [10, 20, 30, 40], null, 'billion t');
    const ln = path(D.emis, f);
    s += `<path d="${ln}L${f.r},${f.b}L${f.l},${f.b}Z" fill="#c58b72" opacity=".42"/>`;
    s += `<path d="${ln}" fill="none" stroke="#86433d" stroke-width="2.3" stroke-linejoin="round" filter="url(#${p}N)"/>`;
    s += xaxis(f, [1750, 1800, 1850, 1900, 1950, 2000]);
    const read = q => { return { x: q[0], y: q[1], label: q[0] + ': ' + q[1].toFixed(1) + ' billion t' }; };
    return { svg: wrap(f, p, s, 'Yearly carbon dioxide emissions from fossil fuels and industry, 1750 to 2024'), f,
      pts: D.emis.map(read), hit: x => read(nearest(D.emis, f.ix(x))),
      mark: t => ({ x: f.X(t.x), y: f.Y(t.y) }) };
  }

  /* ── temperature anomaly bars ── */
  function temp(o) {
    o = o || {};
    const p = id('tp'), d = D.temp, f = frame({ W: 700, H: 340, l: 58, r: 20, t: 26, b: 40, x: [d[0][0] - .5, d[d.length - 1][0] + .5], y: [-0.5, 1.75] });
    const vmin = Math.min(...d.map(q => q[1])), vmax = Math.max(...d.map(q => q[1])), bw = (f.r - f.l) / d.length;
    let s = grid(f, [-0.5, 0.5, 1, 1.5], v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '°');
    d.forEach(q => { const y = f.Y(Math.max(q[1], 0)), h = Math.abs(f.Y(q[1]) - f.Y(0)); s += `<rect x="${r1(f.X(q[0]) - bw * .38)}" y="${r1(y)}" width="${r1(bw * .76)}" height="${r1(Math.max(h, .6))}" fill="${stripe((q[1] - vmin) / (vmax - vmin))}"/>`; });
    s += `<path d="M${f.l} ${r1(f.Y(0))}H${f.r}" stroke="${INK}" stroke-width="1.4"/>` + T(f.l + 4, f.Y(0) + 15, '1861–1890 average', 'ch-ann');
    if (!o.noParis) s += `<path d="M${f.l} ${r1(f.Y(1.5))}H${f.r}" stroke="#86433d" stroke-width="1.3" stroke-dasharray="7 5"/>` + T(f.l + 4, f.Y(1.5) - 6, '1.5 °C', 'ch-ann');
    s += xaxis(f, [1850, 1875, 1900, 1925, 1950, 1975, 2000, 2025]);
    const read = q => { return { x: q[0], y: q[1], label: q[0] + ': ' + (q[1] >= 0 ? '+' : '−') + Math.abs(q[1]).toFixed(2) + ' °C' }; };
    return { svg: wrap(f, p, s, 'Global average temperature each year, 1850 to 2025, compared with 1861 to 1890'), f,
      pts: d.map(read), hit: x => read(nearest(d, f.ix(x))),
      mark: t => ({ x: f.X(t.x), y: f.Y(Math.max(t.y, 0)) - 2 }) };
  }

  /* ── Maricopa County heat deaths ── */
  function phx() {
    const p = id('px'), d = D.phx, f = frame({ W: 640, H: 330, l: 50, r: 16, t: 26, b: 38, x: [d[0][0] - .5, d[d.length - 1][0] + .5], y: [0, 700] });
    const bw = (f.r - f.l) / d.length;
    let s = grid(f, [200, 400, 600], null, 'deaths');
    d.forEach(q => { s += `<rect x="${r1(f.X(q[0]) - bw * .33)}" y="${r1(f.Y(q[1]))}" width="${r1(bw * .66)}" height="${r1(f.b - f.Y(q[1]))}" rx="2" fill="#b3c0c8" filter="url(#${p}W)"/>`; });
    s += `<path class="ch-axis" d="M${f.l} ${f.b}H${f.r}"/>`;
    d.forEach(q => { s += T(f.X(q[0]), f.b + 18, q[0] === d[0][0] || q[0] === d[d.length - 1][0] ? q[0] : "'" + String(q[0]).slice(2), 'ch-tick', 'middle'); });
    const read = q => { return { x: q[0], y: q[1], label: q[0] + ': ' + q[1] + ' deaths' }; };
    return { svg: wrap(f, p, s, 'Heat-related deaths in Maricopa County each year, 2014 to 2025'), f,
      pts: d.map(read), hit: x => read(nearest(d, f.ix(x))),
      mark: t => ({ x: f.X(t.x), y: f.Y(t.y) }) };
  }

  /* ── 485 million years of global temperature (PhanDA) ── */
  function phanda() {
    const p = id('pd'), d = D.phanda.slice().sort((a, b) => b[0] - a[0]), f = frame({ W: 660, H: 340, l: 50, r: 20, t: 26, b: 44, x: [-485, 0], y: [8, 42] });
    const pts = d.map(q => [-q[0], q[2]]), band = d.map(q => [-q[0], q[3]]).concat(d.slice().reverse().map(q => [-q[0], q[1]]));
    let s = grid(f, [10, 20, 30, 40], v => v + '°', '°C');
    s += `<path d="${path(band, f)}Z" fill="#c58b72" opacity=".28"/>`;
    s += `<path d="${path(pts, f)}" fill="none" stroke="#86433d" stroke-width="2.2" stroke-linejoin="round" filter="url(#${p}N)"/>`;
    s += xaxis(f, [-400, -300, -200, -100, 0], v => v ? (-v) + ' Myr' : 'today');
    s += T((f.l + f.r) / 2, f.H - 6, 'millions of years ago', 'ch-lab', 'middle');
    const read = q => { return { x: -q[0], y: q[2], age: q[0], label: (q[0] < 1 ? Math.round(q[0] * 1000) + ' thousand years ago' : Math.round(q[0]) + ' million years ago') + ': about ' + Math.round(q[2]) + ' °C' }; };
    return { svg: wrap(f, p, s, 'Global average surface temperature over the last 485 million years'), f,
      pts: d.map(read), hit: x => read(nearest(d, -f.ix(x))),
      mark: t => ({ x: f.X(t.x), y: f.Y(t.y) }) };
  }

  /* ── seawater pH at Station ALOHA ── */
  function ph() {
    const p = id('ph'), f = frame({ W: 660, H: 320, l: 54, r: 18, t: 22, b: 40, x: [1988.5, 2025.5], y: [8.0, 8.16] });
    let s = grid(f, [8.04, 8.08, 8.12, 8.16], v => v.toFixed(2), 'pH');
    D.phPts.forEach(q => { s += `<circle cx="${r1(f.X(q[0]))}" cy="${r1(f.Y(q[1]))}" r="2.4" fill="#7f97ad" opacity=".55"/>`; });
    s += `<path d="${path(D.phAvg, f)}" fill="none" stroke="${RED}" stroke-width="3" stroke-linejoin="round" filter="url(#${p}N)"/>`;
    s += xaxis(f, [1990, 2000, 2010, 2020]);
    return { svg: wrap(f, p, s, 'Surface seawater pH at Station ALOHA, 1989 to 2024'), f };
  }

  /* ── donut: share of the extra heat by gas ── */
  const GASES = [['Carbon dioxide (CO₂)', 66, '#86433d'], ['Methane (CH₄)', 16, '#c58b72'], ['Halocarbons', 12, '#7f97ad'], ['Nitrous oxide (N₂O)', 6, '#d6b29a']];
  function donut(o) {
    o = o || {};
    const p = id('dn'), W = 600, H = 300, cx = 160, cy = 150, R = 120, r = 70;
    let a0 = -Math.PI / 2, s = '';
    const segs = GASES.map(g => { const a1 = a0 + g[1] / 100 * Math.PI * 2, seg = { name: g[0], v: g[1], c: g[2], a0, a1 }; a0 = a1; return seg; });
    const arc = (sg) => { const L = sg.a1 - sg.a0 > Math.PI ? 1 : 0, P = (a, rr) => [cx + rr * Math.cos(a), cy + rr * Math.sin(a)].map(r1).join(',');
      return `M${P(sg.a0, R)}A${R},${R} 0 ${L} 1 ${P(sg.a1, R)}L${P(sg.a1, r)}A${r},${r} 0 ${L} 0 ${P(sg.a0, r)}Z`; };
    segs.forEach((sg, i) => { s += `<path d="${arc(sg)}" fill="${sg.c}" stroke="#fffdf6" stroke-width="2" data-seg="${i}"/>`; });
    s += `<text x="${cx}" y="${cy - 4}" text-anchor="middle" style="font:900 22px Merriweather,serif;fill:${INK}">3.54</text><text x="${cx}" y="${cy + 16}" text-anchor="middle" class="ch-tick">W/m² of extra heat</text>`;
    segs.forEach((sg, i) => { const y = 70 + i * 48; s += `<rect x="320" y="${y - 12}" width="16" height="16" rx="3" fill="${sg.c}"/>` + T(346, y + 1, sg.name, 'ch-lab') + (o.hideValues ? '' : T(346, y + 19, sg.v + '% of the extra heat', 'ch-tick')); });
    return { svg: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Donut chart of the extra heat trapped by each greenhouse gas">${defs(p)}${s}</svg>`, f: null, segs,
      hitXY: (x, y) => { const dx = x - cx, dy = y - cy, rr = Math.hypot(dx, dy); if (rr < r - 4 || rr > R + 6) return null; let a = Math.atan2(dy, dx); if (a < -Math.PI / 2) a += Math.PI * 2;
        const i = segs.findIndex(sg => a >= sg.a0 && a < sg.a1); return i < 0 ? null : { i, label: segs[i].name + (o.hideValues ? '' : ': ' + segs[i].v + '%') }; } };
  }


  /* ── Chapter 12 and 13 charts (data from js/data-ch12.js and js/data-ch13.js, read when the chart is drawn) ── */
  const pct = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v)) + '%';
  const at = (arr, yr) => { const q = arr.find(r => r[0] === yr); return q ? q[1] : null; };
  const legendRow = (f, items, y) => { let x = f.l, s = ''; items.forEach(([name, c, dash]) => { s += `<path d="M${x} ${y - 4}h18" stroke="${c}" stroke-width="3"${dash ? ' stroke-dasharray="5 3"' : ''}/>` + T(x + 24, y, name, 'ch-tick'); x += 34 + name.length * 6.6; }); return s; };

  // cereal production, yield, land and population, % change since 1961 (FAO via OWID); o.where: 'world' (default) or 'usa'
  function cereal(o) {
    o = o || {};
    const C = window.CH12_DATA.cereal[o.where || 'world'], p = id('ce'), f = frame({ W: 680, H: 350, l: 56, r: 112, t: 40, b: 40, x: [1961, 2024], y: [-50, 300] });
    const S = [['Production', 'prod', '#2f5233'], ['Yield', 'yld', GOLD], ['Population', 'pop', NAVY, 1], ['Land used', 'land', RED]];
    let s = grid(f, [-50, 0, 50, 100, 150, 200, 250, 300], pct) + `<path d="M${f.l} ${r1(f.Y(0))}H${f.r}" stroke="${INK}" stroke-width="1.2"/>`;
    const ends = [];
    S.forEach(([name, k, c, dash]) => { const d = C[k], last = d[d.length - 1];
      s += `<path d="${path(d, f)}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linejoin="round"${dash ? ' stroke-dasharray="6 4"' : ''}/>`;
      ends.push([f.Y(last[1]) + 4, `${name} ${pct(last[1])}`]); });
    if (!o.hideEnds) { ends.sort((a, b) => a[0] - b[0]); for (let i = 1; i < ends.length; i++) ends[i][0] = Math.max(ends[i][0], ends[i - 1][0] + 15); ends.forEach(e => { s += T(f.r + 6, e[0], e[1], 'ch-tick'); }); }
    s += xaxis(f, [1961, 1980, 2000, 2024]) + legendRow(f, S.map(x => [x[0], x[2], x[3]]), 18);
    const yrs = C.prod.map(q => q[0]);
    const read = yr => { const v = k => at(C[k], yr); return { x: yr, y: v('prod'), label: `${yr}: production ${pct(v('prod'))}, yield ${pct(v('yld'))}, land ${pct(v('land'))}` + (v('pop') !== null ? `, population ${pct(v('pop'))}` : '') }; };
    return { svg: wrap(f, p, s, `Change in cereal production, yield, land used and population since 1961, ${o.where === 'usa' ? 'United States' : 'world'}`), f,
      pts: yrs.map(read), hit: x => read(nearest(yrs, f.ix(x), v => v)),
      mark: t => ({ x: f.X(t.x), y: f.Y(t.y) }) };
  }

  // world population fed with and without synthetic nitrogen fertilizer, 1900-2023 (Erisman et al. 2008 via OWID)
  function fert() {
    const d = window.CH12_DATA.fert, p = id('fe'), f = frame({ W: 660, H: 340, l: 50, r: 20, t: 34, b: 40, x: [1900, 2023], y: [0, 8.5] });
    const lo = d.map(q => [q[0], q[1]]), hi = d.map(q => [q[0], q[1] + q[2]]);
    let s = grid(f, [0, 2, 4, 6, 8], v => v ? v + ' bn' : '0');
    s += `<path d="${path(hi, f)}${path(lo.slice().reverse(), f).replace('M', 'L')}Z" fill="#6f8f2f" opacity=".75"/>`;
    s += `<path d="${path(lo, f)}L${r1(f.X(2023))},${f.b}L${f.l},${f.b}Z" fill="#d9cfb3"/>` + `<path d="${path(hi, f)}" fill="none" stroke="${INK}" stroke-width="1.4"/>`;
    s += T(f.X(1975), f.Y(1.6), 'Fed without it', 'ch-lab', 'middle') + T(f.X(2008), f.Y(5.2), 'Fed by synthetic nitrogen', 'ch-lab', 'middle') + xaxis(f, [1900, 1925, 1950, 1975, 2000, 2023]);
    const read = q => { const tot = q[1] + q[2];
        return { x: q[0], y: tot, label: `${q[0]}: ${tot.toFixed(2)} bn people; ${q[2].toFixed(2)} bn fed by synthetic N (${Math.round(q[2] / tot * 100)}%)` }; };
    return { svg: wrap(f, p, s, 'World population fed with and without synthetic nitrogen fertilizer, 1900 to 2023'), f,
      pts: d.map(read), hit: x => read(nearest(d, f.ix(x))),
      mark: t => ({ x: f.X(t.x), y: f.Y(t.y) }) };
  }

  // meat supply per person vs GDP per person, 2023 (log x), one dot per country (FAO and World Bank via OWID)
  const REGIONS = { Africa: '#c4952c', Asia: '#b5533a', Europe: '#4f6f8a', 'North America': '#2f5233', 'South America': '#7fa043', Oceania: '#8a6446' };
  function meat() {
    const d = window.CH12_DATA.meat, p = id('me'), L = Math.log10, f = frame({ W: 680, H: 370, l: 54, r: 20, t: 40, b: 46, x: [L(900), L(140000)], y: [0, 160] });
    let s = grid(f, [0, 40, 80, 120, 160], v => v + ' kg');
    s += `<path d="M${f.l} ${r1(f.Y(45))}H${f.r}" stroke="${INK}" stroke-width="1.2" stroke-dasharray="6 5"/>` + T(f.l + 6, f.Y(45) - 6, 'world average, 45 kg', 'ch-ann');
    d.forEach(q => { s += `<circle cx="${r1(f.X(L(q[2])))}" cy="${r1(f.Y(q[1]))}" r="4.2" fill="${REGIONS[q[3]] || GOLD}" opacity=".85" stroke="#fffdf6" stroke-width=".8"/>`; });
    s += xaxis(f, [1000, 3000, 10000, 30000, 100000].map(L), v => '$' + Math.round(Math.pow(10, v)).toLocaleString()) + T((f.l + f.r) / 2, f.H - 6, 'GDP per person (log scale)', 'ch-lab', 'middle');
    let lx = f.l; Object.entries(REGIONS).forEach(([n, c]) => { s += `<circle cx="${lx + 5}" cy="14" r="5" fill="${c}"/>` + T(lx + 14, 18, n, 'ch-tick'); lx += 26 + n.length * 6.4; });
    const read = q => ({ x: L(q[2]), y: q[1], label: `${q[0]}: ${Math.round(q[1])} kg per person, $${q[2].toLocaleString()}` });
    return { svg: wrap(f, p, s, 'Meat supply per person against GDP per person, 2023, one dot per country'), f,
      names: 1, pts: d.slice().sort((a, b) => a[2] - b[2]).map(read),
      hit: (x, y) => { let best = d[0], bd = Infinity; d.forEach(q => { const dd = Math.hypot(f.X(L(q[2])) - x, y === undefined ? 0 : f.Y(q[1]) - y); if (dd < bd) { bd = dd; best = q; } });
        return read(best); },
      mark: t => ({ x: f.X(t.x), y: f.Y(t.y) }) };
  }

  // share of U.S. energy by source, 1850-2025 (EIA Monthly Energy Review and Appendix D1)
  const FUELS = [['Wood', '#8a6446'], ['Coal', '#3e4a52'], ['Petroleum', '#a24a2c'], ['Natural gas', '#c9a24a'], ['Nuclear & renewables', '#4f7488']];
  function energy() {
    const d = window.CH13_DATA.energy.map(q => { const t = q.slice(1).reduce((a, b) => a + b, 0); return [q[0]].concat(q.slice(1).map(v => v / t * 100)); });
    const p = id('en'), f = frame({ W: 680, H: 350, l: 50, r: 20, t: 40, b: 40, x: [1850, 2025], y: [0, 100] });
    let s = '', base = d.map(q => [q[0], 0]);
    FUELS.forEach(([n, c], k) => { const top = d.map((q, i) => [q[0], base[i][1] + q[k + 1]]);
      s += `<path d="${path(top, f)}${path(base.slice().reverse(), f).replace('M', 'L')}Z" fill="${c}" opacity=".88"/>`; base = top; });
    s += grid(f, [0, 25, 50, 75, 100], v => v + '%') + xaxis(f, [1850, 1875, 1900, 1925, 1950, 1975, 2000, 2025]);
    let lx = f.l; FUELS.forEach(([n, c]) => { s += `<rect x="${lx}" y="8" width="12" height="12" rx="2" fill="${c}"/>` + T(lx + 17, 18, n, 'ch-tick'); lx += 28 + n.length * 6.4; });
    const read = q => { const r = v => Math.round(v);
        return { x: q[0], y: 100 - q[5], label: `${q[0]}: wood ${r(q[1])}%, coal ${r(q[2])}%, petroleum ${r(q[3])}%, gas ${r(q[4])}%, other ${r(q[5])}%` }; };
    return { svg: wrap(f, p, s, 'Share of U.S. energy from wood, coal, petroleum, natural gas, and nuclear and renewables, 1850 to 2025'), f,
      pts: d.map(read), hit: x => read(nearest(d, f.ix(x))),
      mark: t => ({ x: f.X(t.x), y: f.Y(t.y) }) };
  }

  // world proved oil reserves (bars) and oil burned each year, 1980-2020 (BP 2021; Energy Institute via OWID); o.noRP hides years left
  function oil(o) {
    o = o || {};
    const d = window.CH13_DATA.oil, p = id('oi'), f = frame({ W: 680, H: 340, l: 62, r: 20, t: 30, b: 40, x: [1979.4, 2020.6], y: [0, 1900] }), bw = (f.r - f.l) / d.length;
    let s = grid(f, [0, 500, 1000, 1500], v => v.toLocaleString()) + T(4, f.t - 10, 'billion barrels', 'ch-tick');
    d.forEach(q => { s += `<rect x="${r1(f.X(q[0]) - bw * .36)}" y="${r1(f.Y(q[1]))}" width="${r1(bw * .72)}" height="${r1(f.b - f.Y(q[1]))}" fill="#3e4a52" opacity=".8"/>`; });
    s += xaxis(f, [1980, 1990, 2000, 2010, 2020]) + T(f.l + 8, f.t + 14, 'Proved oil reserves at the end of each year', 'ch-ann');
    const read = q => { return { x: q[0], y: q[1], label: `${q[0]}: reserves ${Math.round(q[1]).toLocaleString()} bn bbl, use ${q[2].toFixed(1)} bn bbl a year` + (o.noRP ? '' : `, ${Math.round(q[1] / q[2])} years left`) }; };
    return { svg: wrap(f, p, s, 'World proved oil reserves each year, 1980 to 2020'), f,
      pts: d.map(read), hit: x => read(nearest(d, f.ix(x))),
      mark: t => ({ x: f.X(t.x), y: f.Y(t.y) }) };
  }

  /* ── small multiples for the resources panel ── */
  function mini(kind) {
    if (kind === 'co2') return co2().svg;
    if (kind === 'temp') return temp().svg;
    if (kind === 'emis') return emis().svg;
    if (kind === 'phx') return phx().svg;
    if (kind === 'phanda') return phanda().svg;
    if (kind === 'ph') return ph().svg;
    if (kind === 'donut') return donut().svg;
    if (['cereal', 'fert', 'meat', 'energy', 'oil'].includes(kind)) return ({ cereal, fert, meat, energy, oil })[kind]().svg;
    return '';
  }

  return { D, STRIPES, stripe, mix, frame, defs, T, path, grid, xaxis, co2, emis, temp, phx, phanda, ph, donut, GASES, cereal, fert, meat, energy, oil, mini, id, r1 };
})();
