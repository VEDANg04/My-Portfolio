// PatchCore exhibit: a metal nut with one bent tab, raymarched in a fragment shader.
// Stages match PatchCore-SAM Inspector: 0 photo, 1 heatmap, 2 outline, 3 verdict.
{
  const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform mat3 uRot;      // object to world
uniform float uFrom, uTo, uWipe;
const float CAM = 4.2, FOC = 3.3;

float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.)/k; return min(a, b) - h*h*k*.25; }

// The part has four tabs. Fold space so each tab lies along +x; tab 0 is the bent one.
vec3 fold(vec2 p){
  if(abs(p.x) >= abs(p.y)) return p.x > 0. ? vec3(p, 1.) : vec3(-p, 0.);
  return p.y > 0. ? vec3(p.y, -p.x, 0.) : vec3(-p.y, p.x, 0.);
}
float tab(vec2 q){
  return max(max(length(q) - 1., .3 - q.x), max(dot(q, vec2(.17, .985)) - .62, dot(q, vec2(-.35, -.937)) - .2));
}
float map(vec3 p){
  float r = length(p.xy);
  vec3 q = fold(p.xy);
  float z = p.z - q.z*.5*smoothstep(.66, 1.12, q.x);
  float flat2 = smin(r - .74, tab(q.xy), .05);
  vec2 w = vec2(flat2 + .02, abs(z) - .1);
  float d = min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .025;
  vec2 c = vec2(abs(r - .41) - .06, abs(p.z) - .17);
  d = smin(d, min(max(c.x, c.y), 0.) + length(max(c, 0.)) - .03, .05);
  d += .012*smoothstep(.02, 0., abs(r - .63));
  return max(d, .33 - r);
}
vec3 normal(vec3 p){
  vec2 e = vec2(.0015, -.0015);
  return normalize(e.xyy*map(p + e.xyy) + e.yyx*map(p + e.yyx) + e.yxy*map(p + e.yxy) + e.xxx*map(p + e.xxx));
}
// Studio lighting: overhead softbox, side strip, dark floor, and light bounced off the paper.
vec3 env(vec3 d){
  vec3 c = mix(vec3(.1, .1, .1), vec3(.52, .53, .55), smoothstep(-.5, .8, d.y));
  c += 2.2*smoothstep(.58, .97, dot(d, normalize(vec3(-.45, .7, .62))));
  c += 1.1*smoothstep(.12, .02, abs(d.x - .55 + d.y*.25))*smoothstep(-.7, .2, d.y);
  c += vec3(.93, .9, .84)*.42*smoothstep(.1, -.8, d.y + d.z*.25);
  return c;
}
vec3 turbo(float x){
  x = clamp(x, 0., 1.);
  vec4 v = vec4(1., x, x*x, x*x*x); vec2 w = v.zw*v.z;
  return vec3(dot(v, vec4(.13572138, 4.6153926, -42.66032258, 132.13108234)) + dot(w, vec2(-152.94239396, 59.28637943)),
              dot(v, vec4(.09140261, 2.19418839, 4.84296658, -14.18503333)) + dot(w, vec2(4.27729857, 2.82956604)),
              dot(v, vec4(.1066733, 12.64194608, -60.58204836, 110.36276771)) + dot(w, vec2(-89.90310912, 27.34824973)));
}
void main(){
  vec2 uv = (2.*gl_FragCoord.xy - uRes)/min(uRes.x, uRes.y);
  float px = 2./min(uRes.x, uRes.y)/FOC;
  vec3 ow = vec3(0, 0, CAM), dw = normalize(vec3(uv, -FOC));
  vec3 o = ow*uRot, d = dw*uRot;   // row-vector product applies the inverse rotation

  float t = CAM - 1.35, end = CAM + 1.35, best = 1e3, bt = t; bool hit = false;
  for(int i = 0; i < 80; i++){
    float h = map(o + d*t), cov = h/(t*px);
    if(cov < best){ best = cov; bt = t; }
    if(h < .0012){ hit = true; break; }
    t += min(h*.7, .16);
    if(t > end) break;
  }
  float cover = hit ? 1. : clamp(1.2 - best, 0., 1.);

  // Soft shadow on the page behind the part.
  float shade = 0.;
  if(cover < 1.){
    vec3 w = ow + dw*((CAM + .5)/-dw.z), l = normalize(vec3(-.3, .5, 1.));
    vec3 so = w*uRot, sd = l*uRot; float s = .25, k = 1.;
    for(int i = 0; i < 22; i++){
      float h = map(so + sd*s); k = min(k, 7.*h/s);
      if(k < .01 || s > 3.) break;
      s += clamp(h*.8, .04, .22);
    }
    vec2 e = smoothstep(vec2(1.), vec2(.7), abs(uv));
    shade = .3*(1. - clamp(k, 0., 1.))*e.x*e.y;
  }

  vec3 col = vec3(0);
  if(cover > 0.){
    vec3 p = o + d*(hit ? t : bt), n = normal(p);
    float r = length(p.xy); vec2 rd = p.xy/max(r, .001);
    float face = smoothstep(.7, .95, abs(n.z));
    float brush = noise(vec2(r*150., abs(atan(p.y, p.x))*1.3)) + noise(vec2(r*61., 9. + abs(atan(p.y, p.x))*.6)) - 1., grain = noise(p.xy*70.) - .5;
    n = normalize(n + face*vec3(rd*(brush*.12 + grain*.05), 0.));
    vec3 nw = uRot*n, rf = reflect(dw, nw);
    float ao = clamp(.35 + 5.*map(p + n*.13), .3, 1.);
    float fres = pow(1. - max(dot(-dw, nw), 0.), 4.);
    vec3 metal = (env(rf)*mix(vec3(.72, .73, .75), vec3(1), fres) + .1*max(nw.y, 0.))*ao;
    metal *= .93 + .25*grain*face;
    metal = pow(metal/(1. + .35*metal), vec3(.8));

    vec3 q = fold(p.xy);
    vec2 dc = q.xy - vec2(.88, 0.);
    float heat = .2 + .22*noise(p.xy*3.5 + 7.) + q.z*.72*exp(-dot(dc, dc)*8.);
    float stage = uv.x*.5 + .5 < uWipe ? uTo : uFrom;
    float lum = dot(metal, vec3(.3, .6, .1));
    col = metal;
    if(stage > .5 && stage < 1.5) col = turbo(heat)*(.45 + .75*lum);
    if(stage > 1.5){
      float edge = max(tab(q.xy), .7 - q.x);
      float inside = q.z*smoothstep(.0, -.012, edge + .024);
      float line = q.z*smoothstep(.017, .008, abs(edge + .03));
      if(stage > 2.5) col = mix(col, vec3(.82, .09, .08)*(.35 + .9*lum), inside*.8);
      col = mix(col, vec3(.72, .06, .07), line);
    }
    float glow = smoothstep(.02, 0., abs(uv.x*.5 + .5 - uWipe))*step(.001, uWipe)*step(uWipe, .999);
    col += glow*vec3(1., .95, .9);
  }
  gl_FragColor = vec4(col*cover, cover + shade*(1. - cover));
}`;

  const canvas = document.getElementById('part');
  const bench = document.getElementById('bench');
  const tag = document.getElementById('tag');
  const say = document.getElementById('say');
  const play = document.getElementById('play');
  const steps = [...bench.querySelectorAll('[data-s]')];
  const SAY = [
    'A photo goes in. One tab on this nut is bent.',
    'PatchCore has only seen good parts, so it marks what looks unusual.',
    'SAM 2 turns the warm area into an exact outline.',
    'Coded rules make the final call, never the language model.',
  ];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const ROLL = .62, FOC = 3.3, CAM = 4.2;

  let gl, uni, from = 3, to = 3, wipe = 1, auto = !calm.matches, held = 0;
  let tilt = [0, 0], aim = [0, 0], drag = null, clock = 0, last = 0, frame = 0, visible = true;
  let scale = 1, slow = 0, seen = 0, width = 0, tagWidth = 0;

  function start() {
    gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl) return false;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('Part shader:', gl.getShaderInfoLog(shader));
        return false;
      }
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    uni = Object.fromEntries(['uRes', 'uRot', 'uFrom', 'uTo', 'uWipe'].map(n => [n, gl.getUniformLocation(program, n)]));
    return true;
  }

  function resize() {
    const size = Math.round(Math.min(canvas.clientWidth * Math.min(devicePixelRatio, 2), 1100) * scale);
    if (size && canvas.width !== size) canvas.width = canvas.height = size;
    width = canvas.clientWidth;
    tagWidth = tag.offsetWidth;
  }

  // Rx(pitch) * Ry(yaw) * Rz(roll), as rows.
  function rotation() {
    const pitch = -.62 + tilt[1] + Math.sin(clock * .5) * .07, yaw = .3 + tilt[0] + Math.sin(clock * .37) * .2;
    const [cx, sx, cy, sy, cz, sz] = [pitch, yaw, ROLL].flatMap(v => [Math.cos(v), Math.sin(v)]);
    return [
      [cy * cz, -cy * sz, sy],
      [cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy],
      [sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy],
    ];
  }

  function draw() {
    if (!gl) return;
    const m = rotation();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uni.uRes, canvas.width, canvas.height);
    gl.uniformMatrix3fv(uni.uRot, false, [0, 1, 2].flatMap(c => m.map(row => row[c])));
    gl.uniform1f(uni.uFrom, from);
    gl.uniform1f(uni.uTo, to);
    gl.uniform1f(uni.uWipe, wipe);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Pin the verdict tag to the bent tab, sliding it left if it would leave the stage.
    const [x, y, z] = m.map(r => r[0] * .97 + r[2] * .4);
    const s = FOC / (CAM - z);
    const left = (.5 + .5 * x * s) * width;
    tag.style.left = `${left}px`;
    tag.style.top = `${50 - 50 * y * s}%`;
    tag.style.setProperty('--shift', `${Math.min(0, width - (left - 18 + tagWidth))}px`);
  }

  function tick(now) {
    frame = 0;
    const dt = Math.min((now - last) / 1000 || 0, .1);
    // Lower the resolution if this device can't keep up. Longer gaps mean the browser is throttling the tab.
    if (last && seen < 90 && now - last < 250) {
      seen++;
      if (now - last > 30) slow++;
      if (slow > 14 && scale > .5) { scale *= .75; slow = seen = 0; resize(); }
    }
    last = now;
    if (auto) {
      clock += dt;
      held += dt;
      if (held > 3.4) show((to + 1) % 4);
    }
    if (!drag) for (const i of [0, 1]) tilt[i] += (aim[i] - tilt[i]) * Math.min(dt * 5, 1);
    if (wipe < 1) wipe = Math.min(wipe + dt / .9, 1);
    draw();
    run();
  }

  // Keep drawing while something moves; a paused, settled part costs nothing.
  function run() {
    const moving = auto || wipe < 1 || drag || Math.hypot(aim[0] - tilt[0], aim[1] - tilt[1]) > .002;
    if (!frame && visible && !document.hidden && gl) {
      if (moving) frame = requestAnimationFrame(tick);
      else last = 0;
    }
  }

  function show(s) {
    from = to;
    to = s;
    held = 0;
    wipe = calm.matches ? 1 : 0;
    steps.forEach((b, i) => b.setAttribute('aria-pressed', i === s));
    say.textContent = SAY[s];
    tag.classList.toggle('on', s === 3);
    if (gl && wipe === 1) draw();
    run();
  }

  function setAuto(on) {
    auto = on;
    held = 0;
    play.classList.toggle('paused', !on);
    play.setAttribute('aria-label', on ? 'Pause the animation' : 'Play the animation');
    run();
  }

  steps.forEach((b, i) => b.addEventListener('click', () => { setAuto(false); show(i); }));
  play.addEventListener('click', () => setAuto(!auto));

  if (start()) {
    new ResizeObserver(() => { resize(); draw(); }).observe(canvas);
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = 0; run(); }).observe(canvas);
    document.addEventListener('visibilitychange', () => { last = 0; run(); });
    canvas.addEventListener('webglcontextlost', () => { gl = null; fallback(); });
    const clamp = (v, m) => Math.max(-m, Math.min(m, v));
    canvas.addEventListener('pointerdown', e => {
      drag = { x: e.clientX, y: e.clientY, t: [...tilt] };
      canvas.setPointerCapture(e.pointerId);
      run();
    });
    canvas.addEventListener('pointermove', e => {
      const box = canvas.getBoundingClientRect();
      if (drag) {
        tilt = [drag.t[0] + (e.clientX - drag.x) / box.width * 2.6, clamp(drag.t[1] + (e.clientY - drag.y) / box.height * 2, .8)];
      } else if (e.pointerType === 'mouse' && !calm.matches) {
        aim = [((e.clientX - box.left) / box.width - .5) * .7, ((e.clientY - box.top) / box.height - .5) * .5];
      }
      run();
    });
    const release = () => { drag = null; aim = [0, 0]; run(); };
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) canvas.addEventListener(type, release);
    resize();
    draw();
  } else {
    gl = null;
    fallback();
  }

  function fallback() {
    canvas.hidden = tag.hidden = true;
    bench.querySelector('.fallback').hidden = false;
    bench.querySelector('.steps').hidden = true;
    bench.querySelector('.note').textContent = 'A real result from my PatchCore-SAM Inspector. Photo: MVTec AD, CC BY-NC-SA 4.0.';
    auto = false;
  }

  tag.classList.add('on');
  play.classList.toggle('paused', !auto);
  run();
}
