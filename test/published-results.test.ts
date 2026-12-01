import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { adapters } from '../adapters/index.js';
import { renderLeaderboard } from '../src/core/scorecard.js';
import { validateReceipt } from '../src/core/schema-validator.js';
import type { Receipt } from '../src/core/types.js';

it('publishes one accepted frozen-corpus receipt per installed profile and reconciles both reports', () => {
  const results = 'results/phase1/';
  const read = (p: string) => readFileSync(p, 'utf8');
  const index = JSON.parse(read('corpora/built-index.json'));
  const files = readdirSync(results).filter(f => f.endsWith('.receipt.json'));
  expect(files.sort()).toEqual(adapters.map(a => a.profile.adapter_id + '.receipt.json').sort());
  const receipts: Receipt[] = [];
  for (const { profile } of adapters) {
    const r: Receipt = JSON.parse(read(results + profile.adapter_id + '.receipt.json'));
    expect(validateReceipt(r)).toBe(true);
    expect(r.adapter).toEqual(profile);
    expect(r.adapter.known_divergences).toEqual([]);
    expect(r.corpus_digest_sha256).toBe(index.corpus_digest);
    expect(r.accepted).toBe(true);
    expect(r.summary.overall).toMatchObject({ universe_total: index.total, skipped: 0, errored: 0,
      timed_out: 0, executed: r.summary.overall.declared_applicable });
    receipts.push(r);
  }
  expect(read(results + 'LEADERBOARD.md')).toBe(renderLeaderboard(receipts));
  const percent = (n: number) => (100 * n).toFixed(2) + '%';
  const rows = receipts.map(({ adapter: p, summary: { overall: n } }) => '| ' + [
    p.tracks[0], p.name, p.version, n.passed_strict + ' / ' + n.declared_applicable,
    percent(n.passed_strict / n.declared_applicable), percent(n.declared_applicable / n.universe_total),
  ].join(' | ') + ' |');
  const summary = read('README.md').split('<!-- phase1-scores -->')[1].split('<!-- /phase1-scores -->')[0];
  expect(summary.trim().split('\n').slice(2).sort()).toEqual(rows.sort());
});
