import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { Ajv } from 'ajv';
import formats from 'ajv-formats';
import schema from '../../schemas/coverage-receipt.schema.json' with { type: 'json' };
import { readBuilt } from '../core/license-audit.js';
import { corpusDigest, sha256 } from '../core/digest.js';
import type { T3Case } from '../t3/types.js';
import { t1, readGrammar } from './fsm-t1.js';
import { t2 } from './fsm-t2.js';
import { t3, walkEditor } from './fsm-t3.js';
import { t4, t4Cases } from './fsm-t4.js';
import { observe, totals, type CoverageReceipt } from './types.js';

const ajv = new Ajv({ strict: true, allErrors: true });
formats.default(ajv);
export const validateCoverageReceipt = ajv.compile<CoverageReceipt>(schema);
const catalogs = { T1: t1, T2: t2, T3: t3, T4: t4 };
export function runCoverageAudit(rootDir = process.cwd()): CoverageReceipt {
  const corpus = join(rootDir, 'corpora');
  const registries = readBuilt(corpus);
  const rows = registries.flatMap((r) => r.rows);
  const paths = registries.map((r) => join(corpus, r.dir, 'cases.jsonl'));
  const hashes: [string, string][] = [];
  function load(name: string) {
    const relative = 'corpora/clean-room/' + name + '.json',
      path = join(rootDir, relative);
    paths.push(path);
    const bytes = readFileSync(path);
    if (name.startsWith('t4-')) hashes.push([relative, sha256(bytes)]);
    return JSON.parse(bytes.toString('utf8'));
  }
  const editors: T3Case[] = load('t3-interactive-cases');
  const stress = t4Cases(load('t4-pathological'), load('t4-security-xss'), load('t4-streaming-traces'));
  const tracks = {
    T1: observe('T1', 'Grammar, nesting and dialects', rows.filter((c) => c.track === 'T1').map(readGrammar), t1),
    T2: observe(
      'T2',
      'Conversion and source preservation',
      rows.filter((c) => c.track === 'T2'),
      t2
    ),
    T3: observe('T3', 'Interactive editing', editors.map(walkEditor), t3),
    T4: observe('T4', 'Complexity, sanitization and streaming', stress, t4, [
      { id: 'benign_control', matches: (c) => c.kind === 'control' && c.recognized }
    ])
  };
  const reports = Object.values(tracks);
  const sum = (key: 'states_total' | 'states_covered' | 'transitions_total' | 'transitions_covered') =>
    reports.reduce((n, t) => n + t[key], 0);
  // The timestamp dates the input snapshot. Reproducible builds can supply its epoch.
  const epoch = process.env.SOURCE_DATE_EPOCH;
  const timestamp = epoch === undefined ? Math.max(...paths.map((p) => statSync(p).mtimeMs)) : Number(epoch) * 1000;
  return {
    schema_version: '1',
    timestamp_utc: new Date(timestamp).toISOString(),
    benchmark_version: JSON.parse(readFileSync(join(rootDir, 'package.json'), 'utf8')).version,
    corpus_digests: {
      t1_t2: corpusDigest(rows),
      t3: sha256(JSON.stringify(editors)),
      t4: sha256(JSON.stringify(hashes))
    },
    overall: totals(sum('states_total'), sum('states_covered'), sum('transitions_total'), sum('transitions_covered')),
    tracks,
    top_gaps: reports.flatMap((t) =>
      catalogs[t.track]
        .filter((r) => t.uncovered_transitions.includes(r.id))
        .map((r) => ({ track: t.track, transition_id: r.id, category: r.category, description: r.description }))
    )
  };
}
const pct = (rate: number) => (100 * rate).toFixed(2) + '%';
export function trackTable(r: CoverageReceipt) {
  const row = (name: string, n: CoverageReceipt['overall']) =>
    '| ' +
    [
      name,
      n.states_covered + '/' + n.states_total,
      pct(n.state_coverage_rate),
      n.transitions_covered + '/' + n.transitions_total,
      pct(n.transition_coverage_rate)
    ].join(' | ') +
    ' |';
  return [
    '| Track | States | State coverage | Transitions | Transition coverage |',
    '| --- | ---: | ---: | ---: | ---: |',
    ...Object.values(r.tracks).map((t) => row(t.track, t)),
    row('Overall', r.overall)
  ].join('\n');
}
export function renderCoverageMarkdown(r: CoverageReceipt) {
  const reports = Object.values(r.tracks);
  return [
    '# Formal FSM Coverage Audit',
    '',
    'Coverage measures the scenarios represented by the corpus. Each case contributes at most one hit per transition. The JSON receipt lists up to five witness IDs in lexical order.',
    '',
    'States are covered by an incident witnessed transition or a dedicated state predicate. T4 also checks the benign controls against the preservation oracle. The overall rates use the summed numerators and denominators.',
    '',
    'The receipt timestamp is the latest corpus input modification time, or SOURCE_DATE_EPOCH when supplied.',
    '',
    trackTable(r),
    '',
    '## Category breakdown',
    '',
    '| Track | Category | Covered / total | Rate |',
    '| --- | --- | ---: | ---: |',
    ...reports.flatMap((t) =>
      Object.entries(t.per_category).map(
        ([k, v]) => '| ' + [t.track, k, v.covered + '/' + v.total, pct(v.rate)].join(' | ') + ' |'
      )
    ),
    '',
    '## Uncovered states',
    '',
    ...reports.map((t) => '- ' + t.track + ' — ' + (t.uncovered_states.join(', ') || 'none')),
    '',
    '## Uncovered Transitions (Actionable Gap List)',
    '',
    '| Track | Transition | Category | Missing case |',
    '| --- | --- | --- | --- |',
    ...r.top_gaps.map((g) => '| ' + [g.track, g.transition_id, g.category, g.description].join(' | ') + ' |'),
    ''
  ].join('\n');
}
