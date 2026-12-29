// A bear's joints. Poses say where the trunk leans and where each paw goes; two-bone IK does the legs, and paws on the ground stay
// planted in the world while the body rolls over them. Numbers are for the grown sow standing at rest; cubs scale them.
import * as THREE from 'three';
import { V } from '../kit.js';
import { cl, sm } from '../land.js';
const Qn = () => new THREE.Quaternion(), PI = Math.PI, ez = t => t * t * (3 - 2 * t), wrap = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }, R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const E = new THREE.Euler(), M4 = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), T0 = V(), T1 = V(), T2 = V(), T3 = V(), T4 = V(), qa = Qn(), qb = Qn(), qc = Qn(), qd = Qn(), UP = V(0, 1, 0), AX = V(1, 0, 0), eul = (q, x, y, z) => q.setFromEuler(E.set(x, y, z, 'YXZ'));

/* ---- poses ----
   trunk: [px py pz  rx ry rz | loin x y z | chest x y z | neck x y z | nape x y | head x y z | jaw ears]
   paw: [x y z  pitch yaw roll  bend-towards x y z  held]   held 0: sole on the ground, 1: carried with the trunk, pitch is then the wrist */
const TN = 22, LN = 10, base = { t: new Array(TN).fill(0), f: [.132, 0, .30, 0, -.20, 0, .12, 0, -1, 0], h: [.142, 0, -.385, 0, .10, 0, .22, 0, 1, 0] }, POSES = {};
const G = { p: 0, r: 3, l: 6, c: 9, n: 12, m: 15, h: 17, j: 20, e: 21 };
export const pose = (name, o) => { const t = base.t.slice(); for (const k in G) if (o[k] !== undefined) (Array.isArray(o[k]) ? o[k] : [o[k]]).forEach((v, i) => { t[G[k] + i] = v; }); const side = (a, s) => a.map((v, i) => s < 0 && (i === 0 || i === 4 || i === 5 || i === 6) ? -v : v), F = o.f || base.f, H = o.h_ || base.h; POSES[name] = { t, L: [side(F, 1), o.fr || side(o.f2 || F, -1), side(H, 1), o.hr || side(o.h2 || H, -1)], ...o.x }; };
pose('stand', {});
pose('low', { x: { walks: 1 }, n: [.20, 0, 0], m: [.12, 0], h: [.05, 0, 0] });
pose('graze', { x: { walks: 1 }, p: [0, -.02, .02], r: [.07, 0, 0], l: [.03, 0, 0], c: [.17, 0, 0], n: [.68, 0, 0], m: [.40, 0], h: [.02, 0, 0], f: [.145, 0, .34, 0, -.22, 0, .25, 0, -1, 0] });
pose('alert', { x: { walks: 1 }, r: [-.03, 0, 0], c: [-.06, 0, 0], n: [-.34, 0, 0], m: [-.10, 0], h: [.34, 0, 0], e: -.6 });
// on the haunches, hind legs out in front like a teddy bear, forepaws in the lap
pose('sit', { p: [0, -.375, -.04], r: [-1.02, 0, 0], l: [.22, 0, 0], c: [.24, 0, 0], n: [.26, 0, 0], m: [.12, 0], h: [.14, 0, 0], h_: [.27, .045, .09, -.95, .45, 0, .75, 1, .3, 0], f: [.115, .215, .235, .75, 0, 0, .9, .3, -1, 1] });
// sitting like a dog, forelegs straight
pose('perch', { p: [0, -.355, -.03], r: [-.86, 0, 0], l: [.14, 0, 0], c: [.16, 0, 0], n: [.20, 0, 0], m: [.08, 0], h: [.22, 0, 0], h_: [.225, 0, -.17, 0, .45, 0, .9, 1, .8, 0], f: [.110, 0, .175, 0, -.15, 0, .2, 0, -1, 0] });
// tall on the hind legs, wrists loose
pose('rear', { p: [0, .085, .015], r: [-1.36, 0, 0], l: [-.02, 0, 0], c: [.16, 0, 0], n: [.40, 0, 0], m: [.34, 0], h: [.34, 0, 0], h_: [.150, 0, -.36, 0, .22, 0, .25, 0, 1, 0], f: [.135, .325, .075, .85, 0, 0, .7, .3, -1, 1], e: -.6 });
pose('half', { p: [0, .02, 0], r: [-.70, 0, 0], l: [-.02, 0, 0], c: [.05, 0, 0], n: [.15, 0, 0], m: [.12, 0], h: [.30, 0, 0], h_: [.150, 0, -.37, 0, .15, 0, .25, 0, 1, 0], f: [.130, .30, .20, 1, 0, 0, .6, .2, -1, 1], e: -.5 });
// on the belly, chin up; then chin down on the paws
pose('lie', { p: [0, -.405, 0], r: [-.02, 0, 0], c: [-.05, 0, 0], n: [-.12, 0, 0], m: [-.05, 0], h: [.12, 0, 0], h_: [.235, 0, -.36, 0, .35, 0, .8, .06, 1, 0], f: [.165, 0, .56, 0, -.25, 0, .5, .15, -1, 0] });
pose('rest', { p: [0, -.412, 0], r: [.02, 0, .06], c: [.02, 0, 0], n: [.32, .10, 0], m: [.22, .08], h: [-.36, .06, .10], h_: [.245, 0, -.36, 0, .4, 0, .8, .06, 1, 0], f: [.150, 0, .58, 0, -.45, 0, .7, .15, -1, 0], e: .25 });
pose('doze', { p: [0, -.412, 0], r: [.02, 0, .05], c: [.02, 0, 0], n: [.20, 0, 0], m: [.12, 0], h: [-.12, .05, .30], h_: [.245, 0, -.36, 0, .4, 0, .8, .06, 1, 0], f: [.150, 0, .56, 0, -.45, 0, .7, .15, -1, 0], e: .2 });
// flat out on one side, legs anyhow
pose('side', { p: [0, -.405, 0], r: [0, 0, 1.42], l: [.06, .10, 0], c: [.05, .12, -.05], n: [.12, .10, 0], m: [.10, .05], h: [.05, 0, -.10], h_: [.10, .20, -.30, .5, 0, 0, .1, -.2, 1, 1], h2: [.10, .17, -.22, .5, 0, 0, .1, -.2, 1, 1], f: [.08, .24, .42, .5, 0, 0, 0, .1, -1, 1], f2: [.10, .22, .52, .4, 0, 0, 0, .1, -1, 1], e: .3 });
// curled up nose to tail
pose('curl', { p: [0, -.40, 0], r: [0, 0, 1.12], l: [.40, 0, 0], c: [.46, 0, 0], n: [.50, 0, 0], m: [.36, .05], h: [.22, .10, -.25], h_: [.12, .27, -.02, .5, 0, 0, .1, -.3, 1, 1], h2: [.12, .24, .06, .5, 0, 0, .1, -.3, 1, 1], f: [.09, .22, .22, .9, 0, 0, 0, .1, -1, 1], f2: [.09, .18, .30, .9, 0, 0, 0, .1, -1, 1], e: .35 });
// flat on the back, all four paws in the air
pose('supine', { p: [0, -.40, 0], r: [0, 0, PI], l: [.10, 0, 0], c: [.12, 0, 0], n: [.22, 0, 0], m: [.18, 0], h: [.10, 0, 0], h_: [.19, .28, -.20, .55, 0, 0, .8, -.1, 1, 1], f: [.150, .26, .44, .9, 0, 0, .8, 0, -.8, 1] });
// hugging a trunk: the ground is the bark, y points out from it
pose('cling', { p: [0, -.385, 0], r: [0, 0, 0], c: [.02, 0, 0], n: [-.12, 0, 0], m: [-.05, 0], h: [.24, 0, 0], f: [.205, -.10, .50, -.15, -.35, -.85, 1, .55, -.55, 0], h_: [.215, -.10, -.27, -.1, .25, -.80, 1, .8, .25, 0] });
// draped along a limb with the legs hanging down either side
pose('drape', { p: [0, -.375, 0], r: [0, 0, 0], n: [.18, 0, 0], m: [.10, 0], h: [-.05, 0, 0], f: [.165, .185, .33, .75, 0, 0, .8, .3, -1, 1], h_: [.185, .165, -.30, .55, 0, 0, .9, .3, 1, 1], e: .15 });
pose('straddle', { p: [0, -.355, -.02], r: [-.88, 0, 0], l: [.18, 0, 0], c: [.18, 0, 0], n: [.18, 0, 0], m: [.08, 0], h: [.20, 0, 0], h_: [.185, .115, .00, .35, 0, 0, 1, .3, .35, 1], f: [.085, 0, .20, 0, -.1, -.35, .35, 0, -1, 0] });
// two paws up against a friend; arms round her neck; a berry cane pulled down to the mouth; forepaws up on a log
pose('spar', { p: [0, .06, .03], r: [-1.16, 0, 0], l: [.02, 0, 0], c: [.12, 0, 0], n: [.26, 0, 0], m: [.20, 0], h: [.26, 0, 0], h_: [.165, 0, -.36, 0, .22, 0, .35, 0, 1, 0], f: [.115, .175, .36, .5, 0, 0, .9, .1, -1, 1], e: .3 });
pose('tug', { p: [0, .02, 0], r: [-.62, 0, 0], c: [.05, 0, 0], n: [.10, 0, 0], m: [.10, 0], h: [.22, 0, 0], h_: [.150, 0, -.37, 0, .15, 0, .25, 0, 1, 0], f: [.115, .30, .44, .5, 0, 0, .7, .2, -1, 1], e: .2 });
pose('feed', { p: [0, -.375, -.04], r: [-1.02, 0, 0], l: [.22, 0, 0], c: [.24, 0, 0], n: [.32, 0, 0], m: [.18, 0], h: [.22, 0, 0], h_: [.27, .045, .09, -.95, .45, 0, .75, 1, .3, 0], f: [.055, .245, .47, .95, 0, 0, .9, .1, -1, 1] });
pose('browse', { x: { walks: 1 }, p: [0, .0, .02], r: [-.05, 0, 0], c: [-.02, 0, 0], n: [-.12, 0, 0], m: [-.05, 0], h: [.05, 0, 0] });
pose('roll', { p: [0, -.03, .03], r: [.05, 0, 0], c: [.10, 0, 0], n: [.42, 0, 0], m: [.28, 0], h: [.10, 0, 0], f: [.13, .33, .60, .35, -.1, 0, .5, .1, -1, 0] });
pose('maul', { p: [0, -.05, .02], r: [.10, 0, 0], c: [.14, 0, 0], n: [.50, 0, 0], m: [.30, 0], h: [.05, 0, 0], f: [.115, .22, .40, .3, -.1, 0, .5, .1, -1, 0] });
export { POSES };

