// A stadium in six layers, drawn like a technical illustration. Plain WebGL.
// Layers: 0 ground, 1 diploma, 2 degree, 3 work, 4 projects, 5 roof.
const Stadium = (() => {
  const SEG = 144, TAU = Math.PI * 2;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const PAPER = rgb('#edeae1'), CONCRETE = rgb('#d9d4c8'), STONE = rgb('#9d978a'), BLUE = rgb('#2b4899');
  const GOLD = rgb('#d6a63a'), YELLOW = rgb('#ffd84a'), INK = rgb('#2b2a28'), RED = rgb('#d12c2c'), GRASS = rgb('#7f9f4b'), WHITE = [1, 1, 1];

  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  // Rounded-rectangle outline, d units outside the pitch edge.
  const outline = (t, d) => {
    const e = 2 / (2.9 - .35 * Math.min(Math.max(d, 0), 1)), c = Math.cos(t), s = Math.sin(t);
    return [Math.sign(c) * Math.abs(c) ** e * (1.16 + d), Math.sign(s) * Math.abs(s) ** e * (.8 + d)];
  };
  // Angles that space the segments evenly around that outline.
  const ANGLES = (() => {
    const N = 2400, length = [0];
    let last = outline(0, .6);
    for (let i = 1; i <= N; i++) {
      const p = outline(i / N * TAU, .6);
      length.push(length[i - 1] + Math.hypot(p[0] - last[0], p[1] - last[1]));
      last = p;
    }
    const out = [];
    for (let i = 0, k = 0; i <= SEG; i++) {
      while (k < N && length[k] < i / SEG * length[N]) k++;
      out.push(k / N * TAU);
    }
    return out;
  })();
  const at = (i, d, y) => {
    const n = ((i % SEG) + SEG) % SEG, k = Math.floor(n);
    const [x, z] = outline(ANGLES[k] + (ANGLES[k + 1] - ANGLES[k]) * (n - k), d);
    return [x, y, z];
  };

  function mesh() {
    const tri = [], line = [];
    const quad = (a, b, c, d, color) => {
      const u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const l = Math.hypot(...n) || 1;
      for (const p of [a, b, c, a, c, d]) tri.push(...p, n[0] / l, n[1] / l, n[2] / l, ...color);
    };
    const stroke = (a, b, color) => line.push(...a, 0, 0, 0, ...color, ...b, 0, 0, 0, ...color);
    // One strip of the ring between two [d, y] points of the cross-section.
    const strip = (i, p, q, color, w = 1) => quad(at(i, ...p), at(i + w, ...p), at(i + w, ...q), at(i, ...q), color);
    const ring = (d, y, color) => { for (let i = 0; i < SEG; i++) stroke(at(i, d, y), at(i + 1, d, y), color); };
    return { tri, line, quad, stroke, strip, ring };
  }

  function ground() {
    const m = mesh(), flat = (x0, z0, x1, z1, y, c) => m.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], c);
    for (let i = 0; i < SEG; i++) {
      m.strip(i, [-.5, .004], [.06, .004], mix(GRASS, CONCRETE, .35));
      for (let r = 0; r < 8; r++) m.strip(i, [.06 + r * .23, 0], [.29 + r * .23, 0], mix(CONCRETE, PAPER, .25 + r / 9.3));
    }
    for (let s = 0; s < 12; s++) flat(-.93 + s * .155, -.58, -.775 + s * .155, .58, .01, mix(GRASS, WHITE, s % 2 ? .1 : 0));
    const mark = (x0, z0, x1, z1) => flat(Math.min(x0, x1) - .006, Math.min(z0, z1) - .006, Math.max(x0, x1) + .006, Math.max(z0, z1) + .006, .014, WHITE);
    const box = (x0, z0, x1, z1) => { mark(x0, z0, x1, z0); mark(x0, z1, x1, z1); mark(x0, z0, x0, z1); mark(x1, z0, x1, z1); };
    box(-.86, -.52, .86, .52);
    mark(0, -.52, 0, .52);
    for (const s of [-1, 1]) { box(s * .86, -.27, s * .6, .27); box(s * .86, -.12, s * .77, .12); }
    for (let i = 0; i < 40; i++) {
      const p = (k, r) => [Math.cos(k / 40 * TAU) * r, .014, Math.sin(k / 40 * TAU) * r];
      m.quad(p(i, .144), p(i + 1, .144), p(i + 1, .156), p(i, .156), WHITE);
    }
    // City blocks fading into the paper.
    for (let n = 0; n < 420; n++) {
      const x = (random() - .5) * 9, z = (random() - .5) * 9, w = .1 + random() * .2, l = .1 + random() * .24, h = .05 + random() * .26;
      const far = Math.hypot(x, z), near = (Math.abs(x) / 2.95) ** 2.4 + (Math.abs(z) / 2.55) ** 2.4;
      if (near < 1 || far > 4.3) continue;
      const fade = Math.min(1, (4.3 - far) / 1.4) * .55, c = mix(PAPER, CONCRETE, fade), k = mix(PAPER, STONE, fade);
      const P = [[x - w, z - l], [x + w, z - l], [x + w, z + l], [x - w, z + l]];
      flat(x - w, z - l, x + w, z + l, h, mix(c, WHITE, .25));
      P.forEach((a, i) => {
        const b = P[(i + 1) % 4];
        m.quad([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], h, b[1]], [a[0], h, a[1]], c);
        m.stroke([a[0], h, a[1]], [b[0], h, b[1]], k);
        m.stroke([a[0], 0, a[1]], [a[0], h, a[1]], k);
      });
    }
    return m;
  }

  // Messi's shirt number, picked out in the seats of the far stand. Rows run bottom to top.
  const TEN = ['.## .####.', '.## ##..##', '.## ##..##', '.## ##..##', '.## ##..##', '### ##..##', '.## .####.'];

  function tier(d0, d1, y0, y1, rows, seat, foot, lettering = []) {
    const m = mesh(), dd = (d1 - d0) / rows, dy = (y1 - y0) / rows, out = d1 + .07;
    for (let i = 0; i < SEG; i++) {
      const aisle = i % 12 === 0;
      for (let r = 0; r < rows; r++) {
        const lit = lettering[r]?.[i - 121] === '#', tone = random() * .13;
        const c = aisle ? CONCRETE : lit ? YELLOW : mix(seat, WHITE, tone), d = d0 + r * dd, y = y0 + r * dy;
        m.strip(i, [d, y], [d, y + dy], mix(c, INK, lit ? .04 : .22));
        m.strip(i, [d, y + dy], [d + dd, y + dy], c);
      }
      m.strip(i, [d0, y0 - .06], [d0, y0], CONCRETE);
      m.strip(i, [d1, y1], [out, y1], CONCRETE);
      m.strip(i, [out, foot], [out, y1], mix(CONCRETE, seat, i % 4 ? .1 : .3));
      m.strip(i, [d0, y0 - .06], [out, foot], mix(CONCRETE, INK, .3));
      if (i % 4 === 0) m.stroke(at(i, out, foot), at(i, out, y1), INK);
    }
    m.ring(out, y1, INK);
    m.ring(out, foot, INK);
    m.ring(out, foot + (y1 - foot) * .7, mix(INK, CONCRETE, .4));
    m.ring(d0, y0, mix(INK, CONCRETE, .3));
    return m;
  }

  function frame() {
    const m = mesh();
    for (let i = 0; i < SEG; i += 3) {
      const [a, b] = [.5, 1.38];
      m.strip(i, [1.23, a], [1.23, b], INK, .5);
      m.quad(at(i, 1.19, a), at(i, 1.23, a), at(i, 1.23, b), at(i, 1.19, b), INK);
      m.quad(at(i + .5, 1.19, a), at(i + .5, 1.23, a), at(i + .5, 1.23, b), at(i + .5, 1.19, b), INK);
    }
    for (const [y, h] of [[1.3, .045], [.98, .025], [.62, .025]]) {
      for (let i = 0; i < SEG; i++) {
        m.strip(i, [1.235, y], [1.235, y + h], INK);
        m.strip(i, [1.185, y], [1.185, y + h], INK);
        m.strip(i, [1.185, y + h], [1.235, y + h], mix(INK, WHITE, .2));
      }
    }
    return m;
  }

  function roof() {
    const m = mesh(), dark = mix(RED, INK, .45);
    const shape = [[1.3, 1.44], [1.0, 1.55], [.7, 1.62], [.42, 1.65], [.16, 1.64], [-.06, 1.6], [-.26, 1.55]];
    for (let i = 0; i < SEG; i++) {
      for (let r = 0; r < shape.length - 1; r++) {
        const odd = (Math.floor(i / 4) + r) % 2, c = r > 3 ? mix(RED, PAPER, .62) : RED;
        m.strip(i, shape[r], shape[r + 1], mix(c, odd ? INK : WHITE, odd ? .07 : .05));
        if (i % 4 === 0) m.stroke(at(i, ...shape[r]), at(i, ...shape[r + 1]), dark);
      }
      m.strip(i, [1.3, 1.36], [1.3, 1.44], mix(RED, INK, .2));
      m.strip(i, [-.26, 1.47], [-.26, 1.55], RED);
      m.strip(i, [-.26, 1.55], [-.33, 1.55], RED);
      m.strip(i, [-.33, 1.47], [-.33, 1.55], RED);
    }
    shape.forEach(p => m.ring(...p, dark));
    m.ring(1.3, 1.36, dark);
    return m;
  }

  const LAYERS = [
    ground(),
    tier(.06, .44, .1, .34, 7, STONE, .02),
    tier(.4, .8, .42, .74, 7, BLUE, .36, TEN),
    tier(.74, 1.1, .82, 1.2, 7, GOLD, .74),
    frame(),
    roof(),
  ].map(({ tri, line }) => ({ tri: new Float32Array(tri), line: new Float32Array(line) }));

  const VERT = `
attribute vec3 p, n, c; uniform mat4 m; uniform float y, shadow, bias; uniform vec3 L; varying vec3 vn, vc;
void main(){
  vec3 q = p + vec3(0., y, 0.);
  if(shadow > .5){ q -= L*(q.y/L.y); q.y = .016; }
  gl_Position = m*vec4(q, 1.); gl_Position.z -= bias; vn = n; vc = c;
}`;
  // Layers fade by dithering, so they need no sorting and look printed.
  const FRAG = `
precision highp float; uniform vec3 L, V; uniform float alpha, shadow, line; varying vec3 vn, vc;
void main(){
  float d = fract(52.9829189*fract(dot(floor(gl_FragCoord.xy*.5), vec2(.06711056, .00583715))));
  if(alpha <= d) discard;
  if(shadow > .5){ gl_FragColor = vec4(.17, .15, .12, 1.)*.2; return; }
  if(line > .5){ gl_FragColor = vec4(vc, 1.)*.6; return; }
  vec3 n = normalize(vn); if(dot(n, V) < 0.) n = -n;
  gl_FragColor = vec4(vc*(.62 + .5*max(dot(n, L), 0.)), 1.);
}`;

  return function (canvas, onframe) {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, stencil: true });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('Stadium shader:', gl.getShaderInfoLog(shader));
        return null;
      }
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    const U = Object.fromEntries(['m', 'y', 'shadow', 'bias', 'L', 'V', 'alpha', 'line'].map(n => [n, gl.getUniformLocation(program, n)]));
    const attributes = ['p', 'n', 'c'].map(n => gl.getAttribLocation(program, n));
    attributes.forEach(a => gl.enableVertexAttribArray(a));
    const buffer = data => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return { b, count: data.length / 9 };
    };
    const layers = LAYERS.map(l => ({ tri: buffer(l.tri), line: buffer(l.line) }));
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const TILT = .6, ce = Math.cos(TILT), se = Math.sin(TILT);
    let pose = { y: [0, 0, 0, 0, 0, 0], a: [1, 1, 1, 1, 1, 1], cy: .5, zoom: 1, turn: .5 };
    let view, spin = 0, drag = null, clock = 0, last = 0, raf = 0, visible = false, w = 1, h = 1;

    const paint = ({ b, count }, mode) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      attributes.forEach((a, i) => gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 36, i * 12));
      gl.drawArrays(mode, 0, count);
    };

    function look() {
      const az = pose.turn + spin + Math.sin(clock * .22) * .12, ca = Math.cos(az), sa = Math.sin(az);
      const s = Math.min(w / 6.1, h / 5) * pose.zoom;
      view = { ca, sa, s };
      const kx = 2 * s / w, ky = 2 * s / h, kz = .1;
      gl.uniformMatrix4fv(U.m, false, [
        ca * kx, se * sa * ky, ce * sa * kz, 0,
        0, ce * ky, -se * kz, 0,
        sa * kx, -se * ca * ky, -ce * ca * kz, 0,
        0, -ce * pose.cy * ky, se * pose.cy * kz, 1,
      ]);
      // The light stays put while the model turns.
      const l = [.5, .82, .14], n = Math.hypot(...l), [x, y, z] = l.map(v => v / n);
      gl.uniform3f(U.L, ca * x - sa * z, y, sa * x + ca * z);
      gl.uniform3f(U.V, -sa * ce, se, ca * ce);
    }

    function draw() {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      look();
      const layer = i => {
        if (pose.a[i] <= 0) return;
        gl.uniform1f(U.y, pose.y[i]);
        gl.uniform1f(U.alpha, pose.a[i]);
        paint(layers[i].tri, gl.TRIANGLES);
        gl.uniform1f(U.line, 1);
        gl.uniform1f(U.bias, .0016);
        paint(layers[i].line, gl.LINES);
        gl.uniform1f(U.line, 0);
        gl.uniform1f(U.bias, 0);
      };
      layer(0);
      // Shadows on the ground. The stencil keeps overlaps from doubling up.
      gl.enable(gl.STENCIL_TEST);
      gl.stencilFunc(gl.EQUAL, 0, 255);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
      gl.depthMask(false);
      gl.uniform1f(U.shadow, 1);
      for (let i = 5; i > 0; i--) {
        if (pose.a[i] <= 0) continue;
        gl.uniform1f(U.y, pose.y[i]);
        gl.uniform1f(U.alpha, pose.a[i]);
        paint(layers[i].tri, gl.TRIANGLES);
      }
      gl.uniform1f(U.shadow, 0);
      gl.depthMask(true);
      gl.disable(gl.STENCIL_TEST);
      for (let i = 1; i < 6; i++) layer(i);
    }

    // Canvas position, in CSS pixels, of a point on the ring.
    function project(i, d, y) {
      const [x, , z] = at(i, d, 0);
      return point(x, y, z);
    }
    // The same for any point of the model.
    function point(x, y, z) {
      const { ca, sa, s } = view;
      return [w / 2 + (ca * x + sa * z) * s, h / 2 - (ce * (y - pose.cy) - se * (ca * z - sa * x)) * s];
    }

    function frame(now) {
      raf = 0;
      // A frame's timestamp can predate the wake() that asked for it, so never step backwards.
      const dt = last ? Math.min(Math.max((now - last) / 1000, 0), 1) : 0;
      last = now;
      if (!calm.matches && !drag) clock += Math.min(dt, .1);
      if (!drag) spin *= Math.exp(-dt * .9);
      render(dt);
      if (visible && !document.hidden && !calm.matches) raf = requestAnimationFrame(frame);
    }
    function render(dt) {
      onframe(api, calm.matches ? 1 : dt);
      draw();
      api.after?.();
    }
    const wake = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    const api = {
      project,
      point,
      wake,
      pose: p => { pose = p; },
    };
    new ResizeObserver(() => {
      w = canvas.clientWidth || 1;
      h = canvas.clientHeight || 1;
      const r = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(w * r);
      canvas.height = Math.round(h * r);
      render(0);
    }).observe(canvas);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(canvas);
    document.addEventListener('visibilitychange', wake);
    canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, spin }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => { if (drag) { spin = drag.spin + (e.clientX - drag.x) * .008; wake(); } });
    for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = null; wake(); });
    return api;
  };
})();
