// Everything Bonnie does that is not plain walking: folding down, getting up (badly at first), stretching, hopping.
// Written as if she lies on her left hip; the clip builder mirrors it for the other side.
import { R, lerp } from './foalrig.js';
const leg = (i, o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [i + k, v]));
export const FT = { k: 1, a: .87, b: -2.08, c: 2.76, d: .5, ab: .10, tw: 0, g: 0, v: 0 }, FX = { k: 1, a: .10, b: -1.05, c: .75, d: .25, ab: .12, tw: 0, g: .8, v: 0 }, FK = { k: 1, a: .52, b: -.50, c: 1.50, d: .55, ab: .05, tw: 0, g: 0, v: 1 };
export const HU = { k: 1, a: -.70, b: 1.30, c: -2.20, d: .5, ab: -.40, tw: 0, g: 1, v: 0 }, HO = { k: 1, a: -.20, b: .75, c: -1.90, d: .5, ab: .10, tw: 0, g: 1, v: 0 };
export const UP = { p1: 0, y1: 0, p2: 0, y2: 0, ph: 0, yh: 0, rh: 0 };
export const LIE = { x: 0, z: 0, yaw: 0, sp: 0, hR: .130, hF: .200, rR: -.95, rF: -.18, bend: .18, ...leg(0, FT), ...leg(1, FT), ...leg(2, HU), ...leg(3, HO) };
export const FLAT = { hR: .100, hF: .097, rR: -1.42, rF: -1.38, bend: .05, ...leg(0, { ...FX, a: .10, b: -.35, c: .5, d: .3, g: 1 }), ...leg(1, { ...FX, a: -.15, b: -.3, c: .7, d: .4, g: 1 }), ...leg(2, { ...HU, a: -.1, b: .3, c: -.5, d: .3, ab: 0 }), ...leg(3, { ...HO, a: -.3, b: .45, c: -.6, d: .3 }), p1: .25, p2: .15, ph: -.25, y1: .16, y2: .12, yh: .05, rh: 0 };
export const CURL = { hR: .125, hF: .185, rR: -1.05, rF: -.32, bend: -.38, p1: .92, y1: -.62, p2: .30, y2: -.62, ph: .10, yh: -.55, rh: .15 };
// a tucked foreleg comes out knee first: up, over and forward, and only then does the hoof look for the ground
const reach = (c, i, t0, t1, X, Z, o = {}) => { const T = u => t0 + (t1 - t0) * u; c.holdLeg(t0, i); return c.at(T(.34), leg(i, { X, Z, Y: .04, P: 0, k: 1, a: .34, b: -2.45, c: 2.42, d: .7, ab: .22, g: 0, v: 1 })).at(T(.60), leg(i, { a: -.02, b: -1.85, c: 1.35, d: .6, ab: .26 })).at(T(.80), leg(i, { X, Z, Y: .04, P: 0, k: 1, a: -.18, b: -1.14, c: .36, d: .15, ab: .16 })).at(T(.93), leg(i, { Y: .012, k: .25 })).at(t1, leg(i, { X, Z, Y: 0, P: 0, k: 0 })); };
export const lieAt = (rig, m, o = {}) => { const c = rig.clip(m).at(.001, { ...LIE, ...UP, ...o }); c.play(); rig.run(.01); };

