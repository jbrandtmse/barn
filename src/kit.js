// Geometry kit: primitives with metric UVs, transform stack, per-room material batching.
import * as THREE from 'three';
import { MAT } from './materials.js';
import { LITE, TINY, seg as SG, ring as RG } from './device.js';
export { MAT };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export { V };
let seed = 7; export const seedNow = () => seed; export const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = (seed - 1) / 2147483646; return b === undefined ? r * a : a + r * (b - a); };
export const reseed = s => { seed = s; };
// run fn without disturbing the shared random sequence
export const quiet = fn => { const s = seed, r = fn(); seed = s; return r; };
export const pick = a => a[Math.floor(rnd() * a.length)];
const cache = new Map(); const memo = (k, f) => { let g = cache.get(k); if (!g) cache.set(k, g = f()); return g; };
const scaleUV = (g, a, b) => { const u = g.attributes.uv.array; for (let i = 0; i < u.length; i += 2) { u[i] *= a; u[i + 1] *= b; } return g; };
const geo = (p, n, u, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); if (n) g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(u), 2)); g.setIndex(i); if (!n) g.computeVertexNormals(); return g; };

export const G = {
  // rounded box
  box(w, h, d, r = .012, s = 1, gr = 0) {
    if (r === 0 || (LITE && r <= (TINY ? .013 : .008)) || (LITE && Math.min(w, h, d) <= (TINY ? .03 : .018))) s = 0; else if (LITE && s > 1) s = 1;
    r = !s ? 0 : Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
    return memo(`b${w.toFixed(4)},${h.toFixed(4)},${d.toFixed(4)},${r.toFixed(4)},${s},${gr}`, () => {
      const lg = !gr ? -1 : w >= h && w >= d ? 0 : h >= d ? 1 : 2; const n = 2 * s + 1, P = [], N = [], T = [], I = [], H = [w / 2, h / 2, d / 2];
      const F = [[0, 1, 2, 1], [0, 1, 2, -1], [2, 1, 0, -1], [2, 1, 0, 1], [0, 2, 1, -1], [0, 2, 1, 1]];
      const lin = i => !s ? [i ? 1 : -1, 0] : i <= s ? [-1, s ? Math.tan((i / s - 1) * Math.PI / 4) : -1] : [1, s ? Math.tan(((i - s - 1) / s) * Math.PI / 4) : 1];
      for (const [a, b, c, sg] of F) {
        const base = P.length / 3;
        for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
          const [sa, ta] = lin(i), [sb, tb] = lin(j); const q = [0, 0, 0], dn = [0, 0, 0];
          dn[a] = ta; dn[b] = tb; dn[c] = sg; const L = Math.hypot(...dn); dn[0] /= L; dn[1] /= L; dn[2] /= L;
          q[a] = sa * (H[a] - r) + dn[a] * r; q[b] = sb * (H[b] - r) + dn[b] * r; q[c] = sg * (H[c] - r) + dn[c] * r;
          P.push(...q); N.push(...dn); if (lg === a) T.push(q[b] + H[b], q[a] + H[a]); else T.push(q[a] + H[a], q[b] + H[b]);
        }
        // winding
        const e = [0, 0, 0], f = [0, 0, 0]; e[a] = 1; f[b] = 1; const cr = e[(c + 1) % 3] * f[(c + 2) % 3] - e[(c + 2) % 3] * f[(c + 1) % 3]; const ccw = cr * sg > 0;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = base + j * (n + 1) + i; ccw ? I.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1) : I.push(k, k + n + 2, k + 1, k, k + n + 1, k + n + 2); }
      }
      return geo(P, N, T, I);
    });
  },
  cyl(rt, rb, h, s = 20, open = false, hs = 1) { s = SG(s); return memo(`c${rt},${rb},${h},${s},${open},${hs}`, () => { const g = new THREE.CylinderGeometry(rt, rb, h, s, hs, open); return scaleUV(g, 2 * Math.PI * Math.max(rt, rb), h); }); },
  sph(r, s = 16, t = 12) { s = SG(s); t = RG(t); return memo(`s${r},${s},${t}`, () => scaleUV(new THREE.SphereGeometry(r, s, t), 6.28 * r, 3.14 * r)); },
  hemi(r, s = 18, t = 8) { s = SG(s); t = RG(t); return memo(`h${r},${s},${t}`, () => scaleUV(new THREE.SphereGeometry(r, s, t, 0, 6.2832, 0, Math.PI / 2), 6.28 * r, 1.57 * r)); },
  tor(R, r, s = 24, t = 10, arc = 6.2832) { s = SG(s); t = RG(t); return memo(`t${R},${r},${s},${t},${arc}`, () => scaleUV(new THREE.TorusGeometry(R, r, t, s, arc), R * arc, 6.28 * r)); },
  cap(r, l, s = 12, t = 5) { s = SG(s); t = RG(t); return memo(`p${r},${l},${s},${t}`, () => scaleUV(new THREE.CapsuleGeometry(r, l, t, s), 6.28 * r, l + 3 * r)); },
  // profile [[r,y],...]
  lathe(pts, s = 24) { s = SG(s); return memo('l' + pts.join() + s, () => { const v = pts.map(p => new THREE.Vector2(Math.max(p[0], 1e-4), p[1])); let L = 0; for (let i = 1; i < v.length; i++) L += v[i].distanceTo(v[i - 1]); return scaleUV(new THREE.LatheGeometry(v, s), 6.28 * Math.max(...pts.map(p => p[0])), L); }); },
  slathe(pts, s = 24, n = 24) { n = SG(n); const c = new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1]))).getPoints(n); return G.lathe(c.map(p => [Math.max(0, p.x), p.y]), s); },
  quad(w, h) { return memo(`q${w},${h}`, () => new THREE.PlaneGeometry(w, h)); },
  plane(w, h, a = 1, b = 1) { return memo(`P${w},${h},${a},${b}`, () => scaleUV(new THREE.PlaneGeometry(w, h, a, b), w, h)); },
  // tube along points; wrap: stripes-per-turn normalised uv for candy canes
  tube(pts, r, o = {}) {
    if (pts.mesh) return pts.mesh(); // a limb of a tree remembers how it was drawn, so what climbs it later meets the same bark
    const { wrap = 0, closed = false, taper = null, cap = true, tension = .5 } = o, seg = SG(o.seg ?? Math.max(8, pts.length * 5)), rad = Math.max(o.rad ?? 10 , 3) > 5 ? RG(o.rad ?? 10) : o.rad;
    const cv = pts.length === 2 ? new THREE.LineCurve3(pts[0], pts[1]) : new THREE.CatmullRomCurve3(pts, closed, 'catmullrom', tension); const L = cv.getLength();
    const g = new THREE.TubeGeometry(cv, seg, r, rad, closed);
    const u = g.attributes.uv.array, turns = o.turn ? 6.28 * r / o.turn : 0, around = turns > .6 ? Math.max(1, Math.round(turns)) * o.turn : 6.28 * r; for (let i = 0; i < u.length; i += 2) { const a = u[i], b = u[i + 1]; if (wrap) { u[i] = b * wrap; u[i + 1] = a * L / (r * 6.28) * .8; } else { u[i] = a * L; u[i + 1] = b * around; } }
    if (taper) { const p = g.attributes.position.array; for (let i = 0; i <= seg; i++) { const c = cv.getPointAt(i / seg), k = taper(i / seg); for (let j = 0; j <= rad; j++) { const q = (i * (rad + 1) + j) * 3; p[q] = c.x + (p[q] - c.x) * k; p[q + 1] = c.y + (p[q + 1] - c.y) * k; p[q + 2] = c.z + (p[q + 2] - c.z) * k; } } }
    g.userData.ends = cap && !closed ? [[pts[0], r * (taper ? taper(0) : 1)], [pts.at(-1), r * (taper ? taper(1) : 1)]] : null; return g;
  },
  ext(shape, depth, o = {}) { const { b = .01, seg = 2, cs = 12 } = o; return new THREE.ExtrudeGeometry(shape, { depth: Math.max(depth - 2 * b, .001), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: seg, curveSegments: cs, bevelOffset: -b }).translate(0, 0, -depth / 2 + b); },
  gumdrop(r, h, q = r > .3 ? 14 : 9) { return memo(`g${r},${h},${q}`, () => G.lathe([[0, h], [r * .42, h * .97], [r * .72, h * .74], [r * .9, h * .4], [r, h * .12], [r * .96, 0]].reverse(), q)); },
  // pillow / cushion: superellipsoid
  pillow(w, h, d, e = .45, s = 20) { s = SG(s) + 1 >> 1 << 1; return memo(`w${w},${h},${d},${e},${s}`, () => { const g = new THREE.SphereGeometry(1, s, s >> 1), p = g.attributes.position.array; const f = (v, k) => Math.sign(v) * Math.pow(Math.abs(v), k);
    for (let i = 0; i < p.length; i += 3) { const y = p[i + 1], q = Math.sqrt(Math.max(0, 1 - y * y)) || 1e-6, a = Math.atan2(p[i + 2], p[i]); const rr = Math.pow(q, .55); p[i] = f(Math.cos(a), e) * rr * w / 2; p[i + 2] = f(Math.sin(a), e) * rr * d / 2; p[i + 1] = f(y, .8) * h / 2 * (1 - .25 * Math.pow(Math.abs(p[i] / (w / 2)) * Math.abs(p[i + 2] / (d / 2)), 1.5)); }
    g.computeVertexNormals(); const n = g.attributes.normal.array; for (let j = 0; j <= s >> 1; j++) { const a = j * (s + 1) * 3, b = (j * (s + 1) + s) * 3; for (let c = 0; c < 3; c++) { const m = (n[a + c] + n[b + c]) / 2; n[a + c] = n[b + c] = m; } }
    return scaleUV(g, w * 2.5, d); }); },
  // hanging cloth: folds along x
  drape(w, h, folds = 6, amp = .05, o = {}) { const { gather = 0, seg = folds * 8, vs = 10, flare = 0, z0 = 0 } = o; return memo(`d${[w, h, folds, amp, gather, flare]}`, () => { const g = new THREE.PlaneGeometry(w, h, seg, vs), p = g.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const u = p[i] / w + .5, v = .5 - p[i + 1] / h; const k = 1 + flare * v - gather * Math.exp(-Math.pow((v - .62) / .16, 2)); p[i] = (gather ? (u * k) : (u - .5) * k + .5) * w - w / 2; p[i + 2] = Math.sin(u * folds * 6.2832 + Math.sin(v * 3) * .5) * amp * (.65 + .5 * v) + Math.sin(u * folds * 12.6) * amp * .2; } g.computeVertexNormals(); return scaleUV(g, w * 1.6, h); }); },
};

