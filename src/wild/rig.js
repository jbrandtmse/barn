// A small-animal rig shared by the rabbits, squirrels and chipmunks. Paws are planted in the world and stay there
// until they are lifted; the body travels over them and two-bone IK keeps every limb honest. Works on any surface
// that can answer proj(point), so the same bound carries a rabbit over grass and a squirrel round a tree trunk.
import * as THREE from 'three';
import { quality, LITE, patch } from '../core.js';
import { MAT, V, G } from '../kit.js';
import { terrain, vn } from '../land.js';
import { coat, fuzz } from '../fur.js';

export const PI = Math.PI, HQ = LITE ? 1.7 : quality === 'med' ? 1.25 : 1, R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), wrap = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, bump = (t, a, b) => { const q = (t - a) / (b - a); return q <= 0 || q >= 1 ? 0 : Math.sin(q * PI); };
export const some = a => a[Math.floor(Math.random() * a.length)];

/* ---- fur with banded, dark-tipped guard hairs: the salt-and-pepper look of most small wild things.
   Everything that differs between species is a uniform, so they share two compiled shaders and cost no extra load time ---- */
export function agouti(name, c, fz, n, k = .5, o = {}) {
  if (MAT[name]) return; const m0 = coat(name, c, { roughness: .9 }), share = MAT.coatPet?.customProgramCacheKey; if (share) m0.customProgramCacheKey = share;
  const m = fuzz(name + 'F', Math.max(4, Math.round(n * (quality === 'high' ? 1 : quality === 'med' ? .7 : .5))), fz), u = { value: new THREE.Vector2(k, o.f ?? .62) };
  patch(m, s => { s.uniforms.uAg = u; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uAg;').replace('cN = n - .5; }', 'cN = n - .5; { float gh = xgV3(vRest * uFz.y * uAg.y + 19.); diffuseColor.rgb *= mix(1., mix(.46, 1.36, smoothstep(.38, .64, gh)), smoothstep(.35, .95, vSh) * uAg.x * smoothstep(.12, .30, .45 - dot(diffuseColor.rgb, vec3(.55)))); } }'); }); m.customProgramCacheKey = () => 'agoutiF';
}

const KEYS = ['y', 'z', 'rp', 'rr', 'sp', 'cp', 'n1', 'n2', 'hp', 'hy', 'hr', 'by', 'st', 'ep', 'es', 'e2', 'ed', 'jaw', 'fz', 'fx', 'hz', 'kf', 'kg', 'a0', 'a1', 'a2', 'a3', 'b0', 'b1', 'b2', 'b3', 'kh', 'c0', 'c1', 'c2', 'tp', 'tc', 'ty', 'rv'], REST = Object.fromEntries(KEYS.map(k => [k, 0])); REST.kf = REST.kg = REST.kh = 1;
export const pose = o => ({ ...REST, ...o });
const A = V(), B = V(), C = V(), D = V(), M = new THREE.Matrix4(), I1 = new THREE.Matrix4(), I2 = new THREE.Matrix4(), qi = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), XA = V(1, 0, 0), YA = V(0, 1, 0), hyp = Math.hypot;