/* the first try: forelegs out in front like tent poles, a heave behind, and down she goes */
export function try1(rig, m, end) { const c = rig.clip(m);
  c.at(.5, { p1: -.10, ph: .05, hF: .235, rF: -.10 }).at(1.1, { p1: .10, hF: .27 });
  reach(c, 1, .35, 1.5, -.20, .60); c.foot(1, 1.6, 2.0, -.29, .73, .05, { P: .3 });
  c.at(1.9, { hF: .30, rF: .02, p1: -.12, y1: .10 });
  reach(c, 0, 1.75, 2.75, .15, .69); c.at(2.7, { hF: .37, z: -.015, p1: -.18, rF: -.02, bend: .05, hR: .135, rR: -.80 });
  c.foot(3, 2.5, 3.2, -.24, -.02, .06).foot(2, 2.7, 3.35, -.02, -.13, .04).at(3.3, { hF: .355, p1: .05, hR: .155, rR: -.48, x: -.03 });
  c.at(3.75, { hR: .27, rR: -.22, z: -.01, p1: .34, ph: -.25, hF: .36, x: -.06 }).at(4.15, { hR: .44, rR: -.05, z: .0, p1: .42, ph: -.34, hF: .385, x: -.09, bend: 0 }).at(4.55, { hR: .52, rR: .06, z: .02, hF: .36, p1: .30, x: -.10 });
  // the hind end goes one way, the front the other
  c.holdLeg(4.35, 3).holdLeg(4.4, 0).holdLeg(4.45, 1).holdLeg(4.5, 2); c.at(4.75, { '3X': -.34, '3Z': -.05, '0X': .24, '0Z': .77 }).at(5.05, { hR: .36, rR: -.22, x: -.06, hF: .29, rF: -.16, p1: -.05, ph: .05, '1X': -.34, '1Z': .80 });
  c.at(5.5, { hR: .145, rR: -.90, x: .02, z: .05, hF: .20, rF: -.34, bend: .22, p1: .50, y1: .22, ph: -.35, '3k': 1, '2k': 1, ...leg(2, HU), ...leg(3, HO), '0k': 1, ...leg(0, { ...FT, ab: .2 }) });
  c.at(5.85, { hR: .118, hF: .186, rR: -1.02, rF: -.24, p1: .30, ph: -.10, y1: .10 }).at(6.0, leg(1, { ...FX, a: .02, b: -1.22, c: 1.15, ab: .2 })).at(6.35, { hR: .134, hF: .203, rR: -.95, rF: -.16, p1: .42, ph: -.25 }).at(7.1, { ...LIE, z: .06, x: .02, ...leg(1, { ...FX, a: .02, b: -1.22, c: 1.15, ab: .2 }), p1: .16, ph: -.06, y1: 0 }); return c.play(end); }

/* the second: all the way up behind, and very nearly up in front */
export function try2(rig, m, end) { const c = rig.clip(m), z0 = rig.p.z, x0 = rig.p.x * m;
  c.at(.6, { hF: .26, p1: -.12, ph: .05, rF: -.05 });
  reach(c, 1, .1, 1.0, x0 - .24, z0 + .68); reach(c, 0, .75, 1.65, x0 + .14, z0 + .64); c.at(1.6, { hF: .37, p1: -.16, rR: -.75, bend: .04 });
  c.foot(3, 1.5, 2.1, x0 - .23, z0 - .03, .06).foot(2, 1.7, 2.35, x0 + .02, z0 - .13, .04).at(2.3, { hF: .36, hR: .17, rR: -.42, p1: .10 }).at(2.75, { hR: .34, rR: -.14, z: z0 + .0, x: x0 - .06, p1: .46, ph: -.36, hF: .37 }).at(3.15, { hR: .60, rR: .02, z: z0 + .01, x: x0 - .10, p1: .52, ph: -.42, hF: .40 }).at(3.6, { hR: .76, rR: .03, z: z0 + .03, hF: .46, p1: .36, ph: -.30, bend: 0 }).at(4.3, { hR: .80, hF: .60, z: z0 + .11, p1: .02, ph: -.05, rR: -.03, rF: -.02 });
  c.holdLeg(4.3, 1).at(4.7, { hF: .675, p1: -.10, z: z0 + .165, x: x0 - .08, rR: .05, rF: .05 }).at(5.2, { x: x0 - .135, rR: .10, rF: .11, hF: .665, z: z0 + .17, hR: .79 }).foot(1, 4.95, 5.35, x0 - .37, z0 + .66, .05, { P: .4 });
  // a foreleg folds, she kneels, thinks about it, and sits down after all
  c.holdLeg(5.3, 0).at(5.75, { hF: .50, p1: -.16, ph: .10, hR: .76, z: z0 + .18, ...leg(0, { ...FK, ab: .15 }) }).at(6.15, { hF: .40, p1: .10, hR: .70, x: x0 - .10, rF: .02 }).holdLeg(5.5, 1).at(6.3, leg(1, { ...FK, ab: .2 })).at(6.6, { hF: .405, hR: .66, p1: -.05, rR: 0 }).holdLeg(6.6, 0).holdLeg(6.6, 1).holdLeg(6.5, 2).holdLeg(6.5, 3);
  c.at(7.15, { hR: .36, rR: -.42, x: x0 - .04, z: z0 + .14, hF: .33, p1: -.02, '2k': .6, '3k': .4 }).at(7.55, { hR: .142, rR: -.90, x: x0 + .02, z: z0 + .12, hF: .205, rF: -.24, p1: .34, ph: -.2, bend: .2, ...leg(0, FT), ...leg(1, FT), ...leg(2, HU), ...leg(3, HO) }).at(7.9, { hR: .120, hF: .188, rR: -1.0, p1: .24 }).at(8.6, { ...LIE, x: x0 + .02, z: z0 + .12, p1: .10, ph: 0 }); return c.play(end); }