const REST = 1, OFF = [[0, 0], [.5, .14], [.78, .56], [.28, .68]]; // paw order: fore L R, hind L R; walk and gallop timing
export class Rig {
  constructor(B, K) {
    this.B = B; this.K = K; const S = B.s.S, at = n => { const b = S.B[S.bi[n]]; return V(b.x, b.y, b.z); }; this.P0 = {}; for (const n of ['root', 'loin', 'chest', 'n1', 'n2', 'head', 'earL', 'earR']) this.P0[n] = at(n);
    this.T = new Float32Array(TN); this.L = [0, 1, 2, 3].map(() => new Float32Array(LN)); this.A = { t: new Float32Array(TN) }; this.a = POSES.stand; this.b = POSES.stand; this.k = 1; this.dur = 1; this.name = 'stand'; this.t = 0; this.fromW = [0, 1, 2, 3].map(() => ({ w: V(), p: V(), q: Qn() }));
    this.legs = ['f', 'f', 'h', 'h'].map((c, i) => { const n = i % 2 ? 'R' : 'L', j = [0, 1, 2, 3].map(q => at(c + q + n)), u = j[1].clone().sub(j[0]), l = j[2].clone().sub(j[1]), N = u.clone().cross(l).normalize(), rb = v => { const x = v.clone().normalize(), z = x.clone().cross(N); return new THREE.Quaternion().setFromRotationMatrix(M4.makeBasis(x, N, z)).invert(); }; const hind = c === 'h', c0 = V(j[2].x, 0, (hind ? -.385 : .30) * K[2]);
      return { s: n === 'L' ? 1 : -1, hind, par: hind ? 'root' : 'chest', b: [0, 1, 2, 3].map(q => B.b[c + q + n]), j, a: u.length(), l: l.length(), ru: rb(u), rl: rb(l), an: j[2].clone().sub(c0), heel: V(0, 0, (hind ? -.085 : -.045) * K[2]), ball: V(0, 0, (hind ? .05 : .035) * K[2]), wrist: V(), pq: Qn(), pole: V(), plant: V(), from: V(), to: V(), gq: Qn(), sw: 0, st: 1, yaw: 0, lift: 0, dropT: 0 }; });
    this.pos = { root: V(), loin: V(), chest: V(), n1: V(), n2: V(), head: V() }; this.q = { root: Qn(), loin: Qn(), chest: Qn(), n1: Qn(), n2: Qn(), head: Qn() }; this.ph = Math.random(); this.mv = 0; this.ly = this.lp = 0; this.lw = 0; this.look = null; this.gz = V(0, -.16, .987); this.ground = null; this.free = 0; this.br = B.o.kind === 'bear' ? .26 : .42; this.brA = 1; this.ear = [0, 0]; this.fresh = 1; this.over = null; this.blend = 1; this.slope = 0; this.sd = R(9); this.pull = null;
  }
  is(n) { return this.name === n; }
  // ease into a pose over d seconds
  to(name, d = .6, again) { if (name === this.name && !again) return this; this.over = null; this.snap(); this.name = name; this.b = POSES[name]; this.k = 0; this.dur = d; this.t = 0; return this; }
  set(name) { this.to(name, .001); this.k = 1; this.fresh = 1; return this; }
  // remember where everything is now, so any pose can flow into any other, half way through or not
  snap() { this.A.t.set(this.T); this.legs.forEach((l, i) => { const f = this.fromW[i]; f.p.copy(l.wrist); f.q.copy(l.pq); f.w.copy(l.pole); }); this.started = 1; }
  world(v, o) { return o.copy(v).multiplyScalar(this.B.sc).applyQuaternion(this.B.root.quaternion).add(this.B.root.position); }
  local(v, o) { return o.copy(v).sub(this.B.root.position).applyQuaternion(qd.copy(this.B.root.quaternion).invert()).divideScalar(this.B.sc); }
  gy(x, z) { return this.ground && !this.free ? this.ground(x, z) : this.B.y; }

