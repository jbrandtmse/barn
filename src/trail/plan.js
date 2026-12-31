// The trail ride, on paper: where the path goes, where the creek runs, and how the hill was raised to carry them.
// The ground itself asks this file how high it is, so there is nothing in here but numbers.
const { hypot, min, max, atan2, abs, floor, round, ceil, sin, cos, exp, sqrt } = Math, cl = (x, a = 0, b = 1) => min(b, max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/* a smooth line through the given points, with a sample every ds metres */
const curve = (P, ds) => { const o = [], n = P.length, at = i => P[cl(i, 0, n - 1)], raw = []; for (let i = 0; i < n - 1; i++) { const a = i ? P[i - 1] : [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]], b = P[i], c = P[i + 1], d = i < n - 2 ? P[i + 2] : [2 * P[n - 1][0] - P[n - 2][0], 2 * P[n - 1][1] - P[n - 2][1]], T = (p, q, t) => t + sqrt(hypot(q[0] - p[0], q[1] - p[1])), t0 = 0, t1 = T(a, b, t0), t2 = T(b, c, t1), t3 = T(c, d, t2); for (let j = 0; j < 40; j++) { const t = t1 + (t2 - t1) * j / 40, L = (p, q, u, v) => [0, 1].map(k => p[k] * (v - t) / (v - u) + q[k] * (t - u) / (v - u)), A1 = L(a, b, t0, t1), A2 = L(b, c, t1, t2), A3 = L(c, d, t2, t3); raw.push(L(L(A1, A2, t0, t2), L(A2, A3, t1, t3), t1, t2)); } } raw.push(P[n - 1]);
  const D = [0]; for (let i = 1; i < raw.length; i++) D.push(D[i - 1] + hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1])); const Lg = D.at(-1), m = round(Lg / ds); let k = 0; for (let i = 0; i <= m; i++) { const s = i / m * Lg; while (k < D.length - 2 && D[k + 1] < s) k++; const t = (s - D[k]) / (D[k + 1] - D[k] || 1); o.push([raw[k][0] + (raw[k + 1][0] - raw[k][0]) * t, raw[k][1] + (raw[k + 1][1] - raw[k][1]) * t]); } o.L = Lg; o.d = Lg / m; return o; };

export const RECT = { x0: 34, x1: 216, z0: -216, z1: -12 }; // the piece of country this is about
export const GATE = { x: 87, z: -33, a: atan2(30, 34), w: 3.5 }; // a: the way you face going out through it, square to the fence
const O = [sin(GATE.a), -cos(GATE.a)];
export const GAP = [1, -1].map(s => [GATE.x + s * cos(GATE.a) * GATE.w / 2, GATE.z + s * sin(GATE.a) * GATE.w / 2]); // the two gateposts
// the way across the pasture, worn by everybody who ever went
export const LEAD = [[43, 19], [47.5, 9], [54, -1.5], [63.5, -11.5], [73.5, -20.5], [GATE.x - O[0] * 7, GATE.z - O[1] * 7], [GATE.x + O[0] * .5, GATE.z + O[1] * .5]];
export const leadD = (x, z) => { let m = 99; if (x < 36 || x > 92 || z > 26 || z < -34) return m; for (let i = 1; i < LEAD.length; i++) { const [ax, az] = LEAD[i - 1], [bx, bz] = LEAD[i], dx = bx - ax, dz = bz - az, t = cl(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); m = min(m, hypot(x - ax - dx * t, z - az - dz * t)); } return m; };
export const LOOK = { x: 146.5, z: -146, r: 8.5 }, KNOLL = { x: 152, z: -152, h: 25, a: 84, b: 78 }, MEADOW = { x: 79, z: -153, r: 21 }, GROVE = { x: 95, z: -112, r: 27 };
const STEM = [[GATE.x - O[0] * 9, GATE.z - O[1] * 9], [GATE.x, GATE.z], [GATE.x + O[0] * 9, GATE.z + O[1] * 9]];
// up through the woods and over the ford, round the sunny side of the hill to the top
const UP = [...STEM, [106, -54], [119, -68], [126.5, -84], [138, -94], [158, -95], [179, -99], [194, -113], [199, -133], [194, -155], [181, -171], [164, -176], [150.5, -167], [146, -156], [146.5, -146]];
// and home by the north ridge, the high meadow, the falls and the footbridge
const DOWN = [[146.5, -146], [139, -155], [134, -170], [124, -186], [107, -193], [90, -187], [80, -172], [79, -154], [84, -136], [86.5, -121], [92, -108], [101, -92], [103, -74], [98.5, -57], ...STEM.toReversed()];
// the creek comes out from under the rocks, runs down past the meadow, falls over a ledge and wanders off through the low woods
const CREEK = [[50, -207], [57, -192], [55, -176], [58, -160], [57, -143], [63, -128], [75, -118.5], [85, -114.5], [97, -110], [106, -101], [115, -92], [126, -84.5], [138, -76], [149, -67], [158, -56], [164, -46]];
// the wild horses come and go by the back of the meadow, over the creek and away west
export const WILD = [[74, -156], [64, -161], [53, -166], [41, -170], [26, -174], [4, -182], [-22, -190]], wildD = (x, z) => { let m = 99; for (let i = 1; i < WILD.length; i++) { const [ax, az] = WILD[i - 1], [bx, bz] = WILD[i], dx = bx - ax, dz = bz - az, t = cl(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); m = min(m, hypot(x - ax - dx * t, z - az - dz * t)); } return m; };
export const CASCADE = { s: 0, x: 78, z: -117.4, drop: 2.1 }, WIDE = 1.9; // half the width of the water

