// Bandit's other job. When something wild is about he stops, stares and says so, very quietly, and waits for you to look.
import * as THREE from 'three';
import { SFX } from '../audio.js';
import { terrain } from '../land.js';
import { peek } from '../wild/prowl.js';
const R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), wrap = a => { while (a > Math.PI) a -= 6.283185; while (a < -Math.PI) a += 6.283185; return a; }, ease = t => t * t * (3 - 2 * t), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
Object.assign(SFX, {
  woof(a, d, t, p) { a.voice(d, t, .13, { f: [190, 250, 150], p, br: .8, dist: 1.7, F: [[380, 2.2, 1.2], [820, 3, .45]], a: .02, r: .10, g: .40 }); }, // through closed lips: a word to you, not to them
  whine(a, d, t, p) { a.voice(d, t, .42, { f: [620, 760, 690], p, br: .3, dist: .4, F: [[760, 4, .8], [1700, 5, .3]], a: .12, r: .16, g: .10 }); } });

/* r: how far off he notices; h: where to look on the animal; s: how much of the view it should fill */
const LINES = {
  bears: ['He is standing very close to your leg. This is for your protection, not his.', 'He has done the arithmetic on this one and would like to watch from here.'],
  fox: ['They have an arrangement. He looks at the henhouse, he looks at the fox, and the fox goes around.', 'She knows he has seen her. He knows she knows. Nobody runs.'],
  deer: ['One paw up, tail straight out. That is collie for “nobody move.”', 'He would like it noted that he saw them first.', 'He could go and count them properly, but he has been asked not to.'],
  raccoons: ['He knows exactly who tipped over the trash can on Thursday.', 'He has names for all of them, and none of them are nice.'],
  rabbits: ['He has been spoken to about the rabbits. He is only pointing.', 'If they hold still they are not there. He is not so sure.'],
  squirrels: ['Five years of squirrels, and he has never caught one. He remains hopeful.', 'The squirrel started it. The squirrel always starts it.'],
  chipmunks: ['It went down that hole once and he waited an hour. It came up behind him.', 'Very small. Very fast. Very much on his list.'],
  hawk: ['He cannot do anything about the sky. It bothers him.', 'He is keeping an eye on it, and the hens are keeping an eye on him.'],
  geese: ['He has counted them twice, the way he counts the sheep.', 'They are only stopping over. He has not been told.'],
  heron: ['He has been told it is a bird. He thinks it is a fence post with plans.', 'They have both been holding still for a while now. Bandit blinked first.', 'It has not moved since Tuesday, as far as he can tell. He respects that.'],
  turtles: ['He has counted five. One of them is on top of another one, so he counted again.', 'They have not moved. He finds this suspicious.', 'You cannot herd them. He has thought about it from every side.'],
  frogs: ['It was a leaf. Then it blinked.', 'Very small, very green, and it was here a moment ago.'],
  mustangs: ['He herds. They do not get herded. He has decided to call it a draw.', 'He knows a horse when he sees one. These ones do not know a dog.'],
  turkeys: ['Somebody left the gate open on some very large chickens. It was not him.', 'The big one is doing the thing with his tail. Bandit has decided not to take it personally.', 'He tried to count them. They tried to count him.'] };
const NAME = { bears: 'the bears', fox: 'the fox', deer: 'the deer', raccoons: 'the raccoons', rabbits: 'a rabbit', squirrels: 'a squirrel', chipmunks: 'a chipmunk', hawk: 'the hawk', geese: 'the visiting geese', heron: 'the heron', turtles: 'the turtles', frogs: 'a frog', turkeys: 'the wild turkeys', mustangs: 'the wild horses' };

