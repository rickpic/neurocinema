// Materials: skin with wrapped-diffuse subsurface approximation, eyes, mouth, teeth, lashes.
import * as THREE from 'three';

const SSS_CHUNK = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
  'reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );',
  `#ifdef SKIN_SSS
    float nlS = dot( geometryNormal, directLight.direction );
    vec3 wrapS = clamp( ( vec3( nlS ) + skinWrap ) / ( 1.0 + skinWrap ), 0.0, 1.0 );
    // scattered light near the terminator is tinted toward the blood/melanin colour
    vec3 sssIrr = mix( vec3( saturate( nlS ) ), wrapS, skinScatter ) * directLight.color;
    reflectedLight.directDiffuse += sssIrr * diffuseBRDF * ( 1.0 - F );
  #else
    reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
  #endif`);
if (SSS_CHUNK === THREE.ShaderChunk.lights_physical_pars_fragment) console.warn('SSS patch not applied (three.js chunk changed)');

function noiseCanvas(size, fn) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); const id = x.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let i = 0; i < size; i++) { const v = fn(i, y); const o = (y * size + i) * 4; id.data[o] = v[0]; id.data[o + 1] = v[1]; id.data[o + 2] = v[2]; id.data[o + 3] = v[3] ?? 255; }
  x.putImageData(id, 0, 0); return c;
}
// tileable value noise
function makeNoise(size, seed = 1) {
  const g = new Float32Array(size * size); let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < g.length; i++) g[i] = rnd();
  return (x, y) => g[((y % size + size) % size) * size + ((x % size + size) % size)];
}

// micro normal map: pores + fine wrinkles, tileable
export function skinDetailNormal(size = 512) {
  const n = makeNoise(size, 7); const h = new Float32Array(size * size);
  // pores: sparse small dimples
  const pores = []; let s = 12345; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let k = 0; k < 2600; k++) pores.push([rnd() * size, rnd() * size, 0.45 + rnd() * 0.6, 0.25 + rnd() * 0.35]);
  for (const [px, py, r, d] of pores) {
    const R = Math.ceil(r * 2.5);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const x = Math.floor(px + dx), y = Math.floor(py + dy); const q = ((y % size + size) % size) * size + ((x % size + size) % size);
      const dd = Math.hypot(px - x, py - y) / r; h[q] -= d * Math.exp(-dd * dd);
    }
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const q = y * size + x; let v = 0, a = 0.5, f = 1;
    for (let o = 0; o < 4; o++) { const X = x * f / 8, Y = y * f / 8; const xi = Math.floor(X), yi = Math.floor(Y), tx = X - xi, ty = Y - yi;
      const sz = size * f / 8; const m = (i, j) => n(((i % sz) + sz) % sz, ((j % sz) + sz) % sz);
      v += a * ((m(xi, yi) * (1 - tx) + m(xi + 1, yi) * tx) * (1 - ty) + (m(xi, yi + 1) * (1 - tx) + m(xi + 1, yi + 1) * tx) * ty); a *= 0.5; f *= 2; }
    h[q] += (v - 0.5) * 0.6;
  }
  const c = noiseCanvas(size, (x, y) => {
    const H = (i, j) => h[((j % size + size) % size) * size + ((i % size + size) % size)];
    const dx = (H(x + 1, y) - H(x - 1, y)) * 1.2, dy = (H(x, y + 1) - H(x, y - 1)) * 1.2;
    const l = Math.hypot(dx, dy, 1); return [(-dx / l * 0.5 + 0.5) * 255, (-dy / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255];
  });
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
  return t;
}