  step(dt) {
    const B = this.B, K = this.K, b = B.b, T = this.T, sc = B.sc; this.t += dt; this.k = Math.min(1, this.k + dt / this.dur); const k = ez(this.k), pb = this.b; for (let i = 0; i < TN; i++) T[i] = this.A.t[i] + (pb.t[i] - this.A.t[i]) * k; for (let i = 0; i < 4; i++) for (let j = 0; j < LN; j++) this.L[i][j] = pb.L[i][j];
    if (this.over) this.over(this, this.t, dt, k);
    /* gait clock */
    const sp = this.free ? 0 : B.sp, run = this.run ?? 0; this.rn = (this.rn ?? 0) + (run - (this.rn ?? 0)) * Math.min(1, dt * 6); const rn = this.rn, kz = K[2] * sc, cub = B.s.cub; const D = kz * ((cub ? .62 : .60) + (cub ? .55 : .42) * Math.min(1.6, sp / (cub ? 1 : 1))) * (1 + rn * (cub ? .55 : .35)), mvT = sp > .05 ? 1 : 0; this.mv += (mvT - this.mv) * Math.min(1, dt * 7); const mv = this.mv * (this.blendWalk ?? 1), dph = sp * dt / D; this.ph = (this.ph + dph) % 1; const ph = this.ph * 2 * PI, beta = .66 + (.36 - .66) * rn, A = mv;
    if (A > .001) { const w = (1 - rn) * A, g = rn * A, s = Math.sin(ph), c = Math.cos(ph);
      // the walk: hips and shoulders roll against each other, the head swings low, weight goes over each planted side
      T[0] += s * .016 * w; T[1] += (Math.cos(ph * 2 + .8) * .010 - .012) * w; T[5] += s * .040 * w; T[4] += c * .055 * w; T[7] -= c * .05 * w; T[10] -= c * .06 * w; T[11] -= s * .055 * w; T[13] += (c * .05 + s * .04) * w; T[14] -= s * .03 * w; T[12] += (.10 + Math.sin(ph * 2) * .025) * w; T[17] += Math.sin(ph * 2 + .7) * .02 * w; T[19] += s * .03 * w;
      // the gallop: a rocking horse with its back folding and stretching
      const gp = ph - .9; T[1] += (Math.sin(gp) * .055 + .01) * g; T[3] += Math.cos(gp) * .20 * g; T[6] -= Math.sin(gp + .5) * .20 * g; T[9] -= Math.sin(gp + .3) * .18 * g; T[12] += (.05 - Math.cos(gp) * .14) * g; T[17] -= Math.cos(gp) * .08 * g; T[21] += .5 * g; }
    if (this.ground && !this.free) { const L = .36 * kz, f = B.yaw, sx = Math.sin(f) * L, cz = Math.cos(f) * L, hf = this.ground(B.x + sx, B.z + cz), hb = this.ground(B.x - sx, B.z - cz); this.slope += (Math.atan2(hf - hb, 2 * L) - this.slope) * Math.min(1, dt * 6 + this.fresh); T[3] -= this.slope * .85; this.hgt = ((hf + hb) / 2 - B.y) / sc; T[1] += this.hgt / K[1]; }
    /* breath */
    this.bt = (this.bt ?? R(9)) + dt * this.br * (1 + rn * 5 + A * .8); const bs = Math.sin(this.bt * 2 * PI), ba = .011 * this.brA * (1 + rn); b.loin.scale.set(1 + bs * ba, 1 + bs * ba * 1.3, 1); b.chest.scale.set(1 + bs * ba * .2, 1 + bs * ba * .2, 1); b.n1.scale.setScalar(1 - bs * ba);
    /* trunk */
    const P0 = this.P0, p = this.pos, q = this.q; p.root.set(P0.root.x + T[0] * K[0], P0.root.y + T[1] * K[1], P0.root.z + T[2] * K[2]); eul(q.root, T[3], T[4], T[5]); eul(qa, T[6], T[7], T[8]); q.loin.multiplyQuaternions(q.root, qa); b.loin.quaternion.copy(qa); eul(qa, T[9], T[10], T[11]); q.chest.multiplyQuaternions(q.loin, qa); b.chest.quaternion.copy(qa);
    b.root.position.copy(p.root); b.root.quaternion.copy(q.root); p.loin.copy(P0.loin).sub(P0.root).applyQuaternion(q.root).add(p.root); p.chest.copy(P0.chest).sub(P0.loin).applyQuaternion(q.loin).add(p.loin);
    /* neck and gaze */
    eul(qa, T[12], T[13], T[14]); q.n1.multiplyQuaternions(q.chest, qa); eul(qa, T[15], T[16], 0); q.n2.multiplyQuaternions(q.n1, qa); eul(qa, T[17], T[18], T[19]); q.head.multiplyQuaternions(q.n2, qa); p.n1.copy(P0.n1).sub(P0.chest).applyQuaternion(q.chest).add(p.chest);
    let wy = 0, wp = 0; T0.copy(this.gz).applyQuaternion(q.head); const yP = Math.atan2(T0.x, T0.z), pP = Math.asin(cl(T0.y, -1, 1)); if (this.look) { this.local(this.look, T1); T1.sub(p.head); const yt = Math.atan2(T1.x, T1.z), pt = Math.atan2(T1.y, Math.hypot(T1.x, T1.z)); let dy = wrap(yt - yP); const mx = this.lmax ?? 1.5; if (Math.abs(dy) > 2.6) dy = 0; wy = cl(dy, -mx, mx) * (this.lkw ?? 1); wp = cl(pt - pP, -.95, .8) * (this.lkw ?? 1); } const lr = Math.min(1, dt * (this.lr ?? 4) + this.fresh); this.ly += (wy - this.ly) * lr; this.lp += (wp - this.lp) * lr;
    const turn = (f, Q) => { eul(qa, 0, yP + this.ly * f, 0); qb.setFromAxisAngle(AX, -this.lp * f); qa.multiply(qb); qb.setFromAxisAngle(UP, -yP); qa.multiply(qb); Q.premultiply(qa); }; if (Math.abs(this.ly) + Math.abs(this.lp) > .001) { turn(.32, q.n1); turn(.66, q.n2); turn(1, q.head); } const loc = (n, Q, Pq) => b[n].quaternion.copy(qa.copy(Pq).invert().multiply(Q)); loc('n1', q.n1, q.chest); loc('n2', q.n2, q.n1); loc('head', q.head, q.n2); p.n2.copy(P0.n2).sub(P0.n1).applyQuaternion(q.n1).add(p.n1); p.head.copy(P0.head).sub(P0.n2).applyQuaternion(q.n2).add(p.n2); b.jaw.rotation.set(T[20], 0, 0);
    /* ears, tail */
    this.et = (this.et ?? R(4)) - dt; if (this.et < 0) { this.et = R(1, 5); this.es = R() < .5 ? 0 : 1; this.ef = .45; } this.ef = Math.max(0, (this.ef ?? 0) - dt * 1.5); for (let i = 0; i < 2; i++) { const s = i ? -1 : 1, f = this.es === i ? Math.sin(this.ef * 13) * this.ef : 0, e = T[21] + (this.pull?.[0] === i ? this.pull[1] * 1.4 : 0); b[i ? 'earR' : 'earL'].rotation.set(-e * .45 + f * .3, s * (-.10 + e * .5 + f), s * (-e * .35)); } b.t0.rotation.set(-.1 + Math.sin(this.t * 1.7) * .05, Math.sin(this.t * 2.3) * .12, 0);
    if (B.sleepy > .5) for (const l of B.lids) l.rotation.x = Math.max(l.rotation.x, .9 + (B.sleepy - .5) * 1.1); // properly shut
    /* paws */
    this.feet(dt, sp, D, beta, rn, k); for (const l of this.legs) this.limb(l); this.fresh = 0;
  }
  feet(dt, sp, D, beta, rn, k) {
    const B = this.B, K = this.K, sc = B.sc, p = this.pos, q = this.q, held = this.k < 1, vz = sp / sc;
    for (let i = 0; i < 4; i++) { const l = this.legs[i], a = this.L[i], P = l.hind ? 'root' : 'chest';
      if (a[9] < .5) { // on the ground
        T0.set(a[0] * K[0] * (1 - this.mv * (l.hind ? .10 : .22)), 0, a[2] * K[2]); let pit = a[3], yaw = a[4], up = a[1] * K[1], roll = a[5]; const walking = !this.free && (this.b === POSES.stand || this.b.walks) && a[1] < .001, ph = (this.ph + OFF[i][0] * (1 - rn) + OFF[i][1] * rn) % 1;
        if (walking) { const sw = ph >= beta; this.world(T0, T1); T1.y = 0; if (this.fresh) { l.plant.copy(T1); l.st = 1; l.sw = 0; }
          if (sp > .05) { l.idle = 0; if (sw && l.st) { l.st = 0; l.from.copy(l.plant); l.sw = 0; } if (!sw && !l.st) { l.st = 1; l.plant.copy(l.to); l.dropT = .12; }
            if (!l.st) { const s = Math.max(l.sw, (ph - beta) / (1 - beta)); l.sw = s; const ahead = (this.dir ?? 1) * ((1 - s) * (1 - beta) * D + beta * D * .5); l.to.set(T1.x + Math.sin(B.yaw) * ahead, 0, T1.z + Math.cos(B.yaw) * ahead); } }
          else { if (!l.st) { l.sw += dt / .30; l.to.copy(T1); if (l.sw >= 1) { l.st = 1; l.plant.copy(T1); } } else { const off = Math.hypot(l.plant.x - T1.x, l.plant.z - T1.z); l.idle = off > .035 * K[2] * sc ? (l.idle || 0) + dt : 0; const o = this.legs, partner = [3, 2, 1, 0][i]; if (l.idle > .12 && o.every((m, j) => m.st || j === partner)) { l.st = 0; l.sw = 0; l.from.copy(l.plant); l.to.copy(T1); } } }
          let hx = l.plant.x, hz = l.plant.z; if (!l.st) { const s = cl(l.sw), e = ez(s), out = Math.sin(s * PI); hx = l.from.x + (l.to.x - l.from.x) * e; hz = l.from.z + (l.to.z - l.from.z) * e; const amp = K[1] * (l.hind ? .062 : .085) * (1 + rn * .7) * (sp > .05 ? 1 : .45), lat = out * .035 * l.s * K[0] * (1 - rn); hx += Math.cos(B.yaw) * lat * sc; hz -= Math.sin(B.yaw) * lat * sc; up += amp * Math.pow(out, .8) * (1 + .3 * (1 - s)); pit += (l.hind ? .75 : 1.25) * Math.sin(Math.min(1, s * 1.35) * PI) * (1 - s * .5) * (sp > .05 ? 1 : .5) - .18 * sm(.6, .95, s) * (l.hind ? 1 : .3); } else if (sp > .05) { const s = ph / beta; pit += (l.hind ? .62 : .34) * sm(.72, 1, s); }
          l.stance = l.st && sp > .05 ? Math.sin(cl(ph / beta) * PI) : l.st ? .3 : -.3; T0.set(hx, 0, hz); const gy = this.gy(hx, hz); T0.y = gy; this.local(T0, T0); T0.y += up; }
        else { l.stance = 0; l.st = 1; if (!this.free) { this.world(T0, T1); l.plant.set(T1.x, 0, T1.z); T0.y = (this.gy(T1.x, T1.z) - B.y) / sc; } T0.y += up; }
        // roll over the toes or the heel, whichever is down
        eul(qa, 0, yaw, 0); eul(qb, pit, 0, roll); if (roll) { qb.setFromAxisAngle(T4.set(0, 0, 1), roll); qc.setFromAxisAngle(AX, pit); qb.multiply(qc); } const pv = pit > 0 ? l.ball : l.heel; T2.copy(l.an).sub(pv).applyQuaternion(qb).add(pv).applyQuaternion(qa); l.w1 = 0; T3.copy(T0).add(T2); l.gq.multiplyQuaternions(qa, qb); T4.set(a[6], a[7], a[8]); l.relax = 0; l.toe = pit > 0 ? -pit * .75 : 0; }
      else { // carried
        l.stance = 0; l.st = 1; T3.set(a[0] * K[0], a[1] * K[1], a[2] * K[2]).sub(this.P0[P]).applyQuaternion(q[P]).add(p[P]); T4.set(a[6], a[7], a[8]).applyQuaternion(q[P]); l.relax = a[3]; l.w1 = 1; l.toe = .15; this.world(T3, T1); l.plant.set(T1.x, 0, T1.z); }
      if (held && this.started) { const f = this.fromW[i], dist = f.p.distanceTo(T3); T3.lerpVectors(f.p, T3, k); if (!this.free) T3.y += Math.sin(k * PI) * Math.min(.05, dist * .25) * (l.w1 ? .3 : 1); T4.lerpVectors(f.w, T4, k); }
      l.wrist.copy(T3); l.pole.copy(T4); l.mix = held && this.started ? k : 1; l.fi = i; }
  }
  limb(l) {
    const p = this.pos, q = this.q, P = l.par, Qp = q[P], b = l.b; // shoulder blades slide as the weight comes on
    T0.copy(l.j[0]).sub(this.P0[P]); const st = (l.stance || 0) * this.K[1]; if (!l.hind) { l.sb = (l.sb ?? 0) + (st * .026 - (l.sb ?? 0)) * .35; T0.y += l.sb; } else { l.sb = (l.sb ?? 0) + (st * .012 - (l.sb ?? 0)) * .35; T0.y += l.sb; } b[0].position.copy(T0); T0.applyQuaternion(Qp).add(p[P]);
    X.copy(l.wrist).sub(T0); let d = X.length() || 1e-4; X.divideScalar(d); const a = l.a, c = l.l; d = cl(d, Math.abs(a - c) + .01, (a + c) * .999); const u = (a * a + d * d - c * c) / (2 * d), h = Math.sqrt(Math.max(0, a * a - u * u)); Y.copy(l.pole).addScaledVector(X, -l.pole.dot(X)); if (Y.lengthSq() < 1e-6) Y.set(0, 0, l.hind ? 1 : -1); Y.normalize(); // bend direction
    Z.crossVectors(X, Y).negate(); T1.copy(X).multiplyScalar(u).addScaledVector(Y, h); T2.copy(X).multiplyScalar(d).sub(T1); T1.normalize(); T2.normalize(); // upper, lower
    T3.crossVectors(T1, Z); qa.setFromRotationMatrix(M4.makeBasis(T1, Z, T3)).multiply(l.ru); T3.crossVectors(T2, Z); qb.setFromRotationMatrix(M4.makeBasis(T2, Z, T3)).multiply(l.rl);
    b[0].quaternion.copy(qc.copy(Qp).invert().multiply(qa)); b[1].quaternion.copy(qc.copy(qa).invert().multiply(qb));
    if (l.w1) { eul(qc, l.relax, 0, 0); l.pq.multiplyQuaternions(qb, qc); } else l.pq.copy(l.gq); if (l.mix < 1) l.pq.slerpQuaternions(this.fromW[l.fi].q, l.pq, l.mix); b[2].quaternion.copy(qc.copy(qb).invert().multiply(l.pq)); b[3].rotation.set(l.toe, 0, 0);
  }
}
export const rigUp = (B, cub) => { B.rig = new Rig(B, cub ? [.54, .47, .405] : [1, 1, 1]); B.post = dt => { if (B.fr) { B.root.position.copy(B.fr.p); B.root.quaternion.copy(B.fr.q); } else B.root.rotation.set(0, B.yaw, 0); B.rig.step(dt); }; };
