// How a heron holds itself. Everything the body can do is a channel (a number with a goal that it eases toward); feet stay where they were
// put down and the legs are solved to reach them; each joint of the neck is aimed against the horizon, not against the joint before it.
import * as THREE from 'three';
const PI = Math.PI, RAD = PI / 180, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, wrap = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), AX = V(1, 0, 0), AY = V(0, 1, 0), AZ = V(0, 0, 1);
const N = 9, L1 = .250, L2 = .222, LEG = L1 + L2, UP = .536, EL = 34 * RAD, EH = -12 * RAD, SEG = .056, BEAK = .220; // the same measurements heronbody.js is built to

/* p: body slope, nose up; n: how each neck joint points above the horizon, from the breast upward; hd: the bill. In degrees. */
export const SHAPES = {
  easy: { p: 34, hd: -4, n: [40, 64, 92, 114, 122, 114, 96, 72, 42] },          // the S everybody knows
  low: { p: 42, hd: -7, n: [6, 36, 84, 128, 148, 146, 120, 78, 34] },           // half drawn in, comfortable
  hunch: { p: 52, hd: -14, n: [-30, -12, 55, 156, 180, 182, 158, 90, 14] },       // no neck at all: one leg, bad weather, sleep
  tall: { p: 47, hd: 5, n: [68, 82, 91, 97, 98, 95, 90, 82, 62] },              // who goes there
  stalk: { p: 17, hd: -15, n: [24, 40, 66, 86, 86, 70, 52, 38, 20] },
  lean: { p: 7, hd: -27, n: [12, 24, 44, 60, 62, 52, 40, 28, 10] },
  coil: { p: 5, hd: -36, n: [2, 24, 76, 128, 154, 146, 104, 52, 10] },
  walk: { p: 26, hd: -2, n: [46, 62, 84, 101, 107, 102, 92, 74, 44] },
  sky: { p: 40, hd: 52, n: [48, 66, 86, 98, 102, 98, 90, 84, 72] },             // bill up, letting it go down
  fly: { p: 0, hd: 1, n: [-30, -20, 40, 150, 176, 174, 142, 62, 8] },          // folded back on the shoulders, with the bend hanging out in front
  out: { p: 8, hd: 2, n: [22, 30, 40, 44, 40, 30, 18, 8, 2] },                 // the first beats of a take-off
  land: { p: 30, hd: -8, n: [18, 34, 66, 96, 106, 94, 70, 46, 24] },
  back: { p: 38, hd: -60, n: [12, 34, 82, 136, 148, 118, 44, -34, -62] },         // with the head turned right round: shoulders, wings, back
  breast: { p: 40, hd: -106, n: [66, 84, 98, 102, 82, 34, -26, -62, -84] },
  chin: { p: 26, hd: -34, n: [50, 80, 108, 110, 74, 24, -18, -46, -56] },
  bow: { p: 0, hd: -58, n: [10, 8, 4, -2, -12, -24, -36, -46, -54] },
};
const AIM = [30, 24, 12, -2, -14, -20, -17, -9, 0]; // nearly straight, with the last of the S still in it
export const REST = { p: 34, hd: -4, cr: 0, ny: 0, hy: 0, ti: 0, jw: 0, fl: 0, op: 0, we: .1, ww: 0, tw: 0, fan: 0, tp: -4, ro: 0, pl: 0, ge: 0, sx: 0, fz: -.02 }; SHAPES.easy.n.forEach((v, i) => { REST['n' + i] = v; });
const KEYS = Object.keys(REST), NK = Array.from({ length: N }, (_, i) => 'n' + i);