export class Rig {
  constructor(b, surf, o = {}) {
    const S = b.s.S, at = n => S.B[S.bi[n]]; this.b = b; this.W = b.W; this.surf = surf; this.o = o; this.sc = b.sc; this.P = V(b.x, b.y, b.z); this.Q = new THREE.Quaternion(); this.F = V(0, 0, 1); this.N = V(0, 1, 0); this.c = { ...REST }; this.v = Object.fromEntries(KEYS.map(k => [k, 0])); this.t = { ...REST }; this.w = 9; this.g = { up: 0, rp: 0, rr: 0, sp: 0, cp: 0, st: 0, ep: 0, by: 0, tp: 0 }; this.h = null; this.sp = 0; this.hand = [null, null]; this.time = R(99); this.ly = this.lp = 0; this.ph = R(9); this.nose = 1; this.chew = 0; this.br = 1; this.earY = [0, 0]; this.earV = [0, 0]; this.earT = 0; this.yaw = b.yaw; this.onLand = null;
    this.legs = [['f', 'L'], ['f', 'R'], ['h', 'L'], ['h', 'R']].map(([u, n]) => { const p = [0, 1, 2, 3].map(i => at(u + i + n)), s = n === 'L' ? 1 : -1, ph = (a, q) => Math.atan2(q.z - a.z, -(q.y - a.y)); return { f: u === 'f' ? 1 : 0, s, L: s > 0 ? 0 : 1, j: [0, 1, 2, 3].map(i => b.b[u + i + n]), J: b.b[u + '0' + n].position, L1: hyp(p[1].y - p[0].y, p[1].z - p[0].z), L2: hyp(p[2].y - p[1].y, p[2].z - p[1].z), a1: ph(p[0], p[1]), a2: ph(p[1], p[2]), ax: V(0, p[2].y - p[1].y, p[2].z - p[1].z).normalize(), cx: p[2].x - p[0].x, rx: p[3].x, rz: p[3].z, oy: p[2].y, oz: p[2].z - p[3].z, W: V(), A: V(), B: V(), C: V(), air: 0, u: 0, p: 0, lift: .02 }; });
    this.stand(this.P, b.yaw);
  }
  /* put the animal down somewhere, all four feet at once */
  stand(P, yaw, surf) { if (surf) this.surf = surf; this.P.copy(P); this.surf.proj(this.P); this.h = null; this.sp = 0; this.face(yaw); for (const l of this.legs) { l.air = 0; this.rest(l, l.W, this.P, this.Q); } for (const k in this.g) this.g[k] = 0; this.sync(); }
  // a point seen from the travelling body, and back
  rel(v) { return v.sub(this.P).addScaledVector(this.N, -this.g.up * this.sc).applyQuaternion(qi.copy(this.Q).invert()); }
  abs(v) { return v.applyQuaternion(this.Q).addScaledVector(this.N, this.g.up * this.sc).add(this.P); }
  prog(h, u) { const a = h.v0, b = h.v1; return h.k === 'slow' ? sm(.16, .92, u) : a * (u * u * u - 2 * u * u + u) + (3 * u * u - 2 * u * u * u) + b * (u * u * u - u * u); }
  at(h, u) { return D.lerpVectors(h.P0, h.P1, this.prog(h, u)); }
  // body frame from a heading on this surface
  frame(P, yaw, Q) { const S = this.surf; if (S.frame) return S.frame(P, yaw, Q); S.nrm(P, D); C.set(Math.sin(yaw), 0, Math.cos(yaw)); C.addScaledVector(D, -C.dot(D)).normalize(); B.crossVectors(D, C); return Q.setFromRotationMatrix(M.makeBasis(B, D, C)); }
  face(yaw) { this.yaw = yaw; this.frame(this.P, yaw, this.Q); this.axes(); }
  axes() { this.N.set(0, 1, 0).applyQuaternion(this.Q); this.F.set(0, 0, 1).applyQuaternion(this.Q); }
  rest(l, out, P, Q, dz = 0, S = this.surf) { const c = this.t; out.set(l.rx * (1 + (l.f ? c.fx : 0)), 0, l.rz + (l.f ? c.fz : c.hz) + dz).multiplyScalar(this.sc).applyQuaternion(Q).add(P); S.proj(out); return out; }
  sync() { const b = this.b; b.x = this.P.x; b.y = this.P.y; b.z = this.P.z; b.yaw = this.yaw; }
  /* begin one hop: P1/yaw1 say where the body ends up. k: 'slow' forefeet first then a scoot of the rump, 'lope' and 'run' push off behind and land the hind feet past the forefeet */
  hop(P1, yaw1, k, o = {}) {
    const h = this.h = { t: this.over || 0, k, dy: o.S1 && o.S1 !== this.surf ? 0 : wrap(yaw1 - this.yaw), P0: this.P.clone(), P1: P1.clone(), Q0: this.Q.clone(), Q1: new THREE.Quaternion(), y0: this.yaw, y1: yaw1, T: .4, H: .03, v0: 0, v1: 0, S1: o.S1 || this.surf, tw: 0, ...o }; this.over = 0; const S0 = this.surf; this.surf = h.S1; h.S1.proj(h.P1); this.frame(h.P1, yaw1, h.Q1); this.surf = S0; const L = h.L = h.P1.distanceTo(h.P0), U = L / this.sc;
    const run = k === 'run', slow = k === 'slow', st = slow ? 0 : Math.min(.36, .26 / Math.max(.3, U)); // the longer the bound, the briefer each stance
    h.ev = this.legs.map(l => slow ? (l.f ? [.0 + l.L * .07, .36 + l.L * .08] : [.42, .88]) : l.f ? [h.v0 ? .0 : .10, .58 + l.L * .05] : [st, .84 + l.L * .02]); h.did = [0, 0, 0, 0]; h.g = cl(U / (run ? .7 : .45), .15, 1.15);
    this.legs.forEach((l, i) => { this.rest(l, l.B, h.P1, h.Q1, slow ? 0 : l.f ? (h.v1 ? -.34 * U : 0) : (h.v1 ? .075 : 0), h.S1); }); return h;
  }
  /* time passes: carry the body along the hop, lift and land the feet, settle stray paws when standing */
  step(dt) {
    this.time += dt; let h = this.h; const g = this.g;
    if (h) { h.t += dt; const u = Math.min(1, h.t / h.T), slow = h.k === 'slow', s = this.prog(h, u);
      this.P.lerpVectors(h.P0, h.P1, s); this.Q.slerpQuaternions(h.Q0, h.Q1, slow ? s : sm(.15, .85, u)); this.axes(); this.yaw = h.y0 + h.dy * s; this.sp = h.L / h.T; const G = h.g, e0 = h.v0 ? 1 : sm(0, .22, u), e1 = h.v1 ? 1 : sm(1, .78, u), E = e0 * e1, dip = this.surf.dip ? this.surf.dip(h, s) : 0;
      if (slow) { g.up = h.H * .4 * bump(u, 0, .45) + h.H * bump(u, .38, .95) + dip; g.rp = .20 * G * bump(u, .36, .98) - .05 * bump(u, 0, .42); g.sp = -.10 * G * bump(u, .1, .6) + .08 * bump(u, .55, 1); g.cp = -.04 * bump(u, .1, .6); g.st = .020 * G * bump(u, .02, .72); g.ep = -.06 * bump(u, .4, .95); g.tp = .2 * bump(u, .4, .98); }
      else { const x = -Math.cos(2 * PI * (u + .06)), ex = Math.max(0, x) * G * E, ga = Math.max(0, -x) * G * (h.v0 || h.v1 ? E : 0); g.up = h.H * Math.pow(Math.sin(PI * cl((u - .06) / .86)), 1.15) + dip - .010 * (h.v0 ? 0 : bump(u, 0, .24)); g.rp = -.24 * Math.sin(2 * PI * u) * G + .16 * ex - .30 * ga; g.sp = -.34 * ex + .24 * ga; g.cp = -.10 * ex + .16 * ga; g.st = .026 * ex - .010 * ga; g.ep = -.30 * Math.sin(2 * PI * (u + .1)) * .4 * G; g.tp = .5 * Math.sin(2 * PI * (u - .12)) * G * E; }
      g.rr = h.tw ? h.tw * Math.sin(PI * cl((u - .15) / .7)) : 0; g.by = h.tw ? -h.tw * .8 * Math.sin(2 * PI * cl((u - .15) / .7)) : cl(h.dy, -.9, .9) * .5 * bump(u, .05, .85);
      this.legs.forEach((l, i) => { const [a, b] = h.ev[i]; if (u >= a && !h.did[i]) { h.did[i] = 1; l.air = 1; this.rel(l.A.copy(l.W)); const f = this.at(h, b); l.C.copy(l.B).sub(f).applyQuaternion(qi.copy(h.Q1).invert()); } if (h.did[i] === 1) { const q = l.u = cl((u - a) / (b - a)); if (q >= 1) { h.did[i] = 2; l.air = 0; l.p = 0; l.W.copy(l.B); this.onLand?.(l, h); } else { const e = q * q * (3 - 2 * q); A.lerpVectors(l.A, l.C, e); A.y += Math.sin(PI * q) * (slow ? .012 : .012 + .022 * G) * this.sc; this.abs(A); l.W.lerpVectors(A, l.B, sm(.55, 1, q)); l.p = l.f ? 1.0 * Math.sin(PI * q) : (slow ? .35 : 1.15) * Math.sin(PI * Math.pow(q, .75)) * (1 - q * .5); } } });
      if (u >= 1) { this.over = h.t - h.T; this.P.copy(h.P1); this.Q.copy(h.Q1); this.axes(); this.yaw = wrap(h.y1); this.surf = h.S1; this.h = null; if (!h.v1) for (const k in g) g[k] = 0; if (h.end) h.end(); } this.sync();
    } else { this.sp = 0; this.over = 0; let busy = this.legs.some(l => l.air); if (busy) for (const l of this.legs) { if (!l.air) continue; l.u += dt / .13; if (l.u >= 1) { l.air = 0; l.p = 0; l.W.copy(l.B); this.onLand?.(l, null); } else { l.W.lerpVectors(l.A, l.B, sm(0, 1, l.u)).addScaledVector(this.N, Math.sin(PI * l.u) * .014 * this.sc); l.p = .5 * Math.sin(PI * l.u); } } else { let m = .0005, w = null; for (const l of this.legs) { if ((l.f ? (l.L ? this.t.kg : this.t.kf) : this.t.kh) < .5) continue; const d = this.rest(l, A, this.P, this.Q).distanceToSquared(l.W); if (d > m * this.sc * this.sc && (!w || d > w.d)) w = { l, d }; } if (w) { const l = w.l; l.air = 1; l.u = 0; l.A.copy(l.W); this.rest(l, l.B, this.P, this.Q); } } }
    const w = this.w, e = Math.exp(-w * dt), c = this.c, v = this.v, t = this.t; for (const k of KEYS) { const x = c[k] - t[k], q = (v[k] + w * x) * dt; v[k] = (v[k] - w * q) * e; c[k] = t[k] + (x + q) * e; }
  }
  to(p, w) { this.t = p; if (w) this.w = w; }
  get still() { return !this.h; }
  /* pose the bones: spine first, then each limb solved to its paw */
  solve(dt) {
    const b = this.b, n = b.b, c = this.c, g = this.g, T = this.time, G = b.root, p0 = o => o.userData.p0; G.position.copy(this.P); G.quaternion.copy(this.Q);
    const rp = c.rp + g.rp, sp = c.sp + g.sp, cp = c.cp + g.cp, by = c.by + g.by, st = c.st + g.st, br = Math.sin(T * (this.o.br ?? 9)) * this.br; n.root.position.set(0, p0(n.root).y + c.y + g.up, p0(n.root).z + c.z); n.root.rotation.set(rp, -by * .35, c.rr + g.rr); n.s1.position.set(0, p0(n.s1).y, p0(n.s1).z + st * .45); n.s1.rotation.set(sp, by * .6, 0); n.chest.position.set(0, p0(n.chest).y, p0(n.chest).z + st * .55); n.chest.rotation.set(cp, by * .6, 0); n.s1.scale.setScalar(1 + .012 * br); n.chest.scale.setScalar(1); n.n1.scale.setScalar(1);
    const hy = c.hy + this.ly - by * .85, acc = rp + sp + cp, n1 = c.n1 - g.rp * .3 - g.sp * .4, n2 = c.n2 - g.rp * .2 - g.sp * .3; n.n1.rotation.set(n1, hy * .28, c.hr * .2); n.n2.rotation.set(n2, hy * .32, c.hr * .3); n.head.rotation.set(c.hp + this.lp - (acc + n1 + n2) * (this.o.level ?? 1) + (this.nod || 0), hy * .40, c.hr * .5);
    const ch = this.chew; n.jaw.rotation.set(c.jaw + ch * (.10 + .10 * Math.sin(T * (this.o.cv ?? 17))), ch * .10 * Math.sin(T * (this.o.cv ?? 17) * .5), 0); if (n.nose) { const k = this.nose, q = Math.sin(T * 21 + Math.sin(T * 1.7) * 2) * k * (.55 + .45 * Math.sin(T * .9 + this.ph)); n.nose.position.set(p0(n.nose).x, p0(n.nose).y + .0010 * q + .0006 * ch, p0(n.nose).z - .0004 * q); n.nose.rotation.x = -.09 * q; }
    // ears swivel on their own
    this.earT -= dt; if (this.earT < 0) { this.earT = R(.4, 2.6); this.earY[Math.random() < .5 ? 0 : 1] = R(-.45, .45) * (this.o.ear ?? 1); if (Math.random() < .3) this.earV[Math.random() < .5 ? 0 : 1] = 1; } for (let i = 0; i < 2; i++) { const e = n[i ? 'earR' : 'earL'], s = i ? -1 : 1, f = this.earV[i] = Math.max(0, this.earV[i] - dt * 3), y = this[i ? 'eR' : 'eL'] = (this[i ? 'eR' : 'eL'] || 0) + (this.earY[i] * (1 - Math.abs(cl(c.ep, -1, 1)) * .8) - (this[i ? 'eR' : 'eL'] || 0)) * Math.min(1, dt * 7); const E = c.ep + g.ep + (i ? -1 : 1) * c.ed; e.rotation.set(E * .75 + Math.sin(f * 24) * f * .12, s * (y + .25 * Math.max(0, -E)), s * -(c.es + Math.max(0, -E) * .12)); const e2 = n[i ? 'ear2R' : 'ear2L']; if (e2) e2.rotation.set(E * .35 + c.e2 + g.ep * .5, 0, 0); }
    if (n.t0) this.tail?.(n, c, g, T, dt);
    n.chest.updateWorldMatrix(true, false); I1.copy(n.chest.matrixWorld).invert(); I2.copy(n.root.matrixWorld).invert(); const s = this.sc;
    for (const l of this.legs) {
      const k0 = l.f ? (l.L ? c.kg : c.kf) : c.kh, hd = l.f ? this.hand[l.L] : null, k = hd ? this.handK ?? 1 : cl(k0), inv = l.f ? I1 : I2, ac = l.f ? acc : rp, fk = l.f ? (l.L ? [c.b0, c.b1, c.b2, c.b3] : [c.a0, c.a1, c.a2, c.a3]) : [c.c0, c.c1, c.c2, 0]; let r0 = fk[0], r1 = fk[1], r2 = fk[2], r3 = fk[3], rz = 0;
      if (k > .001) { let p = l.p; const aim = q => { if (hd) A.copy(hd); else { const cs = Math.cos(q), sn = Math.sin(q); A.set(0, l.oy * cs - l.oz * sn, l.oy * sn + l.oz * cs).multiplyScalar(s).applyQuaternion(this.Q).add(l.W); } A.applyMatrix4(inv).sub(l.J); return hyp(A.y, A.z); }, mx = (l.L1 + l.L2) * .992, mn = Math.abs(l.L1 - l.L2) + .004; let d = aim(p); if (!hd && d > mx) { let lo = p, hi = 1.45; if (aim(hi) < mx) for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (aim(m) > mx) lo = m; else hi = m; } p = hi; d = aim(p); } const dd = cl(d, mn, mx), fd = Math.atan2(A.z, -A.y), al = Math.acos(cl((l.L1 * l.L1 + dd * dd - l.L2 * l.L2) / (2 * l.L1 * dd), -1, 1)), f1 = l.f ? fd - al : fd + al, ey = -Math.cos(f1) * l.L1, ez = Math.sin(f1) * l.L1, q = dd / d, f2 = Math.atan2(A.z * q - ez, -(A.y * q - ey)); const i0 = wrap(l.a1 - f1), i1 = wrap(l.a2 - f2 - i0), pf = hd ? fk[2] : wrap(p - ac - i0 - i1), h = Math.max(.03, -(A.y * Math.cos(i0) + A.z * Math.sin(i0)));
        rz = cl((A.x - l.cx) / h, -.9, .9) * k; r0 += wrap(i0 - r0) * k; r1 += wrap(i1 - r1) * k; r2 += wrap(pf - r2) * k; r3 += ((hd ? fk[3] : l.air ? p * .35 : -p * .8) - r3) * k; }
      l.j[0].rotation.set(r0, 0, rz); l.j[1].rotation.set(r1, 0, 0); l.j[2].rotation.set(r2, 0, -rz * .8); l.j[3].rotation.set(r3, 0, 0);
      if (!l.f && c.rv > .01 && k > .5) { // ankles that turn right round, so the hind claws can hold while the squirrel hangs head down
        const be = l.s * c.rv * 2.5; l.j[1].quaternion.multiply(q1.setFromAxisAngle(l.ax, -be * .5)); qi.setFromEuler(l.j[0].rotation).premultiply(q2.setFromAxisAngle(XA, ac)).multiply(l.j[1].quaternion).invert(); l.j[2].quaternion.copy(qi.multiply(q1.setFromAxisAngle(YA, be)).multiply(q2.setFromAxisAngle(XA, l.p * .4))); l.j[3].rotation.set(0, 0, 0); }
    }
  }
}
/* plain ground: lawns, lanes, floors */
export const ground = W => { const y = W.ground_ ? (x, z, h) => W.ground_(x, z, h + .25) : () => 0; return { proj(v) { v.y = y(v.x, v.z, v.y); return v; }, nrm(P, o) { const e = .11, a = y(P.x - e, P.z, P.y), b = y(P.x + e, P.z, P.y), c = y(P.x, P.z - e, P.y), d = y(P.x, P.z + e, P.y); return o.set(cl(a - b, -.2, .2), 2 * e, cl(c - d, -.2, .2)).normalize(); } }; };

