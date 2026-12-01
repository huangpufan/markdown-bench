import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Axes, Case, Counts, Direction, Outcome, Profile, Receipt } from './types.js';
import { corpusDigest } from './digest.js';
import { validateCase, validateProfile, validateReceipt } from './schema-validator.js';
import { normalizeHtml } from './html-normalizer.js';
import { deduplicate } from './dedup.js';

const version: string = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version;
const roundtrip: Direction[] = ['md->md:roundtrip', 'md->edit->md'];
const directions: Record<Profile['category'], Direction[]> = {
  parser: ['md->html'], formatter: ['md->md:format'], html2md: ['html->md'],
  editor_serializer: roundtrip, interactive_editor: roundtrip
};
export function applicable(c: Case, p: Profile) {
  const dialect = c.dialect === 'agnostic' || c.dialect === p.dialect ||
    (c.dialect === 'commonmark' && p.dialect === 'gfm');
  return dialect && p.tracks.includes(c.track) && directions[p.category].includes(c.direction) &&
    p.equivalence_modes.includes(c.equivalence_mode) && c.required_features.every(f => p.supported_features.includes(f));
}
const ratio = (a: number, b: number) => b ? a / b : null;
function counts(): Counts {
  return { universe_total: 0, declared_applicable: 0, coverage_rate: null, executed: 0, passed_strict: 0,
    strict_pass_rate: null, known_divergence: 0, failed: 0, errored: 0, timed_out: 0, skipped: 0 };
}
export interface RunIdentity { run_id?: string; timestamp_utc?: string }
export function buildReceipt(cases: Case[], profile: Profile, pinnedDigest: string, outcomes: Outcome[], identity: RunIdentity = {}): Receipt {
  const actualDigest = corpusDigest(cases);
  const reasons = new Set<string>();
  if (actualDigest !== pinnedDigest) reasons.add('Corpus digest differs from the pinned universe');
  const profileValid = validateProfile(profile);
  if (!profileValid) reasons.add('Invalid adapter profile');
  try {
    if (deduplicate(cases).duplicates.length) reasons.add('Duplicate corpus key');
  } catch { reasons.add('Duplicate case ID'); }
  const results = new Map<string, Outcome>();
  for (const outcome of outcomes) {
    if (results.has(outcome.case_id)) reasons.add('Multiple outcomes for ' + outcome.case_id);
    results.set(outcome.case_id, outcome);
  }
  const receipt: Receipt = { schema_version: '1', run_id: identity.run_id ?? randomUUID(),
    timestamp_utc: identity.timestamp_utc ?? new Date().toISOString(), benchmark_version: version,
    corpus_digest_sha256: actualDigest, runtime: { node_version: process.version, platform: process.platform, arch: process.arch },
    adapter: profile, summary: { overall: counts(), per_track: Object.create(null), per_subtrack: Object.create(null) },
    accepted: false, rejection_reasons: [], failures: [], known_divergence_hits: [],
    metrics: { byte_exact_rate: null, idempotency_rate: null, semantic_equiv_rate: null, unrelated_lines_preserved_rate: null } };
  const axes: Record<keyof Axes, [number, number]> = { byte_exact: [0, 0], second_save_idempotent: [0, 0],
    semantic_html_equivalent: [0, 0], unrelated_lines_preserved: [0, 0] };
  const { overall, per_track, per_subtrack } = receipt.summary;
  for (const c of cases) {
    overall.universe_total++;
    const id = c?.id;
    if (!validateCase(c)) { reasons.add('Invalid case schema: ' + (id ?? '(missing ID)')); continue; }
    const track = per_track[c.track] ??= counts();
    const subtrack = per_subtrack[c.subtrack] ??= counts();
    track.universe_total++;
    subtrack.universe_total++;
    const groups = [overall, track, subtrack];
    if (!profileValid || !applicable(c, profile)) continue;
    const outcome = results.get(c.id) ?? { case_id: c.id, status: 'skipped', reason: 'No observed outcome' };
    results.delete(c.id);
    const known = outcome.status === 'failed' && profile.known_divergences.find(d => d.case_id === c.id);
    const status = known ? 'known_divergence' : outcome.status;
    for (const group of groups) {
      group.declared_applicable++;
      if (outcome.status !== 'skipped') group.executed++;
      group[status]++;
    }
    if (known && outcome.status === 'failed') {
      receipt.known_divergence_hits.push({ ...known, actual: outcome.actual ?? '', expected: outcome.expected ?? '' });
    } else if (outcome.status !== 'passed_strict') {
      const { axes: _, ...failure } = outcome;
      receipt.failures.push(failure);
    }
    if (c.track === 'T2') {
      for (const axis of Object.keys(axes) as (keyof Axes)[]) {
        if (axis === 'unrelated_lines_preserved' && !roundtrip.includes(c.direction)) continue;
        if (axis === 'byte_exact' && c.expected.markdown === undefined) continue;
        axes[axis][1]++;
        if (outcome.axes?.[axis]) axes[axis][0]++;
      }
    }
  }
  if (results.size) reasons.add('Outcomes outside the declared universe: ' + [...results.keys()].join(', '));
  for (const group of [overall, ...Object.values(per_track), ...Object.values(per_subtrack)]) {
    group.coverage_rate = ratio(group.declared_applicable, group.universe_total);
    group.strict_pass_rate = ratio(group.passed_strict, group.declared_applicable);
  }
  receipt.metrics = { byte_exact_rate: ratio(...axes.byte_exact), idempotency_rate: ratio(...axes.second_save_idempotent),
    unrelated_lines_preserved_rate: ratio(...axes.unrelated_lines_preserved), semantic_equiv_rate: ratio(...axes.semantic_html_equivalent) };
  if (!overall.declared_applicable) reasons.add('Empty declared scope');
  if (overall.executed !== overall.declared_applicable) reasons.add('Incomplete execution');
  for (const status of ['skipped', 'errored', 'timed_out'] as const) {
    if (overall[status]) reasons.add(status + ': ' + overall[status]);
  }
  if (!validateReceipt(receipt)) reasons.add('Invalid receipt schema');
  receipt.rejection_reasons = [...reasons];
  receipt.accepted = !reasons.size;
  return receipt;
}

