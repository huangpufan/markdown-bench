import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sha256 } from '../core/digest.js';
import { runPathologicalClasses, runScalingControls } from './pathological.js';
import { runSecurity } from './security.js';
import { runPerf } from './perf.js';
import { runStreaming } from './streaming.js';
import { leaderboard, validateReceipt, type T4Receipt } from './scorecard.js';
import stressCorpus from '../../corpora/clean-room/t4-pathological.json' with { type: 'json' };
import { jotmoriRoot } from './jotmori.js';

const root = dirname(fileURLToPath(new URL('../../package.json', import.meta.url)));
function digestFiles(files: string[]) {
  return sha256(JSON.stringify(files.sort().map(file => [file, sha256(readFileSync(join(root, file)))])));
}
async function run(out: string) {
  const sources = ['src/t4', 'adapters/t1'].flatMap(dir =>
    readdirSync(join(root, dir)).map(name => join(dir, name)));
  sources.push('src/core/html-normalizer.ts', 'src/core/digest.ts', 'schemas/t4-receipt.schema.json');
  const corpora = readdirSync(join(root, 'corpora/clean-room')).filter(name => name.startsWith('t4-'));
  const source_sha256 = digestFiles(sources);
  const corpus_sha256 = digestFiles(corpora.map(name => join('corpora/clean-room', name)));
  const lock_sha256 = sha256(readFileSync(join(root, 'package-lock.json')));
  const jotmori_source_sha256 = sha256(JSON.stringify(
    ['src/editor/safe-marked.ts', 'src/editor/html.ts', 'src/markdown.ts', 'package-lock.json']
      .map(file => [file, sha256(readFileSync(join(jotmoriRoot, file)))])
  ));
  const ordinary_controls = await runScalingControls();
  const stress_engines = await runPathologicalClasses(500);
  const security = await runSecurity();
  const performance = await runPerf(new Map(security.map(row => [row.pipeline, row.security_gate_pass])));
  const streaming = await runStreaming();
  const classes_tested = stressCorpus.classes.filter(spec =>
    stress_engines.every(row => row.classes.some(c => c.id === spec.id))).length;
  const pathological = { classes_tested, classes_planned: stressCorpus.classes.length, deadline_ms: 500, ordinary_controls, stress_engines };
  const accepted = pathological.classes_tested === pathological.classes_planned &&
    security.every(s => s.xss_tested === s.xss_required);
  const receipt: T4Receipt = { track: 'T4', accepted, generated_at: new Date().toISOString(),
    node: process.version, cpu: cpus()[0].model, platform: process.platform + '/' + process.arch,
    source_sha256, corpus_sha256, lock_sha256, jotmori_source_sha256, pathological, security, performance, streaming };
  if (!validateReceipt(receipt)) throw new Error(JSON.stringify(validateReceipt.errors));
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'LEADERBOARD.md'), leaderboard(receipt));
  writeFileSync(join(out, 't4.receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
  if (!receipt.accepted) {
    console.error('T4 incomplete. Pathological and XSS attack coverage is pending. Partial measurements saved.');
    process.exitCode = 1;
  }
}
const [command, option, out, ...rest] = process.argv.slice(2);
if (command !== 'run' || option !== '--out' || !out || rest.length) throw new Error('Usage: bench:t4 run --out DIRECTORY');
await run(out);
