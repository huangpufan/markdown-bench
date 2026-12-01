import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';
import { nativeAdapters } from '../adapters/t1/native-profiles.mjs';
import { auditLicenses } from '../src/core/license-audit.js';
import { runBenchmark } from '../src/core/runner.js';
import { extractSources } from '../src/corpora/extract.js';
import { readManifest } from '../src/corpora/manifest.js';

const cases = auditLicenses('corpora');
const { corpus_digest } = JSON.parse(readFileSync('corpora/built-index.json', 'utf8'));

beforeAll(() => {
  if (nativeAdapters.some(({ module }) => !existsSync(module.command))) {
    execFileSync(process.execPath, ['scripts/build-native.mjs'], { stdio: 'inherit' });
  }
}, 180_000);

it('tags markdown-it substitutions before deduplication and preserves the canonical GFM example', () => {
  const markdownIt = readManifest('corpora').sources.filter(s => s.id === 'markdown-it');
  const extracted = extractSources('corpora', markdownIt);
  const required = (id: string) => extracted.find(c => c.id === 't1:markdown-it:' + id)?.required_features;
  expect(required('strikethrough:13')).toEqual(['strikethrough', 'typographer']);
  expect(required('tables:35')).toEqual(['tables', 'typographer']);
  expect(required('linkify:1')).toEqual(['linkify']);
  expect(cases.find(c => c.id === 't1:gfm@0.29:ex-203')?.required_features).toEqual(['tables']);
});

// Strict passes / declared applicable, with a fixed GFM configuration for each full run.
const scores: Record<string, string[]> = {
  'comrak-gfm': ['642/652', '26/28', '403/546', '15/19'],
  'pulldown-cmark-gfm': ['649/652', '11/13', '472/570', '13/18'],
  'goldmark-gfm': ['647/652', '23/27', '362/458', '15/17'],
};

for (const { profile, module } of nativeAdapters) {
  it(profile.adapter_id + ' honors the selected mode and preserves NDJSON request identity', () => {
    for (const mode of ['commonmark', 'gfm']) {
      const request = { direction: 'md->html', dialect: 'agnostic', options: {}, input: { markdown: '~~wave~~ <em>海</em>\n' } };
      const requests = [{ ...request, id: 1 }, { ...request, id: 2, direction: 'html->md', input: { html: '' } },
        { ...request, id: 3, input: { markdown: '' } }];
      const input = requests.map(r => JSON.stringify(r)).join('\n') + '\n';
      const stdout = execFileSync(module.command, ['--mode', mode], { input, encoding: 'utf8' });
      const rendered = mode === 'gfm' ? '<del>wave</del>' : '~~wave~~';
      expect(stdout.trimEnd().split('\n').map(line => JSON.parse(line))).toEqual([
        { id: 1, output: '<p>' + rendered + ' <em>海</em></p>\n' },
        { id: 2, error: 'unsupported operation' }, { id: 3, output: '' },
      ]);
    }
  });

  it(profile.adapter_id + ' scores every applicable case in the full corpus', async () => {
    const receipt = await runBenchmark(cases, profile, module, { corpus_digest });
    expect(receipt.accepted, receipt.rejection_reasons.join('\n')).toBe(true);
    const { overall, per_subtrack } = receipt.summary;
    expect(overall).toMatchObject({ universe_total: 1905, executed: overall.declared_applicable,
      skipped: 0, errored: 0, timed_out: 0 });
    const subtracks = ['commonmark', 'gfm', 'extensions', 'dialect-probes'];
    expect(subtracks.map(key => {
      const n = per_subtrack[key];
      return n.passed_strict + '/' + n.declared_applicable;
    })).toEqual(scores[profile.adapter_id]);
  }, 30_000);
}
