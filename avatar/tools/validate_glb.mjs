// Runs the Khronos glTF-Validator (npm gltf-validator 2.0.0-dev.3.10, Apache-2.0, pinned in package.json) on a GLB
// and writes the full JSON report. Usage: node tools/validate_glb.mjs build/models/gabriele_companion.glb evidence/glb/validator_report.json
import fs from 'node:fs';
import path from 'node:path';
import validator from 'gltf-validator';

const [inp = 'build/models/gabriele_companion.glb', out = 'evidence/glb/validator_report.json'] = process.argv.slice(2);
const bytes = new Uint8Array(fs.readFileSync(inp));
const report = await validator.validateBytes(bytes, { uri: path.basename(inp), maxIssues: 0, format: 'glb' });
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(report, null, 1));
const i = report.issues, info = report.info || {};
console.log(`validator ${report.validatorVersion} on ${inp} (${(bytes.length / 1048576).toFixed(1)} MB)`);
console.log(`errors ${i.numErrors}  warnings ${i.numWarnings}  infos ${i.numInfos}  hints ${i.numHints}  truncated ${i.truncated}`);
console.log(`meshes/primitives/morph: animations ${info.animationCount} materials ${info.materialCount} hasMorphTargets ${info.hasMorphTargets} hasSkins ${info.hasSkins} hasTextures ${info.hasTextures} drawCalls ${info.drawCallCount} vertices ${info.totalVertexCount} triangles ${info.totalTriangleCount} maxUVs ${info.maxUVs} maxInfluences ${info.maxInfluences} maxAttributes ${info.maxAttributes}`);
console.log('extensions used:', (info.extensionsUsed || []).join(', '));
const byCode = {};
for (const m of i.messages) { const k = `${['ERROR', 'WARN', 'INFO', 'HINT'][m.severity]} ${m.code}`; (byCode[k] ||= []).push(m.pointer); }
for (const [k, v] of Object.entries(byCode)) console.log(`${k} ×${v.length}  e.g. ${v.slice(0, 3).join(' ')}`);
process.exit(i.numErrors ? 1 : 0);
