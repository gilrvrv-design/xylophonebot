(() => {
'use strict';
const $ = s => document.querySelector(s), canvas = $('#stage'), c = canvas.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const steps = [...document.querySelectorAll('article')], texts = steps.map(a => a.querySelector('.t'));
const at = Object.fromEntries(steps.map((a, i) => [a.dataset.s, i]));
const LIGHT = '255,246,230', GREEN = '70,255,125', WATER = '98,191,224', PINK = '242,132,156', AMBER = '255,181,71', INK = '243,239,230', GREY = '169,176,179';

/* ---- Time: T is the tour's own clock. Step i runs from i to i + 1. ---- */
let T = 0;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
const lin = (s, a, b) => clamp((T - at[s] - a) / (b - a));   // 0 to 1 while step s goes from a to b
const run = (s, a, b) => ease(lin(s, a, b));
const during = (s, a, b, r = .03) => Math.min(lin(s, a, a + r), 1 - lin(s, b, b + r));

/* ---- The music: bars 1 to 4 of the repository's Ode to Joy duet, [beat, length, note], C = 0 ---- */
const TUNE = [[0,1,2],[1,1,2],[2,1,3],[3,1,4],[4,1,4],[5,1,3],[6,1,2],[7,1,1],[8,1,0],[9,1,0],[10,1,1],[11,1,2],[12,1.5,2],[13.5,.5,1],[14,2,1]];
const SECOND = [[0,0],[1,0],[2,1],[3,2],[4,2],[5,1],[6,0],[7,1],[8,0],[9,0],[10,1],[11,0],[12,0],[14,1]];
const PRESS = .3, PLAY0 = .1, PLAY1 = .96;
const beatNow = () => mix(-.4, 16.4, clamp((T - at.play - PLAY0) / (PLAY1 - PLAY0)));
const beatAt = b => at.play + PLAY0 + (b + .4) / 16.8 * (PLAY1 - PLAY0);

/* key presses outside the duet: step, key, light on, pressed, let go */
const KEYS = [['light',2,.3,.52,.86],['again',2,.16,.26,.46],['again',2,.54,.64,.86],['wait',3,.14,.74,.93],['mic',4,.12,.42,.9]];
const WRONG = ['wait', 4, .4, .56];
const FLASHES = [.3, .5, .7];

function keysNow() {   // {lit: key -> 0..1, down: key -> 0..1}
  const lit = {}, down = {}, put = (o, k, v) => { if (v > 0) o[k] = Math.max(o[k] || 0, v); };
  for (const [s, k, on, press, off] of KEYS) { put(lit, k, during(s, on, off, .012)); put(down, k, during(s, press, off, .03)); }
  put(down, WRONG[1], during(WRONG[0], WRONG[2], WRONG[3]));
  const b = beatNow();
  if (T > at.play && T < at.play + 1) for (const [n, d, k] of TUNE) {
    if (b > n && b < n + d - .07) put(lit, k, 1);
    put(down, k, Math.min(clamp((b - n - PRESS) / .08), clamp((n + d - .07 - b) / .06)));
  }
  if (T > at.play) put(lit, 2, run('end', .2, .3));
  return {lit, down};
}

/* ---- The carriage and the bottles, as functions of T ---- */
const strikes = SECOND.map(([b, k]) => [beatAt(b + PRESS), k, 1]);
strikes.unshift([at.travel + .3, 2, 0], [at.strike + .66, 4, 0]);
const patrol = [[0, 0], [.18, 5], [.36, 2], [.54, 6], [.72, 3], [.9, 4]].map(([t, k]) => [at.virtual + .06 + t, k, 0]);
strikes.push(...[[.62,0],[.74,3],[.86,6]].map(([t,k]) => [at.rig + t, k, 0]), [at.coil + .62, 6, 0], ...patrol);
strikes.sort((a, b) => a[0] - b[0]);
const unit = t => t >= at.play && t < at.play + 1 ? (PLAY1 - PLAY0) / 16.8 : .15;   // one beat of T, there
function rigNow() {
  const ring = Array(8).fill(0); let pos = -.75, up = 0;
  for (let i = 0; i < strikes.length; i++) {
    const [t, k] = strikes[i], u = unit(t);
    if (T >= t) ring[k] = Math.max(ring[k], Math.exp(-(T - t) / (u * 1.5)));
    up = Math.max(up, clamp(1 - Math.abs(T - t) / (u * .16)));
    const from = i ? strikes[i - 1][1] : -.75, last = i ? strikes[i - 1][0] : -1;
    const lead = Math.min(u * .75, (t - last) * .8);
    if (T > last) pos = mix(from, k, ease(clamp((T - (t - lead)) / (lead * .72))));
  }
  if (T > strikes[strikes.length - 1][0]) pos = strikes[strikes.length - 1][1];
  // the journey shown slowly, from E to G
  if (T > at.travel + .3 && T < at.strike + .66) pos = mix(2, 4, run('travel', .66, .9));
  if (T > at.dock && T < at.rig + .62) pos = mix(3.5, 0, run('rig', .44, .6));
  return {ring, pos, up};
}

/* ---- Size and layout ---- */
let W = 0, H = 0, D = 1, B = {}, U = 40, wide = false, tops = [], ys = [], ts = [], rest = 0;
const LAYOUT = {   // rig: where its middle is across, where its rail is down, scale, strength; piano: top, key width in U, middle key, strength; the bottle put at the rig's middle
  open:    [.5, .53, 1, .5,   .67, 1.1, 3.5, .8, 3.35],
  strip:   [.5, -.1, 1, 0,    .22, 1.8, 2.5, 1, 3.35],
  mic:     [.5, -.1, 1, 0,    .52, 1.5, 3, 1, 3.35],
  finish:  [.5, -.1, 1, 0,    .3, 1.35, 3.5, 1, 3.35],
  bottles: [.5, .53, 1, 1,    .67, 1.1, 3.5, .55, 3.35],
  source:  [.5, 0, 1, 0,      1.02, 1.1, 3.5, 0, 3.35],
  split:   [.5, .16, 1, .75,  .78, 1.1, 3.5, .8, 3.35],
  check:   [.5, .16, 1, .75,  1.02, 1.1, 3.5, 0, 3.35],
  travel:  [.5, .61, 1.9, 1,  1.02, 1.1, 3.5, 0, 3],
  strike:  [.5, .57, 2.5, 1,  1.02, 1.1, 3.5, 0, 4],
  play:    [.5, .53, 1, 1,    .67, 1.1, 3.5, 1, 3.35],
  dock:    [.5, -.1, 1, 0,    1.2, 1.1, 3.5, 0, 3.35],
  rig:     [.5, .62, 1, 1,    1.2, 1.1, 3.5, 0, 3.35],
  coil:    [.42, .68, 3.8, 1, 1.2, 1.1, 3.5, 0, 6],
  bench:   [.42, .3, 3.8, 0,  1.2, 1.1, 3.5, 0, 6],
  hub:     [.5, 0, 1, 0,      1.2, 1.1, 3.5, 0, 3.35],
  virtual: [.5, .58, 1, 1,    1.2, 1.1, 3.5, 0, 3.35],
  tests:   [.5, 0, 1, 0,      1.2, 1.1, 3.5, 0, 3.35],
  end:     [.5, .53, 1, .8,   .67, 1.1, 3.5, .9, 3.35]
};
function layoutNow() {
  const i = clamp(Math.floor(T), 0, steps.length - 1);
  const own = j => { for (; j >= 0; j--) { const l = LAYOUT[steps[j].dataset.s]; if (l) return l; } };
  const a = own(Math.max(0, i - 1)), b = own(i), t = ease(clamp((T - i) / .24));
  return a === b ? b : b.map((v, n) => mix(a[n], v, t));
}
function size() {
  const r = canvas.getBoundingClientRect();
  W = r.width; H = innerHeight; D = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * D); canvas.height = Math.round(r.height * D);
  wide = W >= 860 || (H <= 520 && W > H);
  rest = parseFloat(getComputedStyle(texts[0]).top);
  B = wide ? {x: W * .37, y: 84, w: W * .59, h: H - 120} : {x: 0, y: 76, w: W, h: rest - 76 - 22};
  U = Math.min(B.w / 9.5, B.h * .6 / 6.1);
  ys = []; ts = [];
  steps.forEach((a, i) => {
    const y = a.offsetTop - rest;
    ys.push(y, Math.max(y + 1, y + a.offsetHeight - texts[i].offsetHeight)); ts.push(i + .25, i + 1);
  });
  ys[0] = 0; const end = document.documentElement.scrollHeight - innerHeight;
  ys[ys.length - 1] = Math.max(end, ys[ys.length - 2] + 1);
  ys[ys.length - 2] = Math.min(ys[ys.length - 2], end - 1); ys[ys.length - 1] = end;
}
function clock(y) {   // scroll position -> T
  if (y <= ys[0]) return ts[0];
  for (let i = 1; i < ys.length; i++) if (y < ys[i]) return mix(ts[i - 1], ts[i], (y - ys[i - 1]) / (ys[i] - ys[i - 1]));
  return ts[ts.length - 1];
}

/* The colour of a lit key: KeyGlow's own lights are green, Duet's piano rig lights white. A lit key's shades run from its back to its front. */
const KEYGLOW = {rgb: GREEN, shades: [[205, 255, 218], [112, 206, 140], [92, 152, 110]]};
const DUET = {rgb: LIGHT, shades: [[255, 250, 238], [196, 194, 186], [150, 150, 146]]};
const DARK_KEY = [[28, 32, 36], [62, 67, 71], [92, 97, 100]];
const keyLight = () => T < at.bottles ? KEYGLOW : DUET;

/* ---- Drawing ---- */
const rgba = (rgb, a) => `rgba(${rgb},${a})`;
function box(x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function line(x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
function glow(x, y, r, rgb, a) {
  if (a <= .004) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(rgb, a)); g.addColorStop(.35, rgba(rgb, a * .35)); g.addColorStop(1, rgba(rgb, 0));
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore();
}
const LABEL = () => wide ? 17 : 14;
function label(s, x, y, a = 1, align = 'center', rgb = INK) {
  if (a <= .01) return;
  c.save(); c.globalAlpha *= a; c.font = `500 ${LABEL()}px Besley,Georgia,serif`; c.textAlign = align; c.textBaseline = 'middle';
  c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = 'rgba(7,9,12,.85)'; c.strokeText(s, x, y);
  c.fillStyle = rgba(rgb, 1); c.fillText(s, x, y); c.restore();
}

function drawPiano(L, keys, whole) {
  const [, , , , py, kwU, mid, a] = L; if (a <= .01) return;
  const kw = kwU * U, x0 = B.x + B.w / 2 - (mid + .5) * kw, y = B.y + py * B.h;
  const stripH = kw * .3, keyY = y + stripH + kw * .1, kh = Math.min(kw * 4.1, B.y + B.h - keyY);
  const from = Math.floor((B.x - x0) / kw) - (wide ? 0 : 1), to = Math.ceil((B.x + B.w - x0) / kw);
  const {rgb, shades} = keyLight();
  c.save(); c.globalAlpha = a;
  const hasBlack = i => [0, 1, 3, 4, 5].includes(((i % 7) + 7) % 7);
  const off = {0: -.1, 1: .1, 3: -.13, 4: 0, 5: .13};
  for (let i = from; i <= to; i++) {   // white keys
    const x = x0 + i * kw, lit = Math.max(keys.lit[i] || 0, whole * .8), d = keys.down[i] || 0, g = c.createLinearGradient(0, keyY, 0, keyY + kh);
    shades.forEach((shade, n) => g.addColorStop(n / 2, `rgb(${shade.map((v, m) => Math.round(mix(DARK_KEY[n][m], v, lit)))})`));
    c.fillStyle = '#15181b'; box(x + 1, keyY, kw - 2, kh, [0, 0, kw * .09, kw * .09]); c.fill();
    c.fillStyle = g; box(x + 1, keyY + d * 2, kw - 2, kh - kw * .13 + d * kw * .09, [0, 0, kw * .09, kw * .09]); c.fill();
    if (d) { c.fillStyle = rgba('0,0,0', .35 * d); c.fillRect(x + 1, keyY, 3, kh * .97); c.fillRect(x + kw - 4, keyY, 3, kh * .97); }
  }
  for (let i = from - 1; i <= to; i++) if (hasBlack(i)) {   // black keys
    const w = kw * .58, x = x0 + (i + 1) * kw - w / 2 + off[((i % 7) + 7) % 7] * kw * .8, h = kh * .6, near = Math.max(keys.lit[i] || 0, keys.lit[i + 1] || 0, whole);
    c.fillStyle = '#050608'; box(x, keyY, w, h, [0, 0, 4, 4]); c.fill();
    const g = c.createLinearGradient(0, keyY, 0, keyY + h); g.addColorStop(0, `rgb(${22 + 90 * near},${24 + 88 * near},${28 + 80 * near})`); g.addColorStop(1, '#22262b');
    c.fillStyle = g; box(x + w * .13, keyY, w * .74, h - kw * .13, [0, 0, 3, 3]); c.fill();
  }
  for (const k in keys.down) {   // the fingertip
    const d = keys.down[k], x = x0 + (+k + .5) * kw, fy = keyY + kh * .8 + (1 - d) * 12;
    c.fillStyle = rgba('7,9,12', .8 * d); c.beginPath(); c.ellipse(x, fy, kw * .27, kw * .33, 0, 0, 7); c.fill();
    c.strokeStyle = rgba(INK, .85 * d); c.lineWidth = 1.5; c.stroke();
  }
  // the strip
  c.fillStyle = '#0d1013'; box(x0 + from * kw - 40, y, (to - from + 2) * kw + 80, stripH, 3); c.fill();
  c.strokeStyle = rgba(GREY, .22); c.lineWidth = 1; c.stroke();
  const pitch = kw * 6.94 / 23.5, born = T < at.strip ? 0 : run('strip', .3, .8), leds = Math.ceil((to - from + 2) * kw / pitch);
  for (let n = 0; n < leds; n++) {
    const x = x0 + from * kw + (n + .5) * pitch, k = Math.floor((x - x0) / kw), middle = Math.round((x0 + (k + .5) * kw - (x0 + from * kw)) / pitch - .5);
    const over = keys.lit[k] && Math.abs(n - middle) < 2 ? keys.lit[k] : 0, on = Math.max(over, whole);
    // the strip wakes from the left, once
    const wake = clamp(born * 1.4 - n / leds * .4) , blink = T < at.light ? clamp(1 - Math.abs(born * 1.3 - n / leds) * 9) * .5 : 0;
    const s = pitch * .5; c.fillStyle = `rgba(${on > .02 ? rgb : LIGHT},${Math.max(on, .1 + .12 * wake + blink)})`;
    box(x - s / 2, y + stripH / 2 - s / 2, s, s, 1.5); c.fill();
    if (on > .02 && n % 2 === 0) glow(x, y + stripH / 2, kw * .55, rgb, .5 * on);
  }
  for (const k in keys.lit) glow(x0 + (+k + .5) * kw, keyY + kw * .2, kw * 1.9, rgb, .42 * keys.lit[k]);
  if (whole) glow(B.x + B.w / 2, y, B.w * .8, rgb, .22 * whole);
  // the room swallows both ends
  if (wide) for (const s of [0, 1]) {
    const ex = s ? B.x + B.w + 60 : B.x - 60, w = B.w * .2, g = c.createLinearGradient(ex, 0, ex + (s ? -w : w), 0);
    g.addColorStop(0, '#07090c'); g.addColorStop(.25, '#07090c'); g.addColorStop(1, 'rgba(7,9,12,0)');
    c.globalAlpha = 1; c.fillStyle = g; c.fillRect(s ? ex - w : ex - 400, y - 60, w + 400, kh + stripH + 140);
  }
  c.restore();
}

/* one bottle in a box one unit wide: neck at the top, hung by its cap */
function bottlePath(x, y, u) {
  const n = u * .13, b = u * .38, h = u * 3.5;
  c.beginPath(); c.moveTo(x - n, y); c.lineTo(x - n, y + u * .62);
  c.bezierCurveTo(x - n, y + u * .95, x - b, y + u * .95, x - b, y + u * 1.45);
  c.lineTo(x - b, y + h - u * .14); c.quadraticCurveTo(x - b, y + h, x - b + u * .14, y + h);
  c.lineTo(x + b - u * .14, y + h); c.quadraticCurveTo(x + b, y + h, x + b, y + h - u * .14);
  c.lineTo(x + b, y + u * 1.45); c.bezierCurveTo(x + b, y + u * .95, x + n, y + u * .95, x + n, y + u * .62); c.lineTo(x + n, y);
}
function drawBottle(k, x, y, u, ring, fill, wire) {
  const h = u * 3.5, b = u * .38, level = y + h - u * .1 - (u * 2.35 - k * u * .27) * fill;
  if (ring > .01) glow(x, y + h * .62, u * 2.3, WATER, .6 * ring);
  c.save(); bottlePath(x, y, u); c.closePath();
  c.fillStyle = rgba('140,175,190', .07 * (1 - wire)); c.fill(); c.save(); c.clip();
  if (fill > .01) {
    const g = c.createLinearGradient(0, level, 0, y + h);
    g.addColorStop(0, rgba(WATER, mix(.42 + .5 * ring, .12, wire))); g.addColorStop(1, rgba('24,92,128', mix(.75 + .2 * ring, .16, wire)));
    c.fillStyle = g; c.fillRect(x - b, level, 2 * b, y + h - level);
    c.fillStyle = rgba('200,238,250', .55 + .45 * ring); c.beginPath(); c.ellipse(x, level, b, u * (.05 + .05 * ring), 0, 0, 7); c.fill();
  }
  if (wire < 1) {   // light along the glass
    c.fillStyle = rgba('235,250,255', (.17 + .3 * ring) * (1 - wire)); box(x - b * .74, y + u * 1.45, u * .075, u * 1.75, u * .04); c.fill();
    c.fillStyle = rgba('235,250,255', .08 * (1 - wire)); box(x + b * .55, y + u * 1.5, u * .12, u * 1.6, u * .06); c.fill();
  }
  c.restore();
  if (wire > .5) c.setLineDash([u * .1, u * .09]);
  c.strokeStyle = rgba(wire > .5 ? WATER : '190,220,230', .62 + .38 * ring); c.lineWidth = Math.max(1, u * .028); bottlePath(x, y, u); c.stroke();
  c.restore();
}
function drawRig(L, now, o = {}) {
  const [cx, down, s, a, , , , , mid] = L; if (a <= .01) return null;
  const u = U * s, y = B.y + down * B.h - u * 5.15, x0 = B.x + cx * B.w - mid * u, X = k => x0 + k * u, wire = o.wire || 0;
  const show = o.show || (() => 1), hang = y + u * .22, foot = hang + u * .2 + u * 3.5, rail = y + u * 5.15, left = X(-1.02), right = X(7.72);
  c.save(); c.globalAlpha = a;
  const metal = wire > .5 ? rgba(WATER, .55) : '#59636a';
  if (wire > .5) c.setLineDash([5, 4]);
  // the bar the bottles hang from
  c.strokeStyle = metal; c.lineWidth = Math.max(2, u * (wire > .5 ? .04 : .11)); line(X(-.7), y + u * .1, X(7.7), y + u * .1); c.setLineDash([]);
  for (let k = 0; k < 8; k++) {
    const f = o.fill ? o.fill(k) : 1, g = o.dim || 1;
    c.save(); c.globalAlpha = a * g * (o.bottle ? o.bottle(k) : 1);
    c.fillStyle = wire > .5 ? rgba(WATER, .35) : '#23292d'; box(X(k) - u * .17, hang - u * .06, u * .34, u * .3, u * .05); c.fill();
    drawBottle(k, X(k), hang + u * .2, u, now.ring[k], f, wire); c.restore();
  }
  // rods, belt, motor, sensor
  const part = (n, f) => { const v = show(n); if (v > 0) { c.save(); c.globalAlpha = a * v; f(v); c.restore(); } };
  if (wire > .5) c.setLineDash([5, 4]);
  part('rods', v => { for (const dy of [0, .2]) { c.strokeStyle = metal; c.lineWidth = Math.max(1.5, u * .065); line(left + u * .3, rail + dy * u, mix(left + u * .3, right, v), rail + dy * u); } });
  part('belt', () => {
    c.strokeStyle = wire > .5 ? metal : '#8b949a'; c.lineWidth = Math.max(1, u * .03); c.setLineDash([u * .09, u * .06]); c.lineDashOffset = -now.pos * u;
    line(left + u * .1, rail + u * .52, right, rail + u * .52); line(left + u * .1, rail + u * .7, right, rail + u * .7); c.setLineDash([]);
    for (const x of [left + u * .1, right]) { c.fillStyle = '#0d1013'; c.strokeStyle = metal; c.lineWidth = Math.max(1, u * .04); c.beginPath(); c.arc(x, rail + u * .61, u * .13, 0, 7); c.fill(); c.stroke();
      const r = now.pos * 2.2; line(x, rail + u * .61, x + Math.cos(r) * u * .11, rail + u * .61 + Math.sin(r) * u * .11); }
  });
  part('motor', () => { c.fillStyle = wire > .5 ? 'rgba(7,9,12,1)' : '#2a3136'; c.strokeStyle = metal; c.lineWidth = Math.max(1, u * .03); box(left - u * .13, rail + u * .82, u * .7, u * .52, u * .06); c.fill(); c.stroke(); });
  part('sensor', () => { const near = clamp(1 - Math.abs(now.pos + .1) * 2.5); c.fillStyle = near > .1 ? rgba(PINK, 1) : '#7d4a56'; box(left + u * .32, rail - u * .42, u * .16, u * .36, u * .05); c.fill(); if (o.show) glow(left + u * .4, rail - u * .25, u * .9, PINK, near * .7); });
  // carriage and striker
  part('carriage', () => {
    const x = X(now.pos), rest = rail - u * .62, tip = mix(rest, foot + u * .03, now.up);
    c.strokeStyle = wire > .5 ? rgba(WATER, .9) : '#d9dfe0'; c.lineWidth = Math.max(2, u * .075); c.lineCap = 'round'; line(x, rail - u * .1, x, tip); c.lineCap = 'butt';
    if (now.up > .5) glow(x, foot, u * .8, LIGHT, (now.up - .5));
    c.fillStyle = wire > .5 ? 'rgba(7,9,12,1)' : '#9b5f2e'; c.strokeStyle = wire > .5 ? rgba(WATER, .9) : '#d2935a'; c.lineWidth = Math.max(1, u * .025);
    box(x - u * .17, rail - u * .44, u * .34, u * .4, u * .03); c.fill(); if (wire > .5) c.stroke();
    if (wire < .5) for (let i = 0; i < 7; i++) line(x - u * .17, rail - u * (.4 - i * .053), x + u * .17, rail - u * (.385 - i * .053));
    c.fillStyle = wire > .5 ? 'rgba(7,9,12,1)' : '#39434a'; c.strokeStyle = metal; box(x - u * .36, rail - u * .08, u * .72, u * .66, u * .07); c.fill(); c.stroke();
    c.fillStyle = metal; for (const dx of [-.22, .22]) { c.beginPath(); c.arc(x + dx * u, rail + u * .1, u * .06, 0, 7); c.fill(); }
  });
  c.restore();
  return {X, u, rail, foot, hang, left, right, a, y};
}

/* noteheads on a staff; n = steps above C */
function staff(x, y, w, gap, a, rgb = GREY) { c.save(); c.globalAlpha *= a; c.strokeStyle = rgba(rgb, .4); c.lineWidth = 1; for (let i = 0; i < 5; i++) line(x, y - i * gap, x + w, y - i * gap); c.restore(); }
function note(x, y, gap, n, rgb, a, stem = 1) {   // y: the staff's lowest line, E
  if (a <= .01) return; const ny = y - (n - 2 + 0) * gap / 2;
  c.save(); c.globalAlpha *= a; c.fillStyle = c.strokeStyle = rgba(rgb, 1);
  c.save(); c.translate(x, ny); c.rotate(-.35); c.beginPath(); c.ellipse(0, 0, gap * .64, gap * .44, 0, 0, 7); c.fill(); c.restore();
  c.lineWidth = Math.max(1.3, gap * .11); if (stem) line(x + gap * .58, ny - gap * .15, x + gap * .58, ny - gap * 3.1);
  if (n <= 0) { c.lineWidth = 1; for (let m = 0; m >= n; m -= 2) line(x - gap, y - (m - 2) * gap / 2, x + gap, y - (m - 2) * gap / 2); }
  c.restore();
}

/* ---- Scenes of their own ---- */
function drawHearing() {
  const a = during('mic', .12, .97, .1); if (a <= 0) return;
  const x = B.x + B.w * .08, w = B.w * .84, base = B.y + B.h * .4, h = B.h * .3, press = run('mic', .42, .56), fade = 1 - .55 * lin('mic', .6, .9);
  c.save(); c.globalAlpha = a; c.strokeStyle = rgba(GREY, .4); c.lineWidth = 1; line(x, base, x + w, base);
  const tones = [1, 2, 3, 4, 5].map(m => Math.log2(m) / 2.6 + .07), size = [1, .72, .5, .42, .26], n = Math.round(w / 6);
  for (let i = 0; i < n; i++) {   // the sound, low to high
    const f = i / n; let v = .02 + .025 * Math.abs(Math.sin(i * 12.9) * Math.cos(i * 4.1)), hit = 0;
    tones.forEach((t, j) => { const d = Math.exp(-(((f - t) * w / 7) ** 2)); v += size[j] * d * press * fade; hit = Math.max(hit, d); });
    c.fillStyle = hit > .2 ? rgba(LIGHT, .5 + .5 * press) : rgba(GREY, .5); c.fillRect(x + f * w, base - v * h, 3, v * h);
  }
  tones.forEach(t => {   // where the expected note must show
    c.strokeStyle = rgba(PINK, .95); c.lineWidth = 2; const X = x + t * w + 1; c.beginPath(); c.moveTo(X - 6, base + 13); c.lineTo(X, base + 6); c.lineTo(X + 6, base + 13); c.stroke();
  });
  label('the expected note and its overtones', x + w / 2, base + 30, 1 - press, 'center', PINK);
  label('it was this one', x + w / 2, base + 30, press, 'center', LIGHT);
  c.restore();
}

function drawSong() {
  const a = Math.min(run('source', .02, .2), 1 - run('split', .95, 1)); if (a <= 0 || T > at.split + 1) return;
  const w = Math.min(B.w * .86, 620), x = B.x + (B.w - w) / 2, gap = Math.max(9, U * .27), mid = B.y + B.h * .5;
  const NX = i => x + w * (.075 + i * .121), join = run('source', .5, .8), split = run('split', .2, .6);
  c.save(); c.globalAlpha = a;
  // three ways in
  const rows = [-1, 0, 1].map(r => mid + r * B.h * .29 * (1 - join)), old = 1 - run('source', .62, .84);
  if (old > 0) {
    c.save(); c.globalAlpha = a * old;
    ['MIDI file', 'recording', 'words'].forEach((s, r) => label(s, B.x + B.w / 2, rows[r] - B.h * .085, run('source', .12 + r * .1, .22 + r * .1) * (1 - join)));
    for (let i = 0; i < 8; i++) { c.globalAlpha = a * old * run('source', .1, .2); c.fillStyle = rgba(GREY, .9); box(NX(i) - w * .045, rows[0] - (TUNE[i][2] - 2.5) * 9, w * .1, 6, 3); c.fill(); }
    c.globalAlpha = a * old * run('source', .2, .3); c.fillStyle = rgba(WATER, .9);
    for (let i = 0; i < 74; i++) { const f = i / 74, v = 3 + Math.abs(Math.sin(f * 25.1)) ** .6 * (13 + 11 * Math.sin(i * 7.7)); c.fillRect(x + w * .04 + f * w * .92, rows[1] - v / 2 + 4, 2.4, v); }
    c.globalAlpha = a * old * run('source', .3, .4); c.fillStyle = rgba(INK, .75);
    [[.05,.2],[.28,.1],[.41,.26],[.7,.16],[.05,.14],[.22,.3],[.55,.12]].forEach(([p, l], i) => { box(x + p * w, rows[2] + (i > 3 ? 14 : -4), l * w, 5, 2.5); c.fill(); });
    c.restore();
  }
  // one staff, then two
  const born = run('source', .66, .9), up = mid - split * B.h * .11 + gap * 2, low = mid + split * B.h * .15 + gap * 2;
  c.globalAlpha = a * born; staff(x, low, w, gap, 1); if (split > 0) staff(x, up, w, gap, split, WATER);
  c.strokeStyle = rgba(GREY, .4); for (const [y, s] of [[low, 1], [up, split]]) { c.globalAlpha = a * born * s; line(x + w * .5, y, x + w * .5, y - 4 * gap); }
  c.globalAlpha = a * born;
  for (let i = 0; i < 8; i++) {
    note(NX(i), up, gap, SECOND[i][1], split > 0 ? WATER : INK, split);
    note(NX(i), low, gap, TUNE[i][2], split > .5 ? LIGHT : INK, 1);
  }
  c.restore();
}

function drawCheck() {
  const a = during('check', .06, .94, .06); if (a <= 0 || T < at.check || T > at.check + 1) return;
  const w = Math.min(B.w * .86, 620), x = B.x + (B.w - w) / 2, gap = Math.max(11, U * .33), y = B.y + B.h * .62, NX = i => x + w * (.075 + i * .121);
  c.save(); c.globalAlpha = a; staff(x, y, w, gap, 1, WATER); c.strokeStyle = rgba(WATER, .4); line(x + w / 2, y, x + w / 2, y - 4 * gap);
  const f1 = run('check', .26, .36), f2 = run('check', .5, .6), f3 = run('check', .76, .86), tone = f => f > .5 ? WATER : AMBER;
  for (let i = 0; i < 8; i++) {
    let n = SECOND[i][1], X = NX(i), rgb = WATER;
    if (i === 2) { n -= 7 * (1 - f1); rgb = tone(f1); }
    if (i === 4) { rgb = tone(f2); note(X, y, gap, 0, AMBER, 1 - f2, 0); }
    if (i === 6) { X = mix(NX(5) + gap * 1.7, X, f3); rgb = tone(f3); }
    note(X, y, gap, n, rgb, 1);
  }
  const ly = y + gap * 5.4, say = (s, from, to) => label(s, B.x + B.w / 2, ly, during('check', from, to, .03), 'center', INK);
  say('No such bottle: moved up an octave', .16, .39); say('Two at once: the top note stays', .43, .64); say('Too fast: moved a little later', .69, .92);
  c.restore();
}

function drawRuler(R) {   // the time between two strikes
  const a = Math.min(run('travel', .2, .32), 1 - run('strike', .92, 1)); if (a <= 0 || T > at.play) return;
  const x = B.x + B.w * .12, w = B.w * .76, y = B.y + B.h * .89, beat = mix(0, .84, lin('travel', .3, 1)) + .16 * lin('strike', .3, .66) + .12 * lin('strike', .66, .95), X = t => x + t * w * .88;
  c.save(); c.globalAlpha = a; c.strokeStyle = rgba(GREY, .5); c.lineWidth = 1; line(x, y, x + w, y);
  const g = c.createLinearGradient(X(0), 0, X(1), 0); g.addColorStop(0, rgba(WATER, .95)); g.addColorStop(1, rgba(WATER, .08));
  c.fillStyle = g; c.fillRect(X(0), y - 5, X(Math.min(beat, 1)) - X(0), 10);
  if (beat >= 1) { c.fillStyle = rgba(WATER, .95); c.fillRect(X(1), y - 5, X(beat) - X(1), 10); }
  const mark = (t, s, up, on) => { c.strokeStyle = rgba(INK, .4 + .6 * on); c.lineWidth = 1.5; line(X(t), y - (up ? 14 : 6), X(t), y + (up ? 6 : 14)); label(s, X(t), y + (up ? -25 : 26), .55 + .45 * on); };
  mark(0, 'strike', 0, 1); mark(.445, 'leaves', 0, +(beat >= .43)); mark(1, 'beat', 0, +(beat >= .995));
  mark(.93, 'fires', 1, +(beat >= .93)); c.fillStyle = rgba(INK, 1); c.beginPath(); c.arc(X(beat), y, 5, 0, 7); c.fill(); c.restore();
}

function drawProgressOfTune() {   // the tune, filled in as it is played
  const a = during('play', .05, .97, .03); if (a <= 0) return;
  const b = beatNow(), w = Math.min(B.w * .8, 520), x = B.x + (B.w - w) / 2, y = B.y + B.h * .635;
  c.save(); c.globalAlpha = a;
  for (const [n, d] of TUNE) { const X = x + n / 16 * w, done = clamp((b - n - PRESS) / (d * .7)), l = d / 16 * w - 4; c.fillStyle = rgba(GREY, .3); box(X, y, l, 3, 1.5); c.fill(); if (done) { c.fillStyle = rgba(LIGHT, 1); box(X, y, Math.max(3, l * done), 3, 1.5); c.fill(); } }
  c.restore();
}

const pic = id => document.getElementById('i_' + id), SPR = {w: 856, h: 547, mm: 2.3};
const LIFT = {box: 0, parts: 74, lid: 150, piano: 214, strip: 276};
function drawDock() {
  if (T < at.dock || T > at.rig + .3) return;
  const come = run('dock', .16, .34), go = 1 - run('rig', .02, .2), open = run('layers', .12, .55), close = run('inside', .05, .5);
  const apartNow = open * (1 - close), full = Math.min(B.w * mix(wide ? .84 : .96, wide ? .62 : .76, apartNow), B.h * mix(1.1, .72, apartNow)), k = full / SPR.w, w = SPR.w * k, h = SPR.h * k;
  const spread = Math.min(1.7, (B.h - h * .98) / (LIFT.strip * .812 * SPR.mm * k));
  const x = B.x + (B.w - w) / 2 - apartNow * (wide ? 40 : 44), yShut = B.y + (B.h - h) / 2, yOpen = B.y + B.h - h * 1.0, y = mix(mix(yShut, yOpen, open), yShut, close);
  c.save(); c.globalAlpha = come * go;
  const put = (id, dy, a) => { if (a > .003) { c.globalAlpha = come * go * a; c.drawImage(pic(id), x, y - dy * k * SPR.mm * .812, w, h); } };
  const e = open * spread, apart = clamp(open * 14);
  glow(x + w * .45, y + h * .85, w * .5, PINK, .16 * (1 - open));
  if (close > .72) put('inside', 0, 1);
  else { put('box', 0, apart); put('parts', LIFT.parts * e * (1 - close / .72), apart); }
  for (const id of ['lid', 'piano', 'strip']) put(id, LIFT[id] * e + close * 260, apart * (1 - clamp(close * 2.2)));
  put('all', 0, 1 - apart);
  // the strip's lights
  const sa = come * go * (1 - clamp(close * 2.2)), sy = (id => (LIFT[id] * e + close * 260) * k * SPR.mm * .812)('strip');
  for (const f of [.18, .5, .8]) glow(x + mix(.155, .865, f) * w, y + mix(.505, .222, f) * h - sy, w * .07, LIGHT, .6 * sa * run('dock', .3 + f * .3, .4 + f * .3));
  c.globalAlpha = come * go;
  const la = run('layers', .5, .68) * (1 - clamp(close * 4)), side = (s, dy, fy) => label(s, x + w + 8, y + fy * h - dy * e * k * SPR.mm * .812, la, 'left');
  side('lights', LIFT.strip, .2); side('keyboard', LIFT.piano, .42); side('lid', LIFT.lid, .42); side('electronics', LIFT.parts, .58); side('case', 0, .5);
  const lb = run('inside', .55, .7), tag = (s, fx, fy, tx, ty) => { c.save(); c.globalAlpha = come * go * lb; c.strokeStyle = rgba(INK, .8); c.lineWidth = 1.2; line(x + fx * w, y + fy * h, x + tx * w, y + ty * h + (ty > fy ? -11 : 11)); c.restore(); label(s, x + tx * w, y + ty * h, lb); };
  tag('battery', .24, .5, .2, .1); tag('speaker', .74, .33, .84, -.02); tag('USB hub', .33, .7, .32, 1.09); tag('SP805E', .63, .6, .74, 1.0);
  c.restore();
}

function drawRigLabels(R) {
  if (!R) return; const {X, u, rail, left, right, foot} = R, y = rail + u * 1.75, a = 1 - run('rig', .95, 1);
  c.save(); const off = Math.max(18, u * .4);
  label('two steel rods', X(4), rail - off, run('rig', .14, .24) * a * (1 - run('rig', .5, .56)));
  label('motor', left + u * .25, y, run('rig', .26, .34) * a, 'center'); label('belt', X(4), rail + u * 1.2, run('rig', .26, .34) * a);
  label('sensor', left + u * .7, rail - off - u * .3, run('rig', .4, .5) * (1 - run('rig', .6, .66)) * a, 'left', PINK); c.restore();
}
function drawCoilLabels(R) {
  if (!R || T < at.coil || T > at.coil + 1) return; const a = during('coil', .28, .95, .06), x = R.X(6), u = R.u;
  c.save(); c.strokeStyle = rgba(INK, .8 * a); c.lineWidth = 1.2; const s = wide ? 1 : 1;
  line(x + u * .2, R.rail - u * .25, x + u * .42 * s, R.rail - u * .25); label('coil', x + u * .47, R.rail - u * .25, a, 'left');
  const ty = R.rail - u * .56; line(x + u * .06, ty, x + u * .42, ty); label('rod', x + u * .47, ty, a, 'left'); c.restore();
}

function drawBench() {
  const a = during('bench', .2, .95, .08); if (a <= 0 || T < at.bench || T > at.bench + 1) return;
  const gap = wide ? 34 : 30, ph = (B.h - gap * 2) / 2, pw = Math.min(ph * 1.36, B.w * .86), h = pw / 1.36;
  [['relay', 'relay, for the striker', 0], ['driver', 'motor driver', 1]].forEach(([id, s, n]) => {
    const im = pic(id), t = run('bench', .2 + n * .14, .42 + n * .14), side = wide ? 0 : (n ? 1 : -1) * Math.max(0, (B.w - pw) / 2 - 20), x = B.x + (B.w - pw) / 2 + side, y = B.y + n * (h + gap) + (1 - t) * 40;
    c.save(); c.globalAlpha = a * t; box(x, y, pw, h, 3); c.save(); c.clip(); const ih = pw * im.naturalHeight / im.naturalWidth; c.drawImage(im, x, y - (ih - h) / 2, pw, ih); c.restore();
    label(s, side > 0 ? x + pw : x, y + h + 14, 1, side > 0 ? 'right' : 'left', GREY); c.restore();
  });
}

function drawHub() {
  const a = during('hub', .04, .96, .06); if (a <= 0 || T < at.hub || T > at.hub + 1) return;
  const cx = B.x + B.w / 2, dx = Math.min(B.w * .27, 200), top = B.y + B.h * .1, bot = B.y + B.h * .68, hw = Math.min(150, B.w * .36), hh = B.h * .17;
  c.save(); c.globalAlpha = a; c.lineWidth = 1.5;
  const t = lin('hub', .22, .92), beat = [.42, .68, .94], lanes = [[-1, WATER, .13], [1, LIGHT, .21]];   // each lane has a delay of its own
  const hit = Math.max(...beat.map(b => t >= b ? Math.exp(-(t - b) * 16) : 0));
  c.fillStyle = '#12171b'; c.strokeStyle = rgba(INK, .8); box(cx - hw / 2, top, hw, hh, 6); c.fill(); c.stroke(); label('the Hub', cx, top + hh * .34);
  beat.forEach((b, i) => { c.fillStyle = rgba(INK, t > b - .34 ? .22 : .9); box(cx - hw * .3 + i * hw * .22, top + hh * .64, hw * .16, 5, 2.5); c.fill(); });
  for (const [side, rgb, delay] of lanes) {
    const x = cx + side * dx, y0 = top + hh, y1 = bot, my = mix(y0, y1, .42);
    const at_ = f => f < .3 ? [mix(cx + side * hw * .25, x, ease(f / .3)), mix(y0, my, f / .3)] : [x, mix(my, y1 - 8, (f - .3) / .7)];
    c.strokeStyle = rgba(GREY, .35); c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i <= 40; i++) c.lineTo(...at_(i / 40)); c.stroke();
    for (const b of beat) { const f = clamp((t - (b - .34)) / delay); if (f > 0 && t < b) { const [px, py] = at_(ease(f)); c.fillStyle = rgba(rgb, 1); c.beginPath(); c.arc(px, py, 5, 0, 7); c.fill(); glow(px, py, 18, rgb, .5); if (f >= 1) { c.strokeStyle = rgba(rgb, .9); c.beginPath(); c.arc(px, py, 9, -1.57, -1.57 + 6.283 * clamp((t - (b - .34) - delay) / (.34 - delay))); c.stroke(); } } }
  }
  // what the boards play
  const bu = Math.min(U * .8, B.h * .055); c.save();
  for (let k = 0; k < 3; k++) drawBottle(k * 3, cx - dx + (k - 1) * bu, bot + 8, bu, k === 1 ? hit : 0, 1, 0);
  const kw = bu * .95; for (let k = 0; k < 3; k++) { const X = cx + dx + (k - 1.5) * kw, l = k === 1 ? hit : 0, v = n => Math.round(mix(n, 250, l)); c.fillStyle = `rgb(${v(84)},${v(88)},${v(92)})`; box(X + 1, bot + 8 + bu * .5, kw - 2, bu * 3, [0, 0, 3, 3]); c.fill(); c.fillStyle = rgba(LIGHT, .15 + .85 * l); box(X + kw * .2, bot + 8, kw * .6, bu * .25, 1); c.fill(); }
  glow(cx + dx, bot + 12, bu * 2.6, LIGHT, hit * .7); c.restore();
  label('bottle rig', cx - dx, bot + 8 + bu * 3.5 + 20, 1, 'center', GREY); label('piano rig', cx + dx, bot + 8 + bu * 3.5 + 20, 1, 'center', GREY);
  c.restore();
}

function drawCode(R) {   // the one thing that is the same on both rigs
  if (T < at.virtual || T > at.virtual + 1) return; const a = during('virtual', .1, .94, .06), v = run('virtual', .45, .55), w = Math.min(B.w * .62, 330), h = Math.min(92, B.h * .2), x = B.x + (B.w - w) / 2, y = B.y + B.h * .79;
  c.save(); c.globalAlpha = a;
  label('real rig', B.x + B.w / 2, B.y + B.h * .035, 1 - v); label('virtual rig', B.x + B.w / 2, B.y + B.h * .035, v, 'center', WATER);
  c.strokeStyle = rgba(PINK, .9); c.lineWidth = 1.5; c.fillStyle = '#12101a'; box(x, y, w, h, 5); c.fill(); c.stroke();
  c.fillStyle = rgba(PINK, .55); const n = Math.floor((T - at.virtual) * 30);
  for (let i = 0; i < 4; i++) { const r = Math.abs(Math.sin((i + n) * 5.3)); box(x + 16 + (i % 3) * 10, y + 14 + i * (h - 28) / 3.4, w * (.16 + .16 * r), 4, 2); c.fill(); }
  label('the same code', x + w * .7, y + h / 2, 1, 'center', PINK);
  c.strokeStyle = rgba(PINK, .5); line(x + w / 2, y, x + w / 2, R ? R.rail + R.u * .95 : y - 20); c.restore();
}

function drawTests() {
  const a = during('tests', .22, .95, .06); if (a <= 0 || T < at.tests || T > at.tests + 1) return;
  const rows = 5, w = Math.min(B.w * .86, 600), x = B.x + (B.w - w) / 2, gap = Math.min(8.5, B.h / 58), n = wide ? 16 : 12, t = lin('tests', .15, .88) * 1.06;
  c.save(); c.globalAlpha = a;
  for (let r = 0; r < rows; r++) {
    const y = B.y + B.h * (.13 + r * .2); staff(x, y, w, gap, .8);
    for (let i = 0; i < n; i++) { const f = i / n, X = x + w * (.04 + f * .96), k = Math.round(4 + 3.2 * Math.sin(i * .9 + r * 2.1) + 1.5 * Math.sin(i * 2.3 + r)), done = t > f; note(X, y, gap, k, done ? LIGHT : GREY, done ? 1 : .4); if (done && t - f < .09) glow(X, y - (k - 2) * gap / 2, 24, LIGHT, 1 - (t - f) / .09); }
  }
  if (t < 1.02) { c.strokeStyle = rgba(PINK, .9); c.lineWidth = 1.5; line(x + w * (.04 + t * .96), B.y + B.h * .02, x + w * (.04 + t * .96), B.y + B.h * .97); }
  c.restore();
}

function draw() {
  c.setTransform(D, 0, 0, D, 0, 0); c.globalAlpha = 1; c.fillStyle = '#07090c'; c.fillRect(0, 0, W, canvas.height / D);
  const L = layoutNow(), keys = keysNow(), now = rigNow(), s = steps[clamp(Math.floor(T), 0, steps.length - 1)].dataset.s;
  let whole = FLASHES.reduce((v, f) => Math.max(v, during('finish', f, f + .09, .012)), 0);
  if (T < at.strip) keys.lit[2] = Math.max(keys.lit[2] || 0, 1 - run('strip', 0, .2));   // one key lit in the dark
  if (calm.matches && s === 'finish') whole = .8;
  const o = {};
  if (s === 'open' || s === 'strip') o.dim = .75;
  if (s === 'bottles') { o.bottle = k => run('bottles', .12 + k * .04, .24 + k * .04); o.fill = k => run('bottles', .34 + k * .045, .5 + k * .045); }
  if (s === 'rig') { const w = {rods: [.1, .24], belt: [.24, .34], motor: [.24, .34], sensor: [.38, .46], carriage: [.3, .4]}; o.show = n => run('rig', ...w[n]); o.dim = .55 + .45 * run('rig', .5, .62); }
  if (s === 'virtual') { o.wire = run('virtual', .48, .5); }
  if (s === 'tests' && T < at.tests + .3) o.wire = 1;
  const R = drawRig(L, now, o);
  drawPiano(L, keys, whole);
  if (wide) {   // the words' side of the room stays dark
    const g = c.createLinearGradient(B.x - 50, 0, B.x + 70, 0); g.addColorStop(0, '#07090c'); g.addColorStop(1, 'rgba(7,9,12,0)');
    c.fillStyle = g; c.fillRect(0, 0, B.x + 70, H);
  }
  if (s === 'mic') drawHearing();
  if (s === 'source' || s === 'split') drawSong();
  drawCheck();
  if (s === 'travel' || s === 'strike') drawRuler(R);
  if (s === 'play') drawProgressOfTune();
  drawDock();
  if (s === 'rig') drawRigLabels(R);
  drawCoilLabels(R); drawBench(); drawHub(); if (s === 'virtual') drawCode(R); drawTests();
}

/* ---- Sound, off until asked for: a note sounds as the tour passes it, going forward ---- */
let audio = null, soundOn = false;
const hz = (n, octave) => 261.63 * octave * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12][n] / 12);
const SOUNDS = [
  ...KEYS.map(([s, k, , p]) => [at[s] + p, 'piano', k]), [at.wait + WRONG[2], 'piano', WRONG[1]],
  ...TUNE.map(([b, , k]) => [beatAt(b + PRESS), 'piano', k]), ...strikes.map(([t, k]) => [t, 'bottle', k])
].sort((a, b) => a[0] - b[0]);
function sound(kind, n) {
  const t = audio.currentTime, f = hz(n, kind === 'piano' ? 1 : 2);
  const partials = kind === 'piano' ? [[1, .3, 1.5], [2, .13, .9], [3, .06, .6], [4, .03, .4]] : [[1, .22, 1.5], [2.76, .05, .3], [5.4, .02, .1]];
  for (const [m, v, d] of partials) {
    const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f * m;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0004, t + d);
    o.connect(g).connect(audio.out); o.start(t); o.stop(t + d);
  }
}
$('#sound').onclick = e => {
  if (!audio) { audio = new (window.AudioContext || window.webkitAudioContext)(); audio.out = audio.createDynamicsCompressor(); audio.out.connect(audio.destination); }
  audio.resume(); soundOn = !soundOn; e.target.textContent = soundOn ? 'Sound on' : 'Sound off'; e.target.setAttribute('aria-pressed', soundOn);
};