/* up. steady 0: the third try, straddled like a sawhorse; steady 1: the way she does it a day later */
export function rise(rig, m, st, end) { const c = rig.clip(m), z0 = rig.p.z, x0 = rig.p.x * m, k = lerp(1, .62, st), w = lerp(1, .42, st), T = t => t * k, cx = x0 - .10;
  c.at(T(.5), { hF: .25, p1: -.14, ph: .05, rF: -.05, ...{ y1: 0, y2: 0, yh: 0, rh: 0, p2: 0, bend: .1, sp: 0 } });
  reach(c, 1, T(.15), T(1.05), cx - lerp(.09, .25, w), z0 + .66); reach(c, 0, T(.8), T(1.65), cx + lerp(.09, .24, w), z0 + .61); c.at(T(1.7), { hF: .375, p1: -.18, rR: -.75, bend: .02 });
  c.foot(3, T(1.6), T(2.2), cx - lerp(.08, .20, w), z0 - .02, .06).foot(2, T(1.8), T(2.45), cx + lerp(.08, .19, w), z0 - .13, .04).at(T(2.4), { hF: .37, hR: .18, rR: -.40, p1: .12 }).at(T(2.85), { hR: .37, rR: -.12, z: z0, x: lerp(x0, cx, .6), p1: .50, ph: -.40, hF: .38 }).at(T(3.25), { hR: .64, rR: .0, z: z0 + .01, x: cx, p1: .55, ph: -.44, hF: .42 }).at(T(3.7), { hR: .79, rR: .02 * w, z: z0 + .05, hF: .52, p1: .34, ph: -.30, bend: 0 });
  c.at(T(4.3), { hR: .845, hF: .72, z: z0 + .19, p1: .05, ph: -.08, rF: -.04 * w, rR: -.05 * w }).at(T(4.8), { hR: lerp(.885, .845, w), hF: lerp(.86, .80, w), z: z0 + .22, p1: -.10, ph: .04, rF: .05 * w, rR: .05 * w }).at(T(5.6), { hR: lerp(.885, .850, w), hF: lerp(.86, .815, w), p1: .04, ph: 0, rF: 0, rR: 0, x: cx + .015 * w }); return c.play(end); }

/* down: a sniff at the straw, onto the knees, and the quarters sink off to one side */
export function lieDown(rig, m, end) { const c = rig.clip(m);
  c.at(.7, { p1: .80, p2: .22, ph: -.30, y1: 0, y2: 0, yh: 0, rh: 0, hF: .835, bend: 0, sp: .04 }).foot(2, .35, .75, .07, -.17, .05).foot(3, .75, 1.15, -.09, -.14, .05).at(1.3, { p1: .62, hF: .78, hR: .86, z: .01 });
  c.holdLeg(1.15, 0).holdLeg(1.3, 1).at(1.75, { hF: .60, hR: .83, z: .03, p1: .40, ph: -.22 }).at(1.7, leg(0, { ...FK, a: .45, b: -.55, c: 1.2 })).at(1.9, leg(1, { ...FK, a: .45, b: -.55, c: 1.2 })).at(2.15, { hF: .442, hR: .76, p1: .22, z: .05, rR: -.03 }).at(2.15, leg(0, FK)).at(2.2, leg(1, FK)).at(2.55, { hF: .425, hR: .62, rR: -.10, p1: .10, sp: 0, z: .055 }).holdLeg(2.5, 0).holdLeg(2.5, 1).holdLeg(2.5, 2).holdLeg(2.5, 3);
  c.at(3.05, { hR: .37, rR: -.42, x: .04, hF: .34, p1: .02, z: .07, '2k': .7, '3k': .45 }).at(3.5, { hR: .145, rR: -.88, x: .09, hF: .215, rF: -.24, bend: .2, z: .08, p1: .22, ph: -.12, ...leg(0, FT), ...leg(1, FT), ...leg(2, HU), ...leg(3, HO) }).at(3.85, { hR: .120, hF: .190, rR: -1.0, p1: .26 }).at(4.6, { ...LIE, x: .09, z: .08, p1: .04, ph: 0 }); return c.play(end); }

