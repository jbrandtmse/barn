// Cracked corn on the ground, and how a hen finds her way to it
import * as THREE from 'three';
import { LITE } from './core.js';

const R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), hyp = Math.hypot;

// Flood out from (x, z) over open floor until everybody in who is reached, a little every frame so nobody feels it.
// way(b) is then a few straight legs round the posts and through the doorways, null when there is no way (yet).
export function flood(W, x, z, y, who, { cell = .3, r = .19, far = 22, rise = .24 } = {}) {
  const N = Math.ceil(far / cell), S = 2 * N + 1, from = new Int32Array(S * S).fill(-1), Y = new Float32Array(S * S), X = i => x + (i % S - N) * cell, Z = i => z + ((i / S | 0) - N) * cell, goal = new Map(), door = new Map();
  const line = (ax, az, bx, bz, h, q = .18) => { const n = Math.ceil(hyp(bx - ax, bz - az) / .15); for (let i = 1; i <= n; i++) if (W.hit(ax + (bx - ax) * i / n, az + (bz - az) * i / n, h, q, true)) return false; return true; };
  for (const b of who) { const i = Math.round((b.x - x) / cell) + N, j = Math.round((b.z - z) / cell) + N; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) if (i + u >= 0 && j + v >= 0 && i + u < S && j + v < S) { const c = (j + v) * S + i + u; goal.has(c) ? goal.get(c).push(b) : goal.set(c, [b]); } }
  const Q = [N * S + N]; from[Q[0]] = Q[0]; Y[Q[0]] = y;
  let k = 0; const F = { done: false, reached: () => door.size, step(n) { for (; n > 0 && k < Q.length && door.size < who.length; k++, n--) {
    const c = Q[k], cx = X(c), cz = Z(c), i = c % S, j = c / S | 0; for (const b of goal.get(c) || []) if (!door.has(b) && Math.abs(b.y - Y[c]) < .6 && line(b.x, b.z, cx, cz, b.y, .12)) door.set(b, c);
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (i + u < 0 || j + v < 0 || i + u >= S || j + v >= S) continue; const n = c + u + v * S; if (from[n] !== -1) continue; const h = W.ground_(X(n), Z(n), Y[c]); from[n] = -2; if (Math.abs(h - Y[c]) > rise || W.hit(X(n), Z(n), h, r, true)) continue; from[n] = c; Y[n] = h; Q.push(n); }
  } F.done = k >= Q.length || door.size >= who.length; return F; }, way: b => { let c = door.get(b); if (c === undefined) return null; const cells = [c]; while (from[c] !== c) cells.push(c = from[c]); const out = []; let px = b.x, pz = b.z, i = -1; while (i < cells.length - 1) { let j = i; while (j < cells.length - 1 && line(px, pz, X(cells[j + 1]), Z(cells[j + 1]), Y[cells[j + 1]])) j++; if (j === i) j++; i = j; px = X(cells[i]); pz = Z(cells[i]); out.push([px, pz]); } return out; } };
  return F;
}