/* walk a list of places, one hop at a time. g: { k, L, T, H, turn }; blk(x, z) says no */
export function* travel(r, pts, g, blk) {
  for (let i = 0; i < pts.length; i++) { let tries = 0; for (;;) {
    const p = typeof pts[i] === 'function' ? pts[i]() : pts[i], last = i === pts.length - 1, dx = p.x - r.P.x, dz = p.z - r.P.z, d = Math.hypot(dx, dz), tol = last ? (g.tol ?? .06) : Math.max(.25, g.L * .6); if (d < tol) break; if (++tries > 60) return false; const a = wrap(Math.atan2(dx, dz) - r.yaw), v0 = r.keep || 0; r.keep = 0;
    if (Math.abs(a) > (g.turn ?? .8) * 1.3 && !v0) { const y = r.yaw + cl(a, -1.15, 1.15); r.hop(r.P, y, 'slow', { T: g.k === 'run' ? .13 : .26, H: .018 }); while (r.h) yield; continue; }
    const L = Math.min(d, g.L * R(.86, 1.14) * (Math.abs(a) > .5 ? .7 : 1)); let y = r.yaw + cl(a, -(g.turn ?? .8), g.turn ?? .8), ok = 0; for (const o of [0, .5, -.5, 1, -1]) { const q = y + o * (i % 2 ? -1 : 1), m = r.yaw + wrap(q - r.yaw) * .75; A.set(r.P.x + Math.sin(m) * L, r.P.y, r.P.z + Math.cos(m) * L); if (!blk || !blk(A.x, A.z)) { y = q; ok = 1; break; } } if (!ok) return false;
    const more = (d - L > g.L * .5 || !last) && g.k !== 'slow', T = g.T * (.55 + .45 * L / g.L) * R(.94, 1.06); r.hop(A, last && d - L < .02 && p.yaw !== undefined && g.k === 'slow' ? r.yaw + cl(wrap(p.yaw - r.yaw), -1, 1) : y, g.k, { T, H: g.H * (.5 + .5 * L / g.L) * R(.8, 1.2), v0, v1: more ? 1 : 0 }); const V1 = more ? 1 : 0; while (r.h) yield; r.keep = V1; if (g.rest && !V1) { let t = R(g.rest[0], g.rest[1]); while ((t -= yield) > 0); } } }
  r.keep = 0; const p = pts.at(-1), q = typeof p === 'function' ? p() : p; if (q.yaw !== undefined) while (Math.abs(wrap(q.yaw - r.yaw)) > .2) { r.hop(r.P, r.yaw + cl(wrap(q.yaw - r.yaw), -1.1, 1.1), 'slow', { T: .26, H: .016 }); while (r.h) yield; } return true;
}
export function* wait(t) { while ((t -= yield) > 0); }

