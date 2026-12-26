// Lighting / camera stage shared by the viewer, the recorder and the chat card.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function makeStage(canvas, { transparent = false, shadows = true, pixelRatio = Math.min(2, devicePixelRatio) } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: transparent, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.80;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene();
  if (!transparent) { // navy background with the reference's warm glow at the upper left
    const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#0d0f1c'; g.fillRect(0, 0, 512, 512);
    const rg = g.createRadialGradient(20, 20, 0, 20, 20, 360); rg.addColorStop(0, 'rgba(201,140,105,0.55)'); rg.addColorStop(0.35, 'rgba(90,62,80,0.30)'); rg.addColorStop(1, 'rgba(13,15,28,0)'); g.fillStyle = rg; g.fillRect(0, 0, 512, 512);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; scene.background = tx; }
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  const camera = new THREE.PerspectiveCamera(22, 1, 1, 2000);
  // matched to the reference: soft warm key camera-left and fairly frontal (the jaw side stays lit), generous frontal
  // fill, warm rim back-left, faint cool kicker back-right
  const key = new THREE.DirectionalLight(0xffe9cf, 2.6); key.position.set(-62, 66, 96); // D80: higher and more lateral, warmer (reference: lit left cheek, shadowed chin/neck)
  key.castShadow = shadows; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0002; key.shadow.normalBias = 0.04;
  Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -40, near: 10, far: 300 }); key.shadow.radius = 16; key.shadow.blurSamples = 24; // D80: soft nose/brow shadows (7 read as a grey patch under the eye)
  const fill = new THREE.DirectionalLight(0xf0eeff, 0.75); fill.position.set(40, 10, 110);
  const rim = new THREE.DirectionalLight(0xffc896, 1.5); rim.position.set(-80, 60, -90);
  const kick = new THREE.DirectionalLight(0x8aa0ff, 0.6); kick.position.set(90, 30, -70);
  const bounce = new THREE.HemisphereLight(0xa8b0cc, 0x4a3a30, 0.6);
  scene.add(key, fill, rim, kick, bounce);
  key.target.position.set(0, 0, 0); scene.add(key.target);
  const resize = () => { const w = canvas.clientWidth || canvas.width, h = canvas.clientHeight || canvas.height; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  return { renderer, scene, camera, lights: { key, fill, rim, kick, bounce }, resize };
}
