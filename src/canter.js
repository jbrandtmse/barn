// Scout's faster gears: a three-beat canter, and the jump. Each hoof is told where to be and the leg is solved to reach it,
// so nothing skates; the walk and the trot still come from beasts.js and this is blended over the top.
import { terrain, cl, sm } from './land.js';
const { sin, cos, atan2, hypot, min, max, abs, acos, pow, PI } = Math, lerp = (a, b, t) => a + (b - a) * t, ez = t => t * t * (3 - 2 * t), frac = x => x - Math.floor(x), wrap = a => atan2(sin(a), cos(a)), rot = (y, z, a) => [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)];
const key = (A, u) => { let i = 1; while (i < A.length - 1 && u > A[i][0]) i++; const a = A[i - 1], b = A[i], q = ez(cl((u - a[0]) / (b[0] - a[0]))); return a.map((v, k) => v + (b[k] - v) * q); };

/* the canter, on the left lead: right hind, then left hind with right fore, then left fore, then a moment with nothing on the ground */
export const DUTY = .34, STEP = v => 1.55 + .30 * v; // metres a stride covers at v m/s: about 3.2 at a working canter
const LAND = { hR: 0, hL: .19, fR: .23, fL: .42 };

/* the jump, u from take-off (0) to the forefeet landing (1); before 0 he gathers, after 1 he rolls on over his forehand */
//            u    pitch  spine  n1    n2    head   lift: how he rounds himself over the rail
const ARC = [[-.55, .02, .02, -.10, -.06, .06], [-.22, -.16, .05, -.26, -.14, .16], [0, -.36, .10, -.10, -.06, .10], [.28, -.20, .16, .26, .06, -.12], [.52, .02, .20, .40, .12, -.22], [.78, .24, .12, .20, .02, -.10], [1, .25, -.02, -.12, -.10, .10], [1.22, .06, -.08, -.04, -.04, .06], [1.5, 0, 0, 0, 0, 0]];
// joint by joint: + is backward. The forearms come up level and the cannons fold under them; behind, the stifle opens and the hocks tuck
const FORE = [[-.22, -.10, -.30, .50, .20], [0, -.34, -1.02, 1.90, .75], [.18, -.42, -1.22, 2.36, .95], [.52, -.42, -1.16, 2.24, .90], [.76, -.46, -.92, .72, .15], [1, -.34, -.62, .10, -.20]], HIND = [[0, .74, -.62, .62, .40], [.16, .80, -.34, .80, .72], [.42, .40, .62, .30, 1.00], [.64, .16, 1.16, -.50, 1.15], [.86, -.22, 1.02, -.70, .75], [1.0, -.46, .70, -.62, .20]];

export function canterRig(B) {
  const S = B.s.S, p = n => { const b = S.B[S.bi[n]]; return [b.y, b.z, b.x]; };
  const legs = ['f', 'h'].flatMap(k => ['L', 'R'].map(n => { const J = [0, 1, 2, 3].map(i => p(k + i + n)), toe = k === 'f' ? .512 : -.690, v = [0, 1, 2].map(i => [J[i + 1][0] - J[i][0], J[i + 1][1] - J[i][1]]); return { n, k, f: k === 'f', J, toe, ft: [J[3][0], J[3][1] - toe], v, l: v.map(q => hypot(...q)), d: v.map(q => atan2(q[1], q[0])), x: J[3][2], at: LAND[k + n], w: 1 }; }));
  const G = B.can = { legs, root: p('root'), chest: p('chest'), k: 0, ph: 0, jump: null, jk: 0, lead: 1 }; B.air = B.tip = 0; const post = B.post; B.post = dt => { post?.(dt); pose(B, G, dt); }; return G;
}