export async function lookout(W, ani) {
  // what stands about on the farm and hides things: firs down to the ground, crowns on a bare trunk
  const [NEAR, OUT] = [0, 1].map(k => W.trunks.filter(t => (t[3] || 0) === k).map(([x, z, r]) => { const y = terrain(x, z); return r < .23 ? { x, z, y, r: 2.0, lo: 1.5, hi: 4.4 } : r >= .4 ? { x, z, y, r: 9.5 * r, lo: 8 * r, hi: 24 * r } : { x, z, y, r: 8.6 * r, lo: .3, hi: 36 * r, fir: 1 }; })); // the farm's trees, and the ones along the trail
  const leafy = (x0, y0, z0, x1, y1, z1) => { const dx = x1 - x0, dz = z1 - z0, L = dx * dx + dz * dz || 1e-6; for (const t of W.trail.on ? OUT : NEAR) { const u = ((t.x - x0) * dx + (t.z - z0) * dz) / L; if (u < .02 || u > .995) continue; const d = Math.hypot(x0 + dx * u - t.x, z0 + dz * u - t.z), h = y0 + (y1 - y0) * u - t.y; if (h < -1 || h > t.hi) continue; if (t.fir ? d < Math.max(.3, t.r * (1 - h / t.hi)) : h > t.lo ? d < t.r * (W.season === 'winter' ? .25 : .9) : d < .34) return true; } return false; };
  const dog = W.dog, P = W.p, H = W.house, own = dog.upd, bun = W.beasts.find(b => b.id === 'bunny'), v3 = V(), up = b => b && b.vis && (!b.root || b.root.visible);
  const FAM = [
    { k: 'bears', r: 44, h: .75, s: 2.6, all: () => W.season === 'winter' ? [] : [W.bears.mom, ...W.bears.cubs] },
    { k: 'fox', r: 46, h: .32, s: 1.5, all: () => W.fox.st === 'away' ? [] : [W.fox.b] },
    { k: 'deer', r: 62, h: .85, s: 2.2, all: () => W.deer.all.filter(b => b.on && b.st !== 'flee') },
    { k: 'raccoons', r: 28, h: .2, s: .9, all: () => W.gang.B.filter(b => b.on) },
    { k: 'rabbits', r: 24, h: .10, s: .6, all: () => [...W.rabbits.filter(b => !b.hid), ...(bun?.home ? [bun] : [])] },
    { k: 'squirrels', r: 17, h: .12, s: .6, all: () => W.squirrels.filter(b => !b.hid) },
    { k: 'chipmunks', r: 9, h: .06, s: .4, all: () => (W.chips || []).filter(b => !b.hid) },
    { k: 'hawk', r: 75, h: 0, s: 2.2, sky: 1, all: () => W.sky.hawk ? [W.sky.hawk] : [] },
    { k: 'geese', r: 30, h: .4, s: 1.8, all: () => W.sky.visit?.B.filter(b => b.st === 'swim') || [] },
    { k: 'heron', r: 40, h: .8, s: 1.9, all: () => W.heron?.all.filter(b => b.st === 'stand') || [] },
    { k: 'turtles', r: 20, h: .06, s: 1.2, near: 4, all: () => W.pondlife?.turtles?.all.filter(b => b.st === 'bask') || [] },
    { k: 'frogs', r: 9, h: .04, s: .45, near: 2.6, all: () => W.pondlife?.frogs?.all.filter(b => b.st === 'sit') || [] },
    { k: 'turkeys', r: 48, h: .5, s: 1.8, all: () => W.turkeys?.spot() || [] },
    { k: 'mustangs', r: 58, h: 1.3, s: 3.2, all: () => W.band?.spot() || [] }];
  for (const F of FAM) { F.cool = R(0, 10); F.was = false; F.n = 0; }
  const A = W.lookout = { st: 'off', F: null, b: null, t: 0, k: 0, rest: 20, praise: 0, FAM };
  // can you see it from where you stand? hills, the barn and the house get in the way
  const clear = (b, h) => { const y0 = P.y + 1.55, y1 = b.y + h; for (let i = 1; i < 16; i++) { const u = i / 16, x = P.x + (b.x - P.x) * u, z = P.z + (b.z - P.z) * u, y = y0 + (y1 - y0) * u; if (terrain(x, z) > y + .12) return false; if (Math.abs(x) < 7.2 && Math.abs(z) < 15.2 && y < 8) return false; if (y < H.y0 + 7) { const l = H.loc(x, z); if (l.x > -7 && l.x < 11.8 && l.z > -5 && l.z < 5) return false; } } return !leafy(P.x, y0, P.z, b.x, y1, b.z); };
  // a hawk goes round and round: will it still be in the open a few seconds from now?
  const soon = b => { const S = b.st; if (!S || S.mode !== 'soar' || !S.r) return false; const a0 = Math.atan2(b.x - S.cx, b.z - S.cz), R0 = Math.hypot(b.x - S.cx, b.z - S.cz), w = (S.dir || 1) * (S.v || 9) / Math.max(6, S.r); for (const q of [-1, 1]) for (const t of [1.5, 3, 5]) { const a = a0 + q * w * t; if (!clear({ x: S.cx + Math.sin(a) * R0, y: b.y, z: S.cz + Math.cos(a) * R0 }, 0)) return false; } return true; };
  const flat = b => Math.hypot(b.x - P.x, b.z - P.z), spot = F => { let q = null, m = F.r; for (const b of F.all()) if (up(b)) { const d = flat(b); if (d < m && clear(b, F.h) && (!F.sky || soon(b))) { m = d; q = b; } } return q; };
  const free = () => !W.inside && !H.in && !W.ride && !(W.sit?.step) && P.y - dog.y < 1.4 && Math.abs(dog.y - P.y) < 1.4 && !(W.t < W.busyT) && !['sparkler', 'melon'].includes(W.hand), solid = (x, z) => W.hit(x, z, dog.y, .22, true);
  // out in front of you, a little toward it, so that you see him see it
  const stand = () => { const f = P.yaw + Math.PI, a = wrap(Math.atan2(A.b.x - P.x, A.b.z - P.z) - f); for (const r of [2.5, 1.9, 1.4]) for (const c of [cl(a, -.30, .30), cl(a, -.15, .15), cl(a, -.8, .8), 0]) { const x = P.x + Math.sin(f + c) * r, z = P.z + Math.cos(f + c) * r; if (!solid(x, z) && !solid((x + P.x) / 2, (z + P.z) / 2) && Math.abs(W.ground_(x, z, P.y) - P.y) < .8) return [x, z]; } return [dog.x, dog.z]; };
  const begin = (F, b) => { Object.assign(A, { st: 'heed', F, b, t: 0, tot: 0, said: 0, glance: R(2, 3.4), looked: 0, paw: Math.random() < .5 ? 'L' : 'R', lx: P.x, lz: P.z }); W.visits[F.k]?.hold(30); }, end = (rest = R(45, 85)) => { if (A.F) A.F.cool = A.F.sky ? R(280, 420) : R(150, 240); A.st = 'off'; A.rest = rest; dog.idle = 0; };
  W.looks.push(() => { A.st = 'off'; A.k = 0; A.rest = R(6, 14); A.praise = 0; for (const F of FAM) { F.cool = R(0, 6); F.was = false; } });
  dog.upd = dt => {
    const on = A.st !== 'off'; A.k = cl(A.k + (A.st === 'point' ? dt / .55 : -dt / .4)); A.praise = Math.max(0, A.praise - dt); if (!on) return own(dt);
    const b = A.b, d = Math.hypot(P.x - dog.x, P.z - dog.z); A.t += dt; A.tot += dt; if (!free() || d > 14 || !up(b) || flat(b) > A.F.r * 1.25 || A.F.k !== 'hawk' && b.st === 'flee') { end(8); return own(dt); }
    const want = Math.atan2(b.x - dog.x, b.z - dog.z), away = Math.hypot(b.x - dog.x, b.z - dog.z), py = cl(Math.atan2(b.y + A.F.h - dog.y - .55, away), -.4, .85), e = Math.min(1, dt * 5), face = (r = 4) => { const a = wrap(want - dog.yaw); dog.yaw += cl(a * 4, -r, r) * dt; dog.sp += ((Math.abs(a) > .12 ? .45 : 0) - dog.sp) * Math.min(1, dt * 8); return Math.abs(a) < .12; };
    dog.happy += (0 - dog.happy) * e; dog.sit += (0 - dog.sit) * Math.min(1, dt * 6); dog.alert = 1; dog.dnT = 0; dog.go = 0; dog.vel ??= 0;
    if (A.st === 'heed') { // mid stride: head up, and still
      dog.hx += (cl(wrap(want - dog.yaw), -1.15, 1.15) - dog.hx) * e; dog.hy += (py * .8 - dog.hy) * e; dog.sp += (0 - dog.sp) * e; dog.vel = 0; if (A.t > .55 && !A.said) { A.said = 1; ani.say(dog, 'woof', .9); } if (A.t > .95) { A.t = 0; const f = Math.abs(wrap(Math.atan2(dog.x - P.x, dog.z - P.z) - P.yaw - Math.PI)); if (d > 1.5 && d < 3.4 && f < .32) A.st = 'turn'; else { const [x, z] = stand(); A.st = 'go'; ani.to(dog, x, z); } } }
    else if (A.st === 'go') { const at = ani.walk(dog, dt, cl(d * .8, .9, 2.6), { turn: 5, tol: .25, back: 0, hit: solid }); dog.hx += (0 - dog.hx) * e; dog.hy += (0 - dog.hy) * e; dog.dnT = .16; if (at || !dog.tgt || A.t > 4.5) { dog.tgt = null; A.st = 'turn'; A.t = 0; } }
    else if (A.st === 'turn') { dog.hx += (cl(wrap(want - dog.yaw), -.9, .9) - dog.hx) * e; dog.hy += (py * .8 - dog.hy) * e; if (face() || A.t > 2) { A.st = 'point'; A.t = 0; } }
    else { face(1.2); A.glance -= dt; const me = A.glance < 0; if (A.glance < -.9) { A.glance = R(2.6, 5); if (!A.looked && R() < .5) ani.say(dog, R() < .5 ? 'whine' : 'woof', .7); } // back at you, back at it: are you getting this?
      dog.hx += ((me ? cl(wrap(Math.atan2(P.x - dog.x, P.z - dog.z) - dog.yaw), -1.25, 1.25) : 0) - dog.hx) * Math.min(1, dt * 7); dog.hy += ((me ? .5 : py * .85) - dog.hy) * e; if (Math.hypot(P.x - A.lx, P.z - A.lz) > 3.2 && d > 3.4) { A.lx = P.x; A.lz = P.z; const [x, z] = stand(); A.st = 'go'; A.t = 0; ani.to(dog, x, z); }
      if (A.t > (A.looked ? 9 : 17) || A.tot > 60 || flat(b) < Math.min(5, A.F.near ?? 5) && A.F.k !== 'hawk') { if (A.looked) A.praise = 9; end(); } }
    dog.y += (W.ground_(dog.x, dog.z, dog.y) - dog.y) * Math.min(1, dt * 14); dog.idle = 0; };
  // the stance, laid over the ordinary standing pose: neck out, tail level, one forepaw forgotten in the air
  const post = dog.post; dog.post = dt => { post?.(dt); if (A.k <= 0) return; const k = ease(A.k), b = dog.b, n = A.paw || 'L', m = 1 - Math.min(1, dog.mv ?? 0), tw = Math.sin(W.t * 1.9) * .012, mix = (o, v, w = k) => o.x += (v - o.x) * w; const sky = A.F?.sky ? .35 : 1;
    b.root.position.y -= .018 * k; b.root.rotation.x += .035 * k * sky; b.n1.rotation.x += .30 * k * sky + tw; b.n2.rotation.x += .10 * k * sky; b.head.rotation.x -= .36 * k * sky; b.jaw.rotation.x *= 1 - k;
    const p = k * m, o = Math.sin(W.t * 2.3) * .03; mix(b['f0' + n].rotation, -.22, p); mix(b['f1' + n].rotation, -.62 + o, p); mix(b['f2' + n].rotation, 1.45 + o, p); mix(b['f3' + n].rotation, .75, p);
    for (let i = 0; i < 4; i++) { const t = b['t' + i]; if (t) { mix(t.rotation, [.42, .10, .08, .04][i]); t.rotation.y *= 1 - k * .95; t.rotation.z *= 1 - k * .9; } } };
  // looking round for company, a few times a second at most
  let tick = 0; W.updates.push((t, dt) => { A.rest -= dt; for (const F of FAM) { F.cool -= dt; const v = W.visits[F.k]; if (v && v.on !== F.was) { F.was = v.on; if (v.on) F.cool = Math.min(F.cool, R(3, 9)); } } if ((tick -= dt) > 0) return; tick = .4; if (W.fourth?.show) A.rest = Math.max(A.rest, 8); /* tonight he is watching the sky with everybody else */
    if (A.st !== 'off' || A.rest > 0 || !W.ready || !free() || W.sit || W.peeking?.at || Math.hypot(dog.x - P.x, dog.z - P.z) > 8) return; let best = null, bs = 1; for (const F of FAM) { if (F.cool > 0) continue; const b = spot(F); if (!b) continue; const d = flat(b), a = Math.abs(wrap(Math.atan2(-(b.x - P.x), -(b.z - P.z)) - P.yaw)); if (d < (F.near ?? 7) && !F.sky) { F.cool = 40; continue; } if (d < (F.near ? F.near + 1 : 11) && a < .25 && F.k !== 'hawk') { F.cool = Math.max(F.cool, 12); continue; } /* you are looking straight at it already */ const s = d / F.r; if (s < bs) { bs = s; best = [F, b]; } } if (best) begin(...best); });
  const front = r => v3.set(P.x - Math.sin(P.yaw) * r, P.y + .9, P.z - Math.cos(P.yaw) * r);
  W.inter.push({ at: () => front(1.3), r: 1.6, pri: -1, noaim: 1, verb: 'Look', label: 'See what Bandit sees', when: () => A.st !== 'off' && A.said && !A.looked && !W.peeking?.at && free() && !W.sit, act: () => { let { F, b } = A; if (!clear(b, F.h) || !up(b)) { b = spot(F); if (!b) { end(6); W.card('Gone again', 'a moment ago', 'Bandit saw it. You have only his word for it, but his word has always been good.', 6); return; } A.b = b; } const q = V(), d = Math.hypot(flat(b), b.y - P.y), L = LINES[F.k], n = Math.round(flat(b) / .75 / 5) * 5; A.looked = 1; A.t = 0; W.visits[F.k]?.hold(25); peek(W, () => q.set(b.x, b.y + F.h, b.z), 9, cl(2 * Math.atan(F.s * .75 * Math.max(1, .7 / W.cam.aspect) / d) * 57.3, 3.6, 40));
    W.card(`Bandit has found ${NAME[F.k]}`, F.sky ? 'straight up, more or less' : n < 10 ? 'just over there' : `about ${n} steps away`, L[F.n++ % L.length], 8); A.praise = 14; } },
  { at: () => front(1.25), r: 1.6, pri: -1.1, noaim: 1, verb: 'Good boy', label: 'Tell Bandit he is a good boy', when: () => A.praise > 0 && !W.peeking?.at && !W.inside && !W.ride && !W.sit && Math.hypot(dog.x - P.x, dog.z - P.z) < 4, act: () => { A.praise = 0; if (A.st !== 'off') end(); dog.happy = 2; dog.idle = 3; ani.say(dog, 'whine', .8, 1.15); W.sfx('rustle', .25); } });
}
