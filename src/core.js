// Rendering core: sun cascades, boxed local lights, diffusion GI for the barn, snow cover on every
// material, and the HDR post pipeline (SSAO + sun shafts, fog, bloom, tone mapping).
import * as THREE from 'three';

import { QS, quality, LITE, TINY, touch, LAMPS } from './device.js';
import { WU, WETPARS, WETMAT, POSTPARS } from './skyfn.js';
export { QS, quality, LITE, TINY }; export const mobile = touch;
export const LN = LAMPS;
const v4s = () => Array.from({ length: LN }, () => new THREE.Vector4());
export const GRID = { cs: 0.2, x0: -13, z0: -21, nx: 130, nz: 210 };
// the farmhouse has its own bounce-light grid, in its own turned frame
export const HGRID = { cs: 0.2, x0: -7.6, z0: -6.2, nx: 100, nz: 64 };
// barn shell, shared by geometry, shaders and snow
export const BARN = { hw: 7, hl: 15, eave: 5.2, kneeX: 4.5, kneeY: 8.7, ridge: 11.2 };
export const roofY = x => { const a = Math.abs(x), B = BARN; return a < B.kneeX ? B.ridge + (B.kneeY - B.ridge) * a / B.kneeX : B.kneeY + (B.eave - B.kneeY) * (a - B.kneeX) / (B.hw - B.kneeX); };

export const U = {
  uTime: { value: 0 }, uWind: { value: 1 },
  uLP: { value: v4s() }, uLC: { value: v4s() }, uLA: { value: v4s() }, uLB: { value: v4s() }, uLN: { value: 0 },
  uGI: { value: null },
  uGIr: { value: new THREE.Vector4(GRID.x0, GRID.z0, 1 / (GRID.cs * GRID.nx), 1 / (GRID.cs * GRID.nz)) },
  uGIon: { value: 1 }, uAmb: { value: new THREE.Color(0.55, 0.52, 0.5) },
  uSky: { value: new THREE.Color() }, uGnd: { value: new THREE.Color() },
  uHI: { value: new THREE.Matrix4().makeTranslation(0, -9999, 0) }, uHG: { value: null }, uHGr: { value: new THREE.Vector4(HGRID.x0, HGRID.z0, 1 / (HGRID.cs * HGRID.nx), 1 / (HGRID.cs * HGRID.nz)) },
  uSnow: { value: 1 }, uTw: { value: [1, 1, 1, 1] },
  uSkyTop: { value: new THREE.Color() }, uSkyHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() },
  uStars: { value: 0 }, uCloud: { value: .5 }, uCloudCol: { value: new THREE.Color() }, uFogD: { value: .004 }, uDay: { value: 1 },
  uLeaf: { value: new THREE.Color(1, 1, 1) }, uLeaf2: { value: new THREE.Color(1, 1, 1) }, uEye: { value: new THREE.Vector3() }, uDry: { value: 0 }, ...WU, // uDry: how far round the eye nothing falls, because there is a roof on the truck
};
THREE.Material.prototype.onBeforeCompile = function (s) { Object.assign(s.uniforms, U); };
let pid = 0;
export const patch = (m, fn) => {
  const prev = m.userData.patched; m.userData.patched = prev ? s => { prev(s); fn(s); } : fn; const id = 'p' + pid++; let key = null;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); m.userData.patched(s); }; m.customProgramCacheKey = () => key ??= digest(m) || id; return m;
};
// Materials whose patches come out as the same code share one compiled program (a first visit on a phone is mostly compiling). Anything that only differs in numbers should pass them as uniforms.
const digest = m => { const L = THREE.ShaderLib, b = m.isMeshStandardMaterial ? L.physical : m.isMeshBasicMaterial ? L.basic : m.isMeshLambertMaterial ? L.lambert : m.isPointsMaterial ? L.points : null; if (!b) return '';
  try { const s = { uniforms: {}, vertexShader: b.vertexShader, fragmentShader: b.fragmentShader, defines: {} }; m.userData.patched(s); let h = 5381, g = 52711; for (const t of [s.vertexShader, s.fragmentShader]) for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); h = Math.imul(h, 33) ^ c; g = Math.imul(g, 31) + c | 0; } return `c${h >>> 0}.${g >>> 0}.${s.vertexShader.length}.${s.fragmentShader.length}`; } catch { return ''; } };