/* solve one leg for a hoof at (y, z) in his own frame, tipped by A3; the same bargain the deer make: the shoulder swings a share, elbow and knee do the rest */
const reach = (l, Sy, Sz, a0, Ty, Tz, A3, up, gather) => {
  const q3 = rot(l.ft[0], l.ft[1], A3); Ty += q3[0]; Tz += q3[1]; const len = l.J[0][0], lean = cl((l.J[3][1] - l.J[0][1] - (Tz - Sz)) / len, -.95, .95); let A0, A1, A2;
  if (l.f) { A0 = a0 * .75 + lean * .40 - up * .9; const q = rot(l.v[0][0], l.v[0][1], A0), ey = Sy + q[0], ezz = Sz + q[1], Y = Ty - ey, Z = Tz - ezz, d = cl(hypot(Y, Z), abs(l.l[1] - l.l[2]) + .02, (l.l[1] + l.l[2]) * .9992), al = acos(cl((l.l[1] ** 2 + d * d - l.l[2] ** 2) / (2 * l.l[1] * d), -1, 1)), d1 = atan2(Z, Y) - al; A1 = d1 - l.d[1]; A2 = atan2(Tz - ezz - l.l[1] * sin(d1), Ty - ey - l.l[1] * cos(d1)) - l.d[2]; }
  else { A2 = a0 * .3 + lean * .95 + up * 2.2 - gather * .35; const q = rot(l.v[2][0], l.v[2][1], A2), Y = Ty - q[0] - Sy, Z = Tz - q[1] - Sz, d = cl(hypot(Y, Z), abs(l.l[0] - l.l[1]) + .02, (l.l[0] + l.l[1]) * .9992), al = acos(cl((l.l[0] ** 2 + d * d - l.l[1] ** 2) / (2 * l.l[0] * d), -1, 1)), d1 = atan2(Z, Y) - al; A0 = d1 - l.d[0]; const ey = Sy + l.l[0] * cos(d1), ezz = Sz + l.l[0] * sin(d1); A1 = atan2(Tz - q[1] - ezz, Ty - q[0] - ey) - l.d[1]; const hy = ey + l.l[1] * cos(A1 + l.d[1]), hz = ezz + l.l[1] * sin(A1 + l.d[1]); A2 = atan2(Tz - hz, Ty - hy) - l.d[2]; }
  return [wrap(A0 - a0), wrap(A1 - A0), wrap(A2 - A1), wrap(A3 - A2)]; };

/* leave the ground: rise is how far his middle goes up, T how long it lasts */
export const takeOff = (B, rise, T) => { B.can.jump = { u: 0, T, rise, over: 0 }; };

