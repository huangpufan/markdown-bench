import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { profiles } from '../adapters/profiles.mjs';
import { nativeProfiles } from '../adapters/t1/native-profiles.mjs';
import { sha256 } from '../src/core/digest.ts';
import { validateReceipt as validPhase1 } from '../src/core/schema-validator.ts';
import { renderLeaderboard } from '../src/core/scorecard.ts';
import { leaderboard as editorLeaderboard, verifyAccepted } from '../src/t3/scorecard.ts';
import { leaderboard as t4Leaderboard, validateReceipt as validT4 } from '../src/t4/scorecard.ts';
import { trackTable, validateCoverageReceipt } from '../src/coverage/index.ts';

const root = new URL('../', import.meta.url);
const file = path => new URL(path, root);
const read = path => readFileSync(file(path), 'utf8');
const json = path => JSON.parse(read(path));
const suffix = '.receipt.json';
const editors = ['codemirror6', 'textarea-baseline', 'tiptap', 'milkdown', 'lexical', 'jotmori'];
const percent = (passed, total) => (100 * passed / total).toFixed(2) + '%';
function receipts(dir, ids) {
  const names = readdirSync(file(dir)).filter(name => name.endsWith(suffix)).sort();
  assert.deepEqual(names, ids.map(id => id + suffix).sort(), 'Incomplete receipt set in ' + dir);
  return ids.map(id => {
    const r = json(dir + '/' + id + suffix);
    assert.equal(r.adapter.adapter_id, id);
    return r;
  });
}

export function readResults() {
  const index = json('corpora/built-index.json');
  const declarations = { ...profiles, ...nativeProfiles };
  const phase1 = receipts('results/phase1', Object.keys(declarations)).sort((a, b) =>
    a.adapter.tracks[0].localeCompare(b.adapter.tracks[0], 'en') ||
    a.adapter.adapter_id.localeCompare(b.adapter.adapter_id, 'en'));
  for (const r of phase1) {
    assert.ok(validPhase1(r) && r.accepted, 'Invalid receipt for ' + r.adapter.adapter_id);
    assert.deepEqual(r.adapter, declarations[r.adapter.adapter_id]);
    assert.equal(r.corpus_digest_sha256, index.corpus_digest);
    const n = r.summary.overall;
    assert.equal(n.universe_total, index.total);
    assert.equal(n.executed, n.declared_applicable);
    assert.equal(n.passed_strict + n.failed + n.known_divergence, n.executed);
    assert.equal(n.errored + n.timed_out + n.skipped, 0);
    assert.equal(n.strict_pass_rate, n.passed_strict / n.declared_applicable);
    assert.equal(n.coverage_rate, n.declared_applicable / n.universe_total);
  }
  const t3 = receipts('results/t3', editors);
  for (const r of t3) assert.ok(verifyAccepted(r), 'T3 replay rejected ' + r.adapter.adapter_id);
  assert.equal(new Set(t3.map(r => r.driver_digest_sha256)).size, 1);
  const t4 = json('results/t4/t4.receipt.json');
  assert.ok(validT4(t4) && t4.accepted, 'Invalid T4 receipt');
  const corpusFiles = readdirSync(file('corpora/clean-room')).filter(name => name.startsWith('t4-')).sort();
  const digests = corpusFiles.map(name => {
    const path = 'corpora/clean-room/' + name;
    return [path, sha256(readFileSync(file(path)))];
  });
  assert.equal(t4.corpus_sha256, sha256(JSON.stringify(digests)));
  assert.equal(t4.pathological.classes_tested, t4.pathological.classes_planned);
  assert.ok(t4.pathological.stress_engines.every(r => r.total === t4.pathological.classes_tested));
  const expectedSecurityVectors = json('corpora/clean-room/t4-security-xss.json').vectors.length;
  assert.ok(t4.security.every(r => r.xss_tested === expectedSecurityVectors && r.xss_required === r.xss_tested));
  for (const [dir, expected] of [['phase1', renderLeaderboard(phase1)], ['t3', editorLeaderboard(t3)], ['t4', t4Leaderboard(t4)]]) {
    assert.equal(read('results/' + dir + '/LEADERBOARD.md'), expected, 'Stale track report in ' + dir);
  }
  const path = 'results/coverage/coverage.receipt.json';
  if (!existsSync(file(path))) return { phase1, t3, t4 };
  const coverage = json(path);
  assert.ok(validateCoverageReceipt(coverage), 'Invalid FSM coverage receipt');
  assert.deepEqual(coverage.corpus_digests, { t1_t2: index.corpus_digest, t3: t3[0].corpus_digest_sha256, t4: t4.corpus_sha256 });
  return { phase1, t3, t4, coverage };
}

function table(columns, rows) {
  return [columns, columns.map(() => '---'), ...rows].map(row => '| ' + row.join(' | ') + ' |').join('\n');
}

