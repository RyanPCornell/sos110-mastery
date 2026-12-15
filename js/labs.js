/* SOS 110 Mastery: animated labs for the `lab` problem type (see docs/BANK-FORMAT.md).
   Each lab is a small, illustrative model drawn as a living SVG scene. mount(stage, q, env) draws it and returns
     { set(vals)   the student moved a control (vals = { controlId: value })
       frame(dt)   advance the animation by dt seconds (called about 60 times a second)
       read()      one line of HTML for the live readout under the scene }
   env = { calm: true if the student prefers reduced motion (skip particles, finish runs at once), act: an element for
   the lab's own buttons (Run, Reset), changed(): tell the question its state changed }.
   The numbers are teaching models, labelled as such in each problem; their sources are cited in the explanations. */
window.MB_LABS = (function () {
  const INK = '#3b3222', RED = '#a8483f', NAVY = '#2c3c50', SEA = '#4f7488', GOLD = '#8a6a2f', GRN = '#2f7a40', CREAM = '#fffdf6';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, b, t) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, '0')).join(''); };
  const fmt = (v, d = 0) => v.toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d });
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function svg(stage, W, H, label, body) { stage.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${body}</svg>`; return stage.firstChild; }
  const $ = (s, el) => el.querySelector(s);
  // n reusable shapes inside group g, made from an SVG string
  function pool(g, n, html) { g.innerHTML = Array.from({ length: n }, () => html).join(''); return Array.from(g.children); }
  const T = (x, y, t, cls = 'ch-tick', a = 'start', extra = '') => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${a}" ${extra}>${t}</text>`;
  function buttons(env, list) { env.act.innerHTML = list.map(([k, t]) => `<button type="button" class="btn ghost sm" data-lab="${k}">${t}</button>`).join(''); return k => $(`[data-lab="${k}"]`, env.act); }
  const at = (e, x, y, r = 0, k = 1) => e.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})${r ? ` rotate(${r.toFixed(1)})` : ''}${k !== 1 ? ` scale(${k.toFixed(3)})` : ''}`);

  /* shared drawing pieces */
  const grad = (id, stops, v = true) => `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
  const shadow = id => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.6" flood-color="#3b3222" flood-opacity=".22"/></filter>`;
  const glow = (id, c) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity=".85"/><stop offset=".45" stop-color="${c}" stop-opacity=".35"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  const sun = (x, y, r, id) => `<circle cx="${x}" cy="${y}" r="${r * 2.4}" fill="url(#${id})"/><circle cx="${x}" cy="${y}" r="${r}" fill="#f4c752"/><circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .45}" fill="#fbe3a0" opacity=".7"/>`;
  const cloud = `<g opacity=".9"><ellipse cx="0" cy="0" rx="22" ry="7" fill="#fffdf6"/><ellipse cx="-8" cy="-5" rx="10" ry="8" fill="#fffdf6"/><ellipse cx="7" cy="-6" rx="12" ry="9" fill="#fffdf6"/></g>`;
  // a fish facing right, about 22 px long, with a shaded body, fin, gill line and eye
  const fishArt = (body, belly, id) => `<g><path d="M-11 0l-6 -6q2 6 0 12z" fill="${body}"/><path d="M-11 0q9 -9 20 -2q3 2 3 2q0 0 -3 2q-11 7 -20 -2z" fill="url(#${id})" stroke="${mix(body, '#000000', .35)}" stroke-width=".6"/><path d="M-3 -5q4 -4 8 -1" fill="${body}"/><path d="M5 -3q-1 3 0 6" stroke="${mix(body, '#000000', .3)}" stroke-width=".6" fill="none"/><circle cx="8.6" cy="-1.2" r="1.3" fill="#fffdf6"/><circle cx="8.9" cy="-1.2" r=".7" fill="#1d1a16"/><path d="M-8 1.5q8 3 17 0" stroke="${belly}" stroke-width="1.2" fill="none" opacity=".7"/></g>`;
  const fishGrad = (id, top, bot) => grad(id, [[0, top], [.55, mix(top, bot, .5)], [1, bot]]);
  // a chart frame: background, grid, ticks and labels
  function frame(px, py, pw, ph, xs, ys, X, Y, xl, yl, yfmt = v => v) {
    return `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="3" fill="${CREAM}" stroke="${INK}" stroke-width="1.1"/>
      ${ys.map(v => `<path d="M${px} ${Y(v)}h${pw}" stroke="${INK}" stroke-opacity=".1"/>` + T(px - 6, Y(v) + 4, yfmt(v), 'ch-tick', 'end')).join('')}
      ${xs.map(v => `<path d="M${X(v)} ${py}v${ph}" stroke="${INK}" stroke-opacity=".06"/><path d="M${X(v)} ${py + ph}v4" stroke="${INK}"/>` + T(X(v), py + ph + 16, v, 'ch-tick', 'middle')).join('')}
      ${T(px + pw / 2, py + ph + 32, xl, 'ch-tick', 'middle')}${T(px, py - 10, yl, 'ch-lab')}`;
  }

  /* ── Chapter 10: a fishery as a stock with flows (illustrative; the northern cod story) ──
     stock N (thousand tonnes), logistic growth 0.5·N·(1 − N/1000), minus the catch. Starts at 600. Collapse below 100. */
  function fishery(stage, q, env) {
    const W = 640, H = 300, YRS = 50, cx = 352, cy = 34, cw = 270, ch = 200, X = t => cx + cw * t / YRS, Y = n => cy + ch * (1 - n / 1000), SEA0 = 74;
    let C = q.controls[0].start, N = 600, yr = 0, run = false, done = '', hist = [[0, 600]];
    const s = svg(stage, W, H, 'A sea with fish and fishing boats, and a chart of the fish stock over 50 years',
      `<defs>${grad('fsSky', [[0, '#e9eef0'], [1, '#f7efdc']])}${grad('fsSea', [[0, '#8fb9cf'], [.45, '#4d7a92'], [1, '#22404f']])}${glow('fsSun', '#f4c752')}
        ${grad('fsRay', [[0, '#ffffff', .22], [1, '#ffffff', 0]])}${grad('fsArea', [[0, NAVY, .22], [1, NAVY, .02]])}${fishGrad('fsFish', '#7f98a6', '#e8e4d6')}${grad('fsHull', [[0, '#9a6f4a'], [1, '#5e4129']])}
        <clipPath id="fsClip"><rect x="10" y="${SEA0}" width="300" height="212" rx="0"/></clipPath>${shadow('fsSh')}</defs>
      <rect x="10" y="10" width="300" height="276" rx="7" fill="url(#fsSky)"/>${sun(262, 34, 11, 'fsSun')}<g data-clouds></g>
      <path d="M10 ${SEA0}h300v204q0 8 -8 8h-284q-8 0 -8 -8z" fill="url(#fsSea)"/>
      <g clip-path="url(#fsClip)"><g data-rays></g>
        <path d="M10 270q30 -14 60 -6t70 -4t80 6t90 -8v30h-300z" fill="#6e5f47"/><path d="M10 276q40 -8 90 -2t110 -2t100 0v16h-300z" fill="#52473a"/>
        ${[[40, 268, 9], [130, 266, 6], [250, 269, 11], [205, 271, 5]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r * 1.4}" ry="${r}" fill="#7d7160" stroke="#4a4034" stroke-width=".8"/>`).join('')}
        <g data-kelp></g><g data-fish></g></g>
      <path data-wave fill="none" stroke="#eef5f8" stroke-width="2" stroke-linecap="round"/>
      <g data-boats filter="url(#fsSh)"></g>
      ${frame(cx, cy, cw, ch, [0, 10, 20, 30, 40, 50], [0, 250, 500, 750, 1000], X, Y, 'years', 'Fish stock (thousand tonnes)')}
      <rect x="${cx}" y="${Y(100)}" width="${cw}" height="${Y(0) - Y(100)}" fill="${RED}" opacity=".07"/>
      <path d="M${cx} ${Y(100)}h${cw}" stroke="${RED}" stroke-dasharray="5 4"/>${T(cx + cw - 4, Y(100) - 5, 'collapse: fishery closes', 'ch-tick', 'end', `style="fill:${RED}"`)}
      <path data-area fill="url(#fsArea)"/><path data-line fill="none" stroke="${NAVY}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
      <circle data-halo r="10" fill="${NAVY}" opacity=".15"/><circle data-dot r="5" fill="${NAVY}" stroke="${CREAM}" stroke-width="2"/>`);
    const R = rng(7);
    const clouds = pool($('[data-clouds]', s), 3, cloud).map((e, i) => ({ e, x: 40 + i * 95 + R() * 30, y: 24 + R() * 22, v: 3 + R() * 3, k: .7 + R() * .4 }));
    const rays = pool($('[data-rays]', s), 4, `<path d="M0 0l26 0l-40 200l-30 0z" fill="url(#fsRay)"/>`).map((e, i) => ({ e, x: 50 + i * 72, ph: R() * 6 }));
    const kelp = pool($('[data-kelp]', s), 7, `<path stroke="#3f6a3a" stroke-width="3" fill="none" stroke-linecap="round"/>`).map((e, i) => ({ e, x: 24 + i * 44 + R() * 14, h: 40 + R() * 50, ph: R() * 6 }));
    const fish = pool($('[data-fish]', s), 36, fishArt('#62808f', '#f1ece0', 'fsFish'))
      .map((e, i) => ({ e, x: 20 + R() * 280, y: 92 + R() * 160, v: 12 + R() * 14, ph: R() * 6, k: .65 + R() * .45, show: 1 }));
    const boats = pool($('[data-boats]', s), 5, `<g><path d="M14 6q14 34 2 78" stroke="#e6ddc8" stroke-width=".9" stroke-dasharray="2 3" fill="none"/><path d="M8 80l16 0l-4 12h-8z" fill="none" stroke="#e6ddc8" stroke-width=".8" opacity=".8"/>
      <path d="M-20 0h40l-7 10h-26z" fill="url(#fsHull)" stroke="${INK}" stroke-width="1"/><path d="M-20 0h40" stroke="#c8b08a" stroke-width="1.4"/><rect x="-12" y="-9" width="11" height="9" fill="#e9e1cd" stroke="${INK}" stroke-width=".9"/><rect x="-10" y="-7" width="3" height="3" fill="#8fb9cf"/>
      <path d="M4 0v-22M4 -21l13 16" stroke="${INK}" stroke-width="1.1"/><path d="M4 -22l7 2.5l-7 2.5z" fill="${RED}"/></g>`);
    const btn = buttons(env, [['run', '▶ Run 50 years'], ['reset', 'Reset']]);
    const reset = () => { N = 600; yr = 0; run = false; done = ''; hist = [[0, 600]]; draw(); };
    btn('run').onclick = () => { if (run) return; if (yr >= YRS || done) reset(); run = true; if (env.calm) while (run) step(0.1); };
    btn('reset').onclick = reset;
    function step(dt) {
      for (let k = 0; k < Math.round(dt / 0.1) || k < 1; k++) {
        N += 0.1 * (0.5 * N * (1 - N / 1000) - C); yr += 0.1;
        if (N < 100) { N = Math.max(N, 0); run = false; done = `The stock collapsed in year ${Math.ceil(yr)}: the fishery closes.`; break; }
        if (yr >= YRS - 1e-9) { yr = YRS; run = false; done = `After ${YRS} years the stock holds at about ${fmt(N)} thousand tonnes.`; break; }
      }
      hist.push([yr, N]); draw(); env.changed();
    }
    function draw() {
      const pts = hist.map(([t, n]) => `${X(t).toFixed(1)} ${Y(Math.max(0, n)).toFixed(1)}`);
      $('[data-line]', s).setAttribute('d', 'M' + pts.join('L'));
      $('[data-area]', s).setAttribute('d', `M${X(0)} ${Y(0)}L` + pts.join('L') + `L${X(yr).toFixed(1)} ${Y(0)}z`);
      ['[data-dot]', '[data-halo]'].forEach(k => { const d = $(k, s); d.setAttribute('cx', X(yr)); d.setAttribute('cy', Y(Math.max(0, N))); });
    }
    let acc = 0, t = 0; draw();
    return {
      set(v) { C = v.catch; reset(); },
      frame(dt) {
        t += dt; if (run) { acc += dt * 8; while (acc >= 0.1 && run) { acc -= 0.1; step(0.1); } }
        const m = env.calm ? 0 : 1, shown = Math.round(36 * clamp(N / 1000, 0, 1)), nb = C <= 0 ? 0 : Math.min(5, Math.ceil(C / 40));
        $('[data-wave]', s).setAttribute('d', 'M10 ' + SEA0 + Array.from({ length: 31 }, (_, i) => `L${10 + i * 10} ${(SEA0 + Math.sin(i * .9 + t * 2 * m) * 1.6).toFixed(1)}`).join(''));
        clouds.forEach(c => { c.x += c.v * dt * m; if (c.x > 330) c.x = -10; at(c.e, c.x, c.y, 0, c.k); });
        rays.forEach(r => { at(r.e, r.x + Math.sin(t * .4 + r.ph) * 8 * m, SEA0); r.e.setAttribute('opacity', (.55 + .45 * Math.sin(t * .7 + r.ph) * m).toFixed(2)); });
        kelp.forEach(k => { const sw = Math.sin(t * 1.1 + k.ph) * 7 * m; k.e.setAttribute('d', `M${k.x} 280q${-6 + sw / 2} ${-k.h / 2} ${sw} ${-k.h}`); });
        fish.forEach((f, i) => { f.show += ((i < shown ? 1 : 0) - f.show) * Math.min(1, dt * 3);
          f.x += f.v * dt * m; if (f.x > 320) f.x = 0;
          at(f.e, f.x, f.y + Math.sin(t * 1.6 + f.ph) * 3, Math.cos(t * 1.6 + f.ph) * 6 * m, f.k); f.e.setAttribute('opacity', f.show.toFixed(2)); });
        boats.forEach((b, i) => { const x = 40 + i * 58 + Math.sin(t * .8 + i) * 4 * m; at(b, x, SEA0 - 8 + Math.sin(t * 2 + i) * 1.5 * m, Math.sin(t * 1.7 + i) * 2.5 * m); b.setAttribute('opacity', i < nb ? 1 : 0); });
      },
      read: () => `Catch <b>${C}</b> thousand tonnes a year · year <b>${Math.floor(yr + 1e-6)}</b> · stock <b>${fmt(Math.max(0, N))}</b> thousand tonnes` + (done ? `<br>${done}` : run ? '' : yr ? '' : '<br>Press Run to watch 50 years go by.'),
    };
  }

  /* ── Chapter 10: a shallow lake that tips between clear and murky (illustrative; Scheffer et al. 2001) ──
     algae x: dx/dt = a − 0.8·x + x⁸/(1 + x⁸), where a = load ÷ 100. Flips up near load 51, back down only below about 14. */
  function lake(stage, q, env) {
    const W = 640, H = 300, px = 400, py = 40, pw = 224, ph = 190, LX = a => px + pw * a / 80, TOP = 2.5, LY = x => py + ph * (1 - clamp(x, 0, TOP) / TOP);
    let aT = q.controls[0].start / 100, a = aT, x = 0, trail = [], t = 0;   // aT: the slider; a: the load the lake feels, gliding to it
    for (let i = 0; i < 4000; i++) x += 0.01 * (a - 0.8 * x + x ** 8 / (1 + x ** 8));        // start on the clear branch
    const LAKE = 'M34 96q146 -6 292 0q-10 60 -40 128q-106 40 -212 0q-30 -68 -40 -128z';
    const s = svg(stage, W, H, 'A shallow lake with plants, fish and algae, and a chart of algae against phosphorus load',
      `<defs>${grad('lkSky', [[0, '#e6edf0'], [1, '#f6efdd']])}${grad('lkClear', [[0, '#9cc7d9'], [1, '#3f6f84']])}${grad('lkMurk', [[0, '#9aa64a'], [1, '#4c5a22']])}
        ${grad('lkBank', [[0, '#93a866'], [1, '#6c7f45']])}${fishGrad('lkFish', '#c9893c', '#f2dfb6')}${glow('lkSun', '#f4c752')}<clipPath id="lkClip"><path d="${LAKE}"/></clipPath></defs>
      <rect x="10" y="10" width="350" height="276" rx="7" fill="url(#lkSky)"/>${sun(60, 38, 10, 'lkSun')}
      <path d="M10 80q40 -26 90 -12t90 -6t80 -14t90 10v40h-350z" fill="#b7c2a4" opacity=".7"/>
      <path d="M10 92q60 -10 120 -2t120 -4t110 4v194q0 0 -350 0z" fill="url(#lkBank)"/>
      ${[[22, 88, 14], [300, 86, 12], [340, 90, 16], [44, 92, 10]].map(([x, y, r]) => `<path d="M${x} ${y}v-${r}" stroke="#5a4a36" stroke-width="2.4"/><circle cx="${x}" cy="${y - r - r * .5}" r="${r * .75}" fill="#5f7d43"/><circle cx="${x - r * .35}" cy="${y - r - r * .2}" r="${r * .55}" fill="#6f8f4c"/>`).join('')}
      <path d="${LAKE}" fill="url(#lkClear)" stroke="#4a3d2c" stroke-width="1.4"/><path data-murk d="${LAKE}" fill="url(#lkMurk)" opacity="0"/>
      <g clip-path="url(#lkClip)"><path d="M60 212q120 34 240 0v40h-240z" fill="#6e5a3e"/><g data-plants></g><g data-algae></g><g data-fish></g><path data-scum fill="#7f9a2e" opacity="0"/><g data-glint></g></g>
      <g data-reeds></g>
      <rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="3" fill="${CREAM}" stroke="${INK}" stroke-width="1.1"/>
      <rect x="${px}" y="${py}" width="${pw}" height="${LY(1) - py}" fill="#7f9a2e" opacity=".07"/><rect x="${px}" y="${LY(1)}" width="${pw}" height="${py + ph - LY(1)}" fill="#4f8aa6" opacity=".07"/>
      ${[0, 20, 40, 60, 80].map(v => `<path d="M${LX(v)} ${py}v${ph}" stroke="${INK}" stroke-opacity=".06"/><path d="M${LX(v)} ${py + ph}v4" stroke="${INK}"/>` + T(LX(v), py + ph + 16, v, 'ch-tick', 'middle')).join('')}${T(px + pw / 2, py + ph + 32, 'phosphorus load', 'ch-tick', 'middle')}
      ${T(px, py - 10, 'Algae in the water', 'ch-lab')}${T(px - 6, LY(2), 'murky', 'ch-tick', 'end')}${T(px - 6, LY(0.3), 'clear', 'ch-tick', 'end')}
      <path data-trail fill="none" stroke="${GOLD}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" opacity=".85"/><circle data-halo r="11" opacity=".18"/><circle data-dot r="6" stroke="${CREAM}" stroke-width="2"/>`);
    const R = rng(11);
    const plants = pool($('[data-plants]', s), 13, `<g><path d="M0 0q-5 -22 0 -44q5 -14 1 -28" stroke="#3f6f3a" stroke-width="2" fill="none" stroke-linecap="round"/>
      ${[[-10, 4, -30], [-22, -3, 25], [-34, 3, -35], [-48, -2, 30], [-60, 2, -25]].map(([y, x, r]) => `<ellipse cx="${x + (r < 0 ? -6 : 6)}" cy="${y}" rx="7" ry="2.6" transform="rotate(${r} ${x} ${y})" fill="#5e8f45"/>`).join('')}</g>`)
      .map((e, i) => ({ e, x: 66 + i * 18 + R() * 8, y: 226 - Math.abs(i - 6) * 1.5 + R() * 6, k: .7 + R() * .45, ph: R() * 6 }));
    const algae = pool($('[data-algae]', s), 140, `<circle r="2.2"/>`).map(e => ({ e, x: 40 + R() * 280, y: 100 + R() * 120, v: 4 + R() * 6, ph: R() * 6, c: mix('#6f8f22', '#a2b83a', R()), r: 1.4 + R() * 1.8 }));
    algae.forEach(g => { g.e.setAttribute('fill', g.c); g.e.setAttribute('r', g.r.toFixed(1)); });
    const fish = pool($('[data-fish]', s), 7, fishArt('#b86f2c', '#f6e3bd', 'lkFish')).map(e => ({ e, x: 40 + R() * 260, y: 120 + R() * 70, v: 9 + R() * 10, ph: R() * 6, k: .6 + R() * .3 }));
    const glint = pool($('[data-glint]', s), 6, `<path d="M0 0h14" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round"/>`).map((e, i) => ({ e, x: 70 + i * 42, ph: R() * 6 }));
    $('[data-reeds]', s).innerHTML = [[36, 98], [48, 99], [312, 97], [322, 99], [330, 98]].map(([x, y], i) => `<path d="M${x} ${y}q${i % 2 ? 3 : -3} -18 ${i % 2 ? 1 : -2} -30" stroke="#55703a" stroke-width="1.6" fill="none"/><ellipse cx="${x + (i % 2 ? 1 : -2)}" cy="${y - 28}" rx="1.8" ry="5" fill="#6b4c2e"/>`).join('');
    const speed = () => Math.abs(a - 0.8 * x + x ** 8 / (1 + x ** 8)), state = () => speed() > 0.004 || Math.abs(a - aT) > 1e-9 ? 'changing' : x < 1 ? 'clear' : 'murky';
    return {
      set(v) { aT = v.load / 100; if (env.calm) a = aT; },
      frame(dt) {
        t += dt; const mo = env.calm ? 0 : 1, steps = env.calm ? 400 : Math.max(1, Math.round(dt * 240));
        // the load glides toward the slider (about 18 load units a second) while the lake keeps pace, so the gold line traces the
        // lake's real path; only a true tipping point shows as a sudden jump
        for (let i = 0; i < steps; i++) {
          if (env.calm) a = aT; else a += clamp(aT - a, -0.18 * dt / steps, 0.18 * dt / steps);
          x += (env.calm ? 0.02 : dt * 10 / steps) * (a - 0.8 * x + x ** 8 / (1 + x ** 8));
          const last = trail[trail.length - 1]; if (!last || Math.abs(last[0] - a) > 0.002 || Math.abs(last[1] - x) > 0.006) { trail.push([a, x]); if (trail.length > 4000) trail.shift(); }
        }
        const m = clamp((x - 0.7) / 0.55, 0, 1);
        $('[data-murk]', s).setAttribute('opacity', (m * .92).toFixed(2));
        $('[data-scum]', s).setAttribute('d', 'M30 96' + Array.from({ length: 31 }, (_, i) => `L${30 + i * 10} ${(96 + 3 + Math.sin(i * 1.3 + t * mo) * 2 * m + m * 3).toFixed(1)}`).join('') + 'L330 90L30 90z');
        $('[data-scum]', s).setAttribute('opacity', (m * .9).toFixed(2));
        plants.forEach(p => { at(p.e, p.x, p.y, Math.sin(t * 1.3 + p.ph) * 4 * mo, p.k * (1 - m * .25)); p.e.setAttribute('opacity', (1 - m * 0.95).toFixed(2)); });
        const nA = Math.round(140 * m);
        algae.forEach((g, i) => { g.x += Math.sin(t + g.ph) * dt * g.v * mo; g.y += Math.cos(t * .7 + g.ph) * dt * g.v * mo;
          g.e.setAttribute('cx', g.x.toFixed(1)); g.e.setAttribute('cy', g.y.toFixed(1)); g.e.setAttribute('opacity', i < nA ? .85 : 0); });
        fish.forEach(f => { f.x += f.v * dt * mo; if (f.x > 330) f.x = 30; at(f.e, f.x, f.y + Math.sin(t * 1.4 + f.ph) * 4, Math.cos(t * 1.4 + f.ph) * 7 * mo, f.k); f.e.setAttribute('opacity', (1 - m).toFixed(2)); });
        glint.forEach(g => { at(g.e, g.x + Math.sin(t * .6 + g.ph) * 6, 101); g.e.setAttribute('opacity', ((.35 + .35 * Math.sin(t * 2 + g.ph)) * (1 - m)).toFixed(2)); });
        $('[data-trail]', s).setAttribute('d', trail.length ? 'M' + trail.map(([aa, xx]) => `${LX(aa * 100).toFixed(1)} ${LY(xx).toFixed(1)}`).join('L') : '');
        const col = mix(SEA, '#6c7f24', m);
        ['[data-dot]', '[data-halo]'].forEach(k => { const d = $(k, s); d.setAttribute('cx', LX(a * 100)); d.setAttribute('cy', LY(x)); d.setAttribute('fill', col); });
      },
      read: () => `Phosphorus load <b>${Math.round(aT * 100)}</b> · the lake is <b>${state()}</b>. The gold line traces where the lake has been.`,
    };
  }

  /* ── Chapter 11: sunlight in, infrared out, CO₂ in between. Settles at 15 + 3·log₂(CO₂ ÷ 280) °C ── */
  function greenhouse(stage, q, env) {
    const W = 640, H = 300, GROUND = 248, AIR0 = 92, AIR1 = 150;
    let C = q.controls[0].start, Teq = () => 15 + 3 * Math.log2(C / 280), Tnow = Teq(), t = 0;
    const R0 = rng(4), stars = Array.from({ length: 26 }, () => `<circle cx="${(R0() * 510 + 5).toFixed(0)}" cy="${(R0() * 70 + 4).toFixed(0)}" r="${(R0() * .9 + .3).toFixed(1)}" fill="#fffdf6" opacity="${(R0() * .5 + .2).toFixed(2)}"/>`).join('');
    const s = svg(stage, W, H, 'Sunlight passing through the air to the ground, infrared heat rising, and some of it absorbed and sent back down by carbon dioxide',
      `<defs>${grad('ghSky', [[0, '#0f1a29'], [.55, '#22364d'], [1, '#41607a']])}${grad('ghGlow', [[0, '#e0634f', 0], [1, '#e0634f', .6]])}${glow('ghSun', '#f4c752')}
        ${grad('ghAir', [[0, '#a9c0d0', 0], [.5, '#a9c0d0', .9], [1, '#a9c0d0', 0]])}${grad('ghHill', [[0, '#7f9a52'], [1, '#4d6532']])}${grad('ghHill2', [[0, '#6c8748'], [1, '#3f5529']])}
        ${grad('ghGlass', [[0, '#ffffff', .0], [.3, '#ffffff', .55], [.5, '#ffffff', 0]], false)}<clipPath id="ghClip"><rect width="520" height="${H}"/></clipPath></defs>
      <rect width="520" height="${H}" rx="7" fill="url(#ghSky)"/>${stars}
      <rect y="${AIR0}" width="520" height="${AIR1 - AIR0}" data-air fill="url(#ghAir)"/><g data-mol></g>
      ${T(510, AIR0 + 14, 'air with CO₂', 'ch-tick', 'end', 'style="fill:#e8eef2"')}
      <g transform="translate(300 14)"><path d="M0 4h18" stroke="#f4c752" stroke-width="2.4" stroke-linecap="round"/>${T(24, 8, 'sunlight', 'ch-tick', 'start', 'style="fill:#e8eef2"')}<path d="M90 4q2 -4 4 0t4 0t4 0t4 0" stroke="#ef7a5f" stroke-width="2" fill="none"/>${T(114, 8, 'infrared heat', 'ch-tick', 'start', 'style="fill:#e8eef2"')}</g>
      ${sun(56, 42, 20, 'ghSun')}
      <g clip-path="url(#ghClip)"><g data-ph></g>
        <path d="M0 ${GROUND - 6}q90 -26 190 -8t170 -6t160 2v${H}h-520z" fill="url(#ghHill2)"/>
        <path d="M0 ${GROUND + 4}q120 -18 250 -2t270 -6v${H}h-520z" fill="url(#ghHill)"/>
        ${[[70, GROUND - 10], [96, GROUND - 6], [430, GROUND - 12], [452, GROUND - 8], [470, GROUND - 13]].map(([x, y]) => `<path d="M${x} ${y}v-9" stroke="#3a2e22" stroke-width="2"/><path d="M${x - 7} ${y - 6}l7 -18l7 18z" fill="#2f4a2a"/>`).join('')}
        <g transform="translate(250 ${GROUND - 14})"><rect width="26" height="16" fill="#d8cdb3" stroke="#3a2e22" stroke-width=".8"/><path d="M-3 0l16 -12l16 12z" fill="#8a4f3c"/><rect x="10" y="6" width="6" height="10" fill="#5a4636"/><rect x="3" y="4" width="5" height="5" fill="#f4c752"/></g>
        <rect y="${GROUND - 40}" width="520" height="${H - GROUND + 40}" data-glow fill="url(#ghGlow)"/></g>
      <rect x="520" width="120" height="${H}" fill="#f6f1e4"/>
      <rect x="548" y="36" width="22" height="206" rx="11" fill="${CREAM}" stroke="${INK}" stroke-width="1.6"/><rect x="553" data-merc width="12" rx="6"/><circle cx="559" cy="254" r="16" data-bulb stroke="${INK}" stroke-width="1.6"/>
      <rect x="551" y="40" width="6" height="196" rx="3" fill="url(#ghGlass)"/><circle cx="553" cy="249" r="5" fill="#ffffff" opacity=".35"/>
      ${Array.from({ length: 18 }, (_, i) => 9 + i).map(v => `<path d="M570 ${240 - (v - 8) * 10}h${v % 5 ? 3 : 7}" stroke="${INK}" stroke-width="${v % 5 ? .7 : 1}"/>` + (v % 5 ? '' : T(583, 244 - (v - 8) * 10, v + '°', 'ch-tick'))).join('')}
      ${T(583, 240 - 7 * 10 + 16, '(1850)', 'ch-tick', 'start', `style="fill:${GOLD}"`)}`);
    const R = rng(3), N = 80;
    const ph = pool($('[data-ph]', s), N, `<g><path data-sun d="M-7 0h14" stroke="#f4c752" stroke-width="2.4" stroke-linecap="round"/><path data-ir d="M-8 0q2 -4 4 0t4 0t4 0t4 0" stroke="#ef7a5f" stroke-width="2" fill="none" stroke-linecap="round"/></g>`)
      .map((e, i) => ({ e, kind: 'off', x: 0, y: 0, vx: 0, vy: 0, w: R() * 6, sun: $('[data-sun]', e), ir: $('[data-ir]', e) }));
    const mols = pool($('[data-mol]', s), 40, `<g><path d="M-6 0h12" stroke="#d7e2ea" stroke-width="1"/><circle cx="-6" r="2.4" fill="#c85a46"/><circle r="2.8" fill="#2a2a2a" stroke="#d7e2ea" stroke-width=".6"/><circle cx="6" r="2.4" fill="#c85a46"/></g>`)
      .map(e => ({ e, x: R() * 520, y: AIR0 + 8 + R() * (AIR1 - AIR0 - 16), v: (R() - .5) * 10, ph: R() * 6, r: R() * 180 }));
    let spawn = 0;
    const absorbP = () => clamp(0.18 + 0.2 * Math.log2(C / 180), 0.12, 0.75);
    return {
      set(v) { C = v.co2; },
      frame(dt) {
        t += dt; Tnow += (Teq() - Tnow) * Math.min(1, dt * (env.calm ? 60 : 0.9));
        const col = CHs(Tnow), mo = env.calm ? 0 : 1; $('[data-glow]', s).setAttribute('opacity', clamp((Tnow - 11) / 12, 0, 1).toFixed(2)); $('[data-air]', s).setAttribute('opacity', (0.2 + 0.9 * absorbP()).toFixed(2));
        const top = 240 - (clamp(Tnow, 8, 27) - 8) * 10, m = $('[data-merc]', s); m.setAttribute('y', top); m.setAttribute('height', 254 - top); m.setAttribute('fill', col); $('[data-bulb]', s).setAttribute('fill', col);
        const nm = Math.round(clamp((C - 150) / 970, 0, 1) * 36) + 4;
        mols.forEach((o, i) => { o.x += o.v * dt * mo; if (o.x > 525) o.x = -5; if (o.x < -5) o.x = 525; o.r += 20 * dt * mo; at(o.e, o.x, o.y + Math.sin(t + o.ph) * 3 * mo, o.r); o.e.setAttribute('opacity', i < nm ? .9 : 0); });
        if (env.calm) { ph.forEach(p => p.e.setAttribute('opacity', 0)); return; }
        spawn += dt * 22;
        while (spawn >= 1) { spawn--; const p = ph.find(p => p.kind === 'off'); if (!p) break; p.kind = 'sun'; p.x = 66 + R() * 30; p.y = 56; p.vx = 70 + R() * 90; p.vy = 150; }
        ph.forEach(p => {
          if (p.kind === 'off') { p.e.setAttribute('opacity', 0); return; }
          p.x += p.vx * dt; p.y += p.vy * dt;
          const g = GROUND - 2 + (p.x > 250 ? 4 : 0);
          if (p.kind === 'sun' && p.y >= g) { p.kind = 'up'; p.y = g; p.vx = (R() - .5) * 40; p.vy = -110; p.tested = false; }
          else if (p.kind === 'up' && !p.tested && p.y < (AIR0 + AIR1) / 2) { p.tested = true; if (R() < absorbP()) { p.kind = 'down'; p.vy = 100; p.vx = (R() - .5) * 60; } }
          else if (p.kind === 'down' && p.y >= g) { p.kind = 'up'; p.y = g; p.vy = -110; p.tested = false; }
          if (p.y < -5 || p.x > 520 || p.x < 0) p.kind = 'off';
          const isSun = p.kind === 'sun', ang = Math.atan2(p.vy, p.vx) * 180 / Math.PI;
          p.sun.setAttribute('opacity', isSun ? 1 : 0); p.ir.setAttribute('opacity', isSun ? 0 : 1);
          at(p.e, p.x, p.y, ang); p.e.setAttribute('opacity', p.kind === 'off' ? 0 : .95);
        });
      },
      read: () => { const d = Tnow - Teq(); return `CO₂ <b>${C}</b> ppm · surface <b>${Tnow.toFixed(1)} °C</b> (${Tnow >= 15 ? '+' : '−'}${Math.abs(Tnow - 15).toFixed(1)} °C vs pre-industrial)` + (Math.abs(d) > 0.05 ? ` · still ${d < 0 ? 'warming' : 'cooling'}` : ' · settled'); },
    };
  }
  // the warming-stripes colour for a temperature (blue below 15 °C, red above)
  function CHs(T) { const u = clamp((T - 9) / 16, 0, 1); return u < .5 ? mix('#3d6b9b', '#c9826b', u * 2) : mix('#c9826b', '#a8382f', (u - .5) * 2); }

  /* ── Chapter 11: the air as a bathtub of CO₂. 1 ppm ≈ 7.8 billion tonnes; land and ocean take up about 22 billion tonnes a year at 426 ppm ── */
  function bathtub(stage, q, env) {
    const W = 640, H = 300, K = 22 / (426 - 280);
    let E = q.controls[0].start, t = 0;
    const sink = () => K * (426 - 280), rate = () => (E - sink()) / 7.8;
    const s = svg(stage, W, H, 'A bathtub of carbon dioxide: smokestacks pour in, the ocean and land plants drain some out',
      `<defs>${grad('btTub', [[0, '#fbf8f0'], [.7, '#e9e3d3'], [1, '#cfc6b2']], false)}${grad('btWater', [[0, '#a7bccb'], [1, '#6f8ea3']])}${grad('btFac', [[0, '#9c8f7a'], [1, '#6f6453']])}
        ${grad('btMetal', [[0, '#cfc9bc'], [.5, '#8f887a'], [1, '#5e584d']])}${shadow('btSh')}<clipPath id="btIn"><path d="M156 74v164q0 18 18 18h252q18 0 18 -18v-164z"/></clipPath></defs>
      <rect x="0" y="266" width="480" height="34" fill="#e8e0cc"/><path d="M0 266h480" stroke="#cfc4aa"/>
      <g filter="url(#btSh)"><path d="M26 266v-108h22v-28h12v28h10v-40h12v40h18v108z" fill="url(#btFac)" stroke="${INK}" stroke-width="1.2"/>
        ${[[34, 176], [52, 176], [70, 176], [34, 206], [52, 206], [70, 206], [88, 206]].map(([x, y]) => `<rect x="${x}" y="${y}" width="9" height="12" fill="#e7c86f" opacity=".85"/>`).join('')}</g>
      <g data-smoke></g>
      <path d="M100 152h62q10 0 10 10v8" stroke="url(#btMetal)" stroke-width="11" fill="none"/><path d="M100 152h62q10 0 10 10v8" stroke="${INK}" stroke-width="1" fill="none" opacity=".4"/><rect x="164" y="168" width="16" height="7" rx="2" fill="#6e675a"/>
      <circle cx="130" cy="140" r="7" fill="none" stroke="#6e675a" stroke-width="2.4"/><path d="M130 140v12" stroke="#6e675a" stroke-width="2.4"/>
      ${T(16, 284, 'fuels and', 'ch-tick')}${T(16, 297, 'land clearing', 'ch-tick')}
      <g filter="url(#btSh)"><path d="M146 66h316v8h-6v164q0 22 -22 22h-260q-22 0 -22 -22v-164h-6z" fill="url(#btTub)" stroke="${INK}" stroke-width="1.6"/>
        <path d="M172 260l-8 14h16zM428 260l8 14h-16z" fill="#b39a62" stroke="${INK}" stroke-width="1"/></g>
      <g clip-path="url(#btIn)"><rect x="150" y="120" width="300" height="140" fill="url(#btWater)"/><path data-surf fill="#d8e3ea" opacity=".9"/><g data-p></g></g>
      <path d="M156 120h-12" stroke="${NAVY}" stroke-width="1.4"/>${T(300, 108, '426 ppm of CO₂ in the air (2025)', 'ch-lab', 'middle')}
      <path d="M210 258v20q0 6 -6 6h-18M390 258v20q0 6 6 6h18" stroke="url(#btMetal)" stroke-width="8" fill="none"/>
      <g transform="translate(150 286)"><path d="M-14 0q4 -4 8 0t8 0t8 0" stroke="${SEA}" stroke-width="2" fill="none"/><path d="M-14 6q4 -4 8 0t8 0t8 0" stroke="${SEA}" stroke-width="2" fill="none"/></g>${T(176, 297, 'ocean', 'ch-tick')}
      <g transform="translate(452 282)"><path d="M0 12v-10" stroke="#5a4636" stroke-width="2"/><circle cy="-2" r="7" fill="#5f7d43"/><circle cx="-3" cy="-4" r="4" fill="#77965a"/></g>${T(436, 297, 'land plants', 'ch-tick', 'end')}
      <g transform="translate(500 66)" filter="url(#btSh)"><rect width="128" height="160" rx="8" fill="${CREAM}" stroke="${INK}"/>${T(64, 22, 'CO₂ in the air', 'ch-tick', 'middle')}
        <path data-arrow stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/><text data-rate x="64" y="142" text-anchor="middle" style="font:900 18px Merriweather,serif"></text></g>`);
    const R = rng(5), ps = pool($('[data-p]', s), 90, `<g><circle cx="-3.4" r="2" fill="#b9574a"/><circle r="2.6"/><circle cx="3.4" r="2" fill="#b9574a"/></g>`).map(e => ({ e, k: 'off', x: 0, y: 0, vx: 0, vy: 0, c: e.children[1] }));
    const smoke = pool($('[data-smoke]', s), 18, `<circle fill="#b9b2a5"/>`).map((e, i) => ({ e, life: R() * 3, x: i % 2 ? 54 : 76, top: i % 2 ? 130 : 118 }));
    let inAcc = 0, outAcc = 0;
    return {
      set(v) { E = v.emis; },
      frame(dt) {
        t += dt; const mo = env.calm ? 0 : 1, r = rate(), up = r > 0.03, down = r < -0.03, A = $('[data-arrow]', s), col = up ? RED : down ? GRN : GOLD, len = clamp(Math.abs(r) * 20, 0, 54);
        A.setAttribute('stroke', col); A.setAttribute('d', up ? `M64 ${94 + len / 2}V${94 - len / 2}m-12 12l12 -12l12 12` : down ? `M64 ${94 - len / 2}V${94 + len / 2}m-12 -12l12 12l12 -12` : 'M40 94h48');
        const rt = $('[data-rate]', s); rt.textContent = `${r >= 0 ? '+' : '−'}${Math.abs(r).toFixed(1)} ppm/yr`; rt.setAttribute('fill', col);
        $('[data-surf]', s).setAttribute('d', 'M150 120' + Array.from({ length: 31 }, (_, i) => `L${150 + i * 10} ${(120 + Math.sin(i * .8 + t * 2.4 * mo) * 1.6).toFixed(1)}`).join('') + 'L450 116L150 116z');
        const k = E / 45;
        smoke.forEach(p => { p.life += dt * (mo || 0); if (p.life > 3) p.life = 0; const f = p.life / 3; p.e.setAttribute('cx', (p.x + f * 30 + Math.sin(p.life * 3) * 3).toFixed(1)); p.e.setAttribute('cy', (p.top - f * 70).toFixed(1));
          p.e.setAttribute('r', (3 + f * 11 * (0.4 + k)).toFixed(1)); p.e.setAttribute('opacity', (k * (1 - f) * .7).toFixed(2)); });
        if (env.calm) { ps.forEach(p => p.e.setAttribute('opacity', 0)); return; }
        inAcc += dt * E * 0.45; outAcc += dt * sink() * 0.45;
        const free = () => ps.find(p => p.k === 'off');
        while (inAcc >= 1) { inAcc--; const p = free(); if (!p) break; Object.assign(p, { k: 'in', u: 0, v: .45 + R() * .2, dx: (R() - .5) * 26, life: 0 }); }
        while (outAcc >= 1) { outAcc--; const p = free(); if (!p) break; const side = R() < .5 ? 210 : 390; Object.assign(p, { k: 'out', x: side + (R() - .5) * 60, y: 130 + R() * 20, tx: side, vy: 60 + R() * 20, life: 0 }); }
        ps.forEach(p => {
          if (p.k === 'off') { p.e.setAttribute('opacity', 0); return; }
          p.life += dt;
          if (p.k === 'in') { p.u += p.v * dt; if (p.u >= 1) { p.k = 'off'; } else { const f = p.u; p.x = 172 + p.dx * f; p.y = 176 + 76 * f; } }
          else { p.x += (p.tx - p.x) * dt * 2; p.y += p.vy * dt; if (p.y > 262) p.k = 'off'; }
          at(p.e, p.x, p.y, p.life * 90); p.c.setAttribute('fill', p.k === 'in' ? '#3a332c' : '#2f5366'); p.e.setAttribute('opacity', p.k === 'off' ? 0 : .9);
        });
      },
      read: () => { const r = rate(); return `Emissions <b>${E}</b> billion tonnes a year · ocean and land take up <b>${fmt(sink())}</b> · CO₂ in the air <b>${Math.abs(r) < 0.03 ? 'holding steady' : (r > 0 ? 'rising ' : 'falling ') + Math.abs(r).toFixed(1) + ' ppm a year'}</b>`; },
    };
  }

  /* ── Chapter 12: one town, 100 hectares. A hectare of wheat feeds about 13 people; as feed for beef, about 2.9% of its Calories reach a plate ── */
  function feedtown(stage, q, env) {
    const W = 640, H = 300, PER = 13, EFF = 0.029, NEED = 1000;
    let share = q.controls[0].start, t = 0;
    const fed = () => (100 - share) * PER + share * PER * EFF;
    const tiles = Array.from({ length: 100 }, (_, i) => `<g data-tile="${i}" transform="translate(${20 + (i % 10) * 27} ${30 + Math.floor(i / 10) * 25})"><rect width="25" height="23" rx="3"/><path d="M3 7h19M3 12h19M3 17h19" stroke="#000" stroke-opacity=".06"/><g class="lab-crop"></g></g>`).join('');
    const people = Array.from({ length: 50 }, (_, i) => `<g data-man="${i}"><path d="M-8 10q0 -14 8 -15q8 1 8 15z"/><circle cy="-11" r="5.6"/><path data-ok d="M-3 -1q3 2 6 0" stroke="#fffdf6" stroke-width=".9" fill="none" opacity=".6"/></g>`).join('');
    const s = svg(stage, W, H, 'One hundred hectares of farmland, some growing wheat for people and some growing feed for beef cattle, beside a town of people who are fed or hungry',
      `<defs>${grad('ftWheat', [[0, '#efd583'], [1, '#d8b34f']])}${grad('ftFeed', [[0, '#b5cf8a'], [1, '#86a95e']])}${grad('ftPerson', [[0, '#a07a3a'], [1, '#7a5a25']])}${shadow('ftSh')}</defs>
      <rect x="12" y="24" width="286" height="258" rx="6" fill="#efe6cf"/>
      ${T(20, 18, '100 hectares of farmland', 'ch-lab')}<g filter="url(#ftSh)">${tiles}</g>
      <rect x="340" y="24" width="290" height="258" rx="6" fill="#f3ecda"/>
      <path d="M340 262h290v20h-290z" fill="#e6dcc2"/>
      <g opacity=".5">${[[350, 22], [372, 34], [396, 26], [418, 40], [444, 30], [470, 24], [494, 36], [520, 28], [546, 42], [572, 26], [596, 34]].map(([x, h]) => `<rect x="${x}" y="${262 - h / 2}" width="20" height="${h / 2}" fill="#cbbd9c"/><rect x="${x + 4}" y="${265 - h / 2}" width="4" height="3" fill="#f3ecda"/><rect x="${x + 12}" y="${265 - h / 2}" width="4" height="3" fill="#f3ecda"/>`).join('')}</g>
      ${T(348, 18, 'The town: 1,000 people (each figure is 20)', 'ch-lab')}${people}
      <g transform="translate(20 287)"><rect width="12" height="10" rx="2" fill="url(#ftWheat)"/>${T(18, 9, 'wheat for people', 'ch-tick')}<rect x="130" width="12" height="10" rx="2" fill="url(#ftFeed)"/>${T(148, 9, 'feed for beef cattle', 'ch-tick')}</g>`);
    const crop = { wheat: `<path d="M7 21q-1 -7 0 -13M12.5 21v-15M18 21q1 -7 0 -12" stroke="#9a7a2a" stroke-width="1.1" fill="none"/>${[[7, 7], [12.5, 5], [18, 8]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.9" ry="3.6" fill="#b8892a"/><path d="M${x} ${y - 3.6}v-2.6" stroke="#b8892a" stroke-width=".6"/>`).join('')}`,
      beef: `<g transform="translate(3 6)"><path d="M2 12v4M5 12v4M12 12v4M15 12v4" stroke="#4a3626" stroke-width="1.4"/><path d="M0 6q0 -5 5 -5h9q3 0 3 4v4q0 3 -3 3h-11q-3 0 -3 -6z" fill="#6b4f33"/><ellipse cx="7" cy="5" rx="2.6" ry="1.8" fill="#f2ead8"/><path d="M15 2h3q2 0 2 2v2q0 2 -2 2h-2z" fill="#5a4129"/><path d="M17 1.5l-1 -2M19.5 1.5l1 -2" stroke="#e8dcc0" stroke-width=".8"/></g>` };
    let painted = -1;
    const paint = () => { if (painted === share) return; painted = share;
      for (let i = 0; i < 100; i++) { const g = $(`[data-tile="${i}"]`, s), beef = i >= 100 - share; $('rect', g).setAttribute('fill', beef ? 'url(#ftFeed)' : 'url(#ftWheat)'); $('.lab-crop', g).innerHTML = beef ? crop.beef : crop.wheat; } };
    return {
      set(v) { share = v.beef; },
      frame(dt) {
        t += dt; paint(); const n = Math.min(50, Math.floor(fed() / 20 + 1e-9));
        for (let i = 0; i < 50; i++) { const g = $(`[data-man="${i}"]`, s), ok = i < n, hop = ok && !env.calm ? Math.max(0, Math.sin(t * 5 + i * .7)) * 3 : 0;
          g.setAttribute('fill', ok ? 'url(#ftPerson)' : '#f3ecda'); g.setAttribute('stroke', ok ? 'none' : '#b3a688'); g.setAttribute('stroke-width', 1.2); g.setAttribute('stroke-dasharray', ok ? '' : '2.5 2');
          $('[data-ok]', g).setAttribute('opacity', ok ? .6 : 0);
          g.setAttribute('transform', `translate(${362 + (i % 10) * 26} ${52 + Math.floor(i / 10) * 42 - hop})`); }
        if (!env.calm) s.querySelectorAll('.lab-crop').forEach((c, i) => c.setAttribute('transform', `rotate(${(Math.sin(t * 1.5 + i * .4) * 2).toFixed(1)} 12 20)`));
      },
      read: () => { const f = fed(); return `Land for beef <b>${share}%</b> · food for <b>${fmt(f)}</b> people · ${f >= NEED ? '<b>everyone is fed</b>' : `<b>${fmt(NEED - f)} people go hungry</b>`}`; },
    };
  }

  /* ── Chapter 12: nitrogen on a cornfield. Yield 5 + 6·(1 − e^(−N/60)) t/ha; the crop takes up 160·(1 − e^(−N/120)) kg/ha; the rest leaves the field ── */
  function nitrogen(stage, q, env) {
    const W = 640, H = 300;
    let N = q.controls[0].start, t = 0;
    const Y = () => 5 + 6 * (1 - Math.exp(-N / 60)), up = () => 160 * (1 - Math.exp(-N / 120)), lost = () => N - up();
    const corn = Array.from({ length: 12 }, (_, i) => `<g data-corn="${i}" transform="translate(${30 + i * 21} 212)"><path data-st stroke="#4f7a2a" stroke-width="3" fill="none" stroke-linecap="round"/><path data-lf fill="#6f9a3a" stroke="#4f7a2a" stroke-width=".5"/><g data-cob><path d="M-3 0q3 -9 6 0q0 6 -3 8q-3 -2 -3 -8z" fill="#e8c34a"/><path d="M-3 0q-2 5 3 10M3 0q2 5 -3 10" stroke="#7f9a3a" stroke-width="1.3" fill="none"/></g><path data-tas stroke="#c9a550" stroke-width="1.2" fill="none"/></g>`).join('');
    const RIVER = 'M282 230q50 2 86 -30t120 -42q56 -4 120 -4';
    const s = svg(stage, W, H, 'A cornfield beside a river that flows to the sea, where extra nitrogen feeds a dead zone of algae',
      `<defs>${grad('nSky', [[0, '#e6edf0'], [1, '#f6efdd']])}${grad('nSoil', [[0, '#8a6a44'], [1, '#5c4430']])}${grad('nSea', [[0, '#7fb0c8'], [1, '#2f5a70']])}${glow('nSun', '#f4c752')}
        <radialGradient id="nZone"><stop offset="0" stop-color="#58661f" stop-opacity=".95"/><stop offset=".7" stop-color="#7d8f3c" stop-opacity=".75"/><stop offset="1" stop-color="#7d8f3c" stop-opacity="0"/></radialGradient>
        <pattern id="nDots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.1" fill="#43501a" opacity=".6"/><circle cx="5.5" cy="5" r=".8" fill="#a9b84c" opacity=".7"/></pattern>${shadow('nSh')}</defs>
      <rect x="10" y="10" width="620" height="280" rx="7" fill="url(#nSky)"/>${sun(330, 52, 12, 'nSun')}
      <path d="M10 120q90 -30 190 -14t170 -6t260 4v70h-620z" fill="#c7cfae" opacity=".55"/>
      <rect x="10" y="212" width="276" height="78" fill="url(#nSoil)"/><path d="M10 212h276" stroke="#4a3626" stroke-width="1.2"/>
      <path d="M10 240h276M10 262h276" stroke="#3a2a1e" stroke-opacity=".25" stroke-dasharray="6 5"/>
      ${T(20, 284, 'soil', 'ch-tick', 'start', 'style="fill:#f1e6cf"')}<g data-leach></g>
      <path d="M10 212q60 -6 140 -2t136 0" fill="none" stroke="#6f8a3c" stroke-width="3"/>
      ${corn}
      <path d="${RIVER}" stroke="#5b8aa3" stroke-width="20" fill="none" stroke-linecap="round"/><path d="${RIVER}" stroke="#8fbad0" stroke-width="13" fill="none" stroke-linecap="round"/>
      <path data-flow d="${RIVER}" stroke="#e3f0f5" stroke-width="1.6" fill="none" stroke-dasharray="6 14" opacity=".9"/>
      <path d="M466 128q80 -22 164 -10v172h-164q-10 -80 0 -162z" fill="url(#nSea)"/><path data-sw fill="none" stroke="#e3f0f5" stroke-width="1.4" opacity=".8"/>
      ${T(620, 284, 'the sea', 'ch-tick', 'end', 'style="fill:#e8f1f5"')}<g data-sfish></g>
      <ellipse data-zone cx="560" cy="206" fill="url(#nZone)"/><ellipse data-zdots cx="560" cy="206" fill="url(#nDots)"/>${T(560, 210, '', 'ch-tick', 'middle', 'data-zlab style="fill:#fffdf6;font-weight:800"')}
      <g data-n></g>${T(20, 30, 'Cornfield', 'ch-lab')}`);
    const R = rng(9), ps = pool($('[data-n]', s), 60, `<circle r="3" fill="#c0582a" stroke="#fffdf6" stroke-width=".8"/>`).map(e => ({ e, on: false, u: 0, v: 1 }));
    const leach = pool($('[data-leach]', s), 24, `<circle r="2" fill="#d0703c"/>`).map(e => ({ e, x: 20 + R() * 256, y: 216 + R() * 70, v: 8 + R() * 8 }));
    const sfish = pool($('[data-sfish]', s), 4, fishArt('#62808f', '#f1ece0', 'nFishG')).map((e, i) => ({ e, x: 480 + R() * 130, y: 150 + i * 30, v: 10 + R() * 8, ph: R() * 6 }));
    s.querySelector('defs').insertAdjacentHTML('beforeend', fishGrad('nFishG', '#7f98a6', '#e8e4d6'));
    const along = u => { const pts = [[282, 230], [330, 226], [370, 198], [430, 165], [490, 158], [540, 172], [560, 206]]; const k = Math.min(pts.length - 2, Math.floor(u * (pts.length - 1))), f = u * (pts.length - 1) - k; return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f]; };
    let acc = 0;
    return {
      set(v) { N = v.n; },
      frame(dt) {
        t += dt; const mo = env.calm ? 0 : 1, h = 40 + 110 * (Y() - 5) / 6;
        for (let i = 0; i < 12; i++) { const g = $(`[data-corn="${i}"]`, s), sw = Math.sin(t * 1.4 + i) * 3 * mo;
          $('[data-st]', g).setAttribute('d', `M0 0q${sw / 2} ${-h / 2} ${sw} ${-h}`);
          $('[data-lf]', g).setAttribute('d', [.3, .5, .7].map((f, j) => { const y = -h * f, x = sw * f, d = j % 2 ? -1 : 1, L = 12 + 8 * (1 - f); return `M${x} ${y}q${d * L * .6} ${-L * .5} ${d * L} ${L * .25}q${-d * L * .5} ${-L * .05} ${-d * L} ${-L * .25}z`; }).join(''));
          const c = $('[data-cob]', g); at(c, sw * .55 + 4, -h * .55, 18); c.setAttribute('opacity', Y() > 6 ? 1 : 0);
          $('[data-tas]', g).setAttribute('d', `M${sw} ${-h}l-4 -7M${sw} ${-h}l0 -9M${sw} ${-h}l4 -7`); }
        const L = lost(), r = 6 + Math.sqrt(Math.max(0, L)) * 5;
        ['[data-zone]', '[data-zdots]'].forEach((k, j) => { const z = $(k, s); z.setAttribute('rx', (r * (j ? 1.15 : 1.45)).toFixed(1)); z.setAttribute('ry', (r * (j ? .5 : .72)).toFixed(1)); });
        $('[data-zlab]', s).textContent = L > 20 ? 'dead zone' : '';
        $('[data-flow]', s).setAttribute('stroke-dashoffset', (-t * 30 * mo).toFixed(1));
        $('[data-sw]', s).setAttribute('d', [140, 166].map(y => `M478 ${y}` + Array.from({ length: 15 }, (_, i) => `L${478 + i * 10} ${(y + Math.sin(i * .9 + t * 1.6 * mo + y) * 1.5).toFixed(1)}`).join('')).join(''));
        const zr = r * 1.3;
        sfish.forEach(f => { f.x += f.v * dt * mo; if (f.x > 625) f.x = 476; const inZone = Math.hypot((f.x - 560) / zr, (f.y - 206) / (zr * .55)) < 1; at(f.e, f.x, f.y + Math.sin(t + f.ph) * 3, 0, .7); f.e.setAttribute('opacity', inZone ? .15 : .95); });
        const nl = Math.round(clamp(L / 120, 0, 1) * 24);
        leach.forEach((p, i) => { p.y += p.v * dt * mo; if (p.y > 288) p.y = 216; p.e.setAttribute('cx', p.x.toFixed(1)); p.e.setAttribute('cy', p.y.toFixed(1)); p.e.setAttribute('opacity', i < nl ? .75 : 0); });
        if (env.calm) { ps.forEach(p => p.e.setAttribute('opacity', 0)); return; }
        acc += dt * L * 0.12;
        while (acc >= 1) { acc--; const p = ps.find(p => !p.on); if (!p) break; p.on = true; p.u = 0; p.v = 0.18 + R() * .1; }
        ps.forEach(p => { if (!p.on) { p.e.setAttribute('opacity', 0); return; } p.u += p.v * dt; if (p.u >= 1) { p.on = false; return; } const [x, y] = along(p.u); p.e.setAttribute('cx', x.toFixed(1)); p.e.setAttribute('cy', (y + Math.sin(t * 6 + p.v * 50) * 2).toFixed(1)); p.e.setAttribute('opacity', .9); });
      },
      read: () => `Nitrogen <b>${N}</b> kg per hectare · corn <b>${Y().toFixed(1)}</b> t per hectare (<b>${Math.floor(Y() / 11 * 100)}%</b> of the most this field can grow) · not taken up by the crop: <b>${fmt(lost())}</b> kg`,
    };
  }

  /* ── Chapter 13: boom and bust. Demand rises 8% in year 3; drilling follows the price from `delay` years earlier; wells decline 8% a year ──
     price = 70·(demand ÷ supply)^2.5 dollars; new supply = 8·(1 + 3·(price seen − 70) ÷ 70). */
  function boom(stage, q, env) {
    const W = 640, H = 300, YRS = 40, px = 60, py = 60, pw = 560, ph = 182, X = t => px + pw * t / YRS, Y = p => py + ph * (1 - clamp(p, 0, 160) / 160);
    let lag = q.controls[0].start, yr = 0, P = [], S = 100, run = false, acc = 0, t = 0;
    const s = svg(stage, W, H, 'A chart of the oil price over 40 years with pumpjacks that nod when companies drill',
      `<defs>${grad('bmArea', [[0, RED, .2], [1, RED, .01]])}${grad('bmSky', [[0, '#f3ead3'], [1, '#e7dcc0']])}</defs>
      ${frame(px, py, pw, ph, [0, 10, 20, 30, 40], [0, 40, 80, 120, 160], X, Y, 'years', '', p => '$' + p)}${T(px, py - 22, 'Oil price ($ a barrel)', 'ch-lab')}
      <rect x="${X(3)}" y="${py}" width="${X(40) - X(3)}" height="${ph}" fill="${GOLD}" opacity=".035"/>
      <path d="M${X(3)} ${py}v${ph}" stroke="${GOLD}" stroke-dasharray="4 4"/>${T(X(3) + 4, py + 14, 'demand rises', 'ch-tick', 'start', `style="fill:${GOLD}"`)}
      <path data-ghost fill="none" stroke="${INK}" stroke-opacity=".25" stroke-width="2" stroke-dasharray="1 0"/><path data-area fill="url(#bmArea)"/>
      <path data-line fill="none" stroke="${RED}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><circle data-halo r="10" fill="${RED}" opacity=".18"/><circle data-dot r="5" fill="${RED}" stroke="${CREAM}" stroke-width="2"/>
      <g transform="translate(${px + pw - 230} 6)"><rect width="230" height="46" rx="5" fill="url(#bmSky)" stroke="${INK}" stroke-opacity=".25"/><path d="M0 42h230" stroke="#8a7a5c" stroke-width="2"/><g data-rigs transform="translate(0 4)"></g></g>${T(px + pw - 238, 33, 'new drilling', 'ch-tick', 'end')}`);
    const rigs = pool($('[data-rigs]', s), 8, `<g><path d="M-2 38h22" stroke="${INK}" stroke-width="1.6"/><path d="M9 38l-4 -16l8 0z" fill="#8a7f6e" stroke="${INK}" stroke-width=".9"/>
      <g data-beam><path d="M-7 0h22" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M15 -3q5 3 0 8z" fill="${INK}"/></g><path data-rod stroke="${INK}" stroke-width=".9"/><circle cx="0" cy="33" r="2.6" fill="${RED}"/></g>`);
    const btn = buttons(env, [['run', '▶ Run 40 years'], ['reset', 'Reset']]);
    let ghost = '', inv = 8, rock = 0;
    const reset = keep => { if (keep && P.length > 1) ghost = path(P); yr = 0; P = []; S = 100; inv = 8; run = false; draw(); };
    const path = arr => 'M' + arr.map((p, i) => `${X(i).toFixed(1)} ${Y(p).toFixed(1)}`).join('L');
    function step() { const D = yr < 3 ? 100 : 108, p = 70 * Math.pow(D / S, 2.5); P.push(p); const seen = P[Math.max(0, yr - lag)]; inv = Math.max(0, 8 * (1 + 3 * (seen - 70) / 70)); S = S * 0.92 + inv; yr++; if (yr >= YRS) run = false; draw(); env.changed(); }
    function draw() { $('[data-line]', s).setAttribute('d', P.length ? path(P) : ''); $('[data-ghost]', s).setAttribute('d', ghost);
      $('[data-area]', s).setAttribute('d', P.length > 1 ? path(P) + `L${X(P.length - 1).toFixed(1)} ${Y(0)}L${X(0)} ${Y(0)}z` : '');
      ['[data-dot]', '[data-halo]'].forEach(k => { const d = $(k, s); d.setAttribute('cx', X(Math.max(0, P.length - 1))); d.setAttribute('cy', Y(P.length ? P[P.length - 1] : 70)); d.setAttribute('opacity', P.length ? 1 : 0); }); }
    btn('run').onclick = () => { if (run) return; if (yr >= YRS) reset(true); run = true; if (env.calm) while (run) step(); };
    btn('reset').onclick = () => { ghost = ''; reset(false); };
    draw();
    return {
      set(v) { lag = v.delay; reset(true); },
      frame(dt) {
        t += dt; if (run) { acc += dt * 6; while (acc >= 1 && run) { acc--; step(); } }
        const n = Math.round(clamp(inv / 4, 0, 8)); if (run && !env.calm) rock += dt * 5;
        rigs.forEach((r, i) => { const on = i < n, a = on ? Math.sin(rock + i * .8) * 14 : 0, ex = 9 - 7 * Math.cos(a * Math.PI / 180), ey = 14 - 7 * Math.sin(a * Math.PI / 180);
          r.setAttribute('opacity', on ? 1 : .18); at(r, 8 + i * 27, 0);
          $('[data-beam]', r).setAttribute('transform', `translate(9 14) rotate(${a.toFixed(1)}) translate(-9 0)`);
          $('[data-rod]', r).setAttribute('d', `M${(ex - 9 + 2).toFixed(1)} ${ey.toFixed(1)}V33`); });
      },
      read: () => { const lo = P.length > 4 ? Math.min(...P.slice(3)) : null, hi = P.length > 4 ? Math.max(...P.slice(3)) : null;
        return `Delay before new wells produce: <b>${lag} year${lag > 1 ? 's' : ''}</b> · year <b>${yr}</b>` + (P.length ? ` · price <b>$${Math.round(P[P.length - 1])}</b>` : '') + (lo !== null ? ` · range since demand rose: <b>$${Math.round(lo)} to $${Math.round(hi)}</b>` : '') + (yr ? '' : '<br>Press Run. Your last run stays in grey for comparison.'); },
    };
  }

  /* ── Chapter 13: from fuel to the outlet. Coal plant 32%, natural gas combined cycle 45%; the wires lose 5% (the deck's figures) ── */
  function plant(stage, q, env) {
    const W = 640, H = 300, EFF = [0.32, 0.45], NEED = 30;
    let kind = q.controls.find(c => c.id === 'plant').start, F = q.controls.find(c => c.id === 'fuel').start, t = 0;
    const out = () => F * EFF[kind] * 0.95, heat = () => F * (1 - EFF[kind]), wire = () => F * EFF[kind] * 0.05;
    const houses = Array.from({ length: 30 }, (_, i) => `<g transform="translate(${474 + (i % 6) * 26} ${120 + Math.floor(i / 6) * 30})"><circle data-gl="${i}" cx="10" cy="16" r="13" fill="url(#plGlow)"/><path d="M1 11l9 -8l9 8v12h-18z" fill="#e2d8bf" stroke="${INK}" stroke-width=".9"/><path d="M-1 12l11 -10l11 10" fill="none" stroke="#8a4f3c" stroke-width="2.2" stroke-linejoin="round"/><rect data-win="${i}" x="6" y="13" width="8" height="6" stroke="${INK}" stroke-width=".5"/></g>`).join('');
    const tower = x => `<g transform="translate(${x} 0)"><path d="M0 250l9 -96l9 96M2 228h14M4 204h10M6 180h6M0 250l14 -22M18 250l-14 -22M2 228l12 -24M16 228l-12 -24" stroke="#5e584d" stroke-width="1" fill="none"/><path d="M-6 162h30M-2 170h22" stroke="#5e584d" stroke-width="1.4"/></g>`;
    const s = svg(stage, W, H, 'Fuel flows into a power plant; much of its energy leaves as heat, the rest travels along wires to light the houses of a city',
      `<defs>${grad('plSky', [[0, '#e3e9ec'], [1, '#f5eedc']])}${grad('plWall', [[0, '#d8cfbb'], [1, '#b9ae96']], false)}${grad('plTower', [[0, '#cfc6b2'], [.5, '#ece5d4'], [1, '#b3a990']], false)}
        ${glow('plGlow', '#f4c752')}${grad('plGas', [[0, '#c9d3dd'], [1, '#7a8fa6']], false)}${shadow('plSh')}</defs>
      <rect x="10" y="10" width="620" height="280" rx="7" fill="url(#plSky)"/>
      <path d="M10 250h620v40h-620z" fill="#d9ceb2"/><path d="M10 250h620" stroke="#b9ab8b"/>
      <g data-coal><path d="M22 250q14 -40 38 -42q26 2 42 42z" fill="#2f2a25"/>${[[40, 236], [52, 226], [64, 232], [76, 240], [58, 216], [86, 246], [34, 246], [70, 220]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${3 + (x % 3)}" fill="#46403a" stroke="#1d1a16" stroke-width=".6"/>`).join('')}</g>
      <g data-gas><rect x="28" y="232" width="64" height="18" fill="#9aa6b2"/><ellipse cx="60" cy="216" rx="30" ry="26" fill="url(#plGas)" stroke="${INK}" stroke-width="1"/><path d="M38 234v16M82 234v16" stroke="${INK}"/></g>
      ${T(60, 270, 'fuel', 'ch-tick', 'middle')}
      <path d="M98 236h54" stroke="#7d766a" stroke-width="5"/>
      <g filter="url(#plSh)"><rect x="150" y="160" width="92" height="90" fill="url(#plWall)" stroke="${INK}" stroke-width="1.3"/>
        ${[0, 1, 2].map(i => `<rect x="${160 + i * 26}" y="176" width="16" height="22" fill="#8fa9b8" stroke="${INK}" stroke-width=".6"/>`).join('')}<rect x="186" y="222" width="20" height="28" fill="#6c6252"/>
        <rect x="160" y="96" width="14" height="64" fill="#b8ae98" stroke="${INK}" stroke-width="1.2"/><path d="M160 104h14M160 112h14" stroke="${RED}" stroke-width="2.4"/>
        <path d="M246 250q10 -40 2 -110h56q-8 70 2 110z" fill="url(#plTower)" stroke="${INK}" stroke-width="1.3"/></g>
      <g data-steam></g>
      ${T(205, 270, '', 'ch-lab', 'middle', 'data-plab')}
      ${tower(330)}${tower(420)}
      <path d="M306 190h0q20 0 33 -26q22 14 45 10q22 -4 45 -10q20 26 45 26" stroke="${INK}" stroke-width="1.3" fill="none"/>
      ${T(276, 24, 'lost as heat', 'ch-tick', 'middle', `style="fill:${RED}"`)}${T(384, 154, 'wires', 'ch-tick', 'middle')}${T(552, 106, 'the city: 30 homes', 'ch-lab', 'middle')}${houses}<g data-p></g>`);
    const R = rng(13), ps = pool($('[data-p]', s), 110, `<circle r="3"/>`).map(e => ({ e, k: 'off' }));
    const steam = pool($('[data-steam]', s), 14, `<circle fill="#ffffff" stroke="#d8d0c0" stroke-width=".8"/>`).map(e => ({ e, life: R() * 3, dx: (R() - .5) * 20 }));
    let acc = 0;
    const route = { fuel: u => [60 + 110 * u, 236 - 6 * u], heat: u => [276 + 14 * Math.sin(u * 9), 134 - 104 * u],
      wire: u => u < .2 ? [306, 190 - 0 * u] : u < .45 ? [306 + 33 * (u - .2) / .25, 190 - 26 * (u - .2) / .25] : u < .8 ? [339 + 90 * (u - .45) / .35, 164 + Math.sin((u - .45) / .35 * Math.PI) * 8] : [429 + 45 * (u - .8) / .2, 164 + 26 * (u - .8) / .2] };
    return {
      set(v) { kind = v.plant; F = v.fuel; },
      frame(dt) {
        t += dt; const mo = env.calm ? 0 : 1;
        $('[data-plab]', s).textContent = kind ? 'Gas combined cycle (45%)' : 'Coal plant (32%)';
        $('[data-coal]', s).setAttribute('opacity', kind ? 0 : 1); $('[data-gas]', s).setAttribute('opacity', kind ? 1 : 0);
        const lit = Math.min(30, Math.floor(out() + 1e-9));
        for (let i = 0; i < 30; i++) { s.querySelector(`[data-win="${i}"]`).setAttribute('fill', i < lit ? '#f4c752' : '#4a4338'); s.querySelector(`[data-gl="${i}"]`).setAttribute('opacity', i < lit ? (.55 + .15 * Math.sin(t * 3 + i) * mo).toFixed(2) : 0); }
        const k = heat() / 100;
        steam.forEach(p => { p.life += dt * mo; if (p.life > 3) p.life = 0; const f = p.life / 3; p.e.setAttribute('cx', (276 + p.dx * f + Math.sin(p.life * 2) * 4).toFixed(1)); p.e.setAttribute('cy', (138 - f * 90).toFixed(1));
          p.e.setAttribute('r', (6 + f * 16 * (0.5 + k)).toFixed(1)); p.e.setAttribute('opacity', ((1 - f) * .85 * clamp(k * 1.3, .2, 1)).toFixed(2)); });
        if (env.calm) { ps.forEach(p => p.e.setAttribute('opacity', 0)); return; }
        acc += dt * F * 0.35;
        while (acc >= 1) { acc--; const p = ps.find(p => p.k === 'off'); if (!p) break; Object.assign(p, { k: 'fuel', u: 0, v: .7 + R() * .3 }); }
        ps.forEach(p => { if (p.k === 'off') { p.e.setAttribute('opacity', 0); return; }
          p.u += p.v * dt * (p.k === 'heat' ? .7 : 1);
          if (p.u >= 1) { if (p.k === 'fuel') { p.k = R() < EFF[kind] ? 'wire' : 'heat'; p.u = 0; } else { p.k = 'off'; p.e.setAttribute('opacity', 0); return; } }
          const [x, y] = route[p.k](p.u); p.e.setAttribute('cx', x.toFixed(1)); p.e.setAttribute('cy', y.toFixed(1));
          p.e.setAttribute('fill', p.k === 'fuel' ? (kind ? '#7a8fa6' : '#3a332c') : p.k === 'heat' ? '#e07a5a' : '#f2c14e'); p.e.setAttribute('opacity', p.k === 'heat' ? (1 - p.u) * .85 : .95); });
      },
      read: () => { const o = out(); return `Fuel <b>${F}</b> units → lost as heat <b>${heat().toFixed(1)}</b> → lost on the wires <b>${wire().toFixed(1)}</b> → at the outlet <b>${o.toFixed(1)}</b> units` + (o < NEED - 1e-9 ? ` · <b>${30 - Math.min(30, Math.floor(o + 1e-9))} homes dark</b>` : ' · <b>every home is lit</b>'); },
    };
  }

  return { fishery, lake, greenhouse, bathtub, feedtown, nitrogen, boom, plant };
})();
