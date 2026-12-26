// White open-collar dress shirt. Geometry is authored in Blender by tools/blender/build_shirt.py (anatomical volumes
// -> voxel remesh -> drape, neckline pulled onto the ICT neck, stand + fold-over collar with points on the chest) and
// exported to build/models/shirt.glb in runtime coordinates (cm, y up, z forward). Here it is skinned to the head
// skeleton (root + slight neck follow), shaded as cotton poplin and dressed with buttons.
// Front/collar proportions are measured on the approved reference; sides and back are inferred.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function fabricNormal(size = 256) { // fine plain weave (poplin)
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); const id = x.createImageData(size, size);
  const N = 48;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const warp = (Math.floor(i / (size / N)) + Math.floor(j / (size / N))) % 2;
    const dx = (warp ? Math.cos(i / size * Math.PI * 2 * N) : 0) * 0.35, dy = (warp ? 0 : Math.cos(j / size * Math.PI * 2 * N)) * 0.35;
    const l = Math.hypot(dx, dy, 1); const o = (j * size + i) * 4; id.data[o] = (-dx / l * 0.5 + 0.5) * 255; id.data[o + 1] = (-dy / l * 0.5 + 0.5) * 255; id.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; id.data[o + 3] = 255;
  }
  x.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.repeat.set(22, 22); return t;
}

export function shirtMaterial() {
  // albedo kept below pure white so the key light does not clip: the reference shirt shows lavender shadows and soft form
  const m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.46, 0.425, 0.46), roughness: 0.78, sheen: 0.18, sheenRoughness: 0.55, sheenColor: new THREE.Color(0.95, 0.93, 1.0), // v2 26/12: matched to the reference whites (pink-lavender, p10-p90 0.61-0.92)
    normalMap: fabricNormal(), normalScale: new THREE.Vector2(0.10, 0.10), side: THREE.DoubleSide, specularIntensity: 0.22 });
  // cloth occlusion: the fabric sits in the shadow of the head, collar and its own folds, so ambient light reaches it
  // less than the skin. Without this the shared stage (tuned for the face) renders the shirt as a flat white shell.
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
      reflectedLight.indirectDiffuse *= 0.40; reflectedLight.indirectSpecular *= 0.6; reflectedLight.directDiffuse *= 1.45;`); };
  m.customProgramCacheKey = () => 'shirt-v2';
  return m;
}

export function buttonMesh() {
  const g = new THREE.CylinderGeometry(0.50, 0.52, 0.16, 32); g.rotateX(Math.PI / 2);
  const m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.93, 0.92, 0.88), roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.2, sheen: 0.3 });
  return { g, m };
}

// skin weights: shirt follows the root; collar and the area round the neckline follow the neck a little
function skinAttributes(geo, collar) {
  const P = geo.attributes.position, n = P.count; const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const y = P.getY(i); const wn = (collar ? 0.35 : 0.25) * sm(-15, -9.5, y); si[4 * i] = 0; si[4 * i + 1] = 1; sw[4 * i] = 1 - wn; sw[4 * i + 1] = wn; }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
}

export async function loadShirt(base, skeleton, bindMatrix) {
  const gltf = await new GLTFLoader().loadAsync(base + '/build/models/shirt.glb');
  const buttons = await (await fetch(base + '/build/models/shirt_buttons.json')).json();
  const mat = shirtMaterial(); const out = { group: new THREE.Group(), meshes: {} }; out.group.name = 'Shirt';
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); const collar = /Collar/.test(o.name);
    if (!g.attributes.normal) g.computeVertexNormals();
    skinAttributes(g, collar);
    const m = new THREE.SkinnedMesh(g, mat); m.name = collar ? 'ShirtCollar' : 'ShirtBody'; m.castShadow = m.receiveShadow = true;
    m.bind(skeleton, bindMatrix); out.group.add(m); out.meshes[m.name] = m;
  });
  const bm = buttonMesh();
  for (const b of buttons) {
    const btn = new THREE.Mesh(bm.g, bm.m); const n = new THREE.Vector3(b.n[0], b.n[1] * 0.3, b.n[2]).normalize();
    btn.position.set(b.p[0], b.p[1], b.p[2]).addScaledVector(n, 0.06); btn.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); btn.castShadow = true; (out.buttons ||= []).push(btn);
  }
  return out;
}
