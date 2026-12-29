// Shader pieces for weather and the night sky, shared by core.js (wet surfaces, fog, rainbow, puddle mirrors),
// land.js (the sky dome) and the weather modules. Everything here costs nothing until its uniform leaves zero.
import * as THREE from 'three';
import { LITE, TINY } from './device.js';
const v4 = (x = 0, y = 0, z = 0, w = 0) => ({ value: new THREE.Vector4(x, y, z, w) });
export const WU = {
  uWet: { value: 0 }, uRain: { value: 0 }, uOver: { value: 0 }, uVeil: { value: 0 }, uBow: { value: 0 }, uHalo: { value: 0 },
  uMist: v4(0, 0, 1, 0), uMistD: v4(0, 0, .05, .05), // density, floor height, thickness, sun glow | drift x z, grain along and across the wind
  uFl: v4(0, -1, 0, 0), uAur: { value: new THREE.Vector3() }, // sheet lightning: direction x z, -, strength | northern lights as a soft glow
  uCov: { value: null }, uCovR: v4(0, 0, 1, 0), // what is overhead: a depth picture of the farm from straight above, centre x z, 1 / size, on
  uPC: { value: null }, uPK: v4(1, 0, .2, 0), // the banks as the pond sees them, shot once per look | light since then, ready, haze
  uShot: { value: 0 }, // 1 while the pond takes its picture: leaves count as solid there
  uGal: { value: new THREE.Vector3(0, 1, 0) }, uGalC: { value: new THREE.Vector3(1, 0, 0) },
};
export const POND = { x: -26, z: 17, a: 10.5, b: 7.6, y: -.42 };
export const COV = { top: 60, range: 80 };
const N3 = LITE ? 'gF2w' : 'gF2'; // three octaves are plenty on a phone

