// The floor of the trail country: a finer piece of ground let into the hills, painted with path, fallen leaves and creek stones,
// and the maps that tell the grass and the ferns where they may grow.
import * as THREE from 'three';
import { U, LITE } from '../core.js';
import { TEX } from '../materials.js';
import { RECT, LOOK, MEADOW, GROVE, WIDE, leadD } from './plan.js';
import { PLAN, vn, laneD } from '../land.js';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const fb = (x, z, o = 3) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * vn(x, z); x = x * 2.03 + 11.3; z = z * 2.03 + 5.7; a *= .5; } return s; };
export const MAP = { x: 125, z: -114, s: 256, n: LITE ? 384 : 512 };

/* how thick the woods stand, 0 to 1: open by the pasture, in the high meadow and on the point; the grove is light and airy */
export const woodsy = (x, z) => { if (x < RECT.x0 || x > RECT.x1 || z < RECT.z0 || z > -38) return 0; const m = Math.hypot((x - MEADOW.x) / 1.0, z - MEADOW.z) + (fb(x * .09, z * .09) - .45) * 9, l = Math.hypot(x - LOOK.x, z - LOOK.z), g = Math.hypot(x - GROVE.x, z - GROVE.z), out = Math.min(x - RECT.x0, RECT.x1 - x, z - RECT.z0) - 3; // the pasture fence runs (70,-48) to (104,-18); the trees start a little way behind it
  const F = (x - 70) * .6618 + (z + 48) * -.7497 - 9 - (fb(x * .07 + 9, z * .07) - .45) * 16, W2 = (x < 74 ? (-z - 62 + (x - 40) * .15) : 99), k = sm(0, 10, Math.min(F, W2)) * sm(MEADOW.r - 5, MEADOW.r + 5, m) * sm(9, 15, l); return k * (1 - .45 * sm(GROVE.r, GROVE.r * .55, g)) * (out < 0 ? 0 : 1); };

/* ---- maps: r the lane, g bare trodden earth, b fallen leaves, a how far from the creek (1 is four metres off or more) ---- */
let MAPS = null;
export function trailMaps(W, { terrain, H16 }) {
  const { s, n } = MAP, md = new Uint8Array(n * n * 4), hd = new Uint16Array(n * n * 4), tex = d => { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat, d === hd ? THREE.HalfFloatType : THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + .5) / n * s - s / 2 + MAP.x, z = (j + .5) / n * s - s / 2 + MAP.z, o = (j * n + i) * 4, t = PLAN.pathD(x, z), c = PLAN.creekD(x, z), nz = fb(x * .45, z * .45) - .45, k = woodsy(x, z), L = Math.hypot(x - LOOK.x, z - LOOK.z);
    md[o] = x < 90 ? 255 * (1 - sm(1.35, 2.3, laneD(x, z) + nz * 1.2)) : 0; md[o + 1] = 255 * cl(Math.max(1 - sm(.55, 1.55, Math.min(t, leadD(x, z)) + nz * 1.3), (1 - sm(3, 8, L + nz * 5)) * .8)); md[o + 2] = 255 * cl(k * (.72 + .5 * nz) + (1 - sm(1.2, 3.4, t)) * k * .2); md[o + 3] = 255 * (c > 30 ? 1 : cl((c - WIDE) / 4 + .25)); hd[o] = H16(terrain(x, z)); hd[o + 1] = H16(c > 30 ? 9 : (c - WIDE - .5) * .4); hd[o + 2] = H16(k); hd[o + 3] = H16(1); }
  MAPS = { tQ: tex(md), tQH: tex(hd) }; return { tM: { value: MAPS.tQ }, tL: { value: TEX.litter[0] }, nG: { value: TEX.litter[1] }, uFall: W.uFall = { value: new THREE.Vector2(0, 0) } };
}
export const maps = () => MAPS;
// out here the grass reads the trail's own maps; where the two overlap they say the same thing, so nobody sees the change
export function onTrailMap(W, gu, home) { let on = 0; W.updates.push(() => { const e = U.uEye.value, k = e.x > 62 && e.z < -17 && e.x < RECT.x1 && e.z > RECT.z0 ? 1 : 0; if (k === on) return; on = k; gu.tH.value = k ? MAPS.tQH : home.ht; gu.tM.value = k ? MAPS.tQ : home.mt; gu.uMap.value.set(k ? MAP.x : 0, k ? MAP.z : 0, k ? MAP.s : home.s); }); }