export function skinMaterial(albedo, detail, browMap = null) {
  const m = new THREE.MeshPhysicalMaterial({
    map: albedo, roughness: 0.56, specularIntensity: 0.50, specularColor: new THREE.Color(1, 1, 1), // D80: skin F0 is about 0.028 (IOR 1.4); 0.24/0.68 read as clay
    sheen: 0.10, sheenRoughness: 0.8, sheenColor: new THREE.Color(0.9, 0.55, 0.42),
    normalMap: detail, normalScale: new THREE.Vector2(0.10, 0.10), // D80: pores must break up the highlight
  });
  m.userData.skinUniforms = { skinWrap: { value: new THREE.Vector3(0.56, 0.30, 0.18) }, skinScatter: { value: 0.7 }, detailRepeat: { value: 48.0 }, browMap: { value: browMap } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, m.userData.skinUniforms);
    sh.defines = sh.defines || {}; sh.defines.SKIN_SSS = '';
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float skinLift; attribute float browW; attribute float scalp; varying float vLift; varying float vBrow; varying float vScalp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLift = skinLift; vBrow = browW; vScalp = scalp;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vLift; varying float vBrow; varying float vScalp; uniform sampler2D browMap;\nfloat bh( vec2 p ){ return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }')
      .replace('#include <lights_physical_pars_fragment>', 'uniform vec3 skinWrap; uniform float skinScatter; uniform float detailRepeat;\n' + SSS_CHUNK)
      // detail normal tiles faster than the albedo atlas
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv )', 'texture2D( normalMap, vNormalMapUv * detailRepeat )'))
      // lips (redder, low-melanin) glossier; slight T-zone sheen; roughness varies with albedo
      .replace('#include <map_fragment>', `#include <map_fragment>
        { float l = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ); diffuseColor.rgb = diffuseColor.rgb * vec3( 0.74, 0.86, 0.80 ) * ( 1.0 + 0.0 * vLift );
          { vec3 a0 = max( diffuseColor.rgb, vec3( 1e-4 ) ); float rl = smoothstep( 1.45, 1.22, a0.g / a0.b ) * smoothstep( 3.7, 4.3, a0.r / a0.g ); diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.97, 0.80, 0.83 ), rl ); } // lips: deeper rose (lip mask: low g/b and high r/g in linear albedo; skin g/b ~1.7) // gain measured on pixel-aligned patches vs the reference (evidence/compare/skin_patches.json)
          // eyebrows: dense dark hairs over the baked brow (fine anisotropic grain from the atlas UV)
          float bw = texture2D( browMap, vMapUv ).r;
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.040, 0.023, 0.015 ), smoothstep( 0.08, 0.55, bw ) * 0.42 ); // D80: hairs are geometry now, the painted layer is only the skin shadow under them // dark brown, crisper edge (v2 24/12: v1 0.52 linear read as painted/blurred; 0.80 too heavy in the turnaround)
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.032, 0.019, 0.012 ), vScalp * 0.88 ); }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        { vec3 a = max( diffuseColor.rgb, vec3( 1e-4 ) ); float red = smoothstep( 1.45, 1.22, a.g / a.b ) * smoothstep( 3.4, 4.2, a.r / a.g ); roughnessFactor = mix( roughnessFactor, 0.36, red * 0.85 ); } // only the lips are glossy`);
  };
  m.customProgramCacheKey = () => 'skin-sss-v15';
  return m;
}

// procedural iris/sclera colouring computed in eye-local space (eye looks along +z of its bone)
export function eyeMaterial(kind, irisColor = new THREE.Color(0.030, 0.014, 0.007)) { // dark brown as in the reference
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: kind === 'sclera' ? 0.35 : 0.5, specularIntensity: 0.3 });
  m.userData.eye = { eyeCenter: { value: new THREE.Vector3() }, eyeRadius: { value: 1.2 }, irisCol: { value: irisColor } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, m.userData.eye);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEyeP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEyeP = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vEyeP; uniform vec3 eyeCenter; uniform float eyeRadius; uniform vec3 irisCol;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 d = normalize( vEyeP - eyeCenter ); float ang = acos( clamp( d.z, -1.0, 1.0 ) ); float phi = atan( d.y, d.x );
        float rI = 0.53, rP = 0.17; // angular radii (rad) of iris and pupil
        float r = ang / rI;
        float fib = 0.55 + 0.45 * sin( phi * 70.0 + h21( vec2( floor( phi * 35.0 ), 1.0 ) ) * 6.0 ) * sin( phi * 23.0 + r * 9.0 );
        vec3 iris = irisCol * ( 0.65 + 0.7 * fib * ( 0.4 + 0.6 * r ) );
        iris = mix( iris * 1.6 + vec3(0.05,0.025,0.0), iris, smoothstep( 0.25, 0.55, r ) ); // warmer collarette
        iris *= mix( 1.0, 0.35, smoothstep( 0.82, 1.0, r ) ); // limbal ring
        vec3 sclera = vec3( 0.44, 0.34, 0.32 ) * ( 1.0 - 0.30 * smoothstep( 0.7, 1.6, ang ) ); // v2: the reference sclera is a shaded grey-pink, not paper white
        float vein = smoothstep( 0.93, 1.0, sin( phi * 9.0 + ang * 7.0 ) * sin( phi * 4.0 - ang * 3.0 ) ) * smoothstep( 0.7, 1.4, ang );
        sclera = mix( sclera, vec3( 0.78, 0.35, 0.32 ), vein * 0.35 );
        vec3 c = mix( iris, sclera, smoothstep( 0.97, 1.04, ang / rI ) );
        c = mix( vec3( 0.005 ), c, smoothstep( rP - 0.015, rP + 0.015, ang ) );
        float lidY = 0.04 - 0.55 * d.x * d.x; c *= 1.0 - 0.66 * smoothstep( lidY - 0.16, lidY + 0.03, d.y ); // v2: shadow of the upper lid and lashes on the eyeball (else the sclera shows between the lashes as light dots); the lid line curves down toward the corners (lidY) // v2: shadow of the upper lid and lashes on the eyeball (else the sclera shows between the lashes as light dots)
        diffuseColor.rgb = c; }`);
  };
  m.customProgramCacheKey = () => 'eye-v2-' + kind;
  return m;
}

export function corneaMaterial() {
  // clear glossy shell: specular highlights + env reflections; additive so it never darkens the iris
  return new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.02, metalness: 0, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.02,
    transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 2.6 }); // 0.8 -> 2.6: catchlights visible, as in the reference
}

export function mouthMaterials() {
  // vertex attribute "mouthDepth" (0 lips .. 1 throat) darkens the oral cavity
  const add = (m, dark, front = 1.0) => { m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float mouthDepth; varying float vMD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMD = mouthDepth;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMD;').replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { float occ = mix( ${front.toFixed(2)}, ${dark.toFixed(2)}, vMD );
        reflectedLight.indirectDiffuse *= occ * 0.6; reflectedLight.directDiffuse *= occ; reflectedLight.directSpecular *= occ * occ; reflectedLight.indirectSpecular *= occ * occ * 0.4; }`);
  }; m.customProgramCacheKey = () => 'mouth-' + dark + '-' + front; return m; };
  return {
    gums: add(new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.55, 0.16, 0.16), roughness: 0.42 }), 0.10, 0.75),
    teeth: add(new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.86, 0.82, 0.74), roughness: 0.22, specularIntensity: 0.7, clearcoat: 0.0 }), 0.03, 0.9),
    socket: add(new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.30, 0.07, 0.07), roughness: 0.45 }), 0.03, 0.35),
  };
}