const percent = (n: number | null) => n === null ? '—' : (100 * n).toFixed(2) + '%';
const cell = (value: string | number) => String(value).replace(/[\r\n]+/g, ' ').replaceAll('|', '\\|');
const coverage = (n: Counts) => n.declared_applicable + ' / ' + percent(n.coverage_rate);
const strict = (n: Counts) => n.passed_strict + ' / ' + percent(n.strict_pass_rate);
const subscore = (n?: Counts) => n?.declared_applicable ? n.passed_strict + '/' + n.declared_applicable : '—';

function table(headers: string[], rows: (string | number)[][]) {
  const row = (values: (string | number)[]) => '| ' + values.map(cell).join(' | ') + ' |';
  return [row(headers), row(headers.map(() => '---')), ...rows.map(row)].join('\n');
}

function failureExcerpt(value: string, offset: number) {
  const start = Math.max(0, offset - 15);
  const end = Math.min(value.length, offset + 60);
  // JSON quoting makes whitespace observable. HTML-escape fixture text inside code spans.
  const excerpt = JSON.stringify(value.slice(start, end)).replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  return '<code>' + (start ? '…' : '') + excerpt + (end < value.length ? '…' : '') + '</code>';
}

export function renderLeaderboard(receipts: Receipt[]) {
  const sorted = [...receipts].sort((a, b) => a.adapter.adapter_id.localeCompare(b.adapter.adapter_id, 'en'));
  const parsers = sorted.filter(r => r.adapter.category === 'parser');
  const conversions = sorted.filter(r => ['formatter', 'html2md'].includes(r.adapter.category));
  const editors = sorted.filter(r => r.adapter.category === 'editor_serializer');
  const accepted = (r: Receipt) => r.accepted ? 'yes' : 'no';
  const specHeading = (label: string, subtrack: string) => {
    const size = parsers[0]?.summary.per_subtrack[subtrack]?.universe_total;
    return size === undefined ? label : label + ' [' + size + ']';
  };
  const sections = ['# Markdown benchmark · Phase 1',
    'Coverage uses the full supplied corpus. Strict pass rates use each declared applicable set. Acceptance requires a complete, valid run. Percentages are rounded to two decimal places. A dash marks an empty denominator.',
    '## 1. T1 parse and dialect conformance',
    'Subtrack cells show strict passes / applicable cases. The spec labels identify the pinned corpus editions.',
    table(['Adapter', 'Version', 'Dialect', 'Declared features', 'Universe', 'Applicable / coverage', 'Executed', 'Strict passes / rate',
      specHeading('CommonMark 0.31.2', 'commonmark'), specHeading('GFM 0.29', 'gfm'), 'Extensions', 'Dialect probes', 'Accepted'], parsers.map(r => {
      const n = r.summary.overall;
      return [r.adapter.name, r.adapter.version, r.adapter.dialect, r.adapter.supported_features.join(', ') || '—',
        n.universe_total, coverage(n), n.executed, strict(n),
        ...['commonmark', 'gfm', 'extensions', 'dialect-probes'].map(k => subscore(r.summary.per_subtrack[k])), accepted(r)];
    })),
    '## 2. T2 canonical formatting and HTML → Markdown',
    table(['Adapter', 'Version', 'Category', 'Applicable / coverage', 'Strict passes / rate', 'Second-save idempotent', 'Semantic HTML equivalent', 'Accepted'],
      conversions.map(r => [r.adapter.name, r.adapter.version, r.adapter.category, coverage(r.summary.overall), strict(r.summary.overall),
        percent(r.metrics.idempotency_rate), percent(r.metrics.semantic_equiv_rate), accepted(r)])),
    '## 3. T2 bidirectional round-trip fidelity',
    table(['Adapter', 'Version', 'Round-trip policy', 'Applicable / coverage', 'Strict passes / rate', 'Byte-exact', 'Unrelated lines preserved',
      'Semantic HTML equivalent', 'Second-save idempotent', 'Accepted'], editors.map(r => [r.adapter.name, r.adapter.version,
      r.adapter.roundtrip_policy, coverage(r.summary.overall), strict(r.summary.overall), percent(r.metrics.byte_exact_rate),
      percent(r.metrics.unrelated_lines_preserved_rate), percent(r.metrics.semantic_equiv_rate), percent(r.metrics.idempotency_rate), accepted(r)])),
    '## Detailed subtracks and failure notes'];
  for (const r of sorted) {
    const n = r.summary.overall;
    sections.push('### ' + r.adapter.name, [
      'Corpus SHA-256 `' + r.corpus_digest_sha256 + '` · ' + r.runtime.node_version + ' · ' + r.runtime.platform + '/' + r.runtime.arch,
      'Run `' + r.run_id + '` · ' + r.timestamp_utc + ' · benchmark ' + r.benchmark_version,
      'Subtrack universe sizes: ' + Object.entries(r.summary.per_subtrack).filter(([, v]) => v.declared_applicable)
        .map(([k, v]) => k + ' [' + v.universe_total + ']').join(', '),
      'Failed ' + n.failed + ' · known divergences ' + n.known_divergence + ' · errors ' + n.errored +
        ' · timeouts ' + n.timed_out + ' · skipped ' + n.skipped,
    ].join('  \n'));
    for (const reason of r.rejection_reasons) sections.push('Rejected — ' + cell(reason));
    const seen = new Set<string>();
    const examples: string[] = [];
    for (const f of r.failures) {
      const key = f.case_id.split(':').slice(0, 2).join(':') + ' ' + f.reason;
      if (seen.has(key)) continue;
      seen.add(key);
      let detail = '';
      if (f.expected !== undefined && f.actual !== undefined) {
        const html = r.adapter.category === 'parser';
        const expected = html ? normalizeHtml(f.expected) : f.expected;
        const actual = html ? normalizeHtml(f.actual) : f.actual;
        let i = 0;
        while (i < expected.length && expected[i] === actual[i]) i++;
        detail = '. Expected ' + failureExcerpt(expected, i) + ', observed ' + failureExcerpt(actual, i);
      }
      examples.push('- `' + f.case_id + '` — ' + f.reason + detail);
      if (examples.length === 3) break;
    }
    sections.push(examples.length ? examples.join('\n') : 'No unexpected failures recorded.');
  }
  sections.push('Fixture excerpts retain their upstream licenses. Match each case ID to its registry row for attribution. [Licensing](../../LICENSING.md)');
  return sections.join('\n\n') + '\n';
}
