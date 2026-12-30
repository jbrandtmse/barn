// One cloth, skin, denim, leather, hat and hair shader for all of the company: what a spot is made of rides on the vertex (kd).
// 0 skin, 1 lip, 2 shirt (2.3 sleeve), 3 denim, 4 leather, 5 felt, 6 straw, 7 metal, 8 hair, 9 skirt, 10 petticoat, 11 eye, 12 lash, 13 varnished wood, 14 face
import * as THREE from 'three';
import { patch } from '../core.js';
import { std } from '../materials.js';
import { LITE } from '../device.js';
let n = 0;
// o: a, b (second and third colours of the cloth), type (0 plain, 1 plaid, 2 gingham, 3 stripe, 4 calico, 5 polka dot), size, iris
export function folkMat(o = {}, skirt) {
  const m = std('folk' + n++, { roughness: .8, envMapIntensity: .35, side: skirt ? THREE.DoubleSide : THREE.FrontSide }, 1, { GB_NOSNOW: 1, GB_SSS: 'fS', GB_FUZZ: 'fF', ...(skirt ? { FOLK_SKIRT: 1 } : {}) }), c = h => ({ value: new THREE.Color(h) }), u = m.userData.folk = { uFa: c(o.a ?? 0xffffff), uFb: c(o.b ?? 0x202020), uIr: c(o.iris ?? 0x4a3018), uTy: { value: new THREE.Vector4(o.type ?? 0, o.size ?? .05, o.fade ?? .5, 0) }, uFc: { value: new THREE.Vector4(...(o.face ?? [0, 1, 1, 0])) }, uFd: { value: new THREE.Vector4(...(o.age ?? [1, 1, 0, 0])) }, uLp: { value: new THREE.Color().setRGB(...(o.lips ?? [.4, .2, .2])) }, uHr: c(o.brows ?? 0x302018) };
  return patch(m, s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kd; flat varying float vK; varying vec3 vB, vBn;\n#ifdef FOLK_SKIRT\nattribute vec2 pu; varying vec2 vPu;\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = kd; vB = position; vBn = normal;\n#ifdef FOLK_SKIRT\nvPu = pu;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      flat varying float vK; varying vec3 vB, vBn; uniform vec3 uFa, uFb, uIr; uniform vec4 uTy, uFc, uFd; uniform vec3 uLp, uHr; float fS = 0., fF = 0., fR = .8, fM = 0., fH = 0.;
      #ifdef FOLK_SKIRT
      varying vec2 vPu;
      #endif
`).replace('void main() {', `      float bnd(float x, float c, float w){ float d = abs(fract(x) - c); return 1. - smoothstep(w - fwidth(x) * .7, w + fwidth(x) * .7, min(d, 1. - d)); }
      // the cloth itself: q in metres, across and along
      vec3 cloth(vec3 c, vec2 q){ float t = uTy.x; vec2 g = q / uTy.y;
        if (t > .5 && t < 1.5) { float x1 = bnd(g.x, .25, .17), y1 = bnd(g.y, .25, .17), x2 = bnd(g.x, .75, .035), y2 = bnd(g.y, .75, .035), x3 = bnd(g.x, .56, .02) + bnd(g.x, .94, .02), y3 = bnd(g.y, .56, .02) + bnd(g.y, .94, .02); c = mix(c, uFb, .46 * x1); c = mix(c, uFb, .46 * y1); c = mix(c, uFa, .62 * x2); c = mix(c, uFa, .62 * y2); c = mix(c, uFb * .5, .4 * x3); c = mix(c, uFb * .5, .4 * y3); }
        else if (t > 1.5 && t < 2.5) { c = mix(mix(uFa, c, .5 * bnd(g.x, .25, .25)), c, .5 * bnd(g.y, .25, .25)); }
        else if (t > 2.5 && t < 3.5) c = mix(c, uFa, .85 * bnd(g.x, .5, .07));
        else if (t > 3.5) { vec2 i = floor(g + vec2(.5 * mod(floor(g.y), 2.), 0.)), f = fract(g + vec2(.5 * mod(floor(g.y), 2.), 0.)) - .5; vec3 h = gbHash3(vec3(i, 3.)); f += (h.xy - .5) * (t > 4.5 ? 0. : .34); float r = length(f), a = atan(f.y, f.x) + h.z * 6., w = fwidth(r) + .01; if (t > 4.5) c = mix(c, uFa, smoothstep(.20 + w, .20 - w, r)); else { float pt = .23 + .055 * cos(a * 5.); c = mix(c, h.z > .45 ? uFa : uFb, smoothstep(pt + w, pt - w, r) * .92); c = mix(c, vec3(.75, .55, .12), smoothstep(.075 + w, .075 - w, r)); vec2 lf = f - vec2(.26, -.24) * (h.x > .5 ? 1. : -1.); c = mix(c, vec3(.10, .17, .07), .8 * smoothstep(.09 + w, .09 - w, length(lf * vec2(1., 2.2)))); } }
        return c; }
      void main() {`).replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 c = diffuseColor.rgb, p = vB, bn = normalize(vBn); float dv = length(vViewPosition), nr = 1. - smoothstep(2.5, 7., dv), K = vK, sd = p.x < 0. ? -1. : 1.;
        if (K > 13.5) { // the face: drawn finer than any clay could be
          float X = abs(p.x) / uFc.y, Y = (p.y - uFc.x) / uFc.y, Z = p.z / uFc.y, fr = smoothstep(.030, .050, Z), a = xgV3(p * 38.) - .5, b = xgV3(p * 520.) - .5, old = uFd.z; vec3 dk = c * vec3(.52, .36, .32); c *= 1. + a * .10 + b * .09 * nr; fR = .47 + a * .1 + b * .1 - .10 * smoothstep(.02, .0, X) * smoothstep(-.05, .02, Y); fS = .36; fF = .25; fH = b * .00020 * nr;
          float u = X / uFc.z, yl = -.0618 + (uFc.w + .0622) * u * u, up = yl + .0066 * uFd.x * (1. - .92 * u * u) * (1. - .20 * exp(-u * u * 50.)), lo = yl - .0088 * uFd.x * sqrt(max(0., 1. - u * u)), lp = smoothstep(up + .0007, up - .0007, Y) * smoothstep(lo - .0009, lo + .0007, Y) * smoothstep(1.02, .94, u) * fr; c = mix(c, uLp * (.86 + .22 * xgV3(p * vec3(1100., 140., 140.))) * (Y > yl ? .84 : 1.06), lp * .86); fR = mix(fR, .33, lp);
          float ml = exp(-pow((Y - yl) / .00075, 2.)) * smoothstep(1.08, .96, u) * fr; c = mix(c, vec3(.045, .013, .011), ml * .93); c = mix(c, dk, .55 * fr * smoothstep(.0040, .0, length(vec2(X - uFc.z * 1.05, Y - uFc.w - .0004)))); c = mix(c, dk, .35 * fr * smoothstep(.0045, .0, abs(Y - lo + .0035)) * smoothstep(.75, .2, u));
          float bx = (X - .035) / .020, ba = .0232 + .0040 - bx * bx * (bx < 0. ? .0022 : .0060), bt = .0040 * uFd.y * smoothstep(.053, .036, X) * smoothstep(.0075, .016, X), st = xgV3(vec3((X * .55 + Y * .84) * 900., (X * .84 - Y * .55) * 160., 3.)); c = mix(c, uHr, fr * smoothstep(bt + .0012, bt * .35, abs(Y - ba)) * smoothstep(.16, .52, st) * .90 * smoothstep(.0002, .0014, bt));
          c = mix(c, dk, .50 * fr * smoothstep(.0014, .0003, abs(Y - .0128 + pow((X - .0315) / .0200, 2.) * .0074)) * smoothstep(.0150, .0125, abs(X - .0315))); // where the lid folds
          c = mix(c, dk, (.22 + .30 * old) * fr * smoothstep(.0022, .0004, abs(Y + .0135 - pow((X - .0290) / .020, 2.) * .0055)) * smoothstep(.0135, .008, abs(X - .0290)));
          c = mix(c, vec3(.05, .016, .013), .85 * fr * smoothstep(1.15, .6, length(vec2((X - .0064) / .0034, (Y + .0442) / .0021))));
          float nl = abs(X - .0185 - (-.036 - Y) * .52), nm = smoothstep(-.034, -.040, Y) * smoothstep(-.064, -.054, Y); c = mix(c, dk, (.18 + .30 * old) * fr * nm * smoothstep(.0026, .0004, nl)); fH -= nm * fr * smoothstep(.004, .0, nl) * .0008 * (.5 + old);
          if (old > .05) { float w1 = smoothstep(.35, 1., sin(Y * 560. + X * 14. + a * 3.)) * smoothstep(.032, .038, Y) * smoothstep(.064, .056, Y) * smoothstep(.046, .02, X), w2 = smoothstep(.0011, .0002, abs(mod(Y + .012 - (X - .046) * .3, .0072) - .0036)) * smoothstep(.0475, .0515, X) * smoothstep(.0640, .0580, X) * smoothstep(.016, .010, abs(Y + .001)); c = mix(c, dk, old * (.26 * w1 + .34 * w2)); fH -= old * (w1 + w2) * .0004; }
          float sb = uFd.w * smoothstep(-.036, -.052, Y + .25 * max(0., X - .03)) * smoothstep(.0, .03, Z) * (1. - lp), mo = uFd.w * smoothstep(.026, .016, X) * smoothstep(-.0450, -.0480, Y) * smoothstep(-.060, -.056, Y) * fr; c = mix(c, c * vec3(.50, .52, .56) * (.75 + .5 * xgV3(p * 1500.)), clamp(max(sb, mo), 0., 1.) * .62); }
        else if (K < .5) { float a = xgV3(p * 34.) - .5, b = xgV3(p * 420.) - .5; c *= 1. + a * .12 + b * .10 * nr; c.r *= 1. + a * .05; fR = .50 + a * .12 + b * .1; fS = .34; fH = b * .00022 * nr; fF = .3; }
        else if (K < 1.5) { fR = .36; fS = .34; c *= .94 + .12 * xgV3(p * vec3(900., 160., 160.)); }
        else if (K < 2.6 || (K > 8.5 && K < 9.5)) { vec2 q;
          #ifdef FOLK_SKIRT
          q = vPu;
          #else
          if (K > 2.2) { vec2 ax = normalize(vec2(.62 * sd, -.785)), px = vec2(-ax.y * sd, ax.x * sd); float al = dot(p.xy, ax); q = vec2(abs(bn.z) > .62 ? dot(p.xy, px) : p.z + .013, al); } else q = vec2(abs(bn.x) > .80 ? p.z : p.x, p.y);
          #endif
          c = cloth(c, q); vec2 w = q * 1400.; float wv = sin(w.x) * sin(w.y); float fo = xgF2(q * vec2(21., 13.) + p.z * 9.); fH = wv * .00010 * nr + (fo - .47) * .0042; c *= .86 + .24 * fo + wv * .05 * nr; fR = .88; fF = .55; fS = .07; }
        else if (K < 3.5) { // jeans: twill, wear where a knee has been, a double row of orange thread down the seams
          float ax = abs(p.x) - .098, w = smoothstep(.10, .0, abs(p.y - .52)) * smoothstep(0., .03, p.z - .01) + .7 * smoothstep(.20, .0, abs(p.y - .76)) * smoothstep(.02, .07, p.z) + .5 * smoothstep(.05, .0, abs(p.y - .90)) * smoothstep(-.06, -.12, p.z), nz = xgF2(p.xy * vec2(46., 15.) + p.z * 30.), tw = sin((p.y * 1.0 + p.x * .55 + p.z * .55) * 2600.); c = mix(c * (.72 + .5 * nz), vec3(.30, .39, .52), clamp(w * uTy.z * (.10 + .75 * nz), 0., .42)); c *= 1. + .10 * tw * nr;
          float se = abs(p.z + .004 - p.y * .0), sw = min(abs(se - .0045), abs(se - .0105)), out_ = step(.6, abs(bn.x)); c = mix(c, vec3(.40, .20, .06), .7 * nr * out_ * smoothstep(.0014, .0006, sw) * step(.35, fract(p.y * 170.))); c *= 1. - .45 * out_ * smoothstep(.0022, .0, se);
          if (p.z < -.02 && p.y > .80 && p.y < .965) { vec2 q = vec2(abs(p.x) - .076, p.y - .905); float d = max(abs(q.x) - .046, max(q.y - .040, -q.y - .046 - max(0., .020 - abs(q.x) * .45))); c *= 1. - .4 * smoothstep(.003, .0, abs(d)); c = mix(c, vec3(.42, .22, .07), .75 * nr * smoothstep(.0012, .0005, abs(d + .005)) * step(.3, fract((p.x + p.y) * 170.))); float ar = abs(q.y + .004 - .012 * cos(q.x * 65.)); c = mix(c, vec3(.42, .22, .07), .7 * nr * step(d, -.006) * smoothstep(.0012, .0005, ar)); }
          float hem = abs(p.y - .108); c = mix(c, vec3(.40, .20, .06), .6 * nr * smoothstep(.0013, .0005, hem) * step(.35, fract((p.x + p.z) * 170.))); fH = tw * .00006 * nr + (nz - .5) * .0030; fR = .86; fF = .30; }
        else if (K < 4.5) { float a = xgV3(p * vec3(70., 40., 70.)), b = xgV3(p * 520.); c *= .70 + .48 * a + .12 * (b - .5) * nr; fR = .34 + .28 * a; fH = (b - .5) * .0003 * nr + (a - .5) * .0016; }
        else if (K < 5.5) { float a = xgV3(p * 60.), b = xgV3(p * 700.); c *= .84 + .22 * a + .14 * (b - .5) * nr; fR = .95; fF = .8; fH = (b - .5) * .0003 * nr; }
        else if (K < 6.5) { float a = atan(p.x, p.z), r = length(p.xz), t = sin(a * 150.) * sin((r + p.y) * 900.); c *= .82 + .20 * t * nr + .16 * xgV3(p * 90.); fR = .72; fH = t * .0004 * nr; fF = .3; }
        else if (K < 7.5) { fR = .26; fM = .9; c *= .8 + .4 * xgV3(p * 260.); }
        else if (K < 8.5) { float a = xgV3(vec3(atan(p.x, p.z + .02) * 60., p.y * 11., 1.)), b = xgV3(vec3(atan(p.x, p.z + .02) * 210., p.y * 16., 7.)); c *= .50 + .55 * a + .42 * b; fR = .52; fH = ((a - .5) * .0026 + (b - .5) * .0014) * (.3 + .7 * nr); fF = .5; }
        else if (K < 10.5) { float e = sin(vB.x * 0. + xgV3(p * 200.) * 3.); c *= .93 + .05 * e; fR = .9; fF = .8; fS = .16; }
        else if (K < 11.5) { float r = length(bn.xy), a = atan(bn.y, bn.x); vec3 ir = uIr * (.62 + .75 * smoothstep(.0, .55, r)) * (.84 + .22 * sin(a * 31.) * sin(a * 19. + r * 14.)); c = mix(vec3(.66, .61, .57), vec3(.62, .46, .42), smoothstep(.55, .95, abs(bn.x)) * .5); c = mix(ir, c, smoothstep(.500, .545, r)); c *= 1. - .55 * smoothstep(.07, .0, abs(r - .515)); c = mix(vec3(.004), c, smoothstep(.20, .24, r)); fR = .07; c *= mix(.55, 1., smoothstep(.75, .1, bn.y)); }
        else if (K < 12.5) { fR = .7; c *= .7; }
        else { float a = xgV3(p * vec3(90., 8., 90.)), b = xgV3(p * vec3(420., 30., 420.)); c *= .66 + .5 * a + .2 * b; fR = .22; }
        diffuseColor.rgb = c; }`).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nroughnessFactor = fR; metalnessFactor = fM;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 vp = -vViewPosition, dx = dFdx(vp), dy = dFdy(vp); float hx = dFdx(fH), hy = dFdy(fH); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1); vec3 gr = sign(dt) * (hx * r1 + hy * r2); normal = normalize(abs(dt) * normal - clamp(gr, -abs(dt) * .7, abs(dt) * .7)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nif (vK > 10.5 && vK < 11.5) { vec3 eR = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix); totalEmissiveRadiance += (uSky * .5 + uAmb * .4) * smoothstep(.955, .985, dot(eR, normalize(vec3(.3, .8, .45 * sign(eR.z))))) * .9; }`); });
}
