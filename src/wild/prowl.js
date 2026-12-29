// How the two night prowlers move: planted feet, jointed legs that reach for them, a spine that bends, and a tail that follows along.
import * as THREE from 'three';
import { U, LITE } from '../core.js';
import { cl, sm, terrain } from '../land.js';

export const PI = Math.PI, TAU = PI * 2, R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), wrap = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; }, ease = t => { t = cl(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, bump = (t, a, b) => t <= a || t >= b ? 0 : Math.sin((t - a) / (b - a) * PI), pick = a => a[Math.floor(Math.random() * a.length)], frac = v => v - Math.floor(v), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export { cl, sm };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), t0 = V(), t1 = V(), Mi = new THREE.Matrix4(), LEG = [['f', 'L', 1], ['f', 'R', -1], ['h', 'L', 1], ['h', 'R', -1]];
const near = (a, b) => b + Math.round(a - b); // the value of b, whole turns apart, nearest to a

/* body channels. y/z: hips up and forward; p: pitch at the hips (+ is nose down); m, c: bend at the loin and behind the shoulders; my, cy: the same sideways;
   n1, n2, h: neck and head pitch against the horizon, not the body; hx, hy: look left and up; tilt: head on one side; tp, tc: tail pitch and curl; ty, tyc: tail aside and its curl */
export const REST = { y: 0, z: 0, p: 0, r: 0, yw: 0, m: 0, c: 0, my: 0, cy: 0, mr: 0, n1: 0, n2: 0, h: 0, hx: 0, hy: 0, tilt: 0, jaw: 0, ear: 0, earL: 0, earR: 0, tp: 0, tc: 0, ty: 0, tyc: 0, slp: 0, puff: 0 };
const KEYS = Object.keys(REST);

export class Prowl {
  constructor(B, K) {
    const S = B.s.S, b = B.b, at = n => { const q = S.B[S.bi[n]]; return V(q.x, q.y, q.z); }; Object.assign(this, { B, K, b, c: { ...REST }, g: { ...REST }, k: 9, ph: R(), v: V(), last: null, on: 0, slope: 0, lagY: 0, lagP: 0, vy: 0, py: 0, pyaw: 0, t: R(99), ground: () => 0, onStep: null, bl: R(3), still: 0, nt: 0 });
    this.F = LEG.map(([f, n, s], i) => { const p = [0, 1, 2, 3].map(j => at(f + j + n)), d = [0, 1, 2].map(j => p[j + 1].clone().sub(p[j])); for (let j = 0; j < 4; j++) b[f + j + n].rotation.order = j < 3 ? 'ZYX' : 'XYZ'; return { i, front: i < 2, s, par: i < 2 ? b.chest : b.root, o: at(i < 2 ? 'chest' : 'root'), B: [0, 1, 2, 3].map(j => b[f + j + n]), fing: b[f + '4' + n], p, L: d.map(q => Math.hypot(q.y, q.z)), A: d.map(q => Math.atan2(-q.z, -q.y)), dx: p[3].x - p[0].x, home: V(p[3].x, 0, p[3].z), jy: p[3].y, P: V(), S0: V(), T: V(), O: V(), sw: 0, u: 0, u0: 0, dur: .2, lift: 0, a2: 0, pit: 0, w: 0, wk: 7, ov: null, oa: 0, op: 0, or: 0, grip: 0, gg: 0 }; });
    this.tail = []; for (let i = 0; b['t' + i]; i++) { b['t' + i].rotation.order = 'YXZ'; this.tail.push(b['t' + i]); } for (const n of ['n1', 'n2', 'head', 'root', 'chest', 'mid']) b[n].rotation.order = 'YXZ';
  }
  // set goals: anything not named goes back to rest
  pose(o = {}, k = 9) { for (const q of KEYS) this.g[q] = o[q] ?? REST[q]; this.k = k; return this; }
  // set and arrive at once: for moves driven by the clock
  set(o) { for (const q in o) this.g[q] = this.c[q] = o[q]; return this; }
  add(o) { for (const q in o) this.g[q] += o[q]; return this; }
  snap() { Object.assign(this.c, this.g); return this; }
  // hold a foot somewhere: m 'w' world, 'm' the animal's own frame, 'c' chest, 'r' hips, 'h' head (rest coordinates, metres before scale)
  hold(i, m, x, y, z, o = {}) { const f = this.F[i]; if (m === null) { f.ov = null; f.wk = o.k ?? 7; return; } f.ov = m; f.O.set(x, y, z); f.oa = o.a ?? f.A[2]; f.op = o.p ?? 0; f.or = o.roll ?? 0; f.wk = o.k ?? 9; f.gg = o.grip ?? 0; }
  free(k = 7) { for (const f of this.F) { f.ov = null; f.wk = k; f.gg = 0; } return this; }
  world(x, y, z, out = V()) { const B = this.B, s = B.sc, a = B.yaw, c = Math.cos(a), q = Math.sin(a); return out.set(B.x + (x * c + z * q) * s, B.y + y * s, B.z + (z * c - x * q) * s); }
  plant() { for (const f of this.F) { this.world(f.home.x, 0, f.home.z, f.P); f.P.y = this.ground(f.P.x, f.P.z, f.i); f.sw = 0; } this.last = null; return this; } // after a jump cut
  // where a bone-fixed point is right now
  spot(n, x, y, z, out = V()) { const S = this.B.s.S, q = S.B[S.bi[n]]; return out.set(x - q.x, y - q.y, z - q.z).applyMatrix4(this.b[n].matrixWorld); }
  update(dt) {
    const { B, K, b, c, g, F } = this, s = B.sc; this.t += dt; const t = this.t; if (dt <= 0) return;
    if (!this.last) { this.last = V(B.x, B.y, B.z); this.pyaw = B.yaw; this.v.set(0, 0, 0); }
    /* how fast are we really going? */
    t0.set((B.x - this.last.x) / dt, 0, (B.z - this.last.z) / dt); if (t0.lengthSq() > 400) { t0.set(0, 0, 0); this.plant(); this.last = V(B.x, B.y, B.z); } this.v.lerp(t0, 1 - Math.exp(-dt * 14)); const yr = wrap(B.yaw - this.pyaw) / dt; this.last.set(B.x, B.y, B.z); this.pyaw = B.yaw; const sp = this.v.length(), fw = this.v.x * Math.sin(B.yaw) + this.v.z * Math.cos(B.yaw); this.sp = sp; this.on = this.air ? 0 : this.on ? sp > .05 * s : sp > .10 * s;
    const G = K.gait(sp / s), T = G.S * s / Math.max(.05, sp); if (this.on) this.ph = frac(this.ph + dt / T); const ph = this.ph; this.G = G; this.mv = damp(this.mv ?? 0, this.on ? 1 : 0, 9, dt); const mv = this.mv;
    /* feet */
    let up = 0; for (const f of F) if (f.sw) up++;
    for (const f of F) { const nar = 1 - (G.narrow ?? 0) * mv, hx = f.home.x * nar, hz = f.home.z + (f.front ? G.fz ?? 0 : G.hz ?? 0) * mv; this.world(hx, 0, hz, t1); // home
      if (this.air) { f.P.copy(t1); f.sw = 0; f.lift = damp(f.lift, 0, 12, dt); f.a2 = damp(f.a2, 0, 9, dt); f.pit = damp(f.pit, .3, 9, dt); continue; }
      if (f.sw === 1 && !this.on) { f.sw = 2; f.S0.copy(f.P); f.S0.y = this.ground(f.P.x, f.P.z, f.i); f.l0 = f.lift; f.u = 0; f.dur = .17; } // stopping: finish the step on the spot
      if (f.sw === 2) { f.u = Math.min(1, f.u + dt / f.dur); f.T.copy(t1); f.T.x += this.v.x * f.dur; f.T.z += this.v.z * f.dur; f.T.y = this.ground(f.T.x, f.T.z, f.i); const e = ease(f.u), q = Math.sin(PI * f.u); f.P.lerpVectors(f.S0, f.T, e); f.lift = lerp(f.l0, 0, e) + q * (K.stepUp ?? .03); f.a2 = damp(f.a2, (f.front ? .5 : .3) * q, 20, dt); f.pit = damp(f.pit, .3 * q, 20, dt); if (f.u >= 1) { f.sw = 0; f.P.copy(f.T); f.lift = 0; this.onStep?.(f, 0); } }
      else if (this.on) { const p = frac(ph - G.c[f.i]), D = Math.min(G.D, 2 * K.reach / G.S); if (p >= D && !f.sw && p < .97) { f.sw = 1; f.u0 = (p - D) / (1 - D); f.S0.copy(f.P); f.a0 = f.a2; f.p0 = f.pit; } else if (p < D && f.sw) { f.sw = 0; f.P.copy(f.T); this.onStep?.(f, 1); }
        if (f.sw) { const u = cl(((p - D) / (1 - D) - f.u0) / Math.max(.05, 1 - f.u0)), k = ((1 - p) + D / 2) * T, a = yr * (1 - p) * T; t1.x -= B.x; t1.z -= B.z; const ca = Math.cos(a), sa = Math.sin(a); f.T.set(B.x + t1.x * ca + t1.z * sa + this.v.x * k, 0, B.z + t1.z * ca - t1.x * sa + this.v.z * k); f.T.y = this.ground(f.T.x, f.T.z, f.i); f.u = u; const e = ease(u), q = Math.sin(PI * Math.pow(u, .75)); f.P.lerpVectors(f.S0, f.T, e); f.lift = Math.sin(PI * Math.pow(u, .8)) * G.lift; f.a2 = lerp(f.a0, f.front ? -.18 : -.25, e) + q * (f.front ? G.fold ?? 1 : G.hfold ?? .55); f.pit = lerp(f.p0, -.12, e) + q * .5; }
        else { const q = p / D; f.lift = 0; f.a2 = damp(f.a2, f.front ? lerp(-.18, .45, q * q) : lerp(-.25, .38, q), 30, dt); f.pit = damp(f.pit, sm(.62, 1, q) * .75, 30, dt); } if (K.flat && !f.front) f.a2 = f.sw ? .25 * Math.sin(PI * f.u) : damp(f.a2, sm(.5, 1, p / D) * .55, 20, dt); }
      else { f.lift = damp(f.lift, 0, 18, dt); f.a2 = damp(f.a2, 0, 10, dt); f.pit = damp(f.pit, 0, 12, dt); f.P.y = this.ground(f.P.x, f.P.z, f.i); const e = Math.hypot(f.P.x - t1.x, f.P.z - t1.z), mate = F[f.i ^ 1], dia = F[3 - f.i]; if (f.ov) { if (f.w > .6) { f.P.copy(t1); f.P.y = this.ground(t1.x, t1.z, f.i); } } else if (e > (K.fidget ?? .035) * s && !mate.sw && (up === 0 || (up === 1 && dia.sw) || e > .16 * s)) { f.sw = 2; f.u = 0; f.l0 = 0; f.dur = e > .12 * s ? .16 : .22; f.S0.copy(f.P); up++; } } }
    /* the body rides on them */
    for (const q of KEYS) c[q] = damp(c[q], g[q], this.k, dt); const br = Math.sin(t * (K.br ?? 1.9)), A = TAU * ph;
    { const a = this.world(0, 0, F[0].home.z, t0), y1 = this.ground(a.x, a.z, 0), z = this.world(0, 0, F[2].home.z, t1), y2 = this.ground(z.x, z.z, 2); this.slope = damp(this.slope, this.air ? 0 : -Math.atan2(y1 - y2, (F[0].home.z - F[2].home.z) * s), 7, dt); }
    this.lagY = damp(this.lagY, cl(-yr * .16, -.6, .6), 5, dt); const vy = (B.y + c.y * s - this.py) / dt; this.py = B.y + c.y * s; this.lagP = damp(this.lagP, cl(-vy * .16, -.7, .7), 7, dt);
    const flex = Math.sin(A + (G.flp ?? 0)) * (G.flex ?? 0) * mv, gp = Math.sin(A + (G.pip ?? 0)) * (G.pit ?? 0) * mv, p = c.p + this.slope + gp - flex * .5, m = c.m + flex, ch = c.c + flex * .45, o = b.root.userData.p0;
    b.root.position.set(o.x + Math.sin(A) * (G.sway ?? 0) * mv, o.y + c.y + (G.y ?? 0) * mv + Math.sin((G.two ? 2 : 1) * A + (G.bop ?? 0)) * (G.bob ?? 0) * mv, o.z + c.z); b.root.rotation.set(p, c.yw + Math.sin(A + 1.2) * (G.yaw ?? 0) * mv, c.r + Math.sin(A + (G.rop ?? 0)) * (G.roll ?? 0) * mv);
    b.mid.rotation.set(m, c.my - Math.sin(A + 1.2) * (G.yaw ?? 0) * .9 * mv, c.mr); b.chest.rotation.set(ch, c.cy - Math.sin(A + 1.2) * (G.yaw ?? 0) * .9 * mv, c.mr * .8 - Math.sin(A + (G.rop ?? 0)) * (G.roll ?? 0) * .4 * mv); { const q = 1 + .011 * br * (1 + c.slp); b.chest.scale.setScalar(q); b.n1.scale.setScalar(1 / q); }
    // neck and head hold steady against the horizon
    const sum = p + m + ch, nod = Math.sin((G.two ? 2 : 1) * A + .5) * (G.nod ?? 0) * mv, id = 1 - mv, n1 = c.n1 + nod * .6 + .012 * Math.sin(t * .7) * id, n2 = c.n2 - nod * .3, hd = c.h - c.hy + Math.sin(t * .9 + 1) * .012 * id; b.n1.rotation.set(n1 - sum, c.hx * .28, 0); b.n2.rotation.set(n2 - n1, c.hx * .32, c.tilt * .25); b.head.rotation.set(hd - n2, c.hx * .40, c.tilt * .75); b.jaw.rotation.set(c.jaw, 0, 0);
    // ears flick on their own
    this.nt -= dt; if (this.nt < 0) { this.nt = R(1, 5); this.fe = pick([0, 1]); this.ft = .4; } this.ft = Math.max(0, (this.ft || 0) - dt); for (const [n, i, q] of [['L', 0, 1], ['R', 1, -1]]) { const e = c['ear' + n], f = this.fe === i ? Math.sin(this.ft * 40) * this.ft * .6 * (1 - c.slp) : 0; b['ear' + n].rotation.set(-c.ear * .75, q * (c.ear * .9 + e) + f, q * (-c.ear * .35 + f * .3)); }
    // tail
    const N = this.tail.length, sw = Math.sin(A) * (G.tail ?? .03) * mv; for (let i = 0; i < N; i++) { const l = i / (N - 1); this.tail[i].rotation.set((i ? c.tc : c.tp - (p - this.slope * .5) * (K.level ?? .8)) + this.lagP * (i ? .22 : .3) + Math.sin(t * 1.1 - i * .8) * .012, (i ? c.tyc : c.ty) + this.lagY * (i ? .32 : .5) + Math.sin(A - i * .9 + .5) * (G.tail ?? .03) * mv + Math.sin(t * .8 - i * .7) * .02 * id * (1 - c.slp), 0); }
    // eyes
    this.bl -= dt; if (this.bl < -.16) this.bl = R(1.8, 6); const z = Math.max(this.bl < 0 && !this.stare ? Math.sin(cl(-this.bl / .16) * PI) : 0, c.slp), lo = (B.o.lidUp ?? -.85) - (this.stare ? .25 : 0); for (const l of B.lids) l.rotation.x = lo + z * (.95 - lo);
    /* legs */
    B.root.position.set(B.x, B.y, B.z); B.root.rotation.set(0, B.yaw, 0); B.root.scale.setScalar(s); b.head.updateWorldMatrix(true, false); if (!this.lite) for (const n of ['chest', 'root']) b[n].updateWorldMatrix(true, false); this.legs(dt, sum, p);
  }
  legs(dt, sum, p) {
    const { B, F } = this, s = B.sc; let inv = null, par = null; for (const f of F) { f.w = damp(f.w, f.ov ? 1 : 0, f.wk, dt); if (!f.ov && f.w < .003) f.w = 0; const pp = f.front ? sum : p, pit = lerp(f.pit, f.op, f.w), raise = f.jy * Math.cos(pit) + Math.max(0, Math.sin(pit)) * .03; t0.copy(f.P); t0.y += (f.lift + raise) * s; let a2 = f.A[2] + f.a2;
      if (f.w) { const q = f.ov || f.lm; f.lm = q; q === 'w' ? t1.copy(f.O) : q === 'm' ? this.world(f.O.x, f.O.y, f.O.z, t1) : this.spot(q === 'c' ? 'chest' : q === 'h' ? 'head' : 'root', f.O.x, f.O.y, f.O.z, t1); t0.lerp(t1, ease(f.w)); a2 = lerp(a2, f.oa, f.w); }
      if (par !== f.par) { par = f.par; inv = Mi.copy(par.matrixWorld).invert(); } t0.applyMatrix4(inv); t0.x -= f.p[0].x - f.o.x; t0.y -= f.p[0].y - f.o.y; t0.z -= f.p[0].z - f.o.z; // target seen from the shoulder or hip
      const r = Math.hypot(t0.x, t0.y), dx = Math.min(Math.abs(f.dx), r * .9) * Math.sign(f.dx), y = (t0.y > 0 ? 1 : -1) * Math.sqrt(Math.max(1e-8, r * r - dx * dx)); let ab = Math.atan2(t0.y, t0.x) - Math.atan2(y, dx); ab = cl(wrap(ab), -1.1, 1.1); const [L0, L1, L2] = f.L, z = t0.z; let a = a2 - pp, wy, wz, D; // wrist or hock
      for (let k = 0; k < 4; k++) { wy = y + Math.cos(a) * L2; wz = z + Math.sin(a) * L2; D = Math.hypot(wy, wz); if (D < (L0 + L1) * .992) break; a += wrap(Math.atan2(-z, -y) - a) * .45; } D = cl(D, Math.abs(L0 - L1) + .004, (L0 + L1) * .996); const be = Math.atan2(-wz, -wy), A0 = Math.acos(cl((L0 * L0 + D * D - L1 * L1) / (2 * L0 * D), -1, 1)), A1 = Math.acos(cl((L1 * L1 + D * D - L0 * L0) / (2 * L1 * D), -1, 1)), k = f.front ? 1 : -1, u = be + k * A0, l = be - k * A1;
      const r0 = u - f.A[0], r1 = l - f.A[1] - r0, r2 = a - f.A[2] - r0 - r1; f.B[0].rotation.set(r0, 0, ab); f.B[1].rotation.set(r1, 0, 0); f.B[2].rotation.set(r2, 0, 0); f.B[3].rotation.set(pit - pp - (r0 + r1 + r2), 0, lerp(-ab * .8, f.or * -f.s, f.w)); if (f.fing) { f.grip = damp(f.grip, f.gg, 12, dt); f.fing.rotation.x = f.grip; } }
  }
}

// leave the bare hands, feet and noses out of the fur shells: that is a third of the work
export function trimFuzz(b) { const g = b.fz?.geometry; if (!g || g.userData.trim) return; g.userData.trim = 1; const f = g.attributes.flow.array, I = g.index.array, o = []; for (let i = 0; i < I.length; i += 3) if (Math.max(f[I[i] * 4 + 3], f[I[i + 1] * 4 + 3], f[I[i + 2] * 4 + 3]) > .15) o.push(I[i], I[i + 1], I[i + 2]); g.setIndex(o); }

/* ---- could anyone see an animal standing there? Nobody comes or goes in plain sight ---- */
const look = V(); export function unseen(W, x, y, z, far) { const c = W.cam.position, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), H = W.house, y1 = y + .55; if (d > far * (W.sit?.fov ? 1.6 : 1)) return true; W.cam.getWorldDirection(look); if (d > 4 && (dx * look.x + dz * look.z) / d < .12 * Math.hypot(look.x, look.z)) return true; // too far, or behind you. A tree trunk is no good: half the animal sticks out
  const n = Math.min(60, Math.ceil(d / .7)); for (let i = 1; i < n; i++) { const t = i / n, X = c.x + dx * t, Z = c.z + dz * t, Y = c.y + (y1 - c.y) * t; if (terrain(X, Z) > Y + .06) return true; if (!W.inside) { if (Math.abs(X) < 6.8 && Math.abs(Z) < 14.8 && Y < 5) return true; const q = H.loc(X, Z); if (Y < H.y0 + 3.6 && ((Math.abs(q.x) < 6.3 && Math.abs(q.z) < 4.3) || (q.x > 6 && q.x < 11.1 && q.z > -3.8 && q.z < 1.8))) return true; } } return false; }

