import { expect, it } from 'vitest';
import { readBuilt } from '../src/core/license-audit.js';
import { corpusDigest } from '../src/core/digest.js';
import { runBenchmark } from '../src/core/runner.js';
import { validateReceipt } from '../src/core/schema-validator.js';
import type { Case, Profile } from '../src/core/types.js';
import { profile, sample } from './helpers.js';

const moduleUrl = (source: string) => new URL('data:text/javascript,' + encodeURIComponent(source));
const adapter = (body: string) => moduleUrl('export function transform({direction, input, options}) {' + body + '}');
const run = (cases: Case[], p: Profile, module: URL, timeout_ms = 2000) =>
  runBenchmark(cases, p, module, { corpus_digest: corpusDigest(cases), timeout_ms, run_id: 'calibration', timestamp_utc: '2026-01-01T00:00:00Z' });

it('accepts equivalent HTML and measures real output without exposing the oracle', async () => {
  const r = await run([sample], profile, moduleUrl(`export function transform(request) {
    if ('expected' in request || 'case_id' in request) throw Error('oracle leaked');
    return '<P>' + request.input.markdown + '</P>\\n';
  }`));
  expect(r.summary.overall.passed_strict).toBe(1);
  expect(r.accepted && validateReceipt(r)).toBe(true);
});
it('terminates a synchronous loop, records exceptions, and continues with later cases', async () => {
  const cases = ['hang', 'error', 'ok'].map(id => ({ ...sample, id, dedup_key: id, options: { id } }));
  const r = await run(cases, profile, adapter(`
    if (options.id === 'hang') while (true) {}
    if (options.id === 'error') throw Error('calibration');
    return '<p>pier</p>';
  `), 300);
  expect(r.summary.overall).toMatchObject({ executed: 3, timed_out: 1, errored: 1, passed_strict: 1 });
  expect(r.accepted).toBe(false);
});
const t2: Profile = { ...profile, category: 'editor_serializer', tracks: ['T2'], equivalence_modes: ['byte_exact'],
  roundtrip_policy: 'lossless_source' };
const editAdapter = adapter(`
  const { markdown, edit } = input;
  return edit ? markdown.slice(0, edit.start) + edit.replacement + markdown.slice(edit.end) : markdown;
`);
it('passes all authored no-op and edit fixtures through both saves, including CRLF and UTF-16 offsets', async () => {
  const cases = readBuilt('corpora').flatMap(r => r.rows)
    .filter(c => c.provenance.clean_room && c.subtrack === 'roundtrip-fidelity');
  const r = await run(cases, t2, editAdapter);
  expect(r.failures).toEqual([]);
  expect(r.summary.overall.passed_strict).toBe(33);
  expect(r.metrics).toEqual({ byte_exact_rate: 1, idempotency_rate: 1, unrelated_lines_preserved_rate: 1, semantic_equiv_rate: 1 });
  const noop = await run(cases, t2, adapter('return input.markdown'));
  expect(noop.summary.overall).toMatchObject({ executed: 33, passed_strict: 13, failed: 20 });
  expect(noop.metrics.unrelated_lines_preserved_rate).toBe(1);
  expect(noop.metrics.semantic_equiv_rate).toBe(13 / 33);
});
it('detects an unrelated line rewrite even when rendered meaning survives the edit', async () => {
  const c = { ...sample, track: 'T2', direction: 'md->edit->md', equivalence_mode: 'byte_exact',
    input: { markdown: 'left\r\nx\r\nright', edit: { start: 6, end: 7, replacement: 'y' } },
    expected: { markdown: 'left\r\ny\r\nright', preserve_unchanged_lines: true } } satisfies Case;
  const r = await run([c], t2, adapter("return input.markdown.replace('x','y').replaceAll('\\r','')"));
  expect(r.metrics).toMatchObject({ byte_exact_rate: 0, unrelated_lines_preserved_rate: 0, semantic_equiv_rate: 1, idempotency_rate: 1 });
});
it('checks the actual second formatted save even when the first matches the golden bytes', async () => {
  const c = { ...sample, track: 'T2', direction: 'md->md:format', equivalence_mode: 'canonical_idempotent',
    input: { markdown: '*dock*' }, expected: { markdown: '_dock_' } } satisfies Case;
  const p = { ...t2, category: 'formatter', equivalence_modes: ['canonical_idempotent'] } satisfies Profile;
  const r = await run([c], p, adapter("return input.markdown === '*dock*' ? '_dock_' : '*dock*'"));
  expect(r.failures[0]).toMatchObject({ reason: 'Second save changed output', actual: '*dock*', expected: '_dock_' });
  expect(r.metrics).toMatchObject({ byte_exact_rate: 1, semantic_equiv_rate: 1, idempotency_rate: 0, unrelated_lines_preserved_rate: null });
});
it('re-enters HTML conversion with reference-rendered Markdown and the original options', async () => {
  const c = { ...sample, track: 'T2', direction: 'html->md', equivalence_mode: 'byte_exact',
    options: { style: 'plain' }, input: { html: '<p>port</p>' }, expected: { markdown: 'port' } } satisfies Case;
  const r = await run([c], { ...t2, category: 'html2md' }, adapter(`
    if (options.style !== 'plain') throw Error();
    return input.html.trim() === '<p>port</p>' ? 'port' : 'wrong';
  `));
  expect(r.metrics).toMatchObject({ byte_exact_rate: 1, semantic_equiv_rate: 1, idempotency_rate: 1 });
});

it('requires checkbox semantics when comparing GFM task-list Markdown with HTML', async () => {
  const c: Case = { ...sample, dialect: 'gfm', track: 'T2', direction: 'html->md', equivalence_mode: 'html_semantic',
    input: { html: '<ul><li><input type="checkbox" checked disabled> Tide</li></ul>' },
    expected: { semantic_html: '<ul><li><input type="checkbox" checked disabled> Tide</li></ul>' } };
  const p: Profile = { ...t2, category: 'html2md', equivalence_modes: ['html_semantic'] };
  for (const [output, score] of [['- [x] Tide', 1], ['- [ ] Tide', 0]] as const) {
    const receipt = await run([c], p, adapter('return ' + JSON.stringify(output)));
    expect(receipt.accepted).toBe(true);
    expect(receipt.summary.overall.passed_strict).toBe(score);
    expect(receipt.metrics.semantic_equiv_rate).toBe(score);
  }
});