/* a family that comes and goes on a shared schedule (visits.js). h: { all, far: how far off nobody could see them, room: how far from home place() may put them, near: how close counts as watching,
   pick() marks b.due on whoever is coming, place(b) sets one down outdoors, tuck(b) puts one away unseen, out(b) / home(b) start it on its way and return false if it cannot yet } */
export function family(W, v, h) {
  const cam = W.cam.position, P = W.p, on = () => v.on && (!v.when || v.when()), away = h.away || (b => Math.hypot(b.x - cam.x, b.z - cam.z) > (b.hid ? h.far + (h.room || 0) : h.far)), F = { n: 0, on }; let was = false, idle = false, tick = 0, luck = 0;
  const deal = () => { was = on(); idle = false; luck = 80; F.n = 0; for (const b of h.all) b.due = 0; if (was) h.pick(); for (const b of h.all) { b.due ? h.place(b) : h.tuck(b); if (!b.hid) F.n++; } }; W.looks.push(deal);
  W.updates.push((t, dt) => { const o = on(); if (o !== was) { was = o; idle = false; luck = 80; for (const b of h.all) b.due = 0; if (o) h.pick(); let k = 0; for (const b of h.all.slice().sort(() => Math.random() - .5)) { b.wt = k * R(3, 11) + R(2); b.bye = k * R(2, 8) + R(3); k++; } }
    if (idle) return; let n = 0, busy = 0; for (const b of h.all) { if (b.hid) { if (!b.due) continue; busy = 1; if ((b.wt -= dt) < 0) { if (away(b)) h.place(b); else if (h.out(b) === false) b.wt = 1; } } else { n++; if (!b.due) { if (away(b)) h.tuck(b); else if ((b.bye -= dt) < 0 && h.home(b) === false) b.bye = 1; } } } F.n = n; idle = !n && !busy;
    if ((tick -= dt) < 0) { tick = 1; if (o && n && luck > 0 && v.left < 9 && W.speed < .3 && h.all.some(b => !b.hid && Math.hypot(b.x - P.x, b.z - P.z) < h.near)) { v.hold(10); luck -= 10; } } });
  // a fright now and then is part of the day; being run at twice is a reason to go home
  F.scare = k => { F.f = (F.f || 0) * Math.exp(-(W.t - (F.ft || 0)) / 45) + k; F.ft = W.t; if (F.f > 2) { F.f = 0; v.leave(70, 170); } }; return F;
}
export const mixed = a => a.slice().sort(() => Math.random() - .5);
/* neat paw prints in the snow */
let stamp = null;
export function tracks(W) {
  if (stamp) return stamp; const n = LITE ? 110 : 320, c = document.createElement('canvas'); c.width = c.height = 32; const q = c.getContext('2d'), gr = q.createRadialGradient(16, 16, 0, 16, 16, 15); gr.addColorStop(0, 'rgba(38,50,82,.85)'); gr.addColorStop(.6, 'rgba(44,56,90,.7)'); gr.addColorStop(1, 'rgba(60,74,110,0)'); q.fillStyle = gr; q.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c), m = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), m, n), E = new THREE.Euler(), Q = new THREE.Quaternion(), X = new THREE.Matrix4(), S = V(), P = V(), gd = ground(W), N = V(); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.count = 0; im.renderOrder = 1; W.scene.add(im); let i = 0; W.looks.push(s => { im.visible = s === 'winter'; im.count = 0; i = 0; });
  return stamp = (x, y, z, yaw, w, l) => { if (W.season !== 'winter' || W.surface({ x, y, z }) !== 'snow') return; gd.nrm(P.set(x, y, z), N); E.set(Math.atan2(N.z, N.y), yaw, -Math.atan2(N.x, N.y), 'XZY'); X.compose(P.set(x, y + .012, z), Q.setFromEuler(E), S.set(w, 1, l)); im.setMatrixAt(i, X); im.instanceMatrix.needsUpdate = true; i = (i + 1) % n; im.count = Math.min(n, Math.max(im.count, i || n)); };
}
/* short turf: places the rabbits keep clipped, and where small things should not drown in the grass. [x, z, radius, height left] */
const mown = { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, 0, 1)) }; let nm = 0;
export function mow(x, z, r, k = .3) { if (!nm) patch(MAT.grassy, s => { s.uniforms.uMow = mown; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uMow[12];').replace('float wd = (.22', '{ float mw = 1.; for (int i = 0; i < 12; i++) mw = min(mw, mix(uMow[i].w, 1., smoothstep(uMow[i].z * .72, uMow[i].z + .01, distance(w, uMow[i].xy) + (cl - .5) * uMow[i].z * .25))); ht *= mw; } float wd = (.22'); }); mown.value[nm++]?.set(x, z, r, k); }
/* a hole in the ground with its apron of dug earth; walk in along yaw. s: size, mound: height of the spoil heap */
export function burrow(k, x, z, yaw, s = 1, mound = .30, c = 0x9a7a5a) {
  const y0 = terrain(x, z), cs = Math.cos(yaw), sn = Math.sin(yaw), ty = (a, b) => terrain(x + a * cs + b * sn, z - a * sn + b * cs) - y0;
  const field = (cx, cz, rx, rz, na, nr, f) => { const P = [], T = [], I = []; for (let j = 0; j <= nr; j++) for (let i = 0; i < na; i++) { const a = i / na * 2 * PI, r = j / nr, px = cx + Math.cos(a) * r * rx, pz = cz + Math.sin(a) * r * rz; P.push(px, ty(px, pz) + f(px, pz, r, a), pz); T.push(px, pz); if (j) { const b = (j - 1) * na, d = j * na, i1 = (i + 1) % na; I.push(b + i, b + i1, d + i, d + i, b + i1, d + i1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
  k.at(x, y0, z, yaw, () => { const nz = (a, b) => vn(a * 9 / s + x, b * 9 / s + z) - .45; if (mound) k.add(field(0, .40 * s, .66 * s, .60 * s, LITE ? 16 : 26, LITE ? 6 : 9, (a, b, r) => (mound * Math.pow(1 - r * r, 1.1) * (1 + nz(a, b) * .55) + .02 * (1 - r)) * sm(-.02, .17, b / s + Math.abs(a / s) * .55) - .02), 'dirt', { c }); k.add(field(0, -.20 * s, .34 * s, .40 * s, LITE ? 12 : 20, 4, (a, b, r, q) => .016 * (1 - r) + nz(a * 2, b * 2) * .012 * (1 - r) + .004 - r * r * .012), 'dirt', { c });
    k.at(0, (mound ? .105 : .016) * s + ty(0, .02 * s), .02 * s, 0, () => { k.add(new THREE.CircleGeometry(.140 * s, LITE ? 14 : 22), 'char', { ry: PI, c: 0x0c0806, s: [1.05, 1, 1] }); k.add(G.tor(.146 * s, .028 * s, LITE ? 14 : 22, 7), 'dirt', { s: [1.05, 1, .9], c }); }, 1, mound ? .36 : 1.35); });
}