export function buildPlan(base) {
  const ds = .5, up = curve(UP, ds), dn = curve(DOWN, ds), ck = curve(CREEK, ds), knoll = (x, z) => { const u = (x - KNOLL.x) / KNOLL.a, v = (z - KNOLL.z) / KNOLL.b, d = hypot(u, v) * (1 + .07 * sin(3 * atan2(v, u) + .6) + .05 * sin(5 * atan2(v, u) + 2)); return d < 1 ? KNOLL.h * (1 - sm(0, 1, d)) : 0; }, raised = (x, z) => base(x, z) + knoll(x, z);
  /* the creek only ever runs downhill */
  const C = ck.map(([x, z], i) => ({ x, z, s: i * ck.d, h: 0, y: 0, w: 1 })); { let b = 1e9; let best = 0; C.forEach((c, i) => { const e = hypot(c.x - CASCADE.x, c.z - CASCADE.z); if (e < b) { b = e; best = i; } }); CASCADE.s = C[best].s; const ford = C.reduce((a, c) => hypot(c.x - 126.5, c.z + 84) < a[0] ? [hypot(c.x - 126.5, c.z + 84), c] : a, [1e9, null])[1];
    const g = C.map(c => raised(c.x, c.z) - 1.05); for (let r = 0; r < 60; r++) for (let i = 1; i < g.length - 1; i++) g[i] = min(g[i], (g[i - 1] + g[i + 1]) / 2 + .02); let y = g[0]; C.forEach((c, i) => { y = min(y - .004, g[i]); c.h = y; });
    // ledges: a proper fall just above the bridge, and a few knee-high ones for the sound of it
    const at = CASCADE.s; { const top = C[max(0, best - 16)].h, drop = CASCADE.drop; C.forEach((c, i) => { const d = c.s - at; if (d > 0) c.h = min(c.h, top - drop - d * .012); else if (d > -9) c.h = max(c.h, top - (d + 9) * .01); }); } y = 1e9; for (const c of C) { y = min(y - .002, c.h); c.h = y; }
    // under the lip the rock has been worn away, so the water falls clear of it
    const Y0 = C.map(c => c.h), foot = C[min(C.length - 1, best + 3)].h; C.forEach(c => { const d = c.s - at; if (d > -1.7 && d < 1) c.h = min(c.h, foot); });
    const F = C.indexOf(ford); C.forEach((c, i) => { const e = abs(c.s - ford.s); c.w = 1 + .55 * exp(-((e / 5) ** 2)) + .16 * sin(c.s * .31) + .10 * sin(c.s * .83 + 1); c.w *= .45 + .55 * min(sm(0, 9, c.s), sm(0, 14, C.at(-1).s - c.s)); c.y = Y0[i] + .30 - .06 * exp(-((e / 5) ** 2)); }); C.ford = ford; C.fall = C[best]; }
  /* the path: smoothed, never steeper than a horse would like, down to the water at the ford and level across the bridge */
  const grade = (p, pins) => { const n = p.length, h = p.map(([x, z]) => raised(x, z)), G = .175 * p.d, f = new Float32Array(n); for (const [i, v, w] of pins) for (let j = max(0, i - w); j <= min(n - 1, i + w); j++) { h[j] = v; f[j] = 1; } for (let r = 0; r < 900; r++) { for (let i = 1; i < n - 1; i++) if (!f[i]) h[i] += ((h[i - 1] + h[i + 1]) / 2 - h[i]) * (r < 90 ? .9 : .25); for (let i = 1; i < n; i++) { const d = h[i] - h[i - 1], e = abs(d) - G; if (e > 0) { const q = Math.sign(d) * e, a = f[i - 1] ? 0 : f[i] ? 1 : .5; h[i - 1] += q * a; h[i] -= q * (1 - (f[i] ? 1 : a)); } } } return h; };
  const near = (p, x, z) => { let b = 1e9, k = 0; p.forEach((q, i) => { const e = hypot(q[0] - x, q[1] - z); if (e < b) { b = e; k = i; } }); return [k, b]; }, top = raised(LOOK.x, LOOK.z) + 1.9, i0 = near(up, GATE.x, GATE.z)[0];
  // where the path home meets the creek
  let bi = 0, bc = null, bd = 1e9; dn.forEach((q, i) => { if (i * dn.d < 60) return; for (const c of C) { const e = hypot(q[0] - c.x, q[1] - c.z); if (e < bd) { bd = e; bi = i; bc = c; } } }); const ba = atan2(dn[bi + 4][0] - dn[bi - 4][0], dn[bi + 4][1] - dn[bi - 4][1]), deck = max(raised(...dn[bi - 10]), raised(...dn[bi + 10]), bc.y + .95), BRIDGE = { x: dn[bi][0], z: dn[bi][1], a: ba, y: deck, l: 7.6, i: bi };
  const [fi] = near(up, C.ford.x, C.ford.z), uh = grade(up, [[0, raised(...up[0]), 26], [fi, C.ford.h + .02, 4], [up.length - 1, top, 12]]), dh = grade(dn, [[0, top, 12], [bi, deck, 9], [dn.length - 1, raised(...dn.at(-1)), 26]]);
  // one list for both: s runs on through the lookout, so the whole ride is a single number
  const T = []; up.forEach(([x, z], i) => T.push({ x, z, y: uh[i], s: i * up.d, leg: 0 })); const L1 = up.L; dn.forEach(([x, z], i) => { if (i) T.push({ x, z, y: dh[i], s: L1 + i * dn.d, leg: 1 }); }); T.forEach((q, i) => { const a = T[max(0, i - 2)], b = T[min(T.length - 1, i + 2)]; q.a = atan2(b.x - a.x, b.z - a.z); }); T.L = L1 + dn.L; T.look = L1; T.ford = fi * up.d; T.bridge = L1 + bi * dn.d;
  { let j = 0; const last = T.filter(q => q.leg); for (const q of T) if (!q.leg && q.s > 12) { const e = min(...last.map(p => hypot(p.x - q.x, p.z - q.z))); if (e > .9) { T.fork = q.s; break; } } } T.join = T.find(q => q.leg && T.L - q.s <= T.fork)?.s;

  /* how far from the path, and from the creek, for every metre of the country: worked out once, looked up ever after */
  const nx = RECT.x1 - RECT.x0 + 1, nz = RECT.z1 - RECT.z0 + 1, F = n => new Float32Array(nx * nz).fill(n), tD = F(99), tY = F(0), tS = F(0), cD = F(99), cY = F(0), cW = F(1), REACH = 26;
  const splat = (L, D, put) => { for (const q of L) { const i0 = max(0, floor(q.x - RECT.x0 - REACH)), i1 = min(nx - 1, ceil(q.x - RECT.x0 + REACH)), j0 = max(0, floor(q.z - RECT.z0 - REACH)), j1 = min(nz - 1, ceil(q.z - RECT.z0 + REACH)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const e = hypot(RECT.x0 + i - q.x, RECT.z0 + j - q.z), k = j * nx + i; if (e < D[k]) { D[k] = e; put(k, q); } } } };
  // where the two ways share the same ground, the way out owns it: past the signpost he turns right unless you say otherwise
  splat(T.filter(q => !q.leg || q.s < T.join + 1), tD, (k, q) => { tY[k] = q.y; tS[k] = q.s; }); splat(C, cD, (k, q) => { cY[k] = q.h; cW[k] = q.w; });
  const inR = (x, z, m = 0) => x > RECT.x0 + m && x < RECT.x1 - m && z > RECT.z0 + m && z < RECT.z1 - m, look = (A, x, z) => { const u = x - RECT.x0, v = z - RECT.z0, i = min(nx - 2, u | 0), j = min(nz - 2, v | 0), f = u - i, g = v - j, k = j * nx + i; return (A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + nx] * (1 - f) + A[k + nx + 1] * f) * g; };
  const pathD = (x, z) => inR(x, z) ? look(tD, x, z) : 99, creekD = (x, z) => inR(x, z) ? look(cD, x, z) : 99, nearest = (x, z) => tS[min(nz - 1, max(0, round(z - RECT.z0))) * nx + min(nx - 1, max(0, round(x - RECT.x0)))];
  const at = s => { const n = T.length, k = s <= L1 ? s / up.d : up.length - 1 + (s - L1) / dn.d, i = cl(floor(k), 0, n - 2), t = cl(k - i), a = T[i], b = T[i + 1]; return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y + (b.y - a.y) * t, a: a.a + atan2(sin(b.a - a.a), cos(b.a - a.a)) * t, s }; };
  // the ground with all that done to it. h is the lie of the land before anybody took a shovel to it
  const edge = (x, z) => sm(0, 9, min(x - RECT.x0, RECT.x1 - x, z - RECT.z0, RECT.z1 - z)); // it meets the old ground exactly at the borders
  const shape = (x, z, h) => { h += knoll(x, z); if (!inR(x, z)) return h; const e = edge(x, z), h0 = h, L = hypot(x - LOOK.x, z - LOOK.z); if (L < 15) h = top + (h - top) * sm(LOOK.r - 1.5, 15, L); const c = look(cD, x, z), t = look(tD, x, z); let w = 1;
    if (c < 10) { w = look(cW, x, z) * WIDE; const b = look(cY, x, z); h = c < w ? b + .16 * (c / w) ** 2 : b + .16 + (max(h, b + .3) - b - .16) * sm(w, w + 5.2, c) + .30 * sm(w, w + .9, c) * (1 - sm(w + .9, w + 5, c)); }
    if (t < 7) { const y = look(tY, x, z), wet = c < 9 ? sm(1.2, 3.6, c - w) : 1, bridge = hypot(x - BRIDGE.x, z - BRIDGE.z) < BRIDGE.l * .5 - .4; if (!bridge) { const f = c < 9 && hypot(x - C.ford.x, z - C.ford.z) < 11 || hypot(x - BRIDGE.x, z - BRIDGE.z) < 11 ? 1 : wet; h += (y - h) * (1 - sm(1.35, f > wet && !(hypot(x - C.ford.x, z - C.ford.z) < 11) ? 2.5 + 2.7 * wet : 5.2, t)) * f; /* close to the bridge the bank is a narrow shoulder, not a ramp */ } }
    return h0 + (h - h0) * e; };
  return { T, C, BRIDGE, pathD, creekD, nearest, at, shape, inR, knoll, top, raised };
}