export function buildCorn(W, hens, to, say) {
  const n = LITE ? 70 : 150, P = W.p, M4 = new THREE.Matrix4(), E = new THREE.Euler(), Qn = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3(); let M = null, C = null; const jobs = [], start = F => { jobs.push(F); return F; };
  const make = () => { const g = new THREE.SphereGeometry(.0085, 5, 4), c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) c.set([.86, .52, .10], i); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.InstancedMesh(g, W.fruit.material, n); m.frustumCulled = false; m.receiveShadow = true; W.scene.add(m); return m; };
  const lay = c => { M ??= make(); for (let i = 0; i < n; i++) { let x = c.x, z = c.z; for (let k = 0; k < 5; k++) { const a = R(6.283), r = Math.sqrt(R()) * .85, X = c.x + Math.sin(a) * r, Z = c.z + Math.cos(a) * r; if (!W.hit(X, Z, c.y, .02, true)) { x = X; z = Z; break; } } const s = R(.7, 1.15); M.setMatrixAt(i, M4.compose(A.set(x, W.ground_(x, z, c.y + .1) + .005, z), Qn.setFromEuler(E.set(R(3), R(6), 0)), B.set(s, s * .62, s * R(.7, 1)))); } M.instanceMatrix.needsUpdate = true; M.count = n; M.visible = true; }, clear = () => { C = null; if (M) M.visible = false; };
  // corn(n) is told how many are on their way, and puts real kernels on the ground. Without it (the dinner bell) they come and look, and find what they find
  W.scatter = (x, z, corn) => {
    const y = W.ground_(x, z, P.y + .3), who = hens.filter(q => !q.nest && (!q.show || q.show()) && hyp(q.x - x, q.z - z) < 16), o = jobs.findIndex(J => J.then); if (o >= 0) jobs.splice(o, 1); const F = start(flood(W, x, z, y, who)); clear(); C = { x, z, y, left: 1, t: 0, corn }; if (corn) lay(C); F.then = n => corn?.(n);
    C.near = w => { if (w) for (let i = 0; i < 6; i++) { const a = R(6.283), r = R(.15, .75), p = [x + Math.sin(a) * r, z + Math.cos(a) * r]; if (!W.hit(p[0], p[1], y, .14, true)) { w[w.length - 1] = p; break; } } return w; };
    for (const q of who) q.corn = { C, F, wait: R(.05, .9), v: R(1.5, 2.1), t: 0, tries: 0 }; };
  // a hen who has ended up away from her own ground walks back to it
  const home = (q, h) => { for (let i = 0; i < 12; i++) { const x = h[0] + R(-1, 1) * h[2] * .8, z = h[1] + R(-1, 1) * h[3] * .8, y = W.ground_(x, z, q.y); if (W.hit(x, z, y, .2, true)) continue; q.corn = { home: 1, F: start(flood(W, x, z, y, [q])), v: R(.5, .7) }; return; } };
  // what a hen with corn on her mind does next: truthy while it is all she thinks about
  const mind = (q, dt, shoo) => { const Q = q.corn; if (!Q) return 0; if (!Q.home && Q.C !== C) { q.corn = q.tgt = null; q.wait = R(.5, 3); return 0; } if (Q.wait > 0) { Q.wait -= dt; if (Q.wait <= 0) say(q, 'cluckle', .4); return 0; } if (shoo) { Q.way = null; if (Q.home) q.corn = null; return 1; } /* chased off: she will be back */
    if (Q.F) { Q.way = Q.F.way(q); if (Q.way) { if (!Q.home) C.near(Q.way); Q.F = null; Q.on = 0; } else { if (Q.F.done) { q.corn = null; q.wait = R(2, 6); } return 0; } }
    if (Q.way) { if (!q.tgt || q.arr || hyp(q.tgt.x - q.x, q.tgt.z - q.z) < (Q.way.length ? .13 : Q.home ? .09 : .4) || !Q.on) { const p = Q.way.shift(); if (p) { Q.on = 1; to(q, p[0], p[1]); q.gait = Q.v; } else { Q.way = null; Q.on = 0; if (Q.home) { q.corn = null; q.wait = R(1, 4); return 0; } } } return 1; }
    if (hyp(q.x - C.x, q.z - C.z) > 1.25) { if (q.tgt && !q.arr) return 1; if (++Q.tries > 6) { q.corn = null; q.wait = 2; return 0; } Q.F = start(flood(W, C.x, C.z, C.y, [q])); return 1; }
    C.left -= dt * .010; if ((Q.t -= dt) < 0) { Q.t = R(1.4, 4); for (let i = 0; i < 5; i++) { const a = R(6.283), r = R(.1, .8), x = C.x + Math.sin(a) * r, z = C.z + Math.cos(a) * r; if (hyp(x - q.x, z - q.z) < .9 && !W.hit(x, z, C.y, .14, true)) { to(q, x, z); q.gait = .5; break; } } } return 2; };
  W.looks?.push(clear); W.updates.push((t, dt) => { const J = jobs[0]; if (J && J.step(LITE ? 260 : 420).done) { jobs.shift(); J.then?.(J.reached()); } if (!C) return; C.t += dt; if (!C.corn) C.left -= dt / 14; else if (C.t > 80) C.left -= dt * .06; if (C.left <= 0) return clear(); if (C.corn) M.count = Math.ceil(n * C.left); });
  return { mind, home };
}
