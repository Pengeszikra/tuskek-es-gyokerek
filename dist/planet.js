// Home page. Nothing draws continuously: the Earth and the shape are redrawn only when the visitor does something.
// Every text comes from the HTML, which app.js has already translated by the time workshopReady resolves.
import { box, merge, faceNormal, faceCenter } from './engine/mesh.js';
import { extrudeFace } from './engine/edit.js';
import { orbit } from './engine/camera.js';
import { renderView } from './engine/svg.js';
import { norm, dot } from './engine/vec.js';
const $ = (s) => document.querySelector(s), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
// The previous front page lives on as workshop.html: old links to its sections go there.
if (/^#(family|products|draft|hexaw|spider|mcp|feed|workshop)$/.test(location.hash)) location.replace(`workshop.html${location.search}${location.hash}`);
await window.workshopReady;
const say = (k) => $(`[data-say="${k}"]`).textContent;
for (const e of document.querySelectorAll('[data-alt]')) e.alt = say(e.dataset.alt);
const el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };

// ---- the 80 problems: eight groups in eight places on the Earth, their names read from the list on the page
const PLACES = [[5, 20], [45, -100], [50, 18], [-12, -56], [48, 90], [24, -42], [-25, 134], [-78, 40]];
const GROUPS = [...$('#list').children].map((d, i) => [d.querySelector('h3').textContent, PLACES[i], [...d.querySelectorAll('li')].map((li) => li.textContent)]);
const rad = Math.PI / 180, at = (la, lo) => [Math.cos(la * rad) * Math.sin(lo * rad), Math.sin(la * rad), Math.cos(la * rad) * Math.cos(lo * rad)];
const SPOTS = GROUPS.flatMap(([g, [la, lo], names], k) => names.map((name, i) => {
  const r = 5 + 4.6 * Math.sqrt(i), a = i * 2.4;
  return { n: k * 10 + i + 1, name, g, p: at(la + r * Math.sin(a), lo + (r * Math.cos(a)) / Math.max(0.35, Math.cos(la * rad))) };
}));
const GOALS = [{ route: [61, 71, 63], id: 'web' }, { route: [4, 26, 32, 17], id: 'hand' }, { route: [20, 46, 49, 58] }, { route: [75, 72, 74] }, { route: [47, 48, 49, 50] }, { route: [57, 59, 60] }];