export function setupHeron(B) {
  const S = B.s.S, H = B.H = { c: { ...REST }, g: { ...REST }, v: {}, t: {}, k: 1, amp: 0, ph: 0, ft: [1, -1].map(s => ({ s, x: .048 * s, y: 0, z: 0, yaw: 0, air: 0, tk: 0, cu: 0, pt: 0, sw: null })), fly: 0, gulp: -1, ad: { ro: 0, hy: 0, hd: 0, jw: 0, n: 0 }, sway: [0, 0], sv: [0, 0], lift: [0, 0], hip: V(0, UP, 0), bill: V(), jawP: V(), wq: {} }; for (const k of KEYS) { H.v[k] = 0; H.t[k] = .5; }
  B.b.root.rotation.order = 'YXZ'; const off = {}; for (const b of S.B) { const p = b.p < 0 ? { x: 0, y: 0, z: 0 } : S.B[b.p]; off[b.n] = V(b.x - p.x, b.y - p.y, b.z - p.z); } H.off = off; H.rest = n => S.B[S.bi[n]];
  // goals: a named shape, some extra channels, and how many seconds it should take to ease in
  H.to = (name, o = {}, t = .5) => { const s = SHAPES[name]; if (s) { H.g.p = s.p; H.g.hd = s.hd; s.n.forEach((v, i) => { H.g['n' + i] = v; }); H.shape = name; for (const k of ['p', 'hd', ...NK]) H.t[k] = t; } for (const k in o) { H.g[k] = o[k]; H.t[k] = t; } return H; };
  H.snap = (name, o = {}) => { H.to(name, o); for (const k of KEYS) { H.c[k] = H.g[k]; H.v[k] = 0; } return H; };
  // where the neck starts, for a given slope of the body (bird space)
  H.base = (p = H.c.p, out = V()) => { const e = off.chest.clone().add(off.c1).applyAxisAngle(AX, -p * RAD); return out.copy(H.hip).add(e); };
  // aim the bill tip at a point: as much of the coil is let out as it takes, then the whole neck is swung onto the line
  H.reach = (x, y, z, p, from = SHAPES.coil, hdRel) => { const b = H.base(p), dx = x - b.x, dz = z - b.z, r = Math.hypot(dx, dz), h = y - b.y, D = Math.hypot(r, h), want = Math.atan2(h, r), ch = k => { let u = 0, w = 0; for (let i = 0; i < N; i++) { const a = mix(from.n[i], AIM[i], k) * RAD; u += Math.cos(a) * SEG; w += Math.sin(a) * SEG; } const a = mix(hdRel ?? from.hd, -2, k) * RAD; return [u + Math.cos(a) * BEAK, w + Math.sin(a) * BEAK]; }; let lo = 0, hi = 1; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2, q = ch(m); Math.hypot(...q) < D ? lo = m : hi = m; } const q = ch(lo), t = want - Math.atan2(q[1], q[0]), o = { p, hd: mix(hdRel ?? from.hd, -2, lo) + t / RAD, ny: Math.atan2(dx, dz) }; for (let i = 0; i < N; i++) o['n' + i] = mix(from.n[i], AIM[i], lo) + t / RAD; o.left = D - Math.hypot(...q); return o; };
  return H;
}
const damp = (H, dt) => { const { c, g, v, t } = H; for (const k of KEYS) { const w = 2 / Math.max(.02, t[k]), x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), d = c[k] - g[k], q = (v[k] + w * d) * dt; v[k] = (v[k] - w * q) * e; c[k] = g[k] + (d + q) * e; } };

const qR = Q(), qB = Q(), qP = Q(), qW = Q(), qT = Q(), qI = Q(), qC = Q(), v1 = V(), v2 = V(), K_ = V(), F_ = V(), A_ = V(), U_ = V(), X_ = V(), H_ = V(), D_ = V(), mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), P0 = V(), P1 = V();
const basis = (m, x, d) => m.makeBasis(x, d, H_.crossVectors(x, d)); // an axis across, an axis along, and the one that is left
const local = (b, parentW, world) => b.quaternion.copy(qI.copy(parentW).invert()).multiply(world);
const R1 = (() => { const d = V(0, -Math.sqrt(L1 * L1 - .058 ** 2), -.058).normalize(); return basis(new THREE.Matrix4(), AX, d).clone().transpose(); })(), R2 = (() => { const d = V(0, -Math.sqrt(L2 * L2 - .02 ** 2), .02).normalize(); return basis(new THREE.Matrix4(), AX, d).clone().transpose(); })();