export const NOISE = /* glsl */`
float gH1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float gV2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gH1(i), gH1(i + vec2(1., 0.)), f.x), mix(gH1(i + vec2(0., 1.)), gH1(i + 1.), f.x), f.y); }
float gF2(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * gV2(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
float gH3(vec3 p){ p = fract(p * vec3(.1031, .11369, .13787)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
float gV3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(gH3(i), gH3(i + vec3(1,0,0)), f.x), mix(gH3(i + vec3(0,1,0)), gH3(i + vec3(1,1,0)), f.x), f.y), mix(mix(gH3(i + vec3(0,0,1)), gH3(i + vec3(1,0,1)), f.x), mix(gH3(i + vec3(0,1,1)), gH3(i + vec3(1)), f.x), f.y), f.z); }
`;
export const SKYFN = /* glsl */`
uniform vec3 uSkyTop, uSkyHor, uGlow, uSunDir, uSunCol, uCloudCol, uAur; uniform vec4 uFl; uniform float uStars, uCloud;
vec3 skyBase(vec3 d){ float h = max(d.y, 0.); vec3 c = mix(uSkyHor, uSkyTop, 1. - exp(-h * 3.4)); float s = max(dot(d, uSunDir), 0.); c += uGlow * (pow(s, 5.) * .30 + pow(s, 40.) * .45) * exp(-h * 1.2); float nz = max(-d.z, 0.); c += uAur * nz * nz * exp(-(h - .24) * (h - .24) * 14.); if (uFl.w > .001) c += vec3(.42, .50, .85) * uFl.w * pow(max(dot(normalize(d.xz + 1e-5), uFl.xy), 0.), 6.) * exp(-h * 5.); return c; }
`;
// inside the farmhouse? q is in the house's own frame
export const HSIN = /* glsl */`bool hsIn(vec3 q){ return q.y > .3 && ((abs(q.x) < 6.41 && q.z > -4.41 && q.z < (q.x > -5.70 && q.x < -.70 ? 4.89 : 4.41) && q.y < 7.02) || (q.x >= 6.41 && q.x < 11.25 && q.z > -3.95 && q.z < 1.95 && q.y < 3.78)); }
bool pvIn(vec3 q){ return q.x > 5.7 && q.x < 12.7 && q.z > -10.75 && q.z < -4.0 && q.y > .3 && q.y < 4.99 - abs(q.z + 7.6) * .5454; }`;
const C = THREE.ShaderChunk;
C.lights_pars_begin = /* glsl */`
#define GB_LN ${LN}
uniform vec4 uLP[GB_LN]; uniform vec4 uLC[GB_LN]; uniform vec4 uLA[GB_LN]; uniform vec4 uLB[GB_LN];
uniform int uLN; uniform sampler2D uGI; uniform vec4 uGIr; uniform float uGIon;
uniform vec3 uSky, uGnd, uAmb; uniform float uSnow; uniform mat4 uHI; uniform sampler2D uHG; uniform vec4 uHGr;
${HSIN}
vec4 hsTap(vec2 xz, float up){ vec2 uv = clamp((xz - uHGr.xy) * uHGr.zw, .004, .996); return mix(texture2D(uHG, vec2(uv.x, uv.y * .5)), texture2D(uHG, vec2(uv.x, uv.y * .5 + .5)), up); }
#ifndef GB_TIME
#define GB_TIME
uniform float uTime;
#endif
float brRoof(float x){ float a = abs(x); return a < ${BARN.kneeX.toFixed(2)} ? mix(${BARN.ridge.toFixed(2)}, ${BARN.kneeY.toFixed(2)}, a / ${BARN.kneeX.toFixed(2)}) : mix(${BARN.kneeY.toFixed(2)}, ${BARN.eave.toFixed(2)}, (a - ${BARN.kneeX.toFixed(2)}) / ${(BARN.hw - BARN.kneeX).toFixed(2)}); }
float brIn(vec3 p){ return step(abs(p.x), ${(BARN.hw + .02).toFixed(2)}) * step(abs(p.z), ${(BARN.hl + .02).toFixed(2)}) * step(p.y, brRoof(p.x) + .04); }
vec4 gbTap(vec2 xz, float up){
  vec2 uv = (xz - uGIr.xy) * uGIr.zw; vec2 e = abs(uv - .5) * 2.; float edge = 1. - smoothstep(.86, .99, max(e.x, e.y));
  uv = clamp(uv, .004, .996); vec4 t = mix(texture2D(uGI, vec2(uv.x, uv.y * .5)), texture2D(uGI, vec2(uv.x, uv.y * .5 + .5)), up);
  return vec4(t.rgb * edge, mix(1., t.a, edge));
}
vec4 gbGI(vec3 p, vec3 fn, vec3 n){
  if (uGIon < .5) return vec4(uAmb * (.8 + .2 * n.y), 0.);
  { vec3 hq = (uHI * vec4(p, 1.)).xyz; if (hsIn(hq)) { vec3 hf = (uHI * vec4(fn, 0.)).xyz, hn = (uHI * vec4(n, 0.)).xyz; float hu = smoothstep(3.45, 3.9, hq.y); vec2 q = hq.xz + hf.xz * .30; vec4 a = hsTap(q, hu), b = hsTap(q + hn.xz * .7, hu); vec4 g = vec4(mix(a.rgb, min(b.rgb, a.rgb * 2.5), .5), a.a); g.rgb *= .84 + .16 * n.y; return g; } }
  float up = smoothstep(2.6, 3.9, p.y); vec3 q = p + fn * .28;
  vec4 a = gbTap(q.xz, up), b = gbTap(q.xz + n.xz * .8, up); vec4 g = vec4(mix(a.rgb, min(b.rgb, a.rgb * 2.5), .5), a.a);
  float roof = step(brRoof(p.x) + .06, p.y + fn.y * .05); g.a = mix(g.a, 1., roof); g.rgb *= 1. - roof * .9; g.rgb *= .82 + .18 * n.y; return g;
}
#ifdef GB_HAIR
vec3 gFlow; float gGl = 1.;
float gbKK(vec3 l, vec3 v, vec3 n){ vec3 h = normalize(l + v); float a = dot(normalize(gFlow + n * .10), h), b = dot(normalize(gFlow - n * .16), h); return (pow(max(0., 1. - a * a), 46.) * .7 + pow(max(0., 1. - b * b), 14.) * .28) * smoothstep(-.05, .45, dot(n, l)) * gGl; }
#endif
vec3 gbHash3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
` + NOISE.replace(/gH1|gV2|gF2|gH3|gV3/g, m => 'x' + m) + WETPARS + C.lights_pars_begin;

