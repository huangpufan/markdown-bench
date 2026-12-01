import { createHash, randomUUID } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { Ajv } from 'ajv';
import { dimensions, type Dimension, type Outcome, type T3Case, type T3Profile } from './types.js';
import { failures } from './oracle.js';

const root = new URL('../../', import.meta.url);
const ajv = new Ajv({ strict: true, allErrors: true });
function compile(name: string) {
  return ajv.compile(JSON.parse(readFileSync(new URL('schemas/t3-' + name + '.schema.json', root), 'utf8')));
}
export const validateCase = compile('case');
export const validateReceipt = compile('receipt');
export const pinnedDigest = 'f8ee861bd9771203567e1f969ca5744bcff6f6e8ca585ad91895705f49910ee3';
export const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function readCases(): T3Case[] {
  const cases = JSON.parse(readFileSync(new URL('corpora/clean-room/t3-interactive-cases.json', root), 'utf8'));
  if (!Array.isArray(cases) || cases.some(c => !validateCase(c)) || digest(cases) !== pinnedDigest)
    throw Error('Invalid T3 corpus or digest mismatch');
  return cases;
}

function implementationDigest() {
  const files = ['src/t3/', 'adapters/t3/'].flatMap(dir =>
    readdirSync(new URL(dir, root), { recursive: true, encoding: 'utf8' })
      .filter(f => /\.(ts|html|js|css)$/.test(f)).map(f => dir + f));
  files.push('package-lock.json', 'schemas/t3-case.schema.json', 'schemas/t3-receipt.schema.json');
  return digest(files.sort().map(f => [f, readFileSync(new URL(f, root), 'utf8')]));
}
const counts = () => ({ total: 0, passed: 0, failed: 0, skipped: 0, timed_out: 0, errored: 0 });
function grade(cases: T3Case[], outcomes: Outcome[]) {
  const reasons = new Set<string>();
  const per_dimension = Object.fromEntries(dimensions.map(d => [d, counts()])) as Record<Dimension,ReturnType<typeof counts>>;
  const summary = counts();
  const corpusDigest = digest(cases);
  if (corpusDigest !== pinnedDigest) reasons.add('Corpus digest mismatch');
  const byId = new Map(outcomes.map(o => [o.case_id, o]));
  if (byId.size !== outcomes.length) reasons.add('Duplicate outcome');
  for (const c of cases) {
    const outcome = byId.get(c.id);
    byId.delete(c.id);
    const status = outcome?.status ?? 'skipped';
    for (const group of [summary, per_dimension[c.dimension]]) {
      group.total++;
      group[status]++;
    }
    if (!outcome || ['skipped','timed_out','errored'].includes(status)) {
      reasons.add(c.id + ': ' + status);
      continue;
    }
    if (outcome.observations.length !== c.steps.length) reasons.add(c.id + ': incomplete trace');
    const detail = failures(c, outcome.observations);
    if ((detail.length ? 'failed' : 'passed') !== status || JSON.stringify(detail) !== JSON.stringify(outcome.detail))
      reasons.add(c.id + ': verdict differs from observations');
  }
  if (byId.size) reasons.add('Unexpected outcomes: ' + [...byId.keys()].join(', '));
  return { accepted: !reasons.size, rejection_reasons: [...reasons], summary: { ...summary, executed: summary.passed + summary.failed }, per_dimension };
}
export function buildReceipt(cases: T3Case[], adapter: T3Profile, browser: string, outcomes: Outcome[]) {
  const receipt = { schema_version: '1', run_id: randomUUID(), timestamp_utc: new Date().toISOString(),
    node_version: process.version, browser_version: browser, driver_digest_sha256: implementationDigest(),
    corpus_digest_sha256: digest(cases), adapter, ...grade(cases, outcomes), outcomes };
  if (!validateReceipt(receipt)) throw Error(ajv.errorsText(validateReceipt.errors));
  return receipt;
}
export type Receipt = ReturnType<typeof buildReceipt>;
/** Replay the oracle and accounting before trusting an archived accepted result. */
export function verifyAccepted(receipt: Receipt, cases = readCases()) {
  if (!validateReceipt(receipt) || !receipt.accepted || receipt.corpus_digest_sha256 !== pinnedDigest) return false;
  const expected = grade(cases, receipt.outcomes);
  return expected.accepted && receipt.summary.executed === expected.summary.executed && receipt.rejection_reasons.length === 0 &&
    [receipt.summary, ...dimensions.map(d => receipt.per_dimension[d])].every((actual, index) => {
      const counts = index === 0 ? expected.summary : expected.per_dimension[dimensions[index - 1]];
      return (Object.keys(counts) as (keyof typeof counts)[]).every(key => actual[key] === counts[key]);
    });
}
export function leaderboard(receipts: Receipt[]) {
  const rows = receipts.map(r => [r.adapter.name, ...dimensions.map(d => {
    const n = r.per_dimension[d]; return n.passed + '/' + n.total;
  }), r.summary.passed + '/' + r.summary.total, String(r.accepted)]);
  return ['# T3 interactive editor benchmark', '', 'Cells show cases passing every assertion / all cases.',
    '', '| Editor | D1 | D2 | D3 | D4 | D5 | D6 | Overall | Accepted |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...rows.map(row => '| ' + row.join(' | ') + ' |'), ''].join('\n');
}
