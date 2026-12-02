#!/usr/bin/env node
// 06-check-parity. Code-side checks that must agree with contract.json.
// Zero dependencies; Node 18+.
//
//   node parity.mjs [--contract docs/design/contract.json] [--root .]
//                   [--skip-build] [--json]
//
// Exit: 0 clean, 1 drift, 2 usage.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const argv = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};
const root = path.resolve(opt('root', process.cwd()));
const contractFile = path.resolve(root, opt('contract', 'docs/design/contract.json'));
const skipBuild = argv.includes('--skip-build');
const asJson = argv.includes('--json');

const results = [];
const ok = (label, detail) => results.push({ ok: true, label, detail });
const bad = (label, detail) => results.push({ ok: false, label, detail });

if (!fs.existsSync(contractFile)) {
  console.error(`contract not found: ${contractFile}`);
  process.exit(2);
}
let c;
try {
  c = JSON.parse(fs.readFileSync(contractFile, 'utf8'));
} catch (e) {
  console.error(`invalid contract JSON: ${e.message}`);
  process.exit(2);
}

const sh = (cmd) => spawnSync('sh', ['-c', cmd], { cwd: root, encoding: 'utf8' });

// ---------- ui ----------

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '.git' || e.name === 'node_modules' || e.name === 'build' || e.name === 'vendor') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(path.relative(root, p));
  }
  return out;
}

