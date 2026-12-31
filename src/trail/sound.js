// What the woods sound like: water that is louder where it falls, hooves on wet stones and hollow planks, and whoever is up in the branches.
import { SFX } from '../audio.js';
import { WIDE } from './plan.js';
const R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
Object.assign(SFX, {
  wade(a, d, t, p) { a.noise(d, t, .16, { dec: 1, g: .42, a: .006, F: [[900 * p, .7, 1], [2600, .8, .5]] }); a.noise(d, t + .05, .30, { a: .04, r: .2, g: .20, F: [[1700, .8, 1]] }); for (let i = 0; i < 4; i++) a.tone(d, t + .06 + R(.26), [R(420, 700), R(900, 1500)], R(.03, .06), { g: .05 }); },
  step_water(a, d, t, p) { SFX.wade(a, d, t, p); }, step_dirt(a, d, t) { a.noise(d, t, .07, { dec: 1, lp: 900, g: .34 }); a.noise(d, t + .02, .06, { dec: 1, g: .07, F: [[2600, 1, 1]] }); a.tone(d, t, [110, 70], .06, { g: .16 }); },
  drink(a, d, t) { for (let i = 0; i < 6; i++) { const q = t + i * .52; a.noise(d, q, .16, { a: .05, r: .08, g: .12, F: [[600, 2, 1], [1500, 3, .5]] }); a.tone(d, q + .16, [240, 150], .07, { g: .16 }); } },
  woodpeck(a, d, t) { let q = t; const n = 13 + Math.floor(R(6)); for (let i = 0; i < n; i++) { q += .052 + i * .0012; const g = .34 * (1 - i / n * .6); a.tone(d, q, [760, 520], .035, { g }); a.noise(d, q, .018, { dec: 1, g: g * .7, F: [[1500, 2, 1]] }); } },
  thrush(a, d, t, p) { const N = [[1950, 2450], [2900, 2550], [2300, 3100, 2700], [3300, 3900, 3500]]; let q = t; for (const i of [0, 1 + Math.floor(R(2)), 3]) { const f = N[i].map(v => v * p), l = .20 + R(.08); a.tone(d, q, f, l, { g: .10, a: .02, hold: .6 }); a.tone(d, q + .012, f.map(v => v * 1.335), l, { g: .05, a: .02, hold: .6 }); q += l + .05; } for (let i = 0; i < 6; i++) a.tone(d, q + i * .045, [4300 * p, 4800 * p], .035, { g: .035 }); },
  whippoor(a, d, t, p) { for (let k = 0; k < 5; k++) { const q = t + k * .82; a.tone(d, q, [1250 * p, 1500 * p, 1150 * p], .14, { g: .11, a: .02, hold: .5 }); a.tone(d, q + .20, [1300 * p, 1150 * p], .10, { g: .06, a: .01 }); a.tone(d, q + .34, [1350 * p, 2050 * p, 2250 * p], .24, { g: .13, a: .03, hold: .6 }); } },
});
/* running water: a loop made of a couple of thousand little bubbles over a hush of noise, and a second, heavier hush for the falls */
export class Water {
  constructor(S) { const x = this.x = S.x, sr = 22050, L = 7, b = x.createBuffer(1, sr * L, sr), y = b.getChannelData(0); for (let i = 0; i < 1500; i++) { const o = Math.floor(R(sr * L)), f = 330 * Math.pow(2, R(2.3)), l = Math.floor(sr * R(.012, .05)), g = R(.2, 1) ** 2 * .5, up = R(.1, .9); let ph = 0; for (let j = 0; j < l; j++) { ph += 6.283 * f * (1 + up * j / l) / sr; y[(o + j) % y.length] += Math.sin(ph) * g * Math.sin(3.1416 * j / l) ** 2; } }
    const loop = (buf, rate, F) => { const s = x.createBufferSource(), g = x.createGain(), p = x.createStereoPanner(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; let q = s; for (const [ty, f, Q] of F) { const k = x.createBiquadFilter(); k.type = ty; k.frequency.value = f; k.Q.value = Q; q.connect(k); q = k; } g.gain.value = 0; q.connect(p); p.connect(g); g.connect(S.ambB); s.start(0, R(2)); g.pan = p.pan; return g; };
    this.bub = loop(b, 1, [['lowpass', 3800, .4]]); this.hush = loop(S.nb, .8, [['bandpass', 1300, .5], ['lowpass', 3200, .4]]); this.roar = loop(S.pb, 1, [['bandpass', 520, .4], ['lowpass', 2400, .4]]); }
  set(b, h, r, pan) { const t = this.x.currentTime; for (const [n, v] of [['bub', b], ['hush', h], ['roar', r]]) { this[n].gain.setTargetAtTime(v, t, .25); this[n].pan.setTargetAtTime(pan, t, .3); } }
}
export function trailSound(W, T) {
  T.Water = Water; const C = T.plan.C, P = W.p; let w = null, due = 6, slow = 0, n = null, nf = 0; const fall = C.fall;
  return (t, dt) => { const S = W.snd; if (!S?.x || S.x.state !== 'running') return; if (!T.on) { if (w && slow !== -1) { w.set(0, 0, 0, 0); slow = -1; } return; } w ??= new Water(S); if (slow === -1) slow = 0;
    if ((slow -= dt) <= 0) { slow = .12; n = null; let b = 1e9; for (let i = 0; i < C.length; i += 3) { const e = Math.hypot(C[i].x - P.x, C[i].z - P.z); if (e < b) { b = e; n = C[i]; } } nf = Math.hypot(fall.x - P.x, fall.z - P.z); const near = 1 / (1 + Math.pow(Math.max(0, b - WIDE) / 5.5, 1.7)), f = 1 / (1 + Math.pow(nf / 7, 1.8)), q = nf < b * 1.6 ? fall : n, dx = q.x - P.x, dz = q.z - P.z, d = Math.max(2.5, Math.hypot(dx, dz)), pan = Math.max(-.6, Math.min(.6, (dx * Math.cos(P.yaw) - dz * Math.sin(P.yaw)) / d * .7)), ice = W.season === 'winter' ? .55 : W.season === 'spring' ? 1.25 : 1; w.set(.115 * near * ice, .040 * near * ice, .20 * f * ice, pan); }
    if ((due -= dt) < 0) { due = R(7, 17); if (W.wx.rain > .3) return; const at = { x: P.x + R(-26, 26), y: P.y + 7, z: P.z + R(-26, 26) }, day = W.time === 'day' || W.time === 'gold', win = W.season === 'winter', p = R(.94, 1.06), r = R(); if (day) W.sfx(r < .34 ? 'woodpeck' : win ? 'chirp' : W.time === 'gold' || r > .7 ? 'thrush' : 'songbird', .9, { at, p }); else if (r < .45) W.sfx('hoot', .8, { at, p }); else if (!win) W.sfx(W.time === 'dusk' ? r < .75 ? 'thrush' : 'whippoor' : 'whippoor', .7, { at, p }); }
  };
}