function pose(B, G, dt) {
  const b = B.b, v = B.sp, J = G.jump, on = v > 3.9 ? 1 : v < 3.3 ? 0 : G.on || 0; G.on = on; G.k = cl(G.k + (on || J ? dt / .30 : -dt / .34)); if (J) { J.u += dt / J.T; if (J.u > 1.5) G.jump = null; } const jk = G.jk = cl(G.jk + (G.jump ? 1 : -1) * dt / .12); B.air = 0; B.tip = 0; if (G.k < .001) { G.ph = .55; return; }
  const k = ez(G.k), L = STEP(max(v, 3)), gait = J && J.u < 1 ? 0 : 1; if (gait) G.ph = frac(G.ph + max(v, 2.4) * dt / L); const ph = G.ph, reachZ = L * DUTY / 2;
  /* the rocking horse: up in front as the hind feet take over, down in front as the leading foreleg does */
  let a = -.052 * cos(2 * PI * (ph - .10)), y = -.035 + .042 * cos(2 * PI * (ph - .88)), sp = .05 * cos(2 * PI * (ph - .92)), n1 = .10 + .13 * cos(2 * PI * (ph - .60)), n2 = -.04 + .05 * cos(2 * PI * (ph - .66)), hd = -.03 - .09 * cos(2 * PI * (ph - .60)), jy = 0, ju = 9;
  if (jk > 0 && J) { const u = ju = J.u, q = key(ARC, u), s = cl(u); jy = 4 * s * (1 - s) * J.rise; const w = ez(jk) * sm(1.5, 1.22, u); a = lerp(a, q[1], w); sp = lerp(sp, q[2], w); n1 = lerp(n1, q[3], w); n2 = lerp(n2, q[4], w); hd = lerp(hd, q[5], w); y = lerp(y, -.02 - .07 * sm(.30, 0, abs(u - 1.12)), w); }
  const c = -.02, r = rot(G.root[0] - 1.25, G.root[1] - c, a); let Ry = 1.25 + r[0] + y + jy, Rz = c + r[1]; const ch = rot(G.chest[0] - G.root[0], G.chest[1] - G.root[1], a), ac = a + sp; B.air = (jy + y * .7) * k; B.tip = -a * k;
  const sy = sin(B.yaw), cy = cos(B.yaw), gx = z => terrain(B.x + z * sy, B.z + z * cy) - terrain(B.x, B.z);
  b.root.position.y = lerp(b.root.position.y, Ry, k); b.root.position.z = lerp(b.root.userData.p0.z, Rz, k); b.root.rotation.x = lerp(b.root.rotation.x, a, k); b.root.rotation.z *= 1 - k; b.chest.rotation.x = lerp(b.chest.rotation.x, sp, k);
  G.legs.forEach(l => {
    const o = l.f ? [Ry + ch[0], Rz + ch[1]] : [Ry, Rz], a0 = l.f ? ac : a, base = l.f ? G.chest : G.root, r = rot(l.J[0][0] - base[0], l.J[0][1] - base[1], a0), Sy = o[0] + r[0], Sz = o[1] + r[1]; const lead = G.lead > 0 ? l.n : l.n === 'L' ? 'R' : 'L', p = frac(ph - LAND[l.k + lead]); let ty, tz, A3, up = 0;
    if (p < DUTY) { const s = p / DUTY; tz = l.toe + reachZ * (l.f ? 1.10 : .95) - s * L * DUTY; A3 = .42 * sm(.72, 1, s) - .10 * sm(.12, 0, s); ty = gx(tz); }
    else { const s = (p - DUTY) / (1 - DUTY), e = ez(cl(s * 1.03)); tz = l.toe + lerp(reachZ * (l.f ? 1.10 : .95) - L * DUTY, reachZ * (l.f ? 1.10 : .95), e); up = pow(sin(PI * min(1, s)), .9) * (l.f ? .30 : .20); if (l.f) up *= 1 - .25 * s; A3 = (l.f ? 1.35 : 1.05) * sin(PI * cl(s * 1.18)) + .42 * sm(.12, 0, s) - .22 * sm(.72, 1, s); ty = gx(tz) + up; }
    let q = reach(l, Sy, Sz, a0, ty, tz, A3, up, 0);
    if (jk > 0 && J) { const u = ju, w = ez(jk) * (l.f ? sm(-.4, -.15, u) * sm(1.12, 1.0, u) : sm(-.02, .06, u) * sm(1.20, 1.04, u)), d = (l.n === 'L') === (G.lead > 0) ? .03 : 0, K = key(l.f ? FORE : HIND, u - d); if (w > 0) q = q.map((x, i) => lerp(x, K[i + 1], w)); if (!l.f && u < .02) { /* both hind feet together under him, then the push */ const z = l.toe + .42 - cl((u + .30) / .30) * .95 + (l.n === 'L' ? .05 : -.05), P = reach(l, Sy, Sz, a0, gx(z), z, .5 * sm(-.10, 0, u), 0, 1), m = ez(cl((u + .34) / .10)); q = q.map((x, i) => lerp(x, P[i], m)); } }
    const n = l.n; q.forEach((x, i) => { const bn = b[l.k + i + n]; bn.rotation.x = lerp(bn.rotation.x, x, k); if (i < 1) bn.rotation.z *= 1 - k; }); });
  b.n1.rotation.x = lerp(b.n1.rotation.x, n1 - (a + sp) * .45, k); b.n2.rotation.x = lerp(b.n2.rotation.x, n2 - (a + sp) * .15, k); b.head.rotation.x = lerp(b.head.rotation.x, hd - (a + sp) * .25, k);
  const fly = .5 + .5 * sin(2 * PI * ph), jt = J ? sm(-.05, .3, ju) * sm(1.3, .8, ju) : 0; b.t0.rotation.x += k * (.62 + fly * .16 + .30 * jt); b.t1.rotation.x += k * (.10 + .10 * sin(2 * PI * ph - .8) - .06 * jt); b.t2.rotation.x -= k * (.12 + .18 * sin(2 * PI * ph - 1.6)); if (b.t3) b.t3.rotation.x -= k * (.16 + .16 * sin(2 * PI * ph - 2.4)); // carried, and streaming out behind
  for (const s of ['L', 'R']) b['ear' + s].rotation.x += k * (J ? .10 : -.12 * (1 - sm(6.2, 6.8, v))); // pricked at the rail, easy between them
}
