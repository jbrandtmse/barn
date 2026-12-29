// Halloween out of doors: carved pumpkins with candles in them, one to carve yourself, ghosts of cheesecloth, a pot of candy.
import { V } from '../kit.js';
import { LITE } from '../core.js';
import { terrain } from '../land.js';
import { F0 } from '../house.js';
import * as J from './fallpumpkin.js';
import { groundGlow, groundMist } from './fallglow.js';
import * as X from './fallprops.js';
import { carving } from './fallcarve.js';
import * as P from '../props.js';
const R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const paint = g => { const c = g.attributes.color.array; return { keep: 1, g: (x, y, z, i) => [c[i * 3], c[i * 3 + 1], c[i * 3 + 2]] }; };

export async function halloween(W, ani) {
  const k = W.kit, H = W.house, sites = []; J.jackMaterials(); X.artMaterial(); X.gauzeMaterial();
  const ty = (x, z) => terrain(x, z), gy = (x, z) => W.ground_(x, z, ty(x, z) + .9), block = (x, z, r, y0, y1) => { const c = { x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0, y1, dyn: 1, off: 1, season: 'fall' }; k.colliders.push(c); W.dyn.push(c); };
  const site = (x, z, far, fn) => { const g = k.fresh().detached(fn); W.scene.add(g); sites.push({ g, x, z, far }); return g; };

  /* ---------------------------------------------------------------- the lanterns */
  // [x, z, which way it looks (0: down the drive), radius, face, height ratio, how high above the ground, colour]. In the order a visitor passes them
  const OR = 0xd9691c, DK = 0xc9560f, YE = 0xe07f22, CR = 0xe9dfc4, barn = [
    [2.42, 25.7, -.55, .165, 'sweet', .80, .30, YE], [-2.45, 21.4, .45, .175, 'wink', .92, .34, OR], [2.45, 19.5, -.42, .185, 'jolly', .84, .26, DK, 1], [-2.45, 19.1, .40, .155, 'stars', .86, .30, CR],
    [-2.98, 16.82, .22, .185, 'surprised', 1.02, 0, OR], [-3.86, 16.24, .16, .205, 'friendly', .82, .80, OR], [-3.34, 16.26, .10, .140, 'cat', .88, .80, YE], [-4.32, 17.08, .30, .235, 'horse', .90, 0, DK],
    [2.98, 16.84, -.22, .180, 'zigzag', .96, 0, YE, 1], [3.37, 16.24, -.12, .200, 'goofy', .84, .80, OR], [3.90, 16.26, -.22, .145, 'owl', .94, .80, DK], [4.36, 17.06, -.30, .225, 'tooth', .80, 0, OR], [10.5, 8.4, -.5, .105, 'friendly', .84, 9, OR]];
  const post = W.kit.posts.reduce((b, p) => { const d = Math.hypot(p[0] - 10.5, p[2] - 8.4); return d < b[0] ? [d, p] : b; }, [9, null])[1]; // the corral post nearest to that
  let id = 0; const lay = (L, base, at) => L.filter(q => !(LITE && q[8])).map(([x, z, a, r, f, sq, up, c]) => { const S = J.shape({ r, sq, seed: id * 1.7 + 1, n: 10 + id % 4, a0: (id % 3) * .25 }), F = J.FACES[f](), p = at(x, z, a, up, r); return { ...p, S, F, f, id: base + id++, c, r }; });
  const build = (q, L) => { for (const l of L) { const o = { id: l.id, c: l.c, pale: l.c === CR, fine: /owl/.test(l.f) ? 1.3 : /cat|stars|horse/.test(l.f) ? 1.2 : .95 }; q.at(l.x, l.y + l.S.foot - .006, l.z, l.yaw, () => { for (const m of [J.shell(l.S, l.F, o), J.lid(l.S, o)]) { const g = J.toGeo(m); q.add(g, 'jack', paint(g)); } }); } };
  const LB = lay(barn, 0, (x, z, a, up, r) => up > 5 ? { x: post[0], z: post[2], y: post[1], yaw: a, up: post[1] - ty(post[0], post[2]) } : { x, z, y: up > .5 ? ty(Math.sign(x) * 3.6, 16.2) + up : gy(x, z) + up, yaw: a, up }); id = 0;
  const porch = [[.55, 8.02, .20, .165, 'friendly', .84, 0, YE], [3.16, 8.32, -.25, .185, 'goofy', .90, 0, OR], [.36, 7.02, .30, .20, 'cat', .82, 0, DK], [4.95, 7.30, -.08, .105, 'tooth', .86, 1.585, OR, 1], [9.05, 20.78, 3.24, .19, 'surprised', .94, .46, OR]];
  const step = z => z > 8.12 ? .28 : z > 7.80 ? .45 : z > 7.48 ? .62 : .705, LH = lay(porch, 20, (x, z, a, up) => { const p = H.wp(x, 0, z), g = z > 10 ? ty(p.x, p.z) - H.y0 + up : up || step(z); return { x: p.x, z: p.z, y: H.y0 + g, yaw: a + H.yaw, up: z > 10 ? up : g - (ty(p.x, p.z) - H.y0) > .5 && z < 7.6 ? g - .1 : 0, k: z > 10 ? 0 : 1, lx: x, lz: z }; });
  const ST = V(4.02, ty(4.02, 18.35), 18.35), SY = -.62, inHouse = (q, f) => { const m = q.m; q.m = H.m.clone(); f(q); q.m = m; };
  site(0, 18, 95, q => { build(q, LB); for (const l of LB) if (l.up > 0 && l.up < .5) q.at(l.x, l.y - l.up, l.z, l.id * 1.3, () => X.logRound(q, l.r * .92, l.up + .002)); q.at(ST.x, ST.y, ST.z, SY, () => X.carvingStump(q, P)); });
  site(LH[0].x, LH[0].z, 70, q => { build(q, LH); for (const l of LH) if (l.lz > 10) q.at(l.x, l.y - l.up - .02, l.z, 2, () => X.logRound(q, .20, l.up + .022)); { const c = LH.find(l => l.f === 'cat'); q.at(c.x, c.y + c.S.foot + c.S.at(0, .42)[1] + .024, c.z, c.yaw + .4, () => q.at(-.006, 0, -.012, 0, () => X.witchHat(q, c.r * .86), 1, -.10, .13)); } inHouse(q, () => { q.at(3.40, F0 - .015, 4.88, .04, () => X.candyPot(q, P)); q.at(.012, 1.586, 7.30, 0, () => X.porchWeb(q, .46)); X.batString(q, [.2, 3.06, 7.42], [3.5, 3.06, 7.42], .17, LITE ? 7 : 9);
    q.at(4.6, 0, 4.451, 0, () => { q.at(-.20, 1.575, 0, 0, () => X.paperCat(q, .44)); for (const [x, y, s, a] of [[.22, 2.64, .15, .2], [-.24, 2.86, .10, -.25], [.10, 2.93, .075, .1], [.24, 1.98, .11, -.15]]) X.bat(q, x, y, 0, s, { flat: 1, rz: a }); }); for (const [w, L] of [[-4.4, [[-.20, 2.70, .14, .2], [.22, 2.48, .11, -.2], [.05, 2.92, .08, .1]]], [-2.0, [[.18, 2.76, .15, -.15], [-.25, 2.55, .10, .25], [-.10, 1.90, .13, .1]]]]) q.at(w, 0, 4.921, 0, () => { for (const [x, y, s, a] of L) X.bat(q, x, y, 0, s, { flat: 1, rz: a }); }); }); });
  block(ST.x, ST.z, .42, ST.y, ST.y + 1); { const c = { x0: 3.14, x1: 3.68, z0: 4.5, z1: 5.12, y0: F0, y1: F0 + .9, off: 1, season: 'fall' }; H.ocol.push(c); W.dyn.push(c); }
  // ghosts: three in the old oak, on the limb with the tire swing, and two small ones at the ends of the porch
  { const o = [.795, -.606], b = [W.oak.x, W.oak.z], hang = (a, y, s, l, r) => [b[0] + o[0] * a - o[1] * s, y, b[1] + o[1] * a + o[0] * s, l, r]; site(b[0], b[1], 90, q => [hang(1.42, 4.58, .03, 1.28, 1.05), hang(3.52, 4.80, -.12, 1.78, .92), hang(4.26, 5.02, -.10, 1.38, 1.12)].forEach(([x, y, z, l, r], i) => X.ghost(q, i, x, y, z, [.75, 1.1, .5][i], r, l))); site(LH[0].x, LH[0].z, 60, q => [[-1.95, 6.80, .15, 3], [6.22, 6.78, -.2, 5]].forEach(([x, z, a, i]) => { const p = H.wp(x, 3.13, z); X.ghost(q, i, p.x, p.y, p.z, a + H.yaw, .66, .34); })); }
  const stump = carving(W, ST, SY, V(ST.x - .75, ST.y + .95, ST.z + 1.0));
  for (const l of LB) if (!(l.up > .5)) block(l.x, l.z, l.r * .85, l.y - .2, l.y + l.r * 1.7); for (const l of LH) if (l.lz < 7.2 || l.lz > 7.5) block(l.x, l.z, l.r * .75, l.y - .3, l.y + l.r * 1.7);
  const spill = groundGlow([...LB, ...LH], gy); W.scene.add(spill);
  const mist = groundMist([{ x: 0, z: 20.6, w: 19, d: 10 }, { ...(p => ({ x: p.x, z: p.z }))(H.wp(2, 0, 11.4)), w: 14, d: 6.5, a: H.yaw }], [...LB, ...LH].filter(l => l.up < 1), ty); W.scene.add(mist);
  // real light, one lamp to a cluster
  const flick = s => t => (.90 + .07 * Math.sin(t * 8.7 + s) * Math.sin(t * 6.1 + s) + .05 * Math.sin(t * 21 + s)) * (1 + .5 * Math.exp(-((J.GLOW.uWalk.value - s) ** 2) * .5)), lamps = [[-3.7, .75, 17.45, 5, 3.0], [3.7, .75, 17.45, 9, 3.0]].map(([x, y, z, s, p]) => W.rig.add({ name: 'pumpkins', x, y: ty(x, z) + y, z, color: 0xff8a34, power: p, r: 4.6, gi: 0, on: false, far: 48, flick: flick(s) })); { const p = H.wp(1.9, 1.15, 8.75); lamps.push(W.rig.add({ name: 'pumpkins', x: p.x, y: p.y, z: p.z, color: 0xff8a34, power: 2.4, r: 4.6, gi: 0, on: false, far: 40, flick: flick(21) })); }

  /* ---------------------------------------------------------------- through the year and the day */
  const fall = () => W.season === 'fall', dark = () => fall() && W.night;
  W.looks.push(() => { const n = dark(); J.GLOW.uJack.value = n ? 1 : 0; J.GLOW.uWalk.value = -99; for (const L of lamps) L.on = n; for (const s of sites) s.g.visible = fall(); spill.visible = n; mist.visible = n; });
  let magic = R(25, 50), run = null, hoot = R(20, 60); const c = W.cam.position; W.updates.push((t, dt) => { if (!fall()) return; for (const s of sites) s.g.visible = Math.hypot(c.x - s.x, c.z - s.z) < s.far; if (!W.night) return; mist.userData.k.value = .30 * (1 - .75 * W.wx.wind) * (1 - .6 * W.wx.rain);
    // now and then something nobody can see goes by, and the candles bow to it one after another
    if ((hoot -= dt) < 0) { hoot = R(45, 130); W.sfx('hoot', .5, { at: { x: W.oak.x, y: 7, z: W.oak.z }, p: .92 }); }
    if (run) { const i0 = Math.floor(run.u + .4); run.u += dt * 2.3; J.GLOW.uWalk.value = run.u; if (Math.floor(run.u + .4) > i0) { const l = [...LB, ...LH].find(l => l.id === i0 + 1); if (l) { W.burst(LITE ? 3 : 6, l.x, l.y + l.r * 1.7, l.z, { kind: 2, c: 0xffa040, w: l.r * .3, h: .02, v: .10, up: .75, g: -.12, drag: .8, l: 1.5, s0: .011, s1: .002, a: 1 }); W.burst(LITE ? 1 : 3, l.x + .2, l.y + .10, l.z + .25, { kind: 1, c: [0xc8601c, 0xb8401a, 0xd89a2a][l.id % 3], w: .18, h: .05, v: .5, up: .9, g: .7, drag: .9, wind: .5, l: 2.6, s0: .05, s1: .05, a: .9, spin: 6 }); } } if (run.u > run.end) { run = null; J.GLOW.uWalk.value = -99; magic = R(70, 150); } } else if ((magic -= dt) < 0) { const near = Math.hypot(c.x, c.z - 19) < 16 ? 0 : Math.hypot(c.x - LH[0].x, c.z - LH[0].z) < 14 ? 20 : -1; if (near < 0 || W.house.in || W.inside) { magic = 8; return; } run = { u: near - 2.5, end: near + (near ? 5 : 13) + 2.5 }; W.sfx('hush', .55); if (Math.random() < .4) setTimeout(() => dark() && W.sfx('giggle', .16, { p: 1.2 }), 5200); } });
  /* ---------------------------------------------------------------- candy */
  { let n = 0; const p = H.wp(3.40, F0 + .60, 4.98), C = [['One piece', 'butterscotch', 'Exactly as instructed. The scarecrow approves.'], ['A second piece', 'caramel', 'Nobody saw. The pumpkin by the steps was looking the other way, out of politeness.'], ['Three', 'peppermint', 'Down in the garden a straw hat turned a little. It was probably the wind.'], ['Four', 'something purple', 'Mr. Buttons has run out of fingers and started on the crows.'], ['Five', 'root beer', 'The crows have told everybody.'], ['Six', 'cinnamon', 'Emmett had his eye on that one. He is an emu. He will get over it.'], ['Seven', 'salt water taffy', 'At this point you may as well call it supper.'], ['Eight', 'the good kind', '“Take one” was only ever a suggestion. Happy Halloween.']];
    W.inter.push({ at: () => p, r: 1.75, pri: .15, verb: 'Candy', when: () => fall() && !H.in, label: () => n ? 'Take another piece of candy' : 'Take a piece of candy', act: () => { const c = C[n % 8]; n++; W.sfx('rustle', .5); setTimeout(() => W.sfx('munch', .16), 700); W.burst(5, p.x, p.y, p.z, { kind: 3, c: [0xe8701c, 0x7a3aa8, 0x3f9a3a, 0xd8242c, 0xf0b81c][n % 5], w: .05, v: .3, up: 1.4, g: 5, l: .8, s0: .018, s1: .016, a: 1, floor: p.y - .1 }); W.card(...c, 6); } }); W.looks.push(() => { n = 0; }); }
  W.hal = { stump, LB, LH, go: () => { magic = 0; }, sites, lamps };
}