/* ---- eyes that catch the light ---- */
export function eyeshine(W, n = 12) {
  const P = new Float32Array(n * 3), C = new Float32Array(n * 4), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('k', new THREE.BufferAttribute(C, 4).setUsage(THREE.DynamicDrawUsage)); g.boundingSphere = new THREE.Sphere(V(), 1e4);
  const px = { value: 700 }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px }, vertexShader: 'attribute vec4 k; uniform float px; varying vec4 v; void main(){ vec4 m = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp(k.w * px * projectionMatrix[1][1] / max(.3, -m.z), 2.2, 40.); v = k; if (k.r + k.g + k.b < .004) gl_Position = vec4(2., 2., 2., 1.); }', fragmentShader: 'varying vec4 v; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float r = dot(p, p); if (r > 1.) discard; float a = smoothstep(1., .0, r); gl_FragColor = vec4(v.rgb * (a * a * .55 + smoothstep(.30, .12, r)), 1.); }' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 9; W.scene.add(pts); const o = V(), f = V(), c = V(); let i = 0;
  return { // call begin, then one add for each animal, then end; off when nobody is home
    off() { if (pts.visible) pts.visible = false; },
    begin() { i = 0; px.value = (W.pxh || 800) / 2; }, add(b, k, col) { if (k < .01 || !b.vis) return; for (const l of b.lids) { if (i >= n) return; const h = l.parent; h.updateWorldMatrix(true, false); o.setFromMatrixPosition(h.matrixWorld); f.set(0, 0, 1).transformDirection(h.matrixWorld); c.copy(W.cam.position).sub(o); const d = c.length(); c.divideScalar(d); const a = sm(.25, .80, f.dot(c)) * k * sm(.95, .55, l.rotation.x) , r = b.s.eyes.r * b.sc; o.addScaledVector(c, r * 1.5); P[i * 3] = o.x; P[i * 3 + 1] = o.y; P[i * 3 + 2] = o.z; const far = Math.min(1, 14 / Math.max(d, 1)); for (let j = 0; j < 3; j++) C[i * 4 + j] = col[j] * a * (.35 + .65 * far); C[i * 4 + 3] = r * 1.25; i++; } },
    end() { for (let j = i; j < n; j++) C[j * 4] = C[j * 4 + 1] = C[j * 4 + 2] = 0; pts.visible = i > 0; if (i) { g.attributes.position.needsUpdate = true; g.attributes.k.needsUpdate = true; } } };
}

