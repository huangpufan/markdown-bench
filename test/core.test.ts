import { expect, it } from 'vitest';
import { deduplicate } from '../src/core/dedup.js';
import { buildReceipt, renderLeaderboard } from '../src/core/scorecard.js';
import { corpusDigest } from '../src/core/digest.js';
import { validateCase, validateProfile, validateReceipt } from '../src/core/schema-validator.js';
import { profile, sample } from './helpers.js';

it('validates direction-specific inputs, provenance, full profiles and draft-07 receipts', () => {
  expect(validateCase(sample)).toBe(true);
  for (const bad of [{ extra: 1 }, { input: { html: '' } }, { expected: {} }, { track: '1' }, { required_features: ['Task Lists'] },
    { direction: 'md->edit->md', expected: { markdown: '' } }, { provenance: { ...sample.provenance, clean_room: false } }])
    expect(validateCase({ ...sample, ...bad })).toBe(false);
  expect(validateProfile(profile)).toBe(true);
  expect(validateProfile({ ...profile, known_divergences: [{ case_id: 'x' }] })).toBe(false);
  const r = buildReceipt([sample], profile, corpusDigest([sample]), [{ status: 'passed_strict', case_id: sample.id }]);
  expect(validateReceipt(r)).toBe(true);
  expect(validateReceipt({ ...r, adapter: {} })).toBe(false);
  expect(validateReceipt({ ...r, timestamp_utc: 'tomorrow' })).toBe(false);
});
it('retains the canonical case, logs a secondary citation, and rejects colliding IDs', () => {
  const copy = { ...sample, id: 'mirror' };
  const result = deduplicate([sample, copy]);
  expect(result.cases).toEqual([sample]);
  expect(result.duplicates[0]).toEqual({ retained_id: sample.id, discarded_id: 'mirror', dedup_key: sample.dedup_key });
  expect(() => deduplicate([sample, { ...copy, id: sample.id, dedup_key: 'different' }])).toThrow(/Duplicate case ID/);
});
it('accounts for full denominators and separates known and unexpected mismatches', () => {
  const cases = Array.from({ length: 4 }, (_, i) => ({ ...sample, id: String(i), dedup_key: String(i),
    required_features: i === 3 ? ['tables'] : [] }));
  const known = { case_id: '1', reason: 'Upstream issue', category: 'rendering' };
  const r = buildReceipt(cases, { ...profile, known_divergences: [known] }, corpusDigest(cases), [
    { status: 'passed_strict', case_id: '0' },
    ...['1', '2'].map(case_id => ({ status: 'failed' as const, case_id, reason: 'Wrong output', actual: 'x', expected: 'y' }))]);
  expect(r.accepted).toBe(true);
  expect(r.summary.overall).toMatchObject({ universe_total: 4, declared_applicable: 3, executed: 3, passed_strict: 1,
    failed: 1, known_divergence: 1, strict_pass_rate: 1 / 3, coverage_rate: 0.75 });
  expect(r.summary.per_track.T1).toEqual(r.summary.per_subtrack['dialect-probes']);
  expect(r.known_divergence_hits).toEqual([{ ...known, actual: 'x', expected: 'y' }]);
  expect(r.failures.map(f => f.case_id)).toEqual(['2']);
  expect(renderLeaderboard([r])).toContain('75.00%');
});
it.each(['skipped', 'timed_out', 'errored'] as const)('rejects %s including predeclared divergences', status => {
  const p = { ...profile, known_divergences: [{ case_id: sample.id, reason: 'known', category: 'issue' }] };
  const r = buildReceipt([sample], p, corpusDigest([sample]), [{ case_id: sample.id, status, reason: 'reason' }]);
  expect(r.accepted).toBe(false);
  expect(r.summary.overall[status]).toBe(1);
  expect(r.summary.overall.executed).toBe(status === 'skipped' ? 0 : 1);
  expect(r.known_divergence_hits).toHaveLength(0);
});
it('rejects missing, duplicate or extra evidence, invalid inputs and a narrowed universe', () => {
  const pass = { status: 'passed_strict' as const, case_id: sample.id };
  const digest = corpusDigest([sample]);
  for (const outcomes of [[], [pass, pass], [pass, { ...pass, case_id: 'alien' }]])
    expect(buildReceipt([sample], profile, digest, outcomes).accepted).toBe(false);
  expect(buildReceipt([sample], profile, '0'.repeat(64), [pass]).accepted).toBe(false);
  expect(buildReceipt([sample], profile, digest, [pass], { timestamp_utc: 'bad' }).accepted).toBe(false);
  expect(buildReceipt([{ ...sample, title: '' }], profile, digest, [pass]).accepted).toBe(false);
  expect(buildReceipt([sample], { ...profile, name: '' }, digest, [pass]).accepted).toBe(false);
});