// height of the topmost thing above a point, and the roofs that are known by heart
export const COVFN = /* glsl */`
uniform sampler2D uCov; uniform vec4 uCovR;
float cvTop(vec2 p){ vec2 u = vec2(p.x - uCovR.x, uCovR.y - p.y) * uCovR.z + .5; if (uCovR.w < .5 || max(abs(u.x - .5), abs(u.y - .5)) > .495) return -99.; return ${COV.top.toFixed(1)} - texture2D(uCov, u).r * ${COV.range.toFixed(1)}; }
bool pcIn(vec3 q){ return q.x > -2.85 && q.x < 7.05 && q.z > 4. && q.z < 7.78 && q.y > .3 && q.y < 3.62 - (q.z - 6.05) * .2027; }
`;
// what still water shows at a point: the sky, with banks, trees and hills standing in front of it. Needs skyBase
export const PONDFN = /* glsl */`
const vec2 PDC = vec2(${POND.x.toFixed(1)}, ${POND.z.toFixed(1)}), PDR = vec2(${POND.a.toFixed(1)}, ${POND.b.toFixed(1)}); const float PDY = ${POND.y.toFixed(2)};
uniform samplerCube uPC; uniform vec4 uPK;
vec3 pondRef(vec3 w, vec3 R){ vec3 sk = skyBase(R); if (uPK.y < .5) return mix(sk, sk * vec3(.20, .24, .20), smoothstep(.22, .10, R.y)); vec3 d = R * 30. + clamp(w - vec3(PDC.x, PDY, PDC.y), -11., 11.); vec4 t = textureCube(uPC, d) * .5 + textureCube(uPC, d + vec3(0., 2.2, 0.)) * .3 + textureCube(uPC, d - vec3(0., 1.1, 0.)) * .2; float a = min(t.a, 1.); return sk * (1. - a) + mix(t.rgb * uPK.x, skyBase(normalize(vec3(R.x, .015, R.z))) * a, uPK.z); }
`;
// rings where drops land; p in metres. Needs gH1 (or a renamed copy, passed as h)
export const ripple = h => /* glsl */`
vec2 rnRip(vec2 p, float t){ vec2 g = vec2(0.); for (int l = 0; l < ${LITE ? 1 : 2}; l++) { vec2 q = p * (l == 0 ? 3.3 : 5.1) + float(l) * 17.3, i = floor(q), f = fract(q) - .5; float a = ${h}(i + 3.1), k = t * (1.0 + a * .6) + a * 9., n = floor(k), e = fract(k); vec2 c = (vec2(${h}(i + n * 1.7), ${h}(i + n * 2.3 + 5.)) - .5) * .46, d = f - c; float r = length(d), w = r - e * .46; g += d / max(r, .02) * sin(w * 62.) * smoothstep(.085, .0, abs(w)) * (1. - e) * (1. - e) * smoothstep(.0, .06, r); } return g; }
`;
/* ---- every ordinary material: darker, smoother and shinier when it is out in the rain ---- */
export const WETPARS = /* glsl */`
uniform float uWet, uRain, uShot; float gbPud = 0.;
${COVFN}${ripple('xgH1')}
// how much snow gets in at a point: none under a roof but a drifted lip, a foot or so deep, along the open edges. q is in the house's frame
float snIn(vec3 p, vec3 q){ if (hsIn(q)) return 0.; float d = -1., L = .30;
  if (pcIn(q)) { d = min(7.78 - q.z, min(q.x + 2.85, 7.05 - q.x)); L = .50; } else if (pvIn(q)) d = min(q.z + 10.75, min(q.x - 5.7, 12.7 - q.x)); else if (abs(p.x - 17.) < 3.42 && abs(p.z + 10.3) < 2.16 && p.y < 2.74) d = -8.14 - p.z;
  else { vec2 e = q.xz - vec2(12.65, 17.25); if (dot(e, e) < 3.) { e = vec2(e.x * -.1197 + e.y * .9928, e.x * -.9928 + e.y * -.1197); float y = p.y - 12.76; if (abs(e.x) < 1.10 * (1. - y / 1.72) - .11 && abs(e.y) < 1.16 && y > -.1) { d = 1.2 - e.y; L = .24; } } }
  return d < 0. ? 1. : 1. - smoothstep(-.10, .10, d - L + (xgV2(p.xz * 2.3) - .5) * .30); }
// sheltered by something overhead, unless it is so high that the wind carries rain in under it
float cvOver(vec2 p, float y){ float h = cvTop(p) - y; return smoothstep(.16, .34, h) * (1. - smoothstep(6.6, 8.6, h)); }
float cvDry(vec3 p){ vec3 q = (uHI * vec4(p, 1.)).xyz; if (hsIn(q) || pvIn(q) || pcIn(q)) return 1.; float s = brIn(p - vec3(0., .02, 0.)); if (s > .5 || uCovR.w < .5) return s; vec2 w = p.xz + (vec2(xgV2(p.xz * 5.), xgV2(p.zx * 5. + 9.)) - .5) * .34; // a wet line is never ruled with a straightedge
  ${LITE ? 'return cvOver(w, p.y);' : 'float g = 1. / uCovR.z / 640.; vec2 k = w / g - .5, f = fract(k), b = (floor(k) + .5) * g; return mix(mix(cvOver(b, p.y), cvOver(b + vec2(g, 0.), p.y), f.x), mix(cvOver(b + vec2(0., g), p.y), cvOver(b + g, p.y), f.x), f.y);'} }
`;
export const WETMAT = /* glsl */`
#if defined( STANDARD ) && !defined( GB_HAIR ) && !defined( GB_GROUND )
if (uWet > .001) { vec3 wP = cameraPosition + (vec4(-vViewPosition, 0.) * viewMatrix).xyz;
  #ifdef GB_CARD
  float wK = uWet * (1. - brIn(wP)); diffuseColor.rgb *= 1. - .20 * wK; roughnessFactor = mix(roughnessFactor, .5, wK * .6);
  #else
  vec3 wG = inverseTransformDirection(nonPerturbedNormal, viewMatrix); float wU = smoothstep(.15, .85, wG.y), wK = uWet * (1. - cvDry(wP + wG * .05)) * smoothstep(-.35, .05, wG.y);
  if (wK > .001) { float wF = wK * smoothstep(.86, .985, wG.y), wS = xgV2(vec2(wP.x + wP.z, wP.y * .22) * 5.), po = smoothstep(.3, .75, roughnessFactor) * (1. - metalnessFactor); wK *= mix(.42 + .5 * wS, 1., wU);
    diffuseColor.rgb *= 1. - wK * po * mix(.26, .44, wU); roughnessFactor = mix(roughnessFactor, mix(.36, .13, max(wF, wU * .75)), wK * (.6 + .4 * wU)); metalnessFactor *= 1. - .3 * wK; normal = normalize(mix(normal, nonPerturbedNormal, wF * .6 + wK * wU * .2));
    if (wF > .3) { float wD = length(vViewPosition); if (uRain > .01 && wD < 12.) { vec2 rp = rnRip(wP.xz * 1.3, uTime * 1.6) * uRain * (1. - wD / 12.) * .22; normal = normalize(normal + (viewMatrix * vec4(rp.x, 0., rp.y, 0.)).xyz); } gbPud = wF * .34; } }
  #endif
}
#endif
`;
// the ground: soaked soil, slick lanes, and puddles that gather in the ruts. Runs inside main() where lane, dirt, rut, mid and uw already exist
export const WETGROUND = /* glsl */`
if (uWet > .001) { float wO = 1. - cvDry(vWP + vec3(0., .05, 0.)), wK = uWet * mix(.42, 1., wO) * (1. - uw); if (wK > .001) { float bare = max(lane, dirt), hol = gF2(p * .34 + 31.) * .62 + gF2(p * 1.15 + 5.) * .38 + rut * lane * .14 + dirt * .03, lvl = mix(.70, .515, wK * wK), pud = smoothstep(lvl, lvl + .035, hol) * smoothstep(.3, .75, bare) * smoothstep(.97, .995, inverseTransformDirection(nonPerturbedNormal, viewMatrix).y) * wK * wO, rim = smoothstep(lvl - .10, lvl + .02, hol) * bare * wK;
  diffuseColor.rgb *= 1. - wK * (.16 + .30 * bare) - rim * .10; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.27, .27, .26), pud); roughnessFactor = mix(roughnessFactor, mix(.66, .40, bare), wK); roughnessFactor = mix(roughnessFactor, .045, pud); vec3 wU = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); normal = normalize(mix(normal, wU, pud * .97));
  if (pud > .1 && vd < 22.) { vec2 rp = rnRip(p, uTime * 1.6) * uRain * (1. - vd / 22.) * .30 + (vec2(gV2(p * 5. + uTime * .9), gV2(p * 5. - uTime * .8 + 9.)) - .5) * .030; normal = normalize(normal + (viewMatrix * vec4(rp.x * pud, 0., rp.y * pud, 0.)).xyz); } gbPud = pud; } }
`;
/* ---- the final picture: puddle mirrors, rain veil, ground mist and the rainbow ---- */
export const POSTPARS = /* glsl */`
${PONDFN}
uniform float uWet, uRain, uVeil, uBow; uniform vec4 uMist, uMistD; uniform mat4 uHI; float gsq(float x){ return x * x; }
float pH1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float pV2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(pH1(i), pH1(i + vec2(1., 0.)), f.x), mix(pH1(i + vec2(0., 1.)), pH1(i + 1.), f.x), f.y); }
${ripple('pH1')}
float boxL(vec3 o, vec3 d, vec3 a, vec3 b, float L){ vec3 q = 1. / (d + vec3(1e-5)), s = (a - o) * q, t = (b - o) * q, n = min(s, t), f = max(s, t); return max(0., min(min(f.x, min(f.y, f.z)), L) - max(max(n.x, max(n.y, n.z)), 0.)); }
// how much of the way to this pixel runs indoors, where there is no weather
float inL(vec3 o, vec3 d, float L){ vec3 a = (uHI * vec4(o, 1.)).xyz, e = (uHI * vec4(d, 0.)).xyz; return boxL(o, d, vec3(-7., -1., -15.), vec3(7., 9.6, 15.), L) + boxL(a, e, vec3(-6.4, .2, -4.4), vec3(6.4, 7., 4.6), L) + boxL(a, e, vec3(6.4, .2, -3.9), vec3(11.2, 3.8, 1.9), L); }
float layer(float y){ float h = y - uMist.y; return h < 0. ? h : uMist.z * (1. - exp(-h / uMist.z)); }
vec3 bowC(float x){ return vec3(exp(-gsq((x - .84) / .17)) + .30 * exp(-gsq((x - .06) / .10)), exp(-gsq((x - .53) / .18)), exp(-gsq((x - .22) / .16))); }
// walk a reflected ray through the picture we already have: colour of what it meets, and how sure we are
float wT = 0.; // how far the last walk went
vec4 walk(vec3 w, vec3 R){ float t = .27, pt = 0.; // no dither: on calm water it shows as a screen of dots
  for (int i = 0; i < ${LITE ? 11 : 18}; i++) { vec3 q = (w + R * t - cp) * mat3(cm); if (q.z > -.1) break; vec2 u = q.xy / (-q.z) / pr.xy * .5 + .5; if (u.x < 0. || u.x > 1. || u.y > 1. || u.y < 0.) break; float dd = texture2D(tD, u).r, z = nf.x * nf.y / (nf.y - dd * (nf.y - nf.x)), g = -q.z - z; if (g > .02 && dd < .99999 && R.y * t > .07 && g < (t - pt) * 1.6 + .25 + t * .14) { float a = pt, b = t; for (int k = 0; k < ${LITE ? 4 : 5}; k++) { float m = (a + b) * .5; q = (w + R * m - cp) * mat3(cm); vec2 n = q.xy / (-q.z) / pr.xy * .5 + .5; float e = texture2D(tD, n).r, zz = nf.x * nf.y / (nf.y - e * (nf.y - nf.x)); if (-q.z > zz + .01) { b = m; u = n; } else a = m; } wT = b;
    // passed behind it rather than met it (the dark side of the dock): the search ends on the very outline, where pixels are half one thing and half another, so look a little further in
    float dk = 1.; { q = (w + R * b - cp) * mat3(cm); float e = texture2D(tD, u).r, zz = nf.x * nf.y / (nf.y - e * (nf.y - nf.x)); if (-q.z - zz > .05 + b * .014) { q = (w + R * mix(b, t, .45) - cp) * mat3(cm); u = q.xy / (-q.z) / pr.xy * .5 + .5; dk = .62; } } vec2 e = smoothstep(vec2(0.), vec2(.10), u) * smoothstep(vec2(0.), vec2(.08), 1. - u); return vec4(min(texture2D(tC, u).rgb, vec3(6.)) * dk, e.x * e.y); } pt = t; t *= ${LITE ? '1.55' : '1.32'}; }
  return vec4(0.); }
// take out the reflection a surface was drawn with and put in what really stands there
vec3 swapIn(vec3 c, vec3 was, vec3 is, float k){ vec3 e = was + 1e-4; e *= min(1., .8 * min(c.r / e.r, min(c.g / e.g, c.b / e.b))); return c + (is - e) * k; }
vec3 mirror(vec3 c, vec3 rd, float dist, float pud){ vec3 w = cp + rd * dist; float rk = max(0., 1. - dist / 13.); rk *= rk; vec2 rp = rnRip(w.xz, uTime * 1.6) * uRain * rk * .10 + (vec2(pV2(w.xz * 5. + uTime * .9), pV2(w.xz * 5. - uTime * .8 + 9.)) - .5) * .022 / (1. + dist * .08); vec3 R = normalize(vec3(rd.x, -rd.y, rd.z) + vec3(rp.x, 0., rp.y)); R.y = max(R.y, .01); float F = .03 + .97 * pow(1. - clamp(R.y, 0., 1.), 4.6); vec4 h = walk(w, R); return swapIn(c, skyBase(R) * F, h.rgb * F, pud * h.a * (1. - .6 * smoothstep(16., 42., dist))); }
${TINY ? '' : `// the pond: its own shader already mirrors the banks as seen from the middle; here come the dock, the ducks and whatever else is in view
vec3 pondIn(vec3 c, vec3 rd, float dist){ float t = (PDY - cp.y) / rd.y; if (t > dist || t > 170.) return c; vec3 w = cp + rd * t; vec2 p = (w.xz - PDC) / PDR; if (dot(p, p) > 1.4) return c; float an = atan(p.y, p.x); if (length(p) - 1. - .07 * sin(an * 3. + 1.) - .05 * sin(an * 5. + 2.2) > .06) return c;
  float rk = max(0., 1. - t / 26.), fk = max(0., 1. - t / 13.); vec2 g = (vec2(pV2(w.xz * 1.9 + uTime * .30), pV2(w.xz * 1.9 + 17. - uTime * .26)) - .5) * .050 * (1. - .7 * smoothstep(14., 45., t)) + (vec2(pV2(w.xz * 5.7 - uTime * .5), pV2(w.xz * 5.7 + 9. + uTime * .55)) - .5) * .034 * fk * fk + rnRip(w.xz, uTime * 1.6) * uRain * rk * .22; g /= 1. + .05 * t; vec3 R = normalize(vec3(rd.x, -rd.y, rd.z) + vec3(g.x, 0., g.y)); R.y = max(R.y, .012); float F = .05 + .95 * pow(1. - clamp(-rd.y, 0., 1.), 3.8); vec4 h = walk(w, R); return h.a < .01 ? c : swapIn(c, pondRef(w, R) * F, h.rgb * F, h.a * (.94 - .62 * smoothstep(9., 22., wT))); } // far trees come softer from the picture of the banks