let lf = C.lights_fragment_begin; const a0 = lf.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), a1 = lf.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
lf = lf.slice(0, a0) + /* glsl */`
#if NUM_DIR_LIGHTS > 0 && defined( RE_Direct )
{ getDirectionalLightInfo( directionalLights[ 0 ], directLight ); float gsh = 1.;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
  if (receiveShadow) {
    vec3 c0 = abs(vDirectionalShadowCoord[0].xyz * 2. - 1.); float k = smoothstep(.86, .97, max(c0.x, max(c0.y, c0.z)));
    float s0 = k < 1. ? getShadow( directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, 1., directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0] ) : 1.;
    float s1 = k > 0. ? getShadow( directionalShadowMap[1], directionalLightShadows[1].shadowMapSize, 1., directionalLightShadows[1].shadowBias, directionalLightShadows[1].shadowRadius, vDirectionalShadowCoord[1] ) : 1.;
    gsh = mix(s0, s1, k);
  }
  #endif
  directLight.color *= gsh;
  #ifdef GB_SUNK
  directLight.color *= GB_SUNK;
  #endif
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  #ifdef GB_HAIR
  gbHr += directLight.color * gbKK(directLight.direction, geometryViewDir, geometryNormal);
  #endif
  #ifdef GB_SSS
  gbSSS += directLight.color * pow(saturate((dot(geometryNormal, directLight.direction) + .7) / 1.7), 2.);
  #endif
}
#endif
` + lf.slice(a1);
C.lights_fragment_begin = lf.replace('IncidentLight directLight;', /* glsl */`
IncidentLight directLight;
vec3 gbW = cameraPosition + (vec4(geometryPosition, 0.) * viewMatrix).xyz;
vec3 gbN = inverseTransformDirection(geometryNormal, viewMatrix);
vec3 gbSSS = vec3(0.); vec3 gbHQ = (uHI * vec4(gbW, 1.)).xyz; float gbHS = hsIn(gbHQ) ? 1. : 0.;
#ifdef GB_HAIR
vec3 gbHr = vec3(0.);
#endif
#ifdef RE_Direct
for (int i = 0; i < uLN; i++) {
  if (uLC[i].w != gbHS) continue; vec3 gbQ = gbHS > .5 ? gbHQ : gbW; if (any(lessThan(gbQ, uLA[i].xyz)) || any(greaterThan(gbQ, uLB[i].xyz))) continue;
  vec3 gL = uLP[i].xyz - gbW; float gd2 = dot(gL, gL), gr = uLP[i].w; if (gd2 > gr * gr) continue;
  float gw = 1. - gd2 * gd2 / (gr * gr * gr * gr);
  directLight.direction = normalize((viewMatrix * vec4(gL, 0.)).xyz); directLight.color = uLC[i].rgb * (gw * gw / (gd2 + .3)); directLight.visible = true;
  RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
  #ifdef GB_HAIR
  gbHr += directLight.color * gbKK(directLight.direction, geometryViewDir, geometryNormal);
  #endif
  #ifdef GB_SSS
  gbSSS += directLight.color * pow(saturate((dot(geometryNormal, directLight.direction) + .7) / 1.7), 2.);
  #endif
}
#endif
`);
C.lights_fragment_maps = /* glsl */`
#if defined( RE_IndirectDiffuse )
  vec3 gbFN = inverseTransformDirection(nonPerturbedNormal, viewMatrix);
  vec4 gbG = gbGI(gbW, gbFN, gbN);
  vec3 gbAmb = gbG.rgb + mix(uGnd, uSky, gbN.y * .5 + .5) * gbG.a;
  irradiance += gbAmb * PI;
  #ifdef GB_SSS
    gbSSS += gbAmb * PI * .8; totalEmissiveRadiance += diffuseColor.rgb * gbSSS * GB_SSS * RECIPROCAL_PI;
  #endif
  #ifdef GB_HAIR
    totalEmissiveRadiance += (gbHr + gbAmb * .10 * gGl) * (diffuseColor.rgb * 1.5 + .022) * GB_HAIR;
  #endif
  #ifdef GB_FUZZ
    totalEmissiveRadiance += diffuseColor.rgb * gbAmb * GB_FUZZ * pow(1. - saturate(dot(geometryNormal, geometryViewDir)), 3.);
  #endif
  #ifdef GB_GLITTER
  { float gdist = length(vViewPosition); vec3 gc = floor(gbW * GB_GLITTER), gh = gbHash3(gc + 71.); vec3 gv = inverseTransformDirection(geometryViewDir, viewMatrix);
    float gs = fract(gh.x + dot(gv, gh.yzx * 5.) + dot(gv, vec3(3., 1., 2.))); vec3 gf = fract(gbW * GB_GLITTER) - .5;
    float gm = smoothstep(.985, 1., gs) * smoothstep(.5, .1, length(gf)) * smoothstep(12., 3., gdist);
    totalEmissiveRadiance += gm * (gbAmb * 3. + reflectedLight.directDiffuse * 3.) * uSnow; }
  #endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  vec3 gbRT = uGIon < .5 ? vec3(1.) : gbG.rgb * 1.4 + gbG.a * vec3(1.);
  radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * gbRT;
  #ifdef USE_CLEARCOAT
    clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness ) * gbRT;
  #endif
#endif
`;
// albedo textures carry roughness in alpha
C.roughnessmap_fragment = C.roughnessmap_fragment.replace('texelRoughness.g', 'texelRoughness.a');
// snow settles on anything outdoors that faces up
C.normal_fragment_maps += `\n#ifdef GB_CARD\n normal *= faceDirection; nonPerturbedNormal *= faceDirection;\n#endif\n`;
C.emissivemap_fragment += /* glsl */`
#if defined( STANDARD ) && !defined( GB_NOSNOW )
if (uSnow > .001) { vec3 sW = cameraPosition + (vec4(-vViewPosition, 0.) * viewMatrix).xyz; vec3 sQ = (uHI * vec4(sW, 1.)).xyz; float sH = snIn(sW, sQ); vec3 sN = inverseTransformDirection(normal, viewMatrix); vec3 sG = inverseTransformDirection(nonPerturbedNormal, viewMatrix);
  float sn = xgF2(sW.xz * 3.1 + sW.y * 1.7), sm = smoothstep(.42, .72, mix(sG.y, sN.y, .35) + (sn - .45) * .55) * (1. - max(brIn(sW - vec3(0., .02, 0.)), step(abs(sW.x), 2.3) * step(abs(sW.z), 15.2) * step(sW.y, 4.2)));
  #ifdef GB_CARD
  sm = smoothstep(.70, .92, mix(sG.y, sN.y, .3) + (sn - .45) * 1.1) * .86 * (1. - max(brIn(sW - vec3(0., .02, 0.)), step(abs(sW.x), 2.3) * step(abs(sW.z), 15.26) * step(sW.y, 4.2)));
  #endif
  #ifdef GB_SNOWK
  sm = clamp(sm * GB_SNOWK, 0., 1.);
  #endif
  // the steep lower pitch of the barn roof: covered, but for a few places where it slid off the warm tin
  { float rx = abs(sW.x), rz = abs(sW.z); if (rx > 4.4 && rx < 7.62 && rz < 15.95 && sG.y > .3 && abs(sW.y - brRoof(sW.x)) < .45) { float e = (7.5 - rx) / 3., a = xgV2(vec2(sW.z * .40 + step(0., sW.x) * 23., 3.7)), g = smoothstep(.585, .635, a + (sn - .45) * .025), L = g * (.20 + .34 * xgV2(vec2(sW.z * .33 + 5., 9.)) + (sn - .45) * .10), b = smoothstep(0., .03, L - e); diffuseColor.rgb *= 1. - .35 * b * smoothstep(.10, .02, L - e); sm = mix(.90 + .10 * smoothstep(.25, .55, xgV2(sW.yz * vec2(1.6, .55) + 4.)), .06, b); } }
  sm *= uSnow * sH; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80, .85, .93), sm); roughnessFactor = mix(roughnessFactor, .8, sm); metalnessFactor *= 1. - sm; normal = normalize(mix(normal, nonPerturbedNormal, sm * .7)); }
#endif
` + WETMAT;
C.opaque_fragment += '\n#if defined( STANDARD ) && defined( OPAQUE )\n gl_FragColor.a += gbPud;\n#elif defined( STANDARD ) && defined( ALPHA_TO_COVERAGE )\n if (uShot > .5) gl_FragColor.a = 1.;\n#endif\n#ifdef STANDARD\n gl_FragColor.rgb = clamp(gl_FragColor.rgb, 0., 120.); /* slivers at an outline can shade far below zero, and bloom turns one such pixel into a coloured orb */\n#endif'; // how much of a mirror this spot is, for the last pass

