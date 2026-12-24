// Two pieces per ear, as in the reference: a small gold hoop through the lobe and a brilliant-cut stud above it.
import * as THREE from 'three';

function brilliant(r = 0.2) { // simplified round brilliant: table, crown, girdle, pavilion (flat-shaded facets)
  const n = 16, crownH = r * 0.32, pavH = r * 0.86, table = r * 0.56; const pts = [];
  pts.push(new THREE.Vector2(0.0001, crownH)); pts.push(new THREE.Vector2(table, crownH)); pts.push(new THREE.Vector2(r, 0.02 * r)); pts.push(new THREE.Vector2(r, -0.02 * r)); pts.push(new THREE.Vector2(0.0001, -pavH));
  const g = new THREE.LatheGeometry(pts, n); return g.toNonIndexed();
}

export function jewelryMaterials() {
  const gold = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(1.0, 0.74, 0.34), metalness: 1, roughness: 0.16, clearcoat: 0.4, clearcoatRoughness: 0.08, envMapIntensity: 1.6 });
  const diamond = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0, transmission: 1, ior: 2.42, thickness: 0.35, dispersion: 4,
    specularIntensity: 1, envMapIntensity: 2.4, flatShading: true, iridescence: 0.25, iridescenceIOR: 1.8 });
  return { gold, diamond };
}

// lobe: {p:[x,y,z], n:[x,y,z]} surface point and outward normal on each earlobe (ICT bind space)
export function buildEarrings(lobes) {
  const { gold, diamond } = jewelryMaterials(); const group = new THREE.Group(); group.name = 'Earrings';
  for (const side of ['L', 'R']) {
    const { p, n } = lobes[side]; const sx = side === 'L' ? 1 : -1;
    const P = new THREE.Vector3(...p), Nn = new THREE.Vector3(...n).normalize();
    // hoop: ring plane faces mostly sideways/forward, passes through the lower lobe
    const hoopR = 0.58, tube = 0.15;
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(hoopR, tube, 24, 96, Math.PI * 1.86), gold); hoop.name = 'hoop' + side;
    const nrm = new THREE.Vector3(sx * 0.82, 0.0, 0.57).normalize(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), nrm);
    hoop.quaternion.copy(q); hoop.rotateZ(Math.PI / 2 + 0.07 * sx); // opening hidden inside the lobe
    hoop.position.copy(P).add(new THREE.Vector3(0, -hoopR + 0.12, 0)).add(Nn.clone().multiplyScalar(0.02));
    hoop.castShadow = true;
    // stud: gold cup + brilliant, on the lobe surface ~0.75 cm above the hoop piercing
    const stud = new THREE.Group(); stud.name = 'stud' + side;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.14, 0.12, 24), gold); cup.rotation.x = Math.PI / 2; cup.position.z = 0.02;
    const gem = new THREE.Mesh(brilliant(0.2), diamond); gem.rotation.x = Math.PI / 2; gem.position.z = 0.14;
    for (let k = 0; k < 4; k++) { const prong = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), gold); const a = k / 4 * Math.PI * 2 + Math.PI / 4; prong.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.16); stud.add(prong); }
    stud.add(cup, gem);
    if (lobes[side].stud) stud.position.set(...lobes[side].stud); else stud.position.copy(P).add(new THREE.Vector3(sx * 0.12, 0.62, 0.15)).add(Nn.clone().multiplyScalar(0.1)); stud.scale.setScalar(1.15);
    stud.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), Nn.clone().add(new THREE.Vector3(0, 0, 0.5)).normalize());
    group.add(hoop, stud);
  }
  return group;
}

// find an outward lobe point: lowest skin vertex of the ear region on each side
export function findLobes(rest, ict) {
  const R = ict.manifest.ranges; const res = {};
  for (const [side, s] of [['L', 1], ['R', -1]]) {
    let best = null;
    for (let i = 0; i <= R.headNeck[1]; i++) { const x = rest[3 * i], y = rest[3 * i + 1], z = rest[3 * i + 2];
      if (s * x > 6.2 && y > -6 && y < 3 && z > -4 && z < 3.5 && (!best || y < best[1])) best = [x, y, z, i]; }
    // outward normal ~ away from the head axis, tilted down
    const n = [s * 1, -0.15, 0.25];
    // stud anchor: the most outward lobe-surface vertex ~0.75 cm above the hoop piercing (so the gem sits on the skin, not inside it)
    const T = [best[0], best[1] + 1.1, best[2] + 0.1]; let sb = null, sc = -1e9;
    for (let i = 0; i <= R.headNeck[1]; i++) { const x = rest[3 * i], y = rest[3 * i + 1], z = rest[3 * i + 2]; if (s * x < 5.6) continue;
      const d = Math.hypot(x - T[0], y - T[1], z - T[2]); if (d > 0.8) continue; const sc0 = s * x - 0.6 * d; if (sc0 > sc) { sc = sc0; sb = [x, y, z]; } }
    const nl = Math.hypot(n[0], n[1], n[2]); const no = n.map(v => v / nl);
    const stud = sb ? sb.map((v, k) => v + no[k] * 0.06) : null;
    res[side] = { p: [best[0] - s * 0.05, best[1] + 0.35, best[2] - 0.05], n, index: best[3], stud };
  }
  return res;
}