// ---- the Earth
let yaw = -0.1, pitch = 0.45, scene = null, route = [], carAt = SPOTS[3], asked = 0, flying = 0;
const canvas = $('#gl'), over = $('#over'), car = $('#car');
const turn = ([x, y, z]) => { const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), X = x * cy + z * sy, Z = -x * sy + z * cy; return [X, y * cx - Z * sx, y * sx + Z * cx]; };
const R = 1 / 1.3;
const start = (d) => {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true }); if (!gl) return;
  const n = d.f.length, pos = new Int16Array(n * 3), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4); let t = 0;
  for (const c of d.c) { const rgb = [1, 3, 5].map((i) => parseInt(c.c.slice(i, i + 2), 16));
    for (let k = 0; k < c.t; k++, t++) { const v = [0, 1, 2].map((i) => { const q = d.f[t * 3 + i] * 3; return [d.p[q], d.p[q + 1], d.p[q + 2]]; });
      const a = v[1].map((q, i) => q - v[0][i]), b = v[2].map((q, i) => q - v[0][i]); let m = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = Math.hypot(...m) || 1; m = m.map((q) => (q / l) * 127);
      v.forEach((q, i) => { pos.set(q, (t * 3 + i) * 3); nor.set(m, (t * 3 + i) * 4); col.set([...rgb, 255], (t * 3 + i) * 4); }); } }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, P = gl.createProgram();
  gl.attachShader(P, sh(gl.VERTEX_SHADER, 'attribute vec3 p;attribute vec3 n;attribute vec3 c;uniform vec4 r;varying vec3 o;vec3 T(vec3 v){float X=v.x*r.x+v.z*r.y,Z=-v.x*r.y+v.z*r.x;return vec3(X,v.y*r.z-Z*r.w,v.y*r.w+Z*r.z);}void main(){vec3 q=T(p/1000.);float l=max(0.,dot(T(n),normalize(vec3(-.45,.6,.7))));o=c*(.5+.6*l);gl_Position=vec4(q.xy*' + R.toFixed(5) + ',-q.z*.5,1.);}'));
  gl.attachShader(P, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 o;void main(){gl_FragColor=vec4(o,1.);}'));
  gl.linkProgram(P); gl.useProgram(P);
  [['p', pos, 3, gl.SHORT, false, 6], ['n', nor, 3, gl.BYTE, true, 4], ['c', col, 3, gl.UNSIGNED_BYTE, true, 4]].forEach(([name, data, size, type, unit, stride]) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); const a = gl.getAttribLocation(P, name); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, type, unit, stride, 0); });
  gl.enable(gl.DEPTH_TEST); const r = gl.getUniformLocation(P, 'r');
  scene = () => { const w = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio)); if (canvas.width !== w) canvas.width = canvas.height = w; gl.viewport(0, 0, w, w); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform4f(r, Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)); gl.drawArrays(gl.TRIANGLES, 0, n); };
};
const mix = (a, b, t) => { const w = Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) || 1e-6, s = Math.sin(w); return a.map((q, i) => (q * Math.sin((1 - t) * w) + b[i] * Math.sin(t * w)) / s); };
const NS = 'http://www.w3.org/2000/svg', lines = document.createElementNS(NS, 'path'); over.append(lines);
for (const s of SPOTS) { s.dot = document.createElementNS(NS, 'circle'); s.dot.dataset.n = s.n; over.append(s.dot); }
const tell = (s) => { $('#point').textContent = `${s.n}. ${s.name} (${s.g})`; };
let carPos = carAt.p, carDir = 1;
const paint = () => {
  asked = 0; scene?.();
  for (const s of SPOTS) { const [x, y, z] = turn(s.p.map((q) => q * 1.06)), on = route.includes(s.n); s.dot.setAttribute('cx', x.toFixed(3)); s.dot.setAttribute('cy', (-y).toFixed(3)); s.dot.setAttribute('r', on ? 0.038 : 0.017); s.dot.setAttribute('fill', on ? '#ffb36b' : '#fff'); s.dot.setAttribute('stroke', on ? '#102e30' : 'transparent'); s.dot.setAttribute('stroke-width', on ? 0.012 : 0.03); s.dot.style.display = z > 0.12 ? '' : 'none'; }
  let d = ''; for (let i = 1; i < route.length; i++) { const a = SPOTS[route[i - 1] - 1].p, b = SPOTS[route[i] - 1].p; let pen = false; for (let k = 0; k <= 30; k++) { const [x, y, z] = turn(mix(a, b, k / 30).map((q) => q * (1.06 + 0.1 * Math.sin((Math.PI * k) / 30)))); if (z < 0 && Math.hypot(x, y) < 1.02) { pen = false; continue; } d += `${pen ? 'L' : 'M'}${x.toFixed(3)} ${(-y).toFixed(3)}`; pen = true; } }
  lines.setAttribute('d', d);
  const [x, y, z] = turn(carPos.map((q) => q * 1.16)), W = canvas.clientWidth; car.style.display = z > -0.1 || Math.hypot(x, y) > 1.05 ? '' : 'none';
  car.style.transform = `translate(${(0.5 + (x * R) / 2) * W}px,${(0.5 - (y * R) / 2) * W}px) translate(-50%,-85%) scaleX(${carDir})`;
};
const redraw = () => { asked ||= requestAnimationFrame(paint); };
const face = (p) => ({ yaw: -Math.atan2(p[0], p[2]), pitch: Math.max(-0.9, Math.min(0.9, Math.asin(p[1]))) });
const near = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));
const fly = (n) => {
  const to = SPOTS[n - 1], from = carPos, y0 = yaw, p0 = pitch, f = face(to.p), y1 = near(y0, f.yaw), t0 = performance.now(), mine = ++flying; tell(to);
  const step = (now) => { if (mine !== flying) return; const u = still ? 1 : Math.min(1, Math.max(0, (now - t0) / 1100)), e = u * u * (3 - 2 * u); carPos = mix(from, to.p, e); yaw = y0 + (y1 - y0) * e; pitch = p0 + (f.pitch * 0.8 - p0) * e; const a = turn(mix(from, to.p, 0.4)), b = turn(mix(from, to.p, 0.6)); if (Math.abs(b[0] - a[0]) > 0.01) carDir = b[0] > a[0] ? 1 : -1; paint(); if (u < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
};
let grab = null; const globe = $('#globe');
globe.addEventListener('pointerdown', (e) => { grab = { x: e.clientX, y: e.clientY, m: 0 }; flying++; });
addEventListener('pointermove', (e) => { if (!grab) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab.m += Math.abs(dx) + Math.abs(dy); grab.x = e.clientX; grab.y = e.clientY; if (grab.m > 5) { yaw += dx * 0.007; pitch = Math.max(-1.3, Math.min(1.3, pitch + dy * 0.007)); redraw(); } });
addEventListener('pointerup', (e) => { if (grab && grab.m <= 5 && e.target.dataset?.n) fly(+e.target.dataset.n); grab = null; }); addEventListener('pointercancel', () => { grab = null; });
new ResizeObserver(redraw).observe(canvas);
fetch('assets/planet/earth.json').then((r) => r.json()).then((d) => { start(d); redraw(); }).catch(() => { $('#point').textContent = say('noEarth'); });

const choose = (i, move) => {
  const g = GOALS[i]; route = g.route;
  document.querySelectorAll('[data-goal]').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  document.querySelectorAll('[data-answer]').forEach((a, k) => { a.hidden = k !== i; });
  if (g.id) for (const x of GOALS) if (x.id) $(`#${x.id}`).hidden = x !== g;
  if (g.id === 'hand') redrawForm(); if (move) fly(route[0]); else redraw();
};
document.querySelectorAll('[data-goal]').forEach((b, i) => { b.onclick = () => choose(i, true); });

// ---- 3D on a website
const LIB = 'https://pengeszikra.github.io/3draft-models/', PLAYER = 'https://spider-paint.vercel.app/player.html';
const MODELS = { 'spider-fly-car': ['flying-car', 'car', 'car'], 'pirate-island': ['terrain-cube', 'cube', 'cubeAlt'] };
let live = null; const v = (id) => $(id).value;
const src = () => `${PLAYER}?scene=${LIB}${v('#model')}.3draft&spin=${v('#spin')}&pitch=${v('#pitch')}&zoom=1.3&bg=${v('#bg').slice(1)}`;
const stop = () => { live?.remove(); live = null; $('#play').textContent = say('start'); };
const send = (cmd, value) => live?.contentWindow.postMessage({ target: 'spider-player', cmd, value }, new URL(PLAYER).origin);
const show = () => { $('#spinv').textContent = `${v('#spin')}°/s`; $('#pitchv').textContent = `${v('#pitch')}°`; $('#show').style.background = v('#bg'); $('#code').textContent = `<iframe src="${src()}" width="640" height="400" style="border:0" title="${say(MODELS[v('#model')][1])}"></iframe>`; };
$('#play').onclick = () => { if (live) return stop(); live = el('iframe', { src: src(), title: say(MODELS[v('#model')][1]) }); $('#show').prepend(live); $('#play').textContent = say('stop'); };
$('#model').onchange = () => { stop(); $('#still').src = `assets/planet/${MODELS[v('#model')][0]}.webp`; $('#still').alt = say(MODELS[v('#model')][2]); show(); };
$('#spin').oninput = () => { send('spin', +v('#spin')); show(); }; $('#pitch').oninput = () => { send('pitch', +v('#pitch')); show(); }; $('#bg').oninput = () => { send('background', v('#bg')); show(); };
new IntersectionObserver((es) => { if (live && !es[0].isIntersecting) stop(); }).observe($('#show'));
show();
$('#code').setAttribute('aria-label', say('code'));

// ---- modelling by hand
const PAINT = [['body', 'c1', '#5a636c'], ['red', 'c2', '#b5473a'], ['blue', 'c3', '#2257b8'], ['window', 'c4', '#9cc7d6'], ['dark', 'c5', '#2b3035'], ['lamp', 'c6', '#ffd36b']];
const COLOR = Object.fromEntries(PAINT.map(([n, , c]) => [n, c])), LIGHT = norm([0.45, 0.8, 0.55]);
const tint = (m, ids, mat) => ({ ...m, faces: m.faces.map((f, k) => (!ids || ids.includes(k) ? { ...f, mat, color: COLOR[mat] } : f)) });
const pull = (m, i, distance) => { const r = extrudeFace(m, i, { distance, scale: 1 }), mat = m.faces[i].mat; return { mesh: tint({ ...r.mesh, faces: r.mesh.faces.map((f, k) => (r.sides.includes(k) ? { v: f.v } : f)) }, r.sides, mat), sides: r.sides }; };
const shrink = (m, i, s) => { const ids = new Set(m.faces[i].v), c = faceCenter(m.faces[i].v.map((k) => m.positions[k])); return { ...m, positions: m.positions.map((p, k) => (ids.has(k) ? p.map((q, a) => c[a] + (q - c[a]) * s) : p)) }; };
const slab = () => {
  const zs = [-2, -0.95, 0.75, 2], positions = zs.flatMap((z) => [[-0.8, 0.4, z], [0.8, 0.4, z], [0.8, 0.95, z], [-0.8, 0.95, z]]), faces = [];
  for (const [a, b] of [[2, 3], [0, 1], [1, 2], [3, 0]]) for (let i = 0; i < 3; i++) faces.push([i * 4 + a, i * 4 + b, i * 4 + 4 + b, i * 4 + 4 + a]);
  faces.push([0, 1, 2, 3], [12, 13, 14, 15]);
  const mid = [0, 0.675, 0];
  return tint({ positions, faces: faces.map((q) => { const pts = q.map((k) => positions[k]), c = faceCenter(pts); const zc = [0, 0.675, c[2] > 1.9 ? 0 : c[2] < -1.9 ? 0 : c[2]]; return { v: dot(faceNormal(pts), c.map((w, a) => w - (Math.abs(c[2]) > 1.9 ? mid[a] : zc[a]))) < 0 ? [...q].reverse() : q }; }) }, null, 'body');
};
const TOP = 1, NOSE = 13;
const pods = (m) => merge(m, ...[[-1.0, -1.35], [1.0, -1.35], [-1.0, 1.3], [1.0, 1.3]].flatMap(([x, z]) => [tint(box({ size: [0.4, 0.4, 0.95], at: [x, 0.42, z] }), null, 'dark'), tint(box({ size: [0.26, 0.26, 0.08], at: [x, 0.42, z - 0.5] }), null, 'lamp')]), ...[-0.42, 0.42].map((x) => tint(box({ size: [0.24, 0.14, 0.06], at: [x, 0.72, 2.37] }), null, 'lamp')));
const S0 = { mesh: slab(), face: TOP }, S1 = (() => { const a = pull(S0.mesh, TOP, 0.55); return { mesh: a.mesh, face: TOP, sides: a.sides }; })();
const S2 = (() => { const a = shrink(S1.mesh, TOP, 0.74), b = pull(a, NOSE, 0.35); return { mesh: shrink(b.mesh, NOSE, 0.82), face: NOSE, sides: S1.sides }; })();
const S3 = { mesh: tint(S2.mesh, S1.sides, 'window'), face: TOP }, S4 = { mesh: pods(S3.mesh), face: TOP };
const STEPS = [S0, S1, S2, S3, S4], buttons = [...document.querySelectorAll('#handstops button')];
const stage = $('#stage'), tellForm = (t) => { $('#status').textContent = t; };
stage.setAttribute('aria-label', say('stage')); $('#cm').setAttribute('aria-label', say('cm')); $('.paints').setAttribute('aria-label', say('paint'));
let mesh = S0.mesh, pick = TOP, past = [], fy = 0.75, fp = 0.36, formAsked = 0, step = 0;
const shade = (hex, k) => `rgb(${[1, 3, 5].map((i) => Math.round(Math.min(255, parseInt(hex.slice(i, i + 2), 16) * k))).join(',')})`;
const drawForm = () => {
  formAsked = 0; const m = { positions: mesh.positions, faces: mesh.faces.map((f) => ({ v: f.v, color: f.mat === 'lamp' ? f.color : shade(f.color, 0.66 + 0.44 * Math.max(0, dot(norm(faceNormal(f.v.map((k) => mesh.positions[k]))), LIGHT))) })) };
  const lo = [0, 1, 2].map((a) => Math.min(...m.positions.map((p) => p[a]))), hi = [0, 1, 2].map((a) => Math.max(...m.positions.map((p) => p[a])));
  const t = document.createElement('template'); t.innerHTML = renderView(m, orbit({ yaw: fy, pitch: fp }), { size: 600, fit: { center: lo.map((q, a) => (q + hi[a]) / 2), radius: Math.max(1.9, Math.hypot(...lo.map((q, a) => hi[a] - q)) / 2) * 0.8 }, points: false, occlude: true, background: 'none' });
  const svg = t.content.firstElementChild; svg.removeAttribute('width'); svg.removeAttribute('height'); svg.setAttribute('viewBox', '0 75 600 450'); svg.setAttribute('aria-hidden', 'true'); let sel = null;
  for (const p of svg.querySelectorAll('polygon')) { p.setAttribute('stroke', p.getAttribute('fill')); p.setAttribute('stroke-width', '0.8'); if (+p.dataset.face === pick) sel = p; }
  if (sel) { const o = sel.cloneNode(); o.setAttribute('fill', 'none'); o.setAttribute('stroke', '#e8561d'); o.setAttribute('stroke-width', '4'); o.style.pointerEvents = 'none'; sel.parentNode.append(o); }
  stage.replaceChildren(svg);
};
function redrawForm() { formAsked ||= requestAnimationFrame(drawForm); }
let ver = 0;
const link = async () => {
  if (typeof CompressionStream === 'undefined') return; const mine = ++ver, used = [...new Set(mesh.faces.map((f) => f.mat))];
  const text = JSON.stringify({ format: '3draft-scene', version: 1, name: 'my-car', palette: used.map((name) => ({ name, color: COLOR[name], rough: 0.5, ...(name === 'lamp' ? { emit: 1 } : {}) })), objects: [{ name: 'car', mesh: { positions: mesh.positions.map((p) => p.map((q) => Math.round(q * 1e4) / 1e4)), faces: mesh.faces } }] });
  try { const b = new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); if (mine === ver) $('#open').href = `https://spider-paint.vercel.app/#scene=${btoa(Array.from(b, (q) => String.fromCharCode(q)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`; } catch { /* the button then opens an empty editor */ }
};
const fresh = () => { $('[data-op=U]').disabled = !past.length; buttons.forEach((b, i) => (i === step ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'))); redrawForm(); link(); };
const set = (m, f, text, s = -1) => { past.push({ mesh, pick, step }); mesh = m; pick = f; step = s; tellForm(text); fresh(); };
buttons.forEach((b, i) => { b.onclick = () => { set(STEPS[i].mesh, STEPS[i].face, b.querySelector('span').textContent, i); if (i) { route = GOALS[1].route; fly(route[i - 1]); } }; });
const act = (op, mat) => {
  if (op === 'U') { const p = past.pop(); if (p) { ({ mesh, pick, step } = p); tellForm(say('stUndo')); fresh(); } return; }
  if (pick < 0) return tellForm(say('stNone'));
  if (op === 'E') { const cm = +$('#cm').value; if (!(cm >= 1 && cm <= 200)) return tellForm(say('stRange')); if (mesh.faces.length > 200) return tellForm(say('stFull')); return set(pull(mesh, pick, cm / 100).mesh, pick, say('stPull').replace('{n}', cm)); }
  if (op === 'S') return set(shrink(mesh, pick, 0.75), pick, say('stNarrow'));
  set(tint(mesh, [pick], mat), pick, say('stPaint'));
};
document.querySelectorAll('[data-op]').forEach((b) => { b.onclick = () => act(b.dataset.op); });
for (const [m, label, c] of PAINT) { const b = el('button', { type: 'button', title: say(label), onclick: () => act('paint', m) }); b.style.background = c; b.setAttribute('aria-label', say(label)); $('.paints').append(b); }
stage.addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toUpperCase(); if (['E', 'S', 'U'].includes(k)) { e.preventDefault(); act(k); } if (k === 'ARROWLEFT' || k === 'ARROWRIGHT') { e.preventDefault(); fy += k === 'ARROWLEFT' ? -0.15 : 0.15; redrawForm(); } });
let hold = null;
stage.addEventListener('pointerdown', (e) => { hold = { x: e.clientX, y: e.clientY, m: 0, f: e.target.dataset?.face }; });
addEventListener('pointermove', (e) => { if (!hold) return; const dx = e.clientX - hold.x, dy = e.clientY - hold.y; hold.m += Math.abs(dx) + Math.abs(dy); hold.x = e.clientX; hold.y = e.clientY; if (hold.m > 6) { fy += dx * 0.008; fp = Math.max(-0.2, Math.min(1.4, fp + dy * 0.008)); redrawForm(); } });
addEventListener('pointerup', () => { if (hold && hold.m <= 6 && hold.f !== undefined) { pick = +hold.f; tellForm(say('stPick')); redrawForm(); } hold = null; }); addEventListener('pointercancel', () => { hold = null; });
fresh(); choose(0, false); carPos = SPOTS[60].p; { const f = face(SPOTS[60].p); yaw = f.yaw + 0.5; pitch = 0.1; } redraw();