/* ------------------------------------------------------------------ GI */
export class GISolver {
  constructor(grid = GRID, name = 'uGI') {
    this.G = grid; const { nx, nz } = grid, n = nx * nz; this.n = n;
    this.w = [new Float32Array(n).fill(1), new Float32Array(n).fill(1)]; this.inside = [new Uint8Array(n), new Uint8Array(n)];
    this.v = [new Float32Array(n * 3), new Float32Array(n * 3)]; this.sky = [new Float32Array(n), new Float32Array(n)];
    this.half = new Uint16Array(n * 2 * 4); this.tex = new THREE.DataTexture(this.half, nx, nz * 2, THREE.RGBAFormat, THREE.HalfFloatType);
    this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; this.tex.generateMipmaps = false; U[name].value = this.tex;
  }
  rect(f, x0, x1, z0, z1, val, arr = this.w[f]) { const { cs, nx, nz } = this.G; for (let j = 0; j < nz; j++) { const z = this.G.z0 + (j + .5) * cs; if (z < z0 || z > z1) continue; for (let i = 0; i < nx; i++) { const x = this.G.x0 + (i + .5) * cs; if (x < x0 || x > x1) continue; arr[j * nx + i] = val; } } }
  prepare() {
    const { nx, nz, cs } = this.G;
    this.co = [0, 1].map(f => {
      const w = this.w[f], ins = this.inside[f], n = this.n, wx = new Float32Array(n), wz = new Float32Array(n), inv = new Float32Array(n), list = [];
      for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const k = j * nx + i; if (!w[k]) continue; wx[k] = Math.min(w[k], w[k + 1]); wz[k] = Math.min(w[k], w[k + nx]); list.push(k); }
      for (const k of list) { const lam = ins[k] ? 4.6 : 1.8; inv[k] = 1 / (wx[k] + wx[k - 1] + wz[k] + wz[k - nx] + (cs / lam) ** 2); }
      return { wx, wz, inv, list: Int32Array.from(list) };
    });
    for (const f of [0, 1]) {
      const { wx, wz, list } = this.co[f], s = this.sky[f], ins = this.inside[f];
      if (!this.warm) for (let k = 0; k < this.n; k++) s[k] = ins[k] ? 0 : 1;
      for (let it = 0; it < 90; it++) for (const k of list) { if (!ins[k]) continue; const d = wx[k] + wx[k - 1] + wz[k] + wz[k - nx] + (cs / 2.6) ** 2; const nv = (wx[k] * s[k + 1] + wx[k - 1] * s[k - 1] + wz[k] * s[k + nx] + wz[k - nx] * s[k - nx]) / d; s[k] += 1.7 * (nv - s[k]); }
    }
    this.warm = true;
  }
  solve(f, srcs, iters = 60) {
    const { nx, cs, nz } = this.G, { wx, wz, inv, list } = this.co[f], v = this.v[f], s = new Float32Array(this.n * 3);
    for (const L of srcs) {
      const ci = Math.round((L.x - this.G.x0) / cs - .5), cj = Math.round((L.z - this.G.z0) / cs - .5), R = 3, cells = [];
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const k = (cj + j) * nx + ci + i; if (i * i + j * j <= R * R && ci + i > 0 && ci + i < nx - 1 && cj + j > 0 && cj + j < nz - 1 && this.w[f][k] > .5) cells.push(k); }
      for (const k of cells) for (let c = 0; c < 3; c++) s[k * 3 + c] += L.c[c] / cells.length;
    }
    const om = 1.82, u = nx * 3;
    for (let it = 0; it < iters; it++) { const rev = it & 1, n = list.length; for (let q = 0; q < n; q++) { const k = rev ? list[n - 1 - q] : list[q], k3 = k * 3, iv = inv[k], a = wx[k], b = wx[k - 1], c = wz[k], d = wz[k - nx]; for (let p = k3; p < k3 + 3; p++) v[p] += om * ((a * v[p + 3] + b * v[p - 3] + c * v[p + u] + d * v[p - u] + s[p]) * iv - v[p]); } }
    const w = this.w[f], sky = this.sky[f], off = f * this.n * 4, H = THREE.DataUtils.toHalfFloat, h = this.half;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i; let r = 0, g = 0, b = 0, a = 0;
      if (w[k]) { r = v[k * 3]; g = v[k * 3 + 1]; b = v[k * 3 + 2]; a = sky[k]; }
      else { let n = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const q = (j + dj) * nx + i + di; if (q < 0 || q >= this.n || !w[q] || !this.inside[f][q]) continue; r += v[q * 3]; g += v[q * 3 + 1]; b += v[q * 3 + 2]; a += sky[q]; n++; } if (n) { r /= n; g /= n; b /= n; a /= n; } }
      const o = off + k * 4; h[o] = H(Math.max(0, r)); h[o + 1] = H(Math.max(0, g)); h[o + 2] = H(Math.max(0, b)); h[o + 3] = H(a);
    }
    this.tex.needsUpdate = true;
  }
}

