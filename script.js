{
  const $ = id => document.getElementById(id);
  const press = (buttons, active) => buttons.forEach(b => b.setAttribute('aria-pressed', b === active));

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t * t * (3 - 2 * t);

  // Navigation: mobile menu, the link for the section in view, and the scene name.
  const nav = $('nav'), menu = $('menu'), links = [...document.querySelectorAll('#links a[href^="#"]')];
  const toggleMenu = open => {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
  };
  menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
  $('links').addEventListener('click', () => toggleMenu(false));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { toggleMenu(false); menu.focus(); }
  });
  const spy = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      const link = links.find(a => a.hash === `#${target.id}`);
      if (!isIntersecting) { link?.removeAttribute('aria-current'); continue; }
      link?.setAttribute('aria-current', 'true');
      $('scene').textContent = target.id === 'story' ? chapters[active].dataset.scene : target.dataset.scene;
    }
  }, { rootMargin: '-45% 0px -55% 0px' });

  // The story. Each chapter is a scene: which layers are down, and how the camera sits.
  const chapters = [...document.querySelectorAll('.chapters article')], years = [...$('years').children];
  const built = (n, cy, zoom, turn) => ({
    y: [0, 1, 2, 3, 4, 5].map(i => i < n ? 0 : 1.5), a: [0, 1, 2, 3, 4, 5].map(i => i < n ? 1 : 0), cy, zoom, turn,
  });
  const SCENES = [
    { y: [0, .4, .95, 1.5, 1.95, 2.75], a: [1, 1, 1, 1, 1, 1], cy: 2.12, zoom: .74, turn: .55 },
    built(1, .05, 1.6, .25),
    built(2, .25, 1.22, .4),
    built(3, .45, 1.08, .6),
    built(3, .45, 1.2, .9),
    built(4, .7, .92, .75),
    built(4, .7, .92, .75),
    built(5, .8, .9, .95),
  ];
  // Label for each scene, and the [segment, distance, height] it points to.
  const CALLOUTS = [
    null,
    ['Messi, 2007', 'The run against Getafe', null],
    ['Tier one', 'G. H. Raisoni College', [134, .3, .3]],
    ['Tier two', 'YCCE and COSMOS', [134, .7, .7]],
    null,
    ['Tier three', 'Virtual Galaxy Infotech', [134, 1.0, 1.15]],
    null,
    ['The frame', 'Four projects', [134, 1.2, 1.38]],
  ];
  const GUIDES = [20, 47, 78];
  // Messi's run against Getafe, sketched as [x, z] on the pitch: from the right of the halfway line, past the keeper.
  const RUN = (() => {
    const p = [[-.05, .34], [.04, .27], [.2, .3], [.4, .25], [.55, .13], [.66, .03], [.76, .1], [.86, .03]], out = [];
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b, c, d] = [p[Math.max(i - 1, 0)], p[i], p[i + 1], p[Math.min(i + 2, p.length - 1)]];
      for (let k = 0; k < 12; k++) {
        const t = k / 12;
        out.push([0, 1].map(n => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3)));
      }
    }
    return [...out, p.at(-1)];
  })();
  let ran = 0, kick = 0;
  const HALF = chapters.findIndex(c => c.id === 'half-time'), LESSON = chapters.findIndex(c => c.id === 'lesson');
  // Each chapter's place on the timeline. Half-time has no date, so it sits between its neighbours.
  const spots = chapters.map(c => years.findIndex(li => li.firstChild.hash === `#${c.id}`));
  spots[HALF] = (spots[HALF - 1] + spots[HALF + 1]) / 2;
  let active = 0, target = 0, at = 0;

  // A chapter is in place when its top meets this line: under the header, or under the drawing on small screens.
  const small = matchMedia('(max-width: 860px)');
  const startLine = () => nav.offsetHeight + (small.matches ? $('stage').offsetHeight : 0);

  // Where the reader is, as a fractional chapter number.
  const readScroll = () => {
    const line = startLine(), tops = chapters.map(c => c.getBoundingClientRect().top - line);
    const next = tops.findIndex(y => y > 0);
    target = next === 0 ? 0 : next === -1 ? tops.length - 1 : next - tops[next] / (tops[next] - tops[next - 1]);
    const now = Math.round(target);
    if (now !== active) {
      active = now;
      $('count').textContent = now + 1;
      if (links[0].hasAttribute('aria-current')) $('scene').textContent = chapters[now].dataset.scene;
      const c = CALLOUTS[now];
      $('callout').classList.toggle('on', !!c);
      if (c) [$('callout').children[0].textContent, $('callout').children[1].textContent] = c;
    }
    years.forEach((li, k) => {
      li.classList.toggle('done', k <= spots[now]);
      li.firstChild.toggleAttribute('aria-current', k === spots[now]);
    });
    const before = Math.floor(target), after = Math.ceil(target);
    $('years').style.setProperty('--p', clamp((spots[before] + (spots[after] - spots[before]) * (target - before)) / 6));
    story?.wake();
  };

  const stretch = (group, api, from, to) => [...group.children].forEach((line, k) => {
    const [x1, y1] = api.project(GUIDES[k], 1.22, from), [x2, y2] = api.project(GUIDES[k], 1.3, to);
    for (const [n, v] of Object.entries({ x1, y1, x2, y2 })) line.setAttribute(n, v.toFixed(1));
  });
  const story = Stadium($('stadium'), (api, dt) => {
    at += (target - at) * (dt === 1 ? 1 : 1 - Math.exp(-dt * 7));
    const i = Math.min(Math.floor(at), SCENES.length - 2), t = ease(clamp((at - i - .2) / .6));
    const a = SCENES[i], b = SCENES[i + 1], blend = (p, q) => p + (q - p) * t;
    const pose = {
      y: a.y.map((v, k) => blend(v, b.y[k])), a: a.a.map((v, k) => blend(v, b.a[k])),
      cy: blend(a.cy, b.cy), zoom: blend(a.zoom, b.zoom), turn: blend(a.turn, b.turn),
    };
    api.pose(pose);
    api.after = () => {
      const c = CALLOUTS[active], rows = clamp(1.25 - Math.abs(at - LESSON) * 2.2), half = clamp(1.4 - Math.abs(at - HALF) * 2.8);
      $('stadium').style.opacity = 1 - Math.max(rows, half * .82);
      $('layers').style.opacity = 1 - Math.max(rows, half);
      drawRows(rows, clamp((at - LESSON + .25) / .5));
      drawNights(half, dt);
      $('guides').style.opacity = clamp(1 - at * 3);
      stretch($('guides'), api, 1.38 + pose.y[4], 1.36 + pose.y[5]);
      // The run draws itself while its chapter is on screen.
      const pitch = clamp(1.7 - Math.abs(at - 1) * 4);
      ran = pitch ? (calm.matches ? 1 : Math.min(ran + dt / 3.4, 1)) : 0;
      $('run').style.opacity = $('ball').style.opacity = pitch;
      const path = pitch ? RUN.slice(0, 2 + Math.round(ease(ran) * (RUN.length - 2))).map(([x, z]) => api.point(x, .016, z)) : [];
      if (pitch) {
        $('run').setAttribute('points', path.map(q => q.map(v => v.toFixed(1)).join()).join(' '));
        $('ball').setAttribute('cx', path.at(-1)[0]);
        $('ball').setAttribute('cy', path.at(-1)[1]);
      }
      const near = c ? clamp(1.6 - Math.abs(at - active) * 4) : 0;
      $('leader').style.opacity = near;
      if (near) {
        const [x, y] = c[2] ? api.project(...c[2]) : path.at(-1), box = $('callout');
        const left = box.offsetLeft, foot = box.offsetTop + box.offsetHeight, beside = x < left && y < foot + 20;
        const sx = beside ? left : clamp(x, left + 16, left + box.offsetWidth - 16), sy = beside ? foot - box.offsetHeight / 2 : foot;
        $('leader').setAttribute('points', `${sx},${sy} ${x.toFixed(1)},${y.toFixed(1)}`);
      }
    };
  });
  if (!story) $('stage').classList.add('flat');

  // Half-time: two cards. The shirt goes up, then the free kick bends in.
  const bend = $('bend'), bendLength = bend.getTotalLength();
  function drawNights(opacity, dt) {
    const nights = $('nights');
    nights.style.opacity = opacity;
    nights.classList.toggle('on', opacity > .5);
    kick = opacity > .5 ? (calm.matches ? 1.6 : Math.min(kick + dt / 1.5, 1.6)) : 0;
    const t = ease(clamp(kick - .6)), p = bend.getPointAtLength(bendLength * t);
    $('reveal').style.strokeDashoffset = 1 - t;
    $('shot').setAttribute('cx', p.x);
    $('shot').setAttribute('cy', p.y);
    $('shot').setAttribute('r', 5 - 2 * t);
    nights.classList.toggle('goal', t === 1);
  }

  // The 1,000-row dataset, 848 of them copies.
  const rows = $('rows'), pen = rows.getContext('2d');
  const copies = (() => {
    const order = [...Array(1000).keys()];
    let seed = 11;
    for (let i = 999; i > 0; i--) {
      seed = seed * 16807 % 2147483647;
      const j = seed % (i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    return new Map(order.slice(0, 848).map((row, k) => [row, k / 848]));
  })();
  function drawRows(opacity, t) {
    rows.style.opacity = opacity;
    if (!opacity) return;
    const r = Math.min(devicePixelRatio, 2), w = rows.clientWidth, h = rows.clientHeight;
    if (rows.width !== Math.round(w * r)) { rows.width = Math.round(w * r); rows.height = Math.round(h * r); }
    pen.setTransform(r, 0, 0, r, 0, 0);
    pen.clearRect(0, 0, w, h);
    const cell = Math.min(w * .84 / 40, h * .7 / 25), x0 = (w - cell * 40) / 2, y0 = (h - cell * 25) / 2, s = cell * .62;
    for (let i = 0; i < 1000; i++) {
      const x = x0 + i % 40 * cell, y = y0 + Math.floor(i / 40) * cell, gone = copies.has(i) && copies.get(i) < t;
      if (gone) {
        pen.strokeStyle = 'rgba(185, 38, 42, .55)';
        pen.lineWidth = 1;
        pen.strokeRect(x + .5, y + .5, s, s);
      } else {
        pen.fillStyle = '#25408f';
        pen.fillRect(x, y, s + 1, s + 1);
      }
    }
  }

  // The last scene: everything in place but the roof.
  Stadium($('finale'), api => {
    api.pose({ y: [0, 0, 0, 0, 0, 1.3], a: [1, 1, 1, 1, 1, 1], cy: 1.3, zoom: .88, turn: .6 });
    api.after = () => stretch($('hoist'), api, 1.38, 2.66);
  });

  addEventListener('scroll', readScroll, { passive: true });
  addEventListener('resize', readScroll);
  readScroll();
  document.querySelectorAll('main > section').forEach(s => spy.observe(s));

  // Play the story: scroll through it at reading pace until the reader takes over.
  const tour = $('tour');
  let touring = 0;
  const stopTour = () => {
    cancelAnimationFrame(touring);
    touring = 0;
    document.documentElement.style.scrollBehavior = '';
    tour.classList.remove('playing');
    tour.lastElementChild.textContent = 'Play the story';
  };
  tour.addEventListener('click', () => {
    if (touring) return stopTour();
    const stops = chapters.map(c => scrollY + c.getBoundingClientRect().top - startLine());
    // On a small screen a long chapter can run past the timeline; drift down through it while it is read.
    const room = innerHeight - startLine() - tour.closest('.hud').offsetHeight;
    const spill = chapters.map(c => Math.max(0, c.offsetHeight - room));
    let next = Math.max(0, stops.findIndex(y => y > scrollY + 8)), from = scrollY, begun = 0;
    document.documentElement.style.scrollBehavior = 'auto';
    tour.classList.add('playing');
    tour.lastElementChild.textContent = 'Pause';
    // 1.6 s to move, then a pause long enough to read the chapter.
    const step = now => {
      begun ||= now;
      const t = (now - begun) / 1000, hold = 1.6 + chapters[next].textContent.length * .034;
      scrollTo(0, from + (stops[next] - from) * ease(clamp(t / 1.6)) + spill[next] * ease(clamp((t - 1.6) / hold)));
      if (t > hold + 1.6) {
        from = stops[next] + spill[next];
        begun = 0;
        if (++next === stops.length) {
          stopTour();
          return $('projects').scrollIntoView({ behavior: 'smooth' });
        }
      }
      touring = requestAnimationFrame(step);
    };
    touring = requestAnimationFrame(step);
  });
  for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown']) {
    addEventListener(type, e => { if (touring && !e.composedPath().includes(tour)) stopTour(); }, { passive: true });
  }

  // PatchCore: slide between the photo and the pipeline's output.
  const compare = $('compare'), over = compare.querySelector('.over');
  compare.querySelector('input').addEventListener('input', e => compare.style.setProperty('--x', `${e.target.value}%`));
  const views = [...compare.querySelectorAll('[data-v]')];
  views.forEach(b => b.addEventListener('click', () => { press(views, b); over.src = over.dataset[b.dataset.v]; }));

  // DocCite: results of the two search methods, from eval/run_eval.py.
  const search = $('search'), modes = [...search.querySelectorAll('[data-v]')];
  modes.forEach(b => b.addEventListener('click', () => {
    press(modes, b);
    search.dataset.mode = b.dataset.v;
    $('hits').textContent = b.dataset.v === 'hybrid' ? 14 : 12;
  }));

  // Glucentra: same odds formula and display bands as backend/model_predict.py.
  const risk = $('risk');
  const updateRisk = () => {
    const base = $('life').value / 100;
    const odds = base / (1 - base) * risk.elements.fam.value;
    const final = Math.min(odds / (1 + odds), .99);
    const [number, band] = $('riskout').children;
    number.textContent = `${(final * 100).toFixed(1)}%`;
    band.textContent = final >= .5 ? 'High' : final >= .25 ? 'Moderate' : 'Low';
    $('lifeout').textContent = `${$('life').value}%`;
    risk.style.setProperty('--base', base * 100);
    risk.style.setProperty('--risk', final * 100);
  };
  risk.addEventListener('input', updateRisk);
  risk.addEventListener('submit', e => e.preventDefault());
  updateRisk();

  // Skills: highlight what a project used.
  const filters = [...$('filter').querySelectorAll('button')], skills = [...$('groups').querySelectorAll('li')];
  filters.forEach(b => b.addEventListener('click', () => {
    press(filters, b);
    skills.forEach(li => li.classList.toggle('dim', !!b.dataset.p && !li.dataset.p.split(' ').includes(b.dataset.p)));
  }));

  // Contact.
  const EMAIL = 'kimmatkarvedang@gmail.com';
  $('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      $('copy').classList.add('done');
      $('copy').setAttribute('aria-label', 'Email address copied');
      setTimeout(() => {
        $('copy').classList.remove('done');
        $('copy').setAttribute('aria-label', 'Copy email address');
      }, 2000);
    } catch {
      getSelection().selectAllChildren(document.querySelector('.mail a'));
    }
  });
  $('write').addEventListener('submit', e => {
    e.preventDefault();
    const { name, message } = e.target.elements;
    location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Portfolio message from ${name.value}`)}&body=${encodeURIComponent(message.value)}`;
    $('wrote').textContent = `If no draft opened, write to ${EMAIL} instead.`;
  });
}