export function lashMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0x0c0604, roughness: 0.92, envMapIntensity: 0.15, transparent: true, side: THREE.DoubleSide, alphaTest: 0.25, depthWrite: true }); // v5: matte, the glossy v4 lashes sparkled as light dots
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLow;\nfloat hl(float x){ return fract(sin(x*91.7)*43758.5); }')
      .replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
       { float u = vUv.x * 160.0; float id = floor( u ); float lv = fract( ( 1.0 - vUv.y ) * 6.0 ); lv = clamp( ( lv - 0.08 ) / 0.78, 0.0, 1.0 );
         float wid = 0.22 + 0.25 * hl( id ) ; float off = hl( id + 3.1 ) * 0.4;
         float strand = smoothstep( wid, 0.0, abs( fract( u + off * lv ) - 0.5 ) ) * ( 1.0 - lv * lv * ( 0.6 + 0.4 * hl( id + 7.0 ) ) );
         float root = smoothstep( 0.30, 0.02, lv ) * mix( 1.0, 0.35, vLow ); // v5: solid lash line at the root: gaps showed the sclera as light dots
         diffuseColor.a *= max( strand * 1.3 * mix( 1.0, 0.25, vLow ), root ); }`);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLow = smoothstep( 3.25, 2.85, position.y ); // lower lashes (below the eye centres, y~3.4 cm)');
  };
  m.defines = { USE_UV: '' };
  m.customProgramCacheKey = () => 'lash-v5';
  return m;
}

export function eyeOverlayMaterials() {
  const occl = new THREE.MeshBasicMaterial({ color: 0x0d0503, transparent: true, depthWrite: false });
  occl.defines = { USE_UV: '' };
  occl.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', `#include <alphamap_fragment>
    { float e = 1.0 - smoothstep( 0.0, 0.45, min( vUv.y, 1.0 - vUv.y ) ); float top = smoothstep( 0.45, 0.95, vUv.y );
      diffuseColor.a = clamp( e * 0.16 + top * 0.55, 0.0, 0.62 ); }`); }; // v2: stronger lid shadow on the eyeball (upper lid and lashes)
  occl.customProgramCacheKey = () => 'eyeocc-v2';
  const wet = new THREE.MeshPhysicalMaterial({ color: 0xe8b8a8, roughness: 0.05, transparent: true, opacity: 0.07, depthWrite: false, clearcoat: 1 }); // v2: the white 0.18 tear line read as a bright rim on the lower lid
  const blend = new THREE.MeshBasicMaterial({ color: 0x3a1a10, transparent: true, opacity: 0.10, depthWrite: false });
  return { occl, wet, blend };
}