/* ---- what the ground shader has to know about it. uFall.x: how much of autumn has come down, y: how green the moss is ---- */
const f1 = v => v.toFixed(1);
export const TRAILG = {
  pars: 'uniform sampler2D tL; uniform vec2 uFall; float gLi, gTd, gSt, gWd;',
  colour: `vec2 tq = (p - vec2(${f1(MAP.x)}, ${f1(MAP.z)})) / ${f1(MAP.s)} + .5; float inT = step(max(abs(tq.x - .5), abs(tq.y - .5)), .496); gLi = gTd = gSt = gWd = 0.;
      if (inT > .5) { vec4 Q = texture2D(tM, tq); float n1 = gF2(p * 1.7 + 3.), n2 = gV2(p * 5.3); gLi = smoothstep(.30, .62, Q.b + (n1 - .47) * .75); gTd = smoothstep(.34, .66, Q.g + (n1 - .47) * .45 + (n2 - .5) * .16); gSt = smoothstep(.46, .26, Q.a + (n1 - .47) * .30); gWd = smoothstep(.24, .10, Q.a); { float sl = 1. - (vec4(normalize(vNormal), 0.) * viewMatrix).y, st = smoothstep(.16, .34, sl) * step(Q.a, .99); gSt *= 1. - st; gWd *= 1. - st; gTd = max(gTd, st * .85); } // a cut bank is bare earth, not gravel
        if (gLi + gTd + gSt > .001) { vec4 l1 = texture2D(tL, p / 1.55), l2 = texture2D(tL, vec2(p.y, -p.x) / 2.3 + .31); float pk = step(.5, gV2(p * 1.1 + 40.)); vec4 lf = mix(l1, l2, smoothstep(.35, .65, gV2(p * .9 + 7.)));
          float lm = dot(lf.rgb, vec3(.35, .55, .10)) * 3.6, id = lf.a; vec3 dye = id < .02 ? vec3(.10, .075, .05) : mix(mix(vec3(.60, .10, .025), vec3(.86, .36, .04), smoothstep(.1, .5, id)), vec3(.92, .62, .10), smoothstep(.5, .9, id)); vec3 lc = mix(lf.rgb * vec3(.70, .68, .58), dye * lm * .62, uFall.x * (.45 + .55 * step(.25, fract(id * 9.1))));
          lc = mix(lc, vec3(.060, .105, .022) * (.55 + lm * .9), uFall.y * smoothstep(.50, .66, gF2(p * .33 + 21.)) * .8); c = mix(c, lc * (.74 + .3 * mac), gLi);
          vec3 tc = mix(di.rgb * vec3(.62, .57, .48), gv.rgb * vec3(.56, .53, .46), .28 + .2 * n2) * (.72 + .5 * n1); float lone = step(.80, gH1(floor(p * 3.) + .5)) * step(.05, id) * (1. - smoothstep(.9, 1., Q.g) * .6); tc = mix(tc, lc * .95, lone * .85 * gLi); c = mix(c, tc, gTd);
          vec4 r1 = tx(tV, p, 3.1), r2 = texture2D(tV, vec2(p.y, p.x) / 7.3 + .2); vec3 sc2 = mix(r1.rgb, r2.rgb, .5) * vec3(.80, .84, .86) * (.75 + .5 * n2); c = mix(c, sc2 * mix(1., .34, gWd), gSt * (1. - gTd * .35)); c *= 1. - .30 * gLi * (1. - gTd); } }`,
  snow: `if (inT > .5) { sn *= 1. - gWd; sn *= mix(1., .55 + .45 * smoothstep(.35, .6, gV2(p * 2.7 + 5.)), gTd * .75); sn *= mix(1., smoothstep(.25, .55, gF2(p * 1.3 + 9.) + .12), gSt * .7); }`,
  normal: `if (gLi + gSt > .01) { vec3 n1 = texture2D(nG, p / 1.55).xyz * 2. - 1.; gNo.xy = mix(gNo.xy, n1.xy * 1.5 / (1. + vd * .06), gLi * (1. - sn) * (1. - gTd)); gRf = mix(gRf, .32, gWd * (1. - sn)); }`,
};

/* ---- the fine piece: every coarse square inside the rectangle is cut up small, and its border is stitched to the old one so no daylight shows ---- */
export function fineGround(X, Z, h) {
  const a = (A, lo, hi) => { let i = 0; while (A[i] < lo) i++; let j = A.length - 1; while (A[j] > hi) j--; return [i, j]; }, [i0, i1] = a(X, RECT.x0, RECT.x1), [j0, j1] = a(Z, RECT.z0, RECT.z1), q = LITE ? 1.55 : 1.02, cut = (A, a, b) => { const o = []; for (let i = a; i < b; i++) { const n = Math.max(1, Math.ceil((A[i + 1] - A[i]) / q)); for (let k = 0; k < n; k++) o.push([A[i] + (A[i + 1] - A[i]) * k / n, i, k / n]); } o.push([A[b], b, 0]); return o; }, U1 = cut(X, i0, i1), V1 = cut(Z, j0, j1), w = U1.length, d = V1.length, P = new Float32Array(w * d * 3), N = new Float32Array(w * d * 3), I = new Uint32Array((w - 1) * (d - 1) * 6); let k = 0;
  const at = (i, j) => { const [x, xi, xf] = U1[i], [z, zi, zf] = V1[j]; if ((i === 0 || i === w - 1) && zf) return h(x, Z[zi]) * (1 - zf) + h(x, Z[zi + 1]) * zf; if ((j === 0 || j === d - 1) && xf) return h(X[xi], z) * (1 - xf) + h(X[xi + 1], z) * xf; return h(x, z); };
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const o = (j * w + i) * 3, x = U1[i][0], z = V1[j][0], e = .55; P[o] = x; P[o + 1] = at(i, j); P[o + 2] = z; const nx = h(x - e, z) - h(x + e, z), nz = h(x, z - e) - h(x, z + e), L = Math.hypot(nx, 2 * e, nz); N[o] = nx / L; N[o + 1] = 2 * e / L; N[o + 2] = nz / L; }
  // each little square is folded along its flatter diagonal: the banks and the ledges stay crisp
  for (let j = 0; j < d - 1; j++) for (let i = 0; i < w - 1; i++) { const p = j * w + i, y = i => P[i * 3 + 1]; if (Math.abs(y(p) - y(p + w + 1)) < Math.abs(y(p + 1) - y(p + w))) { I[k++] = p; I[k++] = p + w; I[k++] = p + w + 1; I[k++] = p; I[k++] = p + w + 1; I[k++] = p + 1; } else { I[k++] = p; I[k++] = p + w; I[k++] = p + 1; I[k++] = p + 1; I[k++] = p + w; I[k++] = p + w + 1; } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setIndex(new THREE.BufferAttribute(I, 1)); return { geo, rect: [X[i0], X[i1], Z[j0], Z[j1]], has: (i, j) => i >= i0 && i < i1 && j >= j0 && j < j1 };
}