const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpP = V(), tmpS = V(), nm = new THREE.Matrix3(), col = new THREE.Color();
const NS = LITE ? 4 : 3, NArr = LITE ? Int8Array : Float32Array, CArr = LITE ? Uint16Array : Float32Array, H16 = THREE.DataUtils.toHalfFloat;
class Bucket { // vertices go straight into growing blocks, so building a room leaves little garbage behind
  constructor(mat) { this.mat = mat; this.vb = []; this.ib = []; this.nv = 0; this.ni = 0; }
  verts(c) { let b = this.vb.at(-1); if (!b || b.n + c > b.cap) { const cap = Math.max(c, Math.min(16384, Math.max(128, this.nv))); this.vb.push(b = { cap, n: 0, P: new Float32Array(cap * 3), N: new NArr(cap * NS), T: new Float32Array(cap * 2), C: new CArr(cap * NS) }); } return b; }
  index(c) { let b = this.ib.at(-1); if (!b || b.n + c > b.cap) { const cap = Math.max(c, Math.min(65536, Math.max(384, this.ni))); this.ib.push(b = { cap, n: 0, I: new Uint32Array(cap) }); } return b; }
}
const letGo = function () { this.array = null; };
const attr = (a, n) => new THREE.BufferAttribute(a, n).onUpload(letGo);
const strided = (a, norm, half) => { const d = new THREE.InterleavedBuffer(a, 4); if (half) d.isFloat16BufferAttribute = true; d.onUpload(letGo); return new THREE.InterleavedBufferAttribute(d, 3, 0, norm); };
const mergeBucket = b => { // the page keeps no copy of the vertices once they are on the graphics chip
  const n = b.nv, P = new Float32Array(n * 3), N = new NArr(n * NS), T = new Float32Array(n * 2), C = new CArr(n * NS), I = n > 65535 ? new Uint32Array(b.ni) : new Uint16Array(b.ni); let v = 0, i = 0;
  b.vb.forEach((q, j) => { b.vb[j] = null; P.set(q.P.subarray(0, q.n * 3), v * 3); N.set(q.N.subarray(0, q.n * NS), v * NS); T.set(q.T.subarray(0, q.n * 2), v * 2); C.set(q.C.subarray(0, q.n * NS), v * NS); v += q.n; });
  b.ib.forEach((q, j) => { b.ib[j] = null; I.set(q.I.subarray(0, q.n), i); i += q.n; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', attr(P, 3)); g.setAttribute('normal', LITE ? strided(N, true) : attr(N, 3)); g.setAttribute('uv', attr(T, 2)); g.setAttribute('color', LITE ? strided(C, false, true) : attr(C, 3)); g.setIndex(attr(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
};
/* everything else that never changes (animals, trees, hills): pack it smaller on a phone, and drop the page's copy once it has been drawn */
const half4 = (a, n) => { const c = a.length / n, o = new Uint16Array(c * 4); for (let i = 0; i < c; i++) for (let j = 0; j < n; j++) o[i * 4 + j] = H16(a[i * n + j]); return o; }, bytes4 = a => { const c = a.length / 3, o = new Int8Array(c * 4); for (let i = 0; i < c; i++) for (let j = 0; j < 3; j++) o[i * 4 + j] = Math.round(Math.max(-1, Math.min(1, a[i * 3 + j])) * 127); return o; };
const SLIM = { normal: a => a.itemSize === 3 && strided(bytes4(a.array), true), color: a => a.itemSize === 3 && strided(half4(a.array, 3), false, true), flow: a => a.itemSize === 4 && new THREE.Float16BufferAttribute(half4(a.array, 4), 4), skinWeight: a => new THREE.BufferAttribute(Uint16Array.from(a.array, v => Math.round(v * 65535)), 4, true) };
export const letGoAll = scene => { const seen = new Set(), packed = new Map(); scene.traverse(o => { const g = o.geometry; if (!g) return; if (o.isSkinnedMesh && o.frustumCulled && !o.boundingSphere) o.computeBoundingSphere(); if (seen.has(g)) return; seen.add(g); if (!g.boundingSphere) g.computeBoundingSphere();
  if (LITE && !o.isInstancedMesh && !o.isPoints) for (const k in SLIM) { const a = g.attributes[k]; if (a?.array instanceof Float32Array && !a.isInterleavedBufferAttribute && !a.isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage) { let q = packed.get(a); if (q === undefined) packed.set(a, q = SLIM[k](a)); if (q) g.setAttribute(k, q); } }
  for (const a of [...Object.values(g.attributes), g.index]) { const d = a?.isInterleavedBufferAttribute ? a.data : a; if (!d || !d.array || d.usage !== THREE.StaticDrawUsage) continue; d.onUpload(letGo); } }); };
const NOCAST = new Set(['glass', 'water', 'glow', 'twinkle', 'ground', 'ice', 'winglow', 'hwinA', 'hwinB', 'flame', 'coalA', 'coalB', 'coalC', 'campflame', 'campA', 'campB', 'campC', 'patioB', 'patioS', 'bathwater']);
export class Kit {
  constructor() { this.m = new THREE.Matrix4(); this.st = []; this.sets = new Map(); this.key = 'ext'; this.cur = this.set('ext'); this.colliders = []; this.segs = []; }
  fresh() { return new Kit(); }
  detached(fn, cast) { const g = new THREE.Group(), pc = this.cur, pm = this.m, pa = this.attach; this.cur = new Map(); this.m = new THREE.Matrix4(); this.attach = g; fn(this); for (const b of this.cur.values()) { const me = new THREE.Mesh(mergeBucket(b), b.mat); me.castShadow = cast ?? !NOCAST.has(b.mat.name); me.receiveShadow = true; g.add(me); } this.cur = pc; this.m = pm; this.attach = pa; return g; }
  bake(name) { return mergeBucket(this.cur.get(MAT[name])); }
  within(key, fn) { const a = this.key, b = this.cur; this.room(key); fn(this); this.key = a; this.cur = b; }
  // snow that sits on things (its own group, shown only in winter)
  world(fn) { const m = this.m; this.m = new THREE.Matrix4(); fn(this); this.m = m; }
  capAt(x, y, z, r, h = r * .5, sz = 1) { this.within('snow', () => this.world(() => this.add(G.hemi(1, 10, 4), 'snowcap', { x, y: y - .004, z, s: [r, h, r * sz], ry: rnd(6) }))); }
  snowRidge(a, b, w, h = w * 1.1) { this.within('snow', () => { const A = Array.isArray(a) ? V(...a) : a, B = Array.isArray(b) ? V(...b) : b, L = A.distanceTo(B), n = Math.max(2, Math.round(L / .3)), P = [], I = [], T = []; const d = B.clone().sub(A).normalize(), sd = V(d.z, 0, -d.x).normalize(); for (let i = 0; i <= n; i++) { const t = i / n, c = A.clone().lerp(B, t), e = Math.min(1, Math.min(t, 1 - t) * L / .1 + .25), k = e * (.72 + .5 * rnd()); for (let j = 0; j <= 4; j++) { const q = (j / 4) * Math.PI, x = Math.cos(q) * w * (.86 + .2 * k), y = Math.sin(q) * h * k; P.push(c.x + sd.x * x, c.y + y - .003, c.z + sd.z * x); T.push(t * L, j * w * .8); } if (i) for (let j = 0; j < 4; j++) { const b0 = (i - 1) * 5 + j, b1 = i * 5 + j; I.push(b0, b1, b0 + 1, b0 + 1, b1, b1 + 1); } } this.world(() => this.add(geo(P, null, T, I), 'snowcap')); }); }
  // lumpy blanket of snow over a flat rectangle (local xz), thickness h
  snowPad(w, d, h, x, y, z, o = {}) { this.within('snow', () => { const nx = Math.max(3, Math.round(w / (o.q || .3))), nz = Math.max(3, Math.round(d / (o.q || .3))), P = [], T = [], I = []; const sx = rnd(99); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / nz, ex = Math.min(u, 1 - u) * w, ez = Math.min(v, 1 - v) * d, e = Math.min(1, Math.min(ex, ez) / (h * 1.3)), k = Math.sqrt(1 - (1 - e) ** 2) * (1 + .3 * Math.sin(u * w * 1.7 + sx) * Math.sin(v * d * 1.3 + sx * 2) + rnd(-.05, .05)); P.push((u - .5) * w, k * h, (v - .5) * d); T.push(u * w, v * d); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const b = j * (nx + 1) + i; I.push(b, b + nx + 1, b + 1, b + 1, b + nx + 1, b + nx + 2); } this.add(geo(P, null, T, I), 'snowcap', { x, y, z, ...o }); }); }
  set(k) { let s = this.sets.get(k); if (!s) this.sets.set(k, s = new Map()); return s; }
  room(k) { this.key = k; this.cur = this.set(k); }
  at(x, y, z, ry, fn, s = 1, rx = 0, rz = 0) { this.st.push(this.m.clone()); this.m.multiply(tmpM.compose(tmpP.set(x, y, z), tmpQ.setFromEuler(tmpE.set(rx, ry || 0, rz, 'YXZ')), typeof s === 'number' ? tmpS.set(s, s, s) : tmpS.set(...s)).clone()); const r = fn?.(this); this.m = this.st.pop(); return r; }
  wp(x = 0, y = 0, z = 0) { return V(x, y, z).applyMatrix4(this.m); }
  add(g, mat, o = {}) {
    const M = typeof mat === 'string' ? MAT[mat] : mat; if (!M) throw new Error('no material ' + mat);
    let b = this.cur.get(M); if (!b) this.cur.set(M, b = new Bucket(M));
    tmpM.compose(tmpP.set(o.x || 0, o.y || 0, o.z || 0), tmpQ.setFromEuler(tmpE.set(o.rx || 0, o.ry || 0, o.rz || 0, o.ord || 'YXZ')), Array.isArray(o.s) ? tmpS.set(...o.s) : tmpS.setScalar(o.s || 1)).premultiply(this.m);
    const p = g.attributes.position.array, n = g.attributes.normal.array, t = g.attributes.uv.array, c = p.length / 3, e = tmpM.elements; nm.getNormalMatrix(tmpM); const f = nm.elements;
    const Bk = b.verts(c), { P, N, T, C } = Bk, base = b.nv, n8 = LITE ? 127 : 1; let vi = Bk.n;
    let cr = 1, cg = 1, cb = 1; if (o.c !== undefined) { if (Array.isArray(o.c)) [cr, cg, cb] = o.c; else { col.set(o.c); cr = col.r; cg = col.g; cb = col.b; } }
    const tile = M.userData.tile || 1, uo = o.uo ?? (M.map && !o.keep ? rnd() : 0), us = o.us || 1, tw = o.tw;
    for (let i = 0; i < c; i++, vi++) {
      const a = i * 3, A = vi * 3, D = vi * NS, U = vi * 2, x = p[a], y = p[a + 1], z = p[a + 2], nx = n[a], ny = n[a + 1], nz = n[a + 2];
      P[A] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[A + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[A + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      const X = f[0] * nx + f[3] * ny + f[6] * nz, Y = f[1] * nx + f[4] * ny + f[7] * nz, Z = f[2] * nx + f[5] * ny + f[8] * nz, L = n8 / (Math.hypot(X, Y, Z) || 1); if (LITE) { N[D] = Math.round(X * L); N[D + 1] = Math.round(Y * L); N[D + 2] = Math.round(Z * L); } else { N[D] = X * L; N[D + 1] = Y * L; N[D + 2] = Z * L; }
      if (o.sw && !tw) { T[U] = t[i * 2 + 1] / tile * us; T[U + 1] = t[i * 2] / tile * us + uo; } else if (tw) { T[U] = tw[0]; T[U + 1] = tw[1]; } else if (o.keep) { T[U] = t[i * 2]; T[U + 1] = t[i * 2 + 1]; } else { T[U] = t[i * 2] / tile * us + (o.uv0 ? o.uv0[0] / tile : uo); T[U + 1] = t[i * 2 + 1] / tile * us + (o.uv0 ? o.uv0[1] / tile : uo * .7); }
      let q = 1, r0, g0, b0; if (o.g) q = o.g(x, y, z, i); if (Array.isArray(q)) [r0, g0, b0] = q; else { r0 = cr * q; g0 = cg * q; b0 = cb * q; }
      if (LITE) { C[D] = H16(r0); C[D + 1] = H16(g0); C[D + 2] = H16(b0); } else { C[D] = r0; C[D + 1] = g0; C[D + 2] = b0; }
    }
    Bk.n = vi; const src = g.index ? g.index.array : null, ni = src ? src.length : c, Ib = b.index(ni), II = Ib.I; let k = Ib.n; const flip = tmpM.determinant() < 0;
    for (let i = 0; i < ni; i += 3) { const a = src ? src[i] : i, d = src ? src[i + 1] : i + 1, q = src ? src[i + 2] : i + 2; II[k++] = (flip ? d : a) + base; II[k++] = (flip ? a : d) + base; II[k++] = q + base; } Ib.n = k; b.nv += c; b.ni += ni;
    if (g.userData.ends) { for (const [q, r] of g.userData.ends) { const w = V(q.x, q.y, q.z), sg = G.sph(r, 10, 6); this.at(o.x || 0, o.y || 0, o.z || 0, o.ry || 0, () => this.add(sg, M, { x: w.x, y: w.y, z: w.z, c: M.name?.startsWith('stripe') ? 0xffffff : o.c, tw: o.tw }), 1, o.rx || 0, o.rz || 0); } }
    return this;
  }
  // short-hands
  box(w, h, d, mat, x, y, z, o = {}) { return this.add(G.box(w, h, d, o.r, o.sg, MAT[mat]?.userData.grain), mat, { x, y, z, ...o }); }
  bx(w, h, d, mat, x, y, z, o = {}) { return this.add(G.box(w, h, d, o.r, o.sg, MAT[mat]?.userData.grain), mat, { x, y: y + h / 2, z, ...o }); } // y = bottom
  cyl(rt, rb, h, mat, x, y, z, o = {}) { return this.add(G.cyl(rt, rb, h, o.seg || 20, o.open), mat, { x, y: y + h / 2, z, ...o }); }
  sph(r, mat, x, y, z, o = {}) { return this.add(G.sph(r, o.seg || 16, o.seg ? o.seg * .7 | 0 : 12), mat, { x, y, z, ...o }); }
  // ridges and grain run along the wood, and meet themselves on the far side
  tube(pts, r, mat, o = {}) { if (mat === 'bark' || o.sw) o = { sw: 1, turn: MAT[mat].userData.tile, ...o }; return this.add(G.tube(pts.map(p => Array.isArray(p) ? V(...p) : p), r, o), mat, o); }
  // beam between two points
  beam(a, b, w, h, mat = 'timber', o = {}) { const A = Array.isArray(a) ? V(...a) : a, B = Array.isArray(b) ? V(...b) : b, d = B.clone().sub(A), L = d.length(), m = A.clone().add(B).multiplyScalar(.5); const ry = Math.atan2(d.x, d.z), rx = -Math.asin(d.y / L); return this.add(G.box(w, h, L, o.r ?? .008, 1, MAT[mat]?.userData.grain), mat, { ...o, x: m.x, y: m.y, z: m.z, ry, rx }); }
  // axis-aligned collider given in local space
  solid(x0, x1, z0, z1, y0 = 0, y1 = 1.2) { const a = V(1e9, 1e9, 1e9), b = V(-1e9, -1e9, -1e9), h = this.local; for (const x of [x0, x1]) for (const z of [z0, z1]) for (const y of [y0, y1]) { const p = this.wp(x, y, z); if (h) p.applyMatrix4(h.inv); a.min(p); b.max(p); } if (h) { h.col.push({ x0: a.x, x1: b.x, z0: a.z, z1: b.z, y0: a.y, y1: b.y }); return h.col.at(-1); } this.colliders.push({ x0: a.x, x1: b.x, z0: a.z, z1: b.z, y0: a.y, y1: b.y }); }
  // detached group with its own pivot at the current transform
  group(fn, o = {}) {
    const pm = this.m, pc = this.cur; this.m = new THREE.Matrix4(); this.cur = new Map(); const extra = [];
    const g = new THREE.Group(); const pa = this.attach; this.attach = g; fn(this); this.attach = pa;
    for (const b of this.cur.values()) { const me = new THREE.Mesh(mergeBucket(b), b.mat); me.castShadow = o.cast ?? !NOCAST.has(b.mat.name); me.receiveShadow = true; g.add(me); }
    this.m = pm; this.cur = pc; if (o.cast === undefined) { }
    g.applyMatrix4(this.m); (this.attach || this.roomGroup(this.key)).add(g); return g;
  }
  // a part that can be moved later: sits at the current transform, and the returned group starts from zero
  hinge(fn) { let g; this.group(() => { g = this.group(fn); }); return g; }
  put(obj) { obj.applyMatrix4(this.m); (this.attach || this.roomGroup(this.key)).add(obj); return obj; }
  roomGroup(k) { this.groups ??= {}; return this.groups[k] ??= Object.assign(new THREE.Group(), { name: k }); }
  finish(scene) {
    let tris = 0, dc = 0;
    for (const [k, s] of this.sets) { const g = this.roomGroup(k); for (const b of s.values()) { if (!b.nv) continue; const me = new THREE.Mesh(mergeBucket(b), b.mat); me.castShadow = !NOCAST.has(b.mat.name); me.receiveShadow = b.mat.name !== 'glow'; me.name = k + ':' + b.mat.name; me.matrixAutoUpdate = false; g.add(me); tris += b.ni / 3; dc++; } }
    for (const g of Object.values(this.groups)) scene.add(g);
    this.sets.clear(); cache.clear(); return { tris, dc };
  }
}