/* -------------------------------------------------------------- lights */
export class LightRig {
  constructor(scene, nShadow) {
    this.list = []; this.gi = new GISolver(); this.dirty = [true, true]; this.left = [0, 0]; this.slots = []; this.sun = [];
    for (let i = 0; i < nShadow; i++) {
      const l = new THREE.PointLight(0xffffff, 0, 14, 2); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.radius = 3; l.shadow.bias = -0.004; l.shadow.normalBias = 0.03;
      l.shadow.camera.near = .15; l.shadow.camera.far = 14; l.shadow.autoUpdate = false; l.position.set(0, -50, 0); scene.add(l); this.slots.push({ l, src: null });
    }
  }
  // o: {name, x,y,z, color, power, r, box:[x0,y0,z0,x1,y1,z1], on, gi, shadow, flick, mats:[{m, on, off}], out}
  add(o) { const c = new THREE.Color(o.color ?? 0xffb566), L = { on: true, gi: .1, r: 10, flick: null, shadow: 0, mats: [], sw: 0, level: 1, box: [-1e3, -50, -1e3, 1e3, 99, 1e3], k: 1, ...o, col: c, floor: o.floor ?? (o.y > 3.6 ? 1 : 0) }; L.level = L.on ? 1 : 0; this.list.push(L); return L; }
  toggle(L, on = !L.on) { L.on = on; (L.hs ? this.house : this).dirty[L.floor] = true; }
  // relax the bounce light of one building a little each frame; o holds { gi, dirty, left, sun }
  bounce(o, hs) {
    for (const f of [0, 1]) if (o.dirty[f] || o.left[f] > 0) {
      o.left[f] = o.dirty[f] ? 50 : o.left[f] - 1; o.dirty[f] = false;
      o.gi.solve(f, this.list.filter(L => L.on && !!L.hs === hs && L.floor === f && L.gi).map(L => { const s = L.power * L.gi; return { x: hs ? L.lx : L.x, z: hs ? L.lz : L.z, c: [L.col.r * s, L.col.g * s, L.col.b * s] }; }).concat(o.sun.filter(q => q.f === f)), o.warm ? (LITE ? 8 : 16) : 700);
      if (o.warm) break;
    }
    o.warm = true;
  }
  update(dt, t, P, stir) {
    for (const L of this.list) { L.level += ((L.on ? 1 : 0) - L.level) * Math.min(1, dt * 12); L.f = L.flick ? L.flick(t) : 1; for (const q of L.mats) (q.p ? q.m[q.p] : q.m.color).copy(q.on).multiplyScalar(L.level * L.f).add(q.off); }
    this.bounce(this, false); if (this.house) this.bounce(this.house, true);
    const act = []; for (const L of this.list) { if (L.level < .004 || L.k <= .01 || (L.vis && !L.vis())) continue; const d = Math.hypot(L.x - P.x, L.y - P.y, L.z - P.z); if (d > (L.far ?? 60)) continue; L.score = d - (L.shadow > 0 ? 2 : 0) + (L.sw > 0 ? -1 : 0); act.push(L); }
    act.sort((a, b) => a.score - b.score);
    const want = act.filter(L => L.shadow > 0 && L.score < 16).slice(0, this.slots.length);
    for (const s of this.slots) { if (s.src && (!want.includes(s.src))) { s.src.sw -= dt * 4; if (s.src.sw <= 0) { s.src.sw = 0; s.src = null; s.l.intensity = 0; } } else if (s.src) s.src.sw = Math.min(1, s.src.sw + dt * 3); }
    for (const L of want) if (!this.slots.some(s => s.src === L)) { const s = this.slots.find(s => !s.src); if (!s) break; s.src = L; s.l.position.set(L.x, L.y, L.z); s.l.color.copy(L.col); s.l.distance = L.r + 2; s.l.shadow.needsUpdate = true; break; }
    this.fr = (this.fr || 0) + 1;
    this.slots.forEach((s, i) => { if (s.src) { s.l.intensity = s.src.power * s.src.k * s.src.sw * s.src.level * s.src.f; if (stir && this.fr % (this.slots.length * 3) === i * 3) s.l.shadow.needsUpdate = true; } });
    let n = 0; for (const L of act) { if (n >= LN) break; const k = L.power * L.k * L.level * L.f * (1 - L.sw); if (k < .002) continue; U.uLP.value[n].set(L.x, L.y, L.z, L.r); U.uLC.value[n].set(L.col.r * k, L.col.g * k, L.col.b * k, L.hs ? 1 : 0); const b = L.box; U.uLA.value[n].set(b[0], b[1], b[2], 0); U.uLB.value[n].set(b[3], b[4], b[5], 0); n++; }
    U.uLN.value = n;
  }
}