export function poseHeron(B, dt) {
  const H = B.H, b = B.b, c = H.c, o = H.off, ad = H.ad, sc = B.sc, W = B.W, t = W.t, fly = H.fly; damp(H, dt);
  const p = c.p * RAD, sY = Math.sin(B.yaw), cY = Math.cos(B.yaw), br = Math.sin(t * 1.5 + B.seed) * (1 - fly);
  /* hips: as high as the legs allow, over the feet that carry */
  const hip = H.hip; if (fly < 1) { let gy = 0, n = 0; for (const f of H.ft) { const w = f.sw ? .0001 : 1 - f.tk; gy += (f.sw ? f.g ?? f.y : f.y) * w; n += w; } hip.set(c.sx, (gy / Math.max(n, .0001) - B.y) / sc + UP - c.cr + br * .0012, c.fz); } if (fly > 0) hip.lerp(v1.set(0, UP, 0), fly); hip.y -= H.amp * Math.sin(H.ph - .35) * .035 * fly;
  qR.setFromAxisAngle(AZ, (c.ro + ad.ro) * RAD * (1 - fly) + (H.bank || 0)); qB.copy(qR).multiply(qT.setFromAxisAngle(AX, -p - fly * (H.climb || 0)));
  const kA = (p * .30 - .22) * (1 - fly) - fly * mix(1.95, .5, c.ge); // the thigh goes only part of the way with the body
  for (let it = 0; it < 2 && fly < .5; it++) for (const f of H.ft) { if (f.sw || f.tk > .02 || f.air > .02) continue; toLocal(B, f, F_, sY, cY, sc); knee(H, f, kA, K_); const d = K_.distanceTo(F_), m = LEG * .994; if (d > m) hip.y -= (d - m) * 1.02; }
  b.root.position.copy(hip); b.root.quaternion.copy(qB);
  const fs = 1 + .085 * c.fl + .006 * br; b.chest.scale.setScalar(fs); b.chest.quaternion.identity(); b.t0.rotation.set(0, 0, 0);
  /* neck: heading and slope for every joint, against the horizon when standing (or with the legs down), against the body on the wing */
  const inB = fly * (1 - ss(.05, .75, c.ge)); qW.copy(qR).multiply(qT.setFromAxisAngle(AX, -(p + fly * (H.climb || 0)) * inB)); if (fly < 1) qW.slerp(qT.identity(), (1 - fly) * .75); let prev = fs; qP.copy(qB); P0.copy(o.chest).applyQuaternion(qB).add(hip); P1.copy(o.c1).multiplyScalar(fs).applyQuaternion(qB).add(P0);
  const live = (1 - fly) * .5, G = H.gulp; for (let i = 0; i < N; i++) { const th = (c['n' + i] + ad.n * ss(3, 8, i)) * RAD + Math.sin(t * .43 + i * .8 + B.seed) * .012 * live, yw = c.ny * ss(-1, 2, i) + (c.hy + ad.hy) * Math.pow((i + 1) / 10, 2.2), bone = b['c' + (i + 1)]; qT.setFromAxisAngle(AY, yw); qC.copy(qW).multiply(qT).multiply(qT.setFromAxisAngle(AX, EL - th)); local(bone, qP, qC); const bulge = G >= 0 ? Math.exp(-(((9 - i) - G) ** 2) / .7) * .34 : 0, s = (1 + bulge) * (1 + .30 * c.fl * ss(7, 0, i)); bone.position.copy(i ? o['c' + (i + 1)] : o.c1).multiplyScalar(i ? 1 / prev : 1); bone.scale.setScalar(s / prev); prev = s; qP.copy(qC); if (i === 0) H.wq.c1 = (H.wq.c1 || Q()).copy(qC); if (i < N - 1) P1.addScaledVector(v1.copy(o['c' + (i + 2)]).applyQuaternion(qC), 1); else P1.add(v1.copy(o.head).applyQuaternion(qC)); }
  qT.setFromAxisAngle(AY, c.ny + c.hy + ad.hy); qC.copy(qW).multiply(qT).multiply(qT.setFromAxisAngle(AX, EH - (c.hd + ad.hd) * RAD)).multiply(qT.setFromAxisAngle(AZ, c.ti)); local(b.head, qP, qC); b.head.position.copy(o.head).multiplyScalar(1 / prev); b.head.scale.setScalar(1 / prev); b.jaw.rotation.x = c.jw + ad.jw; H.headQ = (H.headQ || Q()).copy(qC); H.headP = (H.headP || V()).copy(P1); H.bill.set(0, Math.sin(EH), Math.cos(EH)).multiplyScalar(BEAK).applyQuaternion(qC).add(P1);
  /* loose plumes hang, lag and swing */
  for (let k = 0; k < 2; k++) { const j = k ? P1 : v2.copy(o.c1).applyQuaternion(qB).add(P0), key = k ? 'lh' : 'lb', w0 = H[key] ??= V().copy(j), wx = B.x + (j.x * cY + j.z * sY) * sc, wz = B.z + (j.z * cY - j.x * sY) * sc, wy = B.y + j.y * sc; if (w0.w === undefined) { w0.set(wx, wy, wz); w0.w = 1; } const vx = (wx - w0.x) / Math.max(dt, .004), vz = (wz - w0.z) / Math.max(dt, .004), vy = (wy - w0.y) / Math.max(dt, .004), fwd = vx * sY + vz * cY; w0.set(wx, wy, wz); H.sv[k] += (cl(fwd * .8 - vy * .5, -1.2, 1.2) * 26 - H.sway[k] * 60 - H.sv[k] * 7) * Math.min(dt, .04); H.sway[k] += H.sv[k] * Math.min(dt, .04); }
  const wind = (.03 + (W.wx?.wind || 0) * .16) * Math.sin(t * 2.1 + B.seed) + .02 * Math.sin(t * 5.3); local(b.p1, H.wq.c1, qC.setFromAxisAngle(AX, mix(cl(H.sway[0] * .5, -.3, .9) + wind * .5 - .06 + (c.p < 20 ? .2 : 0), 1.12, fly)).premultiply(qT.setFromAxisAngle(AY, c.ny * .5))); { b.p1.scale.setScalar(1); } b.p2.rotation.x = cl(H.sway[0] * .35, -.3, .5) + wind * .6;
  for (const n of ['L', 'R']) { b['bk' + n].rotation.set(wind * .35 - .06 * c.op, 0, (n === 'L' ? 1 : -1) * c.op * .12); b['fk' + n].scale.set(1 - .45 * fly, 1 - .75 * fly, 1); } // the wind of his own going lays the flank flat
  b.q1.rotation.x = cl(-(EH - c.hd * RAD) * .32, -.9, .5) + H.sway[1] * .18 - c.pl * .5 + wind * .5; b.q2.rotation.x = -.05 + H.sway[1] * .3 + wind * .9 - c.pl * .1;
  /* legs */
  for (let i = 0; i < 2; i++) { const f = H.ft[i], n = i ? 'R' : 'L', s = f.s; knee(H, f, kA, K_); toLocal(B, f, F_, sY, cY, sc); let pt = f.pt, cu = f.cu, yw = wrap(f.yaw - B.yaw);
    if (f.tk > 0) { const k = ss(0, 1, f.tk), a = v1.set(.030 * s, -.172, .070).applyAxisAngle(AX, -p * .35).add(hip), arch = Math.sin(k * PI); F_.lerp(a, k); F_.y += arch * .02; pt = mix(pt, 1.25, k); cu = mix(cu, 1, ss(.1, .6, f.tk)); yw *= 1 - k; }
    if (f.sc) { F_.lerp(f.sc, f.sk); pt = mix(pt, -.5, f.sk); cu = mix(cu, .55, f.sk); }
    if (f.air > 0) { const g = c.ge, a = mix(-93, 16, g) * RAD, d = LEG * mix(.990, .93, g) - (i ? .010 : 0) * g, q = v1.set(-.022 * s * (1 - g) + .012 * s * g, -Math.cos(a) * d, Math.sin(a) * d).applyQuaternion(qT.copy(qB).slerp(qR, g * .75)).add(K_); F_.lerp(q, f.air); pt = mix(pt, mix(2.75, .45, g), f.air); cu = mix(cu, mix(.55, .12, g), f.air); yw *= 1 - f.air; }
    D_.subVectors(F_, K_); let D = D_.length(); const M = LEG * .9985; if (D > M) { D = M; } D = Math.max(D, .06); U_.copy(D_).normalize(); X_.copy(AX).applyAxisAngle(AY, yw * .4).addScaledVector(U_, -U_.x * Math.cos(yw * .4) + U_.z * Math.sin(yw * .4)).normalize(); X_.addScaledVector(U_, -X_.dot(U_)).normalize(); H_.crossVectors(X_, U_); const a = cl((L1 * L1 - L2 * L2 + D * D) / (2 * D), -L1, L1), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)); A_.copy(K_).addScaledVector(U_, a).addScaledVector(H_, h); F_.copy(K_).addScaledVector(U_, D);
    qC.copy(qB).multiply(qT.setFromAxisAngle(AX, p + fly * (H.climb || 0) - kA)); local(b['h0' + n], qB, qC); // femur
    v1.subVectors(A_, K_).normalize(); basis(mA, X_, v1).multiply(R1); qI.setFromRotationMatrix(mA); qP.copy(qI); b['h1' + n].quaternion.copy(qT.copy(qC).invert()).multiply(qP);
    v1.subVectors(F_, A_).normalize(); basis(mA, X_, v1).multiply(R2); qC.setFromRotationMatrix(mA); b['h2' + n].quaternion.copy(qT.copy(qP).invert()).multiply(qC);
    qP.setFromAxisAngle(AY, yw).multiply(qT.setFromAxisAngle(AX, pt)); if (f.air > 0) qP.premultiply(qT.copy(qR)); b['h3' + n].quaternion.copy(qT.copy(qC).invert()).multiply(qP); H.lift[i] = F_.y;
    for (let j = 0; j < 4; j++) { const yj = [.46, .03, -.40, PI + .10][j] * s; v1.set(Math.cos(yj), 0, -Math.sin(yj)); b['a' + j + n].quaternion.setFromAxisAngle(v1, cu * (j === 3 ? .8 : .75)); const q = b['b' + j + n]; if (q) q.quaternion.setFromAxisAngle(v1, cu * 1.05); } }
  /* wings and tail */
  const w = B.wg, q0 = H.ph, A = H.amp, s1 = Math.sin(q0), c1 = Math.cos(q0), s2 = Math.sin(q0 - 1.0); for (let i = 0; i < 2; i++) { const g = w.w[i], sd = i ? -1 : 1, as = (H.asym || 0) * sd; g.f = cl(1 - c.op + A * .26 * Math.max(0, c1) * c.op + Math.max(0, as) * .08); g.e = c.we + A * .74 * s1 + as * .10; g.w = c.ww + A * .50 * s2 - (1 - A) * .0; g.tw = c.tw + A * .24 * c1 + as * .05; g.lf = 1.15 - A * c1 * .9; } w.t.fan = c.fan; w.t.p = c.tp * RAD; w.t.r = (H.asym || 0) * .4 - (H.bank || 0) * .2; w.pose();
  const nf = w.F.length, thin = 1 - .995 * ss(.55, 1, 1 - c.op); if (thin < .999) for (let sd = 0; sd < 2; sd++) for (let k = 0; k < 9; k++) { const e = (sd * (nf + 9) + nf + k) * 16; for (let j = 0; j < 11; j++) w.m[e + j] *= thin; } // folded, the arm lies under its own feathers
}
const knee = (H, f, a, out) => { const k = H.off['h1L'], h = H.off['h0L']; return out.set(h.x * f.s, h.y, h.z).applyQuaternion(qB).add(H.hip).add(v1.set(k.x * f.s, k.y, k.z).applyAxisAngle(AX, -a)); };
const toLocal = (B, f, out, sY, cY, sc) => { const x = f.x - B.x, z = f.z - B.z; return out.set((x * cY - z * sY) / sc, (f.y - B.y) / sc + .012, (x * sY + z * cY) / sc); };