/* ---- stand still and look closer: the view narrows onto something far away until you move ---- */
export function peek(W, at, sec = 9, fov = 22) {
  const P = W.p, k = W.peeking ??= {}; Object.assign(k, { at, t: 0, sec, fov, x: P.x, z: P.z, yaw: P.yaw }); if (k.up) return; k.up = 1; k.e = 0; const q = V();
  const cam = W.cam; let base = cam.fov; k.fn = (t, dt) => { if (!k.at && k.e <= 0) return; base = W.fov0; k.t += dt; const quit = W.sit || W.freeCam || W.ride || !k.at || k.t > k.sec || Math.hypot(P.x - k.x, P.z - k.z) > .35 || Math.abs(wrap(P.yaw - k.yaw)) > .003; if (quit) k.at = null; k.e = cl(k.e + (k.at ? dt / 1.1 : -dt / .7)); const e = ease(k.e); if (W.sit || W.freeCam) { k.e = 0; k.at = null; cam.fov = base; cam.updateProjectionMatrix(); return; }
    if (k.at) q.copy(k.at()); k.q = q; const dx = q.x - cam.position.x, dy = q.y - cam.position.y, dz = q.z - cam.position.z, a = Math.atan2(-dx, -dz), pt = Math.atan2(dy, Math.hypot(dx, dz)); if (k.at) P.yaw += wrap(a - P.yaw) * Math.min(1, dt * 3.5); k.yaw = P.yaw; cam.rotation.x = lerp(cam.rotation.x, pt + k.fov * .0030, e); cam.rotation.y = P.yaw + wrap(a - P.yaw) * e; cam.fov = lerp(base, Math.min(base, k.fov), e); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (k.e <= 0) { cam.fov = base; cam.updateProjectionMatrix(); } }; W.updates.push(k.fn); W.looks.push(() => { if (k.at || k.e > 0) { k.at = null; k.e = 0; cam.fov = W.fov0; cam.updateProjectionMatrix(); } });
}