/* two sun cascades: a crisp one that follows the walker and a wide one refreshed on demand */
export class Sun {
  constructor(scene, near, far) {
    this.half = [LITE ? 15 : 19, 120]; this.last = new THREE.Vector3(1e9, 0, 0); this.farDirty = true; this.fr = 0;
    this.l = [near, far].map((n, i) => { const l = new THREE.DirectionalLight(0xffffff, 1); l.castShadow = true; l.shadow.mapSize.set(n, n); const c = l.shadow.camera, h = this.half[i]; c.left = c.bottom = -h; c.right = c.top = h; c.near = 1; c.far = i ? 420 : 130; l.shadow.bias = i ? -.0012 : -.0004; l.shadow.normalBias = i ? .22 : .035; l.shadow.radius = i ? 1.2 : 1.7; l.shadow.autoUpdate = false; scene.add(l, l.target); return l; });
    this.dir = new THREE.Vector3(0, 1, 0); this.far = [-10, 0]; // where the wide, slow shadow map is centred
  }
  set(dir, col, k) { if (dir.distanceTo(this.dir) > .002) { this.dir.copy(dir); this.farDirty = true; this.last.set(1e9, 0, 0); } for (const l of this.l) { l.color.copy(col); l.intensity = k; } }
  place(i, x, y, z) { const l = this.l[i], h = this.half[i], tx = 2 * h / l.shadow.mapSize.x, d = this.dir; const r = new THREE.Vector3(d.z, 0, -d.x).normalize(), u = new THREE.Vector3().crossVectors(d, r), p = new THREE.Vector3(x, y, z); const a = p.dot(r), b = p.dot(u); p.addScaledVector(r, Math.round(a / tx) * tx - a).addScaledVector(u, Math.round(b / tx) * tx - b); l.target.position.copy(p); l.position.copy(p).addScaledVector(d, i ? 220 : 70); l.target.updateMatrixWorld(); l.updateMatrixWorld(); l.shadow.needsUpdate = true; }
  update(P, yaw, every, movers) {
    this.fr++; if (this.farDirty) { this.farDirty = false; movers(false); this.place(1, this.far[0], 0, this.far[1]); this.place(0, P.x, P.y, P.z); this.restore = movers; return; }
    if (this.restore) { this.restore(true); this.restore = null; }
    if (this.fr % every === 0) { const h = this.half[0] * .5; this.place(0, P.x - Math.sin(yaw) * h, P.y + 1, P.z - Math.cos(yaw) * h); }
  }
}

