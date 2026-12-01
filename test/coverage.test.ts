import { spawnSync } from 'node:child_process';
import {
  openSync,
  closeSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { runCoverageAudit, renderCoverageMarkdown, validateCoverageReceipt } from '../src/coverage/index.js';
import { t3, walkEditor } from '../src/coverage/fsm-t3.js';
import { t4, t4Cases } from '../src/coverage/fsm-t4.js';
import type { T3Case } from '../src/t3/types.js';

const baseline = runCoverageAudit();
const temporary: string[] = [];
function directory() {
  const dir = mkdtempSync(join(tmpdir(), 'markdown-coverage-'));
  temporary.push(dir);
  return dir;
}
afterEach(() => temporary.splice(0).forEach((p) => rmSync(p, { recursive: true, force: true })));

it('repeats the same audit and rejects open objects, excess witnesses and wrong track keys', () => {
  expect(runCoverageAudit()).toEqual(baseline);
  expect(validateCoverageReceipt(baseline)).toBe(true);
  expect(validateCoverageReceipt({ ...baseline, extra: 0 })).toBe(false);
  const invalid = structuredClone(baseline);
  invalid.tracks.T1.transitions[0].witness_ids = ['1', '2', '3', '4', '5', '6'];
  expect(validateCoverageReceipt(invalid)).toBe(false);
  expect(validateCoverageReceipt({ ...baseline, tracks: { ...baseline.tracks, T1: baseline.tracks.T2 } })).toBe(false);
});

it('removing the only narrow-viewport witness from a copied corpus loses its edge', () => {
  const root = directory();
  copyFileSync('package.json', join(root, 'package.json'));
  for (const registry of ['cc-by-sa-4.0', 'permissive', 'clean-room']) {
    const path = 'corpora/' + registry;
    mkdirSync(join(root, path), { recursive: true });
    copyFileSync(path + '/cases.jsonl', join(root, path, 'cases.jsonl'));
  }
  for (const name of ['t4-streaming-traces', 't4-security-xss', 't4-pathological', 't3-interactive-cases']) {
    const file = 'corpora/clean-room/' + name + '.json';
    copyFileSync(file, join(root, file));
  }
  const path = join(root, 'corpora/clean-room/t3-interactive-cases.json');
  const rows: T3Case[] = JSON.parse(readFileSync(path, 'utf8'));
  writeFileSync(path, JSON.stringify(rows.filter((c) => c.viewport?.width !== 360)));
  const reduced = runCoverageAudit(root);
  expect(reduced.tracks.T3.transition_coverage_rate).toBeLessThan(baseline.tracks.T3.transition_coverage_rate);
  expect(reduced.tracks.T3.uncovered_transitions).toContain('viewport_narrow_360');
  expect(reduced.corpus_digests.t3).not.toBe(baseline.corpus_digests.t3);
  expect(reduced.tracks.T1).toEqual(baseline.tracks.T1);
});

it('partitions every transition and state and emits all gaps in the receipt and report', () => {
  const gaps = [];
  for (const t of Object.values(baseline.tracks)) {
    const missing = t.transitions.filter((e) => !e.covered).map((e) => e.id);
    expect(t.uncovered_transitions).toEqual(missing);
    expect(t.states_covered).toBe(t.covered_states.length);
    expect(t.states_total).toBe(new Set([...t.covered_states, ...t.uncovered_states]).size);
    expect(t.transitions_covered).toBe(t.transitions_total - missing.length);
    expect(t.transition_coverage_rate).toBe(t.transitions_covered / t.transitions_total);
    for (const e of t.transitions) {
      expect(e.covered).toBe(e.hit_count > 0);
      expect(e.witness_ids).toHaveLength(Math.min(5, e.hit_count));
      expect(e.witness_ids).toEqual([...new Set(e.witness_ids)].sort());
    }
    gaps.push(...missing.map((id) => t.track + '/' + id));
  }
  expect(baseline.top_gaps.map((g) => g.track + '/' + g.transition_id)).toEqual(gaps);
  const markdown = renderCoverageMarkdown(baseline);
  for (const g of baseline.top_gaps) expect(markdown).toContain('| ' + g.track + ' | ' + g.transition_id + ' |');
});

it('requires a cell-local edit before reopen even with the original title and assertions', () => {
  const cases: T3Case[] = JSON.parse(readFileSync('corpora/clean-room/t3-interactive-cases.json', 'utf8'));
  const row = cases.find((c) => c.id.includes('table-cell-edit-reopen'))!;
  const rule = t3.find((e) => e.id === 'table_cell_edit_reopen')!;
  expect(rule.matches(walkEditor(row))).toBe(true);
  const plain = { ...row, initial_markdown: '1 plain paragraph\n\n' + row.initial_markdown };
  expect(rule.matches(walkEditor(plain))).toBe(false);
  expect(rule.matches(walkEditor({ ...row, steps: [row.steps[1], row.steps[0], row.steps[2]] }))).toBe(false);
});

it('requires a streaming chunk boundary inside the markup', () => {
  const rows = t4Cases(
    { classes: [] },
    { vectors: [], controls: [] },
    {
      traces: [
        { id: 'single', markdown: 'A **closed** span' },
        { id: 'split', markdown: 'a'.repeat(20) + ' **long span**' }
      ]
    }
  );
  const strong = t4.find((e) => e.id === 'unclosed_strong')!;
  expect(rows.map(strong.matches)).toEqual([false, true]);
});

it('runs the CLI, reads both artifacts, and enforces the overall floor', () => {
  const dir = directory();
  function run(min: string, rootDir = process.cwd()) {
    const path = join(dir, 'cli.log'),
      output = openSync(path, 'w');
    try {
      const result = spawnSync(
        process.execPath,
        ['--import', 'tsx', 'src/coverage/cli.ts', 'audit', '--root', rootDir, '--out', dir, '--min-transition-rate', min],
        { stdio: ['ignore', output, output] }
      );
      if (result.error) throw result.error;
      return { status: result.status, log: readFileSync(path, 'utf8') };
    } finally {
      closeSync(output);
    }
  }
  const result = run('1');
  expect(result.status, result.log).toBe(0);
  const receipt = JSON.parse(readFileSync(join(dir, 'coverage.receipt.json'), 'utf8'));
  expect(validateCoverageReceipt(receipt)).toBe(true);
  expect(receipt).toEqual(baseline);
  expect(readFileSync(join(dir, 'COVERAGE.md'), 'utf8')).toBe(renderCoverageMarkdown(receipt));
  expect(result.log).toContain('| Overall |');

  // Verify the floor fails non-zero when a witness is missing.
  const reducedRoot = directory();
  copyFileSync('package.json', join(reducedRoot, 'package.json'));
  for (const registry of ['cc-by-sa-4.0', 'permissive', 'clean-room']) {
    const path = 'corpora/' + registry;
    mkdirSync(join(reducedRoot, path), { recursive: true });
    copyFileSync(path + '/cases.jsonl', join(reducedRoot, path, 'cases.jsonl'));
  }
  for (const name of ['t4-streaming-traces', 't4-security-xss', 't4-pathological', 't3-interactive-cases']) {
    const file = 'corpora/clean-room/' + name + '.json';
    copyFileSync(file, join(reducedRoot, file));
  }
  const t3Path = join(reducedRoot, 'corpora/clean-room/t3-interactive-cases.json');
  const t3Rows: T3Case[] = JSON.parse(readFileSync(t3Path, 'utf8'));
  writeFileSync(t3Path, JSON.stringify(t3Rows.filter((c) => c.viewport?.width !== 360)));
  expect(run('1', reducedRoot)).toMatchObject({ status: 1, log: expect.stringContaining('below') });
}, 15000);
