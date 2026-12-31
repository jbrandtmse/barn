// Light, sky and foliage for four seasons and four times of day.
import * as THREE from 'three';
import { U } from './core.js';
const C = (r, g, b) => new THREE.Color(r, g, b), D = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
export const SEASONS = ['winter', 'spring', 'summer', 'fall'], TIMES = ['day', 'gold', 'dusk', 'night'];
export const SN = { winter: 'Winter', spring: 'Spring', summer: 'Summer', fall: 'Fall' }, TN = { day: 'Midday', gold: 'Golden hour', dusk: 'Twilight', night: 'Night' };
export const autoSeason = (d = new Date()) => ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'fall', 'fall', 'fall', 'winter'][d.getMonth()];
// dir: light; glow: where the horizon glows; k: light strength
const T = {
  day: { dir: D(-.55, .60, .58), sun: C(1, .93, .82), k: 3.3, sky: C(.42, .54, .74), top: C(.15, .33, .70), hor: C(.62, .74, .88), glow: C(.35, .30, .22), cloud: .46, cc: C(1.0, 1.0, 1.02), fog: .0030, day: 1, stars: 0, lamp: .75, win: .35, ex: 1.0 },
  gold: { dir: D(-.66, .235, .71), sun: C(1, .66, .36), k: 3.6, sky: C(.30, .37, .52), top: C(.15, .26, .50), hor: C(.88, .62, .44), glow: C(1.25, .60, .24), cloud: .55, cc: C(1.0, .72, .56), fog: .0036, day: 1, stars: 0, lamp: 1, win: 1.3, ex: 1.05 },
  dusk: { dir: D(.42, .58, .60), glow3: D(-.80, .04, .55), sun: C(.55, .66, 1), k: .42, sky: C(.115, .15, .29), top: C(.035, .06, .17), hor: C(.42, .25, .28), glow: C(.62, .24, .16), cloud: .5, cc: C(.30, .20, .27), fog: .0042, day: 1, stars: .35, lamp: 1, win: 2.4, ex: 1.35 },
  night: { dir: D(.40, .62, .58), sun: C(.60, .73, 1), k: .60, sky: C(.034, .050, .105), top: C(.006, .012, .038), hor: C(.030, .046, .095), glow: C(.03, .04, .07), cloud: .34, cc: C(.06, .075, .12), fog: .0040, day: 0, stars: 1, lamp: 1, win: 2.4, ex: 1.5 },
};
const S = { winter: { gnd: 1.0, leaf: 0, fog: 1.35, cloud: .1 }, spring: { gnd: .36, leaf: 1, l1: C(.16, .30, .05), l2: C(.26, .42, .10), o1: C(1.75, 1.10, 1.30), o2: C(1.9, 1.72, 1.78), grass: C(.62, .95, .38), gr: C(.20, .38, .09), tall: .9, fog: .8, mix: [.35, .25] }, summer: { gnd: .34, leaf: 1, l1: C(.055, .15, .025), l2: C(.12, .25, .05), o1: C(.06, .16, .03), o2: C(.13, .26, .06), grass: C(.58, .80, .32), gr: C(.16, .29, .07), tall: 1.35, fog: .7, mix: [.35, .25] }, fall: { gnd: .38, leaf: 1, l1: C(.62, .12, .025), l2: C(.88, .42, .05), o1: C(.55, .20, .04), o2: C(.62, .40, .07), grass: C(.80, .74, .36), gr: C(.36, .295, .125), tall: 1.1, fog: 1, mix: [.92, .8] } };
export function applyLook(W, season, time) {
  const t = T[time], s = S[season], w = season === 'winter'; W.season = season; W.time = time; W.look = { ...t };
  U.uSnow.value = w ? 1 : 0; U.uSky.value.copy(t.sky); U.uGnd.value.copy(t.sky).lerp(t.sun.clone().multiplyScalar(t.k * .13 * Math.max(.3, t.dir.y * 1.4)), .6).multiplyScalar(s.gnd * (w ? .72 : .8)); if (!w) U.uGnd.value.multiply(C(1.05, 1, .72));
  U.uSkyTop.value.copy(t.top); U.uSkyHor.value.copy(t.hor); U.uGlow.value.copy(t.glow); U.uSunDir.value.copy(t.glow3 || t.dir); U.uSunCol.value.copy(t.sun).multiplyScalar(time === 'dusk' ? .05 : t.k * .5); U.uStars.value = t.stars; U.uCloud.value = t.cloud + (s.cloud || 0); U.uCloudCol.value.copy(t.cc); U.uFogD.value = t.fog * s.fog; U.uDay.value = t.day; if (time === 'dusk') U.uSunCol.value.setRGB(.3, .1, .06);
  if (!w) { U.uLeaf.value.copy(s.l1); U.uLeaf2.value.copy(s.l2); W.orchU.uLeaf.value.copy(s.o1); W.orchU.uLeaf2.value.copy(s.o2); W.uGrass.value.copy(s.grass); W.grassU.uGr.value.copy(s.gr); W.grassU.uTall.value = s.tall; W.uMix.value.set(...s.mix); } else { W.uGrass.value.setRGB(.62, .56, .40); W.grassU.uGr.value.setRGB(.86, .70, .48); W.uMix.value.set(0, 0); }
  W.sun.set(t.dir, t.sun, t.k); W.leafy.visible = !w; W.fruit.visible = season === 'fall' || season === 'summer'; W.grassU.uDen.value = w ? .42 : 1; if (w) W.grassU.uTall.value = 1.5; W.ice.visible = w; W.seasonTrees(season); if (W.uFall) W.uFall.value.set(season === 'fall' ? 1 : 0, season === 'spring' ? .9 : season === 'summer' ? .75 : season === 'fall' ? .3 : 0); if (W.kit.groups?.snow) W.kit.groups.snow.visible = w;
  const f = W.fallU; f.mode.value = w ? 0 : season === 'fall' ? 1 : season === 'spring' ? 2 : 3; f.fall.value = w ? 1.05 : .5; f.sz.value = w ? .021 : season === 'fall' ? .055 : season === 'spring' ? .022 : .018; f.amt.value = w ? 1 : season === 'fall' ? .045 : season === 'spring' ? .05 : .06; f.col.value.setRGB(...(w ? [1, 1, 1] : season === 'fall' ? [.85, .36, .07] : season === 'spring' ? [1, .8, .86] : [.8, 1, .25])); W.fall.visible = season !== 'summer' || time === 'dusk' || time === 'night';
  const night = time === 'dusk' || time === 'night'; W.night = night; W.mats.winglow.emissiveIntensity = t.win; W.mats.headlamp.emissiveIntensity = 0; W.envDirty = true;
  // daylight spilling through the doors and windows into the bounce-light solver
  const c = t.sun.clone().multiplyScalar(t.k), g = W.rig.sun = []; const put = (f, x, z, k) => g.push({ f, x, z, c: [c.r * k, c.g * k, c.b * k] }); const e = time === 'gold' ? 1 : time === 'day' ? .8 : .5; for (const z of [13, 10.5]) put(0, .6, z, .30 * e); for (let i = 0; i < 7; i++) put(0, -5.6, 12.6 - 4.2 * i, .10 * e); put(1, 0, 11, .16 * e); W.rig.dirty = [true, true];
  W.expT = t.ex; W.onLook?.(season, time); for (const f of W.looks) f(season, time);
}
