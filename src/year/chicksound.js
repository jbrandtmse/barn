// Small voices: peeping through a shell, contented chicks, a lost one, and a broody hen's low opinions.
import { SFX } from '../audio.js';
const R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const sweet = (a, d, t, p, g, l = .06) => { a.tone(d, t, [3050 * p, 4150 * p, 3700 * p], l, { g, a: .010, hold: .35 }); a.tone(d, t, [6100 * p, 8300 * p, 7400 * p], l * .8, { g: g * .10, a: .012 }); };
Object.assign(SFX, {
  // from inside the egg: the same voice with the top taken off
  eggpeep(a, d, t, p) { let q = t; for (let i = 0, n = 2 + Math.floor(R(3)); i < n; i++) { a.voice(d, q, R(.06, .09), { f: [1750, 2350, 2050], p, osc: [['sine', 1, 1]], jit: .004, F: [[1700, 1.2, 1.0], [900, 1, .3]], a: .014, r: .04, g: .18 }); q += R(.13, .34); } },
  chickpeep(a, d, t, p) { let q = t; for (let i = 0, n = 1 + Math.floor(R(4)); i < n; i++) { sweet(a, d, q, p * R(.94, 1.06), R(.065, .10), R(.045, .075)); q += R(.09, .22); } },
  chicktrill(a, d, t, p) { let q = t; for (let i = 0; i < 9; i++) { a.tone(d, q, [2900 * p, 3500 * p], .035, { g: .040 * (1 - i * .07), a: .007 }); q += .052; } },
  chicklost(a, d, t, p) { let q = t; for (let i = 0; i < 4; i++) { a.tone(d, q, [5000 * p, 4700 * p, 3100 * p], .17, { g: .10, a: .012, hold: .55 }); q += R(.27, .36); } },
  eggtick(a, d, t, p) { a.noise(d, t, .012, { dec: 1, g: .13, hp: 2600 }); a.tone(d, t, [2600 * p, 1500 * p], .018, { g: .05 }); },
  eggcrack(a, d, t, p) { let q = t; for (let i = 0, n = 4 + Math.floor(R(4)); i < n; i++) { a.noise(d, q, R(.008, .022), { dec: 1, g: R(.12, .28), F: [[R(2300, 4200) * p, 1.3, 1], [1300 * p, 1, .4]] }); q += R(.012, .07); } },
  broodgrowl(a, d, t, p) { a.voice(d, t, 1.05, { f: [250, 330, 300, 215], p, am: [23, .75], br: 1.1, dist: 2.2, F: [[620, 2.2, 1.1], [1250, 2.6, .5], [2600, 3, .15]], a: .10, r: .4, g: .26 }); },
  broodcluck(a, d, t, p) { let q = t; for (let i = 0, n = 2 + Math.floor(R(2)); i < n; i++) { a.voice(d, q, .085, { f: [430, 520, 360], p, br: .35, dist: 1.6, F: [[760, 3, 1.1], [1650, 3.5, .45]], a: .010, r: .05, g: .24 }); q += R(.26, .36); } },
  tidbit(a, d, t, p) { let q = t; for (let i = 0; i < 7; i++) { a.voice(d, q, .050, { f: [610, 780, 560], p: p * R(.96, 1.06), br: .25, dist: 1.5, F: [[980, 3.4, 1.1], [2300, 4, .5]], a: .006, r: .03, g: .20 }); q += R(.10, .15); } },
  strawstir(a, d, t, p) { for (let i = 0; i < 6; i++) a.noise(d, t + i * .05 + R(.03), R(.03, .07), { dec: 1, g: R(.015, .045), F: [[R(2600, 5200) * p, .9, 1]] }); },
});