/* ---- One loop, asleep when nothing moves ---- */
let shown = -1, asleep = true;
const chapters = [...document.querySelectorAll('nav a')].map((a, i, all) => ({a, bar: a.querySelector('i'), from: at[$(a.hash).dataset.s], to: i + 1 < all.length ? at[$(all[i + 1].hash).dataset.s] : steps.length}));
function follow(y) {   // the words and the chapter strip; the last words never leave
  texts.forEach((t, i) => {
    const top = steps[i].offsetTop - y, end = i === steps.length - 1 ? rest : top + steps[i].offsetHeight - t.offsetHeight, d = end < rest ? (rest - end) / 42 : (top - rest) / (H * .16);
    const o = clamp(1 - Math.max(0, d)); if (t._o !== o) { t._o = o; t.style.opacity = o; }
  });
  const now = clock(y);
  for (const ch of chapters) {
    ch.bar.style.setProperty('--p', clamp((now - ch.from) / (ch.to - ch.from)).toFixed(3));
    if (now >= ch.from && now < ch.to + (ch.to === steps.length ? 1 : 0)) ch.a.setAttribute('aria-current', 'true'); else ch.a.removeAttribute('aria-current');
  }
}
function frame() {
  const y = scrollY; let goal = clock(y);
  if (calm.matches) goal = Math.floor(Math.min(goal, steps.length - .01)) + (steps[Math.floor(Math.min(goal, steps.length - .01))].dataset.s === 'play' ? .52 : .84);   // each scene settled, none moving
  const far = Math.abs(goal - T), next = calm.matches || far < .0004 || far > 1.5 ? goal : T + (goal - T) * .22;
  if (soundOn && next > T && next - T < .5) for (const [t, kind, n] of SOUNDS) if (t > T && t <= next) sound(kind, n);
  T = next; follow(y);
  if (T !== shown) { draw(); shown = T; requestAnimationFrame(frame); } else asleep = true;
}
const wake = () => { if (asleep) { asleep = false; requestAnimationFrame(frame); } };
const again = () => { size(); shown = -1; wake(); };

document.documentElement.classList.add('js');
size(); T = clock(scrollY); again();
addEventListener('scroll', wake, {passive: true});
addEventListener('resize', again); calm.addEventListener('change', again);
document.fonts.ready.then(again); addEventListener('load', again);
for (const im of document.images) if (!im.complete) im.onload = again;
for (const {a} of chapters) a.onclick = e => {   // a chapter opens on its first words
  e.preventDefault(); const s = $(a.hash); history.replaceState(null, '', a.hash);
  scrollTo({top: s.offsetTop - rest + 4, behavior: calm.matches ? 'auto' : 'auto'});
};
window.tour = {go: (s, p) => { const i = at[s], t = i + p, k = ts.findIndex(v => v >= t), y = k <= 0 ? 0 : mix(ys[k - 1], ys[k], (t - ts[k - 1]) / (ts[k] - ts[k - 1])); scrollTo(0, y); }, get T() { return T; }};
})();
