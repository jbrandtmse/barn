// Scout's jumping course, on paper: where everything stands in the pasture past the corral, and the line a sensible horse takes round it.
// Kept apart from the rest because the ground itself wants to know where the grass gets worn.
const { atan2, hypot, sin, cos, tan, PI, abs, max, min } = Math, HP = PI / 2;
/* h: the way you ride over it (0 is toward +z, a quarter turn is toward +x). top: height of the top rail. deep: how much ground it covers */
export const JUMPS = [
  { n: 1, x: 24.6, z: 17, h: HP, top: .56, deep: 0, kind: 'cross', name: 'the crossed rails' },
  { n: 2, x: 35, z: 17, h: HP, top: .74, deep: .1, kind: 'bales', name: 'the straw bales' },
  { n: 3, x: 30.9, z: 27.83, h: atan2(-25.2, 3.4), top: .82, deep: .62, kind: 'oxer', name: 'the double rail' },
  { n: 4, x: 27, z: 37, h: HP, top: .74, deep: .3, kind: 'barrels', name: 'the barrel jump' },
  { n: 5, x: 34.5, z: 37, h: HP, top: .92, deep: 0, kind: 'planks', name: 'the big one' }];
export const HALF = 1.62; // half the length of a rail
export const BARRELS = [[37, 21.9], [30.5, 21.9], [24, 21.9]], START = { x: 17.6, z: 17, h: HP, w: 1.75 }, FINISH = { x: 17.6, z: 21.5, h: -HP, w: 1.75 }, BOARD = { x: 16.5, z: 19.25, h: -HP }, FIELD = { x0: 12.5, x1: 47.5, z0: 13.4, z1: 39.7 };

const line = P => { const o = []; P.forEach((B, i) => { const A = P[i - 1], C = P[i + 1]; if (!A || !C || !B[2]) return o.push([B[0], B[1]]); const u = [A[0] - B[0], A[1] - B[1]], v = [C[0] - B[0], C[1] - B[1]], lu = hypot(...u), lv = hypot(...v), a = u.map(q => q / lu), c = v.map(q => q / lv), th = Math.acos(max(-1, min(1, a[0] * c[0] + a[1] * c[1]))), t = B[2] / tan(th / 2), m = [a[0] + c[0], a[1] + c[1]], lm = hypot(...m), k = B[2] / sin(th / 2) / lm, O = [B[0] + m[0] * k, B[1] + m[1] * k], a0 = atan2(B[1] + a[1] * t - O[1], B[0] + a[0] * t - O[0]), a1 = atan2(B[1] + c[1] * t - O[1], B[0] + c[0] * t - O[0]), da = atan2(sin(a1 - a0), cos(a1 - a0)); for (let j = 0; j <= 10; j++) o.push([O[0] + cos(a0 + da * j / 10) * B[2], O[1] + sin(a0 + da * j / 10) * B[2]]); }); return o; };
const weave = []; for (let x = 38.6; x > 22.4; x -= .4) weave.push([x, 21.9 - 1.34 * cos((x - 37) / 6.5 * PI)]);
const raw = [...line([[13.6, 17], [43, 17, 4.3], [43, 26.2, 4.0], [17.8, 29.6, 4.0], [17.8, 37, 3.7], [43.6, 37, 4.6], [43.6, 20.6, 4.4], [38.8, 20.6]]), ...weave, [20.6, 21.35], [17.6, 21.5], [13.4, 21.4]];
export const PATH = (() => { const d = [0]; for (let i = 1; i < raw.length; i++) d.push(d[i - 1] + hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1])); const L = d.at(-1), n = Math.round(L / .4), o = []; let k = 0; for (let i = 0; i <= n; i++) { const s = i / n * L; while (k < d.length - 2 && d[k + 1] < s) k++; const t = (s - d[k]) / (d[k + 1] - d[k] || 1); o.push([raw[k][0] + (raw[k + 1][0] - raw[k][0]) * t, raw[k][1] + (raw[k + 1][1] - raw[k][1]) * t]); }
  for (let r = 0; r < 2; r++) { const q = o.map(p => [...p]); for (let i = 1; i < o.length - 1; i++) for (const c of [0, 1]) o[i][c] = (q[i - 1][c] + q[i][c] * 2 + q[i + 1][c]) / 4; } o.L = L; o.d = L / n; return o; })();
export const along = s => { const u = max(0, min(PATH.length - 1.001, s / PATH.d)), i = Math.floor(u), t = u - i, a = PATH[i], b = PATH[i + 1], c = PATH[min(PATH.length - 1, i + 2)], e = PATH[max(0, i - 1)]; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, h: atan2(c[0] - e[0], c[1] - e[1]) }; };
for (const J of JUMPS) { let b = 1e9; PATH.forEach(([x, z], i) => { const e = hypot(x - J.x, z - J.z); if (e < b) { b = e; J.s = i * PATH.d; } }); }
export const worn = (x, z) => { if (x < FIELD.x0 || x > FIELD.x1 || z < FIELD.z0 || z > FIELD.z1 + 1) return 99; let m = 99; for (const [a, b] of PATH) { const e = (a - x) ** 2 + (b - z) ** 2; if (e < m) m = e; } return Math.sqrt(m) ; };
