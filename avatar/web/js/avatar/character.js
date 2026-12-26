// Assembles the Gabriele companion: rigged head, groom, shirt + collar, buttons, earrings.
import * as THREE from 'three';
import { loadICT } from '../ict.js';
import { buildHead } from './head.js';
import { buildHair } from './hair.js';
import { buildBrows } from './brows.js';
import { loadShirt } from './body.js';
import { buildEarrings, findLobes } from './jewelry.js';

export async function loadCharacter({ base = '', hairDensity = 1.0, strands = 32, perTurn = 16, hairCoreScale = 1 } = {}) {
  const t0 = performance.now();
  const ict = await loadICT(base + '/build/ict/', { identity: true });
  const fit = await (await fetch(base + '/build/fit/fit.json')).json();
  const silhouette = await (await fetch(base + '/build/fit/hair_silhouette.json')).json();
  const albedo = await new THREE.TextureLoader().loadAsync(base + '/build/tex/skin_albedo_v2.png');
  albedo.colorSpace = THREE.SRGBColorSpace; albedo.anisotropy = 8;
  const H = buildHead(ict, fit, albedo);
  const root = new THREE.Group(); root.name = 'GabrieleCompanion';
  root.add(H.mesh);
  const brows = buildBrows(H, albedo); root.add(brows); // D80: eyebrow hairs as geometry
  const toHead = new THREE.Group(); toHead.position.set(-H.joints.head[0], -H.joints.head[1], -H.joints.head[2]); H.bones.head.add(toHead);
  const hair = buildHair(ict, H.rest, { density: hairDensity, strands, perTurn, fit, silhouette, coreScale: hairCoreScale }); toHead.add(hair);
  const lobes = findLobes(H.rest, ict); const ear = buildEarrings(lobes); toHead.add(ear);
  // shirt + collar (Blender-authored GLB) bound to the same skeleton; buttons ride on the root bone
  const sh = await loadShirt(base, H.mesh.skeleton, H.mesh.bindMatrix); root.add(sh.group);
  const toRoot = new THREE.Group(); toRoot.position.set(-H.joints.root[0], -H.joints.root[1], -H.joints.root[2]); H.bones.root.add(toRoot);
  for (const b of sh.buttons || []) toRoot.add(b);
  const stats = { buildMs: Math.round(performance.now() - t0), hair: { ...hair.userData, materials: undefined },
    headVertices: H.mesh.geometry.attributes.position.count, browHairs: brows.userData.hairs, morphTargets: H.mesh.geometry.morphAttributes.position.length,
    shirtVertices: Object.values(sh.meshes).reduce((n, m) => n + m.geometry.attributes.position.count, 0) };
  return { root, head: H, brows, hair, earrings: ear, shirt: { body: sh.meshes.ShirtBody, collar: sh.meshes.ShirtCollar }, lobes, fit, stats, ict };
}
