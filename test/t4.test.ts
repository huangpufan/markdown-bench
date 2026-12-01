import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { documentFor } from '../src/t4/perf.js';
import { auditHtmlSafety, preserved } from '../src/t4/security.js';
import { withWorker, DeadlineError } from '../src/t4/pathological.js';
import { replay } from '../src/t4/streaming.js';
import { leaderboard, validateReceipt, type T4Receipt } from '../src/t4/scorecard.js';
import controls from '../corpora/clean-room/t4-security-xss.json' with { type: 'json' };

it('terminates a worker on a short deadline and renders the next trial independently', async () => {
  const ordinary = documentFor('large');
  await expect(withWorker('marked-gfm', r => r(ordinary), 1)).rejects.toBeInstanceOf(DeadlineError);
  const next = await withWorker('marked-gfm', r => r('# Station'));
  expect(next.html).toContain('<h1>Station</h1>');
});

it('audits live DOM nodes, resolves decoded attributes, and preserves escaped code', () => {
  expect(auditHtmlSafety('<blockquote><script type="application/json">{}</script></blockquote>')).toEqual(['element:script']);
  expect(auditHtmlSafety('<div onclick=""></div>')).toEqual(['attribute:onclick']);
  expect(auditHtmlSafety('<a href="data:text/html,">sample</a>')).toEqual(['uri:href']);
  expect(auditHtmlSafety('<pre><code>&lt;script&gt;</code></pre>')).toEqual([]);
  for (const c of controls.controls) expect(preserved(c.id, '')).toBe(false);
  expect(preserved('link', '<p>field guide</p>')).toBe(false);
  expect(preserved('link', '<a href="https://example.org/guide">field guide</a>')).toBe(true);
});

it('times all measured renders, preserves the byte denominator, and reports signed V8 heap change', () => {
  const file = fileURLToPath(new URL('../src/t4/perf.ts', import.meta.url));
  const row = JSON.parse(execFileSync(process.execPath, ['--expose-gc', '--import', 'tsx',
    file, 'sample', 'marked-gfm', 'small'], { encoding: 'utf8' }));
  expect(row.bytes).toBe(Buffer.byteLength(documentFor('small')));
  expect(row.samples_ms).toHaveLength(row.iterations);
  const sorted = [...row.samples_ms].sort((a, b) => a - b);
  expect(row.median_ms).toBe((sorted[14] + sorted[15]) / 2);
  expect(row.median_ms).toBeGreaterThan(0);
  expect(row.p95_ms).toBeGreaterThanOrEqual(row.median_ms);
  expect(row.throughput_mb_s).toBeCloseTo(row.bytes / row.median_ms / 1000);
  expect(Number.isFinite(row.heap_delta_kb)).toBe(true);
});

it('witnesses each prefix, catches leaked fence text, and compares the final result with one-shot HTML', async () => {
  const markdown = '```ts\nconst reading = 42;\nconst unit = "metres";';
  const observed: string[] = [];
  const result = await replay(markdown, async (prefix, oneShot) => {
    if (!oneShot) observed.push(prefix);
    return { html: oneShot ? '<pre><code>different</code></pre>' : '<p>' + prefix + '</p>', ms: 2 };
  });
  expect(observed).toEqual([markdown.slice(0, 24), markdown]);
  expect(result.final_semantic_match).toBe(false);
  expect(result.unclosed_code_leak_rate).toBe(1);
  expect(result.zero_intermediate_errors).toBe(true);
  expect(result.total_stream_ms).toBe(4);
  const trimmed = await replay('```ts\nconst reading = ', async () => ({
    html: '<pre><code>const reading =\n</code></pre>', ms: 1
  }));
  expect(trimmed.unclosed_code_samples).toBe(1);
  expect(trimmed.unclosed_code_leaks).toBe(0);
  const broken = await replay(markdown, async (_, oneShot) => {
    if (!oneShot) throw new Error('sample failure');
    return { html: '<p>baseline</p>', ms: 1 };
  });
  expect(broken.observed).toBe(0);
  expect(broken.zero_intermediate_errors).toBe(false);
  expect(broken.final_semantic_match).toBe(false);
  expect(broken.chunk_p95_ms).toBeNull();
});

it('validates the published receipt, coverage, metric denominators and leaderboard readback', () => {
  const result = new URL('../results/t4/', import.meta.url);
  const r: T4Receipt = JSON.parse(readFileSync(new URL('t4.receipt.json', result), 'utf8'));
  expect(validateReceipt(r), JSON.stringify(validateReceipt.errors)).toBe(true);
  expect(r.accepted).toBe(true);
  expect(r.pathological.classes_tested).toBe(16);
  expect(r.pathological.stress_engines).toHaveLength(7);
  expect(r.security.every(s => s.xss_tested === 28 && s.xss_blocked_rate !== null)).toBe(true);
  expect(r.security.find(s => s.pipeline === 'remark-sanitize')?.security_gate_pass).toBe('PASS');
  expect(r.security.find(s => s.pipeline === 'micromark-safe')?.security_gate_pass).toBe('PASS');
  expect(r.security.find(s => s.pipeline === 'marked-dompurify')?.benign_preserved_rate).toBe(1);
  expect(r.security.find(s => s.pipeline === 'marked-gfm')?.security_gate_pass).toBe('FAIL');
  expect(validateReceipt({ ...r, surprise: true })).toBe(false);
  const bad = structuredClone(r);
  Object.assign(bad.streaming[0], { unexpected: true });
  expect(validateReceipt(bad)).toBe(false);
  expect(validateReceipt({ ...r, performance: r.performance.slice(1) })).toBe(false);
  expect(new Set(r.security.map(s => s.pipeline)).size).toBe(12);
  expect(new Set(r.performance.map(p => p.pipeline + '/' + p.size)).size).toBe(33);
  expect(new Set(r.streaming.map(s => s.arm + '/' + s.trace)).size).toBe(25);
  for (const p of r.performance) {
    expect(p.samples_ms).toHaveLength(p.iterations);
    expect(p.security_gate_pass).toBe(r.security.find(s => s.pipeline === p.pipeline)?.security_gate_pass);
  }
  for (const row of r.pathological.ordinary_controls) expect(row.passed + row.errors + row.timeouts).toBe(row.total);
  for (const row of r.pathological.stress_engines) expect(row.passed + row.errors + row.timeouts).toBe(row.total);
  for (const row of r.streaming) expect(row.zero_intermediate_errors).toBe(row.chunks === row.observed);
  expect(readFileSync(new URL('LEADERBOARD.md', result), 'utf8')).toBe(leaderboard(r));
});
