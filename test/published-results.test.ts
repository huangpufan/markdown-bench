import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { readResults, renderMaster, renderSummary } from '../scripts/build-master-leaderboard.mjs';
import type { Receipt } from '../src/core/types.js';
import type { Receipt as EditorReceipt } from '../src/t3/scorecard.js';
import type { T4Receipt } from '../src/t4/scorecard.js';

const read = (path: string) => readFileSync(path, 'utf8');
// This loader verifies each schema and compares the three detailed reports to their receipt renderers.
const results: { phase1: Receipt[]; t3: EditorReceipt[]; t4: T4Receipt } = readResults();

it('publishes ten parser and six conversion receipts with matching strict rates and coverage', () => {
  const { phase1 } = results;
  expect(phase1.filter(r => r.adapter.tracks.includes('T1'))).toHaveLength(10);
  expect(phase1.filter(r => r.adapter.tracks.includes('T2'))).toHaveLength(6);
  const readme = read('README.md');
  for (const r of phase1) {
    const n = r.summary.overall;
    expect(r.accepted).toBe(true);
    expect(r.rejection_reasons).toEqual([]);
    expect(r.adapter.known_divergences).toEqual([]);
    expect(n).toMatchObject({ executed: n.declared_applicable, skipped: 0, errored: 0, timed_out: 0 });
    const pct = (value: number) => (100 * value).toFixed(2) + '%';
    expect(readme).toContain('| ' + [r.adapter.tracks[0],
      '[' + r.adapter.name + '](results/phase1/' + r.adapter.adapter_id + '.receipt.json)', r.adapter.version,
      n.passed_strict + ' / ' + n.declared_applicable, pct(n.passed_strict / n.declared_applicable),
      pct(n.declared_applicable / n.universe_total)].join(' | ') + ' |');
  }
});

it('publishes complete Chromium and T4 populations', () => {
  expect(results.t3).toHaveLength(6);
  for (const r of results.t3) {
    expect(r.accepted).toBe(true);
    expect(r.summary).toMatchObject({ executed: 28, skipped: 0, errored: 0, timed_out: 0 });
  }
  const { t4 } = results;
  expect(t4.accepted).toBe(true);
  expect(t4.pathological.stress_engines).toHaveLength(7);
  for (const row of t4.pathological.stress_engines) expect(row.classes).toHaveLength(16);
  expect(t4.security).toHaveLength(12);
  for (const row of t4.security) expect(row.xss_tested).toBe(28);
  expect(t4.performance).toHaveLength(33);
  expect(t4.streaming).toHaveLength(25);
});

it('reproduces the published master leaderboard and the README score tables byte for byte', () => {
  expect(read('results/LEADERBOARD.md')).toBe(renderMaster(results));
  const region = read('README.md').split('<!-- benchmark-results -->\n')[1].split('\n<!-- /benchmark-results -->')[0];
  expect(region).toBe(renderSummary(results, 'results/'));
});
