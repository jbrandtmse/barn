// Small life on the duck pond: five turtles and a log, the frog choir, and everything with four wings.
import { looker } from './flyers.js';
import { buildRings, hyp, pondD } from './pondkit.js';
import { turtles, LOG } from './pondturtles.js';
import { flora, BED } from './pondflora.js';
import { frogs } from './pondfrogs.js';
import { dragons } from './ponddragon.js';
export async function pondlife(W, ani) {
  const K = buildRings(W), gaze = looker(W), S = W.pondlife = { K }, T = S.t = {}, go = (n, f) => { const t = performance.now(); S[n] = f(); T[n] = Math.round(performance.now() - t); };
  // leaning in: the red button lets go again, and cannot throw a pebble at them by mistake
  let cur = null; const look = (get, size, sec, on) => { const c = { at: W.t }; gaze(get, size, sec, () => { c.at = W.t; return !c.end && on(); }); cur = c; };
  W.inter.push({ at: () => ({ x: W.p.x - Math.sin(W.p.yaw), y: W.p.y + 1, z: W.p.z - Math.cos(W.p.yaw) }), r: 2, pri: 40, noaim: 1, verb: 'Back', label: 'Step back', when: () => !!(W.gazing && cur && !cur.end && W.t - cur.at < .3), act: () => { cur.end = 1; } });
  go('turtles', () => turtles(W, ani, K, look)); go('flora', () => flora(W)); go('frogs', () => frogs(W, ani, K, look, S.flora)); go('dragons', () => dragons(W, ani, K, look, S.flora));
  /* ducks go round the log and leave the lilies alone; so do the koi, as far as a koi can be told */
  const [ax, az] = LOG.A, dx = LOG.B[0] - ax, dz = LOG.B[1] - az, L2 = dx * dx + dz * dz, near = (x, z) => { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)); return [ax + dx * t, az + dz * t]; };
  const away = (b, dt, cx, cz, r) => { const g = b.tgt; if (g && hyp(g.x - cx, g.z - cz) < r + .2) { b.tgt = null; b.wait = Math.min(b.wait, .4); } const x = b.x - cx, z = b.z - cz, d = hyp(x, z); if (d > r + .3 || d < .01) return 0; if (d < r) { const k = (r - d) * Math.min(1, dt * 3) / d; b.x += x * k; b.z += z * k; } if (b.tgt) { const s = (b.tgt.x - b.x) * -z + (b.tgt.z - b.z) * x > 0 ? 1 : -1, v = Math.max(.12, b.sp) * dt / d * s; b.x -= z * v; b.z += x * v; } return 1; };
  for (const b of W.beasts) if (b.float) { const u = b.upd; let held = 0; b.upd = dt => { u(dt); if (W.season === 'winter') return; const [cx, cz] = near(b.x, b.z), a = away(b, dt, cx, cz, .62), c = away(b, dt, BED.x, BED.z, 1.75); if (!a && !c) held = 0; else if (b.tgt && (held += dt) > 9) { held = 0; b.tgt = null; b.wait = 0; } }; }
  if (W.fish) W.updates.push((_, dt) => { if (W.season === 'winter' || dt <= 0) return; for (const f of W.fish) { const [cx, cz] = near(f.x, f.z), x = f.x - cx, z = f.z - cz, d = hyp(x, z); if (d < .62 && d > .01) { const a = Math.atan2(x, z) - f.a; f.a += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 2.4) * (1 - d / .62) * 2; if (d < .30) { f.x += x / d * (.30 - d) * Math.min(1, dt * 5); f.z += z / d * (.30 - d) * Math.min(1, dt * 5); } } } });
}
