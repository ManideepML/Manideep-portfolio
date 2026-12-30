/* Animated theme backgrounds: system = quiet grid, royal = neural net, red = circuit board, mono = machine vision.
   One canvas, one requestAnimationFrame loop. Theme is read from <html data-palette>. */
(() => {
  const canvas = document.getElementById('bg');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(pointer: fine)');
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  let W = 0, H = 0, small = false;
  let k = 1;       // alpha of the scene being drawn (used for theme cross-fade)
  let boost = 1;   // 1 in the hero, lower further down the page
  const mouse = { x: -999, y: -999, px: 0, py: 0, tx: 0, ty: 0, on: false };

  /* ---------- drawing helpers ---------- */
  const alpha = a => { ctx.globalAlpha = Math.max(0, Math.min(1, a * k)); };
  function line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  function dot(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }

  const sprites = {};
  function glow(color, x, y, r, a) {   // cheap pre-rendered glow instead of shadowBlur
    let s = sprites[color];
    if (!s) {
      s = sprites[color] = document.createElement('canvas');
      s.width = s.height = 64;
      const c = s.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, color); g.addColorStop(1, color + '00');
      c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    }
    alpha(a); ctx.drawImage(s, x - r, y - r, r * 2, r * 2);
  }
  function wash(c0, c1, x, y, r) {     // soft full-screen gradient
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    alpha(1); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  function scanBand(color, y, a) {
    const g = ctx.createLinearGradient(0, y - 90, 0, y);
    g.addColorStop(0, color + '00'); g.addColorStop(1, color);
    alpha(a); ctx.fillStyle = g; ctx.fillRect(0, y - 90, W, 90);
    alpha(a * 2.4); ctx.fillStyle = color; ctx.fillRect(0, y, W, 1);
  }

  /* ---------- Theme 1: neural intelligence ---------- */
  function neural() {
    const GOLD = '#F2C14E', PALE = '#FFE7A3';
    const cell = small ? 120 : 150, nodes = [], signals = [];
    for (let gx = 0; gx * cell < W + cell; gx++)
      for (let gy = 0; gy * cell < H + cell; gy++)
        nodes.push({ hx: gx * cell + rnd(-45, 45), hy: gy * cell + rnd(-45, 45), z: rnd(.35, 1),
          a: rnd(0, TAU), b: rnd(0, TAU), flash: 0, x: 0, y: 0, links: [] });
    const edges = [];
    nodes.forEach((n, i) => {
      nodes.map((m, j) => [j, Math.hypot(m.hx - n.hx, m.hy - n.hy)])
        .filter(([j, d]) => j !== i && d < cell * 1.7)
        .sort((p, q) => p[1] - q[1]).slice(0, 3)
        .forEach(([j]) => {
          if (!n.links.includes(j)) { n.links.push(j); nodes[j].links.push(i); edges.push([i, j]); }
        });
    });
    const maxSignals = small ? 8 : 22;
    let spawn = 0, scanY = -1, nextScan = rnd(3, 7);
    const fire = (from, hops) => {
      if (signals.length >= maxSignals || !nodes[from].links.length) return;
      signals.push({ from, to: pick(nodes[from].links), p: 0, v: rnd(.55, 1.1), hops });
    };
    return (t, dt) => {
      wash('#173391', '#0A1A4F00', W * .8, H * .1, Math.max(W, H) * .9);
      // moving technical grid
      ctx.strokeStyle = '#6E8BE8'; ctx.lineWidth = 1; alpha(.09 * boost);
      const step = 56, ox = (t * 4 + mouse.px * 8) % step, oy = (t * 6 + mouse.py * 8) % step;
      for (let x = ox - step; x < W + step; x += step) line(x, 0, x, H);
      for (let y = oy - step; y < H + step; y += step) line(0, y, W, y);
      nextScan -= dt;
      if (nextScan <= 0 && scanY < 0) scanY = 0;
      if (scanY >= 0) {
        scanY += dt * H * .35; scanBand(GOLD, scanY, .07 * boost);
        if (scanY > H + 90) { scanY = -1; nextScan = rnd(7, 14); }
      }
      // flowing mesh waves along the lower part of the screen
      ctx.strokeStyle = GOLD;
      const cols = small ? 16 : 34, rows = 5;
      const wave = (i, j) => [i / cols * W + mouse.px * 14 * (j / rows), H * .74 + j * H * .055 + Math.sin(i * .42 + t * .7 + j * .6) * 16 + Math.sin(i * .17 - t * .4) * 12];
      for (let j = 0; j < rows; j++) {
        alpha((.05 + j * .016) * boost); ctx.beginPath();
        for (let i = 0; i <= cols; i++) ctx[i ? 'lineTo' : 'moveTo'](...wave(i, j));
        ctx.stroke();
      }
      alpha(.04 * boost);
      for (let i = 0; i <= cols; i++) { ctx.beginPath(); for (let j = 0; j < rows; j++) ctx[j ? 'lineTo' : 'moveTo'](...wave(i, j)); ctx.stroke(); }
      for (const n of nodes) {
        n.x = n.hx + Math.sin(t * .23 + n.a) * 14 + Math.sin(t * .11 + n.b) * 10 + mouse.px * 26 * n.z;
        n.y = n.hy + Math.cos(t * .19 + n.b) * 14 + Math.cos(t * .13 + n.a) * 10 + mouse.py * 26 * n.z;
        n.flash = Math.max(0, n.flash - dt * 1.6);
      }
      ctx.strokeStyle = GOLD;
      for (const [i, j] of edges) {
        const p = nodes[i], q = nodes[j];
        alpha((.07 + .13 * Math.min(p.z, q.z)) * boost); line(p.x, p.y, q.x, q.y);
      }
      ctx.fillStyle = GOLD;
      for (const n of nodes) {
        glow(GOLD, n.x, n.y, 8 + 14 * n.z + 16 * n.flash, (.18 * n.z + .5 * n.flash) * boost);
        alpha((.25 + .45 * n.z + .3 * n.flash) * boost); dot(n.x, n.y, 1.2 + 2 * n.z);
        if (mouse.on) {
          const d = Math.hypot(n.x - mouse.x, n.y - mouse.y);
          if (d < 160) { alpha((1 - d / 160) * .45); line(n.x, n.y, mouse.x, mouse.y); }
        }
      }
      spawn -= dt;
      if (spawn <= 0) { fire(Math.floor(rnd(0, nodes.length)), Math.floor(rnd(2, 6))); spawn = rnd(.1, .45); }
      for (let s = signals.length - 1; s >= 0; s--) {
        const g = signals[s], a = nodes[g.from], b = nodes[g.to];
        g.p += dt * g.v;
        if (g.p >= 1) { b.flash = 1; signals.splice(s, 1); if (g.hops > 0) fire(g.to, g.hops - 1); continue; }
        const x = a.x + (b.x - a.x) * g.p, y = a.y + (b.y - a.y) * g.p, tail = Math.max(0, g.p - .18);
        ctx.strokeStyle = PALE; ctx.lineWidth = 1.6; alpha(.65 * boost);
        line(a.x + (b.x - a.x) * tail, a.y + (b.y - a.y) * tail, x, y); ctx.lineWidth = 1;
        glow(PALE, x, y, 9, .8 * boost);
      }
    };
  }

  /* ---------- Theme 2: embedded intelligence ---------- */
  function circuit() {
    const GOLD = '#F5C451', PALE = '#FFE9AE', G = small ? 34 : 42;
    const dirs = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
    const chips = [], traces = [], signals = [], pulses = [];
    const snap = v => Math.round(v / G) * G;

    function addTrace(x, y, d, depth) {
      const pts = [[x, y]]; let len = 0; const segs = [];
      for (let s = 0, n = 3 + Math.floor(rnd(0, 3)); s < n; s++) {
        const steps = 1 + Math.floor(rnd(0, 4));
        const nx = x + dirs[d][0] * G * steps, ny = y + dirs[d][1] * G * steps;
        const l = Math.hypot(nx - x, ny - y); segs.push(l); len += l;
        x = nx; y = ny; pts.push([x, y]);
        d = (d + pick([1, 7])) % 8;              // 45 degree bends, like real PCB routing
      }
      traces.push({ pts, segs, len, depth });
    }
    const chipCount = small ? 2 : 5, names = ['CSI', 'GPIO', 'I2C', 'CPU', 'ADC'];
    for (let c = 0; c < chipCount; c++) {
      const s = G * 2;
      const x = snap((c % 2 ? rnd(.91, .95) : rnd(0, .02)) * W);
      const y = snap(((c + .3) / chipCount) * H);
      chips.push({ x, y, s, name: names[c] });
      for (let i = 1; i < 4; i++) {
        const o = (s / 4) * i;
        addTrace(x + s, y + o, 0, 1); addTrace(x, y + o, 4, 1);
        if (i !== 2) { addTrace(x + o, y, 6, 1); addTrace(x + o, y + s, 2, 1); }
      }
    }
    for (let i = 0, n = Math.round((W * H) / (small ? 26000 : 30000)); i < n; i++)
      addTrace(snap(rnd(0, W)), snap(rnd(0, H)), pick([0, 2, 4, 6]), rnd(.4, .8));

    function at(tr, dist) {
      let i = 0;
      while (i < tr.segs.length - 1 && dist > tr.segs[i]) dist -= tr.segs[i++];
      const f = Math.min(1, Math.max(0, dist / tr.segs[i])), a = tr.pts[i], b = tr.pts[i + 1];
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    }
    const maxSignals = small ? 9 : 24;
    let spawn = 0, ping = 1;
    return (t, dt) => {
      wash('#8E1023', '#4A071100', W * .75, H * .15, Math.max(W, H) * .85);
      wash('#F5C45112', '#F5C45100', W * .2, H * .85, Math.max(W, H) * .5);
      const ox = mouse.px * 14, oy = mouse.py * 14;
      ctx.lineWidth = 1.2; ctx.strokeStyle = GOLD;
      for (const tr of traces) {
        const dx = ox * tr.depth, dy = oy * tr.depth;
        alpha(.19 * tr.depth * boost);
        ctx.beginPath(); tr.pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0] + dx, p[1] + dy)); ctx.stroke();
        const e = tr.pts[tr.pts.length - 1];
        const near = mouse.on && Math.hypot(e[0] + dx - mouse.x, e[1] + dy - mouse.y) < 150;
        alpha((near ? .9 : .4 * tr.depth) * boost);
        ctx.beginPath(); ctx.arc(e[0] + dx, e[1] + dy, 3.5, 0, TAU); ctx.stroke();
        if (near) glow(GOLD, e[0] + dx, e[1] + dy, 16, .6);
      }
      ctx.font = '10px "JetBrains Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const c of chips) {
        const x = c.x + ox, y = c.y + oy;
        ctx.fillStyle = '#3A050D'; alpha(.55); ctx.fillRect(x, y, c.s, c.s);
        ctx.strokeStyle = GOLD; alpha(.45 * boost); ctx.strokeRect(x, y, c.s, c.s);
        ctx.strokeRect(x + 7, y + 7, c.s - 14, c.s - 14);
        ctx.fillStyle = GOLD; alpha(.55 * boost); ctx.fillText(c.name, x + c.s / 2, y + c.s / 2);
      }
      spawn -= dt;
      if (spawn <= 0 && signals.length < maxSignals) {
        signals.push({ tr: pick(traces), d: 0, v: rnd(90, 210), burst: Math.random() < .3 ? 3 : 1 });
        spawn = rnd(.08, .35);
      }
      for (let s = signals.length - 1; s >= 0; s--) {
        const g = signals[s], tr = g.tr, dx = ox * tr.depth, dy = oy * tr.depth;
        g.d += g.v * dt;
        if (g.d > tr.len + 50) {
          const e = tr.pts[tr.pts.length - 1];
          if (Math.random() < .35) pulses.push({ x: e[0] + dx, y: e[1] + dy, r: 4 });
          signals.splice(s, 1); continue;
        }
        for (let b = 0; b < g.burst; b++) {      // bursts read as data packets
          const head = g.d - b * 22;
          if (head < 0 || head > tr.len) continue;
          const h = at(tr, head);
          ctx.strokeStyle = PALE; ctx.lineWidth = 2; alpha(.75 * boost);
          ctx.beginPath(); ctx.moveTo(h[0] + dx, h[1] + dy);
          for (let q = 1; q <= 4; q++) { const p = at(tr, Math.max(0, head - q * 4)); ctx.lineTo(p[0] + dx, p[1] + dy); }
          ctx.stroke(); glow(PALE, h[0] + dx, h[1] + dy, 8, .75 * boost);
        }
      }
      ping -= dt;                                // periodic sensor pulse
      if (ping <= 0) { const tr = pick(traces), e = pick(tr.pts); pulses.push({ x: e[0], y: e[1], r: 4 }); ping = rnd(.9, 2.2); }
      ctx.strokeStyle = GOLD; ctx.lineWidth = 1;
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i]; p.r += dt * 34;
        if (p.r > 48) { pulses.splice(i, 1); continue; }
        const a = (1 - p.r / 48) * .55 * boost;
        alpha(a); ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.stroke();
        alpha(a * .6); ctx.beginPath(); ctx.arc(p.x, p.y, p.r * .55, 0, TAU); ctx.stroke();
      }
    };
  }

  /* ---------- Theme 3: machine vision (white and greys only) ---------- */
  function vision() {
    const WHITE = '#FFFFFF', GREY = '#9A9A9A';
    const PHI = 1.618;
    const ico = [[-1,PHI,0],[1,PHI,0],[-1,-PHI,0],[1,-PHI,0],[0,-1,PHI],[0,1,PHI],[0,-1,-PHI],[0,1,-PHI],[PHI,0,-1],[PHI,0,1],[-PHI,0,-1],[-PHI,0,1]]
      .map(p => p.map(v => v / 1.902));
    const cube = []; for (const x of [-1,1]) for (const y of [-1,1]) for (const z of [-1,1]) cube.push([x*.6, y*.6, z*.6]);
    const N = small ? 70 : 170;
    const ball = Array.from({ length: N }, (_, i) => {
      const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996;
      return [Math.cos(th) * r, y, Math.sin(th) * r];
    });
    const edgesOf = (pts, len) => {
      const out = [];
      pts.forEach((p, i) => pts.forEach((q, j) => {
        if (j > i && Math.abs(Math.hypot(p[0]-q[0], p[1]-q[1], p[2]-q[2]) - len) < .1) out.push([i, j]);
      }));
      return out;
    };
    const shapes = [
      { pts: ball, edges: [], x: .56, y: .2, r: small ? 60 : 105 },
      { pts: ico, edges: edgesOf(ico, 1.05), x: .12, y: .72, r: small ? 46 : 80 },
      { pts: cube, edges: edgesOf(cube, 1.2), x: .9, y: .8, r: small ? 40 : 70 }
    ].slice(0, small ? 2 : 3).map((s, i) => Object.assign(s, {
      seed: rnd(0, TAU), phase: i * 3.1, label: ['OBJECT DETECTED', 'TRACKING', 'INFERENCE'][i]
    }));
    const points = Array.from({ length: small ? 6 : 16 }, () => ({
      x: rnd(0, W), y: rnd(0, H), a: rnd(0, TAU), v: rnd(10, 26), z: rnd(.3, 1), trail: []
    }));

    function brackets(x, y, w, h, c) {
      for (const [cx, cy, sx, sy] of [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]]) {
        ctx.beginPath(); ctx.moveTo(cx + sx * c, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * c); ctx.stroke();
      }
    }
    return (t, dt) => {
      k *= 1.35;                                 // white lines on black need a little more presence
      wash('#1C1C1C', '#00000000', W * .7, H * .2, Math.max(W, H) * .8);
      // perspective floor grid
      const hz = H * .62 + mouse.py * 10, vx = W / 2 - mouse.px * 40;
      ctx.lineWidth = 1; ctx.strokeStyle = GREY; alpha(.14 * boost);
      for (let i = -12; i <= 12; i++) line(vx + i * 12, hz, vx + i * W * .14, H);
      for (let i = 0; i < 12; i++) {
        const f = ((i + t * .22) % 12) / 12, y = hz + (H - hz) * f * f;
        alpha(.18 * f * boost); line(0, y, W, y);
      }
      // wireframes and point cloud, each followed by a detection box
      for (const s of shapes) {
        const cx = s.x * W + Math.sin(t * .13 + s.seed) * 36 + mouse.px * 30;
        const cy = s.y * H + Math.cos(t * .17 + s.seed) * 28 + mouse.py * 30;
        const ay = t * .21 + s.seed, ax = Math.sin(t * .09 + s.seed) * .7;
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        const pr = s.pts.map(([x, y, z]) => {
          const X = x * Math.cos(ay) + z * Math.sin(ay), Z = z * Math.cos(ay) - x * Math.sin(ay);
          const Y = y * Math.cos(ax) - Z * Math.sin(ax), Z2 = Z * Math.cos(ax) + y * Math.sin(ax);
          const f = 3 / (3 - Z2 * .7), px = cx + X * s.r * f, py = cy + Y * s.r * f;
          x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py);
          return [px, py, Z2];
        });
        ctx.strokeStyle = WHITE; alpha(.2 * boost);
        for (const [i, j] of s.edges) line(pr[i][0], pr[i][1], pr[j][0], pr[j][1]);
        ctx.fillStyle = WHITE;
        for (const [x, y, z] of pr) { alpha((.3 + .25 * z) * boost); ctx.fillRect(x - 1, y - 1, 2, 2); }
        const on = Math.max(0, Math.min(1, Math.sin(t * .45 + s.phase) * 2.5));
        if (on > 0) {
          const pad = 14 + (1 - on) * 18, bx = x0 - pad, by = y0 - pad, bw = x1 - x0 + pad * 2, bh = y1 - y0 + pad * 2;
          ctx.strokeStyle = WHITE; alpha(.5 * on * boost); brackets(bx, by, bw, bh, 16);
          alpha(.12 * on * boost); ctx.strokeRect(bx, by, bw, bh);
          ctx.font = '10px "JetBrains Mono", monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
          ctx.fillStyle = WHITE; alpha(.65 * on * boost); ctx.fillText(s.label, bx, by - 5);
        }
      }
      // tracking points with short trails
      for (const p of points) {
        p.a += Math.sin(t * .4 + p.z * 9) * dt * .8;
        p.x = (p.x + Math.cos(p.a) * p.v * dt + W) % W;
        p.y = (p.y + Math.sin(p.a) * p.v * dt + H) % H;
        const x = p.x + mouse.px * 20 * p.z, y = p.y + mouse.py * 20 * p.z;
        const last = p.trail[p.trail.length - 1];
        if (!last || Math.hypot(last[0] - x, last[1] - y) > 6) {
          if (last && Math.hypot(last[0] - x, last[1] - y) > 80) p.trail.length = 0;
          p.trail.push([x, y]); if (p.trail.length > 9) p.trail.shift();
        }
        ctx.strokeStyle = GREY;
        p.trail.forEach((q, i) => { if (i) { alpha(i / 9 * .28 * boost); line(p.trail[i-1][0], p.trail[i-1][1], q[0], q[1]); } });
        ctx.strokeStyle = WHITE; alpha(.45 * p.z * boost); line(x - 5, y, x + 5, y); line(x, y - 5, x, y + 5);
      }
      if (mouse.on) {
        ctx.strokeStyle = WHITE; alpha(.55); brackets(mouse.x - 22, mouse.y - 22, 44, 44, 9);
        for (const p of points) {
          const d = Math.hypot(p.x - mouse.x, p.y - mouse.y);
          if (d < 170) { alpha((1 - d / 170) * .35); line(p.x, p.y, mouse.x, mouse.y); }
        }
      }
      scanBand(WHITE, (t * H * .09) % (H * 1.7), .035 * boost);
    };
  }

  /* ---------- System (Auto): faint grid, slow ambient light, edge lines ---------- */
  const isDark = () => document.documentElement.dataset.mode === 'dark';
  function system() {
    const MINOR = 32, MAJOR = 160, runs = []; let wait = .5;
    const clamp = v => Math.max(-.5, Math.min(.5, v));
    return (t, dt) => {
      const d = isDark(), ink = d ? '#8B949E' : '#334155', trace = d ? '#C9D1D9' : '#2563EB';
      const ox = clamp(mouse.px) * 10, oy = clamp(mouse.py) * 10;   // never more than 5px
      const R = Math.max(W, H) * .65;
      wash(d ? '#3B4A6026' : '#FFFFFFE6', d ? '#3B4A6000' : '#FFFFFF00', W * (.75 + Math.sin(t * .05) * .1), H * (.1 + Math.cos(t * .04) * .08), R);
      wash(d ? '#21283099' : '#E2E8F080', d ? '#21283000' : '#E2E8F000', W * (.1 + Math.cos(t * .037) * .08), H * (.95 + Math.sin(t * .045) * .06), R);
      const sx = (ox + t * 2.5) % MAJOR, sy = (oy + t * 1.6) % MAJOR;   // very slow drift
      ctx.strokeStyle = ink; ctx.lineWidth = 1;
      for (const [step, a] of [[MINOR, d ? .05 : .04], [MAJOR, d ? .1 : .085]]) {
        alpha(a);
        for (let x = (sx % step) - step; x < W + step; x += step) line(Math.round(x) + .5, 0, Math.round(x) + .5, H);
        for (let y = (sy % step) - step; y < H + step; y += step) line(0, Math.round(y) + .5, W, Math.round(y) + .5);
      }
      for (let x = sx - MAJOR; x < W + MAJOR; x += MAJOR)
        for (let y = sy - MAJOR; y < H + MAJOR; y += MAJOR) {
          const near = mouse.on ? Math.max(0, 1 - Math.hypot(x - mouse.x, y - mouse.y) / 170) : 0;
          const cx = Math.round(x) + .5, cy = Math.round(y) + .5;
          alpha((d ? .28 : .22) + near * .35); line(cx - 4, cy, cx + 4, cy); line(cx, cy - 4, cx, cy + 4);
        }
      wait -= dt;
      if (wait <= 0 && runs.length < (small ? 2 : 4)) {
        const across = Math.random() < .5;
        runs.push({ across, lane: Math.floor(rnd(0, (across ? H : W) / MINOR)), age: 0, life: rnd(4, 7), back: Math.random() < .5 });
        wait = rnd(.8, 2);
      }
      ctx.strokeStyle = trace;
      for (let i = runs.length - 1; i >= 0; i--) {
        const r = runs[i]; r.age += dt / r.life;
        if (r.age >= 1) { runs.splice(i, 1); continue; }
        const span = r.across ? W : H, len = 130, head = (r.back ? 1 - r.age : r.age) * (span + len) - len / 2;
        const at = Math.round(r.lane * MINOR + ((r.across ? sy : sx) % MINOR)) + .5;
        for (let q = 0; q < 5; q++) {                  // fading tail, no glow
          const p0 = head + (r.back ? 1 : -1) * q * len / 5, p1 = p0 + (r.back ? 1 : -1) * len / 5;
          alpha(Math.sin(r.age * Math.PI) * (d ? .26 : .22) * (1 - q / 5));
          r.across ? line(p0, at, p1, at) : line(at, p0, at, p1);
        }
      }
    };
  }

  /* ---------- controller ---------- */
  const factories = { system, royal: neural, red: circuit, mono: vision };
  const FADE = .35;
  let cur, fade = 1, name = '', raf = 0, last = 0, time = rnd(0, 100);
  const theme = () => factories[document.documentElement.dataset.palette] ? document.documentElement.dataset.palette : 'system';

  function frame(dt) {
    time += dt;
    const hero = document.getElementById('top');
    const h = hero ? hero.offsetHeight : H;
    const target = .5 + .5 * Math.max(0, 1 - scrollY / h);
    boost += (target - boost) * Math.min(1, dt * 4 || 1);
    mouse.px += (mouse.tx - mouse.px) * Math.min(1, dt * 3);
    const depth = reduce.matches ? 0 : Math.min(scrollY / (H || 1), 3) * .7;
    mouse.py += (mouse.ty - depth - mouse.py) * Math.min(1, dt * 3);
    fade = Math.min(1, fade + dt / FADE);
    ctx.clearRect(0, 0, W, H);
    k = fade; cur(time, dt);
    ctx.globalAlpha = 1;
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const elapsed = now - last;
    if (elapsed < (small ? 32 : 15)) return;     // about 30 fps on phones, 60 on desktop
    last = now;
    frame(Math.min(elapsed, 50) / 1000);
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  function still() { fade = 1; for (let i = 0; i < 40; i++) frame(.05); }
  function start() {
    stop();                                       // guarantees only one loop
    if (document.hidden) return;
    if (reduce.matches) { still(); return; }
    last = performance.now(); raf = requestAnimationFrame(loop);
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const rebuild = w !== W || Math.abs(h - H) > 120;
    W = w; H = h; small = w < 760;
    const dpr = Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (rebuild || !cur) { cur = factories[name = theme()](); fade = 1; }
    start();
  }

  let mode = document.documentElement.dataset.mode;
  new MutationObserver(() => {
    const flipped = mode !== document.documentElement.dataset.mode;
    mode = document.documentElement.dataset.mode;
    if (theme() === name) {                       // System light/dark: fade the new colours in
      if (flipped && name === 'system') { fade = 0; if (reduce.matches) still(); }
      return;
    }
    cur = factories[name = theme()](); fade = 0;   // old scene is dropped, new one fades in
    if (reduce.matches) still();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-palette', 'data-mode'] });

  let timer;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(resize, 150); });
  addEventListener('pointermove', e => {
    if (!fine.matches || reduce.matches || e.pointerType === 'touch') return;
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true;
    mouse.tx = e.clientX / W - .5; mouse.ty = e.clientY / H - .5;
  }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.on = false; mouse.tx = mouse.ty = 0; });
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  reduce.addEventListener('change', start);
  resize();
})();
