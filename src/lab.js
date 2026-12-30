// ?lab=kind — turntable for checking an animal on its own.
import * as THREE from 'three';
import { U, QS, Post, Sun } from './core.js';
import { std, TEX, MAT } from './materials.js';
import { buildCoats } from './fur.js';
import { Beast, poseQuad, poseBird } from './beasts.js';
import { CAST } from './herd.js';
import './wild/index.js';
import { folkLab } from './dance/folklab.js';
import { driveMaterials, truck, tractor } from './drivekit.js';
export function lab(W, post) {
  if (QS.get('lab').startsWith('folk')) return folkLab(W, post);
  for (const i of ['load', 'title', 'hud']) document.getElementById(i)?.remove(); const { scene, cam } = W, kinds = QS.get('lab').split(','); std('labfloor', { map: TEX.straw[0], normalMap: TEX.straw[1], roughness: .9, vertexColors: false }, 1, { GB_NOSNOW: 1 }); const f = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), MAT.labfloor); const uv = f.geometry.attributes.uv.array; for (let i = 0; i < uv.length; i++) uv[i] *= 24; f.receiveShadow = true; scene.add(f); scene.background = new THREE.Color(.20, .19, .18);
  U.uGIon.value = 1; U.uSnow.value = 0; U.uSky.value.setRGB(.55, .58, .62); U.uGnd.value.setRGB(.20, .17, .13); U.uFogD.value = 0; U.uSunCol.value.setRGB(0, 0, 0); const sun = new Sun(scene, 2048, 1024); sun.set(new THREE.Vector3(.55, .62, .56).normalize(), new THREE.Color(1, .93, .82), 2.6);
  const t0 = performance.now(); if (/truck|tractor/.test(kinds[0])) { driveMaterials(W); const S = W.S = (kinds[0] === 'truck' ? truck : tractor)(W); scene.add(S.body); for (const w of S.wheels) scene.add(w.hub); if (S.axle) scene.add(S.axle); S.snow.visible = QS.has('snow'); if (S.seatSnow) S.seatSnow.visible = QS.has('snow'); kinds.length = 0; let n = 0; scene.traverse(o => { if (o.isMesh && o.geometry.index) n += o.geometry.index.count / 3; }); W.tris = n; } const B = kinds.map((k, i) => { const b = new Beast(W, CAST[k].kind, { ...CAST[k], x: (i - (kinds.length - 1) / 2) * 1.6 }); b.lodK = 99; return b; }); W.labT = performance.now() - t0; W.beasts = B; W.lab = { yaw: +(QS.get('yaw') || .9), d: +(QS.get('d') || 4), h: +(QS.get('h') || 1.3), ty: +(QS.get('ty') || 1), tz: +(QS.get('tz') || 0), lod: +(QS.get('lod') || 1) };
  W.tick = dt => { W.t += dt; U.uTime.value = W.t; const L = W.lab; cam.position.set(Math.sin(L.yaw) * L.d, L.h, Math.cos(L.yaw) * L.d + L.tz); cam.lookAt(0, L.ty, L.tz); cam.updateMatrixWorld(); sun.update(new THREE.Vector3(), 0, 1, () => {}); for (const b of B) { (b.s.S.B.some(q => q.n === 'wL') ? poseBird : poseQuad)(b, dt); b.lod(L.lod); b.place(); b.post?.(dt); } W.renderer.info.reset(); post.render(scene, cam, sun); };
  let last = performance.now(); const fr = n => { requestAnimationFrame(fr); if (!W.pause) W.tick(Math.min(.05, (n - last) / 1000)); last = n; }; requestAnimationFrame(fr);
}