function checkRawValues() {
  const scan = c.scan;
  if (!scan || !Array.isArray(scan.include) || scan.include.length === 0) {
    ok('raw values', 'not configured (add contract.scan.include to enable)');
    return;
  }
  const include = scan.include.map((p) => new RegExp(p));
  const allow = (scan.allow || []).map((p) => new RegExp(p));
  const hits = [];
  for (const rel of walk(root)) {
    if (!include.some((re) => re.test(rel))) continue;
    if (allow.some((re) => re.test(rel))) continue;
    const lines = fs.readFileSync(path.join(root, rel), 'utf8').split('\n');
    lines.forEach((line, i) => {
      const m = line.match(/#[0-9a-fA-F]{6}\b|\b\d+(\.\d+)?ms\b/);
      if (m) hits.push(`${rel}:${i + 1}: ${m[0]}`);
    });
  }
  if (hits.length) bad('raw values', `${hits.length} literal(s) outside the token layer\n  ` + hits.slice(0, 20).join('\n  '));
  else ok('raw values', 'no bare hex/duration in scanned files');
}

// ---------- cli ----------

function buildCli() {
  if (!c.build || skipBuild) {
    if (skipBuild) ok('build', 'skipped (--skip-build)');
    return;
  }
  const r = sh(c.build);
  if (r.status !== 0) {
    bad('build', (r.stderr || r.stdout || '').trim().split('\n').slice(-5).join('\n  '));
    return false;
  }
  ok('build', c.build);
  return true;
}

function binaryPath() {
  const bin = c.binary;
  for (const p of [path.join(root, 'build', bin), path.join(root, bin)]) {
    if (fs.existsSync(p)) return p;
  }
  const which = spawnSync('sh', ['-c', `command -v ${bin}`], { cwd: root, encoding: 'utf8' });
  return which.status === 0 ? which.stdout.trim() : null;
}

function checkHelp(bin) {
  for (const cm of c.commands) {
    const golden = path.resolve(root, cm.help);
    if (!fs.existsSync(golden)) {
      bad(`help ${cm.name}`, `golden missing: ${cm.help}`);
      continue;
    }
    const r = spawnSync(bin, [cm.name, '--help'], { cwd: root, encoding: 'utf8' });
    const norm = (s) => (s || '').replace(/[ \t]+$/gm, '').replace(/\n+$/, '\n');
    const want = norm(fs.readFileSync(golden, 'utf8'));
    const got = norm(r.stdout);
    if (r.status !== 0) bad(`help ${cm.name}`, `exit ${r.status}: ${(r.stderr || '').trim()}`);
    else if (got !== want) bad(`help ${cm.name}`, `drifted from ${cm.help}`);
    else ok(`help ${cm.name}`, 'matches golden');
  }
}

function checkProbes(bin) {
  for (const cm of c.commands) {
    for (const pr of cm.probes || []) {
      const r = spawnSync(bin, [cm.name, ...pr.argv], { cwd: root, encoding: 'utf8' });
      const label = `exit ${cm.name} ${pr.argv.join(' ') || '<no args>'}`;
      if (r.status !== pr.exit) bad(label, `got ${r.status}, want ${pr.exit}${pr.why ? ' — ' + pr.why : ''}`);
      else ok(label, `=${pr.exit}`);
    }
  }
}

// Minimal JSON Schema subset: type / required / properties / items / enum /
// minimum / maximum / pattern. No $ref, no oneOf.
function validate(schema, value, at = '$') {
  const errs = [];
  if (!schema || typeof schema !== 'object') return errs;
  const typeOf = (v) => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v);
  if (schema.type) {
    const t = typeOf(value);
    const want = schema.type === 'integer' ? 'number' : schema.type;
    if (schema.type === 'integer' && !Number.isInteger(value)) errs.push(`${at}: want integer, got ${t}`);
    else if (want !== t) errs.push(`${at}: want ${schema.type}, got ${t}`);
  }
  if (schema.enum && !schema.enum.includes(value)) errs.push(`${at}: ${JSON.stringify(value)} not in enum`);
  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) errs.push(`${at}: ${value} < ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) errs.push(`${at}: ${value} > ${schema.maximum}`);
  }
  if (typeof value === 'string' && schema.pattern && !new RegExp(schema.pattern).test(value)) {
    errs.push(`${at}: does not match ${schema.pattern}`);
  }
  if (Array.isArray(value) && schema.items) value.forEach((v, i) => errs.push(...validate(schema.items, v, `${at}[${i}]`)));
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const k of schema.required || []) if (!(k in value)) errs.push(`${at}: missing required "${k}"`);
    for (const [k, s] of Object.entries(schema.properties || {})) {
      if (k in value) errs.push(...validate(s, value[k], `${at}.${k}`));
    }
  }
  return errs;
}

function checkJsonSchemas() {
  for (const cm of c.commands) {
    const spec = cm.json;
    if (!spec) continue;
    const schemaFile = path.resolve(root, spec.schema);
    const sampleFile = path.resolve(root, spec.sample);
    if (!fs.existsSync(schemaFile) || !fs.existsSync(sampleFile)) {
      bad(`json ${cm.name}`, 'schema or sample missing');
      continue;
    }
    let schema;
    let sample;
    try {
      schema = JSON.parse(fs.readFileSync(schemaFile, 'utf8'));
      sample = JSON.parse(fs.readFileSync(sampleFile, 'utf8'));
    } catch (e) {
      bad(`json ${cm.name}`, `parse error: ${e.message}`);
      continue;
    }
    const errs = validate(schema, sample);
    if (errs.length) bad(`json ${cm.name}`, errs.slice(0, 10).join('\n  '));
    else ok(`json ${cm.name}`, 'sample matches schema');
  }
}

// ---------- lib ----------

function checkApiGolden() {
  const golden = path.resolve(root, c.apiGolden);
  if (!fs.existsSync(golden)) {
    bad('api golden', `missing: ${c.apiGolden}`);
    return;
  }
  const want = fs.readFileSync(golden, 'utf8');
  for (const s of c.symbols || []) {
    if (!new RegExp(`\\b${s.name}\\b`).test(want)) bad(`symbol ${s.name}`, `not in ${c.apiGolden}`);
  }
  ok('api golden', `${c.symbols.length} declared symbol(s) present`);

  const pkgs = c.packages && c.packages.length ? c.packages : ['.'];
  const now = [];
  for (const p of pkgs) {
    const r = spawnSync('go', ['doc', '-all', p], { cwd: root, encoding: 'utf8' });
    if (r.status !== 0) {
      bad(`go doc ${p}`, (r.stderr || '').trim().split('\n').slice(-3).join('\n  '));
      return;
    }
    now.push(r.stdout);
  }
  const got = now.join('\n');
  if (got.replace(/\s+$/, '') !== want.replace(/\s+$/, '')) {
    bad('api surface', `go doc differs from ${c.apiGolden} (regenerate only after review)`);
  } else {
    ok('api surface', 'go doc matches golden');
  }
}

function checkErrors() {
  const list = c.errors || [];
  if (list.length === 0) return;
  const files = walk(root).filter((f) => f.endsWith('.go') && !f.endsWith('_test.go'));
  const text = files.map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
  const missing = list.filter((n) => !new RegExp(`\\b${n}\\b\\s*=`).test(text));
  if (missing.length) bad('sentinel errors', `not declared: ${missing.join(', ')}`);
  else ok('sentinel errors', `${list.length} declared`);
}

// ---------- docs ----------

function checkNav() {
  const missing = (c.nav || []).filter((p) => !fs.existsSync(path.resolve(root, p)));
  if (missing.length) bad('nav', `missing: ${missing.join(', ')}`);
  else ok('nav', `${c.nav.length} page(s) exist`);
}

// ---------- main ----------

if (c.track === 'ui') {
  checkRawValues();
} else if (c.track === 'cli') {
  const built = buildCli();
  if (built !== false) {
    const bin = binaryPath();
    if (!bin) {
      bad('binary', `not found: ${c.binary} (set contract.build or run without --skip-build)`);
    } else {
      checkHelp(bin);
      checkProbes(bin);
      checkJsonSchemas();
    }
  }
} else if (c.track === 'lib') {
  checkApiGolden();
  checkErrors();
} else if (c.track === 'docs') {
  checkNav();
} else {
  console.error(`unknown track: ${c.track}`);
  process.exit(2);
}

const failed = results.filter((r) => !r.ok).length;

if (asJson) {
  console.log(JSON.stringify({ ok: failed === 0, track: c.track, results }, null, 2));
} else {
  console.log(`parity: ${path.relative(root, contractFile)} (track=${c.track})`);
  for (const r of results) console.log(`${r.ok ? '✓' : '✗'} ${r.label}${r.detail ? ': ' + r.detail : ''}`);
  console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
}
process.exitCode = failed ? 1 : 0;
