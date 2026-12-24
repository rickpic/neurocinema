#!/usr/bin/env node
// Minimal JSON Schema (draft 2020-12) validator for the project's own schemas, no dependencies.
// Fail-closed: any keyword it does not implement is reported as an error instead of being ignored,
// so a schema that grows beyond this subset cannot pass silently. Replace with a maintained validator
// (e.g. ajv) once installing packages is authorised.
//   node tools/validate_schema.mjs <schema.json> <instance.json> [...more instances]
//   node tools/validate_schema.mjs --self-test
import { readFileSync } from 'node:fs';

const SUPPORTED = new Set(['$schema', '$id', 'title', 'description', 'type', 'required', 'properties', 'additionalProperties', 'const', 'enum',
  'minLength', 'maxLength', 'minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum', 'items', 'prefixItems', 'minItems', 'maxItems', 'uniqueItems']);
const typeOf = v => v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v;
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const typeOk = (v, t) => t === 'number' ? typeof v === 'number' && Number.isFinite(v) : t === typeOf(v); // JSON has no NaN/Infinity

export function validate(schema, v, path = '$', errs = []) {
  if (schema === true) return errs; if (schema === false) { errs.push(`${path}: not allowed`); return errs; }
  for (const k of Object.keys(schema)) if (!SUPPORTED.has(k)) errs.push(`${path}: schema keyword "${k}" not supported by this validator`);
  if (schema.type !== undefined) { const ts = [].concat(schema.type); if (!ts.some(t => typeOk(v, t))) { errs.push(`${path}: expected ${ts.join('|')}, got ${typeOf(v)}`); return errs; } }
  if ('const' in schema && !eq(schema.const, v)) errs.push(`${path}: must equal ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.some(e => eq(e, v))) errs.push(`${path}: must be one of ${JSON.stringify(schema.enum)}`);
  if (typeof v === 'string') {
    if (schema.minLength !== undefined && [...v].length < schema.minLength) errs.push(`${path}: shorter than ${schema.minLength}`);
    if (schema.maxLength !== undefined && [...v].length > schema.maxLength) errs.push(`${path}: longer than ${schema.maxLength}`);
  }
  if (typeof v === 'number') {
    if (schema.minimum !== undefined && v < schema.minimum) errs.push(`${path}: < minimum ${schema.minimum}`);
    if (schema.maximum !== undefined && v > schema.maximum) errs.push(`${path}: > maximum ${schema.maximum}`);
    if (schema.exclusiveMinimum !== undefined && v <= schema.exclusiveMinimum) errs.push(`${path}: <= exclusiveMinimum ${schema.exclusiveMinimum}`);
    if (schema.exclusiveMaximum !== undefined && v >= schema.exclusiveMaximum) errs.push(`${path}: >= exclusiveMaximum ${schema.exclusiveMaximum}`);
  }
  if (Array.isArray(v)) {
    if (schema.minItems !== undefined && v.length < schema.minItems) errs.push(`${path}: fewer than ${schema.minItems} items`);
    if (schema.maxItems !== undefined && v.length > schema.maxItems) errs.push(`${path}: more than ${schema.maxItems} items`);
    if (schema.uniqueItems) { const seen = new Set(); v.forEach((x, i) => { const k = JSON.stringify(x); if (seen.has(k)) errs.push(`${path}[${i}]: duplicate item`); seen.add(k); }); }
    const pre = schema.prefixItems || []; pre.forEach((s, i) => { if (i < v.length) validate(s, v[i], `${path}[${i}]`, errs); });
    if (schema.items !== undefined) for (let i = pre.length; i < v.length; i++) validate(schema.items, v[i], `${path}[${i}]`, errs);
  }
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    for (const r of schema.required || []) if (!(r in v)) errs.push(`${path}: missing required "${r}"`);
    const props = schema.properties || {};
    for (const [k, x] of Object.entries(v)) {
      if (k in props) validate(props[k], x, `${path}.${k}`, errs);
      else if (schema.additionalProperties === false) errs.push(`${path}: property "${k}" not allowed`);
      else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') validate(schema.additionalProperties, x, `${path}.${k}`, errs);
    }
  }
  return errs;
}

function selfTest() {
  const S = { type: 'object', additionalProperties: false, required: ['a'], properties: { a: { type: 'number', exclusiveMinimum: 0 },
    b: { type: 'array', prefixItems: [{ type: 'number' }, { type: 'string' }], minItems: 2, maxItems: 2 }, c: { enum: ['x', 'y'] }, d: { type: 'array', uniqueItems: true } } };
  const cases = [
    [{ a: 1 }, 0], [{}, 1], [{ a: 0 }, 1], [{ a: 1, z: 1 }, 1], [{ a: 1, b: [1, 'k'] }, 0], [{ a: 1, b: [1, 2] }, 1], [{ a: 1, b: [1] }, 1],
    [{ a: 1, c: 'q' }, 1], [{ a: 1, d: [1, 1] }, 1], [{ a: '1' }, 1], [{ a: NaN }, 1],
  ];
  let ok = true;
  for (const [v, n] of cases) { const e = validate(S, v); if ((e.length > 0) !== (n > 0)) { ok = false; console.log('SELF-TEST FAIL', JSON.stringify(v), e); } }
  const unk = validate({ type: 'string', pattern: '^a' }, 'a'); if (!unk.some(e => e.includes('not supported'))) { ok = false; console.log('SELF-TEST FAIL: unknown keyword accepted'); }
  console.log(ok ? `self-test PASS (${cases.length + 1} cases)` : 'self-test FAIL'); return ok;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const a = process.argv.slice(2);
  if (a[0] === '--self-test') process.exit(selfTest() ? 0 : 1);
  if (a.length < 2) { console.error('usage: validate_schema.mjs <schema> <instance...> | --self-test'); process.exit(2); }
  const schema = JSON.parse(readFileSync(a[0], 'utf8')); let bad = 0;
  for (const f of a.slice(1)) { const e = validate(schema, JSON.parse(readFileSync(f, 'utf8'))); console.log(e.length ? `INVALID ${f}\n  ` + e.join('\n  ') : `VALID ${f}`); bad += e.length > 0; }
  process.exit(bad ? 1 : 0);
}