export const flat = (rig, m, end) => { const c = rig.clip(m); c.at(.9, { p1: .35, y1: .2, rF: -.5, hF: .17, rR: -1.1, hR: .118, bend: .1 }).at(1.7, { rF: -1.05, hF: .118, rR: -1.32, hR: .105, p1: .30, y1: .1, y2: .05, ph: -.2 }).at(2.3, { ...FLAT, y1: .02 }).at(2.6, { y1: .19, p1: .25 }).at(3.0, FLAT); return c.play(end); };
export const unflat = (rig, m, end) => { const c = rig.clip(m); c.at(.5, { y1: -.28, y2: -.12, p1: .15 }).at(1.1, { rF: -.75, hF: .14, rR: -1.2, hR: .112, y1: -.30, p1: .1, ph: 0 }).at(1.7, { ...LIE, x: rig.p.x * m, z: rig.p.z, y1: -.05, y2: 0, yh: 0, p1: -.05, p2: 0, ph: .05, rh: 0 }).at(2.3, { y1: 0, p1: .05, ph: 0 }); return c.play(end); };
export const curl = (rig, m, end) => { const c = rig.clip(m); c.at(1.2, { ...CURL, p1: .55, y1: -.5, ph: 0 }).at(2.4, { ...CURL, ...leg(0, FT), ...leg(1, { ...FT, a: .5, b: -1.8, c: 2.3, g: .6 }) }); return c.play(end); };
export const uncurl = (rig, m, end) => { const c = rig.clip(m); c.at(1.4, { ...LIE, x: rig.p.x * m, z: rig.p.z, ...UP, p1: .02 }); return c.play(end); };

/* first thing after a nap: a long stretch, one hind leg at a time */
export function stretch(rig, m, end) { const c = rig.clip(m), Z = rig.p['3Z']; c.at(.8, { p1: -.25, ph: .30, sp: -.10, hF: .84, hR: .86, z: .03 }).foot(m > 0 ? 3 : 2, .2, .9, -.10 * m * m, Z - .26, .10, { P: .6 }).at(1.5, { p1: -.38, ph: .42, p2: -.15, sp: -.14, hR: .845, z: .045, bend: .05 }).at(1.5, { '3P': .75 }).at(2.0, { '3P': .75, p1: -.36 }).at(2.6, { p1: 0, ph: 0, p2: 0, sp: 0, hF: .86, hR: .885, z: 0, bend: 0 }).foot(3, 2.05, 2.6, -.085, -.30, .09); return c.play(end); }

/* a hop that comes out of nowhere, and the look on her face afterwards */
export function hop(rig, m, big, end) { const c = rig.clip(m), h = .55 + .45 * big; const f = [0, 1, 2, 3].map(i => [rig.p[i + 'X'] * (m > 0 ? 1 : 1), rig.p[i + 'Z']]);
  c.at(.22, { hF: .80, hR: .84, p1: .18, ph: -.15, sp: .05 }).holdLeg(.22, 0).holdLeg(.24, 1); c.at(.42, { hF: .86 + .13 * h, hR: .83, p1: -.10, z: .05, sp: -.05, '0Y': .16 * h, '1Y': .14 * h, '0P': .9, '1P': .9, '0Z': .30, '1Z': .30 }).at(.62, { hF: .83, hR: .91 + .07 * h, p1: .32, ph: -.30, z: .12, sp: .08, '0Y': 0, '1Y': 0, '0P': 0, '1P': 0, '0Z': .43, '1Z': .41, rR: .10 * h });
  c.holdLeg(.46, 2).holdLeg(.48, 3).at(.70, { hR: .92 + .12 * h, hF: .80, p1: .40, '2Y': .27 * h, '3Y': .33 * h, '2P': 1.1, '3P': 1.2, '2Z': -.36, '3Z': -.42, z: .16 }).at(.98, { hR: .85, hF: .825, p1: .06, ph: -.05, z: .19, sp: 0, rR: 0, '2Y': 0, '3Y': 0, '2P': 0, '3P': 0, '2X': .15, '3X': -.16, '2Z': -.20, '3Z': -.16 }).at(1.2, { hR: .84, hF: .842, p1: -.18, ph: .10 }).at(1.7, { hR: .865, hF: .855, p1: -.15, z: .175 }); return c.play(end); }