/* ---------------------------------------------------------------- post */
const VS = `varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
export class Post {
  constructor(renderer, q) {
    this.r = renderer; this.q = q; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    this.mesh = new THREE.Mesh(g); this.mesh.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.mesh);
    const M = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false }), T = () => ({ value: null }), sky = Object.fromEntries(['uSkyTop', 'uSkyHor', 'uGlow', 'uSunDir', 'uSunCol', 'uCloudCol', 'uStars', 'uCloud', 'uFogD', 'uTime', 'uHI', ...Object.keys(WU)].map(k => [k, U[k]]));
    this.cm = { value: new THREE.Matrix4() }; this.cp = { value: new THREE.Vector3() }; this.pr = { value: new THREE.Vector4() }; this.nf = { value: new THREE.Vector2() };
    this.mAO = M({ tD: T(), tS: T(), uSM: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, pr: this.pr, nf: this.nf, cm: this.cm, cp: this.cp, sh: { value: 1 }, uHI: U.uHI }, `
      #include <packing>
      varying vec2 v; uniform sampler2D tD, tS; uniform mat4 uSM, cm, uHI; ${HSIN} uniform vec3 cp; uniform vec2 px; uniform vec4 pr; uniform vec2 nf; uniform float sh;
      float lz(vec2 u){ float d = texture2D(tD, u).r; return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }
      vec3 P(vec2 u){ float z = lz(u); return vec3((u * 2. - 1.) * pr.xy * z, -z); }
      float rf(float x){ float a = abs(x); return a < ${BARN.kneeX.toFixed(2)} ? mix(${BARN.ridge.toFixed(2)}, ${BARN.kneeY.toFixed(2)}, a / ${BARN.kneeX.toFixed(2)}) : mix(${BARN.kneeY.toFixed(2)}, ${BARN.eave.toFixed(2)}, (a - ${BARN.kneeX.toFixed(2)}) / ${(BARN.hw - BARN.kneeX).toFixed(2)}); }
      void main(){
        vec3 p = P(v); float a0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); float shaft = 0.;
        if (sh > .5) { vec3 rd = (cm * vec4((v * 2. - 1.) * pr.xy, -1., 0.)).xyz; float rl = length(rd); rd /= rl; float L = min(-p.z * rl, 30.), ds = L / 18.;
          for (int i = 0; i < 18; i++) { vec3 w = cp + rd * ds * (float(i) + a0); vec3 c = (uSM * vec4(w, 1.)).xyz; if (any(lessThan(c, vec3(0.))) || any(greaterThan(c, vec3(1.)))) continue;
            float in_ = max(step(abs(w.x), 7.) * step(abs(w.z), 15.) * step(w.y, rf(w.x)), hsIn((uHI * vec4(w, 1.)).xyz) ? 1. : 0.); shaft += step(c.z - .0015, unpackRGBAToDepth(texture2D(tS, c.xy))) * mix(.10, 1., in_) * ds; } shaft *= .05; }
        if (-p.z > 70.) { gl_FragColor = vec4(1., -p.z / 100., shaft, 1.); return; }
        vec3 r = P(v + vec2(px.x, 0.)), l = P(v - vec2(px.x, 0.)), t = P(v + vec2(0., px.y)), b = P(v - vec2(0., px.y));
        vec3 dx = abs(r.z - p.z) < abs(l.z - p.z) ? r - p : p - l, dy = abs(t.z - p.z) < abs(b.z - p.z) ? t - p : p - b; vec3 n = normalize(cross(dx, dy));
        float R = .7, s = 0.; float rad = min(R / (-p.z * pr.y) * .5, .22);
        for (int i = 0; i < 16; i++) { float f = (float(i) + .5) / 16.; float a = (a0 + f * 5.) * 6.2831; vec2 o = vec2(cos(a) * pr.y / pr.x, sin(a)) * rad * f; vec3 d = P(v + o) - p; float dd = dot(d, d), dn = dot(d, n) - .012 - .003 * -p.z; s += max(0., 1. - dd / (R * R)) * max(0., dn) / (sqrt(dd) + .02); }
        gl_FragColor = vec4(pow(clamp(1. - s / 16. * 2.8, 0., 1.), 1.3), -p.z / 100., shaft, 1.);
      }`);
    this.mBlur = M({ t: T(), d: { value: new THREE.Vector2() } }, `varying vec2 v; uniform sampler2D t; uniform vec2 d;
      void main(){ vec3 c = texture2D(t, v).rgb; float s = c.r, w = 1., z = c.b, y = 1.; for (int i = -4; i <= 4; i++) { if (i == 0) continue; vec3 q = texture2D(t, v + d * float(i)).rgb; float e = exp(-float(i * i) * .09), k = e * max(0., 1. - abs(q.g - c.g) * 100. / (.05 + c.g * 4.)); s += q.r * k; w += k; z += q.b * e; y += e; } gl_FragColor = vec4(s / w, c.g, z / y, 1.); }`);
    this.mDown = M({ t: T(), px: { value: new THREE.Vector2() }, first: { value: 0 }, th: { value: 1 } }, `varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float first, th;
      vec3 S(vec2 o){ vec3 c = texture2D(t, v + o * px).rgb; if (first > .5) { c = vec3(c.r > 0. ? min(c.r, 24.) : 0., c.g > 0. ? min(c.g, 24.) : 0., c.b > 0. ? min(c.b, 24.) : 0.); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(th, th * 3.5, l); c /= 1. + l * .06; } return c; }
      void main(){ vec3 c = S(vec2(0.)) * .125 + (S(vec2(-1., -1.)) + S(vec2(1., -1.)) + S(vec2(-1., 1.)) + S(vec2(1., 1.))) * .125 + (S(vec2(-2., 0.)) + S(vec2(2., 0.)) + S(vec2(0., 2.)) + S(vec2(0., -2.))) * .0625 + (S(vec2(-2.)) + S(vec2(2.)) + S(vec2(2., -2.)) + S(vec2(-2., 2.))) * .03125; gl_FragColor = vec4(c, 1.); }`);
    this.mUp = M({ t: T(), b: T(), px: { value: new THREE.Vector2() }, k: { value: .85 } }, `varying vec2 v; uniform sampler2D t, b; uniform vec2 px; uniform float k;
      void main(){ vec3 c = vec3(0.); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { float w = (2. - abs(float(x))) * (2. - abs(float(y))) / 16.; c += texture2D(t, v + vec2(x, y) * px).rgb * w; } gl_FragColor = vec4(texture2D(b, v).rgb + c * k, 1.); }`);
    this.mOut = M({ tC: T(), tA: T(), tB: T(), tD: T(), expo: { value: 1 }, fade: { value: 1 }, warm: { value: 1 }, shk: { value: 1 }, pr: this.pr, nf: this.nf, cm: this.cm, cp: this.cp, ...sky }, `
      varying vec2 v; uniform sampler2D tC, tA, tB, tD; uniform float expo, uTime, fade, warm, uFogD, shk; uniform vec4 pr; uniform vec2 nf; uniform mat4 cm; uniform vec3 cp; ${SKYFN} ${POSTPARS}
            vec3 aces(vec3 c){ const mat3 a = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777), b = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602); c = a * c; c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081); return clamp(b * c, 0., 1.); }
      vec3 neutral(vec3 c){ float s = .76, d = .15; float x = min(c.r, min(c.g, c.b)); float o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < s) return c; float e = 1. - s; float np = 1. - e * e / (p + e - s); c *= np / p; float g = 1. - 1. / (d * (p - np) + 1.); return mix(c, vec3(np), g); }
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime) * 43758.5453); }
      void main(){
        vec3 c = texture2D(tC, v).rgb; vec4 A = texture2D(tA, v); float l = dot(c, vec3(.25, .6, .15));
        c *= mix(A.r, 1., smoothstep(1.2, 3.5, l) * .8);
        float d = texture2D(tD, v).r, z = nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); vec3 rd = (cm * vec4((v * 2. - 1.) * pr.xy, -1., 0.)).xyz; float rl = length(rd); rd /= rl; float dist = z * rl;
        ${TINY ? '' : 'if (rd.y < -.002 && cp.y > PDY) c = pondIn(c, rd, dist);'}
        if (uWet > .01 && d < .99999 && dist < 60.) { float pud = clamp(texture2D(tC, v).a - 1., 0., 1.); if (pud > .02) c = mirror(c, rd, dist, pud); }
        if (d < .99999) { float y0 = max(cp.y, 0.), y1 = max(cp.y + rd.y * dist, 0.); float dens = uFogD * exp(-(y0 + y1) * .5 * .018); float f = 1. - exp(-pow(dist * dens, 1.25)); c = mix(c, skyBase(normalize(vec3(rd.x, max(rd.y, .015), rd.z))), f); }
        c = air(c, rd, dist, step(.99999, d));
        float ph = .35 + 1.1 * pow(max(dot(rd, uSunDir), 0.), 5.); c += uSunCol * A.b * ph * shk;
        c += texture2D(tB, v).rgb * .075; c *= expo;
        c *= mix(vec3(1.), vec3(.86, 1., 1.26), warm); c = mix(neutral(c * 1.05), aces(c * 1.15), .6); float g = dot(c, vec3(.3, .59, .11)); c = mix(vec3(g), c, mix(1.06, .92, warm));
        c = pow(c, vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .16); c *= mix(vec3(1.), vec3(1.02, 1., .97), warm);
        vec2 q = v - .5; c *= 1. - dot(q, q) * .42; c += (h(v) - .5) / 170.; gl_FragColor = vec4(c * fade, 1.); }`);
  }
  size(w, h) {
    for (const k of ['rt', 'ao', 'ao2']) this[k]?.dispose(); this.mips?.forEach(m => m.forEach(t => t.dispose())); this.w = w; this.h = h;
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: this.q.msaa }); this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    const aw = Math.ceil(w * this.q.ao), ah = Math.ceil(h * this.q.ao); this.ao = new THREE.WebGLRenderTarget(aw, ah, o); this.ao2 = new THREE.WebGLRenderTarget(aw, ah, o);
    this.mips = []; let mw = w >> 1, mh = h >> 1; for (let i = 0; i < 6 && mh > 6; i++) { this.mips.push([new THREE.WebGLRenderTarget(mw, mh, o), new THREE.WebGLRenderTarget(mw, mh, o)]); mw >>= 1; mh >>= 1; }
  }
  pass(m, rt) { this.mesh.material = m; this.r.setRenderTarget(rt); this.r.render(this.sc, this.cam); }
  render(scene, cam, sun, out = null) {
    const r = this.r; r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam);
    const au = this.mAO.uniforms, tanY = Math.tan(cam.fov * Math.PI / 360); au.tD.value = this.rt.depthTexture; au.px.value.set(1 / this.w, 1 / this.h).multiplyScalar(1 / this.q.ao);
    this.pr.value.set(tanY * cam.aspect, tanY, 0, 0); this.nf.value.set(cam.near, cam.far); this.cm.value.copy(cam.matrixWorld); this.cp.value.copy(cam.position);
    const sl = sun?.l[0]; au.sh.value = this.q.shaft && sl?.shadow.map && U.uSunCol.value.r > .02 ? 1 : 0; if (sl?.shadow.map) { au.tS.value = sl.shadow.map.texture; au.uSM.value.copy(sl.shadow.matrix); }
    this.pass(this.mAO, this.ao); const bu = this.mBlur.uniforms; bu.t.value = this.ao.texture; bu.d.value.set(1.3 / this.ao.width, 0); this.pass(this.mBlur, this.ao2); bu.t.value = this.ao2.texture; bu.d.value.set(0, 1.3 / this.ao.height); this.pass(this.mBlur, this.ao);
    let src = this.rt.texture, sw = this.w, sh = this.h; const du = this.mDown.uniforms;
    this.mips.forEach((m, i) => { du.t.value = src; du.px.value.set(1 / sw, 1 / sh); du.first.value = i ? 0 : 1; this.pass(this.mDown, m[0]); src = m[0].texture; sw = m[0].width; sh = m[0].height; });
    let up = this.mips.at(-1)[0]; const uu = this.mUp.uniforms; for (let i = this.mips.length - 2; i >= 0; i--) { uu.t.value = up.texture; uu.b.value = this.mips[i][0].texture; uu.px.value.set(1 / up.width, 1 / up.height); this.pass(this.mUp, this.mips[i][1]); up = this.mips[i][1]; }
    const o = this.mOut.uniforms; o.tC.value = this.rt.texture; o.tA.value = this.ao.texture; o.tB.value = up.texture; o.tD.value = this.rt.depthTexture; this.pass(this.mOut, out);
  }
}