`}vec3 air(vec3 c, vec3 rd, float dist, float sky){ float L = sky > .5 ? 850. : dist; vec3 hz = skyBase(normalize(vec3(rd.x, max(rd.y, .015), rd.z)));
  if (uBow > .002) { float k = -dot(rd, uSunDir); if (k > .56 && k < .86) { float a = acos(k) * 57.29578, far = smoothstep(40., 130., L); vec3 b = bowC((a - 40.5) / 2.05) + bowC(1. - (a - 50.3) / 3.3) * .30 + vec3(.16) * smoothstep(41.2, 39.6, a) * smoothstep(31., 40., a); b *= .72 + .5 * pV2(vec2(atan(rd.x, rd.z) * 5., rd.y * 3.) + 4.); c += b * uSunCol * uBow * far * .13; } }
  if (uVeil + uMist.x > 1e-5) { float in_ = inL(cp, rd, min(L, 80.)), F = L - in_;
    if (uVeil > 1e-5) { float y0 = max(cp.y, 0.), y1 = max(cp.y + rd.y * L, 0.), f = 1. - exp(-pow(F * uVeil * exp(-(y0 + y1) * .5 * .018), 1.15)); c = mix(c, hz, f); }
    if (uMist.x > 1e-4) { float M = min(L, 420.), e = abs(rd.y) < .0015 ? (rd.y < 0. ? -.0015 : .0015) : rd.y, y0 = cp.y, I = (layer(y0 + e * M) - layer(y0)) / e; I *= clamp((M - in_) / M, 0., 1.); I = max(I, 0.); float E = min(M, (e > 0. ? (uMist.y + uMist.z * 2.5 - y0) / e : M)); E = clamp(E, 2., 160.); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), n = 0.;
      for (int i = 0; i < ${LITE ? 2 : 4}; i++) { vec2 q = cp.xz + rd.xz * E * (float(i) + .35 + .5 * j) / ${LITE ? '2.' : '4.'}; q = vec2(q.x * .944 - q.y * .331, q.x * .331 + q.y * .944) * uMistD.zw + uMistD.xy; n += pV2(q) * .65 + pV2(q * 2.7 + 7.) * .35; } n = n / ${LITE ? '2.' : '4.'};
      float f = 1. - exp(-uMist.x * I * smoothstep(.12, .82, n) * 1.35); float s = max(dot(rd, uSunDir), 0.); c = mix(c, hz * 1.02 + uSunCol * uMist.w * (.03 + .20 * pow(s, 4.) + .42 * pow(s, 24.)), f * .985); } }
  return c; }
`;
/* ---- the sky dome ---- */
export const CLOUDFN = /* glsl */`
float gsq(float x){ return x * x; }
float gF2w(vec2 p){ return gV2(p) * .5 + gV2(p * 2.03 + 17.1) * .25 + gV2(p * 4.12 + 51.8) * .16; }
float cloudK(vec3 r){ vec2 q = r.xz / (r.y + .16); float n = gF2(q * .55 + uTime * .004) * .62 + gF2(q * 1.7 - uTime * .006 + 3.) * .38; return smoothstep(.62 - uCloud * .5, .95 - uCloud * .32, n) * smoothstep(.0, .22, r.y); }
`;
export const SKYVARS = 'uniform float uTime, uDay, uEnv, uOver, uHalo; uniform vec3 uGal, uGalC;';
export const NIGHTFN = /* glsl */`
// the band of our own galaxy, with its dust lanes
vec3 milky(vec3 r){ float b = dot(r, uGal); if (abs(b) > .5) return vec3(0.); float g = dot(r, uGalC) * .5 + .5, n = gV3(r * 4.) * .5 + gV3(r * 9. + 4.) * .3 + gV3(r * 21. + 8.) * .2; vec3 q = r * 7. + n * 2.2; float w = b + (n - .5) * .17, d = gV3(q) * .55 + ${LITE ? 'n * .45' : 'gV3(q * 2.3 + 3.) * .28 + gV3(q * 5.1) * .17'}, band = exp(-w * w * mix(34., 15., g * g)), dust = smoothstep(.36, .74, d) * exp(-gsq(b - .015 + (n - .5) * .12) * 190.); return vec3(.024, .027, .038) * band * (.35 + n * 1.05) * (.60 + .9 * g * g) * (1. - .80 * dust) * smoothstep(-.02, .30, r.y); }
float spot(vec2 p, float x, float y, float a, float b){ vec2 d = (p - vec2(x, y)) / vec2(a, b); return smoothstep(1.35, .45, length(d)); }
// the full moon as it hangs over Texas: seas on the upper left and right, Tycho and its rays near the bottom
vec4 moon(vec3 r){ vec3 X = normalize(cross(uSunDir, vec3(0., 1., 0.))), Y = cross(X, uSunDir); vec2 p = vec2(dot(r, X), dot(r, Y)) / .0272; float l = length(p), a = 1. - smoothstep(.955, 1.01, l); if (a <= 0.) return vec4(0.); float n = gF2(p * 3.1 + 9.), n2 = gF2(p * 8. + 2.), f = gV2(p * 17. + 3.); vec2 q = p + (vec2(n, gF2(p * 3.1 + 23.)) - .47) * .42;
  float m = 0.; m = max(m, spot(q, -.33, .44, .42, .34)); m = max(m, spot(q, .16, .40, .24, .22)); m = max(m, spot(q, .33, .14, .30, .24)); m = max(m, spot(q, .58, -.08, .18, .26)); m = max(m, spot(q, -.66, .06, .30, .52)); m = max(m, spot(q, -.38, .02, .30, .26) * .8); m = max(m, spot(q, -.16, -.32, .30, .22)); m = max(m, spot(q, -.56, -.40, .17, .17)); m = max(m, spot(q, .36, -.30, .14, .13) * .7); m = max(m, spot(p + (q - p) * .4, .74, .28, .11, .15)); m *= .72 + .5 * n2;
  vec2 t = p - vec2(-.12, -.70); float tl = length(t), an = atan(t.y, t.x), ray = exp(-tl * 2.0) * smoothstep(.40, .95, gV2(vec2(an * 6.5, 1.)) * .7 + n2 * .4) * .16 + exp(-tl * tl * 300.) * .20 - exp(-gsq((tl - .10) / .03)) * .05; ray += exp(-dot(p - vec2(-.33, .13), p - vec2(-.33, .13)) * 210.) * .16 + exp(-dot(p - vec2(-.62, .12), p - vec2(-.62, .12)) * 400.) * .14;
  float s = .60 - m * .36 + ray + (f - .5) * .06 + (n2 - .47) * .16; return vec4(vec3(1.03, 1., .93) * s * (1. - .14 * l * l), a); }
`;
export const SKYMAIN = /* glsl */`
void main(){ vec3 r = normalize(d); vec3 c = skyBase(r); float s = dot(r, uSunDir);
  if (r.y > 0.) { float k = cloudK(r); vec2 q = r.xz / (r.y + .16);
    if (uStars > .01 && uOver < .98) { c += milky(r) * uStars * (1. - k); }
    if (uDay < .5 && s > .9) c += vec3(.62, .72, .95) * (pow(s, 1500.) * .16 + pow(s, 240.) * .060 + pow(s, 40.) * .022) * (1. - k * .45) * (1. - uOver * .9);
    float th = smoothstep(.45, .8, gF2(q * .8 + 7. + uTime * .004)); vec3 cc = mix(uCloudCol, uCloudCol * .62 + skyBase(vec3(r.x, .05, r.z)) * .25, th) + uGlow * pow(max(s, 0.), 6.) * .7; c = mix(c, cc, k * .92);
    // solid overcast: a low rolling ceiling, brighter toward the skyline
    if (uOver > .002) { float a = ${N3}(q * .42 + uTime * .011), b = ${N3}(q * 1.35 - uTime * .016 + a * 1.7), e = a * .58 + b * .42; vec3 oc = mix(uSkyHor, uSkyTop, .62 * smoothstep(.0, .5, r.y)) * mix(.66, 1.24, smoothstep(.28, .62, e)); oc += uFl.w * vec3(.10, .115, .17) * smoothstep(.3, .6, e); c = mix(c, oc, uOver * smoothstep(.0, .10, r.y)); }
    if (uDay > .5) { if (uEnv > .5) c += uSunCol * 7. * smoothstep(.99965, .99985, s) * (1. - k * .85) * (1. - uOver); /* reflections keep the light they were balanced with */ else { float a = length(r - uSunDir); c += uSunCol * vec3(1., .96, .90) * (smoothstep(.0054, .0026, a) * 24. * (1. - k * .94) + (exp(-a * 80.) * 2.8 + exp(-a * 22.) * .52 + exp(-a * 7.) * .12) * (1. - k * .55)) * (1. - uOver); } }
    else if (s > .9993) { vec4 m = moon(r); c = mix(c, c * .10 + m.rgb * .92, m.a * (1. - k * .82) * (1. - uOver * .97)); }
    if (uHalo > .001) { float g = max(s, 0.); c += uSunCol * uHalo * (pow(g, 700.) * 1.5 + pow(g, 60.) * .32 + pow(g, 9.) * .12); }
  } else c = mix(c, uSkyHor * .8, 1.);
  gl_FragColor = vec4(c, 1.); }
`;
