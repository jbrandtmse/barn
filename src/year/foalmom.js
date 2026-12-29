// Juniper in the weeks she has a foal at foot. She stands so that she can see her, moves one hoof at a time, and always has something to do with her head.
import * as THREE from 'three';
import { V } from '../kit.js';
import { R, cl, sm, lerp, wrap, bump } from './foalrig.js';
const { sin, cos, atan2, hypot, min, max, abs, exp, PI } = Math;
export const HAY = [-5.95, 4.98], SIDE = [-5.80, 3.42, .06], POST = [[-5.68, 3.42, .32], [-5.60, 3.58, .46], [-5.84, 3.50, .16], [-5.56, 3.44, .62]];
// how far to turn the face to look at a point: yaw about the withers, lift of the nose
export const facing = (r, x, y, z, o) => { r.into(x, y, z, o); const dx = o.x - r.J[0].x, dz = o.z - r.J[0].z, l = hypot(dx, dz), e = atan2(o.y - r.Hd.y, max(.3, l)); o.set(atan2(dx, dz), e, l); return o; };
export function mother(W, jun, M, F, bon) {
  const m = { x: POST[0][0], z: POST[0][1], yaw: POST[0][2], head: 'rest', for: 0, u: 1, t: R(50), wait: R(20, 40), q: V(), d: V(0, -1, 0), a: [0, 0, 0, 0, 0, 0, 0], quiet: 0 }, T = V(), D = V(), G = V(), qR = new THREE.Quaternion(), qF = new THREE.Quaternion(), up = V();
  const look = (h, s = 9, u) => { m.head = h; m.for = s; if (u !== undefined) m.u = u; };
  // a spot on Bonnie's coat: u runs from the tail (0) over the withers (1) to the ears (1.6)
  const spot = (u, off, to) => { qR.copy(F.b.b.root.quaternion); qF.copy(qR).multiply(F.b.b.chest.quaternion); up.set(0, 1, 0).applyQuaternion(u > 1 ? qF : qR).lerp(D.set(0, 1, 0), .5).normalize(); if (u <= 1) to.copy(F.b.b.root.position).lerp(F.C, u); else to.copy(F.C).lerp(F.Hd, (u - 1) / .6); to.addScaledVector(up, (u > 1 ? lerp(.13, .075, (u - 1) / .6) : lerp(.095, .13, u)) + off); return F.out(to, to); };
  // Bonnie's own outline against hers: may I stand there?
  const pts = [-.36, 0, .34], gapAt = (x, z, yaw) => { let g = 9; const s = sin(yaw), c = cos(yaw); for (const q of pts) { const px = bon.x + sin(bon.yaw) * q * bon.sc - x, pz = bon.z + cos(bon.yaw) * q * bon.sc - z, l = cl(px * s + pz * c, -.62, .72); g = min(g, hypot(px - s * l, pz - c * l)); } return g; };
  const step = dt => { const dx = m.x - jun.x, dz = m.z - jun.z, d = hypot(dx, dz), a = wrap(m.yaw - jun.yaw), v = min(.26, d * .8), w = cl(a * .7, -.26, .26), e = 1 - exp(-dt * 2.5); m.v = (m.v || 0) + (v - (m.v || 0)) * e; m.w = (m.w || 0) + (w - (m.w || 0)) * e; const nx = d > .004 ? jun.x + dx / d * min(d, m.v * dt) : jun.x, nz = d > .004 ? jun.z + dz / d * min(d, m.v * dt) : jun.z, ny = jun.yaw + m.w * dt, g0 = gapAt(jun.x, jun.z, jun.yaw), g = gapAt(nx, nz, ny); if (g > .62 || g >= g0 - 1e-5) { jun.x = nx; jun.z = nz; jun.yaw = ny; } else { m.x = jun.x; m.z = jun.z; m.yaw = jun.yaw; } M.steps(dt); M.fromFeet(); };
  const life = dt => { m.wait -= dt; if (m.foal === 'near' || m.foal === 'nurse') m.wait = max(m.wait, 8); if (m.wait < 0 && !m.quiet) { m.wait = R(26, 70); const p = POST[Math.floor(R(POST.length))]; if (gapAt(...p) > .7) [m.x, m.z, m.yaw] = p; } if ((m.for -= dt) > 0) return; const lies = m.foal === 'lie', r = R(); if (m.foal === 'nurse') look(r < .5 ? 'rump' : r < .75 ? 'gaze' : 'doze', R(5, 11)); else if (lies) look(r < .24 ? 'nuzzle' : r < .5 ? 'gaze' : r < .72 ? 'hay' : r < .85 ? 'you' : 'doze', R(6, 15), R(.3, 1.35)); else look(r < .16 ? 'nuzzle' : r < .52 ? 'gaze' : r < .74 ? 'hay' : r < .88 ? 'you' : 'rest', R(4, 10), R(.2, 1.1)); };
  m.look = look; m.spot = spot; m.gapAt = gapAt; m.put = () => { [m.x, m.z, m.yaw] = POST[0]; M.put(m.x, m.z, m.yaw); m.head = 'rest'; m.for = 0; M.wr = 0; m.wait = R(30, 60); };
  m.upd = dt => { m.t += dt; jun.sp = 0; jun.dnT = 0; if (!m.quiet || m.foal) life(dt); step(dt); const e = r => 1 - exp(-dt * r), t = m.t, h = m.head, p = M.p, W3 = M.want ??= { p: V(), d: V(), wd: .4 }; let wr = 0, sp = 3.2, ear = .4, a = [0, 0, 0, 0, 0, 0, 0], rate = 1.5, jaw = 0;
    const fd = facing(M, bon.x + sin(bon.yaw) * .3, bon.y + F.Hd.y * .8, bon.z + cos(bon.yaw) * .3, G); let gy = cl(fd.x, -1.5, 1.5), ge = fd.y;
    /* contact: the muzzle goes to a place */
    if (h === 'nuzzle' || h === 'rump') { wr = 1; const lick = h === 'nuzzle', s = sin(t * (lick ? 5.6 : 2.2)), u = lick ? m.u + sin(t * .37) * .10 + s * .045 : .16 + sin(t * .4) * .10; spot(u, lick ? .050 - .014 * s : .052 + .02 * sin(t * .9), T); F.push = lick ? s : 0; M.into(T.x, T.y, T.z, T); D.set(T.x * .7, -1, .5).normalize(); if (!lick) D.set(.25, -.55, -.5).normalize(); sp = 4.2; jaw = lick ? .035 + .035 * s : .01; ear = .7; M.want.wd = lick ? .4 : .2; }
    else if (h === 'hay') { wr = 1; M.into(HAY[0] + sin(t * .41) * .10, jun.y + .15 + .035 * sin(t * 1.3), HAY[1] + sin(t * .57) * .08, T); D.set(T.x * .3, -.95, .25).normalize(); M.want.wd = .4; sp = 2.2; jaw = .045 + .045 * sin(t * 6.3); ear = .15; }
    /* carriage: angles, with the weight of the head always moving a little */
    else if (h === 'gaze') { a = [.42 - .15 * sm(.6, 1.2, F.Hd.y), gy * .36, .16, gy * .34, .06 - cl(ge, -.8, .3) * .22, gy * .30, 0]; ear = .9; }
    else if (h === 'you') { const q = facing(M, W.eye.x, W.eye.y, W.eye.z, G), y = cl(q.x, -1.5, 1.5); a = [-.02, y * .36, .0, y * .34, -.05, y * .30, 0]; ear = 1; rate = 1.9; }
    else if (h === 'doze') { a = [.46, .05 * sin(t * .2), .16, .04, .05, .03, 0]; ear = 0; rate = .8; }
    else a = [.08, .10 * sin(t * .17), .02, .05, .02, .12 * sin(t * .21), 0];
    jun.sleepy = (jun.sleepy || 0) + ((h === 'doze' ? .62 : 0) - (jun.sleepy || 0)) * e(1); M.ear.fwd += (ear - M.ear.fwd) * e(3); m.jaw = (m.jaw || 0) + (jaw - (m.jaw || 0)) * e(9);
    for (let j = 0; j < 7; j++) m.a[j] += (a[j] - m.a[j]) * e(rate); if (wr) { if (M.wr < .02) { m.q.copy(M.Mz); m.d.copy(M.Mz).sub(M.Hd).normalize(); } m.q.lerp(T, e(sp)); m.d.lerp(D, e(sp)).normalize(); W3.p.copy(m.q); W3.d.copy(m.d); } M.wr += (wr - M.wr) * e(wr ? 2 : 1.5); if (!wr && M.wr < .01) M.wr = 0;
    /* what she was asked: a treat, a nod, a low rumble */
    let n1 = 0, hd = 0, jw = 0; if (jun.act) { const s = jun.actT; if (jun.act === 'eat') { const q = bump(s, 0, 2.6); jw = .09 * (1 + sin(s * 14)) * q; hd = .10 * q; } else if (jun.act === 'nod') { n1 = sin(s * 8) * .12 * bump(s, 0, 1.6); hd = sin(s * 8 + .6) * .08 * bump(s, 0, 1.6); } else { const q = bump(s, 0, 1.3); hd = sin(s * 38) * .008 * q; jw = .05 * q; } }
    const w = .9 - .5 * M.wr; p.p1 = m.a[0] + n1 + .035 * sin(t * .43) * w; p.y1 = m.a[1] + .03 * sin(t * .31 + 1) * w; p.p2 = m.a[2]; p.y2 = m.a[3]; p.ph = m.a[4] + hd + .04 * sin(t * .57 + 2) * w; p.yh = m.a[5] + .04 * sin(t * .37) * w; p.rh = m.a[6]; p.jaw = m.jaw + jw;
    /* the trunk follows the neck: she leans into a long reach */
    { const y = wr ? atan2(W3.p.x, max(.1, W3.p.z - .5)) : m.a[1] * 1.2, lo = wr ? cl(1.1 - W3.p.y) : m.a[0] * .3; m.bd = (m.bd || 0) + (cl(y, -1, 1) * .20 * (.4 + lo) - (m.bd || 0)) * e(1.4); m.lo = (m.lo || 0) + (lo - (m.lo || 0)) * e(1.4); p.bend = m.bd; p.yaw = -m.bd * .2; p.hF = M.rest.hF - .035 * m.lo + .004 * sin(t * .7); p.hR = M.rest.hR; p.sp = .05 * m.lo; const rst = sm(-.2, .5, sin(t * .045 + 1)) * (abs(m.v) < .03 ? 1 : 0); m.rs = (m.rs || 0) + (rst - (m.rs || 0)) * e(.8); p.rR = .035 * m.rs; p.x = .02 * m.rs; } };
  return m;
}