function t4PipelineTable(t4) {
  const pipelines = new Set([...t4.security.map(r => r.pipeline), ...t4.streaming.map(r => r.arm)]);
  return table(['Pipeline', 'Stress passed', 'Vectors blocked', 'Benign preserved', 'Gate',
    'MB/s (small / medium / large)', 'Streaming final matches'], [...pipelines].map(id => {
    const stress = t4.pathological.stress_engines.find(r => r.pipeline === id);
    const safety = t4.security.find(r => r.pipeline === id);
    const speed = t4.performance.filter(r => r.pipeline === id);
    const streams = t4.streaming.filter(r => r.arm === id);
    return [id, stress ? stress.passed + '/' + stress.total : '—',
      safety ? Math.round(safety.xss_blocked_rate * safety.xss_tested) + '/' + safety.xss_tested : '—',
      safety ? safety.controls.filter(c => c.preserved).length + '/' + safety.controls.length : '—',
      safety?.security_gate_pass ?? '—',
      speed.length ? ['small', 'medium', 'large'].map(size =>
        speed.find(p => p.size === size).throughput_mb_s.toFixed(2)).join(' / ') : '—',
      streams.length ? streams.filter(r => r.final_semantic_match).length + '/' + streams.length : '—'];
  }));
}

export function renderSummary({ phase1, t3, t4, coverage = undefined }, prefix = '') {
  const raw = (dir, r) => '[' + r.adapter.name + '](' + prefix + dir + '/' + r.adapter.adapter_id + suffix + ')';
  const detail = dir => '(' + prefix + dir + '/LEADERBOARD.md)';
  const stress = t4.pathological.stress_engines;
  const count = (rows, key) => rows.reduce((sum, row) => sum + row[key], 0);
  const passes = count(stress, 'passed');
  const trials = count(stress, 'total');
  const blocked = t4.security.reduce((n, r) => n + Math.round(r.xss_blocked_rate * r.xss_tested), 0);
  const vectors = count(t4.security, 'xss_tested');
  const matches = t4.streaming.filter(r => r.final_semantic_match).length;
  return [
    '## T1 parsing and T2 conversion',
    'Ten parser configurations and six conversion engines share a ' + phase1[0].summary.overall.universe_total.toLocaleString('en-US') +
      '-case universe. Coverage is the applicable fraction of that universe. Each strict rate uses the adapter’s applicable cases. [Subtracks and fidelity metrics]' + detail('phase1'),
    table(['Track', 'Adapter receipt', 'Version', 'Strict / applicable', 'Strict rate', 'Coverage'], phase1.map(r => {
      const n = r.summary.overall;
      return [r.adapter.tracks[0], raw('phase1', r), r.adapter.version, n.passed_strict + ' / ' + n.declared_applicable,
        percent(n.passed_strict, n.declared_applicable), percent(n.declared_applicable, n.universe_total)];
    })),
    'Corpus SHA-256 `' + phase1[0].corpus_digest_sha256 + '`',
    '## T3 interactive editing',
    'A case passes when every assertion holds in Chromium. Each accepted receipt contains a complete observation trace for every case. [Scores by dimension]' + detail('t3'),
    table(['Editor receipt', 'Version', 'Executed / planned', 'Passed / executed', 'Pass rate'], t3.map(r => {
      const n = r.summary;
      return [raw('t3', r), r.adapter.version, n.executed + ' / ' + n.total, n.passed + ' / ' + n.executed, percent(n.passed, n.executed)];
    })),
    'Corpus SHA-256 `' + t3[0].corpus_digest_sha256 + '`',
    '## T4 robustness, sanitization, throughput and streaming',
    table(['Measure', 'Coverage', 'Observed result'], [
      ['Bounded stress', t4.pathological.classes_tested + ' classes × ' + stress.length + ' engines',
        passes + '/' + trials + ' within ' + t4.pathological.deadline_ms + ' ms (' + percent(passes, trials) + ')'],
      ['Static HTML safety', t4.security[0].xss_tested + ' vectors × ' + t4.security.length + ' pipelines',
        blocked + '/' + vectors + ' blocked (' + percent(blocked, vectors) + '). ' +
        t4.security.filter(r => r.security_gate_pass === 'PASS').length + '/' + t4.security.length + ' passed all vectors and benign controls'],
      ['Throughput', new Set(t4.performance.map(r => r.pipeline)).size + ' pipelines × ' + new Set(t4.performance.map(r => r.size)).size + ' document sizes',
        t4.performance.length + ' median, p95, MB/s and heap measurements'],
      ['Streaming', new Set(t4.streaming.map(r => r.arm)).size + ' pipelines × ' + new Set(t4.streaming.map(r => r.trace)).size + ' traces',
        matches + '/' + t4.streaming.length + ' final outputs matched one-shot rendering (' + percent(matches, t4.streaming.length) + ')']
    ]),
    t4PipelineTable(t4),
    'Corpus SHA-256 `' + t4.corpus_sha256 + '`',
    'Timing is specific to the recorded host and run. [Per-engine timings, gate scores and trace results]' + detail('t4') +
      ' · [T4 receipt](' + prefix + 't4/t4.receipt.json)',
    ...(coverage ? ['## Formal FSM Coverage Audit', trackTable(coverage), '[Full gap list](' + prefix + 'coverage/COVERAGE.md)'] : [])
  ].join('\n\n');
}

export function renderMaster(results) {
  return '# Markdown benchmark results\n\n' + renderSummary(results) + '\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const results = readResults();
  const readme = read('README.md');
  const region = /<!-- benchmark-results -->[\s\S]*?<!-- \/benchmark-results -->/g;
  assert.equal([...readme.matchAll(region)].length, 1, 'Expected one benchmark-results section in README.md');
  writeFileSync(file('results/LEADERBOARD.md'), renderMaster(results));
  writeFileSync(file('README.md'), readme.replace(region, () =>
    '<!-- benchmark-results -->\n' + renderSummary(results, 'results/') + '\n<!-- /benchmark-results -->'));
}
