import { randomUUID } from 'node:crypto';
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { adapters } from '../adapters/index.js';
import { auditLicenses } from './core/license-audit.js';
import { runBenchmark } from './core/runner.js';
import { validateReceipt } from './core/schema-validator.js';
import { renderLeaderboard } from './core/scorecard.js';
import type { Receipt } from './core/types.js';

async function save(file: string, contents: string) {
  await mkdir(dirname(file), { recursive: true });
  const temp = file + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temp, contents);
    await rename(temp, file);
  } finally { await rm(temp, { force: true }); }
}

async function main([command, ...args]: string[]) {
  if (command === 'list-adapters') {
    parseArgs({ args });
    for (const { profile: p } of adapters)
      console.log([p.adapter_id, p.version, p.tracks, p.category, p.dialect].join('\t'));
    return;
  }
  if (command === 'run') {
    const { values } = parseArgs({ args, options: {
      track: { type: 'string', default: 'all' }, adapter: { type: 'string', default: 'all' },
      out: { type: 'string', default: 'results/phase1' },
    } });
    if (!['all', 'T1', 'T2'].includes(values.track!)) throw new Error('Expected track T1, T2, or all');
    const selected = adapters.filter(({ profile: p }) => (values.adapter === 'all' || p.adapter_id === values.adapter) &&
      (values.track === 'all' || p.tracks.some(t => t === values.track)));
    if (!selected.length) throw new Error('No matching adapter for the requested track and ID');
    const root = fileURLToPath(new URL('../corpora/', import.meta.url));
    const cases = auditLicenses(root);
    const { corpus_digest } = JSON.parse(await readFile(join(root, 'built-index.json'), 'utf8'));
    const receipts: Receipt[] = [];
    for (const { profile, module } of selected) {
      const receipt = await runBenchmark(cases, profile, module, { corpus_digest });
      await save(join(values.out!, profile.adapter_id + '.receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
      receipts.push(receipt);
      const n = receipt.summary.overall;
      console.log(profile.adapter_id, n.passed_strict + '/' + n.declared_applicable, receipt.accepted ? 'accepted' : receipt.rejection_reasons);
    }
    await save(join(values.out!, 'LEADERBOARD.md'), renderLeaderboard(receipts));
    if (receipts.some(r => !r.accepted)) process.exitCode = 1;
    return;
  }
  if (command === 'report') {
    const { values } = parseArgs({ args, options: { in: { type: 'string' }, out: { type: 'string' } } });
    if (!values.in || !values.out) throw new Error('Expected report --in <dir> --out <file>');
    const receipts: Receipt[] = [];
    for (const file of (await readdir(values.in)).filter(f => f.endsWith('.receipt.json')).sort()) {
      const receipt: unknown = JSON.parse(await readFile(join(values.in, file), 'utf8'));
      if (!validateReceipt(receipt)) throw new Error('Invalid receipt: ' + file);
      if (receipts.some(r => r.adapter.adapter_id === receipt.adapter.adapter_id ||
        r.corpus_digest_sha256 !== receipt.corpus_digest_sha256 || r.benchmark_version !== receipt.benchmark_version))
        throw new Error('Duplicate adapter or incomparable corpus/benchmark in ' + file);
      receipts.push(receipt);
    }
    if (!receipts.length) throw new Error('No receipts in ' + values.in);
    await save(values.out, renderLeaderboard(receipts));
    return;
  }
  throw new Error('Expected bench run, report or list-adapters');
}
main(process.argv.slice(2)).catch(err => { console.error(err.message); process.exitCode = 1; });
