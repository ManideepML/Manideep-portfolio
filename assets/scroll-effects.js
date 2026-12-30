/* Scroll reveals, timelines and progress bar. Theme comes from <html data-palette>.
   Nothing is hidden unless this script runs; each element goes wait -> run -> done, once per visit. */
(() => {
  const root = document.documentElement;
  if (!('IntersectionObserver' in window)) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const theme = () => root.dataset.palette || 'system';
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, cls, parent) => { const n = document.createElement(tag); n.className = cls; if (parent) parent.appendChild(n); return n; };
  const svg = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const a in attrs) n.setAttribute(a, attrs[a]);
    if (parent) parent.appendChild(n); return n;
  };

  /* ---------- progress bar (runs even with reduced motion) ---------- */
  const bar = el('div', 'fx-progress', document.querySelector('nav'));
  bar.setAttribute('aria-hidden', 'true');
  el('i', 'fx-fill', bar);
  const head = el('span', 'fx-head', bar);
  el('b', '', head);

  /* ---------- split skill lists into inline spans (same text, same layout) ---------- */
  const skillBox = document.querySelector('#about .two > div:last-child');
  if (skillBox) $$('p', skillBox).forEach(p => {
    [...p.childNodes].filter(n => n.nodeType === 3).forEach(node => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/([,;]\s*)/).forEach((part, i) => {
        const name = part.trim();
        if (i % 2 || !name) { frag.append(part); return; }
        frag.append(part.slice(0, part.indexOf(name)));
        el('span', 'fx-skill', frag).textContent = name;
      });
      node.replaceWith(frag);
    });
  });

  /* ---------- targets ---------- */
  const targets = [];
  const add = (list, type, stagger = 0) => list.forEach((node, i) => {
    node.classList.add('fx', 'fx-' + type);
    node.style.setProperty('--d', (i * stagger) + 'ms');
    targets.push(node);
  });
  add($$('section h2:not(#r-title)').filter(h => !h.closest('dialog')), 'title');
  add($$('.project'), 'card', 70);
  $$('.project').forEach(c => [...c.children].forEach((child, i) => child.style.setProperty('--i', i)));
  add($$('.fx-skill'), 'chip', 70);
  if (skillBox) $$('p', skillBox).forEach((p, g) => $$('.fx-skill', p).forEach(c => c.style.setProperty('--g', g)));
  $$('#experience .two > div').forEach(col => add($$('.item', col), 'entry', 110));
  add($$('#certificates li'), 'cert', 100);
  add($$('#contact .two > div, #contact form'), 'contact', 100);

  const state = new Map(targets.map(t => [t, 'wait']));
  const timers = new Map();

  function finish(t) {
    if (state.get(t) === 'done') return;
    state.set(t, 'done');
    clearTimeout(timers.get(t));
    io.unobserve(t);
    t.classList.remove('fx-wait', 'fx-run');
    t.classList.add('fx-done');
    $$(':scope > .fx-deco', t).forEach(d => d.remove());
  }

  /* temporary decorations, built for whichever theme is active at reveal time */
  function decorate(t) {
    const type = t.classList.contains('fx-title') ? 'title' : t.classList.contains('fx-card') ? 'card'
      : t.classList.contains('fx-cert') ? 'cert' : null;
    if (!type) return;
    const th = theme();
    if (th === 'system' && type !== 'title') return;   // System mode has no decorations
    const d = el('span', 'fx-deco', t);
    d.setAttribute('aria-hidden', 'true');
    if (type === 'title') {
      const s = svg('svg', { class: 'fx-lead', viewBox: '0 0 120 44' }, d);
      if (th === 'royal') {
        ['M2 4 L44 16 L78 12 L118 24', 'M10 40 L44 16', 'M46 42 L78 12 L96 40 L118 24'].forEach(p => svg('path', { d: p, pathLength: 1 }, s));
        [[2,4],[10,40],[44,16],[46,42],[78,12],[96,40],[118,24]].forEach(([x, y], i) => svg('circle', { cx: x, cy: y, r: 2.6, style: `--n:${i}` }, s));
      } else if (th === 'red') {
        ['M0 6 H40 L58 24 H120', 'M0 40 H28 L44 24 H120'].forEach(p => svg('path', { d: p, pathLength: 1 }, s));
        [[2,6],[2,40],[58,24]].forEach(([x, y], i) => svg('circle', { cx: x, cy: y, r: 3, style: `--n:${i}` }, s));
      }
      el('i', 'fx-sweep', d);
      el('i', 'fx-beam', d);
      el('i', 'fx-lock', d);
    }
    if (type === 'card') {
      const s = svg('svg', { class: 'fx-border' }, d);
      svg('rect', { x: 1, y: 1, width: 'calc(100% - 2px)', height: 'calc(100% - 2px)', rx: 8, pathLength: 100, class: 'fx-trace' }, s);
      svg('rect', { x: 1, y: 1, width: 'calc(100% - 2px)', height: 'calc(100% - 2px)', rx: 8, pathLength: 100, class: 'fx-pulse' }, s);
      for (let i = 0; i < 4; i++) el('i', 'fx-node n' + i, d);
      el('i', 'fx-beam', d);
      el('i', 'fx-lock', d);
      const words = { red: ['INITIALISING', 'ONLINE'], mono: ['SCANNING', 'FEATURE EXTRACTION', 'DETECTED'] }[th];
      if (words) { const box = el('span', 'fx-status', d); words.forEach((w, i) => { const x = el('em', 'w' + i, box); x.textContent = w; }); }
    }
    if (type === 'cert') { el('i', 'fx-sweep', d); el('i', 'fx-lock', d); }
  }

  function reveal(t) {
    if (state.get(t) !== 'wait') return;
    state.set(t, 'run');
    io.unobserve(t);
    decorate(t);
    t.classList.remove('fx-wait');
    t.classList.add('fx-run');
    const delay = parseInt(t.style.getPropertyValue('--d')) || 0;
    const life = t.classList.contains('fx-card') ? 1900 : t.classList.contains('fx-title') ? 1200 : 900;
    timers.set(t, setTimeout(() => finish(t), delay + life));
    if (t.classList.contains('fx-chip') && !t.previousElementSibling?.classList.contains('fx-chip')) setTimeout(() => wire(), 500);
    if (t.closest('#contact')) converge();
  }

  const io = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) reveal(e.target); }),
    { threshold: .12, rootMargin: '0px 0px -6% 0px' });

  /* ---------- skills: short-lived connections between neighbours, and on hover ---------- */
  let web, webTimer;
  function wire(focus) {
    if (!skillBox || reduce.matches || theme() === 'system') return;
    if (web) web.remove();
    const box = skillBox.getBoundingClientRect();
    const pts = $$('.fx-skill', skillBox).map(s => {
      const r = s.getClientRects()[0];
      return r && { s, x: r.left - box.left + r.width / 2, y: r.bottom - box.top };
    }).filter(Boolean);
    web = svg('svg', { class: 'fx-web' + (focus ? ' hover' : ''), 'aria-hidden': 'true' }, skillBox);
    const link = (a, b) => {
      const d = theme() === 'red'
        ? `M${a.x} ${a.y} V${(a.y + b.y) / 2} H${b.x} V${b.y}`
        : `M${a.x} ${a.y} L${b.x} ${b.y}`;
      svg('path', { d, pathLength: 1 }, web);
      [a, b].forEach(p => svg('circle', { cx: p.x, cy: p.y, r: 2 }, web));
    };
    if (focus) {
      const me = pts.find(p => p.s === focus);
      if (me) pts.filter(p => p !== me).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))
        .slice(0, 3).forEach(p => link(me, p));
    } else {
      pts.slice(1).forEach((p, i) => link(pts[i], p));
      clearTimeout(webTimer);
      webTimer = setTimeout(() => web && !web.classList.contains('hover') && web.remove(), 1600);
    }
  }
  $$('.fx-skill').forEach(s => {
    s.addEventListener('pointerenter', () => { clearTimeout(webTimer); wire(s); });
    s.addEventListener('pointerleave', () => { if (web) web.remove(); });
  });

  /* ---------- contact: pathways / brackets converge on the buttons ---------- */
  let converged = false;
  function converge() {
    const sec = document.getElementById('contact'), row = sec.querySelector('.row');
    if (converged || reduce.matches || theme() === 'system') return;
    converged = true;
    const S = sec.getBoundingClientRect(), R = row.getBoundingClientRect();
    const W = S.width, H = S.height, x = R.left - S.left + R.width / 2, y = R.top - S.top + R.height / 2;
    const d = el('div', 'fx-converge', sec);
    d.setAttribute('aria-hidden', 'true');
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}` }, d);
    const from = [[0, 0], [W * .3, 0], [W * .75, 0], [W, H * .25], [W, H], [W * .5, H], [0, H], [0, H * .45]];
    from.slice(0, W < 700 ? 5 : 8).forEach(([a, b], i) => {
      const path = theme() === 'red'
        ? `M${a} ${b} V${(b + y) / 2} L${a + Math.sign(x - a) * 24} ${(b + y) / 2 + Math.sign(y - b) * 24} H${x} V${y}`
        : `M${a} ${b} Q${(a + x) / 2 + (i % 2 ? 60 : -60)} ${(b + y) / 2} ${x} ${y}`;
      svg('path', { d: path, pathLength: 1, style: `--n:${i}` }, s);
      svg('circle', { cx: a + (x - a) * .12, cy: b + (y - b) * .12, r: 2.5 }, s);
    });
    for (let i = 0; i < 4; i++) el('i', 'fx-target t' + i, d);
    sec.classList.add('fx-acquired');
    setTimeout(() => { d.remove(); sec.classList.remove('fx-acquired'); }, 2600);
  }

  /* ---------- scroll-driven: progress, spine, timelines, hero depth ---------- */
  const spine = el('div', 'fx-spine', document.body);
  spine.setAttribute('aria-hidden', 'true');
  el('i', 'fx-fill', spine);
  el('span', 'fx-head', spine);
  const sections = $$('body > section');
  const marks = sections.map(() => el('b', '', spine));
  const lines = $$('#experience .two > div').map(col => {
    const line = el('span', 'fx-line', col);
    line.setAttribute('aria-hidden', 'true');
    el('i', '', line);
    return { col, line, items: $$('.item', col), max: 0 };
  });
  const hero = document.getElementById('top');
  const heroParts = hero ? [...hero.querySelector('.wrap').children] : [];
  let ticking = false;

  function update() {
    ticking = false;
    const y = scrollY, vh = innerHeight, max = root.scrollHeight - vh;
    const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    bar.style.setProperty('--p', p);
    head.style.transform = `translateX(${p * bar.clientWidth}px)`;

    state.forEach((s, t) => {            // anything skipped past is shown without replaying
      if (s === 'wait' && !t.hidden) { const r = t.getBoundingClientRect(); if (r.height && r.bottom < 0) finish(t); }
    });

    if (sections.length) {
      const top = sections[0].offsetTop, end = sections[sections.length - 1].offsetTop + sections[sections.length - 1].offsetHeight;
      const h = end - top, sp = Math.min(1, Math.max(0, (y + vh * .8 - top) / h));
      spine.style.top = top + 'px'; spine.style.height = h + 'px';
      spine.style.setProperty('--p', sp);
      spine.querySelector('.fx-head').style.transform = `translateY(${sp * h}px)`;
      sections.forEach((s, i) => {
        const at = s.offsetTop - top + 76;
        marks[i].style.top = at + 'px';
        const on = sp * h >= at;
        marks[i].classList.toggle('on', on);
        const r = s.getBoundingClientRect();
        s.classList.toggle('fx-active', r.top < vh * .6 && r.bottom > vh * .4);
      });
    }

    lines.forEach(l => {
      if (!l.items.length) return;
      const first = l.items[0], last = l.items[l.items.length - 1];
      const start = first.offsetTop, len = last.offsetTop + last.offsetHeight - start;
      l.line.style.cssText = `top:${start}px;left:${first.offsetLeft}px;height:${len}px`;
      const top = first.getBoundingClientRect().top;
      l.max = reduce.matches ? 1 : Math.max(l.max, Math.min(1, Math.max(0, (vh * .85 - top) / len)));
      l.line.style.setProperty('--p', l.max);     // only ever grows
    });

    if (hero && !reduce.matches) {
      const t = Math.min(1, y / hero.offsetHeight), wide = innerWidth > 760, calm = theme() === 'system';
      heroParts.forEach((n, i) => {
        n.style.transform = wide ? `translate3d(0,${t * (i ? -28 : 46) * (calm ? .2 : 1)}px,0)` : '';
        n.style.opacity = calm ? 1 : 1 - t * (wide ? .35 : .15);
      });
    }
  }
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(request).observe(document.body);

  /* ---------- access first: navigation, keyboard, filters, print ---------- */
  const finishAll = list => list.forEach(finish);
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', () => {
    const dest = document.querySelector(a.getAttribute('href'));
    if (dest) finishAll(targets.filter(t => dest.contains(t)));
  }));
  document.addEventListener('focusin', e => finishAll(targets.filter(t => t.contains(e.target))));
  $$('[data-f]').forEach(b => b.addEventListener('click', () => { finishAll(targets.filter(t => t.classList.contains('fx-card'))); request(); }));
  addEventListener('beforeprint', () => finishAll(targets));
  document.addEventListener('visibilitychange', () => root.classList.toggle('fx-paused', document.hidden));
  new MutationObserver(() => {                    // theme switch: never re-hide or replay
    finishAll(targets.filter(t => state.get(t) === 'run'));
    if (web) web.remove();
    request();
  }).observe(root, { attributes: true, attributeFilter: ['data-palette'] });

  root.classList.add('fx-on');
  if (reduce.matches) finishAll(targets);
  else targets.forEach(t => { t.classList.add('fx-wait'); io.observe(t); });
  const linked = location.hash && document.querySelector(location.hash);
  if (linked) finishAll(targets.filter(t => linked.contains(t)));
  reduce.addEventListener('change', () => { if (reduce.matches) { finishAll(targets); request(); } });
  update();
})();
