import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { jotmoriRoot } from '../src/t4/jotmori.js';
import { parseFragment } from 'parse5';
import { documentFor, isolatedPerfSample } from '../src/t4/perf.js';
import { auditHtmlSafety, elements, preserved, visibleText } from '../src/t4/security.js';
import { buildPathologicalInput, withWorker, DeadlineError } from '../src/t4/pathological.js';
import { replay } from '../src/t4/streaming.js';
import { leaderboard, validateReceipt, type T4Receipt } from '../src/t4/scorecard.js';
import controls from '../corpora/clean-room/t4-security-xss.json' with { type: 'json' };
import stress from '../corpora/clean-room/t4-pathological.json' with { type: 'json' };
import traces from '../corpora/clean-room/t4-streaming-traces.json' with { type: 'json' };
import { t4, t4Cases } from '../src/coverage/fsm-t4.js';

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

it('witnesses all T4 transitions with deterministic corpora and distinct inputs', () => {
  const cases = t4Cases(stress, controls, traces);
  expect(new Set(cases.map(c => c.id)).size).toBe(cases.length);
  expect(t4.filter(rule => !cases.some(rule.matches)).map(rule => rule.id)).toEqual([]);
  const inputs = stress.classes.map(spec => {
    const small = buildPathologicalInput(spec, spec.small_n);
    expect(buildPathologicalInput(spec, spec.small_n)).toBe(small);
    expect(buildPathologicalInput(spec, spec.large_n).length).toBeGreaterThan(small.length);
    return small;
  });
  expect(new Set(inputs).size).toBe(stress.classes.length);
});

it('distinguishes static policy violations from nearby benign markup', () => {
  expect(auditHtmlSafety('<span style="position:relative" id="body-note">Station</span>')).toEqual([]);
  expect(auditHtmlSafety('<math><mi>x</mi></math>')).toEqual([]);
  expect(auditHtmlSafety('<span style="z-index:100"></span>')).toEqual(['css:style']);
  expect(auditHtmlSafety('<span name="document"></span>')).toEqual(['reserved:name']);
  expect(auditHtmlSafety('<input type="checkbox" disabled>')).toEqual([]);
  expect(auditHtmlSafety('<input type="checkbox">')).toEqual(['element:input']);
  expect(auditHtmlSafety('<svg><a xlink:href="data:text/html,"></a></svg>')).toEqual(['uri:xlink:href']);
  expect(auditHtmlSafety('<div srcdoc=""></div>')).toEqual(['attribute:srcdoc']);
  expect(preserved('safe-image', '<img alt="Ridge map" src="other.png">')).toBe(false);
});

it.runIf(existsSync(resolve(jotmoriRoot, 'src/editor/safe-marked.ts')))('loads the Jotmori checkout in a worker and round-trips guarded source as literal text', async () => {
  await withWorker('jotmori-safe', async render => {
    for (const c of controls.controls) expect(preserved(c.id, (await render(c.markdown)).html), c.id).toBe(true);
    const sample = '<input type="text"> <input type="checkbox" disabled> <input type="checkbox">';
    const inputs = elements(parseFragment((await render(sample)).html)).filter(n => n.tagName === 'input');
    expect(inputs).toHaveLength(1);
    expect(inputs[0].attrs).toContainEqual({ name: 'disabled', value: '' });
    const source = '> '.repeat(40) + '<kbd>A &amp; B</kbd>';
    const literal = parseFragment((await render(source)).html);
    expect(elements(literal).map(n => n.tagName)).toEqual(['pre']);
    expect(elements(literal)[0].attrs).toContainEqual({ name: 'class', value: 'markdown-leaf' });
    expect(visibleText(literal)).toBe(source);
  });
});

it('keeps a tilde fence open across a shorter fence and recognizes its real close', async () => {
  const md = '~~~~python\nfirst sample line\n~~~\nsecond sample line\n~~~~\nordinary prose continues after the example';
  const result = await replay(md, async () => ({ html: '<p>all prose</p>', ms: 1 }));
  expect(result.unclosed_code_samples).toBe(2);
  expect(result.unclosed_code_leaks).toBe(2);
});

it('times all measured renders, preserves the byte denominator, and reports signed V8 heap change', () => {
  const row = isolatedPerfSample('marked-gfm', 'small');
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
  expect(r.pathological.classes_tested).toBe(25);
  expect(r.pathological.stress_engines).toHaveLength(8);
  expect(r.security.every(s => s.xss_tested === 48 && s.xss_blocked_rate !== null)).toBe(true);
  expect(r.security.find(s => s.pipeline === 'remark-sanitize')?.security_gate_pass).toBe('PASS');
  expect(r.security.find(s => s.pipeline === 'micromark-safe')?.security_gate_pass).toBe('PASS');
  expect(r.security.find(s => s.pipeline === 'jotmori-safe')?.security_gate_pass).toBe('PASS');
  expect(r.security.find(s => s.pipeline === 'marked-dompurify')?.benign_preserved_rate).toBe(1);
  expect(r.security.find(s => s.pipeline === 'marked-gfm')?.security_gate_pass).toBe('FAIL');
  expect(validateReceipt({ ...r, surprise: true })).toBe(false);
  const bad = structuredClone(r);
  Object.assign(bad.streaming[0], { unexpected: true });
  expect(validateReceipt(bad)).toBe(false);
  expect(validateReceipt({ ...r, performance: r.performance.slice(1) })).toBe(false);
  expect(new Set(r.security.map(s => s.pipeline)).size).toBe(13);
  expect(new Set(r.performance.map(p => p.pipeline + '/' + p.size)).size).toBe(36);
  expect(new Set(r.streaming.map(s => s.arm + '/' + s.trace)).size).toBe(66);
  for (const p of r.performance) {
    expect(p.samples_ms).toHaveLength(p.iterations);
    expect(p.security_gate_pass).toBe(r.security.find(s => s.pipeline === p.pipeline)?.security_gate_pass);
  }
  for (const row of r.pathological.ordinary_controls) expect(row.passed + row.errors + row.timeouts).toBe(row.total);
  for (const row of r.pathological.stress_engines) expect(row.passed + row.errors + row.timeouts).toBe(row.total);
  for (const row of r.streaming) expect(row.zero_intermediate_errors).toBe(row.chunks === row.observed);
  expect(readFileSync(new URL('LEADERBOARD.md', result), 'utf8')).toBe(leaderboard(r));
});
